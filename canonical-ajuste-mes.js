/**
 * canonical-ajuste-mes.js
 *
 * N2 (28/11/2026, D-N61 a) · Cierre › «Ajustar el mes siguiente con lo aprendido». La comprobación 3 de Cierre enseña las partidas que
 * más se desviaron; esto propone, para cada una, el previsto del mes siguiente: lo real de este mes, la media de los últimos 3 meses
 * con real, o dejarlo como está. Las mismas tres salidas que la hoja del plan del año que viene (CAT-11), a escala de mes.
 *
 * Reglas (prudentes: el primer cierre real tiene un solo mes de historia):
 *   - lo que ya está en línea (a menos de MIN_GAP_EUR € y MIN_GAP_PCT % de lo real) se deja como está;
 *   - con un solo mes con real no hay tendencia: se propone lo de este mes y se dice;
 *   - con dos o tres, si este mes se aparta de la media más del UMBRAL_PCT, se propone la media (un mes raro no manda); si no, lo
 *     real de este mes;
 *   - solo propone: `cambios` traduce lo que el hogar elija en celdas del mes siguiente; la pantalla las escribe tras «Qué ocurrirá».
 * Motor puro: sin DOM, red, almacenamiento ni reloj.
 */
(function attachCanonicalAjusteMes(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalAjusteMes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalAjusteMesFactory() {
  "use strict";

  const UMBRAL_PCT = 20;
  const MIN_GAP_PCT = 10;
  const MIN_GAP_EUR = 10;
  const ELECCIONES = Object.freeze(["real", "media", "mantener"]);

  const known = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
  const round2 = (value) => Math.round(Number(value) * 100) / 100;
  const isMonth = (value) => typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

  /**
   * @param {{ mesSiguiente?: string, partidas?: Array<{ key: string, label: string, previstoSiguiente: number, reales: Array<number|null> }> }} params
   *   `reales`: los de los últimos meses, del más antiguo al de este mes (el último). `previstoSiguiente`: lo que el plan tiene ahora en
   *   el mes siguiente.
   * @returns {{ ok: boolean, motivo?: string, mesSiguiente?: string, items?: Array<object> }}
   */
  function propuesta(params = {}) {
    if (!isMonth(params.mesSiguiente)) return { ok: false, motivo: "Falta el mes siguiente." };
    const items = (params.partidas || []).filter((p) => p && p.key && known(p.previstoSiguiente) && Array.isArray(p.reales) && known(p.reales.at(-1))).map((p) => {
      const conReal = p.reales.filter(known).map(Number);
      const real = round2(Number(p.reales.at(-1)));
      const previsto = round2(Number(p.previstoSiguiente));
      const media = conReal.length >= 2 ? round2(conReal.reduce((s, v) => s + v, 0) / conReal.length) : null;
      const gap = Math.abs(previsto - real);
      const enLinea = gap < MIN_GAP_EUR || (real > 0 && (gap / real) * 100 < MIN_GAP_PCT);
      const raro = media !== null && real > 0 && (Math.abs(real - media) / real) * 100 > UMBRAL_PCT;
      const porDefecto = enLinea ? "mantener" : raro ? "media" : "real";
      const nota = enLinea
        ? `Ya está en línea: el previsto de ${p.label} está a menos de ${MIN_GAP_EUR} € o del ${MIN_GAP_PCT} % de lo real.`
        : conReal.length === 1
          ? "Con un mes no hay tendencia; lo propuesto es lo de este mes."
          : raro
            ? `Este mes se aparta más de un ${UMBRAL_PCT} % de la media de ${conReal.length} meses: se propone la media (un mes raro no manda).`
            : `Lo de este mes está cerca de la media de ${conReal.length} meses.`;
      return { key: p.key, label: p.label, previsto, real, media, meses: conReal.length, porDefecto, nota };
    });
    return { ok: true, mesSiguiente: params.mesSiguiente, items };
  }

  /** Las celdas que cambian con lo elegido (o lo propuesto por defecto): { key, monthKey, from, to }. */
  function cambios(modelo, elecciones = {}) {
    if (!modelo?.ok) return [];
    return modelo.items.flatMap((item) => {
      const eleccion = ELECCIONES.includes(elecciones[item.key]) ? elecciones[item.key] : item.porDefecto;
      const to = eleccion === "real" ? item.real : eleccion === "media" && item.media !== null ? item.media : null;
      return to === null || Math.abs(to - item.previsto) < 0.005 ? [] : [{ key: item.key, monthKey: modelo.mesSiguiente, from: item.previsto, to }];
    });
  }

  return { UMBRAL_PCT, MIN_GAP_PCT, MIN_GAP_EUR, ELECCIONES, propuesta, cambios };
});
