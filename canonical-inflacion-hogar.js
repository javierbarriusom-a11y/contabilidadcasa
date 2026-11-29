/**
 * canonical-inflacion-hogar.js
 *
 * N12 (29/11/2026, D-N62) · «Vuestra inflación»: cuánto os ha subido la vida frente al IPC. Junta lo que la app ya tiene: el real de
 * cada partida de gasto mes a mes, cuántos cargos tuvo cada mes y el IPC que el hogar apunta en Índices de referencia (WP-13).
 *
 * Cómo se compara (honesto con la poca historia): cada mes con real se empareja con el mismo mes del año anterior, si también tiene
 * real; una partida se compara con al menos MIN_PARES meses emparejados, y se dice cuántos. Gastar más no es inflación: si sube porque
 * hay más cargos, eso es frecuencia; si sube el importe medio por cargo, eso se parece a un precio. Se separan las dos cosas y la
 * pantalla lo dice. La inflación del hogar es lo que cuestan las partidas comparables juntas en los meses emparejados frente al año
 * anterior. Sin IPC apuntado, no se compara con él (dato ausente no es cero).
 * Motor puro: sin DOM, red, almacenamiento ni reloj.
 */
(function attachCanonicalInflacionHogar(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalInflacionHogar = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalInflacionHogarFactory() {
  "use strict";

  const MIN_PARES = 3;
  const MIN_EUR = 20; // una partida que no llega a 20 € en el año anterior no cuenta: un porcentaje sobre casi nada engaña
  const TOP = 3;
  const round1 = (value) => Math.round(Number(value) * 10) / 10;
  const round2 = (value) => Math.round(Number(value) * 100) / 100;
  const finite = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
  const isMonth = (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(value || ""));
  const anterior = (k) => `${Number(k.slice(0, 4)) - 1}${k.slice(4)}`;
  const pct = (nuevo, viejo) => (viejo > 0 ? round1((nuevo / viejo - 1) * 100) : null);

  /**
   * @param {{ partidas?: Array<{ id: string, label: string, meses: Record<string, { real?: number|null, cargos?: number }> }>,
   *   ipc?: { value: number, date?: string }|null, hasta?: string }} params
   *   `hasta`: el último mes que se compara (el anterior al actual: el mes en curso está a medias).
   */
  function calcular(params = {}) {
    const hasta = isMonth(params.hasta) ? params.hasta : null;
    const filas = (params.partidas || []).map((p) => {
      const meses = p && p.meses && typeof p.meses === "object" ? p.meses : {};
      const pares = Object.keys(meses)
        .filter((k) => isMonth(k) && (!hasta || k <= hasta) && finite(meses[k]?.real) && Number(meses[k].real) > 0)
        .filter((k) => finite(meses[anterior(k)]?.real) && Number(meses[anterior(k)].real) > 0)
        .sort();
      const suma = (keys, campo) => keys.reduce((t, k) => t + (Number(meses[k]?.[campo]) || 0), 0);
      const actual = round2(suma(pares, "real"));
      const previo = round2(suma(pares.map(anterior), "real"));
      const cargosActual = suma(pares, "cargos");
      const cargosPrevio = suma(pares.map(anterior), "cargos");
      const medioActual = cargosActual > 0 ? actual / cargosActual : null;
      const medioPrevio = cargosPrevio > 0 ? previo / cargosPrevio : null;
      return {
        id: p.id,
        label: p.label,
        pares: pares.length,
        desde: pares[0] || null,
        hasta: pares.at(-1) || null,
        actual,
        previo,
        variacion: pct(actual, previo),
        frecuencia: cargosActual && cargosPrevio ? pct(cargosActual, cargosPrevio) : null,
        importeMedio: medioActual !== null && medioPrevio !== null ? pct(medioActual, medioPrevio) : null,
      };
    });
    const comparables = filas.filter((f) => f.pares >= MIN_PARES && f.previo >= MIN_EUR);
    const sinComparar = filas.filter((f) => !comparables.includes(f) && f.actual > 0).length;
    if (!comparables.length) return { ok: true, comparables: 0, sinComparar, motivo: `Hace falta al menos ${MIN_PARES} meses con gasto en el mismo mes de dos años seguidos: todavía no hay historia para compararlo.` };
    const totalActual = round2(comparables.reduce((t, f) => t + f.actual, 0));
    const totalPrevio = round2(comparables.reduce((t, f) => t + f.previo, 0));
    const hogar = pct(totalActual, totalPrevio);
    const ipc = params.ipc && finite(params.ipc.value) ? { value: round1(params.ipc.value), date: params.ipc.date || "" } : null;
    const porque = (f) => {
      if (f.frecuencia === null || f.importeMedio === null) return "";
      if (Math.abs(f.importeMedio) >= Math.abs(f.frecuencia)) return f.importeMedio > 0 ? "sube lo que cuesta cada cargo (se parece a un precio)" : "baja lo que cuesta cada cargo";
      return f.frecuencia > 0 ? "hay más cargos (más compras, no más caras)" : "hay menos cargos";
    };
    const suben = comparables.filter((f) => f.variacion !== null && f.variacion > 0).sort((a, b) => (b.actual - b.previo) - (a.actual - a.previo)).slice(0, TOP).map((f) => ({ ...f, porque: porque(f) }));
    return {
      ok: true,
      comparables: comparables.length,
      sinComparar,
      meses: Math.max(...comparables.map((f) => f.pares)),
      totalActual,
      totalPrevio,
      hogar,
      ipc,
      frenteIpc: ipc && hogar !== null ? round1(hogar - ipc.value) : null,
      suben,
    };
  }

  return { MIN_PARES, MIN_EUR, TOP, calcular };
});
