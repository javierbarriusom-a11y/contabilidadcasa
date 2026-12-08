// N106 · Mapa de teclado en el escritorio (8/12/2026; solo con ?v3=1, D-N87): «?» abre la hoja; g+letra, «/» y «n»; nunca en un campo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const A = require("../atajos.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("N106 · qué hace cada tecla y cuándo no hace nada", () => {
  assert.deepEqual(A.accion({ key: "?" }), { tipo: "hoja" });
  assert.deepEqual(A.accion({ key: "g" }), { tipo: "g" });
  assert.deepEqual(A.accion({ key: "m", gPendiente: true }), { tipo: "ir", destino: "movements" });
  assert.equal(A.accion({ key: "m" }), null, "sin «g» antes, nada");
  assert.deepEqual(A.accion({ key: "/" }), { tipo: "buscar" });
  assert.deepEqual(A.accion({ key: "n" }), { tipo: "anadir" });
  assert.equal(A.accion({ key: "n", enCampo: true }), null, "escribiendo, nunca");
  assert.equal(A.accion({ key: "?", enCampo: true }), null);
  assert.equal(A.accion({ key: "n", meta: true }), null, "⌘N es del navegador");
  assert.equal(A.accion({ key: "n", conDialogo: true }), null);
  assert.equal(A.accion({ key: "n", ancho: false }), null, "en el móvil no existen");
  assert.equal(A.accion({ key: "n", apagados: true }), null, "apagados los de una letra…");
  assert.deepEqual(A.accion({ key: "?", apagados: true }), { tipo: "hoja" }, "…«?» sigue");
});

test("N106 · la hoja lista los seis destinos y el interruptor; se carga tras la bandera y se publica", () => {
  const hoja = A.hojaHtml();
  Object.values(A.IR).forEach(([, nombre]) => assert.match(hoja, new RegExp(`Ir a ${nombre}`)));
  assert.match(hoja, /data-atajos-apagar/);
  assert.match(read("index.html"), /<script defer src="atajos\.js\?v=20261208n106"><\/script>/);
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"atajos\.js",$/m);
  assert.match(read("service-worker.js"), /^ {2}"\.\/atajos\.js",$/m);
  assert.match(read("atajos.js"), /if \(!doc \|\| doc\.__atajos \|\| !bandera\(doc\)\) return;/);
  assert.match(read("rediseno-v3.css"), /\.atajos-tabla \{\n {2}width: 100%;\n {2}min-width: 0;/);
});
