"use strict";
// Integridad de la importación · diagnóstico (22/12/2026, docs/IMPORTACION_IDENTIDAD_DIAGNOSTICO.md). Fija qué cargos distintos se confunden HOY al
// fusionar extractos. Describe el comportamiento actual, no lo aprueba: al corregirlo, estas pruebas tendrán que cambiar. Movimientos INVENTADOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const Ledger = require("../canonical-ledger.js");

const codigo = codigoApp();
const entre = (desde, hasta) => {
  const i = codigo.indexOf(desde);
  const j = codigo.indexOf(hasta, i);
  assert.ok(i >= 0 && j > i, desde);
  return codigo.slice(i, j);
};
const app = vm.createContext({
  round2: (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100,
  normalizedText: (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(),
  daysBetweenIsoDates: (a, b) => Math.abs((new Date(a) - new Date(b)) / 86400000),
  DATOS_IMPORTAR_DUPLICATE_WINDOW_DAYS: 7,
});
vm.runInContext(entre("function transactionIdentity(", "function refreshMovementRollups("), app);
vm.runInContext(entre("function datosImportarDuplicateCandidates(", "// Estado de un movimiento antes de que el usuario decida nada"), app);
const fusionar = (guardados, nuevos) => JSON.parse(JSON.stringify(app.mergeTransactions(guardados, nuevos)));
const candidatos = (nuevo, guardados) => app.datosImportarDuplicateCandidates(nuevo, guardados, 7, {
  existingIdentities: new Set(guardados.map(app.transactionIdentity)), fileIdentities: new Set([app.transactionIdentity(nuevo)]) }).length;

const cargo = (extra = {}) => ({ date: "2027-01-05", month: "2027-01", movement: "RECIBO FICTICIO", details: "", amount: -50, balance: null, ...extra });
const suma = (filas) => filas.reduce((n, f) => n + f.amount, 0);

// [caso, A, B, filas que quedan]. Son siempre dos cargos distintos: lo correcto sería 2.
const CASOS = [
  ["bancos distintos, sin saldo", { account: "Banco A" }, { account: "Banco B" }, 1],
  ["bancos distintos, saldo igual y conocido", { account: "Banco A", balance: 100 }, { account: "Banco B", balance: 100 }, 1],
  ["bancos distintos, saldo cero en los dos", { account: "Banco A", balance: 0 }, { account: "Banco B", balance: 0 }, 1],
  ["bancos distintos, saldos distintos", { account: "Banco A", balance: 100 }, { account: "Banco B", balance: 200 }, 2],
  ["bancos distintos, uno sin saldo y otro a cero", { account: "Banco A" }, { account: "Banco B", balance: 0 }, 2],
  ["dos cuentas del mismo banco, sin saldo", { account: "Banco A", accountId: "a-1" }, { account: "Banco A", accountId: "a-2" }, 1],
  ["una cuenta conocida y otra ausente, sin saldo", { account: "Banco A" }, {}, 1],
  ["misma cuenta, dos cargos legítimos idénticos, sin saldo", { account: "Banco A", statementOrder: 1 }, { account: "Banco A", statementOrder: 2 }, 1],
  ["misma cuenta, dos cargos legítimos idénticos, mismo saldo conocido", { account: "Banco A", balance: 100, statementOrder: 1 }, { account: "Banco A", balance: 100, statementOrder: 2 }, 1],
  ["misma cuenta, dos cargos legítimos idénticos, saldos distintos", { account: "Banco A", balance: 100 }, { account: "Banco A", balance: 50 }, 2],
];
for (const [nombre, a, b, quedan] of CASOS) {
  test(`${nombre}: quedan ${quedan} de 2, en los dos órdenes y en uno o dos lotes`, () => {
    const [A, B] = [cargo(a), cargo(b)];
    for (const [x, y] of [[A, B], [B, A]]) {
      for (const filas of [fusionar([], [x, y]), fusionar(fusionar([], [x]), [y])]) {
        assert.equal(filas.length, quedan);
        assert.equal(suma(filas), quedan * -50);
        if (quedan === 1) assert.deepEqual(filas[0], y, "sobrevive el último que llega, con su cuenta");
      }
      // La pantalla de duplicados no pregunta: lo da por ya guardado.
      if (quedan === 1) assert.equal(candidatos(y, [x]), 0);
    }
  });
}

test("reimportar el mismo extracto no duplica nada: es lo que cualquier corrección tiene que conservar", () => {
  const extracto = [cargo({ account: "Banco A", balance: 100 }), cargo({ account: "Banco A", movement: "OTRO", balance: 50 }), cargo({ account: "Banco A", movement: "SIN SALDO" })];
  assert.equal(fusionar(extracto, extracto).length, 3);
});

test("añadir solo la cuenta a la clave no basta: separa bancos, pero duplica lo guardado sin cuenta y sigue uniendo dos cargos idénticos", () => {
  const conCuenta = (f) => `${f.account || ""}|${app.transactionIdentity(f)}`;
  const claves = (...filas) => new Set(filas.map(conCuenta)).size;
  assert.equal(claves(cargo({ account: "Banco A" }), cargo({ account: "Banco B" })), 2);
  assert.equal(claves(cargo(), cargo({ account: "Banco A" })), 2, "el mismo cargo guardado antes sin cuenta entraría otra vez");
  assert.equal(claves(cargo({ account: "Banco A", statementOrder: 1 }), cargo({ account: "Banco A", statementOrder: 2 })), 1);
});

test("el libro sí separa cuentas, pero aparta el segundo cargo idéntico de la misma cuenta y no lo suma en la conciliación", () => {
  const libro = (filas) => Ledger.buildLedgerSnapshot({ transactions: filas });
  const dosCuentas = libro([cargo({ accountId: "a" }), cargo({ accountId: "b" })]);
  assert.equal(dosCuentas.entries.filter((e) => e.duplicateOf).length, 0);
  assert.equal(dosCuentas.reconciliation.months[0].bankExpense, 100);
  const misma = libro([cargo({ accountId: "a" }), cargo({ accountId: "a" })]);
  assert.equal(misma.entries.filter((e) => e.duplicateOf).length, 1);
  assert.equal(misma.reconciliation.months[0].bankExpense, 50);
});
