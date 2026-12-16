// R5 · Ajustes con submenú (auditoría de diseño del 25/11, §4; V3, 8/12/2026, decisión del hogar: «Construir tras bandera, estrenar
// el 13»). Con ?v3=1 y el tema v2, en el escritorio las áreas de UND-04 son un submenú vertical a la izquierda y se ve una sola área.
// Sin la bandera, nada cambia (D-N29: en el escritorio todo a la vista).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const A = require("../ajustes-areas.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("V3 · de serie desde el 16/12; ?v3=0 lo apaga antes de pintar, solo en la pestaña (sessionStorage) y solo con el tema v2", () => {
  const html = read("index.html");
  const i = html.indexOf('get("v3")');
  assert.ok(i > 0 && i < html.indexOf("<link rel=\"stylesheet\""), "en línea en <head>, antes de las hojas de estilo");
  const script = html.slice(html.lastIndexOf("<script>", i), html.indexOf("</script>", i));
  assert.match(script, /sessionStorage\.setItem\("rediseno-v3", "0"\)/);
  assert.match(script, /sessionStorage\.removeItem\("rediseno-v3"\)/);
  assert.match(script, /var v3 = true;/);
  assert.match(script, /getItem\("rediseno-v3"\) !== "0"/);
  assert.doesNotMatch(script, /localStorage/, "nunca se queda en el dispositivo");
  assert.match(script, /dataset\.tema === "v2"\) document\.documentElement\.dataset\.v3 = "1"/);
});

test("R5 · el submenú solo existe con la bandera, en el escritorio y sin mover grupos del DOM", () => {
  const css = read("rediseno-v3.css");
  const bloque = css.slice(css.indexOf("/* R5 · Ajustes con submenú"), css.indexOf("/* D2 · Inversión con el diseño"));
  assert.ok(css.indexOf("/* R5 · Ajustes con submenú") > 0, "en rediseno-v3.css: solo con la bandera");
  assert.match(bloque, /@media \(min-width: 861px\)/);
  const selectores = bloque.replace(/\/\*[\s\S]*?\*\//g, "").match(/^[^@{}\n][^{}]*\{/gm) || [];
  assert.ok(selectores.length >= 8);
  for (const sel of selectores) {
    for (const parte of sel.replace("{", "").split(",")) assert.match(parte.trim(), /^:root\[data-tema="v2"\]\[data-v3visual="1"\]/, `toda regla lleva la bandera: ${parte.trim()}`);
  }
  assert.match(bloque, /#ajustes:not\(\[hidden\]\) \{\s*display: grid;/, "no pisa el hidden de la vista");
  for (const area of A.AREAS.filter((a) => a !== "todo")) {
    assert.match(bloque, new RegExp(`#ajustes\\[data-ajustes-area="${area}"\\] \\.e19-ajustes-group:not\\(\\[data-ajustes-area="${area}"\\]\\)`));
  }
  assert.match(bloque, /\[role="tab"\]:focus-visible/);
});

test("R5 · el submenú se anuncia vertical y responde a arriba y abajo", () => {
  const js = read("ajustes-areas.js");
  assert.match(js, /"ArrowDown", "ArrowUp"/);
  assert.equal(typeof A.orientar, "function");
  const atributos = {};
  const lista = { setAttribute: (k, v) => { atributos[k] = v; } };
  const doc = (v3) => ({ getElementById: () => lista, documentElement: { dataset: v3 ? { v3visual: "1", tema: "v2" } : { tema: "v2" } } });
  const raiz = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: true });
  try {
    A.orientar(doc(true));
    assert.equal(atributos["aria-orientation"], "vertical");
    A.orientar(doc(false));
    assert.equal(atributos["aria-orientation"], "horizontal");
  } finally {
    globalThis.matchMedia = raiz;
  }
});

test("R1 fase C · Movimientos con la bandera: sin la tira encima y sin recuadro, solo con la vista nueva a la vista", () => {
  const css = read("rediseno-v3.css");
  const bloque = css.slice(css.indexOf("/* R1 fase C · Movimientos"));
  assert.match(bloque, /body:has\(#movements:not\(\[hidden\]\) #movimientosV2:not\(\[hidden\]\)\) #topbarStatusStrip \{\s*display: none;/);
  assert.match(bloque, /#movements\.view-section:has\(> #movimientosV2:not\(\[hidden\]\)\) \{[^}]*background: transparent;/);
});
