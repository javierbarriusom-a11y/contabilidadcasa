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

// ---- Revisión de Codex (20/12/2026): paridad por cuenta en el recorrido diario, deshacer por clave, cruce de mes al poner los saldos y casación --------
const Mensual = require("../canonical-engine.js");
const Contrato = require("../canonical-forecast-contract.js");
const r2 = (v) => Math.round(v * 100) / 100;

test("F4 paridad por cuenta: el saldo real del recorrido diario (corriente y ahorro, día a día) en el cruce de mes; el importe exacto el día movido, no antes", () => {
  const base = correr();
  const foto = correr({ seguroDic: "2027-01-08" });
  assert.equal(foto.invariants.valid, true, JSON.stringify(foto.invariants.issues));
  const dia = (f, d) => f.rows.find((row) => row.date === d);
  // Del 12/12 al 7/01 la cuenta corriente lleva 300 € de más (el seguro aún no se ha cargado); el 8/01 se carga justo 300 y desde ahí todo es igual.
  for (let d = "2026-12-01"; d <= "2027-01-31"; d = new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10)) {
    const extra = d >= "2026-12-12" && d < "2027-01-08" ? 300 : 0;
    assert.equal(dia(foto, d).checking, r2(dia(base, d).checking + extra), `corriente el ${d}`);
    assert.equal(dia(foto, d).savings, dia(base, d).savings, `ahorro el ${d}`);
  }
  const ocho = dia(foto, "2027-01-08");
  assert.equal(r2(ocho.openingChecking - ocho.checking), 300, "el 8/01 sale exactamente el importe");
  assert.equal(dia(foto, "2027-01-07").outflows, 0, "nada del seguro antes del día movido");
  // Los cierres previstos ajustados por cuenta coinciden con el saldo real del recorrido diario a fin de mes.
  const meses = Motor.aggregateMonths(foto.rows, entrada({ seguroDic: "2027-01-08" }));
  assert.equal(meses[0].closingChecking, dia(foto, "2026-12-31").checking);
  assert.equal(meses[0].closingSavings, dia(foto, "2026-12-31").savings);
  assert.equal(meses[1].closingChecking, dia(foto, "2027-01-31").checking);
  assert.equal(meses[0].expected.closingChecking, r2(1800 + 300), "lo previsto de diciembre lleva el cargo aún pendiente");
  assert.equal(meses[1].expected.closingChecking, 1600, "enero, sin ajuste");
});

test("F4 Deshacer por clave: sin cambios posteriores, byte a byte; con otra ocurrencia movida después, se conserva; si cambió la propia, no se toca", () => {
  const k = "expense|seguro|2026-12";
  const otraB = "expense|alquiler|2026-12";
  const antes = { fechas: JSON.stringify({ moves: { "income|otro|2026-12": { date: "2026-12-29", from: "2026-12-26", at: "x" } } }), respuestas: JSON.stringify({ snoozes: { [k]: { until: "2026-12-23", count: 2 } }, moved: {} }) };
  const plan = O.planLlegaraTarde({ fechas: JSON.parse(antes.fechas), answers: JSON.parse(antes.respuestas), serie: "expense|seguro", mes: "2026-12", from: "2026-12-12", date: "2027-01-08", now: "t" });
  const despues = { fechas: JSON.stringify(plan.fechas), respuestas: JSON.stringify(plan.answers) };
  // 1. Sin cambios: el texto exacto de antes.
  const exacto = O.deshacerLlegaraTarde({ clave: k, antes, despues, ahora: despues });
  assert.deepEqual([exacto.ok, exacto.exacto, exacto.fechas, exacto.respuestas], [true, true, antes.fechas, antes.respuestas]);
  // 2. Mover A y después editar B (otra ocurrencia) y otra respuesta: deshacer A conserva B y la otra respuesta.
  const ahoraB = {
    fechas: JSON.stringify({ moves: { ...plan.fechas.moves, [otraB]: { date: "2026-12-30", from: "2026-12-03", at: "t2" } } }),
    respuestas: JSON.stringify({ ...plan.answers, snoozes: { ...plan.answers.snoozes, "income|otro|2026-12": { until: "2026-12-24", count: 1 } } }),
  };
  const conB = O.deshacerLlegaraTarde({ clave: k, antes, despues, ahora: ahoraB });
  assert.equal(conB.ok, true);
  assert.equal(conB.exacto, false);
  assert.deepEqual(JSON.parse(conB.fechas).moves, { "income|otro|2026-12": { date: "2026-12-29", from: "2026-12-26", at: "x" }, [otraB]: { date: "2026-12-30", from: "2026-12-03", at: "t2" } }, "A vuelve a no estar movida; B se conserva");
  assert.deepEqual(JSON.parse(conB.respuestas).snoozes, { [k]: { until: "2026-12-23", count: 2 }, "income|otro|2026-12": { until: "2026-12-24", count: 1 } }, "el aplazamiento de A vuelve; la otra respuesta se conserva");
  // 3. La propia A cambió después (se movió otra vez, o llegó de otro dispositivo): no se toca nada.
  const ahoraA = { fechas: JSON.stringify({ moves: { ...plan.fechas.moves, [k]: { date: "2027-01-09", from: "2026-12-12", at: "t3" } } }), respuestas: despues.respuestas };
  assert.deepEqual(O.deshacerLlegaraTarde({ clave: k, antes, despues, ahora: ahoraA }), { ok: false, invalidada: true, motivo: "fecha-cambiada" });
  const ahoraR = { fechas: despues.fechas, respuestas: JSON.stringify({ ...plan.answers, snoozes: { ...plan.answers.snoozes, [k]: { until: "2026-12-26", count: 3 } } }) };
  assert.equal(O.deshacerLlegaraTarde({ clave: k, antes, despues, ahora: ahoraR }).motivo, "respuesta-cambiada");
  // 4. Sin almacén antes: deshacer lo quita (null); si después alguien añadió otra, solo se quita la clave.
  const sinNada = O.planLlegaraTarde({ fechas: {}, answers: null, serie: "expense|seguro", mes: "2026-12", from: "2026-12-12", date: "2027-01-08", now: "t" });
  const d2 = { fechas: JSON.stringify(sinNada.fechas), respuestas: null };
  assert.deepEqual(O.deshacerLlegaraTarde({ clave: k, antes: { fechas: null, respuestas: null }, despues: d2, ahora: d2 }), { ok: true, invalidada: false, fechas: null, respuestas: undefined, exacto: true });
  const conOtra = JSON.stringify({ moves: { ...sinNada.fechas.moves, [otraB]: { date: "2026-12-30", from: "", at: "" } } });
  assert.deepEqual(JSON.parse(O.deshacerLlegaraTarde({ clave: k, antes: { fechas: null, respuestas: null }, despues: d2, ahora: { fechas: conOtra, respuestas: null } }).fechas), { moves: { [otraB]: { date: "2026-12-30", from: "", at: "" } } });
});

// Los saldos se ponen el 2 de enero: la previsión empieza en enero (motor mensual de verdad, canonical-engine.js) y diciembre ya no se calcula.
function enero({ arrastres = [], factorIngreso = 1, factorGasto = 1, apertura = 2000 } = {}) {
  const months = [
    { index: 1, month: "ene", monthKey: "2027-01", income: 1000, coreSpend: 1200, variableOperationalSpend: 0, car: 0, refi: 0, projectOutflow: 0, mainPayrollDate: "2027-01-31",
      incomeEvents: [{ concept: "Cobro de prueba", serie: "income|cobro", amount: 1000, date: "2027-01-15", confidence: "rule" }],
      expenseEvents: [{ concept: "Seguro de prueba", serie: "expense|seguro", amount: 300, field: "fixedCoreSpend", date: "2027-01-12", confidence: "declared" },
        { concept: "Alquiler de prueba", serie: "expense|alquiler", amount: 900, field: "fixedCoreSpend", date: "2027-01-20", confidence: "declared" }] },
    { index: 2, month: "feb", monthKey: "2027-02", income: 1000, coreSpend: 1200, variableOperationalSpend: 0, car: 0, refi: 0, projectOutflow: 0, mainPayrollDate: "2027-02-28",
      incomeEvents: [{ concept: "Cobro de prueba", serie: "income|cobro", amount: 1000, date: "2027-02-15", confidence: "rule" }],
      expenseEvents: [{ concept: "Seguro de prueba", serie: "expense|seguro", amount: 300, field: "fixedCoreSpend", date: "2027-02-12", confidence: "declared" },
        { concept: "Alquiler de prueba", serie: "expense|alquiler", amount: 900, field: "fixedCoreSpend", date: "2027-02-20", confidence: "declared" }] },
  ];
  const input = { openingBalances: { checking: apertura, savings: 500 }, policy: { incomeFactor: factorIngreso, expenseFactor: factorGasto, annualIncomeGrowth: 0, annualInflation: 0, plannedMonthlySaving: 0, autoCapSavings: false },
    months: O.conArrastres(months, arrastres, { factorIngreso, factorGasto }) };
  const rows = Mensual.buildRows(input);
  const diaria = Entrada.build(input, rows, {});
  return { input, rows, diaria, foto: Motor.buildSnapshot(diaria, null, { reason: "f4-enero" }) };
}

test("F4 cruce de mes: solo lo movido con fecha de un mes anterior al de inicio y que cae en él (no lo aplazado, no lo de otros meses)", () => {
  const store = { moves: {
    "expense|seguro|2026-12": { date: "2027-01-08", from: "2026-12-12" },
    "income|cobro|2026-12": { date: "2027-01-05", from: "2026-12-15" },
    "expense|alquiler|2026-12": { date: "2026-12-28", from: "2026-12-03" }, // movido dentro de diciembre: no cruza
    "expense|seguro|2027-01": { date: "2027-01-20", from: "2027-01-12" }, // del propio enero: no es arrastre
  } };
  assert.deepEqual(O.arrastres(store, "2027-01").map((a) => [a.serie, a.mes, a.date]), [["income|cobro", "2026-12", "2027-01-05"], ["expense|seguro", "2026-12", "2027-01-08"]]);
  assert.deepEqual(O.arrastres(store, "2026-12"), [], "con los saldos de diciembre, diciembre se calcula entero: no hay arrastre");
  assert.deepEqual(O.arrastres({ moves: {} }, "2027-01"), []);
  assert.deepEqual(O.arrastres(store, "2027-02"), [], "en febrero ya nada de diciembre cae en el mes de inicio");
  const months = enero().input.months;
  assert.equal(O.conArrastres(months, []), months, "sin arrastres, la misma entrada");
});

test("F4 cruce de mes: con los saldos de enero, el cargo de diciembre movido al 8/01 sigue en la previsión ese día, con su identidad, el importe exacto y sin duplicar", () => {
  const sin = enero();
  const con = enero({ arrastres: [{ serie: "expense|seguro", mes: "2026-12", date: "2027-01-08", kind: "expense", amount: 300, label: "Seguro de prueba", field: "fixedCoreSpend" }] });
  assert.equal(con.foto.invariants.valid, true, JSON.stringify(con.foto.invariants.issues));
  assert.deepEqual(eventosDe(con.foto, "expense|seguro"), [
    { date: "2027-01-08", mes: "2026-12", kind: "outflow", amount: 300 },
    { date: "2027-01-12", mes: "2027-01", kind: "outflow", amount: 300 },
    { date: "2027-02-12", mes: "2027-02", kind: "outflow", amount: 300 },
  ], "la de diciembre (de diciembre) el 8/01 una vez; la propia de enero el 12, intacta");
  const dia = (f, d) => f.rows.find((row) => row.date === d);
  assert.equal(r2(dia(con.foto, "2027-01-08").openingChecking - dia(con.foto, "2027-01-08").checking), 300, "sale exactamente 300 el 8/01");
  assert.equal(dia(con.foto, "2027-01-07").checking, dia(sin.foto, "2027-01-07").checking, "antes del 8, igual que sin arrastre");
  assert.equal(dia(con.foto, "2027-01-31").checking, r2(dia(sin.foto, "2027-01-31").checking - 300), "desde el 8, 300 menos");
  // El motor mensual también lo cuenta en la caja de enero: los dos motores cierran igual (paridad) y todos los meses siguientes llevan los 300.
  assert.equal(r2(con.rows[0].checking), r2(sin.rows[0].checking - 300));
  assert.equal(r2(con.rows[1].checking), r2(sin.rows[1].checking - 300));
  const ocur = O.build(con.foto.rows, { today: "2027-01-02", dias: 30 }).items.filter((i) => i.serie === "expense|seguro");
  assert.deepEqual(ocur.map((i) => [i.date, i.mes, i.amount]), [["2027-01-08", "2026-12", 300], ["2027-01-12", "2027-01", 300]], "Agenda/Control: la identidad es serie + mes original");
  assert.equal(con.input.months[0].arrastres.length, 1);
});

test("F4 cruce de mes: cobros también, y el importe en caja es exacto con factores de ingreso y gasto distintos de 1", () => {
  const lista = [
    { serie: "income|cobro", mes: "2026-12", date: "2027-01-05", kind: "income", amount: 1000, label: "Cobro de prueba" },
    { serie: "expense|seguro", mes: "2026-12", date: "2027-01-08", kind: "expense", amount: 330, label: "Seguro de prueba", field: "fixedCoreSpend" },
  ];
  for (const [factorIngreso, factorGasto] of [[1, 1], [0.9, 1.1], [1.05, 0.95]]) {
    const sin = enero({ factorIngreso, factorGasto });
    const con = enero({ arrastres: lista, factorIngreso, factorGasto });
    assert.equal(con.foto.invariants.valid, true, `${factorIngreso}/${factorGasto}: ${JSON.stringify(con.foto.invariants.issues)}`);
    const ev = con.foto.rows.flatMap((row) => row.events.filter((e) => e.mes === "2026-12").map((e) => [row.date, e.serie, e.kind, e.amount]));
    assert.deepEqual(ev, [["2027-01-05", "income|cobro", "income", 1000], ["2027-01-08", "expense|seguro", "outflow", 330]], `importe exacto (${factorIngreso}/${factorGasto})`);
    const propios = (f) => f.rows.flatMap((row) => row.events.filter((e) => e.mes === "2027-01" && e.serie).map((e) => [row.date, e.serie, e.amount]));
    assert.deepEqual(propios(con.foto), propios(sin.foto), "las mensualidades propias de enero no cambian");
    const dia = (f, d) => f.rows.find((row) => row.date === d);
    assert.equal(dia(con.foto, "2027-01-04").checking, dia(sin.foto, "2027-01-04").checking, "el cobro no se anticipa");
    assert.equal(dia(con.foto, "2027-01-05").checking, r2(dia(sin.foto, "2027-01-05").checking + 1000), "llega el 5");
  }
});

test("F4 titular «Disponible hasta cobrar» y mínimo: un cobro movido al 5/01 no cuenta antes del 5/01", () => {
  // Diciembre con el cobro movido al 5/01 (saldos del 20/12): el próximo cobro es el 5/01 y el margen hasta él no lleva esos 1.000.
  const foto = correr({ cobroDic: "2027-01-05" });
  const ent = entrada({ cobroDic: "2027-01-05" });
  const cobertura = Motor.coverageUntilNextIncome({ asOfDate: "2026-12-20", checkingBalance: 800, events: ent.events });
  assert.equal(cobertura.nextIncomeDate, "2027-01-05", "el próximo cobro es el del día movido, no el 15/12");
  const margen = Contrato.marginUntilIncome(foto.rows, { asOf: "2026-12-20", today: "2026-12-20", nextIncomeDate: "2027-01-05", balance: 800, floor: 0 });
  assert.deepEqual(margen, { value: 800, date: "2026-12-20" }, "hasta cobrar: 800 (sin los 1.000 del cobro movido)");
  assert.ok(foto.rows.filter((r) => r.date >= "2026-12-20" && r.date < "2027-01-05").every((r) => r.income === 0), "ningún ingreso antes del 5/01");
  assert.deepEqual(O.minimoPrevisto(foto.rows, { desde: "2026-12-20", hasta: "2027-12-20" }), { fecha: "2026-12-20", importe: 800 });
  // Con los saldos de enero (arrastre): el mínimo de enero cuenta el cobro el 5, no antes.
  const con = enero({ apertura: 100, arrastres: [{ serie: "income|cobro", mes: "2026-12", date: "2027-01-05", kind: "income", amount: 1000, label: "Cobro de prueba" }] });
  assert.deepEqual(O.minimoPrevisto(con.foto.rows, { desde: "2027-01-02", hasta: "2027-01-04" }), { fecha: "2027-01-02", importe: 600 }, "hasta el 4/01, sin el cobro (100 + 500 de ahorro)");
  const margenEne = Contrato.marginUntilIncome(con.foto.rows, { asOf: "2027-01-01", today: "2027-01-02", nextIncomeDate: "2027-01-05", balance: 600, floor: 0 });
  assert.deepEqual(margenEne, { value: 600, date: "2027-01-02" });
});

test("F4 casación en el mes siguiente: la movida si solo encaja con ella; por revisar si encaja con las dos; si no, su mes (cargos y cobros)", () => {
  const movida = { mes: "2026-12", date: "2027-01-08", importe: 300 };
  const propia = { mes: "2027-01", date: "2027-01-12", importe: 300, cierta: true };
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2027-01-08", amount: -300 }, movida, propia }), { decision: "movida", mes: "2026-12" }, "el 8: la de diciembre (la de enero espera al 12; −4 días no encaja)");
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2027-01-10", amount: -300 }, movida, propia }), { decision: "revisar", mes: "", candidatos: ["2026-12", "2027-01"] }, "el 10 encaja con las dos: por revisar, no se marca la de enero");
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2027-01-16", amount: -300 }, movida, propia }), { decision: "", mes: "" }, "el 16 no encaja con la movida: su mes");
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2027-01-08", amount: -250 }, movida, propia }).decision, "", "otro importe: su mes, como siempre");
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2027-01-10", amount: -300 }, movida, propia: { ...propia, satisfecha: true } }).decision, "movida", "la propia de enero ya llegó: la movida");
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2027-01-08", amount: -300 }, movida: { ...movida, satisfecha: true }, propia }).decision, "", "la movida ya llegó: su mes");
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2027-01-08", amount: -300 }, movida, propia: { ...propia, date: "2027-01-08", cierta: false } }).decision, "revisar", "la propia con fecha estimada: basta el importe para dudar");
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2026-12-30", amount: -300 }, movida, propia }).decision, "", "un movimiento de diciembre no es del cruce");
  // Cobros: la misma vara (importe ± 2 %).
  const cobro = { mes: "2026-12", date: "2027-01-05", importe: 1000 };
  assert.deepEqual(O.imputarCruce({ movimiento: { date: "2027-01-06", amount: 1010 }, movida: cobro, propia: { mes: "2027-01", date: "2027-01-15", importe: 1000, cierta: true } }), { decision: "movida", mes: "2026-12" });
  assert.equal(O.imputarCruce({ movimiento: { date: "2027-01-06", amount: 1000 }, movida: cobro, propia: { mes: "2027-01", date: "2027-01-09", importe: 1000, cierta: true } }).decision, "revisar");
  // Registrar desde la Agenda o la bandeja la ocurrencia de diciembre pintada el 8/01 escribe en diciembre: la de enero se conserva.
  const r = O.resolverOcurrencia({ item: { serie: "expense|seguro", label: "Seguro de prueba", kind: "outflow", amount: 300, date: "2027-01-08", mes: "2026-12" }, respuesta: "llego", today: "2027-01-09" });
  assert.deepEqual([r.ok, r.mes, r.efecto], [true, "2026-12", { tipo: "real", importe: 300 }]);
});

test("F4 casación: el motor de fechas no toma el real casado con diciembre (ni el que está por revisar) como la mensualidad propia de enero; el homónimo no se toca", () => {
  const sandbox = { transacciones: [], ...miembros };
  vm.createContext(sandbox);
  vm.runInContext([
    bloque("function dateFromMonthKey", "function defaultBalanceDate"),
    bloque("function normalizedText", "function isCarPlanningRow"),
    "function displayLabelForRow(row) { return row.label; }",
    fs.readFileSync(path.join(raiz, "canonical-timing.js"), "utf8"),
    "this.crear = (mesDe) => FinanceCanonicalTiming.createTimingEngine({ displayLabelForRow, normalizedText, dateFromMonthKey, monthEndDate, lastBusinessDayOfMonth, isoLocalDate, localDateFromIso, shortDate, dateWithMonthLabel, transactions: () => transacciones, mesDeMovimiento: mesDe });",
  ].join("\n"), sandbox);
  const t = { date: "2027-01-08", month: "2027-01", amount: -300, movement: "RECIBO SEGURO PRUEBA", details: "" };
  sandbox.transacciones.push(t);
  const fila = { label: "Seguro prueba" };
  const normal = sandbox.crear(undefined);
  assert.equal(plano(normal.expenseTimingFromMovements(fila, { key: "2027-01" }, 300))?.date, "2027-01-08", "sin casación, se toma como la de enero (lo de antes)");
  const casado = sandbox.crear((tx) => (tx === t ? "2026-12" : tx.month));
  assert.equal(casado.expenseTimingFromMovements(fila, { key: "2027-01" }, 300), null, "casado con diciembre: la de enero sigue esperándose");
  assert.equal(plano(casado.expenseTimingFromMovements(fila, { key: "2026-12" }, 300))?.date, "2027-01-08", "y llega para diciembre");
  const revisar = sandbox.crear((tx) => (tx === t ? "" : tx.month));
  assert.equal(revisar.expenseTimingFromMovements(fila, { key: "2027-01" }, 300), null, "por revisar: ninguno");
  assert.equal(revisar.expenseTimingFromMovements(fila, { key: "2026-12" }, 300), null);
  // Homónimo: otra partida con el mismo nombre y otra serie. Lo movido es por serie: la otra no se arrastra ni se casa.
  assert.deepEqual(O.arrastres({ moves: { "expense|seguro|2026-12": { date: "2027-01-08" } } }, "2027-01").map((a) => a.serie), ["expense|seguro"]);
  assert.equal(O.fechaMovida({ moves: { "expense|seguro|2026-12": { date: "2027-01-08" } } }, "expense|seguro-2", "2026-12"), null);
});

test("F4 cableado de la revisión: versión del motor, gancho al importar, mes del real en app.js, sin pregunta duplicada y Repaso", () => {
  const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
  assert.match(html, /<script defer src="canonical-ocurrencias\.js\?v=20261222importe"><\/script>/);
  const imp = fs.readFileSync(path.join(raiz, "importar-extracto-ui.js"), "utf8");
  const a = imp.indexOf("expectedAutoConfirmOnImport(incoming)");
  const b = imp.indexOf("llegaraTardeImputarAlImportar?.(incoming)");
  const c = imp.indexOf("const appliedActuals = applyMovementMappingsToActuals();");
  assert.ok(a > 0 && b > a && c > b, "tras DEC-12 y antes de pasar los movimientos a los reales, dentro del lote");
  const src = codigoApp();
  assert.match(src, /mesDeMovimiento: \(t\) => globalThis\.llegaraTardeMesDeMovimiento\?\.\(t\) \?\? t\.month \}\)\)/);
  assert.match(src, /globalThis\.llegaraTardeArrastrar\?\.\(months, options\)/);
  assert.match(src, /if \(mapping\.revisar\) return;/);
  assert.match(src, /monthByKey\(mapping\.mes \|\| transaction\.month, /);
  const esp = fs.readFileSync(path.join(raiz, "esperados-ui.js"), "utf8");
  assert.match(esp, /filter\(\(e\) => !enRevision\?\.has\(e\.id\)\)/);
  const vista = fs.readFileSync(path.join(raiz, "views/llegara-tarde.js"), "utf8");
  assert.match(vista, /repasoV2Render\(\)/, "el Repaso se repinta con el selector");
  assert.doesNotMatch(vista, /O\?\.limiteLlegaraTarde \|\| !O\?\.avisoMinimo/, "sin la salvaguarda de motor antiguo en caché: el motor va versionado");
});
