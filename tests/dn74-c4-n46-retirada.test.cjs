// D-N74 (4/12/2026): C4, N46 retirada («Plan deuda óptimo» enseñaba cifras de ejemplo escritas en el código), y el arreglo de la etiqueta
// del eje que se pisaba con «hoy» en el gráfico de la Previsión (captura del hogar del mismo día). La e2e «N46 · Plan deuda óptimo
// retirado» recorre la pantalla.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const ChartKit = require("../chart-kit.js");

test("N46: retirada sin borrar código; la pantalla dice dónde está lo de ahora y se vuelve atrás con una constante", () => {
  const vista = read("views/debt-liquidation-plan.js");
  assert.match(vista, /const DEBT_LIQUIDATION_RETIRADA = true;/);
  const render = vista.slice(vista.indexOf("function renderDebtLiquidationPlan()"));
  assert.match(render, /^function renderDebtLiquidationPlan\(\) \{\n  const section = qs\("debt-liquidation-plan"\);\n  if \(DEBT_LIQUIDATION_RETIRADA && section\) \{\n    debtLiquidationRetiradaPintar\(section\);\n    return;\n  \}/);
  assert.match(vista, /cifras de ejemplo, no las vuestras/);
  assert.match(vista, /<a href="#deuda-ruta">Deuda › Plan<\/a>/);
  assert.match(vista, /function buildLiquidationScenario\(/, "el cálculo sigue en su sitio: no se borra nada");
  assert.doesNotMatch(vista.slice(vista.indexOf("function debtLiquidationRetiradaPintar"), vista.indexOf("function renderDebtLiquidationPlan")), /<h[1-6]/, "XGO-01: sin titulares");
  assert.match(read("app.js"), /views\/debt-liquidation-plan\.js\?v=20261204n46/, "versión nueva: ningún navegador se queda con el plan viejo en caché");
});

test("gráfico de la Previsión: con hoy a la izquierda, la marca del eje que cae en la esquina de abajo no se pinta (se pisaba con «hoy»)", () => {
  const puntos = Array.from({ length: 90 }, (_, i) => ({ plan: i < 4 ? 3000 : i < 17 ? 1020 : i < 25 ? 2900 : 6000 }));
  const conHoyIzquierda = ChartKit.forecastPlotHtml({ points: puntos, ariaLabel: "x", threshold: { value: 1500 }, todayIndex: 0 });
  assert.ok(conHoyIzquierda.ticks.length >= 2, "siguen quedando marcas para leer la escala");
  assert.ok(conHoyIzquierda.ticks.every((tick) => tick.y <= 90), JSON.stringify(conHoyIzquierda.ticks));
  // Con hoy en medio no hay choque: las marcas son las de siempre.
  const conHoyEnMedio = ChartKit.forecastPlotHtml({ points: puntos, ariaLabel: "x", threshold: { value: 1500 }, todayIndex: 50 });
  assert.deepEqual(conHoyEnMedio.ticks.map((tick) => tick.value), [1000, 4000, 6000]);
});
