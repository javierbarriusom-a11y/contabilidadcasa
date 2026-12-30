"use strict";

// M0-b · Identidad del agregado en la demo pública compilada.
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const dist = path.resolve(__dirname, "../dist");
const tipos = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png" };

async function servir(req, res) {
  try {
    const archivo = path.resolve(dist, "." + new URL(req.url, "http://localhost").pathname);
    if (!archivo.startsWith(dist + path.sep) || req.method !== "GET") throw new Error("Ruta inválida");
    const contenido = await fs.readFile(archivo);
    res.writeHead(200, { "Content-Type": tipos[path.extname(archivo)] || "application/octet-stream" });
    res.end(contenido);
  } catch { res.writeHead(404); res.end(); }
}

async function probar(pagina) {
  await pagina.waitForFunction(() => typeof canonicalDailyEngineRuns !== "undefined" && canonicalDailyEngineRuns.active?.rows?.length);
  assert.equal(await pagina.evaluate(() => baseData.metadata.sourceWorkbook), "demo-publico-anonimizado");
  await pagina.locator("#deuda-contratos").waitFor({ state: "visible" });
  const contratos = await pagina.locator("#deuda-contratos").innerText();
  assert.match(contratos, /Cuota vigente del Plan reunificado.*185\s*€/);
  assert.match(contratos, /Cuota original/i);
  assert.match(contratos, /Entidad A/i);
  assert.match(contratos, /Reunificada/i);
  const enlaces = pagina.locator('#deuda-contratos [data-deuda-contrato-row] a[href="#deuda-ruta"]');
  assert.equal(await enlaces.count(), 1);
  await pagina.locator('[data-dcv2-contrato="debt-1"] a[href="#deuda-ruta"]').click();
  await pagina.locator("#deuda-ruta").waitFor({ state: "visible" });
  await pagina.locator("#deuda-ruta").getByText(/Plan reunificado/i).filter({visible: true}).first().waitFor({ state: "visible", timeout: 5000 });
  const ruta = await pagina.locator("#deuda-ruta").innerText();
  assert.doesNotMatch(ruta, /Cetelem/i);
  const casos = await pagina.evaluate(() => {
    const anteriores = debtContractOverrides;
    const huella = () => JSON.stringify([localStorage.getItem(storageKey("debtContractOverrides")),
      localStorage.getItem(storageKey("debtContractCustomEntries")), localStorage.getItem(storageKey("debtLiquidations"))]);
    const antes = huella();
    function capturar(cambios) {
      // Variantes exclusivamente en memoria, durante una única tarea síncrona.
      debtContractOverrides = { ...anteriores, ...cambios };
      const fuente = debtContractBundle();
      const filas = canonicalDebtContractRows();
      const plan = filas.find((f) => f.kind === "reunified-plan");
      const efectivas = escenarioMotorDebtOptions();
      return {
        originales: fuente.contracts.map(({ id, entity, number, reunified }) => ({ id, entity, number, reunified })),
        tieneEntidadFuente: Boolean(fuente.unifiedPlan?.entity),
        plan: plan ? { id: plan.id, entidad: plan.entity, nombre: escenarioMotorDebtLabel(plan),
          componentes: plan.componentIds, capital: plan.currentPrincipal,
          cuota: plan.scheduledPayment, cuotas: plan.remainingInstallments } : null,
        vigentes: efectivas.map((f) => f.id),
        centimos: efectivas.reduce((s, f) => s + Math.round(f.currentPrincipal * 100), 0),
        hoy: homeDebtOutlook().pendingPrincipal,
      };
    }
    try {
      const demo = capturar({});
      const varios = capturar({ "debt-2": { reunified: true } });
      const igual = capturar({ "debt-2": { initialPrincipal: 6000, currentPrincipal: 6000 } });
      const ninguno = capturar({ "debt-1": { reunified: false } });
      return { demo, varios, igual, ninguno, sinEscriturasDeDeuda: antes === huella() };
    } finally { debtContractOverrides = anteriores; }
  });
  const { demo, varios, igual, ninguno } = casos;
  assert.equal(casos.sinEscriturasDeDeuda, true);
  assert.deepEqual(demo.originales.find((f) => f.id === "debt-1"),
    { id: "debt-1", entity: "Entidad A", number: "DEMO-A", reunified: true });
  assert.equal(demo.tieneEntidadFuente, false);
  assert.ok(demo.originales.every((f) => f.entity !== "Cetelem"));
  assert.deepEqual(demo.plan, { id: "debt-reunified-cetelem", entidad: "", nombre: "Plan reunificado",
    componentes: ["debt-1"], capital: 6000, cuota: 185, cuotas: 36 });
  assert.deepEqual(varios.plan.componentes, ["debt-1", "debt-2"]);
  assert.equal(varios.plan.capital, 9500);
  assert.deepEqual(igual.plan.componentes, ["debt-1"]);
  assert.equal(ninguno.plan, null);
  for (const [caso, esperado] of [[demo, 12000], [varios, 12000], [igual, 14500], [ninguno, 12000]]) {
    const ids = caso.originales.filter((f) => !f.reunified).map((f) => f.id);
    if (caso.plan) ids.push(caso.plan.id);
    assert.deepEqual(caso.vigentes.slice().sort(), ids.sort());
    assert.equal(caso.centimos, esperado * 100);
    assert.equal(caso.hoy, esperado);
  }
  console.log(JSON.stringify({ ancho: pagina.viewportSize().width, cabecera: contratos.split("\n").find((t) => t.includes("vivos")), fuente: demo.originales.find((f) => f.id === "debt-1"), plan: demo.plan, nombreVisibleEnRuta: /Plan reunificado/i.test(ruta),
    totales: { demo: demo.hoy, varios: varios.hoy, igualSinVinculo: igual.hoy, sinPlan: ninguno.hoy } }));
}

async function ejecutar() {
  const servidor = http.createServer(servir);
  await new Promise((ok, error) => servidor.once("error", error).listen(0, "127.0.0.1", ok));
  const origen = "http://127.0.0.1:" + servidor.address().port;
  let navegador;
  try {
    navegador = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH });
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const contexto = await navegador.newContext({ serviceWorkers: "block", viewport });
      await contexto.route("**/*", (ruta) => new URL(ruta.request().url()).origin === origen ? ruta.continue() : ruta.abort());
      const pagina = await contexto.newPage();
      await pagina.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
      await pagina.goto(origen + "/index.html#deuda-contratos");
      await probar(pagina);
      await contexto.close();
    }
  } finally {
    servidor.close();
    if (navegador) await navegador.close();
  }
}
ejecutar().catch((error) => { console.error(error); process.exitCode = 1; });
