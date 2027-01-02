(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceCanonicalE5 = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SCHEMA_ID = "finance-e5-operations-v1";
  const DEFAULT_RETENTION_POLICY = Object.freeze({
    keepRecent: 30,
    keepMonthlyMonths: 24,
    protectOperations: ["month-close", "month-reopen", "import", "import-undo", "restore"],
    verificationIntervalDays: 30,
  });

  function text(value) { return String(value ?? "").trim(); }
  function clone(value) { return JSON.parse(JSON.stringify(value ?? {})); }
  function validMonthKey(value) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(text(value)); }
  function id(prefix, at = new Date().toISOString()) {
    return `${prefix}-${at}-${Math.random().toString(16).slice(2)}`;
  }

  function latestMonthOperation(payload = {}, monthKey) {
    return (Array.isArray(payload.monthClosures) ? payload.monthClosures : [])
      .filter((item) => item.monthKey === monthKey)
      .slice()
      .sort((left, right) => text(right.occurredAt || right.reopenedAt || right.closedAt)
        .localeCompare(text(left.occurredAt || left.reopenedAt || left.closedAt)))[0] || null;
  }

  function isMonthClosed(payload = {}, monthKey) {
    return latestMonthOperation(payload, monthKey)?.status === "closed";
  }

  function reopenMonth(payload = {}, monthKey, metadata = {}) {
    if (!validMonthKey(monthKey)) throw new Error("El mes que se quiere reabrir no es válido.");
    const reason = text(metadata.reason);
    if (!reason) throw new Error("La reapertura requiere un motivo.");
    const previous = latestMonthOperation(payload, monthKey);
    if (!previous || previous.status !== "closed") throw new Error("Solo se puede reabrir un mes cerrado.");
    const reopenedAt = metadata.reopenedAt || new Date().toISOString();
    const operation = {
      schemaId: SCHEMA_ID,
      id: metadata.id || id(`reopen-${monthKey}`, reopenedAt),
      monthKey,
      status: "reopened",
      operation: "month-reopen",
      occurredAt: reopenedAt,
      reopenedAt,
      reason,
      author: text(metadata.author),
      previousOperationId: previous.id,
      before: { status: "closed", snapshotId: previous.snapshotId || null },
      after: { status: "open" },
    };
    return { ...clone(payload), monthClosures: [...(payload.monthClosures || []), operation] };
  }

  // DISK-IO (12/11/2026): la foto «antes» de un lote no guarda los lotes anteriores. Deshacer nunca la usa (undoImportBatch
  // pone la lista de lotes vigente encima), y cada lote llevaba dentro todos los anteriores con sus propias fotos: crecía
  // anidado con cada importación (2,4 MB de los ~6 MB de la copia del hogar el 12/11/2026).
  function beforeStateWithoutBatches(beforeState) {
    const state = clone(beforeState);
    delete state.importBatches;
    return state;
  }

  function compactImportBatches(batches) {
    return (Array.isArray(batches) ? batches : []).map((batch) => (
      batch && batch.beforeState && typeof batch.beforeState === "object" && "importBatches" in batch.beforeState
        ? { ...batch, beforeState: beforeStateWithoutBatches(batch.beforeState) }
        : batch
    ));
  }

  // Cuota del navegador (2/1/2027, P1 en #854): el «antes» de cada lote es una copia entera del hogar y cada importación, aunque fuera de un movimiento, sumaba otra.
  // En el dispositivo solo el del último lote va entero; cada anterior se guarda como diferencia exacta con el del siguiente (`antesDif`, `antesDe`: su id). En memoria,
  // en la nube y en las copias van siempre enteros. Su estado se guarda con prefijo: una versión anterior de la app, que al deshacerlo pondría un hogar vacío, no lo ve como aplicado.
  const COMPACTO = "compacto:";
  const esObjeto = (valor) => Boolean(valor) && typeof valor === "object" && !Array.isArray(valor);
  const iguales = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

  /** Cómo obtener `a` partiendo de `b`: 0 si son iguales, [valor] si se sustituye, {o,k} campo a campo, {a:[principio, final],v|m} para listas. */
  function diferencia(a, b) {
    if (iguales(a, b)) return 0;
    if (esObjeto(a) && esObjeto(b)) {
      const claves = Object.keys(a), o = {};
      claves.forEach((clave) => {
        const d = Object.hasOwn(b, clave) ? diferencia(a[clave], b[clave]) : [a[clave]];
        if (d !== 0) o[clave] = d;
      });
      return iguales(claves, Object.keys(b)) ? { o } : { o, k: claves };
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      const corto = Math.min(a.length, b.length);
      let i = 0, j = 0;
      while (i < corto && iguales(a[i], b[i])) i += 1;
      while (j < corto - i && iguales(a[a.length - 1 - j], b[b.length - 1 - j])) j += 1;
      const medio = a.slice(i, a.length - j), suyo = b.slice(i, b.length - j);
      return medio.length && medio.length === suyo.length ? { a: [i, j], m: medio.map((item, n) => diferencia(item, suyo[n])) } : { a: [i, j], v: medio };
    }
    return [a];
  }

  function reconstruir(d, b) {
    if (d === 0) return b;
    if (Array.isArray(d)) return d[0];
    if (d.o) return Object.fromEntries((d.k || Object.keys(b)).map((clave) => [clave, Object.hasOwn(d.o, clave) ? reconstruir(d.o[clave], b[clave]) : b[clave]]));
    const [i, j] = d.a;
    return [...b.slice(0, i), ...(d.v || d.m.map((item, n) => reconstruir(item, b[i + n]))), ...b.slice(b.length - j)];
  }

  /** Los lotes leídos del dispositivo, con su «antes» entero. Uno que no se pueda reconstruir queda sin él y como estaba guardado: no se podrá deshacer, pero no se pierde. */
  function expandirLotes(lotes) {
    if (!Array.isArray(lotes) || !lotes.some((lote) => lote?.antesDif !== undefined)) return lotes;
    const antes = new Map(); // por id, de atrás adelante: cada uno parte del siguiente
    const salida = lotes.slice();
    for (let n = lotes.length - 1; n >= 0; n -= 1) {
      const lote = lotes[n];
      if (lote?.antesDif !== undefined && antes.has(lote.antesDe)) {
        // En el sitio que tenía, para que el texto sea el mismo; y copia propia: los lotes no comparten objetos.
        try { salida[n] = clone(Object.fromEntries(Object.entries(lote).filter(([clave]) => clave !== "antesDe").map(([clave, valor]) => (clave === "antesDif" ? ["beforeState", reconstruir(valor, antes.get(lote.antesDe))] : clave === "status" ? [clave, String(valor).replace(COMPACTO, "")] : [clave, valor])))); } catch { /* se queda como estaba */ }
      }
      if (salida[n]?.id && salida[n].beforeState) antes.set(salida[n].id, salida[n].beforeState);
    }
    return salida;
  }

  let ultimoTexto = { entero: null, guardado: null };
  /** El texto de los lotes para el dispositivo. Si lo compactado no devuelve exactamente lo mismo, o no ahorra, van enteros. */
  function lotesATexto(lotes) {
    const entero = JSON.stringify(lotes);
    if (entero === ultimoTexto.entero) return ultimoTexto.guardado;
    let guardado = entero;
    try {
      const todos = JSON.parse(entero), ids = todos.map((lote) => lote?.id);
      if (new Set(ids).size === ids.length) {
        let siguiente = null;
        const compactos = todos.slice();
        for (let n = todos.length - 1; n >= 0; n -= 1) {
          if (!todos[n]?.id || !esObjeto(todos[n].beforeState)) continue;
          const parte = siguiente;
          if (parte) compactos[n] = Object.fromEntries(Object.entries(todos[n]).flatMap(([clave, valor]) => (clave === "beforeState" ? [["antesDif", diferencia(valor, parte.beforeState)], ["antesDe", parte.id]] : [[clave, clave === "status" ? COMPACTO + valor : valor]])));
          siguiente = todos[n];
        }
        const texto = JSON.stringify(compactos);
        if (texto.length < entero.length && JSON.stringify(expandirLotes(JSON.parse(texto))) === entero) guardado = texto;
      }
    } catch { /* enteros */ }
    ultimoTexto = { entero, guardado };
    return guardado;
  }

  function createImportBatch(beforeState, afterState, metadata = {}) {
    const reason = text(metadata.reason || metadata.sourceLabel);
    if (!reason) throw new Error("La importación necesita un origen o motivo.");
    const createdAt = metadata.createdAt || new Date().toISOString();
    return {
      schemaId: SCHEMA_ID,
      id: metadata.id || id("import", createdAt),
      status: "applied",
      sourceLabel: text(metadata.sourceLabel || "Importación"),
      reason,
      createdAt,
      recordCount: Math.max(0, Number(metadata.recordCount || 0)),
      beforeState: beforeStateWithoutBatches(beforeState),
      fotoSeparada: true, // hasta el 28/12/2026 los reales del «antes» podían ser ya los importados: sin esta marca, se avisa al deshacer
      afterFingerprint: text(metadata.afterFingerprint),
      snapshotId: metadata.snapshotId || null,
    };
  }

  function undoImportBatch(payload = {}, batchId, metadata = {}) {
    const batches = Array.isArray(payload.importBatches) ? payload.importBatches : [];
    const batch = batches.find((item) => item.id === batchId);
    if (!batch) throw new Error("El lote de importación no existe.");
    if (batch.status !== "applied") throw new Error("Este lote ya fue deshecho.");
    const reason = text(metadata.reason);
    if (!reason) throw new Error("Deshacer una importación requiere un motivo.");
    if (!batch.beforeState) throw new Error("No se puede reconstruir el estado anterior a esta importación. No se ha cambiado nada");
    const restored = clone(batch.beforeState);
    const undoneAt = metadata.undoneAt || new Date().toISOString();
    const updatedBatches = batches.map((item) => item.id === batchId ? {
      ...item,
      status: "undone",
      undoneAt,
      undoReason: reason,
      undoOperationId: metadata.id || id("import-undo", undoneAt),
    } : item);
    return { ...restored, importBatches: updatedBatches };
  }

  // A16-6: hitos y rachas sobre el mismo historial de cierres (monthClosures) que ya usa
  // latestMonthOperation/isMonthClosed — sin tabla ni estado nuevo. Una racha es un tramo de meses
  // consecutivos en el calendario (sin huecos) cuyo último estado es "closed"; reabrir un mes lo saca
  // de la racha aunque se vuelva a cerrar después, porque cuenta el último estado de cada mes, no si
  // alguna vez estuvo cerrado.
  const MILESTONE_STEPS = Object.freeze([5, 10, 25, 50, 100]);

  function nextMonthKey(key) {
    const [year, month] = text(key).split("-").map(Number);
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    return `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
  }

  function auditMilestonesAndStreaks(monthClosures = []) {
    const list = Array.isArray(monthClosures) ? monthClosures : [];
    const byMonth = new Map();
    list.forEach((item) => {
      const key = text(item.monthKey);
      if (!validMonthKey(key)) return;
      const at = text(item.occurredAt || item.reopenedAt || item.closedAt);
      const current = byMonth.get(key);
      const currentAt = current ? text(current.occurredAt || current.reopenedAt || current.closedAt) : "";
      if (!current || at.localeCompare(currentAt) >= 0) byMonth.set(key, item);
    });
    const months = [...byMonth.keys()].sort();
    const totalClosed = months.filter((key) => byMonth.get(key).status === "closed").length;
    let currentStreak = 0;
    for (let index = months.length - 1; index >= 0; index -= 1) {
      if (byMonth.get(months[index]).status !== "closed") break;
      if (index < months.length - 1 && nextMonthKey(months[index]) !== months[index + 1]) break;
      currentStreak += 1;
    }
    let longestStreak = 0;
    let running = 0;
    let previousKey = null;
    months.forEach((key) => {
      const isClosed = byMonth.get(key).status === "closed";
      const consecutive = previousKey ? nextMonthKey(previousKey) === key : true;
      running = isClosed ? (consecutive ? running + 1 : 1) : 0;
      longestStreak = Math.max(longestStreak, running);
      previousKey = key;
    });
    const reachedMilestones = MILESTONE_STEPS.filter((step) => totalClosed >= step);
    const nextMilestone = MILESTONE_STEPS.find((step) => totalClosed < step) ?? null;
    return {
      totalClosed,
      currentStreak,
      longestStreak,
      milestones: MILESTONE_STEPS,
      reachedMilestones,
      nextMilestone,
      monthsUntilNextMilestone: nextMilestone === null ? null : nextMilestone - totalClosed,
    };
  }

  function buildRetentionPlan(snapshots = [], policy = {}) {
    const effective = { ...DEFAULT_RETENTION_POLICY, ...(policy || {}) };
    const ordered = snapshots.slice().sort((a, b) => text(b.created_at).localeCompare(text(a.created_at)));
    const monthly = new Set();
    const retained = [];
    const candidates = [];
    ordered.forEach((snapshot, index) => {
      const operation = text(snapshot.operation || snapshot.metadata?.operation);
      const month = text(snapshot.created_at).slice(0, 7);
      const protectedOperation = effective.protectOperations.includes(operation);
      const recent = index < effective.keepRecent;
      const monthlySample = month && !monthly.has(month) && monthly.size < effective.keepMonthlyMonths;
      if (monthlySample) monthly.add(month);
      const item = { ...snapshot, retentionReason: protectedOperation ? "operation" : recent ? "recent" : monthlySample ? "monthly" : "candidate" };
      (protectedOperation || recent || monthlySample ? retained : candidates).push(item);
    });
    return { policy: effective, retained, candidates, deletionAutomatic: false };
  }

  function verifySnapshotSet(snapshots = [], verify) {
    const results = snapshots.map((snapshot) => ({ id: snapshot.id, ...(verify(snapshot) || {}) }));
    return { checked: results.length, valid: results.filter((item) => item.valid).length,
      invalid: results.filter((item) => !item.valid), results };
  }

  return { SCHEMA_ID, DEFAULT_RETENTION_POLICY, MILESTONE_STEPS, latestMonthOperation, isMonthClosed, reopenMonth,
    createImportBatch, compactImportBatches, expandirLotes, lotesATexto, undoImportBatch, buildRetentionPlan, verifySnapshotSet, validMonthKey, auditMilestonesAndStreaks };
});
