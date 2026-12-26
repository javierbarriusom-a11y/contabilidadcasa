(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceDurableOutbox = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DB_NAME = "finanzas-casa-durable-outbox";
  const STORE_NAME = "pending-writes";
  const MARKER_PREFIX = "financeDashboard:durableOutbox:v1:";

  function clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  function markerKey(id) {
    return `${MARKER_PREFIX}${id}`;
  }

  function createDurableOutbox(options = {}) {
    const indexedDb = options.indexedDB;
    const storage = options.storage;
    const dbName = options.dbName || DB_NAME;
    let databasePromise = null;

    function readFallback(id) {
      try {
        const raw = storage?.getItem(markerKey(id));
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }

    function writeFallback(record) {
      try {
        storage?.setItem(markerKey(record.id), JSON.stringify({
          id: record.id,
          userId: record.userId,
          sourceKey: record.sourceKey,
          revision: record.revision,
          baseHeadSnapshotId: record.baseHeadSnapshotId ?? null,
          savedAt: record.savedAt,
          pending: true,
          ...(record.pestana ? { pestana: record.pestana } : {}),
        }));
      } catch {
        // IndexedDB remains the primary durable store.
      }
    }

    function removeFallback(id) {
      try {
        storage?.removeItem(markerKey(id));
      } catch {
        // A stale marker is harmless: get() validates the IndexedDB record.
      }
    }

    function openDatabase() {
      if (!indexedDb?.open) return Promise.resolve(null);
      if (databasePromise) return databasePromise;
      databasePromise = new Promise((resolve, reject) => {
        const request = indexedDb.open(dbName, 1);
        request.onupgradeneeded = () => {
          const database = request.result;
          if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME, { keyPath: "id" });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("No se pudo abrir la bandeja persistente."));
      }).catch(() => null);
      return databasePromise;
    }

    async function transact(mode, action) {
      const database = await openDatabase();
      if (!database) return null;
      return new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, mode);
        const store = transaction.objectStore(STORE_NAME);
        let result;
        try {
          result = action(store);
        } catch (error) {
          reject(error);
          return;
        }
        transaction.oncomplete = () => resolve(result?.result ?? null);
        transaction.onerror = () => reject(transaction.error || new Error("Falló la bandeja persistente."));
        transaction.onabort = () => reject(transaction.error || new Error("Se canceló la bandeja persistente."));
      });
    }

    async function put(input) {
      const { retoma = "", ...datos } = input;
      const record = clone({ ...datos, pending: true, savedAt: datos.savedAt || new Date().toISOString() });
      if (!record.id) throw new TypeError("La operación pendiente necesita un identificador.");
      writeFallback(record);
      await transact("readwrite", (store) => { // devuelve la clave, no el registro
        // Dos pestañas a la vez: queda la más reciente aunque lleguen cambiadas de orden. Lo que otra no pudo guardar en el dispositivo (`sinDisco`) solo está
        // aquí: no se sustituye, salvo quien lo ha leído al abrir y lo retoma.
        const previo = store.get(record.id);
        previo.onsuccess = () => {
          const otra = previo.result?.pestana && record.pestana && previo.result.pestana !== record.pestana;
          if (!otra || previo.result.pestana === retoma || (!previo.result.sinDisco && String(previo.result.savedAt) <= record.savedAt)) store.put(record);
        };
      }).catch(() => null);
      return record;
    }

    async function get(id) {
      const stored = await transact("readonly", (store) => store.get(id)).catch(() => null);
      if (stored) return clone(stored);
      const marker = readFallback(id);
      return marker?.pending ? marker : null;
    }

    /** `pestana`: solo si lo dejó ella. Otra puede haber escrito lo suyo entre la lectura y la retirada. */
    async function remove(id, completedRevision = Infinity, pestana = "") {
      const terminado = (record) => Number(record.revision || 0) <= Number(completedRevision) && (!pestana || !record.pestana || record.pestana === pestana);
      const database = await openDatabase();
      if (database) {
        await new Promise((resolve, reject) => {
          const transaction = database.transaction(STORE_NAME, "readwrite");
          const store = transaction.objectStore(STORE_NAME);
          const request = store.get(id);
          request.onsuccess = () => {
            const current = request.result;
            if (!current || terminado(current)) store.delete(id);
          };
          transaction.oncomplete = resolve;
          transaction.onerror = () => reject(transaction.error || new Error("No se pudo completar la operación pendiente."));
        }).catch(() => null);
      }
      const marker = readFallback(id);
      if (!marker || terminado(marker)) removeFallback(id);
    }

    return { put, get, remove };
  }

  return { createDurableOutbox, MARKER_PREFIX };
});
