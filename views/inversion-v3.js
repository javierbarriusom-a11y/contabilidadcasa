/**
 * views/inversion-v3.js
 *
 * D2 · Inversión con el diseño (InversionDesktop.png / Inversion.png), **solo con `?v3=1`** (D-N87, 8/12/2026: «Construir tras bandera,
 * estrenar el 13»). Una cabecera encima de Inversión › Cartera: una cifra (la cartera y cuándo se valoró), lo puesto frente a lo que
 * ha hecho el mercado, el reparto frente a vuestra política con su banda y tres accesos (impuestos, futuro y calma). Debajo, la
 * pantalla de siempre, entera: no se retira ni se mueve nada.
 *
 * Solo lee: las posiciones (IV1), los objetivos de reparto (IV6) y el motor de cartera (`FinanceCanonicalPortfolio`). **Se aparta del
 * diseño** en tres cosas, para no enseñar cifras que la app no tiene: (1) «Este año» pasa a «Desde que empezasteis» (no hay valoración
 * guardada al 1 de enero de cada posición); (2) sin costes ni divisa en la cascada (no se registran aparte); (3) «Siguiente aportación»
 * dice a qué tipo, no cuánto (la app no sabe cuánto vais a aportar).
 *
 * Sin la bandera no pinta nada y el contenedor queda escondido. Se pinta al abrirse la vista (observa su `hidden`), sin tocar app.js.
 */
(function exposeInversionV3(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceInversionV3 = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createInversionV3(root) {
  "use strict";

  const ETIQUETAS = { fondo: "Fondos", accion: "Acciones", etf: "ETF", cripto: "Cripto", "plan-pension": "Planes de pensiones", otro: "Otros" };
  const UMBRAL = 10; // REBALANCE_THRESHOLD_PCT de canonical-portfolio.js (IV6): la banda es objetivo ± 10 puntos

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  function euros(n) {
    const v = Math.round(Number(n) || 0);
    const abs = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${v < 0 ? "−" : ""}${abs} €`;
  }

  function pct(n) {
    return `${String(Math.round((Number(n) || 0) * 10) / 10).replace(".", ",")} %`;
  }

  function diasEntre(desde, hasta) {
    const a = Date.parse(`${desde}T00:00:00Z`);
    const b = Date.parse(`${hasta}T00:00:00Z`);
    return Number.isFinite(a) && Number.isFinite(b) ? Math.max(0, Math.round((b - a) / 86400000)) : null;
  }

  /** Todo lo que enseña la cabecera, sin HTML (se prueba sin navegador). */
  function datos({ posiciones = [], objetivos = {}, hoy, motor } = {}) {
    if (!motor || !Array.isArray(posiciones) || !posiciones.length) return { vacia: true };
    const r = motor.normalizePositions(posiciones);
    const s = r.summary || {};
    if (!(s.totalValue > 0)) return { vacia: true };
    const fechas = r.positions.map((p) => p.asOf).filter(Boolean).sort();
    const masAntigua = fechas[0] || null;
    const filas = motor.rebalanceSuggestions(s.totalsByType, s.totalValue, objetivos) || [];
    const conPolitica = filas.length > 0;
    const fuera = filas.filter((f) => f.action !== "ok");
    const debajo = filas.filter((f) => f.deviation < 0).sort((a, b) => a.deviation - b.deviation)[0] || null;
    const reparto = conPolitica
      ? filas.map((f) => ({ tipo: f.type, etiqueta: ETIQUETAS[f.type] || "Otros", actual: f.currentPct, objetivo: f.targetPct, fuera: f.action !== "ok" }))
      : Object.entries(s.totalsByType || {}).filter(([, v]) => v > 0)
        .map(([tipo, v]) => ({ tipo, etiqueta: ETIQUETAS[tipo] || "Otros", actual: Math.round((v / s.totalValue) * 1000) / 10, objetivo: null, fuera: false }))
        .sort((a, b) => b.actual - a.actual);
    return {
      vacia: false,
      total: s.totalValue,
      aportado: s.totalCost,
      mercado: s.gainLoss,
      mercadoPct: s.gainLossPct,
      posiciones: s.count,
      valoradaHace: masAntigua && hoy ? diasEntre(masAntigua, hoy) : null,
      conPolitica,
      dentro: conPolitica && fuera.length === 0,
      fuera: fuera.length,
      reparto,
      siguiente: conPolitica && debajo ? (ETIQUETAS[debajo.type] || "Otros") : null,
      campanaFiscal: Number(String(hoy || "").slice(5, 7)) === 12,
    };
  }

  function fraseValoracion(d) {
    const cuando = d.valoradaHace === null ? "sin fecha de valoración" : d.valoradaHace === 0 ? "valorada hoy" : d.valoradaHace === 1 ? "valorada ayer" : `valorada hace ${d.valoradaHace} días`;
    const politica = !d.conPolitica ? "sin política de reparto" : d.dentro ? "dentro de las bandas de vuestra política" : `${d.fuera === 1 ? "1 tipo" : `${d.fuera} tipos`} fuera de su banda`;
    return `${cuando} · ${politica}`;
  }

  // Eje recortado como en el diseño («eje desde 36.000 €»): desde cero, lo aportado y hoy salen casi iguales y lo del mercado no se ve.
  // La base es el 80 % de la menor de las dos, redondeada a miles hacia abajo, y se dice debajo.
  function ejeBase(d) {
    const menor = Math.min(d.aportado, d.total);
    return menor > 0 ? Math.floor((menor * 0.8) / 1000) * 1000 : 0;
  }

  function cascadaHtml(d) {
    const base = ejeBase(d);
    const tope = Math.max(d.aportado, d.total, 1);
    const escala = (v) => Math.round((Math.max(0, v - base) / Math.max(1, tope - base)) * 160);
    const barras = [
      { etiqueta: "Aportado", texto: euros(d.aportado), clase: "is-aportado", alto: Math.max(2, escala(d.aportado)), suelo: 0 },
      {
        etiqueta: "Mercado",
        texto: `${d.mercado >= 0 ? "+" : ""}${euros(d.mercado)}`,
        clase: d.mercado >= 0 ? "is-sube" : "is-baja",
        alto: Math.max(2, Math.abs(escala(d.aportado + d.mercado) - escala(d.aportado))),
        suelo: Math.min(escala(d.aportado), escala(d.aportado + d.mercado)),
      },
      { etiqueta: "Hoy", texto: euros(d.total), clase: "is-hoy", alto: Math.max(2, escala(d.total)), suelo: 0 },
    ];
    const nota = base > 0 ? `<p class="inv3-eje">eje desde ${esc(euros(base))}</p>` : "";
    return `<ol class="inv3-cascada" aria-label="De lo aportado a hoy">${barras.map((b) => `<li class="inv3-col"><span class="inv3-cifra">${esc(b.texto)}</span><span class="inv3-pista"><span class="inv3-barra ${b.clase}" style="height:${b.alto}px;margin-bottom:${b.suelo}px"></span></span><span class="inv3-etq">${esc(b.etiqueta)}</span></li>`).join("")}</ol>${nota}`;
  }

  function repartoHtml(d) {
    if (!d.conPolitica) {
      return `<div class="e19-card inv3-reparto"><div class="inv3-tit"><h3>Reparto</h3></div>${d.reparto.map((f) => `<div class="inv3-fila"><span>${esc(f.etiqueta)}</span><strong>${esc(pct(f.actual))}</strong></div>`).join("")}<p class="inv3-vacio">Sin política de reparto: no hay banda con la que comparar. <a href="#inversion-rebalanceo">Fijar objetivos</a></p></div>`;
    }
    const filas = d.reparto.map((f) => {
      const desde = Math.max(0, f.objetivo - UMBRAL);
      const hasta = Math.min(100, f.objetivo + UMBRAL);
      return `<div class="inv3-fila${f.fuera ? " is-fuera" : ""}"><div class="inv3-fila-txt"><span>${esc(f.etiqueta)}</span><strong>${esc(pct(f.actual))} · obj. ${esc(pct(f.objetivo))}</strong></div><span class="inv3-banda" role="img" aria-label="${esc(`${f.etiqueta}: ${pct(f.actual)}, objetivo ${pct(f.objetivo)}${f.fuera ? ", fuera de su banda" : ""}`)}"><span class="inv3-banda-ok" style="left:${desde}%;width:${hasta - desde}%"></span><span class="inv3-marca" style="left:${Math.min(100, Math.max(0, f.actual))}%"></span></span></div>`;
    }).join("");
    const siguiente = d.siguiente ? `<p class="inv3-siguiente"><strong>Siguiente aportación:</strong> a ${esc(d.siguiente === "ETF" ? d.siguiente : d.siguiente.toLowerCase())}, el tipo más por debajo de su objetivo. Sin vender nada.</p>` : "";
    return `<div class="e19-card inv3-reparto"><div class="inv3-tit"><h3>Reparto frente a la política</h3><span class="inv3-nota">banda ±${UMBRAL} pp</span></div>${filas}${siguiente}</div>`;
  }

  function html(d) {
    if (d.vacia) {
      return `<div class="e19-card inv3-vacia"><p class="e19-eyebrow">Cartera</p><h3>Aún no hay posiciones</h3><p>Cuando registréis la primera, aquí veréis cuánto vale, lo aportado frente al mercado y el reparto frente a vuestra política.</p><button type="button" class="e19-btn e19-btn-primary" data-inv3-ir="iv1PositionLabel">Añadir una posición</button></div>`;
    }
    const signo = d.mercado >= 0 ? "+" : "";
    const resumen = `<div class="e19-card inv3-desde"><div class="inv3-tit"><h3>Desde que empezasteis</h3><strong class="${d.mercado >= 0 ? "is-sube" : "is-baja"}">${esc(signo + euros(d.mercado))}</strong></div><p>Aportasteis <strong>${esc(euros(d.aportado))}</strong> y el mercado ${d.mercado >= 0 ? "ha sumado" : "ha restado"} <strong>${esc(euros(Math.abs(d.mercado)))}</strong> (${esc(signo + pct(d.mercadoPct))}).</p>${cascadaHtml(d)}</div>`;
    const impuestos = d.campanaFiscal
      ? { eyebrow: "Impuestos", titulo: "Campaña de fin de año", texto: "Mirad antes del 31/12 si hay pérdidas que compensar.", href: "#inversion-fiscal" }
      : { eyebrow: "Impuestos", titulo: `Plusvalía latente ${euros(d.mercado)}`, texto: "Lo ganado sin vender aún; tributa solo al vender.", href: "#inversion-fiscal" };
    const tarjetas = [
      impuestos,
      { eyebrow: "Futuro", titulo: "Jubilación y objetivos", texto: "Lo que aporta la cartera a cada meta.", href: "#inversion-jubilacion" },
      { eyebrow: "Calma", titulo: "Cobertura y exposición", texto: "Cuánto aguanta la caja si la cartera cae.", ir: "calmaCard" },
    ];
    return `<div class="inv3-cabecera"><div><p class="e19-eyebrow">Cartera</p><p class="inv3-cifra-grande">${esc(euros(d.total))}</p><p class="inv3-estado"><span class="inv3-punto${d.conPolitica && !d.dentro ? " is-aviso" : ""}" aria-hidden="true"></span>${esc(fraseValoracion(d))}</p></div><button type="button" class="e19-btn e19-btn-primary" data-inv3-ir="valoracionCard">Valorar posiciones</button></div>
<div class="inv3-rejilla">${resumen}${repartoHtml(d)}</div>
<div class="inv3-accesos">${tarjetas.map((t) => { const dentro = `<span class="e19-eyebrow">${esc(t.eyebrow)}</span><strong>${esc(t.titulo)}</strong><span>${esc(t.texto)}</span>`; return t.ir ? `<button type="button" class="e19-card inv3-acceso" data-inv3-ir="${t.ir}">${dentro}</button>` : `<a class="e19-card inv3-acceso" href="${t.href}">${dentro}</a>`; }).join("")}</div>
<p class="inv3-detalle"><button type="button" class="e19-btn e19-btn-secondary" data-inv3-ir="iv1PositionList">Ver todo el detalle de la cartera</button></p>`;
  }

  function activa(doc) {
    const r = doc?.documentElement?.dataset;
    return r?.v3 === "1" && r?.tema === "v2";
  }

  function pintar(doc = root.document) {
    const caja = doc?.getElementById("inversionV3");
    if (!caja) return;
    if (!activa(doc)) {
      caja.hidden = true;
      caja.innerHTML = "";
      return;
    }
    let d = { vacia: true };
    try {
      const hoy = new Date();
      const iso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
      d = datos({
        posiciones: typeof root.iv1PositionsList === "function" ? root.iv1PositionsList() : [],
        objetivos: typeof root.iv6PortfolioTargets === "function" ? root.iv6PortfolioTargets() : {},
        hoy: iso,
        motor: root.FinanceCanonicalPortfolio,
      });
    } catch {
      d = { vacia: true };
    }
    caja.innerHTML = html(d);
    caja.hidden = false;
  }

  function iniciar(doc = root.document) {
    const seccion = doc?.getElementById("inversion-cartera");
    if (!seccion || seccion.__inv3) return;
    seccion.__inv3 = true;
    const alAbrir = () => { if (!seccion.hidden) pintar(doc); };
    // La app enruta por el hash: lo que está dentro de la misma pantalla se alcanza desplazándose, no con un enlace «#id».
    seccion.addEventListener("click", (event) => {
      const boton = event.target?.closest?.("[data-inv3-ir]");
      if (!boton) return;
      const destino = doc.getElementById(boton.dataset.inv3Ir);
      if (!destino) return;
      destino.scrollIntoView({ behavior: "smooth", block: "start" });
      if (destino.matches("input, select, textarea")) destino.focus({ preventScroll: true });
    });
    new root.MutationObserver(alAbrir).observe(seccion, { attributes: true, attributeFilter: ["hidden"] });
    alAbrir();
  }

  if (root && root.document && typeof module === "undefined") {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", () => iniciar(root.document), { once: true });
    else iniciar(root.document);
  }

  return { datos, html, fraseValoracion, ejeBase, pintar, iniciar, UMBRAL };
});
