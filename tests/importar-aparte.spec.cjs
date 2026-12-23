"use strict";
// Preparar una importación sobre copias (22/12/2026, docs/IMPORTACION_APARTE.md), con la app y la importación reales. Extracto y saldos INVENTADOS.
// La app no carga importar-aparte.js: lo añade la prueba.
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");

const RAIZ = path.join(__dirname, "..");
// TODAS las variables sueltas de la app, sacadas del código: una nueva que la importación cambie y no se devuelva hace fallar estas pruebas.
const VARIABLES = [...new Set([RAIZ, path.join(RAIZ, "views")].flatMap((dir) => fs.readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(dir, f), "utf8")))
  .flatMap((codigo) => [...codigo.matchAll(/^(?:let|var) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1])))];
const CSV = "Fecha;Concepto;Importe;Saldo\n10/12/2026;SUPERMERCADO FICTICIO;-61,30;938,70\n12/12/2026;CAFETERIA FICTICIA;-3,20;935,50\n15/12/2026;RECIBO FICTICIO;-20,00;915,50\n";
const OTRO = "Fecha;Concepto;Importe;Saldo\n16/12/2026;FARMACIA FICTICIA;-15,00;900,50\n17/12/2026;ABONO FICTICIO;9,50;910,00\n";

async function abrir(browser) {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(2026, 11, 20, 9)); // misma hora siempre: las huellas y los identificadores también tienen que coincidir
  await page.addInitScript(() => { let n = 0; Math.random = () => 0.5; crypto.randomUUID = () => `00000000-0000-4000-8000-${String((n += 1)).padStart(12, "0")}`; });
  await page.goto("/index.html#registrar");
  await page.waitForFunction(() => typeof datosImportarApply === "function" && canonicalDailyEngineRuns.active?.rows?.length);
  await page.addScriptTag({ path: path.join(RAIZ, "importar-aparte.js") });
  await page.locator('[data-registrar-tab="import"]').click();
  await page.evaluate((variables) => {
    const ver = globalThis.eval;
    const existe = (v) => { try { ver(v); return true; } catch { return false; } };
    const texto = (x) => { try { return typeof x === "function" ? "función" : JSON.stringify(x, (_, v) => (v instanceof Map || v instanceof Set ? [...v] : v)) ?? "undefined"; } catch { return "no comparable"; } };
    const disco = () => Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => k !== "finance-e18-local-health").sort()); // el registro técnico anota cada petición a la nube
    globalThis.P = {
      disco,
      foto: () => ({
        variables: Object.fromEntries(variables.filter(existe).map((v) => [v, texto(ver(v))])), disco: disco(), pantalla: document.body.innerHTML,
        campos: [...document.querySelectorAll("input,select,textarea")].map((c) => `${c.id}=${c.type === "checkbox" ? c.checked : c.value}`),
      }),
      dif: (a, b) => [...Object.keys({ ...a.variables, ...b.variables }).filter((v) => a.variables[v] !== b.variables[v]), ...Object.keys({ ...a.disco, ...b.disco }).filter((k) => a.disco[k] !== b.disco[k]).map((k) => `disco ${k}`),
        ...(a.pantalla === b.pantalla ? [] : ["pantalla"]), ...a.campos.filter((c, i) => c !== b.campos[i])],
      almacen: (falla = Infinity) => { const m = new Map(Object.entries({ ...localStorage })); let n = 0; const cambios = {}; return { cambios, escrituras: () => n, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { n += 1; if (n === falla) throw new DOMException("lleno", "QuotaExceededError"); m.set(k, String(v)); if (localStorage.getItem(k) !== String(v)) cambios[k] = String(v); else delete cambios[k]; } }; },
      preparar: (storage) => FinanceImportarAparte.preparar(() => datosImportarApply(datosImportarSession, { motivo: "Prueba ficticia" }), { storage }),
      aplicar: (preparado, storage) => { Object.entries(storage.cambios).forEach(([k, v]) => localStorage.setItem(k, v)); const r = preparado.aplicar(); datosImportarSession = null; return r; },
      deVerdad: () => { const r = datosImportarApply(datosImportarSession, { motivo: "Prueba ficticia" }); datosImportarSession = null; return r; },
    };
  }, VARIABLES);
  return page;
}
async function leer(page, csv = CSV, cuenta = 1) {
  await page.setInputFiles("#registrarImportFileInput", { name: "extracto-ficticio.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await page.locator("[data-imp-v2-importar]").waitFor();
  await page.selectOption("#importarV2Cuenta", { index: cuenta });
}
/** Deja correr lo que la app aplaza (recalcular el libro, guardar): se comparan estados asentados, no a medio hacer. */
const asentar = (page) => page.waitForTimeout(1500);
const partida = (page) => page.evaluate(() => { datosImportarSession.rows[0].decision = { tipo: "otra-partida", rowKey: seriesKeyForRow(availableSeriesRows("expense")[0]) }; datosImportarSession.rows[1].decision = { tipo: "ignorar" }; });
const libroLeido = (page) => page.evaluate(() => { refreshMovementRollups(); saveWorkbookOverride(); });

const CASOS = {
  "con saldo, regla e ignorado": async (page) => { await leer(page); await partida(page); },
  "sobre un libro ya leído": async (page) => { await libroLeido(page); await leer(page); await partida(page); },
  "segunda importación, con filas que ya estaban": async (page) => { await leer(page); await partida(page); await page.evaluate(() => { P.deVerdad(); renderDatosImportar(); }); await leer(page, CSV + OTRO.split("\n").slice(1).join("\n")); },
  "un cargo anotado antes a mano, que se sustituye": async (page) => {
    await page.evaluate(() => { baseData.transactions.push({ date: "2026-12-10", valueDate: "2026-12-10", month: "2026-12", movement: "Compra ficticia", details: "", amount: -61.3, category: "Otros", source: "captura-hoja" }); });
    await leer(page);
    await page.evaluate(() => { const fila = datosImportarSession.rows[0]; fila.capturePair = { kind: "movimiento", identity: transactionIdentity(baseData.transactions.at(-1)) }; fila.duplicateDecision = "misma"; });
  },
};

for (const [nombre, montar] of Object.entries(CASOS)) {
  test(`preparar no se nota y aplicar da lo mismo que importar: ${nombre}`, async ({ browser }) => {
    const [aparte, real] = await Promise.all([abrir(browser), abrir(browser)]);
    await Promise.all([aparte, real].map(async (p) => { await montar(p); await asentar(p); }));
    const r = await aparte.evaluate(() => {
      const antes = P.foto();
      const datos = [baseData, movementMappings, importBatches, state];
      const llamadas = [];
      const [poner, temporizador, pedir] = [Storage.prototype.setItem, window.setTimeout, window.fetch];
      Storage.prototype.setItem = function (k, v) { llamadas.push(`escribe ${k}`); return poner.call(this, k, v); };
      window.setTimeout = (...x) => { llamadas.push("temporizador"); return temporizador(...x); };
      window.fetch = (...x) => { llamadas.push("red"); return pedir(...x); };
      const storage = P.almacen();
      const inicio = performance.now();
      globalThis.preparado = P.preparar(storage);
      const ms = performance.now() - inicio;
      Storage.prototype.setItem = poner; window.setTimeout = temporizador; window.fetch = pedir;
      globalThis.guardado = storage;
      return { dif: P.dif(antes, P.foto()), mismos: [baseData, movementMappings, importBatches, state].every((x, i) => x === datos[i]), llamadas, claves: Object.keys(storage.cambios).length, ms, vigente: preparado.vigente() };
    });
    expect([r.dif, r.llamadas, r.mismos, r.vigente]).toEqual([[], [], true, true]);
    expect(r.claves).toBeGreaterThan(4);
    const terminar = async (page, hacer) => {
      const devuelto = await page.evaluate((h) => (h === "aplicar" ? P.aplicar(preparado, guardado) : P.deVerdad()), hacer);
      await asentar(page);
      return { devuelto, ...await page.evaluate(() => P.foto()) };
    };
    const [a, b] = await Promise.all([terminar(aparte, "aplicar"), terminar(real, "real")]);
    expect(a.devuelto).toEqual(b.devuelto);
    expect(Object.keys(b.variables).filter((v) => a.variables[v] !== b.variables[v] && !/Timer$/.test(v))).toEqual([]);
    expect(a.disco).toEqual(b.disco);
    expect(a.campos).toEqual(b.campos);
    expect(a.pantalla === b.pantalla).toBe(true);
    test.info().annotations.push({ type: "ms", description: String(Math.round(r.ms)) });
    await Promise.all([aparte.context().close(), real.context().close()]);
  });
}

test("si falla cualquier escritura no queda rastro, y el reintento entra una vez", async ({ browser }) => {
  const [page, limpia] = await Promise.all([abrir(browser), abrir(browser)]);
  await Promise.all([page, limpia].map(async (p) => { await leer(p); await partida(p); }));
  const r = await page.evaluate(() => {
    const antes = P.foto();
    const entero = P.almacen();
    P.preparar(entero);
    const malos = [];
    for (let k = 1; k <= entero.escrituras(); k += 1) {
      let error = "";
      try { P.preparar(P.almacen(k)); } catch (e) { error = e.name; }
      const dif = P.dif(antes, P.foto());
      if (error !== "QuotaExceededError" || dif.length || FinanceImportarAparte.activa) malos.push([k, error, dif]);
    }
    const storage = P.almacen();
    P.aplicar(P.preparar(storage), storage);
    return { malos, fallos: entero.escrituras(), entradas: baseData.transactions.filter((t) => /FICTICI/.test(t.movement)).length, lotes: importBatches.length, disco: P.disco() };
  });
  expect(r.malos).toEqual([]);
  expect(r.fallos).toBeGreaterThan(20);
  expect([r.entradas, r.lotes]).toEqual([3, 1]);
  // Los intentos fallidos no dejan nada en cachés ni módulos: el resultado es el de una app que importó a la primera.
  expect(r.disco).toEqual(await limpia.evaluate(() => { P.deVerdad(); return P.disco(); }));
  await Promise.all([page.context().close(), limpia.context().close()]);
});

test("preparar uno, descartarlo e importar otro da lo mismo que importar solo el segundo", async ({ browser }) => {
  const [page, limpia] = await Promise.all([abrir(browser), abrir(browser)]);
  // Las dos leen el primer extracto y lo descartan; solo una llegó a prepararlo.
  await Promise.all([page, limpia].map(async (p) => { await leer(p); await partida(p); await asentar(p); }));
  await page.evaluate(() => { P.preparar(P.almacen()); });
  const fin = async (p) => {
    await p.evaluate(() => { datosImportarSession = null; datosImportarClearDraft(); renderDatosImportar(); });
    await leer(p, OTRO); await asentar(p);
    await p.evaluate(() => { P.deVerdad(); });
    await asentar(p);
    return p.evaluate(() => { const f = P.foto(); return [f.variables, f.disco]; });
  };
  const [a, b] = await Promise.all([fin(page), fin(limpia)]);
  expect(Object.keys(b[0]).filter((v) => a[0][v] !== b[0][v] && !/Timer$/.test(v))).toEqual([]);
  expect(a[1]).toEqual(b[1]);
  await Promise.all([page.context().close(), limpia.context().close()]);
});

test("lo aplicado sobrevive a la recarga y se deshace con la función de la app", async ({ browser }) => {
  const page = await abrir(browser);
  await leer(page); await partida(page);
  await page.evaluate(() => { const s = P.almacen(); P.aplicar(P.preparar(s), s); });
  await page.reload();
  await page.waitForFunction(() => typeof datosImportarApply === "function" && canonicalDailyEngineRuns.active?.rows?.length);
  const ver = () => page.evaluate(() => [baseData.transactions.filter((t) => /FICTICI/.test(t.movement)).length, Object.keys(movementMappings).length, importBatches.map((x) => x.status)]);
  expect(await ver()).toEqual([3, 1, ["applied"]]);
  await page.evaluate(async () => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba" }); await undoLastImportBatch(); });
  expect(await ver()).toEqual([0, 0, ["undone"]]);
  await page.context().close();
});

test("si los datos cambian entre preparar y aplicar no se pisan; tampoco se aplica dos veces, ni se anida, ni se admiten esperas", async ({ browser }) => {
  const page = await abrir(browser);
  await leer(page);
  const r = await page.evaluate(() => {
    const error = (f) => { try { f(); return ""; } catch (e) { return e.message; } };
    const uno = P.preparar(P.almacen());
    movementMappings["regla ajena"] = { kind: "expense", rowKey: "x" }; // por dentro, sin cambiar la referencia
    const cambiado = [uno.vigente(), error(() => uno.aplicar()), Boolean(movementMappings["regla ajena"])];
    delete movementMappings["regla ajena"];
    const s = P.almacen();
    const dos = P.preparar(s);
    P.aplicar(dos, s);
    const antes = P.foto();
    return {
      cambiado, repetido: error(() => dos.aplicar()),
      anidado: error(() => FinanceImportarAparte.preparar(() => FinanceImportarAparte.preparar(() => 1, { storage: P.almacen() }), { storage: P.almacen() })),
      espera: error(() => FinanceImportarAparte.preparar(async () => { movementMappings.y = 1; }, { storage: P.almacen() })),
      sinAlmacen: error(() => FinanceImportarAparte.preparar(() => 1, {})), dif: P.dif(antes, P.foto()), activa: FinanceImportarAparte.activa,
    };
  });
  expect(r.cambiado).toEqual([false, "Los datos han cambiado desde que se preparó la importación.", true]);
  expect(r.repetido).toContain("han cambiado");
  expect(r.anidado).toContain("Ya hay");
  expect(r.espera).toContain("esperas");
  expect(r.sinAlmacen).toContain("almacén");
  expect([r.dif, r.activa]).toEqual([[], null]);
  await page.context().close();
});

test("con la sesión iniciada, nada se pide a la nube hasta aplicar", async ({ browser }) => {
  const page = await abrir(browser);
  await leer(page);
  const r = await page.evaluate(() => {
    const pedidos = [];
    remoteUser = { id: "ficticio" }; supabaseClient = {};
    ensureRemoteSaveQueue = () => ({ request: () => { pedidos.push("cola"); return 1; } });
    stageDurableRemoteSave = async () => { pedidos.push("bandeja de salida"); };
    flushQueuedRemoteSave = () => {};
    const s = P.almacen();
    const p = P.preparar(s);
    const preparando = pedidos.length;
    P.aplicar(p, s);
    return { preparando, aplicado: pedidos.length };
  });
  expect(r.preparando).toBe(0);
  expect(r.aplicado).toBeGreaterThan(0);
  await page.context().close();
});

test("la app no lo carga todavía", () => {
  for (const f of ["index.html", "service-worker.js"]) expect(fs.readFileSync(path.join(RAIZ, f), "utf8").includes("importar-aparte.js")).toBe(false);
});
