// N98 · «Qué hemos cambiado» (8/12/2026; solo con ?v3=1, D-N87): cada edición de los almacenes del hogar con su valor de antes y «Volver a…».
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const H = require("../historial.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const J = JSON.stringify;

test("N98 · anota cada hoja que cambia; crear el almacén no es una edición; sellos y cálculos automáticos fuera", () => {
  assert.deepEqual(H.anotar([], "seriesOverrides", null, J({ a: { planned: 1 } }), 1), [], "primera escritura del almacén");
  const l = H.anotar([], "scenarioSettings", J({ operatingReserve: 0, updatedAt: "x", forecastAssumptions: { a: 1 } }), J({ operatingReserve: 1200, updatedAt: "y", forecastAssumptions: { a: 2 } }), 1000);
  assert.deepEqual(l.map((x) => [x.ruta, x.antes, x.despues]), [[["operatingReserve"], 0, 1200]]);
  const nuevo = H.anotar([], "seriesOverrides", J({}), J({ "expense|luz|2026-12": { planned: 110 } }), 1);
  assert.deepEqual(nuevo.map((x) => [x.ruta, x.antes, x.despues]), [[["expense|luz|2026-12", "planned"], undefined, 110]], "un objeto nuevo se abre en sus hojas");
});

test("N98 · lo mismo en 2 minutos se funde (con el «antes» de verdad) y volver al principio no deja línea; más de 12 a la vez, un resumen", () => {
  let l = H.anotar([], "scenarioSettings", J({ r: 0 }), J({ r: 1200 }), 1000);
  l = H.anotar(l, "scenarioSettings", J({ r: 1200 }), J({ r: 1500 }), 1000 + 60000);
  assert.deepEqual(l.map((x) => [x.antes, x.despues]), [[0, 1500]]);
  assert.deepEqual(H.anotar(l, "scenarioSettings", J({ r: 1500 }), J({ r: 0 }), 1000 + 90000), []);
  const tarde = H.anotar(l, "scenarioSettings", J({ r: 1500 }), J({ r: 0 }), 1000 + 60000 + H.FUNDIR_MS + 1);
  assert.equal(tarde.length, 2, "pasado el plazo, es otro cambio");
  const muchos = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`k${i}`, i]));
  const r = H.anotar([], "budgets", J({}), J(muchos), 1);
  assert.equal(r.length, 1);
  assert.equal(r[0].resumen, true);
  assert.equal(H.deshacible(r[0]), false);
});

test("N98 · poda a 90 días y 2.000 líneas", () => {
  const ahora = Date.UTC(2026, 11, 8);
  const viejas = [{ t: ahora - 91 * 864e5, almacen: "budgets", ruta: ["a"] }, ...Array.from({ length: 2005 }, (_, i) => ({ t: ahora - i, almacen: "budgets", ruta: [`b${i}`] }))];
  const p = H.podar(viejas, ahora);
  assert.equal(p.length, H.MAX_LINEAS);
  assert.ok(p.every((x) => x.t >= ahora - 90 * 864e5));
});

test("N98 · se dice en claro: partida y mes, campo, euros; «el de siempre» cuando no había valor propio", () => {
  const nombres = { fila: (kind, serie) => (serie === "expense|luz" ? { label: "Luz" } : null), etiqueta: (f) => f.label };
  const dinero = (n) => `${n} €`;
  assert.equal(H.fraseLinea({ almacen: "seriesOverrides", ruta: ["expense|luz|2026-12", "planned"], antes: 85, despues: 110 }, { dinero, nombres }), "Plan › Luz · dic 2026 › previsto: 85 € → 110 €");
  assert.equal(H.fraseLinea({ almacen: "seriesOverrides", ruta: ["expense|luz|2026-12", "planned"], despues: 110 }, { dinero, nombres }), "Plan › Luz · dic 2026 › previsto: el de siempre → 110 €");
  assert.equal(H.fraseLinea({ almacen: "scenarioSettings", ruta: ["operatingReserve"], antes: 0, despues: 1500 }, { dinero }), "Supuestos y ajustes › reserva operativa: 0 € → 1500 €");
  assert.equal(H.fraseLinea({ almacen: "balanceSettings", ruta: ["manualCaixaBalance"], antes: 1, despues: 2 }, { dinero }), "Saldos y cuentas › manual caixa balance: 1 € → 2 €");
  assert.equal(H.deshacible({ almacen: "balanceSettings", ruta: ["x"], antes: 1 }), false, "sin función de guardado propia, no se ofrece");
});

test("N98 · deshacer pone la hoja de antes y quita la que no existía (con sus padres vacíos)", () => {
  const vivo = { "expense|luz|2026-12": { planned: 110 }, otra: { planned: 5 } };
  H.ponerEn(vivo, ["expense|luz|2026-12", "planned"], undefined);
  assert.deepEqual(vivo, { otra: { planned: 5 } });
  H.ponerEn(vivo, ["otra", "planned"], 7);
  assert.equal(H.valorEn(vivo, ["otra", "planned"]), 7);
});

test("N98 · se carga justo tras «Solo mirar», antes de app.js, tras la bandera; deshacer usa el guardado de la app", () => {
  const html = read("index.html");
  assert.ok(html.indexOf('<script defer src="historial.js?v=20261208n98-todo1"></script>') > html.indexOf("solo-mirar.js?v="));
  assert.ok(html.indexOf("historial.js?v=") < html.indexOf('<script defer src="app.js'));
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"historial\.js",$/m);
  assert.match(read("service-worker.js"), /^ {2}"\.\/historial\.js",$/m);
  const js = read("historial.js");
  assert.match(js, /if \(!doc \|\| doc\.__historial \|\| !bandera\(doc\)\) return;/);
  assert.match(js, /if \(!almacen \|\| !tocado\) return;/);
  assert.match(js, /guardar\(\);\n    const quedo = valorEn\(vivoDe\(linea\.almacen\), linea\.ruta\);/);
  assert.doesNotMatch(read("app.js"), /historial-cambios|FinanceHistorial/);
});
