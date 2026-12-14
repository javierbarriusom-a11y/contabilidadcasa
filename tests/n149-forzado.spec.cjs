// N149: con colores forzados, lo seleccionado se ve por la forma (borde grueso), no solo por el relleno.
const { test, expect } = require("./helpers/navegador-resiliente.cjs");
test.use({ viewport: { width: 390, height: 844 } });
for (const ruta of ["home", "plan", "movements", "ajustes"]) {
  test(`colores forzados · ${ruta}: pestañas/botones seleccionados con borde grueso`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto(`/index.html#${ruta}`);
    await page.waitForTimeout(800);
    const sel = page.locator('[aria-selected="true"]:visible, .mov-v2-chip.is-active:visible, .registrar-mes-filter.is-active:visible, .e19-registrar-tab.is-active:visible');
    const n = await sel.count(); expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches), "forced-colors no activo").toBe(true);
    for (let i = 0; i < n; i++) {
      const w = await sel.nth(i).evaluate((e) => parseFloat(getComputedStyle(e).borderTopWidth));
      expect(w, `seleccionado nº ${i} sin borde grueso: ${await sel.nth(i).evaluate((e) => e.outerHTML.slice(0, 160))}`).toBeGreaterThanOrEqual(3);
    }
  });
}
