// N90 (D-N81, 8/12/2026, arreglo E1 de H7): la previsión dice de cuándo es. Solo lee: ninguna cifra cambia.
// H7 (docs/DIAGNOSTICO_PREVISION_2026-12-08.md): el «momento más justo» caía hoy porque hoy es día 8 y los pagos sin día conocido se ponen
// el 8 por convención; y con el saldo de hoy y el extracto de días atrás, un pago de hoy que ya se cobró se restaba dos veces.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const O = require("../canonical-ocurrencias.js");

const alisado = (amount) => ({ kind: "outflow", amount, source: "estimación alisada 1-15", confidence: "estimated", label: "Pago" });
const rows = [
  { date: "2026-12-08", events: [alisado(104), alisado(145), { kind: "outflow", amount: 50, source: "día aprendido", confidence: "observed" }, { kind: "income", amount: 800, confidence: "observed" }] },
  { date: "2026-12-31", events: [{ kind: "outflow", amount: 65, source: "día de cargo indicado", confidence: "declared" }] },
];

test("dice desde qué saldo y qué extracto parte, y cuántos días tiene el extracto", () => {
  const a = O.anclaje(rows, { today: "2026-12-08", balanceDate: "2026-12-08", lastMovement: "2026-12-02", fecha: "2026-12-31" });
  assert.equal(a.saldo, "2026-12-08");
  assert.equal(a.extracto, "2026-12-02");
  assert.equal(a.diasExtracto, 6);
});

test("los pagos puestos el día 8 por convención en el día que se explica (no los de día conocido ni los cobros)", () => {
  const a = O.anclaje(rows, { today: "2026-12-08", balanceDate: "2026-12-08", lastMovement: "2026-12-02", fecha: "2026-12-08" });
  assert.deepEqual(a.dia8, { n: 2, importe: 249 });
  assert.deepEqual(O.anclaje(rows, { today: "2026-12-08", fecha: "2026-12-31" }).dia8, { n: 0, importe: 0 });
});

test("con el extracto anterior a hoy, los pagos estimados de hoy pueden estar ya cobrados; con el extracto de hoy, no", () => {
  assert.deepEqual(O.anclaje(rows, { today: "2026-12-08", balanceDate: "2026-12-08", lastMovement: "2026-12-02" }).hoy, { n: 2, importe: 249 });
  assert.deepEqual(O.anclaje(rows, { today: "2026-12-08", balanceDate: "2026-12-08", lastMovement: "2026-12-08" }).hoy, { n: 0, importe: 0 });
});

test("sin datos no inventa: saldo y extracto a null, sin avisos", () => {
  const a = O.anclaje([], { today: "2026-12-08" });
  assert.equal(a.saldo, null);
  assert.equal(a.extracto, null);
  assert.equal(a.diasExtracto, null);
  assert.equal(a.dia8.n + a.hoy.n, 0);
});

test("la vista la pinta en el punto más bajo y en la Agenda, como nota (sin cambiar cifras) y solo avisa del doble descuento si el saldo es más reciente que el extracto", () => {
  const vista = fs.readFileSync(path.join(__dirname, "..", "views/prevision-v2.js"), "utf8");
  assert.match(vista, /previsionV2AnclajeHtml\(tramo, low\.date, today, "el punto más bajo"\)/);
  assert.match(vista, /previsionV2AnclajeHtml\(rows, datos\.masJusto\?\.date \|\| "", today, "el momento más justo"\)/);
  assert.match(vista, /a\.saldo > a\.extracto/);
  assert.match(vista, /if \(!a\.dia8\.n && !doble && !\(a\.diasExtracto >= 7\)\) return "";/, "solo sale si hay algo que avisar");
  assert.match(vista, /data-prevision-anclaje/);
});
