"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { resolver } = require("../pestana-contratos.js");
const { closeMonth } = require("../canonical-month-close.js");
const { reopenMonth } = require("../canonical-e5-operations.js");

const foto = "debt-capital-snapshot-at-close";
const mes = "2026-12";
const ficha = () => ({
  debtContracts: [{ id: "A", currentPayment: 30 }, { id: "B", currentPayment: 40 }],
  debtLiquidations: [], monthClosures: [], [foto]: null,
  incomeActuals: {}, expenseActuals: { "cuota:2026-12": 30 },
  movementMappings: { pago: "cuota:2026-12" },
});
const version = (valor, revision = "r1") => ({
  titular: "uno", libro: "demo", generacion: "g1", unidad: "contratos-pagos-cierres",
  revision, dato: { estado: "valor", valor },
});
const caso = (b, l, g) => ({ base: version(b), local: version(l), guardada: version(g, "r2") });
const cerrar = (base, id = "c1", closedAt = "2026-12-29T13:00:00Z") => ({
  ...closeMonth(base, mes, { id, closedAt }), [foto]: { monthKey: mes, closedAt, total: 250 },
});
const reabrir = (base, id) => reopenMonth(base, mes, { id, reason: "Corrección", reopenedAt: "2026-12-29T15:00:00Z" });

test("cierre frente a cuota o pago conserva ambas ramas y no permite eliminar la firma", () => {
  const b = ficha(), c = cerrar(b);
  for (const editar of [
    (f) => { f.debtContracts[0].currentPayment = 50; },
    (f) => { f.expenseActuals["cuota:2026-12"] = 60; },
    (f) => { delete f.movementMappings.pago; },
  ]) {
    const e = ficha();
    editar(e);
    for (const [l, g] of [[c, e], [e, c]]) {
      const entrada = caso(b, l, g);
      const r = resolver(entrada);
      assert.equal(r.estado, "conflicto");
      assert.deepEqual(r.local.valor, l);
      assert.deepEqual(r.guardada.valor, g);
      for (const opcion of ["local", "guardada"]) assert.equal(r.elegir(opcion, entrada.guardada).motivo, "conciliar-cierre");
    }
  }
});

test("el cierre unilateral o idéntico mantiene íntegra la foto y los importes", () => {
  const b = ficha(), c = cerrar(b);
  for (const [l, g] of [[c, b], [b, c], [c, c]]) assert.deepEqual(resolver(caso(b, l, g)).dato.valor, c);
  const tardio = closeMonth(c, "2026-11", { id: "t", closedAt: "2026-12-29T14:00:00Z" });
  assert.deepEqual(resolver(caso(c, tardio, c)).dato.valor[foto], c[foto]);
});

test("dos reaperturas del mismo cierre no se ordenan por fecha y no se inventa el motivo", () => {
  const b = cerrar(ficha()), x = reabrir(b, "x"), y = reabrir(b, "y");
  assert.equal(resolver(caso(b, x, y)).estado, "conflicto");
  assert.deepEqual(resolver(caso(b, x, b)).dato.valor, x);
  for (const cambio of [{ reason: " " }, { previousOperationId: "otro" }, { id: "c1" }]) {
    const roto = structuredClone(x);
    Object.assign(roto.monthClosures[1], cambio);
    assert.equal(resolver(caso(b, roto, b)).estado, "bloqueado");
  }
});

test("historial recortado, alterado o foto sin vínculo no pasan", () => {
  const b = cerrar(ficha());
  for (const editar of [
    (f) => { f.monthClosures[0].actuals.expense = {}; },
    (f) => { f[foto].closedAt = "otra"; },
    (f) => { f[foto].total = 900; },
    (f) => { f[foto] = null; },
    (f) => { f.monthClosures = []; f[foto] = null; },
  ]) {
    const l = structuredClone(b);
    editar(l);
    assert.equal(resolver(caso(b, l, b)).estado, "bloqueado");
  }
});

test("dos decisiones del mismo contrato siguen separadas y nunca se agregan", () => {
  const b = ficha(), x = ficha(), y = ficha();
  x.debtLiquidations.push({ id: "x", targetId: "A", amount: 9 });
  y.debtLiquidations.push({ id: "y", targetId: "A", amount: 40 });
  const entrada = caso(b, x, y);
  const r = resolver(entrada);
  assert.equal(r.estado, "conflicto");
  assert.deepEqual(r.elegir("local", entrada.guardada).dato.valor, x);
  assert.equal(r.elegir("local", version(y, "r3")).motivo, "revisar");
  y.debtLiquidations.push(...x.debtLiquidations);
  assert.equal(resolver(caso(b, b, y)).estado, "bloqueado");
});

test("reunificación con componentes presentes no se liquida además por separado", () => {
  const b = ficha();
  b.debtContracts.push({ id: "R", componentIds: ["A", "B"] });
  const l = structuredClone(b);
  l.debtLiquidations.push({ targetId: "R" });
  assert.deepEqual(resolver(caso(b, l, b)).dato.valor, l);
  l.debtLiquidations.push({ targetId: "A" });
  assert.equal(resolver(caso(b, l, b)).estado, "bloqueado");
  b.debtContracts.pop();
  l.debtLiquidations.pop();
  l.debtContracts[2].componentIds.push("inexistente");
  assert.equal(resolver(caso(b, l, b)).estado, "bloqueado");
});

test("una decisión huérfana o dos fotos distintas de una misma firma no se aplican", () => {
  const b = ficha(), x = cerrar(b), y = cerrar(b);
  y[foto].total = 33;
  const entrada = caso(b, x, y);
  assert.equal(resolver(entrada).elegir("guardada", entrada.guardada).motivo, "conciliar-cierre");
  const huerfana = ficha();
  huerfana.debtLiquidations.push({ targetId: "sin-contrato" });
  assert.equal(resolver(caso(b, huerfana, b)).estado, "bloqueado");
});

test("una foto histórica no puede sustituir a otra más reciente de la base", () => {
  const closedAt = "2026-11-30T12:00:00Z";
  const base = cerrar(closeMonth(ficha(), "2026-11", { id: "nov", closedAt }));
  const anterior = { ...base, [foto]: { monthKey: "2026-11", closedAt, total: 230 } };
  assert.equal(resolver(caso(base, anterior, base)).motivo, "foto");
});
