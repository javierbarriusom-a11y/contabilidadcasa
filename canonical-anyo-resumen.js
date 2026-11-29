/**
 * canonical-anyo-resumen.js
 *
 * N13 (29/11/2026, D-N62) · Cierre › «2026 en una página». El año, leído de lo que la app ya tiene: las partidas de cada mes (las mismas
 * que la carta del mes, WP-29, resumidas con su `summarize`), la deuda de las fotos del patrimonio y el acierto de la previsión de caja
 * (las fotos de WP-12). No calcula nada nuevo: suma y ordena.
 *
 * Reglas de honestidad:
 *   - solo cuentan los meses con algún real; la página dice cuántos y desde cuándo, y cuántos están firmados: no aparenta un año completo;
 *   - «lo que ahorrasteis» es lo que entró menos lo que salió con partida, frente a lo previsto en esos mismos meses;
 *   - la deuda quitada sale de las fotos del patrimonio (la primera y la última del año); sin dos fotos, no se dice;
 *   - el acierto de la previsión es el error medio de la del día 1 frente a la caja real del cierre, solo en los meses comparables.
 * Motor puro: sin DOM, red, almacenamiento ni reloj.
 */
(function attachCanonicalAnyoResumen(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalAnyoResumen = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalAnyoResumenFactory(root) {
  "use strict";

  const TOP = 3;
  const round2 = (value) => Math.round(Number(value) * 100) / 100;
  const finite = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));

  function cartaMotor(engine) {
    if (engine) return engine;
    if (root && root.FinanceCanonicalMonthLetter) return root.FinanceCanonicalMonthLetter;
    if (typeof require === "function") return require("./canonical-month-letter.js");
    return null;
  }

  /**
   * @param {{ anyo?: number, meses?: Array<{ monthKey: string, items: Array<object>, firmado?: boolean }>,
   *   deuda?: { inicio?: number|null, fin?: number|null, desde?: string, hasta?: string }|null,
   *   prevision?: Array<{ monthKey: string, actual: number, predicted: number }>, letterEngine?: object }} params
   */
  function resumen(params = {}) {
    const L = cartaMotor(params.letterEngine);
    if (!L) return { ok: false, motivo: "Falta el motor de la carta del mes." };
    const anyo = Number(params.anyo);
    if (!Number.isInteger(anyo)) return { ok: false, motivo: "Falta el año." };
    const meses = (params.meses || [])
      .filter((m) => m && String(m.monthKey).startsWith(`${anyo}-`))
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
      .map((m) => {
        const s = L.summarize(m.items || []);
        const ingresos = s.items.filter((i) => i.kind === "income");
        const gastos = s.items.filter((i) => i.kind === "expense");
        const sum = (list, f) => round2(list.reduce((t, i) => t + i[f], 0));
        return {
          monthKey: m.monthKey,
          firmado: Boolean(m.firmado),
          conReal: s.withReal > 0,
          entro: sum(ingresos, "used"),
          entroPrevisto: sum(ingresos, "planned"),
          salio: sum(gastos, "used"),
          salioPrevisto: sum(gastos, "planned"),
          ahorro: s.realNet,
          ahorroPrevisto: s.plannedNet,
          items: s.items,
        };
      })
      .filter((m) => m.conReal);
    if (!meses.length) return { ok: true, anyo, sinDatos: true, meses: [] };
    const tot = (f) => round2(meses.reduce((t, m) => t + m[f], 0));
    // Lo que más pesó: las partidas de gasto que más se apartaron de lo previsto en el año (solo lo que tiene real).
    const porPartida = new Map();
    meses.forEach((m) => m.items.filter((i) => i.kind === "expense" && i.settled).forEach((i) => {
      const p = porPartida.get(i.id) || { id: i.id, label: i.label, desvio: 0, meses: 0 };
      p.desvio = round2(p.desvio + (i.used - i.planned));
      p.meses += 1;
      porPartida.set(i.id, p);
    }));
    const pesaron = [...porPartida.values()].filter((p) => Math.abs(p.desvio) >= 1).sort((a, b) => Math.abs(b.desvio) - Math.abs(a.desvio)).slice(0, TOP);
    const d = params.deuda;
    const deuda = d && finite(d.inicio) && finite(d.fin) && d.desde !== d.hasta ? { inicio: round2(d.inicio), fin: round2(d.fin), quitada: round2(Number(d.inicio) - Number(d.fin)), desde: d.desde, hasta: d.hasta } : null;
    const comparables = (params.prevision || []).filter((p) => p && String(p.monthKey).startsWith(`${anyo}-`) && finite(p.actual) && finite(p.predicted));
    const prevision = comparables.length
      ? { meses: comparables.length, errorMedio: round2(comparables.reduce((t, p) => t + Math.abs(Number(p.actual) - Number(p.predicted)), 0) / comparables.length) }
      : null;
    return {
      ok: true,
      anyo,
      sinDatos: false,
      desde: meses[0].monthKey,
      hasta: meses.at(-1).monthKey,
      mesesConDatos: meses.length,
      mesesFirmados: meses.filter((m) => m.firmado).length,
      primerFirmado: meses.find((m) => m.firmado)?.monthKey || null,
      entro: tot("entro"),
      entroPrevisto: tot("entroPrevisto"),
      salio: tot("salio"),
      salioPrevisto: tot("salioPrevisto"),
      ahorro: tot("ahorro"),
      ahorroPrevisto: tot("ahorroPrevisto"),
      meses: meses.map(({ items, ...m }) => m),
      pesaron,
      deuda,
      prevision,
    };
  }

  /**
   * N21 · El ritual de enero (29/11/2026): del 20 de diciembre al 14 de enero, lo anual que ya existe, en orden y con su estado. No calcula
   * nada nuevo: recibe si diciembre está firmado, si el IPC apuntado está al día y si el plan del año siguiente se ha preparado.
   * Fuera de esa ventana, o sin año, no sale.
   */
  function ritualEnero({ hoy, anyo, firmado, ipcAlDia, planPreparado }) {
    const vacio = { visible: false, pasos: [], hechos: 0, total: 0, completo: false };
    if (!Number.isInteger(anyo) || typeof hoy !== "string") return vacio;
    if (hoy < `${anyo}-12-20` || hoy > `${anyo + 1}-01-14`) return vacio;
    const pasos = [
      { id: "firmar", hecho: Boolean(firmado), texto: `Firmar diciembre de ${anyo}`, ayuda: "Se firma en este mismo Cierre, más arriba." },
      { id: "ipc", hecho: Boolean(ipcAlDia), texto: "Apuntar el IPC más reciente", ayuda: "En Deuda › Contratos › Índices de referencia; lo usa «Vuestra inflación»." },
      { id: "plan", hecho: Boolean(planPreparado), texto: `Preparar el plan de ${anyo + 1}`, ayuda: "Con lo real de este año; se puede deshacer." },
    ];
    const hechos = pasos.filter((p) => p.hecho).length;
    return { visible: true, pasos, hechos, total: pasos.length, completo: hechos === pasos.length };
  }

  return { TOP, resumen, ritualEnero };
});
