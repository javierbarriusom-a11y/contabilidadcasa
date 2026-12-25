"use strict";
// 24/12/2026 · Plan › Ahorro y objetivos: cuánto colchón hay, cuánto falta y cuándo se llegaría, con la misma medida que Hoy. Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const contrato = require("../canonical-forecast-contract.js");
const src = fs.readFileSync(path.join(__dirname, "..", "views", "plan-v2.js"), "utf8");
const funciones = src.slice(src.indexOf("/** El colchón con la misma medida que Hoy"));
const numero = (v) => `${Math.round(v).toLocaleString("es-ES", { useGrouping: "always" })} €`;

// Reserva operativa 500 y pagos de 1.000 al mes: la reserva es 1.500 y el objetivo de 3 meses, 3.000. Hacen falta 4.500 en las cuentas.
function montar(liquideces, { hoy = 2000, pagos = [], puestos = {}, objetivoMeses = 3, meses } = {}) {
  const rows = liquideces.map((totalLiquidity, i) => ({ totalLiquidity, outflowsBeforeSaving: pagos[i] ?? 1000, detailMonthKey: `2027-${String(i + 1).padStart(2, "0")}` }));
  const c = {
    emergencyFundTarget: 3000, emergencyFundGap: Math.max(0, 3000 - (hoy - 1500)), currentCushionAmount: hoy - 1500, currentCoverage: meses ?? (hoy - 1500) / 1000,
    values: { emergencyBufferMonths: objetivoMeses }, protectedReserve: 1500, operationalMonthlyTotal: 900, debtServiceMonthlyTotal: 100,
  };
  const { modelo, html } = new Function("savingsPlanCalculations", "canonicalEngineRuns", "agentCaixaFloor", "globalThis", "money", "escapeHtml", "coverageMonthsText", "savingsPlanOverrides", "savingsPlanBaseValue",
    `${funciones}; return { modelo: planColchonModel, html: planColchonHtml };`)(
    () => c, { active: { rows } }, () => 500, { FinanceCanonicalForecastContract: contrato }, numero, (t) => String(t), (v) => String(v).replace(".", ","), () => puestos, () => 900);
  return { m: modelo(), html: html(modelo()) };
}

test("dice cuánto hay, cuánto falta y el primer mes en que la previsión llega al objetivo", () => {
  const { m, html } = montar([3000, 4499, 4500, 6000, 7000]);
  assert.deepEqual([m.tiene, m.falta, m.llega, m.baja], [500, 2500, "2027-03", ""]);
  assert.match(html, /Tenéis<\/dt><dd>500 €<\/dd><dd>0,5 meses/);
  assert.match(html, /Os falta<\/dt><dd>2\.500 €/);
  assert.match(html, /llegaríais en marzo de 2027\./);
});

test("si después vuelve a bajar, lo dice", () => {
  assert.match(montar([3000, 4600, 4000, 5000, 5000]).html, /llegaríais en febrero de 2027\. Volvería a bajar del objetivo en marzo de 2027\./);
});

test("si no llega en toda la previsión, no inventa una fecha; el último mes no cuenta porque no se saben los pagos siguientes", () => {
  const { m, html } = montar([3000, 3500, 4000, 4400]);
  assert.equal(m.llega, "");
  assert.match(html, /no llegaríais: termina en marzo de 2027/);
});

test("con el objetivo ya cubierto lo dice, y avisa si la previsión baja de él", () => {
  assert.match(montar([5000, 5000, 5000], { hoy: 5000 }).html, /Ya tenéis el colchón que buscáis\.</);
  assert.match(montar([5000, 4000, 5000, 5000], { hoy: 5000 }).html, /bajaría del objetivo en febrero de 2027/);
});

test("por debajo de la reserva no enseña un «tenéis» negativo; sin pagos no pinta nada", () => {
  const { html } = montar([3000, 4600, 5000], { hoy: 1200 });
  assert.match(html, /Por debajo de la reserva<\/dt><dd>300 €/);
  assert.doesNotMatch(html, /Tenéis<|-\d/);
  const vacio = new Function(`${funciones}; return planColchonHtml;`)();
  assert.equal(vacio({ pagos: 0 }), "");
});

test("la reserva de cada mes es la de los pagos del mes siguiente, no la de hoy", () => {
  // En febrero hay 4.600 €, pero en marzo se pagan 2.000: la reserva sube a 2.500 y no llega a 3.000 hasta abril.
  assert.equal(montar([3000, 4600, 4600, 4600, 4600], { pagos: [1000, 1000, 2000, 1000, 1000] }).m.llega, "2027-03");
});

test("cada cifra en su sitio: objetivo, lo que falta, reserva y pagos con las cuotas", () => {
  const { html } = montar([3000, 4600, 5000]);
  assert.match(html, /Objetivo<\/dt><dd>3\.000 €<\/dd><dd>3 meses/);
  assert.match(html, /reserva protegida \(1\.500 €\)/);
  assert.match(html, /Cada mes de colchón son 1\.000 €: lo que pagáis al mes de media/);
});

test("justo en el objetivo ya se tiene; a falta de poco no dice que faltan 0 €", () => {
  assert.equal(montar([5000, 5000, 5000], { hoy: 4500 }).m.yaLlega, true);
  assert.match(montar([5000, 5000, 5000], { hoy: 4480 }).html, /Os falta<\/dt><dd>menos de 50 €/);
  assert.match(montar([5000, 5000, 5000], { hoy: 4480, meses: 3 }).html, /casi 3 meses/);
});

test("un gasto puesto a mano se dice, con lo detectado y la salida; sin él no aparece", () => {
  const { html } = montar([3000, 4600, 5000], { puestos: { variableSpendTarget: 5000, cashTargetPct: 5 } });
  assert.match(html, /un gasto variable de 5\.000 € al mes puesto a mano \(lo detectado son 900 €\)/);
  assert.match(html, /data-plan-colchon-detectado/);
  assert.doesNotMatch(html, /lo que pagáis al mes de media/);
  assert.doesNotMatch(montar([3000, 4600, 5000]).html, /a mano/);
});

test("sin objetivo de meses lo dice y deja cambiarlo", () => {
  assert.match(montar([3000, 4600, 5000], { objetivoMeses: 0 }).html, /No habéis puesto cuántos meses[^]*data-plan-colchon-cambiar/);
});
