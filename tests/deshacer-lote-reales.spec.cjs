const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Deshacer un lote devuelve también los importes reales (28/12/2026). La foto de antes compartía los reales con los datos vivos y cambiaba con ellos: el lote se iba y el real se quedaba. Datos INVENTADOS.
const VIAS = ["tabla pegada", "ticket o captura", "asistente de extractos"];

for (const via of VIAS) {
  test(`${via}: al deshacer, los reales y lo ya aplicado del banco vuelven al céntimo, también al recargar @safari`, async ({ page }) => {
    const listo = () => page.waitForFunction(() => typeof processDataRecords === "function" && canonicalDailyEngineRuns.active?.rows?.length);
    await page.goto("/index.html#registrar");
    await listo();
    await page.waitForTimeout(1200);
    const foto = () => page.evaluate(() => [expenseActuals, incomeActuals, movementMappings].map((x) => JSON.parse(JSON.stringify(x))));
    // Un real anotado a mano en esa partida: lo del banco se le suma y, al deshacer, tiene que quedar el de antes.
    const { mes, clave } = await page.evaluate(() => {
      const month = baseData.monthlyPlanning.months.at(-2);
      const row = planningSectionsForMonth("expense", month).flatMap((s) => s.rows)[0];
      const t = { movement: "ZZCOMERCIO", details: "", amount: -7.77, date: `${month.key}-05`, month: month.key };
      expenseActuals[actualKeyForRow(row, month)] = 0.1;
      saveExpenseActuals();
      movementMappings[movementMappingKey(t)] = { kind: "expense", rowKey: seriesKeyForRow(row), label: "x", updatedAt: "2026-12-01" };
      saveMovementMappings();
      saveLocalSnapshot();
      return { mes: month.key, clave: actualKeyForRow(row, month) };
    });
    const antes = await foto();
    expect(antes[0][clave]).toBe(0.1);
    await page.evaluate(async ([cual, mesClave]) => {
      const t = { date: `${mesClave}-05`, valueDate: `${mesClave}-05`, month: mesClave, movement: "ZZCOMERCIO", details: "", amount: -7.77, balance: null, category: "" };
      if (cual === "tabla pegada") processDataRecords(parseTabularText(`tipo;mes;bloque;concepto;previsto;real\ngasto;${mesClave};GASTOS FIJOS;ZZFICTICIO;10,10;0,30`), "lote pegado");
      else if (cual === "ticket o captura") {
        pendingE11bApply = { imported: [t], inboxItem: addE11bInboxItem({ source: "manual-quick-capture", sourceLabel: "Ficticia", rows: [t], comparison: { valid: true, additions: [t], changes: [], duplicates: [], removals: [] } }) };
        applyStagedMovementImport();
      } else datosImportarApply({ rows: [{ transaction: t }], fileMeta: { fileName: "ficticio.csv", sourceLabel: "ficticio.csv", hash: "ficticio", bankAccount: "" }, inboxItem: null, balanceOffer: false }, { motivo: "Prueba" });
    }, [via, mes]);
    expect((await foto())[0], "el lote cambia algún real").not.toEqual(antes[0]);
    await page.evaluate(async () => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); await undoLastImportBatch(); });
    expect(await page.evaluate(() => importBatches.map((l) => l.status))).toEqual(["undone"]);
    expect(await foto()).toEqual(antes);
    await page.waitForTimeout(500);
    await page.reload();
    await listo();
    expect(await foto(), "tras recargar").toEqual(antes);
  });
}

test("libro Excel completo: al deshacer vuelven los movimientos, los reales y los ajustes, también al recargar @safari", async ({ page }) => {
  const listo = () => page.waitForFunction(() => typeof applyImportedWorkbookData === "function" && canonicalDailyEngineRuns.active?.rows?.length);
  await page.goto("/index.html#registrar");
  await listo();
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const month = baseData.monthlyPlanning.months.at(-2);
    expenseActuals[actualKeyForRow(planningSectionsForMonth("expense", month).flatMap((s) => s.rows)[0], month)] = 0.1;
    saveExpenseActuals();
    scenarioSettings.initialSavings = 12.34;
    if (baseData.metadata.sourceWorkbookStatus !== "Leído desde la app") refreshMovementRollups();
    saveWorkbookOverride();
    saveLocalSnapshot();
  });
  const foto = () => page.evaluate(() => JSON.parse(JSON.stringify([expenseActuals, incomeActuals, scenarioSettings.initialSavings, (baseData.transactions || []).map((t) => [t.date, t.movement, t.amount])])));
  const antes = await foto();
  await page.evaluate(() => {
    const libro = structuredClone(baseData);
    libro.transactions = [...(libro.transactions || []), { date: "2027-01-05", valueDate: "2027-01-05", month: "2027-01", movement: "ZZFICTICIO", details: "", amount: -12.34, balance: null, category: "" }];
    applyImportedWorkbookData(libro, "libro ficticio.xlsx");
  });
  expect((await foto())[3]).toHaveLength(antes[3].length + 1);
  await page.evaluate(async () => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); await undoLastImportBatch(); });
  expect(await foto()).toEqual(antes);
  await page.waitForTimeout(500);
  await page.reload();
  await listo();
  expect(await foto(), "tras recargar").toEqual(antes);
});
