"use strict";
// Primera pieza de la importación preparada aparte (22/12/2026, #916): los resúmenes de movimientos se calculan igual sobre una copia que sobre la app, y
// prepararlos no toca nada de lo que se ve. Movimientos INVENTADOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const codigo = codigoApp();
const funcion = (nombre) => {
  const i = codigo.indexOf(`function ${nombre}(`);
  assert.ok(i >= 0, nombre);
  return codigo.slice(i, codigo.indexOf("\n}\n", i) + 3);
};
const NOMBRES = ["round2", "normalizedText", "isMasterBasicaTransaction", "isVariableOperationalTransaction", "variableOperationalSpendModel", "variableOperationalSpendFrom",
  "variableOperationalPlannedSeries", "ensureVariableOperationalSection", "buildRollupsFromTransactions", "baseWithMovementRollups", "refreshMovementRollups", "prepareMovementRollups"];

function app(base, settings) {
  const contexto = vm.createContext({ structuredClone });
  vm.runInContext(`let baseData = ${JSON.stringify(base)}; let scenarioSettings = ${JSON.stringify(settings)};
    let variableOperationalSpendCacheKey = "previa"; let variableOperationalSpendCache = { average: 1 };
    const VARIABLE_OPERATIONAL_SECTION = "Gasto variable ficticio", VARIABLE_OPERATIONAL_ROW_ID = "variable", VARIABLE_OPERATIONAL_ROW_LABEL = "Variable";
    ${NOMBRES.map(funcion).join("\n")}`, contexto);
  return (expresion) => { const v = vm.runInContext(`JSON.stringify(${expresion})`, contexto); return v === undefined ? undefined : JSON.parse(v); };
}
const FECHA = "2026-12-22T00:00:00.000Z";
const TODO = "{ baseData, scenarioSettings, variableOperationalSpendCacheKey, variableOperationalSpendCache }";

const movimiento = (i) => {
  const month = ["2025-10", "2025-12", "2026-01", "2026-02", "2026-03", "2026-07"][i % 6];
  return { date: `${month}-${String(1 + (i % 27)).padStart(2, "0")}`, month, movement: i % 11 ? `FICTICIO ${i % 5}` : "MASTER BASICA", details: "",
    amount: i % 4 ? -(i * 1.37) : i * 2.11, category: ["Alimentacion", "Efectivo", "Otros gastos", "Seguros", "Ingresos nomina"][i % 5] };
};
const meses = [{ key: "2026-01" }, { key: "2026-02" }];
const fila = (id) => ({ id, kind: "expense", label: id, planned: [1, 2] });
const seccion = (name, kind = "expense", rows = [fila(name)]) => ({ name, kind, rows });
const VARIABLE = "Gasto variable ficticio";
const PLANES = {
  "sin la sección": [seccion("Ingresos", "income"), seccion("Gastos fijos"), seccion("Otros")],
  "sección ya colocada": [seccion("Gastos fijos"), seccion(VARIABLE, "expense", [fila("variable")]), seccion("Otros")],
  "sección antes de los fijos": [seccion(VARIABLE, "expense", []), seccion("Otros"), seccion("Gastos fijos")],
  "sección al final": [seccion("Gastos fijos"), seccion("Otros"), seccion(VARIABLE)],
  "sin gastos fijos": [seccion("Ingresos", "income"), seccion("Otros")],
  "sin secciones": [],
};
const AJUSTES = { "media calculada": {}, "importe fijado": { savingsPlan: { variableSpendTarget: 1750 } }, "fijado a cero": { savingsPlan: { variableSpendTarget: 0 } } };

test("preparar da exactamente lo que daría la app y no cambia nada de ella", () => {
  for (const [plan, sections] of Object.entries(PLANES)) for (const [ajuste, settings] of Object.entries(AJUSTES)) for (const n of [0, 1, 60]) {
    const base = { metadata: { sourceWorkbook: "ficticio" }, derived: { otro: 7 }, transactions: Array.from({ length: n }, (_, i) => movimiento(i)), monthlyPlanning: { months: meses, sections } };
    const ver = app(base, settings);
    const antes = ver(TODO);
    const preparado = ver(`prepareMovementRollups(baseData, { settings: scenarioSettings, generatedAt: "${FECHA}" })`);
    assert.deepEqual(ver(TODO), antes, `preparar tocó la app: ${plan}, ${ajuste}, ${n}`);
    ver("refreshMovementRollups()");
    const enApp = ver("baseData");
    enApp.metadata.generatedAt = FECHA;
    assert.deepEqual(preparado, enApp, `${plan}, ${ajuste}, ${n}`);
  }
});

test("usa los ajustes y movimientos que recibe, no los de la app", () => {
  const base = { transactions: [], monthlyPlanning: { months: meses, sections: PLANES["sección ya colocada"] } };
  const ver = app(base, { savingsPlan: { variableSpendTarget: 999 } });
  const serie = (settings, movimientos) => ver(`prepareMovementRollups({ ...baseData, transactions: ${JSON.stringify(movimientos)} }, { settings: ${JSON.stringify(settings)}, generatedAt: "${FECHA}" })`)
    .monthlyPlanning.sections[1].rows[0].planned;
  assert.deepEqual(serie({ savingsPlan: { variableSpendTarget: 5 } }, []), [5, 5]);
  assert.deepEqual(serie({}, [{ date: "2026-01-05", month: "2026-01", movement: "FICTICIO", amount: -40, category: "Alimentacion" }]), [40, 40]);
});

test("sin plan mensual también prepara los resúmenes", () => {
  const ver = app({ transactions: [movimiento(2)] }, {});
  assert.equal(ver(`prepareMovementRollups(baseData, { settings: {}, generatedAt: "${FECHA}" })`).metadata.sourceWorkbookStatus, "Leído desde la app");
});
