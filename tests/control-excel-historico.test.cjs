"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { comparar } = require("../views/control-excel-historico.js");
const actual = Object.freeze({ resultado: 10.1, maximo: 50.03, minimo: -70.01, minimoAjustado: 999 });
const referencias = Object.freeze({ resultado: 10.11, maximo: 40, minimo: -100 });

test("Histórico · usa plan menos referencia y la apertura solo en los extremos sin ajustar", () => {
  const filas = comparar(actual, -10.03, referencias);
  assert.deepEqual(filas.map(f => f.valor), [10.1, 40, -80.04]);
  assert.deepEqual(filas.map(f => f.diferencia), [-0.01, 0, 19.96]);
});

test("Histórico · el resultado es independiente de la apertura y cero no es ausencia", () => {
  assert.deepEqual(comparar(actual, null, referencias).map(f => f.diferencia), [-0.01, null, null]);
  assert.deepEqual(comparar(actual, 0, { maximo: 0 }).map(f => f.diferencia), [null, 50.03, null]);
  assert.deepEqual(comparar(actual, 0, {}).map(f => f.diferencia), [null, null, null]);
});

test("Histórico · importes no finitos o desbordados no producen diferencias falsas", () => {
  assert.deepEqual(comparar(actual, Number.MAX_VALUE, { ...referencias, resultado: NaN }).map(f => f.diferencia), [null, null, null]);
});

test("Histórico · la consulta no escribe ni lee la simulación o la referencia congelada", () => {
  const codigo = fs.readFileSync(require.resolve("../views/control-excel-historico.js"), "utf8");
  assert.doesNotMatch(codigo, /localStorage|sessionStorage|fetch\(|save\w*\(|setItem\(|previsionControlReferencia|lastPlannedSimulation/);
  assert.match(codigo, /inputmode="decimal" autocomplete="off"/);
});
