"use strict";
// N132 (11/12/2026) · cada recibo que XPR-11 propone mover de día se confirma con la simulación en seco de N75, solo con ?v3=1.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vista = fs.readFileSync(path.join(__dirname, "..", "views/prevision-v2.js"), "utf8");
const i = vista.indexOf("function previsionV2CargoSimulado(");
const fn = vista.slice(i, vista.indexOf("\n}\n", i));

test("solo con ?v3=1, con motor diario y sin bloquear un dispositivo lento", () => {
  assert.match(fn, /if \(!previsionV2V3\(\) \|\| typeof canonicalDailyEngineRuns === "undefined"\) return "";/);
  assert.match(fn, /if \(previsionV2MotorLento\(\)\) return "";/);
  assert.match(fn, /previsionV2VistaSimular\(\[\], today, \[\[clave, toDay\]\]\)/);
});

test("dice si sube el punto más bajo de 12 meses o solo el mínimo de ese mes, y se cachea por datos", () => {
  assert.match(fn, /data-prevision-cargo-sim="mejora"/);
  assert.match(fn, /no cambia: ayuda al mínimo de ese mes, no al peor momento/);
  assert.match(fn, /previsionV2CargosSimCache\.has\(key\)/);
});

test("lo enseña dentro de cada propuesta de XPR-11, que sigue siendo quien decide qué recibos se ofrecen", () => {
  assert.match(vista, /\$\{previsionV2CargoSimulado\(clave, move\.toDay, today\)\}<\/span>/);
  assert.match(vista, /canMove: \(item\) => Boolean\(claveDe\(item\.label\)\)/);
});
