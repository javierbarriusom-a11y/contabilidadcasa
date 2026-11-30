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

  /**
   * N34 (30/11/2026, D-N67) · poner varios movimientos en un evento de una vez, desde una búsqueda y/o un periodo. Nada se asigna sin que
   * quien lo hace vea la lista y pueda quitar filas: por fechas cae lo que no es del evento (el alquiler del 1/1), así que la selección
   * por defecto es prudente y la decide quien aplica.
   *
   * Cada fila: { clave, fecha, importe, traspaso? }. `etiquetas`: clave → id del evento (lo guardado). `eventoId`: el destino.
   * Devuelve, por fila, si se puede marcar y si va marcada de entrada:
   *   - un traspaso entre cuentas propias no se ofrece (no es gasto ni ingreso);
   *   - ya está en este evento → `estado: "ya"`, marcada y fija;
   *   - está en OTRO evento → `estado: "otro"`, **sin marcar** (no se quita de donde está sin que se vea: hay que marcarla);
   *   - un ingreso (importe positivo) → `estado: "ingreso"`, sin marcar (una devolución se puede marcar a mano: resta del evento);
   *   - un gasto sin evento → `estado: "libre"`, marcado.
   * `desde`/`hasta` (opcionales, AAAA-MM-DD, inclusivos) dejan fuera las filas de fuera del periodo.
   */
  function planBloque(filas = [], etiquetas = {}, eventoId = "", { desde = "", hasta = "" } = {}) {
    const dentro = (f) => (!isDay(desde) || String(f.fecha) >= desde) && (!isDay(hasta) || String(f.fecha) <= hasta);
    return (Array.isArray(filas) ? filas : [])
      .filter((f) => f && f.clave && Number(f.importe) && !f.traspaso && dentro(f))
      .map((f) => {
        const actual = etiquetas[f.clave] || "";
        const estado = actual && actual === eventoId ? "ya" : actual ? "otro" : Number(f.importe) > 0 ? "ingreso" : "libre";
        return { clave: f.clave, fecha: String(f.fecha), importe: Number(f.importe), nombre: String(f.nombre ?? ""), estado, desde: actual, marcada: estado === "libre" || estado === "ya", fija: estado === "ya" };
      });
  }

  /** Lo que ocurrirá al aplicar: cuántos se ponen, cuántos vienen de otro evento, cuánto suman (gasto positivo, devolución resta). */
  function resumenBloque(plan = [], marcadas = new Set()) {
    const elegidas = plan.filter((f) => !f.fija && marcadas.has(f.clave));
    const yaEstan = plan.filter((f) => f.estado === "ya").length;
    const suma = round2(-elegidas.reduce((s, f) => s + f.importe, 0)) + 0; // + 0: que no salga -0
    return { poner: elegidas.length, deOtro: elegidas.filter((f) => f.estado === "otro").length, yaEstan, suma };
  }

  /** Aplica: devuelve las etiquetas nuevas y, para deshacer, lo que había antes en cada clave tocada ("" = nada). */
  function aplicarBloque(etiquetas = {}, claves = [], eventoId = "") {
    const nuevas = { ...etiquetas };
    const antes = {};
    (Array.isArray(claves) ? claves : []).forEach((c) => {
      if (!c || !eventoId || nuevas[c] === eventoId) return;
      antes[c] = nuevas[c] || "";
      nuevas[c] = eventoId;
    });
    return { etiquetas: nuevas, antes, puestas: Object.keys(antes).length };
  }

  /** Deshacer: vuelve cada clave a lo que tenía. */
  function deshacerBloque(etiquetas = {}, antes = {}) {
    const vuelta = { ...etiquetas };
    Object.entries(antes).forEach(([c, ev]) => { if (ev) vuelta[c] = ev; else delete vuelta[c]; });
    return vuelta;
  }

  return { MAX_EVENTOS, normalizar, crear, resumen, frase, planBloque, resumenBloque, aplicarBloque, deshacerBloque };
});
