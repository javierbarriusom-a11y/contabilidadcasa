"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("node:fs").readFileSync(require("node:path").join(__dirname, "../app.js"), "utf8");

// Un dato nuevo del guardado principal que no esté en la lista se perdería sin aviso con el almacén lleno.
test("cada clave de saveLocalSnapshot() es dato del hogar (avisa) o un cálculo que se rehace al abrir", () => {
  const cuerpo = app.slice(app.indexOf("function saveLocalSnapshot() {"), app.indexOf("\n}\n", app.indexOf("function saveLocalSnapshot() {")));
  const claves = [...cuerpo.matchAll(/storageSet\(storageKey\(([^)]+)\)/g)].map((m) => m[1].replaceAll('"', ""));
  const inicio = app.indexOf("const ESTADO_PRINCIPAL = [");
  const lista = app.slice(inicio, app.indexOf("];", inicio)).split("[")[1].split(",").map((x) => x.trim().replaceAll('"', "")).filter(Boolean);
  const calculos = ["CANONICAL_ENGINE_KEY", "CANONICAL_DAILY_ENGINE_KEY", "CANONICAL_DECISIONS_KEY"];
  assert.ok(claves.length > 25);
  assert.deepEqual([...lista, ...calculos].sort(), claves.sort());
});
