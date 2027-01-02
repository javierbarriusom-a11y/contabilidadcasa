"use strict";
// Se ejecuta dentro de la demo compilada. Solo salen cifras y fechas.
module.exports = function leerCaja(ajusteCentimos=0, sinPrevision=false) {
  if (baseData.metadata.sourceWorkbook !== "demo-publico-anonimizado" ||
      !Number.isSafeInteger(ajusteCentimos)) throw Error("Solo demo sintética");
  const m=hoyV2UltimoModelo, hoy=isoLocalDate(new Date());
  if (!m || m.dataAge?.known!==true || m.asOf!==hoy) return null;
  const balances={...m.balances};
  for (const k of ["caixa","total"]) balances[k]=(Math.round(balances[k]*100)+ajusteCentimos)/100;
  const margen=FinanceCanonicalHomeMargin.build({
    balances,liquidityFloor:state.liquidityFloor,caixaMinimum:agentCaixaFloor(),
    rows:openSimulationRows(lastSimulation),today:hoy
  });
  const cobertura=executiveCoverageSnapshot();
  if (margen.status!=="ok" || !(cobertura.days>0) || !(cobertura.nextIncomeDate>hoy)) return null;
  const {total,floor}=margen.today;
  const minimo=FinanceCanonicalForecastContract.marginUntilIncome(
    sinPrevision ? [] : canonicalDailyEngineRuns.active.rows,
    {asOf:m.asOf,today:hoy,nextIncomeDate:cobertura.nextIncomeDate,balance:total,floor});
  if (![total,floor,minimo?.value,m.protectedReserve].every(Number.isFinite)) return null;
  return {fecha:hoy,dia:minimo.date,saldo:total,suelo:floor,disponible:minimo.value,reserva:m.protectedReserve};
};

// La prueba instala este renderizador solo en la pestaña Caja de la maqueta.
module.exports.render = function cajaConectada(d) {
  const fecha=iso=>new Date(iso+"T12:00:00").toLocaleDateString("es-ES",{day:"numeric",month:"long"});
  const euros=n=>S.oculto?"•••• €":new Intl.NumberFormat("es-ES",{
    style:"currency",currency:"EUR",minimumFractionDigits:2
  }).format(n);
  if (!d) return card("Hasta el próximo cobro","Faltan datos para calcular el disponible."+ir("Control de cuentas","Control"));
  const suma=(a,b)=>(Math.round(a*100)+Math.round(b*100))/100;
  return card("Hasta el próximo cobro",
    row("Saldo de partida · "+fecha(d.fecha),euros(d.saldo))+
    row("Mínimo · "+fecha(d.dia),euros(suma(d.disponible,d.suelo)))+
    row("Suelo",euros(d.suelo))+row("Disponible",euros(d.disponible))+ir("Abrir agenda","Agenda"))+
    card("Cobertura",row("Reserva protegida",euros(d.reserva))+
      (!S.oculto && d.saldo>0 ? bar(d.reserva/d.saldo*100) : "")+
      row("Margen",euros(suma(d.saldo,-d.reserva)))+
      ir("Control de cuentas","Control")+ir("Previsión","Prevision"));
};
