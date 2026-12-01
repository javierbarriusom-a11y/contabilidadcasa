// N37 (1/12/2026) · el informe de N26 se completa: fallos de la app (solo fichero), tema, altura de Partidas/Cartera/Ajustes y «Compartir».
// La regla que importa sigue siendo la de N26: solo agregados.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const M = require("../informe-uso-motor.js");
const Medidor = require("../medidor-utilidad.js");

const raiz = path.resolve(__dirname, "..");
const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const IDS = Medidor.FUNCIONES.map((f) => f.id);
const HOY = "2026-12-01";
const medidor = (extra = {}) => ({
  desde: "2026-10-26",
  meses: {},
  alturas: [],
  pantallas: [{ r: "partidas", w: 390, h: 5310 }, { r: "partidas", w: 390, h: 5330 }, { r: "cartera", w: 390, h: 8750 }, { r: "ajustes", w: 390, h: 4750 }],
  fallos: { "2026-10": { "app.js": 1 }, "2026-11": { "app.js": 3, "views/hoy-v2.js": 1 }, "2026-12": { "otro": 2 } },
  ...extra,
});
const construir = (extra, disp = {}) => M.construir({ hoy: HOY, ids: IDS, medidor: medidor(extra), dispositivo: { ancho: 390, alto: 844, instalada: true, nube: false, copiaDias: 3, clasico: false, ...disp } });

test("el informe lleva la altura de Partidas, Cartera y Ajustes (mediana por ruta y ancho), el tema y los fallos", () => {
  const d = construir().dispositivos[0];
  assert.deepEqual(d.pantallas, [{ ruta: "partidas", ancho: 390, px: 5320, n: 2 }, { ruta: "cartera", ancho: 390, px: 8750, n: 1 }, { ruta: "ajustes", ancho: 390, px: 4750, n: 1 }]);
  assert.equal(d.clasico, false);
  assert.deepEqual(d.fallos, { "2026-11": { "app.js": 3, "views/hoy-v2.js": 1 }, "2026-12": { otro: 2 } }); // solo los dos últimos meses
  assert.deepEqual(M.soloAgregados(construir(), IDS), { ok: true, mal: [] });
});

test("el tema se dice con tres estados: v2, clásico y «no sé»", () => {
  assert.equal(construir({}, { clasico: true }).dispositivos[0].clasico, true);
  assert.equal(construir({}, { clasico: undefined }).dispositivos[0].clasico, null);
  assert.match(M.resumen(construir({}, { clasico: true })).join(" "), /tema clásico en uso/);
  assert.doesNotMatch(M.resumen(construir()).join(" "), /tema clásico/);
});

test("PRIVACIDAD · un fallo con un mensaje, una ruta o un concepto como «fichero» no llega al informe", () => {
  const hostil = medidor({
    fallos: { "2026-12": { "app.js": 1, "Error: MERCADONA 12,50 €": 4, "../../etc/passwd": 2, "views/<script>.js": 1, "https://x.es/a.js": 1 } },
    pantallas: [{ r: "MERCADONA", w: 390, h: 100 }, { r: "partidas", w: "390; DROP", h: 100 }],
  });
  const informe = M.construir({ hoy: HOY, ids: IDS, medidor: hostil, dispositivo: { clasico: false } });
  const texto = M.aTexto(informe, IDS);
  assert.deepEqual(informe.dispositivos[0].fallos, { "2026-12": { "app.js": 1 } });
  assert.deepEqual(informe.dispositivos[0].pantallas, []);
  for (const fuga of ["MERCADONA", "passwd", "script", "https", "Error", "€", "DROP"]) assert.ok(!texto.includes(fuga), `se coló «${fuga}»`);
});

test("PRIVACIDAD · aTexto rechaza un informe armado a mano con un texto en fallos o en la ruta de una pantalla", () => {
  const informe = construir();
  informe.dispositivos[0].fallos["2026-12"]["Error: IBAN ES12"] = 1;
  assert.throws(() => M.aTexto(informe, IDS), /no es un agregado/);
  const otro = construir();
  otro.dispositivos[0].pantallas.push({ ruta: "movimientos-de-juan", ancho: 390, px: 100, n: 1 });
  assert.throws(() => M.aTexto(otro, IDS), /no es un agregado/);
});

test("ida y vuelta: leer un informe pegado conserva los campos nuevos y descarta lo ajeno; un informe antiguo sigue valiendo", () => {
  const texto = M.aTexto(construir(), IDS);
  const leido = M.leerTexto(texto, IDS);
  assert.equal(leido.ok, true);
  assert.deepEqual(leido.informe.dispositivos[0].pantallas.map((p) => p.ruta), ["partidas", "cartera", "ajustes"]);
  assert.equal(leido.informe.dispositivos[0].clasico, false);
  assert.equal(leido.informe.dispositivos[0].fallos["2026-11"]["app.js"], 3);
  // El informe de N26 (sin los campos nuevos) se lee igual: los campos son opcionales.
  const antiguo = `${M.PREFIJO} ${JSON.stringify({ v: 1, generado: "2026-11-30", uso: {}, dispositivos: [{ ancho: 390, alto: 844, instalada: true, nube: false, copiaDias: 5, desde: "", hoy: [], calidad: null }] })}`;
  const l2 = M.leerTexto(antiguo, IDS);
  assert.equal(l2.ok, true);
  assert.deepEqual(l2.informe.dispositivos[0].pantallas, []);
  assert.equal(l2.informe.dispositivos[0].clasico, null);
  // Y uno pegado con un fichero malicioso lo pierde.
  const sucio = texto.replace('"app.js":3', '"Error: MERCADONA":3');
  assert.ok(!JSON.stringify(M.leerTexto(sucio, IDS).informe).includes("MERCADONA"));
});

test("sumar dos dispositivos conserva el tema, las alturas y los fallos de cada uno", () => {
  const suma = M.sumar(construir({}, { clasico: false }), construir({ fallos: {} }, { clasico: true }));
  assert.deepEqual(suma.dispositivos.map((d) => d.clasico), [false, true]);
  assert.equal(suma.dispositivos.length, 2);
  assert.deepEqual(M.soloAgregados(suma, IDS), { ok: true, mal: [] });
});

test("el medidor guarda la altura de las pantallas largas: a 10 px, una por ruta, ancho y día, y solo las tres conocidas", () => {
  assert.deepEqual(Medidor.RUTAS_PANTALLA, ["partidas", "cartera", "ajustes"]);
  let s = Medidor.registrarPantalla(null, { ruta: "partidas", ancho: 390, px: 5312, hoy: HOY });
  s = Medidor.registrarPantalla(s, { ruta: "partidas", ancho: 390, px: 5405, hoy: HOY });
  s = Medidor.registrarPantalla(s, { ruta: "cierre", ancho: 390, px: 2000, hoy: HOY });
  s = Medidor.registrarPantalla(s, { ruta: "cartera", ancho: 0, px: 100, hoy: HOY });
  assert.deepEqual(s.pantallas, [{ r: "partidas", w: 390, h: 5410, d: HOY }]);
  assert.deepEqual(Medidor.normalize({ pantallas: [{ r: "x", w: 1, h: 10, d: HOY }, { r: "ajustes", w: 390, h: 4750, d: HOY }] }).pantallas, [{ r: "ajustes", w: 390, h: 4750, d: HOY }]);
});

test("cableado: el informe lleva el tema y «Compartir» solo si el navegador lo ofrece; el medidor se mide solo al llegar a la pantalla", () => {
  const vista = leer("views/informe-uso.js");
  assert.match(vista, /clasico:\s*typeof document/);
  assert.match(vista, /typeof navigator\.share === "function"/);
  assert.match(vista, /AbortError/); // cancelar la hoja no es un error
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(vista), "el informe no hace peticiones de red");
  const medidorJs = leer("medidor-utilidad.js");
  assert.match(medidorJs, /"planificacion-partidas": "partidas", "inversion-cartera": "cartera", ajustes: "ajustes"/);
  assert.match(medidorJs, /medirPantalla\(doc\)/);
});

test("copiaDias sale de la fecha de la última copia aunque esté al día (antes salía «sin dato» justo con la copia reciente o con la nube)", () => {
  const vista = leer("views/informe-uso.js");
  assert.match(vista, /scenarioSettings\?\.lastEmergencyBackupAt/);
  assert.ok(!/copiaDias: Number\.isFinite\(estado\?\.dias\)/.test(vista), "ya no depende de copiaAvisoEstado(), que devuelve null con una copia reciente");
});
