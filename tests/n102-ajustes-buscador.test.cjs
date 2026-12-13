// N102 · el buscador ⌘K encuentra cualquier ajuste (8/12/2026, «continua» del hogar; solo con ?v3=1, D-N87). Sin tocar app.js.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const B = require("../ajustes-buscador.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const INDICE = [
  { titulo: "Cómo os llamáis (los nombres que enseña la app)", grupo: "Hogar y cuentas", area: "Cuentas y reserva", texto: "Persona 1 Persona 2" },
  { titulo: "Cuentas remuneradas", grupo: "Hogar y cuentas", area: "Cuentas y reserva", texto: "cuál paga mejor TAE" },
  { titulo: "Reserva operativa", grupo: "Reserva y colchón", area: "Cuentas y reserva", texto: "" },
  { titulo: "Suelo de liquidez", grupo: "Reserva y colchón", area: "Cuentas y reserva", texto: "" },
  { titulo: "Exportar", grupo: "Datos y exportación", area: "Datos y avisos", texto: "CSV" },
];

test("N102 · busca sin acentos ni mayúsculas, titular antes que grupo y que nota; todas las palabras cuentan", () => {
  assert.deepEqual(B.buscar(INDICE, "TAE").map((r) => r.titulo), ["Cuentas remuneradas"], "la TAE está en la nota");
  assert.deepEqual(B.buscar(INDICE, "reserva").map((r) => r.titulo), ["Reserva operativa", "Suelo de liquidez"], "titular, luego grupo");
  assert.deepEqual(B.buscar(INDICE, "llamais").map((r) => r.titulo), ["Cómo os llamáis (los nombres que enseña la app)"]);
  assert.deepEqual(B.buscar(INDICE, "exportar csv").map((r) => r.titulo), ["Exportar"]);
  assert.deepEqual(B.buscar(INDICE, "exportar tae"), [], "todas las palabras");
  assert.deepEqual(B.buscar(INDICE, "a"), [], "una letra no busca");
  assert.equal(B.buscar(Array(20).fill(INDICE[2]), "reserva").length, B.MAXIMO);
});

test("N102 · el bloque escapa lo que pinta y dice el área de cada tarjeta", () => {
  const html = B.html([{ titulo: "<b>x</b>", grupo: "Hogar", area: "Cuentas y reserva" }], "x\"");
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
  assert.match(html, /<span>Cuentas y reserva › Hogar<\/span>/);
  assert.match(html, /data-e17-target="ajustes" data-ajb="0"/, "navega el lanzador de siempre");
  assert.equal(B.html([], "x"), "");
});

test("N102 · se carga tras ajustes-areas.js, se publica, va tras la bandera y no toca app.js", () => {
  const html = read("index.html");
  assert.ok(html.search(/<script defer src="ajustes-buscador\.js\?v=(?:20261208n102|20261214pliegues)"><\/script>/) > html.indexOf("ajustes-areas.js?v="));
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"ajustes-buscador\.js",$/m);
  assert.match(read("service-worker.js"), /^ {2}"\.\/ajustes-buscador\.js",$/m);
  assert.match(read("ajustes-buscador.js"), /d\.v3 === "1" && d\.tema === "v2"/);
  assert.doesNotMatch(read("app.js"), /ajustes-buscador|FinanceAjustesBuscador/);
  assert.match(read("rediseno-v3.css"), /:root\[data-tema="v2"\]\[data-v3="1"\] \.ajb-grupo \{/);
});
