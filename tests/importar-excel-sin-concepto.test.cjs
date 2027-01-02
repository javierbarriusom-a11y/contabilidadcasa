const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const XLSX = require("../vendor/xlsx.full.min.js");
const { codigoApp } = require("./helpers/codigo-app.cjs");

// 23/12/2026: al leer un Excel, un cargo con fecha e importe pero sin concepto desaparecía sin aviso. En un CSV ya entraba.
// Libros .xlsx de verdad (escritos y releídos) con la librería y el lector de la app. Movimientos INVENTADOS.
const app = codigoApp();
const funcion = (n) => { const i = app.indexOf(`\nfunction ${n}(`); return app.slice(i, app.indexOf("\n}\n", i) + 3); };
const context = { window: { XLSX }, classifyTransaction: () => "", FinanceCanonicalStatementProfiles: require("../canonical-statement-profiles.js") };
vm.createContext(context);
vm.runInContext(["parseAmount", "isoFromWorkbookValue", "cellByIndex", "round2", "normalizedText", "rowsFromMovementSheet", "sheetLooksLikeMovementSheet", "loadTransactionsFromWorkbook", "datosImportarFechaExcel", "datosImportarFechaValida"].map(funcion).join("\n"), context);

const CABECERA = ["Fecha", "Movimiento", "Más datos", "Importe", "Saldo"];
const LUZ = ["05/01/2027", "LUZ FICTICIA", "", -7, 993];
function leidas(filas, hoja = "Hoja1") {
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), hoja);
  const releido = XLSX.read(XLSX.write(libro, { type: "array", bookType: "xlsx" }), { type: "array" });
  return JSON.parse(JSON.stringify(context.loadTransactionsFromWorkbook(releido, [])));
}
const leer = (filas, hoja) => leidas(filas, hoja).map((f) => `${f.date} ${f.movement} ${f.amount}`);

test("un cargo sin concepto entra con sus «Más datos» o como «(sin concepto)»", () => {
  assert.deepEqual(leer([CABECERA, LUZ, ["06/01/2027", "", "", -30, 963], ["07/01/2027", "  ", "RECIBO FICTICIO", "-12,50", 950.5], ["08/01/2027", "", "  ", -1, 949.5]]), [
    "2027-01-05 LUZ FICTICIA -7", "2027-01-06 (sin concepto) -30", "2027-01-07 RECIBO FICTICIO -12.5", "2027-01-08 (sin concepto) -1",
  ]);
});

test("los totales se apartan: no tienen fecha, tampoco si llevan un año o una fecha dentro", () => {
  const totales = ["TOTAL", "TOTAL 2026", "Saldo final 05/01/2027", "Total enero 2027", "Subtotal 1", "31/02/2027"];
  const filas = leidas([CABECERA, LUZ, ...totales.map((t) => [t, "", "", -7, ""])]);
  assert.deepEqual(filas.filter((f) => context.datosImportarFechaValida(f)).map((f) => f.movement), ["LUZ FICTICIA"]);
  assert.deepEqual(filas.filter((f) => !context.datosImportarFechaValida(f)).map((f) => f.date).sort(), totales.slice().sort(), "quedan para el aviso, con su texto");
});

test("las fechas escritas como texto se leen como en el CSV", () => {
  for (const [texto, fecha] of [["05/01/2027 10:30", "2027-01-05"], ["05.01.2027", "2027-01-05"], ["05-ene-2027", "2027-01-05"], ["05-jan-27", "2027-01-05"], ["5 de enero de 2027", "2027-01-05"], ["5/1/27", "2027-01-05"], ["2027-01-05", "2027-01-05"], ["25/01/2027 10:30", "2027-01-25"]]) {
    assert.deepEqual(leer([CABECERA, [texto, "", "", -30, 1]]), [`${fecha} (sin concepto) -30`], texto);
  }
  assert.deepEqual(leer([CABECERA, [46027, "LUZ FICTICIA", "", -7, 1], [new Date(Date.UTC(2027, 0, 5)), "AGUA FICTICIA", "", -8, 1]]), ["2026-01-05 LUZ FICTICIA -7", "2027-01-05 AGUA FICTICIA -8"]);
});

test("vacías o sin importe siguen fuera", () => {
  const resto = [["06/01/2027", "", "", "", 993], ["06/01/2027", "", "", 0, 993], ["", "", "", -30, ""]];
  assert.deepEqual(leer([CABECERA, LUZ, ...resto]), ["2027-01-05 LUZ FICTICIA -7"]);
});

test("si la columna del concepto se llama de otro modo no se importa todo «(sin concepto)»", () => {
  for (const nombre of ["Otra columna", "MOVIMIENTO", "Movimiento "]) {
    assert.deepEqual(leer([["Fecha", nombre, "Importe", "Saldo"], ["05/01/2027", "LUZ FICTICIA", -7, 993]], "Movimientos_cuenta"), [], nombre);
  }
});

test("Excel con Concepto conserva céntimos, saldo y filas sin descripción", () => {
  const filas = [["Fecha","Concepto","Importe","Saldo"],
    ["10/12/2026","SUPERMERCADO FICTICIO",-61.30,938.70],
    ["12/12/2026","",-3.20,935.50]];
  assert.deepEqual(leidas(filas).map(r=>[r.date,r.movement,r.amount,r.balance]), [
    ["2026-12-10","SUPERMERCADO FICTICIO",-61.30,938.70],
    ["2026-12-12","(sin concepto)",-3.20,935.50]
  ]);
});
test("si hay Movimiento y Concepto se conserva Movimiento", () => {
  const filas = [["Fecha","Concepto","Movimiento","Importe","Saldo"],
    ["10/12/2026","OTRO","ORIGINAL",-2,98]];
  assert.equal(leidas(filas)[0].movement,"ORIGINAL");
});

test("una cabecera de resumen con Concepto no desplaza las columnas del detalle", () => {
  const filas = [["Fecha","Concepto","Importe","Saldo"], [], CABECERA,
    ["05/01/2027","LUZ FICTICIA","RECIBO",-10,990]];
  assert.deepEqual(leidas(filas).map(r=>[r.movement,r.details,r.amount,r.balance]),
    [["LUZ FICTICIA","RECIBO",-10,990]]);
});

test("resumen y detalle en cualquier orden no duplican el cargo y se informa de la hoja omitida", () => {
  for (const nombres of [["Resumen","Detalle"],["Detalle","Resumen"],["Resumen","Otro"]]) {
    const libro = XLSX.utils.book_new();
    for (const nombre of nombres) {
      const filas = nombre === "Detalle" ? [CABECERA, LUZ] :
        [["Fecha","Concepto","Importe","Saldo"],["05/01/2027","Recibos",-7,993]];
      XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre);
    }
    const omitidas = [];
    const movimientos = context.loadTransactionsFromWorkbook(XLSX.read(XLSX.write(libro, { type: "array", bookType: "xlsx" }), { type: "array" }), omitidas);
    assert.deepEqual(Array.from(movimientos, m => [m.movement,m.amount]), nombres.includes("Detalle") ? [["LUZ FICTICIA",-7]] : []);
    assert.deepEqual(omitidas, nombres.filter(n => n !== "Detalle"));
  }
});

test("el plan no toma un resumen con Concepto por movimientos bancarios", () => {
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([
    ["Fecha","Concepto","Importe","Saldo"],["05/01/2027","Recibos",-7,993]
  ]), "Resumen");
  assert.equal(context.loadTransactionsFromWorkbook(libro).length, 0);
  assert.equal(context.loadTransactionsFromWorkbook(libro, []).length, 1);
});

test("el prefijo Movimientos_cuenta no convierte un resumen en detalle del plan", () => {
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([
    ["Fecha","Concepto","Importe","Saldo"],["05/01/2027","Recibos",-7,993]
  ]), "Movimientos_cuenta_resumen");
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([CABECERA, LUZ]), "Detalle");
  assert.deepEqual(Array.from(context.loadTransactionsFromWorkbook(libro), m => m.movement), ["LUZ FICTICIA"]);
});
