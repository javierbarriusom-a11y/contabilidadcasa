// PV-9 (24/12/2026, docs/PV9_DIAGNOSTICO_RECURRENTES.md) · Lo que se sigue cobrando y el plan deja de contar, dentro de «¿Me fío de la previsión?».
// canonical-forecast-contrast.js lo detecta (`deja`) y views/prevision-v2.js pinta la frase y los botones; aquí están las dos respuestas del hogar:
// «Añadir al plan…», con su efecto antes de guardar, y «Ha terminado», que se recuerda. Nunca se añade nada solo.
//
// Se descarga al pulsar uno de esos botones (previsionV2FaltaClick). Al cargarse no toca el DOM: solo declaraciones.

let planFaltaPendiente = null; // { key }: la partida cuyo «Qué ocurrirá» está abierto

const planFaltaMes = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
const planFaltaFila = (c, key) => c?.rows?.find((row) => row.key === key && row.deja && !row.deja.terminado) || null;

/**
 * Los meses que se rellenan: solo los que el plan deja a cero, en la misma partida. Una partida creada por el hogar tiene una fila por mes; donde falta se
 * pone la suya, con el mismo identificador: con otro serían dos partidas.
 */
function planFaltaCambios(fila) {
  const row = planningRowBySeriesKey(fila.kind, fila.key);
  if (!row) return { cambios: [], filas: [], ceros: 0 };
  const filas = [];
  let ceros = 0; // meses en los que el hogar había escrito 0 €
  const cambios = forecastMonths().filter((month) => month.key >= fila.deja.desde && month.key <= fila.deja.hasta && !isClosedMonthKey(month.key)).map((month) => {
    if (isPlanningRowDeleted(row, month, row.sectionName) || seriesOverrideForRow(row, month)?.actualStatus === "cancelled") return null;
    const suya = previsionV2FilaDelMes(row, month);
    if (suya && plannedValueForRow(suya, month) > 0) return null;
    if (!suya) filas.push({ id: row.id, custom: true, kind: row.kind, sectionName: row.sectionName, label: row.label, monthKey: month.key, plannedValue: 0 });
    const key = overrideKeyForRow(row, month);
    if (![undefined, ""].includes(seriesOverrides[key]?.planned) && Number(seriesOverrides[key].planned) === 0) ceros += 1;
    return { key, month: month.key, antes: 0, despues: fila.observedTypical, previo: seriesOverrides[key] };
  }).filter(Boolean);
  return { cambios, filas, ceros };
}

/** Otro pago del plan parecido en alguno de esos meses y que no ha llegado en los extractos: puede ser el mismo con otro nombre. */
function planFaltaParecido(c, fila, cambios) {
  const margen = Math.max(1, fila.observedTypical * 0.05);
  return cambios.flatMap((cambio) => {
    const month = monthByKey(cambio.month, forecastMonths());
    return planningSectionsForMonth(fila.kind, month).flatMap((section) => section.rows).map((row) => ({ key: seriesKeyForRow(row), label: displayLabelForRow(row), value: round2(plannedValueForRow(row, month)) }));
  }).find((otra) => otra.key !== fila.key && Math.abs(otra.value - fila.observedTypical) <= margen && !c.rows.find((row) => row.key === otra.key)?.observedMonths) || null;
}

function planFaltaHtml(c) {
  const fila = planFaltaPendiente && planFaltaFila(c, planFaltaPendiente.key);
  // Las otras cajas de «Qué ocurrirá» comparten la vista previa y su segundo toque: solo una a la vez.
  if (!fila || previsionV2AjustePendiente || previsionV2DiaPendiente || previsionV2VariableAplicar === "pedido" || previsionV2Puntual.fase === "vista") return "";
  const { cambios, filas, ceros } = planFaltaCambios(fila);
  const cancelar = '<button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-falta="cancelar">Cancelar</button>';
  if (!cambios.length) return `<div class="prev-v2-ajuste" data-plan-falta><p>Ya no queda ningún mes por añadir en «${escapeHtml(fila.label)}».</p><p>${cancelar}</p></div>`;
  const vista = previsionV2VistaPrevia(cambios, isoLocalDate(new Date()), { filas, siempre: true });
  const otra = planFaltaParecido(c, fila, cambios);
  const meses = cambios.length === 1 ? `en ${planFaltaMes(cambios[0].month)}` : `de ${planFaltaMes(cambios[0].month)} a ${planFaltaMes(cambios.at(-1).month)}: ${cambios.length} meses`;
  const aplicar = vista.estado ? previsionV2VistaBoton(vista.estado, 'data-prevision-v2-falta="aplicar"') : '<button type="button" class="e19-btn e19-btn-primary" data-prevision-v2-falta="aplicar">Aplicar</button>';
  return `<div class="prev-v2-ajuste" data-plan-falta>
      <p><strong>Qué ocurrirá:</strong> «${escapeHtml(fila.label)}» contará ${money(fila.observedTypical, true)} al mes, ${escapeHtml(meses)}. Es lo habitual en los extractos. Los meses que ya tienen importe no cambian.${ceros ? ` En ${ceros} de esos meses habíais puesto 0 €: también ${ceros === 1 ? "cambia" : "cambian"}.` : ""}${filas.length && filas.length < cambios.length ? ` En ${filas.length} de los ${cambios.length} no estaba la partida y se añade.` : ""}</p>
      <p>¿Se acaba en esa fecha? Entonces no lo añadáis: pulsad «Ha terminado».</p>
      ${otra ? `<p><strong>Comprobadlo antes:</strong> el plan ya cuenta «${escapeHtml(otra.label)}», ${money(otra.value, true)}, y todavía no ha llegado en los extractos. Si es el mismo ${fila.kind === "income" ? "cobro" : "pago"}, se contaría dos veces.</p>` : ""}
      ${vista.html}
      <p>${aplicar} ${cancelar}</p>
    </div>`;
}

function planFaltaPintar(foco) {
  previsionV2ContrasteCache = { key: "", value: null };
  previsionV2Render();
  const destino = (foco && qs("planPrevisionV2")?.querySelector(foco)) || qs("prevV2ContrasteTitulo");
  if (destino && destino.tagName !== "BUTTON") destino.tabIndex = -1;
  destino?.focus?.();
}

function planFaltaAplicar() {
  const hoy = isoLocalDate(new Date());
  previsionV2ContrasteCache = { key: "", value: null };
  const fila = planFaltaFila(previsionV2Contraste(hoy), planFaltaPendiente?.key);
  const { cambios, filas } = fila ? planFaltaCambios(fila) : { cambios: [], filas: [] };
  if (!cambios.length) return planFaltaPintar("[data-plan-falta] button");
  if (laboratorioWriteGuard("Añadir al plan")) return undefined;
  if (previsionV2VistaPideConfirmar(previsionV2VistaPrevia(cambios, hoy, { sincrono: true, filas, siempre: true }).estado, true)) return planFaltaPintar('[data-prevision-v2-falta="aplicar"]');
  previsionV2Peligro().reiniciar();
  filas.forEach((nueva) => customPlanningRows.push(nueva));
  cambios.forEach((cambio) => { seriesOverrides[cambio.key] = { ...(cambio.previo || {}), planned: cambio.despues }; });
  const id = `pf-${Date.now().toString(36)}`;
  previsionV2LibroGuardar([...previsionV2LibroLeer(), {
    id, fecha: hoy, label: fila.label, delta: fila.observedTypical, desde: cambios[0].month, hasta: cambios.at(-1).month, plan: true, filas: filas.map((nueva) => ({ id: nueva.id, kind: nueva.kind, monthKey: nueva.monthKey })),
    cambios: cambios.map((cambio) => ({ key: cambio.key, previo: cambio.previo, despues: seriesOverrides[cambio.key] })),
  }]);
  planFaltaPendiente = null;
  if (filas.length) saveCustomPlanningRows();
  saveSeriesOverrides();
  globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
  refreshAllSectionsAfterDataChange();
  planFaltaPintar();
  const texto = `Añadida al plan en ${cambios.length} ${cambios.length === 1 ? "mes" : "meses"}.`;
  announceStatus(texto);
  showUndoToast(texto, () => {
    if (laboratorioWriteGuard("Deshacer lo añadido al plan")) return;
    const r = previsionV2LibroDeshacer(id);
    planFaltaPintar();
    announceStatus(r?.omitidos ? `Deshecho en ${r.restaurados} meses; ${r.omitidos} se dejan como están porque se cambiaron después o ya están cerrados.` : "Deshecho: el plan vuelve a como estaba.");
  });
  return undefined;
}

/** `hasta` es el mes en curso: solo un cargo de un mes posterior vuelve a preguntar. Vacío, se olvida la respuesta. */
function planFaltaTerminado(key, hasta) {
  const todos = { ...(scenarioSettings.planTerminados || {}) };
  if (hasta) todos[key] = hasta; else delete todos[key];
  scenarioSettings.planTerminados = todos;
  saveScenarioSettings();
  planFaltaPintar();
}

/** @param {HTMLElement} boton */
function planFaltaClick(boton) {
  const { previsionV2Falta: accion, serie: key = "", label = "" } = boton.dataset;
  if (accion === "aplicar") return planFaltaAplicar();
  previsionV2Peligro().reiniciar();
  if (accion === "pedir") {
    previsionV2AjustePendiente = null;
    previsionV2DiaPendiente = null;
    if (previsionV2VariableAplicar === "pedido") previsionV2VariableAplicar = null;
    previsionV2Puntual = { ...previsionV2Puntual, fase: "cerrado", fila: null, error: "" };
    planFaltaPendiente = { key };
    return planFaltaPintar("[data-plan-falta] button");
  }
  const abierta = planFaltaPendiente?.key;
  planFaltaPendiente = null;
  if (accion === "cancelar") return planFaltaPintar(abierta ? `[data-prevision-v2-falta="pedir"][data-serie="${CSS.escape(abierta)}"]` : "");
  if (laboratorioWriteGuard("Marcar un pago como terminado")) return undefined;
  const antes = scenarioSettings.planTerminados?.[key] || "";
  const despues = accion === "terminado" ? isoLocalDate(new Date()).slice(0, 7) : "";
  planFaltaTerminado(key, despues);
  const texto = despues ? "Marcada como terminada. El plan no cambia." : `Vuelvo a preguntar por «${label}».`;
  announceStatus(texto);
  showUndoToast(texto, () => {
    if (laboratorioWriteGuard("Deshacer la respuesta")) return;
    if ((scenarioSettings.planTerminados?.[key] || "") !== despues) return announceStatus("No se ha deshecho: la respuesta ha cambiado después.");
    planFaltaTerminado(key, antes);
    announceStatus("Deshecho.");
  });
  return undefined;
}
