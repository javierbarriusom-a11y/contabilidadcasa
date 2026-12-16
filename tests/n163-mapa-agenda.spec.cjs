const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N163 (15/12/2026; solo con ?v3=1) · en el mapa anual de pagos, cada pago dice qué fecha e importe le da la previsión de caja y avisa si no coinciden.
// Datos FICTICIOS relativos a hoy: un seguro con renovación el día 5 (la previsión lo pone el 8, día estimado), un IBI y un colegio en el plan.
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
      { id: "e2e-cole", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Colegio", monthKey: at(2).key, plannedValue: 1200 },
    );
    refreshAllSectionsAfterDataChange();
    renderMapaPagos(FinanceCanonicalLargePayments);
  });
  return card.locator("#mapaPagosCuerpo");
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`con ?v3=1 el mapa avisa de la fecha distinta y no cambia nada, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    const body = await abrir(page, "/index.html?v3=1#plan");
    const antes = await page.evaluate(() => JSON.stringify({ o: seriesOverrides, m: mapaPagosBuild(FinanceCanonicalLargePayments).summary }));
    const seguro = body.locator("li.mpg-item", { hasText: "Seguro del hogar" }).locator("[data-mapa-agenda]");
    await expect(seguro).toHaveAttribute("data-mapa-agenda", "distinto");
    await expect(seguro).toContainText("Fecha distinta");
    await expect(seguro).toContainText("aquí figura el día 5");
    await expect(seguro).toContainText("(día estimado)");
    await expect(seguro).toContainText("No se ha cambiado nada");
    const ibi = body.locator("li.mpg-item", { hasText: "IBI" }).locator("[data-mapa-agenda]");
    await expect(ibi).toHaveAttribute("data-mapa-agenda", "igual");
    await expect(ibi).toContainText("En la previsión de caja cae el");
    expect(await page.evaluate(() => JSON.stringify({ o: seriesOverrides, m: mapaPagosBuild(FinanceCanonicalLargePayments).summary })), "solo lectura: ninguna cifra cambia").toBe(antes);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar en horizontal").toBe(true);
    expect(errores).toEqual([]);
  });
}

test("sin ?v3=1 el mapa es el de siempre: ninguna línea de la previsión de caja", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  const body = await abrir(page, "/index.html#plan");
  await expect(body.locator("li.mpg-item").first()).toBeAttached();
  await expect(body.locator("[data-mapa-agenda]")).toHaveCount(0);
});
