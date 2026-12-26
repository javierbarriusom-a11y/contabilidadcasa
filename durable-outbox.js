(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceDurableOutbox = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DB_NAME = "finanzas-casa-durable-outbox";
  const STORE_NAME = "pending-writes";
  const APARTE = "|aparte|"; // lo de una pestaña cuando la cola la ocupa otra: `id|aparte|pestaña`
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
      if (!storage) return false;
      try {
        storage.setItem(markerKey(record.id), JSON.stringify({
          id: record.id,
          userId: record.userId,
          sourceKey: record.sourceKey,
          revision: record.revision,
          baseHeadSnapshotId: record.baseHeadSnapshotId ?? null,
          savedAt: record.savedAt,
          pending: true,
          ...(record.pestana ? { pestana: record.pestana } : {}),
        }));
        return true;
      } catch {
        return false; // IndexedDB remains the primary durable store.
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

    /** Dónde va lo de una pestaña si en la cola ya hay algo: en la cola, aparte, o en ningún sitio porque no hace falta. */
    function lugar(previo, record, retoma, propio) {
      if (!previo?.pestana || !record.pestana || previo.pestana === record.pestana) return "cola";
      if (retoma?.pestana === previo.pestana && retoma.savedAt === previo.savedAt) return "cola"; // lo ha leído al abrir y sigue desde ahí
      if (previo.sinDisco) return propio ? "aparte" : ""; // lo que otra no pudo guardar en el dispositivo solo está aquí: no se sustituye
      return String(previo.savedAt) <= record.savedAt ? "cola" : ""; // las dos están en el dispositivo: queda la más reciente aunque lleguen cambiadas de orden
    }

    /**
     * Devuelve la operación con `persistido`: «cola», «aparte» (la cola la ocupa lo de otra pestaña), «marca» (solo consta que hay algo pendiente) o vacío
     * (no se ha guardado). `retoma`: lo que esta pestaña leyó y continúa. `propio: false`: no lleva nada suyo. `choque`: ha cambiado lo mismo que otra sin
     * haberlo leído, así que se quedan las dos.
     */
    async function put(input) {
      const { retoma = null, propio = true, choque = false, persistido: _persistido, ...datos } = input;
      const record = clone({ ...datos, pending: true, savedAt: datos.savedAt || new Date().toISOString() });
      if (!record.id) throw new TypeError("La operación pendiente necesita un identificador.");
      // La marca va antes, por si la página se cierra a mitad; la de otra pestaña no se toca hasta saber qué ha pasado.
      const marca = readFallback(record.id);
      const ajena = Boolean(marca?.pestana && record.pestana && marca.pestana !== record.pestana);
      const marcada = !ajena && writeFallback(record);
      let destino = "";
      let ocupa = null;
      const hecho = await transact("readwrite", (store) => {
        const lectura = store.get(record.id);
        lectura.onsuccess = () => {
          const previo = lectura.result;
          destino = lugar(previo, record, retoma, propio);
          if (destino === "cola") {
            if (choque && previo?.pestana && previo.pestana !== record.pestana && previo.savedAt !== retoma?.savedAt) store.put({ ...previo, id: `${record.id}${APARTE}${previo.pestana}` });
            store.put(record);
            if (record.pestana) store.delete(`${record.id}${APARTE}${record.pestana}`);
          } else {
            ocupa = previo;
            if (destino) store.put({ ...record, id: `${record.id}${APARTE}${record.pestana}` });
          }
        };
        return { result: true };
      }).catch(() => null);
      if (!hecho) return { ...record, persistido: marcada ? "marca" : "" };
      if (destino === "cola") { if (ajena) writeFallback(record); } else if (marcada) writeFallback(ocupa);
      return { ...record, persistido: destino };
    }

    async function get(id) {
      const stored = await transact("readonly", (store) => store.get(id)).catch(() => null) || await pasarDeAparte(id);
      if (stored) return clone(stored);
      const marker = readFallback(id);
      return marker?.pending ? marker : null;
    }

    /** Resuelto lo que había en la cola, entra lo más antiguo que se dejó aparte. */
    async function pasarDeAparte(id) {
      if (!globalThis.IDBKeyRange) return null;
      let elegido = null;
      await transact("readwrite", (store) => {
        const cola = store.get(id);
        cola.onsuccess = () => {
          if (cola.result) { elegido = cola.result; return; }
          const lectura = store.getAll(globalThis.IDBKeyRange.bound(`${id}${APARTE}`, `${id}${APARTE}\uffff`));
          lectura.onsuccess = () => {
            const primero = lectura.result.sort((a, b) => String(a.savedAt).localeCompare(String(b.savedAt)))[0];
            if (!primero) return;
            elegido = { ...primero, id };
            store.put(elegido);
            store.delete(primero.id);
          };
        };
      }).catch(() => { elegido = null; });
      if (elegido) writeFallback(elegido);
      return elegido;
    }

    /** Lo que esta pestaña dejó aparte ya está publicado, o se ha descartado. */
    async function removeAside(id, pestana, completedRevision = Infinity) {
      const clave = `${id}${APARTE}${pestana}`;
      await transact("readwrite", (store) => {
        const lectura = store.get(clave);
        lectura.onsuccess = () => { if (Number(lectura.result?.revision || 0) <= Number(completedRevision)) store.delete(clave); };
      }).catch(() => null);
    }

    /** `pestana` y `savedAt`: solo si es eso lo que hay. Otra puede haber escrito lo suyo entre la lectura y la retirada. */
    async function remove(id, completedRevision = Infinity, pestana = "", savedAt = "") {
      const terminado = (record) => Number(record.revision || 0) <= Number(completedRevision) && (!pestana || !record.pestana || record.pestana === pestana) && (!savedAt || record.savedAt === savedAt);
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

    return { put, get, remove, removeAside };
  }

  return { createDurableOutbox, MARKER_PREFIX };
});
