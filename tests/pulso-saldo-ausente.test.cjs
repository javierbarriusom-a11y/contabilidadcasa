const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { codigoApp } = require("./helpers/codigo-app.cjs");

// H9 en la interfaz (docs/PULSO_SALDO_AUSENTE_2026-12-20.md): la lectura del Pulso de saldos (accountBalancesForPulse,
// registrar-ui.js) conserva la AUSENCIA de un saldo declarado en «Real manual» (null, vacío, espacios o no finito → «Sin
// saldo», o el extracto si lo hay), mantiene un 0 escrito como 0 y no presenta como declarado el reparto calculado de
// «Auto por fecha». accountBalancesFromState (cálculo compartido) no cambia. Solo lee: ni el estado ni el almacenamiento se
// tocan. Datos sintéticos.

const pulse = require("../canonical-balance-pulse.js");
const app = codigoApp();
const plain = (value) => JSON.parse(JSON.stringify(value));

function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf("\n}\n", start) + 2);
}

const FUENTE = ["round2", "accountBalancesFromState", "accountBalancesForPulse", "balancePulseAccounts"].map((name) => extractFunction(app, name)).join("\n");
const HOY = "2026-12-16";
const DECLARADO = "2026-12-10";

/** Ejecuta la lectura con un estado sintético; sin localStorage en el contexto (una escritura reventaría). */
function pulso(state, transactions = []) {
  const antes = JSON.stringify(state);
  const context = {
    FinanceCanonicalBalancePulse: pulse,
    state,
    baseData: { transactions, sourceBalances: { caixaBalance: 7000, mediolanumBalance: 2000, totalBalance: 9000 } },
    baseAccountBalances: () => ({ caixa: 7000, mediolanum: 2000, total: 9000 }),
    canonicalDailyEngineRuns: { active: { rows: [] } },
    isoLocalDate: () => HOY,
  };
  context.globalThis = context;
  vm.runInNewContext(`${FUENTE}\nthis.lectura = accountBalancesForPulse();\nthis.cuentas = balancePulseAccounts();`, context);
  assert.equal(JSON.stringify(state), antes, "consultar el pulso no cambia el estado");
  return { lectura: plain(context.lectura), known: Object.fromEntries(context.cuentas.map((c) => [c.id, plain(c.known)])) };
}

const manual = (caixa, mediolanum, extra = {}) => ({ balanceMode: "manual", balanceDate: DECLARADO, initialCash: 3000, caixaBalance: caixa, mediolanumBalance: mediolanum, ...extra });
const NINGUNO = { value: null, date: "", source: "ninguno" };
const declarado = (value) => ({ value, date: DECLARADO, source: "declarado" });

test("manual: una sola cuenta ausente → «Sin saldo» en esa, la otra con su importe (sin deducirla de total − otra)", () => {
  const { lectura, known } = pulso(manual(null, 500));
  assert.deepEqual(lectura, { caixa: null, mediolanum: 500, estimado: false });
  assert.deepEqual(known.caixa, NINGUNO, "no 2.500 (3.000 − 500) ni 0");
  assert.deepEqual(known.mediolanum, declarado(500));
});

for (const [nombre, raw] of [["undefined", undefined], ["cadena vacía", ""], ["espacios", "  "], ["NaN", NaN], ["texto", "abc"], ["Infinity", Infinity]]) {
  test(`manual: ${nombre} es ausente, no 0`, () => {
    const { lectura, known } = pulso(manual(raw, 500));
    assert.equal(lectura.caixa, null);
    assert.deepEqual(known.caixa, NINGUNO);
  });
}

test("manual: ausente + extracto → el extracto (sea más antiguo, igual o más reciente que la fecha de los saldos)", () => {
  for (const fecha of ["2026-12-01", DECLARADO, "2026-12-14"]) {
    const { known } = pulso(manual(null, 500), [{ date: fecha, amount: -10, balance: 321.45, account: "CaixaBank" }]);
    assert.deepEqual(known.caixa, { value: 321.45, date: fecha, source: "extracto" }, fecha);
  }
});

test("manual: un 0 escrito es 0 declarado (también «0» en texto), no «Sin saldo»", () => {
  assert.deepEqual(pulso(manual(0, 500)).known.caixa, declarado(0));
  assert.deepEqual(pulso(manual("0", 500)).known.caixa, declarado(0));
  assert.deepEqual(pulso(manual(-15.2, 0)).known, { caixa: declarado(-15.2), mediolanum: declarado(0) });
});

test("manual: a igual fecha declarado y extracto, gana el declarado (regla vigente de knownBalance); más reciente, el extracto", () => {
  const igual = [{ date: DECLARADO, amount: -10, balance: 90, account: "CaixaBank" }];
  assert.deepEqual(pulso(manual(100, 500), igual).known.caixa, declarado(100));
  const despues = [{ date: "2026-12-12", amount: -10, balance: 90, account: "CaixaBank" }];
  assert.deepEqual(pulso(manual(100, 500), despues).known.caixa, { value: 90, date: "2026-12-12", source: "extracto" });
});

test("manual: las dos ausentes → «Sin saldo» en las dos (no los saldos de la base de datos)", () => {
  assert.deepEqual(pulso(manual(null, null, { initialCash: null })).known, { caixa: NINGUNO, mediolanum: NINGUNO });
});

test("auto: el reparto del plan va como estimado, sin fecha, nunca «declarado»; con extracto, el extracto", () => {
  const auto = { balanceMode: "auto", balanceDate: HOY, initialCash: 3000, caixaBalance: 2500, mediolanumBalance: 500 };
  const { lectura, known } = pulso(auto);
  assert.deepEqual(lectura, { caixa: 2500, mediolanum: 500, total: 3000, estimado: true });
  assert.deepEqual(known, { caixa: { value: 2500, date: "", source: "estimado" }, mediolanum: { value: 500, date: "", source: "estimado" } });
  const conExtracto = pulso(auto, [{ date: "2026-12-01", amount: -1, balance: 77, account: "Mediolanum" }]).known;
  assert.deepEqual(conExtracto.mediolanum, { value: 77, date: "2026-12-01", source: "extracto" });
  assert.equal(conExtracto.caixa.source, "estimado");
});

test("el cálculo compartido no cambia: accountBalancesFromState sigue dando números (el resto de la app lo usa así)", () => {
  const context = { state: manual(null, 500), baseAccountBalances: () => ({ caixa: 7000, mediolanum: 2000, total: 9000 }) };
  vm.runInNewContext(`${extractFunction(app, "round2")}\n${extractFunction(app, "accountBalancesFromState")}\nthis.r = accountBalancesFromState();`, context);
  assert.deepEqual(plain(context.r), { caixa: 0, mediolanum: 500, total: 500 }, "Number(null) = 0: el comportamiento compartido de siempre");
  assert.match(extractFunction(app, "balancePulseAccounts"), /accountBalancesForPulse\(\)/, "el pulso usa su propia lectura");
  assert.doesNotMatch(extractFunction(app, "accountBalancesForPulse"), /storage|saveBalanceSettings|setStateAccountBalances|state\.\w+\s*=[^=]/, "la lectura no escribe");
});

test("H9 sin registrar-ui conserva ausencias, cero y estimaciones incluso con extracto", () => {
  for (const mode of ["manual", "auto"]) {
    const context = {
      state: { ...manual(null, 0), balanceMode: mode },
      baseData: { transactions: [] }, FinanceCanonicalBalancePulse: pulse,
      canonicalDailyEngineRuns: {}, isoLocalDate: () => HOY,
      accountBalancesFromState: () => ({ caixa: 500, mediolanum: 0 }),
    };
    vm.runInNewContext(extractFunction(app, "balancePulseAccounts"), context);
    const sources = () => plain(context.balancePulseAccounts().map((c) => c.known.source));
    assert.deepEqual(sources(), mode === "auto" ? ["estimado", "estimado"] : ["ninguno", "declarado"]);
    context.baseData.transactions = [{ date: "2026-12-01", amount: 1, balance: 99, account: "CaixaBank" }];
    assert.equal(sources()[0], "extracto");
  }
});
