// Rediseño · fase C2 (docs/rediseno/HANDOFF.md §5 «C2 · Plan › Previsión», referencias/png/Prevision.png y PrevisionDesktop.png)
// ampliada por FX-10 (BACKLOG_NOVIEMBRE_OLEADA_1.md; docs/PROPUESTA_OCTAVA_AUDITORIA_2026-11-05.md §6).
//
// Plan › Previsión v2: arriba el punto más bajo del horizonte con su fecha y lo que queda sobre el suelo; el gráfico único de
// previsión (ChartKit.forecastPlotHtml, FX-11) con lo de hoy, el plan, el suelo y los cobros como hitos; y «Lo que viene» con
// los pagos y cobros grandes y si su día es cierto o estimado (FX-12). Horizonte 3 m · 12 m · 24 m · Hasta 2036 (D-N2, la
// recomendación de Claude, a la espera de que el hogar la confirme). Solo con el tema v2.
//
// No calcula nada nuevo: lee la trayectoria del motor diario (canonicalDailyEngineRuns.active), la misma que usan Hoy y el
// titular de Previsión mensual (FX-01, FX-02), el suelo de Hoy y de la banda de caja, y el contrato de cifras para redondear
// y decir las fechas (canonical-forecast-contract.js). La tabla de meses de siempre sigue entera tras «Ver todo el detalle»;
// el plan B, el puente y el mapa de pagos siguen a la vista debajo. No se retira nada.
// Script clásico con defer, cargado antes de app.js (mismo scope global que el resto de views/*.js).

const PREVISION_V2_HORIZONTES = Object.freeze([
  Object.freeze({ id: "3m", label: "3 m", dias: 91, paso: 1, titulo: "de los próximos 3 meses" }),
  Object.freeze({ id: "12m", label: "12 m", dias: 365, paso: 7, titulo: "de los próximos 12 meses" }),
  Object.freeze({ id: "24m", label: "24 m", dias: 730, paso: 14, titulo: "de los próximos 24 meses" }),
  Object.freeze({ id: "full", label: "Hasta 2036", dias: Infinity, paso: "mes", titulo: "de aquí al final del plan" }),
]);
// FX-12 (9/11/2026): «Lo que viene» y los hitos del gráfico, desde un umbral que se elige (150 € por defecto, como la propuesta)
// y se recuerda en este dispositivo.
const PREVISION_V2_UMBRALES = Object.freeze([150, 300, 1000]);
const PREVISION_V2_UMBRAL_KEY = "prevision-v2-umbral";
// FX-13 (10/11/2026): «Total · Por cuenta» en el gráfico, recordado en este dispositivo.
const PREVISION_V2_VISTA_KEY = "prevision-v2-vista";

let previsionV2Detalle = false; // «Ver todo el detalle», hasta recargar
let previsionV2Escenario = ""; // FX-20: la prueba de estrés superpuesta, o «guardado:<id>» para un escenario guardado; hasta recargar
let previsionV2Segunda = ""; // FX-20 (7/11): una segunda prueba a la vez, sobre la misma trayectoria; hasta recargar
let previsionV2SinInciertosAntes = null; // PV-5: la vista de antes de «Ver sin ingresos probables e inciertos» ({ escenario, segunda }), para volver a ella al cerrar
const previsionV2Params = { concept: "", months: 3, points: 1, amount: 3000 }; // FX-21 (D-N3): de quién, cuántos meses y cuántos puntos
// FX-22: lo que se escribe en «¿Y si…?», tal cual (texto de los campos), hasta recargar. «months» 0 = hasta el final del plan.
const previsionV2YSi = { unico: { amount: "", date: "" }, ingreso: { delta: "", from: "", months: "3" }, gasto: { delta: "", from: "", months: "3" }, aplazar: { key: "", months: "1" } };
const previsionV2Cache = new Map(); // FX-21: cada prueba se calcula una vez por trayectoria del plan y parámetros
let previsionV2Dia = { date: "", fijado: false }; // FX-10 PR-2: el día del panel; sin fijar, sigue al ratón
let previsionV2Pulsado = false; // un clic, un toque o una tecla sobre el gráfico fija el día
let previsionV2Ultimo = null; // lo último pintado, para repintar solo el panel al recorrer el gráfico
let previsionV2ConfianzaAbierta = false; // FX-31: la hoja de la insignia, hasta recargar
let previsionV2CambiosAbierta = false; // FX-40: la hoja «por qué» de lo que ha cambiado, hasta recargar
let previsionV2VieneAbierto = false; // FX-12: «Lo que viene» sigue abierto al cambiar el umbral o repintar, hasta recargar
let previsionV2SupuestosAbierto = false; // FX-51: «Con estos supuestos» sigue abierto al repintar, hasta recargar
const PREVISION_V2_FOTOS = "prevision-v2-fotos"; // FX-40: fotos ligeras de la previsión en cada visita, en este dispositivo
let previsionV2GuardarAviso = null; // FX-21: por qué no se ha podido guardar la prueba ({ firma, text }), hasta la siguiente

/** Los motores de siempre (mensual, entrada diaria y diario), los mismos que pintan la trayectoria del plan. */
function previsionV2Deps() {
  return {
    monthly: globalThis.FinanceCanonicalEngine,
    dailyInput: globalThis.FinanceCanonicalDailyInput,
    daily: globalThis.FinanceCanonicalDailyEngine,
    dailyOptions: { operatingReserve: state?.operatingReserve },
  };
}

/**
 * La entrada del plan de la línea que se pinta (canonicalDailyEngineRuns.active): con los proyectos aprobados y las liquidaciones de
 * deuda programadas (projectPlan.outflows), como Escenarios. Sin ellas, una prueba se comparaba con otro plan: con una obra de
 * 4.000 € en diciembre, un imprevisto de 3.000 € dejaba el 31/12 1.000 € por encima del plan (8/11/2026).
 */
function previsionV2Entrada() {
  return canonicalEngineInput(typeof projectPlan !== "undefined" ? projectPlan?.outflows || [] : [], {});
}

/**
 * El suelo de la cuenta corriente (decisión del hogar del 6/11/2026): la reserva operativa de Ajustes, la misma que el motor deja en
 * la cuenta al traspasar el excedente al ahorro; sin reserva, 0 € (no quedar en descubierto). No es el colchón heredado de 2.500 €,
 * que el motor no usa.
 */
function previsionV2SueloCuenta() {
  const reserva = Number(state?.operatingReserve || 0);
  return Number.isFinite(reserva) && reserva > 0 ? reserva : 0;
}

/** Lo que hay que pasar del ahorro, redondeado hacia arriba (a la decena hasta 1.000 €, a la centena después): quedarse corto no sirve. */
/** WP-37 (8/11/2026): sin suelo fijado en Ajustes, la app usa el inicial (1.500 €); se dice, en vez de presentarlo como vuestro. */
function previsionV2SueloInicial() {
  const raw = state?.liquidityFloor;
  return raw === null || raw === undefined || raw === "";
}

function previsionV2HaciaArriba(value) {
  const paso = value < 1000 ? 10 : 100;
  return Math.ceil(Number(value) / paso) * paso;
}

/** «se queda en descubierto el 8 ene» o «baja de su reserva de 1.000 € el 8 ene». */
function previsionV2CuentaVerbo(cuenta, today) {
  return cuenta.floor > 0 ? `baja de su reserva de ${money(cuenta.floor)} el ${previsionV2Fecha(cuenta.crossDate, today)}` : `se queda en descubierto el ${previsionV2Fecha(cuenta.crossDate, today)}`;
}

/** Un saldo que puede ser negativo, redondeado según su horizonte (FX-04) y con el signo menos de verdad. */
function previsionV2Saldo(value, date, today) {
  const contract = globalThis.FinanceCanonicalForecastContract;
  const redondeado = contract ? contract.roundForHorizon(value, contract.daysBetween(today, date)) : Math.round(value);
  return redondeado < 0 ? `−${money(-redondeado)}` : money(redondeado);
}

/** La frase de la cuenta corriente: cuándo cruza, hasta dónde baja y cuánto pasar del ahorro antes (o que el ahorro no alcanza). */
function previsionV2CuentaFrase(cuenta, today) {
  const hasta = `hasta ${previsionV2Saldo(cuenta.low.value, cuenta.low.date, today)} el ${previsionV2Fecha(cuenta.low.date, today)}`;
  const importe = money(previsionV2HaciaArriba(cuenta.gap));
  if (cuenta.sweep) return `la cuenta corriente ${previsionV2CuentaVerbo(cuenta, today)} (${hasta}): bastaría con traspasar unos ${importe} menos al ahorro el ${previsionV2Fecha(cuenta.sweep.date, today)}${cuenta.sweep.label ? ` («${cuenta.sweep.label}»)` : ""}`;
  return cuenta.coveredBySavings
    ? `la cuenta corriente ${previsionV2CuentaVerbo(cuenta, today)} (${hasta}): habría que pasar unos ${importe} del ahorro antes de ese día`
    : `la cuenta corriente ${previsionV2CuentaVerbo(cuenta, today)} (${hasta}) y el ahorro de ese día no alcanza para cubrirlo`;
}

/**
 * FX-21 · Euribor: la revisión de cada hipoteca con los datos de Deuda › Contratos (WP-20, revision-tipo-ui.js) y el Euribor
 * tecleado. Devuelve las revisiones calculables o lo que falta para calcularlas.
 */
function previsionV2Revisiones(today) {
  const engine = globalThis.FinanceCanonicalRateReview;
  if (!engine || typeof revisionMortgages !== "function" || typeof revisionEvaluate !== "function") return { reviews: [], missing: ["la revisión del tipo (Deuda › Contratos)"] };
  const hipotecas = revisionMortgages(today);
  if (!hipotecas.length) return { reviews: [], missing: ["una hipoteca activa en Deuda › Contratos, con capital pendiente y plazos"] };
  const store = revisionLoad();
  const results = hipotecas.map((hipoteca) => revisionEvaluate(engine, hipoteca, store.byContract[hipoteca.id] || {}, today));
  const reviews = results.filter((result) => result.status === "ok" && Number(result.currentPayment) > 0);
  if (reviews.length) return { reviews, missing: [] };
  const missing = results.flatMap((result) => (result.status === "ok" ? ["la cuota actual del contrato"] : result.missing || []));
  return { reviews: [], missing: [...new Set(missing)] };
}

/** Los parámetros de la prueba elegida, ya resueltos: el titular por defecto es el de mayor sueldo; el Euribor, con sus cuotas. */
function previsionV2ParamsFor(id, input, today) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  if (id === "sueldo-menos") {
    const lista = S.titulares(input, today);
    const concept = lista.some((item) => item.concept === previsionV2Params.concept) ? previsionV2Params.concept : lista[0]?.concept || "";
    return { concept, months: previsionV2Params.months, titulares: lista };
  }
  if (id === "euribor") {
    const { reviews, missing } = previsionV2Revisiones(today);
    const shocks = reviews.length ? S.euriborShocks(reviews, previsionV2Params.points, globalThis.FinanceCanonicalRateReview.payment) : [];
    return { points: previsionV2Params.points, shocks, missing };
  }
  if (id === "imprevisto") return { amount: previsionV2Params.amount };
  if (id === "ysi") return previsionV2YSiParams(today);
  return {};
}

// ---- FX-22 · «¿Y si…?» (9/11/2026) ---------------------------------------------------------------------------------------
// La prueba que escribe el hogar, con tres palancas que se suman: un gasto único (importe y día), un cambio de ingreso al mes y un
// cambio de gasto al mes (con signo, desde un mes, durante N meses o hasta el final). Responde «¿nos lo podemos permitir?» con el
// mismo motor, la misma tabla y «Guardar como escenario» (canonical-stress-scenarios.js applyYSi y toDecisions).

function previsionV2Importe(texto) {
  const limpio = String(texto ?? "").trim();
  if (!limpio) return 0;
  const valor = typeof parseAmountField === "function" ? parseAmountField(limpio) : Number(limpio.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(Number(valor)) ? Number(valor) : 0;
}

function previsionV2YSiParams(today) {
  const siguiente = previsionV2AddDays(`${today.slice(0, 7)}-28`, 7).slice(0, 7);
  const unicoImporte = previsionV2Importe(previsionV2YSi.unico.amount);
  return {
    unico: unicoImporte > 0 ? { amount: unicoImporte, date: previsionV2YSi.unico.date || previsionV2AddDays(today, 30) } : null,
    ingreso: { delta: previsionV2Importe(previsionV2YSi.ingreso.delta), from: previsionV2YSi.ingreso.from || siguiente, months: Number(previsionV2YSi.ingreso.months) || 0 },
    gasto: { delta: previsionV2Importe(previsionV2YSi.gasto.delta), from: previsionV2YSi.gasto.from || siguiente, months: Number(previsionV2YSi.gasto.months) || 0 },
    aplazar: previsionV2YSi.aplazar.key ? { key: previsionV2YSi.aplazar.key, months: Number(previsionV2YSi.aplazar.months) || 1 } : null,
  };
}

// ---- FX-22 PR-2 · aplazar un pago (10/11/2026) -----------------------------------------------------------------------------
// La cuarta palanca: un pago del plan de los próximos 90 días (desde el umbral de «Lo que viene»), 1, 2 o 3 meses después, al mismo día.
// Se llega desde la palanca o desde el panel del día («Aplazar» junto a cada pago). En vez del clic largo en el gráfico que pedía la
// propuesta, el panel del día lleva los dos atajos a la vista: un gesto escondido no se descubre, choca con recorrer el gráfico con el
// dedo y no tiene equivalente de teclado.
const PREVISION_V2_APLAZAR_DIAS = 90;
const previsionV2AplazablesCache = new WeakMap();

/** Los pagos que se pueden aplazar desde hoy hasta el final del plan (para los botones del panel del día), una vez por trayectoria. */
function previsionV2Aplazables(today) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  const rows = previsionV2Ultimo?.rows;
  if (!S?.pagosAplazables || typeof canonicalEngineInput !== "function") return [];
  const cached = rows ? previsionV2AplazablesCache.get(rows) : null;
  if (cached?.today === today) return cached.pagos;
  const pagos = S.pagosAplazables(previsionV2Entrada(), { from: today, to: "9999-12-31" });
  if (rows) previsionV2AplazablesCache.set(rows, { today, pagos });
  return pagos;
}

/** La clave de un movimiento del día, la misma que da pagosAplazables (fecha|partida|concepto; el proyecto, sin concepto). */
function previsionV2ClaveDia(event, date) {
  return `${event.date || date}|${event.field}|${event.field === "projectOutflow" ? "" : event.label || ""}`;
}

/** La palanca «Aplazar un pago»: los pagos de los próximos 90 días desde el umbral, y el elegido aunque quede fuera. */
function previsionV2AplazarHtml(today) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  if (!S?.pagosAplazables) return "";
  const fin = previsionV2AddDays(today, PREVISION_V2_APLAZAR_DIAS);
  const todos = previsionV2Aplazables(today);
  const elegido = previsionV2YSi.aplazar.key;
  const lista = todos.filter((pago) => (pago.date <= fin && pago.amount >= previsionV2Umbral()) || pago.key === elegido);
  const texto = (pago) => `${pago.concept} · ${money(pago.amount)} · ${previsionV2Fecha(pago.date, today)}`;
  const opciones = [`<option value="">Ninguno</option>`, ...lista.map((pago) => `<option value="${escapeHtml(pago.key)}"${pago.key === elegido ? " selected" : ""}>${escapeHtml(texto(pago))}</option>`)].join("");
  const meses = S.APLAZAR_MESES.map((n) => `<option value="${n}"${String(n) === String(previsionV2YSi.aplazar.months) ? " selected" : ""}>${n} ${n === 1 ? "mes" : "meses"} después</option>`).join("");
  return `<fieldset class="prev-v2-ysi-palanca">
      <legend>Aplazar un pago</legend>
      <label><span>Qué pago</span><select id="prevV2YSi-aplazar-key" data-prevision-v2-ysi="aplazar.key">${opciones}</select></label>
      <label><span>Cuándo</span><select id="prevV2YSi-aplazar-months" data-prevision-v2-ysi="aplazar.months">${meses}</select></label>
    </fieldset>`;
}

function previsionV2YSiHtml(params, today) {
  const meses = typeof canonicalEngineInput === "function" ? (previsionV2Entrada().months || []).map((month) => month.monthKey).filter((key) => key > today.slice(0, 7)).slice(0, 24) : [];
  const mesTexto = (key) => (typeof escenarioMotorMonthLabel === "function" ? escenarioMotorMonthLabel(key) : key);
  const durante = [["1", "1 mes"], ["3", "3 meses"], ["6", "6 meses"], ["12", "12 meses"], ["0", "hasta el final"]];
  const opciones = (lista, actual) => lista.map(([valor, texto]) => `<option value="${escapeHtml(valor)}"${String(valor) === String(actual) ? " selected" : ""}>${escapeHtml(texto)}</option>`).join("");
  const palanca = (clave, titulo, ayuda) => `<fieldset class="prev-v2-ysi-palanca">
      <legend>${escapeHtml(titulo)}</legend>
      <label><span>${escapeHtml(ayuda)}</span><input type="text" inputmode="decimal" autocomplete="off" id="prevV2YSi-${clave}-delta" data-prevision-v2-ysi="${clave}.delta" value="${escapeHtml(previsionV2YSi[clave].delta)}" placeholder="0"></label>
      <label><span>Desde</span><select id="prevV2YSi-${clave}-from" data-prevision-v2-ysi="${clave}.from">${opciones(meses.map((key) => [key, mesTexto(key)]), params[clave]?.from)}</select></label>
      <label><span>Durante</span><select id="prevV2YSi-${clave}-months" data-prevision-v2-ysi="${clave}.months">${opciones(durante, previsionV2YSi[clave].months)}</select></label>
    </fieldset>`;
  const fin = previsionV2Entrada().months?.at(-1)?.monthKey;
  return `<div class="prev-v2-opciones prev-v2-ysi">
    <fieldset class="prev-v2-ysi-palanca">
      <legend>Un gasto único</legend>
      <label><span>Importe (€)</span><input type="text" inputmode="decimal" autocomplete="off" id="prevV2YSi-unico-amount" data-prevision-v2-ysi="unico.amount" value="${escapeHtml(previsionV2YSi.unico.amount)}" placeholder="0"></label>
      <label><span>Día</span><input type="date" id="prevV2YSi-unico-date" data-prevision-v2-ysi="unico.date" min="${escapeHtml(previsionV2AddDays(today, 1))}"${fin ? ` max="${escapeHtml(`${fin}-28`)}"` : ""} value="${escapeHtml(params.unico?.date || previsionV2YSi.unico.date || previsionV2AddDays(today, 30))}"></label>
    </fieldset>
    ${palanca("ingreso", "Ingreso al mes", "Cambio (€, con − si baja)")}
    ${palanca("gasto", "Gasto al mes", "Cambio (€, con − si baja)")}
    ${previsionV2AplazarHtml(today)}
    <p class="e19-kpi-note">Se suman todas. Se calcula al salir de cada campo; no cambia el plan.</p>
  </div>`;
}

/** PV-5: vuelve a la vista de antes de «Ver sin ingresos probables e inciertos» (sin nada guardado, a «Solo el plan»). */
function previsionV2SinInciertosCerrar() {
  const antes = previsionV2SinInciertosAntes;
  previsionV2SinInciertosAntes = null;
  previsionV2Escenario = antes?.escenario || "";
  previsionV2Segunda = antes?.escenario ? antes.segunda || "" : "";
}

/** FX-22 PR-2: desde el panel del día, «Aplazar» un pago o «¿Y si…?» ese día abren «¿Y si…?» con ese dato ya puesto y el foco en su campo. */
function previsionV2IrYSi(aplazar, ysiDia) {
  previsionV2Escenario = "ysi";
  previsionV2Segunda = "";
  if (aplazar) previsionV2YSi.aplazar.key = aplazar.dataset.previsionV2Aplazar;
  else previsionV2YSi.unico.date = ysiDia.dataset.previsionV2YsiDia;
  globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
  previsionV2Render();
  qs(aplazar ? "prevV2YSi-aplazar-key" : "prevV2YSi-unico-amount")?.focus();
}

/**
 * PV-5: cerrar «Ver sin ingresos probables e inciertos» (su botón o volver a pulsar su chip) devuelve la vista de antes, con el foco en su chip (true: atendido).
 * Al abrirla se recuerda la vista de antes y se quita la segunda prueba; elegir otra prueba olvida esa vista. Abrir sigue el camino de siempre (false).
 */
function previsionV2SinInciertosClic(event) {
  const id = globalThis.FinancePrevisionSinInciertos?.ID;
  if (!id) return false;
  const chip = event.target.closest("[data-prevision-v2-prueba]");
  if (event.target.closest("[data-prevision-v2-sin-inciertos-cerrar]") || (chip?.dataset.previsionV2Prueba === id && previsionV2Escenario === id)) {
    previsionV2SinInciertosCerrar();
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    previsionV2Render();
    qs("planPrevisionV2")?.querySelector(`[data-prevision-v2-prueba="${id}"]`)?.focus();
    return true;
  }
  if (chip?.dataset.previsionV2Prueba === id) {
    previsionV2SinInciertosAntes = { escenario: previsionV2Escenario, segunda: previsionV2Segunda };
    previsionV2Segunda = "";
  } else if (chip) previsionV2SinInciertosAntes = null;
  return false;
}

/** FX-21: la prueba de estrés con los motores de siempre (canonical-stress-scenarios.js), calculada solo al elegirla. */
function previsionV2Prueba(id, rows, today, to, floor) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  if (!S || !id || typeof canonicalEngineInput !== "function") return null;
  let result = null;
  try {
    const input = previsionV2Entrada();
    const params = previsionV2ParamsFor(id, input, today);
    const checkingFloor = previsionV2SueloCuenta();
    const key = `${id}|${to}|${floor}|${checkingFloor}|${JSON.stringify(params)}`;
    const cached = previsionV2Cache.get(key);
    if (cached && cached.rows === rows) return cached.result;
    result = S.evaluate(id, input, rows, previsionV2Deps(), { today, to, floor, checkingFloor, params });
    if (result) {
      result.params = params;
      result.decisions = S.toDecisions(result, input); // FX-21: lo que «Guardar como escenario» llevaría a Escenarios
    }
    previsionV2Cache.set(key, { rows, result });
  } catch {
    result = null; // sin prueba si el motor no puede recalcular: la previsión del plan se enseña igual
  }
  return result;
}

/**
 * FX-20 · dos pruebas a la vez: la elegida y la segunda, sobre la misma entrada del plan (canonical-stress-scenarios.js
 * evaluateCombined), con los mismos parámetros que cada una tiene sola. `paramsById` guarda los de cada una para sus opciones.
 */
function previsionV2PruebaDoble(ids, rows, today, to, floor) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  if (!S?.evaluateCombined || ids.length !== 2 || typeof canonicalEngineInput !== "function") return null;
  let result = null;
  try {
    const input = previsionV2Entrada();
    const paramsById = Object.fromEntries(ids.map((id) => [id, previsionV2ParamsFor(id, input, today)]));
    const checkingFloor = previsionV2SueloCuenta();
    const key = `doble|${ids.join("+")}|${to}|${floor}|${checkingFloor}|${JSON.stringify(paramsById)}`;
    const cached = previsionV2Cache.get(key);
    if (cached && cached.rows === rows) return cached.result;
    result = S.evaluateCombined(ids.map((id) => ({ id, params: paramsById[id] })), input, rows, previsionV2Deps(), { today, to, floor, checkingFloor });
    if (result) {
      result.paramsById = paramsById;
      result.decisions = S.toDecisions(result, input);
    }
    previsionV2Cache.set(key, { rows, result });
  } catch {
    result = null;
  }
  return result;
}

/** Las pruebas de una prueba: ella sola, o las dos de una combinación (cada una con su preset, sus parámetros y lo que cambió). */
function previsionV2Partes(prueba) {
  return Array.isArray(prueba?.parts) ? prueba.parts : prueba ? [prueba] : [];
}

// ---- FX-20 · un escenario guardado en «Comparar con» (8/11/2026) -----------------------------------------------------------
// Los de Escenarios › Guardados que no están en el plan: los aplicados ya cuentan en la línea del plan (sus pagos de deuda van en
// projectPlan) y superponerlos los contaría dos veces. Se resuelven con el motor de Escenarios, con sus guardarraíles, sobre la
// misma entrada que la línea del plan, y se recalculan por días como las pruebas (canonical-stress-scenarios.js evaluateResolved).

const PREVISION_V2_GUARDADO = "guardado:";

function previsionV2Guardados() {
  if (typeof loadEscenarioMotorSaved !== "function" || typeof runEscenarioMotor !== "function") return [];
  return loadEscenarioMotorSaved().filter((entry) => entry?.id && !entry.archived && !["aplicado", "vigente"].includes(entry.estado) && Array.isArray(entry.decisiones) && entry.decisiones.length);
}

/** El nombre del escenario, recortado para la línea del gráfico y la cabecera de la tabla (a 390 px caben unas 22 letras). */
function previsionV2NombreCorto(nombre) {
  const limpio = String(nombre || "Escenario").replace(/^Prueba · /, "").trim();
  return limpio.length > 22 ? `${limpio.slice(0, 21).trimEnd()}…` : limpio;
}

/** El id del escenario guardado elegido en «Comparar con», o "". */
function previsionV2GuardadoElegido() {
  return previsionV2Escenario.startsWith(PREVISION_V2_GUARDADO) ? previsionV2Escenario.slice(PREVISION_V2_GUARDADO.length) : "";
}

/** «O un escenario guardado»: el selector con los que no están en el plan; sin ninguno, nada. */
function previsionV2GuardadoSelectorHtml(elegido) {
  const guardados = previsionV2Guardados();
  if (!guardados.length) return "";
  const opciones = guardados.map((entry) => `<option value="${escapeHtml(entry.id)}"${entry.id === elegido ? " selected" : ""}>${escapeHtml(entry.nombre || "Escenario guardado")}</option>`).join("");
  return `<div class="prev-v2-opcion prev-v2-guardados"><label class="prev-v2-comparar-titulo" for="prevV2Guardado">O un escenario guardado</label><select id="prevV2Guardado" data-prevision-v2-guardado><option value="">Ninguno</option>${opciones}</select></div>`;
}

/** Por qué no se puede enseñar el escenario guardado elegido, con el camino a Escenarios. */
function previsionV2GuardadoFalloHtml(prueba) {
  const motivo = prueba?.reason === "ninguna-aplicada" ? "Ninguna decisión de este escenario se aplica con los datos de ahora." : "Este escenario no se puede calcular con los datos de ahora.";
  return `<p class="prev-v2-impacto-nota e19-kpi-note" role="status">${motivo} <button type="button" class="hoy-v2-link" data-prevision-v2-nav="escenario-guardados">Ver en Escenarios</button></p>`;
}

function previsionV2PruebaGuardada(id, rows, today, to, floor) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  const entry = previsionV2Guardados().find((item) => item.id === id);
  if (!S?.evaluateResolved || !entry) return null;
  let result = null;
  try {
    const checkingFloor = previsionV2SueloCuenta();
    const key = `guardado|${id}|${JSON.stringify(entry.decisiones)}|${entry.guardrailValue ?? ""}|${to}|${floor}|${checkingFloor}`;
    const cached = previsionV2Cache.get(key);
    if (cached && cached.rows === rows) return cached.result;
    const input = previsionV2Entrada();
    const guardrail = Number(entry.guardrailValue);
    const resolved = runEscenarioMotor(input, entry.decisiones, Number.isFinite(guardrail) && guardrail > 0 ? guardrail : null);
    result = S.evaluateResolved(resolved, input, rows, previsionV2Deps(), { today, to, floor, checkingFloor, label: entry.nombre || "Escenario guardado", short: previsionV2NombreCorto(entry.nombre) });
    if (result) result.entry = { id: entry.id, nombre: entry.nombre || "Escenario guardado", decisiones: entry.decisiones.length };
    // FX-20 completa: con qué deudas acaba el escenario, para la deuda y el patrimonio a 24 meses.
    if (result?.applied) result.deuda = { finalState: resolved?.debtStateFinal || [], decisiones: entry.decisiones };
    previsionV2Cache.set(key, { rows, result });
  } catch {
    result = null;
  }
  return result;
}

function previsionV2Active() {
  return document.documentElement.dataset.tema === "v2";
}

function previsionV2HorizonteId() {
  try {
    const guardado = localStorage.getItem("prevision-v2-horizonte");
    return PREVISION_V2_HORIZONTES.some((h) => h.id === guardado) ? guardado : "3m";
  } catch {
    return "3m";
  }
}

function previsionV2AddDays(iso, days) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return isoLocalDate(date);
}

/** Los puntos del gráfico: cada día en 3 m, cada semana o quincena después y fin de mes hasta 2036. El día más bajo siempre entra. */
function previsionV2Serie(rows, today, horizonte) {
  const end = horizonte.dias === Infinity ? rows.at(-1)?.date || today : previsionV2AddDays(today, horizonte.dias);
  const tramo = rows.filter((row) => row.date >= today && row.date <= end && Number.isFinite(Number(row.total)));
  if (!tramo.length) return { tramo, puntos: [] };
  const low = globalThis.FinanceCanonicalForecastContract?.lowPoint(tramo, {});
  const elegido = (row, index) => index === 0 || index === tramo.length - 1 || row.date === low?.date
    || (horizonte.paso === "mes" ? row.date.slice(0, 7) !== tramo[index + 1]?.date.slice(0, 7) : index % horizonte.paso === 0);
  return { tramo, puntos: tramo.filter(elegido) };
}

function previsionV2Fecha(iso, today) {
  return globalThis.FinanceCanonicalForecastContract?.shortDateLabel(iso, today) || iso;
}

// ---- FX-10 PR-3 · El rango probable en el gráfico (3 m) -------------------------------------------------------------
// La propuesta octava (§6) pide, en 3 m, «diario con rango»: el área azul clara del gráfico único y «rango probable» en el panel del
// día. Sale de la banda de caja (WP-16, canonical-cash-band.js): las mismas entradas que su tarjeta, hasta 91 días desde hoy (el
// motor llega a 120 desde la fecha de los saldos). Se ancla a la línea del plan: cada día, el rango es la línea del plan más lo que
// la simulación se aparta de su propia trayectoria «según el plan» (p10 − central, p90 − central). Así no depende de que la banda
// y el motor diario partan del mismo saldo, y lo que mide es lo único que la banda sabe: que los pagos sin día confirmado pueden
// caer otro día. No recoge importes (FX-32, con 3 cierres).
//
// Lo que enseña con datos reales: el plan pone los pagos sin día confirmado el día 8 (antes de la nómina), y la simulación los
// reparte del 1 al 28. Por eso, a mitad de mes, la línea del plan puede quedar POR DEBAJO del rango: es el lado prudente, y se dice.
// Una simulación por trayectoria del plan (≈ 250 ms la primera vez): recorrer el gráfico no la repite.
const PREVISION_V2_RANGO_DIAS = 91;
const previsionV2RangoCache = new WeakMap();

function previsionV2Rango(rows, today) {
  const band = globalThis.FinanceCanonicalCashBand;
  if (!band?.simulate || typeof cashBandInput !== "function" || !Array.isArray(rows)) return null;
  const guardado = previsionV2RangoCache.get(rows);
  if (guardado && guardado.today === today) return guardado.rango;
  let rango = null;
  try {
    const input = cashBandInput(today);
    if (input?.events?.length) {
      const result = band.simulate({ ...input, horizonDays: Number(input.staleDays || 0) + PREVISION_V2_RANGO_DIAS });
      if (result?.status === "ok") {
        const plan = new Map(rows.map((row) => [row.date, Number(row.total)]));
        const dias = new Map();
        result.days.forEach((day) => {
          const total = plan.get(day.date);
          if (day.date < today || !Number.isFinite(total)) return;
          dias.set(day.date, { low: total + day.p10 - day.central, high: total + day.p90 - day.central });
        });
        rango = { dias, quality: result.quality, estimatedShare: result.dateCertainty?.estimatedShare ?? null, hasta: result.days.at(-1)?.date || "" };
      }
    }
  } catch {
    rango = null;
  }
  previsionV2RangoCache.set(rows, { today, rango });
  return rango;
}

/** El rango de un día, redondeado como el resto de la previsión (FX-04), o null si es una línea (sin pagos que puedan moverse). */
function previsionV2RangoDia(rango, date, today) {
  const dia = rango?.dias?.get(date);
  if (!dia) return null;
  const contract = globalThis.FinanceCanonicalForecastContract;
  const dias = contract.daysBetween(today, date);
  const low = contract.roundForHorizon(dia.low, dias);
  const high = contract.roundForHorizon(dia.high, dias);
  return high > low ? { low, high, raw: dia } : null;
}

/** ¿Queda la línea del plan fuera del rango ese día? «debajo» es lo normal a mitad de mes (los pagos sin día, el día 8). */
function previsionV2RangoLado(row, dia) {
  if (!dia) return "";
  const total = Number(row.total);
  if (total < dia.raw.low - 0.5) return "debajo";
  if (total > dia.raw.high + 0.5) return "encima";
  return "";
}

/** La nota bajo el gráfico, dentro de la figura: qué es el área azul y, si es ancho, por qué y cómo se estrecha. */
function previsionV2RangoNotaHtml(rango, puntos, today) {
  if (!rango || !puntos.some((row) => previsionV2RangoDia(rango, row.date, today))) return "";
  const debajo = puntos.some((row) => previsionV2RangoLado(row, previsionV2RangoDia(rango, row.date, today)) === "debajo");
  const ancho = rango.quality === "wide" && rango.estimatedShare !== null
    ? ` Es ancho porque el ${Math.round(rango.estimatedShare * 100)} % de lo que se mueve no tiene día confirmado: <button type="button" class="hoy-v2-link" data-prevision-v2-nav="planificacion-partidas" data-prevision-v2-cola>confirmar el día de los pagos grandes</button> lo estrecha.`
    : "";
  return `<p class="e19-kpi-note prev-v2-rango-nota">Área azul: el rango probable (8 de cada 10 casos), según qué día caigan los pagos; no recoge cambios de importe.${debajo ? " La línea del plan pone el día 8 los pagos sin día confirmado: es el lado prudente, y por eso algunos días queda por debajo del rango." : ""}${ancho}</p>`;
}

// N8 · seguimiento y D-N65 (29/11/2026): la previsión cuenta lo que os deben con fecha esperada, ese día, como un cobro (adelantos-ui.js
// lo mete en la entrada del motor, así que Hoy, Escenarios y esta pantalla dicen lo mismo). Debajo del gráfico se dice qué cuenta, cuánto
// peor quedaría la caja si no llega, y qué no cuenta y por qué (sin fecha, vencido o ya llegado sin emparejar).
function previsionV2AdelantosNotaHtml(today) {
  const r = typeof adelantosPrevision === "function" ? adelantosPrevision() : null;
  if (!r || !(r.contados.length || r.sinFecha.length || r.vencidos.length || r.yaLlegados.length)) return "";
  const n = (list, uno, varios) => (list.length === 1 ? uno : `${list.length} ${varios}`);
  const partes = [];
  if (r.contados.length) {
    const primero = r.contados[0];
    partes.push(r.contados.length === 1
      ? `La previsión cuenta ${money(r.total)} que os deben el ${previsionV2Fecha(primero.fecha, today)}, el día que esperáis cobrarlo. Si no llega, la caja estará ${money(r.total)} peor.`
      : `La previsión cuenta ${money(r.total)} que os deben (${r.contados.length}), cada uno el día que esperáis cobrarlo; el primero, el ${previsionV2Fecha(primero.fecha, today)}. Si no llegan, la caja estará ${money(r.total)} peor.`);
  }
  const fuera = [];
  if (r.sinFecha.length) fuera.push(n(r.sinFecha, "uno sin fecha", "sin fecha"));
  if (r.vencidos.length) fuera.push(n(r.vencidos, "uno que ya pasó de su fecha", "que ya pasaron de su fecha"));
  if (r.yaLlegados.length) fuera.push(n(r.yaLlegados, "uno que parece haber llegado ya (emparejadlo en Movimientos)", "que parecen haber llegado ya (emparejadlos en Movimientos)"));
  if (fuera.length) partes.push(`${r.contados.length ? "No cuenta" : "La previsión no cuenta"} ${money(r.noContado)}: ${fuera.join(", ").replace(/, ([^,]*)$/, " y $1")}.`);
  return `<p class="e19-kpi-note" data-prevision-adelantos>${escapeHtml(partes.join(" "))}</p>`;
}

/** La lectura de un punto del gráfico (y su texto para lectores de pantalla): el saldo y el margen, redondeados como el panel. El
 *  detalle de lo que mueve el día está en el panel del día (FX-10 PR-2), no se repite aquí. Con el rango (3 m), también el rango. */
function previsionV2Lectura(row, floor, today, rango = null) {
  const contract = globalThis.FinanceCanonicalForecastContract;
  const margen = Number(row.total) - floor;
  const margenDicho = money(contract.roundForHorizon(Math.abs(margen), contract.daysBetween(today, row.date)));
  const dia = previsionV2RangoDia(rango, row.date, today);
  return `${previsionV2Fecha(row.date, today)}: ${previsionV2Saldo(Number(row.total), row.date, today)} previstos · ${margen < 0 ? `${margenDicho} por debajo del suelo` : `${margenDicho} sobre el suelo`}${dia ? ` · rango probable ${money(dia.low)} – ${money(dia.high)}` : ""}.`;
}

// N31 (D-N74 C2): «¿qué es esto?» en el término (views/que-es.js). Sin ese fichero, el texto sale tal cual.
const previsionV2QueEs = (id, texto) => (typeof queEs === "function" ? queEs(id, texto) : texto);

// N90 (D-N81, 8/12/2026, arreglo E1 de H7): de cuándo es la previsión, en una línea. Solo lee (canonical-ocurrencias.js · anclaje): no
// cambia ninguna cifra. Dice desde qué saldo y qué extracto parte, si el día que se explica cae el 8 por convención y si el saldo es más
// reciente que el extracto (entonces un pago de hoy que ya se cobró está restado dos veces).
function previsionV2AnclajeHtml(rows, fecha, today, etiqueta) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!O?.anclaje) return "";
  let lastMovement = null;
  try {
    const movs = typeof canonicalLedgerTransactions === "function" ? canonicalLedgerTransactions() || [] : [];
    lastMovement = movs.map((row) => String(row?.date || "").slice(0, 10)).filter(Boolean).sort().at(-1) || null;
  } catch {
    lastMovement = null;
  }
  const a = O.anclaje(rows, { today, balanceDate: state?.balanceDate, lastMovement, fecha });
  const doble = a.hoy.n > 0 && a.saldo && a.extracto && a.saldo > a.extracto;
  // Solo cuando hay algo que avisar (el día 8 por convención, un posible doble descuento o un extracto de más de una semana): una nota
  // fija en cada visita empujaría el gráfico y sería ruido.
  if (!a.dia8.n && !doble && !(a.diasExtracto >= 7)) return "";
  const f = (iso) => previsionV2Fecha(iso, today);
  const partes = [];
  if (a.saldo && a.extracto) partes.push(`Parte del saldo del ${f(a.saldo)} y de lo importado hasta el ${f(a.extracto)}${a.diasExtracto >= 2 ? ` (hace ${a.diasExtracto} días)` : ""}.`);
  else if (a.extracto) partes.push(`Parte de lo importado hasta el ${f(a.extracto)}${a.diasExtracto >= 2 ? ` (hace ${a.diasExtracto} días)` : ""}.`);
  else if (a.saldo) partes.push(`Parte del saldo del ${f(a.saldo)}, sin ningún extracto importado.`);
  if (a.dia8.n) partes.push(`${a.dia8.n === 1 ? "Un pago sin día conocido" : `${a.dia8.n} pagos sin día conocido`} (${money(Math.round(a.dia8.importe))}) se ${a.dia8.n === 1 ? "pone" : "ponen"} el día 8 por convención: ${etiqueta} cae ahí por eso, no porque se sepa que se cobran ese día.`);
  if (doble) partes.push(`El saldo es más reciente que el extracto: si ${a.hoy.n === 1 ? "el pago previsto para hoy" : `alguno de los ${a.hoy.n} pagos previstos para hoy`} (${money(Math.round(a.hoy.importe))}) ya se cobró, está restado dos veces. Importad el extracto para saberlo.`);
  return partes.length ? `<p class="e19-kpi-note prev-v2-anclaje" data-prevision-anclaje>${escapeHtml(partes.join(" "))}</p>` : "";
}

function previsionV2HeroHtml({ tramo, horizonte, floor, today, confianza = null, cambios = null }) {
  const contract = globalThis.FinanceCanonicalForecastContract;
  const low = contract.lowPoint(tramo, {});
  if (!low) return "";
  const said = contract.describeLow(low, { today, monthLabel: (key) => (typeof escenarioMotorMonthLabel === "function" ? escenarioMotorMonthLabel(key) : key) });
  const margen = low.value - floor;
  const margenSaid = contract.roundForHorizon(Math.abs(margen), said.daysAhead);
  const finAno = tramo.find((row) => row.date === `${today.slice(0, 4)}-12-31`);
  const inicial = previsionV2SueloInicial();
  const suelo = previsionV2QueEs("suelo", inicial ? "suelo inicial" : "suelo"); // N31 (D-N74 C2): «¿qué es esto?»
  const frase = [
    margen < 0
      ? `<strong class="prev-v2-bajo">${escapeHtml(money(margenSaid))} por debajo del ${suelo}</strong> de ${escapeHtml(money(floor))}.`
      : `${escapeHtml(money(margenSaid))} por encima del ${suelo} de ${escapeHtml(money(floor))}.`,
    finAno && finAno.date !== low.date ? `A 31 de diciembre, ${escapeHtml(money(contract.roundForHorizon(finAno.total, contract.daysBetween(today, finAno.date))))}.` : "",
  ].filter(Boolean).join(" ");
  // El suelo también en la cuenta corriente: si el propio plan la deja por debajo, se avisa aquí, con lo que hay que traspasar.
  const cuenta = globalThis.FinanceCanonicalStressScenarios?.checkingShortfall(tramo, { today, to: tramo.at(-1).date, checkingFloor: previsionV2SueloCuenta() });
  const avisoCuenta = cuenta?.crossDate ? `<p class="prev-v2-frase prev-v2-cuenta">Ojo: en el plan, ${escapeHtml(previsionV2CuentaFrase(cuenta, today))}.</p>` : "";
  return `<div class="prev-v2-hero${margen < 0 ? " is-bad" : ""}">
    <div class="prev-v2-hero-cabecera"><p class="e19-eyebrow">Punto más bajo ${escapeHtml(horizonte.titulo)}</p>${previsionV2InsigniaHtml(confianza)}</div>
    <p class="prev-v2-cifra">${said.approximate ? "<small>unos</small> " : ""}${escapeHtml(money(said.value))} <span class="prev-v2-cuando">${escapeHtml(said.when)}</span></p>
    ${cambios === false ? "" : previsionV2CambioHtml(cambios, { today, horizonte })}
    <p class="prev-v2-frase">${frase}</p>
    ${previsionV2AnclajeHtml(tramo, low.date, today, "el punto más bajo")}
    ${inicial ? `<p class="e19-kpi-note prev-v2-suelo-inicial">No habéis fijado vuestro suelo: la app usa ${escapeHtml(money(floor))} de inicio. <button type="button" class="hoy-v2-link" data-prevision-v2-suelo>Fijar el suelo</button></p>` : ""}
    ${avisoCuenta}
    ${previsionV2LibreHtml({ tramo, floor, margen, margenSaid, today })}
    ${previsionV2ConfianzaHojaHtml(confianza)}
  </div>`;
}

function previsionV2Vista() {
  try {
    return localStorage.getItem(PREVISION_V2_VISTA_KEY) === "cuentas" ? "cuentas" : "total";
  } catch {
    return "total";
  }
}

// La curva del plan conserva la apertura del motor diario. El primer punto ya incluye los movimientos del día.
function previsionV2OrigenGraficoHtml(fila, today, porCuenta = false) {
  if (globalThis.document?.documentElement?.dataset?.tabler !== "1" || !fila) return "";
  const fecha = previsionV2Fecha(fila.date, today);
  let saldo;
  if (porCuenta && Number.isFinite(fila.openingChecking) && Number.isFinite(fila.openingSavings)) {
    saldo = `${money(fila.openingChecking)} en la cuenta corriente y ${money(fila.openingSavings)} en ahorro`;
  } else if (Number.isFinite(fila.openingTotal)) {
    saldo = money(fila.openingTotal);
  }
  const texto = saldo ? `El plan parte de ${saldo} al inicio del ${fecha}.` : "La previsión sigue los saldos del plan.";
  return `<p class="e19-kpi-note" data-prevision-origen>${escapeHtml(texto)}</p>`;
}

/**
 * FX-13 · Por cuenta: la cuenta corriente (línea del plan) con su mínimo (la reserva operativa, o 0 €: no quedar en descubierto) y el
 * ahorro en discontinua. Mismas filas del motor diario, que ya separan las dos cuentas; sin la prueba (se ve en «Total»).
 */
function previsionV2GraficoCuentasHtml({ puntos, today, horizonte }) {
  const kit = globalThis.ChartKit;
  const minimo = previsionV2SueloCuenta();
  const etiqueta = minimo > 0 ? "reserva" : "descubierto";
  const plot = kit.forecastPlotHtml({
    points: puntos.map((row, index) => ({ label: row.date, plan: Number(row.checking), real: index === 0 ? Number(row.checking) : null })),
    ariaLabel: `Cuenta corriente prevista ${horizonte.titulo}, con su mínimo de ${money(minimo)}; el ahorro, en discontinua`,
    threshold: { value: minimo, label: etiqueta },
    todayIndex: 0,
    scenarios: [{ name: "Ahorro", values: puntos.map((row) => Number(row.savings)) }],
    format: (value) => money(value),
  });
  const readings = puntos.map((row) => `${previsionV2Fecha(row.date, today)}: cuenta corriente ${previsionV2Saldo(row.checking, row.date, today)}, ahorro ${previsionV2Saldo(row.savings, row.date, today)}`);
  // La leyenda va dentro de la figura (noteHtml): fuera sería otro elemento de la rejilla de la tarjeta y la descolocaría.
  const leyenda = `<p class="e19-kpi-note prev-v2-leyenda">Línea continua: la cuenta corriente. Discontinua: el ahorro. En rojo, el mínimo de la cuenta corriente (${escapeHtml(money(minimo))}).</p>`;
  return kit.figureHtml({
    id: "prevision-v2", plotHtml: plot.svg + plot.overlayHtml, plotClass: "prev-v2-plot", readings, xs: plot.xs, noteHtml: previsionV2OrigenGraficoHtml(puntos[0], today, true) + leyenda,
    sliderLabel: `Recorrer la previsión por cuenta ${horizonte.titulo}`,
    table: { caption: `Cuenta corriente y ahorro previstos ${horizonte.titulo}`, columns: ["Día", "Cuenta corriente", "Ahorro"], rows: puntos.map((row) => [previsionV2Fecha(row.date, today), previsionV2Saldo(row.checking, row.date, today), previsionV2Saldo(row.savings, row.date, today)]) },
  });
}

function previsionV2GraficoHtml({ puntos, floor, today, horizonte, prueba = null, hitos = [], rango = null }) {
  const kit = globalThis.ChartKit;
  if (!kit?.forecastPlotHtml || puntos.length < 2) return "";
  if (previsionV2Vista() === "cuentas" && puntos.every((row) => Number.isFinite(Number(row.checking)) && Number.isFinite(Number(row.savings)))) return previsionV2GraficoCuentasHtml({ puntos, today, horizonte });
  const markers = horizonte.paso === "mes" ? [] : previsionV2Marcadores(puntos, hitos, today);
  // previsionV2Serie siempre incluye el mínimo del tramo, también al agrupar por semana o mes.
  const minimo = globalThis.document?.documentElement?.dataset?.tabler === "1"
    ? globalThis.FinanceCanonicalForecastContract?.lowRow(puntos) : null;
  const guia = minimo ? `<div class="prev-v2-guia-grafico">
    <span class="prev-v2-guia-minimo">Mínimo del plan</span>
    <span class="prev-v2-guia-dia">Día seleccionado</span>
  </div>` : "";
  // FX-10 PR-3: el rango probable, solo en 3 m (cada punto es un día). Sin pagos que puedan moverse ese día, el área se cierra en la línea.
  const banda = (row) => {
    const dia = rango?.dias?.get(row.date);
    return dia ? { low: dia.low, high: dia.high } : {};
  };
  const conRango = Boolean(rango) && puntos.some((row) => previsionV2RangoDia(rango, row.date, today));
  const plot = kit.forecastPlotHtml({
    points: puntos.map((row, index) => ({ label: row.date, plan: Number(row.total), real: index === 0 ? Number(row.total) : null, ...(conRango ? banda(row) : {}) })),
    ariaLabel: `Saldo previsto ${horizonte.titulo}, con el suelo de ${money(floor)}${conRango ? " y el rango probable" : ""}`,
    threshold: { value: floor, label: "suelo" },
    todayIndex: 0,
    markers,
    planMarkerIndex: minimo ? puntos.indexOf(minimo) : null,
    scenarios: prueba?.rows?.length
      ? [{ name: previsionV2Corto(prueba), values: puntos.map((row) => { const hit = prueba.rows.find((item) => item.date === row.date); return hit ? Number(hit.total) : null; }) }]
      : [],
    format: (value) => money(value),
  });
  const readings = puntos.map((row) => previsionV2Lectura(row, floor, today, conRango ? rango : null));
  const rangoTexto = (row) => {
    const dia = previsionV2RangoDia(rango, row.date, today);
    return dia ? `${money(dia.low)} – ${money(dia.high)}` : "—";
  };
  return kit.figureHtml({
    id: "prevision-v2", plotHtml: plot.svg + plot.overlayHtml, plotClass: "prev-v2-plot", readings, xs: plot.xs,
    belowPlotHtml: guia,
    noteHtml: previsionV2OrigenGraficoHtml(puntos[0], today) + (conRango ? previsionV2RangoNotaHtml(rango, puntos, today) : "") + previsionV2AdelantosNotaHtml(today),
    sliderLabel: `Recorrer la previsión ${horizonte.titulo}`,
    table: conRango
      ? { caption: `Saldo previsto ${horizonte.titulo}, con el rango probable`, columns: ["Día", "Saldo previsto", "Sobre el suelo", "Rango probable"], rows: puntos.map((row) => [previsionV2Fecha(row.date, today), money(row.total), money(Number(row.total) - floor), rangoTexto(row)]) }
      : { caption: `Saldo previsto ${horizonte.titulo}`, columns: ["Día", "Saldo previsto", "Sobre el suelo"], rows: puntos.map((row) => [previsionV2Fecha(row.date, today), money(row.total), money(Number(row.total) - floor)]) },
  });
}

/** El nombre corto de la prueba, para la línea del gráfico y la cabecera de la tabla. */
/** La etiqueta del imprevisto con el importe elegido (la de siempre con 3.000 €). */
function previsionV2ImprevistoCorto(preset, amount) {
  const importe = Number(amount) > 0 ? Number(amount) : preset.amount;
  return importe === preset.amount ? preset.short : `Imprevisto ${money(importe)}`.replace(/\u00a0/g, " ");
}

function previsionV2CortoParte(parte) {
  if (parte.preset.id === "euribor") return `Euribor +${parte.params?.points || 1}`;
  if (parte.preset.id === "imprevisto") return previsionV2ImprevistoCorto(parte.preset, parte.params?.amount);
  return parte.preset.short;
}

/** FX-22: cada palanca de «¿Y si…?» dicha como en la frase: «un gasto de 2.500 € el 10 dic», «500 € menos de ingreso al mes de ene a mar». */
function previsionV2YSiTexto(info, today) {
  const mes = (key) => (typeof escenarioMotorMonthLabel === "function" ? escenarioMotorMonthLabel(key) : key);
  const tramo = (lever) => (lever.months === 1 ? `en ${mes(lever.from)}` : `de ${mes(lever.from)} a ${mes(lever.to)}`);
  const partes = [];
  if (info?.unico) partes.push(`un gasto de ${money(info.unico.amount)} el ${previsionV2Fecha(info.unico.date, today)}`);
  if (info?.ingreso) partes.push(`${money(Math.abs(info.ingreso.delta))} ${info.ingreso.delta < 0 ? "menos" : "más"} de ingreso al mes ${tramo(info.ingreso)}`);
  if (info?.gasto) partes.push(`${money(Math.abs(info.gasto.delta))} ${info.gasto.delta < 0 ? "menos" : "más"} de gasto al mes ${tramo(info.gasto)}`);
  if (info?.aplazar) partes.unshift(`«${info.aplazar.concept}» (${money(info.aplazar.amount)}) aplazado del ${previsionV2Fecha(info.aplazar.from, today)} al ${previsionV2Fecha(info.aplazar.to, today)}`);
  return partes;
}

/** Con dos pruebas, las dos unidas con «+»: «Un sueldo menos + Euribor +2». */
function previsionV2Corto(prueba) {
  return previsionV2Partes(prueba).map(previsionV2CortoParte).join(" + ");
}

/** Cómo empieza la frase de cada prueba: «Sin «X» durante 3 meses», «Si el Euribor sube 1 punto…», «Con un imprevisto…». */
function previsionV2CuandoParte(parte, today) {
  const info = parte.info || {};
  if (parte.preset.id === "guardado") return `Con «${parte.preset.label}»`;
  if (parte.preset.id === "ysi") return `Con ${previsionV2YSiTexto(info, today).join(" y ")}`;
  if (parte.preset.id === "sueldo-menos") return `Sin «${info.concept}» durante ${info.months} meses`;
  if (parte.preset.id === "euribor") {
    const puntos = parte.params?.points || 1;
    return `Si el Euribor sube ${puntos} ${puntos === 1 ? "punto" : "puntos"} en la revisión del ${previsionV2Fecha(info.shocks?.[0]?.date, today)}`;
  }
  return `Con un imprevisto de ${money(info.amount)} el ${previsionV2Fecha(info.date, today)}`;
}

/** Con dos pruebas: «Sin «X» durante 3 meses y si el Euribor sube 2 puntos en la revisión del …». */
function previsionV2Cuando(prueba, today) {
  return previsionV2Partes(prueba).map((parte, index) => {
    const texto = previsionV2CuandoParte(parte, today);
    return index ? texto.charAt(0).toLowerCase() + texto.slice(1) : texto;
  }).join(" y ");
}

/** La nota de debajo: qué se ha cambiado exactamente, para que se pueda comprobar. */
function previsionV2Nota(prueba, today) {
  return previsionV2Partes(prueba).map((parte) => previsionV2NotaParte(parte, today)).filter(Boolean).join(" ");
}

function previsionV2NotaParte(prueba, today) {
  const info = prueba.info || {};
  if (prueba.preset.id === "guardado") {
    const total = info.aplicadas + info.rechazadas;
    const rechazo = info.rechazadas ? ` ${info.rechazadas} de sus ${total} decisiones no se aplican con los datos de ahora (Escenarios dice por qué).` : "";
    return `Es el escenario de Escenarios › Guardados, recalculado con el plan de hoy.${rechazo} Escenarios cuenta por meses: el cierre de cada mes es el suyo; lo que paga de golpe cae aquí el día más bajo de su mes, y el resto, en los días de cobros y pagos de su mes.`;
  }
  const mes = (key) => (typeof escenarioMotorMonthLabel === "function" ? escenarioMotorMonthLabel(key) : key);
  if (prueba.preset.id === "sueldo-menos") return info.from === info.to ? `Se quita «${info.concept}» en ${mes(info.from)}.` : `Se quita «${info.concept}» de ${mes(info.from)} a ${mes(info.to)}.`;
  if (prueba.preset.id === "euribor") {
    return (info.shocks || []).map((shock) => shock.extra > 0
      ? `Cuota de la hipoteca de ${money(shock.from)} a ${money(shock.to)} al mes desde el ${previsionV2Fecha(shock.date, today)} (tipo ${String(shock.rate).replace(".", ",")} %).`
      : `Con un tipo del ${String(shock.rate).replace(".", ",")} % la cuota no sube (${money(shock.to)} frente a ${money(shock.from)} de ahora).`).join(" ");
  }
  return "";
}

/** Las opciones de la prueba elegida: de quién y cuántos meses para el sueldo; cuántos puntos para el Euribor. */
function previsionV2OpcionesHtml(prueba) {
  const ids = [previsionV2Escenario, previsionV2Segunda].filter(Boolean);
  return ids.map((id) => previsionV2OpcionesDe(id, prueba?.paramsById?.[id] || (id === previsionV2Escenario ? prueba?.params : null) || {})).join("");
}

/** Las opciones de una prueba: de quién y cuántos meses para el sueldo; cuántos puntos para el Euribor; cuánto para el imprevisto. */
function previsionV2OpcionesDe(id, params) {
  const grupo = (titulo, param, opciones, actual) => `<div class="prev-v2-opcion"><span class="prev-v2-comparar-titulo" id="prevV2Op-${param}">${escapeHtml(titulo)}</span><div class="registrar-mes-filters" role="group" aria-labelledby="prevV2Op-${param}">${opciones
    .map(([valor, texto]) => `<button type="button" class="registrar-mes-filter${String(valor) === String(actual) ? " is-active" : ""}" data-prevision-v2-param="${param}" data-valor="${escapeHtml(String(valor))}" aria-pressed="${String(valor) === String(actual)}">${escapeHtml(texto)}</button>`)
    .join("")}</div></div>`;
  const S = globalThis.FinanceCanonicalStressScenarios;
  if (id === "ysi") return previsionV2YSiHtml(params, isoLocalDate(new Date()));
  if (id === "sueldo-menos" && params.titulares?.length) {
    return `<div class="prev-v2-opciones">${params.titulares.length > 1 ? grupo("De quién", "concept", params.titulares.map((item) => [item.concept, item.concept]), params.concept) : ""}${grupo("Durante", "months", S.SUELDO_MESES.map((n) => [n, `${n} meses`]), params.months)}</div>`;
  }
  if (id === "euribor" && params.shocks?.length) {
    return `<div class="prev-v2-opciones">${grupo("Cuánto sube", "points", S.EURIBOR_PUNTOS.map((n) => [n, `+${n} ${n === 1 ? "punto" : "puntos"}`]), params.points)}</div>`;
  }
  if (id === "imprevisto" && S.IMPREVISTO_IMPORTES) {
    return `<div class="prev-v2-opciones">${grupo("Cuánto", "amount", S.IMPREVISTO_IMPORTES.map((n) => [n, money(n)]), params.amount)}</div>`;
  }
  return "";
}

/** FX-20: la fila «Comparar con…» y, con una prueba elegida, su impacto frente al plan, siempre en el mismo orden. */
function previsionV2CompararHtml(prueba, today, sinInciertos = null) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  if (!S) return "";
  const corto = (preset) => (preset.id === "imprevisto" ? previsionV2ImprevistoCorto(preset, previsionV2Params.amount) : preset.short);
  // PV-5 (solo con ?v3=1 y solo si hay cobros declarados probables o inciertos pendientes en el horizonte): junto a «¿Y si…?», sin pista si no los hay.
  const SI = globalThis.FinancePrevisionSinInciertos;
  const sinInc = sinInciertos?.disponible && SI ? [{ id: SI.ID, short: SI.ETIQUETA }] : [];
  const chips = [{ id: "", short: "Solo el plan" }, ...previsionV2PresetsOrden(S, today), ...(S.YSI ? [S.YSI] : []), ...sinInc].map((preset) => `<button type="button" class="registrar-mes-filter${preset.id === previsionV2Escenario ? " is-active" : ""}" data-prevision-v2-prueba="${preset.id}" aria-pressed="${preset.id === previsionV2Escenario}"${preset.label ? ` title="${escapeHtml(preset.label)}"` : ""}>${escapeHtml(corto(preset))}</button>`).join("");
  const elegido = previsionV2GuardadoElegido();
  // XDA-10 · PR-2: con los saldos sin fecha, «Antes de decidir» va una vez aquí, no en cada prueba (antes-de-decidir-ui.js).
  const fila = `<div class="prev-v2-comparar"><span class="prev-v2-comparar-titulo" id="prevV2CompararTitulo">Comparar con</span><div class="registrar-mes-filters" role="group" aria-labelledby="prevV2CompararTitulo">${chips}</div></div>${previsionV2GuardadoSelectorHtml(elegido)}${previsionV2AntesSaldosHtml()}`;
  if (!previsionV2Escenario) return fila;
  if (SI && previsionV2Escenario === SI.ID) return `${fila}${SI.detalleHtml(prueba, today)}`; // PV-5: sin «Sumar otra prueba» ni «Guardar como escenario» (no escribe)
  // FX-20: una segunda prueba a la vez, de las otras dos; «Ninguna» la quita.
  const otras = S.PRESETS.filter((preset) => preset.id !== previsionV2Escenario);
  const sumar = `<div class="prev-v2-opcion prev-v2-sumar"><span class="prev-v2-comparar-titulo" id="prevV2SumarTitulo">Sumar otra prueba</span><div class="registrar-mes-filters" role="group" aria-labelledby="prevV2SumarTitulo">${[{ id: "", short: "Ninguna" }, ...otras]
    .map((preset) => `<button type="button" class="registrar-mes-filter${preset.id === previsionV2Segunda ? " is-active" : ""}" data-prevision-v2-segunda="${preset.id}" aria-pressed="${preset.id === previsionV2Segunda}">${escapeHtml(corto(preset))}</button>`)
    .join("")}</div></div>`;
  const c = prueba?.comparison;
  // Un escenario guardado se combina en Escenarios, no aquí: sin «Sumar otra prueba».
  if (elegido && (!prueba?.applied || !c)) return `${fila}${previsionV2GuardadoFalloHtml(prueba)}`;
  const sumarSi = previsionV2Escenario === "ysi" ? "" : sumar; // «¿Y si…?» no se suma a otra prueba
  if (!prueba?.applied || !c) return `${fila}${previsionV2OpcionesHtml(prueba)}${sumarSi}<p class="prev-v2-impacto-nota e19-kpi-note" role="status">${previsionV2MotivoFallo(prueba)}</p>`;
  const contract = globalThis.FinanceCanonicalForecastContract;
  // Cada nivel se redondea según su horizonte (FX-04) y la diferencia es la resta de lo que se ve: 15.700 frente a 14.200 es −1.500.
  const redondea = (value, date) => contract.roundForHorizon(value, contract.daysBetween(today, date));
  const nivel = (low) => previsionV2Saldo(low.value, low.date, today);
  const resta = (base, prueba, date) => redondea(prueba, date) - redondea(base, date);
  // Una celda con cifra y día pone el día debajo, para que a 390 px quepan las cuatro columnas sin pisarse.
  const celda = (value) => (Array.isArray(value) ? `<td>${escapeHtml(value[0])}<small class="prev-v2-impacto-dia">${escapeHtml(value[1])}</small></td>` : `<td>${escapeHtml(value)}</td>`);
  const fin = (value) => previsionV2Saldo(value, c.yearEnd.date, today);
  const dif = (value) => (value === null ? "—" : value ? `${value < 0 ? "−" : "+"}${money(Math.abs(value))}` : "igual"); // ya redondeada
  const bajadaVista = redondea(c.low.value, c.low.date) - redondea(c.baseLow.value, c.baseLow.date);
  // FX-20: el colchón en meses en el punto más bajo, con el gasto corriente medio del plan en los dos lados (así la diferencia
  // son meses de gasto normal que se pierden, y un imprevisto no infla el gasto de un mes).
  // N118 (10/12/2026): el colchón es la liquidez que sobra sobre la reserva protegida de ese mes, entre lo que se paga al mes (gasto + cuotas de deuda): una sola medida en toda la app.
  const filasMotor = typeof canonicalEngineRuns !== "undefined" ? canonicalEngineRuns.active?.rows || [] : [];
  const sueloReserva = typeof agentCaixaFloor === "function" ? agentCaixaFloor() : 0;
  const gasto = contract.monthlyObligations?.(filasMotor) ?? 0;
  const colchonPlan = contract.cushionMonthsAtDate?.(filasMotor, c.baseLow.date, c.baseLow.value, sueloReserva) ?? null;
  const colchonPrueba = contract.cushionMonthsAtDate?.(filasMotor, c.low.date, c.low.value, sueloReserva) ?? null;
  // Con «−» y no con el guion de toLocaleString, como el resto de cifras de la tabla.
  const decimaConSigno = (value) => `${value < 0 ? "−" : ""}${Math.abs(value).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  // En la tabla, la unidad va en la etiqueta: «−0,7 meses» no cabe en la columna a 390 px.
  const decima = decimaConSigno;
  const difMeses = (value) => (value ? `${value < 0 ? "−" : "+"}${decima(Math.abs(value))}` : "igual");
  const filas = [
    ["Punto más bajo", [nivel(c.baseLow), previsionV2Fecha(c.baseLow.date, today)], [nivel(c.low), previsionV2Fecha(c.low.date, today)], dif(bajadaVista)],
    ["¿Bajáis del suelo?", c.baseCrossesFloor ? `Sí, el ${previsionV2Fecha(c.baseCrossDate, today)}` : "No", c.crossesFloor ? `Sí, el ${previsionV2Fecha(c.crossDate, today)}` : "No", c.shortfall ? `faltan ${money(contract.roundDifference(c.shortfall))}` : "—"],
    [`A 31 de diciembre`, c.yearEnd ? fin(c.yearEnd.base) : "—", c.yearEnd ? fin(c.yearEnd.shocked) : "—", c.yearEnd ? dif(resta(c.yearEnd.base, c.yearEnd.shocked, c.yearEnd.date)) : "—"],
  ];
  const cuentaPlan = c.checking?.base;
  const cuentaPrueba = c.checking?.shocked;
  if (cuentaPlan && cuentaPrueba) {
    filas.splice(2, 0, ["Cuenta corriente, lo más bajo", [previsionV2Saldo(cuentaPlan.low.value, cuentaPlan.low.date, today), previsionV2Fecha(cuentaPlan.low.date, today)], [previsionV2Saldo(cuentaPrueba.low.value, cuentaPrueba.low.date, today), previsionV2Fecha(cuentaPrueba.low.date, today)], dif(redondea(cuentaPrueba.low.value, cuentaPrueba.low.date) - redondea(cuentaPlan.low.value, cuentaPlan.low.date))]);
  }
  if (colchonPlan !== null && colchonPrueba !== null) {
    filas.splice(1, 0, ["Colchón en el punto más bajo (meses)", decima(colchonPlan), decima(colchonPrueba), difMeses(Math.round((colchonPrueba - colchonPlan) * 10) / 10)]);
  }
  // El final del horizonte elegido, si no es el 31/12: ahí se ve lo que la prueba acumula (la cuota más alta, mes a mes).
  if (c.end && c.end.date !== c.yearEnd?.date) {
    filas.push([`A ${previsionV2Fecha(c.end.date, today)}`, previsionV2Saldo(c.end.base, c.end.date, today), previsionV2Saldo(c.end.shocked, c.end.date, today), dif(resta(c.end.base, c.end.shocked, c.end.date))]);
  }
  // FX-20 completa: la deuda y el patrimonio a 24 meses, al final de la tabla.
  const patrimonio = previsionV2Patrimonio(prueba, c, today);
  filas.push(...patrimonio.filas);
  const cuando = previsionV2Cuando(prueba, today);
  const bajada = Math.abs(bajadaVista);
  // Si la prueba empieza después del horizonte (la revisión de la hipoteca cae más allá), se dice en vez de enseñar «igual».
  const empieza = prueba.preset.id === "euribor" ? prueba.info?.shocks?.[0]?.date : null; // con dos pruebas, la otra ya se ve
  const fuera = Boolean(empieza && c.end && empieza > c.end.date);
  const frase = fuera
    ? `${cuando}, la cuota sube, pero eso cae después de este horizonte: elige 12 m o más para ver cuánto os quita.`
    : c.baseCrossesFloor
    ? `El plan ya baja del suelo el ${previsionV2Fecha(c.baseCrossDate, today)}. ${cuando}, el punto más bajo queda ${bajada ? `${money(bajada)} más ${bajadaVista < 0 ? "abajo" : "arriba"}` : "igual"}${c.crossesFloor ? ` y faltarían ${money(contract.roundDifference(c.shortfall))}` : ": ya no bajaríais del suelo"}.`
    : c.crossesFloor
    ? `${cuando}, bajáis del suelo el ${previsionV2Fecha(c.crossDate, today)}. Para evitarlo haría falta recortar unos ${money(contract.roundDifference(c.monthlyCut))} al mes de gasto hasta entonces, o tirar del plan B.`
    : `${cuando}, no bajáis del suelo: el punto más bajo queda ${nivel(c.low)} el ${previsionV2Fecha(c.low.date, today)}, ${bajada ? `${money(bajada)} ${bajadaVista < 0 ? "por debajo" : "por encima"} del plan` : "igual que en el plan"}.`;
  // El suelo también en la cuenta corriente: si la prueba la deja por debajo y el plan no, se dice a continuación.
  // Si el plan ya la deja por debajo, solo se dice cuando la prueba la hunde más, con lo que habría que pasar entonces.
  const cuentaPeor = Boolean(cuentaPrueba?.crossDate && cuentaPlan?.crossDate && cuentaPrueba.gap > cuentaPlan.gap + 0.5);
  const cuentaNueva = Boolean(cuentaPrueba?.crossDate && !cuentaPlan?.crossDate) && !fuera;
  const conector = c.crossesFloor ? "Además," : "Pero";
  const fraseCompleta = cuentaNueva
    ? `${frase} ${conector} ${previsionV2CuentaFrase(cuentaPrueba, today)}.`
    : cuentaPeor && !fuera
    ? `${frase} ${conector} la cuenta corriente, que en el plan ya baja de su suelo, bajaría hasta ${previsionV2Saldo(cuentaPrueba.low.value, cuentaPrueba.low.date, today)} el ${previsionV2Fecha(cuentaPrueba.low.date, today)}: habría que pasar unos ${money(previsionV2HaciaArriba(cuentaPrueba.gap))} del ahorro${cuentaPrueba.coveredBySavings ? "" : ", y el ahorro de ese día no alcanza"}.`
    : frase;
  // D-N90 (c), 10/12/2026: Previsión ya NO compara el margen de liquidez (toda la liquidez ÷ gasto corriente) con el objetivo de meses de
  // Ajustes, que es de colchón de emergencia (ahorro separado, como Hoy): eran dos medidas distintas y
  // la comparación podía salir en una pantalla y no en la otra con las mismas cifras. El margen se sigue enseñando en la tabla, sin objetivo.
  const fraseFinal = previsionV2Veredicto(prueba, c, cuentaNueva || cuentaPeor) + fraseCompleta;
  const nota = previsionV2Nota(prueba, today);
  const notaColchon = colchonPlan !== null ? ` Colchón: cuántos meses de lo que se paga al mes cubre la liquidez que sobra sobre la reserva protegida. Lo que se paga al mes: ${money(contract.roundForHorizon(gasto, 0))} (gasto y cuotas, de media en los próximos 12).` : "";
  // FX-20: con dos pruebas, cuánto baja el punto más bajo cada una sola y juntas (juntas pueden quitar más que la suma).
  const separado = prueba.combined ? previsionV2PorSeparado(prueba, today, redondea) : "";
  return `${fila}
    ${previsionV2OpcionesHtml(prueba)}
    ${elegido ? "" : sumarSi}
    <div class="prev-v2-impacto" role="status">
      <p class="prev-v2-impacto-frase${c.crossesFloor || cuentaNueva || cuentaPeor ? " is-bad" : ""}">${escapeHtml(fraseFinal)}</p>
      ${previsionV2AntesDeDecidir(prueba, c, today, fuera)}
      <table class="e19-table prev-v2-impacto-tabla">
        <caption class="sr-only">El plan frente a la prueba: ${escapeHtml(cuando)}</caption>
        <thead><tr><th scope="col">Indicador</th><th scope="col">Plan</th><th scope="col">${escapeHtml(previsionV2Corto(prueba))}</th><th scope="col">Diferencia</th></tr></thead>
        <tbody>${filas.map((fila) => `<tr><th scope="row">${escapeHtml(fila[0])}</th>${fila.slice(1).map(celda).join("")}</tr>`).join("")}</tbody>
      </table>
      ${previsionV2CaminosHtml(prueba, today)}
      ${separado ? `<p class="e19-kpi-note prev-v2-separado">${escapeHtml(separado)}</p>` : ""}
      ${patrimonio.frase ? `<p class="prev-v2-patrimonio">${escapeHtml(patrimonio.frase)}</p>` : ""}
      <p class="e19-kpi-note">${nota ? `${escapeHtml(nota)} ` : ""}${elegido ? "Verlo aquí no lo aplica" : "Es una prueba"}: no cambia el plan ni mueve dinero.${escapeHtml(notaColchon)}${patrimonio.nota ? ` ${escapeHtml(patrimonio.nota)}` : ""}</p>
      ${previsionV2GuardarHtml(prueba)}
    </div>`;
}

// ---- FX-27 · la revisión de la hipoteca como escenario con fecha (12/11/2026) ----------------------------------------------------
// A 120 días o menos de una revisión del tipo (WP-20), «Euribor» pasa a ser la primera prueba de «Comparar con» y dice en cuántos días
// cae. Elegida, la revisión se enseña en tres caminos (el Euribor tecleado sin cambio, +1 y +2) y, si hay una oferta a tipo fijo tecleada
// (DEB-4, Ajustes), el fijo: la cuota, lo que cambia al mes y el colchón en el punto más bajo hasta un año después de la revisión. Con el
// mismo motor de la prueba (canonical-stress-scenarios.js reviewPaths + evaluate). Sin tipos de mercado en vivo.

/** Las pruebas de «Comparar con», con el Euribor delante (y «en N días») si la revisión está a 120 días o menos. */
function previsionV2PresetsOrden(S, today) {
  const revisiones = S.reviewSoon ? previsionV2Revisiones(today).reviews : [];
  if (!revisiones.length || !S.reviewSoon(revisiones)) return S.PRESETS;
  const dias = Number(S.nearestReview(revisiones).daysToReview);
  const euribor = S.PRESETS.find((preset) => preset.id === "euribor");
  const corto = `${euribor.short} · revisión ${dias === 0 ? "hoy" : `en ${dias} ${dias === 1 ? "día" : "días"}`}`;
  return [{ ...euribor, short: corto }, ...S.PRESETS.filter((preset) => preset.id !== "euribor")];
}

/** La oferta a tipo fijo tecleada en Ajustes (DEB-4): el tipo y desde cuándo, o null. */
function previsionV2OfertaFija() {
  const radar = typeof scenarioSettings !== "undefined" ? scenarioSettings?.deb4Radar : null;
  const tipo = Number(radar?.fixedRate);
  return tipo > 0 ? { tipo, desde: String(radar.benchmarkUpdatedAt || "") } : null;
}

/** Cada camino recalculado una vez por trayectoria del plan, suelo, final y tipos. */
function previsionV2Camino(S, path, ctx) {
  const key = `camino|${path.id}|${path.rate}|${ctx.to}|${ctx.floor}|${ctx.checkingFloor}|${JSON.stringify(path.shocks)}`;
  const cached = previsionV2Cache.get(key);
  if (cached && cached.rows === ctx.rows) return cached.result;
  const result = S.evaluate("euribor", ctx.input, ctx.rows, previsionV2Deps(), { today: ctx.today, to: ctx.to, floor: ctx.floor, checkingFloor: ctx.checkingFloor, params: { points: path.points || 0, shocks: path.shocks, missing: [] } });
  previsionV2Cache.set(key, { rows: ctx.rows, result });
  return result;
}

/**
 * La tabla de los caminos bajo la de impacto, solo con la prueba del Euribor sola. `rows`: la trayectoria del plan; `floor`: el suelo.
 * @param {any} prueba
 * @param {string} today
 */
function previsionV2CaminosHtml(prueba, today) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  const contract = globalThis.FinanceCanonicalForecastContract;
  const rows = previsionV2Ultimo?.rows || [];
  if (!S?.reviewPaths || !contract || prueba?.preset?.id !== "euribor" || prueba.combined || !prueba.applied || !rows.length) return "";
  try {
    const revisiones = previsionV2Revisiones(today).reviews;
    const revision = S.nearestReview(revisiones);
    if (!revision) return "";
    const oferta = previsionV2OfertaFija();
    const paths = S.reviewPaths(revisiones, { payment: globalThis.FinanceCanonicalRateReview.payment, fixedRate: oferta?.tipo ?? null });
    const unAno = previsionV2AddDays(revision.nextReview, 365);
    const to = rows.at(-1).date < unAno ? rows.at(-1).date : unAno;
    const ctx = { S, input: previsionV2Entrada(), rows, today, to, floor: Number(previsionV2Ultimo?.floor) || 0, checkingFloor: previsionV2SueloCuenta() };
    const filasMotor = typeof canonicalEngineRuns !== "undefined" ? canonicalEngineRuns.active?.rows || [] : [];
    const sueloReserva = typeof agentCaixaFloor === "function" ? agentCaixaFloor() : 0;
    const pct = (value) => `${Number(value).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
    const elegido = `mas-${Number(prueba.params?.points) || 1}`;
    const filas = paths.map((path) => {
      const result = previsionV2Camino(S, path, ctx);
      const low = result?.comparison?.low;
      const de = path.shocks.reduce((sum, shock) => sum + Number(shock.from), 0);
      const a = path.shocks.reduce((sum, shock) => sum + Number(shock.to), 0);
      const cambio = Math.round(a - de);
      const colchon = low ? contract.cushionMonthsAtDate?.(filasMotor, low.date, low.value, sueloReserva) ?? null : null;
      return { path, low, de, a, cambio, colchon };
    }).filter((fila) => fila.low);
    if (!filas.length) return "";
    const decima = (value) => value.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    // Cuatro columnas, como la tabla de impacto, para que quepan a 390 px: el tipo va debajo del camino.
    const cuerpo = filas.map((fila) => `<tr${fila.path.id === elegido ? ' class="is-elegido" aria-current="true"' : ""}><th scope="row">${escapeHtml(fila.path.label)}<small class="prev-v2-impacto-dia">tipo ${escapeHtml(pct(fila.path.rate))}</small></th><td>${escapeHtml(money(Math.round(fila.a)))}</td><td>${escapeHtml(fila.cambio ? `${fila.cambio > 0 ? "+" : "−"}${money(Math.abs(fila.cambio))}` : "igual")}</td><td>${fila.colchon === null ? "—" : escapeHtml(decima(fila.colchon))}</td></tr>`).join("");
    const dias = Number(revision.daysToReview);
    const cuando = `${previsionV2Fecha(revision.nextReview, today)}${dias <= S.REVIEW_SOON_DAYS ? `, en ${dias} ${dias === 1 ? "día" : "días"}` : ""}`;
    const baja = filas.some((fila) => fila.cambio < 0);
    const fija = filas.find((fila) => fila.path.id === "fija");
    const notas = [
      `Hoy pagáis ${money(Math.round(filas[0].de))} al mes. Colchón: cuántos meses de lo que se paga al mes cubre la liquidez que sobra sobre la reserva, en su punto más bajo hasta un año después de la revisión (${previsionV2Fecha(to, today)}).`,
      baja ? "Si la cuota baja, la previsión no lo suma: se queda en el lado prudente." : "",
      fija ? `El fijo, desde la revisión, con la oferta tecleada en Ajustes (${pct(fija.path.rate)}${oferta.desde ? `, de ${typeof escenarioMotorMonthLabel === "function" ? escenarioMotorMonthLabel(oferta.desde) : oferta.desde}` : ""}); el tipo mixto no se puede teclear todavía.` : "Con una oferta a tipo fijo tecleada en Ajustes, saldría aquí como cuarto camino.",
    ].filter(Boolean).join(" ");
    return `<div class="prev-v2-caminos" data-fx27-caminos>
      <h4 class="prev-v2-caminos-titulo" id="prevV2CaminosTitulo">La revisión del ${escapeHtml(cuando)}, en ${fija ? "cuatro" : "tres"} caminos</h4>
      <table class="e19-table prev-v2-impacto-tabla prev-v2-caminos-tabla" aria-labelledby="prevV2CaminosTitulo">
        <thead><tr><th scope="col">Camino</th><th scope="col">Cuota</th><th scope="col">Al mes</th><th scope="col">Colchón (meses)</th></tr></thead>
        <tbody>${cuerpo}</tbody>
      </table>
      <p class="e19-kpi-note">${escapeHtml(notas)}</p>
    </div>`;
  } catch (error) {
    console.error(`previsionV2CaminosHtml: ${error.message}`);
    return "";
  }
}

/**
 * XDA-10 · PR-2: bajo la frase de la prueba, si los saldos (o el Euribor tecleado, en su prueba) son antiguos, si lo que han podido moverse
 * le daría la vuelta (antes-de-decidir-ui.js). Con el mismo suelo y la misma trayectoria del plan que la prueba. Si la prueba cae fuera
 * del horizonte, no hay resultado que darle la vuelta.
 */
/** XDA-10 · PR-2: la línea fija de los saldos sin fecha, una vez junto a «Comparar con». */
function previsionV2AntesSaldosHtml() {
  return typeof globalThis.antesDeDecidirPrevisionHtml === "function" ? globalThis.antesDeDecidirPrevisionHtml() : "";
}

function previsionV2AntesDeDecidir(prueba, c, today, fuera) {
  if (fuera || typeof globalThis.antesDeDecidirPruebaHtml !== "function") return "";
  return globalThis.antesDeDecidirPruebaHtml({ prueba, c, floor: Number(previsionV2Ultimo?.floor) || 0, today, base: previsionV2Ultimo?.rows || [] });
}

/** Por qué no hay tabla: falta un importe («¿Y si…?»), falta un dato (con el camino a Deuda › Contratos) o no se puede aplicar. */
function previsionV2MotivoFallo(prueba) {
  if (previsionV2Escenario === "ysi") return "Escribe un importe o elige un pago que aplazar para ver si os lo podéis permitir.";
  const fallo = prueba?.failed?.id || previsionV2Escenario;
  const cual = prueba?.combined ? ` («${prueba.failed?.short || ""}»)` : "";
  if (prueba?.missing?.length) return `Para esta prueba${cual} falta ${prueba.missing.join(", ")}. <button type="button" class="hoy-v2-link" data-prevision-v2-nav="deuda-contratos">Ir a Deuda › Contratos</button>`;
  return fallo === "sueldo-menos" ? "No hay ningún ingreso que llegue casi todos los meses para quitarlo." : "Esta prueba no se puede aplicar con los datos de ahora.";
}

/**
 * FX-22: «¿Y si…?» responde primero a la pregunta, ¿nos lo podemos permitir? Si el total no baja del suelo pero la cuenta corriente
 * se queda corta, es un «sí» con condición: pasar dinero del ahorro a tiempo. Las demás pruebas no llevan veredicto.
 */
function previsionV2Veredicto(prueba, c, cuentaCorta) {
  if (prueba?.preset?.id !== "ysi") return "";
  // Solo aplazar un pago no es un gasto que permitirse: la frase ya dice si sube o baja el punto más bajo.
  const info = prueba.info || {};
  if (info.aplazar && !info.unico && !info.ingreso && !info.gasto) return "";
  if (c.crossesFloor) return "No sin tocar nada. ";
  return cuentaCorta ? "Sí, pero pasando dinero del ahorro a tiempo. " : "Sí, os lo podéis permitir. ";
}

// ---- FX-20 completa · la deuda y el patrimonio a 24 meses (10/11/2026) -----------------------------------------------------
// La tabla medía solo liquidez. Con el Euribor eso se queda corto (la cuota sube y además se amortiza menos: se debe más) y con
// un escenario de deuda engaña (amortizar baja la caja, pero baja la deuda lo mismo). A 24 meses se ve la deuda viva y el
// patrimonio (liquidez − deudas + lo que os deban) en los dos lados, con el motor canonical-debt-horizon.js.
const PREVISION_V2_PATRIMONIO_DIAS = 730;
const PREVISION_V2_PATRIMONIO_PASO = 100;

/** Las amortizaciones que el plan ya lleva (sus decisiones de deuda, en su mes), para que la deuda del plan baje como su caja. */
function previsionV2DeudaPlaneada() {
  if (typeof forecastMonths !== "function" || typeof debtPortfolioTargetForDecision !== "function" || typeof debtDecisionCoveredPrincipal !== "function") return { start: null, planned: [] };
  const months = forecastMonths();
  const planned = [];
  (projectPlan?.placements || []).forEach((item) => {
    const target = debtPortfolioTargetForDecision(item);
    const amount = target ? debtDecisionCoveredPrincipal(item, target) : 0;
    const month = months[item.startIndex];
    if (amount > 0 && month) planned.push({ id: String(target.id), monthKey: month.key, amount, months: item.mode === "spread" ? Number(item.duration) || 1 : 1 });
  });
  return { start: months[0]?.key || null, planned };
}

/** La deuda de la prueba a la fecha: el Euribor la sube; un escenario guardado la mueve con sus decisiones; el resto no la toca. */
function previsionV2DeudaPrueba(prueba, H, contracts, opts, plan) {
  if (prueba.deuda) return H.scenarioDebt(contracts, prueba.deuda.finalState, prueba.deuda.decisiones, opts);
  const shocks = previsionV2Partes(prueba).filter((parte) => parte.preset?.id === "euribor").flatMap((parte) => parte.info?.shocks || []);
  return { ...plan, total: Math.round((plan.total + H.euriborDelta(shocks, opts)) * 100) / 100 };
}

/** El saldo del último día ≤ `date` (las filas van por días y en orden). */
function previsionV2SaldoEn(rows, date) {
  let found = null;
  (rows || []).forEach((row) => { if (row.date <= date && Number.isFinite(Number(row.total))) found = row; });
  return found ? Number(found.total) : null;
}

/**
 * Las filas «Liquidez / Deuda / Patrimonio a …» de la tabla de impacto, la frase que las cuadra y su nota. Sin ninguna deuda ni nada
 * que os deban, nada (el patrimonio sería la liquidez, que ya está). Cada cifra va a la centena (no al millar de su horizonte) y el
 * patrimonio se calcula con las cifras ya redondeadas: liquidez − deuda + lo que os deban cuadra a la vista.
 * @returns {{ filas: any[], frase: string, nota: string }}
 */
function previsionV2Patrimonio(prueba, c, today) {
  const vacio = { filas: [], frase: "", nota: "" };
  const H = globalThis.FinanceCanonicalDebtHorizon;
  const contract = globalThis.FinanceCanonicalForecastContract;
  const baseRows = previsionV2Ultimo?.rows;
  if (!H || !contract || !baseRows?.length || !prueba?.rows?.length || typeof canonicalDebtContractRows !== "function") return vacio;
  const date = previsionV2AddDays(today, PREVISION_V2_PATRIMONIO_DIAS);
  if (baseRows.at(-1).date < date) return vacio;
  const { start, planned } = previsionV2DeudaPlaneada();
  const contracts = canonicalDebtContractRows();
  const opts = { startMonthKey: start || today.slice(0, 7), targetMonthKey: date.slice(0, 7), planned };
  const plan = H.planDebt(contracts, opts);
  const deudaPrueba = plan ? previsionV2DeudaPrueba(prueba, H, contracts, opts, plan) : null;
  const liquidezPlan = previsionV2SaldoEn(baseRows, date);
  const liquidezPrueba = previsionV2SaldoEn(prueba.rows, date);
  if (!deudaPrueba || liquidezPlan === null || liquidezPrueba === null) return vacio;
  if (!(plan.total > 0 || deudaPrueba.total > 0 || deudaPrueba.receivables > 0)) return vacio;
  // A la centena, no al millar de FX-04 (decisión del hogar, 11/11/2026): una diferencia de deuda de 1.300 € no se puede leer como
  // 1.000 o 2.000 según caiga el redondeo. Niveles y diferencias van al mismo paso, para que la resta siga cuadrando a la vista.
  const r = (value) => Math.round(Number(value) / PREVISION_V2_PATRIMONIO_PASO) * PREVISION_V2_PATRIMONIO_PASO || 0;
  const lado = (liquidez, deuda) => ({ liquidez: r(liquidez), deuda: r(deuda.total), deben: r(deuda.receivables || 0) });
  const p = lado(liquidezPlan, plan);
  const t = lado(liquidezPrueba, deudaPrueba);
  p.patrimonio = p.liquidez - p.deuda + p.deben;
  t.patrimonio = t.liquidez - t.deuda + t.deben;
  const firmado = (value) => (value < 0 ? `−${money(-value)}` : money(value));
  const dif = (value) => (value ? `${value < 0 ? "−" : "+"}${money(Math.abs(value))}` : "igual");
  const fecha = previsionV2Fecha(date, today);
  const filas = [];
  // Con el horizonte de 24 m, la liquidez de esa fecha ya es la última fila de la tabla: no se repite.
  if (c.end?.date !== date) filas.push([`Liquidez a ${fecha}`, firmado(p.liquidez), firmado(t.liquidez), dif(t.liquidez - p.liquidez)]);
  filas.push([`Deuda viva a ${fecha}`, money(p.deuda), money(t.deuda), dif(t.deuda - p.deuda)]);
  if (p.deben || t.deben) filas.push([`Os deben a ${fecha}`, money(p.deben), money(t.deben), dif(t.deben - p.deben)]);
  filas.push([`Patrimonio sin vivienda ni cartera a ${fecha}`, firmado(p.patrimonio), firmado(t.patrimonio), dif(t.patrimonio - p.patrimonio)]);
  return { filas, frase: previsionV2PatrimonioFrase(p, t, fecha), nota: previsionV2PatrimonioNota(plan, deudaPrueba, fecha) };
}

/** Solo cuando la prueba mueve la deuda (o lo que os deben): la caja y la deuda juntas, y en qué queda el patrimonio. Con cifras de la tabla. */
function previsionV2PatrimonioFrase(p, t, fecha) {
  const deuda = t.deuda - p.deuda;
  const deben = t.deben - p.deben;
  if (!deuda && !deben) return "";
  const caja = t.liquidez - p.liquidez;
  const patrimonio = t.patrimonio - p.patrimonio;
  const cuanto = (value, mas, menos) => `${money(Math.abs(value))} ${value > 0 ? mas : menos}`;
  const partes = [caja ? cuanto(caja, "más de caja", "menos de caja") : "la misma caja"];
  if (deuda) partes.push(cuanto(deuda, "más de deuda", "menos de deuda"));
  if (deben) partes.push(cuanto(deben, "más que os deben", "menos que os deben"));
  const final = patrimonio ? `el patrimonio queda ${money(Math.abs(patrimonio))} ${patrimonio < 0 ? "por debajo" : "por encima"} del plan` : "el patrimonio queda igual que en el plan";
  return `A ${fecha}, ${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}; ${final}${previsionV2PatrimonioLectura(caja, patrimonio)}.`;
}

/** La lectura de la frase: si lo que sale de la caja no se pierde (va a deber menos) o si la prueba cuesta más de lo que enseña la caja. */
function previsionV2PatrimonioLectura(caja, patrimonio) {
  if (caja < 0 && patrimonio === 0) return ": lo que sale de la caja va a deber menos, no se pierde";
  // Amortizar sale más que gratis: se deja de pagar el interés de lo amortizado (a la centena, se ve).
  if (caja < 0 && patrimonio > 0) return ": lo que sale de la caja va a deber menos y además os ahorra intereses";
  if (caja < 0 && patrimonio > caja) return ": buena parte de lo que sale de la caja va a deber menos, no se pierde";
  if (patrimonio < 0 && patrimonio < caja) return caja > 0 ? ": la caja sube porque se debe más" : ": la prueba cuesta más de lo que se ve en la caja";
  return "";
}

/** Cómo se calcula, para que se pueda comprobar, y qué deudas no entran (sin TAE ni plazo no se inventa). */
function previsionV2PatrimonioNota(plan, prueba, fecha) {
  const fuera = [...new Map([...(plan.excluded || []), ...(prueba.excluded || [])].map((item) => [item.id, item])).values()];
  const sinCalcular = fuera.length ? ` No entran ${fuera.map((item) => `«${item.label}» (${money(item.principal)})`).join(", ")}: sin TAE ni plazo no se puede calcular cómo baja; complétalo en Deuda › Contratos.` : "";
  return `Patrimonio a ${fecha}: liquidez menos deudas, más lo que os deban. La vivienda y la cartera no cambian entre el plan y la prueba, así que no se suman: el nivel sale más bajo que vuestro patrimonio real (con hipoteca, incluso negativo), pero la diferencia es la misma. La deuda sigue el calendario de cada contrato de Deuda › Contratos, con lo que el plan ya amortiza. Estas filas van a la centena, y no al millar como las demás cifras a dos años, para que la diferencia no se pierda en el redondeo: el nivel no es más seguro por eso.${sinCalcular}`;
}

/**
 * FX-20 · con dos pruebas, cuánto baja el punto más bajo cada una sola y las dos juntas, con las mismas cifras redondeadas que la
 * tabla. Juntas pueden quitar más que la suma: el traspaso al ahorro y el suelo de la cuenta no se suman, se encadenan.
 */
function previsionV2PorSeparado(prueba, today, redondea) {
  const ultimo = previsionV2Ultimo;
  const c = prueba.comparison;
  if (!ultimo?.rows || !c?.baseLow || !c?.low) return "";
  const to = ultimo.tramo.at(-1).date;
  const base = redondea(c.baseLow.value, c.baseLow.date);
  const bajada = (low) => Math.max(0, base - redondea(low.value, low.date));
  const solas = previsionV2Partes(prueba).map((parte) => {
    const sola = previsionV2Prueba(parte.preset.id, ultimo.rows, today, to, ultimo.floor);
    return sola?.applied && sola.comparison?.low ? { corto: previsionV2CortoParte(parte), baja: bajada(sola.comparison.low) } : null;
  });
  if (solas.some((sola) => !sola)) return "";
  const juntas = bajada(c.low);
  const suma = solas.reduce((total, sola) => total + sola.baja, 0);
  const cola = juntas > suma ? `: más que la suma de las dos (${money(suma)})` : "";
  return `Por separado, el punto más bajo baja ${solas.map((sola) => `${money(sola.baja)} con «${sola.corto}»`).join(" y ")}; juntas, ${money(juntas)}${cola}.`;
}

// ---- FX-21 · «Guardar como escenario» -----------------------------------------------------------------------------------
// La prueba pasa a Escenarios › Guardados con los tipos de fábrica (canonical-stress-scenarios.js toDecisions), en el mismo
// almacén que Deuda › Comparar y la pantalla de Escenarios, como «guardado»: no se aplica nada. Allí se carga en el simulador
// para seguir con ella (combinarla con otras decisiones, cambiar importes). Lo único que no pasa es el día: Escenarios cuenta
// por meses. Respeta los diez escenarios vivos de E-11b y no guarda dos veces la misma prueba.

function previsionV2Firma(decisions) {
  return JSON.stringify((decisions || []).map((decision) => ({ tipo: decision.tipo, params: decision.params })));
}

function previsionV2NombreEscenario(prueba) {
  return `Prueba · ${previsionV2Partes(prueba).map(previsionV2NombreParte).join(" + ")}`;
}

function previsionV2NombreParte(prueba) {
  const info = prueba.info || {};
  const mes = (key) => (typeof escenarioMotorMonthLabel === "function" ? escenarioMotorMonthLabel(key) : key);
  if (prueba.preset.id === "sueldo-menos") return `sin «${info.concept}» ${info.months} meses`;
  if (prueba.preset.id === "ysi") return `¿y si…? ${previsionV2YSiTexto(info, "").join(" + ")}`;
  if (prueba.preset.id === "euribor") return `Euribor +${prueba.params?.points || 1}`;
  return `imprevisto de ${money(info.amount)} en ${mes(String(info.date || "").slice(0, 7))}`;
}

function previsionV2GuardarHtml(prueba) {
  // Un escenario guardado ya está en Escenarios: allí se edita, se combina o se aplica.
  if (prueba?.saved) return `<p class="prev-v2-guardar e19-kpi-note"><span>Para cambiarlo o aplicarlo, en Escenarios.</span> <button type="button" class="hoy-v2-link" data-prevision-v2-nav="escenario-guardados">Ver en Escenarios</button></p>`;
  const decisions = prueba?.decisions || [];
  if (!decisions.length || typeof loadEscenarioMotorSaved !== "function") return "";
  const firma = previsionV2Firma(decisions);
  const ver = `<button type="button" class="hoy-v2-link" data-prevision-v2-nav="escenario-guardados">Ver en Escenarios</button>`;
  if (loadEscenarioMotorSaved().some((entry) => !entry.archived && entry.firma === firma)) {
    return `<p class="prev-v2-guardar e19-kpi-note"><span>Guardada en Escenarios › Guardados, sin aplicar.</span> ${ver}</p>`;
  }
  const aviso = previsionV2GuardarAviso?.firma === firma ? `<span class="prev-v2-guardar-aviso">${escapeHtml(previsionV2GuardarAviso.text)}</span> ${ver}` : "";
  return `<p class="prev-v2-guardar e19-kpi-note"><button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-guardar>Guardar como escenario</button>${aviso}</p>`;
}

/** Guarda la prueba que se está viendo. Devuelve true si la ha guardado. */
function previsionV2GuardarEscenario() {
  const prueba = previsionV2Ultimo?.prueba;
  const decisions = prueba?.applied ? prueba.decisions || [] : [];
  if (!decisions.length || typeof loadEscenarioMotorSaved !== "function" || typeof saveEscenarioMotorSavedList !== "function" || typeof escenarioMotorNewDecisionId !== "function") return false;
  const firma = previsionV2Firma(decisions);
  const aviso = (text) => {
    previsionV2GuardarAviso = { firma, text };
    if (typeof announceStatus === "function") announceStatus(text);
    return false;
  };
  const saved = loadEscenarioMotorSaved();
  if (saved.some((entry) => !entry.archived && entry.firma === firma)) return false;
  if (saved.filter((entry) => !entry.archived).length >= 10) return aviso("Ya hay 10 escenarios en Escenarios › Guardados: archiva uno para hacer sitio. No se ha guardado nada.");
  const schema = globalThis.FinanceCanonicalScenarioSchema;
  if (!schema) return aviso("No se puede comprobar la prueba (falta el esquema de Escenarios). No se ha guardado nada.");
  const decisiones = decisions.map((item, orden) => ({ ...JSON.parse(JSON.stringify(item)), id: escenarioMotorNewDecisionId(), orden }));
  const issues = [];
  decisiones.forEach((decision) => schema.validateDecision(decision, "$", issues));
  if (issues.some((issue) => issue.severity === "error")) return aviso("Escenarios no admite esta prueba tal cual. No se ha guardado nada.");
  const nombre = previsionV2NombreEscenario(prueba);
  const nota = previsionV2Nota(prueba, ""); // con el año: el escenario se lee meses después
  if (typeof escenarioMotorSavedSeq === "number") escenarioMotorSavedSeq += 1;
  saved.unshift({
    id: `escenario-guardado-${Date.now()}-${typeof escenarioMotorSavedSeq === "number" ? escenarioMotorSavedSeq : 0}`,
    nombre,
    motivo: `Guardada desde Plan › Previsión, sin aplicar.${nota ? ` ${nota}` : ""}${previsionV2Partes(prueba).some((parte) => parte.preset.id === "imprevisto" || (parte.preset.id === "ysi" && parte.info?.unico)) ? " En Escenarios cuenta en su mes, no en su día." : ""}`,
    estado: "guardado",
    fecha: new Date().toISOString(),
    decisiones,
    guardrailValue: null,
    origen: "prevision-prueba",
    firma,
  });
  saveEscenarioMotorSavedList(saved);
  previsionV2GuardarAviso = null;
  if (typeof announceStatus === "function") announceStatus(`«${nombre}» guardada en Escenarios › Guardados. No se ha aplicado nada.`);
  return true;
}

// ---- FX-40 · Qué ha cambiado desde tu última visita ------------------------------------------------------------------------
// En cada visita la Previsión deja una foto ligera de su trayectoria (canonical-forecast-changes.js), una por día y en este
// dispositivo; la de hoy se rehace en cada pintado, así la de un día es lo último que se vio ese día. Bajo la cifra principal:
// cuánto se ha movido el punto más bajo frente a la visita anterior y, en su hoja, el puente con las cuatro causas.

function previsionV2FotosCargar() {
  try {
    return JSON.parse(storageGet(storageKey(PREVISION_V2_FOTOS), "[]"));
  } catch {
    return [];
  }
}

/** El puente con la visita anterior, o null; de paso deja (o rehace) la foto de hoy. Nunca rompe la Previsión. */
function previsionV2Cambios({ rows, tramo, today, horizonte, guardar = true }) {
  const E = globalThis.FinanceCanonicalForecastChanges;
  const contract = globalThis.FinanceCanonicalForecastContract;
  if (!E || !contract || typeof canonicalEngineInput !== "function" || !tramo.length) return null;
  try {
    const input = previsionV2Entrada();
    const hoy = E.snapshot({ today, rows, policy: input.policy, planMonths: input.months });
    if (!hoy) return null;
    const store = previsionV2FotosCargar();
    const anterior = E.previousVisit(store, today);
    const guardadaHoy = (Array.isArray(store) ? store : []).find((snap) => snap?.date === today);
    // FX-42: el Repaso lee la comparación sin dejar foto (una visita es entrar en la Previsión, no terminar el Repaso).
    if (guardar && JSON.stringify(guardadaHoy) !== JSON.stringify(hoy)) storageSet(storageKey(PREVISION_V2_FOTOS), JSON.stringify(E.upsert(store, hoy)));
    if (!anterior) return null;
    const low = contract.lowPoint(tramo, {});
    if (!low) return null;
    let oldPolicyLow = null;
    let oldPolicyStart = null;
    const S = globalThis.FinanceCanonicalStressScenarios;
    if (E.policyChanges(anterior.policy, hoy.policy).length && S?.run) {
      const key = `fotos|${anterior.date}|${JSON.stringify(anterior.policy)}|${tramo.at(-1).date}`;
      const cached = previsionV2Cache.get(key);
      if (cached && cached.rows === rows) ({ oldPolicyLow, oldPolicyStart } = cached.result);
      else {
        const replay = S.run({ ...input, policy: { ...input.policy, ...anterior.policy } }, previsionV2Deps(), "qué ha cambiado: los supuestos de la visita anterior");
        oldPolicyLow = contract.lowPoint(replay.rows || [], { from: today, to: tramo.at(-1).date });
        oldPolicyStart = Number((replay.rows || []).find((row) => row.date === today)?.total);
        previsionV2Cache.set(key, { rows, result: { oldPolicyLow, oldPolicyStart } });
      }
    }
    return E.bridge({ previous: anterior, today, windowDays: horizonte.dias, current: { low, start: Number(tramo[0].total), end: rows.at(-1).date, policy: hoy.policy, plan: hoy.plan }, oldPolicyLow, oldPolicyStart: Number.isFinite(oldPolicyStart) ? oldPolicyStart : null, startEstimated: state?.balanceMode === "auto" });
  } catch {
    return null;
  }
}

/** «de ayer» o «del 2 nov». */
function previsionV2Visita(date, today) {
  const contract = globalThis.FinanceCanonicalForecastContract;
  return contract.daysBetween(date, today) === 1 ? "de ayer" : `del ${previsionV2Fecha(date, today)}`;
}

const PREVISION_V2_CAUSA = Object.freeze({ tiempo: "el paso del tiempo", datos: "los datos nuevos", supuestos: "los supuestos", plan: "los cambios del plan", otros: "otros motivos" });

/**
 * La línea bajo la cifra y su hoja. La cifra de la visita anterior ya no está a la vista, así que no se restan dos cifras redondeadas
 * (un mínimo que se acerca pasa de redondearse a la centena a la decena y parecería que cambia): se redondea la diferencia real, con
 * dos cifras significativas como las diferencias de la tabla de impacto (FX-04). Las barras van a la decena y lo que el redondeo deja
 * va a la última («Otros» o «Cambios del plan», cuya nota ya lo dice), para que sumen lo que dice la línea sin inventar una causa.
 */
function previsionV2CambioHtml(cambios, { today, horizonte }) {
  // Desde el 8/11 («sí, mueve el puente del 31/12 a «Por qué»»), la hoja trae también el puente de WP-43 (el fin de año, de cierre a
  // cierre), que en el tema nuevo deja de ser una tarjeta propia en Plan › Previsión. Lo pinta puente-ui.js en #prevV2Puente, con el
  // mismo motor; en el tema clásico y en «Ver todo el detalle» la tarjeta sigue como siempre.
  const puente = typeof puenteBodyHtml === "function" && Boolean(globalThis.FinanceCanonicalForecastBridge);
  const hayCambios = Boolean(cambios?.calculable);
  if (!hayCambios && !puente) return "";
  const abierta = previsionV2CambiosAbierta;
  const flecha = `<span class="prev-v2-confianza-flecha" aria-hidden="true">${abierta ? "▾" : "▸"}</span>`;
  const boton = (texto) => `<button type="button" class="hoy-v2-link prev-v2-cambio-boton" data-prevision-v2-cambios aria-expanded="${abierta}" aria-controls="prevV2Cambios">${escapeHtml(texto)} ${flecha}</button>`;
  const seccionPuente = puente
    ? `<div class="prev-v2-puente" role="group" aria-labelledby="prevV2PuenteTitulo">
        <p class="prev-v2-puente-titulo" id="prevV2PuenteTitulo" tabindex="-1"><strong>El fin de año, de cierre a cierre</strong></p>
        <p class="e19-kpi-note">En cada cierre la app congela cuánto preveía para el 31/12; al cerrar el mes siguiente, reparte la diferencia entre ingresos, gasto recurrente, extraordinarios, deuda y «otros».</p>
        <div id="prevV2Puente"></div>
      </div>`
    : "";
  const hoja = (contenido) => `<div class="prev-v2-cambios" id="prevV2Cambios"${abierta ? "" : " hidden"}>${contenido}${seccionPuente}</div>`;
  if (!hayCambios) return `<p class="prev-v2-cambio">${boton("Por qué cambia el fin de año")}</p>${hoja("")}`;
  const contract = globalThis.FinanceCanonicalForecastContract;
  const visto = contract.roundDifference(cambios.after.value - cambios.before.value);
  const cuando = previsionV2Visita(cambios.previousDate, today);
  const filas = cambios.rows.map((row) => ({ ...row, shown: Math.round(row.value / 10) * 10 }));
  const hueco = visto - filas.reduce((sum, row) => sum + row.shown, 0);
  if (hueco) filas[filas.length - 1].shown += hueco;
  const algo = filas.some((row) => row.shown);
  const signo = (value) => (value ? `${value < 0 ? "−" : "+"}${money(Math.abs(value))}` : "0 €");
  const linea = visto ? `<strong>${escapeHtml(signo(visto))}</strong> frente a tu visita ${escapeHtml(cuando)}` : `Igual que en tu visita ${escapeHtml(cuando)}`;
  if (!algo && !puente) return `<p class="prev-v2-cambio">${linea}.</p>`;
  if (!algo) return `<p class="prev-v2-cambio">${linea}. ${boton("Por qué cambia el fin de año")}</p>${hoja("")}`;
  const principal = previsionV2CausaPrincipal(cambios);
  const frase = visto
    ? `Desde tu visita ${cuando}, el punto más bajo ${horizonte.titulo} ${visto < 0 ? "baja" : "sube"} ${money(Math.abs(visto))}${principal ? `, sobre todo por ${principal.id === "datos" && principal.label !== "Datos nuevos" ? "el saldo de hoy (calculado)" : PREVISION_V2_CAUSA[principal.id]} (${signo(filas.find((row) => row.id === principal.id).shown)})` : ""}.`
    : `El punto más bajo ${horizonte.titulo} está igual que en tu visita ${cuando}, pero por dentro hay cambios que se compensan.`;
  const tabla = `<table class="e19-table prev-v2-cambios-tabla"><caption class="sr-only">Por qué ha cambiado el punto más bajo desde tu visita ${escapeHtml(cuando)}</caption>
    <thead><tr><th scope="col">Causa</th><th scope="col">Efecto</th></tr></thead>
    <tbody>${filas.map((row) => `<tr><th scope="row">${escapeHtml(row.label)}</th><td>${escapeHtml(signo(row.shown))}</td></tr>`).join("")}
    <tr class="prev-v2-cambios-total"><th scope="row">Total</th><td>${escapeHtml(signo(visto))}</td></tr></tbody></table>`;
  const flojo = cambios.weak ? `<p class="prev-v2-cambios-aviso" role="note">Buena parte del cambio la app no sabe separarla: mirad la tabla antes de fiaros de las causas.</p>` : "";
  return `<p class="prev-v2-cambio">${linea}. ${boton("Por qué")}</p>
    ${hoja(`<div class="prev-v2-visita">
      <p>${escapeHtml(frase)}</p>
      ${tabla}
      ${flojo}
      <ul class="prev-v2-cambios-notas">${cambios.notes.map((nota) => `<li>${escapeHtml(nota)}</li>`).join("")}</ul>
      <p class="e19-kpi-note">Compara con la foto que esta pantalla guardó en este dispositivo en tu visita ${escapeHtml(cuando)}. No cambia nada: solo lo explica.</p>
    </div>`)}`;
}

// ---- DEC-30 · La semana que viene en una frase (21/11/2026) ----------------------------------------------------------------
// Décima auditoría §4.6: el horizonte que se gestiona es la semana. Una frase determinista con dos cifras como mucho (lo que sale y
// lo que entra) y el día más justo, de las filas del motor diario (canonical-forecast-contract.js weekAhead): en la Previsión, bajo
// el gráfico y el panel del día, y en el «Listo» del repaso. Lectura, no previsión nueva: ni cifra ni motor nuevos.

const PREVISION_V2_DIAS_SEMANA = Object.freeze(["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]);

/**
 * «En los próximos 7 días salen unos 640 € y no entra nada; el jueves es el día más justo.» Sin las 7 filas, "". El día más justo
 * solo se dice si no es el último de los 7: si lo es, el saldo baja hasta el final de la semana y el día lo pone el corte, no la
 * semana (con el gasto del día a día repartido, sería casi siempre el último).
 */
function previsionV2SemanaFrase(rows, today) {
  const semana = globalThis.FinanceCanonicalForecastContract?.weekAhead?.(rows, { today });
  if (!semana) return "";
  const unos = (aprox) => (aprox ? "unos " : "");
  const sale = semana.outflows > 0 ? `salen ${unos(semana.outflowsApproximate)}${money(semana.outflows)}` : "";
  const entra = semana.income > 0 ? `entran ${unos(semana.incomeApproximate)}${money(semana.income)}` : "";
  if (!sale && !entra) return "En los próximos 7 días no hay previsto ningún cobro ni pago.";
  const base = `En los próximos 7 días ${sale || "no sale nada"} y ${entra || "no entra nada"}`;
  if (semana.low.date === semana.to) return `${base}.`;
  const dias = semana.low.daysAhead;
  const dia = dias === 0 ? "hoy" : dias === 1 ? "mañana" : `el ${PREVISION_V2_DIAS_SEMANA[new Date(`${semana.low.date}T00:00:00Z`).getUTCDay()]}`;
  return `${base}; ${dia} es el día más justo.`;
}

// ---- FX-42 · La previsión en el «Listo» del Repaso semanal (9/11/2026) ----------------------------------------------------
// No es un paso nuevo (el Repaso se retira si se abandona a medias): tres líneas como mucho en «Listo». El punto más bajo de los
// próximos 30 días con su margen, qué ha cambiado en esos 30 días desde la visita anterior a la Previsión (FX-40, sin dejar foto) y,
// si lo hay, el aviso: el día que se baja del suelo o, si no, el descubierto de la cuenta corriente. Mismo motor, suelo y redondeo.
// DEC-30 (21/11/2026): la semana que viene va primero, y para seguir en tres líneas, con aviso no se dice qué ha cambiado (sigue
// en la Previsión, a un toque con «Ver la previsión»): el aviso importa más que la diferencia con la última visita.

function previsionV2ResumenRepaso() {
  const contract = globalThis.FinanceCanonicalForecastContract;
  const rows = typeof canonicalDailyEngineRuns !== "undefined" ? canonicalDailyEngineRuns.active?.rows || [] : [];
  if (!contract || !rows.length) return null;
  try {
    const today = isoLocalDate(new Date());
    const tramo = rows.filter((row) => row.date >= today && row.date <= previsionV2AddDays(today, 30));
    const low = contract.lowPoint(tramo, {});
    if (!low) return null;
    const said = contract.describeLow(low, { today, monthLabel: (key) => (typeof escenarioMotorMonthLabel === "function" ? escenarioMotorMonthLabel(key) : key) });
    const floor = globalThis.FinanceCanonicalHomeMargin?.normalizeFloor(state?.liquidityFloor) ?? 0;
    const margen = low.value - floor;
    const margenSaid = contract.roundForHorizon(Math.abs(margen), said.daysAhead);
    const lineas = [previsionV2SemanaFrase(rows, today), `Lo más bajo en 30 días: ${said.approximate ? "unos " : ""}${money(said.value)} ${said.when}, ${money(margenSaid)} ${margen < 0 ? "por debajo" : "por encima"} del ${previsionV2SueloInicial() ? "suelo inicial" : "suelo"}.`];
    const cruce = tramo.find((row) => Number(row.total) < floor);
    const cuenta = cruce ? null : globalThis.FinanceCanonicalStressScenarios?.checkingShortfall(tramo, { today, to: tramo.at(-1).date, checkingFloor: previsionV2SueloCuenta() });
    const aviso = Boolean(cruce || cuenta?.crossDate);
    const cambios = aviso ? null : previsionV2Cambios({ rows, tramo, today, horizonte: { dias: 30 }, guardar: false });
    if (cambios?.calculable) {
      const visto = contract.roundDifference(cambios.after.value - cambios.before.value);
      const cuando = previsionV2Visita(cambios.previousDate, today);
      const principal = visto ? previsionV2CausaPrincipal(cambios) : null;
      const causa = principal ? `, sobre todo por ${principal.id === "datos" && principal.label !== "Datos nuevos" ? "el saldo de hoy (calculado)" : PREVISION_V2_CAUSA[principal.id]}` : "";
      lineas.push(visto ? `${visto < 0 ? "−" : "+"}${money(Math.abs(visto))} frente a tu visita ${cuando}${causa}.` : `Igual que en tu visita ${cuando}.`);
    }
    if (cruce) lineas.push(`Ojo: el ${previsionV2Fecha(cruce.date, today)} bajáis del suelo. En la Previsión está el arreglo más barato.`);
    else if (cuenta?.crossDate) lineas.push(`Ojo: ${previsionV2CuentaFrase(cuenta, today)}.`);
    return { lineas: lineas.filter(Boolean), aviso };
  } catch {
    return null;
  }
}

/** «Ver el puente completo» (aviso de Cierre, puente-ui.js) en el tema nuevo: la hoja abierta y el foco en el puente. */
function previsionV2AbrirPuente() {
  if (!qs("planPrevisionV2") || qs("planPrevisionV2").hidden) return false;
  previsionV2CambiosAbierta = true;
  previsionV2Render();
  const titulo = qs("prevV2PuenteTitulo");
  if (!titulo) return false;
  titulo.scrollIntoView({ block: "start" });
  titulo.focus({ preventScroll: true });
  return true;
}

function previsionV2CausaPrincipal(cambios) {
  return globalThis.FinanceCanonicalForecastChanges?.mainCause(cambios) || null;
}

// ---- FX-31 · La insignia de confianza ------------------------------------------------------------------------------
// Tres señales que ya existen (días de cargo WP-10, saldos WP-26, acierto WP-12) dichas como «Confianza baja · media · alta»
// en canonical-forecast-confidence.js. La tarea que más la sube sale de la cola de WP-45 (euros de incertidumbre por minuto, la
// misma de Registrar › Saldos) más una propia de Previsión: decir el día de cargo de los pagos grandes que aún no lo tienen.

const PREVISION_V2_SENAL_DE_TAREA = Object.freeze({ balances: "saldos", statement: "saldos", close: "acierto" });

function previsionV2Confianza(tramo, today) {
  const engine = globalThis.FinanceCanonicalForecastConfidence;
  const queue = globalThis.FinanceCanonicalDataQueue;
  if (!engine) return null;
  try {
    const fin = previsionV2AddDays(today, 90);
    const pagos = tramo.filter((row) => row.date <= fin)
      .flatMap((row) => (row.events || []).filter((event) => event.kind === "outflow" && Number(event.amount) > 0).map((event) => ({ ...event, date: row.date })));
    const dates = globalThis.FinanceCanonicalForecastQuality?.dateQuality(pagos) || { value: null };
    const modo = (state?.balanceMode || "auto") === "auto" ? "auto" : "manual";
    const fecha = String(state?.balanceDate || "").slice(0, 10);
    const balances = {
      mode: modo,
      ageDays: fecha ? globalThis.FinanceCanonicalForecastContract.daysBetween(fecha, today) : null,
      staleAfterDays: globalThis.FinanceCanonicalDataAge?.STALE_AFTER_DAYS ?? 4,
    };
    const backtest = globalThis.FinanceCanonicalLiquidityBacktest;
    const result = backtest && typeof readLiquidityBacktestStore === "function"
      ? backtest.evaluate({ store: readLiquidityBacktestStore(), closes: loadMonthCloseBalances(), today })
      : null;
    // La ventana con la que se titula el acierto (WP-12): la del día 15 si tiene bastantes cierres, si no la del día 1, si no la que más lleve.
    const ventana = result
      ? ["d15", "d01"].map((id) => result.slots.find((slot) => slot.slot === id)).find((slot) => slot?.enough)
        || result.slots.slice().sort((a, b) => b.n - a.n)[0]
      : null;
    // La antigua etiqueta «Fiabilidad de la previsión» (P3/PVC17): el error del neto mensual en los meses conciliados, dentro del acierto.
    const pvc17 = typeof pvc17PredictiveHealthIndex === "function" ? (() => { try { return pvc17PredictiveHealthIndex(); } catch { return null; } })() : null;
    const monthly = pvc17?.samples ? { samples: pvc17.samples, meanAbsoluteError: pvc17.meanAbsoluteError } : null;
    const closes = { comparable: ventana?.n || 0, min: result?.minCloses || 3, errorPct: ventana?.enough ? ventana.pct : null, monthly };
    return engine.evaluate({ dates, balances, closes, tasks: queue ? previsionV2Tareas(queue, pagos, today) : [] });
  } catch {
    return null; // sin insignia antes que una insignia equivocada
  }
}

/** Las tareas que suben alguna señal, en el orden de la cola de WP-45: primero las que tienen euros por minuto. */
function previsionV2Tareas(queue, pagos, today) {
  const datos = typeof datosTasks === "function" && typeof datosSources === "function"
    ? (() => { try { return datosTasks(queue, datosSources(today), today); } catch { return []; } })()
    : [];
  const tareas = datos.filter((task) => PREVISION_V2_SENAL_DE_TAREA[task.id]).map((task) => ({ ...task, signal: PREVISION_V2_SENAL_DE_TAREA[task.id] }));
  // Los pagos grandes con día estimado: cada partida cuenta una vez, con su pago más grande de los próximos 90 días.
  const porPartida = new Map();
  // El gasto variable (súper, gasolina…) no tiene día de cargo: no es una tarea, aunque cuente como estimado en el % de WP-10.
  pagos.filter((event) => event.field !== "variableOperationalSpend" && !["declared", "observed", "rule"].includes(event.confidence)).forEach((event) => {
    const label = String(event.label || "").trim();
    if (label) porPartida.set(label, Math.max(porPartida.get(label) || 0, Number(event.amount) || 0));
  });
  const grandes = [...porPartida.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (grandes.length) {
    tareas.push({
      id: "dias-de-cargo", signal: "dias",
      label: grandes.length === 1 ? `Decir el día de cargo de «${grandes[0][0]}»` : `Decir el día de cargo de las ${grandes.length} partidas más grandes`,
      detail: grandes.map(([label]) => label).join(", "),
      uncertainty: Math.round(grandes.reduce((sum, [, amount]) => sum + amount, 0) * 100) / 100,
      basis: "lo que suman esos pagos: cualquiera de ellos puede caer otro día",
      minutes: queue.taskMinutes({ measuredSeconds: [], assumedMinutes: grandes.length * 0.5 }),
      action: { label: "Decir el día de cargo", nav: "planificacion-partidas" },
    });
  }
  if (!tareas.some((task) => task.signal === "acierto")) {
    tareas.push({
      id: "cierre-firmar", signal: "acierto", label: "Firmar cada cierre de mes con los saldos del banco", uncertainty: null,
      reasonUnknown: "Cada cierre firmado con los saldos del banco mide cuánto acierta la previsión; hacen falta 3.",
      minutes: queue.taskMinutes({ measuredSeconds: [], assumedMinutes: 3 }), action: { label: "Ir a Cierre", nav: "cierre" },
    });
  }
  const cola = queue.buildQueue({ tasks: tareas });
  return [...cola.ranked, ...cola.deadlines, ...cola.unestimated];
}

function previsionV2Minutos(minutes) {
  if (!minutes) return "";
  const segundos = Math.round(Number(minutes.value) * 60);
  const cuanto = segundos < 90 ? `${segundos} s` : `${String(Math.round(Number(minutes.value) * 10) / 10).replace(".", ",")} min`;
  return `unos ${cuanto} (${minutes.measured ? `medido en ${minutes.samples} usos` : "supuesto, sin medir"})`;
}

/** La insignia: un botón que despliega su hoja. `hojaId` permite pintarla también en Herramientas › Previsión (la misma, unificada). */
function previsionV2InsigniaHtml(confianza, { hojaId = "prevV2Confianza", abierta = previsionV2ConfianzaAbierta } = {}) {
  if (!confianza) return "";
  return `<button type="button" class="prev-v2-confianza" data-nivel="${escapeHtml(confianza.level)}" data-prevision-v2-confianza aria-expanded="${abierta}" aria-controls="${escapeHtml(hojaId)}"><span class="prev-v2-confianza-punto" aria-hidden="true"></span>${escapeHtml(confianza.label)}<span class="prev-v2-confianza-flecha" aria-hidden="true">${abierta ? "▾" : "▸"}</span></button>`;
}

function previsionV2TareaAccion(task) {
  const action = task?.action;
  if (!action) return "";
  if (action.nav) return `<button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-nav="${escapeHtml(action.nav)}">${escapeHtml(action.label)}</button>`;
  return `<a class="e19-btn e19-btn-secondary" href="${escapeHtml(action.href)}">${escapeHtml(action.label)}</a>`;
}

// ---- PRV-01 (novena auditoría, 14/11/2026), primera parte: el gasto variable, previsto frente a real ---------------------------
// Solo MIDE (canonical-variable-recalibration.js): no cambia ninguna cifra de la previsión (D-N11; el recálculo espera a D-N12).
// Lee los movimientos importados con la partida y el tipo de acción que ya tienen, la fila de cada tarjeta (Ajustes › Tarjetas)
// y lo previsto en «Gasto variable estimado» más las asignaciones personales, que salen de él.

// 14/11/2026, extracto del hogar: las dos tarjetas Carrefour se liquidan en CaixaBank como «Financie-<mes>» («Financie-octubre»).
// Ese concepto suele tener partida de Financiaciones: sin reconocerlo, la medición lo tomaba por una cuota y lo dejaba fuera del variable.
// 15/11/2026: CaixaBank corta el mes («FINANCIE-DICIEMBR», «SEPTIEMB»): vale el principio del nombre del mes.
const PREVISION_V2_TARJETA_LIQUIDACION = /master basica|servicios financieros carrefour|financiera carrefour|tarjeta carrefour|pass carrefour|\bfinancie[-\s]?(?:ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)[a-z]*\b/;
// 15/11/2026, «lo que más pesa» del hogar: sin partida, las cuotas de créditos (El Corte Inglés, Bankinter, Visa Oro, CaixaBank Payments,
// «recibo entidad de financiación»…) se medían como gasto variable. Se usa la categoría que ya les pone la app al importar
// (classifyTransaction): créditos, refinanciación y coche son cuota; los traspasos, traspaso. Una partida o un tipo puestos a mano mandan.
const PREVISION_V2_CATEGORIA_CUOTA = new Set(["Creditos antiguos", "Refinanciacion", "Coche"]);
const PREVISION_V2_CATEGORIA_TRASPASO = new Set(["Traspasos/ahorro"]);
const PREVISION_V2_TARJETA_SIN_REAL = /carrefour|visa|master|tarjeta|card\b/;
const PREVISION_V2_SUSCRIPCION = /netflix|hbo|\bmax\b|spotify|apple|icloud|disney|prime video|amazon prime|youtube|dazn|movistar\+|filmin|skyshowtime|suscrip/;
let previsionV2VariableCache = { key: "", value: null };
// 15/11/2026: lo que el hogar aparta de la medición («no es gasto del día a día»), por concepto, en este navegador y en la copia.
const PREVISION_V2_APARTADOS_KEY = "gasto-variable-apartados";
let previsionV2VariableAbierto = false;

function previsionV2Apartados() {
  try {
    const lista = JSON.parse(storageGet(storageKey(PREVISION_V2_APARTADOS_KEY), "[]"));
    return Array.isArray(lista) ? lista.map(String).slice(0, 200) : [];
  } catch {
    return [];
  }
}

/** 15/11/2026: apartar o devolver un concepto de la medición del gasto variable (solo cambia la medición, no la previsión). */
function previsionV2ApartarClick(event) {
  const apartar = event.target.closest("[data-prevision-v2-apartar]");
  const devolver = event.target.closest("[data-prevision-v2-devolver]");
  if (!apartar && !devolver) return false;
  const clave = (apartar || devolver).dataset[apartar ? "previsionV2Apartar" : "previsionV2Devolver"];
  const lista = previsionV2Apartados();
  previsionV2GuardaApartados(apartar ? [...lista, clave] : lista.filter((item) => item !== clave));
  previsionV2VariableAbierto = true;
  globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
  previsionV2Render();
  qs("planPrevisionV2")?.querySelector(".prev-v2-variable-detalle summary")?.focus();
  if (typeof announceStatus === "function") announceStatus(apartar ? "Apartado de la medición del gasto variable. Se puede devolver." : "Devuelto a la medición del gasto variable.");
  return true;
}

function previsionV2GuardaApartados(lista) {
  storageSet(storageKey(PREVISION_V2_APARTADOS_KEY), JSON.stringify([...new Set(lista.map(String))].slice(0, 200)));
  previsionV2VariableCache = { key: "", value: null };
}

function previsionV2Bloque(sectionName) {
  const name = normalizedText(sectionName || "");
  if (name.includes("financ")) return "financiacion";
  if (name.includes("ingreso")) return "ingreso";
  if (name.includes("variable")) return "variable";
  if (name.includes("fij") || name.includes("suscrip")) return "fijo";
  return null;
}

// N144 (14/12/2026; D-N91 «sí» con ?v3=1 y tope de 3) · «Mes raro». Es el MISMO «mes excepcional» de PVC16 (Ajustes › lo no recurrente: mismo
// almacén, misma copia, mismo motivo): una sola idea, no una segunda lista. Aquí deja de pesar también en el gasto variable medido
// (base, estacionalidad y «Usar lo medido»); el movimiento sigue en el real. Sin la bandera no se lee y todo sale como siempre.
let previsionV2RarosAbierto = false;
function previsionV2MesesRaros() {
  if (!(previsionV2V3() && typeof loadPvc16NonRecurringMonths === "function")) return [];
  return Object.keys(loadPvc16NonRecurringMonths() || {}).filter((month) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month)).sort();
}
function previsionV2MesLargo(key) {
  return new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
}
function previsionV2RarosHtml(m) {
  if (!previsionV2V3() || !m?.excluded) return "";
  const marcados = loadPvc16NonRecurringMonths();
  const aplicados = m.excluded.applied;
  const ignorados = m.excluded.ignored.filter((month) => m.rows.some((row) => row.month === month));
  const motivo = (month) => String(marcados[month]?.reason || "").slice(0, 40);
  const nombre = (month) => `${previsionV2MesLargo(month)}${motivo(month) ? ` (${motivo(month)})` : ""}`;
  const efecto = aplicados.length
    ? `<p class="e19-kpi-note" data-prevision-v2-raros-efecto><strong>Sin ${escapeHtml(aplicados.map(nombre).join(", "))}</strong>, el variable típico pasa de ${money(m.excluded.baseWithAll)} a ${money(m.base)} al mes. Siguen en el real, pero ya no pesan aquí ni en el aprendizaje de desviaciones (es el «mes excepcional» de Ajustes).</p>`
    : "";
  const aviso = ignorados.length
    ? `<p class="e19-kpi-note" data-prevision-v2-raros-aviso>${escapeHtml(ignorados.map(previsionV2MesLargo).join(", "))} ${ignorados.length === 1 ? "no cuenta" : "no cuentan"}: con más de 3 meses excluidos la media no es fiable, y solo se descuentan los 3 más recientes.</p>`
    : "";
  const lista = [...aplicados, ...ignorados].sort().map((month) => `<li>${escapeHtml(nombre(month))} <button type="button" class="hoy-v2-link" data-prevision-v2-raro-quitar="${month}">Quitar</button></li>`).join("");
  const libres = m.rows.map((row) => row.month).filter((month) => !(month in marcados)).reverse();
  const completo = aplicados.length >= 3;
  const formulario = completo
    ? `<p class="e19-kpi-note">Ya hay 3 meses excluidos, el máximo: quitad uno si queréis marcar otro.</p>`
    : libres.length
      ? `<div class="prev-v2-raros-form"><label>Mes <select data-prevision-v2-raro-mes>${libres.map((month) => `<option value="${month}">${escapeHtml(previsionV2MesLargo(month))}</option>`).join("")}</select></label> <label>Motivo <input type="text" maxlength="60" placeholder="un viaje, una obra, una paga extra…" data-prevision-v2-raro-motivo /></label> <button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-raro-marcar>Marcar</button></div>`
      : "";
  return `<div class="prev-v2-raros" data-prevision-v2-raros>${efecto}${aviso}
      <details${previsionV2RarosAbierto || lista ? " open" : ""}><summary>Meses raros (viaje, obra, paga extra…)${aplicados.length ? ` · ${aplicados.length}` : ""}</summary>
        ${lista ? `<ul class="prev-v2-raros-lista">${lista}</ul>` : `<p class="e19-kpi-note">Ningún mes marcado. Un mes raro deja de pesar en el gasto variable medido; como mucho, 3 de los últimos 12.</p>`}
        ${formulario}
      </details></div>`;
}
function previsionV2RarosClick(event) {
  const boton = event.target.closest("[data-prevision-v2-raro-marcar],[data-prevision-v2-raro-quitar]");
  if (!boton || !previsionV2V3() || typeof markPvc16NonRecurringMonth !== "function") return false;
  const today = isoLocalDate(new Date());
  const caja = boton.closest("[data-prevision-v2-raros]");
  if (boton.matches("[data-prevision-v2-raro-quitar]")) {
    const month = boton.dataset.previsionV2RaroQuitar;
    unmarkPvc16NonRecurringMonth(month);
    announceStatus(`${previsionV2MesLargo(month)} vuelve a contar en el gasto variable medido.`);
  } else {
    const month = caja?.querySelector("[data-prevision-v2-raro-mes]")?.value || "";
    const campo = caja?.querySelector("[data-prevision-v2-raro-motivo]");
    const motivo = String(campo?.value || "").trim();
    const actual = previsionV2GastoVariable(today);
    if (actual?.excluded?.applied?.length >= 3) { announceStatus("Ya hay 3 meses excluidos, el máximo. Quitad uno antes."); return true; }
    if (!month) return true;
    if (!motivo) { announceStatus("Escribid el motivo (un viaje, una obra…) antes de marcar el mes."); campo?.focus?.(); return true; }
    markPvc16NonRecurringMonth(month, motivo);
    announceStatus(`${previsionV2MesLargo(month)} marcado como raro: deja de pesar en el gasto variable medido.`);
  }
  previsionV2RarosAbierto = true;
  if (typeof queueRemoteSave === "function") queueRemoteSave();
  globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
  previsionV2VariableCache = { key: "", value: null };
  if (typeof renderPvc16NonRecurringMonths === "function") renderPvc16NonRecurringMonths();
  previsionV2Render();
  qs("planPrevisionV2")?.querySelector("[data-prevision-v2-raros] summary")?.focus?.();
  return true;
}

function previsionV2GastoVariable(today) {
  const engine = globalThis.FinanceCanonicalVariableRecalibration;
  const transactions = baseData?.transactions || [];
  if (!engine) return { error: "falta el cálculo de la medición; recarga la app" };
  if (!transactions.length) return { empty: true };
  const apartados = previsionV2Apartados();
  const raros = previsionV2MesesRaros();
  const key = `${transactions.length}|${transactions[0]?.date || ""}|${transactions.at(-1)?.date || ""}|${Object.keys(movementMappings || {}).length}|${today.slice(0, 7)}|${apartados.join("~")}|${raros.join("~")}`;
  if (previsionV2VariableCache.key === key) return previsionV2VariableCache.value;
  let value = null;
  try {
    const cardRows = new Set((typeof loadCardCycles === "function" ? loadCardCycles().cards : []).map((card) => card.rowKey).filter(Boolean));
    // Las filas del plan que reciben las liquidaciones de tarjeta: las de Ajustes › Tarjetas y aquellas a las que el hogar ha llevado
    // un cargo reconocido como liquidación. Lo que el plan prevé en ellas también es consumo previsto (se compara con lo real).
    const cardPlanRows = new Set(cardRows);
    // 8/12 (E1, D-N86): las filas con algún movimiento en los últimos 92 días, para avisar de las de tarjeta que solo tienen previsto.
    const desdeReal = new Date(Date.parse(`${today}T00:00:00Z`) - 92 * 86400000).toISOString().slice(0, 10);
    const conReal = new Set();
    const movements = transactions.map((row) => {
      const mapping = mappingForMovement(row);
      const text = normalizedText(`${row.movement || ""} ${row.details || ""}`);
      if (mapping && String(row.date || "") >= desdeReal) conReal.add(seriesKeyForRow(mapping.row));
      if (mapping && PREVISION_V2_TARJETA_LIQUIDACION.test(text)) cardPlanRows.add(seriesKeyForRow(mapping.row));
      return {
        date: row.date,
        amount: Number(row.amount || 0),
        account: row.accountId || row.account || "",
        conceptKey: movementMappingKey(row),
        label: movementDisplayName(row),
        block: mapping ? previsionV2Bloque(mapping.row.sectionName) : PREVISION_V2_CATEGORIA_CUOTA.has(row.category) ? "financiacion" : null,
        actionType: actionTypeEntryForMovement(row)?.actionType || (!mapping && PREVISION_V2_CATEGORIA_TRASPASO.has(row.category) ? "transferencia_interna" : null),
        cardSettlement: (mapping && cardRows.has(seriesKeyForRow(mapping.row))) || PREVISION_V2_TARJETA_LIQUIDACION.test(text),
      };
    });
    // Lo previsto de los meses ya pasados también cuenta para compararlo con lo real: los meses del plan desde su inicio, no solo
    // los de la previsión (que empieza en el mes actual).
    const planMonths = (baseData?.monthlyPlanning?.months || []).map((month, index) => ({ index, key: month.key, label: month.label }));
    const variableRow = variableOperationalPlanningRow();
    const expenseRows = (baseData?.monthlyPlanning?.sections || []).filter((section) => section.kind === "expense").flatMap((section) => section.rows || []);
    const plannedByMonth = {};
    const plannedVariableByMonth = {};
    const plannedCardByMonth = {};
    const subscriptionsByMonth = {};
    const cardRowsInPlan = expenseRows.filter((row) => cardPlanRows.has(seriesKeyForRow(row)));
    planMonths.forEach((month) => {
      if (!variableRow) return;
      plannedVariableByMonth[month.key] = round2(plannedValueForRow(variableRow, month) + personalAllowanceTotal(month));
      plannedCardByMonth[month.key] = round2(cardRowsInPlan.reduce((sum, row) => sum + plannedValueForRow(row, month), 0));
      plannedByMonth[month.key] = round2(plannedVariableByMonth[month.key] + plannedCardByMonth[month.key]);
      subscriptionsByMonth[month.key] = round2(expenseRows.filter((row) => PREVISION_V2_SUSCRIPCION.test(normalizedText(displayLabelForRow(row)))).reduce((sum, row) => sum + plannedValueForRow(row, month), 0));
    });
    const completeMonths = engine.completeMonthsFrom(movements, today);
    // «La Mastercard la pagamos entera, NO revolving» (hogar, 14/11/2026, D-N12 pregunta 1): modo «total».
    // N58 (D-N12 = D-N70 e, 3/12/2026): la proyección hasta el último mes del plan, para aplicarla desde enero.
    value = engine.recalibrate(movements, { completeMonths, excludeMonths: raros, plannedByMonth, subscriptionsByMonth, cardMode: "total", setAside: apartados, startMonthKey: engine.addMonths(today.slice(0, 7), 1), endMonthKey: planMonths.at(-1)?.key || "" });
    // Para decir de dónde sale lo previsto: la fila de variable (con las asignaciones) y las filas de las tarjetas, en los mismos meses.
    const comparados = value.rows.slice(-12).map((row) => row.month).filter((month) => month in plannedByMonth);
    const media = (map) => (comparados.length ? round2(comparados.reduce((sum, month) => sum + (map[month] || 0), 0) / comparados.length) : null);
    // 8/12 (E1, D-N86; capturas del hogar): una fila del plan que parece de tarjeta, con previsto de aquí en adelante y sin ningún
    // movimiento en tres meses, no resta de lo medido: si su cargo llega por otra fila, ya está dentro y al aplicar contaría dos veces.
    const futuros = planMonths.filter((month) => month.key >= engine.addMonths(today.slice(0, 7), 1)).slice(0, 12);
    const porClave = new Map(); // con las partidas creadas a mano, que solo existen en sus meses
    futuros.forEach((month) => planningSectionsForMonth("expense", month).forEach((section) => (section.rows || []).forEach((row) => {
      if (isVariableOperationalRow(row) || row.personalAllowance) return;
      const clave = seriesKeyForRow(row);
      const item = porClave.get(clave) || { label: displayLabelForRow(row), total: 0 };
      item.total += Number(plannedValueForRow(row, month)) || 0;
      porClave.set(clave, item);
    })));
    const sinReal = [...porClave.entries()].filter(([clave, item]) => {
      const nombre = normalizedText(item.label);
      return !cardPlanRows.has(clave) && !conReal.has(clave) && PREVISION_V2_TARJETA_SIN_REAL.test(nombre) && !/prestamo|refinanc/.test(nombre);
    }).map(([, item]) => ({ label: item.label, perMonth: round2(item.total / futuros.length) })).filter((row) => row.perMonth > 0);
    value = { ...value, plannedVariableAverage: media(plannedVariableByMonth), plannedCardAverage: media(plannedCardByMonth), cardPlanRows: cardRowsInPlan.length, plannedCardByMonth, cardRowsSinReal: sinReal };
  } catch (error) {
    // Sin medición antes que una medición equivocada, pero diciéndolo: en silencio no se sabe si falta o si ha fallado (14/11).
    value = { error: String(error?.message || error || "error desconocido").slice(0, 160) };
  }
  previsionV2VariableCache = { key, value };
  return value;
}

function previsionV2Pct(value) {
  return `${Number(value).toLocaleString("es-ES", { maximumFractionDigits: 1 })} %`;
}

// 14/11/2026 (el hogar no la encontraba): tarjeta propia en Previsión, a la vista, y no dentro de la hoja de la insignia, que solo se
// pinta con punto más bajo y confianza calculada. Si no puede medir, lo dice en una línea (decisión 4 del rediseño), nunca en blanco.
// N58 (D-N12, aprobada el 3/12 en D-N70 e): «Gasto variable estimado» pasa a ser lo medido, con su estacionalidad, desde el enero
// siguiente hasta el final del plan. Lo previsto en las filas de las tarjetas se resta (ya cuenta), y las asignaciones personales salen
// del variable como siempre (plannedValueForRow). Primero «qué ocurrirá»; se deshace hasta recargar (después, Plan › Partidas › Series).
let previsionV2VariableAplicar = null; // "pedido" | { cambios }
function previsionV2MesCorto(key) {
  return new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "short", year: "numeric" });
}
function previsionV2VariableDesde(today) {
  return `${Number(today.slice(0, 4)) + 1}-01`;
}
function previsionV2VariableCambios(m, today) {
  const row = variableOperationalPlanningRow();
  if (!row || !m?.projection?.length) return [];
  const desde = previsionV2VariableDesde(today);
  const meses = new Map(forecastMonths().map((month) => [month.key, month]));
  return m.projection.filter((item) => item.month >= desde && meses.has(item.month)).map((item) => {
    const month = meses.get(item.month);
    const overrideKey = overrideKeyForRow(row, month);
    const previo = seriesOverrides[overrideKey];
    const antes = round2(previo?.planned !== undefined && previo?.planned !== "" ? Number(previo.planned || 0) : variableOperationalFormulaValue(month));
    return { key: overrideKey, month: item.month, antes, despues: round2(Math.max(0, item.variable - (m.plannedCardByMonth?.[item.month] || 0))), previo };
  });
}
// N75 (D-N90 d, 10/12/2026; solo con ?v3=1, D-N87) · «Qué pasará con el suelo» antes de «Aplicar». Antes de escribir nada en el plan, la
// vista simula el cambio con el MISMO motor que pinta la previsión (el escenario canónico y su auditoría diaria) y dice cuánto baja el
// punto más bajo de los próximos 12 meses y si cruza el suelo. No suma diferencias: el mes y el día dentro del mes importan, y por eso se
// simula. La ejecución es EN SECO: no asigna canonicalEngineRuns, canonicalScenarioResults ni canonicalDailyEngineRuns (no se guarda nada
// ni se pinta nada), pone los cambios en seriesOverrides solo durante el cálculo y los deja como estaban en un `finally`. Comprobado en
// el navegador: sin cambio, el punto más bajo coincide con el de la previsión; con un cambio, coincide con el de aplicarlo de verdad.
const PREVISION_V2_VISTA_DIAS = 365;
let previsionV2VistaCache = { key: "", value: null }; // la de la última caja pedida
let previsionV2VistaRecientes = []; // con dos cajas a la vista, una sola memoria hacía que cada una borrara la otra y, en un dispositivo lento, se repintara sin parar
// N135: el segundo toque de «Aplicar» cuando el cambio baja del suelo es el componente común de ux-shell.js (FinanceUxShell.peligro), con su plazo de 10 s.
let previsionV2PeligroControl = null;
let previsionV2PeligroVisto = { key: "", huella: "" }; // la vista previa y los datos que se enseñaron al pedir la confirmación
function previsionV2Peligro() {
  return (previsionV2PeligroControl ||= globalThis.FinanceUxShell.peligro({ ms: 10000, alCambiar: () => previsionV2Render() }));
}

// N133 (10/12/2026): lo que tarda el motor en ESTE dispositivo. Cada simulación calculada (no las de la caché) anota su duración; el informe de N26 las
// lee como agregados (cuántas, la primera, la mediana y el p95, en ms; nada del hogar). Presupuesto: si en este dispositivo la mediana pasa de 300 ms,
// la vista previa deja de calcular en el pintado: dice «Calculando…» y calcula después, sin bloquear la pantalla (el primer cálculo es siempre inmediato,
// porque es el que mide). `globalThis.__previsionV2PresupuestoMs` existe solo para que las pruebas fuercen el camino lento.
const PREVISION_V2_MOTOR_PRESUPUESTO_MS = 300;
const PREVISION_V2_MOTOR_MUESTRAS = 50;
let previsionV2MotorMs = [];
let previsionV2MotorPrimera = null;
let previsionV2VistaPendiente = ""; // clave de la simulación diferida que ya está en marcha

function previsionV2MotorAnotar(ms) {
  if (!Number.isFinite(ms) || ms < 0) return;
  if (previsionV2MotorPrimera === null) previsionV2MotorPrimera = Math.round(ms);
  previsionV2MotorMs.push(Math.round(ms));
  if (previsionV2MotorMs.length > PREVISION_V2_MOTOR_MUESTRAS) previsionV2MotorMs.shift();
}

/** { n, primera, mediana, p95 } en ms de las simulaciones calculadas en esta sesión, o null si aún no hay ninguna. */
function previsionV2MotorMedidas() {
  if (!previsionV2MotorMs.length) return null;
  const orden = [...previsionV2MotorMs].sort((x, y) => x - y);
  const p = (q) => orden[Math.min(orden.length - 1, Math.ceil(orden.length * q) - 1)];
  return { n: previsionV2MotorMs.length, primera: previsionV2MotorPrimera, mediana: p(0.5), p95: p(0.95) };
}

function previsionV2MotorLento() {
  const medidas = previsionV2MotorMedidas();
  const presupuesto = Number.isFinite(globalThis.__previsionV2PresupuestoMs) ? globalThis.__previsionV2PresupuestoMs : PREVISION_V2_MOTOR_PRESUPUESTO_MS;
  return Boolean(medidas) && medidas.mediana > presupuesto;
}
globalThis.previsionV2MotorMedidas = previsionV2MotorMedidas;

/** El punto más bajo y el saldo al final de los próximos 12 meses de una línea diaria, o null. */
function previsionV2VistaMedir(rows, today) {
  const contract = globalThis.FinanceCanonicalForecastContract;
  const to = previsionV2AddDays(today, PREVISION_V2_VISTA_DIAS);
  const tramo = (Array.isArray(rows) ? rows : []).filter((row) => row?.date >= today && row.date <= to && Number.isFinite(Number(row.total)));
  const low = contract?.lowPoint(tramo, {});
  const fin = tramo.at(-1);
  // N128: también la cuenta corriente (donde el hogar siente el suelo): su punto más bajo, si las filas la traen.
  const cuentas = tramo.filter((row) => Number.isFinite(Number(row.checking)));
  const minCuenta = cuentas.reduce((m, row) => (m === null || Number(row.checking) < Number(m.checking) ? row : m), null);
  return low && fin ? { low: Number(low.value), lowDate: low.date, end: Number(fin.total), endDate: fin.date, check: minCuenta ? { low: Number(minCuenta.checking), lowDate: minCuenta.date } : null } : null;
}

/**
 * Simula los cambios («cambio.key» pasa a «cambio.despues») y, N128, los días de cargo (`dias`: [[clave de partida, día]]), y devuelve
 * { antes, despues } o null si no se puede (nunca lanza). Los días de cargo viven en un almacén local que se guarda al momento: en seco se
 * sustituye UN INSTANTE la función que los lee (`loadChargeDays`) y se restaura en el `finally`; no se escribe nada.
 */
function previsionV2VistaSimular(cambios, today, dias = [], filas = []) {
  const cargoOriginal = typeof loadChargeDays === "function" ? loadChargeDays : null;
  try {
    const diaria = typeof canonicalDailyEngineRuns !== "undefined" ? canonicalDailyEngineRuns.active?.rows : null;
    const motorEntrada = globalThis.FinanceCanonicalDailyInput;
    const motorDiario = globalThis.FinanceCanonicalDailyEngine;
    if (!diaria?.length || !motorEntrada || !motorDiario || !(cambios.length || dias.length || filas.length)) return null;
    if (dias.length && (!cargoOriginal || !globalThis.FinanceCanonicalChargeDays)) return null;
    const antes = previsionV2VistaMedir(diaria, today);
    if (!antes) return null;
    const guardados = cambios.map((cambio) => ({ key: cambio.key, estaba: Object.prototype.hasOwnProperty.call(seriesOverrides, cambio.key), valor: seriesOverrides[cambio.key] }));
    const supuestos = scenarioSettings.forecastAssumptions;
    const inicio = typeof performance !== "undefined" ? performance.now() : null;
    try {
      cambios.forEach((cambio) => { seriesOverrides[cambio.key] = { ...(cambio.previo || {}), planned: cambio.despues }; });
      filas.forEach((fila) => customPlanningRows.push(fila)); // N72: el movimiento previsto, solo mientras dura el cálculo (se quita en el `finally`)
      if (dias.length) {
        const almacen = dias.reduce((actual, [clave, dia]) => globalThis.FinanceCanonicalChargeDays.setDay(actual, clave, dia, { source: "declarado", now: "" }), cargoOriginal());
        globalThis.loadChargeDays = () => almacen;
      }
      const salidas = typeof projectPlan !== "undefined" ? projectPlan?.outflows || [] : [];
      const escenario = computeCanonicalScenario(salidas, { engineContext: "active", captureEngineRun: false });
      const entrada = canonicalEngineInput(salidas, { engineContext: "active" });
      const foto = motorDiario.buildSnapshot(motorEntrada.build(entrada, escenario.rows, { operatingReserve: state.operatingReserve }), null, { reason: "n75-vista-previa" });
      const despues = previsionV2VistaMedir(foto?.rows, today);
      return despues ? { antes, despues } : null;
    } finally {
      if (inicio !== null) previsionV2MotorAnotar(performance.now() - inicio);
      if (cargoOriginal) globalThis.loadChargeDays = cargoOriginal;
      filas.forEach((fila) => { const i = customPlanningRows.indexOf(fila); if (i >= 0) customPlanningRows.splice(i, 1); });
      guardados.forEach((g) => { if (g.estaba) seriesOverrides[g.key] = g.valor; else delete seriesOverrides[g.key]; });
      scenarioSettings.forecastAssumptions = supuestos;
    }
  } catch {
    return null;
  }
}

/**
 * Verde («ok»): el punto más bajo no baja (o sube). Ámbar («aviso»): baja pero se queda sobre el suelo. Rojo («malo»): baja y queda bajo
 * el suelo. Un punto más bajo que ya estaba bajo el suelo y no empeora no es rojo: es verde con su aviso.
 */
function previsionV2VistaEstado(vista, floor, floorCuenta = 0) {
  const diferencia = vista.despues.low - vista.antes.low;
  const bajoSuelo = vista.despues.low < floor;
  const base = diferencia >= -1 ? "ok" : bajoSuelo ? "malo" : "aviso";
  // N128: la cuenta corriente, aparte. Rojo si el cambio la deja bajo su mínimo y la empeora; un mínimo que ya estaba roto y no empeora no es rojo.
  const a = vista.antes.check;
  const d = vista.despues.check;
  const difCuenta = a && d ? d.low - a.low : null;
  const cuentaMala = floorCuenta > 0 && difCuenta !== null && d.low < floorCuenta && difCuenta < -1;
  return { estado: cuentaMala ? "malo" : base, diferencia, bajoSuelo, difCuenta, cuentaMala, bajoSueloCuenta: floorCuenta > 0 && d ? d.low < floorCuenta : false };
}

/** Los datos de la previsión de ahora. La huella diaria hace falta: la mensual no cambia si un gasto solo cambia de día. */
function previsionV2VistaHuella() {
  const actual = typeof canonicalDailyEngineRuns !== "undefined" ? canonicalDailyEngineRuns.active : null;
  return `${actual?.monthlyFingerprint || ""}|${actual?.fingerprint || ""}`;
}

function previsionV2VistaAnotar(key, value) {
  previsionV2VistaCache = { key, value };
  previsionV2VistaRecientes = [previsionV2VistaCache, ...previsionV2VistaRecientes].slice(0, 4);
}

/** El bloque de la vista previa, y el estado para colorear «Aplicar». Vacío (y sin bloquear nada) si no se puede simular o no hay `?v3=1`. */
function previsionV2VistaPrevia(cambios, today, { sincrono = false, dias = [], filas = [], siempre = false } = {}) {
  if (!(previsionV2V3() || siempre) || !(cambios?.length || dias.length || filas.length)) return { html: "", estado: null };
  const floor = globalThis.FinanceCanonicalHomeMargin?.normalizeFloor(state?.liquidityFloor) ?? 0;
  const floorCuenta = previsionV2SueloCuenta();
  const key = `${cambios.map((cambio) => `${cambio.key}:${cambio.despues}`).join("|")}|dias:${dias.join(",")}|filas:${filas.map((fila) => `${fila.id}:${fila.monthKey}:${fila.plannedValue}`).join(",")}|${today}|${floor}|${floorCuenta}|${previsionV2VistaHuella()}`;
  const reciente = previsionV2VistaRecientes.find((item) => item.key === key);
  if (reciente) previsionV2VistaCache = reciente;
  if (previsionV2VistaCache.key !== key) {
    // N133: en un dispositivo lento no se calcula dentro del pintado (la pantalla se quedaría parada): se avisa y se calcula justo después.
    // «Aplicar» pide siempre el cálculo inmediato (`sincrono`): el freno del rojo no puede depender de que haya terminado de calcular.
    if (!sincrono && previsionV2MotorLento()) {
      if (previsionV2VistaPendiente !== key) {
        previsionV2VistaPendiente = key;
        setTimeout(() => {
          if (previsionV2VistaPendiente === key) previsionV2VistaPendiente = "";
          if (previsionV2VistaRecientes.some((item) => item.key === key)) return;
          previsionV2VistaAnotar(key, previsionV2VistaSimular(cambios, today, dias, filas));
          previsionV2Render();
        }, 30);
      }
      return { html: `<p class="e19-kpi-note prev-v2-vista-previa" data-prevision-vista-previa="calculando" role="status">Calculando qué pasará con el suelo… «Aplicar» funciona ya; si el cambio bajara del suelo, os lo dirá antes de aplicar.</p>`, estado: null, key, calculando: true };
    }
    previsionV2VistaAnotar(key, previsionV2VistaSimular(cambios, today, dias, filas));
  }
  const vista = previsionV2VistaCache.value;
  if (!vista) return { html: `<p class="e19-kpi-note prev-v2-vista-previa" data-prevision-vista-previa="sin-datos">No he podido simular el efecto sobre el suelo. «Aplicar» funciona como siempre y ${dias.length ? "se cambia en Plan › Partidas" : "se deshace hasta recargar"}.</p>`, estado: null, key, sinVista: true };
  const { estado, diferencia, bajoSuelo, cuentaMala, bajoSueloCuenta } = previsionV2VistaEstado(vista, floor, floorCuenta);
  const f = (iso) => previsionV2Fecha(iso, today);
  const titulo = estado === "malo" && cuentaMala && !(vista.despues.low < floor && vista.despues.low - vista.antes.low < -1)
    ? "Con este cambio la cuenta corriente baja de su mínimo"
    : { ok: "El punto más bajo no baja", aviso: "El punto más bajo baja, sin llegar al suelo", malo: "Con este cambio la previsión baja de vuestro suelo" }[estado];
  const marca = { ok: "✓", aviso: "▲", malo: "✖" }[estado];
  const notaCuenta = cuentaMala ? ` La cuenta corriente quedaría ${money(Math.round(floorCuenta - vista.despues.check.low))} por debajo de su mínimo de ${money(floorCuenta)} el ${f(vista.despues.check.lowDate)}.` : bajoSueloCuenta ? ` La cuenta corriente sigue por debajo de su mínimo, como ya estaba.` : "";
  const nota = (estado === "malo" && bajoSuelo && diferencia < -1)
    ? ` Quedaría ${money(Math.round(floor - vista.despues.low))} por debajo del suelo de ${money(floor)} el ${f(vista.despues.lowDate)}.`
    : bajoSuelo ? ` Sigue por debajo del suelo de ${money(floor)}, como ya estaba.` : estado === "aviso" ? ` Quedan ${money(Math.round(vista.despues.low - floor))} sobre el suelo de ${money(floor)}.` : "";
  // La resta de las dos cifras que se leen al lado, ya redondeadas: 6.892 y 6.862 son −30, no −31.
  const dif = (antes, despues) => {
    const n = Math.round(despues) - Math.round(antes);
    return n ? `${n > 0 ? "+" : "−"}${money(Math.abs(n))}` : "igual";
  };
  return {
    estado,
    key,
    html: `<div class="prev-v2-vista-previa is-${estado}" data-prevision-vista-previa="${estado}" role="status">
      <p class="prev-v2-vista-titulo"><span aria-hidden="true">${marca}</span> <strong>${escapeHtml(titulo)}.</strong>${escapeHtml(nota + notaCuenta)}</p>
      <table class="prev-v2-vista-tabla"><caption class="sr-only">Antes y después de aplicar, próximos 12 meses</caption>
        <thead><tr><th scope="col"><span class="sr-only">Medida</span></th><th scope="col">Ahora</th><th scope="col">Después</th><th scope="col">Diferencia</th></tr></thead>
        <tbody>
          <tr><th scope="row">Punto más bajo</th><td>${escapeHtml(money(Math.round(vista.antes.low)))}<small>${escapeHtml(f(vista.antes.lowDate))}</small></td><td>${escapeHtml(money(Math.round(vista.despues.low)))}<small>${escapeHtml(f(vista.despues.lowDate))}</small></td><td>${escapeHtml(dif(vista.antes.low, vista.despues.low))}</td></tr>
          ${vista.antes.check && vista.despues.check && floorCuenta > 0 ? `<tr><th scope="row">Cuenta corriente, lo más bajo</th><td>${escapeHtml(money(Math.round(vista.antes.check.low)))}<small>${escapeHtml(f(vista.antes.check.lowDate))}</small></td><td>${escapeHtml(money(Math.round(vista.despues.check.low)))}<small>${escapeHtml(f(vista.despues.check.lowDate))}</small></td><td>${escapeHtml(dif(vista.antes.check.low, vista.despues.check.low))}</td></tr>` : ""}
          <tr><th scope="row">Saldo a 12 meses</th><td>${escapeHtml(money(Math.round(vista.antes.end)))}</td><td>${escapeHtml(money(Math.round(vista.despues.end)))}</td><td>${escapeHtml(dif(vista.antes.end, vista.despues.end))}</td></tr>
        </tbody></table>
      <p class="e19-kpi-note">Simulado con el mismo motor de la previsión, sobre el total de liquidez${floorCuenta > 0 ? " y, aparte, la cuenta corriente" : ""}; no cambia nada hasta pulsar «Aplicar».</p>
    </div>`,
  };
}

/** «Aplicar» y su segundo toque: en rojo, el primer toque no aplica, pide confirmar. Devuelve true si el toque se ha consumido pidiendo confirmación. */
function previsionV2VistaPideConfirmar(estado, siempre = false) {
  if (!(previsionV2V3() || siempre) || estado !== "malo") return false;
  // Si los datos o el cambio son otros, lo que se confirma ya no es lo que se leyó: se vuelve a pedir con la vista de ahora.
  if (previsionV2PeligroVisto.key !== previsionV2VistaCache.key) previsionV2Peligro().reiniciar();
  previsionV2PeligroVisto = { key: previsionV2VistaCache.key, huella: previsionV2VistaHuella() };
  return previsionV2Peligro().pedir(true);
}

/** ¿Está pedida la confirmación de la caja que se está pintando (y no de otra)? Con datos nuevos deja de estarlo: vuelve a «Aplicar…» (también en views/cola-fechas.js). */
function previsionV2PeligroArmado() {
  if (previsionV2Peligro().armada && previsionV2PeligroVisto.huella !== previsionV2VistaHuella()) previsionV2Peligro().reiniciar();
  return previsionV2Peligro().armada && previsionV2PeligroVisto.key === previsionV2VistaCache.key;
}

function previsionV2VistaBoton(estado, atributo) {
  const confirmando = previsionV2PeligroArmado() && estado === "malo";
  const texto = estado === "malo" ? (confirmando ? "Sí, aplicar aunque baje del suelo" : "Aplicar…") : "Aplicar";
  return `<button type="button" class="e19-btn e19-btn-primary${estado ? ` prev-v2-aplicar-${estado}` : ""}" ${atributo}>${texto}</button>`;
}

function previsionV2VariableAplicarHtml(m, today) {
  const cambios = previsionV2VariableCambios(m, today);
  if (!cambios.length) return "";
  if (previsionV2VariableAplicar?.cambios) {
    return `<p class="e19-kpi-note prev-v2-variable-aplicar" role="status">Aplicado: el gasto variable de la previsión es ya el medido, desde ${escapeHtml(previsionV2MesCorto(cambios[0].month))} (${previsionV2VariableAplicar.cambios.length} meses). <button type="button" class="hoy-v2-link" data-prevision-v2-variable-deshacer>Deshacer</button> (hasta recargar).</p>`;
  }
  const yaAplicado = cambios.every((cambio) => Math.abs(cambio.antes - cambio.despues) < 1);
  if (yaAplicado) return `<p class="e19-kpi-note prev-v2-variable-aplicar">La previsión ya usa el gasto variable medido desde ${escapeHtml(previsionV2MesCorto(cambios[0].month))} (lo decidisteis el 3/12, D-N12).</p>`;
  if (previsionV2VariableAplicar !== "pedido") {
    return `<p class="prev-v2-variable-aplicar"><button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-variable-pedir>Usar lo medido en la previsión desde enero</button></p>`;
  }
  const media = (lista) => round2(lista.reduce((sum, cambio) => sum + cambio.despues, 0) / lista.length);
  const anyo = cambios.slice(0, 12);
  const max = anyo.reduce((best, cambio) => (cambio.despues > best.despues ? cambio : best), anyo[0]);
  const min = anyo.reduce((best, cambio) => (cambio.despues < best.despues ? cambio : best), anyo[0]);
  const vistaPrevia = previsionV2VistaPrevia(cambios, today);
  const dobles = m.cardRowsSinReal || [];
  const doblesHtml = dobles.length
    ? `<p class="e19-kpi-note" data-prevision-v2-variable-dobles><strong>Antes de aplicar, mirad ${dobles.length === 1 ? "esta fila" : "estas filas"}:</strong> ${dobles.map((row) => `${escapeHtml(row.label)} (${money(row.perMonth)} al mes)`).join("; ")}. ${dobles.length === 1 ? "Parece" : "Parecen"} de tarjeta, ${dobles.length === 1 ? "tiene" : "tienen"} previsto y ningún movimiento en los últimos tres meses. Si su cargo llega por otra fila, ya está en lo medido y, al aplicar, contaría dos veces: en ese caso, poned su previsto a 0 desde enero en Plan › Partidas.</p>`
    : "";
  return `<div class="prev-v2-variable-aplicar" role="status">
      <p><strong>Qué ocurrirá:</strong> «Gasto variable estimado» pasa de ${money(anyo[0].antes)} a una media de ${money(media(anyo))} al mes el primer año (de ${money(min.despues)} en ${escapeHtml(previsionV2MesCorto(min.month))} a ${money(max.despues)} en ${escapeHtml(previsionV2MesCorto(max.month))}, por la estacionalidad), en ${cambios.length} meses hasta el final del plan. Las tarjetas y las asignaciones personales siguen aparte.</p>
      ${doblesHtml}
      ${vistaPrevia.html}
      <p>${vistaPrevia.estado ? previsionV2VistaBoton(vistaPrevia.estado, "data-prevision-v2-variable-aplicar") : `<button type="button" class="e19-btn e19-btn-primary" data-prevision-v2-variable-aplicar>Aplicar</button>`} <button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-variable-cancelar>Cancelar</button></p>
    </div>`;
}
function previsionV2VariableAplicarClick(event) {
  const boton = event.target.closest("[data-prevision-v2-variable-pedir],[data-prevision-v2-variable-aplicar],[data-prevision-v2-variable-cancelar],[data-prevision-v2-variable-deshacer]");
  if (!boton) return false;
  const today = isoLocalDate(new Date());
  if (boton.matches("[data-prevision-v2-variable-pedir]")) { previsionV2VariableAplicar = "pedido"; previsionV2Peligro().reiniciar(); }
  else if (boton.matches("[data-prevision-v2-variable-cancelar]")) { previsionV2VariableAplicar = null; previsionV2Peligro().reiniciar(); }
  else if (boton.matches("[data-prevision-v2-variable-aplicar]")) {
    const cambios = previsionV2VariableCambios(previsionV2GastoVariable(today), today);
    if (previsionV2VistaPideConfirmar(previsionV2VistaPrevia(cambios, today, { sincrono: true }).estado)) {
      previsionV2VariableCache = { key: "", value: null };
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector("[data-prevision-v2-variable-aplicar]")?.focus?.();
      return true;
    }
    previsionV2Peligro().reiniciar();
    cambios.forEach((cambio) => { seriesOverrides[cambio.key] = { ...(cambio.previo || {}), planned: cambio.despues }; });
    previsionV2VariableAplicar = { cambios: cambios.map(({ key, previo }) => ({ key, previo })) };
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    saveSeriesOverrides();
    refreshAllSectionsAfterDataChange();
  } else if (previsionV2VariableAplicar?.cambios) {
    previsionV2VariableAplicar.cambios.forEach(({ key, previo }) => { if (previo === undefined) delete seriesOverrides[key]; else seriesOverrides[key] = previo; });
    previsionV2VariableAplicar = null;
    saveSeriesOverrides();
    refreshAllSectionsAfterDataChange();
    globalThis.announceStatus?.("Deshecho: el gasto variable vuelve a lo previsto antes.");
  }
  previsionV2VariableCache = { key: "", value: null };
  previsionV2Render();
  const foco = qs("planPrevisionV2")?.querySelector(".prev-v2-variable-aplicar button") || qs("prevV2VariableTitulo");
  if (foco && foco.tagName !== "BUTTON") foco.setAttribute("tabindex", "-1");
  foco?.focus?.();
  return true;
}

function previsionV2GastoVariableHtml(today) {
  const m = previsionV2GastoVariable(today);
  if (!m) return "";
  const pendiente = (texto) => `<p class="prev-v2-variable prev-v2-variable-pendiente">${texto}</p>`;
  if (m.error) return pendiente(`Gasto variable previsto frente a real: no se ha podido medir (${escapeHtml(m.error)}).`);
  if (m.empty) return pendiente("Gasto variable previsto frente a real: importa los extractos de vuestras cuentas para medirlo.");
  if (!m.gate.ok) {
    return pendiente(`Gasto variable previsto frente a real: hacen falta ${m.gate.minMonths} meses completos de extracto y hay ${m.gate.months}.`);
  }
  const previsto = m.plannedAverage === null
    ? "sin dato"
    : m.plannedCardAverage > 0
      ? `${money(m.plannedAverage)} (${money(m.plannedVariableAverage)} de gasto variable y ${money(m.plannedCardAverage)} en ${m.cardPlanRows === 1 ? "la fila de la tarjeta" : "las filas de las tarjetas"})`
      : `${money(m.plannedAverage)} (las tarjetas no tienen previsto propio en el plan)`;
  const diferencia = m.gap === null ? "" : m.gap > 0
    ? ` Lo real supera lo previsto en ${money(m.gap)} al mes.`
    : m.gap < 0 ? ` Lo real queda ${money(-m.gap)} al mes por debajo de lo previsto.` : " Coinciden.";
  const errores = [];
  if (m.backtest.planned.n) errores.push(`con lo previsto, la cifra de cada mes se desvió un ${previsionV2Pct(m.backtest.planned.mape)} de media (${m.backtest.planned.n} ${m.backtest.planned.n === 1 ? "mes" : "meses"})`);
  if (m.backtest.method.n) errores.push(`midiendo con los meses anteriores, un ${previsionV2Pct(m.backtest.method.mape)} (${m.backtest.method.n})`);
  const mes = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "short", year: "2-digit" });
  // Lo que más pesa (14/11: la primera medición del hogar salió muy alta): para ver si dentro hay traspasos, préstamos o impuestos.
  const pesa = (m.topConcepts || []).map((row) => `<tr><th scope="row">${escapeHtml(row.label)}</th><td>${money(row.perMonth)}</td><td>${row.months}</td><td>${row.card ? "tarjeta" : row.unclassified ? "sin partida" : "variable"}</td><td>${row.card ? "" : `<button type="button" class="hoy-v2-link" data-prevision-v2-apartar="${escapeHtml(row.conceptKey)}" aria-label="Apartar ${escapeHtml(row.label)}: no es gasto del día a día">Apartar</button>`}</td></tr>`).join("");
  const apartadosHtml = (m.setAside || []).length
    ? `<p class="e19-kpi-note"><strong>Apartados por vosotros</strong> (no cuentan): ${m.setAside.map((row) => `${escapeHtml(row.label)} · ${money(row.total)} en ${row.months} ${row.months === 1 ? "mes" : "meses"} <button type="button" class="hoy-v2-link" data-prevision-v2-devolver="${escapeHtml(row.conceptKey)}" aria-label="Devolver ${escapeHtml(row.label)} a la medición">Devolver</button>`).join("; ")}.</p>`
    : "";
  const pesaHtml = pesa
    ? `<p class="e19-kpi-note"><strong>Lo que más pesa</strong> (media al mes de los últimos ${m.gate.months > 12 ? 12 : m.gate.months} meses). Si algo no es gasto del día a día (un traspaso a una cuenta que no está en la app, un préstamo, un impuesto, un seguro o un servicio pagado una vez al año), pulsad «Apartar»: deja de contar y se puede devolver.</p>
        <div class="table-wrap"><table class="e19-table"><caption class="sr-only">Lo que más pesa en el gasto variable</caption>
          <thead><tr><th scope="col">Concepto</th><th scope="col">Al mes</th><th scope="col">Meses</th><th scope="col">Partida</th><th scope="col"><span class="sr-only">Acción</span></th></tr></thead>
          <tbody>${pesa}</tbody></table></div>${apartadosHtml}`
    : apartadosHtml;
  const filas = m.rows.map((row) => `<tr><th scope="row">${escapeHtml(mes(row.month))}</th><td>${money(row.variable)}</td><td>${money(row.cardPurchases)}</td><td>${money(row.recurringUnclassified)}</td><td>${money(row.extraordinary)}</td></tr>`).join("");
  const aparte = [];
  if (m.extraordinary.length) aparte.push(`${m.extraordinary.length} ${m.extraordinary.length === 1 ? "gasto extraordinario" : "gastos extraordinarios"} (más de ${money(m.extraordinaryThreshold)} y sin repetirse)`);
  if (m.recurring.length) aparte.push(`${m.recurring.length} ${m.recurring.length === 1 ? "cargo que se repite" : "cargos que se repiten"} sin partida (parecen fijos: ${escapeHtml(m.recurring.slice(0, 3).map((row) => row.label).join(", "))}${m.recurring.length > 3 ? "…" : ""})`);
  const base = m.rows.slice(-12);
  const cuotas = base.length ? base.reduce((sum, row) => sum + row.debt, 0) / base.length : 0;
  if (cuotas > 0) aparte.push(`${money(cuotas)} al mes de cuotas de deuda (con partida de Financiaciones o reconocidas como crédito por su concepto)`);
  if (m.pairedTransfers) aparte.push(`${m.pairedTransfers} ${m.pairedTransfers === 1 ? "traspaso" : "traspasos"} entre vuestras cuentas`);
  return `<section class="e19-card prev-v2-variable" aria-labelledby="prevV2VariableTitulo">
      <p class="e19-eyebrow" id="prevV2VariableTitulo">Gasto variable · previsto frente a real</p>
      <p>Lo gastado de verdad en variable: <strong>${money(m.base)} al mes</strong> (media de ${m.gate.months > 12 ? 12 : m.gate.months} meses completos). Previsto: ${escapeHtml(previsto)}.${escapeHtml(diferencia)}</p>
      ${previsionV2RarosHtml(m)}
      ${errores.length ? `<p class="e19-kpi-note">${escapeHtml(errores.join("; ").replace(/^./, (c) => c.toUpperCase()))}.</p>` : ""}
      <p class="e19-kpi-note">Antes de fiaros de la cifra real, mirad «Qué hay dentro»: si incluye traspasos, préstamos o pagos anuales, sale más alta de lo que de verdad se gasta.</p>
      <details class="prev-v2-variable-detalle"${previsionV2VariableAbierto ? " open" : ""}><summary>Qué hay dentro</summary>
        ${pesaHtml}
        <p class="e19-kpi-note">Salidas de las cuentas sin fijos, cuotas, traspasos ni liquidaciones de tarjeta. Las tarjetas se pagan enteras cada mes (lo confirmasteis el 14/11), así que de su liquidación («Financie-octubre», «Master básica»…) vuelve al variable lo que no son suscripciones; por eso lo previsto suma también lo que el plan reserva en las filas de las tarjetas (si esas filas ya incluyen las suscripciones, lo previsto sale un poco alto). Aparte: ${escapeHtml(aparte.join("; ") || "nada")}.</p>
        <div class="table-wrap"><table class="e19-table"><caption class="sr-only">Gasto variable medido por mes</caption>
          <thead><tr><th scope="col">Mes</th><th scope="col">Variable</th><th scope="col">De la tarjeta</th><th scope="col">Repetidos sin partida</th><th scope="col">Extraordinario</th></tr></thead>
          <tbody>${filas}</tbody></table></div>
      </details>
      ${previsionV2VariableAplicarHtml(m, today)}
    </section>`;
}

// ---- N55 (3/12/2026, docs/PREVISION_FIABLE_2026-12-03.md): «¿Me fío de la previsión?» · plan frente a extractos, partida a partida ----
// Solo MIDE (canonical-forecast-contrast.js): no cambia ninguna cifra. Responde a «siempre salen los mismos importes aunque suba extractos»:
// enseña, por partida, cuánto se ha apartado el plan de lo real en los últimos meses completos, qué día cuenta cada cobro y cargo del mes
// que viene (y por qué regla) frente al día en que llegó, y cuánto de lo importado no tiene partida (eso no mueve la previsión).
let previsionV2ContrasteCache = { key: "", value: null };
let previsionV2ContrasteAbierto = false;
const PREVISION_V2_CONTRASTE_TOP = 8;

function previsionV2ContrasteMes(key, index) {
  const label = new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
  return { key, label, index };
}

function previsionV2ContrasteFilas(month) {
  const filas = new Map();
  planningSectionsForMonth(null, month).forEach((section) => {
    if (section.kind !== "income" && section.kind !== "expense") return;
    section.rows.forEach((row) => {
      // El gasto variable estimado y las asignaciones personales no tienen un movimiento propio: los mide su tarjeta (PRV-01, arriba).
      if (isVariableOperationalRow(row) || row.personalAllowance) return;
      filas.set(seriesKeyForRow(row), { row, kind: section.kind, section: section.name, value: round2(plannedValueForRow(row, month)) });
    });
  });
  return filas;
}

/** La fila de una partida en un mes, o null: una creada por el hogar es una fila por mes. */
function previsionV2FilaDelMes(row, month) {
  if (isPlanningRowDeleted(row, month, row.sectionName)) return null;
  return row.custom ? customPlanningRows.find((otra) => otra.kind === row.kind && otra.id === row.id && otra.monthKey === month.key) || null : row;
}

function previsionV2Contraste(today) {
  const engine = globalThis.FinanceCanonicalForecastContrast;
  const meses = globalThis.FinanceCanonicalVariableRecalibration;
  const transactions = baseData?.transactions || [];
  if (!engine || !meses) return { error: "falta el cálculo del contraste; recarga la app" };
  if (!transactions.length) return { empty: true };
  const key = `${transactions.length}|${transactions[0]?.date || ""}|${transactions.at(-1)?.date || ""}|${Object.keys(movementMappings || {}).length}|${today}|${typeof applicationRenderRevision !== "undefined" ? applicationRenderRevision : ""}`;
  if (previsionV2ContrasteCache.key === key) return previsionV2ContrasteCache.value;
  let value = null;
  try {
    const planMonths = baseData?.monthlyPlanning?.months || [];
    const planIndex = new Map(planMonths.map((month, index) => [month.key, index]));
    // Solo meses completos de extracto que estén en el plan: antes del plan no hay previsto con el que comparar.
    const months = meses.completeMonthsFrom(transactions.map((row) => ({ date: row.date })), today).filter((month) => planIndex.has(month)).slice(-3);
    // El mes de referencia es el EN CURSO (el hogar pregunta por «el 25 de diciembre» a primeros de diciembre).
    const refKey = today.slice(0, 7);
    const start = modelStartDate();
    const forecastIndex = Math.max(0, (Number(refKey.slice(0, 4)) - start.getFullYear()) * 12 + Number(refKey.slice(5, 7)) - 1 - start.getMonth());
    const refMonth = planningMonthForDate(dateFromMonthKey(refKey), forecastIndex);
    // Lo previsto de cada mes pasado, con las partidas de ESE mes (una partida de un solo mes no cuenta en los demás).
    const pasados = months.map((month) => ({ key: month, filas: previsionV2ContrasteFilas(sourcePlanningMonthForMonth(previsionV2ContrasteMes(month, planIndex.get(month)))) }));
    const actuales = previsionV2ContrasteFilas(refMonth);
    const claves = new Set([...actuales.keys(), ...pasados.flatMap((mes) => [...mes.filas.keys()])]);
    const monthSet = new Set(months);
    const observed = [];
    transactions.forEach((tx) => {
      const monthKeyValue = String(tx.month || tx.date || "").slice(0, 7);
      const amount = Number(tx.amount || 0);
      if (!monthSet.has(monthKeyValue) || !amount) return;
      const day = Number(String(tx.date || "").slice(8, 10)) || undefined;
      const mapping = mappingForMovement(tx);
      if (mapping?.split) {
        mapping.split.forEach((part) => { if (part.row) observed.push({ key: seriesKeyForRow(part.row), monthKey: monthKeyValue, amount: Math.abs(Number(part.amount || 0)), day }); });
      } else if (mapping?.row) observed.push({ key: seriesKeyForRow(mapping.row), monthKey: monthKeyValue, amount: Math.abs(amount), day });
    });
    // PV-9: con cargos y sin fila en estos meses, también se mira.
    observed.forEach(({ key: clave }) => {
      if (claves.has(clave)) return;
      const fila = planningRowBySeriesKey(clave.slice(0, clave.indexOf("|")), clave);
      if (fila && !isVariableOperationalRow(fila) && !fila.personalAllowance) claves.add(clave);
    });
    // N56 con la mediana (D-N76, 6/12/2026): lo previsto en los próximos 12 meses, que es lo que «Ajustar 12 meses» cambia.
    const proximos = forecastMonths().filter((month) => month.key >= refKey).slice(0, PREVISION_V2_AJUSTE_MESES);
    const futuro = (fila) => (fila ? proximos.map((month) => {
      const suya = previsionV2FilaDelMes(fila, month);
      return { key: month.key, value: suya ? round2(plannedValueForRow(suya, month)) : 0, retirada: isPlanningRowDeleted(fila, month, fila.sectionName) };
    }) : []);
    // PV-9: la deuda la vigila Deuda › Contratos, y lo de los bloques variables ya lo cubre «Gasto variable estimado» (añadirlo lo contaría dos veces).
    const aparte = (fila) => ["variable", "financiacion"].includes(previsionV2Bloque(fila.sectionName)) || seriesKeyForRow(fila) === reunifiedDebtSettings()?.rowKey;
    const rows = [...claves].map((clave) => {
      const actual = actuales.get(clave);
      const fila = planningRowBySeriesKey(clave.slice(0, clave.indexOf("|")), clave);
      const base = actual || pasados.map((mes) => mes.filas.get(clave)).find(Boolean) || { row: fila, kind: fila.kind };
      const meses12 = futuro(fila);
      const planned = Object.fromEntries(pasados.map((mes) => [mes.key, mes.filas.get(clave)?.value || 0]));
      const amount = actual?.value || 0;
      const timing = amount ? (base.kind === "income" ? incomeTimingForRow(actual.row, refMonth, amount) : expenseTimingForRow(actual.row, refMonth, amount)) : null;
      return { key: clave, label: displayLabelForRow(base.row), kind: base.kind, planned, future: meses12.map((mes) => mes.value), futuro: fila && !aparte(fila) ? meses12 : [], cubierta: base.kind === "expense" && previsionV2Bloque(fila?.sectionName) === "variable", terminado: scenarioSettings.planTerminados?.[clave], next: { amount, day: timing?.day ?? null, source: timing?.source || "", confidence: timing?.learned ? "learned" : timing?.confidence || "" } };
    });
    // Lo sin partida: la misma cifra que la bandeja de Movimientos (gasto de los últimos 90 días), para no dar dos porcentajes distintos.
    const meta = typeof clasV2Meta === "function" ? clasV2Meta() : null;
    // N56: se puede ajustar lo que no es una cuota de deuda (esas mandan sus contratos, en Deuda).
    const ajustables = new Set([...claves].filter((clave) => { const fila = actuales.get(clave); return fila && !normalizedText(fila.section || "").includes("financ"); }));
    value = { ...engine.contrast({ months, nextMonthKey: refKey, rows, observed }), refKey, refLabel: refMonth.label || refKey, meta, ajustables };
  } catch (error) {
    value = { error: String(error?.message || error || "error desconocido").slice(0, 160) };
  }
  previsionV2ContrasteCache = { key, value };
  return value;
}

// N57 (D-N70 b, 3/12/2026): el día de cada cobro, aprendido de los extractos. Lo pide el motor de fechas (canonical-timing.js) por la
// dependencia `learnedIncomeDay` que le pasa app.js; vale en toda la app (Hoy, Previsión, Escenarios). Se calcula una vez por pintado.
let previsionV2DiasCobroCache = { key: "", map: new Map() };
let previsionV2DiasCobroCalculando = false;
/** N57: el día aprendido de cada serie de cobro (serie → { day, earliest, months }), en caché mientras no cambien los datos. */
function previsionV2DiasCobroMapa() {
  const engine = globalThis.FinanceCanonicalForecastContrast;
  const meses = globalThis.FinanceCanonicalVariableRecalibration;
  const transactions = typeof baseData !== "undefined" ? baseData?.transactions || [] : [];
  if (!engine?.learnedDay || !meses || !transactions.length || previsionV2DiasCobroCalculando) return null;
  const today = isoLocalDate(new Date());
  const key = `${transactions.length}|${transactions[0]?.date || ""}|${transactions.at(-1)?.date || ""}|${Object.keys(movementMappings || {}).length}|${today}|${typeof applicationRenderRevision !== "undefined" ? applicationRenderRevision : ""}`;
  if (previsionV2DiasCobroCache.key !== key) {
    previsionV2DiasCobroCalculando = true;
    const map = new Map();
    try {
      const months = meses.completeMonthsFrom(transactions.map((tx) => ({ date: tx.date })), today).slice(-3);
      const set = new Set(months);
      const porSerie = new Map();
      transactions.forEach((tx) => {
        const monthKeyValue = String(tx.month || tx.date || "").slice(0, 7);
        if (!set.has(monthKeyValue) || !(Number(tx.amount) > 0)) return;
        const mapping = mappingForMovement(tx);
        if (!mapping?.row || mapping.split) return;
        const serie = seriesKeyForRow(mapping.row);
        if (!porSerie.has(serie)) porSerie.set(serie, []);
        porSerie.get(serie).push({ monthKey: monthKeyValue, amount: Number(tx.amount), day: Number(String(tx.date || "").slice(8, 10)) || undefined });
      });
      porSerie.forEach((obs, serie) => { const aprendido = engine.learnedDay(obs, months); if (aprendido) map.set(serie, aprendido); });
    } catch { /* sin aprendizaje antes que una fecha equivocada: las reglas de siempre */ }
    previsionV2DiasCobroCalculando = false;
    previsionV2DiasCobroCache = { key, map };
  }
  return previsionV2DiasCobroCache.map;
}

function previsionV2DiaCobroAprendido(row) {
  return previsionV2DiasCobroMapa()?.get(seriesKeyForRow(row)) || null;
}

// N59 (D-N71, 4/12/2026) · «Qué ha movido este extracto». Lo llama datosImportarApply (importar-extracto-ui.js) antes y después de
// incorporar un extracto: la foto de la previsión (el punto más bajo de los próximos 90 días y el saldo a un año, de la misma línea
// diaria que pinta Previsión) y los días de cobro aprendidos. Solo lee. Las dos pantallas de «importado» (la de siempre y la nueva)
// enseñan la misma línea.
const PREVISION_V2_IMPORT_DIAS = 90;

function previsionV2ImportacionFoto() {
  try {
    const contract = globalThis.FinanceCanonicalForecastContract;
    const rows = typeof canonicalDailyEngineRuns !== "undefined" ? canonicalDailyEngineRuns.active?.rows || [] : [];
    const today = isoLocalDate(new Date());
    const low = contract && rows.length ? contract.lowPoint(rows, { from: today, to: previsionV2AddDays(today, PREVISION_V2_IMPORT_DIAS) }) : null;
    const hastaUnAnyo = rows.filter((row) => row?.date && row.date <= previsionV2AddDays(today, 365)).at(-1);
    const learned = {};
    (previsionV2DiasCobroMapa() || new Map()).forEach((value, serie) => { learned[serie] = value.day; });
    return { low: low ? low.value : null, lowDate: low?.date || "", end: hastaUnAnyo ? Number(hastaUnAnyo.total) : null, learned };
  } catch {
    return null;
  }
}

function previsionV2ImportacionEfecto(antes, incoming = [], balance = false) {
  const engine = globalThis.FinanceCanonicalForecastContrast;
  if (!engine?.importEffect) return null;
  try {
    const despues = previsionV2ImportacionFoto();
    const foto = (f) => (f && f.low !== null && f.end !== null ? f : null);
    const effect = engine.importEffect({
      before: foto(antes),
      after: foto(despues),
      currentMonth: isoLocalDate(new Date()).slice(0, 7),
      balance,
      learnedBefore: antes?.learned || {},
      learnedAfter: despues?.learned || {},
      movements: (incoming || []).map((tx) => {
        const monthKeyValue = String(tx.month || tx.date || "").slice(0, 7);
        return { monthKey: monthKeyValue, amount: Number(tx.amount), mapped: Boolean(mappingForMovement(tx)?.row), closed: typeof isSignedClosedMonthKey === "function" && isSignedClosedMonthKey(monthKeyValue) };
      }),
    });
    effect.fechas = effect.fechas.map((item) => {
      const row = planningRowBySeriesKey("income", item.key);
      return { ...item, label: row ? displayLabelForRow(row) : item.key };
    });
    return effect;
  } catch {
    return null;
  }
}

/** La línea de N59 y su lista de porqués. Sin titular (XGO-01): un párrafo, una lista y dos enlaces. */
function previsionV2ImportacionHtml(e) {
  if (!e || !e.total) return "";
  const n = (count, uno, varios) => `${count} ${count === 1 ? uno : varios}`;
  const signo = (value) => `${value < 0 ? "baja" : "sube"} ${money(Math.abs(value))}`;
  const today = isoLocalDate(new Date());
  const cabeza = !e.measured
    ? "<strong>Qué ha movido en la previsión:</strong> no se ha podido medir la cifra (abrid Plan › Previsión una vez); esto es lo que cuenta de lo importado:"
    : e.moved
      ? `<strong>La previsión ha cambiado:</strong> el punto más bajo de los próximos ${PREVISION_V2_IMPORT_DIAS} días ${e.lowDelta ? signo(e.lowDelta) : "queda igual"}${e.after?.lowDate ? ` (${money(e.after.low)} el ${escapeHtml(previsionV2Fecha(e.after.lowDate, today))})` : ""} y el saldo a un año ${e.endDelta ? signo(e.endDelta) : "queda igual"}. Por qué:`
      : "<strong>La previsión no ha cambiado, y es lo esperado:</strong>";
  const items = [];
  if (e.saldo) items.push("El saldo de partida pasa a ser el del extracto: es lo que más mueve lo que viene.");
  e.fechas.forEach((item) => items.push(item.from ? `«${escapeHtml(item.label)}» se cobra ahora el día ${item.to} (antes, el ${item.from}): aprendido de los extractos.` : `«${escapeHtml(item.label)}» pasa a cobrarse el día ${item.to}: aprendido de los extractos.`));
  if (e.counts.enCurso.count) items.push(`${n(e.counts.enCurso.count, "movimiento con partida", "movimientos con partida")} de este mes (${money(e.counts.enCurso.euros)}): cuentan como lo real del mes.`);
  if (e.counts.pasado.count) items.push(`${n(e.counts.pasado.count, "movimiento", "movimientos")} de meses ya pasados (${money(e.counts.pasado.euros)}): completan lo real de esos meses; no cambian lo que viene.`);
  if (e.counts.firmado.count) items.push(`${n(e.counts.firmado.count, "movimiento", "movimientos")} de meses ya firmados: no cambian nada.`);
  if (e.counts.sinPartida.count) items.push(`<strong>${n(e.counts.sinPartida.count, "movimiento sin partida", "movimientos sin partida")} (${money(e.counts.sinPartida.euros)}):</strong> no cuentan para la previsión hasta que tengan partida. <button type="button" class="hoy-v2-link" data-imp-prevision-nav="movements">Ponerles partida</button>`);
  items.push("Los importes de los meses que vienen salen del plan, no del extracto. Para acercarlos a lo real, «Ajustar 12 meses» partida a partida.");
  return `<div class="prev-v2-importacion" role="status"><p class="e19-kpi-note">${cabeza}</p><ul class="prev-v2-importacion-lista">${items.map((item) => `<li>${item}</li>`).join("")}</ul>
    <p class="e19-kpi-note"><button type="button" class="hoy-v2-link" data-imp-prevision-nav="prevision">${previsionV2Active() ? "Ver «¿Me fío de la previsión?»" : "Ver la previsión"}</button></p></div>`;
}

if (typeof document !== "undefined") {
  document.addEventListener("click", (event) => {
    const boton = event.target.closest?.("[data-imp-prevision-nav]");
    if (!boton) return;
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    if (boton.dataset.impPrevisionNav === "movements") {
      history.pushState(null, "", "#movements");
      setActiveView("movements", { focus: true });
      return;
    }
    history.pushState(null, "", "#plan");
    setActiveView("plan");
    if (typeof setPlanTab === "function") setPlanTab("prevision");
    previsionV2Render();
    const titulo = qs(boton.dataset.impPrevisionNav === "acierto" ? "aciertoMesTitulo" : "prevV2ContrasteTitulo");
    titulo?.setAttribute("tabindex", "-1");
    titulo?.scrollIntoView?.({ block: "start" });
    titulo?.focus?.({ preventScroll: true });
  });
}


const PREVISION_V2_CONTRASTE_ORIGEN = { learned: "aprendido de los extractos", rule: "regla de la casa", declared: "día indicado por vosotros", observed: "ya llegó", estimated: "estimado" };

const previsionV2ContrasteDeja = (row) => `${row.kind === "income" ? "Entran" : "Salen"} ${money(row.observedTypical)} al mes y el plan ${row.deja.ya && row.amount.verdict === "fuera-del-plan" ? "no lo cuenta" : `deja de contarlo desde ${previsionV2MesLargo(row.deja.desde)}`}`;

function previsionV2ContrasteLectura(row) {
  const partes = [];
  const a = row.amount;
  if (a.verdict === "no-aparece") partes.push(`El plan cuenta ${money(row.plannedTypical ?? row.plannedAvg)} al mes y no aparece en los extractos (¿le falta la partida?)`);
  else if (row.deja?.terminado) partes.push(`Dijisteis que ha terminado: el plan no lo cuenta desde ${previsionV2MesLargo(row.deja.desde)}`);
  else if (row.deja) partes.push(previsionV2ContrasteDeja(row));
  else if (row.resuelto && row.cubierta) partes.push("Va dentro de «Gasto variable estimado»: no hace falta añadirlo");
  else if (row.resuelto) partes.push(`El plan no lo contaba en esos meses y ya lo cuenta de aquí en adelante`);
  else if (a.verdict === "fuera-del-plan") partes.push(`${row.kind === "income" ? "Llegan" : "Salen"} ${money(row.observedTypical ?? row.observedAvg)} al mes y el plan no lo cuenta`);
  else if (a.verdict === "desviado") partes.push(`${row.kind === "income" ? "Entra" : "Sale"} ${money(Math.abs(a.gap))} al mes ${a.gap > 0 ? "más" : "menos"} de lo previsto (${a.direction})`);
  // D-N76: lo previsto de aquí en adelante, frente al mes típico de los extractos (lo que cambia «Ajustar 12 meses»).
  if (row.ajuste && a.verdict !== "desviado") partes.push(`De aquí en adelante el plan cuenta ${money(row.ajuste.futuroTipico)} al mes y lo habitual en los extractos es ${money(row.ajuste.real)}`);
  const d = row.day;
  const rango = row.days ? (row.days.earliest === row.days.latest ? `el día ${row.days.earliest}` : `entre el ${row.days.earliest} y el ${row.days.latest}`) : "";
  if (d?.verdict === "optimista") partes.push(row.kind === "income"
    ? `Cuenta el cobro el día ${row.next.day} y ha llegado ${rango}: ${d.days} ${d.days === 1 ? "día" : "días"} antes de lo real (optimista)`
    : `Cuenta el cargo el día ${row.next.day} y se ha cobrado ${rango}: ${d.days} ${d.days === 1 ? "día" : "días"} tarde (optimista)`);
  else if (d?.verdict === "prudente" && d.days >= 3) partes.push(`Cuenta el día ${row.next.day} y ${row.kind === "income" ? "llega" : "se cobra"} ${rango}: ${d.days} días más ${row.kind === "income" ? "tarde" : "pronto"} (prudente)`);
  if (!partes.length) return row.observedMonths < 2 && row.plannedAvg > 0 ? "Poca historia para opinar" : "Cuadra";
  return partes.join(". ");
}

// N56 (D-N70 d, «12 meses»): «Ajustar» suma a lo previsto de una partida, en los 12 meses desde el en curso, la diferencia entre el mes
// típico de esos 12 meses y el mes típico de los extractos (la diferencia, no el importe: una paga extra o un pago anual se conservan).
// Solo meses con previsto. Primero «qué ocurrirá» y después aplicar; se deshace. Escribe donde escribe Partidas (`seriesOverrides`).
// D-N76 (6/12/2026): mediana, no media, y frente a lo previsto de aquí en adelante, no frente al plan de los meses pasados. Con la
// media, la extra de impuestos del local (dos meses al año, en su misma partida) se sumaba a cada mes; y como lo pasado no cambiaba
// al aplicar, el botón seguía proponiendo la misma suma. Ahora, aplicado una vez, deja de salir (canonical-forecast-contrast.js).
const PREVISION_V2_AJUSTE_MESES = 12;
let previsionV2AjustePendiente = null; // { key, kind, label, delta }
let previsionV2AjusteHecho = null; // { label, cambios: [{ key, previo }] }

// N162 (15/12/2026; solo con ?v3=1, D-N87): el alcance del ajuste se elige («solo este mes», 3, 6, 12 o hasta fin de año) y lo ajustado queda en un libro
// («Ajustes hechos») que sobrevive a recargar y viaja en la copia. Sin la bandera, 12 meses y «Deshacer (hasta recargar)», como siempre.
const PREVISION_V2_LIBRO = "prevision-ajustes";
const PREVISION_V2_LIBRO_MAX = 30;
const PREVISION_V2_ALCANCES = [["1", "Solo este mes"], ["3", "3 meses"], ["6", "6 meses"], ["12", "12 meses"], ["fin", "Hasta fin de año"]];
let previsionV2LibroAbierto = false;

function previsionV2AlcanceMeses(valor, refKey) {
  if (valor === "fin") return Math.max(1, 12 - Number(String(refKey).slice(5, 7)) + 1);
  const n = Number(valor);
  return [1, 3, 6, 12].includes(n) ? n : PREVISION_V2_AJUSTE_MESES;
}

function previsionV2LibroLeer() {
  try {
    const lista = JSON.parse(storageGet(storageKey(PREVISION_V2_LIBRO), "[]"));
    return Array.isArray(lista) ? lista.filter((e) => e && typeof e.id === "string" && Array.isArray(e.cambios)) : [];
  } catch {
    return [];
  }
}

// Al pasar del máximo se van primero los ya deshechos y los de meses pasados. Un ajuste vigente no pierde su «Deshacer», aunque la lista crezca.
function previsionV2LibroGuardar(lista) {
  const mes = isoLocalDate(new Date()).slice(0, 7);
  let sobran = lista.length - PREVISION_V2_LIBRO_MAX;
  const quedan = lista.filter((e, i) => !(sobran > 0 && i < lista.length - 1 && (e.deshecho || String(e.hasta) < mes) && sobran--));
  storageSet(storageKey(PREVISION_V2_LIBRO), JSON.stringify(quedan));
}

// Devuelve cuántos meses se devolvieron a su valor anterior y cuántos se dejaron como están porque el hogar los cambió después del ajuste
// (deshacer nunca pisa un cambio posterior). Si lo cambió otra entrada de esta lista, esa pasa a guardar el valor de antes de las dos: así, al deshacer
// también la segunda, en cualquier orden, el mes vuelve al original.
function previsionV2LibroDeshacer(id) {
  const lista = previsionV2LibroLeer();
  const entrada = lista.find((e) => e.id === id && !e.deshecho);
  if (!entrada) return null;
  if (entrada.ocurrencia && isSignedClosedMonthKey(entrada.desde)) return { restaurados: 0, omitidos: 1, cerrado: true }; // sin gastarla: si se reabre el mes, se puede deshacer
  const filas = entrada.filas || [];
  const devueltos = new Set();
  let restaurados = 0;
  let omitidos = 0;
  entrada.cambios.forEach(({ key, previo, despues }) => {
    if (entrada.plan && isClosedMonthKey(key.slice(-7))) { omitidos += 1; return; }
    const encima = lista.slice(lista.indexOf(entrada) + 1).filter((e) => !e.deshecho).flatMap((e) => e.cambios).find((c) => c.key === key && JSON.stringify(c.previo) === JSON.stringify(despues));
    if (encima || JSON.stringify(seriesOverrides[key]) !== JSON.stringify(despues)) {
      if (encima) encima.previo = previo;
      omitidos += 1;
      return;
    }
    if (previo === undefined || previo === null) delete seriesOverrides[key]; else seriesOverrides[key] = previo;
    restaurados += 1;
    devueltos.add(key);
  });
  if (filas.length) {
    customPlanningRows = customPlanningRows.filter((row) => Number(row.plannedValue) || isClosedMonthKey(row.monthKey) || actualsForKind(row.kind)[`${row.id}|${row.monthKey}`] !== undefined || !devueltos.has(`${row.kind}|${row.id}|${row.monthKey}`) || !filas.some((f) => f.id === row.id && f.kind === row.kind && f.monthKey === row.monthKey));
    saveCustomPlanningRows();
  }
  entrada.deshecho = isoLocalDate(new Date());
  previsionV2LibroGuardar(lista);
  saveSeriesOverrides();
  refreshAllSectionsAfterDataChange();
  return { restaurados, omitidos };
}

function previsionV2LibroHtml() {
  const lista = previsionV2LibroLeer().filter((e) => previsionV2V3() || e.plan || e.ocurrencia); // los de la Agenda se deshacen aquí aunque no haya ?v3=1
  if (!lista.length) return ""; // sin ajustes no ocupa sitio
  const dia = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  const mes = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "short", year: "numeric" });
  const filas = lista.slice().reverse().map((e) => `<li class="prev-v2-libro-fila">
      <span><strong>«${escapeHtml(e.label)}»</strong> ${e.delta > 0 ? "+" : "−"}${money(Math.abs(Number(e.delta) || 0))} ${e.ocurrencia ? `solo en ${escapeHtml(mes(e.desde))}` : `al mes · de ${escapeHtml(mes(e.desde))} a ${escapeHtml(mes(e.hasta))}`} · hecho el ${escapeHtml(dia(e.fecha))}${e.deshecho ? ` · <em>deshecho el ${escapeHtml(dia(e.deshecho))}</em>` : ""}</span>
      ${e.deshecho ? "" : `<button type="button" class="hoy-v2-link" data-prevision-v2-libro-deshacer="${escapeHtml(e.id)}" aria-label="Deshacer el ajuste de «${escapeHtml(e.label)}» del ${escapeHtml(dia(e.fecha))}">Deshacer</button>`}
    </li>`).join("");
  return `<details class="prev-v2-libro" id="prevV2Libro"${previsionV2LibroAbierto ? " open" : ""}>
      <summary>Ajustes hechos (${lista.length})</summary>
      <ul class="prev-v2-libro-lista">${filas}</ul>
      <p class="e19-kpi-note">«Deshacer» devuelve cada mes a lo que era antes, salvo los que cambiasteis después y los ya cerrados que se añadieron al plan (esos se dejan como están). Seguís pudiendo cambiar cada partida en Plan › Partidas.</p>
    </details>`;
}

function previsionV2AjusteCambios({ key, kind, delta, alcance }, refKey) {
  const row = planningRowBySeriesKey(kind, key);
  if (!row) return [];
  const meses = previsionV2V3() && alcance ? previsionV2AlcanceMeses(alcance, refKey) : PREVISION_V2_AJUSTE_MESES;
  return forecastMonths().filter((month) => month.key >= refKey).slice(0, meses).map((month) => {
    const suya = previsionV2FilaDelMes(row, month);
    const antes = suya ? round2(plannedValueForRow(suya, month)) : 0;
    if (!(antes > 0)) return null;
    const overrideKey = overrideKeyForRow(row, month);
    return { key: overrideKey, month: month.key, antes, despues: round2(Math.max(0, antes + delta)), previo: seriesOverrides[overrideKey] };
  }).filter(Boolean);
}

function previsionV2AjusteHtml(c) {
  if (previsionV2AjusteHecho) {
    return `<p class="e19-kpi-note prev-v2-ajuste" role="status">Ajustado «${escapeHtml(previsionV2AjusteHecho.label)}» en ${previsionV2AjusteHecho.cambios.length} meses. La previsión ya lo usa; también se cambia en Plan › Partidas. <button type="button" class="hoy-v2-link" data-prevision-v2-ajuste-deshacer>Deshacer</button> ${previsionV2AjusteHecho.id ? "(queda en «Ajustes hechos» y se puede deshacer también tras recargar)." : "(hasta recargar)."}</p>`;
  }
  const p = previsionV2AjustePendiente;
  if (!p) return "";
  const cambios = previsionV2AjusteCambios(p, c.refKey);
  if (!cambios.length) return `<p class="e19-kpi-note prev-v2-ajuste" role="status">«${escapeHtml(p.label)}» no tiene previsto en los próximos ${PREVISION_V2_AJUSTE_MESES} meses: no hay nada que ajustar. <button type="button" class="hoy-v2-link" data-prevision-v2-ajuste-cancelar>Cerrar</button></p>`;
  const vistaPrevia = previsionV2VistaPrevia(cambios, isoLocalDate(new Date()));
  const primero = cambios[0];
  const distintos = cambios.filter((cambio) => cambio.antes !== primero.antes).length;
  const mes = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "short", year: "numeric" });
  const selector = previsionV2V3()
    ? `<p class="prev-v2-ajuste-alcance"><label for="prevV2AjusteAlcance">Alcance del ajuste </label><select id="prevV2AjusteAlcance" data-prevision-v2-ajuste-alcance>${PREVISION_V2_ALCANCES.map(([valor, texto]) => `<option value="${valor}"${String(p.alcance || "12") === valor ? " selected" : ""}>${texto}</option>`).join("")}</select></p>`
    : "";
  return `<div class="prev-v2-ajuste" role="status">
      ${selector}
      <p><strong>Qué ocurrirá:</strong> «${escapeHtml(p.label)}» pasa de ${money(primero.antes)} a ${money(primero.despues)} al mes (${p.delta > 0 ? "+" : "−"}${money(Math.abs(p.delta))}), de ${escapeHtml(mes(cambios[0].month))} a ${escapeHtml(mes(cambios.at(-1).month))}: ${cambios.length === 1 ? "1 mes" : `${cambios.length} meses`}.${distintos ? ` En ${distintos} ${distintos === 1 ? "mes" : "meses"} con otro importe (una extra, un pago anual) se suma la misma diferencia y lo demás se conserva.` : ""}</p>
      ${vistaPrevia.html}
      <p>${vistaPrevia.estado ? previsionV2VistaBoton(vistaPrevia.estado, "data-prevision-v2-ajuste-aplicar") : `<button type="button" class="e19-btn e19-btn-primary" data-prevision-v2-ajuste-aplicar>Aplicar</button>`} <button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-ajuste-cancelar>Cancelar</button></p>
    </div>`;
}

function previsionV2AjusteClick(event) {
  const pedir = event.target.closest("[data-prevision-v2-ajustar]");
  const aplicar = event.target.closest("[data-prevision-v2-ajuste-aplicar]");
  const cancelar = event.target.closest("[data-prevision-v2-ajuste-cancelar]");
  const deshacer = event.target.closest("[data-prevision-v2-ajuste-deshacer]");
  const libro = event.target.closest("[data-prevision-v2-libro-deshacer]");
  if (libro && laboratorioWriteGuard("Deshacer un ajuste")) return true;
  if (libro) {
    const r = previsionV2LibroDeshacer(libro.dataset.previsionV2LibroDeshacer);
    previsionV2AjusteHecho = null;
    previsionV2ContrasteCache = { key: "", value: null };
    previsionV2Render();
    qs("prevV2Libro")?.setAttribute("open", "");
    previsionV2LibroAbierto = true;
    globalThis.announceStatus?.(r?.cerrado ? "No se ha deshecho: el mes está cerrado. Si lo reabrís, podréis deshacerlo." : r ? (r.omitidos ? `Ajuste deshecho en ${r.restaurados} meses; ${r.omitidos} se dejan como están porque se cambiaron después o ya están cerrados.` : "Ajuste deshecho: la partida vuelve a lo previsto antes.") : "Ese ajuste ya estaba deshecho.");
    return true;
  }
  if (!pedir && !aplicar && !cancelar && !deshacer) return false;
  previsionV2ContrasteAbierto = Boolean((pedir || aplicar || cancelar || deshacer).closest("details")) || previsionV2ContrasteAbierto;
  if (pedir) {
    previsionV2AjusteEnPeso = Boolean(pedir.closest("[data-prevision-peso-seccion]"));
    previsionV2AjusteHecho = null;
    previsionV2Peligro().reiniciar();
    previsionV2AjustePendiente = { key: pedir.dataset.previsionV2Ajustar, kind: pedir.dataset.kind, label: pedir.dataset.label, delta: Number(pedir.dataset.delta) };
  } else if (cancelar) {
    previsionV2AjustePendiente = null;
    previsionV2AjusteHecho = null;
    previsionV2Peligro().reiniciar();
  } else if (aplicar && previsionV2AjustePendiente) {
    const refKey = isoLocalDate(new Date()).slice(0, 7);
    const cambios = previsionV2AjusteCambios(previsionV2AjustePendiente, refKey);
    if (previsionV2VistaPideConfirmar(previsionV2VistaPrevia(cambios, isoLocalDate(new Date()), { sincrono: true }).estado)) {
      previsionV2ContrasteCache = { key: "", value: null };
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector("[data-prevision-v2-ajuste-aplicar]")?.focus?.();
      return true;
    }
    previsionV2Peligro().reiniciar();
    cambios.forEach((cambio) => { seriesOverrides[cambio.key] = { ...(cambio.previo || {}), planned: cambio.despues }; });
    previsionV2AjusteHecho = { label: previsionV2AjustePendiente.label, cambios: cambios.map(({ key, previo }) => ({ key, previo })) };
    if (previsionV2V3() && cambios.length) {
      const id = `aj-${Date.now().toString(36)}`;
      previsionV2AjusteHecho.id = id;
      previsionV2LibroGuardar([...previsionV2LibroLeer(), {
        id, fecha: isoLocalDate(new Date()), label: previsionV2AjustePendiente.label, delta: previsionV2AjustePendiente.delta,
        desde: cambios[0].month, hasta: cambios.at(-1).month,
        cambios: cambios.map((cambio) => ({ key: cambio.key, previo: cambio.previo, despues: { ...(cambio.previo || {}), planned: cambio.despues } })),
      }]);
    }
    previsionV2AjustePendiente = null;
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    saveSeriesOverrides();
    refreshAllSectionsAfterDataChange();
  } else if (deshacer && previsionV2AjusteHecho?.id) {
    const r = previsionV2LibroDeshacer(previsionV2AjusteHecho.id);
    previsionV2AjusteHecho = null;
    globalThis.announceStatus?.(r?.omitidos ? `Ajuste deshecho en ${r.restaurados} meses; ${r.omitidos} se dejan como están porque se cambiaron después.` : "Ajuste deshecho: la partida vuelve a lo previsto antes.");
  } else if (deshacer && previsionV2AjusteHecho) {
    previsionV2AjusteHecho.cambios.forEach(({ key, previo }) => { if (previo === undefined) delete seriesOverrides[key]; else seriesOverrides[key] = previo; });
    previsionV2AjusteHecho = null;
    saveSeriesOverrides();
    refreshAllSectionsAfterDataChange();
    globalThis.announceStatus?.("Ajuste deshecho: la partida vuelve a lo previsto antes.");
  }
  previsionV2ContrasteCache = { key: "", value: null };
  previsionV2Render();
  const foco = qs("planPrevisionV2")?.querySelector(".prev-v2-ajuste button") || qs("prevV2ContrasteTitulo");
  foco?.setAttribute?.("tabindex", foco.tagName === "BUTTON" ? "0" : "-1");
  foco?.focus?.();
  return true;
}

// N131 (11/12/2026; solo con ?v3=1, D-N87) · «Lo que más pesa en vuestro punto más bajo». Las 15 partidas de gasto que más suman en los próximos 12
// meses se simulan, de una en una y SOLO al pulsar «Calcular», con un 10 % menos cada una (la misma simulación en seco de N75: no escribe nada).
// Se enseñan las cinco que más suben el punto más bajo. Es un ORDEN DE PESO, no un consejo: el 10 % es una vara de medir arbitraria. «Ajustar»
// abre el flujo de siempre (con su propia vista previa de N75). Lo que manda el motor (variable medido, tarjetas, cuotas de deuda) no entra.
const PREVISION_V2_PESO_MAX = 15;
const PREVISION_V2_PESO_PCT = 0.1;
const PREVISION_V2_PESO_MINIMO = 50;
let previsionV2Peso = { estado: "reposo", key: "", hechas: 0, total: 0, filas: [], cancelar: false };
let previsionV2AjusteEnPeso = false; // el «Qué ocurrirá» de «Ajustar» sale en esta sección si se pidió desde ella

function previsionV2PesoClave(today) {
  return `${today}|${previsionV2VistaHuella()}`;
}

/** Las partidas candidatas: gasto de las filas del plan con importe en los próximos 12 meses, sin variable, asignaciones ni deuda; las 15 mayores. */
function previsionV2PesoCandidatas(today) {
  const refKey = today.slice(0, 7);
  const meses = forecastMonths().filter((month) => month.key >= refKey).slice(0, PREVISION_V2_AJUSTE_MESES);
  return availableSeriesRows("expense")
    .filter((row) => !isVariableOperationalRow(row) && !row.personalAllowance && !/financ/.test(normalizedText(row.sectionName || row.section || "")))
    .map((row) => {
      const importes = meses.map((month) => { const suya = previsionV2FilaDelMes(row, month); return suya ? round2(plannedValueForRow(suya, month)) : 0; }).filter((valor) => valor > 0);
      const total = importes.reduce((suma, valor) => suma + valor, 0);
      return { key: seriesKeyForRow(row), label: displayLabelForRow(row), media: importes.length ? total / importes.length : 0, total };
    })
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, PREVISION_V2_PESO_MAX);
}

function previsionV2PesoPaso(candidatas, indice, today, key) {
  if (previsionV2Peso.cancelar || previsionV2Peso.key !== key) return;
  if (indice >= candidatas.length) {
    previsionV2Peso.filas.sort((a, b) => b.sube - a.sube);
    previsionV2Peso.estado = "hecho";
    previsionV2Render();
    return;
  }
  const item = candidatas[indice];
  const delta = -round2(item.media * PREVISION_V2_PESO_PCT);
  const cambios = delta ? previsionV2AjusteCambios({ key: item.key, kind: "expense", delta }, today.slice(0, 7)) : [];
  const vista = cambios.length ? previsionV2VistaSimular(cambios, today) : null;
  if (vista) previsionV2Peso.filas.push({ key: item.key, label: item.label, delta, sube: round2(vista.despues.low - vista.antes.low), baja: vista.antes.low });
  previsionV2Peso.hechas = indice + 1;
  previsionV2Render();
  setTimeout(() => previsionV2PesoPaso(candidatas, indice + 1, today, key), 20);
}

function previsionV2PesoHtml({ today }) {
  if (!previsionV2V3() || typeof canonicalDailyEngineRuns === "undefined" || !canonicalDailyEngineRuns.active?.rows?.length) return "";
  const key = previsionV2PesoClave(today);
  if (previsionV2Peso.estado !== "calculando" && previsionV2Peso.key !== key) previsionV2Peso = { estado: "reposo", key: "", hechas: 0, total: 0, filas: [], cancelar: false };
  const e = previsionV2Peso;
  let cuerpo;
  if (e.estado === "calculando") {
    cuerpo = `<p class="e19-kpi-note" role="status" data-prevision-peso="calculando">Calculando ${e.hechas} de ${e.total}… <progress max="${e.total}" value="${e.hechas}" aria-label="Partidas calculadas"></progress> <button type="button" class="hoy-v2-link" data-prevision-peso-cancelar>Cancelar</button></p>`;
  } else if (e.estado === "hecho") {
    const pesan = e.filas.filter((fila) => fila.sube >= 1).slice(0, 5);
    if (!pesan.length || pesan[0].sube < PREVISION_V2_PESO_MINIMO) {
      cuerpo = `<p class="e19-kpi-note" data-prevision-peso="nada">Ninguna partida pesa más de ${money(PREVISION_V2_PESO_MINIMO)} en vuestro punto más bajo (con un 10 % menos cada una). <button type="button" class="hoy-v2-link" data-prevision-peso-calcular>Volver a calcular</button></p>`;
    } else {
      cuerpo = `<ol class="prev-v2-peso-lista" data-prevision-peso="hecho">${pesan.map((fila) => `<li><strong>${escapeHtml(fila.label)}</strong>: con un 10 % menos (${money(Math.abs(fila.delta))}/mes), el punto más bajo sube ${money(Math.round(fila.sube))}. <button type="button" class="hoy-v2-link" data-prevision-v2-ajustar="${escapeHtml(fila.key)}" data-kind="expense" data-delta="${fila.delta}" data-label="${escapeHtml(fila.label)}" aria-label="Ajustar ${escapeHtml(fila.label)} un 10 % menos">Ajustar</button></li>`).join("")}</ol>
        <p class="e19-kpi-note">Es un orden de peso, no un consejo: el 10 % es una vara de medir. Cada «Ajustar» enseña antes qué pasa con el suelo. Calculado con las ${e.total} partidas de gasto que más suman. <button type="button" class="hoy-v2-link" data-prevision-peso-calcular>Volver a calcular</button></p>`;
    }
  } else {
    cuerpo = `<p class="e19-kpi-note">¿Qué partida decide vuestro punto más bajo? Se prueba cada una con un 10 % menos y se ordenan por lo que lo suben. <button type="button" class="e19-btn e19-btn-secondary" data-prevision-peso-calcular>Calcular lo que más pesa</button></p>`;
  }
  const ajuste = previsionV2AjusteEnPeso ? previsionV2AjusteHtml({ refKey: today.slice(0, 7) }) : "";
  return `<section class="e19-card prev-v2-peso" aria-labelledby="prevV2PesoTitulo" data-prevision-peso-seccion>
      <p class="e19-eyebrow" id="prevV2PesoTitulo">Lo que más pesa en vuestro punto más bajo</p>
      ${cuerpo}
      ${ajuste}
    </section>`;
}

function previsionV2PesoClick(event) {
  const calcular = event.target.closest("[data-prevision-peso-calcular]");
  const cancelar = event.target.closest("[data-prevision-peso-cancelar]");
  if (!calcular && !cancelar) return false;
  const today = isoLocalDate(new Date());
  if (cancelar) {
    previsionV2Peso = { estado: "reposo", key: "", hechas: 0, total: 0, filas: [], cancelar: true };
    previsionV2Render();
    qs("prevV2PesoTitulo")?.closest("section")?.querySelector("[data-prevision-peso-calcular]")?.focus?.();
    return true;
  }
  const candidatas = previsionV2PesoCandidatas(today);
  const key = previsionV2PesoClave(today);
  previsionV2Peso = { estado: "calculando", key, hechas: 0, total: candidatas.length, filas: [], cancelar: false };
  globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
  previsionV2Render();
  qs("prevV2PesoTitulo")?.closest("section")?.querySelector("[data-prevision-peso-cancelar]")?.focus?.();
  setTimeout(() => previsionV2PesoPaso(candidatas, 0, today, key), 20);
  return true;
}

function previsionV2ContrasteFila(row) {
  const dia = row.next.day ? `${row.next.day}<br><small>${escapeHtml(PREVISION_V2_CONTRASTE_ORIGEN[row.next.confidence] || row.next.source || "")}</small>` : "—";
  const real = row.days ? (row.days.earliest === row.days.latest ? String(row.days.earliest) : `${row.days.earliest}-${row.days.latest}`) : "—";
  return `<tr data-contraste-estado="${row.revisar ? "revisar" : "cuadra"}"><th scope="row">${escapeHtml(row.label)}<br><small>${row.kind === "income" ? "cobro" : "cargo"}</small></th><td>${money(row.plannedTypical ?? row.plannedAvg)} → ${money(row.observedTypical ?? row.observedAvg)}</td><td>${dia}</td><td>${real}</td><td>${escapeHtml(previsionV2ContrasteLectura(row))}</td></tr>`;
}

const previsionV2FaltaBoton = (row, accion, texto) => `<button type="button" class="hoy-v2-link" data-prevision-v2-falta="${accion}" data-serie="${escapeHtml(row.key)}" data-label="${escapeHtml(row.label)}" aria-label="${escapeHtml(`${texto} ${row.label}`)}">${texto}</button>`;

// PV-9: views/plan-falta.js.
function previsionV2FaltaClick(event) {
  const boton = event.target.closest("[data-prevision-v2-falta]");
  if (!boton) return false;
  loadChunkSrc("views/plan-falta.js?v=20261224pv9").then(() => planFaltaClick(boton)).catch(() => {
    const aviso = qs("prevV2FaltaAviso");
    if (aviso) aviso.textContent = "No se ha podido abrir. Comprobad la conexión y volved a pulsar. No se ha cambiado nada.";
  });
  return true;
}

// Las acciones van fuera de la tabla, en una lista: en el móvil la tabla se desplaza en horizontal y un botón en su última columna
// quedaba fuera de alcance (e2e a 390 px, 3/12/2026).
function previsionV2ContrasteAccionesHtml(rows, ajustables = new Set()) {
  const items = rows.map((row) => {
    // Un cargo que la previsión cuenta más tarde de lo que se cobra: con un toque, el día más tardío visto pasa a ser su día de cargo (WP-08).
    const usar = row.kind === "expense" && row.day?.verdict === "optimista" && row.days
      ? `<button type="button" class="hoy-v2-link" data-prevision-v2-contraste-dia="${escapeHtml(row.key)}" data-dia="${row.days.latest}" data-dia-antes="${row.next?.day || ""}" data-label="${escapeHtml(row.label)}" aria-label="Usar el día ${row.days.latest} para ${escapeHtml(row.label)}">Usar el día ${row.days.latest}</button>`
      : "";
    // D-N76: la diferencia entre lo previsto de aquí en adelante y el mes típico real; después de aplicarla, deja de salir.
    const ajustar = row.ajuste && ajustables.has(row.key)
      ? `<button type="button" class="hoy-v2-link" data-prevision-v2-ajustar="${escapeHtml(row.key)}" data-kind="${row.kind}" data-delta="${row.ajuste.delta}" data-label="${escapeHtml(row.label)}" aria-label="Ajustar ${escapeHtml(row.label)} a lo de los extractos, 12 meses">Ajustar 12 meses (${row.ajuste.delta > 0 ? "+" : "−"}${money(Math.abs(row.ajuste.delta))}/mes)</button>`
      : "";
    // En el móvil la columna «Lectura» queda fuera de la vista.
    const deja = row.deja && !row.deja.terminado ? `${escapeHtml(previsionV2ContrasteDeja(row))}. ${previsionV2FaltaBoton(row, "pedir", "Añadir al plan…")} · ${previsionV2FaltaBoton(row, "terminado", "Ha terminado")}` : "";
    return usar || ajustar || deja ? `<li><strong>${escapeHtml(row.label)}</strong>: ${[deja, ajustar, usar].filter(Boolean).join(" · ")}</li>` : "";
  }).filter(Boolean);
  return items.length ? `<p class="e19-kpi-note prev-v2-contraste-acciones-titulo">Qué podéis hacer (se ve antes de aplicar y se deshace):</p><ul class="prev-v2-contraste-acciones">${items.join("")}</ul>` : "";
}

function previsionV2ContrasteTabla(rows, caption, refLabel) {
  return `<div class="table-wrap"><table class="e19-table prev-v2-contraste-tabla"><caption class="sr-only">${escapeHtml(caption)}</caption>
    <thead><tr><th scope="col">Partida</th><th scope="col">Plan → extractos, mes típico</th><th scope="col">Día que cuenta en ${escapeHtml(refLabel)}</th><th scope="col">Día en los extractos</th><th scope="col">Lectura</th></tr></thead>
    <tbody>${rows.map(previsionV2ContrasteFila).join("")}</tbody></table></div>`;
}

/** N55: «Usar el día N» de un cargo que la previsión cuenta tarde. Es el día de cargo de siempre (WP-08): se cambia en Plan › Partidas. */
let previsionV2DiaPendiente = null; // N128: { key, dia, antes, label, origen }; en ¿Me fío?, solo con ?v3=1; desde la Agenda, siempre

// Una partida se repite cada mes en la Agenda y su caja se pinta en cada línea: el foco va siempre a la que está abierta.
const PREVISION_V2_AGENDA_ABIERTA = '[data-prevision-v2-agenda-item][aria-expanded="true"] ~ div';

function previsionV2CargoDiaVistaHtml(origen = "contraste", antes = previsionV2DiaPendiente?.antes) {
  const p = previsionV2DiaPendiente;
  if (!p || !(previsionV2V3() || p.origen === "agenda")) return "";
  if ((p.origen || "contraste") !== origen) return ""; // N170: se pinta solo donde se pidió (¿Me fío? o la Agenda), no en los dos
  const vistaPrevia = previsionV2VistaPrevia([], isoLocalDate(new Date()), { dias: [[p.key, p.dia]], siempre: origen === "agenda" });
  const calculando = origen === "agenda" && vistaPrevia.calculando; // en un dispositivo lento aún no se ha enseñado nada: ni se da por visto ni se puede aplicar
  p.visto = calculando ? "" : vistaPrevia.key; // lo que se está enseñando: si al aplicar ya es otra cosa, se enseña antes
  const sinVista = origen === "agenda" && vistaPrevia.sinVista; // desde la Agenda no se guarda lo que no se ha podido enseñar
  return `<div class="prev-v2-ajuste prev-v2-dia-cambio" role="status">
      <p><strong>Qué ocurrirá:</strong> «${escapeHtml(p.label)}» se cargará el día ${escapeHtml(String(p.dia))}${antes ? ` (hoy la previsión lo cuenta el ${escapeHtml(String(antes))})` : ""}, todos los meses. Se guarda como día de cargo y se cambia en Plan › Partidas.</p>
      ${sinVista ? '<p class="e19-kpi-note prev-v2-vista-previa" data-prevision-vista-previa="sin-datos">Ahora no se puede calcular el efecto sobre el suelo. Hasta que se pueda, este cambio no se puede aplicar.</p>' : calculando ? '<p class="e19-kpi-note prev-v2-vista-previa" data-prevision-vista-previa="calculando" role="status">Calculando qué pasará con el suelo…</p>' : vistaPrevia.html}
      <p>${sinVista || calculando ? "" : vistaPrevia.estado ? previsionV2VistaBoton(vistaPrevia.estado, "data-prevision-v2-dia-aplicar") : `<button type="button" class="e19-btn e19-btn-primary" data-prevision-v2-dia-aplicar>Aplicar</button>`} <button type="button" class="hoy-v2-link" data-prevision-v2-dia-cancelar>Cancelar</button></p>
    </div>`;
}

function previsionV2ContrasteClick(event) {
  if ((previsionV2V3() || event.target.closest("[data-agenda-fijar]")) && typeof saveChargeDays === "function") {
    const cancelar = event.target.closest("[data-prevision-v2-dia-cancelar]");
    const aplicarDia = event.target.closest("[data-prevision-v2-dia-aplicar]");
    const pedirDia = event.target.closest("[data-prevision-v2-contraste-dia]");
    if (pedirDia || cancelar || aplicarDia) {
      previsionV2ContrasteAbierto = Boolean((pedirDia || cancelar || aplicarDia).closest(".prev-v2-contraste-detalle")) || previsionV2ContrasteAbierto;
      if (!aplicarDia) previsionV2Peligro().reiniciar(); // al aplicar no: borraba la confirmación recién dada y volvía a pedirla siempre
      previsionV2ContrasteCache = { key: "", value: null };
      if (pedirDia) {
        previsionV2DiaPendiente = { key: pedirDia.dataset.previsionV2ContrasteDia, dia: Number(pedirDia.dataset.dia), antes: pedirDia.dataset.diaAntes, label: pedirDia.dataset.label };
      } else if (cancelar) {
        previsionV2DiaPendiente = null;
      } else if (previsionV2DiaPendiente) {
        const p = previsionV2DiaPendiente;
        const tituloId = p.origen === "agenda" ? "prevV2AgendaTitulo" : "prevV2ContrasteTitulo"; // el aviso y el foco, donde se pidió: están en pestañas distintas
        const ahora = previsionV2VistaPrevia([], isoLocalDate(new Date()), { sincrono: true, dias: [[p.key, p.dia]], siempre: p.origen === "agenda" });
        if (p.origen === "agenda" && (ahora.sinVista || ahora.key !== p.visto)) { // la previsión ha cambiado desde lo que se leyó, o ya no se puede calcular: se enseña lo de ahora y no se guarda
          previsionV2Peligro().reiniciar();
          previsionV2Render();
          qs("planPrevisionV2")?.querySelector(`${PREVISION_V2_AGENDA_ABIERTA} [data-agenda-fijar="vista"] > summary`)?.focus();
          return true;
        }
        if (previsionV2VistaPideConfirmar(ahora.estado, p.origen === "agenda")) {
          previsionV2Render();
          qs("planPrevisionV2")?.querySelector(`${p.origen === "agenda" ? PREVISION_V2_AGENDA_ABIERTA : ""} [data-prevision-v2-dia-aplicar]`)?.focus?.();
          return true;
        }
        previsionV2Peligro().reiniciar();
        previsionV2DiaPendiente = null;
        const avisoDia = `Guardado: «${p.label}» se carga el día ${p.dia}. La previsión ya lo usa; se cambia en Plan › Partidas.`;
        const guardado = saveChargeDays([[p.key, String(p.dia), "declarado"]], avisoDia);
        if (guardado) globalThis.FinanceMedidor?.anotar(p.origen === "agenda" ? "agenda" : "prevision-v2", "accion");
        if (guardado) globalThis.announceStatus?.(avisoDia);
        else previsionV2DiaSinGuardar(tituloId);
        qs(tituloId)?.setAttribute("tabindex", "-1");
        qs(tituloId)?.focus();
        return true;
      }
      const enAgenda = Boolean(cancelar?.closest("[data-agenda-fijar]"));
      previsionV2Render();
      const foco = qs("planPrevisionV2")?.querySelector(enAgenda ? `${PREVISION_V2_AGENDA_ABIERTA} [data-agenda-fijar] > summary` : ".prev-v2-dia-cambio button") || (enAgenda && qs("prevV2AgendaTitulo")) || qs("prevV2ContrasteTitulo");
      foco?.setAttribute?.("tabindex", ["BUTTON", "SUMMARY"].includes(foco.tagName) ? "0" : "-1");
      foco?.focus?.();
      return true;
    }
  }
  const boton = event.target.closest("[data-prevision-v2-contraste-dia]");
  if (!boton || typeof saveChargeDays !== "function") return false;
  const aviso = `Guardado: «${boton.dataset.label}» se carga el día ${boton.dataset.dia}. La previsión ya lo usa; se cambia en Plan › Partidas.`;
  previsionV2ContrasteAbierto = Boolean(boton.closest("details"));
  if (saveChargeDays([[boton.dataset.previsionV2ContrasteDia, boton.dataset.dia, "declarado"]], aviso)) {
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    globalThis.announceStatus?.(aviso);
  } else previsionV2DiaSinGuardar("prevV2ContrasteTitulo");
  qs("prevV2ContrasteTitulo")?.setAttribute("tabindex", "-1");
  qs("prevV2ContrasteTitulo")?.focus();
  return true;
}

/**
 * N55 fase 2 (D-N70 c, 3/12/2026): «¿Me fío de la previsión?» reúne el contraste por partida y el gasto variable medido (PRV-01), que
 * se mueve dentro (no se borra). La calidad del dato sigue en «Rango probable, calidad del dato y acierto», enlazada desde aquí.
 * Sin contraste (sin extractos o sin meses completos), las dos piezas van sueltas como antes.
 */
function previsionV2MeFioHtml(today) {
  const contraste = previsionV2ContrasteHtml(today);
  const variable = previsionV2GastoVariableHtml(today);
  if (!contraste.trim().startsWith("<section")) return `${variable}${contraste}`;
  const cierre = contraste.lastIndexOf("</section>");
  return `${contraste.slice(0, cierre)}<div class="prev-v2-mefio-variable">${variable}</div>
    ${contraste.slice(cierre)}`; // N61: el enlace a la calidad del dato va al pie de «¿Me fío?», con o sin contraste
}

function previsionV2ContrasteHtml(today) {
  const c = previsionV2Contraste(today);
  if (!c) return "";
  const pendiente = (texto) => `<p class="prev-v2-variable prev-v2-variable-pendiente prev-v2-contraste-pendiente" id="prevV2ContrasteTitulo">${texto}</p>`; // N59: el enlace de Importar cae aquí también
  if (c.error) return pendiente(`¿Me fío de la previsión? No se ha podido contrastar con los extractos (${escapeHtml(c.error)}).`);
  if (c.empty) return pendiente(`¿Me fío de la previsión? Importa los extractos de vuestras cuentas para contrastar el plan, ${previsionV2QueEs("partida", "partida")} a partida, con lo que de verdad pasa.`);
  if (!c.gate.ok) return pendiente(`¿Me fío de la previsión? Para contrastar el plan con los extractos hacen falta ${c.gate.minMonths} meses completos de extracto dentro del plan y hay ${c.gate.months}.`);
  const mes = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "short" });
  const periodo = `${mes(c.months[0])}–${mes(c.months.at(-1))}`;
  const s = c.summary;
  const dejan = c.rows.filter((row) => row.deja && !row.deja.terminado && row.amount.verdict !== "fuera-del-plan").length;
  const efecto = Math.abs(s.efectoCajaMes) < 1
    ? `Los cobros y cargos con partida ${dejan ? "cuadraron con el plan esos meses, pero" : "cuadran con el plan"}${dejan ? ` deja de contar ${dejan === 1 ? "uno" : dejan} en los próximos meses` : ""}.`
    : `Con lo que tiene partida, la realidad deja <strong>${money(Math.abs(s.efectoCajaMes))} al mes ${s.efectoCajaMes > 0 ? "más" : "menos"}</strong> de lo que el plan cuenta${s.efectoCajaMes < 0 ? " (la previsión es optimista)" : " (la previsión es prudente)"}.`;
  const revisar = c.rows.filter((row) => row.revisar);
  const terminadas = c.rows.filter((row) => row.deja?.terminado);
  const sinPartida = c.meta && c.meta.pct < 100
    ? `<p class="e19-kpi-note"><strong>El ${100 - c.meta.pct} % del gasto de los últimos 90 días no tiene partida</strong> (la cifra de la bandeja de Movimientos): eso no mueve la previsión. <button type="button" class="hoy-v2-link" data-prevision-v2-nav="movements">Ponerles partida</button></p>`
    : "";
  const principal = revisar.length
    ? previsionV2ContrasteTabla(revisar.slice(0, PREVISION_V2_CONTRASTE_TOP), "Partidas a revisar: plan frente a extractos", c.refLabel)
    : `<p>Ninguna partida se aparta del plan en estos meses.</p>`;
  return `<section class="e19-card prev-v2-contraste" aria-labelledby="prevV2ContrasteTitulo">
      <p class="e19-eyebrow" id="prevV2ContrasteTitulo">¿Me fío de la previsión? · plan frente a extractos</p>
      <p>En ${escapeHtml(periodo)} (${c.months.length} meses completos), <strong>${s.revisar} de ${c.rows.length} ${previsionV2QueEs("partida", "partidas")}</strong> se apartan del plan${s.optimistas ? `, ${s.optimistas} de forma optimista` : ""}. ${efecto}</p>
      ${sinPartida}
      ${principal}
      ${revisar.length ? previsionV2ContrasteAccionesHtml(revisar.filter((row, i) => row.deja || i < PREVISION_V2_CONTRASTE_TOP), c.ajustables) : ""}
      ${previsionV2ContrasteRestoHtml(revisar, c)}
      <p class="e19-kpi-note" id="prevV2FaltaAviso" role="alert"></p>
      ${typeof planFaltaHtml === "function" ? planFaltaHtml(c) : ""}
      ${terminadas.length ? `<p class="e19-kpi-note">Marcadas como terminadas: ${terminadas.map((row) => `«${escapeHtml(row.label)}» ${previsionV2FaltaBoton(row, "preguntar", "Volver a preguntar")}`).join(" · ")}</p>` : ""}
      ${previsionV2AjusteEnPeso ? "" : previsionV2AjusteHtml(c)}
      ${previsionV2LibroHtml()}
      ${previsionV2CargoDiaVistaHtml()}
      <details class="prev-v2-contraste-detalle"${previsionV2ContrasteAbierto ? " open" : ""}><summary>Todas las partidas (${c.rows.length}) y por qué la previsión no cambia al importar</summary>
        ${previsionV2ContrasteTabla(c.rows, "Todas las partidas: plan frente a extractos", c.refLabel)}
        <p class="e19-kpi-note">Los importes de los meses que vienen salen del plan (Partidas): un extracto escribe lo real del mes en que cae. Por eso, al importar, la cifra no se mueve sola: «Ajustar 12 meses» la acerca a lo real, partida a partida. Las fechas de los cobros, en cambio, ya se aprenden de los extractos (el día más tardío de los últimos 3 meses, con al menos 2; lo decidisteis el 3/12, D-N70); sin esa historia, siguen las reglas de la casa.</p>
      </details>
      <p class="e19-kpi-note">Mide; solo cambia algo con «Ajustar», «Añadir al plan» o «Usar el día», y se deshace.</p>
    </section>`;
}

/**
 * 11/12/2026 (el hogar: «el gimnasio hace meses que no es 111, sino 84»): el panel solo enseñaba, y solo dejaba ajustar, las
 * PREVISION_V2_CONTRASTE_TOP partidas que más se apartan; una partida pequeña con desvío (27 € al mes) quedaba sin botón y parecía que la
 * tabla «no se actualizaba». Las demás que se apartan del plan se enseñan aquí, plegadas, con su mismo botón «Ajustar 12 meses».
 */
function previsionV2ContrasteRestoHtml(revisar, c) {
  const resto = revisar.slice(PREVISION_V2_CONTRASTE_TOP);
  if (!resto.length) return "";
  return `<details class="prev-v2-contraste-resto"><summary>Otras ${resto.length} ${resto.length === 1 ? "partida" : "partidas"} con desvío menor (también se pueden ajustar)</summary>
    ${previsionV2ContrasteTabla(resto, "Otras partidas a revisar: plan frente a extractos", c.refLabel)}
    ${previsionV2ContrasteAccionesHtml(resto.filter((row) => !row.deja), c.ajustables)}
  </details>`;
}

function previsionV2ConfianzaHojaHtml(confianza, { hojaId = "prevV2Confianza", abierta = previsionV2ConfianzaAbierta } = {}) {
  if (!confianza) return "";
  const estado = { ok: "bien", regular: "a medias", mal: "flojo" };
  const senales = confianza.signals.map((signal) => `<li class="prev-v2-senal" data-estado="${escapeHtml(signal.state)}">
      <span class="prev-v2-senal-icono" aria-hidden="true">${escapeHtml(signal.icon)}</span>
      <span><strong>${escapeHtml(signal.title)}</strong> · <span class="prev-v2-senal-estado">${escapeHtml(estado[signal.state])}</span><br>${escapeHtml(signal.text)}</span>
    </li>`).join("");
  const top = confianza.top;
  const cuanto = top
    ? (top.uncertainty
      ? `Quita hasta ${money(top.uncertainty)} de incertidumbre (${top.basis}), en ${previsionV2Minutos(top.minutes)}.`
      : `${top.reason || top.reasonUnknown || ""} Tiempo: ${previsionV2Minutos(top.minutes)}.`)
    : "";
  const sube = top
    ? `<div class="prev-v2-sube">
        <p class="e19-eyebrow">Lo que más la sube</p>
        <p><strong>${escapeHtml(top.label)}</strong>${top.detail ? `<br><small>${escapeHtml(top.detail)}</small>` : ""}</p>
        <p class="e19-kpi-note">${escapeHtml(cuanto)}</p>
        ${previsionV2TareaAccion(top)}
      </div>`
    : `<p>Las tres señales están bien: no hay nada que la suba.</p>`;
  const despues = confianza.more.length ? `<p class="e19-kpi-note">Después: ${escapeHtml(confianza.more.map((task) => task.label).join(" · "))}.</p>` : "";
  return `<section class="prev-v2-confianza-hoja" id="${escapeHtml(hojaId)}" aria-labelledby="${escapeHtml(hojaId)}Titulo"${abierta ? "" : " hidden"}>
    <h3 id="${escapeHtml(hojaId)}Titulo">Por qué la confianza es ${escapeHtml(confianza.level)}</h3>
    <ul class="prev-v2-senales">${senales}</ul>
    ${sube}
    ${despues}
    <p class="e19-kpi-note">La confianza no cambia ninguna cifra: dice cuánto fiarse de ellas.</p>
  </section>`;
}

// ---- FX-10 PR-2 · El panel del día ----------------------------------------------------------------------------------
// De PrevisionDesktop.png: a la derecha del gráfico en escritorio (debajo en móvil), el día elegido con su saldo, cómo se reparte
// entre la cuenta corriente y el ahorro, y qué lo mueve, con la certeza de cada cosa y «¿sabes el día?» en lo estimado. De
// entrada, el punto más bajo. Sigue al ratón; un clic, un toque o las flechas lo fijan. Lee las mismas filas del motor diario que
// el gráfico: no calcula nada nuevo.

const PREVISION_V2_CERTEZA = Object.freeze({ observed: "día cierto", rule: "día por regla", declared: "día indicado por ti", estimated: "día estimado" });

function previsionV2DiaElegido(ctx) {
  if (!ctx?.puntos?.length) return "";
  if (previsionV2Dia.date && ctx.puntos.some((row) => row.date === previsionV2Dia.date)) return previsionV2Dia.date;
  return globalThis.FinanceCanonicalForecastContract?.lowPoint(ctx.tramo, {})?.date || ctx.puntos[0].date;
}

function previsionV2FechaLarga(iso, today) {
  const dia = new Date(`${iso}T12:00:00`).toLocaleDateString("es-ES", { weekday: "long" });
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${previsionV2Fecha(iso, today)}`;
}

function previsionV2DiaItemHtml(event) {
  const label = event.label || "Sin nombre";
  if (event.kind === "transfer") {
    return `<li class="prev-v2-dia-item"><span class="prev-v2-dia-que">${escapeHtml(label)}<small>entre vuestras cuentas: no cambia el total</small></span><strong class="prev-v2-dia-importe">${escapeHtml(money(event.amount))}</strong></li>`;
  }
  // Como la referencia (PrevisionDesktop.png), una línea por movimiento; solo el pago de día estimado lleva debajo «día estimado ·
  // ¿sabes el día?», que es lo que se puede arreglar (11/11/2026: el panel ya no cabía en 900 px a 1440). El día cierto, por regla o
  // indicado no se dice en cada fila: lo resume la insignia de confianza. El gasto variable no tiene día de cargo ni pregunta.
  const variable = event.field === "variableOperationalSpend";
  const estimado = event.kind === "outflow" && !variable && (event.confidence === "estimated" || !PREVISION_V2_CERTEZA[event.confidence]);
  const certeza = estimado
    ? `<small>día estimado · <button type="button" class="hoy-v2-link" data-prevision-v2-nav="planificacion-partidas" aria-label="¿Sabes el día de ${escapeHtml(label)}?">¿sabes el día?</button></small>`
    : "";
  const ingreso = event.kind === "income";
  return `<li class="prev-v2-dia-item"><span class="prev-v2-dia-que">${escapeHtml(label)}${certeza}</span><strong class="prev-v2-dia-importe${ingreso ? " is-pos" : ""}">${ingreso ? "+" : "−"}${escapeHtml(money(event.amount))}</strong></li>`;
}

/** La clave del pago si se puede aplazar (sale en la lista de pagosAplazables), o "". */
function previsionV2AplazarClave(event, date, today) {
  if (event.kind !== "outflow" || event.field === "variableOperationalSpend") return "";
  const clave = previsionV2ClaveDia(event, date);
  return previsionV2Aplazables(today).some((pago) => pago.key === clave) ? clave : "";
}

/**
 * FX-22 PR-2: los atajos del día elegido a «¿Y si…?», en una línea que dice el día: un gasto ese día (desde mañana) y aplazar un pago,
 * con el mayor de ese día ya elegido (en la palanca se cambia por otro). Van fuera del panel del día y de su columna: a 1440 px el
 * panel y el gráfico ya llegan casi a los 900 px que tienen que respetar, y cualquier línea en esa columna estira la rejilla (el CI de
 * #605 lo midió dos veces). En escritorio quedan bajo el gráfico; en el móvil, justo bajo el panel.
 */
function previsionV2AtajosHtml(ctx, date) {
  const row = ctx?.tramo?.find((item) => item.date === date);
  if (!row || !globalThis.FinanceCanonicalStressScenarios?.YSI) return "";
  const { today } = ctx;
  const fecha = previsionV2Fecha(date, today);
  const pagos = (row.events || []).filter((event) => event.kind === "outflow" && Number(event.amount) > 0).sort((a, b) => Number(b.amount) - Number(a.amount));
  const pago = pagos.map((event) => ({ event, clave: previsionV2AplazarClave(event, date, today) })).find((item) => item.clave);
  const atajos = [
    date > today ? `<button type="button" class="hoy-v2-link" data-prevision-v2-ysi-dia="${escapeHtml(date)}" aria-label="Un gasto ese día, el ${escapeHtml(fecha)}">un gasto ese día</button>` : "",
    pago ? `<button type="button" class="hoy-v2-link" data-prevision-v2-aplazar="${escapeHtml(pago.clave)}" aria-label="Aplazar un pago del ${escapeHtml(fecha)}: ${escapeHtml(pago.event.label || "Pago")}">aplazar un pago</button>` : "",
  ].filter(Boolean);
  return atajos.length ? `<p class="e19-kpi-note prev-v2-dia-atajos">¿Y si…? El ${escapeHtml(fecha)}: ${atajos.join(" · ")}</p>` : "";
}

function previsionV2DiaHtml(ctx, date) {
  const row = ctx?.tramo?.find((item) => item.date === date);
  if (!row) return "";
  const { today, floor, puntos, horizonte, prueba } = ctx;
  const contract = globalThis.FinanceCanonicalForecastContract;
  const esBajo = contract?.lowPoint(ctx.tramo, {})?.date === date;
  const margen = Number(row.total) - floor;
  const margenDicho = money(contract.roundForHorizon(Math.abs(margen), contract.daysBetween(today, date)));
  const lineas = [`${margen < 0 ? `${margenDicho} por debajo del suelo` : `${margenDicho} sobre el suelo`}.`];
  if (Number.isFinite(Number(row.checking)) && Number.isFinite(Number(row.savings))) {
    const suelo = previsionV2SueloCuenta();
    const bajo = Number(row.checking) < suelo - 0.5;
    lineas.push(`Cuenta corriente ${previsionV2Saldo(Number(row.checking), date, today)}${bajo ? (suelo > 0 ? " (bajo su reserva)" : " (en descubierto)") : ""} · ahorro ${previsionV2Saldo(Number(row.savings), date, today)}.`);
  }
  // FX-10 PR-3: el rango probable del día (3 m), como en la referencia; y, si el plan queda por debajo, por qué.
  const rangoDia = ctx.rango ? previsionV2RangoDia(ctx.rango, date, today) : null;
  const lado = previsionV2RangoLado(row, rangoDia);
  const rangoLinea = rangoDia
    ? `<p class="prev-v2-dia-rango">Rango probable <strong>${escapeHtml(money(rangoDia.low))} – ${escapeHtml(money(rangoDia.high))}</strong>${lado === "debajo" ? " · el plan, por debajo: pone el día 8 los pagos sin día confirmado" : lado === "encima" ? " · el plan, por encima: cuenta un cobro sin día confirmado que puede llegar más tarde" : ""}</p>`
    : "";
  let conPrueba = "";
  const hit = prueba?.applied && prueba.rows?.find((item) => item.date === date);
  if (hit) {
    const dias = contract.daysBetween(today, date);
    const diferencia = contract.roundForHorizon(Number(hit.total), dias) - contract.roundForHorizon(Number(row.total), dias);
    conPrueba = `<p class="prev-v2-dia-prueba">Con «${escapeHtml(previsionV2Corto(prueba))}»: <strong>${escapeHtml(previsionV2Saldo(Number(hit.total), date, today))}</strong> (${diferencia ? `${diferencia < 0 ? "−" : "+"}${escapeHtml(money(Math.abs(diferencia)))}` : "igual"})</p>`;
  }
  const eventos = (row.events || []).filter((event) => Number(event.amount) > 0)
    .slice().sort((a, b) => (a.kind === "income") - (b.kind === "income") || (a.kind === "transfer") - (b.kind === "transfer") || Number(b.amount) - Number(a.amount));
  const lista = eventos.length
    ? `<ul class="prev-v2-dia-lista" aria-label="Lo que entra y sale ese día">${eventos.map(previsionV2DiaItemHtml).join("")}</ul>`
    : `<p class="prev-v2-dia-nada">Ese día el plan no mueve nada: el saldo sigue igual.</p>`;
  // En 12 m, 24 m y hasta 2036 cada punto del gráfico resume varios días: lo que entra y sale desde el punto anterior.
  let tramoResumen = "";
  const index = puntos.findIndex((item) => item.date === date);
  if (horizonte.paso !== 1 && index > 0) {
    const desde = puntos[index - 1].date;
    const entre = ctx.tramo.filter((item) => item.date > desde && item.date <= date).flatMap((item) => item.events || []);
    const entra = entre.filter((event) => event.kind === "income").reduce((sum, event) => sum + Number(event.amount || 0), 0);
    const sale = entre.filter((event) => event.kind === "outflow").reduce((sum, event) => sum + Number(event.amount || 0), 0);
    tramoResumen = `<p class="e19-kpi-note">Desde el ${escapeHtml(previsionV2Fecha(desde, today))}: entran ${escapeHtml(money(entra))} y salen ${escapeHtml(money(sale))}.</p>`;
  }
  const volver = previsionV2Dia.fijado && !esBajo ? `<button type="button" class="hoy-v2-link" data-prevision-v2-dia-soltar>Volver al punto más bajo</button>` : "";
  // N145 (14/12/2026; para todos desde el 26/12, con el «sí» del hogar): el puente inverso de «Ver ese día en el gráfico»: de este día a su sitio en la Agenda.
  // Más allá de 12 meses no se ofrece: la Agenda no llega y diría que ese día no se mueve nada.
  const enAgenda = previsionV2AgendaActiva() && globalThis.FinanceCanonicalForecastContract?.daysBetween?.(today, date) <= Math.max(...globalThis.FinanceCanonicalOcurrencias.VENTANAS);
  const aAgenda = enAgenda ? `<button type="button" class="hoy-v2-link" data-prevision-v2-dia-agenda="${escapeHtml(date)}">${esBajo ? "Qué lo causa, en la Agenda" : "Qué pasa ese día, en la Agenda"}</button>` : "";
  return `<aside class="prev-v2-dia" aria-labelledby="prevV2DiaTitulo">
    <p class="e19-eyebrow">${esBajo ? "Día seleccionado · el más bajo" : "Día seleccionado"}</p>
    <div class="prev-v2-dia-cabecera"><p class="prev-v2-dia-fecha" id="prevV2DiaTitulo">${escapeHtml(previsionV2FechaLarga(date, today))}</p><strong class="prev-v2-dia-saldo">${escapeHtml(previsionV2Saldo(Number(row.total), date, today))}</strong></div>
    <p class="prev-v2-dia-sub">${escapeHtml(lineas.join(" "))}</p>
    ${rangoLinea}
    ${conPrueba}
    <p class="e19-eyebrow prev-v2-dia-mueve">Qué lo mueve</p>
    ${lista}
    ${tramoResumen}
    <p class="e19-kpi-note prev-v2-dia-pista">${previsionV2Dia.fijado ? "Día fijado." : "Recorre el gráfico con el ratón, el dedo o ← →; al hacer clic o tocar, el día se queda fijo."} ${volver} ${aAgenda}</p>
  </aside>`;
}

function previsionV2PintaDia() {
  const hueco = qs("planPrevisionV2")?.querySelector(".prev-v2-dia-hueco");
  if (hueco && previsionV2Ultimo) hueco.innerHTML = previsionV2DiaHtml(previsionV2Ultimo, previsionV2DiaElegido(previsionV2Ultimo));
  const atajos = qs("planPrevisionV2")?.querySelector(".prev-v2-atajos-hueco");
  if (atajos && previsionV2Ultimo) atajos.innerHTML = previsionV2AtajosHtml(previsionV2Ultimo, previsionV2DiaElegido(previsionV2Ultimo));
}

/** Tras pintar, el cursor del gráfico en el día del panel (de entrada, el punto más bajo). */
function previsionV2CursorAlDia(box) {
  const slider = box.querySelector('[data-ck-id="prevision-v2"] .ck-scrub');
  const index = previsionV2Ultimo?.puntos?.findIndex((row) => row.date === previsionV2DiaElegido(previsionV2Ultimo)) ?? -1;
  if (slider && index >= 0) globalThis.ChartKit?.select?.(slider, index);
}

// ---- XPR-07 dentro de C2 · El arreglo más barato -------------------------------------------------------------------
// La tarjeta de descubierto-ui.js (motor canonical-overdraft-fix.js), con la trayectoria que pinta esta pantalla (el motor diario) y el
// mismo suelo. Solo si la liquidez baja del suelo en los próximos 30 días, y sigue con su interruptor de Funciones en prueba hasta su
// revisión del 12/11 (no se gradúa sin el hogar).
function previsionV2ArregloHtml({ tramo, floor, today }) {
  const engine = globalThis.FinanceCanonicalOverdraftFix;
  if (!engine || typeof descubiertoOn !== "function" || !descubiertoOn() || typeof descubiertoHtml !== "function") return "";
  try {
    // Sale con descubierto en 30 días, pero mira hasta el final de ese bajón (hasta que el saldo vuelve a subir): con el gasto variable
    // repartido por el mes (FX-03) el mínimo cae la víspera del cobro, a menudo pasados los 30 días, y la tarjeta diría que faltan
    // menos de lo que dice el titular.
    const fin = previsionV2AddDays(today, 30);
    let hasta = tramo.findIndex((row) => row.date > fin);
    if (hasta < 0) hasta = tramo.length;
    if (!tramo.slice(0, hasta).some((row) => Number(row.total) < floor)) return "";
    while (hasta > 0 && hasta < tramo.length && Number(tramo[hasta].total) <= Number(tramo[hasta - 1].total)) hasta += 1;
    const days = tramo.slice(0, hasta).map((row) => ({ date: row.date, central: Number(row.total) }));
    const deficit = engine.findDeficit({ days, floor });
    if (!deficit) return "";
    const levers = engine.levers({
      discretionary: descubiertoDiscrecional(today, deficit.lowestDate),
      cushion: true,
      creditLine: { limit: emergencyCreditLimit(), ratePct: emergencyCreditRate(), months: 3 },
    });
    const solution = engine.solve({ shortfall: deficit.shortfall, levers: levers.list });
    globalThis.FinanceMedidor?.anotar("descubierto", "vista"); // XGO-02: la misma métrica que la tarjeta de siempre
    return `<section class="e19-card prev-v2-arreglo" aria-labelledby="prevV2ArregloTitulo">
      <h3 id="prevV2ArregloTitulo">Para no bajar del suelo el ${escapeHtml(descubiertoFecha(deficit.date))}</h3>
      ${descubiertoHtml(engine, deficit, solution, levers.missing, { capasDonde: "Herramientas › Previsión", origen: "la trayectoria del gráfico de arriba" })}
    </section>`;
  } catch {
    return "";
  }
}

// ---- XPR-08 con D-N9 (b) · De verdad libre ------------------------------------------------------------------------
// Decisión del hogar del 7/11/2026: una sola cifra. Lo que queda sobre el suelo en el punto más bajo ya descuenta lo que el plan pone
// dentro del horizonte; de verdad libre es eso menos lo que el plan aún no descuenta: lo que no está en el plan y cae dentro (entero) y
// la parte ya devengada de lo que cae después (`provisions` de canonical-large-payments.js, sobre el mismo mapa de pagos grandes de
// WP-49). Solo sale cuando hay algo que restar: si no, lo libre es la cifra de arriba y repetirla sería ruido. No aparta nada (A11-4):
// dice cuánto apartar al mes y lleva al mapa.
function previsionV2LibreHtml({ tramo, floor, margen, margenSaid, today }) {
  const engine = globalThis.FinanceCanonicalLargePayments;
  if (!engine?.provisions || typeof mapaPagosBuild !== "function" || !(margen >= 0) || !tramo?.length) return "";
  try {
    const map = mapaPagosBuild(engine);
    const prov = engine.provisions({ items: map.months.flatMap((month) => month.items), today, horizonEnd: tramo.at(-1).date });
    // Lo que no está en el plan resta desde su día: se aplica a la trayectoria y se vuelve a buscar el punto más bajo. Si cae cuando el
    // saldo ya ha subido, no come nada de lo libre.
    const fuera = prov.items.filter((item) => item.reason === "no-esta-en-el-plan");
    const minimo = Math.min(...tramo.map((row) => Number(row.total) - floor - fuera.filter((item) => item.date <= row.date).reduce((sum, item) => sum + item.part, 0)));
    const porFuera = Math.max(0, margen - minimo);
    const devengados = prov.items.filter((item) => item.reason === "devengado");
    const devengado = devengados.reduce((sum, item) => sum + item.part, 0);
    if (!(porFuera + devengado > 0.5)) return "";
    const ya = previsionV2HaciaArriba(porFuera + devengado);
    const libre = margenSaid - ya;
    const contract = globalThis.FinanceCanonicalForecastContract;
    const cuando = (date) => previsionV2Fecha(date, today);
    const partes = devengados.slice(0, 3).map((item) => `${item.label} (${money(item.amount)} el ${cuando(item.date)}; van ${item.elapsed} de ${item.cycle} meses: ${money(contract.roundDifference(item.part))})`);
    if (devengados.length > 3) partes.push(`${devengados.length - 3} más`);
    if (porFuera > 0.5) partes.push(`${money(contract.roundDifference(porFuera))} por lo que no está en el plan: ${fuera.map((item) => `${item.label} (${money(item.part)} el ${cuando(item.date)})`).join(", ")}`);
    const cifra = libre >= 0
      ? `<strong>${previsionV2QueEs("libre", "De verdad libre")}: ${escapeHtml(money(libre))}.</strong>`
      : `<strong>${previsionV2QueEs("libre", "De verdad libre")}: nada.</strong> Lo que viene se come lo libre y faltarían ${escapeHtml(money(-libre))}.`;
    const apartar = prov.monthly > 0.5 ? `Apartando unos ${escapeHtml(money(previsionV2HaciaArriba(prov.monthly)))} al mes, esos pagos no tocarán el colchón. ` : "";
    return `<div class="prev-v2-libre${libre < 0 ? " is-bad" : ""}">
      <p>${cifra} De los ${escapeHtml(money(margenSaid))} sobre el suelo, ${escapeHtml(money(ya))} ya son de lo que viene y el plan aún no descuenta: ${escapeHtml(partes.join("; "))}.</p>
      <p class="e19-kpi-note">${apartar}<button type="button" class="hoy-v2-link" data-prevision-v2-mapa>Ver el mapa de pagos grandes</button></p>
    </div>`;
  } catch {
    return "";
  }
}

/** FX-12: los cobros y pagos grandes de los próximos 90 días, con su certeza y, si el día es estimado, el camino a Días de cargo. */
// ---- FX-12 · Lo que viene: los hitos de los próximos 90 días ---------------------------------------------------------------
// Cobros y pagos desde el umbral elegido, por semanas, con su certeza y «¿sabes el día?» en los pagos de día estimado. Sin traspasos
// (no cambian el total) ni el gasto variable (no tiene día: se dice aparte cuánto suma). Son también los hitos del gráfico.

function previsionV2Umbral() {
  try {
    const guardado = Number(localStorage.getItem(PREVISION_V2_UMBRAL_KEY));
    return PREVISION_V2_UMBRALES.includes(guardado) ? guardado : PREVISION_V2_UMBRALES[0];
  } catch {
    return PREVISION_V2_UMBRALES[0];
  }
}

/** Los movimientos de los próximos 90 días que cuentan como hito, y lo que suma el gasto variable en ese tiempo. */
function previsionV2Hitos(tramo, today) {
  const fin = previsionV2AddDays(today, 90);
  const umbral = previsionV2Umbral();
  const dias = tramo.filter((row) => row.date >= today && row.date <= fin);
  const eventos = dias.flatMap((row) => (row.events || []).map((event) => ({ ...event, date: row.date })));
  const variable = eventos.filter((event) => event.field === "variableOperationalSpend").reduce((sum, event) => sum + Number(event.amount || 0), 0);
  const hitos = eventos.filter((event) => event.kind !== "transfer" && event.field !== "variableOperationalSpend" && Number(event.amount) >= umbral);
  return { hitos, umbral, variable, fin };
}

/** El lunes de la semana de un día (AAAA-MM-DD). */
function previsionV2Lunes(iso) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

function previsionV2Semana(lunes, today) {
  const esta = previsionV2Lunes(today);
  if (lunes === esta) return "Esta semana";
  if (lunes === previsionV2AddDays(esta, 7)) return "La semana que viene";
  return `Semana del ${previsionV2Fecha(lunes, today)}`;
}

function previsionV2Neto(eventos) {
  return eventos.reduce((sum, event) => sum + (event.kind === "income" ? 1 : -1) * Number(event.amount || 0), 0);
}

function previsionV2ConSigno(value) {
  return `${value < 0 ? "−" : "+"}${money(Math.abs(value))}`;
}

/** Los hitos como marcas del gráfico: una por punto pintado (en 12 y 24 meses, el primer punto desde su día), con lo que entra o sale. */
function previsionV2Marcadores(puntos, hitos, today) {
  const porPunto = new Map();
  hitos.forEach((hito) => {
    const index = puntos.findIndex((row) => row.date >= hito.date);
    if (index < 0) return;
    porPunto.set(index, [...(porPunto.get(index) || []), hito]);
  });
  return [...porPunto.entries()].map(([index, lista]) => {
    const neto = previsionV2Neto(lista);
    const detalle = lista.slice(0, 4).map((hito) => `${hito.label || "Sin nombre"} ${hito.kind === "income" ? "+" : "−"}${money(hito.amount)}`).join("; ");
    const mas = lista.length > 4 ? `; y ${lista.length - 4} más` : "";
    return { index, kind: neto < 0 ? "sale" : "entra", label: `${previsionV2Fecha(lista[0].date, today)}: ${detalle}${mas}` };
  });
}

// N100 (8/12/2026, solo con ?v3=1): lo extraordinario de un cobro lleva «¿qué hacemos con él?», que abre la escalera del próximo euro
// con ese importe ya escrito. Extraordinario es (a) un cobro que sale una sola vez en los 90 días (la devolución de la Renta, un ingreso
// suelto) o (b) lo que un cobro de siempre trae de más: la paga extra suele llegar con la nómina, con su mismo nombre (4.800 € un mes
// que suele ser de 3.000 €: los 1.800 € de más). La nómina normal ya tiene su sitio («Repartir la nómina», Plan › Mes).
function previsionV2V3() {
  const d = globalThis.document?.documentElement?.dataset || {};
  return d.v3 === "1" && d.tema === "v2";
}

const PREVISION_V2_EXTRA_FACTOR = 1.25;

/** Cada cobro extraordinario de la lista → el importe que se puede decidir (entero si es suelto; lo de más si es uno de siempre). */
function previsionV2CobrosExtra(hitos) {
  const porNombre = new Map();
  hitos.filter((event) => event.kind === "income" && event.label && Number(event.amount) > 0)
    .forEach((event) => porNombre.set(event.label, [...(porNombre.get(event.label) || []), event]));
  const extra = new Map();
  porNombre.forEach((lista) => {
    if (lista.length === 1) return extra.set(lista[0], Number(lista[0].amount));
    const importes = lista.map((event) => Number(event.amount)).sort((a, b) => a - b);
    const mediana = importes[Math.floor((importes.length - 1) / 2)];
    lista.forEach((event) => {
      if (Number(event.amount) >= mediana * PREVISION_V2_EXTRA_FACTOR) extra.set(event, Math.round((Number(event.amount) - mediana) * 100) / 100);
    });
  });
  return extra;
}

function previsionV2HitoHtml(event, today, mismoDia = false, extra = 0) {
  const label = event.label || "Sin nombre";
  const ingreso = event.kind === "income";
  const estimado = !ingreso && (event.confidence === "estimated" || !PREVISION_V2_CERTEZA[event.confidence]);
  const entero = extra > 0 && Math.abs(extra - Number(event.amount)) < 0.01;
  const queHacemos = ingreso && extra > 0
    ? ` · <button type="button" class="hoy-v2-link" data-prevision-v2-nav="deuda-ruta" data-prevision-v2-euro="${escapeHtml(String(extra))}" aria-label="¿Qué hacemos con ${entero ? escapeHtml(label) : `los ${escapeHtml(money(extra))} de más de ${escapeHtml(label)}`}?">${entero ? "¿qué hacemos con él?" : `¿y los ${escapeHtml(money(extra))} de más?`}</button>`
    : "";
  const certeza = estimado
    ? `día estimado · <button type="button" class="hoy-v2-link" data-prevision-v2-nav="planificacion-partidas" aria-label="¿Sabes el día de ${escapeHtml(label)}?">¿sabes el día?</button>`
    : `${escapeHtml(PREVISION_V2_CERTEZA[event.confidence] || "previsto")}${queHacemos}`;
  return `<li class="prev-v2-viene-item">
      <span class="prev-v2-viene-dia">${mismoDia ? "" : escapeHtml(previsionV2Fecha(event.date, today).replace(/ \d{4}$/, ""))}</span>
      <span class="prev-v2-viene-que">${escapeHtml(label)}<small>${certeza}</small></span>
      <strong class="prev-v2-viene-importe${ingreso ? " is-pos" : ""}">${ingreso ? "+" : "−"}${escapeHtml(money(event.amount))}</strong>
    </li>`;
}

// N100: la escalera se abre sola al pintarse Deuda › Plan (TRE-D5b); en cuanto su importe está a la vista, se escribe el del cobro
// (sin calcular: «Calcular» lo pulsa el hogar, como siempre) y se marca como dinero que aún no ha llegado.
function previsionV2PedirEuro(importe) {
  if (!(importe > 0)) return;
  globalThis.pedirDeudaProxEuro?.();
  let intentos = 0;
  const escribir = () => {
    // Con la vista nueva, la tarjeta se lleva a su panel y se repinta al abrirse: se espera a verla dentro del panel abierto (o, sin
    // panel —tema clásico, sin deudas—, en su sitio, pasado un momento).
    const enPanel = document.querySelector("dialog[open] #proxEuroImporte");
    const campo = enPanel || (intentos >= 20 ? document.getElementById("proxEuroImporte") : null);
    if (!campo || !campo.getClientRects().length) {
      if ((intentos += 1) < 60) setTimeout(escribir, 50);
      return;
    }
    campo.focus({ preventScroll: true });
    campo.value = String(importe);
    const enCuentas = document.getElementById("proxEuroEnCuentas");
    if (enCuentas) enCuentas.checked = false;
    campo.select?.();
  };
  setTimeout(escribir, 50);
}

function previsionV2LoQueVieneHtml({ hitos: datos, today }) {
  const { hitos, umbral, variable } = datos;
  const cobros = hitos.filter((event) => event.kind === "income").length;
  const pagos = hitos.length - cobros;
  const estimados = hitos.filter((event) => event.confidence === "estimated").length;
  const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const resumen = hitos.length
    ? `${cuenta(cobros, "cobro", "cobros")} y ${cuenta(pagos, "pago", "pagos")} desde ${money(umbral)}${estimados ? ` · ${estimados} con el día estimado` : ""}`
    : `nada desde ${money(umbral)}`;
  const umbrales = `<div class="prev-v2-opcion prev-v2-viene-umbral"><span class="prev-v2-comparar-titulo" id="prevV2UmbralTitulo">Desde</span><div class="registrar-mes-filters" role="group" aria-labelledby="prevV2UmbralTitulo">${PREVISION_V2_UMBRALES
    .map((valor) => `<button type="button" class="registrar-mes-filter${valor === umbral ? " is-active" : ""}" data-prevision-v2-umbral="${valor}" aria-pressed="${valor === umbral}">${escapeHtml(money(valor))}</button>`)
    .join("")}</div></div>`;
  const semanas = new Map();
  hitos.forEach((event) => {
    const lunes = previsionV2Lunes(event.date);
    semanas.set(lunes, [...(semanas.get(lunes) || []), event]);
  });
  const extras = previsionV2V3() ? previsionV2CobrosExtra(hitos) : new Map();
  const MAX = 40;
  let pintados = 0;
  const bloques = [...semanas.entries()].map(([lunes, lista]) => {
    const visibles = lista.slice(0, Math.max(0, MAX - pintados));
    pintados += visibles.length;
    if (!visibles.length) return "";
    const titulo = previsionV2Semana(lunes, today);
    const neto = previsionV2Neto(lista);
    return `<div class="prev-v2-viene-semana">
      <p class="prev-v2-viene-semana-titulo"><span>${escapeHtml(titulo)}</span><strong class="prev-v2-viene-importe${neto >= 0 ? " is-pos" : ""}">${escapeHtml(previsionV2ConSigno(neto))}</strong></p>
      <ul class="prev-v2-viene-lista" aria-label="${escapeHtml(titulo)}">${visibles.map((event, at) => previsionV2HitoHtml(event, today, at > 0 && visibles[at - 1].date === event.date, extras.get(event) || 0)).join("")}</ul>
    </div>`;
  }).join("");
  const resto = hitos.length - pintados;
  const notaVariable = variable >= 1 ? `<p class="e19-kpi-note">No incluye el gasto variable (unos ${escapeHtml(money(globalThis.FinanceCanonicalForecastContract?.roundDifference?.(variable) ?? variable))} en estos 90 días), que no tiene día fijo.</p>` : "";
  return `<details class="e19-card prev-v2-viene"${previsionV2VieneAbierto ? " open" : ""}>
    <summary>Lo que viene en 90 días · ${escapeHtml(resumen)}</summary>
    ${umbrales}
    ${bloques || `<p class="e19-kpi-note">Ningún cobro ni pago desde ${escapeHtml(money(umbral))} en los próximos 90 días.</p>`}
    ${resto > 0 ? `<p class="e19-kpi-note">Y ${resto} más. Todos, día a día, en la tabla del gráfico.</p>` : ""}
    ${notaVariable}
    ${estimados ? `<p class="e19-kpi-note">Los de día estimado mueven el punto más bajo: decir el día lo afina.</p>` : ""}
    <p class="e19-kpi-note">Son también las marcas bajo el gráfico, en azul lo que entra y en rojo lo que sale.</p>
  </details>`;
}

// ---- N65 fase A · Agenda de movimientos futuros (D-N75 a = opción 2, 5/12/2026) ----------------------------------------------
// Siempre a la vista desde el 25/12/2026, con sus tres acciones «solo esta vez»; lo demás que sigue en prueba dentro de ella pide `?v3=1`.
// Va encima de «Lo que viene», sin quitarlo: cada cobro y pago de la ventana con su día, por qué ese día, su certeza y el
// saldo después. El cálculo es canonical-ocurrencias.js sobre las mismas filas del gráfico, y no guarda nada (la
// ventana y los filtros duran hasta recargar). Lo que se guarda lo hacen las acciones de cada movimiento
// (docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md §4).

const PREVISION_V2_AGENDA_MAX = 60; // líneas pintadas como mucho; el resto se afina con los filtros
let previsionV2Agenda = { dias: 30, tipo: "todo", revisar: false, grandes: false, busca: "", abierta: "", resalta: "" }; // resalta: N145, el día que se abrió desde el gráfico
let previsionV2AgendaDiaDestino = ""; // N145: el día de la lista que se señala (el elegido, o lo último de antes si ese no mueve nada)
let previsionV2AgendaUltimo = null; // { rows, today, floor } de la última vez que se pintó, para repintar solo la lista al buscar

function previsionV2AgendaActiva() {
  // Siempre a la vista desde el 25/12/2026 (aprobado por el hogar); antes, solo con ?agenda=1. Lo que sigue en prueba dentro de ella pide ?v3=1.
  return globalThis.document?.documentElement?.dataset?.tema === "v2" && Boolean(globalThis.FinanceCanonicalOcurrencias);
}

function previsionV2AgendaDatos() {
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!O || !previsionV2AgendaUltimo) return null;
  const { rows, today, floor } = previsionV2AgendaUltimo;
  const datos = O.build(rows, { today, dias: previsionV2Agenda.dias, floor });
  const filtrados = O.filtrar(datos.items, {
    tipo: previsionV2Agenda.tipo,
    revisar: previsionV2Agenda.revisar,
    desde: previsionV2Agenda.grandes ? previsionV2Umbral() : 0,
    busca: previsionV2Agenda.busca,
  });
  return { O, datos, filtrados, today, floor };
}

/** La ventana más corta de la Agenda que llega hasta ese día (N145); si no llega ninguna, la mayor. */
function previsionV2AgendaVentanaPara(dias) {
  const ventanas = globalThis.FinanceCanonicalOcurrencias?.VENTANAS || [30];
  const n = Number(dias);
  return ventanas.find((v) => Number.isFinite(n) && v >= n && v >= 30) || ventanas[ventanas.length - 1];
}

function previsionV2AgendaDia(iso, today) {
  const corto = new Date(`${iso}T12:00:00`).toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "");
  return `${corto} ${previsionV2Fecha(iso, today).replace(/ \d{4}$/, "")}`;
}

function previsionV2AgendaGrupoTitulo(clave, modo, today) {
  if (modo === "semana") return previsionV2Semana(clave, today);
  const texto = new Date(Number(clave.slice(0, 4)), Number(clave.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}


// Preparación de la fase B (5/12/2026): de qué partida sale cada línea y sus últimos movimientos reales. Sin tocar el motor: el
// nombre de la línea frente a las partidas del plan de ese mes (FinanceCanonicalOcurrencias.resolverSerie); los reales, como N55
// (previsionV2DiasCobroMapa): los movimientos de los extractos asignados a una partida, sin los repartidos. Solo lee.
let previsionV2AgendaRealesCache = { key: "", map: new Map() };
let previsionV2AgendaCandidatosCache = new Map(); // «kind|AAAA-MM» → [{ label, key }], se vacía en cada pintado de la agenda

function previsionV2AgendaRealesMapa() {
  const transactions = typeof baseData !== "undefined" ? baseData?.transactions || [] : [];
  if (!transactions.length || typeof mappingForMovement !== "function") return new Map();
  const key = `${transactions.length}|${transactions[0]?.date || ""}|${transactions.at(-1)?.date || ""}|${Object.keys(typeof movementMappings !== "undefined" ? movementMappings || {} : {}).length}|${typeof applicationRenderRevision !== "undefined" ? applicationRenderRevision : ""}`;
  if (previsionV2AgendaRealesCache.key === key) return previsionV2AgendaRealesCache.map;
  const map = new Map();
  try {
    transactions.forEach((tx) => {
      const mapping = mappingForMovement(tx);
      if (!mapping?.row || mapping.split) return;
      const serie = seriesKeyForRow(mapping.row);
      if (!map.has(serie)) map.set(serie, []);
      map.get(serie).push({ date: String(tx.date || "").slice(0, 10), amount: Number(tx.amount) });
    });
  } catch { /* sin historial antes que uno equivocado */ }
  previsionV2AgendaRealesCache = { key, map };
  return map;
}

function previsionV2AgendaCandidatos(kind, monthKeyValue) {
  const clave = `${kind}|${monthKeyValue}`;
  if (previsionV2AgendaCandidatosCache.has(clave)) return previsionV2AgendaCandidatosCache.get(clave);
  let lista = [];
  try {
    const month = (typeof monthByKey === "function" ? monthByKey(monthKeyValue) : null)
      || (typeof cuadroMandosAllMonths === "function" ? cuadroMandosAllMonths().find((item) => item.key === monthKeyValue) : null);
    if (month) {
      lista = planningSectionsForMonth(kind === "income" ? "income" : "expense", month)
        .flatMap((section) => section.rows.map((row) => ({ label: displayLabelForRow(row), key: seriesKeyForRow(row) })));
    }
  } catch { lista = []; }
  previsionV2AgendaCandidatosCache.set(clave, lista);
  return lista;
}

/** La partida, sus últimos reales y el contraste de una línea (todo puede salir vacío: entonces no se dice nada que no se sepa). */
function previsionV2AgendaHistoria(item, today) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  // PV-2: la clave viaja en el evento; casar por nombre solo queda de reserva (ejecuciones guardadas sin ella) y falla si dos partidas se llaman igual.
  const serie = item.serie || O.resolverSerie(item.label, previsionV2AgendaCandidatos(item.kind, item.date.slice(0, 7)));
  const reales = serie ? O.ultimosReales(previsionV2AgendaRealesMapa().get(serie), { today, n: 3 }) : [];
  // N165 (solo con ?v3=1): de qué naturaleza parece la partida, con todo su historial (hasta 24 meses), no solo los tres últimos.
  let naturaleza = null;
  if (serie && previsionV2V3()) {
    const todos = (typeof baseData !== "undefined" ? baseData?.transactions || [] : []).map((tx) => String(tx.date || "").slice(0, 10)).filter(Boolean).sort();
    naturaleza = O.naturaleza(previsionV2AgendaRealesMapa().get(serie) || [], { today, desde: todos[0] || "" });
  }
  return { serie, reales, contraste: O.contraste(item, reales), fiable: O.fiabilidad(item, reales), naturaleza };
}

function previsionV2AgendaRevisar(historia) {
  // Si todos los últimos cayeron a dos días o menos, la fecha acierta: no se pide revisarla (diría «3 de 3 cerca» y «conviene revisarlo» a la vez).
  return historia.contraste.juzga && ((historia.contraste.lectura === "optimista" && historia.fiable.nivel !== "alta") || historia.contraste.fuera);
}

function previsionV2AgendaNaturalezaHtml(naturaleza) {
  if (!naturaleza) return "";
  const dicho = naturaleza.tipo === "sin" ? `aún no se puede decir: ${naturaleza.motivo}.` : `${naturaleza.tipo}, porque ${naturaleza.motivo}.`;
  return `<p data-agenda-naturaleza="${escapeHtml(naturaleza.tipo)}"><strong>Cómo la ve la app:</strong> ${escapeHtml(dicho)} <span class="e19-kpi-note">Solo orientativo: no cambia la previsión.</span></p>`;
}

function previsionV2AgendaHistoriaHtml(item, historia, today) {
  const { serie, reales, contraste, fiable } = historia;
  if (!serie) return `<p class="e19-kpi-note">Sin historial: esta línea no se ha podido unir a una sola partida del plan.</p>`;
  if (!reales.length) return `<p class="e19-kpi-note">Sin movimientos de esta partida en los extractos. Si los hay, puede que falte clasificarlos.</p>`;
  const ingreso = item.kind === "income";
  const lista = reales.map((r) => `${previsionV2Fecha(r.date, today).replace(/ \d{4}$/, "")} ${ingreso ? "+" : "−"}${money(r.amount)}`).join(" · ");
  const lineas = [`<p><strong>Los últimos:</strong> ${escapeHtml(lista)}.</p>`];
  if (contraste.juzga) {
    const dias = `días ${contraste.dias.join(", ")}`;
    const verbo = ingreso ? "suele llegar" : "se suele cargar";
    const frase = fiable.nivel === "alta" && contraste.lectura !== "en línea" ? `El día previsto cae a dos días o menos de lo habitual (${dias}).`
      : contraste.lectura === "prudente"
      ? `El día previsto es prudente: lo cuenta ${ingreso ? "más tarde" : "antes"} de lo que ${verbo} (${dias}).`
      : contraste.lectura === "optimista"
        ? `Conviene revisarlo: la previsión lo cuenta ${ingreso ? "antes" : "más tarde"} de lo que ${verbo} (${dias}).`
        : `El día previsto cae dentro de lo habitual (${dias}).`;
    lineas.push(`<p>${escapeHtml(frase)}</p>`);
    if (contraste.fuera) {
      const pct = Math.round(Math.abs(contraste.desvio) * 100);
      lineas.push(`<p>${escapeHtml(`El importe previsto se aparta un ${pct} % de lo habitual (unos ${money(contraste.mediana)}). Se ajusta en «¿Me fío?» › «Ajustar 12 meses».`)}</p>`);
    }
  }
  return lineas.join("");
}

function previsionV2AgendaPropuestoTexto(dias, propuesto) {
  if (!propuesto) return dias.length ? "Con un solo movimiento no se propone día: pon el que sepas." : "Sin movimientos de esta partida con los que proponer un día: pon el que sepas.";
  return `Propuesto el ${propuesto}, ${dias[0] === dias[dias.length - 1] ? "el día" : "el del medio"} de sus últimos movimientos.`;
}

/**
 * N170 (16/12/2026; para todos y plegado desde el 26/12, con el «sí» del hogar): fijar el día de cargo desde la propia línea de la Agenda. Para una salida con día estimado cuya partida se reconoce: propone el día
 * de sus últimos movimientos reales (la mediana) y enseña «Qué pasará con el suelo» ANTES de guardar. Es el mismo día de cargo de Plan › Partidas y el
 * mismo flujo de «Usar el día N» (N128): vista previa, freno en rojo, Aplicar y Cancelar; se deshace en Plan › Partidas. Nada se guarda sin pulsar «Aplicar».
 */
function previsionV2AgendaFijarDiaHtml(item, historia) {
  // Guardar lo hace el flujo de «Usar el día N» (previsionV2ContrasteClick), no la Agenda.
  if (item.kind !== "outflow" || item.certeza !== "probable" || !historia.serie) return "";
  const antes = Number(item.date.slice(8, 10));
  const pendiente = previsionV2DiaPendiente;
  const caja = (estado, html) => `${globalThis.document?.documentElement?.dataset?.tabler === "1" ? '<p class="e19-eyebrow">Toda la serie en Plan</p>' : ""}
        <details class="agenda-fecha" data-agenda-fijar="${estado}"${estado === "vista" ? " open" : ""}><summary>Fijar el día · Todos los meses</summary>${html}</details>`;
  if (pendiente && pendiente.origen === "agenda" && pendiente.key === historia.serie) return caja("vista", previsionV2CargoDiaVistaHtml("agenda", antes));
  const dias = historia.reales.map((r) => Number(r.date.slice(8, 10))).sort((a, b) => a - b);
  const propuesto = dias.length >= 2 ? dias[Math.floor(dias.length / 2)] : 0;
  const campo = `prevV2AgendaDia${escapeHtml(item.id).replace(/[^A-Za-z0-9_-]/g, "")}`;
  return caja("pedir", `
      <label for="${campo}">Día del mes, del 1 al 31</label>
      <input type="number" id="${campo}" min="1" max="31" inputmode="numeric" value="${propuesto || ""}" aria-describedby="${campo}Nota" data-agenda-fijar-dia />
      <button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-agenda-dia-pedir="${escapeHtml(historia.serie)}" data-label="${escapeHtml(item.label)}" data-antes="${antes}">Ver qué pasaría</button>
      <p class="e19-kpi-note" id="${campo}Nota">${previsionV2AgendaPropuestoTexto(dias, propuesto)} Verás el efecto en el suelo antes de guardar.</p>`);
}

function agendaFechaHabilitada() {
  return globalThis.document?.documentElement?.dataset?.tema === "v2"
    && typeof answerOcurrencia === "function" && typeof loadOcurrenciaFechas === "function";
}

function agendaFechaEditor(item, today) {
  if (!agendaFechaHabilitada() || !item.serie) return "";
  const estado = ocurrenciaEstado(item);
  if (!["previsto", "movido"].includes(estado.id)) return `<p>${escapeHtml(estado.texto)}</p>`;
  const mes = /^\d{4}-\d{2}$/.test(String(item.mes || "")) ? item.mes : item.date.slice(0, 7);
  const primero = mes + "-01";
  const desde = today.slice(0, 7) > mes ? llegaraTardeSuma(today, 1) : today > primero ? today : primero; // en el mes siguiente, desde mañana
  const fin = globalThis.FinanceCanonicalOcurrencias.limiteLlegaraTarde(mes); // PV-1: hasta el 10 del mes siguiente, como «Llegará tarde»
  return `<details class="agenda-fecha" data-fecha-item="${escapeHtml(item.id)}" data-serie-fecha="${escapeHtml(item.serie)}" data-fecha-base="${escapeHtml(item.date)}" data-mes-fecha="${escapeHtml(mes)}">
    <summary>Mover fecha · Solo esta vez</summary>
    <p>Al confirmar, solo cambia este movimiento de este mes. Los demás meses mantienen la fecha del plan. Puedes elegir hasta el ${escapeHtml(displayShortDate(fin))}: aunque pase de mes, sigue contando en ${escapeHtml(agendaRegistrarMesTexto(mes))}.</p>
    <label>Nueva fecha <input type="date" min="${desde}" max="${fin}" value="${item.date}"></label>
    ${estado.id === "movido" ? '<button type="button" class="e19-btn e19-btn-secondary" data-fecha-accion="volver">Volver a la fecha del plan</button>' : ""}
    <p role="status"></p>
    <button type="button" class="e19-btn e19-btn-secondary" data-fecha-accion="cancelar">Cancelar</button>
    <button type="button" class="e19-btn e19-btn-primary" data-fecha-accion="ver">Revisar cambio</button>
  </details>`;
}

function agendaFechaLibro() {
  const filas = globalThis.FinanceCanonicalOcurrencias.fechasVigentes(loadOcurrenciaFechas(), isoLocalDate(new Date())).map(({ serie, date, mes }) => {
    const row = rowForSeriesKey(serie);
    if (!row || ocurrenciaEstado({ serie, date, mes, kind: row.kind }).id !== "movido") return "";
    return `<li data-serie-fecha="${escapeHtml(serie)}" data-fecha-base="${escapeHtml(date)}" data-mes-fecha="${escapeHtml(mes)}">
      <strong>${escapeHtml(row.label)}</strong> · ${escapeHtml(displayShortDate(date))}
      <button type="button" class="e19-btn e19-btn-secondary" data-fecha-accion="volver">Volver a la fecha del plan</button>
      <p role="status"></p></li>`;
  }).filter(Boolean);
  return `<details class="agenda-fecha agenda-fecha-libro"${filas.length ? "" : " hidden"}><summary>Ajustes de fecha activos (${filas.length})</summary>
    <p>${filas.length ? "Último ajuste por partida y mes, incluidos los que quedan fuera de los filtros." : "No tienes cambios de fecha activos."}</p>
    ${filas.length ? `<ul>${filas.join("")}</ul>` : ""}</details>${typeof agendaImporteLibroHtml === "function" ? agendaImporteLibroHtml() : ""}`;
}

/**
 * Qué avisar al mover la fecha: el total contra el suelo y la cuenta corriente contra su mínimo (la reserva operativa de Ajustes; sin ella no se mira).
 * Solo se miran los días que cambian, entre la fecha de antes y la nueva (el último cierra igual y no cuenta): comparar el punto más bajo de los 12 meses callaba un hueco cercano si más
 * adelante había otro peor. Avisa si lo más bajo de ese tramo empeora y queda por debajo; menos de 1 € no, porque las cifras van sin céntimos.
 */
function agendaFechaBajoSuelo({ serie, kind, from, to }) {
  const rows = llegaraTardeFilas();
  const today = isoLocalDate(new Date());
  const tipo = kind === "income" ? "income" : "outflow";
  const evento = rows.find((row) => row.date === from)?.events?.find((e) => e.serie === serie && e.kind === tipo);
  if (!evento) return "";
  const [desde, hasta] = from < to ? [from, to] : [to, from];
  const medir = (filas) => previsionV2VistaMedir(filas.filter((row) => row.date >= desde && row.date < hasta), today);
  const antes = medir(rows);
  const despues = medir(globalThis.FinanceCanonicalOcurrencias.desplazarSerie(rows, { from, to, amount: evento.amount, kind: tipo, accountId: evento.accountId }));
  if (!antes || !despues) return "";
  const oculto = globalThis.FinanceOcultarCifras?.activo?.(); // con el ojo, sin cifras
  const frase = (sujeto, cual, minimo, a, d) => {
    if (minimo - d.low < 1 || d.low >= a.low - 1) return "";
    return oculto ? `${sujeto} por debajo de ${cual}.` : `${sujeto} ${money(minimo - d.low)} por debajo de ${cual} de ${money(minimo)} el ${previsionV2Fecha(d.lowDate, today)}.`;
  };
  const suelo = globalThis.FinanceCanonicalHomeMargin?.normalizeFloor(state?.liquidityFloor) ?? 0;
  const minimoCuenta = previsionV2SueloCuenta();
  return [
    frase("Quedaría", "vuestro suelo", suelo, antes, despues),
    minimoCuenta && antes.check && despues.check ? frase("La cuenta corriente quedaría", "su mínimo", minimoCuenta, antes.check, despues.check) : "",
  ].filter(Boolean).join(" ");
}

function agendaFechaReiniciar(caja) {
  const boton = caja.querySelector('[data-fecha-accion="ver"]');
  delete boton.dataset.revisada;
  boton.textContent = "Revisar cambio";
  const volver = caja.querySelector('[data-fecha-accion="volver"]');
  if (volver) { delete volver.dataset.revisada; volver.textContent = "Volver a la fecha del plan"; }
  caja.querySelector('[role="status"]').textContent = "";
}

function agendaFechaClick(boton) {
  const caja = boton.closest("[data-serie-fecha]");
  const { serieFecha: serie, fechaBase: date, fechaItem, mesFecha: mes } = caja.dataset;
  const aviso = caja.querySelector('[role="status"]');
  const campo = caja.querySelector("input");
  const accion = boton.dataset.fechaAccion;
  if (accion === "cancelar") {
    campo.value = date;
    agendaFechaReiniciar(caja);
    caja.open = false;
    caja.querySelector("summary").focus();
    return;
  }
  const volver = accion === "volver";
  const row = rowForSeriesKey(serie);
  const item = volver ? { serie, date, mes, kind: row?.kind, label: row?.label }
    : previsionV2AgendaDatos()?.datos.items.find((i) => i.id === fechaItem && i.serie === serie && i.date === date);
  if (!row || !item || (volver && ocurrenciaEstado(item).date !== date)) {
    aviso.textContent = "El movimiento ha cambiado. Vuelve a abrir la Agenda.";
    return;
  }
  const fecha = campo?.value;
  const margen = globalThis.FinanceCanonicalOcurrencias.margenAgenda(mes, fecha);
  if (!volver) {
    const check = globalThis.FinanceCanonicalOcurrencias.validarMovimiento({ kind: item.kind, from: date, to: fecha, today: isoLocalDate(new Date()), mes, margen });
    if (!check.ok || !campo.validity.valid) {
      agendaFechaReiniciar(caja);
      aviso.textContent = ({ igual: "Elige un día diferente.", pasado: margen ? "Elige un día a partir de mañana." : "Elige hoy o un día posterior.", "otro-mes": "Elige un día de su mes o de los diez primeros del siguiente.", "mas-alla-del-10": `Como mucho, el ${displayShortDate(check.limite)}.` })[check.motivo] || "Indica una fecha válida.";
      campo.focus();
      return;
    }
    if (boton.dataset.revisada !== fecha) {
      aviso.textContent = `${item.label} · Del ${displayShortDate(date)} al ${displayShortDate(fecha)}. ${check.adelanto ? "Adelantas un cobro. El dinero podría llegar más tarde de lo previsto." : "Solo cambia esta fecha."}${check.otroMes ? ` Sigue contando en ${agendaRegistrarMesTexto(mes)}.` : ""} ${globalThis.FinanceOcultarCifras?.activo?.() ? "" : llegaraTardeMinimoTexto({ seriesKey: serie, kind: item.kind, expectedDate: date }, fecha, isoLocalDate(new Date()))}`;
      const bajo = agendaFechaBajoSuelo({ serie, kind: item.kind, from: date, to: fecha });
      if (bajo) { // en su propia línea: dentro del párrafo se perdía
        const linea = document.createElement("strong");
        linea.className = "agenda-fecha-bajo";
        linea.textContent = bajo;
        aviso.append(" ", linea);
      }
      boton.dataset.revisada = fecha;
      boton.textContent = !bajo ? "Confirmar cambio" : bajo.startsWith("La cuenta") ? "Confirmar aunque baje del mínimo" : "Confirmar aunque baje del suelo";
      return;
    }
  }
  const original = volver ? globalThis.FinanceCanonicalOcurrencias.fechaMovida(loadOcurrenciaFechas(), serie, mes)?.from : "";
  if (original && original < isoLocalDate(new Date()) && !boton.dataset.revisada) {
    boton.dataset.revisada = "si";
    boton.textContent = "Volver de todos modos";
    aviso.textContent = `La fecha del plan era el ${displayShortDate(original)} y ya ha pasado. Si vuelves a ella, la previsión puede dejar de contar este movimiento aunque no haya llegado.`;
    return;
  }
  // «Deshacer», en el aviso, devuelve el foco a la línea del movimiento, como en «Registrar».
  const resultado = answerOcurrencia({ item, respuesta: volver ? "deshacer" : "mover", fecha, margen, alDeshacer: () => agendaRegistrarEnfocar(`${serie}|${mes}`) });
  if (!resultado.ok) {
    aviso.textContent = resultado.motivo === "solo-lectura" ? "Estás en solo lectura desde Laboratorio: no se ha guardado nada." : "No se pudo actualizar la partida. Revisa la fecha y vuelve a intentarlo.";
    return;
  }
  globalThis.FinanceMedidor?.anotar("agenda", "accion");
  const libro = qs("planPrevisionV2")?.querySelector(".agenda-fecha-libro");
  if (libro) {
    libro.hidden = false; // al volver a la fecha del plan puede quedar vacía: aquí se ve que ya no hay ninguna
    libro.open = true;
    libro.querySelector("summary").focus();
  }
}

// PV-1: lo que se puede hacer con un solo movimiento, junto. El importe llega con views/agenda-hoja.js (agendaHojaCargar).
function agendaHojaHtml(item, today) {
  if (!agendaFechaHabilitada() || !item.serie) return "";
  return `<section data-agenda-hoja aria-label="Cambiar solo ${escapeHtml(item.label)} de ${escapeHtml(agendaRegistrarMesTexto(agendaRegistrarMes(item)))}">
      <p class="e19-eyebrow">Solo esta vez · ${escapeHtml(agendaRegistrarMesTexto(agendaRegistrarMes(item)))}</p>
      ${agendaFechaEditor(item, today)}
      ${typeof agendaImporteHtml === "function" ? agendaImporteHtml(item) : `<p data-hoja-importe="${escapeHtml(item.id)}"></p>`}
      ${agendaRegistrarHtml(item)}
    </section>`;
}

function agendaHojaCargar() {
  loadChunkSrc("views/agenda-hoja.js?v=20261226uso").then(() => attachAgendaHoja(qs("planPrevisionV2"))).catch(() => {}); // sin él, lo demás sigue igual; se reintenta al repintar
}

function previsionV2AgendaItemHtml(item, index, { today, floor, mismoDia }) {
  const abierta = previsionV2Agenda.abierta === item.id;
  const cuenta = item.accountId === "checking" ? "Corriente" : item.accountId === "savings" ? "Ahorro" : "";
  const ingreso = item.kind === "income";
  const historia = previsionV2AgendaHistoria(item, today);
  const detalleId = `prevV2AgendaDetalle${index}`;
  const certeza = item.certeza === "cierto" ? "● día conocido" : "◐ día estimado";
  // N167 (para todos desde el 26/12/2026): cuántos de los últimos reales cayeron cerca del día previsto. Es una lectura aproximada, no el acierto histórico.
  const { fiable } = historia;
  const fijarDia = previsionV2AgendaFijarDiaHtml(item, historia);
  const fiabilidadTexto = fiable?.juzga ? ` · ${fiable.texto} últimos cerca de ese día` : "";
  const aviso = `${previsionV2AgendaDiaDestino && item.date === previsionV2AgendaDiaDestino ? " · el día del gráfico" : ""}${item.cruzaSuelo ? " · queda por debajo del suelo" : ""}${previsionV2AgendaRevisar(historia) ? " · conviene revisarlo" : ""}`;
  const margen = item.saldoDespues - floor;
  const margenTexto = `${money(Math.abs(Math.round(margen)))} ${margen < 0 ? "por debajo del suelo" : "sobre el suelo"}`;
  const enGrafico = previsionV2Ultimo?.puntos?.some((row) => row.date === item.date); // el panel del día solo fija días pintados
  const acciones = [
    enGrafico ? `<button type="button" class="hoy-v2-link" data-prevision-v2-agenda-dia="${escapeHtml(item.date)}">Ver ese día en el gráfico</button>` : "",
    !ingreso && item.certeza === "probable" && !fijarDia
      ? `<button type="button" class="hoy-v2-link" data-prevision-v2-nav="planificacion-partidas" aria-label="¿Sabes el día de ${escapeHtml(item.label)}? Ponlo en su partida">¿Sabes el día? Ponlo en su partida</button>`
      : `<button type="button" class="hoy-v2-link" data-prevision-v2-nav="planificacion-partidas">Abrir Plan › Partidas</button>`,
  ].filter(Boolean).join(" · ");
  const resaltado = Boolean(previsionV2AgendaDiaDestino) && item.date === previsionV2AgendaDiaDestino;
  return `<li class="prev-v2-agenda-item${item.bajoSuelo ? " is-bajo" : ""}${resaltado ? " is-dia" : ""}"${resaltado ? " data-agenda-dia-resaltado" : ""}>
      <button type="button" class="prev-v2-agenda-linea" data-prevision-v2-agenda-item="${escapeHtml(item.id)}" aria-expanded="${abierta}" aria-controls="${detalleId}">
        <span class="prev-v2-agenda-dia">${mismoDia ? "" : escapeHtml(previsionV2AgendaDia(item.date, today))}</span>
        <span class="prev-v2-agenda-que">${escapeHtml(item.label)}<small${fiable?.juzga ? ` data-fiabilidad="${escapeHtml(fiable.nivel)}"` : ""}>${escapeHtml(certeza + fiabilidadTexto + aviso)}</small></span>
        <span class="prev-v2-agenda-cifras"><strong class="prev-v2-agenda-importe${ingreso ? " is-pos" : ""}">${ingreso ? "+" : "−"}${escapeHtml(money(item.amount))}</strong><small>saldo ${escapeHtml(previsionV2Saldo(item.saldoDespues, item.date, today))}</small></span>
      </button>
      <div class="prev-v2-agenda-detalle" id="${detalleId}"${abierta ? "" : " hidden"}>
        ${agendaFechaHabilitada() && cuenta ? `<p class="agenda-cuenta-plan"><strong>Cuenta del plan · ${cuenta}</strong> Categoría de la previsión, sin identificar la cuenta bancaria.</p>` : ""}
        <p><strong>Por qué ese día:</strong> ${escapeHtml(item.porQue)}.</p>
        ${previsionV2AgendaHistoriaHtml(item, historia, today)}
        ${previsionV2AgendaNaturalezaHtml(historia.naturaleza)}
        ${agendaHojaHtml(item, today)}
        ${fijarDia}
        ${historia.serie && historia.reales.length === 1 ? `<p class="e19-kpi-note" data-agenda-fiabilidad-nada>Aún no hay con qué comparar la fecha: hacen falta al menos dos movimientos reales de esta partida.</p>` : ""}
        <p><strong>Después:</strong> saldo ${escapeHtml(previsionV2Saldo(item.saldoDespues, item.date, today))}, ${escapeHtml(margenTexto)}.</p>
        <p class="e19-kpi-note">${acciones}</p>
        <p class="e19-kpi-note">${agendaFechaHabilitada() ? `Para cambiar ${fijarDia ? "el importe" : "la fecha o el importe"} de todos los meses, abre su partida.` : "En prueba: la fecha y el importe se cambian, de momento, en su partida (Plan › Partidas)."}</p>
      </div>
    </li>`;
}

function previsionV2AgendaListaHtml() {
  previsionV2AgendaCandidatosCache = new Map(); // el plan puede haber cambiado desde el último pintado
  const d = previsionV2AgendaDatos();
  if (!d) return "";
  const { O, datos, filtrados, today, floor } = d;
  if (!datos.items.length) {
    return `<p class="e19-kpi-note">Ningún cobro ni pago con día en los próximos ${datos.dias} días${datos.variableTotal >= 1 ? `; solo el gasto del día a día, unos ${escapeHtml(money(Math.round(datos.variableTotal)))}` : ""}.</p>`;
  }
  if (!filtrados.length) {
    return `<p class="e19-kpi-note">Nada con estos filtros en ${datos.dias} días. <button type="button" class="hoy-v2-link" data-prevision-v2-agenda-limpiar>Quitar los filtros</button></p>`;
  }
  const modo = O.modoPara(datos.dias);
  const variablePorSemana = new Map(datos.variable.map((v) => [v.semana, v.amount]));
  const conVariable = modo === "semana" && previsionV2Agenda.tipo !== "cobros" && !previsionV2Agenda.revisar && !previsionV2Agenda.busca.trim() && !previsionV2Agenda.grandes;
  let pintadas = 0;
  let index = 0;
  // N145: el día elegido; si ese día no mueve nada con día fijo (el punto más bajo suele ser el día siguiente a un pago), se señala lo último de antes.
  const resalta = previsionV2Agenda.resalta;
  const fechas = filtrados.map((item) => item.date);
  const ultimoDelDia = resalta ? fechas.lastIndexOf(resalta) : -1;
  const diaPrevio = resalta && ultimoDelDia < 0 ? fechas.filter((f) => f < resalta).pop() || "" : "";
  previsionV2AgendaDiaDestino = ultimoDelDia >= 0 ? resalta : diaPrevio;
  const ultimoDestino = previsionV2AgendaDiaDestino ? fechas.lastIndexOf(previsionV2AgendaDiaDestino) : -1;
  const tope = Math.max(PREVISION_V2_AGENDA_MAX, ultimoDestino + 1); // el día señalado siempre se pinta, aunque pase de las 60 líneas
  const nadaEseDia = !resalta || ultimoDelDia >= 0 ? "" : diaPrevio
    ? `<p class="e19-kpi-note" data-agenda-dia-nada>El ${escapeHtml(previsionV2Fecha(resalta, today))} no hay cobros ni pagos con día fijo: el saldo solo baja por el gasto del día a día. Lo último que se movió fue el ${escapeHtml(previsionV2Fecha(diaPrevio, today))} (señalado).</p>`
    : `<p class="e19-kpi-note" data-agenda-dia-nada>Nada previsto con día fijo hasta el ${escapeHtml(previsionV2Fecha(resalta, today))}: el saldo solo se mueve por el gasto del día a día.</p>`;
  const bloques = nadaEseDia + O.agrupar(filtrados, modo).map((grupo) => {
    const visibles = grupo.items.slice(0, Math.max(0, tope - pintadas));
    pintadas += visibles.length;
    if (!visibles.length) return "";
    const titulo = previsionV2AgendaGrupoTitulo(grupo.clave, modo, today);
    const variable = conVariable ? variablePorSemana.get(grupo.clave) : 0;
    return `<div class="prev-v2-agenda-grupo">
      <p class="prev-v2-viene-semana-titulo"><span>${escapeHtml(titulo)}</span><strong class="prev-v2-viene-importe${grupo.neto >= 0 ? " is-pos" : ""}">${escapeHtml(previsionV2ConSigno(grupo.neto))}</strong></p>
      <ul class="prev-v2-agenda-lista-items" aria-label="${escapeHtml(titulo)}">${visibles.map((item, at) => previsionV2AgendaItemHtml(item, index++, { today, floor, mismoDia: at > 0 && visibles[at - 1].date === item.date })).join("")}</ul>
      ${variable >= 1 ? `<p class="e19-kpi-note prev-v2-agenda-variable">Y el gasto del día a día, unos ${escapeHtml(money(Math.round(variable)))} esa semana (sin día fijo).</p>` : ""}
    </div>`;
  }).join("");
  const resto = filtrados.length - pintadas;
  return `${bloques}${resto > 0 ? `<p class="e19-kpi-note">Y ${resto} más: afinad con los filtros o la búsqueda.</p>` : ""}`;
}

/**
 * N96 (15/12/2026, con ?v3=1): las metas con fecha que caen en la ventana de la Agenda, como HITOS aparte. No son salidas
 * de caja (el dinero de una meta ya se ahorró o no): no suman en «entra/sale» ni cambian ningún «saldo después». Solo lee.
 */
/**
 * N168 (16/12/2026): la frase «En los próximos N días entran X y salen Y…» de la Agenda, sacada a una función para que Hoy diga lo
 * mismo con las mismas palabras. Con ?v3=1 añade la confianza de «¿Me fío?» (la misma insignia, no otro cálculo): si es baja, empieza
 * por «Aún no lo sabemos con seguridad:»; si no, la cierra con «Confianza media.». Sin la bandera, es la frase de siempre. Solo lee.
 */
function previsionV2VeredictoFrase(datos, { today, rows }) {
  const variable = datos.variableTotal >= 1 ? `, más unos ${money(Math.round(datos.variableTotal))} del día a día` : "";
  const justo = datos.masJusto
    ? ` El momento más justo, el ${previsionV2Fecha(datos.masJusto.date, today)}: ${money(Math.abs(Math.round(datos.masJusto.margen)))} ${datos.masJusto.margen < 0 ? "por debajo del suelo" : "sobre el suelo"}.`
    : "";
  const base = `En los próximos ${datos.dias === 365 ? "12 meses" : `${datos.dias} días`} entran ${money(datos.entra)} y salen ${money(datos.sale)}${variable}.${justo}`;
  if (!previsionV2V3()) return base;
  const tramo = (rows || []).filter((row) => row.date >= today && Number.isFinite(Number(row.total)));
  const confianza = tramo.length ? previsionV2Confianza(tramo, today) : null;
  if (!confianza) return base;
  return confianza.level === "baja" ? `Aún no lo sabemos con seguridad: ${base.charAt(0).toLowerCase()}${base.slice(1)}` : `${base} Confianza ${confianza.level}.`;
}

/** N168: lo mismo, calculado desde las filas del motor (para Hoy). Devuelve "" si no hay datos o falta algo por cargar. */
function previsionV2VeredictoHoy({ rows, today, floor, dias = 30 }) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!O || !previsionV2V3() || !Array.isArray(rows) || !rows.length) return "";
  const datos = O.build(rows, { today, dias, floor });
  if (!datos.items.length && !datos.masJusto) return "";
  return previsionV2VeredictoFrase(datos, { today, rows });
}

/**
 * N164 (16/12/2026, solo con ?v3=1): «Por revisar», lo que la previsión no sabe del todo, en una lista de 5 filas como máximo por lo que
 * pesa (canonical-ocurrencias.js · porRevisar). No resuelve nada: cada fila lleva a donde se resuelve. No retira de momento ni la nota
 * «La previsión no cuenta X €» ni los Esperados de Hoy: se miden las dos cosas juntas antes de plegar ninguna.
 */
function previsionV2PorRevisarHtml({ rows, today, floor }) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!previsionV2V3() || typeof O?.porRevisar !== "function") return "";
  let esperados = [];
  let adelantos = null;
  try { esperados = typeof expectedMovementsResult === "function" ? expectedMovementsResult()?.items || [] : []; } catch { esperados = []; }
  try { adelantos = typeof adelantosPrevision === "function" ? adelantosPrevision() : null; } catch { adelantos = null; }
  const datos = O.build(rows, { today, dias: 90, floor });
  // PV-3: lo que el hogar ya respondió desde la Agenda (llegó, no llegará este mes) no se vuelve a listar como duda; lo movido ya es fecha segura y sale solo.
  const sinResolver = datos.items.filter((item) => item.certeza !== "probable" || !["llego", "no-llegara"].includes(ocurrenciaEstado(item).id));
  const r = O.porRevisar({ items: sinResolver, esperados, adelantos, max: 5 });
  if (!r.total) return `<p class="e19-kpi-note prev-v2-revisar-vacio" data-prevision-revisar-vacio>La previsión no tiene dudas pendientes.</p>`;
  const filas = r.filas.map((fila) => `<li class="prev-v2-revisar-fila" data-revisar-tipo="${escapeHtml(fila.tipo)}">
      <span class="prev-v2-agenda-que">${escapeHtml(fila.titulo)}<small>${escapeHtml(fila.detalle)}</small></span>
      <strong class="prev-v2-agenda-importe">${escapeHtml(money(Math.round(fila.importe)))}</strong>
      <button type="button" class="hoy-v2-link" data-prevision-v2-nav="${escapeHtml(fila.nav)}">${escapeHtml(fila.verbo)}</button>
    </li>`).join("");
  return `<section class="e19-card prev-v2-revisar" data-prevision-revisar aria-labelledby="prevV2RevisarTitulo">
    <p class="e19-eyebrow">En prueba · solo lectura</p>
    <p class="prev-v2-agenda-titulo" id="prevV2RevisarTitulo">Por revisar</p>
    <p class="e19-kpi-note">${r.total === 1 ? "Hay una cosa" : `Hay ${r.total} cosas`} que la previsión no sabe del todo${r.mas ? `; estas son las ${r.filas.length} que más pesan` : ""}.</p>
    <ul class="prev-v2-agenda-lista-items" aria-label="Por revisar">${filas}</ul>
    ${r.mas ? `<p class="e19-kpi-note">Y ${r.mas} más, de menos importe.</p>` : ""}
  </section>`;
}

function previsionV2AgendaMetasHtml({ O, datos, today }) {
  if (!previsionV2V3() || typeof O.metas !== "function") return "";
  const e15 = globalThis.FinanceCanonicalE15;
  let goals = [];
  try { goals = typeof p2State === "function" ? (p2State().goals || []) : []; } catch { goals = []; }
  const lista = O.metas(goals.filter((goal) => goal?.type !== "emergency").map((goal) => (e15 ? e15.normalizeGoal(goal) : goal)), { today, dias: datos.dias });
  if (!lista.length) return "";
  const filas = lista.map((meta) => `<li class="prev-v2-agenda-meta${meta.vencida ? " is-vencida" : ""}" data-agenda-meta="${escapeHtml(meta.id)}">
      <span class="prev-v2-agenda-dia">${escapeHtml(previsionV2AgendaDia(meta.fecha, today))}</span>
      <span class="prev-v2-agenda-que">${escapeHtml(meta.nombre)}<small>${meta.vencida ? "la fecha ya pasó · " : ""}ahorrado ${escapeHtml(money(Math.round(meta.saved)))} de ${escapeHtml(money(Math.round(meta.target)))} (${meta.pct} %)</small></span>
      <span class="prev-v2-agenda-cifras"><strong>faltan ${escapeHtml(money(Math.round(meta.falta)))}</strong></span>
    </li>`).join("");
  return `<div class="prev-v2-agenda-metas" data-agenda-metas>
    <p class="prev-v2-viene-semana-titulo"><span>Metas con fecha en este periodo</span></p>
    <ul class="prev-v2-agenda-lista-items" aria-label="Metas con fecha">${filas}</ul>
    <p class="e19-kpi-note">Son fechas objetivo, no pagos: no suman en lo que entra o sale ni cambian ningún saldo. <button type="button" class="hoy-v2-link" data-prevision-v2-agenda-metas-ir>Ver huchas</button></p>
  </div>`;
}

function previsionV2AgendaCierres(rows, datos, today) {
  if (!previsionV2V3() || globalThis.document?.documentElement?.dataset?.tabler !== "1") return "";
  const dias = rows.filter((row) => row.date >= today && row.date <= datos.hasta && Number.isFinite(row.total));
  if (!dias.length) return "";
  const fechasGrafico = new Set(previsionV2Ultimo?.puntos?.map((row) => row.date));
  const cierres = dias.map(({ date, total }) => {
    const fecha = escapeHtml(previsionV2Fecha(date, today));
    const saldo = escapeHtml(previsionV2Saldo(total, date, today));
    const dia = fechasGrafico.has(date)
      ? `<button type="button" class="hoy-v2-link" data-prevision-v2-agenda-dia="${escapeHtml(date)}" aria-label="Ver ${fecha} en el gráfico">${fecha} · Ver gráfico</button>`
      : fecha;
    return `<li><span>${dia}</span><strong>${saldo}</strong></li>`;
  }).join("");
  const tarjeta = (titulo, fila) => {
    const fecha = fila ? previsionV2Fecha(fila.date, today) : "Sin datos";
    const saldo = fila ? previsionV2Saldo(fila.total, fila.date, today) : "—";
    return `<div><dt>${titulo}</dt><dd>${escapeHtml(saldo)}<small>${escapeHtml(fecha)}</small></dd></div>`;
  };
  return `<dl class="agenda-saldos" aria-label="Saldos del plan antes de filtrar">
    ${tarjeta("Cierre de hoy", dias.find((dia) => dia.date === today))}
    ${tarjeta("Mínimo durante el día", datos.masJusto)}
    ${tarjeta("Último cierre disponible", dias.at(-1))}
  </dl>
  <p class="e19-kpi-note">El mínimo incluye los saldos entre movimientos de todo el periodo, aunque ese día cierre con más dinero.</p>
  <details class="agenda-cierres">
    <summary>Saldos al cierre de cada día</summary>
    <p class="e19-kpi-note">Incluyen todo el plan, incluso los días sin movimientos fijos. Los filtros de la lista no cambian estos saldos.</p>
    <ul tabindex="0" aria-label="Cierres previstos del plan">${cierres}</ul>
  </details>`;
}

// En el móvil, los filtros van plegados para que los primeros pagos se vean al entrar; en pantallas anchas, siempre a la vista. Un filtro puesto no se esconde.
let agendaFiltrosElegido = null; // lo que haya abierto o cerrado el hogar, hasta recargar
const agendaFiltrosPuestos = () => previsionV2Agenda.tipo !== "todo" || previsionV2Agenda.revisar || previsionV2Agenda.grandes || Boolean(previsionV2Agenda.busca);
const agendaFiltrosAncho = () => globalThis.matchMedia?.("(min-width: 641px)")?.matches !== false;
const agendaFiltrosResumen = () => `Filtrar y buscar${agendaFiltrosPuestos() ? " · con filtro" : ""}`;
const agendaFiltrosAbiertos = () => agendaFiltrosAncho() || (agendaFiltrosElegido ?? agendaFiltrosPuestos());

function previsionV2AgendaHtml({ rows, today, floor }) {
  previsionV2AgendaUltimo = { rows, today, floor };
  if (agendaFechaHabilitada()) agendaHojaCargar();
  const d = previsionV2AgendaDatos();
  if (!d) return "";
  const { O, datos } = d;
  const frase = previsionV2VeredictoFrase(datos, { today, rows });
  const segmento = (titulo, id, opciones, actual, attr) => `<div class="prev-v2-opcion"><span class="prev-v2-comparar-titulo" id="${id}">${titulo}</span><div class="registrar-mes-filters" role="group" aria-labelledby="${id}">${opciones
    .map(([valor, texto]) => `<button type="button" class="registrar-mes-filter${String(valor) === String(actual) ? " is-active" : ""}" data-prevision-v2-agenda-${attr}="${valor}" aria-pressed="${String(valor) === String(actual)}">${escapeHtml(texto)}</button>`)
    .join("")}</div></div>`;
  const ventanas = segmento("Ventana", "prevV2AgendaVentana", O.VENTANAS.map((n) => [n, n === 365 ? "12 meses" : `${n} días`]), previsionV2Agenda.dias, "dias");
  const tipos = segmento("Qué", "prevV2AgendaTipo", [["todo", "Todo"], ["cobros", "Cobros"], ["pagos", "Pagos"]], previsionV2Agenda.tipo, "tipo");
  const estimados = datos.items.filter((item) => item.certeza === "probable").length;
  const interruptor = (attr, activo, texto) => `<button type="button" class="registrar-mes-filter${activo ? " is-active" : ""}" data-prevision-v2-agenda-${attr} aria-pressed="${activo}">${escapeHtml(texto)}</button>`;
  const filtros = `<div class="prev-v2-opcion"><span class="prev-v2-comparar-titulo" id="prevV2AgendaFiltros">Solo</span><div class="registrar-mes-filters" role="group" aria-labelledby="prevV2AgendaFiltros">${interruptor("revisar", previsionV2Agenda.revisar, `Día estimado (${estimados})`)}${interruptor("grandes", previsionV2Agenda.grandes, `Desde ${money(previsionV2Umbral())}`)}</div></div>`;
  const busca = `<div class="prev-v2-agenda-busca"><label for="prevV2AgendaBusca">Buscar por nombre</label><input type="search" id="prevV2AgendaBusca" data-prevision-v2-agenda-busca value="${escapeHtml(previsionV2Agenda.busca)}" autocomplete="off" /></div>`;
  return `<section class="e19-card prev-v2-agenda" aria-labelledby="prevV2AgendaTitulo">
    <p class="e19-eyebrow">${agendaFechaHabilitada() ? "Próximos cobros y pagos" : "Solo lectura"}</p>
    <p class="prev-v2-agenda-titulo" id="prevV2AgendaTitulo" tabindex="-1">Agenda de movimientos futuros</p>
    <p class="prev-v2-agenda-frase">${escapeHtml(frase)}</p>
    ${previsionV2AnclajeHtml(rows, datos.masJusto?.date || "", today, "el momento más justo")}
    ${previsionV2AgendaCierres(rows, datos, today)}
    ${agendaFechaHabilitada() ? agendaFechaLibro() : ""}
    <div class="prev-v2-agenda-controles">${ventanas}<details class="prev-v2-agenda-filtros" data-agenda-filtros${agendaFiltrosAbiertos() ? " open" : ""}><summary>${agendaFiltrosResumen()}</summary><div>${tipos}${filtros}${busca}</div></details></div>
    <div class="prev-v2-agenda-lista" aria-live="polite">${previsionV2AgendaListaHtml()}</div>
    ${previsionV2AgendaMetasHtml({ O, datos, today })}
    ${datos.traspasos ? `<p class="e19-kpi-note">${datos.traspasos === 1 ? "No sale un traspaso entre vuestras cuentas: no cambia" : `No salen ${datos.traspasos} traspasos entre vuestras cuentas: no cambian`} el total.</p>` : ""}
    <p class="e19-kpi-note">${agendaFechaHabilitada() ? "Al confirmar un ajuste individual, solo cambia ese movimiento de ese mes." : "Son las mismas cifras del gráfico: la agenda no cambia la previsión."} Tocad una línea para ver por qué ese día.</p>
  </section>`;
}

function previsionV2AgendaRepintaLista() {
  const lista = qs("planPrevisionV2")?.querySelector(".prev-v2-agenda-lista");
  if (lista) lista.innerHTML = previsionV2AgendaListaHtml();
}

/** Los toques de la Agenda; devuelve true si el clic era suyo. */
function previsionV2AgendaClick(event) {
  const fechaBoton = event.target.closest("[data-fecha-accion]");
  if (fechaBoton && agendaFechaHabilitada()) {
    agendaFechaClick(fechaBoton);
    return true;
  }
  const box = qs("planPrevisionV2");
  const repinta = (selector) => {
    globalThis.FinanceMedidor?.anotar("agenda", "accion");
    previsionV2Render();
    if (selector) qs("planPrevisionV2")?.querySelector(selector)?.focus();
  };
  const pedirDia = event.target.closest("[data-prevision-v2-agenda-dia-pedir]");
  if (pedirDia) {
    const dia = Number(pedirDia.closest("[data-agenda-fijar]")?.querySelector("[data-agenda-fijar-dia]")?.value);
    const nota = pedirDia.closest("[data-agenda-fijar]")?.querySelector(".e19-kpi-note");
    if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
      if (nota) nota.textContent = "Escribe un día del 1 al 31.";
      pedirDia.closest("[data-agenda-fijar]")?.querySelector("[data-agenda-fijar-dia]")?.focus();
      return true;
    }
    previsionV2Peligro().reiniciar();
    previsionV2ContrasteCache = { key: "", value: null };
    previsionV2DiaPendiente = { key: pedirDia.dataset.previsionV2AgendaDiaPedir, dia, antes: pedirDia.dataset.antes, label: pedirDia.dataset.label, origen: "agenda" };
    repinta(`${PREVISION_V2_AGENDA_ABIERTA} [data-prevision-v2-dia-aplicar]`);
    const vista = qs("planPrevisionV2")?.querySelector(`${PREVISION_V2_AGENDA_ABIERTA} [data-agenda-fijar="vista"]`);
    if (vista && !vista.querySelector("[data-prevision-v2-dia-aplicar]")) vista.querySelector("summary")?.focus(); // aún calculando, o sin cálculo: al título de la acción
    return true;
  }
  const dias = event.target.closest("[data-prevision-v2-agenda-dias]");
  if (dias) {
    previsionV2Agenda = { ...previsionV2Agenda, dias: Number(dias.dataset.previsionV2AgendaDias), abierta: "" };
    const selector = `[data-prevision-v2-agenda-dias="${dias.dataset.previsionV2AgendaDias}"]`;
    // Ensayo M0-c. Solo sustituir la Agenda si sigue vigente la misma proyección.
    const agenda = dias.closest(".prev-v2-agenda");
    const anterior = previsionV2AgendaUltimo;
    if (globalThis.mareaEnsayoSerie && anterior && agenda && box?.contains(agenda)) {
      const today = isoLocalDate(new Date());
      const origen = canonicalDailyEngineRuns.active?.rows;
      const floor = globalThis.FinanceCanonicalHomeMargin?.normalizeFloor(state?.liquidityFloor) ?? 0;
      if (origen && origen !== anterior.rows && anterior.today === today && anterior.floor === floor &&
          globalThis.mareaEnsayoSerie(origen, today) === anterior.rows) {
        const html = previsionV2AgendaHtml(anterior);
        if (html) {
          globalThis.FinanceMedidor?.anotar("agenda", "accion");
          agenda.outerHTML = html;
          box.querySelector(selector)?.focus();
          return true;
        }
      }
    }
    repinta(selector);
    return true;
  }
  const tipo = event.target.closest("[data-prevision-v2-agenda-tipo]");
  if (tipo) {
    previsionV2Agenda = { ...previsionV2Agenda, tipo: tipo.dataset.previsionV2AgendaTipo };
    repinta(`[data-prevision-v2-agenda-tipo="${tipo.dataset.previsionV2AgendaTipo}"]`);
    return true;
  }
  if (event.target.closest("[data-prevision-v2-agenda-revisar]")) {
    previsionV2Agenda = { ...previsionV2Agenda, revisar: !previsionV2Agenda.revisar };
    repinta("[data-prevision-v2-agenda-revisar]");
    return true;
  }
  if (event.target.closest("[data-prevision-v2-agenda-grandes]")) {
    previsionV2Agenda = { ...previsionV2Agenda, grandes: !previsionV2Agenda.grandes };
    repinta("[data-prevision-v2-agenda-grandes]");
    return true;
  }
  if (event.target.closest("[data-prevision-v2-agenda-limpiar]")) {
    previsionV2Agenda = { ...previsionV2Agenda, tipo: "todo", revisar: false, grandes: false, busca: "" };
    repinta(agendaFiltrosAbiertos() ? "#prevV2AgendaBusca" : "[data-agenda-filtros] > summary");
    return true;
  }
  const item = event.target.closest("[data-prevision-v2-agenda-item]");
  if (item) {
    const id = item.dataset.previsionV2AgendaItem;
    const abrir = previsionV2Agenda.abierta !== id;
    // Solo una abierta a la vez: se cierran las demás sin repintar (el foco se queda en la línea tocada).
    box?.querySelectorAll("[data-prevision-v2-agenda-item]").forEach((boton) => {
      const esta = boton === item && abrir;
      boton.setAttribute("aria-expanded", String(esta));
      const detalle = document.getElementById(boton.getAttribute("aria-controls"));
      if (detalle) detalle.hidden = !esta;
    });
    previsionV2Agenda = { ...previsionV2Agenda, abierta: abrir ? id : "" };
    if (abrir) globalThis.FinanceMedidor?.anotar("agenda", "accion");
    return true;
  }
  const aAgenda = event.target.closest("[data-prevision-v2-dia-agenda]");
  if (aAgenda && previsionV2AgendaActiva()) {
    const fecha = aAgenda.dataset.previsionV2DiaAgenda;
    const hasta = globalThis.FinanceCanonicalForecastContract?.daysBetween?.(previsionV2Ultimo?.today, fecha);
    const ventana = previsionV2AgendaVentanaPara(hasta);
    previsionV2Agenda = { ...previsionV2Agenda, dias: ventana, tipo: "todo", revisar: false, grandes: false, busca: "", abierta: "", resalta: fecha };
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    setPlanTab("agenda");
    previsionV2Render();
    const caja = qs("planPrevisionV2");
    const destino = caja?.querySelector("[data-agenda-dia-resaltado] .prev-v2-agenda-linea") || caja?.querySelector("[data-agenda-dia-nada]") || caja?.querySelector(".prev-v2-agenda");
    if (destino) {
      if (destino.tagName !== "BUTTON") destino.setAttribute("tabindex", "-1");
      destino.scrollIntoView({ block: "center" });
      destino.focus({ preventScroll: true });
    }
    return true;
  }
  const dia = event.target.closest("[data-prevision-v2-agenda-dia]");
  if (dia) {
    previsionV2Dia = { date: dia.dataset.previsionV2AgendaDia, fijado: true };
    setPlanTab("prevision"); // el gráfico está en la otra pestaña
    previsionV2PintaDia();
    if (box) previsionV2CursorAlDia(box);
    const grafico = box?.querySelector(".prev-v2-card");
    grafico?.scrollIntoView({ block: "start" });
    box?.querySelector('[data-ck-id="prevision-v2"] .ck-scrub')?.focus({ preventScroll: true });
    globalThis.FinanceMedidor?.anotar("agenda", "accion");
    return true;
  }
  return false;
}

/** Buscar repinta solo la lista: el campo conserva el foco y el cursor. */
function previsionV2AgendaInput(event) {
  const editor = event.target.closest?.("[data-fecha-item]");
  if (editor) return agendaFechaReiniciar(editor);
  const campo = event.target.closest?.("[data-prevision-v2-agenda-busca]");
  if (!campo) return;
  previsionV2Agenda = { ...previsionV2Agenda, busca: campo.value, abierta: "" };
  const resumen = campo.closest("[data-agenda-filtros]")?.querySelector("summary");
  if (resumen) resumen.textContent = agendaFiltrosResumen();
  previsionV2AgendaRepintaLista();
}

// ---- FX-51 · Con estos supuestos (PR-2, 9/11/2026) ----------------------------------------------------------------------
// Los supuestos generales del plan, vistos desde la Previsión: su valor y cuánto quitaría cada uno si sale peor (el mismo cálculo
// que Ajustes › Supuestos: canonical-forecast-contract.js assumptionImpacts, con la entrada de la línea del plan). El Euribor se
// prueba en «Comparar con»; se cambian en Ajustes. La rentabilidad de la cartera y la renta del local no están en el motor.

function previsionV2SupuestoValor(id, value) {
  const n = Number(value) || 0;
  const dec = (x, digits) => x.toLocaleString("es-ES", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (id.endsWith("Factor")) return `×${dec(n, 2)}`;
  return `${dec(n, Number.isInteger(n) ? 0 : 1)} % al año`;
}

function previsionV2Supuestos(rows, today) {
  const contract = globalThis.FinanceCanonicalForecastContract;
  const engine = globalThis.FinanceCanonicalEngine;
  if (!contract?.assumptionImpacts || !engine?.buildScenario || typeof canonicalEngineInput !== "function") return null;
  const key = `supuestos|${today.slice(0, 4)}`;
  const cached = previsionV2Cache.get(key);
  if (cached && cached.rows === rows) return cached.result;
  let result = null;
  try {
    const input = previsionV2Entrada();
    const fin = input.months?.at(-1)?.monthKey;
    const targets = [`${Number(today.slice(0, 4)) + 1}-12`, fin].filter((item, index, all) => item && all.indexOf(item) === index);
    result = contract.assumptionImpacts((entrada) => engine.buildScenario(entrada, null, { reason: "fx51-prevision" }), input, { targets });
  } catch {
    result = null;
  }
  previsionV2Cache.set(key, { rows, result });
  return result;
}

function previsionV2SupuestosHtml({ rows, today }) {
  const impactos = previsionV2Supuestos(rows, today);
  if (!impactos?.length) return "";
  const contract = globalThis.FinanceCanonicalForecastContract;
  const efecto = (effect) => {
    const amount = contract.roundDifference(Math.abs(effect.diff));
    const cuando = `a fin de ${effect.monthKey.slice(0, 4)}`;
    return amount === 0 ? `${cuando}, casi nada` : `${cuando}, ${money(amount)} ${effect.diff < 0 ? "menos" : "más"}`;
  };
  const items = impactos.map((impacto) => {
    const efectos = impacto.effects.filter((effect) => effect.diff !== null);
    const frase = efectos.length ? `Con ${impacto.phrase}: ${efectos.map(efecto).join("; ")} de liquidez.` : "";
    return `<li class="prev-v2-supuesto"><span>${escapeHtml(impacto.label)}</span><strong>${escapeHtml(previsionV2SupuestoValor(impacto.id, impacto.value))}</strong>${frase ? `<small>${escapeHtml(frase)}</small>` : ""}</li>`;
  }).join("");
  const mayor = impactos[0].effects.at(-1);
  const pesa = mayor && mayor.diff !== null && contract.roundDifference(Math.abs(mayor.diff)) > 0
    ? ` · el que más pesa: ${impactos[0].label.toLowerCase()} (${money(contract.roundDifference(Math.abs(mayor.diff)))} a fin de ${mayor.monthKey.slice(0, 4)})`
    : "";
  return `<details class="e19-card prev-v2-supuestos"${previsionV2SupuestosAbierto ? " open" : ""}>
    <summary>Con estos supuestos${escapeHtml(pesa)}</summary>
    <p class="e19-kpi-note">Cuánta liquidez quitaría cada supuesto si sale peor, recalculando el plan con el mismo motor. No cambia nada.</p>
    <ul class="prev-v2-supuestos-lista">${items}</ul>
    <p class="e19-kpi-note">El Euribor de la hipoteca se prueba en su revisión: <button type="button" class="hoy-v2-link" data-prevision-v2-ir-prueba="euribor">Comparar con el Euribor</button></p>
    <p class="e19-kpi-note"><button type="button" class="hoy-v2-link" data-prevision-v2-supuestos-ajustes>Cambiarlos en Ajustes</button></p>
  </details>`;
}

/**
 * FX-13: el conmutador del gráfico, «Total · Por cuenta», bajo el gráfico (al principio del bloque de «Comparar con»): encima, la fila de
 * controles bajaba el gráfico en el móvil, y dentro de la rejilla de la tarjeta descolocaba el panel del día.
 */
function previsionV2VistaHtml() {
  const vista = previsionV2Vista();
  return `<div class="registrar-mes-filters prev-v2-vista" role="group" aria-label="Qué pinta el gráfico">${[["total", "Total"], ["cuentas", "Por cuenta"]]
    .map(([id, texto]) => `<button type="button" class="registrar-mes-filter${id === vista ? " is-active" : ""}" data-prevision-v2-vista="${id}" aria-pressed="${id === vista}">${texto}</button>`)
    .join("")}</div>`;
}

/**
 * FX-13 · el traspaso sugerido (XPR-05; el PR-2 de XPR-07, traspasos). Solo cuando la cuenta corriente baja de su mínimo y el total
 * no baja del suelo (es cuestión de qué cuenta tiene el dinero) y el ahorro de ese día alcanza. Primero, si basta, traspasar menos al
 * ahorro el día de antes; si no, pasar del ahorro antes del día. Coste 0 €. Nunca mueve dinero (A11-4): lo hacéis en el banco.
 */
function previsionV2TraspasoHtml({ tramo, floor, today }) {
  const S = globalThis.FinanceCanonicalStressScenarios;
  if (!S?.checkingShortfall || !tramo?.length) return "";
  const cuenta = S.checkingShortfall(tramo, { today, to: tramo.at(-1).date, checkingFloor: previsionV2SueloCuenta() });
  const totalBaja = tramo.some((row) => Number(row.total) < floor);
  if (!cuenta?.crossDate || totalBaja || !cuenta.coveredBySavings) return "";
  const importe = money(previsionV2HaciaArriba(cuenta.gap));
  const dia = previsionV2Fecha(cuenta.crossDate, today);
  const opciones = [
    cuenta.sweep ? `<li><span>Traspasar unos ${escapeHtml(importe)} menos al ahorro el ${escapeHtml(previsionV2Fecha(cuenta.sweep.date, today))}${cuenta.sweep.label ? ` («${escapeHtml(cuenta.sweep.label)}»)` : ""}</span><strong>0 €</strong></li>` : "",
    `<li><span>Pasar unos ${escapeHtml(importe)} del ahorro a la cuenta corriente antes del ${escapeHtml(dia)}</span><strong>0 €</strong></li>`,
  ].join("");
  return `<section class="e19-card prev-v2-traspaso" aria-labelledby="prevV2TraspasoTitulo">
    <p class="prev-v2-traspaso-titulo" id="prevV2TraspasoTitulo"><strong>Para que la cuenta corriente no se quede corta el ${escapeHtml(dia)}</strong></p>
    <p class="e19-kpi-note">El total no baja del suelo: es cuestión de qué cuenta tiene el dinero. ${cuenta.sweep ? "Cualquiera de las dos vale" : "Basta con esto"}; ninguna cuesta nada.</p>
    <ul class="prev-v2-traspaso-opciones">${opciones}</ul>
    <p class="e19-kpi-note">La app no mueve dinero: el traspaso lo hacéis en el banco. <button type="button" class="hoy-v2-link" data-prevision-v2-vista="cuentas">Ver por cuenta</button></p>
  </section>`;
}

// ---------- FX-50 · «Hasta 2036», año a año ----------

/** La deuda viva y la de la hipoteca a fin de cada mes, con el mismo motor que la tabla de impacto (FX-20). Cacheada con las filas. */
function previsionV2DeudaMensual(liquidez) {
  const H = globalThis.FinanceCanonicalDebtHorizon;
  if (!H?.planDebt || typeof canonicalDebtContractRows !== "function" || !liquidez.length) return [];
  const contratos = canonicalDebtContractRows();
  const hipotecas = new Set(contratos.filter((contrato) => /hipoteca/i.test(`${contrato.type || ""} ${contrato.label || ""}`)).map((contrato) => String(contrato.id || "")));
  const { start, planned } = previsionV2DeudaPlaneada();
  const inicio = start || liquidez[0].monthKey;
  return liquidez.map((mes) => {
    const plan = H.planDebt(contratos, { startMonthKey: inicio, targetMonthKey: mes.monthKey, planned });
    if (!plan) return null;
    const hipoteca = plan.items.filter((item) => hipotecas.has(item.id));
    return { monthKey: mes.monthKey, total: plan.total, mortgage: hipotecas.size ? hipoteca.reduce((sum, item) => sum + item.balance, 0) : null };
  }).filter(Boolean);
}

/** La liquidez a 31/12 del plan sin sus proyectos (la línea «Sin proyectos» que pintaba `#forecast`), por clave de mes. */
function previsionV2SinProyectos(anos) {
  const base = typeof lastBaseSimulation !== "undefined" && Array.isArray(lastBaseSimulation) ? lastBaseSimulation : [];
  if (!base.length) return null;
  const valores = anos.map((ano) => {
    const fila = base.find((row) => row.detailMonthKey === ano.monthKey);
    return fila && Number.isFinite(Number(fila.totalLiquidity)) ? Number(fila.totalLiquidity) : null;
  });
  // Sin proyectos en el plan, las dos líneas son la misma: no se pinta.
  return valores.some((value, at) => value !== null && Math.abs(value - anos[at].total) >= 1) ? valores : null;
}

/** El año a año: puntos a 31/12 con su abanico (los supuestos de FX-51 un punto peor), los hitos y la línea sin proyectos. Cacheado. */
function previsionV2Anual(rows, today) {
  const L = globalThis.FinanceCanonicalLongHorizon;
  const contract = globalThis.FinanceCanonicalForecastContract;
  const engine = globalThis.FinanceCanonicalEngine;
  if (!L || !contract?.assumptionImpacts || !engine?.buildScenario || typeof canonicalEngineInput !== "function") return null;
  // Los objetivos y el colchón objetivo no mueven la trayectoria (las filas son las mismas): van en la clave.
  const goals = typeof savingsGoalsList === "function" ? savingsGoalsList() : [];
  const key = `anual|${today}|${Number(state?.emergencyBufferMonths) || 0}|${JSON.stringify(goals.map((goal) => [goal.id, goal.name, goal.target, goal.targetDate, goal.status]))}`;
  const cached = previsionV2Cache.get(key);
  if (cached && cached.rows === rows) return cached.result;
  let result = null;
  try {
    const puntos = L.yearEnds(rows, today);
    const impactos = contract.assumptionImpacts((entrada) => engine.buildScenario(entrada, null, { reason: "fx50-anual" }), previsionV2Entrada(), { targets: puntos.map((punto) => punto.monthKey) });
    const liquidez = L.monthEnds(rows, today);
    // N118: el objetivo de colchón, en euros, es la reserva protegida más los meses objetivo de lo que se paga al mes.
    const filasMotor = canonicalEngineRuns.active?.rows || [];
    const colchon = Math.max(0, Number(state?.emergencyBufferMonths) || 0) * contract.monthlyObligations(filasMotor) + contract.cushionReserveAt(filasMotor, 0, typeof agentCaixaFloor === "function" ? agentCaixaFloor() : 0);
    result = {
      anos: L.fan(puntos, impactos),
      ...L.milestones({ debt: previsionV2DeudaMensual(liquidez), liquidity: liquidez, cushionTarget: colchon, goals }),
      sinProyectos: previsionV2SinProyectos(puntos),
      colchon,
    };
  } catch {
    result = null;
  }
  previsionV2Cache.set(key, { rows, result });
  return result;
}

/** Un hito dicho: «Coche (12.000 €)» para un objetivo; el nombre a secas para los demás. */
function previsionV2HitoTexto(hito) {
  return hito.kind === "objetivo" ? `Objetivo «${hito.label}» (${money(hito.amount)})` : hito.label;
}

/**
 * FX-50: con el horizonte «Hasta 2036», debajo de la tarjeta principal, la liquidez de cada 31 de diciembre con su abanico (lo que
 * cambia con un punto más o menos en los supuestos), los hitos marcados en el gráfico (colchón, deuda cero, fin de la hipoteca y los
 * objetivos de ahorro con fecha) y, como escenarios, la línea «Sin proyectos» (lo que pintaba `#forecast`, que en el diseño nuevo
 * ya no la repite) y la prueba de «Comparar con» si hay una. A diez años, una dirección, no una cifra: FX-04, al millar más allá
 * de un año.
 */
function previsionV2AnualHtml({ rows, today, floor, horizonte, prueba = null }) {
  if (horizonte?.id !== "full" || !globalThis.ChartKit?.forecastPlotHtml) return "";
  const anual = previsionV2Anual(rows, today);
  if (!anual?.anos?.length) return "";
  const contract = globalThis.FinanceCanonicalForecastContract;
  const r = (value, date) => (value === null ? null : contract.roundForHorizon(value, contract.daysBetween(today, date)));
  const anos = anual.anos.map((ano) => ({ ...ano, ano: ano.monthKey.slice(0, 4), low: r(ano.low, ano.date), center: r(ano.center, ano.date), high: r(ano.high, ano.date) }));
  const ultimo = anos.at(-1).ano;
  const escenarios = [];
  if (anual.sinProyectos) escenarios.push({ name: "Sin proyectos", values: anual.sinProyectos.map((value, at) => r(value, anos[at].date)) });
  if (prueba?.rows?.length) escenarios.push({ name: previsionV2Corto(prueba), values: anos.map((ano) => r(previsionV2SaldoEn(prueba.rows, ano.date), ano.date)) });
  const marcados = anual.hitos.map((hito) => ({ index: anos.findIndex((ano) => ano.ano === hito.monthKey.slice(0, 4)), label: previsionV2HitoTexto(hito), kind: "hito" })).filter((hito) => hito.index >= 0);
  const plot = globalThis.ChartKit.forecastPlotHtml({
    points: anos.map((ano) => ({ label: ano.ano, plan: ano.center, low: ano.low, high: ano.high })),
    ariaLabel: `Liquidez a 31 de diciembre, de ${anos[0].ano} a ${ultimo}, con su abanico${escenarios.length ? ` y ${escenarios.map((item) => item.name).join(" y ")}` : ""}`,
    threshold: Number.isFinite(floor) ? { value: floor, label: "suelo" } : null,
    markers: marcados,
    scenarios: escenarios,
    format: (value) => money(value),
  });
  const entre = (ano) => (ano.high - ano.low >= 1 ? `entre ${money(ano.low)} y ${money(ano.high)}` : "sin abanico");
  const conEscenarios = (ano, at) => escenarios.map((item) => (item.values[at] === null ? "" : ` · ${item.name}: ${money(item.values[at])}`)).join("");
  const readings = anos.map((ano, at) => `31 dic ${ano.ano}: unos ${money(ano.center)} (${entre(ano)})${conEscenarios(ano, at)}.`);
  const eje = `<div class="ck-eje">${anos.map((ano, at) => (at % Math.max(1, Math.ceil(anos.length / 6)) === 0 || at === anos.length - 1 ? `<span>${escapeHtml(ano.ano)}</span>` : "")).join("")}</div>`;
  const figura = globalThis.ChartKit.figureHtml({
    id: "prevision-v2-anual", plotHtml: plot.svg + plot.overlayHtml, plotClass: "prev-v2-plot", belowPlotHtml: eje, readings, xs: plot.xs,
    sliderLabel: "Recorrer la previsión año a año",
    table: {
      caption: "Liquidez a 31 de diciembre de cada año, con su abanico",
      columns: ["Año", "Liquidez a 31/12", "Abanico", ...escenarios.map((item) => item.name)],
      rows: anos.map((ano, at) => [ano.ano, money(ano.center), entre(ano), ...escenarios.map((item) => (item.values[at] === null ? "—" : money(item.values[at])))]),
    },
  });
  const mes = (monthKey) => (typeof planV2MonthName === "function" ? planV2MonthName(monthKey) : monthKey);
  const hitos = anual.hitos.map((hito) => `<li><strong>${escapeHtml(mes(hito.monthKey))}</strong> ${escapeHtml(previsionV2HitoTexto(hito))}</li>`).join("");
  const pendientes = anual.pendientes.map((hito) => `<li class="is-pendiente"><strong>Después de ${escapeHtml(ultimo)}</strong> ${escapeHtml(previsionV2HitoTexto(hito))}${hito.kind === "objetivo" ? "" : ": no llega con el plan de ahora"}</li>`).join("");
  const lista = hitos || pendientes ? `<ul class="prev-v2-anual-hitos" aria-label="Hitos">${hitos}${pendientes}</ul>` : "";
  const sinProyectos = anual.sinProyectos ? `<p class="e19-kpi-note">«Sin proyectos» es el mismo plan sin los proyectos del simulador de decisiones: la línea que enseñaba «Proyección».</p>` : "";
  return `<section class="e19-card prev-v2-anual" aria-labelledby="prevV2AnualTitulo">
    <p class="prev-v2-anual-titulo" id="prevV2AnualTitulo"><strong>Año a año, hasta ${escapeHtml(ultimo)}</strong></p>
    <p class="e19-kpi-note">A 10 años, esto es una dirección, no una cifra. El abanico es cuánto cambia con un punto más o menos en los supuestos del plan (inflación, subida de los ingresos, gasto e ingresos).</p>
    ${figura}
    ${sinProyectos}
    ${lista}
  </section>`;
}

// ---------- XPR-11 · mover los días de cargo a donde menos duelen ----------

const PREVISION_V2_CARGOS = "prevision-v2-cargos"; // lo pedido (en este dispositivo): { [clave de la partida]: { dia, fecha } }

function previsionV2CargosPedidos() {
  try {
    return JSON.parse(storageGet(storageKey(PREVISION_V2_CARGOS), "{}")) || {};
  } catch {
    return {};
  }
}

function previsionV2CargosGuardar(pedidos) {
  storageSet(storageKey(PREVISION_V2_CARGOS), JSON.stringify(pedidos));
}

// N72 / N128 (12/12/2026; solo con ?v3=1) · «+ Movimiento previsto»: un pago o un cobro de una sola vez (la ITV, una matrícula, una devolución) sin tocar la
// hoja del plan. No inventa un modelo nuevo: crea una partida de un solo mes (`customPlanningRows`, la misma que «+ Partida» de Registrar) y, si es un pago, su
// día de cargo (`saveChargeDays`, el de «Usar el día N»). Antes de aplicar enseña «Qué pasará con el suelo» (la vista de N75, con la partida puesta solo durante el
// cálculo) y, si baja del suelo, pide el segundo toque común (N135). Se deshace hasta recargar y después en Plan › Partidas.
let previsionV2Puntual = { fase: "cerrado", datos: { kind: "expense", label: "", monto: "", fecha: "" }, fila: null, dia: 0, error: "", hecho: null };

function previsionV2PuntualFila(datos, today) {
  const label = String(datos.label || "").trim();
  const monto = typeof parseAmountField === "function" ? parseAmountField(datos.monto) : Number(String(datos.monto).replace(",", "."));
  const fecha = String(datos.fecha || "");
  if (!label) return { error: "Poned un concepto (por ejemplo, «ITV»)." };
  if (!(monto > 0)) return { error: "Poned un importe mayor que cero." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < today) return { error: "Elegid una fecha de hoy en adelante." };
  const mes = forecastMonths().find((month) => month.key === fecha.slice(0, 7));
  if (!mes) return { error: "Esa fecha cae fuera del plan: elegid una dentro de los meses que cubre." };
  if (typeof isClosedMonthKey === "function" && isClosedMonthKey(mes.key)) return { error: "Ese mes está cerrado y no admite partidas nuevas." };
  const kind = datos.kind === "income" ? "income" : "expense";
  const fila = { id: `custom-${kind}-puntual-${Date.now()}`, custom: true, kind, sectionName: kind === "income" ? "INGRESOS" : "GASTOS FIJOS", label, monthKey: mes.key, plannedValue: round2(monto) };
  return { fila, dia: kind === "expense" ? Number(fecha.slice(8, 10)) : 0 };
}

function previsionV2PuntualHtml(today) {
  if (!previsionV2V3()) return "";
  const p = previsionV2Puntual;
  if (p.hecho) {
    return `<p class="e19-kpi-note prev-v2-puntual" role="status" data-prevision-puntual="hecho">Añadido «${escapeHtml(p.hecho.label)}» (${escapeHtml(money(p.hecho.monto))}, ${escapeHtml(previsionV2Fecha(p.hecho.fecha, today))}). La previsión ya lo cuenta; también se cambia en Plan › Partidas. <button type="button" class="hoy-v2-link" data-prevision-puntual-deshacer>Deshacer</button> (hasta recargar). <button type="button" class="hoy-v2-link" data-prevision-puntual-abrir>Otro movimiento</button></p>`;
  }
  if (p.fase === "cerrado") {
    return `<p class="e19-kpi-note prev-v2-puntual" data-prevision-puntual="cerrado"><button type="button" class="hoy-v2-link" data-prevision-puntual-abrir>+ Movimiento previsto</button> Un pago o un cobro de una sola vez (la ITV, una matrícula, una devolución) sin tocar la hoja del plan.</p>`;
  }
  const d = p.datos;
  const campos = `<fieldset class="prev-v2-puntual-form" data-prevision-puntual="form"><legend>Movimiento previsto de una sola vez</legend>
      <label>Concepto <input type="text" data-prevision-puntual-campo="label" value="${escapeHtml(d.label)}" autocomplete="off" /></label>
      <label>Tipo <select data-prevision-puntual-campo="kind"><option value="expense"${d.kind === "expense" ? " selected" : ""}>Pago</option><option value="income"${d.kind === "income" ? " selected" : ""}>Cobro</option></select></label>
      <label>Importe (€) <input type="text" inputmode="decimal" data-prevision-puntual-campo="monto" value="${escapeHtml(d.monto)}" autocomplete="off" /></label>
      <label>Fecha <input type="date" data-prevision-puntual-campo="fecha" min="${escapeHtml(today)}" value="${escapeHtml(d.fecha)}" /></label>
    </fieldset>`;
  if (p.fase === "form") {
    return `<div class="e19-card prev-v2-puntual" role="group" aria-label="Nuevo movimiento previsto">
      ${campos}
      ${p.error ? `<p class="e19-kpi-note is-warn" role="alert" data-prevision-puntual-error>${escapeHtml(p.error)}</p>` : ""}
      <p><button type="button" class="e19-btn e19-btn-primary" data-prevision-puntual-ver>Ver qué pasa con el suelo</button> <button type="button" class="hoy-v2-link" data-prevision-puntual-cancelar>Cancelar</button></p>
    </div>`;
  }
  const vista = previsionV2VistaPrevia([], today, { dias: p.dia ? [[`expense|${p.fila.id}`, p.dia]] : [], filas: [p.fila] });
  const nota = p.fila.kind === "income" ? " El cobro entra por la regla de fechas de los cobros: el día no se fija." : ` Se carga el día ${p.dia} (queda como día de cargo en Plan › Partidas).`;
  return `<div class="e19-card prev-v2-puntual prev-v2-ajuste" role="status" data-prevision-puntual="vista">
      <p><strong>Qué ocurrirá:</strong> se añade ${p.fila.kind === "income" ? "un cobro" : "un pago"} «${escapeHtml(p.fila.label)}» de ${escapeHtml(money(p.fila.plannedValue))} el ${escapeHtml(previsionV2Fecha(p.datos.fecha, today))}, solo ese mes.${escapeHtml(nota)}</p>
      ${vista.html}
      <p>${vista.estado ? previsionV2VistaBoton(vista.estado, "data-prevision-puntual-aplicar") : `<button type="button" class="e19-btn e19-btn-primary" data-prevision-puntual-aplicar>Aplicar</button>`} <button type="button" class="e19-btn e19-btn-secondary" data-prevision-puntual-editar>Editar</button> <button type="button" class="hoy-v2-link" data-prevision-puntual-cancelar>Cancelar</button></p>
    </div>`;
}

function previsionV2PuntualLeer() {
  const caja = qs("planPrevisionV2");
  const campo = (nombre) => caja?.querySelector(`[data-prevision-puntual-campo="${nombre}"]`)?.value ?? "";
  return { kind: campo("kind") === "income" ? "income" : "expense", label: campo("label"), monto: campo("monto"), fecha: campo("fecha") };
}

function previsionV2PuntualClick(event) {
  const boton = event.target.closest?.("[data-prevision-puntual-abrir],[data-prevision-puntual-cancelar],[data-prevision-puntual-ver],[data-prevision-puntual-editar],[data-prevision-puntual-aplicar],[data-prevision-puntual-deshacer]");
  if (!boton || !previsionV2V3()) return false;
  const today = isoLocalDate(new Date());
  const p = previsionV2Puntual;
  const es = (nombre) => boton.hasAttribute(`data-prevision-puntual-${nombre}`);
  if (es("abrir")) previsionV2Puntual = { ...p, fase: "form", hecho: null, error: "", datos: { kind: "expense", label: "", monto: "", fecha: "" } };
  else if (es("cancelar")) { previsionV2Peligro().reiniciar(); previsionV2Puntual = { ...p, fase: "cerrado", fila: null, error: "" }; }
  else if (es("editar")) { previsionV2Peligro().reiniciar(); previsionV2Puntual = { ...p, fase: "form", error: "" }; }
  else if (es("ver")) {
    const datos = previsionV2PuntualLeer();
    const r = previsionV2PuntualFila(datos, today);
    previsionV2Puntual = r.error ? { ...p, fase: "form", datos, error: r.error } : { ...p, fase: "vista", datos, fila: r.fila, dia: r.dia, error: "" };
  } else if (es("aplicar") && p.fila) {
    const dias = p.dia ? [[`expense|${p.fila.id}`, p.dia]] : [];
    if (previsionV2VistaPideConfirmar(previsionV2VistaPrevia([], today, { sincrono: true, dias, filas: [p.fila] }).estado)) { previsionV2Render(); qs("planPrevisionV2")?.querySelector("[data-prevision-puntual-aplicar]")?.focus?.(); return true; }
    previsionV2Peligro().reiniciar();
    customPlanningRows.push(p.fila);
    saveCustomPlanningRows();
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    previsionV2Puntual = { fase: "cerrado", datos: p.datos, fila: null, dia: 0, error: "", hecho: { id: p.fila.id, kind: p.fila.kind, label: p.fila.label, monto: p.fila.plannedValue, fecha: p.datos.fecha, dia: p.dia } };
    previsionV2ContrasteCache = { key: "", value: null };
    if (p.dia && typeof saveChargeDays === "function") saveChargeDays([[`expense|${p.fila.id}`, String(p.dia), "declarado"]], `Guardado: «${p.fila.label}» se carga el día ${p.dia}.`);
    else refreshAllSectionsAfterDataChange();
    globalThis.announceStatus?.(`Añadido «${p.fila.label}». La previsión ya lo cuenta.`);
    previsionV2Render();
    qs("planPrevisionV2")?.querySelector("[data-prevision-puntual='hecho'] button")?.focus?.();
    return true;
  } else if (es("deshacer") && p.hecho) {
    const i = customPlanningRows.findIndex((fila) => fila.id === p.hecho.id);
    if (i >= 0) customPlanningRows.splice(i, 1);
    saveCustomPlanningRows();
    previsionV2Puntual = { ...p, hecho: null, fase: "cerrado" };
    previsionV2ContrasteCache = { key: "", value: null };
    if (p.hecho.dia && typeof saveChargeDays === "function") saveChargeDays([[`expense|${p.hecho.id}`, "", "declarado"]], "Movimiento previsto deshecho.");
    else refreshAllSectionsAfterDataChange();
    globalThis.announceStatus?.("Movimiento previsto deshecho.");
  }
  previsionV2Render();
  const foco = qs("planPrevisionV2")?.querySelector(".prev-v2-puntual input, .prev-v2-puntual button");
  foco?.focus?.();
  return true;
}

// N132 (11/12/2026; solo con ?v3=1) · XPR-11 ya propone mover recibos de día (solo con día conocido, puerta del 70 %, probado día a día sobre 90 días).
// Lo que añade N132 es confirmar cada propuesta con la simulación del motor (la de N75, en seco, 12 meses) y decir claro si mover ese recibo sube el
// punto más bajo de los 12 meses o solo el mínimo de un mes. Se calcula una vez por propuesta y datos (caché), y no en un dispositivo lento.
let previsionV2CargosSimCache = new Map();
function previsionV2CargoSimulado(clave, toDay, today) {
  if (!previsionV2V3() || typeof canonicalDailyEngineRuns === "undefined") return "";
  const key = `${clave}|${toDay}|${previsionV2PesoClave(today)}`;
  if (!previsionV2CargosSimCache.has(key)) {
    if (previsionV2MotorLento()) return "";
    if (previsionV2CargosSimCache.size > 30) previsionV2CargosSimCache = new Map();
    previsionV2CargosSimCache.set(key, previsionV2VistaSimular([], today, [[clave, toDay]]));
  }
  const vista = previsionV2CargosSimCache.get(key);
  if (!vista) return "";
  const sube = Math.round(vista.despues.low - vista.antes.low);
  const f = (iso) => previsionV2Fecha(iso, today);
  return sube >= 1
    ? `<small data-prevision-cargo-sim="mejora">Con el motor, el punto más bajo de los próximos 12 meses sube ${escapeHtml(money(sube))} (${escapeHtml(f(vista.despues.lowDate))}).</small>`
    : `<small data-prevision-cargo-sim="igual">Con el motor, el punto más bajo de los próximos 12 meses no cambia: ayuda al mínimo de ese mes, no al peor momento.</small>`;
}

/**
 * XPR-11 (canonical-charge-day-moves.js): hasta tres recibos con día conocido que, cambiados de día, suben el mínimo de cada mes; con su
 * ganancia, el guion de la petición y su estado (pedido o hecho). «Ya se carga el día N» guarda ese día en Plan › Partidas › Días de
 * cargo, y la previsión lo usa desde ahí: la propuesta desaparece sola. Solo con días conocidos en el 70 % del gasto fijo (la puerta de
 * XPR-11) y solo partidas cuyo día se puede guardar. Fuera de la tarjeta principal: no mueve la cifra, el gráfico ni el panel del día.
 */
function previsionV2CargosHtml({ rows, today }) {
  const M = globalThis.FinanceCanonicalChargeDayMoves;
  if (!M?.suggest || !rows?.length || typeof chargeDayRows !== "function") return "";
  let partidas;
  try {
    partidas = chargeDayRows().filter((item) => !item.spread && !item.rule);
  } catch {
    return "";
  }
  const claveDe = (label) => partidas.find((item) => item.label === label)?.key || "";
  const propuesta = M.suggest(rows, { today, canMove: (item) => Boolean(claveDe(item.label)) });
  if (!propuesta.ready || !propuesta.moves.length) return "";
  // Cada cambio, a la decena (así suman); la cabecera, como toda diferencia de la previsión (FX-04, dos cifras significativas).
  const contract = globalThis.FinanceCanonicalForecastContract;
  const decena = (value) => money(Math.round(value / 10) * 10);
  const total = money(contract?.roundDifference ? contract.roundDifference(propuesta.gain) : Math.round(propuesta.gain / 10) * 10);
  const mesDe = (key) => (typeof planV2MonthName === "function" ? planV2MonthName(key).replace(/ \d{4}$/, "") : key);
  const enQue = (move) => move.monthKeys?.length === 1 ? `el mínimo de ${mesDe(move.monthKeys[0])}`
    : move.monthKeys?.length ? `el mínimo de ${move.monthKeys.length} meses (de ${mesDe(move.monthKeys[0])} a ${mesDe(move.monthKeys.at(-1))})` : "el mínimo del mes";
  const pedidos = previsionV2CargosPedidos();
  const n = propuesta.moves.length;
  const items = propuesta.moves.map((move) => {
    const clave = claveDe(move.label);
    const pedido = pedidos[clave]?.dia === move.toDay ? pedidos[clave] : null;
    const estado = pedido
      ? `<span class="prev-v2-cargos-estado">Pedido el ${escapeHtml(previsionV2Fecha(pedido.fecha, today).replace(/ \d{4}$/, ""))}</span>`
      : `<button type="button" class="hoy-v2-link" data-prevision-v2-cargo-pedido="${escapeHtml(clave)}" data-dia="${move.toDay}">Lo he pedido</button>`;
    return `<li data-prevision-v2-cargo="${escapeHtml(clave)}">
      <span>Pide que «${escapeHtml(move.label)}» se cargue el día ${move.toDay} (ahora, el ${move.fromDay})<small>+${escapeHtml(decena(move.gain))} en ${escapeHtml(enQue(move))}</small>${previsionV2CargoSimulado(clave, move.toDay, today)}</span>
      <span class="prev-v2-cargos-acciones">${estado}<button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-cargo-hecho="${escapeHtml(clave)}" data-dia="${move.toDay}" data-label="${escapeHtml(move.label)}">Ya se carga el ${move.toDay}</button></span>
    </li>`;
  }).join("");
  return `<section class="e19-card prev-v2-cargos" aria-labelledby="prevV2CargosTitulo">
    <p class="prev-v2-cargos-titulo" id="prevV2CargosTitulo"><strong>Mover ${n === 1 ? "un recibo" : `${n} recibos`} de día sube el mínimo del mes unos ${escapeHtml(total)}</strong></p>
    <p class="e19-kpi-note">El mínimo cae antes de cobrar porque ${n === 1 ? "este recibo se carga" : "estos recibos se cargan"} antes. Muchas compañías cambian el día con una llamada o desde su web; no cuesta nada.</p>
    <ul class="prev-v2-cargos-lista">${items}</ul>
    <p class="e19-kpi-note">«Ya se carga» guarda el día nuevo en Plan › Partidas (días de cargo) y la previsión lo usa desde ahí.</p>
  </section>`;
}

/**
 * FX-14 · el mes en curso al ritmo real (XPR-04). Con 3 meses de extracto completos, el cierre del mes si el gasto variable sigue al ritmo
 * de estos días (el perfil del hogar, `planV2RitmoVariable` de views/plan-v2.js) frente a lo que dice la previsión, que sigue con lo
 * prudente. Fuera de la tarjeta principal: no mueve la cifra, el gráfico ni el panel del día. Sin estimación, no sale nada.
 */
function previsionV2RitmoHtml({ rows, today }) {
  if (typeof planV2RitmoVariable !== "function" || !rows?.length) return "";
  const ritmo = planV2RitmoVariable(today);
  if (!ritmo?.ready) return "";
  const monthKey = String(today).slice(0, 7);
  const fin = rows.find((row) => row.date === `${monthKey}-${String(ritmo.days).padStart(2, "0")}`);
  if (!fin) return "";
  const prevision = Number(fin.total);
  const alRitmo = prevision + Number(ritmo.prudent) - Number(ritmo.projected);
  const mes = planV2MonthName(monthKey).replace(/ \d{4}$/, "");
  const diferencia = Math.abs(alRitmo - prevision) >= 10
    ? `; la previsión, que cuenta lo prudente, dice ${planV2RitmoEuros(prevision)}`
    : ", lo mismo que la previsión";
  return `<section class="e19-card prev-v2-ritmo" aria-labelledby="prevV2RitmoTitulo" data-prevision-v2-ritmo="${escapeHtml(ritmo.versus?.status || "")}">
    <p class="prev-v2-ritmo-titulo" id="prevV2RitmoTitulo"><strong>Si ${escapeHtml(mes)} sigue a este ritmo</strong></p>
    <p>Acabaríais ${escapeHtml(mes)} con unos <strong>${escapeHtml(planV2RitmoEuros(alRitmo))}</strong>${escapeHtml(diferencia)}.</p>
    <p class="e19-kpi-note">${escapeHtml(planV2RitmoFrase(ritmo, monthKey))} ${escapeHtml(planV2RitmoNota(ritmo))} <button type="button" class="hoy-v2-link" data-prevision-v2-plan-mes>Ver el ritmo en Plan › Mes</button></p>
  </section>`;
}

/** XPR-11: «Lo he pedido» lo recuerda en este dispositivo; «Ya se carga el día N» guarda el día de cargo (Plan › Partidas) y recalcula. */
/** El día no se ha guardado (almacén lleno): a la vista bajo el título de su tarjeta, hasta que la pantalla se rehaga. */
function previsionV2DiaSinGuardar(titulo) {
  const p = document.createElement("p");
  p.className = "e19-kpi-note";
  p.dataset.diaSinGuardar = "";
  p.textContent = CHARGE_DAY_NOT_SAVED;
  qs(titulo)?.after(p);
}

function previsionV2CargosClick(event) {
  const pedido = event.target.closest("[data-prevision-v2-cargo-pedido]");
  if (pedido) {
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    const clave = pedido.dataset.previsionV2CargoPedido;
    previsionV2CargosGuardar({ ...previsionV2CargosPedidos(), [clave]: { dia: Number(pedido.dataset.dia), fecha: isoLocalDate(new Date()) } });
    previsionV2Render();
    [...(qs("planPrevisionV2")?.querySelectorAll("[data-prevision-v2-cargo-hecho]") || [])].find((boton) => boton.dataset.previsionV2CargoHecho === clave)?.focus();
    return true;
  }
  const hecho = event.target.closest("[data-prevision-v2-cargo-hecho]");
  if (hecho && typeof saveChargeDays === "function") {
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    const clave = hecho.dataset.previsionV2CargoHecho;
    const antes = previsionV2CargosPedidos();
    const pedidos = { ...antes };
    delete pedidos[clave];
    previsionV2CargosGuardar(pedidos);
    const aviso = `Guardado: «${hecho.dataset.label}» se carga el día ${hecho.dataset.dia}. La previsión ya lo usa.`;
    if (saveChargeDays([[clave, hecho.dataset.dia, "declarado"]], aviso)) globalThis.announceStatus?.(aviso);
    else {
      previsionV2CargosGuardar(antes); // sin el día guardado, sigue pedido al banco
      previsionV2Render();
      previsionV2DiaSinGuardar("prevV2CargosTitulo");
    }
    // El foco, a la tarjeta si sigue (quedan cambios) o a la cifra de arriba, que es lo que ha cambiado.
    const destino = qs("prevV2CargosTitulo") || qs("planPrevisionV2")?.querySelector(".prev-v2-cifra");
    destino?.setAttribute("tabindex", "-1");
    destino?.focus();
    return true;
  }
  return false;
}

/**
 * F2 · prototipo interactivo (alcance de Codex del 20/12): estado del mes en Control, sin confundir el candado con la firma (H6). El candado
 * (P-8b) es el de Plan · Mes: un mes cerrado tiene el previsto bloqueado salvo que se haya abierto a mano. La firma es la del cierre del mes
 * (Cierre › Firmar), una operación aparte: un mes puede estar cerrado por fecha sin firmar.
 */
function previsionControlEstadoMes(key) {
  const cerrado = typeof isClosedMonthKey === "function" && Boolean(isClosedMonthKey(key));
  const firmado = typeof isSignedClosedMonthKey === "function" && Boolean(isSignedClosedMonthKey(key));
  const abiertoAMano = cerrado && typeof planMesClosedOverrideMonthKey !== "undefined" && planMesClosedOverrideMonthKey === key;
  const bloqueo = !cerrado ? "Mes abierto: el previsto se puede editar"
    : abiertoAMano ? "Mes cerrado con el candado abierto a mano en Plan · Mes" : "Mes cerrado: el previsto está bloqueado (candado)";
  return { cerrado, firmado, abiertoAMano, texto: `${bloqueo} · ${firmado ? "Cierre firmado" : "Cierre sin firmar"}` };
}

/** El mes que enseña Control para una clave: el del plan con esa clave o, si no está, el de Plan · Mes. Lo comparten el bloque de un mes y «Comparar meses». */
function previsionControlMesElegido(clave, meses = cuadroMandosAllMonths()) {
  return meses.find((m) => m.key === clave) || planMesSelectedMonth();
}

function previsionControlMes(clave) {
  const meses = cuadroMandosAllMonths();
  const mes = previsionControlMesElegido(clave, meses);
  if (!mes) return "<p>Aún no hay meses en el plan.</p>";
  const datos = planMesCollect(mes);
  const grupos = new Map();
  const lineas = [...datos.income, ...datos.expense];
  for (const fila of lineas) {
    const key = fila.kind + "|" + fila.sectionName;
    if (!grupos.has(key)) grupos.set(key, []);
    grupos.get(key).push(fila);
  }
  const importe = (n) => escapeHtml(planV2InputValue(n) + " €");
  const nota = (texto) => (texto ? `<small>${escapeHtml(texto)}</small>` : "");
  const pintar = (titulo, filas, total) => {
    const signo = filas[0].kind === "income" ? 1 : -1;
    const reales = filas.filter((f) => f.hasActual);
    const suma = (lista, campo) => importe(signo * round2(lista.reduce((a, f) => a + f[campo], 0)));
    // H1: la cobertura sigue en número de partidas (sin cobertura monetaria) y, si es parcial, se dice: plan − registrado no es ahorro.
    const partidas = `${reales.length} de ${filas.length} ${filas.length === 1 ? "partida" : "partidas"}`;
    const cobertura = !total ? "" : reales.length && reales.length < filas.length ? `registrado parcial · ${partidas}` : `${partidas} con dato real`;
    // H2: el borrador sigue contando en el plan vigente, pero se marca con texto: en la partida, con lo guardado; en el grupo, cuántos.
    const borradores = filas.filter((f) => f.plannedDraft).length;
    const marca = total
      ? (borradores ? `incluye ${borradores} ${borradores === 1 ? "borrador" : "borradores"}` : "")
      : (borradores ? `borrador · guardado ${planV2InputValue(signo * plannedValueForVisualRow(filas[0].row, mes))}\u00a0€` : "");
    return `<span>${escapeHtml(titulo)}${nota(cobertura)}</span><span>${suma(filas, "planned")}${nota(marca)}</span><span>${reales.length ? suma(reales, "usado") : "—"}</span>`;
  };
  const estado = previsionControlEstadoMes(mes.key);
  const opcion = (m) => {
    const e = previsionControlEstadoMes(m.key);
    return `<option value="${escapeHtml(m.key)}"${m.key === mes.key ? " selected" : ""}>${escapeHtml(planV2MonthName(m.key))}${e.cerrado ? " · cerrado" : ""}${e.firmado ? " · firmado" : ""}</option>`;
  };
  return `<label>Mes de control <select data-control-mes aria-describedby="controlMesEstado">${meses.map(opcion).join("")}</select></label>
    <p class="control-mes-estado" id="controlMesEstado" data-control-mes-estado>${escapeHtml(estado.texto)}</p>
    ${previsionControlReferenciaSeguro(mes, datos)}
    <p class="e19-kpi-note">El plan vigente incluye los borradores sin guardar, marcados como «borrador». Registrado suma solo partidas con dato real: con un registro parcial, la diferencia con el plan no es ahorro. El guion indica que falta ese dato.</p>
    <div class="control-fila"><strong>Partida</strong><strong>Plan vigente</strong><strong>Registrado</strong></div>
    ${[...grupos.values()].map((filas) => `<details><summary class="control-fila">${pintar(filas[0].sectionName, filas, true)}</summary>
      ${filas.map((f) => `<div class="control-fila">${pintar(f.label, [f], false)}</div>`).join("")}</details>`).join("")}
    <button type="button" class="e19-btn e19-btn-secondary" data-control-editar="${escapeHtml(mes.key)}">Revisar partidas en Plan · Mes</button>`;
}

// ---- F2 · Referencia original congelada por mes (decisión del propietario del 20/12, transmitida por Codex) -------------------------
// «El presupuesto original queda congelado por mes para resultado, saldo máximo y saldo mínimo.» Almacén propio, por hogar
// (`control-referencia-original`, en la copia y en la nube con BACKUP_LOCAL_STORES): { esquema, meses: { "AAAA-MM": { resultado,
// ingresos, gastos, maximo, minimo, capturadoEl, origen, disparador } } }. Se captura UNA vez por mes y solo para meses POSTERIORES al
// de hoy (todavía sin empezar): un mes en curso o pasado sin referencia se queda en «Sin referencia», nunca se reconstruye desde el plan
// actual. Nada lo sobrescribe: editar el plan, registrar reales o recalcular solo cambian la previsión vigente y el real.
// Bases (docs/rediseno/F2_CONTROL_REFERENCIA_ORIGINAL.md): resultado = ingresos − gastos previstos de las partidas del plan guardado
// (la de «Resultado del mes · ingresos − gastos» de Plan, sin borradores ni reales); saldo máximo y mínimo = `previsionMetric` sobre la
// simulación mensual solo con el plan (`lastPlannedSimulation`, la de «Saldo máximo» y «Mínimo» de la previsión mensual).
const CONTROL_REFERENCIA_STORE = "control-referencia-original";
const CONTROL_REFERENCIA_ESQUEMA = "control-referencia-original/v1";
const CONTROL_REFERENCIA_METRICAS = [["resultado", "Resultado del mes"], ["maximo", "Saldo máximo"], ["minimo", "Saldo mínimo"]];

function previsionControlReferenciaNormaliza(raw) {
  const meses = {};
  const entrada = raw && typeof raw === "object" && raw.meses && typeof raw.meses === "object" ? raw.meses : {};
  Object.entries(entrada).forEach(([mes, ref]) => {
    if (/^\d{4}-\d{2}$/.test(mes) && ref && ["resultado", "maximo", "minimo"].every((k) => Number.isFinite(ref[k]))) meses[mes] = ref;
  });
  // Registro de conflictos de la sincronización (dos capturas distintas del mismo mes): se conserva tal cual, solo se añade.
  const conflictos = Array.isArray(raw?.conflictos) ? raw.conflictos.filter((c) => c && /^\d{4}-\d{2}$/.test(c.mes) && c.descartado) : [];
  return conflictos.length ? { esquema: CONTROL_REFERENCIA_ESQUEMA, meses, conflictos } : { esquema: CONTROL_REFERENCIA_ESQUEMA, meses };
}

// ---- Sincronización y copias: fusión por mes (revisión de Codex del 20/12 sobre 77422ed7) ------------------------------------------
// La política general (`restoreBackupLocalStores`, app.js) sustituye cada almacén entero por el que llega de la nube o de la copia. Para
// este almacén eso podía perder en silencio referencias ya congeladas (los meses que solo tenía este dispositivo) o cambiar una por otra
// distinta del mismo mes. Regla propia de este almacén, y solo de él: UNIÓN POR MES; si los dos traen el mismo mes, prevalece la captura
// MÁS ANTIGUA (`capturadoEl`; la primera congelada es la que se hizo antes de empezar el mes con el plan de entonces). Si las dos difieren
// en alguna cifra, la descartada se guarda en `conflictos` (mes, fecha de la conservada, la descartada entera, cuándo se detectó). Es
// determinista y conmutativa: dos dispositivos que fusionan en cualquier orden acaban con el mismo almacén. Las claves llevan el libro
// (`storageKey`), así que nunca se fusionan dos hogares. Sin nada local, o si lo que llega es JSON de otra forma, la política de siempre;
// si lo que llega es ilegible y aquí hay una referencia válida, se conserva la local (ver previsionControlReferenciaFusionaTexto).
const CONTROL_REFERENCIA_CIFRAS = ["resultado", "ingresos", "gastos", "maximo", "minimo"];

function previsionControlReferenciaFirma(ref) {
  return CONTROL_REFERENCIA_CIFRAS.map((k) => (Number.isFinite(ref?.[k]) ? round2(ref[k]) : "")).join("|");
}

/** Cuál de dos capturas del mismo mes prevalece: la más antigua; a igual fecha (o sin fecha), la de firma menor (determinista). */
function previsionControlReferenciaPrevalece(a, b) {
  const fa = String(a?.capturadoEl || "\uffff");
  const fb = String(b?.capturadoEl || "\uffff");
  if (fa !== fb) return fa < fb ? a : b;
  return previsionControlReferenciaFirma(a) <= previsionControlReferenciaFirma(b) ? a : b;
}

/** Pura: fusiona dos almacenes (objetos) por mes con la regla de arriba. Devuelve el almacén fusionado. */
function previsionControlReferenciaFusiona(local, entrante, detectadoEl = new Date().toISOString()) {
  const a = previsionControlReferenciaNormaliza(local);
  const b = previsionControlReferenciaNormaliza(entrante);
  const meses = { ...a.meses };
  const conflictos = [...(a.conflictos || []), ...(b.conflictos || [])];
  Object.entries(b.meses).forEach(([mes, ref]) => {
    const actual = meses[mes];
    if (!actual) { meses[mes] = ref; return; }
    const gana = previsionControlReferenciaPrevalece(actual, ref);
    const pierde = gana === actual ? ref : actual;
    meses[mes] = gana;
    if (previsionControlReferenciaFirma(gana) !== previsionControlReferenciaFirma(pierde)) {
      conflictos.push({ mes, conservado: gana.capturadoEl || "", descartado: pierde, detectadoEl });
    }
  });
  // Un conflicto se registra una vez aunque lo detecten los dos dispositivos: se queda la detección más antigua.
  const unicos = new Map();
  conflictos.forEach((c) => {
    const clave = `${c.mes}|${c.descartado?.capturadoEl || ""}|${previsionControlReferenciaFirma(c.descartado)}`;
    const previo = unicos.get(clave);
    if (!previo || String(c.detectadoEl || "") < String(previo.detectadoEl || "")) unicos.set(clave, c);
  });
  const lista = [...unicos.values()].sort((x, y) => `${x.mes}|${x.descartado?.capturadoEl || ""}`.localeCompare(`${y.mes}|${y.descartado?.capturadoEl || ""}`));
  const ordenados = Object.fromEntries(Object.keys(meses).sort().map((mes) => [mes, meses[mes]]));
  return lista.length ? { esquema: CONTROL_REFERENCIA_ESQUEMA, meses: ordenados, conflictos: lista } : { esquema: CONTROL_REFERENCIA_ESQUEMA, meses: ordenados };
}

/** Si un texto guardado es un almacén de este esquema (objeto con `esquema` = CONTROL_REFERENCIA_ESQUEMA). Lo demás no se entiende. */
function previsionControlReferenciaReconocible(texto) {
  try {
    const v = JSON.parse(texto);
    return Boolean(v && typeof v === "object" && !Array.isArray(v) && v.esquema === CONTROL_REFERENCIA_ESQUEMA);
  } catch {
    return false;
  }
}

/** Si un texto no se puede leer como JSON (roto, truncado, vacío). Distinto de «JSON válido de otra forma», que sí se entiende como dato. */
function previsionControlReferenciaIlegible(texto) {
  try {
    JSON.parse(texto);
    return false;
  } catch {
    return true;
  }
}

/**
 * La fusión que usa `restoreBackupLocalStores` (app.js) para este almacén al recibir la nube o restaurar una copia: recibe los dos
 * textos y devuelve el que se guarda. Regla final (revisión de Codex del 20/12, alternativa prudente):
 * - Lo que llega es ILEGIBLE (no es JSON) y aquí hay una referencia válida de este esquema (la clave lleva el libro: es del mismo hogar):
 *   se conserva la local, sin sobrescribirla ni propagar el dato corrupto. Se devuelve el texto local, así que no se escribe nada y, como
 *   difiere de lo que llegó, restoreBackupLocalStores programa la subida: la próxima subida lleva lo local válido, nunca lo ilegible.
 * - Lo que llega es JSON válido de OTRA forma (p. ej., el marcador de QA-1) u otro esquema: política general, se guarda tal cual llega y
 *   lo local queda una vez en «:antes-de-sincronizar» (restaurar una copia devuelve el almacén como venía).
 * - Ilegible sin referencia local válida: también la política general.
 * - Un almacén de este esquema: fusión por mes; sin nada local con meses, lo que llega.
 */
function previsionControlReferenciaFusionaTexto(actual, entrante) {
  if (previsionControlReferenciaIlegible(entrante) && actual && previsionControlReferenciaReconocible(actual)) return actual;
  if (!previsionControlReferenciaReconocible(entrante)) return entrante;
  const llega = JSON.parse(entrante);
  let local = null;
  try { local = actual ? JSON.parse(actual) : null; } catch { local = null; }
  if (!local || !Object.keys(previsionControlReferenciaNormaliza(local).meses).length) return entrante;
  try {
    const fusion = JSON.stringify(previsionControlReferenciaFusiona(local, llega));
    // Si lo que llega ya contiene lo local, se guarda tal cual: nada cambia respecto a la política de siempre.
    return fusion === JSON.stringify(previsionControlReferenciaFusiona(llega, null)) ? entrante : fusion;
  } catch {
    return entrante; // nunca rompe la restauración: en el peor caso, la política de siempre
  }
}

globalThis.backupLocalStoreMerges = { ...(globalThis.backupLocalStoreMerges || {}), [CONTROL_REFERENCIA_STORE]: previsionControlReferenciaFusionaTexto };

function previsionControlReferenciaCargar() {
  try {
    return previsionControlReferenciaNormaliza(JSON.parse(storageGet(storageKey(CONTROL_REFERENCIA_STORE), "{}")));
  } catch {
    return previsionControlReferenciaNormaliza(null);
  }
}

/**
 * Pura: añade al almacén los candidatos que pueden congelarse y devuelve { store, anadidos }. Nunca toca un mes que ya tiene referencia;
 * nunca captura el mes en curso ni uno pasado (`mes <= mesActual`), ni un candidato sin las tres cifras.
 */
function previsionControlReferenciaAnade(store, candidatos, { mesActual, ahora, disparador }) {
  const base = previsionControlReferenciaNormaliza(store);
  const meses = { ...base.meses };
  const anadidos = [];
  (candidatos || []).forEach((c) => {
    if (!c || !/^\d{4}-\d{2}$/.test(c.mes) || !(c.mes > mesActual) || meses[c.mes]) return;
    if (!["resultado", "maximo", "minimo"].every((k) => Number.isFinite(c[k]))) return;
    meses[c.mes] = {
      resultado: round2(c.resultado), ingresos: round2(c.ingresos ?? 0), gastos: round2(c.gastos ?? 0), maximo: round2(c.maximo), minimo: round2(c.minimo),
      capturadoEl: ahora, origen: "plan guardado (sin borradores ni reales)", disparador,
    };
    anadidos.push(c.mes);
  });
  return { store: base.conflictos ? { esquema: CONTROL_REFERENCIA_ESQUEMA, meses, conflictos: base.conflictos } : { esquema: CONTROL_REFERENCIA_ESQUEMA, meses }, anadidos };
}

/** Ingresos y gastos previstos de las partidas del plan GUARDADO (sin borradores ni reales), con su resultado. */
function previsionControlPlanGuardado(mes) {
  const suma = (kind) => round2(planningSectionsForMonth(kind, mes).reduce((total, seccion) => total + seccion.rows
    .reduce((s, row) => s + Number(plannedValueForVisualRow(row, mes) || 0), 0), 0));
  const ingresos = suma("income");
  const gastos = suma("expense");
  return { ingresos, gastos, resultado: round2(ingresos - gastos) };
}

/** Saldo máximo y mínimo del mes en la simulación solo con el plan, o null si el mes no está en ella (p. ej., anterior al saldo). */
function previsionControlExtremosPlan(clave) {
  const filas = typeof lastPlannedSimulation !== "undefined" && Array.isArray(lastPlannedSimulation) ? lastPlannedSimulation : [];
  const fila = filas.find((row) => row?.detailMonthKey === clave);
  if (!fila || typeof previsionMetric !== "function") return null;
  const m = previsionMetric(fila);
  return Number.isFinite(m.max) && Number.isFinite(m.min) ? { maximo: round2(m.max), minimo: round2(m.min) } : null;
}

/** La previsión vigente del mes: el plan guardado de hoy y sus extremos (null si el mes no está en la simulación). */
function previsionControlVigente(mes) {
  const plan = previsionControlPlanGuardado(mes);
  const extremos = previsionControlExtremosPlan(mes.key);
  return { ...plan, maximo: extremos ? extremos.maximo : null, minimo: extremos ? extremos.minimo : null };
}

/** El real del mes con su cobertura: suma solo partidas con dato real. «Cerrado» = mes cerrado y todas las partidas con dato real. */
function previsionControlReal(mes, datos = planMesCollect(mes)) {
  const lineas = [...datos.income, ...datos.expense];
  const reales = lineas.filter((f) => f.hasActual);
  const suma = (lista) => round2(lista.filter((f) => f.hasActual).reduce((a, f) => a + Number(f.usado || 0), 0));
  // Por tipo, con su cobertura: las mismas sumas que el resultado (las usa «Comparar meses»; el bloque de un mes solo enseña el resultado).
  const tipo = (lista) => ({ suma: lista.some((f) => f.hasActual) ? suma(lista) : null, conDato: lista.filter((f) => f.hasActual).length, total: lista.length });
  const cerrado = previsionControlEstadoMes(mes.key).cerrado;
  const completo = lineas.length > 0 && reales.length === lineas.length;
  // Las partidas que impiden el real cerrado: las que no tienen dato real, y si son canceladas sin importe (H3, sin decidir).
  const faltan = lineas.filter((f) => !f.hasActual).map((f) => ({ label: f.label, cancelada: typeof actualAwareInfo === "function" && actualAwareInfo(f.row, mes)?.status === "cancelled" }));
  return {
    resultado: reales.length ? round2(suma(datos.income) - suma(datos.expense)) : null,
    maximo: null, minimo: null, // la app no guarda el saldo diario real del mes: no se inventa
    conDato: reales.length, total: lineas.length, mesCerrado: cerrado, cerrado: cerrado && completo, faltan,
    ingresos: tipo(datos.income), gastos: tipo(datos.expense),
  };
}

/**
 * Pura: desviación frente al original por indicador. Sin original, «sin-referencia» (no se calcula). Con real cerrado, real − original;
 * si no, previsión vigente − original; sin ninguna de las dos, sin calcular.
 */
function previsionControlReferenciaDesviacion(original, vigente, real) {
  const fuera = {};
  CONTROL_REFERENCIA_METRICAS.forEach(([k]) => {
    if (!original || !Number.isFinite(original[k])) { fuera[k] = { valor: null, base: "sin-referencia" }; return; }
    const base = real?.cerrado && Number.isFinite(real[k]) ? "real" : Number.isFinite(vigente?.[k]) ? "vigente" : null;
    fuera[k] = base ? { valor: round2((base === "real" ? real[k] : vigente[k]) - original[k]), base } : { valor: null, base: "sin-dato" };
  });
  return fuera;
}

/** Los meses que se pueden congelar ahora: los posteriores al de hoy que están en el plan y en la simulación. */
function previsionControlReferenciaCandidatos(mesActual) {
  return cuadroMandosAllMonths().filter((m) => m.key > mesActual).map((m) => {
    const extremos = previsionControlExtremosPlan(m.key);
    return extremos ? { mes: m.key, ...previsionControlPlanGuardado(m), ...extremos } : null;
  }).filter(Boolean);
}

/**
 * Congela los meses que aún no tienen referencia. Se llama al arrancar (en cuanto la simulación está hecha y, con sesión, cuando ha
 * llegado la nube) y cada vez que se pinta Control. No escribe con la sesión a medio cargar ni sobre un almacén que no es de este esquema.
 * Con sesión, la escritura programa la subida (ver previsionControlReferenciaEscribe). Devuelve los meses añadidos.
 */
function previsionControlReferenciaCaptura(disparador) {
  try {
    if (typeof lastPlannedSimulation === "undefined" || !lastPlannedSimulation?.length) return null;
    if (typeof remoteLoadPromise !== "undefined" && remoteLoadPromise) return null;
    if (typeof remoteUser !== "undefined" && remoteUser && typeof remoteLoadedUserId !== "undefined" && remoteLoadedUserId !== remoteUser.id) return null;
    // Un almacén que existe pero no es de este esquema (ilegible, o restaurado así de una copia) no se sobrescribe: no se entiende.
    const guardado = storageGet(storageKey(CONTROL_REFERENCIA_STORE), "");
    if (guardado && !previsionControlReferenciaReconocible(guardado)) return [];
    const hoy = isoLocalDate(new Date());
    const { store, anadidos } = previsionControlReferenciaAnade(previsionControlReferenciaCargar(), previsionControlReferenciaCandidatos(hoy.slice(0, 7)), {
      mesActual: hoy.slice(0, 7), ahora: new Date().toISOString(), disparador,
    });
    if (!anadidos.length) return [];
    previsionControlReferenciaEscribe(JSON.stringify(store));
    return anadidos;
  } catch {
    return null; // nunca rompe la app: se reintenta en el siguiente pintado
  }
}

/**
 * Escribe la captura. Con sesión, por el camino normal de los almacenes de la copia: storageSet() programa la subida
 * (scheduleLocalStoreSync → queueRemoteSave), así la referencia llega a la nube. Sin sesión no hay nube a la que subir, y ese camino solo
 * haría un guardado completo del estado (saveLocalSnapshot: motores, escenario, salud) mientras el hogar solo mira; se escribe la clave
 * sola, que nunca se pierde: al iniciar sesión, si la nube trae este almacén con menos meses, la fusión conserva los locales y programa
 * la subida; si no lo trae, el local no se toca y sube con el siguiente guardado (cualquier cambio del hogar).
 */
function previsionControlReferenciaEscribe(texto) {
  const clave = storageKey(CONTROL_REFERENCIA_STORE);
  const conNube = typeof remoteUser !== "undefined" && remoteUser && typeof supabaseClient !== "undefined" && supabaseClient;
  if (conNube) { storageSet(clave, texto); return; }
  try {
    window.localStorage.setItem(clave, texto);
  } catch {
    storageSet(clave, texto); // sin almacenamiento del navegador: el camino de siempre (memoria)
  }
}

/** Al arrancar: espera a la simulación (y a la nube, con sesión) y congela los meses futuros antes de que se editen. */
function previsionControlReferenciaAlArrancar(intentos = 80) {
  if (typeof lastPlannedSimulation === "undefined" || typeof setTimeout !== "function") return; // sin la app (pruebas de funciones)
  if (previsionControlReferenciaCaptura("arranque") !== null || intentos <= 0) return;
  setTimeout(() => previsionControlReferenciaAlArrancar(intentos - 1), 500);
}

/** El bloque de la referencia nunca rompe Control: si algo falla, Control sigue con su tabla. */
function previsionControlReferenciaSeguro(mes, datos) {
  try {
    return previsionControlReferenciaHtml(mes, datos);
  } catch {
    return "";
  }
}

/** Una cifra de Control con su signo y «€» en el mismo nodo (el ojo de cifras ocultas la tapa); sin dato, «—». La comparten el bloque de un mes y «Comparar meses». */
function previsionControlCifra(n) {
  return Number.isFinite(n) ? escapeHtml(`${n > 0 ? "+" : ""}${planV2InputValue(n)} €`) : "—";
}

/** Bloque «Original · Previsión vigente · Real» del mes elegido, con la desviación frente al original. */
// Filas 13 y 102–104. E3 se cancela al mostrar variaciones respecto al inicio.
function controlExcelSerie(plan) {
  const serie = [];
  for (const [i, mes] of plan.entries()) {
    const anterior = serie[i - 1];
    if (![mes.ingresos, mes.gastos].every(Number.isFinite)
      || (anterior && previousBudgetMonthKey(mes.key) !== anterior.key)) return [];
    const fuente = plan[Math.max(0, i - 1)];
    const resultado = round2(fuente.ingresos - mes.gastos);
    serie.push({
      key: mes.key, fuente: fuente.key, ingresos: fuente.ingresos, gastos: mes.gastos, resultado,
      maximo: round2((anterior?.maximo ?? 0) + resultado),
      minimo: round2((anterior?.minimo ?? 0) + (anterior?.ingresos ?? 0) - mes.gastos),
    });
  }
  return serie;
}

// La base solo vive en el campo de esta consulta. No se toma el saldo de hoy como apertura histórica.
function controlExcelBase(caja, actual) {
  const campo = caja.querySelector("#excelInicio");
  const error = caja.querySelector("#excelError");
  const salida = caja.querySelector(".excel-extremos");
  const calcular = () => {
    const texto = campo.value.trim();
    const valido = /^[-+]?(?:\d{1,12}|\d{1,3}(?:\.\d{3}){1,3})(?:,\d{1,2})?$/.test(texto);
    campo.setAttribute("aria-invalid", String(Boolean(texto && !valido)));
    error.textContent = texto && !valido ? "Usa hasta 12 cifras y coma para los céntimos. Por ejemplo, 1250,50." : "";
    salida.replaceChildren();
    if (!valido) return;
    const base = Math.round(Number(texto.replaceAll(".", "").replace(",", ".")) * 100);
    const total = variacion => previsionControlCifra((base + Math.round(variacion * 100)) / 100);
    salida.innerHTML = `<div>Máximo<strong>${total(actual.maximo)}</strong></div>
      <div>Mínimo<strong>${total(actual.minimo)}</strong></div>`;
  };
  campo.addEventListener("input", calcular);
  caja.querySelector(".excel-campo button").addEventListener("click", () => {
    campo.value = "";
    campo.dispatchEvent(new Event("input"));
    campo.focus();
  });
}

// Solo se coteja la fila técnica de origen. El nombre y el orden no identifican una partida.
function controlExcelGastos(mes, panel) {
  const salida = panel.querySelector(".excel-conciliacion");
  const partidas = planningSectionsForMonth("expense", mes).flatMap(seccion => seccion.rows.map(row => ({
    key: row.id == null || row.id === "" ? "" : seriesKeyForRow(row),
    label: displayLabelForRow(row), seccion: seccion.name,
    importe: plannedValueForVisualRow(row, mes),
    fila: !row.custom && !row.personalAllowance && Number.isSafeInteger(row.row) ? row.row : null,
  })));
  if (!partidas.length) {
    salida.textContent = "Sin partidas de gasto en el plan guardado de este mes.";
    return;
  }
  const motivos = {
    clave: "Identificador duplicado", fila: "Fila duplicada", "sin-clave": "Sin identificador",
    "sin-fila": "Sin fila", "fuera-de-rango": "Fila fuera de los intervalos",
  };
  const cifra = n => Number.isFinite(n) ? previsionControlCifra(n) : "Sin dato";
  const datos = FinanceControlExcelConciliacion.conciliar(partidas);
  function grupo(titulo, lista, estado, total) {
    return `<details class="excel-grupo">
      <summary><span>${titulo}<small>${lista.length} · ${estado}</small></span>
        ${total === undefined ? "" : `<strong>${cifra(total)}</strong>`}</summary>
      ${lista.length ? `<ul>${lista.map(p => `<li class="excel-partida">
        <div><span>${escapeHtml(p.label || "Sin nombre")}</span><strong>${cifra(p.firmado)}</strong></div>
        <small>${escapeHtml(p.seccion || "Sin sección")} · ${p.fila === null ? "" : `Fila ${p.fila} · `}${motivos[p.motivo] || (p.fila === 96 ? "Excluida" : "Incluida")}</small>
      </li>`).join("")}</ul>` : "<p>Sin partidas.</p>"}
    </details>`;
  }
  salida.innerHTML = `<p>Los gastos del plan guardado se restan. La fila 98 suma los grupos 39, 58 y 90 y excluye la fila 96. La correspondencia por fila de origen es provisional.</p>
    <div class="excel-total98"><span>Fila 98 · ${datos.completa ? "Total" : "Subtotal parcial"}</span><strong>${cifra(datos.total98)}</strong></div>
    <div class="excel-diferencia"><span>Diferencia · plan menos fila 98</span><strong>${cifra(datos.diferencia)}</strong></div>
    <p>${datos.completa ? "Todos los grupos tienen datos. Falta validar la correspondencia con la hoja." : "Conciliación pendiente. Solo se suman las partidas incluidas con fila única."}</p>
    ${datos.grupos.map(g => grupo(`Fila ${g.fila} · ${g.desde}–${g.hasta}`, g.partidas, "Incluidas", g.total)).join("")}
    ${grupo("Excluidas · fila 96", datos.excluidas, "Fuera de la suma")}
    ${grupo("Sin asignar", datos.sinAsignar, "Sin incluir")}
    ${grupo("Duplicadas", datos.duplicadas, "Sin incluir")}`;
}

// Antes de leer el importe visual comprobamos la celda original: el plan convierte el vacío en cero.
function controlExcelIngresosAjuste(mes) {
  const indice = sourcePlanningMonthForMonth(mes).index;
  return planningSectionsForMonth("income", mes).flatMap(seccion => seccion.rows
    .filter(row => !row.custom && !row.personalAllowance)
    .map(row => {
      const key = row.id == null || row.id === "" ? "" : seriesKeyForRow(row);
      if (row.row !== 8 && row.row !== 9) return { key }; // Detectar claves repetidas en otros ingresos.
      const previsto = seriesOverrideForRow(row, mes)?.planned;
      const origen = previsto === undefined || previsto === "" ? row.planned?.[indice] : previsto;
      const vacio = origen == null || String(origen).trim() === "";
      return {
        key, fila: row.row, label: displayLabelForRow(row),
        importe: vacio ? null : plannedValueForVisualRow(row, mes),
      };
    }));
}

function controlExcelAjuste(caja, mes, actual) {
  const panel = caja.querySelector(".excel-ajuste");
  const cuerpo = panel.querySelector(".excel-edicion");
  const apertura = caja.querySelector("#excelInicio");
  const { calcular, sumar, parsear } = FinanceExcelAjustes;
  const ingresos = controlExcelIngresosAjuste(mes);
  const origen = calcular(actual, ingresos);
  const cifra = n => Number.isFinite(n) ? previsionControlCifra(n) : "Pendiente";
  const motivos = { ausente: "Sin fila de origen", duplicada: "Fila duplicada", "sin-importe": "Sin importe" };
  function componente(c) {
    const titulo = `Fila ${c.fila}${c.label ? " · " + escapeHtml(c.label) : ""}`;
    return `<div data-ajuste-fila="${c.fila}">${c.estado === "ok"
      ? `<div class="excel-ajuste-linea"><span>${titulo}<small>Plan guardado</small></span><strong>${cifra(c.importe)}</strong></div>`
      : `<label for="excelFila${c.fila}">${titulo}<small>${motivos[c.estado]} · Ajuste manual (€)</small></label>
        <div class="excel-campo">
          <input id="excelFila${c.fila}" type="text" inputmode="decimal" autocomplete="off" maxlength="20" aria-describedby="excelManual excelError${c.fila}">
        </div><small id="excelError${c.fila}"></small>`}</div>`;
  }
  const manuales = origen.componentes.filter(c => c.estado !== "ok");
  cuerpo.innerHTML = `<p>Al mínimo sin ajustar (${cifra(actual.minimo)}) se suman los ingresos de las filas 8 y 9 de ${escapeHtml(planV2MonthName(mes.key))}. El máximo se mantiene.</p>
    ${manuales.length ? '<p id="excelManual">Completa las filas pendientes solo para esta consulta. Usa coma para los céntimos. Cero cuenta como importe. Los datos se borran al cambiar de mes o recargar.</p>' : ""}
    <div class="excel-ajuste-filas">${origen.componentes.map(componente).join("")}</div>
    <div class="excel-ajuste-resultado" role="status"></div>`;
  const extremos = (clase, titulo, max, min) => `<div class="${clase}"><h5>${titulo}</h5>
    <div class="excel-ajuste-linea"><span>Fila 106 · Máximo</span><strong>${cifra(max)}</strong></div>
    <div class="excel-ajuste-linea"><span>Fila 107 · Mínimo ajustado</span><strong>${cifra(min)}</strong></div></div>`;
  function actualizar() {
    const valores = {};
    for (const { fila } of manuales) {
      const campo = cuerpo.querySelector(`#excelFila${fila}`);
      valores[fila] = parsear(campo.value);
      const error = campo.value.trim() && valores[fila] === null;
      campo.setAttribute("aria-invalid", error ? "true" : "false");
      cuerpo.querySelector(`#excelError${fila}`).textContent = error ? "Importe inválido. Usa hasta 12 cifras y coma para los céntimos." : "";
    }
    const { maximo, minimo, ajuste } = calcular(actual, ingresos, valores);
    const base = parsear(apertura.value);
    cuerpo.querySelector(".excel-ajuste-resultado").innerHTML = `
      <div class="excel-ajuste-linea excel-ajuste-total"><span>Ajuste · filas 8 y 9</span><strong>${cifra(ajuste)}</strong></div>
      ${extremos("excel-ajuste-variaciones", "Variación acumulada", maximo, minimo)}
      ${base === null ? "<p>Introduce un saldo inicial válido arriba para ver los saldos ajustados.</p>"
        : extremos("excel-ajuste-saldos", "Con el saldo inicial", sumar(maximo, base), sumar(minimo, base))}`;
  }
  actualizar();
  cuerpo.addEventListener("input", actualizar);
  apertura.addEventListener("input", actualizar);
}

// Cada corte parte del origen del plan, incluso al cambiar de año.
// Un hueco invalida el arrastre posterior sin retirar los meses anteriores.
function controlExcelAnual(ano, plan) {
  if (!/^\d{4}$/.test(ano)) throw new Error("Año no válido");
  const cifra = previsionControlCifra;
  const fila = (clave) => {
    const indice = plan.findIndex(m => m.key === clave);
    const mes = indice < 0 ? null : controlExcelSerie(plan.slice(0, indice + 1)).at(-1);
    const nombre = escapeHtml(planV2MonthName(clave));
    if (!mes) return `<li data-excel-fila="${clave}"><span>${nombre}</span>
      <strong>${indice < 0 ? "Sin datos" : "Sin arrastre"}</strong></li>`;
    return `<li data-excel-fila="${clave}">
      <button type="button" data-excel-detalle="${clave}"><span class="excel-lector">Ver detalle de </span>${nombre}</button>
      <span data-excel-origen>Ingresos de ${escapeHtml(planV2MonthName(mes.fuente))}</span>
      <span class="excel-edicion" data-excel-resultado>Resultado <strong>${cifra(mes.resultado)}</strong></span>
      <span class="excel-edicion" data-excel-maximo>Máximo <strong>${cifra(mes.maximo)}</strong></span>
      <span class="excel-edicion" data-excel-minimo>Mínimo <strong>${cifra(mes.minimo)}</strong></span>
    </li>`;
  };
  return Array.from({ length: 12 }, (_, i) => fila(`${ano}-${String(i + 1).padStart(2, "0")}`)).join("");
}

function controlExcelConsulta(clave, caja) {
  const meses = cuadroMandosAllMonths().filter(m => Number.isInteger(m.planningIndex));
  const anos = new Set([clave.slice(0, 4), ...meses.map(m => m.key.slice(0, 4))]);
  caja.innerHTML = `<div class="excel-nav">
      <button type="button" data-excel-anual>Ver año natural</button>
    </div>
    <div data-excel-mensual></div>
    <div class="excel-ano" hidden>
      <div class="excel-nav">
        <label>Año natural <select data-excel-ano>${[...anos].sort().map(a =>
          `<option${a === clave.slice(0, 4) ? " selected" : ""}>${escapeHtml(a)}</option>`).join("")}</select></label>
        <button type="button" data-excel-inicio>Volver a ${escapeHtml(planV2MonthName(clave))}</button>
      </div>
      <p>Elige un mes para ver el detalle. Al cambiar de mes se borran los importes manuales.</p>
      <p>Máximo y mínimo son variaciones desde el inicio del plan, sin saldo inicial ni ajustes. Si falta un mes, los siguientes quedan sin arrastre.</p>
      <p class="excel-privado">Muestra las cifras para consultar los resultados.</p>
      <ol aria-label="Resultados mensuales"></ol>
    </div>`;
  const mensual = caja.querySelector("[data-excel-mensual]");
  const anual = caja.querySelector(".excel-ano");
  const selector = anual.querySelector("select");
  const lista = anual.querySelector("ol");
  const boton = caja.querySelector("[data-excel-anual]");
  let actual = clave;
  let origen;
  const pintar = () => {
    try {
      const plan = meses.filter(m => m.key.slice(0, 4) <= selector.value)
        .map(m => ({ key: m.key, ...previsionControlPlanGuardado(m) }));
      lista.innerHTML = controlExcelAnual(selector.value, plan);
    } catch {
      const otro = anos.size > 1 ? " o prueba otro año" : "";
      lista.innerHTML = `<li role="alert">No se pudo leer el año. Vuelve al mes para intentarlo de nuevo${otro}.</li>`;
    }
  };
  const abrirMes = (key, desde) => {
    if (actual !== key) {
      try {
        controlExcelLectura(key, mensual);
        actual = key;
      } catch {
        mensual.textContent = "No se pudo leer el mes. Vuelve al año para intentarlo de nuevo.";
        actual = null;
      }
    }
    origen = desde;
    boton.toggleAttribute("data-excel-volver", !!origen);
    boton.textContent = origen ? `Volver al año ${selector.value}` : "Ver año natural";
    anual.hidden = true;
    mensual.hidden = boton.parentElement.hidden = false;
    boton.focus();
  };
  boton.addEventListener("click", () => {
    // Un aviso de error no es un año leído: al volver a entrar se reintenta.
    if (!lista.querySelector("[data-excel-fila]")) pintar();
    mensual.hidden = boton.parentElement.hidden = true;
    anual.hidden = false;
    (origen || selector).focus();
  });
  selector.addEventListener("change", pintar);
  anual.querySelector("[data-excel-inicio]").addEventListener("click", () => abrirMes(clave));
  lista.addEventListener("click", event => {
    const desde = event.target.closest("[data-excel-detalle]");
    if (desde) abrirMes(desde.dataset.excelDetalle, desde);
  });
  controlExcelLectura(clave, mensual);
}

function controlExcelLectura(clave, caja) {
  const meses = cuadroMandosAllMonths().filter(m => Number.isInteger(m.planningIndex) && m.key <= clave);
  const serie = controlExcelSerie(meses.map(m => ({ key: m.key, ...previsionControlPlanGuardado(m) })));
  const actual = serie.at(-1);
  if (!actual || actual.key !== clave) {
    caja.textContent = "Hace falta una serie de meses consecutivos del plan hasta este mes.";
    return;
  }
  const nombre = k => escapeHtml(planV2MonthName(k));
  const cifra = previsionControlCifra;
  const previo = serie.at(-2);
  const fila = (titulo, origen, importe) => `<div><dt>${titulo}<small>${origen}</small></dt><dd>${cifra(importe)}</dd></div>`;
  caja.innerHTML = `<div class="excel-hoja">
    <div><h5>Resultado · ${nombre(clave)}</h5>
      <dl>${fila("Ingresos", nombre(actual.fuente), actual.ingresos)}
      <div><dt class="excel-lector">Gastos</dt><dd class="excel-detalle"><details class="excel-gastos">
        <summary><span>Gastos<small>${nombre(clave)} · Desglose</small></span><strong>${cifra(-actual.gastos)}</strong></summary>
        <p class="excel-privado">Muestra las cifras para revisar las partidas.</p>
        <div class="excel-conciliacion"></div>
      </details></dd></div>
      ${fila("Resultado del mes", "Ingresos menos gastos", actual.resultado)}</dl>
    </div>
    <div><h5>Variación acumulada</h5>
      <p>Desde el inicio de ${nombre(serie[0].key)}, sin sumar el saldo inicial.</p>
      <dl>${fila("Máx. de la hoja", "Con los ingresos aplicados", actual.maximo)}
      ${fila("Mín. de la hoja", "Antes de esos ingresos", actual.minimo)}</dl>
    </div>
    </div>
    <div class="excel-base">
      <h5>Saldos con el importe inicial</h5>
      <div class="excel-edicion">
        <label for="excelInicio">Saldo al 1 de ${nombre(serie[0].key)} (€)</label>
        <div class="excel-campo">
          <input id="excelInicio" type="text" inputmode="decimal" autocomplete="off" maxlength="20" placeholder="Ej. 1.250,50" aria-describedby="excelAyuda excelError">
          <button type="button" class="e19-btn e19-btn-secondary">Borrar</button>
        </div>
        <small id="excelAyuda">Solo para esta consulta. Se borra al cambiar de mes o recargar.</small>
        <small id="excelError"></small>
      </div>
      <p class="excel-privado">Muestra las cifras para consultar los saldos.</p>
      <div class="excel-extremos" role="status"></div>
    </div>
    <details class="excel-ajuste">
      <summary>Ajustar el mínimo · ${nombre(clave)}</summary>
      <p class="excel-privado">Muestra las cifras para revisar el ajuste.</p>
      <div class="excel-edicion"></div>
    </details>
    <details class="excel-historico">
      <summary>Comparar con el histórico</summary>
      <p class="excel-privado">Muestra las cifras para comparar el mes.</p>
      <div class="excel-edicion">
        <p>Introduce los valores de tu hoja para <strong class="excel-periodo"></strong>. La diferencia es el plan actual menos tu referencia, sin el ajuste de las filas 8 y 9.</p>
        <p>Las referencias son temporales. Se borran al cambiar de mes o recargar. La simulación diaria conserva su propio original.</p>
        <p role="status"></p>
        <div class="excel-referencias"></div>
        <button type="button" class="e19-btn e19-btn-secondary">Borrar referencias</button>
      </div>
    </details>
    <details class="excel-pasos"><summary>Cómo se calcula el arrastre</summary>
      <p>La primera columna usa sus propios ingresos. A partir de la segunda, cada columna toma los del mes anterior. Los gastos siempre son del mes seleccionado.</p>
      <dl>${fila("Máx. anterior", previo ? nombre(previo.key) : "Inicio de la serie", previo?.maximo ?? 0)}
      ${fila("Mín. anterior", previo ? nombre(previo.key) : "Inicio de la serie", previo?.minimo ?? 0)}
      ${fila("Ingresos para el mínimo", previo ? nombre(previo.fuente) : "Sin columna anterior", previo?.ingresos ?? 0)}</dl>
      <p>El máximo suma el resultado al máximo anterior. El mínimo suma al mínimo anterior los ingresos de la columna anterior y descuenta los gastos actuales.</p>
      <p>Se usan todas las partidas del plan guardado, sin ajustes ni datos reales. Los extremos diarios siguen en la simulación.</p>
    </details>`;
  controlExcelBase(caja, actual);
  const historico = caja.querySelector(".excel-historico");
  historico.addEventListener("toggle", () => {
    if (!historico.open || historico.querySelector("input")) return;
    try {
      FinanceExcelHistorico.montar(caja, actual, planV2MonthName(clave), cifra);
    } catch {
      historico.querySelector(".excel-edicion").textContent = "No se pudo abrir la comparación. El plan sigue disponible.";
    }
  });
  const ajuste = caja.querySelector(".excel-ajuste");
  ajuste.addEventListener("toggle", () => {
    const contenido = ajuste.querySelector(".excel-edicion");
    if (!ajuste.open || contenido.hasChildNodes()) return;
    try {
      controlExcelAjuste(caja, meses.at(-1), actual);
    } catch {
      contenido.textContent = "No se pudo calcular el ajuste. Los extremos sin ajustar siguen disponibles.";
    }
  });
  const gastos = caja.querySelector(".excel-gastos");
  gastos.addEventListener("toggle", () => {
    if (!gastos.open || gastos.querySelector(".excel-conciliacion").hasChildNodes()) return;
    try {
      controlExcelGastos(meses.at(-1), gastos);
    } catch {
      gastos.querySelector(".excel-conciliacion").textContent = "No se pudo leer el desglose. El plan sigue disponible.";
    }
  });
}

function previsionControlReferenciaHtml(mes, datos) {
  const original = previsionControlReferenciaCargar().meses[mes.key] || null;
  const vigente = previsionControlVigente(mes);
  const real = previsionControlReal(mes, datos);
  const desv = previsionControlReferenciaDesviacion(original, vigente, real);
  const cifra = previsionControlCifra;
  const dd = (k, valor, nota = "") => `<div><dt>${escapeHtml(CONTROL_REFERENCIA_METRICAS.find(([m]) => m === k)[1])}</dt><dd data-control-ref-valor="${k}">${cifra(valor)}${nota ? `<small>${escapeHtml(nota)}</small>` : ""}</dd></div>`;
  const bloque = (id, titulo, sub, cuerpo, extra = "") => `<section class="control-ref-bloque" data-control-ref="${id}" aria-labelledby="controlRef_${id}">
      <h4 id="controlRef_${id}">${escapeHtml(titulo)}</h4><p class="control-ref-sub">${escapeHtml(sub)}</p>${extra}<dl>${cuerpo}</dl></section>`;
  const fecha = (iso) => (iso && !Number.isNaN(new Date(iso).getTime()) ? displayShortDate(isoLocalDate(new Date(iso))) : "");
  const capturado = fecha(original?.capturadoEl);
  const conflictos = (previsionControlReferenciaCargar().conflictos || []).filter((c) => c.mes === mes.key);
  const avisoConflicto = original && conflictos.length
    ? `<p class="control-ref-sub" data-control-ref-conflicto>Al sincronizar llegó otra captura de este mes${conflictos.map((c) => fecha(c.descartado?.capturadoEl)).filter(Boolean).length ? ` (del ${escapeHtml(conflictos.map((c) => fecha(c.descartado?.capturadoEl)).filter(Boolean).join(", "))})` : ""}; se conserva la primera congelada y la otra queda guardada en el registro.</p>`
    : "";
  // Por qué un mes cerrado no llega a «real cerrado»: las partidas sin dato real, por su nombre (las canceladas sin importe, H3, se dicen).
  const nombres = real.faltan.slice(0, 6).map((f) => `${f.label}${f.cancelada ? " (cancelada sin importe)" : ""}`);
  const resto = real.faltan.length - nombres.length;
  const avisoFaltan = real.mesCerrado && !real.cerrado && real.faltan.length
    ? `<p class="control-ref-sub" data-control-ref-faltan>No es real cerrado: falta el dato real de ${escapeHtml(nombres.join(", "))}${resto > 0 ? ` y ${resto} más` : ""}.${real.faltan.some((f) => f.cancelada) ? " Una partida cancelada sin importe cuenta como sin dato hasta que se decida cómo tratarla (H3)." : ""}</p>`
    : "";
  const subOriginal = original ? `Congelado el ${capturado || "día de la captura"} · plan guardado, sin borradores ni reales` : "Sin referencia: este mes no se congeló antes de empezar";
  const sinSaldoVigente = vigente.maximo === null ? "fuera de la simulación" : "simulado";
  const subReal = `${real.conDato} de ${real.total} ${real.total === 1 ? "partida" : "partidas"} con dato real · ${real.cerrado ? "real cerrado" : real.mesCerrado ? "mes cerrado con registro incompleto" : "mes sin cerrar"}`;
  const baseTexto = { real: "real − original", vigente: "previsión vigente − original", "sin-referencia": "sin referencia", "sin-dato": "sin dato con que comparar" };
  return `<section class="control-referencia" aria-labelledby="controlRefTitulo" data-control-referencia>
    <h4 id="controlRefTitulo" class="control-ref-titulo">Original, previsión vigente y real · ${escapeHtml(planV2MonthName(mes.key))}</h4>
    <details class="excel-control" data-excel-mes="${escapeHtml(mes.key)}">
      <summary><span>Como en Excel<small>Plan guardado · arrastre mensual</small></span></summary>
      <div data-excel-lectura></div>
    </details>
    <div class="control-ref-bloques">
      ${bloque("original", "Original", subOriginal, original
        ? CONTROL_REFERENCIA_METRICAS.map(([k]) => dd(k, original[k], k === "resultado" ? "" : "simulado")).join("")
        : CONTROL_REFERENCIA_METRICAS.map(([k]) => dd(k, null, "Sin referencia")).join(""), avisoConflicto)}
      ${bloque("vigente", "Previsión vigente", "Plan guardado hoy; los borradores entran al guardarlos", [
        dd("resultado", vigente.resultado), dd("maximo", vigente.maximo, sinSaldoVigente), dd("minimo", vigente.minimo, sinSaldoVigente)].join(""))}
      ${bloque("real", "Real", subReal, [
        dd("resultado", real.resultado, real.resultado === null ? "sin dato real" : real.cerrado ? "" : "parcial: no es el resultado del mes"),
        dd("maximo", null, "real: no disponible · la app no guarda el saldo diario real"), dd("minimo", null, "real: no disponible · la app no guarda el saldo diario real")].join(""), avisoFaltan)}
      ${bloque("desviacion", "Desviación frente al original", original ? (real.cerrado ? "Resultado: real cerrado − original" : "Sin real cerrado: previsión vigente − original") : "Sin referencia: no se calcula",
        CONTROL_REFERENCIA_METRICAS.map(([k]) => dd(k, desv[k].valor, baseTexto[desv[k].base])).join(""))}
    </div>
    <p class="e19-kpi-note">El original se congela una vez, antes de empezar el mes, y no cambia al editar el plan, registrar reales ni recalcular. Resultado: ingresos − gastos del plan. Saldos máximo y mínimo: los simulados de la previsión mensual; el real no está disponible porque la app no guarda el saldo diario real. La desviación usa el real solo con el mes cerrado y todas sus partidas con dato real; si no, la previsión vigente.</p>
  </section>`;
}

/** Control de cuentas. Solo lee el pulso bancario y el tramo ya calculado de Agenda. */
let previsionControlClave = "";
// §10: la ventana de «Comparar meses» (3, 6 o 12) y si con 12 se ven las 17 filas. En memoria, la URL y `history.state`; nunca en almacenamiento.
let previsionControlVentana = 3;
let previsionControlDetalle = false;
// «Comparar meses › Por partidas» (views/control-meses-partidas.js): el modo vive en la URL (`&vista=partidas`) y el historial; los grupos desplegados,
// solo en memoria (al recargar, plegados). Nada en almacenamiento.
let previsionControlVista = "totales";
const previsionControlPartidasAbiertos = new Set();

/** #869: Control financiero no depende de V3, Agenda ni Tabler; solo de que estén el pulso bancario y el libro de ocurrencias. */
function previsionControlDisponible() {
  return typeof balancePulseAccounts === "function" && Boolean(globalThis.FinanceCanonicalOcurrencias);
}

/** «Comparar meses» (views/control-meses.js) bajo el seguimiento mensual, con el mismo mes que el bloque de un mes. Si algo falla, Control sigue sin él. */
function previsionControlCompararSeguro(clave) {
  try {
    const mes = previsionControlMesElegido(clave);
    return mes && globalThis.FinanceControlMeses ? globalThis.FinanceControlMeses.html(mes.key, { ventana: previsionControlVentana, detalle: previsionControlDetalle, vista: previsionControlVista, abiertos: previsionControlPartidasAbiertos }) : "";
  } catch {
    return "";
  }
}

function previsionControlCuentas(datos, today) {
  if (!previsionControlDisponible()) return "";
  const cuentas = balancePulseAccounts();
  const saldos = cuentas.map(({ label, known }) => {
    const disponible = Number.isFinite(known.value);
    // H8: el origen solo se rotula si se puede comprobar (un extracto, o un saldo declarado con su fecha). Sin fecha, «sin fecha»: en
    // «Auto por fecha» el saldo es una estimación del plan y no se presenta como declarado.
    const verificable = known.source === "extracto" || (known.source === "declarado" && Boolean(known.date));
    const origen = verificable ? (known.source === "extracto" ? "Extracto" : "Saldo declarado") : known.source === "estimado" ? "Estimado" : "";
    const rotulo = [origen, known.date ? displayShortDate(known.date) : "sin fecha"].filter(Boolean).join(" · ");
    return `<div><dt>${escapeHtml(label)}</dt><dd>${disponible ? escapeHtml(formatAmountField(known.value) + " €") : "Sin saldo"}
      <small>${disponible ? escapeHtml(rotulo) : "Actualiza el saldo o importa un extracto"}</small></dd></div>`;
  }).join("");
  const fechas = new Set(cuentas.map((c) => c.known.date).filter(Boolean));
  const filas = datos.items.slice(0, 5).map((item) => `<li>
    <time datetime="${escapeHtml(item.date)}">${escapeHtml(previsionV2Fecha(item.date, today))}</time>
    <span>${escapeHtml(item.label)}<small>${item.certeza === "probable" ? "Día estimado" : "Día conocido"}</small></span>
    <strong>${item.kind === "income" ? "+" : "−"}${escapeHtml(money(item.amount))}</strong>
  </li>`).join("");
  return `<dl class="agenda-saldos">${saldos}</dl>
    ${fechas.size > 1 ? '<p class="e19-kpi-note">Las cuentas tienen fechas distintas. Actualiza los saldos para compararlos.</p>' : ""}
    <div class="control-acciones">
      <button type="button" class="e19-btn e19-btn-primary" data-prevision-v2-nav="registrar" data-control-saldos>Actualizar saldos</button>
      <button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-nav="datos-importar">Importar extracto</button>
      <button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-nav="movements">Ver movimientos reales</button>
    </div>
    <h3>Seguimiento mensual</h3>
    <div data-control-matriz>${previsionControlMes(previsionControlClave || today.slice(0, 7))}</div>
    <div data-control-comparar>${previsionControlCompararSeguro(previsionControlClave || today.slice(0, 7))}</div>
    <h3>Próximos movimientos del plan · próximos ${datos.dias} días</h3>
    <p class="e19-kpi-note">Hasta cinco cobros y pagos con fecha en los próximos ${datos.dias} días: la ventana es la misma que tiene elegida la Agenda de la previsión. La previsión usa el saldo del plan y conserva los filtros de Agenda por separado.</p>
    ${filas ? `<ul>${filas}</ul>` : "<p>Sin cobros ni pagos con fecha en este periodo.</p>"}
    <button type="button" class="e19-btn e19-btn-secondary" data-control-agenda>${previsionV2AgendaActiva() ? "Revisar fechas en Agenda" : "Ver la previsión"}</button>`;
}

function previsionV2Html({ rows, today, floor, horizonte }) {
  const { tramo, puntos } = previsionV2Serie(rows, today, horizonte);
  if (!tramo.length) return `<p class="hoy-v2-pending">Sin previsión desde hoy: pon los saldos para que la app pueda prever.</p>`;
  const segmentado = `<div class="registrar-mes-filters prev-v2-horizontes" role="group" aria-label="Horizonte de la previsión">${PREVISION_V2_HORIZONTES
    .map((h) => `<button type="button" class="registrar-mes-filter${h.id === horizonte.id ? " is-active" : ""}" data-prevision-v2-horizonte="${h.id}" aria-pressed="${h.id === horizonte.id}">${escapeHtml(h.label)}</button>`)
    .join("")}</div>`;
  // Un escenario guardado que ya no está (archivado, aplicado o borrado en Escenarios) deja de compararse.
  if (previsionV2Escenario.startsWith(PREVISION_V2_GUARDADO) && !previsionV2Guardados().some((entry) => `${PREVISION_V2_GUARDADO}${entry.id}` === previsionV2Escenario)) previsionV2Escenario = "";
  // PV-5 (views/prevision-sin-inciertos.js): sin ?v3=1 o sin candidatos en el horizonte, no hay entrada; si estaba elegida, se vuelve a la vista de antes.
  const SI = globalThis.FinancePrevisionSinInciertos;
  const sinInciertos = SI?.preparar({ rows, today, to: tramo.at(-1).date, floor }) || null;
  if (SI && previsionV2Escenario === SI.ID && !sinInciertos?.disponible) previsionV2SinInciertosCerrar();
  const prueba = !previsionV2Escenario ? null
    : SI && previsionV2Escenario === SI.ID ? sinInciertos.prueba()
    : previsionV2Escenario.startsWith(PREVISION_V2_GUARDADO) ? previsionV2PruebaGuardada(previsionV2Escenario.slice(PREVISION_V2_GUARDADO.length), rows, today, tramo.at(-1).date, floor)
    : previsionV2Segunda ? previsionV2PruebaDoble([previsionV2Escenario, previsionV2Segunda], rows, today, tramo.at(-1).date, floor)
    : previsionV2Prueba(previsionV2Escenario, rows, today, tramo.at(-1).date, floor);
  const hitos = previsionV2Hitos(tramo, today);
  const agendaActiva = previsionV2AgendaActiva();
  const rango = horizonte.id === "3m" ? previsionV2Rango(rows, today) : null; // FX-10 PR-3
  previsionV2Ultimo = { tramo, puntos, today, floor, horizonte, prueba, rows, rango };
  const cambios = previsionV2Cambios({ rows, tramo, today, horizonte });
  // DEC-30: con las filas del plan, no las de una prueba. Debajo del gráfico y del panel del día: dentro del titular empujaba el
  // gráfico fuera de la primera pantalla (a 1440 × 900, y en el móvil).
  const semana = previsionV2SemanaFrase(rows, today);
  // N61 (D-N72, 4/12/2026): la Previsión en tres preguntas, por este orden: ¿Llego? (la cifra, el gráfico y lo que lo arregla o lo que
  // viene), ¿Por qué ha cambiado? (el mes al ritmo real y los supuestos que más pesan) y ¿Me fío? (N55 con el gasto variable y la
  // calidad). Lo demás (plan B y mapa anual de pagos) pasa a «Más herramientas de previsión», plegado (previsionV2Herramientas).
  // Las preguntas son antetítulos, no titulares (XGO-01): ordenan sin añadir superficie. Una pregunta sin nada debajo no sale.
  const pregunta = (id, texto, cuerpo) => (cuerpo.trim() ? `<section class="prev-v2-pregunta" aria-labelledby="prevV2Pregunta${id}">
      <p class="prev-v2-pregunta-titulo" id="prevV2Pregunta${id}">${texto}</p>
      ${cuerpo}
    </section>` : "");
  // «Qué ha cambiado desde tu visita» (FX-40) con su hoja y el puente del fin de año (WP-43) dejan la cifra principal y abren esta pregunta.
  const cambioHtml = previsionV2CambioHtml(cambios, { today, horizonte });
  const porQue = `${cambioHtml ? `<div class="e19-card prev-v2-porque">${cambioHtml}</div>` : ""}
    ${previsionV2RitmoHtml({ rows, today })}
    ${previsionV2SupuestosHtml({ rows, today })}`;
  const meFio = previsionV2MeFioHtml(today);
  const acierto = globalThis.aciertoMesHtml?.(globalThis.FinanceCanonicalAciertoMes, today) || ""; // PV-7 (acierto-mes-ui.js)
  return `${segmentado}
    <section class="prev-v2-pregunta" aria-labelledby="prevV2PreguntaLlego">
    <p class="prev-v2-pregunta-titulo" id="prevV2PreguntaLlego">¿Llego?</p>
    <article class="e19-card prev-v2-card con-dia">
      ${previsionV2HeroHtml({ tramo, horizonte, floor, today, confianza: previsionV2Confianza(tramo, today), cambios: false })}
      ${SI ? SI.fraseHtml(prueba, today) : "" /* PV-5: la comparación en texto, antes del gráfico */}
      ${previsionV2GraficoHtml({ puntos, floor, today, horizonte, prueba, hitos: hitos.hitos, rango })}
      <div class="prev-v2-dia-hueco">${previsionV2DiaHtml(previsionV2Ultimo, previsionV2DiaElegido(previsionV2Ultimo))}</div>
      <div class="prev-v2-atajos-hueco">${previsionV2AtajosHtml(previsionV2Ultimo, previsionV2DiaElegido(previsionV2Ultimo))}</div>
      ${semana ? `<p class="prev-v2-semana">${escapeHtml(semana)}</p>` : ""}
      <div class="prev-v2-comparar-bloque">${previsionV2VistaHtml()}${previsionV2CompararHtml(prueba, today, sinInciertos)}</div>
    </article>
    ${previsionV2AnualHtml({ rows, today, floor, horizonte, prueba })}
    ${previsionV2ArregloHtml({ tramo, floor, today })}
    ${previsionV2PesoHtml({ today })}
    ${previsionV2PuntualHtml(today)}
    ${previsionV2TraspasoHtml({ tramo, floor, today })}
    ${previsionV2CargosHtml({ rows, today })}
    ${previsionV2PorRevisarHtml({ rows, today, floor })}
    ${agendaActiva ? `<p class="prev-v2-agenda-enlace"><button type="button" class="hoy-v2-link" data-plan-agenda-ver>Ver la agenda de cobros y pagos ›</button></p>` : ""}
    ${previsionV2LoQueVieneHtml({ hitos, today })}
    </section>
    ${pregunta("PorQue", "¿Por qué ha cambiado?", porQue)}
    ${pregunta("MeFio", "¿Me fío?", `${meFio}${acierto}
      <p class="e19-kpi-note prev-v2-calidad"><button type="button" class="hoy-v2-link" data-prevision-v2-nav="prevision">Rango probable, calidad del dato y acierto de la caja</button></p>`)}
    <p class="prev-v2-mas">
      <button type="button" class="hoy-v2-link" data-prevision-v2-detalle>Ver todo el detalle</button>
    </p>
    ${agendaActiva ? `<div class="prev-v2-parte-agenda">
      ${globalThis.FinanceColaFechas?.html({ rows, today, floor }) || "" /* PV-6 (views/cola-fechas.js), plegada */}
      ${previsionV2AgendaHtml({ rows, today, floor })}
    </div>` : ""}`;
}

/** La pestaña Agenda no existe en «Ver todo el detalle» (la tabla de siempre): al pedirla se vuelve a la previsión nueva. */
function previsionV2SalirDetalle() {
  if (!previsionV2Detalle) return;
  previsionV2Detalle = false;
  previsionV2Render();
}

/** En qué línea del medidor cuenta lo que se toca: la Agenda y Previsión comparten caja y manejadores. */
const previsionV2MedidorDe = (el) => (el.closest(".prev-v2-parte-agenda") ? "agenda" : "prevision-v2");

/** Plan › Agenda desde cualquier sitio (Hoy, Previsión, Control), con el foco en su título. */
function planAgendaVer() {
  if (qs("plan")?.hidden) {
    history.pushState(null, "", "#plan");
    setActiveView("plan");
  }
  setPlanTab("agenda");
  const titulo = qs("prevV2AgendaTitulo") || qs("planAgendaVacia");
  titulo?.setAttribute("tabindex", "-1");
  titulo?.focus({ preventScroll: true });
  qs("planTabs")?.scrollIntoView({ block: "nearest" });
}

// N61 · «Más herramientas de previsión»: con la v2 pintada, el plan B (WP-38) y el mapa anual de pagos grandes (WP-49) entran en un
// desplegable, sin tocar su contenido ni a quien los pinta (contingencia-ui.js, mapa-pagos-ui.js: los buscan por id). Sin la v2 (tema
// clásico o «Ver todo el detalle») vuelven a su sitio de siempre. Si el plan B salta, el desplegable lo dice en su resumen y se abre.
const PREVISION_V2_HERRAMIENTAS = ["planBCard", "mapaPagosCard"];
let previsionV2HerramientasAbierto = false;
let previsionV2HerramientasSaltaba = false; // se abre solo al pasar a «salta»: si lo cerráis con el aviso puesto, no se reabre en cada repintado

function previsionV2Herramientas(on) {
  const plegable = qs("prevV2Herramientas");
  const tarjetas = PREVISION_V2_HERRAMIENTAS.map((id) => qs(id)).filter(Boolean);
  const puente = qs("puenteCard");
  if (!on) {
    if (!plegable) return false;
    const [planB, mapa] = [qs("planBCard"), qs("mapaPagosCard")];
    if (planB && puente) puente.before(planB);
    if (mapa && puente) puente.after(mapa);
    plegable.remove();
    return false;
  }
  if (!tarjetas.length || !puente) return false;
  let details = plegable;
  if (!details) {
    details = document.createElement("details");
    details.id = "prevV2Herramientas";
    details.className = "e19-card prev-v2-herramientas";
    details.innerHTML = `<summary></summary><div class="prev-v2-herramientas-cuerpo"></div>`;
    details.addEventListener("toggle", () => { previsionV2HerramientasAbierto = details.open; });
    puente.before(details);
  }
  const cuerpo = details.querySelector(".prev-v2-herramientas-cuerpo");
  tarjetas.forEach((tarjeta) => { if (tarjeta.parentElement !== cuerpo) cuerpo.appendChild(tarjeta); });
  const salta = Boolean(qs("planBCuerpo")?.querySelector('[data-planb-status="triggered"]'));
  const resumen = `Más herramientas de previsión · plan B del hogar y mapa anual de pagos grandes${salta ? " · ⚠ se cumple vuestro plan B" : ""}`;
  const summary = details.querySelector("summary");
  if (summary.textContent !== resumen) summary.textContent = resumen;
  if ((salta && !previsionV2HerramientasSaltaba) || previsionV2HerramientasAbierto) details.open = true;
  previsionV2HerramientasSaltaba = salta;
  return true;
}

/** Abre «Más herramientas» y lleva a una de sus tarjetas (el aviso del plan B en Cierre, el enlace al mapa de pagos). */
function previsionV2AbrirHerramienta(id, reintento = false) {
  previsionV2HerramientasAbierto = true; // si aún no está pintado, el siguiente pintado lo abre
  const details = qs("prevV2Herramientas");
  if (details) details.open = true;
  else if (!reintento && typeof requestAnimationFrame === "function") requestAnimationFrame(() => previsionV2AbrirHerramienta(id, true));
  const tarjeta = qs(id);
  const titulo = tarjeta?.querySelector("h3");
  if (!tarjeta) return false;
  tarjeta.scrollIntoView({ block: "start" });
  titulo?.setAttribute("tabindex", "-1");
  titulo?.focus({ preventScroll: true });
  return true;
}

/** Lo llama renderPlanPrevision() (app.js). Devuelve true si ha pintado la v2. */
// Cómo se llama un campo para reconocerlo después de repintar: su id o sus datos, y la acción de la Agenda en la que está. Solo la hoja de la Agenda y su
// buscador, que conservan lo escrito: en los demás campos se seguiría tecleando sobre otro valor. Nunca un botón: Intro podría aplicar algo que ha cambiado.
function previsionV2FocoFirma(el) {
  const caja = el.closest("[data-registrar], [data-importe], [data-serie-fecha], [data-agenda-fijar]");
  if (el.tagName === "BUTTON" || (!caja && el.type !== "search" && !el.matches("[data-agenda-filtros] > summary"))) return "";
  const de = caja?.dataset || {};
  return JSON.stringify([el.tagName, el.id, el.name || "", el.type === "radio" ? el.value : "", el.dataset, caja?.tagName || "", de.registrar || "", de.importe || "", de.serieFecha || "", de.mesFecha || ""]);
}

/** El editor de fecha abierto, con el día elegido. Solo se repone si el movimiento sigue en la misma fecha; lo revisado, no: puede haber cambiado algo. */
function previsionV2FechaAbierta(box) {
  const editor = box.querySelector("details[data-fecha-item][open]");
  if (!editor) return () => {};
  const { serieFecha, mesFecha, fechaBase } = editor.dataset;
  const elegida = editor.querySelector('input[type="date"]').value;
  return () => {
    const [nuevo, otro] = [...box.querySelectorAll("details[data-fecha-item]")].filter((el) => el.dataset.serieFecha === serieFecha && el.dataset.mesFecha === mesFecha && el.dataset.fechaBase === fechaBase);
    if (!nuevo || otro) return;
    nuevo.open = true;
    if (elegida) nuevo.querySelector('input[type="date"]').value = elegida;
  };
}

/** «Fijar el día» abierto, con el día escrito. Solo se repone en la misma línea, si sigue abierta y el movimiento cae el mismo día. */
function previsionV2FijarAbierto(box) {
  const campoDe = () => box.querySelector(`${PREVISION_V2_AGENDA_ABIERTA} [data-agenda-fijar="pedir"]`);
  const cual = (caja) => { const pedir = caja.querySelector("[data-prevision-v2-agenda-dia-pedir]").dataset; return [pedir.previsionV2AgendaDiaPedir, pedir.antes, caja.querySelector("input").id].join("|"); };
  const editor = campoDe();
  if (!editor?.open) return () => {};
  const [linea, escrito] = [cual(editor), editor.querySelector("input").value];
  return () => {
    const nuevo = campoDe();
    if (!nuevo || cual(nuevo) !== linea) return;
    nuevo.open = true;
    nuevo.querySelector("input").value = escrito;
  };
}

/** Estaba en lo revisado o en un botón de la hoja: lo revisado se borra al repintar y el foco va al botón para volver a verlo, en la misma acción. */
function previsionV2FocoRevisar(box, antes) {
  const fijar = antes.closest("[data-agenda-fijar]");
  if (fijar) { // en la vista previa, al título: Intro no puede aplicar algo que ha cambiado
    const ahora = box.querySelector(`${PREVISION_V2_AGENDA_ABIERTA} [data-agenda-fijar][open]`);
    if (ahora?.dataset.agendaFijar === fijar.dataset.agendaFijar) ahora.querySelector(fijar.dataset.agendaFijar === "pedir" ? "[data-prevision-v2-agenda-dia-pedir]" : "summary").focus({ preventScroll: true });
    return;
  }
  const deLaHoja = "[data-registrar], [data-importe], details[data-fecha-item]";
  const de = antes.closest(deLaHoja)?.dataset;
  if (!de) return;
  const [caja, otra] = [...box.querySelectorAll(deLaHoja)].filter((el) => el.open && ["registrar", "importe", "serieFecha", "mesFecha", "fechaBase"].every((dato) => el.dataset[dato] === de[dato]));
  if (caja && !otra) caja.querySelector('[data-registrar-accion="revisar"], [data-importe-accion="ver"], [data-fecha-accion="ver"]')?.focus({ preventScroll: true });
}

/**
 * Pinta la caja sin quitar el foco a quien está escribiendo: si llega algo (la nube, un cálculo) la vista se rehace entera y el campo era otro elemento. Solo si hay un único campo
 * igual y se ve. Quien quiera otro foco lo pone después, como siempre.
 */
function previsionV2PintarConFoco(box, html) {
  const antes = box.contains(document.activeElement) ? document.activeElement : null;
  const firma = antes ? previsionV2FocoFirma(antes) : "";
  const cursor = antes?.matches('input[type="text"], input[type="search"]') ? [antes.selectionStart, antes.selectionEnd] : null;
  const reponerFecha = previsionV2FechaAbierta(box), reponerDia = previsionV2FijarAbierto(box);
  box.innerHTML = html;
  reponerFecha();
  reponerDia();
  if (!antes) return;
  if (antes.closest("[data-cola-fechas]")) return globalThis.FinanceColaFechas.reponerFoco(antes);
  if (!firma) return previsionV2FocoRevisar(box, antes);
  const iguales = [...box.querySelectorAll(antes.tagName)].filter((el) => previsionV2FocoFirma(el) === firma);
  if (iguales.length !== 1 || iguales[0].value !== antes.value || !iguales[0].getClientRects().length) return previsionV2FocoRevisar(box, antes);
  iguales[0].focus({ preventScroll: true });
  if (cursor) iguales[0].setSelectionRange(...cursor);
}

function previsionV2Render() {
  const panel = document.querySelector(".e19-plan-prevision");
  const box = qs("planPrevisionV2");
  if (!panel || !box) return false;
  const rows = typeof canonicalDailyEngineRuns !== "undefined" ? canonicalDailyEngineRuns.active?.rows || [] : [];
  if (!previsionV2Active() || previsionV2Detalle || !rows.length || !globalThis.FinanceCanonicalForecastContract || !globalThis.ChartKit?.forecastPlotHtml) {
    panel.classList.remove("prevision-v2-on");
    box.hidden = true;
    box.innerHTML = "";
    previsionV2Herramientas(false);
    globalThis.renderPuentePrevision?.(globalThis.FinanceCanonicalForecastBridge); // vuelve la tarjeta del puente, con su contenido
    return false;
  }
  const horizonte = PREVISION_V2_HORIZONTES.find((h) => h.id === previsionV2HorizonteId());
  const floor = globalThis.FinanceCanonicalHomeMargin?.normalizeFloor(state?.liquidityFloor) ?? 0;
  const today = isoLocalDate(new Date());
  // M0-c · Solo el ensayo local inyecta el adaptador. La serie activa nunca se escribe.
  const lectura = globalThis.mareaEnsayoSerie?.(rows, today) ?? rows;
  previsionV2PintarConFoco(box, previsionV2Html({ rows: lectura, today, floor, horizonte }));
  box.hidden = false;
  previsionV2CursorAlDia(box);
  panel.classList.add("prevision-v2-on");
  previsionV2Herramientas(true);
  globalThis.renderPuentePrevision?.(globalThis.FinanceCanonicalForecastBridge); // el puente de WP-43, dentro de «Por qué»
  previsionV2AnotaVista();
  return true;
}

/**
 * XGO-02: la Previsión nueva cuenta como vista solo cuando se ve de verdad: Plan a la vista, la pestaña Previsión abierta y la
 * versión nueva pintada. Antes solo se miraba al pintar, y la vista se pinta con Plan, casi siempre con «Mes» delante: al pulsar
 * «Previsión», setPlanTab (app.js) solo cambia el `hidden` y el `data-plan-vista` del panel y no repinta, así que la visita no se anotaba (medidor de
 * noviembre: «aún sin usar», 13/11/2026). El medidor cuenta días distintos, así que anotar de más el mismo día no cambia nada.
 */
function previsionV2AnotaVista() {
  const box = qs("planPrevisionV2");
  const panel = box?.closest("[data-plan-panel]");
  if (!box || box.hidden || qs("plan")?.hidden || panel?.hidden) return false;
  if (panel?.dataset?.planVista === "agenda") { // comparte panel con Previsión desde el 25/12/2026, pero es otra pestaña y se cuenta aparte
    globalThis.FinanceMedidor?.anotar("agenda", "vista");
    return true;
  }
  globalThis.FinanceMedidor?.anotar("prevision-v2", "vista");
  return true;
}

/** Abre o cierra la hoja de una insignia (la de Plan › Previsión o la de Herramientas › Previsión). Devuelve si queda abierta. */
function previsionV2AbreHoja(insignia) {
  const abierta = insignia.getAttribute("aria-expanded") !== "true";
  insignia.setAttribute("aria-expanded", String(abierta));
  const flecha = insignia.querySelector(".prev-v2-confianza-flecha");
  if (flecha) flecha.textContent = abierta ? "▾" : "▸";
  const hoja = document.getElementById(insignia.getAttribute("aria-controls") || "");
  if (hoja) hoja.hidden = !abierta;
  return abierta;
}

/**
 * Unificación del 7/11 («unifica la etiqueta de fiabilidad con la insignia»): Herramientas › Previsión enseñaba «Fiabilidad de la
 * previsión: media/baja» (P3, solo el error del neto mensual) y podía contradecir a la insignia. Ahora pinta la misma insignia,
 * con su hoja, con los dos temas. La llama renderPrevisionReliabilityBadge() (app.js).
 */
function previsionV2InsigniaHerramientas(box) {
  if (!box) return;
  const today = isoLocalDate(new Date());
  const rows = typeof canonicalDailyEngineRuns !== "undefined" ? canonicalDailyEngineRuns.active?.rows || [] : [];
  const tramo = rows.filter((row) => row.date >= today && Number.isFinite(Number(row.total)));
  const confianza = tramo.length ? previsionV2Confianza(tramo, today) : null;
  const abierta = box.querySelector("[data-prevision-v2-confianza]")?.getAttribute("aria-expanded") === "true";
  box.innerHTML = confianza
    ? `${previsionV2InsigniaHtml(confianza, { hojaId: "previsionConfianzaHoja", abierta })}${previsionV2ConfianzaHojaHtml(confianza, { hojaId: "previsionConfianzaHoja", abierta })}`
    : "";
  if (!box.__confianzaEscucha) {
    box.__confianzaEscucha = true;
    box.addEventListener("click", (event) => {
      const insignia = event.target.closest("[data-prevision-v2-confianza]");
      if (insignia) { previsionV2AbreHoja(insignia); return; }
      const nav = event.target.closest("[data-prevision-v2-nav]");
      const target = nav?.dataset.previsionV2Nav;
      if (target && document.getElementById(target)?.classList.contains("view-section")) {
        history.pushState(null, "", `#${target}`);
        setActiveView(target);
      }
    });
  }
}

/** FX-31 desde Hoy: a Plan › Previsión con la hoja de la insignia abierta y el foco en ella. */
function previsionV2AbrirConfianza() {
  previsionV2ConfianzaAbierta = true;
  if (document.getElementById("plan")?.classList.contains("view-section")) {
    history.pushState(null, "", "#plan");
    setActiveView("plan");
  }
  document.querySelector('[data-plan-tab="prevision"]')?.click();
  qs("planPrevisionV2")?.querySelector("[data-prevision-v2-confianza]")?.focus();
}

/** F2 · H7: el mes de Control en la URL. `#control-cuentas?mes=AAAA-MM` en Control y `#plan?desde=control-cuentas&mes=AAAA-MM` en Plan · Mes. */
function previsionControlMesDeUrl(vista) {
  const hash = String(globalThis.location?.hash || "");
  if (!hash.startsWith(`#${vista}?`)) return "";
  const params = new URLSearchParams(hash.slice(hash.indexOf("?") + 1));
  if (vista === "plan" && params.get("desde") !== "control-cuentas") return "";
  return /^\d{4}-\d{2}$/.test(params.get("mes") || "") ? params.get("mes") : "";
}

/** §10: `?mes=AAAA-MM` y, si no es 3, `&ventana=N` (lo que se escribe en la URL de Control y de Plan al venir de Control). */
const previsionControlConsulta = (mes) => `mes=${mes}${previsionControlVentana !== 3 ? `&ventana=${previsionControlVentana}` : ""}${previsionControlVista === "partidas" ? "&vista=partidas" : ""}`;

/** «Por partidas»: el modo, por el mismo orden que la ventana: el de la URL (cualquier otro valor, «totales»), el de esta entrada del historial y el de memoria. */
function previsionControlVistaLee(vista) {
  const P = globalThis.FinanceControlMesesPartidas;
  if (!P) return "totales";
  const url = P.vistaDeHash(globalThis.location?.hash, vista);
  return url ?? (history.state?.controlVista ? P.vistaValida(history.state.controlVista) : previsionControlVista);
}

/** §10: la ventana, por este orden: la de la URL (inválida, 3), la de esta entrada del historial y la de memoria. */
function previsionControlVentanaLee(vista) {
  const M = globalThis.FinanceControlMeses;
  if (!M) return 3;
  const url = M.ventanaDeHash(globalThis.location?.hash, vista);
  return url ?? (history.state?.controlVentana ? M.ventanaValida(history.state.controlVentana) : previsionControlVentana);
}

/** §10: con la tabla más ancha que su caja (390 px), la columna del mes elegido queda a la vista (se desplaza la caja, no la página). */
function previsionControlCompararAlElegido(vista) {
  const caja = vista.querySelector("[data-control-meses] .control-meses-scroll");
  const elegido = caja?.querySelector("th[data-elegido]");
  if (!elegido) return;
  // Al recargar, la hoja de Control puede no haber llegado (sin ella la tabla no es más ancha que su caja): se repite cuando llega.
  const hoja = qs("controlCuentasCss");
  if (hoja && !hoja.sheet) hoja.addEventListener("load", () => previsionControlCompararAlElegido(vista), { once: true });
  const sobra = elegido.getBoundingClientRect().right - caja.getBoundingClientRect().right;
  if (sobra > 0) caja.scrollLeft += sobra;
}

let previsionControlTrasVolver = false; // H7: al volver desde Plan · Mes, el foco va al botón de origen y se anuncia el mes

function previsionControlCss() {
  if (qs("controlCuentasCss")) return;
  const css = document.createElement("link");
  css.id = "controlCuentasCss";
  css.rel = "stylesheet";
  css.href = "control-cuentas.css?v=20261220f2cm2-cmp2excel6";
  document.head.append(css);
}

/** H12: una línea de estado breve, en vez de anunciar el panel entero en cada repintado. */
function previsionControlAnuncia(texto) {
  const estado = qs("controlEstado");
  if (!estado || !texto) return;
  estado.textContent = "";
  setTimeout(() => { estado.textContent = texto; }, 10);
}

/** H7: en Plan · Mes, «‹ Volver a Control financiero» mientras se llegó desde Control (la URL lo dice, así que sobrevive a la recarga). */
function previsionControlVolverPinta() {
  const mes = previsionControlMesDeUrl("plan");
  let caja = qs("controlVolver");
  if (!mes) {
    if (caja) caja.hidden = true;
    return;
  }
  const panel = document.querySelector('[data-plan-panel="mes"]');
  if (!panel) return;
  previsionControlCss();
  if (!caja) {
    caja = document.createElement("p");
    caja.id = "controlVolver";
    caja.className = "control-volver";
    panel.prepend(caja);
    caja.addEventListener("click", (event) => {
      const volver = event.target.closest("[data-control-volver]");
      if (!volver) return;
      previsionControlClave = volver.dataset.controlVolver;
      previsionControlVentana = previsionControlVentanaLee("plan");
      previsionControlVista = previsionControlVistaLee("plan"); // la URL de Control la lleva si es «partidas»; si no, manda esta memoria
      previsionControlTrasVolver = true;
      history.pushState({ controlMes: previsionControlClave, controlVentana: previsionControlVentana }, "", `#control-cuentas?${previsionControlConsulta(previsionControlClave)}`);
      caja.hidden = true;
      setActiveView("control-cuentas", { focus: false });
    });
  }
  caja.innerHTML = `<button type="button" class="e19-btn e19-btn-secondary" data-control-volver="${escapeHtml(mes)}">‹ Volver a Control financiero · ${escapeHtml(planV2MonthName(mes))}</button>`;
  caja.hidden = false;
  previsionControlPlanAlMes(mes);
}

/**
 * H7 (revisión de Codex en #880): al llegar a Plan con `#plan?desde=control-cuentas&mes=AAAA-MM` (también al recargar), Plan · Mes se
 * pone una vez en ese mes. Solo a la llegada (una vez por entrada de la URL): después, el hogar navega por los meses de Plan como siempre.
 */
let previsionControlPlanSincronizado = "";
function previsionControlPlanAlMes(mes, intentos = 60) {
  const plan = qs("plan");
  const llegada = String(globalThis.location?.hash || "");
  if (!plan || plan.hidden || previsionControlPlanSincronizado === llegada) return;
  const select = qs("planMesMonth");
  if (plan.hasAttribute("aria-busy") || !select || ![...select.options].some((o) => o.value === mes)) {
    if (intentos > 0) setTimeout(() => previsionControlPlanAlMes(mes, intentos - 1), 50);
    return;
  }
  previsionControlPlanSincronizado = llegada;
  if (select.value !== mes) {
    select.value = mes;
    renderPlanMes();
  }
}

function previsionControlInit() {
  const vista = qs("control-cuentas");
  if (!vista || !previsionControlDisponible()) return;
  // El acceso desde Hoy sigue (#866), en los temas con la Hoy nueva; el destino propio está en la navegación (#869).
  if (document.documentElement.dataset.tema === "v2") qs("abrirControl").hidden = false;
  const pintar = () => {
    if (vista.hidden) return;
    previsionControlCss();
    previsionControlReferenciaCaptura("control"); // F2: congela los meses futuros sin referencia antes de pintar (nunca reescribe uno)
    // H7 (revisión de Codex en #880): el mes, por este orden: el explícito de la URL, el de esta entrada del historial (cada entrada
    // conserva el suyo, también tras recargar, sin cambiar la ruta limpia) y, solo si la entrada no tiene ninguno, el de memoria.
    previsionControlClave = previsionControlMesDeUrl("control-cuentas") || history.state?.controlMes || previsionControlClave || "";
    previsionControlVentana = previsionControlVentanaLee("control-cuentas"); // §10: igual que el mes (inválida en la URL, 3)
    previsionControlVista = previsionControlVistaLee("control-cuentas"); // «Por partidas»: igual que la ventana (inválida en la URL, «totales»)
    if (typeof history.state?.controlDetalle === "boolean") previsionControlDetalle = history.state.controlDetalle;
    const today = isoLocalDate(new Date());
    const floor = globalThis.FinanceCanonicalHomeMargin?.normalizeFloor(state.liquidityFloor) ?? 0;
    const rows = canonicalDailyEngineRuns.active?.rows || [];
    const datos = globalThis.FinanceCanonicalOcurrencias.build(rows, { today, dias: previsionV2Agenda.dias, floor });
    vista.querySelector(".control-cuentas").innerHTML = previsionControlCuentas(datos, today);
    previsionControlCompararAlElegido(vista);
    if (!previsionControlTrasVolver) return;
    previsionControlTrasVolver = false;
    const origen = vista.querySelector("[data-control-editar]");
    origen?.focus();
    if (origen) previsionControlAnuncia(`Mostrando ${planV2MonthName(origen.dataset.controlEditar)}, recalculado con lo editado en Plan · Mes.`);
  };
  new MutationObserver(pintar).observe(vista, { attributes: true, attributeFilter: ["hidden"] });
  pintar();
  const plan = qs("plan");
  if (plan) new MutationObserver(previsionControlVolverPinta).observe(plan, { attributes: true, attributeFilter: ["hidden"] });
  previsionControlVolverPinta();
  window.addEventListener("hashchange", () => {
    previsionControlVolverPinta();
    if (!vista.hidden && String(location.hash || "").startsWith("#control-cuentas?")) pintar(); // otro mes o ventana escritos en la URL con Control abierto
  });
  // Atrás y Adelante entre dos entradas de Control con la misma ruta (sin `hashchange`): cada una con su mes.
  window.addEventListener("popstate", () => {
    if (!vista.hidden) pintar();
  });
  // Mes y ventana en esta entrada del historial; en la URL si ya los lleva (§10: elegir 6 o 12 siempre los escribe). Nada en almacenamiento.
  const guardaEnHistorial = (escribeUrl) => {
    const url = escribeUrl || String(location.hash || "").startsWith("#control-cuentas?") ? `#control-cuentas?${previsionControlConsulta(previsionControlClave)}` : undefined;
    history.replaceState({ ...(history.state || {}), controlMes: previsionControlClave, controlVentana: previsionControlVentana, controlDetalle: previsionControlDetalle, controlVista: previsionControlVista }, "", url);
  };
  const pintaComparar = () => {
    const comparar = vista.querySelector("[data-control-comparar]");
    if (comparar) comparar.innerHTML = previsionControlCompararSeguro(previsionControlClave);
    previsionControlCompararAlElegido(vista);
  };
  // Cambiar de mes, desde el selector, una cabecera de «Comparar meses» o año anterior/siguiente: repinta el bloque de un mes y la comparación.
  const cambiaMes = (clave, foco) => {
    const matriz = vista.querySelector("[data-control-matriz]");
    if (!matriz) return;
    previsionControlClave = clave;
    guardaEnHistorial(false);
    matriz.innerHTML = previsionControlMes(previsionControlClave);
    pintaComparar();
    let aviso = "";
    // §10: año anterior/siguiente, el foco sigue en el botón pulsado; si se ha desactivado (no hay plan un año más allá), al otro o al resumen.
    const anio = foco?.startsWith("anio:") ? vista.querySelector(`[data-control-meses-anio="${foco.slice(5)}"]`) : null;
    if (anio?.disabled) aviso = ` Límite: no hay plan para ${planV2MonthName(anio.dataset.destino)}.`;
    const util = anio && !anio.disabled ? anio : anio ? vista.querySelector("[data-control-meses-anio]:not([disabled])") : null;
    // Desde «Comparar meses», el foco va al resumen del mes (el título del bloque de un mes); si no está, al selector.
    const resumen = foco === "resumen" || (anio && !util) ? matriz.querySelector("#controlRefTitulo") : null;
    if (util) util.focus();
    else if (resumen) {
      resumen.tabIndex = -1;
      resumen.focus();
    } else matriz.querySelector("select")?.focus({ preventScroll: true });
    previsionControlAnuncia(`Mostrando ${planV2MonthName(previsionControlClave)}.${aviso}`);
  };
  vista.addEventListener("toggle", event => {
    const hoja = event.target;
    if (!hoja.open || !hoja.matches("[data-excel-mes]")) return;
    const caja = hoja.querySelector("[data-excel-lectura]");
    try {
      if (!caja.childElementCount) controlExcelConsulta(hoja.dataset.excelMes, caja);
    } catch {
      caja.textContent = "No se pudo leer el plan. La simulación sigue disponible.";
    }
  }, true);
  vista.addEventListener("change", (event) => {
    if (event.target.matches("[data-control-mes]")) cambiaMes(event.target.value, "selector");
  });
  vista.addEventListener("click", (event) => {
    const ventana = event.target.closest("[data-control-meses-ventana]");
    if (ventana) {
      previsionControlVentana = globalThis.FinanceControlMeses.ventanaValida(ventana.dataset.controlMesesVentana);
      guardaEnHistorial(true);
      pintaComparar();
      vista.querySelector(`[data-control-meses-ventana="${previsionControlVentana}"]`)?.focus();
      previsionControlAnuncia(`Comparando ${previsionControlVentana} meses: ${vista.querySelector("[data-control-meses] h4")?.textContent.replace("Comparar meses · ", "de ") || ""}.`);
      return;
    }
    const modo = event.target.closest("[data-control-meses-vista]");
    if (modo) {
      previsionControlVista = globalThis.FinanceControlMesesPartidas.vistaValida(modo.dataset.controlMesesVista);
      guardaEnHistorial(true);
      pintaComparar();
      vista.querySelector(`[data-control-meses-vista="${previsionControlVista}"]`)?.focus();
      const grupos = vista.querySelectorAll("[data-control-partidas-grupo]").length;
      previsionControlAnuncia(previsionControlVista === "partidas" ? `Por partidas: ${grupos} ${grupos === 1 ? "grupo" : "grupos"} con su subtotal.` : "Totales del mes.");
      return;
    }
    // «Por partidas»: plegar y desplegar un grupo sin repintar (el foco sigue en su botón); «Desplegar todos los grupos», igual.
    const plegar = (afectados, abrir) => {
      afectados.forEach((t) => {
        t.querySelectorAll("[data-control-partidas-fila], [data-control-partidas-referencia]").forEach((tr) => { tr.hidden = !abrir; });
        t.querySelector("[data-control-partidas-grupo-boton]")?.setAttribute("aria-expanded", String(abrir));
        if (abrir) previsionControlPartidasAbiertos.add(t.dataset.controlPartidasGrupo);
        else previsionControlPartidasAbiertos.delete(t.dataset.controlPartidasGrupo);
      });
      const cuerpos = [...vista.querySelectorAll("[data-control-partidas-grupo]")];
      const todosBoton = vista.querySelector("[data-control-partidas-todos]");
      if (todosBoton) {
        const todosAbiertos = cuerpos.every((t) => previsionControlPartidasAbiertos.has(t.dataset.controlPartidasGrupo));
        todosBoton.setAttribute("aria-expanded", String(todosAbiertos));
        todosBoton.textContent = todosAbiertos ? "Plegar todos los grupos" : "Desplegar todos los grupos";
      }
    };
    const grupoBoton = event.target.closest("[data-control-partidas-grupo-boton]");
    const todos = event.target.closest("[data-control-partidas-todos]");
    if (grupoBoton || todos) {
      const cuerpos = [...vista.querySelectorAll("[data-control-partidas-grupo]")];
      const abrir = grupoBoton ? grupoBoton.getAttribute("aria-expanded") !== "true" : todos.getAttribute("aria-expanded") !== "true";
      const afectados = grupoBoton ? cuerpos.filter((t) => t.dataset.controlPartidasGrupo === grupoBoton.dataset.controlPartidasGrupoBoton) : cuerpos;
      plegar(afectados, abrir);
      if (grupoBoton) {
        const filas = afectados[0]?.querySelectorAll("[data-control-partidas-fila]").length || 0;
        const refs = afectados[0]?.querySelectorAll("[data-control-partidas-referencia]").length || 0;
        const visibles = `${filas} ${filas === 1 ? "partida visible" : "partidas visibles"}${refs ? ` y ${refs} ${refs === 1 ? "referencia a una partida que ahora está en otro grupo" : "referencias a partidas que ahora están en otro grupo"}` : ""}`;
        previsionControlAnuncia(`${grupoBoton.querySelector("span")?.textContent || "Grupo"}: ${abrir ? visibles : "plegado"}.`);
      } else previsionControlAnuncia(abrir ? "Todos los grupos desplegados." : "Todos los grupos plegados.");
      return;
    }
    // Desde la fila-referencia del grupo antiguo: se despliega el grupo de destino y el foco va a la fila de la partida (revisión de Codex en #894).
    const ir = event.target.closest("[data-control-partidas-ir]");
    if (ir) {
      const destino = [...vista.querySelectorAll("[data-control-partidas-grupo]")].find((t) => t.dataset.controlPartidasGrupo === ir.dataset.destino);
      if (!destino) return;
      plegar([destino], true);
      const fila = [...destino.querySelectorAll("[data-control-partidas-fila]")].find((tr) => tr.dataset.controlPartidasFila === ir.dataset.controlPartidasIr);
      const celda = fila?.querySelector("th");
      celda?.focus();
      celda?.scrollIntoView({ block: "nearest", inline: "nearest" });
      previsionControlAnuncia(`${fila?.querySelector("th")?.firstChild?.textContent || "Partida"}, en ${destino.querySelector("[data-control-partidas-grupo-boton] span")?.textContent || "su grupo"}.`);
      return;
    }
    const anio = event.target.closest("[data-control-meses-anio]");
    if (anio) {
      if (!anio.disabled) cambiaMes(anio.dataset.destino, `anio:${anio.dataset.controlMesesAnio}`);
      return;
    }
    const detalle = event.target.closest("[data-control-meses-detalle]");
    if (detalle) {
      // Sin repintar: se enseñan u ocultan los grupos que no son el resultado y el foco sigue en el botón. La expansión se conserva al cambiar de año.
      previsionControlDetalle = detalle.getAttribute("aria-expanded") !== "true";
      detalle.setAttribute("aria-expanded", String(previsionControlDetalle));
      vista.querySelectorAll('[data-control-meses] tbody:not([data-control-meses-grupo="Resultado"])').forEach((t) => { t.hidden = !previsionControlDetalle; });
      guardaEnHistorial(false);
      previsionControlAnuncia(previsionControlDetalle ? "Detalle visible: las 17 filas." : "Solo las filas del resultado.");
      return;
    }
    const comparar = event.target.closest("[data-control-comparar-mes]");
    if (comparar) {
      cambiaMes(comparar.dataset.controlCompararMes, "resumen");
      return;
    }
    const editar = event.target.closest("[data-control-editar]");
    const agenda = event.target.closest("[data-control-agenda]");
    const destino = editar || agenda ? "plan" : event.target.closest("[data-prevision-v2-nav]")?.dataset.previsionV2Nav;
    if (!destino || !qs(destino)?.classList.contains("view-section")) return;
    if (editar) {
      // H7: Atrás vuelve a esta entrada con su mes, y Plan · Mes sabe de dónde se viene (y a qué mes volver).
      history.replaceState({ ...(history.state || {}), controlMes: editar.dataset.controlEditar, controlVentana: previsionControlVentana, controlDetalle: previsionControlDetalle, controlVista: previsionControlVista }, "");
      history.pushState(null, "", `#plan?desde=control-cuentas&${previsionControlConsulta(editar.dataset.controlEditar)}`);
    } else history.pushState(null, "", "#" + destino);
    setActiveView(destino, { focus: destino !== "plan" });
    if (destino === "plan") {
      const plan = qs("plan");
      const abrir = () => {
        if (plan.hidden) return;
        if (editar) {
          setPlanTab("mes");
          planV2GoToMonth(editar.dataset.controlEditar);
          previsionControlPlanSincronizado = String(location.hash || "");
          previsionControlVolverPinta();
          return;
        }
        previsionV2Detalle = false;
        setPlanTab(agenda ? "agenda" : "prevision");
        previsionV2Render();
        const titulo = qs("prevV2AgendaTitulo") || qs("planPrevisionV2")?.querySelector(".prev-v2-cifra");
        if (titulo) {
          titulo.tabIndex = -1;
          titulo.focus();
        }
      };
      if (!plan.hasAttribute("aria-busy")) return abrir();
      const espera = new MutationObserver(() => {
        if (plan.hasAttribute("aria-busy") && !plan.hidden) return;
        espera.disconnect();
        abrir();
      });
      espera.observe(plan, { attributes: true, attributeFilter: ["aria-busy", "hidden"] });
    } else if (event.target.closest("[data-control-saldos]")) setRegistrarTab("balances");
  });
}

function previsionV2Init() {
  previsionControlReferenciaAlArrancar(); // F2: la referencia original de los meses futuros, al arrancar, antes de que se editen
  previsionControlInit();
  const box = qs("planPrevisionV2");
  // XGO-02: la visita se anota al abrir la pestaña, al llegar a Plan con ella abierta o al pintarse la vista nueva, venga de donde
  // venga (la pestaña, el punto de Hoy, «Ver la previsión», «Hasta 2036»).
  if (box && typeof MutationObserver !== "undefined") {
    const vigila = new MutationObserver(() => previsionV2AnotaVista());
    [qs("plan"), box.closest("[data-plan-panel]"), box].filter(Boolean).forEach((el) => vigila.observe(el, { attributes: true, attributeFilter: ["hidden", "data-plan-vista"] })); // entre Agenda y Previsión solo cambia data-plan-vista
  }
  // FX-10 PR-2: el panel del día sigue al punto elegido en el gráfico (ChartKit avisa con «ck-select»). Pasar el ratón solo
  // cambia el panel si el día no está fijado; un clic, un toque o una flecha lo fijan.
  const TECLAS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];
  box?.addEventListener("pointerdown", (event) => {
    if (!event.target.closest?.('[data-ck-id="prevision-v2"] .ck-scrub')) return;
    previsionV2Pulsado = true;
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
  });
  box?.addEventListener("keydown", (event) => {
    if (event.target.closest?.('[data-ck-id="prevision-v2"] .ck-scrub') && TECLAS.includes(event.key)) previsionV2Pulsado = true;
  });
  const suelta = () => { previsionV2Pulsado = false; };
  document.addEventListener("pointerup", suelta);
  document.addEventListener("pointercancel", suelta);
  document.addEventListener("keyup", suelta);
  box?.addEventListener("ck-select", (event) => {
    if (!event.target.closest?.('[data-ck-id="prevision-v2"]')) return;
    const punto = previsionV2Ultimo?.puntos?.[event.detail?.index];
    if (!punto) return;
    if (previsionV2Dia.fijado && !previsionV2Pulsado) return;
    const cambia = punto.date !== previsionV2Dia.date || (previsionV2Pulsado && !previsionV2Dia.fijado);
    previsionV2Dia = { date: punto.date, fijado: previsionV2Dia.fijado || previsionV2Pulsado };
    if (cambia) previsionV2PintaDia();
  });
  // FX-20: un escenario guardado en «Comparar con»; sustituye a la prueba elegida (y a la segunda).
  // FX-12: recordar si «Lo que viene» está abierto, para que un repintado no lo cierre.
  box?.addEventListener("toggle", (event) => {
    if (event.target.classList?.contains("prev-v2-viene")) previsionV2VieneAbierto = event.target.open;
    if (event.target.classList?.contains("prev-v2-supuestos")) previsionV2SupuestosAbierto = event.target.open;
    if (event.target.classList?.contains("prev-v2-libro")) previsionV2LibroAbierto = event.target.open;
  }, true);
  box?.addEventListener("change", (event) => {
    const alcance = event.target.closest?.("[data-prevision-v2-ajuste-alcance]");
    if (alcance && previsionV2AjustePendiente) {
      previsionV2AjustePendiente.alcance = alcance.value;
      previsionV2Peligro().reiniciar();
      previsionV2ContrasteCache = { key: "", value: null };
      previsionV2Render();
      qs("prevV2AjusteAlcance")?.focus();
      return;
    }
    const campo = event.target.closest?.("[data-prevision-v2-ysi]");
    if (campo) {
      const [palanca, clave] = campo.dataset.previsionV2Ysi.split(".");
      if (previsionV2YSi[palanca]) previsionV2YSi[palanca][clave] = campo.value;
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      qs(campo.id)?.focus();
      return;
    }
    const select = event.target.closest?.("[data-prevision-v2-guardado]");
    if (!select) return;
    previsionV2Escenario = select.value ? `${PREVISION_V2_GUARDADO}${select.value}` : "";
    previsionV2Segunda = "";
    globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
    previsionV2Render();
    qs("prevV2Guardado")?.focus();
  });
  if (typeof attachAgendaRegistrar === "function") attachAgendaRegistrar(box); // PV-3: «Registrar» en la línea de la Agenda
  box?.addEventListener("input", previsionV2AgendaInput); // N65 fase A: buscar en la Agenda
  box?.addEventListener("click", (event) => {
    if (previsionV2AgendaClick(event)) return; // N65 fase A
    if (previsionV2ApartarClick(event)) return;
    if (previsionV2FaltaClick(event)) return;
    if (previsionV2ContrasteClick(event)) return;
    if (previsionV2PesoClick(event)) return;
    if (previsionV2PuntualClick(event)) return;
    if (previsionV2AjusteClick(event)) return;
    if (previsionV2RarosClick(event)) return;
    if (previsionV2VariableAplicarClick(event)) return;
    const horizonte = event.target.closest("[data-prevision-v2-horizonte]");
    if (horizonte) {
      try { localStorage.setItem("prevision-v2-horizonte", horizonte.dataset.previsionV2Horizonte); } catch { /* sin guardar: vale para esta visita */ }
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector(`[data-prevision-v2-horizonte="${horizonte.dataset.previsionV2Horizonte}"]`)?.focus();
      return;
    }
    const vista = event.target.closest("[data-prevision-v2-vista]");
    if (vista) {
      try { localStorage.setItem(PREVISION_V2_VISTA_KEY, vista.dataset.previsionV2Vista); } catch { /* sin guardar: vale para esta visita */ }
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector(`.prev-v2-vista [data-prevision-v2-vista="${vista.dataset.previsionV2Vista}"]`)?.focus();
      return;
    }
    const umbral = event.target.closest("[data-prevision-v2-umbral]");
    if (umbral) {
      try { localStorage.setItem(PREVISION_V2_UMBRAL_KEY, umbral.dataset.previsionV2Umbral); } catch { /* sin guardar: vale para esta visita */ }
      previsionV2VieneAbierto = true;
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector(`[data-prevision-v2-umbral="${umbral.dataset.previsionV2Umbral}"]`)?.focus();
      return;
    }
    const segunda = event.target.closest("[data-prevision-v2-segunda]");
    if (segunda) {
      previsionV2Segunda = segunda.dataset.previsionV2Segunda;
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector(`[data-prevision-v2-segunda="${previsionV2Segunda}"]`)?.focus();
      return;
    }
    // FX-22 PR-2: los atajos del panel del día abren «¿Y si…?» con el pago o el día ya puestos.
    const aplazar = event.target.closest("[data-prevision-v2-aplazar]");
    const ysiDia = event.target.closest("[data-prevision-v2-ysi-dia]");
    if (aplazar || ysiDia) {
      previsionV2IrYSi(aplazar, ysiDia);
      return;
    }
    if (previsionV2SinInciertosClic(event)) return; // PV-5
    const prueba = event.target.closest("[data-prevision-v2-prueba]");
    if (prueba) {
      previsionV2Escenario = prueba.dataset.previsionV2Prueba;
      // La segunda no puede ser la misma que la primera, ni quedar sin primera.
      if (!previsionV2Escenario || previsionV2Segunda === previsionV2Escenario) previsionV2Segunda = "";
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector(`[data-prevision-v2-prueba="${previsionV2Escenario}"]`)?.focus();
      return;
    }
    const param = event.target.closest("[data-prevision-v2-param]");
    if (param) {
      const nombre = param.dataset.previsionV2Param;
      previsionV2Params[nombre] = nombre === "concept" ? param.dataset.valor : Number(param.dataset.valor);
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector(`[data-prevision-v2-param="${nombre}"][aria-pressed="true"]`)?.focus();
      return;
    }
    const cambiosBoton = event.target.closest("[data-prevision-v2-cambios]");
    if (cambiosBoton) {
      previsionV2CambiosAbierta = previsionV2AbreHoja(cambiosBoton);
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      return;
    }
    const insignia = event.target.closest("[data-prevision-v2-confianza]");
    if (insignia) {
      previsionV2ConfianzaAbierta = previsionV2AbreHoja(insignia);
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      return;
    }
    if (event.target.closest("[data-prevision-v2-guardar]")) {
      const guardada = previsionV2GuardarEscenario();
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      const caja = qs("planPrevisionV2")?.querySelector(".prev-v2-guardar");
      (caja?.querySelector(guardada ? "[data-prevision-v2-nav]" : "[data-prevision-v2-guardar]") || caja?.querySelector("button"))?.focus();
      return;
    }
    // FX-51: desde «Con estos supuestos», el Euribor se prueba en «Comparar con» (se elige allí y el foco va a su botón).
    const irPrueba = event.target.closest("[data-prevision-v2-ir-prueba]");
    if (irPrueba) {
      previsionV2Escenario = irPrueba.dataset.previsionV2IrPrueba;
      previsionV2Segunda = "";
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      previsionV2Render();
      qs("planPrevisionV2")?.querySelector(`[data-prevision-v2-prueba="${previsionV2Escenario}"]`)?.focus();
      return;
    }
    if (event.target.closest("[data-prevision-v2-supuestos-ajustes]")) {
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      history.pushState(null, "", "#ajustes");
      setActiveView("ajustes");
      const lista = qs("ajustesAssumptionRegistry");
      if (lista) {
        lista.setAttribute("tabindex", "-1");
        lista.scrollIntoView({ block: "center" });
        lista.focus({ preventScroll: true });
      }
      return;
    }
    if (event.target.closest("[data-prevision-v2-suelo]")) {
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      history.pushState(null, "", "#ajustes");
      setActiveView("ajustes");
      const campo = qs("ajustesLiquidityFloor");
      campo?.scrollIntoView({ block: "center" });
      campo?.focus({ preventScroll: true });
      return;
    }
    if (event.target.closest("[data-prevision-v2-mapa]")) {
      previsionV2AbrirHerramienta("mapaPagosCard"); // N61: el mapa vive en «Más herramientas»
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      return;
    }
    if (event.target.closest("[data-prevision-v2-dia-soltar]")) {
      previsionV2Dia = { date: "", fijado: false };
      previsionV2PintaDia();
      previsionV2CursorAlDia(box);
      box.querySelector('[data-ck-id="prevision-v2"] .ck-scrub')?.focus();
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      return;
    }
    if (previsionV2CargosClick(event)) return; // XPR-11
    if (event.target.closest("[data-prevision-v2-plan-mes]")) {
      globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
      document.querySelector('[data-plan-tab="mes"]')?.click();
      return;
    }
    if (event.target.closest("[data-prevision-v2-agenda-metas-ir]")) {
      globalThis.FinanceMedidor?.anotar("agenda", "accion");
      planHuchasVer();
      return;
    }
    const nav = event.target.closest("[data-prevision-v2-nav]");
    if (nav) {
      globalThis.FinanceMedidor?.anotar(previsionV2MedidorDe(nav), "accion");
      if (nav.hasAttribute("data-prevision-v2-cola") && globalThis.FinanceColaFechas?.abrir()) return; // sin ninguna que confirmar, a Plan › Partidas como siempre
      if (nav.hasAttribute("data-prevision-v2-euro")) previsionV2PedirEuro(Number(nav.dataset.previsionV2Euro));
      const target = nav.dataset.previsionV2Nav;
      if (document.getElementById(target)?.classList.contains("view-section")) {
        history.pushState(null, "", `#${target}`);
        setActiveView(target);
      }
      return;
    }
    if (event.target.closest("[data-prevision-v2-detalle]")) {
      previsionV2Detalle = true;
      globalThis.FinanceMedidor?.anotar("prevision-v2", "descarte");
      previsionV2Render();
      document.querySelector(".e19-plan-prevision")?.querySelector("table")?.focus?.();
    }
  });
}

// FX-50 PR-2: «Ver «Hasta 2036» en Plan › Previsión», desde «Proyección» (#forecast) en el diseño nuevo: el horizonte se recuerda como
// cualquier otro (prevision-v2-horizonte) y se abre Plan › Previsión con el año a año a la vista.
function previsionV2AbrirLargo() {
  try {
    localStorage.setItem("prevision-v2-horizonte", "full");
  } catch {
    // Sin almacenamiento: se abre con el horizonte de siempre; «Hasta 2036» queda a un toque.
  }
  globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
  history.pushState(null, "", "#plan");
  setActiveView("plan");
  document.querySelector('[data-plan-tab="prevision"]')?.click();
  const titulo = qs("prevV2AnualTitulo");
  if (titulo) {
    titulo.setAttribute("tabindex", "-1");
    titulo.scrollIntoView({ block: "start" });
    titulo.focus({ preventScroll: true });
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("click", (event) => {
    if (event.target.closest?.("[data-forecast-v2-abrir]")) previsionV2AbrirLargo();
    if (event.target.closest?.("[data-plan-agenda-ver]")) planAgendaVer();
  });
  if (document.readyState === "complete") previsionV2Init();
  else document.addEventListener("DOMContentLoaded", previsionV2Init);
}

// N55: «Todas las partidas» sigue abierto al repintar (el evento toggle no burbujea: se escucha en captura).
if (typeof document !== "undefined") {
  document.addEventListener("toggle", (event) => {
    if (event.target?.classList?.contains("prev-v2-contraste-detalle")) previsionV2ContrasteAbierto = event.target.open;
    if (event.target?.matches?.("[data-acierto-sin]")) aciertoMesAbierto = event.target.open;
    if (event.target?.matches?.("[data-agenda-filtros]") && !agendaFiltrosAncho()) agendaFiltrosElegido = event.target.open;
  }, true);
}
