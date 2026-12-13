// N25 (4/12/2026; D-N67 b respondida con el informe de N26: la app se usa desde una pestaña de Safari, con la nube activa y sin copia
// descargada). Si la app vive en una pestaña de Safari del iPhone, iOS puede borrar lo que guarda en siete días sin abrirla: Hoy lo dice
// (solo si falta una copia reciente) y Ajustes también (con la última copia y los pasos para la pantalla de inicio). Se pide además
// almacenamiento persistente una vez y el informe lleva lo que respondió el navegador.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Aviso = require("../views/copia-aviso.js");
const M = require("../informe-uso-motor.js");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const HOY = new Date("2026-12-04T10:00:00Z");
const hace = (dias) => new Date(HOY.getTime() - dias * 24 * 60 * 60 * 1000).toISOString();

test("fuera de una pestaña de Safari de iOS (instalada, ordenador u otro navegador) o sin datos, nada", () => {
  assert.equal(Aviso.pestana({ pestanaIos: false, hayDatos: true, hoy: HOY }), null);
  assert.equal(Aviso.pestana({ pestanaIos: true, hayDatos: false, hoy: HOY }), null);
});

test("en una pestaña, sin copia: en Hoy y en Ajustes, con «no consta ninguna copia»; la nube cambia el peso y el paso final", () => {
  const conNube = Aviso.pestana({ pestanaIos: true, nube: true, hayDatos: true, hoy: HOY });
  assert.equal(conNube.enHoy, true);
  assert.equal(conNube.copiaVieja, true);
  assert.equal(conNube.nivel, "aviso", "con la nube, sin el borde marcado");
  assert.match(conNube.texto, /pestaña de Safari: si pasa una semana sin abrirla, el iPhone puede borrar/);
  assert.match(conNube.texto, /La nube tiene vuestros datos/);
  assert.equal(conNube.copia, "No consta ninguna copia descargada desde este navegador.");
  assert.equal(conNube.pasos.length, 3);
  assert.match(conNube.pasos[0], /Descargad antes una copia/);
  assert.match(conNube.pasos[1], /«Añadir a pantalla de inicio»/);
  assert.match(conNube.pasos[2], /entrad otra vez en la nube/);
  const sinNube = Aviso.pestana({ pestanaIos: true, nube: false, hayDatos: true, hoy: HOY });
  assert.equal(sinNube.nivel, "urgente");
  assert.match(sinNube.texto, /solo están en este iPhone/);
  assert.match(sinNube.pasos[2], /restaurad la copia en Ajustes › Datos: la app instalada guarda sus datos aparte de Safari y empieza vacía/);
});

test("con una copia de 30 días o menos, Hoy no dice nada y Ajustes sigue diciendo lo de la pantalla de inicio, con la fecha de la copia", () => {
  const reciente = Aviso.pestana({ pestanaIos: true, nube: true, ultimaCopia: hace(3), hayDatos: true, hoy: HOY });
  assert.equal(reciente.enHoy, false);
  assert.equal(reciente.copiaVieja, false);
  assert.equal(reciente.copia, "Última copia descargada: hace 3 días.");
  assert.equal(Aviso.pestana({ pestanaIos: true, ultimaCopia: hace(0), hayDatos: true, hoy: HOY }).copia, "Última copia descargada: hoy.");
  assert.equal(Aviso.pestana({ pestanaIos: true, ultimaCopia: hace(1), hayDatos: true, hoy: HOY }).copia, "Última copia descargada: hace 1 día.");
  assert.equal(Aviso.pestana({ pestanaIos: true, ultimaCopia: hace(30), hayDatos: true, hoy: HOY }).enHoy, false);
  assert.equal(Aviso.pestana({ pestanaIos: true, ultimaCopia: hace(31), hayDatos: true, hoy: HOY }).enHoy, true);
});

test("cableado: Hoy, Ajustes en lugar de DEC-41, el botón de siempre, la persistencia una vez y sin titulares", () => {
  const vista = read("views/copia-aviso.js");
  assert.match(vista, /navigator\.standalone === false/);
  assert.match(vista, /function copiaAvisoHoyHtml\(\) \{[\s\S]*?if \(!aviso\?\.enHoy\) return "";/);
  assert.match(vista, /const pestana = donde === "ajustes" \? copiaPestanaEstado\(\) : null;/, "en Ajustes, una sola línea");
  assert.match(vista, /data-copia-aviso-descargar>Descargar copia ahora</);
  assert.match(vista, /almacen\.persist\(\)/);
  assert.match(vista, /if \(!almacen\?\.persist \|\| copiaPersistente\(\) === true\) return;/, "se pide una vez: con el permiso concedido no se vuelve a pedir");
  assert.doesNotMatch(vista, /<h[1-6]/, "XGO-01: sin titulares");
  assert.match(read("views/hoy-v2.js"), /\$\{hoyV2ExtractosAtrasados\(hoy\)\}\n\s+\$\{globalThis\.copiaAvisoHoyHtml\?\.\(\) \|\| ""\}/);
  assert.match(read("views/informe-uso.js"), /persistente: globalThis\.copiaPersistente\?\.\(\) \?\? null/);
  const css = read("styles.css");
  assert.match(css, /\.copia-aviso-pasos \{/);
  assert.match(css, /\.copia-aviso-como summary \{\n  padding: 12px 0;[^\n]*\n  line-height: 20px;/, "el desplegable de Hoy, con 44 px de toque (12 + 20 + 12) y su triángulo");
  assert.match(read("index.html"), /views\/copia-aviso\.js\?v=(?:20261204n25|20261214pliegues)/);
});

test("el informe de N26 lleva «persistente» (true, false o null), ida y vuelta, y sigue siendo solo agregados", () => {
  const ids = ["hoy-v2"];
  const informe = M.construir({ hoy: "2026-12-04", ids, medidor: {}, dispositivo: { ancho: 440, alto: 836, instalada: false, nube: true, copiaDias: null, persistente: true } });
  assert.equal(informe.dispositivos[0].persistente, true);
  assert.equal(M.construir({ hoy: "2026-12-04", ids, medidor: {}, dispositivo: {} }).dispositivos[0].persistente, null);
  assert.deepEqual(M.soloAgregados(informe, ids), { ok: true, mal: [] });
  const vuelta = M.leerTexto(M.aTexto(informe), ids);
  assert.equal(vuelta.ok, true);
  assert.equal(vuelta.informe.dispositivos[0].persistente, true);
});
