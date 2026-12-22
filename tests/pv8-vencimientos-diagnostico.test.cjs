"use strict";
// PV-8 · diagnóstico (22/12/2026, docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md). Fija lo que HOY acreditan y lo que no los dos emparejadores de vencimientos,
// para que PV-8 no los use como identidad. Describe el comportamiento actual: no lo aprueba. Datos ficticios.
const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../canonical-ocurrencias.js");
const L = require("../canonical-large-payments.js");

const salida = (date, label, amount, extra = {}) => ({ date, label, kind: "outflow", amount, certeza: "probable", porQue: "día estimado", ...extra });
const pago = (id, label, monthKey, amount, day = null) => ({ id, label, monthKey, amount, day });

test("cotejar es una pista: dos vencimientos homónimos se atribuyen el mismo y único movimiento", () => {
  const r = O.cotejar([pago("coche-1", "Seguro coche", "2027-03", 300), pago("coche-2", "Seguro coche", "2027-03", 300)], [salida("2027-03-08", "Seguro coche", 300, { serie: "expense|a", mes: "2027-03" })]);
  assert.equal(r["coche-1"].coincideImporte, true);
  assert.equal(r["coche-2"].coincideImporte, true);
});

test("cotejar suma series distintas con el mismo nombre y no devuelve la serie ni los candidatos", () => {
  const r = O.cotejar([pago("p", "Seguro", "2027-03", 500)], [salida("2027-03-02", "Seguro", 200, { serie: "expense|a" }), salida("2027-03-20", "Seguro", 300, { serie: "expense|b" })]);
  assert.equal(r.p.importe, 500);
  assert.equal(r.p.coincideImporte, true);
  assert.equal("serie" in r.p || "candidatos" in r.p, false);
});

test("cotejar usa el mes de la fecha, no el de origen: lo movido al mes siguiente deja de casar", () => {
  const movido = salida("2027-04-04", "IBI", 900, { serie: "expense|ibi", mes: "2027-03" });
  assert.deepEqual(O.cotejar([pago("ibi", "IBI", "2027-03", 900)], [movido]), {});
  assert.ok(O.cotejar([pago("ibi", "IBI", "2027-04", 900)], [movido]).ibi, "y casa con el mes al que no pertenece");
});

test("cotejar tolera 0,50 € y no reconoce el mismo pago con otro nombre", () => {
  assert.equal(O.cotejar([pago("a", "IBI", "2027-03", 900)], [salida("2027-03-08", "IBI", 900.5)]).a.coincideImporte, true);
  assert.deepEqual(O.cotejar([pago("a", "Seguro hogar Ficticia", "2027-03", 410)], [salida("2027-03-08", "Seguro hogar", 410)]), {});
});

const mapa = (values, policies) => L.assemble({ rows: values.map(([label, amount]) => ({ id: label, label, values: { "2027-03": amount } })), policies, startMonth: "2027-01", today: "2027-01-10" });
const marzo = (m) => m.months.find((r) => r.monthKey === "2027-03");

test("el mapa anual une el mismo pago una sola vez", () => {
  const m = mapa([["Seguro hogar", 410]], [{ id: "h", name: "Seguro hogar Ficticia", renewalDate: "2027-03-05", premium: 410 }]);
  assert.equal(marzo(m).total, 410);
  assert.equal(m.merged.length, 1);
});

test("falso positivo del mapa anual: dos pagos distintos de importe parecido se cuentan como uno", () => {
  const m = mapa([["Colegio", 405]], [{ id: "c", name: "Seguro coche", renewalDate: "2027-03-05", premium: 400 }]);
  assert.deepEqual(m.merged.map((x) => [x.plan, x.with]), [["Colegio", "Seguro coche"]]);
  assert.equal(marzo(m).total, 400, "los dos pagos suman 805");
});

test("falso positivo del mapa anual: un solo seguro absorbe dos partidas del plan", () => {
  const m = mapa([["Colegio", 402], ["Derrama", 398]], [{ id: "c", name: "Seguro coche", renewalDate: "2027-03-05", premium: 400 }]);
  assert.equal(m.merged.length, 2);
  assert.equal(marzo(m).total, 400, "los tres pagos suman 1.200");
});
