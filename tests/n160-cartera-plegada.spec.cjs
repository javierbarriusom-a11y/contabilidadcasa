const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// N160 (14/12/2026; «plegar Cartera ahora») · Inversión › Cartera: lo que se mira (gráfico, lista de posiciones, libro) a la vista; los
// formularios y el análisis, en dos desplegables cerrados que se abren al tocarlos o cuando la app enfoca algo de dentro. Datos de la demo.
for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`la cartera enseña lo que se mira y pliega los formularios y el análisis, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(120000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize(viewport);
    await page.goto("/index.html#inversion-cartera");
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
    await page.reload();
    const registro = page.locator("#carteraPliegue-registro");
    const analisis = page.locator("#carteraPliegue-analisis");
    await expect(page.locator("#iv1ChartCard")).toBeVisible({ timeout: 15000 });
    await expect(page.locator("#opsCard")).toBeVisible();
    await expect(registro).toBeVisible();
    await expect(registro).not.toHaveAttribute("open", "");
    await expect(page.locator("#iv1PositionAdd")).toBeHidden();
    await expect(page.locator("#iv1ChartDemoNote")).toContainText("justo debajo");

    // Se abre al tocar el resumen…
    await registro.locator("summary").first().click();
    await expect(page.locator("#iv1PositionAdd")).toBeVisible();
    await registro.locator("summary").first().click();
    await expect(page.locator("#iv1PositionAdd")).toBeHidden();
    // …y cuando la app enfoca algo de dentro.
    await page.evaluate(() => document.getElementById("iv1ContributionAdd").focus());
    await expect(registro).toHaveAttribute("open", "");
    await expect(analisis).not.toHaveAttribute("open", "");
    await page.evaluate(() => document.getElementById("inv7LiquidityLadder")?.scrollIntoView());
    await expect(analisis).toHaveAttribute("open", "");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar").toBe(true);
    expect(errores).toEqual([]);
  });
}
