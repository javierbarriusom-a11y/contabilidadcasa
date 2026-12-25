const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const C = require("../views/cola-fechas.js");
const CD = require("../canonical-charge-days.js");

// PV-6 (20/12/2026) · «Cola de fechas por confirmar». Datos SINTÉTICOS: partidas y cifras inventadas, ningún comercio ni cuenta del hogar.
const read = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const HOY = "2027-03-10";

/** Filas diarias de prueba: saldo inicial, un evento por cada pago en su día; points[0] apertura y points[i + 1] tras events[i]. */
function filas({ desde = HOY, dias = 120, saldo = 5000, eventos = [] } = {}) {
  const rows = [];
  let total = saldo;
  const d = new Date(`${desde}T00:00:00Z`);
  for (let i = 0; i < dias; i += 1) {
    const date = d.toISOString().slice(0, 10);
    const delDia = eventos.filter((e) => e.date === date);
    const points = [{ total }];
    delDia.forEach((e) => {
      total += (e.kind === "income" ? 1 : -1) * e.amount;
      points.push({ total });
    });
    rows.push({ date, total, events: delDia.map((e) => ({ ...e })), points });
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return rows;
}

const item = (extra) => ({ certeza: "probable", kind: "outflow", porQue: "día estimado: sin día conocido, la app lo pone el 8", ...extra });

test("PV-6 · propuesta: sin historial no inventa; con un mes tampoco", () => {
  const nada = C.proponerDia([], { today: HOY });
  assert.equal(nada.propone, false);
  assert.equal(nada.motivo, "sin-historial");
  assert.match(C.propuestaTexto(nada), /no hay un día que proponer/);
  const uno = C.proponerDia([{ date: "2027-02-14", amount: -90 }], { today: HOY });
  assert.equal(uno.propone, false);
  assert.equal(uno.motivo, "un-solo-mes");
  assert.match(C.propuestaTexto(uno), /el día 14/);
});

test("PV-6 · propuesta: concentrada → el día habitual; un movimiento por mes (el recibo, no un cargo suelto); lo de hoy en adelante no cuenta", () => {
  const p = C.proponerDia([
    { date: "2026-12-15", amount: -60 }, { date: "2027-01-16", amount: -60 }, { date: "2027-02-15", amount: -60 },
    { date: "2027-02-03", amount: -4 }, // cargo suelto del mismo mes: menor importe, no cuenta
    { date: "2027-03-10", amount: -60 }, // hoy: aún no es historial
  ], { today: HOY });
  assert.equal(p.propone, true);
  assert.equal(p.criterio, "habitual");
  assert.equal(p.dia, 15);
  assert.deepEqual(p.dias, [15, 16, 15]);
  assert.equal(C.propuestaTexto(p), "Los últimos 3 meses se cargó los días 15, 16 y 15: se propone el día 15.");
});

test("PV-6 · propuesta: dispersa → la prudente (pago: la más temprana; cobro: la más tardía) y lo dice", () => {
  const movs = [{ date: "2026-12-03", amount: -80 }, { date: "2027-01-20", amount: -80 }, { date: "2027-02-11", amount: -80 }];
  const pago = C.proponerDia(movs, { today: HOY, kind: "outflow" });
  assert.equal(pago.criterio, "prudente");
  assert.equal(pago.disperso, true);
  assert.equal(pago.dia, 3);
  assert.match(C.propuestaTexto(pago), /días dispersos \(3, 20 y 11\): no hay un día fijo\. Sugerencia prudente: el día 3, el más temprano visto\. Si sabéis el día exacto, ponedlo con «Otra fecha»\./);
  const cobro = C.proponerDia(movs, { today: HOY, kind: "income" });
  assert.equal(cobro.dia, 20);
});

test("PV-6 · propuesta: todos el último día de su mes → fin de mes; como mucho los últimos 6 meses", () => {
  const p = C.proponerDia([{ date: "2026-11-30", amount: -50 }, { date: "2026-12-31", amount: -50 }, { date: "2027-02-28", amount: -50 }], { today: HOY });
  assert.equal(p.dia, C.FIN_DE_MES);
  assert.equal(C.fechaDelMes("2027-04", C.FIN_DE_MES), "2027-04-30");
  assert.equal(C.fechaDelMes("2027-02", 31), "2027-02-28");
  const muchos = Array.from({ length: 10 }, (_, i) => ({ date: `2026-${String(i + 1).padStart(2, "0")}-${i < 5 ? "02" : "20"}`, amount: -10 }));
  const ultimos = C.proponerDia(muchos, { today: HOY });
  assert.equal(ultimos.n, 6);
  assert.deepEqual(ultimos.dias, [2, 20, 20, 20, 20, 20]);
});

test("PV-6 · efecto en el mínimo: adelantar un pago baja el mínimo entre el día nuevo y el viejo; atrasarlo no lo baja; un cobro que se atrasa sí", () => {
  const eventos = [
    { date: "2027-04-08", amount: 700, kind: "outflow", serie: "expense|seguro", label: "Seguro" },
    { date: "2027-04-05", amount: 1000, kind: "outflow", serie: "expense|otro", label: "Otro" },
    { date: "2027-04-28", amount: 2000, kind: "income", serie: "income|nomina", label: "Nómina" },
  ];
  const rows = filas({ eventos });
  const occ = [{ date: "2027-04-08", amount: 700, kind: "outflow", serie: "expense|seguro" }];
  // Mínimo actual: 5000 − 1000 − 700 = 3300 (desde el 8 hasta la nómina).
  const antes = C.efectoEnMinimo(rows, occ, { today: HOY, dia: 8 });
  assert.equal(antes.antes.low, 3300);
  assert.equal(antes.diferencia, 0);
  const pronto = C.efectoEnMinimo(rows, occ, { today: HOY, dia: 1 });
  assert.equal(pronto.despues.low, 3300, "el mínimo es el mismo nivel: adelantarlo no lo baja más allá de 3300");
  // Con el otro pago DESPUÉS del día 8, adelantar el seguro no cambia el mínimo; con un pago que el día 3 deja el saldo justo, sí:
  const rows2 = filas({ saldo: 1500, eventos: [{ date: "2027-04-03", amount: 1200, kind: "outflow", serie: "expense|x", label: "X" }, { date: "2027-04-04", amount: 1500, kind: "income", serie: "income|y", label: "Y" }, ...eventos.slice(0, 1)] });
  const base = C.efectoEnMinimo(rows2, occ, { today: HOY, dia: 8 });
  assert.equal(base.antes.low, 300);
  const adelantado = C.efectoEnMinimo(rows2, occ, { today: HOY, dia: 2 });
  assert.equal(adelantado.despues.low, -400);
  assert.equal(adelantado.diferencia, -700);
  const atrasado = C.efectoEnMinimo(rows2, occ, { today: HOY, dia: 20 });
  assert.equal(atrasado.diferencia, 0, "atrasar un pago no baja el mínimo");
  const nomina = [{ date: "2027-04-28", amount: 2000, kind: "income", serie: "income|nomina" }];
  const rows3 = filas({ saldo: 500, eventos: [eventos[2], { date: "2027-04-29", amount: 2200, kind: "outflow", serie: "expense|z", label: "Z" }] });
  assert.equal(C.efectoEnMinimo(rows3, nomina, { today: HOY, dia: C.FIN_DE_MES }).diferencia, -2000);
});

test("PV-6 · efecto en el mínimo: nunca antes de hoy y no mueve importes (la suma de lo que sale es la misma)", () => {
  const rows = filas({ eventos: [{ date: "2027-03-20", amount: 300, kind: "outflow", serie: "expense|a", label: "A" }] });
  const occ = [{ date: "2027-03-20", amount: 300, kind: "outflow", serie: "expense|a" }];
  const r = C.efectoEnMinimo(rows, occ, { today: HOY, dia: 1 });
  // Llevado a hoy (el 1 ya pasó): el saldo final (último punto) es el mismo, solo cambia CUÁNDO.
  assert.equal(r.movidas, 1);
  const ultimo = rows.at(-1).total;
  const sinCambio = C.efectoEnMinimo(rows, occ, { today: HOY, dia: 20 });
  assert.equal(sinCambio.movidas, 0);
  assert.equal(r.antes.low, ultimo, "antes, lo más bajo es el final");
  assert.equal(r.despues.low, ultimo, "después, también: la cifra no cambia, solo el día");
  assert.equal(C.efectoEnMinimo([], occ, { today: HOY, dia: 1 }), null);
});

test("PV-6 · la cola: solo pagos estimados con partida, una entrada por partida, ordenada por lo que puede bajar el mínimo; saltar no la vacía para siempre", () => {
  const eventos = [
    { date: "2027-04-03", amount: 1200, kind: "outflow", serie: "expense|x", label: "X" },
    { date: "2027-04-04", amount: 1500, kind: "income", serie: "income|y", label: "Y" },
    { date: "2027-04-08", amount: 700, kind: "outflow", serie: "expense|seguro", label: "Seguro" },
    { date: "2027-05-08", amount: 700, kind: "outflow", serie: "expense|seguro", label: "Seguro" },
    { date: "2027-04-08", amount: 900, kind: "outflow", serie: "expense|grande", label: "Grande" },
    { date: "2027-04-08", amount: 50, kind: "outflow", serie: "", label: "Sin partida" },
    { date: "2027-04-30", amount: 2000, kind: "income", serie: "income|z", label: "Z" },
  ];
  const rows = filas({ saldo: 2500, eventos });
  const items = [
    item({ date: "2027-04-08", amount: 700, serie: "expense|seguro", label: "Seguro" }),
    item({ date: "2027-05-08", amount: 700, serie: "expense|seguro", label: "Seguro" }),
    item({ date: "2027-04-08", amount: 900, serie: "expense|grande", label: "Grande" }),
    item({ date: "2027-04-08", amount: 50, serie: "", label: "Sin partida" }),
    item({ date: "2027-04-03", amount: 1200, serie: "expense|x", label: "X", certeza: "cierto" }),
    item({ date: "2027-04-04", amount: 1500, serie: "income|y", label: "Y", kind: "income" }),
  ];
  // «Seguro» se ha cargado siempre el 2 (lo más pronto visto: el 2); «Grande», siempre el 20: su fecha estimada ya es prudente.
  const historial = (serie) => (serie === "expense|seguro"
    ? [{ date: "2026-12-02", amount: -700 }, { date: "2027-01-02", amount: -700 }, { date: "2027-02-02", amount: -700 }]
    : serie === "expense|grande" ? [{ date: "2027-01-20", amount: -900 }, { date: "2027-02-20", amount: -900 }] : []);
  const m = C.construir({ rows, today: HOY, items, historial });
  assert.equal(m.total, 2, "sin cobros, sin días ciertos y sin líneas sin partida");
  assert.deepEqual(m.cola.map((c) => c.serie), ["expense|seguro", "expense|grande"], "el que puede bajar el mínimo va primero aunque pese menos");
  assert.equal(m.cola[0].veces, 2);
  assert.equal(m.cola[0].peor, 2);
  assert.ok(m.cola[0].riesgo > 0);
  assert.equal(m.cola[1].riesgo, 0);
  assert.equal(m.cola[1].propuesta.dia, 20);
  const saltada = C.construir({ rows, today: HOY, items, historial, saltadas: new Set(["expense|seguro"]) });
  assert.deepEqual(saltada.cola.map((c) => c.serie), ["expense|grande"]);
  assert.equal(saltada.saltadas, 1);
  // Sin historial: se ordena con el peor día plausible (el 1) y no se propone nada.
  const sinHist = C.construir({ rows, today: HOY, items });
  assert.equal(sinHist.cola[0].propuesta.propone, false);
  assert.equal(sinHist.cola[0].peor, 1);
  // Repartida: sin propuesta.
  const rep = C.construir({ rows, today: HOY, items, historial, repartidas: new Set(["expense|grande"]) });
  assert.equal(rep.cola.find((c) => c.serie === "expense|grande").propuesta.motivo, "repartida");
  assert.deepEqual(C.construir({ rows, today: HOY, items: [] }), { total: 0, cola: [], saltadas: 0 });
});

test("PV-6 · confirmar escribe SOLO el día de cargo de la partida (ningún importe) y deshacer lo deja como estaba", () => {
  const vacio = { series: {} };
  const confirmado = CD.setDay(vacio, "expense|seguro", "2", { source: "sugerido", now: "2027-03-10T10:00:00Z" });
  assert.deepEqual(Object.keys(confirmado.series), ["expense|seguro"]);
  assert.deepEqual(Object.keys(confirmado.series["expense|seguro"]).sort(), ["day", "source", "updatedAt"], "solo día, fuente y hora: ningún importe");
  assert.equal(confirmado.series["expense|seguro"].day, 2);
  assert.deepEqual(CD.setDay(confirmado, "expense|seguro", "", { source: "declarado" }), vacio, "deshacer sin día previo: vuelve a la fecha estimada");
  const previo = CD.setDay(vacio, "expense|seguro", "eom", { source: "declarado", now: "x" });
  const otra = CD.setDay(previo, "expense|seguro", "9", { source: "declarado", now: "y" });
  assert.equal(CD.setDay(otra, "expense|seguro", previo.series["expense|seguro"].day, { source: "declarado", now: "x" }).series["expense|seguro"].day, "eom");
  // La vista escribe con saveChargeDays (el almacén de siempre) y nada más: ni el plan ni los importes.
  const vista = read("views/cola-fechas.js");
  assert.match(vista, /const cambio = \[serie, dia === "" \? "" : String\(dia\), source\];/);
  assert.match(vista, /g\(\)\.saveChargeDays\(\[cambio\], aviso\)/, "un solo cambio, de una sola serie");
  assert.doesNotMatch(vista, /seriesOverrides|customPlanningRows|storageSet|localStorage/);
});

test("PV-6 · cableado: tras «Por revisar» en Previsión, plegada, en la caché sin conexión y en la web publicada", () => {
  const html = read("index.html");
  assert.ok(html.indexOf('src="views/cola-fechas.js?v=') > html.indexOf('src="views/prevision-v2.js?v='));
  assert.ok(html.indexOf('src="views/cola-fechas.js?v=') < html.indexOf('src="app.js?v='));
  assert.match(read("service-worker.js"), /"\.\/views\/cola-fechas\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"views\/cola-fechas\.js"/);
  const prev = read("views/prevision-v2.js");
  assert.ok(prev.indexOf("FinanceColaFechas?.html(") > prev.indexOf("${previsionV2PorRevisarHtml({ rows, today, floor })}"));
  assert.match(prev, /hasAttribute\("data-prevision-v2-cola"\) && globalThis\.FinanceColaFechas\?\.abrir\(\)/, "el enlace de la nota del gráfico la abre");
  assert.equal(C.html({ rows: [], today: HOY, floor: 0 }), "", "sin navegador no pinta nada");
});

// Revisión de Codex en #883: «Deshacer» compara lo que quedó guardado con lo que hay ahora; si la serie cambió después, la conserva y avisa.
test("PV-6 · deshacer: restaura la entrada previa EXACTA solo si la serie sigue como quedó al confirmar", () => {
  const previo = { day: "eom", source: "declarado", updatedAt: "2027-01-02T08:00:00Z" };
  const guardado = { day: 2, source: "sugerido", updatedAt: "2027-03-10T10:00:00Z" };
  assert.deepEqual(C.planDeshacer({ actual: { ...guardado }, guardado, previo }), { restaurar: true, entrada: previo }, "igual: vuelve la previa con su fuente y su hora");
  assert.deepEqual(C.planDeshacer({ actual: { ...guardado }, guardado, previo: null }), { restaurar: true, entrada: null }, "sin día previo: se quita");
  for (const actual of [
    { ...guardado, day: 10 },
    { ...guardado, source: "declarado" },
    { ...guardado, updatedAt: "2027-03-10T10:05:00Z" }, // el mismo día vuelto a guardar en Partidas también es una edición posterior
    null, // la quitaron en Partidas («sin indicar»)
  ]) assert.deepEqual(C.planDeshacer({ actual, guardado, previo }), { restaurar: false, motivo: "cambiada" }, JSON.stringify(actual));
  assert.equal(C.mismaEntrada({ day: 2, source: "sugerido", updatedAt: "x" }, { day: "2", source: "sugerido", updatedAt: "x" }), true);
  assert.equal(C.mismaEntrada(null, null), true);
});

test("PV-6 · deshacer sobre el almacén: A editada después se conserva; B cambiada no se toca al deshacer A", () => {
  const A = "expense|seguro";
  const B = "expense|gimnasio";
  const inicial = CD.setDay({ series: {} }, B, "5", { source: "declarado", now: "t0" });
  // Confirmar A desde la cola: se guarda lo que quedó para A.
  const tras = CD.setDay(inicial, A, "2", { source: "sugerido", now: "t1" });
  const previoA = inicial.series[A] || null;
  const guardadoA = tras.series[A];
  // Caso 1: A se cambia después (Plan › Partidas) → deshacer no escribe.
  const editada = CD.setDay(tras, A, "12", { source: "declarado", now: "t2" });
  assert.deepEqual(C.planDeshacer({ actual: editada.series[A], guardado: guardadoA, previo: previoA }), { restaurar: false, motivo: "cambiada" });
  // Caso 2: B se cambia después → deshacer A la quita (no tenía día) y B queda exactamente como la dejaron.
  const conB = CD.setDay(tras, B, "20", { source: "declarado", now: "t3" });
  const plan = C.planDeshacer({ actual: conB.series[A], guardado: guardadoA, previo: previoA });
  assert.deepEqual(plan, { restaurar: true, entrada: null });
  const deshecho = CD.setDay(conB, A, "", { source: "declarado" });
  assert.equal(deshecho.series[A], undefined);
  assert.deepEqual(deshecho.series[B], { day: 20, source: "declarado", updatedAt: "t3" });
  // Con día previo, vuelve idéntico (día, fuente y hora) gracias a la hora que pasa «Deshacer».
  const conPrevio = CD.setDay(inicial, A, "eom", { source: "declarado", now: "t-1" });
  const tras2 = CD.setDay(conPrevio, A, "2", { source: "sugerido", now: "t1" });
  const plan2 = C.planDeshacer({ actual: tras2.series[A], guardado: tras2.series[A], previo: conPrevio.series[A] });
  assert.deepEqual(CD.setDay(tras2, A, plan2.entrada.day, { source: plan2.entrada.source, now: plan2.entrada.updatedAt }), conPrevio);
  // saveChargeDays acepta esa hora (cuarto elemento) y, sin ella, pone la de ahora.
  assert.match(read("partidas-ui.js"), /\[key, value, source, now\]\) => engine\.setDay\(current, key, value, \{ source, now: now === undefined \? new Date\(\)\.toISOString\(\) : now \}\)/);
});

test("PV-6 · cobros fuera (aplazados hasta definir su almacenamiento); alcance a la vista antes de confirmar; N164 sin accesos nuevos", () => {
  const rows = filas({ eventos: [] });
  const items = [
    item({ serie: "income|extra", kind: "income", label: "Cobro ficticio", date: "2027-04-08", amount: 300 }),
    item({ serie: "expense|seguro", label: "Seguro ficticio", date: "2027-04-08", amount: 90 }),
  ];
  assert.deepEqual(C.construir({ rows, today: HOY, items }).cola.map((c) => c.serie), ["expense|seguro"]);
  const vista = read("views/cola-fechas.js");
  assert.match(vista, /Se aplicará a todos los meses de esta partida\.<\/strong> Para mover solo una fecha, usa la Agenda \(«Mover fecha · Solo esta vez»\)/);
  assert.match(vista, /aria-describedby="colaFechasAlcance"/);
  assert.ok(vista.indexOf("${alcanceHtml()}") < vista.indexOf('<div class="cola-fechas-acciones">'), "el alcance va antes de las acciones");
  assert.doesNotMatch(read("views/prevision-v2.js"), /FinanceColaFechas\?\.accesoHtml|data-cola-fechas-accion="ir"/, "«Por revisar» (N164) sin accesos nuevos");
  assert.doesNotMatch(vista, /accesoHtml/);
});
