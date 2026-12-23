const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Integridad de la importación · diagnóstico (22/12/2026, docs/IMPORTACION_IDENTIDAD_DIAGNOSTICO.md): el recorrido real, del fichero a la copia. Extractos
// y cuentas FICTICIOS. Describe el comportamiento actual, no lo aprueba.
const CSV = (filas) => `Fecha;Concepto;Importe\n${filas.map((f) => f.join(";")).join("\n")}\n`;
const IGUAL = ["05/01/2027", "RECIBO IGUAL PV8", "-50,00"];
const listo = (page) => page.waitForFunction(() => typeof datosImportarApply === "function" && canonicalDailyEngineRuns.active?.rows?.length);

async function abrir(page) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date(2027, 0, 10, 9, 0, 0) });
  await page.goto("/index.html?v3=1#registrar");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await listo(page);
  await page.click('[data-registrar-tab="import"]');
  const boton = page.locator("#importarV2 [data-imp-v2-clasico]");
  await boton.or(page.locator("#registrarImportSteps")).first().waitFor({ timeout: 15000 });
  if ((await boton.isVisible()) && (await boton.getAttribute("aria-expanded")) !== "true") await boton.click();
  return errores;
}
// Fichero y cuenta por la pantalla; la confirmación, con la misma función que usa «Incorporar».
async function importar(page, nombre, cuenta, filas) {
  await page.setInputFiles("#registrarImportFileInput", { name: nombre, mimeType: "text/csv", buffer: Buffer.from(CSV(filas)) });
  await page.selectOption("#registrarImportAccount", cuenta);
  return page.evaluate(() => {
    const avisos = datosImportarSession.rows.filter((row) => row.duplicates.length).length;
    const r = datosImportarApply(datosImportarSession, { motivo: "Prueba ficticia" });
    datosImportarSession = null;
    renderDatosImportar();
    return { avisos, nuevos: r.nuevos, yaEstaban: r.yaEstaban };
  });
}
const leer = (page) => page.evaluate(() => {
  const filas = baseData.transactions.filter((t) => /PV8/.test(t.movement));
  return {
    filas: filas.map((t) => `${t.movement} · ${t.account || "-"} · ${t.amount}`).sort(),
    libro: canonicalLedgerSnapshot?.entries.filter((e) => /PV8/.test(e.movement)).map((e) => `${e.movement} · ${e.accountId} · ${e.signedAmount}`).sort() ?? null, // null: aún sin recalcular
    recibos: filas.map((t) => receiptAttachments[transactionIdentity(t)]?.inboxItemId || ""),
    partidas: filas.map((t) => mappingForMovement(t)?.source || ""),
  };
});

test("el mismo cargo en dos bancos: queda uno, sin preguntar, y hereda el recibo y la partida del otro; recargar y restaurar no lo recuperan, deshacer sí", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await abrir(page);
  expect(await importar(page, "banco-a.csv", "CaixaBank", [IGUAL])).toEqual({ avisos: 0, nuevos: 1, yaEstaban: 0 });
  // Un recibo y una partida puestos SOLO al cargo del primer banco.
  await page.evaluate(() => {
    const fila = baseData.transactions.find((t) => /PV8/.test(t.movement));
    receiptAttachments[transactionIdentity(fila)] = { inboxItemId: "recibo-ficticio-a" };
    movementMappings[transactionIdentity(fila)] = { kind: "expense", rowKey: seriesKeyForRow(availableSeriesRows("expense")[0]), updatedAt: "2027-01-10T09:00:00.000Z" };
    saveMovementMappings();
    saveLocalSnapshot();
  });
  const primero = await leer(page);
  expect(primero.filas).toEqual(["RECIBO IGUAL PV8 · CaixaBank · -50"]);

  expect(await importar(page, "banco-b.csv", "Mediolanum", [IGUAL]), "ni avisa: dice que ya estaba").toEqual({ avisos: 0, nuevos: 0, yaEstaban: 1 });
  // El libro se recalcula unas décimas después de importar: se espera a que llegue al valor exacto, no a que cambie.
  await expect.poll(async () => (await leer(page)).libro).toEqual(["RECIBO IGUAL PV8 · mediolanum · -50"]);
  const segundo = await leer(page);
  expect(segundo).toEqual({ filas: ["RECIBO IGUAL PV8 · Mediolanum · -50"], libro: ["RECIBO IGUAL PV8 · mediolanum · -50"], recibos: ["recibo-ficticio-a"], partidas: ["single"] });

  await page.reload();
  await listo(page);
  await expect.poll(() => leer(page)).toEqual(segundo);
  await page.evaluate(() => {
    const copia = JSON.parse(JSON.stringify(appStatePayload()));
    baseData.transactions = [];
    applyPersistedPayload(copia);
    refreshAllSectionsAfterDataChange();
  });
  await expect.poll(() => leer(page), "la copia lleva lo que quedó").toEqual(segundo);

  // El lote guarda el estado anterior: es la única vía que devuelve el cargo del primer banco.
  await page.evaluate(() => {
    applyPersistedPayload(FinanceCanonicalE5.undoImportBatch(appStatePayload({ includeCanonical: false }), importBatches.at(-1).id, { reason: "Prueba ficticia" }));
    refreshAllSectionsAfterDataChange();
  });
  expect((await leer(page)).filas).toEqual(primero.filas);
  expect(errores).toEqual([]);
});

test("dos cargos idénticos en el mismo extracto sin saldo: entran dos y se guardan los dos", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await abrir(page);
  expect(await importar(page, "banco-a.csv", "CaixaBank", [IGUAL, IGUAL])).toEqual({ avisos: 0, nuevos: 2, yaEstaban: 0 });
  expect((await leer(page)).filas).toEqual(["RECIBO IGUAL PV8 · CaixaBank · -50", "RECIBO IGUAL PV8 · CaixaBank · -50"]);
  expect(errores).toEqual([]);
});
