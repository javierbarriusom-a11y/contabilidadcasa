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

test("tras leer la nube, un equipo con una pendiente de otra revisión no parte de la nueva y no puede enviar nada", () => {
  const { headAfterLoad } = guide;
  const nube = { known: true, snapshotId: "nueva" };
  assert.deepEqual(headAfterLoad({ ...nube, pendingRecord: { baseHeadSnapshotId: "vieja" } }), { conflict: true, known: false, snapshotId: "vieja", cloud: nube });
  assert.deepEqual(headAfterLoad({ ...nube, pendingRecord: {} }), { conflict: true, known: false, snapshotId: null, cloud: nube });
  assert.deepEqual(headAfterLoad({ ...nube, pendingRecord: { baseHeadSnapshotId: "nueva" } }), { conflict: false, ...nube, cloud: nube });
  assert.deepEqual(headAfterLoad(nube), { conflict: false, ...nube, cloud: nube });
  // Sin poder leer la nube, la pendiente conserva su base.
  assert.deepEqual(headAfterLoad({ known: false, snapshotId: "x", pendingRecord: { baseHeadSnapshotId: "vieja" } }), { conflict: true, known: false, snapshotId: "vieja", cloud: { known: false, snapshotId: null } });
  assert.deepEqual(headAfterLoad({ known: false }), { conflict: false, known: false, snapshotId: null, cloud: { known: false, snapshotId: null } });
  // Nube vacía: la primera revisión se crea.
  assert.equal(headAfterLoad({ known: true, pendingRecord: { baseHeadSnapshotId: null } }).conflict, false);
});

test("la última revisión aplicada se recuerda por usuario y libro; sin almacenamiento no rompe", () => {
  const datos = new Map();
  const storage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
  guide.rememberBase(storage, "u:libro", "r1");
  guide.rememberBase(storage, "u:libro", null);
  guide.rememberBase(storage, "", "r9");
  assert.equal(guide.recallBase(storage, "u:libro"), "r1");
  assert.equal(guide.recallBase(storage, "otro:libro"), null);
  assert.equal(datos.size, 1);
  const roto = { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } };
  assert.doesNotThrow(() => guide.rememberBase(roto, "u", "r"));
  assert.equal(guide.recallBase(roto, "u"), null);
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
