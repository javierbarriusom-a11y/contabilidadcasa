const test = require("node:test");
const assert = require("node:assert/strict");

// H9 (docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md): en el pulso de saldos, un saldo declarado ausente (null, undefined, ""
// o no finito) no es un «0,00 €» declarado. Si hay extracto se usa el extracto; si no, «Sin saldo» (value null). Un 0
// real sigue siendo 0 declarado. Datos sintéticos.

const Pulse = require("../canonical-balance-pulse.js");

const FECHA = "2026-11-30";
const EXTRACTO_ANTERIOR = { value: 321.45, date: "2026-11-20" }; // más antiguo que el declarado: el declarado manda si existe
const NINGUNO = { value: null, date: "", source: "ninguno" };
const DEL_EXTRACTO = { value: 321.45, date: "2026-11-20", source: "extracto" };

const matriz = [
  // [nombre, declarado, sin extracto, con extracto anterior]
  ["número", 1234.5, { value: 1234.5, date: FECHA, source: "declarado" }, { value: 1234.5, date: FECHA, source: "declarado" }],
  ["número negativo", -15.2, { value: -15.2, date: FECHA, source: "declarado" }, { value: -15.2, date: FECHA, source: "declarado" }],
  ["cero real", 0, { value: 0, date: FECHA, source: "declarado" }, { value: 0, date: FECHA, source: "declarado" }],
  ["texto «0»", "0", { value: 0, date: FECHA, source: "declarado" }, { value: 0, date: FECHA, source: "declarado" }],
  ["null", null, NINGUNO, DEL_EXTRACTO],
  ["undefined", undefined, NINGUNO, DEL_EXTRACTO],
  ["cadena vacía", "", NINGUNO, DEL_EXTRACTO],
  ["solo espacios", "  ", NINGUNO, DEL_EXTRACTO],
  ["NaN", NaN, NINGUNO, DEL_EXTRACTO],
  ["Infinity", Infinity, NINGUNO, DEL_EXTRACTO],
  ["texto no numérico", "abc", NINGUNO, DEL_EXTRACTO],
];

for (const [nombre, value, sinExtracto, conExtracto] of matriz) {
  test(`H9 · declarado ${nombre}, sin extracto`, () => {
    assert.deepEqual(Pulse.knownBalance({ declared: { value, date: FECHA }, statement: null }), sinExtracto);
  });
  test(`H9 · declarado ${nombre}, con extracto anterior`, () => {
    assert.deepEqual(Pulse.knownBalance({ declared: { value, date: FECHA }, statement: EXTRACTO_ANTERIOR }), conExtracto);
  });
}

test("H9 · un extracto más reciente gana siempre, haya declarado o no", () => {
  const reciente = { value: 50, date: "2026-12-05" };
  for (const value of [1234.5, 0, null, undefined, "", NaN]) {
    assert.deepEqual(Pulse.knownBalance({ declared: { value, date: FECHA }, statement: reciente }), { value: 50, date: "2026-12-05", source: "extracto" });
  }
});

test("H9 · cero frente a ausente: 0 es un saldo; null no", () => {
  const cero = Pulse.knownBalance({ declared: { value: 0, date: FECHA }, statement: null });
  const ausente = Pulse.knownBalance({ declared: { value: null, date: FECHA }, statement: null });
  assert.equal(cero.value, 0);
  assert.equal(cero.source, "declarado");
  assert.equal(ausente.value, null);
  assert.equal(ausente.source, "ninguno");
  assert.notDeepEqual(cero, ausente);
});

test("H9 · sin declarado (objeto ausente) y sin extracto: «ninguno»", () => {
  assert.deepEqual(Pulse.knownBalance({ declared: undefined, statement: null }), NINGUNO);
  assert.deepEqual(Pulse.knownBalance({ declared: null, statement: EXTRACTO_ANTERIOR }), DEL_EXTRACTO);
});
