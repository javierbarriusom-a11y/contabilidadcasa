// Cambiar la contraseña con el enlace del correo, contra un servicio de cuentas simulado. Datos ficticios; nada sale de aquí.
const { test, expect } = require("@playwright/test");

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
const HASH = "#access_token=AT&refresh_token=RT&expires_in=3600&token_type=bearer&type=recovery";
const jwt = () => { const b = (x) => Buffer.from(JSON.stringify(x)).toString("base64url"); return `${b({ alg: "HS256", typ: "JWT" })}.${b({ sub: "u-1", exp: Math.floor(Date.now() / 1000) + 3600 })}.c2ln`; };
const enlace = () => HASH.replace("AT", jwt());

/** `responde.user`, `.cambio`, `.pedir`: estado y cuerpo, o "corte". */
async function servicio(page, responde = {}) {
  const pedidos = [];
  await page.route(/supabase\.co/, async (ruta) => {
    const p = ruta.request(), url = new URL(p.url()), cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    if (p.method() === "OPTIONS") return ruta.fulfill({ status: 204, headers: cors });
    const que = `${p.method()} ${url.pathname.replace("/auth/v1", "")}`; pedidos.push({ que, cuerpo: p.postDataJSON?.() ?? null, url });
    const da = que === "GET /user" ? responde.user : que === "PUT /user" ? responde.cambio : que === "POST /recover" ? responde.pedir : que === "POST /token" ? responde.entrar : undefined;
    if (da === "corte") return ruta.abort();
    const [status, body] = da || [200, que.includes("/user") ? { id: "u-1", aud: "authenticated", email: "ficticio@example.test" } : {}];
    return ruta.fulfill({ status, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
  });
  return pedidos;
}
const titulo = (page, texto) => expect(page.getByRole("heading", { level: 1 })).toHaveText(texto);

test("con el enlace bueno se cambia, y ni la sesión ni los datos del dispositivo se tocan @safari", async ({ page }) => {
  const responde = {}, pedidos = await servicio(page, responde);
  await page.goto("/nueva-contrasena.html");
  await titulo(page, "Este enlace ya no sirve");
  expect(pedidos).toEqual([]);
  await page.evaluate(() => { localStorage.setItem("sb-ficticio-auth-token", "sesión de otra persona"); localStorage.setItem("dato", "1"); });
  const antes = await page.evaluate(() => JSON.stringify(localStorage));
  await page.goto("about:blank");
  await page.goto(`/nueva-contrasena.html${enlace()}`);
  await titulo(page, "Elige una contraseña nueva");
  await expect(page.getByText("ficticio@example.test")).toBeVisible();
  expect(page.url()).toMatch(/nueva-contrasena\.html$/); // las credenciales ya no están en la dirección
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByRole("alert")).toHaveText("Escribe la contraseña nueva.");
  await page.getByLabel("Contraseña nueva").fill("corta");
  responde.cambio = [422, { code: "weak_password", message: "Password should be at least 6 characters", weak_password: { reasons: ["length"] } }];
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByRole("alert")).toHaveText("Es demasiado fácil o corta. Prueba con una más larga.");
  responde.cambio = "corte";
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByRole("alert")).toContainText("No hay conexión");
  await expect(page.getByLabel("Contraseña nueva")).toHaveValue("corta");
  responde.cambio = undefined;
  await page.getByLabel("Contraseña nueva").fill("una frase larga ficticia");
  await page.getByLabel("Mostrar la contraseña").check();
  await expect(page.getByLabel("Contraseña nueva")).toHaveAttribute("type", "text");
  await page.getByLabel("Contraseña nueva").press("Enter");
  await titulo(page, "Contraseña cambiada");
  expect(pedidos.filter((p) => p.que === "PUT /user").at(-1).cuerpo.password).toBe("una frase larga ficticia");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(antes);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("sin conexión se puede reintentar; un enlace rechazado se da por caducado @safari", async ({ page }) => {
  const responde = { user: "corte" };
  await servicio(page, responde);
  await page.goto(`/nueva-contrasena.html${enlace()}`);
  await titulo(page, "No hay conexión");
  responde.user = undefined;
  await page.getByRole("button", { name: "Reintentar" }).click();
  await titulo(page, "Elige una contraseña nueva");
  await page.goto("about:blank");
  responde.user = [403, { code: "bad_jwt", message: "invalid JWT" }];
  await page.goto(`/nueva-contrasena.html${enlace()}`);
  await titulo(page, "Este enlace ya no sirve");
});

test("si el enlace cae en la app, va a su página sin iniciar sesión en ella @safari", async ({ page }) => {
  await servicio(page);
  await page.goto(`/index.html${enlace()}`);
  await titulo(page, "Elige una contraseña nueva");
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

test("se pide desde el panel de la cuenta @safari", async ({ page }) => {
  const responde = {}, pedidos = await servicio(page, responde);
  await page.goto("/index.html#home");
  await page.waitForFunction(() => typeof supabaseClient !== "undefined" && supabaseClient);
  await page.getByRole("button", { name: /^(Más|Menú|Abrir menú)/ }).first().click();
  await page.locator("#syncPanel summary").click();
  await expect(page.locator("#syncOlvidada")).toBeVisible();
  const pulsar = () => page.locator("#syncOlvidada").click(), dice = page.locator("#syncRespuesta"), linea = page.locator("#syncStatus");
  await pulsar();
  await expect(dice).toContainText("Escribe tu email");
  await expect(dice).toBeVisible();
  await expect(page.locator("#syncEmail")).toBeFocused();
  await page.locator("#syncEmail").fill("ficticio@example.test");
  await pulsar();
  await expect(dice).toContainText("Si hay una cuenta con ese email");
  const [pedido] = pedidos.filter((p) => p.que === "POST /recover");
  expect(pedido.cuerpo.email).toBe("ficticio@example.test");
  expect(pedido.url.searchParams.get("redirect_to")).toMatch(/\/nueva-contrasena\.html$/);
  await page.evaluate(() => updateSyncUi("Cambios guardados en este equipo.", "local"));
  await expect(dice).toContainText("Si hay una cuenta con ese email"); // un guardado no la borra
  responde.pedir = [429, { code: "over_email_send_rate_limit", message: "espera" }];
  await pulsar();
  await expect(dice).toContainText("Espera un minuto");
  responde.entrar = [400, { code: "invalid_credentials", message: "Invalid login credentials" }];
  await page.locator("#syncPassword").fill("equivocada");
  await page.locator("#syncLogin").click();
  await expect(linea).toHaveText("Email o contraseña incorrectos.");
  await expect(linea).toBeVisible();
});

for (const [cual, ruta] of [["la librería", /supabase-js/], ["la configuración", /supabase-config\.js/], ["su propio guion", /nueva-contrasena\.js/]]) test(`si no carga ${cual}: dirección limpia, salida y reintento con el mismo enlace @safari`, async ({ page }) => {
  const pedidos = await servicio(page);
  let corta = true, veces = 0;
  await page.route(ruta, (r) => { veces += 1; return corta ? r.abort() : r.continue(); });
  await page.goto("/nueva-contrasena.html");
  await titulo(page, "No hay conexión");
  await page.evaluate(() => localStorage.setItem("sb-ficticio-auth-token", "sesión de otra persona"));
  await page.goto("about:blank");
  await page.goto(`/nueva-contrasena.html${enlace()}`);
  await titulo(page, "No hay conexión");
  expect(page.url()).toMatch(/nueva-contrasena\.html$/);
  expect(pedidos).toEqual([]);
  await page.getByRole("button", { name: "Reintentar" }).click(); // sigue sin llegar: vuelve a haber salida
  await expect.poll(() => veces).toBe(3);
  await titulo(page, "No hay conexión");
  corta = false;
  await page.getByRole("button", { name: "Reintentar" }).click();
  await titulo(page, "Elige una contraseña nueva");
  expect(await page.evaluate(() => [JSON.stringify(localStorage), sessionStorage.length, entregarEnlace()])).toEqual(['{"sb-ficticio-auth-token":"sesión de otra persona"}', 0, ""]);
});

test("con la librería retenida, la dirección ya está limpia antes de que llegue @safari", async ({ page }) => {
  await servicio(page);
  let soltar; const retenida = new Promise((listo) => { soltar = listo; });
  await page.route(/supabase-js/, async (r) => { await retenida; await r.continue(); });
  await page.goto(`/nueva-contrasena.html${enlace()}`, { waitUntil: "commit" });
  await titulo(page, "Comprobando el enlace…");
  expect(await page.evaluate(() => [location.hash, typeof supabase])).toEqual(["", "undefined"]);
  soltar();
  await titulo(page, "Elige una contraseña nueva");
});

test("si no llega nunca, a los veinte segundos hay salida; si llega tarde, el reintento sirve @safari", async ({ page }) => {
  await page.clock.install();
  await servicio(page);
  let soltar; const retenida = new Promise((listo) => { soltar = listo; });
  await page.route(/supabase-js/, async (r) => { await retenida; await r.continue(); });
  await page.goto(`/nueva-contrasena.html${enlace()}`, { waitUntil: "commit" });
  await titulo(page, "Comprobando el enlace…");
  await page.clock.runFor(21000);
  await titulo(page, "No hay conexión");
  soltar();
  await page.waitForFunction(() => typeof supabase !== "undefined");
  await titulo(page, "No hay conexión");
  await page.getByRole("button", { name: "Reintentar" }).click();
  await titulo(page, "Elige una contraseña nueva");
});

test("si caduca al enviar, la contraseña escrita se borra y el formulario queda cerrado @safari", async ({ page }) => {
  const responde = { cambio: [403, { code: "session_expired", message: "expired" }] };
  await servicio(page, responde);
  await page.goto(`/nueva-contrasena.html${enlace()}`);
  await page.getByLabel("Contraseña nueva").fill("una frase larga ficticia");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await titulo(page, "Este enlace ya no sirve");
  expect(await page.evaluate(() => { const c = document.getElementById("clave"); return [c.value, c.disabled, document.getElementById("guardar").disabled]; })).toEqual(["", true, true]);
});
