"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRows } = require("../canonical-daily-engine.js");
const { build } = require("../canonical-ocurrencias.js");
const { projectFromBalance, marginUntilIncome, lowPoint } = require("../canonical-forecast-contract.js");

const asOf = "2026-12-28";
const through = "2027-01-08";
const options = { asOf, through, balance: 10350 };
const margin = { asOf, today: asOf, balance: 10350, floor: 1500, nextIncomeDate: through };
const plan = () => buildRows({
  startDate: "2026-12-01", endDate: through, openingBalances: { checking: 13245 },
  events: [
    { date: "2026-12-24", kind: "outflow", amount: 1 },
    { date: "2027-01-07", kind: "outflow", amount: 623 },
    { date: through, kind: "income", amount: 2000 },
  ],
});

test("M0-c · Agenda, cierre de Previsión y Hoy parten del mismo saldo, incluso con el mes empezado", () => {
  const rows = plan();
  const projected = projectFromBalance(rows, options);
  assert.equal(projected[0].date, asOf);
  assert.equal(projected[0].openingTotal, 10350);
  assert.equal(projected.at(-2).total, 9727);
  assert.equal(projected.at(-1).points.at(-1).beforeTotal, 9727);
  assert.equal(projected.at(-1).points.at(-1).total, 11727);
  assert.equal(lowPoint(projected).value, 9727);
  assert.deepEqual(build(projected, { today: asOf, floor: 1500 }).masJusto,
    { date: "2027-01-07", total: 9727, margen: 8227 });
  assert.deepEqual(marginUntilIncome(rows, margin), { date: "2027-01-07", value: 8227 });
  assert.deepEqual(marginUntilIncome(projected, margin), marginUntilIncome(rows, margin));
  assert.deepEqual(projectFromBalance(projected, options), projected);
});

test("M0-c · no muta ni congela el origen, respeta los flujos y el desfase cero", () => {
  const rows = plan();
  const original = structuredClone(rows);
  const projected = projectFromBalance(rows, { ...options, balance: 13244 });
  assert.deepEqual(projected, rows.filter(r => r.date >= asOf));
  assert.throws(() => projected.at(-1).events[0].amount++, TypeError);
  assert.throws(() => projected.at(-1).points[0].total++, TypeError);
  assert.deepEqual(rows, original);
  rows.at(-1).events[0].amount++;
  assert.equal(projected.at(-1).events[0].amount, 2000);
});

test("M0-c · sin cobertura o sin saldo no hay lectura y no se rellenan huecos", () => {
  const rows = plan();
  for (const partial of [rows.slice(0, -1), rows.filter(r => r.date !== "2027-01-03")])
    assert.equal(projectFromBalance(partial, options), null);
  assert.equal(projectFromBalance(rows, { ...options, balance: null }), null);
  rows.at(-1).points.at(-1).beforeTotal = null;
  assert.equal(projectFromBalance(rows, options), null);
});

test("M0-c · el mínimo intradía previo al cobro difiere del cierre y conserva céntimos", () => {
  const rows = buildRows({ startDate: asOf, endDate: asOf, openingBalances: { checking: 100 },
    events: [{ date: asOf, kind: "outflow", amount: 70.11, priority: 1 },
      { date: asOf, kind: "income", amount: 60, priority: 2 }] });
  const projected = projectFromBalance(rows, { asOf, through: asOf, balance: 110.01 });
  assert.equal(lowPoint(projected).value, 99.9);
  assert.equal(build(projected, { today: asOf, floor: 20 }).masJusto.margen, 19.9);
  assert.deepEqual(marginUntilIncome(rows, { ...margin, balance: 110.01, floor: 20, nextIncomeDate: asOf }),
    { value: 19.9, date: asOf });
});

test("M0-c · dos cuentas explícitas concilian aperturas, cierres, pagos y cobros sin repartir por conjetura", () => {
  const { projectFromAccounts } = require("../canonical-forecast-contract.js");
  const base = plan(), copia = structuredClone(base);
  const datos = { asOf, through, checking: 4730.01, savings: 5619.99 };
  const salida = projectFromAccounts(base, datos);
  assert.equal(salida[0].openingChecking, 4730.01);
  assert.equal(salida.at(-2).checking, 4107.01);
  assert.equal(salida.at(-2).savings, 5619.99);
  assert.equal(salida.at(-1).points.at(-1).beforeChecking, 4107.01);
  assert.equal(salida.at(-1).points.at(-1).checking, 6107.01);
  assert.equal(salida.at(-1).points.at(-1).beforeTotal, 9727);
  assert.equal(build(salida, { today: asOf, floor: 1500 }).masJusto.margen, 8227);
  assert.ok(Object.isFrozen(salida.at(-1).points[0]));
  assert.deepEqual(projectFromAccounts(salida, datos), salida);
  assert.deepEqual(base, copia);
  assert.equal(projectFromAccounts(base, { ...datos, savings: null }), null);
  base.at(-1).points[0].savings += 0.01;
  assert.equal(projectFromAccounts(base, datos), null);
});

test("M0-c · detecta saltos de un céntimo entre cuentas incluso si el total coincide", () => {
  const { projectFromAccounts } = require("../canonical-forecast-contract.js");
  for (const [segmento, prefijo] of [["apertura", "opening"], ["movimiento", "before"], ["cierre", ""]]) {
    const filas = plan();
    const fila = segmento === "movimiento" ? filas.at(-1).points.at(-1) : filas.at(-1);
    fila[prefijo ? prefijo + "Checking" : "checking"] += 0.01;
    fila[prefijo ? prefijo + "Savings" : "savings"] -= 0.01;
    assert.equal(projectFromAccounts(filas, { asOf, through, checking: 4730.01, savings: 5619.99 }), null, segmento);
  }
});

test("el ensayo exige dos cuentas distintas con origen y corte compatibles", () => {
  const { projectFromAccounts } = require("../canonical-forecast-contract.js");
  const corte = require("../tools/marea-corte.cjs");
  const banco = (id, value, date = asOf, source = "declarado") => ({ id, known: { value, date, source } });
  const a = banco("caixa", 4730.01), b = banco("mediolanum", 5619.99);
  const datos = corte([b, a], asOf);
  assert.deepEqual(datos, { asOf, checking: 4730.01, savings: 5619.99, estimado: false });
  const estimar = id => banco(id, 0, "", "estimado");
  assert.equal(corte([estimar(a.id), estimar(b.id)], asOf).estimado, true);
  for (const otro of [a, estimar(b.id), banco(b.id, null), banco(b.id, 1, through),
    banco(b.id, 1, "2026-12-27"), banco(b.id, 1, asOf, "extracto")]) {
    assert.equal(corte([a, otro], asOf), null);
  }
  assert.equal(corte([a, b, b], asOf), null);
  assert.equal(corte([estimar(a.id), estimar(b.id)], "2026-02-30"), null);
  const proyectar = rows => projectFromAccounts(rows, { ...datos, through });
  const una = proyectar(plan());
  assert.ok(una);
  assert.deepEqual(proyectar(una), una);
});
