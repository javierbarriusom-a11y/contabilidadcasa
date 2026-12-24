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
function montar(liquideces, { hoy = 2000 } = {}) {
  const rows = liquideces.map((totalLiquidity, i) => ({ totalLiquidity, outflowsBeforeSaving: 1000, detailMonthKey: `2027-${String(i + 1).padStart(2, "0")}` }));
  const c = {
    emergencyFundTarget: 3000, emergencyFundGap: Math.max(0, 3000 - (hoy - 1500)), currentCushionAmount: hoy - 1500, currentCoverage: (hoy - 1500) / 1000,
    values: { emergencyBufferMonths: 3 }, protectedReserve: 1500, operationalMonthlyTotal: 900, debtServiceMonthlyTotal: 100,
  };
  const { modelo, html } = new Function("savingsPlanCalculations", "canonicalEngineRuns", "agentCaixaFloor", "globalThis", "money", "escapeHtml", "coverageMonthsText",
    `${funciones}; return { modelo: planColchonModel, html: planColchonHtml };`)(
    () => c, { active: { rows } }, () => 500, { FinanceCanonicalForecastContract: contrato }, numero, (t) => String(t), (v) => String(v).replace(".", ","));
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
  assert.match(html, /no llegaríais antes de marzo de 2027/);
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
  assert.equal(vacio({ objetivo: 0, pagos: 0 }), "");
});
