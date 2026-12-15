const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../canonical-ocurrencias.js");

// N96 (15/12/2026): metas con fecha como hitos de la Agenda. Puro: no suma en entra/sale ni toca saldos.
const hoy = "2026-12-15";
const meta = (extra) => ({ id: "m", name: "Viaje", target: 1000, saved: 400, targetDate: "2027-01-20", status: "active", ...extra });

test("N96: entra una meta con fecha dentro de la ventana, con lo ahorrado y lo que falta", () => {
  const [m] = O.metas([meta()], { today: hoy, dias: 90 });
  assert.equal(m.fecha, "2027-01-20");
  assert.equal(m.falta, 600);
  assert.equal(m.pct, 40);
  assert.equal(m.vencida, false);
});

test("N96: no entran las de fuera de ventana, sin fecha, completas, pausadas ni el fondo de emergencia", () => {
  const lista = O.metas([
    meta({ id: "lejos", targetDate: "2028-01-01" }),
    meta({ id: "sinfecha", targetDate: "" }),
    meta({ id: "hecha", saved: 1000 }),
    meta({ id: "pausa", status: "paused" }),
    meta({ id: "emer", type: "emergency" }),
    meta({ id: "ok" }),
  ], { today: hoy, dias: 90 });
  assert.deepEqual(lista.map((m) => m.id), ["ok"]);
});

test("N96: una meta vencida con algo por reunir se marca y va primero", () => {
  const lista = O.metas([meta({ id: "b" }), meta({ id: "a", targetDate: "2026-11-30" })], { today: hoy, dias: 60 });
  assert.deepEqual(lista.map((m) => [m.id, m.vencida]), [["a", true], ["b", false]]);
});

test("N96: entrada rara no rompe", () => {
  assert.deepEqual(O.metas(null, { today: hoy, dias: 30 }), []);
  assert.deepEqual(O.metas([null, {}], { today: hoy, dias: 30 }), []);
});
