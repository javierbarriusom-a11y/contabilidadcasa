"use strict";
// N123 (10/12/2026): el informe de N26 mide lo que Chromium emulado no ve de un iPhone (letra base, área segura, campos por debajo de 16 px, zoom al enfocar).
// Todo son números: la segunda comprobación de privacidad del informe (`soloAgregados`) tiene que seguir dando por bueno el informe con el bloque nuevo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const motor = require("../informe-uso-motor.js");
const vista = fs.readFileSync(path.join(__dirname, "..", "views/informe-uso.js"), "utf8");

const SISTEMA = { dpr10: 30, seguraArriba: 47, seguraAbajo: 34, letraBase: 16, escala: 100, campos: 28, camposPequenos: 0, minTexto: 16, minSelect: 16, minArea: 16, zoomsAlEnfocar: 0 };

function informe(sistema) {
  return motor.construir({ hoy: "2026-12-10", ids: [], medidor: {}, dispositivo: { ancho: 390, alto: 844, instalada: true, nube: true, copiaDias: 3, sistema } });
}

test("N123 · el bloque «sistema» entra en el informe y pasa la comprobación de privacidad", () => {
  const inf = informe(SISTEMA);
  assert.deepEqual(inf.dispositivos[0].sistema, { ...SISTEMA, motorN: null, motorPrimera: null, motorMediana: null, motorP95: null }); // N133: sin simulaciones, null
  assert.equal(motor.soloAgregados(inf).ok, true, motor.soloAgregados(inf).mal.join(", "));
  const texto = motor.aTexto(inf);
  assert.match(texto, /"sistema":\{"dpr10":30,"seguraArriba":47,"seguraAbajo":34,"letraBase":16/);
});

test("N123 · lo que no es un número se descarta y lo que falta es null, no 0", () => {
  const sucio = informe({ ...SISTEMA, letraBase: "16px", minTexto: "<script>", escala: -5, zoomsAlEnfocar: null, campos: 99999999 });
  const s = sucio.dispositivos[0].sistema;
  assert.equal(s.letraBase, null);
  assert.equal(s.minTexto, null);
  assert.equal(s.escala, null);
  assert.equal(s.zoomsAlEnfocar, null, "sin vigilancia de zoom, el informe lo dice (null), no inventa 0");
  assert.equal(s.campos, 10000, "con tope");
  assert.equal(informe(undefined).dispositivos[0].sistema, null);
  assert.equal(motor.soloAgregados(sucio).ok, true);
});

test("N123 · una clave ajena dentro de «sistema» no pasa la privacidad", () => {
  const inf = informe(SISTEMA);
  inf.dispositivos[0].sistema.concepto = 1;
  assert.equal(motor.soloAgregados(inf).ok, false);
  const inf2 = informe(SISTEMA);
  inf2.dispositivos[0].sistema.minTexto = "Mercadona";
  assert.equal(motor.soloAgregados(inf2).ok, false);
});

test("N123 · ida y vuelta: lo pegado del otro móvil se reconstruye campo a campo y se resume en llano", () => {
  const texto = motor.aTexto(informe({ ...SISTEMA, camposPequenos: 2, minTexto: 13, zoomsAlEnfocar: 3 }));
  const leido = motor.leerTexto(texto);
  assert.equal(leido.ok, true);
  assert.equal(leido.informe.dispositivos[0].sistema.camposPequenos, 2);
  assert.equal(leido.informe.dispositivos[0].sistema.minTexto, 13);
  const linea = motor.resumen(leido.informe).find((l) => /campos visibles/.test(l));
  assert.match(linea, /28 campos visibles, 2 por debajo de 16 px; la página se amplió 3 veces al enfocar un campo/);
  const sin = motor.resumen(informe(SISTEMA)).find((l) => /campos visibles/.test(l));
  assert.doesNotMatch(sin, /amplió/);
});

test("N123 · la vista solo mide tamaños: no lee el valor de ningún campo ni su nombre", () => {
  const medida = vista.slice(vista.indexOf("function informeUsoSistema"), vista.indexOf("function informeUsoDispositivo"));
  assert.doesNotMatch(medida, /\.value\b|\.name\b|\.id\b|placeholder|innerText|textContent|getAttribute/);
  assert.match(medida, /getComputedStyle\(campo\)\.fontSize/);
  assert.match(vista, /sistema: informeUsoSistema\(\)/);
  assert.match(vista, /informeUsoVigilarZoom\(\);\n {2}if \(document\.readyState/);
});

test("N123 · versiones nuevas en index.html", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /informe-uso-motor\.js\?v=2026121\dn\d+/);
  assert.match(html, /views\/informe-uso\.js\?v=2026121\dn\d+/);
});
