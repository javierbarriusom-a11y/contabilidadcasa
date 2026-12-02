const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../canonical-loan-payoff-plan.js");

// Deuda › Préstamo › «Pagar con mi caja»: el camino de pagar de golpe sin pedir préstamo (cifras sintéticas).
const mk = (id, type, principal, payment, apr, rem) => ({ id, entity: id, type, paymentStatus: "active", currentPrincipal: principal, initialPrincipal: principal, currentPayment: payment, apr, remainingInstallments: rem });
const contratos = () => [
  mk("caro", "Préstamo personal", 3000, 250, 12, 13),
  mk("gratis", "Financiación", 600, 100, 0, 6),
];
const base = { startMonthKey: "2026-12", loan: { capital: 6000, months: 24, tinPct: 8.5 } };

test("caja · sin importe no hay camino de caja; con importe, cancela la deuda con coste y no toca la de 0 %", () => {
  assert.equal(E.plan(contratos(), base).cash, null);
  const r = E.plan(contratos(), { ...base, cashAmount: 3000, cashFeePct: 1 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.cash.cancelled.map((c) => c.id), ["caro"]);
  assert.equal(r.cash.applied, 3000);
  assert.equal(r.cash.fee, 30, "1 % de comisión sobre lo pagado");
  assert.equal(r.cash.outflow, 3030);
  assert.ok(r.cash.saving > 0, "evita los intereses que le quedaban, menos la comisión");
  assert.ok(r.paths.cash.totalCost < r.paths.today.totalCost);
});

test("caja · el suelo del ejercicio: se respeta o se dice el máximo aplicable; sin caja o suelo no se juzga", () => {
  const ok = E.plan(contratos(), { ...base, cashAmount: 3000, cashFeePct: 1, cashToday: 9000, floor: 5000 }).cash.floorCheck;
  assert.equal(ok.ok, true);
  assert.equal(ok.left, 5970);
  const no = E.plan(contratos(), { ...base, cashAmount: 3000, cashFeePct: 1, cashToday: 7000, floor: 5000 });
  assert.equal(no.cash.floorCheck.ok, false);
  assert.equal(no.cash.floorCheck.maxApplicable, 1980.2, "(7000 - 5000) / 1,01");
  assert.ok(no.cash.warnings.some((w) => /por debajo del suelo/.test(w)));
  assert.equal(E.plan(contratos(), { ...base, cashAmount: 3000 }).cash.floorCheck, null);
});

test("caja · a mano puede incluir una deuda al 0 %: avisa de que no ahorra; un importe menor que la deuda la deja en parte", () => {
  const r = E.plan(contratos(), { ...base, cashAmount: 3600, cashSelection: ["caro", "gratis"] });
  assert.deepEqual(r.cash.cancelled.map((c) => c.id).sort(), ["caro", "gratis"]);
  assert.ok(r.cash.warnings.some((w) => /0 %/.test(w)));
  const parcial = E.plan(contratos(), { ...base, cashAmount: 1000 });
  assert.equal(parcial.cash.cancelled[0].full, false);
  assert.equal(parcial.cash.applied, 1000);
});

test("caja · el préstamo y su plan no cambian por añadir la caja", () => {
  const sin = E.plan(contratos(), base);
  const con = E.plan(contratos(), { ...base, cashAmount: 3000 });
  assert.deepEqual(JSON.parse(JSON.stringify(con.paths.withLoan)), JSON.parse(JSON.stringify(sin.paths.withLoan)));
  assert.deepEqual(JSON.parse(JSON.stringify(con.paths.today)), JSON.parse(JSON.stringify(sin.paths.today)));
});
