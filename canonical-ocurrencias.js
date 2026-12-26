(function attachCanonicalOcurrencias(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalOcurrencias = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCanonicalOcurrencias() {
  "use strict";

  // N65 fase A (D-N75 a = opción 2, 5/12/2026; docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md): la «Agenda de movimientos
  // futuros». Convierte el tramo del motor diario (filas por día con sus eventos y el saldo tras cada uno, `points`) en una lista de
  // ocurrencias previstas: qué entra o sale, qué día, por qué ese día (en palabras), con qué certeza y cómo queda el saldo después.
  //
  // Es una capa de SOLO LECTURA encima del motor: no calcula fechas ni importes (eso sigue en canonical-timing.js y el plan) y no
  // escribe nada. Con o sin ella, la previsión es la misma. Las acciones (mover una fecha «solo esta vez», marcar incierto…) son la
  // fase B y necesitan decisión.

  const SCHEMA_ID = "finance-canonical-ocurrencias/v1";
  const VARIABLE_FIELD = "variableOperationalSpend";
  const VENTANAS = Object.freeze([7, 30, 90, 365]);

  const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const text = (value) => String(value ?? "").trim();

  function addDays(iso, days) {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  /** El lunes de la semana de un día (AAAA-MM-DD). */
  function lunes(iso) {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    return date.toISOString().slice(0, 10);
  }

  /**
   * Por qué la previsión pone ese día, en palabras del hogar. Lee el `source` que deja canonical-timing.js (y el motor diario) y,
   * si no lo reconoce, la confianza. El texto no inventa: si no sabe, dice «previsto por el plan».
   */
  function porQueFecha(source, confidence) {
    const s = text(source).toLowerCase();
    if (s.startsWith("día aprendido")) return "aprendido de los extractos: el día más tardío de los últimos meses, por prudencia";
    if (s === "regla local") return "regla de la casa: el día 1";
    if (s === "regla salario día 25") return "regla de la casa: el día 25, a propósito más tarde de lo habitual";
    if (s === "regla nómina principal") return "regla de la casa: el último día del mes";
    if (s === "regla bono diciembre" || s === "regla bonus") return "regla de la casa para las pagas extra";
    if (s === "regla gasto fin de mes") return "regla de la casa: a fin de mes";
    if (s.startsWith("estimación alisada")) return "día estimado: sin día conocido, la app lo pone el 8";
    if (s === "movimiento real identificado") return "visto en un extracto";
    if (s === "día de cargo propuesto y aceptado") return "el día que aceptasteis para este recibo";
    if (s === "día de cargo indicado") return "el día que indicasteis para este recibo";
    if (confidence === "observed") return "visto en los extractos";
    if (confidence === "declared") return "el día que indicasteis";
    if (confidence === "rule") return "regla de la casa";
    if (confidence === "estimated") return "día estimado";
    return "previsto por el plan";
  }

  /** Cierto: día conocido (regla, indicado, aprendido o visto). Probable: día estimado. */
  function certeza(confidence) {
    return ["observed", "declared", "rule"].includes(confidence) ? "cierto" : "probable";
  }

  /**
   * Las ocurrencias de la ventana [today, today + dias] a partir de las filas diarias. El gasto variable no es una ocurrencia (no
   * tiene día): se suma por semana. Las transferencias entre cuentas no cambian el total: solo se cuentan.
   */
  function build(rows, options = {}) {
    const today = text(options.today);
    const dias = VENTANAS.includes(Number(options.dias)) ? Number(options.dias) : 30;
    const floor = Number(options.floor) || 0;
    const hasta = addDays(today, dias);
    const tramo = (Array.isArray(rows) ? rows : []).filter((row) => row && row.date >= today && row.date <= hasta && Number.isFinite(Number(row.total)));
    const items = [];
    const variable = new Map();
    let traspasos = 0;
    let masJusto = null;
    const porId = new Map();
    tramo.forEach((row) => {
      const events = Array.isArray(row.events) ? row.events : [];
      const points = Array.isArray(row.points) ? row.points : [];
      // points[0] es la apertura del día; points[i + 1] es el saldo tras events[i] (canonical-daily-engine.js buildRows).
      points.forEach((point) => {
        const total = Number(point?.total);
        if (Number.isFinite(total) && (!masJusto || total < masJusto.total)) masJusto = { date: row.date, total: round2(total), margen: round2(total - floor) };
      });
      events.forEach((event, index) => {
        const amount = round2(Math.abs(Number(event?.amount || 0)));
        if (!(amount >= 0.5)) return;
        if (event.kind === "transfer") { traspasos += 1; return; }
        if (event.field === VARIABLE_FIELD) {
          const clave = lunes(row.date);
          variable.set(clave, round2((variable.get(clave) || 0) + amount));
          return;
        }
        const point = points[index + 1] || {};
        const despues = Number.isFinite(Number(point.total)) ? round2(Number(point.total)) : round2(Number(row.total));
        const antes = Number.isFinite(Number(point.beforeTotal)) ? Number(point.beforeTotal) : despues;
        const label = text(event.label) || "Sin nombre";
        const kind = event.kind === "income" ? "income" : "outflow";
        // Identidad estable entre repintados: nombre, mes y tipo (y un ordinal si se repite en el mismo mes). Se mantiene tal cual (la UI y las pruebas
        // la usan); desde PV-2 (18/12/2026) el evento lleva además `serie`, la clave de la partida, que es la que identifica la serie de verdad.
        const base = `${kind}|${label}|${row.date.slice(0, 7)}`;
        const n = (porId.get(base) || 0) + 1;
        porId.set(base, n);
        items.push({
          id: n > 1 ? `${base}|${n}` : base,
          date: row.date,
          label,
          serie: text(event.serie), // PV-2: clave de la partida (`tipo|id`); vacía si el motor no la lleva (ejecución guardada antes de este cambio)
          mes: /^\d{4}-\d{2}$/.test(text(event.mes)) ? text(event.mes) : row.date.slice(0, 7), // fase 4: el mes de la ocurrencia (movida al 1-10 del siguiente, sigue siendo de su mes)
          kind,
          amount,
          confidence: text(event.confidence) || "estimated",
          source: text(event.source),
          certeza: certeza(event.confidence),
          porQue: porQueFecha(event.source, event.confidence),
          saldoDespues: despues,
          bajoSuelo: despues < floor - 0.5,
          cruzaSuelo: antes >= floor - 0.5 && despues < floor - 0.5,
        });
      });
    });
    const entra = round2(items.filter((item) => item.kind === "income").reduce((sum, item) => sum + item.amount, 0));
    const sale = round2(items.filter((item) => item.kind === "outflow").reduce((sum, item) => sum + item.amount, 0));
    const variableTotal = round2([...variable.values()].reduce((sum, value) => sum + value, 0));
    return {
      schema: SCHEMA_ID,
      desde: today,
      hasta,
      dias,
      floor,
      items,
      entra,
      sale,
      variable: [...variable.entries()].map(([semana, amount]) => ({ semana, amount })),
      variableTotal,
      traspasos,
      masJusto,
    };
  }

  /** Filtros combinables: tipo (todo, cobros, pagos), solo lo de día estimado, desde un importe y una búsqueda por nombre. */
  function filtrar(items, filtros = {}) {
    const tipo = ["cobros", "pagos"].includes(filtros.tipo) ? filtros.tipo : "todo";
    const desde = Number(filtros.desde) || 0;
    const busca = text(filtros.busca).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    return (Array.isArray(items) ? items : []).filter((item) => {
      if (tipo === "cobros" && item.kind !== "income") return false;
      if (tipo === "pagos" && item.kind !== "outflow") return false;
      if (filtros.revisar && item.certeza !== "probable") return false;
      if (desde > 0 && item.amount < desde) return false;
      if (busca && !item.label.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(busca)) return false;
      return true;
    });
  }

  /** Por semana (lunes) o por mes (AAAA-MM), en orden, con el neto de cada grupo. */
  function agrupar(items, modo = "semana") {
    const grupos = new Map();
    (Array.isArray(items) ? items : []).forEach((item) => {
      const clave = modo === "mes" ? item.date.slice(0, 7) : lunes(item.date);
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(item);
    });
    return [...grupos.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([clave, lista]) => ({
      clave,
      items: lista,
      neto: round2(lista.reduce((sum, item) => sum + (item.kind === "income" ? 1 : -1) * item.amount, 0)),
    }));
  }

  /** Semana para 7 y 30 días; mes para 90 días y 12 meses. */
  function modoPara(dias) {
    return Number(dias) > 30 ? "mes" : "semana";
  }

  // ---- Preparación de la fase B (5/12/2026, el hogar: «sí, sigue con la preparación de la fase B») ------------------------------
  // Sigue siendo solo lectura. El evento del motor no lleva la partida de la que sale; en vez de tocar el motor (y la previsión
  // que se enseña el 22/12), la identidad se resuelve aquí: el nombre de la línea frente a las partidas del plan de ese mes. Si el
  // nombre no señala UNA sola partida, no se adivina: sin partida, sin historial.

  /** La clave de la partida si exactamente una candidata tiene ese nombre; si no, "". candidatos: [{ label, key }]. */
  function resolverSerie(label, candidatos) {
    const nombre = text(label).toLowerCase();
    if (!nombre) return "";
    const claves = [...new Set((Array.isArray(candidatos) ? candidatos : []).filter((c) => text(c?.label).toLowerCase() === nombre).map((c) => text(c.key)).filter(Boolean))];
    return claves.length === 1 ? claves[0] : "";
  }

  /** Los últimos N movimientos reales (antes de hoy), del más reciente al más antiguo. movs: [{ date, amount }]. */
  function ultimosReales(movs, options = {}) {
    const hoy = text(options.today);
    const n = Math.max(1, Number(options.n) || 3);
    return (Array.isArray(movs) ? movs : [])
      .map((m) => ({ date: text(m?.date).slice(0, 10), amount: round2(Math.abs(Number(m?.amount || 0))) }))
      .filter((m) => /^\d{4}-\d{2}-\d{2}$/.test(m.date) && (!hoy || m.date < hoy) && m.amount >= 0.5)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
      .slice(0, n);
  }

  function mediana(values) {
    const v = values.slice().sort((a, b) => a - b);
    if (!v.length) return 0;
    const mid = Math.floor(v.length / 2);
    return v.length % 2 ? v[mid] : round2((v[mid - 1] + v[mid]) / 2);
  }

  /**
   * El día y el importe previstos frente a los últimos reales. Día: «prudente» si la previsión cuenta el cobro más tarde (o el cargo
   * antes) que todos los reales; «optimista» al revés; «en línea» dentro del rango. Importe: cuánto se aparta de la mediana de los
   * reales y si pasa del 10 % (el umbral de la lista D-N74, criterio B2). Con menos de dos reales no se juzga: se enseñan y ya.
   */
  function contraste(item, reales, options = {}) {
    const umbral = Number(options.umbral) || 0.10;
    const lista = Array.isArray(reales) ? reales : [];
    if (lista.length < 2 || !item) return { juzga: false, dias: lista.map((r) => Number(r.date.slice(8, 10))), lectura: "", desvio: null, fuera: false, mediana: null };
    const dias = lista.map((r) => Number(r.date.slice(8, 10)));
    const previsto = Number(text(item.date).slice(8, 10));
    const min = Math.min(...dias);
    const max = Math.max(...dias);
    let lectura = "en línea";
    if (item.kind === "income") lectura = previsto > max ? "prudente" : previsto < min ? "optimista" : "en línea";
    else lectura = previsto < min ? "prudente" : previsto > max ? "optimista" : "en línea";
    const med = mediana(lista.map((r) => r.amount));
    const desvio = med > 0 ? round2((Number(item.amount) - med) / med) : null;
    return { juzga: true, dias, lectura, desvio, fuera: desvio !== null && Math.abs(desvio) > umbral, mediana: med };
  }

  /**
   * N167 (16/12/2026): «cayó cerca del día previsto, 3 de 3». De los últimos reales de la partida, cuántos cayeron a ±`tolerancia` días
   * del día que la previsión usa hoy (el día del mes, con la vuelta de fin de mes). Es una LECTURA APROXIMADA de la fiabilidad de la
   * fecha, no el acierto histórico de la previsión: no se guardan las fechas que la previsión dio en el pasado, así que se compara con
   * la fecha de ahora. Con menos de dos reales no se dice nada (nunca un porcentaje con tres datos). Pura.
   * Compara el día del MES: solo juzga lo que cae una vez al mes en meses seguidos (26/12/2026); en un semestral o con varios cargos en un
   * mes engañaría. Mide días de calendario
   * hasta la fecha prevista más cercana, con la longitud real de cada mes; si lo previsto es fin de mes, vale el último día de cualquiera.
   */
  function fiabilidad(item, reales, options) {
    const tolerancia = Math.max(0, Number((options || {}).tolerancia ?? 2));
    const lista = Array.isArray(reales) ? reales : [];
    const fecha = text(item && item.date);
    const previsto = Number(fecha.slice(8, 10));
    const meses = lista.map((r) => Number(text(r.date).slice(0, 4)) * 12 + Number(text(r.date).slice(5, 7))).sort((a, b) => a - b);
    const mensual = meses.every((mes, i) => i === 0 || mes - meses[i - 1] === 1);
    if (lista.length < 2 || !previsto || !mensual) return { juzga: false, n: lista.length, cerca: 0, texto: "", nivel: "sin" };
    const largo = (anyo, mes) => new Date(Date.UTC(anyo, mes, 0)).getUTCDate(); // mes de 1 a 12; 0 y 13 caen en el año de al lado
    const objetivos = previsto === largo(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7))) ? [previsto, 31] : [previsto];
    const distancia = (iso) => {
      const [anyo, mes, dia] = iso.slice(0, 10).split("-").map(Number);
      const real = Date.UTC(anyo, mes - 1, dia);
      return Math.min(...[mes - 1, mes, mes + 1].flatMap((m) => objetivos.map((d) => Math.abs(Date.UTC(anyo, m - 1, Math.min(d, largo(anyo, m))) - real) / 86400000)));
    };
    const cerca = lista.filter((r) => distancia(text(r.date)) <= tolerancia).length;
    const nivel = cerca === lista.length ? "alta" : cerca * 2 >= lista.length ? "media" : "baja";
    return { juzga: true, n: lista.length, cerca, texto: `${cerca} de ${lista.length}`, nivel };
  }

  /**
   * N165 (16/12/2026, recortada): de qué naturaleza parece una partida, mirando hasta 24 meses de sus movimientos reales. Solo una LECTURA
   * orientativa (la app propone, no decide): no se guarda ni cambia lo que hace la previsión. `desde` es el primer movimiento de TODA la
   * app, para no tomar por «puntual» lo que simplemente empezó a cargarse hace poco. Con menos de 6 meses de historia, «sin».
   *   fija: sale casi todos los meses (≥ 80 %) con importe parecido (variación ≤ 15 %) · variable: casi todos los meses, importe que varía ·
   *   estacional: solo en unos pocos meses del año (≤ 4) y cada uno repetido en años distintos · puntual: una o dos veces · irregular: el resto.
   * @param {Array<{date: string, amount: number}>} movs
   * @param {{ today?: string, desde?: string, meses?: number }} [opciones]
   */
  function naturaleza(movs, opciones) {
    const op = opciones || {};
    const hoy = text(op.today).slice(0, 10);
    const desde = text(op.desde).slice(0, 10);
    const ventana = Math.max(6, Number(op.meses) || 24);
    const indice = (iso) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
    const sin = (motivo) => ({ tipo: "sin", motivo, meses: 0, conImporte: 0 });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(hoy) || !/^\d{4}-\d{2}-\d{2}$/.test(desde)) return sin("falta saber desde cuándo hay movimientos");
    const W = Math.min(ventana, indice(hoy) - indice(desde) + 1);
    if (W < 6) return sin(`solo hay ${Math.max(0, W)} ${W === 1 ? "mes" : "meses"} de movimientos; hacen falta al menos 6`);
    const primero = indice(hoy) - W + 1;
    const porMes = new Map();
    (Array.isArray(movs) ? movs : []).forEach((m) => {
      const fecha = text(m && m.date).slice(0, 10);
      const importe = Math.abs(Number(m && m.amount) || 0);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoy || importe < 0.5 || indice(fecha) < primero) return;
      porMes.set(fecha.slice(0, 7), round2((porMes.get(fecha.slice(0, 7)) || 0) + importe));
    });
    const k = porMes.size;
    const base = { meses: W, conImporte: k };
    if (!k) return { ...base, tipo: "sin", motivo: `ningún movimiento de esta partida en los últimos ${W} meses` };
    const valores = [...porMes.values()];
    const media = valores.reduce((a, b) => a + b, 0) / k;
    const cv = media > 0 ? Math.sqrt(valores.reduce((a, b) => a + (b - media) ** 2, 0) / k) / media : 0;
    const calendario = new Map();
    [...porMes.keys()].forEach((mes) => {
      const m = mes.slice(5, 7);
      if (!calendario.has(m)) calendario.set(m, new Set());
      calendario.get(m).add(mes.slice(0, 4));
    });
    const casiSiempre = k / W >= 0.8;
    const repetidos = [...calendario.values()].every((anios) => anios.size >= 2);
    const nombres = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
    const estacional = W >= 13 && !casiSiempre && calendario.size <= 4 && repetidos;
    const dichos = [...calendario.keys()].sort().map((m) => nombres[Number(m) - 1]);
    if (casiSiempre && cv <= 0.15) return { ...base, tipo: "fija", cv: round2(cv), motivo: `sale ${k} de ${W} meses con un importe parecido` };
    if (casiSiempre) return { ...base, tipo: "variable", cv: round2(cv), motivo: `sale ${k} de ${W} meses, pero el importe cambia bastante` };
    if (estacional) return { ...base, tipo: "estacional", motivo: `solo en ${dichos.join(", ").replace(/, ([^,]*)$/, " y $1")}, repetido en años distintos` };
    if (k <= 2) return { ...base, tipo: "puntual", motivo: `${k === 1 ? "una sola vez" : "dos veces"} en ${W} meses` };
    return { ...base, tipo: "irregular", motivo: `sale ${k} de ${W} meses, sin un patrón claro` };
  }

  /**
   * N90 (D-N81, 8/12/2026, arreglo E1 de H7): de cuándo es la previsión. Solo lee: no cambia ninguna cifra. Devuelve desde qué saldo y
   * qué extracto parte, y dos avisos que el hogar no podía ver: (1) los pagos sin día conocido que la app pone el día 8 por convención
   * («estimación alisada», canonical-timing.js) en la fecha que se esté explicando —si el punto más bajo cae un día 8, suele ser por eso—, y
   * (2) los pagos previstos para hoy cuando el extracto es anterior a hoy: si alguno ya se cobró, el saldo de hoy ya lo descuenta y la
   * previsión lo resta otra vez. rows: filas del motor diario ({ date, events }); fecha: el día que se explica (punto más bajo o momento
   * más justo).
   */
  function anclaje(rows, options = {}) {
    const today = text(options.today);
    const saldo = /^\d{4}-\d{2}-\d{2}/.test(text(options.balanceDate)) ? text(options.balanceDate).slice(0, 10) : "";
    const extracto = /^\d{4}-\d{2}-\d{2}/.test(text(options.lastMovement)) ? text(options.lastMovement).slice(0, 10) : "";
    const fecha = text(options.fecha);
    const lista = Array.isArray(rows) ? rows : [];
    const pagos = (date, filtro) => {
      const row = lista.find((item) => item && item.date === date);
      const eventos = (row?.events || []).filter((event) => event && event.kind === "outflow" && Number(event.amount) > 0 && filtro(event));
      return { n: eventos.length, importe: round2(eventos.reduce((sum, event) => sum + Number(event.amount), 0)) };
    };
    const alisado = (event) => text(event.source).toLowerCase().startsWith("estimación alisada");
    const dia8 = fecha ? pagos(fecha, alisado) : { n: 0, importe: 0 };
    const hoy = today && extracto && extracto < today ? pagos(today, (event) => text(event.confidence || "estimated") === "estimated") : { n: 0, importe: 0 };
    const dias = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
    return {
      saldo: saldo || null,
      extracto: extracto || null,
      diasExtracto: extracto && today ? Math.max(0, dias(extracto, today)) : null,
      fecha: fecha || null,
      dia8,
      hoy,
    };
  }

  /**
   * N163 (15/12/2026, solo lectura): cotejo de los pagos del mapa anual (canonical-large-payments.js) con lo que la previsión de caja cuenta
   * en la Agenda. Casa por nombre (sin mayúsculas) y mes, solo con salidas; si hay varias ese mes, suma los importes y toma la primera fecha.
   * No decide cuál es la verdad: dice si coinciden. Lo que no casa no aparece (no se avisa de lo que no se sabe comparar).
   * pagos: [{ id, label, monthKey, day, amount }]; items: las ocurrencias de build() (con dias 365). Devuelve { [id]: { fecha, dia, certeza,
   * porQue, importe, coincideDia (null si el mapa no tiene día), coincideImporte (null si no tiene importe) } }.
   */
  function cotejar(pagos, items) {
    const salidas = (Array.isArray(items) ? items : []).filter((item) => item && item.kind === "outflow");
    const porClave = new Map();
    salidas.forEach((item) => {
      const clave = `${text(item.label).toLowerCase()}|${text(item.date).slice(0, 7)}`;
      if (!porClave.has(clave)) porClave.set(clave, []);
      porClave.get(clave).push(item);
    });
    const salida = {};
    (Array.isArray(pagos) ? pagos : []).forEach((pago) => {
      const lista = porClave.get(`${text(pago?.label).toLowerCase()}|${text(pago?.monthKey)}`);
      if (!pago?.id || !lista?.length) return;
      const orden = lista.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
      const primero = orden[0];
      const importe = round2(orden.reduce((sum, item) => sum + item.amount, 0));
      const tieneDia = Number.isFinite(Number(pago.day)) && Number(pago.day) > 0;
      const tieneImporte = pago.amount !== null && pago.amount !== undefined && Number.isFinite(Number(pago.amount));
      salida[pago.id] = {
        fecha: primero.date,
        dia: Number(primero.date.slice(8, 10)),
        certeza: primero.certeza,
        porQue: primero.porQue,
        importe,
        coincideDia: tieneDia ? orden.some((item) => Number(item.date.slice(8, 10)) === Number(pago.day)) : null,
        coincideImporte: tieneImporte ? Math.abs(importe - Number(pago.amount)) <= 0.5 : null,
      };
    });
    return salida;
  }

  /**
   * N96 (15/12/2026): metas con fecha que caen dentro de la ventana de la Agenda. Son HITOS informativos, no salidas de caja: el
   * dinero de una meta ya está ahorrado (o no) y no sale el día de la fecha, así que no entran en «entra/sale» ni en «saldo después».
   * Una meta vencida con algo por reunir se incluye marcada (`vencida`), porque es lo que más conviene ver. Pura: no lee ni guarda nada.
   */
  function metas(goals, opciones) {
    const { today, dias } = /** @type {{ today?: string, dias?: number }} */ (opciones || {});
    const hoy = text(today);
    const limite = addDays(hoy, Number(dias) || 0);
    return (Array.isArray(goals) ? goals : [])
      .filter((goal) => goal && goal.type !== "emergency" && (goal.status === undefined || goal.status === "active"))
      .map((goal) => {
        const target = Math.max(0, round2(goal.target));
        const saved = Math.max(0, round2(goal.saved));
        return { id: text(goal.id), nombre: text(goal.name) || "Objetivo", fecha: text(goal.targetDate).slice(0, 10), target, saved, falta: round2(Math.max(0, target - saved)) };
      })
      .filter((meta) => /^\d{4}-\d{2}-\d{2}$/.test(meta.fecha) && meta.target > 0 && meta.falta > 0 && meta.fecha <= limite)
      .map((meta) => ({ ...meta, vencida: meta.fecha < hoy, pct: Math.min(100, Math.round((meta.saved / meta.target) * 100)) }))
      .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
  }

  /**
   * N164 (16/12/2026): «Por revisar», lo que la previsión no sabe del todo, en una sola lista corta y ordenada por lo que pesa. Reúne
   * tres fuentes que ya existían y estaban en sitios distintos: lo que debía llegar y no consta (Esperados), lo que os deben y la
   * previsión no cuenta (adelantos: sin fecha, vencido, ya llegado sin emparejar) y los días estimados de la Agenda. Pura y de solo
   * lectura: cada fila dice a dónde ir a resolverla, no la resuelve.
   * @param {{ items?: any[], esperados?: any[], adelantos?: any, max?: number }} [entrada]
   */
  function porRevisar(entrada) {
    const { items = [], esperados = [], adelantos = null, max = 5 } = entrada || {};
    const filas = [];
    (Array.isArray(esperados) ? esperados : []).forEach((e) => {
      filas.push({
        tipo: "retrasada", id: `esp|${text(e.id)}`, titulo: text(e.label) || "Sin nombre", importe: round2(Math.abs(Number(e.plannedAmount) || 0)),
        detalle: `Debía ${e.kind === "income" ? "llegar" : "cargarse"} el ${text(e.expectedDate)} y no consta (${Number(e.daysLate) || 0} ${Number(e.daysLate) === 1 ? "día" : "días"})`,
        nav: "home", verbo: "Responder en Hoy",
      });
    });
    const adel = adelantos || {};
    const quien = (a) => text(a.quien) || "Un adelanto";
    (adel.vencidos || []).forEach((a) => filas.push({ tipo: "vencido", id: `ade|${text(a.id)}`, titulo: quien(a), importe: round2(a.importe), detalle: `Lo esperabais el ${text(a.fecha)} y ya pasó: la previsión no lo cuenta`, nav: "movements", verbo: "Ver en Movimientos" }));
    (adel.sinFecha || []).forEach((a) => filas.push({ tipo: "sin-fecha", id: `ade|${text(a.id)}`, titulo: quien(a), importe: round2(a.importe), detalle: "Os lo deben, pero sin fecha: la previsión no lo cuenta", nav: "movements", verbo: "Ponerle fecha" }));
    (adel.yaLlegados || []).forEach((a) => filas.push({ tipo: "llegado", id: `ade|${text(a.id)}`, titulo: quien(a), importe: round2(a.importe), detalle: "Parece haber llegado ya: falta emparejarlo", nav: "movements", verbo: "Emparejar en Movimientos" }));
    const vistos = new Set();
    (Array.isArray(items) ? items : []).filter((item) => item.certeza === "probable").forEach((item) => {
      const clave = text(item.label).toLowerCase();
      if (vistos.has(clave)) return;
      vistos.add(clave);
      filas.push({ tipo: "estimado", id: `est|${text(item.id)}`, titulo: text(item.label), importe: round2(item.amount), detalle: `La previsión lo pone el ${text(item.date)} por estimación (${text(item.porQue)})`, nav: "planificacion-partidas", verbo: "Decir el día", fecha: text(item.date) });
    });
    filas.sort((a, b) => b.importe - a.importe || (a.id < b.id ? -1 : 1));
    const tope = Math.max(1, Number(max) || 5);
    return { total: filas.length, filas: filas.slice(0, tope), mas: Math.max(0, filas.length - tope) };
  }

  // ---- PV-1 (18/12/2026; D-PV b, d, e respondidas «sí»): mover una ocurrencia a otro día SOLO ESTA VEZ -------------------------------------------------
  // Generaliza el aplazamiento de «Llegará tarde» (clave `serie|mes`): cualquier día del MISMO mes (no hacia el pasado), cobro o pago, fecha cierta o estimada.
  // No toca la partida (la fecha de los demás meses no cambia) ni el importe (eso es «Ajustar» › «Solo este mes», N162). Almacén `ocurrencia-fechas`, en la
  // copia y la nube (BACKUP_LOCAL_STORES). Un movimiento real casado ese mes manda sobre el ajuste (canonical-timing.js): el ajuste caduca solo al llegar el real.
  const FECHAS_STORE = "ocurrencia-fechas";
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const claveFecha = (serie, mes) => `${text(serie)}|${text(mes)}`;

  // Fase 4 de «Llegará tarde» (20/12/2026; decisión del propietario del 19/12, opción a, y de Codex): desde «Llegará tarde» (cargos) y «Aún no» (cobros)
  // la fecha puede caer hasta el DÍA 10 INCLUSIVE del mes siguiente al de la ocurrencia. La ocurrencia sigue siendo de su mes (clave `serie|mes`): en
  // presupuesto y cierre cuenta en su mes; solo cambia el día en que la previsión diaria la descuenta. El selector de «Solo esta vez» de la Agenda sigue
  // limitado al mismo mes (validarMovimiento sin `margen`).
  const DIA_LIMITE_SIGUIENTE = 10;
  function mesSiguiente(mes) {
    const [y, m] = text(mes).split("-").map(Number);
    return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  }
  /** El último día admitido desde «Llegará tarde» / «Aún no»: el 10 del mes siguiente (diciembre → 10 de enero del año siguiente). */
  function limiteLlegaraTarde(mes) {
    return /^\d{4}-\d{2}$/.test(text(mes)) ? `${mesSiguiente(mes)}-${String(DIA_LIMITE_SIGUIENTE).padStart(2, "0")}` : "";
  }
  /** Lo que el almacén admite para la ocurrencia de `mes`: un día de su mes o, como mucho, el 10 del siguiente. */
  function dentroDelMargen(mes, date) {
    const d = text(date);
    return ISO.test(d) && (d.slice(0, 7) === text(mes) || (d.slice(0, 7) === mesSiguiente(mes) && d <= limiteLlegaraTarde(mes)));
  }

  function normalizarFechas(raw) {
    const moves = {};
    const origen = raw && typeof raw === "object" && raw.moves && typeof raw.moves === "object" && !Array.isArray(raw.moves) ? raw.moves : {};
    Object.entries(origen).forEach(([clave, v]) => {
      const m = /^(.+)\|(\d{4}-\d{2})$/.exec(clave);
      if (!m || !v || !ISO.test(text(v.date)) || !dentroDelMargen(m[2], text(v.date))) return;
      moves[clave] = { date: text(v.date), from: ISO.test(text(v.from)) ? text(v.from) : "", at: text(v.at) };
    });
    return { moves };
  }

  /**
   * Qué pasaría al mover: `ok` si se puede; `adelanto` si es un COBRO que se adelanta (D-PV e: avisar y pedir un segundo toque); `motivo` si no se puede.
   * `mes` es el de la ocurrencia (por defecto, el de `from`; una ocurrencia ya movida al mes siguiente sigue siendo de su mes). Sin `margen` (la Agenda,
   * «Solo esta vez»): un día del mismo mes, de hoy en adelante. Con `margen: "dia10"` (solo desde «Llegará tarde» / «Aún no»): de MAÑANA en adelante y hasta
   * el día 10 inclusive del mes siguiente (`mas-alla-del-10` si se pasa; `limite` dice cuál es).
   * @param {{kind?: "income"|"outflow"|"expense", from?: string, to?: string, today?: string, mes?: string, margen?: string}} [datos]
   */
  function validarMovimiento({ kind, from, to, today, mes = "", margen = "" } = {}) {
    if (!ISO.test(text(from)) || !ISO.test(text(to))) return { ok: false, motivo: "fecha-no-valida" };
    const delMes = /^\d{4}-\d{2}$/.test(text(mes)) ? text(mes) : text(from).slice(0, 7);
    if (margen === "dia10") {
      const limite = limiteLlegaraTarde(delMes);
      if (text(to) <= text(today)) return { ok: false, motivo: "pasado", limite };
      if (text(to) < `${delMes}-01`) return { ok: false, motivo: "otro-mes", limite };
      if (text(to) > limite) return { ok: false, motivo: "mas-alla-del-10", limite };
      if (text(to) === text(from)) return { ok: false, motivo: "igual", limite };
      return { ok: true, adelanto: kind === "income" && text(to) < text(from), limite, otroMes: text(to).slice(0, 7) !== delMes };
    }
    if (text(to).slice(0, 7) !== delMes) return { ok: false, motivo: "otro-mes" };
    if (text(to) < text(today)) return { ok: false, motivo: "pasado" };
    if (text(to) === text(from)) return { ok: false, motivo: "igual" };
    return { ok: true, adelanto: kind === "income" && text(to) < text(from) };
  }

  /** PV-1 (24/12/2026): la Agenda admite lo mismo que «Llegará tarde», pero solo al pasar de mes; dentro del mes sigue valiendo hoy. */
  function margenAgenda(mes, to) {
    return text(to).slice(0, 7) === text(mes) ? "" : "dia10";
  }

  /** Guarda la fecha movida. Del mismo mes; con `margen: "dia10"` (solo «Llegará tarde» / «Aún no»), también del 1 al 10 del mes siguiente. */
  function moverFecha(store, serie, mes, date, { from = "", now = "", margen = "" } = {}) {
    const actual = normalizarFechas(store);
    const admitida = margen === "dia10" ? dentroDelMargen(mes, date) : ISO.test(text(date)) && text(date).slice(0, 7) === text(mes);
    if (!text(serie) || !/^\d{4}-\d{2}$/.test(text(mes)) || !admitida) return actual;
    return { moves: { ...actual.moves, [claveFecha(serie, mes)]: { date: text(date), from: ISO.test(text(from)) ? text(from) : "", at: text(now) } } };
  }

  function quitarFecha(store, serie, mes) {
    const moves = { ...normalizarFechas(store).moves };
    delete moves[claveFecha(serie, mes)];
    return { moves };
  }

  function fechaMovida(store, serie, mes) {
    return normalizarFechas(store).moves[claveFecha(serie, mes)] || null;
  }

  /** Los ajustes ya inertes (su día pasó hace más de `dias`): se pueden podar. Los vigentes no se tocan. */
  function podarFechas(store, today, dias = 90) {
    const limite = addDays(text(today), -Math.max(1, Number(dias) || 90));
    const moves = {};
    Object.entries(normalizarFechas(store).moves).forEach(([k, v]) => { if (v.date >= limite) moves[k] = v; });
    return { moves };
  }

  /** Lo movido que sigue vigente (día de hoy en adelante), para el libro de ajustes: [{ clave, serie, mes, date, from }]. */
  function fechasVigentes(store, today) {
    return Object.entries(normalizarFechas(store).moves).filter(([, v]) => v.date >= text(today))
      .map(([clave, v]) => ({ clave, serie: clave.slice(0, clave.lastIndexOf("|")), mes: clave.slice(-7), date: v.date, from: v.from }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.clave.localeCompare(b.clave));
  }

  // ---- PV-3 (18/12/2026): el estado de una ocurrencia, UNA sola verdad -----------------------------------------------------------------------------------
  // Hoy «¿ha llegado?» solo se responde desde la bandeja de Hoy (WP-14/27) y solo cuando el día ya venció. Aquí se define el estado de cualquier ocurrencia y las respuestas
  // que se pueden dar desde la Agenda: llegó (por lo previsto o por otro importe), mover a otro día (PV-1), no llegará ESTE mes (la partida sigue) y deshacer. No inventa un
  // almacén nuevo: «llegó» es el real de la partida, «no llegará» es el mes anulado de la partida y «mover» es el almacén de PV-1; solo los junta y los nombra.
  const ESTADOS = Object.freeze({ previsto: "Previsto", movido: "Movido por vosotros", tarde: "Llegará tarde", llego: "Ya llegó", "no-llegara": "No llegará este mes" });
  const RESPUESTAS = Object.freeze(["llego", "llegoOtro", "mover", "noLlegara", "deshacer"]);

  /**
   * Prioridad: anulada > llegó > movida > aplazada («Llegará tarde» sin fecha) > previsto. Todo opcional: sin datos, «previsto».
   * Fase 4 (20/12/2026, Codex): UNA sola regla, la del motor (canonical-timing.js `deferred`): lo movido es una fecha que eligió el hogar y manda
   * sobre el aplazamiento automático, que es una suposición. Antes «tarde» iba delante y la etiqueta y la cifra hablaban de días distintos.
   */
  function estadoOcurrencia({ anulada = false, real = null, aplazadaHasta = "", movida = null } = {}) {
    if (anulada) return { id: "no-llegara", texto: ESTADOS["no-llegara"] };
    if (real !== null && real !== undefined && Number.isFinite(Number(real))) return { id: "llego", texto: ESTADOS.llego, importe: round2(real) };
    if (movida && text(movida.date)) return { id: "movido", texto: `${ESTADOS.movido}: el ${text(movida.date)}`, date: text(movida.date), from: text(movida.from) };
    if (text(aplazadaHasta)) return { id: "tarde", texto: `${ESTADOS.tarde} (se vuelve a mirar el ${text(aplazadaHasta)})`, hasta: text(aplazadaHasta) };
    return { id: "previsto", texto: ESTADOS.previsto };
  }

  // Por debajo de 2^45 € (unos 35 billones) pasar a céntimos y volver devuelve siempre el mismo importe; más arriba, no («…409,93» se guardaría «…409,94»).
  const IMPORTE_LIMITE = 2 ** 45;

  /** Solo para un texto que el lector ya ha dado por bueno. Un único grupo de puntos de miles («1.234») no son decimales: el mismo contrato que el lector. */
  function masDeDosDecimales(importe) {
    if (typeof importe !== "string") return false;
    const cifras = importe.replace(/[^\d.,]/g, "");
    return !/^\d{1,3}(\.\d{3})+$/.test(cifras) && /[.,]\d{3,}$/.test(cifras);
  }

  /**
   * Qué hay que hacer con una respuesta dada desde la Agenda (la pantalla lo ejecuta, con deshacer). Puro: no escribe nada.
   * @param {{item?: any, respuesta?: string, today?: string, importe?: number|string|null, fecha?: string|null, margen?: string, leerImporte?: (texto: string) => number|null}} [entrada]
   */
  function resolverOcurrencia({ item, respuesta, today, importe = null, fecha = null, margen = "", leerImporte } = {}) {
    if (!RESPUESTAS.includes(respuesta)) return { ok: false, motivo: "respuesta-desconocida" };
    const serie = text(item?.serie);
    const date = text(item?.date);
    if (!serie || !ISO.test(date)) return { ok: false, motivo: "sin-serie" }; // una línea sin la clave de su partida (ejecución guardada antes de PV-2) no se puede responder
    const kind = item.kind === "income" ? "income" : "outflow";
    // Una ocurrencia movida al mes siguiente («Llegará tarde», fase 4) se pinta en su nuevo día pero sigue siendo de su mes (`item.mes`).
    const mes = /^\d{4}-\d{2}$/.test(text(item.mes)) ? text(item.mes) : date.slice(0, 7);
    const base = { ok: true, respuesta, serie, mes, kind };
    switch (respuesta) {
      case "llego":
        return { ...base, efecto: { tipo: "real", importe: round2(item.amount) } };
      case "llegoOtro": {
        // El texto lo lee quien llama con el lector de los campos de importe (ux-shell.js, WP-11). Sin lector no se adivina: se pide el importe.
        const n = typeof importe === "string" ? leerImporte?.(importe) : importe;
        if (typeof n !== "number" || !Number.isFinite(n) || n < 0) return { ok: false, motivo: "falta-importe" };
        if (n >= IMPORTE_LIMITE) return { ok: false, motivo: "importe-fuera-de-rango" };
        // No se redondea: el texto se mira tal como se escribió («12,340» también se rechaza) y el número tiene que ser un céntimo exacto.
        if (masDeDosDecimales(importe) || Math.round(n * 100) / 100 !== n) return { ok: false, motivo: "demasiados-decimales" };
        return { ...base, efecto: { tipo: "real", importe: n } };
      }
      case "mover": {
        const v = validarMovimiento({ kind, from: date, to: text(fecha), today, mes, margen });
        if (!v.ok) return { ok: false, motivo: v.motivo };
        return { ...base, adelanto: v.adelanto, efecto: { tipo: "mover", from: date, date: text(fecha) } };
      }
      case "noLlegara":
        return { ...base, efecto: { tipo: "anular-mes" } };
      default: // deshacer: devolver la ocurrencia a su fecha (lo demás se deshace con el aviso «Deshacer» de cada acción)
        return { ...base, efecto: { tipo: "mover", from: date, date: "" } };
    }
  }

  // ---- Fase 4 de «Llegará tarde» (20/12/2026): el aviso del mínimo antes de aplicar, sin volver a correr el motor ------------------------------------------
  // Mover una ocurrencia solo cambia EL DÍA de un importe que ya está en la serie diaria: entre el día de antes (incluido) y el nuevo (excluido) el saldo de
  // cierre lleva ese importe de más (un cargo) o de menos (un cobro); la apertura, entre el día siguiente al de antes y el nuevo (incluido). Nada más cambia
  // (el motor mensual y el traspaso al ahorro no dependen del día). Las pruebas contrastan esta serie con la que recalcula el motor diario entero.

  /**
   * La serie diaria con una ocurrencia desplazada de `from` a `to` (puro: devuelve filas nuevas con `total`, `checking`, `savings` y sus aperturas).
   * @param {Array<any>} rows filas del motor diario (canonical-daily-engine.js buildRows)
   * @param {{from?: string, to?: string, amount?: number, kind?: string, accountId?: string}} [mov]
   */
  function desplazarSerie(rows, { from, to, amount, kind, accountId = "checking" } = {}) {
    const lista = Array.isArray(rows) ? rows : [];
    const importe = Math.abs(Number(amount) || 0);
    if (!ISO.test(text(from)) || !ISO.test(text(to)) || from === to || !importe) return lista.slice();
    const delta = round2((kind === "income" ? -1 : 1) * importe * (to > from ? 1 : -1));
    const [a, b] = to > from ? [from, to] : [to, from];
    const cuenta = accountId === "savings" ? "savings" : "checking";
    const apertura = cuenta === "savings" ? "openingSavings" : "openingChecking";
    return lista.map((row) => {
      if (!row || !ISO.test(text(row.date))) return row;
      const cierre = row.date >= a && row.date < b;
      const abre = row.date > a && row.date <= b;
      if (!cierre && !abre) return row;
      const next = { ...row };
      if (cierre) {
        next.total = round2(Number(row.total) + delta);
        if (Number.isFinite(Number(row[cuenta]))) next[cuenta] = round2(Number(row[cuenta]) + delta);
      }
      if (abre) {
        if (Number.isFinite(Number(row.openingTotal))) next.openingTotal = round2(Number(row.openingTotal) + delta);
        if (Number.isFinite(Number(row[apertura]))) next[apertura] = round2(Number(row[apertura]) + delta);
      }
      return next;
    });
  }

  /** El punto más bajo del saldo total (cierre de cada día) entre `desde` y `hasta`, con el primer día en caso de empate (la misma regla que `lowRow`). */
  function minimoPrevisto(rows, { desde = "", hasta = "" } = {}) {
    let low = null;
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      if (!row || !ISO.test(text(row.date)) || !Number.isFinite(Number(row.total))) return;
      if (desde && row.date < desde) return;
      if (hasta && row.date > hasta) return;
      if (!low || Number(row.total) < low.importe) low = { fecha: row.date, importe: round2(Number(row.total)) };
    });
    return low;
  }

  /**
   * El aviso del mínimo: el punto más bajo de los próximos `dias` antes y después de mover. `cambia` si cambia la cifra o el día.
   * Devuelve null si la ocurrencia no está en la serie (`from` fuera del tramo calculado o sin ese evento): la pantalla lo dice y deja aplicar igual.
   * @param {{rows?: Array<any>, today?: string, serie?: string, kind?: string, from?: string, to?: string, dias?: number}} [datos]
   */
  function avisoMinimo({ rows, today, serie, kind, from, to, dias = 365 } = {}) {
    const fila = (Array.isArray(rows) ? rows : []).find((row) => row?.date === text(from));
    const tipo = kind === "income" ? "income" : "outflow";
    const evento = (fila?.events || []).find((event) => text(event?.serie) === text(serie) && event.kind === tipo);
    if (!evento || !ISO.test(text(today))) return null;
    const hasta = addDays(text(today), Math.max(1, Number(dias) || 365));
    const antes = minimoPrevisto(rows, { desde: text(today), hasta });
    const despues = minimoPrevisto(desplazarSerie(rows, { from, to, amount: evento.amount, kind: tipo, accountId: evento.accountId }), { desde: text(today), hasta });
    if (!antes || !despues) return null;
    return { antes, despues, importe: round2(Math.abs(Number(evento.amount))), diferencia: round2(despues.importe - antes.importe), cambia: antes.fecha !== despues.fecha || Math.abs(despues.importe - antes.importe) >= 0.005 };
  }

  /**
   * Qué escribir al mover desde «Llegará tarde» / «Aún no»: el almacén de PV-1 con la fecha nueva y el de respuestas SIN el aplazamiento de esa `serie|mes`
   * (lo movido manda: no quedan dos verdades). `answers` es null si no había aplazamiento (no se reescribe). Puro.
   * @param {{fechas?: any, answers?: any, serie?: string, mes?: string, from?: string, date?: string, now?: string}} [datos]
   */
  function planLlegaraTarde({ fechas, answers, serie, mes, from, date, now = "" } = {}) {
    const clave = claveFecha(serie, mes);
    const nuevasFechas = moverFecha(fechas, serie, mes, date, { from, now, margen: "dia10" });
    if (!nuevasFechas.moves[clave] || nuevasFechas.moves[clave].date !== text(date)) return { ok: false, motivo: "fecha-no-valida" };
    const aplazado = answers && typeof answers === "object" && answers.snoozes && Object.prototype.hasOwnProperty.call(answers.snoozes, clave);
    let nuevasAnswers = null;
    if (aplazado) {
      const snoozes = { ...answers.snoozes };
      delete snoozes[clave];
      nuevasAnswers = { ...answers, snoozes };
    }
    return { ok: true, clave, fechas: nuevasFechas, answers: nuevasAnswers };
  }

  // ---- Fase 4, revisión de Codex (20/12/2026): deshacer por clave, cruce de mes al poner los saldos y casación del extracto en el mes siguiente ---------------

  /** El texto guardado, leído sin normalizar (para conservar todo lo demás tal cual). Un texto ilegible cuenta como vacío. */
  function leerCrudo(raw) {
    if (raw === null || raw === undefined || raw === "") return {};
    try { const v = JSON.parse(raw); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
  }
  const igualJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

  /**
   * «Deshacer» de «Llegará tarde» / «Aún no» sin pisar lo que pasó después. `antes` y `despues` son los textos de los dos almacenes al aplicar (null = no
   * existía); `ahora`, los de este momento. Si un almacén sigue EXACTAMENTE como se dejó, vuelve a su texto de antes (byte a byte, o sin la clave si no
   * existía). Si ha cambiado otra cosa, solo se revierte la entrada de esa `serie|mes` y lo demás (otra ocurrencia movida, otra respuesta) se conserva. Si
   * la propia entrada ha cambiado desde entonces (se volvió a mover, se aplazó otra vez, llegó de otro dispositivo), no se toca nada: `invalidada`.
   * Devuelve lo que hay que escribir en cada almacén: `undefined` = no tocar, `null` = quitar la clave, texto = guardar ese texto. Puro.
   * @param {{clave?: string, antes?: {fechas?: string|null, respuestas?: string|null}, despues?: {fechas?: string|null, respuestas?: string|null}, ahora?: {fechas?: string|null, respuestas?: string|null}}} [datos]
   */
  function deshacerLlegaraTarde({ clave, antes = {}, despues = {}, ahora = {} } = {}) {
    const k = text(clave);
    const fechaDe = (raw) => leerCrudo(raw).moves?.[k] ?? null;
    const aplazadoDe = (raw) => leerCrudo(raw).snoozes?.[k] ?? null;
    const tocaRespuestas = (despues.respuestas ?? null) !== (antes.respuestas ?? null);
    if (!k) return { ok: false, invalidada: true, motivo: "sin-clave" };
    // La propia ocurrencia: si su fecha (o su aplazamiento) ya no es la que se dejó, deshacer pisaría algo posterior.
    if (!igualJson(fechaDe(ahora.fechas), fechaDe(despues.fechas))) return { ok: false, invalidada: true, motivo: "fecha-cambiada" };
    if (tocaRespuestas && !igualJson(aplazadoDe(ahora.respuestas), aplazadoDe(despues.respuestas))) return { ok: false, invalidada: true, motivo: "respuesta-cambiada" };
    const revertir = (store, campo, previa) => {
      const obj = leerCrudo(store);
      const mapa = { ...(obj[campo] && typeof obj[campo] === "object" ? obj[campo] : {}) };
      if (previa === null) delete mapa[k]; else mapa[k] = previa;
      return JSON.stringify({ ...obj, [campo]: mapa });
    };
    const fechas = (ahora.fechas ?? null) === (despues.fechas ?? null) ? (antes.fechas ?? null) : revertir(ahora.fechas, "moves", fechaDe(antes.fechas));
    const respuestas = !tocaRespuestas ? undefined
      : (ahora.respuestas ?? null) === (despues.respuestas ?? null) ? (antes.respuestas ?? null) : revertir(ahora.respuestas, "snoozes", aplazadoDe(antes.respuestas));
    return { ok: true, invalidada: false, fechas, respuestas, exacto: (ahora.fechas ?? null) === (despues.fechas ?? null) && (!tocaRespuestas || (ahora.respuestas ?? null) === (despues.respuestas ?? null)) };
  }

  /**
   * Cruce de mes al poner los saldos: lo movido EXPLÍCITAMENTE desde un mes anterior al de inicio de la previsión (`inicio`, AAAA-MM) a un día de ese mes de
   * inicio. Con los saldos de enero la previsión empieza en enero y diciembre ya no se calcula; sin esto, un cargo de diciembre movido al 8 de enero que aún
   * no ha llegado desaparecía. Solo lo movido con fecha (no los aplazamientos automáticos ni otros pendientes). Si llegó, lo descarta quien llama. Puro.
   * @returns {Array<{clave: string, serie: string, mes: string, date: string, from: string}>}
   */
  function arrastres(store, inicio) {
    const ini = text(inicio);
    if (!/^\d{4}-\d{2}$/.test(ini)) return [];
    return Object.entries(normalizarFechas(store).moves)
      .map(([clave, v]) => ({ clave, serie: clave.slice(0, clave.lastIndexOf("|")), mes: clave.slice(-7), date: v.date, from: v.from }))
      .filter((a) => a.mes < ini && a.date.slice(0, 7) === ini)
      .sort((a, b) => a.date.localeCompare(b.date) || a.clave.localeCompare(b.clave));
  }

  /**
   * Mete lo arrastrado en el mes de inicio de la entrada del motor mensual (months[0]), como hace adelantos con lo que os deben: el motor mensual lo cuenta en
   * la caja de ese mes y el diario, el día movido, con su identidad (`serie` y `mes` = el mes original). El importe en caja es exacto: se suma a la base
   * dividido por el factor que el motor le aplica (`factorIngreso` a los ingresos, `factorGasto` al gasto fijo; coche y financiación no llevan factor) y el
   * peso del evento se escala para que el reparto proporcional de canonical-daily-input.js le dé justo su importe. Sin arrastres, devuelve `months`. Puro.
   * @param {Array<any>} months
   * @param {Array<{serie: string, mes: string, date: string, kind: "income"|"expense", amount: number, label?: string, field?: string}>} lista
   * @param {{factorIngreso?: number, factorGasto?: number}} [factores]
   */
  function conArrastres(months, lista, { factorIngreso = 1, factorGasto = 1 } = {}) {
    if (!Array.isArray(months) || !months.length || !Array.isArray(lista) || !lista.length) return months;
    const inicio = text(months[0]?.monthKey);
    const validos = lista.filter((a) => a && text(a.date).slice(0, 7) === inicio && Number(a.amount) > 0 && text(a.mes) < inicio);
    if (!validos.length) return months;
    let mes = { ...months[0], arrastres: validos.map((a) => ({ serie: text(a.serie), mes: text(a.mes), date: text(a.date), kind: a.kind, amount: round2(a.amount) })) };
    const evento = (a, peso) => ({ concept: text(a.label) || "Sin nombre", serie: text(a.serie), mes: text(a.mes), amount: peso, day: Number(text(a.date).slice(8, 10)), date: text(a.date),
      dateLabel: text(a.date), source: `movido por vosotros al ${text(a.date)}`, confidence: "declared", role: "", arrastre: true });
    validos.forEach((a) => {
      const importe = round2(a.amount);
      if (a.kind === "income") {
        const f = Number(factorIngreso) > 0 ? Number(factorIngreso) : 1;
        const fila = (Number(mes.income) || 0) * f; // lo que el motor mensual pone como ingreso del mes
        const eventos = (mes.incomeEvents || []).filter((e) => Math.abs(Number(e?.amount) || 0) >= 0.005);
        const suma = eventos.reduce((s, e) => s + Math.abs(Number(e.amount)), 0);
        let base = (mes.incomeEvents || []).slice();
        let peso = importe;
        if (fila > 0 && suma > 0) peso = importe * suma / fila;
        else if (fila > 0) base = [{ concept: "Ingresos del mes", amount: round2(fila), day: 8, date: `${inicio}-08`, source: "planificación mensual", confidence: "estimated", role: "" }, ...base];
        mes = { ...mes, income: (Number(mes.income) || 0) + importe / f, incomeEvents: [evento(a, peso), ...base] };
        return;
      }
      const field = ["car", "refi"].includes(a.field) ? a.field : "fixedCoreSpend";
      const m = field === "fixedCoreSpend" ? (Number(factorGasto) > 0 ? Number(factorGasto) : 1) : 1;
      const fila = field === "fixedCoreSpend" ? Math.max(0, (Number(mes.coreSpend) || 0) - (Number(mes.variableOperationalSpend) || 0)) * m : Number(mes[field]) || 0;
      const suma = (mes.expenseEvents || []).filter((e) => e?.field === field).reduce((s, e) => s + Math.abs(Number(e.amount) || 0), 0);
      const peso = fila > 0 && suma > 0 ? importe * suma / fila : importe;
      let base = (mes.expenseEvents || []).slice();
      if (fila > 0 && !(suma > 0)) base = [{ concept: field === "car" ? "Coche" : field === "refi" ? "Financiación" : "Gastos fijos", amount: round2(fila), field, day: 8, date: `${inicio}-08`, source: "planificación mensual", confidence: "estimated", role: "" }, ...base];
      const extra = field === "fixedCoreSpend" ? { coreSpend: (Number(mes.coreSpend) || 0) + importe / m } : { [field]: (Number(mes[field]) || 0) + importe };
      mes = { ...mes, ...extra, expenseEvents: [{ ...evento(a, peso), field }, ...base] };
    });
    return [mes, ...months.slice(1)];
  }

  // Casación del extracto en el mes siguiente (la misma vara que DEC-12: ± 2 % del importe y de 3 días antes a 5 después de la fecha).
  const CASAR = Object.freeze({ tolerancia: 0.02, antes: 3, despues: 5 });
  const diasEntre = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
  function encajaCon(mov, o, { conFecha = true } = {}) {
    if (!o || o.satisfecha || !(Number(o.importe) > 0) || !ISO.test(text(mov?.date))) return false;
    const imp = Number(o.importe);
    if (Math.abs(Math.abs(Number(mov.amount)) - imp) > imp * CASAR.tolerancia + 0.005) return false;
    if (!conFecha) return true;
    if (!ISO.test(text(o.date))) return false;
    const d = diasEntre(text(o.date), text(mov.date));
    return d >= -CASAR.antes && d <= CASAR.despues;
  }

  /**
   * Un movimiento real del mes M de una partida que tiene su ocurrencia del mes ANTERIOR movida a un día de M y aún sin llegar: ¿de qué mes es?
   * - `movida` (la del mes anterior) si encaja con ella (importe ± 2 %, fecha de −3 a +5 días de la fecha movida) y no con la propia de M;
   * - `revisar` si encaja con las dos (la evidencia no decide): no se marca la de M sola; queda por revisar y el hogar elige;
   * - `""` si no encaja con la movida: se queda en su mes, como siempre (la propia de M).
   * La propia de M encaja por importe y, si su fecha es segura, también por fecha; con fecha estimada basta el importe (no hay fecha con la que descartarla).
   * @param {{movimiento?: {date: string, amount: number}, movida?: {mes: string, date: string, importe: number, satisfecha?: boolean}, propia?: {mes: string, date?: string, importe: number, satisfecha?: boolean, cierta?: boolean}}} [datos]
   */
  function imputarCruce({ movimiento, movida, propia } = {}) {
    if (!movida || !ISO.test(text(movida.date)) || text(movida.date).slice(0, 7) !== text(movimiento?.date).slice(0, 7)) return { decision: "", mes: "" };
    const aLaMovida = encajaCon(movimiento, movida);
    if (!aLaMovida) return { decision: "", mes: "" };
    const aLaPropia = Boolean(propia) && encajaCon(movimiento, propia, { conFecha: propia.cierta !== false && ISO.test(text(propia.date)) });
    if (aLaPropia) return { decision: "revisar", mes: "", candidatos: [text(movida.mes), text(propia.mes)] };
    return { decision: "movida", mes: text(movida.mes) };
  }

  return Object.freeze({ SCHEMA_ID, VENTANAS, FECHAS_STORE, ESTADOS, RESPUESTAS, DIA_LIMITE_SIGUIENTE, limiteLlegaraTarde, dentroDelMargen, desplazarSerie, minimoPrevisto, avisoMinimo, planLlegaraTarde, deshacerLlegaraTarde, arrastres, conArrastres, imputarCruce, CASAR, estadoOcurrencia, resolverOcurrencia, normalizarFechas, validarMovimiento, margenAgenda, moverFecha, quitarFecha, fechaMovida, podarFechas, fechasVigentes, build, filtrar, agrupar, modoPara, porQueFecha, certeza, lunes, resolverSerie, ultimosReales, contraste, fiabilidad, naturaleza, anclaje, cotejar, metas, porRevisar });
});
