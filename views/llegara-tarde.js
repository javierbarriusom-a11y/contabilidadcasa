// views/llegara-tarde.js — fase 4 del mandato del propietario (20/12/2026): «Llegará tarde» (cargos) y «Aún no» (cobros) con fecha elegida.
// docs/LLEGARA_TARDE_Y_SOLO_ESTA_VEZ_2026-12-19.md §3 y §4. Decisión de Codex: el mismo selector individual de PV-1 (mover «solo esta vez»), hasta el
// DÍA 10 INCLUSIVE del mes siguiente y solo desde la bandeja (la Agenda sigue limitada al mismo mes); lo movido manda en motor y estado; mover borra el
// aplazamiento de esa `serie|mes` y «Deshacer» deja los dos almacenes byte a byte como estaban; «No sé cuándo» es el aplazamiento automático de siempre.
//
// Script de pantalla: se carga después de esperados-ui.js y comparte su ámbito (loadExpectedAnswers, saveExpectedAnswers, loadOcurrenciaFechas,
// expectedMovementsResult, renderDecisionInboxCard, storageKey, money…). El cálculo (rango, validación, aviso del mínimo, qué escribir) es puro y vive en
// canonical-ocurrencias.js. Sin DOM al cargarse: esperados-ui.js llama a `llegaraTardeAbrir` y `llegaraTardeHtml`; las escuchas se ponen una vez.

let llegaraTardeEstado = null; // { id, fecha } de la pregunta cuyo selector está abierto

function llegaraTardeHoy() { return isoLocalDate(new Date()); }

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

/** El selector, en el sitio de los botones de la pregunta (bandeja de Movimientos con v2 y Tabler; bandeja de Hoy con el clásico; Repaso semanal). */
function llegaraTardeHtml(item) {
  const today = llegaraTardeHoy();
  const O = globalThis.FinanceCanonicalOcurrencias;
  if (!O?.limiteLlegaraTarde) return "";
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
      <p class="expected-fecha-minimo" role="status" aria-live="polite" data-expected-fecha-minimo>${escapeHtml(check.ok ? llegaraTardeMinimoTexto(item, fecha, today) : "")}</p>
      <span class="cuadro-mandos-controls">
        <button type="button" class="e19-btn e19-btn-primary" data-expected-fecha-accion="aplicar" data-expected-fecha-id="${escapeHtml(item.id)}">Aplicar</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-home-expected="${escapeHtml(item.id)}" data-expected-response="${original}" data-expected-sin-fecha="1">No sé cuándo</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-expected-fecha-accion="cancelar" data-expected-fecha-id="${escapeHtml(item.id)}">Cancelar</button>
      </span>
    </div>`;
}

function llegaraTardeVisible(selector) {
  const nodos = [...document.querySelectorAll(selector)];
  return nodos.find((nodo) => nodo.offsetParent !== null || nodo.closest("dialog[open]")) || null;
}

function llegaraTardeBotonOriginal(id) {
  const sel = `[data-home-expected="${CSS.escape(id)}"]`;
  return llegaraTardeVisible(`${sel}[data-expected-response="late"]:not([data-expected-sin-fecha]), ${sel}[data-expected-response="notYet"]:not([data-expected-sin-fecha])`);
}

// Tras repintar, el foco vuelve a la bandeja (la pantalla puede repintarse justo después: se reintenta una vez).
function llegaraTardeEnfocar(buscar) {
  const intentar = () => { const nodo = buscar(); if (nodo) { nodo.focus(); return true; } return false; };
  if (!intentar()) setTimeout(intentar, 0);
}

/** «Llegará tarde» / «Aún no»: abre el selector con la fecha propuesta y lleva el foco al campo. */
function llegaraTardeAbrir(id) {
  const item = llegaraTardeItem(id);
  const O = globalThis.FinanceCanonicalOcurrencias;
  // Con una copia antigua del motor (caché), sin el margen del día 10: se aplaza como siempre en vez de abrir un selector que no podría guardar.
  if (!item || !O?.limiteLlegaraTarde || !O?.avisoMinimo || !O?.planLlegaraTarde) return false;
  llegaraTardeEstado = { id, fecha: llegaraTardePropuesta(item, llegaraTardeHoy()) };
  renderDecisionInboxCard();
  llegaraTardeEnfocar(() => llegaraTardeVisible(`[data-expected-fecha="${CSS.escape(id)}"]`));
  return true;
}

function llegaraTardeCerrar(id) {
  llegaraTardeEstado = null;
  renderDecisionInboxCard();
  llegaraTardeEnfocar(() => llegaraTardeBotonOriginal(id));
}

// Lo que había guardado, tal cual (null si la clave no existía), para que «Deshacer» lo deje byte a byte como estaba.
function llegaraTardeCrudo(key) {
  try { return window.localStorage.getItem(key); } catch { return Object.prototype.hasOwnProperty.call(memoryStorage, key) ? memoryStorage[key] : null; }
}

function llegaraTardeRestaurar(key, raw) {
  if (raw !== null) { storageSet(key, raw); return; }
  try { window.localStorage.removeItem(key); } catch { /* sin almacenamiento */ }
  delete memoryStorage[key];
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
  llegaraTardeEstado = null;
  refreshAllSectionsAfterDataChange();
  renderDecisionInboxCard();
  const ingreso = item.kind === "income";
  const message = `«${item.label}» se ${ingreso ? "espera" : "cargará"} el ${displayShortDate(fecha)}, solo esta vez. Sigue contando en ${ledgerMonthLabel(item.month)}.`;
  showUndoToast(message, () => {
    llegaraTardeRestaurar(claveFechas, crudoFechas);
    llegaraTardeRestaurar(claveRespuestas, crudoRespuestas);
    refreshAllSectionsAfterDataChange();
    renderDecisionInboxCard();
    llegaraTardeEnfocar(() => llegaraTardeBotonOriginal(id));
  });
  announceStatus(message);
  // La pregunta ya no está (no se vuelve a preguntar antes del día elegido): el foco va a la siguiente o, si no hay, a «Deshacer».
  llegaraTardeEnfocar(() => llegaraTardeVisible("[data-home-expected]") || qs("undoToastButton"));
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
  caja.querySelector("[data-expected-fecha-minimo]").textContent = check.ok ? llegaraTardeMinimoTexto(item, campo.value, today) : "";
}

function attachLlegaraTarde(doc) {
  if (!doc || doc.__llegaraTardeAttached) return false;
  doc.__llegaraTardeAttached = true;
  doc.addEventListener("click", (event) => {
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

if (typeof document !== "undefined") attachLlegaraTarde(document);
globalThis.llegaraTardeAbrir = llegaraTardeAbrir;
globalThis.llegaraTardeEditando = llegaraTardeEditando;
globalThis.llegaraTardeHtml = llegaraTardeHtml;
globalThis.llegaraTardeReiniciar = () => { llegaraTardeEstado = null; };
