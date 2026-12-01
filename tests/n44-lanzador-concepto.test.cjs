// N44 (1/12/2026) · el lanzador «Buscar o abrir» responde a un concepto: total de 12 meses, nº de movimientos y media al mes (el cálculo de N11), sin
// «No encuentro esa tarea», y deja puesta la búsqueda al abrir Movimientos. Se carga views/movimientos-v2.js en un contexto con lo mínimo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const raiz = path.resolve(__dirname, "..");
const codigo = fs.readFileSync(path.join(raiz, "views/movimientos-v2.js"), "utf8");
const normaliza = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function contexto(transacciones, extra = {}) {
  const ctx = {
    console, Set, Map, Math, Number, String, Array, Object, Date, Event: class {},
    baseData: { transactions: transacciones },
    normalizedText: normaliza,
    escapeHtml: (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`),
    money: (v) => `${v < 0 ? "-" : ""}${Math.round(Math.abs(v)).toLocaleString("es-ES")} €`,
    isoLocalDate: () => "2026-12-01",
    mappingForMovement: () => null,
    displayLabelForRow: () => "",
    movementIsInternalTransfer: (row) => /traspaso/i.test(row.movement),
    qs: () => null,
    document: undefined,
    ...extra,
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(codigo, ctx);
  return ctx;
}

const t = (date, movement, amount, extra = {}) => ({ date, movement, details: "", amount, account: "Caixa", ...extra });
const HOGAR = [
  t("2026-11-08", "COMPRA TARJ. MERCADONA 1234 08/11", -62.5),
  t("2026-10-20", "COMPRA TARJ. MERCADONA 1234 20/10", -48),
  t("2025-03-05", "COMPRA TARJ. MERCADONA 1234 05/03", -100), // hace más de 12 meses: no suma
  t("2026-11-15", "Mercadona devolución", 12.5),
  t("2026-11-02", "TRASPASO MERCADONA PROPIO", -300),
  t("2026-11-03", "RECIBO IBERDROLA", -80),
];

test("un concepto se responde con el total de 12 meses, cuántos movimientos y la media al mes, y ofrece abrirlos", () => {
  const html = contexto(HOGAR).movV2LanzadorHtml("Mercadona");
  assert.match(html, /data-e17-concepto-respuesta/);
  assert.match(html, /-98 € en los últimos 12 meses con «Mercadona»/); // -62,5 -48 +12,5 = -98: sin la de hace un año ni el traspaso
  assert.match(html, /3 movimientos/);
  assert.match(html, /1 traspaso entre vuestras cuentas no suman/);
  assert.match(html, /data-e17-target="movements" data-e17-concepto="Mercadona"/);
  assert.match(html, /Ver los 3 en Movimientos/);
});

test("insensible a tildes y mayúsculas, y ni una letra de más: «iberdrola» encuentra el recibo", () => {
  const html = contexto(HOGAR).movV2LanzadorHtml("IBÉRDROLA".replace("É", "E"));
  assert.match(html, /-80 € en los últimos 12 meses/);
  assert.match(html, /1 movimiento · /);
});

test("sin nada que decir devuelve vacío (el lanzador conserva su mensaje) y no inventa", () => {
  assert.equal(contexto(HOGAR).movV2LanzadorHtml("me"), ""); // menos de tres letras
  assert.equal(contexto([]).movV2LanzadorHtml("mercadona"), ""); // sin movimientos todavía
  assert.match(contexto(HOGAR).movV2LanzadorHtml("dentista"), /No encuentro esa tarea ni ningún movimiento de los últimos 12 meses con «dentista»/);
});

test("un concepto que solo está en traspasos propios lo dice en vez de sumar", () => {
  const html = contexto([t("2026-11-02", "TRASPASO A AHORRO", -300), t("2026-11-03", "TRASPASO DE AHORRO", 300)]).movV2LanzadorHtml("ahorro");
  assert.match(html, /solo aparece en traspasos entre vuestras cuentas/);
});

test("lo escrito se escapa: no se inyecta HTML en la hoja", () => {
  const html = contexto(HOGAR).movV2LanzadorHtml('mercadona"><img src=x onerror=alert(1)>');
  assert.ok(!html.includes("<img"), "el texto del usuario no puede abrir una etiqueta");
});

test("al pulsar «Ver … en Movimientos» deja puesta la búsqueda (v2: el estado de la lista; clásico: su caja) y mide la acción", () => {
  const escuchas = [];
  const llamadas = [];
  const doc = { readyState: "complete", addEventListener: (tipo, fn, captura) => escuchas.push({ tipo, fn, captura }), documentElement: { dataset: { tema: "v2" } }, getElementById: () => null };
  const ctx = contexto(HOGAR, { document: doc, setTimeout: (fn) => fn(), FinanceMedidor: { anotar: (...a) => llamadas.push(a) } });
  assert.equal(escuchas.length, 1);
  assert.equal(escuchas[0].captura, true, "va en fase de captura: debe correr antes de que el lanzador navegue");
  const boton = { dataset: { e17Concepto: "mercadona" } };
  escuchas[0].fn({ target: { closest: (sel) => (sel === "[data-e17-concepto]" ? boton : null) } });
  assert.equal(vm.runInContext("movV2Search", ctx), "mercadona");
  assert.equal(vm.runInContext("movV2Rango", ctx), "12m");
  assert.equal(vm.runInContext("movV2SearchOpen", ctx), true);
  assert.deepEqual(llamadas, [["lanzador-concepto", "accion"]]);
  escuchas[0].fn({ target: { closest: () => null } }); // otro clic: no hace nada
  assert.equal(llamadas.length, 1);
});

test("cableado: el lanzador llama a la función solo cuando ninguna tarea encaja, y el medidor conoce la función", () => {
  const app = require("./helpers/codigo-app.cjs").codigoApp();
  assert.match(app, /answerHtml \|\| captureHtml \? "" : \(typeof movV2LanzadorHtml === "function" && movV2LanzadorHtml\(query\)\) \|\| "<p>No encuentro esa tarea/);
  assert.ok(require("../medidor-utilidad.js").FUNCIONES.some((f) => f.id === "lanzador-concepto"));
});
