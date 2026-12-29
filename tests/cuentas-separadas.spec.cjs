const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { crearNube, servir, sesion, listo, vigente, CLAVE } = require("./helpers/sitio-condicionado.cjs");
const { fila, anadir, enviar } = require("./helpers/nube-compartida.cjs");

// La app ENTERA con la puerta de cuenta puesta (P0, #975): lo que `cuentas-aisladas.spec.cjs` deja como defecto abierto en la publicada, aquí tiene que salir bien.
// El sitio con la puerta no se publica: lo monta `tools/condicionar-sitio.mjs`. SDK de verdad, nube por HTTP y datos FICTICIOS.
// Sin service worker: el de `dist` es el de la app publicada y serviría su página, sin puerta, saltándose el servidor ficticio (pasó en WebKit). La última prueba pone el suyo.
test.use({ serviceWorkers: "block" });
const DE_A = { "month-letters": '{"de":"A"}', "fiscal-data": '{"de":"A"}', "charge-days": '{"de":"A"}' };
const poner = (page, stores) => page.evaluate((x) => { Object.entries(x).forEach(([k, v]) => storageSet(storageKey(k), v)); queueRemoteSave(); }, stores);
const partidas = (page) => page.evaluate(() => customPlanningRows.map((r) => r.id));
const almacenes = (page, claves) => page.evaluate((x) => x.map((k) => localStorage.getItem(storageKey(k))), claves);
const deLaNube = (nube, id) => vigente(nube, id)?.customPlanningRows.map((r) => r.id) ?? null;

async function empezar(page, context, id = "u-a") {
  const nube = crearNube();
  await servir(context, nube);
  await page.goto("/vacia.html");
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [CLAVE, sesion(id)]);
  await page.goto("/index.html#plan");
  await listo(page);
  return nube;
}
async function salir(page) {
  await page.evaluate(() => { void supabaseClient.auth.signOut({ scope: "local" }); });
  await page.waitForURL(/cambio-cuenta\.html/, { timeout: 15000 });
}
async function entrar(page, id) {
  await page.locator('input[type="email"]').filter({ visible: true }).fill(`${id}@example.com`);
  await page.locator('input[type="password"]').filter({ visible: true }).fill("ficticia-123");
  await page.locator('button[type="submit"]').filter({ visible: true }).click();
  await page.waitForURL(/\/(index\.html)?(#.*)?$/, { timeout: 15000 });
  await listo(page);
}

test("de A a B y vuelta a A: ninguna ve ni sube nada de la otra, y cada una recupera lo suyo @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  await poner(page, DE_A);
  await enviar(page);
  await expect.poll(() => deLaNube(nube, "u-a"), { timeout: 20000 }).toEqual(["propia-de-A"]);
  expect(JSON.stringify(nube.de("u-a")), "lo que se busca luego en la de B, aquí sí está").toMatch(/"de\\*":\\*"A/);

  await salir(page);
  await entrar(page, "u-b");
  expect([await partidas(page), await almacenes(page, Object.keys(DE_A))]).toEqual([[], [null, null, null]]);
  await anadir(page, fila("propia-de-B"));
  await poner(page, { "fiscal-data": '{"de":"B"}' });
  await enviar(page);
  await expect.poll(() => deLaNube(nube, "u-b"), { timeout: 20000 }).toEqual(["propia-de-B"]);
  expect(JSON.stringify(nube.de("u-b")), "la nube de B no recibe nada de A").not.toMatch(/propia-de-A|"de\\*":\\*"A/);
  expect(nube.pedidos.filter((p) => p.quien === "u-b" && /propia-de-A|\\"A\\"/.test(p.cuerpo))).toEqual([]);

  await salir(page);
  await entrar(page, "u-a");
  expect([await partidas(page), await almacenes(page, Object.keys(DE_A))]).toEqual([["propia-de-A"], Object.values(DE_A)]);
  expect(JSON.stringify(nube.de("u-a")), "la nube de A no recibe nada de B").not.toMatch(/propia-de-B|"de\\*":\\*"B/);
});

test("un cambio que A no llegó a subir la espera al volver, y no sale con la cuenta de B @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  await enviar(page);
  await expect.poll(() => deLaNube(nube, "u-a"), { timeout: 20000 }).toEqual(["propia-de-A"]);
  nube.estado = "caido";
  await anadir(page, fila("sin-subir"));
  await page.waitForTimeout(1500);
  await page.evaluate(() => { void supabaseClient.auth.signOut({ scope: "local" }); });
  await page.waitForURL(/cambio-cuenta\.html/, { timeout: 15000 });
  nube.estado = 200;
  await page.reload();
  await entrar(page, "u-b");
  expect(await partidas(page)).toEqual([]);
  await anadir(page, fila("propia-de-B"));
  await enviar(page);
  await expect.poll(() => deLaNube(nube, "u-b"), { timeout: 20000 }).toEqual(["propia-de-B"]);
  expect(JSON.stringify(nube.de("u-b"))).not.toMatch(/sin-subir/);
  await salir(page);
  await entrar(page, "u-a");
  expect((await partidas(page)).sort()).toEqual(["propia-de-A", "sin-subir"]);
  await enviar(page);
  await expect.poll(() => deLaNube(nube, "u-a")?.sort(), { timeout: 20000 }).toEqual(["propia-de-A", "sin-subir"]);
});

test("sin red se abre con la última cuenta; con la sesión cerrada, no @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  await enviar(page);
  nube.estado = "caido";
  await page.reload();
  await listo(page, { sinNube: true });
  expect(await partidas(page)).toEqual(["propia-de-A"]);
  await page.evaluate((k) => localStorage.removeItem(k), CLAVE);
  await page.waitForURL(/cambio-cuenta\.html/, { timeout: 15000 });
  await page.goto("/index.html#plan");
  await page.waitForURL(/cambio-cuenta\.html/, { timeout: 15000 });
});

test("con el servidor averiado se abre como sin red, y lo que se cambia no se pierde ni pisa la nube @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  await enviar(page);
  nube.estado = 503;
  await page.reload();
  await listo(page, { sinNube: true });
  expect(await partidas(page)).toEqual(["propia-de-A"]);
  await anadir(page, fila("durante-averia"));
  await page.waitForTimeout(1000);
  nube.estado = 200;
  await page.reload();
  await listo(page);
  // Se abrió sin saber qué revisión tenía la nube: la app pregunta, como en `main`, y mientras tanto conserva las dos.
  await expect(page.getByText("Hay dos versiones que necesitan tu decisión")).toBeVisible();
  expect((await partidas(page)).sort()).toEqual(["durante-averia", "propia-de-A"]);
  expect(deLaNube(nube, "u-a")).toEqual(["propia-de-A"]);
});

test("si el servidor rechaza la sesión, no se abre ni se lee nada @safari", async ({ page, context }) => {
  test.setTimeout(90000);
  const nube = await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  await enviar(page);
  nube.auth = 403;
  nube.pedidos.length = 0;
  await page.reload();
  await page.waitForURL(/cambio-cuenta\.html/, { timeout: 20000 });
  expect(nube.pedidos.filter((p) => p.ruta.startsWith("/rest/"))).toEqual([]);
  await expect(page.getByText("propia-de-A")).toHaveCount(0);
});

test("salir en una pestaña cierra la otra; al entrar B, la vieja no enseña ni sube nada de A @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  await enviar(page);
  const otra = await context.newPage();
  await otra.goto("/index.html#home");
  await listo(otra);
  await salir(page);
  await otra.waitForURL(/cambio-cuenta\.html/, { timeout: 15000 });
  await entrar(page, "u-b");
  await page.waitForTimeout(1500);
  expect(JSON.stringify(nube.de("u-b"))).not.toMatch(/propia-de-A/);
  expect(await partidas(page)).toEqual([]);
});

test("una subida de A que el servidor tarda en contestar no acaba en la nube de B ni en su bandeja @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  await enviar(page);
  let soltar;
  nube.espera = new Promise((ok) => { soltar = ok; });
  nube.pedidos.length = 0;
  await anadir(page, fila("tardia"));
  await page.evaluate(() => { flushQueuedRemoteSave(); void Promise.resolve(ensureRemoteSaveQueue().flush()).catch(() => {}); });
  await expect.poll(() => nube.pedidos.length).toBeGreaterThan(0);
  await salir(page);
  setTimeout(() => { nube.espera = null; soltar(); }, 1000);
  await entrar(page, "u-b");
  await page.waitForTimeout(1500);
  expect(await partidas(page)).toEqual([]);
  expect(JSON.stringify(nube.de("u-b"))).not.toMatch(/tardia|propia-de-A/);
  expect(nube.pedidos.filter((p) => p.quien === "u-b" && /tardia|propia-de-A/.test(p.cuerpo))).toEqual([]);
  await salir(page);
  await entrar(page, "u-a");
  expect((await partidas(page)).sort()).toEqual(["propia-de-A", "tardia"]);
});

test("una pestaña abierta en segundo plano no se bloquea: se abre al mirarla @safari", async ({ page, context }) => {
  test.setTimeout(90000);
  await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  const otra = await context.newPage();
  await otra.addInitScript(() => {
    let oculta = true;
    Object.defineProperty(document, "hidden", { get: () => oculta, configurable: true });
    window.mirar = () => { oculta = false; document.dispatchEvent(new Event("visibilitychange")); };
  });
  await otra.goto("/index.html#plan");
  await otra.waitForTimeout(4000);
  expect(new URL(otra.url()).pathname).toBe("/index.html");
  expect(await otra.evaluate(() => document.documentElement.hidden)).toBe(true);
  await otra.evaluate(() => window.mirar());
  await listo(otra);
  expect(await partidas(otra)).toEqual(["propia-de-A"]);
});

test("la copia completa de B no lleva nada de A, y el simulador incrustado se abre con lo de cada una @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  await empezar(page, context);
  await anadir(page, fila("propia-de-A"));
  await poner(page, DE_A);
  await enviar(page);
  const simulador = async () => {
    await page.goto("/index.html#deuda-simulador");
    await listo(page);
    await page.evaluate(() => { document.querySelector('iframe[src*="debt-roadmap"]').scrollIntoView(); });
    await expect.poll(() => page.frames().find((f) => f.url().includes("debt-roadmap"))?.evaluate(() => !document.documentElement.hidden && document.body.children.length > 1).catch(() => false), { timeout: 20000 }).toBe(true);
  };
  await simulador();
  await salir(page);
  await entrar(page, "u-b");
  await anadir(page, fila("propia-de-B"));
  const copia = await page.evaluate(() => JSON.stringify(appStatePayload()));
  expect(copia).toContain("propia-de-B");
  expect(copia).not.toMatch(/propia-de-A|\{\\?"de\\?":\\?"A/);
  await simulador();
});

// Con el service worker y los ficheros de verdad: sin cobertura, todo sale de la caché del dispositivo. Solo en Chromium: Playwright no corta la red a un service worker en WebKit.
test("con la red cortada se abre desde la caché; si además se cierra la sesión, no", async ({ browser }, info) => {
  test.setTimeout(90000);
  const { generar } = await import("../tools/condicionar-sitio.mjs");
  const sitio = generar(info.outputPath("sitio"));
  const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2" };
  const servidor = http.createServer((pide, da) => {
    const fichero = path.join(sitio, path.normalize(new URL(pide.url, "http://x").pathname.replace(/\/$/, "/index.html")));
    if (!fichero.startsWith(sitio) || !fs.existsSync(fichero)) { da.writeHead(404).end(); return; }
    da.writeHead(200, { "content-type": TIPOS[path.extname(fichero)] || "application/octet-stream" }).end(fs.readFileSync(fichero));
  });
  await new Promise((ok) => { servidor.listen(0, "127.0.0.1", ok); });
  const context = await browser.newContext({ serviceWorkers: "allow", baseURL: `http://127.0.0.1:${servidor.address().port}` });
  try {
    const page = await context.newPage();
    await page.goto("/supabase-config.js");
    const proyecto = (await page.evaluate(() => document.body.innerText)).match(/https:\/\/([^.]+)\.supabase/)[1];
    const clave = `sb-${proyecto}-auth-token`, quien = sesion("u-a"), headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    await context.route("https://*.supabase.co/**", (ruta) => {
      const req = ruta.request();
      return req.url().endsWith("/auth/v1/user") ? ruta.fulfill({ headers, json: quien.user }) : ruta.fulfill({ status: req.method() === "OPTIONS" ? 200 : 503, headers, json: { message: "prueba" } });
    });
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [clave, quien]);
    await page.goto("/index.html#plan");
    await listo(page, { sinNube: true });
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
    await context.setOffline(true);
    await page.reload();
    await listo(page, { sinNube: true });
    await page.evaluate((k) => localStorage.removeItem(k), clave);
    await page.waitForURL(/cambio-cuenta\.html/, { timeout: 15000 });
    await page.goto("/index.html#plan");
    await page.waitForURL(/cambio-cuenta\.html/, { timeout: 15000 });
  } finally {
    await context.close();
    servidor.close();
    fs.rmSync(sitio, { recursive: true, force: true });
  }
});
