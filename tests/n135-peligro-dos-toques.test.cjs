"use strict";
// N135 (12/12/2026) · una sola manera de confirmar un cambio peligroso: el segundo toque común de ux-shell.js.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const shell = require("../ux-shell.js");
const lee = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("el primer toque arma y no sigue; el segundo, dentro del plazo, sigue; un cambio no peligroso nunca arma", () => {
  let repintados = 0;
  const p = shell.peligro({ ms: 50, alCambiar: () => { repintados += 1; } });
  assert.equal(p.armada, false);
  assert.equal(p.pedir(false), false, "no peligroso: sigue");
  assert.equal(p.pedir(true), true, "primer toque: arma, quien llama sale");
  assert.equal(p.armada, true);
  assert.equal(repintados, 1);
  assert.equal(p.pedir(true), false, "segundo toque: sigue");
  assert.equal(p.armada, false, "y se desarma");
});

test("se desarma sola pasado el plazo y repinta; reiniciar desarma sin repintar", async () => {
  let repintados = 0;
  const p = shell.peligro({ ms: 20, alCambiar: () => { repintados += 1; } });
  p.pedir(true);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(p.armada, false);
  assert.equal(repintados, 2, "al armar y al caducar");
  p.pedir(true);
  p.reiniciar();
  assert.equal(p.armada, false);
  assert.equal(p.pedir(true), true, "tras reiniciar hay que volver a armar");
  p.reiniciar();
});

test("Registrar y la vista previa del suelo (N75/N128) usan el mismo componente y no llevan estado propio", () => {
  const app = lee("app.js");
  const vista = lee("views/prevision-v2.js");
  assert.match(app, /FinanceUxShell\.peligro\(\{ ms: 8000/);
  assert.match(vista, /FinanceUxShell\.peligro\(\{ ms: 10000/);
  assert.doesNotMatch(vista, /previsionV2VistaRojoConfirmado/);
  assert.doesNotMatch(app + vista + lee("registrar-ui.js"), /window\.confirm\(/);
});
