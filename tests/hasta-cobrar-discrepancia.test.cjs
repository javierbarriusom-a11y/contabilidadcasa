const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRows, coverageUntilNextIncome } = require("../canonical-daily-engine.js");
const { marginUntilIncome } = require("../canonical-forecast-contract.js");

// Discrepancia de «Disponible hasta cobrar» en la Agenda (docs/DISCREPANCIA_HASTA_COBRAR_2026-12-20.md). Datos SINTÉTICOS con la forma de la demo
// (reloj 20/12/2026): gasto variable de 56 €/día en diciembre y 57 €/día en enero, nóminas el 8/01 y un cobro de 500 € de diciembre vencido el 8/12.
// Moverlo «solo esta vez» al 23/12 (PV-1) hace de él el siguiente cobro: la ventana pasa de 20/12–7/01 a 20/12–22/12 y el titular sube 903 €
// (los gastos del 23/12 al 7/01 que salen de la ventana), no 500 €. No hay doble cómputo: el cobro movido queda fuera de la ventana y el ancla no cambia.
const HOY = "2026-12-20";
const SALDO = 10350; // el saldo de Hoy (ancla): no depende del plan
const SUELO = 1500;

function eventos(fechaCobroDiciembre) {
  const out = [];
  for (let d = new Date(Date.UTC(2026, 11, 1)); d <= new Date(Date.UTC(2027, 0, 31)); d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);
    out.push({ date, kind: "outflow", label: "Gasto variable estimado", amount: date < "2027-01-01" ? 56 : 57, priority: 90 });
  }
  out.push({ date: fechaCobroDiciembre, kind: "income", label: "Cobro sintético", serie: "income|cobro-sintetico", amount: 500, priority: 10 });
  out.push({ date: "2027-01-08", kind: "income", label: "Cobro sintético", serie: "income|cobro-sintetico", amount: 500, priority: 10 });
  out.push({ date: "2027-01-08", kind: "income", label: "Nómina A", amount: 3000, priority: 10 });
  out.push({ date: "2027-01-08", kind: "income", label: "Nómina B", amount: 2000, priority: 10 });
  out.push({ date: "2027-01-08", kind: "outflow", label: "Vivienda", amount: 750, priority: 30 });
  return out;
}

// Lo mismo que hace Hoy: el siguiente cobro sale de coverageUntilNextIncome (cualquier ingreso posterior a la fecha de los saldos) y la cifra, de marginUntilIncome.
function titular(fechaCobroDiciembre, nextIncomeDate) {
  const rows = buildRows({ startDate: "2026-12-01", endDate: "2027-01-31", openingBalances: { checking: 15256 }, events: eventos(fechaCobroDiciembre) });
  const coverage = coverageUntilNextIncome({ asOfDate: HOY, checkingBalance: 4730, events: rows.flatMap((r) => r.events || []) });
  const hasta = nextIncomeDate || coverage.nextIncomeDate;
  const cifra = marginUntilIncome(rows, { asOf: HOY, today: HOY, nextIncomeDate: hasta, balance: SALDO, floor: SUELO });
  const ventana = rows.filter((r) => r.date >= HOY && r.date <= hasta);
  return { nextIncomeDate: coverage.nextIncomeDate, cifra, apertura: ventana[0].openingTotal, ventana };
}

test("Sin mover: el cobro vencido del 8/12 queda antes de la ventana; se mide hasta las nóminas del 8/01 y el mínimo es el 7/01", () => {
  const antes = titular("2026-12-08");
  assert.equal(antes.nextIncomeDate, "2027-01-08");
  assert.deepEqual(antes.cifra, { value: 7779, date: "2027-01-07" });
  assert.equal(antes.ventana.flatMap((r) => r.events).filter((e) => e.kind === "income" && e.date < "2027-01-08").length, 0);
});

test("Movido al 23/12 (PV-1): el cobro de 500 € pasa a ser el siguiente cobro, la ventana se acorta y el titular sube 903 €, no 500 €", () => {
  const antes = titular("2026-12-08");
  const despues = titular("2026-12-23");
  assert.equal(despues.nextIncomeDate, "2026-12-23");
  assert.deepEqual(despues.cifra, { value: 8682, date: "2026-12-22" });
  assert.equal(despues.cifra.value - antes.cifra.value, 903);
  // 903 € = el gasto variable del 23/12 al 7/01 que deja de estar en la ventana (9 × 56 + 7 × 57); los 500 € no entran (llegan el día que la cierra).
  assert.equal(9 * 56 + 7 * 57, 903);
  // El ancla es el saldo de Hoy: la serie del plan baja 500 € al 20/12 (el cobro sale de antes de hoy), pero la cifra no lo hereda.
  assert.equal(antes.apertura - despues.apertura, 500);
});

test("Sin doble cómputo: medida hasta las mismas nóminas del 8/01, mover el cobro dentro de la ventana suma exactamente su importe", () => {
  const antes = titular("2026-12-08", "2027-01-08");
  const despues = titular("2026-12-23", "2027-01-08");
  assert.deepEqual(despues.cifra, { value: 8279, date: "2027-01-07" });
  assert.equal(despues.cifra.value - antes.cifra.value, 500);
});

test("Movido después de las nóminas (fase 4, hasta el 10/01): la ventana y la cifra no cambian", () => {
  assert.deepEqual(titular("2027-01-10").cifra, titular("2026-12-08").cifra);
  assert.equal(titular("2027-01-10").nextIncomeDate, "2027-01-08");
});
