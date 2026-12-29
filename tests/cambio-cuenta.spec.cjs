// La página de cambio de cuenta, con el SDK, la puerta y el almacén reales, servidor simulado y datos ficticios. El sitio publicado todavía no la incluye: se sirve desde el repositorio.
const { test, expect } = require("@playwright/test");
const path = require("node:path");

test.use({ serviceWorkers: "block" });
const CLAVE = "sb-zz-auth-token";
const sesion = (id, mas = {}) => ({ access_token: `de-${id}`, refresh_token: `r-${id}`, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id, email: `${id}@ejemplo.test` }, ...mas });
const PIEZAS = ["cambio-cuenta.html", "cambio-cuenta.js", "puerta-cuenta.js", "cuenta-apartada.js", "transicion-cuenta.js", "validar-cuenta.js", "vendor/supabase-js-2.117.2.umd.js"];

/** `disco`: lo que hay en el dispositivo. `servidor.estado`: 200, un error o "caido" (sin respuesta, con el navegador diciendo que hay red). */
async function abrir(page, disco = {}, hash = "") {
  const servidor = { estado: 200, llamadas: [] };
  await page.context().route((url) => PIEZAS.some((una) => url.pathname === `/${una}`), (ruta) => ruta.fulfill({ path: path.join(__dirname, "..", new URL(ruta.request().url()).pathname.slice(1)) }));
  await page.context().route("**/supabase-config.js", (ruta) => ruta.fulfill({ contentType: "text/javascript", body: 'window.SUPABASE_CONFIG={url:"https://zz.supabase.co",anonKey:"prueba"};' }));
  await page.context().route((url) => ["/", "/preparar.html"].includes(url.pathname), (ruta) => ruta.fulfill({ contentType: "text/html", body: "<!doctype html><title>app</title><h1>La app</h1>" }));
  await page.context().route("https://zz.supabase.co/**", async (ruta) => {
    const req = ruta.request(), url = new URL(req.url()), que = url.pathname.split("/").pop();
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (req.method() === "OPTIONS") return ruta.fulfill({ status: 200, headers });
    servidor.llamadas.push(que + (url.searchParams.get("grant_type") ? `:${url.searchParams.get("grant_type")}` : ""));
    if (servidor.espera) await servidor.espera;
    if (servidor.estado === "caido") return ruta.abort("internetdisconnected");
    if (servidor.estado !== 200) return ruta.fulfill({ status: servidor.estado, headers, json: { message: "prueba" } });
    if (que === "user") return ruta.fulfill({ headers, json: { id: req.headers().authorization.replace("Bearer de-", "") } });
    if (que === "token") {
      const { email = "", password, refresh_token: r = "" } = req.postDataJSON();
      if (password === "mala") return ruta.fulfill({ status: 400, headers, json: { code: "invalid_credentials", message: "Invalid login credentials" } });
      return ruta.fulfill({ headers, json: sesion(email ? email.split("@")[0] : r.replace("r-", "")) });
    }
    return ruta.fulfill({ status: que === "logout" ? 204 : 200, headers, json: {} });
  });
  await page.goto("/preparar.html");
  await page.evaluate((datos) => Object.entries(datos).forEach(([k, v]) => localStorage.setItem(k, v)), disco);
  await page.goto(`/cambio-cuenta.html${hash}`);
  return servidor;
}
const de = (id, mas) => ({ [CLAVE]: JSON.stringify(sesion(id, mas)) });
const titulo = (page) => page.locator("section:visible h1");
const enLaApp = (page) => expect(page.locator("h1", { hasText: "La app" })).toBeVisible();
const guardado = (page, clave) => page.evaluate((k) => localStorage.getItem(k), clave);
const apartados = (page) => page.evaluate(() => new Promise((ok) => {
  const p = indexedDB.open("finanzas-casa-cuentas", 2);
  p.onsuccess = () => { const q = p.result.transaction("apartados").objectStore("apartados").getAll(); q.onsuccess = () => { p.result.close(); ok(q.result.map(({ titular, datos }) => [titular, datos["projects:demo"]])); }; };
}));
async function entrar(page, id, password = "buena") {
  const form = page.locator("section:visible form");
  await form.getByLabel("Email").fill(`${id}@ejemplo.test`);
  await form.getByLabel("Contraseña").fill(password);
  await form.getByLabel("Contraseña").press("Enter");
}

test("sesión cerrada: pide entrar, no enseña ni toca los datos y vuelve al enlace de partida @safari", async ({ page }) => {
  await abrir(page, { "dueno-del-dispositivo": "A", "projects:demo": "de A" }, "#registrar?importe=5");
  await expect(titulo(page)).toHaveText("Entra para ver tus datos");
  await expect(titulo(page)).toBeFocused();
  await entrar(page, "A", "mala");
  await expect(page.getByRole("alert").filter({ visible: true })).toHaveText("Email o contraseña incorrectos.");
  expect(await guardado(page, CLAVE)).toBeNull();
  await entrar(page, "A");
  await enLaApp(page);
  expect(new URL(page.url()).hash).toBe("#registrar?importe=5");
  expect(await guardado(page, "projects:demo")).toBe("de A");
});

test("entra B donde estaba A y después vuelve A: cada cual con lo suyo @safari", async ({ page }) => {
  await abrir(page, { "dueno-del-dispositivo": "A", "projects:demo": "de A", "tema-preferencia": "x" });
  await entrar(page, "B");
  await enLaApp(page);
  expect(await guardado(page, "projects:demo")).toBeNull();
  expect(await guardado(page, "tema-preferencia")).toBe("x");
  expect(await apartados(page)).toEqual([["A", "de A"]]);
  await page.evaluate((k) => { localStorage.setItem("projects:demo", "de B"); localStorage.removeItem(k); }, CLAVE);
  await page.goto("/cambio-cuenta.html");
  await entrar(page, "A");
  await enLaApp(page);
  expect(await guardado(page, "projects:demo")).toBe("de A");
  expect(await apartados(page)).toEqual([["B", "de B"]]);
});

test("sesión rechazada por el servidor: vuelve a entrar, sin perder nada @safari", async ({ page }) => {
  const disco = { ...de("A"), "dueno-del-dispositivo": "A", "projects:demo": "de A" };
  const servidor = await abrir(page, disco);
  await enLaApp(page);
  servidor.estado = 401;
  await page.goto("/cambio-cuenta.html");
  await expect(titulo(page)).toHaveText("Vuelve a entrar");
  servidor.estado = "caido"; // sin salida a internet no se salta un rechazo
  await page.reload();
  await expect(titulo(page)).toHaveText("Vuelve a entrar");
  servidor.estado = 200;
  await entrar(page, "A");
  await enLaApp(page);
  expect(await guardado(page, "projects:demo")).toBe("de A");
});

for (const caducada of [false, true]) test(`wifi sin salida a internet: la titular entra${caducada ? " con el acceso caducado" : ""}, aunque aún no conste como dueña @safari`, async ({ page }) => {
  const servidor = await abrir(page);
  servidor.estado = "caido";
  await page.evaluate((datos) => Object.entries(datos).forEach(([k, v]) => localStorage.setItem(k, v)), { ...de("A", caducada ? { expires_at: 1 } : {}), "pestana-copia": "7|A|si", "projects:demo": "de A" });
  await page.goto("/cambio-cuenta.html");
  await enLaApp(page);
  expect(await guardado(page, "dueno-del-dispositivo")).toBe("A");
  expect(await guardado(page, "projects:demo")).toBe("de A");
});

test("cuenta nueva sin red: no abre lo de la otra; con red, sí la suya @safari", async ({ page }) => {
  const servidor = await abrir(page, { "dueno-del-dispositivo": "A", "projects:demo": "de A" });
  servidor.estado = "caido";
  await page.evaluate((datos) => Object.entries(datos).forEach(([k, v]) => localStorage.setItem(k, v)), de("B"));
  await page.reload();
  await expect(titulo(page)).toHaveText("Conéctate para abrir esta cuenta por primera vez");
  expect(await guardado(page, "projects:demo")).toBe("de A");
  servidor.estado = 200;
  await page.getByRole("button", { name: "Reintentar" }).filter({ visible: true }).click();
  await enLaApp(page);
  expect(await guardado(page, "projects:demo")).toBeNull();
});

test("servidor averiado: la última cuenta vuelve a la app; un dispositivo nuevo, no @safari", async ({ page }) => {
  const servidor = await abrir(page);
  servidor.estado = 503;
  await page.evaluate((datos) => Object.entries(datos).forEach(([k, v]) => localStorage.setItem(k, v)), de("A"));
  await page.reload();
  await expect(titulo(page)).toHaveText("No se ha podido abrir esta cuenta en el dispositivo.");
  await page.evaluate(() => { localStorage.setItem("dueno-del-dispositivo", "A"); localStorage.setItem("projects:demo", "de A"); });
  await page.reload();
  await enLaApp(page);
  expect(await guardado(page, "projects:demo")).toBe("de A");
});

test("servidor averiado con los datos de otra cuenta: lo dice, Salir no borra datos y Reintentar entra @safari", async ({ page }) => {
  const servidor = await abrir(page);
  servidor.estado = 503;
  await page.evaluate((datos) => Object.entries(datos).forEach(([k, v]) => localStorage.setItem(k, v)), { ...de("A"), "dueno-del-dispositivo": "B", "projects:demo": "de B" });
  await page.reload();
  await expect(titulo(page)).toHaveText("No se ha podido abrir esta cuenta en el dispositivo.", { timeout: 40000 });
  await page.getByRole("button", { name: "Salir" }).filter({ visible: true }).click();
  await expect(titulo(page)).toHaveText("Entra para ver tus datos");
  expect(await guardado(page, "projects:demo")).toBe("de B");
  expect(await guardado(page, CLAVE)).toBeNull();
  servidor.estado = 200;
  await entrar(page, "A");
  await enLaApp(page);
});

for (const boton of ["Entrar en mi cuenta", "Continuar en un espacio nuevo"]) test(`datos sin dueño · ${boton}: se apartan sin asignar @safari`, async ({ page }) => {
  await abrir(page, { ...de("A"), "projects:demo": "de nadie" });
  await expect(titulo(page)).toHaveText("Hay datos antiguos y no sabemos de qué cuenta son");
  expect(await guardado(page, "projects:demo")).toBe("de nadie");
  await page.getByRole("button", { name: boton }).click();
  if (boton.startsWith("Entrar")) await entrar(page, "B");
  await enLaApp(page);
  expect(await guardado(page, "projects:demo")).toBeNull();
  expect(await guardado(page, "dueno-del-dispositivo")).toBe(boton.startsWith("Entrar") ? "B" : "A");
  expect(await apartados(page)).toEqual([["", "de nadie"]]);
});

test("enlace del correo: no se entra con él y sale de la dirección @safari", async ({ page }) => {
  await abrir(page, {}, "#access_token=ajeno&refresh_token=ajeno");
  await expect(titulo(page)).toHaveText("Entra para ver tus datos");
  expect(page.url()).not.toContain("ajeno");
  expect(await guardado(page, CLAVE)).toBeNull();
});

test("no envía dos veces, y «He olvidado la contraseña» no dice si la cuenta existe @safari", async ({ page }) => {
  const servidor = await abrir(page);
  let soltar; servidor.espera = new Promise((ok) => { soltar = ok; });
  await page.getByRole("button", { name: "He olvidado la contraseña" }).filter({ visible: true }).click();
  await expect(page.getByRole("alert").filter({ visible: true })).toContainText("Escribe tu email");
  await entrar(page, "A");
  await page.locator("section:visible form").getByLabel("Contraseña").press("Enter");
  await page.locator("section:visible form").getByLabel("Contraseña").press("Enter");
  soltar(); servidor.espera = null;
  await enLaApp(page);
  expect(servidor.llamadas.filter((una) => una === "token:password")).toHaveLength(1);
  await page.evaluate((k) => localStorage.removeItem(k), CLAVE);
  await page.goto("/cambio-cuenta.html");
  await page.locator("section:visible form").getByLabel("Email").fill("quien@ejemplo.test");
  await page.getByRole("button", { name: "He olvidado la contraseña" }).filter({ visible: true }).click();
  await expect(page.getByRole("alert").filter({ visible: true })).toContainText("Si hay una cuenta con ese email");
});

test("si la app la devuelve una y otra vez, se para y lo dice @safari", async ({ page }) => {
  await abrir(page, { ...de("A"), "dueno-del-dispositivo": "A" });
  for (let vez = 0; vez < 3; vez += 1) { await enLaApp(page); await page.goto("/cambio-cuenta.html"); }
  await expect(titulo(page)).toHaveText("No se ha podido abrir esta cuenta en el dispositivo.");
});

for (const tema of ["light", "dark"]) test(`a 320 px cabe todo y los botones se pueden pulsar · ${tema} @safari`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await abrir(page, { "theme-preference": tema });
  await expect(page.locator("html")).toHaveAttribute("data-theme", tema);
  for (const cual of ["cambiando", "entrar", "rechazada", "primera", "fallo", "desconocidos"]) {
    const medidas = await page.evaluate((una) => {
      document.querySelectorAll("[data-pantalla]").forEach((s) => { s.hidden = s.dataset.pantalla !== una; });
      const botones = [...document.querySelectorAll("button")].filter((b) => b.offsetParent);
      return { sobra: document.documentElement.scrollWidth - innerWidth, bajo: Math.min(44, ...botones.map((b) => b.getBoundingClientRect().height)) };
    }, cual);
    expect(medidas, cual).toEqual({ sobra: 0, bajo: 44 });
  }
});
