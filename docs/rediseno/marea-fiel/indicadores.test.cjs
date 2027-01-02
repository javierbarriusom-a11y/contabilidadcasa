"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const generar = require("./conectar.cjs");
const FinanceCanonicalHealthScore = require("../../../canonical-health-score.js");

for (const tipo of ["escritorio","movil"]) test(tipo+" · indicadores y privacidad", () => {
  const html = generar(tipo);
  const bloque = html.slice(html.indexOf("const saludDemo ="), html.indexOf("function indicadores()"));
  const lectura = bloque.slice(0,bloque.indexOf("\n  }\n")+5);
  const tarjetas = html.match(/function indicadores\(\) \{[\s\S]*?\n  }/)[0];
  const S = {prev:{ia:3000,ib:2000},oculto:false};
  const {leer,pintar} = vm.runInNewContext(lectura+"\n"+tarjetas+"\n({leer:lecturaHoy,pintar:indicadores})",{
    FinanceCanonicalHealthScore,S,RES:2100,tot:()=>0,sobra:()=>S.prev.ia+S.prev.ib-3550.01,
    k:(...args)=>args.join("|"),E:n=>S.oculto?"••":String(n),bar:n=>"barra"+n,wave:"onda"
  });
  assert.equal(leer().salud,72);
  assert.equal(leer().gasto,3550.01);
  assert.equal(leer().margen,-2100);
  assert.equal(leer().cobertura,null);
  assert.match(pintar(),/71 %/);
  S.prev.ia=S.prev.ib=0;
  assert.equal(leer().capacidad,-3550.01);
  assert.match(pintar(),/Sin ingresos previstos/);
  assert.doesNotMatch(pintar(),/NaN|Infinity/);
  S.oculto=true;
  assert.doesNotMatch(pintar(),/barra|onda|ring|3550|2100|72/);
});
