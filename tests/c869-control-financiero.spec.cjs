const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// #869 (19/12/2026): «Control financiero» como destino propio, desde la entrada limpia SIN parámetros (sin V3, Agenda ni Tabler), sobre el
// panel de #866. Datos de la demo (ficticios). Comprueba el acceso a un toque, el foco y el título, el selector de mes al ir a editar y
// volver, la recarga, Atrás, las cifras ocultas, la barra del móvil sin cortes y que el botón lleva a la Agenda, siempre a la vista desde el 25/12/2026.
for (const width of [390, 1280]) {
  test(`Control financiero desde la entrada limpia a ${width} px`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/index.html#home");
    const movil = width < 861;
    const destino = page.locator(movil ? '#barraDestinosV2 a[data-destino="control"]' : '#navDestinosV2 [data-destino="control"] > a');
    await expect(destino).toBeVisible({ timeout: 20000 });
    if (movil) {
      await expect(destino).toHaveAttribute("aria-label", "Control financiero");
      await expect(destino).toHaveText("Control");
      // Seis destinos sin cortar ningún nombre ni desbordar la pantalla.
      const cortes = await page.locator("#barraDestinosV2 a span").evaluateAll((spans) => spans.filter((s) => s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().height > 20).map((s) => s.textContent));
      expect(cortes).toEqual([]);
      await expect(page.locator("#barraDestinosV2 li")).toHaveCount(6);
    } else {
      await expect(destino).toContainText("Control financiero");
    }
    await expect(page.locator("#abrirControl")).toBeVisible(); // Hoy conserva su acceso
    await destino.click();
    await expect(page).toHaveURL(/#control-cuentas$/);
    await expect(destino).toHaveAttribute("aria-current", "page");
    await expect(page.locator(movil ? '#barraDestinosV2 a[data-destino="hoy"]' : '#navDestinosV2 [data-destino="hoy"] > a')).not.toHaveAttribute("aria-current", /.+/);
    const panel = page.locator(".control-cuentas");
    await expect(panel).toContainText("Seguimiento mensual");
    await expect(panel.locator(".agenda-saldos dt").first()).toBeVisible();
    await expect(panel.locator("[data-control-agenda]")).toHaveText("Revisar fechas en Agenda");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // Cambiar de mes, ir a editar y volver: el mes se conserva.
    await panel.locator("select").selectOption({ index: 1 });
    const mes = await panel.locator("select").inputValue();
    await panel.locator("[data-control-editar]").click();
    await expect(page.locator("#planMesMonth")).toHaveValue(mes);
    await page.goBack();
    await expect(page).toHaveURL(/#control-cuentas$/);
    await expect(panel.locator("select")).toHaveValue(mes);

    // El botón lleva a la Agenda, en Plan › Previsión, con el foco en su título.
    await panel.locator("[data-control-agenda]").click();
    await expect(page).toHaveURL(/#plan$/);
    await expect(page.locator("#prevV2AgendaTitulo")).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/#control-cuentas$/);

    // Recarga: sigue en Control, con su título.
    await page.reload();
    await expect(panel).toContainText("Seguimiento mensual");
    await expect(page).toHaveTitle(/Control financiero/);

    // Cifras ocultas: los saldos del panel se tapan.
    await page.locator("#ocultarCifrasToggle").click();
    await expect(panel.locator(".agenda-saldos dd").first()).toContainText("•••");
    await page.locator("#ocultarCifrasToggle").click();
    expect(errores).toEqual([]);
  });
}

test("con el enlace combinado, el botón sigue llevando a la Agenda", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/index.html?tema=tabler&v3=1&agenda=1#control-cuentas");
  await expect(page.locator(".control-cuentas [data-control-agenda]")).toHaveText("Revisar fechas en Agenda");
  await expect(page.locator('#navDestinosV2 [data-destino="control"] > a')).toHaveAttribute("aria-current", "page");
});

test("con el clásico guardado, la ruta directa sigue funcionando", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/index.html?tema=clasico#control-cuentas");
  await expect(page.locator(".control-cuentas")).toContainText("Seguimiento mensual");
  await expect(page.locator("[data-control-agenda]")).toHaveText("Ver la previsión"); // en el clásico no hay Agenda
});
