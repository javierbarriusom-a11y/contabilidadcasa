// N171 · «Revisar mis datos» (16/12/2026; solo con ?v3=1, D-N87): lo que no cuadra, por gravedad, solo lectura. Datos INVENTADOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const R = require("../revisar-datos.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const mov = (date, amount, label = "Compra") => ({ date, amount, label });

test("N171 · con datos que cuadran: ningún hallazgo y el mensaje «Todo cuadra»", () => {
  const r = R.comprobar({ movimientos: [mov("2026-12-10", -20), mov("2026-12-14", 1500, "Nómina")], hoy: "2026-12-16", cuotasPlan: { items: [{ status: "en-plan", label: "Coche" }], orphanRows: [] } });
  assert.deepEqual(r.hallazgos, []);
  assert.equal(r.conAlgo, 0);
  assert.match(R.resultadoHtml(r, "2026-12-16"), /Todo cuadra:<\/strong> 0 de 6 comprobaciones/);
});

test("N171 · fecha no válida, fecha futura e importe no numérico, cada uno con su recuento y ejemplos", () => {
  const r = R.comprobar({ movimientos: [mov("2026-13-40", -5), mov("hoy", -5), mov("2026-12-20", -30, "Mañana"), mov("2026-12-10", "abc"), mov("2026-12-10", null), mov("2026-12-10", 0)], hoy: "2026-12-16" });
  const por = Object.fromEntries(r.hallazgos.map((h) => [h.id, h]));
  assert.equal(por["fecha-no-valida"].n, 2);
  assert.equal(por["fecha-futura"].n, 1);
  assert.match(por["fecha-futura"].ejemplos[0], /2026-12-20 · Mañana/);
  assert.equal(por["sin-importe"].n, 2, "0 € es un importe válido");
  assert.ok(r.hallazgos.every((h) => h.gravedad === "cambia-cifras"));
});

test("N171 · extracto atrasado: más de 45 días desde el último movimiento; justo 45, no", () => {
  const hoy = "2026-12-16";
  assert.equal(R.comprobar({ movimientos: [mov("2026-11-01", -1)], hoy }).hallazgos.length, 0, "45 días");
  const r = R.comprobar({ movimientos: [mov("2026-10-31", -1)], hoy });
  assert.equal(r.hallazgos[0].id, "extracto-atrasado");
  assert.equal(r.hallazgos[0].gravedad, "aviso");
  assert.match(r.hallazgos[0].detalle, /hace 46 días/);
  assert.equal(R.comprobar({ movimientos: [], hoy }).hallazgos.length, 0, "sin movimientos no se inventa un atraso");
});

test("N171 · cuotas del plan (modelo de Deuda) y partidas sin contrato; orden por gravedad", () => {
  const cuotasPlan = { items: [{ status: "fuera-del-plan", label: "Hipoteca" }, { status: "en-plan", label: "Coche" }, { status: "importe-distinto", label: "Préstamo" }, { status: "sin-cuota", label: "Tarjeta" }], orphanRows: [{ label: "Moto" }] };
  const r = R.comprobar({ movimientos: [mov("2026-10-01", -1)], hoy: "2026-12-16", cuotasPlan });
  assert.deepEqual(r.hallazgos.map((h) => h.id), ["cuotas-fuera-del-plan", "partidas-sin-contrato", "extracto-atrasado"]);
  assert.equal(r.hallazgos[0].n, 2);
  assert.deepEqual(r.hallazgos[0].ejemplos, ["Hipoteca", "Préstamo"]);
  assert.equal(r.hallazgos[0].ir, "deuda-contratos");
});

test("N171 · robusto ante entradas raras y no muta lo que lee", () => {
  assert.doesNotThrow(() => R.comprobar());
  assert.doesNotThrow(() => R.comprobar({ movimientos: [null, undefined, {}], hoy: "xx", cuotasPlan: { items: null } }));
  const filas = [mov("2026-12-20", -1)];
  const copia = JSON.stringify(filas);
  R.comprobar({ movimientos: filas, hoy: "2026-12-16" });
  assert.equal(JSON.stringify(filas), copia);
});

test("N171 · el resultado escapa el HTML y cada aviso lleva a su pantalla", () => {
  const r = R.comprobar({ movimientos: [mov("2026-12-20", -1, "<img src=x onerror=alert(1)>")], hoy: "2026-12-16" });
  const html = R.resultadoHtml(r, "2026-12-16");
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img src=x/);
  assert.match(html, /data-revisar-datos-ir="movements"/);
  assert.match(html, /1 de 6 comprobaciones con algo que mirar/);
});

test("N171 · cableado: se carga antes de app.js, está en la copia pública y en la caché; solo lee y no toca app.js", () => {
  const html = read("index.html");
  assert.ok(html.indexOf("revisar-datos.js?v=") > html.indexOf("historial.js?v="));
  assert.ok(html.indexOf("revisar-datos.js?v=") < html.indexOf('<script defer src="app.js'));
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"revisar-datos\.js",$/m);
  assert.match(read("service-worker.js"), /^ {2}"\.\/revisar-datos\.js",$/m);
  const js = read("revisar-datos.js");
  assert.match(js, /if \(!doc \|\| doc\.__revisarDatos \|\| !bandera\(doc\)\) return;/);
  assert.doesNotMatch(js, /localStorage|setItem|save[A-Z]\w*\(/, "solo lee");
  assert.doesNotMatch(read("app.js"), /FinanceRevisarDatos|revisar-datos/);
});
