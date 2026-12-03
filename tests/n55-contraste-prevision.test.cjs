// N55 (3/12/2026, docs/PREVISION_FIABLE_2026-12-03.md) · «¿Me fío de la previsión?». Datos FICTICIOS.
// 1) Caracteriza el fallo que vio el hogar («siempre salen los mismos importes aunque suba extractos»): en las fechas de los cobros, la
//    regla de la casa manda sobre el movimiento observado, y un mes futuro nunca tiene movimientos. No se cambia aquí (D-N70 b).
// 2) El motor del contraste (canonical-forecast-contrast.js): plan frente a extractos en los mismos meses, día optimista o prudente.
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../canonical-timing.js");
const C = require("../canonical-forecast-contrast.js");

function timing(transactions) {
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return T.createTimingEngine({
    displayLabelForRow: (row) => row.label,
    normalizedText: (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""),
    dateFromMonthKey: (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1, 12),
    monthEndDate: (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0, 12),
    lastBusinessDayOfMonth: (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0, 12),
    isoLocalDate: (d) => iso(d instanceof Date ? d : new Date(d)),
    localDateFromIso: (v) => (v ? new Date(`${String(v).slice(0, 10)}T12:00:00`) : null),
    shortDate: (d) => iso(d),
    dateWithMonthLabel: (d, day) => `${day}`,
    transactions: () => transactions,
  });
}

test("N55 · caracterización: la regla del local (día 1) manda aunque el extracto diga otro día, también en su mismo mes", () => {
  const tx = [{ month: "2026-11", date: "2026-11-04", amount: 800, movement: "TRANSFER INMEDIATA ALQUILER LOCAL" }];
  const engine = timing(tx);
  const row = { label: "Local" };
  assert.equal(engine.incomeTimingForRow(row, { key: "2026-11" }, 800).day, 1, "noviembre: el extracto dice 4, la regla pone 1");
  assert.equal(engine.incomeTimingForRow(row, { key: "2026-12" }, 800).day, 1, "diciembre: sin extracto, la regla");
});

test("N55 · caracterización: un cobro sin regla toma el día observado solo en su mes; el mes que viene vuelve al día 8 estimado", () => {
  const tx = ["2026-09-27", "2026-10-28", "2026-11-27"].map((date) => ({ month: date.slice(0, 7), date, amount: 1200, movement: "NOMINA EMPRESA" }));
  const engine = timing(tx);
  const row = { label: "Nómina otra" };
  assert.equal(engine.incomeTimingForRow(row, { key: "2026-11" }, 1200).day, 27);
  const dic = engine.incomeTimingForRow(row, { key: "2027-01" }, 1200);
  assert.equal(dic.day, 8, "lo observado tres meses seguidos no pasa al mes siguiente");
  assert.equal(dic.confidence, "estimated");
});

test("N55 · caracterización: en diciembre, lo que se llame «extra» va al día 15 aunque llegue otro día", () => {
  const tx = [{ month: "2026-12", date: "2026-12-20", amount: 1800, movement: "NOMINA PAGA EXTRA" }];
  assert.equal(timing(tx).incomeTimingForRow({ label: "Paga extra" }, { key: "2026-12" }, 1800).day, 15);
});

const MESES = ["2026-09", "2026-10", "2026-11"];
const plan = (v) => Object.fromEntries(MESES.map((m) => [m, v]));

test("N55 · un cobro que llega menos y más tarde de lo que el plan cuenta: importe y día optimistas", () => {
  const observed = [["2026-09", 27], ["2026-10", 28], ["2026-11", 28]].map(([m, d]) => ({ key: "nomina", monthKey: m, amount: 1900, day: d }));
  const r = C.contrast({ months: MESES, rows: [{ key: "nomina", label: "Nómina", kind: "income", planned: plan(2000), next: { amount: 2000, day: 25, confidence: "rule" } }], observed });
  const row = r.rows[0];
  assert.equal(r.gate.ok, true);
  assert.deepEqual([row.amount.verdict, row.amount.direction, row.amount.gap], ["desviado", "optimista", -100]);
  assert.deepEqual(row.day, { verdict: "optimista", days: 2 });
  assert.deepEqual(row.days, { earliest: 27, latest: 28, typical: 28 });
  assert.equal(row.revisar, true);
  assert.equal(r.summary.efectoCajaMes, -100);
});

test("N55 · la regla prudente (día 25 con cobro el 22) no se marca como error", () => {
  const observed = MESES.map((m) => ({ key: "p2", monthKey: m, amount: 2000, day: 22 }));
  const r = C.contrast({ months: MESES, rows: [{ key: "p2", label: "Nómina", kind: "income", planned: plan(2000), next: { amount: 2000, day: 25 } }], observed });
  assert.deepEqual(r.rows[0].day, { verdict: "prudente", days: 3 });
  assert.equal(r.rows[0].revisar, false);
  assert.equal(r.rows[0].amount.verdict, "cuadra");
});

test("N55 · la paga extra del mes que viene no es un error: se compara plan contra extracto en los mismos meses", () => {
  const observed = MESES.map((m) => ({ key: "p1", monthKey: m, amount: 3000, day: 30 }));
  const r = C.contrast({ months: MESES, rows: [{ key: "p1", label: "Nómina", kind: "income", planned: plan(3000), next: { amount: 4800, day: 31 } }], observed });
  assert.equal(r.rows[0].amount.verdict, "cuadra");
  assert.equal(r.rows[0].revisar, false);
});

test("N55 · un cargo que se cobra antes de lo que cuenta la previsión es optimista; lo que el plan cuenta y no aparece, y lo que aparece sin plan", () => {
  const observed = [
    ...MESES.map((m) => ({ key: "luz", monthKey: m, amount: 80, day: 5 })),
    ...MESES.map((m) => ({ key: "nuevo", monthKey: m, amount: 45, day: 12 })),
    { key: "otro-mes", monthKey: "2026-06", amount: 999, day: 1 },
  ];
  const r = C.contrast({
    months: MESES,
    rows: [
      { key: "luz", label: "Luz", kind: "expense", planned: plan(80), next: { amount: 80, day: 8, confidence: "estimated" } },
      { key: "gimnasio", label: "Gimnasio", kind: "expense", planned: plan(40), next: { amount: 40, day: 8 } },
      { key: "nuevo", label: "Seguro", kind: "expense", planned: plan(0), next: { amount: 0 } },
    ],
    observed,
    unmapped: { expense: 300, count: 6 },
  });
  const by = Object.fromEntries(r.rows.map((row) => [row.key, row]));
  assert.deepEqual(by.luz.day, { verdict: "optimista", days: 3 });
  assert.equal(by.gimnasio.amount.verdict, "no-aparece");
  assert.equal(by.nuevo.amount.verdict, "fuera-del-plan");
  assert.equal(by.nuevo.amount.direction, "optimista");
  assert.equal(r.summary.revisar, 3);
  // Con partida en los tres meses: 80·3 + 45·3 = 375 €; sin partida, 300 €.
  assert.equal(r.unmapped.share, 0.44);
  assert.equal(r.rows.some((row) => row.key === "otro-mes"), false, "lo de fuera de los meses no cuenta");
});

test("N55 · con un solo mes completo no opina; con dos, sí", () => {
  const rows = [{ key: "a", label: "A", kind: "expense", planned: { "2026-11": 50, "2026-10": 50 }, next: { amount: 50, day: 3 } }];
  assert.equal(C.contrast({ months: ["2026-11"], rows, observed: [] }).gate.ok, false);
  assert.equal(C.contrast({ months: ["2026-11"], rows, observed: [] }).rows[0].revisar, false);
  assert.equal(C.contrast({ months: ["2026-10", "2026-11"], rows, observed: [] }).gate.ok, true);
});

test("N55 · el día de un mes es el del movimiento mayor (una devolución pequeña no mueve el día)", () => {
  const observed = [
    { key: "x", monthKey: "2026-10", amount: 500, day: 10 },
    { key: "x", monthKey: "2026-10", amount: 20, day: 2 },
    { key: "x", monthKey: "2026-11", amount: 500, day: 11 },
  ];
  const r = C.contrast({ months: ["2026-10", "2026-11"], rows: [{ key: "x", label: "X", kind: "expense", planned: { "2026-10": 520, "2026-11": 500 }, next: { amount: 500, day: 10 } }], observed });
  assert.deepEqual(r.rows[0].days, { earliest: 10, latest: 11, typical: 10.5 });
});
