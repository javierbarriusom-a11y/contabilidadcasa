const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// F0 del rediseño (D1, propietario 19/12/2026): la variante marino/coral está aislada en Tabler, apagada por defecto y sin red.
const raiz = path.join(__dirname, "..");
const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");

test("la hoja solo actúa dentro de Tabler con la variante pedida", () => {
  const css = leer("tema-marino.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const selectores = css.split("{").slice(0, -1).map((trozo) => trozo.split("}").pop().trim()).filter((s) => s && !s.startsWith("@media"));
  assert.ok(selectores.length >= 4);
  for (const s of selectores) assert.match(s, /^:root\[data-tabler="1"\]\[data-variante="marino"\]/, s);
  assert.doesNotMatch(css, /@import|url\(|fonts\.googleapis/); // sin fuentes ni recursos remotos
  assert.doesNotMatch(css, /--e19-(danger|warning|positive|success)[a-z-]*:/); // los estados semánticos no cambian
});

test("el coral no se usa como texto: el rótulo del suelo va en el tono legible", () => {
  const css = leer("tema-marino.css");
  assert.match(css, /--marino-coral-texto: #9a3a25;/);
  assert.match(css, /\.hoy-v2-chart-floor-label \{\s*color: var\(--marino-coral-texto\);/);
});

test("apagada por defecto: index.html solo carga la hoja si está activa, y funciona sin red", () => {
  const html = leer("index.html");
  assert.doesNotMatch(html, /<link[^>]+tema-marino\.css/); // nunca en el arranque normal
  const script = html.slice(html.indexOf('get("variante")') - 400, html.indexOf('tema-marino.css?v=') + 60);
  assert.match(script, /pedido === "marino"/);
  assert.doesNotMatch(script, /setItem|removeItem/); // el <head> solo lee
  assert.match(leer("tema-v2.js"), /variante === "0"\) window\.localStorage\.removeItem\("tabler-variante"\)/);
  assert.match(script, /raiz\.dataset\.tabler !== "1"\) return;/);
  assert.ok(html.indexOf('get("variante")') > html.indexOf('get("tema")'), "se resuelve después del tema");
  assert.match(leer("service-worker.js"), /"\.\/tema-marino\.css"/);
  assert.match(leer("tools/build-public-site.mjs"), /"tema-marino\.css"/);
});
