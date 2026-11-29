// N10 (29/11/2026, D-N62) · Deuda › Préstamo › «Lo que el banco os va a mirar» (canonical-solvencia.js). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const S = require("../canonical-solvencia.js");

const nom = (holder, period, net, kind = "ordinaria") => ({ holder, period, net, kind });

test("los ingresos que cuentan: la media de las nóminas ordinarias de los 3 meses anteriores, sumando titulares; las extras, fuera", () => {
  const nominas = [nom("A", "2026-10", 2000), nom("B", "2026-10", 1500), nom("A", "2026-09", 2000), nom("B", "2026-09", 1500), nom("A", "2026-09", 2000, "extra"), nom("A", "2026-11", 9999)];
  const r = S.ingresos({ nominas, hoy: "2026-11-29", manual: 4000 });
  assert.equal(r.fuente, "nominas");
  assert.equal(r.importe, 3500, "la de noviembre (en curso) y la paga extra no cuentan");
  assert.deepEqual(r.meses, ["2026-09", "2026-10"]);
  assert.equal(r.titulares, 2);
});

test("sin nóminas, lo escrito a mano (y se dice); sin nada, no hay ratio", () => {
  assert.equal(S.ingresos({ nominas: [], hoy: "2026-11-29", manual: 3200 }).fuente, "manual");
  const nada = S.solvencia({ hoy: "2026-11-29", cuotaHoy: 900, ofertas: [{ label: "A", cuota: 700 }] });
  assert.equal(nada.ingresos.fuente, "ninguna");
  assert.ok(nada.filas.every((f) => f.pct === null && f.dentro === null));
});

test("el ratio hoy y con cada oferta frente al 35 %: cancelar deudas puede bajarlo aunque se pida más", () => {
  const r = S.solvencia({ hoy: "2026-11-29", ingresosManual: 3000, cuotaHoy: 1200, ofertas: [{ label: "A", cuota: 960 }, { label: "B", cuota: 1050 }] });
  assert.deepEqual(r.filas.map((f) => [f.label, f.pct, f.dentro]), [["Hoy", 40, false], ["Con A", 32, true], ["Con B", 35, true]]);
  assert.equal(r.referencia, 35);
});

test("la CIRBE: sin informe, limpia, con diferencias o con impagos, cada una dicha a su manera", () => {
  const base = { hoy: "2026-11-29", ingresosManual: 3000, cuotaHoy: 500 };
  assert.equal(S.solvencia({ ...base, cirbe: { status: "no-report" } }).cirbe.estado, "sin-informe");
  assert.equal(S.solvencia({ ...base, cirbe: { status: "reconciled", summary: { operations: 3, overdueOperations: 0, allClean: true, missingInApp: 0 } } }).cirbe.estado, "limpia");
  const impagos = S.solvencia({ ...base, cirbe: { status: "reconciled", summary: { operations: 3, overdueOperations: 1, allClean: false, missingInApp: 0 } } }).cirbe;
  assert.equal(impagos.estado, "impagos");
  assert.match(impagos.texto, /el banco lo verá/);
  assert.equal(S.solvencia({ ...base, cirbe: { status: "reconciled", summary: { operations: 3, overdueOperations: 0, allClean: false, missingInApp: 1 } } }).cirbe.estado, "difiere");
});

test("cableado: plegado en Préstamo, el motor lo pasa views/deuda.js y lo impreso solo lleva las tres cifras (sin conceptos ni cuentas)", () => {
  const ui = read("prestamo-deuda-ui.js");
  assert.match(read("views/deuda.js"), /globalThis\.FinanceCanonicalLoanOffersCompare, globalThis\.FinanceCanonicalSolvencia\);/);
  assert.match(ui, /<details class="e19-card pre-comparar" id="prestamoSolvencia" data-prestamo-solvencia>/);
  assert.match(ui, /El \$\{s\.referencia\} % es una referencia habitual, no una norma: cada banco tiene la suya\./);
  const imprimible = ui.slice(ui.indexOf("function prestamoSolvenciaImprimibleHtml"), ui.indexOf("function prestamoImprimir"));
  assert.doesNotMatch(imprimible, /movement|concept|account|holder|entity/i, "ni movimientos, ni cuentas, ni titulares, ni entidades");
});
