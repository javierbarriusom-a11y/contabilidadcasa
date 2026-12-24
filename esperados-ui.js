// WP-14 (cobros esperados) + WP-27 (cargos que no llegaron), docs/WP14_WP27_DISENO.md: las preguntas de la bandeja de Hoy. El detector vive en
// canonical-expected-movements.js (puro); aquí se reúnen las partidas esperadas, se pintan las preguntas con sus botones y se ejecuta la respuesta
// con deshacer (el real de una partida, anular una serie desde un mes, o callar unos días).
//
// Script de pantalla: se carga antes de app.js y comparte su ámbito global (qs, money, state, storageGet, planningSectionsForMonth…). Sin
// llamadas al DOM ni escuchas al cargarse: app.js llama a `expectedMovementInboxItems` desde la bandeja y a `attachEsperados` una vez en init.

const EXPECTED_ANSWERS_STORE = "expected-answers"; // en la copia (BACKUP_LOCAL_STORES): lo que se respondió y lo que se calló
let expectedAmountEditing = ""; // id de la pregunta cuyo importe se está escribiendo («Sí, otro importe»)

function loadExpectedAnswers() {
  return cachedLocalStore(EXPECTED_ANSWERS_STORE, (raw) => globalThis.FinanceCanonicalExpectedMovements.normalizeAnswers(raw), { snoozes: {}, moved: {} });
}

function saveExpectedAnswers(answers) {
  storageSet(storageKey(EXPECTED_ANSWERS_STORE), JSON.stringify(answers));
}

// Hasta qué día llegan los movimientos importados: sin extracto al día, «no aparece» no quiere decir «no ha llegado».
function expectedLedgerCoveredUntil() {
  const dates = (baseData?.transactions || []).map((transaction) => String(transaction.date || "").slice(0, 10)).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date));
  return dates.length ? dates.reduce((latest, date) => (date > latest ? date : latest)) : null;
}

// XDA-04: los periodos que cubren los extractos de la cuenta de los recibos (cobertura-ui.js). Con ellos, un hueco entre dos
// extractos ya no cuenta como visto; sin el módulo, null y se usa la fecha de arriba.
function expectedLedgerCoveredRanges() {
  return globalThis.FinanceCobertura?.rangosRecibos?.() ?? null;
}

function expectedPreviousMonthKey(monthKeyValue, back) {
  const [year, month] = String(monthKeyValue).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 - back, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

// PR-2: lo aplazado con «Aún no» / «Llegará tarde» cuenta en la previsión en el día en que se vuelve a preguntar, solo mientras dure el aplazamiento
// (el motor de fechas lo consulta fila a fila; sin aplazamientos no cuesta nada).
function expectedDeferralForRow(row, month) {
  const { snoozes } = loadExpectedAnswers();
  if (!Object.keys(snoozes).length) return null;
  const snooze = snoozes[`${seriesKeyForRow(row)}|${month.key}`];
  return snooze && isoLocalDate(new Date()) < snooze.until ? { date: snooze.until } : null;
}

// Fase 4 (revisión de Codex): con los saldos ya en enero, diciembre no está entre los meses de la previsión, pero una ocurrencia suya movida al 1-10 de enero
// sigue viva (Agenda, bandeja, «Ya llegó»). Se busca entonces en los meses del plan, salvo que esté firmado (sus reales están congelados).
function expectedMonthByKey(key) {
  return monthByKey(key) || (isSignedClosedMonthKey(key) ? null : monthByKey(key, baseData?.monthlyPlanning?.months || []));
}

// PV-1: ocurrencias movidas «solo esta vez» (canonical-ocurrencias.js; almacén `ocurrencia-fechas`, en la copia y la nube). El motor de fechas lo consulta fila a fila.
function loadOcurrenciaFechas() { return cachedLocalStore("ocurrencia-fechas", (raw) => globalThis.FinanceCanonicalOcurrencias.normalizarFechas(raw), { moves: {} }); }
function expectedRescheduleForRow(row, month) { return globalThis.FinanceCanonicalOcurrencias?.fechaMovida(loadOcurrenciaFechas(), seriesKeyForRow(row), month.key) || null; }
/** Mueve (date) o devuelve a su fecha (date vacío) una ocurrencia; recalcula la previsión. Devuelve la validación para que la pantalla avise (adelanto de un cobro, otro mes…). */
function saveOcurrenciaFecha({ serie, mes, kind, from, date, today, margen = "" }) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!date) { storageSet(storageKey("ocurrencia-fechas"), JSON.stringify(O.quitarFecha(loadOcurrenciaFechas(), serie, mes))); render(); return { ok: true, quitado: true }; }
  const check = O.validarMovimiento({ kind, from, to: date, today, mes, margen });
  if (!check.ok) return check;
  storageSet(storageKey("ocurrencia-fechas"), JSON.stringify(O.moverFecha(loadOcurrenciaFechas(), serie, mes, date, { from, now: new Date().toISOString(), margen })));
  render();
  return check;
}

// PV-3: el estado de una ocurrencia de la Agenda y sus respuestas, sin depender de que ya haya vencido (la bandeja de Hoy solo pregunta cuando vence). Reúne lo que ya existe:
// «llegó» = el real de la partida ese mes, «no llegará» = ese mes anulado, «mover» = el almacén de PV-1, «tarde» = el aplazamiento de «Llegará tarde».
// Fase 4: una ocurrencia movida al 1-10 del mes siguiente se pinta en su nuevo día pero es de su mes (`item.mes`).
function ocurrenciaEstado(item) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  const row = item?.serie ? rowForSeriesKey(item.serie) : null;
  const month = row ? expectedMonthByKey(/^\d{4}-\d{2}$/.test(String(item.mes || "")) ? item.mes : item.date.slice(0, 7)) : null;
  if (!row || !month) return O.estadoOcurrencia({});
  const kind = item.kind === "income" ? "income" : "expense";
  const actual = actualsForKind(kind)[actualKeyForRow(row, month)];
  return O.estadoOcurrencia({
    anulada: Boolean(seriesOverrides[overrideKeyForRow(row, month)]?.deleted),
    real: actual === undefined ? null : actual,
    aplazadaHasta: expectedDeferralForRow(row, month)?.date || "",
    movida: expectedRescheduleForRow(row, month),
  });
}

/** Responde una ocurrencia desde la Agenda: ejecuta el efecto con «Deshacer» y recalcula. Devuelve la validación ({ ok, adelanto } o { ok:false, motivo }) para que la pantalla avise. */
function answerOcurrencia({ item, respuesta, importe = null, fecha = null, margen = "", alDeshacer = null }) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  const today = isoLocalDate(new Date());
  const resolved = O.resolverOcurrencia({ item, respuesta, today, importe, fecha, margen, leerImporte: globalThis.FinanceUxShell?.parseAmountInput });
  if (!resolved.ok) return resolved;
  const row = rowForSeriesKey(resolved.serie);
  const month = expectedMonthByKey(resolved.mes);
  if (!row || !month) return { ok: false, motivo: "partida-no-encontrada" };
  if (laboratorioWriteGuard("Responder un movimiento de la Agenda")) return { ok: false, motivo: "solo-lectura" };
  const kind = resolved.kind === "income" ? "income" : "expense";
  // Un real o un mes anulado que ya estaba no se pisa sin decirlo (mover y volver no los tocan).
  if ((resolved.efecto.tipo === "real" || resolved.efecto.tipo === "anular-mes") && ["llego", "no-llegara"].includes(ocurrenciaEstado(item).id)) return { ok: false, motivo: "ya-respondida" };
  const antesFechas = storageGet(storageKey("ocurrencia-fechas"), "");
  const efecto = resolved.efecto;
  let undo = () => {};
  let message = "";
  if (efecto.tipo === "real") {
    const applied = expectedApplySetActual({ kind, seriesKey: resolved.serie, month: resolved.mes, amount: efecto.importe });
    if (!applied) return { ok: false, motivo: "partida-no-encontrada" };
    expectedPersistActuals(kind);
    message = `«${item.label}» registrado: ${money(efecto.importe, true)}.`;
    undo = () => {
      if (applied.before.actual === undefined) delete applied.actuals[applied.actualKey]; else applied.actuals[applied.actualKey] = applied.before.actual;
      if (applied.before.override) seriesOverrides[applied.overrideKey] = applied.before.override; else delete seriesOverrides[applied.overrideKey];
      expectedPersistActuals(kind);
    };
  } else if (efecto.tipo === "anular-mes") {
    const key = overrideKeyForRow(row, month);
    const previo = seriesOverrides[key] ? { ...seriesOverrides[key] } : undefined;
    seriesOverrides[key] = { deleted: true };
    saveSeriesOverrides();
    message = `«${item.label}» no llegará este mes: la previsión ya no lo cuenta en ${ledgerMonthLabel(resolved.mes)}. Los demás meses siguen igual.`;
    undo = () => { if (previo) seriesOverrides[key] = previo; else delete seriesOverrides[key]; saveSeriesOverrides(); };
  } else {
    const hecho = saveOcurrenciaFecha({ serie: resolved.serie, mes: resolved.mes, kind: resolved.kind, from: efecto.from, date: efecto.date, today, margen });
    if (!hecho.ok) return hecho;
    message = efecto.date ? `«${item.label}» se mueve al ${displayShortDate(efecto.date)}, solo esta vez.${efecto.date.slice(0, 7) === resolved.mes ? "" : ` Sigue contando en ${agendaRegistrarMesTexto(resolved.mes)}.`}` : `«${item.label}» vuelve a su fecha.`;
    undo = () => { storageSet(storageKey("ocurrencia-fechas"), antesFechas); };
  }
  refreshAllSectionsAfterDataChange();
  showUndoToast(message, () => { if (laboratorioWriteGuard("Deshacer la respuesta")) return; undo(); refreshAllSectionsAfterDataChange(); alDeshacer?.(); });
  announceStatus(message);
  return { ok: true, adelanto: Boolean(resolved.adelanto) };
}

// Las partidas que se esperan: ingresos y gastos del mes anterior y del actual, con la fecha que el plan les da y lo bien que la sabe.
function expectedMovementExpectations(today) {
  const currentKey = today.slice(0, 7);
  const expectations = [];
  [expectedPreviousMonthKey(currentKey, 1), currentKey].forEach((key) => {
    // El mes anterior fuera de la previsión (saldos ya puestos este mes): solo lo movido con fecha a este mes que sigue vivo (views/llegara-tarde.js).
    const soloSeries = monthByKey(key) ? null : globalThis.llegaraTardeSeriesArrastradas?.(key) || new Set();
    const month = soloSeries ? (soloSeries.size ? expectedMonthByKey(key) : null) : monthByKey(key);
    if (!month) return;
    ["income", "expense"].forEach((kind) => {
      planningSectionsForMonth(kind, month).forEach((section) => {
        section.rows.forEach((row) => {
          // El gasto variable y la asignación personal llegan repartidos por el mes: no hay un recibo que esperar.
          if (kind === "expense" && (section.name === VARIABLE_OPERATIONAL_SECTION || isVariableOperationalRow(row))) return;
          if (soloSeries && !soloSeries.has(seriesKeyForRow(row))) return;
          const info = actualAwareInfo(row, month);
          const planned = Number(info.planned || 0);
          if (!(planned > 0) && !info.hasActual) return;
          const original = { ignoreDeferral: true }; // se pregunta por la fecha de siempre, no por la movida
          const timing = kind === "income" ? timingEngine().incomeTimingForRow(row, month, planned, original) : timingEngine().expenseTimingForRow(row, month, planned, original);
          const fromMovements = kind === "income" ? timingEngine().incomeTimingFromMovements(row, month, planned) : timingEngine().expenseTimingFromMovements(row, month, planned);
          const history = kind === "expense"
            ? [1, 2, 3, 4, 5, 6].map((back) => timingEngine().expenseTimingFromMovements(row, { key: expectedPreviousMonthKey(key, back) }, planned)).filter(Boolean).map((found) => ({ date: found.date, amount: planned }))
            : [];
          // PV-3: una ocurrencia movida «solo esta vez» (PV-1) se espera el día al que se movió, y ese día es seguro (lo dijo el hogar): no se pregunta por la fecha original.
          const movida = expectedRescheduleForRow(row, month);
          expectations.push({
            id: `${seriesKeyForRow(row)}|${key}`, kind, seriesKey: seriesKeyForRow(row), label: displayLabelForRow(row), month: key,
            expectedDate: movida ? movida.date : timing.date, certain: Boolean(movida) || timing.confidence === "rule" || timing.confidence === "declared",
            plannedAmount: planned, arrived: Boolean(info.hasActual || fromMovements), hasActual: Boolean(info.hasActual), cancelled: info.status === "cancelled", history,
          });
        });
      });
    });
  });
  return expectations;
}

function expectedMovementsResult() {
  const engine = globalThis.FinanceCanonicalExpectedMovements;
  if (!engine || typeof baseData === "undefined" || !baseData) return null;
  const today = isoLocalDate(new Date());
  // Fase 4: lo que está por revisar entre el mes movido y el propio (views/llegara-tarde.js) ya tiene su pregunta «¿De qué mes es?»: no se pregunta dos veces.
  const enRevision = globalThis.llegaraTardeEnRevision?.();
  const expectations = expectedMovementExpectations(today).filter((e) => !enRevision?.has(e.id));
  return engine.detect({ today, ledgerCoveredUntil: expectedLedgerCoveredUntil(), coveredRanges: expectedLedgerCoveredRanges(), answers: loadExpectedAnswers(), expectations });
}

function expectedItemHtml(item) {
  // Fase 4 (views/llegara-tarde.js): «Llegará tarde» / «Aún no» abren el selector de fecha en el sitio de los botones.
  if (globalThis.llegaraTardeEditando?.(item.id)) return globalThis.llegaraTardeHtml(item);
  const buttons = item.responses.map((response) => `<button type="button" class="e19-btn e19-btn-secondary" data-home-expected="${escapeHtml(item.id)}" data-expected-response="${escapeHtml(response.key)}">${escapeHtml(response.label)}</button>`).join("");
  if (expectedAmountEditing === item.id) {
    return `<span class="cuadro-mandos-controls"><label>Importe que llegó (€) <input type="text" inputmode="decimal" autocomplete="off" data-expected-amount="${escapeHtml(item.id)}" value="${escapeHtml(String(item.plannedAmount).replace(".", ","))}" /></label>
      <button type="button" class="e19-btn e19-btn-primary" data-home-expected="${escapeHtml(item.id)}" data-expected-response="yesOtherSave">Guardar</button>
      <button type="button" class="e19-btn e19-btn-secondary" data-home-expected="${escapeHtml(item.id)}" data-expected-response="yesOtherCancel">Cancelar</button></span>`;
  }
  return `<span class="cuadro-mandos-controls" role="group" aria-label="Responder: ${escapeHtml(item.label)}">${buttons}</span>`;
}

function expectedItemText(item) {
  const dateText = displayShortDate(item.expectedDate);
  const late = `${item.daysLate} día${item.daysLate === 1 ? "" : "s"} de retraso`;
  if (item.kind === "income") {
    return `Se esperaba el ${dateText} (${late}) · previsto ${money(item.plannedAmount, true)}.${item.snoozeCount ? ` Llevas ${item.snoozeCount} ${item.snoozeCount === 1 ? "aplazamiento" : "aplazamientos"}.` : ""}`;
  }
  const history = item.history.length ? ` Últimos cargos: ${item.history.map((point) => displayShortDate(point.date)).join(", ")}.` : "";
  return `Solía cargarse hacia el ${dateText} (${late}) · ${money(item.plannedAmount, true)}.${history}${item.snoozeCount ? ` Llevas ${item.snoozeCount} ${item.snoozeCount === 1 ? "aplazamiento" : "aplazamientos"}.` : ""} Si es una póliza o una domiciliación, mira que no se haya quedado sin pagar.`;
}

// ---- DEC-12: confirmar solos los esperados que ya están en el extracto (solo al importar; decisión del hogar del 19/11/2026) ----
const EXPECTED_AUTO_STORE = "expected-auto"; // en la copia (BACKUP_LOCAL_STORES): lo confirmado solo y las parejas que el hogar descartó
const EXPECTED_AUTO_MAX = 60;

function loadExpectedAuto() {
  try {
    const raw = JSON.parse(storageGet(storageKey(EXPECTED_AUTO_STORE), "null"));
    return {
      confirmed: Array.isArray(raw?.confirmed) ? raw.confirmed.filter((entry) => entry && entry.movementId && entry.expectationId) : [],
      rejected: Array.isArray(raw?.rejected) ? raw.rejected.map(String) : [],
    };
  } catch {
    return { confirmed: [], rejected: [] };
  }
}

function saveExpectedAuto(store) {
  storageSet(storageKey(EXPECTED_AUTO_STORE), JSON.stringify({ confirmed: store.confirmed.slice(0, EXPECTED_AUTO_MAX), rejected: store.rejected.slice(0, 300) }));
}

// Dentro del lote de la importación (importar-extracto-ui.js), antes de pasar los movimientos a los reales: los que entran sin
// partida y casan sin duda con un esperado se clasifican en su partida, solo ese movimiento. «Deshacer» de la importación lo
// devuelve todo. Devuelve lo confirmado.
function expectedAutoConfirmOnImport(incoming) {
  const engine = globalThis.FinanceCanonicalExpectedMovements;
  if (!engine?.autoConfirm || !Array.isArray(incoming) || !incoming.length || typeof baseData === "undefined" || !baseData) return [];
  const today = isoLocalDate(new Date());
  const movements = incoming
    .filter((transaction) => Number(transaction.amount) && !mappingForMovement(transaction) && !(typeof movementIsInternalTransfer === "function" && movementIsInternalTransfer(transaction)))
    .map((transaction) => ({ id: transactionIdentity(transaction), date: String(transaction.date || "").slice(0, 10), amount: Number(transaction.amount) }));
  if (!movements.length) return [];
  const store = loadExpectedAuto();
  const { confirmed } = engine.autoConfirm({ expectations: expectedMovementExpectations(today), movements, rejected: store.rejected });
  const hechos = confirmed.filter((entry) => {
    const row = planningRowBySeriesKey(entry.kind, entry.seriesKey);
    if (!row) return false;
    movementMappings[entry.movementId] = { kind: entry.kind, rowKey: entry.seriesKey, label: displayLabelForRow(row), auto: "DEC-12", updatedAt: new Date().toISOString() };
    return true;
  });
  if (!hechos.length) return [];
  store.confirmed = [...hechos.map((entry) => ({ ...entry, at: today, seen: false })), ...store.confirmed.filter((old) => !hechos.some((entry) => entry.movementId === old.movementId))];
  saveExpectedAuto(store);
  return hechos;
}

// Lo confirmado solo que el hogar aún no ha visto, si el movimiento sigue en esa partida por esta confirmación.
function expectedAutoPendientes() {
  return loadExpectedAuto().confirmed.filter((entry) => !entry.seen && movementMappings?.[entry.movementId]?.auto === "DEC-12");
}

function expectedAutoHtml(pendientes) {
  const filas = pendientes.map((entry) => `<li>${escapeHtml(entry.label)} · ${escapeHtml(displayShortDate(entry.date))} · ${money(entry.amount, true)}
      <button type="button" class="link-button" data-expected-auto-reject="${escapeHtml(entry.movementId)}">No era esto</button></li>`).join("");
  return `<details class="expected-auto"><summary>Ver ${pendientes.length === 1 ? "cuál" : "cuáles"}</summary><ul>${filas}</ul></details>
    <button type="button" class="e19-btn e19-btn-secondary" data-expected-auto-seen="1">Entendido</button>`;
}

function expectedAutoInboxItem() {
  const pendientes = expectedAutoPendientes();
  if (!pendientes.length) return null;
  const n = pendientes.length;
  return {
    id: "decision-inbox-expected-auto", source: "Cobros y cargos", tone: "good",
    title: `${n} ${n === 1 ? "confirmado solo" : "confirmados solos"}`,
    text: `${n === 1 ? "Estaba" : "Estaban"} en el extracto por su importe (± 2 %) y en su fecha: ya ${n === 1 ? "cuenta" : "cuentan"} como real. Si alguno no era, «No era esto» lo devuelve.`,
    target: "movements", html: expectedAutoHtml(pendientes),
  };
}

function expectedAutoRefresh() {
  saveMovementMappings();
  applyMovementMappingsToActuals();
  saveIncomeActuals();
  saveExpenseActuals();
  refreshAllSectionsAfterDataChange();
  renderDecisionInboxCard();
}

// «No era esto»: el movimiento vuelve a no tener partida, esa pareja no se vuelve a confirmar sola y, si toca, vuelve la pregunta.
function expectedAutoReject(movementId) {
  const store = loadExpectedAuto();
  const entry = store.confirmed.find((item) => item.movementId === movementId);
  if (!entry) return;
  const antesStore = { confirmed: [...store.confirmed], rejected: [...store.rejected] };
  const antesRegla = movementMappings[movementId] ? { ...movementMappings[movementId] } : null;
  if (antesRegla?.auto === "DEC-12") delete movementMappings[movementId];
  store.rejected = [`${entry.expectationId}|${movementId}`, ...store.rejected.filter((pair) => pair !== `${entry.expectationId}|${movementId}`)];
  store.confirmed = store.confirmed.filter((item) => item.movementId !== movementId);
  saveExpectedAuto(store);
  expectedAutoRefresh();
  const message = `«${entry.label}»: ese movimiento ya no cuenta como su real y no se volverá a confirmar solo. Si toca, se preguntará como siempre.`;
  showUndoToast(message, () => {
    if (antesRegla) movementMappings[movementId] = antesRegla;
    saveExpectedAuto(antesStore);
    expectedAutoRefresh();
  });
  announceStatus(message);
}

function expectedAutoSeen() {
  const store = loadExpectedAuto();
  store.confirmed = store.confirmed.map((entry) => ({ ...entry, seen: true }));
  saveExpectedAuto(store);
  renderDecisionInboxCard();
}

// Lo que se suma a la bandeja única de Hoy (`decisionInboxItems`).
function expectedMovementInboxItems() {
  try {
    const result = expectedMovementsResult();
    const auto = expectedAutoInboxItem();
    if (!result || result.status !== "ok") return auto ? [auto] : [];
    const items = result.items.map((item) => ({
      id: `decision-inbox-expected-${item.id}`, source: item.kind === "income" ? "Cobro esperado" : "Cargo esperado", tone: "warn",
      title: item.kind === "income" ? `¿Ha llegado «${item.label}»?` : `«${item.label}» no ha llegado`,
      text: expectedItemText(item), target: "registrar", html: expectedItemHtml(item),
    }));
    items.unshift(...(globalThis.llegaraTardeRevisarItems?.() || [])); // fase 4: «¿De qué mes es?» (views/llegara-tarde.js)
    if (auto) items.unshift(auto);
    if (result.overflow > 0) items.push({ id: "decision-inbox-expected-more", source: "Cobros y cargos", tone: "warn", title: `${result.overflow} más por responder`, text: "Responde estas y aparecerán las siguientes.", target: "registrar" });
    return items;
  } catch (error) {
    console.error(`expectedMovementInboxItems: ${error.message}`);
    return [];
  }
}

// ---- ejecutar la respuesta ----
function expectedApplySetActual(effect) {
  const row = rowForSeriesKey(effect.seriesKey);
  const month = expectedMonthByKey(effect.month);
  if (!row || !month) return null;
  const actuals = actualsForKind(effect.kind);
  const actualKey = actualKeyForRow(row, month);
  const overrideKey = overrideKeyForRow(row, month);
  const before = { actual: actuals[actualKey], override: seriesOverrides[overrideKey] ? { ...seriesOverrides[overrideKey] } : undefined };
  actuals[actualKey] = effect.amount;
  const next = { ...(seriesOverrides[overrideKey] || {}) };
  delete next.deleted; delete next.actual; delete next.actualStatus;
  if (Object.keys(next).length) seriesOverrides[overrideKey] = next; else delete seriesOverrides[overrideKey];
  return { before, actuals, actualKey, overrideKey };
}

function expectedPersistActuals(kind) {
  storageSet(storageKey(kind === "income" ? "incomeActuals" : "expenseActuals"), JSON.stringify(actualsForKind(kind)));
  saveSeriesOverrides();
}

function expectedApplyDeleteFrom(effect) {
  const row = rowForSeriesKey(effect.seriesKey);
  if (!row) return null;
  const months = selectableMonths().filter((month) => month.key >= effect.fromMonth);
  const before = months.map((month) => [overrideKeyForRow(row, month), seriesOverrides[overrideKeyForRow(row, month)] ? { ...seriesOverrides[overrideKeyForRow(row, month)] } : undefined]);
  months.forEach((month) => { seriesOverrides[overrideKeyForRow(row, month)] = { deleted: true }; });
  return { before, count: months.length };
}

function answerExpectedMovement(itemId, response, typedAmount = null) {
  const engine = globalThis.FinanceCanonicalExpectedMovements;
  const result = expectedMovementsResult();
  const item = result?.items.find((candidate) => candidate.id === itemId);
  if (!engine || !item) return;
  const today = isoLocalDate(new Date());
  const resolved = engine.resolve({ item, response, today, amount: typedAmount });
  if (!resolved.ok) { announceStatus(resolved.reason === "falta el importe" ? "Escribe el importe que llegó." : "No se pudo registrar la respuesta."); return; }
  const previousAnswers = loadExpectedAnswers();
  let undo = () => {};
  let message = "";
  if (resolved.effect.type === "setActual") {
    const applied = expectedApplySetActual(resolved.effect);
    if (!applied) { announceStatus("No se encontró la partida; revísala en Registrar el mes."); return; }
    expectedPersistActuals(resolved.effect.kind);
    message = `«${item.label}» registrado: ${money(resolved.effect.amount, true)}.`;
    undo = () => {
      if (applied.before.actual === undefined) delete applied.actuals[applied.actualKey]; else applied.actuals[applied.actualKey] = applied.before.actual;
      if (applied.before.override) seriesOverrides[applied.overrideKey] = applied.before.override; else delete seriesOverrides[applied.overrideKey];
      expectedPersistActuals(resolved.effect.kind);
    };
  } else if (resolved.effect.type === "deleteFrom") {
    const applied = expectedApplyDeleteFrom(resolved.effect);
    if (!applied) { announceStatus("No se encontró la partida; revísala en Registrar el mes."); return; }
    saveSeriesOverrides();
    message = `«${item.label}» anulado desde ${ledgerMonthLabel(resolved.effect.fromMonth)}: ${applied.count} ${applied.count === 1 ? "mes" : "meses"} menos en la previsión.`;
    undo = () => { applied.before.forEach(([key, value]) => { if (value) seriesOverrides[key] = value; else delete seriesOverrides[key]; }); saveSeriesOverrides(); };
  } else if (resolved.patch?.type === "moved") {
    message = `«${item.label}»: no se volverá a preguntar por ese recibo. La previsión sigue contando la salida.`;
  } else {
    message = `Vale: te lo vuelvo a preguntar el ${displayShortDate(resolved.patch.until)}. Hasta entonces la previsión lo cuenta ese día.`;
  }
  if (resolved.patch) saveExpectedAnswers(engine.prune(engine.applyPatch(previousAnswers, resolved.patch), today));
  expectedAmountEditing = "";
  globalThis.llegaraTardeReiniciar?.(); // «No sé cuándo» (o cualquier otra respuesta) cierra el selector de fecha
  if (resolved.effect.type !== "none" || resolved.patch?.type === "snooze") refreshAllSectionsAfterDataChange(); // las fechas de la previsión cambian
  if (resolved.effect.type === "none") renderDecisionInboxCard(); // la tarjeta no repinta por las respuestas: se hace aquí
  showUndoToast(message, () => {
    undo();
    saveExpectedAnswers(previousAnswers);
    refreshAllSectionsAfterDataChange();
    renderDecisionInboxCard();
  });
  announceStatus(message);
}

// La misma pregunta puede estar pintada en más de un sitio (bandeja de Movimientos, Repaso semanal): el campo que vale
// es el que se ve.
function expectedVisibleAmountInput(id) {
  const inputs = [...document.querySelectorAll(`[data-expected-amount="${CSS.escape(id)}"]`)];
  return inputs.find((input) => input.offsetParent !== null || input.closest("dialog[open]")) || inputs[0] || null;
}

// Una sola vez, por delegación: los botones de la bandeja.
function attachEsperados(doc) {
  if (!doc || doc.__esperadosAttached) return false;
  doc.__esperadosAttached = true;
  doc.addEventListener("click", (event) => {
    const reject = event.target?.closest?.("[data-expected-auto-reject]");
    if (reject) { expectedAutoReject(reject.dataset.expectedAutoReject); return; }
    if (event.target?.closest?.("[data-expected-auto-seen]")) { expectedAutoSeen(); return; }
    const button = event.target?.closest?.("[data-home-expected]");
    if (!button) return;
    const id = button.dataset.homeExpected;
    const response = button.dataset.expectedResponse;
    if (response === "yesOther") { expectedAmountEditing = id; renderDecisionInboxCard(); expectedVisibleAmountInput(id)?.focus(); return; }
    if (response === "yesOtherCancel") { expectedAmountEditing = ""; renderDecisionInboxCard(); return; }
    if (response === "yesOtherSave") { answerExpectedMovement(id, "yesOther", (button.closest(".cuadro-mandos-controls")?.querySelector("[data-expected-amount]") || expectedVisibleAmountInput(id))?.value ?? ""); return; }
    // Fase 4: «Llegará tarde» / «Aún no» abren el selector de fecha (views/llegara-tarde.js); «No sé cuándo» (data-expected-sin-fecha) aplaza como siempre.
    if ((response === "late" || response === "notYet") && !button.dataset.expectedSinFecha && globalThis.llegaraTardeAbrir?.(id)) return;
    answerExpectedMovement(id, response);
  });
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target?.dataset?.expectedAmount) { event.preventDefault(); answerExpectedMovement(event.target.dataset.expectedAmount, "yesOther", event.target.value); }
  });
  return true;
}
