const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// N162 (15/12/2026; solo con ?v3=1) · «Ajustar»: el alcance se elige (solo este mes … hasta fin de año) y lo ajustado queda en «Ajustes hechos», que
// se puede deshacer también tras recargar sin pisar lo que el hogar cambió después. Sin la bandera, nada de eso. Datos FICTICIOS (los de N75).
async function sembrar(page) {
  await page.evaluate(() => {
    const meses = ["2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
    const tx = [];
    meses.forEach((m, i) => {
      tx.push({ date: `${m}-03`, movement: "COMPRA SUPERMERCADO EJEMPLO", amount: -(900 + i * 4), month: m, category: "Alimentacion", accountId: "c1" });
      tx.push({ date: `${m}-02`, movement: "COMPRA SUPERMERCADO EJEMPLO", amount: -620, month: m, category: "Alimentacion", accountId: "c1" });
      tx.push({ date: `${m}-12`, movement: `COMPRA TIENDA ${i}`, amount: -500, month: m, category: "Otros gastos", accountId: "c1" });
    });
    baseData.transactions = mergeTransactions(baseData.transactions || [], tx);
    refreshMovementRollups();
    render();
  });
  await page.locator('[data-plan-tab="prevision"]').click();
}
async function preparar(page, url) {
  await page.clock.install({ time: new Date(2026, 11, 3, 9, 0, 0) });
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await expect(page.locator('[data-plan-tab="prevision"]')).toBeVisible({ timeout: 15000 });
  await sembrar(page);
}
async function pedirAjuste(page) {
  const fila = await page.evaluate(() => {
    const row = availableSeriesRows("expense").find((r) => forecastMonths().some((m) => plannedValueForRow(r, m) > 0));
    return { key: seriesKeyForRow(row), label: row.label || seriesKeyForRow(row) };
  });
  await page.evaluate(({ key, label }) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.id = "n162Pedir";
    Object.assign(boton.dataset, { previsionV2Ajustar: key, kind: "expense", label, delta: "50" });
    document.querySelector("#planPrevisionV2 .prev-v2-contraste").appendChild(boton);
  }, fila);
  await page.locator("#n162Pedir").click();
  return fila;
}
const overrides = (page) => page.evaluate(() => JSON.stringify(seriesOverrides));
const aplicar = async (page) => {
  const boton = page.locator("#planPrevisionV2 [data-prevision-v2-ajuste-aplicar]");
  await boton.click();
  const sigue = await boton.textContent({ timeout: 1500 }).catch(() => "");
  if (/Sí, aplicar/.test(sigue)) await boton.click();
};

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`alcance elegible, libro que sobrevive a recargar y deshacer sin pisar lo posterior, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize(viewport);
    await preparar(page, "/index.html?v3=1#plan");
    const origen = await overrides(page);
    await pedirAjuste(page);
    const selector = page.locator("#prevV2AjusteAlcance");
    await expect(selector).toBeVisible();
    await expect(selector).toHaveValue("12");
    await expect(page.locator("#planPrevisionV2 .prev-v2-ajuste")).toContainText("12 meses");
    await selector.selectOption("3");
    await expect(page.locator("#planPrevisionV2 .prev-v2-ajuste")).toContainText("3 meses");
    await selector.selectOption("1");
    await expect(page.locator("#planPrevisionV2 .prev-v2-ajuste")).toContainText("1 mes");
    await selector.selectOption("3");
    expect(await overrides(page), "elegir el alcance no escribe nada").toBe(origen);
    await aplicar(page);
    await expect(page.locator("#planPrevisionV2 .prev-v2-ajuste")).toContainText("en 3 meses");
    await expect(page.locator("#planPrevisionV2 .prev-v2-ajuste")).toContainText("tras recargar");
    const tras = await overrides(page);
    expect(tras).not.toBe(origen);
    const librado = await page.evaluate(() => JSON.parse(localStorage.getItem(storageKey("prevision-ajustes"))));
    expect(librado).toHaveLength(1);
    expect(librado[0].cambios).toHaveLength(3);

    // Recargar: el ajuste sigue listado y se puede deshacer.
    await page.clock.install({ time: new Date(2026, 11, 3, 9, 5, 0) });
    await page.reload();
    await expect(page.locator('[data-plan-tab="prevision"]')).toBeVisible({ timeout: 15000 });
    await sembrar(page);
    const libro = page.locator("#prevV2Libro");
    await expect(libro.locator("summary")).toHaveText("Ajustes hechos (1)");
    await libro.locator("summary").click();
    expect(await overrides(page)).toBe(tras);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar en horizontal").toBe(true);
    await libro.locator("[data-prevision-v2-libro-deshacer]").click();
    expect(await overrides(page)).toBe(origen);
    await expect(page.locator("#prevV2Libro")).toContainText("deshecho el");
    await expect(page.locator("#prevV2Libro [data-prevision-v2-libro-deshacer]")).toHaveCount(0);

    // Otro ajuste y un cambio posterior del hogar en uno de sus meses: deshacer lo deja como está.
    await pedirAjuste(page);
    await page.locator("#prevV2AjusteAlcance").selectOption("3");
    await aplicar(page);
    const cambiada = await page.evaluate(() => {
      const entrada = JSON.parse(localStorage.getItem(storageKey("prevision-ajustes"))).at(-1);
      const key = entrada.cambios[0].key;
      seriesOverrides[key] = { ...seriesOverrides[key], planned: Number(seriesOverrides[key].planned) + 7 };
      saveSeriesOverrides();
      return { key, valor: JSON.stringify(seriesOverrides[key]) };
    });
    await page.locator("#prevV2Libro summary").click().catch(() => {});
    await page.locator("[data-prevision-v2-ajuste-deshacer]").click();
    expect(await page.evaluate((key) => JSON.stringify(seriesOverrides[key]), cambiada.key), "lo cambiado después no se pisa").toBe(cambiada.valor);
    expect(errores).toEqual([]);
  });
}

test("sin ?v3=1: ni selector de alcance ni libro; «Deshacer (hasta recargar)» como siempre", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await preparar(page, "/index.html#plan");
  await pedirAjuste(page);
  await expect(page.locator("#planPrevisionV2 .prev-v2-ajuste")).toContainText("12 meses");
  await expect(page.locator("#prevV2AjusteAlcance")).toHaveCount(0);
  await aplicar(page);
  await expect(page.locator("#planPrevisionV2 .prev-v2-ajuste")).toContainText("hasta recargar");
  await expect(page.locator("#prevV2Libro")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem(storageKey("prevision-ajustes")))).toBeNull();
});
