const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../canonical-ocurrencias.js");

// N167 (16/12/2026): «cayó cerca del día previsto, 3 de 3». Lectura aproximada, no acierto histórico; con menos de dos reales no dice nada.
const item = (date) => ({ date, kind: "outflow", amount: 100 });
const real = (date) => ({ date, amount: 100 });

test("N167: 3 de 3 cerca del día previsto es nivel alto", () => {
  const f = O.fiabilidad(item("2027-01-15"), [real("2026-12-14"), real("2026-11-15"), real("2026-10-16")]);
  assert.deepEqual([f.juzga, f.texto, f.nivel], [true, "3 de 3", "alta"]);
});

test("N167: la tolerancia es de dos días y da la vuelta al fin de mes", () => {
  const f = O.fiabilidad(item("2027-01-30"), [real("2026-12-01"), real("2026-11-28"), real("2026-10-10")]);
  assert.equal(f.cerca, 2); // el 1 queda a 1 día del 30 con la vuelta, el 28 a 2, el 10 lejos
  assert.equal(f.nivel, "media");
});

test("N167: con menos de dos reales no se juzga, y casi ninguno cerca es nivel bajo", () => {
  assert.deepEqual(O.fiabilidad(item("2027-01-15"), [real("2026-12-15")]), { juzga: false, n: 1, cerca: 0, texto: "", nivel: "sin" });
  assert.equal(O.fiabilidad(item("2027-01-15"), []).juzga, false);
  assert.equal(O.fiabilidad(item("2027-01-15"), [real("2026-12-02"), real("2026-11-03"), real("2026-10-15")]).nivel, "baja");
});
