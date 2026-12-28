const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Las demás entradas que incorporan datos guardan todo o nada, como el asistente de extractos (28/12/2026, #975; docs/IMPORTACION_APARTE.md). Datos INVENTADOS.
const NO_GUARDADO = "No se ha podido guardar en este dispositivo. No se ha aplicado ningún cambio. Vuelve a intentarlo.";
const listo = (page) => page.waitForFunction(() => typeof processDataRecords === "function" && canonicalDailyEngineRuns.active?.rows?.length);
const LOTE = "tipo;mes;bloque;concepto;previsto;real\ngasto;2027-03;GASTOS FIJOS;ZZFICTICIO;10,10;0,30\ngasto;2027-04;GASTOS FIJOS;ZZFICTICIO;0,20;\nproyecto;2027-05;;ZZPROYECTO;;100,05";

/** Cada entrada: cómo se prepara, qué botón la confirma, y cuánto tiene que quedar (registros y total al céntimo). */
const ENTRADAS = {
  "tabla pegada": {
    boton: "#confirmRegistrarBatchImport", queda: { movimientos: [0, 0], filas: [2, 1030], proyectos: [1, 10005], reales: [1, 30], lotes: 1, recibos: 1 },
    preparar: (page) => page.evaluate((texto) => stageE7Import(parseTabularText(texto), "lote pegado", "registrar"), LOTE),
  },
  "libro Excel": {
    boton: "#confirmRegistrarBatchWorkbook", queda: { movimientos: [2, -1264], filas: [0, 0], proyectos: [0, 0], reales: [0, 0], lotes: 1, recibos: 1 },
    preparar: (page) => page.evaluate(() => {
      const libro = structuredClone(baseData);
      const uno = (amount, date) => ({ date, valueDate: date, movement: "ZZFICTICIO", details: "", amount, balance: null, category: "" });
      libro.transactions = [...(libro.transactions || []), uno(-12.34, "2027-01-05"), uno(-0.3, "2027-01-06")];
      stageE7Workbook(libro, "libro ficticio.xlsx", "registrar");
    }),
  },
  "foto de un ticket": {
    boton: "#receiptCaptureConfirm", queda: { movimientos: [1, -1234], filas: [0, 0], proyectos: [0, 0], reales: [0, 0], lotes: 1, recibos: 1 },
    preparar: (page) => page.evaluate(() => {
      const file = new File([new Uint8Array([1, 2, 3])], "ticket.jpg", { type: "image/jpeg" });
      const leido = (value) => ({ calculable: true, value });
      receiptCaptureDraft = { file, previewUrl: URL.createObjectURL(file) };
      renderReceiptCaptureReview({ amount: leido(12.34), date: leido("2027-01-05"), merchant: leido("ZZFICTICIO") });
    }),
  },
  "captura rápida": {
    boton: "[data-e17-create-movement]", queda: { movimientos: [1, -1234], filas: [0, 0], proyectos: [0, 0], reales: [0, 0], lotes: 1, recibos: 1 },
    preparar: (page) => page.evaluate(() => {
      openE17Dialog("launcher");
      if (!qs("e17LauncherDialog").open) qs("e17LauncherDialog").showModal();
      qs("e17LauncherResults").innerHTML = e17QuickCaptureHtml({ amount: 12.34, concept: "ZZFICTICIO", kind: "expense", date: isoLocalDate(new Date()) });
    }),
  },
};
const ver = (page) => page.evaluate(() => {
  const suma = (lista, importe) => [lista.length, Math.round(lista.reduce((t, x) => t + importe(x) * 100, 0))];
  const filas = customPlanningRows.filter((r) => r.label === "ZZFICTICIO");
  return {
    movimientos: suma((baseData.transactions || []).filter((t) => t.movement === "ZZFICTICIO"), (t) => t.amount), filas: suma(filas, (r) => r.plannedValue),
    proyectos: suma(projects.filter((p) => p.name === "ZZPROYECTO"), (p) => p.amount),
    reales: suma(Object.entries(expenseActuals).filter(([k]) => filas.some((r) => k === actualKeyForRow(r, { key: r.monthKey }))), ([, v]) => Number(v)),
    lotes: importBatches.filter((l) => l.status === "applied").length, recibos: updateReceipts.length,
  };
});
const NADA = { movimientos: [0, 0], filas: [0, 0], proyectos: [0, 0], reales: [0, 0], lotes: 0, recibos: 0 };
const abrir = async (page) => { await page.goto("/index.html#registrar"); await listo(page); await page.waitForTimeout(1500); };
/** Falla la escritura número `n` de una clave de datos. 0: se cuentan. */
const fallarEn = (page, n) => page.evaluate((cual) => {
  window.__poner ||= Storage.prototype.setItem;
  window.__van = 0;
  Storage.prototype.setItem = function escribir(clave, valor) {
    if (!/^(guardado-en-curso|prueba-de-sitio)$/.test(clave) && (window.__van += 1) === cual) throw new DOMException("lleno", "QuotaExceededError");
    return window.__poner.call(this, clave, valor);
  };
}, n);
const reparar = (page) => page.evaluate(() => { Storage.prototype.setItem = window.__poner; });
const foto = (page) => page.evaluate(() => JSON.stringify([Object.entries({ ...localStorage }).filter(([k]) => !/^(finance-e18-local-health|guardado-en-curso)/.test(k)).sort(), baseData, importBatches, dataInbox, updateReceipts, customPlanningRows, projects, expenseActuals, state, scenarioSettings, currentScenario]));
const pulsar = (page, boton) => page.evaluate((b) => document.querySelector(b).click(), boton);
const aviso = (page) => page.locator("[data-guardar-fallo]");

for (const [nombre, { preparar, boton, queda }] of Object.entries(ENTRADAS)) {
  test(`${nombre}: falle la escritura que falle no cambia nada; al repetir se guarda una vez, y sigue al recargar @safari`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page);
    await preparar(page);
    await page.waitForTimeout(800);
    const antes = await foto(page);
    let n = 1;
    for (; n < 40; n += 1) {
      await fallarEn(page, n);
      await pulsar(page, boton);
      await page.waitForFunction(() => !FinanceImportarAparte.todoONada.ocupada);
      await reparar(page);
      if (!(await aviso(page).count())) break;
      expect(await foto(page), `escritura ${n}`).toBe(antes);
      await expect(aviso(page)).toHaveCount(1);
      await expect(aviso(page)).toContainText(NO_GUARDADO);
      await expect(aviso(page)).toHaveAttribute("role", "alert");
    }
    expect(n, "escrituras que se han hecho fallar").toBeGreaterThan(4);
    expect(await ver(page)).toEqual(queda);
    await page.waitForTimeout(800);
    await page.reload();
    await listo(page);
    expect(await ver(page), "tras recargar").toEqual(queda);
    expect(errores).toEqual([]);
  });
}

test("pulsar dos veces guarda una; cancelar mientras espera su turno no guarda; lo incorporado se puede deshacer entero", async ({ page }) => {
  test.setTimeout(120000);
  const { preparar, boton, queda } = ENTRADAS["tabla pegada"];
  const reales = () => page.evaluate(() => JSON.stringify(expenseActuals));
  await abrir(page);
  const realesAntes = await reales();
  await preparar(page);
  await page.evaluate((b) => { document.querySelector(b).click(); qs("cancelRegistrarBatchImport").click(); }, boton);
  await page.waitForFunction(() => !FinanceImportarAparte.todoONada.ocupada);
  expect(await ver(page)).toEqual(NADA);
  await expect(aviso(page)).toHaveCount(0);
  await preparar(page);
  await page.evaluate((b) => { const x = document.querySelector(b); x.click(); x.click(); }, boton);
  await page.waitForFunction(() => !FinanceImportarAparte.todoONada.ocupada);
  expect(await ver(page)).toEqual(queda);
  await expect(aviso(page)).toHaveCount(0);
  await page.evaluate(async () => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); await undoLastImportBatch(); });
  const { movimientos, filas, proyectos, lotes } = await ver(page);
  expect(await reales()).toBe(realesAntes);
  expect({ movimientos, filas, proyectos, lotes }).toEqual({ movimientos: [0, 0], filas: [0, 0], proyectos: [0, 0], lotes: 0 });
});

test("el alta a mano que no se puede guardar conserva lo escrito", async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => { qs("manualDataLabel").value = "ZZFICTICIO"; qs("manualDataPlanned").value = "10,10"; });
  await page.waitForTimeout(500);
  const antes = await foto(page);
  await fallarEn(page, 1);
  await pulsar(page, "#addManualData");
  await expect(aviso(page)).toContainText(NO_GUARDADO);
  await reparar(page);
  expect([await foto(page), await page.inputValue("#manualDataLabel"), await page.inputValue("#manualDataPlanned")]).toEqual([antes, "ZZFICTICIO", "10,10"]);
  await pulsar(page, "#addManualData");
  await expect.poll(async () => (await ver(page)).filas).toEqual([1, 1010]);
  await expect(page.locator("#manualDataLabel")).toHaveValue("");
  await expect(aviso(page)).toHaveCount(0);
});

/** El turno no llega hasta soltarlo: así lo que se hace mientras tanto no depende del reloj. */
const retener = (page) => page.evaluate(() => {
  const esperar = window.setTimeout;
  window.setTimeout = (hacer, ms, ...resto) => {
    if (ms !== 120) return esperar(hacer, ms, ...resto);
    window.__soltar = () => { window.setTimeout = esperar; hacer(); };
    return 0;
  };
});
const soltar = async (page) => {
  await page.evaluate(() => window.__soltar());
  await page.waitForFunction(() => !FinanceImportarAparte.todoONada.ocupada);
};

test("alta a mano: lo que se escribe mientras la primera espera su turno no se borra y se guarda después, una vez @safari", async ({ page }) => {
  await abrir(page);
  const escribir = (concepto, previsto) => page.evaluate(([c, p]) => { qs("manualDataLabel").value = c; qs("manualDataPlanned").value = p; }, [concepto, previsto]);
  const campos = () => page.evaluate(() => [qs("manualDataLabel").value, qs("manualDataPlanned").value]);
  const guardadas = () => page.evaluate(() => customPlanningRows.filter((r) => /^ZZ/.test(r.label)).map((r) => [r.label, r.plannedValue]).sort()); // al recargar, el estado canónico las ordena por su cuenta
  await escribir("ZZFICTICIO", "10,10");
  await retener(page);
  await pulsar(page, "#addManualData");
  await page.waitForFunction(() => window.__soltar);
  await escribir("ZZSEGUNDO", "22,22");
  await soltar(page);
  expect([await guardadas(), await campos()]).toEqual([[["ZZFICTICIO", 10.1]], ["ZZSEGUNDO", "22,22"]]);
  await pulsar(page, "#addManualData");
  await page.waitForFunction(() => !FinanceImportarAparte.todoONada.ocupada);
  const las2 = [["ZZFICTICIO", 10.1], ["ZZSEGUNDO", 22.22]];
  expect([await guardadas(), await campos()]).toEqual([las2, ["", ""]]);
  await page.waitForTimeout(500);
  await page.reload();
  await listo(page);
  expect(await guardadas()).toEqual(las2);
});

test("foto de un ticket: no se puede editar mientras espera; si falla, se vuelve a poder con lo escrito, y descartar no guarda @safari", async ({ page }) => {
  const { preparar, boton, queda } = ENTRADAS["foto de un ticket"];
  await abrir(page);
  await preparar(page);
  await page.waitForTimeout(500);
  const campos = () => page.evaluate(() => ["receiptCaptureAmount", "receiptCaptureDate", "receiptCaptureMerchant"].map((id) => [qs(id).value, qs(id).disabled]));
  const libres = await campos();
  expect(libres.map(([, d]) => d)).toEqual([false, false, false]);
  const empezar = async () => { await retener(page); await page.evaluate(() => { window.__soltar = null; }); await pulsar(page, boton); await page.waitForFunction(() => window.__soltar); };
  await empezar();
  expect((await campos()).map(([, d]) => d)).toEqual([true, true, true]);
  await fallarEn(page, 1);
  await soltar(page);
  await reparar(page);
  await expect(aviso(page)).toContainText(NO_GUARDADO);
  expect([await campos(), await ver(page)]).toEqual([libres, NADA]);
  await pulsar(page, boton);
  await page.waitForFunction(() => !FinanceImportarAparte.todoONada.ocupada);
  expect(await ver(page)).toEqual(queda);
  await preparar(page);
  await empezar();
  await page.evaluate(() => qs("receiptCaptureCancel").click());
  await soltar(page);
  expect(await ver(page), "descartada mientras esperaba").toEqual(queda);
});
