const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { codigoApp } = require("./helpers/codigo-app.cjs");

// 23/12/2026: al leer un Excel, un cargo con fecha e importe pero sin concepto desaparecía sin aviso. En un CSV ya entraba. Movimientos INVENTADOS.
const app = codigoApp();
const cuerpo = app.slice(app.indexOf("function rowsFromMovementSheet("), app.indexOf("function sheetLooksLikeMovementSheet("));

function leer(filas) {
  const context = {
    window: { XLSX: { utils: { decode_range: () => ({ s: { r: 0, c: 0 }, e: { r: 5, c: 5 } }), sheet_to_json: () => filas } } },
    cellByIndex: () => "",
    normalizedText: (v) => String(v || "").toLowerCase(),
    isoFromWorkbookValue: (v) => v || "",
    parseAmount: (v) => (v === "" || v === undefined ? null : Number(v)),
    round2: (v) => Math.round(v * 100) / 100,
    classifyTransaction: () => "",
  };
  vm.createContext(context);
  vm.runInContext(`${cuerpo}; globalThis.leer = rowsFromMovementSheet;`, context);
  return JSON.parse(JSON.stringify(context.leer({ Sheets: { Hoja: { "!ref": "A1:F6" } } }, "Hoja", 0))).map((f) => [f.date, f.movement, f.amount]);
}
const fila = (extra) => ({ Fecha: "2027-01-05", Movimiento: "", Importe: "", Saldo: "", "Más datos": "", ...extra });

test("un cargo sin concepto entra con sus «Más datos» o como «(sin concepto)»", () => {
  assert.deepEqual(leer([fila({ Importe: -30 }), fila({ Importe: -12.5, "Más datos": "RECIBO FICTICIO" }), fila({ Importe: -7, Movimiento: "LUZ FICTICIA" })]), [
    ["2027-01-05", "(sin concepto)", -30],
    ["2027-01-05", "RECIBO FICTICIO", -12.5],
    ["2027-01-05", "LUZ FICTICIA", -7],
  ]);
});

test("una fila vacía de la hoja sigue sin entrar", () => {
  assert.deepEqual(leer([fila({}), fila({ Importe: 0 }), fila({ Fecha: "", Importe: -30 })]), []);
});
