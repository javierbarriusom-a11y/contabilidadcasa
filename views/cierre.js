// PERF-1 (FASE 6, escala #3): código exclusivo de las vistas "cierre" y "conciliar", extraído de
// app.js. Se carga bajo demanda (ver loadViewChunk() en app.js) la primera vez que se visita
// cualquiera de las dos — comparten helpers de sobres/cuadre/versiones, así que es un solo
// fragmento para las dos, no dos. <script> clásico, no módulo ES: sus declaraciones de nivel
// superior aterrizan en el mismo scope global de siempre. Lo que Registrar/Plan (guardar el cierre
// de un mes), Escenarios (borrar un guardado aplicado) y Análisis necesitan
// (cierreAccountReconciliation, cierreSobresResolved, sobresSettlementsForSign,
// retractDebtLiquidationsFromEscenario, retractProjectsFromEscenario,
// retractPlanningRowsFromEscenario, cierreVersionRows, cierreMonthsCurrentlyReopened,
// loadCierreAprendizajeHistory, saveCierreAprendizajeHistory, recordCierreAprendizaje) se quedó en
// app.js.

function conciliarMonthHistory(monthRows) {
  return monthRows.map((row) => {
    const latest = window.FinanceCanonicalE5?.latestMonthOperation({ monthClosures }, row.monthKey);
    const reopenCount = monthClosures.filter((op) => op.monthKey === row.monthKey && op.operation === "month-reopen").length;
    return { monthKey: row.monthKey, closed: latest?.status === "closed", reopenCount };
  });
}

// =================================================================================================
// Fase 5 · Cierre — pantalla 08 (Cierre.pdf, auditado el 16 de agosto): ritual secuencial de tres
// pasos reales (Conciliar cuentas → Resolver diferencias → Firmar y archivar). El mockup describe
// cuatro pasos con «Liquidar sobres» como el tercero, pero Sobres (P-14/P-15/P-16, Fase 4) no existe
// todavía — el propio mockup contempla este caso explícitamente: «con la fase 6 apagada el cierre
// tiene tres pasos y lo dice» (nota bajo el inventario de Cierre.pdf). No se inventa un paso a medias.
//
// Reutiliza toda la infraestructura ya construida para #conciliar/#reconciliation en vez de
// duplicarla: `FinanceCanonicalLedger` para las entradas del extracto, `E11bInbox.reconciliationTasks`
// para las tareas por causa, `closeCurrentMonthTransaction()`/`reopenLatestMonthTransaction()` para
// firmar y reabrir (misma puerta de escritura transaccional que ya usa #reconciliation, con Supabase
// y `FinanceCanonicalMonthClose`/E5 detrás), `accountBalancesFromState()` para el saldo declarado.
// Ningún cálculo financiero nuevo se fabrica aquí.
// =================================================================================================

let cierreActiveStep = 1;
let cierreEvidenceContext = null;

const CIERRE_TASK_CAUSE_LABELS = {
  unclassified: "Clasificación",
  "bank-actual-difference": "Diferencias banco/real",
  "balance-gap": "Continuidad de saldo",
  "debt-capital-mismatch": "Capital de deuda",
};


function cierreAccountsSettled(rows) {
  return rows.every((row) => row.status !== "descuadra");
}

// C-1: pasos secuenciales — cada uno permanece bloqueado hasta que el anterior está completo. Un
// paso ya completado se puede volver a abrir para consultarlo; nunca se puede saltar hacia delante
// uno todavía pendiente.
// C-1 (Cierre.pdf): «El paso de Sobres se salta solo si la fase 6 está apagada, y el cierre lo
// dice.» Con Sobres apagado, la secuencia base tiene tres pasos; con Sobres activo, «Liquidar
// sobres» se inserta entre Resolver y Firmar.
// E-11b: «Revisar plan propuesto» se inserta igual, justo antes de Firmar, solo mientras exista al
// menos un plan propuesto sin confirmar ni descartar — nunca se marca "done" con datos por sí solo
// (a diferencia de los demás pasos): hace falta la acción explícita de Cierre, y en cuanto se
// resuelve el paso deja de insertarse.
function cierreStepsStatus(accountRows, tasks, sobresRows = [], propuestoPending = false) {
  const step1Done = cierreAccountsSettled(accountRows);
  const step2Done = step1Done && tasks.length === 0;
  const steps = [
    { step: 1, label: "Conciliar cuentas", sublabel: "Declarado frente a calculado", unlocked: true, done: step1Done },
    { step: 2, label: "Resolver diferencias", sublabel: "Tareas agrupadas por causa", unlocked: step1Done, done: step2Done },
  ];
  let previousDone = step2Done;
  if (sobresEnabled()) {
    const sobresDone = previousDone && cierreSobresAllResolved(sobresRows);
    steps.push({ step: steps.length + 1, label: "Liquidar sobres", sublabel: "Origen y destino de cada sobre", unlocked: previousDone, done: sobresDone });
    previousDone = sobresDone;
  }
  if (propuestoPending) {
    steps.push({ step: steps.length + 1, label: "Revisar plan propuesto", sublabel: "Confirmar o descartar", unlocked: previousDone, done: false });
    previousDone = false;
  }
  steps.push({ step: steps.length + 1, label: "Firmar y archivar", sublabel: "Comprobaciones antes de firmar", unlocked: previousDone, done: false });
  return steps;
}

function cierreStepsHtml(steps, activeStep) {
  return steps
    .map((item) => {
      const classes = ["cierre-step"];
      if (item.step === activeStep) classes.push("is-active");
      if (item.done) classes.push("is-done");
      if (!item.unlocked) classes.push("is-locked");
      const sublabel = item.unlocked ? item.sublabel : "Se abre al completar el paso anterior";
      return `<li class="${classes.join(" ")}" data-cierre-step="${item.step}">
        <span class="cierre-step-index">${item.done ? "✓" : item.step}</span>
        <div><strong>${escapeHtml(item.label)}</strong><small>${escapeHtml(sublabel)}</small></div>
      </li>`;
    })
    .join("");
}

// GOB6 (Oleada 3, Bloque 3): checklist de cierre con verificación cruzada. VER-1 (Bloque 1) ya
// confirmó que recomputeModelIfNeeded() repropaga por firma a metas (E15) y riesgo (E16) en cada
// render() global — colchón y apalancamiento leen del mismo canonicalScenarioResults, así que
// heredan la misma garantía. PVC1 solo lo hizo visible como indicador aparte en esas dos pantallas;
// esto lo hace visible donde más importa: el propio checklist de cierre, antes de firmar. Sin
// motor nuevo — misma marca de PVC1 (FinanceP2Bridge.lastModelRecomputeAt), expuesta aquí como una
// comprobación más.
function cierreRecalcCheck() {
  const iso = window.FinanceP2Bridge?.lastModelRecomputeAt?.();
  if (!iso) {
    return { id: "recalculo", label: "Colchón, deuda, metas y apalancamiento recalculados (todavía sin recalcular)", met: false };
  }
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  const ago = minutes < 1 ? "hace un momento"
    : minutes < 60 ? `hace ${minutes} ${minutes === 1 ? "minuto" : "minutos"}`
    : minutes < 1440 ? `hace ${Math.floor(minutes / 60)} ${Math.floor(minutes / 60) === 1 ? "hora" : "horas"}`
    : `hace ${Math.floor(minutes / 1440)} ${Math.floor(minutes / 1440) === 1 ? "día" : "días"}`;
  return { id: "recalculo", label: `Colchón, deuda, metas y apalancamiento recalculados (${ago})`, met: true };
}

// C-5: cuatro comprobaciones del mockup. «Ningún sobre sin destino» solo se muestra con Sobres
// activo — con la bandera apagada se documenta como paso inexistente en vez de fingir un estado que
// cumple (regla transversal 04), igual que antes de que Sobres existiera.
function cierreFirmChecks(accountRows, tasks, monthMovementCount, sobresRows = []) {
  // «Sin conciliar» (no hay extracto con que comparar) no descuadra, pero tampoco cuadra: decir «las cuentas cuadran» con una cuenta sin
  // comparar es dar un dato desconocido por cumplido. No bloquea (como antes), pero lo dice.
  const sinConciliar = accountRows.filter((row) => row.status === "sin-conciliar").length;
  const checks = [
    { id: "cuentas", label: sinConciliar ? `Ninguna cuenta descuadra · ${sinConciliar} sin conciliar` : "Las cuentas cuadran", met: cierreAccountsSettled(accountRows) },
    { id: "diferencias", label: "Ninguna diferencia abierta", met: tasks.length === 0 },
  ];
  if (sobresEnabled()) checks.push({ id: "sobres", label: "Ningún sobre sin destino", met: cierreSobresAllResolved(sobresRows) });
  checks.push({ id: "extracto", label: `Extracto incorporado · ${monthMovementCount} ${monthMovementCount === 1 ? "movimiento" : "movimientos"}`, met: monthMovementCount > 0 });
  checks.push(cierreRecalcCheck());
  return checks;
}

function cierreFirmChecksHtml(checks) {
  // tabindex -1: «Firmar» lleva el foco a la primera que falta (4/11/2026).
  return checks.map((check) => `<li class="deuda-ruta-check${check.met ? " is-ok" : " is-danger"}"${check.met ? "" : ' tabindex="-1"'}>${escapeHtml(check.label)}</li>`).join("");
}

// GOB13 (Oleada 4, Bloque 7): ritual anual de revisión guiada. Complementa, no repite, GOB6 (arriba
// — checklist MENSUAL de cierre): fuerza revisar en un solo sitio, UNA VEZ AL AÑO, tres cosas que
// hoy viven aisladas cada una en su propia pantalla — supuestos caducados (PVC15,
// assumptionExpiryAlerts), ofertas de deuda sin comparar (DEB14, deb14MarketCheckFreshness) y
// desviación de cartera (INV17, rebalanceCalendarReviewStatus) — reutilizadas tal cual, sin motor
// propio. El propio ritual anual usa la MISMA función genérica de INV17
// (rebalanceCalendarReviewStatus, sin nada específico de cartera dentro) para su propio "cuánto
// hace que se hizo por última vez", en vez de escribir un cuarto ayudante de diferencia de meses.
function gob13AssumptionExpiryCheck() {
  const engine = window.FinanceCanonicalForecast;
  if (!engine?.buildAssumptionRegistry || !engine?.assumptionExpiryAlerts) {
    return { id: "supuestos", label: "Supuestos fiscales al día", met: null };
  }
  const registry = engine.buildAssumptionRegistry(assumptionRegistryInput(), scenarioSettings.assumptionRegistry || {}, { source: "Ajustes" });
  const expiredCount = engine.assumptionExpiryAlerts(registry).expired.length;
  return {
    id: "supuestos",
    label: expiredCount
      ? `${expiredCount} ${expiredCount === 1 ? "supuesto fiscal caducado" : "supuestos fiscales caducados"} sin confirmar`
      : "Supuestos fiscales al día",
    met: expiredCount === 0,
  };
}

function gob13DebtOfferCheck() {
  const result = deb14MarketCheckFreshness();
  if (!result.calculable) return { id: "ofertas", label: "Comparación de mercado de tu hipoteca (sin umbral declarado)", met: null };
  const overdueCount = result.rows.filter((row) => row.overdue).length;
  return {
    id: "ofertas",
    label: overdueCount
      ? `${overdueCount} ${overdueCount === 1 ? "deuda" : "deudas"} sin comparar contra el mercado a tiempo`
      : "Ofertas de mercado comparadas a tiempo",
    met: overdueCount === 0,
  };
}

function gob13PortfolioDeviationCheck() {
  const engine = window.FinanceCanonicalPortfolio;
  if (!engine) return { id: "cartera", label: "Revisión de rebalanceo de cartera", met: null };
  const status = engine.rebalanceCalendarReviewStatus({
    lastReviewedAt: scenarioSettings.inv17LastRebalanceReviewAt || "",
    intervalMonths: inv17RebalanceReviewIntervalMonths(),
  });
  return {
    id: "cartera",
    label: !status.reviewed
      ? "Todavía no has marcado ninguna revisión de rebalanceo"
      : status.due
        ? `Revisión de rebalanceo pendiente (hace ${status.monthsSinceReview} ${status.monthsSinceReview === 1 ? "mes" : "meses"})`
        : `Rebalanceo revisado hace ${status.monthsSinceReview} ${status.monthsSinceReview === 1 ? "mes" : "meses"}`,
    met: status.reviewed && !status.due,
  };
}

function gob13AnnualReviewChecklist() {
  return [gob13AssumptionExpiryCheck(), gob13DebtOfferCheck(), gob13PortfolioDeviationCheck()];
}

function gob13AnnualReviewStatus() {
  const engine = window.FinanceCanonicalPortfolio;
  if (!engine) return { reviewed: false, due: true, monthsSinceReview: null, lastReviewedAt: "" };
  return engine.rebalanceCalendarReviewStatus({ lastReviewedAt: scenarioSettings.gob13LastAnnualReviewAt || "", intervalMonths: 12 });
}

function gob13AnnualReviewHtml() {
  const items = gob13AnnualReviewChecklist()
    .map((check) => `<li class="deuda-ruta-check${check.met === false ? " is-danger" : check.met === true ? " is-ok" : ""}">${escapeHtml(check.label)}</li>`)
    .join("");
  const status = gob13AnnualReviewStatus();
  const statusLine = !status.reviewed
    ? `<p class="e19-kpi-note is-warn">Todavía no has marcado ningún ritual anual — hazlo la primera vez para empezar a contar los 12 meses.</p>`
    : status.due
      ? `<p class="e19-kpi-note is-warn">Han pasado ${status.monthsSinceReview} ${status.monthsSinceReview === 1 ? "mes" : "meses"} desde tu último ritual anual (${status.lastReviewedAt}) — toca repetirlo.</p>`
      : `<p class="e19-kpi-note positive">Último ritual anual hace ${status.monthsSinceReview} ${status.monthsSinceReview === 1 ? "mes" : "meses"} (${status.lastReviewedAt}), dentro del año.</p>`;
  return `<ul class="deuda-ruta-checklist">${items}</ul>${statusLine}`;
}

function renderGob13AnnualReview() {
  const note = qs("gob13AnnualReviewNote");
  if (!note) return;
  note.innerHTML = gob13AnnualReviewHtml();
}

function markGob13AnnualReviewDone() {
  scenarioSettings.gob13LastAnnualReviewAt = isoLocalDate(new Date()); // el día local del hogar, como cuenta el motor
  saveScenarioSettings();
  renderGob13AnnualReview();
  announceStatus("Ritual anual de revisión marcado como hecho hoy.");
}

// C-3: tareas agrupadas por causa — cuentas, clasificación y saldo — en vez de la lista plana que
// ya usa `#conciliar`. C-4: abrir una tarea solo navega a la pantalla de origen; nunca la marca
// resuelta por sí sola, así que no hay botón «marcar hecho» — la tarea desaparece cuando el dato
// real cuadra, porque `tasks` se recalcula en cada render desde los mismos datos.
function cierreGroupTasksByCause(tasks) {
  return Object.keys(CIERRE_TASK_CAUSE_LABELS)
    .map((cause) => ({ cause, label: CIERRE_TASK_CAUSE_LABELS[cause], items: tasks.filter((task) => task.cause === cause) }))
    .filter((group) => group.items.length);
}

function cierreTaskActionLabel(task) {
  if (task.action === "classify") return "Clasificar";
  if (task.action === "adjust-balance") return "Revisar saldo";
  if (task.action === "review-debt-capital") return "Revisar contrato";
  return "Corregir real";
}

// C-3b (Cierre.pdf, mockup 4f): las tareas de «Clasificación» se resuelven ahora sin salir de
// Cierre, con las mismas dos salidas del mockup — Clasificar (partida existente) o Crear partida
// (una nueva) — en vez de solo navegar a Movimientos como hacían el resto de causas (C-4 sigue
// intacto para ellas). `E11bInbox.reconciliationTasks` construye el id de cada tarea de
// clasificación como `classify-${entry.id}` — se recorta el prefijo para volver a la entrada real
// del ledger, sin tocar la forma de ese módulo compartido con `#conciliar`.
function cierreTaskEntryId(task) {
  if (task.cause !== "unclassified" || !task.id?.startsWith("classify-")) return null;
  return task.id.slice("classify-".length);
}

function cierreTaskItemHtml(task) {
  const entryId = cierreTaskEntryId(task);
  const actions = entryId
    ? `<div class="cierre-task-actions">
        <button type="button" class="e19-btn e19-btn-primary" data-cierre-task-classify="${escapeHtml(entryId)}">Clasificar</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-cierre-task-create-partida="${escapeHtml(entryId)}">Crear partida</button>
      </div>`
    : `<button type="button" class="e19-btn e19-btn-secondary" data-cierre-task-target="${escapeHtml(task.target)}">${cierreTaskActionLabel(task)}</button>`;
  // Con el movimiento a la vista: la misma fecha e importe que enseña la vista ampliada, para
  // distinguir de un vistazo los recibos que comparten concepto. Sin entrada, el texto de siempre.
  const entry = entryId ? cierreLedgerEntryById(entryId) : null;
  const detail = entry
    ? `<p class="cierre-task-detail">${escapeHtml(formatIsoDate(entry.date))} · <span class="${entry.signedAmount < 0 ? "negative" : "positive"}">${money(entry.signedAmount, true)}</span></p>`
    : "<p>Abrir no modifica nada.</p>";
  return `<li class="conciliar-task-item">
      <div><strong>${escapeHtml(task.label)}</strong>${detail}</div>
      ${actions}
    </li>`;
}

// N1 (28/11/2026, D-N61 a) · «Resolver por concepto». Clasificar un movimiento ya crea la regla de su concepto, que vale para los
// demás movimientos con ese concepto (de cualquier mes): 25 filas iguales eran 25 lecturas de una sola decisión. Las tareas de
// «Clasificación» se agrupan por la clave de la regla (la de Clasificar v2, sin el mes) y por signo: una fila por concepto con el
// total como titular, el concepto y el rango de fechas, «Clasificar» / «Crear partida» (con «Qué ocurrirá» en la ventana) y «Ver los
// N» plegado con la lista de siempre. Una tarea sin movimiento en el ledger va suelta, como antes.
function cierreClasificacionGrupos(items) {
  const grupos = new Map();
  const sueltas = [];
  const claveDe = typeof movementMappingGroupKey === "function" ? movementMappingGroupKey : movementMappingKey;
  items.forEach((task) => {
    const entryId = cierreTaskEntryId(task);
    const entry = entryId ? cierreLedgerEntryById(entryId) : null;
    if (!entry) { sueltas.push(task); return; }
    const key = `${entry.kind}|${claveDe(cierreEntryAsTransaction(entry))}`;
    const g = grupos.get(key) || { key, entryId, label: task.label, tareas: [], total: 0, desde: entry.date, hasta: entry.date };
    g.tareas.push(task);
    g.total = round2(g.total + Number(entry.signedAmount || 0));
    if (String(entry.date) < String(g.desde)) g.desde = entry.date;
    if (String(entry.date) > String(g.hasta)) { g.hasta = entry.date; g.entryId = entryId; }
    grupos.set(key, g);
  });
  return { grupos: [...grupos.values()].sort((a, b) => b.tareas.length - a.tareas.length || Math.abs(b.total) - Math.abs(a.total)), sueltas };
}

function cierreClasificacionGrupoHtml(grupo) {
  if (grupo.tareas.length === 1) return cierreTaskItemHtml(grupo.tareas[0]);
  const n = grupo.tareas.length;
  const rango = grupo.desde === grupo.hasta ? `el ${formatIsoDate(grupo.desde)}` : `del ${formatIsoDate(grupo.desde)} al ${formatIsoDate(grupo.hasta)}`;
  const datos = `data-cierre-grupo-n="${n}" data-cierre-grupo-rango="${escapeHtml(rango)}" data-cierre-grupo-total="${escapeHtml(String(grupo.total))}"`;
  return `<li class="conciliar-task-item" data-cierre-grupo="${escapeHtml(grupo.key)}">
      <div><strong>${n} movimientos · <span class="${grupo.total < 0 ? "negative" : "positive"}">${money(grupo.total, true)}</span></strong>
        <p class="cierre-task-detail">${escapeHtml(grupo.label)} · ${escapeHtml(rango)}</p>
        <details><summary>Ver los ${n}</summary><ol class="conciliar-task-list">${grupo.tareas.map(cierreTaskItemHtml).join("")}</ol></details>
      </div>
      <div class="cierre-task-actions">
        <button type="button" class="e19-btn e19-btn-primary" data-cierre-task-classify="${escapeHtml(grupo.entryId)}" ${datos}>Clasificar los ${n}</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-cierre-task-create-partida="${escapeHtml(grupo.entryId)}" ${datos}>Crear partida</button>
      </div>
    </li>`;
}

function cierreLedgerEntryById(entryId) {
  return (canonicalLedgerSnapshot?.entries || []).find((entry) => entry.id === entryId) || null;
}

// La entrada del ledger ya trae `movement`/`details` sueltos (ver canonical-ledger.js) y
// `signedAmount` con el signo real — con eso `movementMappingKey`/`mappingForMovement` funcionan
// igual que con una fila cruda de `state.transactions`, sin tocarla para nada.
function cierreEntryAsTransaction(entry) {
  return { movement: entry.movement, details: entry.details, amount: entry.signedAmount };
}

function cierreClassifyNewSectionOptions(kind) {
  return baseData.monthlyPlanning.sections
    .filter((section) => section.kind === kind)
    .map((section) => `<option value="${escapeHtml(section.name)}">${escapeHtml(section.name)}</option>`)
    .join("");
}

function cierreClassifyModalHtml(entry, mode) {
  const mapping = mappingForMovement(cierreEntryAsTransaction(entry));
  const selected = mapping?.row ? seriesKeyForRow(mapping.row) : "";
  const existingSection = `<div class="cierre-classify-existing">
      <label>
        <span>Partida</span>
        <select id="cierreClassifyPartida" data-elegir-partida>${movementMappingOptions(entry.kind, selected)}</select>
      </label>
      <button type="button" class="e19-btn e19-btn-primary" id="cierreClassifySave">Clasificar</button>
      <button type="button" class="cierre-classify-switch" id="cierreClassifySwitchToNew">¿No existe esa partida? Créala aquí.</button>
    </div>`;
  const newSection = `<div class="cierre-classify-new">
      <label>
        <span>Nombre</span>
        <input type="text" id="cierreClassifyNewLabel" maxlength="60" placeholder="Ej.: Suscripción streaming" />
      </label>
      <label>
        <span>Sección</span>
        <select id="cierreClassifyNewSection">${cierreClassifyNewSectionOptions(entry.kind)}</select>
      </label>
      <button type="button" class="e19-btn e19-btn-primary" id="cierreClassifyCreate">Crear partida y clasificar</button>
      <button type="button" class="cierre-classify-switch" id="cierreClassifySwitchToExisting">¿Ya existe? Elige de la lista.</button>
    </div>`;
  return `
    <h3 id="cierreClassifyTitle">${escapeHtml(entry.description)}</h3>
    <dl class="movement-detail-fields">
      <div><dt>Fecha</dt><dd>${escapeHtml(formatIsoDate(entry.date))}</dd></div>
      <div><dt>Importe</dt><dd class="${entry.signedAmount < 0 ? "negative" : "positive"}">${money(entry.signedAmount, true)}</dd></div>
    </dl>
    <p class="e19-kpi-note">Clasificar aquí aplica la misma regla que Movimientos: se recuerda para todos los movimientos con este concepto, futuros incluidos.</p>
    ${cierreClassifyGrupo ? `<p class="e19-kpi-note" data-cierre-que-ocurrira><strong>Qué ocurrirá:</strong> se clasificarán los ${cierreClassifyGrupo.n} movimientos de este concepto, ${escapeHtml(cierreClassifyGrupo.rango)}, por ${money(cierreClassifyGrupo.total, true)}; los futuros con este concepto irán solos. Se puede deshacer.</p>` : ""}
    ${mode === "new" ? newSection : existingSection}
    <div class="cierre-classify-hidden" hidden>${mode === "new" ? existingSection : newSection}</div>`;
}

function cierreClassifyDialogSetMode(entry, mode) {
  const content = qs("cierreClassifyContent");
  if (!content) return;
  content.innerHTML = cierreClassifyModalHtml(entry, mode);
}

// N1: el grupo desde el que se abrió (cuántos, de cuándo a cuándo, por cuánto), para «Qué ocurrirá». Uno suelto, null.
let cierreClassifyGrupo = null;

function handleCierreTaskClassifyOpen(entryId, mode, boton = null) {
  const entry = cierreLedgerEntryById(entryId);
  const dialog = qs("cierreClassifyDialog");
  if (!entry || !dialog) return;
  cierreClassifyEntryId = entryId;
  const n = Number(boton?.dataset?.cierreGrupoN || 0);
  cierreClassifyGrupo = n > 1 ? { n, rango: boton.dataset.cierreGrupoRango || "", total: Number(boton.dataset.cierreGrupoTotal || 0) } : null;
  cierreClassifyDialogSetMode(entry, mode);
  dialog.showModal();
}

// La misma secuencia de escritura que ya usa Movimientos (M-7, `handleMovementReclassify`):
// `movementMappings` → `applyMovementMappingsToActuals` → refrescar la sesión de importación
// abierta (M-8b) → guardar reales → recalcular todas las pantallas. Cero cálculo financiero nuevo.
// N1: lo que había antes de clasificar desde Cierre, para deshacer (como Clasificar v2): la regla y los reales recalculados.
function cierreClassifyFoto(entry) {
  const key = movementMappingKey(cierreEntryAsTransaction(entry));
  return { key, regla: movementMappings[key], income: { ...incomeActuals }, expense: { ...expenseActuals } };
}

function cierreClassifyDeshacer(foto, creadasId = null) {
  if (!foto || foto.hecho) return;
  foto.hecho = true;
  if (foto.regla) movementMappings[foto.key] = foto.regla;
  else delete movementMappings[foto.key];
  [[incomeActuals, foto.income], [expenseActuals, foto.expense]].forEach(([store, antes]) => {
    Object.keys(store).forEach((k) => { if (!(k in antes)) delete store[k]; });
    Object.assign(store, antes);
  });
  if (creadasId) {
    for (let i = customPlanningRows.length - 1; i >= 0; i -= 1) if (customPlanningRows[i].id === creadasId) customPlanningRows.splice(i, 1);
    saveCustomPlanningRows();
  }
  saveMovementMappings();
  pendingMovementMappings = buildPendingMovementMappings(baseData.transactions || []);
  datosImportarRefreshRowsForMappings(new Set([foto.key]));
  saveIncomeActuals();
  saveExpenseActuals();
  refreshAllSectionsAfterDataChange();
  announceStatus("Deshecho: esos movimientos vuelven a estar sin partida.");
}

function cierreClassifyAviso(texto, foto, creadasId = null) {
  if (typeof showUndoToast === "function") showUndoToast(texto, () => cierreClassifyDeshacer(foto, creadasId));
  else announceStatus(texto);
}

function cierreClassifyApply(entry, rowKey, rowLabel) {
  const key = movementMappingKey(cierreEntryAsTransaction(entry));
  movementMappings[key] = { kind: entry.kind, rowKey, label: rowLabel, updatedAt: new Date().toISOString() };
  saveMovementMappings();
  applyMovementMappingsToActuals();
  pendingMovementMappings = buildPendingMovementMappings(baseData.transactions || []);
  datosImportarRefreshRowsForMappings(new Set([key]));
  saveIncomeActuals();
  saveExpenseActuals();
}

function handleCierreTaskClassifyConfirm() {
  const entry = cierreLedgerEntryById(cierreClassifyEntryId);
  const select = qs("cierreClassifyPartida");
  if (!entry) return;
  if (!select?.value) {
    announceStatus("Elige una partida antes de guardar.");
    return;
  }
  const foto = cierreClassifyFoto(entry);
  const grupo = cierreClassifyGrupo;
  cierreClassifyApply(entry, select.value, select.options[select.selectedIndex]?.textContent || "");
  qs("cierreClassifyDialog")?.close();
  cierreClassifyEntryId = null;
  cierreClassifyGrupo = null;
  refreshAllSectionsAfterDataChange();
  cierreClassifyAviso(grupo ? `Partida guardada para los ${grupo.n} movimientos de «${entry.description}».` : `Partida guardada para «${entry.description}».`, foto);
}

function handleCierreTaskCreatePartidaConfirm() {
  const entry = cierreLedgerEntryById(cierreClassifyEntryId);
  const labelInput = qs("cierreClassifyNewLabel");
  const label = (labelInput?.value || "").trim();
  if (!entry) return;
  if (!label) {
    announceStatus("Pon un nombre de concepto para crear la partida.");
    labelInput?.focus();
    return;
  }
  const sectionName = qs("cierreClassifyNewSection")?.value || "";
  const sharedId = `custom-${entry.kind}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  // 2/11/2026: la regla que se crea abajo vale para siempre, así que la partida va del mes del movimiento al final del plan
  // (sin los firmados): con una sola fila, los movimientos de los meses siguientes no contaban en ninguna parte. El mes del
  // movimiento arranca con lo que ya costó; los demás, con previsto 0 € (no cambian el plan).
  const later = typeof customSeriesMonthsFrom === "function" ? customSeriesMonthsFrom(entry.monthKey).map((month) => month.key) : [];
  [...new Set([entry.monthKey, ...later])].sort().forEach((monthKey) => {
    customPlanningRows.push({ id: sharedId, custom: true, kind: entry.kind, sectionName, label, monthKey, plannedValue: monthKey === entry.monthKey ? entry.amount : 0 });
  });
  saveCustomPlanningRows();
  const foto = cierreClassifyFoto(entry);
  const grupo = cierreClassifyGrupo;
  cierreClassifyApply(entry, `${entry.kind}|${sharedId}`, label);
  qs("cierreClassifyDialog")?.close();
  cierreClassifyEntryId = null;
  cierreClassifyGrupo = null;
  refreshAllSectionsAfterDataChange();
  cierreClassifyAviso(grupo ? `«${label}» creada y los ${grupo.n} movimientos clasificados.` : `«${label}» creada y el movimiento clasificado.`, foto, sharedId);
}

function cierreStep1Html(accountRows) {
  const descuadres = accountRows.filter((row) => row.status === "descuadra").length;
  const statusBadge = { cuadra: "e19-badge-success", descuadra: "e19-badge-danger", "sin-conciliar": "e19-badge-neutral" };
  const statusLabel = { cuadra: "Cuadra", descuadra: "Descuadra", "sin-conciliar": "Sin conciliar" };
  const rows = accountRows
    .map(
      (row) => `<tr role="row">
        <td role="cell"><strong>${escapeHtml(row.label)}</strong></td>
        <td role="cell" data-label="Declarado">${row.declared === null ? "—" : money(row.declared, true)}</td>
        <td role="cell" data-label="Calculado">${row.calculated === null ? "—" : money(row.calculated, true)}</td>
        <td role="cell" data-label="Diferencia">${row.diff === null ? "—" : money(row.diff, true)}</td>
        <td role="cell" data-label="Estado"><span class="e19-badge ${statusBadge[row.status]}">${statusLabel[row.status]}</span>${
        row.status === "descuadra" ? ` <button type="button" class="e19-btn e19-btn-secondary cierre-inline-button" data-cierre-task-target="update-hub">Crear tarea</button>` : ""
      }</td>
      </tr>`
    )
    .join("");
  return `<article class="e19-card cierre-step-card">
    <div class="section-title with-action">
      <div><h3 class="escenario-motor-panel-title">Conciliar cuentas</h3><p class="e19-kpi-note">Saldo declarado frente a saldo calculado.</p></div>
      ${descuadres ? `<span class="e19-badge e19-badge-danger">${descuadres === 1 ? "1 cuenta descuadra" : `${descuadres} cuentas descuadran`}</span>` : ""}
    </div>
    <div class="table-wrap"><table class="e19-table cierre-accounts-table" role="table">
      <thead role="rowgroup"><tr role="row"><th role="columnheader">Cuenta</th><th role="columnheader">Declarado</th><th role="columnheader">Calculado</th><th role="columnheader">Diferencia</th><th role="columnheader">Estado</th></tr></thead>
      <tbody role="rowgroup">${rows}</tbody>
    </table></div>
    <p class="e19-kpi-note">El saldo calculado sale del último movimiento del extracto incorporado; el declarado, de lo que escribiste en Registrar. Una diferencia no se corrige sola: revisa el saldo en Datos.</p>
  </article>`;
}

// 3/11/2026 · «Firmar dejando lo pendiente en Por clasificar». Decisión del hogar en su primer cierre real: quería firmar octubre
// sin haber asignado todos sus movimientos. Firmar con movimientos sin partida dejaría el mes sin ese dinero para siempre (un
// movimiento sin partida no cuenta en ningún real, y firmar congela los reales). Así que no se salta la regla: lo pendiente va a
// una partida explícita, «Por clasificar» (una de gasto y, si hace falta, otra de ingreso, con previsto 0 €), y el mes suma lo
// que de verdad pasó.
// - Solo se ofrece cuando lo único abierto del mes son movimientos sin partida: un descuadre de saldos o una diferencia entre
//   banco y real no se tapan así.
// - Cada movimiento se asigna por su identidad, sin crear reglas: esos conceptos siguen esperando en la bandeja los meses
//   siguientes. La asignación lleva `porClasificar: true`, para contarla después.
// - Antes de pulsar dice cuántos son y cuánto suman. Se deshace en el propio Cierre (también la partida, si la creó).
// - El mes firmado lo recuerda («se firmó con N en Por clasificar»), y el siguiente cierre también.
const CIERRE_POR_CLASIFICAR = "Por clasificar";
let cierrePorClasificarHecho = null; // { monthKey, foto, creadas, texto }: lo último que se dejó en «Por clasificar», con su «Deshacer»

function cierrePorClasificarFilas(monthKey) {
  const vistos = new Set();
  return (baseData?.transactions || []).filter((row) => {
    if (!row || !Number(row.amount) || String(row.month || row.date || "").slice(0, 7) !== monthKey || mappingForMovement(row)) return false;
    if (typeof movementIsInternalTransfer === "function" && movementIsInternalTransfer(row)) return false; // DAT-05: un traspaso entre cuentas propias no pide partida
    const id = transactionIdentity(row);
    if (vistos.has(id)) return false; // un duplicado del extracto es el mismo movimiento
    vistos.add(id);
    return true;
  });
}

function cierrePorClasificarResumen(filas) {
  const suma = (list) => Math.round(list.reduce((total, row) => total + Math.abs(Number(row.amount)), 0) * 100) / 100;
  const gasto = filas.filter((row) => Number(row.amount) < 0);
  const ingreso = filas.filter((row) => Number(row.amount) > 0);
  const partes = [gasto.length ? `${money(suma(gasto), true)} de gasto` : "", ingreso.length ? `${money(suma(ingreso), true)} de ingreso` : ""].filter(Boolean);
  return { total: filas.length, importes: partes.join(" y ") };
}

function cierreMesAnterior(monthKey) {
  const [year, month] = String(monthKey || "").split("-").map(Number);
  if (!year || !month) return "";
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
}

function cierreMovimientos(n) {
  return n === 1 ? "1 movimiento" : `${n} movimientos`;
}

// Cuántos movimientos de un mes se dejaron en «Por clasificar» desde Cierre (derivado de las asignaciones, no guardado aparte).
function cierrePorClasificarContados(monthKey) {
  const vistos = new Set();
  (baseData?.transactions || []).forEach((row) => {
    if (String(row?.month || row?.date || "").slice(0, 7) !== monthKey) return;
    const id = transactionIdentity(row);
    if (movementMappings[id]?.porClasificar) vistos.add(id);
  });
  return vistos.size;
}

// La confirmación de lo dejado en «Por clasificar», con su «Deshacer» (también la usa el cierre nuevo, views/cierre-v2.js).
function cierrePorClasificarAvisoHtml(monthKey) {
  return cierrePorClasificarHecho?.monthKey === monthKey
    ? `<p class="cierre-por-clasificar-aviso" role="status"><span>✓ ${escapeHtml(cierrePorClasificarHecho.texto)}</span><button type="button" class="link-button" data-cierre-por-clasificar-deshacer>Deshacer</button></p>`
    : "";
}

function cierrePorClasificarHtml(tasks, monthKey) {
  const hecho = cierrePorClasificarAvisoHtml(monthKey);
  if (!tasks.length || tasks.some((task) => task.cause !== "unclassified")) return hecho;
  const filas = cierrePorClasificarFilas(monthKey);
  if (!filas.length) return hecho;
  const { total, importes } = cierrePorClasificarResumen(filas);
  const mes = ledgerMonthLabel(monthKey);
  return `${hecho}<article class="e19-card cierre-por-clasificar">
    <h3 class="escenario-motor-panel-title">¿Firmar ya, sin clasificar lo que queda?</h3>
    <p>Quedan <strong>${cierreMovimientos(total)} de ${escapeHtml(mes)} sin partida</strong> (${escapeHtml(importes)}). Sin partida no cuentan en ningún real: si firmaras así, ${escapeHtml(mes)} se quedaría sin ese dinero.</p>
    <p>Puedes dejarlos en la partida <strong>«${CIERRE_POR_CLASIFICAR}»</strong>, con previsto 0 €: el mes suma todo lo que pasó y se puede firmar.</p>
    <ul class="cierre-por-clasificar-notas">
      <li>Van uno a uno, sin crear reglas: esos conceptos te seguirán esperando en la bandeja los meses que vienen.</li>
      <li>Una vez firmado, clasificarlos después no cambia los reales de ${escapeHtml(mes)}, salvo que reabras el mes.</li>
    </ul>
    <button type="button" class="e19-btn e19-btn-secondary" data-cierre-por-clasificar="${escapeHtml(monthKey)}">Dejar ${cierreMovimientos(total)} en «${CIERRE_POR_CLASIFICAR}»</button>
  </article>`;
}

// El recordatorio: el mes firmado dice con cuántos se firmó, y el cierre siguiente también.
function cierrePorClasificarRecuerdoHtml(monthKey) {
  const n = cierrePorClasificarContados(monthKey);
  if (!n) return "";
  return `<p class="e19-kpi-note cierre-por-clasificar-recuerdo">${escapeHtml(ledgerMonthLabel(monthKey))} se firmó con ${cierreMovimientos(n)} en «${CIERRE_POR_CLASIFICAR}». Se pueden clasificar cuando queráis en Movimientos; para que cambien sus reales hay que reabrir el mes.</p>`;
}

function cierrePorClasificarPartida(kind, monthKey, creadas) {
  const existente = customPlanningRows.find((row) => row.custom && row.kind === kind && String(row.label || "").trim().toLowerCase() === CIERRE_POR_CLASIFICAR.toLowerCase());
  if (existente) {
    // La del hogar (si la creó en Clasificar) o una de otro mes: se reutiliza, con su fila en este mes.
    if (!customPlanningRows.some((row) => row.id === existente.id && row.monthKey === monthKey)) {
      const fila = { ...existente, monthKey, plannedValue: 0 };
      customPlanningRows.push(fila);
      creadas.push(fila);
    }
    return existente.id;
  }
  const secciones = (baseData?.monthlyPlanning?.sections || []).filter((section) => section.kind === kind);
  const seccion = secciones.find((section) => /variable/i.test(section.name)) || secciones[0];
  const fila = { id: `custom-${kind}-${Date.now()}-${Math.random().toString(16).slice(2)}`, custom: true, kind, sectionName: seccion?.name || "", label: CIERRE_POR_CLASIFICAR, monthKey, plannedValue: 0 };
  customPlanningRows.push(fila);
  creadas.push(fila);
  return fila.id;
}

function cierrePorClasificarRefresca() {
  saveMovementMappings();
  applyMovementMappingsToActuals();
  pendingMovementMappings = buildPendingMovementMappings(baseData.transactions || []);
  saveIncomeActuals();
  saveExpenseActuals();
  refreshAllSectionsAfterDataChange();
}

function handleCierrePorClasificar(monthKey) {
  if (!monthKey || isSignedClosedMonthKey(monthKey)) return;
  const filas = cierrePorClasificarFilas(monthKey);
  if (!filas.length) return;
  const creadas = [];
  const ids = {};
  const foto = {};
  const updatedAt = new Date().toISOString();
  filas.forEach((row) => {
    const kind = movementKindFromAmount(row.amount);
    ids[kind] ||= cierrePorClasificarPartida(kind, monthKey, creadas);
    const key = transactionIdentity(row);
    foto[key] = movementMappings[key] ? { ...movementMappings[key] } : null;
    movementMappings[key] = { kind, rowKey: `${kind}|${ids[kind]}`, label: CIERRE_POR_CLASIFICAR, updatedAt, porClasificar: true };
  });
  if (creadas.length) saveCustomPlanningRows();
  cierrePorClasificarRefresca();
  const { total, importes } = cierrePorClasificarResumen(filas);
  const texto = `${cierreMovimientos(total)} (${importes}) ${total === 1 ? "va" : "van"} a «${CIERRE_POR_CLASIFICAR}». Ya puedes firmar.`;
  cierrePorClasificarHecho = { monthKey, foto, creadas, texto };
  announceStatus(texto);
  renderCierre();
}

function handleCierrePorClasificarDeshacer() {
  const hecho = cierrePorClasificarHecho;
  if (!hecho || isSignedClosedMonthKey(hecho.monthKey)) return;
  cierrePorClasificarHecho = null;
  Object.entries(hecho.foto).forEach(([key, value]) => {
    if (value) movementMappings[key] = value;
    else delete movementMappings[key];
  });
  if (hecho.creadas.length) {
    hecho.creadas.forEach((fila) => {
      const index = customPlanningRows.indexOf(fila);
      if (index >= 0) customPlanningRows.splice(index, 1);
    });
    saveCustomPlanningRows();
  }
  cierrePorClasificarRefresca();
  announceStatus("Deshecho: esos movimientos vuelven a estar sin partida.");
  renderCierre();
}

function cierreStep2Html(tasks, monthKey = "") {
  const groups = cierreGroupTasksByCause(tasks);
  const porClasificar = monthKey ? cierrePorClasificarHtml(tasks, monthKey) : "";
  if (!groups.length) {
    return `${porClasificar}<article class="e19-card cierre-step-card"><h3 class="escenario-motor-panel-title">Resolver diferencias</h3><p class="e19-kpi-note">Sin diferencias abiertas en este mes: clasificación, saldos e importes reales están conciliados.</p></article>`;
  }
  const groupsHtml = groups
    .map((group) => {
      if (group.cause !== "unclassified") {
        return `<div class="cierre-task-group">
        <h4>${escapeHtml(group.label)} · ${group.items.length}</h4>
        <ol class="conciliar-task-list">${group.items.map(cierreTaskItemHtml).join("")}</ol>
      </div>`;
      }
      // N1: una fila por concepto; el titular dice cuántas tareas y cuántos conceptos (lo que mide si agrupar sirve).
      const { grupos, sueltas } = cierreClasificacionGrupos(group.items);
      const conceptos = grupos.length + sueltas.length;
      const cuenta = conceptos < group.items.length ? `${group.items.length} · ${conceptos} ${conceptos === 1 ? "concepto" : "conceptos"}` : `${group.items.length}`;
      return `<div class="cierre-task-group" data-cierre-clasificacion-tareas="${group.items.length}" data-cierre-clasificacion-conceptos="${conceptos}">
        <h4>${escapeHtml(group.label)} · ${escapeHtml(cuenta)}</h4>
        <ol class="conciliar-task-list">${grupos.map(cierreClasificacionGrupoHtml).join("")}${sueltas.map(cierreTaskItemHtml).join("")}</ol>
      </div>`;
    })
    .join("");
  return `${porClasificar}<article class="e19-card cierre-step-card">
    <h3 class="escenario-motor-panel-title">Resolver diferencias</h3>
    <p class="e19-kpi-note">Cada tarea nombra la pantalla y el dato que la generó. Abrir una tarea no corrige nada por sí sola: se cierra cuando el dato cuadra, no cuando se pulsa.</p>
    ${groupsHtml}
  </article>`;
}

// C-8: efectos reales de firmar, escritos antes de pulsar. «Se liquidan los sobres» solo se anuncia
// con Sobres activo — el mockup lo cuenta como el efecto 02, con origen y destino de cada asiento.
function cierreEffectsHtml(monthLabel, sobresRows = []) {
  const sobresItem = sobresEnabled()
    ? `<li>Se ${sobresRows.length === 1 ? "ejecuta 1 asiento" : `ejecutan los ${sobresRows.length} asientos`} de liquidación de sobres, cada uno con su origen y destino.</li>`
    : "";
  return `<ol class="cierre-effects-list">
    <li>Los reales de ${escapeHtml(monthLabel)} quedan congelados: dejan de aceptar cambios sin reabrir el mes.</li>
    ${sobresItem}
    <li>Se guarda el saldo de cada cuenta con su fecha, para cuadrar el mes siguiente.</li>
    <li>Se crea una versión nueva del cierre, con su fecha y su motivo.</li>
    <li>El mes se puede reabrir después: la reapertura pide un motivo y queda registrada como una versión más.</li>
  </ol>`;
}

function cierreStep3Html(accountRows, tasks, monthMovementCount, currentMonthKey, sobresRows = []) {
  const checks = cierreFirmChecks(accountRows, tasks, monthMovementCount, sobresRows);
  const unmet = checks.filter((check) => !check.met).length;
  const monthLabel = ledgerMonthLabel(currentMonthKey);
  const syncReady = Boolean(remoteUser) && Boolean(supabaseClient);
  const canSign = unmet === 0 && syncReady;
  return `<div class="cierre-step3-layout">
    <article class="e19-card">
      <h3 class="escenario-motor-panel-title">Antes de firmar</h3>
      <ul class="deuda-ruta-checklist">${cierreFirmChecksHtml(checks)}</ul>
      ${globalThis.FinanceCobertura?.avisoCierreHtml?.(currentMonthKey, window.FinanceCanonicalLedgerCoverage) || "" /* XDA-04: huecos del mes por cuenta; avisa, no bloquea */}
      ${syncReady ? "" : `<p class="e19-kpi-note is-warn">Inicia sesión y sincroniza una versión antes de firmar.</p>`}
      <button type="button" class="e19-btn e19-btn-primary${canSign ? "" : " is-bloqueado"}" id="cierreSignButton"${canSign ? "" : ' aria-disabled="true" aria-describedby="cierreFirmaFalta"'}>${unmet ? `Firmar · ${unmet} sin cumplir` : "Firmar cierre"}</button>
      <p class="cierre-firma-falta" id="cierreFirmaFalta" role="alert" hidden></p>
    </article>
    ${cierrePorClasificarHtml(tasks, currentMonthKey)}
    <article class="e19-card">
      <h3 class="escenario-motor-panel-title">Al firmar el cierre</h3>
      ${cierreEffectsHtml(monthLabel, sobresRows)}
    </article>
  </div>`;
}

// C-9: cuatro contadores con enlace al inventario completo (`#conciliar`, que conserva la lista

function cierreSobresRows(month) {
  return sobresMonthBalances(month);
}


function cierreSobresAllResolved(rows) {
  return rows.length ? cierreSobresResolved(rows).every((row) => row.resolved) : true;
}


function cierreSobresDestinoLabel(row, rows) {
  if (row.saldo < 0) return "";
  if (typeof row.destino === "string" && row.destino.startsWith("sobre:")) {
    const target = rows.find((item) => item.rowKey === row.destino.slice(6));
    return `Cubre «${escapeHtml(target?.label || "")}»`;
  }
  if (typeof row.destino === "string" && row.destino.startsWith("objetivo:")) {
    const goal = savingsGoalsList().find((item) => item.id === row.destino.slice("objetivo:".length));
    return `Objetivo: «${escapeHtml(goal?.label || "")}»`;
  }
  return "Arrastra al mes siguiente";
}

function cierreSobresOptionsHtml(row, rows) {
  const current = cierreSobresChoices[row.rowKey] || "";
  const opt = (value, label) => `<option value="${escapeHtml(value)}"${value === current ? " selected" : ""}>${escapeHtml(label)}</option>`;
  const options = [opt("", "Elegir origen…")];
  if (row.rule === "arrastra") options.push(opt("arrastra", "Arrastra el déficit al mes siguiente"));
  rows
    .filter((other) => other.rowKey !== row.rowKey && other.saldo > 0)
    .forEach((other) => options.push(opt(`sobre:${other.rowKey}`, `Se cubre con «${other.label}»`)));
  options.push(opt("general", "Se cubre con liquidez general"));
  return `<select data-sobres-origen="${escapeHtml(row.rowKey)}" aria-label="Origen del sobre ${escapeHtml(row.label)}">${options.join("")}</select>`;
}

// P-16: destino de un sobre positivo NO reclamado por ningún sobre negativo — hasta ahora arrastraba
// en silencio (P-14); ahora puede sumar de verdad a un objetivo de ahorro declarado en P-13, en su
// orden de prioridad, sin ofrecer uno ya completado (regla transversal 04: no tiene sentido seguir
// sumando a un objetivo que ya alcanzó su importe).
function sobresGoalDestinoOptions(current) {
  const contributions = savingsGoalsContributions();
  const goals = savingsGoalsList().filter((goal) => {
    const target = Number(goal.targetAmount || 0);
    return !(target > 0 && Number(contributions[goal.id] || 0) >= target);
  });
  const opt = (value, label) => `<option value="${escapeHtml(value)}"${value === current ? " selected" : ""}>${escapeHtml(label)}</option>`;
  const options = [opt("arrastra", "Arrastra al mes siguiente")];
  goals.forEach((goal) => options.push(opt(`objetivo:${goal.id}`, `Objetivo: ${goal.label}`)));
  return options.join("");
}

function cierreSobresDestinoSelectHtml(row) {
  const current = typeof cierreSobresChoices[row.rowKey] === "string" ? cierreSobresChoices[row.rowKey] : "arrastra";
  return `<select data-sobres-destino="${escapeHtml(row.rowKey)}" aria-label="Destino del sobre ${escapeHtml(row.label)}">${sobresGoalDestinoOptions(current)}</select>`;
}

// P-15/C-6 (Cierre.pdf): «Una línea por sobre con saldo, destino declarado y estado del asiento. Un
// sobre en negativo sin origen bloquea la firma.» C-7: las coberturas entre sobres se listan aparte,
// con origen e importe, antes de firmar.
function cierreStep3SobresHtml(sobresRows, monthKey) {
  const resolved = cierreSobresResolved(sobresRows);
  const monthLabel = ledgerMonthLabel(monthKey);
  const body = resolved.length
    ? resolved
        .map(
          (row) => `<tr class="${row.resolved ? "" : "is-danger"}">
        <td>${escapeHtml(row.label)}</td>
        <td>${money(row.saldo, true)}</td>
        <td>${
          row.saldo >= 0
            ? typeof row.destino === "string" && row.destino.startsWith("sobre:")
              ? escapeHtml(cierreSobresDestinoLabel(row, resolved))
              : cierreSobresDestinoSelectHtml(row)
            : cierreSobresOptionsHtml(row, resolved)
        }</td>
        <td><span class="e19-badge ${row.resolved ? "e19-badge-success" : "e19-badge-danger"}">${row.resolved ? "Listo" : "Pendiente"}</span></td>
      </tr>`,
        )
        .join("")
    : `<tr><td colspan="4" class="registrar-mes-empty">${escapeHtml(monthLabel)} no tiene partidas de Gastos variables.</td></tr>`;
  const coverages = resolved.filter((row) => row.saldo < 0 && row.resolved && typeof row.origen === "string" && row.origen.startsWith("sobre:"));
  const coveragesHtml = coverages.length
    ? `<article class="e19-card">
        <h3 class="escenario-motor-panel-title">Coberturas entre sobres</h3>
        <p class="e19-kpi-note">Cada cobertura queda como su propio asiento, con origen e importe, visible antes de firmar y consultable después en el historial.</p>
        <ul class="deuda-ruta-checklist">${coverages
          .map((row) => {
            const source = resolved.find((item) => item.rowKey === row.origen.slice(6));
            return `<li>«${escapeHtml(source?.label || "")}» cubre ${money(Math.abs(row.saldo), true)} de «${escapeHtml(row.label)}»</li>`;
          })
          .join("")}</ul>
      </article>`
    : "";
  return `<article class="e19-card cierre-step-card">
    <h3 class="escenario-motor-panel-title">Liquidar sobres</h3>
    <p class="e19-kpi-note">Una línea por sobre de Gastos variables de ${escapeHtml(monthLabel)}. Un sobre en negativo necesita un origen declarado antes de firmar.</p>
    <div class="table-wrap"><table class="e19-table cierre-sobres-table">
      <thead><tr><th>Sobre</th><th>Saldo</th><th>Destino / origen</th><th>Estado</th></tr></thead>
      <tbody>${body}</tbody>
    </table></div>
    ${coveragesHtml}
  </article>`;
}

// E-11b: «el cierre del mes es donde se confirma o se descarta» — el único paso de Cierre que no
// se resuelve solo con datos: hace falta pulsar Confirmar o Descartar por cada plan propuesto.
// Confirmar lo convierte en vigente (y degrada a "guardado" el vigente anterior, si había uno);
// descartar lo deja "guardado", sin tocar el vigente actual — ninguna de las dos acciones borra
// nada, misma disciplina que archivar.
function cierreStepPropuestoHtml(propuestos) {
  const rows = propuestos
    .map(
      (entry) => `<li class="conciliar-task-item">
        <div><strong>${escapeHtml(entry.nombre || "Escenario")}</strong><p>${escapeHtml(entry.motivo || "")}</p></div>
        <div class="cierre-propuesto-actions">
          <button type="button" class="e19-btn e19-btn-primary" data-cierre-propuesto-confirm="${escapeHtml(entry.id)}">Confirmar</button>
          <button type="button" class="e19-btn e19-btn-secondary" data-cierre-propuesto-discard="${escapeHtml(entry.id)}">Descartar</button>
        </div>
      </li>`
    )
    .join("");
  return `<article class="e19-card cierre-step-card">
    <h3 class="escenario-motor-panel-title">Revisar plan propuesto</h3>
    <p class="e19-kpi-note">Confirmar lo convierte en el plan vigente. Descartar lo deja guardado, sin tocar el vigente actual. Ninguna de las dos acciones borra nada.</p>
    <ol class="conciliar-task-list">${rows}</ol>
  </article>`;
}

// Laboratorio · debtLiquidations (20 de agosto de 2026, cierra el hueco documentado en
// docs/BACKLOG_NUEVE_PANTALLAS.md §7): Deuda · Ruta y Deuda · Comparar aplican a través de
// Escenarios (`escenario-motor-saved`), un almacén distinto de `debtLiquidations` que Hoy y Deuda
// sí leen para deduplicar ofertas ya decididas (L-5). Sin este puente, una deuda decidida por
// Escenarios seguía apareciendo como «sin decidir» en cualquier pantalla que solo mira
// `debtLiquidations` — hueco real, no una redundancia. No se reconstruye el cálculo completo de
// `debtDecisionFromValues` (cuota/mes exactos exigirían repetir toda la simulación del motor):
// solo se refleja qué deuda ya tiene una decisión vigente y con qué importe aproximado, lo mínimo
// que el resto de la app necesita para no volver a ofrecerla.
function escenarioDecisionIsDebt(decision) {
  return escenarioMotorResolveType(decision)?.grupo === "Deuda";
}

function escenarioDecisionTargetIds(decision) {
  if (!escenarioDecisionIsDebt(decision)) return [];
  const params = decision.params || {};
  // «Pedir deuda nueva» es la única decisión del grupo Deuda sin `deudaId`: no hay contrato
  // existente que marcar como ya decidido.
  if (Array.isArray(params.deudaIds)) return params.deudaIds.filter(Boolean);
  return params.deudaId ? [params.deudaId] : [];
}

// Importe aproximado, solo para las cifras de apoyo de las heredadas que todavía suman
// `debtLiquidations` (Control de deuda). «Reunificar» reparte un único principal nuevo entre
// varias deudas y «Retomar pagos» no tiene un importe de una vez — ambas se dejan en 0 antes que
// inventar un reparto.
function escenarioDecisionAmount(decision) {
  const params = decision.params || {};
  switch (decision.tipo) {
    case "amortizacion":
      return Number(params.importe || 0);
    case "amortizacion_fraccionada":
      return Number(params.importeMensual || 0) * Math.max(0, Number(params.meses || 0));
    case "refinanciacion":
      return Number(params.nuevoPrincipal || 0);
    case "acuerdo_quita":
      return Number(params.importePactado || 0);
    default:
      return 0;
  }
}

// reunificacion/retomar_pagos aterrizan con amount=0 a propósito (escenarioDecisionAmount, "se
// dejan en 0 antes que inventar un reparto") — sin esto, en Planificación de partidas y en el
// resto de sitios que solo leen `name` parecería que la decisión no tiene ningún efecto. Se
// añade como texto de contexto, nunca como cifra de cálculo: no toca escenarioDecisionAmount ni
// los tests que la cubren.
function escenarioDebtLiquidationName(decision) {
  const base = decision.titulo || "Decisión de Escenarios";
  const params = decision.params || {};
  if (decision.tipo === "reunificacion" && params.nuevoPrincipal) {
    return `${base} (nuevo principal ${money(params.nuevoPrincipal, true)})`;
  }
  if (decision.tipo === "retomar_pagos" && params.cuota) {
    return `${base} (cuota retomada ${money(params.cuota, true)}/mes)`;
  }
  return base;
}

function syncDebtLiquidationsFromEscenario(entry) {
  if (!entry) return false;
  const existingTargets = new Set(debtLiquidations.map((item) => item.targetId).filter(Boolean));
  let changed = false;
  (entry.decisiones || []).forEach((decision) => {
    escenarioDecisionTargetIds(decision).forEach((targetId) => {
      // Mismo criterio que `applyDebtDecision`: la primera decisión sobre una deuda gana, las
      // demás no se aplican por duplicado — aquí, no se reflejan.
      if (existingTargets.has(targetId)) return;
      debtLiquidations.push({
        id: `escenario:${entry.id}:${decision.id}:${targetId}`,
        targetId,
        name: escenarioDebtLiquidationName(decision),
        amount: round2(escenarioDecisionAmount(decision)),
        monthlyRelief: 0,
        lifecycleState: "approved",
        source: "escenario",
        escenarioSavedId: entry.id,
        escenarioDecisionId: decision.id,
      });
      existingTargets.add(targetId);
      changed = true;
    });
  });
  return changed;
}


// E-1/E-1b (17-20 de agosto de 2026): aterrizaje de los tipos de Escenarios sin equivalente en
// debtLiquidations. Igual que syncDebtLiquidationsFromEscenario, no reconstruye el motor
// completo: traduce cada decisión al shape mínimo que `projects` ya entiende, replicando la misma
// aritmética que canonical-scenario-engine.js usa para su propio forecast (mismos campos, mismas
// fórmulas) para no divergir del preview que el usuario vio al crear el escenario. `traspaso` y
// `cambio_presupuesto` quedan fuera a propósito: canonical-scenario-engine.js (líneas 61-68) ya
// explica por qué ninguno de los dos tiene motor de cálculo, y tampoco existen en el catálogo de
// tipos de la UI — no es un gap de aterrizaje, es que hoy no se pueden crear desde ningún sitio.
const ESCENARIO_PROJECT_LANDING_TYPES = new Set(["compra", "proyecto", "imprevisto", "propio", "deuda_nueva", "prestamo_familiar"]);

function escenarioResolvedMonthKey(decision) {
  return decision?.planificacion?.mesResuelto || decision?.planificacion?.mesManual || "";
}

function escenarioMonthIndex(monthKey) {
  if (!monthKey) return -1;
  return forecastMonths().findIndex((month) => month.key === monthKey);
}

function landScenarioDecisionAsProjects(decision, entry) {
  if (!decision || !ESCENARIO_PROJECT_LANDING_TYPES.has(decision.tipo)) return [];
  const params = decision.params || {};
  const months = forecastMonths();
  const base = {
    name: decision.titulo || "Decisión de Escenarios",
    source: "escenario",
    escenarioSavedId: entry.id,
    escenarioDecisionId: decision.id,
    lifecycleState: "approved",
    locked: false,
    mode: "fixed",
    recurringAmount: 0,
    recurringDuration: 0,
    recurringStartOffset: 0,
  };
  const withId = (suffix, extra) => ({ ...base, ...extra, id: `escenario-project:${entry.id}:${decision.id}${suffix}` });

  switch (decision.tipo) {
    case "compra": {
      const startIndex = escenarioMonthIndex(escenarioResolvedMonthKey(decision));
      if (startIndex < 0) return [];
      const month = months[startIndex];
      if (params.financiacion) {
        return [withId("", {
          amount: 0,
          duration: 1,
          monthKey: month.key,
          monthIndex: month.index,
          recurringAmount: round2(Number(params.financiacion.cuota || 0)),
          recurringDuration: Math.max(1, Math.floor(Number(params.financiacion.plazo || 1))),
        })];
      }
      return [withId("", { amount: round2(Number(params.importe || 0)), duration: 1, monthKey: month.key, monthIndex: month.index })];
    }
    case "proyecto": {
      const objetivoIndex = escenarioMonthIndex(params.mesObjetivo);
      if (objetivoIndex < 0) return [];
      const importe = round2(Number(params.importeObjetivo || 0));
      if (params.modalidad === "hucha") {
        const resolvedIndex = escenarioMonthIndex(escenarioResolvedMonthKey(decision));
        const startIndex = Math.max(0, resolvedIndex >= 0 ? resolvedIndex : 0);
        if (objetivoIndex > startIndex) {
          const mesesCount = objetivoIndex - startIndex + 1;
          const startMonth = months[startIndex];
          return [withId("", {
            amount: 0,
            duration: 1,
            monthKey: startMonth.key,
            monthIndex: startMonth.index,
            recurringAmount: round2(importe / mesesCount),
            recurringDuration: mesesCount,
          })];
        }
      }
      const month = months[objetivoIndex];
      return [withId("", { amount: importe, duration: 1, monthKey: month.key, monthIndex: month.index })];
    }
    case "imprevisto": {
      const startIndex = escenarioMonthIndex(params.mes);
      if (startIndex < 0) return [];
      const importe = round2(Number(params.importe || 0));
      const recurrenciaMeses = params.recurrenciaMeses;
      if (recurrenciaMeses === undefined || recurrenciaMeses === null) {
        const month = months[startIndex];
        return [withId("", { amount: importe, duration: 1, monthKey: month.key, monthIndex: month.index })];
      }
      const paso = Math.max(1, Math.floor(Number(recurrenciaMeses)));
      const entries = [];
      for (let index = startIndex, occurrence = 0; index < months.length; index += paso, occurrence += 1) {
        const month = months[index];
        entries.push(withId(`:${occurrence}`, { amount: importe, duration: 1, monthKey: month.key, monthIndex: month.index }));
      }
      return entries;
    }
    case "propio": {
      const startIndex = escenarioMonthIndex(params.mes);
      if (startIndex < 0) return [];
      const month = months[startIndex];
      const extra = { monthKey: month.key, monthIndex: month.index, amount: 0, duration: 1 };
      if (params.importe !== undefined) extra.amount = round2(Number(params.importe));
      if (params.mensualidad !== undefined && params.plazo !== undefined) {
        extra.recurringAmount = round2(Number(params.mensualidad));
        extra.recurringDuration = Math.max(1, Math.floor(Number(params.plazo)));
      }
      return [withId("", extra)];
    }
    case "deuda_nueva": {
      const startIndex = escenarioMonthIndex(params.mes);
      if (startIndex < 0) return [];
      const month = months[startIndex];
      const plazo = Math.max(1, Math.floor(Number(params.plazo || 1)));
      return [withId("", {
        amount: round2(-Number(params.principal || 0)),
        duration: 1,
        monthKey: month.key,
        monthIndex: month.index,
        recurringAmount: round2(Number(params.cuota || 0)),
        recurringDuration: plazo,
        recurringStartOffset: 1,
      })];
    }
    case "prestamo_familiar": {
      const startIndex = escenarioMonthIndex(params.mes);
      if (startIndex < 0) return [];
      const month = months[startIndex];
      const sale = params.direccion === "prestamos";
      const importe = round2(Number(params.importe || 0));
      const entries = [withId(":inicial", { amount: sale ? importe : -importe, duration: 1, monthKey: month.key, monthIndex: month.index })];
      if (params.devolucionMensual !== undefined && params.meses !== undefined) {
        const devolucion = round2(Number(params.devolucionMensual));
        const meses = Math.max(1, Math.floor(Number(params.meses)));
        entries.push(withId(":devolucion", {
          amount: 0,
          duration: 1,
          monthKey: month.key,
          monthIndex: month.index,
          recurringAmount: sale ? -devolucion : devolucion,
          recurringDuration: meses,
          recurringStartOffset: 1,
        }));
      }
      return entries;
    }
    default:
      return [];
  }
}

function syncProjectsFromEscenario(entry) {
  if (!entry) return false;
  const existingIds = new Set(projects.map((item) => item.id));
  let changed = false;
  (entry.decisiones || []).forEach((decision) => {
    landScenarioDecisionAsProjects(decision, entry).forEach((project) => {
      if (existingIds.has(project.id)) return;
      projects.push(project);
      existingIds.add(project.id);
      changed = true;
    });
  });
  return changed;
}


// Mismo espíritu que landScenarioDecisionAsProjects, para cambio_ingreso/cambio_gasto: no hay
// ningún array de ingresos/gastos editable por decisión en el dominio existente, así que aterriza
// como líneas nuevas y aditivas de `customPlanningRows` (mismo shape que ya usa
// handleVisualAddRow) en vez de intentar resolver y sobrescribir una fila concreta del
// presupuesto — un ajuste declarado, no una edición silenciosa de otra partida.
function landScenarioDecisionAsPlanningRows(decision, entry) {
  if (!decision || (decision.tipo !== "cambio_ingreso" && decision.tipo !== "cambio_gasto")) return [];
  const params = decision.params || {};
  const months = forecastMonths();
  const startIndex = escenarioMonthIndex(params.mesInicio);
  if (startIndex < 0) return [];
  const declaredEndIndex = params.mesFin ? escenarioMonthIndex(params.mesFin) : months.length - 1;
  const endIndex = declaredEndIndex < 0 ? months.length - 1 : declaredEndIndex;
  const kind = decision.tipo === "cambio_ingreso" ? "income" : "expense";
  const rows = [];
  for (let index = startIndex; index <= endIndex && index < months.length; index += 1) {
    const month = months[index];
    let plannedValue;
    if (decision.tipo === "cambio_ingreso" || params.deltaMensual !== undefined) {
      plannedValue = round2(Number(params.deltaMensual || 0));
    } else {
      const coreSpend = Number(lastSimulation?.[index]?.coreSpend || 0);
      plannedValue = round2(coreSpend * Number(params.deltaPct || 0));
    }
    rows.push({
      id: `escenario-row:${entry.id}:${decision.id}`,
      custom: true,
      kind,
      sectionName: "Escenarios",
      label: decision.titulo || "Ajuste de Escenarios",
      monthKey: month.key,
      plannedValue,
      source: "escenario",
      escenarioSavedId: entry.id,
      escenarioDecisionId: decision.id,
    });
  }
  return rows;
}

function syncPlanningRowsFromEscenario(entry) {
  if (!entry) return false;
  const existingKeys = new Set(
    customPlanningRows
      .filter((row) => row.source === "escenario")
      .map((row) => `${row.escenarioSavedId}|${row.escenarioDecisionId}|${row.monthKey}`),
  );
  let changed = false;
  (entry.decisiones || []).forEach((decision) => {
    landScenarioDecisionAsPlanningRows(decision, entry).forEach((row) => {
      const key = `${row.escenarioSavedId}|${row.escenarioDecisionId}|${row.monthKey}`;
      if (existingKeys.has(key)) return;
      customPlanningRows.push(row);
      existingKeys.add(key);
      changed = true;
    });
  });
  return changed;
}


function handleCierrePropuestoConfirm(id) {
  const previous = loadEscenarioMotorSaved();
  const demoted = previous.filter((entry) => entry.id !== id && (entry.estado === "aplicado" || entry.estado === "vigente"));
  const promoted = previous.find((entry) => entry.id === id) || null;
  const list = previous.map((entry) => {
    if (entry.id === id) return { ...entry, estado: "vigente" };
    if (entry.estado === "aplicado" || entry.estado === "vigente") return { ...entry, estado: "guardado" };
    return entry;
  });
  saveEscenarioMotorSavedList(list);
  let liquidationsChanged = false;
  let projectsChanged = false;
  let planningRowsChanged = false;
  demoted.forEach((entry) => {
    if (retractDebtLiquidationsFromEscenario(entry.id)) liquidationsChanged = true;
    if (retractProjectsFromEscenario(entry.id)) projectsChanged = true;
    if (retractPlanningRowsFromEscenario(entry.id)) planningRowsChanged = true;
  });
  if (promoted) {
    if (syncDebtLiquidationsFromEscenario(promoted)) liquidationsChanged = true;
    if (syncProjectsFromEscenario(promoted)) projectsChanged = true;
    if (syncPlanningRowsFromEscenario(promoted)) planningRowsChanged = true;
  }
  if (liquidationsChanged) saveDebtLiquidations();
  if (projectsChanged) saveProjects();
  if (planningRowsChanged) saveCustomPlanningRows();
  renderCierre();
}

function handleCierrePropuestoDiscard(id) {
  const list = loadEscenarioMotorSaved().map((entry) => (entry.id === id ? { ...entry, estado: "guardado" } : entry));
  saveEscenarioMotorSavedList(list);
  renderCierre();
}

function handleCierreSobresOriginChange(rowKey, value) {
  if (!rowKey) return;
  if (value) cierreSobresChoices[rowKey] = value;
  else delete cierreSobresChoices[rowKey];
  renderCierre();
}

// P-16: elección de destino de un sobre positivo — «arrastra» es el valor por defecto (equivalente
// a no tener ninguna elección guardada), así que solo se guarda una elección real cuando apunta a un
// objetivo.
function handleCierreSobresDestinoChange(rowKey, value) {
  if (!rowKey) return;
  if (value && value !== "arrastra") cierreSobresChoices[rowKey] = value;
  else delete cierreSobresChoices[rowKey];
  renderCierre();
}

// detallada por movimiento). Los IDs de las tareas ya son estables — `E11bInbox.reconciliationTasks`
// los construye a partir del propio dato (`classify-${id}`, no de su posición en la lista).
// Decisión del hogar del 29/10/2026: firmar un mes solo depende de ese mes. Con el historial entero, el primer cierre
// real pedía clasificar cientos de movimientos antiguos. Lo de otros meses se cuenta aparte y no bloquea; el descuadre
// del capital de deuda no tiene mes (se deriva en vivo) y sigue bloqueando.
function cierreTaskSourcesByMonth(sources, entries, monthKey) {
  const entryMonth = new Map((entries || []).map((entry) => [entry.id, entry.monthKey]));
  const split = (list, monthOf) => {
    const items = list || [];
    return [items.filter((item) => monthOf(item) === monthKey), items.filter((item) => monthOf(item) !== monthKey)];
  };
  const [unclassifiedMes, unclassifiedOtros] = split(sources.unclassified, (entry) => entry.monthKey);
  const [differencesMes, differencesOtros] = split(sources.differences, (line) => line.monthKey);
  const [gapsMes, gapsOtros] = split(sources.balanceGaps, (gap) => entryMonth.get(gap.currentId));
  return {
    mes: { unclassified: unclassifiedMes, differences: differencesMes, balanceGaps: gapsMes, debtCapitalMismatches: sources.debtCapitalMismatches || [] },
    otros: { unclassified: unclassifiedOtros, differences: differencesOtros, balanceGaps: gapsOtros, debtCapitalMismatches: [] },
  };
}

// Decisión del hogar del 29/10/2026 (ensayo del cierre): la diferencia entre banco y real solo se compara en las partidas que
// tienen movimientos del extracto ese mes. Un real anotado a mano sin banco detrás (efectivo, otra cuenta, una tarjeta sin
// extracto) no tiene con qué cuadrar: antes bloqueaba la firma y solo se quitaba borrando el real.
function cierreBankActualDifferences(lines, entries) {
  const conBanco = new Set((entries || [])
    .filter((entry) => !entry.duplicateOf && entry.mapping?.status === "classified")
    .map((entry) => `${entry.monthKey}|${entry.kind}|${entry.mapping.rowKey}`));
  return (lines || []).filter((line) => Math.abs(Number(line.delta || 0)) > 0.02 && conBanco.has(`${line.monthKey}|${line.kind}|${line.rowKey}`));
}

function cierreOtrosMesesHtml(taskCount, unclassifiedCount, monthLabel) {
  if (!taskCount) return "";
  const formatCount = (value) => Number(value).toLocaleString("es-ES", { useGrouping: "always" }); // 1.831, no 1831 (es-ES no agrupa 4 cifras)
  const tareas = `${formatCount(taskCount)} ${taskCount === 1 ? "tarea" : "tareas"} de otros meses`;
  const movimientos = unclassifiedCount ? ` (${formatCount(unclassifiedCount)} ${unclassifiedCount === 1 ? "movimiento sin clasificar" : "movimientos sin clasificar"})` : "";
  return `Además hay ${escapeHtml(tareas)}${escapeHtml(movimientos)}: no impiden firmar ${escapeHtml(monthLabel)}. Se pueden ir resolviendo cuando queráis en <a href="#movements">Movimientos</a>, donde clasificar un concepto crea una regla para todos sus movimientos.`;
}

function cierreCountersHtml(accountRows, tasks, unclassifiedCount) {
  const closedCount = monthClosures.filter((op) => op.status === "closed").length;
  return [
    ["Cuentas descuadradas", String(accountRows.filter((row) => row.status === "descuadra").length)],
    ["Tareas pendientes", String(tasks.length)],
    ["Movimientos sin clasificar", String(unclassifiedCount)],
    ["Meses cerrados", String(closedCount)],
  ]
    .map(([label, value]) => `<div class="e19-kpi"><span class="e19-kpi-label">${escapeHtml(label)}</span><span class="e19-kpi-value">${escapeHtml(value)}</span></div>`)
    .join("");
}


function cierreVersionsHtml(rows) {
  if (!rows.length) return `<p class="e19-kpi-note">Todavía no hay ninguna versión firmada.</p>`;
  const estadoBadge = { closed: "e19-badge-success", reopened: "e19-badge-warning" };
  const estadoLabel = { closed: "Cerrado", reopened: "Reabierto" };
  return `<div class="table-wrap"><table class="e19-table cierre-versions-table">
    <thead><tr><th>Fecha</th><th>Mes</th><th>Autor</th><th>Resumen</th><th>Estado</th></tr></thead>
    <tbody>${rows
      .map(
        (row) => `<tr class="${row.vigente ? "is-vigente" : ""}">
          <td>${escapeHtml(row.fecha ? formatIsoDate(row.fecha.slice(0, 10)) : "—")}</td>
          <td>${escapeHtml(ledgerMonthLabel(row.monthKey))}</td>
          <td>${escapeHtml(row.autor)}</td>
          <td>${escapeHtml(row.resumen)}${row.vigente ? ` <span class="e19-badge e19-badge-neutral">Vigente</span>` : ""}</td>
          <td><span class="e19-badge ${estadoBadge[row.estado] || "e19-badge-neutral"}">${estadoLabel[row.estado] || row.estado}</span></td>
        </tr>`
      )
      .join("")}</tbody>
  </table></div>`;
}


function cierreAprendizajeHtml() {
  const history = loadCierreAprendizajeHistory();
  if (!history.length) {
    return `<p class="e19-kpi-note">Todavía no hay ningún cierre firmado con reales que resumir aquí. Se llena solo, un mes cada vez que se firma.</p>`;
  }
  const threshold = partidaDeviationThreshold();
  const reopened = cierreMonthsCurrentlyReopened();
  const rowsHtml = history
    .map((row) => {
      const badge = !threshold
        ? "—"
        : `<span class="e19-badge ${row.deviationPct <= threshold ? "e19-badge-success" : "e19-badge-danger"}">${row.deviationPct <= threshold ? "Acertó" : "Se desvió"}</span>`;
      const reopenedNote = reopened.has(row.monthKey) ? ` <span class="e19-badge e19-badge-warning">Reabierto desde entonces</span>` : "";
      return `<tr>
        <td>${escapeHtml(row.label)}${reopenedNote}</td>
        <td>${money(row.plannedTotal, true)}</td>
        <td>${money(row.realTotal, true)}</td>
        <td>${row.deviationPct === Infinity ? "—" : `${row.deviationPct.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`}</td>
        <td>${badge}</td>
      </tr>`;
    })
    .join("");
  return `<div class="table-wrap"><table class="e19-table cierre-aprendizaje-table">
    <thead><tr><th>Mes</th><th>Previsto</th><th>Real</th><th>Desviación</th><th>Veredicto</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table></div>
  <p class="e19-kpi-note">Un registro por mes firmado, no una corrección automática: ninguna previsión futura cambia sola a partir de esta tabla.</p>`;
}

// C-12: "PDF firmado de una página con el estado de las cuentas, las tareas resueltas, los
// asientos de sobres y la versión [...] CSV con los mismos datos en filas [...] Los dos llevan la
// misma fecha y el mismo identificador de versión." Con Sobres (Fase 6) desactivado, o si el cierre
// es anterior a que existiera, no hay asientos que listar y se dice explícitamente en vez de en
// silencio. "Tareas resueltas" se representa como el recuento de diferencias abiertas en el momento
// de la descarga (0 si el mes ya se firmó): no existe un registro histórico de qué tarea concreta
// se resolvió cuándo, así que no se inventa uno.
function cierreEvidenceRows(accountRows, tasks, closure, currentMonthKey) {
  const version = closure ? { id: closure.id, fecha: closure.closedAt || closure.occurredAt || "", autor: closure.author || "Sin identificar", motivo: closure.reason || "" } : null;
  return {
    monthKey: currentMonthKey,
    monthLabel: ledgerMonthLabel(currentMonthKey),
    version,
    accounts: accountRows.map((row) => ({ label: row.label, declarado: row.declared, calculado: row.calculated, diferencia: row.diff, estado: row.status })),
    diferenciasAbiertas: tasks.length,
    envelopeSettlements: Array.isArray(closure?.envelopeSettlements) ? closure.envelopeSettlements : [],
  };
}

function cierreEvidenceCsvContent(evidence) {
  const header = ["Sección", "Cuenta", "Declarado", "Calculado", "Diferencia", "Estado", "Versión", "Fecha", "Autor", "Motivo"];
  const versionCols = [evidence.version?.id || "", evidence.version?.fecha ? evidence.version.fecha.slice(0, 10) : "", evidence.version?.autor || "", evidence.version?.motivo || ""];
  const lines = evidence.accounts.map((row) =>
    ["Cuentas", row.label, row.declarado, row.calculado ?? "", row.diferencia ?? "", row.estado, ...versionCols].map(csvValue).join(";")
  );
  lines.push(["Diferencias", `${evidence.diferenciasAbiertas} ${evidence.diferenciasAbiertas === 1 ? "abierta" : "abiertas"} en el momento de la descarga`, "", "", "", "", ...versionCols].map(csvValue).join(";"));
  if (evidence.envelopeSettlements.length) {
    evidence.envelopeSettlements.forEach((item) => {
      const destinoTexto = item.saldo >= 0 ? (item.destino === "arrastra" ? "Arrastra al mes siguiente" : item.destino || "") : item.origen || "";
      lines.push(["Sobres", item.label, item.saldo, "", "", destinoTexto, ...versionCols].map(csvValue).join(";"));
    });
  } else {
    lines.push(["Sobres", sobresEnabled() ? "Sin sobres liquidados en este cierre" : "Fase 6 desactivada: sin asientos que exportar", "", "", "", "", ...versionCols].map(csvValue).join(";"));
  }
  return `﻿${[header.map(csvValue).join(";"), ...lines].join("\r\n")}`;
}

function cierreEvidencePrintHtml(evidence) {
  const statusLabel = { cuadra: "Cuadra", descuadra: "Descuadra", "sin-conciliar": "Sin conciliar" };
  const sobresRowsHtml = evidence.envelopeSettlements.length
    ? `<table>
        <thead><tr><th>Sobre</th><th>Saldo</th><th>Destino / origen</th></tr></thead>
        <tbody>${evidence.envelopeSettlements
          .map((item) => `<tr><td>${escapeHtml(item.label)}</td><td>${money(item.saldo, true)}</td><td>${escapeHtml(item.saldo >= 0 ? (item.destino === "arrastra" ? "Arrastra al mes siguiente" : item.destino || "") : item.origen || "")}</td></tr>`)
          .join("")}</tbody>
      </table>`
    : `<p>Sobres: ${sobresEnabled() ? "sin sobres liquidados en este cierre" : "Fase 6 desactivada, sin asientos que archivar"}.</p>`;
  return `<h1>Cierre de ${escapeHtml(evidence.monthLabel)}</h1>
    <p>${evidence.version ? `Versión ${escapeHtml(evidence.version.id)} · firmado el ${escapeHtml(formatIsoDate((evidence.version.fecha || "").slice(0, 10)))} · ${escapeHtml(evidence.version.autor)} · ${escapeHtml(evidence.version.motivo)}` : "Mes todavía sin firmar en el momento de esta descarga."}</p>
    <table>
      <thead><tr><th>Cuenta</th><th>Declarado</th><th>Calculado</th><th>Diferencia</th><th>Estado</th></tr></thead>
      <tbody>${evidence.accounts
        .map((row) => `<tr><td>${escapeHtml(row.label)}</td><td>${money(row.declarado, true)}</td><td>${row.calculado === null ? "—" : money(row.calculado, true)}</td><td>${row.diferencia === null ? "—" : money(row.diferencia, true)}</td><td>${statusLabel[row.estado] || row.estado}</td></tr>`)
        .join("")}</tbody>
    </table>
    <p>Diferencias abiertas en el momento de la descarga: ${evidence.diferenciasAbiertas}.</p>
    ${sobresRowsHtml}`;
}

function downloadCierreEvidenceCsv(evidence) {
  const blob = new Blob([cierreEvidenceCsvContent(evidence)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `cierre-${evidence.monthKey}${evidence.version ? `-${evidence.version.id}` : ""}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function handleCierreDownloadEvidence(kind, accountRows, tasks, closure, currentMonthKey) {
  const evidence = cierreEvidenceRows(accountRows, tasks, closure, currentMonthKey);
  if (kind === "csv") {
    downloadCierreEvidenceCsv(evidence);
    return;
  }
  const container = qs("cierrePrintEvidence");
  if (!container) return;
  container.innerHTML = cierreEvidencePrintHtml(evidence);
  document.body.classList.add("is-printing-cierre-evidence");
  window.print();
  document.body.classList.remove("is-printing-cierre-evidence");
}

// Cierre histórico (15/12/2026, petición del hogar; solo con ?v3=1, D-N87): «dejar los meses anteriores cerrados, asumiendo los datos que ya existen como ciertos».
// Solo FIRMA cada mes (congela sus reales, que no cambian ningún saldo) con el motivo «Histórico aceptado como cierto». NO guarda lo que un cierre normal sí: saldos de
// cierre, foto de patrimonio, carta del mes, foto de deuda, valoraciones, aprendizaje ni supuestos de previsión (saldrían con los datos de HOY y la fecha de un mes viejo).
// Alcance: los meses sin firmar ANTERIORES al primer mes que el hogar firmó de verdad. Un cierre por mes (la RPC es por mes); si se corta, se retoma por el siguiente.
const CIERRE_HISTORICO_MOTIVO = "Histórico aceptado como cierto";
const cierreHistoricoActivo = () => document.documentElement?.dataset?.v3 === "1";

function cierreHistoricoElegibles(target) {
  const firmados = (typeof monthClosures === "undefined" ? [] : monthClosures).filter((item) => item.status === "closed" && !String(item.reason || "").startsWith(CIERRE_HISTORICO_MOTIVO)).map((item) => item.monthKey).sort();
  if (!firmados.length) return [];
  return (target.pending || []).filter((key) => key < firmados[0] && !isSignedClosedMonthKey(key)).sort();
}

function cierreHistoricoHtml(target) {
  if (!cierreHistoricoActivo()) return "";
  const meses = cierreHistoricoElegibles(target);
  if (!meses.length) return "";
  attachCierreHistorico();
  return `<p class="e19-kpi-note" data-cierre-historico-nota><button type="button" class="e19-btn e19-btn-secondary" data-cierre-historico="${escapeHtml(meses.join(","))}">Cerrar como histórico los ${meses.length} meses anteriores (${escapeHtml(ledgerMonthLabel(meses[0]))} – ${escapeHtml(ledgerMonthLabel(meses[meses.length - 1]))})</button> Solo congela sus reales tal como están: no guarda saldos, patrimonio ni cartas de esos meses.</p>`;
}

async function cierreHistoricoCerrar(meses) {
  const status = qs("monthCloseStatus");
  const say = (text) => { if (status) status.textContent = text; announceStatus?.(text); };
  if (!remoteUser || !supabaseClient || !remoteHeadKnown || !remoteHeadSnapshotId) { say("Inicia sesión y sincroniza una versión antes de cerrar meses."); return; }
  const lista = (meses || []).filter((key) => /^\d{4}-\d{2}$/.test(key) && !isSignedClosedMonthKey(key));
  if (!lista.length) { say("No queda ningún mes anterior sin firmar."); return; }
  const primera = await requestOperationConfirmation({
    title: `Cerrar ${lista.length} meses como histórico`,
    message: `Se firmará cada mes de ${ledgerMonthLabel(lista[0])} a ${ledgerMonthLabel(lista[lista.length - 1])} con sus reales tal como están hoy, aunque haya movimientos sin clasificar o diferencias con el banco. No cambia ningún saldo. No se guardarán saldos, patrimonio ni cartas de esos meses. Cada mes crea una versión en la nube y se reabre de uno en uno.`,
    defaultReason: CIERRE_HISTORICO_MOTIVO,
    confirmLabel: "Seguir",
  });
  if (!primera.reason) return;
  const segunda = await requestOperationConfirmation({ title: "Última confirmación", message: `¿Firmar ya los ${lista.length} meses? Son ${lista.length} cierres seguidos en la nube.`, defaultReason: primera.reason, confirmLabel: `Firmar ${lista.length} meses` });
  if (!segunda.reason) return;
  const motivo = String(segunda.reason).startsWith(CIERRE_HISTORICO_MOTIVO) ? String(segunda.reason).trim() : `${CIERRE_HISTORICO_MOTIVO} · ${String(segunda.reason).trim()}`;
  const closeAdapter = window.FinanceCanonicalMonthClose;
  const store = window.FinanceCanonicalSupabaseStore;
  let hechos = 0;
  try {
    for (const month of lista) {
      if (isSignedClosedMonthKey(month)) continue;
      const closedAt = new Date().toISOString();
      const closureId = store.createUuid(`month-close-${month}`);
      const nextPayload = closeAdapter.closeMonth(appStatePayload(), month, { id: closureId, closedAt, reason: motivo, author: remoteUser?.email || "", envelopeSettlements: [] });
      const cloudPayload = store.cloudState(nextPayload);
      const newSnapshotId = store.createUuid("month-close-snapshot");
      say(`Cerrando ${ledgerMonthLabel(month)} (${hechos + 1} de ${lista.length})…`);
      const result = await supabaseClient.rpc("close_finance_month", {
        p_source_key: sourceStateKey(), p_month_key: month, p_expected_head_snapshot_id: remoteHeadSnapshotId,
        p_new_snapshot_id: newSnapshotId, p_new_sync_id: store.createUuid("month-close-sync"), p_closure_id: closureId,
        p_fingerprint: store.fingerprintPayload(cloudPayload), p_state: cloudPayload, p_reason: motivo,
      });
      if (result.error) throw result.error;
      monthClosures = nextPayload.monthClosures;
      remoteHeadSnapshotId = newSnapshotId;
      ensureRemoteSaveQueue().acknowledge(closedAt);
      hechos += 1;
    }
    say(`${hechos} ${hechos === 1 ? "mes cerrado" : "meses cerrados"} como histórico.`);
  } catch (error) {
    say(`Se cerraron ${hechos} de ${lista.length}; se paró en ${ledgerMonthLabel(lista[hechos] || lista[0])}: ${error.message}. Los ya firmados se quedan; pulsa de nuevo para seguir.`);
  }
  saveLocalSnapshot();
  if (qs("cierreSteps")) renderCierre();
}

function attachCierreHistorico() {
  if (typeof document === "undefined" || document.__cierreHistoricoAttached) return;
  document.__cierreHistoricoAttached = true;
  document.addEventListener("click", (event) => {
    const boton = event.target?.closest?.("[data-cierre-historico]");
    if (boton) cierreHistoricoCerrar(String(boton.dataset.cierreHistorico || "").split(","));
  });
}

// WP-09 (C2): del día 1 al 3 se cierra el mes que acaba; el resto del mes, el mes en curso. La otra opción
// se ofrece con un botón mientras no esté firmada. El mes elegido vive en `closeTargetChoice` (app.js).
function cierreTargetHtml(target) {
  const label = ledgerMonthLabel(target.monthKey);
  const other = target.alternative
    ? ` <button type="button" class="e19-btn e19-btn-secondary" id="cierreTargetSwitch" data-month="${escapeHtml(target.alternative)}">Cerrar ${escapeHtml(ledgerMonthLabel(target.alternative))} en su lugar</button>`
    : "";
  // CIE-01 (26/11/2026): los meses atrasados sin firmar, el más antiguo primero; se cierran con los saldos de su extracto.
  const atrasados = (target.pending || []).filter((key) => key !== target.monthKey);
  const pending = atrasados.length
    ? `<span class="cierre-atrasados"> Sin firmar de antes: ${atrasados.map((key) => `<button type="button" class="e19-btn e19-btn-secondary" data-cierre-mes-atrasado="${escapeHtml(key)}">Cerrar ${escapeHtml(ledgerMonthLabel(key))}</button>`).join(" ")}</span>`
    : "";
  const historico = cierreHistoricoHtml(target);
  if (isSignedClosedMonthKey(target.monthKey)) return `Mes cerrado: <strong>${escapeHtml(label)}</strong>.${other}${pending}${historico}`;
  return `Mes que se cierra: <strong>${escapeHtml(label)}</strong> (${escapeHtml(target.reason)}).${other}${pending}${historico}`;
}

// CIE-01: los saldos de cierre de un mes atrasado, del extracto (el saldo tras el último movimiento del banco de ese mes en cada
// cuenta), nunca los de hoy. Lo que falte, se dice al firmar; el efectivo no tiene extracto y no se guarda para un mes atrasado.
function cierreSaldosMesAtrasado(monthKey, closedAt = "") {
  const engine = window.FinanceCanonicalMonthCloseBalances;
  if (!engine?.balancesAtMonthEnd) return null;
  const snapshot = typeof refreshCanonicalLedger === "function" ? refreshCanonicalLedger("cierre-saldos-atrasado") : null;
  const saldos = engine.balancesAtMonthEnd({ monthKey, entries: snapshot?.entries || [] });
  if (!Object.keys(saldos.accounts).length || !saldos.date) return null;
  try {
    const entry = engine.buildEntry({ monthKey, accounts: saldos.accounts, date: saldos.date, mode: "manual", closedAt });
    return { ...entry, late: true, missing: saldos.missing, ambiguous: saldos.ambiguous, dates: saldos.dates };
  } catch {
    return null;
  }
}
globalThis.cierreSaldosMesAtrasado = cierreSaldosMesAtrasado;

// CIE-01: las filas de cuentas de un mes atrasado. El saldo de cierre es el del extracto (no hay otro que comparar), así que una cuenta
// con saldo ese mes queda conciliada y una sin movimientos con saldo, «sin conciliar» y sin cifra (no la de hoy).
function cierreCuentasMesAtrasado(monthKey) {
  const entry = cierreSaldosMesAtrasado(monthKey);
  return Object.entries(CIERRE_ACCOUNT_LABELS).map(([accountId, label]) => {
    const value = entry?.accounts?.[accountId];
    if (value === undefined) return { id: accountId, label, declared: null, calculated: null, diff: null, status: "sin-conciliar", latestDate: null };
    return { id: accountId, label, declared: value, calculated: value, diff: 0, status: "cuadra", latestDate: entry.dates?.[accountId] || entry.date };
  });
}

function handleCierreTargetSwitch(monthKey) {
  closeTargetChoice = { monthKey: monthKey || "", day: isoLocalDate(new Date()) };
  // Las elecciones de origen/destino de los sobres son de un mes concreto: no pasan al otro.
  cierreSobresChoices = {};
  cierreActiveStep = 1;
  renderCierre();
}

// WP-09: saldos de un cierre (los que se guardarán al firmar o los ya guardados) y su cuadre con el
// cierre anterior: «saldo anterior + movimientos = saldo de cierre». Avisa, no bloquea.
const CIERRE_BALANCE_ACCOUNT_LABELS = { caixabank: "CaixaBank", mediolanum: "Mediolanum", efectivo: "Efectivo" };
const CIERRE_CONTINUITY_TEXT = {
  "sin-cierre-anterior": "sin cierre anterior con saldo: se podrá cuadrar a partir del próximo",
  calculado: "saldos calculados por la app: no se cuadran",
  "sin-movimientos": "sin movimientos importados entre los dos saldos: no se puede cuadrar",
  "fechas-invertidas": "la fecha de estos saldos no es posterior a la del cierre anterior: actualízalos antes de firmar",
};

function cierreBalancesHtml(entry, entries, monthKey) {
  const engine = window.FinanceCanonicalMonthCloseBalances;
  if (!engine) return "";
  const atrasado = monthKey < engine.previousMonthKey(isoLocalDate(new Date()).slice(0, 7));
  if (!entry && atrasado) return `<p class="e19-kpi-note is-warn">No hay ningún movimiento con saldo en el extracto de ${escapeHtml(ledgerMonthLabel(monthKey))}: el cierre se firmará sin saldos (no se usan los de hoy). Importad el extracto de ese mes antes de firmar.</p>`;
  if (!entry) return `<p class="e19-kpi-note is-warn">No hay saldos con fecha válida: el cierre se firmará sin saldos. Actualízalos en Registrar antes de firmar.</p>`;
  const accounts = Object.entries(entry.accounts).map(([id, value]) => `${escapeHtml(CIERRE_BALANCE_ACCOUNT_LABELS[id] || id)} ${money(value, true)}`).join(" · ");
  const previous = engine.previousEntry(loadMonthCloseBalances(), monthKey);
  const rows = engine.continuity({ previous, current: entry, transactions: entries || [] }).map((row) => {
    const label = escapeHtml(CIERRE_BALANCE_ACCOUNT_LABELS[row.accountId] || row.accountId);
    if (row.status === "cuadra") return `<li>${label}: cuadra con el cierre anterior (${row.count} movimientos).</li>`;
    if (row.status === "descuadra") return `<li class="is-warn">${label}: no cuadra con el cierre anterior por ${money(Math.abs(row.diff), true)} (saldo anterior + ${row.count} movimientos = ${money(row.expected, true)}). Revisa si falta importar algún movimiento.</li>`;
    return `<li>${label}: ${escapeHtml(CIERRE_CONTINUITY_TEXT[row.status] || row.status)}.</li>`;
  }).join("");
  const warn = entry.mode === "auto" || entry.offsetDays !== 0;
  const sentence = engine.describeDate(entry);
  // CIE-01: en un mes atrasado los saldos son los del extracto; se dice de dónde salen y qué falta.
  const tarde = entry.late
    ? `<p class="e19-kpi-note" data-cierre-saldos-atrasado>Mes atrasado: los saldos salen del extracto de ${escapeHtml(ledgerMonthLabel(monthKey))} (el saldo tras su último movimiento), no de los de hoy.${(entry.missing || []).length ? ` <strong>Falta el de ${escapeHtml(entry.missing.map((id) => CIERRE_BALANCE_ACCOUNT_LABELS[id] || id).join(" y "))}</strong>: sin movimientos con saldo ese mes, se firmará sin él.` : ""}${(entry.ambiguous || []).length ? ` El último día de ${escapeHtml(entry.ambiguous.map((id) => CIERRE_BALANCE_ACCOUNT_LABELS[id] || id).join(" y "))} no encadena sus saldos: comprobad el de cierre.` : ""}</p>`
    : "";
  return `${tarde}<p class="e19-kpi-note${warn ? " is-warn" : ""}">${escapeHtml(sentence.charAt(0).toUpperCase() + sentence.slice(1))}: ${accounts}.</p>${rows ? `<ul class="cierre-effects-list">${rows}</ul>` : ""}`;
}

function renderCierre() {
  if (!window.FinanceCanonicalLedger) return;
  const snapshot = refreshCanonicalLedger("cierre-view");
  if (!snapshot) return;
  const entries = snapshot.entries || [];
  const checks = snapshot.balanceChecks || [];
  const lines = snapshot.reconciliation?.lines || [];
  const target = closeTargetInfo();
  const currentMonthKey = target.monthKey;
  const currentClosure = isSignedClosedMonthKey(currentMonthKey)
    ? window.FinanceCanonicalE5?.latestMonthOperation({ monthClosures }, currentMonthKey)
    : null;
  const targetEl = qs("cierreTarget");
  if (targetEl) targetEl.innerHTML = cierreTargetHtml(target);
  // WP-15: aviso no bloqueante si la cartera lleva más de 35 días sin valorarse (canonical-portfolio-valuation.js).
  const valuationNote = qs("cierreValoracionAviso");
  if (valuationNote) {
    const note = window.FinanceCanonicalPortfolioValuation && window.FinanceCanonicalPortfolio ? window.FinanceCanonicalPortfolioValuation.closeNote(valuationPositions(), isoLocalDate(new Date())) : "";
    valuationNote.textContent = note;
    valuationNote.hidden = !note;
  }

  // Guía del cierre (cierre-guia-ui.js); con el cierre nuevo (C3), plegada en una línea.
  globalThis.renderCierreGuia?.(currentMonthKey, { signed: Boolean(currentClosure), today: isoLocalDate(new Date()), compacta: !currentClosure && Boolean(globalThis.cierreV2Activo?.()) });
  globalThis.renderCartaMes?.(window.FinanceCanonicalMonthLetter, currentMonthKey, Boolean(currentClosure)); // WP-29 (carta-mes-ui.js)
  globalThis.renderAnyoPaginaEntrada?.(window.FinanceCanonicalAnyoResumen, currentMonthKey); // N13 (anyo-pagina-ui.js): «2026 en una página», en diciembre y enero
  globalThis.renderPlanBAviso?.(window.FinanceCanonicalContingencyPlan); // WP-38 PR-2 (contingencia-ui.js)
  globalThis.renderSombraAviso?.(window.FinanceCanonicalShadowDebt); // WP-41 PR-2 (sombra-ui.js)
  globalThis.renderPuenteAviso?.(window.FinanceCanonicalForecastBridge); // WP-43 PR-2 (puente-ui.js)
  globalThis.renderCalmaAviso?.(window.FinanceCanonicalCalmCoverage); // WP-44 PR-2 (calma-ui.js)

  const titleEl = qs("cierreTitle");
  const subtitleEl = qs("cierreSubtitle");
  const sobresNote = qs("cierreSobresNote");
  if (sobresNote) {
    sobresNote.textContent = sobresEnabled()
      ? "Sobres activados: el cierre tiene cuatro pasos. La bandera y la regla de cada sobre se editan en Ajustes."
      : "Sobres desactivados: el cierre tiene tres pasos, no cuatro. Se activan en Ajustes.";
  }

  const unclassified = entries.filter((entry) => !entry.duplicateOf && entry.mapping?.status !== "classified");
  const differences = cierreBankActualDifferences(lines, entries);
  const balanceGaps = checks.flatMap((check) => (check.gaps || []).map((gap, index) => ({ ...gap, id: `${check.accountId}-${index}`, accountId: check.accountId })));
  // D-2b: un descuadre de capital de deuda contra el último cierre firmado se registra como una
  // tarea de cierre más — nunca en silencio. Como mucho una entrada, derivada en vivo (C-4).
  const debtCuadre = debtCapitalCuadre();
  const debtCapitalMismatches =
    debtCuadre.status === "descuadra" && !target.late // cerrar tarde un mes atrasado: la deuda de hoy no se compara con la foto de un cierre POSTERIOR (15/12/2026: agosto quedaba bloqueado por la foto de nov)
      ? [{ id: "debt-capital", label: `El capital de deuda no cuadra con el cierre de ${ledgerMonthLabel(debtCuadre.monthKey)}: diferencia de ${money(Math.abs(debtCuadre.diff), true)}` }]
      : [];
  const porMes = cierreTaskSourcesByMonth({ unclassified, differences, balanceGaps, debtCapitalMismatches }, entries, currentMonthKey);
  const tasks = E11bInbox ? E11bInbox.reconciliationTasks(porMes.mes) : [];
  const otherTasks = E11bInbox ? E11bInbox.reconciliationTasks(porMes.otros) : [];
  // CIE-01: en un mes atrasado, las cuentas se comprueban con el extracto a fin de ESE mes, no con los saldos declarados hoy.
  const accountRows = target.late ? cierreCuentasMesAtrasado(currentMonthKey) : cierreAccountReconciliation(entries);
  const countersEl = qs("cierreCounters");
  if (countersEl) countersEl.innerHTML = cierreCountersHtml(accountRows, tasks, porMes.mes.unclassified.length);
  const otrosEl = qs("cierreOtrosMeses");
  if (otrosEl) {
    otrosEl.innerHTML = cierreOtrosMesesHtml(otherTasks.length, porMes.otros.unclassified.length, ledgerMonthLabel(currentMonthKey));
    otrosEl.hidden = !otherTasks.length;
  }

  // C-10: el historial vive fuera del wizard/estado-cerrado — se ve igual en los dos, es la lista
  // completa de versiones, no solo la del mes en curso.
  const versionsEl = qs("cierreVersions");
  if (versionsEl) versionsEl.innerHTML = cierreVersionsHtml(cierreVersionRows(monthClosures));
  // C-12: el contexto que necesitan los botones de descarga se guarda aquí, no se recalcula al
  // pulsar — mismo dato que ya se ve en pantalla en ese momento.
  cierreEvidenceContext = { accountRows, tasks, closure: currentClosure, currentMonthKey };

  // C-13: el historial de aprendizaje es independiente de si el mes en curso está abierto o cerrado
  // — es la lista acumulada de todos los cierres firmados hasta ahora, no solo el de este mes.
  const aprendizajeEl = qs("cierreAprendizaje");
  if (aprendizajeEl) aprendizajeEl.innerHTML = `${cierreAprendizajeHtml()}${globalThis.aciertoMesLineaCierre?.(globalThis.FinanceCanonicalAciertoMes, isoLocalDate(new Date())) || ""}`;
  renderGob13AnnualReview();

  if (currentClosure) {
    globalThis.renderCierreV2?.(null); // rediseño C3: con el mes firmado, la vista de siempre
    if (titleEl) titleEl.textContent = `${ledgerMonthLabel(currentMonthKey)} cerrado`;
    if (subtitleEl) subtitleEl.textContent = "Los reales de este mes están congelados. Reábrelo si necesitas corregir algo.";
    qs("cierreWizard")?.setAttribute("hidden", "");
    qs("cierreClosedState")?.removeAttribute("hidden");
    const closedInfo = qs("cierreClosedInfo");
    if (closedInfo) {
      const savedBalances = loadMonthCloseBalances().months[currentMonthKey];
      closedInfo.innerHTML = `<p><strong>Firmado</strong> el ${formatIsoDate((currentClosure.closedAt || currentClosure.occurredAt || "").slice(0, 10))} · ${escapeHtml(currentClosure.reason || "Sin motivo registrado")}</p>${cierrePorClasificarRecuerdoHtml(currentMonthKey)}${savedBalances ? cierreBalancesHtml(savedBalances, entries, currentMonthKey) : `<p class="e19-kpi-note">Este cierre no tiene saldos guardados (los cierres anteriores a octubre de 2026 no los guardaban).</p>`}`;
    }
    const reopenButton = qs("cierreReopen");
    if (reopenButton) reopenButton.disabled = !remoteUser || !supabaseClient;
    return;
  }
  qs("cierreWizard")?.removeAttribute("hidden");
  qs("cierreClosedState")?.setAttribute("hidden", "");

  if (titleEl) titleEl.textContent = `Cierre de ${ledgerMonthLabel(currentMonthKey)}`;
  if (subtitleEl) subtitleEl.textContent = "Las diferencias se resuelven como tareas: abrir una no corrige nada por sí sola. Al firmar, los reales quedan congelados y se crea una versión nueva.";

  const monthMovementCount = entries.filter((entry) => entry.monthKey === currentMonthKey && !entry.duplicateOf).length;
  // P-15: los sobres del mes en curso solo se calculan con la bandera activa — el resto del tiempo
  // es una lista vacía y el paso 3 ni siquiera existe (cierreStepsStatus ya lo resuelve).
  const currentMonthObj = sobresEnabled() ? cuadroMandosAllMonths().find((item) => item.key === currentMonthKey) : null;
  const sobresRows = currentMonthObj ? cierreSobresRows(currentMonthObj) : [];
  // E-11b: cualquier plan propuesto vivo (no archivado) obliga a pasar por «Revisar plan
  // propuesto» antes de poder firmar — igual de condicional que el paso de Sobres.
  const propuestos = loadEscenarioMotorSaved().filter((entry) => !entry.archived && entry.estado === "propuesto");
  const steps = cierreStepsStatus(accountRows, tasks, sobresRows, propuestos.length > 0);
  const highestUnlocked = steps.filter((item) => item.unlocked).map((item) => item.step).pop() || 1;
  if (cierreActiveStep > highestUnlocked) cierreActiveStep = highestUnlocked;

  const stepsEl = qs("cierreSteps");
  const body = qs("cierreStepBody");
  // Rediseño C3 (views/cierre-v2.js): las tres comprobaciones a la vez y la firma al lado. Si lo pinta, el asistente de siempre no se
  // pinta (un solo #cierreSignButton); con sobres o un plan propuesto por revisar, sigue el de siempre.
  const v2 = globalThis.renderCierreV2?.({
    monthKey: currentMonthKey, accountRows, tasks, unclassified: porMes.mes.unclassified.length, monthMovementCount,
    checks: cierreFirmChecks(accountRows, tasks, monthMovementCount, sobresRows), syncReady: Boolean(remoteUser) && Boolean(supabaseClient),
    extraSteps: sobresEnabled() || propuestos.length > 0,
  });
  if (v2) {
    if (stepsEl) stepsEl.innerHTML = "";
    if (body) body.innerHTML = "";
    return;
  }
  if (stepsEl) stepsEl.innerHTML = cierreStepsHtml(steps, cierreActiveStep);

  const sobresStepEntry = steps.find((item) => item.label === "Liquidar sobres");
  const propuestoStepEntry = steps.find((item) => item.label === "Revisar plan propuesto");
  const firmStep = steps[steps.length - 1].step;
  if (body) {
    if (cierreActiveStep === 1) body.innerHTML = cierreStep1Html(accountRows);
    else if (cierreActiveStep === 2) body.innerHTML = cierrePorClasificarRecuerdoHtml(cierreMesAnterior(currentMonthKey)) + cierreStep2Html(tasks, currentMonthKey);
    else if (sobresStepEntry && cierreActiveStep === sobresStepEntry.step) body.innerHTML = cierreStep3SobresHtml(sobresRows, currentMonthKey);
    else if (propuestoStepEntry && cierreActiveStep === propuestoStepEntry.step) body.innerHTML = cierreStepPropuestoHtml(propuestos);
    else if (cierreActiveStep === firmStep) {
      // N2 (28/11/2026): «Ajustar el mes siguiente con lo aprendido» también en el Cierre de siempre, junto a la firma (no depende de ella).
      const ajuste = typeof ajusteMesEntradaHtml === "function" ? ajusteMesEntradaHtml(currentMonthKey, globalThis.FinanceCanonicalAjusteMes) : "";
      body.innerHTML = cierreStep3Html(accountRows, tasks, monthMovementCount, currentMonthKey, sobresRows) + `<article class="e19-card cierre-balances-card"><h3 class="escenario-motor-panel-title">Saldos que se guardarán</h3>${cierreBalancesHtml(pendingMonthCloseBalances(currentMonthKey), entries, currentMonthKey)}</article>` + (ajuste ? `<article class="e19-card"><h3 class="escenario-motor-panel-title">Ajustar el mes siguiente</h3>${ajuste}</article>` : "");
    }
  }
}

function handleCierreStepSelect(step) {
  cierreActiveStep = step;
  renderCierre();
}

function handleCierreDownload(kind) {
  if (!cierreEvidenceContext) return;
  const { accountRows, tasks, closure, currentMonthKey } = cierreEvidenceContext;
  handleCierreDownloadEvidence(kind, accountRows, tasks, closure, currentMonthKey);
}

// 4/11/2026: el hogar pulsaba «Firmar · 1 sin cumplir» y no pasaba nada (un botón desactivado que parecía activo). Ahora se ve apagado
// y, al tocarlo, dice qué falta y lleva el foco a la primera comprobación sin cumplir; no firma.
function cierreFirmaFaltaTexto(boton = qs("cierreSignButton")) {
  const preparado = boton?.dataset.falta; // el cierre nuevo (views/cierre-v2.js) ya lo trae escrito
  if (preparado) return preparado;
  const faltan = [...document.querySelectorAll("#cierreStepBody .deuda-ruta-check.is-danger")].map((item) => item.textContent.trim()).filter(Boolean);
  const partes = [];
  if (faltan.length) partes.push(`Para firmar falta: ${faltan.join("; ")}.`);
  if (!remoteUser || !supabaseClient) partes.push("Inicia sesión y sincroniza una versión antes de firmar.");
  return partes.join(" ") || "Todavía no se puede firmar este mes.";
}

// 25/11/2026: el cierre de siempre y el nuevo pintan los dos #cierreSignButton y #cierreFirmaFalta. Con `qs()` (el primero del documento),
// si el de siempre (oculto) tenía pintado su paso de firma, «Para firmar falta…» se escribía en el suyo y el hogar no veía nada al tocar
// «Firmar» (salía en la batería, según el orden de pintado). Se usa el botón pulsado y el aviso que va junto a él.
async function handleCierreSign(pulsado = null) {
  const boton = pulsado || qs("cierreSignButton");
  if (boton?.getAttribute("aria-disabled") === "true") {
    const junto = boton.nextElementSibling;
    const aviso = junto?.classList?.contains("cierre-firma-falta") ? junto : qs("cierreFirmaFalta");
    const texto = cierreFirmaFaltaTexto(boton);
    if (aviso) {
      aviso.textContent = texto;
      aviso.hidden = false;
    }
    const primera = document.querySelector("#cierreStepBody .deuda-ruta-check.is-danger, #cierreV2 [data-cierre-v2-falta]");
    primera?.scrollIntoView?.({ block: "center" });
    primera?.focus?.();
    announceStatus(texto);
    return;
  }
  await closeCurrentMonthTransaction();
  const statusEl = qs("cierreStatus");
  if (statusEl) statusEl.textContent = qs("monthCloseStatus")?.textContent || "";
  renderCierre();
}

async function handleCierreReopen() {
  await reopenLatestMonthTransaction({ monthKey: closeTargetMonthKey() });
  const statusEl = qs("cierreStatus");
  if (statusEl) statusEl.textContent = qs("monthCloseStatus")?.textContent || "";
  renderCierre();
}

function renderConciliar() {
  if (!window.FinanceCanonicalLedger) return;
  const snapshot = refreshCanonicalLedger("conciliar-view");
  if (!snapshot) return;
  const quality = snapshot.quality || {};
  const months = snapshot.reconciliation?.months || [];
  const lines = snapshot.reconciliation?.lines || [];
  const entries = snapshot.entries || [];
  const checks = snapshot.balanceChecks || [];
  const differenceTotal = ledgerDifferenceTotal(snapshot);

  const unclassified = entries.filter((entry) => !entry.duplicateOf && entry.mapping?.status !== "classified");
  const differences = lines.filter((line) => Math.abs(Number(line.delta || 0)) > 0.02);
  const balanceGaps = checks.flatMap((check) => (check.gaps || []).map((gap, index) => ({ ...gap, id: `${check.accountId}-${index}`, accountId: check.accountId })));
  const tasks = E11bInbox ? E11bInbox.reconciliationTasks({ unclassified, differences, balanceGaps }) : [];

  const currentMonthKey = openMonthCutoffKey();
  const currentClosure = isClosedMonthKey(currentMonthKey) ? window.FinanceCanonicalE5?.latestMonthOperation({ monthClosures }, currentMonthKey) : null;
  const isClosed = Boolean(currentClosure);

  const titleEl = qs("conciliarTitle");
  if (titleEl) {
    titleEl.textContent = isClosed
      ? `${ledgerMonthLabel(currentMonthKey)} cerrado`
      : tasks.length
      ? `${tasks.length === 1 ? "Falta 1 cosa" : `Faltan ${tasks.length} cosas`} para cerrar ${ledgerMonthLabel(currentMonthKey)}`
      : `Nada pendiente para cerrar ${ledgerMonthLabel(currentMonthKey)}`;
  }
  const subtitleEl = qs("conciliarSubtitle");
  if (subtitleEl) subtitleEl.textContent = `Diferencia total banco vs. real: ${money(differenceTotal, true)}. Abrir una tarea no corrige nada por sí solo.`;

  const kpis = qs("conciliarKpis");
  if (kpis) {
    const gapCount = Number(quality.balanceGapCount || 0);
    kpis.innerHTML = [
      ["Movimientos del banco", String(Number(quality.transactionCount || 0)), ""],
      ["Clasificados", String(Number(quality.classifiedCount || 0)), ""],
      ["Diferencia banco vs. real", money(differenceTotal, true), differenceTotal > 0.02 ? " is-warn" : ""],
      ["Continuidad de saldos", gapCount ? `${gapCount} ${gapCount === 1 ? "salto" : "saltos"}` : "Correcta", gapCount ? " is-warn" : ""],
    ]
      .map(([label, value, tone]) => `<div class="e19-kpi${tone}"><span class="e19-kpi-label">${escapeHtml(label)}</span><span class="e19-kpi-value">${escapeHtml(value)}</span></div>`)
      .join("") + `<div class="e19-kpi${isClosed ? "" : " is-warn"}"><span class="e19-kpi-label">Estado</span><span class="e19-kpi-value">${isClosed ? "Cerrado" : "Abierto"}</span></div>`;
  }

  const taskList = qs("conciliarTasks");
  if (taskList) {
    taskList.innerHTML = tasks.length
      ? tasks
          .slice(0, 12)
          .map(
            (task, index) => `<li class="conciliar-task-item">
              <span class="conciliar-task-index">${index + 1}</span>
              <div>
                <strong>${escapeHtml(task.label)}</strong>
                <p>${task.cause === "unclassified" ? "Movimiento sin partida" : task.cause === "balance-gap" ? "Salto en la continuidad del saldo" : "Banco y real no coinciden"}. Abrir no modifica nada.</p>
              </div>
              <button type="button" class="e19-btn e19-btn-secondary" data-conciliar-task-target="${escapeHtml(task.target)}">${task.action === "classify" ? "Clasificar" : task.action === "adjust-balance" ? "Revisar saldo" : "Corregir real"}</button>
            </li>`
          )
          .join("")
      : `<li class="conciliar-task-item conciliar-task-empty">Sin tareas pendientes: clasificación, saldos e importes reales están conciliados.</li>`;
  }

  const checklist = qs("conciliarChecklist");
  if (checklist) {
    const checkItems = [
      { ok: unclassified.length === 0, label: unclassified.length === 0 ? "Todos los movimientos están clasificados" : `${unclassified.length} ${unclassified.length === 1 ? "movimiento" : "movimientos"} sin clasificar` },
      { ok: Number(quality.balanceGapCount || 0) === 0, label: Number(quality.balanceGapCount || 0) === 0 ? "Continuidad de saldos correcta" : `${Number(quality.balanceGapCount)} ${Number(quality.balanceGapCount) === 1 ? "salto" : "saltos"} de saldo` },
      { ok: !isClosed, label: isClosed ? `Ya cerrado el ${escenarioMotorMonthLabel(currentMonthKey)}` : "Los reales quedarán congelados en una versión recuperable" },
    ];
    checklist.innerHTML = checkItems.map((check) => `<li class="deuda-ruta-check${check.ok ? " is-ok" : " is-danger"}">${escapeHtml(check.label)}</li>`).join("");
  }

  const history = qs("conciliarHistory");
  if (history) {
    const previousMonths = months.filter((row) => row.monthKey !== currentMonthKey).slice(-3).reverse();
    const rows = conciliarMonthHistory(previousMonths);
    history.innerHTML = rows.length
      ? rows
          .map(
            (row) => `<div class="conciliar-history-row"><span>${escapeHtml(ledgerMonthLabel(row.monthKey))}</span><strong class="${row.closed ? "is-ok" : "is-warn"}">${row.closed ? `Cerrado${row.reopenCount ? ` · reabierto ${row.reopenCount} vez${row.reopenCount > 1 ? "es" : ""}` : ""}` : "Abierto"}</strong></div>`
          )
          .join("")
      : `<p class="e19-kpi-note">Sin meses anteriores con extracto importado.</p>`;
  }

  const closeButton = qs("conciliarClose");
  if (closeButton) {
    closeButton.disabled = isClosed;
    closeButton.textContent = isClosed ? "Mes cerrado" : "Cerrar mes";
  }

  renderConciliarConfidence(entries, checks);
}

// V5-2 · «Confianza del dato» por cuenta (mockup 4f): las dos cuentas reales del hogar, no las
// «tres cuentas, una tarjeta» del mockup — este modelo no tiene tarjeta de crédito separada.
// «Descuadra» prioriza el error de continuidad de saldo (`check.totalError`) cuando existe, porque
// es literalmente un desajuste de saldo; si el saldo cuadra pero quedan movimientos sin clasificar
// de esa cuenta, «Descuadra» usa la suma de esos importes en su lugar, para no decir «Cuadra»
// mientras algo de la cuenta sigue sin decidir. Las diferencias banco-vs-real de `#conciliar` son
// mensuales, no por cuenta, así que no entran en esta cifra — omisión real, no un olvido.
const CONCILIAR_ACCOUNT_LABELS = { caixabank: "CaixaBank", mediolanum: "Mediolanum" };

function conciliarAccountConfidence(entries, checks) {
  return Object.entries(CONCILIAR_ACCOUNT_LABELS).map(([accountId, label]) => {
    const check = (checks || []).find((item) => item.accountId === accountId);
    const unclassified = (entries || []).filter(
      (entry) => entry.accountId === accountId && !entry.duplicateOf && entry.mapping?.status !== "classified",
    );
    if (!check) return { accountId, label, status: "sin-conciliar", amount: 0, unclassifiedCount: unclassified.length };
    if (check.gaps?.length) {
      return { accountId, label, status: "descuadra", amount: round2(Math.abs(Number(check.totalError || 0))), unclassifiedCount: unclassified.length };
    }
    if (unclassified.length) {
      const amount = round2(unclassified.reduce((sum, entry) => sum + Math.abs(Number(entry.amount || 0)), 0));
      return { accountId, label, status: "descuadra", amount, unclassifiedCount: unclassified.length };
    }
    return { accountId, label, status: "cuadra", amount: 0, unclassifiedCount: 0 };
  });
}

function conciliarConfidenceStateLabel(row) {
  if (row.status === "cuadra") return "Cuadra";
  if (row.status === "sin-conciliar") return "Sin conciliar";
  return `Descuadra ${money(row.amount, true)}`;
}

function renderConciliarConfidence(entries, checks) {
  const target = qs("conciliarConfidence");
  if (!target) return;
  target.innerHTML = conciliarAccountConfidence(entries, checks)
    .map(
      (row) => `<li class="conciliar-confidence-item is-${row.status}">
        <strong>${escapeHtml(row.label)}</strong>
        <span class="conciliar-confidence-state">${escapeHtml(conciliarConfidenceStateLabel(row))}</span>
      </li>`,
    )
    .join("");
}
