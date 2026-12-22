"use strict";
// Dos cargos idénticos conviven si el segundo lleva `ocurrencia` (docs/CARGOS_IDENTICOS.md), con la app real. Datos INVENTADOS.
const { test, expect } = require("@playwright/test");
const listo = (page) => page.waitForFunction(() => typeof mergeTransactions === "function" && canonicalDailyEngineRuns.active?.rows?.length);
const leer = (page) => page.evaluate(() => {
  const filas = baseData.transactions.filter((t) => /IDENTICO/.test(t.movement));
  return {
    filas: filas.map((t) => t.ocurrencia || 1).sort(),
    recibos: filas.map((t) => receiptAttachments[transactionIdentity(t)]?.inboxItemId || "").sort(),
    partidas: new Set(filas.map((t) => mappingForMovement(t) && seriesKeyForRow(mappingForMovement(t).row))).size,
    libro: canonicalLedgerSnapshot?.entries.filter((e) => /IDENTICO/.test(e.movement)).map((e) => Boolean(e.duplicateOf)) ?? null,
  };
});

test("cada uno con su recibo y su partida; siguen al recargar y al restaurar, y repetir la entrada no los duplica", async ({ page }) => {
  await page.goto("/index.html");
  await listo(page);
  const real = await page.evaluate(() => {
    const fila = { date: "2026-12-10", valueDate: "2026-12-10", month: "2026-12", movement: "CAFE IDENTICO FICTICIO", details: "", amount: -3.2, balance: null, account: "CaixaBank" };
    const dos = [fila, { ...fila, ocurrencia: 2 }];
    baseData = baseWithMovementRollups({ ...baseData, transactions: mergeTransactions(baseData.transactions, dos) }, new Date().toISOString());
    const [a, b] = availableSeriesRows("expense");
    dos.forEach((t, i) => {
      receiptAttachments[transactionIdentity(t)] = { inboxItemId: `recibo-${i + 1}` };
      movementMappings[transactionIdentity(t)] = { kind: "expense", rowKey: seriesKeyForRow([a, b][i]), updatedAt: "2026-12-10T09:00:00.000Z" };
    });
    applyMovementMappingsToActuals();
    saveWorkbookOverride();
    saveMovementMappings();
    saveLocalSnapshot();
    refreshAllSectionsAfterDataChange();
    globalThis.dosFicticios = dos;
    return [transactionIdentity(dos[0]).includes("#"), transactionIdentity(dos[1]).endsWith("|#2")];
  });
  expect(real).toEqual([false, true]);
  const esperado = { filas: [1, 2], recibos: ["recibo-1", "recibo-2"], partidas: 2, libro: [false, false] };
  await expect.poll(() => leer(page)).toEqual(esperado);

  await page.evaluate(() => { baseData = { ...baseData, transactions: mergeTransactions(baseData.transactions, dosFicticios) }; });
  expect((await leer(page)).filas, "la misma entrada otra vez").toEqual([1, 2]);

  await page.reload();
  await listo(page);
  await expect.poll(() => leer(page)).toEqual(esperado);
  await page.evaluate(() => {
    const copia = JSON.parse(JSON.stringify(appStatePayload()));
    baseData.transactions = [];
    applyPersistedPayload(copia);
    refreshAllSectionsAfterDataChange();
  });
  await expect.poll(() => leer(page)).toEqual(esperado);
});
