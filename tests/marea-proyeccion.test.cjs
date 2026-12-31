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

test("M0-c · contrasta el mismo corte sin esconder mínimos posteriores ni desplazar dos veces", () => {
  const comparar = require("../tools/marea-paridad.cjs");
  const cuentas = ["caixa", "mediolanum"].map((id, i) => ({
    id, known: { source: "declarado", date: asOf, value: i ? 5000 : 5350 },
  }));
  const params = { ...margin, today: "2026-12-30" };
  const rows = plan();
  const copia = structuredClone(rows);
  const resultado = comparar(rows, cuentas, params);
  assert.equal(resultado.coincide, true);
  assert.equal(resultado.agenda.margen, 8227);
  assert.equal(resultado.diferenciaCentimos, 0);
  assert.deepEqual(rows, copia);
  assert.equal(comparar(rows, cuentas, { ...params, balance: 10350.01 }), null);
  assert.equal(comparar(rows, cuentas, { ...params, nextIncomeDate: "2027-01-07" }), null);
  assert.equal(comparar(rows, cuentas.map(c => ({ ...c, known: { ...c.known, source: "estimado", date: "" } })), params), null);
  const conCobro = buildRows({ startDate: asOf, endDate: through, openingBalances: { checking: 10350 },
    events: [{ date: "2026-12-29", kind: "income", amount: 100 }, { date: through, kind: "income", amount: 2000 }] });
  assert.equal(comparar(conCobro, cuentas, params), null);
});

test("M0-c · un cargo posterior al ingreso no modifica el margen previo, sigue en Agenda", () => {
  const comparar = require("../tools/marea-paridad.cjs");
  const cuentas = ["caixa", "mediolanum"].map((id, i) => ({
    id, known: { source: "declarado", date: asOf, value: i ? 0 : 100 },
  }));
  const rows = buildRows({ startDate: asOf, endDate: asOf, openingBalances: { checking: 100 },
    events: [{ date: asOf, kind: "outflow", amount: 10.01, priority: 1 },
      { date: asOf, kind: "income", amount: 30, priority: 2 },
      { date: asOf, kind: "outflow", amount: 90, priority: 3 }] });
  const params = { ...margin, balance: 100, floor: 20, nextIncomeDate: asOf };
  const resultado = comparar(rows, cuentas, params);
  assert.equal(resultado.coincide, true);
  assert.equal(resultado.agenda.margen, 69.99);
  assert.equal(build(rows, { today: asOf, floor: 20 }).masJusto.margen, 9.99);
  assert.equal(comparar(rows, cuentas, { ...params, today: "2026-02-30" }), null);
});

test("M0-c · solo dos cierres confirmados del día anterior permiten comparar sin repetir movimientos", () => {
  const comparar = require("../tools/marea-paridad.cjs");
  const date = "2026-12-27";
  const cuentas = ["caixa", "mediolanum"].map((id, i) => ({
    id, known: { source: "extracto", date, value: i ? 5000 : 5350 },
  }));
  const extractos = cuentas.map(({ id, known }, i) => {
    const account = i ? "Mediolanum" : "CaixaBank";
    return { id, cierreConfirmado: date, rows: [
      { account, date, amount: 100, balance: known.value + 10 },
      { account, date, amount: -10, balance: known.value },
    ] };
  });
  extractos[1].rows.reverse();
  const { addRange } = require("../canonical-ledger-coverage.js");
  const cobertura = extractos.reduce((store, lote) => addRange(store, {
    account: lote.rows[0].account, from: date, to: date, source: "declarado",
  }), null);
  const evaluar = (lotes, registro = cobertura) => comparar(plan(), cuentas,
    { ...margin, extractos: lotes, cobertura: registro });
  assert.equal(evaluar(extractos, null), null);
  for (const cambio of [
    { source: "deducido" }, { source: "estimado" }, { account: "Otra" },
    { to: "2026-12-26" }, { from: "2026-02-30" },
  ]) {
    const caso = structuredClone(cobertura);
    Object.assign(caso.ranges[1], cambio);
    assert.equal(evaluar(extractos, caso), null);
  }
  const sinCierre = structuredClone(extractos);
  delete sinCierre[0].cierreConfirmado;
  assert.equal(evaluar(sinCierre), null);
  const deshecho = structuredClone(cobertura);
  deshecho.ranges.pop();
  assert.equal(evaluar(extractos, deshecho), null);
  const copia = structuredClone(extractos);
  const resultado = evaluar(extractos);
  assert.equal(resultado?.coincide, true);
  assert.equal(resultado.hoy.value, 8227);
  assert.deepEqual(extractos, copia);
  assert.equal(evaluar(undefined), null);
  for (const cambio of [
    e => e.pop(), e => { e[0].cierreConfirmado = asOf; },
    e => { e[1].rows[0].amount += 0.01; },
    e => { e[0].rows[0].account = ""; },
    e => { e[0].rows[0].balance = null; },
    e => { e[0].rows[0].date = "2026-02-30"; },
    e => { e[0].rows[0].amount = 10; },
    e => { e[0].rows[1].balance += 1; e[0].rows[1].amount += 1; },
  ]) {
    const caso = structuredClone(extractos);
    cambio(caso);
    assert.equal(evaluar(caso), null);
  }
  cuentas[1].known.date = "2026-12-26";
  assert.equal(evaluar(extractos), null);
});

test("M0-c · Agenda completa conserva el histórico, el cobro y la serie de origen", () => {
  const serie = require("../tools/marea-serie.cjs");
  const motor = require("../canonical-forecast-contract.js");
  const rows = plan();
  const copia = structuredClone(rows);
  const corte = { asOf, checking: 5350, savings: 5000 };
  const hoy = { caixa: 5350, mediolanum: 5000, total: 10350 };
  for (const fallo of [null, { ...hoy, total: 10350.01 }, { ...hoy, total: 10349.99 },
    { ...hoy, caixa: 5349.99, mediolanum: 5000.01 }, { ...hoy, caixa: null }])
    assert.equal(serie(rows, asOf, corte, motor, fallo), rows);
  const salida = serie(rows, asOf, corte, motor, hoy);
  assert.notEqual(salida, rows);
  assert.deepEqual(salida.map(r => r.date), rows.map(r => r.date));
  assert.equal(salida[0], rows[0]);
  assert.equal(salida.at(-2).total, 9727);
  assert.equal(salida.at(-1).total, 11727);
  assert.deepEqual(serie(salida, asOf, corte, motor, hoy), salida);
  assert.deepEqual(rows, copia);
  for (const datos of [null, { ...corte, asOf: through }, { ...corte, checking: null }])
    assert.equal(serie(rows, asOf, datos, motor, hoy), rows);
  assert.equal(serie(rows, asOf, corte, {}, hoy), rows);
  const incompleta = rows.filter(r => r.date !== "2027-01-04");
  assert.equal(serie(incompleta, asOf, corte, motor, hoy), incompleta);
});

test("M0-c · cambiar de escenario, volver y avanzar el día no reutiliza saldos anteriores", () => {
  const serie = require("../tools/marea-serie.cjs");
  const motor = require("../canonical-forecast-contract.js");
  const corte = { asOf, checking: 5350, savings: 5000 };
  const hoy = { caixa: 5350, mediolanum: 5000, total: 10350 };
  const base = plan();
  const alternativa = buildRows({
    startDate: "2026-12-01", endDate: through, openingBalances: { checking: 13245 },
    events: [{ date: "2027-01-07", kind: "outflow", amount: 623.01 },
      { date: through, kind: "income", amount: 2000 }],
  });
  const pintar = filas => serie(filas, asOf, corte, motor, hoy);
  assert.equal(pintar(base).at(-2).total, 9727);
  assert.equal(pintar(alternativa).at(-2).total, 9726.99);
  assert.equal(pintar(base).at(-2).total, 9727);
  const manana = "2026-12-29";
  assert.equal(serie(base, manana, corte, motor, hoy), base);
  const actualizado = serie(base, manana, { ...corte, asOf: manana, checking: 5340 }, motor,
    { ...hoy, caixa: 5340, total: 10340 });
  assert.equal(actualizado.at(-2).total, 9717);
  assert.equal(actualizado.find(r => r.date === asOf), base.find(r => r.date === asOf));
});

test("M0-c · reutiliza solo la misma lectura e invalida cambios internos sin sustituir el array", () => {
  const leer = require("../tools/marea-relectura.cjs")(require("../tools/marea-serie.cjs"));
  const motor = require("../canonical-forecast-contract.js");
  const rows = plan();
  const corte = { asOf, checking: 5350, savings: 5000 };
  const hoy = { caixa: 5350, mediolanum: 5000, total: 10350 };
  leer.contexto({}, {});
  const pintar = () => leer(rows, asOf, corte, motor, hoy);
  const inicial = pintar();
  assert.notEqual(inicial, rows);
  assert.equal(pintar(), inicial);
  const dia = rows.at(-2);
  dia.events[0].label = "Cambio de concepto";
  const cambio = pintar();
  assert.notEqual(cambio, inicial);
  assert.equal(cambio.at(-2).events[0].label, dia.events[0].label);
  assert.equal(pintar(), cambio);
  const punto = dia.points.at(-1);
  const valor = punto.total;
  punto.total = NaN;
  assert.equal(pintar(), rows);
  punto.total = valor;
  const restaurada = pintar();
  assert.notEqual(restaurada, rows);
  hoy.total += 0.01;
  assert.equal(pintar(), rows);
  corte.checking += 0.01;
  hoy.caixa += 0.01;
  const nueva = pintar();
  assert.equal(nueva.at(-2).total, 9727.01);
  assert.equal(pintar(), nueva);
  assert.notEqual(leer(rows.slice(), asOf, corte, motor, hoy), nueva);
});

test("M0-c · la misma serie no cruza sesiones ni hogares, incluso con importes idénticos", () => {
  const leer = require("../tools/marea-relectura.cjs")(require("../tools/marea-serie.cjs"));
  const motor = require("../canonical-forecast-contract.js");
  const rows = plan();
  const pintar = () => leer(rows, asOf, { asOf, checking: 5350, savings: 5000 }, motor,
    { caixa: 5350, mediolanum: 5000, total: 10350 });
  const turno = {}, casa = {};
  assert.equal(pintar(), rows);
  leer.contexto(turno, casa);
  const a = pintar();
  assert.notEqual(a, rows);
  leer.contexto(turno, casa);
  assert.equal(pintar(), a);
  leer.contexto(turno, {});
  const b = pintar();
  assert.notEqual(b, a);
  assert.deepEqual(b, a);
  leer.contexto(turno, casa);
  const vuelta = pintar();
  assert.notEqual(vuelta, a);
  leer.contexto({}, casa);
  const c = pintar();
  assert.notEqual(c, vuelta);
  leer.contexto(turno);
  assert.equal(pintar(), rows);
  leer.contexto(turno, casa);
  const d = pintar();
  leer.contexto();
  leer.contexto(turno, casa);
  assert.notEqual(pintar(), d);
});
