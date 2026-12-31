"use strict";

// Ensayo en memoria. No reinterpretar cierres de extracto como aperturas del día.
module.exports = function corteMarea(cuentas, today) {
  if (!Array.isArray(cuentas) || cuentas.length !== 2 || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return null;
  const date = new Date(today + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== today) return null;
  const obtener = id => cuentas.find(c => c?.id === id)?.known;
  const a = obtener("caixa"), b = obtener("mediolanum");
  if (![a, b].every(c => Number.isFinite(c?.value))) return null;
  const estimado = [a, b].every(c => c.source === "estimado" && c.date === "");
  if (!estimado && ![a, b].every(c => c.source === "declarado" && c.date === today)) return null;
  return { asOf: today, checking: a.value, savings: b.value, estimado };
};
