// N13 (29/11/2026, D-N62) · Cierre › «2026 en una página» (canonical-anyo-resumen.js). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const R = require("../canonical-anyo-resumen.js");

const it = (id, kind, planned, used, settled = true) => ({ id, label: id, kind, planned, used, settled });
const mes = (monthKey, firmado, items) => ({ monthKey, firmado, items });

test("solo cuentan los meses con real; dice cuántos, desde cuándo y cuántos están firmados", () => {
  const r = R.resumen({
    anyo: 2026,
    meses: [
      mes("2026-07", false, [it("nomina", "income", 3000, 0, false), it("super", "expense", 500, 0, false)]),
      mes("2026-10", true, [it("nomina", "income", 3000, 3000), it("super", "expense", 500, 620), it("luz", "expense", 80, 70)]),
      mes("2026-11", false, [it("nomina", "income", 3000, 3100), it("super", "expense", 500, 540), it("luz", "expense", 80, 95)]),
      mes("2025-12", true, [it("nomina", "income", 1, 1)]),
    ],
  });
  assert.equal(r.mesesConDatos, 2);
  assert.equal(r.desde, "2026-10");
  assert.equal(r.mesesFirmados, 1);
  assert.equal(r.primerFirmado, "2026-10");
  assert.equal(r.entro, 6100);
  assert.equal(r.entroPrevisto, 6000);
  assert.equal(r.salio, 1325);
  assert.equal(r.salioPrevisto, 1160);
  assert.equal(r.ahorro, 4775);
  assert.equal(r.ahorroPrevisto, 4840);
  assert.deepEqual(r.meses.map((m) => [m.monthKey, m.ahorro]), [["2026-10", 2310], ["2026-11", 2465]]);
});

test("lo que más pesó: las partidas de gasto que más se apartaron en el año, con su signo", () => {
  const r = R.resumen({ anyo: 2026, meses: [mes("2026-10", true, [it("super", "expense", 500, 620), it("luz", "expense", 80, 70), it("ocio", "expense", 200, 200)]), mes("2026-11", true, [it("super", "expense", 500, 540), it("luz", "expense", 80, 95)])] });
  assert.deepEqual(r.pesaron.map((p) => [p.id, p.desvio, p.meses]), [["super", 160, 2], ["luz", 5, 2]]);
});

test("la deuda solo con dos fotos; la previsión, el error medio de los meses comparables", () => {
  const base = { anyo: 2026, meses: [mes("2026-10", true, [it("a", "expense", 10, 12)])] };
  assert.equal(R.resumen({ ...base, deuda: { inicio: 20000, fin: 20000, desde: "2026-10", hasta: "2026-10" } }).deuda, null);
  assert.deepEqual(JSON.parse(JSON.stringify(R.resumen({ ...base, deuda: { inicio: 20000, fin: 17500, desde: "2026-10", hasta: "2026-12" } }).deuda)), { inicio: 20000, fin: 17500, quitada: 2500, desde: "2026-10", hasta: "2026-12" });
  const p = R.resumen({ ...base, prevision: [{ monthKey: "2026-10", actual: 8700, predicted: 9200 }, { monthKey: "2026-11", actual: 8000, predicted: 7900 }, { monthKey: "2025-12", actual: 1, predicted: 9999 }] }).prevision;
  assert.deepEqual(JSON.parse(JSON.stringify(p)), { meses: 2, errorMedio: 300 });
});

test("sin meses con real, lo dice; sin año, no calcula", () => {
  assert.equal(R.resumen({ anyo: 2026, meses: [] }).sinDatos, true);
  assert.equal(R.resumen({}).ok, false);
});

test("cableado: bajo la carta del mes, solo en diciembre y enero; en la copia; reutiliza la carta y CAT-11", () => {
  const ui = read("anyo-pagina-ui.js");
  assert.match(read("views/cierre.js"), /globalThis\.renderAnyoPaginaEntrada\?\.\(window\.FinanceCanonicalAnyoResumen, currentMonthKey\);/);
  assert.match(ui, /if \(m === 12\) return y;\n\s+if \(m === 1\) return y - 1;\n\s+return null;/);
  assert.match(ui, /cartaMesItems\(m\)/);
  assert.match(ui, /root\.FinancePlan2027Ui\?\.abrir\?\.\(\)/);
  assert.match(read("app.js"), /"anyo-resumen", \/\/ N13/);
  assert.match(read("canonical-anyo-resumen.js"), /L\.summarize\(m\.items \|\| \[\]\)/, "el resumen de cada mes es el de la carta");
});
