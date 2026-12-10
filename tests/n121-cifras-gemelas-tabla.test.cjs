"use strict";
// N121 (10/12/2026): la tabla de diferencias declaradas no puede quedarse vieja. Cada etiqueta de docs/gobierno/cifras-gemelas.json tiene que existir
// en su archivo; si alguien renombra una medida, esta prueba obliga a actualizar la tabla (y, con ella, «¿Qué es esto?»).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const tabla = JSON.parse(fs.readFileSync(path.join(raiz, "docs/gobierno/cifras-gemelas.json"), "utf8"));
const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");

test("N121 · cada etiqueta declarada existe en su archivo", () => {
  for (const [concepto, datos] of Object.entries(tabla.conceptos)) {
    for (const m of datos.medidas) {
      assert.ok(leer(m.archivo).includes(m.etiqueta), `${concepto}: «${m.etiqueta}» ya no está en ${m.archivo}; actualiza docs/gobierno/cifras-gemelas.json`);
    }
  }
});

test("N121 · si un concepto tiene más de una base, «¿Qué es esto?» lo dice", () => {
  const queEs = leer("views/que-es.js");
  const colchon = tabla.conceptos.colchon;
  assert.ok(new Set(colchon.medidas.map((m) => m.base.split("÷")[0].trim())).size > 1, "el colchón tiene dos bases: ahorro separado y toda la liquidez");
  assert.match(queEs, /colchon: "[^"]*ahorro separado[^"]*margen de liquidez[^"]*"/, "la definición del colchón nombra las dos medidas");
  assert.ok(colchon.abierto && /N118/.test(colchon.abierto), "la diferencia abierta apunta a la decisión que la cierra");
});

test("N121 · todo concepto declarado trae su definición y, si se mide en navegador, la prueba existe", () => {
  const e2e = leer("tests/qa1-flujos-completos.spec.cjs");
  for (const [concepto, datos] of Object.entries(tabla.conceptos)) {
    assert.ok(datos.queEs && datos.queEs.length > 10, `${concepto}: falta «queEs»`);
    if (datos.comprobacionEnNavegador) assert.ok(e2e.includes("N121 · Cifras gemelas"), `${concepto}: la prueba de navegador ya no existe`);
  }
});
