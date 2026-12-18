const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const O = require("../canonical-ocurrencias.js");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const miembros = require("./helpers/miembros.cjs");

// PV-1 (18/12/2026; D-PV b, d, e «sí»): mover una ocurrencia a otro día SOLO ESTA VEZ. Generaliza el aplazamiento de «Llegará tarde» (clave serie|mes).
// El almacén `ocurrencia-fechas` viaja en la copia y la nube; el motor de fechas lo aplica y un real casado manda sobre él.

const raiz = path.resolve(__dirname, "..");
const app = codigoApp();
function bloque(a, b) { const i = app.indexOf(a); const j = app.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return app.slice(i, j); }

function motor(movidas = {}, transacciones = [], declarados = {}) {
  const sandbox = { transacciones, movidas, declarados, ...miembros };
  vm.createContext(sandbox);
  vm.runInContext([
    bloque("function dateFromMonthKey", "function defaultBalanceDate"),
    bloque("function normalizedText", "function isCarPlanningRow"),
    "function displayLabelForRow(row) { return row.label; }",
    fs.readFileSync(path.join(raiz, "canonical-timing.js"), "utf8"),
    "this.engine = FinanceCanonicalTiming.createTimingEngine({ displayLabelForRow, normalizedText, dateFromMonthKey, monthEndDate, lastBusinessDayOfMonth, isoLocalDate, localDateFromIso, shortDate, dateWithMonthLabel, transactions: () => transacciones, chargeDay: (row) => declarados[row.label] || null, rescheduled: (row, month) => movidas[`${row.label}|${month.key}`] || null });",
  ].join("\n"), sandbox);
  return sandbox.engine;
}
const plano = (v) => JSON.parse(JSON.stringify(v));

test("PV-1 almacén: mover, leer, quitar y normalizar (solo fechas del mismo mes de su clave)", () => {
  let s = O.moverFecha({}, "expense|r1", "2026-12", "2026-12-20", { from: "2026-12-10", now: "2026-12-18T10:00:00Z" });
  assert.deepEqual(O.fechaMovida(s, "expense|r1", "2026-12"), { date: "2026-12-20", from: "2026-12-10", at: "2026-12-18T10:00:00Z" });
  assert.equal(O.fechaMovida(s, "expense|r1", "2027-01"), null, "solo ese mes: los demás no cambian");
  assert.deepEqual(O.moverFecha(s, "expense|r1", "2026-12", "2027-01-02"), s, "una fecha de otro mes no entra");
  assert.deepEqual(O.moverFecha(s, "", "2026-12", "2026-12-21"), s);
  assert.equal(O.fechaMovida(O.quitarFecha(s, "expense|r1", "2026-12"), "expense|r1", "2026-12"), null);
  assert.deepEqual(O.normalizarFechas({ moves: { "mal": { date: "2026-12-01" }, "a|2026-12": { date: "2026-11-30" }, "a|2026-12x": {}, "b|2026-12": { date: "2026-12-05" } } }), { moves: { "b|2026-12": { date: "2026-12-05", from: "", at: "" } } });
  assert.deepEqual(O.normalizarFechas(null), { moves: {} });
});

test("PV-1 validación: pasado, otro mes e igual no se pueden; adelantar un COBRO avisa (D-PV e) y un pago no", () => {
  const v = (kind, from, to) => O.validarMovimiento({ kind, from, to, today: "2026-12-18" });
  assert.deepEqual(v("income", "2026-12-28", "2026-12-20"), { ok: true, adelanto: true });
  assert.deepEqual(v("income", "2026-12-20", "2026-12-28"), { ok: true, adelanto: false });
  assert.deepEqual(v("outflow", "2026-12-28", "2026-12-20"), { ok: true, adelanto: false });
  assert.equal(v("outflow", "2026-12-28", "2026-12-10").motivo, "pasado");
  assert.equal(v("outflow", "2026-12-28", "2027-01-02").motivo, "otro-mes");
  assert.equal(v("outflow", "2026-12-28", "2026-12-28").motivo, "igual");
  assert.equal(v("outflow", "", "2026-12-28").motivo, "fecha-no-valida");
});

test("PV-1 vigentes y poda: lo pasado hace más de 90 días se poda; lo vigente se lista por fecha", () => {
  let s = O.moverFecha({}, "a", "2026-12", "2026-12-30");
  s = O.moverFecha(s, "b", "2026-12", "2026-12-20");
  s = O.moverFecha(s, "c", "2026-06", "2026-06-10");
  assert.deepEqual(O.fechasVigentes(s, "2026-12-18").map((x) => x.serie), ["b", "a"]);
  assert.deepEqual(Object.keys(O.podarFechas(s, "2026-12-18").moves).sort(), ["a|2026-12", "b|2026-12"]);
});

test("PV-1 motor de fechas: el pago estimado (día 8) se mueve solo ese mes y pasa a «declared»", () => {
  const e = motor({ "Seguro|2026-12": { date: "2026-12-20" } });
  const dic = plano(e.expenseTimingForRow({ label: "Seguro" }, { key: "2026-12" }, -300));
  assert.equal(dic.date, "2026-12-20"); assert.equal(dic.day, 20); assert.equal(dic.confidence, "declared"); assert.equal(dic.movedFrom, "2026-12-08"); assert.match(dic.source, /movido por vosotros/);
  const ene = plano(e.expenseTimingForRow({ label: "Seguro" }, { key: "2027-01" }, -300));
  assert.equal(ene.date, "2027-01-08", "otro mes: sin cambio");
  assert.equal(ene.movedFrom, undefined);
});

test("PV-1 motor de fechas: un día de cargo indicado también se mueve; el fin de mes deja de serlo; ignoreDeferral enseña la original", () => {
  const e = motor({ "Hipoteca|2026-12": { date: "2026-12-03" }, "Comunidad|2026-12": { date: "2026-12-12" } }, [], { Comunidad: { day: "eom", source: "declarado" } });
  const c = plano(e.expenseTimingForRow({ label: "Comunidad" }, { key: "2026-12" }, -90));
  assert.equal(c.date, "2026-12-12"); assert.equal(c.endOfMonth, false);
  const original = plano(e.expenseTimingForRow({ label: "Comunidad" }, { key: "2026-12" }, -90, { ignoreDeferral: true }));
  assert.equal(original.date, "2026-12-31");
});

test("PV-1 motor de fechas: un cobro de fecha de regla se mueve; un movimiento real casado ese mes manda sobre el ajuste", () => {
  const e = motor({ "Nómina|2026-12": { date: "2026-12-22" } });
  const n = plano(e.incomeTimingForRow({ label: "Nómina" }, { key: "2026-12" }, 2000));
  assert.equal(n.date, "2026-12-22"); assert.equal(n.confidence, "declared");
  const real = [{ month: "2026-10", date: "2026-10-03", amount: -45.9, movement: "IBERDROLA LUZ", details: "", category: "" }];
  const m = motor({ "Luz Iberdrola|2026-10": { date: "2026-10-25" } }, real, { "Luz Iberdrola": { day: 20, source: "declarado" } });
  const oct = plano(m.expenseTimingForRow({ label: "Luz Iberdrola" }, { key: "2026-10" }, -45.9));
  assert.deepEqual([oct.day, oct.confidence], [3, "observed"], "el real manda: el ajuste caduca solo al llegar el movimiento");
});

test("PV-1 cableado: app.js pasa `rescheduled` al motor en la misma línea, registra el almacén en la copia y no pasa del techo ARQ-4", () => {
  assert.match(app, /deferral: expectedDeferralForRow, rescheduled: expectedRescheduleForRow, learnedIncomeDay/);
  assert.match(bloque("const BACKUP_LOCAL_STORES = [", "];"), /"ocurrencia-fechas", \/\/ PV-1/);
  const esp = fs.readFileSync(path.join(raiz, "esperados-ui.js"), "utf8");
  assert.match(esp, /function expectedRescheduleForRow\(row, month\)/);
  assert.match(esp, /function saveOcurrenciaFecha\(/);
});
