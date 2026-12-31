"use strict";

// El adaptador de ensayo recibe el motor y el corte de la misma lectura.
module.exports = function serieMarea(rows, today, corte, motor, hoy) {
  if (!corte || corte.asOf !== today || !motor?.projectFromAccounts || !rows?.length) return rows;
  const centimos = n => Math.round(n * 100);
  const importes = [corte.checking, corte.savings, hoy?.caixa, hoy?.mediolanum, hoy?.total];
  if (!importes.every(n => Number.isFinite(n) && Number.isSafeInteger(centimos(n)))) return rows;
  const [corriente, ahorro, caixa, mediolanum, total] = importes.map(centimos);
  if (corriente !== caixa || ahorro !== mediolanum || corriente + ahorro !== total) return rows;
  const indice = rows.findIndex(r => r?.date === today);
  if (indice < 0) return rows;
  const serie = motor.projectFromAccounts(rows, { ...corte, through: rows.at(-1)?.date });
  if (!serie || serie.length !== rows.length - indice) return rows;
  return Object.freeze([...rows.slice(0, indice), ...serie]);
};
