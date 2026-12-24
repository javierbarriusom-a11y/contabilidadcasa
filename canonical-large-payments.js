(function attachCanonicalLargePayments(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalLargePayments = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalLargePaymentsFactory() {
  "use strict";

  // WP-49 (NPV-04, docs/WP49_DISENO.md): el mapa anual de pagos grandes. Junta lo que la app ya sabe que va a costar «de golpe» en los próximos 12 meses y dice, de cada pago, cuánto hay reservado:
  //   · lumpyItems: las partidas del plan de gastos que, en un mes, pesan mucho más que en el resto (IBI, colegio, vacaciones, una derrama…). Las cuotas fijas de cada mes NO son un pago grande.
  //   · policyItems: los seguros del inventario, cada aniversario (si la renovación declarada ya pasó, se proyecta al año siguiente y se marca «estimado»).
  //   · goalItems: los objetivos con fecha (huchas); aquí SÍ hay financiación real: lo ahorrado frente a lo que cuesta.
  //   · taxItems: la campaña de la Renta del calendario financiero (E15): sin importe mientras nadie lo estime.
  //   · periodicItems (3/11/2026): los cargos que el hogar marca «cada N meses» en la ficha de un movimiento, proyectados desde su último cargo real. Se enseñan aunque no lleguen al mínimo
  //     (los ha marcado el hogar) y dicen cuánto falta en el plan de su mes: el plan es lo que mueve la previsión de caja, y un cargo que no está en él no lo cuenta.
  //   · dedupe, funding, build, describe: unir sin contar dos veces, medir la financiación, agrupar por mes y escribir la frase.
  // Motor puro: ni DOM, ni red, ni almacenamiento, ni reloj (el «hoy» entra por parámetro). NUNCA mueve dinero ni reserva nada (A11-4): solo enseña.
  //
  // Reglas de honestidad:
  //   · un importe que no se conoce NO es cero: el pago se muestra, no suma y se cuenta aparte.
  //   · «financiado» solo si hay dinero reservado DECLARADO (un objetivo con lo ahorrado). Lo demás es «sin reserva asignada», no «0 % financiado»: la app no tiene fondos por pago, y no se inventan.
  //   · un pago que está a la vez en el plan y en el inventario de seguros o en un objetivo se cuenta UNA vez (el que trae más información).
  //   · lo proyectado desde un año anterior va marcado «estimado»; lo declarado para esta fecha, no.

  const SCHEMA_ID = "finance-large-payments/v1";
  const DEFAULT_MIN_AMOUNT = 300;
  const DEFAULT_LUMP_FACTOR = 2.5;
  const DEFAULT_MONTHS = 12;
  const MERGE_TOLERANCE = 0.02;
  const KIND_LABEL = Object.freeze({ plan: "Plan de gastos", policy: "Seguro", goal: "Objetivo", tax: "Hacienda", periodic: "Se repite cada varios meses" });
  const KIND_RANK = Object.freeze({ goal: 0, policy: 1, periodic: 2, tax: 3, plan: 4 });

  const number = (value, fallback = 0) => (Number.isFinite(Number(value)) && value !== "" && value !== null && value !== undefined ? Number(value) : fallback);
  const known = (value) => value !== "" && value !== null && value !== undefined && Number.isFinite(Number(value));
  const round2 = (value) => Math.round((number(value) + Number.EPSILON) * 100) / 100;
  const text = (value) => String(value ?? "").trim();
  const plain = (value) => text(value).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const monthOf = (value) => (text(value).match(/^\d{4}-(0[1-9]|1[0-2])/) || [""])[0];
  const monthIndex = (key) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;

  function addMonthsKey(key, count) {
    const index = monthIndex(key) + count;
    return `${String(Math.floor(index / 12)).padStart(4, "0")}-${String((index % 12) + 1).padStart(2, "0")}`;
  }

  /** Las claves «AAAA-MM» de los `count` meses que empiezan en `startMonth`. */
  function monthsFrom(startMonth, count = DEFAULT_MONTHS) {
    const start = monthOf(startMonth);
    if (!start) return [];
    return Array.from({ length: Math.max(0, Math.floor(number(count, DEFAULT_MONTHS))) }, (_, i) => addMonthsKey(start, i));
  }

  /** Meses de `from` a `to` (negativo si `to` es anterior). */
  function monthsBetween(from, to) {
    const a = monthOf(from);
    const b = monthOf(to);
    return a && b ? monthIndex(b) - monthIndex(a) : 0;
  }

  /** ¿Es una fecha ISO «AAAA-MM-DD» que existe en el calendario (no 30 de febrero)? */
  function validDate(value) {
    const match = text(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return date.getUTCFullYear() === Number(match[1]) && date.getUTCMonth() === Number(match[2]) - 1 && date.getUTCDate() === Number(match[3]);
  }

  function daysInMonth(key) {
    return new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)), 0)).getUTCDate();
  }

  function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    if (!sorted.length) return 0;
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  /**
   * Las partidas del plan que en un mes pesan de golpe. Un importe cuenta si llega al mínimo Y es al menos `lumpFactor` veces la MEDIANA de la propia partida en la ventana (los meses sin
   * importe cuentan como cero): una cuota de 750 € todos los meses no es un pago grande; 900 € en tres meses y 0 en el resto, sí; una partida de un solo mes, también.
   * @param {{rows?: Array<{id?: string, label?: string, values?: Record<string, number>}>, months?: string[], minAmount?: number, lumpFactor?: number}} [params]
   */
  function lumpyItems({ rows = [], months = [], minAmount = DEFAULT_MIN_AMOUNT, lumpFactor = DEFAULT_LUMP_FACTOR } = {}) {
    const keys = months.map(monthOf).filter(Boolean);
    const items = [];
    (Array.isArray(rows) ? rows : []).forEach((row, rowIndex) => {
      const values = keys.map((key) => Math.max(0, number(row?.values?.[key])));
      const threshold = Math.max(number(minAmount, DEFAULT_MIN_AMOUNT), number(lumpFactor, DEFAULT_LUMP_FACTOR) * median(values));
      const id = text(row?.id) || `fila-${rowIndex}`;
      keys.forEach((key, i) => {
        if (values[i] > 0 && values[i] >= threshold) {
          items.push({ id: `plan:${id}:${key}`, kind: "plan", label: text(row?.label) || "Partida del plan", monthKey: key, day: null, amount: round2(values[i]), reserved: null, estimated: false, overdue: false, source: "plan de gastos" });
        }
      });
    });
    return items;
  }

  /**
   * Los seguros del inventario en cada aniversario de la ventana. Si la renovación declarada es de este mes o posterior y cae en la ventana, va tal cual; si ya pasó, se proyecta a cada año («estimado»).
   * Una renovación declarada para más allá de la ventana no se proyecta hacia atrás. Sin fecha válida no se puede colocar: va en `ignored`.
   * @param {{policies?: Array<{id?: string, name?: string, renewalDate?: string, premium?: number|string|null}>, startMonth?: string, months?: number, today?: string}} [params]
   */
  function policyItems({ policies = [], startMonth = "", months = DEFAULT_MONTHS, today = "" } = {}) {
    const keys = monthsFrom(startMonth, months);
    const items = [];
    const ignored = [];
    (Array.isArray(policies) ? policies : []).forEach((policy, index) => {
      const label = text(policy?.name) || "Póliza";
      const date = text(policy?.renewalDate);
      if (!validDate(date)) { ignored.push({ id: text(policy?.id) || `poliza-${index}`, label, reason: "sin fecha de renovación válida" }); return; }
      const premium = known(policy?.premium) && number(policy.premium) > 0 ? round2(policy.premium) : null;
      keys.forEach((key) => {
        if (key.slice(5, 7) !== date.slice(5, 7) || key < date.slice(0, 7)) return;
        const day = Math.min(Number(date.slice(8, 10)), daysInMonth(key));
        const occurrence = `${key}-${String(day).padStart(2, "0")}`;
        if (validDate(today) && occurrence < today) return;
        items.push({ id: `policy:${text(policy?.id) || index}:${key}`, kind: "policy", label, monthKey: key, day, amount: premium, reserved: null, estimated: occurrence !== date, overdue: false, source: "inventario de seguros" });
      });
    });
    return { items, ignored };
  }

  /**
   * Los objetivos activos con fecha: el coste es el importe objetivo y lo reservado, lo ahorrado hasta hoy (declarado por el hogar). Un objetivo con la fecha ya pasada y sin completar se coloca
   * en el primer mes y se marca `overdue`. Sin fecha o sin importe objetivo no se puede colocar: va en `ignored`.
   * @param {{goals?: Array<{id?: string, name?: string, target?: number, saved?: number, targetDate?: string, status?: string}>, startMonth?: string, months?: number}} [params]
   */
  function goalItems({ goals = [], startMonth = "", months = DEFAULT_MONTHS } = {}) {
    const keys = monthsFrom(startMonth, months);
    const items = [];
    const ignored = [];
    (Array.isArray(goals) ? goals : []).forEach((goal, index) => {
      if (text(goal?.status || "active") !== "active") return;
      const label = text(goal?.name) || "Objetivo";
      const id = text(goal?.id) || `objetivo-${index}`;
      const key = monthOf(goal?.targetDate);
      const target = number(goal?.target);
      if (!key) { ignored.push({ id, label, reason: "sin fecha" }); return; }
      if (!(target > 0)) { ignored.push({ id, label, reason: "sin importe objetivo" }); return; }
      const saved = Math.max(0, number(goal?.saved));
      const overdue = key < keys[0];
      if (overdue && saved >= target) return;
      if (!overdue && !keys.includes(key)) return;
      const full = text(goal?.targetDate);
      items.push({ id: `goal:${id}`, kind: "goal", label, monthKey: overdue ? keys[0] : key, day: !overdue && validDate(full) ? Number(full.slice(8, 10)) : null, amount: round2(target), reserved: round2(Math.min(saved, target)), estimated: false, overdue, source: "objetivos" });
    });
    return { items, ignored };
  }

  /**
   * La campaña de la Renta del calendario financiero (E15). Su importe no se estima en ningún sitio todavía (puede ser un pago o una devolución): sale con `amount: null`.
   * @param {{calendar?: {rows?: Array<{monthKey?: string, events?: Array<{type?: string, label?: string, amount?: number|null}>}>}|null, startMonth?: string, months?: number}} [params]
   */
  function taxItems({ calendar = null, startMonth = "", months = DEFAULT_MONTHS } = {}) {
    const keys = monthsFrom(startMonth, months);
    const items = [];
    (Array.isArray(calendar?.rows) ? calendar.rows : []).forEach((row) => {
      const key = monthOf(row?.monthKey);
      if (!key || !keys.includes(key)) return;
      (Array.isArray(row?.events) ? row.events : []).filter((event) => event?.type === "renta").forEach(() => {
        items.push({ id: `tax:renta:${key}`, kind: "tax", label: "Campaña de la Renta (pago o devolución)", monthKey: key, day: null, amount: null, reserved: null, estimated: true, overdue: false, source: "calendario financiero" });
      });
    });
    return items;
  }

  /** «AAAA-MM-DD» + `count` meses, con el día recortado al último del mes (31/01 + 1 → 28/02). */
  function addMonthsDate(date, count) {
    const key = addMonthsKey(date.slice(0, 7), count);
    return `${key}-${String(Math.min(Number(date.slice(8, 10)), daysInMonth(key))).padStart(2, "0")}`;
  }
  /**
   * Los cargos que se repiten cada N meses (N ≥ 2: lo de cada mes no es un pago de golpe), proyectados desde su último cargo real: último + N, + 2N… dentro de la ventana, desde el mes en curso
   * (un cargo de este mes cuyo día ya pasó sigue saliendo: puede no haberse importado aún). Van «estimados». `planValues` es lo previsto en el plan para su partida, mes a mes: con eso se dice
   * cuánto falta en el plan de ese mes (`planShort`). Sin fecha válida, sin importe o sin periodo, no se colocan.
   * @param {{charges?: Array<{id?: string, label?: string, everyMonths?: number, lastDate?: string, amount?: number, partidaLabel?: string, planValues?: Record<string, number>|null}>, startMonth?: string, months?: number}} [params]
   */
  function periodicItems({ charges = [], startMonth = "", months = DEFAULT_MONTHS } = {}) {
    const keys = monthsFrom(startMonth, months);
    const items = [];
    const ignored = [];
    (Array.isArray(charges) ? charges : []).forEach((charge, index) => {
      const label = text(charge?.label) || "Cargo que se repite";
      const id = text(charge?.id) || `periodico-${index}`;
      const every = Math.round(number(charge?.everyMonths));
      const last = text(charge?.lastDate);
      const amount = round2(Math.abs(number(charge?.amount)));
      if (!(every >= 2) || !validDate(last) || !(amount > 0)) { ignored.push({ id, label, reason: !validDate(last) ? "sin fecha del último cargo" : "sin periodo o sin importe" }); return; }
      for (let k = 1; k <= Math.ceil((DEFAULT_MONTHS * 4) / every); k += 1) {
        const date = addMonthsDate(last, k * every);
        const key = date.slice(0, 7);
        if (keys.length && key > keys[keys.length - 1]) break;
        if (!keys.includes(key)) continue;
        const planned = charge?.planValues && known(charge.planValues[key]) ? round2(Math.max(0, number(charge.planValues[key]))) : null;
        items.push({
          id: `periodic:${id}:${key}`, kind: "periodic", label, monthKey: key, day: Number(date.slice(8, 10)), amount, reserved: null, estimated: true, overdue: false,
          source: `tus movimientos: se repite cada ${every} meses desde el cargo del ${last.slice(8, 10)}/${last.slice(5, 7)}/${last.slice(0, 4)}`,
          everyMonths: every, lastDate: last, partidaLabel: text(charge?.partidaLabel), planned, planShort: round2(Math.max(0, amount - (planned ?? 0))),
        });
      }
    });
    return { items, ignored };
  }
  // 1, mismo nombre; 2, importe a menos de un 2 %; 0, no se parecen.
  function likeness(a, b) {
    const la = plain(a.label);
    const lb = plain(b.label);
    if (la.length >= 4 && lb.length >= 4 && (la.includes(lb) || lb.includes(la))) return 1;
    return known(a.amount) && known(b.amount) && Math.abs(a.amount - b.amount) <= MERGE_TOLERANCE * Math.max(a.amount, b.amount) ? 2 : 0;
  }

  /**
   * La pareja pago ↔ partida, sin el mes: lo que el hogar dice de un seguro o un objetivo vale también el año que viene. Vacía si no se puede señalar con seguridad: un dato antiguo sin `id`
   * se nombra por su posición, que cambia, dos con el mismo `id` no se distinguen, y un cargo «cada N meses» ya trae su partida de la ficha del movimiento.
   */
  function pairKey(pago, plan, list) {
    const base = (item) => (item.kind === "policy" ? item.id.slice(0, -8) : item.id); // sin el mes; el mismo seguro en otro año no es un repetido
    if ((pago.kind !== "policy" && pago.kind !== "goal") || /^(policy:\d+:|goal:objetivo-\d+$)/.test(pago.id) || list.some((item) => item !== pago && item.kind === pago.kind && base(item) === base(pago) && !(pago.kind === "policy" && item.label === pago.label && item.monthKey.slice(5) === pago.monthKey.slice(5) && item.monthKey !== pago.monthKey))) return "";
    return `${base(pago)}>${plan.id.slice(5, -8)}`;
  }

  /**
   * Quita de la lista las partidas del plan que son el mismo pago que un seguro, un objetivo o un cargo periódico del mismo mes: se queda el que trae más información y anota `alsoInPlan`.
   *   · Primero, lo que el hogar confirmó (`links`, PV-8): ese seguro es esa partida y ninguna otra.
   *   · Después, por nombre: varias partidas pueden ser partes de un pago («Vacaciones vuelos» y «Vacaciones hotel»), mientras no sumen más que él.
   *   · Por último, por importe a menos de un 2 %: una sola, y solo si el pago no tiene ya ninguna.
   * A igual parecido va antes el seguro (lo que no tiene partida se resta en «De verdad libre») y el objetivo, el último. Devuelve también lo fusionado, para decirlo.
   * @param {Array<any>} items
   * @param {Array<{item: string, plan: string, label: string, amount: number, expected?: number}>} [links] `item` y `plan`: los `id` del pago y de la partida en este mapa; `amount`, lo previsto; `expected`, lo que espera la previsión (con lo anotado con tarjeta o ya cargado), que es lo que compara la tarjeta de PV-8.
   * @param {Set<string>} [distinct] Lo que el hogar dijo que son dos pagos (`pairKey`): esa pareja no se une por parecido, ningún mes. Lo confirmado (`links`) va antes.
   * @param {number} [min] El mínimo de `build`: un pago que el mapa no va a enseñar no puede quedarse con una partida.
   */
  function dedupe(items, links = [], min = 0, distinct = new Set()) {
    const list = Array.isArray(items) ? items : [];
    const found = new Map(); // pago → { labels, sum, confirmed }; por objeto: dos seguros pueden traer el mismo id
    const twins = new Map(); // partida → el pago que la representa
    const usedPlans = new Set();
    const apart = new Map(); // pago → las partidas que se le parecen y que el hogar dijo que son otro pago
    links.forEach((link) => {
      const pago = list.filter((item) => item.id === link.item);
      // Como en PV-8, solo vale con el importe exacto: si algo ha cambiado, unirlos escondería dinero.
      if (pago.length !== 1 || found.has(pago[0]) || usedPlans.has(link.plan) || !known(pago[0].amount) || ![link.amount, link.expected].some((v) => known(v) && Math.round(v * 100) === Math.round(pago[0].amount * 100))) return;
      usedPlans.add(link.plan);
      found.set(pago[0], { labels: [link.label], sum: link.amount, confirmed: true });
      const partida = list.find((item) => item.id === link.plan); // puede no estar en el mapa: por debajo del mínimo, o en un bloque que no entra
      if (partida) twins.set(partida, pago[0]);
    });
    const rank = { policy: 0, periodic: 1, goal: 2 };
    const pairs = [];
    list.filter((item) => item.kind === "plan" && !twins.has(item)).forEach((plan) => {
      list.forEach((other) => {
        if (other.kind === "plan" || other.kind === "tax" || other.monthKey !== plan.monthKey || found.has(other) || !known(other.amount) || (other.amount < min && other.kind !== "periodic")) return; // sin importe o por debajo del mínimo, quitar la partida escondería su dinero
        // Un cargo periódico es el mismo pago que la partida del plan en la que cae, aunque el nombre del banco no se parezca.
        const level = other.kind === "periodic" && other.partidaLabel && plain(other.partidaLabel) === plain(plan.label) ? 1 : likeness(plan, other);
        const pair = level ? pairKey(other, plan, list) : "";
        if (level && pair && distinct.has(pair)) apart.set(other, [...(apart.get(other) || []), { pair, plan }]);
        else if (level) pairs.push({ plan, other, level, gap: known(plan.amount) && known(other.amount) ? Math.abs(plan.amount - other.amount) : Number.MAX_VALUE });
      });
    });
    pairs.sort((a, b) => a.level - b.level || rank[a.other.kind] - rank[b.other.kind] || a.gap - b.gap).forEach(({ plan, other, level }) => {
      const has = found.get(other);
      const pair = pairKey(other, plan, list);
      if (twins.has(plan) || (has && (level === 2 || !(has.sum + number(plan.amount) <= number(other.amount) * (1 + MERGE_TOLERANCE))))) return;
      twins.set(plan, other);
      found.set(other, { labels: [...(has?.labels || []), plan.label], pairs: [...(has?.pairs || []), ...(pair ? [{ pair, label: plan.label }] : [])], sum: (has?.sum || 0) + number(plan.amount) });
    });
    return {
      items: list.filter((item) => !twins.has(item)).map((item) => {
        const has = found.get(item);
        if (apart.has(item)) item = { ...item, apartFrom: apart.get(item).map(({ pair, plan }) => ({ pair, label: plan.label, takenBy: twins.get(plan)?.label || "" })) };
        // El plan cubre el cargo periódico con el que se fusiona: ya no falta nada en el plan de ese mes.
        return has ? { ...item, alsoInPlan: has.labels.join("» y «"), alsoPairs: has.pairs || [], ...(has.confirmed ? { alsoConfirmed: true } : {}), alsoExact: has.labels.length === 1 && Math.round(has.sum * 100) === Math.round(number(item.amount) * 100), ...(item.kind === "periodic" ? { planShort: 0 } : {}) } : item;
      }),
      merged: list.filter((item) => twins.has(item)).map((item) => ({ plan: item.label, with: twins.get(item).label, monthKey: item.monthKey, ...(found.get(twins.get(item)).confirmed ? { confirmed: true } : {}) })),
    };
  }

  /**
   * La financiación de un pago: «sin-importe» (no se sabe cuánto cuesta), «sin-reserva» (nadie ha declarado dinero para él), «parcial» o «financiado». `monthsLeft` cuenta desde el primer mes de
   * la ventana; si vence este mes no se puede repartir en el tiempo (`dueNow`) y no hay ahorro mensual que proponer.
   * @param {{amount?: number|null, reserved?: number|null, monthKey?: string}} item
   * @param {string} startMonth
   */
  function funding(item, startMonth) {
    const monthsLeft = Math.max(0, monthsBetween(startMonth, item?.monthKey));
    if (!known(item?.amount)) return { status: "sin-importe", pct: null, missing: null, monthsLeft, dueNow: monthsLeft === 0, monthlyNeeded: null };
    const amount = round2(item.amount);
    const dueNow = monthsLeft === 0;
    if (!known(item?.reserved)) {
      return { status: "sin-reserva", pct: null, missing: amount, monthsLeft, dueNow, monthlyNeeded: dueNow ? null : round2(amount / monthsLeft) };
    }
    const reserved = Math.min(Math.max(0, round2(item.reserved)), amount);
    const missing = round2(amount - reserved);
    const pct = amount > 0 ? Math.floor((reserved / amount) * 100) : 100;
    return {
      status: missing <= 0.005 ? "financiado" : "parcial", pct: missing <= 0.005 ? 100 : pct, missing: Math.max(0, missing), monthsLeft, dueNow,
      monthlyNeeded: missing <= 0.005 || dueNow ? (missing <= 0.005 ? 0 : null) : round2(missing / monthsLeft),
    };
  }

  /**
   * El mapa: los pagos de la ventana agrupados por mes, cada uno con su financiación, y un resumen. Un importe conocido por debajo de `minAmount` no es «grande» y se cuenta aparte; uno sin importe
   * se muestra siempre (no se puede juzgar) y no suma.
   * @param {{items?: Array<any>, startMonth?: string, months?: number, minAmount?: number, ignored?: Array<any>, merged?: Array<any>}} [params]
   */
  function build({ items = [], startMonth = "", months = DEFAULT_MONTHS, minAmount = DEFAULT_MIN_AMOUNT, ignored = [], merged = [] } = {}) {
    const keys = monthsFrom(startMonth, months);
    const min = number(minAmount, DEFAULT_MIN_AMOUNT);
    let belowThreshold = 0;
    const placed = [];
    (Array.isArray(items) ? items : []).forEach((item) => {
      if (!keys.includes(item?.monthKey)) return;
      if (known(item.amount) && item.amount < min && item.kind !== "periodic") { belowThreshold += 1; return; } // lo que el hogar marca «cada N meses» se enseña siempre
      placed.push({ ...item, funding: funding(item, keys[0]) });
    });
    const order = (a, b) => (a.day ?? 99) - (b.day ?? 99) || (known(b.amount) ? b.amount : -1) - (known(a.amount) ? a.amount : -1) || KIND_RANK[a.kind] - KIND_RANK[b.kind] || a.label.localeCompare(b.label, "es");
    const monthRows = keys.map((monthKey) => {
      const list = placed.filter((item) => item.monthKey === monthKey).sort(order);
      return {
        monthKey, items: list, total: round2(list.reduce((sum, item) => sum + (known(item.amount) ? item.amount : 0), 0)),
        unknownCount: list.filter((item) => !known(item.amount)).length,
      };
    });
    const withAmount = placed.filter((item) => known(item.amount));
    const total = round2(withAmount.reduce((sum, item) => sum + item.amount, 0));
    const fundedTotal = round2(withAmount.reduce((sum, item) => sum + (known(item.reserved) ? Math.min(item.reserved, item.amount) : 0), 0));
    const heaviest = [...monthRows].filter((row) => row.total > 0).sort((a, b) => b.total - a.total || a.monthKey.localeCompare(b.monthKey));
    const spread = placed.filter((item) => item.funding.monthlyNeeded !== null && item.funding.monthlyNeeded > 0);
    const dueNow = placed.filter((item) => item.funding.dueNow && item.funding.missing !== null && item.funding.missing > 0);
    const shortInPlan = placed.filter((item) => item.kind === "periodic" && item.planShort > 0.005);
    return {
      schemaId: SCHEMA_ID, startMonth: keys[0] || "", minAmount: min, months: monthRows, ignored: Array.isArray(ignored) ? ignored : [], merged: Array.isArray(merged) ? merged : [],
      summary: {
        count: placed.length, countWithAmount: withAmount.length, unknownCount: placed.length - withAmount.length, belowThreshold,
        total, fundedTotal, missingTotal: round2(total - fundedTotal), fundedPct: total > 0 ? Math.floor((fundedTotal / total) * 100) : null,
        peak: heaviest[0] ? { monthKey: heaviest[0].monthKey, total: heaviest[0].total } : null,
        top3Share: total > 0 ? Math.round((heaviest.slice(0, 3).reduce((sum, row) => sum + row.total, 0) / total) * 100) : null,
        reserveMonthly: round2(spread.reduce((sum, item) => sum + item.funding.monthlyNeeded, 0)), reserveCount: spread.length,
        dueNowTotal: round2(dueNow.reduce((sum, item) => sum + item.funding.missing, 0)), dueNowCount: dueNow.length,
        periodicCount: placed.filter((item) => item.kind === "periodic").length,
        planShortCount: shortInPlan.length, planShortTotal: round2(shortInPlan.reduce((sum, item) => sum + item.planShort, 0)),
      },
    };
  }

  /**
   * La frase del mapa, en una o dos oraciones, con lo que SE sabe y lo que no.
   * @param {ReturnType<typeof build>} map
   * @param {{labelOf?: (monthKey: string) => string, euros?: (value: number) => string}} [options]
   */
  function describe(map, { labelOf = (key) => key, euros = (value) => `${value} €` } = {}) {
    const s = map?.summary;
    if (!s || !s.count) return "No hay pagos grandes en los próximos 12 meses con lo que la app sabe.";
    const unknown = s.unknownCount ? ` (y ${s.unknownCount} más sin importe, fuera de la suma)` : "";
    const head = s.countWithAmount
      ? `En los próximos 12 meses hay ${s.countWithAmount} pago${s.countWithAmount === 1 ? "" : "s"} grande${s.countWithAmount === 1 ? "" : "s"} que ${s.countWithAmount === 1 ? "suma" : "suman"} ${euros(s.total)}${unknown}.`
      : `Hay ${s.count} pago${s.count === 1 ? "" : "s"} grande${s.count === 1 ? "" : "s"} en los próximos 12 meses, ninguno con importe conocido.`;
    const peak = s.peak ? ` El más cargado es ${labelOf(s.peak.monthKey)} (${euros(s.peak.total)})${s.top3Share !== null && s.top3Share < 100 ? `; los tres más cargados concentran el ${s.top3Share} %` : ""}.` : "";
    const funded = s.total > 0 ? (s.fundedTotal > 0 ? ` Hay ${euros(s.fundedTotal)} reservado${s.fundedPct !== null ? ` (${s.fundedPct} %)` : ""}.` : " No hay nada reservado de forma declarada para ninguno.") : "";
    const short = s.planShortCount
      ? ` ${s.planShortCount === 1 ? "Un cargo que se repite cada varios meses no está" : `${s.planShortCount} cargos que se repiten cada varios meses no están`} del todo en el plan de su mes (faltan ${euros(s.planShortTotal)}): la previsión de caja no los cuenta.`
      : "";
    return `${head}${peak}${funded}${short}`;
  }

  /**
   * Todo junto: las fuentes ya leídas → el mapa. `rows` son las partidas del plan; `policies`, `goals` y `calendar` tal como los guarda la app.
   * @param {{rows?: any[], policies?: any[], goals?: any[], calendar?: any, charges?: any[], startMonth?: string, months?: number, minAmount?: number, lumpFactor?: number, today?: string, confirmed?: Array<{policy: string, monthKey: string, row: string, label: string, amount: number, expected?: number}>, distinct?: string[]}} [params] `confirmed`: el seguro y la partida que el hogar dijo que son el mismo pago (PV-8). `distinct`: las parejas (`pairKey`) que dijo que son dos.
   */
  function assemble({ confirmed = [], distinct = [], rows = [], policies = [], goals = [], calendar = null, charges = [], startMonth = "", months = DEFAULT_MONTHS, minAmount = DEFAULT_MIN_AMOUNT, lumpFactor = DEFAULT_LUMP_FACTOR, today = "" } = {}) {
    const keys = monthsFrom(startMonth, months);
    const fromPolicies = policyItems({ policies, startMonth, months, today });
    const fromGoals = goalItems({ goals, startMonth, months });
    const fromCharges = periodicItems({ charges, startMonth, months });
    const all = [...lumpyItems({ rows, months: keys, minAmount, lumpFactor }), ...fromPolicies.items, ...fromGoals.items, ...fromCharges.items, ...taxItems({ calendar, startMonth, months })];
    const links = confirmed.map(({ policy, monthKey, row, label, amount, expected }) => ({ item: `policy:${policy}:${monthKey}`, plan: `plan:${row}:${monthKey}`, label: text(label) || "Partida del plan", amount: number(amount), expected }));
    const merged = dedupe(all, links, number(minAmount, DEFAULT_MIN_AMOUNT), new Set(distinct));
    return build({ items: merged.items, startMonth, months, minAmount, ignored: [...fromPolicies.ignored, ...fromGoals.ignored, ...fromCharges.ignored], merged: merged.merged });
  }

  /**
   * N146 (14/12/2026; solo con ?v3=1, D-N91 3) · Lo que «ya corresponde» a los pagos grandes que vienen, a día de hoy: por cada pago con importe,
   * importe × meses transcurridos del ciclo ÷ meses del ciclo (anual si no se sabe otro; `everyMonths` en los cargos «cada N meses»). Es la
   * misma cuenta de `provisions`, pero sobre TODOS los pagos y no solo los que caen después del horizonte, y sin los de este mes y el siguiente:
   * la reserva protegida (N118) ya incluye los pagos del mes siguiente, y contarlos otra vez sería sumar dos veces. NO es una reserva nueva ni
   * cambia ninguna cifra: dice cuánto de lo ahorrado debería ir ya a estos pagos. Sin importe no entra (no se inventa); objetivos y Hacienda
   * quedan fuera (tienen su propio ahorro declarado o no tienen importe). Puro, sin reloj.
   * @param {{items?: Array<any>, today?: string}} [params] `items`: los del mapa (`build().months[].items`).
   */
  function accrued({ items = [], today = "" } = {}) {
    const start = monthOf(today);
    const desde = start ? addMonthsKey(start, 2) : "";
    const list = [];
    (Array.isArray(items) ? items : []).forEach((item) => {
      if (!item || !known(item.amount) || !(number(item.amount) > 0) || item.kind === "goal" || item.kind === "tax" || !desde || !item.monthKey || item.monthKey < desde) return;
      const cycle = item.kind === "periodic" && number(item.everyMonths) >= 2 ? Math.round(number(item.everyMonths)) : 12;
      const until = Math.max(0, monthsBetween(start, item.monthKey));
      const elapsed = Math.max(0, Math.min(cycle, cycle - until));
      const part = round2((number(item.amount) * elapsed) / cycle);
      if (part > 0.005) list.push({ id: item.id, label: item.label, kind: item.kind, monthKey: item.monthKey, amount: round2(item.amount), part, cycle, elapsed, monthly: round2(number(item.amount) / cycle) });
    });
    list.sort((a, b) => b.part - a.part || a.monthKey.localeCompare(b.monthKey));
    return { total: round2(list.reduce((sum, entry) => sum + entry.part, 0)), monthly: round2(list.reduce((sum, entry) => sum + entry.monthly, 0)), items: list };
  }

  /**
   * XPR-08 con D-N9 (b), decisión del hogar del 7/11/2026: lo que de lo «libre» de la Previsión ya es de los pagos grandes que el plan
   * TODAVÍA NO descuenta. El punto más bajo de la previsión ya resta lo que el plan pone dentro del horizonte; aquí solo entra:
   *   · «no-esta-en-el-plan»: lo que cae dentro del horizonte y la previsión no sabe (un seguro del inventario que no está en el plan, la
   *     parte de un cargo «cada N meses» que falta en el plan de su mes): entero, porque llegará;
   *   · «devengado»: lo que cae después del horizonte, solo la parte ya devengada (importe × meses transcurridos ÷ meses del ciclo; anual
   *     si no se sabe otro ciclo).
   * Fuera: los objetivos (tienen su propio ahorro declarado) y lo que no tiene importe (no se inventa). Puro, sin reloj.
   * @param {{items?: Array<any>, today?: string, horizonEnd?: string}} [params] `items`: los del mapa (`build().months[].items`).
   */
  function provisions({ items = [], today = "", horizonEnd = "" } = {}) {
    const start = monthOf(today);
    const list = [];
    (Array.isArray(items) ? items : []).forEach((item) => {
      if (!item || !known(item.amount) || !(number(item.amount) > 0) || item.kind === "goal" || item.kind === "tax") return;
      const day = String(Math.max(1, Math.min(Number(item.day) || 1, daysInMonth(item.monthKey)))).padStart(2, "0");
      const date = `${item.monthKey}-${day}`;
      if (validDate(today) && date < today) return;
      const amount = round2(item.amount);
      if (!validDate(horizonEnd) || date <= horizonEnd) {
        const fuera = item.kind === "policy" ? (item.alsoInPlan ? 0 : amount) : item.kind === "periodic" ? round2(Math.max(0, number(item.planShort))) : 0;
        if (fuera > 0.005) list.push({ id: item.id, label: item.label, kind: item.kind, date, amount, part: fuera, reason: "no-esta-en-el-plan", cycle: null, elapsed: null });
        return;
      }
      const cycle = item.kind === "periodic" && number(item.everyMonths) >= 2 ? Math.round(number(item.everyMonths)) : 12;
      const until = Math.max(0, monthsBetween(start, item.monthKey));
      const elapsed = Math.max(0, Math.min(cycle, cycle - until));
      const part = round2((amount * elapsed) / cycle);
      if (part > 0.005) list.push({ id: item.id, label: item.label, kind: item.kind, date, amount, part, reason: "devengado", cycle, elapsed, monthly: round2(amount / cycle) });
    });
    list.sort((a, b) => b.part - a.part || a.date.localeCompare(b.date));
    return {
      total: round2(list.reduce((sum, entry) => sum + entry.part, 0)),
      monthly: round2(list.filter((entry) => entry.reason === "devengado").reduce((sum, entry) => sum + entry.monthly, 0)),
      items: list,
    };
  }

  return {
    SCHEMA_ID, DEFAULT_MIN_AMOUNT, DEFAULT_LUMP_FACTOR, DEFAULT_MONTHS, KIND_LABEL,
    monthsFrom, monthsBetween, validDate, accrued, lumpyItems, policyItems, goalItems, periodicItems, taxItems, dedupe, funding, build, describe, assemble, provisions,
  };
});
