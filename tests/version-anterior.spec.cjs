const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// 25/12/2026 · Las doce pantallas antiguas dicen que lo son y llevan a la actual; ninguna pierde nada. Lo que avisa de Cierre abre el Cierre actual.
const DESTINOS = {
  "savings-agent": "plan", "executive-advisor": "deuda-ruta", "virtual-advisor": null, "debt-control": "deuda-comparar", "debt-roadmap": "deuda-ruta",
  simulator: "escenario-simular", "new-life-simulation": "escenario-simular", "new-life-definitive": "escenario-simular", "visual-detail": "cuadro-mandos",
  cashflow: "analisis", reconciliation: "cierre", "data-audit": "cierre",
};

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`cada pantalla antigua lo dice arriba, una vez, y su botón abre la actual, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    await page.goto("/index.html#home");
    for (const [id, destino] of Object.entries(DESTINOS)) {
      await page.evaluate((ruta) => { location.hash = ruta; }, id);
      const franja = page.locator(`#${id} > .version-anterior`);
      await expect(franja, id).toBeVisible();
      await page.evaluate((ruta) => setActiveView(ruta), id); // volver a entrar no la repite
      await expect(franja, id).toHaveCount(1);
      await expect(franja).toContainText("Versión anterior. Sigue funcionando");
      expect(await franja.evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth), id).toBe(true);
      const boton = franja.getByRole("link");
      if (!destino) { await expect(boton, id).toHaveCount(0); continue; }
      expect(Math.round((await boton.boundingBox()).height * 100) / 100, id).toBeGreaterThanOrEqual(44);
      await boton.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator(`#${destino}`), `${id} abre ${destino}`).toBeVisible();
      await expect(page.locator(`#${destino} > .version-anterior`)).toHaveCount(0);
    }
  });
}

test("la franja dice qué se sigue haciendo en la pantalla antigua, y está", async ({ page }) => {
  await page.goto("/index.html#savings-agent");
  await expect(page.locator("#savings-agent > .version-anterior")).toContainText("Las huchas y sus aportaciones se gestionan aquí.");
  await expect(page.locator("#p2-goals [data-goal-form]")).toBeAttached();
  await page.evaluate(() => { location.hash = "simulator"; });
  await expect(page.locator("#simulator > .version-anterior")).toContainText("Los meses de colchón");
  await expect(page.locator("#emergencyBufferMonths")).toBeVisible();
  await page.evaluate(() => { location.hash = "debt-roadmap"; });
  await expect(page.locator("#debt-roadmap > .version-anterior")).toContainText("las ofertas que usa el Asesor");
  await page.evaluate(() => { location.hash = "debt-control"; });
  await expect(page.locator("#debt-control > .version-anterior")).toContainText("Los documentos de acuerdos siguen guardados aquí.");
  await expect(page.locator("#debt-control")).toContainText("Documentos de acuerdos");
  await page.evaluate(() => { location.hash = "new-life-simulation"; });
  await expect(page.locator("#new-life-simulation > .version-anterior")).toContainText("una caída de ingresos");
  await expect(page.locator("#new-life-simulation")).toContainText("Declarar caída de ingreso");
  await page.evaluate(() => { location.hash = "data-audit"; });
  await expect(page.locator("#data-audit > .version-anterior")).toContainText("El inventario se descarga aquí.");
  await expect(page.locator("#downloadCanonicalInventory")).toBeVisible();
});

for (const [nombre, query] of [["claro", ""], ["oscuro", ""], ["clásico", "?tema=clasico"], ["Tabler", "?tema=tabler"]]) {
  test(`la franja se lee bien: ${nombre}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    if (nombre === "oscuro") await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(`/index.html${query}#reconciliation`);
    if (nombre === "oscuro") await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await expect(page.locator("#reconciliation > .version-anterior")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include("#reconciliation > .version-anterior").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.failureSummary).join(" ")}`)).toEqual([]);
  });
}

test("«Ir a Cierre», en el estado de los datos, abre el Cierre actual", async ({ page }) => {
  await page.goto("/index.html#registrar");
  const enlace = page.locator('[data-dat-ficha="close"] a');
  await expect(enlace).toHaveAttribute("href", "#cierre");
  await enlace.evaluate((el) => el.click()); // la ficha puede estar plegada
  await expect(page.locator("#cierre")).toBeVisible();
  await expect(page.locator("#reconciliation")).toBeHidden();
});

for (const tema of ["", "?tema=clasico"]) {
  test(`«Actualizar mis datos» lleva al Cierre actual desde la tarjeta y desde «Continuar» si hay diferencias${tema ? ", en clásico" : ""}`, async ({ page }) => {
    await page.goto(`/index.html${tema}#update-hub`);
    await page.waitForFunction(() => typeof renderUpdateHub === "function" && baseData?.monthlyPlanning?.months?.length);
    const tarjeta = page.locator("#update-hub .e19-route-card--verify");
    await expect(tarjeta).toHaveAttribute("data-home-nav", "cierre");
    await tarjeta.evaluate((el) => el.click()); // en el tema nuevo, esta pantalla se abre dentro de Registrar
    await expect(page.locator("#cierre")).toBeVisible();
    await expect(page.locator("#reconciliation")).toBeHidden();
    // Movimiento inventado: el banco dice una cosa y los reales otra, así que el siguiente paso son las diferencias.
    await page.evaluate(() => {
      const dia = isoLocalDate(new Date());
      baseData.transactions = mergeTransactions(baseData.transactions || [], [{ date: dia, month: dia.slice(0, 7), movement: "COMPRA FICTICIA", details: "", amount: -12, balance: null, account: "CaixaBank", source: "Extracto" }]);
      renderUpdateHub();
    });
    await expect(page.locator("#updateNextStep h3")).toHaveText("Siguiente paso recomendado: revisar diferencias");
    await expect(page.locator("#updateNextStep button")).toHaveAttribute("data-home-nav", "cierre");
  });
}
