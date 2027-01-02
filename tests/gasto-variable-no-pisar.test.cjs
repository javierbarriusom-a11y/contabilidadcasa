"use strict";
// 24/12/2026 · Al arrancar, la app pone 1.750 € de gasto variable en los meses sin importe. No puede tocar los que el hogar puso a mano:
// uno que coincidía al céntimo con la base (p. ej. 0 €, cuando no hay movimientos variables) volvía a 1.750 € en cada recarga. Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const app = codigoApp();
const funcion = (nombre) => { const i = app.indexOf(`function ${nombre}(`); return app.slice(i, app.indexOf("\n}\n", i) + 3); };

function arrancar(ajustes, { base = 0, acreditado = true } = {}) {
  const meses = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09"].map((key) => ({ key }));
  const seriesOverrides = structuredClone(ajustes);
  let guardados = 0;
  const correr = new Function("seriesOverrides", "scenarioSettings", "forecastMonths", "basePlannedValueForRow", "guardar", "acreditado", `
    const VARIABLE_OPERATIONAL_MIGRATION_KEY = "m", VARIABLE_OPERATIONAL_MIGRATION_START = "2026-06", VARIABLE_OPERATIONAL_MIGRATION_VALUE = 1750;
    const ensureVariableOperationalSection = () => {}, gastoVariableAcreditado = () => acreditado, variableOperationalPlanningRow = () => ({}), overrideKeyForRow = (row, month) => month.key, seriesOverrideForRow = (row, month) => seriesOverrides[month.key] || null;
    const storageKey = (k) => k, storageSet = () => {}, saveSeriesOverrides = guardar, saveScenarioSettings = () => {};
    ${funcion("shouldApplyVariableOperationalMigration")}${funcion("applyVariableOperationalMigration")}
    applyVariableOperationalMigration();`);
  const una = () => correr(seriesOverrides, {}, () => meses, () => base, () => { guardados += 1; }, acreditado);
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

test("sin un plan que conste no se rellena ningún mes ni se guarda nada", () => {
  const { seriesOverrides: s, guardados } = arrancar({ "2026-06": { planned: 2100 } }, { acreditado: false });
  assert.deepEqual([s, guardados], [{ "2026-06": { planned: 2100 } }, 0]);
});
