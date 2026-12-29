"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { preparar } = require("../pestana-aplicar-saldos.js");
const { leer } = require("../pestana-lectura.js");
const { canonicalizePayload } = require("../canonical-state.js");

function ejemplo() {
  const estado = canonicalizePayload({
    version: 1, sourceWorkbook: "demo", updatedAt: "2026-12-29T00:00:00Z",
    debtContractOverrides: {}, debtContractCustomEntries: [], debtContractHiddenExampleIds: [],
    monthClosures: [], debtRoadmapState: {}, movementMappings: { pago: "cuota" }, movementActionTypes: {},
    seriesOverrides: {}, rowLabelOverrides: {}, savingsPlan: {}, incomeActuals: {}, expenseActuals: {},
    budgets: [], budgetPartidaOverrides: {}, budgetSurplusChoices: {},
    localStores: { "fiscal-data": "contenido ficticio" }, otro: { prueba: [5] },
    balanceSettings: {
      balanceDate: "2026-12-29", balanceMode: "manual", manualInitialCash: 0.3,
      manualCaixaBalance: 0.1, manualMediolanumBalance: 0.2, efectivoBalance: 25, extra: { prueba: true },
    },
  });
  const ambito = { titular: "uno", libro: "demo", generacion: "g1", revision: "r1" };
  const anterior = leer({ estado, ambito, fotoCapital: null }).unidades.balanceSettings;
  const siguiente = structuredClone(anterior);
  siguiente.revision = "r2";
  siguiente.dato.valor.manualCaixaBalance = -0.2;
  siguiente.dato.valor.manualInitialCash = 0;
  return { estado, ambito, anterior, siguiente, fotoCapital: null };
}

test("aplica únicamente los saldos en una copia profunda y relee tras serializar", () => {
  const entrada = ejemplo();
  entrada.estado.otro.prueba.push(8);
  const original = structuredClone(entrada);
  const salida = preparar(entrada);
  assert.equal(salida.estado, "preparada");
  assert.deepEqual(salida.copia, { ...entrada.estado, balanceSettings: entrada.siguiente.dato.valor });
  const leida = leer({ estado: JSON.parse(JSON.stringify(salida.copia)),
    ambito: { ...entrada.ambito, revision: salida.revision }, fotoCapital: null });
  assert.deepEqual(leida.unidades.balanceSettings, entrada.siguiente);
  salida.copia.otro.prueba.push(10);
  salida.copia.balanceSettings.extra.prueba = false;
  assert.deepEqual(entrada, original);
});

test("no sobrescribe cambios posteriores ni cruza libros, titulares, generaciones o revisiones", () => {
  const e = ejemplo();
  e.estado.balanceSettings.efectivoBalance = 40;
  assert.deepEqual(preparar(e), { estado: "bloqueado", motivo: "revisar" });
  for (const k of ["titular", "libro", "generacion", "unidad"]) {
    for (const v of ["anterior", "siguiente"]) {
      const dato = ejemplo();
      dato[v] = { ...dato[v], [k]: "otro" };
      assert.equal(preparar(dato).motivo, "ambito");
    }
  }
  const repetida = ejemplo();
  repetida.siguiente.revision = repetida.anterior.revision;
  assert.equal(preparar(repetida).motivo, "revision");
  const atrasada = ejemplo();
  atrasada.ambito.revision = "r3";
  assert.equal(preparar(atrasada).motivo, "revision");
});

test("total con efectivo, fecha inválida, pérdida de campos y dato parcial se rechazan", () => {
  for (const modificar of [
    (s) => { s.manualInitialCash = s.efectivoBalance; },
    (s) => { s.balanceDate = "2026-09-31"; },
    (s) => { s.manualCaixaBalance = 0.001; },
    (s) => { delete s.manualMediolanumBalance; },
    (s) => { delete s.extra; },
    (s) => { s.extra.prueba = false; },
  ]) {
    const e = ejemplo();
    modificar(e.siguiente.dato.valor);
    assert.equal(preparar(e).estado, "bloqueado");
  }
});

test("la falta de un banco no se convierte en cero y el modo automático conserva sus referencias", () => {
  const e = ejemplo();
  delete e.estado.balanceSettings.manualMediolanumBalance;
  delete e.siguiente.dato.valor.manualMediolanumBalance;
  e.anterior = leer(e).unidades.balanceSettings;
  const salida = preparar(e);
  assert.equal(Object.hasOwn(salida.copia.balanceSettings, "manualMediolanumBalance"), false);
  const auto = ejemplo();
  auto.siguiente.dato.valor.balanceMode = "auto";
  auto.siguiente.dato.valor.manualInitialCash = 500;
  assert.deepEqual(preparar(auto).copia.balanceSettings, auto.siguiente.dato.valor);
});
