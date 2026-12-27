const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

// N151 (14/12/2026): presupuesto de peso de la app al abrir Hoy, con puerta. Mide sobre el `dist` ya construido, a 390 px y sin service worker:
// bytes de JS y CSS comprimidos (gzip, determinista), número de peticiones y, solo como AVISO, el tiempo hasta la primera cifra con CPU 4×.
// Falla si el peso o las peticiones suben más de un 5 % sobre la línea base de `docs/gobierno/peso.json`.
// Si el aumento es intencionado: `ACTUALIZAR_PESO=1 npx playwright test --project=e2e n151` y se justifica en el PR; si no, carga por demanda lo que
// no hace falta para abrir Hoy (ese es el debate de N153, y este número es su dato).
const FICHERO = path.join(__dirname, "..", "docs", "gobierno", "peso.json");
const TOLERANCIA = 0.05;
test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("N151: el peso de arranque de Hoy no sube más de un 5 % sobre la línea base", async ({ page, context }) => {
  const cliente = await context.newCDPSession(page);
  let jsGz = 0;
  let cssGz = 0;
  let peticiones = 0;
  const cuerpos = [];
  page.on("response", (res) => {
    peticiones += 1;
    const tipo = res.request().resourceType();
    if (tipo === "script" || tipo === "stylesheet") cuerpos.push(res.body().then((b) => ({ tipo, gz: zlib.gzipSync(b, { level: 9 }).length })).catch(() => null));
  });
  const t0 = Date.now();
  await cliente.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto("/index.html#home", { waitUntil: "load" });
  await expect(page.locator("#home [data-hoy-v2-cifra], #home .hoy-v2-cifra, #home h1, #home h2").first()).toBeVisible({ timeout: 30000 });
  const ms4x = Date.now() - t0;
  await page.waitForLoadState("networkidle");
  for (const c of await Promise.all(cuerpos)) {
    if (!c) continue;
    if (c.tipo === "script") jsGz += c.gz;
    else cssGz += c.gz;
  }
  const medido = { jsGzipBytes: jsGz, cssGzipBytes: cssGz, peticiones };
  console.log(`N151 · peso al abrir Hoy: JS ${jsGz} B gzip, CSS ${cssGz} B gzip, ${peticiones} peticiones · primera cifra a CPU 4×: ${ms4x} ms (solo aviso)`);
  test.info().annotations.push({ type: "aviso-tiempo", description: `Primera cifra a CPU 4×: ${ms4x} ms (no es puerta: el ejecutor del CI es ruidoso)` });

  if (process.env.ACTUALIZAR_PESO === "1") {
    fs.writeFileSync(FICHERO, JSON.stringify({ medido_el: new Date().toISOString().slice(0, 10), tolerancia: TOLERANCIA, ...medido }, null, 2) + "\n");
    return;
  }
  const base = JSON.parse(fs.readFileSync(FICHERO, "utf8"));
  const sube = [];
  for (const clave of ["jsGzipBytes", "cssGzipBytes", "peticiones"]) {
    const tope = Math.ceil(base[clave] * (1 + (base.tolerancia ?? TOLERANCIA)));
    if (medido[clave] > tope) sube.push(`${clave}: ${medido[clave]} > ${tope} (base ${base[clave]} +${Math.round((base.tolerancia ?? TOLERANCIA) * 100)} %)`);
  }
  expect(sube, `Abrir Hoy pesa más de lo presupuestado (docs/gobierno/peso.json): ${sube.join("; ")}. Qué hacer: carga por demanda lo que Hoy no necesita (N153) o, si el aumento es intencionado, ACTUALIZAR_PESO=1 y justifícalo en el PR.`).toEqual([]);
});

test("Deuda pide sus motores al entrar, no al abrir Hoy; si uno falla se dice y se puede reintentar", async ({ page }) => {
  test.setTimeout(120000);
  let cortado = true, pedidos = 0;
  await page.route("**/canonical-loan-payoff-plan.js*", (ruta) => { pedidos += 1; return cortado ? ruta.abort() : ruta.continue(); });
  await page.goto("/index.html#home");
  await page.waitForFunction(() => typeof lastSimulation !== "undefined" && lastSimulation.length > 0);
  expect(pedidos).toBe(0);
  await page.evaluate(() => { location.hash = "#deuda-prestamo"; });
  const reintentar = page.locator("#deuda-prestamo").getByRole("button", { name: /Reintentar/ });
  await expect(reintentar).toBeVisible({ timeout: 20000 });
  cortado = false;
  await reintentar.click();
  await expect(page.locator("#prestamoResultado")).not.toBeEmpty({ timeout: 20000 });
  await expect(page.locator("#prestamoResultado")).not.toContainText("No se ha podido cargar");
});

test("la bandeja de Ofertas no se pide al abrir Hoy y sale entera al entrar en Comparar", async ({ page }) => {
  let pedidos = 0;
  page.on("request", (r) => { if (r.url().includes("deuda-ofertas-v2.js")) pedidos += 1; });
  await page.goto("/index.html#home");
  await page.waitForFunction(() => typeof lastSimulation !== "undefined" && lastSimulation.length > 0);
  expect(pedidos).toBe(0);
  await page.evaluate(() => { location.hash = "#deuda-comparar"; });
  await page.locator('#deudaOfertasV2 [data-dov2="anadir"]').first().click({ timeout: 20000 });
  await expect(page.locator("dialog[open] [name=dov2Tipo]").first()).toBeAttached();
  expect(pedidos).toBe(1);
});

test("el asesor de renovación no se pide al abrir Hoy y está listo al abrir Análisis", async ({ page }) => {
  const pedidos = [];
  page.on("request", (r) => { if (r.url().includes("canonical-renewal-advisor.js")) pedidos.push(r.url()); });
  await page.goto("/#overview");
  await page.waitForFunction(() => typeof loadViewChunk === "function" && document.readyState === "complete");
  expect(pedidos).toHaveLength(0);
  await page.evaluate(() => { location.hash = "#analisis"; });
  await page.waitForFunction(() => typeof analisisRenewalAdvisory === "function");
  expect(await page.evaluate(() => typeof FinanceCanonicalRenewalAdvisor.renewalAdvisory)).toBe("function");
  expect(pedidos).toHaveLength(1);
});

test("el kit para la entidad no se pide al abrir Hoy, y «Contraoferta» lo abre en Comparar sin haber pasado por Contratos", async ({ page }) => {
  let pedidos = 0;
  page.on("request", (r) => { if (r.url().includes("kit-entidad-ui.js")) pedidos += 1; });
  await page.goto("/index.html#home");
  await page.waitForFunction(() => typeof lastSimulation !== "undefined" && lastSimulation.length > 0);
  expect(pedidos).toBe(0);
  await page.evaluate(() => { location.hash = "#deuda-comparar"; });
  await page.locator("#deudaOfertasV2 [data-kit-entidad]").first().click({ timeout: 20000 });
  await expect(page.locator("#kitEntidad")).toBeVisible();
  await expect(page.locator("#kitEntidadCuerpo")).not.toBeEmpty();
});

test("la vista de Contratos no se pide al abrir Hoy y sale entera al entrar directamente en Deuda › Contratos", async ({ page }) => {
  let pedidos = 0;
  page.on("request", (r) => { if (r.url().includes("deuda-contratos-v2.js")) pedidos += 1; });
  await page.goto("/index.html#home");
  await page.waitForFunction(() => typeof lastSimulation !== "undefined" && lastSimulation.length > 0);
  expect(pedidos).toBe(0);
  await page.goto("about:blank");
  await page.goto("/index.html#deuda-contratos");
  await expect(page.locator("#deudaContratosV2")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("#deudaContratosV2")).not.toBeEmpty();
  expect(pedidos).toBe(1);
});
