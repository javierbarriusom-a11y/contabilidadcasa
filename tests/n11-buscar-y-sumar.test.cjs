// N11 (29/11/2026, D-N62) · Movimientos › «Buscar y sumar» (views/movimientos-v2.js). Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "views/movimientos-v2.js"), "utf8");

function extract(name) {
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  let depth = 0;
  for (let i = src.indexOf("{", src.indexOf(")", start)); i < src.length; i += 1) {
    if (src[i] === "{") depth += 1;
    else if (src[i] === "}" && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(name);
}

function sandbox(rango = "todo") {
  const context = { movV2Rango: rango, isoLocalDate: () => "2026-11-20", movementIsInternalTransfer: (row) => row.traspaso === true };
  vm.createContext(context);
  ["movV2MesMas", "movV2EnRango", "movV2Suma"].forEach((n) => vm.runInContext(extract(n), context));
  vm.runInContext(`var movV2Rango = ${JSON.stringify(rango)};`, context);
  return context;
}
const item = (date, amount, extra = {}) => ({ row: { date, amount, ...extra } });

test("suma con signo, sin traspasos ni importes a cero; la media al mes cuenta los meses del primero al último", () => {
  const c = sandbox();
  const s = c.movV2Suma([item("2026-09-05", -30), item("2026-11-03", -25), item("2026-11-12", -500, { traspaso: true }), item("2026-10-02", 0)], "2026-11-20");
  assert.equal(s.total, -55);
  assert.equal(s.n, 2);
  assert.equal(s.traspasos, 2, "lo que no suma: el traspaso y el de 0 €");
  assert.equal(s.meses, 3, "de septiembre a noviembre");
  assert.equal(s.mediaMes, -18.33);
  assert.equal(s.porMes.length, 12);
  assert.equal(s.porMes.at(-1).mes, "2026-11");
  assert.equal(s.porMes.at(-1).total, -25);
});

test("ingresos y gastos se compensan en el total (un reembolso resta del gasto)", () => {
  const s = sandbox().movV2Suma([item("2026-11-01", -80), item("2026-11-05", 30)], "2026-11-20");
  assert.equal(s.total, -50);
});

test("el filtro de fechas rápido: este mes, este año, 12 meses y todo", () => {
  assert.equal(sandbox("mes").movV2EnRango("2026-11-03", "2026-11-20"), true);
  assert.equal(sandbox("mes").movV2EnRango("2026-10-31", "2026-11-20"), false);
  assert.equal(sandbox("anyo").movV2EnRango("2026-01-02", "2026-11-20"), true);
  assert.equal(sandbox("anyo").movV2EnRango("2025-12-31", "2026-11-20"), false);
  assert.equal(sandbox("12m").movV2EnRango("2025-12-01", "2026-11-20"), true);
  assert.equal(sandbox("12m").movV2EnRango("2025-11-30", "2026-11-20"), false);
  assert.equal(sandbox("todo").movV2EnRango("2010-01-01", "2026-11-20"), true);
});

test("cableado: la franja solo con búsqueda, encima de la lista, también al teclear; el rango solo filtra con búsqueda", () => {
  assert.match(src, /function movV2SumaHtml\(filtered\) \{\n\s+if \(!normalizedText\(movV2Search\)\) return "";/);
  assert.match(src, /if \(list\) list\.innerHTML = movV2ListaConSuma\(movV2AllRows\(\)\);/);
  assert.match(src, /<div id="movimientosV2Filas">\$\{movV2ListaConSuma\(all\)\}<\/div>/);
  assert.match(src, /if \(!search\) return true;\n\s+if \(!movV2EnRango\(item\.row\.date\)\) return false;/);
});
