"use strict";
// N137 (11/12/2026) · una sola puerta para lo que está tras ?v3=1: la lista y el código no se separan.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const lista = JSON.parse(fs.readFileSync(path.join(raiz, "docs/gobierno/v3-funciones.json"), "utf8")).funciones;
const DECLARA = /solo (con )?`?\?v3(visual)?=1|tras `?\?v3(visual)?=1|\(solo \?v3(visual)?=1/;
const IGNORA = new Set(["node_modules", "dist", "tests", "docs", ".git", "test-results", "playwright-report"]);

function archivosDeclarados() {
  const salida = [];
  (function recorre(dir) {
    for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORA.has(entrada.name)) continue;
      const ruta = path.join(dir, entrada.name);
      if (entrada.isDirectory()) recorre(ruta);
      else if (/\.(js|css)$/.test(entrada.name) && !/\.min\./.test(entrada.name) && DECLARA.test(fs.readFileSync(ruta, "utf8"))) salida.push(path.relative(raiz, ruta).split(path.sep).join("/"));
    }
  })(raiz);
  return salida.sort();
}

test("N137 · todo archivo que se declara «solo con ?v3=1» tiene su entrada en la lista", () => {
  const listados = new Set(lista.flatMap((f) => f.archivos));
  const sinEntrada = archivosDeclarados().filter((a) => !listados.has(a));
  assert.deepEqual(sinEntrada, [], `Falta en docs/gobierno/v3-funciones.json: ${sinEntrada.join(", ")}. Añade su función (y mira docs/gobierno/graduacion.md).`);
});

test("N137 · toda entrada de la lista sigue siendo de la bandera (si no, se graduó: quítala)", () => {
  const declarados = new Set(archivosDeclarados());
  for (const f of lista) for (const a of f.archivos) {
    assert.ok(fs.existsSync(path.join(raiz, a)), `${f.id}: ${a} ya no existe; quita la entrada`);
    assert.ok(declarados.has(a), `${f.id}: ${a} ya no se declara tras ?v3=1; si se graduó, quítalo de la lista`);
  }
});

test("N137 · cada entrada trae id, nombre, fecha y al menos un archivo; los id no se repiten", () => {
  const ids = new Set();
  for (const f of lista) {
    assert.ok(f.id && f.nombre && /^\d{4}-\d{2}-\d{2}$/.test(f.desde) && f.archivos.length > 0, JSON.stringify(f));
    assert.ok(!ids.has(f.id), `id repetido: ${f.id}`); ids.add(f.id);
  }
});

test("N137 · el criterio de graduación está escrito", () => {
  const md = fs.readFileSync(path.join(raiz, "docs/gobierno/graduacion.md"), "utf8");
  assert.match(md, /3 usos en 14 días/);
  assert.match(md, /Se retira si/);
});
