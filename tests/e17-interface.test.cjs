const { VERSION_APP_RE } = require("./helpers/version-app.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const html = read("index.html");
const app = codigoApp();
const css = read("styles.css");
const worker = read("service-worker.js");
const E17Experience = require(path.join(root, "e17-experience.js"));

// T-1 sustituye los cuatro verbos (Hoy, Actualizar, Prever, Decidir) por las seis vistas del
// rediseño: Hoy, Plan, Deuda, Datos, Cierre y Ajustes. «Prever» y «Decidir» dejan de ser pestaña
// principal — el primero sigue accesible desde el menú avanzado, el segundo se releva.
test("E17 prioriza las vistas del rediseño (agrupadas por ritmo desde la Ola 1) y conserva las herramientas en segundo nivel", () => {
  const home = html.indexOf('<a href="#home" class="nav-primary-link active">');
  const plan = html.indexOf('<a href="#plan" class="nav-primary-link">');
  const cierre = html.indexOf('<a href="#cierre" class="nav-primary-link">');
  const deuda = html.indexOf('<a href="#deuda-ruta" class="nav-primary-link">');
  const ajustes = html.indexOf('<a href="#ajustes" class="nav-primary-link">');
  const advanced = html.indexOf('id="advancedNav"');
  // Ola 1 (entrega 1): «Datos» sale (alias de Registrar) y Cierre pasa a «Cada mes», junto a Plan.
  assert.ok(
    home < plan && plan < cierre && cierre < deuda && deuda < ajustes && ajustes < advanced,
    "las vistas deben aparecer en orden Hoy, Plan, Cierre, Deuda, Ajustes, antes del menú avanzado",
  );
  assert.ok(!html.includes('<a href="#update-hub" class="nav-primary-link">'), "«Datos» ya no es entrada principal");
  assert.match(html, /Herramientas avanzadas/);
  assert.ok(!html.includes('<a href="#forecast" class="nav-primary-link">'), "Prever ya no es pestaña principal");
  assert.ok(!html.includes('<a href="#new-life-definitive" class="nav-primary-link">'), "Decidir ya no es pestaña principal");
});

test("E17 ofrece estado, ayuda contextual, lanzador y preferencias locales", () => {
  assert.match(html, /id="e17ViewGuide"/);
  assert.match(html, /id="e17LauncherDialog"/);
  assert.match(html, /id="e17PreferencesDialog"/);
  assert.match(app, /function renderE17ViewGuide/);
  assert.match(app, /function renderE17Launcher/);
  assert.match(app, /function applyE17Preferences/);
  assert.match(app, /E17_PREFERENCES_KEY/);
  assert.match(html, /e17-experience\.js/);
  assert.match(app, /FinanceE17Experience/);
  assert.match(app, /storageSet\(storageKey\(E17_PREFERENCES_KEY\)/);
  assert.match(app, /La pantalla actual no envía datos fuera/);
  assert.match(css, /\.e17-view-guide/);
});

test("E17 queda disponible con el shell offline versionado", () => {
  assert.match(worker, /20260821-d1a1/);
  assert.match(html, VERSION_APP_RE);
  assert.match(html, /styles.css\?v=(?:20261204n25|20261202lote|2026112(?:1(?:dec38d|areas|d658)|2und(?:1[37]|04)|6r1a|7dn57|8p3|8p2))/);
});

test("E18 enlaza una guía offline específica desde cada flujo crítico", () => {
  assert.match(app, /data-e17-open="guide"/);
  assert.match(app, /guideTopicFor\(activeViewId\)/);
  assert.match(html, /id="e17FlowGuideDialog"/);
});

// --- T2 · el buscador universal cubre todos los enlaces de navegación, no solo los de cuando se
// construyó (sesión 199 — 8 huecos reales encontrados: registrar, plan, cierre,
// planificacion-partidas, analisis, prevision, update-data, operations-manual) --------------------

test("T2 · todo enlace de la navegación principal y avanzada tiene su entrada en E17Experience.TASKS", () => {
  const sideNavStart = html.indexOf('<nav class="side-nav"');
  const sideNavEnd = html.indexOf("</nav>", sideNavStart);
  assert.ok(sideNavStart >= 0 && sideNavEnd > sideNavStart, "no se encontró la navegación lateral");
  const sideNav = html.slice(sideNavStart, sideNavEnd);
  const hrefs = new Set([...sideNav.matchAll(/href="#([a-z0-9-]+)"/g)].map((match) => match[1]));
  assert.ok(hrefs.size > 10, "la extracción de enlaces del side-nav no debería quedar casi vacía");
  const targets = new Set(E17Experience.TASKS.map((item) => item.target));
  const missing = [...hrefs].filter((href) => !targets.has(href));
  assert.deepEqual(missing, [], `enlaces de navegación sin entrada en el buscador universal: ${missing.join(", ")}`);
});

test("T2 · las 45 pantallas navegables no tienen ningún target duplicado en TASKS", () => {
  const targets = E17Experience.TASKS.filter((item) => !item.tab).map((item) => item.target);
  assert.equal(new Set(targets).size, targets.length, "hay un target repetido en TASKS");
  // Una pestaña (Plan › Agenda, 25/12/2026) comparte pantalla y se distingue por `tab`.
  assert.deepEqual(E17Experience.TASKS.filter((item) => item.tab).map((item) => [item.target, item.tab]), [["plan", "agenda"]]);
  assert.equal(E17Experience.findTasks("agenda")[0].tab, "agenda", "al buscar «agenda», lo primero es la Agenda");
});
