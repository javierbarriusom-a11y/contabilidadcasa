"use strict";
// N131 · «Lo que más pesa en vuestro punto más bajo» (11/12/2026): bajo demanda, en seco, solo con ?v3=1.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vista = fs.readFileSync(path.join(__dirname, "..", "views/prevision-v2.js"), "utf8");
const fn = (nombre) => { const i = vista.indexOf(`function ${nombre}(`); assert.ok(i >= 0, nombre); return vista.slice(i, vista.indexOf("\n}\n", i)); };

test("solo con ?v3=1 y con ejecución diaria; no calcula al pintar", () => {
  assert.match(fn("previsionV2PesoHtml"), /if \(!previsionV2V3\(\) \|\| typeof canonicalDailyEngineRuns === "undefined" \|\| !canonicalDailyEngineRuns\.active\?\.rows\?\.length\) return "";/);
  assert.doesNotMatch(fn("previsionV2PesoHtml"), /previsionV2VistaSimular|previsionV2PesoPaso/);
  assert.match(fn("previsionV2PesoClick"), /setTimeout\(\(\) => previsionV2PesoPaso\(/);
});

test("candidatas: sin variable medido, asignaciones personales ni deuda; las 15 mayores", () => {
  const f = fn("previsionV2PesoCandidatas");
  assert.match(f, /!isVariableOperationalRow\(row\)/);
  assert.match(f, /!row\.personalAllowance/);
  assert.match(f, /financ/);
  assert.match(f, /\.slice\(0, PREVISION_V2_PESO_MAX\)/);
  assert.match(vista, /const PREVISION_V2_PESO_MAX = 15;/);
});

test("cada partida se simula con la misma simulación en seco de N75 y el mismo cambio que aplicaría «Ajustar»", () => {
  const f = fn("previsionV2PesoPaso");
  assert.match(f, /previsionV2AjusteCambios\(\{ key: item\.key, kind: "expense", delta \}/);
  assert.match(f, /previsionV2VistaSimular\(cambios, today\)/);
  assert.doesNotMatch(f, /seriesOverrides\[|saveSeriesOverrides/);
  assert.match(f, /if \(previsionV2Peso\.cancelar \|\| previsionV2Peso\.key !== key\) return;/);
});

test("el resultado se enseña como orden de peso, con cancelar y con «Ajustar» por el flujo de siempre", () => {
  const f = fn("previsionV2PesoHtml");
  assert.match(f, /data-prevision-peso-cancelar/);
  assert.match(f, /orden de peso, no un consejo/);
  assert.match(f, /data-prevision-v2-ajustar="\$\{escapeHtml\(fila\.key\)\}" data-kind="expense"/);
  assert.match(f, /\.slice\(0, 5\)/);
  assert.match(f, /Ninguna partida pesa más de \$\{money\(PREVISION_V2_PESO_MINIMO\)\}/);
});

test("el «Qué ocurrirá» de «Ajustar» sale en la sección desde la que se pidió, no en las dos", () => {
  assert.match(fn("previsionV2AjusteClick"), /previsionV2AjusteEnPeso = Boolean\(pedir\.closest\("\[data-prevision-peso-seccion\]"\)\);/);
  assert.match(vista, /\$\{previsionV2AjusteEnPeso \? "" : previsionV2AjusteHtml\(c\)\}/);
  assert.match(vista, /if \(previsionV2PesoClick\(event\)\) return;/);
});
