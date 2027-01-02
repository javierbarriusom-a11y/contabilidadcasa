"use strict";
// 24/12/2026 · Al arrancar, la app pone 1.750 € de gasto variable en los meses sin importe. No puede tocar los que el hogar puso a mano:
// uno que coincidía al céntimo con la base (p. ej. 0 €, cuando no hay movimientos variables) volvía a 1.750 € en cada recarga. Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const app = codigoApp();
const funcion = (nombre) => { const i = app.indexOf(`function ${nombre}(`); return app.slice(i, app.indexOf("\n}\n", i) + 3); };

function arrancar(ajustes, { base = 0 } = {}) {
  const meses = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09"].map((key) => ({ key }));
  const seriesOverrides = structuredClone(ajustes);
  let guardados = 0;
  const correr = new Function("seriesOverrides", "scenarioSettings", "forecastMonths", "basePlannedValueForRow", "guardar", `
    const VARIABLE_OPERATIONAL_MIGRATION_KEY = "m", VARIABLE_OPERATIONAL_MIGRATION_START = "2026-06", VARIABLE_OPERATIONAL_MIGRATION_VALUE = 1750;
    const ensureVariableOperationalSection = () => {}, hogarSinPlan = () => false, variableOperationalPlanningRow = () => ({}), overrideKeyForRow = (row, month) => month.key, seriesOverrideForRow = (row, month) => seriesOverrides[month.key] || null;
    const storageKey = (k) => k, storageSet = () => {}, saveSeriesOverrides = guardar, saveScenarioSettings = () => {};
    ${funcion("shouldApplyVariableOperationalMigration")}${funcion("applyVariableOperationalMigration")}
    applyVariableOperationalMigration();`);
  const una = () => correr(seriesOverrides, {}, () => meses, () => base, () => { guardados += 1; });
  una(); una();
  return { seriesOverrides, guardados };
}

test("rellena solo los meses sin importe; lo puesto a mano y lo borrado se quedan, también si coincide con la base", () => {
  const { seriesOverrides: s, guardados } = arrancar({ "2026-06": { planned: 0 }, "2026-07": { planned: 2100 }, "2026-08": { deleted: true } });
  assert.deepEqual(s, { "2026-06": { planned: 0 }, "2026-07": { planned: 2100 }, "2026-08": { deleted: true }, "2026-09": { planned: 1750, deleted: false } });
  assert.equal(guardados, 1, "la segunda recarga no vuelve a escribir");
});

test("un ajuste sin importe (solo una nota o la fecha) recibe el importe y conserva lo demás", () => {
  assert.deepEqual(arrancar({ "2026-06": { nota: "x", planned: "" } }).seriesOverrides["2026-06"], { nota: "x", planned: 1750, deleted: false });
});

// 2/1/2027 · Sin plan no hay gasto variable de oficio (decisión del propietario).
function hogar({ filas = [], propias = [], reales = {}, ajustes = {}, migrado = true, objetivo } = {}) {
  const GASTO = { id: "variable", kind: "expense", planned: [0, 0] };
  return new Function("d", `
    const VARIABLE_OPERATIONAL_MIGRATION_KEY = "m", VARIABLE_OPERATIONAL_MIGRATION_VALUE = 1750, VARIABLE_OPERATIONAL_FORMULA_TARGET = 1750;
    const meses = [{ key: "2026-12" }, { key: "2027-01" }], seriesOverrides = d.ajustes, customPlanningRows = d.propias;
    const baseData = { monthlyPlanning: { months: meses, sections: [{ name: "Gastos fijos", kind: "expense", rows: d.filas }, { name: "Gastos variables", kind: "expense", rows: [d.GASTO] }] } };
    const scenarioSettings = { migrations: d.migrado ? { m: "x" } : {}, savingsPlan: d.objetivo === undefined ? {} : { variableSpendTarget: d.objetivo } };
    const round2 = (n) => n, normalizedText = (t) => t.toLowerCase(), personalAllowanceTotal = () => 0, isVariableFormulaFinancingExcluded = () => false, isVariableOperationalRow = (row) => row.id === "variable";
    const overrideKeyForRow = (row, month) => row.id + "|" + month.key, isPlanningRowSeriesDeleted = (row) => Boolean(row.borrada), isPlanningRowDeleted = (row, month) => Boolean(row.borrada || seriesOverrideForRow(row, month)?.deleted);
    const plannedValueForRowRaw = (row, month) => Number(seriesOverrideForRow(row, month)?.planned ?? row.planned[meses.findIndex((m) => m.key === month.key)] ?? 0);
    const actualsForKind = () => d.reales, actualKeyForRow = (row, month) => row.id + "|" + month.key;
    ${["seriesOverrideForRow", "plannedValueForRow", "variableOperationalFormulaValue", "hogarSinPlan", "sinGastoVariableDeOficio"].map(funcion).join("")}
    return [hogarSinPlan(), ...meses.map((m) => plannedValueForRow(d.GASTO, m))];`)({ filas, propias, reales, ajustes, migrado, objetivo, GASTO });
}
const guardado = () => ({ "variable|2026-12": { planned: 1750, deleted: false }, "variable|2027-01": { planned: 1750, deleted: false } });
const luz = { id: "luz", kind: "expense", planned: [0, 60] }, suelta = { id: "s", kind: "expense", monthKey: "2026-12", sectionName: "Gastos fijos", plannedValue: 90 };

test("sin plan no cuentan los 1.750 €, ni los calculados ni los que otra versión dejó guardados; lo guardado no se toca", () => {
  const ajustes = guardado();
  assert.deepEqual(hogar({ ajustes }), [true, 0, 0]);
  assert.deepEqual(ajustes, guardado());
  assert.deepEqual(hogar(), [true, 0, 0]);
  assert.deepEqual(hogar({ filas: [{ ...luz, borrada: true }], ajustes: guardado() }), [true, 0, 0], "una partida borrada no es un plan");
  assert.deepEqual(hogar({ propias: [suelta], reales: { "s|2026-12": 90 } }), [true, 0, 0], "registrar un gasto no es tener un plan");
});

test("lo que escribe el hogar vale, y con una partida prevista el gasto variable no cambia", () => {
  assert.deepEqual(hogar({ ajustes: { ...guardado(), "variable|2027-01": { planned: 600 } } }), [true, 0, 600]);
  assert.deepEqual(hogar({ ajustes: guardado(), migrado: false }), [true, 1750, 1750], "1.750 € escritos a mano en un hogar nuevo");
  assert.deepEqual(hogar({ filas: [luz], ajustes: guardado() }), [false, 1750, 1750]);
  assert.deepEqual(hogar({ filas: [luz] }), [false, 1750, 1750]);
  assert.deepEqual(hogar({ propias: [suelta] }), [false, 1750, 1750]);
  assert.deepEqual(hogar({ ajustes: guardado(), objetivo: 900 }), [false, 1750, 1750], "con objetivo de gasto variable escrito");
});
