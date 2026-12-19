const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// F1 · D8 (19/12/2026): conciliación de las cinco cifras A–E con datos SINTÉTICOS, sin cambiar ningún motor.
// Cada bloque fija el comportamiento actual (regresión) y un contraejemplo. Las discrepancias se documentan en
// docs/rediseno/F1_CONCILIACION_A-E.md y se elevan a Codex y al propietario: estas pruebas NO las corrigen.
// Ningún importe, cuenta ni comercio es del hogar.

const raiz = path.join(__dirname, "..");
const leer = (fichero) => fs.readFileSync(path.join(raiz, fichero), "utf8");

const Contract = require("../canonical-forecast-contract.js");
const Ocurrencias = require("../canonical-ocurrencias.js");
const HomeMargin = require("../canonical-home-margin.js");
const PayoffPath = require("../canonical-debt-payoff-path.js");
const DebtContracts = require("../canonical-debt-contracts.js");
const ScenarioEngine = require("../canonical-scenario-engine.js");
const Backtest = require("../canonical-liquidity-backtest.js");
const E5 = require("../canonical-e5-operations.js");
const CloseBalances = require("../canonical-month-close-balances.js");
const DeudaPlan = require("../views/deuda-plan-v2.js");
const DeudaContratos = require("../views/deuda-contratos-v2.js");

const round2 = (v) => Math.round((Number(v || 0) + Number.EPSILON) * 100) / 100;

/** Saca `function nombre(...) {...}` de un texto fuente, por llaves (como el resto de pruebas del repo). */
function extraer(fuente, nombre) {
  const start = fuente.indexOf(`function ${nombre}(`);
  assert.ok(start >= 0, `No existe la función ${nombre}`);
  let paren = 0;
  let body = -1;
  for (let i = fuente.indexOf("(", start); i < fuente.length; i += 1) {
    if (fuente[i] === "(") paren += 1;
    else if (fuente[i] === ")" && --paren === 0) { body = fuente.indexOf("{", i); break; }
  }
  let depth = 0;
  for (let i = body; i < fuente.length; i += 1) {
    if (fuente[i] === "{") depth += 1;
    else if (fuente[i] === "}" && --depth === 0) return fuente.slice(start, i + 1);
  }
  throw new Error(`La función ${nombre} no cierra`);
}

/** Los objetos creados dentro de `vm` son de otro «realm»: para deepEqual, se pasan por JSON. */
const plano = (valor) => JSON.parse(JSON.stringify(valor));

function sandbox(fuente, nombres, extra = {}) {
  const ctx = { ...extra };
  vm.createContext(ctx);
  nombres.forEach((nombre) => vm.runInContext(extraer(fuente, nombre), ctx));
  return ctx;
}

// ---------------------------------------------------------------------------------------------------------------------
// A · Tres mínimos el mismo día (mínimo hasta cobrar, margen intradía sobre el suelo, saldo de cierre)
// ---------------------------------------------------------------------------------------------------------------------

const A_HOY = "2027-03-10";
const A_COBRO = "2027-03-11";
/** Apertura 100, cierre 80 (una salida de 20), cobro de 50 al día siguiente. Suelo 20. */
function filasA({ apertura = 100 } = {}) {
  const cierre = apertura - 20;
  return [
    { date: A_HOY, openingTotal: apertura, total: cierre, income: 0,
      events: [{ kind: "outflow", amount: -20, label: "Recibo sintético", confidence: "declared" }],
      points: [{ total: apertura }, { total: cierre, beforeTotal: apertura }] },
    { date: A_COBRO, openingTotal: cierre, total: cierre + 50, income: 50,
      events: [{ kind: "income", amount: 50, label: "Cobro sintético", confidence: "rule" }],
      points: [{ total: cierre }, { kind: "income", total: cierre + 50, beforeTotal: cierre }] },
  ];
}

test("A · regresión: con saldo conocido 110 y apertura del motor 100, las tres cifras son 70, 60 y 80", () => {
  const rows = filasA();
  const hastaCobrar = Contract.marginUntilIncome(rows, { asOf: A_HOY, today: A_HOY, nextIncomeDate: A_COBRO, balance: 110, floor: 20 });
  assert.deepEqual(hastaCobrar, { value: 70, date: A_HOY }, "Hoy · «Disponible hasta cobrar» (anclado al saldo conocido)");

  const ocurrencias = Ocurrencias.build(rows, { today: A_HOY, dias: 30, floor: 20 });
  assert.deepEqual(ocurrencias.masJusto, { date: A_HOY, total: 80, margen: 60 }, "Hoy (veredicto) y Agenda · «momento más justo» (sin anclar)");

  const low = Contract.lowPoint(rows, {});
  assert.deepEqual(low, { date: A_HOY, monthKey: "2027-03", value: 80 }, "Previsión · «Punto más bajo» (cierres diarios, sin anclar)");
  assert.equal(low.value - 20, 60, "Previsión · margen sobre el suelo del punto más bajo");

  // Conciliación al céntimo: la diferencia entre 70 y 60 es exactamente el desfase de apertura (110 − 100).
  const desfase = 110 - rows[0].openingTotal;
  assert.equal(round2(hastaCobrar.value - ocurrencias.masJusto.margen), desfase);
  assert.equal(round2(low.value + desfase - 20), hastaCobrar.value);
});

test("A · contraejemplo: si el saldo conocido coincide con la apertura del motor, los dos márgenes son iguales", () => {
  const rows = filasA();
  const hastaCobrar = Contract.marginUntilIncome(rows, { asOf: A_HOY, today: A_HOY, nextIncomeDate: A_COBRO, balance: 100, floor: 20 });
  const ocurrencias = Ocurrencias.build(rows, { today: A_HOY, dias: 30, floor: 20 });
  const low = Contract.lowPoint(rows, {});
  assert.equal(hastaCobrar.value, 60);
  assert.equal(ocurrencias.masJusto.margen, 60);
  assert.equal(low.value - 20, 60);
});

test("A · contraejemplo intradía: un hueco dentro del día lo ven Hoy y la Agenda, no el punto más bajo de Previsión", () => {
  // Día de cobro: abre en 100, sale 70 (queda 30) y luego entra 60 (cierra en 90). El cierre no refleja el hueco.
  const rows = [
    { date: A_HOY, openingTotal: 100, total: 90, income: 60,
      events: [{ kind: "outflow", amount: -70, label: "Pago sintético", confidence: "declared" }, { kind: "income", amount: 60, label: "Cobro sintético", confidence: "rule" }],
      points: [{ total: 100 }, { total: 30, beforeTotal: 100 }, { kind: "income", total: 90, beforeTotal: 30 }] },
  ];
  const hastaCobrar = Contract.marginUntilIncome(rows, { asOf: A_HOY, today: A_HOY, nextIncomeDate: A_HOY, balance: 100, floor: 20 });
  assert.deepEqual(hastaCobrar, { value: 10, date: A_HOY }, "se detiene justo antes del primer ingreso: 30 − 20");
  assert.equal(Ocurrencias.build(rows, { today: A_HOY, floor: 20 }).masJusto.margen, 10);
  assert.equal(Contract.lowPoint(rows, {}).value, 90, "lowPoint lee solo cierres: no ve el hueco de 30");
});

test("A · regresión: Hoy alimenta el veredicto sin el desfase de apertura y el titular con él (código de la vista)", () => {
  const hoy = leer("views/hoy-v2.js");
  assert.match(hoy, /marginUntilIncome\?\.\(canonicalDailyEngineRuns\?\.active\?\.rows, \{\s*asOf, today: hoy, nextIncomeDate: payday\.nextIncomeDate, balance: margin\.today\.total, floor: margin\.today\.floor,/);
  assert.match(hoy, /previsionV2VeredictoHoy\(\{ rows: canonicalDailyEngineRuns\.active\?\.rows \|\| \[\], today: hoy, floor, dias: 30 \}\)/);
});

// ---------------------------------------------------------------------------------------------------------------------
// B · Cierre de mes superior al saldo actual
// ---------------------------------------------------------------------------------------------------------------------

test("B · regresión: el margen de Hoy suma los saldos de hoy y copia el cierre mensual sin consultar cobros", () => {
  const out = HomeMargin.build({ balances: { caixa: 50, mediolanum: 50 }, liquidityFloor: 20, rows: [{ detailMonthKey: "2027-03", totalLiquidity: 130 }], today: "2027-03-10" });
  assert.equal(out.today.total, 100);
  assert.equal(out.endOfMonth.projected, 130);
  assert.equal(out.endOfMonth.margin, 110);
  assert.deepEqual(out.spendable, { value: 80, basis: "today" }, "el titular toma la menor de 80 (hoy) y 110 (fin de mes)");
});

test("B · regresión: puente al céntimo del saldo fechado al cierre, y la curva de Hoy desplazada a la base de las cuentas", () => {
  // Motor diario sintético: abre el día 10 en 120 (la base del plan), entra 40 el 20 y salen 30 el 25; cierre de mes 130.
  const dias = [];
  let saldo = 120;
  for (let d = 10; d <= 31; d += 1) {
    const date = `2027-03-${String(d).padStart(2, "0")}`;
    const apertura = saldo;
    if (d === 20) saldo += 40;
    if (d === 25) saldo -= 30;
    dias.push({ date, openingTotal: apertura, total: saldo });
  }
  const cierreMotor = dias.at(-1).total;
  assert.equal(cierreMotor, 130);
  const saldoFechado = 100;
  const puente = { saldoFechado, desfaseApertura: 120 - saldoFechado, cobros: 40, pagos: -30, otros: 0 };
  assert.equal(round2(Object.values(puente).reduce((s, v) => s + v, 0)), cierreMotor, "100 + 20 + 40 − 30 = 130");

  const ctx = sandbox(leer("views/hoy-v2.js"), ["hoyV2AddDays", "hoyV2Trajectory"], {
    canonicalDailyEngineRuns: { active: { rows: dias } },
    isoLocalDate: (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    round2,
  });
  const curva = ctx.hoyV2Trajectory("2027-03-10", saldoFechado, "2027-03-20");
  assert.equal(curva[0].value, 100, "la curva arranca en el saldo de las cuentas");
  const finCurva = curva.find((p) => p.date === "2027-03-26");
  assert.equal(finCurva.value, 110, "la curva aplica el desfase (−20); el dato «Fin de mes» del motor mensual no");
});

test("B · contraejemplo: misma base, sin cobros ni ajustes positivos, el cierre no puede superar al saldo", () => {
  const out = HomeMargin.build({ balances: { caixa: 50, mediolanum: 50 }, liquidityFloor: 20, rows: [{ detailMonthKey: "2027-03", totalLiquidity: 70 }], today: "2027-03-10" });
  const puente = { saldoFechado: 100, desfaseApertura: 0, cobros: 0, pagos: -30, otros: 0 };
  assert.equal(Object.values(puente).reduce((s, v) => s + v, 0), out.endOfMonth.projected);
  assert.ok(out.endOfMonth.projected <= out.today.total);
  assert.deepEqual(out.spendable, { value: 50, basis: "endOfMonth" });
});

// ---------------------------------------------------------------------------------------------------------------------
// C · Cobros de un día frente al total del mes
// ---------------------------------------------------------------------------------------------------------------------

function incomeEventsCtx({ incomeFactor = 1, annualIncomeGrowth = 0, reales = {} } = {}) {
  const filas = [
    { id: "ing-a", label: "Ingreso A sintético", planned: 100, day: 8 },
    { id: "ing-b", label: "Ingreso B sintético", planned: 50, day: 22 },
  ];
  return sandbox(leer("app.js"), ["incomeEventsForMonth"], {
    state: { incomeFactor, annualIncomeGrowth },
    round2,
    planningSectionsForMonth: () => [{ name: "Ingresos sintéticos", rows: filas }],
    isPlanningRowDeleted: () => false,
    forwardPlanningInfo: (row) => ({ value: reales[row.id] ?? row.planned }),
    plannedValueForRow: (row) => row.planned,
    incomeTimingForRow: (row, month) => ({ day: row.day, date: `${month.key}-${String(row.day).padStart(2, "0")}`, label: String(row.day), source: "regla local", confidence: "rule", role: "" }),
    displayLabelForRow: (row) => row.label,
    seriesKeyForRow: (row) => `income|${row.id}`,
  });
}

test("C · regresión: dos cobros (100 el 8 y 50 el 22) dan dos fechas; el día 8 explica 100 de los 150 del mes", () => {
  const ctx = incomeEventsCtx();
  const eventos = ctx.incomeEventsForMonth({ key: "2027-04" }, 0);
  assert.deepEqual(plano(eventos.map((e) => [e.date, e.amount, e.serie])), [["2027-04-08", 100, "income|ing-a"], ["2027-04-22", 50, "income|ing-b"]]);
  const totalMes = eventos.reduce((s, e) => s + e.amount, 0);
  assert.equal(totalMes, 150, "igual al ingreso previsto del Plan (suma de `planned`) con factor 1, sin crecimiento ni reales");

  // La Agenda (ocurrencias) sobre las filas del motor diario de ese mes.
  const rows = eventos.map((e) => ({ date: e.date, total: 1000, events: [{ kind: "income", amount: e.amount, label: e.concept, serie: e.serie, confidence: e.confidence, source: e.source }], points: [{ total: 1000 - e.amount }, { total: 1000, beforeTotal: 1000 - e.amount }] }));
  const ventanaDia8 = Ocurrencias.build(rows, { today: "2027-04-08", dias: 7, floor: 0 });
  assert.equal(ventanaDia8.entra, 100, "con la ventana de 7 días desde el 8, solo entra el cobro del 8");
  const mesEntero = Ocurrencias.build(rows, { today: "2027-04-01", dias: 30, floor: 0 });
  assert.equal(mesEntero.entra, 150, "con todo el mes y las mismas hipótesis, cuadra con el total mensual");
  assert.deepEqual(mesEntero.items.map((i) => i.serie), ["income|ing-a", "income|ing-b"], "la serie (PV-2) permite conciliar partida a partida");

  // Plan: el reparto de «Sin asignar» usa como base el ingreso previsto del mes (150), no lo de un día.
  const plan = sandbox(leer("views/plan-v2.js"), ["planV2Destinos"], { round2, PLAN_V2_DESTINOS: [] });
  const destinos = plan.planV2Destinos({ expense: [{ sectionName: "Gasto sintético", planned: 60 }] }, 150, 90, 0);
  assert.deepEqual(plano(destinos.map((d) => [d.label, d.amount, d.pct])), [["Otros", 60, 40], ["Sin asignar", 90, 60]]);
});

test("C · contraejemplo: con un real anotado o con crecimiento, el total del motor deja de ser el `planned` del Plan, y se explica", () => {
  const conReal = incomeEventsCtx({ reales: { "ing-a": 90 } }).incomeEventsForMonth({ key: "2027-04" }, 0);
  assert.equal(conReal.reduce((s, e) => s + e.amount, 0), 140, "150 previsto − 10 de diferencia del real del día 8");
  const sinReales = incomeEventsCtx({ reales: { "ing-a": 90 } }).incomeEventsForMonth({ key: "2027-04" }, 0, { useActuals: false });
  assert.equal(sinReales.reduce((s, e) => s + e.amount, 0), 150, "con useActuals:false vuelve a ser el previsto");
  const conCrecimiento = incomeEventsCtx({ annualIncomeGrowth: 12 }).incomeEventsForMonth({ key: "2028-04" }, 12);
  assert.equal(round2(conCrecimiento.reduce((s, e) => s + e.amount, 0)), 168, "150 × 1,12 a doce meses vista");
});

test("C · contraejemplo: los traspasos y los importes de menos de 0,50 no entran en el total de la Agenda", () => {
  const rows = [{ date: "2027-04-08", total: 1000, events: [
    { kind: "income", amount: 100, label: "Cobro sintético", confidence: "rule" },
    { kind: "transfer", amount: 300, label: "Traspaso sintético" },
    { kind: "income", amount: 0.4, label: "Céntimos sintéticos" },
  ], points: [{ total: 900 }, { total: 1000 }, { total: 1000 }, { total: 1000 }] }];
  const out = Ocurrencias.build(rows, { today: "2027-04-01", dias: 30, floor: 0 });
  assert.equal(out.entra, 100);
  assert.equal(out.traspasos, 1);
  assert.equal(out.items.length, 1);
});

// ---------------------------------------------------------------------------------------------------------------------
// D · Reunificación: contrato, sustituto e hipótesis
// ---------------------------------------------------------------------------------------------------------------------

test("D · regresión: un contrato sin TAE y con cuota 0 se normaliza como suspendido y no entra en el camino a deuda cero", () => {
  const { contracts } = DebtContracts.normalizeContracts([{ id: "deuda-x", entity: "Entidad X", type: "Préstamo", currentPrincipal: 1000, currentPayment: 0 }]);
  assert.equal(contracts[0].paymentStatus, "suspended");
  assert.equal(contracts[0].currentPayment, 0);
  assert.equal(contracts[0].apr, null);
  assert.equal(typeof contracts[0].schemaVersion, "number", "solo hay versión del ESQUEMA, no del contrato");
  const camino = PayoffPath.project(contracts, { startMonthKey: "2027-01" });
  assert.deepEqual(camino.excluded.map((e) => [e.id, e.reason, e.suspended]), [["deuda-x", "sin-cuota-activa", true]]);
});

test("D · regresión: Deuda › Plan toma rótulo y tasa del resultado y la cuota del contrato vivo, enlazados solo por id", () => {
  const contratos = [{ id: "deuda-x", currentPrincipal: 1000, currentPayment: 0, paymentStatus: "suspended" }];
  const plan = { ok: true, recommended: { summary: {}, periods: [], result: { included: [{ id: "deuda-x", label: "Alias del resultado", aprPct: 7.5, payment: 120, payoffMonthKey: "2027-12" }] } }, baseline: {} };
  const m = DeudaPlan.modelo({ outlook: { libreDeDeuda: "2027-12", fuente: "plan-optimo" }, plan, contratos, hoy: "2027-01-15" });
  const fila = m.orden.filas[0];
  assert.equal(fila.label, "Alias del resultado", "el rótulo cambia al del resultado");
  assert.match(fila.detalle, /7,5 %/, "aparece la tasa del resultado");
  assert.doesNotMatch(fila.detalle, /\/mes/, "no aparece cuota: el contrato vivo tiene 0 y la del resultado (120) no se usa");
  assert.equal(m.esteMes.cuotas, 0, "las cuotas de este mes solo suman contratos activos");

  const tarjeta = DeudaContratos.tarjetas(contratos)[0];
  assert.equal(tarjeta.tae, null);
  assert.equal(tarjeta.cuota, 0);
  assert.equal(tarjeta.entidad, "Contrato", "sin entidad, la tarjeta no toma el alias del resultado");
});

test("D · contraejemplo: con el mismo id y contrato activo, la cuota mostrada es la contractual aunque el resultado diga otra", () => {
  const contratos = [{ id: "deuda-y", currentPrincipal: 1000, currentPayment: 80, paymentStatus: "active", apr: 9 }];
  const plan = { ok: true, recommended: { summary: {}, periods: [], result: { included: [{ id: "deuda-y", label: "Deuda Y", aprPct: 9, payment: 999, payoffMonthKey: "2028-02" }] } }, baseline: {} };
  const m = DeudaPlan.modelo({ outlook: { libreDeDeuda: "2028-02", fuente: "plan-optimo" }, plan, contratos, hoy: "2027-01-15" });
  assert.match(m.orden.filas[0].detalle, /80 €\/mes/);
  assert.doesNotMatch(m.orden.filas[0].detalle, /999/);
  // Un id distinto no se enlaza por nombre: la fila no hereda nada del contrato.
  const otro = DeudaPlan.modelo({ outlook: { libreDeDeuda: "2028-02", fuente: "plan-optimo" }, plan: { ...plan, recommended: { ...plan.recommended, result: { included: [{ id: "deuda-z", label: "Deuda Y", aprPct: 9, payoffMonthKey: "2028-02" }] } } }, contratos, hoy: "2027-01-15" });
  assert.doesNotMatch(otro.orden.filas[0].detalle, /\/mes/);
});

test("D · regresión: la simulación de reunificación enlaza origen y sustituto por id, sin versión, y los motores excluyen los originales", () => {
  const base = (id) => ({ id, paymentStatus: "active", currentPrincipal: 1000, currentPayment: 50, apr: 10, remainingInstallments: 24, closedByDecisionId: null });
  const r = ScenarioEngine.resolveDecisiones([{ id: "dsint", tipo: "reunificacion", activa: true, orden: 0, params: { deudaIds: ["a", "b"], nuevoPrincipal: 2000, nuevoTIN: 0.07, nuevaCuota: 90, nuevoPlazo: 30 } }], { debtContracts: [base("a"), base("b")] });
  const byId = new Map(r.debtStateFinal.map((c) => [c.id, c]));
  assert.equal(byId.get("a").reunifiedInto, "reunificada-dsint");
  assert.deepEqual(byId.get("reunificada-dsint").componentIds, ["a", "b"]);
  assert.equal(byId.get("reunificada-dsint").__synthetic, true, "el sustituto es una hipótesis, no un contrato");
  assert.equal("version" in byId.get("reunificada-dsint"), false, "no existe versión de contrato con la que enlazar");

  const ui = sandbox(leer("escenarios-ui.js"), ["escenarioMotorDebtOptions"], { canonicalDebtContractRows: () => [
    { id: "a", paymentStatus: "reunified", currentPrincipal: 1000 },
    { id: "b", paymentStatus: "settled", currentPrincipal: 0 },
    { id: "c", paymentStatus: "suspended", currentPrincipal: 500 },
  ] });
  assert.deepEqual(plano(ui.escenarioMotorDebtOptions().map((c) => c.id)), ["c"]);
});

// ---------------------------------------------------------------------------------------------------------------------
// E · Mes bloqueado, firmado y comparable
// ---------------------------------------------------------------------------------------------------------------------

function cierreCtx({ hoy, monthClosures = [] }) {
  return sandbox(leer("app.js"), ["isClosedMonthKey", "isSignedClosedMonthKey"], {
    window: { FinanceCanonicalE5: E5, FinanceCanonicalMonthCloseBalances: CloseBalances },
    monthClosures,
    isoLocalDate: () => hoy,
    openMonthCutoffKey: () => hoy.slice(0, 7),
  });
}

const firma = (monthKey, at) => ({ id: `close-${monthKey}`, monthKey, status: "closed", operation: "month-close", occurredAt: at, closedAt: at });

test("E · regresión: un mes antiguo sin operación está bloqueado por fecha pero no firmado", () => {
  const ctx = cierreCtx({ hoy: "2027-03-19" });
  assert.equal(ctx.isClosedMonthKey("2027-01"), true);
  assert.equal(ctx.isSignedClosedMonthKey("2027-01"), false);
  assert.equal(ctx.isClosedMonthKey("2027-03"), false, "el mes en curso está abierto");
});

test("E · regresión: gracia del 1 al 3 y reapertura", () => {
  const enGracia = cierreCtx({ hoy: "2027-03-02" });
  assert.equal(enGracia.isClosedMonthKey("2027-02"), false, "del 1 al 3 el mes que acaba sigue abierto");
  assert.equal(cierreCtx({ hoy: "2027-03-04" }).isClosedMonthKey("2027-02"), true, "el día 4 queda bloqueado por fecha");
  const firmadoEnGracia = cierreCtx({ hoy: "2027-03-02", monthClosures: [firma("2027-02", "2027-03-01T10:00:00Z")] });
  assert.equal(firmadoEnGracia.isClosedMonthKey("2027-02"), true, "la firma manda sobre la gracia");
  assert.equal(firmadoEnGracia.isSignedClosedMonthKey("2027-02"), true);
  const reabierto = E5.reopenMonth({ monthClosures: [firma("2027-01", "2027-02-02T10:00:00Z")] }, "2027-01", { id: "re-1", reopenedAt: "2027-02-10T10:00:00Z", reason: "Corrección sintética" });
  const ctx = cierreCtx({ hoy: "2027-03-19", monthClosures: reabierto.monthClosures });
  assert.equal(ctx.isClosedMonthKey("2027-01"), false, "reabierto: ni bloqueado por fecha ni firmado, aunque sea antiguo");
  assert.equal(ctx.isSignedClosedMonthKey("2027-01"), false);
});

function fotoManual(monthKey) {
  const totals = Array.from({ length: 20 }, () => 1000);
  return { key: `${monthKey}|d15`, monthKey, slot: "d15", date: `${monthKey}-15`, totals, closing: 1000, balanceMode: "manual", balanceDate: `${monthKey}-15`, frozenAt: "" };
}

test("E · regresión: la comparabilidad del backtest no depende de la firma", () => {
  const store = { freezes: { "2027-01|d15": fotoManual("2027-01"), "2027-02|d15": fotoManual("2027-02") } };
  const closes = { months: {
    "2027-01": { date: "2027-01-31", mode: "auto", accounts: { caixabank: 600, mediolanum: 300 } },
    "2027-02": { date: "2027-02-28", mode: "manual", accounts: { caixabank: 600, mediolanum: 300 } },
  } };
  const { rows } = Backtest.compare({ store, closes });
  assert.deepEqual(rows.map((r) => [r.monthKey, r.status, r.error]), [["2027-01", "calculado", null], ["2027-02", "comparable", 100]]);
  // Enero, firmado, queda excluido de la precisión; la exclusión no toca la firma.
  const ctx = cierreCtx({ hoy: "2027-03-19", monthClosures: [firma("2027-01", "2027-02-02T10:00:00Z")] });
  assert.equal(ctx.isSignedClosedMonthKey("2027-01"), true);
  // Febrero, sin firmar, sí es comparable: la medición se lee de los saldos de cierre, no de la firma.
  assert.equal(ctx.isSignedClosedMonthKey("2027-02"), false);
});

test("E · contraejemplo: firma sin saldos de cierre queda pendiente en el backtest (ni comparable ni excluida)", () => {
  const store = { freezes: { "2027-01|d15": fotoManual("2027-01") } };
  const out = Backtest.evaluate({ store, closes: { months: {} }, today: "2027-03-19" });
  assert.equal(out.rows.length, 0);
  assert.equal(out.excluded.length, 0);
  assert.deepEqual(out.pending.map((p) => p.monthKey), ["2027-01"]);
  const ctx = cierreCtx({ hoy: "2027-03-19", monthClosures: [firma("2027-01", "2027-02-02T10:00:00Z")] });
  assert.equal(ctx.isSignedClosedMonthKey("2027-01"), true);
});
