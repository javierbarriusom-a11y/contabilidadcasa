// N2 (28/11/2026, D-N61 a) · Cierre › «Ajustar el mes siguiente con lo aprendido» (canonical-ajuste-mes.js). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const A = require("../canonical-ajuste-mes.js");

const p = (key, previstoSiguiente, reales) => ({ key, label: key, previstoSiguiente, reales });

test("con un solo mes de historia se propone lo de este mes, y se dice", () => {
  const r = A.propuesta({ mesSiguiente: "2026-11", partidas: [p("super", 400, [null, null, 520])] });
  assert.equal(r.items[0].porDefecto, "real");
  assert.equal(r.items[0].media, null);
  assert.match(r.items[0].nota, /Con un mes no hay tendencia/);
  assert.deepEqual(A.cambios(r), [{ key: "super", monthKey: "2026-11", from: 400, to: 520 }]);
});

test("un mes que se aparta de la media más del 20 % propone la media; si no, lo real", () => {
  const raro = A.propuesta({ mesSiguiente: "2026-12", partidas: [p("ocio", 200, [200, 210, 400])] }).items[0];
  assert.equal(raro.media, 270);
  assert.equal(raro.porDefecto, "media");
  const normal = A.propuesta({ mesSiguiente: "2026-12", partidas: [p("luz", 60, [80, 85, 90])] }).items[0];
  assert.equal(normal.porDefecto, "real");
});

test("lo que ya está en línea se deja; «mantener» no cambia nada; la elección del hogar manda", () => {
  const r = A.propuesta({ mesSiguiente: "2026-12", partidas: [p("agua", 30, [null, 28, 35]), p("ocio", 200, [200, 210, 400])] });
  assert.equal(r.items[0].porDefecto, "mantener");
  assert.deepEqual(A.cambios(r).map((c) => c.key), ["ocio"]);
  assert.deepEqual(A.cambios(r, { ocio: "mantener" }), []);
  assert.equal(A.cambios(r, { ocio: "real" })[0].to, 400);
});

test("sin mes siguiente o sin real este mes no propone nada", () => {
  assert.equal(A.propuesta({ partidas: [] }).ok, false);
  assert.equal(A.propuesta({ mesSiguiente: "2026-11", partidas: [p("x", 10, [5, 6, null])] }).items.length, 0);
});

test("cableado: la línea en la comprobación 3 del cierre nuevo y junto a la firma del de siempre; escribe solo el mes siguiente y se deshace", () => {
  const ui = read("ajuste-mes-ui.js");
  assert.match(read("views/cierre-v2.js"), /cierreV2DesviosHtml\(desvios, ctx\.monthKey\) \+ \(typeof ajusteMesEntradaHtml === "function" \? ajusteMesEntradaHtml\(ctx\.monthKey, globalThis\.FinanceCanonicalAjusteMes\)/);
  assert.match(read("views/cierre.js"), /ajusteMesEntradaHtml\(currentMonthKey, globalThis\.FinanceCanonicalAjusteMes\)/);
  assert.match(ui, /¿Ajusto \$\{esc\(nombreMes\(calc\.modelo\.mesSiguiente\)\)\} con lo aprendido\? Puedes revisarlo antes\./);
  assert.match(ui, /No cambia ningún real ni el cierre; se puede deshacer entero\./);
  assert.match(ui, /if \(typeof isClosedMonthKey === "function" && isClosedMonthKey\(siguiente\.key\)\) return null;/, "un mes siguiente cerrado no se toca");
  assert.doesNotMatch(ui, /closeCurrentMonth|handleCierreSign/, "ajustar no firma");
  assert.match(read("app.js"), /"ajuste-mes-aplicado", \/\/ N2/);
  assert.ok(read("index.html").includes('<dialog class="p27" id="ajusteMesDialogo" aria-labelledby="ajmTitulo"></dialog>'));
});
