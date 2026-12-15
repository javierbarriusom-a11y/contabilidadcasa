// N141 (15/12/2026; solo con ?v3=1) · el motor puro: papeles de columna de una lectura y comparación con el último extracto de la cuenta.
const test = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../canonical-statement-profiles.js");

const leer = (csv) => engine.analyze(Buffer.from(csv));
const COMPLETO = "Fecha;Fecha valor;Concepto;Importe;Saldo\n03/04/2026;04/04/2026;RECIBO;-10,00;90,00\n05/06/2026;05/06/2026;NOMINA;1.000,00;1.090,00\n";

test("roleSignature: papeles ordenados y sin repetir; vacío si no se leyó", () => {
  const roles = engine.roleSignature(leer(COMPLETO));
  assert.deepEqual(roles, ["amount", "balance", "date", "movement", "valueDate"]);
  assert.deepEqual(engine.roleSignature(null), []);
  assert.deepEqual(engine.roleSignature(leer("nada\nque\nleer")), []);
});

test("compareToPrevious: primero / igual / distinto con lo que falta", () => {
  const ahora = leer(COMPLETO);
  assert.equal(engine.compareToPrevious(undefined, ahora).estado, "primero");
  assert.equal(engine.compareToPrevious([], ahora).estado, "primero");
  assert.equal(engine.compareToPrevious(engine.roleSignature(ahora), ahora).estado, "igual");
  const sinValor = leer("Fecha;Concepto;Importe;Saldo\n03/04/2026;RECIBO;-10,00;90,00\n");
  const cmp = engine.compareToPrevious(engine.roleSignature(ahora), sinValor);
  assert.equal(cmp.estado, "distinto");
  assert.deepEqual(cmp.faltan, ["valueDate"]);
  assert.deepEqual(cmp.nuevas, []);
});

test("comparar por papeles, no por nombres: cabeceras renombradas con los mismos papeles siguen siendo «igual»", () => {
  const renombrado = leer("Fecha operación;Fecha valor;Descripción;Importe (EUR);Saldo\n03/04/2026;04/04/2026;RECIBO;-10,00;90,00\n05/06/2026;05/06/2026;NOMINA;1.000,00;1.090,00\n");
  assert.equal(engine.compareToPrevious(engine.roleSignature(leer(COMPLETO)), renombrado).estado, "igual");
});
