(function (root) {
  "use strict";

  const bridge = () => root.FinanceP2Bridge;
  const domain = () => root.P2Domain;
  const byId = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
  const euro = (value) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", useGrouping: "always", trailingZeroDisplay: "stripIfInteger" }).format(Number(value) || 0); // rediseño A2: mismo formato que money()
  const shortDate = (value) => (value ? new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(new Date(value)) : "Sin fecha");
  const ownerLabel = (owner) => (typeof memberLabel === "function" ? memberLabel(owner || "household") : "Hogar"); // household-members.js
  // Fase 4d: un titular guardado antes con la clave de siempre marca su opción «p1»/«p2».
  const ownerOptions = (selected) => ["household", "p1", "p2"].map((value) => `<option value="${value}" ${value === selected || (typeof memberKey === "function" && memberKey(selected) === value) ? "selected" : ""}>${ownerLabel(value)}</option>`).join("");
  const state = () => bridge()?.getState() || domain()?.normalizeState({}) || {};
  const save = (next) => bridge()?.saveState(next);
  // «Hoy» y los plazos que ve el hogar van en su día de calendario (hora local), no en el de UTC: de 0 a 1-2 h en Madrid salía la víspera.
  const localDay = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const uid = (prefix) => domain()?.id(prefix) || `${prefix}-${Date.now()}`;

  function notice(target, message, error = false) {
    if (!target) return;
    target.innerHTML = `<div class="p2-notice${error ? " error" : ""}">${esc(message)}</div>`;
    setTimeout(() => { if (target.isConnected) target.innerHTML = ""; }, 5000);
  }

  function panel(id, kicker, title, description) {
    return `<article class="p2-panel" id="${id}">
      <div class="p2-panel-head"><div><p class="p2-kicker">${esc(kicker)}</p><h3>${esc(title)}</h3><p class="p2-help">${esc(description)}</p></div></div>
      <div data-p2-body></div>
    </article>`;
  }

  function mount(sectionId, panelId, position, html) {
    const section = byId(sectionId);
    if (!section) return null;
    let target = byId(panelId);
    if (!target) {
      section.insertAdjacentHTML(position, html);
      target = byId(panelId);
    }
    return target;
  }

  function movementChoices() {
    const used = new Set(state().goals.flatMap((goal) => goal.contributions.map((item) => item.movementId).filter(Boolean)));
    return (bridge()?.movements() || [])
      .filter((row) => row.reconciled && Number(row.amount) > 0 && !used.has(row.id))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  function renderGoals() {
    const target = mount("savings-agent", "p2-goals", "beforeend", panel("p2-goals", "Objetivos con saldo real", "Huchas vinculadas", "Cada aportación queda vinculada una sola vez a un movimiento conciliado o a una entrada manual."));
    if (!target) return;
    const p2 = state();
    const snapshots = p2.goals.map((goal) => domain().goalSnapshot(goal));
    const active = snapshots.filter((goal) => goal.status === "active");
    const saved = snapshots.reduce((sum, goal) => sum + goal.saved, 0);
    target.querySelector("[data-p2-body]").innerHTML = `
      <div class="p2-kpis">
        <div class="p2-kpi"><span>Objetivos activos</span><strong>${active.length}</strong></div>
        <div class="p2-kpi"><span>Ahorro conciliado</span><strong>${euro(saved)}</strong></div>
        <div class="p2-kpi"><span>Pendiente</span><strong>${euro(active.reduce((sum, goal) => sum + goal.remaining, 0))}</strong></div>
        <div class="p2-kpi"><span>Movimientos disponibles</span><strong>${movementChoices().length}</strong></div>
      </div>
      <form class="p2-form p2-grid four" data-goal-form>
        <label class="p2-field"><span>Objetivo</span><input name="name" required placeholder="Coche, emergencia, reforma" /></label>
        <label class="p2-field"><span>Importe</span><input name="target" type="number" min="0" step="0.01" required /></label>
        <label class="p2-field"><span>Tipo</span><select name="type"><option value="emergency">Emergencia</option><option value="car">Coche</option><option value="project">Proyecto</option><option value="other">Otro</option></select></label>
        <label class="p2-field"><span>Titular</span><select name="owner">${ownerOptions("household")}</select></label>
        <label class="p2-field"><span>Fecha objetivo</span><input name="targetDate" type="date" /></label>
        <label class="p2-field"><span>Prioridad</span><select name="priority"><option value="critical">Crítica</option><option value="high">Alta</option><option value="medium" selected>Media</option><option value="low">Baja</option></select></label>
        <label class="p2-field"><span>Flexibilidad</span><select name="flexibility"><option value="flexible">Flexible</option><option value="fixed">Fija</option></select></label>
        <label class="p2-field"><span>Fuente</span><select name="fundingSource"><option value="savings">Ahorro</option><option value="income">Ingresos</option><option value="debt">Financiación</option><option value="other">Otra</option></select></label>
        <div class="p2-actions"><button class="p2-button" type="submit">Crear hucha</button></div>
      </form>
      <div data-goal-notice></div>
      <div class="p2-list" data-goal-list>${snapshots.length ? snapshots.map(goalCard).join("") : '<div class="p2-empty">Aún no hay huchas. Crea la primera y vincula aportaciones reales.</div>'}</div>`;
    bindGoalEvents(target);
    renderE15Planning();
  }

  function goalCard(goal) {
    const movements = movementChoices();
    return `<section class="p2-item" data-goal-id="${esc(goal.id)}">
      <div class="p2-item-head"><div><h4>${esc(goal.name)}</h4><p class="p2-help">${ownerLabel(goal.owner)} · ${goal.targetDate ? `objetivo ${shortDate(goal.targetDate)}` : "sin fecha objetivo"}</p></div><span class="p2-status${goal.status === "paused" ? " warn" : ""}">${esc(goal.status)}</span></div>
      <div class="p2-progress" aria-label="Progreso ${goal.progress}%"><span style="width:${goal.progress}%"></span></div>
      <div class="p2-grid three"><div class="p2-kpi"><span>Acumulado real</span><strong>${euro(goal.saved)}</strong></div><div class="p2-kpi"><span>Objetivo</span><strong>${euro(goal.target)}</strong></div><div class="p2-kpi"><span>Falta</span><strong>${euro(goal.remaining)}</strong></div></div>
      <p class="p2-help">Prioridad ${esc(goal.priority)} · fecha ${goal.flexibility === "fixed" ? "fija" : "flexible"} · fuente ${esc(goal.fundingSource)}</p>
      <form class="p2-form p2-grid three" data-contribution-form>
        <label class="p2-field"><span>Origen</span><select name="source"><option value="manual">Aportación manual</option><option value="movement">Movimiento conciliado</option></select></label>
        <label class="p2-field" data-manual-field><span>Importe</span><input name="amount" type="number" min="0" step="0.01" /></label>
        <label class="p2-field" data-movement-field hidden><span>Movimiento</span><select name="movementId"><option value="">Seleccionar...</option>${movements.map((row) => `<option value="${esc(row.id)}">${esc(row.date)} · ${esc(row.label)} · ${euro(row.amount)}</option>`).join("")}</select></label>
        <label class="p2-field"><span>Fecha</span><input name="date" type="date" value="${localDay(new Date())}" /></label>
        <div class="p2-actions"><button class="p2-button" type="submit">Registrar aportación</button><button class="p2-button secondary" type="button" data-goal-status>${goal.status === "paused" ? "Reactivar" : "Pausar"}</button><button class="p2-button danger" type="button" data-goal-delete>Eliminar hucha</button></div>
      </form>
      <div class="p2-contributions">${goal.contributions.length ? goal.contributions.slice().reverse().map((item) => `<div class="p2-contribution"><span>${esc(item.label)}</span><strong>${euro(item.amount)}</strong><small>${esc(item.date || item.month || item.source)}</small><button type="button" data-contribution-delete="${esc(item.id)}">Quitar</button></div>`).join("") : '<p class="p2-help">Sin aportaciones registradas.</p>'}</div>
    </section>`;
  }

  // CP4 (BACKLOG_ULTIMATE_SEPTIEMBRE.md bloque 3, ampliación "copiloto proactivo" — sin documento
  // de detalle propio, resumen en su Nota): "comparación automática de escenarios en la revisión
  // mensual — extiende A10-5". Reutiliza el mismo motor de tres escenarios del Laboratorio (E13,
  // base/favorable/tensión) sobre el forecast vigente, sin eventos manuales — es la lectura de
  // "¿cómo habría ido el mes bajo las tres lecturas?", no una simulación nueva que el usuario tenga
  // que configurar. "Automática" quiere decir que aparece sola al abrir la revisión y que su
  // fotografía se guarda sola dentro del propio registro de revisión (A10-5), no que ajuste nada.
  function e15ScenarioComparison(forecast) {
    const api13 = root.FinanceCanonicalE13;
    if (!api13 || !forecast?.series?.length) return null;
    const lab = api13.buildLab(forecast, [], { generatedAt: forecast.generatedAt });
    return lab.scenarios.map((scenario) => ({
      id: scenario.id,
      label: scenario.label,
      minChecking: scenario.metrics.minChecking,
      negativeMonths: scenario.metrics.negativeMonths,
    }));
  }

  function e15ScenarioComparisonHtml(scenarios) {
    if (!scenarios) return '<p class="p2-help">Sin forecast suficiente para comparar escenarios.</p>';
    return `<div class="p2-list">${scenarios
      .map((scenario) => `<div class="p2-contribution"><span><strong>${esc(scenario.label)}</strong></span><small>Caja mínima ${euro(scenario.minChecking)} · ${scenario.negativeMonths} ${scenario.negativeMonths === 1 ? "mes" : "meses"} en negativo</small></div>`)
      .join("")}</div>`;
  }

  // PVC1 (Oleada 3, Bloque 2): VER-1 confirmó que el forecast ya se repropaga a metas (E15) y riesgo
  // (E16) sin abrir estas pantallas — recomputeModelIfNeeded() recalcula por firma en cada render()
  // global. Lo único que faltaba era hacerlo visible: esta línea muestra cuándo ocurrió de verdad el
  // último recálculo, para que el hogar no tenga que confiar a ciegas en que los números están al día.
  function recomputedAgoHtml() {
    const iso = bridge()?.lastModelRecomputeAt?.();
    if (!iso) return "";
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    const label = minutes < 1 ? "hace un momento"
      : minutes < 60 ? `hace ${minutes} ${minutes === 1 ? "minuto" : "minutos"}`
      : minutes < 1440 ? `hace ${Math.floor(minutes / 60)} ${(Math.floor(minutes / 60)) === 1 ? "hora" : "horas"}`
      : `hace ${Math.floor(minutes / 1440)} ${(Math.floor(minutes / 1440)) === 1 ? "día" : "días"}`;
    return `<p class="p2-help" data-pvc1-recomputed>Datos recalculados ${label}.</p>`;
  }

  // PVC8 (Oleada 3, Bloque 5): recomputeModelIfNeeded() ya recalcula al instante (PVX3, línea de
  // arriba) — esta añade el aviso que faltaba, solo cuando el recálculo superó a la vez un umbral
  // absoluto y uno relativo a la caja disponible ahora mismo, nunca por cualquier recálculo.
  function reforecastMaterialityHtml() {
    const alert = bridge()?.reforecastMaterialityAlert?.();
    if (!alert?.material) return "";
    const direction = alert.delta < 0 ? "empeorado" : "mejorado";
    return `<p class="p2-help p2-warn" data-pvc8-materiality>La caja mínima proyectada ha ${direction} ${euro(Math.abs(alert.delta))} (${alert.deltaPct}%) en el último recálculo — más que el umbral declarado.</p>`;
  }

  function renderE15Planning() {
    const api = root.FinanceCanonicalE15;
    const planning = bridge()?.goalPlanning?.();
    if (!api || !planning) return;
    const target = mount("savings-agent", "e15-planning", "beforeend", panel("e15-planning", "Objetivos y calendario", "Capacidad futura y revisión mensual", "Las propuestas respetan caja, deuda y reserva; no cambian el plan sin confirmación."));
    if (!target) return;
    const p2 = state();
    const plan = api.contributionPlan({ ...planning, goals: p2.goals });
    const conflicts = api.detectConflicts(plan);
    const calendar = api.financialCalendar({ ...planning, goals: p2.goals, reviews: p2.e15?.reviews || [] });
    const currentMonth = calendar.rows[0]?.monthKey || "";
    const scenarioComparison = e15ScenarioComparison(planning.forecast);
    target.querySelector("[data-p2-body]").innerHTML = `${recomputedAgoHtml()}${reforecastMaterialityHtml()}<div class="p2-kpis"><div class="p2-kpi"><span>Capacidad mensual</span><strong>${euro(plan.monthlyCapacity)}</strong></div><div class="p2-kpi"><span>Reserva</span><strong>${euro(plan.reserve)}</strong></div><div class="p2-kpi"><span>Conflictos</span><strong>${conflicts.conflicts.length}</strong></div><div class="p2-kpi"><span>Sin asignar</span><strong>${euro(plan.unassignedCapacity)}</strong></div></div><div class="p2-list">${plan.plans.length ? plan.plans.map((goal) => `<section class="p2-item"><div class="p2-item-head"><div><h4>${esc(goal.name)}</h4><p class="p2-help">${goal.months} meses · ${esc(goal.priority)}</p></div><span class="p2-status${goal.delayed ? " warn" : ""}">${goal.delayed ? "Revisar" : "Compatible"}</span></div><p><strong>${euro(goal.proposedMonthly)}/mes</strong> de ${euro(goal.requiredMonthly)}/mes.</p><p class="p2-help">${esc(goal.explanation)}</p></section>`).join("") : '<div class="p2-empty">Crea un objetivo para calcular aportaciones.</div>'}</div><div class="p2-list">${conflicts.conflicts.length ? conflicts.conflicts.map((item) => `<div class="p2-contribution"><span>${esc(item.goal)} · faltan ${euro(item.shortage)}/mes</span><small>${esc(item.alternatives.join(" · "))}</small></div>`).join("") : '<p class="p2-help">No hay conflictos de capacidad.</p>'}</div><div class="p2-list">${calendar.rows.slice(0, 12).map((row) => `<div class="p2-contribution"><span><strong>${esc(row.label)}</strong> · cierre ${euro(row.closingLiquidity)}</span><small>${esc(row.events.map((event) => event.label).join(" · "))}</small></div>`).join("")}</div><h4>Comparación automática de escenarios</h4>${e15ScenarioComparisonHtml(scenarioComparison)}<div class="p2-actions"><button class="p2-button secondary" type="button" data-e15-review>Registrar revisión de ${esc(currentMonth || "este mes")}</button></div>`;
    target.querySelector("[data-e15-review]")?.addEventListener("click", () => {
      if (!currentMonth) return;
      const latest = state();
      const reviews = (latest.e15?.reviews || []).filter((item) => item.monthKey !== currentMonth);
      save({ ...latest, e15: { ...latest.e15, reviews: [...reviews, { monthKey: currentMonth, completedAt: new Date().toISOString(), notes: "Revisión E15", scenarios: scenarioComparison }] } });
      renderE15Planning();
    });
  }

  // CP1: próxima mejor acción — de las alertas anticipadas que ya calcula E16 (A11-1), la más
  // urgente, citada contra el catálogo de fuentes de canonical-e9-assistant.js (sourceCatalog) y
  // verificada por CP3/canonical-recommendation-citation.js. Sin revivir el asistente retirado:
  // ninguna consulta a IA, solo su vocabulario de citas sobre datos que ya existen aquí mismo. Sin
  // alertas, o si ninguna pasa la validación de citas, no hay próxima mejor acción que mostrar —
  // nunca una recomendación inventada.
  const CP1_SEVERITY_RANK = { critical: 0, high: 1, medium: 2 };
  const CP1_ALERT_LABELS = { cash: "Revisar la caja prevista", variation: "Revisar la variación prevista", debt: "Revisar el ratio de deuda" };

  // GOB17: las tres alertas (cash/variation/debt) salen todas de la misma función real —
  // `predictiveAlerts()` en canonical-e16-monitoring.js — así que se declara una sola vez aquí, no
  // por alerta, y se propaga como `source`/`method` real al catálogo de canonical-e9-assistant.js
  // en vez de dejar esos campos vacíos como antes de esta tarea.
  const CP1_SOURCE = "canonical-e16-monitoring.js";
  const CP1_METHOD = "predictiveAlerts()";

  function cp1NextBestAction(model) {
    const assistantApi = root.FinanceCanonicalE9Assistant;
    const citationApi = root.FinanceCanonicalRecommendationCitation;
    const alerts = model?.alerts?.alerts || [];
    if (!assistantApi || !citationApi || !alerts.length) return null;
    const sources = assistantApi.sourceCatalog({ alerts: alerts.map((item) => ({ id: item.id, label: item.message, source: CP1_SOURCE, method: CP1_METHOD })) });
    const availableSources = new Set(sources.map((item) => item.id));
    const candidates = [...alerts]
      .sort((a, b) => (CP1_SEVERITY_RANK[a.severity] ?? 3) - (CP1_SEVERITY_RANK[b.severity] ?? 3))
      .map((alert) => ({
        label: CP1_ALERT_LABELS[alert.type] || "Revisar la evidencia",
        message: alert.message,
        severity: alert.severity,
        citations: [`alert:${alert.id}`],
        citedSource: `${CP1_SOURCE} · ${CP1_METHOD}`,
        evidence: Array.isArray(alert.evidence) ? alert.evidence : [],
        confidence: alert.confidence || "",
      }));
    const validated = citationApi.validateRecommendations(candidates, { availableSources });
    const index = validated.results.findIndex((result) => result.valid);
    return index === -1 ? null : candidates[index];
  }

  // CPX3: transparencia de recomendaciones ignoradas — el registro (firstShownAt/lastShownAt/
  // dismissedAt) se guarda en app.js (scenarioSettings, vía window.FinanceP2Bridge, este módulo no
  // tiene acceso directo a esas variables); aquí solo se decide cuándo y cómo avisar de que una
  // recomendación lleva abierta varios días sin resolverse, con un botón para descartarla a
  // propósito. No cambia en nada qué recomienda CP1 — cp1NextBestAction sigue igual.
  const CPX3_IGNORED_DAYS_THRESHOLD = 3;

  function cpx3IgnoredNoteHtml(entry) {
    if (!entry) return "";
    const days = Math.floor((Date.now() - new Date(entry.firstShownAt).getTime()) / 86400000);
    if (days < CPX3_IGNORED_DAYS_THRESHOLD) return "";
    return `<p class="p2-help">Llevas ${days} ${days === 1 ? "día" : "días"} viendo este aviso sin resolverlo. <button type="button" class="p2-button secondary" data-cpx3-dismiss="${esc(entry.signature)}">Descartar</button></p>`;
  }

  // RGX4: explicación en dos niveles — capa sobre A7-3/A11-4/CP1, sin motor nuevo. Nivel 1 (siempre
  // visible): la etiqueta y el mensaje en lenguaje llano, igual que antes. Nivel 2 (desplegable,
  // <details> nativo — sin estado de JS propio que mantener): la evidencia real que ya calculaba
  // E16 (A11-1, evidence[]/confidence) y la cita verificada por CP3, para quien quiera comprobar el
  // porqué en vez de solo leer la frase.
  function rgx4TwoLevelExplanationHtml(action) {
    const evidenceItems = (action.evidence || []).map((item) => `<li>${esc(item)}</li>`).join("");
    const confidenceItem = action.confidence ? `<li>Confianza del dato: ${esc(action.confidence)}</li>` : "";
    // GOB17: además del id interno de la cita, se muestra la función real que la sustenta cuando
    // quien la construyó la declaró (citedSource) — nunca solo el id de categoría.
    const sourceItem = action.citedSource ? `<li>Fuente real: ${esc(action.citedSource)}</li>` : "";
    return `<details class="p2-details"><summary>Ver por qué</summary><ul class="p2-help">${evidenceItems}${confidenceItem}${sourceItem}<li>Cita: ${esc(action.citations.join(", "))}</li></ul></details>`;
  }

  function cp1NextBestActionHtml(action, trackedEntry) {
    if (!action) return '<p class="p2-help">No hay ninguna alerta con evidencia citable ahora mismo.</p>';
    const tone = action.severity === "critical" ? " danger" : action.severity === "high" ? " warn" : "";
    return `<article class="p2-item"><div class="p2-item-head"><strong>${esc(action.label)}</strong><span class="p2-status${tone}">${esc(action.severity)}</span></div><p>${esc(action.message)}</p>${rgx4TwoLevelExplanationHtml(action)}${cpx3IgnoredNoteHtml(trackedEntry)}</article>`;
  }

  // HD-4 (spin-off Ajustes/Hoy, 3-sep-2026): con el horizonte ya acotado (HD-1) el listado de
  // alertas deja de ser inabarcable, pero sigue pudiendo tener varias entradas a la vez — mismo
  // patrón de recorte que ya usa Estado de la semana (views/estado-semana.js: alerts.slice(0,3) +
  // contador), aquí ordenado por severidad real (CP1_SEVERITY_RANK) en vez de por horizonte, para
  // que lo más urgente encabece la lista y no solo lo más próximo en el tiempo.
  const E16_LIST_LIMIT = 3;

  // HD-5: destino de "ver detalle completo" — panel plegable en la misma Hoy, no una vista propia
  // en Herramientas avanzadas (esa sección ya es, por su propio texto en index.html, el archivo de
  // pantallas heredadas — meter ahí datos vivos de cada carga sería confuso). Mismo mecanismo que
  // ya usa Presupuesto del mes (planMesCollapsedBlocks/data-plan-mes-block-toggle): estado en
  // memoria, sin persistir entre sesiones.
  const e16Expanded = { alerts: false, changes: false };

  function e16TopAlertsHtml(alerts) {
    if (!alerts.length) return '<div class="p2-empty">No hay riesgos que superen el presupuesto configurado.</div>';
    const ranked = [...alerts].sort((a, b) => (CP1_SEVERITY_RANK[a.severity] ?? 3) - (CP1_SEVERITY_RANK[b.severity] ?? 3));
    const visible = e16Expanded.alerts ? ranked : ranked.slice(0, E16_LIST_LIMIT);
    const items = visible.map((item) => `<article class="p2-item"><div class="p2-item-head"><strong>${esc(item.monthKey)} · ${esc(item.severity)}</strong><span class="p2-status${item.severity === "critical" ? " danger" : " warn"}">${esc(item.confidence)}</span></div><p>${esc(item.message)}</p><p class="p2-help">${esc(item.evidence.join(" · "))}</p></article>`).join("");
    const rest = ranked.length - visible.length;
    const toggle = rest > 0
      ? `<button type="button" class="p2-button secondary" data-e16-expand="alerts">Ver ${rest} alerta${rest === 1 ? "" : "s"} más</button>`
      : e16Expanded.alerts && ranked.length > E16_LIST_LIMIT
        ? `<button type="button" class="p2-button secondary" data-e16-collapse="alerts">Mostrar solo las urgentes</button>`
        : "";
    return items + (toggle ? `<div class="p2-actions">${toggle}</div>` : "");
  }

  function e16RecentChangesHtml(changes) {
    if (!changes.length) return '<div class="p2-empty">No hay cambios comparables todavía.</div>';
    const visible = e16Expanded.changes ? changes : changes.slice(0, E16_LIST_LIMIT + 2);
    const items = visible.map((item) => `<div class="p2-contribution"><span>${esc(item)}</span></div>`).join("");
    const rest = changes.length - visible.length;
    const toggle = rest > 0
      ? `<button type="button" class="p2-button secondary" data-e16-expand="changes">Ver ${rest} cambio${rest === 1 ? "" : "s"} más</button>`
      : e16Expanded.changes && changes.length > E16_LIST_LIMIT + 2
        ? `<button type="button" class="p2-button secondary" data-e16-collapse="changes">Mostrar menos</button>`
        : "";
    return items + (toggle ? `<div class="p2-actions">${toggle}</div>` : "");
  }

  // CP2: detección de "dinero parado". Depende de AP1 (canonical-debt-comparator.js) y reutiliza tal
  // cual la caja idle ya calculada por el puente (cp2IdleCashSummary en app.js — mismas fuentes que
  // AP1/IV5: colchón, XIRR real de la cartera, opportunityCost). Citada contra el catálogo de
  // fuentes de canonical-e9-assistant.js (sourceCatalog) y verificada por CP3 antes de mostrarse —
  // mismo patrón que CP1. Sin caja por encima del suelo del colchón, o si la cita no pasara la
  // validación, no hay señal que mostrar — nunca una cifra inventada.
  // GOB17: `cp2IdleCashSummary()` (app.js) calcula la caja parada combinando el suelo del colchón
  // (`cushionFloor()`, canonical-cushion.js) y el coste de oportunidad real de la cartera
  // (`opportunityCost()`, canonical-portfolio.js) — se declara aquí para que el catálogo de
  // canonical-e9-assistant.js cite esas dos funciones reales, no solo el id `metric:idle-cash`.
  const CP2_SOURCE = "canonical-cushion.js + canonical-portfolio.js";
  const CP2_METHOD = "cushionFloor() / opportunityCost() vía cp2IdleCashSummary (app.js)";

  function cp2IdleCashSignal() {
    const assistantApi = root.FinanceCanonicalE9Assistant;
    const citationApi = root.FinanceCanonicalRecommendationCitation;
    const idle = bridge()?.idleCash?.();
    if (!assistantApi || !citationApi || !idle || !(idle.idleAmount > 0)) return null;
    const sources = assistantApi.sourceCatalog({
      metrics: { idleCash: { id: "idle-cash", label: "Líquido por encima del suelo del colchón", value: idle.idleAmount, source: CP2_SOURCE, method: CP2_METHOD } },
    });
    const availableSources = new Set(sources.map((item) => item.id));
    const candidate = {
      label: "Dinero parado",
      idleAmount: idle.idleAmount,
      floor: idle.floor,
      opportunityCost: idle.opportunityCost,
      citations: ["metric:idle-cash"],
      citedSource: `${CP2_SOURCE} · ${CP2_METHOD}`,
    };
    const validated = citationApi.validateRecommendation(candidate, { availableSources });
    return validated.valid ? candidate : null;
  }

  function cp2IdleCashHtml(signal) {
    if (!signal) return '<p class="p2-help">Sin caja por encima del suelo del colchón ahora mismo, o sin evidencia citable.</p>';
    const gainLine = signal.opportunityCost && signal.opportunityCost.calculable
      ? ` Si se hubiera invertido a la rentabilidad real de tu cartera, habría generado ${euro(signal.opportunityCost.gain)} en 12 meses.`
      : "";
    // GOB17: la cita interna (id de categoría) va acompañada de la función real cuando existe, en
    // vez de mostrar solo `metric:idle-cash` sin decir qué archivo/función lo sustenta.
    const sourceLine = signal.citedSource ? ` · Fuente real: ${esc(signal.citedSource)}` : "";
    return `<article class="p2-item"><div class="p2-item-head"><strong>${esc(signal.label)}</strong></div><p>${euro(signal.idleAmount)} por encima del suelo del colchón (${euro(signal.floor)}).${gainLine} Compara amortizar deuda frente a invertir en Ajustes.</p><details class="p2-details"><summary>Ver por qué</summary><p class="p2-help">Cita: ${esc(signal.citations.join(", "))}${sourceLine}.</p></details></article>`;
  }

  // TT2: escalera de vencimientos para el exceso sobre el colchón. Depende de CP2 (idleCash, ya
  // pintado arriba) y de TT1 (accountSplit, sin pantalla propia hasta esta tarea) — ambos ya
  // calculados por tt2MaturityLadderSummary en app.js, sin motor propio aquí. No es una
  // recomendación del copiloto (no pasa por CP3): es un reparto estructural, como el propio TT1.
  function tt2MaturityLadderHtml() {
    const summary = bridge()?.maturityLadder?.();
    if (!summary) return "";
    const split = summary.accountSplit;
    const splitLine = split && split.total > 0
      ? `<p>De tu colchón (${euro(split.total)}): ${euro(split.corriente)} en corriente (acceso inmediato, ${split.instantAccessDays} días) y ${euro(split.remunerado)} en remunerada.</p>`
      : '<p class="p2-help">Sin colchón que repartir entre corriente y remunerada ahora mismo.</p>';
    const ladder = summary.ladder;
    const ladderBody = ladder && ladder.rungs.length
      ? `<ul class="p2-list">${ladder.rungs.map((rung) => `<li>Tramo ${rung.index}: ${euro(rung.amount)} a ${rung.months} meses</li>`).join("")}</ul>`
      : '<p class="p2-help">Sin exceso sobre el colchón que escalonar ahora mismo.</p>';
    return `<article class="p2-item">${splitLine}${ladderBody}</article>`;
  }

  function renderE16Monitoring() {
    const api = root.FinanceCanonicalE16;
    const input = bridge()?.e16Input?.();
    if (!api || !input) return;
    const target = mount("home", "e16-monitoring", "beforeend", panel("e16-monitoring", "Seguimiento predictivo", "Alertas y explicaciones", "El seguimiento anticipa riesgos y explica su evidencia; no cambia el plan ni toma decisiones por ti."));
    if (!target) return;
    const p2 = state();
    const model = api.buildReadModel(input);
    const budget = model.alerts.riskBudget;
    const alerts = model.alerts.alerts;
    const changes = [...model.changes.movements.map((item) => `${item.label}: ${euro(item.amount)}`), ...model.changes.deviations.map((item) => `${item.label}: ${euro(item.delta)}`), ...model.changes.assumptions.map((item) => item.label), ...model.changes.goals.map((item) => item.label)];
    const nextBestAction = cp1NextBestAction(model);
    const cpx3Entry = bridge()?.trackRecommendation?.(nextBestAction) || null;
    const idleCashSignal = cp2IdleCashSignal();
    target.querySelector("[data-p2-body]").innerHTML = `${recomputedAgoHtml()}${reforecastMaterialityHtml()}
      <section class="p2-list"><h4>Próxima mejor acción</h4>${cp1NextBestActionHtml(nextBestAction, cpx3Entry)}</section>
      <section class="p2-list"><h4>Dinero parado</h4>${cp2IdleCashHtml(idleCashSignal)}</section>
      <section class="p2-list"><h4>Escalera de vencimientos</h4>${tt2MaturityLadderHtml()}</section>
      <form class="p2-form p2-grid three" data-e16-budget-form>
        <label class="p2-field"><span>Caja mínima (€)</span><input name="minimumLiquidity" type="number" min="0" step="0.01" value="${esc(budget.minimumLiquidity)}" /></label>
        <label class="p2-field"><span>Variación mensual máxima (€)</span><input name="maximumMonthlyVariation" type="number" min="0" step="0.01" value="${esc(budget.maximumMonthlyVariation)}" /></label>
        <label class="p2-field"><span>Ratio máximo de deuda (%)</span><input name="maximumDebtRatio" type="number" min="0" max="100" step="0.01" value="${esc(budget.maximumDebtRatio)}" /></label>
        <div class="p2-actions"><button class="p2-button" type="submit">Guardar presupuesto de riesgo</button></div>
      </form>
      <div data-e16-notice></div>
      <div class="p2-kpis"><div class="p2-kpi"><span>Alertas anticipadas</span><strong>${alerts.length}</strong></div><div class="p2-kpi"><span>Error medio</span><strong>${euro(model.quality.meanAbsoluteError)}</strong></div><div class="p2-kpi"><span>Muestras completas</span><strong>${model.quality.samples}</strong></div><div class="p2-kpi"><span>Confianza</span><strong>${esc(model.quality.confidence)}</strong></div></div>
      <section class="p2-list"><h4>Alertas anticipadas de caja</h4>${e16TopAlertsHtml(alerts)}</section>
      <section class="p2-list"><h4>Qué cambió desde la última revisión</h4><p class="p2-help">${esc(model.changes.summary)}</p>${e16RecentChangesHtml(changes)}</section>
      <section class="p2-list"><h4>Calidad de predicción</h4><p class="p2-help">${esc(model.quality.note)} Sesgo: ${euro(model.quality.bias)}.</p>${model.quality.categories.length ? model.quality.categories.map((item) => `<div class="p2-contribution"><span>${esc(item.category)}</span><strong>${euro(item.meanAbsoluteError)} · ${item.samples} muestras</strong></div>`).join("") : ""}</section>
      <section class="p2-list"><h4>Recomendaciones trazables</h4>${model.recommendations.recommendations.map((item) => `<article class="p2-item"><strong>${esc(item.action)}</strong><p>${esc(item.message)}</p><p class="p2-help">Evidencia: ${esc(item.evidence.join(" · "))}. Alternativas: ${esc(item.alternatives.join(" · "))}.</p></article>`).join("") || '<div class="p2-empty">No hay recomendaciones nuevas.</div>'}<p class="p2-help">${esc(model.recommendations.note)}</p></section>`;
    target.querySelector("[data-e16-budget-form]")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const nextBudget = api.normalizeRiskBudget(values);
      save({ ...p2, e16: { ...p2.e16, riskBudget: nextBudget } });
      notice(target.querySelector("[data-e16-notice]"), "Presupuesto de riesgo guardado. El plan no se ha modificado.");
      renderE16Monitoring();
    });
    // HD-5: expandir/plegar los listados recortados por HD-4, sin salir de Hoy.
    target.querySelectorAll("[data-e16-expand]").forEach((button) => {
      button.addEventListener("click", () => { e16Expanded[button.dataset.e16Expand] = true; renderE16Monitoring(); });
    });
    target.querySelectorAll("[data-e16-collapse]").forEach((button) => {
      button.addEventListener("click", () => { e16Expanded[button.dataset.e16Collapse] = false; renderE16Monitoring(); });
    });
    target.querySelectorAll("[data-cpx3-dismiss]").forEach((button) => {
      button.addEventListener("click", () => {
        bridge()?.dismissRecommendation?.(button.dataset.cpx3Dismiss);
        renderE16Monitoring();
      });
    });
  }

  function bindGoalEvents(target) {
    target.querySelector("[data-goal-form]")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const p2 = state();
      save({ ...p2, goals: [...p2.goals, domain().normalizeGoal({ ...values, target: Number(values.target) })] });
      renderGoals();
    });
    target.querySelectorAll("[data-goal-id]").forEach((card) => {
      const goalId = card.dataset.goalId;
      const source = card.querySelector('[name="source"]');
      source?.addEventListener("change", () => {
        card.querySelector("[data-manual-field]").hidden = source.value === "movement";
        card.querySelector("[data-movement-field]").hidden = source.value !== "movement";
      });
      card.querySelector("[data-contribution-form]")?.addEventListener("submit", (event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        const movement = values.source === "movement" ? (bridge().movements() || []).find((row) => row.id === values.movementId) : null;
        const amount = movement ? Number(movement.amount) : Number(values.amount);
        if (!(amount > 0)) return notice(target.querySelector("[data-goal-notice]"), "Introduce una aportación positiva o elige un movimiento.", true);
        const result = domain().addContributionToState(state(), goalId, {
          id: uid("contribution"), movementId: movement?.id || "", amount, date: movement?.date || values.date,
          month: movement?.month || String(values.date || "").slice(0, 7), label: movement?.label || "Aportación manual", source: movement ? "movement" : "manual",
        });
        if (!result.added) return notice(target.querySelector("[data-goal-notice]"), result.reason === "duplicate-movement" ? "Ese movimiento ya está vinculado a otra hucha." : "No se pudo registrar la aportación.", true);
        save(result.state); renderGoals();
      });
      card.querySelector("[data-goal-status]")?.addEventListener("click", () => {
        const p2 = state();
        save({ ...p2, goals: p2.goals.map((goal) => goal.id === goalId ? { ...goal, status: goal.status === "paused" ? "active" : "paused" } : goal) }); renderGoals();
      });
      // WP-37 (NXP-04): quitar una hucha (con sus aportaciones, que viven dentro de ella) o una aportación es reversible: se hace al momento y avisa con
      // «Deshacer» en vez de un `confirm()`. Deshacer devuelve SOLO esa hucha (en su sitio), sin pisar lo que se haya tocado mientras tanto.
      card.querySelector("[data-goal-delete]")?.addEventListener("click", () => {
        const p2 = state();
        const index = p2.goals.findIndex((goal) => goal.id === goalId);
        const removed = p2.goals[index];
        if (!removed) return;
        save({ ...p2, goals: p2.goals.filter((goal) => goal.id !== goalId) }); renderGoals();
        showUndoToast(`Hucha «${removed.name || removed.label || "sin nombre"}» eliminada con sus aportaciones.`, () => {
          const current = state();
          if (current.goals.some((goal) => goal.id === goalId)) return;
          const goals = current.goals.slice();
          goals.splice(Math.min(index, goals.length), 0, removed);
          save({ ...current, goals }); renderGoals();
        });
      });
      card.querySelectorAll("[data-contribution-delete]").forEach((button) => button.addEventListener("click", () => {
        const before = state().goals.find((goal) => goal.id === goalId);
        save(domain().removeGoalContribution(state(), goalId, button.dataset.contributionDelete)); renderGoals();
        if (before) showUndoToast("Aportación quitada.", () => { const current = state(); save({ ...current, goals: current.goals.map((goal) => (goal.id === goalId ? before : goal)) }); renderGoals(); });
      }));
    });
  }

  // El titular de cada partida: el elegido o, si no hay, el que se deduce del nombre. Lo deducido no se guarda: abrir la pantalla no es un cambio.
  function ownershipRows() {
    const p2 = state();
    const rows = [...bridge().seriesRows("income"), ...bridge().seriesRows("expense")];
    const ownership = { ...p2.ownership };
    rows.forEach((row) => { ownership[row.key] ||= domain().inferOwner(row.label); });
    const debts = bridge().debts().map((row) => ({
      ...row,
      key: `debt|${row.id}`,
      kind: "debt",
      label: `${row.entity} · ${row.type}${row.number ? ` · ${row.number}` : ""}`,
      sectionName: "Control de deuda",
    }));
    debts.forEach((row) => { ownership[row.key] ||= domain().inferOwner(`${row.entity} ${row.number}`); });
    return { rows: [...rows, ...debts], ownership };
  }

  function renderFamilyAndExport() {
    const target = mount("ajustes-datos", "p2-family-export", "beforeend", panel("p2-family-export", "Gobierno del dato", "Familia y paquete para asesor", "Asigna cada serie a una persona o al hogar y genera una exportación versionada con procedencia."));
    if (!target) return;
    const { rows, ownership } = ownershipRows();
    const p2 = { ...state(), ownership };
    const covered = rows.filter((row) => p2.ownership[row.key]).length;
    target.querySelector("[data-p2-body]").innerHTML = `
      <div class="p2-kpis"><div class="p2-kpi"><span>Series asignadas</span><strong>${covered}/${rows.length}</strong></div><div class="p2-kpi"><span>${esc(ownerLabel("p1"))}</span><strong>${rows.filter((row) => p2.ownership[row.key] === "p1").length}</strong></div><div class="p2-kpi"><span>${esc(ownerLabel("p2"))}</span><strong>${rows.filter((row) => p2.ownership[row.key] === "p2").length}</strong></div><div class="p2-kpi"><span>Hogar</span><strong>${rows.filter((row) => p2.ownership[row.key] === "household").length}</strong></div></div>
      <div class="p2-toolbar"><label class="p2-field"><span>Filtrar titular</span><select data-owner-filter><option value="all">Todos</option>${ownerOptions("")}</select></label><div class="p2-actions"><button class="p2-button" data-export-pdf>Descargar PDF</button><button class="p2-button secondary" data-export-xlsx>Descargar Excel</button></div></div>
      <div data-export-notice></div>
      <div class="p2-table-wrap"><table class="p2-table"><thead><tr><th>Tipo</th><th>Serie</th><th>Titular</th><th>Identificador canónico</th></tr></thead><tbody data-family-rows>${rows.map((row) => familyRow(row, p2)).join("")}</tbody></table></div>
      <p class="p2-help">Últimas exportaciones: ${p2.exportHistory.length ? p2.exportHistory.slice(-5).reverse().map((item) => `v${item.version} ${item.format.toUpperCase()} · ${shortDate(item.createdAt)}`).join(" · ") : "ninguna"}.</p>`;
    bindFamilyExportEvents(target, rows);
  }

  function renderE9ActivationStatus() {
    const target = mount("ajustes-datos", "e9-activation-status", "beforeend", panel(
      "e9-activation-status",
      "Servicios opcionales",
      "Pendientes de activación externa",
      "Los contratos de seguridad están preparados localmente, pero estos servicios todavía no tratan ni comparten datos reales.",
    ));
    if (!target) return;
    const services = [
      ["Hogar compartido", "Sin invitaciones ni acceso remoto", "Requiere políticas desplegadas y prueba con dos cuentas independientes."],
      // A5-1 (sesión 164): el backend privado llama a la API de Anthropic, no a OpenAI.
      ["Asistente y borradores", "API de Anthropic sin conectar en producción", "Se activará desde backend privado, sin almacenamiento, tras confirmar el despliegue real."],
      ["Avisos en segundo plano", "Web push remoto desactivado", "Las notificaciones del navegador actuales siguen siendo pruebas locales."],
      ["Banca e importación", "Sin cuentas conectadas", "CSV, Excel y entrada manual siguen disponibles hasta contratar y validar el proveedor PSD2."],
    ];
    target.querySelector("[data-p2-body]").innerHTML = `
      <div class="e9-activation-grid">${services.map(([name, stateLabel, detail]) => `
        <article class="e9-activation-card">
          <span class="e9-pending-badge">Pendiente de activación</span>
          <h4>${esc(name)}</h4>
          <strong>${esc(stateLabel)}</strong>
          <p>${esc(detail)}</p>
        </article>`).join("")}</div>
      <div class="p2-notice e9-activation-note">
        <strong>La publicación es segura con estos servicios desactivados.</strong>
        <p>No se ha compartido ningún dato, no hay conexiones bancarias y ninguna acción remota puede escribir en el plan.</p>
      </div>`;
  }

  function familyRow(row, p2) {
    const typeLabel = row.kind === "income" ? "Ingreso" : row.kind === "debt" ? "Deuda" : "Gasto";
    return `<tr data-owner-row="${esc(p2.ownership[row.key])}"><td>${typeLabel}</td><td><strong>${esc(row.label)}</strong><br><small>${esc(row.sectionName || "")}</small></td><td><select class="p2-owner-select" data-owner-key="${esc(row.key)}" aria-label="Titular de ${esc(row.label)}">${ownerOptions(p2.ownership[row.key])}</select></td><td><code>${esc(row.key)}</code></td></tr>`;
  }

  function bindFamilyExportEvents(target, rows) {
    target.querySelectorAll("[data-owner-key]").forEach((select) => select.addEventListener("change", () => {
      const p2 = state(); save({ ...p2, ownership: { ...p2.ownership, [select.dataset.ownerKey]: select.value } }); renderFamilyAndExport();
    }));
    target.querySelector("[data-owner-filter]")?.addEventListener("change", (event) => target.querySelectorAll("[data-owner-row]").forEach((row) => { row.hidden = event.target.value !== "all" && row.dataset.ownerRow !== event.target.value; }));
    ["pdf", "xlsx"].forEach((format) => target.querySelector(`[data-export-${format}]`)?.addEventListener("click", async () => {
      try {
        const p2 = state(); const version = p2.exportVersion; const model = bridge().exportModel(version);
        if (format === "pdf") root.P2Export.downloadPdf(model, `informe-financiero-v${version}.pdf`); else await root.P2Export.downloadExcel(model, `informe-financiero-v${version}.xlsx`);
        save({ ...p2, exportVersion: version + 1, exportHistory: [...p2.exportHistory, { id: uid("export"), version, format, createdAt: new Date().toISOString() }] });
        renderFamilyAndExport();
      } catch (error) { notice(target.querySelector("[data-export-notice]"), error.message, true); }
    }));
  }

  // GOB4 (Oleada 3, Bloque 3): vista por titular en hogar compartido. "Mis metas, mi deuda, mi
  // aportación" separado de la vista agregada, sobre el mismo reparto por titular (persona 1, persona 2, hogar)
  // que ya usan las metas (goal.owner, arriba) y la deuda (ownership, ya expuesto por
  // bridge().debts()/p2DebtRows — mismo campo `owner` que usa DEB1/AP5) — sin dato nuevo que
  // declarar, solo un filtro de solo lectura, para no tener que entender los 10 dominios de
  // Ajustes para ver solo lo propio. Nunca incluye "hogar" (compartido): esta vista es justo lo
  // contrario, lo que le corresponde a un titular en particular.
  let gob4SelectedMember = "p1";

  function gob4MemberGoals(owner) {
    return state().goals.filter((goal) => goal.owner === owner).map((goal) => domain().goalSnapshot(goal));
  }

  function gob4MemberDebts(owner) {
    return (bridge()?.debts() || []).filter((row) => row.owner === owner);
  }

  function gob4MemberContribution(goals) {
    return goals.reduce((sum, goal) => sum + goal.contributions.reduce((total, item) => total + Number(item.amount || 0), 0), 0);
  }

  function renderGob4MemberView() {
    const target = mount("home", "gob4-member-view", "beforeend", panel("gob4-member-view", "Vista por titular", "Mis metas, mi deuda, mi aportación", "Solo lo que corresponde a este titular, sin tener que entender el resto de dominios de Ajustes."));
    if (!target) return;
    const member = gob4SelectedMember;
    const goals = gob4MemberGoals(member);
    const debts = gob4MemberDebts(member);
    const contribution = gob4MemberContribution(goals);
    const totalDebt = debts.reduce((sum, row) => sum + Number(row.currentPrincipal || 0), 0);
    const totalDebtPayment = debts.reduce((sum, row) => sum + Number(row.currentPayment || 0), 0);
    target.querySelector("[data-p2-body]").innerHTML = `
      <label class="p2-field"><span>Titular</span><select data-gob4-member-select>${["p1", "p2"].map((value) => `<option value="${value}" ${value === member ? "selected" : ""}>${ownerLabel(value)}</option>`).join("")}</select></label>
      <div class="p2-kpis">
        <div class="p2-kpi"><span>Mis metas activas</span><strong>${goals.filter((goal) => goal.status === "active").length}</strong></div>
        <div class="p2-kpi"><span>Mi deuda pendiente</span><strong>${euro(totalDebt)}</strong></div>
        <div class="p2-kpi"><span>Mi cuota mensual</span><strong>${euro(totalDebtPayment)}</strong></div>
        <div class="p2-kpi"><span>Mi aportación total</span><strong>${euro(contribution)}</strong></div>
      </div>
      <div class="p2-list" data-gob4-goals>${goals.length ? goals.map((goal) => `<div class="p2-contribution"><span>${esc(goal.name)}</span><strong>${euro(goal.saved)} / ${euro(goal.target)}</strong><small>${goal.progress}%</small></div>`).join("") : '<p class="p2-help">Sin metas propias todavía.</p>'}</div>
      <div class="p2-list" data-gob4-debts>${debts.length ? debts.map((row) => `<div class="p2-contribution"><span>${esc(row.entity)} · ${esc(row.type)}</span><strong>${euro(row.currentPrincipal)}</strong><small>${euro(row.currentPayment)}/mes</small></div>`).join("") : '<p class="p2-help">Sin deuda propia todavía.</p>'}</div>`;
    target.querySelector("[data-gob4-member-select]")?.addEventListener("change", (event) => {
      gob4SelectedMember = event.target.value === "p2" ? "p2" : "p1";
      renderGob4MemberView();
    });
  }

  // eslint-disable-next-line no-unused-vars -- deliberadamente sin llamar, ver el comentario junto a render() más abajo (repaso pixel-perfect del 20 de agosto): se conserva por si hace falta en otra vista.
  function renderBehavior() {
    const target = mount("movements", "p2-behavior", "beforeend", panel("p2-behavior", "Comportamiento conciliado", "Tendencias y anomalías reales", "Los indicadores excluyen movimientos sin asignar: la procedencia queda visible y no se mezcla con estimaciones."));
    if (!target) return;
    const movements = bridge().movements();
    const analytics = domain().behaviorAnalytics(movements, (row) => row.reconciled);
    target.querySelector("[data-p2-body]").innerHTML = `
      <div class="p2-kpis"><div class="p2-kpi"><span>Conciliados</span><strong>${analytics.reconciledTransactions}/${analytics.totalTransactions}</strong></div><div class="p2-kpi"><span>Gasto conciliado</span><strong>${euro(analytics.reconciledAmount)}</strong></div><div class="p2-kpi"><span>Media últimos 3 meses</span><strong>${euro(analytics.recentAverage)}</strong></div><div class="p2-kpi"><span>Tendencia</span><strong>${analytics.trendPercent > 0 ? "+" : ""}${analytics.trendPercent}%</strong></div></div>
      <div class="p2-grid two"><section><h4>Categorías principales</h4><div class="p2-list">${analytics.categories.slice(0, 8).map(([name, amount]) => `<div class="p2-item p2-item-head"><span>${esc(name)}</span><strong>${euro(amount)}</strong></div>`).join("") || '<div class="p2-empty">Faltan movimientos conciliados.</div>'}</div></section><section><h4>Anomalías a revisar</h4><div class="p2-list">${analytics.anomalies.map((row) => `<div class="p2-item p2-anomaly"><div class="p2-item-head"><strong>${esc(row.label)}</strong><strong>${euro(Math.abs(row.amount))}</strong></div><p class="p2-help">${esc(row.date)} · ${esc(row.category)}</p></div>`).join("") || '<div class="p2-empty">No hay anomalías relevantes entre los movimientos conciliados.</div>'}</div></section></div>
      <p class="p2-help">Procedencia: ${esc(analytics.provenance)}.</p>`;
  }

  function renderDocuments() {
    const target = mount("debt-control", "p2-documents", "beforeend", panel("p2-documents", "Expediente privado", "Documentos de acuerdos", "Guarda evidencias localmente o cifra el archivo antes de enviarlo al almacenamiento privado. La clave nunca se guarda ni se sincroniza."));
    if (!target) return;
    const p2 = state(); const debts = bridge().debts().filter((row) => row.currentPrincipal > 0);
    target.querySelector("[data-p2-body]").innerHTML = `
      <form class="p2-form p2-grid four" data-document-form>
        <label class="p2-field"><span>Deuda</span><select name="debtId" required><option value="">Seleccionar...</option>${debts.map((row) => `<option value="${esc(row.id)}">${esc(row.entity)} · ${esc(row.number)} · ${euro(row.currentPrincipal)}</option>`).join("")}</select></label>
        <label class="p2-field"><span>Título</span><input name="title" required placeholder="Oferta recibida 17/07" /></label>
        <label class="p2-field"><span>Tipo</span><select name="status"><option value="offer">Oferta</option><option value="call">Llamada</option><option value="evidence">Evidencia</option><option value="signed">Firmado</option></select></label>
        <label class="p2-field"><span>Fecha límite</span><input name="deadline" type="date" /></label>
        <label class="p2-field"><span>Archivo</span><input name="file" type="file" /></label>
        <label class="p2-field"><span>Almacenamiento</span><select name="storage"><option value="device">Solo este dispositivo</option><option value="cloud">Privado multidispositivo</option></select></label>
        <label class="p2-field"><span>Clave privada (solo nube)</span><input name="cloudKey" type="password" minlength="12" autocomplete="new-password" placeholder="12 caracteres o más" /></label>
        <label class="p2-field"><span>Notas</span><textarea name="notes"></textarea></label>
        <label class="p2-field"><span>Validación</span><select name="verified"><option value="false">Pendiente de verificar</option><option value="true">Verificado por usuario</option></select></label>
        <div class="p2-actions"><button class="p2-button" type="submit">Guardar evidencia</button></div>
      </form><div data-document-notice></div>
      <div class="p2-list">${p2.documents.length ? p2.documents.map((doc) => documentCard(doc, debts)).join("") : '<div class="p2-empty">No hay documentos guardados.</div>'}</div>`;
    bindDocumentEvents(target);
  }

  function documentCard(doc, debts) {
    const debt = debts.find((row) => row.id === doc.debtId);
    const deleted = Boolean(doc.deletedAt);
    return `<div class="p2-item" data-document-id="${esc(doc.id)}"><div class="p2-item-head"><div><h4>${esc(doc.title)}</h4><p class="p2-help">${esc(debt ? `${debt.entity} · ${debt.number}` : doc.debtId)} · ${esc(doc.fileName || "sin archivo")} · ${doc.storage === "cloud" ? "cifrado en nube privada" : "solo dispositivo"}</p></div><span class="p2-status${deleted || !doc.verified ? " warn" : ""}">${deleted ? "Recuperable" : doc.verified ? "Verificado" : "Pendiente"}</span></div><p class="p2-help">${deleted ? `Eliminado; recuperable hasta ${esc(doc.recoverUntil)}.` : `Límite: ${esc(doc.deadline || "sin fecha")} · ${esc(doc.notes || "sin notas")}`}</p>${doc.storage === "cloud" && !deleted ? '<label class="p2-field"><span>Clave para descargar</span><input data-document-key type="password" minlength="12" autocomplete="off" /></label>' : ""}<div class="p2-actions">${deleted ? '<button class="p2-button secondary" type="button" data-document-restore>Recuperar</button><button class="p2-button danger" type="button" data-document-purge>Eliminar definitivamente</button>' : `<button class="p2-button secondary" type="button" data-document-download ${doc.fileName ? "" : "disabled"}>Descargar</button><button class="p2-button danger" type="button" data-document-delete>Eliminar</button>`}</div></div>`;
  }

  function bindDocumentEvents(target) {
    target.querySelector("[data-document-form]")?.addEventListener("submit", async (event) => {
      event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form)); const file = form.elements.file.files[0];
      let doc = domain().normalizeDocument({ ...values, id: uid("document"), verified: values.verified === "true", fileName: file?.name || "", mimeType: file?.type || "", size: file?.size || 0, deviceOnly: values.storage !== "cloud", storage: values.storage, encrypted: values.storage === "cloud" });
      try {
        if (file && file.size > 10 * 1024 * 1024) throw new Error("El archivo supera el límite privado de 10 MB");
        if (file && values.storage === "cloud") {
          const encrypted = await root.P2PrivateStore.encrypt(file, values.cloudKey);
          const remotePath = await bridge().uploadPrivateAttachment(doc.id, encrypted);
          doc = domain().normalizeDocument({ ...doc, remotePath });
        } else if (file) await root.P2PrivateStore.put(doc.id, file);
        const p2 = state(); save({ ...p2, documents: [...p2.documents, doc] }); renderDocuments();
      } catch (error) { notice(target.querySelector("[data-document-notice]"), `No se pudo guardar: ${error.message}`, true); }
    });
    target.querySelectorAll("[data-document-id]").forEach((card) => {
      const id = card.dataset.documentId;
      card.querySelector("[data-document-download]")?.addEventListener("click", async () => {
        try {
          const doc = state().documents.find((item) => item.id === id); let blob = await root.P2PrivateStore.get(id);
          if (!blob && doc?.storage === "cloud") { const encrypted = await bridge().downloadPrivateAttachment(doc.remotePath); blob = await root.P2PrivateStore.decrypt(encrypted, card.querySelector("[data-document-key]")?.value); }
          if (!blob) return notice(target.querySelector("[data-document-notice]"), "El archivo privado no está en este dispositivo.", true);
          const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = doc.fileName; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
          notice(target.querySelector("[data-document-notice]"), `Archivo descifrado y preparado: ${doc.fileName}.`);
        } catch (error) { notice(target.querySelector("[data-document-notice]"), `No se pudo descargar: ${error.message}`, true); }
      });
      card.querySelector("[data-document-delete]")?.addEventListener("click", (event) => {
        const button = event.currentTarget;
        if (button.dataset.confirming !== "true") { button.dataset.confirming = "true"; button.textContent = "Confirmar recuperación 30 días"; notice(target.querySelector("[data-document-notice]"), "Pulsa de nuevo para mover el archivo a recuperación; todavía no se ha modificado nada."); return; }
        const p2 = state(); const deletedAt = new Date(); const recoverUntil = new Date(deletedAt.getFullYear(), deletedAt.getMonth(), deletedAt.getDate() + 30); save({ ...p2, documents: p2.documents.map((item) => item.id === id ? domain().normalizeDocument({ ...item, deletedAt: deletedAt.toISOString(), recoverUntil: localDay(recoverUntil) }) : item) }); renderDocuments();
      });
      card.querySelector("[data-document-restore]")?.addEventListener("click", () => { const p2 = state(); save({ ...p2, documents: p2.documents.map((item) => item.id === id ? domain().normalizeDocument({ ...item, deletedAt: "", recoverUntil: "" }) : item) }); renderDocuments(); });
      card.querySelector("[data-document-purge]")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;
        if (button.dataset.confirming !== "true") { button.dataset.confirming = "true"; button.textContent = "Confirmar borrado definitivo"; notice(target.querySelector("[data-document-notice]"), "Pulsa de nuevo para borrar el archivo definitivamente; todavía no se ha modificado nada.", true); return; }
        try { const doc = state().documents.find((item) => item.id === id); if (doc?.remotePath) await bridge().purgePrivateAttachment(doc.remotePath); await root.P2PrivateStore.remove(id); const p2 = state(); save({ ...p2, documents: p2.documents.filter((item) => item.id !== id) }); renderDocuments(); }
        catch (error) { notice(target.querySelector("[data-document-notice]"), `No se pudo eliminar: ${error.message}`, true); }
      });
    });
  }

  function renderAlertChannels() {
    const target = mount("alerts-center", "p2-alert-channels", "beforeend", panel("p2-alert-channels", "Entrega y silencios", "Canales configurables", "Elige cómo recibir cada alerta. Navegador usa notificaciones del dispositivo; email prepara un mensaje para enviar sin compartir datos automáticamente."));
    if (!target) return;
    const p2 = state(); const alerts = bridge().alerts();
    target.querySelector("[data-p2-body]").innerHTML = `<div class="p2-notice"><strong>Web push remoto desactivado.</strong><p>Las pruebas del navegador son locales. No se enviarán avisos en segundo plano hasta desplegar el backend y conceder consentimiento.</p></div><div data-alert-notice></div><div class="p2-list">${alerts.map((alert) => {
      const delivery = p2.alertDeliveries[alert.id] || { channel: "app", externalTarget: "", muteUntil: "" };
      const muted = domain().alertMuted(delivery);
      return `<div class="p2-item" data-alert-id="${esc(alert.id)}"><div class="p2-item-head"><div><h4>${esc(alert.name || alert.label || "Alerta")}</h4><p class="p2-help">${alert.triggered ? "Umbral superado" : alert.overdue ? "Revisión vencida" : "En control"}</p></div><span class="p2-status${alert.triggered ? " danger" : alert.overdue || muted ? " warn" : ""}">${muted ? "Silenciada" : alert.triggered ? "Actuar" : "Activa"}</span></div><div class="p2-grid three"><label class="p2-field"><span>Canal</span><select name="channel"><option value="app" ${delivery.channel === "app" ? "selected" : ""}>En la app</option><option value="browser" ${delivery.channel === "browser" ? "selected" : ""}>Notificación navegador</option><option value="email" ${delivery.channel === "email" ? "selected" : ""}>Preparar email</option></select></label><label class="p2-field"><span>Email destino</span><input name="externalTarget" type="email" value="${esc(delivery.externalTarget || "")}" placeholder="familia@correo.com" /></label><label class="p2-field"><span>Silenciar hasta</span><input name="muteUntil" type="date" value="${esc(delivery.muteUntil || "")}" /></label></div><div class="p2-actions"><button class="p2-button" type="button" data-alert-save>Guardar canal</button><button class="p2-button secondary" type="button" data-alert-test>Probar</button></div></div>`;
    }).join("") || '<div class="p2-empty">Crea primero una regla de alerta.</div>'}</div>`;
    bindAlertEvents(target, alerts);
  }

  function bindAlertEvents(target, alerts) {
    target.querySelectorAll("[data-alert-id]").forEach((card) => {
      const alertId = card.dataset.alertId; const alert = alerts.find((item) => item.id === alertId);
      const values = () => ({ channel: card.querySelector('[name="channel"]').value, externalTarget: card.querySelector('[name="externalTarget"]').value.trim(), muteUntil: card.querySelector('[name="muteUntil"]').value });
      card.querySelector("[data-alert-save]")?.addEventListener("click", () => { const p2 = state(); save({ ...p2, alertDeliveries: { ...p2.alertDeliveries, [alertId]: { ...values(), updatedAt: new Date().toISOString() } } }); renderAlertChannels(); });
      card.querySelector("[data-alert-test]")?.addEventListener("click", async () => {
        const delivery = values(); const title = alert.name || alert.label || "Alerta financiera"; const body = alert.triggered ? "El umbral configurado está superado." : "Prueba de canal completada.";
        if (delivery.channel === "browser") { if (!("Notification" in root)) return notice(target.querySelector("[data-alert-notice]"), "Este navegador no admite notificaciones.", true); const permission = await Notification.requestPermission(); if (permission === "granted") new Notification(title, { body }); else notice(target.querySelector("[data-alert-notice]"), "Permiso de notificaciones no concedido.", true); }
        else if (delivery.channel === "email") { if (!delivery.externalTarget) return notice(target.querySelector("[data-alert-notice]"), "Indica un email destino.", true); location.href = `mailto:${encodeURIComponent(delivery.externalTarget)}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`; }
        else notice(target.querySelector("[data-alert-notice]"), "La alerta está visible en el centro de alertas.");
      });
    });
  }

  function render(viewId) {
    if (!bridge() || !domain()) return;
    if (viewId === "savings-agent") renderGoals();
    if (viewId === "home") { renderE16Monitoring(); renderGob4MemberView(); }
    // ARQ-6 (sesión 244): estos dos paneles se montaban en #data-entry, que Registrar redirige desde
    // R-10/R-11 (15 de agosto) y nunca se muestra — invisibles desde entonces, sin que el guardián
    // arq6-controles-inalcanzables los detectara (analiza el HTML estático de index.html; estos se
    // insertan en tiempo de ejecución). Ahora viven en Ajustes › Datos y exportación (#ajustes-datos).
    if (viewId === "ajustes") { renderFamilyAndExport(); renderE9ActivationStatus(); }
    // Repaso pixel-perfect del 20 de agosto: Movimientos.pdf no lleva la tarjeta "Comportamiento
    // conciliado" — se deja de montar en Movimientos (renderBehavior() queda sin llamar, no se
    // borra: sigue disponible si hace falta en otra vista más adelante).
    if (viewId === "debt-control") renderDocuments();
    if (viewId === "alerts-center") renderAlertChannels();
  }

  function currentView() { return location.hash.replace(/^#/, "") || "home"; }
  root.addEventListener("finance:view-rendered", (event) => render(event.detail?.viewId || currentView()));
  root.addEventListener("hashchange", () => setTimeout(() => render(currentView()), 0));
  document.addEventListener("DOMContentLoaded", () => setTimeout(() => render(currentView()), 0));
})(typeof globalThis !== "undefined" ? globalThis : window);
