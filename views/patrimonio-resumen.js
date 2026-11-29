/**
 * views/patrimonio-resumen.js · N3 (D-N61 a; D-N65 c, 29/11/2026) · R3 de la auditoría de diseño: Patrimonio › Resumen, la portada del
 * destino Patrimonio («¿Cuánto tenemos y debemos?»), de `PatrimonioDesktop.png` y `Patrimonio.png`.
 *
 *  - **La respuesta:** el patrimonio neto como cifra protagonista, una frase que dice qué pesa más y la barra deuda frente a activos.
 *  - **El desglose en filas:** efectivo en cuentas, cartera de inversión, vivienda y local, deuda pendiente. Lo que no tiene dato se
 *    pliega a una línea con su enlace («Añadir posiciones», «Añadir inmueble»), nunca una tarjeta «Sin datos» (decisión 4).
 *  - **«Dentro de 10 años»:** la proyección que ya existe (WP-46, `canonical-net-worth.js` `project`, sobre la previsión de liquidez de
 *    siempre: decisión 11, una sola previsión; no se duplica ningún motor), con el aviso de los supuestos que faltan.
 *  - **La serie:** el patrimonio neto cierre a cierre (las fotos que guarda cada firma, `net-worth-data`); mientras no haya tres, una
 *    línea plegada que dice cuántos cierres faltan.
 *  - **Dos tarjetas de acceso:** Inversión y Deuda, a sus pantallas.
 *
 * **Una sola cifra en toda la app:** el patrimonio neto es el de WP-46 (`patrimonioComponents`, patrimonio-ui.js): saldos de las cuentas +
 * cartera + vivienda y otros activos − deuda. Hoy lo lee de aquí (`patrimonioNetoHoy`), así que las dos pantallas dicen lo mismo.
 *
 * Solo lee: no cambia ningún dato. Se pinta cuando app.js termina de pintar la sección (`finance:view-rendered`), sin tocar app.js más
 * que con su título. Script clásico con defer, cargado antes de app.js (mismo ámbito global: qs, money, escapeHtml, isoLocalDate,
 * patrimonioComponents, patrimonioLoad, patrimonioProjectionInput, iv1PositionsList, canonicalDebtContractRows, ChartKit…).
 */

const PAT_RES_VISTA = "patrimonio-resumen";

function patResGuard(fn, fallback = null) {
  try {
    const value = fn();
    return value === undefined ? fallback : value;
  } catch {
    return fallback;
  }
}

/** El patrimonio neto de hoy (WP-46) y sus partes, o null si falta el motor o algún componente. Lo usa también Hoy. */
function patrimonioNetoHoy(hoy = isoLocalDate(new Date())) {
  const engine = globalThis.FinanceCanonicalNetWorth;
  if (!engine || typeof patrimonioComponents !== "function") return null;
  const comp = patResGuard(() => patrimonioComponents(), null);
  if (!comp) return null;
  const built = engine.buildSnapshot({ monthKey: hoy.slice(0, 7), ...comp });
  return built.calculable ? { ...built.snapshot, comp } : null;
}

function patResNum(value) {
  return value === null || value === undefined || !Number.isFinite(Number(value)) ? null : Number(value);
}

/** Todo lo que enseña la pantalla, sin HTML: así se prueba sin navegador. */
function patrimonioResumenDatos(hoy = isoLocalDate(new Date())) {
  const s = patrimonioNetoHoy(hoy);
  const engine = globalThis.FinanceCanonicalNetWorth;
  const posiciones = patResGuard(() => (typeof iv1PositionsList === "function" ? iv1PositionsList() : []), []) || [];
  // Los contratos vivos, los mismos que cuentan Hoy y la franja de arriba (homeDebtOutlook).
  const deudaHoy = patResGuard(() => (typeof homeDebtOutlook === "function" ? homeDebtOutlook() : null), null);
  const cash = patResNum(s?.cash);
  const portfolio = patResNum(s?.portfolio);
  const assets = patResNum(s?.assets);
  const debt = patResNum(s?.debt);
  const conCartera = posiciones.length > 0 && (portfolio || 0) > 0;
  const conActivos = (assets || 0) > 0;
  const activos = (cash || 0) + (conCartera ? portfolio : 0) + (conActivos ? assets : 0);
  // La proyección (WP-46) y la serie de cierres, con los supuestos que el hogar guardó en Inversión › Cartera.
  const data = patResGuard(() => (typeof patrimonioLoad === "function" ? patrimonioLoad() : null), null);
  const input = data && s && typeof patrimonioProjectionInput === "function" ? patResGuard(() => patrimonioProjectionInput(data, s.comp), null) : null;
  const proyeccion = input && engine ? patResGuard(() => engine.project(input), null) : null;
  const fan = proyeccion?.calculable ? engine.fan(proyeccion) : [];
  const serie = data && engine ? patResGuard(() => engine.series(data.snapshots), null) : null;
  return {
    hoy,
    net: patResNum(s?.net),
    missing: s?.missing || [],
    cash, portfolio, assets, debt,
    conCartera, conActivos,
    activos: Math.round(activos * 100) / 100,
    posiciones: posiciones.length,
    contratos: Number(deudaHoy?.contracts) || 0,
    proyeccion: fan.length ? {
      fin: fan.at(-1),
      fan,
      sinSupuestos: Boolean(proyeccion.anyUndeclared),
      coinciden: Boolean(proyeccion.allSame),
    } : null,
    serie: serie ? { have: serie.have, need: serie.need, enough: serie.enough, puntos: serie.complete.map((x) => ({ monthKey: x.monthKey, net: x.net })) } : null,
  };
}

/** «Lo que tenéis menos lo que debéis. La deuda pesa más que el efectivo; la cartera y la vivienda aún no están registradas.» */
function patrimonioResumenFrase(d) {
  const partes = ["Lo que tenéis menos lo que debéis."];
  const mayor = [["el efectivo", d.cash || 0], ["la cartera", d.conCartera ? d.portfolio : 0], ["la vivienda y los demás activos", d.conActivos ? d.assets : 0]]
    .sort((a, b) => b[1] - a[1])[0];
  if ((d.debt || 0) > 0 && mayor[1] > 0) partes.push(d.debt > mayor[1] ? `La deuda pesa más que ${mayor[0]}` : `Lo que más pesa es ${mayor[0]}, más que la deuda`);
  else if ((d.debt || 0) > 0) partes.push("Solo hay deuda registrada");
  else if (mayor[1] > 0) partes.push(`Sin deuda; lo que más pesa es ${mayor[0]}`);
  const faltan = [!d.conCartera && "la cartera", !d.conActivos && "la vivienda"].filter(Boolean);
  if (partes.length > 1) partes[1] += faltan.length ? `; ${faltan.join(" y ")} aún no ${faltan.length === 1 ? "está registrada" : "están registradas"}.` : ".";
  else if (faltan.length) partes.push(`${faltan.join(" y ").replace(/^./, (c) => c.toUpperCase())} aún no ${faltan.length === 1 ? "está registrada" : "están registradas"}.`);
  return partes.join(" ");
}

function patResFirmado(value) {
  return value < 0 ? `-${money(Math.abs(value))}` : money(value);
}

function patResMes(monthKey) {
  return patResGuard(() => (typeof registrarMesLongMonth === "function" ? registrarMesLongMonth(monthKey) : monthKey), monthKey) || monthKey;
}

function patrimonioResumenHeroHtml(d) {
  if (d.net === null) {
    return `<article class="e19-card pat-res-hero"><p class="e19-eyebrow">Patrimonio neto</p>
      <p class="pat-res-frase">Todavía no se puede calcular: falta ${escapeHtml(d.missing.join(" y ") || "algún dato")}.</p></article>`;
  }
  const total = (d.debt || 0) + d.activos;
  const ancho = total > 0 ? Math.round(((d.debt || 0) / total) * 1000) / 10 : 0;
  const filaValor = (label, value, extra = "") => `<li class="pat-res-fila"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong>${extra}</li>`;
  const filaPlegada = (label, enlace, texto, foco = "") => `<li class="pat-res-fila is-plegada"><span><span class="pat-res-punto" aria-hidden="true"></span>${escapeHtml(label)}</span><a class="pat-res-anadir" href="#${enlace}"${foco ? ` data-pat-res-foco="${escapeHtml(foco)}"` : ""}>${escapeHtml(texto)}</a></li>`;
  const filas = [
    d.cash === null ? filaPlegada("Efectivo en cuentas", "registrar", "Poner saldos") : filaValor("Efectivo en cuentas", money(d.cash)),
    d.conCartera ? filaValor("Cartera de inversión", money(d.portfolio)) : filaPlegada("Cartera de inversión", "inversion-cartera", "Añadir posiciones"),
    d.conActivos ? filaValor("Vivienda, local y otros", money(d.assets)) : filaPlegada("Vivienda y local", "ajustes", "Añadir inmueble", "a14AssetType"),
    filaValor("Deuda pendiente", (d.debt || 0) > 0 ? `-${money(d.debt)}` : money(0)),
  ].join("");
  return `<article class="e19-card pat-res-hero" aria-labelledby="patResNetoTitulo">
    <p class="e19-eyebrow" id="patResNetoTitulo">Patrimonio neto</p>
    <p class="pat-res-cifra${d.net < 0 ? " is-negativo" : ""}" data-pat-res-neto>${escapeHtml(patResFirmado(d.net))}</p>
    <p class="pat-res-frase">${escapeHtml(patrimonioResumenFrase(d))}</p>
    ${total > 0 ? `<div class="pat-res-barra" role="img" aria-label="${escapeHtml(`Deuda ${money(d.debt || 0)} frente a activos ${money(d.activos)}`)}"><span class="pat-res-barra-deuda" style="width:${ancho}%"></span><span class="pat-res-barra-activos"></span></div>
    <p class="pat-res-barra-leyenda" aria-hidden="true"><span>Deuda ${escapeHtml(money(d.debt || 0))}</span><span>Activos ${escapeHtml(money(d.activos))}</span></p>` : ""}
    <ul class="pat-res-filas">${filas}</ul>
  </article>`;
}

function patrimonioResumenDiezHtml(d) {
  const p = d.proyeccion;
  if (!p) return `<p class="pat-res-plegada"><span class="pat-res-punto" aria-hidden="true"></span><span><strong>Dentro de 10 años</strong><br>Sin previsión de liquidez con la que proyectar: pon los saldos y el plan.</span></p>`;
  const kit = globalThis.ChartKit;
  const anual = p.fan.filter((_, i) => i === 0 || (i + 1) % 12 === 0);
  const plot = kit?.forecastPlotHtml ? kit.forecastPlotHtml({
    points: anual.map((x) => ({ label: x.monthKey, plan: x.center })),
    ariaLabel: `Patrimonio neto proyectado a diez años, escenario central: de ${patResFirmado(anual[0].center)} a ${patResFirmado(p.fin.center)}`,
    format: (v) => money(v),
    ticks: 2,
  }) : null;
  const anyoFin = p.fin.monthKey.slice(0, 4);
  const figura = plot?.svg && kit.figureHtml ? kit.figureHtml({
    id: "patrimonio-resumen-diez", plotHtml: plot.svg + plot.overlayHtml, plotClass: "ck-plot-media pat-res-plot", readings: anual.map((x) => `${patResMes(x.monthKey)}: ${patResFirmado(x.center)}`), xs: plot.xs,
    sliderLabel: "Recorrer la proyección del patrimonio año a año",
    table: { caption: "Patrimonio neto proyectado (escenario central), al final de cada año", columns: ["Año", "Patrimonio neto"], rows: anual.map((x) => [x.monthKey.slice(0, 4), patResFirmado(x.center)]) },
  }) : "";
  const aviso = p.sinSupuestos
    ? `<div class="pat-res-aviso" role="note"><p><span class="pat-res-punto is-aviso" aria-hidden="true"></span>Sin rendimiento ni revalorización declarados${p.coinciden ? ": los tres escenarios coinciden" : ""}.</p><a class="e19-btn e19-btn-secondary" href="#inversion-cartera" data-pat-res-foco="patrimonioForm">Añadir supuestos</a></div>`
    : "";
  return `<article class="e19-card pat-res-diez" aria-labelledby="patResDiezTitulo">
    <div class="pat-res-diez-cabecera"><h3 id="patResDiezTitulo">Dentro de 10 años</h3><span class="e19-kpi-note">según vuestros supuestos</span></div>
    ${figura}
    <p class="pat-res-diez-cifra"><span>Patrimonio neto en ${escapeHtml(anyoFin)}</span><strong data-pat-res-diez>${escapeHtml(patResFirmado(p.fin.center))}</strong></p>
    ${aviso}
  </article>`;
}

function patrimonioResumenSerieHtml(d) {
  const s = d.serie;
  if (!s || !s.enough) {
    const have = s ? s.have : 0;
    const need = s ? s.need : 3;
    return `<p class="pat-res-plegada" data-pat-res-serie><span class="pat-res-punto" aria-hidden="true"></span><span><strong>La serie empieza con el primer cierre</strong><br>${have} de ${need} cierres firmados con el patrimonio completo: cada firma guarda el de ese día.</span></p>`;
  }
  const ultimo = s.puntos.at(-1);
  const primero = s.puntos[0];
  const cambio = ultimo.net - primero.net;
  return `<article class="e19-card pat-res-serie" data-pat-res-serie aria-labelledby="patResSerieTitulo">
    <h3 id="patResSerieTitulo">Cierre a cierre</h3>
    <p class="e19-kpi-note">De ${escapeHtml(patResMes(primero.monthKey))} a ${escapeHtml(patResMes(ultimo.monthKey))}, ${escapeHtml(cambio >= 0 ? `+${money(cambio)}` : `-${money(Math.abs(cambio))}`)}.</p>
    <ul class="pat-res-filas">${s.puntos.slice(-6).reverse().map((x) => `<li class="pat-res-fila"><span>${escapeHtml(patResMes(x.monthKey))}</span><strong>${escapeHtml(patResFirmado(x.net))}</strong></li>`).join("")}</ul>
  </article>`;
}

function patrimonioResumenAccesosHtml(d) {
  const inversion = d.conCartera
    ? `<strong>${escapeHtml(money(d.portfolio))}</strong><span class="e19-kpi-note">${d.posiciones === 1 ? "1 posición" : `${d.posiciones} posiciones`}</span>`
    : `<strong>Sin posiciones</strong><span class="e19-kpi-note">Pega desde tu bróker o sube una captura</span>`;
  const deuda = (d.debt || 0) > 0
    ? `<strong>${escapeHtml(money(d.debt))}</strong><span class="e19-kpi-note">${d.contratos === 1 ? "1 contrato vivo" : `${d.contratos} contratos vivos`}</span>`
    : `<strong>Sin deuda</strong><span class="e19-kpi-note">Ningún contrato con saldo pendiente</span>`;
  return `<div class="pat-res-accesos">
    <a class="e19-card pat-res-acceso" href="#inversion-cartera"><span class="pat-res-acceso-tit">Inversión</span>${inversion}</a>
    <a class="e19-card pat-res-acceso" href="#deuda-ruta"><span class="pat-res-acceso-tit">Deuda</span>${deuda}</a>
  </div>`;
}

function patrimonioResumenHtml(d) {
  const pestanas = `<nav class="pat-res-pestanas" aria-label="Patrimonio">
    <a href="#${PAT_RES_VISTA}" aria-current="page">Resumen</a>
    <a href="#inversion-cartera">Inversión</a>
    <a href="#deuda-ruta">Deuda</a>
  </nav>`;
  return `${pestanas}
  <div class="pat-res-rejilla">
    <div class="pat-res-col">${patrimonioResumenHeroHtml(d)}</div>
    <div class="pat-res-col">
      ${patrimonioResumenDiezHtml(d)}
      ${patrimonioResumenSerieHtml(d)}
      ${patrimonioResumenAccesosHtml(d)}
    </div>
  </div>`;
}

function renderPatrimonioResumen() {
  const box = typeof qs === "function" ? qs("patrimonioResumen") : null;
  if (!box) return false;
  try {
    const html = patrimonioResumenHtml(patrimonioResumenDatos());
    if (box.__patResHtml !== html) {
      box.innerHTML = html;
      box.__patResHtml = html;
    }
  } catch (error) {
    console.error(`renderPatrimonioResumen: ${error.message}`);
    box.innerHTML = `<p class="e19-kpi-note">No se pudo calcular el patrimonio con los datos actuales.</p>`;
    box.__patResHtml = "";
  }
  return true;
}

// «Añadir inmueble» y «Añadir supuestos»: además de ir a la pantalla, abre su sitio y pone el foco en el primer campo.
function patrimonioResumenAlPulsar(event) {
  const enlace = event.target.closest?.("[data-pat-res-foco]");
  if (!enlace) return;
  const foco = enlace.dataset.patResFoco;
  setTimeout(() => {
    if (foco === "a14AssetType") document.getElementById("ajustesArea-patrimonio")?.click?.();
    const el = document.getElementById(foco);
    el?.scrollIntoView?.({ block: "center" });
    (el?.matches?.("form") ? el.querySelector("input, select") : el)?.focus?.({ preventScroll: true });
  }, 150);
}

if (typeof window !== "undefined") {
  window.addEventListener("finance:view-rendered", (event) => {
    if (event?.detail?.viewId === PAT_RES_VISTA) renderPatrimonioResumen();
  });
  document.addEventListener("click", patrimonioResumenAlPulsar);
}

globalThis.patrimonioNetoHoy = patrimonioNetoHoy;
globalThis.renderPatrimonioResumen = renderPatrimonioResumen;
