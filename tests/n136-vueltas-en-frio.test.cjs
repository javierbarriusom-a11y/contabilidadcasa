// N136 (12/12/2026) · antes de construir «el gasto a medias» se mide si la app arranca de cero tras ocultarse hacía poco. Solo dos contadores.
const test = require("node:test");
const assert = require("node:assert/strict");
const Medidor = require("../medidor-utilidad.js");
const M = require("../informe-uso-motor.js");
const IDS = Medidor.FUNCIONES.map((f) => f.id);
const MIN = 60000;

test("registrarVuelta cuenta toda vuelta de hasta seis horas y como «corta» las de 10 minutos o menos; lo absurdo no cuenta", () => {
  let s = Medidor.registrarVuelta({}, { fueraMs: 2 * MIN });
  s = Medidor.registrarVuelta(s, { fueraMs: 10 * MIN });
  s = Medidor.registrarVuelta(s, { fueraMs: 40 * MIN });
  assert.deepEqual(s.vueltas, { n: 3, cortas: 2 });
  [0, -5, NaN, 7 * 60 * MIN, "x"].forEach((fueraMs) => { s = Medidor.registrarVuelta(s, { fueraMs }); });
  assert.deepEqual(s.vueltas, { n: 3, cortas: 2 });
});

test("normalize deja solo dos enteros y nunca más cortas que vueltas", () => {
  assert.deepEqual(Medidor.normalize({}).vueltas, { n: 0, cortas: 0 });
  assert.deepEqual(Medidor.normalize({ vueltas: { n: 2, cortas: 9, otro: "x" } }).vueltas, { n: 2, cortas: 2 });
  assert.deepEqual(Medidor.normalize({ vueltas: { n: "a", cortas: 1 } }).vueltas, { n: 0, cortas: 0 });
});

function almacenFalso(inicial = {}) {
  const datos = { ...inicial };
  return { datos, getItem: (k) => (k in datos ? datos[k] : null), setItem: (k, v) => { datos[k] = String(v); }, removeItem: (k) => { delete datos[k]; } };
}

test("medirVuelta: una marca reciente de ocultarse cuenta una vuelta corta; una recarga o volver atrás, no", () => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const poner = (v) => Object.defineProperty(globalThis, "localStorage", { value: v, configurable: true, writable: true });
  const a = almacenFalso({ "finanzas-oculto-en": String(1000000 - 3 * MIN) });
  poner(a);
  try {
    Medidor.medirVuelta({ addEventListener() {}, visibilityState: "visible" }, a, 1000000, "navigate");
    assert.deepEqual(Medidor.leer().vueltas, { n: 1, cortas: 1 });
    assert.equal(a.datos["finanzas-oculto-en"], undefined, "la marca se consume");
    a.setItem("finanzas-oculto-en", String(1000000 - 3 * MIN));
    Medidor.medirVuelta({ addEventListener() {} }, a, 1000000, "reload");
    a.setItem("finanzas-oculto-en", String(1000000 - MIN));
    Medidor.medirVuelta({ addEventListener() {} }, a, 1000000, "back_forward");
    assert.deepEqual(Medidor.leer().vueltas, { n: 1, cortas: 1 });
  } finally { if (prev) Object.defineProperty(globalThis, "localStorage", prev); else delete globalThis.localStorage; }
});

test("el informe lleva los dos contadores, pasa la guarda de agregados, se lee de vuelta y lo dice en llano", () => {
  const medidor = Medidor.normalize({ vueltas: { n: 12, cortas: 5 } });
  const inf = M.construir({ hoy: "2026-12-12", ids: IDS, medidor, dispositivo: { ancho: 390 } });
  assert.deepEqual(inf.dispositivos[0].vueltas, { n: 12, cortas: 5 });
  assert.equal(M.soloAgregados(inf, IDS).ok, true);
  const leido = M.leerTexto(M.aTexto(inf, IDS), IDS);
  assert.equal(leido.ok, true);
  assert.deepEqual(leido.informe.dispositivos[0].vueltas, { n: 12, cortas: 5 });
  assert.ok(M.resumen(inf).includes("Arranques de cero tras ocultarse la app: 12 (5 en menos de 10 min)"));
  const vacio = M.construir({ hoy: "2026-12-12", ids: IDS, medidor: Medidor.normalize({}), dispositivo: {} });
  assert.equal(vacio.dispositivos[0].vueltas, null);
  assert.ok(M.resumen(vacio).some((l) => /sin arranques de cero tras ocultarse aún/.test(l)));
  const viejo = JSON.parse(M.aTexto(vacio, IDS).slice(M.PREFIJO.length));
  delete viejo.dispositivos[0].vueltas;
  assert.equal(M.leerTexto(`${M.PREFIJO} ${JSON.stringify(viejo)}`, IDS).ok, true);
});
