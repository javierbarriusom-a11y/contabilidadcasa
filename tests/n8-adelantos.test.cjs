// N8 (29/11/2026, D-N62; D-N64: también en reales y Cierre) · «Lo que os deben» (canonical-adelantos.js). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const A = require("../canonical-adelantos.js");

const store = (adelantos) => A.normalizar({ adelantos });

test("marcar: todo o una parte, nunca más de lo pagado, y solo un gasto", () => {
  assert.equal(A.marcar({ importe: "", gasto: -120, dia: "2026-11-03" }).adelanto.importe, 120, "vacío = todo");
  assert.equal(A.marcar({ importe: 45.5, gasto: -120, quien: "Marta", dia: "2026-11-03" }).adelanto.quien, "Marta");
  assert.equal(A.marcar({ importe: 130, gasto: -120 }).ok, false);
  assert.equal(A.marcar({ importe: 10, gasto: 0 }).ok, false);
  assert.equal(A.marcar({ importe: -5, gasto: -120 }).ok, false);
});

test("lo que sale del gasto real: lo adelantado mientras se espera y cobrado; nada si se dio por perdido", () => {
  const s = store({ a: { importe: 100, estado: "pendiente" }, b: { importe: 40, estado: "cobrado", cobroId: "x" }, c: { importe: 30, estado: "perdido" } });
  assert.equal(A.descuento(s, "a"), 100);
  assert.equal(A.descuento(s, "b"), 40);
  assert.equal(A.descuento(s, "c"), 0, "«Ya no lo esperamos»: vuelve a ser gasto");
  assert.equal(A.descuento(s, "zz"), 0);
  assert.equal(A.esCobro(s, "x"), true);
  assert.equal(A.esCobro(s, "a"), false);
});

test("emparejar: importe igual o parecido (±5 %), del día del adelanto a 60 días después de su fecha; nunca el mismo cobro dos veces", () => {
  const s = store({ a: { importe: 100, estado: "pendiente", dia: "2026-11-03", fecha: "2026-11-20" }, b: { importe: 40, estado: "cobrado", cobroId: "c1", dia: "2026-11-01" } });
  const ingresos = [
    { id: "c1", fecha: "2026-11-10", importe: 100 }, // ya usado por b
    { id: "c2", fecha: "2026-11-02", importe: 100 }, // antes del adelanto
    { id: "c3", fecha: "2027-01-25", importe: 100 }, // pasa de 60 días tras la fecha
    { id: "c4", fecha: "2026-12-01", importe: 103 }, // dentro y parecido
    { id: "c5", fecha: "2026-12-05", importe: 100 }, // dentro y exacto: gana
  ];
  const p = A.candidatos(s, ingresos);
  assert.equal(p.length, 1);
  assert.equal(p[0].cobro.id, "c5");
  assert.equal(A.candidatos(s, [{ id: "c6", fecha: "2026-11-15", importe: 120 }]).length, 0, "120 frente a 100: no se parece");
});

test("«Os deben»: total, cuántos y los que pasan de 30 días de su fecha (o del adelanto, sin fecha)", () => {
  const s = store({ a: { importe: 100, estado: "pendiente", dia: "2026-10-01", fecha: "2026-10-15" }, b: { importe: 14, estado: "pendiente", dia: "2026-11-20" }, c: { importe: 50, estado: "cobrado", cobroId: "x", dia: "2026-10-01" } });
  const r = A.resumen(s, "2026-11-29");
  assert.equal(r.total, 114);
  assert.equal(r.n, 2);
  assert.equal(r.vencidos, 1);
});

test("cableado: bankActualTotals le pregunta (una lectura por pasada); la devolución emparejada se trata como un traspaso; en la ficha, la bandeja y Hoy", () => {
  const app = read("app.js");
  assert.match(app, /const adelantos = typeof adelantosParaReales === "function" \? adelantosParaReales\(\) : null;/);
  assert.match(app, /if \(adelantos\?\.esDevolucion\(transaction, mapping\)\) return;/);
  assert.match(app, /if \(adelantos\) parts = adelantos\.partes\(transaction, mapping, parts\);/);
  assert.match(app, /if \(isSignedClosedMonthKey\(month\.key\)\) return;[\s\S]{0,400}adelantos\.partes/, "los meses firmados no se tocan: el corte de siempre va antes");
  assert.match(read("datos-ui.js"), /\|\| \(typeof adelantoEsCobro === "function" && adelantoEsCobro\(transaction\)\);/);
  assert.match(read("ficha-movimiento-ui.js"), /adelantoFichaHtml\(row\)/);
  assert.match(read("views/movimientos-v2.js"), /adelantosBandejaHtml\(\)/);
  assert.match(read("views/hoy-v2.js"), /adelantosHoyHtml\(asOf, globalThis\.FinanceCanonicalAdelantos\)/);
  assert.match(app, /"adelantos-hogar", \/\/ N8/);
});
