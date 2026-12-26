"use strict";
// N128 (10/12/2026, solo con ?v3=1): la vista previa del suelo mide también la cuenta corriente y cubre «Usar el día N».
// Guardia estática; el comportamiento lo cubren «N128 ·» y «N129 ·» en qa1-flujos-completos.spec.cjs.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "views", "prevision-v2.js"), "utf8");
const cuerpo = (nombre) => {
  const i = src.indexOf(`function ${nombre}(`);
  assert.ok(i >= 0, `existe ${nombre}`);
  const sig = src.indexOf("\nfunction ", i + 10);
  return src.slice(i, sig < 0 ? undefined : sig);
};

test("N128 · ninguna función de views/prevision-v2.js se declara dos veces (la segunda pisaría a la primera sin avisar)", () => {
  const nombres = [...src.matchAll(/^function ([A-Za-z0-9_$]+)\(/gm)].map((m) => m[1]);
  const repetidas = nombres.filter((n, i) => nombres.indexOf(n) !== i);
  assert.deepEqual([...new Set(repetidas)], [], "funciones repetidas");
});

test("N128 · los días de cargo se simulan sustituyendo la lectura un instante y restaurándola en el finally", () => {
  const sim = cuerpo("previsionV2VistaSimular");
  assert.match(sim, /globalThis\.loadChargeDays = \(\) => almacen/, "sustituye la lectura, no escribe el almacén");
  assert.match(sim, /finally\s*\{[\s\S]*globalThis\.loadChargeDays = cargoOriginal/, "la restaura en el finally");
  assert.doesNotMatch(sim, /saveChargeDays|storageSet/, "no guarda nada");
});

test("N128 · «Usar el día N» con vista previa solo con ?v3=1, y «Aplicar» pide el cálculo inmediato", () => {
  const clic = cuerpo("previsionV2ContrasteClick");
  assert.match(clic, /if \(\(previsionV2V3\(\) \|\| event\.target\.closest\("\[data-agenda-fijar\]"\)\) && typeof saveChargeDays === "function"\)/, "con la bandera o desde la Agenda (26/12/2026)");
  assert.match(clic, /previsionV2VistaPrevia\(\[\], isoLocalDate\(new Date\(\)\), \{ sincrono: true, dias:/, "el cálculo al aplicar es inmediato");
  assert.match(cuerpo("previsionV2CargoDiaVistaHtml"), /if \(!p \|\| !\(previsionV2V3\(\) \|\| p\.origen === "agenda"\)\) return ""/, "sin bandera solo se pinta en la Agenda");
});

test("N128 · la cuenta corriente se mide aparte y el rojo exige que el cambio la empeore", () => {
  assert.match(cuerpo("previsionV2VistaMedir"), /row\.checking/, "mide la cuenta corriente");
  const estado = cuerpo("previsionV2VistaEstado");
  assert.match(estado, /floorCuenta > 0 && difCuenta !== null && d\.low < floorCuenta && difCuenta < -1/, "rojo solo si empeora y rompe el mínimo");
});
