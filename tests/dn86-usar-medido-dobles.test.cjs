// 8/12/2026 (E1, D-N86): «Usar lo medido» avisa, antes de aplicar, de las filas que parecen de tarjeta, tienen previsto y ningún
// movimiento en tres meses: si su cargo llega por otra fila, ya está en lo medido y contaría dos veces. Solo avisa: no cambia cifras.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "views", "prevision-v2.js"), "utf8");

test("la medición guarda las filas de tarjeta con previsto y sin movimientos en 92 días", () => {
  assert.match(src, /const PREVISION_V2_TARJETA_SIN_REAL = \/carrefour\|visa\|master\|tarjeta\|card\\b\//);
  assert.match(src, /92 \* 86400000/);
  assert.match(src, /conReal\.add\(seriesKeyForRow\(mapping\.row\)\)/);
  assert.match(src, /!cardPlanRows\.has\(clave\) && !conReal\.has\(clave\)/);
  assert.match(src, /planningSectionsForMonth\("expense", month\)/, "también las partidas creadas a mano");
  assert.match(src, /!\/prestamo\|refinanc\/\.test\(nombre\)/, "los préstamos no se señalan: su cuota no está en lo medido");
  assert.match(src, /cardRowsSinReal: sinReal/);
});

test("el aviso sale en «Qué ocurrirá», antes de Aplicar, y no toca los cambios", () => {
  const html = src.slice(src.indexOf("function previsionV2VariableAplicarHtml"), src.indexOf("function previsionV2VariableAplicarClick"));
  assert.match(html, /data-prevision-v2-variable-dobles/);
  assert.match(html, /contaría dos veces/);
  assert.ok(html.indexOf("${doblesHtml}") < html.indexOf("data-prevision-v2-variable-aplicar>Aplicar"), "el aviso va antes del botón");
  const cambios = src.slice(src.indexOf("function previsionV2VariableCambios"), src.indexOf("function previsionV2VariableAplicarHtml"));
  assert.doesNotMatch(cambios, /cardRowsSinReal/, "los importes que se escriben no cambian");
});

test("el patrón reconoce las tarjetas del hogar y no otras filas", () => {
  const re = /carrefour|visa|master|tarjeta|card\b/;
  ["pass carrefour tere · mastercard credito", "caixabank · visa go tere"].forEach((t) => assert.ok(re.test(t), t));
  ["luz", "gas", "comunidad", "fibra/movistar+", "limpieza casa"].forEach((t) => assert.ok(!re.test(t), t));
});
