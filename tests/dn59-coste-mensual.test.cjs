const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// P1 (b) · D-N59 (28/11/2026): el coste mensual con los pagos «cada N meses» repartidos, solo en el análisis (canonical-coste-mensual.js).
const { costeMensual, frase } = require("../canonical-coste-mensual.js");
const root = path.resolve(__dirname, "..");

test("D-N59 · el mes del pago: se quita el pago entero y se suma su parte de un mes", () => {
  const r = costeMensual({ real: 3100, pagos: [{ id: "pelayo", label: "PELAYO MUTUA", importe: -832.26, cadaMeses: 12, enEsteMes: 832.26 }] });
  assert.equal(r.ok, true);
  assert.equal(r.quitado, 832.26);
  assert.equal(r.sumado, 69.36);
  assert.equal(r.mensual, 2337.1);
  assert.match(frase(r), /Coste mensual con los pagos repartidos: 2337\.1 € \(gastado 3100 €; «PELAYO MUTUA», 832\.26 € cada 12 meses, cuenta 69\.36 €\)\./);
});

test("D-N59 · un mes sin el pago: se suma su parte igualmente", () => {
  const r = costeMensual({ real: 2000, pagos: [{ id: "p", label: "IBI", importe: 600, cadaMeses: 6, enEsteMes: 0 }] });
  assert.equal(r.mensual, 2100);
  assert.match(frase(r), /más la parte de un mes de un pago que no han caído este mes/);
});

test("D-N59 · sin real o sin pagos marcados, no dice nada (no inventa periodicidades)", () => {
  assert.deepEqual(costeMensual({ real: null, pagos: [{ importe: 100, cadaMeses: 3 }] }), { ok: false, motivo: "sin-real" });
  assert.deepEqual(costeMensual({ real: 500, pagos: [] }), { ok: false, motivo: "sin-pagos" });
  assert.deepEqual(costeMensual({ real: 500, pagos: [{ importe: 100, cadaMeses: 1 }] }), { ok: false, motivo: "sin-pagos" }, "mensual no es repartible");
  assert.equal(frase({ ok: false }), "");
});

test("D-N59 · en Plan › Mes, bajo lo gastado de un mes empezado; los reales y Cierre no cambian", () => {
  const vista = fs.readFileSync(path.join(root, "views/plan-v2.js"), "utf8");
  assert.match(vista, /\$\{future \? "" : planV2CosteMensualHtml\(monthKey, real\)\}/);
  assert.match(vista, /tipo\.recurring !== true \|\| !\(Number\(tipo\.everyMonths\) >= 2\)/, "solo lo marcado «cada N meses»");
  assert.match(vista, /mappingForMovement\(row\)\?\.kind === "expense"\) g\.enEsteMes/, "solo se descuenta lo que está en el real");
  assert.match(vista, /Los reales y Cierre no cambian/);
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(html.indexOf('src="canonical-coste-mensual.js?v=') < html.indexOf('src="views/plan-v2.js?v='));
});
