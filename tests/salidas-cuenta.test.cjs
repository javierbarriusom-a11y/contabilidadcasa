"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { justificantes, descargas } = require("../salidas-cuenta.js");
const { vigilar } = require("../puerta-cuenta.js");
const CLAVE = "sb-zz-auth-token";

/** La puerta real sobre un almacén en memoria con la interfaz de P2PrivateStore. */
async function entorno({ titular = "A", archivos = new Map(), claveNube = null } = {}) {
  const datos = new Map([[CLAVE, JSON.stringify({ user: { id: titular } })], ["dueno-del-dispositivo", titular]]);
  const ventana = new EventTarget();
  ventana.document = new EventTarget();
  ventana.localStorage = { getItem: (k) => datos.get(k) ?? null };
  let turno;
  const control = vigilar({ ventana, proyecto: "zz", titular, validar: () => ({ estadoSesion: "validada", usuarioValidado: titular }), tapar() {}, mostrar(t) { turno = t; } });
  await control.comprobar();
  const inicio = { justificantes: (libro, almacen) => control.justificantes(turno, libro, almacen), sigueSiendoSuya: control.sigueSiendoSuya };
  const almacen = {
    put: async (k, v) => { archivos.set(JSON.stringify(k), v); }, get: async (k) => archivos.get(JSON.stringify(k)) ?? null, remove: async (k) => { archivos.delete(JSON.stringify(k)); },
    requestSessionKey: async () => claveNube, encrypt: async (f) => ["cifrado", await f.text()], decrypt: async ([, texto]) => new Blob([texto]),
  };
  const subidos = new Map();
  const nube = { uploadPrivateAttachment: async (id, que) => { subidos.set(`${titular}/${id}`, que); return `${titular}/${id}`; }, downloadPrivateAttachment: async (ruta) => subidos.get(ruta) };
  const libro = { nombre: "demo" };
  return { ventana, turno, archivos, datos, nube, subidos, libro, inicio, almacen, control, suyos: justificantes({ almacen, inicio, libro: () => libro.nombre, nube: () => nube }) };
}
const ticket = (texto) => new File([texto], "ticket.txt", { type: "text/plain" });

test("mismo identificador en dos cuentas y dos libros: cada cual ve solo el suyo", async () => {
  const archivos = new Map();
  const a = await entorno({ archivos }), b = await entorno({ titular: "B", archivos });
  assert.deepEqual(Object.keys(await a.suyos.saveAttachment("t1", ticket("de A"))), ["storage", "mimeType", "createdAt"]);
  assert.equal(await b.suyos.get("t1"), null);
  assert.equal(await b.suyos.getOrDecrypt({ inboxItemId: "t1", storage: "local" }), null);
  await b.suyos.remove("t1");
  assert.equal(await (await a.suyos.getOrDecrypt({ inboxItemId: "t1", storage: "local" })).text(), "de A");
  a.libro.nombre = "otro";
  assert.equal(await a.suyos.get("t1"), null);
});

test("un archivo de antes de separar las cuentas ni se enseña ni se borra, y se puede saber que está", async () => {
  const { suyos, archivos } = await entorno({ archivos: new Map([['"t1"', new Blob(["antiguo"])]]) });
  assert.equal(await suyos.get("t1"), null);
  assert.equal(await suyos.sinTitular("t1"), true);
  assert.equal(await suyos.sinTitular("no-existe"), false);
  await suyos.remove("t1");
  assert.equal(archivos.size, 1);
});

test("con clave se cifra y se sube; si la subida falla, queda en el dispositivo", async () => {
  const { suyos, nube, subidos, archivos } = await entorno({ claveNube: "doce-letras-o-mas" });
  const enlace = await suyos.saveAttachment("t1", ticket("nube"));
  assert.equal(enlace.remotePath, "A/t1");
  assert.equal(archivos.size, 0);
  assert.equal(await (await suyos.getOrDecrypt({ inboxItemId: "t1", ...enlace })).text(), "nube");
  nube.uploadPrivateAttachment = async () => { throw new Error("sin red"); };
  assert.equal((await suyos.saveAttachment("t2", ticket("aquí"))).storage, "local");
  assert.equal(subidos.size, 1);
});

test("si entra otra cuenta mientras se sube, se descarga o se pide la clave, no se entrega ni se guarda nada", async () => {
  for (const momento of ["requestSessionKey", "encrypt", "uploadPrivateAttachment", "downloadPrivateAttachment"]) {
    const e = await entorno({ claveNube: "doce-letras-o-mas" });
    e.subidos.set("A/t1", ["cifrado", "de A"]);
    const donde = momento.endsWith("Attachment") ? e.nube : e.almacen, original = donde[momento];
    donde[momento] = async (...args) => { const que = await original(...args); e.datos.set(CLAVE, JSON.stringify({ user: { id: "B" } })); if (momento.startsWith("upload")) throw new Error("cortada"); return que; };
    const suyos = justificantes({ almacen: e.almacen, inicio: e.inicio, libro: () => "demo", nube: () => e.nube });
    await assert.rejects(momento.startsWith("download") ? suyos.getOrDecrypt({ inboxItemId: "t1", storage: "cloud", remotePath: "A/t1" }) : suyos.saveAttachment("t1", ticket("x")), /bloqueado/, momento);
    assert.equal(e.archivos.size, 0);
  }
});

test("descargas: al cambiar la cuenta se retiran las abiertas y no se crea ninguna", async () => {
  const { inicio, datos } = await entorno(), vivas = new Set();
  let n = 0;
  const ventana = { URL: { createObjectURL: () => { const u = `blob:${n += 1}`; vivas.add(u); return u; }, revokeObjectURL: (u) => vivas.delete(u) } };
  const retirar = descargas({ ventana, inicio });
  ventana.URL.revokeObjectURL(ventana.URL.createObjectURL({}));
  ventana.URL.createObjectURL({});
  assert.equal(vivas.size, 1);
  datos.set("dueno-del-dispositivo", "B");
  assert.throws(() => ventana.URL.createObjectURL({}), /ha cambiado/);
  retirar();
  assert.equal(vivas.size, 0);
});

test("la interfaz es la de P2PrivateStore: nadie que lo use se queda sin una función", () => {
  const ventana = {};
  new Function("globalThis", fs.readFileSync(path.join(__dirname, "..", "p2-private-store.js"), "utf8"))(ventana);
  const nuevo = justificantes({ almacen: ventana.P2PrivateStore, inicio: {}, libro: () => "", nube: () => ({}) });
  assert.deepEqual(Object.keys(ventana.P2PrivateStore).filter((k) => typeof nuevo[k] !== "function"), []);
});

test("la consulta de un archivo antiguo no revela su existencia tras cambiar de libro o cuenta", async () => {
  for (const cambio of ["libro", "cuenta"]) {
    const { almacen, suyos, datos, libro } = await entorno();
    const leer = almacen.get;
    almacen.get = async id => {
      if (Array.isArray(id)) return leer(id);
      if (cambio === "libro") libro.nombre = "otro";
      else datos.set(CLAVE, JSON.stringify({ user: { id: "B" } }));
      return new Blob(["antiguo"]);
    };
    await assert.rejects(suyos.sinTitular("t1"), /bloqueado/, cambio);
  }
});

test("cambiar de libro en plena transferencia no entrega ni reasigna el justificante", async () => {
  for (const paso of ["requestSessionKey", "encrypt", "uploadPrivateAttachment", "downloadPrivateAttachment", "decrypt"]) {
    const e = await entorno({ claveNube: "clave-sintetica" });
    e.subidos.set("A/t1", ["cifrado", "ejemplo"]);
    const motor = paso.endsWith("Attachment") ? e.nube : e.almacen;
    const anterior = motor[paso];
    motor[paso] = async (...args) => {
      const resultado = await anterior(...args);
      e.libro.nombre = "otro";
      return resultado;
    };
    const lectura = paso === "decrypt" || paso === "downloadPrivateAttachment";
    await assert.rejects(lectura ? e.suyos.getOrDecrypt({ inboxItemId: "t1", storage: "cloud", remotePath: "A/t1" })
      : e.suyos.saveAttachment("t2", ticket("nuevo")), /bloqueado/, paso);
    assert.equal(e.archivos.size, 0);
  }
});

test("un justificante antiguo exige un único movimiento y enlace local del libro validado", async () => {
  const e = await entorno({ archivos: new Map([['"antiguo"', ticket("ficticio")]]) });
  const enlace = { storage: "local", inboxItemId: "antiguo" };
  const datos = { libro: "demo", movimientos: ["m"], receiptAttachments: { m: enlace } };
  let actual = datos;
  const store = justificantes({ almacen: e.almacen, inicio: e.inicio, libro: () => e.libro.nombre, datosValidados: () => actual });
  let lecturas = 0;
  const leer = e.almacen.get;
  e.almacen.get = async id => { lecturas++; return leer(id); };
  assert.equal(await e.suyos.candidatoAntiguo("m"), false);
  for (const cambio of [{ libro: "otro" }, { movimientos: [] }, { movimientos: ["m", "m"] },
    { receiptAttachments: Object.create({ m: enlace }) }, { receiptAttachments: { m: enlace, otro: enlace } },
    { receiptAttachments: { m: { ...enlace, storage: "cloud" } } }]) {
    actual = { ...datos, ...cambio };
    assert.equal(await store.candidatoAntiguo("m"), false);
  }
  assert.equal(lecturas, 0);
  actual = datos;
  assert.equal(await store.candidatoAntiguo("m"), true);
  assert.equal(await store.get("antiguo"), null);
  assert.equal(e.archivos.size, 1);
  e.almacen.get = async id => {
    if (id === "antiguo") actual = { ...datos, movimientos: [] };
    return leer(id);
  };
  assert.equal(await store.candidatoAntiguo("m"), false);
});

test("el proveedor de prueba liga el justificante al turno validado aunque se reabra la misma cuenta", async () => {
  const archivos = new Map([['"antiguo"', ticket("demo")]]);
  const e = await entorno({ archivos });
  const registro = {
    libro: "demo", movimientos: ["m"],
    receiptAttachments: { m: { storage: "local", inboxItemId: "antiguo" } },
  };
  const store = justificantes({
    almacen: e.almacen, inicio: e.inicio, libro: () => e.libro.nombre,
    datosValidados: () => e.control.permite(e.turno) ? registro : null,
  });
  assert.equal(await store.candidatoAntiguo("m"), true);
  const leer = e.almacen.get;
  e.almacen.get = async id => {
    const archivo = await leer(id);
    if (id === "antiguo") {
      e.ventana.dispatchEvent(new Event("pagehide"));
      await e.control.comprobar();
    }
    return archivo;
  };
  assert.equal(await store.candidatoAntiguo("m"), false);
  assert.equal(e.control.sigueSiendoSuya(), true);
  assert.equal(await store.candidatoAntiguo("m"), false);
  assert.equal(archivos.size, 1);
  assert.equal(e.subidos.size, 0);
});
