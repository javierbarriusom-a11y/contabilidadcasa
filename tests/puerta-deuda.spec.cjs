// El simulador de deuda con la puerta puesta: abierto solo valida la cuenta; dentro de la app espera su permiso. Servidor simulado y datos ficticios. Sin publicar.
const { test, expect } = require("@playwright/test");
const path = require("node:path");

test.use({ serviceWorkers: "block" });
const RAIZ = path.join(__dirname, "..");
const DATOS = "planDeudaV5SinEntidad C", CLAVE = "sb-zz-auth-token";
const sesion = (id) => JSON.stringify({ access_token: `de-${id}`, refresh_token: "r", token_type: "bearer", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id } });

async function preparar(page, { disco = {}, estado = 200 } = {}) {
  const { condicionarDeuda } = await import("../tools/arranque-condicionado.mjs");
  const contexto = page.context(), servidor = { estado }, errores = [], pedidos = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("request", (p) => pedidos.push(new URL(p.url()).pathname));
  const deRepositorio = ["puerta-deuda.js", "puerta-cuenta.js", "cuenta-apartada.js", "transicion-cuenta.js", "validar-cuenta.js", "inicio-cuenta.js", "cambio-cuenta.js", "cambio-cuenta.html"];
  await contexto.route((url) => deRepositorio.includes(url.pathname.slice(1)), (ruta) => ruta.fulfill({ path: path.join(RAIZ, new URL(ruta.request().url()).pathname) }));
  await contexto.route((url) => url.pathname === "/debt-roadmap.html", (ruta) => ruta.fulfill({ contentType: "text/html", body: condicionarDeuda(require("node:fs").readFileSync(path.join(RAIZ, "debt-roadmap.html"), "utf8")) }));
  await contexto.route("**/supabase-config.js", (ruta) => ruta.fulfill({ contentType: "text/javascript", body: 'window.SUPABASE_CONFIG={url:"https://zz.supabase.co",anonKey:"prueba"};' }));
  await contexto.route("https://zz.supabase.co/**", (ruta) => ruta.fulfill({ status: servidor.estado, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
    json: servidor.estado === 200 ? { id: (ruta.request().headers().authorization || "").replace("Bearer de-", "") } : { message: "prueba" } }));
  await contexto.route((url) => ["/preparar.html", "/marco.html"].includes(url.pathname), (ruta) => ruta.fulfill({ contentType: "text/html", body: ruta.request().url().includes("marco")
    ? `<!doctype html><script>window.avisos=[];addEventListener("message",(e)=>avisos.push(e.data.type))</script><iframe src="debt-roadmap.html" style="width:1000px;height:600px"></iframe>` : "<!doctype html>" }));
  await page.addInitScript((clave) => {
    window.__leido = [];
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function leer(k) { if (this === localStorage && k === clave) window.__leido.push(k); return original.call(this, k); };
  }, DATOS);
  await page.goto("/preparar.html");
  await page.evaluate((datos) => Object.entries(datos).forEach(([k, v]) => localStorage.setItem(k, v)), disco);
  return { servidor, errores, pedidos };
}
const DE_A = { "dueno-del-dispositivo": "A", [DATOS]: JSON.stringify({ cb_amount: "4321" }), [CLAVE]: sesion("A") };

test("abierto solo por su titular: funciona como siempre, con sus datos @safari", async ({ page }) => {
  const { errores } = await preparar(page, { disco: DE_A });
  await page.goto("/debt-roadmap.html");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#cb_amount")).toHaveValue("4321");
  await page.locator("#buffer").fill("777"); // los manejadores del propio HTML siguen vivos
  await expect.poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).buffer, DATOS)).toBe("777");
  await expect(page.locator("#forecastTable tbody tr").first()).toBeVisible();
  expect(errores).toEqual([]);
});

for (const [caso, disco, estado, titulo] of [
  ["sin sesión", { [CLAVE]: null }, 200, "Entra para ver tus datos"],
  ["sesión rechazada", {}, 401, "Vuelve a entrar"],
]) test(`abierto solo · ${caso}: ni lee ni enseña, y lleva a entrar @safari`, async ({ page }) => {
  const { pedidos } = await preparar(page, { disco: DE_A, estado });
  if (disco[CLAVE] === null) await page.evaluate((k) => localStorage.removeItem(k), CLAVE);
  await page.goto("/debt-roadmap.html");
  await expect(page.locator("section:visible h1")).toHaveText(titulo);
  expect(new URL(page.url()).search).toBe("?a=deuda");
  expect(await page.evaluate(() => window.__leido)).toEqual([]);
  expect(pedidos).not.toContain("/legacy-debt-roadmap-engine.js");
});

test("abierto solo con otra cuenta: lo de A se aparta, y se vuelve al simulador sin sus datos @safari", async ({ page }) => {
  await preparar(page, { disco: { ...DE_A, [CLAVE]: sesion("B") } });
  await page.goto("/debt-roadmap.html");
  await expect(page.locator("#cb_amount")).toBeVisible();
  await expect(page.locator("#cb_amount")).not.toHaveValue("4321");
  expect(new URL(page.url()).pathname).toBe("/debt-roadmap.html");
});

test("abierto solo: si en otra pestaña entra otra cuenta, se tapa y sale @safari", async ({ page, context }) => {
  await preparar(page, { disco: DE_A });
  await page.goto("/debt-roadmap.html");
  await expect(page.locator("#cb_amount")).toHaveValue("4321");
  const otra = await context.newPage();
  await otra.goto("/preparar.html");
  await otra.evaluate(([k, v]) => localStorage.setItem(k, v), [CLAVE, sesion("B")]);
  await expect(page.locator("#cb_amount")).not.toHaveValue("4321");
});

test("dentro de la app: no se pone nada hasta que la app lo permite @safari", async ({ page }) => {
  const { errores } = await preparar(page, { disco: DE_A });
  await page.goto("/marco.html");
  const marco = page.frameLocator("iframe");
  await page.waitForTimeout(600);
  await expect(marco.locator("input")).toHaveCount(0);
  expect(await page.frames()[1].evaluate(() => window.__leido)).toEqual([]);
  await page.evaluate(() => { window.FINANZAS_CASA_PERMITE = () => true; });
  await expect(marco.locator("#cb_amount")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.avisos)).toContain("finance-debt-roadmap-ready");
  expect(errores).toEqual([]);
});
