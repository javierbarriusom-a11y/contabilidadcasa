// views/agenda-registrar.js — PV-3 (22/12/2026): registrar una ocurrencia desde su línea de la Agenda (importe previsto, otro importe o «no llegará este mes»).
// Especificación de Codex en #854 (comentario 7939486008). Dentro del piloto de la Agenda: solo donde ya se puede mover la fecha (`agendaFechaHabilitada`).
//
// Script de pantalla: se carga antes de views/prevision-v2.js y comparte su ámbito (previsionV2AgendaDatos, ocurrenciaEstado, answerOcurrencia, money…).
// No calcula ni guarda por su cuenta: qué se escribe lo decide `resolverOcurrencia` (canonical-ocurrencias.js) y lo ejecuta `answerOcurrencia`
// (esperados-ui.js) con su «Deshacer». Revisar enseña el importe exacto en céntimos y Confirmar escribe ese mismo número; editar, repintar, ocultar las
// cifras o cualquier cambio en la partida invalida lo revisado. Sin DOM al cargarse: las escuchas se ponen una vez (`attachAgendaRegistrar`).

let agendaRegistro = null; // { clave, respuesta, texto, revisado: null | { firma, respuesta, importe } } del único editor abierto

function agendaRegistrarMes(item) { return /^\d{4}-\d{2}$/.test(String(item?.mes || "")) ? item.mes : String(item?.date || "").slice(0, 7); }
function agendaRegistrarClave(item) { return `${item.serie}|${agendaRegistrarMes(item)}`; }
function agendaRegistrarMesTexto(mes) { return new Date(`${mes}-01T12:00:00`).toLocaleDateString("es-ES", { month: "long", year: "numeric" }); }

/** Lo que no puede haber cambiado entre pintar, revisar y confirmar. Vacío si la partida o su mes ya no están. */
function agendaRegistrarFirma(item) {
  const mes = agendaRegistrarMes(item);
  const row = rowForSeriesKey(item.serie);
  const month = row ? expectedMonthByKey(mes) : null;
  if (!row || !month) return "";
  const { planned, actual, value } = actualAwareInfo(row, month);
  const estado = ocurrenciaEstado(item);
  return JSON.stringify([item.serie, mes, item.date, item.amount, estado.id, estado.date || estado.hasta || "", planned, actual, value, state?.balanceMode || ""]);
}

/** Por qué no se puede registrar desde aquí; "" si se puede. */
function agendaRegistrarImpedimento(item) {
  const mes = agendaRegistrarMes(item);
  if (!agendaRegistrarFirma(item)) return "No se encuentra la partida de este movimiento. Se registra desde Registrar.";
  if (isSignedClosedMonthKey(mes)) return `${agendaRegistrarMesTexto(mes)} ya está cerrado: sus importes no se cambian desde aquí.`;
  // Un real es de la partida y el mes enteros: con varios movimientos ese mes, registrar uno borraría los demás de la previsión.
  // Se cuentan las filas pintadas y las del cálculo vigente: si se ha recalculado sin repintar, solo las segundas traen el movimiento nuevo.
  const veces = (rows) => (rows || []).reduce((n, row) => n + (row.events || []).filter((e) => e.serie === item.serie && (e.mes || row.date.slice(0, 7)) === mes).length, 0);
  return Math.max(veces(previsionV2AgendaUltimo?.rows), veces(canonicalDailyEngineRuns.active?.rows)) > 1 ? "Esta partida tiene varios movimientos este mes. Regístrala con su total del mes desde Registrar." : "";
}

function agendaRegistrarOpciones(item) {
  const ingreso = item.kind === "income";
  const mes = agendaRegistrarMes(item);
  const nunca = ["noLlegara", ingreso ? "No llegará este mes" : "No se cargará este mes"];
  // De un mes que no ha empezado no hay un real que registrar: solo se puede decir que no vendrá.
  if (mes > isoLocalDate(new Date()).slice(0, 7)) return [nunca];
  return [["llego", ingreso ? "Llegó el importe previsto" : "Se pagó el importe previsto"], ["llegoOtro", ingreso ? "Llegó otro importe" : "Se pagó otro importe"], nunca];
}

function agendaRegistrarHtml(item) {
  if (!agendaFechaHabilitada() || !item.serie) return "";
  const estado = ocurrenciaEstado(item);
  if (estado.id === "llego") return `<p>Importe registrado: <strong>${escapeHtml(money(estado.importe, true))}</strong></p>`;
  if (estado.id === "no-llegara") return "";
  const ingreso = item.kind === "income";
  const titulo = ingreso ? "Registrar cobro" : "Registrar pago";
  const impedimento = agendaRegistrarImpedimento(item);
  if (impedimento) return `<p class="e19-kpi-note" data-registrar-impedido><strong>${titulo}:</strong> ${escapeHtml(impedimento)}</p>`;
  const clave = agendaRegistrarClave(item);
  const abierto = agendaRegistro?.clave === clave ? agendaRegistro : null;
  if (abierto) abierto.revisado = null; // repintar invalida lo revisado: puede haber cambiado algo
  const base = `agReg${clave.replace(/[^A-Za-z0-9_-]/g, "_")}`;
  const opciones = agendaRegistrarOpciones(item);
  const mes = agendaRegistrarMesTexto(agendaRegistrarMes(item));
  return `<details class="agenda-fecha agenda-registrar" data-registrar="${escapeHtml(clave)}" data-registrar-firma="${escapeHtml(agendaRegistrarFirma(item))}"${abierto ? " open" : ""}>
    <summary>${titulo}</summary>
    <fieldset>
      <legend>¿Qué ha pasado en ${escapeHtml(mes)}?</legend>
      ${opciones.map(([valor, texto]) => `<label class="agenda-registrar-opcion"><input type="radio" name="${base}" value="${valor}"${abierto?.respuesta === valor ? " checked" : ""}> <span>${texto}</span></label>`).join("")}
    </fieldset>
    ${opciones.length === 1 ? `<p class="e19-kpi-note">El importe se podrá registrar cuando empiece ${escapeHtml(mes)}.</p>` : ""}
    <div data-registrar-campo${abierto?.respuesta === "llegoOtro" ? "" : " hidden"}>
      <label for="${base}Importe">${ingreso ? "Importe que llegó (€)" : "Importe que se pagó (€)"}</label>
      <input type="text" id="${base}Importe" inputmode="decimal" autocomplete="off" data-registrar-importe aria-describedby="${base}Error" value="${escapeHtml(abierto?.texto || "")}">
      <p class="agenda-registrar-error" id="${base}Error" data-registrar-error hidden></p>
    </div>
    <p role="status" data-registrar-aviso></p>
    <button type="button" class="e19-btn e19-btn-secondary" data-registrar-accion="cancelar">Cancelar</button>
    <button type="button" class="e19-btn e19-btn-secondary" data-registrar-accion="revisar">Revisar</button>
    <div class="agenda-registrar-resumen" data-registrar-resumen role="group" aria-label="Revisa antes de confirmar" tabindex="-1" hidden></div>
  </details>`;
}

// El campo no usa `data-amount-input`: al perder el foco reescribe «12,345» como «12,35» y borraría lo que hay que corregir.
const AGENDA_REGISTRAR_ERRORES = Object.freeze({
  "demasiados-decimales": "Usa como máximo dos decimales.",
  "importe-fuera-de-rango": "El importe es demasiado grande.",
  "falta-importe": "No es un importe: escríbelo como 1.234,56.",
});

/** El motivo, junto al campo y enlazado a él; lo escrito se queda como está. */
function agendaRegistrarError(caja, texto = "") {
  const campo = caja.querySelector("[data-registrar-importe]");
  const error = caja.querySelector("[data-registrar-error]");
  error.textContent = texto;
  error.hidden = !texto;
  if (texto) campo.setAttribute("aria-invalid", "true"); else campo.removeAttribute("aria-invalid");
}

function agendaRegistrarItem(clave) {
  return previsionV2AgendaDatos()?.datos.items.find((i) => i.serie && agendaRegistrarClave(i) === clave) || null;
}

function agendaRegistrarInvalidar(caja, aviso = "") {
  if (agendaRegistro) agendaRegistro.revisado = null;
  const resumen = caja.querySelector("[data-registrar-resumen]");
  resumen.hidden = true;
  resumen.innerHTML = "";
  caja.querySelector("[data-registrar-aviso]").textContent = aviso;
  agendaRegistrarError(caja);
}

function agendaRegistrarEfecto(item, efecto) {
  const ingreso = item.kind === "income";
  const mes = agendaRegistrarMes(item);
  if (efecto.tipo === "anular-mes") return `La previsión dejará de contar ${money(item.amount, true)} en ${agendaRegistrarMesTexto(mes)}. La partida y los demás meses siguen igual.`;
  const cero = efecto.importe === 0 ? `Con 0 €, contará como que no ${ingreso ? "entró" : "salió"} dinero. ` : "";
  // Con el saldo puesto a mano, el motor da lo registrado del mes de partida por incluido en ese saldo (app.js, forwardPlanningInfo).
  if (state?.balanceMode === "manual" && mes === monthKey(modelStartDate())) {
    return `${cero}La previsión dejará de ${ingreso ? "sumarlo" : "restarlo"}, porque lo da por incluido en el saldo que pusiste a mano. Comprueba que ese saldo ya lo recoge.`;
  }
  return cero + (efecto.importe === item.amount ? "Queda como real y la previsión no cambia." : "La previsión usará este importe en lugar del previsto.");
}

/** Comprueba que la ocurrencia sigue siendo la que se pintó y que aún admite esa respuesta; devuelve el item o null (y lo dice). */
function agendaRegistrarVigente(caja, respuesta) {
  const item = agendaRegistrarItem(caja.dataset.registrar);
  if (item && caja.dataset.registrarFirma && agendaRegistrarFirma(item) === caja.dataset.registrarFirma
    && !agendaRegistrarImpedimento(item) && agendaRegistrarOpciones(item).some(([valor]) => valor === respuesta)) return item;
  agendaRegistrarInvalidar(caja, "Este movimiento ha cambiado y no se ha guardado nada. Vuelve a abrir la Agenda para ver cómo está ahora.");
  return null;
}

function agendaRegistrarRevisar(caja) {
  agendaRegistrarInvalidar(caja);
  const respuesta = caja.querySelector('input[type="radio"]:checked')?.value;
  if (!respuesta) {
    agendaRegistrarInvalidar(caja, "Elige qué ha pasado.");
    caja.querySelector('input[type="radio"]').focus();
    return;
  }
  const item = agendaRegistrarVigente(caja, respuesta);
  if (!item) return;
  if (respuesta !== "noLlegara" && globalThis.FinanceOcultarCifras?.activo?.()) {
    agendaRegistrarInvalidar(caja, "Las cifras están ocultas. Muéstralas con el ojo de la cabecera para revisar el importe.");
    return;
  }
  const campo = caja.querySelector("[data-registrar-importe]");
  const O = globalThis.FinanceCanonicalOcurrencias;
  const leido = respuesta === "llegoOtro" ? campo.value : null;
  const resuelto = O.resolverOcurrencia({ item, respuesta, today: isoLocalDate(new Date()), importe: leido, leerImporte: globalThis.FinanceUxShell?.parseAmountInput });
  if (!resuelto.ok) {
    const valor = globalThis.FinanceUxShell?.parseAmountInput?.(leido);
    agendaRegistrarError(caja, !String(leido ?? "").trim() ? "Escribe el importe." : typeof valor === "number" && valor < 0 ? "El importe no puede ser negativo." : AGENDA_REGISTRAR_ERRORES[resuelto.motivo] || "Revisa el importe.");
    campo.focus();
    return;
  }
  const { efecto } = resuelto;
  const previsto = money(item.amount, true);
  const filas = [
    ["Partida", item.label],
    ["Mes", agendaRegistrarMesTexto(resuelto.mes)],
    ["Fecha prevista", displayShortDate(item.date)],
    ["Importe previsto", previsto],
    efecto.tipo === "real" ? ["Importe que se registra", money(efecto.importe, true)] : null,
  ].filter(Boolean);
  const resumen = caja.querySelector("[data-registrar-resumen]");
  resumen.innerHTML = `<dl>${filas.map(([t, d]) => `<div><dt>${t}</dt><dd>${escapeHtml(d)}</dd></div>`).join("")}</dl>
    <p>${escapeHtml(agendaRegistrarEfecto(item, efecto))}</p>
    <button type="button" class="e19-btn e19-btn-primary" data-registrar-accion="confirmar">${efecto.tipo === "real" ? "Confirmar importe" : `Confirmar que no ${item.kind === "income" ? "llegará" : "se cargará"}`}</button>`;
  resumen.hidden = false;
  agendaRegistro = { clave: caja.dataset.registrar, respuesta, texto: campo.value, revisado: { firma: caja.dataset.registrarFirma, respuesta, importe: efecto.tipo === "real" ? efecto.importe : null } };
  resumen.focus(); // no al botón: un segundo Intro no debe confirmar sin leer
}

/** El foco vuelve a la línea de la ocurrencia; si ya no está, a la que ocupa su sitio, y si no queda ninguna, al título de la Agenda. */
function agendaRegistrarEnfocar(clave, puesto = 0) {
  if (!qs("planPrevisionV2")?.querySelector(".prev-v2-agenda")) return;
  const item = agendaRegistrarItem(clave);
  previsionV2Agenda = { ...previsionV2Agenda, abierta: item?.id || "" };
  previsionV2AgendaRepintaLista();
  const caja = qs("planPrevisionV2");
  const lineas = [...caja.querySelectorAll("[data-prevision-v2-agenda-item]")];
  const linea = (item && lineas.find((l) => l.dataset.previsionV2AgendaItem === item.id)) || lineas[Math.min(puesto, lineas.length - 1)];
  const destino = linea || caja.querySelector(".prev-v2-agenda-titulo");
  if (!linea) destino?.setAttribute("tabindex", "-1");
  // Con otra pestaña de Plan delante («Deshacer» desde el aviso) la línea no se ve: el foco va a la pestaña abierta, sin cambiar de sitio.
  if (destino?.getClientRects().length) destino.focus();
  else document.querySelector('#planTabs [aria-current="true"]')?.focus();
}

function agendaRegistrarConfirmar(caja) {
  const revisado = agendaRegistro?.clave === caja.dataset.registrar ? agendaRegistro.revisado : null;
  if (!revisado) return;
  const item = agendaRegistrarVigente(caja, revisado.respuesta);
  if (!item) return;
  if (revisado.importe !== null && globalThis.FinanceOcultarCifras?.activo?.()) {
    agendaRegistrarInvalidar(caja, "Las cifras están ocultas. Muéstralas con el ojo de la cabecera y revisa de nuevo el importe.");
    return;
  }
  const clave = agendaRegistrarClave(item);
  const puesto = [...qs("planPrevisionV2").querySelectorAll("[data-prevision-v2-agenda-item]")].findIndex((l) => l.dataset.previsionV2AgendaItem === item.id);
  const abierto = agendaRegistro;
  agendaRegistro = null; // antes de escribir: un segundo toque ya no encuentra nada revisado
  // Un importe revisado se escribe tal cual se enseñó, también el previsto.
  const resultado = answerOcurrencia({
    item, respuesta: revisado.importe === null ? "noLlegara" : "llegoOtro", importe: revisado.importe,
    alDeshacer: () => agendaRegistrarEnfocar(clave, puesto),
  });
  if (!resultado.ok) {
    agendaRegistro = abierto;
    agendaRegistrarInvalidar(caja, resultado.motivo === "ya-respondida" ? "Este movimiento ya tenía respuesta y no se ha cambiado." : "No se ha podido registrar y no se ha guardado nada. Vuelve a intentarlo.");
    return;
  }
  globalThis.FinanceMedidor?.anotar("agenda", "accion");
  agendaRegistrarEnfocar(clave, puesto);
}

function agendaRegistrarCancelar(caja, { foco = true } = {}) {
  agendaRegistro = null;
  caja.querySelectorAll('input[type="radio"]').forEach((radio) => { radio.checked = false; });
  const campo = caja.querySelector("[data-registrar-importe]");
  campo.value = "";
  caja.querySelector("[data-registrar-campo]").hidden = true;
  agendaRegistrarInvalidar(caja);
  caja.open = false;
  if (foco) caja.querySelector("summary").focus();
}

function attachAgendaRegistrar(box) {
  if (!box || box.__agendaRegistrar) return;
  box.__agendaRegistrar = true;
  const cajaDe = (event) => event.target.closest?.("[data-registrar]");
  box.addEventListener("click", (event) => {
    const boton = event.target.closest?.("[data-registrar-accion]");
    if (!boton) return;
    ({ cancelar: (c) => agendaRegistrarCancelar(c), revisar: agendaRegistrarRevisar, confirmar: agendaRegistrarConfirmar })[boton.dataset.registrarAccion]?.(cajaDe(event));
  });
  const alEditar = (event) => {
    const caja = cajaDe(event);
    if (!caja) return;
    const respuesta = caja.querySelector('input[type="radio"]:checked')?.value || "";
    caja.querySelector("[data-registrar-campo]").hidden = respuesta !== "llegoOtro";
    agendaRegistro = { clave: caja.dataset.registrar, respuesta, texto: caja.querySelector("[data-registrar-importe]").value, revisado: null };
    agendaRegistrarInvalidar(caja);
  };
  box.addEventListener("input", alEditar);
  box.addEventListener("keydown", (event) => {
    const caja = cajaDe(event);
    if (!caja) return;
    if (event.key === "Escape" && caja.open) { event.preventDefault(); agendaRegistrarCancelar(caja); }
    if (event.key === "Enter" && event.target.matches("[data-registrar-importe]")) { event.preventDefault(); agendaRegistrarRevisar(caja); }
  });
  // Uno abierto a la vez; cerrarlo con su título también descarta lo escrito.
  box.addEventListener("toggle", (event) => {
    const caja = event.target;
    if (!caja.matches?.("[data-registrar]")) return;
    if (caja.open) {
      box.querySelectorAll("[data-registrar][open]").forEach((otra) => { if (otra !== caja) otra.open = false; });
      if (agendaRegistro?.clave !== caja.dataset.registrar) agendaRegistro = { clave: caja.dataset.registrar, respuesta: "", texto: "", revisado: null };
    } else if (agendaRegistro?.clave === caja.dataset.registrar) {
      agendaRegistrarCancelar(caja, { foco: false });
    }
  }, true);
}

if (typeof module === "object" && module.exports) module.exports = { agendaRegistrarMes, agendaRegistrarClave };
