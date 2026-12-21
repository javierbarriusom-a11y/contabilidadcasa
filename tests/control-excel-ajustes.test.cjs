"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { calcular, sumar, parsear } = require("../views/control-excel-ajustes.js");

const actual = Object.freeze({ maximo: 60.05, minimo: -100.3, ingresos: 450 });
const ingreso = (fila, importe, extra) => ({ fila, importe, label: "Ingreso sintético", ...extra });

test("La fila 106 conserva el máximo y la 107 suma al mínimo solo los ingresos 8 y 9 del mes", () => {
  const modelo = calcular(actual, [ingreso(9, 0.2), ingreso(7, 11), ingreso(8, 0.1), ingreso(10, 23)]);
  assert.equal(modelo.maximo, actual.maximo);
  assert.equal(modelo.minimo, -100);
  assert.equal(modelo.ajuste, 0.3);
  assert.deepEqual(modelo.componentes.map(p => [p.fila, p.importe, p.estado]), [[8, 0.1, "ok"], [9, 0.2, "ok"]]);
});

test("Nombre, posición, gastos, filas personalizadas y asignaciones personales no acreditan una fila técnica", () => {
  const modelo = calcular(actual, [
    ingreso("8", 10, { label: "Fila 8" }), ingreso(null, 30, { key: "9" }),
    ingreso(8, 40, { custom: true }), ingreso(9, 50, { personalAllowance: true }),
    ingreso(8, 60, { kind: "expense" }),
  ]);
  assert.deepEqual(modelo.componentes.map(p => p.estado), ["ausente", "ausente"]);
  assert.equal(modelo.ajuste, null);
  assert.equal(modelo.minimo, null);
  assert.equal(modelo.maximo, actual.maximo);
});

test("Un importe cero es válido y uno ausente o inválido deja la 107 pendiente", () => {
  for (const importe of [null, undefined, "", NaN, Infinity]) {
    const modelo = calcular(actual, [ingreso(8, 0), ingreso(9, importe)]);
    assert.deepEqual(modelo.componentes.map(p => p.estado), ["ok", "sin-importe"]);
    assert.equal(modelo.minimo, null);
    assert.equal(modelo.maximo, actual.maximo);
  }
  assert.equal(calcular(actual, [ingreso(8, 0), ingreso(9, 0)]).minimo, actual.minimo);
  assert.equal(calcular({ maximo: 0 }, [ingreso(8, 0), ingreso(9, 0)]).minimo, null);
  assert.equal(calcular({ minimo: 0 }, [ingreso(8, -8), ingreso(9, 0)]).minimo, -8);
});

test("No selecciona una candidata entre filas o identificadores duplicados", () => {
  const ingresos = [ingreso(8, 1), ingreso(8, 2), ingreso(9, 3)];
  for (const orden of [ingresos, ingresos.slice().reverse()]) {
    const modelo = calcular(actual, orden);
    assert.equal(modelo.componentes[0].estado, "duplicada");
    assert.equal(modelo.componentes[0].importe, null);
    assert.equal(modelo.ajuste, null);
    assert.equal(modelo.minimo, null);
  }
  const repetidas = calcular(actual, [ingreso(8, 1, { key: "a" }), ingreso(9, 2, { key: "a" })]);
  assert.deepEqual(repetidas.componentes.map(p => p.estado), ["duplicada", "duplicada"]);
});

test("La consulta temporal completa una ausencia sin sustituir el cero guardado ni alterar el plan", () => {
  const ingresos = Object.freeze([Object.freeze(ingreso(8, 0))]);
  const modelo = calcular(actual, ingresos, Object.freeze({ 8: 25, 9: -0.02 }));
  assert.deepEqual(modelo.componentes.map(p => [p.estado, p.manual, p.importe]),
    [["ok", false, 0], ["ausente", true, -0.02]]);
  assert.equal(modelo.minimo, -100.32);
  assert.equal(calcular(actual, ingresos).minimo, null);
  assert.equal(calcular(actual, ingresos, { 9: 0 }).minimo, actual.minimo);
});

test("La suma trabaja en céntimos y no convierte ausencia o desbordamiento en un saldo", () => {
  assert.equal(sumar(0.1, 0.2, -0.3), 0);
  assert.equal(sumar(1.005, -0.005), 1);
  assert.equal(sumar(1e-8), 0);
  for (const invalido of [undefined, null, "", Infinity, NaN, Number.MAX_SAFE_INTEGER]) {
    assert.equal(sumar(0, invalido), null);
  }
  assert.equal(sumar(50000000000000, 50000000000000), null);
  assert.equal(sumar(), null);
});

test("El formato temporal admite signo, coma decimal y punto de millares hasta doce cifras", () => {
  assert.equal(parsear(" +1.245,3 "), 1245.3);
  assert.equal(parsear("-0,01"), -0.01);
  assert.equal(parsear("-0"), 0);
  assert.equal(parsear("999.999.999.999,99"), 999999999999.99);
  for (const invalido of [undefined, null, "", " ", "12.5", "1.25,4", "1,002", "2e3", "1000000000000", "7 €"]) {
    assert.equal(parsear(invalido), null);
  }
});
