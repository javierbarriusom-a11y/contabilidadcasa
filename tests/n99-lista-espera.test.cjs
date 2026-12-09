// N99 · Lista de espera de compras (8/12/2026; solo con ?v3=1, D-N87): apuntar desde «¿Me lo puedo permitir?» y decidir a los 30 días en Hoy.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../lista-espera.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("N99 · apuntar pide qué y cuánto y pone la fecha de decidir a 30 días", () => {
  assert.equal(L.apuntar([], { que: " ", importe: 900, hoy: "2026-12-08" }).error, "Escribid qué es.");
  assert.equal(L.apuntar([], { que: "Sofá", importe: 0, hoy: "2026-12-08" }).error, "Escribid cuánto cuesta arriba.");
  const r = L.apuntar([], { que: "Sofá", importe: "900.5", hoy: "2026-12-08", id: "a" });
  assert.deepEqual(r.nuevo, { id: "a", que: "Sofá", importe: 900.5, creado: "2026-12-08", decidir: "2027-01-07", estado: "esperando" });
  const llenas = Array.from({ length: L.MAX }, (_, i) => ({ id: `x${i}`, que: "x", importe: 1, decidir: "2027-01-01", estado: "esperando" }));
  assert.match(L.apuntar(llenas, { que: "y", importe: 1, hoy: "2026-12-08" }).error, /Ya hay 50/);
});

test("N99 · vence el día de decidir; esperar aplaza 30 días desde hoy; comprar y descartar cierran; quitar borra", () => {
  const items = [
    { id: "a", que: "Sofá", importe: 900, creado: "2026-11-08", decidir: "2026-12-08", estado: "esperando" },
    { id: "b", que: "Bici", importe: 400, creado: "2026-11-20", decidir: "2026-12-20", estado: "esperando" },
  ];
  assert.deepEqual(L.vencidas(items, "2026-12-08").map((i) => i.id), ["a"]);
  assert.deepEqual(L.vencidas(items, "2026-12-07"), []);
  const aplazada = L.resolver(items, "a", "esperar", "2026-12-08").find((i) => i.id === "a");
  assert.equal(aplazada.decidir, "2027-01-07");
  assert.equal(aplazada.aplazada, 1);
  assert.equal(L.resolver(items, "a", "comprado", "2026-12-08").find((i) => i.id === "a").estado, "comprado");
  assert.deepEqual(L.vencidas(L.resolver(items, "a", "descartado", "2026-12-08"), "2026-12-30").map((i) => i.id), ["b"]);
  assert.deepEqual(L.resolver(items, "a", "quitar", "2026-12-08").map((i) => i.id), ["b"]);
  assert.equal(L.diasDesde("2026-11-08", "2026-12-08"), 30);
});

test("N99 · la tarjeta de Hoy escapa el texto y ofrece las tres salidas; «Lo compramos» no escribe en el plan", () => {
  globalThis.permitirEntrada = () => ({ puntos: [], suelo: 0, cobro: null, hoy: "2026-12-08" });
  globalThis.FinanceMeLoPuedoPermitir = { responder: () => ({ estado: "sin-datos" }) };
  globalThis.permitirFraseHtml = () => "Sin la previsión de estos días";
  const html = L.tarjetaHoyHtml([{ id: "a", que: "<b>Sofá</b>", importe: 900, creado: "2026-11-08", decidir: "2026-12-08", estado: "esperando" }], "2026-12-08");
  assert.match(html, /Hace 30 días queríais <strong>&lt;b&gt;Sofá&lt;\/b&gt;<\/strong>/);
  for (const a of ["comprado", "esperar", "descartado"]) assert.match(html, new RegExp(`data-espera="${a}" data-espera-id="a"`));
  const js = read("lista-espera.js");
  assert.doesNotMatch(js, /seriesOverrides|saveSeriesOverrides|customPlanningRows/, "no toca el plan");
  assert.match(js, /if \(!doc \|\| doc\.__listaEspera \|\| !bandera\(doc\)\) return;/);
  assert.ok(read("index.html").indexOf('<script defer src="lista-espera.js?v=20261208n99"></script>') > read("index.html").indexOf("me-lo-puedo-permitir.js?v="));
  assert.match(read("service-worker.js"), /^ {2}"\.\/lista-espera\.js",$/m);
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"lista-espera\.js",$/m);
});
