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
    const conflict = input.remoteHeadKnown === false || Boolean(input.remoteHeadSnapshotId && (input.pendingRecord.baseHeadSnapshotId ?? null) !== input.remoteHeadSnapshotId); // nube vacía: nada que pisar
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
   * De qué revisión de la nube puede partir este equipo (23/12/2026). Regla: solo de una que ya tenga APLICADA. Antes se adoptaba la recién leída sin
   * aplicarla (dos versiones sin resolver, lectura a medias, un guardado durante la carga) y el siguiente guardado, automático o no, pisaba lo del otro equipo.
   *   now: lo que vale mientras se carga. Con una pendiente hecha sobre esa misma revisión (o con la nube vacía), esa. Con una pendiente de otra, la base de
   *        la pendiente y «sin conocer»: nada se envía hasta que el hogar elija. Sin pendiente, «sin conocer» hasta aplicar la nube.
   *   cloud: la revisión leída, que se adopta al aplicarla (headApplied).
   */
  function headAfterLoad({ pendingRecord = null, known = false, snapshotId = null } = {}) {
    const cloud = { known: Boolean(known), snapshotId: known ? snapshotId || null : null };
    if (!pendingRecord) return { conflict: false, now: { known: false, snapshotId: null }, cloud };
    const base = pendingRecord.baseHeadSnapshotId ?? null;
    const conflict = !cloud.known || Boolean(cloud.snapshotId && base !== cloud.snapshotId);
    return { conflict, now: conflict ? { known: false, snapshotId: base } : cloud, cloud };
  }

  /** La revisión que se puede adoptar al aplicar lo leído: si la vigente no se pudo leer y lo que hay es otra copia, ninguna. */
  function headApplied(cloud, { activeError = null, snapshotId = null } = {}) {
    return activeError && snapshotId !== cloud.snapshotId ? { known: false, snapshotId: null } : cloud;
  }

  return { assessRecovery, shortFingerprint, headAfterLoad, headApplied };
});
