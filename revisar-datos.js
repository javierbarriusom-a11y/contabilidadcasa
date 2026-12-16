/**
 * revisar-datos.js
 *
 * N171 (16/12/2026; N110 recortada; solo con ?v3=1, D-N87): «Revisar mis datos». Las incoherencias aparecían por sorpresa en otra pantalla
 * (una cuota que el plan no paga, un movimiento con fecha de mañana). Un botón en Ajustes › Datos recorre unas pocas comprobaciones y dice,
 * por gravedad, qué hay que mirar y a qué pantalla ir. SOLO LEE: no corrige nada, no guarda nada, no escribe en ningún almacén.
 *
 * Seis comprobaciones, todas sobre datos que la app ya tiene (sin cálculo nuevo):
 *  1. fecha de movimiento no válida · 2. movimiento con fecha posterior a hoy · 3. movimiento sin importe numérico ·
 *  4. último extracto atrasado (más de 45 días) · 5. cuotas de contratos que el plan no paga como el contrato (modelo de Deuda ya existente) ·
 *  6. partidas de financiación del plan sin contrato.
 * Lo que NO hace (a propósito): no detecta «el mismo movimiento dos veces» (el importador ya descarta duplicados por identidad) ni reglas que se
 * contradicen (cada regla ya enseña sus choques en Clasificar, N101); no retira los avisos de cada pantalla (aún no se ha medido si sobran).
 *
 * Contrato de DOM (para quien rediseñe la pantalla): #revisarDatosCard, [data-revisar-datos="ir"], [data-revisar-datos-ir="<hash>"],
 * [data-revisar-hallazgo="<id>"]. Las clases son las de siempre (e19-card, e19-btn, e19-kpi-note, e19-badge).
 */
(function exposeRevisarDatos(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceRevisarDatos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createRevisarDatos(root) {
  "use strict";

  const DIAS_ATRASO = 45;
  const GRAVEDADES = Object.freeze([
    { id: "cambia-cifras", titulo: "Cambia cifras", tono: "e19-badge-danger" },
    { id: "ordena", titulo: "Ordena", tono: "e19-badge-warning" },
    { id: "aviso", titulo: "Solo aviso", tono: "e19-badge-neutral" },
  ]);
  const TOTAL_COMPROBACIONES = 6;

  const ISO = /^\d{4}-\d{2}-\d{2}/;
  const diaValido = (texto) => {
    if (typeof texto !== "string" || !ISO.test(texto)) return null;
    const iso = texto.slice(0, 10);
    const t = Date.parse(`${iso}T00:00:00Z`);
    return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === iso ? iso : null;
  };
  const dias = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86400000;

  function cuotasFlojas(cuotas) {
    const items = Array.isArray(cuotas?.items) ? cuotas.items : [];
    return items.filter((item) => item && ["fuera-del-plan", "suspendido-en-plan", "importe-distinto"].includes(item.status));
  }

  /**
   * @param {{ movimientos?: any[], hoy: string, cuotasPlan?: any }} entrada
   * @returns {{ hallazgos: Array<{id:string, gravedad:string, titulo:string, n:number, detalle:string, ir:string, ejemplos:string[]}>, comprobaciones: number, conAlgo: number }}
   */
  function comprobar({ movimientos = [], hoy, cuotasPlan = null } = {}) {
    const hoyIso = diaValido(hoy) || "";
    const filas = Array.isArray(movimientos) ? movimientos.filter(Boolean) : [];
    const hallazgos = [];
    const etiqueta = (fila) => `${String(fila.date || "sin fecha").slice(0, 10)} · ${String(fila.label || fila.description || "sin nombre").slice(0, 40)}`;

    const sinFecha = filas.filter((fila) => !diaValido(fila.date));
    if (sinFecha.length) hallazgos.push({ id: "fecha-no-valida", gravedad: "cambia-cifras", titulo: "Movimientos con una fecha que no es una fecha", n: sinFecha.length, detalle: "No entran en ningún mes: la previsión y los reales no los cuentan.", ir: "movements", ejemplos: sinFecha.slice(0, 3).map(etiqueta) });

    const futuros = hoyIso ? filas.filter((fila) => { const d = diaValido(fila.date); return d && d > hoyIso; }) : [];
    if (futuros.length) hallazgos.push({ id: "fecha-futura", gravedad: "cambia-cifras", titulo: "Movimientos con fecha posterior a hoy", n: futuros.length, detalle: "Un extracto no trae movimientos de mañana: puede ser una fecha mal leída o un año equivocado.", ir: "movements", ejemplos: futuros.slice(0, 3).map(etiqueta) });

    const sinImporte = filas.filter((fila) => fila.amount === null || fila.amount === undefined || fila.amount === "" || !Number.isFinite(Number(fila.amount)));
    if (sinImporte.length) hallazgos.push({ id: "sin-importe", gravedad: "cambia-cifras", titulo: "Movimientos sin importe numérico", n: sinImporte.length, detalle: "Cuentan como 0 € en todo lo que suma.", ir: "movements", ejemplos: sinImporte.slice(0, 3).map(etiqueta) });

    const fechas = filas.map((fila) => diaValido(fila.date)).filter(Boolean).sort();
    const ultimo = fechas[fechas.length - 1];
    if (ultimo && hoyIso && dias(hoyIso) - dias(ultimo) > DIAS_ATRASO) {
      const hace = Math.round(dias(hoyIso) - dias(ultimo));
      hallazgos.push({ id: "extracto-atrasado", gravedad: "aviso", titulo: "El último extracto cargado está atrasado", n: 1, detalle: `El último movimiento es del ${ultimo} (hace ${hace} días): lo real de los meses siguientes aún no está.`, ir: "movements", ejemplos: [] });
    }

    const flojas = cuotasFlojas(cuotasPlan);
    if (flojas.length) hallazgos.push({ id: "cuotas-fuera-del-plan", gravedad: "cambia-cifras", titulo: "Cuotas de contratos que el plan no paga como el contrato", n: flojas.length, detalle: "La previsión es optimista o pesimista en esa cifra (Deuda › Contratos tiene el cruce con cada contrato).", ir: "deuda-contratos", ejemplos: flojas.slice(0, 3).map((item) => String(item.label || "Contrato")) });

    const huerfanas = Array.isArray(cuotasPlan?.orphanRows) ? cuotasPlan.orphanRows : [];
    if (huerfanas.length) hallazgos.push({ id: "partidas-sin-contrato", gravedad: "ordena", titulo: "Partidas de financiación del plan sin contrato", n: huerfanas.length, detalle: "O son deudas sin dar de alta o partidas que sobran en Plan › Mes.", ir: "deuda-contratos", ejemplos: huerfanas.slice(0, 3).map((fila) => String(fila.label || "Partida")) });

    const orden = Object.fromEntries(GRAVEDADES.map((g, i) => [g.id, i]));
    hallazgos.sort((a, b) => orden[a.gravedad] - orden[b.gravedad]);
    return { hallazgos, comprobaciones: TOTAL_COMPROBACIONES, conAlgo: hallazgos.length };
  }

  // ---- En la página --------------------------------------------------------------------------------------------------------------------

  function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  const hoyIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  function resultadoHtml(r, hoy) {
    if (!r.conAlgo) return `<p class="e19-kpi-note" data-revisar-vacio><strong>Todo cuadra:</strong> 0 de ${r.comprobaciones} comprobaciones con algo que mirar (${esc(hoy)}).</p>`;
    const grupos = GRAVEDADES.map((g) => {
      const lista = r.hallazgos.filter((h) => h.gravedad === g.id);
      if (!lista.length) return "";
      return `<h4 class="e19-kpi-note"><span class="e19-badge ${g.tono}">${esc(g.titulo)}</span></h4><ul>${lista.map((h) => `<li data-revisar-hallazgo="${esc(h.id)}"><strong>${esc(h.titulo)}</strong> · ${h.n}<br /><span class="e19-kpi-note">${esc(h.detalle)}${h.ejemplos.length ? ` Por ejemplo: ${h.ejemplos.map(esc).join("; ")}.` : ""}</span> <button type="button" class="e19-btn e19-btn-secondary" data-revisar-datos-ir="${esc(h.ir)}">Ir a verlo</button></li>`).join("")}</ul>`;
    }).join("");
    return `<p class="e19-kpi-note"><strong>${r.conAlgo} de ${r.comprobaciones} comprobaciones con algo que mirar</strong> (${esc(hoy)}). Aquí no se cambia nada: cada aviso lleva a la pantalla donde se arregla.</p>${grupos}`;
  }

  function tarjetaHtml() {
    return `<h3 class="escenario-motor-panel-title">Revisar mis datos</h3>
      <p class="e19-kpi-note">Recorre los movimientos, el último extracto y las cuotas de los contratos y dice qué no cuadra. Solo mira: no corrige ni guarda nada.</p>
      <button type="button" class="e19-btn e19-btn-secondary" data-revisar-datos="ir">Revisar mis datos</button>
      <div id="revisarDatosResultado" role="status" aria-live="polite"></div>`;
  }

  function bandera(doc) {
    const d = doc?.documentElement?.dataset || {};
    return d.v3 === "1" && d.tema === "v2";
  }

  function entradaViva() {
    let movimientos = [];
    let cuotasPlan = null;
    try { movimientos = (typeof baseData !== "undefined" && baseData?.transactions) || []; } catch { movimientos = []; }
    try { cuotasPlan = typeof root.svdCuotasPlanModelo === "function" ? root.svdCuotasPlanModelo() : null; } catch { cuotasPlan = null; }
    return { movimientos, hoy: hoyIso(), cuotasPlan };
  }

  function colocar(doc) {
    const grupo = doc.getElementById("ajustes-datos");
    if (!grupo || doc.getElementById("revisarDatosCard")) return;
    const tarjeta = doc.createElement("article");
    tarjeta.id = "revisarDatosCard";
    tarjeta.className = "e19-card revisar-datos-card";
    tarjeta.innerHTML = tarjetaHtml();
    const titulo = grupo.querySelector("h2, h3");
    if (titulo) titulo.after(tarjeta);
    else grupo.prepend(tarjeta);
  }

  function iniciar(doc) {
    if (!doc || doc.__revisarDatos || !bandera(doc)) return;
    doc.__revisarDatos = true;
    const listo = () => {
      colocar(doc);
      doc.addEventListener("click", (event) => {
        const ir = event.target?.closest?.("[data-revisar-datos-ir]");
        if (ir) {
          root.location.hash = ir.dataset.revisarDatosIr;
          return;
        }
        if (!event.target?.closest?.('[data-revisar-datos="ir"]')) return;
        const entrada = entradaViva();
        const caja = doc.getElementById("revisarDatosResultado");
        if (caja) caja.innerHTML = resultadoHtml(comprobar(entrada), entrada.hoy);
      });
    };
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", listo, { once: true });
    else listo();
  }

  if (root && root.document && typeof module === "undefined") iniciar(root.document);

  return { DIAS_ATRASO, GRAVEDADES, TOTAL_COMPROBACIONES, diaValido, comprobar, resultadoHtml, tarjetaHtml, iniciar };
});
