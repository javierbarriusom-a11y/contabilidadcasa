// N19 (29/11/2026, D-N66) · «Recibos que se repiten» (canonical-recibos.js). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../canonical-recibos.js");

const mov = (key, date, amount, label) => ({ key, label: label || key, date, amount });
const serie = (key, importes, desde = "2026-06", dia = "05") => importes.map((imp, i) => {
  const [y, m] = desde.split("-").map(Number);
  const idx = y * 12 + (m - 1) + i;
  return mov(key, `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}-${dia}`, -imp);
});
const HOY = "2026-11-20";

test("un recibo fijo que sube más de un 5 % sale como subida, con lo de antes y el porcentaje", () => {
  const r = R.recibos(serie("gym", [30, 30, 30, 30, 32.5]), HOY); // jun-oct; octubre sube
  assert.equal(r.ok, true);
  assert.equal(r.recibos.length, 1);
  const g = r.recibos[0];
  assert.equal(g.subida, true);
  assert.equal(g.variable, false);
  assert.equal(g.antes, 30);
  assert.equal(g.ultimoImporte, 32.5);
  assert.equal(g.subidaPct, 8.3);
  assert.equal(r.subidas, 1);
});

test("lo que ya variaba cada mes (la luz) es «variable» y no se marca como subida", () => {
  const r = R.recibos(serie("luz", [62, 91, 55, 104, 118]), HOY);
  const luz = r.recibos[0];
  assert.equal(luz.variable, true);
  assert.equal(luz.subida, false);
  assert.equal(r.subidas, 0);
  assert.equal(r.variables, 1);
});

test("una subida pequeña (menos de un 5 % o de 1 €) no avisa", () => {
  assert.equal(R.recibos(serie("a", [30, 30, 30, 30, 31]), HOY).recibos[0].subida, false); // 3,3 %
  assert.equal(R.recibos(serie("b", [9, 9, 9, 9, 9.5]), HOY).recibos[0].subida, false); // 5,6 % pero 0,50 €
});

test("necesita al menos tres meses, y que sea mensual (no una compra suelta cada tanto)", () => {
  assert.equal(R.recibos(serie("dos", [20, 20]), HOY).recibos.length, 0);
  const sueltas = [mov("x", "2026-01-10", -50), mov("x", "2026-05-10", -50), mov("x", "2026-10-10", -50)];
  assert.equal(R.recibos(sueltas, HOY).recibos.length, 0, "tres meses, pero con huecos de meses: no es mensual");
});

test("un hueco de un mes en una serie larga no la rompe", () => {
  const m = [...serie("tel", [20, 20], "2026-06"), ...serie("tel", [20, 20], "2026-09")]; // jun, jul, sep, oct: falta agosto
  assert.equal(R.recibos(m, HOY).recibos.length, 1);
});

test("el que ya no llega se separa: último cargo de hace más de un mes", () => {
  const r = R.recibos(serie("viejo", [15, 15, 15, 15], "2026-02"), HOY); // feb-may
  assert.equal(r.recibos.length, 0);
  assert.equal(r.parados.length, 1);
  assert.equal(r.parados[0].ultimo, "2026-05");
});

test("«nuevo»: empezó hace poco y ya lleva tres meses seguidos", () => {
  const r = R.recibos(serie("nuevo", [12, 12, 12], "2026-08"), HOY); // ago, sep, oct
  assert.equal(r.recibos[0].nuevo, true);
  assert.equal(R.recibos(serie("viejo2", [12, 12, 12, 12, 12, 12, 12], "2026-04"), HOY).recibos[0].nuevo, false);
});

test("una devolución del mismo concepto se resta del mes; los ingresos solos no cuentan", () => {
  const m = [...serie("seg", [40, 40, 40, 40, 40]), mov("seg", "2026-09-20", 10)]; // jun-oct; septiembre: 40 − 10 = 30
  const r = R.recibos(m, HOY);
  assert.equal(r.recibos[0].mediaMes, 38);
  assert.equal(R.recibos(serie("nomina", [-2000, -2000, -2000, -2000]), HOY).recibos.length, 0);
});

test("orden: primero lo que sube, luego lo nuevo, luego por importe; total al mes y anual", () => {
  const m = [
    ...serie("grande", [100, 100, 100, 100, 100]),
    ...serie("sube", [10, 10, 10, 10, 14]),
    ...serie("nuevo", [5, 5, 5], "2026-08"),
  ];
  const r = R.recibos(m, HOY);
  assert.deepEqual(r.recibos.map((x) => x.key), ["sube", "nuevo", "grande"]);
  assert.equal(r.recibos[2].anual, 1200);
  assert.equal(r.totalMes, round(r.recibos.reduce((s, x) => s + x.mediaMes, 0)));
});

test("entrada inválida: no rompe y no inventa", () => {
  assert.equal(R.recibos(null, HOY).ok, true);
  assert.equal(R.recibos([], "no-es-fecha").ok, false);
  assert.equal(R.recibos([{ key: "", date: "2026-10-01", amount: -5 }, { key: "k", date: "mal", amount: -5 }, { key: "k", date: "2026-10-01", amount: 0 }], HOY).recibos.length, 0);
});

function round(v) { return Math.round((v + Number.EPSILON) * 100) / 100; }
