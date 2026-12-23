(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceRecoveryGuide = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function timestamp(value) {
    const parsed = Date.parse(value || "");
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function shortFingerprint(value) {
    return String(value || "sin huella").slice(0, 12);
  }

  function assessRecovery(input = {}) {
    if (!input.pendingRecord) return { required: false, kind: "none", options: [] };
    const localAt = input.pendingRecord.savedAt || input.pendingRecord.payload?.updatedAt || "";
    const remoteAt = input.remoteUpdatedAt || "";
    const conflict = input.remoteHeadKnown === false || input.pendingRecord.baseHeadSnapshotId !== input.remoteHeadSnapshotId;
    return {
      required: true,
      kind: conflict ? "conflict" : "pending",
      localAt,
      remoteAt,
      localIsNewer: timestamp(localAt) > timestamp(remoteAt),
      localFingerprint: shortFingerprint(input.localFingerprint),
      remoteFingerprint: shortFingerprint(input.remoteFingerprint),
      options: conflict
        ? ["continue-local", "download-local", "use-remote"]
        : ["resume-sync", "continue-local", "download-local", "use-remote"],
    };
  }

  /**
   * De qué revisión de la nube parte este equipo tras leerla (23/12/2026). Con una pendiente hecha sobre otra revisión (o sin poder leer la nube), lo que
   * hay en el equipo NO parte de la que se acaba de leer: se conserva la base de la pendiente y la cabecera queda «sin conocer», así que ningún guardado
   * (automático o no) se envía hasta que el hogar elija. Antes se adoptaba la nueva sin aplicarla y el siguiente guardado pisaba lo del otro equipo.
   * `cloud` es la revisión leída, para cuando se elija «Usar la versión de la nube».
   */
  function headAfterLoad({ pendingRecord = null, known = false, snapshotId = null } = {}) {
    const cloud = { known: Boolean(known), snapshotId: known ? snapshotId || null : null };
    if (!pendingRecord) return { conflict: false, ...cloud, cloud };
    const base = pendingRecord.baseHeadSnapshotId ?? null;
    return cloud.known && base === cloud.snapshotId ? { conflict: false, ...cloud, cloud } : { conflict: true, known: false, snapshotId: base, cloud };
  }

  // La última revisión que este equipo aplicó o publicó, por usuario y libro. Sin conexión no se puede preguntar a la nube: sin este dato, un cambio hecho
  // así se guardaba «sin base» y al volver la red parecía un conflicto aunque nadie más hubiera tocado nada.
  const baseKey = (id) => `financeDashboard:base-nube:${id}`;
  function rememberBase(storage, id, snapshotId) {
    try { if (id && snapshotId) storage.setItem(baseKey(id), snapshotId); } catch { /* sin almacenamiento: como antes, se pregunta de más */ }
  }
  function recallBase(storage, id) {
    try { return (id && storage.getItem(baseKey(id))) || null; } catch { return null; }
  }

  return { assessRecovery, shortFingerprint, headAfterLoad, rememberBase, recallBase };
});
