"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { conciliar } = require("../views/control-excel-conciliacion.js");

const linea = (fila, importe, key = String(fila)) => ({ key, fila, importe, label: "Partida sintética" });

test("Las seis filas límite entran en su grupo, la 96 solo en el plan", () => {
  const modelo = conciliar([
    linea(15, 0.1), linea(38, 0.2), linea(41, 12.31), linea(57, -2.01),
    linea(61, 0), linea(89, 3.14), linea(96, 7.79),
  ]);
  assert.deepEqual(modelo.grupos.map(g => [g.fila, g.total, g.partidas.map(p => p.fila)]),
    [[39, -0.3, [15, 38]], [58, -10.3, [41, 57]], [90, -3.14, [61, 89]]]);
  assert.deepEqual(modelo.excluidas.map(p => p.fila), [96]);
  assert.equal(modelo.total98, -13.74);
  assert.equal(modelo.totalPlan, -21.53);
  assert.equal(modelo.diferencia, -7.79);
  assert.equal(modelo.completa, true);
});

test("Las filas de subtotal y los huecos no alimentan la fila 98", () => {
  const fuera = [14, 39, 40, 58, 59, 60, 90, 95, 97, 98];
  const modelo = conciliar([linea(16, 5), ...fuera.map(fila => linea(fila, 1))]);
  assert.deepEqual(modelo.sinAsignar.map(p => p.fila), fuera);
  assert.equal(modelo.total98, -5);
  assert.equal(modelo.diferencia, -10);
  assert.equal(modelo.completa, false);
});

test("Sin correspondencias no inventa un subtotal ni deduce filas del nombre, sección o clave", () => {
  const partida = Object.freeze({ key: "15", label: "Fila 15", seccion: "Grupo 39", importe: 8, indice: 4 });
  const modelo = conciliar(Object.freeze([partida]));
  assert.deepEqual(modelo.sinAsignar, [{ ...partida, fila: null, firmado: -8, motivo: "sin-fila" }]);
  assert.equal(modelo.totalPlan, -8);
  assert.equal(modelo.total98, null);
  assert.equal(modelo.diferencia, null);
  assert.equal(modelo.completa, false);
  assert.deepEqual(modelo.grupos.map(g => g.total), [null, null, null]);
});

test("Cero guardado y reembolso mantienen su signo aunque falten otros grupos", () => {
  const modelo = conciliar([linea(15, 0), linea(50, -0.29), linea(null, 2)]);
  assert.deepEqual(modelo.grupos.map(g => g.total), [0, 0.29, null]);
  assert.equal(modelo.grupos[0].partidas[0].firmado, 0);
  assert.equal(modelo.total98, 0.29);
  assert.equal(modelo.diferencia, -2);
  assert.equal(modelo.completa, false);
  assert.equal(conciliar([linea(61, 0)]).total98, 0);
});

test("Cada conflicto aparta a todas las candidatas y conserva el gasto del plan", () => {
  const partidas = [
    linea(15, 1, "a"), linea(15, 2, "b"), linea(43, 3, "c"), linea(67, 4, "c"),
    linea(96, 5, "d"), linea(96, 6, "e"), linea(89, 7), linea(38, 8, ""),
  ];
  for (const orden of [partidas, partidas.slice().reverse()]) {
    const modelo = conciliar(orden);
    assert.deepEqual(modelo.duplicadas.map(p => p.motivo).sort(), ["clave", "clave", "fila", "fila", "fila", "fila"]);
    assert.equal(modelo.sinAsignar[0].motivo, "sin-clave");
    assert.equal(modelo.totalPlan, -36);
    assert.equal(modelo.total98, -7);
    assert.equal(modelo.diferencia, -29);
    assert.equal(modelo.completa, false);
  }
});

test("Mes vacío o importe ausente nunca se convierte en cero", () => {
  assert.equal(conciliar().totalPlan, null);
  for (const importe of [null, undefined, "", NaN, Infinity]) {
    const modelo = conciliar([linea(15, 1), linea(16, importe), linea(42, 0), linea(88, 8)]);
    assert.deepEqual(modelo.grupos.map(g => g.total), [null, 0, -8]);
    assert.equal(modelo.totalPlan, null);
    assert.equal(modelo.total98, null);
    assert.equal(modelo.diferencia, null);
    assert.equal(modelo.completa, false);
  }
});

test("Una diferencia de cero no acredita cobertura si falta una asignación", () => {
  const modelo = conciliar([linea(15, 1), linea(41, 1), linea(61, 1), linea(null, 0)]);
  assert.equal(modelo.diferencia, 0);
  assert.equal(modelo.completa, false);
});
