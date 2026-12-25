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

for (const width of [390, 1440]) {
  test(`en Control y Movimientos el resumen abierto ocupa todo el ancho de su franja, a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto(ruta("marino", "ajustes"));
    await lista(page);
    await page.locator("#topbarStatusStrip summary").click();
    for (const id of ["control-cuentas", "movements"]) {
      await page.evaluate((hash) => { location.hash = hash; }, id);
      await expect(page.locator(`#${id}`)).toBeVisible();
      await expect(page.locator("#topbarStatusStrip .topbar-status-figure").first()).toBeVisible();
      const medida = await page.locator("#topbarStatusStrip").evaluate((tira) => {
        const { paddingLeft, paddingRight } = getComputedStyle(tira);
        return { libre: tira.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - tira.firstElementChild.getBoundingClientRect().width, desborda: document.documentElement.scrollWidth - innerWidth, alto: tira.offsetHeight };
      });
      expect(Math.abs(medida.libre), id).toBeLessThanOrEqual(1);
      expect(medida.desborda, id).toBeLessThanOrEqual(0);
      if (width === 1440) expect(medida.alto, id).toBeLessThan(170);
    }
  });
}

test("un repintado justo después de tocar no deshace la apertura", async ({ page }) => {
  await page.goto(ruta("marino", "ajustes"));
  await lista(page);
  const titulo = page.locator("#topbarStatusStrip summary");
  await titulo.evaluate((el) => { el.click(); renderTopbarStatusStrip("ajustes"); });
  await expect(page.locator("#topbarStatusStrip details")).toHaveAttribute("open", "");
  await expect(page.locator("#topbarStatusStrip details")).toHaveCount(1);
  await lista(page);
});

test("al imprimir la página, las cifras salen aunque el resumen esté cerrado", async ({ page }) => {
  await page.goto(ruta("marino", "ajustes"));
  await lista(page);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#topbarStatusStrip .topbar-status-figure").first()).toBeVisible();
});
