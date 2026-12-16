const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// N141 (15/12/2026; solo con ?v3=1) · Registrar › Importar extracto: si el fichero no se parece al último extracto importado de la MISMA cuenta
// (le falta una columna, p. ej. la fecha valor), una banda ámbar lo dice en el paso 1. Sin la bandera, nada. Ficheros FICTICIOS.
const COMPLETO = "Fecha;Fecha valor;Concepto;Importe;Saldo\n03/04/2026;04/04/2026;RECIBO A;-10,00;90,00\n05/06/2026;05/06/2026;NOMINA B;1.000,00;1.090,00\n";
const SIN_VALOR = "Fecha;Concepto;Importe;Saldo\n03/04/2026;RECIBO A;-10,00;90,00\n05/06/2026;NOMINA B;1.000,00;1.090,00\n";

async function abrirAsistenteDeSiempre(page) {
  const boton = page.locator("#importarV2 [data-imp-v2-clasico]");
  await boton.or(page.locator("#registrarImportSteps")).first().waitFor({ timeout: 15000 });
  if ((await boton.isVisible()) && (await boton.getAttribute("aria-expanded")) !== "true") await boton.click();
}
const abrir = async (page, url) => {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.click('[data-registrar-tab="import"]');
  await abrirAsistenteDeSiempre(page);
  await expect(page.locator("#registrarImportFileInput")).toBeAttached({ timeout: 15000 });
};
const subir = (page, name, text) => page.setInputFiles("#registrarImportFileInput", { name, mimeType: "text/csv", buffer: Buffer.from(text) });

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`la banda avisa de lo que falta respecto al último extracto de la cuenta, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize(viewport);
    await abrir(page, "/index.html?v3=1#registrar");
    // Primer extracto de CaixaBank: se lee, se elige la cuenta y se recuerda al importar (se simula el cierre llamando a la función que usa «Incorporar»).
    await subir(page, "caixa-1.csv", COMPLETO);
    await page.selectOption("#registrarImportAccount", "CaixaBank");
    await expect(page.locator('[data-parecido="primero"]')).toContainText("Primer extracto de CaixaBank");
    await page.evaluate(() => extractoParecidoRecordar("CaixaBank", "caixa-1.csv"));
    const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem(storageKey("statement-profiles-data"))).last.CaixaBank.roles);
    expect(guardado).toEqual(["amount", "balance", "date", "movement", "valueDate"]);
    expect(await page.evaluate(() => /RECIBO A|NOMINA B/.test(localStorage.getItem(storageKey("statement-profiles-data"))))).toBe(false);
    // Mismo formato: ✔.
    await page.click("#registrarImportReplaceFile");
    await subir(page, "caixa-2.csv", COMPLETO.replace("RECIBO A", "RECIBO Z"));
    await page.selectOption("#registrarImportAccount", "CaixaBank");
    await expect(page.locator('[data-parecido="igual"]')).toContainText("Mismo formato");
    // Sin fecha valor: banda ámbar con lo que falta.
    await page.click("#registrarImportReplaceFile");
    await subir(page, "caixa-3.csv", SIN_VALOR);
    await page.selectOption("#registrarImportAccount", "CaixaBank");
    const banda = page.locator('[data-parecido="distinto"]');
    await expect(banda).toContainText("no se parece al último extracto de CaixaBank");
    await expect(banda).toContainText("faltan: fecha valor");
    // Otra cuenta sin anterior: solo «primer extracto», nunca una alarma falsa.
    await page.selectOption("#registrarImportAccount", "Mediolanum");
    await expect(page.locator('[data-parecido="primero"]')).toContainText("Mediolanum");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errores).toEqual([]);
  });
}

test("sin ?v3=1 no hay banda ni se recuerda nada", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrir(page, "/index.html#registrar");
  await subir(page, "caixa-1.csv", COMPLETO);
  await page.selectOption("#registrarImportAccount", "CaixaBank");
  await expect(page.locator("#registrarImportPanel")).toContainText("2 movimientos");
  await expect(page.locator("[data-parecido]")).toHaveCount(0);
  await page.evaluate(() => extractoParecidoRecordar("CaixaBank", "caixa-1.csv"));
  expect(await page.evaluate(() => (localStorage.getItem(storageKey("statement-profiles-data")) || "").includes("CaixaBank"))).toBe(false);
});
