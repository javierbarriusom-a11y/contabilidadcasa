"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { leer, preparar } = require("../pestana-lectura.js");
const { canonicalizePayload } = require("../canonical-state.js");
const { CanonicalBudgetSchema } = require("../canonical-budget-schema.js");
const { closeMonth } = require("../canonical-month-close.js");

const deuda = "contratos-pagos-cierres";
const ambito = { titular: "A", libro: "demo", generacion: "g1", revision: "r1" };
const ejemplo = () => canonicalizePayload({
  version: 1, sourceWorkbook: "demo", incomeActuals: {}, expenseActuals: { "cuota:2026-12": 30 },
  movementMappings: { m: "cuota" }, movementActionTypes: {}, seriesOverrides: {}, rowLabelOverrides: {},
  customPlanningRows: [], deletedPlanningRows: {}, savingsPlan: {}, decisionEvents: [],
  debtContracts: [{ id: "a", currentPayment: 30 }], debtLiquidations: [], debtContractOverrides: {},
  debtContractCustomEntries: [], debtContractHiddenExampleIds: [], debtRoadmapState: {}, monthClosures: [],
  balanceSettings: { balanceDate: "2026-12-29", balanceMode: "manual", manualCaixaBalance: 0, efectivoBalance: 3 },
  budgets: [CanonicalBudgetSchema.create({ categoryId: "Coche", monthYear: "2026-12", amountCap: 100 })],
  budgetPartidaOverrides: { fila: "Coche" }, budgetSurplusChoices: {},
  localStores: { "plan-optimo-orden": "avalancha", "fiscal-data": "no incluir" },
});
const captura = (estado, revision = "r1") => leer({ estado, ambito: { ...ambito, revision }, fotoCapital: null });

test("lectura de ida y vuelta del formato canónico sin inventar la cuenta ausente ni traer otros almacenes", () => {
  const e = ejemplo(), antes = JSON.stringify(e);
  const { unidades } = captura(JSON.parse(antes));
  assert.equal(JSON.stringify(e), antes);
  assert.deepEqual(unidades.balanceSettings.dato.valor, e.balanceSettings);
  assert.equal(Object.hasOwn(unidades.balanceSettings.dato.valor, "manualMediolanumBalance"), false);
  assert.deepEqual(unidades.presupuestos.dato.valor.budgets, e.budgets);
  assert.deepEqual(unidades[deuda].dato.valor.referencias, { "plan-optimo-orden": "avalancha" });
  assert.deepEqual(unidades[deuda].dato.valor.movementMappings, e.movementMappings);
  e.balanceSettings = {};
  assert.deepEqual(captura(e).unidades.balanceSettings.dato.valor, {});
});

test("fallo al leer la foto, ámbito ajeno, ficha incompleta y fecha imposible bloquean toda la lectura", () => {
  const estado = ejemplo();
  assert.equal(leer({ estado, ambito }).estado, "bloqueado");
  for (const k of ["debtRoadmapState", "monthClosures", "movementMappings", "budgetSurplusChoices", "balanceSettings", "localStores"]) {
    const parcial = ejemplo();
    delete parcial[k];
    assert.equal(captura(parcial).estado, "bloqueado");
  }
  assert.equal(captura({ ...estado, sourceWorkbook: "otro" }).motivo, "ambito");
  estado.balanceSettings.balanceDate = "2026-02-30";
  assert.equal(captura(estado).estado, "bloqueado");
});

test("la misma firma conserva la foto local y bloquea un presupuesto sobre otro cierre", () => {
  const base = ejemplo(), monthKey = "2026-12", closedAt = "2026-12-29T09:00:00Z";
  const estado = closeMonth(base, monthKey, { closedAt });
  const fotoCapital = { monthKey, closedAt, total: 420 };
  const g = leer({ estado, ambito: { ...ambito, revision: "r2" }, fotoCapital });
  assert.deepEqual(g.unidades[deuda].dato.valor["debt-capital-snapshot-at-close"], fotoCapital);
  const b = captura(base);
  assert.equal(preparar("presupuestos", b, b, g).motivo, "dependencias");
  assert.equal(preparar(deuda, b, b, g).estado, "preparada");
  const otroDispositivo = captura(estado);
  assert.equal(otroDispositivo.unidades[deuda].dato.valor["debt-capital-snapshot-at-close"], null);
  assert.deepEqual(otroDispositivo.unidades[deuda].dato.valor.monthClosures, estado.monthClosures);
});

test("cambio de movimientos o topes fuerza revisar la unidad vinculada", () => {
  const e = ejemplo(), b = captura(e);
  e.movementMappings.m = "otra";
  assert.equal(preparar("presupuestos", b, b, captura(e, "r2")).motivo, "dependencias");
  e.budgets[0].amountCap = 70;
  assert.equal(preparar(deuda, b, b, captura(e, "r2")).motivo, "dependencias");
  assert.equal(b.unidades.presupuestos.dato.valor.budgets[0].amountCap, 100);
});

test("una lectura truncada o con dependencias de otra generación nunca llega al diálogo", () => {
  const b = captura(ejemplo());
  const parcial = structuredClone(b);
  delete parcial.unidades[deuda];
  const mezclada = structuredClone(b);
  mezclada.unidades[deuda].generacion = "otra";
  for (const mala of [{ estado: "leida" }, parcial, mezclada]) {
    assert.equal(preparar("presupuestos", b, b, mala).estado, "bloqueado");
  }
});

test("cierre de la tabla remota sin foto ni operación conserva los datos y permite comparar", () => {
  const cierre = { schemaId: "finance-month-close-v1", id: "c1", monthKey: "2026-12", status: "closed",
    closedAt: "2026-12-29T09:00:00+00:00", snapshotId: "s1", reason: "Cierre mensual confirmado",
    actuals: { income: {}, expense: {} } };
  const estado = { ...ejemplo(), monthClosures: [cierre] };
  const b = captura(estado), g = captura(estado, "r2");
  assert.deepEqual(b.unidades[deuda].dato.valor.monthClosures, [cierre]);
  for (const unidad of ["balanceSettings", "presupuestos", deuda]) {
    assert.equal(preparar(unidad, b, b, g).estado, "preparada");
  }
  for (const campos of [{ operation: "month-close" }, { occurredAt: cierre.closedAt },
    { closedAt: "error" }, { schemaId: "otro" }]) {
    assert.equal(captura({ ...estado, monthClosures: [{ ...cierre, ...campos }] }).motivo, "historial");
  }
  const reapertura = { id: "r1", status: "reopened", reason: "Corrección", operation: "month-reopen",
    monthKey: cierre.monthKey, previousOperationId: cierre.id };
  const reabrir = (fecha) => captura({ ...estado, monthClosures: [cierre,
    { ...reapertura, occurredAt: fecha, reopenedAt: fecha }] });
  assert.equal(reabrir("2026-12-29T09:30:00+01:00").motivo, "historial");
  assert.equal(reabrir("2026-12-29T10:30:00+01:00").estado, "leida");
});

test("la foto local de noviembre sigue siendo histórica al recuperar y reabrir diciembre", () => {
  const fotoCapital = { monthKey: "2026-11", closedAt: "2026-11-30T12:00:00Z", total: 230 };
  const noviembre = { id: "nov", operation: "month-close", status: "closed", monthKey: fotoCapital.monthKey,
    closedAt: fotoCapital.closedAt, occurredAt: fotoCapital.closedAt, actuals: { income: {}, expense: {} } };
  const diciembre = { id: "dic", status: "closed", monthKey: "2026-12", schemaId: "finance-month-close-v1",
    closedAt: "2026-12-28T12:00:00Z", reason: "Cierre mensual confirmado", snapshotId: "s2", actuals: noviembre.actuals };
  const fecha = "2026-12-29T12:00:00Z";
  const reapertura = { id: "r", previousOperationId: "dic", monthKey: "2026-12", operation: "month-reopen",
    status: "reopened", reason: "Corrección", occurredAt: fecha, reopenedAt: fecha };
  const original = ejemplo();
  const consultar = (monthClosures, revision) => leer({ estado: { ...original, monthClosures },
    ambito: { ...ambito, revision }, fotoCapital });
  const b = consultar([noviembre], "r1");
  for (const historial of [[noviembre, diciembre], [noviembre, diciembre, reapertura]]) {
    const g = consultar(historial, "r2");
    assert.deepEqual(g.unidades[deuda].dato.valor["debt-capital-snapshot-at-close"], fotoCapital);
    for (const unidad of ["balanceSettings", deuda])
      assert.equal(preparar(unidad, b, b, g).estado, "preparada");
    assert.equal(preparar("presupuestos", b, b, g).motivo, "dependencias");
  }
  assert.equal(consultar([diciembre], "r2").motivo, "historial");
});
