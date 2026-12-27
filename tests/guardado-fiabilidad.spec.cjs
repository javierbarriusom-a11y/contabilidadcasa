const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { crearNube, compartir, iniciarSesion, listo, fila, anadir, quitar, enviar, ids, pendiente, vigente } = require("./helpers/nube-compartida.cjs");
const { servidorQueSeApaga } = require("./helpers/servidor-que-se-apaga.cjs");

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

const congelable = (context) => context.addInitScript(() => { window.addEventListener("storage", (e) => { if (window.__congelada) e.stopImmediatePropagation(); }, true); });
const congelar = (page) => page.evaluate(() => { window.__congelada = true; }); // no se entera de lo que hacen las demás hasta que va a guardar
const cambiar = (page, id, cambio, mes = "2027-02") => page.evaluate(([x, c, m]) => { Object.assign(customPlanningRows.find((r) => r.id === x && r.monthKey === m), c); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); }, [id, cambio, mes]);
const resumen = (r) => [r.id, r.monthKey, r.label, r.plannedValue];
const verFilas = async (page) => (await page.evaluate(() => customPlanningRows)).map(resumen).sort();
const filasNube = (nube) => nube.tablas.finance_state_snapshots.find((s) => s.id === nube.tablas.finance_source_heads[0].snapshot_id).state.customPlanningRows.map(resumen).sort();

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

  test("la copia descargada con el aviso puesto se restaura sin red en un perfil limpio: mismas partidas, almacenes y céntimos, sin decir que está en la nube", { tag: "@safari" }, async ({ page, browser }) => {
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

    // Un corte de verdad: esta copia de la app la sirve un servidor propio que se apaga. `setOffline` no vale en WebKit: allí falla hasta leer un texto en memoria (NotReadableError).
    const servidor = await servidorQueSeApaga(test.info().project.use.baseURL);
    const limpio = await browser.newContext({ baseURL: servidor.url });
    try {
      const otra = await limpio.newPage();
      await abrir(otra);
      const simulado = test.info().project.use.browserName === "webkit" ? null : limpio; // en Chromium, además, la app se sabe sin conexión (`navigator.onLine`)
      await servidor.apagar();
      await simulado?.setOffline(true);
      expect(await otra.evaluate(() => fetch("version.json", { cache: "no-store" }).then(() => "hay red", () => "sin red"))).toBe("sin red");
      await otra.evaluate(() => { location.hash = "#ajustes"; });
      await otra.setInputFiles("#stateBackupFile", ruta);
      await otra.waitForFunction(() => !qs("confirmStateRestore").hidden);
      await otra.evaluate(() => confirmStateRestore());
      await expect(otra.locator("#syncBadge"), "una copia válida no es estar en la nube").toHaveText("Local");
      await servidor.encender();
      await simulado?.setOffline(false);
      await reabrir(otra);
      const queda = await otra.evaluate(() => appStatePayload());
      // Lo que se recalcula al abrir lleva su hora; las hipótesis de la previsión y la foto del mes también se rehacen.
      const seRehace = new Set(["updatedAt", "canonicalSnapshot", "canonicalLedgerSnapshot", "canonicalEngineRuns", "canonicalDailyEngineRuns", "canonicalDecisionRun", "decisionWorkflow", "scenarioSettings", "localStores"]);
      for (const clave of Object.keys(copia).filter((k) => !seRehace.has(k))) expect(queda[clave], clave).toEqual(copia[clave]);
      for (const clave of Object.keys(copia.localStores).filter((k) => k !== "foto-mes")) expect(queda.localStores[clave], clave).toBe(copia.localStores[clave]);
      const ajustes = ({ forecastAssumptions: _f, healthScoreHistory: _h, lastEmergencyBackupAt: _c, ...resto }) => resto;
      expect(ajustes(queda.scenarioSettings), "abrir Ajustes añade valores vacíos; lo de la copia sigue igual").toMatchObject(ajustes(copia.scenarioSettings));
      expect(queda.customPlanningRows.map((r) => [r.id, r.plannedValue])).toEqual([["cabe", 1234.56], ["no-cupo", 0.07]]);
    } finally {
      await limpio.close();
      await servidor.apagar();
    }
  });

  test("un almacén aparte que otra pestaña cambia mientras esta carga la nube no vuelve al valor de la nube", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const ponerDia = (p, dia) => p.evaluate((d) => storageSet(storageKey("charge-days"), JSON.stringify({ series: { "expense|ficticia": { day: d } } })), dia);
    const dia = (texto) => JSON.parse(texto || "{}").series?.["expense|ficticia"]?.day ?? null;
    const enEste = async (p) => dia(await p.evaluate(() => localStorage.getItem(storageKey("charge-days"))));
    const enNube = () => dia(nube.tablas.finance_state_snapshots.find((s) => s.id === nube.tablas.finance_source_heads[0].snapshot_id).state.localStores["charge-days"]);
    await ponerDia(page, 5);
    await page.waitForTimeout(1200); // el guardado de los almacenes aparte espera 0,9 s
    await enviar(page);
    expect(enNube()).toBe(5);
    const otra = await otraPestana(context);
    await otra.evaluate(() => { window.__demora = new Promise((ok) => { window.__soltar = () => { window.__demora = null; ok(); }; }); });
    await iniciarSesion(otra, { esperar: false });
    await otra.waitForFunction(() => window.__retenidas?.includes("finance_source_heads"));
    await ponerDia(page, 12);
    await otra.evaluate(async () => { window.__soltar(); await window.__cargando; });
    const trasCargar = await enEste(page);
    await page.waitForTimeout(1200);
    await enviar(page);
    expect([trasCargar, await enEste(page), enNube()]).toEqual([12, 12, 12]);
    await enviar(otra);
    expect([await enEste(otra), enNube()]).toEqual([12, 12]);
    await expect(dialogo(otra)).toBeHidden();
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeHidden();
    expect([await enEste(otra), enNube(), await pendiente(otra)]).toEqual([12, 12, null]);
  });

  test("si además otro equipo ha cambiado ese almacén en la nube, no se elige solo: se pregunta y las dos versiones siguen ahí", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const guardarDia = (d) => storageSet(storageKey("charge-days"), JSON.stringify({ series: { "expense|ficticia": { day: d } } }));
    const dia = (texto) => JSON.parse(texto || "{}").series?.["expense|ficticia"]?.day ?? null;
    const enNube = () => dia(nube.tablas.finance_state_snapshots.find((s) => s.id === nube.tablas.finance_source_heads[0].snapshot_id).state.localStores["charge-days"]);
    await page.evaluate(guardarDia, 20); // lo que publica el otro equipo
    await page.waitForTimeout(1200);
    await enviar(page);
    await page.evaluate(() => localStorage.setItem(storageKey("charge-days"), JSON.stringify({ series: { "expense|ficticia": { day: 5 } } }))); // en este, lo de antes
    const otra = await otraPestana(context);
    await otra.evaluate(() => { window.__demora = new Promise((ok) => { window.__soltar = () => { window.__demora = null; ok(); }; }); });
    await iniciarSesion(otra, { esperar: false });
    await otra.waitForFunction(() => window.__retenidas?.includes("finance_source_heads"));
    await page.evaluate(() => { window.clearTimeout(localStoreSyncTimer); localStorage.setItem(storageKey("charge-days"), JSON.stringify({ series: { "expense|ficticia": { day: 12 } } })); });
    await otra.evaluate(async () => { window.__soltar(); await window.__cargando; });
    await expect(dialogo(otra)).toBeVisible();
    const local = () => otra.evaluate(() => localStorage.getItem(storageKey("charge-days")));
    expect([dia(await local()), enNube()]).toEqual([12, 20]);
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra), "al recargar se vuelve a preguntar").toBeVisible();
    expect([dia(await local()), dia((await pendiente(otra)).payload.localStores["charge-days"]), enNube()]).toEqual([12, 12, 20]);
  });

  test("la nube responde tarde mientras otra pestaña borra: se descarta la respuesta vieja, lo borrado no vuelve y no hay conflicto", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context, ["borrable"]);
    const otra = await otraPestana(context);
    await otra.evaluate(() => { window.__demora = new Promise((ok) => { window.__soltar = () => { window.__demora = null; ok(); }; }); });
    await iniciarSesion(otra, { esperar: false });
    await otra.waitForFunction(() => window.__retenidas?.includes("finance_source_heads")); // ya ha leído la cabecera que incluye «borrable»
    await quitar(page, "borrable");
    await enviar(page);
    await otra.evaluate(async () => { window.__soltar(); await window.__cargando; });
    expect([await ids(otra), await enDisco(otra)]).toEqual([["comun"], ["comun"]]);
    await anadir(otra, fila("de-la-otra"));
    await enviar(otra);
    expect(vigente(nube)).toEqual(["comun", "de-la-otra"]);
    await expect(otra.locator("#syncStatus")).not.toContainText("Otra sesión");
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeHidden();
    expect([await ids(otra), vigente(nube)]).toEqual([["comun", "de-la-otra"], ["comun", "de-la-otra"]]);
  });
});

// Sin que nadie toque nada en ella, Hoy anota la nota de salud del día, y eso guarda el estado entero.
test.describe("Dos pestañas: la que se quedó atrás", () => {
  const irAHoy = async (page) => { await page.evaluate(() => { location.hash = "#home"; }); await page.waitForTimeout(2500); };

  test("G1 · sin sesión, abrir Hoy no deshace lo que otra añadió ni devuelve lo que borró, y se ve al día sin recargar", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    await anadir(page, fila("borrable"));
    const otra = await otraPestana(context);
    await quitar(page, "borrable");
    await anadir(page, fila("nueva"));
    await expect.poll(() => ids(otra)).toEqual(["nueva"]);
    await irAHoy(otra);
    expect([await enDisco(page), await ids(page), await ids(otra)]).toEqual([["nueva"], ["nueva"], ["nueva"]]);
    await anadir(otra, fila("de-la-otra"));
    await expect.poll(() => ids(page)).toEqual(["de-la-otra", "nueva"]);
    await page.close();
    await reabrir(otra);
    expect(await ids(otra)).toEqual(["de-la-otra", "nueva"]);
  });

  test("G1 · si el aviso del navegador no llega (pestaña congelada), el propio guardado respeta lo de la otra", async ({ page, context }) => {
    test.setTimeout(120000);
    await context.addInitScript(() => { window.addEventListener("storage", (e) => { if (window.__congelada) e.stopImmediatePropagation(); }, true); });
    await abrir(page);
    await anadir(page, fila("borrable"));
    const otra = await otraPestana(context);
    await otra.evaluate(() => { window.__congelada = true; });
    await quitar(page, "borrable");
    await anadir(page, fila("nueva"));
    expect(await ids(otra), "sigue atrás").toEqual(["borrable"]);
    await otra.evaluate(() => { saveLocalSnapshot(); });
    expect([await enDisco(page), await ids(otra)]).toEqual([["nueva"], ["nueva"]]);
  });

  test("lo que está a medio escribir no se toca: ni el texto, ni el foco, ni la partida que se está cambiando", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    await anadir(page, fila("editada"));
    const otra = await otraPestana(context);
    await otra.evaluate(() => {
      window.__partida = customPlanningRows.find((r) => r.id === "editada");
      const campo = Object.assign(document.createElement("input"), { id: "campo-de-prueba" });
      document.querySelector(".view-section:not([hidden])").append(campo);
    });
    await otra.locator("#campo-de-prueba").pressSequentially("a medias");
    await anadir(page, fila("nueva"));
    await expect.poll(() => ids(otra)).toEqual(["editada", "nueva"]);
    await otra.waitForTimeout(500);
    await expect(otra.locator("#campo-de-prueba")).toHaveValue("a medias");
    await expect(otra.locator("#campo-de-prueba")).toBeFocused();
    expect(await otra.evaluate(() => pestana.pintar), "se repintará después").toBe(true);
    await otra.evaluate(() => { window.__partida.label = "Cambiada aquí"; saveCustomPlanningRows(); });
    await expect.poll(() => page.evaluate(() => customPlanningRows.map((r) => r.label).sort())).toEqual(["Cambiada aquí", "Prueba nueva"]);
  });

  test("los movimientos que una importa llegan a la otra sin recargarla, y no los pisa al guardar", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    const otra = await otraPestana(context);
    await otra.evaluate(() => { window.__sinRecargar = true; });
    await page.evaluate(() => {
      baseData = { ...baseData, transactions: [...(baseData.transactions || []), { date: "2026-12-01", movement: "FICTICIO", amount: -12.34 }] };
      saveWorkbookOverride();
      queueRemoteSave();
    });
    const ficticios = (p) => p.evaluate(() => baseData.transactions.filter((t) => t.movement === "FICTICIO").map((t) => t.amount));
    await expect.poll(() => ficticios(otra)).toEqual([-12.34]);
    await otra.evaluate(() => { saveWorkbookOverride(); queueRemoteSave(); });
    await page.waitForTimeout(500);
    expect([await ficticios(page), await otra.evaluate(() => window.__sinRecargar)]).toEqual([[-12.34], true]);
    await reabrir(page);
    expect(await ficticios(page)).toEqual([-12.34]);
  });

  test("tras importar otro libro, la pestaña vigila las claves del nuevo y no coge nada del anterior", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    const otra = await otraPestana(context);
    const vieja = await page.evaluate(() => storageKey("customPlanningRows"));
    await page.evaluate(() => { const d = JSON.parse(JSON.stringify(baseData)); d.metadata.sourceWorkbook = "otro.xlsx"; applyImportedWorkbookData(d, "otro.xlsx"); queueRemoteSave(); });
    const antes = await ids(page);
    await listo(otra); // la otra se ha vuelto a abrir con el libro nuevo
    await otra.evaluate((clave) => { localStorage.setItem(clave, JSON.stringify([{ id: "del-libro-anterior" }])); }, vieja);
    await page.waitForTimeout(500);
    expect(await ids(page)).toEqual(antes);
    expect(await page.evaluate(() => pestana.base.has(storageKey("projects")))).toBe(true);
  });

  test("un cambio que no cupo en el dispositivo no se da por guardado ni lo borra lo que haga la otra pestaña", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    const otra = await otraPestana(context);
    await sinSitio(page, "customPlanningRows");
    await anadir(page, fila("no-cupo"));
    await otra.evaluate(() => { rowLabelOverrides = { ficticia: "Nombre nuevo" }; saveRowLabelOverrides(); });
    await expect.poll(() => page.evaluate(() => rowLabelOverrides.ficticia)).toBe("Nombre nuevo");
    expect(await ids(page)).toEqual(["no-cupo"]);
    await expect(aviso(page)).toBeVisible();
  });

  test("G3 · con sesión y sin red, abrir Hoy en la otra no sustituye lo pendiente; al volver la red se publica una sola vez", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context, ["borrable"]);
    const otra = await otraPestana(context, true);
    await cortarRed(page);
    await cortarRed(otra);
    await anadir(page, fila("pendiente"));
    await quitar(page, "borrable");
    await enviar(page);
    await irAHoy(otra);
    expect(await enPendiente(otra)).toEqual(["comun", "pendiente"]);
    await page.close();
    const copias = nube.tablas.finance_state_snapshots.length;
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeVisible();
    await otra.locator("#recoveryResumeSync").click();
    await expect.poll(() => pendiente(otra), { timeout: 45000 }).toBeNull();
    expect([await ids(otra), await enDisco(otra), vigente(nube)]).toEqual([["comun", "pendiente"], ["comun", "pendiente"], ["comun", "pendiente"]]);
    expect(nube.tablas.finance_state_snapshots.length - copias).toBe(1);
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeHidden();
  });

  test("G3 · con las dos abiertas y sin red, vuelve la red: las dos publican sin conflicto y no queda nada pendiente", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await cortarRed(page);
    await cortarRed(otra);
    await anadir(page, fila("de-una"));
    await expect.poll(() => ids(otra)).toEqual(["comun", "de-una"]);
    await anadir(otra, fila("de-otra"));
    await expect.poll(() => ids(page)).toEqual(["comun", "de-otra", "de-una"]);
    await Promise.all([enviar(page), enviar(otra)]);
    for (const p of [page, otra]) await p.evaluate(() => { window.__red = true; });
    await Promise.all([enviar(page), enviar(otra)]);
    await expect.poll(() => pendiente(page), { timeout: 45000 }).toBeNull();
    expect(vigente(nube)).toEqual(["comun", "de-otra", "de-una"]);
    for (const p of [page, otra]) {
      await expect(p.locator("#syncStatus")).not.toContainText("Otra sesión");
      expect(await p.evaluate(() => ensureRemoteSaveQueue().snapshot().pending)).toBe(false);
    }
  });

  test("G3 · lo pendiente que solo está en la cola de envío, porque no cupo en el dispositivo, no lo sustituye otra pestaña", async ({ page, context }) => {
    test.setTimeout(150000);
    await conNube(page, context);
    const otra = await otraPestana(context, true);
    await cortarRed(page);
    await cortarRed(otra);
    await sinSitio(page);
    await anadir(page, fila("solo-en-la-cola"));
    await enviar(page);
    await irAHoy(otra);
    await otra.evaluate(() => { queueRemoteSave(); });
    await enviar(otra);
    expect(await enPendiente(otra)).toEqual(["comun", "solo-en-la-cola"]);
  });

  test("G6 · con sesión y con red, abrir Hoy en la otra no inventa un conflicto, y lo que se haga después en ella se publica", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await anadir(page, fila("publicada"));
    await enviar(page);
    await irAHoy(otra);
    await enviar(otra);
    await expect(otra.locator("#syncStatus")).not.toContainText("Otra sesión");
    expect(vigente(nube)).toEqual(["comun", "publicada"]);
    await anadir(otra, fila("de-la-otra"));
    await enviar(otra);
    await expect(otra.locator("#syncStatus")).not.toContainText("Otra sesión");
    expect(vigente(nube)).toEqual(["comun", "de-la-otra", "publicada"]);
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeHidden();
    expect(await ids(otra)).toEqual(["comun", "de-la-otra", "publicada"]);
  });

  test("G2 · las dos cambian la misma partida sin haberse leído: no se mezclan, no se sube nada hasta elegir y quedan las dos versiones", async ({ page, context }) => {
    test.setTimeout(150000);
    await congelable(context);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await congelar(otra);
    await cambiar(page, "comun", { plannedValue: 12.34 });
    await cambiar(otra, "comun", { monthKey: "2027-02", label: "Otro nombre" }); // otro campo: tampoco se mezcla
    await anadir(otra, fila("de-otra"));
    await page.waitForTimeout(500);
    const provisional = [["comun", "2027-02", "Otro nombre", 40], ["de-otra", "2027-02", "Prueba de-otra", 40]];
    expect(await verFilas(page), "las dos enseñan lo mismo: la última, provisional, y lo compatible").toEqual(provisional);
    expect(await page.evaluate(() => decidirPreguntas()[0].versiones.map((v) => Object.values(v.valores)[0].plannedValue).sort()), "lo suyo consta").toEqual([12.34, 40]);
    await enviar(page);
    await enviar(otra);
    const enLaNube = filasNube(nube);
    expect(enLaNube, "ni una versión ni la otra, ni lo compatible, hasta elegir").toEqual([["comun", "2027-02", "Prueba comun", 40]]);
    await expect(otra.locator("#syncStatus")).toContainText("Has cambiado lo mismo en dos pestañas");
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra), "lo pendiente sigue en la cola").toBeVisible();
    expect(await otra.evaluate(() => decidirPreguntas().map((p) => p.versiones.map((v) => Object.values(v.valores).map((r) => r.plannedValue)).sort())), "las dos versiones siguen ahí").toEqual([[[12.34], [40]]]);
    expect((await pendiente(otra)).payload.customPlanningRows.map(resumen).sort()).toEqual([["comun", "2027-02", "Otro nombre", 40], ["de-otra", "2027-02", "Prueba de-otra", 40]]);
    expect(filasNube(nube)).toEqual(enLaNube);
  });

  for (const primera of ["alta", "baja"]) {
    test(`G2 · cambios distintos en la misma lista sin haberse leído: quedan todos, una vez y al céntimo, también en la nube (primero la ${primera})`, async ({ page, context }) => {
      test.setTimeout(150000);
      await congelable(context);
      const nube = await conNube(page, context, ["borrable"]);
      await anadir(page, fila("comun", { monthKey: "2027-03", plannedValue: 50.05 })); // la misma partida, otro mes
      await enviar(page);
      const otra = await otraPestana(context, true);
      await congelar(page);
      await congelar(otra);
      const [una, dos] = primera === "alta" ? [page, otra] : [otra, page];
      await cortarRed(page);
      await cortarRed(otra);
      const alta = async (p) => { await anadir(p, fila("nueva", { plannedValue: 0.1 })); await cambiar(p, "comun", { plannedValue: 19.99 }, "2027-03"); };
      const baja = async (p) => { await quitar(p, "borrable"); await anadir(p, fila("otra-nueva", { plannedValue: 0.2 })); };
      await (primera === "alta" ? alta : baja)(una);
      await (primera === "alta" ? baja : alta)(dos);
      const juntas = [["comun", "2027-02", "Prueba comun", 40], ["comun", "2027-03", "Prueba comun", 19.99], ["nueva", "2027-02", "Prueba nueva", 0.1], ["otra-nueva", "2027-02", "Prueba otra-nueva", 0.2]];
      expect(await verFilas(dos)).toEqual(juntas);
      for (const p of [dos, una]) { await p.evaluate(() => { window.__red = true; window.__congelada = false; }); await enviar(p); }
      expect(filasNube(nube)).toEqual(juntas);
      await una.close();
      await reabrir(dos, true);
      await expect(dialogo(dos)).toBeHidden();
      expect([await verFilas(dos), filasNube(nube), await pendiente(dos)]).toEqual([juntas, juntas, null]);
    });
  }

  test("G2 · una importación y un real anotado a mano en otra pestaña que no se ha enterado: entran los dos y el lote no se parte", async ({ page, context }) => {
    test.setTimeout(150000);
    await congelable(context);
    await abrir(page);
    const otra = await otraPestana(context);
    await congelar(page);
    await congelar(otra);
    await page.evaluate(() => { expenseActuals["ficticia|2026-11"] = 11.11; saveExpenseActuals(); });
    const importar = (p, id, importe) => p.evaluate(([lote, valor]) => FinanceImportarAparte.importar(() => {
      importBatches.push({ id: lote, importedAt: "2026-12-26T10:00:00.000Z", rows: 1 });
      expenseActuals[`${lote}|2026-12`] = valor;
      saveLocalSnapshot();
    }), [id, importe]);
    await importar(otra, "lote-a", 22.22);
    // El navegador tarda unos milisegundos en enseñar a una pestaña lo que ha escrito otra: aquí se espera a que esté, sin que la página se dé por avisada.
    await page.waitForFunction(() => localStorage.getItem(storageKey("importBatches")).includes("lote-a"));
    await importar(page, "lote-b", 33.33); // la primera tampoco ha visto la importación de la otra
    await otra.close();
    await reabrir(page);
    expect(await page.evaluate(() => [Object.fromEntries(Object.entries(expenseActuals).filter(([k]) => /ficticia|lote/.test(k))), importBatches.map((b) => b.id).sort()]))
      .toEqual([{ "ficticia|2026-11": 11.11, "lote-a|2026-12": 22.22, "lote-b|2026-12": 33.33 }, ["lote-a", "lote-b"]]);
  });

  test("G2 · la otra importa y esta, sin enterarse, anota un real: la importación entra entera y el real también", async ({ page, context }) => {
    test.setTimeout(150000);
    await congelable(context);
    await abrir(page);
    const otra = await otraPestana(context);
    await congelar(page);
    await otra.evaluate(() => FinanceImportarAparte.importar(() => {
      importBatches.push({ id: "lote-a", importedAt: "2026-12-26T10:00:00.000Z", rows: 2 });
      Object.assign(expenseActuals, { "lote-a|2026-11": 0.1, "lote-a|2026-12": 22.22 });
      saveLocalSnapshot();
    }));
    await page.waitForFunction(() => localStorage.getItem(storageKey("importBatches")).includes("lote-a"));
    await page.evaluate(() => { expenseActuals["ficticia|2026-11"] = 11.11; saveExpenseActuals(); });
    await otra.close();
    await reabrir(page);
    expect(await page.evaluate(() => [Object.fromEntries(Object.entries(expenseActuals).filter(([k]) => /ficticia|lote/.test(k))), importBatches.map((b) => b.id)]))
      .toEqual([{ "ficticia|2026-11": 11.11, "lote-a|2026-11": 0.1, "lote-a|2026-12": 22.22 }, ["lote-a"]]);
  });

  for (const primero of ["febrero", "marzo"]) {
    test(`G2 · las dos mueven la misma partida a meses distintos: no sale dos veces, lo demás se junta y se pregunta (primero a ${primero})`, async ({ page, context }) => {
      test.setTimeout(150000);
      await congelable(context);
      const nube = await conNube(page, context);
      const otra = await otraPestana(context, true);
      await congelar(page);
      await congelar(otra);
      const [m1, m2] = primero === "febrero" ? ["2027-02", "2027-03"] : ["2027-03", "2027-02"];
      const mover = (p, mes, nueva) => p.evaluate(([a, x]) => { customPlanningRows = customPlanningRows.filter((r) => r.id !== "comun").concat({ ...customPlanningRows.find((r) => r.id === "comun"), monthKey: a, plannedValue: 100 }, x); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); }, [mes === "2027-02" ? "2027-04" : mes, nueva]);
      await cortarRed(otra);
      await mover(page, m1, fila("de-una", { plannedValue: 0.1 }));
      await enviar(page);
      await mover(otra, m2, fila("de-otra", { plannedValue: 0.2 }));
      expect((await verFilas(otra)).map(([id, , , v]) => [id, v])).toEqual([["comun", 100], ["de-otra", 0.2], ["de-una", 0.1]]);
      const antes = filasNube(nube);
      await otra.evaluate(() => { window.__red = true; });
      await enviar(otra);
      expect(filasNube(nube), "la nube no se pisa").toEqual(antes);
      await page.close();
      await reabrir(otra, true);
      await expect(dialogo(otra)).toBeVisible();
      expect((await pendiente(otra)).payload.customPlanningRows.reduce((t, r) => t + Math.round(r.plannedValue * 100), 0)).toBe(10030);
    });
  }

  test("G2 · una quita la partida y la otra le pone un real sin haberse enterado: no se da por bueno y se pregunta", async ({ page, context }) => {
    test.setTimeout(150000);
    await congelable(context);
    const nube = await conNube(page, context, ["borrable"]);
    const otra = await otraPestana(context, true);
    await congelar(otra);
    await quitar(page, "borrable");
    await enviar(page);
    await otra.evaluate(async () => {
      expenseActuals["borrable|2027-02"] = 7.77; // aún la ve en pantalla
      while (localStorage.getItem(storageKey("customPlanningRows")).includes("borrable")) await new Promise((r) => setTimeout(r, 1));
      saveExpenseActuals();
    });
    await enviar(otra);
    const enCabeza = nube.tablas.finance_state_snapshots.find((s) => s.id === nube.tablas.finance_source_heads[0].snapshot_id).state;
    expect([vigente(nube), enCabeza.expenseActuals], "la vigente no cambia").toEqual([["comun"], {}]);
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeVisible();
    expect((await pendiente(otra)).payload.expenseActuals["borrable|2027-02"]).toBe(7.77);
  });

  test("G2 · una pone un real y la otra quita esa partida sin haberse enterado: tampoco se da por bueno", async ({ page, context }) => {
    test.setTimeout(150000);
    await congelable(context);
    const nube = await conNube(page, context, ["borrable"]);
    const otra = await otraPestana(context, true);
    await congelar(otra);
    await page.evaluate(() => { expenseActuals["borrable|2027-02"] = 7.77; saveExpenseActuals(); });
    await enviar(page);
    await otra.evaluate(async () => {
      customPlanningRows = customPlanningRows.filter((r) => r.id !== "borrable");
      while (!(localStorage.getItem(storageKey("expenseActuals")) || "").includes("borrable")) await new Promise((r) => setTimeout(r, 1));
      saveCustomPlanningRows();
    });
    await enviar(otra);
    expect(vigente(nube)).toEqual(["borrable", "comun"]);
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeVisible();
  });

  test("G3 · lo capturado antes de esperar el turno no se publica sobre la revisión de otra: ni pierde lo que ella añadió ni devuelve lo que borró", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context, ["borrable"]);
    const otra = await otraPestana(context, true);
    // Una tiene el turno y no lo suelta hasta que se le diga; publica dentro de él.
    await page.evaluate(() => new Promise((dentro) => {
      window.__turno = navigator.locks.request("finanzas-casa-nube", async () => {
        dentro();
        await new Promise((r) => { window.__publicar = r; });
        await persistRemotePayload(appStatePayload());
        pestanaCabeceraAnotar();
        await new Promise((r) => { window.__soltar = r; });
      });
    }));
    await otra.evaluate(() => { rowLabelOverrides = { ficticia: "De la otra" }; saveRowLabelOverrides(); flushQueuedRemoteSave(); }); // captura aquí y se queda esperando
    await expect.poll(() => otra.evaluate(() => ensureRemoteSaveQueue().snapshot().running)).toBe(true);
    const antes = await otra.evaluate(() => remoteHeadSnapshotId);
    await anadir(page, fila("nuevo"));
    await quitar(page, "borrable");
    await expect.poll(() => ids(otra)).toEqual(["comun", "nuevo"]);
    await page.evaluate(() => { window.clearTimeout(remoteSaveTimer); window.__publicar(); });
    await expect.poll(() => otra.evaluate(() => remoteHeadSnapshotId)).not.toBe(antes); // ya se ha apuntado la revisión nueva, con lo capturado antes en la mano
    await page.evaluate(() => { window.__soltar(); });
    await otra.evaluate(() => ensureRemoteSaveQueue().flush());
    expect(vigente(nube)).toEqual(["comun", "nuevo"]);
    const id = nube.tablas.finance_source_heads[0].snapshot_id;
    expect(nube.tablas.finance_state_snapshots.find((s) => s.id === id).state.rowLabelOverrides).toEqual({ ficticia: "De la otra" });
    await expect(otra.locator("#syncStatus")).not.toContainText("Otra sesión");
  });

  test("G3 · si otra pestaña no suelta el turno no se compite: sigue pendiente, no se da por sincronizado y sube cuando lo suelta", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await page.evaluate(() => new Promise((dentro) => { navigator.locks.request("finanzas-casa-nube", () => { dentro(); return new Promise((r) => { window.__soltar = r; }); }); }));
    const escrituras = nube.escrituras;
    await otra.evaluate(() => { pestana.esperaTurno = 300; });
    await anadir(otra, fila("en-espera"));
    await enviar(otra);
    expect(nube.escrituras).toBe(escrituras);
    expect(await otra.evaluate(() => ensureRemoteSaveQueue().snapshot().pending)).toBe(true);
    expect(await enPendiente(otra)).toEqual(["comun", "en-espera"]);
    await expect(otra.locator("#syncStatus")).toContainText("pendiente de sincronizar");
    await page.evaluate(() => { window.__soltar(); });
    await expect.poll(() => vigente(nube), { timeout: 30000 }).toEqual(["comun", "en-espera"]);
    await expect.poll(() => pendiente(otra), { timeout: 30000 }).toBeNull();
    await expect(otra.locator("#syncStatus")).toContainText("sincronizada");
  });

  test("G3 · en un navegador sin turnos, dos que publican a la vez acaban con lo de las dos en la nube y sin nada pendiente", async ({ page, context }) => {
    test.setTimeout(150000);
    await context.addInitScript(() => { window.__turnos = navigator.locks; Object.defineProperty(navigator, "locks", { value: undefined, configurable: true }); });
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await anadir(page, fila("de-una"));
    await expect.poll(() => ids(otra)).toEqual(["comun", "de-una"]);
    await otra.evaluate(() => { rowLabelOverrides = { ficticia: "De la otra" }; saveRowLabelOverrides(); });
    await Promise.all([enviar(page), enviar(otra)]);
    await expect.poll(() => Promise.all([page, otra].map((p) => p.evaluate(() => ensureRemoteSaveQueue().snapshot().pending))), { timeout: 45000 }).toEqual([false, false]);
    expect(vigente(nube)).toEqual(["comun", "de-una"]);
    const id = nube.tablas.finance_source_heads[0].snapshot_id;
    expect(nube.tablas.finance_state_snapshots.find((s) => s.id === id).state.rowLabelOverrides).toEqual({ ficticia: "De la otra" });
    expect(await pendiente(otra)).toBeNull();
  });

  test("G3 · dos pestañas sin sitio y sin red, cada una con su cambio: se guardan las dos versiones y, al volver, se pregunta por cada una", async ({ page, context }) => {
    test.setTimeout(180000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    for (const p of [page, otra]) { await cortarRed(p); await sinSitio(p); }
    await anadir(page, fila("sin-sitio-una"));
    await enviar(page);
    await anadir(otra, fila("sin-sitio-otra"));
    await enviar(otra);
    expect(await enPendiente(otra), "lo primero no se sustituye").toEqual(["comun", "sin-sitio-una"]);
    expect((await otra.evaluate(() => stageDurableRemoteSave(9))).persistido).toBe("aparte");
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeVisible();
    await otra.locator("#recoveryResumeSync").click();
    await expect.poll(() => vigente(nube), { timeout: 45000 }).toEqual(["comun", "sin-sitio-una"]);
    // El acuse llega después de la cabecera, cuando acaban las tablas auxiliares: 4-5 s con la máquina cargada, siempre a la primera.
    await expect.poll(() => otra.evaluate(() => { const q = ensureRemoteSaveQueue().snapshot(); return [q.pending, q.lastError]; }), { timeout: 20000 }).toEqual([false, null]);
    await reabrir(otra, true);
    await expect(dialogo(otra), "la segunda versión no se ha perdido, y no se impone sola").toBeVisible();
    expect(await enPendiente(otra)).toEqual(["comun", "sin-sitio-otra"]);
    expect(vigente(nube)).toEqual(["comun", "sin-sitio-una"]);
    await otra.locator("#recoveryUseRemote").click();
    await expect(dialogo(otra)).toBeHidden();
    await reabrir(otra, true);
    await expect(dialogo(otra), "ya decidido, no vuelve a preguntar").toBeHidden();
    expect(await ids(otra)).toEqual(["comun", "sin-sitio-una"]);
  });

  test("la bandeja dice qué ha hecho de verdad: en la cola, aparte, solo la marca o nada", async ({ page }) => {
    await abrir(page);
    const r = await page.evaluate(async () => {
      const caja = FinanceDurableOutbox.createDurableOutbox({ indexedDB, storage: localStorage, dbName: "prueba-bandeja" });
      const op = (pestana, n, extra = {}) => ({ id: "u:f", revision: n, savedAt: `2026-12-26T10:00:0${n}.000Z`, payload: { n }, pestana, ...extra });
      const marca = () => JSON.parse(localStorage.getItem(`${FinanceDurableOutbox.MARKER_PREFIX}u:f`) || "null")?.revision ?? null;
      const s = {};
      const leido = await caja.put(op("A", 1, { sinDisco: true }));
      s.primera = [leido.persistido, marca()];
      s.sinNadaPropio = [(await caja.put(op("B", 2, { propio: false }))).persistido, marca()];
      s.conAlgo = [(await caja.put(op("B", 3, { sinDisco: true }))).persistido, marca()];
      await caja.put(op("A", 4, { sinDisco: true }));
      s.retomaVieja = (await caja.put(op("B", 5, { sinDisco: true, retoma: leido }))).persistido; // A ha seguido escribiendo desde que se leyó
      s.enCola = (await caja.get("u:f")).payload.n;
      await caja.remove("u:f", Infinity, await caja.get("u:f"));
      s.despues = [(await caja.get("u:f")).payload.n, marca()];
      await caja.remove("u:f", Infinity, await caja.get("u:f"));
      s.vacia = [await caja.get("u:f"), marca()];
      await caja.put(op("A", 6));
      s.choque = (await caja.put(op("B", 7, { choque: true }))).persistido;
      await caja.remove("u:f", Infinity, await caja.get("u:f"));
      s.laPisada = (await caja.get("u:f")).payload.n;
      IDBObjectStore.prototype.put = () => { throw new DOMException("lleno", "QuotaExceededError"); };
      s.sinBandeja = (await caja.put(op("A", 8))).persistido;
      s.sinBandejaDeOtra = [(await caja.put(op("B", 9))).persistido, marca()];
      Storage.prototype.setItem = () => { throw new DOMException("lleno", "QuotaExceededError"); };
      s.sinNada = (await caja.put(op("A", 9))).persistido;
      return s;
    });
    expect(r).toEqual({ primera: ["cola", 1], sinNadaPropio: ["", 1], conAlgo: ["aparte", 1], retomaVieja: "aparte", enCola: 4, despues: [5, 5], vacia: [null, null], choque: "cola", laPisada: 6, sinBandeja: "marca", sinBandejaDeOtra: ["", 8], sinNada: "" });
  });

  test("un acuse no repone ni borra lo que haya entrado después de leer la bandeja, aunque la fecha sea la misma", async ({ page }) => {
    await abrir(page);
    const r = await page.evaluate(async () => {
      const caja = FinanceDurableOutbox.createDurableOutbox({ indexedDB, storage: localStorage, dbName: "prueba-acuse" });
      const marca = () => JSON.parse(localStorage.getItem(`${FinanceDurableOutbox.MARKER_PREFIX}u:f`) || "null");
      const s = [];
      for (const iguales of [true, false]) {
        const op = (n, pestana = "A") => ({ id: "u:f", revision: n, savedAt: `2026-12-26T10:00:0${iguales ? 0 : n}.000Z`, payload: { n }, pestana, sinDisco: true, baseHeadSnapshotId: "H0" });
        await caja.put(op(2));
        const leida = await caja.get("u:f");
        await caja.put(op(3));
        const base = await caja.rebase("u:f", leida, "H1");
        const quitada = await caja.remove("u:f", 5, leida);
        const marcaTras = marca()?.revision ?? null; // justo después, antes de que otra escritura la reponga
        const sinIdb = (await FinanceDurableOutbox.createDurableOutbox({ indexedDB: { open: () => { throw new Error("inaccesible"); } }, storage: localStorage }).get("u:f"))?.revision ?? null;
        const queda = await caja.get("u:f");
        const retomaVieja = (await caja.put({ ...op(4, "B"), retoma: leida })).persistido; // misma fecha, otra escritura
        const bien = await caja.rebase("u:f", queda, "H1");
        s.push([base, quitada, marcaTras, sinIdb, queda.payload.n, marca().revision, retomaVieja, bien.payload.n, bien.baseHeadSnapshotId, marca().baseHeadSnapshotId]);
        await caja.remove("u:f", 5, bien);
        await caja.remove("u:f", 5, await caja.get("u:f")); // la de B, que estaba aparte
        s.push([await caja.get("u:f"), marca()]);
      }
      // De una versión anterior, sin identidad: solo es la misma si coincide todo.
      const vieja = { id: "u:f", revision: 1, savedAt: "x", payload: { n: 1 } };
      s.push([[{ ...vieja }], [{ ...vieja, payload: { n: 2 } }], [{ ...vieja, escritura: "e" }], [null]].map(([otra]) => FinanceDurableOutbox.same(vieja, otra)));
      return s;
    });
    const vuelta = [[null, "otra", 3, 3, 3, 3, "aparte", 3, "H1", "H1"], [null, null]];
    expect(r).toEqual([...vuelta, ...vuelta, [true, false, false, false]]);
  });

  test("si no se puede retirar algo de la bandeja no se da por retirado: siguen el contenido y la marca, y al reintentar sí", async ({ page }) => {
    await abrir(page);
    const r = await page.evaluate(async () => {
      const crear = (extra = {}) => FinanceDurableOutbox.createDurableOutbox({ indexedDB, storage: localStorage, dbName: "prueba-fallo", ...extra });
      const marca = () => JSON.parse(localStorage.getItem(`${FinanceDurableOutbox.MARKER_PREFIX}u:f`) || "null")?.revision ?? null;
      const caja = crear();
      await caja.put({ id: "u:f", revision: 3, payload: { n: 3 }, pestana: "A", sinDisco: true });
      const leida = await caja.get("u:f");
      const borrar = IDBObjectStore.prototype.delete;
      IDBObjectStore.prototype.delete = function falla(...a) { const p = borrar.apply(this, a); this.transaction.abort(); return p; };
      const s = [[await caja.remove("u:f", 5, leida), await caja.removeAside("u:f", "A"), marca()]];
      s.push([await crear().remove("u:f"), (await crear().get("u:f")).payload.n]); // reabierta, y sin decir qué se leyó
      IDBObjectStore.prototype.delete = borrar;
      s.push([await crear().remove("u:f", 5, leida), await crear().get("u:f"), marca()]);
      const poner = IDBObjectStore.prototype.put; // lo último no cabe en la bandeja: vale el dispositivo si allí sí cupo, y lo anterior si tampoco
      for (const sinDisco of [false, true]) {
        await caja.put({ id: "u:f", revision: 1, payload: { n: 1 }, pestana: "A" });
        IDBObjectStore.prototype.put = () => { throw new DOMException("lleno", "QuotaExceededError"); };
        await caja.put({ id: "u:f", revision: 2, payload: { n: 2 }, pestana: "A", sinDisco });
        IDBObjectStore.prototype.put = poner;
        const vale = await crear().get("u:f");
        s.push([vale.revision, vale.payload?.n ?? null]);
        await caja.remove("u:f", 2, vale);
        await caja.remove("u:f");
      }
      const sinIdb = crear({ indexedDB: null });
      await sinIdb.put({ id: "u:f", revision: 1, pestana: "A" });
      const solo = await sinIdb.get("u:f");
      await sinIdb.put({ id: "u:f", revision: 2, pestana: "A" });
      s.push([await sinIdb.remove("u:f", 5, solo), marca(), await sinIdb.remove("u:f", 5, await sinIdb.get("u:f")), marca()]);
      return s;
    });
    expect(r).toEqual([["fallo", true, 3], ["fallo", 3], ["retirada", null, null], [2, null], [1, 1], ["otra", 2, "marca", null]]);
  });

  test("si no se puede actualizar la base de lo pendiente se dice y queda todo como estaba; al reintentar sí, y si solo hay marca también", async ({ page }) => {
    await abrir(page);
    const r = await page.evaluate(async () => {
      const crear = (extra = {}) => FinanceDurableOutbox.createDurableOutbox({ indexedDB, storage: localStorage, dbName: "prueba-base", ...extra });
      const marca = () => JSON.parse(localStorage.getItem(`${FinanceDurableOutbox.MARKER_PREFIX}u:b`) || "null")?.baseHeadSnapshotId ?? null;
      const leer = async () => { const x = await crear().get("u:b"); return [x.baseHeadSnapshotId, x.payload?.n ?? null, marca()]; };
      const poner = IDBObjectStore.prototype.put, anotar = Storage.prototype.setItem;
      const s = [];
      await crear().put({ id: "u:b", revision: 3, payload: { n: 3 }, pestana: "A", sinDisco: true, baseHeadSnapshotId: "H0" });
      const leida = await crear().get("u:b");
      IDBObjectStore.prototype.put = function falla(...x) { const p = poner.apply(this, x); this.transaction.abort(); return p; };
      s.push([await crear().rebase("u:b", leida, "H1"), await leer()]);
      IDBObjectStore.prototype.put = poner;
      s.push([(await crear().rebase("u:b", leida, "H1")).baseHeadSnapshotId, await leer()]);
      // Lo último solo consta en la marca, con lo anterior todavía en la bandeja o sin nada en ella.
      for (const vacia of [false, true]) {
        await crear().remove("u:b");
        await crear().put({ id: "u:b", revision: 1, payload: { n: 1 }, pestana: "A", baseHeadSnapshotId: "H0" });
        if (vacia) await crear().remove("u:b");
        IDBObjectStore.prototype.put = () => { throw new DOMException("lleno", "QuotaExceededError"); };
        await crear().put({ id: "u:b", revision: 2, payload: { n: 2 }, pestana: "A", baseHeadSnapshotId: "H0" });
        IDBObjectStore.prototype.put = poner;
        const sola = await crear().get("u:b");
        Storage.prototype.setItem = () => { throw new DOMException("lleno", "QuotaExceededError"); };
        const sinMarca = await crear().rebase("u:b", sola, "H1");
        Storage.prototype.setItem = anotar;
        s.push([sinMarca, await leer(), (await crear().rebase("u:b", sola, "H1")).baseHeadSnapshotId, await leer()]);
      }
      return s;
    });
    const sola = ["fallo", ["H0", null, "H0"], "H1", ["H1", null, "H1"]];
    expect(r).toEqual([["fallo", ["H0", 3, "H0"]], ["H1", ["H1", 3, "H1"]], sola, sola]);
  });

  test("si al llegar el acuse no se puede actualizar lo posterior, se avisa, sigue pendiente y acaba subiendo", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    await cortarRed(page);
    await sinSitio(page);
    await anadir(page, fila("posterior"));
    await enviar(page);
    const r = await page.evaluate(async () => {
      const antes = await ensureDurableOutbox().get(durableOutboxId());
      const poner = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function falla(...x) { const p = poner.apply(this, x); this.transaction.abort(); return p; };
      const error = await clearDurableRemoteSave(antes.revision - 1, appStatePayload()).then(() => "", (e) => e.message);
      IDBObjectStore.prototype.put = poner;
      const queda = await ensureDurableOutbox().get(durableOutboxId());
      return [error, queda.escritura === antes.escritura, queda.baseHeadSnapshotId === antes.baseHeadSnapshotId, queda.payload.customPlanningRows.length];
    });
    expect(r).toEqual(["No se pudo completar la operación pendiente", true, true, 2]);
    await reabrir(page, true);
    await expect(dialogo(page)).toBeVisible();
    await page.locator("#recoveryResumeSync").click();
    await expect.poll(() => vigente(nube), { timeout: 20000 }).toEqual(["comun", "posterior"]);
    await expect.poll(() => pendiente(page), { timeout: 45000 }).toBeNull(); // se retira con el acuse de todo el guardado, posterior a la cabecera
  });

  test("elegir la versión de la nube sin que se pueda retirar lo pendiente no lo da por retirado, y al reabrir se vuelve a preguntar", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await cortarRed(page);
    await sinSitio(page);
    await anadir(page, fila("pendiente"));
    await enviar(page);
    await expect.poll(() => enPendiente(page)).toEqual(["comun", "pendiente"]); // la bandeja tarda un instante: si se cierra antes, no hay nada que recuperar
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeVisible();
    await otra.evaluate(() => { const borrar = IDBObjectStore.prototype.delete; IDBObjectStore.prototype.delete = function falla(...a) { const p = borrar.apply(this, a); this.transaction.abort(); return p; }; });
    await otra.locator("#recoveryUseRemote").click();
    await expect(dialogo(otra)).toBeHidden();
    await expect(otra.locator("#syncStatus")).toContainText("no se pudo limpiar la bandeja local");
    await expect(otra.locator("#syncStatus")).not.toContainText("se retiró");
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeVisible();
    expect(await enPendiente(otra)).toEqual(["comun", "pendiente"]);
    await otra.locator("#recoveryUseRemote").click();
    await expect(otra.locator("#syncStatus")).toContainText("se retiró");
    expect(await pendiente(otra)).toBeNull();
    expect([await ids(otra), vigente(nube)]).toEqual([["comun"], ["comun"]]);
  });

  test("un cambio que no cupo en la bandeja y deja solo su marca no se queda pendiente después de subir", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    await cortarRed(page);
    await anadir(page, fila("uno"));
    await expect.poll(() => enPendiente(page)).toEqual(["comun", "uno"]);
    await page.evaluate(() => { window.__put = IDBObjectStore.prototype.put; });
    await sinBandeja(page);
    await anadir(page, fila("dos"));
    await page.evaluate(() => { IDBObjectStore.prototype.put = window.__put; window.__red = true; });
    await enviar(page);
    expect(vigente(nube)).toEqual(["comun", "dos", "uno"]);
    await expect.poll(() => pendiente(page)).toBeNull();
    await reabrir(page, true);
    await expect(dialogo(page)).toBeHidden();
  });

  test("volver a una pestaña no retoma lo pendiente de otra: lo que solo está en la bandeja no se sustituye ni se retira", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await cortarRed(page);
    await cortarRed(otra);
    await sinSitio(page);
    await anadir(page, fila("solo-bandeja"));
    await enviar(page);
    await otra.evaluate(() => window.__cambiaSesion("SIGNED_IN", window.__sesion)); // el servicio lo avisa cada vez que se vuelve a la pestaña
    await anadir(otra, fila("de-otra"));
    await enviar(otra);
    expect(await enPendiente(page)).toEqual(["comun", "solo-bandeja"]);
    await page.close();
    await otra.evaluate(async () => { window.__red = true; await window.__cambiaSesion("SIGNED_IN", window.__sesion); });
    await enviar(otra);
    expect(vigente(nube)).toEqual(["comun", "de-otra"]);
    expect(await enPendiente(otra), "sigue ahí para preguntar").toEqual(["comun", "solo-bandeja"]);
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeVisible();
  });

  for (const boton of ["#recoveryResumeSync", "#recoveryContinueLocal", "#recoveryUseRemote"]) {
    test(`con la pregunta abierta, lo que otra pestaña publica después no se pisa al contestar (${boton})`, async ({ page, context }) => {
      test.setTimeout(150000);
      const nube = await conNube(page, context);
      await cortarRed(page);
      await anadir(page, fila("pendiente"));
      await enviar(page);
      const otra = await otraPestana(context, true);
      await expect(dialogo(otra)).toBeVisible();
      await page.evaluate(() => { window.__red = true; });
      await enviar(page);
      await anadir(page, fila("posterior"));
      await enviar(page);
      expect(vigente(nube)).toEqual(["comun", "pendiente", "posterior"]);
      await otra.locator(boton).click();
      await expect(dialogo(otra)).toBeHidden();
      await expect.poll(() => ids(otra)).toEqual(["comun", "pendiente", "posterior"]);
      await otra.waitForTimeout(1500);
      await enviar(otra);
      expect([vigente(nube), await enDisco(otra), await ids(page)]).toEqual(Array(3).fill(["comun", "pendiente", "posterior"]));
    });
  }

  test("si lo último no cupo en la bandeja, al reabrir no se ofrece lo anterior: vale lo que hay en el dispositivo", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    await cortarRed(page);
    await anadir(page, fila("uno"));
    await expect.poll(() => enPendiente(page)).toEqual(["comun", "uno"]);
    await sinBandeja(page);
    await anadir(page, fila("dos"));
    await page.waitForTimeout(500);
    await reabrir(page, true);
    await expect(dialogo(page)).toBeVisible();
    await page.locator("#recoveryResumeSync").click();
    await expect.poll(() => vigente(nube), { timeout: 20000 }).toEqual(["comun", "dos", "uno"]);
    expect(await ids(page)).toEqual(["comun", "dos", "uno"]);
    await expect.poll(() => pendiente(page)).toBeNull();
  });

  test("lo pendiente que la nube ya tiene, sin acuse, no se presenta como dos versiones", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    await anadir(page, fila("subida"));
    const antes = await page.evaluate(() => remoteHeadSnapshotId);
    await enviar(page);
    await page.evaluate((base) => stageDurableRemoteSave(9, appStatePayload(), base), antes); // como si se cerrara antes de retirarlo
    await reabrir(page, true);
    await expect(dialogo(page)).toBeHidden();
    expect([await pendiente(page), await ids(page), vigente(nube)]).toEqual([null, ["comun", "subida"], ["comun", "subida"]]);
  });

  test("si al recargar solo queda la marca y los datos son los de la nube, no se pregunta; si no lo son, sí", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const marcar = () => page.evaluate(async () => {
      const poner = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = () => { throw new DOMException("cortado", "AbortError"); }; // la página se va antes de acabar de escribir
      await stageDurableRemoteSave(9);
      IDBObjectStore.prototype.put = poner;
    });
    await marcar();
    expect((await pendiente(page)).payload).toBeUndefined();
    await reabrir(page, true);
    await expect(dialogo(page)).toBeHidden();
    expect([await pendiente(page), await ids(page)]).toEqual([null, ["comun"]]);
    await cortarRed(page);
    await anadir(page, fila("sin-subir"));
    await enviar(page);
    await page.evaluate(() => ensureDurableOutbox().remove(durableOutboxId()));
    await marcar();
    await reabrir(page, true);
    await expect(dialogo(page)).toBeVisible();
    expect([await ids(page), vigente(nube)]).toEqual([["comun", "sin-subir"], ["comun"]]);
  });

  test("un acuse lento no devuelve la revisión compartida a una anterior", async ({ page, context }) => {
    test.setTimeout(150000);
    await conNube(page, context);
    const r = await page.evaluate(() => {
      const posterior = JSON.stringify({ usuario: remoteUser.id, snapshotId: "posterior", asentada: null });
      localStorage.setItem(PESTANA_CABECERA, posterior); // la ha apuntado otra pestaña
      pestanaCabeceraAnotar();
      return [JSON.parse(localStorage.getItem(PESTANA_CABECERA)).snapshotId, remoteHeadSnapshotId];
    });
    expect(r).toEqual(["posterior", "posterior"]);
  });

  test("G3 · sin sitio en el dispositivo, un cambio que entra mientras se procesa el acuse del anterior sigue en la bandeja y se recupera al reabrir", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    const otra = await otraPestana(context, true);
    await sinSitio(page);
    // Barrera: el acuse de la 1 lee la 2 y, antes de que actúe, entra la 3.
    await page.evaluate(() => {
      const caja = ensureDurableOutbox();
      const leer = caja.get;
      window.__leida = new Promise((r) => { window.__haLeido = r; });
      caja.get = async (id) => {
        const registro = await leer(id);
        if (window.__parar) { window.__parar = false; window.__haLeido(registro.payload.customPlanningRows.map((x) => x.id)); await new Promise((r) => { window.__seguir = r; }); }
        return registro;
      };
      window.__demora = new Promise((r) => { window.__llegaLaRed = r; });
    });
    await anadir(page, fila("uno"));
    await page.evaluate(() => { window.__parar = true; flushQueuedRemoteSave(); });
    await expect.poll(() => page.evaluate(() => ensureRemoteSaveQueue().snapshot().running)).toBe(true);
    await anadir(page, fila("dos"));
    await page.evaluate(() => { window.clearTimeout(remoteSaveTimer); window.__demora = null; window.__llegaLaRed(); });
    expect(await page.evaluate(() => window.__leida)).toEqual(expect.arrayContaining(["dos", "uno"]));
    await anadir(page, fila("tres"));
    await page.evaluate(() => { window.clearTimeout(remoteSaveTimer); window.__red = false; window.__seguir(); }); // sin red: la 2 y la 3 no pueden subir y solo están en la bandeja
    await expect.poll(() => page.evaluate(() => ensureRemoteSaveQueue().snapshot().lastError?.message || "")).not.toBe("");
    expect(vigente(nube)).toEqual(["comun", "uno"]);
    expect(await enPendiente(otra)).toEqual(["comun", "dos", "tres", "uno"]);
    expect((await pendiente(otra)).baseHeadSnapshotId, "parte de lo recién publicado").toBe(nube.tablas.finance_source_heads[0].snapshot_id);
    await page.close();
    await reabrir(otra, true);
    await expect(dialogo(otra)).toBeVisible();
    await otra.locator("#recoveryResumeSync").click();
    await expect.poll(() => vigente(nube), { timeout: 45000 }).toEqual(["comun", "dos", "tres", "uno"]);
    await expect.poll(() => pendiente(otra), { timeout: 30000 }).toBeNull();
  });

  test("con dos pestañas a la vista en Hoy, guardar en una no provoca una cadena de guardados entre ellas", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    const otra = await otraPestana(context);
    await irAHoy(page);
    await irAHoy(otra);
    await anadir(page, fila("nueva"));
    await page.waitForTimeout(2000);
    const vueltas = () => Promise.all([page, otra].map((p) => p.evaluate(() => [pestana.novedades, pestana.cambios])));
    const antes = await vueltas();
    await page.waitForTimeout(3000);
    expect(await vueltas()).toEqual(antes);
  });
});

test.describe("DEFECTO", () => {
  test("G2 (parte b) · corregido: sin sesión, dos pestañas que cambian la misma partida sin haberse leído: queda la de la última, provisional, y se pregunta", async ({ page, context }) => {
    test.setTimeout(120000);
    await congelable(context);
    await abrir(page);
    await anadir(page, fila("la-misma"));
    const otra = await otraPestana(context);
    await congelar(otra); // si llega el aviso, la segunda ya ha leído lo de la primera
    await cambiar(page, "la-misma", { plannedValue: 1 });
    await anadir(page, fila("de-la-primera"));
    await cambiar(otra, "la-misma", { plannedValue: 2 });
    await page.close();
    await reabrir(otra);
    expect((await verFilas(otra)).map(([id, , , importe]) => [id, importe])).toEqual([["de-la-primera", 40], ["la-misma", 2]]); // lo compatible, sí
    await expect(otra.locator("#decidirDialogo")).toBeVisible(); // la elección, en pestana-decidir.spec.cjs
  });

  const dice = (page, texto) => expect(aviso(page)).toHaveText(texto, { useInnerText: true });
  const estado = (page) => page.locator("#syncStatus");
  const hora = (page) => page.locator("#durabilityTime");
  const PERDIDO = /^Tu último cambio no está guardado\. No cabe en este dispositivo\. Si cierras la app, se pierde: descarga antes una copia completa\./;
  const PENDIENTE = /^Tu último cambio no se ha guardado en este dispositivo\. Puede que no quede espacio\. Si cierras la app, puede perderse/;
  const EN_LA_NUBE = /^Tu último cambio está en la nube, pero no en este dispositivo\. Aquí no queda espacio\. Si te quedas sin conexión, no lo verás\./;
  const conRed = (page) => page.evaluate(() => { window.__red = true; });

  test("G5 · sin sesión y sin sitio: el aviso, el estado, la hora y la línea de sin conexión dicen que no está guardado; al caber, todo vuelve", async ({ page, context }) => {
    test.setTimeout(120000);
    await abrir(page);
    await page.evaluate(() => { window.__original = Storage.prototype.setItem; });
    await sinSitio(page);
    await anadir(page, fila("no-cabe"));
    await dice(page, PERDIDO);
    await expect(estado(page)).toHaveText("Tu último cambio no está guardado.");
    await expect(hora(page)).toHaveText("último cambio sin guardar");
    await context.setOffline(true);
    await expect(page.locator("#conexionAviso")).toHaveText("Sin conexión · los datos son los de este dispositivo.");
    await context.setOffline(false);
    await page.evaluate(() => { Storage.prototype.setItem = window.__original; queueRemoteSave(); });
    await expect(aviso(page)).toBeHidden();
    await expect(estado(page)).toHaveText("Cambios guardados en este equipo. Inicia sesión para sincronizarlos.");
    await expect(hora(page)).toHaveText(/^Guardado a las/);
  });

  test("G5 · un fallo que no es de espacio no dice que no cabe", async ({ page }) => {
    await abrir(page);
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("no se permite", "SecurityError"); }; });
    await anadir(page, fila("no-se-deja"));
    await dice(page, /^Tu último cambio no está guardado\. Si cierras la app, se pierde/);
  });

  test("G5 · con sesión y sin sitio: espera a la nube, y solo con su acuse dice que está en la nube; otro cambio vuelve a empezar", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    await sinSitio(page);
    await cortarRed(page);
    await anadir(page, fila("no-cabe"));
    await dice(page, PENDIENTE);
    await enviar(page);
    await dice(page, PENDIENTE);
    await expect(estado(page), "el problema se sigue diciendo").toContainText("Failed to fetch");
    await expect(estado(page)).toContainText("Tu último cambio no se ha guardado en este dispositivo.");
    await expect(estado(page)).not.toContainText("a salvo");
    await conRed(page);
    await enviar(page);
    await dice(page, EN_LA_NUBE);
    await expect(estado(page)).toHaveText("Tu último cambio está en la nube, pero no en este dispositivo.");
    await expect(hora(page)).toHaveText("último cambio solo en la nube");
    expect(await aviso(page).getAttribute("data-estado")).toBe("nube");
    expect(vigente(nube)).toContain("no-cabe");
    await cortarRed(page);
    await anadir(page, fila("otro"));
    await dice(page, PENDIENTE);
    expect(vigente(nube)).not.toContain("otro");
  });

  test("G5 · sin sitio ni en el dispositivo ni en la bandeja: no está guardado, y la copia que se ofrece lleva el último cambio", async ({ page, context }) => {
    test.setTimeout(150000);
    const nube = await conNube(page, context);
    await sinSitio(page);
    await sinBandeja(page);
    await cortarRed(page);
    await anadir(page, fila("en-ningun-sitio"));
    await dice(page, PERDIDO);
    await enviar(page);
    await dice(page, PERDIDO);
    await expect(estado(page)).toContainText("Tu último cambio no está guardado.");
    await expect(estado(page)).not.toContainText("a salvo");
    const descarga = page.waitForEvent("download");
    await aviso(page).getByRole("button", { name: "Descargar copia completa" }).click();
    expect(require("node:fs").readFileSync(await (await descarga).path(), "utf8")).toContain("en-ningun-sitio");
    await reabrir(page, true);
    expect([await ids(page), vigente(nube)], "no estaba guardado").toEqual([["comun"], ["comun"]]);
  });

  test("G5 · la bandeja tarda: hasta que confirma no se da por guardado, y cerrar la sesión con ello pendiente tampoco", async ({ page, context }) => {
    test.setTimeout(150000);
    await conNube(page, context);
    await sinSitio(page);
    await cortarRed(page);
    await page.evaluate(() => { const poner = ensureDurableOutbox().put; ensureDurableOutbox().put = async (x) => { await new Promise((r) => { window.__soltar = r; }); return poner(x); }; });
    await anadir(page, fila("lento"));
    await dice(page, PENDIENTE);
    await expect(estado(page)).not.toContainText("guardada en este equipo");
    await page.evaluate(() => { window.__soltar(); remoteUser = null; renderSyncPanel(); });
    await dice(page, PERDIDO);
  });

  /** Entra como `id` (o sale) por el aviso del servicio de cuentas, como en la app. */
  const cambiarCuenta = (page, id) => page.evaluate(async (x) => { window.__sesion = x ? { user: { id: x, email: `${x}@example.com` } } : null; await window.__cambiaSesion("", window.__sesion); }, id);
  const donde = (page) => page.evaluate(() => guardadoDonde());
  for (const [nombre, vuelve] of [["entrar con otra cuenta", "u-otra"], ["volver a entrar con la misma", "u-ficticio"], ["seguir en la misma sesión", ""]]) {
    test(`G5 · un acuse que llega tarde solo vale para la sesión que lo pidió: ${nombre}`, async ({ page, context }) => {
      test.setTimeout(150000);
      const nube = await conNube(page, context);
      await sinSitio(page);
      await page.evaluate(() => { const subir = persistRemotePayload; persistRemotePayload = async (x) => { const r = await subir(x); await new Promise((ok) => { window.__soltar = ok; }); return r; }; });
      await anadir(page, fila("no-cabe"));
      await page.evaluate(() => { flushQueuedRemoteSave(); });
      await page.waitForFunction(() => window.__soltar);
      expect(vigente(nube), "la nube ya lo tiene; falta que lo sepa la app").toContain("no-cabe");
      expect(await donde(page)).toBe("pendiente");
      await cortarRed(page); // lo que venga después no puede acreditarlo otra subida
      if (vuelve) {
        await cambiarCuenta(page, null);
        await dice(page, PERDIDO);
        await cambiarCuenta(page, vuelve);
      }
      await page.evaluate(() => { window.__soltar(); });
      if (!vuelve) { await dice(page, EN_LA_NUBE); return; }
      await page.waitForTimeout(1000);
      expect(await donde(page)).toBe("pendiente");
      await expect(aviso(page)).not.toContainText("está en la nube", { useInnerText: true });
    });
  }

  test("G5 · «está en la nube» no pasa de una cuenta a otra, ni lo que diga tarde la bandeja de la anterior", async ({ page, context }) => {
    test.setTimeout(150000);
    await conNube(page, context);
    await sinSitio(page);
    await anadir(page, fila("no-cabe"));
    await enviar(page);
    await dice(page, EN_LA_NUBE);
    await cortarRed(page);
    await page.evaluate(() => { const poner = ensureDurableOutbox().put; ensureDurableOutbox().put = async (x) => { await poner(x); await new Promise((r) => { window.__soltar = r; }); return { persistido: "nada" }; }; stageDurableRemoteSave(99); });
    await page.waitForFunction(() => window.__soltar);
    const visto = [];
    for (const cuenta of [null, "u-otra", null, "u-ficticio"]) { await cambiarCuenta(page, cuenta); visto.push(await donde(page)); }
    expect(visto).toEqual(["perdido", "pendiente", "perdido", "pendiente"]);
    await page.evaluate(() => { window.__soltar(); });
    await page.waitForTimeout(300);
    expect(await donde(page)).toBe("pendiente");
  });

  for (const ancho of [390, 1440]) {
    test(`G5 · los tres avisos caben y se leen a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 844 });
      await abrir(page);
      await sinSitio(page);
      await anadir(page, fila("no-cabe"));
      for (const donde of ["perdido", "pendiente", "nube"]) {
        await page.evaluate((d) => { qs("guardadoError").dataset.estado = d; }, donde);
        await expect(aviso(page).locator("p[data-donde]:visible")).toHaveCount(1);
        expect((await new (require("@axe-core/playwright").AxeBuilder)({ page }).include("#guardadoError").analyze()).violations.map((v) => v.id)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/g5-${donde}-${ancho}.png` });
      }
    });
  }
});

const restaurar = (page, sobre) => page.evaluate(async (x) => { pendingStateRestore = x; await confirmStateRestore(); }, sobre);
const estadoRestaurar = (page) => page.locator("#stateBackupStatus");
/** La restauración de la nube, como la hace el servidor: una revisión nueva con el contenido de la elegida, solo si la vigente es la esperada. */
const conRestaurar = (page, modo = "") => page.evaluate((fallo) => {
  window.__rpc = 0;
  supabaseClient.rpc = async (nombre, p) => {
    window.__rpc += 1;
    if (window.__antesDeResponder) await window.__antesDeResponder();
    if (fallo) return { data: null, error: { code: fallo, message: "rechazada" } };
    const nube = await window.__nubeLeer();
    const cabeza = nube.tablas.finance_source_heads[0], elegida = nube.tablas.finance_state_snapshots.find((s) => s.id === p.p_target_snapshot_id);
    if (cabeza.snapshot_id !== p.p_expected_head_snapshot_id) return { data: null, error: { code: "40001", message: "revisión más reciente" } };
    nube.tablas.finance_sync_runs.push({ ...nube.tablas.finance_sync_runs.find((x) => x.id === elegida.sync_id), id: p.p_new_sync_id });
    nube.tablas.finance_state_snapshots.push({ ...elegida, id: p.p_new_snapshot_id, sync_id: p.p_new_sync_id, created_at: new Date().toISOString() });
    Object.assign(cabeza, { snapshot_id: p.p_new_snapshot_id, sync_id: p.p_new_sync_id, fingerprint: elegida.fingerprint });
    await window.__nubeGuardar(nube);
    if (window.__perder) { window.__red = false; return { data: null, error: { code: "", message: "Failed to fetch" } }; } // la nube lo ha hecho y la respuesta no llega
    return { data: [], error: null };
  };
}, modo);
/** Un dispositivo con el sitio justo: lo que hay ahora y un poco más. */
const conElSitioJusto = (page) => page.evaluate(() => {
  const ocupa = () => Object.entries({ ...localStorage }).reduce((n, [k, v]) => n + k.length + v.length, 0);
  const tope = ocupa() + 3000, original = Storage.prototype.setItem;
  window.__escritas = [];
  Storage.prototype.setItem = function justo(k, v) { window.__escritas.push(k); if (!window.__sitio && ocupa() - (this.getItem(k) === null ? 0 : k.length + this.getItem(k).length) + k.length + String(v).length > tope) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
});
/** Para lo confirmado en el primer paso con espera (leer lo pendiente) y hace `algo` antes de dejarlo seguir. */
const confirmarYEntretanto = (page, sobre, algo, dato) => page.evaluate(async ([x, codigo, d]) => {
  const bandeja = ensureDurableOutbox(), leer = bandeja.get;
  let soltar; const barrera = new Promise((r) => { soltar = r; });
  bandeja.get = async (...a) => { const v = await leer(...a); await barrera; return v; };
  pendingStateRestore = x;
  const fin = confirmStateRestore();
  bandeja.get = leer;
  await (0, eval)(`(${codigo})`)(d);
  soltar();
  await fin;
}, [sobre, algo.toString(), dato]);
/** Lo que deja listo «Previsualizar versión». */
const sobreNube = (page, id) => page.evaluate(async (x) => {
  const elegida = (await window.__nubeLeer()).tablas.finance_state_snapshots.find((s) => s.id === x);
  return { ...FinanceStateContract.buildBackupEnvelope(elegida.state, { appVersion: "prueba", createdAt: elegida.created_at }), cloudRestore: { snapshotId: x, expectedHeadSnapshotId: remoteHeadSnapshotId } };
}, id);
const conDosRevisiones = async (page, context) => {
  const nube = await conNube(page, context);
  const primera = nube.tablas.finance_source_heads[0].snapshot_id;
  await anadir(page, fila("segunda"));
  await enviar(page);
  expect(vigente(nube)).toEqual(["comun", "segunda"]);
  return { nube, primera };
};

test.describe("Restaurar: todo o nada", () => {
  for (const almacen of ["expenseActuals", "deuda-ofertas", "workbook"]) {
    test(`G4 · una copia que no cabe entera (${almacen}) no cambia nada, lo dice, y repetida con sitio entra entera`, async ({ page, context }) => {
      test.setTimeout(150000);
      const nube = await conNube(page, context);
      const poner = (real, oferta, supuesto) => page.evaluate(([r, o, h]) => { expenseActuals = { "ficticia|2026-11": r }; storageSet(storageKey("deuda-ofertas"), o); baseData.assumptions = { ...baseData.assumptions, prueba: h }; saveWorkbookOverride(); saveLocalSnapshot(); }, [real, oferta, supuesto]);
      const ver = () => page.evaluate(() => [customPlanningRows.map((r) => r.id).sort(), expenseActuals["ficticia|2026-11"], storageGet(storageKey("deuda-ofertas"), ""), baseData.assumptions.prueba, JSON.parse(localStorage.getItem(storageKey("customPlanningRows"))).map((r) => r.id).sort()]);
      await poner(111.11, '["copia"]', 1);
      await anadir(page, fila("de-la-copia"));
      const copia = await page.evaluate(() => FinanceStateContract.buildBackupEnvelope({ ...appStatePayload(), workbookData: structuredClone(baseData) }, { appVersion: "prueba" })); // como si llevara un libro importado
      const laCopia = await ver();
      await quitar(page, "de-la-copia");
      await poner(999.99, '["antes"]', 2);
      await anadir(page, fila("de-antes"));
      await enviar(page);
      const antes = await ver();
      const [disco, enNube] = [await page.evaluate(() => JSON.stringify({ ...localStorage })), vigente(nube)];

      await page.evaluate((parte) => {
        const clave = parte === "workbook" ? WORKBOOK_OVERRIDE_KEY : storageKey(parte);
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function lleno(k, v) { if (k === clave && !window.__sitio && v !== window.__habia) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
        window.__habia = localStorage.getItem(clave);
      }, almacen);
      await restaurar(page, copia);
      await expect(estadoRestaurar(page)).toContainText("No cabe en este dispositivo. Sigues con los datos anteriores.");
      expect(await ver(), "ni en pantalla ni en los datos").toEqual(antes);
      expect(await page.evaluate(() => JSON.stringify({ ...localStorage })), "ni en el dispositivo").toBe(disco);
      await expect(aviso(page), "no hay ningún cambio sin guardar").toBeHidden();
      await enviar(page);
      expect(vigente(nube), "ni en la nube").toEqual(enNube);

      await page.evaluate(() => { window.__sitio = true; });
      await page.evaluate(() => confirmStateRestore()); // la copia sigue lista para repetir
      await expect(estadoRestaurar(page)).toContainText("Restauración completada");
      expect(await ver()).toEqual(laCopia);
      await enviar(page);
      await reabrir(page, true);
      expect(await ver()).toEqual(laCopia);
      expect(vigente(nube)).toEqual(["comun", "de-la-copia"]);
    });
  }

  test("G4 · restaurar pone lo de la copia y no lo que se quedó sin sitio antes", async ({ page }) => {
    test.setTimeout(120000);
    await abrir(page);
    await page.evaluate(() => { expenseActuals = { "ficticia|2026-11": 1 }; saveLocalSnapshot(); });
    const copia = await page.evaluate(() => FinanceStateContract.buildBackupEnvelope(appStatePayload(), { appVersion: "prueba" }));
    await page.evaluate(() => { const original = Storage.prototype.setItem; Storage.prototype.setItem = function lleno(k, v) { if (!window.__sitio) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); }; expenseActuals = { "ficticia|2026-11": 2 }; saveExpenseActuals(); });
    await expect(aviso(page)).toBeVisible();
    await page.evaluate(() => { window.__sitio = true; });
    await restaurar(page, copia);
    await expect(aviso(page)).toBeHidden();
    await reabrir(page);
    expect(await page.evaluate(() => expenseActuals)).toEqual({ "ficticia|2026-11": 1 });
  });

  test("G4 · versión de la nube: si no cabe aquí, a la nube no se le pide nada, ningún dato pasa por un valor provisional y con sitio se repite", async ({ page, context }) => {
    test.setTimeout(150000);
    const { nube } = await conDosRevisiones(page, context);
    await anadir(page, fila("grande", { label: "x".repeat(20000) }));
    await enviar(page);
    const grande = nube.tablas.finance_source_heads[0].snapshot_id;
    await quitar(page, "grande");
    await enviar(page);
    await conRestaurar(page);
    const sobre = await sobreNube(page, grande);
    const otra = await otraPestana(context, true);
    await otra.evaluate(() => { window.__avisos = []; window.addEventListener("storage", (e) => window.__avisos.push(e.key)); });
    await conElSitioJusto(page);
    const disco = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("No cabe en este dispositivo. Sigues con los datos anteriores.");
    await expect(estadoRestaurar(page)).not.toContainText("nube");
    expect([await page.evaluate(() => window.__rpc), vigente(nube), await ids(page)]).toEqual([0, ["comun", "segunda"], ["comun", "segunda"]]);
    expect(await page.evaluate(() => [...new Set(window.__escritas)]), "solo se prueba el sitio, aparte").toEqual(["prueba-de-sitio"]);
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).toBe(disco);
    await otra.waitForTimeout(300);
    expect((await otra.evaluate(() => window.__avisos)).filter((k) => k !== "prueba-de-sitio")).toEqual([]);
    await page.evaluate(() => { window.__sitio = true; });
    await page.evaluate(() => confirmStateRestore());
    await expect(estadoRestaurar(page)).toContainText("Restauración completada");
    expect([await ids(page), vigente(nube)]).toEqual([["comun", "grande", "segunda"], ["comun", "grande", "segunda"]]);
  });

  test("G4 · si no se puede restaurar, ninguna variable de la app cambia ni se pierde lo que está a medio escribir", async ({ page, context }) => {
    test.setTimeout(150000);
    const { primera } = await conDosRevisiones(page, context);
    await conRestaurar(page);
    const sobre = await sobreNube(page, primera);
    const variables = [...require("node:fs").readFileSync("app.js", "utf8").matchAll(/^let ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]).filter((v) => !/Timer$|^pendingStateRestore$|^durableOutbox$|^supabaseClient$/.test(v));
    const foto = () => page.evaluate((nombres) => Object.fromEntries(nombres.map((v) => { try { return [v, JSON.stringify((0, eval)(v)) ?? "—"]; } catch { return [v, "?"]; } })), variables);
    await page.evaluate(() => { selectorSignature = "a"; visualMonthSelectorSignature = "b"; visualAddSectionSignature = "c"; visualBulkEditorSignature = "d"; dataEntryMonthSignature = "e"; seriesEditorSignature = "f"; simulationSignature = "g"; const c = document.createElement("input"); c.id = "borradorFicticio"; document.querySelector("main").append(c); c.value = "a medias"; c.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.evaluate(() => { const original = Storage.prototype.setItem; Storage.prototype.setItem = function lleno(k, v) { if (k === "prueba-de-sitio" || k.startsWith("nube-restauracion")) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); }; });
    const antes = await foto();
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("No cabe en este dispositivo");
    const despues = await foto();
    expect(Object.keys(antes).filter((v) => antes[v] !== despues[v])).toEqual([]);
    expect(await page.locator("#borradorFicticio").inputValue()).toBe("a medias");
    expect(await page.evaluate(() => window.__rpc), "sin poder anotar qué se pide, no se pide").toBe(0);
  });

  for (const [que, algo, dice] of [
    ["elegir otra copia", (d) => { pendingStateRestore = d; setStateBackupStatus("Vista previa de otra", ""); }, "Vista previa de otra"],
    ["cancelar", () => cancelStateRestore(), "Restauración cancelada"],
    ["cambiar de usuario", () => { remoteUser = { ...remoteUser, id: "otra-persona-ficticia" }; }, "La sesión remota ya no está disponible"],
  ]) {
    test(`G4 · ${que} antes de pedírselo a la nube: no se restaura ni lo de antes ni lo nuevo`, async ({ page, context }) => {
      test.setTimeout(150000);
      const { nube, primera } = await conDosRevisiones(page, context);
      await conRestaurar(page);
      const sobre = await sobreNube(page, primera);
      const otro = await sobreNube(page, nube.tablas.finance_source_heads[0].snapshot_id);
      await confirmarYEntretanto(page, sobre, algo, otro);
      await expect(estadoRestaurar(page)).toContainText(dice);
      expect([await page.evaluate(() => window.__rpc), await ids(page), await enDisco(page), vigente(nube)]).toEqual([0, ["comun", "segunda"], ["comun", "segunda"], ["comun", "segunda"]]);
      if (que === "elegir otra copia") expect(await page.evaluate(() => pendingStateRestore.cloudRestore.snapshotId), "la nueva sigue lista").toBe(otro.cloudRestore.snapshotId);
      expect(await page.evaluate(() => ["confirmStateRestore", "cancelStateRestore", "stateBackupFile"].map((x) => qs(x).disabled))).toEqual([false, false, false]);
    });
  }

  test("G4 · pedida ya a la nube, no se puede cancelar ni elegir otra; y si aun así hay otra, se restaura la confirmada y la otra vista previa se queda", async ({ page, context }) => {
    test.setTimeout(150000);
    const { nube, primera } = await conDosRevisiones(page, context);
    await conRestaurar(page);
    const sobre = await sobreNube(page, primera);
    await page.evaluate(() => { window.__antesDeResponder = async () => { window.__mandos = ["confirmStateRestore", "cancelStateRestore", "prepareCloudRestore", "previewCloudRestore", "stateBackupFile"].map((x) => qs(x).disabled); pendingStateRestore = { ...pendingStateRestore, otra: true }; setStateBackupStatus("Vista previa de otra", ""); }; });
    await restaurar(page, sobre);
    expect(await page.evaluate(() => [window.__mandos, pendingStateRestore.otra])).toEqual([[true, true, true, true, true], true]);
    await expect(estadoRestaurar(page)).toContainText("Vista previa de otra");
    expect([await ids(page), await enDisco(page), vigente(nube)]).toEqual([["comun"], ["comun"], ["comun"]]);
  });

  test("G4 · si cambia el usuario mientras la nube restaura, aquí no se toca nada", async ({ page, context }) => {
    test.setTimeout(150000);
    const { primera } = await conDosRevisiones(page, context);
    await conRestaurar(page);
    const sobre = await sobreNube(page, primera);
    await page.evaluate(() => { window.__antesDeResponder = async () => { remoteUser = { ...remoteUser, id: "otra-persona-ficticia" }; }; });
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("la sesión ha cambiado. Aquí no se ha tocado nada");
    expect([await ids(page), await enDisco(page)]).toEqual([["comun", "segunda"], ["comun", "segunda"]]);
  });

  for (const parte of ["customPlanningRows", "deuda-ofertas"]) {
    test(`G4 · otra pestaña escribe en el dispositivo mientras la nube restaura, sin que esta se haya enterado (${parte}): no se pisa`, async ({ page, context }) => {
      test.setTimeout(150000);
      const { nube, primera } = await conDosRevisiones(page, context);
      await congelable(context);
      await conRestaurar(page);
      const sobre = await sobreNube(page, primera);
      const otra = await otraPestana(context, true);
      await page.evaluate(() => { window.__antesDeResponder = () => new Promise((r) => { window.__soltar = r; }); });
      const fin = restaurar(page, sobre);
      await page.waitForFunction(() => window.__soltar);
      await page.evaluate(() => { window.addEventListener("storage", (e) => e.stopImmediatePropagation(), true); window.clearTimeout(pestanaEspera); pestanaRevisar = () => {}; }); // el aviso no llega
      await otra.evaluate(([k, f]) => { if (k === "customPlanningRows") { customPlanningRows.push(f); saveCustomPlanningRows(); } else storageSet(storageKey(k), '["de-la-otra"]'); }, [parte, fila("de-la-otra")]);
      const escrito = await otra.evaluate((k) => localStorage.getItem(storageKey(k)), parte);
      await page.evaluate(() => window.__soltar());
      await fin;
      await expect(estadoRestaurar(page)).toContainText("Tus datos han cambiado");
      expect(await page.evaluate((k) => localStorage.getItem(storageKey(k)), parte)).toBe(escrito);
      expect(await ids(page)).toContain("segunda");
      expect(vigente(nube)).toEqual(["comun"]);
    });
  }

  test("G4 · si falla por algo que no es el sitio, no se dice que no cabe", async ({ page }) => {
    test.setTimeout(120000);
    await abrir(page);
    const copia = await page.evaluate(() => FinanceStateContract.buildBackupEnvelope(appStatePayload(), { appVersion: "prueba" }));
    await anadir(page, fila("de-antes"));
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("no se permite", "SecurityError"); }; });
    await restaurar(page, copia);
    await expect(estadoRestaurar(page)).toContainText("No se completó la restauración");
    await expect(estadoRestaurar(page)).not.toContainText("No cabe");
    expect(await enDisco(page)).toContain("de-antes");
  });

  for (const [cuando, revertido] of [["al preparar", true], ["a mitad", false]]) test(`G4 · si otra pestaña escribe ${cuando} de un guardado de todo o nada, lo suyo no se pisa`, async ({ page }) => {
    test.setTimeout(120000);
    await abrir(page);
    const visto = await page.evaluate((modo) => {
      const k = storageKey("expenseActuals"), z = storageKey("budgets"), original = Storage.prototype.setItem;
      expenseActuals = { "ficticia|2026-11": 1 }; saveLocalSnapshot();
      const deOtra = '{"ficticia|2026-11":55}';
      if (modo === "a mitad") Storage.prototype.setItem = function malo(c, v) { if (c === z) { original.call(this, k, deOtra); throw new DOMException("lleno", "QuotaExceededError"); } return original.call(this, c, v); };
      let error;
      try {
        FinanceImportarAparte.importar(() => { expenseActuals = { "ficticia|2026-11": 9 }; budgets = [{ id: "ficticio", nota: "x".repeat(500) }]; saveLocalSnapshot(); if (modo === "al preparar") original.call(localStorage, k, deOtra); });
      } catch (e) { error = [e.name, e.revertido]; } finally { Storage.prototype.setItem = original; }
      return [error, localStorage.getItem(k) === deOtra, expenseActuals["ficticia|2026-11"], budgets.length];
    }, cuando);
    expect(visto).toEqual([["NoGuardado", revertido], true, 1, 0]);
  });

  test("G4 · escritura ajena entre dos claves: no se pisa, y al volver atrás solo se deshace lo escrito aquí", async ({ page }) => {
    await abrir(page);
    const visto = await page.evaluate(() => {
      const probar = (alEscribirA, fallaB) => {
        const datos = { a: "0", b: "0", c: "0" }, propias = [];
        const real = { getItem: (k) => datos[k] ?? null, removeItem: (k) => { delete datos[k]; }, setItem: (k, v) => { if (k === "b" && fallaB) throw new DOMException("lleno", "QuotaExceededError"); propias.push(k); datos[k] = v; if (k === "a" && v === "1") datos.c = alEscribirA; } };
        try { FinanceImportarAparte.guardar({ a: "1", b: "1", c: "1" }, real); return ["guardado", datos, propias]; } catch (e) { return [e.name, e.revertido, datos, propias]; }
      };
      return [probar("9", false), probar("1", true)];
    });
    expect(visto).toEqual([["NoGuardado", true, { a: "0", b: "0", c: "9" }, ["a", "b", "a", "b"]], ["NoGuardado", true, { a: "0", b: "0", c: "1" }, ["a", "a"]]]);
  });

  for (const sesion of [false, true]) {
    test(`G4 · mientras una pestaña restaura una copia, la otra deja lo suyo para después: ni se pisa, ni se avisa, ni se sube una mezcla (${sesion ? "con" : "sin"} sesión)`, async ({ page, context }) => {
      test.setTimeout(150000);
      let nube = null;
      if (sesion) nube = await conNube(page, context); else { await abrir(page); await anadir(page, fila("comun")); }
      const copia = await page.evaluate(() => FinanceStateContract.buildBackupEnvelope(appStatePayload(), { appVersion: "prueba" }));
      await anadir(page, fila("de-antes"));
      if (sesion) await enviar(page);
      const otra = await otraPestana(context, sesion);
      const fin = restaurar(page, copia);
      await otra.waitForFunction(() => FinanceImportarAparte.ocupado(), null, { polling: 5 });
      const [antes, avisado] = await otra.evaluate((f) => { const k = storageKey("customPlanningRows"), a = localStorage.getItem(k); customPlanningRows.push(f); saveCustomPlanningRows(); return [localStorage.getItem(k) === a, !qs("guardadoError").hidden]; }, fila("de-la-otra"));
      expect([antes, avisado], "no escribe todavía, y no es un fallo").toEqual([true, false]);
      await fin;
      await expect(estadoRestaurar(page)).toContainText("Restauración completada");
      await expect.poll(() => enDisco(page), { timeout: 10000 }).toContain("de-la-otra");
      await expect(aviso(otra)).toBeHidden();
      await expect.poll(async () => JSON.stringify(await ids(page)) === JSON.stringify(await enDisco(page)), { timeout: 10000 }).toBe(true);
      const quedan = await enDisco(page);
      expect(quedan).toContain("comun");
      expect(await page.evaluate(() => localStorage.getItem("guardado-en-curso"))).toBe(null);
      if (sesion) { for (const p of [page, otra]) await enviar(p); await expect.poll(() => vigente(nube), { timeout: 20000 }).toEqual(quedan); }
      await otra.close();
      await reabrir(page, sesion);
      expect(await ids(page)).toEqual(quedan);
    });
  }

  // Una copia de fichero también espera su turno: lo que pase mientras no puede acabar en otra cuenta ni pisar lo que se acaba de escribir.
  for (const [nombre, antes, despues] of [["de una cuenta a otra", "cuenta-a", "cuenta-b"], ["al cerrar la sesión", "cuenta-a", null], ["al iniciarla", null, "cuenta-a"], ["al editar un dato", null, null]]) {
    for (const cuando of ["al pedir el turno", "con el turno ya anunciado"]) {
      test(`G4 · copia de fichero, ${nombre}, ${cuando}: no escribe, no sube y no dice que haya acabado`, async ({ page }) => {
        await abrir(page);
        await anadir(page, fila("comun"));
        const visto = await page.evaluate(async ([de, a, anunciado, nueva]) => {
          const copia = FinanceStateContract.buildBackupEnvelope({ ...appStatePayload(), customPlanningRows: [] }, { appVersion: "prueba" });
          const foto = () => Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => datoDelHogar(k) && !k.startsWith("canonical"))); // los canónicos los rehace la app sola medio segundo después de guardar
          const quien = (id) => { remoteUser = id ? { id } : null; };
          let subidas = 0;
          queueRemoteSave = () => { subidas += 1; };
          quien(de);
          pendingStateRestore = copia;
          const fin = confirmStateRestore();
          while (anunciado && !localStorage.getItem("guardado-en-curso")) await new Promise((r) => { setTimeout(r, 5); });
          if (de === a) { customPlanningRows.push(nueva); saveCustomPlanningRows(); } else quien(a);
          subidas = 0;
          const justo = foto();
          await fin;
          const luego = foto(), salida = { cambiadas: Object.keys({ ...justo, ...luego }).filter((k) => justo[k] !== luego[k]), subidas, filas: customPlanningRows.map((r) => r.id).sort(), dicho: qs("stateBackupStatus").textContent, turno: localStorage.getItem("guardado-en-curso"), sigue: pendingStateRestore === copia && !qs("confirmStateRestore").disabled };
          quien(null);
          return salida;
        }, [antes, despues, cuando !== "al pedir el turno", fila("escrita-mientras")]);
        const edita = antes === despues;
        expect(visto).toMatchObject({ cambiadas: [], subidas: 0, filas: edita ? ["comun", "escrita-mientras"] : ["comun"], turno: null, sigue: true });
        expect(visto.dicho).toContain(edita ? "No se pudo guardar y no ha cambiado nada." : "La sesión remota ya no está disponible.");
        expect(visto.dicho).not.toContain("completada");
        if (edita) { // reintentar, ya con todo quieto, funciona
          await page.evaluate(() => confirmStateRestore());
          await expect(estadoRestaurar(page)).toContainText("Restauración completada");
          expect(await enDisco(page)).toEqual([]);
        }
      });
    }
  }

  test("G4 · sin turno acreditado no se hace nada: anuncio que no cabe, turno caducado y dos operaciones a la vez, en una pestaña o en dos", async ({ page, context }) => {
    await abrir(page);
    await anadir(page, fila("comun"));
    const visto = await page.evaluate(async () => {
      const aparte = FinanceImportarAparte, poner = Storage.prototype.setItem, ahora = Date.now;
      const foto = () => JSON.stringify(Object.entries({ ...localStorage }).filter(([k]) => datoDelHogar(k) && !k.startsWith("canonical")).sort());
      const calculos = () => Object.keys(localStorage).filter((k) => k.startsWith("canonical")).sort().join();
      const probar = async (...tareas) => { let hechas = 0; const r = await Promise.allSettled(tareas.map(() => aparte.exclusiva(() => { hechas += 1; return "hecha"; }))); return [hechas, r.map((x) => x.value || [x.reason.name, x.reason.revertido, x.reason.cause.name])]; };
      const antes = foto() + calculos(), salida = {}, quitar = Storage.prototype.removeItem;
      salida.apartadas = [];
      Storage.prototype.removeItem = function (k) { salida.apartadas.push([k.startsWith("canonical"), datoDelHogar(k)]); return quitar.call(this, k); };
      Storage.prototype.setItem = function lleno(k, v) { if (k === "guardado-en-curso") throw new DOMException("lleno", "QuotaExceededError"); return poner.call(this, k, v); };
      salida.sinAnuncio = await probar(1);
      salida.igual = foto() + calculos() === antes; // el cálculo que se apartó para hacer sitio ha vuelto
      Storage.prototype.setItem = poner; Storage.prototype.removeItem = quitar;
      const dormida = probar(1);
      while (!localStorage.getItem("guardado-en-curso")) await new Promise((r) => { setTimeout(r, 5); });
      Date.now = () => ahora() + 5000;
      salida.caducado = await dormida;
      Date.now = ahora;
      salida.dosAqui = await probar(1, 2);
      const locks = navigator.locks;
      Object.defineProperty(navigator, "locks", { value: undefined, configurable: true });
      salida.dosAquiSinCerrojo = await probar(1, 2);
      Object.defineProperty(navigator, "locks", { value: locks, configurable: true });
      salida.despues = await probar(1);
      salida.turno = localStorage.getItem("guardado-en-curso");
      return salida;
    });
    const no = ["NoGuardado", true, "Error"];
    expect(visto).toEqual({ apartadas: [[true, false]], sinAnuncio: [0, [["NoGuardado", true, "QuotaExceededError"]]], igual: true, caducado: [0, [no]], dosAqui: [1, ["hecha", no]], dosAquiSinCerrojo: [1, ["hecha", no]], despues: [1, ["hecha"]], turno: null });
    const otra = await otraPestana(context);
    // La otra se duerme con su operación a medias y su anuncio caduca: el cerrojo del navegador sigue siendo suyo.
    await otra.evaluate(() => { navigator.locks.request("finanzas-casa-dispositivo", () => new Promise((r) => { window.__soltar = r; })); });
    const pedir = () => page.evaluate(() => FinanceImportarAparte.exclusiva(() => "hecha").catch((e) => e.name));
    await expect.poll(pedir).toBe("NoGuardado");
    await otra.evaluate(() => window.__soltar());
    await expect.poll(pedir).toBe("hecha");
  });

  test("G4 · con el navegador lleno hasta el último carácter, una copia más pequeña se puede restaurar", async ({ page }) => {
    test.setTimeout(90000);
    await abrir(page);
    await anadir(page, fila("comun"));
    const copia = await page.evaluate(() => FinanceStateContract.buildBackupEnvelope(appStatePayload(), { appVersion: "prueba" }));
    await anadir(page, fila("grande", { label: "x".repeat(20000) }));
    await page.evaluate(() => { for (let n = 1 << 20, i = 0; n >= 1;) { try { localStorage.setItem(`relleno${i}`, "x".repeat(n)); i += 1; } catch { n = Math.floor(n / 2); } } });
    await restaurar(page, copia);
    await expect(estadoRestaurar(page)).toContainText("Restauración completada");
    await reabrir(page);
    expect(await ids(page)).toEqual(["comun"]);
  });

  test("G4 · volver a guardar lo que no ha cambiado no escribe nada: no puede tapar lo que otra pestaña acaba de guardar", async ({ page }) => {
    await abrir(page);
    await anadir(page, fila("comun"));
    const escritas = await page.evaluate(() => {
      saveLocalSnapshot();
      const original = Storage.prototype.setItem, claves = [];
      Storage.prototype.setItem = function mirar(k, v) { claves.push(k); return original.call(this, k, v); };
      saveLocalSnapshot();
      Storage.prototype.setItem = original;
      return claves;
    });
    expect(escritas).toEqual([]);
  });

  test("G4 · dos pestañas restauran a la vez: solo lo hace una y la otra no cambia nada; un turno abandonado caduca", async ({ page, context }) => {
    test.setTimeout(150000);
    await abrir(page);
    const copia = await page.evaluate(() => FinanceStateContract.buildBackupEnvelope(appStatePayload(), { appVersion: "prueba" }));
    await anadir(page, fila("de-antes"));
    const otra = await otraPestana(context);
    await Promise.all([restaurar(page, copia), restaurar(otra, copia)]);
    const dicho = await Promise.all([page, otra].map((p) => estadoRestaurar(p).innerText()));
    expect(dicho.filter((t) => t.includes("Restauración completada")).length).toBeLessThanOrEqual(2);
    expect(dicho.every((t) => /Restauración completada|No se completó la restauración/.test(t))).toBe(true);
    await page.evaluate(() => localStorage.setItem("guardado-en-curso", `otra-que-se-cerro|${Date.now()}`));
    await anadir(page, fila("tras-el-cierre"));
    expect(await enDisco(page)).not.toContain("tras-el-cierre");
    await expect.poll(() => enDisco(page), { timeout: 10000 }).toContain("tras-el-cierre");
  });

  test("G4 · dos pestañas piden la misma restauración: una se queda sin respuesta y la nube rechaza la otra; la marca de la primera sigue y al reabrir manda la que ganó", async ({ page, context }) => {
    test.setTimeout(180000);
    const { nube, primera } = await conDosRevisiones(page, context);
    const otra = await otraPestana(context, true);
    for (const p of [page, otra]) await conRestaurar(p);
    const [sobre, suyo] = [await sobreNube(page, primera), await sobreNube(otra, primera)];
    await page.evaluate(() => { window.__perder = true; });
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("No se ha podido confirmar");
    const [suMarca] = await page.evaluate(() => restauracionesPedidas());
    await otra.evaluate(() => { restauracionesPedidas = () => []; }); // la suya sale a la vez: no ha visto la otra
    await restaurar(otra, suyo);
    await expect(estadoRestaurar(otra)).toContainText("Otra sesión publicó cambios");
    expect(await page.evaluate(() => restauracionesPedidas())).toEqual([suMarca]);
    expect(nube.tablas.finance_source_heads[0].snapshot_id).toBe(suMarca.nueva);
    await otra.close();
    await reabrir(page, true);
    await expect.poll(() => ids(page)).toEqual(["comun"]);
    await expect(dialogo(page)).toBeHidden();
  });

  for (const final of ["repetir", "subir algo", "reabrir", "reabrir con algo pendiente"]) {
    test(`G4 · la nube restaura pero la respuesta se pierde: no se da por rechazada (${final})`, async ({ page, context }) => {
      test.setTimeout(180000);
      const { nube, primera } = await conDosRevisiones(page, context);
      await conRestaurar(page);
      const sobre = await sobreNube(page, primera);
      await page.evaluate(() => { window.__perder = true; });
      await restaurar(page, sobre);
      await expect(estadoRestaurar(page)).toContainText("No se ha podido confirmar si la nube ha restaurado la versión. Aquí no ha cambiado nada.");
      expect([await ids(page), vigente(nube)]).toEqual([["comun", "segunda"], ["comun"]]);
      const [pedida] = await page.evaluate(() => restauracionesPedidas());
      expect(pedida.nueva).toBe(nube.tablas.finance_source_heads[0].snapshot_id);
      const revisiones = nube.tablas.finance_state_snapshots.length;
      if (final === "repetir") {
        await page.evaluate(() => confirmStateRestore());
        await expect(estadoRestaurar(page), "sigue sin red").toContainText("No se ha podido confirmar");
        await page.evaluate(() => { window.__red = true; window.__perder = false; });
        await page.evaluate(() => confirmStateRestore());
        await expect(estadoRestaurar(page)).toContainText("Restauración completada");
        expect([await ids(page), await page.evaluate(() => [window.__rpc, restauracionesPedidas()]), nube.tablas.finance_state_snapshots.length], "sin pedirla dos veces").toEqual([["comun"], [1, []], revisiones]);
        await anadir(page, fila("despues"));
        await enviar(page);
        expect(vigente(nube)).toEqual(["comun", "despues"]);
        return;
      }
      if (final !== "reabrir") await anadir(page, fila("despues"));
      if (final === "subir algo") {
        await page.evaluate(() => { window.__red = true; });
        await enviar(page);
        await page.waitForTimeout(5000);
        expect([vigente(nube), nube.tablas.finance_state_snapshots.length], "no se pone encima sin preguntar").toEqual([["comun"], revisiones]);
      } else if (final !== "reabrir") await page.waitForFunction(async () => (await ensureDurableOutbox().get(durableOutboxId()))?.payload?.customPlanningRows?.length === 3);
      await reabrir(page, true);
      if (final === "reabrir") {
        await expect.poll(() => ids(page)).toEqual(["comun"]);
        await expect(dialogo(page)).toBeHidden();
      } else {
        await expect(dialogo(page)).toBeVisible();
        expect([await enPendiente(page), vigente(nube)]).toEqual([["comun", "despues", "segunda"], ["comun"]]);
      }
    });
  }

  test("G4 · la nube restaura, la respuesta se pierde y la red vuelve enseguida: se comprueba y se completa", async ({ page, context }) => {
    test.setTimeout(150000);
    const { nube, primera } = await conDosRevisiones(page, context);
    await conRestaurar(page);
    const sobre = await sobreNube(page, primera);
    await page.evaluate(() => { const rpc = supabaseClient.rpc; supabaseClient.rpc = async (...a) => { await rpc(...a); throw new TypeError("Failed to fetch"); }; });
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("Restauración completada");
    expect([await ids(page), await enDisco(page), vigente(nube)]).toEqual([["comun"], ["comun"], ["comun"]]);
  });

  test("G4 · restaurada, pero lo pendiente no se puede retirar: se dice, no se da por completa y al volver se pregunta", async ({ page, context }) => {
    test.setTimeout(150000);
    const { nube, primera } = await conDosRevisiones(page, context);
    const sobre = await sobreNube(page, primera);
    await conRestaurar(page);
    await cortarRed(page);
    await anadir(page, fila("se-queda"));
    await page.waitForFunction(async () => (await ensureDurableOutbox().get(durableOutboxId()))?.payload?.customPlanningRows?.length === 3);
    await page.evaluate(() => { IDBObjectStore.prototype.delete = () => { throw new DOMException("no", "UnknownError"); }; });
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("Versión restaurada, con un cambio pendiente");
    await expect(estadoRestaurar(page)).not.toContainText("Restauración completada");
    expect([await ids(page), vigente(nube), await enPendiente(page)]).toEqual([["comun"], ["comun"], ["comun", "se-queda", "segunda"]]);
    await reabrir(page, true);
    await expect(dialogo(page)).toBeVisible();
  });

  test("G4 · versión de la nube rechazada: lo pendiente de esta pestaña no se pierde y acaba subiendo", async ({ page, context }) => {
    test.setTimeout(150000);
    const { nube, primera } = await conDosRevisiones(page, context);
    const sobre = await sobreNube(page, primera);
    await conRestaurar(page, "40001");
    await cortarRed(page);
    await anadir(page, fila("sin-subir", { plannedValue: 0.07 }));
    await page.waitForFunction(async () => (await ensureDurableOutbox().get(durableOutboxId()))?.payload?.customPlanningRows?.length === 3);
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("Otra sesión publicó cambios");
    expect([await ids(page), await enPendiente(page)]).toEqual([["comun", "segunda", "sin-subir"], ["comun", "segunda", "sin-subir"]]);
    await page.evaluate(() => { window.__red = true; });
    await expect.poll(() => vigente(nube), { timeout: 20000, message: "sin tocar nada" }).toEqual(["comun", "segunda", "sin-subir"]);
  });

  for (const modo of ["rechazada", "aceptada"]) {
    test(`G4 · versión de la nube ${modo}: lo que otra pestaña solo tenía en la bandeja sigue ahí y al volver se pregunta`, async ({ page, context }) => {
      test.setTimeout(180000);
      const { nube, primera } = await conDosRevisiones(page, context);
      const sobre = await sobreNube(page, primera);
      await conRestaurar(page, modo === "rechazada" ? "40001" : "");
      const otra = await otraPestana(context, true);
      await sinSitio(otra);
      await cortarRed(otra);
      await anadir(otra, fila("solo-en-la-bandeja", { plannedValue: 0.07 }));
      await otra.waitForFunction(async () => (await ensureDurableOutbox().get(durableOutboxId()))?.payload?.customPlanningRows?.some((r) => r.id === "solo-en-la-bandeja"));
      await otra.close();
      await restaurar(page, sobre);
      await expect(estadoRestaurar(page)).toContainText(modo === "rechazada" ? "No se completó" : "Versión restaurada, con un cambio pendiente");
      expect(vigente(nube)).toEqual(modo === "rechazada" ? ["comun", "segunda"] : ["comun"]);
      await reabrir(page, true);
      await expect(dialogo(page)).toBeVisible();
      expect(await enPendiente(page)).toContain("solo-en-la-bandeja");
    });
  }

  test("G4 · versión de la nube aceptada: se retira lo pendiente de esta pestaña, no se pregunta al volver y no se sube otra vez", async ({ page, context }) => {
    test.setTimeout(150000);
    const { nube, primera } = await conDosRevisiones(page, context);
    const sobre = await sobreNube(page, primera);
    await conRestaurar(page);
    await cortarRed(page);
    await anadir(page, fila("se-descarta"));
    await page.waitForFunction(async () => (await ensureDurableOutbox().get(durableOutboxId()))?.payload?.customPlanningRows?.length === 3);
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("Restauración completada");
    await page.evaluate(() => { window.__red = true; });
    const revisiones = nube.tablas.finance_state_snapshots.length;
    await page.waitForTimeout(6000);
    expect([await ids(page), vigente(nube), await pendiente(page), nube.tablas.finance_state_snapshots.length]).toEqual([["comun"], ["comun"], null, revisiones]);
    await reabrir(page, true);
    await expect(dialogo(page)).toBeHidden();
    expect(await ids(page)).toEqual(["comun"]);
  });

  test("G4 · si el sitio se acaba después de que la nube acepte, aquí no se mezcla nada, se dice y se pregunta", async ({ page, context }) => {
    test.setTimeout(150000);
    const { nube, primera } = await conDosRevisiones(page, context);
    const sobre = await sobreNube(page, primera);
    await conRestaurar(page);
    await page.evaluate(() => { window.__antesDeResponder = async () => { const original = Storage.prototype.setItem; Storage.prototype.setItem = function lleno(k, v) { if (k === storageKey("customPlanningRows") && !v.includes("segunda")) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); }; }; });
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("ya es la vigente en la nube, pero no se pudo guardar en este dispositivo: aquí siguen los datos de antes");
    expect([await ids(page), await enDisco(page), vigente(nube)]).toEqual([["comun", "segunda"], ["comun", "segunda"], ["comun"]]);
    await anadir(page, fila("despues"));
    await enviar(page);
    expect(vigente(nube), "lo de aquí no se pone encima sin preguntar").toEqual(["comun"]);
    await reabrir(page, true);
    await expect(dialogo(page)).toBeVisible();
  });

  test("G4 · un cambio hecho mientras la nube restaura no se pisa: queda aquí y se pregunta", async ({ page, context }) => {
    test.setTimeout(150000);
    const { nube, primera } = await conDosRevisiones(page, context);
    const sobre = await sobreNube(page, primera);
    await conRestaurar(page);
    await page.evaluate((f) => { window.__antesDeResponder = async () => { customPlanningRows.push(f); saveCustomPlanningRows(); await new Promise((r) => setTimeout(r, 300)); }; }, fila("mientras"));
    await restaurar(page, sobre);
    await expect(estadoRestaurar(page)).toContainText("Tus datos han cambiado");
    expect([await ids(page), vigente(nube)]).toEqual([["comun", "mientras", "segunda"], ["comun"]]);
    await enviar(page);
    expect(vigente(nube)).toEqual(["comun"]);
    await reabrir(page, true);
    await expect(dialogo(page)).toBeVisible();
  });
});
