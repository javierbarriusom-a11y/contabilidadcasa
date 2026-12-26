const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N164 (16/12/2026; solo con ?v3=1) · «Por revisar» en Plan › Previsión: lo que la previsión no sabe del todo, 5 filas como máximo. Datos FICTICIOS.
async function abrir(page, url, sembrar, dia = 17) {
  // El 17 el seguro ocupa el quinto puesto. El 18 entran dos ingresos atrasados
  // de la demo y lo desplazan fuera de las cinco filas que se muestran.
  await page.clock.setFixedTime(new Date(2026, 11, dia, 12));
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  if (sembrar) {
    await page.evaluate(() => {
      const date = addMonths(new Date(), 1);
      customPlanningRows.push({ id: "e2e-seguro-coche", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro del coche", monthKey: monthKey(date), plannedValue: 9000 }); // importe alto a propósito: «Por revisar» enseña las 5 que más pesan y, pasado el día 15, los ingresos de la demo ya «no constan» y ocupan sitio
      refreshAllSectionsAfterDataChange();
    });
  }
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`con ?v3=1 «Por revisar» enseña la duda con su verbo y no cambia nada, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await abrir(page, "/index.html?v3=1#plan", true);
    const caja = page.locator("[data-prevision-revisar]");
    await expect(caja).toBeVisible({ timeout: 15000 });
    expect(await caja.locator("li").count()).toBeLessThanOrEqual(5);
    const fila = caja.locator("li", { hasText: "Seguro del coche" });
    await expect(fila).toHaveAttribute("data-revisar-tipo", "estimado");
    await expect(fila).toContainText("por estimación");
    await expect(fila.locator("button")).toContainText("Decir el día");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar").toBe(true);
    expect(errores).toEqual([]);
  });
}

test("con ?v3=1 los dos ingresos atrasados desplazan el seguro fuera de las cinco primeras filas", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page, "/index.html?v3=1#plan", true, 18);
  const caja = page.locator("[data-prevision-revisar]");
  await expect(caja.locator("li")).toHaveCount(5);
  await expect(caja.locator('[data-revisar-tipo="retrasada"]')).toHaveCount(2);
  await expect(caja.locator("li", { hasText: "Seguro del coche" })).toHaveCount(0);
});

test("sin ?v3=1 no hay «Por revisar»", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page, "/index.html#plan", true);
  await expect(page.locator("[data-prevision-revisar], [data-prevision-revisar-vacio]")).toHaveCount(0);
});
