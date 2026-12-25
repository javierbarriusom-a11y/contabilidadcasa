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

test("dos cargos idénticos: se avisa y se guardan los dos; recargar los conserva y volver a importarlos no añade nada", { tag: "@safari" }, async ({ page }) => {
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

test("el mismo cargo en otro banco se pregunta: «Son otros» guarda los dos y reimportar cualquiera no borra el del otro", { tag: "@safari" }, async ({ page }) => {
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
  await duda.locator("li", { hasText: "LUZ" }).getByRole("button", { name: /^Es otro/ }).click();
  await expect(duda.locator("h3 + span")).toHaveText("1 por decidir");
  await expect(v2(page).locator("#importarV2Bloqueo")).toHaveText("No se puede importar todavía: 1 cargo por decidir.");
  await duda.locator("li", { hasText: "AGUA" }).getByRole("button", { name: /^Es el mismo/ }).click();
  await expect(v2(page).locator(".imp-v2-linea", { hasText: "AGUA" })).toContainText("ya lo tenías en CaixaBank: pasa a Mediolanum");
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

// ---- Casos hallados en la revisión independiente del 23/12/2026 -----------------------------------------------------------------------------
const responder = (page, nombre) => tarjeta(page, "dudosas").getByRole("radio", { name: nombre }).check();
const boton = (page) => v2(page).locator("[data-imp-v2-importar]");

test("una guardada con saldo y otra sin él: reimportar el mismo fichero no añade un tercero", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  await cargar(page, [[...CAFE, "100,00"]], "CaixaBank", true);
  await importar(page);
  await cargar(page, [CAFE, CAFE]);
  await v2(page).getByRole("button", { name: "Son distintos" }).click();
  await importar(page);
  expect((await guardados(page)).length).toBe(2);
  await cargar(page, [CAFE, CAFE]);
  await responder(page, /Es el mismo/);
  await expect(tarjeta(page, "dudosas")).toContainText("No se añade.");
  await importar(page);
  expect((await guardados(page)).length).toBe(2);
});

test("la compra anotada a mano da su partida al cargo que se importa, no al igual del otro banco", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  await cargar(page, [LUZ]);
  await importar(page);
  await page.evaluate(() => {
    const id = "anotada-ficticia";
    customPlanningRows.push({ id, custom: true, kind: "expense", sectionName: baseData.monthlyPlanning.months[0].expenseSections?.[0]?.name || "Gastos", label: "Luz anotada", monthKey: "2027-01", plannedValue: 40 });
    recordCaptureLog({ rowId: id, monthKey: "2027-01", date: "2027-01-06", concept: "LUZ", amount: -40 });
  });
  await cargar(page, [LUZ], "Mediolanum");
  await responder(page, /Es otro/);
  await v2(page).getByRole("button", { name: "Es la misma" }).click();
  await importar(page);
  expect(await page.evaluate(() => baseData.transactions.filter((t) => /LUZ REPX/.test(t.movement)).map((t) => `${t.account} ${movementMappings[transactionIdentity(t)]?.rowKey || "-"}`).sort())).toEqual(["CaixaBank -", "Mediolanum expense|anotada-ficticia"]);
});

test("ninguna pregunta oculta bloquea: captura distinta que ya estaba, y «solo uno» con un parecido de otro día", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  await page.evaluate(() => { baseData = { ...baseData, transactions: [...baseData.transactions, { date: "2027-01-05", valueDate: "2027-01-05", month: "2027-01", movement: "Cafeteria repx", details: "Creado desde la barra", amount: -3.2, balance: null, category: "", source: "manual-quick-capture" }] }; });
  await cargar(page, [CAFE]);
  await v2(page).getByRole("button", { name: "Son distintas" }).click();
  await importar(page);
  await cargar(page, [CAFE]);
  await responder(page, /Es el mismo/);
  await v2(page).getByRole("button", { name: "Son distintas" }).click();
  await expect(boton(page)).toBeEnabled();

  await cargar(page, [["09/01/2027", "GIMNASIO REPX", "-24,50"]]);
  await importar(page);
  const otroDia = ["10/01/2027", "GIMNASIO REPX", "-24,50"];
  await cargar(page, [otroDia, otroDia]);
  await tarjeta(page, "identicos").getByRole("radio", { name: /Guardar solo uno/ }).check();
  await v2(page).getByRole("button", { name: "Son distintos" }).click();
  await expect(boton(page)).toHaveText("Importar 1 movimiento");
  await expect(boton(page)).toBeEnabled();
});

test("si el propio banco ya tiene el suyo, el del otro no se toca ni explica nada, con y sin saldo", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const BIZUM = ["05/01/2027", "BIZUM REPX", "-10,00", "90,00"];
  await cargar(page, [BIZUM], "CaixaBank", true);
  await importar(page);
  await cargar(page, [BIZUM], "Mediolanum", true);
  await responder(page, /Es otro/);
  await importar(page);
  // Cargo, devolución y el mismo cargo otra vez: el tercero deja el mismo saldo que el primero y es nuevo.
  await cargar(page, [BIZUM, ["05/01/2027", "DEVOLUCION REPX", "10,00", "100,00"], BIZUM], "CaixaBank", true);
  await expect(tarjeta(page, "dudosas")).toHaveCount(0);
  await importar(page);
  expect(await guardados(page)).toEqual(["BIZUM CaixaBank 1", "BIZUM CaixaBank 3", "BIZUM Mediolanum 2", "DEVOLUCION CaixaBank 1"]);

  await cargar(page, [LUZ]);
  await importar(page);
  await cargar(page, [LUZ], "Mediolanum");
  await responder(page, /Es otro/);
  await importar(page);
  await cargar(page, [LUZ, LUZ], "Mediolanum");
  await expect(tarjeta(page, "dudosas")).toContainText("Se añade solo el que sobra: -40");
  await responder(page, /Son los mismos/);
  await importar(page);
  expect((await guardados(page)).filter((t) => /LUZ/.test(t))).toEqual(["LUZ CaixaBank 1", "LUZ Mediolanum 2", "LUZ Mediolanum 3"]);
});

test("volver a importar sin elegir cuenta no borra la que tenía", async ({ page }) => {
  await abrir(page);
  await cargar(page, [[...LUZ, "960,00"]], "CaixaBank", true);
  await importar(page);
  await cargar(page, [[...LUZ, "960,00"]], "", true);
  await importar(page);
  expect(await guardados(page)).toEqual(["LUZ CaixaBank 1"]);
});

test("repetir el mismo fichero con la misma respuesta no añade nada", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  await cargar(page, [LUZ]);
  await importar(page);
  for (let vez = 0; vez < 3; vez += 1) {
    await cargar(page, [LUZ, LUZ], "Mediolanum");
    await responder(page, /Son los mismos/);
    await importar(page);
    expect(await guardados(page), `vez ${vez + 1}`).toEqual(["LUZ Mediolanum 1", "LUZ Mediolanum 2"]);
  }
});

test("«Es otro» respecto al de otro banco se compara además con los parecidos del propio", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  await cargar(page, [[...CAFE, "100,00"]], "Mediolanum", true);
  await importar(page);
  await cargar(page, [CAFE]);
  await v2(page).getByRole("button", { name: "No es duplicado" }).click();
  await importar(page);
  await cargar(page, [CAFE], "Mediolanum");
  await responder(page, /Es otro/);
  await expect(boton(page), "se pregunta por el parecido: ni se descarta solo ni entra sin contestar").toBeDisabled();
  await v2(page).getByRole("button", { name: "Es duplicado" }).click();
  await expect(boton(page)).toHaveText("Importar 0 movimientos");
  await v2(page).getByRole("button", { name: "No es duplicado" }).click();
  await expect(boton(page)).toHaveText("Importar 1 movimiento");
  await expect(boton(page)).toBeEnabled();
});

test("una fila que sobra y se parece a otra de otro día no se importa sin contestar", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  await cargar(page, [["04/01/2027", "CAFETERIA REPX", "-3,20"], CAFE]);
  await importar(page);
  await cargar(page, [CAFE, CAFE]);
  await responder(page, /Son los mismos/);
  await expect(boton(page)).toBeDisabled();
  await v2(page).getByRole("button", { name: "Son distintos" }).click();
  await expect(boton(page)).toHaveText("Importar 1 movimiento nuevo");
  await expect(boton(page)).toBeEnabled();
});

test("cambiar la cuenta vuelve a preguntar", async ({ page }) => {
  await abrir(page);
  await cargar(page, [LUZ]);
  await importar(page);
  await cargar(page, [LUZ], "Mediolanum");
  await responder(page, /Es otro/);
  await expect(boton(page)).toBeEnabled();
  await page.selectOption("#importarV2Cuenta", "CaixaBank");
  await expect(boton(page)).toBeDisabled();
});

test("un Excel con un cargo sin concepto y una fila TOTAL: entra el cargo, con aviso, y el total no", async ({ page }) => {
  const XLSX = require("../vendor/xlsx.full.min.js");
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([["Fecha", "Movimiento", "Más datos", "Importe", "Saldo"], ["05/01/2027", "LUZ REPX", "", -40, 960], ["06/01/2027", "", "", -30, 930], ["TOTAL 2027", "", "", -70, ""], ["Fecha", "Movimiento", "Más datos", "Importe", "Saldo"], ["TOTAL", "SUMA REPX", "", -70, ""]]), "Hoja1");
  const errores = await abrir(page);
  await page.setInputFiles("#registrarImportFileInput", { name: "ficticio.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from(XLSX.write(libro, { type: "array", bookType: "xlsx" })) });
  await expect(v2(page)).toContainText("1 fila sin concepto: se importa como «(sin concepto)»; el importe es real.");
  await expect(v2(page)).toContainText("2 filas con fecha no reconocida: no se importan («TOTAL 2027 · (sin concepto)");
  await page.selectOption("#importarV2Cuenta", "CaixaBank");
  await expect(boton(page)).toContainText("Importar 2 movimientos");
  await importar(page);
  expect(await page.evaluate(() => baseData.transactions.filter((t) => t.date.startsWith("2027-01")).map((t) => `${t.movement} ${t.amount}`).sort())).toEqual(["(sin concepto) -30", "LUZ REPX -40"]);
  expect(errores).toEqual([]);
});

test("un Excel en el que ninguna fecha se reconoce lo dice y no rompe nada", async ({ page }) => {
  const XLSX = require("../vendor/xlsx.full.min.js");
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([["Fecha", "Movimiento", "Importe", "Saldo"], ["32/01/2027", "LUZ REPX", -40, 960]]), "Hoja1");
  const errores = await abrir(page);
  await page.setInputFiles("#registrarImportFileInput", { name: "ficticio.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from(XLSX.write(libro, { type: "array", bookType: "xlsx" })) });
  await expect(page.getByText("1 fila con fecha no reconocida: no se importa («32/01/2027 · LUZ REPX").filter({ visible: true }).first()).toBeVisible();
  expect(errores).toEqual([]);
});

test("un cargo que se guardó con el día y el mes cambiados: al reimportarlo se pregunta, no se duplica en silencio", async ({ page }) => {
  await abrir(page);
  await cargar(page, [["01/05/2027", "LUZ REPX", "-40,00", "960,00"]], "CaixaBank", true);
  await importar(page);
  await cargar(page, [["05/01/2027", "LUZ REPX", "-40,00", "960,00"]], "CaixaBank", true);
  await expect(v2(page)).toContainText("¿Duplicado de");
  await expect(boton(page)).toBeDisabled();
  await cargar(page, [["05/01/2027", "LUZ REPX", "-40,00", "920,00"]], "CaixaBank", true);
  await expect(boton(page), "con otro saldo es otro cargo").toBeEnabled();
});
