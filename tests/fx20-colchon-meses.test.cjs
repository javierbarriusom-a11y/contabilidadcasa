// FX-20 · el colchón en meses en la tabla de impacto de la Previsión nueva (contrato FX-01 `colchon-meses`). Cifras INVENTADAS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const C = require("../canonical-forecast-contract.js");
const leer = (fichero) => fs.readFileSync(path.join(__dirname, "..", fichero), "utf8");

test("FX-20 · colchón en meses: liquidez ÷ gasto corriente medio, con una décima", () => {
  assert.equal(C.cushionMonths(5600, 4250), 1.3);
  assert.equal(C.cushionMonths(2500, 4250), 0.6);
  assert.equal(C.cushionMonths(12750, 4250), 3);
  assert.equal(C.cushionMonths(-850, 4250), -0.2, "en negativo, el colchón es negativo");
  assert.equal(C.cushionMonths(-10, 4250), 0, "sin −0");
  // Sin gasto o sin liquidez no hay nada que medir: no se inventa una cifra.
  assert.equal(C.cushionMonths(5600, 0), null);
  assert.equal(C.cushionMonths(5600, null), null);
  assert.equal(C.cushionMonths(null, 4250), null);
  assert.equal(C.cushionMonths(undefined, 4250), null);
});

test("FX-20 · el contrato dice cómo se calcula (N118: sobre la reserva protegida), y es la fórmula de toda la app", () => {
  const metric = C.METRICS.find((item) => item.id === "colchon-meses");
  assert.match(metric.definition, /por encima de la reserva protegida/);
  assert.match(metric.definition, /media de los 12 primeros meses/);
  assert.match(metric.definition, /única medida de colchón/);
  // La misma función que Análisis, Escenarios, Previsión y Hoy: nadie divide por su cuenta.
  assert.match(leer("escenarios-ui.js"), /cushionMonthsAt\(series, series\.length - 1, typeof agentCaixaFloor === "function" \? agentCaixaFloor\(\) : 0\)/);
  assert.match(leer("app.js"), /FinanceCanonicalForecastContract\.cushionMonthsAt\(simRows, index, agentCaixaFloor\(\)\)/);
  assert.match(leer("app.js"), /FinanceCanonicalForecastContract\.cushionToday\(/);
});

test("FX-20 · cableado: la fila del colchón en el punto más bajo, con la reserva y lo que se paga al mes en los dos lados y el objetivo de Ajustes", () => {
  const vista = leer("views/prevision-v2.js");
  assert.match(vista, /contract\.monthlyObligations\?\.\(filasMotor\)/);
  assert.match(vista, /cushionMonthsAtDate\?\.\(filasMotor, c\.baseLow\.date, c\.baseLow\.value, sueloReserva\)/);
  assert.match(vista, /cushionMonthsAtDate\?\.\(filasMotor, c\.low\.date, c\.low\.value, sueloReserva\)/);
  assert.match(vista, /"Colchón en el punto más bajo \(meses\)"/);
  // La diferencia es la resta de lo que se ve, en décimas.
  assert.match(vista, /Math\.round\(\(colchonPrueba - colchonPlan\) \* 10\) \/ 10/);
  // D-N90 (c), 10/12/2026: la frase ya NO compara el margen de liquidez con el objetivo de colchón de Ajustes (es de ahorro separado).
  assert.doesNotMatch(vista, /colchonPlan >= objetivo && colchonPrueba < objetivo/);
  assert.doesNotMatch(vista, /por debajo de vuestro objetivo/);
});
