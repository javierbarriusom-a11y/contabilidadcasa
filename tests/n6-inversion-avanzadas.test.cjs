// N6 (29/11/2026, D-N62) · Inversión: Rebalanceo, Fiscal y Apalancamiento plegados en «Herramientas avanzadas» con el tema v2.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "views/inversion.js"), "utf8");

function extract(name) {
  const start = src.indexOf(`function ${name}(`);
  let depth = 0;
  for (let i = src.indexOf("{", src.indexOf(")", start)); i < src.length; i += 1) {
    if (src[i] === "{") depth += 1;
    else if (src[i] === "}" && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(name);
}

function sandbox({ tema = "v2", sugerencias = [] } = {}) {
  const context = {
    escapeHtml: (v) => String(v ?? ""),
    isoLocalDate: () => "2026-10-20",
    document: { documentElement: { dataset: { tema } } },
    iv1PositionsList: () => (sugerencias.length ? [{}] : []),
    iv6PortfolioTargets: () => ({}),
    FinanceCanonicalPortfolio: { normalizePositions: () => ({ summary: { totalsByType: {}, totalValue: 1 } }), rebalanceSuggestions: () => sugerencias },
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(src.slice(src.indexOf("const INVERSION_SCREEN_TABS"), src.indexOf("function inversionScreenTabsHtml")).replace(/function \w+\([^)]*\) \{[\s\S]*$/, ""), context);
  ["inversionTabHtml", "inversionAvanzadasSenales", "inversionScreenTabsHtml"].forEach((n) => vm.runInContext(extract(n), context));
  return context;
}

test("tema v2: Cartera y Jubilación a la vista; las otras tres, plegadas; la activa avanzada sale arriba", () => {
  const c = sandbox();
  const html = c.inversionScreenTabsHtml("inversion-cartera");
  const [fuera, dentro] = html.split("<details");
  assert.match(fuera, /href="#inversion-cartera"/);
  assert.match(fuera, /href="#inversion-jubilacion"/);
  assert.doesNotMatch(fuera, /apalancamiento|fiscal|rebalanceo/);
  assert.match(dentro, /^ data-inversion-avanzadas><summary>Herramientas avanzadas<\/summary>/, "sin señal, cerrada");
  assert.equal((dentro.match(/<a /g) || []).length, 3);
  const activa = c.inversionScreenTabsHtml("inversion-apalancamiento").split("<details")[0];
  assert.match(activa, /href="#inversion-apalancamiento" aria-current="page"/, "abierta por su enlace, su pestaña se ve activa");
});

test("señales: la cartera desviada o la campaña fiscal y de la renta la abren y lo dicen", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox().inversionAvanzadasSenales("2026-10-20"))), []);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox().inversionAvanzadasSenales("2026-12-05"))), ["es la campaña fiscal de fin de año"]);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox().inversionAvanzadasSenales("2027-05-10"))), ["es la campaña de la renta"]);
  const desviada = sandbox({ sugerencias: [{ action: "ok", deviation: 1 }, { action: "vender", deviation: 7.25 }, { action: "comprar", deviation: -3 }] });
  assert.deepEqual(JSON.parse(JSON.stringify(desviada.inversionAvanzadasSenales("2026-10-20"))), ["la cartera se ha desviado 7,3 puntos de su política"]);
  const html = desviada.inversionScreenTabsHtml("inversion-cartera");
  assert.match(html, /<details data-inversion-avanzadas open><summary>Herramientas avanzadas · la cartera se ha desviado 7,3 puntos de su política<\/summary>/);
});

test("con el tema de siempre, las cinco pestañas como antes y sin plegado", () => {
  const html = sandbox({ tema: "" }).inversionScreenTabsHtml("inversion-cartera");
  assert.equal((html.match(/<a /g) || []).length, 5);
  assert.doesNotMatch(html, /<details/);
});
