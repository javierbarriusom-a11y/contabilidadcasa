"use strict";
const { normalizeStore, addDays } = require("../canonical-ledger-coverage.js");
const { ACCOUNTS, statementFinalBalance } = require("../canonical-balance-pulse.js");

// Solo ensayo. Un último movimiento no demuestra que el día esté cerrado.
// Exigir cobertura de cierre explícita y dos cadenas bancarias completas.
module.exports = function cierres(cuentas, extractos, apertura, cobertura) {
  if (!Array.isArray(cuentas) || cuentas.length !== 2 ||
      !Array.isArray(extractos) || extractos.length !== 2 ||
      typeof apertura !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(apertura)) return null;
  const fecha = new Date(apertura);
  if (!Number.isFinite(+fecha) || fecha.toISOString().slice(0, 10) !== apertura) return null;
  fecha.setUTCDate(fecha.getUTCDate() - 1);
  const ayer = fecha.toISOString().slice(0, 10);
  const cents = n => Math.round(n * 100);
  const dinero = n => Number.isFinite(n) && Number.isSafeInteger(cents(n)) && n === cents(n) / 100;
  const continua = filas => filas.every((r, i) => !i || (filas[i-1].date <= r.date &&
    cents(filas[i-1].balance) + cents(r.amount) === cents(r.balance)));
  const { ranges } = normalizeStore(cobertura);
  const saldos = {};
  for (const banco of ACCOUNTS) {
    const dato = cuentas.find(c => c?.id === banco.id)?.known;
    const lote = extractos.find(e => e?.id === banco.id);
    if (dato?.source !== "extracto" || dato.date !== ayer || !dinero(dato.value) ||
        lote?.cierreConfirmado !== ayer || !Array.isArray(lote.rows) || !lote.rows.length) return null;
    const filas = lote.rows;
    if (!filas.every(r => r?.account === banco.importLabel && typeof r.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.date) && Number.isFinite(Date.parse(r.date)) &&
        new Date(r.date).toISOString().slice(0,10) === r.date &&
        dinero(r.balance) && dinero(r.amount))) return null;
    // La cobertura declarada es necesaria para el ensayo, pero por sí sola
    // no acredita ni el cierre bancario ni la identidad del lote.
    const inicio = filas.reduce((min, r) => r.date < min ? r.date : min, ayer);
    if (!ranges.some(r => r.account === banco.importLabel && r.source === "declarado" &&
        r.to === ayer && r.from <= inicio && addDays(r.from, 0) === r.from)) return null;
    const inversas = filas.slice().reverse();
    const orden = continua(filas) ? filas : continua(inversas) ? inversas : null;
    const fin = statementFinalBalance(filas, banco);
    if (!orden || !fin || fin.ambiguous || fin.date !== ayer || fin.value !== dato.value ||
        orden.at(-1).balance !== dato.value) return null;
    saldos[banco.engineField] = fin.value;
  }
  return { asOf: apertura, ...saldos, estimado: false };
};
