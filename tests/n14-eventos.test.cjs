// N14 (29/11/2026, D-N62) · «Eventos» (canonical-eventos.js): cuentan lo que el hogar les pone; no asignan. Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const E = require("../canonical-eventos.js");

const navidad = { id: "n", nombre: "Navidad 2026", presupuesto: 1200, desde: "2026-12-01", hasta: "2027-01-07" };
const movs = [
  { clave: "a", importe: -300 }, // regalo comprado el 25/11: cuenta aunque caiga antes
  { clave: "b", importe: -400 },
  { clave: "c", importe: 60 }, // devolución: resta
  { clave: "d", importe: -500, traspaso: true }, // traspaso: no cuenta
  { clave: "e", importe: -999 }, // sin etiqueta
];
const etiquetas = { a: "n", b: "n", c: "n", d: "n" };

test("cuenta lo etiquetado (también fuera de sus fechas); la devolución resta; el traspaso y lo no etiquetado, no", () => {
  const r = E.resumen(navidad, movs, etiquetas, "2026-12-26");
  assert.equal(r.gastado, 640);
  assert.equal(r.movimientos, 3);
  assert.equal(r.queda, 560);
  assert.equal(r.estado, "activo");
  assert.equal(r.diasRestantes, 12);
  assert.equal(E.frase(r), "Navidad 2026: 640 € de 1200 €, quedan 12 días.");
});

test("estado por fechas; sin presupuesto no hay «de cuánto»; pasado de presupuesto se dice", () => {
  assert.equal(E.resumen(navidad, movs, etiquetas, "2026-11-29").estado, "proximo");
  assert.equal(E.resumen(navidad, movs, etiquetas, "2027-01-08").estado, "terminado");
  assert.equal(E.frase(E.resumen({ ...navidad, presupuesto: 0 }, movs, etiquetas, "2027-01-07")), "Navidad 2026: 640 €, último día.");
  const pasado = E.resumen({ ...navidad, presupuesto: 500 }, movs, etiquetas, "2026-12-26");
  assert.equal(pasado.pasado, true);
  assert.match(E.frase(pasado), /\(140 € por encima\)/);
});

test("crear valida lo escrito; normalizar descarta lo roto y las etiquetas de eventos que no existen", () => {
  assert.equal(E.crear({ id: "x", nombre: "", desde: "2026-12-01", hasta: "2026-12-31" }).ok, false);
  assert.equal(E.crear({ id: "x", nombre: "A", desde: "2026-12-31", hasta: "2026-12-01" }).ok, false);
  assert.equal(E.crear({ id: "x", nombre: "A", presupuesto: "-3", desde: "2026-12-01", hasta: "2026-12-31" }).ok, false);
  assert.equal(E.crear({ id: "x", nombre: "Vacaciones", presupuesto: "", desde: "2027-08-01", hasta: "2027-08-15" }).evento.presupuesto, 0);
  const s = E.normalizar({ eventos: [navidad, { id: "roto", nombre: "", desde: "x", hasta: "y" }], etiquetas: { a: "n", z: "roto" } });
  assert.deepEqual(JSON.parse(JSON.stringify(s)), { eventos: [navidad], etiquetas: { a: "n" } });
});

test("el motor no toca lo que recibe (cuenta, no asigna)", () => {
  const antes = JSON.stringify({ movs, etiquetas, navidad });
  E.resumen(navidad, movs, etiquetas, "2026-12-26");
  assert.equal(JSON.stringify({ movs, etiquetas, navidad }), antes);
});

test("cableado: en la ficha, en Hoy › Mes de los dos temas, en la copia; no se llama «sobre»", () => {
  const ui = read("eventos-ui.js");
  assert.match(read("ficha-movimiento-ui.js"), /\$\{typeof eventoFichaHtml === "function" \? eventoFichaHtml\(row\) : ""\}/);
  assert.match(read("views/hoy-v2.js"), /eventosHoyHtml\(asOf, globalThis\.FinanceCanonicalEventos\)/);
  assert.match(read("app.js"), /eventosEnCurso\(isoLocalDate\(new Date\(\)\), globalThis\.FinanceCanonicalEventos\)/);
  assert.match(read("app.js"), /"eventos-hogar", \/\/ N14/);
  assert.doesNotMatch(ui, /movementMappings|expenseActuals|incomeActuals|cuadroMandosStageCell/, "no escribe partidas ni reales");
  assert.doesNotMatch(ui, /[Ss]obre/);
});
