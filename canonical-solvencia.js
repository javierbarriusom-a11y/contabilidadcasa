/**
 * canonical-solvencia.js
 *
 * N10 (29/11/2026, D-N62) · Deuda › Préstamo › «Lo que el banco os va a mirar». Antes de pedir un préstamo, el banco mira tres cosas que
 * la app ya tiene repartidas: el ratio de endeudamiento (cuotas de deuda entre ingresos netos), los ingresos que puede comprobar (las
 * nóminas) y la CIRBE. Esto las junta, con el antes y el después de cada oferta.
 *
 * Reglas de honestidad:
 *   - el 35 % es una referencia habitual, no una norma: cada banco tiene la suya, y se dice;
 *   - los ingresos salen de las nóminas apuntadas de los 3 meses anteriores al actual (las ordinarias, sumando titulares; la media de
 *     los meses que las tienen); sin nóminas, de lo que el hogar escribió en la pestaña, y se dice; sin nada, no hay ratio;
 *   - cancelar deudas con el préstamo puede bajar el ratio aunque se pida más: se compara con la cuota total de deudas de cada oferta;
 *   - la CIRBE se cuenta tal como está conciliada en su pestaña: sin informe, se dice; con operaciones en impago, también.
 * Motor puro: sin DOM, red, almacenamiento ni reloj.
 */
(function attachCanonicalSolvencia(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalSolvencia = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function canonicalSolvenciaFactory() {
  "use strict";

  const REFERENCIA_PCT = 35;
  const MESES = 3;
  const round2 = (value) => Math.round(Number(value) * 100) / 100;
  const finite = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
  const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));

  function mesMas(k, n) {
    const m = Number(k.slice(0, 4)) * 12 + Number(k.slice(5, 7)) - 1 + n;
    return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
  }

  /** Los ingresos netos al mes que el banco puede comprobar: la media de las nóminas ordinarias de los 3 meses anteriores. */
  function ingresos({ nominas = [], hoy = "", manual = null } = {}) {
    if (isDay(hoy)) {
      const meses = Array.from({ length: MESES }, (_, i) => mesMas(hoy.slice(0, 7), -(i + 1)));
      const porMes = meses.map((mes) => (nominas || []).filter((n) => n && n.period === mes && (n.kind || "ordinaria") === "ordinaria" && finite(n.net)).reduce((s, n) => s + Number(n.net), 0));
      const conDato = meses.filter((_, i) => porMes[i] > 0);
      if (conDato.length) {
        const total = porMes.filter((v) => v > 0);
        const titulares = new Set((nominas || []).filter((n) => conDato.includes(n.period)).map((n) => n.holder)).size;
        return { importe: round2(total.reduce((s, v) => s + v, 0) / total.length), fuente: "nominas", meses: conDato.sort(), titulares };
      }
    }
    if (finite(manual) && Number(manual) > 0) return { importe: round2(Number(manual)), fuente: "manual", meses: [], titulares: 0 };
    return { importe: null, fuente: "ninguna", meses: [], titulares: 0 };
  }

  /**
   * @param {{ hoy?: string, nominas?: Array<object>, ingresosManual?: number|null, cuotaHoy?: number, ofertas?: Array<{ label: string, cuota: number }>,
   *   referenciaPct?: number, cirbe?: { status?: string, report?: object, summary?: Record<string, any>|null }|null }} params
   */
  function solvencia(params = {}) {
    const referencia = finite(params.referenciaPct) ? Number(params.referenciaPct) : REFERENCIA_PCT;
    const ing = ingresos({ nominas: params.nominas, hoy: params.hoy, manual: params.ingresosManual });
    const ratio = (cuota) => (ing.importe && finite(cuota) ? round2((Number(cuota) / ing.importe) * 100) : null);
    const filas = [
      { label: "Hoy", cuota: finite(params.cuotaHoy) ? round2(Number(params.cuotaHoy)) : null },
      ...(params.ofertas || []).filter((o) => o && finite(o.cuota)).map((o) => ({ label: `Con ${o.label}`, cuota: round2(Number(o.cuota)) })),
    ].map((f) => {
      const pct = ratio(f.cuota);
      return { ...f, pct, dentro: pct === null ? null : pct <= referencia };
    });
    const c = params.cirbe || null;
    const cirbe = !c || c.status === "no-report" || !c.summary
      ? { estado: "sin-informe", texto: "No hay un informe de la CIRBE anotado en la app: el banco lo pedirá. Se descarga gratis en la web del Banco de España." }
      : {
        estado: c.summary.overdueOperations > 0 ? "impagos" : c.summary.allClean ? "limpia" : "difiere",
        operaciones: c.summary.operations,
        impagos: c.summary.overdueOperations,
        faltanEnApp: c.summary.missingInApp,
        texto: c.summary.overdueOperations > 0
          ? `La CIRBE muestra ${c.summary.overdueOperations} ${c.summary.overdueOperations === 1 ? "operación con importes vencidos" : "operaciones con importes vencidos"}: el banco lo verá. Mejor llegar sabiendo qué contestar y, si se puede, regularizarlo antes.`
          : c.summary.allClean
            ? `La CIRBE cuadra con la app: ${c.summary.operations} ${c.summary.operations === 1 ? "operación" : "operaciones"}, sin impagos.`
            : `La CIRBE tiene ${c.summary.operations} ${c.summary.operations === 1 ? "operación" : "operaciones"} y no cuadra del todo con la app${c.summary.missingInApp ? ` (${c.summary.missingInApp} que la app no tiene)` : ""}: revisadlo en su pestaña antes de ir.`,
      };
    return { ok: true, referencia, ingresos: ing, filas, cirbe };
  }

  return { REFERENCIA_PCT, MESES, ingresos, solvencia };
});
