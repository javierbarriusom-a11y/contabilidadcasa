// N61 (4/12/2026): en la Previsión v2, el plan B (WP-38) y el mapa anual de pagos grandes (WP-49) viven en «Más herramientas de
// previsión» (details#prevV2Herramientas). Las pruebas que los usan lo abren como lo haría el hogar, pulsando su resumen; con el
// tema de siempre no hay desplegable y no hace nada.
async function abrirHerramientasPrevision(page) {
  await page.waitForFunction(() => document.getElementById("prevV2Herramientas") || document.documentElement.dataset.tema !== "v2", null, { timeout: 15000 });
  const pliegue = page.locator("#prevV2Herramientas");
  if (await pliegue.count() && !(await pliegue.evaluate((d) => d.open))) await pliegue.locator(":scope > summary").click();
}

module.exports = { abrirHerramientasPrevision };
