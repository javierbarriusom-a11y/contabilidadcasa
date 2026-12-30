"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = require("node:fs").readFileSync(require.resolve("../views/hoy-v2.js"), "utf8");
for (const marea of ["hoy", ""]) for (const area of ["hoy", "mes"]) {
  test(`Accesos únicos en ${area} con tema ${marea || "clásico"}`, () => {
    const ctx = {
      previsionControlDisponible: () => true,
      document: { documentElement: { dataset: { marea } } },
      state: { balanceMode: "manual" },
      hoyV2AreaActual: () => area, hoyV2LongDate: () => "Hoy",
      qs: () => ({ disabled: true, title: "Solo lectura" }),
      escapeHtml: String, hoyV2PermitirHtml: () => "Simular",
    };
    vm.runInNewContext(src.slice(src.indexOf("function hoyV2ExpenseButton("), src.indexOf("// XGO-02:", src.indexOf("function hoyV2Header("))), ctx);
    const html = ctx.hoyV2Header() + (area === "hoy" ? ctx.hoyV2AtajosHtml() : "");
    assert.equal(html.match(/data-hoy-v2-detail/g)?.length, 1);
    assert.equal(html.match(/data-hoy-v2-expense/g)?.length, 1);
    assert.match(html, /data-hoy-v2-expense disabled title="Solo lectura"/);
    assert.equal(html.includes("control-cuentas"), Boolean(marea && area === "hoy"));
    assert.doesNotMatch(html, /data-plan-agenda-ver/);
    ctx.previsionControlDisponible = () => false;
    assert.doesNotMatch(ctx.hoyV2AtajosHtml(), /control-cuentas/);
    ctx.previsionV2AgendaActiva = () => true;
    assert.match(ctx.hoyV2AtajosHtml(), /data-plan-agenda-ver/);
  });
}
