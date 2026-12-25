const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// 24/12/2026 · Al abrir una pantalla por su enlace (un acceso guardado, un aviso), el principio se ve: no queda bajo la cabecera.
const RUTAS = ["plan", "cierre", "analisis", "ajustes", "patrimonio-resumen", "deuda-ruta", "registrar", "movements", "debt-liquidation-plan"];

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`abierta por enlace, cada pantalla empieza por el principio, a ${viewport.width} px`, { tag: viewport.width === 390 ? ["@safari"] : [] }, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    for (const ruta of RUTAS) {
      await page.goto("about:blank");
      await page.goto(`/index.html#${ruta}`);
      const pantalla = page.locator(`#${ruta}`);
      await expect(pantalla).toBeVisible();
      await page.waitForTimeout(1200); // el navegador vuelve a colocarse al terminar de cargar
      const { arriba, tapado } = await pantalla.evaluate((el) => {
        const { top, left, width } = el.getBoundingClientRect();
        const punto = document.elementFromPoint(left + width / 2, Math.max(1, top + 2));
        return { arriba: top, tapado: !el.contains(punto) };
      });
      expect(arriba, `#${ruta} empieza dentro de la pantalla`).toBeGreaterThan(0);
      expect(tapado, `nada tapa el principio de #${ruta}`).toBe(false);
    }
  });
}
