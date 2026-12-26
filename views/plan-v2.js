// Rediseño · fase C1 (docs/rediseno/HANDOFF.md §5 «C1 · Plan › Mes», referencias/png/PlanMes.png y PlanMesDesktop.png).
//
// Plan › Mes v2: arriba lo que queda sin asignar con la barra de a dónde va el ingreso, el ritmo del mes y las partidas
// con su previsto editable, su real, lo que queda y una barra de ritmo; en el móvil, una lista que cabe en 390 px (la
// tabla de siempre medía 720 px y escondía las cifras a la derecha). Solo con el tema v2 (<html data-tema="v2">).
//
// No calcula nada nuevo: renderPlanMes() (app.js) le pasa las mismas filas y totales que ya pinta la tabla de siempre
// (planMesCollect, planMesTotals) y aquí solo se presentan. La edición es la de siempre: el mismo
// `data-plan-mes-planned`, el mismo manejador, el mismo borrador y el mismo pie «Impacto del cambio» antes de guardar
// (decisión 6 de docs/rediseno/ESTADO.md). Copiar el mes anterior, el candado de los meses cerrados y el plegado de
// bloques reutilizan sus `data-*` de siempre, que atiende el manejador de #planMesTables. Con los sobres encendidos, o
// con «Ver la tabla de siempre», se pinta la de siempre entera: no se retira nada.
// Script clásico con defer, cargado antes de app.js (mismo scope global que el resto de views/*.js).

let planV2Clasica = false; // «Ver la tabla de siempre», hasta recargar
let planV2Pintando = false; // al sustituir un campo con el foco, el navegador lanza su «change» a mitad del repintado

function planV2Active() {
  return document.documentElement.dataset.tema === "v2";
}

function planV2MonthName(monthKey) {
  const [year, month] = String(monthKey).split("-").map(Number);
  if (!year || !month) return String(monthKey || "");
  return `${new Intl.DateTimeFormat("es-ES", { month: "long" }).format(new Date(year, month - 1, 1))} ${year}`;
}

// Importe para el campo editable: con miles y sin «€» (el símbolo va fuera), como lo lee `parseAmountField`.
function planV2InputValue(value) {
  return money(Number(value || 0), true).replace(/\s*€\s*$/u, ""); // con céntimos si los hay: el campo no redondea
}

function planV2Nav(target) {
  if (!target || !document.getElementById(target)?.classList.contains("view-section")) return;
  history.pushState(null, "", `#${target}`);
  setActiveView(target);
}

// ---------- Cabecera: «Plan», las pestañas como control segmentado y el mes con flechas ----------

// Una sola vez: el titular de siempre pasa a «Plan» y las pestañas suben a la cabecera. El texto y el sitio de
// siempre vuelven con el tema clásico, que recarga la página.
function planV2PrepareHeader() {
  const plan = qs("plan");
  if (!plan || plan.classList.contains("plan-v2-on")) return;
  plan.classList.add("plan-v2-on");
  const title = plan.querySelector(".section-title .e19-heading");
  if (title) title.textContent = "Plan";
  const head = plan.querySelector(".section-title.with-action");
  const tabs = qs("planTabs");
  const controls = plan.querySelector(".plan-header-controls");
  if (head && tabs && controls) head.insertBefore(tabs, controls);
  if (controls && !qs("planV2MesNav")) {
    const nav = document.createElement("div");
    nav.className = "plan-v2-mes-nav";
    nav.id = "planV2MesNav";
    nav.setAttribute("role", "group");
    nav.setAttribute("aria-label", "Mes del plan");
    controls.prepend(nav);
    nav.addEventListener("click", (event) => {
      const button = event.target.closest("[data-plan-v2-mes-paso]");
      if (button && !button.disabled) planV2GoToMonth(button.dataset.planV2MesPaso);
    });
    nav.addEventListener("change", (event) => {
      if (event.target.matches("[data-plan-v2-mes]")) planV2GoToMonth(event.target.value);
    });
  }
}

function planV2GoToMonth(monthKey) {
  const select = qs("planMesMonth");
  if (!select || !monthKey) return;
  select.value = monthKey;
  planMesCopyPending = false;
  renderPlanMes();
  qs("planV2MesNav")?.querySelector("[data-plan-v2-mes]")?.focus();
}

function planV2MesNavHtml(months, month) {
  const index = months.findIndex((item) => item.key === month.key);
  const previous = index > 0 ? months[index - 1] : null;
  const next = index >= 0 && index < months.length - 1 ? months[index + 1] : null;
  const options = months
    .map((item) => `<option value="${escapeHtml(item.key)}"${item.key === month.key ? " selected" : ""}>${escapeHtml(planV2MonthName(item.key))}${isClosedMonthKey(item.key) ? " · cerrado" : ""}</option>`)
    .join("");
  return `<button type="button" class="plan-v2-mes-flecha" data-plan-v2-mes-paso="${escapeHtml(previous?.key || "")}" aria-label="${previous ? `Mes anterior: ${escapeHtml(planV2MonthName(previous.key))}` : "No hay mes anterior"}"${previous ? "" : " disabled"}>‹</button>
    <label class="plan-v2-mes-pildora"><span class="sr-only">Mes</span><select data-plan-v2-mes>${options}</select></label>
    <button type="button" class="plan-v2-mes-flecha" data-plan-v2-mes-paso="${escapeHtml(next?.key || "")}" aria-label="${next ? `Mes siguiente: ${escapeHtml(planV2MonthName(next.key))}` : "No hay mes siguiente"}"${next ? "" : " disabled"}>›</button>`;
}

// ---------- Columna derecha: sin asignar, ritmo y ahorro ----------

const PLAN_V2_DESTINOS = [
  { section: "Gastos fijos", label: "Fijos", tone: "fijos" },
  { section: "Gastos variables", label: "Variables", tone: "variables" },
  { section: "Financiaciones", label: "Financiaciones", tone: "financiaciones" },
];

// T27 (decisión del hogar del 5/11/2026, revisión de Nielsen del 4/11): el ahorro del mes es una partida más del reparto.
// Antes, «Sin asignar 270 €» salía junto a «Irá a ahorro 800 €» sin que se supiera de dónde salían los 800. Ahora lo
// asignado suma el ahorro y lo sin asignar lo descuenta. Es la meta del plan de ahorro (`state.recommendedSavings`, la
// misma que ya aplica la previsión), solo en el mes en curso y los siguientes, y se cambia en Ahorro y objetivos: no es
// un gasto (el dinero sigue en vuestras cuentas), así que no entra en el ritmo de gasto ni en la tabla de gastos.
function planV2AhorroMes(month, today) {
  if (!month || month.key < String(today).slice(0, 7) || typeof savingsPlanCalculations !== "function") return 0;
  try {
    const target = Number(savingsPlanCalculations()?.currentSavingTarget);
    return Number.isFinite(target) && target > 0 ? round2(target) : 0;
  } catch {
    return 0;
  }
}

function planV2Destinos(entries, incomePlanned, sinAsignar, ahorro = 0) {
  const bySection = new Map();
  entries.expense.forEach((entry) => bySection.set(entry.sectionName, round2((bySection.get(entry.sectionName) || 0) + Number(entry.planned || 0))));
  const known = PLAN_V2_DESTINOS.map((item) => ({ ...item, amount: bySection.get(item.section) || 0 }));
  const otros = round2([...bySection.entries()].filter(([section]) => !PLAN_V2_DESTINOS.some((item) => item.section === section)).reduce((sum, [, amount]) => sum + amount, 0));
  const parts = [...known, { label: "Otros", tone: "otros", amount: otros }, { label: "Ahorro", tone: "ahorro", amount: ahorro }, { label: "Sin asignar", tone: "libre", amount: Math.max(0, sinAsignar) }].filter((item) => item.amount > 0);
  const base = Math.max(incomePlanned, parts.reduce((sum, item) => sum + item.amount, 0)) || 1;
  return parts.map((item) => ({ ...item, pct: round2((item.amount / base) * 100) }));
}

function planV2SinAsignarHtml({ month, entries, totals, asignado: asignadoGasto, sinAsignar: sinAsignarGasto, today }) {
  const ahorro = planV2AhorroMes(month, today);
  const asignado = round2(asignadoGasto + ahorro);
  const sinAsignar = round2(sinAsignarGasto - ahorro);
  const over = sinAsignar < 0;
  const destinos = planV2Destinos(entries, totals.incomePlanned, sinAsignar, ahorro);
  const conAhorro = ahorro ? `, ${money(ahorro)} de ellos a ahorro` : "";
  const sentence = totals.incomePlanned <= 0
    ? "Este mes no tiene ingreso previsto: lo asignado sale de lo que ya tenéis."
    : over
      ? `Lo asignado (${money(asignado)}${ahorro ? `, con ${money(ahorro)} de ahorro` : ""}) supera en ${money(-sinAsignar)} el ingreso previsto de ${money(totals.incomePlanned)}.${ahorro && sinAsignarGasto >= 0 ? " El gasto cabe; lo que no cabe entero es el ahorro." : ""}`
      : `De ${money(totals.incomePlanned)} de ingreso previsto ya tienen destino ${money(asignado)}${conAhorro}.`;
  const bar = destinos.length
    ? `<div class="plan-v2-destino" role="img" aria-label="${escapeHtml(destinos.map((item) => `${item.label} ${money(item.amount)}`).join(", "))}">${destinos.map((item) => `<span class="is-${item.tone}" style="width:${item.pct}%"></span>`).join("")}</div>
      <ul class="plan-v2-leyenda">${destinos.map((item) => `<li><span class="plan-v2-muestra is-${item.tone}" aria-hidden="true"></span>${escapeHtml(item.label)} ${escapeHtml(money(item.amount))}</li>`).join("")}</ul>`
    : "";
  // No hay un «Asignar» que reparta solo: lo que sobra se decide en la escalera del próximo euro, que ya existe.
  const pasado = month.key < String(today).slice(0, 7);
  const action = !over && sinAsignar > 0 && !pasado
    ? `<button type="button" class="e19-btn e19-btn-secondary plan-v2-accion" data-plan-v2-nav="deuda-ruta" data-plan-v2-euro>Ver adónde va el próximo euro</button>`
    : "";
  return `<article class="hoy-v2-card plan-v2-sin-asignar${over ? " is-negative" : ""}">
    <p class="hoy-v2-kicker">Sin asignar</p>
    <p class="plan-v2-cifra">${escapeHtml(money(sinAsignar))}</p>
    <p class="plan-v2-frase">${escapeHtml(sentence)}</p>
    ${bar}
    ${action}
  </article>`;
}

// ---------- FX-14 · el gasto variable del mes en curso, al ritmo real ----------

/**
 * FX-14 (XPR-04): a qué ritmo va el gasto variable del mes en curso, con el perfil del propio hogar (canonical-variable-pace.js), frente
 * a lo previsto y a lo que cuenta la previsión (lo mayor entre lo previsto y lo gastado, `actualAwareInfo`). Lo usan Plan › Mes y la
 * Previsión nueva; la cifra prudente sigue mandando: esto se enseña al lado, no cambia ninguna previsión. Sin el motor, null.
 */
function planV2RitmoVariable(today) {
  const P = globalThis.FinanceCanonicalVariablePace;
  if (!P?.estimate || typeof canonicalLedgerTransactions !== "function" || typeof monthByKey !== "function") return null;
  try {
    const monthKey = String(today).slice(0, 7);
    const month = monthByKey(monthKey);
    if (!month) return null;
    const isVariable = (transaction) => transaction?.mapping?.status === "classified" && transaction.mapping.sectionName === VARIABLE_OPERATIONAL_SECTION;
    const result = P.estimate(canonicalLedgerTransactions(), { monthKey, isVariable, today });
    const rows = planningSectionsForMonth("expense", month).filter((section) => section.name === VARIABLE_OPERATIONAL_SECTION).flatMap((section) => section.rows);
    const planned = rows.reduce((sum, row) => sum + Number(plannedValueForRow(row, month) || 0), 0);
    const prudent = rows.reduce((sum, row) => sum + Number(actualAwareInfo(row, month).value || 0), 0);
    return { ...result, planned, prudent, versus: P.versusPlan(result, planned) };
  } catch {
    return null;
  }
}

/** FX-04: a menos de 30 días, a la decena; nunca céntimos. */
function planV2RitmoEuros(value) {
  const contract = globalThis.FinanceCanonicalForecastContract;
  return money(contract?.roundForHorizon ? contract.roundForHorizon(value, 20) : Math.round(Number(value) / 10) * 10);
}

/** La frase del ritmo (Plan › Mes y Previsión): cuánto, entre qué y frente al plan. */
function planV2RitmoFrase(ritmo, monthKey) {
  const mes = planV2MonthName(monthKey).replace(/ \d{4}$/, "");
  const banda = ritmo.high - ritmo.low >= 10 ? ` (entre ${planV2RitmoEuros(ritmo.low)} y ${planV2RitmoEuros(ritmo.high)})` : "";
  const versus = ritmo.versus?.status === "en-linea"
    ? "en línea con el plan"
    : `${planV2RitmoEuros(Math.abs(ritmo.versus?.diff || 0))} ${ritmo.versus?.status === "por-encima" ? "por encima" : "por debajo"} del plan`;
  return `A vuestro ritmo, el gasto variable de ${mes} cerraría en unos ${planV2RitmoEuros(ritmo.projected)}${banda}: ${versus}, que prevé ${planV2RitmoEuros(ritmo.planned)}.`;
}

/** Cómo se sabe: los meses del perfil, hasta qué día llega el extracto y cuánto acertaba el día 15; y que la previsión no cambia. */
function planV2RitmoNota(ritmo) {
  const acierto = Number.isFinite(ritmo.error15) && ritmo.error15 !== null ? ` El día 15 acertaba de media con un ±${Math.max(1, Math.round(ritmo.error15 * 100))} %.` : "";
  return `Sale de vuestros ${ritmo.monthsUsed} últimos meses de extracto, con lo gastado hasta el día ${ritmo.asOfDay}.${acierto} La previsión sigue con lo prudente: lo mayor entre lo previsto y lo gastado.`;
}

function planV2RitmoVariableHtml(today, monthKey) {
  if (monthKey !== String(today).slice(0, 7)) return "";
  const ritmo = planV2RitmoVariable(today);
  if (!ritmo) return "";
  if (ritmo.ready) {
    return `<div class="plan-v2-ritmo-variable" data-plan-v2-ritmo="${escapeHtml(ritmo.versus?.status || "")}">
      <p class="hoy-v2-month-real${ritmo.versus?.status === "por-encima" ? " is-over" : ""}">${escapeHtml(planV2RitmoFrase(ritmo, monthKey))}</p>
      <p class="plan-v2-nota">${escapeHtml(planV2RitmoNota(ritmo))}</p>
    </div>`;
  }
  const P = globalThis.FinanceCanonicalVariablePace;
  if (ritmo.reason === "pronto") return `<p class="plan-v2-nota plan-v2-ritmo-variable" data-plan-v2-ritmo="pronto">A qué ritmo va el gasto variable sale a partir del día ${P.MIN_DAY}, con el extracto de estos días.</p>`;
  if (ritmo.reason === "pocos-meses" && ritmo.monthsUsed > 0) return `<p class="plan-v2-nota plan-v2-ritmo-variable" data-plan-v2-ritmo="pocos-meses">Con ${P.MIN_MONTHS} meses de extracto completos (lleváis ${ritmo.monthsUsed}), aquí saldrá a qué ritmo cerraréis el gasto variable.</p>`;
  return "";
}

function planV2RitmoHtml({ month, entries, asignado, today }) {
  const monthKey = month.key;
  const todayKey = String(today).slice(0, 7);
  const [year, monthNumber] = monthKey.split("-").map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate() || 30;
  const future = monthKey > todayKey;
  const day = monthKey === todayKey ? Number(String(today).slice(8, 10)) || 1 : future ? 0 : daysInMonth;
  const realEntries = entries.expense.filter((entry) => entry.hasActual);
  const real = round2(realEntries.reduce((sum, entry) => sum + Number(entry.usado || 0), 0));
  const spentPct = asignado > 0 ? Math.min(100, Math.round((real / asignado) * 100)) : 0;
  const expectedPct = Math.round((day / daysInMonth) * 100);
  const over = asignado > 0 && real > asignado;
  const head = future
    ? `<span>empieza el 1</span>`
    : `<span>${monthKey === todayKey ? `día ${day} de ${daysInMonth}` : "mes terminado"}</span>`;
  const marker = future ? "" : `<span class="hoy-v2-pace-today plan-v2-esperado" style="left:${expectedPct}%"></span>`;
  const label = future
    ? `Aún no ha empezado; asignados ${money(asignado)}.`
    : `Gastado ${money(real)} de ${money(asignado)} (${spentPct} %); a estas alturas se esperaba el ${expectedPct} %.`;
  const note = future
    ? `<p class="plan-v2-nota">La barra se llenará con el extracto de ${escapeHtml(planV2MonthName(monthKey))}.</p>`
    : realEntries.length
      ? `<p class="hoy-v2-month-real${over ? " is-over" : ""}">Gastado <strong>${escapeHtml(money(real))}</strong> de ${escapeHtml(money(asignado))} en ${realEntries.length} ${realEntries.length === 1 ? "partida" : "partidas"} con real. La marca azul es lo que esperabais haber gastado ${monthKey === todayKey ? "hoy" : "al acabar el mes"}.</p>`
      : `<p class="plan-v2-nota">Sin gasto real: la barra se llena con el extracto. La marca azul es lo que esperabais haber gastado ${monthKey === todayKey ? "hoy" : "al acabar el mes"}.</p>
        <button type="button" class="e19-btn e19-btn-secondary plan-v2-accion" data-plan-v2-nav="datos-importar">Importar extracto</button>`;
  return `<article class="hoy-v2-card plan-v2-ritmo-mes">
    <div class="hoy-v2-card-head"><p class="plan-v2-titulo">Ritmo del mes</p>${head}</div>
    <div class="hoy-v2-pace" role="img" aria-label="${escapeHtml(label)}">
      ${realEntries.length ? `<span class="hoy-v2-pace-fill${over ? " is-over" : ""}" style="width:${spentPct}%"></span>` : ""}
      ${marker}
    </div>
    ${note}
    ${future ? "" : planV2CosteMensualHtml(monthKey, real)}
    ${planV2RitmoVariableHtml(today, monthKey)}
  </article>`;
}

// P1 (b) · D-N59 (28/11/2026, «opción 1, solo en el análisis»): el coste del mes con los pagos «cada N meses» repartidos. Los reales no
// cambian (el pago sigue entero en su mes, que es lo que cuadra Cierre con el banco): es una línea más, bajo lo gastado. Los pagos son los
// que el hogar marca «cada N meses» en la ficha de un movimiento, como en el Mapa de pagos; sin ninguno marcado, no sale nada.
function planV2PagosRepartibles(monthKey) {
  const grupos = new Map();
  (baseData?.transactions || []).forEach((row) => {
    if (!row || !(Number(row.amount) < 0) || !row.date) return;
    const tipo = actionTypeForMovement(row);
    if (!tipo?.confirmed || tipo.recurring !== true || !(Number(tipo.everyMonths) >= 2)) return;
    const clave = typeof movementMappingGroupKey === "function" ? movementMappingGroupKey(row) : movementMappingKey(row);
    const g = grupos.get(clave) || { id: clave, label: movementDisplayName(row), importe: 0, fecha: "", cadaMeses: Number(tipo.everyMonths), enEsteMes: 0 };
    if (String(row.date) > g.fecha) Object.assign(g, { fecha: String(row.date), importe: Math.abs(Number(row.amount)), label: movementDisplayName(row), cadaMeses: Number(tipo.everyMonths) });
    // Solo se descuenta lo que está dentro del gasto real del mes: con partida de gasto.
    if (String(row.date).slice(0, 7) === monthKey && mappingForMovement(row)?.kind === "expense") g.enEsteMes += Math.abs(Number(row.amount));
    grupos.set(clave, g);
  });
  return [...grupos.values()];
}

function planV2CosteMensualHtml(monthKey, real) {
  const engine = globalThis.FinanceCanonicalCosteMensual;
  if (!engine || !(real > 0)) return "";
  let res;
  try { res = engine.costeMensual({ real, pagos: planV2PagosRepartibles(monthKey) }); } catch { return ""; }
  if (!res.ok || Math.abs(res.mensual - res.real) < 1) return "";
  return `<p class="plan-v2-nota plan-v2-coste-mensual">${escapeHtml(engine.frase(res, { euros: (v) => money(v) }))} Los reales y Cierre no cambian: el pago sigue entero en su mes.</p>`;
}


// ---------- N9 (28/11/2026, D-N62) · «El año pasado, este mes» ----------
// Los cargos del mismo mes del año anterior que no son de cada mes y que la partida no tiene prevista (canonical-anyo-pasado.js). Cada
// uno: «Ponerlo en el plan» (sube el previsto de su partida en ese importe, como un cambio sin guardar: se ve en el pie de impacto y se
// guarda o descarta allí) o «Fue una vez» (no vuelve a salir; con deshacer). Plegado (nada) si no hay nada que decir. La tarjeta sale en
// los dos temas (renderPlanMes la pinta también en la tabla de siempre); lo que escribe vive en app.js (handlePlanAnyoPoner y
// handlePlanAnyoUnaVez), como el resto de cambios de esta pantalla.
const PLAN_ANYO_KEY = "plan-anyo-pasado-descartados";

function planV2AnyoDescartados() {
  try {
    const raw = JSON.parse(storageGet(storageKey(PLAN_ANYO_KEY), "[]"));
    return Array.isArray(raw) ? raw.map(String).slice(-500) : [];
  } catch {
    return [];
  }
}

function planV2AnyoModelo({ month, entries, today }) {
  const engine = globalThis.FinanceCanonicalAnyoPasado;
  if (!engine || !month?.key || month.key < String(today || "").slice(0, 7)) return null;
  const previstos = {};
  const nombres = {};
  (entries?.expense || []).forEach((entry) => {
    const key = seriesKeyForRow(entry.row);
    if (!key || planMesIsFinancingRowKey(key)) return;
    previstos[key] = Number(entry.planned || 0);
    nombres[key] = entry.label;
  });
  const movimientos = (baseData?.transactions || []).filter((row) => row && row.date && Number(row.amount) < 0).map((row) => {
    const mapping = mappingForMovement(row);
    const partidaKey = mapping?.kind === "expense" && mapping.row ? seriesKeyForRow(mapping.row) : null;
    const financiacion = partidaKey ? planMesIsFinancingRowKey(partidaKey) : false;
    const traspaso = typeof movementIsInternalTransfer === "function" && movementIsInternalTransfer(row);
    return {
      fecha: String(row.date),
      importe: Number(row.amount),
      clave: typeof movementMappingGroupKey === "function" ? movementMappingGroupKey(row) : movementMappingKey(row),
      concepto: movementDisplayName(row),
      partidaKey: financiacion ? null : partidaKey,
      partidaNombre: partidaKey ? nombres[partidaKey] || mapping.row?.name || null : null,
      excluir: financiacion || traspaso,
    };
  });
  try {
    return engine.cargos({ mes: month.key, movimientos, previstos, descartados: planV2AnyoDescartados() });
  } catch {
    return null;
  }
}

function planV2AnyoHtml(ctx) {
  const res = planV2AnyoModelo(ctx);
  if (!res?.ok || res.sinHistoria || !res.filas.length) return "";
  const locked = planMesEditLocked(ctx.month);
  const origen = planV2MonthName(res.mesOrigen).replace(/ (\d{4})$/, " de $1");
  const destino = planV2MonthName(ctx.month.key);
  const filas = res.filas.map((f) => {
    const motivo = f.estado === "sin-partida"
      ? "sin partida: clasificadlo en Movimientos para poder preverlo"
      : f.estado === "sin-previsto"
        ? `${f.partidaNombre || "su partida"} no tiene nada previsto en ${destino}`
        : `${f.partidaNombre || "su partida"} tiene ${money(f.previsto)} previstos en ${destino}`;
    const poner = f.partidaKey && !locked
      ? `<button type="button" class="e19-btn e19-btn-secondary" data-plan-anyo-poner="${escapeHtml(f.partidaKey)}" data-plan-anyo-importe="${escapeHtml(String(f.importe))}" data-plan-anyo-concepto="${escapeHtml(f.concepto)}">Ponerlo en el plan</button>`
      : "";
    return `<li class="plan-v2-nota" data-plan-v2-anyo-fila="${escapeHtml(f.clave)}"><strong>${escapeHtml(f.concepto)}</strong> · ${escapeHtml(money(f.importe))} el ${escapeHtml(String(Number(f.fecha.slice(8, 10))))} de ${escapeHtml(origen.split(" ")[0])}<br /><small>${escapeHtml(motivo)}</small><br />${poner} <button type="button" class="link-button" data-plan-anyo-una-vez="${escapeHtml(f.clave)}" data-plan-anyo-concepto="${escapeHtml(f.concepto)}">Fue una vez</button></li>`;
  }).join("");
  const mas = res.ocultas > 0 ? `<p class="plan-v2-nota">Y ${res.ocultas} ${res.ocultas === 1 ? "cargo más" : "cargos más"}, más pequeños.</p>` : "";
  return `<article class="hoy-v2-card" data-plan-v2-anyo aria-labelledby="planV2AnyoTitulo">
    <div class="hoy-v2-card-head"><h3 class="plan-v2-titulo" id="planV2AnyoTitulo">En ${escapeHtml(origen)} pagasteis esto y no está en el plan</h3></div>
    <p class="plan-v2-nota">Lo que no se repite cada mes y su partida no tiene previsto (o no llega). «Ponerlo en el plan» sube el previsto de su partida en ese importe: lo veréis en el pie antes de guardar. Con un año de historia no sabemos si vuelve: decidís vosotros.</p>
    <ul>${filas}</ul>${mas}
  </article>`;
}

function planV2MasHtml() {
  const sobres = sobresEnabled();
  return `<p class="plan-v2-mas">También: <button type="button" class="link-button" data-plan-v2-sobres aria-pressed="${sobres ? "true" : "false"}">Sobres ${sobres ? "activados" : "desactivados"}</button> · <button type="button" class="link-button" data-e17-open="guide">Guía de Plan</button></p>`;
}

// ---------- Partidas ----------

function planV2RowHtml(entry, monthKey, editLocked, collapsed, note = "") {
  const rowKey = seriesKeyForRow(entry.row);
  const planned = Number(entry.planned || 0);
  const real = entry.hasActual ? Number(entry.usado || 0) : null;
  const queda = round2(planned - (real ?? 0));
  const expense = entry.kind === "expense";
  const quedaClass = expense && queda < 0 ? " is-over" : "";
  const pct = planned > 0 && real !== null ? Math.min(100, Math.round((real / planned) * 100)) : 0;
  const ritmoLabel = real === null ? "Sin real todavía" : `Real ${money(real)} de ${money(planned)} previstos`;
  return `<tr class="plan-v2-fila${entry.plannedDraft ? " plan-mes-row-draft" : ""}${real !== null ? " tiene-real" : ""}" data-plan-mes-key="${escapeHtml(entry.key)}" data-plan-mes-block="${escapeHtml(entry.sectionName)}"${collapsed ? " hidden" : ""}>
    <td class="plan-v2-nombre">${escapeHtml(entry.label)}${note ? `<small>${escapeHtml(note)}</small>` : ""}</td>
    <td class="plan-v2-previsto"><span class="plan-v2-importe"><input type="text" inputmode="decimal" autocomplete="off" data-plan-mes-planned="${escapeHtml(rowKey)}" data-plan-mes-month="${escapeHtml(monthKey)}" aria-label="Previsto de ${escapeHtml(entry.label)}" value="${escapeHtml(planV2InputValue(planned))}"${editLocked ? " disabled" : ""} /><span aria-hidden="true">€</span></span></td>
    <td class="plan-v2-num" data-plan-v2-etiqueta="real" title="${escapeHtml(planMesUsadoTitle(entry, monthKey))}">${real === null ? "—" : escapeHtml(money(real))}</td>
    <td class="plan-v2-num${quedaClass}" data-plan-v2-etiqueta="queda">${escapeHtml(money(queda))}</td>
    <td class="plan-v2-ritmo-celda"><span class="plan-v2-ritmo${real === null ? " is-vacio" : ""}${expense && queda < 0 ? " is-over" : ""}" role="img" aria-label="${escapeHtml(ritmoLabel)}">${real === null ? "" : `<span style="width:${pct}%"></span>`}</span></td>
  </tr>`;
}

function planV2FinanciacionesHtml(block) {
  const count = block.entries.length;
  const zero = block.entries.filter((entry) => Math.abs(Number(entry.planned || 0)) < 0.005).length;
  const withReal = block.entries.filter((entry) => entry.hasActual);
  const real = withReal.length ? round2(withReal.reduce((sum, entry) => sum + Number(entry.usado || 0), 0)) : null;
  const detail = `${count} ${count === 1 ? "contrato" : "contratos"}${zero ? ` · ${zero} a 0 €` : ""} · se editan en Deuda`;
  return `<tr class="plan-v2-bloque plan-v2-financiaciones">
    <td><span class="plan-v2-bloque-nombre">${escapeHtml(block.sectionName)}</span><small>${escapeHtml(detail)}</small></td>
    <td class="plan-v2-num">${escapeHtml(money(block.subtotal))}</td>
    <td class="plan-v2-num" data-plan-v2-etiqueta="real">${real === null ? "—" : escapeHtml(money(real))}</td>
    <td></td>
    <td class="plan-v2-ritmo-celda"><button type="button" class="plan-v2-ir" data-home-nav="deuda-contratos" aria-label="Editar las cuotas en Deuda › Contratos">›</button></td>
  </tr>`;
}

// La fila del ahorro (T27): como Financiaciones, se ve aquí y se cambia en otra pantalla (Ahorro y objetivos).
function planV2AhorroFilaHtml(ahorro) {
  if (!ahorro) return "";
  return `<tr class="plan-v2-bloque plan-v2-ahorro-fila">
    <td><span class="plan-v2-bloque-nombre">Ahorro</span><small>meta del plan de ahorro · se cambia en Ahorro y objetivos</small></td>
    <td class="plan-v2-num">${escapeHtml(money(ahorro))}</td>
    <td class="plan-v2-num" data-plan-v2-etiqueta="real">—</td>
    <td></td>
    <td class="plan-v2-ritmo-celda"><button type="button" class="plan-v2-ir" data-plan-v2-ahorro aria-label="Cambiar la meta de ahorro en Ahorro y objetivos">›</button></td>
  </tr>`;
}

function planV2PartidasHtml({ entries, month, editLocked, footHtml, today }) {
  const list = [...entries.income, ...entries.expense];
  const blocks = planMesGroupBySection(list);
  const body = blocks.length
    ? blocks
        .map((block) => {
          if (block.sectionName === "Financiaciones") return planV2FinanciacionesHtml(block);
          const collapsed = planMesCollapsedBlocks.has(block.sectionName);
          const single = block.sectionName === "Gastos variables" && block.entries.length === 1;
          const rows = block.entries
            .map((entry) => planV2RowHtml(entry, month.key, editLocked, collapsed, single ? "Una sola partida para todo lo variable: divídela para que la previsión aprenda." : ""))
            .join("");
          return `<tr class="plan-v2-bloque">
            <td><button type="button" class="plan-v2-bloque-nombre" data-plan-mes-block-toggle="${escapeHtml(block.sectionName)}" aria-expanded="${collapsed ? "false" : "true"}"><span class="plan-mes-block-caret" aria-hidden="true"></span>${escapeHtml(block.sectionName)}</button></td>
            <td class="plan-v2-num">${escapeHtml(money(block.subtotal))}</td>
            <td colspan="3"></td>
          </tr>${rows}`;
        })
        .join("")
    : `<tr><td colspan="5" class="registrar-mes-empty">Este mes no tiene partidas.</td></tr>`;
  const ahorroFila = blocks.length ? planV2AhorroFilaHtml(planV2AhorroMes(month, today)) : "";
  const pending = list.filter((entry) => entry.plannedDraft).length;
  const status = pending
    ? `<span class="e19-badge e19-badge-warning">${pending} sin guardar</span>`
    : `<span class="plan-v2-leyenda-cols">previsto · real</span>`;
  return `<article class="hoy-v2-card plan-v2-partidas">
    <div class="hoy-v2-card-head"><h3>Partidas de ${escapeHtml(planV2MonthName(month.key))}</h3>${status}</div>
    <table class="plan-v2-tabla">
      <thead><tr><th scope="col">Partida</th><th scope="col">Previsto</th><th scope="col">Real</th><th scope="col">Queda</th><th scope="col">Ritmo</th></tr></thead>
      <tbody>${body}${ahorroFila}</tbody>
    </table>
    <div class="plan-v2-pie">
      <div class="plan-v2-pie-mes">${footHtml || ""}</div>
      <button type="button" class="registrar-actuals-plan-link plan-v2-partida" data-home-nav="registrar">+ Partida</button>
    </div>
    <p class="plan-v2-clasica"><button type="button" class="link-button" data-plan-v2-clasica>Ver la tabla de siempre</button></p>
  </article>`;
}

// ---------- Entrada: renderPlanMes() la llama con lo que ya ha calculado ----------

// Devuelve true si ha pintado la versión v2 (y renderPlanMes no debe pintar la de siempre).
function planV2Render(model) {
  const plan = qs("plan");
  const lado = qs("planV2Lado");
  const tables = qs("planMesTables");
  if (!planV2Active() || !plan || !lado || !tables) return false;
  planV2PrepareHeader();
  const nav = qs("planV2MesNav");
  if (nav) nav.innerHTML = planV2MesNavHtml(model.months, model.month);
  if (planV2Clasica || sobresEnabled()) {
    plan.classList.remove("plan-v2-mes-on");
    lado.hidden = true;
    lado.innerHTML = "";
    return false;
  }
  if (planV2Pintando) return true;
  const today = isoLocalDate(new Date());
  const ctx = { ...model, today };
  // El foco vuelve al mismo campo tras repintar: con el tabulador se editan varias partidas seguidas.
  const foco = tables.contains(document.activeElement) ? document.activeElement.dataset?.planMesPlanned : null;
  planV2Pintando = true;
  try {
    plan.classList.add("plan-v2-mes-on");
    lado.hidden = false;
    lado.innerHTML = `${planV2SinAsignarHtml(ctx)}${planV2RitmoHtml(ctx)}${planV2AnyoHtml(ctx)}${planV2MasHtml()}`;
    tables.innerHTML = planV2PartidasHtml(ctx);
  } finally {
    planV2Pintando = false;
  }
  if (foco) [...tables.querySelectorAll("[data-plan-mes-planned]")].find((input) => input.dataset.planMesPlanned === foco)?.focus();
  if (!plan.hidden) globalThis.FinanceMedidor?.anotar("plan-v2", "vista"); // XGO-02
  return true;
}

function planV2Init() {
  qs("planV2Lado")?.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-plan-v2-nav]");
    if (nav) {
      globalThis.FinanceMedidor?.anotar("plan-v2", "accion");
      // TRE-D5b (D-N44): la escalera del próximo euro está en Deuda › Plan (antes en Ofertas); se abre en cuanto se pinta.
      if (nav.hasAttribute("data-plan-v2-euro")) globalThis.pedirDeudaProxEuro?.();
      planV2Nav(nav.dataset.planV2Nav);
      return;
    }
    if (event.target.closest("[data-plan-v2-sobres]")) qs("planSobresToggle")?.click();
  });
  qs("planMesTables")?.addEventListener("click", (event) => {
    if (event.target.closest("[data-plan-v2-ahorro]")) {
      globalThis.FinanceMedidor?.anotar("plan-v2", "accion");
      document.querySelector('[data-plan-tab="ahorro"]')?.click();
      return;
    }
    if (!event.target.closest("[data-plan-v2-clasica]")) return;
    planV2Clasica = true;
    globalThis.FinanceMedidor?.anotar("plan-v2", "descarte");
    renderPlanMes();
    qs("planMesTables")?.querySelector("table")?.focus?.();
  });
  // Guardar los previstos editados es la acción de esta pantalla (el pie de impacto es el de siempre).
  qs("planMesImpactBar")?.addEventListener("click", (event) => {
    if (event.target.closest("[data-plan-mes-impact-save]") && qs("plan")?.classList.contains("plan-v2-mes-on")) globalThis.FinanceMedidor?.anotar("plan-v2", "accion");
  });
}

// Los scripts con defer se ejecutan antes de DOMContentLoaded: así ya están `qs` y el resto de app.js.
if (typeof document !== "undefined") {
  if (document.readyState === "complete") planV2Init();
  else document.addEventListener("DOMContentLoaded", planV2Init);
}

// Plan › Ahorro y objetivos (24/12/2026): cuánto colchón hay, cuánto falta y cuándo se llegaría. Lo pinta renderPlanAhorro() (app.js).
/** El colchón con la misma medida que Hoy (lo que queda sobre la reserva protegida) y el primer mes en que la previsión llega al objetivo, si llega. */
function planColchonModel() {
  const c = savingsPlanCalculations();
  const contrato = globalThis.FinanceCanonicalForecastContract;
  const filas = (canonicalEngineRuns.active?.rows || []).slice(0, -1); // el último mes no tiene pagos siguientes que reservar
  const llega = filas.map((row, index) => Number(row.totalLiquidity) - contrato.cushionReserveAt(canonicalEngineRuns.active.rows, index, agentCaixaFloor()) >= c.emergencyFundTarget);
  const yaLlega = c.emergencyFundGap <= 0;
  const mes = yaLlega ? 0 : llega.indexOf(true);
  const baja = mes < 0 ? -1 : llega.indexOf(false, mes);
  return {
    tiene: c.currentCushionAmount, meses: c.currentCoverage, objetivoMeses: c.values.emergencyBufferMonths, objetivo: c.emergencyFundTarget, falta: c.emergencyFundGap,
    reserva: c.protectedReserve, pagos: c.operationalMonthlyTotal + c.debtServiceMonthlyTotal, yaLlega, llega: mes < 0 ? "" : filas[mes]?.detailMonthKey || "", baja: baja < 0 ? "" : filas[baja].detailMonthKey, hasta: filas.at(-1)?.detailMonthKey || "",
    aMano: planColchonAMano(),
  };
}

/** Gastos cambiados a mano en «Plan ahorro 821»: cuentan en el colchón y allí ya no se pueden cambiar. */
function planColchonAMano() {
  const puestos = savingsPlanOverrides();
  return [["otherFixedNonDebt", "gasto fijo"], ["variableSpendTarget", "gasto variable"]].filter(([key]) => puestos[key] !== undefined)
    .map(([key, nombre]) => ({ key, nombre, puesto: Number(puestos[key] || 0), detectado: Number(savingsPlanBaseValue(key) || 0) })).filter((item) => item.puesto !== item.detectado);
}

function planColchonHtml(m) {
  if (!(m.pagos > 0)) return "";
  const mesLargo = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
  const cien = (valor) => (valor > 0 && valor < 50 ? "menos de 50 €" : money(Math.round(valor / 100) * 100));
  const cambiar = `<button type="button" class="registrar-actuals-plan-link" data-plan-colchon-cambiar>Cambiar los meses de colchón</button>`;
  const titulo = `<h3 class="escenario-motor-panel-title">Vuestro colchón</h3>`;
  if (!(m.objetivoMeses > 0)) return `<article class="e19-card plan-colchon">${titulo}<p>No habéis puesto cuántos meses de colchón queréis.</p>${cambiar}</article>`;
  const cuando = m.yaLlega
    ? `Ya tenéis el colchón que buscáis.${m.baja ? ` Según la previsión, bajaría del objetivo en ${mesLargo(m.baja)}.` : ""}`
    : m.llega
      ? `Si se cumple la previsión, llegaríais en ${mesLargo(m.llega)}.${m.baja ? ` Volvería a bajar del objetivo en ${mesLargo(m.baja)}.` : ""}`
      : m.hasta ? `Con la previsión actual no llegaríais: termina en ${mesLargo(m.hasta)}.` : "";
  const aMano = m.aMano.length ? `<p class="e19-kpi-note">Esta cuenta usa ${m.aMano.map((item) => `un ${item.nombre} de ${escapeHtml(money(item.puesto))} al mes puesto a mano (lo detectado son ${escapeHtml(money(item.detectado))})`).join(" y ")}.
      <button type="button" class="registrar-actuals-plan-link" data-plan-colchon-detectado>Usar lo detectado</button></p>` : "";
  return `<article class="e19-card plan-colchon">
    ${titulo}
    <dl class="plan-colchon-cifras">
      ${m.tiene < 0 ? `<div><dt>Por debajo de la reserva</dt><dd>${escapeHtml(money(-m.tiene))}</dd></div>` : `<div><dt>Tenéis</dt><dd>${escapeHtml(money(m.tiene))}</dd><dd>${!m.yaLlega && m.meses >= m.objetivoMeses ? "casi " : ""}${escapeHtml(coverageMonthsText(m.meses))} meses</dd></div>`}
      <div><dt>Objetivo</dt><dd>${escapeHtml(cien(m.objetivo))}</dd><dd>${escapeHtml(String(m.objetivoMeses).replace(".", ","))} meses</dd></div>
      <div><dt>Os falta</dt><dd>${escapeHtml(cien(m.falta))}</dd></div>
    </dl>
    ${cuando ? `<p><strong>${escapeHtml(cuando)}</strong></p>` : ""}
    <p class="e19-kpi-note">El colchón es lo que queda en las cuentas por encima de la reserva protegida (${escapeHtml(money(m.reserva))}). Cada mes de colchón son ${escapeHtml(cien(m.pagos))}: ${m.aMano.length ? "vuestros gastos y cuotas de un mes" : "lo que pagáis al mes de media"}.</p>
    ${aMano}
    ${cambiar}
  </article>`;
}

/** Quita los gastos puestos a mano que cuentan en el colchón, con «Deshacer» (que solo devuelve esos). El variable también está en la previsión: se rehace su partida. */
function planColchonUsarDetectado() {
  if (laboratorioWriteGuard("Usar el gasto detectado en el colchón")) return;
  const quitados = planColchonAMano();
  const aplicar = (cambiar, foco) => {
    const enTarjeta = Boolean(document.activeElement?.closest?.("#planAhorroPanel, #undoToast"));
    const valores = { ...savingsPlanOverrides() };
    quitados.forEach((item) => cambiar(valores, item));
    scenarioSettings.savingsPlan = valores;
    saveScenarioSettings();
    ensureVariableOperationalSection();
    render();
    if (enTarjeta) document.querySelector(`.plan-colchon ${foco}`)?.focus({ preventScroll: true }); // el botón pulsado desaparece al repintar
  };
  aplicar((valores, { key }) => delete valores[key], "[data-plan-colchon-cambiar]");
  showUndoToast("El colchón usa ya los gastos detectados.", () => aplicar((valores, { key, puesto }) => { valores[key] = puesto; }, "[data-plan-colchon-detectado]"));
}

/** Desde Hoy: Plan › Ahorro y objetivos, con la tarjeta a la vista (en el tema clásico queda bajo la cabecera de Plan). */
function planColchonVer() {
  setPlanTab("ahorro");
  history.pushState(null, "", "#plan");
  setActiveView("plan", { focus: true });
  window.setTimeout(() => {
    const tarjeta = document.querySelector(".plan-colchon");
    if (tarjeta && tarjeta.getBoundingClientRect().top > window.innerHeight / 2) tarjeta.scrollIntoView({ block: "center" });
  }, 60);
}

/**
 * Las huchas (p2State().goals) en Plan › Ahorro y objetivos, solo para verlas: se crean y se cambian donde siempre. Son otra lista que los
 * objetivos de ahorro (scenarioSettings.savingsGoals): no se suman ni se mezclan. Decisión del hogar del 25/12/2026.
 */
function planHuchasHtml() {
  const dominio = globalThis.P2Domain;
  if (!dominio) return "";
  const hoy = isoLocalDate(new Date());
  const huchas = (p2State().goals || []).map((goal) => dominio.goalSnapshot(goal));
  const euros = (valor) => escapeHtml(money(valor, true));
  const filas = huchas.map((hucha) => {
    const cuando = String(hucha.targetDate || "").slice(0, 10); // puede ser solo un mes: la que crea un cambio de vida
    const soloMes = cuando.length === 7;
    const fecha = cuando ? new Date(`${soloMes ? `${cuando}-01` : cuando}T12:00:00`).toLocaleDateString("es-ES", { ...(soloMes ? {} : { day: "numeric" }), month: "long", year: "numeric" }) : "";
    const notas = [
      fecha ? `Para ${soloMes ? "" : "el "}${fecha}${hucha.remaining > 0 && cuando < hoy.slice(0, cuando.length) ? ": la fecha ya pasó" : ""}` : "Sin fecha",
      { paused: "en pausa", cancelled: "cancelada" }[hucha.status] || "",
    ].filter(Boolean).join(" · ");
    return `<li>
      <p class="plan-hucha-cabecera"><strong>${escapeHtml(hucha.name)}</strong><span>${euros(hucha.saved)} de ${euros(hucha.target)}</span></p>
      <progress max="100" value="${hucha.progress}" aria-label="${escapeHtml(hucha.name)}: ahorrado"></progress>
      <p class="e19-kpi-note">${escapeHtml(notas)} · ${hucha.remaining > 0 ? `faltan ${euros(hucha.remaining)}` : hucha.target > 0 ? "completa" : "sin importe"}</p>
    </li>`;
  }).join("");
  return `<article class="e19-card plan-huchas">
    <div class="section-title with-action compact">
      <h3 class="escenario-motor-panel-title" tabindex="-1">Huchas</h3>
      <button type="button" class="e19-btn e19-btn-secondary" data-plan-huchas-gestionar>${huchas.length ? "Gestionar huchas" : "Crear una hucha"}</button>
    </div>
    ${filas ? `<ul>${filas}</ul>` : "<p>Todavía no hay ninguna hucha.</p>"}
    <p class="e19-kpi-note">Lo ahorrado es la suma de las aportaciones apuntadas en cada hucha. Va aparte de los objetivos de ahorro de arriba.</p>
  </article>`;
}

/** Desde Estado de la semana y la Agenda: Plan › Ahorro y objetivos, con las huchas a la vista. */
function planHuchasVer() {
  setPlanTab("ahorro");
  history.pushState(null, "", "#plan");
  setActiveView("plan");
  planHuchasIr(".plan-huchas h3");
}

/** Donde se crean, se cambian y reciben aportaciones: al final de una pantalla larga. */
function planHuchasGestionar() {
  history.pushState(null, "", "#savings-agent");
  setActiveView("savings-agent");
  planHuchasIr("#p2-goals h3");
}

/**
 * Lleva la vista y el foco al título de las huchas en cuanto esté pintado: en un móvil lento la pantalla tarda. Lo de encima puede crecer
 * después, así que se vuelve a colocar mientras el foco siga ahí y nadie haya tocado nada. Se rinde a los 15 segundos. Si el foco pasa a otro
 * sitio sin tocar (lector de pantalla, relleno automático), tampoco se le quita, ni siquiera antes de llegar: solo se mueve desde el botón que
 * lo ha pedido. Si un repintado se lleva el título, el foco cae en el documento y sí se recoloca.
 */
function planHuchasIr(selector) {
  const vista = activeViewId;
  const limite = Date.now() + 15000;
  let quieto = 0;
  let arriba = null;
  let tocado = false;
  const origen = document.activeElement;
  const alTocar = () => { tocado = true; };
  const gestos = ["pointerdown", "keydown", "wheel", "touchstart"];
  const acabar = () => gestos.forEach((gesto) => window.removeEventListener(gesto, alTocar, true));
  gestos.forEach((gesto) => window.addEventListener(gesto, alTocar, { capture: true, passive: true }));
  const paso = () => {
    if (tocado || activeViewId !== vista || Date.now() > limite) { acabar(); return; }
    const titulo = document.querySelector(selector);
    const foco = document.activeElement;
    if (foco && foco !== document.body && foco !== origen && foco !== titulo) { acabar(); return; }
    if (titulo?.getClientRects().length) {
      const ahora = Math.round(titulo.getBoundingClientRect().top + window.scrollY);
      quieto = ahora === arriba && document.activeElement === titulo ? quieto + 1 : 0;
      arriba = ahora;
      if (!quieto) {
        titulo.tabIndex = -1;
        titulo.focus({ preventScroll: true });
        titulo.scrollIntoView({ block: "start" });
      }
      if (quieto >= 5) { acabar(); return; }
    }
    window.setTimeout(paso, 150);
  };
  window.setTimeout(paso, 60);
}

/** Abre Simulador en la casilla de los meses de colchón: está muy abajo en una pantalla larga. */
function planColchonCambiar() {
  history.pushState(null, "", "#simulator");
  setActiveView("simulator");
  window.setTimeout(() => {
    qs("emergencyBufferMonths")?.scrollIntoView({ block: "center" });
    qs("emergencyBufferMonths")?.focus({ preventScroll: true });
  }, 60);
}
