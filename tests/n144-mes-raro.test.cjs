// N144 (14/12/2026, D-N91 «sí» con ?v3=1 y tope de 3): los meses excepcionales (los mismos de PVC16) no pesan en lo medido. Datos inventados.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const R = require("../canonical-variable-recalibration.js");

const MESES = ["2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
// Un hogar de 1.000 € de variable al mes en diez compras de la misma tienda (así nada es «extraordinario» por sí solo); agosto (viaje) y
// julio (obra) suben mucho, también en compras pequeñas.
function hogar(extra = {}) {
  return MESES.flatMap((m) => Array.from({ length: 10 }, (_, i) => ({ date: `${m}-${String(i + 3).padStart(2, "0")}`, amount: -((1000 + (extra[m] || 0)) / 10), account: "c", conceptKey: "expense|tienda|", label: "TIENDA" })));
}
const EXTRA = { "2026-08": 1600, "2026-07": 1400 };
const medir = (extra) => R.recalibrate(hogar(EXTRA), { completeMonths: MESES, startMonthKey: "2026-12", endMonthKey: "2027-12", ...extra });

test("sin meses excluidos, el resultado es el de siempre (y lo dice)", () => {
  const a = medir({});
  assert.deepEqual(a.excluded, { applied: [], ignored: [], baseWithAll: a.base });
  assert.equal(a.gate.ok, true);
});

test("excluir agosto baja la base y la proyección; la fila de agosto sigue en el histórico", () => {
  const todo = medir({});
  const sin = medir({ excludeMonths: ["2026-08"] });
  assert.ok(sin.base < todo.base, `${sin.base} < ${todo.base}`);
  assert.equal(sin.excluded.baseWithAll, todo.base, "la línea «pasa de X a Y» sale de aquí");
  assert.deepEqual(sin.excluded.applied, ["2026-08"]);
  assert.equal(sin.rows.length, todo.rows.length, "el mes sigue en el real");
  assert.ok(sin.rows.some((row) => row.month === "2026-08" && row.variable > 2000));
  assert.ok(sin.projection[0].variable < todo.projection[0].variable);
});

test("solo cuentan los 3 más recientes de la ventana; el resto se dice como ignorado", () => {
  const r = medir({ excludeMonths: ["2025-12", "2026-01", "2026-07", "2026-08"] });
  assert.deepEqual(r.excluded.applied, ["2026-01", "2026-07", "2026-08"]);
  assert.deepEqual(r.excluded.ignored, ["2025-12"]);
});

test("un mes fuera de los últimos 12 no se aplica (se ignora) y no mueve la base", () => {
  const todo = medir({});
  const r = medir({ excludeMonths: ["2025-11"] });
  assert.deepEqual(r.excluded.applied, []);
  assert.deepEqual(r.excluded.ignored, ["2025-11"]);
  assert.equal(r.base, todo.base);
});

test("si al excluir quedan menos de 6 meses medibles, la puerta no se abre", () => {
  const r = R.recalibrate(hogar(), { completeMonths: MESES.slice(-7), excludeMonths: MESES.slice(-3) });
  assert.equal(r.gate.ok, false);
});

test("meses mal escritos o repetidos no rompen nada", () => {
  const r = medir({ excludeMonths: ["agosto", "2026-8", "2026-08", "2026-08", null] });
  assert.deepEqual(r.excluded.applied, ["2026-08"]);
});

test("el motor no toca el almacén: el cableado vive en la vista y solo con ?v3=1", () => {
  const motor = fs.readFileSync(path.join(__dirname, "..", "canonical-variable-recalibration.js"), "utf8");
  assert.ok(!/localStorage|storageGet|document\./.test(motor));
  const vista = fs.readFileSync(path.join(__dirname, "..", "views", "prevision-v2.js"), "utf8");
  assert.match(vista, /previsionV2V3\(\) && typeof loadPvc16NonRecurringMonths === "function"/);
  assert.match(vista, /excludeMonths: raros/);
});
