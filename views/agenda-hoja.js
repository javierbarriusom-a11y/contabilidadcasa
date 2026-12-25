// views/agenda-hoja.js — PV-1 (24/12/2026): cambiar el importe de un movimiento de la Agenda «solo esta vez», viendo antes el efecto en el saldo.
// Se descarga al pintar la Agenda del piloto (previsionV2AgendaHtml), no al abrir Hoy. Hasta que llega, y si no llega, las demás acciones siguen igual.
//
// No hay un segundo almacén: escribe lo mismo que «Ajustar» con alcance «Solo este mes» (N162), un previsto en `seriesOverrides` y su entrada en «Ajustes
// hechos» (con `ocurrencia: "serie|mes"`), así que también se deshace allí tras recargar. La lectura del importe y sus errores son los de «Registrar»
// (views/agenda-registrar.js). Sin DOM al cargarse: solo declaraciones.

let agendaImporte = null; // { clave, texto, firma, valor, confirmar } del único editor abierto; `firma` solo tras «Ver qué pasaría»

/** El ajuste vigente de esta ocurrencia hecho aquí: solo si el plan sigue diciendo lo que se guardó. */
function agendaImporteVigente(clave) {
  const entrada = previsionV2LibroLeer().filter((e) => e.ocurrencia === clave && !e.deshecho).pop();
  const cambio = entrada?.cambios[0];
  return cambio && !isSignedClosedMonthKey(entrada.desde) && JSON.stringify(seriesOverrides[cambio.key]) === JSON.stringify(cambio.despues) ? { entrada, cambio } : null;
}

/** Lo que vale la partida ese mes; con `ajuste`, lo que valdría si fuera ese (se pone y se quita aquí mismo, no se guarda). */
function agendaImporteInfo(serie, mes, ajuste) {
  const row = rowForSeriesKey(serie);
  const month = row ? expectedMonthByKey(mes) : null;
  const suya = month ? previsionV2FilaDelMes(row, month) : null;
  if (!suya) return null;
  const key = overrideKeyForRow(suya, month);
  const estaba = seriesOverrides[key];
  const poner = (valor) => { if (valor === undefined || valor === null) delete seriesOverrides[key]; else seriesOverrides[key] = valor; };
  try {
    if (ajuste) poner(ajuste.valor);
    const info = actualAwareInfo(suya, month);
    return { key, month: month.key, antes: round2(info.planned), cuenta: info.value, real: info.hasActual };
  } finally { if (ajuste) poner(estaba); }
}

function agendaImporteDatos(item) { return agendaImporteInfo(item.serie, agendaRegistrarMes(item)); }

/** El importe al que se vuelve: el del plan sin este cambio, aunque entretanto se deshiciera otro ajuste anterior. */
function agendaImporteOriginal({ entrada, cambio }) {
  return agendaImporteInfo(entrada.ocurrencia.slice(0, -8), entrada.desde, { valor: cambio.previo })?.antes ?? entrada.antes;
}

function agendaImporteImpedimento(item) {
  const mes = agendaRegistrarMesTexto(agendaRegistrarMes(item));
  const motivo = agendaRegistrarImpedimento(item);
  if (/varios movimientos/.test(motivo)) return `Esta partida tiene varios movimientos en ${mes}. Cambia su total del mes en Plan › Partidas.`;
  if (motivo) return motivo;
  const datos = agendaImporteDatos(item);
  if (datos?.real) return `${mes} ya tiene un importe real. Se corrige en Plan › Partidas.`;
  return datos?.antes > 0 ? "" : `El importe de ${mes} no se puede cambiar desde aquí. Hazlo en Plan › Partidas.`;
}

/** Los importes cambiados aquí que siguen vigentes, también los de movimientos que los filtros dejan fuera. Sin ninguno no ocupa sitio. */
function agendaImporteLibroHtml() {
  const hoy = isoLocalDate(new Date());
  const pendiente = ({ ocurrencia, desde }) => desde >= hoy.slice(0, 7) || globalThis.FinanceCanonicalOcurrencias.fechaMovida(loadOcurrenciaFechas(), ocurrencia.slice(0, -8), desde)?.date >= hoy;
  const vigentes = [...new Set(previsionV2LibroLeer().map((e) => e.ocurrencia).filter(Boolean))].map((clave) => ({ clave, ...agendaImporteVigente(clave) })).filter(({ entrada }) => entrada && pendiente(entrada));
  if (!vigentes.length) return "";
  return `<details class="agenda-fecha" data-importe-libro><summary>Cambios de importe activos (${vigentes.length})</summary>
    <ul>${vigentes.map(({ clave, entrada, cambio }) => `<li><strong>${escapeHtml(entrada.label)}</strong> · ${escapeHtml(agendaRegistrarMesTexto(entrada.desde))}: ${escapeHtml(money(cambio.despues.planned, true))}
      ${agendaImporteBotonVolver(clave, { entrada, cambio })}</li>`).join("")}</ul></details>`;
}

function agendaImporteBotonVolver(clave, vigente) {
  return `<button type="button" class="e19-btn e19-btn-secondary" data-importe-volver="${escapeHtml(clave)}">Volver a ${escapeHtml(money(agendaImporteOriginal(vigente), true))}</button>`;
}

/** El editor de una línea. Vacío si ya tiene respuesta (llegó, no llegará): entonces no hay previsto que cambiar. */
function agendaImporteHtml(item) {
  if (!agendaFechaHabilitada() || !item.serie || !["previsto", "movido", "tarde"].includes(ocurrenciaEstado(item).id)) return "";
  const impedimento = agendaImporteImpedimento(item);
  if (impedimento) return `<p class="e19-kpi-note" data-importe-impedido><strong>Cambiar importe:</strong> ${escapeHtml(impedimento)}</p>`;
  const clave = agendaRegistrarClave(item);
  const datos = agendaImporteDatos(item);
  const vigente = agendaImporteVigente(clave);
  const abierto = agendaImporte?.clave === clave ? agendaImporte : null;
  if (abierto) abierto.firma = ""; // repintar invalida lo visto: puede haber cambiado algo
  const base = `agImp${clave.replace(/[^A-Za-z0-9_-]/g, "_")}`;
  const mes = agendaRegistrarMesTexto(datos.month);
  return `<details class="agenda-fecha agenda-registrar" data-importe="${escapeHtml(clave)}"${abierto ? " open" : ""}>
    <summary>Cambiar importe · Solo esta vez</summary>
    <p>En el plan, ${escapeHtml(mes)}: <strong>${escapeHtml(money(datos.antes, true))}</strong>.${vigente ? ` Antes de cambiarlo aquí eran ${escapeHtml(money(agendaImporteOriginal(vigente), true))}.` : ""} Los demás meses no cambian.</p>
    ${Math.abs(item.amount - datos.antes) >= 0.005 ? `<p class="e19-kpi-note">La previsión cuenta ahora ${escapeHtml(money(item.amount, true))}, por lo ya anotado con tarjeta o por los supuestos generales.</p>` : ""}
    ${vigente ? agendaImporteBotonVolver(clave, vigente) : ""}
    <div data-registrar-campo>
      <label for="${base}">Nuevo importe (€)</label>
      <input type="text" id="${base}" inputmode="decimal" autocomplete="off" data-registrar-importe aria-describedby="${base}Error" value="${escapeHtml(abierto?.texto || "")}">
      <p class="agenda-registrar-error" id="${base}Error" data-registrar-error hidden></p>
    </div>
    <p role="status" data-importe-aviso></p>
    <button type="button" class="e19-btn e19-btn-secondary" data-importe-accion="cancelar">Cancelar</button>
    <button type="button" class="e19-btn e19-btn-secondary" data-importe-accion="ver">Ver qué pasaría</button>
    <div class="agenda-registrar-resumen" data-importe-resumen role="group" aria-label="Qué pasaría" tabindex="-1" hidden></div>
  </details>`;
}

function agendaImporteLimpiar(caja, aviso = "") {
  if (agendaImporte) agendaImporte.firma = "";
  const resumen = caja.querySelector("[data-importe-resumen]");
  resumen.hidden = true;
  resumen.innerHTML = "";
  caja.querySelector("[data-importe-aviso]").textContent = aviso;
  agendaRegistrarError(caja);
}

function agendaImporteItem(caja) {
  const item = agendaRegistrarItem(caja.dataset.importe);
  if (item && !agendaImporteImpedimento(item)) return item;
  agendaImporteLimpiar(caja, "Este movimiento ha cambiado y no se ha guardado nada. Vuelve a abrir la Agenda para ver cómo está ahora.");
  return null;
}

function agendaImporteCambio(item, valor) {
  const datos = agendaImporteDatos(item);
  return { ...datos, despues: valor, previo: seriesOverrides[datos.key] };
}

function agendaImporteVer(caja) {
  agendaImporteLimpiar(caja);
  const item = agendaImporteItem(caja);
  if (!item) return;
  if (globalThis.FinanceOcultarCifras?.activo?.()) return agendaImporteLimpiar(caja, "Las cifras están ocultas. Muéstralas con el ojo de la cabecera para revisar el importe.");
  const campo = caja.querySelector("[data-registrar-importe]");
  const leido = globalThis.FinanceCanonicalOcurrencias.resolverOcurrencia({ item, respuesta: "llegoOtro", importe: campo.value, leerImporte: globalThis.FinanceUxShell?.parseAmountInput });
  const valor = leido.ok ? leido.efecto.importe : null;
  const datos = agendaImporteDatos(item);
  const error = !campo.value.trim() ? "Escribe el importe."
    : !leido.ok ? (globalThis.FinanceUxShell?.parseAmountInput?.(campo.value) < 0 ? "El importe no puede ser negativo." : AGENDA_REGISTRAR_ERRORES[leido.motivo] || "Revisa el importe.")
      : valor === 0 ? `Si no ${item.kind === "income" ? "va a llegar" : "se va a cargar"}, dilo en «${item.kind === "income" ? "Registrar cobro" : "Registrar pago"}».`
        : valor === datos.antes ? "Es el importe que ya tiene el plan."
          : agendaImporteInfo(item.serie, datos.month, { valor: { ...(seriesOverrides[datos.key] || {}), planned: valor } }).cuenta === datos.cuenta
            ? `No cambiaría nada: la previsión seguiría contando ${money(item.amount, true)}, lo ya anotado con tarjeta.` : "";
  if (error) {
    agendaRegistrarError(caja, error);
    campo.focus();
    return;
  }
  const vista = previsionV2VistaPrevia([agendaImporteCambio(item, valor)], isoLocalDate(new Date()), { sincrono: true, siempre: true });
  const resumen = caja.querySelector("[data-importe-resumen]");
  resumen.innerHTML = `<p><strong>Qué ocurrirá:</strong> «${escapeHtml(item.label)}» pasa de ${escapeHtml(money(datos.antes, true))} a ${escapeHtml(money(valor, true))}, solo en ${escapeHtml(agendaRegistrarMesTexto(datos.month))}.</p>
    ${vista.html}
    <button type="button" class="e19-btn e19-btn-primary" data-importe-accion="aplicar">${vista.estado === "malo" ? "Aplicar…" : "Aplicar"}</button>`;
  resumen.hidden = false;
  agendaImporte = { clave: caja.dataset.importe, texto: campo.value, firma: agendaRegistrarFirma(item), valor, confirmar: vista.estado === "malo" };
  resumen.focus(); // no al botón: un segundo Intro no debe aplicar sin leer
}

/** Guarda, recalcula y deja «Deshacer», que devuelve el plan y el libro a como estaban si nadie los ha tocado después. */
function agendaImporteEscribir({ clave, key, despues, libro, texto }) {
  const antes = { valor: seriesOverrides[key], libro: previsionV2LibroLeer() };
  const poner = (valor, lista) => {
    if (valor === undefined || valor === null) delete seriesOverrides[key]; else seriesOverrides[key] = valor;
    previsionV2LibroGuardar(lista);
    saveSeriesOverrides();
    refreshAllSectionsAfterDataChange();
    agendaRegistrarEnfocar(clave);
  };
  agendaImporte = null; // antes de escribir: un segundo toque ya no encuentra nada visto
  poner(despues, libro);
  globalThis.FinanceMedidor?.anotar("prevision-v2", "accion");
  announceStatus(texto);
  const guardado = JSON.stringify(previsionV2LibroLeer());
  showUndoToast(texto, () => {
    if (laboratorioWriteGuard("Deshacer el importe")) return;
    if (JSON.stringify(seriesOverrides[key]) !== JSON.stringify(despues ?? undefined) || JSON.stringify(previsionV2LibroLeer()) !== guardado) {
      announceStatus("No se ha deshecho: el plan ha cambiado después. Revísalo en la Agenda.");
      return;
    }
    poner(antes.valor, antes.libro);
    announceStatus("Deshecho: el importe vuelve a ser el de antes.");
  });
}

function agendaImporteAplicar(caja) {
  const visto = agendaImporte?.clave === caja.dataset.importe && agendaImporte.firma ? agendaImporte : null;
  if (!visto) return;
  const item = agendaImporteItem(caja);
  if (!item) return;
  if (agendaRegistrarFirma(item) !== visto.firma) return agendaImporteLimpiar(caja, "Este movimiento ha cambiado y no se ha guardado nada. Vuelve a ver qué pasaría.");
  if (globalThis.FinanceOcultarCifras?.activo?.()) return agendaImporteLimpiar(caja, "Las cifras están ocultas. Muéstralas con el ojo de la cabecera y revisa de nuevo el importe.");
  if (laboratorioWriteGuard("Cambiar un importe")) return;
  if (visto.confirmar) {
    visto.confirmar = false;
    caja.querySelector('[data-importe-accion="aplicar"]').textContent = "Sí, aplicar aunque baje del suelo";
    announceStatus("La previsión bajaría del suelo. Pulsa otra vez para aplicarlo.");
    return;
  }
  const { key, month, antes, previo } = agendaImporteCambio(item, visto.valor);
  const vigente = agendaImporteVigente(visto.clave);
  const despues = { ...(previo || {}), planned: visto.valor };
  // Un segundo cambio sustituye al primero: el libro guarda siempre el importe que había antes de tocarlo aquí.
  const original = vigente ? agendaImporteOriginal(vigente) : antes;
  const vuelve = vigente && original === visto.valor;
  const lista = previsionV2LibroLeer().filter((e) => e.id !== vigente?.entrada.id);
  const nueva = {
    id: `oc-${Date.now().toString(36)}`, fecha: isoLocalDate(new Date()), label: item.label, delta: round2(visto.valor - original), desde: month, hasta: month,
    ocurrencia: visto.clave, antes: original, cambios: [{ key, previo: vigente ? vigente.cambio.previo : previo, despues }],
  };
  agendaImporteEscribir({
    clave: visto.clave, key, despues: vuelve ? vigente.cambio.previo : despues, libro: vuelve ? lista : [...lista, nueva],
    texto: `«${item.label}»: ${money(visto.valor, true)} en ${agendaRegistrarMesTexto(month)}, solo esta vez.`,
  });
}

function agendaImporteVolver(clave) {
  const vigente = agendaImporteVigente(clave);
  if (!vigente) return announceStatus("No se ha cambiado nada: el importe se modificó después. Vuelve a abrir la Agenda.");
  if (laboratorioWriteGuard("Volver al importe anterior")) return undefined;
  return agendaImporteEscribir({
    clave, key: vigente.cambio.key, despues: vigente.cambio.previo, libro: previsionV2LibroLeer().filter((e) => e.id !== vigente.entrada.id),
    texto: `«${vigente.entrada.label}» vuelve a ${money(agendaImporteOriginal(vigente), true)} en ${agendaRegistrarMesTexto(vigente.entrada.desde)}.`,
  });
}

function agendaImporteCancelar(caja, foco = true) {
  agendaImporte = null;
  caja.querySelector("[data-registrar-importe]").value = "";
  agendaImporteLimpiar(caja);
  caja.open = false;
  if (foco) caja.querySelector("summary").focus();
}

/** Se llama una vez, al descargarse: pone las escuchas y rellena los huecos de lo ya pintado sin repintar (no se pierde nada abierto). */
function attachAgendaHoja(box) {
  if (!box || box.__agendaHoja) return;
  box.__agendaHoja = true;
  box.querySelectorAll("[data-hoja-importe]").forEach((hueco) => {
    const item = previsionV2AgendaDatos()?.datos.items.find((i) => i.id === hueco.dataset.hojaImporte);
    hueco.outerHTML = item ? agendaImporteHtml(item) : "";
  });
  box.querySelector(".agenda-fecha-libro")?.insertAdjacentHTML("afterend", agendaImporteLibroHtml());
  const cajaDe = (event) => event.target.closest?.("[data-importe]");
  box.addEventListener("click", (event) => {
    const volver = event.target.closest?.("[data-importe-volver]");
    if (volver) agendaImporteVolver(volver.dataset.importeVolver);
    const boton = event.target.closest?.("[data-importe-accion]");
    if (boton) ({ cancelar: (c) => agendaImporteCancelar(c), ver: agendaImporteVer, aplicar: agendaImporteAplicar })[boton.dataset.importeAccion]?.(cajaDe(event));
  });
  box.addEventListener("input", (event) => {
    const caja = cajaDe(event);
    if (!caja) return;
    agendaImporte = { clave: caja.dataset.importe, texto: event.target.value, firma: "" };
    agendaImporteLimpiar(caja);
  });
  box.addEventListener("keydown", (event) => {
    const caja = cajaDe(event);
    if (caja?.open && event.key === "Escape") { event.preventDefault(); agendaImporteCancelar(caja); }
    if (caja && event.key === "Enter" && event.target.matches("[data-registrar-importe]")) { event.preventDefault(); agendaImporteVer(caja); }
  });
  // Una acción abierta a la vez en cada movimiento.
  box.addEventListener("toggle", (event) => {
    const caja = event.target;
    const hoja = caja.closest?.("[data-agenda-hoja]");
    if (!hoja) return;
    if (caja.open) {
      hoja.querySelectorAll("details[open]").forEach((otra) => { if (otra !== caja) otra.open = false; });
      if (caja.dataset.importe && agendaImporte?.clave !== caja.dataset.importe) agendaImporte = { clave: caja.dataset.importe, texto: "", firma: "" };
    } else if (caja.dataset.importe && agendaImporte?.clave === caja.dataset.importe) {
      agendaImporteCancelar(caja, false);
    }
  }, true);
}
