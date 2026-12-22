"use strict";
// Prueba de concepto del guardado «todo o nada» (22/12/2026, docs/GUARDADO_ATOMICO_PRUEBA.md). Valores FICTICIOS. La app no carga el módulo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const G = require("../guardado-atomico.js");

const copia = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const reemplazar = (destino, origen) => { Object.keys(destino).forEach((k) => delete destino[k]); Object.assign(destino, copia(origen)); };
/** Un navegador de mentira: `disco` y `diario` sobreviven al cierre; `limite` es la cuota; tras `vida` escrituras el proceso muere y nada más se escribe. */
function navegador(disco, diario = {}, { limite = Infinity, vida = Infinity, esperar = async () => {}, libro = {}, storage = {} } = {}) {
  let hechas = 0;
  const viva = () => { hechas += 1; if (hechas > vida) throw new Error("proceso muerto"); };
  const ocupa = () => Object.entries(disco).reduce((n, [k, v]) => n + k.length + v.length, 0);
  const almacen = {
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
    ...storage,
  };
  const base = {
    put: async (r) => { viva(); diario.actual = copia(r); },
    get: async () => copia(diario.actual),
    remove: async () => { viva(); delete diario.actual; },
  };
  const g = G.crear({ storage: almacen, diario: { ...base, ...(typeof libro === "function" ? libro(base) : libro) }, bloqueo: (t) => t(), esperar, intentos: 5 });
  return { g, ocupa, escrituras: () => hechas };
}
const sinMarca = (disco) => Object.fromEntries(Object.entries(disco).filter(([k]) => k !== G.MARCA));

const ANTES = { movimientos: "[1,2,3]", lotes: "[a]", reales: "{largo largo largo}", ajena: "no se toca", viejo: "se borra" };
const CAMBIOS = { movimientos: "[1,2,3,4,5,6]", lotes: "[a,b con copia]", reales: "{corto}", huella: "nueva", viejo: null };
const DESPUES = { movimientos: "[1,2,3,4,5,6]", lotes: "[a,b con copia]", reales: "{corto}", huella: "nueva", ajena: "no se toca" };
const OP = { id: "op", desde: 0, cambios: CAMBIOS };

test("confirma todas las claves, respeta las ajenas y avanza la versión", async () => {
  const disco = { ...ANTES };
  const { g } = navegador(disco);
  assert.deepEqual(await g.recuperar(), { estado: "nada", version: 0 });
  assert.deepEqual(await g.confirmar(OP), { estado: "confirmado", repetido: false, version: 1 });
  assert.deepEqual(sinMarca(disco), DESPUES);
  assert.deepEqual(await g.recuperar(), { estado: "nada", version: 1 });
});

test("reintentos intercalados: A, B y otra vez A no devuelve el dato a A", async () => {
  const disco = {};
  const { g } = navegador(disco);
  const A = { id: "A", desde: 0, cambios: { x: "1" } };
  await g.confirmar(A);
  await g.confirmar({ id: "B", desde: 1, cambios: { x: "2" } });
  assert.deepEqual(await g.confirmar(A), { estado: "confirmado", repetido: true, version: 2 });
  assert.equal(disco.x, "2");
  assert.equal((await g.confirmar({ ...A, cambios: { x: "9" } })).motivo, "id-con-otro-contenido");
  assert.equal((await g.confirmar({ id: "C", desde: 1, cambios: { x: "3" } })).motivo, "obsoleta");
  // Cuando sale del historial tampoco se reaplica: se rechaza por obsoleta.
  for (let v = 2; v < 60; v += 1) assert.equal((await g.confirmar({ id: `n${v}`, desde: v, cambios: { x: String(v) } })).estado, "confirmado");
  assert.equal((await g.confirmar(A)).motivo, "obsoleta");
  assert.equal(disco.x, "59");
});

test("rechaza sin tocar nada lo que no tiene forma de operación", async () => {
  const disco = { ...ANTES };
  const { g, escrituras } = navegador(disco);
  for (const mala of [undefined, {}, { ...OP, id: "" }, { ...OP, id: " op" }, { ...OP, id: 7 }, { ...OP, desde: undefined }, { ...OP, desde: -1 }, { ...OP, desde: 0.5 }, { ...OP, cambios: {} },
    { ...OP, cambios: ["a"] }, { ...OP, cambios: { x: 1 } }, { ...OP, cambios: { x: undefined } }, { ...OP, cambios: { [G.MARCA]: "x" } }, { ...OP, esperado: { [G.MARCA]: "x" } }, { ...OP, esperado: null }]) {
    assert.equal((await g.confirmar(mala)).motivo, "operacion-invalida", JSON.stringify(mala));
  }
  assert.equal(escrituras(), 0);
});

test("si el proceso muere en cualquier escritura, al arrancar está todo lo anterior o todo lo nuevo, nunca una mezcla", async () => {
  for (const previa of [false, true]) {
    const inicio = async () => { const [d, r] = [{ ...ANTES }, {}]; if (previa) await navegador(d, r).g.confirmar({ id: "previa", desde: 0, cambios: { ajena: "no se toca", z: "z" } }); return [d, r]; };
    const op = { ...OP, desde: previa ? 1 : 0 };
    const [d0, r0] = await inicio();
    const entero = navegador(d0, r0);
    await entero.g.confirmar(op);
    const total = entero.escrituras();
    assert.equal(total, 9, "diario, marca, cinco claves, marca y constancia");
    for (let vida = 0; vida <= total; vida += 1) {
      const [disco, diario] = await inicio();
      const antes = copia(disco);
      const dicho = await navegador(disco, diario, { vida }).g.confirmar(op);
      assert.equal(dicho.estado === "confirmado", vida === total, "solo se promete con la constancia guardada");
      const r = await navegador(disco, diario).g.recuperar();
      assert.equal(r.estado, vida === 0 || vida === total ? "nada" : "confirmado", `muere tras ${vida}`);
      if (vida === 0) assert.deepEqual(disco, antes);
      else assert.deepEqual(sinMarca(disco), { ...DESPUES, ...(previa ? { z: "z" } : {}) }, `muere tras ${vida}`);
      const otra = await navegador(disco, diario).g.confirmar(op);
      assert.deepEqual([otra.estado, otra.repetido], ["confirmado", vida > 0]);
    }
  }
});

test("si también muere mientras recupera, el siguiente arranque lo termina", async () => {
  for (let primera = 1; primera < 9; primera += 1) {
    for (let segunda = 0; segunda < 12; segunda += 1) {
      const [disco, diario] = [{ ...ANTES }, {}];
      await navegador(disco, diario).g.confirmar({ id: "previa", desde: 0, cambios: { z: "z" } });
      await navegador(disco, diario, { vida: primera }).g.confirmar({ ...OP, desde: 1 });
      await navegador(disco, diario, { vida: segunda }).g.recuperar();
      const r = await navegador(disco, diario).g.recuperar();
      assert.deepEqual([r.estado !== "incierto", r.version], [true, 2], `${primera}/${segunda}`);
      assert.deepEqual(sinMarca(disco), { ...DESPUES, z: "z" }, `${primera}/${segunda}`);
    }
  }
});

test("si al recuperar no cabe, conserva lo anotado, bloquea y lo completa cuando hay sitio", async () => {
  const cambios = { a: "1", grande: "x".repeat(300) };
  for (let vida = 1; vida < 4; vida += 1) {
    const [disco, diario] = [{ ...ANTES }, {}];
    await navegador(disco, diario, { vida }).g.confirmar({ id: "op", desde: 0, cambios });
    const lleno = navegador(disco, diario, { limite: navegador(disco).ocupa() + 60 }).g;
    assert.deepEqual(await lleno.recuperar(), { estado: "incierto", motivo: "sin-espacio" });
    assert.equal((await lleno.confirmar({ id: "otra", desde: 0, cambios: { b: "1" } })).motivo, "operacion-anterior-sin-resolver");
    assert.equal((await navegador(disco, diario).g.recuperar()).estado, "confirmado");
    assert.deepEqual(sinMarca(disco), { ...ANTES, ...cambios });
  }
});

test("sin espacio: en cualquier límite acaba en todo o nada y conserva la constancia de lo último confirmado", async () => {
  const cambios = { ...CAMBIOS, movimientos: "m".repeat(70) };
  for (const previa of [false, true]) {
    const [d0, r0] = [{ ...ANTES }, {}];
    if (previa) await navegador(d0, r0).g.confirmar({ id: "previa", desde: 0, cambios: { z: "z" } });
    const base = navegador(d0).ocupa();
    const estados = new Set();
    for (let extra = 0; extra < 120; extra += 1) {
      const [disco, diario] = [copia(d0), copia(r0)];
      const r = await navegador(disco, diario, { limite: base + extra }).g.confirmar({ ...OP, desde: previa ? 1 : 0, cambios });
      estados.add(r.estado);
      if (r.estado === "confirmado") assert.deepEqual(sinMarca(disco), { ...DESPUES, movimientos: cambios.movimientos, ...(previa ? { z: "z" } : {}) });
      else {
        assert.deepEqual(r, { estado: "rechazado", motivo: "sin-espacio", revertido: true }, `${previa} ${extra}`);
        assert.deepEqual([disco, diario], [d0, r0]);
      }
    }
    assert.deepEqual([...estados].sort(), ["confirmado", "rechazado"]);
  }
});

test("si algo leído cambia, antes o durante la espera del diario, no se confirma: ni claves escritas ni de solo lectura", async () => {
  for (const [clave, cuando] of [["movimientos", "antes"], ["ajena", "antes"], ["movimientos", "durante"], ["ajena", "durante"], [G.MARCA, "durante"]]) {
    const disco = { ...ANTES };
    const diario = {};
    if (cuando === "antes") disco[clave] = "otra pestaña";
    const { g } = navegador(disco, diario, { libro: (b) => ({ put: async (r) => { await b.put(r); if (cuando === "durante") disco[clave] = "otra pestaña"; } }) });
    const r = await g.confirmar({ ...OP, esperado: { movimientos: ANTES.movimientos, ajena: ANTES.ajena } });
    assert.deepEqual(r, { estado: "rechazado", motivo: "conflicto", revertido: true }, `${clave} ${cuando}`);
    assert.deepEqual(disco, { ...ANTES, [clave]: "otra pestaña" });
    assert.equal(diario.actual, undefined);
  }
});

// Dos vistas del mismo almacén: `real` es lo que hay; `vista`, lo que esta pestaña ve todavía. Escribir llega a las dos, salvo que se escriba lo que la vista ya
// tiene, que el navegador ignora.
function pestanaAtrasada(real, vista, diario, llegaTras = Infinity) {
  let vueltas = 0;
  const storage = {
    getItem: (k) => (k in vista ? vista[k] : null),
    setItem: (k, v) => { if (vista[k] === String(v)) return; vista[k] = String(v); real[k] = String(v); },
    removeItem: (k) => { if (!(k in vista)) return; delete vista[k]; delete real[k]; },
  };
  return navegador(vista, diario, { storage, esperar: async () => { vueltas += 1; if (vueltas === llegaTras) reemplazar(vista, real); } }).g;
}

test("confirmada en otra pestaña y aquí se ve lo viejo: espera; si no llega, no escribe ni borra evidencia", async () => {
  const [real, diario] = [{ ...ANTES }, {}];
  await navegador(real, diario).g.confirmar(OP);
  for (const vieja of [ANTES, { ...ANTES, movimientos: CAMBIOS.movimientos, [G.MARCA]: "pendiente:1:op" }]) {
    const evidencia = copia([real, diario]);
    const nunca = pestanaAtrasada(real, { ...vieja }, diario);
    assert.deepEqual(await nunca.confirmar({ id: "op-2", desde: 1, cambios: { huella: "2" } }), { estado: "incierto", motivo: "almacenes-no-cuadran" });
    assert.deepEqual(await nunca.recuperar(), { estado: "incierto", motivo: "almacenes-no-cuadran" });
    assert.deepEqual([real, diario], evidencia);
    assert.deepEqual(await pestanaAtrasada(real, { ...vieja }, diario, 3).confirmar(OP), { estado: "confirmado", repetido: true, version: 1 });
  }
});

test("otra pestaña no empezó, murió a medias o terminó, y aquí se ve cualquier momento anterior: bloquear no toca nada y recuperar deja siempre lo mismo", async () => {
  for (let vida = 1; vida < 9; vida += 1) for (let visto = 1; visto <= vida; visto += 1) {
    const [real, diario] = [{ ...ANTES }, {}];
    await navegador(real, diario).g.confirmar({ id: "C", desde: 0, cambios: { z: "z" } });
    const [vista, otroDiario] = [copia(real), copia(diario)];
    await navegador(real, diario, { vida }).g.confirmar({ ...OP, desde: 1 });
    await navegador(vista, otroDiario, { vida: visto }).g.confirmar({ ...OP, desde: 1 }); // lo que esta pestaña alcanza a ver
    const evidencia = copia([real, diario]);
    const g = pestanaAtrasada(real, vista, diario);
    assert.equal((await g.confirmar({ id: "E", desde: 1, cambios: { x: "1" } })).motivo, "operacion-anterior-sin-resolver");
    assert.deepEqual([real, diario], evidencia);
    assert.deepEqual(await g.recuperar(), { estado: "confirmado", id: "op", version: 2 }, `${vida}/${visto}`);
    assert.deepEqual(real, { ...DESPUES, z: "z", [G.MARCA]: "terminado:2:op" }, `${vida}/${visto}`);
  }
});

test("caso de Codex: terminó sin constancia y otra pestaña ve lo original durante toda la espera; no se pierde lo terminado", async () => {
  const [real, diario] = [{ x: "original" }, {}];
  const vista = copia(real);
  let puestas = 0;
  const A = { id: "A", desde: 0, cambios: { x: "nuevo" } };
  const r = await navegador(real, diario, { libro: (b) => ({ put: async (v) => { puestas += 1; if (puestas === 2) throw new Error("fallo"); await b.put(v); } }) }).g.confirmar(A);
  assert.equal(r.motivo, "constancia-no-guardada");
  assert.deepEqual(await pestanaAtrasada(real, vista, diario).recuperar(), { estado: "confirmado", id: "A", version: 1 });
  assert.deepEqual(real, { x: "nuevo", [G.MARCA]: "terminado:1:A" });
  assert.deepEqual(await navegador(real, diario).g.confirmar(A), { estado: "confirmado", repetido: true, version: 1 });
});

test("si otra parte de la app cambió, borró o vació algo después del corte, recuperar no lo pisa", async () => {
  for (const vida of [1, 5, 8]) for (const clave of ["lotes", "ajena"]) for (const valor of ["guardado posterior", "", null]) {
    if (vida === 8 && clave === "ajena") continue; // terminada: lo que solo se leyó ya puede cambiar
    const [disco, diario] = [{ ...ANTES }, {}];
    await navegador(disco, diario, { vida }).g.confirmar({ ...OP, esperado: { ajena: ANTES.ajena } });
    if (valor === null) delete disco[clave]; else disco[clave] = valor;
    const evidencia = copia([disco, diario]);
    assert.deepEqual(await navegador(disco, diario).g.recuperar(), { estado: "incierto", motivo: "cambio-ajeno" }, `${vida} ${clave} ${valor}`);
    assert.deepEqual([disco, diario], evidencia);
  }
});

test("si falla la última anotación del diario no promete éxito; recuperar lo acredita después", async () => {
  const [disco, diario] = [{ ...ANTES }, {}];
  let puestas = 0;
  const { g } = navegador(disco, diario, { libro: (b) => ({ put: async (r) => { puestas += 1; if (puestas === 2) throw new Error("fallo"); await b.put(r); } }) });
  assert.deepEqual(await g.confirmar(OP), { estado: "incierto", motivo: "constancia-no-guardada" });
  assert.equal((await g.confirmar(OP)).motivo, "operacion-anterior-sin-resolver");
  assert.deepEqual(await g.recuperar(), { estado: "confirmado", id: "op", version: 1 });
  assert.deepEqual(await g.confirmar(OP), { estado: "confirmado", repetido: true, version: 1 });
  assert.deepEqual(sinMarca(disco), DESPUES);
});

test("si al abandonar no puede restaurar el diario, no afirma que nada cambió y recuperar lo resuelve", async () => {
  const [disco, diario] = [{ ...ANTES }, {}];
  const { g } = navegador(disco, diario, { limite: navegador({ ...ANTES }).ocupa() + 45, libro: { remove: async () => { throw new Error("fallo"); } } });
  assert.deepEqual(await g.confirmar({ ...OP, cambios: { nueva: "x".repeat(99) } }), { estado: "incierto", motivo: "evidencia-no-restaurada" });
  assert.deepEqual(disco, ANTES);
  assert.equal((await navegador(disco, diario).g.recuperar()).estado, "confirmado");
  assert.equal(disco.nueva, "x".repeat(99));
});

test("lecturas denegadas: antes de anotar se rechaza; después queda incierto y se recupera", async () => {
  for (let permitidas = 0; permitidas < 30; permitidas += 1) {
    const [disco, diario] = [{ ...ANTES }, {}];
    let leidas = 0;
    const storage = { getItem: (k) => { leidas += 1; if (leidas > permitidas) throw new Error("SecurityError"); return k in disco ? disco[k] : null; } };
    const r = await navegador(disco, diario, { storage }).g.confirmar(OP);
    if (r.estado === "confirmado") assert.deepEqual(sinMarca(disco), DESPUES);
    if (r.estado === "rechazado") assert.deepEqual([disco, diario], [ANTES, {}], `${permitidas}: ${r.motivo}`);
    assert.notEqual((await navegador(disco, diario).g.recuperar()).estado, "incierto");
    assert.deepEqual(sinMarca(disco), r.estado === "rechazado" ? ANTES : DESPUES);
  }
  const sinDiario = { get: async () => { throw new Error("denegado"); } };
  const disco = { ...ANTES };
  assert.equal((await navegador(disco, {}, { libro: sinDiario }).g.confirmar(OP)).estado, "rechazado");
  assert.equal((await navegador(disco, {}, { libro: sinDiario }).g.recuperar()).estado, "incierto");
  assert.deepEqual(disco, ANTES);
});

test("sin IndexedDB o sin exclusión entre pestañas rechaza antes de modificar", async () => {
  const disco = { ...ANTES };
  const storage = { getItem: () => assert.fail("no debe leer"), setItem: () => assert.fail("no debe escribir"), removeItem: () => assert.fail("no debe borrar") };
  const caso = (deps) => G.crear({ storage, ...deps });
  assert.equal((await caso({ diario: G.diarioIndexedDB(undefined), bloqueo: (t) => t() }).confirmar(OP)).motivo, "sin-diario");
  assert.equal((await caso({ diario: {}, bloqueo: G.bloqueoWeb(undefined) }).confirmar(OP)).motivo, "sin-exclusion");
  assert.equal((await caso({ diario: {}, bloqueo: async () => { throw new Error("denegado"); } }).confirmar(OP)).motivo, "sin-exclusion");
  assert.deepEqual(disco, ANTES);
});

test("el borrador lee lo suyo, no toca el almacén y solo da lo que cambia de verdad", () => {
  const disco = { ...ANTES };
  const b = G.borrador({ getItem: (k) => (k in disco ? disco[k] : null) });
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
