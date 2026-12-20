const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { buildRows, coverageUntilNextIncome } = require("../canonical-daily-engine.js");
const { marginUntilIncome } = require("../canonical-forecast-contract.js");

// Aviso de ventana corta en «Disponible hasta cobrar» (20/12/2026; opción B de Codex sobre docs/DISCREPANCIA_HASTA_COBRAR_2026-12-20.md).
// El cálculo del titular NO cambia; se comprueba aparte si, gastando hoy la cifra, algún cierre posterior a la ventana (hasta hoy + 31 días, un ciclo mensual) baja
// del suelo. Datos SINTÉTICOS con la forma de la demo (reloj 20/12/2026): 56 €/día en diciembre, 57 €/día en enero, nóminas el 8/01, saldo de Hoy
// 10.350 €, suelo 1.500 €. Ningún dato del hogar.

const raiz = path.join(__dirname, "..");
const fuente = fs.readFileSync(path.join(raiz, "views/hoy-v2.js"), "utf8");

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

const money = (v) => `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" }).format(Number(v))} €`;
const escapeHtml = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isoLocalDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const ctx = { money, escapeHtml, isoLocalDate, Intl, Date, Math, Number, String, Array, Object, Boolean };
vm.createContext(ctx);
vm.runInContext(fuente.slice(fuente.indexOf("const HOY_V2_VENTANA_HORIZONTE_DIAS"), fuente.indexOf(";", fuente.indexOf("const HOY_V2_VENTANA_HORIZONTE_DIAS")) + 1), ctx);
["hoyV2ShortDay", "hoyV2AddDays", "hoyV2VentanaCorta", "hoyV2VentanaCortaHtml"].forEach((n) => vm.runInContext(extraer(n), ctx));
vm.runInContext("this.api = { hoyV2VentanaCorta, hoyV2VentanaCortaHtml };", ctx);
const { hoyV2VentanaCorta, hoyV2VentanaCortaHtml } = ctx.api;

const HOY = "2026-12-20";
const SALDO = 10350;
const SUELO = 1500;

function eventos(cobros) {
  const out = [];
  for (let d = new Date(Date.UTC(2026, 11, 1)); d <= new Date(Date.UTC(2027, 1, 28)); d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);
    out.push({ date, kind: "outflow", label: "Gasto variable estimado", amount: date < "2027-01-01" ? 56 : 57, priority: 90 });
  }
  cobros.forEach(([date, amount]) => out.push({ date, kind: "income", label: "Cobro sintético", amount, priority: 10 }));
  ["2027-01-08", "2027-02-08"].forEach((date) => {
    out.push({ date, kind: "income", label: "Nómina A", amount: 3000, priority: 10 });
    out.push({ date, kind: "income", label: "Nómina B", amount: 2000, priority: 10 });
    out.push({ date, kind: "outflow", label: "Vivienda", amount: 750, priority: 30 });
  });
  out.push({ date: "2026-12-31", kind: "transfer", label: "Traspaso sintético", amount: 800, fromAccountId: "checking", toAccountId: "savings", priority: 40 });
  return out;
}

// Lo mismo que hace hoyV2Hero: siguiente cobro (cualquier ingreso), titular con marginUntilIncome y, aparte, la comprobación.
function caso(cobros) {
  const rows = buildRows({ startDate: "2026-12-01", endDate: "2027-02-28", openingBalances: { checking: 15256 }, events: eventos(cobros) });
  const { nextIncomeDate } = coverageUntilNextIncome({ asOfDate: HOY, checkingBalance: 4730, events: rows.flatMap((r) => r.events || []) });
  const titular = marginUntilIncome(rows, { asOf: HOY, today: HOY, nextIncomeDate, balance: SALDO, floor: SUELO });
  const riesgo = hoyV2VentanaCorta({ rows, hoy: HOY, asOf: HOY, nextIncomeDate, disponible: titular.value, balance: SALDO, floor: SUELO });
  return { rows, nextIncomeDate, titular, riesgo };
}

test("Caso de la discrepancia: cobro de 500 € el 23/12; gastando 8.682 € se baja del suelo desde el 31/12 y lo peor es el 7/01, −403 €", () => {
  const { nextIncomeDate, titular, riesgo } = caso([["2026-12-23", 500]]);
  // El cálculo del titular no cambia (las cuatro pruebas de hasta-cobrar-discrepancia siguen fijándolo).
  assert.equal(nextIncomeDate, "2026-12-23");
  assert.deepEqual({ ...titular }, { value: 8682, date: "2026-12-22" });
  assert.equal(riesgo.cubreHasta, "2026-12-22");
  // 23/12: 1.500 + 500 − 56; luego −56 al día: el 31/12 queda 4 € bajo el suelo (el traspaso del 31 es entre cuentas propias: neutro).
  assert.deepEqual({ ...riesgo.primero }, { date: "2026-12-31", value: -4 });
  // Del 1/01 al 7/01, −57 al día: −4 − 7 × 57 = −403 € el 7/01, la víspera de las nóminas.
  assert.deepEqual({ ...riesgo.peor }, { date: "2027-01-07", value: -403 });
  assert.equal(riesgo.horizonte, "2027-01-20");
  const html = hoyV2VentanaCortaHtml(riesgo);
  assert.match(html, /role="note"/);
  assert.doesNotMatch(html, /role="alert"|aria-live/);
  const texto = html.replace(/<[^>]+>/g, "");
  assert.equal(texto, "!Cubre hasta el 22 dic. Si gastáis esta cifra, desde el 31 dic quedaríais por debajo del suelo; lo peor, el 7 ene (−403 €).");
});

test("Cifras ocultas: el aviso dice hasta qué día cubre y cuándo aparece el riesgo, sin ningún importe", () => {
  const { riesgo } = caso([["2026-12-23", 500]]);
  const html = hoyV2VentanaCortaHtml(riesgo, { ocultas: true });
  const texto = html.replace(/<[^>]+>/g, "");
  assert.equal(texto, "!Cubre hasta el 22 dic. Si gastáis esta cifra, desde el 31 dic quedaríais por debajo del suelo; lo peor, el 7 ene.");
  assert.doesNotMatch(texto, /€|\d{3}/);
});

test("Sin cobro adelantado (el de diciembre ya pasó, el 8/12): la ventana llega a las nóminas y no hay aviso", () => {
  const { nextIncomeDate, titular, riesgo } = caso([["2026-12-08", 500]]);
  assert.equal(nextIncomeDate, "2027-01-08");
  assert.deepEqual({ ...titular }, { value: 7779, date: "2027-01-07" });
  assert.equal(riesgo, null);
  assert.equal(hoyV2VentanaCortaHtml(riesgo), "");
});

test("Cobro movido después de las nóminas (10/01): sin aviso", () => {
  const { nextIncomeDate, riesgo } = caso([["2027-01-10", 500]]);
  assert.equal(nextIncomeDate, "2027-01-08");
  assert.equal(riesgo, null);
});

test("Ingreso irregular grande antes de las nóminas (2.000 € el 23/12) que sí repone: la ventana es corta, pero nada baja del suelo y no hay aviso", () => {
  const { nextIncomeDate, titular, riesgo } = caso([["2026-12-23", 2000]]);
  assert.equal(nextIncomeDate, "2026-12-23");
  assert.equal(titular.value, 8682);
  // Tras gastar 8.682 €: 1.500 + 2.000 − 903 = 2.597 € el 7/01, por encima del suelo; no se mira el importe del cobro, solo los días posteriores.
  assert.equal(riesgo, null);
});

test("Varios cobros pequeños seguidos (300 € el 23/12 y 300 € el 28/12): el horizonte no se corta en el segundo; lo peor sigue siendo el 7/01", () => {
  const { nextIncomeDate, riesgo } = caso([["2026-12-23", 300], ["2026-12-28", 300]]);
  assert.equal(nextIncomeDate, "2026-12-23");
  assert.equal(riesgo.peor.date, "2027-01-07");
  // 1.500 + 600 − 903 = 1.197: 303 € bajo el suelo.
  assert.equal(riesgo.peor.value, -303);
});

test("Sin cifra que gastar, sin calendario o sin la fila de los saldos: no hay aviso (no se inventa)", () => {
  const { rows } = caso([["2026-12-23", 500]]);
  const base = { rows, hoy: HOY, asOf: HOY, nextIncomeDate: "2026-12-23", balance: SALDO, floor: SUELO };
  assert.equal(hoyV2VentanaCorta({ ...base, disponible: 0 }), null);
  assert.equal(hoyV2VentanaCorta({ ...base, disponible: -50 }), null);
  assert.equal(hoyV2VentanaCorta({ ...base, disponible: 8682, rows: [] }), null);
  assert.equal(hoyV2VentanaCorta({ ...base, disponible: 8682, asOf: "2026-11-01" }), null);
  assert.equal(hoyV2VentanaCorta({ ...base, disponible: 8682, nextIncomeDate: "" }), null);
});

test("Horizonte: lo que queda bajo el suelo más allá del horizonte no avisa", () => {
  const { rows } = caso([["2026-12-23", 500]]);
  const riesgo = hoyV2VentanaCorta({ rows, hoy: HOY, asOf: HOY, nextIncomeDate: "2026-12-23", disponible: 8682, balance: SALDO, floor: SUELO, horizonteDias: 10 });
  assert.equal(riesgo, null, "con 10 días (hasta el 30/12) aún no ha bajado del suelo");
});

test("El titular de Hoy pinta el aviso junto al importe y solo con la cifra hasta cobrar", () => {
  const hero = extraer("hoyV2Hero");
  assert.match(hero, /const ventanaCorta = hoyV2VentanaCortaDeHoy\(\{ hastaCobro,/);
  assert.match(extraer("hoyV2VentanaCortaDeHoy"), /if \(!hastaCobro \|\| !payday/);
  const figura = hero.indexOf('<p class="hoy-v2-figure">');
  const aviso = hero.indexOf("${hoyV2VentanaCortaHtml(ventanaCorta");
  const frase = hero.indexOf('<p class="hoy-v2-sentence">${sentence}');
  assert.ok(figura > 0 && aviso > figura && frase > aviso, "entre el importe y la frase");
  const css = fs.readFileSync(path.join(raiz, "tema-v2.css"), "utf8");
  assert.match(css, /:root\[data-tema="v2"\] \.hoy-v2-ventana-importe:where\(\.cifras-ocultas \*\) \{ display: none; \}/);
});

test("Déficit del ciclo siguiente (la ventana ya llega a la nómina): lo que baja del suelo pasado un mes desde hoy no avisa", () => {
  // Hoy 26/10: nóminas de 1.700 € el 8/11 y el 12/12 frente a 60 €/día. La ventana llega a la nómina del 8/11 (no es corta); gastando la cifra,
  // el saldo bajaría del suelo a primeros de diciembre, en el ciclo siguiente: eso es de la cifra de ese ciclo, no de esta ventana.
  const ev = [];
  for (let d = new Date(Date.UTC(2026, 9, 1)); d <= new Date(Date.UTC(2026, 11, 31)); d.setUTCDate(d.getUTCDate() + 1)) {
    ev.push({ date: d.toISOString().slice(0, 10), kind: "outflow", label: "Gasto sintético", amount: 60, priority: 90 });
  }
  ev.push({ date: "2026-11-08", kind: "income", label: "Nómina sintética", amount: 1700, priority: 10 });
  ev.push({ date: "2026-12-12", kind: "income", label: "Nómina sintética", amount: 1700, priority: 10 });
  const rows = buildRows({ startDate: "2026-10-01", endDate: "2026-12-31", openingBalances: { checking: 9000 }, events: ev });
  const hoy = "2026-10-26";
  const titular = marginUntilIncome(rows, { asOf: hoy, today: hoy, nextIncomeDate: "2026-11-08", balance: 8000, floor: 1500 });
  const base = { rows, hoy, asOf: hoy, nextIncomeDate: "2026-11-08", disponible: titular.value, balance: 8000, floor: 1500 };
  assert.equal(hoyV2VentanaCorta(base), null);
  const largo = hoyV2VentanaCorta({ ...base, horizonteDias: 45 });
  assert.ok(largo && largo.primero.date > "2026-11-26", "con 45 días sí saldría, y en diciembre");
});
