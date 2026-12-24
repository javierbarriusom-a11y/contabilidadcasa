/**
 * canonical-forecast-contrast.js
 *
 * N55 (3/12/2026, docs/PREVISION_FIABLE_2026-12-03.md) · «¿Me fío de la previsión?». Lo previsto frente a lo que dicen los extractos,
 * partida a partida. Motor puro: ni DOM, ni almacenamiento, ni reloj. Solo MIDE; no cambia ninguna cifra de la previsión.
 *
 * Por qué hace falta: la previsión es «plan primero». Los importes de los meses futuros salen de la hoja del plan y las fechas de los
 * cobros, de reglas fijas (`canonical-timing.js`). Los extractos escriben el real del mes en que caen y nada más, así que el hogar importa
 * y «siempre salen los mismos importes». Esto le enseña dónde se aparta el plan de lo real y en qué dirección.
 *
 * Reglas:
 *   · Se compara plan contra extracto EN LOS MISMOS MESES completos (el error del plan), nunca el extracto contra el mes que viene: así una
 *     paga extra de diciembre, que no está en septiembre-noviembre, no se marca como error.
 *   · Un mes sin movimiento de una partida cuenta como 0 € (si el plan lo cuenta y no llega, eso es justo lo que hay que ver).
 *   · Importe: desviado si la diferencia entre el mes TÍPICO previsto y el mes TÍPICO real (la mediana de los meses, D-N76) pasa de
 *     MIN_EUR y de MIN_PCT de lo mayor de los dos. Con la media, una extra de dos veces al año clasificada en la misma partida (la de
 *     impuestos del local) se repartía en todos los meses y «Ajustar 12 meses» la sumaba a cada uno (6/12/2026).
 *   · «Ajustar 12 meses» (N56) mira lo previsto DE AQUÍ EN ADELANTE (`row.future`), no el plan de los meses pasados: lleva el mes típico
 *     de los próximos 12 al mes típico real. Después de aplicarlo, la diferencia es 0 y no se puede sumar dos veces. Sin historia real en
 *     la mayoría de los meses (una partida de extras, de dos meses al año) no propone nada: nunca borra una extra.
 *   · Día: con al menos MIN_MONTHS meses observados. Un cobro contado ANTES del primer día en que ha llegado es «optimista» (cuenta dinero
 *     que aún no hay); contado el día más tardío observado o después, «prudente». En un cargo es al revés.
 *   · Dirección del importe: un cobro con menos real que previsto, o un cargo con más, es «optimista».
 */
(function attachCanonicalForecastContrast(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalForecastContrast = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalForecastContrastFactory() {
  "use strict";

  const SCHEMA_ID = "finance-forecast-contrast/v1";
  const DEFAULTS = Object.freeze({ MIN_EUR: 20, MIN_PCT: 0.05, MIN_MONTHS: 2, MAX_MONTHS: 3, MIN_COLA: 3 });

  function num(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function round2(value) {
    return Math.round((num(value) + Number.EPSILON) * 100) / 100;
  }

  function median(values) {
    const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
    if (!sorted.length) return null;
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function monthOk(key) {
    return /^\d{4}-\d{2}$/.test(String(key || ""));
  }

  function dayVerdict(kind, day, earliest, latest) {
    if (!Number.isInteger(day) || !Number.isInteger(earliest) || !Number.isInteger(latest)) return null;
    if (kind === "income") {
      if (day < earliest) return { verdict: "optimista", days: earliest - day };
      if (day >= latest) return { verdict: "prudente", days: day - latest };
      return { verdict: "dentro", days: 0 };
    }
    if (day > latest) return { verdict: "optimista", days: day - latest };
    if (day <= earliest) return { verdict: "prudente", days: earliest - day };
    return { verdict: "dentro", days: 0 };
  }

  function amountVerdict(kind, plannedTypical, observedTypical, monthsObserved, options) {
    const gap = round2(observedTypical - plannedTypical);
    if (!monthsObserved && plannedTypical > 0) return { verdict: "no-aparece", gap, direction: kind === "income" ? "optimista" : "prudente" };
    if (plannedTypical <= 0 && observedTypical > 0) return { verdict: "fuera-del-plan", gap, direction: kind === "income" ? "prudente" : "optimista" };
    const limit = Math.max(options.MIN_EUR, options.MIN_PCT * Math.max(plannedTypical, observedTypical));
    if (Math.abs(gap) < limit) return { verdict: "cuadra", gap, direction: null };
    const optimistic = kind === "income" ? gap < 0 : gap > 0;
    return { verdict: "desviado", gap, direction: optimistic ? "optimista" : "prudente" };
  }

  /**
   * @param {{
   *   months?: string[],
   *   nextMonthKey?: string,
   *   rows?: Array<{ key: string, label: string, kind: "income"|"expense", planned?: Record<string, number>, future?: number[],
   *     futuro?: Array<{ key: string, value: number, retirada?: boolean }>, terminado?: string, cubierta?: boolean,
   *     next?: { amount?: number, day?: number, source?: string, confidence?: string } }>,
   *   observed?: Array<{ key: string, monthKey: string, amount: number, day?: number }>,
   *   unmapped?: { income?: number, expense?: number, count?: number },
   * }} input
   * @param {Partial<typeof DEFAULTS>} [opts]
   */
  /**
   * N56 con la mediana (D-N76): cuánto sumar a cada uno de los próximos meses para que el mes típico previsto sea el mes típico real.
   * `future`: lo previsto en cada uno de los próximos meses (solo cuentan los que tienen previsto). Null si no hay nada que ajustar.
   */
  function ajusteFuturo(observedTypical, future, observedMonths, opts = {}) {
    const options = { ...DEFAULTS, ...opts };
    const previstos = (Array.isArray(future) ? future : []).map((value) => Math.abs(num(value))).filter((value) => value > 0);
    const real = Math.abs(num(observedTypical));
    if (!previstos.length || !(real > 0) || observedMonths < options.MIN_MONTHS) return null;
    const futuroTipico = round2(median(previstos));
    const delta = round2(real - futuroTipico);
    const limit = Math.max(options.MIN_EUR, options.MIN_PCT * Math.max(futuroTipico, real));
    return Math.abs(delta) < limit ? null : { futuroTipico, real: round2(real), delta };
  }

  // PV-9 (docs/PV9_DIAGNOSTICO_RECURRENTES.md): lo que sigue llegando y el plan deja a cero hasta el final de los próximos meses.
  function dejaDeContar({ observedTypical, observedMonths, months, futuro, terminado }, opts = {}) {
    const options = { ...DEFAULTS, ...opts };
    const lista = Array.isArray(futuro) ? futuro : [];
    const ultimo = months[months.length - 1];
    if (!(num(observedTypical) > 0) || observedMonths.length < options.MIN_MONTHS || !observedMonths.includes(ultimo)) return null;
    let i = lista.length;
    while (i > 0 && !(Math.abs(num(lista[i - 1].value)) > 0)) i -= 1;
    const cola = lista.slice(i);
    if (cola.length < options.MIN_COLA || cola[0].retirada) return null;
    return { desde: cola[0].key, hasta: cola[cola.length - 1].key, ya: i === 0, terminado: monthOk(terminado) && terminado >= ultimo };
  }

  function contrast(input = {}, opts = {}) {
    const options = { ...DEFAULTS, ...opts };
    const months = [...new Set((Array.isArray(input.months) ? input.months : []).filter(monthOk))].sort().slice(-options.MAX_MONTHS);
    const gate = { ok: months.length >= options.MIN_MONTHS, months: months.length, minMonths: options.MIN_MONTHS };
    const monthSet = new Set(months);
    // Por partida y mes: la suma y el día del movimiento mayor (el que «es» el cobro o el cargo de ese mes).
    const byKey = new Map();
    (Array.isArray(input.observed) ? input.observed : []).forEach((item) => {
      if (!item || !monthSet.has(item.monthKey)) return;
      const amount = Math.abs(num(item.amount));
      if (!amount) return;
      if (!byKey.has(item.key)) byKey.set(item.key, new Map());
      const perMonth = byKey.get(item.key);
      const current = perMonth.get(item.monthKey) || { amount: 0, top: 0, day: null };
      current.amount += amount;
      if (amount > current.top && Number.isInteger(item.day)) {
        current.top = amount;
        current.day = item.day;
      }
      perMonth.set(item.monthKey, current);
    });

    const rows = (Array.isArray(input.rows) ? input.rows : []).map((row) => {
      const kind = row.kind === "income" ? "income" : "expense";
      const perMonth = byKey.get(row.key) || new Map();
      const plannedAvg = months.length ? round2(months.reduce((sum, month) => sum + Math.abs(num(row.planned?.[month])), 0) / months.length) : 0;
      const observedAvg = months.length ? round2(months.reduce((sum, month) => sum + (perMonth.get(month)?.amount || 0), 0) / months.length) : 0;
      const observedMonths = months.filter((month) => perMonth.has(month));
      // El mes típico (D-N76): la mediana de los meses comparados; un mes sin movimiento cuenta como 0 €.
      const plannedTypical = months.length ? round2(median(months.map((month) => Math.abs(num(row.planned?.[month])))) || 0) : 0;
      const observedTypical = months.length ? round2(median(months.map((month) => perMonth.get(month)?.amount || 0)) || 0) : 0;
      const days = observedMonths.map((month) => perMonth.get(month).day).filter((day) => Number.isInteger(day));
      const amountInfo = amountVerdict(kind, plannedTypical, observedTypical, observedMonths.length, options);
      const ajuste = gate.ok ? ajusteFuturo(observedTypical, row.future, observedMonths.length, options) : null;
      const deja = gate.ok ? dejaDeContar({ observedTypical, observedMonths, months, futuro: row.futuro, terminado: row.terminado }, options) : null;
      const next = row.next || {};
      const nextDay = Number.isInteger(next.day) ? next.day : null;
      const dayInfo = days.length >= options.MIN_MONTHS && nextDay !== null && num(next.amount) > 0 ? dayVerdict(kind, nextDay, Math.min(...days), Math.max(...days)) : null;
      // El plan no lo contaba en esos meses, pero de aquí en adelante ya está bien: lo cuenta en la mayoría, o el hogar dijo que ha terminado.
      const previstos = (Array.isArray(row.future) ? row.future : []).map((value) => Math.abs(num(value)) > 0);
      const resuelto = amountInfo.verdict === "fuera-del-plan" && !ajuste && (deja ? deja.terminado : row.cubierta || previstos.filter(Boolean).length * 2 > previstos.length);
      const revisar = gate.ok && ((amountInfo.verdict !== "cuadra" && !resuelto) || dayInfo?.verdict === "optimista" || Boolean(ajuste) || Boolean(deja && !deja.terminado));
      return {
        key: row.key,
        label: String(row.label || row.key || ""),
        kind,
        plannedAvg,
        observedAvg,
        plannedTypical,
        observedTypical,
        observedMonths: observedMonths.length,
        typicalAmount: round2(median(observedMonths.map((month) => perMonth.get(month).amount)) || 0),
        amount: amountInfo,
        ajuste,
        deja,
        resuelto,
        cubierta: Boolean(row.cubierta),
        days: days.length ? { earliest: Math.min(...days), latest: Math.max(...days), typical: median(days) } : null,
        next: { amount: round2(Math.abs(num(next.amount))), day: nextDay, source: String(next.source || ""), confidence: String(next.confidence || "") },
        day: dayInfo,
        revisar,
        // Lo que pesa: la desviación de importe al mes, y un cobro contado antes de llegar pesa todo su importe (la caja de esos días).
        peso: round2(Math.max(Math.abs(amountInfo.gap), Math.abs(ajuste?.delta || 0), deja && !deja.terminado ? observedTypical : 0) + (dayInfo?.verdict === "optimista" ? Math.abs(num(next.amount)) : 0)),
      };
    }).filter((row) => row.plannedAvg > 0 || row.observedAvg > 0 || row.next.amount > 0);

    rows.sort((a, b) => Number(b.revisar) - Number(a.revisar) || b.peso - a.peso || a.label.localeCompare(b.label, "es"));

    const sumGap = (kind) => round2(rows.filter((row) => row.kind === kind && row.amount.verdict !== "cuadra" && !row.resuelto).reduce((sum, row) => sum + row.amount.gap, 0));
    const ingresos = sumGap("income");
    const gastos = sumGap("expense");
    const mapped = rows.reduce((sum, row) => sum + row.observedAvg * months.length, 0);
    const sinPartida = Math.abs(num(input.unmapped?.income)) + Math.abs(num(input.unmapped?.expense));
    return {
      schemaId: SCHEMA_ID,
      months,
      nextMonthKey: String(input.nextMonthKey || ""),
      gate,
      rows,
      summary: {
        revisar: rows.filter((row) => row.revisar).length,
        cuadran: rows.filter((row) => !row.revisar).length,
        optimistas: rows.filter((row) => row.revisar && ((row.amount.direction === "optimista" && !row.resuelto) || row.day?.verdict === "optimista" || (row.kind === "expense" && row.deja && !row.deja.terminado))).length,
        // Lo real menos lo previsto, al mes: en los cobros (negativo = entra menos de lo que el plan cuenta) y en los cargos (positivo = sale más).
        desvioIngresosMes: ingresos,
        desvioGastosMes: gastos,
        // Efecto en la caja de cada mes: positivo, la realidad deja más de lo que el plan cuenta.
        efectoCajaMes: round2(ingresos - gastos),
      },
      unmapped: {
        euros: round2(sinPartida),
        count: Math.max(0, Math.round(num(input.unmapped?.count))),
        share: mapped + sinPartida > 0 ? round2(sinPartida / (mapped + sinPartida)) : 0,
      },
    };
  }

  /**
   * N57 (D-N70 b, 3/12/2026): el día de un cobro aprendido de los extractos. Por mes, el día del movimiento mayor; con al menos
   * MIN_MONTHS de los últimos MAX_MONTHS meses completos, el MÁS TARDÍO (prudencia: nunca se adelanta un cobro a su día más temprano).
   * @param {Array<{ monthKey: string, amount: number, day?: number }>} observations
   * @param {string[]} months
   */
  function learnedDay(observations = [], months = [], opts = {}) {
    const options = { ...DEFAULTS, ...opts };
    const window = [...new Set((Array.isArray(months) ? months : []).filter(monthOk))].sort().slice(-options.MAX_MONTHS);
    const top = new Map();
    (Array.isArray(observations) ? observations : []).forEach((item) => {
      if (!item || !window.includes(item.monthKey) || !Number.isInteger(item.day) || item.day < 1 || item.day > 31) return;
      const amount = Math.abs(num(item.amount));
      const current = top.get(item.monthKey);
      if (amount > 0 && (!current || amount > current.amount)) top.set(item.monthKey, { amount, day: item.day });
    });
    const days = [...top.values()].map((item) => item.day);
    if (days.length < options.MIN_MONTHS) return null;
    return { day: Math.max(...days), earliest: Math.min(...days), months: days.length };
  }

  /**
   * N59 (D-N71, 4/12/2026) · «Qué ha movido este extracto». Al confirmar una importación: cuánto se ha movido la previsión (el punto
   * más bajo de los próximos días y el saldo al final del horizonte, antes y después) y, movimiento a movimiento, por qué lo importado
   * mueve o no lo que viene. Un extracto solo escribe el real del mes en que cae: lo que no tiene partida no cuenta, un mes pasado
   * completa su real y un mes firmado no cambia. Lo que sí mueve el futuro: el saldo de partida del extracto y los días de cobro
   * aprendidos (N57). Los importes de los meses que vienen salen del plan (se acercan a lo real con «Ajustar 12 meses», N56).
   * @param {{
   *   before?: { low?: number, lowDate?: string, end?: number } | null,
   *   after?: { low?: number, lowDate?: string, end?: number } | null,
   *   movements?: Array<{ monthKey: string, amount: number, mapped?: boolean, closed?: boolean }>,
   *   currentMonth?: string,
   *   balance?: boolean,
   *   learnedBefore?: Record<string, number>,
   *   learnedAfter?: Record<string, number>,
   * }} input
   */
  function importEffect(input = {}, opts = {}) {
    const minEur = Number.isFinite(opts.MIN_EUR) ? opts.MIN_EUR : 1;
    const before = input.before || null;
    const after = input.after || null;
    const delta = (key) => (before && after && Number.isFinite(Number(before[key])) && Number.isFinite(Number(after[key])) ? round2(num(after[key]) - num(before[key])) : null);
    const lowDelta = delta("low");
    const endDelta = delta("end");
    const current = monthOk(input.currentMonth) ? input.currentMonth : "";
    const bucket = () => ({ count: 0, euros: 0 });
    const counts = { sinPartida: bucket(), firmado: bucket(), pasado: bucket(), enCurso: bucket(), futuro: bucket() };
    (Array.isArray(input.movements) ? input.movements : []).forEach((item) => {
      if (!item || !monthOk(item.monthKey)) return;
      const id = !item.mapped ? "sinPartida" : item.closed ? "firmado" : current && item.monthKey < current ? "pasado" : item.monthKey === current ? "enCurso" : "futuro";
      counts[id].count += 1;
      counts[id].euros = round2(counts[id].euros + Math.abs(num(item.amount)));
    });
    const learnedBefore = input.learnedBefore || {};
    const learnedAfter = input.learnedAfter || {};
    const fechas = Object.keys(learnedAfter).filter((key) => learnedBefore[key] !== learnedAfter[key])
      .map((key) => ({ key, from: Number.isInteger(learnedBefore[key]) ? learnedBefore[key] : null, to: learnedAfter[key] }))
      .sort((a, b) => a.key.localeCompare(b.key));
    const moved = [lowDelta, endDelta].some((value) => value !== null && Math.abs(value) >= minEur);
    const total = Object.values(counts).reduce((sum, item) => sum + item.count, 0);
    return {
      schemaId: `${SCHEMA_ID}#import-effect`,
      measured: lowDelta !== null,
      moved,
      lowDelta,
      endDelta,
      after: after ? { low: round2(num(after.low)), lowDate: String(after.lowDate || ""), end: round2(num(after.end)) } : null,
      counts,
      total,
      saldo: Boolean(input.balance),
      fechas,
      // Movimientos que no pueden mover lo que viene (todo lo importado salvo el mes en curso, que cuenta como su real).
      sinEfecto: counts.sinPartida.count + counts.firmado.count + counts.pasado.count,
    };
  }

  return { SCHEMA_ID, DEFAULTS, contrast, ajusteFuturo, median, dayVerdict, learnedDay, importEffect };
});
