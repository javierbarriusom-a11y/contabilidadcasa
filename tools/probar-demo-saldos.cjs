"use strict";

// Tras npm run build:site. Dos pestañas desechables, solo recursos de dist.
// Las ediciones se aplican a copias de la instantánea, nunca a la app en vivo.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const dist = path.resolve(__dirname, "../dist");
const origen = "https://demo-g2c.invalid";
const demo = "demo-publico-anonimizado";

async function preparar(contexto) {
  await contexto.route("**/*", (ruta) => {
    const url = new URL(ruta.request().url());
    if (url.origin !== origen || ruta.request().method() !== "GET") return ruta.abort();
    if (url.pathname === "/editor.html") return ruta.fulfill({ contentType: "text/html", body: "<!doctype html><title>Otra pestaña</title>" });
    const fichero = path.resolve(dist, "." + url.pathname);
    if (!fichero.startsWith(dist + path.sep) || !fs.existsSync(fichero) || !fs.statSync(fichero).isFile()) return ruta.abort();
    return ruta.fulfill({ path: fichero });
  });
  const otra = await contexto.newPage(), app = await contexto.newPage();
  await otra.goto(origen + "/editor.html");
  await app.goto(origen + "/index.html#plan", { waitUntil: "domcontentloaded" });
  await app.waitForFunction(() => typeof appStatePayload === "function" && typeof canonicalDailyEngineRuns !== "undefined" &&
    canonicalDailyEngineRuns.active?.rows?.length);
  await otra.addScriptTag({ path: path.join(__dirname, "../canonical-budget-schema.js") });
  for (const p of [app, otra]) {
    for (const archivo of ["pestana-tres-versiones.js", "pestana-contratos.js", "pestana-lectura.js", "pestana-aplicar-saldos.js",
      "pestana-transaccion.js", "pestana-resolver.js", "pestana-saldos-dialogo.js"]) {
      await p.addScriptTag({ path: path.join(__dirname, "..", archivo) });
    }
  }
  await app.addStyleTag({ path: path.join(__dirname, "../pestana-saldos-dialogo.css") });
  return { app, otra };
}

async function probar(motor) {
  const browser = await motor.launch({ executablePath: motor === chromium ? process.env.PLAYWRIGHT_CHROMIUM_PATH : motor.executablePath() });
  try {
    const contexto = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
    const { app, otra } = await preparar(contexto);
    const original = await app.evaluate((libro) => {
      const estado = JSON.parse(JSON.stringify(appStatePayload({ includeCanonical: false })));
      if (estado.sourceWorkbook !== libro) throw new Error("Se requiere la demostración");
      const fotoCapital = JSON.parse(localStorage.getItem(storageKey("debt-capital-snapshot-at-close")));
      return { estado, ambito: { titular: "demo-A", libro, generacion: "gen-1", revision: "r1" }, fotoCapital };
    }, demo);
    const unidad = "balanceSettings";
    for (const pagina of [app, otra]) {
      const resultado = await pagina.evaluate(async (datos) => {
        window.original = datos;
        window.leerFoto = (estado, revision) => window.FinanceLecturaPestana.leer({
          estado, ambito: { ...datos.ambito, revision }, fotoCapital: datos.fotoCapital,
        });
        window.inicial = window.leerFoto(datos.estado, datos.ambito.revision);
        if (window.inicial.estado !== "leida") return window.inicial;
        window.saldo = (n) => ({ balanceDate: "2026-12-29", balanceMode: "manual", manualCaixaBalance: n,
          manualMediolanumBalance: 0.1, manualInitialCash: Math.round((n + 0.1) * 100) / 100, efectivoBalance: 7 });
        window.editarSaldo = (n, revision) => window.leerFoto({ ...datos.estado, balanceSettings: window.saldo(n) }, revision);
        window.copiaG2 = await window.FinanceTransaccion.abrir(window.inicial.unidades.balanceSettings, () => true);
        return window.copiaG2.leer();
      }, original);
      assert.deepEqual(resultado, { estado: "bloqueado", motivo: "ausente" });
    }
    const inicio = await app.evaluate(() => window.copiaG2.iniciar(window.inicial.unidades.balanceSettings));
    assert.equal(inicio.estado, "inicializada");
    const editar = (n) => otra.evaluate(async (importe) => {
      const base = (await window.copiaG2.leer()).version;
      const local = window.editarSaldo(importe, base.revision).unidades.balanceSettings;
      return window.copiaG2.guardar({ base, local, guardada: base });
    }, n);
    const leer = () => otra.evaluate(async () => (await window.copiaG2.leer()).version);
    const abrir = () => app.evaluate(async () => {
      const guardada = (await window.copiaG2.leer()).version;
      const actual = window.leerFoto({ ...window.original.estado, balanceSettings: guardada.dato.valor }, guardada.revision);
      const local = window.editarSaldo(20.02, window.original.ambito.revision);
      const entrada = window.FinanceLecturaPestana.preparar("balanceSettings", window.inicial, local, actual);
      if (entrada.estado !== "preparada") throw new Error(entrada.motivo);
      window.finG2 = window.FinanceDialogoSaldos.abrir({ ...entrada, almacen: window.copiaG2, permite: () => true,
        ocultas: () => false, signal: new AbortController().signal });
    });
    const dialogo = app.getByRole("dialog", { name: "Revisar saldos" });
    const elegir = () => dialogo.getByRole("button", { name: "Usar esta pestaña" }).click({ timeout: 5000 });
    assert.equal((await editar(30.03)).estado, "guardada");
    await abrir();
    await dialogo.waitFor({ timeout: 5000 });
    await app.keyboard.press("Escape");
    assert.equal((await app.evaluate(() => window.finG2)).estado, "cancelada");
    assert.equal((await leer()).dato.valor.manualCaixaBalance, 30.03);
    await abrir();
    await dialogo.waitFor({ timeout: 5000 });
    assert.equal((await editar(40.04)).estado, "guardada");
    const anterior = await leer();
    await elegir();
    await dialogo.getByRole("status").filter({ hasText: "vuelto" }).waitFor({ timeout: 5000 });
    assert.deepEqual(await leer(), anterior);
    await elegir();
    assert.equal((await app.evaluate(() => window.finG2)).estado, "guardada");
    const siguiente = await leer();
    assert.equal(siguiente.unidad, unidad);
    assert.equal(siguiente.dato.valor.manualInitialCash, 20.12);
    const historial = await otra.evaluate((r) => window.copiaG2.historial(r, r), siguiente.revision);
    assert.deepEqual(historial.registro.guardada, anterior);
    assert.deepEqual(historial.registro.siguiente, siguiente);
    const aplicada = await app.evaluate(({ anterior, siguiente }) => window.FinanceAplicarSaldos.preparar({
      ...window.original, ambito: { ...window.original.ambito, revision: anterior.revision },
      estado: { ...window.original.estado, balanceSettings: anterior.dato.valor }, anterior, siguiente,
    }), { anterior, siguiente });
    assert.equal(aplicada.estado, "preparada");
    assert.equal(aplicada.revision, siguiente.revision);
    assert.deepEqual(aplicada.copia, { ...original.estado, balanceSettings: siguiente.dato.valor });
    assert.deepEqual(await app.evaluate(() => appStatePayload({ includeCanonical: false }).balanceSettings), original.estado.balanceSettings);
    console.log(motor.name(), "OK");
  } finally { await browser.close(); }
}

(async () => { for (const motor of [chromium, webkit]) await probar(motor); })().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
