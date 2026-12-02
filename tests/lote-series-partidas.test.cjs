const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

// Plan › Partidas › Series recurrentes › «Varias partidas a la vez»: el núcleo puro `seriesLoteCambios` (cifras sintéticas).
const fuente = fs.readFileSync(path.join(__dirname, "..", "partidas-ui.js"), "utf8");
function extraer(nombre) {
  const i = fuente.indexOf(`function ${nombre}(`);
  let d = 0;
  for (let j = fuente.indexOf("{", i); j < fuente.length; j += 1) {
    if (fuente[j] === "{") d += 1;
    else if (fuente[j] === "}" && --d === 0) return fuente.slice(i, j + 1);
  }
  throw new Error(nombre);
}
const meses = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04"].map((key) => ({ key }));
const clave = (row, month) => `${row.id}|${month.key}`;
const cargar = () => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(extraer("seriesLoteCambios"), ctx);
  return ctx.seriesLoteCambios;
};
const plano = (x) => JSON.parse(JSON.stringify(x));

test("lote · la cuota va de inicio a su último mes y el resto, a 0 (eliminado); un mes anterior al inicio no se toca", () => {
  const f = cargar();
  const cambios = f([{ key: "a", row: { id: "a" }, planned: 100, lastKey: "2027-01" }], "2027-01", true, meses, clave, {});
  assert.deepEqual(plano(cambios.map((c) => [c.monthKey, c.nuevo])), [
    ["2027-01", { planned: 100 }],
    ["2027-02", { deleted: true }],
    ["2027-03", { deleted: true }],
    ["2027-04", { deleted: true }],
  ]);
  assert.ok(!cambios.some((c) => c.monthKey === "2026-12"), "diciembre queda como estaba");
});

test("lote · sin «poner a 0» no toca los meses posteriores; escribe `planned` y respeta un `actual` previo", () => {
  const f = cargar();
  const previos = { "a|2026-12": { planned: 5, actual: 77, deleted: true } };
  const cambios = f([{ key: "a", row: { id: "a" }, planned: 100, lastKey: "2027-01" }], "2026-12", false, meses, clave, previos);
  assert.deepEqual(plano(cambios.map((c) => c.monthKey)), ["2026-12", "2027-01"]);
  assert.deepEqual(plano(cambios[0].nuevo), { planned: 100, actual: 77 }, "el real no se pierde y deleted se quita");
  assert.deepEqual(plano(cambios[0].previo), { planned: 5, actual: 77, deleted: true }, "el estado previo queda para deshacer");
});

test("lote · varias partidas a la vez, y un último mes anterior al inicio no hace nada", () => {
  const f = cargar();
  const cambios = f(
    [
      { key: "a", row: { id: "a" }, planned: 10, lastKey: "2026-12" },
      { key: "b", row: { id: "b" }, planned: 20, lastKey: "2027-02" },
      { key: "c", row: { id: "c" }, planned: 30, lastKey: "2026-12" },
    ],
    "2027-01",
    true,
    meses,
    clave,
    {},
  );
  assert.deepEqual([...new Set(plano(cambios).map((c) => c.rowKey))], ["b"], "a y c acaban antes del inicio: sin cambios");
  assert.equal(cambios.filter((c) => c.cuota).length, 2);
});
