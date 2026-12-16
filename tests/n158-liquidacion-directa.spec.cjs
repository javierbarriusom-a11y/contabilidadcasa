const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
const { deudaDeSiempre, deudaContratosNueva } = require("./helpers/deuda-plan-nueva.cjs");

// N158 (14/12/2026; petición del hogar, solo con ?v3=1) · en Deuda › Contratos, una deuda suspendida y sin TAE ni cuota deja de pedir esos datos
// y ofrece «Liquidación directa» (Plan › Decisiones con ese contrato elegido). Sin la bandera, todo como antes. Contratos FICTICIOS.
async function suspender(page) {
  return page.evaluate(() => {
    const fila = debtContractSourceRows()[1];
    debtContractOverrides[fila.id] = { ...(debtContractOverrides[fila.id] || {}), paymentStatus: "suspended", apr: "", currentPayment: 0 };
    saveDebtContractOverrides();
    render();
    return String(fila.id);
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`una deuda suspendida y sin TAE se quita con «Liquidación directa», a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await deudaDeSiempre(page);
    await arrancarEnCaliente(page, { viewport });
    await page.goto("/index.html?v3=1#deuda-contratos");
    await page.waitForFunction(() => typeof debtContractSourceRows === "function");
    const id = await suspender(page);
    await page.evaluate(() => { location.hash = "deuda-contratos"; });
    await deudaContratosNueva(page);
    const vista = page.locator("#deudaContratosV2");
    const tarjeta = vista.locator(`[data-dcv2-contrato="${id}"]`);
    await expect(tarjeta).toContainText("Pagos suspendidos");
    await expect(tarjeta).not.toContainText("Sin TAE");
    await expect(tarjeta).toContainText("entra con una liquidación directa");
    await expect(vista.locator("[data-dcv2-faltan]")).not.toContainText("la TAE de");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar").toBe(true);
    await tarjeta.locator("[data-dcv2-liquidar]").click();
    await expect(page.locator("#debtTargetSelect")).toHaveValue(id);
    expect(errores).toEqual([]);
  });
}

test("con una liquidación ya en el plan, la tarjeta dice cuándo y cuánto, sin cuota ni TAE", async ({ page }) => {
  test.setTimeout(150000);
  await deudaDeSiempre(page);
  await arrancarEnCaliente(page, { viewport: { width: 1280, height: 900 } });
  await page.goto("/index.html?v3=1#deuda-contratos");
  await page.waitForFunction(() => typeof debtContractSourceRows === "function");
  const id = await suspender(page);
  await page.evaluate((targetId) => {
    const d = debtDecisionFromValues({ targetId, amount: 800, rawMode: "fixed", monthIndex: 3 });
    debtLiquidations.push(d);
  }, id);
  await page.evaluate(() => { location.hash = "deuda-contratos"; });
  await deudaContratosNueva(page);
  const tarjeta = page.locator(`#deudaContratosV2 [data-dcv2-contrato="${id}"]`);
  await expect(tarjeta).toContainText("Se salda en");
  await expect(tarjeta).toContainText("se salda de golpe: 800 €");
  await expect(tarjeta.locator("[data-dcv2-liquidar]")).toHaveText("Ver la liquidación");
});

test("sin ?v3=1 la tarjeta sigue pidiendo la TAE y no ofrece la liquidación directa", async ({ page }) => {
  test.setTimeout(150000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await deudaDeSiempre(page);
  await arrancarEnCaliente(page, { viewport: { width: 1280, height: 900 } });
  const id = await suspender(page);
  await page.evaluate(() => { location.hash = "deuda-contratos"; });
  await deudaContratosNueva(page);
  const tarjeta = page.locator(`#deudaContratosV2 [data-dcv2-contrato="${id}"]`);
  await expect(tarjeta).toContainText("Sin TAE");
  await expect(tarjeta.locator("[data-dcv2-liquidar]")).toHaveCount(0);
});
