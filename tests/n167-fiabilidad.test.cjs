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

test("N167: solo juzga lo que cae una vez al mes en meses seguidos, y el 31 vale como fin de un mes corto", () => {
  assert.equal(O.fiabilidad(item("2027-12-15"), [real("2027-09-15"), real("2027-03-15"), real("2026-09-15")]).juzga, false, "semestral");
  assert.equal(O.fiabilidad(item("2027-01-15"), [real("2026-12-22"), real("2026-12-20"), real("2026-12-18")]).juzga, false, "varios en un mes");
  assert.equal(O.fiabilidad(item("2027-01-15"), [real("2026-12-15"), real("2026-10-15")]).juzga, false, "falta un mes");
  assert.equal(O.fiabilidad(item("2027-02-28"), [real("2027-01-31"), real("2026-12-30"), real("2026-11-30")]).texto, "3 de 3");
  assert.equal(O.fiabilidad(item("2027-02-15"), [real("2027-01-15"), real("2026-12-15")]).texto, "2 de 2", "el cambio de año es seguido");
});

test("N167: el cambio de mes cuenta días de calendario, con meses de 28, 29, 30 y 31 días y en los dos sentidos", () => {
  const cerca = (previsto, ...fechas) => O.fiabilidad(item(previsto), fechas.map(real)).cerca;
  // Los dos casos de la revisión de Codex.
  assert.equal(cerca("2026-10-01", "2026-08-29", "2026-07-29"), 0, "del 29 al 1 hay tres días en un mes de 31");
  assert.equal(cerca("2026-02-28", "2026-01-01", "2025-12-01"), 2, "del último día al primero hay uno");
  // Previsto a primeros, real a finales: a 2 días sí, a 3 no.
  assert.equal(cerca("2027-02-01", "2027-01-30", "2026-12-30"), 2, "31 días: 30 → 1 son dos");
  assert.equal(cerca("2027-02-01", "2027-01-29", "2026-12-29"), 0, "31 días: 29 → 1 son tres, aunque febrero sea corto");
  assert.equal(cerca("2026-07-01", "2026-06-29", "2026-05-30"), 2, "30 días: 29 → 1 son dos");
  assert.equal(cerca("2026-07-01", "2026-06-28", "2026-05-29"), 0, "30 días: 28 → 1 son tres");
  assert.equal(cerca("2027-03-01", "2027-02-27", "2027-01-30"), 2, "28 días: 27 → 1 son dos");
  assert.equal(cerca("2027-03-01", "2027-02-26", "2027-01-29"), 0, "28 días: 26 → 1 son tres");
  assert.equal(cerca("2028-03-01", "2028-02-28", "2028-01-30"), 2, "29 días: 28 → 1 son dos");
  assert.equal(cerca("2028-03-01", "2028-02-27", "2028-01-29"), 0, "29 días: 27 → 1 son tres");
  // Previsto a finales, real a primeros.
  assert.equal(cerca("2027-01-31", "2026-12-02", "2026-11-02"), 2, "31 → 2 son dos");
  assert.equal(cerca("2027-01-31", "2026-12-03", "2026-11-03"), 0, "31 → 3 son tres");
  assert.equal(cerca("2028-02-29", "2028-01-02", "2027-12-02"), 2, "29 de febrero es fin de mes");
  assert.equal(cerca("2028-02-28", "2028-01-31", "2027-12-31"), 0, "28 de un febrero bisiesto no es fin de mes");
  // Fin de mes frente a fin de mes corto.
  assert.equal(cerca("2027-03-31", "2027-02-28", "2027-01-31"), 2);
  assert.equal(cerca("2027-04-30", "2027-03-31", "2027-02-28"), 2);
});
