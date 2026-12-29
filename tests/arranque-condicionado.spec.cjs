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

// Documento aislado, sin sesión real ni scripts de negocio. El segundo documento
// comparte el origen y provoca eventos storage reales en el primero.
async function prepararVigilancia(page) {
  await page.context().route("**/prueba-cuenta.html", (ruta) => ruta.fulfill({
    contentType: "text/html", body: '<!doctype html><body><main hidden>Contenido de prueba</main></body>',
  }));
  await page.goto("/prueba-cuenta.html");
  await page.addScriptTag({ path: require("node:path").join(__dirname, "..", "puerta-cuenta.js") });
  await page.evaluate(async () => {
    localStorage.setItem("dueno-del-dispositivo", "A");
    localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "A" } }));
    const panel = document.querySelector("main");
    window.control = window.FinancePuertaCuenta.vigilar({
      ventana: window, proyecto: "zz", titular: "A",
      validar: () => ({ estadoSesion: "validada", usuarioValidado: "A" }),
      tapar() { panel.hidden = true; },
      mostrar(turno) { window.turno = turno; panel.hidden = false; },
    });
    await window.control.comprobar();
  });
  await expect(page.locator("main")).toBeVisible();
}

test("pestañas · cambiar de cuenta en otra retira la vista anterior @safari", async ({ page, context }) => {
  await prepararVigilancia(page);
  const otra = await context.newPage();
  await otra.goto("/prueba-cuenta.html");
  await otra.evaluate(() => localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "B" } })));
  await expect(page.locator("main")).toBeHidden();
  await otra.evaluate(() => localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "A" } })));
  await page.bringToFront();
  expect(await page.evaluate(() => window.control.comprobar())).toBe(false);
  await expect(page.locator("main")).toBeHidden();
});

test("pestañas · retorno simulado de caché exige una nueva validación @safari", async ({ page }) => {
  await prepararVigilancia(page);
  const antes = await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    return window.turno;
  });
  await expect(page.locator("main")).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expect(page.locator("main")).toBeVisible();
  expect(await page.evaluate((t) => window.control.permite(t), antes)).toBe(false);
});

test("justificantes · mismo id en dos cuentas y dos libros, sin tocar el original sin titular @safari", async ({ page }) => {
  await prepararVigilancia(page);
  await page.addScriptTag({ path: require("node:path").join(__dirname, "..", "p2-private-store.js") });
  const lecturas = await page.evaluate(async () => {
    const almacen = window.P2PrivateStore;
    const id = "mismo-id";
    const salida = [];
    // Marca sin titular bajo la clave anterior. El archivo nuevo sí entra como File.
    await almacen.put(id, new TextEncoder().encode("antiguo"));
    async function abrir(titular, libro) {
      window.control.retirar();
      localStorage.setItem("dueno-del-dispositivo", titular);
      localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: titular } }));
      window.control = window.FinancePuertaCuenta.vigilar({
        ventana: window, proyecto: "zz", titular,
        validar: () => ({ estadoSesion: "validada", usuarioValidado: titular }),
        tapar() {}, mostrar(turno) { window.turno = turno; },
      });
      await window.control.comprobar();
      return window.control.justificantes(window.turno, () => libro, almacen);
    }
    const casos = [["A", "uno"], ["A", "dos"], ["B", "uno"]];
    for (const [cuenta, libro] of casos) {
      const acceso = await abrir(cuenta, libro);
      salida.push(await acceso.leer(id));
      await acceso.guardar(id, new File([cuenta + libro], "ticket.txt", { type: "text/plain", lastModified: 1234 }));
    }
    for (const [cuenta, libro] of casos) {
      const acceso = await abrir(cuenta, libro);
      const archivo = await acceso.leer(id);
      salida.push([await archivo.text(), archivo.name, archivo.type, archivo.lastModified]);
      await acceso.quitar(id);
      salida.push(await acceso.leer(id));
    }
    salida.push(new TextDecoder().decode(await almacen.get(id)));
    return salida;
  });
  const ticket = (contenido) => [contenido, "ticket.txt", "text/plain", 1234];
  expect(lecturas).toEqual([null, null, null, ticket("Auno"), null, ticket("Ados"), null, ticket("Buno"), null, "antiguo"]);
});

test("justificantes · conserva los bytes binarios y no reescribe el Blob antiguo de Chromium @safari", async ({ page, browserName }) => {
  await prepararVigilancia(page);
  await page.addScriptTag({ path: require("node:path").join(__dirname, "..", "p2-private-store.js") });
  const resultado = await page.evaluate(async (antiguo) => {
    const almacen = window.P2PrivateStore;
    const acceso = window.control.justificantes(window.turno, () => "libro", almacen);
    if (antiguo) await almacen.put("foto", new Blob(["original"]));
    const sinTitular = await acceso.leer("foto");
    await acceso.guardar("foto", new Blob([new Uint8Array([0, 255, 128, 1])], { type: "application/octet-stream" }));
    const copia = await acceso.leer("foto");
    await acceso.quitar("foto");
    return [sinTitular, copia.type, [...new Uint8Array(await copia.arrayBuffer())], antiguo ? await (await almacen.get("foto")).text() : null];
  }, browserName === "chromium");
  expect(resultado).toEqual([null, "application/octet-stream", [0, 255, 128, 1], browserName === "chromium" ? "original" : null]);
});

test("alternar A → B → A → B conserva cada libro y revoca el turno inicial @safari", async ({ page, context }) => {
  await prepararVigilancia(page);
  await page.evaluate(() => { window.turnoInicial = window.turno; localStorage.setItem("projects:demo", "solo A"); });
  const otra = await context.newPage();
  await otra.goto("/prueba-cuenta.html");
  for (const [cuenta, esperado] of [["B", null], ["A", "solo A"], ["B", "solo B"]]) {
    await otra.reload();
    for (const archivo of ["puerta-cuenta.js", "cuenta-apartada.js"]) {
      await otra.addScriptTag({ path: require("node:path").join(__dirname, "..", archivo) });
    }
    const resultado = await otra.evaluate(async (a) => {
      const puerta = window.FinancePuertaCuenta;
      const cuentas = window.FinanceCuentaApartada;
      const storage = localStorage;
      const proyecto = "zz";
      storage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: a } }));
      const comprobar = (estadoSesion) => puerta.decidir({ storage, proyecto, estadoSesion, usuarioValidado: a }).pasa;
      const antes = comprobar("validada");
      const cambio = await navigator.locks.request("finanzas-casa-dispositivo", () => cuentas.crear({
        storage, almacen: cuentas.almacenIndexedDb(), sesion: () => puerta.usuarioGuardado(storage, proyecto),
      }).cambiar({ a }));
      const despues = comprobar("validada");
      const libro = despues && storage.getItem("projects:demo");
      if (libro === null && a === "B") storage.setItem("projects:demo", "solo B");
      return { antes, cambio, despues, libro, offline: comprobar("sin-red"), rechazada: comprobar("rechazada") };
    }, cuenta);
    expect(resultado).toEqual({
      antes: false, cambio: { dueno: cuenta, otraSesion: false }, despues: true, libro: esperado, offline: true, rechazada: false,
    });
    if (cuenta === "B") await expect(page.locator("main")).toBeHidden();
    expect(await page.evaluate(() => window.control.permite(window.turnoInicial))).toBe(false);
  }
});

test("justificantes · cambio de cuenta durante una lectura y un guardado pendientes @safari", async ({ page, context }) => {
  await prepararVigilancia(page);
  await page.addScriptTag({ path: require("node:path").join(__dirname, "..", "p2-private-store.js") });
  await page.evaluate(async () => {
    const almacen = window.P2PrivateStore;
    const espera = new Promise((resolver) => { window.continuar = resolver; });
    let iniciar;
    const lecturaIniciada = new Promise((resolver) => { iniciar = resolver; });
    const acceso = window.control.justificantes(window.turno, () => "demo", {
      async get(clave) {
        const registro = await almacen.get(clave);
        if (!registro) throw new Error("Falta el justificante inicial");
        iniciar();
        await espera;
        return registro;
      },
      put: (...args) => almacen.put(...args),
    });
    const inicial = new File(["original"], "prueba.txt");
    const tardio = new File(["nuevo"], "prueba.txt");
    tardio.arrayBuffer = async () => { await espera; return new TextEncoder().encode("nuevo").buffer; };
    await acceso.guardar("id", inicial);
    window.operaciones = Promise.allSettled([acceso.leer("id"), acceso.guardar("id", tardio)]);
    await lecturaIniciada;
  });
  const otra = await context.newPage();
  await otra.goto("/prueba-cuenta.html");
  await otra.evaluate(() => localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "B" } })));
  await expect(page.locator("main")).toBeHidden();
  const resultado = await page.evaluate(async () => {
    window.continuar();
    const estados = (await window.operaciones).map((r) => r.reason?.message);
    const original = await window.P2PrivateStore.get(["justificante-v1", "A", "demo", "id"]);
    const ajeno = await window.P2PrivateStore.get(["justificante-v1", "B", "demo", "id"]);
    return { estados, texto: new TextDecoder().decode(original.bytes), ajeno };
  });
  expect(resultado).toEqual({
    estados: Array(2).fill("Acceso al justificante bloqueado."), texto: "original", ajeno: null,
  });
});

test("transición · si cambia la sesión durante la validación, no mueve el libro y permite reintentar @safari", async ({ page, context }) => {
  await prepararVigilancia(page);
  const otra = await context.newPage();
  await otra.goto("/prueba-cuenta.html");
  for (const archivo of ["puerta-cuenta.js", "cuenta-apartada.js", "transicion-cuenta.js"]) {
    await otra.addScriptTag({ path: require("node:path").join(__dirname, "..", archivo) });
  }
  await page.evaluate(async () => {
    localStorage.setItem("projects:demo", "solo A");
    await new Promise((ocupado) => {
      window.bloqueo = navigator.locks.request("finanzas-casa-dispositivo", () => new Promise((soltar) => {
        window.soltar = soltar;
        ocupado();
      }));
    });
  });
  await otra.evaluate(() => {
    localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "B" } }));
    window.entrar = (a) => window.FinanceTransicionCuenta.transitar({
      ventana: window, proyecto: "zz", a, validar: async () => ({ estadoSesion: "validada", usuarioValidado: a }),
    });
    window.resultado = window.entrar("B");
  });
  expect(await otra.evaluate(() => window.resultado)).toEqual({ pasa: false, motivo: "ocupado" });
  await page.evaluate(async () => { window.soltar(); await window.bloqueo; });
  await otra.evaluate(async () => {
    let empezar;
    const validando = new Promise((resolver) => { empezar = resolver; });
    window.resultado = window.FinanceTransicionCuenta.transitar({
      ventana: window, proyecto: "zz", a: "B",
      validar: () => new Promise((resolver) => { window.responder = resolver; empezar(); }),
    });
    await Promise.race([validando, window.resultado.then(() => { throw new Error("No se inició la validación"); })]);
  });
  await page.evaluate(() => localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "C" } })));
  await otra.evaluate(() => window.responder({ estadoSesion: "validada", usuarioValidado: "B" }));
  expect(await otra.evaluate(async () => (await window.resultado).pasa)).toBe(false);
  const foto = () => otra.evaluate(() => ["dueno-del-dispositivo", "projects:demo", "cambio-de-cuenta"].map((k) => localStorage.getItem(k)));
  expect(await foto()).toEqual(["A", "solo A", null]);
  expect(await otra.evaluate(async () => (await window.entrar("C")).pasa)).toBe(true);
  expect(await foto()).toEqual(["C", null, null]);
  await otra.evaluate(() => localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "A" } })));
  expect(await otra.evaluate(async () => (await window.entrar("A")).pasa)).toBe(true);
  expect(await foto()).toEqual(["A", "solo A", null]);
});

test("sesión · el SDK consulta la cuenta sin renovar ni confiar en fallos del servidor @safari", async ({ page, context }) => {
  await prepararVigilancia(page);
  let estado = 200, usuario = "A";
  const consultas = [];
  await context.route("https://zz.supabase.co/**", async (ruta) => {
    const peticion = ruta.request();
    consultas.push([peticion.method(), new URL(peticion.url()).pathname, peticion.headers().authorization]);
    await ruta.fulfill({ status: estado, headers: { "access-control-allow-origin": "*" },
      json: estado === 200 ? { id: usuario } : { message: "Prueba" } });
  });
  for (const archivo of ["vendor/supabase-js-2.117.2.umd.js", "validar-cuenta.js", "cuenta-apartada.js", "transicion-cuenta.js"]) {
    await page.addScriptTag({ path: require("node:path").join(__dirname, "..", archivo) });
  }
  await page.evaluate(() => {
    window.SUPABASE_CONFIG = { url: "https://zz.supabase.co", anonKey: "prueba" };
    window.validar = window.FinanceValidarCuenta.crear("zz");
    window.ficticia = JSON.stringify({ user: { id: "A" }, access_token: "ficticio", refresh_token: "sin-uso" });
    localStorage.setItem("sb-zz-auth-token", window.ficticia);
  });
  const validar = () => page.evaluate(() => window.validar());
  expect(await validar()).toEqual({ estadoSesion: "validada", usuarioValidado: "A" });
  usuario = "B";
  expect(await validar()).toEqual({ estadoSesion: "rechazada" });
  for (estado of [401, 403, 429, 503]) {
    expect(await validar()).toEqual({ estadoSesion: estado < 429 ? "rechazada" : "no-disponible" });
  }
  await context.setOffline(true);
  expect(await validar()).toEqual({ estadoSesion: "sin-red" });
  const entrar = () => page.evaluate(async () => (await window.FinanceTransicionCuenta.transitar({
    ventana: window, proyecto: "zz", a: "A", validar: window.validar,
  })).pasa);
  await context.setOffline(false);
  usuario = "A";
  estado = 200;
  expect(await entrar()).toBe(true);
  await context.setOffline(true);
  expect(await entrar()).toBe(true);
  await context.setOffline(false);
  estado = 401;
  expect(await entrar()).toBe(false);
  await context.setOffline(true);
  expect(await entrar()).toBe(false);
  await context.setOffline(false);
  estado = 200;
  expect(await entrar()).toBe(true);
  expect(consultas).toEqual(Array(9).fill(["GET", "/auth/v1/user", "Bearer ficticio"]));
  expect(await page.evaluate(() => localStorage.getItem("sb-zz-auth-token") === window.ficticia)).toBe(true);
});

test("veto previo · solo el rechazo retira la otra vista aunque ya no se pueda borrar @safari", async ({ page, context }) => {
  await prepararVigilancia(page);
  const otra = await context.newPage();
  await otra.goto("/prueba-cuenta.html");
  for (const archivo of ["puerta-cuenta.js", "cuenta-apartada.js", "transicion-cuenta.js"]) {
    await otra.addScriptTag({ path: require("node:path").join(__dirname, "..", archivo) });
  }
  await page.evaluate(() => { window.inicial = window.turno; });
  for (const rechazar of [false, true]) {
    await otra.evaluate(async () => {
      let inicio;
      const esperando = new Promise((resolver) => { inicio = resolver; });
      window.fin = window.FinanceTransicionCuenta.transitar({
        ventana: window, proyecto: "zz", a: "A",
        validar: () => new Promise((resolver) => { window.responder = resolver; inicio(); }),
      });
      await Promise.race([esperando, window.fin.then(() => { throw new Error("No se consultó la identidad"); })]);
    });
    await expect.poll(() => page.evaluate(() => localStorage.getItem(window.FinancePuertaCuenta.CONTINUIDAD))).toBe("?");
    const pasa = await otra.evaluate(async (rechazo) => {
      if (rechazo) {
        Storage.prototype.setItem = Storage.prototype.removeItem = () => { throw new DOMException("Sin permiso", "SecurityError"); };
      }
      window.responder(rechazo ? { estadoSesion: "rechazada" } : { estadoSesion: "validada", usuarioValidado: "A" });
      return (await window.fin).pasa;
    }, rechazar);
    expect(pasa).toBe(!rechazar);
    if (!rechazar) {
      await expect.poll(() => page.evaluate(() => localStorage.getItem(window.FinancePuertaCuenta.CONTINUIDAD))).toBe("1");
      expect(await page.evaluate(() => window.control.permite(window.inicial))).toBe(true);
    }
  }
  await expect(page.locator("main")).toBeHidden();
  await otra.reload();
  await otra.addScriptTag({ path: require("node:path").join(__dirname, "..", "puerta-cuenta.js") });
  expect(await otra.evaluate(() => window.FinancePuertaCuenta.decidir({
    storage: localStorage, proyecto: "zz", estadoSesion: "sin-red",
  }).pasa)).toBe(false);
});

for (const [nombre, destino, permitir] of [
  ["rechazo antes del primer guion", "#home", false],
  ["Hoy", "#home", true],
  ["repaso directo", "#home?abrir=repaso", true],
  ["gasto directo", "#registrar?importe=1.234,56&concepto=Prueba%20enlace&fecha=hoy&cuenta=Caixa&origen=applepay", true],
]) test(`inicio integrado · ${nombre} @safari`, async ({ page, context, baseURL }) => {
  const { condicionar } = await import("../tools/arranque-condicionado.mjs");
  const errores = [], solicitudes = [];
  const origen = new URL(baseURL).origin;
  const archivo = (nombre) => require("node:path").join(__dirname, "..", nombre);
  let guiones;
  page.on("request", (peticion) => {
    const url = new URL(peticion.url());
    if (url.origin === origen && url.pathname.endsWith(".js") && url.pathname !== "/puerta-cuenta.js") solicitudes.push(url.pathname);
  });
  await context.route((url) => url.origin !== origen, (ruta) => ruta.abort());
  await context.route("**/prueba-cuenta.html", (ruta) => ruta.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
  await page.route((url) => url.pathname === "/index.html", async (ruta) => {
    const respuesta = await ruta.fetch();
    const pagina = condicionar(await respuesta.text(), { enLinea: 6 });
    guiones = pagina.guiones;
    return ruta.fulfill({ response: respuesta, body: pagina.html });
  });
  await page.route((url) => url.pathname === "/puerta-cuenta.js", (ruta) => ruta.fulfill({ path: archivo("puerta-cuenta.js") }));
  await page.route((url) => url.pathname === "/supabase-config.js", (ruta) =>
    ruta.fulfill({ contentType: "text/javascript", body: "window.SUPABASE_CONFIG = {};" }));
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
  await page.goto("/index.html" + destino);
  for (const nombre of ["cuenta-apartada.js", "transicion-cuenta.js", "inicio-cuenta.js"]) {
    await page.addScriptTag({ path: archivo(nombre) });
  }
  const pasa = await page.evaluate(async ({ lista, si }) => {
    localStorage.setItem("dueno-del-dispositivo", "A");
    localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "A" } }));
    window.inicio = window.FinanceInicioCuenta.crear({
      ventana: window, proyecto: "zz", a: "A", guiones: lista,
      validar: async () => si ? { estadoSesion: "validada", usuarioValidado: "A" } : { estadoSesion: "rechazada" },
      tapar() { document.documentElement.hidden = true; },
      mostrar() { document.documentElement.hidden = false; },
    });
    return window.inicio.iniciar();
  }, { lista: guiones, si: permitir });
  expect(errores).toEqual([]);
  expect(pasa).toBe(permitir);
  if (!permitir) {
    expect(solicitudes).toEqual([]);
    await expect(page.locator("html")).toHaveAttribute("hidden", "");
    return;
  }
  let panel = "#hoyV2Tab-hoy";
  if (destino.startsWith("#registrar")) {
    panel = "#homeQuickExpenseDialog";
    await expect(page.locator(panel)).toBeVisible();
    await expect(page.locator("#homeQuickExpenseLabel")).toHaveValue("Prueba enlace");
    await expect(page.locator("#homeQuickExpenseAmount")).toHaveValue("1.234,56");
    await expect(page.locator("#homeQuickExpenseSubmit")).toBeFocused();
  } else if (destino.includes("repaso")) {
    panel = "#repasoV2";
    await expect(page.locator(panel)).toBeVisible();
    await expect(page.locator("#repasoV2Titulo")).toHaveText("¿Coincide lo que dice tu banco?");
  } else await expect(page.locator(panel)).toBeVisible({ timeout: 45000 });
  expect(await page.evaluate(() => location.hash)).toBe(destino.split("?")[0]);
  expect(await page.evaluate(() => window.inicio.iniciar())).toBe(true);
  const fuentes = guiones.map((g) => new URL(g.match(/src="([^"]+)"/)[1], baseURL).pathname);
  expect(solicitudes.filter((ruta) => fuentes.includes(ruta)).sort()).toEqual([...fuentes].sort());
  expect(await page.evaluate(() => [...document.querySelectorAll("script[data-origen]")].map((s) =>
    new URL(s.dataset.origen, location.href).pathname))).toEqual(fuentes);
  const otra = await context.newPage();
  await otra.goto("/prueba-cuenta.html");
  await otra.evaluate(() => localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: "B" } })));
  await expect(page.locator("html")).toHaveAttribute("hidden", "");
  await expect(page.locator(panel)).toBeHidden();
  expect(await page.evaluate(() => window.inicio.permite())).toBe(false);
  expect(errores).toEqual([]);
});

test("renovación aislada · el SDK cambia la credencial pero exige nueva validación @safari", async ({ page, context }) => {
  await prepararVigilancia(page);
  const llamadas = [];
  await context.route("https://zz.supabase.co/**", async (ruta) => {
    const req = ruta.request();
    const url = new URL(req.url());
    const renovar = url.pathname === "/auth/v1/token";
    llamadas.push([req.method(), url.pathname, url.searchParams.get("grant_type")]);
    const user = { id: "A" };
    await ruta.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" },
      json: renovar ? {
        access_token: "nueva", refresh_token: "reemplazo", expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: "bearer", user,
      } : user });
  });
  for (const nombre of ["vendor/supabase-js-2.117.2.umd.js", "cuenta-apartada.js", "transicion-cuenta.js", "validar-cuenta.js"]) {
    await page.addScriptTag({ path: require("node:path").join(__dirname, "..", nombre) });
  }
  const resultado = await page.evaluate(async () => {
    window.SUPABASE_CONFIG = { url: "https://zz.supabase.co", anonKey: "prueba" };
    const clave = "sb-zz-auth-token";
    localStorage.setItem(clave, JSON.stringify({
      user: { id: "A" }, access_token: "anterior", refresh_token: "ficticio", expires_at: 1,
    }));
    const validar = window.FinanceValidarCuenta.crear("zz");
    const cambio = await validar.renovar("A");
    const guardada = JSON.parse(localStorage.getItem(clave));
    const offline = window.FinancePuertaCuenta.decidir({ storage: localStorage, proyecto: "zz", estadoSesion: "sin-red" });
    return { estado: cambio.estadoSesion, nueva: guardada.access_token === "nueva", offline: offline.pasa,
      permisoAnterior: window.control.permite(window.turno) };
  });
  expect(resultado).toEqual({ estado: "renovada", nueva: true, offline: true, permisoAnterior: true });
  expect(llamadas).toEqual([["POST", "/auth/v1/token", "refresh_token"], ["GET", "/auth/v1/user", null]]);
});

for (const acepta of [true, false]) test(`renovación con recarga · ${acepta ? "revalida antes de arrancar" : "deniega la segunda validación"} @safari`, async ({ page, context, baseURL }) => {
  const archivos = ["vendor/supabase-js-2.117.2.umd.js", "puerta-cuenta.js", "cuenta-apartada.js",
    "transicion-cuenta.js", "validar-cuenta.js", "inicio-cuenta.js"];
  const llamadas = [], errores = [];
  let cargas = 0, consultas = 0;
  page.on("pageerror", (e) => errores.push(e.message));
  await context.route("**/*", (ruta) => {
    const req = ruta.request();
    const url = new URL(req.url());
    if (url.origin === "https://zz.supabase.co") {
      const renovar = url.pathname === "/auth/v1/token";
      if (!renovar) consultas++;
      llamadas.push([cargas, req.method(), url.pathname]);
      const user = { id: "A" };
      const denegar = !acepta && consultas === 2;
      return ruta.fulfill({ status: denegar ? 401 : 200, headers: { "access-control-allow-origin": "*" },
        json: renovar ? { access_token: "nueva", refresh_token: "otro", expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: "bearer", user } :
          denegar ? { message: "sesión rechazada" } : user });
    }
    if (url.origin !== new URL(baseURL).origin) return ruta.abort();
    if (url.pathname === "/renovar.html") {
      cargas++;
      if (cargas > 2) return ruta.abort();
      return ruta.fulfill({ contentType: "text/html", body: `<!doctype html><html hidden><body>
        ${archivos.map((f) => '<script src="/' + f + '"></script>').join("")}
        <script>
          if (!localStorage.getItem("sb-zz-auth-token")) {
            localStorage.setItem("dueno-del-dispositivo", "A");
            localStorage.setItem("sb-zz-auth-token", JSON.stringify({
              user: { id: "A" }, access_token: "anterior", refresh_token: "ficticio", expires_at: 1
            }));
          }
          window.SUPABASE_CONFIG = { url: "https://zz.supabase.co", anonKey: "prueba" };
          window.inicio = FinanceInicioCuenta.crear({ ventana: window, a: "A", proyecto: "zz",
            validar: FinanceValidarCuenta.crear("zz"), guiones: ['<script defer src="negocio.js"><' + '/script>'] });
          window.inicio.iniciar().then((ok) => { document.body.dataset.resultado = String(ok); });
        </script></body></html>` });
    }
    if (archivos.includes(url.pathname.slice(1))) return ruta.fulfill({ path: require("node:path").join(__dirname, "..", url.pathname.slice(1)) });
    if (url.pathname === "/negocio.js") {
      llamadas.push([cargas, req.method(), url.pathname]);
      return ruta.fulfill({ contentType: "text/javascript", body: 'document.body.dataset.arranco = "si";' });
    }
    return ruta.abort();
  });
  await page.goto("/renovar.html#home", { waitUntil: "commit" });
  await expect.poll(() => cargas, { timeout: 10000 }).toBe(2);
  await expect(page.locator("body")).toHaveAttribute("data-resultado", String(acepta));
  expect(errores).toEqual([]);
  expect(llamadas).toEqual([[1, "POST", "/auth/v1/token"], [1, "GET", "/auth/v1/user"], [2, "GET", "/auth/v1/user"],
    ...(acepta ? [[2, "GET", "/negocio.js"]] : [])]);
  expect(await page.locator("body").getAttribute("data-arranco")).toBe(acepta ? "si" : null);
  expect(await page.evaluate(() => document.documentElement.hidden)).toBe(!acepta);
  expect(cargas).toBe(2);
});
