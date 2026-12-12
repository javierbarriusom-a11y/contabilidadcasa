"use strict";
// N136 (12/12/2026) · el gasto a medias se guarda mientras el formulario está abierto y se ofrece al volver; caduca a las 24 h; solo texto.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const B = require("../borrador-gasto.js");
const lee = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const AHORA = 1_800_000_000_000;
const HORA = 3600000;

test("limpiar: exige algo escrito, menos de 24 h y solo texto; recorta lo largo", () => {
  assert.deepEqual(B.limpiar({ label: "Farmacia", amount: "42", section: "", partida: "", t: AHORA - HORA }, AHORA), { label: "Farmacia", amount: "42", section: "", partida: "", t: AHORA - HORA });
  assert.equal(B.limpiar({ label: " ", amount: "", t: AHORA }, AHORA), null, "vacío no es un borrador");
  assert.equal(B.limpiar({ label: "x", t: AHORA - 25 * HORA }, AHORA), null, "caduca a las 24 h");
  assert.equal(B.limpiar({ label: "x", t: AHORA - 23 * HORA }, AHORA).label, "x");
  assert.equal(B.limpiar({ label: "x", t: AHORA + 10 * HORA }, AHORA), null, "una hora del futuro no vale");
  assert.equal(B.limpiar({ label: "x", t: "mal" }, AHORA), null);
  assert.equal(B.limpiar(null, AHORA), null);
  assert.equal(B.limpiar([], AHORA), null);
  assert.equal(B.limpiar({ label: { a: 1 }, amount: 5, t: AHORA }, AHORA), null, "lo que no es texto no cuenta");
  assert.equal(B.limpiar({ label: "a".repeat(500), t: AHORA }, AHORA).label.length, 120);
  assert.deepEqual(Object.keys(B.limpiar({ label: "x", otro: "dato", t: AHORA }, AHORA)), ["label", "amount", "section", "partida", "t"]);
});

test("frase: dice importe y concepto si los hay", () => {
  assert.equal(B.frase({ label: "Farmacia", amount: "42", section: "", partida: "", t: 1 }), "Teníais un gasto a medias (42 €, Farmacia).");
  assert.equal(B.frase({ label: "Farmacia", amount: "", section: "", partida: "", t: 1 }), "Teníais un gasto a medias (Farmacia).");
  assert.equal(B.frase({ label: "", amount: "7,5", section: "", partida: "", t: 1 }), "Teníais un gasto a medias (7,5 €).");
});

test("guardar, leer y borrar pasan por el almacenamiento y un borrador caducado se ignora", () => {
  const datos = {};
  const st = { getItem: (k) => (k in datos ? datos[k] : null), setItem: (k, v) => { datos[k] = String(v); }, removeItem: (k) => { delete datos[k]; } };
  B.guardar({ label: "Gasolina", amount: "30", section: "", partida: "", t: AHORA }, st);
  assert.equal(B.leer(AHORA + HORA, st).label, "Gasolina");
  assert.equal(B.leer(AHORA + 30 * HORA, st), null);
  B.borrar(st);
  assert.equal(B.leer(AHORA, st), null);
  assert.equal(B.leer(AHORA, { getItem() { throw new Error("bloqueado"); } }), null, "sin almacenamiento, sin borrador y sin romper");
});

test("va cableado: lee los campos por su id, se borra al cerrar el formulario, no toca app.js y viaja en el shell offline", () => {
  const src = lee("borrador-gasto.js");
  ["homeQuickExpenseLabel", "homeQuickExpenseAmount", "homeQuickExpenseSection", "homeQuickExpensePartida"].forEach((id) => assert.match(src, new RegExp(id)));
  assert.match(src, /dialogo\.addEventListener\("close", \(\) => borrar\(\)\)/);
  assert.match(src, /Seguir/);
  assert.match(src, /Descartar/);
  assert.doesNotMatch(src, /storageSet|customPlanningRows|baseData|expenseActuals/, "no escribe en el plan ni en los reales");
  assert.match(lee("index.html"), /<script defer src="borrador-gasto\.js\?v=\d+n136"><\/script>/);
  assert.match(lee("service-worker.js"), /"\.\/borrador-gasto\.js"/);
  assert.match(lee("tools/build-public-site.mjs"), /"borrador-gasto\.js"/);
});
