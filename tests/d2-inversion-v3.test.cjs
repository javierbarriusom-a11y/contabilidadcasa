// D2 · Inversión con el diseño (V3, D-N87: solo con ?v3=1). La cabecera solo lee: posiciones (IV1), objetivos (IV6) y el motor de
// cartera. Se aparta del diseño para no inventar cifras: «Desde que empezasteis» (no «Este año»), sin costes ni divisa, y la
// siguiente aportación dice a qué tipo, no cuánto.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const motor = require("../canonical-portfolio.js");
const V = require("../views/inversion-v3.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const pos = (id, type, costBasis, currentValue, asOf) => ({ id, type, label: id, quantity: 0, costBasis, currentValue, asOf, acquisitionDate: "2024-01-10", provenance: "declared", contributions: [] });
const cartera = [pos("a", "fondo", 30000, 34800, "2026-12-05"), pos("b", "etf", 9000, 8900, "2026-12-05"), pos("c", "plan-pension", 4200, 4500, "2026-11-20")];

test("D2 · sin posiciones, estado vacío con su acción (nada inventado)", () => {
  assert.deepEqual(V.datos({ posiciones: [], motor, hoy: "2026-12-08" }), { vacia: true });
  assert.deepEqual(V.datos({ posiciones: cartera, motor: null, hoy: "2026-12-08" }), { vacia: true });
  const html = V.html({ vacia: true });
  assert.match(html, /Aún no hay posiciones/);
  assert.match(html, /<button type="button" class="e19-btn e19-btn-primary" data-inv3-ir="iv1PositionLabel">Añadir una posición<\/button>/);
});

test("D2 · la cifra, lo aportado frente al mercado y la valoración más antigua", () => {
  const d = V.datos({ posiciones: cartera, objetivos: { fondo: 65, etf: 25, "plan-pension": 10 }, motor, hoy: "2026-12-08" });
  assert.equal(d.total, 48200);
  assert.equal(d.aportado, 43200);
  assert.equal(d.mercado, 5000);
  assert.equal(d.valoradaHace, 18, "manda la posición peor valorada");
  assert.equal(d.conPolitica, true);
  assert.equal(d.dentro, true);
  assert.equal(d.siguiente, "ETF", "el tipo más por debajo de su objetivo");
  assert.equal(V.fraseValoracion(d), "valorada hace 18 días · dentro de las bandas de vuestra política");
  assert.equal(V.ejeBase(d), 34000);
  const html = V.html(d);
  assert.match(html, /48\.200 €/);
  assert.match(html, /Desde que empezasteis/);
  assert.doesNotMatch(html, /Este año|Costes|Divisa/, "nada que la app no sepa");
  assert.match(html, /a ETF, el tipo más por debajo de su objetivo\. Sin vender nada\./);
  assert.match(html, /eje desde 34\.000 €/);
  assert.match(html, /href="#inversion-fiscal"/);
  assert.match(html, /href="#inversion-jubilacion"/);
  assert.doesNotMatch(html, /href="#(?!inversion-)/, "dentro de la pantalla no hay enlaces «#id»: la app enruta por el hash");
});

test("D2 · fuera de banda y sin política", () => {
  const fuera = V.datos({ posiciones: cartera, objetivos: { fondo: 40, etf: 50, "plan-pension": 10 }, motor, hoy: "2026-12-08" });
  assert.equal(fuera.dentro, false);
  assert.equal(fuera.fuera, 2);
  assert.match(V.fraseValoracion(fuera), /2 tipos fuera de su banda$/);
  assert.match(V.html(fuera), /inv3-punto is-aviso/);
  const sin = V.datos({ posiciones: cartera, objetivos: {}, motor, hoy: "2026-12-08" });
  assert.equal(sin.conPolitica, false);
  assert.equal(sin.siguiente, null);
  assert.match(V.html(sin), /Sin política de reparto: no hay banda con la que comparar\. <a href="#inversion-rebalanceo">Fijar objetivos<\/a>/);
});

test("D2 · solo con la bandera, cableado y estilos colgados de ella", () => {
  const html = read("index.html");
  assert.match(html, /<div class="inv3" id="inversionV3" hidden><\/div>/);
  assert.match(html, /<script defer src="views\/inversion-v3\.js\?v=20261208d2v3"><\/script>/);
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"views\/inversion-v3\.js",$/m);
  assert.match(read("service-worker.js"), /^ {2}"\.\/views\/inversion-v3\.js",$/m);
  const js = read("views/inversion-v3.js");
  assert.match(js, /r\?\.v3 === "1" && r\?\.tema === "v2"/);
  const css = read("rediseno-v3.css");
  const bloque = css.slice(css.indexOf("/* D2 · Inversión con el diseño"));
  const selectores = bloque.replace(/\/\*[\s\S]*?\*\//g, "").match(/^[^@{}\n][^{}]*\{/gm) || [];
  assert.ok(selectores.length > 20);
  for (const sel of selectores) for (const parte of sel.replace("{", "").split(",")) assert.match(parte.trim(), /^:root\[data-tema="v2"\]\[data-v3="1"\]/, parte.trim());
});
