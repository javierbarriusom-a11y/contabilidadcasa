// #869 (19/12/2026, aprobado por el propietario; seguimiento en #854): «Control financiero» es un destino propio tras Hoy, sobre el panel de
// #866, y se llega desde la entrada limpia sin parámetros: no depende de V3, Agenda ni Tabler. Hoy conserva su acceso.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const Nav = require("../views/navegacion-v2.js");

test("Control financiero es el segundo destino, con su pantalla propia, y deja de marcar Hoy", () => {
  assert.equal(Nav.DESTINOS[1].id, "control");
  assert.equal(Nav.DESTINOS[1].href, "control-cuentas");
  assert.equal(Nav.destinoDe("control-cuentas"), "control");
  assert.equal(Nav.destinoDe("home"), "hoy");
  assert.match(Nav.menuHtml("control-cuentas"), /data-destino="control"><a href="#control-cuentas" aria-current="page">/);
  assert.doesNotMatch(Nav.menuHtml("control-cuentas"), /data-destino="hoy"><a href="#home" aria-current/);
});

test("en la barra del móvil se lee «Control» y su nombre accesible es el completo", () => {
  const barra = Nav.barraHtml("control-cuentas");
  assert.match(barra, /<a href="#control-cuentas" data-destino="control" aria-label="Control financiero" aria-current="page">/);
  assert.match(barra, /<span>Control<\/span>/);
  assert.doesNotMatch(barra, /data-destino="hoy" aria-label/, "los demás destinos no cambian");
});

test("el panel y su arranque ya no piden V3, Agenda ni Tabler; el botón de Agenda solo con Agenda", () => {
  const vista = read("views/prevision-v2.js");
  const cuentas = vista.slice(vista.indexOf("function previsionControlCuentas("), vista.indexOf("function previsionV2Html("));
  assert.doesNotMatch(cuentas, /agendaFechaHabilitada\(\)/);
  assert.match(cuentas, /if \(!previsionControlDisponible\(\)\) return "";/);
  assert.match(cuentas, /previsionV2AgendaActiva\(\) \? "Revisar fechas en Agenda" : "Ver la previsión"/);
  const init = vista.slice(vista.indexOf("function previsionControlInit("), vista.indexOf("function previsionV2Init("));
  assert.doesNotMatch(init, /agendaFechaHabilitada|previsionV2AgendaActiva\(\) \|\|/);
  assert.match(init, /if \(!vista \|\| !previsionControlDisponible\(\)\) return;/);
});

test("título de la pantalla y aviso inicial sin pedir el piloto", () => {
  assert.match(codigoApp(), /"control-cuentas": \{ eyebrow: "Control", title: "Control financiero" \}/);
  const html = read("index.html");
  assert.doesNotMatch(html, /Activa el piloto de Agenda y Tabler/);
  assert.match(html, /id="abrirControl"/, "Hoy conserva su acceso");
});

test("la barra del móvil reparte seis columnas en v2 y en Tabler", () => {
  assert.match(read("tema-v2.css"), /\.barra-destinos-v2 ul \{\s*display: grid;\s*\/\*[^*]*\*\/\s*grid-template-columns: 1fr 1fr 1\.45fr 1fr 1\.35fr 1fr;/);
  // Tabler con Añadir al lado (430-860 px, opción A de #872): seis columnas al ancho de cada nombre, con 44 px de diana como mínimo.
  assert.match(read("tema-tabler.css"), /grid-template-columns: repeat\(6, minmax\(44px, auto\)\);/);
});
