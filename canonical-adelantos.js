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

  /**
   * D-N65 (29/11/2026) · la previsión cuenta lo que os deben. Solo los pendientes con fecha esperada desde el día de los saldos
   * (`desde`): esos entran como un cobro ese día. No se cuentan, y se dice por qué: los que no tienen fecha (no hay día en el que
   * ponerlos), los vencidos (su fecha ya pasó y no han llegado: contarlos sería suponer que llegarán) y los que ya tienen una
   * devolución candidata en el banco hasta `desde` (ese dinero ya está en el saldo: contarlo otra vez lo duplicaría).
   * @param {{ adelantos: Record<string, any> }} store
   * @param {{ desde?: string, ingresos?: Array<{ id: string, fecha: string, importe: number }> }} [params]
   */
  function paraPrevision(store, { desde = "", ingresos = [] } = {}) {
    const llegados = new Set(candidatos(store, (ingresos || []).filter((m) => m && isDay(m.fecha) && (!isDay(desde) || m.fecha <= desde))).map((p) => p.adelantoId));
    const out = { contados: [], sinFecha: [], vencidos: [], yaLlegados: [] };
    Object.entries(store.adelantos).forEach(([id, a]) => {
      if (a.estado !== "pendiente") return;
      const item = { id, importe: a.importe, quien: a.quien, fecha: a.fecha };
      if (llegados.has(id)) out.yaLlegados.push(item);
      else if (!a.fecha) out.sinFecha.push(item);
      else if (isDay(desde) && a.fecha < desde) out.vencidos.push(item);
      else out.contados.push(item);
    });
    out.contados.sort((x, y) => x.fecha.localeCompare(y.fecha));
    const suma = (list) => round2(list.reduce((s, a) => s + a.importe, 0));
    return { ...out, total: suma(out.contados), noContado: suma([...out.sinFecha, ...out.vencidos, ...out.yaLlegados]) };
  }

  /**
   * Mete los contados en los meses de entrada del motor como un ingreso con día. Dos cuidados para que el cobro llegue entero y en su
   * día sin mover nada más:
   *   - el motor mensual multiplica el ingreso por la política (factor e ingreso creciente): `factor(i)` es ese multiplicador del mes
   *     i, y lo que se suma al ingreso base es X / factor, para que la fila del mes lleve justo X de más;
   *   - el motor diario reparte el ingreso del mes entre sus `incomeEvents` en proporción a sus importes: el peso del cobro se escala a
   *     la suma de los eventos que ya hay (w = X · S / (I · factor)). Sin eventos, el ingreso de siempre va el día 8 (el que pone el
   *     motor diario por defecto).
   * Devuelve meses nuevos; los de entrada no se tocan.
   * @param {Array<any>} months
   * @param {Array<{ id: string, importe: number, quien?: string, fecha: string }>} contados
   * @param {(index: number) => number} [factor]
   */
  function enMeses(months, contados = [], factor = () => 1) {
    if (!Array.isArray(months) || !contados.length) return months;
    const porMes = new Map();
    contados.forEach((a) => { const k = a.fecha.slice(0, 7); porMes.set(k, [...(porMes.get(k) || []), a]); });
    return months.map((month, index) => {
      const lista = porMes.get(month?.monthKey);
      if (!lista) return month;
      const f = Number(factor(index)) > 0 ? Number(factor(index)) : 1;
      const extra = round2(lista.reduce((s, a) => s + a.importe, 0));
      const ingreso = Number(month.income) || 0;
      const fila = ingreso * f; // el ingreso del mes tal como lo pone el motor mensual
      const eventos = (month.incomeEvents || []).filter((e) => Math.abs(Number(e?.amount) || 0) >= 0.005);
      const suma = eventos.reduce((s, e) => s + Math.abs(Number(e.amount)), 0);
      let base = [];
      let pesoBase = 0;
      if (fila > 0 && suma > 0) { base = (month.incomeEvents || []).slice(); pesoBase = suma; }
      else if (fila > 0) { base = [{ concept: "Ingresos del mes", amount: round2(fila), day: 8, date: `${month.monthKey}-08`, source: "planificación mensual", confidence: "estimated", role: "" }]; pesoBase = fila; }
      const escala = fila > 0 ? pesoBase / fila : 1;
      const cobros = lista.map((a) => ({
        concept: `Os devuelven${a.quien ? ` (${a.quien})` : ""}`,
        amount: a.importe * escala,
        day: Number(a.fecha.slice(8, 10)),
        date: a.fecha,
        source: "lo que os deben",
        confidence: "estimated",
        role: "",
      }));
      return { ...month, income: ingreso + extra / f, adelantos: extra, incomeEvents: [...base, ...cobros] };
    });
  }

  return { VENTANA_DIAS, TOLERANCIA_PCT, VENCIDO_DIAS, normalizar, marcar, descuento, esCobro, candidatos, resumen, paraPrevision, enMeses };
});
