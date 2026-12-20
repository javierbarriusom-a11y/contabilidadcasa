const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// PV-5 (20/12/2026) · «Ver sin ingresos probables e inciertos» (views/prevision-sin-inciertos.js; docs/rediseno/PV5_SIN_INCIERTOS.md). Con los motores de verdad
// (mensual, entrada diaria y diario) y datos FICTICIOS: una nómina sin declarar y un alquiler de local declarado «incierto» en WP-35.

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const SI = require("../views/prevision-sin-inciertos.js");
const S = require("../canonical-stress-scenarios.js");
const W = require("../canonical-forecast-layers.js");
const deps = { monthly: require("../canonical-engine.js"), dailyInput: require("../canonical-daily-input.js"), daily: require("../canonical-daily-engine.js"), dailyOptions: { operatingReserve: 0 } };

const mes = (k, { income = 3500, variable = 600, local = 500 } = {}) => ({
  monthKey: k, month: k, income, prePayrollIncome: 0, coreSpend: 2000 + variable, variableOperationalSpend: variable, car: 0, refi: 0, projectOutflow: 0, endOfMonthOutflows: 0, mainPayrollDate: `${k}-28`,
  incomeEvents: [{ concept: "Nómina ficticia", serie: "income|nomina", amount: 3000, date: `${k}-28` }, ...(local ? [{ concept: "Local ficticio", serie: "income|local", amount: local, date: `${k}-10` }] : [])],
  expenseEvents: [{ concept: "Hipoteca ficticia", serie: "expense|hipo", amount: 2000, date: `${k}-05`, field: "fixedCoreSpend" }],
});
const entrada = (meses = ["2026-12", "2027-01", "2027-02"], opciones = {}) => ({
  openingBalances: { checking: 1500, savings: 500 },
  policy: { incomeFactor: 1, annualIncomeGrowth: 0, expenseFactor: 1, annualInflation: 0, plannedMonthlySaving: 0, autoCapSavings: true, operatingReserve: 0 },
  months: meses.map((k) => mes(k, opciones)),
});
const storeIncierto = (claves = ["income:income|local"]) => W.normalizeStore({ incomes: Object.fromEntries(claves.map((k) => [k, { level: "incierto", probability: 40 }])) });
const formatos = { importe: (v) => `${Math.round(v)} €`, euros: (v) => `${Math.round(v)} €`, fecha: (d) => d };

test("PV-5 · casado por identidad: la clave de WP-35 de una serie del motor; los gastos y el reparto sin serie nunca casan", () => {
  assert.equal(SI.clave("income|local"), "income:income|local");
  assert.equal(SI.clave("expense|hipo"), "");
  assert.equal(SI.clave(""), "");
  const store = storeIncierto();
  assert.deepEqual(SI.declarado(store, "income|local"), { level: "incierto", probability: 40 });
  assert.equal(SI.declarado(store, "income|nomina"), null, "sin declarar = confirmado: se queda");
  assert.equal(SI.ID, "sin-inciertos");
  assert.equal(SI.ETIQUETA, "Ver sin ingresos probables e inciertos");
});

test("PV-5 · candidatos: solo lo declarado, pendiente y dentro del horizonte visible (ni antes de hoy ni después del último día)", () => {
  const input = entrada();
  const { rows } = S.run(input, deps);
  const lista = SI.candidatos(rows, storeIncierto(), { today: "2026-12-15", to: "2027-01-31" });
  assert.deepEqual(lista.items.map((i) => [i.serie, i.mes, i.date, i.amount, i.level]), [["income|local", "2027-01", "2027-01-10", 500, "incierto"]], "el 10/12 ya pasó y el 10/2 cae fuera");
  assert.equal(lista.total, 500);
  const probable = W.normalizeStore({ incomes: { "income:income|local": { level: "probable" }, "income:income|nomina": { level: "probable", probability: 90 } } });
  const ambos = SI.candidatos(rows, probable, { today: "2026-12-15", to: "2027-02-28" });
  assert.equal(ambos.items.length, 5, "probables e inciertos: nómina 28/12, 28/1, 28/2 y local 10/1, 10/2");
  assert.deepEqual(ambos.items.map((i) => i.date), ["2026-12-28", "2027-01-10", "2027-01-28", "2027-02-10", "2027-02-28"], "por fecha");
});

test("PV-5 · sin candidatos: sin nada declarado, o declarado solo fuera del horizonte, no hay prueba (ni entrada ni pista en la pantalla)", () => {
  const input = entrada();
  const { rows } = S.run(input, deps);
  assert.deepEqual(SI.candidatos(rows, W.normalizeStore({}), { today: "2026-12-01", to: "2027-02-28" }).items, []);
  assert.deepEqual(SI.candidatos(rows, storeIncierto(), { today: "2026-12-11", to: "2026-12-31" }).items, [], "el único cobro del local de diciembre ya pasó");
  const prueba = SI.evaluar({ S, input, rows, deps, store: W.normalizeStore({}), today: "2026-12-01", to: "2027-02-28" });
  assert.equal(prueba.applied, false);
  assert.equal(SI.frases(prueba, formatos), null);
  assert.equal(SI.preparar({ rows, today: "2026-12-01", to: "2027-02-28", floor: 0 }), null, "sin navegador (y sin ?v3=1) no hay entrada");
});

test("PV-5 · ingreso parcial o ya cobrado: lo que llegó se conserva entero (es real) y solo se quita lo pendiente", () => {
  const input = entrada();
  const { rows } = S.run(input, deps);
  const llamadas = [];
  const realizada = (serie, m) => (llamadas.push(`${serie}|${m}`), serie === "income|local" && m === "2027-01");
  const lista = SI.candidatos(rows, storeIncierto(), { today: "2026-12-15", to: "2027-02-28", realizada });
  assert.deepEqual(lista.items.map((i) => i.mes), ["2027-02"]);
  assert.deepEqual(lista.conservados.map((i) => i.mes), ["2027-01"], "enero ya llegó (aunque fuera por menos): se dice y se deja");
  assert.deepEqual(llamadas, ["income|local|2027-01", "income|local|2027-02"]);
  const prueba = SI.evaluar({ S, input, rows, deps, store: storeIncierto(), today: "2026-12-15", to: "2027-02-28", realizada });
  const cobrosEnero = prueba.rows.filter((r) => r.date.startsWith("2027-01")).flatMap((r) => r.events.filter((e) => e.kind === "income").map((e) => [e.serie, e.amount]));
  assert.deepEqual(cobrosEnero, [["income|local", 500], ["income|nomina", 3000]], "el cobrado de enero sigue en la trayectoria");
});

test("PV-5 · cruce de mes: una ocurrencia que pertenece a diciembre y cae en enero se identifica por su mes y se quita de donde está", () => {
  const input = entrada(["2027-01", "2027-02"]);
  // Lo movido por el hogar del mes anterior (fase 4, canonical-ocurrencias.js conArrastres): lleva su mes original.
  input.months[0].incomeEvents.unshift({ concept: "Local ficticio", serie: "income|local", mes: "2026-12", amount: 500, date: "2027-01-03" });
  input.months[0].income += 500;
  const { rows } = S.run(input, deps);
  const vistos = [];
  const lista = SI.candidatos(rows, storeIncierto(), { today: "2027-01-01", to: "2027-01-31", realizada: (s, m) => (vistos.push(m), false) });
  assert.deepEqual(lista.items.map((i) => [i.mes, i.date]), [["2026-12", "2027-01-03"], ["2027-01", "2027-01-10"]]);
  assert.deepEqual(vistos, ["2026-12", "2027-01"], "«¿llegó?» se pregunta por el mes al que pertenece, no por el de su fecha");
  const cambio = SI.aplicar(input, lista.items);
  assert.equal(cambio.quitados, 2);
  assert.deepEqual(cambio.input.months[0].incomeEvents.map((e) => e.serie), ["income|nomina"]);
  assert.equal(cambio.input.months[0].income, 3000);
  assert.equal(cambio.input.months[1].incomeEvents.length, 2, "febrero, fuera del horizonte, intacto");
});

test("PV-5 · el resto del mes no se mueve: el ingreso del mes baja en la misma proporción que pesaba el cobro quitado", () => {
  const input = entrada(["2027-01"], { income: 3150 }); // ajuste de ingresos (GOB-20): el mes vale menos que la suma de sus cobros
  const { rows } = S.run(input, deps);
  const nomina = (filas) => filas.flatMap((r) => r.events).find((e) => e.serie === "income|nomina").amount;
  const prueba = SI.evaluar({ S, input, rows, deps, store: storeIncierto(), today: "2027-01-01", to: "2027-01-31" });
  assert.equal(prueba.applied, true);
  assert.equal(nomina(prueba.rows), nomina(rows), "la nómina pesa lo mismo con y sin el local");
  assert.equal(prueba.info.total, 450, "lo que el local aportaba de verdad a la caja (3.150 × 500 / 3.500)");
});

test("PV-5 · el mínimo con su fecha en los dos trazos, y el mínimo sin cambio cuando lo quitado cae después", () => {
  const input = entrada();
  const { rows } = S.run(input, deps);
  const prueba = SI.evaluar({ S, input, rows, deps, store: storeIncierto(), today: "2027-01-01", to: "2027-02-28", floor: 0 });
  assert.equal(prueba.applied, true);
  assert.ok(prueba.comparison.low.value < prueba.comparison.baseLow.value);
  const t = SI.frases(prueba, formatos);
  assert.match(t.principal, /^Sin los 2 ingresos probables e inciertos de este horizonte \(1000 €\), el punto más bajo baja de -?\d+ € el \d{4}-\d{2}-\d{2} a -?\d+ € el \d{4}-\d{2}-\d{2}\.$/);
  assert.equal(t.sinCambio, false);
  assert.equal(t.tipo, prueba.comparison.crossesFloor ? "nuevo" : "no", "el plan no baja del suelo: o primer cruce o nada");
  assert.equal(prueba.comparison.baseCrossesFloor, false);
  // Sin variable en enero, el saldo queda plano tras el último pago: quitar la nómina del 28/1 iguala el mínimo y no lo mueve de día.
  const plano = entrada(["2027-01"], { variable: 0, local: 0, income: 3000 });
  const base = S.run(plano, deps).rows;
  const igual = SI.evaluar({ S, input: plano, rows: base, deps, store: storeIncierto(["income:income|nomina"]), today: "2027-01-06", to: "2027-01-31" });
  const ti = SI.frases(igual, formatos);
  assert.equal(ti.sinCambio, true);
  assert.match(ti.principal, /^Sin el ingreso probable o incierto de este horizonte \(3000 €\), el punto más bajo no cambia: -?\d+ € el 2027-01-\d{2}\.$/);
});

test("PV-5 · suelo: primer cruce frente a déficit que ya existía; con cifras ocultas, sin importes", () => {
  const base = { preset: SI.PRESET, applied: true, info: { items: [{}, {}], total: 900 }, comparison: { baseLow: { value: 300, date: "2027-01-09" }, low: { value: -200, date: "2027-01-27" }, baseCrossesFloor: false, crossesFloor: true, crossDate: "2027-01-12" } };
  const nuevo = SI.frases(base, formatos);
  assert.equal(nuevo.tipo, "nuevo");
  assert.equal(nuevo.suelo, "Bajaríais del suelo por primera vez el 2027-01-12.");
  const previo = SI.frases({ ...base, comparison: { ...base.comparison, baseCrossesFloor: true, baseCrossDate: "2027-01-20" } }, formatos);
  assert.equal(previo.tipo, "previo");
  assert.equal(previo.suelo, "El plan ya baja del suelo el 2027-01-20: ese déficit ya existía; sin estos ingresos llegaría antes, el 2027-01-12.");
  const igualDia = SI.frases({ ...base, comparison: { ...base.comparison, baseCrossesFloor: true, baseCrossDate: "2027-01-12" } }, formatos);
  assert.equal(igualDia.suelo, "El plan ya baja del suelo el 2027-01-12: ese déficit ya existía.");
  const no = SI.frases({ ...base, comparison: { ...base.comparison, crossesFloor: false, crossDate: null } }, formatos);
  assert.equal(no.suelo, "No bajáis del suelo ni sin ellos.");
  const oculto = SI.frases(base, formatos, { ocultas: true });
  assert.equal(oculto.principal, "Sin los 2 ingresos probables e inciertos de este horizonte, el punto más bajo baja y pasa del 2027-01-09 al 2027-01-27.");
  assert.doesNotMatch(`${oculto.principal} ${oculto.suelo}`, /€| 300| -200|900/);
});

test("PV-5 · plan intacto: no muta la entrada y la vista no escribe en ningún almacén", () => {
  const input = entrada();
  const copia = JSON.parse(JSON.stringify(input));
  const { rows } = S.run(input, deps);
  const filas = JSON.stringify(rows);
  SI.evaluar({ S, input, rows, deps, store: storeIncierto(), today: "2026-12-15", to: "2027-02-28" });
  assert.deepEqual(input, copia, "la entrada del plan no cambia");
  assert.equal(JSON.stringify(rows), filas, "la trayectoria del plan no cambia");
  const vista = read("views/prevision-sin-inciertos.js");
  assert.doesNotMatch(vista, /storageSet|setItem|queueRemoteSave|saveLocal|saveChargeDays|capasSave|seriesOverrides|customPlanningRows/);
  const prev = read("views/prevision-v2.js");
  const bloque = prev.slice(prev.indexOf("function previsionV2SinInciertosCerrar"), prev.indexOf("/** FX-21: la prueba de estrés con los motores de siempre"));
  assert.doesNotMatch(bloque, /storage|save/i);
});

test("PV-5 · cableado: tras la vista de Previsión, antes de app.js, solo con ?v3=1, en la caché sin conexión y en la web publicada", () => {
  const html = read("index.html");
  const at = html.indexOf('src="views/prevision-sin-inciertos.js?v=');
  assert.ok(at > html.indexOf('src="views/prevision-v2.js?v=') && at < html.indexOf('src="app.js?v='));
  assert.ok(html.indexOf('src="capas-ui.js?v=') < html.indexOf('src="app.js?v='));
  assert.match(read("service-worker.js"), /"\.\/views\/prevision-sin-inciertos\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"views\/prevision-sin-inciertos\.js"/);
  assert.match(read("views/prevision-sin-inciertos.js"), /d\.v3 === "1" && d\.tema === "v2"/);
  const prev = read("views/prevision-v2.js");
  assert.ok(prev.indexOf("SI.fraseHtml(prueba, today)") < prev.indexOf("${previsionV2GraficoHtml({ puntos, floor, today, horizonte, prueba, hitos: hitos.hitos, rango })}"), "la frase, antes del gráfico");
  assert.match(prev, /sinInciertos\?\.disponible && SI \? \[\{ id: SI\.ID, short: SI\.ETIQUETA \}\] : \[\]/, "sin candidatos no hay entrada");
});
