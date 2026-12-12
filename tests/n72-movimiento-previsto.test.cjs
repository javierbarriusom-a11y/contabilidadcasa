"use strict";
// N72 / N128 (12/12/2026) · «+ Movimiento previsto»: una partida de un solo mes con vista previa del suelo, solo con ?v3=1.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vista = fs.readFileSync(path.join(__dirname, "..", "views/prevision-v2.js"), "utf8");
const fn = (nombre) => { const i = vista.indexOf(`function ${nombre}(`); assert.ok(i >= 0, nombre); return vista.slice(i, vista.indexOf("\n}\n", i)); };

test("solo con ?v3=1 y sin modelo nuevo: crea la misma partida de un mes que «+ Partida» de Registrar", () => {
  assert.match(fn("previsionV2PuntualHtml"), /if \(!previsionV2V3\(\)\) return "";/);
  const f = fn("previsionV2PuntualFila");
  assert.match(f, /custom: true, kind, sectionName: kind === "income" \? "INGRESOS" : "GASTOS FIJOS", label, monthKey: mes\.key, plannedValue: round2\(monto\)/);
});

test("valida antes de enseñar nada: concepto, importe, fecha de hoy en adelante, dentro del plan y mes no cerrado", () => {
  const f = fn("previsionV2PuntualFila");
  ["Poned un concepto", "Poned un importe mayor que cero", "Elegid una fecha de hoy en adelante", "cae fuera del plan", "está cerrado"].forEach((t) => assert.ok(f.includes(t), t));
});

test("la vista previa pone la partida solo durante el cálculo y la quita en el finally", () => {
  const sim = fn("previsionV2VistaSimular");
  assert.match(sim, /filas\.forEach\(\(fila\) => customPlanningRows\.push\(fila\)\)/);
  assert.match(sim, /finally \{[\s\S]*customPlanningRows\.splice\(i, 1\)/);
  assert.match(fn("previsionV2VistaPrevia"), /filas:\$\{filas\.map/, "la caché distingue las filas");
});

test("aplicar usa el segundo toque común si baja del suelo, guarda la partida y su día de cargo, y se deshace", () => {
  const c = fn("previsionV2PuntualClick");
  assert.match(c, /previsionV2VistaPideConfirmar\(previsionV2VistaPrevia\(\[\], today, \{ sincrono: true, dias, filas: \[p\.fila\] \}\)\.estado\)/);
  assert.match(c, /customPlanningRows\.push\(p\.fila\);\s*saveCustomPlanningRows\(\);/);
  assert.match(c, /saveChargeDays\(\[\[`expense\|\$\{p\.fila\.id\}`, String\(p\.dia\), "declarado"\]\]/);
  assert.match(c, /customPlanningRows\.splice\(i, 1\)/);
  assert.match(c, /saveChargeDays\(\[\[`expense\|\$\{p\.hecho\.id\}`, ""/, "deshacer quita también el día de cargo");
  assert.match(vista, /if \(previsionV2PuntualClick\(event\)\) return;/);
  assert.match(vista, /\$\{previsionV2PuntualHtml\(today\)\}/);
});
