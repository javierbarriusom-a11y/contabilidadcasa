const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Importar un extracto con cargos repetidos, por la pantalla (docs/IMPORTACION_REPETIDOS_REGLA.md). Extractos FICTICIOS.
const CSV = (filas, saldo) => `Fecha;Concepto;Importe${saldo ? ";Saldo" : ""}\n${filas.map((f) => f.join(";")).join("\n")}\n`;
const CAFE = ["05/01/2027", "CAFETERIA REPX", "-3,20"];
const LUZ = ["06/01/2027", "LUZ REPX", "-40,00"];
const AGUA = ["07/01/2027", "AGUA REPX", "-20,00"];
const v2 = (page) => page.locator("#importarV2");
const listo = (page) => page.waitForFunction(() => typeof datosImportarApply === "function" && canonicalDailyEngineRuns.active?.rows?.length);

async function abrir(page, url = "/index.html?v3=1#registrar") {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date(2027, 0, 10, 9, 0, 0) });
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await listo(page);
  await page.click('[data-registrar-tab="import"]');
  return errores;
}
async function cargar(page, filas, cuenta = "CaixaBank", saldo = false) {
  const otro = v2(page).locator("[data-imp-v2-otro]");
  if (await otro.isVisible()) await otro.click();
  await page.setInputFiles("#registrarImportFileInput", { name: "ficticio.csv", mimeType: "text/csv", buffer: Buffer.from(CSV(filas, saldo)) });
  await v2(page).locator("[data-imp-v2-importar]").waitFor();
  await page.selectOption("#importarV2Cuenta", cuenta);
}
async function importar(page) {
  await v2(page).locator("[data-imp-v2-importar]").click();
  await page.locator("dialog[open], [role=dialog]").getByRole("button", { name: "Incorporar", exact: true }).click();
  await v2(page).locator("[data-imp-v2-deshacer]").waitFor();
}
const guardados = (page) => page.evaluate(() => baseData.transactions.filter((t) => /REPX/.test(t.movement)).map((t) => `${t.movement.split(" ")[0]} ${t.account} ${t.ocurrencia || 1}`).sort());
const tarjeta = (page, cual) => v2(page).locator(`[data-imp-rep-tarjeta="${cual}"]`);

test("dos cargos idénticos: se avisa y se guardan los dos; recargar los conserva y volver a importarlos no añade nada", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await abrir(page);
  await cargar(page, [CAFE, CAFE]);
  const aviso = tarjeta(page, "identicos");
  await expect(aviso).toContainText("El extracto trae 2 veces CAFETERIA REPX");
  await expect(aviso.getByRole("radio", { name: /Guardar los dos/ })).toBeChecked();
  await expect(aviso).toContainText("Total: -6,40");
  await importar(page);
  expect(await guardados(page)).toEqual(["CAFETERIA CaixaBank 1", "CAFETERIA CaixaBank 2"]);
  await page.reload();
  await listo(page);
  expect(await guardados(page)).toEqual(["CAFETERIA CaixaBank 1", "CAFETERIA CaixaBank 2"]);

  await page.click('[data-registrar-tab="import"]');
  await cargar(page, [CAFE, CAFE]);
  await expect(tarjeta(page, "identicos")).toHaveCount(0);
  await expect(tarjeta(page, "dudosas")).toContainText("2 cargos coinciden en fecha, concepto e importe con cargos que ya están guardados.");
  await expect(v2(page).locator("[data-imp-v2-importar]")).toBeDisabled();
  await tarjeta(page, "dudosas").getByRole("radio", { name: /Son los mismos/ }).check();
  await expect(v2(page).locator("[data-imp-v2-importar]")).toBeEnabled();
  await importar(page);
  expect(await guardados(page)).toEqual(["CAFETERIA CaixaBank 1", "CAFETERIA CaixaBank 2"]);
  expect(errores).toEqual([]);
});

test("«Guardar solo uno» guarda uno, y la elección sobrevive a recargar con el extracto a medias", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  await cargar(page, [CAFE, CAFE, LUZ]);
  await tarjeta(page, "identicos").getByRole("radio", { name: /Guardar solo uno/ }).check();
  await expect(tarjeta(page, "identicos").getByRole("radio", { name: /Guardar solo uno/ })).toBeFocused();
  await expect(v2(page).locator("[data-imp-v2-importar]")).toHaveText("Importar 2 movimientos");
  await page.reload();
  await listo(page);
  await page.click('[data-registrar-tab="import"]');
  await expect(tarjeta(page, "identicos").getByRole("radio", { name: /Guardar solo uno/ })).toBeChecked();
  await importar(page);
  expect(await guardados(page)).toEqual(["CAFETERIA CaixaBank 1", "LUZ CaixaBank 1"]);
});

test("el mismo cargo en otro banco se pregunta: «Son otros» guarda los dos y reimportar cualquiera no borra el del otro", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  await cargar(page, [LUZ, AGUA]);
  await importar(page);
  await cargar(page, [LUZ, AGUA], "Mediolanum");
  await expect(tarjeta(page, "dudosas")).toContainText("Se añaden los 2: -60");
  await tarjeta(page, "dudosas").getByRole("radio", { name: /Son otros/ }).check();
  await importar(page);
  const los4 = ["AGUA CaixaBank 1", "AGUA Mediolanum 2", "LUZ CaixaBank 1", "LUZ Mediolanum 2"];
  expect(await guardados(page)).toEqual(los4);
  for (const cuenta of ["Mediolanum", "CaixaBank"]) {
    await cargar(page, [LUZ, AGUA], cuenta);
    await tarjeta(page, "dudosas").getByRole("radio", { name: /Son los mismos/ }).check();
    await importar(page);
    expect(await guardados(page), cuenta).toEqual(los4);
  }
});

test("uno a uno: cada cargo con su respuesta, y deshacer devuelve lo de antes", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  await cargar(page, [LUZ, AGUA]);
  await importar(page);
  await cargar(page, [LUZ, AGUA], "Mediolanum");
  const duda = tarjeta(page, "dudosas");
  await duda.getByRole("button", { name: /decidir uno a uno/ }).click();
  await duda.locator("li", { hasText: "LUZ" }).getByRole("button", { name: "Es otro" }).click();
  await expect(duda.locator("h3 + span")).toHaveText("1 por decidir");
  await expect(v2(page).locator("#importarV2Bloqueo")).toHaveText("No se puede importar todavía: 1 cargo por decidir.");
  await duda.locator("li", { hasText: "AGUA" }).getByRole("button", { name: "Es el mismo" }).click();
  await expect(duda.locator("h3 + span")).toHaveText("decidido");
  await importar(page);
  expect(await guardados(page)).toEqual(["AGUA Mediolanum 1", "LUZ CaixaBank 1", "LUZ Mediolanum 2"]);
  await v2(page).locator("[data-imp-v2-deshacer]").click();
  await page.locator("dialog[open], [role=dialog]").getByRole("button", { name: /Deshacer/ }).click();
  await expect.poll(() => guardados(page)).toEqual(["AGUA CaixaBank 1", "LUZ CaixaBank 1"]);
});

test("con saldo, volver a importar el mes no pregunta nada; en otra cuenta, sí", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  const filas = [[...LUZ, "960,00"], [...AGUA, "940,00"]];
  await cargar(page, filas, "CaixaBank", true);
  await importar(page);
  await cargar(page, filas, "CaixaBank", true);
  await expect(tarjeta(page, "dudosas")).toHaveCount(0);
  await expect(v2(page).locator("[data-imp-v2-importar]")).toHaveText("Importar (no hay movimientos nuevos)");
  await page.selectOption("#importarV2Cuenta", "Mediolanum");
  await expect(tarjeta(page, "dudosas")).toContainText("2 por decidir");
});

test("una guardada no descarta dos del extracto: la segunda se pregunta", async ({ page }) => {
  await abrir(page);
  await cargar(page, [[...CAFE, "100,00"]], "CaixaBank", true);
  await importar(page);
  await cargar(page, [CAFE, CAFE]);
  await expect(v2(page).locator(".imp-v2-linea.is-dup")).toHaveCount(1);
  await expect(v2(page).locator(".imp-v2-linea.is-duda")).toHaveCount(1);
  await expect(v2(page).locator("[data-imp-v2-importar]")).toBeDisabled();
});

test("el asistente de siempre hace las mismas preguntas en su paso 3 y no deja seguir sin responder", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  await cargar(page, [LUZ, AGUA]);
  await importar(page);
  await cargar(page, [LUZ, AGUA, CAFE, CAFE], "Mediolanum");
  await v2(page).locator("[data-imp-v2-clasico]").click();
  await page.evaluate(() => { datosImportarSession.step = 3; renderDatosImportar(); });
  const panel = page.locator("#registrarImportPanel");
  await expect(panel.locator('[data-imp-rep-tarjeta="identicos"]')).toBeVisible();
  await expect(page.locator("#registrarImportNext")).toBeDisabled();
  await panel.getByRole("radio", { name: /Son otros/ }).check();
  await expect(page.locator("#registrarImportNext")).toBeEnabled();
});

test("a 390 px las dos tarjetas caben y se deciden con el teclado", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page);
  await cargar(page, [LUZ, AGUA]);
  await importar(page);
  await cargar(page, [LUZ, AGUA, CAFE, CAFE], "Mediolanum");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const opcion = tarjeta(page, "dudosas").getByRole("radio", { name: /Son los mismos/ });
  expect((await opcion.locator("xpath=..").boundingBox()).height).toBeGreaterThanOrEqual(44);
  await opcion.focus();
  await page.keyboard.press("Space");
  await expect(opcion).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(tarjeta(page, "dudosas").getByRole("radio", { name: /Son otros/ })).toBeChecked();
  await expect(tarjeta(page, "dudosas").getByRole("radio", { name: /Son otros/ })).toBeFocused();
});
