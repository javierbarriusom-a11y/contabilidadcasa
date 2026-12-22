"use strict";
// Regla de cargos repetidos al importar (22/12/2026, docs/IMPORTACION_REPETIDOS_REGLA.md). Movimientos INVENTADOS. Ninguna pantalla carga el módulo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { clasificar } = require("../canonical-importar-repetidos.js");

const identidad = (f) => [f.date, f.movement, f.amount, f.balance ?? ""].join("|");
const segura = (id) => ({ id, segura: true });
const cuentaDe = (f) => (f.account ? segura(f.account) : null);
const cargo = (extra = {}) => ({ date: "2027-01-15", movement: "RECIBO FICTICIO", amount: -50, ...extra });
const ENERO = { from: "2027-01-01", to: "2027-01-31" };
const pedir = (extra) => clasificar({ guardados: [], entrantes: [], identidad, cuentaDe, cuenta: segura("A"), periodo: ENERO, periodosPrevios: [], ...extra });
const estados = (r) => r.filas.map((f) => f.estado);

test("dos filas idénticas del mismo extracto entran las dos y se avisa", () => {
  const r = pedir({ entrantes: [cargo(), cargo(), cargo({ amount: -7 })] });
  assert.equal(r.listo, true);
  assert.deepEqual(r.entran, { cargos: 3, centimos: -10700 });
  assert.deepEqual(r.repetidas, [{ clave: identidad(cargo()), veces: 2, centimos: -5000 }]);
});

test("reimportar un periodo demostrado no duplica nada y no pregunta, también con cargos idénticos", () => {
  const entrantes = [cargo(), cargo(), cargo({ amount: -7 })];
  const r = pedir({ entrantes, guardados: entrantes.map((f) => ({ ...f, account: "A" })), periodosPrevios: [ENERO] });
  assert.deepEqual([r.listo, r.entran.cargos, r.dudosos.grupos, r.repetidas.length], [true, 0, 0, 0]);
  assert.deepEqual(estados(r), ["ya-guardada", "ya-guardada", "ya-guardada"]);
});

test("si antes se perdió uno de dos cargos idénticos, reimportar ese periodo recupera solo el que falta", () => {
  const r = pedir({ entrantes: [cargo(), cargo()], guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO] });
  assert.deepEqual([estados(r), r.entran.cargos, r.repetidas.length], [["ya-guardada", "nueva"], 1, 0]);
});

test("el mismo cargo en otra cuenta segura es otro cargo", () => {
  const r = pedir({ entrantes: [cargo()], guardados: [cargo({ account: "B" })], periodosPrevios: [ENERO] });
  assert.deepEqual(r.filas, [{ estado: "nueva", motivo: "otra-cuenta" }]);
});

test("sin garantías no elige: pregunta y enseña el efecto de cada respuesta", () => {
  const casos = {
    "guardado sin cuenta": [{ guardados: [cargo()], periodosPrevios: [ENERO] }, "cuenta-sin-confirmar"],
    "extracto con cuenta supuesta": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], cuenta: { id: "A", segura: false } }, "cuenta-sin-confirmar"],
    "extracto sin cuenta": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], cuenta: null }, "cuenta-sin-confirmar"],
    "sin periodo previo": [{ guardados: [cargo({ account: "A" })] }, "periodo-sin-demostrar"],
    "sin periodo nuevo": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], periodo: null }, "periodo-sin-demostrar"],
    "último día del periodo previo": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ from: "2027-01-01", to: "2027-01-15" }] }, "periodo-sin-demostrar"],
    "primer día del nuevo": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], periodo: { from: "2027-01-15", to: "2027-02-15" } }, "periodo-sin-demostrar"],
    "periodo previo mal escrito": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ from: "2027-01-01", to: "enero" }] }, "periodo-sin-demostrar"],
  };
  for (const [nombre, [extra, motivo]] of Object.entries(casos)) {
    const entrantes = [cargo(), cargo()];
    const r = pedir({ entrantes, ...extra });
    assert.deepEqual([r.listo, r.entran.cargos, r.filas[0]], [false, 0, { estado: "dudosa", motivo }], nombre);
    assert.deepEqual(r.dudosos, { grupos: 1, filas: 2, pendientes: 1, siMismos: { cargos: 1, centimos: -5000 }, siDistintos: { cargos: 2, centimos: -10000 } }, nombre);
    assert.deepEqual(pedir({ entrantes, ...extra, decision: "mismos" }).entran, r.dudosos.siMismos, nombre);
    assert.deepEqual(pedir({ entrantes, ...extra, decision: "distintos" }).entran, r.dudosos.siDistintos, nombre);
    assert.equal(pedir({ entrantes, ...extra, decision: "lo que sea" }).listo, false, nombre);
  }
});

test("una sola respuesta para todos los dudosos, con excepciones", () => {
  const entrantes = [cargo(), cargo({ amount: -7 })];
  const r = pedir({ entrantes, guardados: entrantes, decision: "mismos", excepciones: { [identidad(entrantes[1])]: "distintos" } });
  assert.deepEqual([r.listo, r.entran, estados(r)], [true, { cargos: 1, centimos: -700 }, ["ya-guardada", "nueva"]]);
});

test("dos meses que se solapan una semana: solo se dudan los días de los extremos", () => {
  const dia = (d) => new Date(Date.UTC(2027, 0, d)).toISOString().slice(0, 10);
  const filasDe = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => [1, 2, 3].map((k) => cargo({ date: dia(desde + i), amount: -k }))).flat();
  const guardados = filasDe(1, 31).map((f) => ({ ...f, account: "A" }));
  const r = pedir({ guardados, entrantes: filasDe(25, 55), periodosPrevios: [ENERO], periodo: { from: dia(25), to: dia(55) } });
  assert.deepEqual([r.dudosos.filas, new Set(r.filas.map((f, i) => (f.estado === "dudosa" ? filasDe(25, 55)[i].date : null)).filter(Boolean))], [6, new Set([dia(25), dia(31)])]);
  assert.equal(r.entran.cargos, 24 * 3);
});

test("una fila sin fecha o importe válidos impide confirmar y no se cuenta", () => {
  for (const mala of [cargo({ date: "2027-02-30" }), cargo({ date: "" }), cargo({ amount: "50" }), cargo({ amount: NaN }), null]) {
    const r = pedir({ entrantes: [cargo(), mala], guardados: [null] });
    assert.deepEqual([r.listo, r.invalidas, r.entran.cargos], [false, 1, 1]);
  }
});

test("no cambia lo que recibe y el orden de las filas no altera cuántas entran", () => {
  const entrantes = [cargo(), cargo({ amount: -7 }), cargo()];
  const guardados = [cargo({ account: "A" })];
  const antes = JSON.stringify([entrantes, guardados]);
  const uno = pedir({ entrantes, guardados, periodosPrevios: [ENERO] });
  const otro = pedir({ entrantes: [...entrantes].reverse(), guardados, periodosPrevios: [ENERO] });
  assert.equal(JSON.stringify([entrantes, guardados]), antes);
  assert.deepEqual(uno.entran, otro.entran);
});

test("ninguna pantalla lo carga", () => {
  for (const f of ["index.html", "service-worker.js"]) assert.equal(fs.readFileSync(path.join(__dirname, "..", f), "utf8").includes("canonical-importar-repetidos"), false);
});
