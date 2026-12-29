"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const puerta = require("../puerta-cuenta.js");
const transicion = require("../transicion-cuenta.js");

const codigo = fs.readFileSync(path.join(__dirname, "..", "validar-cuenta.js"), "utf8");
const clave = "sb-zz-auth-token";
const anterior = { access_token: "caducado", refresh_token: "uno", user: { id: "A" }, expires_at: 1 };
const nueva = { access_token: "nuevo", refresh_token: "dos", user: { id: "A" }, expires_at: Math.floor(Date.now() / 1000) + 3600 };

function prueba() {
  const ventana = new EventTarget();
  const datos = new Map([[clave, JSON.stringify(anterior)], [puerta.DUENO_DEL_DISPOSITIVO, "A"], ["projects:demo", "intacto"]]);
  const llamadas = [];
  const auth = {
    async refreshSession(datos) { llamadas.push(["renovar", datos.refresh_token]); return { data: { session: nueva } }; },
    async getUser(token) { llamadas.push(["validar", token]); return { data: { user: { id: "A" } } }; },
  };
  const turnos = [];
  ventana.navigator = { onLine: true, locks: { request: async (nombre, opciones, tarea) => {
    turnos.push([nombre, opciones.mode, opciones.ifAvailable]);
    return tarea({});
  } } };
  ventana.localStorage = {
    getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v), removeItem: (k) => datos.delete(k),
  };
  ventana.SUPABASE_CONFIG = { url: "https://zz.supabase.co", anonKey: "prueba" };
  ventana.FinancePuertaCuenta = puerta;
  ventana.FinanceTransicionCuenta = transicion;
  ventana.supabase = { createClient(url, key, { auth: opciones }) {
    assert.equal(opciones.persistSession, false);
    assert.equal(opciones.autoRefreshToken, false);
    assert.equal(opciones.detectSessionInUrl, false);
    assert.notEqual(opciones.storageKey, clave);
    return { auth };
  } };
  vm.runInNewContext(codigo, ventana);
  const validar = ventana.FinanceValidarCuenta.crear("zz");
  return { ventana, auth, datos, llamadas, turnos, validar, renovar: () => validar.renovar("A") };
}

test("renovar verifica la nueva identidad, respeta ambos turnos y exige reabrir", async () => {
  const { ventana, datos, llamadas, turnos, validar, renovar } = prueba();
  assert.equal(JSON.stringify(await renovar()), '{"estadoSesion":"renovada"}');
  assert.deepEqual(turnos, [["lock:" + clave, "exclusive", true], ["finanzas-casa-dispositivo", "exclusive", true]]);
  assert.deepEqual(llamadas, [["renovar", "uno"], ["validar", "nuevo"]]);
  assert.deepEqual(JSON.parse(datos.get(clave)), nueva);
  assert.equal(datos.get("projects:demo"), "intacto");
  const local = () => puerta.decidir({ storage: ventana.localStorage, proyecto: "zz", estadoSesion: "sin-red" });
  // El servidor acaba de aceptarla: sin red se puede seguir. Antes quedaba vetada hasta otra consulta.
  assert.equal(local().pasa, true);
  assert.equal((await transicion.transitar({ ventana, proyecto: "zz", a: "A", validar })).pasa, true);
  assert.equal(local().pasa, true);
});

test("sin sesión, sin red, titular incorrecto, vigente o turno ocupado no solicita renovación", async () => {
  const { ventana, datos, llamadas, validar, renovar } = prueba();
  assert.equal((await validar.renovar("B")).estadoSesion, "sin-validar");
  ventana.navigator.onLine = false;
  assert.equal((await renovar()).estadoSesion, "sin-red");
  ventana.navigator.onLine = true;
  ventana.navigator.locks.request = (nombre, opciones, tarea) => tarea(null);
  assert.equal((await renovar()).estadoSesion, "sin-validar");
  datos.set(clave, JSON.stringify(nueva));
  assert.equal((await renovar()).estadoSesion, "vigente");
  datos.delete(clave);
  assert.equal((await renovar()).estadoSesion, "cerrada");
  assert.deepEqual(llamadas, []);
});

test("una respuesta tardía nunca sobrescribe otra cuenta ni resucita una sesión cerrada", async () => {
  for (const metodo of ["refreshSession", "getUser"]) {
    for (const accion of ["cambio", "salida", "ocultar"]) {
      const { ventana, datos, auth, renovar } = prueba();
      const original = auth[metodo];
      auth[metodo] = async (parametro) => {
        const respuesta = await original(parametro);
        if (accion === "cambio") datos.set(clave, JSON.stringify({ ...anterior, user: { id: "B" } }));
        if (accion === "salida") datos.delete(clave);
        if (accion === "ocultar") ventana.dispatchEvent(new Event("pagehide"));
        return respuesta;
      };
      assert.equal((await renovar()).estadoSesion, "sin-validar");
      assert.equal(JSON.parse(datos.get(clave) ?? "null")?.user.id, { cambio: "B", salida: undefined, ocultar: "A" }[accion]);
      assert.notEqual(datos.get(clave), JSON.stringify(nueva));
    }
  }
});

test("si solo falla la consulta de identidad se conserva la credencial nueva: la anterior ya está gastada", async () => {
  for (const status of [0, 503]) {
    const { auth, datos, renovar } = prueba();
    auth.getUser = async () => ({ error: { status } });
    assert.equal((await renovar()).estadoSesion, "renovada");
    assert.equal(JSON.parse(datos.get(clave)).refresh_token, "dos");
  }
});

test("sin cobertura real se sigue con el acceso caducado; un servidor averiado no veta el siguiente arranque", async () => {
  for (const [status, estado] of [[0, "sin-red"], [503, "no-disponible"], [429, "no-disponible"]]) {
    const { auth, datos, ventana, validar, renovar } = prueba();
    datos.set(puerta.REVALIDAR, "1"); datos.set(puerta.CONTINUIDAD, "1");
    auth.refreshSession = async () => ({ error: { status } });
    assert.equal((await validar()).estadoSesion, "caducada"); // nunca pregunta con él: respondería 403
    assert.equal((await renovar()).estadoSesion, estado);
    assert.equal(datos.get(clave), JSON.stringify(anterior));
    assert.equal(datos.get(puerta.CONTINUIDAD), "1");
    assert.equal((await transicion.transitar({ ventana, proyecto: "zz", a: "A", validar })).pasa, status === 0);
    assert.equal(datos.get(puerta.CONTINUIDAD), "1");
  }
});

test("un rechazo anterior no se salta con una wifi sin salida", async () => {
  const { auth, datos, ventana, validar } = prueba();
  datos.set(clave, JSON.stringify(nueva)); datos.set(puerta.REVALIDAR, "1");
  auth.getUser = async () => ({ error: { status: 0 } });
  assert.equal((await validar()).estadoSesion, "sin-red");
  assert.equal((await transicion.transitar({ ventana, proyecto: "zz", a: "A", validar })).motivo, "sesion-rechazada");
});

test("rechazos, otro titular y escritura muda no conceden acceso", async () => {
  for (const caso of ["rechazo", "titular", "identidad", "muda", "caducada"]) {
    const { auth, datos, ventana, renovar } = prueba();
    if (caso === "rechazo") auth.refreshSession = async () => ({ error: { status: 400 } });
    if (caso === "titular") auth.refreshSession = async () => ({ data: { session: { ...nueva, user: { id: "B" } } } });
    if (caso === "identidad") auth.getUser = async () => ({ data: { user: { id: "B" } } });
    if (caso === "caducada") auth.refreshSession = async () => ({ data: { session: anterior } });
    if (caso === "muda") ventana.localStorage.setItem = (k, v) => { if (k !== clave) datos.set(k, v); };
    assert.equal((await renovar()).estadoSesion, ["rechazo", "titular", "identidad"].includes(caso) ? "rechazada" : "sin-validar");
    assert.equal(datos.get(clave), JSON.stringify(anterior));
    assert.equal(puerta.decidir({ storage: ventana.localStorage, proyecto: "zz", estadoSesion: "sin-red" }).pasa, false);
  }
});
