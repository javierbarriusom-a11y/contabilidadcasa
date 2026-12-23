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

const fila = (id, extra = {}) => ({ id, kind: "expense", label: `P ${id}`, monthKey: "2027-01", plannedValue: 40, ...extra });

test("comparar dos versiones: lo que hay solo en cada una, con nombres, y sin contar lo que se calcula solo", () => {
  const comun = { customPlanningRows: [fila("a")], seriesOverrides: {}, updatedAt: "1" };
  assert.deepEqual(guide.compareVersions(comun, { ...comun, updatedAt: "2", canonicalSnapshot: { x: 1 }, budgets: [], seriesOverrides: undefined }), { local: [], cloud: [], otros: [] });
  const local = { ...comun, customPlanningRows: [fila("a", { plannedValue: 55 }), fila("seguro", { label: "Seguro" }), fila("seguro", { label: "Seguro", monthKey: "2027-02" })],
    seriesOverrides: { "expense|luz|2027-01": { planned: 90 }, "expense|luz|2027-02": { planned: 90 } }, expenseActuals: { "luz|2026-12": 81 }, budgets: [{ id: 1 }] };
  const cloud = { ...comun, importBatches: [{ id: "l1", status: "applied", recordCount: 14 }, { id: "l2", status: "undone", recordCount: 9 }],
    monthClosures: [{ monthKey: "2026-11", status: "closed" }], localStores: { "foto-mes": "{\"m\":1}", "charge-days": "{\"luz\":4}" } };
  assert.deepEqual(guide.compareVersions(local, cloud, { nameFor: (s) => (s === "expense|luz" ? "Luz" : "") }), {
    local: ["1 partida: Seguro", "2 partidas con otro importe: P a, Luz", "1 importe real: Luz"],
    cloud: ["1 partida con otro importe: P a", "1 importación con 14 movimientos", "Cierre de nov 2026"],
    otros: ["presupuestos", "registros automáticos", "respuestas y ajustes"],
  });
  assert.equal(guide.compareVersions(local, null), null);
  const muchas = guide.compareVersions({ customPlanningRows: ["a", "b", "c", "d"].map((id) => fila(id)) }, {});
  assert.deepEqual(muchas.local, ["4 partidas: P a, P b y 2 más"]);
});

test("comparar dos versiones: los movimientos guardados se cuentan, también repetidos; lo que se recalcula solo no es una diferencia", () => {
  const mov = (date, amount) => ({ date, amount, movement: "Compra", details: "x", balance: 1, accountId: "c" });
  const libro = (...transactions) => ({ workbookData: { metadata: { a: 1 }, transactions } });
  const a = { ...libro(mov("2026-12-01", -5), mov("2026-12-01", -5), mov("2026-12-02", -7)), canonicalLedgerSnapshot: { entries: [] }, derivedFingerprint: "1" };
  const b = { ...libro(mov("2026-12-01", -5)), derivedFingerprint: "2" };
  assert.deepEqual(guide.compareVersions(a, b), { local: ["2 movimientos"], cloud: [], otros: [] });
  assert.deepEqual(guide.compareVersions(a, { workbookData: null }).otros, ["libro de Excel"]);
  const conLote = guide.compareVersions({ ...a, importBatches: [{ id: "l", status: "applied", recordCount: 2 }] }, b);
  assert.deepEqual(conLote.local, ["1 importación con 2 movimientos"]);
});

test("el aviso: con dos versiones, qué se pierde con cada una; sin poder leer o comparar, lo dice; con cambios pendientes, como siempre", () => {
  const conflicto = guide.assessRecovery({ pendingRecord: { savedAt: "2026-12-22T20:14:00Z", baseHeadSnapshotId: "a" }, remoteHeadKnown: true, remoteHeadSnapshotId: "b", remoteUpdatedAt: "2026-12-23T07:02:00Z" });
  const local = { customPlanningRows: [fila("x", { label: "<b>Seguro</b>" })] };
  const v = guide.dialogView(conflicto, { local, cloud: {}, canKeepLocal: true });
  assert.match(v.comparison, /Este dispositivo.*Solo está aquí:.*1 partida: &lt;b&gt;Seguro&lt;\/b&gt;.*La nube.*Nada identificado solo aquí/s);
  assert.doesNotMatch(v.comparison, /Huella/);
  assert.equal(v.later, "Decidir más tarde");
  assert.match(v.hint, /la de la nube sigue en el historial.*lo que solo está aquí se pierde/);
  assert.match(guide.dialogView(conflicto, { local, cloud: local, canKeepLocal: true }).comparison, /tienen los mismos datos/);
  const sinNube = guide.dialogView(conflicto, { local, cloud: null, canKeepLocal: true });
  assert.match(sinNube.comparison, /No se ha podido leer la versión de la nube/);
  assert.doesNotMatch(sinNube.hint, /historial|se pierde/);
  assert.match(guide.dialogView(conflicto, { local, cloud: {}, nameFor: () => { throw new Error("x"); } }).comparison, /22 dic 2026/);
  const pendiente = guide.dialogView({ ...conflicto, kind: "pending" }, { local, cloud: {} });
  assert.equal(pendiente.keepLocal, false);
  assert.equal(pendiente.later, "Continuar con la copia local");
  assert.match(pendiente.comparison, /Copia local.*Huella.*Versión de la nube.*Huella/s);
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
