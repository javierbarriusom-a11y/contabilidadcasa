// PV-8 (23/12/2026, docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md) · «¿Está ya en la previsión?», dentro de cada seguro del mapa anual de pagos grandes. El hogar
// dice qué pago previsto es el seguro y de qué cuenta sale; canonical-vencimientos.js decide si queda acreditado. No cambia la previsión; sí decide qué
// partida es el seguro en el mapa anual (24/12/2026), y con ello su total y «De verdad libre». Evita añadir dos veces el mismo pago o echarlo en falta. Se guarda en scenarioSettings (va en la copia y en la nube, como los propios seguros).
//
// Se descarga con su motor al pintar un mapa que tenga seguros (mapa-pagos-ui.js). Al cargarse no toca el DOM: solo declaraciones.

let seguroIncluidoAbierto = ""; // el id del seguro con el formulario abierto: el mapa se repinta y no debe cerrarlo
let seguroIncluidoError = "";
let seguroIncluidoAviso = { clave: "", texto: "" }; // un aviso a la vista dentro de su seguro, hasta la siguiente acción

const SEGURO_CUENTAS = ["CaixaBank", "Mediolanum", "Efectivo"]; // las mismas etiquetas que guarda el importador en `account`

const seguroFecha = (iso, conAnio = false) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long", ...(conAnio ? { year: "numeric" } : {}) });
const seguroOrigen = (el) => ({ tipo: "seguro", id: el.dataset.seguroId, mes: el.dataset.seguroMes });

/**
 * Los pagos previstos con el importe del PLAN. La previsión les suma la inflación y el escenario activo, y la prima no los lleva: comparados así nunca
 * coincidirían. Solo se cambia si la partida tiene un único pago ese mes; con varios no se sabe cuál es cuál y el clasificador ya no los acredita.
 */
function seguroIncluidoEventos(meses) {
  const eventos = (canonicalDailyEngineRuns.active?.rows || []).flatMap((row) => row.events || []).filter((e) => e.kind === "outflow" && meses.has(e.mes));
  const claveDe = (serie, mes) => JSON.stringify([serie, mes]);
  const veces = new Map();
  eventos.forEach((e) => veces.set(claveDe(e.serie, e.mes), (veces.get(claveDe(e.serie, e.mes)) || 0) + 1));
  const plan = new Map();
  meses.forEach((key) => {
    const month = monthByKey(key);
    if (month) planningSectionsForMonth("expense", month).forEach((section) => section.rows.forEach((row) => plan.set(claveDe(seriesKeyForRow(row), key), round2(forwardPlanningInfo(row, month).value))));
  });
  return eventos.map((e) => {
    const k = claveDe(e.serie, e.mes);
    return e.serie && veces.get(k) === 1 && plan.get(k) > 0 ? { ...e, amount: plan.get(k) } : e;
  });
}

function seguroIncluidoEntrada(guardado = scenarioSettings.vencimientoVinculos) {
  const V = globalThis.FinanceCanonicalVencimientos;
  const hoy = isoLocalDate(new Date());
  const dias = canonicalDailyEngineRuns.active?.rows || [];
  const vencimientos = dias.length ? V.vencimientosDeSeguros(insurancePolicies(), { desde: String(dias[0].date).slice(0, 7), hasta: String(dias[dias.length - 1].date).slice(0, 7) }) : [];
  return {
    guardado,
    vencimientos,
    eventos: seguroIncluidoEventos(new Set(vencimientos.map((v) => v.mes).filter(Boolean))),
    movimientos: canonicalLedgerTransactions().map((t) => ({ serie: t.mapping?.rowKey, fecha: String(t.date || "").slice(0, 10), cuenta: t.account })).filter((m) => m.fecha <= hoy), // la elegida al importar, no `accountId`
    divisa: "EUR", // el propietario confirmó el 23/12/2026 que todo está en euros
  };
}

function seguroIncluidoPorque(r, dudas, propuestas) {
  const c = r.candidatos[0];
  if (r.motivo === "vinculo-huerfano") return "El pago que confirmasteis ya no está en la previsión.";
  if (r.contradice.includes("importe") && c) return `Lo confirmasteis, pero ya no coincide: ${money(c.importe, true)} en la partida y ${money(c.importe - c.diferenciaImporte, true)} en el seguro.`;
  const duda = dudas.find((d) => d.dato === "cuenta" && c && d.id === c.serie && d.mes === c.mes);
  if (duda?.motivo === "ultimo-cargo-de-otra-cuenta") return `El último cargo de «${c.nombre}» salió de ${propuestas[c.serie]?.cuenta || "otra cuenta"}. Confirmad otra vez de qué cuenta se paga.`;
  if (duda) return `El último día con cargos de «${c.nombre}» salieron de dos cuentas. Confirmad otra vez de cuál se paga este seguro.`;
  return "Lo confirmasteis, pero algún dato ha cambiado y ya no se puede comprobar.";
}

function seguroIncluidoFormulario(clave, r, listo) {
  const vistos = new Set();
  const candidatos = r.candidatos.filter((c) => c.vinculable && !vistos.has(c.serie) && vistos.add(c.serie));
  const filas = candidatos.map((c) => {
    const igual = c.comparacion.importe === "igual";
    const nota = igual ? "Mismo importe." : c.diferenciaImporte === null ? "Falta la prima del seguro: no se puede confirmar." : `${money(Math.abs(c.diferenciaImporte), true)} ${c.diferenciaImporte > 0 ? "más" : "menos"} que el seguro: no se puede confirmar hasta que coincidan.`;
    return `<label class="mpg-seguro-opcion"><input type="radio" name="seguro-${escapeHtml(clave)}" value="${escapeHtml(c.serie)}"${igual ? "" : " disabled"} data-cuenta="${escapeHtml(listo.propuestas[c.serie]?.cuenta || "")}" data-visto="${escapeHtml(listo.propuestas[c.serie]?.fecha || "")}"><span><strong>${escapeHtml(c.nombre)}</strong> · ${escapeHtml(seguroFecha(c.fecha))} · ${escapeHtml(money(c.importe, true))}<small>${escapeHtml(nota)}</small></span></label>`;
  }).join("");
  const otras = Object.values(listo.propuestas).map((p) => p.cuenta).filter((x) => x && !SEGURO_CUENTAS.includes(x));
  const opciones = [...SEGURO_CUENTAS, ...new Set(otras)].map((x) => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join("");
  return `<fieldset class="mpg-seguro-pagos"><legend>¿Cuál de estos pagos es?</legend>${filas}</fieldset>
    <label class="mpg-seguro-cuenta"><span>¿De qué cuenta se paga?</span><select data-seguro-cuenta><option value="">Elegir cuenta</option>${opciones}</select><small data-seguro-propuesta hidden></small></label>
    <p class="mpg-seguro-error" role="alert"${seguroIncluidoError ? "" : " hidden"}>${escapeHtml(seguroIncluidoError)}</p>
    <p class="mpg-seguro-botones"><button type="button" class="e19-btn e19-btn-primary" data-seguro-accion="confirmar">Es este pago</button><button type="button" class="e19-btn e19-btn-secondary" data-seguro-accion="cancelar">Cancelar</button></p>`;
}

function seguroIncluidoHtml(el, listo, resultados) {
  const aviso = seguroIncluidoAviso.clave === `${el.dataset.seguroId}|${el.dataset.seguroMes}` ? `<p class="mpg-seguro-error">${escapeHtml(seguroIncluidoAviso.texto)}</p>` : "";
  const titulo = `<h5>¿Está ya en la previsión?</h5>${aviso}`;
  const boton = (accion, texto) => `<p class="mpg-seguro-botones"><button type="button" class="e19-btn e19-btn-secondary" data-seguro-accion="${accion}">${texto}</button></p>`;
  if (!listo.ok) return `${titulo}<p>No se pueden leer las confirmaciones guardadas. No se ha cambiado nada.</p>`;
  const { id, mes } = seguroOrigen(el);
  const r = resultados.find((x) => x.id === id && x.mes === mes);
  if (!canonicalDailyEngineRuns.active?.rows?.length) return `${titulo}<p>Todavía no se puede comprobar: la previsión no está calculada.</p>`;
  if (r?.motivo === "identificador-repetido") return `${titulo}<p>No se puede comprobar: hay otro seguro guardado con el mismo identificador. No borréis ninguno: se quitarían los dos.</p>`;
  if (!r) return `${titulo}<p>No se puede comprobar: a este seguro le falta un dato interno. No se ha cambiado nada.</p>`;
  if (r.estado === "incluido") {
    const m = r.movimiento;
    return `${titulo}<p><strong><span aria-hidden="true">✓</span> Sí, ya está contado.</strong> Es «${escapeHtml(m.nombre)}», ${escapeHtml(seguroFecha(m.fecha))}, ${escapeHtml(money(m.importe, true))}, desde ${escapeHtml(m.cuenta)}. No hace falta añadirlo.${r.estimado ? " La prima es la del último año que declarasteis." : ""}</p>${boton("quitar", "Quitar la confirmación")}`;
  }
  const vinculado = listo.estado.vinculos.some((v) => v?.origen?.tipo === "seguro" && v.origen.id === id && v.origen.mes === mes);
  // Al revisar un vínculo vivo, los pagos se buscan como si no lo tuviera: puede que ahora sea otro.
  const V = globalThis.FinanceCanonicalVencimientos;
  const libre = vinculado ? V.clasificar({ ...listo.datos, vinculos: V.desvincular(listo.estado, { tipo: "seguro", id, mes }).estado.vinculos }).resultados.find((x) => x.id === id && x.mes === mes) : r;
  const hay = Boolean(libre?.candidatos.length);
  if (hay && seguroIncluidoAbierto === `${id}|${mes}`) return titulo + seguroIncluidoFormulario(`${id}-${mes}`, libre, listo);
  const mesTexto = escapeHtml(mapaPagosMonthName(mes));
  const verPlan = `<button type="button" class="e19-btn e19-btn-secondary" data-mapa-pagos-plan="${escapeHtml(mes)}">Ver el plan de ${mesTexto}</button>`;
  if (vinculado) return `${titulo}<p>${escapeHtml(seguroIncluidoPorque(r, listo.dudas, listo.propuestas))}</p><p class="mpg-seguro-botones">${hay ? '<button type="button" class="e19-btn e19-btn-secondary" data-seguro-accion="abrir">Revisar</button>' : verPlan}<button type="button" class="e19-btn e19-btn-secondary" data-seguro-accion="quitar">Quitar la confirmación</button></p>`;
  const anterior = hay ? seguroIncluidoAnterior({ id, mes }, r, listo) : null;
  if (anterior) return titulo + seguroIncluidoAnteriorHtml(anterior, r);
  if (hay) return `${titulo}<p>Sin confirmar. Hay ${r.candidatos.length === 1 ? "un pago parecido" : `${r.candidatos.length} pagos parecidos`} en ${mesTexto}.</p>${boton("abrir", "Comprobarlo")}`;
  const nada = r.motivo === "parecidos-ya-vinculados" ? `El pago parecido de ${mesTexto} ya está confirmado para otro seguro. Este puede faltar, o estar dentro de otra partida.` : `No hay ningún pago parecido en ${mesTexto}. Puede faltar, o estar dentro de otra partida.`;
  return `${titulo}<p>${nada}</p><p class="mpg-seguro-botones">${verPlan}</p>`;
}

/**
 * El pago que el hogar confirmó la última vez para este seguro, si este año vuelve a estar. Solo lo propone: confirmar sigue siendo del hogar. Si después dijo que son dos pagos distintos,
 * o si la partida tiene varios pagos ese mes, no se propone nada.
 */
function seguroIncluidoAnterior({ id, mes }, r, listo) {
  const antes = listo.estado.vinculos.filter((v) => v?.origen?.tipo === "seguro" && v.origen.id === id && /^\d{4}-(0[1-9]|1[0-2])$/.test(v.origen.mes) && v.origen.mes < mes && v.destino?.serie && v.destino.mes === v.origen.mes).sort((a, b) => b.origen.mes.localeCompare(a.origen.mes))[0];
  if (!antes || mapaPagosDistintos().includes(`policy:${id}>${antes.destino.serie}`)) return null;
  const suyos = r.candidatos.filter((c) => c.serie === antes.destino.serie);
  if (suyos.length !== 1 || !suyos[0].vinculable) return null;
  const propuesta = listo.propuestas[antes.destino.serie];
  // La cuenta es la que se confirmó entonces. El último cargo de la partida puede ser de otro seguro o estar ya corregido por el hogar: si no coincide, se dicen las dos y elige él.
  const cuenta = globalThis.FinanceCanonicalVencimientos.confirmacion(listo.estado, "seguro", id, antes.origen.mes)?.cuenta || "";
  const cargo = propuesta?.fecha ? propuesta : null;
  return { mes: antes.origen.mes, pago: suyos[0], cuenta, cargo, seguro: Boolean(cuenta) && (!cargo || cargo.cuenta === cuenta) };
}

function seguroIncluidoAnteriorHtml(a, r) {
  const era = `<p>Sin confirmar. En ${escapeHtml(mapaPagosMonthName(a.mes))} confirmasteis que era «${escapeHtml(a.pago.nombre)}».`;
  const boton = (accion, clase) => `<button type="button" class="e19-btn e19-btn-${clase}" data-seguro-accion="${accion}"`;
  const elegir = `${boton("abrir", "secondary")}>`;
  if (a.pago.comparacion.importe !== "igual") {
    const diferencia = a.pago.diferenciaImporte === null ? "falta la prima del seguro" : `${escapeHtml(money(a.pago.importe, true))} en la partida y ${escapeHtml(money(a.pago.importe - a.pago.diferenciaImporte, true))} en el seguro`;
    return `${era} Esta vez no coincide: ${diferencia}.</p><p class="mpg-seguro-botones">${elegir}Comprobarlo</button></p>`;
  }
  if (!a.seguro) return `${era}${a.cuenta && a.cargo ? ` Se pagó desde ${escapeHtml(a.cuenta)}, pero ${a.cargo.cuenta ? `el último cargo de esa partida salió de ${escapeHtml(a.cargo.cuenta)}` : "el último día con cargos de esa partida salieron de dos cuentas"}.` : ""}</p><p class="mpg-seguro-botones">${elegir}Comprobarlo</button></p>`;
  return `${era} Ahora está el ${escapeHtml(seguroFecha(a.pago.fecha))}, ${escapeHtml(money(a.pago.importe, true))}, y saldría de ${escapeHtml(a.cuenta)}, como entonces.${r.estimado ? " La prima es la del último año que declarasteis." : ""}</p>
    <p class="mpg-seguro-botones">${boton("repetir", "primary")} data-serie="${escapeHtml(a.pago.serie)}" data-cuenta="${escapeHtml(a.cuenta)}" data-visto="${escapeHtml(a.cargo?.fecha || "")}">Sí, es el mismo</button>${elegir}Elegir otro</button></p>`;
}

/** Rellena el hueco de cada seguro del mapa. */
function seguroIncluidoPintar(caja) {
  const huecos = [...caja.querySelectorAll("[data-seguro-id]")];
  if (!huecos.length) return;
  const V = globalThis.FinanceCanonicalVencimientos;
  const listo = V.preparar(seguroIncluidoEntrada());
  const resultados = listo.ok ? V.clasificar(listo.datos).resultados : [];
  huecos.forEach((el) => {
    const html = seguroIncluidoHtml(el, listo, resultados);
    if (el.__html !== html) { el.innerHTML = html; el.__html = html; }
    if (!el.__escucha) {
      el.__escucha = true;
      el.addEventListener("click", seguroIncluidoClic);
      el.addEventListener("change", seguroIncluidoElegir);
    }
  });
}

/** Al elegir un pago se propone su cuenta, diciendo de dónde sale. Confirmar es pulsar el botón. */
function seguroIncluidoElegir(event) {
  const radio = event.target;
  const caja = event.currentTarget;
  caja.querySelector('[role="alert"]').hidden = true;
  if (radio.type !== "radio") return;
  const nota = caja.querySelector("[data-seguro-propuesta]");
  const { cuenta, visto } = radio.dataset;
  if (cuenta) caja.querySelector("[data-seguro-cuenta]").value = cuenta;
  nota.hidden = !cuenta;
  nota.textContent = cuenta ? `Propuesta: el último cargo de esta partida, del ${seguroFecha(visto, true)}, salió de ${cuenta}.` : "";
}

function seguroIncluidoGuardar(estado, texto, caja, serie = "") {
  if (laboratorioWriteGuard("Confirmar un seguro")) return;
  const antes = scenarioSettings.vencimientoVinculos;
  const { id, mes } = seguroOrigen(caja);
  // Confirmar que es ese pago retira el «son dos pagos distintos» que se hubiera dicho de la misma pareja: manda lo último. «Deshacer» repone las dos cosas.
  const pareja = `policy:${id}>${serie}`;
  const eranDos = Boolean(serie) && mapaPagosDistintos().includes(pareja);
  const poner = (valor, distintos = false) => {
    if (eranDos) mapaPagosDistinto(pareja, distintos);
    if (valor === undefined) delete scenarioSettings.vencimientoVinculos;
    else scenarioSettings.vencimientoVinculos = valor;
    saveScenarioSettings();
    // Lo confirmado decide qué partida es este seguro: cambia el total del mapa y lo «De verdad libre». Se repintan sin plegar lo que estaba abierto.
    mapaPagosRepintar();
    seguroIncluidoPintar(document);
    [...document.querySelectorAll("[data-seguro-id]")].find((el) => el.dataset.seguroId === id && el.dataset.seguroMes === mes)?.querySelector("button")?.focus();
  };
  seguroIncluidoAbierto = "";
  seguroIncluidoError = "";
  poner(estado);
  announceStatus(texto);
  const escrito = JSON.stringify(estado);
  showUndoToast(texto, () => {
    if (laboratorioWriteGuard("Deshacer la confirmación de un seguro")) return;
    // Si entretanto ha llegado otra cosa (la nube, una copia, otra pestaña), reponer lo de antes la borraría.
    if (JSON.stringify(scenarioSettings.vencimientoVinculos) !== escrito) {
      seguroIncluidoAviso = { clave: `${id}|${mes}`, texto: "No se ha deshecho: las confirmaciones han cambiado después. Podéis cambiarla aquí." };
      seguroIncluidoPintar(document);
      return announceStatus(seguroIncluidoAviso.texto);
    }
    poner(antes, true);
    announceStatus("Deshecho.");
  });
}

function seguroIncluidoClic(event) {
  const accion = event.target.closest?.("[data-seguro-accion]")?.dataset.seguroAccion;
  if (!accion) return;
  const V = globalThis.FinanceCanonicalVencimientos;
  const caja = event.currentTarget;
  const avisoVisto = seguroIncluidoAviso;
  seguroIncluidoAviso = { clave: "", texto: "" };
  const origen = seguroOrigen(caja);
  const clave = `${origen.id}|${origen.mes}`;
  if (accion === "abrir" || accion === "cancelar") {
    seguroIncluidoAbierto = accion === "abrir" ? clave : "";
    seguroIncluidoError = "";
    seguroIncluidoPintar(document);
    caja.querySelector(accion === "abrir" ? "input:not(:disabled), button" : "button")?.focus();
    return;
  }
  if (accion === "quitar") {
    const r = V.desvincular(scenarioSettings.vencimientoVinculos, origen);
    if (r.ok) seguroIncluidoGuardar(r.estado, "Confirmación quitada. La previsión no cambia; el total del mapa puede cambiar.", caja);
    return;
  }
  if (accion === "repetir") {
    const { serie, cuenta, visto } = event.target.closest("[data-seguro-accion]").dataset;
    const visible = caja.__html;
    const avisar = (texto) => {
      seguroIncluidoAviso = { clave, texto };
      seguroIncluidoPintar(document);
      caja.querySelector("button")?.focus();
      announceStatus(texto);
    };
    seguroIncluidoAviso = avisoVisto; // un aviso anterior a la vista no es un cambio de datos
    seguroIncluidoPintar(document); // con los datos de ahora: solo se confirma lo que se estaba viendo
    seguroIncluidoAviso = { clave: "", texto: "" };
    if (caja.__html !== visible) return avisar("Los datos han cambiado. No se ha confirmado nada: comprobadlo otra vez.");
    return seguroIncluidoConfirmar(caja, serie, cuenta, { fecha: visto, cuenta: visto ? cuenta : "" }, avisar);
  }
  const radio = caja.querySelector("input[type=radio]:checked");
  const cuenta = caja.querySelector("[data-seguro-cuenta]").value;
  const fallo = (texto) => {
    const error = caja.querySelector('[role="alert"]');
    error.textContent = texto;
    error.hidden = false;
  };
  if (!radio) return fallo("Elegid cuál de los pagos es.");
  if (!cuenta) return fallo("Elegid de qué cuenta se paga.");
  seguroIncluidoConfirmar(caja, radio.value, cuenta, { fecha: radio.dataset.visto, cuenta: radio.dataset.cuenta }, fallo); // `visto`: lo que se ha enseñado al confirmar
}

function seguroIncluidoConfirmar(caja, serie, cuenta, visto, fallo) {
  const V = globalThis.FinanceCanonicalVencimientos;
  const origen = seguroOrigen(caja);
  // Todo o nada: se quita el vínculo anterior si lo hay, se confirman las dos cuentas y se vincula. Solo se guarda si el resultado queda acreditado.
  const previo = V.desvincular(scenarioSettings.vencimientoVinculos, origen);
  const partida = V.confirmarCuenta(previo.ok ? previo.estado : scenarioSettings.vencimientoVinculos, { tipo: "partida", id: serie, mes: origen.mes, cuenta, visto });
  const seguro = partida.ok ? V.confirmarCuenta(partida.estado, { ...origen, cuenta }) : partida;
  const r = seguro.ok ? V.vincular(seguroIncluidoEntrada(seguro.estado), { origen, destino: { serie, mes: origen.mes } }) : seguro;
  if (!r.ok) return fallo(r.motivo === "movimiento-ya-vinculado" ? "Ese pago ya está confirmado para otro seguro." : r.motivo === "varios-movimientos" ? "Esa partida tiene varios pagos este mes: no se puede saber cuál es." : "No se puede confirmar con los datos actuales. No se ha cambiado nada.");
  seguroIncluidoGuardar(r.estado, "Seguro confirmado: ya está contado en la previsión.", caja, serie);
}
