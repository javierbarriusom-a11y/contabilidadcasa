// N14 (29/11/2026, D-N62) · «Eventos»: Navidad, vacaciones… Un evento (nombre, presupuesto, fechas) cuenta los movimientos que el hogar
// le pone desde la ficha de cada uno; no cambia su partida ni ningún real (canonical-eventos.js). Mientras dura, una línea en Hoy › Mes
// («Navidad 2026: 640 € de 1.200 €, quedan 12 días»), en los dos temas. Se guarda en «eventos-hogar», que va en la copia y se sincroniza.
//
// Script de pantalla: se carga antes de app.js y comparte su ámbito global (qs, escapeHtml, money, storageGet/Set/Key, transactionIdentity,
// movementIsInternalTransfer, baseData…), que solo se usan al pintar o al pulsar.
(function attachEventosUi(root) {
  "use strict";

  const EVENTOS_CLAVE = "eventos-hogar";
  let motorRecibido = null;
  let filaPintada = null; // el movimiento para el que se pintó el selector: la ficha puede vaciar el suyo al cerrarse a destiempo
  const motor = () => motorRecibido || root.FinanceCanonicalEventos || null;
  const esc = (v) => escapeHtml(String(v ?? ""));
  const euros = (v) => money(Math.round(Number(v) || 0));
  const hoyIso = () => isoLocalDate(new Date());

  function leer() {
    let raw = null;
    try { raw = JSON.parse(storageGet(storageKey(EVENTOS_CLAVE), "null")); } catch { raw = null; }
    return motor() ? motor().normalizar(raw) : { eventos: [], etiquetas: {} };
  }

  function guardar(store) {
    try { storageSet(storageKey(EVENTOS_CLAVE), JSON.stringify(store)); } catch { /* sin almacén: dura lo que la pestaña */ }
  }

  function movimientos() {
    return (baseData?.transactions || []).map((row) => ({
      clave: transactionIdentity(row),
      importe: Number(row.amount),
      traspaso: typeof movementIsInternalTransfer === "function" && movementIsInternalTransfer(row),
    }));
  }

  // ---------- Hoy › Mes ----------

  /** Los eventos en curso, con su frase. Los dos temas la pintan a su manera. */
  function enCurso(hoy = hoyIso(), engine = null) {
    if (engine) motorRecibido = engine;
    const m = motor();
    if (!m) return [];
    const store = leer();
    if (!store.eventos.length) return [];
    const movs = movimientos();
    return store.eventos
      .map((e) => m.resumen(e, movs, store.etiquetas, hoy))
      .filter((r) => r.estado === "activo")
      .map((r) => ({ ...r, texto: m.frase(r, euros) }));
  }

  function hoyHtml(hoy, engine) {
    const lista = enCurso(hoy, engine);
    if (!lista.length) return "";
    return lista.map((r) => `<p class="hoy-v2-month-real${r.pasado ? " is-over" : ""}" data-evento-hoy="${esc(r.id)}">${esc(r.texto)}</p>`).join("");
  }

  // ---------- La ficha del movimiento ----------

  function fichaHtml(row) {
    if (!row || !motor()) return "";
    filaPintada = row;
    const store = leer();
    const clave = transactionIdentity(row);
    const actual = store.etiquetas[clave] || "";
    const hoy = hoyIso();
    const ordenados = store.eventos.slice().sort((a, b) => (b.hasta >= hoy) - (a.hasta >= hoy) || b.desde.localeCompare(a.desde));
    const opciones = [`<option value=""${actual ? "" : " selected"}>Ninguno</option>`, ...ordenados.map((e) => `<option value="${esc(e.id)}"${e.id === actual ? " selected" : ""}>${esc(e.nombre)}</option>`), `<option value="__nuevo">+ Nuevo evento…</option>`].join("");
    return `<section class="ficha-mov-bloque" aria-labelledby="fichaMovEventoTitulo" data-ficha-evento>
      <h4 id="fichaMovEventoTitulo">Evento <span class="ficha-mov-opcional">opcional</span></h4>
      <p class="e19-kpi-note">Para saber cuánto cuesta algo que cruza partidas (Navidad, unas vacaciones). No cambia la partida ni ningún importe: el evento solo lo cuenta.</p>
      <label class="ficha-mov-campo"><span>Evento</span><select id="movementDetailEvento">${opciones}</select></label>
      <div id="fichaMovEventoNuevo" hidden>
        <label class="ficha-mov-campo"><span>Nombre</span><input type="text" id="fichaMovEventoNombre" maxlength="60" placeholder="Navidad 2026" /></label>
        <div class="ficha-mov-pareja">
          <label class="ficha-mov-campo"><span>Desde</span><input type="date" id="fichaMovEventoDesde" /></label>
          <label class="ficha-mov-campo"><span>Hasta</span><input type="date" id="fichaMovEventoHasta" /></label>
        </div>
        <label class="ficha-mov-campo"><span>Presupuesto (€, opcional)</span><input type="text" inputmode="decimal" id="fichaMovEventoPresupuesto" /></label>
        <p class="ficha-mov-error" id="fichaMovEventoError" role="alert" hidden></p>
        <button type="button" class="e19-btn e19-btn-secondary" data-evento-crear>Crear y poner este movimiento</button>
      </div>
    </section>`;
  }

  function filaActual() {
    return (typeof movementDetailTransaction !== "undefined" && movementDetailTransaction) || filaPintada;
  }

  function poner(row, eventoId) {
    const store = leer();
    const clave = transactionIdentity(row);
    const antes = store.etiquetas[clave] || "";
    if (antes === eventoId) return;
    if (eventoId) store.etiquetas[clave] = eventoId;
    else delete store.etiquetas[clave];
    guardar(store);
    const nombre = store.eventos.find((e) => e.id === (eventoId || antes))?.nombre || "el evento";
    const texto = eventoId ? `Movimiento puesto en «${nombre}». Su partida no cambia.` : `Movimiento quitado de «${nombre}».`;
    const deshacer = () => {
      const s = leer();
      if (antes) s.etiquetas[clave] = antes;
      else delete s.etiquetas[clave];
      guardar(s);
      if (qs("movementDetailEvento")) qs("movementDetailEvento").value = antes;
      refrescarHoy();
    };
    if (typeof showUndoToast === "function") showUndoToast(texto, deshacer);
    else announceStatus(texto);
    refrescarHoy();
  }

  // Etiquetar se hace desde la ficha (en Movimientos): Hoy se pinta de nuevo al volver a él, con lo guardado.
  function refrescarHoy() {}

  function crearDesdeFicha() {
    const row = filaActual();
    const m = motor();
    if (!row || !m) return;
    const res = m.crear({
      id: `evento-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      nombre: qs("fichaMovEventoNombre")?.value,
      presupuesto: typeof parseAmountField === "function" ? parseAmountField(qs("fichaMovEventoPresupuesto")?.value || "") ?? "" : qs("fichaMovEventoPresupuesto")?.value,
      desde: qs("fichaMovEventoDesde")?.value,
      hasta: qs("fichaMovEventoHasta")?.value,
    });
    const error = qs("fichaMovEventoError");
    if (!res.ok) {
      if (error) { error.hidden = false; error.textContent = res.error; }
      return;
    }
    if (error) error.hidden = true;
    const store = leer();
    store.eventos.push(res.evento);
    guardar(store);
    const select = qs("movementDetailEvento");
    if (select) {
      const opt = document.createElement("option");
      opt.value = res.evento.id;
      opt.textContent = res.evento.nombre;
      select.insertBefore(opt, select.querySelector('option[value="__nuevo"]'));
      select.value = res.evento.id;
    }
    qs("fichaMovEventoNuevo").hidden = true;
    poner(row, res.evento.id);
  }

  function alCambiar(event) {
    if (event.target?.id !== "movementDetailEvento") return;
    const row = filaActual();
    if (!row) return;
    const valor = event.target.value;
    const nuevo = qs("fichaMovEventoNuevo");
    if (valor === "__nuevo") {
      if (nuevo) nuevo.hidden = false;
      const hoy = hoyIso();
      if (qs("fichaMovEventoDesde") && !qs("fichaMovEventoDesde").value) qs("fichaMovEventoDesde").value = String(row.date || hoy).slice(0, 10);
      qs("fichaMovEventoNombre")?.focus();
      return;
    }
    if (nuevo) nuevo.hidden = true;
    poner(row, valor);
  }

  function alPulsar(event) {
    if (event.target.closest?.("[data-evento-crear]")) crearDesdeFicha();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("change", alCambiar);
    document.addEventListener("click", alPulsar);
  }

  root.eventosHoyHtml = hoyHtml;
  root.eventosEnCurso = enCurso;
  root.eventoFichaHtml = fichaHtml;
  root.FinanceEventosUi = { leer, poner, enCurso, hoyHtml, fichaHtml };
})(typeof globalThis !== "undefined" ? globalThis : this);
