// N100 (8/12/2026, solo con ?v3=1): «¿Qué hacemos con él?» en lo extraordinario de un cobro de «Lo que viene»: abre la escalera del
// próximo euro con ese importe escrito. Cifras INVENTADAS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

function vista(dataset) {
  const sandbox = {
    console,
    document: { readyState: "loading", addEventListener() {}, documentElement: { dataset } },
    localStorage: { getItem: () => null, setItem() {} },
    isoLocalDate: (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    money: (n) => `${String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} €`,
    escapeHtml: (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    FinanceCanonicalForecastContract: require("../canonical-forecast-contract.js"),
    state: {},
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("views/prevision-v2.js"), sandbox);
  return sandbox;
}

const cobro = (date, label, amount) => ({ kind: "income", field: "income", label, amount, confidence: "rule", date });
const HITOS = [
  cobro("2026-12-15", "Nómina INVENTADA", 4800),
  cobro("2027-01-15", "Nómina INVENTADA", 3000),
  cobro("2027-02-15", "Nómina INVENTADA", 3000),
  cobro("2027-01-20", "Devolución INVENTADA", 640),
  cobro("2026-12-20", "Otra nómina INVENTADA", 2100),
  cobro("2027-01-20", "Otra nómina INVENTADA", 2000),
  { kind: "outflow", field: "fixedCoreSpend", label: "Pago suelto", amount: 900, confidence: "rule", date: "2027-01-02" },
];

test("N100 · lo extraordinario: el cobro suelto entero y lo de más de uno de siempre (≥ 1,25 veces su mediana); nunca un pago", () => {
  const v = vista({ v3: "1", tema: "v2" });
  const extra = v.previsionV2CobrosExtra(HITOS);
  assert.deepEqual([...extra.entries()].map(([e, n]) => [e.label, e.date, n]), [
    ["Nómina INVENTADA", "2026-12-15", 1800],
    ["Devolución INVENTADA", "2027-01-20", 640],
  ], "2.100 frente a 2.000 no es extra; el pago suelto no cuenta");
});

test("N100 · la línea lo dice con su importe y solo con la bandera", () => {
  const datos = { hitos: { hitos: HITOS, umbral: 150, variable: 0, fin: "2027-03-08" }, today: "2026-12-08" };
  const con = vista({ v3: "1", tema: "v2" }).previsionV2LoQueVieneHtml(datos);
  assert.match(con, /data-prevision-v2-nav="deuda-ruta" data-prevision-v2-euro="1800" aria-label="¿Qué hacemos con los 1\.800 € de más de Nómina INVENTADA\?">¿y los 1\.800 € de más\?<\/button>/);
  assert.match(con, /data-prevision-v2-euro="640" aria-label="¿Qué hacemos con Devolución INVENTADA\?">¿qué hacemos con él\?<\/button>/);
  assert.equal((con.match(/data-prevision-v2-euro=/g) || []).length, 2);
  assert.doesNotMatch(vista({ tema: "v2" }).previsionV2LoQueVieneHtml(datos), /data-prevision-v2-euro/);
});

test("N100 · el clic pide la escalera y escribe el importe sin calcular ni guardar", () => {
  const js = read("views/prevision-v2.js");
  assert.match(js, /if \(nav\.hasAttribute\("data-prevision-v2-euro"\)\) previsionV2PedirEuro\(Number\(nav\.dataset\.previsionV2Euro\)\);/);
  const cuerpo = js.slice(js.indexOf("function previsionV2PedirEuro"), js.indexOf("function previsionV2LoQueVieneHtml"));
  assert.match(cuerpo, /globalThis\.pedirDeudaProxEuro\?\.\(\);/);
  assert.match(cuerpo, /document\.querySelector\("dialog\[open\] #proxEuroImporte"\)/);
  assert.doesNotMatch(cuerpo, /requestSubmit|submit\(|setItem|proxEuroSave/, "solo escribe el campo: «Calcular» lo pulsa el hogar");
});
