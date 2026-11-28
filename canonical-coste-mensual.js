/**
 * canonical-coste-mensual.js
 *
 * P1 (b) · D-N59 (28/11/2026, decisión del hogar: «opción 1, solo en el análisis»). Un pago que se repite cada varios meses (el seguro
 * de previsión, 832,26 € cada 12) hace que el mes en que cae parezca carísimo y los demás, baratos. Sin tocar los reales ni Cierre (el
 * real de un movimiento sigue entero en el mes de su fecha, que es lo que cuadra con el banco), este motor da además el **coste mensual
 * con los pagos repartidos**: lo gastado en el mes, menos los pagos «cada N meses» que han caído en él, más la parte de un mes de todos
 * esos pagos (importe ÷ N), caigan o no ese mes. Es una vista: no escribe nada.
 *
 * Qué cuenta como pago «cada N meses»: lo que el hogar ha marcado así en la ficha de un movimiento («¿Cada cuánto?», N ≥ 2), el mismo
 * dato que ya usa el Mapa de pagos. Sin ninguno marcado, no hay nada que repartir y el motor lo dice (no inventa periodicidades).
 * Reglas de honestidad: un pago del mes solo se descuenta si está dentro del gasto real (tiene partida); dato ausente no es cero.
 * Motor puro: sin DOM, red ni almacenamiento.
 */
(function attachCanonicalCosteMensual(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalCosteMensual = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalCosteMensualFactory() {
  "use strict";

  const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const finite = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));

  /**
   * @param {{ real?: number|null, pagos?: Array<{ id: string, label: string, importe: number, cadaMeses: number, enEsteMes?: number }> }} params
   *   `real`: lo gastado en el mes (con partida). `pagos`: cada pago «cada N meses» con su último importe y, en `enEsteMes`, lo que de él ha
   *   caído este mes dentro del real (0 si no cayó o no tiene partida).
   * @returns {{ ok: boolean, motivo?: string, real?: number, quitado?: number, sumado?: number, mensual?: number, detalle?: Array<object> }}
   */
  function costeMensual({ real = null, pagos = [] } = {}) {
    if (!finite(real)) return { ok: false, motivo: "sin-real" };
    const validos = (Array.isArray(pagos) ? pagos : [])
      .map((p) => ({ id: String(p?.id || ""), label: String(p?.label || "Pago"), importe: Math.abs(Number(p?.importe)), cadaMeses: Math.round(Number(p?.cadaMeses)), enEsteMes: Math.abs(Number(p?.enEsteMes) || 0) }))
      .filter((p) => p.importe > 0 && p.cadaMeses >= 2);
    if (!validos.length) return { ok: false, motivo: "sin-pagos" };
    const detalle = validos.map((p) => ({ ...p, porMes: round2(p.importe / p.cadaMeses), enEsteMes: round2(p.enEsteMes) }));
    const quitado = round2(detalle.reduce((s, p) => s + p.enEsteMes, 0));
    const sumado = round2(detalle.reduce((s, p) => s + p.porMes, 0));
    const r = round2(Number(real));
    return { ok: true, real: r, quitado, sumado, mensual: round2(r - quitado + sumado), detalle };
  }

  /** La frase, con las cifras ya formateadas por quien llama (`euros`). */
  function frase(res, { euros = (v) => `${v} €` } = {}) {
    if (!res?.ok) return "";
    const cayeron = res.detalle.filter((p) => p.enEsteMes > 0);
    const base = `Coste mensual con los pagos repartidos: ${euros(res.mensual)}`;
    const porque = cayeron.length
      ? ` (gastado ${euros(res.real)}; ${cayeron.map((p) => `«${p.label}», ${euros(p.importe)} cada ${p.cadaMeses} meses, cuenta ${euros(p.porMes)}`).join("; ")})`
      : ` (gastado ${euros(res.real)}, más la parte de un mes de ${res.detalle.length === 1 ? "un pago" : `${res.detalle.length} pagos`} que no han caído este mes)`;
    return `${base}${porque}.`;
  }

  return { costeMensual, frase };
});
