// N26 (30/11/2026, D-N67) · informe para pegar: SOLO agregados (la regla que importa), lectura estricta, suma, «sin datos aún» y cableado.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const M = require("../informe-uso-motor.js");
const Medidor = require("../medidor-utilidad.js");

const raiz = path.resolve(__dirname, "..");
const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const IDS = Medidor.FUNCIONES.map((f) => f.id);
const HOY = "2026-11-30";

const medidorDe = (extra = {}) => ({
  desde: "2026-10-26",
  meses: {
    "2026-10": { "hoy-v2": { vistas: 12, acciones: 7, diasAccion: 6, descartes: 1, deshechos: 0 } },
    "2026-11": { "hoy-v2": { vistas: 20, acciones: 11, diasAccion: 9, descartes: 2, deshechos: 1 }, "movimientos-v2": { vistas: 3, acciones: 1, diasAccion: 1, descartes: 0, deshechos: 0 } },
  },
  alturas: [{ a: "hoy", w: 390, h: 2650 }, { a: "hoy", w: 390, h: 2750 }, { a: "caja", w: 390, h: 1800 }],
  ...extra,
});
const DISP = { ancho: 390, alto: 844, instalada: false, nube: true, copiaDias: 12 };
const CALIDAD = { meses: 13, movimientos: 640, pctPartida: 87, reglas: 21, recibos: { vivos: 14, subida: 2, nuevo: 1, variable: 4, parados: 1 }, nombres: { conceptos: 120, reconocidos: 70, movimientos: 500, movReconocidos: 350 } };

test("el informe lleva uso, altura de Hoy por área y calidad, y nada más", () => {
  const informe = M.construir({ hoy: HOY, ids: IDS, medidor: medidorDe(), dispositivo: DISP, calidad: CALIDAD });
  assert.equal(informe.generado, HOY);
  assert.deepEqual(informe.uso["2026-11"]["hoy-v2"], [20, 11, 9, 2, 1]);
  const d = informe.dispositivos[0];
  assert.deepEqual(d.hoy, [{ area: "hoy", ancho: 390, px: 2700, n: 2 }, { area: "caja", ancho: 390, px: 1800, n: 1 }]);
  assert.equal(d.instalada, false);
  assert.equal(d.nube, true);
  assert.equal(d.calidad.recibos.vivos, 14);
  assert.deepEqual(M.soloAgregados(informe, IDS), { ok: true, mal: [] });
});

test("PRIVACIDAD · ningún texto del medidor, de las alturas ni de la calidad se cuela al informe", () => {
  // Un almacén hostil: ids de función con un concepto, un área inventada y cadenas donde debería haber números.
  const hostil = medidorDe({
    meses: { "2026-11": { "hoy-v2": { vistas: 5, acciones: 1, diasAccion: 1, descartes: 0, deshechos: 0 }, "MERCADONA 12,50 €": { vistas: 9 }, "bizum-a-pepa": { vistas: 9 } } },
    alturas: [{ a: "PEPA FICTICIA", w: 390, h: 100 }, { a: "hoy", w: "390", h: "2650" }],
    desde: "IBERDROLA",
  });
  const calidad = { ...CALIDAD, concepto: "RECIBO LUZ", recibos: { vivos: "14", importe: 61.2 }, nombres: { conceptos: 3, ejemplo: "Mercadona" } };
  const texto = M.aTexto(M.construir({ hoy: HOY, ids: IDS, medidor: hostil, dispositivo: { ...DISP, usuario: "pepa@x.es" }, calidad }), IDS);
  assert.doesNotMatch(texto, /MERCADONA|PEPA|IBERDROLA|bizum|RECIBO LUZ|12,50|61[.,]2|pepa@|ejemplo|importe|\bconcepto\b/i);
  assert.match(texto, /^FINANZAS-INFORME-1 \{/);
});

test("PRIVACIDAD · aTexto se niega a emitir un informe con un texto que no es un agregado", () => {
  const informe = M.construir({ hoy: HOY, ids: IDS, medidor: medidorDe(), dispositivo: DISP, calidad: CALIDAD });
  informe.dispositivos[0].calidad.concepto = "MERCADONA";
  assert.throws(() => M.aTexto(informe, IDS), /no es un agregado/);
  const otro = M.construir({ hoy: HOY, ids: IDS, medidor: medidorDe(), dispositivo: DISP, calidad: CALIDAD });
  otro.uso["2026-11"]["BIZUM A PEPA"] = [1, 1, 1, 1, 1];
  assert.throws(() => M.aTexto(otro, IDS), /no es un agregado/);
  const area = M.construir({ hoy: HOY, ids: IDS, medidor: medidorDe(), dispositivo: DISP, calidad: CALIDAD });
  area.dispositivos[0].hoy[0].area = "PEPA";
  assert.throws(() => M.aTexto(area, IDS), /no es un agregado/);
});

test("solo van los dos últimos meses con uso", () => {
  const largo = medidorDe({ meses: { "2026-08": { "hoy-v2": { vistas: 9 } }, "2026-09": { "hoy-v2": { vistas: 9 } }, "2026-10": { "hoy-v2": { vistas: 9 } }, "2026-11": { "hoy-v2": { vistas: 9 } } } });
  assert.deepEqual(Object.keys(M.construir({ hoy: HOY, ids: IDS, medidor: largo }).uso), ["2026-10", "2026-11"]);
});

test("leer un texto pegado: ida y vuelta, y reconstruye campo a campo (lo ajeno no pasa)", () => {
  const informe = M.construir({ hoy: HOY, ids: IDS, medidor: medidorDe(), dispositivo: DISP, calidad: CALIDAD });
  const ida = M.leerTexto(M.aTexto(informe, IDS), IDS);
  assert.equal(ida.ok, true);
  assert.deepEqual(ida.informe, informe);
  // Un texto manipulado a mano con campos de más, una función inventada y un área inventada.
  const sucio = JSON.parse(M.aTexto(informe, IDS).slice(M.PREFIJO.length));
  sucio.secreto = "MERCADONA";
  sucio.dispositivos[0].usuario = "pepa";
  sucio.dispositivos[0].hoy.push({ area: "PEPA", ancho: 390, px: 10, n: 1 });
  sucio.uso["2026-11"]["MERCADONA"] = [9, 9, 9, 9, 9];
  const limpio = M.leerTexto(`${M.PREFIJO} ${JSON.stringify(sucio)}`, IDS);
  assert.equal(limpio.ok, true);
  assert.deepEqual(limpio.informe, informe);
  assert.doesNotMatch(JSON.stringify(limpio.informe), /MERCADONA|pepa|PEPA|secreto/);
});

test("leer un texto pegado: dice qué falla en lugar de adivinar", () => {
  assert.match(M.leerTexto("hola", IDS).motivo, /no parece un informe/);
  assert.match(M.leerTexto("", IDS).motivo, /no parece un informe/);
  const texto = M.aTexto(M.construir({ hoy: HOY, ids: IDS, medidor: medidorDe(), dispositivo: DISP }), IDS);
  assert.match(M.leerTexto(texto.slice(0, texto.length - 20), IDS).motivo, /cortado/);
  assert.match(M.leerTexto(`${M.PREFIJO} {"v":2,"dispositivos":[{}]}`, IDS).motivo, /otra versión/);
  assert.match(M.leerTexto(`${M.PREFIJO} ${"x".repeat(50000)}`, IDS).motivo, /demasiado largo/);
});

test("sumar: el uso se suma por mes y función; cada dispositivo conserva lo suyo; como mucho cuatro", () => {
  const a = M.construir({ hoy: HOY, ids: IDS, medidor: medidorDe(), dispositivo: DISP, calidad: CALIDAD });
  const b = M.construir({ hoy: "2026-11-29", ids: IDS, medidor: medidorDe(), dispositivo: { ...DISP, ancho: 1440, instalada: true } });
  const s = M.sumar(a, b);
  assert.deepEqual(s.uso["2026-11"]["hoy-v2"], [40, 22, 18, 4, 2]);
  assert.equal(s.dispositivos.length, 2);
  assert.equal(s.generado, HOY);
  assert.deepEqual(s.dispositivos.map((d) => d.ancho), [390, 1440]);
  assert.equal(M.sumar(M.sumar(s, s), s).dispositivos.length, 4);
  assert.deepEqual(M.soloAgregados(s, IDS), { ok: true, mal: [] });
  assert.match(M.resumen(s).join(" "), /2 dispositivos/);
});

test("«sin datos aún»: menos de cinco vistas no se interpretan", () => {
  assert.deepEqual(M.lecturaFuncion([4, 4, 4, 0, 0]), { suficiente: false, vistas: 4, tasa: null });
  assert.deepEqual(M.lecturaFuncion([20, 11, 9, 2, 1]), { suficiente: true, vistas: 20, tasa: 45 });
  assert.equal(M.lecturaFuncion(undefined).suficiente, false);
});

test("el medidor guarda la altura de Hoy: redondeada a 10, una por área, ancho y día, y solo áreas conocidas", () => {
  let s = Medidor.normalize(null);
  assert.deepEqual(s.alturas, []);
  s = Medidor.registrarAltura(s, { area: "hoy", ancho: 390, px: 2654, hoy: HOY });
  s = Medidor.registrarAltura(s, { area: "hoy", ancho: 390, px: 2701, hoy: HOY }); // la misma área, ancho y día: se queda la última
  s = Medidor.registrarAltura(s, { area: "hoy", ancho: 1440, px: 1400, hoy: HOY });
  s = Medidor.registrarAltura(s, { area: "PEPA", ancho: 390, px: 500, hoy: HOY });
  s = Medidor.registrarAltura(s, { area: "mes", ancho: 0, px: 500, hoy: HOY });
  s = Medidor.registrarAltura(s, { area: "mes", ancho: 390, px: 0, hoy: HOY });
  assert.deepEqual(s.alturas, [{ a: "hoy", w: 390, h: 2700, d: HOY }, { a: "hoy", w: 1440, h: 1400, d: HOY }]);
  // Un almacén manipulado con texto donde van números no pasa la normalización.
  const roto = Medidor.normalize({ alturas: [{ a: "hoy", w: 390, h: "alto", d: HOY }, { a: "x", w: 390, h: 100, d: HOY }, { a: "hoy", w: 390, h: 100, d: "ayer" }, { a: "caja", w: 390, h: 100, d: HOY }] });
  assert.deepEqual(roto.alturas, [{ a: "caja", w: 390, h: 100, d: HOY }]);
  for (let i = 0; i < 80; i += 1) s = Medidor.registrarAltura(s, { area: "hoy", ancho: 300 + i, px: 1000, hoy: HOY });
  assert.ok(s.alturas.length <= 40);
});

test("cableado: tarjeta plegada en Ajustes, scripts en orden, service worker y build, Hoy mide y el medidor conoce la función", () => {
  const html = leer("index.html");
  assert.match(html, /<details class="e19-card prevision-calidad-card huella-extracto-card" id="informeUsoCard">\s*<summary>Informe para pegar/);
  assert.ok(html.indexOf('src="informe-uso-motor.js?v=') > 0 && html.indexOf('src="views/informe-uso.js?v=') > html.indexOf('src="informe-uso-motor.js?v='), "el motor antes que la vista");
  for (const f of ["service-worker.js", "tools/build-public-site.mjs"]) {
    const t = leer(f);
    assert.ok(t.includes("informe-uso-motor.js") && t.includes("views/informe-uso.js"), f);
  }
  const hoy = leer("views/hoy-v2.js");
  assert.match(hoy, /FinanceMedidor\?\.anotarAltura\?\.\(hoyV2AreaActual\(\), root, \{ detalle: casa\.classList\.contains\(HOY_V2_DETAIL_CLASS\) \}\)/);
  assert.ok(IDS.includes("informe-uso"));
  const vista = leer("views/informe-uso.js");
  assert.doesNotMatch(vista, /^(let|const|var) /m, "solo funciones a nivel superior (scripts clásicos)");
  assert.match(vista, /isoLocalDate\(new Date\(\)\)/);
  assert.doesNotMatch(vista, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/, "el informe no sale por la red");
  assert.doesNotMatch(leer("informe-uso-motor.js"), /fetch\(|XMLHttpRequest|sendBeacon|localStorage|document\./, "motor puro");
});
