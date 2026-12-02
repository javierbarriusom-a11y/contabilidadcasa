// Deuda › Préstamo para saldar (14/11/2026, petición del hogar): la pestaña para mirar en pareja un préstamo personal que cancele
// las deudas más caras y un plan agresivo para saldarlo todo. El cálculo vive en canonical-loan-payoff-plan.js (puro, sobre el
// motor de «Camino a deuda cero»); aquí solo se leen los contratos que ya declara Deuda › Contratos, se pinta y se atienden los
// controles. Los parámetros se recuerdan en este navegador (almacén local de la app, como la oferta de reunificación de Comparar):
// no son datos del hogar sino una simulación. No pide, firma ni escribe nada en el plan (A11-4).
//
// Script de pantalla: se carga antes de app.js y comparte su ámbito global (qs, money, escapeHtml, storageGet, storageSet,
// storageKey, escenarioMotorDebtOptions…). Sin DOM al cargarse: views/deuda.js llama a `renderPrestamoDeuda` desde
// `renderDeudaPrestamo`, que engancha las escuchas la primera vez. Los controles están en index.html y nunca se repintan (así el
// foco y lo tecleado no se pierden); solo se repinta el resultado.
const PRESTAMO_STORE_KEY = "deuda-prestamo-saldar";
const PRESTAMO_FIELDS = {
  capital: { id: "prestamoCapital", range: "prestamoCapitalRango", integer: false },
  months: { id: "prestamoPlazo", range: "prestamoPlazoRango", integer: true },
  tinPct: { id: "prestamoTin" },
  openingFeePct: { id: "prestamoComision" },
  earlyFeePct: { id: "prestamoComisionAnticipada" },
  extraMonthly: { id: "prestamoExtra" },
  monthlyIncome: { id: "prestamoIngresos" },
  // 2/12/2026 · «Pagar con mi caja»: sin pedir préstamo, un pago de golpe a las deudas con coste. El suelo es el de ESTE ejercicio, no el de la app.
  cashAmount: { id: "prestamoCajaImporte" },
  cashFeePct: { id: "prestamoCajaComision" },
  cashToday: { id: "prestamoCajaHoy" },
  floor: { id: "prestamoSuelo" },
};
let prestamoState = null;
let prestamoLastError = "";

function prestamoEngine() {
  return globalThis.FinanceCanonicalLoanPayoffPlan || null;
}

function prestamoDefaults() {
  const engine = prestamoEngine();
  const base = engine ? engine.DEFAULTS : { capital: 16500, months: 72, tinPct: 8.5, openingFeePct: 0, earlyFeePct: 0, extraMonthly: 0, keepPaying: true };
  return {
    capital: base.capital,
    months: base.months,
    tinPct: base.tinPct,
    openingFeePct: base.openingFeePct,
    earlyFeePct: base.earlyFeePct,
    extraMonthly: base.extraMonthly,
    monthlyIncome: null,
    cashAmount: 0,
    cashFeePct: 0,
    cashToday: null,
    floor: null,
    keepPaying: base.keepPaying,
    includeMortgage: false,
    holder: "",
    selection: "auto",
    label: "",
    insuranceMonthly: 0,
    datos: prestamoDatosVacios(),
    offerB: prestamoOfferBEmpty(),
  };
}

// 26/11/2026 · «Comparar con otra oferta»: los campos de la segunda oferta (sin deslizadores) y su estado vacío.
const PRESTAMO_B_FIELDS = {
  capital: { id: "prestamoBCapital", integer: false },
  months: { id: "prestamoBPlazo", integer: true },
  tinPct: { id: "prestamoBTin" },
  openingFeePct: { id: "prestamoBComision" },
  earlyFeePct: { id: "prestamoBComisionAnticipada" },
  insuranceMonthly: { id: "prestamoBSeguro" },
};

function prestamoOfferBEmpty() {
  return { label: "", capital: null, months: null, tinPct: null, openingFeePct: 0, earlyFeePct: 0, insuranceMonthly: 0, datos: prestamoDatosVacios() };
}

// N4 (28/11/2026, D-N61 a): lo que el papel del banco no dice y mueve el veredicto. «Pendiente» es lo de partida (dato ausente no es
// un sí); lo guardado antes de N4 carga como pendiente.
function prestamoDatosVacios() {
  return { seguro: "pendiente", finalidad: "pendiente", cancelacion: "pendiente" };
}

function prestamoDatosDe(raw) {
  const engine = globalThis.FinanceCanonicalLoanOffersCompare;
  if (engine?.datosOf) return engine.datosOf({ datos: raw });
  return { ...prestamoDatosVacios(), ...(raw && typeof raw === "object" ? raw : {}) };
}

/** La segunda oferta cuenta cuando tiene capital, plazo y TIN. */
function prestamoOfferBReady(offer) {
  return Boolean(offer) && ["capital", "months", "tinPct"].every((key) => offer[key] !== null && offer[key] !== undefined && Number.isFinite(Number(offer[key])));
}

// Los ingresos del hogar que ya conoce la app (los mismos que lee el guardarraíl de apalancamiento), solo como valor de partida.
function prestamoKnownIncome() {
  try {
    const fromState = typeof state !== "undefined" && state ? Number(state.baseHouseholdIncome) : NaN;
    if (Number.isFinite(fromState) && fromState > 0) return fromState;
    const fromBase = typeof baseData !== "undefined" && baseData ? Number(baseData.assumptions?.monthlyIncome) : NaN;
    return Number.isFinite(fromBase) && fromBase > 0 ? fromBase : null;
  } catch {
    return null;
  }
}

function prestamoLoad() {
  const defaults = prestamoDefaults();
  let saved = {};
  try {
    const raw = typeof storageGet === "function" ? storageGet(storageKey(PRESTAMO_STORE_KEY), "{}") : "{}";
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") saved = parsed;
  } catch {
    saved = {};
  }
  const num = (value, fallback) => (value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? fallback : Number(value));
  const loaded = {
    capital: num(saved.capital, defaults.capital),
    months: Math.round(num(saved.months, defaults.months)),
    tinPct: num(saved.tinPct, defaults.tinPct),
    openingFeePct: num(saved.openingFeePct, defaults.openingFeePct),
    earlyFeePct: num(saved.earlyFeePct, defaults.earlyFeePct),
    extraMonthly: num(saved.extraMonthly, defaults.extraMonthly),
    monthlyIncome: num(saved.monthlyIncome, prestamoKnownIncome()),
    cashAmount: num(saved.cashAmount, 0),
    cashFeePct: num(saved.cashFeePct, 0),
    cashToday: num(saved.cashToday, null),
    floor: num(saved.floor, null),
    keepPaying: typeof saved.keepPaying === "boolean" ? saved.keepPaying : defaults.keepPaying,
    includeMortgage: saved.includeMortgage === true,
    holder: typeof saved.holder === "string" ? saved.holder.slice(0, 40) : "",
    selection: Array.isArray(saved.selection) ? saved.selection.map(String).slice(0, 40) : "auto",
    label: typeof saved.label === "string" ? saved.label.slice(0, 40) : "",
    insuranceMonthly: num(saved.insuranceMonthly, 0),
    datos: prestamoDatosDe(saved.datos),
    offerB: (() => {
      const b = saved.offerB && typeof saved.offerB === "object" ? saved.offerB : {};
      const empty = prestamoOfferBEmpty();
      return {
        label: typeof b.label === "string" ? b.label.slice(0, 40) : "",
        capital: num(b.capital, empty.capital),
        months: b.months === null || b.months === undefined ? null : Math.round(num(b.months, 0)) || null,
        tinPct: num(b.tinPct, empty.tinPct),
        openingFeePct: num(b.openingFeePct, 0),
        earlyFeePct: num(b.earlyFeePct, 0),
        insuranceMonthly: num(b.insuranceMonthly, 0),
        datos: prestamoDatosDe(b.datos),
      };
    })(),
  };
  return loaded;
}

function prestamoSave() {
  if (!prestamoState || typeof storageSet !== "function") return;
  try {
    storageSet(storageKey(PRESTAMO_STORE_KEY), JSON.stringify(prestamoState));
  } catch {
    // Sin almacén (modo privado), la simulación sigue funcionando en memoria.
  }
}

function prestamoPct(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  return `${Number(value).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
}

function prestamoMonthText(key) {
  const match = /^(\d{4})-(\d{2})$/.exec(key || "");
  if (!match) return "sin fecha";
  return new Date(Number(match[1]), Number(match[2]) - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
}

function prestamoSpan(months) {
  if (!Number.isFinite(months)) return "—";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const y = years ? `${years} ${years === 1 ? "año" : "años"}` : "";
  const m = rest ? `${rest} ${rest === 1 ? "mes" : "meses"}` : "";
  return [y, m].filter(Boolean).join(" y ") || "0 meses";
}

function prestamoMonths(count) {
  return `${count} ${count === 1 ? "mes" : "meses"}`;
}

function prestamoOptions(todayKey) {
  const s = prestamoState;
  return {
    startMonthKey: todayKey,
    loan: { capital: s.capital, months: s.months, tinPct: s.tinPct, openingFeePct: s.openingFeePct },
    selection: s.selection,
    extraMonthly: s.extraMonthly,
    keepPaying: s.keepPaying,
    earlyFeePct: s.earlyFeePct,
    monthlyIncome: s.monthlyIncome,
    cashAmount: s.cashAmount,
    cashFeePct: s.cashFeePct,
    cashToday: s.cashToday,
    floor: s.floor,
    includeMortgage: s.includeMortgage,
    holder: s.holder,
  };
}

function prestamoOfferHtml(result) {
  const t = result.terms;
  const holder = result.holder ? ` · a nombre de ${escapeHtml(result.holder)}` : "";
  const feeRow = t.openingFee > 0
    ? `<div class="pre-linea pre-sub"><span>— Comisión de apertura (${prestamoPct(t.openingFeePct)})</span><span>${money(t.openingFee, true)}</span></div>
       <div class="pre-linea pre-sub"><span>Dinero que se recibe</span><span>${money(t.netFunds, true)}</span></div>`
    : `<div class="pre-linea pre-sub"><span>— Comisión de apertura (0 %)</span><span>${money(0, true)}</span></div>`;
  return `<article class="e19-card pre-oferta" aria-labelledby="prestamoOfertaTitulo">
      <h3 class="pre-oferta-titulo" id="prestamoOfertaTitulo">Cuota mensual</h3>
      <p class="pre-cuota">${money(t.payment, true)}</p>
      <div class="pre-tipos"><div><strong>${prestamoPct(t.tinPct)}</strong><span>TIN</span></div><div><strong>${prestamoPct(t.taePct)}</strong><span>TAE</span></div></div>
      <p class="pre-oferta-resumen">${money(t.capital, true)} · ${prestamoMonths(t.months)} (${prestamoSpan(t.months)})${holder}</p>
      <div class="pre-linea"><span>Importe solicitado</span><strong>${money(t.capital, true)}</strong></div>
      <div class="pre-linea"><span>Coste total del préstamo</span><strong>${money(t.totalCost, true)}</strong></div>
      <div class="pre-linea pre-sub"><span>— Total intereses</span><span>${money(t.totalInterest, true)}</span></div>
      ${feeRow}
      <div class="pre-linea pre-total"><span>Importe total adeudado</span><strong>${money(round2(t.totalOwed + t.openingFee), true)}</strong></div>
      ${prestamoSeguroLineaHtml(t, prestamoState.insuranceMonthly)}
    </article>`;
}

// Con seguros o vinculaciones, lo que de verdad cuesta al mes y al año (la TAE no los incluye).
function prestamoSeguroLineaHtml(terms, seguro) {
  if (!(Number(seguro) > 0)) return "";
  const engine = prestamoEngine();
  const irr = engine?.monthlyIrr ? engine.monthlyIrr(terms.netFunds, terms.payment + Number(seguro), terms.months) : null;
  const efectivo = irr === null ? null : round2((Math.pow(1 + irr, 12) - 1) * 100);
  return `<p class="e19-kpi-note pre-seguro-nota" data-prestamo-seguro-nota>Con ${money(Number(seguro), true)} al mes de seguros o vinculaciones, la cuota es ${money(round2(terms.payment + Number(seguro)), true)} y el coste efectivo anual, ${prestamoPct(efectivo)} (la TAE no los cuenta).</p>`;
}

// La frase con UNA cifra: cuándo se acaba la deuda con el plan agresivo, y la comparación honesta con pagar lo mismo sin préstamo.
function prestamoVerdictHtml(result) {
  const { today, aggressive, sameEffort } = result.paths;
  if (!result.cancelled.length || !aggressive) {
    return `<article class="e19-card pre-veredicto"><p class="pre-veredicto-titulo">Este préstamo no cancela ninguna deuda</p>
      <p class="e19-kpi-note">${escapeHtml(result.warnings[0] || "Elige qué deudas cancelar.")}</p></article>`;
  }
  const scope = result.includeMortgage ? "Deuda cero" : "Deuda de consumo cero";
  const title = aggressive.debtFreeMonthKey ? `${scope} en ${prestamoMonthText(aggressive.debtFreeMonthKey)}` : `${scope}: alguna deuda no acaba`;
  const parts = [];
  if (today && aggressive.debtFreeMonthKey && today.debtFreeMonthKey && !today.beyondHorizon) {
    const saved = today.monthsToDebtFree - aggressive.monthsToDebtFree;
    parts.push(saved > 0 ? `${prestamoMonths(saved)} antes que hoy` : saved < 0 ? `${prestamoMonths(-saved)} después que hoy` : "la misma fecha que hoy");
    const costDiff = round2(today.totalCost - aggressive.totalCost);
    parts.push(costDiff >= 0 ? `${money(costDiff, true)} menos de intereses y comisiones` : `${money(-costDiff, true)} más de intereses y comisiones`);
  }
  const monthlyLine = result.keepPaying
    ? `pagando ${money(result.aggressiveMonthly, true)} al mes en deudas, lo mismo que hoy${prestamoState.extraMonthly > 0 ? ` más ${money(prestamoState.extraMonthly, true)} de extra` : ""}`
    : `pagando ${money(result.aggressiveMonthly, true)} al mes en deudas`;
  let honest = "";
  if (sameEffort && sameEffort.debtFreeMonthKey && aggressive.debtFreeMonthKey && !sameEffort.beyondHorizon) {
    const months = sameEffort.monthsToDebtFree - aggressive.monthsToDebtFree;
    const money2 = round2(sameEffort.totalCost - aggressive.totalCost);
    const gain = [];
    if (months > 0) gain.push(`os adelanta ${prestamoMonths(months)}`);
    if (money2 > 0.5) gain.push(`os ahorra ${money(money2, true)}`);
    const loss = [];
    if (months < 0) loss.push(`acabáis ${prestamoMonths(-months)} más tarde`);
    if (money2 < -0.5) loss.push(`pagáis ${money(-money2, true)} más`);
    const verdict = gain.length && !loss.length
      ? `el préstamo ${gain.join(" y ")}.`
      : gain.length
        ? `el préstamo ${gain.join(" y ")}, pero ${loss.join(" y ")}.`
        : loss.length
          ? `con el préstamo ${loss.join(" y ")}: lo que aporta es una cuota más baja, no velocidad.`
          : "el préstamo da lo mismo: lo que aporta es una cuota más baja.";
    honest = `<p class="pre-veredicto-honesto">Sin préstamo, poniendo el mismo dinero al mes en vuestras deudas de hoy, llegaríais en ${escapeHtml(prestamoMonthText(sameEffort.debtFreeMonthKey))}: ${escapeHtml(verdict)}</p>`;
  }
  return `<article class="e19-card pre-veredicto" aria-labelledby="prestamoVeredictoTitulo">
      <p class="pre-veredicto-eyebrow">Plan agresivo</p>
      <p class="pre-veredicto-titulo" id="prestamoVeredictoTitulo">${escapeHtml(title)}</p>
      <p class="pre-veredicto-sub">${escapeHtml([monthlyLine, ...parts].join(" · "))}</p>
      ${honest}
    </article>`;
}

function prestamoCancelHtml(result) {
  if (!result.candidates.length) {
    return `<article class="e19-card pre-cancela"><h3 class="escenario-motor-panel-title">Qué cancela</h3>
      <p class="e19-kpi-note">No hay deudas con capital pendiente${result.includeMortgage ? "" : " (sin contar la hipoteca)"}. Dalas de alta en <a href="#deuda-contratos">Contratos</a>.</p></article>`;
  }
  const byId = new Map(result.allocations.map((row) => [row.id, row]));
  const rows = result.candidates.map((row) => {
    const allocation = byId.get(row.id);
    const checked = allocation && allocation.amount > 0;
    const selected = Array.isArray(prestamoState.selection) ? prestamoState.selection.includes(row.id) : checked;
    const id = `prestamoSel-${row.id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
    const status = !allocation
      ? row.aprPct !== null && result.terms.taePct !== null && row.aprPct <= result.terms.taePct ? "más barata que el préstamo" : "se queda"
      : allocation.unfunded ? "no llega el dinero" : allocation.full ? "se cancela entera" : `se cancela en parte (${money(allocation.amount, true)})`;
    const freed = allocation && allocation.full && allocation.freedPayment > 0 ? `libera ${money(allocation.freedPayment, true)}/mes` : row.projected ? `${money(row.payment, true)}/mes` : "sin cuota activa";
    return `<li class="pre-deuda${checked ? " pre-deuda-sel" : ""}">
        <input type="checkbox" id="${escapeHtml(id)}" data-prestamo-sel="${escapeHtml(row.id)}"${selected ? " checked" : ""} />
        <label for="${escapeHtml(id)}"><span class="pre-deuda-nombre">${escapeHtml(row.label)}${row.revolving ? ' <span class="e19-badge e19-badge-neutral">tarjeta o línea</span>' : ""}</span>
          <span class="pre-deuda-datos">${money(row.principal, true)} pendiente · TAE ${prestamoPct(row.aprPct)}${row.rateSource === "implied" ? " (deducida)" : ""} · ${escapeHtml(freed)}</span></label>
        <span class="pre-deuda-estado">${escapeHtml(status)}</span>
      </li>`;
  }).join("");
  const mode = result.selection === "manual"
    ? `Elegidas a mano. <button type="button" class="pre-enlace" data-prestamo-auto>Volver a la selección automática</button>`
    : "Selección automática: las más caras que el préstamo, de la TAE más alta a la más baja, hasta agotar el dinero. Marca o desmarca para elegir a mano.";
  const summary = result.allocated > 0
    ? `<p class="pre-cancela-resumen">Cancela <strong>${money(result.allocated, true)}</strong>${result.weightedAprPct !== null ? ` con una TAE media del ${prestamoPct(result.weightedAprPct)}` : ""} y libera <strong>${money(result.freedPayments, true)} al mes</strong> de cuotas, frente a ${money(result.terms.payment, true)} de la cuota nueva.</p>`
    : "";
  const leftOut = result.mortgagesLeftOut.length
    ? `<p class="e19-kpi-note">Fuera de la cuenta: ${result.mortgagesLeftOut.map((row) => `${escapeHtml(row.label)} (${money(row.principal, true)})`).join(", ")}. Un préstamo personal no la cancela; márcala en «Contar la hipoteca» para verla dentro.</p>`
    : "";
  return `<article class="e19-card pre-cancela" aria-labelledby="prestamoCancelaTitulo">
      <h3 class="escenario-motor-panel-title" id="prestamoCancelaTitulo">Qué cancela</h3>
      <p class="e19-kpi-note">${mode}</p>
      <ul class="pre-deudas">${rows}</ul>
      ${summary}${leftOut}
      <p class="e19-kpi-note">Los datos salen de <a href="#deuda-contratos">Deuda › Contratos</a>: si una cifra no cuadra, corrígela allí y se recalcula aquí.</p>
    </article>`;
}

function prestamoChecksHtml(result) {
  const items = result.checks.map((check) => {
    const fix = !check.pass && check.fixMonths ? `<button type="button" class="e19-btn e19-btn-secondary pre-probar" data-prestamo-fix-months="${check.fixMonths}">Probar a ${check.fixMonths} meses</button>` : "";
    const detail = check.id === "intereses" && Number.isFinite(check.diff)
      ? (check.diff > 0 ? `${money(check.diff, true)} más que hoy si solo se paga la cuota nueva` : `${money(-check.diff, true)} menos que hoy`)
      : check.detail.replace(/(\d+(?:\.\d+)?) €/g, (match, value) => money(Number(value), true));
    return `<li class="pre-check-item${check.pass ? " pre-ok" : " pre-ko"}">
        <span class="pre-check-icono" aria-hidden="true">${check.pass ? "✓" : "✕"}</span>
        <span class="pre-check-texto"><strong>${escapeHtml(check.title)}</strong><small>${escapeHtml(detail)}</small></span>
        <span class="sr-only">${check.pass ? "Cumple" : "No cumple"}</span>${fix}
      </li>`;
  }).join("");
  const income = result.checks.some((check) => check.id === "ratio") ? "" : `<p class="e19-kpi-note">Sin ingresos del hogar no se juzga el ratio de deuda: escríbelos en las condiciones.</p>`;
  return `<article class="e19-card pre-politica" aria-labelledby="prestamoPoliticaTitulo">
      <div class="pre-politica-cabecera"><h3 class="escenario-motor-panel-title" id="prestamoPoliticaTitulo">Vuestra política de deuda</h3>
        <span class="pre-politica-cuenta${result.checksPassed < result.checks.length ? " pre-incumple" : ""}">cumple ${result.checksPassed} de ${result.checks.length}</span></div>
      <ul class="pre-checks">${items}</ul>${income}
    </article>`;
}

function prestamoPathCard(title, path, note, tone) {
  if (!path) return `<div class="pre-camino"><p class="pre-camino-titulo">${escapeHtml(title)}</p><p class="e19-kpi-note">Sin datos.</p></div>`;
  const date = path.debtFreeMonthKey ? prestamoMonthText(path.debtFreeMonthKey) : "no acaba en 50 años";
  return `<div class="pre-camino pre-camino-${tone}">
      <p class="pre-camino-titulo"><span class="pre-punto" aria-hidden="true"></span>${escapeHtml(title)}</p>
      <dl>
        <div><dt>Al mes en deudas</dt><dd>${money(path.monthlyPayment, true)}</dd></div>
        <div><dt>Deuda cero</dt><dd>${escapeHtml(date)}</dd></div>
        <div><dt>Tiempo</dt><dd>${path.monthsToDebtFree ? escapeHtml(prestamoSpan(path.monthsToDebtFree)) : "—"}</dd></div>
        <div><dt>Intereses y comisiones</dt><dd>${path.beyondHorizon ? "sin tope" : money(path.totalCost, true)}</dd></div>
      </dl>
      <p class="pre-camino-nota">${escapeHtml(note)}</p>
    </div>`;
}


// 2/12/2026 · «Pagar con mi caja» (sin pedir préstamo): lo que cuesta, lo que ahorra, si respeta el suelo de este ejercicio y la menor de las
// tres opciones por intereses y comisiones. Solo aparece si se escribe un importe; no es el suelo de la app y nada de aquí lo cambia.
function prestamoCashHtml(result) {
  const c = result && result.cash;
  if (!c) return "";
  const filas = c.allocations
    .filter((row) => row.amount > 0)
    .map((row) => `<li>${escapeHtml(row.label)} · ${money(row.amount, true)}${row.aprPct !== null ? ` · TAE ${escapeHtml(prestamoPct(row.aprPct))}` : ""}${row.full ? " · cancelada" : " · en parte"}</li>`)
    .join("");
  const opciones = [
    ["seguir como hoy", result.paths.today],
    ["pedir el préstamo (solo con sus cuotas)", result.paths.withLoan],
    ["pagar con la caja", c.path],
  ].filter(([, path]) => path && !path.beyondHorizon);
  const mejor = opciones.length ? opciones.reduce((a, b) => (b[1].totalCost < a[1].totalCost ? b : a)) : null;
  const f = c.floorCheck;
  const suelo = f
    ? `<p class="pre-camino-nota" role="status">Con ese pago la caja quedaría en <strong>${money(f.left, true)}</strong> (suelo de este ejercicio: ${money(f.floor, true)}): <strong>${f.ok ? "lo respeta" : `no lo respeta; como mucho ${money(f.maxApplicable, true)}`}</strong>.</p>`
    : `<p class="pre-camino-nota">Escribe tu caja de hoy y el suelo de este ejercicio para comprobar que el pago no los cruza.</p>`;
  return `<article class="e19-card pre-caja-card" aria-labelledby="prestamoCajaTitulo">
      <p class="pre-camino-titulo" id="prestamoCajaTitulo">Pagar con mi caja, sin pedir préstamo</p>
      <p>Pagas <strong>${money(c.applied, true)}</strong>${c.fee > 0 ? ` más ${money(c.fee, true)} de comisión por cancelar` : ""}: salen <strong>${money(c.outflow, true)}</strong> de la caja.${c.saving !== null ? ` Intereses que evitas frente a seguir como hoy: <strong>${money(c.saving, true)}</strong>${c.saving < 0 ? " (te cuesta más)" : ""}.` : ""}</p>
      <ul>${filas || "<li>Ninguna deuda con coste que cancelar.</li>"}</ul>
      ${suelo}
      ${prestamoPathCard("Con mi caja", c.path, "Tras pagar de golpe, solo las cuotas que queden.", "same")}
      ${mejor ? `<p class="pre-camino-nota"><strong>Menor coste en intereses y comisiones:</strong> ${escapeHtml(mejor[0])} (${money(mejor[1].totalCost, true)}). Es una cuenta de intereses: no incluye lo que rendiría tu caja si no la usaras.</p>` : ""}
      ${c.warnings.length ? `<ul class="pre-avisos">${c.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>` : ""}
    </article>`;
}

// Deuda viva mes a mes de los cuatro caminos. Las etiquetas van en HTML (no dentro del SVG estirado) y el SVG lleva min-height: 0.
function prestamoChartHtml(result) {
  const series = [
    ["today", "Hoy", result.paths.today],
    ["loan", "Con préstamo", result.paths.withLoan],
    ["aggressive", "Plan agresivo", result.paths.aggressive],
    ["same", "Mismo esfuerzo sin préstamo", result.paths.sameEffort],
  ].filter(([, , path]) => path && Array.isArray(path.series) && path.series.length);
  if (!series.length) return "";
  const length = Math.max(...series.map(([, , path]) => path.series.length));
  const max = Math.max(1, ...series.map(([, , path]) => Math.max(...path.series.map((point) => point.balance))));
  const width = 600;
  const height = 200;
  const lines = series.map(([tone, , path]) => {
    const points = path.series.map((point, index) => `${((index / Math.max(1, length - 1)) * width).toFixed(1)},${(height - (point.balance / max) * height).toFixed(1)}`).join(" ");
    return `<polyline class="pre-linea-${tone}" points="${points}" fill="none" vector-effect="non-scaling-stroke" />`;
  }).join("");
  const startKey = result.startMonthKey;
  const endKey = globalThis.FinanceCanonicalDebtPayoffPath ? globalThis.FinanceCanonicalDebtPayoffPath.addMonths(startKey, length - 1) : "";
  const legend = series.map(([tone, label]) => `<li><span class="pre-punto pre-punto-${tone}" aria-hidden="true"></span>${escapeHtml(label)}</li>`).join("");
  return `<article class="e19-card pre-grafico" aria-labelledby="prestamoGraficoTitulo">
      <h3 class="escenario-motor-panel-title" id="prestamoGraficoTitulo">Deuda viva, mes a mes</h3>
      <div class="pre-grafico-marco">
        <span class="pre-grafico-max">${money(max, true)}</span>
        <svg class="pre-grafico-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Deuda viva de cada camino desde ${escapeHtml(prestamoMonthText(startKey))} hasta ${escapeHtml(prestamoMonthText(endKey))}">${lines}</svg>
        <span class="pre-grafico-eje"><span>${escapeHtml(prestamoMonthText(startKey))}</span><span>${escapeHtml(prestamoMonthText(endKey))}</span></span>
      </div>
      <ul class="pre-leyenda">${legend}</ul>
    </article>`;
}

function prestamoMilestonesHtml(result) {
  const path = result.paths.aggressive;
  if (!path || !path.milestones.length) return "";
  const items = path.milestones.map((row) => `<li><span>${escapeHtml(row.label)}</span><strong>${escapeHtml(prestamoMonthText(row.payoffMonthKey))}</strong></li>`).join("");
  return `<article class="e19-card pre-calendario" aria-labelledby="prestamoCalendarioTitulo">
      <h3 class="escenario-motor-panel-title" id="prestamoCalendarioTitulo">Calendario del plan agresivo</h3>
      <p class="e19-kpi-note">En orden de TAE: cada deuda que se acaba suma su cuota a la siguiente.</p>
      <ol class="pre-hitos">${items}</ol>
    </article>`;
}

function prestamoNotesHtml(result) {
  const warnings = result.warnings.map((text) => `<li>${escapeHtml(text.replace(/(\d+(?:\.\d+)?) €/g, (match, value) => money(Number(value), true)))}</li>`).join("");
  const early = result.earlyFee > 0 ? `<li>El plan agresivo amortiza ${money(result.earlyRepaid, true)} del préstamo antes de tiempo: con la comisión declarada, ${money(result.earlyFee, true)}, ya sumados.</li>` : "";
  return `<article class="e19-card pre-notas" aria-labelledby="prestamoNotasTitulo">
      <h3 class="escenario-motor-panel-title" id="prestamoNotasTitulo">Antes de pedirlo</h3>
      <ul class="pre-avisos">${warnings}${early}
        <li>Lo pide una sola persona, pero la cuota sale del dinero del hogar: queda en su CIRBE y cuenta en su capacidad de endeudamiento para lo que venga (coche, hipoteca).</li>
        <li>Compara siempre la TAE, no el TIN: la TAE incluye la comisión de apertura. Los seguros o vinculaciones que exija el banco no están aquí: si los hay, súmalos.</li>
        <li>Las deudas actuales se calculan con su capital, cuota y TAE declarados (el mismo cálculo que «Camino a deuda cero»); sin cambios de tipo en las variables.</li>
      </ul>
      <p class="e19-kpi-note">Es una simulación: no pide nada al banco ni cambia el plan. Para que la previsión lo cuente, regístralo como contrato en <a href="#deuda-contratos">Contratos</a> cuando esté firmado.</p>
    </article>`;
}

// ---- «Comparar con otra oferta» (26/11/2026) ----

function prestamoCompareEngine() {
  return globalThis.FinanceCanonicalLoanOffersCompare || null;
}

/** Las dos ofertas en la forma del comparador: la de arriba (A) y la del desplegable (B). */
function prestamoOffersForCompare() {
  const s = prestamoState;
  return [
    { label: s.label || "", capital: s.capital, months: s.months, tinPct: s.tinPct, openingFeePct: s.openingFeePct, earlyFeePct: s.earlyFeePct, insuranceMonthly: s.insuranceMonthly, datos: s.datos },
    { ...s.offerB },
  ];
}

function prestamoSignedEuros(value) {
  return money(Math.abs(round2(value)), true);
}

// Frente a no pedir nada: el signo en palabras (no solo en color), y lo que no se puede comparar, dicho.
function prestamoImpactoHtml(offer) {
  const lines = [];
  if (offer.impactCost === null) {
    lines.push({ tone: "neutro", text: "Alguna deuda no acaba dentro del horizonte: no se puede decir cuánto ahorra." });
  } else if (offer.impactCost > 1) {
    lines.push({ tone: "pos", text: `Os ahorra ${prestamoSignedEuros(offer.impactCost)} en intereses, comisiones y seguros hasta la deuda cero.` });
  } else if (offer.impactCost < -1) {
    lines.push({ tone: "neg", text: `Os cuesta ${prestamoSignedEuros(offer.impactCost)} más en intereses, comisiones y seguros hasta la deuda cero.` });
  } else {
    lines.push({ tone: "neutro", text: "Cuesta lo mismo que hoy en intereses, comisiones y seguros." });
  }
  const delta = offer.monthlyDeltaSteady;
  if (delta < -1) lines.push({ tone: "pos", text: `Pagáis ${prestamoSignedEuros(delta)} menos al mes en deudas (de ${money(offer.monthlyDebtToday, true)} a ${money(offer.monthlyDebtSteady, true)}).` });
  else if (delta > 1) lines.push({ tone: "neg", text: `Pagáis ${prestamoSignedEuros(delta)} más al mes en deudas (de ${money(offer.monthlyDebtToday, true)} a ${money(offer.monthlyDebtSteady, true)}).` });
  else lines.push({ tone: "neutro", text: `Pagáis lo mismo al mes en deudas (${money(offer.monthlyDebtSteady, true)}).` });
  if (offer.impactMonths !== null && offer.debtFreeWithLoan) {
    const when = prestamoMonthText(offer.debtFreeWithLoan);
    if (offer.impactMonths > 0) lines.push({ tone: "pos", text: `Deuda cero en ${when}, ${prestamoMonths(offer.impactMonths)} antes que hoy.` });
    else if (offer.impactMonths < 0) lines.push({ tone: "neg", text: `Deuda cero en ${when}, ${prestamoMonths(-offer.impactMonths)} después que hoy (pagando solo las cuotas).` });
    else lines.push({ tone: "neutro", text: `Deuda cero en ${when}, como hoy.` });
  }
  const signo = { pos: "Mejor", neg: "Peor", neutro: "Igual" };
  return `<section class="pre-impacto" aria-label="${escapeHtml(offer.label)} frente a no pedir nada">
      <h4 class="pre-impacto-titulo">${escapeHtml(offer.label)}</h4>
      <ul>${lines.map((line) => `<li class="pre-impacto-linea" data-signo="${line.tone}"><span class="pre-impacto-signo">${signo[line.tone]}</span> ${escapeHtml(line.text)}</li>`).join("")}</ul>
    </section>`;
}

function prestamoCompareValue(value, unit) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  if (unit === "%") return prestamoPct(value);
  if (unit === "meses") return prestamoSpan(Number(value));
  return money(Number(value), true);
}

function prestamoCompareHtml(comparison) {
  if (!comparison) return "";
  if (!comparison.ok) {
    return `<article class="e19-card pre-comparar" id="prestamoComparar" aria-labelledby="prestamoCompararTitulo"><h3 class="escenario-motor-panel-title" id="prestamoCompararTitulo">Comparar las dos ofertas</h3><p class="e19-kpi-note" role="alert">${escapeHtml(comparison.error)}</p></article>`;
  }
  const { a, b, criteria, verdict } = comparison;
  const mark = (who, side) => (who === side ? ' data-gana="1"' : "");
  const winnerText = (who) => (who === "a" ? a.label : who === "b" ? b.label : who === "empate" ? "Empate" : "—");
  const extraRows = [
    { title: "Cuota del préstamo (con seguros)", a: a.loanPayment, b: b.loanPayment, unit: "€" },
    { title: "TAE", a: a.terms.taePct, b: b.terms.taePct, unit: "%" },
    { title: "Deudas que cancela", a: a.cancelled, b: b.cancelled, unit: "€" },
    { title: "Cuota de deudas el primer mes (hoy " + money(a.monthlyDebtToday, true) + ")", a: a.monthlyDebtWithLoan, b: b.monthlyDebtWithLoan, unit: "€" },
  ];
  // En el móvil la cabecera de la tabla no se ve: cada cifra lleva el nombre de su oferta (oculto en el escritorio).
  // En el escritorio la etiqueta no se pinta (display: none) y el lector usa la cabecera; en el móvil, sin cabecera, la lee aquí.
  const cell = (label, text) => `<span class="pre-comparar-etq">${escapeHtml(label)}: </span>${escapeHtml(text)}`;
  const rows = [
    ...criteria.map((c) => `<tr><th scope="row">${escapeHtml(c.title)}</th><td${mark(c.winner, "a")}>${cell(a.label, prestamoCompareValue(c.a, c.unit))}</td><td${mark(c.winner, "b")}>${cell(b.label, prestamoCompareValue(c.b, c.unit))}</td><td class="pre-comparar-gana">${escapeHtml(winnerText(c.winner))}</td></tr>`),
    ...extraRows.map((r) => `<tr class="pre-comparar-info"><th scope="row">${escapeHtml(r.title)}</th><td>${cell(a.label, prestamoCompareValue(r.a, r.unit))}</td><td>${cell(b.label, prestamoCompareValue(r.b, r.unit))}</td><td class="pre-comparar-gana"></td></tr>`),
    `<tr class="pre-comparar-info"><th scope="row">Comprobaciones de vuestra política superadas</th><td>${cell(a.label, `${a.checksPassed} de ${a.checksTotal}`)}</td><td>${cell(b.label, `${b.checksPassed} de ${b.checksTotal}`)}</td><td class="pre-comparar-gana"></td></tr>`,
  ].join("");
  const [first, ...rest] = verdict.lines;
  const pick = verdict.recommended === "a" ? a.label : verdict.recommended === "b" ? b.label : "";
  const estado = comparison.estado;
  const eyebrow = !estado
    ? "Comparar las dos ofertas"
    : estado.firme
      ? "Comparar las dos ofertas · Veredicto firme"
      : `Comparar las dos ofertas · Provisional: ${estado.faltan === 1 ? "falta 1 dato" : `faltan ${estado.faltan} datos`}`;
  return `<article class="e19-card pre-comparar" id="prestamoComparar" aria-labelledby="prestamoCompararTitulo" data-tono="${escapeHtml(verdict.tone)}"${estado ? ` data-prestamo-estado="${estado.firme ? "firme" : "provisional"}"` : ""}>
      <p class="pre-veredicto-eyebrow" data-prestamo-faltan="${estado ? estado.faltan : ""}">${escapeHtml(eyebrow)}</p>
      <h3 class="pre-comparar-titulo" id="prestamoCompararTitulo">${pick ? `La más conveniente: ${escapeHtml(pick)}` : a.cancelled > 0 || b.cancelled > 0 ? "Sin una ganadora clara" : "Ninguna de las dos cancela deuda"}</h3>
      <p class="pre-comparar-frase">${escapeHtml(first || "")}</p>
      ${prestamoRamasHtml(comparison)}
      ${rest.length ? `<ul class="pre-comparar-lineas">${rest.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}
      <h4 class="pre-comparar-sub">Frente a no pedir nada</h4>
      <div class="pre-impactos">${prestamoImpactoHtml(a)}${prestamoImpactoHtml(b)}</div>
      <div class="pre-comparar-tabla-caja" tabindex="0" role="region" aria-label="Las dos ofertas, criterio a criterio">
        <table class="pre-comparar-tabla">
          <caption class="sr-only">Las dos ofertas, criterio a criterio; la mejor de cada fila va marcada</caption>
          <thead><tr><th scope="col">Criterio</th><th scope="col">${escapeHtml(a.label)}</th><th scope="col">${escapeHtml(b.label)}</th><th scope="col">Mejor</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${prestamoDatosHtml(comparison)}
      <p class="e19-kpi-note">Mismas deudas y mismos supuestos para las dos, con el mismo cálculo que el resto de esta pestaña. El detalle de abajo es el de ${escapeHtml(a.label)}. Es una simulación: no pide nada al banco ni cambia el plan.</p>
    </article>`;
}

// N10 (29/11/2026, D-N62) · «Lo que el banco os va a mirar»: el ratio de endeudamiento hoy y con cada oferta (cuota total de deudas entre
// ingresos netos), los ingresos que el banco puede comprobar (las nóminas) y la CIRBE, juntos y plegados (canonical-solvencia.js); con
// «Imprimir para el banco», una página limpia con esas cifras, sin cuentas ni conceptos.
let prestamoSolvenciaUltima = null;
let prestamoSolvenciaEngine = null;

function prestamoSolvenciaDatos(result, comparison) {
  const engine = prestamoSolvenciaEngine || globalThis.FinanceCanonicalSolvencia;
  if (!engine || !result?.ok) return null;
  let nominas = [];
  try { nominas = JSON.parse(storageGet(storageKey("payslips"), "{}"))?.entries || []; } catch { nominas = []; }
  let cirbe = null;
  try {
    const c = globalThis.FinanceCanonicalCirbe;
    const store = typeof cirbeLoad === "function" ? cirbeLoad() : null;
    const contracts = typeof canonicalDebtContractRows === "function" ? canonicalDebtContractRows() : typeof debtContractSourceRows === "function" ? debtContractSourceRows() : [];
    if (c && store) cirbe = c.reconcile({ store, contracts, guaranteeMonthly: typeof loanGuaranteeMonthly === "function" ? loanGuaranteeMonthly() : 0, today: isoLocalDate(new Date()) });
  } catch { cirbe = null; }
  const ofertas = comparison?.ok
    ? [{ label: comparison.a.label, cuota: comparison.a.monthlyDebtWithLoan }, { label: comparison.b.label, cuota: comparison.b.monthlyDebtWithLoan }]
    : [{ label: prestamoState.label || "el préstamo", cuota: round2(result.withLoanPayment + (Number(prestamoState.insuranceMonthly) || 0)) }];
  return engine.solvencia({ hoy: isoLocalDate(new Date()), nominas, ingresosManual: prestamoState.monthlyIncome, cuotaHoy: result.todayPayment, ofertas, cirbe });
}

function prestamoSolvenciaHtml(result, comparison) {
  const s = prestamoSolvenciaDatos(result, comparison);
  prestamoSolvenciaUltima = s;
  if (!s) return "";
  const ing = s.ingresos;
  const fuente = ing.fuente === "nominas"
    ? `${money(ing.importe, true)} al mes: la media de las nóminas de ${ing.meses.length} ${ing.meses.length === 1 ? "mes" : "meses"} (${ing.titulares} ${ing.titulares === 1 ? "titular" : "titulares"}), lo que el banco puede comprobar.`
    : ing.fuente === "manual"
      ? `${money(ing.importe, true)} al mes, los que habéis escrito arriba. Apuntad las nóminas en Fiscal › Nóminas: es lo que el banco pedirá.`
      : "Sin ingresos no hay ratio: escribidlos arriba o apuntad las nóminas en Fiscal › Nóminas.";
  const filas = s.filas.map((f) => `<li class="pre-impacto-linea" data-signo="${f.dentro === null ? "neutro" : f.dentro ? "pos" : "neg"}"><span class="pre-impacto-signo">${f.pct === null ? "—" : `${String(f.pct).replace(".", ",")} %`}</span> ${escapeHtml(f.label)}: ${money(f.cuota, true)} al mes en deudas${f.dentro === null ? "" : f.dentro ? `, por debajo del ${s.referencia} %` : `, por encima del ${s.referencia} %`}.</li>`).join("");
  return `<details class="e19-card pre-comparar" id="prestamoSolvencia" data-prestamo-solvencia>
      <summary class="pre-comparar-titulo">Lo que el banco os va a mirar</summary>
      <h4 class="pre-comparar-sub">Ratio de endeudamiento</h4>
      <ul>${filas}</ul>
      <p class="e19-kpi-note">El ${s.referencia} % es una referencia habitual, no una norma: cada banco tiene la suya. Cancelar deudas con el préstamo puede bajar el ratio aunque se pida más.</p>
      <h4 class="pre-comparar-sub">Ingresos que cuentan</h4>
      <p class="e19-kpi-note" data-prestamo-solvencia-ingresos>${escapeHtml(fuente)}</p>
      <h4 class="pre-comparar-sub">CIRBE</h4>
      <p class="e19-kpi-note" data-prestamo-solvencia-cirbe>${escapeHtml(s.cirbe.texto)}</p>
      <button type="button" class="e19-btn e19-btn-secondary" data-prestamo-imprimir>Imprimir para el banco</button>
    </details>`;
}

// Una página aparte, sin la app alrededor: solo las tres cifras. Sin nombres de cuentas ni conceptos de movimientos. Ocultar cifras no la
// afecta (se escribe de nuevo, con los importes de verdad, que es lo que el banco necesita ver).
function prestamoSolvenciaImprimibleHtml(s) {
  const fecha = isoLocalDate(new Date()).split("-").reverse().join("/");
  const e = (v) => escapeHtml(String(v ?? ""));
  const filas = s.filas.map((f) => `<tr><th scope="row">${e(f.label)}</th><td>${e(money(f.cuota, true))}</td><td>${f.pct === null ? "—" : `${e(String(f.pct).replace(".", ","))} %`}</td></tr>`).join("");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Solvencia del hogar · ${e(fecha)}</title>
    <style>body{font:14px/1.5 system-ui,sans-serif;color:#111;background:#fff;margin:32px;max-width:640px}h1{font-size:20px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ccc}td{text-align:right}p.nota{color:#444;font-size:12px}</style>
    </head><body><h1>Solvencia del hogar a ${e(fecha)}</h1>
    <h2>Ingresos netos al mes</h2><p>${s.ingresos.importe === null ? "Sin datos" : e(money(s.ingresos.importe, true))}${s.ingresos.fuente === "nominas" ? ` (media de las nóminas de ${s.ingresos.meses.length} ${s.ingresos.meses.length === 1 ? "mes" : "meses"})` : ""}</p>
    <h2>Cuotas de deuda al mes y ratio de endeudamiento</h2><table><thead><tr><th scope="col"></th><th scope="col">Cuotas</th><th scope="col">Ratio</th></tr></thead><tbody>${filas}</tbody></table>
    <h2>CIRBE</h2><p>${e(s.cirbe.texto)}</p>
    <p class="nota">Preparado con la app del hogar. Referencia orientativa: ${s.referencia} % de los ingresos netos.</p></body></html>`;
}

function prestamoImprimir() {
  const s = prestamoSolvenciaUltima;
  if (!s) return;
  const w = typeof window !== "undefined" ? window.open("", "_blank") : null;
  if (!w) { announceStatus("El navegador no ha dejado abrir la página para imprimir: permitid las ventanas de esta app y probad otra vez."); return; }
  w.document.open();
  w.document.write(prestamoSolvenciaImprimibleHtml(s));
  w.document.close();
  w.focus();
  w.print?.();
}

// N4 · Con el seguro pendiente, la comparación de arriba lo cuenta (lo prudente) y aquí se dice qué pasaría si fuera opcional: comparar
// sin tener que decidir todavía.
function prestamoRamasHtml(comparison) {
  const ramas = comparison.ramas || [];
  if (!ramas.length) return "";
  const actual = comparison.verdict.recommended ? comparison[comparison.verdict.recommended].label : "";
  const lineas = ramas.map((rama) => {
    const con = comparison[rama.oferta];
    const sinSeguro = `Si el seguro de ${rama.label} resulta opcional y no lo contratáis, el préstamo cuesta ${money(rama.loanCost, true)} en vez de ${money(con.loanCost, true)}`;
    if (rama.cambia && rama.recommendedLabel) return `${sinSeguro} y la más conveniente pasa a ser ${rama.recommendedLabel}${rama.diff > 0 ? ` (${money(rama.diff, true)} menos hasta la deuda cero)` : ""}. Si es obligatorio, sigue siendo ${actual || "lo de arriba"}.`;
    if (rama.recommendedLabel) return `${sinSeguro}, y la más conveniente sigue siendo ${rama.recommendedLabel}: el seguro no cambia la decisión.`;
    return `${sinSeguro}.`;
  });
  return `<ul class="pre-comparar-lineas" data-prestamo-ramas>${lineas.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`;
}

let prestamoPreguntasTexto = "";
const PRESTAMO_DATOS_PREGUNTAS = [
  { id: "seguro", titulo: "¿El seguro es opcional?", opciones: [["pendiente", "Pendiente"], ["opcional", "Opcional"], ["obligatorio", "Obligatorio"]], soloConSeguro: true },
  { id: "finalidad", titulo: "¿El TIN es el de vuestra finalidad?", opciones: [["pendiente", "Pendiente"], ["confirmado", "Confirmado por escrito"]] },
  { id: "cancelacion", titulo: "¿La comisión por cancelar antes?", opciones: [["pendiente", "Pendiente"], ["confirmado", "Confirmada por escrito"]] },
];

function prestamoDatosHtml(comparison) {
  if (!comparison.estado) return "";
  const ofertas = prestamoOffersForCompare();
  const bloque = (lado, i) => {
    const offer = ofertas[i];
    const datos = prestamoDatosDe(offer.datos);
    const label = comparison[lado].label;
    const grupos = PRESTAMO_DATOS_PREGUNTAS.filter((q) => !q.soloConSeguro || Number(offer.insuranceMonthly) > 0).map((q) => {
      const name = `prestamoDato-${lado}-${q.id}`;
      const radios = q.opciones.map(([valor, texto]) => `<label class="pre-casilla"><input type="radio" name="${name}" id="${name}-${valor}" value="${valor}" data-prestamo-dato="${lado}:${q.id}"${datos[q.id] === valor ? " checked" : ""} /><span>${escapeHtml(texto)}</span></label>`).join("");
      return `<fieldset><legend>${escapeHtml(q.titulo)}</legend>${radios}</fieldset>`;
    }).join("");
    return `<section aria-label="Datos de ${escapeHtml(label)}" data-prestamo-datos="${lado}"><h4 class="pre-impacto-titulo">${escapeHtml(label)}</h4>${grupos}</section>`;
  };
  const preguntas = [comparison.preguntas?.a, comparison.preguntas?.b].filter(Boolean).join("\n\n");
  prestamoPreguntasTexto = preguntas;
  const pedir = preguntas
    ? `<p class="e19-kpi-note">Lo que hay que pedir al banco, por escrito (es lo que mueve la decisión; no esperéis a la pantalla):</p>
      <p class="pre-ayuda" id="prestamoPreguntas" data-prestamo-preguntas>${preguntas.split("\n").map((linea) => escapeHtml(linea)).join("<br />")}</p>
      <button type="button" class="e19-btn e19-btn-secondary" data-prestamo-copiar>Copiar las preguntas</button>`
    : `<p class="e19-kpi-note">Con todo confirmado por escrito, el veredicto es firme.</p>`;
  return `<h4 class="pre-comparar-sub">Datos que mueven el veredicto</h4>
      <p class="e19-kpi-note">«Pendiente» mientras no lo tengáis por escrito. Un seguro pendiente se cuenta, que es lo prudente; «Opcional» lo quita de la comparación.</p>
      <div class="pre-impactos">${bloque("a", 0)}${bloque("b", 1)}</div>
      ${pedir}`;
}

function prestamoResultHtml(result) {
  if (!result.ok) return `<article class="e19-card"><p class="e19-kpi-note" role="alert">${escapeHtml(result.error)}</p></article>`;
  // Sin nada que cancelar, comparar caminos sería pedir dinero para dejarlo parado: solo la oferta, el porqué y la elección.
  if (!result.cancelled.length) {
    return `<div class="pre-columna-a">${prestamoOfferHtml(result)}${prestamoVerdictHtml(result)}</div><div class="pre-columna-b">${prestamoCancelHtml(result)}${prestamoCashHtml(result)}</div>`;
  }
  const caminos = `<article class="e19-card pre-caminos-card" aria-labelledby="prestamoCaminosTitulo">
      <h3 class="escenario-motor-panel-title" id="prestamoCaminosTitulo">Lo que cambia</h3>
      <div class="pre-caminos">
        ${prestamoPathCard("Hoy", result.paths.today, "Vuestras deudas como están, pagando sus cuotas.", "today")}
        ${prestamoPathCard("Con préstamo", result.paths.withLoan, "Tras cancelar, pagando solo las cuotas.", "loan")}
        ${prestamoPathCard("Plan agresivo", result.paths.aggressive, result.keepPaying ? "Tras cancelar, pagando lo mismo que hoy (más el extra): cada cuota liberada va a la siguiente deuda." : "Tras cancelar, con el extra: cada cuota liberada va a la siguiente deuda.", "aggressive")}
        ${prestamoPathCard("Mismo esfuerzo sin préstamo", result.paths.sameEffort, "Sin pedir nada, con el mismo dinero al mes que el plan agresivo.", "same")}
      </div>
    </article>`;
  return `<div class="pre-columna-a">${prestamoOfferHtml(result)}${prestamoVerdictHtml(result)}${prestamoChecksHtml(result)}</div>
    <div class="pre-columna-b">${prestamoCancelHtml(result)}${caminos}${prestamoCashHtml(result)}${prestamoChartHtml(result)}${prestamoMilestonesHtml(result)}${prestamoNotesHtml(result)}</div>`;
}

function prestamoSyncControls() {
  const s = prestamoState;
  Object.entries(PRESTAMO_FIELDS).forEach(([key, field]) => {
    const input = qs(field.id);
    const value = s[key];
    if (input && document.activeElement !== input) input.value = value === null || value === undefined ? "" : String(value);
    if (field.range) {
      const range = qs(field.range);
      if (range && document.activeElement !== range && Number.isFinite(Number(value))) range.value = String(Math.min(Math.max(Number(value), Number(range.min)), Number(range.max)));
    }
  });
  const holder = qs("prestamoTitular");
  if (holder && document.activeElement !== holder) holder.value = s.holder || "";
  const nombre = qs("prestamoNombre");
  if (nombre && document.activeElement !== nombre) nombre.value = s.label || "";
  const seguro = qs("prestamoSeguro");
  if (seguro && document.activeElement !== seguro) seguro.value = Number(s.insuranceMonthly) > 0 ? String(s.insuranceMonthly) : "";
  const b = s.offerB || prestamoOfferBEmpty();
  const bNombre = qs("prestamoBNombre");
  if (bNombre && document.activeElement !== bNombre) bNombre.value = b.label || "";
  Object.entries(PRESTAMO_B_FIELDS).forEach(([key, field]) => {
    const input = qs(field.id);
    if (!input || document.activeElement === input) return;
    const value = b[key];
    const vacio = value === null || value === undefined || ((key === "openingFeePct" || key === "earlyFeePct" || key === "insuranceMonthly") && !(Number(value) > 0));
    input.value = vacio ? "" : String(value);
  });
  const desplegable = qs("prestamoOfertaB");
  if (desplegable && prestamoOfferBReady(b) && !desplegable.dataset.abiertoUnaVez) {
    desplegable.open = true;
    desplegable.dataset.abiertoUnaVez = "1";
  }
  const cajaDetalle = qs("prestamoCajaDetalle");
  if (cajaDetalle && Number(s.cashAmount) > 0 && !cajaDetalle.dataset.abiertoUnaVez) {
    cajaDetalle.open = true;
    cajaDetalle.dataset.abiertoUnaVez = "1";
  }
  const keep = qs("prestamoSeguir");
  if (keep) keep.checked = s.keepPaying;
  const mortgage = qs("prestamoHipoteca");
  if (mortgage) mortgage.checked = s.includeMortgage;
}

// Pinta el resultado (nunca los controles). Si el foco estaba en una casilla del resultado, vuelve a ella tras repintar.
// 15/11/2026 (riesgo del traspaso del 15/11): mientras sigan en Contratos los contratos de ejemplo sin tocar, los caminos de
// esta pestaña los cuentan como deudas del hogar. Se dice aquí, donde se decide, y no solo en Contratos.
function prestamoEjemplosAviso() {
  const ejemplos = typeof deudaContratosEjemplosVisibles === "function" ? deudaContratosEjemplosVisibles() : [];
  if (!ejemplos.length) return "";
  const cuantos = ejemplos.length === 1 ? "un contrato de ejemplo" : `${ejemplos.length} contratos de ejemplo`;
  return `<p class="e19-kpi-note is-warn" id="prestamoEjemplosAviso" role="status"><strong>Estas cifras no son todavía las vuestras.</strong> Los caminos de abajo cuentan ${cuantos} (${ejemplos.map((row) => escapeHtml(row.entity)).join(", ")}) como si ${ejemplos.length === 1 ? "fuera una deuda vuestra" : "fueran deudas vuestras"}. Quitadlos y dad de alta las de verdad en <a href="#deuda-contratos">Contratos</a> antes de decidir nada con esta pestaña.</p>`;
}

function renderPrestamoDeuda(engine, contracts, compareEngineArg, solvenciaEngineArg) {
  if (solvenciaEngineArg) prestamoSolvenciaEngine = solvenciaEngineArg; // N10: lo pasa views/deuda.js, como el comparador
  const box = qs("prestamoResultado");
  if (!box) return;
  attachPrestamoDeuda(document);
  if (!prestamoState) prestamoState = prestamoLoad();
  const loanEngine = engine || prestamoEngine();
  if (!loanEngine) {
    box.innerHTML = '<p class="e19-kpi-note">No se ha podido cargar el cálculo del préstamo.</p>';
    return;
  }
  prestamoSyncControls();
  try {
    const list = Array.isArray(contracts) ? contracts : typeof escenarioMotorDebtOptions === "function" ? escenarioMotorDebtOptions() : [];
    const todayKey = isoLocalDate(new Date()).slice(0, 7);
    const result = loanEngine.plan(list, prestamoOptions(todayKey));
    const focusedId = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : "";
    let comparison = null;
    // El comparador lo pasa views/deuda.js (como el motor del préstamo); al repintar desde los controles, se toma del global.
    const compareEngine = compareEngineArg || prestamoCompareEngine();
    if (compareEngine && prestamoOfferBReady(prestamoState.offerB)) {
      const { loan, earlyFeePct, ...baseOptions } = prestamoOptions(todayKey);
      const comparar = compareEngine.compareConDatos || compareEngine.compare;
      comparison = comparar(list, baseOptions, prestamoOffersForCompare(), { engine: loanEngine });
    }
    const html = `${prestamoEjemplosAviso()}${prestamoProbarHtml(result, comparison)}${prestamoCompareHtml(comparison)}${prestamoSolvenciaHtml(result, comparison)}${prestamoResultHtml(result)}`;
    if (box.__prestamoHtml !== html) {
      box.innerHTML = html;
      box.__prestamoHtml = html;
      if (focusedId) qs(focusedId)?.focus();
    }
    const error = qs("prestamoError");
    if (error) {
      error.hidden = !prestamoLastError;
      error.textContent = prestamoLastError;
    }
  } catch (error) {
    console.error(`renderPrestamoDeuda: ${error.message}`);
  }
}

// 28/11/2026, petición del hogar: «ver cómo afecta a todo el hecho de usar ese capital para saldar ciertas deudas». Esta pestaña
// comparaba solo deudas. «Probar en toda la app» guarda la oferta como escenario de reunificación (el motor de Escenarios de siempre:
// cierra las deudas que cancela entera y abre el préstamo con su cuota, seguros incluidos) y lleva a Plan › Previsión con él en
// «Comparar con»: la caja mes a mes, la deuda y el patrimonio a 24 meses. Desde Escenarios › Guardados se ve junto a los demás y,
// si se decide, «Aplicar» lo hace real en el plan (con su motivo y retirable), que es lo que mueve Hoy, Plan, Deuda y los objetivos.
// Guardar no aplica nada (A11-4). Una deuda que el préstamo solo cancela en parte no entra: cerrarla entera sería mentir; se dice.
// N4: con sus datos resueltos. Un seguro «opcional» no se contrata; «obligatorio» o «pendiente» se cuenta (lo prudente), y se dice.
function prestamoOfertaDe(cual) {
  const s = prestamoState;
  const b = s.offerB || {};
  const cruda = cual === "b"
    ? { label: b.label || "Otra oferta", capital: b.capital, months: b.months, tinPct: b.tinPct, openingFeePct: b.openingFeePct || 0, earlyFeePct: b.earlyFeePct || 0, insuranceMonthly: Number(b.insuranceMonthly) || 0, datos: prestamoDatosDe(b.datos) }
    : { label: s.label || "Oferta", capital: s.capital, months: s.months, tinPct: s.tinPct, openingFeePct: s.openingFeePct, earlyFeePct: s.earlyFeePct, insuranceMonthly: Number(s.insuranceMonthly) || 0, datos: prestamoDatosDe(s.datos) };
  const seguroPendiente = cruda.insuranceMonthly > 0 && cruda.datos.seguro === "pendiente";
  return { ...cruda, insuranceMonthly: cruda.datos.seguro === "opcional" ? 0 : cruda.insuranceMonthly, seguroPendiente };
}

function prestamoProbarHtml(result, comparison) {
  if (!result?.ok || !result.cancelled?.length || typeof saveEscenarioMotorSavedList !== "function") return "";
  const botones = [`<button type="button" class="e19-btn e19-btn-secondary" data-prestamo-probar="a">Probar «${escapeHtml(prestamoOfertaDe("a").label)}» en toda la app</button>`];
  if (comparison?.ok) botones.push(`<button type="button" class="e19-btn e19-btn-secondary" data-prestamo-probar="b">Probar «${escapeHtml(prestamoOfertaDe("b").label)}» en toda la app</button>`);
  return `<article class="e19-card pre-probar-card" aria-labelledby="prestamoProbarTitulo">
      <h3 class="escenario-motor-panel-title" id="prestamoProbarTitulo">¿Y en el resto de la app?</h3>
      <p class="e19-kpi-note">Qué ocurrirá: la oferta se guarda como escenario (cancela las deudas de «Qué cancela» y abre el préstamo con su cuota) y se abre Plan › Previsión comparándola con hoy: la caja mes a mes, la deuda y el patrimonio. No se aplica nada: el plan, Hoy y Deuda siguen como están hasta que la apliquéis en Escenarios.</p>
      <div class="pre-probar-botones">${botones.join("")}</div>
    </article>`;
}

function prestamoProbar(cual) {
  const engine = prestamoEngine();
  if (!engine || typeof saveEscenarioMotorSavedList !== "function" || typeof loadEscenarioMotorSaved !== "function") return;
  if (loadEscenarioMotorSaved().filter((entry) => !entry.archived).length >= 10) {
    qs("escenarioMotorLimitDialog")?.showModal?.();
    announceStatus("No se ha guardado: ya hay 10 escenarios en Escenarios › Guardados. Archiva uno para hacer sitio.");
    return;
  }
  const oferta = prestamoOfertaDe(cual);
  const todayKey = isoLocalDate(new Date()).slice(0, 7);
  const list = typeof escenarioMotorDebtOptions === "function" ? escenarioMotorDebtOptions() : [];
  const result = engine.plan(list, { ...prestamoOptions(todayKey), loan: { capital: oferta.capital, months: oferta.months, tinPct: oferta.tinPct, openingFeePct: oferta.openingFeePct }, earlyFeePct: oferta.earlyFeePct });
  if (!result.ok) return announceStatus(`No se ha podido probar «${oferta.label}»: ${result.error}`);
  const enteras = result.cancelled.filter((row) => row.full);
  const aMedias = result.cancelled.filter((row) => !row.full);
  if (!enteras.length) return announceStatus(`«${oferta.label}» no cancela entera ninguna deuda: no hay nada que probar en el resto de la app.`);
  const cuota = round2(result.terms.payment + oferta.insuranceMonthly);
  escenarioMotorSavedSeq += 1;
  const id = `escenario-guardado-${Date.now()}-${escenarioMotorSavedSeq}`;
  const nota = aMedias.length ? ` ${aMedias.map((row) => `«${row.label}»`).join(", ")} solo se cancela en parte y sigue como está en el escenario.` : "";
  const antes = loadEscenarioMotorSaved();
  saveEscenarioMotorSavedList([{
    id,
    nombre: `Préstamo · ${oferta.label}`,
    motivo: `Guardado desde Deuda › Préstamo, sin aplicar. ${money(oferta.capital, true)} a ${oferta.months} meses al ${prestamoPct(oferta.tinPct)} TIN; cuota ${money(cuota, true)}${oferta.insuranceMonthly > 0 ? (oferta.seguroPendiente ? " con seguros (pendiente de saber si son opcionales: se cuentan)" : " con seguros") : ""}; cancela ${enteras.map((row) => row.label).join(", ")}.${nota}`,
    estado: "guardado",
    fecha: new Date().toISOString(),
    origen: "prestamo",
    decisiones: [{
      id: `prestamo-${cual}-${Date.now()}`,
      tipo: "reunificacion",
      activa: true,
      orden: 0,
      planificacion: { modo: "manual", mesManual: todayKey },
      params: { deudaIds: enteras.map((row) => row.id), nuevoPrincipal: round2(Number(oferta.capital)), nuevoTIN: round2(Number(oferta.tinPct) * 100) / 10000, nuevaCuota: cuota, nuevoPlazo: Number(oferta.months) },
    }],
    guardrailValue: typeof escenarioMotorGuardrailValue === "undefined" ? null : escenarioMotorGuardrailValue,
  }, ...antes]);
  const texto = `«${oferta.label}» guardada como escenario y abierta en Plan › Previsión, comparada con hoy.${nota}`;
  if (typeof previsionV2Escenario !== "undefined") previsionV2Escenario = `guardado:${id}`;
  history.pushState(null, "", "#plan");
  if (typeof setActiveView === "function") setActiveView("plan");
  if (typeof setPlanTab === "function") setPlanTab("prevision");
  announceStatus(texto);
  if (typeof showUndoToast === "function") showUndoToast(texto, () => {
    saveEscenarioMotorSavedList(loadEscenarioMotorSaved().filter((entry) => entry.id !== id));
    if (typeof previsionV2Escenario !== "undefined" && previsionV2Escenario === `guardado:${id}`) previsionV2Escenario = "";
    globalThis.previsionV2Render?.();
    announceStatus("Escenario quitado.");
  });
}

function prestamoRerender() {
  prestamoSave();
  renderPrestamoDeuda(prestamoEngine(), null);
}

function prestamoParse(raw) {
  const text = String(raw ?? "").trim().replace(/\./g, (match, offset, all) => (/,/.test(all) ? "" : match)).replace(",", ".");
  if (text === "") return { empty: true };
  const value = Number(text);
  return Number.isFinite(value) ? { value } : { invalid: true };
}

function prestamoOnInput(event) {
  const target = event.target;
  if (!target || !target.id || !target.closest?.("#deuda-prestamo")) return;
  if (!prestamoState) prestamoState = prestamoLoad(); // lo escrito antes del primer pintado no se pierde (como DUO-D3)
  if (target.id === "prestamoNombre" || target.id === "prestamoBNombre") {
    const texto = String(target.value || "").slice(0, 40);
    if (target.id === "prestamoNombre") prestamoState.label = texto;
    else prestamoState.offerB = { ...(prestamoState.offerB || prestamoOfferBEmpty()), label: texto };
    prestamoRerender();
    return;
  }
  if (target.id === "prestamoSeguro") {
    const parsed = prestamoParse(target.value);
    if (parsed.invalid || (!parsed.empty && (parsed.value < 0 || parsed.value > 1000))) {
      target.setAttribute("aria-invalid", "true");
      prestamoLastError = "Los seguros o vinculaciones, un importe al mes entre 0 y 1.000 €.";
      renderPrestamoDeuda(prestamoEngine(), null);
      return;
    }
    target.removeAttribute("aria-invalid");
    prestamoLastError = "";
    prestamoState.insuranceMonthly = parsed.empty ? 0 : parsed.value;
    prestamoRerender();
    return;
  }
  const entryB = Object.entries(PRESTAMO_B_FIELDS).find(([, field]) => field.id === target.id);
  if (entryB) {
    const [key, field] = entryB;
    const parsed = prestamoParse(target.value);
    if (parsed.invalid) {
      target.setAttribute("aria-invalid", "true");
      prestamoLastError = "Escribe un número, por ejemplo 16500 o 8,5.";
      renderPrestamoDeuda(prestamoEngine(), null);
      return;
    }
    target.removeAttribute("aria-invalid");
    prestamoLastError = "";
    const optional = key === "openingFeePct" || key === "earlyFeePct" || key === "insuranceMonthly";
    const value = parsed.empty ? (optional ? 0 : null) : field.integer ? Math.round(parsed.value) : parsed.value;
    prestamoState.offerB = { ...(prestamoState.offerB || prestamoOfferBEmpty()), [key]: value };
    prestamoRerender();
    return;
  }
  if (target.id === "prestamoTitular") {
    prestamoState.holder = String(target.value || "").slice(0, 40);
    prestamoRerender();
    return;
  }
  const entry = Object.entries(PRESTAMO_FIELDS).find(([, field]) => field.id === target.id || field.range === target.id);
  if (!entry) return;
  const [key, field] = entry;
  const parsed = prestamoParse(target.value);
  if (parsed.invalid) {
    target.setAttribute("aria-invalid", "true");
    prestamoLastError = "Escribe un número, por ejemplo 16500 o 8,5.";
    renderPrestamoDeuda(prestamoEngine(), null);
    return;
  }
  target.removeAttribute("aria-invalid");
  prestamoLastError = "";
  if (parsed.empty) {
    if (key === "monthlyIncome" || key === "cashToday" || key === "floor") prestamoState[key] = null;
    else if (key === "extraMonthly" || key === "openingFeePct" || key === "earlyFeePct" || key === "cashAmount" || key === "cashFeePct") prestamoState[key] = 0;
    else return;
  } else {
    prestamoState[key] = field.integer ? Math.round(parsed.value) : parsed.value;
  }
  if (field.range && target.id === field.range) {
    const number = qs(field.id);
    if (number) number.value = String(prestamoState[key]);
  }
  prestamoRerender();
}

function prestamoOnChange(event) {
  const target = event.target;
  if (!target || !target.closest?.("#deuda-prestamo")) return;
  if (!prestamoState) prestamoState = prestamoLoad();
  if (target.id === "prestamoSeguir") {
    prestamoState.keepPaying = target.checked;
    prestamoRerender();
    return;
  }
  if (target.id === "prestamoHipoteca") {
    prestamoState.includeMortgage = target.checked;
    prestamoState.selection = "auto";
    prestamoRerender();
    return;
  }
  const dato = target.getAttribute("data-prestamo-dato");
  if (dato && target.checked) {
    const [lado, campo] = dato.split(":");
    if (lado === "b") prestamoState.offerB = { ...(prestamoState.offerB || prestamoOfferBEmpty()), datos: { ...prestamoDatosDe(prestamoState.offerB?.datos), [campo]: target.value } };
    else prestamoState.datos = { ...prestamoDatosDe(prestamoState.datos), [campo]: target.value };
    prestamoRerender();
    return;
  }
  const selId = target.getAttribute("data-prestamo-sel");
  if (selId !== null) {
    // Pasar a mano parte de lo que se ve marcado ahora, y cambia solo la casilla tocada.
    const current = Array.isArray(prestamoState.selection)
      ? prestamoState.selection.slice()
      : [...document.querySelectorAll("#prestamoResultado [data-prestamo-sel]")].filter((input) => input !== target ? input.checked : !target.checked).map((input) => input.getAttribute("data-prestamo-sel"));
    const next = target.checked ? [...new Set([...current, selId])] : current.filter((id) => id !== selId);
    prestamoState.selection = next;
    prestamoRerender();
  }
}

function prestamoOnClick(event) {
  const target = event.target;
  if (!target || !target.closest?.("#deuda-prestamo")) return;
  if (!prestamoState) prestamoState = prestamoLoad();
  if (target.closest("[data-prestamo-imprimir]")) { prestamoImprimir(); return; }
  if (target.closest("[data-prestamo-copiar]")) {
    const texto = prestamoPreguntasTexto;
    const hecho = () => typeof announceStatus === "function" && announceStatus("Preguntas copiadas: pegadlas en el correo al banco.");
    const fallo = () => typeof announceStatus === "function" && announceStatus("No se han podido copiar: seleccionad el texto y copiadlo a mano.");
    if (texto && navigator.clipboard?.writeText) navigator.clipboard.writeText(texto).then(hecho, fallo);
    else fallo();
    return;
  }
  const probar = target.closest("[data-prestamo-probar]");
  if (probar) return prestamoProbar(probar.getAttribute("data-prestamo-probar"));
  if (target.id === "prestamoBQuitar") {
    const anterior = prestamoState.offerB;
    prestamoState.offerB = prestamoOfferBEmpty();
    prestamoRerender();
    if (typeof showUndoToast === "function") {
      showUndoToast("Otra oferta quitada.", () => { prestamoState.offerB = anterior; prestamoRerender(); });
    } else if (typeof announceStatus === "function") announceStatus("Otra oferta quitada.");
    qs("prestamoBCapital")?.focus();
    return;
  }
  const fix = target.closest("[data-prestamo-fix-months]");
  if (fix) {
    prestamoState.months = Number(fix.getAttribute("data-prestamo-fix-months"));
    prestamoRerender();
    qs("prestamoPlazo")?.focus();
    if (typeof announceStatus === "function") announceStatus(`Plazo cambiado a ${prestamoState.months} meses.`);
    return;
  }
  if (target.closest("[data-prestamo-auto]")) {
    prestamoState.selection = "auto";
    prestamoRerender();
    qs("prestamoResultado")?.querySelector("[data-prestamo-sel]")?.focus();
    return;
  }
  if (target.id === "prestamoReset") {
    const keepIncome = prestamoState.monthlyIncome;
    const keepHolder = prestamoState.holder;
    const keepB = prestamoState.offerB;
    const keepLabel = prestamoState.label;
    const keepDatos = prestamoState.datos;
    prestamoState = { ...prestamoDefaults(), monthlyIncome: keepIncome, holder: keepHolder, offerB: keepB, label: keepLabel, datos: keepDatos };
    prestamoLastError = "";
    prestamoRerender();
    if (typeof announceStatus === "function") announceStatus("Condiciones devueltas a la oferta de partida.");
  }
}

// Una sola vez, por delegación.
function attachPrestamoDeuda(doc) {
  if (!doc || doc.__prestamoAttached) return false;
  doc.__prestamoAttached = true;
  doc.addEventListener("input", prestamoOnInput);
  doc.addEventListener("change", prestamoOnChange);
  doc.addEventListener("click", prestamoOnClick);
  doc.addEventListener("submit", (event) => {
    if (event.target && event.target.id === "prestamoForm") event.preventDefault();
  });
  return true;
}

// Los oyentes, desde la carga (no desde el primer pintado): lo que se escribe al entrar en la pestaña, antes de que termine de pintarse
// en un teléfono lento, no se pierde. Es el patrón del fallo de DUO-D3 en Safari (26/11/2026). Los manejadores cargan el estado si
// aún no lo hay.
if (typeof document !== "undefined" && typeof document.addEventListener === "function") attachPrestamoDeuda(document);
