/**
 * canonical-adelantos.js
 *
 * N8 (29/11/2026, D-N62; D-N64: «también en reales y Cierre») · «Lo que os deben»: gastos adelantados y reembolsos. La consulta que
 * reembolsa el seguro, la parte de la cena que alguien devolverá por Bizum: hasta ahora el cargo inflaba el gasto real de su partida y
 * la devolución entraba como un ingreso suelto. Un adelanto marca qué parte de un gasto se espera recuperar, de quién y cuándo:
 *   - esa parte sale del gasto real de su partida mientras se espera y cuando se cobra (no era gasto del hogar);
 *   - la devolución, emparejada con su adelanto, no es ingreso ni pide partida (como un traspaso entre cuentas propias);
 *   - «Ya no lo esperamos» la devuelve al gasto (lo que no se cobra sí fue gasto).
 * Emparejar: una devolución candidata es un ingreso de importe igual o parecido (±5 %, mínimo 1 €) entre el día del adelanto y 60 días
 * después de su fecha esperada (o del adelanto, sin fecha). Se propone; el hogar confirma.
 * Motor puro: sin DOM, red, almacenamiento ni reloj.
 */
(function attachCanonicalAdelantos(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalAdelantos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalAdelantosFactory() {
  "use strict";

  const VENTANA_DIAS = 60;
  const TOLERANCIA_PCT = 5;
  const TOLERANCIA_EUR = 1;
  const VENCIDO_DIAS = 30;
  const ESTADOS = ["pendiente", "cobrado", "perdido"];
  const round2 = (value) => Math.round(Number(value) * 100) / 100;
  const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
  const dias = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
  const masDias = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

  /**
   * Lo guardado, limpio: { adelantos: { [movId]: { importe, quien, fecha, estado, cobroId, gasto, dia } } }.
   * @param {any} raw
   * @returns {{ adelantos: Record<string, any> }}
   */
  function normalizar(raw) {
    const src = raw && typeof raw === "object" && raw.adelantos && typeof raw.adelantos === "object" ? raw.adelantos : {};
    const adelantos = {};
    Object.entries(src).forEach(([id, a]) => {
      if (!a || !(Number(a.importe) > 0)) return;
      adelantos[id] = {
        importe: round2(Number(a.importe)),
        quien: String(a.quien || "").trim().slice(0, 60),
        fecha: isDay(a.fecha) ? a.fecha : "",
        estado: ESTADOS.includes(a.estado) ? a.estado : "pendiente",
        cobroId: a.estado === "cobrado" && a.cobroId ? String(a.cobroId) : "",
        gasto: round2(Math.abs(Number(a.gasto) || 0)),
        dia: isDay(a.dia) ? a.dia : "",
      };
    });
    return { adelantos };
  }

  /**
   * Valida lo que el hogar escribe: { ok, adelanto?, error? }. `gasto` es el importe del movimiento.
   * @param {{ importe?: number|string|null, quien?: string, fecha?: string, gasto?: number, dia?: string }} [params]
   */
  function marcar({ importe, quien, fecha, gasto, dia } = {}) {
    const total = Math.abs(Number(gasto) || 0);
    const parte = importe === "" || importe === null || importe === undefined ? total : Number(importe);
    if (!(total > 0)) return { ok: false, error: "Solo se puede adelantar un gasto." };
    if (!Number.isFinite(parte) || parte <= 0) return { ok: false, error: "Escribe cuánto os devuelven, por ejemplo 45 o 45,50." };
    if (parte > total + 0.005) return { ok: false, error: `No os pueden devolver más de lo que se pagó (${String(total).replace(".", ",")} €).` };
    if (fecha && !isDay(fecha)) return { ok: false, error: "La fecha no es válida." };
    return { ok: true, adelanto: { importe: round2(parte), quien: String(quien || "").trim().slice(0, 60), fecha: fecha || "", estado: "pendiente", cobroId: "", gasto: round2(total), dia: isDay(dia) ? dia : "" } };
  }

  /** Lo que sale del gasto real de un movimiento: la parte adelantada mientras se espera o ya cobrada; 0 si se dio por perdida. */
  /** @param {{ adelantos: Record<string, any> }} store @param {string} movId */
  function descuento(store, movId) {
    const a = store.adelantos[movId];
    return a && a.estado !== "perdido" ? a.importe : 0;
  }

  /** ¿Es este ingreso la devolución emparejada de algún adelanto? */
  /** @param {{ adelantos: Record<string, any> }} store @param {string} movId */
  function esCobro(store, movId) {
    return Object.values(store.adelantos).some((a) => a.estado === "cobrado" && a.cobroId === movId);
  }

  /**
   * Devoluciones candidatas para cada adelanto pendiente.
   * @param {{ adelantos: Record<string, any> }} store
   * @param {Array<{ id: string, fecha: string, importe: number, concepto?: string }>} ingresos movimientos con importe positivo
   */
  function candidatos(store, ingresos = []) {
    const usados = new Set(Object.values(store.adelantos).map((a) => a.cobroId).filter(Boolean));
    const out = [];
    Object.entries(store.adelantos).forEach(([movId, a]) => {
      if (a.estado !== "pendiente" || !a.dia) return;
      const hasta = masDias(a.fecha && a.fecha > a.dia ? a.fecha : a.dia, VENTANA_DIAS);
      const tol = Math.max(TOLERANCIA_EUR, (a.importe * TOLERANCIA_PCT) / 100);
      const posibles = ingresos
        .filter((m) => m && !usados.has(m.id) && Number(m.importe) > 0 && isDay(m.fecha) && m.fecha >= a.dia && m.fecha <= hasta && Math.abs(Number(m.importe) - a.importe) <= tol)
        .sort((x, y) => Math.abs(x.importe - a.importe) - Math.abs(y.importe - a.importe) || x.fecha.localeCompare(y.fecha));
      if (posibles.length) out.push({ adelantoId: movId, adelanto: a, cobro: posibles[0] });
    });
    return out;
  }

  /** «Os deben X € (n)», con los que pasan de 30 días de su fecha (o del adelanto, sin fecha). */
  /** @param {{ adelantos: Record<string, any> }} store @param {string} [hoy] */
  function resumen(store, hoy = "") {
    const pendientes = Object.entries(store.adelantos).filter(([, a]) => a.estado === "pendiente").map(([id, a]) => {
      const ref = a.fecha || a.dia;
      return { id, ...a, vencido: isDay(hoy) && isDay(ref) && dias(ref, hoy) > VENCIDO_DIAS };
    });
    return {
      total: round2(pendientes.reduce((s, a) => s + a.importe, 0)),
      n: pendientes.length,
      vencidos: pendientes.filter((a) => a.vencido).length,
      pendientes: pendientes.sort((x, y) => (x.fecha || x.dia).localeCompare(y.fecha || y.dia)),
    };
  }

  return { VENTANA_DIAS, TOLERANCIA_PCT, VENCIDO_DIAS, normalizar, marcar, descuento, esCobro, candidatos, resumen };
});
