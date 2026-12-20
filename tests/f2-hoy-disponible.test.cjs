const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// F2 · Hoy (20/12/2026): «Disponible hasta cobrar» con fecha del mínimo, fuente y base; cierre mensual y margen hasta cobrar
// separados y rotulados según F1 (docs/rediseno/F1_CONCILIACION_A-E.md). Solo presentación: los cálculos son los de siempre.
// Datos SINTÉTICOS: ningún importe, cuenta ni comercio del hogar.

const raiz = path.join(__dirname, "..");
const fuente = fs.readFileSync(path.join(raiz, "views/hoy-v2.js"), "utf8");
const { buildRows } = require("../canonical-daily-engine.js");
const Contract = require("../canonical-forecast-contract.js");
const HomeMargin = require("../canonical-home-margin.js");

function extraer(nombre) {
  const start = fuente.indexOf(`function ${nombre}(`);
  assert.ok(start >= 0, `No existe la función ${nombre}`);
  let paren = 0;
  let body = -1;
  for (let i = fuente.indexOf("(", start); i < fuente.length; i += 1) {
    if (fuente[i] === "(") paren += 1;
    else if (fuente[i] === ")" && --paren === 0) { body = fuente.indexOf("{", i); break; }
  }
  let depth = 0;
  for (let i = body; i < fuente.length; i += 1) {
    if (fuente[i] === "{") depth += 1;
    else if (fuente[i] === "}" && --depth === 0) return fuente.slice(start, i + 1);
  }
  throw new Error(`La función ${nombre} no cierra`);
}

function constante(nombre) {
  const start = fuente.indexOf(`const ${nombre} =`);
  assert.ok(start >= 0, `No existe ${nombre}`);
  return fuente.slice(start, fuente.indexOf(");", start) + 2);
}

const money = (v) => `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" }).format(Number(v))} €`;
const escapeHtml = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const ctx = { money, escapeHtml, Intl, Date, Math, Number, String, Array, Object };
vm.createContext(ctx);
vm.runInContext(constante("HOY_V2_ORIGEN_COBRO"), ctx);
["hoyV2DayMonth", "hoyV2DaysBetween", "hoyV2FinDeMes", "hoyV2DiasDeCalendario", "hoyV2FichaModelo", "hoyV2FichaHtml"].forEach((n) => vm.runInContext(extraer(n), ctx));
vm.runInContext("this.api = { hoyV2FichaModelo, hoyV2FichaHtml, hoyV2DiasDeCalendario, hoyV2FinDeMes };", ctx);
const { hoyV2FichaModelo, hoyV2FichaHtml, hoyV2DiasDeCalendario, hoyV2FinDeMes } = ctx.api;

// Caso sintético: saldos 300 + 700 = 1.000 declarados el 10/03/2027; el plan abre en 1.200 (desfase de 200, F1 A/B).
// Salida de 400 el 12, cobro de 900 el 15 (antes, un recibo de 50 ese mismo día). Suelo 100. Fila mensual de marzo: 1.650.
const HOY = "2027-03-10";
const COBRO = "2027-03-15";
const filas = buildRows({
  startDate: HOY, endDate: "2027-03-31", openingBalances: { checking: 1200 },
  events: [
    { date: "2027-03-12", kind: "outflow", amount: 400, label: "Pago sintético" },
    { date: COBRO, kind: "outflow", amount: 50, priority: 10, label: "Recibo sintético" },
    { date: COBRO, kind: "income", amount: 900, priority: 20, label: "Cobro sintético" },
  ],
});
const margin = HomeMargin.build({ balances: { caixa: 300, mediolanum: 700 }, liquidityFloor: 100, rows: [{ detailMonthKey: "2027-03", totalLiquidity: 1650 }], today: HOY });
const hastaCobro = Contract.marginUntilIncome(filas, { asOf: HOY, today: HOY, nextIncomeDate: COBRO, balance: margin.today.total, floor: margin.today.floor });
const payday = { nextIncomeDate: COBRO, days: 5 };
const base = { hoy: HOY, asOf: HOY, margin, rows: filas, coverage: { source: "canonical-events" } };

test("Disponible hasta cobrar: cifra, fecha del mínimo, período, fuente y base", () => {
  // El mínimo: 1.200 − 400 = 800 el 12 (y el 13, 14); el 15 antes del cobro, 750. Ajustado a vuestro saldo: −200. Menos suelo 100.
  assert.deepEqual({ ...hastaCobro }, { value: 450, date: COBRO });
  const ficha = hoyV2FichaModelo({ ...base, hastaCobro, payday, manual: true });
  assert.equal(ficha.periodo, "De hoy hasta justo antes del cobro del 15 de marzo (fecha del calendario del plan).");
  assert.equal(ficha.fuente, "Saldo declarado del 10 de marzo. El mínimo sale del calendario de cobros y pagos del plan.");
  assert.equal(ficha.base, "Las dos cuentas bancarias sumadas, menos el suelo de 100 €. Sin efectivo; los traspasos entre ellas no cuentan.");
  assert.equal(ficha.fechaDesglose, COBRO, "el desglose abre la previsión en el día del mínimo");
  // F1 A: el plan parte de 1.200 y vuestro saldo es 1.000: la Previsión dice 200 más cada día.
  assert.equal(ficha.diferencia, "La previsión de Plan parte de 1.200 €, 200 € más que vuestro saldo: allí cada día sale 200 € más alto.");
  const html = hoyV2FichaHtml(ficha);
  assert.match(html, /<dt>Período<\/dt>/);
  assert.match(html, /<dt>Fuente<\/dt>/);
  assert.match(html, /<dt>Base<\/dt>/);
  assert.match(html, /<dt>Frente a Plan<\/dt>/);
  assert.match(html, /data-hoy-v2-desglose="prevision" data-fecha="2027-03-15">Ver el 15 de marzo en la previsión ›/);
  assert.match(html, /data-hoy-v2-desglose="control">Saldos y origen en Control ›/);
});

test("El mínimo puede ser anterior al cobro y la fecha del desglose lo sigue", () => {
  const rows = buildRows({ startDate: HOY, endDate: COBRO, openingBalances: { checking: 1000 }, events: [
    { date: "2027-03-12", kind: "outflow", amount: 600 },
    { date: "2027-03-13", kind: "income", amount: 300, label: "Devolución sintética" },
    { date: COBRO, kind: "income", amount: 900 },
  ] });
  const r = Contract.marginUntilIncome(rows, { asOf: HOY, today: HOY, nextIncomeDate: COBRO, balance: 1000, floor: 100 });
  assert.deepEqual({ ...r }, { value: 300, date: "2027-03-12" });
  const ficha = hoyV2FichaModelo({ ...base, rows, hastaCobro: r, payday, manual: true });
  assert.equal(ficha.fechaDesglose, "2027-03-12");
  assert.equal(ficha.diferencia, "", "sin desfase de apertura no se dice nada");
});

test("Sin cobro con fecha: se dice en cuántos días de calendario no hay ninguno, sin inventar fecha", () => {
  const ficha = hoyV2FichaModelo({ ...base, manual: true });
  assert.equal(hoyV2DiasDeCalendario(filas, HOY), 22);
  assert.equal(ficha.periodo, "Sin cobro con fecha en los próximos 22 días del calendario. Hoy y el cierre del 31 de marzo: cuenta la menor de las dos (ahora manda hoy).");
  assert.equal(ficha.fechaDesglose, "");
  assert.match(hoyV2FichaHtml(ficha), /data-fecha="">Ver la previsión ›/);
  const sinFilas = hoyV2FichaModelo({ ...base, rows: [], manual: true });
  assert.match(sinFilas.periodo, /^Sin cobro con fecha: no hay calendario de cobros\./);
});

test("Saldo sin fecha o sin declarar: se rotula como estimación", () => {
  assert.equal(hoyV2FichaModelo({ ...base, saldoConFecha: false }).fuente, "Saldos sin fecha: es una estimación, no un saldo real.");
  assert.equal(hoyV2FichaModelo({ ...base, manual: false }).fuente, "Saldo estimado del 10 de marzo (aún sin saldo real declarado).");
});

test("Sin la cifra hasta cobrar (v2 o faltan datos): el período dice que manda la menor entre hoy y el cierre", () => {
  const ficha = hoyV2FichaModelo({ ...base, payday, manual: true, coverage: { source: "manual-override" } });
  assert.equal(ficha.periodo, "Hoy y el cierre del 31 de marzo: cuenta la menor de las dos (ahora manda hoy). Cobro el 15 de marzo (fecha fijada por vosotros).");
  assert.equal(ficha.fechaDesglose, "");
  const cierreMenor = HomeMargin.build({ balances: { caixa: 300, mediolanum: 700 }, liquidityFloor: 100, rows: [{ detailMonthKey: "2027-03", totalLiquidity: 600 }], today: HOY });
  assert.match(hoyV2FichaModelo({ ...base, margin: cierreMenor, payday }).periodo, /ahora manda el cierre/);
  const pasado = hoyV2FichaModelo({ ...base, asOf: "2027-03-01", cobroPasado: "2027-03-05" });
  assert.match(pasado.periodo, /^Con los saldos del 1 de marzo; el cobro del 5 de marzo ya pasó y no se cuenta\./);
});

test("F1 A/B: cierre mensual y mínimo hasta cobrar son cifras distintas, con su rótulo y coherentes", () => {
  const ficha = hoyV2FichaModelo({ ...base, hastaCobro, payday, manual: true });
  // El cierre es el del motor mensual (1.650, anclado al plan) y su rótulo dice período y base; el titular, el mínimo hasta cobrar.
  assert.equal(ficha.cierre, "Al 31 de marzo, según el plan.");
  assert.equal(margin.endOfMonth.projected, 1650);
  assert.notEqual(hastaCobro.value, margin.endOfMonth.margin, "no son la misma cifra");
  // F1 A: la diferencia entre el titular y la misma lectura sin ajustar al saldo es exactamente el desfase de apertura.
  const sinAjuste = Contract.marginUntilIncome(filas, { asOf: HOY, today: HOY, nextIncomeDate: COBRO, balance: 1200, floor: 100 });
  assert.equal(sinAjuste.value - hastaCobro.value, 200);
  // F1 B: el cierre de un mes supera al saldo de hoy solo si el puente lo explica: saldo 1.000 + desfase 200 + cobro 900 − pagos 450.
  const ultimo = filas.at(-1);
  assert.equal(1000 + 200 + 900 - 450, ultimo.total);
  assert.equal(hoyV2FinDeMes("2028-02-10"), "2028-02-29");
  const sinCierre = HomeMargin.build({ balances: { caixa: 300, mediolanum: 700 }, liquidityFloor: 100, rows: [], today: HOY });
  assert.equal(hoyV2FichaModelo({ ...base, margin: sinCierre }).cierre, "");
});

test("hoyV2Hero pinta la ficha y el rótulo del cierre; el veredicto rotula su base; los enlaces se atienden", () => {
  const hero = extraer("hoyV2Hero");
  assert.match(hero, /hoyV2FichaModelo\(\{/);
  assert.match(hero, /\$\{hoyV2FichaHtml\(ficha\)\}/);
  assert.match(hero, /<p class="hoy-v2-stat-base">\$\{escapeHtml\(ficha\.cierre\)\}<\/p>/);
  // Sin cambiar ningún cálculo: el titular sigue siendo hastaCobro ?? spendable.
  assert.match(hero, /const disponible = hastaCobro \?\? spendable;/);
  assert.match(extraer("hoyV2VeredictoHtml"), /data-hoy-veredicto-base/);
  assert.match(extraer("hoyV2BindOnce"), /hoyV2AbrirDesglose\(desglose\.dataset\.hoyV2Desglose/);
  const abrir = extraer("hoyV2AbrirDesglose");
  assert.match(abrir, /#control-cuentas/);
  assert.match(abrir, /previsionV2Dia = fecha \? \{ date: fecha, fijado: true, desde: "hoy-ficha" \} : hoyV2SoltarDiaFicha\(\)/);
  // Codex en #881: el rótulo solo dice «hasta cobrar» cuando la cifra es hastaCobro.
  assert.match(hero, /const kicker = hastaCobro \? "Disponible hasta cobrar" :/);
  assert.match(abrir, /setPlanTab\("prevision"\)/);
});

test("el día que fijó la ficha se suelta; un día fijado por otra vía se respeta", () => {
  const vm = require("node:vm");
  const ctx = { previsionV2Dia: { date: "2027-01-07", fijado: true, desde: "hoy-ficha" } };
  vm.createContext(ctx);
  vm.runInContext(`${extraer("hoyV2SoltarDiaFicha")}; this.soltar = hoyV2SoltarDiaFicha;`, ctx);
  vm.runInContext("soltar()", ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.previsionV2Dia)), { date: "", fijado: false });
  vm.runInContext('previsionV2Dia = { date: "2027-01-09", fijado: true }; soltar()', ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.previsionV2Dia)), { date: "2027-01-09", fijado: true });
});
