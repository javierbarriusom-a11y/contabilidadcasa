const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");

// 25/12/2026 · Si un cambio no cabe en el dispositivo, storageSet lo dejaba en memoria sin decirlo: se perdía al cerrar. Ahora hay un aviso en todas las
// pantallas, el menú deja de decir «guardado a las…» y todo vuelve a su sitio cuando se guarda. Datos de la demo; el almacén lleno, simulado.
const llenar = (page, parte = "") => page.evaluate((solo) => {
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function lleno(k, v) { if (String(k).includes(solo)) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
  globalThis.__vaciar = () => { Storage.prototype.setItem = original; };
}, parte);

for (const ancho of [390, 1440]) {
  test(`un cambio que no se guarda se dice en todas las pantallas y la copia lo lleva, a ${ancho} px`, async ({ page }) => {
    test.setTimeout(90000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize({ width: ancho, height: ancho < 861 ? 844 : 900 });
    await page.goto("/index.html#plan");
    await page.waitForFunction(() => typeof saveLocalSnapshot === "function" && canonicalEngineRuns.active?.rows?.length);
    const aviso = page.locator("#guardadoError");
    await page.evaluate(() => { saveLocalSnapshot(); updateSyncUi("prueba"); });
    await expect(aviso, "guardando bien, nada").toBeHidden();
    await expect(page.locator("#durabilityTime")).toHaveText(/^Guardado a las/);
    const hora = await page.evaluate(() => lastLocalSaveAt);

    await llenar(page);
    await page.evaluate(() => {
      customPlanningRows.push({ id: "e2e-sin-guardar", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Pago ficticio", monthKey: "2027-03", plannedValue: 77 });
      saveLocalSnapshot();
    });
    await expect(aviso).toBeVisible();
    await expect(aviso).toContainText("Tu último cambio no se ha guardado en este dispositivo.");
    await expect(page.locator("#durabilityTime"), "sin decir que se guardó").toHaveText("último cambio sin guardar");
    expect(await page.evaluate(() => lastLocalSaveAt), "la hora es la de la última vez que sí").toBe(hora);
    if (ancho > 1023) await expect(page.locator("#navPieV2")).toContainText("último cambio sin guardar");

    // Acompaña al bajar, no lo tapa la cabecera y no desborda.
    await page.mouse.move(ancho - 40, 600);
    await page.mouse.wheel(0, 900);
    await expect(aviso).toBeInViewport({ ratio: 1 });
    expect(await aviso.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + 20, r.top + 6)); })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).include("#guardadoError").analyze()).violations.map((v) => v.id)).toEqual([]);
    await page.evaluate(() => { location.hash = "#movements"; });
    await expect(page.locator("#movements")).toBeVisible();
    await expect(aviso, "en cualquier pantalla").toBeVisible();

    // La copia sale de lo que hay en la app, así que lleva el cambio que no cupo.
    const descarga = page.waitForEvent("download");
    await aviso.getByRole("button", { name: "Descargar copia completa" }).click();
    expect(require("node:fs").readFileSync(await (await descarga).path(), "utf8")).toContain("e2e-sin-guardar");

    // Vuelve a caber: el siguiente guardado lo escribe todo y el aviso se va.
    await page.evaluate(() => { globalThis.__vaciar(); saveLocalSnapshot(); });
    await expect(aviso).toBeHidden();
    await expect(page.locator("#durabilityTime")).toHaveText(/^Guardado a las/);
    expect(await page.evaluate(() => localStorage.getItem(storageKey("customPlanningRows")))).toContain("e2e-sin-guardar");
    expect(errores).toEqual([]);
  });
}

test("lo que se escribe una sola vez se reintenta en el siguiente guardado, sin pisar lo que haya cambiado otra pestaña", async ({ page }) => {
  await page.goto("/index.html#plan");
  await page.waitForFunction(() => typeof saveLocalSnapshot === "function" && canonicalEngineRuns.active?.rows?.length);
  await page.evaluate(() => { storageSet("e2e-a", "vieja"); storageSet("e2e-b", "vieja"); });
  await llenar(page, "e2e-");
  await page.evaluate(() => { storageSet("e2e-a", "nueva"); storageSet("e2e-b", "nueva"); });
  await expect(page.locator("#guardadoError")).toBeVisible();
  const leido = await page.evaluate(() => { globalThis.__vaciar(); localStorage.setItem("e2e-b", "otra pestaña"); saveLocalSnapshot(); return [localStorage.getItem("e2e-a"), localStorage.getItem("e2e-b")]; });
  expect(leido).toEqual(["nueva", "otra pestaña"]);
  await expect(page.locator("#guardadoError")).toBeHidden();
});

test("si solo falla un cálculo, que se rehace al abrir, no se alarma a nadie", async ({ page }) => {
  await page.goto("/index.html#plan");
  await page.waitForFunction(() => typeof saveLocalSnapshot === "function" && canonicalEngineRuns.active?.rows?.length);
  await llenar(page, "canonicalEngineV1");
  await page.evaluate(() => saveLocalSnapshot());
  await expect(page.locator("#guardadoError")).toBeHidden();
  await page.evaluate(() => { globalThis.__vaciar(); });
});
