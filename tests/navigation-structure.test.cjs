const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = codigoApp();

test("Registrar sigue a Hoy (Ola 1: «Datos» ya no es entrada) y Movimientos no está en Versiones anteriores", () => {
  const home = html.indexOf('href="#home"');
  // Ola 1 (entrega 1): «Datos» (#update-hub) sale del menú principal — desde R-10 redirige a
  // Registrar, era la misma pantalla con dos entradas. La que sigue a Hoy es Registrar.
  const update = html.indexOf('href="#registrar"');
  // E-14 (bloque 5, 20 de agosto) retira el enlace de `#new-life-definitive` del menú avanzado;
  // se usa `#operations-manual` (última heredada que queda en el grupo legacy) como referencia de
  // posición equivalente, más adelante en el documento que la pestaña principal de Actualizar.
  const primaryPlan = html.indexOf('href="#operations-manual"');
  const debtRoadmap = html.indexOf('href="#debt-roadmap"');
  // «Escenarios de vida y deuda» ya no encabeza Decidir: V2-8 lo relegó. Quien abre ese grupo
  // ahora se encuentra primero los escenarios nuevos.
  const scenarios = html.indexOf('href="#escenario-simular"');
  // El encabezado se localiza por su atributo, no por el final de la etiqueta de clase: al añadirle
  // `data-e17-nav-label` en T-0 la búsqueda anterior dejó de encontrarlo y la comparación pasaba
  // sola con -1, sin comprobar nada.
  const dataLabel = html.indexOf('data-e17-nav-label="datos"');
  const legacyLabel = html.indexOf('data-e17-nav-label="legacy"');
  const dataEntry = html.indexOf('href="#data-entry"');

  assert.ok(home < update && update < primaryPlan, "Registrar debe aparecer inmediatamente después de Hoy");
  assert.doesNotMatch(html, /<a href="#update-hub" class="nav-primary-link">/, "«Datos» ya no es entrada principal: es alias de Registrar");
  // V3-5 relegó `#debt-roadmap`: ya no basta con que aparezca tras los escenarios nuevos, tiene que
  // estar dentro de «Versiones anteriores». Lo primero lo cumpliría también si se hubiera quedado en
  // Decidir, así que la comprobación se aprieta en vez de dejarla pasando por el sitio equivocado.
  assert.ok(scenarios < debtRoadmap, "Plan de deuda debe aparecer tras los escenarios nuevos");
  assert.ok(dataLabel > 0 && legacyLabel > dataLabel, "«Versiones anteriores» cierra el menú avanzado");
  assert.ok(debtRoadmap > legacyLabel, "Plan de deuda ya no está en Decidir: se relegó en V3-5");
  assert.ok(dataLabel < dataEntry, "Carga de datos sigue en Datos");
  // Bloque 5 (C-14, 20 de agosto) retira «Datos y auditoría» del menú avanzado: ya no tiene enlace
  // propio ahí, solo el acceso de solo lectura desde el catálogo de Laboratorio.
  assert.doesNotMatch(html, /href="#data-audit" data-e17-group="legacy"/);
  // M-1 (14 de agosto) promueve Movimientos de «Versiones anteriores» a enlace principal, bajo
  // «Día a día» junto a Hoy — supera la relegación de V4-6, que solo hablaba del menú avanzado.
  assert.match(html, /<a href="#movements" class="nav-primary-link">/);
  assert.doesNotMatch(html, /<a href="#movements" data-e17-group="legacy">/);
  assert.match(html, /id="visual-detail"[^>]*view-section|view-section[^>]*id="visual-detail"/);
  assert.match(html, /id="update-hub"[^>]*view-section|view-section[^>]*id="update-hub"/);
  assert.match(html, /id="debt-roadmap"[^>]*view-section|view-section[^>]*id="debt-roadmap"/);
  assert.match(app, /case "update-data":\s*renderMonthlyDetails\(\)/);
  assert.match(app, /case "visual-detail":\s*renderVisualDetail\(\)/);
  assert.match(app, /case "update-hub":\s*renderUpdateHub\(\)/);
});

// Canario de la composición del menú avanzado: cada relegación lo actualiza a propósito, y una
// pantalla que desapareciera del menú sin querer rompería esta prueba en vez de pasar inadvertida.
test("el menú avanzado tiene exactamente los enlaces esperados en cada grupo", () => {
  const links = [...html.matchAll(/<a href="#([\w-]+)" data-e17-group="(\w+)">/g)];
  const byGroup = links.reduce((groups, match) => {
    (groups[match[2]] ||= []).push(match[1]);
    return groups;
  }, {});

  // V4-4 añade «Importar extracto en 4 pasos» al frente del grupo Datos: es el primer paso del
  // flujo (importar antes de registrar a mano lo que quede). A17-1 añade el widget de solo lectura
  // por delante de eso: no es un paso del flujo de datos, es un atajo de consulta. OPT-25 (fase 6,
  // 11 sept. 2026) añade «Continuidad, compartir y archivo» al final: un único enlace nuevo bajo
  // este mismo label, con las 4 tarjetas que salieron de Ajustes › Datos y exportación. OPT-25
  // (fase 7) añade el acceso rápido a Laboratorio, que enlaza a #ajustes (no tiene ruta propia).
  assert.deepEqual(byGroup.data, ["widget", "datos-importar", "registrar-mes", "data-entry", "conciliar", "herramientas-datos", "ajustes"]);
  // El grupo relegado sigue el orden que tenían las pantallas en el propio menú: primero lo que
  // estaba en Decidir (V3-5, según su posición original) y en Analizar (V2-8), luego Datos (V4-6)
  // y por último Cierre (V5-3, con «operations-manual» como única superviviente del bloque 5).
  // V1-4 añade las cuatro últimas heredadas de Decidir: iban justo después de `#asesor-decision`
  // en el menú original, que es después de las tres de deuda (V3-5) y antes de `#visual-detail`
  // (primera de Analizar, V2-8) — la misma regla de posición original que las trece anteriores.
  // Bloque 5 (E-14/A-12/C-14, 20 de agosto) retira siete heredadas de este grupo: las tres de
  // simulación (new-life-simulation, simulator, new-life-definitive), las dos visuales de Análisis
  // (savings-plan, cashflow) y las dos de conciliación de Cierre (data-audit, reconciliation). Las
  // siete siguen en el catálogo de Laboratorio, con su botón de solo lectura como único acceso.
  assert.deepEqual(byGroup.legacy, [
    "debt-roadmap",
    "debt-liquidation-plan",
    "debt-control",
    "executive-advisor",
    "virtual-advisor",
    "savings-agent",
    "alerts-center",
    "visual-detail",
    "update-data",
    // M-1 (14 de agosto) promueve "movements" a enlace principal bajo «Día a día»: sale de aquí.
    "operations-manual",
  ]);
  assert.deepEqual(byGroup.assistants, ["asesor-decision"]);
  // D-1 (15 de agosto) añade «Contratos de deuda» junto a Ruta y Comparar, como tercera pestaña
  // de Deuda. D-15 (21 de agosto) añade «Simulador visual de deuda» como cuarta pestaña, promovida
  // desde el `<details>` de compatibilidad que vivía dentro de `#debt-roadmap` (grupo legacy, sin
  // tocar): el enlace nuevo entra en `analysis`, junto al resto de Deuda.
  // FASE 1 (P-2, 26 de agosto) añade «Presupuesto del mes» al grupo Analizar, justo delante de
  // Análisis: primer paso del seguimiento diario de presupuesto antes de la lectura ejecutiva.
  // FASE 7 (TRACK-3, 27 de agosto) añade «Estado de la semana» justo detrás de Presupuesto del mes:
  // funde alertas de caja (E16), ritmo de presupuesto y vencimientos de objetivos (E15) en una sola
  // lectura de solo lectura.
  // OPT-25 (reorganización de Ajustes, opción B, 11 sept. 2026) añade «Comparadores y simuladores
  // de seguros» (fase 1), «Calculadoras y comparadores fiscales» (fase 2), «Segunda opinión»
  // (fase 3), «Comparadores de patrimonio e inversión» (fase 4) y un enlace de «Análisis de
  // previsión» bajo el label Analizar ya existente (fase 5) — reutiliza el grupo "analysis" ya
  // existente en vez de crear uno propio, así no toca el fieldset de preferencias.
  // I1 (Contabilidadcasa 2.0) añade las 5 pestañas del hub Inversión (Cartera/Rebalanceo/Fiscal/
  // Apalancamiento/Jubilación), mismo patrón que las 4 de Deuda de arriba: diecinueve + cinco.
  // Ola 1 (entrega 1) añade «Planificación de partidas» al frente de Analizar: sale del menú
  // principal (pasa a pestaña de Plan) y conserva aquí un enlace propio, que además resalta y abre
  // el desplegable cuando se está en esa pantalla.
  // 14/11/2026: Deuda › Préstamo para saldar (petición del hogar), quinta pestaña de Deuda: veintiséis y cuarenta y cuatro.
  // 29/11/2026: N3, Patrimonio › Resumen (la portada del destino Patrimonio), con su enlace en el clásico: veintisiete y cuarenta y cinco.
  assert.equal(byGroup.analysis.length, 27, "Decidir, Analizar, Seguros, Fiscal, Segunda opinión, Patrimonio e Inversión suman veintisiete enlaces con Patrimonio › Resumen");
  // A17-1 añade el widget de solo lectura: treinta enlaces. OPT-25 añade Seguros, Fiscal, Segunda
  // opinión, Patrimonio y Análisis de previsión: treinta y cinco.
  // OPT-25 fase 6 añade «Continuidad, compartir y archivo» al grupo Datos; fase 7 añade el acceso
  // rápido a Laboratorio: treinta y siete, cierre del plan de 7 fases. I1 añade las 5 de
  // Inversión: cuarenta y dos.
  assert.equal(links.length, 45, "cuarenta y cinco enlaces en el menú avanzado con Patrimonio › Resumen (29/11/2026)");
});
