// La app construida, condicionada a la puerta: sin un sí expreso no pide, no lee y no escribe nada. Con él, arranca igual que siempre. Datos ficticios. El sitio publicado todavía no lo usa.
const { test, expect } = require("@playwright/test");

test.use({ serviceWorkers: "block" });
const SI = "globalThis.FinancePuertaCuenta = { abierta: true };";
const PUERTAS = {
  ausente: null,
  "que falla": `${"throw new Error('ficticio');"} ${SI}`,
  "mal escrita": "globalThis.FinancePuertaCuenta = {",
  "antigua, sin decir nada": "globalThis.FinancePuertaCuenta = {};",
  pendiente: "globalThis.FinancePuertaCuenta = { abierta: Promise.resolve(true) };",
  "que dice que sí tarde": `addEventListener("DOMContentLoaded", () => { ${SI} });`,
  denegada: "globalThis.FinancePuertaCuenta = { abierta: false };",
};

/** Sirve la página condicionada y esa puerta. Apunta los guiones pedidos y lo que se haga con `localStorage`. */
async function servir(page, puerta) {
  const { condicionar } = await import("../tools/arranque-condicionado.mjs");
  const pedidos = [], errores = [];
  await page.route((url) => /\/(index\.html)?$/.test(url.pathname), async (ruta) => {
    const llega = await ruta.fetch();
    await ruta.fulfill({ response: llega, body: condicionar(await llega.text(), { enLinea: 6 }).html });
  });
  await page.route((url) => url.pathname === "/puerta-cuenta.js", (ruta) => (puerta === null ? ruta.fulfill({ status: 404, body: "" }) : ruta.fulfill({ contentType: "text/javascript", body: puerta })));
  page.on("request", (p) => { const ruta = new URL(p.url()).pathname; if (p.resourceType() === "script" || p.resourceType() === "fetch") pedidos.push(ruta); });
  page.on("pageerror", (e) => errores.push(e.message));
  await page.addInitScript(() => {
    window.__uso = [];
    for (const nombre of ["getItem", "setItem", "removeItem", "key", "clear"]) {
      const original = Storage.prototype[nombre];
      Storage.prototype[nombre] = function anotado(...args) { if (this === localStorage) window.__uso.push(`${nombre} ${args[0] ?? ""}`); return original.apply(this, args); };
    }
  });
  return { pedidos, errores };
}

for (const [nombre, puerta] of Object.entries(PUERTAS)) test(`puerta ${nombre}: ni un guion, ni una lectura de datos, ni una escritura @safari`, async ({ page }) => {
  const { pedidos } = await servir(page, puerta);
  await page.goto("/index.html#home");
  await page.waitForTimeout(1200);
  expect(pedidos).toEqual(["/puerta-cuenta.js"]);
  const uso = await page.evaluate(() => window.__uso);
  expect([...new Set(uso)].sort(), "solo el tema, que va en la propia página").toEqual(["getItem tabler-variante", "getItem tema-preferencia", "getItem theme-preference"]);
  expect(await page.evaluate(() => [typeof appStatePayload, typeof supabase])).toEqual(["undefined", "undefined"]);
});

test("puerta abierta: los mismos guiones, en el mismo orden y una vez, y la app arranca @safari", async ({ page }) => {
  const { errores } = await servir(page, SI);
  const fuente = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "index.html"), "utf8");
  await page.goto("/index.html#home");
  await page.waitForFunction(() => typeof canonicalDailyEngineRuns !== "undefined" && canonicalDailyEngineRuns.active?.rows?.length, null, { timeout: 45000 });
  expect(await page.evaluate(() => [...document.querySelectorAll("script[defer][src]")].map((s) => s.getAttribute("src")))).toEqual([...fuente.matchAll(/<script defer src="([^"]+)"/g)].map(([, src]) => src));
  expect(errores).toEqual([]);
  await expect(page.locator("#startupRecoveryDialog")).toHaveCount(1);
});

for (const permite of [false, true]) test(`deuda directa · puerta ${permite ? "abierta" : "denegada"} @safari`, async ({ page }) => {
  const { condicionarDeuda } = await import("../tools/arranque-condicionado.mjs");
  const { pedidos, errores } = await servir(page, permite ? SI : PUERTAS.denegada);
  await page.route("**/debt-roadmap.html", async (ruta) => {
    const respuesta = await ruta.fetch();
    await ruta.fulfill({ response: respuesta, body: condicionarDeuda(await respuesta.text()) });
  });
  await page.goto("/debt-roadmap.html");
  const uso = await page.evaluate(() => window.__uso);
  if (permite) {
    expect(pedidos).toContain("/legacy-debt-roadmap-engine.js");
    expect(uso).toContain("getItem planDeudaV5SinEntidad C");
    expect(await page.evaluate(() => typeof saveState)).toBe("function");
  } else {
    expect(pedidos).toEqual(["/puerta-cuenta.js"]);
    expect(uso).toEqual([]);
    expect(await page.evaluate(() => typeof saveState)).toBe("undefined");
    await expect(page.locator("body :is(button,input,select)")).toHaveCount(0);
  }
  expect(errores).toEqual([]);
});
