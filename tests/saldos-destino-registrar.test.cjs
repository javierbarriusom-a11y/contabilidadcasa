"use strict";
// 9/12/2026 · «Actualizar saldos» (Frescura de tus datos y «Antes de decidir») llevaba a `#visual-detail`,
// el Cuadro de mandos heredado, cuyo saldo es de solo lectura (R-11). El destino real es Registrar › Saldos,
// al que se llega con la clave `update-hub` (REGISTRAR_LEGACY_HASH_TABS).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("«Actualizar saldos» apunta a Registrar › Saldos, no al Cuadro de mandos heredado", () => {
  for (const file of ["datos-ui.js", "antes-de-decidir-ui.js"]) {
    const source = read(file);
    const acciones = [...source.matchAll(/label: "Actualizar saldos", href: "([^"]+)"/g)];
    assert.ok(acciones.length >= 1, `${file} tiene al menos una acción «Actualizar saldos»`);
    for (const [, href] of acciones) assert.equal(href, "#update-hub", `${file}: «Actualizar saldos» → ${href}`);
  }
});

test("la clave `update-hub` abre la pestaña Saldos de Registrar", () => {
  assert.match(read("app.js"), /const REGISTRAR_LEGACY_HASH_TABS = \{\s*"update-hub": "balances",/);
});

test("«Ver saldos» de «Revisar saldo antes de traspasar» también va a Registrar › Saldos", () => {
  const app = read("app.js");
  assert.match(app, /action: "Ver saldos",\s*target: "update-hub"/);
  assert.ok(!/action: "Ver saldos",\s*target: "visual-detail"/.test(app), "«Ver saldos» no va al Cuadro de mandos heredado");
});
