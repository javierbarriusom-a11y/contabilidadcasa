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
vm.runInContext(["parseAmount", "isoFromWorkbookValue", "cellByIndex", "round2", "normalizedText", "rowsFromMovementSheet", "sheetLooksLikeMovementSheet", "loadTransactionsFromWorkbook", "datosImportarFechaExcel", "extractoColumna", "extractoFilaPorColumna", "extractoFilaSinLeer", "extractoAvisosLectura", "extractoOrdenarHojas", "datosImportarFechaValida"].map(funcion).join("\n"), context);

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
  assert.deepEqual(leer([["Fecha", "Otra columna", "Importe", "Saldo"], ["05/01/2027", "LUZ FICTICIA", -7, 993]], "Movimientos_cuenta"), []);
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

// 2/1/2027: la cabecera se reconocía sin distinguir mayúsculas, pero las filas se leían con el nombre exacto: la hoja salía vacía y, junto a otra
// válida, faltaba medio extracto sin que se dijera.
function libroDe(hojas) {
  const libro = XLSX.utils.book_new();
  Object.entries(hojas).forEach(([nombre, filas]) => XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), nombre));
  const omitidas = [], avisos = [];
  const filas = context.loadTransactionsFromWorkbook(XLSX.read(XLSX.write(libro, { type: "array", bookType: "xlsx" }), { type: "array" }), omitidas, avisos);
  return { filas: Array.from(filas, (f) => [f.date, f.movement, f.details, f.amount, f.balance, f.valueDate]), omitidas, avisos };
}

test("la cabecera se lee igual con mayúsculas, sin tildes, con espacios o con símbolos", () => {
  const fila = ["05/01/2027", "06/01/2027", "LUZ FICTICIA", "RECIBO", -61.3, 938.7], esperado = [["2027-01-05", "LUZ FICTICIA", "RECIBO", -61.3, 938.7, "2027-01-06"]];
  for (const cabecera of [["Fecha", "Fecha valor", "Movimiento", "Más datos", "Importe", "Saldo"], ["FECHA", "FECHA VALOR", "MOVIMIENTO", "MÁS DATOS", "IMPORTE", "SALDO"],
    ["fecha", "fecha valor", "movimiento", "mas datos", "importe", "saldo"], [" Fecha ", "Fecha  valor", "Movimiento ", "Más datos", "Importe (€)", "Saldo:"], ["FECHA", "FECHA VALOR", "CONCEPTO", "MAS DATOS", "IMPORTE", "SALDO"]]) {
    assert.deepEqual(libroDe({ Hoja1: cabecera.length ? [cabecera, fila] : [] }), { filas: esperado, omitidas: [], avisos: [] }, cabecera.join("|"));
  }
});

test("libro mixto: una hoja normal y otra en mayúsculas entran las dos, en cualquier orden y sin juntar repetidos legítimos", () => {
  const normal = [CABECERA, LUZ, ["05/01/2027", "LUZ FICTICIA", "", -7, 986]], mayus = [["FECHA", "MOVIMIENTO", "IMPORTE", "SALDO"], ["06/01/2027", "AGUA FICTICIA", -3.2, 982.8]];
  for (const hojas of [{ Enero: normal, Febrero: mayus }, { Febrero: mayus, Enero: normal }]) {
    const { filas, omitidas, avisos } = libroDe(hojas);
    assert.deepEqual(filas.map((f) => [f[1], f[3]]), [["LUZ FICTICIA", -7], ["LUZ FICTICIA", -7], ["AGUA FICTICIA", -3.2]]);
    assert.deepEqual([omitidas, avisos], [[], []]);
  }
});

test("un resumen con CONCEPTO en mayúsculas sigue excluido y avisado", () => {
  const { filas, omitidas, avisos } = libroDe({ Resumen: [["FECHA", "CONCEPTO", "IMPORTE", "SALDO"], ["05/01/2027", "RECIBOS", -7, 993]], Detalle: [CABECERA, LUZ] });
  assert.equal(filas.length, 1); assert.deepEqual([omitidas, avisos], [["Resumen"], []]);
});

test("una lectura parcial no pasa inadvertida: hoja con otra columna, cabecera lejana y filas con importe ilegibles", () => {
  const ilegible = [CABECERA, LUZ, ["", "SIN FECHA FICTICIA", "", -30, 963], ["07/01/2027", "IMPORTE ROTO", "", "no consta", 963], ["31/01/2027", "Saldo final", "", "", 963]];
  const lejana = [...Array.from({ length: 9 }, (_, i) => [`Línea ${i}`]), CABECERA, ["08/01/2027", "GAS FICTICIO", "", -9, 1]];
  const { filas, avisos } = libroDe({ Buena: ilegible, Otra: [["Fecha", "Descripción", "Importe", "Saldo"], ["08/01/2027", "GAS FICTICIO", -9, 1]], Lejana: lejana, Notas: [["Nada que importar"]] });
  assert.equal(filas.length, 1);
  assert.equal(avisos.length, 3, avisos.join("\n"));
  assert.match(avisos[0], /«Buena» tiene 2 filas con importe .*\(filas 3, 4\)/);
  assert.match(avisos[1], /«Otra» tiene Fecha e Importe, pero no se ha leído/); assert.match(avisos[2], /«Lejana».*siete primeras filas/);
});

test("columnas ambiguas: se usa la primera y se avisa antes de aceptar", () => {
  for (const segunda of ["Importe", "IMPORTE", "Importe (€)"]) {
    const { filas, avisos } = libroDe({ Hoja1: [["Fecha", "Movimiento", "Importe", segunda, "Saldo"], ["05/01/2027", "LUZ FICTICIA", -7, -8, 993]] });
    assert.equal(filas[0][3], -7, segunda); assert.match(avisos.join(), /repite la columna Importe: se usa la primera/, segunda);
  }
  assert.match(libroDe({ Hoja1: [["Fecha", "Concepto", "Movimiento", "Importe", "Saldo"], ["05/01/2027", "OTRO", "LUZ FICTICIA", -7, 993]] }).avisos.join(), /Movimiento y Concepto: se usa Movimiento/);
});

test("varias hojas quedan encadenadas por fecha y saldo, estén como estén en el libro y aunque se solapen", () => {
  const C = ["Fecha", "Movimiento", "Importe", "Saldo"], enero = [["05/01/2027", "A", -7, 993], ["05/01/2027", "B", -3, 990], ["20/01/2027", "C", -10, 980]], febrero = [["02/02/2027", "D", -5, 975], ["02/02/2027", "E", -5, 970]];
  const gira = (filas) => filas.slice().reverse();
  for (const hojas of [{ Ene: enero, Feb: febrero }, { Feb: febrero, Ene: enero }, { Ene: gira(enero), Feb: gira(febrero) }, { Feb: gira(febrero), Ene: enero }, { Ene: enero, Solapa: [enero[2], ...febrero] }]) {
    const libro = XLSX.utils.book_new();
    Object.entries(hojas).forEach(([nombre, filas]) => XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([C, ...filas]), nombre));
    const filas = Array.from(context.loadTransactionsFromWorkbook(libro, [], [])).sort((a, b) => a.statementOrder - b.statementOrder);
    assert.deepEqual(filas.map((f) => f.balance), [993, 990, 980, 975, 970], Object.keys(hojas).join());
  }
});
