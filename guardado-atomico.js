(function attachGuardadoAtomico(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceGuardadoAtomico = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createGuardadoAtomico() {
  "use strict";

  // PRUEBA DE CONCEPTO (22/12/2026, docs/GUARDADO_ATOMICO_PRUEBA.md). La app NO la carga. Guarda varias claves del navegador «todo o nada»: o quedan todas
  // las nuevas o todas las anteriores, también si se agota el espacio o se cierra la pestaña a mitad.
  //
  //   1. Diario (otro almacén, con más espacio): los valores anteriores.   2. Marca «pendiente».   3. Las claves.   4. Marca «hecho»: es el commit.
  //
  //   5. El diario anota también el commit.
  //
  // El paso 5 existe porque `localStorage` llega con retraso entre pestañas aunque haya candado (medido: 2 de 25 carreras). El diario sí es coherente: si
  // la marca no coincide con él, se espera a que llegue, y si no llega no se escribe nada.
  //
  // Con la marca en «pendiente» no hay commit: se vuelve a los valores del diario. El diario se conserva hasta la operación siguiente o el próximo
  // arranque, porque el navegador puede tardar en llevar al disco lo último escrito.

  const MARCA = "financeDashboard:guardado-atomico";
  const PENDIENTE = "pendiente:";
  const HECHO = "terminado:"; // misma longitud que «pendiente:»: sustituirla no necesita más espacio, así que el commit no falla por cuota

  /** Capa en memoria: reúne lo que una operación quiere escribir sin tocar el almacén. `cambios()` da clave → valor (null: borrar). */
  function borrador(storage) {
    const nuevos = new Map();
    return {
      getItem: (clave) => (nuevos.has(String(clave)) ? nuevos.get(String(clave)) : storage.getItem(clave)),
      setItem: (clave, valor) => { nuevos.set(String(clave), String(valor)); },
      removeItem: (clave) => { nuevos.set(String(clave), null); },
      cambios: () => Object.fromEntries([...nuevos].filter(([clave, valor]) => storage.getItem(clave) !== valor)),
    };
  }

  /**
   * @param {{ esperar?: () => Promise<any>, intentos?: number, storage: any, diario: { put: Function, get: Function, remove: Function }, bloqueo?: (tarea: () => Promise<any>) => Promise<any> }} deps
   * `esperar`: pausa entre lecturas mientras llega lo escrito por otra pestaña (hasta `intentos` veces).
   */
  function crear({ storage, diario, bloqueo = (tarea) => tarea(), esperar = () => new Promise((listo) => setTimeout(listo, 10)), intentos = 200 }) {
    const poner = (clave, valor) => (valor === null ? storage.removeItem(clave) : storage.setItem(clave, valor));
    const leerMarca = () => String(storage.getItem(MARCA) || "");
    const idDe = (marca, prefijo) => (marca.startsWith(prefijo) ? marca.slice(prefijo.length) : "");

    /** Vuelve a los valores anteriores y lo comprueba leyendo. Primero vacía, para que quepan. */
    function revertir(antes) {
      try {
        const claves = Object.keys(antes);
        claves.forEach((clave) => { if (storage.getItem(clave) !== antes[clave]) storage.removeItem(clave); });
        claves.forEach((clave) => { if (storage.getItem(clave) !== antes[clave]) poner(clave, antes[clave]); });
        return claves.every((clave) => storage.getItem(clave) === antes[clave]);
      } catch {
        return false;
      }
    }

    /** Espera a ver lo último que confirmó otra pestaña. false: el diario dice «confirmado» y aquí no se ve. */
    async function alDia(guardado) {
      if (!guardado?.confirmado) return true;
      for (let i = 0; i < intentos && leerMarca() !== HECHO + guardado.id; i += 1) await esperar();
      return leerMarca() === HECHO + guardado.id;
    }

    async function recuperarSinBloqueo() {
      let guardado = null;
      try { guardado = await diario.get(); } catch { return leerMarca().startsWith(PENDIENTE) ? { estado: "incierto", motivo: "sin-diario" } : { estado: "nada" }; }
      if (!(await alDia(guardado))) return { estado: "incierto", motivo: "confirmado-no-visible" };
      const pendiente = idDe(leerMarca(), PENDIENTE);
      if (!pendiente) {
        // Hecho o nunca empezado. Si se confirmó se conserva como referencia para las demás pestañas, sin los valores anteriores.
        await (guardado?.confirmado ? diario.put({ id: guardado.id, confirmado: true }) : diario.remove()).catch(() => {});
        return { estado: "nada" };
      }
      if (!guardado || guardado.id !== pendiente || !revertir(guardado.antes)) return { estado: "incierto", motivo: "reversion-no-acreditada" };
      try { poner(MARCA, guardado.marcaPrevia ?? null); } catch { return { estado: "incierto", motivo: "reversion-no-acreditada" }; }
      await diario.remove().catch(() => {});
      return { estado: "revertido", id: pendiente };
    }

    async function confirmarSinBloqueo({ id, cambios, esperado = {} }) {
      const rechazado = (motivo) => ({ estado: "rechazado", motivo, revertido: true });
      let previo = null;
      try { previo = await diario.get(); } catch { return leerMarca().startsWith(PENDIENTE) ? { estado: "incierto", motivo: "operacion-anterior-sin-resolver" } : rechazado("sin-diario"); }
      if (!(await alDia(previo))) return { estado: "incierto", motivo: "confirmado-no-visible" };
      const marca = leerMarca();
      if (idDe(marca, PENDIENTE)) return { estado: "incierto", motivo: "operacion-anterior-sin-resolver" };
      if (idDe(marca, HECHO) === id) return { estado: "confirmado", repetido: true };
      // Otra pestaña cambió algo desde que se preparó: no se pisa.
      if (Object.keys(esperado).some((clave) => storage.getItem(clave) !== esperado[clave])) return rechazado("conflicto");
      const antes = Object.fromEntries(Object.keys(cambios).map((clave) => [clave, storage.getItem(clave)]));
      const marcaPrevia = storage.getItem(MARCA);
      try { await diario.put({ id, antes, marcaPrevia }); } catch { return rechazado("sin-diario"); }
      // El diario es asíncrono: se vuelve a mirar justo antes de escribir. Desde aquí hasta el commit no hay esperas.
      if (Object.keys(antes).some((clave) => storage.getItem(clave) !== antes[clave])) return rechazado("conflicto");
      try { storage.setItem(MARCA, PENDIENTE + id); } catch { return rechazado("sin-espacio"); }
      try {
        // Primero lo que encoge o se borra, para dejar sitio a lo que crece.
        const crece = (clave) => (cambios[clave] ?? "").length - (antes[clave] ?? "").length;
        Object.keys(cambios).sort((a, b) => crece(a) - crece(b)).forEach((clave) => poner(clave, cambios[clave]));
        storage.setItem(MARCA, HECHO + id); // commit
      } catch {
        if (!revertir(antes)) return { estado: "incierto", motivo: "reversion-no-acreditada" };
        try { poner(MARCA, marcaPrevia); } catch { return { estado: "incierto", motivo: "reversion-no-acreditada" }; }
        await (previo ? diario.put(previo) : diario.remove()).catch(() => {});
        return rechazado("sin-espacio");
      }
      await diario.put({ id, antes, marcaPrevia, confirmado: true }).catch(() => {});
      return { estado: "confirmado", repetido: false };
    }

    return {
      /** Al arrancar, antes de leer nada: si quedó una operación a medias, la deshace. */
      recuperar: () => bloqueo(recuperarSinBloqueo),
      /**
       * `id` identifica la operación: repetirla tras confirmar no la aplica dos veces. `esperado`: valores que se leyeron al prepararla.
       * confirmado: están todas · rechazado: comprobado que no cambió nada · incierto: no se puede acreditar; no se debe reintentar ni prometer nada.
       */
      confirmar: (operacion) => bloqueo(() => confirmarSinBloqueo(operacion)),
    };
  }

  /** Diario en IndexedDB: un solo registro. `durability: "strict"` pide que llegue al disco antes de seguir. */
  function diarioIndexedDB(indexedDB, nombre = "finance-guardado-atomico") {
    const abrir = () => new Promise((resolve, reject) => {
      const peticion = indexedDB.open(nombre, 1);
      peticion.onupgradeneeded = () => peticion.result.createObjectStore("diario");
      peticion.onsuccess = () => resolve(peticion.result);
      peticion.onerror = () => reject(peticion.error);
      peticion.onblocked = () => reject(new Error("Diario bloqueado"));
    });
    const operar = async (modo, accion) => {
      const db = await abrir();
      try {
        return await new Promise((resolve, reject) => {
          const tx = db.transaction("diario", modo, { durability: "strict" });
          const peticion = accion(tx.objectStore("diario"));
          tx.oncomplete = () => resolve(peticion.result);
          tx.onabort = tx.onerror = () => reject(tx.error || new Error("Diario no guardado"));
        });
      } finally { db.close(); }
    };
    return {
      put: (registro) => operar("readwrite", (almacen) => almacen.put(registro, "actual")),
      get: () => operar("readonly", (almacen) => almacen.get("actual")),
      remove: () => operar("readwrite", (almacen) => almacen.delete("actual")),
    };
  }

  /** Una sola pestaña a la vez. Sin Web Locks no hay garantía entre pestañas: quien lo use debe decidir si sigue. */
  function bloqueoWeb(locks, nombre = "finance-guardado-atomico") {
    return (tarea) => locks.request(nombre, tarea);
  }

  return Object.freeze({ MARCA, borrador, crear, diarioIndexedDB, bloqueoWeb });
});
