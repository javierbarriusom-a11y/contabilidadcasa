// N36 (1/12/2026) · «Probar la copia»: al elegir un fichero de copia, la app dice cuántos movimientos lleva, hasta qué día llega y qué diferencia hay con lo
// de ahora, antes de restaurar nada. Pura (buildBackupComparison) + el texto (copiaPruebaMarkup) + que no toca ningún dato.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { buildBackupComparison } = require("../snapshot-restore.js");

const raiz = path.resolve(__dirname, "..");
const tx = (date) => ({ date, amount: -10, movement: "X" });
const libro = (fechas) => ({ workbookData: { transactions: fechas.map(tx) } });

test("una copia con menos movimientos que ahora: cuenta y fecha de cada lado, y cuántos de ahora se perderían", () => {
  const c = buildBackupComparison(libro(["2026-09-01", "2026-10-02", "2026-11-03", "2026-11-20", "2026-11-28"]), libro(["2026-09-01", "2026-10-02", "2026-11-03"]));
  assert.deepEqual(c.copia, { n: 3, meses: 3, ultimo: "2026-11-03" });
  assert.deepEqual(c.ahora, { n: 5, meses: 3, ultimo: "2026-11-28" });
  assert.equal(c.delta, -2);
  assert.equal(c.posteriores, 2);
});

test("una copia con más movimientos, o con los mismos, no pierde nada", () => {
  const mas = buildBackupComparison(libro(["2026-10-02"]), libro(["2026-10-02", "2026-11-03"]));
  assert.equal(mas.posteriores, 0);
  assert.equal(mas.delta, 1);
  const igual = buildBackupComparison(libro(["2026-10-02"]), libro(["2026-10-02"]));
  assert.equal(igual.delta, 0);
  assert.equal(igual.posteriores, 0);
});

test("una copia sin libro propio lo dice (usaría el empaquetado) y un estado sin libro no rompe la comparación", () => {
  assert.deepEqual(buildBackupComparison(libro(["2026-10-02"]), { workbookData: null }), { sinMovimientos: true });
  const c = buildBackupComparison({ workbookData: null }, libro(["2026-10-02"]));
  assert.equal(c.ahora, null);
  assert.equal(c.delta, null);
  assert.equal(c.posteriores, 0);
  assert.deepEqual(buildBackupComparison(), { sinMovimientos: true });
});

test("fechas raras no cuentan como último movimiento", () => {
  const c = buildBackupComparison(libro([]), { workbookData: { transactions: [{ date: "basura" }, { date: "2026-10-02" }, {}] } });
  assert.equal(c.copia.n, 3);
  assert.equal(c.copia.ultimo, "2026-10-02");
});

function markup(envelope, actual) {
  const ctx = { console, FinanceSnapshotRestore: require("../snapshot-restore.js"), baseData: actual, FinanceMedidor: { anotar() {} }, document: undefined, Date, Math, Number, String, escapeHtml: (v) => v };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(raiz, "views/copia-aviso.js"), "utf8"), ctx);
  return vm.runInContext("copiaPruebaMarkup", ctx)(envelope);
}

test("el texto: movimientos, meses y último día de la copia, y el aviso de lo que se perdería, sin cambiar nada", () => {
  const html = markup({ payload: libro(["2026-09-01", "2026-11-03"]) }, libro(["2026-09-01", "2026-11-03", "2026-11-20", "2026-11-28"]).workbookData);
  assert.match(html, /<b>2 movimientos<\/b> en 2 meses; el último es del <b>03\/11\/2026<\/b>/);
  assert.match(html, /Ahora tenéis 4 movimientos; el último es del 28\/11\/2026/);
  assert.match(html, /<b>Ojo:<\/b> restaurarla quitaría 2 movimientos posteriores al último de la copia/);
  assert.match(html, /Nada ha cambiado: solo se restaura si pulsáis «Confirmar restauración»/);
  const sin = markup({ payload: { workbookData: null } }, libro([]).workbookData);
  assert.match(sin, /no lleva movimientos propios/);
});

test("cableado: la selección de un fichero llama a la prueba y NO escribe nada antes de «Confirmar restauración»", () => {
  const app = require("./helpers/codigo-app.cjs").codigoApp();
  const ini = app.indexOf("async function handleStateBackupSelection");
  const cuerpo = app.slice(ini, app.indexOf("function cancelStateRestore"));
  assert.match(cuerpo, /copiaPruebaMarkup\(envelope\)/);
  assert.ok(!/applyPersistedPayload|saveLocalSnapshot|localStorage|storageSet|queueRemoteSave/.test(cuerpo), "elegir el fichero no puede escribir datos");
  assert.ok(require("../medidor-utilidad.js").FUNCIONES.some((f) => f.id === "copia-prueba"));
});
