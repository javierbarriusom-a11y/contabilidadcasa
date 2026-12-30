"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const codigo = fs.readFileSync(require.resolve("../views/hoy-v2.js"), "utf8");
const inicio = codigo.indexOf("function hoyV2Costa(");
const fin = codigo.indexOf("function hoyV2Hero(", inicio);
function pintar(value, { manual = true, oculto = false, activo = true, cobroPasado = "", cobro = true } = {}) {
  const ctx = { document: { documentElement: { dataset: { marea: activo ? "hoy" : undefined } } },
    FinanceOcultarCifras: { activo: () => oculto }, escapeHtml: String, hoyV2ShortDay: String, hoyV2DayMonth: String,
    money: (n, exacto) => n.toFixed(exacto ? 2 : 0) };
  vm.runInNewContext(codigo.slice(inicio, fin), ctx);
  const html = ctx.hoyV2Costa({ cobroPasado, hastaCobro: cobroPasado ? null : { value, date: "2027-01-07" }, margin: { today: { total: 3000 } },
    manual, asOf: "2026-12-28", payday: cobro ? { nextIncomeDate: "2027-01-08" } : null });
  return [html, html && ctx.hoyV2ImporteCosta(value, manual)];
}
for (const [valor, estado] of [[-0.01,"riesgo"],[0,"justo"],[699.99,"justo"],[700,"margen"]]) {
  test("Hoy · margen de " + valor, () => {
    const [html, importe] = pintar(valor);
    assert.ok(html.includes('data-marea-estado="' + estado + '"'));
    assert.equal(Number(importe), valor);
    if (valor < 0) assert.match(html, /2027-01-07 faltan 0.01/);
  });
}
test("la estimación es condicional y la declaración conserva su importe", () => {
  const [html, importe] = pintar(890, { manual: false });
  assert.match(html, /Si los saldos son correctos/);
  assert.equal(importe, "≈ 890");
  assert.doesNotMatch(pintar(890)[0], /Si los saldos/);
});
test("sin datos fiables, al ocultar y al salir no se genera el paisaje", () => {
  for (const caso of [{ oculto:true }, { activo:false }, { cobro:false }]) assert.equal(pintar(100, caso)[0], "");
  assert.equal(pintar(NaN)[0], "");
});
test("cobro pasado mantiene el paisaje sin adelantar ingresos ni revelar cifras", () => {
  const caso = { cobro: false, cobroPasado: "2026-12-29" };
  const [html] = pintar(100, caso);
  assert.match(html, /marea-faro/);
  assert.match(html, /Actualiza los saldos/);
  assert.doesNotMatch(html, /Próximo cobro|3000|con margen/);
  for (const extra of [{ oculto:true }, { activo:false }]) assert.equal(pintar(100, { ...caso, ...extra })[0], "");
});
