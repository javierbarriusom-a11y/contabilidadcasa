const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// N144 (14/12/2026; D-N91 «sí» con ?v3=1 y tope de 3) · «Mes raro» en Plan › Previsión › Gasto variable. Es el mismo «mes excepcional» de PVC16.
// Datos FICTICIOS (los de N58/N75) con un agosto de viaje. Sin la bandera, ni control ni efecto aunque haya meses marcados.
async function preparar(page, url) {
  await page.clock.install({ time: new Date(2026, 11, 3, 9, 0, 0) });
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await expect(page.locator('[data-plan-tab="prevision"]')).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => {
    const meses = ["2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
    const tx = [];
    meses.forEach((m, i) => {
      const extra = m === "2026-08" ? 6 : m === "2026-07" ? 3 : m === "2026-01" ? 2 : m === "2026-03" ? 2 : 0;
      for (let k = 0; k < 4 + extra; k += 1) tx.push({ date: `${m}-${String(3 + k).padStart(2, "0")}`, movement: `COMPRA TIENDA ${i}-${k}`, amount: -(250 + i), month: m, category: "Alimentacion", accountId: "c1" });
    });
    baseData.transactions = mergeTransactions(baseData.transactions || [], tx);
    refreshMovementRollups();
    render();
  });
  await page.locator('[data-plan-tab="prevision"]').click();
}
const base = (page) => page.evaluate(() => previsionV2GastoVariable("2026-12-03").base);

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`mes raro: marcar agosto baja lo medido, tope de 3 y «Quitar» lo devuelve, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await preparar(page, "/index.html?v3=1#plan");
    const caja = page.locator("#planPrevisionV2 [data-prevision-v2-raros]");
    await expect(caja).toBeVisible();
    await expect(caja.locator("[data-prevision-v2-raros-efecto]")).toHaveCount(0);
    const antes = await base(page);
    expect(antes).toBeGreaterThan(0);

    await caja.locator("summary").click();
    await caja.locator("[data-prevision-v2-raro-mes]").selectOption("2026-08");
    await caja.locator("[data-prevision-v2-raro-marcar]").click(); // sin motivo: no marca
    expect(await base(page)).toBe(antes);
    await caja.locator("[data-prevision-v2-raro-motivo]").fill("viaje");
    await caja.locator("[data-prevision-v2-raro-marcar]").click();
    const efecto = page.locator("#planPrevisionV2 [data-prevision-v2-raros-efecto]");
    await expect(efecto).toContainText("viaje");
    await expect(efecto).toContainText("pasa de");
    const sin = await base(page);
    expect(sin).toBeLessThan(antes);
    expect(await page.evaluate(() => Object.keys(loadPvc16NonRecurringMonths()))).toEqual(["2026-08"]);

    // Hasta tres; el cuarto no se ofrece.
    for (const [mes, motivo] of [["2026-07", "obra"], ["2026-01", "extra"]]) {
      const c = page.locator("#planPrevisionV2 [data-prevision-v2-raros]");
      await c.locator("[data-prevision-v2-raro-mes]").selectOption(mes);
      await c.locator("[data-prevision-v2-raro-motivo]").fill(motivo);
      await c.locator("[data-prevision-v2-raro-marcar]").click();
    }
    const c3 = page.locator("#planPrevisionV2 [data-prevision-v2-raros]");
    await expect(c3).toContainText("Ya hay 3 meses excluidos, el máximo");
    await expect(c3.locator("[data-prevision-v2-raro-marcar]")).toHaveCount(0);
    expect(await page.evaluate(() => previsionV2GastoVariable("2026-12-03").excluded.applied.length)).toBe(3);

    // Un cuarto marcado desde Ajustes (PVC16) existe pero no cuenta, y se dice.
    await page.evaluate(() => { markPvc16NonRecurringMonth("2026-03", "otro"); previsionV2VariableCache = { key: "", value: null }; previsionV2Render(); });
    await expect(page.locator("#planPrevisionV2 [data-prevision-v2-raros-aviso]")).toContainText("solo se descuentan los 3 más recientes");

    // Quitar los marcados devuelve lo medido.
    for (const mes of ["2026-08", "2026-07", "2026-01", "2026-03"]) await page.locator(`#planPrevisionV2 [data-prevision-v2-raro-quitar="${mes}"]`).click();
    expect(await base(page)).toBe(antes);
    await expect(page.locator("#planPrevisionV2 [data-prevision-v2-raros-efecto]")).toHaveCount(0);
    expect(errores).toEqual([]);
  });
}

test("sin ?v3=1 no hay control y un mes marcado en Ajustes no cambia lo medido", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await preparar(page, "/index.html#plan");
  await expect(page.locator("#planPrevisionV2 section.prev-v2-variable")).toBeVisible();
  await expect(page.locator("#planPrevisionV2 [data-prevision-v2-raros]")).toHaveCount(0);
  const antes = await base(page);
  await page.evaluate(() => { markPvc16NonRecurringMonth("2026-08", "viaje"); previsionV2VariableCache = { key: "", value: null }; });
  expect(await base(page)).toBe(antes);
});
