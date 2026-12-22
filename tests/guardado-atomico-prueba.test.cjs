"use strict";
// Prueba de concepto del guardado «todo o nada» (22/12/2026, docs/GUARDADO_ATOMICO_PRUEBA.md). Valores FICTICIOS. La app no carga el módulo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const G = require("../guardado-atomico.js");

const copia = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
/** Un navegador de mentira: `disco` y `diario` sobreviven al cierre; `limite` es la cuota; tras `vida` escrituras el proceso muere y nada más se escribe. */
function navegador(disco, diario = {}, { limite = Infinity, vida = Infinity } = {}) {
  let hechas = 0;
  const viva = () => { hechas += 1; if (hechas > vida) throw new Error("proceso muerto"); };
  const ocupa = () => Object.entries(disco).reduce((n, [k, v]) => n + k.length + v.length, 0);
  const storage = {
    getItem: (k) => (k in disco ? disco[k] : null),
    setItem: (k, v) => {
      viva();
      const previo = disco[k];
      disco[k] = String(v);
      if (ocupa() <= limite) return;
      if (previo === undefined) delete disco[k]; else disco[k] = previo;
      throw new Error("QuotaExceededError");
    },
    removeItem: (k) => { viva(); delete disco[k]; },
  };
  const libro = {
    put: async (r) => { viva(); diario.actual = copia(r); },
    get: async () => copia(diario.actual),
    remove: async () => { viva(); delete diario.actual; },
  };
  return { storage, libro, ocupa, escrituras: () => hechas, g: G.crear({ storage, diario: libro, esperar: async () => {} }) };
}
const sinMarca = (disco) => Object.fromEntries(Object.entries(disco).filter(([k]) => k !== G.MARCA));

const ANTES = { movimientos: "[1,2,3]", lotes: "[a]", reales: "{largo largo largo}", ajena: "no se toca", viejo: "se borra" };
const CAMBIOS = { movimientos: "[1,2,3,4,5,6]", lotes: "[a,b con copia]", reales: "{corto}", huella: "nueva", viejo: null };
const DESPUES = { movimientos: "[1,2,3,4,5,6]", lotes: "[a,b con copia]", reales: "{corto}", huella: "nueva", ajena: "no se toca" };

test("confirma todas las claves, respeta las ajenas y repetir la misma operación no la aplica otra vez", async () => {
  const disco = { ...ANTES };
  const { g } = navegador(disco);
  assert.deepEqual(await g.confirmar({ id: "op-1", cambios: CAMBIOS }), { estado: "confirmado", repetido: false });
  assert.deepEqual(sinMarca(disco), DESPUES);
  disco.lotes = "cambiado después";
  assert.deepEqual(await g.confirmar({ id: "op-1", cambios: CAMBIOS }), { estado: "confirmado", repetido: true });
  assert.equal(disco.lotes, "cambiado después");
  assert.equal((await g.recuperar()).estado, "nada");
});

test("si el proceso muere en cualquier escritura, al arrancar está todo lo anterior o todo lo nuevo, nunca una mezcla", async () => {
  const total = await (async () => { const n = navegador({ ...ANTES }); await n.g.confirmar({ id: "op", cambios: CAMBIOS }); return n.escrituras(); })();
  assert.equal(total, 9, "diario, marca, cinco claves, commit y constancia en el diario");
  const vistos = new Set();
  for (let vida = 0; vida <= total; vida += 1) {
    const [disco, diario] = [{ ...ANTES }, {}];
    await navegador(disco, diario, { vida }).g.confirmar({ id: "op", cambios: CAMBIOS });
    const r = await navegador(disco, diario).g.recuperar();
    assert.notEqual(r.estado, "incierto", `muere tras ${vida}`);
    const queda = vida >= total - 1 ? DESPUES : ANTES; // el commit es la penúltima; perder la constancia no lo deshace
    assert.deepEqual(sinMarca(disco), queda, `muere tras ${vida}`);
    vistos.add(r.estado);
    // Reintentar la misma operación termina bien y una sola vez.
    assert.equal((await navegador(disco, diario).g.confirmar({ id: "op", cambios: CAMBIOS })).estado, "confirmado");
    assert.deepEqual(sinMarca(disco), DESPUES);
  }
  assert.deepEqual([...vistos].sort(), ["nada", "revertido"]);
});

test("si también muere mientras recupera, el siguiente arranque lo termina", async () => {
  for (let primera = 2; primera < 8; primera += 1) {
    for (let segunda = 0; segunda < 14; segunda += 1) {
      const [disco, diario] = [{ ...ANTES }, {}];
      await navegador(disco, diario, { vida: primera }).g.confirmar({ id: "op", cambios: CAMBIOS });
      await navegador(disco, diario, { vida: segunda }).g.recuperar().catch(() => {});
      await navegador(disco, diario).g.recuperar();
      assert.deepEqual(disco, ANTES, `${primera}/${segunda}`);
    }
  }
});

test("sin espacio: en cualquier límite acaba en todo o nada, y si se rechaza no queda ni la marca", async () => {
  const base = navegador({ ...ANTES }).ocupa();
  const estados = new Set();
  for (let extra = 0; extra < 120; extra += 1) {
    const disco = { ...ANTES };
    const r = await navegador(disco, {}, { limite: base + extra }).g.confirmar({ id: "op", cambios: CAMBIOS });
    estados.add(r.estado);
    if (r.estado === "confirmado") assert.deepEqual(sinMarca(disco), DESPUES);
    else {
      assert.deepEqual(r, { estado: "rechazado", motivo: "sin-espacio", revertido: true });
      assert.deepEqual(disco, ANTES);
    }
  }
  assert.deepEqual([...estados].sort(), ["confirmado", "rechazado"]);
});

test("si otra pestaña cambió lo leído, antes o durante el diario, no se pisa", async () => {
  const disco = { ...ANTES };
  const n = navegador(disco);
  const pedir = (g) => g.confirmar({ id: "op", cambios: CAMBIOS, esperado: { movimientos: ANTES.movimientos } });
  disco.movimientos = "[otra pestaña]";
  assert.deepEqual(await pedir(n.g), { estado: "rechazado", motivo: "conflicto", revertido: true });
  assert.equal(disco.movimientos, "[otra pestaña]");
  disco.movimientos = ANTES.movimientos;
  const lento = { ...n.libro, put: async (r) => { await n.libro.put(r); disco.lotes = "[otra pestaña]"; } };
  assert.equal((await pedir(G.crear({ storage: n.storage, diario: lento }))).motivo, "conflicto");
  assert.deepEqual(disco, { ...ANTES, lotes: "[otra pestaña]" });
});

test("sin diario no se escribe nada; si no puede acreditar la reversión lo dice, bloquea el reintento y se resuelve después", async () => {
  const disco = { ...ANTES };
  const n = navegador(disco);
  const roto = { ...n.libro, put: async () => { throw new Error("no hay diario"); } };
  assert.equal((await G.crear({ storage: n.storage, diario: roto }).confirmar({ id: "op", cambios: CAMBIOS })).motivo, "sin-diario");
  assert.deepEqual(disco, ANTES);

  const diario = {};
  const r = await navegador(disco, diario, { vida: 4 }).g.confirmar({ id: "op", cambios: CAMBIOS });
  assert.deepEqual(r, { estado: "incierto", motivo: "reversion-no-acreditada" });
  const otro = navegador(disco, diario).g;
  assert.deepEqual(await otro.confirmar({ id: "op-2", cambios: CAMBIOS }), { estado: "incierto", motivo: "operacion-anterior-sin-resolver" });
  const perdido = navegador({ ...disco }, {}).g;
  assert.equal((await perdido.recuperar()).estado, "incierto", "sin su diario no se inventa una reversión");
  assert.equal((await otro.recuperar()).estado, "revertido");
  assert.deepEqual(disco, ANTES);
});

test("si otra pestaña confirmó y aquí aún se lee lo viejo, espera a verlo; si no llega, no escribe ni revierte nada", async () => {
  const real = { ...ANTES };
  const diario = {};
  await navegador(real, diario).g.confirmar({ id: "op-1", cambios: CAMBIOS });
  for (const atrasado of [{ ...ANTES }, { ...ANTES, movimientos: CAMBIOS.movimientos, [G.MARCA]: "pendiente:op-1" }]) {
    const n = navegador(atrasado, diario);
    const foto = { ...atrasado };
    const nunca = G.crear({ storage: n.storage, diario: n.libro, esperar: async () => {}, intentos: 5 });
    assert.equal((await nunca.confirmar({ id: "op-2", cambios: { huella: "2" } })).motivo, "confirmado-no-visible");
    assert.equal((await nunca.recuperar()).motivo, "confirmado-no-visible");
    assert.deepEqual(atrasado, foto);
    let vueltas = 0;
    const llega = G.crear({ storage: n.storage, diario: n.libro, esperar: async () => { vueltas += 1; if (vueltas === 3) { for (const k of Object.keys(atrasado)) delete atrasado[k]; Object.assign(atrasado, real); } } });
    assert.deepEqual(await llega.confirmar({ id: "op-1", cambios: CAMBIOS }), { estado: "confirmado", repetido: true });
  }
});

test("rechazar una operación conserva la constancia de la última confirmada", async () => {
  const disco = { ...ANTES };
  const diario = {};
  await navegador(disco, diario).g.confirmar({ id: "op-1", cambios: { huella: "1" } });
  const n = navegador(disco, diario);
  const justo = navegador(disco, diario, { limite: n.ocupa() + 1 });
  assert.equal((await justo.g.confirmar({ id: "op-2", cambios: { huella: "x".repeat(50) } })).motivo, "sin-espacio");
  assert.deepEqual(await n.g.confirmar({ id: "op-1", cambios: { huella: "otra" } }), { estado: "confirmado", repetido: true });
});

test("el borrador lee lo suyo, no toca el almacén y solo da lo que cambia de verdad", () => {
  const disco = { ...ANTES };
  const b = G.borrador(navegador(disco).storage);
  b.setItem("movimientos", "nuevo");
  b.setItem("lotes", ANTES.lotes);
  b.removeItem("viejo");
  b.removeItem("no-existe");
  assert.deepEqual([b.getItem("movimientos"), b.getItem("viejo"), b.getItem("ajena")], ["nuevo", null, "no se toca"]);
  assert.deepEqual(b.cambios(), { movimientos: "nuevo", viejo: null });
  assert.deepEqual(disco, ANTES);
});

test("la app no lo carga", () => {
  for (const f of ["index.html", "service-worker.js"]) assert.equal(fs.readFileSync(path.join(__dirname, "..", f), "utf8").includes("guardado-atomico"), false);
});
