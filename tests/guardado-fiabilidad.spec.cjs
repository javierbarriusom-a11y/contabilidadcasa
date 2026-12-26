const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { crearNube, compartir, iniciarSesion, listo, fila, anadir, quitar, enviar, ids, pendiente, vigente } = require("./helpers/nube-compartida.cjs");

// 26/12/2026 · Auditoría de la fiabilidad del guardado (P1 de Codex, #854; matriz en docs/GUARDADO_FIABILIDAD_2026-12-26.md). Datos FICTICIOS y nube simulada.
// «Se cumple»: lo que ya funciona y no debe romperse. «DEFECTO»: describe lo que pasa hoy, no lo aprueba; al corregirlo, esa prueba tiene que cambiar.
const abrir = async (page) => { await page.goto("/index.html#plan"); await listo(page); await page.waitForTimeout(1500); }; // que acaben los guardados del arranque
const reabrir = async (page, sesion = false) => { await page.reload(); await listo(page); if (sesion) await iniciarSesion(page); };
const enDisco = (page) => page.evaluate(() => JSON.parse(localStorage.getItem(storageKey("customPlanningRows")) || "[]").map((r) => r.id).sort());
const sinSitio = (page, parte = "") => page.evaluate((solo) => {
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function lleno(k, v) { if (String(k).includes(solo)) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
}, parte);
const sinBandeja = (page) => page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException("lleno", "QuotaExceededError"); }; });
const cortarRed = (page) => page.evaluate(() => { window.__red = false; });
const dialogo = (page) => page.locator("#startupRecoveryDialog");
const aviso = (page) => page.locator("#guardadoError");
const enPendiente = async (page) => ((await pendiente(page))?.payload?.customPlanningRows || []).map((r) => r.id).sort();

/** Una nube con la partida «comun» y, si se pide, «borrable», y la pestaña con la sesión iniciada. */
async function conNube(page, context, otras = []) {
  const nube = crearNube();
  await compartir(context, nube);
  await abrir(page);
  await iniciarSesion(page);
  for (const id of ["comun", ...otras]) await anadir(page, fila(id));
  await enviar(page);
  expect(vigente(nube)).toEqual([...otras, "comun"].sort());
  return nube;
}
async function otraPestana(context, sesion = false) {
  const otra = await context.newPage();
  await abrir(otra);
  if (sesion) await iniciarSesion(otra);
  return otra;
}

test.describe("Se cumple", () => {
  test("con el navegador lleno de verdad: recargar antes de guardar deja solo lo guardado; después, el cambio está una sola vez", async ({ page }) => {
    test.setTimeout(120000);
    await abrir(page);
    await anadir(page, fila("previa"));
    await page.evaluate(() => { for (let n = 1 << 20, i = 0; n >= 1;) { try { localStorage.setItem(`relleno${i}`, "x".repeat(n)); i += 1; } catch { n = Math.floor(n / 2); } } });
    await anadir(page, fila("nueva"));
    await expect(aviso(page)).toBeVisible();
    expect(await ids(page), "en memoria").toEqual(["nueva", "previa"]);
    expect(await enDisco(page), "en el dispositivo").toEqual(["previa"]);
    await reabrir(page);
    expect(await ids(page), "la app no enseña como guardado lo que no lo está").toEqual(["previa"]);

    await anadir(page, fila("nueva"));
    await page.evaluate(() => { Object.keys(localStorage).filter((k) => k.startsWith("relleno")).forEach((k) => localStorage.removeItem(k)); queueRemoteSave(); });
    await expect(aviso(page)).toBeHidden();
    await reabrir(page);
    expect(await ids(page)).toEqual(["nueva", "previa"]);
  });

  test("con sesión, sin sitio y sin red: la cola de envío guarda el cambio; al reabrir se ofrece y se publica una sola vez", async ({ page, context }) => {
    test.setTimeout(120000);
    const nube = await conNube(page, context);
    await sinSitio(page);
    await cortarRed(page);
    await anadir(page, fila("sin-sitio"));
    await enviar(page);
    expect(await enPendiente(page)).toEqual(["comun", "sin-sitio"]);
    await reabrir(page, true);
    await expect(dialogo(page)).toBeVisible();
    expect(vigente(nube), "nada se publica sin elegir").toEqual(["comun"]);
    await page.locator("#recoveryResumeSync").click();
    await expect.poll(() => vigente(nube), { timeout: 20000 }).toEqual(["comun", "sin-sitio"]);
    expect([await ids(page), await enDisco(page)]).toEqual([["comun", "sin-sitio"], ["comun", "sin-sitio"]]);
  });

  test("si lo que falla es la cola de envío, el cambio sigue en el dispositivo y «Reanudar sincronización» lo publica", async ({ page, context }) => {
    test.setTimeout(120000);
    const nube = await conNube(page, context);
    await sinBandeja(page);
    await cortarRed(page);
    await anadir(page, fila("solo-local"));
    await enviar(page);
    expect((await pendiente(page)).payload, "queda la marca, sin los datos").toBeUndefined();
    const copias = nube.tablas.finance_state_snapshots.length;
    await reabrir(page, true);
    await expect(dialogo(page)).toBeVisible();
    await page.locator("#recoveryResumeSync").click();
    // La cabecera se publica antes que las tablas auxiliares: lo pendiente se retira con el acuse de todo el guardado, no al verse en la nube.
    await expect.poll(() => pendiente(page), { timeout: 45000 }).toBeNull();
    expect(vigente(nube)).toEqual(["comun", "solo-local"]);
    expect(nube.tablas.finance_state_snapshots.length - copias, "una sola copia más en la nube").toBe(1);
    await reabrir(page, true);
    await expect(dialogo(page), "no se vuelve a ofrecer").toBeHidden();
    expect([await ids(page), await enDisco(page)]).toEqual([["comun", "solo-local"], ["comun", "solo-local"]]);
  });

  test("la copia descargada con el aviso puesto se restaura sin red en un perfil limpio: mismas partidas, almacenes y céntimos, sin decir que está en la nube", async ({ page, browser }) => {
    test.setTimeout(120000);
    await abrir(page);
    await page.evaluate(() => { expenseActuals = { "2026-11": { ficticia: 111.11 } }; saveLocalSnapshot(); storageSet(storageKey("deuda-ofertas"), '[{"id":"ficticia","importe":1000.01}]'); });
    await anadir(page, fila("cabe", { plannedValue: 1234.56 }));
    await sinSitio(page);
    await anadir(page, fila("no-cupo", { plannedValue: 0.07 }));
    const descarga = page.waitForEvent("download");
    await aviso(page).getByRole("button", { name: "Descargar copia completa" }).click();
    const ruta = await (await descarga).path();
    const copia = JSON.parse(require("node:fs").readFileSync(ruta, "utf8")).payload;

    const limpio = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    const otra = await limpio.newPage();
    await abrir(otra);
    await limpio.setOffline(true);
    await otra.evaluate(() => { location.hash = "#ajustes"; });
    await otra.setInputFiles("#stateBackupFile", ruta);
    await otra.waitForFunction(() => !qs("confirmStateRestore").hidden);
    await otra.evaluate(() => confirmStateRestore());
    await expect(otra.locator("#syncBadge"), "una copia válida no es estar en la nube").toHaveText("Local");
    await limpio.setOffline(false);
    await reabrir(otra);
    const queda = await otra.evaluate(() => appStatePayload());
    // Lo que se recalcula al abrir lleva su hora; las hipótesis de la previsión y la foto del mes también se rehacen.
    const seRehace = new Set(["updatedAt", "canonicalSnapshot", "canonicalLedgerSnapshot", "canonicalEngineRuns", "canonicalDailyEngineRuns", "canonicalDecisionRun", "decisionWorkflow", "scenarioSettings", "localStores"]);
    for (const clave of Object.keys(copia).filter((k) => !seRehace.has(k))) expect(queda[clave], clave).toEqual(copia[clave]);
    for (const clave of Object.keys(copia.localStores).filter((k) => k !== "foto-mes")) expect(queda.localStores[clave], clave).toBe(copia.localStores[clave]);
    const ajustes = ({ forecastAssumptions: _f, healthScoreHistory: _h, lastEmergencyBackupAt: _c, ...resto }) => resto;
    expect(ajustes(queda.scenarioSettings), "abrir Ajustes añade valores vacíos; lo de la copia sigue igual").toMatchObject(ajustes(copia.scenarioSettings));
    expect(queda.customPlanningRows.map((r) => [r.id, r.plannedValue])).toEqual([["cabe", 1234.56], ["no-cupo", 0.07]]);
    await limpio.close();
  });

  test("la nube responde tarde mientras otra pestaña borra: lo borrado no vuelve a la nube y el conflicto se dice", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context, ["borrable"]);
    const otra = await otraPestana(context);
    await otra.evaluate(() => { window.__demora = new Promise((ok) => { window.__soltar = () => { window.__demora = null; ok(); }; }); });
    await iniciarSesion(otra, { esperar: false });
    await otra.waitForFunction(() => window.__retenidas?.includes("finance_source_heads")); // ya ha leído la cabecera que incluye «borrable»
    await quitar(page, "borrable");
    await enviar(page);
    await otra.evaluate(async () => { window.__soltar(); await window.__cargando; });
    expect(await ids(otra), "se aplicó una respuesta que ya era vieja").toEqual(["borrable", "comun"]);
    await anadir(otra, fila("de-la-otra"));
    await enviar(otra);
    expect(vigente(nube), "no vuelve a la nube").toEqual(["comun"]);
    await expect(otra.locator("#syncStatus")).toContainText("Otra sesión publicó cambios más recientes");
    await page.close();
    await reabrir(otra, true);
    await expect(otra.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
    expect(vigente(nube)).toEqual(["comun"]);
  });
});

test.describe("DEFECTO", () => {
  test("G1 · sin sesión, otra pestaña que solo abre Hoy deshace lo que se añadió y devuelve lo que se borró", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    await anadir(page, fila("borrable"));
    const otra = await otraPestana(context);
    await quitar(page, "borrable");
    await anadir(page, fila("nueva"));
    expect(await enDisco(page)).toEqual(["nueva"]);
    await otra.evaluate(() => { location.hash = "#home"; }); // sin tocar nada: Hoy anota la nota de salud del día y eso guarda el estado entero
    await expect.poll(() => enDisco(page), { timeout: 15000 }).toEqual(["borrable"]);
    await expect(aviso(page), "nadie avisa").toBeHidden();
    await page.close();
    await reabrir(otra);
    expect(await ids(otra)).toEqual(["borrable"]);
  });

  test("G2 · sin sesión, dos pestañas que cambian cosas distintas: queda solo lo de la última, sin aviso", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    const otra = await otraPestana(context);
    await anadir(page, fila("de-la-primera"));
    await anadir(otra, fila("de-la-segunda"));
    await expect(aviso(page)).toBeHidden();
    await expect(aviso(otra)).toBeHidden();
    await page.close();
    await reabrir(otra);
    expect(await ids(otra)).toEqual(["de-la-segunda"]);
  });

  test("G3 · con sesión y sin red, otra pestaña que solo abre Hoy sustituye lo pendiente de subir: al reabrir, el cambio no está en ningún sitio", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await cortarRed(page);
    await cortarRed(otra);
    await anadir(page, fila("pendiente"));
    await enviar(page);
    expect(await enPendiente(page)).toEqual(["comun", "pendiente"]);
    await otra.evaluate(() => { location.hash = "#home"; });
    await expect.poll(() => enPendiente(otra), { timeout: 15000 }).toEqual(["comun"]);
    await page.close();
    await reabrir(otra, true);
    expect([await ids(otra), await enDisco(otra), vigente(nube)]).toEqual([["comun"], ["comun"], ["comun"]]);
  });

  test("G4 · restaurar una copia sin sitio dice «Restauración completada» y al recargar quedan mezclados los datos de antes y los de la copia", async ({ page }) => {
    test.setTimeout(120000);
    await abrir(page);
    await page.evaluate(() => { expenseActuals = { "2026-11": { ficticia: 111.11 } }; saveLocalSnapshot(); });
    await anadir(page, fila("de-la-copia"));
    const copia = await page.evaluate(() => FinanceStateContract.buildBackupEnvelope(appStatePayload(), { appVersion: "prueba" }));
    await page.evaluate(() => { expenseActuals = { "2026-10": { ficticia: 999.99 } }; customPlanningRows = []; saveCustomPlanningRows(); });
    await anadir(page, fila("de-antes"));
    await sinSitio(page, "expenseActuals");
    await page.evaluate(async (sobre) => { pendingStateRestore = sobre; await confirmStateRestore(); }, copia);
    await expect(page.locator("#stateBackupStatus")).toContainText("Restauración completada");
    await expect(aviso(page), "a la vez, el aviso general dice que no se ha guardado").toBeVisible();
    await reabrir(page);
    expect(await ids(page), "de la copia").toEqual(["de-la-copia"]);
    expect(await page.evaluate(() => expenseActuals), "de antes").toEqual({ "2026-10": { ficticia: 999.99 } });
  });

  test("G5 · con el aviso de «no se ha guardado» puesto, el estado dice lo contrario: sin sesión y con ella", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    await sinSitio(page);
    await anadir(page, fila("no-cabe"));
    await expect(aviso(page)).toBeVisible();
    await expect(page.locator("#syncStatus")).toHaveText("Cambios guardados en este equipo. Inicia sesión para sincronizarlos.");

    await reabrir(page);
    const nube = await conNube(page, context);
    await sinSitio(page);
    await sinBandeja(page);
    await cortarRed(page);
    await anadir(page, fila("en-ningun-sitio"));
    await enviar(page);
    await expect(aviso(page)).toBeVisible();
    await expect(page.locator("#syncStatus")).toContainText("La versión local está a salvo.");
    await reabrir(page, true);
    expect([await ids(page), vigente(nube)], "no estaba a salvo").toEqual([["comun"], ["comun"]]);
  });

  test("G6 · con sesión y con red, otra pestaña que solo abre Hoy inventa un conflicto: pide decidir entre dos versiones sin que nadie haya cambiado nada en ella", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await anadir(page, fila("publicada"));
    await enviar(page);
    expect(vigente(nube)).toEqual(["comun", "publicada"]);
    await otra.evaluate(() => { location.hash = "#home"; });
    await expect(otra.locator("#syncStatus")).toContainText("Otra sesión publicó cambios más recientes", { timeout: 20000 });
    expect(vigente(nube), "la nube no se pisa").toEqual(["comun", "publicada"]);
    await page.close();
    await reabrir(otra, true);
    await expect(otra.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
    await expect(otra.locator("#startupRecoveryComparison article").nth(0), "la propia app ve que aquí no hay nada").toContainText("Nada identificado solo aquí");
  });
});
