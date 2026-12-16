/**
 * views/inversion-v3.js
 *
 * D2 · Inversión con el diseño (InversionDesktop.png / Inversion.png), **solo con `?v3visual=1`** (apagado de serie desde el 16/12/2026) (D-N87, 8/12/2026: «Construir tras bandera,
 * estrenar el 13»). Una cabecera encima de Inversión › Cartera: una cifra (la cartera y cuándo se valoró), lo puesto frente a lo que
 * ha hecho el mercado, el reparto frente a vuestra política con su banda y tres accesos (impuestos, futuro y calma). Debajo, la
 * pantalla de siempre, entera: no se retira ni se mueve nada.
 *
 * Solo lee: las posiciones (IV1), los objetivos de reparto (IV6) y el motor de cartera (`FinanceCanonicalPortfolio`). **Se aparta del
 * diseño** en tres cosas, para no enseñar cifras que la app no tiene: (1) «Este año» solo con una valoración de cada posición de finales
 * del año anterior (N104; si falta, «Desde que empezasteis» y por qué); (2) sin costes ni divisa en la cascada (no se registran aparte); (3) «Siguiente aportación»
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

  // N104 (8/12/2026, «continua»): «Este año» sin guardar nada nuevo. La serie de valoraciones (WP-15, `portfolio-valuations`) ya guarda
  // cada valoración con su fecha (completa 24 meses; después, una por mes). El valor de cada posición al empezar el año es su último punto
  // hasta el 31/12 del año anterior (`positionPoints`: el alta, las valoraciones y el valor declarado). Solo se enseña si ese punto es
  // reciente (de los 45 días anteriores al 1/1): con uno más viejo, el «mercado» del año mezclaría el del año anterior. Lo aportado es lo
  // que entró menos lo que salió en el año (`netFlows`), más el alta de lo comprado este año.
  const FRESCO_INICIO_DIAS = 45;

  function esteAno({ posiciones = [], valoraciones, motorValoracion, hoy } = {}) {
    if (!motorValoracion || !/^\d{4}-\d{2}-\d{2}$/.test(String(hoy || ""))) return { calculable: false, motivo: "sin-motor" };
    const ano = Number(hoy.slice(0, 4));
    const ref = `${ano - 1}-12-31`;
    const limite = new Date(Date.UTC(ano, 0, 1) - FRESCO_INICIO_DIAS * 86400000).toISOString().slice(0, 10); // 17/11 del año anterior
    let inicio = 0;
    let aportado = 0;
    let hoyValor = 0;
    const sinInicio = [];
    for (const p of posiciones) {
      hoyValor += Number(p.currentValue) || 0;
      const altaEsteAno = p.acquisitionDate && p.acquisitionDate > ref;
      if (altaEsteAno) {
        aportado += (Number(p.initialCost) || 0) + motorValoracion.netFlows(p, p.acquisitionDate, hoy);
        continue;
      }
      const puntos = motorValoracion.positionPoints(p, valoraciones).filter((x) => x.date <= ref);
      const ultimo = puntos[puntos.length - 1];
      if (!ultimo || ultimo.date < limite) {
        sinInicio.push(p.label);
        continue;
      }
      inicio += ultimo.value;
      aportado += motorValoracion.netFlows(p, ref, hoy);
    }
    if (sinInicio.length) return { calculable: false, motivo: "sin-valoracion-de-diciembre", sinInicio, ano };
    const r = (n) => Math.round(n * 100) / 100;
    return { calculable: true, ano, inicio: r(inicio), aportado: r(aportado), mercado: r(hoyValor - inicio - aportado), hoy: r(hoyValor) };
  }

  // En diciembre, si alguna posición no se ha valorado desde el 17/11 (los mismos 45 días), el aviso para no perder «Este año» del año que viene.
  function avisoDiciembre(posiciones = [], hoy = "") {
    if (String(hoy).slice(5, 7) !== "12") return null;
    const limite = new Date(Date.UTC(Number(hoy.slice(0, 4)) + 1, 0, 1) - FRESCO_INICIO_DIAS * 86400000).toISOString().slice(0, 10);
    const viejas = posiciones.filter((p) => !p.asOf || p.asOf < limite);
    return viejas.length ? { posiciones: viejas.length, ano: Number(hoy.slice(0, 4)) + 1 } : null;
  }

  /** Todo lo que enseña la cabecera, sin HTML (se prueba sin navegador). */
  function datos({ posiciones = [], objetivos = {}, hoy, motor, valoraciones = null, motorValoracion = null } = {}) {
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
      esteAno: esteAno({ posiciones: r.positions, valoraciones, motorValoracion, hoy }),
      avisoDiciembre: avisoDiciembre(r.positions, hoy),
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

  function cascadaAnoHtml(e) {
    const valores = [e.inicio, e.inicio + e.aportado, e.inicio + e.aportado + e.mercado, e.hoy];
    const menor = Math.min(...valores);
    const base = menor > 0 ? Math.floor((menor * 0.8) / 1000) * 1000 : 0;
    const tope = Math.max(...valores, 1);
    const esc2 = (v) => Math.round((Math.max(0, v - base) / Math.max(1, tope - base)) * 160);
    const tramo = (desde, hasta) => ({ alto: Math.max(2, Math.abs(esc2(hasta) - esc2(desde))), suelo: Math.min(esc2(desde), esc2(hasta)) });
    const signo = (v) => `${v >= 0 ? "+" : ""}${euros(v)}`;
    const barras = [
      { etiqueta: "Inicio", texto: euros(e.inicio), clase: "is-inicio", alto: Math.max(2, esc2(e.inicio)), suelo: 0 },
      { etiqueta: "Aportado", texto: signo(e.aportado), clase: e.aportado >= 0 ? "is-aportado" : "is-baja", ...tramo(e.inicio, e.inicio + e.aportado) },
      { etiqueta: "Mercado", texto: signo(e.mercado), clase: e.mercado >= 0 ? "is-sube" : "is-baja", ...tramo(e.inicio + e.aportado, e.inicio + e.aportado + e.mercado) },
      { etiqueta: "Hoy", texto: euros(e.hoy), clase: "is-hoy", alto: Math.max(2, esc2(e.hoy)), suelo: 0 },
    ];
    const nota = base > 0 ? `<p class="inv3-eje">eje desde ${esc(euros(base))}</p>` : "";
    return `<ol class="inv3-cascada is-cuatro" aria-label="Este año, del inicio a hoy">${barras.map((b) => `<li class="inv3-col"><span class="inv3-cifra">${esc(b.texto)}</span><span class="inv3-pista"><span class="inv3-barra ${b.clase}" style="height:${b.alto}px;margin-bottom:${b.suelo}px"></span></span><span class="inv3-etq">${esc(b.etiqueta)}</span></li>`).join("")}</ol>${nota}`;
  }

  function resumenHtml(d) {
    const e = d.esteAno;
    const aviso = d.avisoDiciembre
      ? `<p class="inv3-aviso">Valorad ${d.avisoDiciembre.posiciones === 1 ? "la posición que falta" : `las ${d.avisoDiciembre.posiciones} posiciones que faltan`} antes del 31/12 para ver «Este año» en ${d.avisoDiciembre.ano}.</p>`
      : "";
    if (e && e.calculable) {
      const signo = e.mercado >= 0 ? "+" : "";
      const total = e.aportado + e.mercado;
      const reparto = total > 0 && e.aportado >= 0 && e.mercado >= 0 ? (e.aportado >= e.mercado ? "Más de la mitad la pusisteis vosotros" : "Más de la mitad la puso el mercado") : "Este año";
      return `<div class="e19-card inv3-desde"><div class="inv3-tit"><h3>Este año</h3><strong class="${total >= 0 ? "is-sube" : "is-baja"}">${esc(`${total >= 0 ? "+" : ""}${euros(total)}`)}</strong></div><p>${esc(reparto)}: <strong>${esc(euros(e.aportado))}</strong> aportados y <strong>${esc(signo + euros(e.mercado))}</strong> de mercado.</p>${cascadaAnoHtml(e)}${aviso}</div>`;
    }
    const signo = d.mercado >= 0 ? "+" : "";
    const porQue = e && e.motivo === "sin-valoracion-de-diciembre" ? `<p class="inv3-nota">«Este año» necesita una valoración de cada posición de finales de ${e.ano - 1}; falta${e.sinInicio.length === 1 ? "" : "n"} ${esc(e.sinInicio.length === 1 ? e.sinInicio[0] : `${e.sinInicio.length} posiciones`)}.</p>` : "";
    return `<div class="e19-card inv3-desde"><div class="inv3-tit"><h3>Desde que empezasteis</h3><strong class="${d.mercado >= 0 ? "is-sube" : "is-baja"}">${esc(signo + euros(d.mercado))}</strong></div><p>Aportasteis <strong>${esc(euros(d.aportado))}</strong> y el mercado ${d.mercado >= 0 ? "ha sumado" : "ha restado"} <strong>${esc(euros(Math.abs(d.mercado)))}</strong> (${esc(signo + pct(d.mercadoPct))}).</p>${cascadaHtml(d)}${porQue}${aviso}</div>`;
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
    const resumen = resumenHtml(d);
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
    return r?.v3visual === "1" && r?.tema === "v2";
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
        valoraciones: typeof root.loadPortfolioValuations === "function" ? root.loadPortfolioValuations() : null,
        motorValoracion: root.FinanceCanonicalPortfolioValuation,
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

  return { datos, html, fraseValoracion, ejeBase, esteAno, avisoDiciembre, pintar, iniciar, UMBRAL };
});
