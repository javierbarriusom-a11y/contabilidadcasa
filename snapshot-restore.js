(function attachSnapshotRestore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceSnapshotRestore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function snapshotRestoreFactory() {
  "use strict";

  const METRICS = [
    ["projects", "Proyectos", (state) => state.projects?.length || 0],
    ["debtLiquidations", "Decisiones de deuda", (state) => state.debtLiquidations?.length || 0],
    ["incomeActuals", "Ingresos reales", (state) => Object.keys(state.incomeActuals || {}).length],
    ["expenseActuals", "Gastos reales", (state) => Object.keys(state.expenseActuals || {}).length],
    ["customPlanningRows", "Partidas personalizadas", (state) => state.customPlanningRows?.length || 0],
    ["seriesOverrides", "Ajustes de series", (state) => Object.keys(state.seriesOverrides || {}).length],
    ["movementMappings", "Reglas de movimientos", (state) => Object.keys(state.movementMappings || {}).length],
    ["debtRoadmapState", "Datos del plan de deuda", (state) => Object.keys(state.debtRoadmapState || {}).length],
  ];

  function buildSnapshotPreview(current = {}, target = {}) {
    const metrics = METRICS.map(([key, label, read]) => {
      const before = read(current);
      const after = read(target);
      return { key, label, before, after, delta: after - before, changed: before !== after };
    });
    return {
      metrics,
      changed: metrics.filter((metric) => metric.changed),
      unchanged: metrics.filter((metric) => !metric.changed),
      sourceWorkbookChanged: String(current.sourceWorkbook || "") !== String(target.sourceWorkbook || ""),
    };
  }

  const RE_DIA = /^\d{4}-\d{2}-\d{2}/;

  function resumenMovimientos(state) {
    const lista = state?.workbookData?.transactions;
    if (!Array.isArray(lista)) return null;
    const fechas = lista.map((row) => String(row?.date || "").slice(0, 10)).filter((d) => RE_DIA.test(d)).sort();
    return { n: lista.length, meses: new Set(fechas.map((d) => d.slice(0, 7))).size, ultimo: fechas.at(-1) || "", fechas };
  }

  // N36 · «Probar la copia»: qué recuperaría un fichero de copia frente a lo que hay ahora, SIN restaurar nada. Solo cuentas y fechas.
  // `posteriores`: cuántos movimientos de ahora son posteriores al último de la copia (los que se perderían si se restaura).
  function buildBackupComparison(current = {}, target = {}) {
    const copia = resumenMovimientos(target);
    const ahora = resumenMovimientos(current);
    if (!copia) return { sinMovimientos: true };
    const posteriores = ahora && copia.ultimo ? ahora.fechas.filter((d) => d > copia.ultimo).length : 0;
    return {
      sinMovimientos: false,
      copia: { n: copia.n, meses: copia.meses, ultimo: copia.ultimo },
      ahora: ahora ? { n: ahora.n, meses: ahora.meses, ultimo: ahora.ultimo } : null,
      delta: ahora ? copia.n - ahora.n : null,
      posteriores,
    };
  }

  return { buildSnapshotPreview, buildBackupComparison };
});
