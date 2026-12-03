const test = require("node:test");
const { NOMBRE } = require("./helpers/miembros.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const miembros = require("./helpers/miembros.cjs");

// Decisión del hogar (1 de octubre de 2026): persona 1 cobra el último día NATURAL del mes y nunca el día 1.
// La app lo fechaba el último día HÁBIL (`lastBusinessDayOfMonth`): uno o dos días antes que la
// realidad en los meses que acaban en fin de semana (oct 2026: sáb 31 → vie 30; ene, feb y jul 2027).
// Fechar el ingreso antes de lo real es lo menos prudente para «hasta cuándo llega el dinero».
//
// D-N70 b (3/12/2026): con día APRENDIDO de los extractos (2 de los 3 últimos meses completos), ese día gana a estas reglas
// (canonical-timing.js, `learnedIncomeDay`; tests/n55-contraste-prevision.test.cjs). Sin historia, siguen valiendo tal cual:
//
// Lo que NO se cambia, y esta prueba también lo fija:
// - persona 2: la app la fecha el 25 aunque cobra el 22, A PROPÓSITO (más prudente). No «corregirlo».
// - Local: día 1.
// - La regla de diciembre (día 15) para «bonus/bono», Hacienda, «extra» o cualquier ingreso >= 2.500 € que no sea la nómina
//   de persona 1, persona 2 o el local. La partida «Hacienda-otros ingresos» (3.000 €) llega sobre el 10/12 y la app la fecha el 15 a
//   propósito (más tarde es más prudente, como en persona 2). La regla del «bonus» del resto de meses no se usa en los datos del hogar.
//
// Fallo que esta prueba cierra (1/10/2026): la regla de diciembre se evaluaba ANTES que la de la nómina de persona 1 y fechaba el
// día 15 cualquier ingreso >= 2.500 €. La nómina de persona 1 (3.400 € todos los meses) quedaba fechada el 15 de diciembre en vez
// del 31: 16 días ANTES de lo real, lo contrario de prudente.

const root = path.resolve(__dirname, "..");
const app = codigoApp();
// WP-07 (NTC-01): las reglas de fecha viven en canonical-timing.js; las utilidades de fecha y texto siguen en app.js
// y se le inyectan, igual que en el navegador. Las aserciones de esta prueba no cambian.
const timingModule = fs.readFileSync(path.join(root, "canonical-timing.js"), "utf8");

function block(startMarker, endMarker, source = app) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, `No se encontró el bloque ${startMarker}`);
  return source.slice(start, end);
}

function loadSandbox() {
  const source = [
    block("function dateFromMonthKey", "function defaultBalanceDate"),
    block("function normalizedText", "function isCarPlanningRow"),
    "function displayLabelForRow(row) { return row.label; }",
    timingModule,
    // Sin movimientos importados: equivale al antiguo `incomeTimingFromMovements() { return null; }`.
    "this.incomeTimingForRow = FinanceCanonicalTiming.createTimingEngine({ displayLabelForRow, normalizedText, dateFromMonthKey, monthEndDate, lastBusinessDayOfMonth, isoLocalDate, localDateFromIso, shortDate, dateWithMonthLabel, transactions: () => [] }).incomeTimingForRow;",
  ].join("\n");
  const sandbox = { ...miembros };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  return sandbox;
}

function timing(sandbox, label, monthKey, amount = 2000) {
  return sandbox.incomeTimingForRow({ label }, { key: monthKey }, amount);
}

test("la nómina de persona 1 cae el último día natural, también cuando es fin de semana", () => {
  const sandbox = loadSandbox();
  const cases = [
    ["2026-10", 31, "sáb"],
    ["2027-01", 31, "dom"],
    ["2027-02", 28, "dom"],
    ["2027-07", 31, "sáb"],
    ["2026-11", 30, "lun"],
    ["2026-12", 31, "jue"],
  ];
  for (const [monthKey, day, weekday] of cases) {
    const result = timing(sandbox, `Nómina ${NOMBRE.p1}`, monthKey);
    assert.equal(result.day, day, `${monthKey} (${weekday})`);
    assert.equal(result.date, `${monthKey}-${String(day).padStart(2, "0")}`, `${monthKey} (${weekday})`);
    assert.equal(result.confidence, "rule");
    assert.equal(result.role, "main-payroll");
    assert.equal(result.source, "regla nómina principal");
  }
});

test("la nómina de persona 1 nunca cae el día 1 del mes siguiente ni se adelanta al viernes", () => {
  const sandbox = loadSandbox();
  for (let month = 1; month <= 12; month += 1) {
    const monthKey = `2027-${String(month).padStart(2, "0")}`;
    const result = timing(sandbox, `Nómina ${NOMBRE.p1}`, monthKey);
    const lastDay = new Date(2027, month, 0).getDate();
    assert.equal(result.day, lastDay, monthKey);
    assert.ok(result.date.startsWith(monthKey), `${monthKey}: dentro del mes`);
  }
});

test("persona 2 sigue el día 25 y el local el día 1: el hogar decidió no tocar lo de persona 2 por prudencia", () => {
  const sandbox = loadSandbox();
  const p2Nomina = timing(sandbox, `Nómina ${NOMBRE.p2}`, "2026-10");
  assert.equal(p2Nomina.day, 25);
  assert.equal(p2Nomina.source, "regla salario día 25");
  const salario = timing(sandbox, `Salario ${NOMBRE.p2}`, "2026-10");
  assert.equal(salario.day, 25);
  const local = timing(sandbox, "Local", "2026-10", 800);
  assert.equal(local.day, 1);
  assert.equal(local.source, "regla local");
});

test("los sitios que fechan la nómina usan el último día natural y solo el bonus conserva el día hábil", () => {
  // Cuatro sitios derivan la fecha de la nómina del mes: la regla del ingreso, el corte de ingresos
  // previos a la nómina, y los dos cálculos de `mainPayrollDate`; más el respaldo de la auditoría diaria.
  assert.equal((app.match(/const payrollDate = monthEndDate\(monthDate\);/g) || []).length, 2);
  assert.match(app, /const payrollDay = monthEndDate\(monthDate\)\.getDate\(\);/);
  // S1 (sesión 286): el respaldo de la auditoría diaria se extrajo de app.js a canonical-daily-input.js.
  const dailyInput = fs.readFileSync(path.join(root, "canonical-daily-input.js"), "utf8");
  assert.match(dailyInput, /dailyAuditFallbackDate\(month\.monthKey, monthEndDate\(dateFromMonthKey\(month\.monthKey\)\)\.getDate\(\)\)/);
  assert.match(timingModule, /const day = monthEndDate\(date\)\.getDate\(\); \/\/ último día natural/);
  // Solo quedan la definición (app.js) y la regla del bonus de persona 1 (canonical-timing.js, WP-07), no la nómina.
  assert.equal((app.match(/lastBusinessDayOfMonth\(/g) || []).length, 1, "definición");
  assert.equal((timingModule.match(/lastBusinessDayOfMonth\(/g) || []).length, 1, "regla del bonus");
  assert.match(timingModule, /const day = date\.getMonth\(\) === 11 \? 15 : lastBusinessDayOfMonth\(date\)\.getDate\(\);/);
});

test("la nómina de persona 1 de diciembre (3.400 €) cae el 31 y no el 15, aunque supere los 2.500 € de la regla de diciembre", () => {
  const sandbox = loadSandbox();
  for (const amount of [3400, 2500, 2400, 6800]) {
    const result = timing(sandbox, `Nómina ${NOMBRE.p1}`, "2026-12", amount);
    assert.equal(result.day, 31, `importe ${amount}`);
    assert.equal(result.source, "regla nómina principal", `importe ${amount}`);
    assert.equal(result.role, "main-payroll");
  }
  // El resto del año ya caía bien: se fija para que ningún reordenamiento lo estropee.
  for (let month = 1; month <= 11; month += 1) {
    const monthKey = `2026-${String(month).padStart(2, "0")}`;
    const result = timing(sandbox, `Nómina ${NOMBRE.p1}`, monthKey, 3400);
    assert.equal(result.day, new Date(2026, month, 0).getDate(), monthKey);
    assert.equal(result.source, "regla nómina principal", monthKey);
  }
});

test("la regla de diciembre sigue fechando el día 15 lo que no es la nómina: Hacienda, extra, bonus y cualquier ingreso >= 2.500 €", () => {
  const sandbox = loadSandbox();
  const december = [
    ["Hacienda-otros ingresos", 3000],
    ["Paga extra", 2000],
    ["Bonus", 500],
    ["Otros ingresos", 2600],
  ];
  for (const [label, amount] of december) {
    const result = timing(sandbox, label, "2026-12", amount);
    assert.equal(result.day, 15, label);
    assert.equal(result.source, "regla bono diciembre", label);
  }
  // Fuera de diciembre «Hacienda-otros ingresos» no tiene regla: cae en la estimación de relleno (día 8).
  const october = timing(sandbox, "Hacienda-otros ingresos", "2026-10", 3000);
  assert.equal(october.day, 8);
  assert.equal(october.confidence, "estimated");
});

test("persona 2 (día 25) y el local (día 1) no cambian en diciembre aunque superen los 2.500 €", () => {
  const sandbox = loadSandbox();
  assert.equal(timing(sandbox, `Nómina ${NOMBRE.p2}`, "2026-12", 2600).day, 25);
  assert.equal(timing(sandbox, "Local", "2026-12", 800).day, 1);
});

test("en incomeTimingForRow la regla de la nómina de persona 1 se evalúa antes que la de diciembre", () => {
  const fn = block("function incomeTimingForRow", "function isEndOfMonthExpenseRow", timingModule);
  const payroll = fn.indexOf("isMainPayrollIncomeRow(row)");
  const december = fn.indexOf("date.getMonth() === 11 && (label.includes(\"hacienda\")");
  assert.ok(payroll > 0 && december > 0, "no se encontraron las dos reglas");
  assert.ok(payroll < december, `la nómina de ${NOMBRE.p1} debe evaluarse antes que la regla de diciembre`);
});
