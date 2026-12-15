// 15/12/2026 (aviso del hogar: «¿por qué no puedo cerrar agosto?») · cerrar tarde un mes atrasado no se compara con la foto de deuda de un cierre POSTERIOR.
// Antes: la tarea «El capital de deuda no cuadra con el cierre de nov 26» (deuda de hoy − foto de noviembre) bloqueaba los pasos 3 y 4 de agosto y solo se
// quitaba volviendo la deuda al valor de noviembre. Además, un cierre tardío pisaba la foto con el mes más viejo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("Cierre: en un mes atrasado no se añade la tarea de capital de deuda contra el último cierre", () => {
  assert.match(read("views/cierre.js"), /debtCuadre\.status === "descuadra" && !target\.late/);
});

test("un cierre tardío no pisa la foto de deuda de un cierre posterior", () => {
  assert.match(read("app.js"), /if \(!\(\(loadDebtCapitalSnapshotAtClose\(\)\?\.monthKey \|\| ""\) > month\)\) saveDebtCapitalSnapshotAtClose\(/);
  const guard = (prev, month) => !((prev || "") > month); // la misma comparación, sobre claves AAAA-MM
  assert.equal(guard("2026-11", "2026-08"), false);
  assert.equal(guard("2026-11", "2026-12"), true);
  assert.equal(guard("", "2026-08"), true);
});

test("el cierre histórico no cuenta como «último cierre» para «qué cambió» (usa el motivo, que sobrevive a la recarga desde la nube)", () => {
  assert.match(read("app.js"), /isClosedMonthKey\(item\.monthKey\) && !String\(item\.reason \|\| ""\)\.startsWith\("Histórico aceptado como cierto"\)/);
});
