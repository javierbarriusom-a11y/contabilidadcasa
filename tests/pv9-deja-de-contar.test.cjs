// PV-9 (24/12/2026) · lo que se sigue cobrando y el plan deja de contar. Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../canonical-forecast-contrast.js");

const MESES = ["2026-09", "2026-10", "2026-11"];
const PROXIMOS = ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06", "2027-07", "2027-08", "2027-09", "2027-10", "2027-11"];
const futuro = (valor) => PROXIMOS.map((key, i) => ({ key, value: valor(i) }));
const cargos = (meses, amount = 62) => meses.map((monthKey) => ({ key: "expense|a", monthKey, amount, day: 5 }));
function fila({ plan = 62, valor = () => 0, observed = cargos(MESES), kind = "expense", ...resto } = {}) {
  const lista = futuro(valor);
  const r = C.contrast({ months: MESES, observed, rows: [{ key: "expense|a", label: "Gimnasio", kind, planned: Object.fromEntries(MESES.map((m) => [m, plan])), future: lista.map((m) => m.value), futuro: lista, ...resto }] });
  return { ...r.rows[0], summary: r.summary };
}

test("el plan deja de contarlo: ya no «Cuadra», se dice desde qué mes y pesa como optimista", () => {
  const r = fila({ valor: (i) => (i < 2 ? 62 : 0) });
  assert.equal(r.amount.verdict, "cuadra", "con los meses pasados cuadraba: ese era el fallo");
  assert.deepEqual(r.deja, { desde: "2027-02", hasta: "2027-11", ya: false, terminado: false });
  assert.equal(r.revisar, true);
  assert.equal(r.peso, 62);
  assert.equal(r.summary.optimistas, 1);
});

test("no se pregunta por un pago de temporada, por uno o dos meses sueltos al final ni por lo que el plan sigue contando", () => {
  assert.equal(fila({ valor: (i) => (i < 3 || i > 10 ? 62 : 0) }).deja, null);
  assert.equal(fila({ valor: (i) => (i < 10 ? 62 : 0) }).deja, null);
  assert.equal(fila({ valor: () => 62 }).deja, null);
  assert.equal(fila({ valor: () => 62 }).revisar, false);
});

test("no se pregunta si el último mes completo no llegó, si solo llegó una vez o si el hogar quitó la partida de ese mes", () => {
  assert.equal(fila({ observed: cargos(["2026-09", "2026-10"]) }).deja, null);
  assert.equal(fila({ observed: cargos(["2026-11"]) }).deja, null);
  const lista = futuro(() => 0);
  lista[0].retirada = true;
  assert.equal(fila({ futuro: lista }).deja, null);
});

test("«Ha terminado» deja de preguntar, también si el plan nunca lo contó, y un cargo de un mes posterior vuelve a preguntar", () => {
  const r = fila({ terminado: "2026-12" });
  assert.equal(r.deja.terminado, true);
  assert.equal(r.revisar, false);
  assert.equal(r.summary.optimistas, 0);
  assert.equal(fila({ plan: 0, terminado: "2026-12" }).revisar, false);
  assert.equal(fila({ plan: 100, terminado: "2026-12" }).revisar, true, "otro desvío de la misma partida se sigue diciendo");
  assert.equal(fila({ terminado: "2026-10" }).deja.terminado, false);
  assert.equal(fila({ terminado: "cualquier cosa" }).deja.terminado, false);
});

test("sin los meses que vienen (una cuota de Deuda) no dice nada", () => {
  assert.equal(fila({ futuro: [] }).deja, null);
});

test("fuera del plan en el pasado y ya contado de aquí en adelante, o terminado: no queda por revisar ni suma al desvío", () => {
  const ya = fila({ plan: 0, valor: () => 62 });
  assert.equal(ya.resuelto, true);
  assert.equal(ya.revisar, false);
  assert.deepEqual([ya.summary.optimistas, ya.summary.efectoCajaMes], [0, 0]);
  assert.equal(fila({ plan: 0, terminado: "2026-12" }).summary.efectoCajaMes, 0);
  const no = fila({ plan: 0 });
  assert.deepEqual([no.resuelto, no.revisar, no.summary.efectoCajaMes], [false, true, -62]);
  assert.equal(fila({ plan: 0, valor: (i) => (i === 0 ? 62 : i === 11 ? 62 : 0) }).resuelto, false, "dos meses sueltos no lo cubren");
  assert.equal(fila({ plan: 0, valor: () => 20 }).resuelto, false, "con otro importe se sigue diciendo");
});
