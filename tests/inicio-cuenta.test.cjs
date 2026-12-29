"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { crear } = require("../inicio-cuenta.js");

const src = (ruta) => `<script defer src="${ruta}"></script>`;
const guiones = [src("a.js?v=1"), src("views/b.js")];
const clave = "sb-zz-auth-token";
const sesion = (id) => JSON.stringify({ user: { id } });
const positiva = { estadoSesion: "validada", usuarioValidado: "A" };

function entorno() {
  const ventana = new EventTarget();
  const doc = new EventTarget();
  const datos = new Map([[clave, sesion("A")], ["dueno-del-dispositivo", "A"]]);
  const pedidos = [], ejecutados = [];
  ventana.document = doc;
  ventana.location = new URL("https://ejemplo.test/casa/index.html#home");
  ventana.localStorage = {
    getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v), removeItem: (k) => datos.delete(k),
  };
  ventana.navigator = { locks: { request: (nombre, opciones, tarea) => tarea({}) } };
  doc.documentElement = {};
  doc.createElement = () => ({ dataset: {}, remove() {} });
  doc.body = { appendChild(script) {
    if (script.dataset.origen) ejecutados.push(script.dataset.origen);
    else if (!doc.csp) script.dataset.ejecutado = "1";
  } };
  ventana.fetch = async (ruta) => {
    pedidos.push(ruta);
    return new Response("// ficticio", { headers: { "content-type": "text/javascript; charset=utf-8" } });
  };
  const construir = (opciones) => crear({ ventana, proyecto: "zz", a: "A", guiones, validar: () => positiva, ...opciones });
  return { ventana, doc, pedidos, ejecutados, datos, construir };
}

test("el arranque espera la validación y las llamadas concurrentes no duplican los guiones", async () => {
  const { construir, pedidos, ejecutados, doc, ventana } = entorno();
  let responder, consultas = 0;
  const validar = () => { consultas += 1; return new Promise((resolver) => { responder = resolver; }); };
  const inicio = construir({ validar });
  const arranques = [inicio.iniciar(), inicio.iniciar()];
  assert.equal(doc.documentElement.hidden, true);
  assert.deepEqual(pedidos, []);
  responder(positiva);
  assert.deepEqual(await Promise.all(arranques), [true, true]);
  assert.equal(consultas, 1);
  assert.equal(doc.documentElement.hidden, false);
  assert.deepEqual(pedidos, ["https://ejemplo.test/casa/a.js?v=1", "https://ejemplo.test/casa/views/b.js"]);
  assert.deepEqual(ejecutados, ["a.js?v=1", "views/b.js"]);
  assert.throws(() => construir(), /documento nuevo/);
  ventana.dispatchEvent(new Event("pagehide"));
  assert.equal(inicio.permite(), false);
  assert.equal(doc.documentElement.hidden, true);
  ventana.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
  responder(positiva);
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(inicio.permite(), true);
  assert.equal(consultas, 2);
  assert.equal(ejecutados.length, 2);
  inicio.retirar();
  assert.equal(await inicio.iniciar(), false);
});

test("no descarga al rechazar ni permite rutas externas, manipuladas o repetidas", async () => {
  const { construir, pedidos } = entorno();
  assert.equal(await construir({ validar: () => ({ estadoSesion: "rechazada" }) }).iniciar(), false);
  assert.deepEqual(pedidos, []);
  for (const lista of [[], [src("https://ajena.test/a.js")], [src("../a.js")], [src("a.js"), src("a.js?v=2")]]) {
    assert.throws(() => entorno().construir({ guiones: lista }));
  }
});

test("si cambia la sesión entre descarga y ejecución no se ejecuta ningún guion", async () => {
  const { ventana, construir, datos, ejecutados, doc } = entorno();
  const original = ventana.fetch;
  ventana.fetch = async (ruta) => {
    const respuesta = await original(ruta);
    datos.set(clave, sesion("B"));
    return respuesta;
  };
  assert.equal(await construir().iniciar(), false);
  assert.equal(doc.documentElement.hidden, true);
  assert.deepEqual(ejecutados, []);
});

test("CSP, fallo de descarga o HTML en vez de JS dejan todo tapado", async () => {
  for (const fallo of ["csp", "html", "red"]) {
    const { construir, ventana, doc, ejecutados } = entorno();
    if (fallo === "csp") doc.csp = true;
    if (fallo === "html") ventana.fetch = async () => new Response("html");
    if (fallo === "red") ventana.fetch = async () => { throw new Error("fallo"); };
    assert.equal(await construir().iniciar(), false);
    assert.equal(doc.documentElement.hidden, true);
    assert.deepEqual(ejecutados, []);
  }
});

function prepararRenovacion() {
  const marca = new Map(), cuentas = [];
  let recargas = 0;
  const caducada = JSON.stringify({ user: { id: "A" }, access_token: "antigua", expires_at: 1 });
  const nueva = JSON.stringify({ user: { id: "A" }, access_token: "nueva", expires_at: Math.floor(Date.now() / 1000) + 3600 });
  function pagina(texto, { a = "A", online = true, respuesta = positiva, renovar, bloquear } = {}) {
    const { ventana, datos, construir, pedidos, doc } = entorno();
    ventana.navigator.onLine = online;
    ventana.sessionStorage = {
      getItem: (k) => marca.get(k) ?? null, setItem: (k, v) => marca.set(k, v), removeItem: (k) => marca.delete(k),
    };
    datos.set(clave, texto);
    const validar = () => { cuentas.push("validar"); return respuesta; };
    validar.renovar = async (id) => {
      cuentas.push("renovar " + id);
      if (renovar) return renovar({ ventana, datos });
      datos.set(clave, nueva);
      return { estadoSesion: "renovada" };
    };
    const control = construir({ a, validar, bloquear, recargar() { recargas += 1; } });
    return { control, datos, pedidos, doc, ventana };
  }
  return { pagina, nueva, caducada, marca, cuentas, recargas: () => recargas };
}

test("una sola renovación entre dos arranques concurrentes y validación obligatoria en el documento siguiente", async () => {
  const { pagina, caducada, marca, cuentas, recargas } = prepararRenovacion();
  const primera = pagina(caducada);
  assert.deepEqual(await Promise.all([primera.control.iniciar(), primera.control.iniciar()]), [false, false]);
  assert.equal(primera.doc.documentElement.hidden, true);
  assert.deepEqual(primera.pedidos, []);
  assert.equal(recargas(), 1);
  assert.deepEqual([...marca.values()], ["A"]);
  const segunda = pagina(primera.datos.get(clave));
  assert.equal(await segunda.control.iniciar(), true);
  assert.deepEqual(cuentas, ["renovar A", "validar"]);
  assert.equal(marca.size, 0);
  assert.equal(segunda.pedidos.length, 2);
});

test("no hay bucle ni se cambia de cuenta si al recargar la sesión ha cambiado o sigue caducada", async () => {
  for (const caso of ["caducada", "otra", "rechazo", "sin-red"]) {
    const { pagina, caducada, nueva, cuentas, recargas } = prepararRenovacion();
    await pagina(caducada).control.iniciar();
    const segundo = pagina(caso === "caducada" ? caducada : caso === "otra" ? sesion("B") : nueva, {
      a: caso === "otra" ? "B" : "A", respuesta: { estadoSesion: caso === "sin-red" ? "sin-red" : "rechazada" },
    });
    assert.equal(await segundo.control.iniciar(), false);
    assert.deepEqual(segundo.pedidos, []);
    assert.equal(recargas(), 1);
    assert.deepEqual(cuentas, ["caducada", "otra"].includes(caso) ? ["renovar A"] : ["renovar A", "validar"]);
  }
});

test("sin red y con sesión local vencida se conserva la continuidad sin invocar la renovación", async () => {
  const { pagina, caducada, cuentas, recargas } = prepararRenovacion();
  const local = pagina(caducada, { online: false, respuesta: { estadoSesion: "sin-red" } });
  assert.equal(await local.control.iniciar(), true);
  assert.deepEqual(cuentas, ["validar"]);
  assert.equal(recargas(), 0);
});

test("caducada y sin cobertura real abre; rechazada o averiada avisa una vez de que hay que salir de la pantalla tapada", async () => {
  for (const [estadoSesion, abre, motivo] of [["sin-red", true], ["rechazada", false, "sesion-rechazada"], ["no-disponible", false, "no-disponible"]]) {
    const { pagina, caducada, recargas } = prepararRenovacion();
    const avisos = [];
    const { control } = pagina(caducada, { renovar: () => ({ estadoSesion }), respuesta: { estadoSesion: "sin-red" }, bloquear: (que) => avisos.push(que) });
    assert.equal(await control.iniciar(), abre);
    assert.equal(recargas(), 0);
    assert.deepEqual(avisos, abre ? [] : [{ motivo, definitivo: true }]);
  }
});

test("al volver con el acceso caducado renueva sin recargar y conserva la página; si lo rechazan, avisa", async () => {
  for (const estadoSesion of ["renovada", "rechazada"]) {
    const { pagina, caducada, nueva, recargas, pedidos } = prepararRenovacion();
    const avisos = [];
    const { control, ventana, datos, doc } = pagina(nueva, { bloquear: (que) => avisos.push(que.motivo),
      renovar: () => { if (estadoSesion === "renovada") datos.set(clave, nueva); return { estadoSesion }; } });
    assert.equal(await control.iniciar(), true);
    ventana.dispatchEvent(new Event("pagehide"));
    datos.set(clave, caducada);
    ventana.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    await new Promise((resolver) => setImmediate(resolver));
    assert.equal(control.permite(), estadoSesion === "renovada");
    assert.equal(doc.documentElement.hidden, estadoSesion !== "renovada");
    assert.equal(recargas(), 0);
    assert.deepEqual(avisos, estadoSesion === "renovada" ? [] : ["sesion-rechazada"]);
  }
});

test("cambio de cuenta, retirada y respuesta tardía impiden la recarga", async () => {
  for (const caso of ["otra", "retirada", "cambio", "rechazo", "fallo", "sin-cambio"]) {
    const { pagina, nueva, caducada, marca, recargas } = prepararRenovacion();
    const inicial = pagina(caducada, { renovar({ ventana, datos }) {
      if (caso === "fallo") throw new Error("sin respuesta");
      if (caso === "rechazo") return { estadoSesion: "rechazada" };
      if (caso === "retirada") ventana.dispatchEvent(new Event("pagehide"));
      if (caso === "cambio") ventana.dispatchEvent(Object.assign(new Event("storage"), { key: clave }));
      if (caso !== "sin-cambio") datos.set(clave, caso === "otra" ? sesion("B") : nueva);
      return { estadoSesion: "renovada" };
    } });
    assert.equal(await inicial.control.iniciar(), false);
    assert.equal(marca.size, 0);
    assert.equal(recargas(), 0);
    assert.deepEqual(inicial.pedidos, []);
  }
});
