const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");
const { instalarRegistroEscrituras, esperarLibroEstable, marcaEscrituras, escriturasDesde, describirEscrituras } = require("./helpers/escrituras-almacenamiento.cjs");

// El ojo («ocultar las cifras», ocultar-cifras.js) no guarda el estado al apagarse (20/12/2026; opción 1 aprobada por Codex;
// docs/OJO_GUARDADO_COMPLETO_2026-12-20.md). Antes, apagar llamaba a render(), que lee los controles y guarda todo: copia local entera,
// cachés del motor (canonical*), ajustes del escenario y, con sesión, la cola remota. Ahora repinta solo la pantalla activa.
//
// Datos SINTÉTICOS sobre la demo pública, reloj el 20/12/2026 a las 9:00: en Hoy, un cobro ficticio de 500 € adelantado al 23/12 (como en
// tests/hoy-ventana-corta.spec.cjs) para que salga el aviso de ventana corta; en la Agenda, una partida ficticia del mes que viene con reales
// el día 15 (como en tests/n170-fijar-dia.spec.cjs).
//
// Qué se permite escribir al alternar el ojo: la preferencia (`ocultar-cifras`) y el medidor de uso (`medidor-utilidad`: anota la acción y,
// al repintar Hoy, la vista del área; son métricas del dispositivo, no datos contables) y, solo si es idéntica, `usage-days` (WP-03, panel de uso
// de este dispositivo: cada pintado de Hoy anota el día de uso y la edad de los saldos enseñados vía finding-test-ui.js → usage-panel.js; al
// repintar el mismo día reescribe el mismo valor). Nada más: ni claves contables ni cachés.
//
// «Cola simulada» (sin red): tras arrancar se finge una sesión (`remoteUser` y `supabaseClient` falsos, asignados en el ámbito global del
// script clásico app.js) y se sustituyen ensureRemoteSaveQueue(), stageDurableRemoteSave() y persistRemotePayload() por espías que solo
// cuentan. Las llamadas internas de app.js pasan por el objeto global (son declaraciones de función de un script clásico), así que el espía
// las ve. Con la sesión fingida, el render() de antes habría llegado a la cola; aquí se exige que nadie la toque. Además se cuentan
// queueRemoteSave(), saveLocalSnapshot() y saveScenarioSettings() para el diagnóstico.
const HOY = new Date(2026, 11, 20, 9, 0, 0);
const PERMITIDAS = new Set(["ocultar-cifras", "medidor-utilidad"]);
const COBRO = "income|f4-cobro";

function url(vista, tema) {
  const q = [];
  if (vista === "agenda") q.push("v3=1", "agenda=1");
  if (tema === "clasico") q.push("tema=clasico");
  const hash = { hoy: "#home", control: "#home", plan: "#plan", agenda: "#plan" }[vista];
  return `/index.html${q.length ? `?${q.join("&")}` : ""}${hash}`;
}

async function sembrarHoy(page) {
  await page.evaluate((serie) => {
    customPlanningRows.push({ id: "f4-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro tarde F4", monthKey: "2026-12", plannedValue: 500 });
    customPlanningRows.push({ id: "f4-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro tarde F4", monthKey: "2027-01", plannedValue: 500 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    const desde = canonicalDailyEngineRuns.active.rows.flatMap((r) => (r.events || []).filter((e) => e.serie === serie && e.mes === "2026-12").map(() => r.date))[0];
    const hecho = saveOcurrenciaFecha({ serie, mes: "2026-12", kind: "income", from: desde, date: "2026-12-23", today: "2026-12-20" });
    if (!hecho?.ok) throw new Error("No se movió el cobro sintético");
    refreshAllSectionsAfterDataChange();
  }, COBRO);
}

async function sembrarAgenda(page) {
  if (await page.locator('[data-plan-tab="prevision"]').count()) await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.evaluate(() => {
    const fecha = addMonths(new Date(), 1);
    customPlanningRows.push({ id: "e2e-ojo-seguro", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro sintético ojo", monthKey: monthKey(fecha), plannedValue: 640 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    const hoy = new Date();
    const dia = (meses) => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - meses, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-15`; };
    globalThis.previsionV2AgendaRealesMapa = () => ({ get: () => [{ date: dia(1), amount: -640 }, { date: dia(2), amount: -640 }, { date: dia(3), amount: -640 }] });
  });
  const noventa = page.locator('[data-prevision-v2-agenda-dias="90"]');
  if (await noventa.count()) {
    await page.locator('[data-plan-tab="agenda"]').click();
    await noventa.click();
    const linea = page.locator(".prev-v2-agenda-item", { hasText: "Seguro sintético ojo" }).locator(".prev-v2-agenda-linea");
    await expect(linea).toBeVisible({ timeout: 15000 });
    await linea.click();
  }
}

async function abrir(page, vista, tema, ancho) {
  await instalarRegistroEscrituras(page);
  await page.clock.install({ time: HOY });
  await page.setViewportSize({ width: ancho, height: ancho < 861 ? 844 : 900 });
  await page.goto(url(vista, tema));
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof saveOcurrenciaFecha === "function" && typeof monthByKey === "function" && monthByKey("2026-12") && lastSimulation.length > 0, null, { timeout: 30000 });
  if (vista === "hoy") await sembrarHoy(page);
  if (vista === "agenda") await sembrarAgenda(page);
  if (vista === "control") {
    await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
    await expect(page.locator("#control-cuentas")).toBeVisible({ timeout: 20000 });
  }
  if (vista === "plan") await expect(page.locator("#plan")).toBeVisible({ timeout: 20000 });
  await esperarLibroEstable(page, { limite: 30000 });
}

/** Cola remota simulada (sin red) y contadores; ver la cabecera del fichero. */
async function simularCola(page) {
  await page.evaluate(`(() => {
    const c = { queueRemoteSave: 0, ensureRemoteSaveQueue: 0, request: 0, flush: 0, stageDurableRemoteSave: 0, persistRemotePayload: 0, saveLocalSnapshot: 0, saveScenarioSettings: 0 };
    window.__remoto = c;
    remoteUser = { id: "usuario-sintetico", email: "sintetico@example.invalid" };
    supabaseClient = { sintetico: true };
    const contar = (nombre) => { const original = window[nombre]; window[nombre] = function (...args) { c[nombre] += 1; return original.apply(this, args); }; };
    contar("queueRemoteSave");
    contar("saveLocalSnapshot");
    contar("saveScenarioSettings");
    window.ensureRemoteSaveQueue = () => { c.ensureRemoteSaveQueue += 1; return { request: () => { c.request += 1; return 1; }, flush: () => { c.flush += 1; } }; };
    window.stageDurableRemoteSave = async () => { c.stageDurableRemoteSave += 1; };
    window.persistRemotePayload = async () => { c.persistRemotePayload += 1; };
  })()`);
}

const contadores = (page) => page.evaluate(() => ({ ...window.__remoto }));
const CERO = { queueRemoteSave: 0, ensureRemoteSaveQueue: 0, request: 0, flush: 0, stageDurableRemoteSave: 0, persistRemotePayload: 0, saveLocalSnapshot: 0, saveScenarioSettings: 0 };

/** Textos con importe (de la página entera y de la cabecera), sin guardar valores fuera del navegador más que para comparar. */
const importes = (page, selector = "body") => page.evaluate((sel) => {
  const salida = [];
  for (const raiz of document.querySelectorAll(sel)) {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.parentElement?.closest("script, style, textarea, [data-sin-ocultar]")) continue;
      if (/\d\s?€|€\s?\d/.test(n.nodeValue)) salida.push(n.nodeValue.replace(/\s+/g, " ").trim());
    }
  }
  return salida;
}, selector);
const CABECERA = ".topbar, #topbarStatusStrip";

function noPermitidas(lista) {
  return lista.filter((e) => !PERMITIDAS.has(e.clave) && !(e.clave === "usage-days" && e.op === "set" && e.identica));
}

const casos = [];
for (const vista of ["agenda", "hoy", "control", "plan"]) for (const tema of ["defecto", "clasico"]) casos.push({ vista, tema, ancho: 390 });
casos.push({ vista: "hoy", tema: "defecto", ancho: 1440 }, { vista: "plan", tema: "defecto", ancho: 1440 });

for (const { vista, tema, ancho } of casos) {
  test(`Ojo sin guardado · ${vista} · tema ${tema} · ${ancho} px: encender→apagar→encender→apagar desde el arranque`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await abrir(page, vista, tema, ancho);
    await simularCola(page);
    const ojo = page.locator("#ocultarCifrasToggle");
    const avisoVentana = page.locator("#hoyV2 .hoy-v2-hero .hoy-v2-ventana");
    const conAviso = vista === "hoy" && tema === "defecto";
    if (conAviso) await expect(avisoVentana).toContainText("(−403 €).");

    const antes = await importes(page);
    const cabeceraAntes = await importes(page, CABECERA);
    expect(antes.length, "hay importes a la vista").toBeGreaterThan(0);
    const marca = await marcaEscrituras(page);

    for (let vuelta = 1; vuelta <= 2; vuelta += 1) {
      await ojo.click();
      await expect(page.locator("html")).toHaveClass(/cifras-ocultas/);
      await expect(ojo).toHaveAttribute("aria-pressed", "true");
      await expect(ojo, `el foco sigue en el ojo (vuelta ${vuelta}, encender)`).toBeFocused();
      expect(await importes(page), "ningún importe a la vista").toEqual([]);
      if (conAviso) await expect(avisoVentana).not.toContainText(/\d\s?€/);

      await ojo.click();
      await expect(page.locator("html")).not.toHaveClass(/cifras-ocultas/);
      await expect(ojo).toHaveAttribute("aria-pressed", "false");
      await expect(ojo, `el foco sigue en el ojo (vuelta ${vuelta}, apagar)`).toBeFocused();
      await expect.poll(() => importes(page), { message: `todas las cifras vuelven (vuelta ${vuelta})`, timeout: 15000 }).toEqual(antes);
      expect(await importes(page, CABECERA), "la cabecera recupera sus cifras").toEqual(cabeceraAntes);
      if (conAviso) await expect(avisoVentana).toContainText("(−403 €).");
    }

    await esperarLibroEstable(page, { limite: 30000 }); // lo que fuera a escribirse con retraso (80 ms del libro, 900 ms del respaldo) ya se ha escrito
    const escritas = await escriturasDesde(page, marca);
    expect(noPermitidas(escritas), `Escrituras no permitidas al alternar el ojo: ${describirEscrituras(noPermitidas(escritas))}`).toEqual([]);
    expect(escritas.some((e) => e.clave === "ocultar-cifras"), "la preferencia sí se guarda").toBe(true);
    expect(await contadores(page), "cero guardados (locales completos y remotos) con la cola simulada").toEqual(CERO);
    expect(await page.evaluate(() => localStorage.getItem("ocultar-cifras"))).toBeNull();
    expect(errores).toEqual([]);
  });
}

test("Ojo sin guardado · Hoy: el aviso pintado con las cifras ocultas recupera su importe al apagar", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await abrir(page, "hoy", "defecto", 390);
  await simularCola(page);
  const ojo = page.locator("#ocultarCifrasToggle");
  const aviso = page.locator("#hoyV2 .hoy-v2-hero .hoy-v2-ventana");
  await expect(aviso).toContainText("(−403 €).");
  const antes = await importes(page);
  await ojo.click();
  await page.evaluate(() => renderHomeDashboard()); // repintado con las cifras ocultas: el importe ni se pinta
  await expect(aviso.locator(".hoy-v2-ventana-importe")).toHaveCount(0);
  await expect(aviso).not.toContainText("€");
  const marca = await marcaEscrituras(page);
  await ojo.click();
  await expect(aviso).toContainText("(−403 €).");
  await expect(ojo).toBeFocused();
  await expect.poll(() => importes(page), { timeout: 15000 }).toEqual(antes);
  await esperarLibroEstable(page, { limite: 30000 });
  const escritas = await escriturasDesde(page, marca);
  expect(noPermitidas(escritas), describirEscrituras(noPermitidas(escritas))).toEqual([]);
  expect(await contadores(page)).toEqual(CERO);
  expect(errores).toEqual([]);
});

test("Ojo sin guardado · ruta alternativa: sin el repintado parcial, Hoy se repinta solo y tampoco se guarda nada", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await abrir(page, "hoy", "defecto", 390);
  await simularCola(page);
  const ojo = page.locator("#ocultarCifrasToggle");
  const aviso = page.locator("#hoyV2 .hoy-v2-hero .hoy-v2-ventana");
  await expect(aviso).toContainText("(−403 €).");
  const antes = await importes(page);
  const cabeceraAntes = await importes(page, CABECERA);
  await ojo.click();
  await page.evaluate(() => renderHomeDashboard());
  await expect(aviso).not.toContainText("€");
  const marca = await marcaEscrituras(page);
  // Sin scheduleActiveSectionRender (solo mientras dura el clic, que es síncrono): ocultar-cifras.js no puede repintar la pantalla activa.
  const evento = await page.evaluate(() => {
    let visto = null;
    document.addEventListener("ocultar-cifras:cambio", (e) => { visto = { ...e.detail }; }, { once: true });
    const original = window.scheduleActiveSectionRender;
    window.scheduleActiveSectionRender = undefined;
    try {
      const boton = document.getElementById("ocultarCifrasToggle");
      boton.focus();
      boton.click();
    } finally {
      window.scheduleActiveSectionRender = original;
    }
    return visto;
  });
  expect(evento).toEqual({ activo: false, repintado: false });
  await expect(page.locator("html")).not.toHaveClass(/cifras-ocultas/);
  await expect(aviso).toContainText("(−403 €).");
  await expect(ojo).toBeFocused();
  await expect.poll(() => importes(page), { timeout: 15000 }).toEqual(antes);
  expect(await importes(page, CABECERA)).toEqual(cabeceraAntes);
  await esperarLibroEstable(page, { limite: 30000 });
  const escritas = await escriturasDesde(page, marca);
  expect(noPermitidas(escritas), describirEscrituras(noPermitidas(escritas))).toEqual([]);
  expect(await contadores(page)).toEqual(CERO);
  expect(errores).toEqual([]);
});
