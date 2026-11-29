// N3 (29/11/2026, D-N61 a, D-N65 c) · Patrimonio › Resumen: la portada del destino Patrimonio. La frase, lo que se pliega, una sola cifra
// con Hoy y el cableado (destino, título, caché, sitio). Cifras INVENTADAS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const { codigoApp } = require("./helpers/codigo-app.cjs");

function cargar() {
  const ctx = {
    console, Intl, Math, Number, Date, JSON,
    money: (n) => `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" }).format(n)} €`,
    escapeHtml: (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    isoLocalDate: () => "2026-11-29",
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read("views/patrimonio-resumen.js"), ctx);
  return ctx;
}

const base = { net: -2190, missing: [], cash: 9810, portfolio: 0, assets: 0, debt: 12000, conCartera: false, conActivos: false, activos: 9810, posiciones: 0, contratos: 3, proyeccion: null, serie: { have: 0, need: 3, enough: false, puntos: [] } };

test("N3 · la frase dice qué pesa más y lo que aún no está registrado", () => {
  const P = cargar();
  assert.equal(P.patrimonioResumenFrase(base), "Lo que tenéis menos lo que debéis. La deuda pesa más que el efectivo; la cartera y la vivienda aún no están registradas.");
  assert.equal(P.patrimonioResumenFrase({ ...base, debt: 0, conActivos: true, assets: 180000 }), "Lo que tenéis menos lo que debéis. Sin deuda; lo que más pesa es la vivienda y los demás activos; la cartera aún no está registrada.");
  assert.equal(P.patrimonioResumenFrase({ ...base, conCartera: true, portfolio: 30000, conActivos: true, assets: 200000 }), "Lo que tenéis menos lo que debéis. Lo que más pesa es la vivienda y los demás activos, más que la deuda.");
});

test("N3 · lo que no tiene dato se pliega a una línea con su enlace, nunca una tarjeta «Sin datos»; la serie, plegada hasta 3 cierres", () => {
  const P = cargar();
  const html = P.patrimonioResumenHtml(base);
  assert.match(html, /<a href="#patrimonio-resumen" aria-current="page">Resumen<\/a>/);
  assert.match(html, /data-pat-res-neto>-2\.190 €</);
  assert.match(html, /Cartera de inversión<\/span><a class="pat-res-anadir" href="#inversion-cartera">Añadir posiciones<\/a>/);
  assert.match(html, /Vivienda y local<\/span><a class="pat-res-anadir" href="#ajustes" data-pat-res-foco="a14AssetType">Añadir inmueble<\/a>/);
  assert.match(html, /Deuda pendiente<\/span><strong>-12\.000 €<\/strong>/);
  assert.match(html, /aria-label="Deuda 12\.000 € frente a activos 9\.810 €"/);
  assert.match(html, /La serie empieza con el primer cierre<\/strong><br>0 de 3 cierres firmados/);
  assert.match(html, /Sin previsión de liquidez con la que proyectar/);
  assert.match(html, /<strong>Sin posiciones<\/strong>/);
  assert.match(html, /<strong>12\.000 €<\/strong><span class="e19-kpi-note">3 contratos vivos/);
  assert.doesNotMatch(html, />Sin datos</);
  const serie = P.patrimonioResumenHtml({ ...base, serie: { have: 3, need: 3, enough: true, puntos: [{ monthKey: "2026-10", net: -3000 }, { monthKey: "2026-11", net: -2500 }, { monthKey: "2026-12", net: -2190 }] } });
  assert.match(serie, /Cierre a cierre/);
  assert.match(serie, /\+810 €/);
});

test("N3 · una sola cifra: Hoy lee la del Resumen; el destino Patrimonio entra por él; título, caché y sitio publicado", () => {
  const hoy = read("views/hoy-v2.js");
  assert.match(hoy, /globalThis\.patrimonioNetoHoy\?\.\(\)\?\.net \?\? netWorth\.netWorthAfterDebt/);
  assert.match(hoy, /data-home-nav="patrimonio-resumen"><span>Patrimonio neto<\/span>/);
  const nav = read("views/navegacion-v2.js");
  assert.match(nav, /id: "patrimonio", nombre: "Patrimonio", pregunta: "¿Cuánto tenemos y debemos\?", href: "patrimonio-resumen",\n\s+vistas: \["patrimonio-resumen", "deuda-ruta",/);
  assert.match(nav, /mas: \[\["deuda-ruta", "Deuda"\], \["inversion-cartera", "Inversión"\], \["deuda-contratos", "Contratos de deuda"\], \["herramientas-patrimonio", "Comparadores"\]\]/);
  assert.match(codigoApp(), /"patrimonio-resumen": \{ eyebrow: "Patrimonio · Resumen", title: "Patrimonio" \}/);
  const html = read("index.html");
  assert.match(html, /<section class="view-section pat-res" id="patrimonio-resumen" hidden/);
  assert.ok(html.indexOf('src="views/patrimonio-resumen.js?v=') < html.indexOf('src="app.js?v='), "carga antes que app.js");
  assert.match(read("service-worker.js"), /"\.\/views\/patrimonio-resumen\.js",/);
  assert.match(read("tools/build-public-site.mjs"), /"views\/patrimonio-resumen\.js",/);
  // Solo lee: no escribe en ningún almacén.
  const src = read("views/patrimonio-resumen.js");
  assert.doesNotMatch(src, /storageSet|patrimonioSave|queueRemoteSave/);
  assert.match(src, /addEventListener\("finance:view-rendered"/);
});
