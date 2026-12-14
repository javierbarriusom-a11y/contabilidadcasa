// N146 (14/12/2026; D-N91 3, solo con ?v3=1): «Debería llevarse apartado» en el mapa de pagos grandes. Datos inventados.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const L = require("../canonical-large-payments.js");

const ITEMS = [
  { id: "a", kind: "policy", label: "Seguro", monthKey: "2027-03", amount: 410 },
  { id: "b", kind: "plan", label: "IBI", monthKey: "2027-05", amount: 900 },
  { id: "c", kind: "plan", label: "Pronto", monthKey: "2027-01", amount: 500 },
  { id: "d", kind: "goal", label: "Vacaciones", monthKey: "2027-04", amount: 1000 },
  { id: "e", kind: "periodic", label: "Cuatrimestral", monthKey: "2027-02", amount: 300, everyMonths: 4 },
  { id: "f", kind: "tax", label: "Renta", monthKey: "2027-06", amount: null },
  { id: "g", kind: "plan", label: "Sin importe", monthKey: "2027-07", amount: null },
];

test("importe × meses transcurridos ÷ ciclo; ciclo anual salvo «cada N meses»", () => {
  const r = L.accrued({ items: ITEMS, today: "2026-12-14" });
  const por = (id) => r.items.find((i) => i.id === id);
  assert.equal(por("b").part, 525, "900 × 7/12");
  assert.equal(por("a").part, 307.5, "410 × 9/12");
  assert.equal(por("e").part, 150, "300 × 2/4");
  assert.equal(r.total, 982.5);
  assert.equal(r.monthly, 184.17, "75 + 34,17 + 75");
});

test("no cuenta lo de este mes y el siguiente (ya lo protege la reserva), ni objetivos, ni Hacienda, ni lo que no tiene importe", () => {
  const ids = L.accrued({ items: ITEMS, today: "2026-12-14" }).items.map((i) => i.id);
  assert.ok(!ids.includes("c"), "enero es «el mes siguiente»");
  assert.ok(!ids.includes("d") && !ids.includes("f") && !ids.includes("g"));
  assert.deepEqual(L.accrued({ items: ITEMS, today: "" }), { total: 0, monthly: 0, items: [] });
});

test("un pago lejano acumula poco; el ciclo nunca pasa del importe", () => {
  const lejos = L.accrued({ items: [{ id: "x", kind: "plan", label: "X", monthKey: "2027-11", amount: 1200 }], today: "2026-12-14" });
  assert.equal(lejos.items[0].part, 100, "1200 × 1/12");
  const cerca = L.accrued({ items: [{ id: "y", kind: "plan", label: "Y", monthKey: "2027-02", amount: 1200 }], today: "2026-12-14" });
  assert.ok(cerca.items[0].part <= 1200);
});

test("no toca provisions ni el resto del motor, y la línea solo se pinta con la bandera", () => {
  const motor = fs.readFileSync(path.join(__dirname, "..", "canonical-large-payments.js"), "utf8");
  assert.ok(!/localStorage|document\./.test(motor));
  const vista = fs.readFileSync(path.join(__dirname, "..", "mapa-pagos-ui.js"), "utf8");
  assert.match(vista, /document\.documentElement\.dataset\.v3 !== "1"/);
  assert.match(vista, /no otra reserva/);
});
