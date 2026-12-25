"use strict";
// Auditoría Impeccable 9/12/2026, hallazgos de producto F2, F3 y F4 (solo copy y CSS, ningún cálculo cambia).
//   F2  Hoy dice «construir colchón» y Deuda › Ruta manda lo de más a la deuda: miden cosas distintas y no lo decían.
//   F3  «Suelo», «reserva operativa», «reserva protegida» y «colchón» sin relación explicada.
//   F4  Hoy en el móvil: la cifra protagonista bajo el botón flotante y tres botones verdes a la vez.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const QueEs = require("../views/que-es.js");
const css = read("tema-v2.css");
const html = read("index.html");
const app = read("app.js");

test("F3 · cada término dice qué es y en qué se diferencia, con lo que calcula el código", () => {
  const { suelo, reserva, colchon } = QueEs.TERMINOS;
  // suelo: todas las cuentas; no es la reserva.
  assert.match(suelo, /sumando todas vuestras cuentas/);
  assert.match(suelo, /No es la reserva protegida\.$/);
  // reserva protegida = reserva operativa + pagos del mes siguiente (canonical-decisions.js transferForMonth).
  assert.match(reserva, /reserva operativa de Ajustes/);
  assert.match(reserva, /pagos del mes siguiente/);
  assert.match(read("canonical-decisions.js"), /requiredReserve = round2\(reserveFloor \+ \(protectNextMonth \? nextMonthOutflows : 0\)\)/);
  assert.match(read("canonical-savings-agent.js"), /return round2\(caixaFloor \+ Math\.max\(0, Number\(next\.outflowsBeforeSaving \|\| 0\)\)\)/);
  // colchón = meses, una sola medida (N118, 10/12/2026): lo que queda sobre la reserva protegida entre lo que se paga al mes.
  assert.match(colchon, /meses de lo que pagáis al mes \(gasto y cuotas de deuda\)/);
  assert.match(colchon, /por encima de la reserva protegida/);
  assert.match(colchon, /misma medida en toda la app/);
  assert.match(read("canonical-forecast-contract.js"), /cushionMonthsOverReserve/);
  assert.match(app, /const currentCoverage = totalSpendTarget \? cushion\.months : 0;/, "Hoy mide lo mismo que la Previsión");
});

test("F3 · en Ajustes la reserva operativa y el suelo dicen cómo se relacionan, y «colchón» ya no son euros", () => {
  assert.match(html, /El mínimo que no quieres tocar en la cuenta corriente[^<]*Sobre él, Hoy suma los pagos previstos del mes siguiente y lo llama «reserva protegida»/);
  assert.match(html, /el suelo cuenta las dos cuentas; la reserva operativa, solo la corriente/);
  assert.match(html, /Primero la reserva protegida: lo de más se queda en la cuenta hasta llegar a ella/);
  assert.doesNotMatch(html, /El colchón que no quieres tocar/);
  assert.doesNotMatch(html, /Primero el colchón: lo de más/);
});

test("F3 · Deuda › Ruta llama reserva a los euros y no «colchón»", () => {
  const sinComentarios = (t) => t.replace(/^\s*\/\/.*$/gm, "");
  const vista = sinComentarios(read("views/deuda-plan-v2.js"));
  const camino = sinComentarios(read("camino-deuda-ui.js"));
  assert.match(vista, /Primero, la reserva protegida: os faltan/);
  assert.match(vista, /grupo\("colchon", "Reserva protegida primero"\)/);
  assert.doesNotMatch(vista, /Primero, el colchón|para el colchón\.|grupo\("colchon", "Colchón primero"\)/);
  assert.match(camino, /no hay reserva que reconstruir primero/);
  assert.match(camino, /se queda en la cuenta \$\{cuando\}\$\{reparto\}/);
  assert.doesNotMatch(camino, /se queda en el colchón|no hay colchón que reconstruir/);
});

test("F2 · la tarjeta de Hoy dice qué dinero cuenta", () => {
  assert.match(app, /Colchón: \$\{savings\.currentCoverage >= savings\.values\.emergencyBufferMonths \? "casi " : ""\}\$\{Number\(savings\.currentCoverage\)[^`]*meses de lo que pagáis al mes por encima de la reserva protegida, frente a un objetivo de \$\{savings\.values\.emergencyBufferMonths\}\.`/, "sin importe de ahorro recomendado desde el 24/12/2026: era todo el margen del mes");
  assert.doesNotMatch(app, /Cobertura actual \$\{/);
  assert.match(app, /title: "Construir colchón antes de acelerar"/, "el título se queda: lo marca «¿Qué es esto?»");
});

test("F4 · Hoy en el móvil: un solo botón verde (el flotante), «Primeros pasos» en lo esencial y las pestañas en una fila", () => {
  const inicio = css.indexOf("Hoy en el móvil · auditoría de diseño 9/12/2026");
  assert.ok(inicio > css.indexOf("Campos de formulario · auditoría de diseño 9/12/2026"), "el bloque va al final");
  const bloque = css.slice(inicio);
  const movil = bloque.slice(bloque.indexOf("@media (max-width: 860px) {"));
  assert.ok(movil.startsWith("@media (max-width: 860px) {"), "solo en el móvil");
  // 1) «+ Registrar gasto» e «Ir a Registrar» dejan de ser verdes solo si está el flotante.
  assert.match(movil, /\[data-barra-destinos\] \.hoy-v2-header-actions \[data-hoy-v2-expense\],\n {2}:root\[data-tema="v2"\]\[data-barra-destinos\] \.dex5-onboarding-actions \.e19-btn-primary \{\n {4}background: var\(--e19-surface\);/);
  // 2) «Primeros pasos» sin antetítulo ni párrafo.
  assert.match(movil, /\.dex5-onboarding-banner \.panel-kicker,\n {2}:root\[data-tema="v2"\] \.dex5-onboarding-banner h2 \+ p \{\n {4}display: none;/);
  // 3) Pestañas en una fila que se desliza, de 44 px.
  assert.match(movil, /\.hoy-v2-areas \{\n {4}flex-wrap: nowrap;\n {4}overflow-x: auto;/);
  assert.match(movil, /\.hoy-v2-areas \.e19-registrar-tab \{\n {4}flex: 0 0 auto;\n {4}min-height: 44px;/);
  assert.doesNotMatch(bloque, /@container/, "tema-v2.css no admite @container");
  // No se retira ninguna función: los dos botones siguen en el DOM con su nombre.
  assert.match(read("views/hoy-v2.js"), /data-hoy-v2-expense[^>]*>\+ Registrar gasto<\/button>/);
  assert.match(app, /data-home-nav="registrar">Ir a Registrar<\/button>/);
});
