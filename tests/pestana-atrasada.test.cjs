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
  vm.runInContext(`${read("pestana-atrasada.js")}\n${read("pestana-decidir.js")}\nthis.api = { DATOS: PESTANA_DATOS, ponerEn: pestanaPonerEn, juntar: pestanaJuntarAjustes, juntarLista: pestanaJuntar, cruce: pestanaCruce, recuperar: pestanaRecuperar, grupos: decidirGruposDe };`, s);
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
  const r = (...x) => { const j = juntarLista(...x); return j && { valor: plano(j.valor), choque: j.choque }; };
  assert.deepEqual(r("expenseActuals", { x: 1, y: 2 }, { x: 1, y: 2, z: 0 }, { y: 2.5 }), { valor: { y: 2.5, z: 0 }, choque: false }, "un cero es un dato");
  assert.deepEqual(r("debtContractHiddenExampleIds", ["a"], ["a", "b"], ["c"]), { valor: ["c", "b"], choque: false });
  assert.deepEqual(r("decisionEvents", [{ id: 1 }], [{ id: 2 }, { id: 1 }], [{ id: 3 }, { id: 1 }]).valor.map((x) => x.id), [2, 3, 1], "lo nuevo sigue delante");
  assert.equal(r("projects", [], [{ id: "a" }, { id: "a" }], []), null);
  assert.equal(r("projects", [], [{ nombre: "sin id" }], []), null);
  assert.equal(r("projects", [{ id: "a" }, { id: "b" }], [{ id: "b" }, { id: "a" }], [{ id: "a" }]), null);
  assert.equal(r("projects", {}, [], []), null);
  for (const nombre of ["balanceSettings", "budgets", "monthClosures", "importBatches", "debtLiquidations", "debtContractOverrides", "decisionWorkflow"]) assert.equal(r(nombre, {}, { a: 1 }, { b: 1 }), null, nombre);
});

test("G2 · la identidad es la del estado canónico: el tipo no separa, sin id no se junta, y nada se pierde al pasar por él", () => {
  const { juntarLista } = modulo();
  const canonico = require("../canonical-state.js");
  const f = (id, monthKey, plannedValue, kind = "expense") => ({ kind, id, monthKey, plannedValue });
  const [ingreso, gasto] = [f("a", "2027-01", 100, "income"), f("a", "2027-01", 100)];
  for (const [m, n] of [[ingreso, gasto], [gasto, ingreso], [f("a", "2027-01", 1), f(" A ", "2027-01", 2)]]) {
    const r = juntarLista("customPlanningRows", [], [m], [n]);
    assert.deepEqual([plano(r.valor), r.choque], [[m], true]);
    assert.equal(canonico.canonicalizePayload({ customPlanningRows: r.valor }).customPlanningRows.length, 1);
  }
  for (const id of [null, undefined, "", "  "]) for (const nombre of ["projects", "decisionEvents", "customPlanningRows"]) assert.equal(juntarLista(nombre, [], [f(id, "2027-01", 1)], []), null, `${nombre} ${id}`);
  const juntas = juntarLista("customPlanningRows", [f("x", "2027-01", 0.1)], [f("x", "2027-01", 0.1), f("y", "2027-01", 0.2)], [f("x", "2027-01", 19.99), f("z", "2027-02", 0.3)]).valor;
  assert.equal(canonico.canonicalizePayload({ customPlanningRows: juntas }).customPlanningRows.reduce((t, x) => t + Math.round(x.plannedValue * 100), 0), 2049);
});

test("G2 · mover una partida a meses distintos, o moverla frente a cambiarla, ampliarla o quitarla, es un choque de toda la serie; los meses legítimos se juntan", () => {
  const { juntarLista, recuperar } = modulo();
  const f = (monthKey, plannedValue = 100, id = "a") => ({ kind: "expense", id, monthKey, plannedValue });
  const [ene, feb, mar] = ["2027-01", "2027-02", "2027-03"];
  const ajena = f(ene, 5, "otra");
  const casos = [[[f(ene)], [f(feb)], [f(mar)]], [[f(ene)], [f(feb)], [f(ene, 120)]], [[f(ene)], [f(feb)], []], [[f(ene)], [f(ene), f(feb)], []], [[f(ene), f(feb)], [], [f(ene), f(feb, 9)]], [[f(ene), f(feb)], [f(ene)], [f(ene), f(feb), f(mar)]]];
  for (const [antes, una, otra] of casos) for (const [m, n] of [[una, otra], [otra, una]]) {
    const r = juntarLista("customPlanningRows", antes, m, [...n, ajena]);
    assert.equal(r.choque, true, JSON.stringify([m, n]));
    assert.deepEqual(plano(r.valor).filter((x) => x.id === "a"), m, "queda entera la de esta, sin repetir");
    assert.ok(r.valor.some((x) => x.id === "otra"), "lo independiente se conserva");
    const vuelta = plano(recuperar("customPlanningRows", n, r.valor, r.claves));
    assert.deepEqual([vuelta.filter((x) => x.id === "a"), vuelta.some((x) => x.id === "otra")], [n, true], "la otra recupera la suya sin perder lo compatible");
  }
  const igual = juntarLista("customPlanningRows", [f(ene)], [f(feb)], [f(feb)]);
  assert.deepEqual([plano(igual.valor), igual.choque], [[f(feb)], false], "las dos la mueven al mismo mes");
  const meses = juntarLista("customPlanningRows", [f(ene), f(feb)], [f(ene, 1), f(feb)], [f(ene), f(feb), f(mar)]);
  assert.deepEqual([plano(meses.valor), meses.choque], [[f(ene, 1), f(feb), f(mar)], false]);
  const canonicas = juntarLista("customPlanningRows", [f(ene), f(ene, 5, "b")], [f(ene, 7), f(ene, 5, "b")], [f(ene, 5, "b"), f(ene)]);
  assert.equal(canonicas.choque, false, "en las partidas el orden lo pone el estado canónico: no es un cambio");
});

test("G2 · en las listas con orden, reordenar en cualquiera de las dos impide juntar", () => {
  const { juntarLista } = modulo();
  const l = (ids) => [...ids].map((id) => ({ id }));
  for (const nombre of ["projects", "decisionEvents"]) for (const [m, n] of [["abc", "ba"], ["ba", "abc"]]) assert.equal(juntarLista(nombre, l("ab"), l(m), l(n)), null);
  assert.equal(juntarLista("projects", [], l("ab"), l("ba")), null, "las mismas altas en otro orden");
});

test("G2 · quitar una partida en una y cambiar en la otra algo que apunta a ella es un choque; si no apunta a ella, no", () => {
  const { cruce } = modulo();
  const f = (id, monthKey) => ({ kind: "expense", id, monthKey, plannedValue: 1 });
  const antes = [f("a", "2027-01"), f("a", "2027-02"), f("b", "2027-01")];
  const casos = [
    ["expenseActuals", { "a|2027-01": 0 }, true], ["seriesOverrides", { "expense|a|2027-02": { planned: 3 } }, true], ["rowLabelOverrides", { "expense|a": "x" }, true],
    ["movementMappings", { "súper": { kind: "expense", rowKey: "expense|a" } }, true], ["expenseActuals", { "b|2027-01": 2 }, false], ["expenseActuals", { "aa|2027-01": 2 }, false],
  ];
  for (const [nombre, valor, esperado] of casos) {
    const sin = antes.filter((x) => x.id !== "a");
    assert.equal(cruce({ customPlanningRows: [antes, sin, antes], [nombre]: [{}, {}, valor] }), esperado, `${nombre} ${JSON.stringify(valor)}`);
    assert.equal(cruce({ customPlanningRows: [antes, antes, sin], [nombre]: [{}, valor, {}] }), esperado, "en el otro orden");
  }
  const mes = { "expense|fija|2027-02": true };
  assert.equal(cruce({ deletedPlanningRows: [{}, mes, {}], expenseActuals: [{}, {}, { "fija|2027-02": 4 }] }), true);
  assert.equal(cruce({ deletedPlanningRows: [{}, mes, {}], expenseActuals: [{}, {}, { "fija|2027-03": 4 }] }), false, "otro mes");
});

test("se carga antes que app.js y va en la copia sin conexión y en el sitio publicado", () => {
  const html = read("index.html");
  assert.ok(html.indexOf('src="pestana-atrasada.js?v=') > 0 && html.indexOf('src="pestana-atrasada.js?v=') < html.indexOf('src="app.js?v='));
  assert.match(read("service-worker.js"), /"\.\/pestana-atrasada\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"pestana-atrasada\.js"/);
  const decidir = read("pestana-decidir.js");
  assert.ok(html.indexOf('src="pestana-decidir.js?v=') > html.indexOf('src="pestana-atrasada.js?v='), "la detección va después");
  assert.match(decidir, /pestana-decidir-ui\.js\?v=/);
  assert.doesNotMatch(html, /pestana-decidir-ui/, "la pantalla se carga al preguntar");
  for (const f of ["pestana-decidir", "pestana-decidir-ui"]) { assert.ok(read("service-worker.js").includes(`"./${f}.js"`)); assert.ok(read("tools/build-public-site.mjs").includes(`"${f}.js"`)); }
});

test("G2-b · cada elemento en choque es una pregunta con sus dos versiones; mover una serie a meses distintos es una sola", () => {
  const { juntarLista, grupos } = modulo();
  const f = (id, monthKey, plannedValue = 100) => ({ kind: "expense", id, monthKey, plannedValue });
  const preguntas = (nombre, a, m, n) => plano(grupos(nombre, a, m, n, juntarLista(nombre, a, m, n).claves));
  const [ene, feb, mar] = ["2027-01", "2027-02", "2027-03"];
  const dos = preguntas("customPlanningRows", [f("a", ene), f("b", ene)], [f("a", ene, 1), f("b", ene, 2)], [f("a", ene, 3)]);
  assert.deepEqual(dos.map((g) => [g.clave, g.valores.map((v) => Object.values(v).map((x) => x.plannedValue))]), [[undefined, [[2], []]], ["a|2027-01", [[1], [3]]]], "la que una ha quitado entera, como serie");
  const serie = preguntas("customPlanningRows", [f("a", ene)], [f("a", feb)], [f("a", mar)]);
  assert.deepEqual(serie.map((g) => [g.serie, g.valores.map((v) => Object.values(v).map((x) => x.monthKey))]), [["a", [[feb], [mar]]]]);
  assert.deepEqual(preguntas("expenseActuals", { "x|2027-01": 1 }, { "x|2027-01": 0 }, { "x|2027-01": 2.05 }), [{ clave: "x|2027-01", valores: [{ "x|2027-01": 0 }, { "x|2027-01": 2.05 }] }], "un cero es un dato");
});
