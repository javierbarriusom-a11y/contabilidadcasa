const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = codigoApp();
const viewsDir = path.join(root, "views");
const viewsSource = fs
  .readdirSync(viewsDir)
  .filter((file) => file.endsWith(".js"))
  .map((file) => fs.readFileSync(path.join(viewsDir, file), "utf8"))
  .join("\n");

// ARQ-3 (BACKLOG_CONTABILIDADCASA_3_0.md §2.2): detección sistemática de motores canonical-*.js sin
// consumidor real de UI — hasta ahora solo se verificaba caso a caso cuando surgía la pregunta
// (`BACKLOG_INDICE.md` documentaba un único hallazgo, `canonical-e9-assistant.js`/Copiloto-IA, desde
// la sesión 42). Auditoría completa de los 65 ficheros (sesión 231) confirmó que ese caso no era
// aislado: 5 motores más de la misma épica E9 (bancarización/IA, construidos por adelantado para
// A5-1) están igual de huérfanos — cargados en index.html, sin una sola invocación en app.js ni en
// ningún views/*.js. Ninguno de los 59 motores restantes lo está: dos casos que un grep ingenuo
// habría marcado huérfanos (`canonical-recommendation-citation.js`, `canonical-renewal-advisor.js`)
// resultaron tener su único consumidor dentro de views/*.js, nunca en app.js — de ahí que este test
// compruebe ambos ficheros, nunca solo app.js.
//
// Este test convierte esa verificación manual en un invariante: falla solo si aparece un motor
// NUEVO sin consumidor (sin excepción documentada) o si una excepción ya documentada deja de
// aplicar (su motor ya tiene consumidor real y la lista debería reducirse). No borra nada — la
// auditoría de las 10 pantallas del grupo "legacy" del menú avanzado (la otra mitad de ARQ-3) no
// necesitó test nuevo: `LABORATORIO_CATALOG`/`laboratorioWriteGuard()` (`app.js`, regla `L-5`) ya es
// exactamente ese mecanismo, pantalla por pantalla, con veredicto y evidencia de escritura — ya
// "sistemático", no algo que ARQ-3 tuviera que construir de cero.

const canonicalFiles = fs
  .readdirSync(root)
  .filter((file) => /^canonical-.*\.js$/.test(file))
  .sort();

// canonical-scenario-invariants.js no lleva <script> en index.html — es una herramienta de test
// (catálogo de las 15 invariantes de E19 para property-based testing, `E19_INVARIANTES.md`), nunca
// pensada para el navegador. No es "código muerto de UI": no es código de UI en absoluto.
const TEST_ONLY_ENGINES = new Set(["canonical-scenario-invariants.js"]);

// Huérfanos confirmados de la épica E9 (bancarización/IA), bloqueados por la condición externa A5-1
// (IA en producción real) ya documentada en BACKLOG_INDICE.md — construidos por adelantado, no
// abandonados por descuido. Si A5-1 se activa y alguno se conecta a UI, este test empezará a fallar
// en sentido contrario (ver segunda prueba de abajo), avisando de que toca sacarlo de esta lista.
const KNOWN_A5_1_ORPHANS = new Set([
  "canonical-e9-actions.js",
  "canonical-e9-bank-import.js",
  "canonical-e9-banking.js",
  "canonical-e9-foundation.js",
  "canonical-e9-notifications.js",
]);

// Motores puros entregados antes que su pantalla porque así lo fija el orden acordado con Codex. No se cargan en index.html (no pesan). En cuanto
// tengan consumidor, la primera prueba falla y obliga a sacarlos de aquí.
const PENDIENTES_DE_PANTALLA = new Set([
  "canonical-vencimientos.js", // PV-8 (22/12/2026): primero el clasificador de solo lectura; el vínculo y la vista, después (docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md)
  "canonical-importar-repetidos.js", // Importar extractos (22/12/2026): primero la regla aislada; se activa con identificador por movimiento, criterio de cuentas y pantalla aprobada (docs/IMPORTACION_REPETIDOS_REGLA.md)
]);

function globalExportName(file) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  const match = /root\.(Finance\w+)\s*=\s*api/.exec(source);
  assert.ok(match, `${file} no sigue el patrón UMD "root.FinanceXxx = api" — revisa el export a mano`);
  return match[1];
}

test("ARQ-3 · todos los canonical-*.js tienen consumidor real en app.js o views/*.js, salvo las excepciones documentadas", () => {
  const unexpectedOrphans = [];
  const staleExceptions = [];
  canonicalFiles.forEach((file) => {
    if (TEST_ONLY_ENGINES.has(file)) return;
    const name = globalExportName(file);
    const hasConsumer = app.includes(name) || viewsSource.includes(name);
    const isKnownException = KNOWN_A5_1_ORPHANS.has(file) || PENDIENTES_DE_PANTALLA.has(file);
    if (!hasConsumer && !isKnownException) unexpectedOrphans.push(`${file} (${name})`);
    if (hasConsumer && isKnownException) staleExceptions.push(`${file} (${name})`);
  });
  assert.deepEqual(
    unexpectedOrphans,
    [],
    `Motor(es) sin consumidor de UI y sin excepción documentada — o se conectan a app.js/views, o se añaden a KNOWN_A5_1_ORPHANS con motivo: ${unexpectedOrphans.join(", ")}`,
  );
  assert.deepEqual(
    staleExceptions,
    [],
    `Excepción(es) ya con consumidor real — sácalas de KNOWN_A5_1_ORPHANS o PENDIENTES_DE_PANTALLA, ya no son huérfanas: ${staleExceptions.join(", ")}`,
  );
});

test("ARQ-3 · los 5 huérfanos conocidos de la épica E9 siguen cargados en index.html (construidos por adelantado para A5-1, no basura a medio borrar)", () => {
  KNOWN_A5_1_ORPHANS.forEach((file) => {
    assert.match(html, new RegExp(`<script defer src="${file.replace(/[.]/g, "\\.")}\\?v=`), `${file} debería seguir cargado en index.html`);
  });
});

test("ARQ-3 · los motores pendientes de pantalla no se cargan en index.html", () => {
  PENDIENTES_DE_PANTALLA.forEach((file) => assert.ok(!html.includes(file), `${file} se carga sin que nadie lo use`));
});

test("ARQ-3 · canonical-scenario-invariants.js sigue siendo solo una herramienta de test, sin <script> en index.html", () => {
  assert.doesNotMatch(html, /canonical-scenario-invariants\.js/, "si ahora se carga en el navegador, sácalo de TEST_ONLY_ENGINES y trátalo como un motor más");
});

// 65 → 66 en la sesión 237 (ARQ-4): canonical-savings-agent.js, con consumidor real desde el primer
// día (buildSavingsAgentPlan en app.js) — no entra en ninguna lista de excepciones.
// 66 → 67 (R-13): canonical-registrar-actuals-confirm.js, también con consumidor real desde el
// primer día (RegistrarActualsConfirm en app.js, techo de líneas de ARQ-4 sin margen).
// 67 → 68 (S1, Ola 2): canonical-daily-input.js, también con consumidor real desde el primer día
// 68 → 69 (S4, Ola 2): canonical-data-age.js, con consumidor real (homeDataAge) desde el primer día
// 69 → 70 (S3′, Ola 2): canonical-home-margin.js, con consumidor real (homeMarginTile) desde el primer día
// 70 → 71 (WP-02, Ola 1 del plan definitivo): canonical-finding-test.js, con consumidor real (homeMarginTile calcula el texto B con él)
// 71 → 72 (WP-04): canonical-charge-day-viability.js, con consumidor real (renderAjustesChargeDayViability)
// 72 → 73 (WP-07): canonical-timing.js, con consumidor real (timingEngine() en app.js: previsión de ingresos y gastos)
// 73 → 74 (WP-09): canonical-month-close-balances.js, con consumidor real (closeTargetInfo() y el cierre en app.js)
// 74 → 75 (WP-10): canonical-forecast-quality.js, con consumidor real (renderPrevisionQuality en app.js)
// 75 → 76 (WP-08): canonical-charge-days.js, con consumidor real (loadChargeDays en app.js; su tarjeta, en partidas-ui.js desde WP-24)
// 76 → 77 (WP-25): canonical-capture-link.js, con consumidor real (openCaptureLinkFromHash en app.js)
// 77 → 78 (WP-24): canonical-personal-allowance.js, con consumidor real (loadPersonalAllowances y la fórmula del gasto variable en app.js)
// 78 → 79 (WP-26): canonical-balance-pulse.js, con consumidor real (balancePulseAccounts en app.js; su pantalla, en registrar-ui.js)
// 79 → 80 (WP-12): canonical-liquidity-backtest.js, con consumidor real (renderPrevisionQuality en app.js llama a evaluate; la foto y la pantalla, en liquidity-backtest-ui.js)
// 80 → 81 (WP-30 · PR-1): canonical-card-cycles.js, con consumidor real (loadCardCycles y cardAccruedForRow en app.js; su ficha, en partidas-ui.js)
// 81 → 82 (WP-30 · PR-2): canonical-card-purchases.js, con consumidor real (cardAccruedForRow en app.js lee sus compras; la hoja y el informe, en captura-ui.js)
// 82 → 83 (WP-15): canonical-portfolio-valuation.js, con consumidor real (renderIv1PositionList en app.js pinta la frescura con él; renderCierre, el aviso; la hoja, en valoracion-ui.js)
// 83 → 84 (WP-23): canonical-year-end-tax.js, con consumidor real (renderActiveSection en app.js se lo pasa a la tarjeta de fiscal-campana-ui.js)
// 109 → 110 (WP-35): canonical-forecast-layers.js, con consumidor real (renderPrevisionQuality de app.js se lo pasa a renderCapasPrevision, de capas-ui.js)
// 108 → 109 (WP-34): canonical-zero-base.js, con consumidor real (renderActiveSection de app.js se lo pasa a renderBaseCero, de base-cero-ui.js)
// 107 → 108 (WP-29): canonical-month-letter.js, con consumidor real (renderCierre de views/cierre.js se lo pasa a renderCartaMes, de carta-mes-ui.js)
// 106 → 107 (WP-53): canonical-capture-dedupe.js, con consumidor real (datosImportarBuildRows y la restauración de la sesión, en app.js, se lo pasan a capturaDuplicadosAnotar, de captura-duplicados-ui.js)
// 105 → 106 (WP-51): canonical-statement-profiles.js, con consumidor real (handleDatosImportarFile de app.js lee el CSV con él a través de extractoPerfilesLeer, de extracto-perfiles-ui.js)
// 104 → 105 (WP-50): canonical-index-valuation.js, con consumidor real (renderInversionCartera de views/inversion.js se lo pasa a la tarjeta de indice-vivienda-ui.js)
// 103 → 104 (WP-49): canonical-large-payments.js, con consumidor real (renderPlanPrevision de app.js se lo pasa a la tarjeta de mapa-pagos-ui.js)
// 102 → 103 (WP-48): canonical-portfolio-ledger.js, con consumidor real (renderIv1PositionList de app.js se lo pasa a la tarjeta de operaciones-ui.js)
// 101 → 102 (WP-47): canonical-payroll-split.js, con consumidor real (el case «deuda-comparar» de renderActiveSection en app.js se lo pasa a la tarjeta de nomina-ui.js)
// 100 → 101 (WP-46): canonical-net-worth.js, con consumidor real (renderInversionCartera de views/inversion.js se lo pasa a la tarjeta de patrimonio-ui.js)
// 99 → 100 (WP-45): canonical-data-queue.js, con consumidor real (renderRegistrar en app.js se lo pasa a la tarjeta de datos-ui.js)
// 98 → 99 (WP-44): canonical-calm-coverage.js, con consumidor real (renderInversionCartera de views/inversion.js se lo pasa a la tarjeta de calma-ui.js)
// 97 → 98 (WP-43): canonical-forecast-bridge.js, con consumidor real (renderPlanPrevision de app.js se lo pasa a la tarjeta de puente-ui.js)
// 96 → 97 (WP-42): canonical-next-euro.js, con consumidor real (el case «deuda-comparar» de renderActiveSection en app.js se lo pasa a la tarjeta de escalera-ui.js)
// 95 → 96 (WP-41): canonical-shadow-debt.js, con consumidor real (el case «deuda-contratos» de renderActiveSection en app.js se lo pasa a la tarjeta de sombra-ui.js)
// 118 → 119 (FX-21, backlog de noviembre): canonical-stress-scenarios.js, con consumidor real (views/prevision-v2.js: «Comparar con…» de la Previsión nueva)
// 119 → 120 (FX-31, backlog de noviembre): canonical-forecast-confidence.js, con consumidor real (views/prevision-v2.js: la insignia de confianza)
// 120 → 121 (FX-40, backlog de noviembre): canonical-forecast-changes.js, con consumidor real (views/prevision-v2.js: qué ha cambiado desde tu última visita)
// 121 → 122 (FX-20 completa): canonical-debt-horizon.js, con consumidor real (views/prevision-v2.js: deuda y patrimonio a 24 meses)
// 122 → 123 (FX-41, el cambio de Hoy de la semana del 23/11): canonical-forecast-alerts.js, con consumidor real (views/hoy-v2.js: avisos de previsión con umbral)
// 123 → 124 (FX-14, el mes en curso al ritmo real): canonical-variable-pace.js, con consumidor real (views/plan-v2.js: el ritmo del gasto variable en Plan › Mes y en la Previsión nueva)
// 124 → 125 (XPR-11, mover los días de cargo): canonical-charge-day-moves.js, con consumidor real (views/prevision-v2.js: la tarjeta de los recibos que conviene cambiar de día)
// 125 → 126 (FX-50, «Hasta 2036» legible): canonical-long-horizon.js, con consumidor real (views/prevision-v2.js: el año a año con su abanico y sus hitos)
// 126 → 127 (WP-21 · PR-3, el local alquilado): canonical-rental-tax.js, con consumidor real (el case «herramientas-fiscal» de renderActiveSection en app.js se lo pasa a la tarjeta de local-renta-ui.js)
// 117 → 118 (FX-01/FX-02, backlog de noviembre · S0): canonical-forecast-contract.js, con consumidor real (renderPrevision y previsionHeadlineHtml en app.js: el punto más bajo de Previsión)
// 116 → 117 (WP-21 · PR-1): canonical-tax-report.js, con consumidor real (el case «herramientas-fiscal» de renderActiveSection en app.js se lo pasa al informe de informe-renta-ui.js)
// 115 → 116 (WP-17 · PR-1): canonical-next-best-action.js, con consumidor real (renderInversionCartera de views/inversion.js se lo pasa a la tarjeta de siguiente-paso-ui.js)
// 114 → 115 (XDA-10 · PR-1): canonical-decision-freshness.js, con consumidor real (dlx1GuardrailHtml en app.js se lo pasa a la línea de antes-de-decidir-ui.js)
// 113 → 114 (XPR-07 · PR-1): canonical-overdraft-fix.js, con consumidor real (renderPlanPrevision… en app.js se lo pasa a la tarjeta de descubierto-ui.js, junto a la banda de caja)
// 112 → 113 (XDA-01 · PR-1): canonical-data-contracts.js, con consumidor real (renderAjustes en app.js se lo pasa a la tarjeta de lo-que-pide-ui.js)
// 111 → 112 (XDA-03 · nivel 1): canonical-statement-lines.js, con consumidor real (views/importar-v2.js se lo pasa a extracto-pdf-ui.js al leer el texto pegado de un PDF)
// 110 → 111 (XDA-04 · PR-1): canonical-ledger-coverage.js, con consumidor real (el paso de firma de views/cierre.js se lo pasa al aviso de huecos de cobertura-ui.js; también lo usan la revisión de Importar y las preguntas de «¿ha llegado…?» a través de cobertura-ui.js)
// 94 → 95 (WP-40): canonical-cirbe.js, con consumidor real (el case «deuda-contratos» de renderActiveSection en app.js se lo pasa a la tarjeta de cirbe-ui.js)
// 93 → 94 (WP-39): canonical-investment-policy.js, con consumidor real (renderInversionRebalanceo en views/inversion.js se lo pasa a la tarjeta de politica-ui.js)
// 92 → 93 (WP-38): canonical-contingency-plan.js, con consumidor real (renderPlanPrevision en app.js se lo pasa a la tarjeta de contingencia-ui.js)
// 91 → 92 (WP-36): canonical-statement-anomalies.js, con consumidor real (el case «movements» de renderActiveSection en app.js se lo pasa a la tarjeta de anomalias-ui.js)
// 90 → 91 (WP-31 · PR-1): canonical-payroll.js, con consumidor real (renderActiveSection en app.js se lo pasa a la tarjeta de nominas-ui.js)
// 89 → 90 (WP-19): canonical-debt-payoff-path.js, con consumidor real (renderDeudaRuta en views/deuda.js se lo pasa a la tarjeta de camino-deuda-ui.js)
// 88 → 89 (WP-20): canonical-rate-review.js, con consumidor real (renderActiveSection y decisionInboxItems en app.js se lo pasan a la tarjeta y al aviso de revision-tipo-ui.js)
// 87 → 88 (WP-13 · PR-1): canonical-rate-indices.js, con consumidor real (renderActiveSection en app.js se lo pasa a la tarjeta de indices-ui.js)
// 86 → 87 (WP-14 + WP-27): canonical-expected-movements.js, con consumidor real (decisionInboxItems en app.js se lo pasa a esperados-ui.js)
// 85 → 86 (WP-32): canonical-reminders.js, con consumidor real (renderAjustes en app.js se lo pasa a la tarjeta de recordatorios-ui.js)
// 84 → 85 (WP-16): canonical-cash-band.js, con consumidor real (renderPrevisionQuality en app.js se lo pasa a la tarjeta de cash-band-ui.js)
// (FinanceCanonicalDailyInput en refreshCanonicalDailyAudit, app.js).
// 133 → 134 (DAT-07, dividir un movimiento, 19/11/2026): canonical-movement-split.js, con consumidor real (mappingForMovement en app.js, que reparte los reales en bankActualTotals; la ficha del movimiento lo pinta)
// 132 → 133 (DEC-13, huella anónima del extracto, 18/11/2026): canonical-extract-fingerprint.js, con consumidor real (huellaExtractoPintar en views/huella-extracto.js, en Ajustes › Uso de la app)
// 131 → 132 (DAT-05, traspasos entre cuentas propias, 15/11/2026): canonical-internal-transfers.js, con consumidor real (movV2Traspasos en views/movimientos-v2.js, en la bandeja de Movimientos)
// 130 → 131 (CLA-01 y CLA-02, reglas por palabras en Clasificar, 15/11/2026): canonical-pattern-rules.js, con consumidor real (clasV2PatronDraft en views/clasificar-v2.js; movementMappingByPattern en datos-ui.js lo usa desde mappingForMovement)
// 129 → 130 (Deuda › Contratos, «Detectadas en vuestros recibos», 15/11/2026): canonical-debt-receipts.js, con consumidor real (deudaContratosRecibos en views/deuda.js)
// 128 → 129 (PRV-01, el gasto variable previsto frente a real, 14/11/2026): canonical-variable-recalibration.js, con consumidor real (previsionV2GastoVariable en views/prevision-v2.js, en la hoja «Por qué la confianza es…»)
// 127 → 128 (Deuda › Préstamo para saldar, 14/11/2026): canonical-loan-payoff-plan.js, con consumidor real (renderDeudaPrestamo en views/deuda.js se lo pasa a prestamo-deuda-ui.js)
// 134 → 135 (plan óptimo de saldo, 21/11/2026): canonical-debt-optimal-plan.js, con consumidor real (renderDeudaRuta en views/deuda.js se lo pasa a renderPlanOptimo de camino-deuda-ui.js)
// 135 → 136 (TRE-D5a, Deuda › Ofertas como bandeja, 25/11/2026): canonical-debt-offers.js, con consumidor real (entrada y pintarAnadirVista en
// views/deuda-ofertas-v2.js, que pinta renderDeudaComparar en views/deuda.js)
// 136 → 137 (Deuda › Préstamo · comparar dos ofertas, 26/11/2026): canonical-loan-offers-compare.js, con consumidor real (renderDeudaPrestamo
// en views/deuda.js se lo pasa a renderPrestamoDeuda de prestamo-deuda-ui.js, como el motor del préstamo)
// 137 → 138 (CAT-11 · Plan 2027 con lo real, D-N46, 27/11/2026): canonical-plan-2027.js, con consumidor real (renderPlanMes de app.js se
// lo pasa a renderPlan2027Entrada, de plan-2027-ui.js).
// 138 → 139 (P1 b · D-N59, el coste mensual con los pagos repartidos, 28/11/2026): canonical-coste-mensual.js, con consumidor real
// (planV2CosteMensualHtml en views/plan-v2.js, en «Ritmo del mes» de Plan › Mes).
// 139 → 140 (N9 · «El año pasado, este mes», 28/11/2026): canonical-anyo-pasado.js, con consumidor real (planV2AnyoModelo en
// views/plan-v2.js, en Plan › Mes).
// 140 → 141 (N2 · «Ajustar el mes siguiente con lo aprendido», 28/11/2026): canonical-ajuste-mes.js, con consumidor real (calcular en
// ajuste-mes-ui.js, en la comprobación 3 de Cierre).
// 141 → 142 (N10 · «Lo que el banco os va a mirar», 29/11/2026): canonical-solvencia.js, con consumidor real (renderDeudaPrestamo en
// views/deuda.js lo pasa, como el comparador, a prestamo-deuda-ui.js).
// 142 → 143 (N14 · «Eventos», 29/11/2026): canonical-eventos.js, con consumidor real (views/hoy-v2.js y app.js se lo pasan a
// eventos-ui.js para la línea de Hoy › Mes).
// 143 → 144 (N13 · «2026 en una página», 29/11/2026): canonical-anyo-resumen.js, con consumidor real (views/cierre.js se lo pasa a
// anyo-pagina-ui.js, bajo la carta del mes).
// 144 → 145 (N8 · «Lo que os deben», 29/11/2026): canonical-adelantos.js, con consumidor real (views/hoy-v2.js y app.js se lo pasan a
// adelantos-ui.js para la línea de Hoy › Mes; bankActualTotals le pregunta qué sale del gasto real).
// 145 → 146 (N12 · «Vuestra inflación», 29/11/2026): canonical-inflacion-hogar.js, con consumidor real (views/analisis.js se lo pasa a
// inflacionHogarDatos, en anyo-pagina-ui.js, que también usa «2026 en una página»).
// 146 → 147 (N5 · diccionario de comercios, 29/11/2026): canonical-comercios.js, con consumidor real (views/clasificar-v2.js).
// 147 → 148 (N19 · «Recibos que se repiten», 29/11/2026): canonical-recibos.js, con consumidor real (views/movimientos-v2.js).
// 148 → 149 (N55 · «¿Me fío de la previsión?», 3/12/2026): canonical-forecast-contrast.js, con consumidor real (previsionV2Contraste
// en views/prevision-v2.js, en Plan › Previsión).
// 149 → 150 (N65 fase A · Agenda de movimientos futuros, 5/12/2026, D-N75 a = opción 2): canonical-ocurrencias.js, con consumidor real
// (previsionV2AgendaDatos en views/prevision-v2.js, en Plan › Previsión con ?agenda=1).
// 150 → 151 (recuperar partidas, 19/12/2026, decisión del propietario): canonical-recuperar-partidas.js, con consumidor real
// (prepareLostPlanningRowsRecovery en views/recuperar-partidas.js, en Ajustes › Copia y restauración).
test("ARQ-3 · el recuento de canonical-*.js sigue siendo 153 (si cambia, revisa si el nuevo/borrado fichero necesita entrar en las listas de arriba)", () => {
  assert.equal(canonicalFiles.length, 153);
});
