"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { buildLedgerSnapshot } = require("../canonical-ledger.js");
const fila = { date: "2026-12-10", valueDate: "2026-12-10", movement: "CAFE FICTICIO", details: "", amount: -3.2, balance: null, accountId: "caixabank" };
const libro = (transactions) => buildLedgerSnapshot({ transactions, actuals: [] }).entries;

test("el libro cuenta el segundo cargo numerado y sigue apartando el que no lleva número", () => {
  assert.deepEqual(libro([fila, { ...fila, ocurrencia: 2 }]).map((e) => Boolean(e.duplicateOf)), [false, false]);
  assert.deepEqual(libro([fila, { ...fila }]).map((e) => Boolean(e.duplicateOf)), [false, true]);
  assert.deepEqual(libro([fila, { ...fila, ocurrencia: 2 }, { ...fila, ocurrencia: 2 }]).map((e) => Boolean(e.duplicateOf)), [false, false, true]);
});

test("sin número, la huella y el id son los de siempre: lo guardado no cambia", () => {
  const [entrada] = libro([fila]);
  assert.equal(entrada.fingerprint, "2026-12-10|2026-12-10|cafe ficticio||-3.2||caixabank");
  for (const ocurrencia of [undefined, null, 0, 1, -2, 2.5, "2", "02", [2], Infinity]) assert.equal(libro([{ ...fila, ocurrencia }])[0].id, entrada.id);
});
