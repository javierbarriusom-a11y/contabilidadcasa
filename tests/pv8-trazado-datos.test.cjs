"use strict";
// PV-8 · trazado de datos (22/12/2026, docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md). Fija qué identificadores da HOY cada fuente. Describe, no aprueba.
// Datos ficticios. La parte que necesita la app entera está en pv8-trazado-datos.spec.cjs.
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../canonical-large-payments.js");
const Ledger = require("../canonical-ledger.js");
const P2 = require("../p2-domain.js");

const poliza = (extra) => ({ name: "Seguro ficticio", renewalDate: "2027-03-05", premium: 410, ...extra });
const ids = (extra) => L.assemble({ rows: [], startMonth: "2027-01", today: "2027-01-10", ...extra }).months.flatMap((m) => m.items.map((i) => i.id));

test("seguro: con id propio la identidad aguanta un cambio de nombre y de orden; sin él depende de la posición", () => {
  const otra = poliza({ id: "otra", name: "Otro" });
  assert.ok(ids({ policies: [poliza({ id: "a" }), otra] }).includes("policy:a:2027-03"));
  assert.ok(ids({ policies: [otra, poliza({ id: "a", name: "Renombrado" })] }).includes("policy:a:2027-03"));
  assert.ok(ids({ policies: [poliza()] }).includes("policy:0:2027-03"));
  assert.ok(ids({ policies: [otra, poliza()] }).includes("policy:1:2027-03"), "el mismo seguro cambia de identidad al añadir otro delante");
});

test("documento con fecha: tiene id, pero no guarda importe, cuenta ni divisa", () => {
  const doc = P2.normalizeDocument ? P2.normalizeDocument({ id: "d", deadline: "2027-03-05", amount: 10, cuenta: "x", currency: "EUR" })
    : P2.normalizeState({ documents: [{ id: "d", deadline: "2027-03-05", amount: 10, cuenta: "x", currency: "EUR" }] }).documents[0];
  assert.equal(doc.id, "d");
  assert.equal(doc.deadline, "2027-03-05");
  for (const campo of ["amount", "cuenta", "accountId", "currency"]) assert.equal(campo in doc, false, campo);
});

test("libro: sin cuenta pone CaixaBank y descarta la divisa, así que su cuenta no siempre es una evidencia", () => {
  const { entries } = Ledger.buildLedgerSnapshot({ transactions: [
    { date: "2027-01-05", movement: "SIN CUENTA", amount: -50 },
    { date: "2027-01-05", movement: "DÓLARES", amount: -50, accountId: "mediolanum", currency: "USD" },
  ] });
  assert.deepEqual(entries.map((e) => [e.movement, e.accountId, "currency" in e]), [["SIN CUENTA", "caixabank", false], ["DÓLARES", "mediolanum", false]]);
});
