const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

// P4 (b) (D-N58, 28/11/2026): el contador de partidas de un solo gasto (partidas-ui.js), para medir antes de proponer juntarlas.
const root = path.resolve(__dirname, "..");
const fuente = fs.readFileSync(path.join(root, "partidas-ui.js"), "utf8");

function extraer(nombre) {
  const i = fuente.indexOf(`function ${nombre}(`);
  let d = 0;
  for (let j = fuente.indexOf("{", i); j < fuente.length; j += 1) {
    if (fuente[j] === "{") d += 1;
    else if (fuente[j] === "}" && --d === 0) return fuente.slice(i, j + 1);
  }
  throw new Error(nombre);
}

test("P4 (b) · cuenta solo las de «Registrar gasto» con fila en un solo mes, sin las borradas, con su real", () => {
  const ctx = {
    customPlanningRows: [
      { id: "custom-expense-1", kind: "expense", sectionName: "Gastos variables", label: "Farmacia", monthKey: "2026-10" },
      { id: "custom-expense-2", kind: "expense", sectionName: "Gastos variables", label: "Regalo", monthKey: "2026-11" },
      { id: "custom-expense-3", kind: "expense", sectionName: "Gastos fijos", label: "Nueva de Clasificar", monthKey: "2026-11" },
      { id: "custom-expense-3", kind: "expense", sectionName: "Gastos fijos", label: "Nueva de Clasificar", monthKey: "2026-12" },
      { id: "custom-expense-4", kind: "expense", sectionName: "Gastos variables", label: "Borrada", monthKey: "2026-11" },
      { id: "custom-income-5", kind: "income", sectionName: "Ingresos", label: "Ingreso", monthKey: "2026-11" },
    ],
    baseData: { monthlyPlanning: { months: [{ key: "2026-10", label: "oct 26" }, { key: "2026-11", label: "nov 26" }] } },
    expenseActuals: { "custom-expense-1|2026-10": 12.5, "custom-expense-2|2026-11": 40 },
    actualKeyForRow: (row, month) => `${row.id}|${month.key}`,
    isPlanningRowDeleted: (row) => row.id === "custom-expense-4",
  };
  vm.createContext(ctx);
  vm.runInContext(extraer("partidasSueltas"), ctx);
  const lista = ctx.partidasSueltas();
  assert.deepEqual(JSON.parse(JSON.stringify(lista.map((x) => [x.row.label, x.real]))), [["Regalo", 40], ["Farmacia", 12.5]], "la más reciente primero");
});

test("P4 (b) · plegada y oculta sin ninguna; el umbral de 5 decide la frase; no escribe nada", () => {
  assert.match(fuente, /const PARTIDAS_SUELTAS_UMBRAL = 5;/);
  assert.match(fuente, /card\.hidden = !lista\.length;/);
  const cuerpo = extraer("renderPartidasSueltas");
  assert.doesNotMatch(cuerpo, /save|customPlanningRows\.(push|splice)|expenseActuals\[[^\]]+\]\s*=/, "solo mide y enseña");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /<details class="e19-card prevision-calidad-card asignacion-card" id="partidasSueltasCard" hidden>/);
  assert.match(fuente, /globalThis\.renderPartidasSueltas\?\.\(\); \/\/ P4 \(b\)/);
});
