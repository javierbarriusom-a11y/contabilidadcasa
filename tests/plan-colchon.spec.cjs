const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// 24/12/2026 · Del aviso de Hoy al colchón en Plan › Ahorro y objetivos, y «Plan ahorro 821» solo para consulta. Datos FICTICIOS y reloj fijo.
const ANCHO = Number(process.env.ANCHO || 390);
test.use({ viewport: { width: ANCHO, height: 844 } });

async function abrir(page, hash = "") {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date(2026, 11, 3, 9, 0, 0) });
  await page.goto(`/index.html${hash}`);
  await page.waitForFunction(() => typeof planColchonModel === "function" && canonicalEngineRuns.active?.rows?.length);
  return errores;
}

test("«Ver ahorro» abre el colchón con la misma cifra que Hoy, y los meses se cambian con el teclado", { tag: "@safari" }, async ({ page }) => {
  const errores = await abrir(page);
  const aviso = page.locator("li, article").filter({ hasText: "Construir colchón antes de acelerar" }).filter({ has: page.locator("button:visible", { hasText: "Ver ahorro" }) }).last();
  await expect(aviso).not.toContainText("Ahorro sugerido");
  const meses = (await aviso.innerText()).match(/(\d+,\d) meses/)[1];
  await aviso.getByRole("button", { name: "Ver ahorro" }).click();
  const tarjeta = page.locator(".plan-colchon");
  await expect(tarjeta).toBeVisible();
  await expect(page.locator('[data-plan-tab="ahorro"]')).toHaveAttribute("aria-selected", "true");
  await expect(tarjeta).toContainText(`${meses} meses`);
  await expect(tarjeta).toContainText(/llegaríais en \w+ de 20\d\d/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).include(".plan-colchon").analyze();
  expect(violations).toEqual([]);

  await tarjeta.getByRole("button", { name: /Cambiar los meses/ }).press("Enter");
  await expect(page.locator("#emergencyBufferMonths")).toBeFocused();
  await expect(page.locator("#emergencyBufferMonths")).toBeInViewport();
  await page.locator("#emergencyBufferMonths").fill("6");
  await page.keyboard.press("Tab");
  await page.evaluate(() => { location.hash = "#plan"; });
  await expect(tarjeta).toContainText("6 meses");
  expect(errores).toEqual([]);
});

test("«Plan ahorro 821» no tiene casillas, conserva y marca lo cambiado a mano, y los meses son los de Simulador", async ({ page }) => {
  const errores = await abrir(page);
  const antes = await page.evaluate(() => {
    scenarioSettings.savingsPlan = { otherFixedNonDebt: 2222, emergencyBufferMonths: 9 };
    location.hash = "#savings-plan";
    return { ahorro: state.recommendedSavings, meses: state.emergencyBufferMonths };
  });
  const vista = page.locator("#savings-plan");
  await expect(vista).toContainText("solo para consulta");
  await expect(vista.locator("input")).toHaveCount(0);
  await expect(vista.locator(".savings-assumption-input").filter({ hasText: "Cambiado a mano" })).toHaveCount(1);
  await expect(vista.locator(".savings-assumption-input").filter({ hasText: "Cambiado a mano" })).toContainText("2.222 €");
  expect(await page.evaluate(() => savingsPlanCalculations().values.emergencyBufferMonths)).toBe(antes.meses);
  await vista.getByRole("link", { name: "Plan › Ahorro y objetivos" }).click();
  await expect(page.locator(".plan-colchon")).toBeVisible();
  expect(await page.evaluate(() => ({ guardado: scenarioSettings.savingsPlan, ahorro: state.recommendedSavings }))).toEqual({ guardado: { otherFixedNonDebt: 2222, emergencyBufferMonths: 9 }, ahorro: antes.ahorro });
  expect(errores).toEqual([]);
});

test("un gasto puesto a mano en la pantalla antigua se ve en la tarjeta y se puede quitar y deshacer, sin tocar lo demás", { tag: "@safari" }, async ({ page }) => {
  const errores = await abrir(page);
  const cifras = () => page.evaluate(() => [planColchonModel().pagos, variableOperationalPlanningRow().planned.at(-1)]);
  const guardado = () => page.evaluate(() => scenarioSettings.savingsPlan);
  const limpio = await cifras();
  await page.evaluate(() => { scenarioSettings.savingsPlan = { variableSpendTarget: 5000, cashTargetPct: 7 }; ensureVariableOperationalSection(); render(); setPlanTab("ahorro"); location.hash = "#plan"; });
  const tarjeta = page.locator(".plan-colchon");
  await expect(tarjeta).toContainText("un gasto variable de 5.000 € al mes puesto a mano");
  const conMano = await cifras();
  expect(conMano[0]).toBeGreaterThan(limpio[0]);
  expect(conMano[1]).toBe(5000);
  await tarjeta.getByRole("button", { name: "Usar lo detectado" }).press("Enter");
  await expect(tarjeta).not.toContainText("puesto a mano");
  await expect(tarjeta.getByRole("button", { name: /Cambiar los meses/ })).toBeFocused();
  expect(await cifras()).toEqual(limpio);
  expect(await guardado()).toEqual({ cashTargetPct: 7 });
  await page.evaluate(() => { scenarioSettings.savingsPlan.cashTargetPct = 11; });
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(tarjeta).toContainText("un gasto variable de 5.000 € al mes puesto a mano");
  expect(await cifras()).toEqual(conMano);
  expect(await guardado()).toEqual({ variableSpendTarget: 5000, cashTargetPct: 11 });
  expect(errores).toEqual([]);
});

test("si la pantalla antigua no se puede descargar, su enlace lleva igual a Ahorro y objetivos", async ({ page }) => {
  await page.context().route("**/views/savings-plan.js*", (route) => route.abort());
  await abrir(page, "#savings-plan");
  await page.locator("#savingsPlanIr").click();
  await expect(page.locator(".plan-colchon")).toBeVisible();
});
