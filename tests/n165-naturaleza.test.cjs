const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../canonical-ocurrencias.js");

// N165 (16/12/2026, recortada): naturaleza orientativa de una partida con hasta 24 meses de reales. No se guarda ni cambia la previsión.
const hoy = "2026-12-16";
const desde = "2024-12-01";
const cada = (meses, importe, dia = "05") => meses.map((m) => ({ date: `${m}-${dia}`, amount: -importe(m) }));
const mesesDe = (desdeMes, n) => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(Number(desdeMes.slice(0, 4)), Number(desdeMes.slice(5, 7)) - 1 + i, 1)); return d.toISOString().slice(0, 7); });

test("N165: sale todos los meses con importe parecido → fija", () => {
  const r = O.naturaleza(cada(mesesDe("2025-01", 23), () => 60), { today: hoy, desde });
  assert.equal(r.tipo, "fija");
  assert.match(r.motivo, /23 de 24 meses/);
});

test("N165: todos los meses pero el importe cambia → variable", () => {
  const r = O.naturaleza(cada(mesesDe("2025-01", 23), (m) => (Number(m.slice(5)) % 2 ? 40 : 160)), { today: hoy, desde });
  assert.equal(r.tipo, "variable");
});

test("N165: dos meses del año repetidos en años distintos → estacional", () => {
  const r = O.naturaleza([{ date: "2025-06-10", amount: -900 }, { date: "2025-11-10", amount: -900 }, { date: "2026-06-12", amount: -950 }, { date: "2026-11-09", amount: -950 }], { today: hoy, desde });
  assert.equal(r.tipo, "estacional");
  assert.match(r.motivo, /junio y noviembre/);
});

test("N165: una sola vez → puntual; sin patrón → irregular", () => {
  assert.equal(O.naturaleza([{ date: "2026-03-10", amount: -500 }], { today: hoy, desde }).tipo, "puntual");
  const raros = [{ date: "2025-02-03", amount: -30 }, { date: "2025-07-20", amount: -80 }, { date: "2026-01-11", amount: -45 }, { date: "2026-09-02", amount: -120 }];
  assert.equal(O.naturaleza(raros, { today: hoy, desde }).tipo, "irregular");
});

test("N165: con poca historia de la app, o sin movimientos, no se juzga (no se toma por puntual lo que acaba de empezar)", () => {
  const poca = O.naturaleza([{ date: "2026-11-10", amount: -50 }], { today: hoy, desde: "2026-10-01" });
  assert.equal(poca.tipo, "sin");
  assert.match(poca.motivo, /hacen falta al menos 6/);
  assert.equal(O.naturaleza([], { today: hoy, desde }).tipo, "sin");
  assert.equal(O.naturaleza(null, { today: hoy }).tipo, "sin");
});
