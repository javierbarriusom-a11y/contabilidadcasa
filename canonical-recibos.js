/**
 * canonical-recibos.js
 *
 * N19 (29/11/2026, D-N66) · «Recibos que se repiten». Qué os llega cada mes, cuánto es y cuál ha cambiado. Motor puro, sin DOM ni estado
 * global: recibe los gastos ya filtrados (sin traspasos entre cuentas propias) y el día de hoy.
 *
 * Por qué no es A16-3 (`detectRecurringSubscriptions`): esa detección agrupa por concepto **y por importe exacto** a propósito, así que
 * solo ve cuotas fijas (una plataforma, un gimnasio) y no ve lo que cambia cada mes (la luz, el gas, el móvil con consumo), que es lo
 * que más pesa. Aquí se agrupa solo por concepto, y la regla que importa es la de no confundir una variación normal con una subida:
 * un recibo cuyo importe ya variaba antes **no se marca como «ha subido»**; se dice que es variable.
 */
(function attachCanonicalRecibos(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalRecibos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCanonicalRecibos() {
  "use strict";

  const SCHEMA_ID = "finance-canonical-recibos/v1";
  /** Meses con cargo para llamarlo recibo. */
  const MIN_MESES = 3;
  /** Cuántos meses hacia atrás se miran, contando el actual. */
  const VENTANA = 12;
  /** Subida que se señala (5 %) y su mínimo en euros, para que 20 céntimos de un recibo pequeño no avisen. */
  const SUBIDA = 0.05;
  const SUBIDA_MIN = 1;
  /** Si los meses anteriores ya se apartaban más de esto de su media, el recibo es variable y no se compara. */
  const VARIABLE = 0.1;
  /** Se considera que sigue llegando si su último cargo es del mes en curso o del anterior. */
  const MESES_PARA_PARAR = 1;

  const round2 = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
  const round1 = (v) => Math.round((Number(v) + Number.EPSILON) * 10) / 10;
  const isMes = (k) => typeof k === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(k);

  function mesMas(clave, n) {
    const [y, m] = clave.split("-").map(Number);
    const idx = y * 12 + (m - 1) + n;
    return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
  }

  function mesesEntre(a, b) {
    const [ya, ma] = a.split("-").map(Number);
    const [yb, mb] = b.split("-").map(Number);
    return (yb - ya) * 12 + (mb - ma);
  }

  const media = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

  /** Desviación típica relativa de una lista de importes (0 si es constante). */
  function dispersion(xs) {
    const m = media(xs);
    if (xs.length < 2 || m <= 0) return 0;
    const varianza = xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length;
    return Math.sqrt(varianza) / m;
  }

  /**
   * @param {{ key: string, label?: string, date: string, amount: number }[]} movimientos importe negativo = gasto; uno positivo del
   *   mismo concepto en el mismo mes (una devolución) se resta de ese mes.
   * @param {string} hoy AAAA-MM-DD
   */
  function recibos(movimientos, hoy) {
    const vacio = { ok: false, recibos: [], parados: [], totalMes: 0, subidas: 0, nuevos: 0, variables: 0 };
    const hoyMes = String(hoy || "").slice(0, 7);
    if (!isMes(hoyMes)) return vacio;
    const desde = mesMas(hoyMes, -(VENTANA - 1));
    const grupos = new Map();
    (Array.isArray(movimientos) ? movimientos : []).forEach((m) => {
      const mes = String(m?.date || "").slice(0, 7);
      const importe = Number(m?.amount);
      if (!m?.key || !isMes(mes) || !Number.isFinite(importe) || importe === 0) return;
      if (mes < desde || mes > hoyMes) return;
      if (!grupos.has(m.key)) grupos.set(m.key, { key: m.key, label: "", ultima: "", porMes: new Map() });
      const g = grupos.get(m.key);
      if (String(m.date) >= g.ultima) { g.ultima = String(m.date); if (m.label) g.label = String(m.label); }
      g.porMes.set(mes, (g.porMes.get(mes) || 0) + -importe);
    });

    const vivos = [];
    const parados = [];
    grupos.forEach((g) => {
      const meses = [...g.porMes.entries()].filter(([, total]) => total > 0).map(([mes]) => mes).sort();
      if (meses.length < MIN_MESES) return;
      const primero = meses[0];
      const ultimo = meses.at(-1);
      // Mensual: casi todos los meses entre el primero y el último tienen cargo (se tolera un hueco de cada cuatro).
      const tramo = mesesEntre(primero, ultimo) + 1;
      if (meses.length / tramo < 0.75) return;
      const totales = meses.map((mes) => round2(g.porMes.get(mes)));
      const reciente = totales.slice(-6);
      const base = {
        key: g.key,
        label: g.label || g.key,
        meses: meses.length,
        primero,
        ultimo,
        ultimoImporte: totales.at(-1),
        mediaMes: round2(media(reciente)),
      };
      base.anual = round2(base.mediaMes * 12);
      if (mesesEntre(ultimo, hoyMes) > MESES_PARA_PARAR) {
        parados.push(base);
        return;
      }
      const previos = totales.slice(0, -1).slice(-3);
      const mediaPrevia = media(previos);
      const variable = previos.length >= 2 && dispersion(previos) > VARIABLE;
      const subida = !variable && previos.length >= 2 && mediaPrevia > 0
        && base.ultimoImporte >= mediaPrevia * (1 + SUBIDA) && base.ultimoImporte - mediaPrevia >= SUBIDA_MIN;
      // Nuevo: empezó en los últimos cuatro meses y ya lleva los tres seguidos.
      const nuevo = mesesEntre(primero, hoyMes) <= 3 && mesesEntre(primero, ultimo) + 1 === meses.length;
      vivos.push({
        ...base,
        variable,
        subida,
        subidaPct: subida ? round1((base.ultimoImporte / mediaPrevia - 1) * 100) : 0,
        antes: subida ? round2(mediaPrevia) : null,
        nuevo,
      });
    });

    vivos.sort((a, b) => (Number(b.subida) - Number(a.subida)) || (Number(b.nuevo) - Number(a.nuevo)) || b.mediaMes - a.mediaMes || a.label.localeCompare(b.label, "es"));
    parados.sort((a, b) => b.mediaMes - a.mediaMes);
    return {
      ok: true,
      schemaId: SCHEMA_ID,
      recibos: vivos,
      parados,
      totalMes: round2(vivos.reduce((s, r) => s + r.mediaMes, 0)),
      subidas: vivos.filter((r) => r.subida).length,
      nuevos: vivos.filter((r) => r.nuevo).length,
      variables: vivos.filter((r) => r.variable).length,
    };
  }

  return { SCHEMA_ID, MIN_MESES, VENTANA, SUBIDA, SUBIDA_MIN, VARIABLE, recibos };
});
