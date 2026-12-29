"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { resolver } = require("../pestana-tres-versiones.js");
const valor = (v) => ({ estado: "valor", valor: v });
const ausente = { estado: "ausente" };
const borrado = { estado: "borrado" };
const version = (dato, revision = "r1", unidad = "sobre:enero") =>
  ({ titular: "A", libro: "demo", generacion: "g1", revision, unidad, dato });
const caso = (b, l, g, unidad) => ({
  base: version(b, "r1", unidad), local: version(l, "r1", unidad), guardada: version(g, "r2", unidad),
});

for (const k of ["titular", "libro", "generacion", "unidad"]) {
  test("bloquea diferencias y ausencias de " + k + " incluso al elegir", () => {
    const entrada = caso(ausente, valor(0), borrado);
    const conflicto = resolver(entrada);
    for (const id of ["", "otra", " "]) {
      const distinta = { ...entrada.guardada, [k]: id };
      assert.equal(resolver({ ...entrada, guardada: distinta }).motivo, "ambito");
      assert.equal(resolver({ ...entrada, local: distinta }).motivo, "ambito");
      assert.equal(conflicto.elegir("local", distinta).motivo, "ambito");
    }
  });
}

test("un cambio, edición idéntica y borrado en los dos órdenes", () => {
  for (const dato of [valor(0), valor(null), valor(false), borrado, valor([1, 2])]) {
    for (const [a, b] of [[dato, ausente], [ausente, dato], [dato, dato]]) {
      assert.deepEqual(resolver(caso(ausente, a, b)), { estado: "propuesta", dato, revision: "r2" });
    }
  }
  assert.equal(resolver(caso(ausente, valor({ a: 1, b: 2 }), valor({ b: 2, a: 1 }))).estado, "propuesta");
  assert.equal(resolver(caso(ausente, valor([1, 2]), valor([2, 1]))).estado, "conflicto");
});

test("revisión de partida incorrecta o datos ilegibles no producen propuestas", () => {
  const entrada = caso(valor(1), valor(2), valor(3));
  assert.equal(resolver({ ...entrada, local: version(valor(2), "r0") }).motivo, "revision");
  for (const dato of [null, valor(NaN), valor({ importe: undefined }), { ...borrado, valor: 0 }]) {
    assert.equal(resolver({ ...entrada, local: version(dato) }).motivo, "dato");
  }
});

test("borrado frente a edición y dos destinos del mismo sobrante mantienen ambas versiones", () => {
  const primera = valor({ euros: 20, destino: "viaje", origen: "enero" });
  const segunda = valor({ euros: 20, destino: "ahorro", origen: "enero" });
  for (const [a, b] of [[primera, segunda], [segunda, primera], [primera, borrado], [borrado, primera]]) {
    const entrada = caso(valor({ euros: 20 }), a, b);
    const r = resolver(entrada);
    assert.equal(r.estado, "conflicto");
    assert.deepEqual(r.elegir("local", entrada.guardada).dato, a);
    assert.deepEqual(r.elegir("guardada", entrada.guardada).dato, b);
    assert.equal(r.elegir("cancelar", entrada.guardada).estado, "bloqueado");
    assert.equal(r.elegir("local", version(b, "r3")).motivo, "revisar");
    assert.equal(r.elegir("guardada", version(valor(0), "r2")).motivo, "revisar");
  }
});

const saldo = (a, b, total, extra = {}) => valor({
  balanceDate: "2026-12-29", balanceMode: "manual", manualCaixaBalance: a,
  manualMediolanumBalance: b, manualInitialCash: total, efectivoBalance: 40, ...extra,
});
const inicial = saldo(5, 6, 11);
const una = saldo(0.1, 6, 6.1);
const otra = saldo(5, 0.2, 5.2);
test("dos bancos en ambos órdenes suman al céntimo sin el efectivo", () => {
  for (const [a, b] of [[una, otra], [otra, una]]) {
    assert.deepEqual(resolver(caso(inicial, a, b, "balanceSettings")).dato, saldo(0.1, 0.2, 0.3));
  }
});

test("cambios de fecha, modo, total incoherente, banco ausente o efectivo exigen decidir", () => {
  const falta = saldo(5, 0, 5);
  delete falta.valor.manualMediolanumBalance;
  for (const dato of [falta, saldo(5, null, 5), saldo(5, 1, 7), saldo(5, 1, 6, { balanceDate: "2026-12-30" }),
    saldo(5, 1, 6, { balanceMode: "auto" }), saldo(5, 1, 6, { efectivoBalance: 0 }), saldo(7, 6, 13)]) {
    const r = resolver(caso(inicial, una, dato, "balanceSettings"));
    assert.equal(r.estado, "conflicto");
    assert.deepEqual(r.guardada, dato);
  }
});

test("el diálogo no puede cambiar la foto ni elegir contra una versión mutada", () => {
  const entrada = caso(ausente, valor({ pagos: [1] }), valor({ pagos: [2] }));
  const r = resolver(entrada);
  const releida = structuredClone(entrada.guardada);
  entrada.local.dato.valor.pagos.push(3);
  entrada.guardada.dato.valor.pagos.push(4);
  assert.throws(() => r.local.valor.pagos.push(5), TypeError);
  assert.throws(() => r.guardada.valor.pagos.push(6), TypeError);
  r.local = borrado;
  r.guardada = ausente;
  assert.equal(r.elegir("local", entrada.guardada).motivo, "revisar");
  assert.deepEqual(r.elegir("local", releida).dato, valor({ pagos: [1] }));
  assert.deepEqual(r.elegir("guardada", releida).dato, valor({ pagos: [2] }));
});

const { CanonicalBudgetSchema: esquema } = require("../canonical-budget-schema.js");
const diciembre = "2026-12", enero = "2027-01";
const tope = (categoryId, amountCap, monthYear = diciembre) => esquema.create({ categoryId, amountCap, monthYear });
const plan = () => ({
  budgets: [tope("Coche", 100), tope("Seguros", 30), tope("Otros gastos", 20), tope("Coche", 90, enero)],
  budgetPartidaOverrides: { "fila-1": "Seguros" },
  budgetSurplusChoices: {},
});
function mover(p, destino) {
  const desde = esquema.findForCategoryMonth(p.budgets, "Coche", diciembre);
  const hasta = esquema.findForCategoryMonth(p.budgets, destino, diciembre);
  p.budgets = esquema.upsert(p.budgets, { ...desde, amountCap: 89.99 });
  p.budgets = esquema.upsert(p.budgets, { ...hasta, amountCap: hasta.amountCap + 10.01 });
}
const presupuesto = (b, l, g) => resolver(caso(valor(b), valor(l), valor(g), "presupuestos"));
const destino = (categoria, choice) => ({ [diciembre]: { [categoria]: { choice, amount: 10.01, appliedAt: "2026-12-29T00:00:00Z" } } });

test("un traspaso y otra vigencia se conservan en los dos órdenes al céntimo", () => {
  const b = plan(), l = structuredClone(b), g = structuredClone(b);
  mover(l, "Seguros");
  g.budgets[3].amountCap = 80;
  for (const [x, y] of [[l, g], [g, l]]) {
    const { budgets } = presupuesto(b, x, y).dato.valor;
    assert.deepEqual(budgets.map((v) => v.amountCap), [89.99, 40.01, 20, 80]);
    assert.equal(budgets.slice(0, 3).reduce((s, v) => s + Math.round(v.amountCap * 100), 0), 15000);
  }
});

test("dos traspasos de igual importe desde el mismo sobre no duplican el destino", () => {
  const b = plan(), l = structuredClone(b), g = structuredClone(b);
  mover(l, "Seguros");
  mover(g, "Otros gastos");
  for (const [x, y] of [[l, g], [g, l]]) {
    const r = presupuesto(b, x, y);
    assert.equal(r.estado, "conflicto");
    for (const [opcion, foto] of [["local", x], ["guardada", y]]) {
      assert.deepEqual(r.elegir(opcion, version(valor(y), "r2", "presupuestos")).dato.valor, foto);
    }
  }
});

test("la holgura compromete origen y enero siguiente, una reasignación compromete ambas categorías", () => {
  const b = plan(), l = structuredClone(b), g = structuredClone(b);
  l.budgetSurplusChoices = destino("Coche", "holgura");
  g.budgets[3].amountCap = 102;
  assert.equal(presupuesto(b, l, g).estado, "conflicto");
  g.budgets = b.budgets.slice(1);
  assert.equal(presupuesto(b, l, g).estado, "conflicto");
  g.budgets = b.budgets;
  g.budgetPartidaOverrides["fila-1"] = "Coche";
  assert.equal(presupuesto(b, l, g).estado, "conflicto");
  l.budgetSurplusChoices = destino("Seguros", "flexible");
  assert.equal(presupuesto(b, l, g).estado, "conflicto");
});

test("huchas independientes del mismo mes se unen y decisiones incompatibles se conservan", () => {
  const b = plan(), l = structuredClone(b), g = structuredClone(b);
  l.budgetSurplusChoices = destino("Seguros", "flexible");
  g.budgetSurplusChoices = destino("Coche", "ahorro-fijo");
  assert.deepEqual(presupuesto(b, l, g).dato.valor.budgetSurplusChoices[diciembre],
    { ...l.budgetSurplusChoices[diciembre], ...g.budgetSurplusChoices[diciembre] });
  g.budgetSurplusChoices = destino("Seguros", "holgura");
  assert.equal(presupuesto(b, l, g).estado, "conflicto");
  g.budgets.push(tope("Coche", 10));
  assert.equal(presupuesto(b, b, g).estado, "bloqueado");
});

test("dos upserts del mismo traspaso con ids y fechas distintas cuentan una vez", () => {
  const b = plan(), l = structuredClone(b), g = structuredClone(b);
  mover(l, "Seguros");
  mover(g, "Seguros");
  g.budgets[0].appliedAt = "2026-12-28T00:00:00Z";
  assert.deepEqual(presupuesto(b, l, g).dato.valor, g);
});

test("sin esquema, entrada nula e id coincidente en dos topes no se propone escritura", () => {
  assert.equal(resolver(null).estado, "bloqueado");
  const b = plan(), l = structuredClone(b), g = structuredClone(b);
  l.budgets.push(tope("A", 10));
  g.budgets.push({ ...l.budgets.at(-1), categoryId: "B" });
  assert.equal(presupuesto(b, l, g).estado, "conflicto");
  const contexto = {};
  const fuente = require("node:fs").readFileSync(require.resolve("../pestana-tres-versiones.js"), "utf8");
  require("node:vm").runInNewContext(fuente, contexto);
  const entrada = caso(valor(b), valor(l), valor(g), "presupuestos");
  contexto.json = JSON.stringify(entrada);
  const resultado = require("node:vm").runInNewContext("FinanceTresVersiones.resolver(JSON.parse(json))", contexto);
  assert.equal(resultado.estado, "bloqueado");
});
