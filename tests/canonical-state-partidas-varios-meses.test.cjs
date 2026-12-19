// 19/12/2026: una partida personalizada es una fila por mes con el mismo id (Cierre · «Crear partida», Clasificar, la ficha del movimiento).
// canonicalizePayload, que corre en cada carga, deduplicaba solo por id y dejaba un único mes: al recargar se perdían los demás.
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../canonical-state.js");

const fila = (monthKey, plannedValue, extra = {}) => ({ id: "serie-x", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Partida X", monthKey, plannedValue, ...extra });

test("las filas de una misma partida en meses distintos sobreviven a la carga", () => {
  const out = S.canonicalizePayload({ customPlanningRows: [fila("2026-12", 90), fila("2027-01", 90), fila("2027-02", 50)] });
  assert.deepEqual(out.customPlanningRows.map((r) => [r.id, r.monthKey, r.plannedValue]).sort(), [["serie-x", "2026-12", 90], ["serie-x", "2027-01", 90], ["serie-x", "2027-02", 50]]);
});

test("un duplicado del mismo mes se sigue quitando (se queda una fila por id y mes)", () => {
  const out = S.canonicalizePayload({ customPlanningRows: [fila("2026-12", 90), fila("2026-12", 90), fila("2027-01", 90)] });
  assert.equal(out.customPlanningRows.length, 2);
  assert.deepEqual(out.customPlanningRows.map((r) => r.monthKey).sort(), ["2026-12", "2027-01"]);
});

test("cargar dos veces da lo mismo (idempotente) y otra partida con el mismo nombre no se mezcla", () => {
  const entrada = { customPlanningRows: [fila("2026-12", 90), fila("2027-01", 90), { ...fila("2026-12", 90), id: "homonima" }] };
  const una = S.canonicalizePayload(entrada);
  const dos = S.canonicalizePayload(una);
  assert.deepEqual(dos.customPlanningRows, una.customPlanningRows);
  assert.equal(una.customPlanningRows.length, 3);
});
