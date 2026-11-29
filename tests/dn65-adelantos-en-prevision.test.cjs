// D-N65 (29/11/2026) · la previsión cuenta lo que os deben: los adelantos pendientes con fecha entran ese día como un cobro, entero y
// sin mover el resto del ingreso; los sin fecha, los vencidos y los que ya parecen haber llegado no cuentan. Cifras INVENTADAS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const A = require("../canonical-adelantos.js");
const S = require("../canonical-stress-scenarios.js");
const engine = require("../canonical-engine.js");
const deps = { monthly: engine, dailyInput: require("../canonical-daily-input.js"), daily: require("../canonical-daily-engine.js"), dailyOptions: {} };
const root = path.join(__dirname, "..");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const store = A.normalizar({ adelantos: {
  contado: { importe: 120, quien: "Seguro INVENTADO", fecha: "2026-12-10", estado: "pendiente", dia: "2026-11-05", gasto: 150 },
  otro: { importe: 30, quien: "", fecha: "2027-01-20", estado: "pendiente", dia: "2026-11-06", gasto: 30 },
  sinFecha: { importe: 40, fecha: "", estado: "pendiente", dia: "2026-11-07", gasto: 40 },
  vencido: { importe: 55, fecha: "2026-11-10", estado: "pendiente", dia: "2026-10-01", gasto: 55 },
  llegado: { importe: 70, fecha: "2026-12-01", estado: "pendiente", dia: "2026-11-02", gasto: 70 },
  cobrado: { importe: 99, fecha: "2026-12-05", estado: "cobrado", cobroId: "c1", dia: "2026-11-01", gasto: 99 },
} });
const ingresos = [
  { id: "ing-llegado", fecha: "2026-11-15", importe: 70 }, // la devolución de «llegado», ya en el banco antes de los saldos
  { id: "ing-futuro", fecha: "2026-11-25", importe: 120 }, // posterior al día de los saldos: no está en el saldo, no descuenta
];

test("D-N65 · qué cuenta la previsión: con fecha desde el día de los saldos; sin fecha, vencidos y ya llegados, no", () => {
  const r = A.paraPrevision(store, { desde: "2026-11-20", ingresos });
  assert.deepEqual(r.contados.map((a) => a.id), ["contado", "otro"], "por fecha");
  assert.deepEqual(r.sinFecha.map((a) => a.id), ["sinFecha"]);
  assert.deepEqual(r.vencidos.map((a) => a.id), ["vencido"]);
  assert.deepEqual(r.yaLlegados.map((a) => a.id), ["llegado"], "un ingreso que encaja hasta el día de los saldos ya está en el saldo");
  assert.equal(r.total, 150);
  assert.equal(r.noContado, 165);
  assert.equal(A.paraPrevision(A.normalizar({}), { desde: "2026-11-20" }).total, 0);
});

function mes(monthKey, eventos = true) {
  return {
    month: monthKey, monthKey, income: 3000, coreSpend: 2000, variableOperationalSpend: 600, car: 0, refi: 0, projectOutflow: 0, endOfMonthOutflows: 0,
    incomeEvents: eventos ? [{ concept: "Nómina INVENTADA", amount: 3000, date: `${monthKey}-25`, day: 25 }] : [], expenseEvents: [],
  };
}
function input(policy = {}, eventos = true) {
  return {
    openingBalances: { checking: 4000, savings: 6000 },
    policy: { incomeFactor: 1, annualIncomeGrowth: 0, expenseFactor: 1, annualInflation: 0, plannedMonthlySaving: 300, autoCapSavings: true, ...policy },
    months: ["2026-11", "2026-12", "2027-01", "2027-02"].map((k) => mes(k, eventos)),
  };
}
const total = (rows, date) => rows.find((row) => row.date === date).total;

for (const [nombre, policy, eventos] of [
  ["con la nómina con día", {}, true],
  ["sin eventos de ingreso (el ingreso va el 8)", {}, false],
  ["con factor de ingreso y subida anual", { incomeFactor: 1.07, annualIncomeGrowth: 3 }, true],
]) {
  test(`D-N65 · el cobro cae entero en su día y nada más se mueve, ${nombre}`, () => {
    const base = input(policy, eventos);
    const { contados } = A.paraPrevision(store, { desde: "2026-11-20", ingresos });
    const f = (i) => policy.incomeFactor === undefined ? 1 : policy.incomeFactor * Math.pow(1 + policy.annualIncomeGrowth / 100, i / 12);
    const conCobros = { ...base, months: A.enMeses(base.months, contados, f) };
    assert.equal(base.months[1].incomeEvents.length, eventos ? 1 : 0, "la entrada de siempre no se toca");
    assert.equal(conCobros.months[1].adelantos, 120);
    const antes = S.run(base, deps);
    const despues = S.run(conCobros, deps);
    assert.equal(despues.valid, true, "las invariantes del motor diario siguen en verde");
    const dif = (date) => Math.round((total(despues.rows, date) - total(antes.rows, date)) * 100) / 100;
    assert.equal(dif("2026-12-09"), 0, "el día antes, igual");
    assert.equal(dif("2026-12-10"), 120, "ese día, 120 € más");
    assert.equal(dif("2026-12-31"), 120);
    assert.equal(dif("2027-01-19"), 120);
    assert.equal(dif("2027-01-20"), 150, "y el segundo, el suyo");
    assert.equal(dif("2027-02-28"), 150);
    const nomina = eventos ? "2026-12-25" : "2026-12-08";
    const salto = (rows) => total(rows, nomina) - total(rows, previo(nomina));
    assert.ok(Math.abs(salto(despues.rows) - salto(antes.rows)) < 0.02, "el ingreso de siempre llega igual, su día");
  });
}

function previo(iso) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
}

test("D-N65 · app.js lo mete en la entrada del motor en un solo sitio, y la Previsión dice qué cuenta y qué no", () => {
  const app = codigoApp();
  const entrada = app.slice(app.indexOf("function canonicalEngineInput("), app.indexOf("function canonicalScenarioRows("));
  assert.match(entrada, /months: globalThis\.adelantosEnPrevision\?\.\(months\) \|\| months/);
  assert.equal((app.match(/adelantosEnPrevision/g) || []).length, 1, "un solo punto: Hoy, Escenarios y Previsión leen la misma entrada");
  const ui = fs.readFileSync(path.join(root, "adelantos-ui.js"), "utf8");
  assert.match(ui, /root\.adelantosEnPrevision = enPrevision/);
  assert.match(ui, /state\?\.balanceDate/, "desde el día de los saldos, no desde hoy");
  const prev = fs.readFileSync(path.join(root, "views/prevision-v2.js"), "utf8");
  assert.match(prev, /Si no llega, la caja estará/);
  assert.match(prev, /Si no llegan, la caja estará/);
  assert.doesNotMatch(prev, /la previsión no lo cuenta\. Si llega/, "la nota de N8 ya no dice que no lo cuenta");
});
