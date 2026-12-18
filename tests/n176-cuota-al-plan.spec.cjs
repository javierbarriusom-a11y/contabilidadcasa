const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirAltaVarios } = require("./helpers/abrir-alta-varios.cjs");
const { deudaDeSiempre } = require("./helpers/deuda-plan-nueva.cjs");

test.beforeEach(async ({ page }) => { await deudaDeSiempre(page); });

// N176 (17/12/2026) · Deuda › Contratos › «¿Están las cuotas en el plan?»: una cuota «No está en el plan» se añade con «Añadir al plan…», viendo antes «Qué pasará
// con el suelo». Datos FICTICIOS: dos contratos dados de alta, la tarjeta ya en el plan y el préstamo sin partida.
async function preparar(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); localStorage.setItem("simulador-v2-modo", "anterior"); } catch { /* sin almacenamiento */ } });
  await page.reload();
  const varios = page.locator("#deudaContratosDetectados .deuda-varios");
  await abrirAltaVarios(page);
  await page.fill("#deudaContratosVarios", "Banco FICTICIO; tarjeta; 2.400; 21,9; 90\nCaja FICTICIA; préstamo; 5.100; 9,5; 160");
  await varios.locator("[data-deuda-varios-alta]").click();
  await expect(page.locator("#deudaVariosAviso")).toContainText("2 contratos dados de alta");
  await page.evaluate(() => {
    debtContractHiddenExampleIds = ["debt-1", "debt-2", "debt-3"];
    saveDebtContractHiddenExampleIds();
    customPlanningRows.push({ id: "custom-expense-n176", custom: true, kind: "expense", sectionName: "Financiaciones", label: "Tarjeta Ficticio", monthKey: forecastMonths()[1].key, plannedValue: 90 });
    saveCustomPlanningRows();
  });
  await page.reload();
  const ids = await page.evaluate(() => ({ banco: debtContractCustomEntries.find((r) => r.entity === "Banco FICTICIO").id, caja: debtContractCustomEntries.find((r) => r.entity === "Caja FICTICIA").id }));
  const bloque = page.locator("#deudaCuotasPlan");
  await expect(bloque).toBeVisible();
  await bloque.locator("summary").click();
  return { bloque, ...ids };
}

test.describe("N176 · Añadir al plan una cuota fuera del plan", () => {
  test("vista previa, Aplicar escribe la partida en cada mes, Deshacer la quita y Cancelar no guarda", async ({ page }) => {
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize({ width: 1280, height: 900 });
    const { bloque, banco, caja } = await preparar(page, "/index.html?v3=1#deuda-contratos");
    await expect(bloque.locator(`[data-deuda-cuota-plan="${caja}"]`)).toContainText("No está en el plan");
    // Solo la que está fuera del plan ofrece el arreglo.
    await expect(bloque.locator(`[data-deuda-cuota-plan="${banco}"] [data-deuda-cuota-arreglo-ver]`)).toHaveCount(0);
    const filasDe = () => page.evaluate(() => customPlanningRows.filter((r) => /Caja FICTICIA/.test(r.label)).length);
    expect(await filasDe()).toBe(0);

    await bloque.locator(`[data-deuda-cuota-plan="${caja}"] [data-deuda-cuota-arreglo-ver]`).click();
    const vista = bloque.locator('[data-deuda-cuota-arreglo="vista"]');
    await expect(vista).toContainText("Qué ocurrirá");
    await expect(vista).toContainText("160 €");
    await expect(vista).toContainText("Financiaciones");
    await expect(vista.locator("[data-prevision-vista-previa]")).toHaveCount(1); // la simulación de N75 (o su aviso de «sin datos»)
    expect(await filasDe()).toBe(0); // ver no escribe
    // Cancelar: nada se guarda.
    await vista.locator("[data-deuda-cuota-arreglo-cancelar]").click();
    await expect(bloque.locator('[data-deuda-cuota-arreglo="cerrado"]')).toBeVisible();
    expect(await filasDe()).toBe(0);

    await bloque.locator(`[data-deuda-cuota-plan="${caja}"] [data-deuda-cuota-arreglo-ver]`).click();
    const aplicar = bloque.locator("[data-deuda-cuota-arreglo-aplicar]");
    await aplicar.click();
    // Si la vista previa marca rojo, el primer toque pide confirmar (N135).
    if (await bloque.locator('[data-deuda-cuota-arreglo="vista"]').count()) await aplicar.click();
    await expect(bloque.locator('[data-deuda-cuota-arreglo="hecho"]')).toContainText("Añadida");
    const n = await filasDe();
    expect(n).toBeGreaterThan(1);
    const dist = await page.evaluate(() => new Set(customPlanningRows.filter((r) => /Caja FICTICIA/.test(r.label)).map((r) => r.monthKey)).size);
    expect(dist).toBe(n); // una partida por mes, sin repetir
    // Ahora el plan la paga con el nombre de su entidad.
    await expect(bloque.locator(`[data-deuda-cuota-plan="${caja}"]`)).toContainText("En el plan");

    await bloque.locator("[data-deuda-cuota-arreglo-deshacer]").click();
    expect(await filasDe()).toBe(0);
    await expect(bloque.locator(`[data-deuda-cuota-plan="${caja}"]`)).toContainText("No está en el plan");
    expect(errores).toEqual([]);
  });

  test("sin ?v3=1 no hay arreglo", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const { bloque, caja } = await preparar(page, "/index.html?v3=0#deuda-contratos");
    await expect(bloque.locator(`[data-deuda-cuota-plan="${caja}"]`)).toContainText("No está en el plan");
    await expect(bloque.locator("[data-deuda-cuota-arreglo-ver]")).toHaveCount(0);
  });

  test("390 px: la vista previa cabe sin desbordar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { bloque, caja } = await preparar(page, "/index.html?v3=1#deuda-contratos");
    await bloque.locator(`[data-deuda-cuota-plan="${caja}"] [data-deuda-cuota-arreglo-ver]`).click();
    await expect(bloque.locator('[data-deuda-cuota-arreglo="vista"]')).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(1);
  });
});
