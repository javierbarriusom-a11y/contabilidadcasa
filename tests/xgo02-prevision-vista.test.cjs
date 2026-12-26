// XGO-02 · la Previsión nueva cuenta como vista al abrir su pestaña (13/11/2026). Antes solo se miraba al pintarla, y se pinta
// con Plan, casi siempre con «Mes» delante: al pulsar «Previsión», setPlanTab (app.js) solo quita el `hidden` del panel y no
// repinta, así que el medidor de noviembre decía «aún sin usar». La prueba en navegador está en qa1 («XGO-02 · Previsión vista»).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("XGO-02 · la visita de la Previsión nueva se anota cuando se ve, no solo al pintarse", () => {
  const vista = read("views/prevision-v2.js");
  const anota = vista.slice(vista.indexOf("function previsionV2AnotaVista()"), vista.indexOf("function previsionV2AbreHoja("));
  assert.match(anota, /if \(!box \|\| box\.hidden \|\| qs\("plan"\)\?\.hidden \|\| panel\?\.hidden\) return false;/);
  assert.match(anota, /globalThis\.FinanceMedidor\?\.anotar\("prevision-v2", "vista"\);/);
  // Al pintarse, la misma regla (y ninguna otra anotación de vista suelta).
  assert.equal((vista.match(/anotar\("prevision-v2", "vista"\)/g) || []).length, 1, "una sola anotación de vista, en previsionV2AnotaVista");
  const render = vista.slice(vista.indexOf("function previsionV2Render()"), vista.indexOf("function previsionV2AnotaVista()"));
  assert.match(render, /previsionV2AnotaVista\(\);\n  return true;/);
  // Al abrir la pestaña o llegar a Plan: un observador del `hidden` de Plan, del panel y de la vista nueva.
  const init = vista.slice(vista.indexOf("function previsionV2Init()"));
  assert.match(init, /new MutationObserver\(\(\) => previsionV2AnotaVista\(\)\)/);
  assert.match(init, /\[qs\("plan"\), box\.closest\("\[data-plan-panel\]"\), box\]/);
  assert.match(init, /attributeFilter: \["hidden", "data-plan-vista"\]/);
  assert.match(read("index.html"), /views\/prevision-v2\.js\?v=(?:20261216n170|20261216n165|20261216n167|20261216n164|20261216n168|20261215n96|20261215n162|20261214n145|20261214n144|20261212n72|20261212n135c|20261211n132|20261211n131|20261211n128|20261210n133|20261210n118|20261210n75|20261210objetivo|20261209nombres|20261208dn86b|20261208dn86|20261208n100|20261208n90|20261206dn76|20261205n65b|20261205n65|20261204n31|20261121dec30|20261129n8b|20261129dn65|20261203n55|20261203n57|20261204n59|20261204n61)/); // 14/11: PRV-01, el gasto variable previsto frente a real; 21/11: DEC-30, la semana que viene
});
