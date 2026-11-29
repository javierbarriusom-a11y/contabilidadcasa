/**
 * views/anadir-v2.js · N23 (29/11/2026, D-N66 con D-N52; CAT-07 de la decimocuarta auditoría): una sola puerta, «Añadir», para meter datos.
 *
 * Qué es: un botón «Añadir» (flotante en el móvil, sobre la barra de destinos; en el menú lateral del escritorio, junto al buscador) que abre una hoja con
 * cuatro opciones. **Cada una abre lo que ya existe**, no se reescribe nada: se cambia la puerta.
 *   1. Un gasto  → la hoja de «+ Registrar gasto» de Hoy (la de compras con tarjeta o el formulario rápido, la que toque).
 *   2. Un extracto del banco → Importar (#datos-importar).
 *   3. El saldo de una cuenta → Registrar › Saldos.
 *   4. Los reales del mes → Registrar el mes (#registrar-mes).
 *
 * Lo que dice la medida (e2e «N23 · toques»): desde Hoy, apuntar un gasto cuesta 4 toques con el botón de Hoy y **sigue costando 4**
 * (Hoy conserva el suyo). Desde cualquier otra pantalla cuesta 5 (Añadir · Un gasto · concepto · importe · Registrar), los mismos que
 * pasando antes por Hoy: el botón **no gana velocidad**, gana que se llega desde cualquier sitio sin cambiar de pantalla antes.
 *
 * No va en la barra inferior: el diseño (`Hoy.png`) trae cinco destinos sin «+», y a 390 px un sexto hueco truncaría «Movimientos».
 * Con D-N52, las tres entradas de datos que repetía el menú de «Más pantallas» (Carga de datos, Continuidad y Registrar reales del mes de
 * Versiones anteriores) se ven menos en el tema v2: siguen en su enlace y en el buscador (⌘K), nada se borra.
 */
(function attachAnadirV2(root) {
  "use strict";

  const OPCIONES = Object.freeze([
    { id: "gasto", titulo: "Un gasto", detalle: "Concepto e importe; va a su partida." },
    { id: "extracto", titulo: "Un extracto del banco", detalle: "Importar de Compartir, PDF o CSV." },
    { id: "saldo", titulo: "El saldo de una cuenta", detalle: "Poner al día lo que hay en cada cuenta." },
    { id: "reales", titulo: "Los reales del mes", detalle: "Lo gastado y cobrado, por partida." },
  ]);

  /** Pantallas donde ya se está metiendo datos: ahí el botón sobra y taparía el formulario. */
  const SIN_BOTON = Object.freeze(["registrar", "registrar-mes", "datos-importar", "data-entry", "update-data", "conciliar", "update-hub"]);

  /** ¿Sale el botón en esta pantalla? */
  function botonEn(viewId) {
    return !SIN_BOTON.includes(String(viewId || ""));
  }

  const doc = () => (typeof document !== "undefined" ? document : null);
  const $ = (id) => doc()?.getElementById(id) || null;
  const esV2 = () => doc()?.documentElement.dataset.tema === "v2";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const MAS = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  function crear() {
    const d = doc();
    if (!d || $("anadirDialogo")) return;
    const fab = d.createElement("button");
    fab.type = "button";
    fab.id = "anadirFabV2";
    fab.className = "anadir-fab-v2";
    fab.setAttribute("aria-haspopup", "dialog");
    fab.hidden = true;
    fab.dataset.anadirAbrir = "";
    // Con texto y no solo el «+»: Movimientos ya tiene su «+» de Importar y dos iguales con significado distinto confundirían.
    fab.innerHTML = `${MAS}<span>Añadir</span>`;
    d.body.appendChild(fab);

    const dialogo = d.createElement("dialog");
    dialogo.id = "anadirDialogo";
    dialogo.className = "action-review-dialog anadir-dialogo-v2";
    dialogo.setAttribute("aria-labelledby", "anadirTitulo");
    dialogo.innerHTML = `<div>
      <h2 id="anadirTitulo">¿Qué queréis añadir?</h2>
      <p class="e19-kpi-note" id="anadirAviso" role="status" hidden></p>
      <ul class="anadir-lista-v2">${OPCIONES.map((o) => `<li><button type="button" class="anadir-opcion-v2" data-anadir-opcion="${esc(o.id)}"><strong>${esc(o.titulo)}</strong><small>${esc(o.detalle)}</small></button></li>`).join("")}</ul>
      <div class="dialog-actions"><button type="button" class="secondary" data-anadir-cerrar>Cancelar</button></div>
    </div>`;
    d.body.appendChild(dialogo);
  }

  function vistaActual() {
    return (typeof viewFromHash === "function" ? viewFromHash() : (root.location?.hash || "#home").slice(1)) || "home";
  }

  /** Muestra u oculta los dos botones según el tema y la pantalla. */
  function pintar() {
    const visible = esV2() && botonEn(vistaActual());
    const fab = $("anadirFabV2");
    if (fab) fab.hidden = !visible;
  }

  function abrir() {
    crear();
    const d = $("anadirDialogo");
    if (!d || d.open) return;
    const aviso = $("anadirAviso");
    if (aviso) { aviso.hidden = true; aviso.textContent = ""; }
    root.FinanceMedidor?.anotar?.("anadir", "vista");
    d.showModal();
  }

  function cerrar() {
    const d = $("anadirDialogo");
    if (d?.open) d.close();
  }

  function ir(hash) {
    if (root.location) root.location.hash = hash;
  }

  function elegir(id) {
    root.FinanceMedidor?.anotar?.("anadir", `opcion-${id}`);
    if (id === "gasto") {
      const boton = $("homeQuickExpenseOpen");
      // Sin mes abierto con bloques de gasto, el botón de Hoy está desactivado y dice por qué: aquí también se dice, sin cerrar la hoja.
      if (!boton || boton.disabled) {
        const aviso = $("anadirAviso");
        if (aviso) { aviso.textContent = boton?.title || "Ahora mismo no se puede apuntar un gasto: no hay un mes abierto con partidas de gasto."; aviso.hidden = false; }
        return;
      }
      cerrar();
      boton.click();
      return;
    }
    cerrar();
    if (id === "extracto") ir("#datos-importar");
    else if (id === "reales") ir("#registrar-mes");
    else if (id === "saldo") {
      if (typeof setRegistrarTab === "function") setRegistrarTab("balances");
      ir("#registrar");
    }
  }

  function alPulsar(event) {
    const t = event.target;
    if (t.closest?.("[data-anadir-abrir]")) { abrir(); return; }
    const opcion = t.closest?.("[data-anadir-opcion]");
    if (opcion) { elegir(opcion.dataset.anadirOpcion); return; }
    if (t.closest?.("[data-anadir-cerrar]")) cerrar();
  }

  function iniciar() {
    const d = doc();
    if (!d || d.__anadirV2) return;
    d.__anadirV2 = true;
    crear();
    pintar();
    d.addEventListener("click", alPulsar);
    root.addEventListener?.("hashchange", pintar);
    // El tema puede cambiar sin recargar (Funciones en prueba) y los clics del menú navegan sin `hashchange`: la barra de destinos se
    // vuelve a pintar en cada navegación, así que sirve de aviso para volver a decidir si el botón sale.
    if (typeof MutationObserver === "function") {
      const obs = new MutationObserver(pintar);
      obs.observe(d.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
      const barra = $("barraDestinosV2");
      if (barra) obs.observe(barra, { childList: true });
    }
    root.addEventListener?.("popstate", pintar);
  }

  const api = { OPCIONES, SIN_BOTON, botonEn };
  root.FinanceAnadirV2 = api;
  if (typeof document !== "undefined" && document.addEventListener) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
    else iniciar();
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
