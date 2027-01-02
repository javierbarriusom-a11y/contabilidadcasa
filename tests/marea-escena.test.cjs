"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { serieDe, aviso, indicadores } = require("../marea/escena.js");

const dinero = (v) => `${v} €`;
const filas = (n, desde = "2026-12-28") => Array.from({ length: n }, (_, i) => {
  const d = new Date(`${desde}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + i);
  return { date: d.toISOString().slice(0, 10), openingTotal: 1000 - i * 10, total: 990 - i * 10 };
});

test("la curva parte del saldo de hoy y sigue al motor al céntimo", () => {
  const s = serieDe(filas(60), { asOf: "2026-12-28", hoy: "2026-12-28", saldo: 1500.1, cobro: "2027-01-08" });
  assert.equal(s.length, 18);
  assert.deepEqual(s[0], { date: "2026-12-28", value: 1500.1 });
  assert.equal(s[1].value, 1480.1, "el cierre del segundo día, no el del primero");
});

test("con saldos de otro día empieza hoy, no en la fecha de los saldos", () => {
  const s = serieDe(filas(60), { asOf: "2026-12-28", hoy: "2026-12-31", saldo: 1000, cobro: "" });
  assert.deepEqual(s[0], { date: "2026-12-31", value: 970 });
});

test("llega hasta pasado el cobro, con 45 días como máximo", () => {
  const con = (cobro) => serieDe(filas(90), { asOf: "2026-12-28", hoy: "2026-12-28", saldo: 1000, cobro });
  assert.equal(con("2027-01-25").at(-1).date, "2027-01-31");
  assert.equal(con("2027-03-10").length, 45);
});

test("sin saldo, sin fecha o sin previsión no se dibuja nada", () => {
  assert.deepEqual(serieDe([], { asOf: "2026-12-28", hoy: "2026-12-28", saldo: 1, cobro: "" }), []);
  assert.deepEqual(serieDe(filas(9), { asOf: "2026-12-28", hoy: "2026-12-28", saldo: NaN, cobro: "" }), []);
  assert.deepEqual(serieDe(filas(9), { asOf: "2026-12-30", hoy: "2026-12-28", saldo: 1, cobro: "" }), []);
});

const base = { serie: [{}], manual: true, fechaMinimo: "2027-01-07", cobroPasado: "" };
test("el aviso cambia en el suelo y en 700 €, sin redondeos a favor", () => {
  const e = (margen) => aviso({ ...base, margen }, false, dinero);
  assert.deepEqual(e(-0.01), { estado: "riesgo", texto: "El 7 de enero faltan 0.01 € para el suelo" });
  assert.equal(e(0).estado, "justo");
  assert.equal(e(699.99).estado, "justo");
  assert.equal(e(700).estado, "margen");
});

test("sin confirmar lo dice, y con las cifras ocultas no hay importe", () => {
  assert.equal(aviso({ ...base, manual: false, margen: 900 }, false, dinero).texto, "Si los saldos son correctos, llegáis al cobro con margen");
  assert.equal(aviso({ ...base, margen: -223 }, true, dinero).texto, "El 7 de enero no llegáis al suelo");
  assert.equal(aviso({ ...base, margen: null, cobroPasado: "2026-12-20" }, false, dinero).estado, "pendiente");
});

const cuatro = { salud: 52.2, saludFaltan: 2, saludPartes: 5, gasto: 4730.01, ingreso: 7400, capacidad: 2669.99, meses: [2670, -100, 300], reserva: 7230, liquidez: 10350 };
test("los indicadores dicen si la salud es parcial y cuánto margen queda", () => {
  const h = indicadores(cuatro, false, dinero);
  for (const t of ["Salud parcial", "3 de 5 factores", "4730.01 €", "64 %", "3120 € de margen", "2669.99 €", "es-cero"]) assert.ok(h.includes(t), t);
  assert.doesNotMatch(h, /100/, "con factores sin datos no se da una nota");
  const entera = indicadores({ ...cuatro, saludFaltan: 0 }, false, dinero);
  assert.match(entera, /52 \/ 100/); assert.match(entera, /Ver los cinco factores/);
  const mal = indicadores({ ...cuatro, liquidez: 7000.5, gasto: 8000 }, false, dinero);
  assert.match(mal, /Faltan 229\.5 €/);
  assert.match(mal, /108 %/);
});

test("sin datos no inventan cifras y ocultos no enseñan ninguna ni su dibujo", () => {
  const vacio = indicadores({ salud: null, saludFaltan: 5, saludPartes: 5, gasto: null, ingreso: null, capacidad: null, meses: [], reserva: null, liquidez: null }, false, dinero);
  assert.doesNotMatch(vacio, /NaN|Infinity|null|esc-barra|esc-curva|\d €/);
  assert.match(indicadores({ ...cuatro, ingreso: 0 }, false, dinero), /Sin ingresos previstos/);
  const tapado = indicadores(cuatro, true, dinero);
  assert.doesNotMatch(tapado, /esc-barra|esc-curva|4730|7230|2669|3120|\b52\b|\b64\b/);
});

test("todo lo que pide la escena se publica y se guarda para abrir sin red", () => {
  const leer = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const publica = leer("tools/build-public-site.mjs"), guarda = leer("service-worker.js");
  for (const f of ["escena.css", "escena.js", "titulos.woff2", "texto.woff2", "casa.webp", "faro.webp"]) {
    assert.ok(fs.existsSync(path.join(__dirname, "../marea", f)), f);
    assert.ok(publica.includes(`"marea/${f}"`), `se publica ${f}`);
    assert.ok(guarda.includes(`"./marea/${f}"`), `se guarda ${f}`);
  }
});
