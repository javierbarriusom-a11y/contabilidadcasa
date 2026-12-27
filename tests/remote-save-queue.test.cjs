const test = require("node:test");
const assert = require("node:assert/strict");
const { createRemoteSaveQueue } = require("../remote-save-queue.js");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const appSource = codigoApp();

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}

test("persiste la última revisión cuando cambia el estado durante una sincronización", async () => {
  let state = { lines: ["inicial"] };
  const firstWrite = deferred();
  const writes = [];
  const queue = createRemoteSaveQueue({
    capture: () => structuredClone(state),
    write: async (payload, revision) => {
      writes.push({ payload, revision });
      if (revision === 1) await firstWrite.promise;
    },
  });

  queue.request();
  const draining = queue.flush();
  state.lines.push("alta durante sync");
  queue.request();
  firstWrite.resolve();
  await draining;

  assert.deepEqual(writes.map((item) => item.revision), [1, 2]);
  assert.deepEqual(writes[1].payload.lines, ["inicial", "alta durante sync"]);
  assert.equal(queue.snapshot().pending, false);
});

test("un fallo conserva la revisión pendiente y permite reintentar", async () => {
  let attempts = 0;
  const scheduled = [];
  const queue = createRemoteSaveQueue({
    capture: () => ({ value: 7 }),
    write: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("red no disponible");
    },
    retryDelays: [0],
    schedule: (callback) => { scheduled.push(callback); return scheduled.length; },
    cancel: () => {},
  });

  queue.request();
  await queue.flush();
  assert.equal(queue.snapshot().pending, true);
  assert.match(queue.snapshot().lastError.message, /red no disponible/);
  await scheduled.shift()();
  assert.equal(attempts, 2);
  assert.equal(queue.snapshot().pending, false);
  assert.ok(queue.snapshot().lastPersistedAt);
});

test("flush espera una escritura que ya está en curso", async () => {
  const write = deferred();
  const queue = createRemoteSaveQueue({ write: () => write.promise, capture: () => ({ value: 1 }) });
  queue.request({ immediate: true });
  let completed = false;
  const flush = queue.flush().then(() => { completed = true; });
  await Promise.resolve();
  assert.equal(completed, false);
  write.resolve();
  await flush;
  assert.equal(completed, true);
});

test("un conflicto remoto queda pendiente sin reintentar automáticamente", async () => {
  const scheduled = [];
  const conflict = Object.assign(new Error("otra sesión publicó una revisión más reciente"), {
    code: "REMOTE_WRITE_CONFLICT",
    retryable: false,
  });
  const queue = createRemoteSaveQueue({
    capture: () => ({ value: 8 }),
    write: async () => { throw conflict; },
    retryDelays: [0],
    schedule: (callback) => { scheduled.push(callback); return scheduled.length; },
    cancel: () => {},
  });

  queue.request();
  await queue.flush();

  assert.equal(queue.snapshot().pending, true);
  assert.equal(queue.snapshot().retryScheduled, false);
  assert.equal(queue.snapshot().lastError.code, "REMOTE_WRITE_CONFLICT");
  assert.equal(scheduled.length, 0);
});

test("recupera una revisión pendiente al abrir una sesión nueva", async () => {
  const writes = [];
  const queue = createRemoteSaveQueue({
    capture: () => ({ local: "conservado" }),
    write: async (payload, revision) => writes.push({ payload, revision }),
  });

  queue.hydrate({ requestedRevision: 4, persistedRevision: 0 });
  assert.equal(queue.snapshot().pending, true);
  await queue.flush();

  assert.deepEqual(writes, [{ payload: { local: "conservado" }, revision: 4 }]);
  assert.equal(queue.snapshot().pending, false);
});

test("hydrateWhenIdle espera una escritura en curso en vez de lanzar (bug del 25/09/2026)", async () => {
  const write = deferred();
  const writes = [];
  const queue = createRemoteSaveQueue({
    capture: () => ({ value: 1 }),
    write: async (payload, revision) => { writes.push(revision); return write.promise; },
  });
  queue.request({ immediate: true });
  assert.equal(queue.snapshot().running, true);
  assert.throws(() => queue.hydrate({ requestedRevision: 9, persistedRevision: 0 }), /durante una escritura/);

  const hydrating = queue.hydrateWhenIdle({ requestedRevision: 9, persistedRevision: 0 });
  let hydrated = false;
  hydrating.then(() => { hydrated = true; });
  await Promise.resolve();
  assert.equal(hydrated, false, "no debe hidratar mientras la escritura en curso sigue pendiente");
  write.resolve();
  await hydrating;
  assert.equal(hydrated, true);
  assert.equal(queue.snapshot().requestedRevision, 9);
  assert.deepEqual(writes, [1]);
});

test("hydrateWhenIdle no repone nada si la cola se vació mientras esperaba (cambio de sesión, 27/12/2026)", async () => {
  const write = deferred();
  const avisos = [];
  const queue = createRemoteSaveQueue({ write: () => write.promise, onChange: (s) => avisos.push(s.requestedRevision) });
  queue.request({ immediate: true });
  const hydrating = queue.hydrateWhenIdle({ requestedRevision: 9, persistedRevision: 0, lastError: new Error("de la otra") });
  queue.reset();
  write.resolve();
  const state = await hydrating;
  assert.deepEqual([state.requestedRevision, state.pending, state.lastError], [0, false, null]);
  assert.equal(avisos.includes(9), false);
});

test("hydrateWhenIdle hidrata al momento si no hay ninguna escritura en curso", async () => {
  const queue = createRemoteSaveQueue({ write: async () => {} });
  const state = await queue.hydrateWhenIdle({ requestedRevision: 4, persistedRevision: 0 });
  assert.equal(state.requestedRevision, 4);
  assert.equal(state.pending, true);
});

test("recupera un conflicto pendiente sin lanzar una escritura", async () => {
  let writes = 0;
  const conflict = Object.assign(new Error("conflicto"), { code: "REMOTE_WRITE_CONFLICT", retryable: false });
  const queue = createRemoteSaveQueue({ write: async () => { writes += 1; } });

  queue.hydrate({ requestedRevision: 2, persistedRevision: 0, lastError: conflict });

  assert.equal(queue.snapshot().pending, true);
  assert.equal(queue.snapshot().lastError.code, "REMOTE_WRITE_CONFLICT");
  assert.equal(writes, 0);
});

test("una escritura transaccional externa actualiza la revisión sincronizada", () => {
  const states = [];
  const queue = createRemoteSaveQueue({
    write: async () => {},
    onChange: (state) => states.push(state),
  });
  const closedAt = "2026-07-31T20:34:00.000Z";
  const state = queue.acknowledge(closedAt);
  assert.equal(state.requestedRevision, 1);
  assert.equal(state.persistedRevision, 1);
  assert.equal(state.pending, false);
  assert.equal(state.lastPersistedAt, closedAt);
  assert.equal(states.at(-1).lastPersistedAt, closedAt);
});

test("el puntero remoto se mueve solo si conserva la revisión que cargó la sesión", () => {
  // 26/12/2026: la revisión se fija a la vez que los datos; si otra pestaña publica a mitad, la escritura sigue partiendo de la suya.
  assert.match(appSource, /async function saveNormalizedRemoteState\(payload\) \{\n[^\n]*partida = remoteHeadSnapshotId;/);
  assert.match(appSource, /\.eq\("snapshot_id", partida\)/);
  assert.match(appSource, /if \(!headResult\.error && !headResult\.data\)/);
  assert.match(appSource, /error\.code = "REMOTE_WRITE_CONFLICT"/);
  assert.doesNotMatch(appSource, /\.upsert\(bundle\.sourceHead/);
});

test("una misma sesión no dispara dos cargas remotas simultáneas", () => {
  assert.match(appSource, /if \(remoteLoadedUserId === remoteUser\.id\) return Promise\.resolve\(\)/);
  assert.match(appSource, /if \(remoteLoadPromise\) return remoteLoadPromise/);
  assert.match(appSource, /if \(remoteUser && \(remoteLoadPromise \|\| remoteLoadedUserId === remoteUser\.id\)\) return/);
});

test("el arranque consulta la bandeja durable y exige una decisión antes de reconciliar", () => {
  assert.match(appSource, /await readDurableRemoteSave\(\);\s*await loadRemoteState\(\);/);
  assert.match(appSource, /headAfterLoad\(\{ pendingRecord: durableResumeRecord,/); // la comparación vive en recovery-guide.js (23/12/2026), con sus pruebas
  assert.match(appSource, /if \(cabecera\.conflict\) \{/);
  assert.match(appSource, /showStartupRecovery\(durableResumeRecord, authoritative, authoritativeUpdatedAt\)/);
  assert.doesNotMatch(appSource, /Reanudando cambios locales pendientes de la sesión anterior/);
});

test("app.js hidrata la cola con hydrateWhenIdle, no con hydrate() directo (bug del 25/09/2026)", () => {
  assert.match(appSource, /await ensureRemoteSaveQueue\(\)\.hydrateWhenIdle\(\{ requestedRevision: revision, persistedRevision: 0 \}\);/);
  assert.match(appSource, /await queue\.hydrateWhenIdle\(\{ requestedRevision: pendingRevision, persistedRevision: 0, lastError: conflict \}\);/);
  assert.match(appSource, /await queue\.hydrateWhenIdle\(\{ requestedRevision: pendingRevision, persistedRevision: 0 \}\);/);
  assert.doesNotMatch(appSource, /queue\.hydrate\(\{ requestedRevision: pendingRevision/);
  assert.doesNotMatch(appSource, /ensureRemoteSaveQueue\(\)\.hydrate\(\{ requestedRevision: revision/);
});

test("al vaciar la cola con una escritura en marcha, esa ya no cuenta: ni confirma ni bloquea lo siguiente", async () => {
  const primera = deferred();
  const vistas = [];
  const queue = createRemoteSaveQueue({
    capture: () => "datos",
    write: async (payload, revision, vigente) => {
      if (!vistas.length) { vistas.push("primera"); await primera.promise; vistas.push(vigente()); return; }
      vistas.push(`segunda ${vigente()}`);
    },
  });
  for (let i = 0; i < 3; i += 1) queue.request();
  const vieja = queue.flush();
  queue.reset();
  queue.request();
  const nueva = queue.flush();
  primera.resolve();
  await Promise.all([vieja, nueva]);
  assert.deepEqual(vistas, ["primera", "segunda true", false]);
  assert.equal(queue.snapshot().persistedRevision, 1);
  assert.equal(queue.snapshot().pending, false);
});
