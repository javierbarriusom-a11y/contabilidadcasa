"use strict";

// G2-c aislado. La ficha agrupa datos de appStatePayload y la foto LOCAL
// debt-capital-snapshot-at-close (null si no hay ninguna). No enviar la ficha
// a la nube. Las firmas solo se verifican en el flujo de cierre autorizado.
(function conectar(root, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./pestana-tres-versiones.js"));
  else root.FinanceContratosPestana = fabrica(root.FinanceTresVersiones);
})(globalThis, function crear(comparador) {
  const claveFoto = "debt-capital-snapshot-at-close";
  const bloqueo = (motivo) => ({ estado: "bloqueado", motivo });
  const texto = (s) => typeof s === "string" && s.trim().length > 0;
  const mapa = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  const iguales = (a, b) => a === b || (a && b && typeof a === "object" && typeof b === "object" &&
    Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => Object.hasOwn(b, k) && iguales(a[k], b[k])));

  function comprobarContratos(ficha) {
    const ids = new Set(), destinos = new Set(), componentes = new Set();
    for (const contrato of ficha.debtContracts) {
      if (!texto(contrato.id) || ids.has(contrato.id)) return false;
      ids.add(contrato.id);
    }
    for (const contrato of ficha.debtContracts) {
      if (!Object.hasOwn(contrato, "componentIds")) continue;
      if (!Array.isArray(contrato.componentIds) || !contrato.componentIds.length) return false;
      for (const id of contrato.componentIds) {
        if (id === contrato.id || !ids.has(id) || componentes.has(id)) return false;
        componentes.add(id);
      }
    }
    // El agregado y sus componentes nunca se suman ni se liquidan dos veces.
    for (const decision of ficha.debtLiquidations) {
      if (!texto(decision.targetId) || !ids.has(decision.targetId) || destinos.has(decision.targetId)) return false;
      destinos.add(decision.targetId);
    }
    for (const contrato of ficha.debtContracts) {
      if (!contrato.componentIds) continue;
      if (componentes.has(contrato.id)) return false;
      if (destinos.has(contrato.id) && contrato.componentIds.some((id) => destinos.has(id))) return false;
    }
    return true;
  }

  function historial(ficha) {
    const ids = new Set(), ultimas = new Map();
    // closeMonth y reopenMonth añaden al final. No desempatar ramas por fecha.
    for (const op of ficha.monthClosures) {
      if (!texto(op.id) || ids.has(op.id) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(op.monthKey)) return false;
      ids.add(op.id);
      const anterior = ultimas.get(op.monthKey);
      // loadRemoteStateOnce recupera estos cierres sin los dos campos de
      // operación. Conservar la fila original, sin simular una firma nueva.
      const recuperado = op.status === "closed" && op.schemaId === "finance-month-close-v1" &&
        !Object.hasOwn(op, "operation") && !Object.hasOwn(op, "occurredAt") &&
        Object.hasOwn(op, "snapshotId") && texto(op.reason);
      if (op.status === "closed") {
        if (anterior?.status === "closed" || (!recuperado && op.operation !== "month-close") ||
          !mapa(op.actuals?.income) || !mapa(op.actuals?.expense) || !texto(op.closedAt)) return false;
      } else if (op.status !== "reopened" || op.operation !== "month-reopen" || !texto(op.reason) ||
          anterior?.status !== "closed" || op.previousOperationId !== anterior.id || !texto(op.reopenedAt)) return false;
      const fecha = op.status === "closed" ? op.closedAt : op.reopenedAt;
      if (!Number.isFinite(Date.parse(fecha)) || (!recuperado && op.occurredAt !== fecha) ||
          (anterior && Date.parse(fecha) <= Date.parse(anterior.occurredAt ?? anterior.closedAt))) return false;
      ultimas.set(op.monthKey, op);
    }
    // La reapertura no borra el registro histórico local. El cierre tardío
    // de un mes anterior tampoco sustituye la foto más reciente.
    const foto = ficha[claveFoto];
    // null confirma ausencia en este dispositivo. undefined sigue siendo un error.
    if (foto === null) return true;
    // La foto acredita solo su propia firma, incluso tras recibir cierres sin foto.
    return ficha.monthClosures.some(op => op.status === "closed" &&
      op.monthKey === foto?.monthKey && op.closedAt === foto.closedAt) &&
      Number.isFinite(foto.total) && foto.total >= 0;
  }

  function resolver(entrada) {
    if (entrada?.base?.unidad !== "contratos-pagos-cierres") return bloqueo("unidad");
    const resultado = comparador.resolver(entrada);
    if (resultado.estado === "bloqueado") return resultado;
    const fichas = [entrada.base, entrada.local, entrada.guardada].map((v) => v.dato.valor);
    const [base, local, guardada] = fichas;
    try {
      for (const ficha of fichas) {
        if (!["debtContracts", "debtLiquidations", "monthClosures"].every((k) => Array.isArray(ficha[k])) ||
          !mapa(ficha.incomeActuals) || !mapa(ficha.expenseActuals) || !comprobarContratos(ficha)) return bloqueo("contratos");
        if (!historial(ficha) || !base.monthClosures.every((op, i) => iguales(op, ficha.monthClosures[i]))) return bloqueo("historial");
        const previa = base[claveFoto], foto = ficha[claveFoto];
        if (previa && (!foto || foto.monthKey < previa.monthKey ||
          (foto.monthKey === previa.monthKey && Date.parse(foto.closedAt) < Date.parse(previa.closedAt)))) return bloqueo("foto");
        if (previa && previa.monthKey === foto?.monthKey && previa.closedAt === foto.closedAt &&
            !iguales(previa, foto)) return bloqueo("foto");
      }
    } catch { return bloqueo("dato"); }
    // Si hay nuevas firmas, conservar ambas alternativas pero impedir que una
    // elección genérica suprima el historial. Reconciliar con el cierre efectivo.
    if (resultado.estado === "conflicto" && (!iguales(local.monthClosures, guardada.monthClosures) ||
        !iguales(local[claveFoto], guardada[claveFoto]))) {
      return { ...resultado, elegir: () => bloqueo("conciliar-cierre") };
    }
    return resultado;
  }
  return { resolver };
});
