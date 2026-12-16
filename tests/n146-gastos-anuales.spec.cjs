const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N146 (14/12/2026; D-N91 3, solo con ?v3=1) · «Debería llevarse apartado» en el resumen del mapa de pagos grandes (Plan › Previsión › Más herramientas).
// Datos FICTICIOS relativos a hoy: un seguro (410 €) a 3 meses y un IBI (900 €) a 5, los dos en el plan. Sin la bandera, ni rastro de la línea.
async function abrir(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  const card = page.locator("#mapaPagosCard");
  await expect(card).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => {
    const at = (offset, day = 5) => { const date = addMonths(new Date(), offset); return { key: monthKey(date), iso: `${monthKey(date)}-${String(day).padStart(2, "0")}` }; };
    const hogar = at(3);
    insurancePolicies().push({ id: "e2e-hogar", name: "Seguro del hogar", renewalDate: hogar.iso, premium: 410 });
    saveScenarioSettings();
    customPlanningRows.push(
      { id: "e2e-ibi", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "IBI", monthKey: at(5).key, plannedValue: 900 },
      { id: "e2e-hogar-plan", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro del hogar", monthKey: hogar.key, plannedValue: 410 },
    );
    renderMapaPagos(FinanceCanonicalLargePayments);
  });
  return card.locator("#mapaPagosCuerpo");
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`con ?v3=1 el mapa dice lo que debería llevarse apartado y no cambia nada, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    const body = await abrir(page, "/index.html?v3=1#plan");
    const linea = body.locator("[data-mapa-pagos-acumulado]");
    await expect(linea).toBeVisible();
    await expect(linea).toContainText("Debería llevarse apartado");
    await expect(linea).toContainText("no otra reserva");
    await expect(linea).toContainText("No se compara con la cuenta de ahorro");
    const esperado = await page.evaluate(() => {
      const hoy = isoLocalDate(new Date());
      const map = mapaPagosBuild(FinanceCanonicalLargePayments);
      return FinanceCanonicalLargePayments.accrued({ items: map.months.flatMap((m) => m.items), today: hoy }).total;
    });
    expect(esperado).toBeGreaterThan(500);
    const texto = await linea.locator("dd").first().textContent();
    expect(texto.replace(/\D/g, "")).toContain(String(Math.floor(esperado)).slice(0, 3));
    const antes = await page.evaluate(() => canonicalScenarioResults.base.forecast.fingerprint);
    await page.evaluate(() => renderMapaPagos(FinanceCanonicalLargePayments));
    expect(await page.evaluate(() => canonicalScenarioResults.base.forecast.fingerprint)).toBe(antes);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errores).toEqual([]);
  });
}

test("sin ?v3=1 no hay línea de lo apartado", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  const body = await abrir(page, "/index.html#plan");
  await expect(body.locator(".mpg-datos")).toContainText("Suman");
  await expect(body.locator("[data-mapa-pagos-acumulado]")).toHaveCount(0);
});
