"use strict";
// N161 (15/12/2026) · una sola reducción del «punto más bajo»: el contrato de la previsión (lowRow). Hoy (avisos), Previsión (lowPoint) y el suelo de la
// cuenta corriente (estrés) leen el mismo día más bajo; con empate, el primero.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Contract = require("../canonical-forecast-contract.js");
const Alerts = require("../canonical-forecast-alerts.js");
const Stress = require("../canonical-stress-scenarios.js");

const raiz = path.join(__dirname, "..");
const fila = (date, total, checking, savings = 500) => ({ date, monthKey: date.slice(0, 7), total, checking, savings, events: [] });
const rows = [
  fila("2026-12-15", 5000, 3000), fila("2026-12-16", 4200, 2200), fila("2026-12-17", 3100, 1100), fila("2026-12-18", 3100, 1100),
  fila("2026-12-19", 3900, 1900), fila("2026-12-20", 6000, 4000),
];

test("lowRow devuelve la fila entera del día más bajo (el primero en empate), por total o por cuenta corriente", () => {
  assert.equal(Contract.lowRow(rows, {}).date, "2026-12-17");
  assert.equal(Contract.lowRow(rows, { field: "checking" }).date, "2026-12-17");
  assert.equal(Contract.lowRow(rows, { from: "2026-12-18" }).date, "2026-12-18");
  assert.equal(Contract.lowRow(rows, { to: "2026-12-16" }).date, "2026-12-16");
  assert.equal(Contract.lowRow([], {}), null);
  assert.equal(Contract.lowRow(rows, { field: "no-existe" }), null);
});

test("lowPoint conserva su forma de siempre y coincide con lowRow", () => {
  const punto = Contract.lowPoint(rows, {});
  assert.deepEqual(punto, { date: "2026-12-17", monthKey: "2026-12", value: 3100 });
  assert.equal(punto.date, Contract.lowRow(rows, {}).date);
});

test("el aviso de suelo de Hoy y el suelo de la cuenta corriente señalan el mismo día que Previsión", () => {
  const low = Contract.lowPoint(rows, {});
  const res = Alerts.evaluate({ rows, today: "2026-12-15", floor: 4000, checkingFloor: 1500 });
  const suelo = res.alerts.find((a) => a.id === "suelo");
  assert.ok(suelo, "con el suelo en 4.000 € la liquidez lo cruza");
  assert.equal(suelo.data.lowDate, low.date);
  assert.equal(suelo.data.lowValue, low.value);
  const cuenta = Stress.checkingShortfall(rows, { today: "2026-12-15", to: "2026-12-20", checkingFloor: 1500 });
  assert.equal(cuenta.low.date, low.date);
});

test("guardián: ni los avisos ni el estrés vuelven a escribir su propio reduce del mínimo", () => {
  const alertas = fs.readFileSync(path.join(raiz, "canonical-forecast-alerts.js"), "utf8");
  const estres = fs.readFileSync(path.join(raiz, "canonical-stress-scenarios.js"), "utf8");
  assert.doesNotMatch(alertas, /reduce\(\(low, row\)/);
  assert.doesNotMatch(estres, /reduce\(\(low, row\)/);
  assert.match(alertas, /lowRow\(tramo, \{ field \}\)/);
  assert.match(estres, /lowRow\(tramo, \{ field: "checking" \}\)/);
});
