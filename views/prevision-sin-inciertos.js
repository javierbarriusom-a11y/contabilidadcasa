/**
 * views/prevision-sin-inciertos.js · PV-5 «Ver sin ingresos probables e inciertos» (20/12/2026; docs/rediseno/PV5_SIN_INCIERTOS.md). Solo con `?v3=1`, en
 * Plan › Previsión, en la fila «Comparar con», junto a «¿Y si…?». Contrato aprobado por Codex (revisor de UX).
 *
 * Problema: WP-35 (canonical-forecast-layers.js + capas-ui.js) guarda por partida de ingreso una certeza DECLARADA (probable o incierto, con su %), pero solo
 * alimenta los tres márgenes del mes en la tarjeta «Capas»: el saldo diario de la Previsión cuenta esos cobros como seguros. Aquí se ve la Previsión sin ellos.
 *
 * Reglas (las del contrato, sin inventar nada):
 *   · fuente: solo los ingresos con certeza declarada en WP-35 («probable» o «incierto»); nada inferido. Sin declarar = confirmado = se queda;
 *   · qué se quita: las OCURRENCIAS pendientes del período visible (de hoy al último día del horizonte elegido). Un cobro que ya llegó (real anotado o movimiento
 *     casado, aunque sea por otro importe) se queda: es real. Lo de antes de hoy o después del horizonte, también;
 *   · cómo: el mismo motor diario de las pruebas («prueba» de FX-20/FX-21), sin esas ocurrencias. Sin ponderar por la probabilidad (eso ya es PVC10, en Escenarios);
 *   · no toca el plan ni escribe nada: cerrar la comparación devuelve la vista anterior.
 *
 * Casado ocurrencia ↔ partida: por identidad, no por nombre. Cada movimiento del motor diario lleva la clave de su partida (`serie` = `income|<id>`, PV-2) y el mes
 * al que pertenece (`mes`, fase 4); la certeza de WP-35 se guarda por `income:<serie>` (la `key` de planMesCollect). El reparto genérico del mes («Ingresos del
 * mes», sin serie) nunca casa.
 *
 * Ingreso parcial: si una ocurrencia ya tiene real (aunque sea menor que lo previsto), el motor ya cuenta ESE real como el cobro del mes y no arrastra la diferencia
 * como pendiente: no hay nada pendiente que quitar y se conserva (se dice en la nota). Es lo prudente: quitar solo lo pendiente, y lo pendiente es 0.
 *
 * La parte pura (`clave`, `candidatos`, `aplicar`, `evaluar`, `frases`) se prueba en Node; el pintado solo corre en el navegador.
 */
(function attachPrevisionSinInciertos(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinancePrevisionSinInciertos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createPrevisionSinInciertos(root) {
  "use strict";

  const ID = "sin-inciertos";
  const ETIQUETA = "Ver sin ingresos probables e inciertos";
  const PRESET = Object.freeze({ id: ID, label: "Sin los ingresos probables e inciertos declarados", short: "Sin probables ni inciertos" });
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const NIVELES = Object.freeze({ probable: "Probable", incierto: "Incierto" });

  const text = (value) => String(value ?? "").trim();
  const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const clone = (value) => JSON.parse(JSON.stringify(value));

  /** La clave de WP-35 de una serie del motor: `income|<id>` → `income:income|<id>`. Solo ingresos. */
  function clave(serie) {
    const s = text(serie);
    return s.startsWith("income|") ? `income:${s}` : "";
  }

  /** Lo declarado en WP-35 para una serie, o null (sin declarar = confirmado). */
  function declarado(store, serie) {
    const k = clave(serie);
    const entry = k && store && store.incomes ? store.incomes[k] : null;
    return entry && NIVELES[entry.level] ? { level: entry.level, probability: Number(entry.probability) || null } : null;
  }

  /**
   * Las ocurrencias que se quitarían: los cobros del motor diario (`rows[].events`, la trayectoria que se ve) entre `today` y `to`, de una partida con certeza
   * declarada y que no han llegado. `realizada(serie, mes)` dice si esa ocurrencia ya llegó (real anotado o movimiento casado); lo que llegó se conserva.
   * @param {any[]} rows
   * @param {any} store el almacén de WP-35 ya normalizado ({ incomes: { clave: { level, probability } } })
   * @param {{ today?: string, to?: string, realizada?: (serie: string, mes: string) => boolean }} [opciones]
   */
  function candidatos(rows, store, { today = "", to = "", realizada = () => false } = {}) {
    const items = [];
    const conservados = [];
    if (!ISO.test(text(today)) || !ISO.test(text(to)) || !store || !store.incomes || !Object.keys(store.incomes).length) return { items, conservados, total: 0 };
    const vistos = new Set();
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      if (!row || row.date < today || row.date > to) return;
      (row.events || []).forEach((event) => {
        if (!event || event.kind !== "income" || !(Number(event.amount) > 0.005)) return;
        const certeza = declarado(store, event.serie);
        if (!certeza) return;
        const mes = /^\d{4}-\d{2}$/.test(text(event.mes)) ? text(event.mes) : row.date.slice(0, 7);
        const id = `${event.serie}|${mes}|${row.date}`;
        if (vistos.has(id)) return;
        vistos.add(id);
        const item = { serie: text(event.serie), clave: clave(event.serie), mes, date: row.date, amount: round2(event.amount), label: text(event.label) || "Sin nombre", level: certeza.level, probability: certeza.probability };
        if (realizada(item.serie, mes)) conservados.push(item);
        else items.push(item);
      });
    });
    items.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.label.localeCompare(b.label, "es")));
    return { items, conservados, total: round2(items.reduce((sum, item) => sum + item.amount, 0)) };
  }

  /**
   * La entrada del plan sin esas ocurrencias. En cada mes se quita el cobro (misma serie y mismo día) de `incomeEvents` y se baja el ingreso del mes en la MISMA
   * proporción que el cobro pesaba en el reparto (canonical-daily-input.js reparte el ingreso del mes en proporción a sus cobros): así los demás cobros del mes
   * quedan exactamente igual. No muta la entrada.
   * @param {any} input
   * @param {Array<{serie: string, date: string}>} items
   */
  function aplicar(input, items) {
    const next = clone(input || {});
    const quitar = new Set((items || []).map((item) => `${item.serie}|${item.date}`));
    let quitados = 0;
    (next.months || []).forEach((month) => {
      const eventos = month.incomeEvents || [];
      const fuera = eventos.filter((event) => quitar.has(`${text(event.serie)}|${text(event.date)}`));
      if (!fuera.length) return;
      const suma = eventos.reduce((total, event) => total + Math.abs(Number(event.amount) || 0), 0);
      const resto = suma - fuera.reduce((total, event) => total + Math.abs(Number(event.amount) || 0), 0);
      const perdido = round2(Number(month.income || 0) - (suma > 0 ? Number(month.income || 0) * (resto / suma) : 0));
      month.income = round2(Math.max(0, Number(month.income || 0) - perdido));
      month.prePayrollIncome = round2(Math.max(0, Number(month.prePayrollIncome || 0) - perdido));
      month.incomeEvents = eventos.filter((event) => !fuera.includes(event));
      quitados += fuera.length;
    });
    return { input: next, applied: quitados > 0, quitados };
  }

  /**
   * La prueba entera, con la forma de las demás (canonical-stress-scenarios.js evaluate): `{ preset, applied, rows, comparison, info }`.
   * `S` es FinanceCanonicalStressScenarios (run + compare); `deps`, los motores de siempre.
   */
  function evaluar({ S, input, rows, deps, store, today, to, floor = 0, checkingFloor = 0, realizada } = /** @type {any} */ ({})) {
    const lista = candidatos(rows, store, { today, to, realizada });
    const info = { items: lista.items, conservados: lista.conservados, total: lista.total, to };
    if (!S || !lista.items.length || !input?.months?.length || !rows?.length) return { preset: PRESET, applied: false, info, missing: [] };
    const cambio = aplicar(input, lista.items);
    if (!cambio.applied) return { preset: PRESET, applied: false, info, missing: [] };
    const result = S.run(cambio.input, deps, "previsión sin ingresos probables e inciertos");
    return { preset: PRESET, applied: true, valid: result.valid, info, rows: result.rows, comparison: S.compare(rows, result.rows, { today, to, floor, checkingFloor }) };
  }

  /**
   * Lo que se lee antes del gráfico: el mínimo de cada trazo con su fecha (o que no cambia) y el suelo (primer cruce frente a un déficit que ya existía).
   * `f`: { importe(value, date), euros(value), fecha(date) }. Con `ocultas`, sin importes.
   */
  function frases(prueba, f, { ocultas = false } = {}) {
    const c = prueba?.comparison;
    const info = prueba?.info || {};
    if (!prueba?.applied || !c) return null;
    const n = info.items.length;
    const quien = n === 1 ? "el ingreso probable o incierto" : `los ${n} ingresos probables e inciertos`;
    const cuanto = ocultas ? "" : ` (${f.euros(info.total)})`;
    const antes = f.importe(c.baseLow.value, c.baseLow.date);
    const despues = f.importe(c.low.value, c.low.date);
    const mismoImporte = antes === despues;
    const mismoDia = c.baseLow.date === c.low.date;
    let minimo;
    if (mismoImporte && mismoDia) minimo = ocultas ? `el punto más bajo no cambia: sigue el ${f.fecha(c.low.date)}` : `el punto más bajo no cambia: ${antes} el ${f.fecha(c.low.date)}`;
    else if (ocultas) minimo = mismoDia ? `el punto más bajo baja, el mismo día (${f.fecha(c.low.date)})` : `el punto más bajo baja y pasa del ${f.fecha(c.baseLow.date)} al ${f.fecha(c.low.date)}`;
    else if (mismoImporte) minimo = `el punto más bajo sigue en ${antes}, pero el ${f.fecha(c.low.date)} en vez del ${f.fecha(c.baseLow.date)}`;
    else minimo = `el punto más bajo baja de ${antes} el ${f.fecha(c.baseLow.date)} a ${despues} el ${f.fecha(c.low.date)}`;
    const principal = `Sin ${quien} de este horizonte${cuanto}, ${minimo}.`;
    let suelo;
    let tipo;
    if (c.baseCrossesFloor) {
      tipo = "previo";
      const adelanta = c.crossDate && c.baseCrossDate && c.crossDate < c.baseCrossDate;
      suelo = `El plan ya baja del suelo el ${f.fecha(c.baseCrossDate)}: ese déficit ya existía${adelanta ? `; sin estos ingresos llegaría antes, el ${f.fecha(c.crossDate)}` : ""}.`;
    } else if (c.crossesFloor) {
      tipo = "nuevo";
      suelo = `Bajaríais del suelo por primera vez el ${f.fecha(c.crossDate)}.`;
    } else {
      tipo = "no";
      suelo = "No bajáis del suelo ni sin ellos.";
    }
    return { principal, suelo, tipo, sinCambio: mismoImporte && mismoDia };
  }

  // ---- En el navegador ----------------------------------------------------------------------------------------------------

  function g() {
    return root || globalThis;
  }

  function v3() {
    const d = g().document?.documentElement?.dataset || {};
    return d.v3 === "1" && d.tema === "v2";
  }

  function esc(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function ocultas() {
    return Boolean(g().FinanceOcultarCifras?.activo?.());
  }

  /** El almacén de WP-35 (solo se lee). */
  function leerStore() {
    const W = g().FinanceCanonicalForecastLayers;
    if (!W) return null;
    if (typeof g().capasLoad === "function") return g().capasLoad();
    let raw = {};
    try { raw = JSON.parse(g().storageGet(g().storageKey("forecast-layers-data"), "{}")); } catch { raw = {}; }
    return W.normalizeStore(raw);
  }

  /** ¿Llegó ya esa ocurrencia? El mismo criterio que «Llegará tarde» (views/llegara-tarde.js): real anotado, anulada o movimiento casado ese mes. */
  function realizada(serie, mes) {
    const G = g();
    try {
      const month = typeof G.expectedMonthByKey === "function" ? G.expectedMonthByKey(mes) : null;
      const fila = month && typeof G.llegaraTardeFilaDelMes === "function" ? G.llegaraTardeFilaDelMes(serie, month) : null;
      if (!fila) return false;
      const info = G.actualAwareInfo(fila.row, month);
      return typeof G.llegaraTardeLlego === "function" ? Boolean(G.llegaraTardeLlego(fila, month, info)) : Boolean(info.hasActual);
    } catch {
      return false;
    }
  }

  const cache = new WeakMap();

  /**
   * Lo que necesita la Previsión: si hay candidatos (para enseñar la entrada) y la prueba, calculada solo al pedirla. Se recuerda por trayectoria del plan, día,
   * horizonte, suelo y lo declarado en WP-35. Sin `?v3=1` o sin motores: null (no hay entrada ni pista).
   */
  function preparar({ rows, today, to, floor }) {
    const G = g();
    if (!v3() || !Array.isArray(rows) || !rows.length || !G.FinanceCanonicalStressScenarios || typeof G.previsionV2Entrada !== "function") return null;
    const store = leerStore();
    if (!store || !Object.keys(store.incomes || {}).length) return { disponible: false };
    const checkingFloor = typeof G.previsionV2SueloCuenta === "function" ? G.previsionV2SueloCuenta() : 0;
    const firma = `${today}|${to}|${floor}|${checkingFloor}|${JSON.stringify(store.incomes)}`;
    const guardado = cache.get(rows);
    if (guardado?.firma === firma) return guardado.valor;
    const lista = candidatos(rows, store, { today, to, realizada });
    let prueba;
    const valor = {
      disponible: lista.items.length > 0,
      n: lista.items.length,
      prueba() {
        if (prueba === undefined) {
          try {
            prueba = evaluar({ S: G.FinanceCanonicalStressScenarios, input: G.previsionV2Entrada(), rows, deps: G.previsionV2Deps(), store, today, to, floor, checkingFloor, realizada });
          } catch {
            prueba = null;
          }
        }
        return prueba;
      },
    };
    cache.set(rows, { firma, valor });
    return valor;
  }

  function formatos(today) {
    const G = g();
    return {
      importe: (value, date) => G.previsionV2Saldo(value, date, today),
      euros: (value) => G.money(value),
      fecha: (date) => G.previsionV2Fecha(date, today),
    };
  }

  /** La frase, ANTES del gráfico (a 390 px es lo primero que se lee de la comparación). */
  function fraseHtml(prueba, today) {
    if (prueba?.preset?.id !== ID) return "";
    const t = frases(prueba, formatos(today), { ocultas: ocultas() });
    if (!t) return `<p class="prev-v2-sin-inciertos-frase" role="status" data-sin-inciertos-frase>No se ha podido calcular la previsión sin esos ingresos con los datos de ahora. El plan no cambia.</p>`;
    return `<div class="prev-v2-sin-inciertos-frase${t.tipo === "nuevo" ? " is-bad" : ""}" role="status" data-sin-inciertos-frase data-suelo="${t.tipo}"${t.sinCambio ? " data-sin-cambio" : ""}>
      <p>${esc(t.principal)}</p>
      <p>${esc(t.suelo)}</p>
    </div>`;
  }

  /** Debajo de «Comparar con»: qué se ha quitado, qué se conserva y cómo volver. */
  function detalleHtml(prueba, today) {
    if (prueba?.preset?.id !== ID) return "";
    const f = formatos(today);
    const sin = ocultas();
    const info = prueba?.info || { items: [], conservados: [] };
    const linea = (item) => `<li><span>${esc(item.label)}</span> <small>${esc(NIVELES[item.level])}${item.probability ? ` ${item.probability} %` : ""} · ${esc(f.fecha(item.date))}</small>${sin ? "" : ` <strong>−${esc(f.euros(item.amount))}</strong>`}</li>`;
    const conservados = info.conservados.length
      ? `<p class="e19-kpi-note">Se quedan porque ya llegaron (aunque fuera por otro importe: se cuenta lo cobrado y no queda nada pendiente): ${esc(info.conservados.map((item) => `«${item.label}» (${f.fecha(item.date)})`).join(", "))}.</p>`
      : "";
    return `<div class="prev-v2-sin-inciertos" data-sin-inciertos>
      <p class="prev-v2-comparar-titulo" id="prevV2SinInciertosTitulo">Lo que se quita de este horizonte</p>
      <ul class="prev-v2-sin-inciertos-lista" aria-labelledby="prevV2SinInciertosTitulo">${info.items.map(linea).join("")}</ul>
      ${conservados}
      <p class="e19-kpi-note">Solo los cobros que habéis marcado como probables o inciertos en «Previsión en capas», que aún no han llegado y caen entre hoy y el ${esc(f.fecha(info.to))}. Los cobros reales, los confirmados y los que no tienen certeza declarada se quedan. Sin ponderar por su probabilidad. Es solo una vista: no cambia el plan ni guarda nada.</p>
      <p><button type="button" class="e19-btn e19-btn-secondary" data-prevision-v2-sin-inciertos-cerrar>Cerrar la comparación</button></p>
    </div>`;
  }

  return Object.freeze({ ID, ETIQUETA, PRESET, clave, declarado, candidatos, aplicar, evaluar, frases, preparar, fraseHtml, detalleHtml, v3 });
});
