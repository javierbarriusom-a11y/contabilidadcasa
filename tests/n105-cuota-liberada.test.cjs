// N105 · La cuota que se libera (8/12/2026; solo con ?v3=1, D-N87): con el camino sin extra, qué cuota acaba en 12 meses y, desde un mes
// antes, el aviso en Hoy. Nada escribe en el plan. Contratos INVENTADOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const C = require("../cuota-liberada.js");
const motor = require("../canonical-debt-payoff-path.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("N105 · con el motor del camino: la cuota, su último mes y desde cuándo queda libre; fuera de 12 meses, nada", () => {
  const contratos = [
    { id: "coche", entity: "Banco X", type: "Préstamo", currentPrincipal: 470, currentPayment: 240, scheduledPayment: 240, remainingInstallments: 2, apr: 5, paymentStatus: "active" },
    { id: "casa", entity: "Banco Y", type: "Préstamo", currentPrincipal: 60000, currentPayment: 500, scheduledPayment: 500, remainingInstallments: 150, apr: 3, paymentStatus: "active" },
  ];
  const lista = C.liberadas(motor.project(contratos, { startMonthKey: "2026-12", extraMonthly: 0 }), "2026-12");
  assert.equal(lista.length, 1);
  assert.deepEqual({ ...lista[0], label: undefined }, { id: "coche", label: undefined, cuota: 240, ultimaClave: "2027-01", desdeClave: "2027-02", mesesFaltan: 1 });
  assert.equal(C.paraHoy(lista).length, 1, "el mes que viene: sale en Hoy");
  assert.equal(C.paraHoy(lista, { "coche|2027-01": true }).length, 0, "«Dejarla libre»: no vuelve a salir");
  assert.equal(C.paraHoy(C.liberadas({ included: [{ id: "a", payment: 100, payoffMonthKey: "2027-06" }] }, "2026-12")).length, 0, "a 6 meses: solo en Deuda › Ruta");
  assert.equal(C.mesTexto("2027-02", "2026-12"), "febrero de 2027");
  assert.equal(C.mesTexto("2026-12", "2026-12"), "diciembre");
});

test("N105 · la tarjeta escapa, ofrece las tres salidas y ninguna escribe en el plan", () => {
  const html = C.tarjetaHtml({ id: "a", label: "<i>Coche</i>", cuota: 240, ultimaClave: "2027-01", desdeClave: "2027-02", mesesFaltan: 1 }, "2026-12");
  assert.match(html, /El mes que viene se paga la última cuota de <strong>&lt;i&gt;Coche&lt;\/i&gt;<\/strong>/);
  for (const a of ["deuda", "ahorro", "libre"]) assert.match(html, new RegExp(`data-cuota-liberada="${a}"`));
  const js = read("cuota-liberada.js");
  assert.doesNotMatch(js, /saveSeriesOverrides|seriesOverrides|customPlanningRows|saveScenarioSettings/);
  assert.match(js, /if \(!doc \|\| doc\.__cuotaLiberada \|\| !bandera\(doc\)\) return;/);
  assert.ok(read("index.html").indexOf('<script defer src="cuota-liberada.js?v=20261208n105"></script>') > read("index.html").indexOf("camino-deuda-ui.js?v="));
  assert.match(read("service-worker.js"), /^ {2}"\.\/cuota-liberada\.js",$/m);
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"cuota-liberada\.js",$/m);
});
