// D-N76 (6/12/2026): «¿Me fío?» y «Ajustar 12 meses» (N56) con el mes TÍPICO (la mediana), y el ajuste frente a lo previsto de aquí en
// adelante. El caso del hogar: un cobro mensual con una extra de dos veces al año clasificada en su misma partida. Con la media, la extra
// se repartía en todos los meses y «Ajustar 12 meses» la sumaba a cada uno; como el plan pasado no cambiaba, seguía proponiéndolo.
// Cifras INVENTADAS (el repositorio es público): 500 € al mes y una extra de 700 €.
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../canonical-forecast-contrast.js");

const MESES = ["2026-09", "2026-10", "2026-11"];
const plan = (value) => Object.fromEntries(MESES.map((m) => [m, value]));
const doce = (value) => Array.from({ length: 12 }, () => value);
// Septiembre y octubre, 500; noviembre, 500 y la extra de 700 en la misma partida.
const conExtra = (key) => [
  { key, monthKey: "2026-09", amount: 500, day: 2 },
  { key, monthKey: "2026-10", amount: 500, day: 2 },
  { key, monthKey: "2026-11", amount: 500, day: 2 },
  { key, monthKey: "2026-11", amount: 700, day: 2 },
];

test("D-N76 · una extra en la misma partida no mueve el mes típico: el plan de 500 cuadra (con la media salía +233)", () => {
  const r = C.contrast({ months: MESES, rows: [{ key: "alquiler", label: "Alquiler ficticio", kind: "income", planned: plan(500), future: doce(500), next: { amount: 500, day: 2 } }], observed: conExtra("alquiler") });
  const row = r.rows[0];
  assert.equal(row.observedAvg, 733.33, "la media sigue ahí (para la cobertura), pero no decide");
  assert.equal(row.observedTypical, 500);
  assert.equal(row.amount.verdict, "cuadra");
  assert.equal(row.amount.gap, 0);
  assert.equal(row.ajuste, null, "nada que ajustar");
  assert.equal(row.revisar, false);
});

test("D-N76 · si lo previsto de aquí en adelante ya lleva la extra repartida, «Ajustar» propone volver al mes típico", () => {
  // El plan pasado era 500 (cuadra), pero los próximos 12 meses quedaron en 733,33 (lo que hacía el ajuste con la media).
  const r = C.contrast({ months: MESES, rows: [{ key: "alquiler", label: "Alquiler ficticio", kind: "income", planned: plan(500), future: doce(733.33), next: { amount: 733.33, day: 2 } }], observed: conExtra("alquiler") });
  const row = r.rows[0];
  assert.equal(row.amount.verdict, "cuadra", "el plan de los meses pasados no se apartó");
  assert.deepEqual(row.ajuste, { futuroTipico: 733.33, real: 500, delta: -233.33 });
  assert.equal(row.revisar, true, "sale en «a revisar» aunque lo pasado cuadre");
});

test("D-N76 · aplicado una vez, deja de proponerlo: no se puede sumar dos veces", () => {
  const r = C.contrast({ months: MESES, rows: [{ key: "alquiler", label: "Alquiler ficticio", kind: "income", planned: plan(500), future: doce(500), next: { amount: 500, day: 2 } }], observed: conExtra("alquiler") });
  assert.equal(r.rows[0].ajuste, null);
  // Con la media de antes: plan pasado 500 frente a 733,33 real → +233,33 una y otra vez, por mucho que lo futuro ya fuera 733,33.
  const conFuturoYaSubido = C.contrast({ months: MESES, rows: [{ key: "alquiler", label: "A", kind: "income", planned: plan(500), future: doce(733.33), next: { amount: 733.33 } }], observed: conExtra("alquiler") });
  assert.ok(conFuturoYaSubido.rows[0].ajuste.delta < 0, "propone bajar, nunca volver a subir");
});

test("D-N76 · una partida de extras (dos meses al año) nunca recibe la propuesta de borrar su extra", () => {
  const futuro = doce(0);
  futuro[6] = 700;
  futuro[11] = 700;
  const observed = [{ key: "extra", monthKey: "2026-11", amount: 700, day: 2 }];
  const r = C.contrast({ months: MESES, rows: [{ key: "extra", label: "Extra ficticia", kind: "income", planned: plan(0), future: futuro, next: { amount: 0 } }], observed });
  const row = r.rows[0];
  assert.equal(row.observedTypical, 0, "llega en uno de tres meses: el mes típico es 0");
  assert.equal(row.ajuste, null);
  assert.equal(row.amount.verdict, "cuadra", "una extra suelta no es «al mes y el plan no lo cuenta»");
});

test("D-N76 · el ajuste conserva las extras del plan: suma la diferencia del mes típico a cada mes", () => {
  const futuro = doce(2000);
  futuro[11] = 4000; // una paga extra prevista
  const observed = MESES.map((m) => ({ key: "nomina", monthKey: m, amount: 1900, day: 28 }));
  const r = C.contrast({ months: MESES, rows: [{ key: "nomina", label: "Nómina ficticia", kind: "income", planned: plan(2000), future: futuro, next: { amount: 2000, day: 28 } }], observed });
  assert.deepEqual(r.rows[0].ajuste, { futuroTipico: 2000, real: 1900, delta: -100 });
  assert.deepEqual([r.rows[0].amount.verdict, r.rows[0].amount.gap], ["desviado", -100]);
});

test("D-N76 · ajusteFuturo: sin historia suficiente, sin previsto o con una diferencia pequeña, nada", () => {
  assert.equal(C.ajusteFuturo(500, doce(600), 1), null, "un solo mes con movimiento");
  assert.equal(C.ajusteFuturo(500, doce(0), 3), null, "sin previsto");
  assert.equal(C.ajusteFuturo(0, doce(600), 3), null, "sin real típico");
  assert.equal(C.ajusteFuturo(500, doce(510), 3), null, "10 € de 510: por debajo del 5 % y de 20 €");
  assert.deepEqual(C.ajusteFuturo(500, doce(600), 3), { futuroTipico: 600, real: 500, delta: -100 });
});
