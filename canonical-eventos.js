/**
 * canonical-eventos.js
 *
 * N14 (29/11/2026, D-N62) · «Eventos»: Navidad, vacaciones, la boda de un primo. Un evento cruza partidas (regalos, comidas, viaje,
 * ropa) y el plan reparte por partidas, así que «¿cuánto nos está costando la Navidad?» no tenía respuesta. Un evento tiene nombre,
 * presupuesto y fechas, y **cuenta** los movimientos que el hogar le pone; **no asigna**: el gasto sigue en su partida y ningún real
 * cambia. Se llama «evento» y no «sobre» porque «Sobres» ya es otra cosa en la app (liquidaciones al cerrar el mes).
 *
 * Reglas:
 *   - cuenta lo etiquetado, caiga o no dentro de sus fechas (un regalo comprado el 25/11 es de Navidad): las fechas solo dicen cuándo
 *     se enseña en Hoy y cuándo se da por terminado;
 *   - un gasto suma; una devolución etiquetada resta; un traspaso entre cuentas no cuenta;
 *   - sin presupuesto (0), se dice lo gastado sin «de cuánto».
 * Motor puro: sin DOM, red, almacenamiento ni reloj.
 */
(function attachCanonicalEventos(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalEventos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalEventosFactory() {
  "use strict";

  const MAX_EVENTOS = 50;
  const round2 = (value) => Math.round(Number(value) * 100) / 100;
  const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));

  /** Lo guardado, limpio: eventos válidos y etiquetas que apuntan a un evento que existe. */
  function normalizar(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const eventos = (Array.isArray(src.eventos) ? src.eventos : [])
      .filter((e) => e && typeof e.id === "string" && String(e.nombre || "").trim() && isDay(e.desde) && isDay(e.hasta) && e.desde <= e.hasta)
      .map((e) => ({ id: e.id, nombre: String(e.nombre).trim().slice(0, 60), presupuesto: Math.max(0, round2(Number(e.presupuesto) || 0)), desde: e.desde, hasta: e.hasta }))
      .slice(-MAX_EVENTOS);
    const ids = new Set(eventos.map((e) => e.id));
    const etiquetas = {};
    Object.entries(src.etiquetas && typeof src.etiquetas === "object" ? src.etiquetas : {}).forEach(([mov, id]) => { if (ids.has(id)) etiquetas[mov] = id; });
    return { eventos, etiquetas };
  }

  /**
   * Valida lo que el hogar escribe para crear un evento: { ok, evento?, error? }.
   * @param {{ id?: string, nombre?: string, presupuesto?: number|string|null, desde?: string, hasta?: string }} [params]
   */
  function crear({ id, nombre, presupuesto, desde, hasta } = {}) {
    const n = String(nombre || "").trim();
    if (!n) return { ok: false, error: "Ponle un nombre al evento, por ejemplo «Navidad 2026»." };
    if (!isDay(desde) || !isDay(hasta)) return { ok: false, error: "Faltan las fechas: desde cuándo y hasta cuándo." };
    if (desde > hasta) return { ok: false, error: "La fecha de fin es anterior a la de inicio." };
    const p = presupuesto === "" || presupuesto === null || presupuesto === undefined ? 0 : Number(presupuesto);
    if (!Number.isFinite(p) || p < 0) return { ok: false, error: "El presupuesto tiene que ser un importe, o vacío si no hay." };
    return { ok: true, evento: { id: String(id), nombre: n.slice(0, 60), presupuesto: round2(p), desde, hasta } };
  }

  /**
   * Cuánto lleva un evento.
   * @param {{ id: string, nombre: string, presupuesto: number, desde: string, hasta: string }} evento
   * @param {Array<{ clave: string, importe: number, traspaso?: boolean }>} movimientos los del banco, con su clave (transactionIdentity)
   * @param {Record<string, string>} etiquetas clave del movimiento → id del evento
   * @param {string} hoy AAAA-MM-DD
   */
  function resumen(evento, movimientos = [], etiquetas = {}, hoy = "") {
    const suyos = movimientos.filter((m) => m && etiquetas[m.clave] === evento.id && Number(m.importe) && !m.traspaso);
    const gastado = round2(-suyos.reduce((s, m) => s + Number(m.importe), 0));
    const presupuesto = Number(evento.presupuesto) || 0;
    const estado = !isDay(hoy) ? "desconocido" : hoy < evento.desde ? "proximo" : hoy > evento.hasta ? "terminado" : "activo";
    const dias = isDay(hoy) && estado === "activo" ? Math.round((Date.parse(`${evento.hasta}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86400000) : null;
    return {
      id: evento.id,
      nombre: evento.nombre,
      presupuesto,
      gastado,
      movimientos: suyos.length,
      queda: presupuesto > 0 ? round2(presupuesto - gastado) : null,
      pasado: presupuesto > 0 && gastado > presupuesto,
      estado,
      diasRestantes: dias,
    };
  }

  /** La frase de Hoy: «Navidad 2026: 640 € de 1.200 €, quedan 12 días». */
  function frase(r, euros = (v) => `${Math.round(v)} €`) {
    const de = r.presupuesto > 0 ? ` de ${euros(r.presupuesto)}` : "";
    const cola = r.estado === "activo" ? (r.diasRestantes === 0 ? ", último día" : `, ${r.diasRestantes === 1 ? "queda 1 día" : `quedan ${r.diasRestantes} días`}`) : r.estado === "terminado" ? ", terminado" : "";
    const pasado = r.pasado ? ` (${euros(r.gastado - r.presupuesto)} por encima)` : "";
    return `${r.nombre}: ${euros(r.gastado)}${de}${pasado}${cola}.`;
  }

  return { MAX_EVENTOS, normalizar, crear, resumen, frase };
});
