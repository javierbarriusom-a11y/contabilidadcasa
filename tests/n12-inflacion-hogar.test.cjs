// N12 (29/11/2026, D-N62) · «Vuestra inflación» (canonical-inflacion-hogar.js). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const I = require("../canonical-inflacion-hogar.js");

const meses = (pares) => Object.fromEntries(pares.map(([k, real, cargos]) => [k, { real, cargos }]));

test("sin meses emparejados con el año anterior no compara, y lo dice", () => {
  const r = I.calcular({ partidas: [{ id: "s", label: "Super", meses: meses([["2026-09", 400, 10], ["2026-10", 420, 10]]) }] });
  assert.equal(r.comparables, 0);
  assert.match(r.motivo, /al menos 3 meses/);
});

test("empareja cada mes con el del año anterior; la inflación del hogar es lo de las partidas comparables juntas", () => {
  const super_ = { id: "s", label: "Supermercado", meses: meses([["2025-08", 400, 10], ["2025-09", 400, 10], ["2025-10", 400, 10], ["2026-08", 440, 10], ["2026-09", 440, 10], ["2026-10", 440, 10], ["2026-11", 999, 1]]) };
  const luz = { id: "l", label: "Luz", meses: meses([["2025-08", 100, 1], ["2025-09", 100, 1], ["2025-10", 100, 1], ["2026-08", 100, 1], ["2026-09", 100, 1], ["2026-10", 100, 1]]) };
  const r = I.calcular({ partidas: [super_, luz], hasta: "2026-10", ipc: { value: 2.9, date: "2026-11-15" } });
  assert.equal(r.comparables, 2);
  assert.equal(r.meses, 3);
  assert.equal(r.totalPrevio, 1500);
  assert.equal(r.totalActual, 1620, "noviembre (después de «hasta») no entra");
  assert.equal(r.hogar, 8);
  assert.equal(r.frenteIpc, 5.1);
  assert.equal(r.suben.length, 1, "la luz no sube");
  assert.equal(r.suben[0].label, "Supermercado");
  assert.equal(r.suben[0].variacion, 10);
});

test("frecuencia frente a importe medio: más compras no es inflación", () => {
  const mas = { id: "r", label: "Restaurantes", meses: meses([["2025-08", 100, 4], ["2025-09", 100, 4], ["2025-10", 100, 4], ["2026-08", 150, 6], ["2026-09", 150, 6], ["2026-10", 150, 6]]) };
  const caro = { id: "g", label: "Gimnasio", meses: meses([["2025-08", 40, 1], ["2025-09", 40, 1], ["2025-10", 40, 1], ["2026-08", 50, 1], ["2026-09", 50, 1], ["2026-10", 50, 1]]) };
  const r = I.calcular({ partidas: [mas, caro] });
  const porId = Object.fromEntries(r.suben.map((f) => [f.id, f]));
  assert.equal(porId.r.frecuencia, 50);
  assert.equal(porId.r.importeMedio, 0);
  assert.match(porId.r.porque, /más cargos/);
  assert.equal(porId.g.importeMedio, 25);
  assert.match(porId.g.porque, /se parece a un precio/);
  assert.equal(r.ipc, null, "sin IPC apuntado, no se compara con él");
  assert.equal(r.frenteIpc, null);
});

test("menos de 3 meses emparejados o menos de 20 € el año anterior: no cuenta, y se dice cuántas faltan", () => {
  const poca = { id: "p", label: "Poca", meses: meses([["2025-09", 5, 1], ["2025-10", 5, 1], ["2025-11", 5, 1], ["2026-09", 9, 1], ["2026-10", 9, 1], ["2026-11", 9, 1]]) };
  const corta = { id: "c", label: "Corta", meses: meses([["2025-10", 100, 1], ["2026-10", 120, 1]]) };
  const r = I.calcular({ partidas: [poca, corta] });
  assert.equal(r.comparables, 0);
  assert.equal(r.sinComparar, 2);
});

test("cableado: Análisis le pasa el motor a inflacionHogarDatos (anyo-pagina-ui.js); sale de los movimientos y en «2026 en una página»", () => {
  assert.match(read("views/analisis.js"), /globalThis\.inflacionHogarDatos\?\.\(globalThis\.FinanceCanonicalInflacionHogar\)/);
  const ui = read("anyo-pagina-ui.js");
  assert.match(ui, /function inflacionHogarDatos\(engineArg, hoy = isoLocalDate\(new Date\(\)\)\)/);
  assert.match(ui, /mapping\.row\.sectionName === "Financiaciones"/, "las cuotas de deuda no son «la vida»");
  assert.match(ui, /\$\{pesaron\}\$\{inflacionLinea\(\)\}/);
  assert.ok(read("index.html").includes('<div id="analisisInflacion"></div>'));
});
