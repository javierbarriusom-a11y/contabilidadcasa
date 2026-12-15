"use strict";
// N134 · «Qué cambia» antes de importar (11/12/2026): tres líneas puras en el paso 1, sin escribir nada.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const P = require("../canonical-balance-pulse.js");
const ui = fs.readFileSync(path.join(__dirname, "..", "importar-extracto-ui.js"), "utf8");
const base = { fileFrom: "2026-12-03", fileTo: "2026-12-09", lastExisting: "2026-12-02", today: "2026-12-10", yaEstaban: 14, total: 40, money: (v) => `${v} €`,
  offer: { status: "ofrecer", accountLabel: "CaixaBank", value: 1500, date: "2026-12-09", continuity: { checked: 5, gaps: [] } } };
const keys = (r) => r.lines.map((l) => l.key);

test("extracto fresco y contiguo: saldo, cobertura sin hueco y repetidos, todo en verde", () => {
  const r = P.importPreview(base);
  assert.equal(r.tone, "ok");
  assert.match(r.lines[0].text, /pasará a ser 1500 € \(a fecha 09\/12\/2026\)/);
  assert.match(r.lines[1].text, /Cubre del 03\/12\/2026 al 09\/12\/2026\. Sin hueco/);
  assert.match(r.lines.at(-1).text, /14 de 40 movimientos ya estaban/);
});

test("hueco con lo ya guardado: ámbar y lo dice", () => {
  const r = P.importPreview({ ...base, fileFrom: "2026-12-05", lastExisting: "2026-12-01" });
  assert.equal(r.tone, "warn");
  assert.match(r.lines[1].text, /deja un hueco/);
});

test("más viejo que lo último guardado: rojo y sin aviso de frescura duplicado", () => {
  const r = P.importPreview({ ...base, fileTo: "2026-11-20", lastExisting: "2026-12-02" });
  assert.equal(r.tone, "bad");
  assert.ok(!keys(r).includes("frescura"));
});

test("extracto de hace más de 7 días: ámbar con el texto del «¿llego?»", () => {
  const r = P.importPreview({ ...base, today: "2026-12-20" });
  assert.equal(r.tone, "warn");
  assert.match(r.lines.find((l) => l.key === "frescura").text, /hace 11 días/);
});

test("sin saldo deducible o con uno declarado más reciente: dice que el saldo no cambia", () => {
  assert.match(P.importPreview({ ...base, offer: { status: "sin-cuenta" } }).lines[0].text, /El saldo no cambia/);
  assert.match(P.importPreview({ ...base, offer: { status: "declarado-mas-reciente", declaredDate: "2026-12-09" } }).lines[0].text, /más reciente/);
});

test("primer extracto y fichero vacío no rompen", () => {
  assert.match(P.importPreview({ ...base, lastExisting: "" }).lines[1].text, /primer extracto/);
  assert.match(P.importPreview({ ...base, total: 0, yaEstaban: 0 }).lines.at(-1).text, /no trae movimientos/);
});

test("el paso 1 lo pinta tras los avisos y el módulo solo lee (no escribe baseData ni state)", () => {
  assert.match(ui, /\$\{repeatedNote\}\$\{closedNote\}\n(?:\s+<div id="extractoParecidoBanda">.*<\/div>\n)?\s+\$\{typeof datosImportarQueCambiaHtml === "function" \? datosImportarQueCambiaHtml\(session, summary\) : ""\}/);
  const fn = ui.slice(ui.indexOf("function datosImportarQueCambiaHtml"), ui.indexOf("function datosImportarStep1Markup"));
  assert.doesNotMatch(fn, /baseData\s*=|state\.\w+\s*=|storageSet|saveBalanceSettings/);
});
