// N97 (8/12/2026) · antes de construir «Hoy instantáneo» se mide: el medidor guarda cuánto tarda Hoy en tener cifras al abrir y el informe
// de N26 lo lleva en agregado (cuántos, mediana, p90). La regla de N26 sigue: solo números.
const test = require("node:test");
const assert = require("node:assert/strict");
const Medidor = require("../medidor-utilidad.js");
const M = require("../informe-uso-motor.js");

const IDS = Medidor.FUNCIONES.map((f) => f.id);

test("N97 · el medidor guarda el arranque redondeado, descarta lo absurdo y se queda con los 30 últimos", () => {
  let s = Medidor.registrarArranque({}, { ms: 1234.4, hoy: "2026-12-08" });
  assert.deepEqual(s.arranques, [{ ms: 1230, d: "2026-12-08" }]);
  s = Medidor.registrarArranque(s, { ms: 0, hoy: "2026-12-08" });
  s = Medidor.registrarArranque(s, { ms: 61000, hoy: "2026-12-08" });
  s = Medidor.registrarArranque(s, { ms: "x", hoy: "2026-12-08" });
  assert.equal(s.arranques.length, 1, "cero, más de un minuto o un texto no cuentan");
  for (let i = 0; i < 40; i += 1) s = Medidor.registrarArranque(s, { ms: 1000 + i * 10, hoy: "2026-12-08" });
  assert.equal(s.arranques.length, 30);
  assert.equal(Medidor.normalize({ arranques: [{ ms: 1500, d: "mal" }, { ms: 1500, d: "2026-12-08", otro: "nombre" }] }).arranques.length, 1);
  assert.deepEqual(Object.keys(Medidor.normalize({ arranques: [{ ms: 1500, d: "2026-12-08", otro: "x" }] }).arranques[0]), ["ms", "d"]);
});

test("N97 · el informe lleva mediana y p90, pasa la guarda de agregados, se lee de vuelta y lo dice en llano", () => {
  const medidor = Medidor.normalize({ arranques: [800, 1200, 1400, 1600, 3000].map((ms) => ({ ms, d: "2026-12-08" })) });
  const inf = M.construir({ hoy: "2026-12-08", ids: IDS, medidor, dispositivo: { ancho: 390 } });
  assert.deepEqual(inf.dispositivos[0].arranque, { n: 5, mediana: 1400, p90: 3000 });
  assert.equal(M.soloAgregados(inf, IDS).ok, true);
  const leido = M.leerTexto(M.aTexto(inf, IDS), IDS);
  assert.equal(leido.ok, true);
  assert.deepEqual(leido.informe.dispositivos[0].arranque, { n: 5, mediana: 1400, p90: 3000 });
  assert.ok(M.resumen(inf).some((l) => l === "Hoy con cifras al abrir: 1,4 s de mediana (5 arranques)"), M.resumen(inf).join(" | "));
  const vacio = M.construir({ hoy: "2026-12-08", ids: IDS, medidor: Medidor.normalize({}), dispositivo: {} });
  assert.equal(vacio.dispositivos[0].arranque, null);
  assert.ok(M.resumen(vacio).includes("sin arranques medidos aún (se miden al abrir la app)"));
  // Un informe de antes (sin el campo) se sigue leyendo.
  const viejo = JSON.parse(M.aTexto(vacio, IDS).slice(M.PREFIJO.length));
  delete viejo.dispositivos[0].arranque;
  assert.equal(M.leerTexto(`${M.PREFIJO} ${JSON.stringify(viejo)}`, IDS).ok, true);
});

test("N97 · medirArranque toma el reloj cuando #homeKpis tiene contenido y no mide una carga en segundo plano", () => {
  global.MutationObserver = class { observe() {} disconnect() {} };
  const guardado = [];
  const almacen = {};
  global.localStorage = { getItem: (k) => almacen[k] ?? null, setItem: (k, v) => { almacen[k] = String(v); guardado.push(k); }, removeItem: (k) => { delete almacen[k]; } };
  const doc = (visible, conCifras) => ({ visibilityState: visible ? "visible" : "hidden", addEventListener() {}, getElementById: (id) => (id === "homeKpis" ? { children: conCifras ? [1] : [] } : null), documentElement: {} });
  Medidor.medirArranque(doc(false, true), { now: () => 900 });
  assert.equal(guardado.length, 0, "abierta oculta: no se mide");
  Medidor.medirArranque(doc(true, true), { now: () => 900 });
  assert.equal(Medidor.normalize(JSON.parse(almacen[Medidor.STORAGE_KEY])).arranques[0].ms, 900);
  delete global.localStorage;
  delete global.MutationObserver;
});
