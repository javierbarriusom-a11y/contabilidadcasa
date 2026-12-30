/**
 * canonical-forecast-contract.js
 *
 * FX-01 (BACKLOG_NOVIEMBRE_OLEADA_1.md §5.1, docs/PROPUESTA_OCTAVA_AUDITORIA_2026-11-05.md §5): el contrato de las cifras de
 * previsión. Cada cifra que la app enseña sobre el futuro se declara aquí una vez (qué mide, en qué unidad, de qué motor sale y
 * con qué precisión se enseña), para que la misma etiqueta dé el mismo valor en todas las pantallas. Motor puro, sin DOM ni estado.
 *
 * Primera entrega (S0, 6/11/2026):
 * - FX-02 · el punto más bajo sale del motor diario (el mismo que usa Hoy), solo desde hoy y con su fecha real; más allá de 90 días
 *   se dice el mes, sin día. Antes, Previsión lo sacaba del motor mensual con la fecha fija en el día 1 del mes, así que el 5/11
 *   anunciaba una caída «el 01 nov», ya pasada, y unos 4.500 € por debajo de lo que decía el motor diario (demo).
 * - FX-04 · la precisión depende de lo lejos que esté la fecha: a la decena hasta 30 días, a la centena hasta un año, al millar
 *   después. Nunca céntimos en una previsión.
 * - FX-30 · el lenguaje de la incertidumbre, en palabras de hogar (TERMS).
 * - DEC-30 (21/11/2026) · la semana que viene en una frase (weekAhead): lo que sale y lo que entra en los próximos 7 días y el día
 *   más justo, de las mismas filas del motor diario. Lectura, no previsión nueva.
 */

(function attachCanonicalForecastContract(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalForecastContract = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalForecastContractFactory() {
  "use strict";

  const SCHEMA_ID = "finance-canonical-forecast-contract/v1";
  /** Hasta aquí el punto más bajo lleva día; más allá, solo el mes (FX-02). */
  const DAY_PRECISION_DAYS = 90;

  /** Cada cifra de previsión, una vez. `label` es la etiqueta única que la enseña en cualquier pantalla. */
  const METRICS = Object.freeze([
    Object.freeze({ id: "saldo-previsto", label: "Saldo previsto", unit: "€", engine: "diario", definition: "Liquidez total prevista al acabar el día." }),
    Object.freeze({ id: "margen-suelo", label: "Margen sobre el suelo", unit: "€", engine: "diario", definition: "Saldo previsto menos el suelo de liquidez." }),
    Object.freeze({ id: "disponible-hasta-cobrar", label: "Disponible hasta cobrar", unit: "€", engine: "diario", definition: "El menor margen sobre el suelo entre hoy y el próximo cobro." }),
    Object.freeze({ id: "punto-mas-bajo", label: "Punto más bajo", unit: "€ y fecha", engine: "diario", definition: "El menor saldo previsto desde hoy hasta el final del horizonte, con su fecha (con día hasta 90 días; después, el mes)." }),
    Object.freeze({ id: "semana-que-viene", label: "Los próximos 7 días", unit: "€ y día", engine: "diario", definition: "Lo que sale y lo que entra en la liquidez de hoy a dentro de 6 días (los traspasos entre cuentas propias no cuentan), y el día de saldo previsto más bajo de esos 7." }),
    Object.freeze({ id: "colchon-meses", label: "Colchón", unit: "meses", engine: "diario y mensual", definition: "La liquidez que queda por encima de la reserva protegida, dividida entre lo que se paga cada mes (gasto corriente más cuotas de deuda, media de los 12 primeros meses). Es la única medida de colchón de la app (N118, 10/12/2026)." }),
  ]);

  /** FX-30: las palabras de la incertidumbre. Lo técnico (percentiles, trayectorias) va en «¿Cómo se calcula?». */
  const TERMS = Object.freeze({
    range: "Rango probable",
    rangeHint: "8 de cada 10 casos",
    central: "Lo más probable",
    worst: "Peor caso razonable",
    plan: "Según el plan",
  });

  const number = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
  const isIsoDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

  function daysBetween(fromIso, toIso) {
    if (!isIsoDate(fromIso) || !isIsoDate(toIso)) return 0;
    const from = Date.UTC(Number(fromIso.slice(0, 4)), Number(fromIso.slice(5, 7)) - 1, Number(fromIso.slice(8, 10)));
    const to = Date.UTC(Number(toIso.slice(0, 4)), Number(toIso.slice(5, 7)) - 1, Number(toIso.slice(8, 10)));
    return Math.round((to - from) / 86400000);
  }

  /** FX-04: el paso de redondeo según lo lejos que esté la fecha de la cifra (días desde hoy). */
  function roundingStep(daysAhead) {
    const days = Math.max(0, number(daysAhead));
    if (days < 30) return 10;
    if (days <= 365) return 100;
    return 1000;
  }

  /** FX-04: la cifra redondeada a su paso. Nunca devuelve céntimos; −0 pasa a 0. */
  function roundForHorizon(value, daysAhead) {
    const step = roundingStep(daysAhead);
    const rounded = Math.round(number(value) / step) * step;
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  /**
   * «Colchón» en meses (FX-01 `colchon-meses`; FX-20, 7/11/2026): la liquidez entre el gasto corriente medio de un mes, con una
   * décima. El gasto es el de los 12 primeros meses del plan (`escenarioMotorAverageCoreSpend`), el mismo de «Colchón más justo» y
   * de Escenarios: una sola fórmula. Sin gasto no hay nada que medir (null); en negativo, el colchón es negativo.
   */
  function cushionMonths(liquidity, monthlySpend) {
    const spend = number(monthlySpend);
    if (!(spend > 0) || !Number.isFinite(Number(liquidity)) || liquidity === null || liquidity === "") return null;
    const value = Math.round((number(liquidity) / spend) * 10) / 10;
    return Object.is(value, -0) ? 0 : value;
  }

  /**
   * N118 (10/12/2026) · UNA sola medida de «colchón» en toda la app: los meses de lo que se paga cada mes que cubre la liquidez QUE SOBRA
   * por encima de la reserva protegida (reserva operativa + los pagos del mes siguiente). Antes había tres: ahorro separado ÷ (gasto + cuotas)
   * en Hoy, liquidez ÷ gasto (sin cuotas) en Previsión, Análisis y Escenarios, y liquidez frente a reserva en euros en la Ruta de deuda.
   */

  /** Lo que se paga cada mes: gasto corriente + cuotas de deuda (`car` y `refi`), media de los 12 primeros meses de la serie. */
  function monthlyObligations(rows) {
    const sample = (Array.isArray(rows) ? rows : []).slice(0, 12);
    if (!sample.length) return 0;
    return sample.reduce((sum, row) => sum + number(row?.coreSpend) + number(row?.car) + number(row?.refi), 0) / sample.length;
  }

  /**
   * La reserva protegida al cerrar el mes `index`: la reserva operativa + los pagos del mes siguiente (sin mes siguiente, solo la reserva
   * operativa). Es la misma regla que `nextMonthReserve` de canonical-savings-agent.js (una prueba las compara).
   */
  function cushionReserveAt(rows, index, floor) {
    const base = Math.max(0, number(floor));
    const next = Array.isArray(rows) ? rows[index + 1] : null;
    if (!next) return base;
    return Math.round((base + Math.max(0, number(next.outflowsBeforeSaving))) * 100) / 100;
  }

  /** Los meses de colchón de una liquidez: (liquidez − reserva) ÷ lo que se paga al mes. Sin nada que pagar, null; bajo la reserva, negativo. */
  function cushionMonthsOverReserve(liquidity, reserve, obligations) {
    if (liquidity === null || liquidity === undefined || liquidity === "" || !Number.isFinite(Number(liquidity))) return null;
    return cushionMonths(number(liquidity) - number(reserve), obligations);
  }

  /** El colchón del mes `index` de una serie mensual (por defecto con su `totalLiquidity`). */
  function cushionMonthsAt(rows, index, floor, field = "totalLiquidity") {
    const row = Array.isArray(rows) ? rows[index] : null;
    if (!row) return null;
    return cushionMonthsOverReserve(row[field], cushionReserveAt(rows, index, floor), monthlyObligations(rows));
  }

  /** El colchón de una liquidez en una fecha (AAAA-MM-DD): la reserva es la del mes de esa fecha. Si el mes no está en la serie, usa solo la reserva operativa. */
  // N118: el colchón de hoy (liquidez de las dos cuentas sobre la reserva protegida), con la misma fórmula que el resto de la app.
  function cushionToday(rows, liquidity, floor, obligations) {
    const reserve = cushionReserveAt(rows, 0, floor);
    const months = cushionMonthsOverReserve(liquidity, reserve, obligations);
    return { liquidity, reserve, amount: Math.round((liquidity - reserve) * 100) / 100, months: months === null ? 0 : months, rows };
  }

  function cushionMonthsAtDate(rows, date, liquidity, floor) {
    const month = String(date || "").slice(0, 7);
    const index = (Array.isArray(rows) ? rows : []).findIndex((row) => String(row?.detailMonthKey || "") === month);
    return cushionMonthsOverReserve(liquidity, index >= 0 ? cushionReserveAt(rows, index, floor) : Math.max(0, number(floor)), monthlyObligations(rows));
  }

  /**
   * FX-04 para diferencias: dos cifras significativas (322 → 320, 26.907 → 27.000), nunca por debajo de la decena. La regla de
   * los niveles (millar más allá de un año) borraría una diferencia de unos cientos de euros, que sí importa.
   */
  function roundDifference(value) {
    const amount = number(value);
    if (amount === 0) return 0;
    const step = Math.max(10, 10 ** (Math.floor(Math.log10(Math.abs(amount))) - 1));
    const rounded = Math.round(amount / step) * step;
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  /** «Unos» delante cuando el redondeo ha quitado algo: así no parece exacta una cifra que no lo es. */
  function isApproximate(value, daysAhead) {
    return roundForHorizon(value, daysAhead) !== Math.round(number(value));
  }

  /**
   * FX-02: el punto más bajo de las filas del motor diario entre `from` y `to` (ambos incluidos, fechas ISO). Con empate, el
   * primer día. `rows` son las de canonicalDailyEngineRuns.active.rows: { date, monthKey, total }.
   * Devuelve null si no hay ninguna fila en el tramo.
   * @param {Array<{date: string, total: number}>} rows
   * @param {{from?: string, to?: string}} [range]
   */
  function lowPoint(rows, range = {}) {
    const row = lowRow(rows, range);
    return row ? { date: row.date, monthKey: row.date.slice(0, 7), value: Number(row.total) } : null;
  }

  /**
   * N161 (15/12/2026): LA reducción del mínimo. Devuelve la fila entera (no solo el valor) del día más bajo de un campo (`total` por
   * defecto; `checking` para la cuenta corriente), entre `from` y `to`, con el primer día en caso de empate. `lowPoint`, los avisos de
   * Hoy (canonical-forecast-alerts.js) y el suelo de la cuenta corriente (canonical-stress-scenarios.js) la usan: ya no hay tres reduce.
   * @param {Array<{date: string}>} rows
   * @param {{from?: string, to?: string, field?: string}} [range]
   */
  function lowRow(rows, { from, to, field = "total" } = {}) {
    let low = null;
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      if (!row || !isIsoDate(row.date) || !Number.isFinite(Number(row[field]))) return;
      if (from && row.date < from) return;
      if (to && row.date > to) return;
      if (!low || Number(row[field]) < Number(low[field])) low = row;
    });
    return low;
  }

  /**
   * FX-02: el punto más bajo de cada mes, solo desde hoy (el mes en curso cuenta desde hoy, no desde el día 1).
   * @param {Array<{date: string, total: number}>} rows
   * @param {{today?: string, monthKeys?: string[]}} [options]
   */
  function monthLows(rows, { today, monthKeys } = {}) {
    const wanted = new Set(Array.isArray(monthKeys) ? monthKeys : []);
    const lows = new Map();
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      if (!row || !isIsoDate(row.date) || !Number.isFinite(Number(row.total))) return;
      if (today && row.date < today) return;
      const monthKey = row.date.slice(0, 7);
      if (wanted.size && !wanted.has(monthKey)) return;
      const current = lows.get(monthKey);
      if (!current || Number(row.total) < current.value) lows.set(monthKey, { date: row.date, monthKey, value: Number(row.total) });
    });
    return lows;
  }

  const MONTHS = Object.freeze(["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]);

  /** «5 dic»; con el año solo si no es el de hoy («5 ene 2027»). */
  function shortDateLabel(iso, todayIso) {
    if (!isIsoDate(iso)) return "";
    const label = `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
    return isIsoDate(todayIso) && todayIso.slice(0, 4) === iso.slice(0, 4) ? label : `${label} ${iso.slice(0, 4)}`;
  }

  /**
   * FX-02 + FX-04: cómo decir el punto más bajo. Con día hasta 90 días («el 5 dic»); después, el mes («en mar 27»). `dateLabel`
   * y `monthLabel` los pone quien llama (la app ya tiene los suyos).
   * @param {{date: string, monthKey: string, value: number} | null} low
   * @param {{today?: string, dateLabel?: (iso: string) => string, monthLabel?: (monthKey: string) => string}} [options]
   */
  function describeLow(low, { today, dateLabel, monthLabel } = {}) {
    if (!low) return null;
    const daysAhead = Math.max(0, daysBetween(today, low.date));
    const withDay = daysAhead <= DAY_PRECISION_DAYS;
    const isToday = daysAhead === 0;
    const when = isToday
      ? "hoy"
      : withDay
        ? `el ${typeof dateLabel === "function" ? dateLabel(low.date) : shortDateLabel(low.date, today)}`
        : `en ${typeof monthLabel === "function" ? monthLabel(low.monthKey) : low.monthKey}`;
    return {
      ...low,
      daysAhead,
      withDay,
      isToday,
      when,
      value: roundForHorizon(low.value, daysAhead),
      approximate: isApproximate(low.value, daysAhead),
    };
  }

  /** DEC-30: los días de la semana que viene. */
  const WEEK_DAYS = 7;

  function addDays(iso, days) {
    const date = new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)) + days));
    return date.toISOString().slice(0, 10);
  }

  // Las filas del motor son datos planos. No congelar objetos compartidos con el
  // calendario, en especial los eventos que se editan desde la Agenda.
  function immutableCopy(value) {
    if (Array.isArray(value)) return Object.freeze(value.map(immutableCopy));
    if (!value || typeof value !== "object") return value;
    return Object.freeze(Object.fromEntries(Object.entries(value).map(([k, v]) => [k, immutableCopy(v)])));
  }

  /**
   * M0-c · Lectura del saldo conjunto, nunca entrada del motor. No repartir
   * entre cuentas una diferencia de la que solo conocemos el total.
   * Anclar de nuevo una proyección al mismo saldo produce un ajuste cero.
   */
  function projectFromBalance(rows, { asOf, through, balance } = {}) {
    if (!Array.isArray(rows) || ![asOf, through].every(d => isIsoDate(d) && addDays(d, 0) === d) ||
        asOf > through || !Number.isFinite(balance)) return null;
    const start = rows.findIndex(row => row?.date === asOf);
    if (start < 0) return null;
    const length = daysBetween(asOf, through) + 1;
    if (rows.length - start < length) return null;
    const span = rows.slice(start, start + length);
    if (!Number.isFinite(span[0].openingTotal)) return null;
    const shift = Math.round(balance * 100) - Math.round(span[0].openingTotal * 100);
    const adjust = value => (Math.round(value * 100) + shift) / 100;
    const result = [];
    for (const [i, row] of span.entries()) {
      if (row?.date !== addDays(asOf, i) || !Number.isFinite(row.openingTotal) || !Number.isFinite(row.total) ||
          !Array.isArray(row.points) || !row.points.length ||
          row.points.some((p, j) => !Number.isFinite(p?.total) ||
            ((j > 0 || "beforeTotal" in p) && !Number.isFinite(p.beforeTotal)))) return null;
      result.push(immutableCopy({
        ...row,
        openingTotal: adjust(row.openingTotal),
        total: adjust(row.total),
        points: row.points.map(p => "beforeTotal" in p
          ? { ...p, beforeTotal: adjust(p.beforeTotal), total: adjust(p.total) }
          : { ...p, total: adjust(p.total) }),
      }));
    }
    return Object.freeze(result);
  }

  /** M0-c · La vista de cuentas exige dos saldos explícitos en la misma fecha.
   * Si el calendario no cuadra al céntimo, no inventar el reparto del desfase. */
  function projectFromAccounts(rows, { asOf, through, checking, savings } = {}) {
    const cents = x => Math.round(x * 100);
    if (![checking, savings].every(Number.isFinite)) return null;
    const balance = (cents(checking) + cents(savings)) / 100;
    const span = projectFromBalance(rows, { asOf, through, balance });
    if (!span) return null;
    const dc = cents(checking) - cents(span[0].openingChecking);
    const ds = cents(savings) - cents(span[0].openingSavings);
    const pair = (entry, c, s, t) => {
      if (![entry[c], entry[s], entry[t]].every(Number.isFinite)) return null;
      const current = cents(entry[c]) + dc, saved = cents(entry[s]) + ds;
      return current + saved === cents(entry[t]) ? { [c]: current / 100, [s]: saved / 100 } : null;
    };
    const result = [];
    // Un total correcto puede ocultar un salto entre cuentas sin transferencia.
    let previous = { checking: cents(checking) / 100, savings: cents(savings) / 100 };
    for (const day of span) {
      const start = pair(day, "openingChecking", "openingSavings", "openingTotal");
      const end = pair(day, "checking", "savings", "total");
      if (!start || !end || start.openingChecking !== previous.checking || start.openingSavings !== previous.savings) return null;
      const points = [];
      for (const point of day.points) {
        const before = pair(point, "beforeChecking", "beforeSavings", "beforeTotal");
        const after = pair(point, "checking", "savings", "total");
        if (!before || !after || before.beforeChecking !== previous.checking || before.beforeSavings !== previous.savings) return null;
        previous = after;
        points.push(Object.freeze({ ...point, ...before, ...after }));
      }
      if (end.checking !== previous.checking || end.savings !== previous.savings) return null;
      result.push(Object.freeze({ ...day, ...start, ...end, points: Object.freeze(points) }));
    }
    return Object.freeze(result);
  }

  /**
   * «Disponible hasta cobrar». Misma apertura que Hoy, sin limitar el tramo a los días que caben en el gráfico.
   * Compara la apertura de hoy y los cierres diarios. En la fecha del cobro se detiene justo antes del primer ingreso.
   * Si se ha fijado una fecha sin ingreso en el calendario, cuenta también los cargos previstos de ese día.
   */
  function marginUntilIncome(rows, { asOf, today, nextIncomeDate, balance, floor }) {
    if (!Array.isArray(rows) || ![asOf, today, nextIncomeDate].every(isIsoDate) ||
        asOf > today || today > nextIncomeDate || !Number.isFinite(balance) || !Number.isFinite(floor) || floor < 0) return null;
    const span = projectFromBalance(rows, { asOf, through: nextIncomeDate, balance });
    if (!span) return null;

    const todayIndex = daysBetween(asOf, today);
    const first = span[todayIndex];
    const last = span.at(-1);
    const income = last.points?.find((point) => point.kind === "income");
    if (!first || (income ? !Number.isFinite(income.beforeTotal) : last.income !== 0)) return null;
    const low = lowPoint([
      { date: today, total: first.openingTotal },
      ...span.slice(todayIndex, -1),
      { date: nextIncomeDate, total: income ? income.beforeTotal : last.total },
    ]);
    return { value: Math.round((low.value - floor) * 100) / 100, date: low.date };
  }

  /**
   * DEC-30 · la semana que viene, de las filas del motor diario (`income` y `outflows` de cada día; los traspasos entre cuentas
   * propias, aparte, no salen ni entran). Desde hoy, incluido, hasta dentro de 6 días, como «Lo que viene» de la Previsión. Las
   * cifras, redondeadas como cualquier cifra a menos de 30 días (FX-04, a la decena) y con `approximate` si el redondeo quitó algo.
   * `low` es el día de saldo previsto más bajo de los 7 (con empate, el primero). Sin las 7 filas, null: no se dice media semana.
   * @param {Array<{date: string, total: any, income?: number, outflows?: number}>} rows
   * @param {{today?: string}} [options]
   */
  function weekAhead(rows, { today } = {}) {
    if (!isIsoDate(today)) return null;
    const to = addDays(today, WEEK_DAYS - 1);
    const days = (Array.isArray(rows) ? rows : []).filter((row) => row && isIsoDate(row.date) && row.date >= today && row.date <= to);
    if (days.length !== WEEK_DAYS || days.some((row) => row.total === null || row.total === "" || !Number.isFinite(Number(row.total)))) return null;
    const sum = (field) => days.reduce((total, row) => total + Math.max(0, number(row[field])), 0);
    const outflows = sum("outflows");
    const income = sum("income");
    const low = lowPoint(days, {});
    return {
      from: today,
      to,
      outflows: roundForHorizon(outflows, 0),
      outflowsApproximate: isApproximate(outflows, 0),
      income: roundForHorizon(income, 0),
      incomeApproximate: isApproximate(income, 0),
      low: { date: low.date, daysAhead: daysBetween(today, low.date) },
    };
  }

  /**
   * FX-51: lo que mueve cada supuesto general de la previsión. Cada uno se mueve en su sentido desfavorable (un punto más de
   * inflación, un punto menos de subida de ingresos, un 5 % más de gasto, un 5 % menos de ingresos), se recalcula el plan con el
   * mismo motor y se mide la liquidez en cada fecha pedida. El motor es puro y tarda ~1 ms por recálculo (demo).
   */
  const ASSUMPTION_SHOCKS = Object.freeze([
    Object.freeze({ id: "annualInflation", label: "Inflación del gasto", delta: 1, phrase: "un punto más de inflación" }),
    Object.freeze({ id: "annualIncomeGrowth", label: "Subida anual de los ingresos", delta: -1, phrase: "un punto menos de subida de los ingresos" }),
    Object.freeze({ id: "expenseFactor", label: "Gasto previsto", delta: 0.05, phrase: "un 5 % más de gasto" }),
    Object.freeze({ id: "incomeFactor", label: "Ingresos previstos", delta: -0.05, phrase: "un 5 % menos de ingresos" }),
  ]);

  /**
   * @param {(input: any) => {rows: Array<{detailMonthKey: string, totalLiquidity: number}>}} runScenario el motor (buildScenario)
   * @param {{policy?: Record<string, any>}} input la entrada del motor, sin tocar
   * @param {{targets?: string[]}} [options] las claves de mes (AAAA-MM) en que se mide; sin ellas, el último mes
   */
  function assumptionImpacts(runScenario, input, { targets } = {}) {
    if (typeof runScenario !== "function" || !input?.policy) return [];
    const liquidityAt = (rows, keys) => keys.map((key) => {
      const row = (rows || []).find((item) => item.detailMonthKey === key);
      return row && Number.isFinite(Number(row.totalLiquidity)) ? Number(row.totalLiquidity) : null;
    });
    const baseRows = runScenario(input)?.rows || [];
    const keys = Array.isArray(targets) && targets.length ? targets : [baseRows.at(-1)?.detailMonthKey].filter(Boolean);
    const base = liquidityAt(baseRows, keys);
    return ASSUMPTION_SHOCKS.map((shock) => {
      const current = number(input.policy[shock.id], shock.id.endsWith("Factor") ? 1 : 0);
      const shocked = runScenario({ ...input, policy: { ...input.policy, [shock.id]: current + shock.delta } })?.rows || [];
      const after = liquidityAt(shocked, keys);
      return {
        ...shock,
        value: current,
        effects: keys.map((monthKey, index) => ({
          monthKey,
          base: base[index],
          shocked: after[index],
          diff: base[index] === null || after[index] === null ? null : after[index] - base[index],
        })),
      };
    }).sort((a, b) => Math.abs(b.effects.at(-1)?.diff || 0) - Math.abs(a.effects.at(-1)?.diff || 0));
  }

  return Object.freeze({
    SCHEMA_ID,
    ASSUMPTION_SHOCKS,
    assumptionImpacts,
    DAY_PRECISION_DAYS,
    METRICS,
    TERMS,
    daysBetween,
    shortDateLabel,
    roundingStep,
    roundForHorizon,
    roundDifference,
    cushionMonths,
    monthlyObligations,
    cushionReserveAt,
    cushionMonthsOverReserve,
    cushionMonthsAt,
    cushionMonthsAtDate,
    cushionToday,
    isApproximate,
    lowPoint,
    projectFromBalance,
    projectFromAccounts,
    marginUntilIncome,
    lowRow,
    monthLows,
    describeLow,
    WEEK_DAYS,
    weekAhead,
  });
});
