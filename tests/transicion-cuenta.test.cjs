"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { transitar } = require("../transicion-cuenta.js");
const { DUENO_DEL_DISPOSITIVO, REVALIDAR, CAMBIO_EN_CURSO } = require("../puerta-cuenta.js");
const clave = "sb-zz-auth-token";
const sesion = (id) => JSON.stringify({ user: { id }, expires_at: 1 });
const valida = () => ({ estadoSesion: "validada", usuarioValidado: "A" });
const sinRed = () => ({ estadoSesion: "sin-red" });

function entorno() {
  const ventana = new EventTarget();
  const datos = new Map([[clave, sesion("A")], [DUENO_DEL_DISPOSITIVO, "A"], ["projects:demo", "original"]]);
  ventana.localStorage = {
    getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v), removeItem: (k) => datos.delete(k),
    get length() { return datos.size; }, key: (i) => [...datos.keys()][i],
  };
  ventana.navigator = { locks: { request: async (nombre, opciones, tarea) => {
    assert.equal(nombre, "finanzas-casa-dispositivo");
    assert.deepEqual(opciones, { mode: "exclusive", ifAvailable: true });
    return tarea({});
  } } };
  const entrar = (validar = valida, mas = {}) => transitar({ ventana, validar, proyecto: "zz", a: "A", ...mas });
  return { datos, ventana, entrar };
}

test("sin red solo continúa la cuenta local, sin iniciar ni reanudar cambios", async () => {
  const { datos, entrar } = entorno();
  assert.equal((await entrar(sinRed)).pasa, true);
  datos.set(DUENO_DEL_DISPOSITIVO, "B");
  assert.equal((await entrar(sinRed)).pasa, false);
  datos.set(CAMBIO_EN_CURSO, "pendiente");
  assert.equal((await entrar(sinRed)).motivo, "a-medias");
  assert.equal(datos.get("projects:demo"), "original");
});

for (const estadoSesion of ["rechazada", "cerrada"]) test(estadoSesion + " bloquea la reapertura sin red hasta validar", async () => {
  const { datos, entrar } = entorno();
  assert.equal((await entrar(() => ({ estadoSesion }))).pasa, false);
  assert.equal(datos.get(REVALIDAR), "1");
  assert.equal((await entrar(sinRed)).pasa, false);
  assert.equal((await entrar(() => ({ estadoSesion: "validada", usuarioValidado: "B" }))).pasa, false);
  assert.equal((await entrar(sinRed)).pasa, false);
  assert.equal((await entrar()).pasa, true);
  assert.equal((await entrar(sinRed)).pasa, true);
});

test("sin turno, sin Web Locks, con enlace de correo o fallo de validación no abre", async () => {
  const { entrar, ventana } = entorno();
  assert.equal((await entrar(() => { throw new Error("fallo"); })).pasa, false);
  ventana.location = { search: "?code=ficticio" };
  assert.equal((await entrar()).pasa, false);
  ventana.location = {};
  ventana.navigator.locks.request = (n, o, tarea) => tarea(null);
  assert.equal((await entrar()).motivo, "ocupado");
  delete ventana.navigator.locks;
  assert.equal((await entrar()).pasa, false);
});

test("sesión cambiada o retirada durante la validación y al soltar el turno", async () => {
  const { entrar, datos, ventana } = entorno();
  assert.equal((await entrar(() => { ventana.dispatchEvent(new Event("pagehide")); return valida(); })).pasa, false);
  assert.equal((await entrar(() => { datos.set(clave, sesion("A") + " "); return valida(); })).pasa, false);
  ventana.navigator.locks.request = async (n, o, tarea) => {
    const resultado = await tarea({});
    datos.set(clave, sesion("B"));
    return resultado;
  };
  assert.equal((await entrar()).pasa, false);
});

test("sin dueño se exige una decisión, una atribución sin corroborar nunca vale", async () => {
  const { datos, entrar } = entorno();
  datos.delete(DUENO_DEL_DISPOSITIVO);
  assert.equal((await entrar()).motivo, "sin-dueno");
  assert.equal((await entrar(valida, { segun: "A" })).pasa, false);
  assert.equal(datos.get("projects:demo"), "original");
  datos.set("pestana-copia", "1|A|si");
  assert.equal((await entrar(valida, { segun: "A" })).pasa, true);
  assert.equal(datos.get(DUENO_DEL_DISPOSITIVO), "A");
});
