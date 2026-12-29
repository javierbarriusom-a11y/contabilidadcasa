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
