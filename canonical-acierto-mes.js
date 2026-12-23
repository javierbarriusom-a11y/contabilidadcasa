// PV-7 (segunda pieza) · «de N cobros y pagos previstos, cuántos llegaron en fecha y por su importe». Compara la foto del mes (foto-mes.js), tomada
// antes de que empezara, con los movimientos de los extractos. Motor puro: ni DOM, ni almacenamiento, ni reloj. Solo mide. Diseño: docs/PV7_FOTO_DEL_MES.md.
//
//   · En fecha: hasta MARGEN_DIAS de diferencia. En importe: hasta MARGEN_PCT de lo previsto. Acierto: las dos cosas.
//   · Un cargo del 31 que entra el 1 (o al revés) cuenta para el mes en que se esperaba: manda la cercanía al día previsto, salvo que el hogar haya elegido mes.
//   · «No aparece» solo si se ha visto entero el periodo en que podía llegar y no hay nada que pueda serlo. Si no, «sin comprobar», con su motivo.
//   · Lo que queda sin comprobar no entra en el total medido: ni acierto ni fallo. Se dice aparte.
//   · Pagado en varias veces, en días separados: se enseña la suma, pero no hay un día que comparar. Sin comprobar.
//   · La previsión da una línea por partida y mes. Si una foto trajera dos, no se reparte a ojo: sin comprobar.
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

  const DIAS_VECINO = 15; // un movimiento de la partida a esta distancia, en otro mes, impide decir que no aparece

  /** El mismo día en el mes de antes o de después; el último día sigue siendo el último. */
  function otroMes(fecha, paso) {
    const n = Number(fecha.slice(0, 4)) * 12 + Number(fecha.slice(5, 7)) - 1 + paso;
    const mes = `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
    const fin = finDeMes(mes);
    return fecha === finDeMes(fecha.slice(0, 7)) || `${mes}-${fecha.slice(8)}` > fin ? fin : `${mes}-${fecha.slice(8)}`;
  }

  /**
   * De los movimientos de una partida, los que cuentan para lo previsto en `p.fecha` y los que podrían ser suyos sin que se pueda asegurar.
   * `vecinas`: cuándo se esperaba en los meses de al lado. Un movimiento cuenta como mucho para un mes.
   */
  function repartir(mes, p, vecinas, movimientos) {
    const lejos = (m, f) => Math.abs(dia(m.date) - dia(f));
    const suyos = [];
    const posibles = [];
    const delMes = []; // del mes, pero más cerca de lo que se esperaba en otro: el recibo que siempre llega una semana tarde
    movimientos.forEach((m) => {
      if (m.fijo) { if (m.mes === mes) suyos.push(m); return; }
      const propia = lejos(m, p.fecha);
      const deOtra = Math.min(...vecinas.map((f) => lejos(m, f)));
      if (propia <= MARGEN_DIAS && (propia < deOtra || (propia === deOtra && m.mes === mes))) suyos.push(m);
      else if (deOtra <= MARGEN_DIAS) { if (m.mes === mes || propia <= DIAS_VECINO) posibles.push(m); }
      else if (m.mes === mes) (p.estimado || propia <= deOtra ? suyos : delMes).push(m);
      else if (propia <= DIAS_VECINO) posibles.push(m);
    });
    // Con otro pago suyo en el mes no se descarta ninguno: son varios pagos.
    if (suyos.length) return { suyos: [...suyos, ...delMes].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)), posibles };
    return { suyos, posibles: [...posibles, ...delMes].sort((a, b) => lejos(a, p.fecha) - lejos(b, p.fecha)) };
  }

  /**
   * @param {{
   *   mes: string,
   *   lineas: Array<[string, string, number, string?]>,
   *   movimientos?: Array<{ serie: string, date: string, importe: number, mes?: string, fijo?: boolean }>,
   *   sinPartida?: Array<{ tipo: string, date: string, importe: number }>,
   *   anotados?: Set<string>, porRevisar?: Set<string>, borradas?: Set<string>,
   *   visto?: (serie: string, desde: string, hasta: string) => boolean,
   *   esperadaEn?: (serie: string, paso: number) => string[] | null,
   * }} input `movimientos`: los que tienen partida, del mes y de los de al lado (`mes`: al que cuentan; `fijo`: lo eligió el hogar). `sinPartida`: los demás
   *   (tipo: income | expense). `visto`: ¿cubren los extractos ese periodo en las cuentas de la partida? `esperadaEn`: los días en que su foto la esperaba el mes de
   *   antes (-1) o el de después (1); null si no hay foto de ese mes, y entonces se supone el mismo día.
   */
  function medir({ mes, lineas, movimientos = [], sinPartida = [], anotados = new Set(), porRevisar = new Set(), borradas = new Set(), visto = () => false, esperadaEn = () => null }) {
    const porSerie = new Map();
    (Array.isArray(lineas) ? lineas : []).forEach(([serie, fecha, importe, confianza]) => {
      if (!serie || !ISO.test(fecha) || !(Math.abs(Number(importe)) > 0)) return;
      if (!porSerie.has(serie)) porSerie.set(serie, []);
      porSerie.get(serie).push({ fecha, importe: round2(Math.abs(Number(importe))), estimado: confianza === "estimated" });
    });
    const partidas = [];
    const medirUna = (serie, p, varias) => {
      const base = { serie, tipo: String(serie).split("|")[0], fecha: p.fecha, importe: p.importe, estimado: p.estimado, llego: "", real: null, dias: null, pagos: 0, desde: "", motivo: "" };
      const sin = (motivo, extra = {}) => ({ ...base, ...extra, estado: "sin-comprobar", motivo });
      if (borradas.has(serie)) return sin("borrada");
      if (porRevisar.has(serie)) return sin("por-revisar");
      if (varias) return sin("varias");
      const { suyos, posibles } = repartir(mes, p, [-1, 1].flatMap((paso) => esperadaEn(serie, paso) || [otroMes(p.fecha, paso)]), movimientos
        .filter((m) => m.serie === serie && ISO.test(m.date) && Math.abs(Number(m.importe)) > 0)
        .map((m) => ({ date: m.date, importe: round2(Math.abs(Number(m.importe))), mes: m.mes || m.date.slice(0, 7), fijo: Boolean(m.fijo) }))
        .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)));
      if (!suyos.length) {
        if (anotados.has(serie)) return sin("anotado");
        // Todo el mes, y si se esperaba al final o en el siguiente, también los días de margen.
        const desde = p.fecha < `${mes}-01` ? p.fecha : `${mes}-01`;
        const hasta = isoDe(Math.max(dia(finDeMes(mes)), dia(p.fecha) + MARGEN_DIAS));
        if (posibles.length) return sin("en-otro-mes", { llego: posibles[0].date, real: posibles[0].importe });
        if (!visto(serie, desde, hasta)) return sin("sin-extracto");
        if (sinPartida.some((m) => m.tipo === base.tipo && m.date >= desde && m.date <= hasta && parecido(p.importe, Math.abs(Number(m.importe))))) return sin("sin-partida");
        return { ...base, estado: "no-aparece" };
      }
      const real = round2(suyos.reduce((n, m) => n + m.importe, 0));
      const ultimo = suyos[suyos.length - 1].date;
      if (dia(ultimo) - dia(suyos[0].date) > MARGEN_DIAS) return sin("varios-pagos", { real, pagos: suyos.length, desde: suyos[0].date, llego: ultimo });
      const llego = suyos.reduce((a, b) => (b.importe > a.importe ? b : a)).date;
      const dias = dia(llego) - dia(p.fecha);
      const enFecha = Math.abs(dias) <= MARGEN_DIAS;
      const enImporte = parecido(p.importe, real);
      return { ...base, llego, real, dias, pagos: suyos.length, desde: suyos[0].date, estado: enFecha && enImporte ? "acierto" : enFecha ? "otro-importe" : enImporte ? "otro-dia" : "otro-dia-e-importe" };
    };
    porSerie.forEach((previstos, serie) => previstos.forEach((p) => partidas.push(medirUna(serie, p, previstos.length > 1))));
    partidas.sort((a, b) => b.importe - a.importe || (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0) || (a.serie < b.serie ? -1 : 1));
    const cuenta = (...estados) => partidas.filter((p) => estados.includes(p.estado)).length;
    const sinComprobar = cuenta("sin-comprobar");
    return {
      schemaId: SCHEMA_ID, mes, partidas,
      resumen: {
        previstos: partidas.length, sinComprobar, medidos: partidas.length - sinComprobar, aciertos: cuenta("acierto"),
        enFecha: cuenta("acierto", "otro-importe"), enImporte: cuenta("acierto", "otro-dia"), noAparecen: cuenta("no-aparece"),
      },
    };
  }

  return Object.freeze({ SCHEMA_ID, MARGEN_DIAS, MARGEN_PCT, medir });
});
