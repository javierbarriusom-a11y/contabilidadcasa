const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const DailyInput = require("../canonical-daily-input.js");
const DailyEngine = require("../canonical-daily-engine.js");
const O = require("../canonical-ocurrencias.js");
const { codigoApp } = require("./helpers/codigo-app.cjs");

// PV-2 (18/12/2026, docs/PROPUESTA_REFACTOR_PREVISIONES_2026-12-18.md §3): cada movimiento previsto lleva la clave de su partida (`tipo|id`).
// Hasta hoy la Agenda reconstruía la serie por el NOMBRE (`resolverSerie`), que devuelve "" si dos partidas se llaman igual en el mismo mes: sin serie no
// hay histórico, ni fiabilidad, ni «Fijar este día». Es el prerrequisito de ajustar una ocurrencia (N66) y de conciliar (N68). No cambia ninguna cifra.

const entrada = {
  openingBalances: { checking: 5000, savings: 0 },
  months: [{
    monthKey: "2026-12", month: "dic 2026", mainPayrollDate: "2026-12-31",
    incomeEvents: [{ amount: 3000, concept: "Nómina", date: "2026-12-31", confidence: "rule", serie: "income|r-nomina" }],
    expenseEvents: [
      { field: "fixedCoreSpend", amount: 600, concept: "Seguro", date: "2026-12-10", serie: "expense|r-seguro-coche" },
      { field: "fixedCoreSpend", amount: 400, concept: "Seguro", date: "2026-12-20", serie: "expense|r-seguro-hogar" },
    ],
  }],
};
const filas = [{ income: 3000, fixedCoreSpend: 1000, variableOperationalSpend: 0, car: 0, refi: 0, projectOutflow: 0, saving: 0, checking: 7000, savings: 0, totalLiquidity: 7000 }];

test("PV-2: la clave de la partida llega del motor mensual al evento diario, también tras normalizarlo", () => {
  const diario = DailyInput.build(entrada, filas, {});
  const seguros = diario.events.filter((e) => e.label === "Seguro");
  assert.deepEqual(seguros.map((e) => e.serie).sort(), ["expense|r-seguro-coche", "expense|r-seguro-hogar"]);
  assert.equal(diario.events.find((e) => e.field === "income").serie, "income|r-nomina");
  const normalizado = DailyEngine.normalizeInput(diario).events.filter((e) => e.label === "Seguro");
  assert.deepEqual(normalizado.map((e) => e.serie).sort(), ["expense|r-seguro-coche", "expense|r-seguro-hogar"]);
});

test("PV-2: lo que no sale de una partida (traspaso, reparto del variable) lleva serie vacía, no inventada", () => {
  const diario = DailyInput.build(entrada, [{ ...filas[0], variableOperationalSpend: 310, fixedCoreSpend: 690 }], {});
  const sinPartida = diario.events.filter((e) => e.field === "variableOperationalSpend" || e.kind === "transfer");
  assert.ok(sinPartida.length > 0);
  sinPartida.forEach((e) => assert.equal(e.serie, ""));
});

test("PV-2: dos partidas con el mismo nombre en el mismo mes siguen siendo dos series distintas en la Agenda", () => {
  const diario = DailyEngine.normalizeInput(DailyInput.build(entrada, filas, {}));
  const rows = DailyEngine.buildRows(diario);
  const datos = O.build(rows, { today: "2026-12-01", dias: 90, floor: 0 });
  const seguros = datos.items.filter((i) => i.label === "Seguro");
  assert.equal(seguros.length, 2);
  assert.deepEqual(seguros.map((i) => i.serie).sort(), ["expense|r-seguro-coche", "expense|r-seguro-hogar"]);
  // La reserva por nombre es justo lo que fallaba: con dos «Seguro» ese mes no resuelve ninguna.
  assert.equal(O.resolverSerie("Seguro", [{ label: "Seguro", key: "a" }, { label: "Seguro", key: "b" }]), "");
});

test("PV-2: el id de la ocurrencia no cambia (la UI y las pruebas lo usan) y una ejecución guardada sin clave sigue valiendo", () => {
  const rows = DailyEngine.buildRows(DailyEngine.normalizeInput(DailyInput.build(entrada, filas, {})));
  const antes = O.build(rows, { today: "2026-12-01", dias: 90, floor: 0 }).items.map((i) => i.id);
  assert.ok(antes.includes("outflow|Seguro|2026-12"), "el id sigue siendo tipo|etiqueta|mes");
  const sinClave = rows.map((r) => ({ ...r, events: (r.events || []).map(({ serie, ...resto }) => resto) }));
  const items = O.build(sinClave, { today: "2026-12-01", dias: 90, floor: 0 }).items;
  assert.ok(items.every((i) => i.serie === ""));
});

test("PV-2: app.js pone la clave en los dos sitios sin añadir líneas (techo ARQ-4) y la Agenda la usa antes de casar por nombre", () => {
  const raiz = path.resolve(__dirname, "..");
  const app = codigoApp();
  assert.equal((app.match(/concept: displayLabelForRow\(row\), serie: seriesKeyForRow\(row\),/g) || []).length, 2);
  assert.match(fs.readFileSync(path.join(raiz, "views/prevision-v2.js"), "utf8"), /const serie = item\.serie \|\| O\.resolverSerie\(/);
});
