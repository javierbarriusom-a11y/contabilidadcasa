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
  vm.runInContext(`${read("pestana-atrasada.js")}\nthis.api = { DATOS: PESTANA_DATOS, ponerEn: pestanaPonerEn, juntar: pestanaJuntarAjustes, juntarLista: pestanaJuntar };`, s);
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

test("G2 · junta por identidad: altas, bajas y cambios de elementos distintos, en los dos órdenes; el mismo elemento no se mezcla", () => {
  const { juntarLista } = modulo();
  const f = (id, monthKey, plannedValue, extra = {}) => ({ kind: "expense", id, monthKey, plannedValue, ...extra });
  const antes = [f("a", "2027-01", 1), f("a", "2027-02", 2), f("b", "2027-01", 3)];
  const una = [f("a", "2027-01", 1), f("a", "2027-02", 9.99), f("b", "2027-01", 3), f("c", "2027-01", 0.1)]; // cambia un mes de «a» y añade «c»
  const otra = [f("a", "2027-01", 1), f("a", "2027-02", 2), f("d", "2027-01", 0.2)]; // quita «b» y añade «d»
  const orden = (lista) => plano(lista).sort((x, y) => `${x.id}${x.monthKey}`.localeCompare(`${y.id}${y.monthKey}`));
  const juntas = [f("a", "2027-01", 1), f("a", "2027-02", 9.99), f("c", "2027-01", 0.1), f("d", "2027-01", 0.2)];
  for (const [m, n] of [[una, otra], [otra, una]]) {
    const r = juntarLista("customPlanningRows", antes, m, n);
    assert.deepEqual([orden(r.valor), r.choque], [juntas, false]);
  }
  const editada = antes.map((x) => (x.id === "b" ? { ...x, plannedValue: 7 } : x));
  const conNombre = antes.map((x) => (x.id === "b" ? { ...x, label: "otro" } : x));
  const igual = juntarLista("customPlanningRows", antes, editada, plano(editada));
  assert.deepEqual([plano(igual.valor), igual.choque], [editada, false], "el mismo cambio en las dos no es un choque");
  const mezcla = juntarLista("customPlanningRows", antes, editada, conNombre);
  assert.deepEqual([plano(mezcla.valor), mezcla.choque], [editada, true], "campos distintos de la misma partida: no se mezclan");
  const quitada = juntarLista("customPlanningRows", antes, editada, otra);
  assert.equal(quitada.choque, true, "editada aquí y quitada allí");
  assert.ok(quitada.valor.some((x) => x.id === "b" && x.plannedValue === 7));
  assert.equal(juntarLista("customPlanningRows", antes, otra, editada).choque, true, "quitada aquí y editada allí");
});

test("G2 · por clave, conjuntos y registro de decisiones; sin identidad fiable, repetida, reordenada o de otra clase, no se junta", () => {
  const { juntarLista } = modulo();
  const r = (...x) => plano(juntarLista(...x));
  assert.deepEqual(r("expenseActuals", { x: 1, y: 2 }, { x: 1, y: 2, z: 0 }, { y: 2.5 }), { valor: { y: 2.5, z: 0 }, choque: false }, "un cero es un dato");
  assert.deepEqual(r("debtContractHiddenExampleIds", ["a"], ["a", "b"], ["c"]), { valor: ["c", "b"], choque: false });
  assert.deepEqual(r("decisionEvents", [{ id: 1 }], [{ id: 2 }, { id: 1 }], [{ id: 3 }, { id: 1 }]).valor.map((x) => x.id), [2, 3, 1], "lo nuevo sigue delante");
  assert.equal(r("projects", [], [{ id: "a" }, { id: "a" }], []), null);
  assert.equal(r("projects", [], [{ nombre: "sin id" }], []), null);
  assert.equal(r("projects", [{ id: "a" }, { id: "b" }], [{ id: "b" }, { id: "a" }], [{ id: "a" }]), null);
  assert.equal(r("projects", {}, [], []), null);
  for (const nombre of ["balanceSettings", "budgets", "monthClosures", "importBatches", "debtLiquidations", "debtContractOverrides", "decisionWorkflow"]) assert.equal(r(nombre, {}, { a: 1 }, { b: 1 }), null, nombre);
});

test("se carga antes que app.js y va en la copia sin conexión y en el sitio publicado", () => {
  const html = read("index.html");
  assert.ok(html.indexOf('src="pestana-atrasada.js?v=') > 0 && html.indexOf('src="pestana-atrasada.js?v=') < html.indexOf('src="app.js?v='));
  assert.match(read("service-worker.js"), /"\.\/pestana-atrasada\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"pestana-atrasada\.js"/);
});
