// N13 (29/11/2026, D-N62) · Cierre › «2026 en una página». En diciembre y en enero, bajo la carta del mes, «Ver 2026 en una página»
// abre el año entero (canonical-anyo-resumen.js): lo que entró, lo que salió, lo que ahorrasteis y la deuda que quitasteis frente al plan,
// el ahorro de cada mes, las partidas que más pesaron, el acierto de la previsión y «Preparar el plan de 2027» (CAT-11). Dice desde
// cuándo las cifras son firmes. Con el año ya terminado, el resumen se guarda («anyo-resumen», en la copia). Se puede imprimir.
//
// Script de pantalla: se carga antes de app.js y comparte su ámbito global (qs, escapeHtml, money, cuadroMandosAllMonths, cartaMesItems,
// cartaMesPrevisionCaja, patrimonioLoad, isClosedMonthKey, storageGet/Set/Key…). views/cierre.js llama a `renderAnyoPaginaEntrada`.
// N12 (29/11/2026, D-N62) · «Vuestra inflación» (lo pinta views/analisis.js y lo resume «2026 en una página»). Por partida de gasto: el real de cada mes y cuántos cargos tuvo (los movimientos con
// esa partida), para que canonical-inflacion-hogar.js empareje cada mes con el del año anterior y separe frecuencia de importe medio.
// El IPC es el último que el hogar apuntó en Índices de referencia. El mes en curso no entra (está a medias).
function inflacionHogarDatos(engineArg, hoy = isoLocalDate(new Date())) {
  const engine = engineArg || globalThis.FinanceCanonicalInflacionHogar;
  if (!engine || typeof mappingForMovement !== "function") return null;
  const mesActual = String(hoy).slice(0, 7);
  // De los movimientos del banco (no del plan, que empieza más tarde): lo gastado con partida y cuántos cargos, mes a mes. Las
  // cuotas de deuda (Financiaciones) no son «la vida»; los traspasos y devoluciones no tienen partida de gasto.
  const partidas = new Map();
  let ultimo = "";
  (baseData?.transactions || []).forEach((row) => {
    if (!(Number(row.amount) < 0)) return;
    const mes = String(row.month || row.date || "").slice(0, 7);
    if (!mes || mes >= mesActual) return;
    const mapping = mappingForMovement(row);
    if (mapping?.kind !== "expense" || !mapping.row || mapping.row.sectionName === "Financiaciones") return;
    const key = seriesKeyForRow(mapping.row);
    const p = partidas.get(key) || { id: key, label: typeof displayLabelForRow === "function" ? displayLabelForRow(mapping.row) : mapping.row.label, meses: {} };
    const m = p.meses[mes] || { real: 0, cargos: 0 };
    m.real = Math.round((m.real + Math.abs(Number(row.amount))) * 100) / 100;
    m.cargos += 1;
    p.meses[mes] = m;
    partidas.set(key, p);
    if (mes > ultimo) ultimo = mes;
  });
  let ipc = null;
  try {
    const motorIndices = globalThis.FinanceCanonicalRateIndices;
    const store = motorIndices ? motorIndices.normalizeStore(JSON.parse(storageGet(storageKey("rate-indices"), "{}")) || {}) : null;
    const dato = store ? motorIndices.latest(store, "ipc") : null;
    if (dato && Number.isFinite(Number(dato.value))) ipc = { value: Number(dato.value), date: dato.date };
  } catch { ipc = null; }
  return engine.calcular({ partidas: [...partidas.values()], ipc, hasta: ultimo || undefined });
}
globalThis.inflacionHogarDatos = inflacionHogarDatos;

(function attachAnyoPaginaUi(root) {
  "use strict";

  const ANYO_RESUMEN_CLAVE = "anyo-resumen";
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const CORTOS = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  let motorRecibido = null;
  let ultimo = null;
  const motor = () => motorRecibido || root.FinanceCanonicalAnyoResumen || null;
  const dialogo = () => (typeof qs === "function" ? qs("anyoPaginaDialogo") : null);
  const esc = (v) => escapeHtml(String(v ?? ""));
  const euros = (v) => money(Math.round(Number(v) || 0));
  const mesLargo = (k) => `${MESES[Number(k.slice(5, 7)) - 1]} de ${k.slice(0, 4)}`;

  /** El año que se enseña: en diciembre, el que acaba; en enero, el que acaba de terminar. Fuera de esos meses, ninguno. */
  function anyoDe(hoy) {
    const m = Number(String(hoy).slice(5, 7));
    const y = Number(String(hoy).slice(0, 4));
    if (m === 12) return y;
    if (m === 1) return y - 1;
    return null;
  }

  function datos(anyo) {
    const meses = (typeof cuadroMandosAllMonths === "function" ? cuadroMandosAllMonths() : [])
      .filter((m) => m.key.startsWith(`${anyo}-`))
      .map((m) => ({ monthKey: m.key, items: typeof cartaMesItems === "function" ? cartaMesItems(m) : [], firmado: typeof isClosedMonthKey === "function" && isClosedMonthKey(m.key) }));
    let deuda = null;
    try {
      const fotos = (typeof patrimonioLoad === "function" ? patrimonioLoad().snapshots : []).filter((s) => s.monthKey.startsWith(`${anyo}-`) && Number.isFinite(s.debt)).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
      if (fotos.length >= 2) deuda = { inicio: fotos[0].debt, fin: fotos.at(-1).debt, desde: fotos[0].monthKey, hasta: fotos.at(-1).monthKey };
    } catch { deuda = null; }
    const prevision = meses.map((m) => {
      try {
        const p = typeof cartaMesPrevisionCaja === "function" ? cartaMesPrevisionCaja(m.monthKey) : null;
        return p && p.slots?.length ? { monthKey: m.monthKey, actual: p.actual, predicted: p.slots[0].predicted } : null;
      } catch { return null; }
    }).filter(Boolean);
    return motor().resumen({ anyo, meses, deuda, prevision });
  }

  function guardar(r, hoy) {
    if (!r?.ok || r.sinDatos || hoy < `${r.anyo + 1}-01-01`) return;
    try {
      const lista = JSON.parse(storageGet(storageKey(ANYO_RESUMEN_CLAVE), "[]"));
      const otros = (Array.isArray(lista) ? lista : []).filter((x) => x && x.anyo !== r.anyo);
      storageSet(storageKey(ANYO_RESUMEN_CLAVE), JSON.stringify([{ anyo: r.anyo, guardado: hoy, resumen: r }, ...otros].slice(0, 20)));
    } catch { /* sin almacén: se puede volver a abrir */ }
  }

  // ---------- La entrada, bajo la carta del mes ----------

  function renderEntrada(engine, monthKey) {
    if (engine) motorRecibido = engine;
    const caja = qs("anyoPaginaEntrada");
    if (!caja) return;
    const anyo = motor() ? anyoDe(isoLocalDate(new Date())) : null;
    caja.hidden = !anyo;
    if (!anyo) { caja.innerHTML = ""; return; }
    caja.innerHTML = `<span>${anyo} se acaba: ¿cómo ha ido el año?</span> <button type="button" class="e19-btn e19-btn-secondary" data-anyo-pagina="abrir" data-anyo="${anyo}">Ver ${anyo} en una página</button>`;
    void monthKey;
    renderRitual();
  }

  // ---------- N21 · El ritual de enero (del 20/12 al 14/1) ----------

  function ritualDatos(anyo, hoy) {
    let ipcAlDia = false;
    try {
      const ri = root.FinanceCanonicalRateIndices;
      ipcAlDia = Boolean(ri && typeof indicesLoad === "function" && ri.status(indicesLoad(), "ipc", hoy).state === "fresh");
    } catch { ipcAlDia = false; }
    let planPreparado = false;
    try { planPreparado = root.FinancePlan2027Ui?.aplicado?.()?.año === anyo + 1; } catch { planPreparado = false; }
    const firmado = typeof isClosedMonthKey === "function" && isClosedMonthKey(`${anyo}-12`);
    return { hoy, anyo, firmado, ipcAlDia, planPreparado };
  }

  function renderRitual() {
    const caja = qs("ritualEneroCaja");
    if (!caja) return;
    const hoy = isoLocalDate(new Date());
    const anyo = anyoDe(hoy);
    const r = motor() && anyo ? motor().ritualEnero(ritualDatos(anyo, hoy)) : null;
    caja.hidden = !r?.visible;
    if (!r?.visible) { caja.innerHTML = ""; return; }
    const filas = r.pasos.map((p) => `<li class="${p.hecho ? "ritual-hecho" : ""}"><strong>${p.hecho ? "Hecho" : "Falta"}:</strong> ${esc(p.texto)}.${p.hecho ? "" : ` <small>${esc(p.ayuda)}</small>`}${p.id === "plan" && !p.hecho ? ` <button type="button" class="e19-btn e19-btn-secondary" data-anyo-pagina="plan">Preparar el plan de ${anyo + 1}</button>` : ""}</li>`).join("");
    caja.innerHTML = `<p><strong>El ritual de enero</strong> · ${r.completo ? `el año ${anyo} está al día` : `${r.hechos} de ${r.total}, hasta el 14 de enero`}</p><ul>${filas}</ul>`;
  }

  // ---------- La página ----------

  function barrasHtml(r) {
    const porMes = Array.from({ length: 12 }, (_, i) => r.meses.find((m) => Number(m.monthKey.slice(5, 7)) === i + 1) || null);
    const max = Math.max(1, ...porMes.filter(Boolean).map((m) => Math.abs(m.ahorro)));
    const barras = porMes.map((m, i) => {
      if (!m) return `<text x="${i * 20 + 8}" y="78" font-size="9" text-anchor="middle" fill="currentColor">${CORTOS[i]}</text>`;
      const h = Math.round((Math.abs(m.ahorro) / max) * 30);
      const y = m.ahorro >= 0 ? 35 - h : 35;
      return `<rect x="${i * 20 + 2}" y="${y}" width="12" height="${Math.max(h, 1)}" rx="2" fill="currentColor"${m.ahorro < 0 ? ' opacity="0.45"' : ""}></rect><text x="${i * 20 + 8}" y="78" font-size="9" text-anchor="middle" fill="currentColor">${CORTOS[i]}</text>`;
    }).join("");
    const lectura = r.meses.map((m) => `${MESES[Number(m.monthKey.slice(5, 7)) - 1]} ${money(m.ahorro, true)}`).join(", ");
    return `<svg viewBox="0 0 240 82" width="240" height="82" style="width:240px;height:82px;min-height:0;display:block" role="img" aria-label="Ahorro (o déficit) de cada mes: ${esc(lectura)}."><line x1="0" y1="35" x2="240" y2="35" stroke="currentColor" stroke-opacity="0.3"></line>${barras}</svg>`;
  }

  function cifra(titulo, real, previsto, mejorSiMenos = false) {
    const diff = Math.round(real - previsto);
    const bien = mejorSiMenos ? diff <= 0 : diff >= 0;
    const frente = Math.abs(diff) < 1 ? "como estaba previsto" : `${euros(Math.abs(diff))} ${diff > 0 ? "más" : "menos"} de lo previsto`;
    return `<li class="p27-fila"><p class="p27-fila-titulo"><strong>${esc(titulo)}: ${esc(euros(real))}</strong></p><p class="p27-fila-nota">${esc(frente)}${Math.abs(diff) < 1 ? "" : bien ? " (a favor)" : " (en contra)"}.</p></li>`;
  }

  function html(r) {
    if (!r?.ok) return `<div class="p27-in"><div class="p27-cabeza"><h2 id="anyoTitulo">El año en una página</h2><button type="button" class="e19-btn e19-btn-secondary p27-cerrar" data-anyo-pagina="cerrar" aria-label="Cerrar">×</button></div><p>No se puede preparar ahora.</p></div>`;
    const cabeza = `<div class="p27-cabeza"><div><p class="p27-kicker">Cierre</p><h2 id="anyoTitulo">${r.anyo} en una página</h2></div><button type="button" class="e19-btn e19-btn-secondary p27-cerrar" data-anyo-pagina="cerrar" aria-label="Cerrar «${r.anyo} en una página»">×</button></div>`;
    if (r.sinDatos) return `<div class="p27-in">${cabeza}<p class="p27-historia">Todavía no hay meses de ${r.anyo} con gasto real: sale al importar extractos y clasificar.</p></div>`;
    const firmes = r.mesesFirmados
      ? `Las cifras son de ${r.mesesConDatos} ${r.mesesConDatos === 1 ? "mes" : "meses"} con datos (${mesLargo(r.desde)} a ${mesLargo(r.hasta)}); ${r.mesesFirmados} ${r.mesesFirmados === 1 ? "firmado" : "firmados"}, desde ${mesLargo(r.primerFirmado)}. Lo de antes es menos firme.`
      : `Las cifras son de ${r.mesesConDatos} ${r.mesesConDatos === 1 ? "mes" : "meses"} con datos (${mesLargo(r.desde)} a ${mesLargo(r.hasta)}), ninguno firmado todavía: pueden cambiar.`;
    const deuda = r.deuda
      ? `<li class="p27-fila"><p class="p27-fila-titulo"><strong>Deuda quitada: ${esc(euros(r.deuda.quitada))}</strong></p><p class="p27-fila-nota">De ${esc(euros(r.deuda.inicio))} en ${esc(mesLargo(r.deuda.desde))} a ${esc(euros(r.deuda.fin))} en ${esc(mesLargo(r.deuda.hasta))}, según las fotos del patrimonio.</p></li>`
      : `<li class="p27-fila"><p class="p27-fila-titulo"><strong>Deuda quitada</strong></p><p class="p27-fila-nota">Sin dos fotos del patrimonio en el año no se puede decir.</p></li>`;
    const pesaron = r.pesaron.length
      ? `<ul class="p27-lista">${r.pesaron.map((p) => `<li class="p27-fila"><p class="p27-fila-titulo"><strong>${esc(p.label)}</strong></p><p class="p27-fila-nota">${esc(euros(Math.abs(p.desvio)))} ${p.desvio > 0 ? "por encima" : "por debajo"} de lo previsto en ${p.meses} ${p.meses === 1 ? "mes" : "meses"}.</p></li>`).join("")}</ul>`
      : `<p class="p27-fila-nota">Ninguna partida se apartó de lo previsto.</p>`;
    const prevision = r.prevision
      ? `La previsión del día 1 falló de media ${euros(r.prevision.errorMedio)} frente a la caja real del cierre, en ${r.prevision.meses} ${r.prevision.meses === 1 ? "mes" : "meses"} que se pueden comparar.`
      : "Todavía no hay meses en que comparar la previsión con la caja real del cierre.";
    return `<div class="p27-in">${cabeza}
      <p class="p27-historia" data-anyo-firmes>${esc(firmes)}</p>
      <section class="p27-grupo" aria-labelledby="anyoCifras"><h3 id="anyoCifras">Las cuatro cifras del año</h3>
        <ul class="p27-lista" data-anyo-cifras>${cifra("Entró", r.entro, r.entroPrevisto)}${cifra("Salió", r.salio, r.salioPrevisto, true)}${cifra("Ahorrasteis", r.ahorro, r.ahorroPrevisto)}${deuda}</ul>
      </section>
      <section class="p27-grupo" aria-labelledby="anyoMeses"><h3 id="anyoMeses">Mes a mes</h3>${barrasHtml(r)}</section>
      <section class="p27-grupo" aria-labelledby="anyoPesaron"><h3 id="anyoPesaron">Lo que más pesó</h3>${pesaron}${inflacionLinea()}</section>
      <section class="p27-grupo" aria-labelledby="anyoPrevision"><h3 id="anyoPrevision">Cómo de buena fue la previsión</h3><p class="p27-fila-nota">${esc(prevision)}</p></section>
      <div class="p27-pie">
        <p class="p27-kicker">Lo que viene</p>
        <div class="p27-acciones">
          <button type="button" class="e19-btn e19-btn-primary" data-anyo-pagina="plan">Preparar el plan de ${r.anyo + 1}</button>
          <button type="button" class="e19-btn e19-btn-secondary" data-anyo-pagina="imprimir">Imprimir</button>
        </div>
      </div>
    </div>`;
  }

  // N12: vuestra inflación en una línea, si ya hay meses que comparar con el año anterior.
  function inflacionLinea() {
    let r = null;
    try { r = typeof inflacionHogarDatos === "function" ? inflacionHogarDatos() : null; } catch { r = null; }
    if (!r?.comparables || r.hogar === null) return "";
    const p = (v) => `${v > 0 ? "+" : ""}${String(v).replace(".", ",")} %`;
    return `<p class="p27-fila-nota" data-anyo-inflacion>Vuestra inflación: ${esc(p(r.hogar))} frente al año anterior en ${r.comparables} ${r.comparables === 1 ? "partida" : "partidas"}${r.ipc ? ` (IPC ${esc(p(r.ipc.value))})` : ""}.</p>`;
  }

  function abrir(anyo) {
    const dlg = dialogo();
    if (!dlg || !motor() || typeof dlg.showModal !== "function") return;
    const hoy = isoLocalDate(new Date());
    ultimo = datos(Number(anyo));
    guardar(ultimo, hoy);
    dlg.innerHTML = html(ultimo);
    if (!dlg.open) dlg.showModal();
    dlg.querySelector('[data-anyo-pagina="cerrar"]')?.focus?.();
    root.FinanceMedidor?.anotar?.("anyo-pagina", "vista");
  }

  function imprimir() {
    if (!ultimo?.ok || ultimo.sinDatos) return;
    const w = root.open ? root.open("", "_blank") : null;
    if (!w) { announceStatus("El navegador no ha dejado abrir la página para imprimir: permitid las ventanas de esta app y probad otra vez."); return; }
    const cuerpo = dialogo()?.querySelector(".p27-in")?.cloneNode(true);
    cuerpo?.querySelectorAll("button").forEach((b) => b.remove());
    w.document.open();
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${ultimo.anyo} en una página</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#111;background:#fff;margin:32px;max-width:680px}h2{font-size:22px}h3{font-size:16px;margin-top:20px}ul{padding-left:18px}svg{color:#1f4d3a}</style></head><body>${cuerpo ? cuerpo.innerHTML : ""}</body></html>`);
    w.document.close();
    w.focus();
    w.print?.();
  }

  function alPlan() {
    dialogo()?.close();
    root.FinanceMedidor?.anotar?.("anyo-pagina", "accion");
    if (typeof setActiveView === "function") { history.pushState(null, "", "#plan"); setActiveView("plan"); }
    setTimeout(() => root.FinancePlan2027Ui?.abrir?.(), 50);
  }

  function alPulsar(event) {
    const b = event.target.closest?.("[data-anyo-pagina]");
    if (!b) return;
    const a = b.dataset.anyoPagina;
    if (a === "abrir") abrir(b.dataset.anyo);
    else if (a === "cerrar") dialogo()?.close();
    else if (a === "imprimir") imprimir();
    else if (a === "plan") alPlan();
  }

  if (typeof document !== "undefined") document.addEventListener("click", alPulsar);

  root.renderAnyoPaginaEntrada = renderEntrada;
  root.FinanceAnyoPaginaUi = { abrir, anyoDe, datos, html, renderRitual };
})(typeof globalThis !== "undefined" ? globalThis : this);
