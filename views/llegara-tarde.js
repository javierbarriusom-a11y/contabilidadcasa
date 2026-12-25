// views/llegara-tarde.js — fase 4 del mandato del propietario (20/12/2026): «Llegará tarde» (cargos) y «Aún no» (cobros) con fecha elegida.
// docs/LLEGARA_TARDE_Y_SOLO_ESTA_VEZ_2026-12-19.md §3 y §4. Decisión de Codex: el mismo selector individual de PV-1 (mover «solo esta vez»), hasta el
// DÍA 10 INCLUSIVE del mes siguiente y solo desde la bandeja (la Agenda sigue limitada al mismo mes); lo movido manda en motor y estado; mover borra el
// aplazamiento de esa `serie|mes` y «Deshacer» deja los dos almacenes byte a byte como estaban; «No sé cuándo» es el aplazamiento automático de siempre.
//
// Revisión de Codex (20/12/2026): «Deshacer» revierte solo la entrada de esa `serie|mes` si después cambió otra cosa (y no toca nada si cambió la propia);
// con los saldos ya en el mes siguiente, lo movido que no ha llegado se arrastra a la previsión (`llegaraTardeArrastrar`, desde canonicalEngineInput); al
// importar, un real del mes siguiente que encaja con lo movido cuenta para su mes y, si encaja también con la mensualidad propia, queda por revisar
// (`llegaraTardeImputarAlImportar`, `llegaraTardeRevisarItems`). El Repaso semanal se repinta con el selector abierto.
//
// Script de pantalla: se carga después de esperados-ui.js y comparte su ámbito (loadExpectedAnswers, saveExpectedAnswers, loadOcurrenciaFechas,
// expectedMovementsResult, renderDecisionInboxCard, storageKey, money…). El cálculo (rango, validación, aviso del mínimo, qué escribir) es puro y vive en
// canonical-ocurrencias.js. Sin DOM al cargarse: esperados-ui.js llama a `llegaraTardeAbrir` y `llegaraTardeHtml`; las escuchas se ponen una vez.

let llegaraTardeEstado = null; // { id, fecha } de la pregunta cuyo selector está abierto

function llegaraTardeHoy() { return isoLocalDate(new Date()); }

// La bandeja vive en Movimientos (v2 y Tabler) o en Hoy (clásico) y, además, en el paso «Lo que vino» del Repaso semanal, que no se repinta solo.
function llegaraTardeRepintar() {
  renderDecisionInboxCard();
  if (globalThis.document?.getElementById("repasoV2")?.open && typeof repasoV2Render === "function") repasoV2Render();
}

function llegaraTardeSuma(iso, dias) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

function llegaraTardeItem(id) {
  return expectedMovementsResult()?.items.find((candidate) => candidate.id === id) || null;
}

/** ¿Está abierto el selector de esta pregunta? (esperados-ui.js pinta entonces el selector en lugar de los botones). */
function llegaraTardeEditando(id) {
  return Boolean(llegaraTardeEstado && llegaraTardeEstado.id === id);
}

// La fecha propuesta: la del aplazamiento de siempre (hoy + 3 los cargos, hoy + 2 los cobros), editable.
function llegaraTardePropuesta(item, today) {
  const dias = globalThis.FinanceCanonicalExpectedMovements?.DEFAULTS?.snoozeDays?.[item.kind === "income" ? "income" : "expense"] || (item.kind === "income" ? 2 : 3);
  return llegaraTardeSuma(today, dias);
}

function llegaraTardeValidar(item, fecha, today) {
  return globalThis.FinanceCanonicalOcurrencias.validarMovimiento({
    kind: item.kind === "income" ? "income" : "outflow", from: item.expectedDate, to: fecha, today, mes: item.month, margen: "dia10",
  });
}

function llegaraTardeError(check) {
  if (check.ok) return "";
  if (check.motivo === "mas-alla-del-10") return `Como mucho, el ${displayShortDate(check.limite)}. Si no sabes cuándo llegará, pulsa «No sé cuándo».`;
  if (check.motivo === "pasado") return "Elige un día a partir de mañana.";
  if (check.motivo === "igual") return "Elige un día distinto del previsto.";
  return "Indica una fecha válida.";
}

function llegaraTardeFilas() {
  const runs = typeof canonicalDailyEngineRuns !== "undefined" ? canonicalDailyEngineRuns : null;
  return runs?.active?.rows?.length ? runs.active.rows : runs?.base?.rows || [];
}

/** El aviso del mínimo antes de aplicar: el punto más bajo de los próximos 12 meses, ahora y con la fecha elegida. */
function llegaraTardeMinimoTexto(item, fecha, today) {
  const aviso = globalThis.FinanceCanonicalOcurrencias.avisoMinimo({
    rows: llegaraTardeFilas(), today, serie: item.seriesKey, kind: item.kind === "income" ? "income" : "outflow", from: item.expectedDate, to: fecha,
  });
  if (!aviso) return "No he podido calcular el efecto en el punto más bajo previsto; puedes aplicar igual y deshacerlo.";
  const cifra = (punto) => `${money(punto.importe)} el ${displayShortDate(punto.fecha)}`;
  return aviso.cambia
    ? `Punto más bajo previsto (12 meses): pasa de ${cifra(aviso.antes)} a ${cifra(aviso.despues)}.`
    : `El punto más bajo previsto (12 meses) no cambia: ${cifra(aviso.antes)}.`;
}

/** El efecto en el punto más bajo y, si el retraso deja el total bajo el suelo o la cuenta corriente bajo su mínimo, el aviso de «Mover fecha» de la Agenda. */
function llegaraTardeEfectoHtml(item, fecha, today) {
  const bajo = typeof agendaFechaBajoSuelo === "function" ? agendaFechaBajoSuelo({ serie: item.seriesKey, kind: item.kind, from: item.expectedDate, to: fecha }) : "";
  return `${escapeHtml(llegaraTardeMinimoTexto(item, fecha, today))}${bajo ? ` <strong class="agenda-fecha-bajo">${escapeHtml(bajo)}</strong>` : ""}`;
}

/** El selector, en el sitio de los botones de la pregunta (bandeja de Movimientos con v2 y Tabler; bandeja de Hoy con el clásico; Repaso semanal). */
function llegaraTardeHtml(item) {
  const today = llegaraTardeHoy();
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!O) return "";
  const fecha = llegaraTardeEstado?.fecha || llegaraTardePropuesta(item, today);
  const limite = O.limiteLlegaraTarde(item.month);
  const check = llegaraTardeValidar(item, fecha, today);
  const base = `expFecha${String(item.id).replace(/[^A-Za-z0-9_-]/g, "")}`;
  const error = llegaraTardeError(check);
  const ingreso = item.kind === "income";
  const original = ingreso ? "notYet" : "late";
  return `<div class="expected-fecha" role="group" aria-labelledby="${base}T" data-expected-fecha-caja="${escapeHtml(item.id)}">
      <p class="expected-fecha-titulo" id="${base}T"><strong>¿Cuándo ${ingreso ? "llegará" : "se cargará"}?</strong> Solo esta vez: el importe y los demás meses no cambian.</p>
      <label class="expected-fecha-etiqueta" for="${base}">Nueva fecha</label>
      <input type="date" class="expected-fecha-campo" id="${base}" min="${escapeHtml(llegaraTardeSuma(today, 1))}" max="${escapeHtml(limite)}" value="${escapeHtml(fecha)}"
        aria-describedby="${base}A ${base}E" aria-invalid="${error ? "true" : "false"}" data-expected-fecha="${escapeHtml(item.id)}" />
      <p class="expected-fecha-ayuda" id="${base}A">Desde mañana hasta el ${escapeHtml(displayShortDate(limite))}. Sigue contando en ${escapeHtml(ledgerMonthLabel(item.month))}.</p>
      <p class="expected-fecha-error" id="${base}E" data-expected-fecha-error${error ? "" : " hidden"}>${escapeHtml(error)}</p>
      <p class="expected-fecha-minimo" role="status" aria-live="polite" data-expected-fecha-minimo>${check.ok ? llegaraTardeEfectoHtml(item, fecha, today) : ""}</p>
      <span class="cuadro-mandos-controls">
        <button type="button" class="e19-btn e19-btn-primary" data-expected-fecha-accion="aplicar" data-expected-fecha-id="${escapeHtml(item.id)}">Aplicar</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-home-expected="${escapeHtml(item.id)}" data-expected-response="${original}" data-expected-sin-fecha="1">No sé cuándo</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-expected-fecha-accion="cancelar" data-expected-fecha-id="${escapeHtml(item.id)}">Cancelar</button>
      </span>
    </div>`;
}

// Con el Repaso abierto (un diálogo modal encima), lo que vale es lo de dentro del diálogo; si no, lo que se ve.
function llegaraTardeVisible(selector) {
  const nodos = [...document.querySelectorAll(selector)];
  return nodos.find((nodo) => nodo.closest("dialog[open]")) || nodos.find((nodo) => nodo.offsetParent !== null && !document.querySelector("dialog[open]")) || null;
}

function llegaraTardeBotonOriginal(id) {
  const sel = `[data-home-expected="${CSS.escape(id)}"]`;
  return llegaraTardeVisible(`${sel}[data-expected-response="late"]:not([data-expected-sin-fecha]), ${sel}[data-expected-response="notYet"]:not([data-expected-sin-fecha])`);
}

// Tras repintar, el foco vuelve a la bandeja. La pantalla puede repintarse justo después (el Repaso repinta en su propio turno tras cada respuesta):
// se vuelve a poner en el turno siguiente si el nodo enfocado ya no está o es otro.
function llegaraTardeEnfocar(buscar) {
  const intentar = () => { const nodo = buscar(); if (nodo && document.activeElement !== nodo) nodo.focus(); return Boolean(nodo); };
  intentar();
  setTimeout(intentar, 0);
}

/** «Llegará tarde» / «Aún no»: abre el selector con la fecha propuesta y lleva el foco al campo. */
function llegaraTardeAbrir(id) {
  const item = llegaraTardeItem(id);
  const O = globalThis.FinanceCanonicalOcurrencias;
  // canonical-ocurrencias.js va versionado (?v=20261220f4): ya no hace falta comprobar que trae las funciones nuevas. Sin el motor, se aplaza como siempre.
  if (!item || !O) return false;
  llegaraTardeEstado = { id, fecha: llegaraTardePropuesta(item, llegaraTardeHoy()) };
  llegaraTardeRepintar();
  llegaraTardeEnfocar(() => llegaraTardeVisible(`[data-expected-fecha="${CSS.escape(id)}"]`));
  return true;
}

function llegaraTardeCerrar(id) {
  llegaraTardeEstado = null;
  llegaraTardeRepintar();
  llegaraTardeEnfocar(() => llegaraTardeBotonOriginal(id));
}

// Lo que había guardado, tal cual (null si la clave no existía), para que «Deshacer» lo deje byte a byte como estaba.
function llegaraTardeCrudo(key) {
  const pendiente = guardadoPendiente(key);
  if (pendiente !== null) return pendiente;
  try { return window.localStorage.getItem(key); } catch { return Object.prototype.hasOwnProperty.call(memoryStorage, key) ? memoryStorage[key] : null; }
}

function llegaraTardeRestaurar(key, raw) {
  if (raw === undefined) return; // no tocar
  if (raw !== null) { storageSet(key, raw); return; }
  try { window.localStorage.removeItem(key); } catch { /* sin almacenamiento */ }
  delete memoryStorage[key];
  guardadoFallido(key); // si no había cabido, que no vuelva en el siguiente guardado
  if (isBackupLocalStoreKey(key)) scheduleLocalStoreSync();
}

function llegaraTardeAplicar(id, boton) {
  const item = llegaraTardeItem(id);
  const caja = boton?.closest("[data-expected-fecha-caja]");
  const campo = caja?.querySelector("[data-expected-fecha]");
  if (!item || !campo) { announceStatus("La pregunta ha cambiado: vuelve a abrirla."); return; }
  const O = globalThis.FinanceCanonicalOcurrencias;
  const today = llegaraTardeHoy();
  const fecha = campo.value;
  const check = llegaraTardeValidar(item, fecha, today);
  if (!check.ok) { llegaraTardeActualizar(campo); campo.focus(); return; }
  const claveFechas = storageKey(O.FECHAS_STORE);
  const claveRespuestas = storageKey(EXPECTED_ANSWERS_STORE);
  const crudoFechas = llegaraTardeCrudo(claveFechas);
  const crudoRespuestas = llegaraTardeCrudo(claveRespuestas);
  const previa = O.fechaMovida(loadOcurrenciaFechas(), item.seriesKey, item.month);
  const plan = O.planLlegaraTarde({ fechas: loadOcurrenciaFechas(), answers: loadExpectedAnswers(), serie: item.seriesKey, mes: item.month, from: previa?.from || item.expectedDate, date: fecha, now: new Date().toISOString() });
  if (!plan.ok) { announceStatus("No se pudo guardar la fecha. Revisa la fecha y vuelve a intentarlo."); return; }
  storageSet(claveFechas, JSON.stringify(plan.fechas));
  if (plan.answers) saveExpectedAnswers(plan.answers);
  const despues = { fechas: llegaraTardeCrudo(claveFechas), respuestas: llegaraTardeCrudo(claveRespuestas) };
  llegaraTardeEstado = null;
  refreshAllSectionsAfterDataChange();
  llegaraTardeRepintar();
  const ingreso = item.kind === "income";
  const message = `«${item.label}» se ${ingreso ? "espera" : "cargará"} el ${displayShortDate(fecha)}, solo esta vez. Sigue contando en ${ledgerMonthLabel(item.month)}.`;
  showUndoToast(message, () => llegaraTardeDeshacer({ id, item, clave: plan.clave, claveFechas, claveRespuestas, antes: { fechas: crudoFechas, respuestas: crudoRespuestas }, despues }));
  announceStatus(message);
  // La pregunta ya no está (no se vuelve a preguntar antes del día elegido): el foco va a la siguiente o, si no hay, a «Deshacer».
  llegaraTardeEnfocar(() => llegaraTardeVisible("[data-home-expected]") || qs("undoToastButton"));
}

// «Deshacer» por clave (revisión de Codex): sin cambios posteriores, los dos almacenes vuelven byte a byte; con otros cambios (otra ocurrencia movida, otra
// respuesta, la nube), solo se revierte la entrada de esa `serie|mes`; si la propia entrada cambió desde entonces, o el hogar activo ya no es el mismo, no se toca
// nada y se dice (canonical-ocurrencias.js deshacerLlegaraTarde).
function llegaraTardeDeshacer({ id, item, clave, claveFechas, claveRespuestas, antes, despues }) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  const mismoHogar = storageKey(O.FECHAS_STORE) === claveFechas && storageKey(EXPECTED_ANSWERS_STORE) === claveRespuestas;
  const plan = mismoHogar
    ? O.deshacerLlegaraTarde({ clave, antes, despues, ahora: { fechas: llegaraTardeCrudo(claveFechas), respuestas: llegaraTardeCrudo(claveRespuestas) } })
    : { ok: false, invalidada: true, motivo: "otro-hogar" };
  if (!plan.ok) {
    announceStatus(plan.motivo === "otro-hogar"
      ? "No se ha deshecho: ahora estás en otro hogar. Vuelve a él para cambiar la fecha desde la Agenda."
      : `No se ha deshecho: la fecha de «${item.label}» ha cambiado desde entonces. Revísala en la Agenda.`);
    return;
  }
  llegaraTardeRestaurar(claveFechas, plan.fechas);
  llegaraTardeRestaurar(claveRespuestas, plan.respuestas);
  refreshAllSectionsAfterDataChange();
  llegaraTardeRepintar();
  llegaraTardeEnfocar(() => llegaraTardeBotonOriginal(id));
}

// Al cambiar la fecha: el error junto al campo y el aviso del mínimo, sin repintar (el foco sigue en el campo).
function llegaraTardeActualizar(campo) {
  const id = campo.dataset.expectedFecha;
  const item = llegaraTardeItem(id);
  const caja = campo.closest("[data-expected-fecha-caja]");
  if (!item || !caja) return;
  const today = llegaraTardeHoy();
  if (llegaraTardeEstado?.id === id) llegaraTardeEstado.fecha = campo.value;
  const check = llegaraTardeValidar(item, campo.value, today);
  const error = llegaraTardeError(check);
  const nodoError = caja.querySelector("[data-expected-fecha-error]");
  nodoError.textContent = error;
  nodoError.hidden = !error;
  campo.setAttribute("aria-invalid", error ? "true" : "false");
  caja.querySelector("[data-expected-fecha-minimo]").innerHTML = check.ok ? llegaraTardeEfectoHtml(item, campo.value, today) : "";
}

function attachLlegaraTarde(doc) {
  if (!doc || doc.__llegaraTardeAttached) return false;
  doc.__llegaraTardeAttached = true;
  doc.addEventListener("click", (event) => {
    const cruce = event.target?.closest?.("[data-f4-cruce]");
    if (cruce) { llegaraTardeResolverCruce(cruce.dataset.f4Cruce, cruce.dataset.f4Mes, cruce); return; }
    const boton = event.target?.closest?.("[data-expected-fecha-accion]");
    if (!boton) return;
    const id = boton.dataset.expectedFechaId;
    if (boton.dataset.expectedFechaAccion === "cancelar") llegaraTardeCerrar(id);
    else llegaraTardeAplicar(id, boton);
  });
  const alCambiar = (event) => { if (event.target?.dataset?.expectedFecha) llegaraTardeActualizar(event.target); };
  doc.addEventListener("input", alCambiar);
  doc.addEventListener("change", alCambiar);
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target?.dataset?.expectedFecha) {
      event.preventDefault();
      llegaraTardeAplicar(event.target.dataset.expectedFecha, event.target);
    }
    if (event.key === "Escape" && event.target?.closest?.("[data-expected-fecha-caja]")) {
      event.preventDefault();
      llegaraTardeCerrar(event.target.closest("[data-expected-fecha-caja]").dataset.expectedFechaCaja);
    }
  });
  return true;
}

// ---- Cruce de mes (revisión de Codex, 20/12/2026) ---------------------------------------------------------------------------------------------------------

// La partida de `serie` tal como está en ese mes (con su sección, que decide si es coche o financiación), o null.
function llegaraTardeFilaDelMes(serie, month) {
  if (!month) return null;
  const kind = String(serie).split("|")[0] === "income" ? "income" : "expense";
  for (const section of planningSectionsForMonth(kind, month)) {
    const row = section.rows.find((candidate) => seriesKeyForRow(candidate) === serie);
    if (row) return { row, section, kind };
  }
  return null;
}

function llegaraTardeLlego(fila, month, info) {
  if (info.hasActual || info.status === "cancelled") return true;
  const t = timingEngine();
  return Boolean(fila.kind === "income" ? t.incomeTimingFromMovements(fila.row, month, info.planned) : t.expenseTimingFromMovements(fila.row, month, info.planned));
}

/**
 * Para canonicalEngineInput (app.js): con los saldos puestos ya en el mes siguiente, la previsión empieza en ese mes y el anterior no se calcula. Lo que el hogar
 * movió con fecha desde el mes anterior a un día de este y aún no ha llegado se mete en el mes de inicio, con su identidad (serie y mes original) y su
 * importe exacto en caja. Solo lo movido con fecha, no los aplazamientos ni los demás pendientes. Con `useActuals: false` (el plan puro), nada.
 */
function llegaraTardeArrastrar(months, options = {}) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (options.useActuals === false || !O?.arrastres || !Array.isArray(months) || !months.length) return months;
  const lista = O.arrastres(loadOcurrenciaFechas(), months[0].monthKey);
  if (!lista.length) return months;
  const factorIngreso = Number(state?.incomeFactor ?? 1) || 1;
  const factorGasto = Number(state?.expenseFactor ?? 1) || 1;
  const entradas = lista.map((a) => {
    const month = expectedMonthByKey(a.mes);
    const fila = llegaraTardeFilaDelMes(a.serie, month);
    if (!fila || isVariableOperationalRow(fila.row)) return null; // el gasto variable no tiene día: no se mueve
    const info = actualAwareInfo(fila.row, month);
    if (!(Number(info.value) > 0) || llegaraTardeLlego(fila, month, info)) return null; // ya llegó, anulado o sin importe
    const field = fila.kind === "income" ? "income" : isCarPlanningRow(fila.row) ? "car" : isFinancingPlanningRow(fila.section, fila.row) ? "refi" : "fixedCoreSpend";
    const factor = field === "income" ? factorIngreso : field === "fixedCoreSpend" ? factorGasto : 1;
    return { ...a, kind: fila.kind, field, label: displayLabelForRow(fila.row), amount: round2(Number(info.value) * factor) };
  }).filter(Boolean);
  return entradas.length ? O.conArrastres(months, entradas, { factorIngreso, factorGasto }) : months;
}

// El índice de los movimientos con mes elegido (campo `f4` en su clasificación puntual), para que el motor de fechas no los mire uno a uno: se rehace si cambia
// el objeto de clasificaciones o cuando esta vista escribe una. En cada acierto se comprueba que la clasificación sigue siendo esa.
let llegaraTardeIndice = { ref: null, version: -1, mapa: new Map() };
let llegaraTardeVersion = 0;
function llegaraTardeIndiceCruces() {
  const maps = typeof movementMappings !== "undefined" ? movementMappings : null;
  if (llegaraTardeIndice.ref === maps && llegaraTardeIndice.version === llegaraTardeVersion) return llegaraTardeIndice.mapa;
  const mapa = new Map();
  Object.entries(maps || {}).forEach(([id, e]) => {
    if (!e?.f4) return;
    const clave = `${String(e.date || "").slice(0, 10)}|${round2(Math.abs(Number(e.amount) || 0))}`;
    if (!mapa.has(clave)) mapa.set(clave, new Set());
    mapa.get(clave).add(id);
  });
  llegaraTardeIndice = { ref: maps, version: llegaraTardeVersion, mapa };
  return mapa;
}

/** El mes al que cuenta un movimiento real (canonical-timing.js): el elegido al casarlo con lo movido, «» mientras está por revisar, o el de su fecha. */
let llegaraTardeExcluidos = null; // mientras se casa un lote: sus movimientos no cuentan como «ya llegó» de ningún mes (se está decidiendo de cuál son)
function llegaraTardeMesDeMovimiento(t) {
  if (llegaraTardeExcluidos?.size && t && llegaraTardeExcluidos.has(transactionIdentity(t))) return "";
  const mapa = llegaraTardeIndiceCruces();
  if (!mapa.size || !t) return t?.month;
  const ids = mapa.get(`${String(t.date || "").slice(0, 10)}|${round2(Math.abs(Number(t.amount) || 0))}`);
  if (!ids) return t.month;
  const id = transactionIdentity(t);
  const e = ids.has(id) ? movementMappings[id] : null;
  if (!e?.f4) return t.month;
  return Array.isArray(e.revisar) && e.revisar.length ? "" : String(e.mes || t.month);
}

/** Las series del mes `key` movidas con fecha al mes de inicio de la previsión (lo arrastrado): la bandeja las sigue esperando aunque `key` ya no se calcule. */
function llegaraTardeSeriesArrastradas(key) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!O?.arrastres) return new Set();
  return new Set(O.arrastres(loadOcurrenciaFechas(), monthKey(modelStartDate())).filter((a) => a.mes === key).map((a) => a.serie));
}

/** Lo que está por revisar (serie|mes de las dos candidatas): la bandeja no pregunta además por ellas (sin pregunta duplicada). */
function llegaraTardeEnRevision() {
  const set = new Set();
  Object.values(typeof movementMappings !== "undefined" ? movementMappings || {} : {}).forEach((e) => {
    if (e?.f4 && Array.isArray(e.revisar)) e.revisar.forEach((mes) => set.add(`${e.rowKey}|${mes}`));
  });
  return set;
}

/**
 * Al importar (importar-extracto-ui.js, dentro del lote: su «Deshacer» lo devuelve todo), antes de pasar los movimientos a los reales. Un movimiento de una
 * partida cuya ocurrencia del mes anterior está movida a un día de este mes y aún no ha llegado: si encaja con ella y no con la mensualidad propia, cuenta para
 * el mes anterior; si encaja con las dos, queda por revisar (no cuenta en ninguna hasta que el hogar elige en la bandeja); si no, se queda en su mes.
 */
function llegaraTardeImputarAlImportar(incoming) {
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!O?.imputarCruce || !Array.isArray(incoming) || !incoming.length) return [];
  const fechas = loadOcurrenciaFechas();
  if (!Object.keys(fechas.moves).length) return [];
  const hechos = [];
  const ocupadas = new Set(); // serie|mes ya casada en este mismo lote
  llegaraTardeExcluidos = new Set(incoming.map((t) => transactionIdentity(t)));
  try {
  [...incoming].sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach((t) => {
    const amount = Number(t.amount);
    const date = String(t.date || "").slice(0, 10);
    if (!amount || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const mapping = mappingForMovement(t);
    if (!mapping || mapping.split || mapping.mes || mapping.revisar) return;
    const serie = seriesKeyForRow(mapping.row);
    const mesMov = String(t.month || date).slice(0, 7);
    const anterior = expectedPreviousMonthKey(mesMov, 1);
    const movida = O.fechaMovida(fechas, serie, anterior);
    if (!movida || movida.date.slice(0, 7) !== mesMov || isSignedClosedMonthKey(anterior)) return;
    const mAnt = expectedMonthByKey(anterior);
    const mPro = expectedMonthByKey(mesMov);
    const fAnt = llegaraTardeFilaDelMes(serie, mAnt);
    if (!fAnt || fAnt.kind !== mapping.kind) return;
    const infoAnt = actualAwareInfo(fAnt.row, mAnt);
    const fPro = llegaraTardeFilaDelMes(serie, mPro);
    const infoPro = fPro ? actualAwareInfo(fPro.row, mPro) : null;
    const timing = fPro ? (fPro.kind === "income" ? timingEngine().incomeTimingForRow(fPro.row, mPro, infoPro.planned, { ignoreDeferral: true }) : timingEngine().expenseTimingForRow(fPro.row, mPro, infoPro.planned, { ignoreDeferral: true })) : null;
    const r = O.imputarCruce({
      movimiento: { date, amount },
      movida: { mes: anterior, date: movida.date, importe: infoAnt.value, satisfecha: llegaraTardeLlego(fAnt, mAnt, infoAnt) || ocupadas.has(`${serie}|${anterior}`) },
      propia: infoPro ? { mes: mesMov, date: timing?.date || "", importe: infoPro.planned, satisfecha: infoPro.hasActual || infoPro.status === "cancelled" || ocupadas.has(`${serie}|${mesMov}`), cierta: ["rule", "declared"].includes(timing?.confidence) } : null,
    });
    if (!r.decision) return;
    const id = transactionIdentity(t);
    const previo = movementMappings[id] && typeof movementMappings[id] === "object" ? movementMappings[id] : {};
    const entrada = { ...previo, kind: mapping.kind, rowKey: serie, label: displayLabelForRow(mapping.row), auto: previo.auto || "F4", f4: true, date, amount: round2(Math.abs(amount)), mesPropio: mesMov, updatedAt: new Date().toISOString() };
    delete entrada.revisar;
    delete entrada.mes;
    if (r.decision === "movida") { entrada.mes = r.mes; ocupadas.add(`${serie}|${r.mes}`); } else entrada.revisar = r.candidatos;
    movementMappings[id] = entrada;
    hechos.push({ movementId: id, serie, decision: r.decision, mes: r.mes || "", candidatos: r.candidatos || [] });
  });
  } finally { llegaraTardeExcluidos = null; }
  if (hechos.length) llegaraTardeVersion += 1;
  return hechos;
}

/** Las preguntas «¿De qué mes es?» de lo que quedó por revisar, para la bandeja (esperados-ui.js las pone delante de las demás). */
function llegaraTardeRevisarItems() {
  const maps = typeof movementMappings !== "undefined" ? movementMappings || {} : {};
  return Object.entries(maps).filter(([, e]) => e?.f4 && Array.isArray(e.revisar) && e.revisar.length === 2).map(([id, e]) => {
    const [movido, propio] = e.revisar;
    const ingreso = e.kind === "income";
    const movida = globalThis.FinanceCanonicalOcurrencias.fechaMovida(loadOcurrenciaFechas(), e.rowKey, movido);
    const botones = e.revisar.map((mes) => `<button type="button" class="e19-btn e19-btn-secondary" data-f4-cruce="${escapeHtml(id)}" data-f4-mes="${escapeHtml(mes)}">Es el de ${escapeHtml(ledgerMonthLabel(mes))}</button>`).join("");
    return {
      id: `decision-inbox-expected-cruce-${e.rowKey}|${e.date}`, source: ingreso ? "Cobro por revisar" : "Cargo por revisar", tone: "warn",
      title: `¿De qué mes es «${e.label}»?`,
      text: `${ingreso ? "Un cobro" : "Un cargo"} de ${money(e.amount, true)} el ${displayShortDate(e.date)} puede ser el de ${ledgerMonthLabel(movido)}${movida ? ` (movido al ${displayShortDate(movida.date)})` : ""} o el propio de ${ledgerMonthLabel(propio)}. Hasta que lo digas, no cuenta en ninguno de los dos.`,
      target: "movements", html: `<span class="cuadro-mandos-controls" role="group" aria-label="Elegir el mes: ${escapeHtml(e.label)}">${botones}</span>`,
    };
  });
}

function llegaraTardeAplicarReales() {
  saveMovementMappings();
  applyMovementMappingsToActuals();
  saveIncomeActuals();
  saveExpenseActuals();
  llegaraTardeVersion += 1;
  refreshAllSectionsAfterDataChange();
  llegaraTardeRepintar();
}

/** El hogar elige el mes de un movimiento por revisar. «Deshacer» lo devuelve a «por revisar» si nadie lo ha cambiado después. */
function llegaraTardeResolverCruce(id, mes, boton) {
  const e = movementMappings[id];
  if (!e?.f4 || !Array.isArray(e.revisar) || !e.revisar.includes(mes)) { announceStatus("Ese movimiento ya no está por revisar."); return; }
  const antes = { ...e };
  const despues = { ...e, mes, updatedAt: new Date().toISOString() };
  delete despues.revisar;
  movementMappings[id] = despues;
  llegaraTardeAplicarReales();
  const message = `«${e.label}» de ${money(e.amount, true)} cuenta para ${ledgerMonthLabel(mes)}.`;
  showUndoToast(message, () => {
    if (JSON.stringify(movementMappings[id] || null) !== JSON.stringify(despues)) { announceStatus(`No se ha deshecho: «${e.label}» ha cambiado desde entonces.`); return; }
    movementMappings[id] = antes;
    llegaraTardeAplicarReales();
  });
  announceStatus(message);
  if (boton) llegaraTardeEnfocar(() => llegaraTardeVisible("[data-f4-cruce], [data-home-expected]") || qs("undoToastButton"));
}

if (typeof document !== "undefined") attachLlegaraTarde(document);
globalThis.llegaraTardeAbrir = llegaraTardeAbrir;
globalThis.llegaraTardeEditando = llegaraTardeEditando;
globalThis.llegaraTardeHtml = llegaraTardeHtml;
globalThis.llegaraTardeReiniciar = () => { llegaraTardeEstado = null; };
globalThis.llegaraTardeArrastrar = llegaraTardeArrastrar;
globalThis.llegaraTardeMesDeMovimiento = llegaraTardeMesDeMovimiento;
globalThis.llegaraTardeEnRevision = llegaraTardeEnRevision;
globalThis.llegaraTardeSeriesArrastradas = llegaraTardeSeriesArrastradas;
globalThis.llegaraTardeImputarAlImportar = llegaraTardeImputarAlImportar;
globalThis.llegaraTardeRevisarItems = llegaraTardeRevisarItems;
