// N38 · trinquete de altura por pantalla. Lo comparten la e2e de qa1 («N38 · Techo de altura por pantalla») y la prueba unitaria del manifiesto.
// Qué se mide: con el tema v2, a 390 px, sin datos del hogar (la demo pública) y con el reloj en una fecha fija, el texto visible (caracteres: no depende
// de la tipografía del sistema) y la altura del documento (px: sí depende, por eso el margen es mayor). Es un SUELO: con los movimientos del hogar
// cada pantalla mide más. Un techo de píxeles es un proxy (docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30_N35-N44.md, N38): empuja a bajar, no decide qué plegar.
const fs = require("node:fs");
const path = require("node:path");

const MANIFIESTO = path.resolve(__dirname, "..", "..", "docs", "gobierno", "alturas.json");
const FECHA_FIJA = [2026, 9, 26, 10, 0, 0]; // 26/10/2026 10:00, como XGO-01
const ANCHO = 390;
const RUTAS = ["#home", "#plan", "#cierre", "#deuda-prestamo", "#analisis", "#ajustes", "#planificacion-partidas", "#inversion-cartera"];

function leerManifiesto() {
  return JSON.parse(fs.readFileSync(MANIFIESTO, "utf8"));
}

// Se ejecuta en el navegador: caracteres de texto visible (sin lo oculto ni lo plegado) y alto del documento.
function medirEnPagina() {
  let caracteres = 0;
  const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let nodo;
  while ((nodo = recorrido.nextNode())) {
    const texto = nodo.nodeValue.trim();
    if (texto.length < 2) continue;
    const el = nodo.parentElement;
    if (!el || el.closest("script,style,noscript,[hidden],dialog:not([open]),details:not([open]) > :not(summary)")) continue;
    const caja = el.getBoundingClientRect();
    if (caja.width < 2 || caja.height < 2) continue;
    const estilo = getComputedStyle(el);
    if (estilo.visibility === "hidden" || estilo.display === "none" || Number(estilo.opacity) === 0) continue;
    caracteres += texto.length;
  }
  return { alto: Math.round(document.documentElement.scrollHeight / 10) * 10, caracteres };
}

async function inventario(page) {
  const medidas = {};
  for (const ruta of RUTAS) {
    await page.goto(`/index.html${ruta}`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1800);
    medidas[ruta] = await page.evaluate(medirEnPagina);
  }
  return medidas;
}

module.exports = { MANIFIESTO, FECHA_FIJA, ANCHO, RUTAS, leerManifiesto, inventario, medirEnPagina };
