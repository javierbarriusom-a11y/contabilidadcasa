/**
 * canonical-anyo-pasado.js
 *
 * N9 (28/11/2026, D-N62) · «El año pasado, este mes»: lo que llega cada año y no está en el plan. La estacionalidad ya existe por
 * categoría (ML-1, «vuestros julios gastan un 15 % más»); esto la baja al **cargo concreto**: qué se pagó en el mismo mes del año
 * anterior que no se ve en los meses de antes (no es de cada mes) y que la partida de ese mes no tiene prevista. Es la nota del hogar a P1
 * (19/10): «estimar con el histórico del mismo mes del año anterior».
 *
 * Reglas de honestidad:
 *   - con un solo año de historia no se distingue «cada año» de «una vez»: el motor no añade nada, solo lista; el hogar decide, y lo
 *     que marca «Fue una vez» no vuelve a salir;
 *   - un cargo que también aparece en alguno de los meses de antes del mes que se planifica es de cada mes (o de cada pocos): no entra;
 *   - sin movimientos en el mes del año anterior no hay historia, y se dice (no es «no hay nada»).
 * Motor puro: sin DOM, red ni almacenamiento.
 */
(function attachCanonicalAnyoPasado(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalAnyoPasado = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalAnyoPasadoFactory() {
  "use strict";

  const SCHEMA_ID = "finance-anyo-pasado/v1";
  const MINIMO = 30;
  const MAXIMO_FILAS = 8;
  const VENTANA = 3;

  const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const mesValido = (k) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(k || ""));

  /** El mes `k` desplazado `n` meses (n negativo, hacia atrás). */
  function mesMas(k, n) {
    const y = Number(k.slice(0, 4));
    const m = Number(k.slice(5, 7)) - 1 + n;
    const yy = y + Math.floor(m / 12);
    const mm = ((m % 12) + 12) % 12;
    return `${yy}-${String(mm + 1).padStart(2, "0")}`;
  }

  /**
   * @param {{
   *   mes?: string,
   *   movimientos?: Array<{ fecha: string, importe: number, clave: string, concepto?: string, partidaKey?: string|null,
   *     partidaNombre?: string|null, excluir?: boolean }>,
   *   previstos?: Record<string, number>,
   *   descartados?: string[],
   *   minimo?: number, maximo?: number, ventana?: number,
   * }} params
   *   `mes`: el que se planifica («2026-12»). `movimientos`: los del banco (gasto en negativo), con la clave del concepto sin el mes (la de
   *   las reglas de Movimientos) y su partida si la tiene. `excluir`: lo que no se planifica aquí (traspasos, cuotas de deuda).
   *   `previstos`: el previsto de cada partida en `mes`. `descartados`: claves marcadas «Fue una vez».
   * @returns {{ ok: boolean, schemaId?: string, motivo?: string, mesOrigen?: string, sinHistoria?: boolean, filas?: Array<object>, total?: number,
   *   ocultas?: number }}
   */
  function cargos(params = {}) {
    const mes = String(params.mes || "");
    if (!mesValido(mes)) return { ok: false, motivo: "Falta el mes que se planifica." };
    const minimo = Number.isFinite(Number(params.minimo)) ? Number(params.minimo) : MINIMO;
    const maximo = Number.isFinite(Number(params.maximo)) ? Number(params.maximo) : MAXIMO_FILAS;
    const ventana = Number.isFinite(Number(params.ventana)) ? Number(params.ventana) : VENTANA;
    const mesOrigen = mesMas(mes, -12);
    const previos = new Set(Array.from({ length: ventana }, (_, i) => mesMas(mes, -(i + 1))));
    const descartados = new Set((params.descartados || []).map(String));
    const previstos = params.previstos || {};
    const movs = (params.movimientos || []).filter((m) => m && /^\d{4}-\d{2}/.test(String(m.fecha || "")) && Number.isFinite(Number(m.importe)));
    const delOrigen = movs.filter((m) => String(m.fecha).slice(0, 7) === mesOrigen);
    if (!delOrigen.length) return { ok: true, mesOrigen, sinHistoria: true, filas: [], total: 0, ocultas: 0 };
    // Lo que se ve en los meses de justo antes del que se planifica es de cada mes (o de cada pocos): no es «lo que llega cada año».
    const recientes = new Set(movs.filter((m) => previos.has(String(m.fecha).slice(0, 7)) && Number(m.importe) < 0).map((m) => String(m.clave)));
    const grupos = new Map();
    delOrigen.forEach((m) => {
      if (!(Number(m.importe) < 0) || m.excluir || !m.clave) return;
      const clave = String(m.clave);
      if (recientes.has(clave) || descartados.has(clave)) return;
      const g = grupos.get(clave) || { clave, concepto: m.concepto || clave, importe: 0, fecha: "", partidaKey: m.partidaKey || null, partidaNombre: m.partidaNombre || null, cargos: 0 };
      g.importe = round2(g.importe + Math.abs(Number(m.importe)));
      g.cargos += 1;
      if (String(m.fecha) > g.fecha) g.fecha = String(m.fecha).slice(0, 10);
      if (!g.partidaKey && m.partidaKey) Object.assign(g, { partidaKey: m.partidaKey, partidaNombre: m.partidaNombre || null });
      grupos.set(clave, g);
    });
    const todas = [...grupos.values()]
      .filter((g) => g.importe >= minimo)
      .map((g) => {
        const previsto = g.partidaKey && Number.isFinite(Number(previstos[g.partidaKey])) ? round2(Number(previstos[g.partidaKey])) : null;
        const estado = !g.partidaKey ? "sin-partida" : previsto === null || previsto <= 0 ? "sin-previsto" : previsto < g.importe ? "no-llega" : "cubierto";
        return { ...g, previsto, estado, falta: estado === "cubierto" ? 0 : round2(g.importe - (previsto && previsto > 0 ? previsto : 0)) };
      })
      .filter((g) => g.estado !== "cubierto")
      .sort((a, b) => b.importe - a.importe || a.concepto.localeCompare(b.concepto));
    const filas = todas.slice(0, Math.max(0, maximo));
    return { ok: true, schemaId: SCHEMA_ID, mesOrigen, sinHistoria: false, filas, total: round2(todas.reduce((s, g) => s + g.importe, 0)), ocultas: todas.length - filas.length };
  }

  return { SCHEMA_ID, MINIMO, MAXIMO_FILAS, VENTANA, mesMas, cargos };
});
