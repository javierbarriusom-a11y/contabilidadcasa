const { test, expect } = require("./helpers/navegador-resiliente.cjs");

test.use({ serviceWorkers: "block" }); // si no, la pantalla puede salir de la caché y no hay espera que probar
// QA1 (29/12/2026): enviar un formulario antes de que llegue el código de su vista recargaba la página y perdía lo escrito sin avisar. Datos FICTICIOS.
const preparada = (page) => page.waitForFunction(() => typeof lastSimulation !== "undefined" && lastSimulation.length, null, { timeout: 20000 });
const entidades = (page) => page.evaluate(() => debtContractCustomEntries.map((e) => e.entity));
const boton = (page) => page.locator('#deudaContratosAddForm button[type="submit"]');
/** La pantalla no llega hasta que la prueba lo decide. */
async function rellenar(page, llegada) {
  let decidir;
  const espera = new Promise((ok) => { decidir = ok; });
  await page.route("**/views/deuda.js*", async (ruta) => { await espera; await ruta[llegada](); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/index.html#deuda-contratos", { waitUntil: "commit" });
  await preparada(page);
  await page.fill("#deudaContratosAddEntity", "Tarjeta Prueba");
  await page.fill("#deudaContratosAddPrincipal", "4000");
  expect(await page.evaluate(() => typeof handleDeudaContratosAddSubmit), "la pantalla aún no ha llegado").toBe("undefined");
  await boton(page).click();
  return decidir;
}

test("un contrato enviado antes de que cargue la pantalla se guarda, una sola vez, y sigue tras recargar @safari", async ({ page }) => {
  const soltar = await rellenar(page, "continue");
  await expect(boton(page)).toBeDisabled();
  await page.locator("#deudaContratosAddPrincipal").press("Enter");
  soltar();
  await expect.poll(() => entidades(page)).toEqual(["Tarjeta Prueba"]);
  await expect(boton(page)).toBeEnabled();
  await page.reload();
  await preparada(page);
  expect(await entidades(page)).toEqual(["Tarjeta Prueba"]);
});

test("si la pantalla no llega a cargar, lo dice y conserva lo escrito @safari", async ({ page }) => {
  const cortar = await rellenar(page, "abort");
  cortar();
  await expect(page.locator("#deudaContratosAddError")).toContainText("No se ha guardado");
  await expect(page.locator("#deudaContratosAddEntity")).toHaveValue("Tarjeta Prueba");
  await page.unroute("**/views/deuda.js*");
  await boton(page).click();
  await expect.poll(() => entidades(page)).toEqual(["Tarjeta Prueba"]);
});
