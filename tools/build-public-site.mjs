import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// OPT-3/OPT-6: dos suites de pruebas invocan este script de verdad (necesitan un `dist` recién
// construido para comparar contra el fuente) y `node --test` corre archivos de test en paralelo —
// sin este override, ambos procesos comparten el mismo `dist/`, y el `fs.rmSync` de uno puede
// borrar lo que el otro está leyendo a mitad de copia. Sin la variable, el destino sigue siendo
// `dist/` de siempre: el comportamiento por defecto (build:site local y en CI) no cambia.
const destination = process.env.BUILD_PUBLIC_SITE_DEST
  ? path.resolve(process.env.BUILD_PUBLIC_SITE_DEST)
  : path.join(root, "dist");
const files = [
  "index.html",
  "styles.css",
  "agenda.css",
  "p2.css",
  "design-tokens.css",
  "fiscal-campana.css",
  "chart-kit.css",
  "recordatorios.css",
  "deuda-tipo.css",
  "camino-deuda.css",
  "salud-motor.css",
  "seguimiento-plan.css",
  "prestamo-deuda.css",
  "plan-2027.css",
  "nominas.css",
  "anomalias.css",
  "estados.css",
  "contingencia.css",
  "politica.css",
  "cirbe.css",
  "sombra.css",
  "escalera.css",
  "nomina.css",
  "operaciones.css",
  "puente.css",
  "indice-vivienda.css",
  "extracto-perfiles.css",
  "captura-duplicados.css",
  "capas.css",
  "base-cero.css",
  "carta-mes.css",
  "mapa-pagos.css",
  "calma.css",
  "datos.css",
  "patrimonio.css",
  "cierre-a11y.css",
  "tema-tabler.css",
  "tema-marino.css",
  "marea/hoy.css", "marea/casa.webp", "marea/faro.webp", "marea/escena.css", "marea/escena.js", "marea/titulos.woff2", "marea/texto.woff2", "marea/LICENCIA-FUENTES.txt",
  "control-cuentas.css",
  "tema-v2.css",
  "tema-v2.js",
  "data.js",
  "app.js",
  "state-contract.js",
  "recovery-guide.js",
  "service-worker.js",
  "manifest.webmanifest",
  "icon.svg",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "canonical-state.js",
  "canonical-ledger.js",
  "canonical-engine.js",
  "canonical-forecast.js",
  "canonical-renewal-advisor.js",
  "canonical-ghost-expense-detector.js",
  "canonical-cushion.js",
  "canonical-e13-scenarios.js",
  "canonical-scenario-schema.js",
  "canonical-scenario-engine.js",
  "canonical-daily-engine.js",
  "canonical-daily-input.js",
  "canonical-data-age.js",
  "canonical-home-margin.js",
  "canonical-debt-contracts.js",
  "canonical-e14-debt-adapter.js",
  "legacy-debt-roadmap-engine.js",
  "canonical-e14-operations.js",
  "canonical-e14-parity.js",
  "canonical-e15-goals.js",
  "canonical-e16-monitoring.js",
  "canonical-period.js",
  "canonical-savings-agent.js",
  "canonical-budget-schema.js",
  "canonical-budget-analyzer.js",
  "canonical-budget-alerts.js",
  "canonical-budget-forecast-category.js",
  "executive-read-model.js",
  "canonical-debt-comparator.js",
  "canonical-debt-cancel-or-hold-synthesis.js",
  "canonical-leverage-barrier.js",
  "canonical-leverage-simulator.js",
  "canonical-leverage-cross-comparator.js",
  "canonical-leverage-sustainability.js",
  "canonical-recommendation-citation.js",
  "canonical-life-coverage.js",
  "canonical-home-insurance.js",
  "canonical-dividend-tax.js",
  "canonical-emergency-credit-line.js",
  "canonical-loan-guarantees.js",
  "canonical-tax-tables.js",
  "canonical-irpf-estimator.js",
  "canonical-tariff-comparator.js",
  "canonical-health-score.js",
  "canonical-pension-simulator.js",
  "canonical-household-split.js",
  "canonical-forecast-sensitivity.js",
  "canonical-forecast-contract.js",
  "canonical-stress-scenarios.js",
  "canonical-forecast-confidence.js",
  "canonical-variable-recalibration.js",
  "canonical-debt-receipts.js",
  "canonical-pattern-rules.js",
  "household-members.js",
  "canonical-extract-fingerprint.js",
  "canonical-movement-split.js",
  "canonical-internal-transfers.js",
  "canonical-forecast-changes.js",
  "canonical-debt-horizon.js",
  "canonical-forecast-alerts.js",
  "canonical-variable-pace.js",
  "canonical-charge-day-moves.js",
  "canonical-recuperar-partidas.js",
  "canonical-long-horizon.js",
  "canonical-self-insurance.js",
  "canonical-mortgage-rate-scenarios.js",
  "canonical-joint-restructuring.js",
  "canonical-assets.js",
  "canonical-portfolio.js",
  "canonical-share-link.js",
  "share.html",
  "nueva-contrasena.html",
  "nueva-contrasena.js",
  "canonical-e7-analysis.js",
  "canonical-e8-operations.js",
  "canonical-e9-foundation.js",
  "canonical-e9-household.js",
  "canonical-e9-assistant.js",
  "canonical-e9-actions.js",
  "canonical-e9-notifications.js",
  "canonical-e9-banking.js",
  "canonical-e9-bank-import.js",
  "canonical-e11b-inbox.js",
  "canonical-receipt-ocr.js",
  "e17-experience.js",
  "e18-health.js",
  "canonical-decisions.js",
  "canonical-commit-barrier.js",
  "canonical-workflow.js",
  "canonical-supabase-store.js",
  "canonical-month-close.js",
  "canonical-e5-operations.js",
  "canonical-registrar-actuals-confirm.js",
  "snapshot-restore.js",
  "durable-outbox.js",
  "remote-save-queue.js",
  "ux-settings.js",
  "novedades.js",
  "ux-shell.js",
  "canonical-finding-test.js",
  "finding-test-ui.js",
  "usage-panel.js",
  "canonical-charge-day-viability.js",
  "canonical-timing.js",
  "canonical-month-close-balances.js",
  "canonical-forecast-quality.js",
  "canonical-charge-days.js",
  "canonical-capture-link.js",
  "canonical-personal-allowance.js",
  "canonical-card-cycles.js",
  "canonical-card-purchases.js",
  "partidas-ui.js",
  "captura-ui.js",
  "canonical-portfolio-valuation.js",
  "chart-kit.js",
  "canonical-cash-band.js",
  "cash-band-ui.js",
  "canonical-reminders.js",
  "recordatorios-ui.js",
  "canonical-expected-movements.js",
  "canonical-ledger-coverage.js",
  "canonical-statement-lines.js",
  "canonical-data-contracts.js",
  "canonical-overdraft-fix.js",
  "canonical-decision-freshness.js",
  "esperados-ui.js",
  "views/llegara-tarde.js",
  "views/agenda-registrar.js",
  "canonical-rate-indices.js",
  "indices-ui.js",
  "canonical-rate-review.js",
  "revision-tipo-ui.js",
  "canonical-debt-payoff-path.js",
  "canonical-debt-optimal-plan.js",
  "camino-deuda-ui.js",
  "kit-entidad-ui.js",
  "salud-motor.js",
  "salud-motor-ui.js",
  "seguimiento-plan-deuda.js",
  "seguimiento-plan-ui.js",
  "hitos-deuda.js",
  "hitos-deuda-ui.js",
  "revision-trimestral.js",
  "revision-trimestral-ui.js",
  "me-lo-puedo-permitir.js",
  "ajustes-areas.js",
  "ajustes-buscador.js",
  "atajos.js",
  "lista-espera.js",
  "cuota-liberada.js",
  "escenario-ui.js",
  "canonical-loan-payoff-plan.js",
  "canonical-loan-offers-compare.js",
  "canonical-solvencia.js",
  "canonical-eventos.js",
  "canonical-anyo-resumen.js",
  "canonical-adelantos.js",
  "canonical-inflacion-hogar.js",
  "canonical-comercios.js",
  "canonical-recibos.js",
  "canonical-forecast-contrast.js",
  "canonical-ocurrencias.js",
  "canonical-acierto-mes.js",
  "views/patrimonio-resumen.js",
  "views/recuperar-partidas.js",
  "adelantos-ui.js",
  "anyo-pagina-ui.js",
  "eventos-ui.js",
  "prestamo-deuda-ui.js",
  "canonical-payroll.js",
  "nominas-ui.js",
  "canonical-statement-anomalies.js",
  "anomalias-ui.js",
  "canonical-contingency-plan.js",
  "contingencia-ui.js",
  "canonical-investment-policy.js",
  "politica-ui.js",
  "canonical-cirbe.js",
  "cirbe-ui.js",
  "canonical-shadow-debt.js",
  "sombra-ui.js",
  "canonical-next-euro.js",
  "escalera-ui.js",
  "canonical-payroll-split.js",
  "nomina-ui.js",
  "canonical-portfolio-ledger.js",
  "operaciones-ui.js",
  "canonical-forecast-bridge.js",
  "puente-ui.js",
  "periodo-ui.js",
  "canonical-index-valuation.js",
  "indice-vivienda-ui.js",
  "canonical-statement-profiles.js",
  "extracto-perfiles-ui.js",
  "canonical-capture-dedupe.js",
  "captura-duplicados-ui.js",
  "canonical-forecast-layers.js",
  "capas-ui.js",
  "canonical-zero-base.js",
  "base-cero-ui.js",
  "canonical-plan-2027.js",
  "plan-2027-ui.js",
  "canonical-month-letter.js",
  "carta-mes-ui.js",
  "canonical-large-payments.js",
  "mapa-pagos-ui.js",
  "canonical-vencimientos.js",
  "views/seguro-incluido.js",
  "views/plan-falta.js",
  "views/agenda-hoja.js",
  "views/savings-plan.js",
  "canonical-calm-coverage.js",
  "calma-ui.js",
  "canonical-data-queue.js",
  "datos-ui.js",
  "ficha-movimiento-ui.js",
  "gasto-flexible-ui.js",
  "errores-campo.js",
  "elegir-partida.js",
  "canonical-coste-mensual.js",
  "canonical-anyo-pasado.js",
  "canonical-ajuste-mes.js",
  "ajuste-mes-ui.js",
  "importar-aparte.js",
  "canonical-importar-repetidos.js",
  "importar-repetidos-ui.js",
  "importar-extracto-ui.js",
  "laboratorio-ui.js",
  "deuda-simulador-puente.js",
  "canonical-net-worth.js",
  "patrimonio-ui.js",
  "estados-ui.js",
  "sin-conexion-ui.js",
  "recuperar-contrasena.js",
  "valoracion-ui.js",
  "canonical-year-end-tax.js",
  "fiscal-campana-ui.js",
  "fiscal-datos-ui.js",
  "canonical-balance-pulse.js",
  "registrar-ui.js",
  "escenarios-ui.js",
  "canonical-liquidity-backtest.js",
  "liquidity-backtest-ui.js",
  "foto-mes.js",
  "nube-sin-sesion.js",
  "pestana-atrasada.js",
  "pestana-decidir.js",
  "pestana-decidir-ui.js",
  "acierto-mes-ui.js",
  "p2-domain.js",
  "p2-private-store.js",
  "p2-export.js",
  "xlsx-loader.js",
  "p2-ui.js",
  "supabase-config.js",
  "debt-roadmap.html",
  "vendor/xlsx.full.min.js",
  "vendor/supabase-js-2.117.2.umd.js",
  // PERF-1: fragmentos de vista con carga diferida (views/*.js). index.html nunca los referencia
  // con src="" —los inyecta app.js en tiempo de ejecución (ver VIEW_CHUNKS/loadViewChunk)—, así
  // que la comprobación automática de más abajo (recursos referenciados por index.html) no puede
  // detectar que faltan en esta lista. Cada view añadida a VIEW_CHUNKS necesita su entrada aquí a
  // mano, o el sitio publicado la serviría con 404 la primera vez que alguien visite esa pantalla.
  "views/presupuesto-mes.js",
  "views/estado-semana.js",
  "views/deuda.js",
  "views/inversion.js",
  "views/inversion-v3.js",
  "solo-mirar.js",
  "historial.js",
  "revisar-datos.js",
  "solo-mirar.css",
  "rediseno-v3.css",
  "views/cierre.js",
  "views/analisis.js",
  "views/escenarios.js",
  "views/debt-liquidation-plan.js",
  "views/virtual-advisor.js",
  "views/executive-advisor.js",
  "views/new-life-definitive.js",
  "views/debt-control.js",
  "views/asesor-decision.js",
  "views/reconciliation.js",
  "views/new-life-simulation.js",
  "views/savings-agent.js",
  // Rediseño A3: views/hoy-v2.js sí lo carga index.html (defer); va aquí junto a sus hermanas.
  "views/hoy-v2.js",
  "views/deuda-simulador-v2.js",
  "views/deuda-plan-v2.js",
  "views/componentes-v2.js",
  "views/marco-v2.js",
  "views/navegacion-v2.js",
  "views/anadir-v2.js",
  "views/deuda-contratos-v2.js",
  "canonical-debt-offers.js",
  "views/deuda-ofertas-v2.js",
  "views/movimientos-v2.js",
  "views/plan-v2.js",
  "views/control-excel-conciliacion.js",
  "views/control-excel-ajustes.js",
  "views/control-excel-historico.js",
  "views/prevision-v2.js",
  "views/control-meses.js",
  "views/control-meses-partidas.js",
  "views/cola-fechas.js",
  "views/prevision-sin-inciertos.js",
  "views/cierre-v2.js",
  "views/importar-v2.js",
  "views/clasificar-v2.js",
  "views/huella-extracto.js",
  "informe-uso-motor.js",
  "views/informe-uso.js",
  "views/copia-aviso.js",
  "views/que-es.js",
  "views/plegados-medidor.js",
  "views/repaso-v2.js",
  "buzon-extractos.js",
  "cobertura-ui.js",
  "extracto-pdf-ui.js",
  "lo-que-pide-ui.js",
  "ejemplos-ui.js",
  "descubierto-ui.js",
  "aportado-ui.js",
  "renta-datos-ui.js",
  "canonical-tax-report.js",
  "canonical-rental-tax.js",
  "informe-renta-ui.js",
  "local-renta-ui.js",
  "canonical-next-best-action.js",
  "siguiente-paso-ui.js",
  "cierre-guia-ui.js",
  "antes-de-decidir-ui.js",
  "funciones-en-prueba.js",
  "borrador-gasto.js",
  "medidor-utilidad.js",
  "ocultar-cifras.js",
  "views/cobertura-ajuste.js",
];

// Esta lista se mantiene a mano, y por eso puede quedarse corta sin que nadie se entere: hasta el
// 10 de agosto de 2026 le faltaban `canonical-scenario-schema.js` y `canonical-scenario-engine.js`,
// añadidos al `index.html` en E20 y nunca copiados a `dist`. Como Pages publica `dist`, el sitio
// llevaba semanas sin el motor de escenarios: `window.FinanceCanonicalScenarioEngine` no existía y
// todo lo que depende de él —comparador de estrategias, ruta de deuda, simulador de escenarios—
// se quedaba sin cifras, en silencio y solo en producción.
//
// La comprobación va antes de copiar nada: cualquier recurso local que el `index.html` cargue tiene
// que estar en la lista. Añadir un script y olvidarse de la lista ahora rompe la construcción en vez
// de romper el sitio publicado.
const referenced = [...fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/(?:src|href)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((url) => !/^(?:https?:|#|mailto:|data:)/.test(url))
  .map((url) => url.split("?")[0]);
const listed = new Set(files);
const uncopied = [...new Set(referenced)].filter((relative) => !listed.has(relative) && fs.existsSync(path.join(root, relative)));
if (uncopied.length) {
  throw new Error(
    `index.html carga recursos que no se copian a dist: ${uncopied.join(", ")}. ` +
      "Añádelos a la lista de este archivo o el sitio publicado se quedará sin ellos.",
  );
}

fs.rmSync(destination, { recursive: true, force: true });
for (const relative of files) {
  const source = path.join(root, relative);
  const target = path.join(destination, relative);
  if (!fs.existsSync(source)) throw new Error(`Falta recurso público: ${relative}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

// El nombre de la caché del Service Worker (`service-worker.js`) solo se invalida cuando el propio
// fichero cambia byte a byte — así detecta el navegador que hay una versión nueva que instalar. Del
// 14 al 19 de agosto se desplegaron Registrar, Escenarios, Cierre, Análisis y Sobres sin que nadie
// tocara `CACHE_NAME` a mano, así que los navegadores que ya tenían el Service Worker instalado
// siguieron sirviendo el shell del 14 de agosto en silencio, sin ningún error visible. Se corrige
// aquí, no confiando en que alguien se acuerde de bump-earlo cada vez: cada build de `dist` reescribe
// `CACHE_NAME` con la misma referencia de versión que ya usa `version.json`, así que el propio
// contenido del fichero cambia en cada despliegue y el navegador siempre detecta la actualización.
// Nota: `index.html` tiene su propio `?v=...` por cada `<script>`/`<link>` (caché HTTP normal, uno
// por fichero, bump-eado a mano por quien toca ese fichero) — deliberadamente fuera de esta reescritura.
// El Service Worker interpreta cada petición con `ignoreSearch: true` (ver `service-worker.js`), así
// que en cuanto está instalado ignora esos `?v=` por completo y sirve por ruta desde Cache Storage:
// el único interruptor real es `CACHE_NAME`. Reescribir aquí los 55 `?v=` de golpe destruiría el
// bump fino por fichero sin arreglar nada.
const cacheVersion = process.env.GITHUB_SHA ? process.env.GITHUB_SHA.slice(0, 12) : `local${Date.now().toString(36)}`;

const workerPath = path.join(destination, "service-worker.js");
const workerSource = fs.readFileSync(workerPath, "utf8");
const versionedWorker = workerSource.replace(
  /const CACHE_NAME = "[^"]*";/,
  `const CACHE_NAME = "finanzas-casa-shell-${cacheVersion}";`,
);
if (versionedWorker === workerSource) throw new Error("No se encontró CACHE_NAME en service-worker.js para versionarlo.");
fs.writeFileSync(workerPath, versionedWorker);

// WP-01 (NXP-02): version.json dice qué versión está publicada; para saber si la que corre en el
// dispositivo es otra (el Service Worker sirve primero de caché), `ux-shell.js` lleva dentro la suya.
// Se reescribe aquí, en la copia de dist y antes de minificar, con la misma referencia que
// version.json; en el repositorio vale «dev» y la app no avisa de nada.
const buildInfo = { version: process.env.GITHUB_SHA || "local", builtAt: new Date().toISOString() };
const shellPath = path.join(destination, "ux-shell.js");
const shellSource = fs.readFileSync(shellPath, "utf8");
const versionedShell = shellSource.replace(
  /const BUILD_INFO = \{ version: "[^"]*", builtAt: "[^"]*" \};/,
  `const BUILD_INFO = { version: ${JSON.stringify(buildInfo.version)}, builtAt: ${JSON.stringify(buildInfo.builtAt)} };`,
);
if (versionedShell === shellSource) throw new Error("No se encontró BUILD_INFO en ux-shell.js para versionarlo.");
fs.writeFileSync(shellPath, versionedShell);

fs.writeFileSync(path.join(destination, ".nojekyll"), "");
fs.writeFileSync(path.join(destination, "version.json"), `${JSON.stringify(buildInfo, null, 2)}\n`);

// OPT-3: el artefacto publicado copiaba el código fuente tal cual, sin minificar — 1,54 MB de app.js
// sin comprimir, en cada visita. Minifica JS y CSS **solo en la copia de `dist`**, después de todo lo
// anterior: el código fuente que se edita y testea no se toca. `vendor/xlsx.full.min.js` ya llega
// minificado de origen; los `.html` no se tocan porque esbuild no minifica HTML y alterar el marcado
// publicado es justo lo que `test:smoke` comprueba que no pase. `service-worker.js` tampoco se
// minifica: pesa poco, y `dist/service-worker.js` necesita seguir siendo legible byte a byte para
// depurar la caché en producción — además de que la reescritura de `CACHE_NAME` de más arriba
// depende de encontrar el texto exacto `const CACHE_NAME = "...";`, con sus espacios, en el archivo
// ya copiado.
const minifyLoaders = { ".js": "js", ".css": "css" };
const minifySkip = new Set(["vendor/xlsx.full.min.js", "vendor/supabase-js-2.117.2.umd.js", "service-worker.js"]);
for (const relative of files) {
  const loader = minifyLoaders[path.extname(relative)];
  if (!loader || minifySkip.has(relative)) continue;
  const target = path.join(destination, relative);
  const source = fs.readFileSync(target, "utf8");
  const { code } = esbuild.transformSync(source, { minify: true, loader, sourcefile: relative });
  fs.writeFileSync(target, code);
}
