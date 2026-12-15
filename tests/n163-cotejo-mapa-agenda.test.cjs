"use strict";
// N163 (15/12/2026) · cotejar: el mapa anual de pagos frente a lo que la previsión de caja cuenta en la Agenda. Solo lectura.
const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../canonical-ocurrencias.js");

const item = (date, label, amount, extra = {}) => ({ date, label, kind: "outflow", amount, certeza: "probable", porQue: "día estimado", ...extra });
const agenda = [
  item("2027-03-08", "Seguro del hogar", 410),
  item("2027-02-08", "Colegio", 600), item("2027-02-20", "Colegio", 600),
  item("2027-04-02", "IBI", 900, { certeza: "cierto" }),
  { date: "2027-05-01", label: "Nómina", kind: "income", amount: 2000, certeza: "cierto" },
];

test("casa por nombre y mes; avisa de día e importe distintos y no inventa lo que no casa", () => {
  const r = O.cotejar([
    { id: "a", label: "Seguro del hogar", monthKey: "2027-03", day: 5, amount: 410 },
    { id: "b", label: "colegio", monthKey: "2027-02", day: null, amount: 1200 },
    { id: "c", label: "IBI", monthKey: "2027-04", day: 2, amount: 850 },
    { id: "d", label: "Hacienda", monthKey: "2027-06", day: null, amount: null },
    { id: "e", label: "Nómina", monthKey: "2027-05", day: 1, amount: 2000 },
  ], agenda);
  assert.equal(r.a.fecha, "2027-03-08");
  assert.equal(r.a.coincideDia, false, "la fecha declarada (5) no es la que usa la previsión (8)");
  assert.equal(r.a.coincideImporte, true);
  assert.equal(r.b.coincideDia, null, "el mapa no tiene día: no se compara");
  assert.equal(r.b.importe, 1200, "varias salidas del mes se suman");
  assert.equal(r.b.fecha, "2027-02-08", "y se toma la primera fecha");
  assert.equal(r.b.coincideImporte, true);
  assert.equal(r.c.coincideDia, true);
  assert.equal(r.c.coincideImporte, false);
  assert.equal(r.d, undefined, "lo que no casa no dice nada");
  assert.equal(r.e, undefined, "solo se cotejan salidas");
});

test("entradas raras no rompen", () => {
  assert.deepEqual(O.cotejar(null, null), {});
  assert.deepEqual(O.cotejar([{ label: "x", monthKey: "2027-01" }], agenda), {});
});
