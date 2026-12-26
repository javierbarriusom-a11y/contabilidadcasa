/**
 * views/cola-fechas.js · PV-6 «Cola de fechas por confirmar» (20/12/2026; docs/PROPUESTA_REFACTOR_PREVISIONES_2026-12-18.md §5 y §7, fila 6;
 * docs/PV6_COLA_FECHAS.md). En Plan › Previsión, bajo el gráfico. Desde el 25/12/2026 sin dirección especial y PLEGADA: se abre tocándola o desde el
 * enlace «confirmar el día de los pagos grandes» de la nota del gráfico.
 *
 * Problema: muchos pagos siguen «el 8» (estimación alisada de canonical-timing.js) y hoy solo se arreglan desde cinco enlaces a Plan › Partidas
 * (N164) o desde la línea de la Agenda (N170), sin saber cuál pesa más. Aquí se ponen en cola, DE UNA EN UNA, ordenadas por lo que la fecha
 * puede mover el punto más bajo de los próximos 12 meses, con el día que proponen los extractos y la simulación ANTES de escribir nada.
 *
 * No inventa motores ni almacenes:
 *   · las ocurrencias son las de la Agenda (FinanceCanonicalOcurrencias.build, 365 días) con `certeza: "probable"` y su clave de partida (PV-2);
 *   · el historial es el de la Agenda (previsionV2AgendaRealesMapa: los movimientos clasificados en esa partida);
 *   · el efecto exacto es la vista previa de N75 (previsionV2VistaPrevia con `dias`, el mismo motor de la previsión, en seco), con el freno en rojo de N135;
 *   · confirmar escribe el día de cargo de siempre (saveChargeDays, WP-08: el de Plan › Partidas, N128 y N170): «sugerido» si es el día propuesto,
 *     «declarado» si lo escribe el hogar. Solo cambia el DÍA: ningún importe. «Deshacer» deja el día como estaba
 *     SOLO si nadie lo ha vuelto a cambiar (si no, conserva el cambio posterior y lo dice); nunca toca otras series.
 *
 * El orden (la métrica, explicada en docs/PV6_COLA_FECHAS.md §4): para cada partida, cuánto bajaría el punto más bajo de los próximos 12 meses si el
 * cargo llegara el día más temprano plausible (el más temprano visto en los extractos; sin historial, el día 1), todos los meses de la ventana y
 * nunca antes de hoy. Se calcula desplazando el importe sobre los saldos diarios que ya tiene la previsión (sin volver a correr el motor), así que es
 * barato para ordenar decenas de partidas; la cifra que se enseña antes de confirmar es la del motor de verdad (N75).
 *
 * La parte pura (`proponerDia`, `efectoEnMinimo`, `construir`) se prueba en Node; el pintado solo corre en el navegador.
 */
(function attachColaFechas(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceColaFechas = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createColaFechas(root) {
  "use strict";

  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const VENTANA_DIAS = 365;
  const MESES_HISTORIAL = 6;
  const DISPERSO_DIAS = 3; // más de 3 días entre el cargo más temprano y el más tardío: «disperso»
  const FIN_DE_MES = "eom"; // el mismo valor que FinanceCanonicalChargeDays.END_OF_MONTH

  const text = (value) => String(value ?? "").trim();
  const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

  function addDays(iso, days) {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  /** Último día del mes «AAAA-MM». */
  function ultimoDia(mes) {
    return new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0)).getUTCDate();
  }

  /** El día real de un mes para 1..31 o «fin de mes» (un 31 en un mes corto es su último día), como canonical-charge-days.js · resolveDay. */
  function fechaDelMes(mes, dia) {
    const ultimo = ultimoDia(mes);
    const d = dia === FIN_DE_MES ? ultimo : Math.min(Math.max(1, Number(dia) || 1), ultimo);
    return `${mes}-${String(d).padStart(2, "0")}`;
  }

  /**
   * El día que proponen los extractos. `movs`: los movimientos reales de la partida ({ date, amount }, cualquier signo). Un movimiento por mes (el
   * de más importe: el recibo, no un cargo suelto), los últimos `meses` meses antes de hoy. Con menos de dos meses no se propone nada.
   *   · todos el último día de su mes → «fin de mes»;
   *   · concentrados (como mucho 3 días entre el primero y el último) → el día habitual (la mediana, como N170);
   *   · dispersos → el más prudente: el más temprano para un pago, el más tardío para un cobro. Se dice que es disperso.
   * @param {Array<{date?: string, amount?: number}>} movs
   * @param {{ today?: string, kind?: "income"|"outflow", meses?: number }} [opciones]
   */
  function proponerDia(movs, { today = "", kind = "outflow", meses = MESES_HISTORIAL } = {}) {
    const porMes = new Map();
    (Array.isArray(movs) ? movs : []).forEach((m) => {
      const date = text(m?.date).slice(0, 10);
      const amount = Math.abs(Number(m?.amount) || 0);
      if (!ISO.test(date) || (today && date >= today) || !(amount >= 0.5)) return;
      const mes = date.slice(0, 7);
      const previo = porMes.get(mes);
      if (!previo || amount > previo.amount || (amount === previo.amount && date > previo.date)) porMes.set(mes, { date, amount });
    });
    const lista = [...porMes.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, Math.max(1, Number(meses) || MESES_HISTORIAL)).reverse();
    const dias = lista.map((r) => Number(r.date.slice(8, 10)));
    const fechas = lista.map((r) => r.date);
    if (lista.length < 2) return { propone: false, n: lista.length, dias, fechas, motivo: lista.length ? "un-solo-mes" : "sin-historial" };
    if (lista.every((r) => Number(r.date.slice(8, 10)) === ultimoDia(r.date.slice(0, 7)))) {
      return { propone: true, dia: FIN_DE_MES, n: lista.length, dias, fechas, disperso: false, criterio: "fin-de-mes", min: Math.min(...dias), max: Math.max(...dias) };
    }
    const min = Math.min(...dias);
    const max = Math.max(...dias);
    const disperso = max - min > DISPERSO_DIAS;
    const orden = dias.slice().sort((a, b) => a - b);
    const dia = !disperso ? orden[Math.floor(orden.length / 2)] : kind === "income" ? max : min;
    return { propone: true, dia, n: lista.length, dias, fechas, disperso, criterio: disperso ? "prudente" : "habitual", min, max };
  }

  const lista = (nums) => (nums.length > 1 ? `${nums.slice(0, -1).join(", ")} y ${nums.at(-1)}` : String(nums[0] ?? ""));
  const diaTexto = (dia) => (dia === FIN_DE_MES ? "fin de mes" : `el día ${dia}`);

  /** La propuesta en palabras, sin inventar: sin historial lo dice. */
  function propuestaTexto(p, kind = "outflow") {
    const verbo = kind === "income" ? "llegó" : "se cargó";
    if (!p || p.motivo === "sin-historial") return "Sin movimientos de esta partida en los extractos: no hay un día que proponer. Si lo sabéis, ponedlo con «Otra fecha».";
    if (p.motivo === "un-solo-mes") return `Solo hay un mes en los extractos (${verbo} el día ${p.dias[0]}): con uno no se propone nada. Si sabéis el día, ponedlo con «Otra fecha».`;
    const meses = `Los últimos ${p.n} meses ${verbo}`;
    if (p.criterio === "fin-de-mes") return `${meses} el último día del mes: se propone fin de mes.`;
    if (p.criterio === "habitual") return `${meses} los días ${lista(p.dias)}: se propone el día ${p.dia}.`;
    return `${meses} en días dispersos (${lista(p.dias)}): no hay un día fijo. Sugerencia prudente: el día ${p.dia}, el más ${kind === "income" ? "tardío" : "temprano"} visto. Si sabéis el día exacto, ponedlo con «Otra fecha».`;
  }

  /** El día más desfavorable que los extractos hacen plausible: pago, el más temprano visto (sin historial, el 1); cobro, el más tardío (sin historial, fin de mes). */
  function peorDia(propuesta, kind = "outflow") {
    const conHistorial = propuesta && propuesta.n >= 2;
    if (kind === "income") return conHistorial ? (propuesta.criterio === "fin-de-mes" ? FIN_DE_MES : propuesta.max) : FIN_DE_MES;
    return conHistorial ? propuesta.min : 1;
  }

  /**
   * El punto más bajo de [today, hasta] antes y después de llevar cada ocurrencia al `dia` de su mes (nunca antes de hoy). No corre el motor:
   * desplaza el importe sobre los saldos diarios que ya tiene la previsión (points[0] apertura del día, points[i + 1] tras events[i]). Un cargo que
   * se adelanta resta su importe en los días intermedios; uno que se atrasa lo suma. El cargo movido cuenta desde el principio de su nuevo día.
   * @param {any[]} rows filas del motor diario
   * @param {Array<{date: string, amount: number, kind?: string, serie?: string, label?: string}>} ocurrencias
   * @param {{ today: string, hasta?: string, dia: number|string }} opciones
   */
  function efectoEnMinimo(rows, ocurrencias, { today, hasta = "", dia } = /** @type {any} */ ({})) {
    const fin = hasta || addDays(text(today), VENTANA_DIAS);
    const filas = (Array.isArray(rows) ? rows : []).filter((row) => row && row.date >= today && row.date <= fin);
    const porFecha = new Map(filas.map((row) => [row.date, row]));
    const movidas = (Array.isArray(ocurrencias) ? ocurrencias : []).map((o) => {
      let to = fechaDelMes(o.date.slice(0, 7), dia);
      if (to < today) to = today;
      const eventos = Array.isArray(porFecha.get(o.date)?.events) ? porFecha.get(o.date).events : [];
      const idx = eventos.findIndex((e) => (o.serie ? text(e?.serie) === o.serie : text(e?.label) === text(o.label)) && Math.abs(Math.abs(Number(e?.amount) || 0) - o.amount) < 0.01);
      return { from: o.date, to, idx, cambio: (o.kind === "income" ? 1 : -1) * Math.abs(Number(o.amount) || 0) };
    }).filter((m) => m.to !== m.from);
    let antes = null;
    let despues = null;
    filas.forEach((row) => {
      const puntos = Array.isArray(row.points) && row.points.length ? row.points : [{ total: row.total }];
      puntos.forEach((punto, j) => {
        const total = Number(punto?.total);
        if (!Number.isFinite(total)) return;
        let delta = 0;
        movidas.forEach((m) => {
          const estaba = row.date > m.from || (row.date === m.from && (m.idx < 0 || j > m.idx));
          const estara = row.date >= m.to;
          delta += m.cambio * ((estara ? 1 : 0) - (estaba ? 1 : 0));
        });
        if (!antes || total < antes.low) antes = { low: round2(total), date: row.date };
        if (!despues || total + delta < despues.low) despues = { low: round2(total + delta), date: row.date };
      });
    });
    if (!antes) return null;
    return { antes, despues, diferencia: round2(despues.low - antes.low), movidas: movidas.length };
  }

  /**
   * La cola: una entrada por partida con día estimado (pagos con su clave de partida), ordenada por riesgo (lo que puede bajar el punto más bajo en
   * el peor día plausible), después por importe y por nombre. `historial(serie)` da sus movimientos reales; `repartidas` (Set) son partidas que se
   * gastan a lo largo del mes: no se les propone el día de un ticket suelto. `saltadas` (Set) no se escriben: solo salen de la cola en esta visita.
   * @param {{ rows?: any[], today: string, items?: any[], historial?: (serie: string) => any[], saltadas?: Set<string>, repartidas?: Set<string> }} entrada
   */
  function construir({ rows = [], today, items = [], historial = () => [], saltadas = new Set(), repartidas = new Set() }) {
    const hasta = addDays(today, VENTANA_DIAS);
    const grupos = new Map();
    (Array.isArray(items) ? items : []).forEach((item) => {
      if (item?.certeza !== "probable" || item.kind !== "outflow" || !text(item.serie) || !ISO.test(text(item.date)) || item.date < today || item.date > hasta) return;
      const g = grupos.get(item.serie) || { serie: item.serie, label: text(item.label) || "Sin nombre", kind: "outflow", porQue: text(item.porQue), ocurrencias: [] };
      g.ocurrencias.push({ date: item.date, amount: round2(item.amount), kind: "outflow", serie: item.serie, label: item.label });
      grupos.set(item.serie, g);
    });
    const todas = [...grupos.values()].map((g) => {
      g.ocurrencias.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      const repartida = repartidas.has(g.serie);
      const propuesta = repartida ? { propone: false, n: 0, dias: [], fechas: [], motivo: "repartida" } : proponerDia(historial(g.serie), { today, kind: g.kind });
      const peor = repartida ? 1 : peorDia(propuesta, g.kind);
      const efectoPeor = efectoEnMinimo(rows, g.ocurrencias, { today, hasta, dia: peor });
      const riesgo = efectoPeor ? Math.max(0, round2(-efectoPeor.diferencia)) : 0;
      const importe = g.ocurrencias[0].amount;
      return { ...g, repartida, propuesta, peor, riesgo, importe, veces: g.ocurrencias.length, proxima: g.ocurrencias[0].date };
    }).sort((a, b) => b.riesgo - a.riesgo || b.importe - a.importe || a.label.localeCompare(b.label, "es"));
    const cola = todas.filter((c) => !saltadas.has(c.serie));
    return { total: todas.length, cola, saltadas: todas.length - cola.length };
  }

  /** Una entrada del almacén de días de cargo ({ day, source, updatedAt }) igual a otra; `null` solo es igual a `null`. */
  function mismaEntrada(a, b) {
    if (!a || !b) return !a && !b;
    return String(a.day) === String(b.day) && text(a.source) === text(b.source) && text(a.updatedAt) === text(b.updatedAt);
  }

  /**
   * Qué hace «Deshacer» (revisión de Codex en #883): solo restaura si la entrada de ESA serie sigue siendo la que dejó la confirmación. Si alguien la
   * cambió después (Plan › Partidas, la Agenda, otra confirmación), se conserva la edición posterior y se avisa. Nunca mira ni toca otras series.
   * @param {{ actual?: any, guardado?: any, previo?: any }} entrada `actual`: lo que hay ahora en el almacén para la serie; `guardado`: lo que quedó
   *   tras confirmar; `previo`: lo que había antes de confirmar (`null` si no había día).
   * @returns {{ restaurar: true, entrada: null | { day: any, source: string, updatedAt: string } } | { restaurar: false, motivo: "cambiada" }}
   */
  function planDeshacer({ actual = null, guardado = null, previo = null } = {}) {
    if (!mismaEntrada(actual, guardado)) return { restaurar: false, motivo: "cambiada" };
    return { restaurar: true, entrada: previo ? { day: previo.day, source: text(previo.source) || "declarado", updatedAt: text(previo.updatedAt) } : null };
  }

  // ---- Pintado (solo navegador) ------------------------------------------------------------------------------------------------------------------
  const PARTIDAS = `<button type="button" class="hoy-v2-link" data-prevision-v2-nav="planificacion-partidas">Ver todos los días en Plan › Partidas</button>`;
  const estado = { abierta: false, saltadas: new Set(), otra: null, hecho: null, aviso: "", ultimo: null };
  let repartidasCache = { key: null, set: new Set() };

  const g = () => /** @type {any} */ (root || {});
  const esc = (value) => (typeof g().escapeHtml === "function" ? g().escapeHtml(value) : String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]));
  const euros = (value) => (typeof g().money === "function" ? g().money(Math.round(value)) : `${Math.round(value)} €`);

  function activa() {
    return g().document?.documentElement?.dataset?.tema === "v2";
  }

  function repartidas() {
    const key = typeof g().applicationRenderRevision !== "undefined" ? g().applicationRenderRevision : null;
    if (repartidasCache.key !== null && repartidasCache.key === key) return repartidasCache.set;
    let set = new Set();
    try { set = new Set((typeof g().chargeDayRows === "function" ? g().chargeDayRows() : []).filter((r) => r.spread).map((r) => r.key)); } catch { set = new Set(); }
    repartidasCache = { key, set };
    return set;
  }

  function modelo({ rows, today, floor }) {
    const O = g().FinanceCanonicalOcurrencias;
    if (!O?.build) throw new Error("sin-ocurrencias");
    const datos = O.build(rows, { today, dias: VENTANA_DIAS, floor });
    const mapa = typeof g().previsionV2AgendaRealesMapa === "function" ? g().previsionV2AgendaRealesMapa() : new Map();
    return construir({ rows, today, items: datos.items, historial: (serie) => mapa.get(serie) || [], saltadas: estado.saltadas, repartidas: repartidas() });
  }

  function fecha(iso, today) {
    return typeof g().previsionV2Fecha === "function" ? g().previsionV2Fecha(iso, today) : iso;
  }

  /** El día que se va a confirmar: el escrito en «Otra fecha» o el propuesto. */
  function diaElegido(c) {
    if (estado.otra && estado.otra.serie === c.serie) return estado.otra.dia || null;
    return c.propuesta.propone ? c.propuesta.dia : null;
  }

  function vistaPrevia(c, today, dia) {
    if (!dia || typeof g().previsionV2VistaPrevia !== "function") return { html: "", estado: null };
    try { return g().previsionV2VistaPrevia([], today, { dias: [[c.serie, String(dia)]], siempre: true }); } catch { return { html: "", estado: null }; }
  }

  function botonConfirmar(dia, estadoVista) {
    const confirmando = estadoVista === "malo" && Boolean(g().previsionV2PeligroArmado?.());
    const texto = estadoVista === "malo" ? (confirmando ? "Sí, confirmar aunque baje del suelo" : `Confirmar ${diaTexto(dia)}…`) : `Confirmar ${diaTexto(dia)}`;
    return `<button type="button" class="e19-btn e19-btn-primary${estadoVista ? ` prev-v2-aplicar-${estadoVista}` : ""}" data-cola-fechas-accion="confirmar" data-dia="${esc(String(dia))}" aria-describedby="colaFechasAlcance">${esc(texto)}</button>`;
  }

  /** Las frases de la vista previa compartida nombran «Aplicar»; aquí el botón es «Confirmar». */
  function conConfirmar(texto) {
    return texto.replace("hasta pulsar «Aplicar»", "hasta confirmar").replace("«Aplicar»", "«Confirmar»").replace("antes de aplicar", "antes de guardar");
  }

  function otraHtml(c) {
    const abierta = Boolean(estado.otra && estado.otra.serie === c.serie);
    if (!abierta) return "";
    const valor = estado.otra.texto ?? (estado.otra.dia === FIN_DE_MES ? "" : estado.otra.dia || ""); // lo tecleado, aunque la pantalla se rehaga
    return `<div class="cola-fechas-otra" data-cola-fechas-otra>
      <label for="colaFechasDia">Día de cargo, todos los meses (1 a 31)</label>
      <input type="number" id="colaFechasDia" min="1" max="31" step="1" inputmode="numeric" value="${esc(String(valor))}" aria-describedby="colaFechasDiaNota" data-cola-fechas-dia />
      <button type="button" class="e19-btn e19-btn-secondary" data-cola-fechas-accion="ver">Ver qué pasaría</button>
      <button type="button" class="e19-btn e19-btn-secondary" data-cola-fechas-accion="fin-de-mes">Fin de mes</button>
      <button type="button" class="hoy-v2-link" data-cola-fechas-accion="cancelar">Cancelar</button>
      <p class="e19-kpi-note" id="colaFechasDiaNota">Un 31 en un mes corto cuenta su último día. Se ve el efecto antes de guardar.</p>
    </div>`;
  }

  /** «Mover fecha · Solo esta vez» (PV-1) de la Agenda: se puede ofrecer solo si la Agenda y su editor están a la vista en esta página. */
  function soloEstaVezAccesible() {
    try {
      return Boolean(g().agendaFechaHabilitada?.() && g().previsionV2AgendaActiva?.());
    } catch {
      return false;
    }
  }

  /** El alcance, a la vista ANTES de confirmar y ligado al botón (aria-describedby): todos los meses; una sola fecha, en la Agenda (PV-1). */
  function alcanceHtml() {
    const pv1 = soloEstaVezAccesible()
      ? ` <button type="button" class="hoy-v2-link" data-cola-fechas-accion="agenda">Ir a la Agenda</button>`
      : " (en prueba: aquí no está a la vista).";
    return `<p class="cola-fechas-alcance" id="colaFechasAlcance" data-cola-fechas-alcance><strong>Se aplicará a todos los meses de esta partida.</strong> Para mover solo una fecha, usa la Agenda («Mover fecha · Solo esta vez»)${pv1}</p>`;
  }

  function itemHtml(c, { today, pos, total }) {
    const dia = diaElegido(c);
    const vista = vistaPrevia(c, today, dia);
    const actual = Number(c.proxima.slice(8, 10));
    const peorTexto = c.peor === FIN_DE_MES ? "a fin de mes" : `el día ${c.peor}`;
    const riesgo = c.riesgo >= 1
      ? `Va ${pos === 1 ? "primera" : "aquí"} porque, si se cargara ${peorTexto} (${c.propuesta.n >= 2 ? "lo más pronto visto en los extractos" : "lo más pronto posible"}), el punto más bajo de los próximos 12 meses bajaría unos ${euros(c.riesgo)}.`
      : `Aunque se cargara ${peorTexto}, el punto más bajo de los próximos 12 meses no cambiaría: confirmarla mejora la calidad de la fecha, no el margen.`;
    const propuesta = c.repartida
      ? "Se gasta a lo largo del mes, no en un día: no se propone el día de un ticket suelto. El día 1 es lo prudente."
      : propuestaTexto(c.propuesta, c.kind);
    const efecto = dia
      ? `<div data-cola-fechas-efecto><p class="cola-fechas-si"><strong>Si confirmáis ${esc(diaTexto(dia))}</strong> (todos los meses):</p>${conConfirmar(vista.html)}</div>`
      : "";
    const otraAbierta = Boolean(estado.otra && estado.otra.serie === c.serie);
    return `<div class="cola-fechas-item" data-cola-fechas-serie="${esc(c.serie)}">
      <p class="cola-fechas-pos e19-kpi-note">Fecha ${pos} de ${total}</p>
      <p class="cola-fechas-que" id="colaFechasActual" tabindex="-1"><strong>${esc(c.label)}</strong> <span class="cola-fechas-importe">${esc(euros(c.importe))}</span><small>${c.veces === 1 ? "una vez" : `${c.veces} veces`} en los próximos 12 meses</small></p>
      <p><span aria-hidden="true">◐</span> <strong>Ahora:</strong> ${esc(`el día ${actual} (${fecha(c.proxima, today)}), ${c.porQue || "día estimado"}.`)}</p>
      ${otraAbierta && !c.propuesta.propone ? "" : `<p data-cola-fechas-propuesta="${esc(c.repartida ? "repartida" : c.propuesta.propone ? c.propuesta.criterio : c.propuesta.motivo)}"><strong>Propuesta:</strong> ${esc(propuesta)}</p>`}
      <p class="e19-kpi-note" data-cola-fechas-riesgo>${esc(riesgo)}</p>
      ${otraHtml(c)}
      ${efecto}
      ${alcanceHtml()}
      <div class="cola-fechas-acciones">
        ${dia ? botonConfirmar(dia, vista.estado) : ""}
        ${otraAbierta ? "" : `<button type="button" class="e19-btn e19-btn-secondary" data-cola-fechas-accion="otra">Otra fecha</button>`}
        <button type="button" class="e19-btn e19-btn-secondary" data-cola-fechas-accion="saltar">Saltar</button>
      </div>
      <p class="e19-kpi-note">No cambia ningún importe. Si un mes llega el cargo real, manda la fecha real. Saltar no guarda nada.</p>
    </div>`;
  }

  function avisoHtml() {
    const h = estado.hecho;
    const deshacer = h && !h.deshecho && (!estado.aviso || estado.aviso === h.aviso) ? ` <button type="button" class="hoy-v2-link" data-cola-fechas-accion="deshacer">Deshacer</button>` : "";
    const textoAviso = estado.aviso || (h && !h.deshecho ? `Última confirmada: «${h.label}», ${diaTexto(h.dia)}.` : "");
    return `<div class="cola-fechas-aviso" role="status" data-cola-fechas-aviso tabindex="-1">${textoAviso ? `<p>${esc(textoAviso)}${deshacer}</p>` : ""}</div>`;
  }

  /**
   * La tarjeta, plegada: solo cuántos pagos faltan, sin simular nada. Abierta, la cola. Sin nada que confirmar no ocupa sitio (salvo si está abierta: el
   * aviso de la última y su «Deshacer» siguen a la vista). Nunca lanza: si algo falla, un aviso con «Reintentar».
   */
  function html({ rows, today, floor }) {
    if (!activa()) return "";
    estado.ultimo = { rows, today, floor };
    const tarjeta = (resumen, cuerpo, tipo = "") => `<details class="e19-card cola-fechas" data-cola-fechas${tipo ? `="${tipo}"` : ""}${estado.abierta ? " open" : ""}>
      <summary><strong>Fechas por confirmar</strong>${resumen ? ` · ${resumen}` : ""}</summary>${estado.abierta ? cuerpo : ""}</details>`;
    let m;
    try {
      m = modelo({ rows, today, floor });
    } catch {
      return tarjeta("", `<p class="e19-kpi-note">No se ha podido preparar la cola de fechas. La previsión no ha cambiado.</p>
        <p><button type="button" class="e19-btn e19-btn-secondary" data-cola-fechas-accion="reintentar">Reintentar</button></p>${avisoHtml()}`, "error");
    }
    if (!m.total && !estado.abierta) return "";
    const resumen = m.total ? `${m.total === 1 ? "1 pago" : `${m.total} pagos`} con el día estimado` : "ninguna";
    if (!estado.abierta) return tarjeta(resumen, "");
    let cuerpo;
    if (!m.total) {
      cuerpo = `<p class="e19-kpi-note" data-cola-fechas-vacia>No hay fechas por confirmar: todos los pagos de los próximos 12 meses tienen un día conocido.</p>`;
    } else if (!m.cola.length) {
      cuerpo = `<p class="e19-kpi-note" data-cola-fechas-vacia="saltadas">Habéis saltado ${m.saltadas === 1 ? "la que quedaba" : `las ${m.saltadas} que quedaban`}; no se ha guardado nada.</p>
        <p><button type="button" class="e19-btn e19-btn-secondary" data-cola-fechas-accion="reiniciar">Volver a verlas</button> ${PARTIDAS}</p>`;
    } else {
      cuerpo = `<p class="e19-kpi-note">De una en una, primero la que más puede mover vuestro punto más bajo. ${PARTIDAS}</p>
        ${itemHtml(m.cola[0], { today, pos: m.total - m.cola.length + 1, total: m.total })}`;
    }
    return tarjeta(resumen, `${avisoHtml()}${cuerpo}`);
  }

  /** Abre la cola y lleva a la primera. `false` si no hay ninguna que confirmar (quien llama sigue con su camino de siempre). */
  function abrir() {
    const caja = g().document?.querySelector("[data-cola-fechas]");
    if (!activa() || !caja || !estado.ultimo) return false;
    estado.abierta = true;
    g().setPlanTab?.("agenda"); // está en la pestaña Agenda y el enlace, en Previsión
    repintar();
    g().document.querySelector("[data-cola-fechas]")?.scrollIntoView?.({ block: "start" });
    return true;
  }

  function repintar(foco) {
    const caja = g().document?.querySelector("[data-cola-fechas]");
    if (!caja || !estado.ultimo) return;
    caja.outerHTML = html(estado.ultimo);
    enfocar(foco);
  }

  function enfocar(selector) {
    const caja = g().document?.querySelector("[data-cola-fechas]");
    const destino = (selector && caja?.querySelector(selector)) || caja?.querySelector("#colaFechasActual") || caja?.querySelector("[data-cola-fechas-aviso]");
    if (caja) destino?.focus?.();
    else g().document?.getElementById("prevV2AgendaTitulo")?.focus?.(); // plegada tras confirmar la última: la tarjeta ya no está
  }

  /**
   * Previsión se ha rehecho entera (datos nuevos, fin de un cálculo, caducidad de la confirmación) con el foco dentro de la cola: vuelve a donde estaba. El
   * campo del día, con el cursor al final; un botón, no: va a la partida, para que Intro no confirme algo que ha cambiado.
   */
  function reponerFoco(antes) {
    const caja = g().document?.querySelector("[data-cola-fechas]");
    if (!caja) return;
    const campo = antes.matches("[data-cola-fechas-dia]") ? caja.querySelector("[data-cola-fechas-dia]") : null;
    const destino = campo || (!antes.matches("summary") && caja.querySelector("#colaFechasActual")) || caja.querySelector("summary");
    destino.focus({ preventScroll: true });
    if (campo) { const { value } = campo; campo.value = ""; campo.value = value; }
  }

  /** Lo que hay ahora en el almacén de días de cargo para `serie` (o `null`). */
  function entradaGuardada(serie) {
    return (typeof g().loadChargeDays === "function" ? g().loadChargeDays().series?.[serie] : null) || null;
  }

  /** Escribe el día de UNA serie con saveChargeDays (el almacén de siempre). `hora`, solo al deshacer: la de la entrada previa, para dejarla idéntica. */
  function guardar(serie, dia, source, aviso, hora) {
    if (typeof g().saveChargeDays !== "function") throw new Error("sin-almacen");
    const cambio = [serie, dia === "" ? "" : String(dia), source];
    if (hora !== undefined) cambio.push(hora);
    g().saveChargeDays([cambio], aviso);
    if (String(entradaGuardada(serie)?.day ?? "") !== String(dia)) throw new Error("no-guardado"); // almacén lleno: el guardado común no lo dice
    g().announceStatus?.(aviso);
  }

  function confirmar(boton) {
    const caja = boton.closest("[data-cola-fechas-serie]");
    const serie = caja?.dataset.colaFechasSerie;
    const dia = boton.dataset.dia === FIN_DE_MES ? FIN_DE_MES : Number(boton.dataset.dia);
    if (!serie || !(dia === FIN_DE_MES || (Number.isInteger(dia) && dia >= 1 && dia <= 31)) || !estado.ultimo) return;
    const vista = g().previsionV2VistaPrevia?.([], estado.ultimo.today, { sincrono: true, dias: [[serie, String(dia)]], siempre: true });
    if (g().previsionV2VistaPideConfirmar?.(vista?.estado, true)) { repintar('[data-cola-fechas-accion="confirmar"]'); return; }
    g().previsionV2Peligro?.()?.reiniciar?.();
    const label = caja.querySelector(".cola-fechas-que strong")?.textContent || "La partida";
    const previo = entradaGuardada(serie);
    const { otra } = estado;
    const propuesto = !(otra && otra.serie === serie);
    const aviso = `Hecho: «${label}» se carga ${diaTexto(dia)} todos los meses. La previsión ya lo usa; también se cambia en Plan › Partidas.`;
    estado.otra = null;
    estado.hecho = { serie, label, dia, previo, guardado: null, deshecho: false, aviso };
    estado.aviso = aviso;
    try {
      guardar(serie, dia, propuesto ? "sugerido" : "declarado", aviso);
    } catch {
      estado.hecho = null;
      estado.otra = otra;
      estado.aviso = "No se ha podido guardar el día. No ha cambiado nada: volved a intentarlo.";
      repintar("[data-cola-fechas-aviso]");
      return;
    }
    // Lo que de verdad quedó guardado para ESTA serie (con su hora): «Deshacer» lo compara antes de restaurar.
    estado.hecho.guardado = entradaGuardada(serie);
    g().FinanceMedidor?.anotar("prevision-v2", "accion");
    repintar("[data-cola-fechas-aviso]");
  }

  function deshacer() {
    const h = estado.hecho;
    if (!h || h.deshecho) return;
    let plan;
    try {
      plan = planDeshacer({ actual: entradaGuardada(h.serie), guardado: h.guardado, previo: h.previo });
    } catch {
      plan = null;
    }
    if (!plan) {
      estado.aviso = "No se ha podido deshacer. Cambiad el día en Plan › Partidas.";
      repintar("[data-cola-fechas-aviso]");
      return;
    }
    if (!plan.restaurar) {
      const ahora = entradaGuardada(h.serie);
      const aviso = `No se ha deshecho: el día de «${h.label}» se cambió después${ahora ? ` (ahora, ${diaTexto(ahora.day)})` : " (ahora, sin día: fecha estimada)"}. Se conserva ese cambio; si queréis otro, cambiadlo en Plan › Partidas.`;
      estado.hecho = { ...h, deshecho: true };
      estado.aviso = aviso;
      g().announceStatus?.(aviso);
      repintar("[data-cola-fechas-aviso]");
      return;
    }
    const aviso = plan.entrada
      ? `Deshecho: «${h.label}» vuelve ${diaTexto(plan.entrada.day)}.`
      : `Deshecho: «${h.label}» vuelve a la fecha estimada.`;
    try {
      if (plan.entrada) guardar(h.serie, plan.entrada.day, plan.entrada.source, aviso, plan.entrada.updatedAt);
      else guardar(h.serie, "", "declarado", aviso);
    } catch {
      estado.aviso = "No se ha podido deshacer. Cambiad el día en Plan › Partidas.";
      repintar("[data-cola-fechas-aviso]");
      return;
    }
    estado.hecho = { ...h, deshecho: true };
    estado.aviso = aviso;
    g().FinanceMedidor?.anotar("prevision-v2", "accion");
    repintar("[data-cola-fechas-aviso]");
  }

  function clic(event) {
    if (event.target?.closest?.("[data-cola-fechas] > summary")) {
      event.preventDefault(); // la abre el repintado: plegada no trae la cola dentro
      estado.abierta = !estado.abierta;
      if (estado.abierta) g().FinanceMedidor?.anotar("prevision-v2", "accion");
      repintar("summary");
      return;
    }
    const boton = event.target?.closest?.("[data-cola-fechas-accion]");
    if (!boton || !activa()) return;
    const accion = boton.dataset.colaFechasAccion;
    const serie = boton.closest("[data-cola-fechas-serie]")?.dataset.colaFechasSerie || "";
    if (accion === "confirmar") { confirmar(boton); return; }
    if (accion === "deshacer") { deshacer(); return; }
    if (accion === "agenda") {
      const agenda = g().document?.querySelector(".prev-v2-agenda");
      agenda?.querySelector("[data-agenda-filtros]")?.setAttribute("open", "");
      agenda?.scrollIntoView?.({ block: "start" });
      agenda?.querySelector("#prevV2AgendaBusca")?.focus?.();
      return;
    }
    g().previsionV2Peligro?.()?.reiniciar?.();
    estado.aviso = "";
    if (accion === "saltar") {
      estado.saltadas.add(serie);
      estado.otra = null;
      estado.aviso = "Saltada: no se ha guardado nada. Volverá la próxima vez que abráis la previsión.";
      repintar();
    } else if (accion === "otra") {
      estado.otra = { serie, dia: null };
      repintar("[data-cola-fechas-dia]");
    } else if (accion === "cancelar") {
      estado.otra = null;
      repintar('[data-cola-fechas-accion="otra"]');
    } else if (accion === "fin-de-mes") {
      estado.otra = { serie, dia: FIN_DE_MES };
      repintar('[data-cola-fechas-accion="confirmar"]');
    } else if (accion === "ver") {
      const campo = boton.closest("[data-cola-fechas-otra]")?.querySelector("[data-cola-fechas-dia]");
      const dia = Number(campo?.value);
      if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
        estado.otra = { serie, dia: null, texto: campo?.value || "" };
        estado.aviso = "Escribe un día del 1 al 31.";
        repintar("[data-cola-fechas-dia]");
        return;
      }
      estado.otra = { serie, dia };
      repintar('[data-cola-fechas-accion="confirmar"]');
    } else if (accion === "reiniciar") {
      estado.saltadas.clear();
      repintar();
    } else if (accion === "reintentar") {
      repintar();
    }
  }

  function escribir(event) {
    if (!estado.otra || !event.target?.matches?.("[data-cola-fechas-dia]")) return;
    estado.otra.texto = event.target.value;
    if (!estado.otra.dia || String(estado.otra.dia) === estado.otra.texto) return;
    // Otro día escrito: fuera el efecto y el «Confirmar» del anterior, hasta que se pida ver el nuevo.
    estado.otra.dia = null;
    g().previsionV2Peligro?.()?.reiniciar?.();
    event.target.closest("[data-cola-fechas]").querySelectorAll('[data-cola-fechas-efecto], [data-cola-fechas-accion="confirmar"]').forEach((el) => el.remove());
  }

  if (typeof document !== "undefined") {
    document.addEventListener("click", clic);
    document.addEventListener("input", escribir);
  }

  return Object.freeze({ VENTANA_DIAS, FIN_DE_MES, proponerDia, propuestaTexto, peorDia, efectoEnMinimo, construir, fechaDelMes, mismaEntrada, planDeshacer, html, abrir, reponerFoco, _estado: estado });
});
