"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const app = read("app.js");
const store = require("../canonical-supabase-store.js");

// pestana-atrasada.js (26/12/2026; G1, G3 y G6). El recorrido con pestañas de verdad está en tests/guardado-fiabilidad.spec.cjs. Datos SINTÉTICOS.
function modulo() {
  const nada = () => {};
  const s = { window: { addEventListener: nada, FinanceCanonicalSupabaseStore: store }, document: { addEventListener: nada }, navigator: {}, console };
  vm.createContext(s);
  vm.runInContext(`${read("pestana-atrasada.js")}\nthis.api = { DATOS: PESTANA_DATOS, ponerEn: pestanaPonerEn, juntar: pestanaJuntarAjustes };`, s);
  return s.api;
}
const plano = (v) => JSON.parse(JSON.stringify(v));

test("vigila todos los datos del hogar del estado principal: uno nuevo que falte lo volvería a pisar una pestaña atrasada", () => {
  const inicio = app.indexOf("const ESTADO_PRINCIPAL = [");
  const lista = app.slice(inicio, app.indexOf("];", inicio)).split("[")[1].split(",").map((x) => x.trim().replaceAll('"', "")).filter(Boolean);
  const calculos = ["CANONICAL_STATE_KEY", "CANONICAL_LEDGER_KEY"];
  assert.deepEqual(Object.keys(modulo().DATOS).sort(), lista.filter((x) => !calculos.includes(x)).map((x) => (x === "DECISION_WORKFLOW_KEY" ? "decisionWorkflow" : x)).sort());
});

test("ponerse al día conserva los objetos de siempre, respeta altas, bajas y orden, y no junta dos con el mismo id", () => {
  const { ponerEn } = modulo();
  const a = { id: "a", importe: 1, sobra: true };
  const lista = [a, { id: "b" }];
  const nueva = [{ id: "c" }, { id: "a", importe: 2 }, { id: "a", importe: 3 }];
  assert.equal(ponerEn(lista, nueva), lista);
  assert.deepEqual(plano(lista), nueva);
  assert.equal(lista[1], a);
  assert.notEqual(lista[2], a);
  const mapa = { quitada: 1, igual: { x: 1 } };
  ponerEn(mapa, { igual: { x: 2 } });
  assert.deepEqual(mapa, { igual: { x: 2 } });
});

test("los ajustes se comparan uno a uno: la nota diaria no cuenta, lo de cada pestaña se conserva y el mismo ajuste en las dos es un choque", () => {
  const { juntar } = modulo();
  const antes = { reserva: 100, tope: 5, healthScoreHistory: [] };
  const nota = [{ date: "2026-12-26", value: 70 }];
  assert.deepEqual(plano(juntar(antes, { ...antes, healthScoreHistory: nota }, { ...antes, reserva: 200 })), { valor: { ...antes, reserva: 200 }, choque: false });
  assert.deepEqual(plano(juntar(antes, { ...antes, tope: 9 }, { ...antes, reserva: 200 })), { valor: { ...antes, reserva: 200, tope: 9 }, choque: false });
  assert.deepEqual(plano(juntar(antes, { ...antes, reserva: 300 }, { ...antes, reserva: 200 })), { valor: { ...antes, reserva: 300 }, choque: true });
  assert.deepEqual(plano(juntar({}, { limite: 0 }, { limite: 1000 })), { valor: { limite: 1000 }, choque: false }, "esta solo lo ha rellenado con su valor por defecto");
});

test("se carga antes que app.js y va en la copia sin conexión y en el sitio publicado", () => {
  const html = read("index.html");
  assert.ok(html.indexOf('src="pestana-atrasada.js?v=') > 0 && html.indexOf('src="pestana-atrasada.js?v=') < html.indexOf('src="app.js?v='));
  assert.match(read("service-worker.js"), /"\.\/pestana-atrasada\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"pestana-atrasada\.js"/);
});
