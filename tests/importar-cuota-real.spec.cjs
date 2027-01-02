// P1 de cuota (2/1/2027, #854): un dispositivo lleno de verdad por sus propias importaciones, cada una con una copia entera del hogar para poder deshacerla.
// La cuota es la del navegador: ni relleno ni sitio liberado entre el fallo y la recuperación. Datos INVENTADOS.
const { test, expect } = require("@playwright/test");

test.describe.configure({ timeout: 90000 });
const listo = (page) => page.waitForFunction(() => typeof datosImportarApply === "function" && canonicalDailyEngineRuns.active?.rows?.length);
const importe = (n) => -(1 + (n * 37) % 997);
const suma = (hasta) => Array.from({ length: hasta }, (_, n) => importe(n)).reduce((s, x) => s + x, 0);
const filas = (desde, hasta) => "Fecha;Movimiento;Importe;Saldo\n" + Array.from({ length: hasta - desde }, (_, k) => {
  const n = desde + k, dia = new Date(Date.UTC(2025, 11, 23 + Math.floor((n * 373) / 859))).toISOString().slice(0, 10).split("-").reverse().join("/");
  return `${dia};FICTICIO ${n};${importe(n)},00;${900000 + suma(n + 1)},00\n`;
}).join("");
const esperado = (n) => [n, n, suma(n), 900000 + suma(n)];
async function importar(page, desde, hasta) {
  await page.bringToFront(); // en segundo plano no se anima el desplazamiento y el clic no llega
  await page.evaluate(() => { datosImportarLastResult = null; });
  await page.goto("/index.html#registrar");
  await page.locator('[data-registrar-tab="import"]').click();
  await page.evaluate(() => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); datosImportarLastResult = null; renderDatosImportar(); });
  await page.setInputFiles("#registrarImportFileInput", { name: `ficticio-${desde}.csv`, mimeType: "text/csv", buffer: Buffer.from(filas(desde, hasta)) });
  await page.waitForFunction(() => datosImportarSession?.rows?.length);
  await page.selectOption("#importarV2Cuenta", "CaixaBank");
  await page.locator("[data-imp-v2-importar]").click({ timeout: 8000 });
}
const cuadre = (page) => page.evaluate(() => { const t = baseData.transactions.filter((x) => /^FICTICIO \d+$/.test(x.movement)); return [t.length, new Set(t.map((x) => x.movement)).size, t.reduce((s, x) => s + x.amount, 0), Math.min(...t.map((x) => x.balance))]; });
const ocupado = (page) => page.evaluate(() => Object.entries({ ...localStorage }).reduce((s, [k, v]) => s + k.length + v.length, 0));
/** Lo que dejó la versión anterior: lotes enteros, uno por importación, hasta que el navegador dice que no cabe otro. */
const llenarComoAntes = (page) => page.evaluate(() => {
  const clave = storageKey("importBatches"), lotes = JSON.parse(JSON.stringify(importBatches));
  const antes = JSON.parse(JSON.stringify(appStatePayload({ includeCanonical: false })));
  delete antes.importBatches;
  for (let n = 0; n < 200; n += 1) {
    const mas = [...lotes, { ...lotes[0], id: `antiguo-${n}`, sourceLabel: `Antiguo ${n}`, beforeState: { ...antes, seriesOverrides: { ...antes.seriesOverrides, [`marca-${n}`]: { planned: n } } } }];
    try { localStorage.setItem(clave, JSON.stringify(mas)); } catch { return { lotes: lotes.length, lote: JSON.stringify(mas.at(-1)).length }; }
    lotes.push(mas.at(-1));
  }
  return null;
});

test("830 guardados y el navegador lleno de lotes de antes: los 30 nuevos entran una vez, cuadran, siguen al recargar y se deshacen", { tag: "@safari" }, async ({ page }) => {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.goto("/index.html#registrar");
  await listo(page);
  await importar(page, 0, 830);
  await page.waitForFunction(() => importBatches.length === 1);
  await page.waitForTimeout(1200);
  const lleno = await llenarComoAntes(page);
  expect(lleno.lotes).toBeGreaterThan(2);
  const antes = await ocupado(page);
  await page.evaluate(() => { globalThis.saveLocalSnapshot = () => {}; }); // esta pestaña no escribe encima al cerrarse
  await page.reload();
  await listo(page);
  expect(await page.evaluate(() => importBatches.length)).toBe(lleno.lotes);
  await importar(page, 800, 860); // solapa 30
  await page.waitForFunction((n) => importBatches.length === n + 1, lleno.lotes);
  for (let vez = 0; vez < 2; vez += 1) {
    if (vez) { await page.reload(); await listo(page); }
    expect(await cuadre(page)).toEqual(esperado(860));
    expect(await page.evaluate(() => importBatches.every((l) => l.beforeState && l.status === "applied"))).toBe(true);
  }
  expect(await ocupado(page)).toBeLessThan(antes / 2);
  const deshacer = async () => { await page.evaluate(() => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); return undoLastImportBatch(); }); };
  await deshacer();
  expect(await cuadre(page)).toEqual(esperado(830));
  await page.reload(); await listo(page);
  await deshacer(); // uno de los antiguos, leído de su diferencia
  expect(await page.evaluate((n) => [importBatches.filter((l) => l.status === "undone").length, Boolean(seriesOverrides[`marca-${n - 2}`]), Boolean(seriesOverrides[`marca-${n - 3}`])], lleno.lotes)).toEqual([2, true, false]);
  expect(await cuadre(page)).toEqual(esperado(830));
  expect(errores).toEqual([]);
});

test("dos pestañas: la otra recibe los lotes enteros, edita sin borrar la importación y ninguna da los lotes por cambiados en las dos", async ({ context }) => {
  const [a, b] = [await context.newPage(), await context.newPage()];
  for (const page of [a, b]) { await page.goto("/index.html#registrar"); await listo(page); }
  await importar(a, 0, 40); await a.waitForFunction(() => importBatches.length === 1);
  await importar(a, 40, 50); await a.waitForFunction(() => importBatches.length === 2);
  await b.bringToFront();
  await b.evaluate(() => { budgets = [...budgets, { id: "ficticio", name: "Ficticio", amount: 1 }]; saveLocalSnapshot(); });
  const estado = (page) => page.evaluate(() => ({ lotes: importBatches.map((l) => [l.status, Boolean(l.beforeState)]), presupuesto: budgets.some((x) => x.id === "ficticio"), pendiente: pestanaHayImportacion(), choque: PESTANA_IMPORTACION.filter((nombre) => JSON.parse(storageGet(PESTANA_CHOQUES, "{}"))[nombre]) }));
  const bien = { lotes: [["applied", true], ["applied", true]], presupuesto: true, pendiente: false, choque: [] };
  expect(await estado(b)).toEqual(bien);
  await a.evaluate(() => saveLocalSnapshot());
  await expect.poll(() => estado(a)).toEqual(bien);
  await a.reload(); await listo(a);
  expect(await cuadre(a)).toEqual(esperado(50));
  expect(await estado(a)).toEqual(bien);
});
