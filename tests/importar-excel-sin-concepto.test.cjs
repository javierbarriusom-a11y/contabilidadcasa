const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const XLSX = require("../vendor/xlsx.full.min.js");
const { codigoApp } = require("./helpers/codigo-app.cjs");

// 23/12/2026: al leer un Excel, un cargo con fecha e importe pero sin concepto desaparecía sin aviso. En un CSV ya entraba.
// Libros .xlsx de verdad (escritos y releídos) con la librería y el lector de la app. Movimientos INVENTADOS.
const app = codigoApp();
const funcion = (n) => { const i = app.indexOf(`\nfunction ${n}(`); return app.slice(i, app.indexOf("\n}\n", i) + 3); };
const context = { window: { XLSX }, classifyTransaction: () => "" };
vm.createContext(context);
vm.runInContext(["parseAmount", "isoFromWorkbookValue", "cellByIndex", "round2", "normalizedText", "rowsFromMovementSheet", "sheetLooksLikeMovementSheet", "loadTransactionsFromWorkbook"].map(funcion).join("\n"), context);

const CABECERA = ["Fecha", "Movimiento", "Más datos", "Importe", "Saldo"];
const LUZ = ["05/01/2027", "LUZ FICTICIA", "", -7, 993];
function leer(filas, hoja = "Hoja1") {
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), hoja);
  const releido = XLSX.read(XLSX.write(libro, { type: "array", bookType: "xlsx" }), { type: "array" });
  return JSON.parse(JSON.stringify(context.loadTransactionsFromWorkbook(releido))).map((f) => `${f.date} ${f.movement} ${f.amount}`);
}

test("un cargo sin concepto entra con sus «Más datos» o como «(sin concepto)»", () => {
  assert.deepEqual(leer([CABECERA, LUZ, ["06/01/2027", "", "", -30, 963], ["07/01/2027", "  ", "RECIBO FICTICIO", "-12,50", 950.5], ["08/01/2027", "", "  ", -1, 949.5]]), [
    "2027-01-05 LUZ FICTICIA -7", "2027-01-06 (sin concepto) -30", "2027-01-07 RECIBO FICTICIO -12.5", "2027-01-08 (sin concepto) -1",
  ]);
});

test("vacías, sin importe y totales sin concepto siguen fuera", () => {
  const resto = [["06/01/2027", "", "", "", 993], ["06/01/2027", "", "", 0, 993], ["", "", "", -30, ""], ["TOTAL", "", "", -7, ""], ["Subtotal", "", "", -7, ""], ["Saldo final", "", "", 993, 993]];
  assert.deepEqual(leer([CABECERA, LUZ, ...resto]), ["2027-01-05 LUZ FICTICIA -7"]);
});

test("si la columna del concepto se llama de otro modo no se importa todo «(sin concepto)»", () => {
  for (const nombre of ["Concepto", "MOVIMIENTO", "Movimiento "]) {
    assert.deepEqual(leer([["Fecha", nombre, "Importe", "Saldo"], ["05/01/2027", "LUZ FICTICIA", -7, 993]], "Movimientos_cuenta"), [], nombre);
  }
});
