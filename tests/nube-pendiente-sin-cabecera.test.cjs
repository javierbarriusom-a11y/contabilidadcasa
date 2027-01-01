"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const app = require("./helpers/codigo-app.cjs").codigoApp();
const carga = app.slice(app.indexOf("async function loadRemoteStateOnce("), app.indexOf("async function migrateLegacyRemoteState("));

for (const danada of [true, false]) test("pendiente local sin cabecera y nube " + (danada ? "dañada" : "vacía"), async () => {
  const pendiente = { revision: 3, baseHeadSnapshotId: "local" };
  const snapshots = danada ? [{ id: "rota", fingerprint: "incorrecta", state: { ejemplo: true } }] : [];
  const noop = () => {};
  let cola, recuperacion;
  const ctx = {
    window: {
      FinanceRecoveryGuide: require("../recovery-guide.js"),
      FinanceCanonicalSupabaseStore: require("../canonical-supabase-store.js"),
    },
    remoteUser: { id: "demo" }, durableResumeRecord: pendiente,
    supabaseClient: {
      from(nombre) {
        const query = {
          select() { return this; }, eq() { return this; }, order() { return this; },
          limit() { return this; }, maybeSingle() { return this; },
          then(resolve) { resolve({ data: nombre === "finance_state_snapshots" ? snapshots : null, error: null }); },
        };
        return query;
      },
    },
    decidirContexto: () => 1, pestanaPonerseAlDia: noop, pestanaCabeceraVista: noop,
    updateSyncUi: noop, pestana: {}, sourceStateKey: () => "demo",
    ensureRemoteSaveQueue: () => ({ snapshot: () => ({}), hydrateWhenIdle: (r) => { cola = r; } }),
    cambiadoDuranteLaCarga: () => false, pendienteYaEnLaNube: () => false, pendienteSoloAutomatico: noop,
    showStartupRecovery: (record, datos) => { recuperacion = datos; assert.equal(record, pendiente); },
  };
  vm.runInNewContext(carga, ctx);
  await ctx.loadRemoteStateOnce({});
  assert.equal(ctx.remoteHeadKnown, !danada);
  assert.equal(recuperacion.cloudHead.snapshotId, null); // Sin referencia no se ofrece publicar encima de una copia.
  assert.equal(cola.requestedRevision, 3);
  assert.equal(cola.persistedRevision, 0);
  assert.equal(cola.lastError?.code, danada ? "REMOTE_WRITE_CONFLICT" : undefined);
  assert.equal(ctx.durableResumeRecord, pendiente);
});
