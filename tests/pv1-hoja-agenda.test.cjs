const { test } = require("node:test");
const assert = require("node:assert/strict");
const O = require("../canonical-ocurrencias.js");

test("PV-1 · desde la Agenda se mueve dentro del mes desde hoy, o hasta el 10 del siguiente; sin pedir margen, solo su mes", () => {
  const item = { serie: "expense|x", mes: "2026-12", date: "2026-12-12", kind: "outflow", amount: 90 };
  const mover = (fecha, margen = O.margenAgenda("2026-12", fecha)) => O.resolverOcurrencia({ item, respuesta: "mover", today: "2026-12-10", fecha, margen });
  assert.deepEqual([mover("2026-12-10").ok, mover("2027-01-01").ok, mover("2027-01-10").ok], [true, true, true]);
  assert.equal(mover("2027-01-10").mes, "2026-12");
  assert.equal(mover("2026-12-09").motivo, "pasado");
  assert.equal(mover("2027-01-11").motivo, "mas-alla-del-10");
  assert.equal(mover("2026-11-30").ok, false);
  assert.equal(mover("2027-01-05", "").motivo, "otro-mes");
});
