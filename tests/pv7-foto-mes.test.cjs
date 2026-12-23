// PV-7 (23/12/2026) · la foto de la previsión del mes que viene (foto-mes.js; docs/PV7_FOTO_DEL_MES.md). Datos SINTÉTICOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const plano = (v) => JSON.parse(JSON.stringify(v));
const CLAVE = "foto-mes:demo";
const ev = (serie, amount, extra = {}) => ({ serie, amount, mes: "2027-01", kind: "outflow", confidence: "rule", ...extra });
const FILAS = [
  { date: "2027-01-05", events: [ev("expense|b", 40), ev("", 12), ev("expense|a", 600, { confidence: "declared" })] },
  { date: "2027-01-31", events: [ev("expense|cero", 0.001), ev("income|n", 2000.004, { kind: "income" }), ev("expense|a", 1, { kind: "transfer" })] },
  { date: "2027-02-03", events: [ev("expense|c", 90), ev("expense|a", 600, { mes: "2027-02" })] }, // la primera es de enero, movida a febrero
];
const LINEAS = [["expense|a", "2027-01-05", 600, "declared"], ["expense|b", "2027-01-05", 40, "rule"], ["expense|c", "2027-02-03", 90, "rule"], ["income|n", "2027-01-31", 2000, "rule"]];

function entorno({ hoy = "2026-12-23", rows = FILAS, extra = {} } = {}) {
  const datos = {};
  const escrituras = [];
  const s = {
    dia: hoy, currentScenario: "Base", canonicalDailyEngineRuns: { active: { rows } }, JSON, Object, Number,
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [`${s.dia}T12:00:00.000Z`])); } },
    round2: (v) => Math.round((v + Number.EPSILON) * 100) / 100,
    isoLocalDate: () => s.dia,
    storageKey: (n) => `${n}:demo`,
    storageGet: (k, d = "") => datos[k] ?? d,
    storageSet: (k, v) => { datos[k] = v; escrituras.push("nube"); },
    window: { localStorage: { setItem: (k, v) => { datos[k] = v; escrituras.push("local"); } } },
    ...extra,
  };
  s.globalThis = s;
  vm.createContext(s);
  vm.runInContext(read("foto-mes.js"), s);
  return { s, datos, escrituras, meses: () => JSON.parse(datos[CLAVE] || '{"meses":{}}').meses };
}

test("fotografía solo las partidas del mes que viene, también la que se movió a otro mes; ni variable, ni traspasos, ni nombres", () => {
  const e = entorno();
  assert.equal(e.s.fotoMesTomar(), "2027-01");
  assert.deepEqual(e.meses(), { "2027-01": { tomadaEl: "2026-12-23|2026-12-23T12:00:00.000Z", lineas: LINEAS } });
});

test("sin cambios no escribe; si la previsión cambia antes del día 1, vale la última; empezado el mes, no se toca", () => {
  const e = entorno();
  e.s.fotoMesTomar();
  e.s.dia = "2026-12-28";
  assert.equal(e.s.fotoMesTomar(), null);
  assert.equal(e.escrituras.length, 1);
  e.s.canonicalDailyEngineRuns.active.rows = [{ date: "2027-01-09", events: [ev("expense|a", 610)] }];
  e.s.dia = "2026-12-31";
  assert.equal(e.s.fotoMesTomar(), "2027-01");
  const enero = e.meses()["2027-01"];
  assert.deepEqual(enero.lineas, [["expense|a", "2027-01-09", 610, "rule"]]);
  e.s.canonicalDailyEngineRuns.active.rows = [{ date: "2027-01-20", events: [ev("expense|a", 1)] }, { date: "2027-02-09", events: [ev("expense|a", 620, { mes: "2027-02" })] }];
  e.s.dia = "2027-01-01";
  assert.equal(e.s.fotoMesTomar(), "2027-02");
  assert.deepEqual(e.meses()["2027-01"], enero, "enero, intacto");
});

test("no escribe sin previsión, con la nube a medio llegar, durante una importación ni sobre algo que no entiende", () => {
  assert.equal(entorno({ rows: null }).s.fotoMesTomar(), null);
  assert.equal(entorno({ rows: [] }).s.fotoMesTomar(), null);
  for (const extra of [{ remoteLoadPromise: {} }, { remoteUser: { id: "u" }, remoteLoadedUserId: null }, { FinanceImportarAparte: { activa: {} } }]) {
    const e = entorno({ extra });
    assert.equal(e.s.fotoMesTomar(), null);
    assert.equal(e.escrituras.length, 0);
  }
  for (const raro of ["{roto", '{"esquema":"foto-mes/v2","meses":{}}']) {
    const e = entorno();
    e.datos[CLAVE] = raro;
    assert.equal(e.s.fotoMesTomar(), null);
    assert.equal(e.datos[CLAVE], raro);
  }
  const lleno = entorno({ extra: { window: { localStorage: { setItem() { throw new Error("lleno"); } } } } });
  assert.equal(lleno.s.fotoMesTomar(), null, "un almacén lleno no rompe la app");
});

test("nunca pide una subida a la nube, tampoco con sesión: escribe solo su clave en este dispositivo", () => {
  for (const extra of [{}, { remoteUser: { id: "u" }, remoteLoadedUserId: "u" }]) {
    const e = entorno({ extra });
    assert.equal(e.s.fotoMesTomar(), "2027-01");
    assert.deepEqual(e.escrituras, ["local"]);
  }
});

test("un escenario temporal no se fotografía ni renueva la foto de «Base»", () => {
  const e = entorno();
  e.s.fotoMesTomar();
  const base = e.datos[CLAVE];
  for (const nombre of ["Prudente", "Ahorro alto"]) {
    e.s.currentScenario = nombre;
    e.s.canonicalDailyEngineRuns.active.rows = [{ date: "2027-01-05", events: [ev("expense|a", 674)] }];
    assert.equal(e.s.fotoMesTomar(), null);
    assert.equal(e.datos[CLAVE], base);
  }
});

test("se conservan los últimos 24 meses", () => {
  const { s } = entorno();
  const mes = (i) => `${2024 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
  const todos = Object.fromEntries([...Array(30).keys()].map((i) => [mes(i), { tomadaEl: "2023-12-01|2023-12-01T00:00:00.000Z", lineas: LINEAS }]));
  const quedan = Object.keys(JSON.parse(s.fotoMesTexto(todos)).meses);
  assert.deepEqual([quedan.length, quedan[0], quedan.at(-1)], [24, mes(6), mes(29)]);
});

test("fusión entre dos dispositivos: unión por mes, la foto más tardía, igual en los dos sentidos; lo ilegible no borra", () => {
  const { s } = entorno();
  const foto = (dia, importe, hora = "10") => ({ tomadaEl: `${dia}|${dia}T${hora}:00:00.000Z`, lineas: [["expense|a", "2027-01-05", importe, "rule"]] });
  const A = s.fotoMesTexto({ "2026-12": foto("2026-11-30", 1), "2027-01": foto("2026-12-20", 2) });
  const B = s.fotoMesTexto({ "2027-01": foto("2026-12-29", 3), "2027-02": foto("2027-01-10", 4) });
  const f = s.fotoMesFusiona(A, B);
  assert.equal(f, s.fotoMesFusiona(B, A));
  assert.deepEqual(plano(Object.entries(JSON.parse(f).meses).map(([m, x]) => [m, x.lineas[0][2]])), [["2026-12", 1], ["2027-01", 3], ["2027-02", 4]]);
  assert.equal(s.fotoMesFusiona(f, A), f);
  assert.equal(s.fotoMesFusiona(A, "{roto"), A);
  assert.equal(s.fotoMesFusiona("", B), B);
  assert.equal(s.fotoMesFusiona("{roto", B), B);
  // JSON de otra forma u otra versión: entra tal cual (restaurar una copia la devuelve como venía).
  for (const otra of ['[{"marca":"qa1"}]', '{"esquema":"foto-mes/v2","meses":{}}']) assert.equal(s.fotoMesFusiona(A, otra), otra);
  // Manda el instante, no el día local: el día 29 en un huso puede ser anterior al 28 en otro.
  const antes = s.fotoMesTexto({ "2027-01": { tomadaEl: "2026-12-29|2026-12-28T11:00:00.000Z", lineas: LINEAS } });
  const despues = s.fotoMesTexto({ "2027-01": { tomadaEl: "2026-12-28|2026-12-28T12:00:00.000Z", lineas: [LINEAS[0]] } });
  assert.equal(s.fotoMesFusiona(antes, despues), despues);
  // Una foto fechada con el mes ya empezado no vale, venga de donde venga.
  const tarde = JSON.stringify({ esquema: "foto-mes/v1", meses: { "2027-01": foto("2027-01-02", 9) } });
  assert.equal(JSON.parse(s.fotoMesFusiona(A, tarde)).meses["2027-01"].lineas[0][2], 2);
  // Empate de instante: el mismo resultado en los dos sentidos.
  const x = s.fotoMesTexto({ "2027-01": foto("2026-12-20", 5) });
  assert.equal(s.fotoMesFusiona(A, x) === A, false);
  assert.equal(JSON.parse(s.fotoMesFusiona(A, x)).meses["2027-01"].lineas[0][2], JSON.parse(s.fotoMesFusiona(x, A)).meses["2027-01"].lineas[0][2]);
});

test("cableado: en la copia y la nube, antes que app.js, sin conexión y en el sitio publicado, en los momentos de WP-12", () => {
  assert.match(read("app.js"), /^\s*"foto-mes", \/\/ PV-7/m);
  const html = read("index.html");
  assert.ok(html.indexOf('src="foto-mes.js?v=') > 0 && html.indexOf('src="foto-mes.js?v=') < html.indexOf('src="app.js?v='));
  assert.match(read("service-worker.js"), /"\.\/foto-mes\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"foto-mes\.js"/);
  assert.match(read("liquidity-backtest-ui.js"), /function freezeLiquidityForecast\(\) \{\n\s*globalThis\.fotoMesTomar\?\.\(\);/);
  assert.match(read("liquidity-backtest-ui.js"), /else globalThis\.fotoMesTomar\?\.\(\);/, "también al salir");
});
