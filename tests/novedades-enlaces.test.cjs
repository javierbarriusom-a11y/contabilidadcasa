"use strict";

// Cada enlace de «Novedades» tiene que llevar a una pantalla que exista: si no, la app abre Hoy sin decir nada.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const raiz = path.join(__dirname, "..");
const novedades = require("../novedades.js");

test("cada novedad con enlace lleva a una pantalla que existe", () => {
  const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
  const pantallas = new Set([...html.matchAll(/<section\b[^>]*>/g)]
    .filter(([etiqueta]) => /class="[^"]*\bview-section\b/.test(etiqueta))
    .map(([etiqueta]) => /\bid="([^"]+)"/.exec(etiqueta)?.[1]));
  const entradas = Array.isArray(novedades) ? novedades : novedades.NOVEDADES;
  const conEnlace = entradas.filter((entrada) => entrada.href);
  assert.ok(pantallas.size > 50 && conEnlace.length > 200, "la prueba tiene que leer las pantallas y las novedades");
  assert.deepEqual(conEnlace.filter(({ href }) => !pantallas.has(href.replace(/^#/, "").split("?")[0])).map(({ id, href }) => `${id} → ${href}`), []);
});
