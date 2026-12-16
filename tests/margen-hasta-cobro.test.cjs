const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRows } = require("../canonical-daily-engine.js");
const { marginUntilIncome } = require("../canonical-forecast-contract.js");

const asOf = "2026-12-30";
const nextIncomeDate = "2027-01-03";
const inputs = { asOf, today: asOf, nextIncomeDate, balance: 2000, floor: 1500 };
function plan(events) {
  return buildRows({ startDate: asOf, endDate: nextIncomeDate, openingBalances: { checking: 9000 }, events });
}

test("Hasta cobrar usa el saldo de Hoy y cruza el año sin contar el ingreso ni los pagos posteriores", () => {
  const rows = plan([
    { date: "2026-12-31", kind: "outflow", amount: 100 },
    { date: "2027-01-01", kind: "outflow", amount: 200 },
    { date: nextIncomeDate, kind: "outflow", amount: 25.75, priority: 10 },
    { date: nextIncomeDate, kind: "income", amount: 1500, priority: 20 },
    { date: nextIncomeDate, kind: "outflow", amount: 1900, priority: 30 },
  ]);
  assert.deepEqual(marginUntilIncome(rows, inputs), { value: 174.25, date: nextIncomeDate });
  assert.equal(rows[0].openingTotal, 9000);
});

test("El mínimo puede ser negativo y anterior al último día, incluso con un cobro fijado a mano", () => {
  const rows = plan([
    { date: "2027-01-01", kind: "outflow", amount: 600 },
    { date: "2027-01-02", kind: "income", amount: 800 },
  ]);
  assert.deepEqual(marginUntilIncome(rows, inputs), { value: -100, date: "2027-01-01" });
  assert.deepEqual(marginUntilIncome(rows, { ...inputs, today: nextIncomeDate }), { value: 700, date: nextIncomeDate });
});

test("La apertura cuenta y se admite un suelo cero", () => {
  const rows = plan([{ date: asOf, kind: "income", amount: 1000 }]);
  assert.deepEqual(marginUntilIncome(rows, { ...inputs, floor: 0 }), { value: 2000, date: asOf });
});

test("Sin un tramo íntegro o sin saldos válidos no hay cifra hasta cobrar", () => {
  const rows = plan([]);
  for (const partial of [[], rows.slice(1), rows.slice(0, -1), rows.filter((_, i) => i !== 2)]) {
    assert.equal(marginUntilIncome(partial, inputs), null);
  }
  for (const change of [{ balance: null }, { floor: NaN }, { today: "2027-01-04" }, { nextIncomeDate: "" }]) {
    assert.equal(marginUntilIncome(rows, { ...inputs, ...change }), null);
  }
  rows[2].total = null;
  assert.equal(marginUntilIncome(rows, inputs), null);
});

test("El plazo puede superar la ventana del gráfico y terminar con una fecha manual sin ingreso", () => {
  const endDate = "2027-03-01";
  const rows = buildRows({ startDate: asOf, endDate, openingBalances: { checking: 9000 },
    events: [{ date: endDate, kind: "outflow", amount: 350 }] });
  assert.deepEqual(marginUntilIncome(rows, { ...inputs, nextIncomeDate: endDate }), { value: 150, date: endDate });
});

test("Sin el orden de los apuntes del cobro no se presupone que todo el ingreso esté disponible", () => {
  const rows = plan([{ date: nextIncomeDate, kind: "income", amount: 2000 }]);
  delete rows.at(-1).points;
  assert.equal(marginUntilIncome(rows, inputs), null);
});
