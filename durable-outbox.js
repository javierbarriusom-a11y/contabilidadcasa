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

  /**
   * Si son la misma escritura. Cada una lleva su identidad: la fecha no basta, dos pueden caer en el mismo milisegundo. Las de versiones anteriores no la llevan:
   * solo son la misma si coincide todo lo que tienen.
   */
  function same(a, b) {
    if (!a || !b) return false;
    if (a.escritura || b.escritura) return a.escritura === b.escritura;
    return ["id", "revision", "savedAt", "pestana", "baseHeadSnapshotId"].every((campo) => (a[campo] ?? null) === (b[campo] ?? null))
      && (!a.payload || !b.payload || JSON.stringify(a.payload) === JSON.stringify(b.payload));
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
          ...(record.escritura ? { escritura: record.escritura } : {}),
          ...(record.sinDisco ? { sinDisco: true } : {}),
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
      if (same(retoma, previo)) return "cola"; // lo ha leído al abrir y sigue desde ahí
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
      const record = clone({ ...datos, pending: true, savedAt: datos.savedAt || new Date().toISOString(), escritura: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}` });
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
            if (choque && previo?.pestana && previo.pestana !== record.pestana && !same(previo, retoma)) store.put({ ...previo, id: `${record.id}${APARTE}${previo.pestana}` });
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
      if (destino === "cola") writeFallback(record); else if (marcada) writeFallback(ocupa);
      return { ...record, persistido: destino };
    }

    /** Lo último de esa pestaña no cupo en la bandeja, pero sí en el dispositivo: vale lo de allí (la marca), no lo anterior. */
    const superada = (stored, marker) => Boolean(marker?.escritura && stored.escritura && !marker.sinDisco && marker.pestana === stored.pestana && Number(marker.revision || 0) > Number(stored.revision || 0));

    async function get(id) {
      const stored = await transact("readonly", (store) => store.get(id)).catch(() => null) || await pasarDeAparte(id);
      const marker = readFallback(id);
      if (stored && !superada(stored, marker)) return clone(stored);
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

    /** Lo que esta pestaña dejó aparte ya está publicado, o se ha descartado. Devuelve false si no se ha podido retirar. */
    async function removeAside(id, pestana, completedRevision = Infinity) {
      const clave = `${id}${APARTE}${pestana}`;
      return transact("readwrite", (store) => {
        const lectura = store.get(clave);
        lectura.onsuccess = () => { if (lectura.result && Number(lectura.result.revision || 0) <= Number(completedRevision)) store.delete(clave); };
      }).then(() => true, () => false);
    }

    /**
     * Retira lo que se leyó (`leida`), si sigue siendo eso lo que hay y su revisión ya está hecha. Sin `leida`, lo que haya. Devuelve qué ha pasado:
     * «retirada» (o no había nada), «marca» (sin IndexedDB solo había una marca, y se ha quitado), «otra» (hay otra escritura: no se toca) o «fallo» (sigue ahí).
     */
    async function remove(id, completedRevision = Infinity, leida = null) {
      const vale = (record) => Number(record.revision || 0) <= Number(completedRevision) && (!leida || same(record, leida));
      const database = await openDatabase();
      const marca = readFallback(id);
      let otra = false;
      if (database) {
        try {
          await transact("readwrite", (store) => {
            const lectura = store.get(id);
            lectura.onsuccess = () => {
              if (!lectura.result) return;
              if (vale(lectura.result) || (same(marca, leida) && vale(marca) && superada(lectura.result, marca))) store.delete(id); else otra = true;
            };
          });
        } catch {
          return "fallo"; // la marca también se queda: es la prueba de que hay algo
        }
      }
      const marker = readFallback(id);
      const quitada = Boolean(marker) && vale(marker);
      if (quitada) removeFallback(id);
      if (otra || (!database && marker && !quitada)) return "otra";
      return database ? "retirada" : "marca";
    }

    /**
     * Cambia solo la revisión de la nube de la que parte lo que se leyó. Devuelve cómo queda, null si ya hay otra cosa en su sitio (no toca nada), o «fallo» si no se ha
     * podido escribir: entonces siguen la base y la marca anteriores.
     */
    async function rebase(id, leida, baseHeadSnapshotId) {
      const marca = readFallback(id);
      const soloMarca = same(marca, leida);
      let hecho = null;
      let otra = false;
      try {
        await transact("readwrite", (store) => {
          const lectura = store.get(id);
          lectura.onsuccess = () => {
            const actual = lectura.result;
            if (!actual || (soloMarca && superada(actual, marca))) return; // lo leído no cupo en la bandeja: solo consta en la marca
            if (!same(actual, leida)) { otra = true; return; }
            hecho = { ...actual, baseHeadSnapshotId };
            store.put(hecho);
          };
        });
      } catch {
        return "fallo";
      }
      if (hecho) {
        if (same(readFallback(id), leida)) writeFallback(hecho);
        return clone(hecho);
      }
      if (otra || !same(readFallback(id), leida)) return null;
      return writeFallback({ ...marca, baseHeadSnapshotId }) ? { ...marca, baseHeadSnapshotId } : "fallo";
    }

    return { put, get, remove, removeAside, rebase };
  }

  return { createDurableOutbox, MARKER_PREFIX, same };
});
