"use strict";
// N137 + N114 (12/12/2026) · cada función tras ?v3=1 tiene su ficha en Ajustes › Funciones en prueba, con revisión a los 14 días.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const fep = require("../funciones-en-prueba.js");
const lista = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "docs/gobierno/v3-funciones.json"), "utf8")).funciones;
const fichas = fep.CATALOGO.filter((item) => item.bandera === "v3" || item.bandera === "v3visual");

test("las fichas son un espejo de docs/gobierno/v3-funciones.json (mismo nombre y fecha, mismo orden)", () => {
  assert.equal(fichas.length, lista.length);
  lista.forEach((f, i) => { assert.equal(fichas[i].nombre, f.nombre); assert.equal(fichas[i].desde, f.desde); });
  assert.equal(new Set(fichas.map((f) => f.id)).size, fichas.length, "ids únicos");
});

test("solo cuentan como en prueba con ?v3=1; la revisión toca a los 14 días y pide Graduar o Dos semanas más", () => {
  const item = fichas[0];
  const sin = fep.estadoDe(item, {}, "2026-12-30", { v3: false });
  assert.equal(sin.activa, false);
  assert.equal(sin.tocaRevisar, false, "sin la bandera no se está probando");
  assert.equal(fep.estadoDe(item, {}, "2026-12-21", { v3: true }).tocaRevisar, false);
  assert.equal(fep.estadoDe(item, {}, "2026-12-22", { v3: true }).tocaRevisar, true, "8/12 + 14 días");
  const aplazada = fep.aplazar({}, item.id, "2026-12-22");
  assert.equal(fep.estadoDe(item, aplazada, "2026-12-23", { v3: true }).tocaRevisar, false);
  assert.equal(fep.estadoDe(item, fep.graduar({}, item.id, "2026-12-22"), "2026-12-30", { v3: true }).estado, "graduada");
});

test("la tarjeta las agrupa bajo «Detrás de ?v3=1» y la fila no enseña medidor", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "funciones-en-prueba.js"), "utf8");
  assert.match(src, /Detrás de «\?v3=1»/);
  assert.match(src, /!item\.bandera && estado\.estado !== "graduada"/);
  assert.match(src, /v3: doc\.documentElement\.dataset\.v3 === "1"/);
});
