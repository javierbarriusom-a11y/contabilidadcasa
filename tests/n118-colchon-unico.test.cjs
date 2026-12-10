"use strict";
// N118 (10/12/2026) · una sola medida de colchón en toda la app: (liquidez − reserva protegida) ÷ (gasto corriente + cuotas de deuda).
// Cifras INVENTADAS; la reserva es la misma que usa el agente de ahorro para el mes siguiente.
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../canonical-forecast-contract.js");
const Agent = require("../canonical-savings-agent.js");

const filas = Array.from({ length: 14 }, (_, i) => ({
  detailMonthKey: `${2026 + Math.floor((11 + i) / 12)}-${String(((11 + i) % 12) + 1).padStart(2, "0")}`,
  coreSpend: 4250, car: 300, refi: 180, outflowsBeforeSaving: 4730, totalLiquidity: 13020,
}));

test("N118 · lo que se paga al mes es gasto corriente + cuotas (media de los 12 primeros meses)", () => {
  assert.equal(C.monthlyObligations(filas), 4730);
  assert.equal(C.monthlyObligations([]), 0);
});

test("N118 · la reserva del mes es el suelo más lo que se paga el mes siguiente, la misma del agente de ahorro", () => {
  assert.equal(C.cushionReserveAt(filas, 0, 2500), 7230);
  assert.equal(C.cushionReserveAt(filas, 0, 2500), Agent.nextMonthReserve(filas, 0, 2500));
  assert.equal(C.cushionReserveAt(filas, 5, 1000), Agent.nextMonthReserve(filas, 5, 1000));
});

test("N118 · colchón = (liquidez − reserva) ÷ lo que se paga al mes, con una décima", () => {
  assert.equal(C.cushionMonthsOverReserve(13020, 7230, 4730), 1.2);
  assert.equal(C.cushionMonthsOverReserve(10350, 7230, 4730), 0.7, "hoy: 3.120 ÷ 4.730");
  assert.equal(C.cushionMonthsAt(filas, 0, 2500), 1.2);
  assert.equal(C.cushionMonthsAtDate(filas, "2026-12-10", 10350, 2500), 0.7);
});

test("N118 · por debajo de la reserva el colchón es negativo; sin gasto o sin liquidez no se inventa una cifra", () => {
  assert.ok(C.cushionMonthsOverReserve(5000, 7230, 4730) < 0);
  assert.equal(C.cushionMonthsOverReserve(13020, 7230, 0), null);
  assert.equal(C.cushionMonthsOverReserve(null, 7230, 4730), null);
});

test("N118 · el colchón de hoy lo calcula el contrato y Hoy lo lee de ahí", () => {
  const hoy = C.cushionToday(filas, 10350, 2500, 4730);
  assert.deepEqual({ reserve: hoy.reserve, amount: hoy.amount, months: hoy.months }, { reserve: 7230, amount: 3120, months: 0.7 });
  assert.equal(C.cushionToday(filas, 10350, 2500, 0).months, 0, "sin gasto, 0 meses y no NaN");
});
