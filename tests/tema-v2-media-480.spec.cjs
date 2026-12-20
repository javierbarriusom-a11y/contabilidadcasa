const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// 20/12/2026 (#888): el `@media (max-width: 480px)` de PV-6 en tema-v2.css estaba sin cerrar y arrastraba dentro las dianas de 44 px de
// «Llegará tarde». Se mide la cascada real (la hoja cargada en la app, tema por defecto) a ambos lados del corte: a 480 y 481 px las dianas
// de «Llegará tarde» miden 44 px, y el botón de la cola de PV-6 ocupa toda la fila solo a 480 px o menos (el comportamiento que PV-6 quería).
// Marcado sintético con las mismas clases; no siembra datos del hogar.
for (const ancho of [480, 481]) {
  test(`tema-v2.css a ${ancho} px: 44 px en «Llegará tarde» y la fila de PV-6 solo a ≤ 480 px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto("/index.html#home");
    await expect(page.locator("html")).toHaveAttribute("data-tema", "v2", { timeout: 20000 });
    const medidas = await page.evaluate(() => {
      const caja = document.createElement("div");
      caja.innerHTML = `
        <div class="cola-fechas-acciones"><button type="button" class="e19-btn" id="t480-cola">Confirmar</button></div>
        <div class="mov-v2-esperado-acciones"><div class="expected-fecha">
          <button type="button" class="e19-btn" id="t480-boton">Llegará tarde</button>
          <input class="expected-fecha-campo" id="t480-campo" type="date">
        </div></div>`;
      document.body.appendChild(caja);
      const css = (id) => getComputedStyle(document.getElementById(id));
      const r = { boton: css("t480-boton").minHeight, campo: css("t480-campo").minHeight, cola: css("t480-cola").flexBasis };
      caja.remove();
      return r;
    });
    expect(medidas.boton).toBe("44px");
    expect(medidas.campo).toBe("44px");
    if (ancho <= 480) expect(medidas.cola).toBe("100%");
    else expect(medidas.cola).not.toBe("100%");
  });
}
