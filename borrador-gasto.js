// N136 (12/12/2026) · «Retomar donde lo dejasteis»: el gasto a medias.
//
// En el iPhone una PWA en segundo plano puede cerrarse al cambiar de app. Si alguien empieza «Registrar gasto», se va a mirar el
// importe a la app del banco y al volver el formulario está vacío, se pierde lo escrito. Esto guarda, en este dispositivo y solo
// mientras el formulario está abierto con algo escrito, un borrador (concepto, importe, bloque y partida) y, al volver, ofrece
// «Seguir» o «Descartar». Caduca a las 24 h. No guarda NADA en el plan ni en los reales: es solo lo tecleado.
// Se borra al cerrar el formulario por cualquier vía (registrar o cancelar); si la app muere con el formulario abierto, no hay
// evento de cierre y el borrador queda: justo el caso que se quiere cubrir. Sin app.js: engancha los campos por su id.
(function attachBorradorGasto(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceBorradorGasto = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function borradorGastoFactory() {
  "use strict";

  const CLAVE = "finanzas-borrador-gasto";
  const CADUCA_MS = 24 * 60 * 60 * 1000;

  /** Un borrador válido o null: con algo escrito (concepto o importe), de menos de 24 h y solo con texto. */
  function limpiar(raw, ahora = Date.now()) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const texto = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
    const b = { label: texto(raw.label, 120), amount: texto(raw.amount, 24), section: texto(raw.section, 120), partida: texto(raw.partida, 200), t: Number(raw.t) };
    if (!(b.label.trim() || b.amount.trim())) return null;
    if (!Number.isFinite(b.t) || b.t <= 0 || ahora - b.t > CADUCA_MS || b.t > ahora + 60000) return null;
    return b;
  }

  /** «Teníais un gasto a medias (42 €, Farmacia)». */
  function frase(b) {
    const partes = [b.amount.trim() ? `${b.amount.trim()} €` : "", b.label.trim()].filter(Boolean);
    return `Teníais un gasto a medias${partes.length ? ` (${partes.join(", ")})` : ""}.`;
  }

  function almacen() {
    try { return globalThis.localStorage || null; } catch { return null; }
  }
  function leer(ahora = Date.now(), st = almacen()) {
    try { return limpiar(JSON.parse(st?.getItem(CLAVE) || "null"), ahora); } catch { return null; }
  }
  function guardar(b, st = almacen()) {
    try { st?.setItem(CLAVE, JSON.stringify(b)); } catch { /* sin almacenamiento: no hay borrador */ }
  }
  function borrar(st = almacen()) {
    try { st?.removeItem(CLAVE); } catch { /* nada que borrar */ }
  }

  // ---------- Navegador ----------
  const ID = { label: "homeQuickExpenseLabel", amount: "homeQuickExpenseAmount", section: "homeQuickExpenseSection", partida: "homeQuickExpensePartida" };

  function valores(doc) {
    const v = (id) => doc.getElementById(id)?.value || "";
    return { label: v(ID.label), amount: v(ID.amount), section: v(ID.section), partida: v(ID.partida), t: Date.now() };
  }

  function quitarAviso(doc) {
    doc.getElementById("borradorGastoAviso")?.remove();
  }

  function mostrarAviso(doc, b) {
    quitarAviso(doc);
    if (!doc.body) return;
    const aviso = doc.createElement("div");
    aviso.id = "borradorGastoAviso";
    aviso.setAttribute("role", "status");
    aviso.style.cssText = "position:fixed;left:12px;right:12px;bottom:76px;z-index:60;max-width:520px;margin:0 auto;padding:10px 12px;border-radius:10px;background:#fdf7ef;border:1px solid #f0e0c4;color:#33291a;font:500 14px/1.35 system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.18)";
    const texto = doc.createElement("span");
    texto.textContent = frase(b);
    const seguir = doc.createElement("button");
    seguir.type = "button";
    seguir.dataset.borradorSeguir = "1";
    seguir.textContent = "Seguir";
    const descartar = doc.createElement("button");
    descartar.type = "button";
    descartar.dataset.borradorDescartar = "1";
    descartar.textContent = "Descartar";
    [seguir, descartar].forEach((boton) => { boton.style.cssText = "min-height:44px;padding:0 14px;border-radius:8px;border:1px solid #c9b88f;background:#fff;color:#33291a;font:inherit;font-weight:600"; });
    aviso.append(texto, seguir, descartar);
    doc.body.append(aviso);
  }

  function seguir(doc, b) {
    quitarAviso(doc);
    if (typeof globalThis.openHomeQuickExpenseDialog !== "function") return;
    globalThis.openHomeQuickExpenseDialog();
    const poner = (id, valor, evento = "input") => {
      const campo = doc.getElementById(id);
      if (!campo || valor === "") return;
      campo.value = valor;
      campo.dispatchEvent(new Event(evento, { bubbles: true }));
    };
    poner(ID.label, b.label);
    poner(ID.amount, b.amount);
    if (b.section && [...(doc.getElementById(ID.section)?.options || [])].some((o) => o.value === b.section)) poner(ID.section, b.section, "change");
    if (b.partida && [...(doc.getElementById(ID.partida)?.options || [])].some((o) => o.value === b.partida)) poner(ID.partida, b.partida, "change");
    doc.getElementById(ID.amount)?.focus?.();
  }

  function init(doc = globalThis.document) {
    const dialogo = doc?.getElementById("homeQuickExpenseDialog");
    if (!dialogo || dialogo.dataset.borrador) return;
    dialogo.dataset.borrador = "1";
    const guardarAhora = () => {
      if (!dialogo.open) return;
      const b = valores(doc);
      if (b.label.trim() || b.amount.trim()) guardar(b);
      else borrar();
    };
    dialogo.addEventListener("input", guardarAhora);
    dialogo.addEventListener("change", guardarAhora);
    dialogo.addEventListener("close", () => borrar()); // registrar o cancelar: ya no hay nada a medias
    // Al ocultarse la página con el formulario abierto, una última copia (el último carácter pudo no disparar `input`).
    doc.addEventListener("visibilitychange", () => { if (doc.visibilityState === "hidden") guardarAhora(); });
    globalThis.addEventListener?.("pagehide", guardarAhora);
    doc.addEventListener("click", (event) => {
      const b = leer();
      if (event.target?.closest?.("[data-borrador-descartar]")) { borrar(); quitarAviso(doc); }
      else if (event.target?.closest?.("[data-borrador-seguir]") && b) seguir(doc, b);
    });
    const b = leer();
    if (b && !dialogo.open) mostrarAviso(doc, b);
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(() => init(document), 0));
    else setTimeout(() => init(document), 0);
  }

  return { CLAVE, CADUCA_MS, limpiar, frase, leer, guardar, borrar, init };
});
