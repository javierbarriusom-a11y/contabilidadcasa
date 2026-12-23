// PV-7 (segunda pieza) · «de N cobros y pagos previstos, cuántos llegaron en fecha y por su importe». Compara la foto del mes (foto-mes.js), tomada
// antes de que empezara, con los movimientos de los extractos. Motor puro: ni DOM, ni almacenamiento, ni reloj. Solo mide. Diseño: docs/PV7_FOTO_DEL_MES.md.
//
//   · En fecha: hasta MARGEN_DIAS de diferencia. En importe: hasta MARGEN_PCT de lo previsto. Acierto: las dos cosas.
//   · «No llegó» solo si se ha visto entero el periodo en que podía llegar y nada sin partida se le parece. Si no, «sin comprobar», con su motivo.
//   · Lo que queda sin comprobar no entra en el total medido: ni acierto ni fallo. Se dice aparte.
//   · Un real anotado a mano prueba el importe, no el día: sin comprobar.
//   · Varios movimientos de una partida: cada previsto se empareja con el más cercano en fecha y los que sobran se suman al más cercano (un recibo pagado en
//     dos veces es un solo previsto). El día que cuenta es el del movimiento mayor.
(function attachCanonicalAciertoMes(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalAciertoMes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCanonicalAciertoMes() {
  "use strict";

  const SCHEMA_ID = "finance-pv7-acierto-mes/v1";
  const MARGEN_DIAS = 2;
  const MARGEN_PCT = 0.05;
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  const dia = (iso) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86400000);
  const isoDe = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
  const parecido = (previsto, real) => Math.abs(real - previsto) <= previsto * MARGEN_PCT + 0.005;
  const finDeMes = (mes) => isoDe(dia(`${Number(mes.slice(5)) === 12 ? `${Number(mes.slice(0, 4)) + 1}-01` : `${mes.slice(0, 4)}-${String(Number(mes.slice(5)) + 1).padStart(2, "0")}`}-01`) - 1);

  /** Los movimientos de cada previsto de una partida: primero parejas de menor distancia, después cada sobrante con el más cercano. */
  function emparejar(previstos, movimientos) {
    const grupos = previstos.map(() => []);
    const libres = new Set(movimientos.map((_, i) => i));
    const parejas = previstos.flatMap((p, pi) => movimientos.map((m, mi) => ({ pi, mi, d: Math.abs(dia(p.fecha) - dia(m.date)), e: Math.abs(p.importe - m.importe) })))
      .sort((a, b) => a.d - b.d || a.e - b.e || a.pi - b.pi || a.mi - b.mi);
    parejas.forEach(({ pi, mi }) => { if (!grupos[pi].length && libres.has(mi)) { grupos[pi].push(movimientos[mi]); libres.delete(mi); } });
    parejas.forEach(({ pi, mi }) => { if (libres.has(mi)) { grupos[pi].push(movimientos[mi]); libres.delete(mi); } });
    return grupos;
  }

  /**
   * @param {{
   *   mes: string,
   *   lineas: Array<[string, string, number, string?]>,
   *   movimientos?: Array<{ serie: string, date: string, importe: number }>,
   *   sinPartida?: Array<{ tipo: string, date: string, importe: number }>,
   *   anotados?: Set<string>, porRevisar?: Set<string>,
   *   visto?: (serie: string, desde: string, hasta: string) => boolean,
   * }} input `movimientos`: los del mes al que cuentan, con su partida. `sinPartida`: los demás (tipo: income | expense). `visto`: ¿cubre un extracto ese periodo?
   */
  function medir({ mes, lineas, movimientos = [], sinPartida = [], anotados = new Set(), porRevisar = new Set(), visto = () => false }) {
    const porSerie = new Map();
    (Array.isArray(lineas) ? lineas : []).forEach(([serie, fecha, importe, confianza]) => {
      if (!serie || !ISO.test(fecha) || !(Math.abs(Number(importe)) > 0)) return;
      if (!porSerie.has(serie)) porSerie.set(serie, []);
      porSerie.get(serie).push({ serie, tipo: String(serie).split("|")[0], fecha, importe: round2(Math.abs(Number(importe))), estimado: confianza === "estimated" });
    });
    const partidas = [];
    porSerie.forEach((previstos, serie) => {
      const suyos = movimientos.filter((m) => m.serie === serie && ISO.test(m.date) && Math.abs(Number(m.importe)) > 0).map((m) => ({ date: m.date, importe: round2(Math.abs(Number(m.importe))) }));
      emparejar(previstos, suyos).forEach((grupo, i) => {
        const p = previstos[i];
        const base = { serie, tipo: p.tipo, fecha: p.fecha, importe: p.importe, estimado: p.estimado, llego: "", real: null, dias: null };
        const sin = (motivo) => partidas.push({ ...base, estado: "sin-comprobar", motivo });
        if (porRevisar.has(serie)) return sin("por-revisar");
        if (!grupo.length) {
          if (anotados.has(serie)) return sin("anotado");
          // Todo el mes, y si se esperaba al final o en el siguiente, también los días de margen.
          const desde = p.fecha < `${mes}-01` ? p.fecha : `${mes}-01`;
          const hasta = isoDe(Math.max(dia(finDeMes(mes)), dia(p.fecha) + MARGEN_DIAS));
          if (!visto(serie, desde, hasta)) return sin("sin-extracto");
          if (sinPartida.some((m) => m.tipo === p.tipo && m.date >= desde && m.date <= hasta && parecido(p.importe, Math.abs(Number(m.importe))))) return sin("sin-partida");
          return partidas.push({ ...base, estado: "no-llego", motivo: "" });
        }
        const real = round2(grupo.reduce((n, m) => n + m.importe, 0));
        const llego = grupo.reduce((a, b) => (b.importe > a.importe ? b : a)).date;
        const dias = dia(llego) - dia(p.fecha);
        const enFecha = Math.abs(dias) <= MARGEN_DIAS;
        const enImporte = parecido(p.importe, real);
        partidas.push({ ...base, llego, real, dias, estado: enFecha && enImporte ? "acierto" : enFecha ? "otro-importe" : enImporte ? "otro-dia" : "otro-dia-e-importe", motivo: "" });
      });
    });
    partidas.sort((a, b) => b.importe - a.importe || (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0) || (a.serie < b.serie ? -1 : 1));
    const cuenta = (...estados) => partidas.filter((p) => estados.includes(p.estado)).length;
    const sinComprobar = cuenta("sin-comprobar");
    return {
      schemaId: SCHEMA_ID, mes, partidas,
      resumen: {
        previstos: partidas.length, sinComprobar, medidos: partidas.length - sinComprobar, aciertos: cuenta("acierto"),
        enFecha: cuenta("acierto", "otro-importe"), enImporte: cuenta("acierto", "otro-dia"), noLlegaron: cuenta("no-llego"),
      },
    };
  }

  return Object.freeze({ SCHEMA_ID, MARGEN_DIAS, MARGEN_PCT, medir });
});
