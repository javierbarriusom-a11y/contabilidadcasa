// N9 (28/11/2026, D-N62) · «El año pasado, este mes»: los cargos del mismo mes del año anterior que no son de cada mes y que la partida
// no tiene previstos (canonical-anyo-pasado.js). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const A = require("../canonical-anyo-pasado.js");

const mov = (fecha, importe, clave, extra = {}) => ({ fecha, importe, clave, concepto: clave.toUpperCase(), ...extra });
const base = [
  mov("2025-12-03", -412, "impuesto", { partidaKey: "imp", partidaNombre: "Impuestos" }),
  mov("2025-12-15", -650, "regalos", { partidaKey: "ocio", partidaNombre: "Ocio" }),
  mov("2025-12-20", -90, "revista"),
  mov("2025-12-01", -60, "luz", { partidaKey: "luz" }),
  mov("2026-11-01", -62, "luz", { partidaKey: "luz" }),
  mov("2025-12-10", -20, "cafe"),
  mov("2025-12-05", 1500, "nomina"),
];

test("el mes del año anterior, y los meses de antes del que se planifica, se calculan bien (también al cruzar el año)", () => {
  assert.equal(A.mesMas("2026-12", -12), "2025-12");
  assert.equal(A.mesMas("2026-01", -1), "2025-12");
  assert.equal(A.mesMas("2026-03", -3), "2025-12");
});

test("lista lo de diciembre pasado que no es de cada mes ni está previsto, del más grande al más pequeño", () => {
  const r = A.cargos({ mes: "2026-12", movimientos: base, previstos: { imp: 0, ocio: 200, luz: 60 } });
  assert.equal(r.ok, true);
  assert.equal(r.mesOrigen, "2025-12");
  assert.deepEqual(r.filas.map((f) => f.clave), ["regalos", "impuesto", "revista"], "la luz se repite cada mes; el café no llega al mínimo; la nómina es ingreso");
  const [regalos, impuesto, revista] = r.filas;
  assert.equal(regalos.estado, "no-llega");
  assert.equal(regalos.falta, 450);
  assert.equal(impuesto.estado, "sin-previsto");
  assert.equal(revista.estado, "sin-partida");
  assert.equal(r.total, 1152);
});

test("con el previsto que ya llega, no sale; lo marcado «Fue una vez» tampoco; lo excluido (traspasos, cuotas) tampoco", () => {
  const r = A.cargos({ mes: "2026-12", movimientos: [...base, mov("2025-12-28", -300, "traspaso", { excluir: true })], previstos: { imp: 412, ocio: 200 }, descartados: ["revista"] });
  assert.deepEqual(r.filas.map((f) => f.clave), ["regalos"]);
});

test("varios cargos del mismo concepto se suman; sin movimientos en el mes del año pasado no hay historia (no es «nada»)", () => {
  const r = A.cargos({ mes: "2026-12", movimientos: [mov("2025-12-02", -40, "parking"), mov("2025-12-22", -45, "parking")], previstos: {} });
  assert.equal(r.filas[0].importe, 85);
  assert.equal(r.filas[0].cargos, 2);
  assert.equal(r.filas[0].fecha, "2025-12-22");
  const vacio = A.cargos({ mes: "2026-12", movimientos: [mov("2026-11-02", -40, "parking")] });
  assert.equal(vacio.sinHistoria, true);
  assert.deepEqual(vacio.filas, []);
  assert.equal(A.cargos({ mes: "diciembre" }).ok, false);
});

test("como mucho 8 filas y se dice cuántas más hay", () => {
  const muchos = Array.from({ length: 11 }, (_, i) => mov("2025-12-05", -(100 + i), `c${i}`));
  const r = A.cargos({ mes: "2026-12", movimientos: muchos });
  assert.equal(r.filas.length, 8);
  assert.equal(r.ocultas, 3);
  assert.equal(r.filas[0].importe, 110);
});

test("cableado: Plan › Mes en los dos temas, lo que escribe en app.js y lo descartado en la copia", () => {
  const plan = read("views/plan-v2.js");
  const app = read("app.js");
  const html = read("index.html");
  assert.match(plan, /\$\{planV2RitmoHtml\(ctx\)\}\$\{planV2AnyoHtml\(ctx\)\}/);
  assert.match(app, /const anyoPasado = typeof planV2AnyoHtml === "function" \? planV2AnyoHtml\(/, "también en la tabla de siempre");
  assert.match(app, /function handlePlanAnyoPoner\(button\) \{[\s\S]*?cuadroMandosStageCell\(rowKey, month\.key, despues\);/, "un cambio sin guardar, con el pie de impacto");
  assert.match(app, /"plan-anyo-pasado-descartados", \/\/ N9/);
  assert.ok(html.indexOf('src="canonical-anyo-pasado.js?v=') > 0 && html.indexOf('src="canonical-anyo-pasado.js?v=') < html.indexOf('src="views/plan-v2.js?v='));
  assert.ok(read("service-worker.js").includes('"./canonical-anyo-pasado.js"'));
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"canonical-anyo-pasado\.js",$/m);
});
