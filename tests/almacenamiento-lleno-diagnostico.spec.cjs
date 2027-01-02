const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Almacenamiento del navegador lleno · diagnóstico (22/12/2026, docs/ALMACENAMIENTO_LLENO_DIAGNOSTICO.md). Describe el comportamiento actual, no lo aprueba:
// al corregirlo, estas pruebas tendrán que cambiar. Movimientos FICTICIOS, sin sesión en la nube.
const listo = (page) => page.waitForFunction(() => typeof datosImportarApply === "function" && canonicalDailyEngineRuns.active?.rows?.length);
async function abrir(page) {
  await page.clock.install({ time: new Date(2027, 0, 10, 9, 0, 0) });
  await page.goto("/index.html?v3=1#registrar");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await listo(page);
}
// Misma función que usa «Incorporar», con filas ya leídas.
const importar = (page, cuantos, desde) => page.evaluate(([n, d]) => {
  const filas = Array.from({ length: n }, (_, i) => {
    const date = new Date(Date.UTC(2026, 0, 1 + ((i + d) % 360))).toISOString().slice(0, 10);
    return { date, valueDate: date, month: date.slice(0, 7), movement: `FICTICIO ${d + i}`, details: "detalle ficticio", amount: -10 - (i % 50), balance: 5000 - i - d, category: "Otros", source: "csv", statementOrder: i };
  });
  datosImportarApply({ fileMeta: { fileName: `f${d}.csv`, sourceLabel: `f${d}.csv`, hash: `huella-${d}`, bankAccount: "CaixaBank" }, rows: datosImportarBuildRows(filas) }, { motivo: "Prueba ficticia" });
  return { estado: qs("syncStatus").textContent, aviso: qs("syncBadge").textContent };
}, [cuantos, desde]);
const leer = (page) => page.evaluate(() => ({ movimientos: baseData.transactions.length, lotes: importBatches.length, yaImportado: Boolean(datosImportarFindAppliedHash("huella-0")) }));

test("si falla solo la escritura de los movimientos, la app dice que el cambio no está guardado (G5); al recargar no están, aunque el extracto conste como importado", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function escribir(clave, valor) {
      if (clave === WORKBOOK_OVERRIDE_KEY) throw new DOMException("lleno", "QuotaExceededError");
      return original.call(this, clave, valor);
    };
  });
  const dicho = await importar(page, 3, 0);
  expect(dicho, "hasta G5 decía «Cambios guardados en este equipo»").toEqual({ estado: "Tu último cambio no está guardado.", aviso: "Aviso" });
  expect(await leer(page)).toEqual({ movimientos: 3, lotes: 1, yaImportado: true });
  await page.reload();
  await listo(page);
  expect(await leer(page)).toEqual({ movimientos: 0, lotes: 1, yaImportado: true });
});

test("tras una escritura rechazada, la lectura devuelve el valor antiguo del navegador, no el que quedó en memoria", async ({ page }) => {
  await abrir(page);
  expect(await page.evaluate(() => {
    storageSet("prueba-ficticia", "antiguo");
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException("lleno", "QuotaExceededError"); };
    storageSet("prueba-ficticia", "nuevo");
    Storage.prototype.setItem = original;
    return [storageGet("prueba-ficticia"), memoryStorage["prueba-ficticia"]];
  })).toEqual(["antiguo", "nuevo"]);
});

test("cada lote conserva la copia de todos los movimientos anteriores, pero en el dispositivo los lotes ya no crecen más deprisa que los movimientos (#854)", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  const medidas = [];
  for (let i = 0; i < 6; i += 1) {
    await importar(page, 100, i * 100);
    medidas.push(await page.evaluate(() => ({
      copias: importBatches.map((lote) => lote.beforeState.workbookData?.transactions?.length || 0),
      lotes: storageGet(storageKey("importBatches")).length,
      enteros: JSON.stringify(importBatches).length,
      ultimo: JSON.stringify(importBatches.at(-1)).length,
      movimientos: JSON.stringify(baseData.transactions).length,
    })));
  }
  expect(medidas[5].copias).toEqual([0, 100, 200, 300, 400, 500]);
  expect(medidas[5].movimientos / medidas[2].movimientos).toBeLessThan(2.2);
  expect(medidas[5].enteros / medidas[2].enteros, "en memoria siguen enteros").toBeGreaterThan(2.5);
  expect(medidas[5].lotes, "poco más que la copia del último").toBeLessThan(medidas[5].ultimo * 1.6);
  expect(medidas[5].lotes).toBeLessThan(medidas[5].enteros / 2);
});
