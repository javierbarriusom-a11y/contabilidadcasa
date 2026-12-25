const { test, expect } = require("@playwright/test");

// 25/12/2026 · Con el almacén del navegador lleno, el día de cargo no se guardaba y la app decía «Guardado». Ahora lo dice donde se ha tocado y nada
// cambia: ni el día, ni el pedido al banco. Datos de la demo; el almacén lleno, simulado.
const AVISO = "No se ha podido guardar el día. No ha cambiado nada: volved a intentarlo.";
const llenar = (page) => page.evaluate(() => {
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function lleno(k, v) { if (String(k).includes("charge-days")) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
  globalThis.__vaciar = () => { Storage.prototype.setItem = original; };
});
const dias = (page) => page.evaluate(() => loadChargeDays().series);

async function abrir(page, ancho, hash) {
  await page.setViewportSize({ width: ancho, height: ancho < 861 ? 844 : 900 });
  await page.clock.install({ time: new Date(2026, 10, 12, 9, 0, 0) });
  await page.goto(`/index.html${hash}`);
  await page.waitForFunction(() => typeof chargeDayRows === "function" && canonicalDailyEngineRuns.active?.rows?.length);
}

for (const ancho of [390, 1440]) {
  test(`Plan › Partidas: si el día no se guarda, lo dice y el selector vuelve a lo que hay, a ${ancho} px`, async ({ page }) => {
    await abrir(page, ancho, "#planificacion-partidas");
    const tarjeta = page.locator("#cargoDiaCard");
    if (!(await tarjeta.evaluate((d) => d.open))) await tarjeta.locator(":scope > summary").click();
    const selector = tarjeta.locator("[data-cargo-dia]").first();
    const antes = await selector.inputValue();
    await llenar(page);
    await selector.selectOption("5");
    await expect(page.locator("#cargoDiaEstado")).toHaveText(AVISO);
    await expect(selector).toHaveValue(antes);
    expect(await dias(page)).toEqual({});
    await page.evaluate(() => globalThis.__vaciar());
    await selector.selectOption("5");
    await expect(page.locator("#cargoDiaEstado")).toContainText("Guardado");
    await expect(selector).toHaveValue("5");
  });

  test(`Plan › Previsión, mover recibos: si no se guarda, lo dice y sigue pedido, a ${ancho} px`, async ({ page }) => {
    test.setTimeout(90000);
    await abrir(page, ancho, "#plan");
    await page.locator('[data-plan-tab="prevision"]').click();
    await page.evaluate(() => { const filas = chargeDayRows().filter((fila) => !fila.spread && !fila.rule); saveChargeDays(filas.map((fila) => [fila.key, "8", "declarado"]), ""); });
    const tarjeta = page.locator(".prev-v2-cargos");
    await tarjeta.locator("[data-prevision-v2-cargo-pedido]").first().click();
    const antes = await dias(page);
    await llenar(page);
    await tarjeta.locator("[data-prevision-v2-cargo-hecho]").first().click();
    await expect(tarjeta.locator("[data-dia-sin-guardar]")).toHaveText(AVISO);
    await expect(tarjeta.locator("li").first()).toContainText("Pedido el 12 nov");
    expect(await dias(page)).toEqual(antes);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => globalThis.__vaciar());
    await tarjeta.locator("[data-prevision-v2-cargo-hecho]").first().click();
    await expect(page.locator("[data-dia-sin-guardar]")).toHaveCount(0);
    expect(await dias(page)).not.toEqual(antes);
  });

  // La demo no trae una partida con el día distinto en extractos y plan: se pone el botón que pintaría, con sus datos, en la tarjeta de verdad.
  test(`Plan › Previsión, «Usar el día» del contraste: si no se guarda, no dice «Guardado», a ${ancho} px`, async ({ page }) => {
    await abrir(page, ancho, "#plan");
    await page.locator('[data-plan-tab="prevision"]').click();
    await llenar(page);
    await page.evaluate(() => {
      const boton = document.createElement("button");
      Object.assign(boton.dataset, { previsionV2ContrasteDia: chargeDayRows()[0].key, dia: "5", label: "Ficticia" });
      document.getElementById("planPrevisionV2").append(boton);
      boton.click();
    });
    await expect(page.locator("#appLiveStatus")).toHaveText(AVISO);
    expect(await dias(page)).toEqual({});
  });
}
