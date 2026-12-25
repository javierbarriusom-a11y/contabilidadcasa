const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// D3 (propietario, 19/12/2026): en el piloto marino, las cinco cifras van en un resumen plegable. Mismas cifras, mismo sitio; fuera del piloto, nada cambia.
const ruta = (variante, hash) => `/index.html?tema=tabler&variante=${variante}#${hash}`;
const cifras = (page) => page.locator("#topbarStatusStrip .topbar-status-figure").allTextContents();
const lista = (page) => expect(page.locator("#topbarStatusStrip .topbar-status-figure")).toHaveCount(5, { timeout: 20000 });

for (const width of [390, 1440]) {
  test(`cerrado, abre con el teclado las mismas cinco cifras y sigue abierto en otra pantalla, a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto(ruta("0", "ajustes"));
    await lista(page);
    await expect(page.locator("#topbarStatusStrip details")).toHaveCount(0); // sin el piloto, la tira de siempre
    const alto = (await page.locator("#topbarStatusStrip").boundingBox()).height;
    const antes = await cifras(page);

    await page.goto(ruta("marino", "ajustes"));
    await lista(page);
    const titulo = page.locator("#topbarStatusStrip summary");
    const primera = page.locator("#topbarStatusStrip .topbar-status-figure").first();
    await expect(titulo).toHaveText(/Resumen\s+Liquidez, reserva, deuda y colchón/);
    await expect(primera).toBeHidden();
    const caja = await titulo.boundingBox();
    expect(caja.height).toBeGreaterThanOrEqual(44);
    expect((await page.locator("#topbarStatusStrip").boundingBox()).height).toBeLessThan(alto);
    await titulo.focus();
    await page.keyboard.press("Enter");
    await expect(primera).toBeVisible();
    expect(await cifras(page)).toEqual(antes);
    // Las cinco a la vista, sin deslizar ni desbordar.
    const fuera = await page.locator("#topbarStatusStrip .topbar-status-figure").evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1; }).length);
    expect(fuera).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).include("#topbarStatusStrip").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join()}`)).toEqual([]);

    // Al repintarse (llega la nube, un cálculo) no se cierra ni se pierde el foco.
    await page.evaluate(() => renderTopbarStatusStrip("ajustes"));
    await expect(primera).toBeVisible();
    await expect(titulo).toBeFocused();
    await page.evaluate(() => { location.hash = "#analisis"; });
    await expect(page.locator("#analisis #topbarStatusStrip")).toBeVisible();
    await expect(primera).toBeVisible();
    await titulo.click();
    await expect(primera).toBeHidden();
    await page.evaluate(() => renderTopbarStatusStrip("analisis"));
    await expect(primera).toBeHidden();
  });
}

test("un plan propuesto sin confirmar se ve con el resumen cerrado", async ({ page }) => {
  await page.goto(ruta("marino", "ajustes"));
  await lista(page);
  await page.evaluate(() => { globalThis.loadEscenarioMotorSaved = () => [{ estado: "propuesto" }]; renderTopbarStatusStrip("ajustes"); });
  await expect(page.locator("#topbarStatusStrip details")).not.toHaveAttribute("open", "");
  await expect(page.locator("#topbarStatusStrip summary .topbar-status-badge")).toBeVisible();
  await lista(page);
});

test("donde las cinco cifras no salían, el resumen tampoco: Hoy y Plan", async ({ page }) => {
  await page.goto(ruta("marino", "ajustes"));
  await lista(page);
  for (const pantalla of ["plan", "home"]) {
    await page.evaluate((p) => { location.hash = `#${p}`; }, pantalla);
    await expect(page.locator(`#${pantalla}`)).toBeVisible();
    await expect(page.locator("#topbarStatusStrip")).toBeHidden();
  }
});
