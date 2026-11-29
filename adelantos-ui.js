// N8 (29/11/2026, D-N62; D-N64: «también en reales y Cierre») · «Lo que os deben». En la ficha de un gasto, «¿Os lo devuelven?»: cuánto
// (todo o una parte), quién y cuándo. Esa parte sale del gasto real de su partida (bankActualTotals en app.js le pregunta a
// `adelantosParaReales`); en la bandeja de Movimientos se propone emparejar la devolución cuando llega (como los traspasos, DAT-05) y,
// emparejada, no es ingreso ni pide partida (`adelantoEsCobro`, que consulta movementIsInternalTransfer). «Ya no lo esperamos» la
// devuelve al gasto. En Hoy › Mes, «Os deben X € (n)» con lo que pasa de 30 días. D-N65: la previsión cuenta los pendientes con fecha
// (canonicalEngineInput en app.js le pregunta a `adelantosEnPrevision`), y Plan › Previsión dice qué cuenta y qué no. Los meses firmados no se tocan (sus reales están
// congelados): marcar un gasto de un mes firmado se rechaza y se dice. Se guarda en «adelantos-hogar» (copia y sincronización).
//
// Script de pantalla: se carga antes de app.js y comparte su ámbito global (qs, escapeHtml, money, storageGet/Set/Key,
// transactionIdentity, isSignedClosedMonthKey, applyMovementMappingsToActuals…), que solo se usan al pintar o al pulsar.
(function attachAdelantosUi(root) {
  "use strict";

  const ADELANTOS_CLAVE = "adelantos-hogar";
  let motorRecibido = null;
  let filaPintada = null;
  let cache = { raw: null, store: null };
  const motor = () => motorRecibido || root.FinanceCanonicalAdelantos || null;
  const esc = (v) => escapeHtml(String(v ?? ""));
  const euros = (v) => money(Number(v) || 0, true);
  const hoyIso = () => isoLocalDate(new Date());

  function leer() {
    const m = motor();
    if (!m) return { adelantos: {} };
    let raw = "";
    try { raw = storageGet(storageKey(ADELANTOS_CLAVE), "") || ""; } catch { raw = ""; }
    if (cache.raw === raw && cache.store) return cache.store;
    let parsed = null;
    try { parsed = raw ? JSON.parse(raw) : null; } catch { parsed = null; }
    cache = { raw, store: m.normalizar(parsed) };
    return cache.store;
  }

  function guardar(store) {
    try { storageSet(storageKey(ADELANTOS_CLAVE), JSON.stringify(store)); } catch { /* sin almacén: dura lo que la pestaña */ }
    cache = { raw: null, store: null };
  }

  /**
   * Para bankActualTotals (app.js): una sola lectura por pasada. `esDevolucion`: la devolución emparejada no es ingreso. `partes`: lo
   * adelantado sale del gasto real; dividido en partidas (DAT-07), cada una baja en proporción. Sin adelantos, null (no cambia nada).
   */
  function paraReales() {
    const m = motor();
    if (!m) return null;
    const store = leer();
    if (!Object.keys(store.adelantos).length) return null;
    const r2 = (v) => Math.round(v * 100) / 100;
    return {
      esDevolucion: (row, mapping) => mapping?.kind === "income" && m.esCobro(store, transactionIdentity(row)),
      partes: (row, mapping, parts) => {
        const menos = mapping?.kind === "expense" ? m.descuento(store, transactionIdentity(row)) : 0;
        if (!(menos > 0)) return parts;
        const total = parts.reduce((sum, part) => sum + part.amount, 0);
        const factor = total > 0 ? Math.max(0, total - menos) / total : 1;
        return parts.map((part) => ({ row: part.row, amount: r2(part.amount * factor) }));
      },
    };
  }

  function esCobro(row) {
    const m = motor();
    if (!m || !row || !(Number(row.amount) > 0)) return false;
    const store = leer();
    return Object.keys(store.adelantos).length ? m.esCobro(store, transactionIdentity(row)) : false;
  }

  // Tras cualquier cambio: los reales se recalculan como al clasificar (la misma secuencia que Cierre y Movimientos).
  function recalcular() {
    if (typeof applyMovementMappingsToActuals === "function") applyMovementMappingsToActuals();
    if (typeof saveIncomeActuals === "function") saveIncomeActuals();
    if (typeof saveExpenseActuals === "function") saveExpenseActuals();
    if (typeof refreshAllSectionsAfterDataChange === "function") refreshAllSectionsAfterDataChange();
  }

  function cambiar(fn, texto, deshacer) {
    const antes = JSON.stringify(leer());
    const store = JSON.parse(antes);
    fn(store);
    guardar(store);
    recalcular();
    const volver = () => { guardar(JSON.parse(antes)); recalcular(); if (deshacer) deshacer(); };
    if (typeof showUndoToast === "function") showUndoToast(texto, volver);
    else announceStatus(texto);
  }

  // ---------- La ficha ----------

  function fichaHtml(row) {
    if (!row || !motor() || !(Number(row.amount) < 0)) return "";
    filaPintada = row;
    const id = transactionIdentity(row);
    const a = leer().adelantos[id];
    const firmado = typeof isSignedClosedMonthKey === "function" && isSignedClosedMonthKey(String(row.month || row.date || "").slice(0, 7));
    const gasto = Math.abs(Number(row.amount));
    let cuerpo;
    if (a) {
      const estado = a.estado === "cobrado" ? "Ya os lo han devuelto." : a.estado === "perdido" ? "Dado por perdido: vuelve a contar como gasto." : `Pendiente${a.fecha ? ` para el ${formatIsoDate(a.fecha)}` : ""}.`;
      cuerpo = `<p class="ficha-mov-ahora" data-adelanto-estado="${esc(a.estado)}">${esc(euros(a.importe))} de ${esc(euros(gasto))}${a.quien ? `, os lo devuelve ${esc(a.quien)}` : ""}. ${esc(estado)}</p>
        <div class="ficha-mov-pareja">
          ${a.estado === "pendiente" ? `<button type="button" class="e19-btn e19-btn-secondary" data-adelanto="perdido">Ya no lo esperamos</button>` : ""}
          ${a.estado === "perdido" ? `<button type="button" class="e19-btn e19-btn-secondary" data-adelanto="reabrir">Volver a esperarlo</button>` : ""}
          <button type="button" class="link-button" data-adelanto="quitar">No era un adelanto</button>
        </div>`;
    } else if (firmado) {
      cuerpo = `<p class="e19-kpi-note">Este mes está firmado: sus reales no cambian. Si os lo devuelven, la devolución se puede emparejar igual cuando llegue.</p>`;
    } else {
      cuerpo = `<div class="ficha-mov-pareja">
          <label class="ficha-mov-campo"><span>Cuánto os devuelven (€)</span><input type="text" inputmode="decimal" id="fichaMovAdelantoImporte" placeholder="${esc(String(gasto).replace(".", ","))}" /></label>
          <label class="ficha-mov-campo"><span>¿Cuándo, más o menos?</span><input type="date" id="fichaMovAdelantoFecha" /></label>
        </div>
        <label class="ficha-mov-campo"><span>Quién (opcional)</span><input type="text" id="fichaMovAdelantoQuien" maxlength="60" placeholder="El seguro, la empresa, Marta…" /></label>
        <p class="ficha-mov-error" id="fichaMovAdelantoError" role="alert" hidden></p>
        <button type="button" class="e19-btn e19-btn-secondary" data-adelanto="marcar">Nos lo devuelven</button>`;
    }
    return `<section class="ficha-mov-bloque" aria-labelledby="fichaMovAdelantoTitulo" data-ficha-adelanto>
      <h4 id="fichaMovAdelantoTitulo">¿Os lo devuelven? <span class="ficha-mov-opcional">opcional</span></h4>
      <p class="e19-kpi-note">Si lo adelantasteis (el seguro, la empresa, la parte de otro en una cena), esa parte sale del gasto real de su partida y, cuando llegue, la devolución no cuenta como ingreso.</p>
      ${cuerpo}
    </section>`;
  }

  function filaActual() {
    return (typeof movementDetailTransaction !== "undefined" && movementDetailTransaction) || filaPintada;
  }

  function repintarFicha() {
    if (typeof renderMovementDetailDialog === "function" && qs("movementDetailDialog")?.open) renderMovementDetailDialog();
  }

  function accionFicha(accion) {
    const row = filaActual();
    const m = motor();
    if (!row || !m) return;
    const id = transactionIdentity(row);
    if (accion === "marcar") {
      const importeTxt = qs("fichaMovAdelantoImporte")?.value || "";
      const importe = importeTxt === "" ? "" : typeof parseAmountField === "function" ? parseAmountField(importeTxt) : Number(importeTxt.replace(",", "."));
      const res = m.marcar({ importe: importe === null ? NaN : importe, quien: qs("fichaMovAdelantoQuien")?.value, fecha: qs("fichaMovAdelantoFecha")?.value, gasto: row.amount, dia: String(row.date || "").slice(0, 10) });
      const err = qs("fichaMovAdelantoError");
      if (!res.ok) { if (err) { err.hidden = false; err.textContent = res.error; } return; }
      cambiar((s) => { s.adelantos[id] = res.adelanto; }, `${euros(res.adelanto.importe)} pasan a «Os deben»: ya no cuentan como gasto de su partida.`, repintarFicha);
    } else if (accion === "perdido") {
      cambiar((s) => { if (s.adelantos[id]) s.adelantos[id].estado = "perdido"; }, "Dado por perdido: vuelve a contar como gasto.", repintarFicha);
    } else if (accion === "reabrir") {
      cambiar((s) => { if (s.adelantos[id]) { s.adelantos[id].estado = "pendiente"; s.adelantos[id].cobroId = ""; } }, "Vuelve a «Os deben».", repintarFicha);
    } else if (accion === "quitar") {
      cambiar((s) => { delete s.adelantos[id]; }, "Ya no es un adelanto: cuenta entero como gasto.", repintarFicha);
    }
    repintarFicha();
  }

  // ---------- La bandeja de Movimientos ----------

  function bandejaHtml() {
    const m = motor();
    if (!m) return "";
    const store = leer();
    if (!Object.keys(store.adelantos).length) return "";
    const ingresos = (baseData?.transactions || []).filter((r) => Number(r.amount) > 0).map((r) => ({ id: transactionIdentity(r), fecha: String(r.date || "").slice(0, 10), importe: Number(r.amount), concepto: typeof movementDisplayName === "function" ? movementDisplayName(r) : r.movement }));
    const pares = m.candidatos(store, ingresos);
    if (!pares.length) return "";
    const fila = (p) => `<li class="mov-v2-card mov-v2-esperado" data-adelanto-par="${esc(p.adelantoId)}">
      <div class="mov-v2-main"><strong>${esc(euros(p.cobro.importe))} de «${esc(p.cobro.concepto)}»</strong>
        <span class="mov-v2-meta">¿Es la devolución de los ${esc(euros(p.adelanto.importe))} que adelantasteis${p.adelanto.quien ? ` (${esc(p.adelanto.quien)})` : ""} el ${esc(formatIsoDate(p.adelanto.dia))}?</span>
        <div class="mov-v2-esperado-acciones">
          <button type="button" class="e19-btn e19-btn-primary" data-adelanto-si="${esc(p.adelantoId)}" data-adelanto-cobro="${esc(p.cobro.id)}">Es la devolución</button>
        </div></div>
    </li>`;
    return `<div class="mov-v2-traspasos" data-adelantos-bandeja>
      <p class="mov-v2-meta"><strong>${pares.length === 1 ? "Una posible devolución" : `${pares.length} posibles devoluciones`} de lo que adelantasteis.</strong> Emparejada, no cuenta como ingreso ni pide partida.</p>
      <ul class="mov-v2-esperados" aria-label="Posibles devoluciones">${pares.slice(0, 3).map(fila).join("")}</ul>
    </div>`;
  }

  function emparejar(adelantoId, cobroId) {
    cambiar((s) => { if (s.adelantos[adelantoId]) { s.adelantos[adelantoId].estado = "cobrado"; s.adelantos[adelantoId].cobroId = cobroId; } }, "Emparejado: la devolución no cuenta como ingreso.");
    if (typeof movimientosV2Render === "function") movimientosV2Render();
  }

  // ---------- Hoy › Mes ----------

  function hoyResumen(hoy = hoyIso(), engine = null) {
    if (engine) motorRecibido = engine;
    const m = motor();
    return m ? m.resumen(leer(), hoy) : { total: 0, n: 0, vencidos: 0, pendientes: [] };
  }

  function hoyTexto(r) {
    if (!r.n) return "";
    return `Os deben ${money(r.total)} (${r.n})${r.vencidos ? `; ${r.vencidos === 1 ? "uno pasa" : `${r.vencidos} pasan`} de 30 días de su fecha` : ""}.`;
  }

  function hoyHtml(hoy, engine) {
    const r = hoyResumen(hoy, engine);
    if (!r.n) return "";
    return `<p class="hoy-v2-month-real${r.vencidos ? " is-over" : ""}" data-adelantos-hoy>${esc(hoyTexto(r))}</p>`;
  }

  // ---------- La previsión (D-N65) ----------

  function ingresosDelBanco() {
    return (baseData?.transactions || []).filter((r) => Number(r.amount) > 0).map((r) => ({ id: transactionIdentity(r), fecha: String(r.date || "").slice(0, 10), importe: Number(r.amount) }));
  }

  /** Qué cuenta la previsión de lo que os deben y qué no, desde el día de los saldos. Sin adelantos pendientes, null. */
  function prevision() {
    const m = motor();
    if (!m?.paraPrevision) return null;
    const store = leer();
    if (!Object.values(store.adelantos).some((a) => a.estado === "pendiente")) return null;
    const desde = String((typeof state !== "undefined" && state?.balanceDate) || "").slice(0, 10) || hoyIso();
    return { desde, ...m.paraPrevision(store, { desde, ingresos: ingresosDelBanco() }) };
  }

  /** Para canonicalEngineInput (app.js): los meses con los cobros contados; sin nada que contar, null (no cambia nada). */
  function enPrevision(months) {
    const m = motor();
    const r = prevision();
    if (!m?.enMeses || !r?.contados.length) return null;
    const politica = typeof state !== "undefined" && state ? state : {};
    const factor = (i) => (Number(politica.incomeFactor ?? 1) || 0) * Math.pow(1 + (Number(politica.annualIncomeGrowth) || 0) / 100, i / 12);
    return m.enMeses(months, r.contados, factor);
  }

  // ---------- Escuchas ----------

  function alPulsar(event) {
    const b = event.target.closest?.("[data-adelanto]");
    if (b) { accionFicha(b.dataset.adelanto); return; }
    const si = event.target.closest?.("[data-adelanto-si]");
    if (si) emparejar(si.dataset.adelantoSi, si.dataset.adelantoCobro);
  }

  if (typeof document !== "undefined") document.addEventListener("click", alPulsar);

  root.adelantosParaReales = paraReales;
  root.adelantoEsCobro = esCobro;
  root.adelantoFichaHtml = fichaHtml;
  root.adelantosBandejaHtml = bandejaHtml;
  root.adelantosHoyHtml = hoyHtml;
  root.adelantosHoyResumen = hoyResumen;
  root.adelantosHoyTexto = hoyTexto;
  root.adelantosPrevision = prevision;
  root.adelantosEnPrevision = enPrevision;
  root.FinanceAdelantosUi = { leer, emparejar, accionFicha, bandejaHtml, hoyHtml, hoyResumen };
})(typeof globalThis !== "undefined" ? globalThis : this);
