// Al deshacer una importación hecha antes de corregir la foto «antes», se avisa; con las nuevas, no. Datos ficticios.
const { test, expect } = require("@playwright/test");

const AVISO = "Esta importación se guardó con una versión anterior. Al deshacerla, algunos importes reales podrían no volver a su valor anterior. Guarda una copia antes de continuar.";

const abrir = async (page) => {
  await page.goto("/index.html#registrar");
  await page.waitForFunction(() => typeof undoLastImportBatch === "function" && canonicalDailyEngineRuns.active?.rows?.length);
  await page.waitForTimeout(1000);
};
const crear = (page, antigua) => page.evaluate((vieja) => {
  const lote = window.FinanceCanonicalE5.createImportBatch(structuredClone(appStatePayload({ includeCanonical: false })), {}, { sourceLabel: "ZZFICTICIO", recordCount: 1 });
  if (vieja) delete lote.fotoSeparada; // así las guardaban las versiones anteriores
  importBatches.push(lote);
  saveLocalSnapshot();
}, antigua);

for (const antigua of [true, false]) test(`${antigua ? "importación antigua: avisa" : "importación nueva: no avisa"}, también al recargar, y se puede deshacer @safari`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page);
  await crear(page, antigua);
  await page.waitForTimeout(500);
  await page.reload();
  await abrir(page);
  const estado = () => page.evaluate(() => importBatches.at(-1).status);
  const mensaje = page.locator("#operationConfirmMessage"), dialogo = page.locator("#operationConfirmDialog");
  await page.evaluate(() => { void undoLastImportBatch(); });
  await expect(dialogo).toBeVisible();
  await expect(mensaje).toContainText("Se restaurará el estado anterior al lote de 1 registro");
  if (antigua) await expect(mensaje).toContainText(AVISO); else await expect(mensaje).not.toContainText("versión anterior");
  expect(await dialogo.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
  if (process.env.FOTO && antigua) await page.screenshot({ path: process.env.FOTO });
  await page.keyboard.press("Escape");
  await expect(dialogo).toBeHidden();
  expect(await estado()).toBe("applied");
  await page.evaluate(() => { void undoLastImportBatch(); });
  await page.locator("#operationConfirmSubmit").click();
  await expect.poll(estado).toBe("undone");
});
