"use strict";
// Construcción de la demo sin modificar las referencias ni importar datos del hogar.
const fs = require("node:fs");
const path = require("node:path");

function puente() {
  const fechaMotor = i => {
    const d = FE(i);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
  };
  let previa;
  function proyectar(n, extra) {
    const movimientos = eventos(n,extra);
    const firma = JSON.stringify([n,S.bal,S.suelo,cobro(),movimientos]);
    if (previa?.firma === firma) return previa;
    const events = movimientos.map(e => ({
      date:fechaMotor(e.i), kind:e.x>0?"income":"outflow",
      amount:Math.abs(e.x), label:e.t, priority:e.x>0?10:20
    }));
    for(let i=0;i<n;i++) events.push({date:fechaMotor(i),kind:"outflow",amount:vard(i),priority:30});
    const rows = FinanceCanonicalDailyEngine.buildRows({
      startDate:fechaMotor(0),endDate:fechaMotor(n-1),
      openingBalances:{checking:S.bal[0],savings:S.bal[1]},events
    });
    if(rows.length!==n) throw new Error("Faltan días en la proyección");
    // El primer punto representa el saldo antes de reservar el variable de hoy.
    const s = rows.map((r,i) => i ? r.total : r.points.at(-1).beforeTotal);
    previa = {firma,rows,s};
    return previa;
  }
  function serie(n,extra) { return proyectar(n,extra).s.slice(); }
  function hoy(extra) {
    const {rows,s} = proyectar(45,extra);
    const p = cobro(), inicio = fechaMotor(0);
    const margen = FinanceCanonicalForecastContract.marginUntilIncome(rows,{
      asOf:inicio,today:inicio,nextIncomeDate:fechaMotor(p),balance:tot(),floor:S.suelo
    });
    if(!margen) throw new Error("El cobro queda fuera de la proyección");
    const m = rows.findIndex(r=>r.date===margen.date);
    return {s:s.slice(),p,m,min:Math.round((margen.value+S.suelo)*100)/100,disp:margen.value};
  }
  // Factores del ejemplo aprobado, aún sin conexión al hogar.
  const saludDemo = FinanceCanonicalHealthScore.compositeHealthScore({
    cushion:.90, debtRatio:.65, budgetCompliance:.80, goalsProgress:.55, dataFreshness:.70
  });
  function lecturaHoy() {
    const ingresos = S.prev.ia + S.prev.ib;
    const capacidad = sobra();
    const gasto = Math.round((ingresos-capacidad)*100)/100;
    const saldo = tot();
    return {salud:saludDemo.value, gasto, capacidad, reserva:RES, margen:saldo-RES,
      porcentaje:ingresos>0 ? gasto/ingresos*100 : null,
      cobertura:saldo>0 ? RES/saldo*100 : null};
  }
}

function tarjetas() {
  function indicadores() {
    const d = lecturaHoy();
    const grafico = (n,color) => S.oculto || n===null ? "" : bar(n,color);
    const anillo = S.oculto ? "" : '<span class="ring" style="--salud:'+d.salud+'%"></span>';
    const cuota = d.porcentaje===null ? 'Sin ingresos previstos' :
      'Del ingreso previsto · '+Math.round(d.porcentaje)+' %';
    return '<div class="datos">'+
      k(0,'Salud financiera',S.oculto?'••':d.salud+' / 100','Ver los cinco factores',anillo+grafico(d.salud))+
      k(1,'Gasto previsto',E(d.gasto),S.oculto?'••':cuota,grafico(d.porcentaje,'#d66b50'))+
      k(2,'Reserva protegida',E(d.reserva),E(d.margen)+' de margen',grafico(d.cobertura,'#3973a8'))+
      k(5,'Capacidad del mes',E(d.capacidad),'Antes de repartir el ahorro',S.oculto?'':wave)+'</div>';
  }
}

function generar(tipo) {
  const original = fs.readFileSync(path.join(__dirname,tipo+".html"),"utf8");
  const motores = ["canonical-daily-engine","canonical-forecast-contract","canonical-health-score"].map(nombre =>
    fs.readFileSync(path.resolve(__dirname,"../../../"+nombre+".js"),"utf8")).join("\n");
  const cuerpo = puente.toString();
  const destino = original.replace(/^function serie\(n,extra\).*$/m,()=>cuerpo.slice(cuerpo.indexOf("{")+1,-1))
    .replace(/^function hoy\(extra\)\{const s=serie.*$/m,"")
    .replace(/^function indicadores\(\).*$/m,()=>tarjetas.toString().slice(tarjetas.toString().indexOf("{")+1,-1))
    .replace("#188475 72%", "#188475 var(--salud)")
    .replaceAll("[90,65,80,55,70][j]", "saludDemo.components[j].score")
    .replace("bar(saludDemo.components[j].score)", "(S.oculto?'':bar(saludDemo.components[j].score))")
    .replaceAll("E(G)", "E(lecturaHoy().gasto)")
    .replace("<script>",()=>"<script>"+motores+"</script>\n<script>");
  if(!destino.includes("const fechaMotor") || destino.includes("function hoy(extra){const s=serie") ||
      !destino.includes("attachCanonicalDailyEngine")) throw new Error("Revisar los puntos de conexión");
  return destino;
}
module.exports = generar;
if(require.main===module) {
  const dir = process.argv[2];
  if(!dir) throw new Error("Indica un directorio de salida");
  fs.mkdirSync(dir,{recursive:true});
  for(const tipo of ["escritorio","movil"]) fs.writeFileSync(path.join(dir,"Hoy-"+tipo+".html"),generar(tipo));
}
