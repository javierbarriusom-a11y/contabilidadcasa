// N28 (30/11/2026, D-N67 d) · UN solo detector de recibos: Análisis y Movimientos dicen lo mismo.
//
// Antes: Análisis (A16-3, por concepto con cifras e importe exacto) y Movimientos (N19, por concepto sin cifras) calculaban cada uno su «total
// detectado». Medido con el hogar sintético de N27, A16-3 veía 2 de 9 recibos reales (938 €/mes) y N19 sumaba 1.650 € porque contaba el
// supermercado y la gasolinera. Esta prueba fija lo que se arregló: las dos pantallas leen el MISMO dato y N19 ya no cuenta el consumo.
// Datos inventados: dicen que el motor hace lo que se imaginó con ese ruido, no lo que escribe el banco del hogar (eso lo mide el informe de N26).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const raiz = path.resolve(__dirname, "..");
const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const app = codigoApp();
const vista = leer("views/movimientos-v2.js");
const analisis = leer("views/analisis.js");

function extraer(texto, nombre) {
  const inicio = texto.indexOf(`function ${nombre}(`);
  assert.ok(inicio >= 0, `No existe la función ${nombre}`);
  let paren = 0;
  let cuerpo = -1;
  for (let i = texto.indexOf("(", inicio); i < texto.length; i += 1) {
    if (texto[i] === "(") paren += 1;
    else if (texto[i] === ")") { paren -= 1; if (paren === 0) { cuerpo = texto.indexOf("{", i); break; } }
  }
  let nivel = 0;
  for (let i = cuerpo; i < texto.length; i += 1) {
    if (texto[i] === "{") nivel += 1;
    else if (texto[i] === "}") { nivel -= 1; if (nivel === 0) return texto.slice(inicio, i + 1); }
  }
  throw new Error(`La función ${nombre} no cierra`);
}

/** Las dos pantallas, con el código de las pantallas, sobre los mismos movimientos. */
function pantallas(movimientos, hoy) {
  const ctx = {
    document: { documentElement: { dataset: { tema: "v2" } } },
    baseData: { transactions: movimientos },
    movementIsInternalTransfer: () => false,
    isoLocalDate: () => hoy,
    escapeHtml: (v) => String(v ?? ""),
    money: (v) => `${Number(v || 0).toFixed(2)} €`,
    qs: () => null,
    openMonthCutoffKey: () => hoy.slice(0, 7),
    ANALISIS_SUBSCRIPTION_CONFIDENCE_LABEL: { high: "alta", medium: "media", low: "baja" },
  };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.createContext(ctx);
  ["canonical-comercios.js", "canonical-pattern-rules.js", "canonical-recibos.js", "canonical-forecast.js", "canonical-renewal-advisor.js"].forEach((f) => vm.runInContext(leer(f), ctx));
  ["normalizedText", "movementKindFromAmount", "movementMappingKey", "movementDisplayName"].forEach((n) => vm.runInContext(extraer(app, n), ctx));
  ["movV2RecibosClave", "movV2RecibosDatos", "movV2ReciboFila"].forEach((n) => vm.runInContext(extraer(vista, n), ctx));
  [
    "analisisRecibosDatos", "analisisSubscriptionsResult", "analisisNoMensuales", "analisisReciboFila", "analisisRecibosHtml", "analisisRenewalAdvisory",
    "analisisSubscriptionsHtml", "analisisRecurrentesHtml", "analisisGhostExpenseCandidates",
  ].forEach((n) => vm.runInContext(extraer(analisis, n), ctx));
  return ctx;
}

let modulo;
const generador = async () => (modulo ||= await import(pathToFileURL(path.join(raiz, "tools/synthetic-bank-statement.mjs")).href));

test("Análisis y Movimientos leen el MISMO total y la MISMA lista de recibos, en las 30 semillas", async () => {
  const { generateBankStatement } = await generador();
  for (let seed = 1; seed <= 30; seed += 1) {
    const h = generateBankStatement({ seed });
    const ctx = pantallas(h.movements, h.hoy);
    const deMovimientos = ctx.movV2RecibosDatos(h.hoy);
    const deAnalisis = ctx.analisisRecibosDatos();
    assert.ok(deMovimientos && deAnalisis);
    assert.equal(deAnalisis.totalMes, deMovimientos.totalMes, `semilla ${seed}: el total es uno solo`);
    assert.deepEqual(Array.from(deAnalisis.recibos, (r) => r.key), Array.from(deMovimientos.recibos, (r) => r.key), `semilla ${seed}: la misma lista`);
    const html = ctx.analisisRecibosHtml(deAnalisis, true);
    assert.ok(html.includes(`Total detectado: ${deMovimientos.totalMes.toFixed(2)} €/mes`), `semilla ${seed}: Análisis pinta el total de Movimientos`);
    assert.equal((html.match(/data-analisis-recibo(?!s)/g) || []).length, Math.min(20, deMovimientos.recibos.length));
  }
});

test("el total ya no es el de A16-3 (2 de 9 recibos) ni el inflado por el comercio del día a día", async () => {
  const { generateBankStatement } = await generador();
  const h = generateBankStatement({ seed: 1 });
  const ctx = pantallas(h.movements, h.hoy);
  const a163 = ctx.analisisSubscriptionsResult(h.movements).totalMonthlyCost;
  const n19 = ctx.analisisRecibosDatos().totalMes;
  assert.ok(a163 < 1000, `A16-3 sumaba ${a163}: solo veía los conceptos sin cifras`);
  assert.ok(n19 > 1100 && n19 < 1300, `N19 suma ${n19}: los recibos reales, sin supermercado ni gasolinera`);
});

test("todo lo mensual que veía A16-3 está en N19: la tarjeta no pierde nada que se viera", async () => {
  const { generateBankStatement } = await generador();
  for (let seed = 1; seed <= 30; seed += 1) {
    const h = generateBankStatement({ seed });
    const ctx = pantallas(h.movements, h.hoy);
    const casoDe = (etiqueta) => h.movements.find((m) => ctx.movementDisplayName(m) === etiqueta).caso;
    const enN19 = new Set(ctx.analisisRecibosDatos().recibos.map((r) => casoDe(r.label)));
    ctx.analisisSubscriptionsResult(h.movements).detected.forEach((d) => {
      assert.ok(enN19.has(casoDe(d.label)), `semilla ${seed}: A16-3 veía «${d.label}» y N19 no`);
    });
  }
});

test("lo no mensual sigue en Análisis con su renovación y no se suma al total de los recibos", () => {
  const mov = (m, d, amt, texto) => ({ date: `${m}-${d}`, movement: texto, details: "", amount: amt });
  const agua = ["2026-02", "2026-05", "2026-08", "2026-11"].map((m) => mov(m, "10", -60, "RECIBO AGUA CANAL"));
  const gimnasio = ["2026-08", "2026-09", "2026-10", "2026-11"].map((m) => mov(m, "03", -30, "CUOTA GIMNASIO"));
  const ctx = pantallas([...agua, ...gimnasio], "2026-11-20");
  const recibos = ctx.analisisRecibosDatos();
  assert.deepEqual(Array.from(recibos.recibos, (r) => r.label), ["CUOTA GIMNASIO"], "el trimestral no es mensual: no está en N19");
  assert.equal(recibos.totalMes, 30);
  const no = ctx.analisisNoMensuales(ctx.analisisSubscriptionsResult([...agua, ...gimnasio]));
  assert.deepEqual(Array.from(no.detected, (d) => d.label), ["RECIBO AGUA CANAL"]);
  assert.equal(no.detected[0].cadenceMonths, 3);
  assert.equal(no.detected[0].annualCost, 240);
  const html = ctx.analisisRecurrentesHtml(recibos, no, true);
  assert.match(html, /Total detectado: 30\.00 €\/mes/);
  assert.match(html, /60\.00 € cada 3 meses/);
  assert.match(html, /Próxima renovación estimada|Se renueva/, "el aviso de renovación (A16-4) sigue donde tiene sentido");
});

test("«ha subido» y «Repetir hoy» siguen en las filas de los recibos; sin tema v2 no se ofrece el enlace a una tarjeta que no existe", () => {
  const mov = (m, amt) => ({ date: `${m}-08`, movement: "COMPRA TARJ. NETFLIX.COM 4512", details: "", amount: amt });
  const ms = [mov("2026-07", -12.99), mov("2026-08", -12.99), mov("2026-09", -12.99), mov("2026-10", -12.99), mov("2026-11", -13.99)];
  const ctx = pantallas(ms, "2026-11-20");
  const r = ctx.analisisRecibosDatos();
  const conEnlace = ctx.analisisRecibosHtml(r, true);
  const sinEnlace = ctx.analisisRecibosHtml(r, false);
  assert.match(conEnlace, /Ha subido<\/strong>: de 12\.99 € a 13\.99 €/);
  assert.match(conEnlace, /data-analisis-repeat-subscription="[^"]*NETFLIX[^"]*" data-analisis-repeat-amount="13\.99"/);
  assert.match(conEnlace, /data-home-nav="movements"/);
  assert.doesNotMatch(sinEnlace, /data-home-nav/);
  assert.equal(ctx.analisisGhostExpenseCandidates(r).length, 1, "la subida de Netflix alimenta el aviso de gasto fantasma, que antes no la veía por el ruido del concepto");
});

test("sin ningún recibo, ni mensual ni no mensual, la tarjeta lo dice en vez de quedarse en blanco", () => {
  const ctx = pantallas([], "2026-11-20");
  assert.match(ctx.analisisRecurrentesHtml(ctx.analisisRecibosDatos(), ctx.analisisNoMensuales(ctx.analisisSubscriptionsResult([])), true), /Sin cargos repetidos al menos 3 meses/);
});
