// 2/1/2027 · Sin un plan que conste, la app no pone los 1.750 € de gasto variable; lo guardado de origen incierto se conserva (#1009).
// Datos FICTICIOS: el hogar de demostración, vaciado.
const { test, expect } = require("@playwright/test");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");

test.use({ serviceWorkers: "block" }); // si no, data.js lo sirve el service worker y no el hogar vacío

function hogarVacio() {
  const caja = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../data.js"), "utf8"), caja);
  const d = caja.window.FINANCE_DATA, cero = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, typeof v === "number" ? 0 : Array.isArray(v) ? [] : v]));
  return `window.FINANCE_DATA=${JSON.stringify({ ...d, transactions: [], assumptions: { ...cero(d.assumptions), extraDebts: [] }, sourcePlan: cero(d.sourcePlan), sourceBalances: cero(d.sourceBalances), derived: cero(d.derived), monthlyPlanning: { ...d.monthlyPlanning, sections: d.monthlyPlanning.sections.map((s) => ({ ...s, rows: [] })) } })}`;
}
const listo = (page) => page.waitForFunction(() => typeof gastoVariableAcreditado === "function" && canonicalDailyEngineRuns.active?.rows?.length);
async function abrir(page, { vacio = true } = {}) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
  if (vacio) await page.route("**/data.js*", (ruta) => ruta.fulfill({ contentType: "text/javascript", body: hogarVacio() }));
  await page.goto("/index.html#home");
  await listo(page);
}
const recargar = async (page) => { await page.reload(); await listo(page); };
const variable = (page, mes = "2027-01") => page.evaluate((key) => plannedValueForRow(variableOperationalPlanningRow(), { key }), mes);
const escribir = (page, planned, mes = "2027-01") => page.evaluate(([importe, key]) => { seriesOverrides[overrideKeyForRow(variableOperationalPlanningRow(), { key })] = { planned: importe }; saveSeriesOverrides(); render(); }, [planned, mes]);
const partida = (page, kind, sectionName, importe) => page.evaluate(([k, s, v]) => { customPlanningRows.push({ custom: true, id: `ficticia-${k}`, kind: k, label: "Ficticia", sectionName: s, monthKey: "2027-01", plannedValue: v }); saveCustomPlanningRows(); render(); }, [kind, sectionName, importe]);
// Lo que dejó una versión anterior: la marca y 1.750 € en cada mes.
const comoAntes = (page) => page.evaluate(() => {
  scenarioSettings.migrations = { ...scenarioSettings.migrations, [VARIABLE_OPERATIONAL_MIGRATION_KEY]: "2026-07-01T00:00:00.000Z" };
  forecastMonths().forEach((mes) => { seriesOverrides[overrideKeyForRow(variableOperationalPlanningRow(), mes)] = { planned: 1750, deleted: false }; });
  saveSeriesOverrides(); saveScenarioSettings();
});

test("hogar nuevo: ni vacío, ni con un ingreso, ni con una partida suelta aparece el gasto; lo que se escribe vale y sigue al recargar", { tag: "@safari" }, async ({ page }) => {
  await abrir(page);
  expect(await variable(page)).toBe(0);
  expect(await page.evaluate(() => Math.min(...lastSimulation.map((mes) => mes.netBeforeSaving)))).toBe(0);
  await partida(page, "income", "Ingresos", 2000);
  await recargar(page);
  expect(await variable(page)).toBe(0);
  await partida(page, "expense", "Gastos fijos", 90);
  await recargar(page);
  expect(await variable(page)).toBe(0);
  expect(await page.evaluate(() => Object.values(seriesOverrides).filter((a) => a.planned === 1750).length), "no se guarda ningún 1.750").toBe(0);
  for (const importe of [0, 1750, 600.25]) {
    await escribir(page, importe);
    await recargar(page);
    expect([await variable(page), await variable(page, "2027-02")]).toEqual([importe, 0]);
  }
  await page.evaluate(() => { scenarioSettings.savingsPlan = { variableSpendTarget: 900 }; saveScenarioSettings(); });
  await recargar(page);
  expect([await variable(page), await variable(page, "2027-02")]).toEqual([600.25, 900]);
});

test("hogar sin plan que ya tenía los 1.750 €: se conservan al recargar y se cambian mes a mes, sin que la app los reponga", { tag: "@safari" }, async ({ page }) => {
  await abrir(page);
  await comoAntes(page);
  const ajustes = () => page.evaluate(() => structuredClone(seriesOverrides));
  const antes = await ajustes();
  await recargar(page);
  expect(Object.keys(antes).length).toBeGreaterThan(12);
  expect(await ajustes(), "todo lo guardado sigue igual").toMatchObject(antes);
  expect(await variable(page)).toBe(1750);
  await partida(page, "income", "Ingresos", 2000);
  await escribir(page, 0);
  await escribir(page, 600, "2027-03");
  await recargar(page);
  expect([await variable(page), await variable(page, "2027-02"), await variable(page, "2027-03")]).toEqual([0, 1750, 600]);
});

test("hogar con plan: el cálculo de siempre, su 1.750 escrito a mano incluido", async ({ page }) => {
  await abrir(page, { vacio: false });
  expect(await variable(page)).toBe(1750);
  await escribir(page, 1750);
  await escribir(page, 600, "2027-02");
  await recargar(page);
  expect([await variable(page), await variable(page, "2027-02"), await variable(page, "2027-03")]).toEqual([1750, 600, 1750]);
});
