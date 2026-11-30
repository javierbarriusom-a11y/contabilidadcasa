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

  // ---------- N34 · poner varios movimientos de una vez (desde «Buscar y sumar») ----------
  // La búsqueda de Movimientos (p. ej. «juguetes», «amazon») da una lista; aquí se pone entera en un evento con un periodo opcional, viendo cada fila
  // y pudiendo quitarla. Lo que ya está en OTRO evento sale sin marcar (no se quita de donde está sin que se vea) y un ingreso también. No cambia
  // ninguna partida ni ningún real, igual que la ficha (el evento solo cuenta). «Qué ocurrirá» antes y «Deshacer» después.
  const BLOQUE_MAX_FILAS = 400;
  let bloque = null; // { filas, plan, marcadas:Set, eventoId, truncadas }

  const fechaCorta = (iso) => String(iso || "").split("-").reverse().join("/").slice(0, 5);

  function sugerenciaNavidad(hoy = hoyIso()) {
    const y = Number(hoy.slice(0, 4));
    const m = Number(hoy.slice(5, 7));
    const d = Number(hoy.slice(8, 10));
    if (m < 11 && !(m === 1 && d <= 14)) return null;
    const anyo = m === 1 ? y - 1 : y;
    return { nombre: `Navidad ${anyo}`, desde: `${anyo}-12-20`, hasta: `${anyo + 1}-01-06` };
  }

  function dialogoBloque() {
    let d = document.getElementById("eventoBloqueDialogo");
    if (d) return d;
    d = document.createElement("dialog");
    d.id = "eventoBloqueDialogo";
    d.className = "action-review-dialog";
    d.setAttribute("aria-labelledby", "eventoBloqueTitulo");
    d.innerHTML = `<div>
      <h2 id="eventoBloqueTitulo">Poner en un evento</h2>
      <p class="e19-kpi-note">Lo encontrado se cuenta en el evento. <strong>No cambia la partida ni ningún importe</strong>: el evento solo lo suma.</p>
      <label class="ficha-mov-campo"><span>Evento</span><select id="eventoBloqueEvento"></select></label>
      <div id="eventoBloqueNuevo" hidden>
        <label class="ficha-mov-campo"><span>Nombre</span><input type="text" id="eventoBloqueNombre" maxlength="60" /></label>
        <div class="ficha-mov-pareja">
          <label class="ficha-mov-campo"><span>Desde</span><input type="date" id="eventoBloqueDesdeEvento" /></label>
          <label class="ficha-mov-campo"><span>Hasta</span><input type="date" id="eventoBloqueHastaEvento" /></label>
        </div>
        <label class="ficha-mov-campo"><span>Presupuesto (€, opcional)</span><input type="text" inputmode="decimal" id="eventoBloquePresupuesto" /></label>
      </div>
      <div class="ficha-mov-pareja">
        <label class="ficha-mov-campo"><span>Solo del</span><input type="date" id="eventoBloqueDesde" /></label>
        <label class="ficha-mov-campo"><span>al</span><input type="date" id="eventoBloqueHasta" /></label>
      </div>
      <p class="ficha-mov-error" id="eventoBloqueError" role="alert" hidden></p>
      <ul id="eventoBloqueLista" class="panel-uso-lista" style="max-height:38vh;overflow:auto;margin:8px 0" aria-label="Movimientos encontrados"></ul>
      <div style="position:sticky;bottom:-26px;background:var(--surface);padding:8px 0 0">
      <p class="e19-kpi-note" id="eventoBloqueResumen" role="status" aria-live="polite"></p>
      <div class="dialog-actions">
        <button type="button" class="e19-btn e19-btn-secondary" data-evento-bloque-cerrar>Cancelar</button>
        <button type="button" class="e19-btn e19-btn-primary" id="eventoBloqueAplicar" data-evento-bloque-aplicar>Poner</button>
      </div>
      </div>
    </div>`;
    document.body.appendChild(d);
    return d;
  }

  function planActual() {
    const m = motor();
    const store = leer();
    const desde = qs("eventoBloqueDesde")?.value || "";
    const hasta = qs("eventoBloqueHasta")?.value || "";
    const eventoId = bloque.eventoId === "__nuevo" ? "" : bloque.eventoId;
    return { m, store, plan: m.planBloque(bloque.filas, store.etiquetas, eventoId, { desde, hasta }) };
  }

  function pintarBloque() {
    if (!bloque) return;
    const { store, plan } = planActual();
    const nombres = Object.fromEntries(store.eventos.map((e) => [e.id, e.nombre]));
    bloque.plan = plan;
    const lista = qs("eventoBloqueLista");
    lista.innerHTML = plan.map((f, i) => {
      const nota = f.estado === "ya" ? "ya está en este evento" : f.estado === "otro" ? `ya está en «${nombres[f.desde] || "otro evento"}»: se pasaría a este` : f.estado === "ingreso" ? "ingreso (una devolución resta del evento)" : "";
      const etiqueta = `${fechaCorta(f.fecha)} · ${f.nombre} · ${money(Math.abs(f.importe), true)}${f.importe > 0 ? " (ingreso)" : ""}`;
      return `<li style="padding:6px 0"><label style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-evento-bloque-fila="${i}"${bloque.marcadas.has(f.clave) ? " checked" : ""}${f.fija ? " disabled" : ""} /><span><strong>${esc(etiqueta)}</strong>${nota ? `<br><small>${esc(nota)}</small>` : ""}</span></label></li>`;
    }).join("") || `<li class="e19-kpi-note">Ningún movimiento en ese periodo.</li>`;
    pintarResumenBloque();
  }

  // Solo el resumen y el botón: al marcar o quitar una fila no se rehace la lista (se perdería el foco del teclado).
  function pintarResumenBloque() {
    const m = motor();
    const plan = bloque.plan;
    const r = m.resumenBloque(plan, bloque.marcadas);
    const partes = [
      r.poner ? `${r.poner} ${r.poner === 1 ? "movimiento" : "movimientos"}, ${money(Math.abs(r.suma), true)} ${r.suma < 0 ? "a favor" : "en total"}` : "Nada marcado",
      r.deOtro ? `${r.deOtro} se pasan desde otro evento` : "",
      r.yaEstan ? `${r.yaEstan} ya estaban` : "",
      bloque.truncadas ? `se enseñan los ${BLOQUE_MAX_FILAS} más recientes: afinad la búsqueda para ver el resto` : "",
    ].filter(Boolean);
    qs("eventoBloqueResumen").textContent = `${partes.join(" · ")}. Su partida no cambia.`;
    qs("eventoBloqueAplicar").disabled = !r.poner;
  }

  function reiniciarMarcas() {
    const { plan } = planActual();
    bloque.marcadas = new Set(plan.filter((f) => f.marcada).map((f) => f.clave));
  }

  function opcionesEvento(store, elegido) {
    const hoy = hoyIso();
    const ordenados = store.eventos.slice().sort((a, b) => (b.hasta >= hoy) - (a.hasta >= hoy) || b.desde.localeCompare(a.desde));
    return [...ordenados.map((e) => `<option value="${esc(e.id)}"${e.id === elegido ? " selected" : ""}>${esc(e.nombre)}</option>`), `<option value="__nuevo"${elegido === "__nuevo" ? " selected" : ""}>+ Nuevo evento…</option>`].join("");
  }

  /** `rows`: los movimientos de la búsqueda (filas del banco). */
  function abrirBloque(rows) {
    const m = motor();
    if (!m || !Array.isArray(rows)) return;
    const store = leer();
    const todas = rows.filter((r) => r && Number(r.amount)).map((r) => ({
      clave: transactionIdentity(r), fecha: String(r.date || "").slice(0, 10), importe: Number(r.amount),
      traspaso: typeof movementIsInternalTransfer === "function" && movementIsInternalTransfer(r),
      nombre: (typeof movV2NombreLimpio === "function" && movV2NombreLimpio(r)) || String(r.movement || r.details || "Movimiento"),
    }));
    const ordenadas = todas.sort((a, b) => b.fecha.localeCompare(a.fecha));
    const filas = ordenadas.slice(0, BLOQUE_MAX_FILAS);
    const hoy = hoyIso();
    const vivo = store.eventos.filter((e) => e.hasta >= hoy).sort((a, b) => b.desde.localeCompare(a.desde))[0];
    bloque = { filas, truncadas: ordenadas.length > BLOQUE_MAX_FILAS, eventoId: vivo?.id || store.eventos.at(-1)?.id || "__nuevo", marcadas: new Set(), plan: [] };
    const d = dialogoBloque();
    qs("eventoBloqueEvento").innerHTML = opcionesEvento(store, bloque.eventoId);
    qs("eventoBloqueDesde").value = "";
    qs("eventoBloqueHasta").value = "";
    qs("eventoBloqueError").hidden = true;
    cambiarEventoBloque(bloque.eventoId);
    if (d.open) return;
    root.FinanceMedidor?.anotar?.("eventos-bloque", "vista");
    d.showModal();
  }

  function cambiarEventoBloque(valor) {
    bloque.eventoId = valor;
    const nuevo = qs("eventoBloqueNuevo");
    nuevo.hidden = valor !== "__nuevo";
    if (valor === "__nuevo") {
      const s = sugerenciaNavidad();
      if (!qs("eventoBloqueNombre").value && s) {
        qs("eventoBloqueNombre").value = s.nombre;
        qs("eventoBloqueDesdeEvento").value = s.desde;
        qs("eventoBloqueHastaEvento").value = s.hasta;
      }
    }
    reiniciarMarcas();
    pintarBloque();
  }

  function aplicarBloque() {
    if (!bloque) return;
    const m = motor();
    const error = qs("eventoBloqueError");
    const store = leer();
    let eventoId = bloque.eventoId;
    let creado = null;
    if (eventoId === "__nuevo") {
      const res = m.crear({
        id: `evento-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        nombre: qs("eventoBloqueNombre").value,
        presupuesto: typeof parseAmountField === "function" ? parseAmountField(qs("eventoBloquePresupuesto").value || "") ?? "" : qs("eventoBloquePresupuesto").value,
        desde: qs("eventoBloqueDesdeEvento").value,
        hasta: qs("eventoBloqueHastaEvento").value,
      });
      if (!res.ok) { error.hidden = false; error.textContent = res.error; return; }
      creado = res.evento;
      store.eventos.push(creado);
      eventoId = creado.id;
    }
    error.hidden = true;
    const { plan } = planActual();
    const claves = plan.filter((f) => !f.fija && bloque.marcadas.has(f.clave)).map((f) => f.clave);
    if (!claves.length) return;
    const r = m.aplicarBloque(store.etiquetas, claves, eventoId);
    store.etiquetas = r.etiquetas;
    guardar(store);
    const nombre = store.eventos.find((e) => e.id === eventoId)?.nombre || "el evento";
    root.FinanceMedidor?.anotar?.("eventos-bloque", "accion");
    qs("eventoBloqueDialogo")?.close();
    const texto = `${r.puestas} ${r.puestas === 1 ? "movimiento puesto" : "movimientos puestos"} en «${nombre}». Sus partidas no cambian.`;
    const deshacer = () => {
      const s = leer();
      s.etiquetas = m.deshacerBloque(s.etiquetas, r.antes);
      if (creado) s.eventos = s.eventos.filter((e) => e.id !== creado.id);
      guardar(s);
      root.FinanceMedidor?.anotar?.("eventos-bloque", "deshecho");
      if (typeof render === "function") render();
    };
    if (typeof showUndoToast === "function") showUndoToast(texto, deshacer);
    else announceStatus(texto);
    bloque = null;
    if (typeof render === "function") render();
  }

  function alPulsarBloque(event) {
    const t = event.target;
    if (t.closest?.("[data-evento-bloque-cerrar]")) { qs("eventoBloqueDialogo")?.close(); bloque = null; return true; }
    if (t.closest?.("[data-evento-bloque-aplicar]")) { aplicarBloque(); return true; }
    return false;
  }

  function alCambiarBloque(event) {
    if (!bloque) return false;
    const t = event.target;
    if (t.id === "eventoBloqueEvento") { cambiarEventoBloque(t.value); return true; }
    if (t.id === "eventoBloqueDesde" || t.id === "eventoBloqueHasta") { pintarBloque(); return true; }
    const fila = t.dataset?.eventoBloqueFila;
    if (fila !== undefined) {
      const f = bloque.plan[Number(fila)];
      if (f) { if (t.checked) bloque.marcadas.add(f.clave); else bloque.marcadas.delete(f.clave); pintarResumenBloque(); }
      return true;
    }
    return false;
  }

  if (typeof document !== "undefined") {
    document.addEventListener("change", (event) => { if (!alCambiarBloque(event)) alCambiar(event); });
    document.addEventListener("click", (event) => { if (!alPulsarBloque(event)) alPulsar(event); });
  }

  root.eventosHoyHtml = hoyHtml;
  root.eventosEnCurso = enCurso;
  root.eventoFichaHtml = fichaHtml;
  root.eventosAbrirBloque = abrirBloque;
  root.FinanceEventosUi = { leer, poner, enCurso, hoyHtml, fichaHtml, abrirBloque, sugerenciaNavidad };
})(typeof globalThis !== "undefined" ? globalThis : this);
