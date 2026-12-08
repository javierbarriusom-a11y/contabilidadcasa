/**
 * atajos.js
 *
 * N106 · Mapa de teclado en el escritorio (8/12/2026, «sigue con todo lo que puedas sin mí»; solo con ?v3=1, D-N87). El escritorio se
 * usa para las sesiones largas (cierre, clasificar, importar) y los atajos que ya había (⌘K, flechas en las pestañas) no se descubrían.
 *
 * «?» abre una hoja con los atajos. Globales: «g» y luego h/m/p/t/d/a para ir a Hoy, Movimientos, Plan, Patrimonio, Decidir o Ajustes;
 * «/» abre el buscador; «n» abre «Añadir». Nunca con el foco en un campo ni con un diálogo abierto, nunca con ⌘/Ctrl/Alt, y solo desde
 * 861 px (en el móvil no existen). Los de una letra se apagan en la misma hoja (para quien usa un lector de pantalla con sus propias
 * teclas); «?» y ⌘K siguen siempre. Lo que NO hace: J/K en listas ni «E» para clasificar (cada pantalla tiene su teclado propio, y
 * meterlos aquí sería tocar app.js).
 */
(function exposeAtajos(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceAtajos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createAtajos(root) {
  "use strict";

  const CLAVE_APAGADOS = "atajos-apagados";
  const IR = Object.freeze({ h: ["home", "Hoy"], m: ["movements", "Movimientos"], p: ["plan", "Plan"], t: ["patrimonio-resumen", "Patrimonio"], d: ["escenario-simular", "Decidir"], a: ["ajustes", "Ajustes"] });
  const ESPERA_G_MS = 1500;

  // Puro: qué hacer con una tecla, dado si se está en un campo, el prefijo «g» pendiente y si los de una letra están apagados.
  function accion({ key, meta = false, ctrl = false, alt = false, enCampo = false, conDialogo = false, gPendiente = false, apagados = false, ancho = true }) {
    if (meta || ctrl || alt || enCampo || !ancho) return null;
    if (key === "?") return conDialogo ? null : { tipo: "hoja" };
    if (conDialogo || apagados) return null;
    if (gPendiente && Object.prototype.hasOwnProperty.call(IR, key)) return { tipo: "ir", destino: IR[key][0] };
    if (key === "g") return { tipo: "g" };
    if (key === "/") return { tipo: "buscar" };
    if (key === "n") return { tipo: "anadir" };
    return null;
  }

  function esCampo(el) {
    return Boolean(el?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true'], [role='textbox']"));
  }

  function apagados() {
    try {
      return root.localStorage?.getItem(CLAVE_APAGADOS) === "1";
    } catch {
      return false;
    }
  }

  function filaHtml(teclas, que) {
    return `<tr><td>${teclas.map((t) => `<kbd>${t}</kbd>`).join(" ")}</td><td>${que}</td></tr>`;
  }

  function hojaHtml() {
    const ir = Object.entries(IR).map(([k, [, nombre]]) => filaHtml(["g", k], `Ir a ${nombre}`)).join("");
    return `<div class="e17-dialog-head"><div><p class="panel-kicker">Teclado</p><h2 id="atajosTitulo">Atajos</h2></div><button type="button" data-atajos-cerrar aria-label="Cerrar">×</button></div>
      <table class="atajos-tabla"><caption class="sr-only">Atajos de teclado</caption><tbody>
        ${filaHtml(["?"], "Esta hoja")}
        ${filaHtml(["⌘", "K"], "Buscar o hacer (Ctrl+K en Windows)")}
        ${filaHtml(["/"], "Buscar o hacer")}
        ${filaHtml(["n"], "Añadir: un gasto, un extracto…")}
        ${ir}
        ${filaHtml(["←", "→"], "En las pestañas: la anterior y la siguiente")}
        ${filaHtml(["Esc"], "Cerrar una hoja o un diálogo")}
      </tbody></table>
      <label class="atajos-apagar"><input type="checkbox" data-atajos-apagar${apagados() ? " checked" : ""}><span>Apagar los atajos de una letra (si usáis un lector de pantalla con sus propias teclas). «?» y ⌘K siguen.</span></label>
      <p class="e19-kpi-note">Nunca funcionan mientras se escribe en un campo.</p>`;
  }

  function hoja(doc) {
    let dialogo = doc.getElementById("atajosDialog");
    if (!dialogo) {
      dialogo = doc.createElement("dialog");
      dialogo.id = "atajosDialog";
      dialogo.className = "e17-dialog atajos-dialog";
      dialogo.setAttribute("aria-labelledby", "atajosTitulo");
      doc.body.append(dialogo);
      dialogo.addEventListener("click", (event) => {
        if (event.target?.closest?.("[data-atajos-cerrar]") || event.target === dialogo) dialogo.close();
      });
      dialogo.addEventListener("change", (event) => {
        if (!event.target?.matches?.("[data-atajos-apagar]")) return;
        try {
          if (event.target.checked) root.localStorage.setItem(CLAVE_APAGADOS, "1");
          else root.localStorage.removeItem(CLAVE_APAGADOS);
        } catch {
          /* «Solo mirar» o sin almacenamiento: dura lo que la página */
        }
      });
    }
    dialogo.innerHTML = hojaHtml();
    if (typeof dialogo.showModal === "function") dialogo.showModal();
    dialogo.querySelector("[data-atajos-cerrar]")?.focus();
  }

  function ir(doc, destino) {
    const enlace = [...doc.querySelectorAll(`a[href="#${destino}"]`)].find((a) => a.getClientRects().length);
    if (enlace) enlace.click();
    else root.location.hash = destino;
  }

  function bandera(doc) {
    const d = doc?.documentElement?.dataset || {};
    return d.v3 === "1" && d.tema === "v2";
  }

  function iniciar(doc = root.document) {
    if (!doc || doc.__atajos || !bandera(doc)) return;
    doc.__atajos = true;
    let gHasta = 0;
    doc.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.repeat) return;
      const hecho = accion({
        key: event.key,
        meta: event.metaKey,
        ctrl: event.ctrlKey,
        alt: event.altKey,
        enCampo: esCampo(event.target),
        conDialogo: Boolean(doc.querySelector("dialog[open]")),
        gPendiente: Date.now() < gHasta,
        apagados: apagados(),
        ancho: Boolean(root.matchMedia?.("(min-width: 861px)")?.matches),
      });
      if (event.key !== "g") gHasta = 0;
      if (!hecho) return;
      event.preventDefault();
      if (hecho.tipo === "hoja") return hoja(doc);
      if (hecho.tipo === "g") {
        gHasta = Date.now() + ESPERA_G_MS;
        return;
      }
      if (hecho.tipo === "ir") return ir(doc, hecho.destino);
      if (hecho.tipo === "buscar") return doc.querySelector("[data-e17-open='launcher']")?.click();
      if (hecho.tipo === "anadir") return doc.getElementById("anadirMenuV2")?.click();
    });
  }

  if (root && root.document && typeof module === "undefined") {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", () => iniciar(root.document), { once: true });
    else iniciar(root.document);
  }

  return { IR, CLAVE_APAGADOS, accion, hojaHtml, iniciar };
});
