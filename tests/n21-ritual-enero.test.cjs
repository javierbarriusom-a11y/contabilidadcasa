// N21 (29/11/2026) · El ritual de enero (canonical-anyo-resumen.js `ritualEnero`). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const R = require("../canonical-anyo-resumen.js");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("solo sale del 20 de diciembre al 14 de enero", () => {
  const base = { anyo: 2026, firmado: false, ipcAlDia: false, planPreparado: false };
  assert.equal(R.ritualEnero({ ...base, hoy: "2026-12-19" }).visible, false);
  assert.equal(R.ritualEnero({ ...base, hoy: "2026-12-20" }).visible, true);
  assert.equal(R.ritualEnero({ ...base, hoy: "2027-01-14" }).visible, true);
  assert.equal(R.ritualEnero({ ...base, hoy: "2027-01-15" }).visible, false);
  assert.equal(R.ritualEnero({ ...base, hoy: "2026-11-20" }).visible, false);
  assert.equal(R.ritualEnero({ hoy: "2026-12-25", anyo: null }).visible, false);
});

test("tres pasos, cada uno con su estado, y completo solo si están los tres", () => {
  const r = R.ritualEnero({ hoy: "2027-01-05", anyo: 2026, firmado: true, ipcAlDia: false, planPreparado: true });
  assert.deepEqual(r.pasos.map((p) => [p.id, p.hecho]), [["firmar", true], ["ipc", false], ["plan", true]]);
  assert.equal(r.hechos, 2);
  assert.equal(r.total, 3);
  assert.equal(r.completo, false);
  assert.equal(r.pasos[2].texto, "Preparar el plan de 2027");
  assert.equal(R.ritualEnero({ hoy: "2027-01-05", anyo: 2026, firmado: true, ipcAlDia: true, planPreparado: true }).completo, true);
});

test("la pantalla lee lo que ya existe y no inventa estado", () => {
  const ui = read("anyo-pagina-ui.js");
  assert.match(ui, /isClosedMonthKey\(`\$\{anyo\}-12`\)/, "diciembre firmado, por el cierre de siempre");
  assert.match(ui, /ri\.status\(indicesLoad\(\), "ipc", hoy\)\.state === "fresh"/, "el IPC, por los índices de referencia (WP-13)");
  assert.match(ui, /FinancePlan2027Ui\?\.aplicado\?\.\(\)\?\.año === anyo \+ 1/, "el plan, por lo aplicado de CAT-11");
  assert.match(read("index.html"), /id="ritualEneroCaja"/);
});
