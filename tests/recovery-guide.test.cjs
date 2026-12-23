const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const guide = require("../recovery-guide.js");
const { codigoApp } = require("./helpers/codigo-app.cjs");

test("una cola compatible ofrece reanudar sin ocultar las alternativas", () => {
  const result = guide.assessRecovery({
    pendingRecord: { savedAt: "2026-07-31T10:00:00Z", baseHeadSnapshotId: "head-1" },
    remoteHeadKnown: true,
    remoteHeadSnapshotId: "head-1",
    remoteUpdatedAt: "2026-07-31T09:00:00Z",
    localFingerprint: "1234567890abcdef",
    remoteFingerprint: "fedcba0987654321",
  });
  assert.equal(result.kind, "pending");
  assert.equal(result.localIsNewer, true);
  assert.ok(result.options.includes("resume-sync"));
  assert.ok(result.options.includes("use-remote"));
});

test("un puntero distinto exige recuperación guiada y no ofrece sincronización automática", () => {
  const result = guide.assessRecovery({
    pendingRecord: { baseHeadSnapshotId: "head-old" },
    remoteHeadKnown: true,
    remoteHeadSnapshotId: "head-new",
  });
  assert.equal(result.kind, "conflict");
  assert.equal(result.options.includes("resume-sync"), false);
  assert.ok(result.options.includes("download-local"));
});

test("solo se parte de una revisión aplicada: con otra pendiente, o sin aplicar la leída, no se puede enviar nada", () => {
  const { headAfterLoad, headApplied } = guide;
  const nube = { known: true, snapshotId: "nueva" };
  const nada = { known: false, snapshotId: null };
  assert.deepEqual(headAfterLoad(nube), { conflict: false, now: nada, cloud: nube }, "sin pendiente: hasta aplicarla, sin conocer");
  assert.deepEqual(headAfterLoad({ ...nube, pendingRecord: { baseHeadSnapshotId: "vieja" } }), { conflict: true, now: { known: false, snapshotId: "vieja" }, cloud: nube });
  assert.deepEqual(headAfterLoad({ ...nube, pendingRecord: {} }), { conflict: true, now: nada, cloud: nube });
  assert.deepEqual(headAfterLoad({ ...nube, pendingRecord: { baseHeadSnapshotId: "nueva" } }), { conflict: false, now: nube, cloud: nube });
  assert.deepEqual(headAfterLoad({ known: false, snapshotId: "x", pendingRecord: { baseHeadSnapshotId: "vieja" } }), { conflict: true, now: { known: false, snapshotId: "vieja" }, cloud: nada }, "sin leer la nube, la pendiente conserva su base");
  const vaciada = headAfterLoad({ known: true, pendingRecord: { baseHeadSnapshotId: "vieja" } });
  assert.deepEqual(vaciada, { conflict: false, now: { known: true, snapshotId: null }, cloud: { known: true, snapshotId: null } }, "nube vacía: no hay nada que pisar");
  assert.equal(guide.assessRecovery({ pendingRecord: { baseHeadSnapshotId: "vieja" }, remoteHeadKnown: true, remoteHeadSnapshotId: null }).kind, "pending");
  assert.deepEqual(headApplied(nube, { snapshotId: "copia-anterior" }), nube, "la vigente está dañada y se recupera otra: como hasta ahora");
  assert.deepEqual(headApplied(nube, { activeError: { message: "red" }, snapshotId: "copia-anterior" }), nada, "la vigente no se pudo leer: no se adopta");
  assert.deepEqual(headApplied(nube, { activeError: { message: "red" }, snapshotId: "nueva" }), nube);
});

test("el service worker solo precachea shell local y excluye Supabase", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "service-worker.js"), "utf8");
  assert.doesNotMatch(source, /supabase-config\.js/);
  assert.doesNotMatch(source, /cdn\.jsdelivr\.net/);
  assert.match(source, /url\.origin !== self\.location\.origin/);
  assert.match(source, /event\.request\.method !== "GET"/);
  assert.match(source, /cache:\s*"reload"/);
  assert.match(source, /precacheFreshShell/);
  assert.doesNotMatch(source, /cache\.addAll/);
});

test("la interfaz registra el modo offline y ofrece las cuatro decisiones de recuperación", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.match(html, /rel="manifest"/);
  assert.match(html, /navigator\.serviceWorker\.register\("\.\/service-worker\.js"\)/);
  assert.match(html, /id="recoveryResumeSync"/);
  assert.match(html, /id="recoveryContinueLocal"/);
  assert.match(html, /id="recoveryDownloadLocal"/);
  assert.match(html, /id="recoveryUseRemote"/);
});

test("la hidratación del plan de deuda no crea una escritura si el iframe devuelve el mismo estado", () => {
  const app = codigoApp();
  assert.match(app, /function debtRoadmapStatesMatch/);
  assert.match(app, /if \(debtRoadmapStatesMatch\(debtRoadmapState, nextState\)\) return;/);
});
