/**
 * canonical-recuperar-partidas.js
 *
 * Recuperar las partidas perdidas por el fallo de #871 (19/12/2026). Hasta ese arreglo, `canonicalizePayload` deduplicaba
 * `customPlanningRows` solo por el id; una partida personalizada es una fila por mes con el mismo id, así que en cada carga sobrevivía
 * un único mes de la serie y la siguiente sincronización subía a la nube el estado ya recortado. Las copias anteriores de la nube
 * (Supabase guarda las 30 últimas y una por día durante 90 días) conservan los meses perdidos. El propietario pidió recuperarlos.
 *
 * Este motor compara el estado actual con esas copias y devuelve los meses que faltan. Reglas:
 *   · Solo meses de una serie que SIGUE existiendo (al menos un mes de ese id en el estado actual). El fallo siempre dejaba un mes
 *     vivo; una serie desaparecida entera se borró a propósito y no se resucita.
 *   · Nunca un mes que el hogar borró de forma explícita (`isExcluded`: marca de borrado del mes o de la serie). Un mes quitado con la
 *     papelera sin dejar marca no se distingue de uno perdido: por eso nada se recupera sin la vista previa y la confirmación.
 *   · De cada mes se toma la versión de la copia más reciente que lo tenía (el último importe que vio el hogar).
 *   · Los meses cerrados se señalan (`closed`): restaurarlos cambia el plan de un cierre ya firmado, y van desmarcados por defecto.
 *
 * Motor puro: sin DOM, red ni almacenamiento. `restore` devuelve una lista nueva; no toca la que recibe.
 */

(function attachCanonicalRecuperarPartidas(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceRecuperarPartidas = api;
})(typeof window !== "undefined" ? window : globalThis, function factoryRecuperarPartidas() {
  const SCHEMA_ID = "recuperar-partidas.v1";

  function monthOf(row = {}) {
    return String(row.monthKey || row.startMonthKey || "");
  }

  function seriesOf(row = {}) {
    return `${row.kind || "expense"}|${String(row.id || row.rowId || "")}`;
  }

  function keyOf(row = {}) {
    return `${seriesOf(row)}|${monthOf(row)}`;
  }

  function usable(row) {
    return Boolean(row && typeof row === "object" && (row.id || row.rowId) && monthOf(row));
  }

  function timeOf(snapshot = {}) {
    const value = Date.parse(snapshot.createdAt || snapshot.created_at || "");
    return Number.isFinite(value) ? value : 0;
  }

  function rowsOf(snapshot = {}) {
    const state = snapshot.state || snapshot;
    return Array.isArray(state?.customPlanningRows) ? state.customPlanningRows : [];
  }

  /**
   * @param {Object} input
   * @param {Array} [input.currentRows]   customPlanningRows del estado actual
   * @param {Array} [input.snapshots]     [{ createdAt, state: { customPlanningRows } }] (cualquier orden)
   * @param {Function} [input.isExcluded] (row) => true si el hogar borró ese mes o esa serie
   * @param {Function} [input.isClosedMonth] (monthKey) => true si el mes está cerrado
   */
  function findLost({ currentRows = [], snapshots = [], isExcluded = () => false, isClosedMonth = () => false } = {}) {
    const present = new Set();
    const liveSeries = new Set();
    (Array.isArray(currentRows) ? currentRows : []).filter(usable).forEach((row) => {
      present.add(keyOf(row));
      liveSeries.add(seriesOf(row));
    });
    const ordered = (Array.isArray(snapshots) ? snapshots : []).slice().sort((a, b) => timeOf(a) - timeOf(b));
    const found = new Map();
    ordered.forEach((snapshot) => {
      const seenAt = snapshot.createdAt || snapshot.created_at || "";
      rowsOf(snapshot).filter(usable).forEach((row) => {
        const key = keyOf(row);
        if (present.has(key) || !liveSeries.has(seriesOf(row))) return;
        const previous = found.get(key);
        found.set(key, { key, row: { ...row }, firstSeenAt: previous ? previous.firstSeenAt : seenAt, lastSeenAt: seenAt });
      });
    });
    const candidates = [];
    let excluded = 0;
    found.forEach((item) => {
      if (isExcluded(item.row)) {
        excluded += 1;
        return;
      }
      const closed = Boolean(isClosedMonth(monthOf(item.row)));
      candidates.push({ ...item, monthKey: monthOf(item.row), closed, selected: !closed });
    });
    candidates.sort((a, b) => String(a.row.label || "").localeCompare(String(b.row.label || ""), "es") || a.monthKey.localeCompare(b.monthKey) || a.key.localeCompare(b.key));
    return { schemaId: SCHEMA_ID, scanned: ordered.length, candidates, excluded };
  }

  /** Lista nueva con los meses elegidos añadidos al final; nunca duplica un mes que ya esté. */
  function restore(currentRows = [], chosen = []) {
    const rows = (Array.isArray(currentRows) ? currentRows : []).slice();
    const present = new Set(rows.filter(usable).map(keyOf));
    const added = [];
    (Array.isArray(chosen) ? chosen : []).forEach((item) => {
      const row = item?.row || item;
      if (!usable(row) || present.has(keyOf(row))) return;
      present.add(keyOf(row));
      const copy = { ...row };
      rows.push(copy);
      added.push(copy);
    });
    return { rows, added };
  }

  return Object.freeze({ SCHEMA_ID, keyOf, findLost, restore });
});
