"use strict";

const corte = require("./marea-corte.cjs");
const { projectFromAccounts, marginUntilIncome } = require("../canonical-forecast-contract.js");
const { build } = require("../canonical-ocurrencias.js");

// Diagnóstico de solo lectura. No sustituir el mínimo de la agenda completa
// por el mínimo anterior al cobro ni pasar la serie recortada a la interfaz.
module.exports = function comparar(rows, cuentas, { today, nextIncomeDate, floor, balance, asOf, extractos, cobertura } = {}) {
  const datos = extractos === undefined ? corte(cuentas, asOf) : require("./marea-cierres.cjs")(cuentas, extractos, asOf, cobertura);
  if (![today, nextIncomeDate].every(d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d)) return null;
  if (!datos || asOf > today || (datos.estimado && asOf !== today)) return null;
  const cents = n => Math.round(n * 100);
  if (!Number.isFinite(balance) || cents(datos.checking) + cents(datos.savings) !== cents(balance)) return null;
  const hoy = marginUntilIncome(rows, { today, nextIncomeDate, floor, balance, asOf });
  if (!hoy) return null;
  const serie = projectFromAccounts(rows, { ...datos, through: nextIncomeDate });
  if (!serie) return null;
  // Si ya ha pasado un ingreso, Hoy puede mostrar la advertencia de saldo
  // antiguo. No presentar un cobro previsto como si estuviera confirmado.
  if (serie.some(r => r.date < today && (r.income || r.points.some(p => p.kind === "income")))) return null;
  const tramo = serie.filter(r => r.date >= today);
  if (!tramo.length || tramo.length > 366) return null;
  const ultimo = tramo.at(-1);
  const indice = ultimo.points.findIndex(p => p.kind === "income");
  if (indice < 1) return null;
  tramo[tramo.length - 1] = { ...ultimo, events: ultimo.events.slice(0, indice - 1),
    points: ultimo.points.slice(0, indice), total: ultimo.points[indice].beforeTotal };
  const agenda = build(tramo, { today, floor, dias: 365 }).masJusto;
  if (!agenda) return null;
  const diferenciaCentimos = cents(agenda.margen) - cents(hoy.value);
  return { hoy, agenda, diferenciaCentimos, coincide: diferenciaCentimos === 0 && agenda.date === hoy.date };
};
