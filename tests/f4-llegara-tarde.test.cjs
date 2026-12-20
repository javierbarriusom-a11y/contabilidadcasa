const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const O = require("../canonical-ocurrencias.js");
const Motor = require("../canonical-daily-engine.js");
const Entrada = require("../canonical-daily-input.js");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const miembros = require("./helpers/miembros.cjs");

// Fase 4 del mandato del propietario (20/12/2026; docs/LLEGARA_TARDE_Y_SOLO_ESTA_VEZ_2026-12-19.md §3-§4): «Llegará tarde» (cargos) y «Aún no» (cobros)
// con fecha elegida hasta el DÍA 10 INCLUSIVE del mes siguiente; lo movido manda sobre lo aplazado; mover borra el aplazamiento; la ocurrencia sigue siendo
// de su mes. Datos sintéticos: «Seguro de prueba», «Cobro de prueba», importes redondos.

const raiz = path.resolve(__dirname, "..");
const plano = (v) => JSON.parse(JSON.stringify(v));
const tarde = (from, to, today = "2026-12-20", extra = {}) => O.validarMovimiento({ kind: "outflow", from, to, today, mes: "2026-12", margen: "dia10", ...extra });

test("F4 rango: desde mañana hasta el día 10 INCLUSIVE del mes siguiente; el 11, el pasado, hoy y la misma fecha no", () => {
  assert.equal(O.limiteLlegaraTarde("2026-12"), "2027-01-10", "cruce de año: diciembre → 10 de enero del año siguiente");
  assert.equal(O.limiteLlegaraTarde("2027-01"), "2027-02-10");
  assert.deepEqual(tarde("2026-12-12", "2027-01-10"), { ok: true, adelanto: false, limite: "2027-01-10", otroMes: true });
  assert.deepEqual(tarde("2026-12-12", "2026-12-28"), { ok: true, adelanto: false, limite: "2027-01-10", otroMes: false }, "el mismo mes también");
  assert.deepEqual(tarde("2026-12-12", "2026-12-21"), { ok: true, adelanto: false, limite: "2027-01-10", otroMes: false }, "mañana es el primer día admitido");
  assert.equal(tarde("2026-12-12", "2027-01-11").motivo, "mas-alla-del-10");
  assert.equal(tarde("2026-12-12", "2027-02-01").motivo, "mas-alla-del-10");
  assert.equal(tarde("2026-12-12", "2026-12-20").motivo, "pasado", "hoy no: desde mañana");
  assert.equal(tarde("2026-12-12", "2026-12-15").motivo, "pasado");
  assert.equal(tarde("2026-12-25", "2026-12-25", "2026-12-20").motivo, "igual");
  assert.equal(tarde("2026-12-12", "2026-11-30", "2026-11-01").motivo, "otro-mes", "antes del mes de la ocurrencia, no");
  assert.equal(tarde("", "2027-01-05").motivo, "fecha-no-valida");
  assert.equal(O.validarMovimiento({ kind: "income", from: "2026-12-12", to: "2027-01-08", today: "2026-12-20", mes: "2026-12", margen: "dia10" }).ok, true, "cobros: el mismo margen");
});

test("F4 rango: la Agenda («Solo esta vez») sigue limitada al mismo mes, también con una ocurrencia ya movida al mes siguiente", () => {
  assert.equal(O.validarMovimiento({ kind: "outflow", from: "2026-12-12", to: "2027-01-05", today: "2026-12-10" }).motivo, "otro-mes");
  const item = { serie: "expense|seguro", label: "Seguro de prueba", kind: "outflow", amount: 100, date: "2026-12-22" };
  assert.equal(O.resolverOcurrencia({ item, respuesta: "mover", today: "2026-12-20", fecha: "2027-01-05" }).motivo, "otro-mes");
  // La de diciembre, pintada el 8 de enero: es de diciembre (item.mes); «Solo esta vez» solo la devuelve a diciembre.
  const movida = { ...item, date: "2027-01-08", mes: "2026-12" };
  assert.equal(O.resolverOcurrencia({ item: movida, respuesta: "mover", today: "2026-12-20", fecha: "2027-01-09" }).motivo, "otro-mes");
  const vuelta = O.resolverOcurrencia({ item: movida, respuesta: "mover", today: "2026-12-20", fecha: "2026-12-30" });
  assert.deepEqual([vuelta.ok, vuelta.mes, vuelta.efecto], [true, "2026-12", { tipo: "mover", from: "2027-01-08", date: "2026-12-30" }]);
  assert.equal(O.resolverOcurrencia({ item: movida, respuesta: "deshacer", today: "2026-12-20" }).mes, "2026-12", "deshacer quita la de diciembre, no la de enero");
});

test("F4 almacén: con margen admite hasta el 10 del mes siguiente; sin margen (Agenda), solo su mes; al leer, nada fuera del margen", () => {
  const s = O.moverFecha({}, "expense|seguro", "2026-12", "2027-01-10", { from: "2026-12-12", now: "t", margen: "dia10" });
  assert.deepEqual(O.fechaMovida(s, "expense|seguro", "2026-12"), { date: "2027-01-10", from: "2026-12-12", at: "t" });
  assert.equal(O.fechaMovida(s, "expense|seguro", "2027-01"), null, "la de enero no cambia");
  assert.deepEqual(O.moverFecha(s, "expense|seguro", "2026-12", "2027-01-11", { margen: "dia10" }), s, "el 11, no");
  assert.deepEqual(O.moverFecha({}, "expense|seguro", "2026-12", "2027-01-08"), { moves: {} }, "sin margen (la Agenda), otro mes no entra");
  assert.deepEqual(O.normalizarFechas({ moves: { "a|2026-12": { date: "2027-01-10" }, "b|2026-12": { date: "2027-01-11" }, "c|2026-12": { date: "2027-02-01" }, "d|2026-12": { date: "2026-11-30" } } }),
    { moves: { "a|2026-12": { date: "2027-01-10", from: "", at: "" } } }, "recargar conserva lo movido dentro del margen y descarta lo demás");
  assert.deepEqual(O.fechasVigentes(s, "2026-12-20"), [{ clave: "expense|seguro|2026-12", serie: "expense|seguro", mes: "2026-12", date: "2027-01-10", from: "2026-12-12" }]);
});

test("F4 prioridad: lo movido manda sobre lo aplazado en el estado (una sola regla con el motor)", () => {
  const e = O.estadoOcurrencia({ movida: { date: "2027-01-08", from: "2026-12-12" }, aplazadaHasta: "2026-12-23" });
  assert.deepEqual([e.id, e.date], ["movido", "2027-01-08"]);
  assert.equal(O.estadoOcurrencia({ aplazadaHasta: "2026-12-23" }).id, "tarde", "sin fecha elegida, sigue «Llegará tarde»");
  assert.equal(O.estadoOcurrencia({ real: 100, movida: { date: "2027-01-08" } }).id, "llego");
});

test("F4 mover borra el aplazamiento de esa serie|mes y nada más; deshacer con lo crudo deja los dos almacenes byte a byte", () => {
  const fechasCrudo = JSON.stringify({ moves: { "income|otro|2026-12": { date: "2026-12-29", from: "2026-12-26", at: "x" } } });
  const respuestasCrudo = JSON.stringify({ snoozes: { "expense|seguro|2026-12": { until: "2026-12-23", count: 2 }, "expense|otro|2026-12": { until: "2026-12-22", count: 1 } }, moved: { "expense|cuenta": { since: "2026-11" } } });
  const almacen = new Map([["fechas", fechasCrudo], ["respuestas", respuestasCrudo]]);
  const fechas = JSON.parse(fechasCrudo);
  const respuestas = JSON.parse(respuestasCrudo);
  const plan = O.planLlegaraTarde({ fechas, answers: respuestas, serie: "expense|seguro", mes: "2026-12", from: "2026-12-12", date: "2027-01-08", now: "t" });
  assert.equal(plan.ok, true);
  assert.deepEqual(plan.fechas.moves["expense|seguro|2026-12"], { date: "2027-01-08", from: "2026-12-12", at: "t" });
  assert.deepEqual(plan.fechas.moves["income|otro|2026-12"], { date: "2026-12-29", from: "2026-12-26", at: "x" }, "lo demás, igual");
  assert.deepEqual(Object.keys(plan.answers.snoozes), ["expense|otro|2026-12"], "solo se borra el aplazamiento de esa serie|mes");
  assert.deepEqual(plan.answers.moved, { "expense|cuenta": { since: "2026-11" } });
  assert.deepEqual(fechas, JSON.parse(fechasCrudo), "puro: no toca lo que recibe");
  assert.deepEqual(respuestas, JSON.parse(respuestasCrudo));
  const antes = new Map(almacen);
  almacen.set("fechas", JSON.stringify(plan.fechas));
  almacen.set("respuestas", JSON.stringify(plan.answers));
  almacen.set("fechas", antes.get("fechas")); almacen.set("respuestas", antes.get("respuestas")); // «Deshacer» restaura el texto guardado, no lo recalcula
  assert.equal(almacen.get("fechas"), fechasCrudo);
  assert.equal(almacen.get("respuestas"), respuestasCrudo);
  const sinAplazar = O.planLlegaraTarde({ fechas: {}, answers: { snoozes: {}, moved: {} }, serie: "expense|seguro", mes: "2026-12", from: "2026-12-12", date: "2027-01-08" });
  assert.equal(sinAplazar.answers, null, "sin aplazamiento, el almacén de respuestas no se reescribe");
  assert.equal(O.planLlegaraTarde({ fechas: {}, answers: null, serie: "expense|seguro", mes: "2026-12", from: "2026-12-12", date: "2027-01-11" }).ok, false, "fuera del margen no se escribe nada");
});

// ---- el motor de fechas (canonical-timing.js) con la función de app.js, como en pv1-mover-ocurrencia.test.cjs -------------------------------------------
const app = codigoApp();
function bloque(a, b) { const i = app.indexOf(a); const j = app.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return app.slice(i, j); }
function motorFechas(movidas = {}, declarados = {}) {
  const sandbox = { transacciones: [], movidas, declarados, ...miembros };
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

test("F4 motor de fechas: diciembre movido al 8 de enero (cruce de año) cae ese día; su `day` no cambia; la de enero sigue en su día", () => {
  const e = motorFechas({ "Seguro de prueba|2026-12": { date: "2027-01-08" } }, { "Seguro de prueba": { day: 12, source: "declarado" } });
  const dic = plano(e.expenseTimingForRow({ label: "Seguro de prueba" }, { key: "2026-12" }, 100));
  assert.deepEqual([dic.date, dic.day, dic.confidence, dic.movedFrom], ["2027-01-08", 12, "declared", "2026-12-12"]);
  const ene = plano(e.expenseTimingForRow({ label: "Seguro de prueba" }, { key: "2027-01" }, 100));
  assert.deepEqual([ene.date, ene.day, ene.movedFrom], ["2027-01-12", 12, undefined]);
  const original = plano(e.expenseTimingForRow({ label: "Seguro de prueba" }, { key: "2026-12" }, 100, { ignoreDeferral: true }));
  assert.equal(original.date, "2026-12-12", "la bandeja pregunta por la fecha de siempre");
  const mismo = motorFechas({ "Seguro de prueba|2026-12": { date: "2026-12-20" } }, { "Seguro de prueba": { day: 12, source: "declarado" } });
  assert.equal(plano(mismo.expenseTimingForRow({ label: "Seguro de prueba" }, { key: "2026-12" }, 100)).day, 20, "dentro del mes, como PV-1");
});

// ---- el motor diario: dos mensualidades, signo, paridad y el mínimo contrastado con la serie recalculada ------------------------------------------------
const filasMensuales = (dic, ene) => [
  { income: dic.income, fixedCoreSpend: dic.gasto, outflowsBeforeSaving: dic.gasto, saving: 0, checking: dic.cierre, savings: 0, totalLiquidity: dic.cierre },
  { income: ene.income, fixedCoreSpend: ene.gasto, outflowsBeforeSaving: ene.gasto, saving: 0, checking: ene.cierre, savings: 0, totalLiquidity: ene.cierre },
];
// Diciembre: un cobro de 1.000 el 15 y dos cargos (Seguro 300 y Alquiler 900). Enero: el Seguro 300 el 12, el Alquiler 900 el 20 y el cobro 1.000 el 15.
function entrada({ seguroDic = "2026-12-12", cobroDic = "2026-12-15", alquilerDic = "2026-12-03" } = {}) {
  const mensual = {
    openingBalances: { checking: 2000, savings: 0 },
    months: [
      { monthKey: "2026-12", month: "dic", mainPayrollDate: "2026-12-31", incomeEvents: [{ concept: "Cobro de prueba", serie: "income|cobro", amount: 1000, date: cobroDic, confidence: "rule" }],
        expenseEvents: [{ concept: "Seguro de prueba", serie: "expense|seguro", amount: 300, field: "fixedCoreSpend", date: seguroDic, confidence: "declared" },
          { concept: "Alquiler de prueba", serie: "expense|alquiler", amount: 900, field: "fixedCoreSpend", date: alquilerDic, confidence: "declared" }] },
      { monthKey: "2027-01", month: "ene", mainPayrollDate: "2027-01-31", incomeEvents: [{ concept: "Cobro de prueba", serie: "income|cobro", amount: 1000, date: "2027-01-15", confidence: "rule" }],
        expenseEvents: [{ concept: "Seguro de prueba", serie: "expense|seguro", amount: 300, field: "fixedCoreSpend", date: "2027-01-12", confidence: "declared" },
          { concept: "Alquiler de prueba", serie: "expense|alquiler", amount: 900, field: "fixedCoreSpend", date: "2027-01-20", confidence: "declared" }] },
    ],
  };
  return Entrada.build(mensual, filasMensuales({ income: 1000, gasto: 1200, cierre: 1800 }, { income: 1000, gasto: 1200, cierre: 1600 }), {});
}
const correr = (opciones) => Motor.buildSnapshot(entrada(opciones), null, { reason: "f4" });
const eventosDe = (foto, serie) => foto.rows.flatMap((row) => row.events.filter((ev) => ev.serie === serie).map((ev) => ({ date: row.date, mes: ev.mes, kind: ev.kind, amount: ev.amount })));

test("F4 motor diario: dos mensualidades sin duplicar (diciembre el 8 de enero y la propia de enero el 12), signo y paridad mensual", () => {
  const base = correr();
  assert.equal(base.invariants.valid, true);
  const foto = correr({ seguroDic: "2027-01-08" });
  assert.equal(foto.invariants.valid, true, `paridad con la ocurrencia en su mes: ${JSON.stringify(foto.invariants.issues)}`);
  assert.deepEqual(eventosDe(foto, "expense|seguro"), [
    { date: "2027-01-08", mes: "2026-12", kind: "outflow", amount: 300 },
    { date: "2027-01-12", mes: "2027-01", kind: "outflow", amount: 300 },
  ], "una vez cada una: la de diciembre (de diciembre) el 8 y la de enero el 12");
  const dia = (f, d) => f.rows.find((row) => row.date === d);
  assert.equal(dia(foto, "2027-01-08").total, Math.round((dia(foto, "2027-01-07").total - 300) * 100) / 100, "un cargo resta");
  const meses = Motor.aggregateMonths(foto.rows, entrada({ seguroDic: "2027-01-08" }));
  assert.deepEqual(meses.map((m) => [m.monthKey, m.outflowsBeforeSaving]), [["2026-12", 1200], ["2027-01", 1200]], "cuenta en su mes original");
  assert.equal(meses[0].closingLiquidity, 2100, "el saldo real a 31/12 lleva los 300 aún sin cargar");
  // Un cobro de diciembre que llega el 5 de enero: suma ese día, no antes.
  const cobro = correr({ cobroDic: "2027-01-05" });
  assert.equal(cobro.invariants.valid, true);
  assert.deepEqual(eventosDe(cobro, "income|cobro").map((e) => [e.date, e.mes, e.kind]), [["2027-01-05", "2026-12", "income"], ["2027-01-15", "2027-01", "income"]]);
  assert.equal(dia(cobro, "2027-01-05").total, Math.round((dia(cobro, "2027-01-04").total + 1000) * 100) / 100, "un cobro suma");
});

const CAMPOS = ["date", "total", "checking", "savings", "openingTotal", "openingChecking", "openingSavings"];
const recorte = (rows) => rows.map((row) => Object.fromEntries(CAMPOS.map((c) => [c, row[c]])));

test("F4 mínimo: la serie desplazada es EXACTAMENTE la que recalcula el motor (cargo y cobro, a otro mes)", () => {
  const base = correr();
  for (const [opciones, mov] of [
    [{ seguroDic: "2027-01-08" }, { from: "2026-12-12", to: "2027-01-08", amount: 300, kind: "outflow" }],
    [{ cobroDic: "2027-01-05" }, { from: "2026-12-15", to: "2027-01-05", amount: 1000, kind: "income" }],
    [{ seguroDic: "2026-12-28" }, { from: "2026-12-12", to: "2026-12-28", amount: 300, kind: "outflow" }],
  ]) {
    assert.deepEqual(recorte(O.desplazarSerie(base.rows, mov)), recorte(correr(opciones).rows), JSON.stringify(mov));
  }
});

test("F4 mínimo: el aviso con cifras exactas, un caso en que cambia el DÍA del mínimo y otro en que queda igual", () => {
  // Saldo inicial 2.000: el 3/12 sale el alquiler (queda 1.100), el 12/12 el seguro (800), el 15/12 entra el cobro (1.800); en enero, el seguro el 12
  // (1.500), el cobro el 15 (2.500) y el alquiler el 20 (1.600). Hoy, 20/12: el mínimo de los próximos 12 meses es 1.500 € el 12/01.
  // Caso 1 (cambia el día): el COBRO de diciembre pasa del 15/12 al 5/01; del 20/12 al 4/01 hay 1.000 menos (800) y ese es el mínimo, el 20/12 (primer día).
  const base = correr();
  const hoy = "2026-12-20";
  const cobro = O.avisoMinimo({ rows: base.rows, today: hoy, serie: "income|cobro", kind: "income", from: "2026-12-15", to: "2027-01-05" });
  assert.deepEqual(cobro, { antes: { fecha: "2027-01-12", importe: 1500 }, despues: { fecha: "2026-12-20", importe: 800 }, importe: 1000, diferencia: -700, cambia: true });
  const recalculada = Motor.buildSnapshot(entrada({ cobroDic: "2027-01-05" }), null, {}).rows;
  assert.deepEqual(O.minimoPrevisto(recalculada, { desde: hoy, hasta: "2027-12-20" }), cobro.despues, "contrastado con la serie que recalcula el motor");
  // Caso 2 (queda igual): mover el SEGURO de diciembre (ya vencido el 12/12) al 8/01 deja 300 más hasta el 7/01 (2.100); el 8/01 vuelve a 1.800 y el
  // mínimo sigue siendo 1.500 € el 12/01.
  const seguro = O.avisoMinimo({ rows: base.rows, today: hoy, serie: "expense|seguro", kind: "outflow", from: "2026-12-12", to: "2027-01-08" });
  assert.deepEqual(seguro, { antes: { fecha: "2027-01-12", importe: 1500 }, despues: { fecha: "2027-01-12", importe: 1500 }, importe: 300, diferencia: 0, cambia: false });
  assert.deepEqual(O.minimoPrevisto(correr({ seguroDic: "2027-01-08" }).rows, { desde: hoy, hasta: "2027-12-20" }), seguro.despues);
  // Sin la ocurrencia en la serie (otra fecha), no se inventa un aviso.
  assert.equal(O.avisoMinimo({ rows: base.rows, today: hoy, serie: "expense|seguro", kind: "outflow", from: "2026-12-13", to: "2027-01-08" }), null);
});

test("F4 cableado: la vista se carga tras esperados-ui, en la caché sin conexión y en el sitio publicado; la bandeja delega «Llegará tarde» / «Aún no»", () => {
  const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
  const i = html.indexOf('src="esperados-ui.js?v=');
  const j = html.indexOf('src="views/llegara-tarde.js?v=');
  assert.ok(i > 0 && j > i, "views/llegara-tarde.js después de esperados-ui.js");
  assert.match(fs.readFileSync(path.join(raiz, "service-worker.js"), "utf8"), /"\.\/views\/llegara-tarde\.js"/);
  assert.match(fs.readFileSync(path.join(raiz, "tools/build-public-site.mjs"), "utf8"), /"views\/llegara-tarde\.js"/);
  const esp = fs.readFileSync(path.join(raiz, "esperados-ui.js"), "utf8");
  assert.match(esp, /\(response === "late" \|\| response === "notYet"\) && !button\.dataset\.expectedSinFecha && globalThis\.llegaraTardeAbrir\?\.\(id\)/);
  const vista = fs.readFileSync(path.join(raiz, "views/llegara-tarde.js"), "utf8");
  assert.match(vista, /data-expected-sin-fecha="1">No sé cuándo</, "«No sé cuándo» conserva el aplazamiento automático");
  assert.match(vista, /margen: "dia10"/);
  assert.match(fs.readFileSync(path.join(raiz, "tema-tabler.css"), "utf8"), /:root\[data-tabler="1"\] [^{]*\.expected-fecha/);
});
