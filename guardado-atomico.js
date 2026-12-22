(function attachGuardadoAtomico(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceGuardadoAtomico = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createGuardadoAtomico() {
  "use strict";

  // PRUEBA DE CONCEPTO (22/12/2026, docs/GUARDADO_ATOMICO_PRUEBA.md). La app NO la carga. Guarda varias claves del navegador «todo o nada».
  //
  //   1. Diario (IndexedDB): se anota la operación preparada, con los valores anteriores y los nuevos, SIN perder la última confirmada.
  //   2. Marca «pendiente».   3. Las claves.   4. Marca «terminado».   5. El diario la anota como confirmada.
  //
  // Solo se responde «confirmado» tras el paso 5. El diario manda porque `localStorage` llega con retraso entre pestañas aunque haya candado (medido: 2 de
  // 25 carreras). Si los dos almacenes no cuadran no se escribe ni se borra evidencia: «incierto», hasta que `recuperar()` lo resuelva.

  const MARCA = "financeDashboard:guardado-atomico";
  const PENDIENTE = "pendiente:";
  const TERMINADO = "terminado:"; // misma longitud que «pendiente:»: cambiar una por otra no necesita más espacio
  const HISTORIAL = 50;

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

  const incierto = (motivo) => ({ estado: "incierto", motivo });
  const rechazado = (motivo) => ({ estado: "rechazado", motivo, revertido: true });
  const esMapa = (mapa) => Boolean(mapa) && typeof mapa === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(mapa))
    && Object.entries(mapa).every(([clave, valor]) => clave !== MARCA && (valor === null || typeof valor === "string"));
  const esValida = (op) => Boolean(op) && typeof op.id === "string" && op.id.trim() === op.id && op.id.length > 0 && op.id.length <= 200
    && Number.isInteger(op.desde) && op.desde >= 0 && esMapa(op.cambios) && Object.keys(op.cambios).length > 0 && (op.esperado === undefined || esMapa(op.esperado));

  async function huellaSHA256(cambios) {
    const orden = JSON.stringify(Object.entries(cambios).sort(([a], [b]) => (a < b ? -1 : 1)));
    const bytes = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(orden));
    return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  /**
   * `bloqueo`: exclusión mutua entre pestañas. Sin ella, o sin diario, todo se rechaza antes de escribir.
   * `esperar`/`intentos`: cuánto se espera a que llegue lo escrito por otra pestaña.
   * @param {{ storage: any, diario?: any, bloqueo?: (tarea: () => Promise<any>) => Promise<any>, esperar?: () => Promise<any>, intentos?: number, huella?: (cambios: any) => Promise<string> }} deps
   */
  function crear({ storage, diario, bloqueo, esperar = () => new Promise((listo) => setTimeout(listo, 10)), intentos = 200, huella = huellaSHA256 }) {
    const leer = (clave) => { const valor = storage.getItem(clave); return valor === undefined ? null : valor; };
    const poner = (clave, valor) => (valor === null ? storage.removeItem(clave) : storage.setItem(clave, valor));
    const marcaDe = (prefijo, op) => `${prefijo}${op.version}:${op.id}`;
    const marcaEstable = (estable) => (estable ? marcaDe(TERMINADO, estable) : null);
    const versionDe = (estable) => (estable ? estable.version : 0);
    const iguales = (valores) => Object.keys(valores).every((clave) => leer(clave) === valores[clave]);
    const guardarDiario = (registro) => (registro ? diario.put(registro) : diario.remove());

    async function verMarca(deseada) {
      for (let i = 0; i < intentos && leer(MARCA) !== deseada; i += 1) await esperar();
      return leer(MARCA) === deseada;
    }

    /** Última confirmada, o el motivo por el que no se puede escribir ahora. No modifica nada. */
    async function situacion() {
      const registro = (await diario.get()) || null;
      if (registro?.preparada) return { motivo: "operacion-anterior-sin-resolver", registro };
      return (await verMarca(marcaEstable(registro))) ? { registro } : { motivo: "almacenes-no-cuadran", registro };
    }

    /**
     * Vuelve a los valores anteriores y lo comprueba leyendo. Fuerza la escritura de TODAS las claves y de la marca, aunque aquí parezcan iguales: esta
     * pestaña puede no ver aún lo que escribió la otra, y el navegador ignora escribir un valor que cree que ya está o borrar una clave que no ve.
     * Si una clave tiene un valor que no es el anterior, el nuevo ni uno de paso (ausente o vacío), lo cambió otro: no se pisa.
     */
    function revertir(preparada) {
      try {
        const { antes, cambios, marcaPrevia } = preparada;
        const claves = Object.keys(antes);
        if (claves.some((clave) => ![antes[clave], cambios[clave], null, ""].includes(leer(clave)))) return false;
        const noVistas = claves.filter((clave) => leer(clave) === null);
        claves.forEach((clave) => storage.removeItem(clave)); // primero vacía, para que quepan
        noVistas.forEach((clave) => { storage.setItem(clave, ""); storage.removeItem(clave); });
        storage.setItem(MARCA, marcaDe(PENDIENTE, preparada));
        claves.forEach((clave) => poner(clave, antes[clave]));
        if (!iguales(antes)) return false;
        poner(MARCA, marcaPrevia);
        return leer(MARCA) === marcaPrevia;
      } catch { return false; }
    }

    const confirmada = (registro) => {
      const { preparada, estable } = registro;
      const historial = [...(estable?.historial || []), { id: preparada.id, huella: preparada.huella }].slice(-HISTORIAL);
      return { version: preparada.version, id: preparada.id, historial };
    };

    async function recuperarSinBloqueo() {
      try {
        const { registro, motivo } = await situacion();
        const preparada = registro?.preparada;
        if (!preparada) return motivo ? incierto(motivo) : { estado: "nada", version: versionDe(registro) };
        if (await verMarca(marcaDe(TERMINADO, preparada))) {
          if (!iguales(preparada.cambios)) return incierto("cambio-ajeno");
          const estable = confirmada(registro);
          await guardarDiario(estable);
          return { estado: "confirmado", id: preparada.id, version: estable.version };
        }
        // Ni terminó ni nadie recibió «confirmado». Puede verse la marca pendiente o la previa: en ambos casos se reponen los valores anteriores.
        if (![marcaDe(PENDIENTE, preparada), preparada.marcaPrevia].includes(leer(MARCA))) return incierto("almacenes-no-cuadran");
        if (!revertir(preparada)) return incierto("reversion-no-acreditada");
        await guardarDiario(registro.estable);
        return { estado: "revertido", id: preparada.id, version: versionDe(registro.estable) };
      } catch { return incierto("almacen-no-disponible"); }
    }

    async function confirmarSinBloqueo({ id, desde, cambios, esperado = {} }, suHuella) {
      let anotada = false; // desde que el diario puede contener esta operación, un fallo ya no se puede dar por «no cambió nada»
      try {
        const { registro: estable, motivo } = await situacion();
        if (motivo) return incierto(motivo);
        const repetida = estable?.historial.find((anterior) => anterior.id === id);
        if (repetida) return repetida.huella === suHuella ? { estado: "confirmado", repetido: true, version: versionDe(estable) } : rechazado("id-con-otro-contenido");
        if (desde !== versionDe(estable)) return rechazado("obsoleta");
        if (!iguales(esperado)) return rechazado("conflicto");
        const antes = Object.fromEntries(Object.keys(cambios).map((clave) => [clave, leer(clave)]));
        const marcaPrevia = marcaEstable(estable);
        const preparada = { id, huella: suHuella, version: desde + 1, antes, cambios, marcaPrevia };
        const registro = { preparada, estable };
        /** Deja el diario como estaba. Si no puede, la operación preparada sigue ahí y habrá que recuperar. */
        const abandonar = async (porque) => {
          try { await guardarDiario(estable); return rechazado(porque); } catch { return incierto("evidencia-no-restaurada"); }
        };
        anotada = true;
        try { await diario.put(registro); } catch { return await abandonar("sin-diario"); }
        // El diario es asíncrono: se revisa todo otra vez. Desde aquí hasta «terminado» no hay esperas.
        if (leer(MARCA) !== marcaPrevia || !iguales(antes) || !iguales(esperado)) return await abandonar("conflicto");
        try { storage.setItem(MARCA, marcaDe(PENDIENTE, preparada)); } catch { return await abandonar("sin-espacio"); } // no se ha escrito nada
        try {
          const crece = (clave) => (cambios[clave] ?? "").length - (antes[clave] ?? "").length;
          Object.keys(cambios).sort((a, b) => crece(a) - crece(b)).forEach((clave) => poner(clave, cambios[clave])); // primero lo que deja sitio
          storage.setItem(MARCA, marcaDe(TERMINADO, preparada));
        } catch {
          return revertir(preparada) ? await abandonar("sin-espacio") : incierto("reversion-no-acreditada");
        }
        try { await guardarDiario(confirmada(registro)); } catch { return incierto("constancia-no-guardada"); }
        return { estado: "confirmado", repetido: false, version: preparada.version };
      } catch { return anotada ? incierto("almacen-no-disponible") : rechazado("almacen-no-disponible"); }
    }

    async function conBloqueo(tarea, sinBloqueo) {
      if (typeof bloqueo !== "function") return sinBloqueo("sin-exclusion");
      if (!diario) return sinBloqueo("sin-diario");
      let empezo = false;
      try { return await bloqueo(() => { empezo = true; return tarea(); }); } catch { return empezo ? incierto("almacen-no-disponible") : sinBloqueo("sin-exclusion"); }
    }

    return {
      /** Al arrancar, antes de leer nada. Da también la `version` de la que debe partir la siguiente operación. */
      recuperar: () => conBloqueo(recuperarSinBloqueo, incierto),
      /**
       * `desde`: versión sobre la que se preparó; si ya no es la vigente, se rechaza por obsoleta. `id`: repetir una operación confirmada no la aplica otra vez.
       * `esperado`: valores leídos al prepararla, se escriban o no.
       * confirmado: están todas · rechazado: comprobado que no cambió nada · incierto: no se puede acreditar; ni reintentar ni prometer nada.
       */
      async confirmar(operacion) {
        if (!esValida(operacion)) return rechazado("operacion-invalida");
        const copia = { id: operacion.id, desde: operacion.desde, cambios: { ...operacion.cambios }, esperado: { ...operacion.esperado } };
        let suHuella;
        try { suHuella = await huella(copia.cambios); } catch { return rechazado("sin-huella"); }
        return conBloqueo(() => confirmarSinBloqueo(copia, suHuella), rechazado);
      },
    };
  }

  /** Diario en IndexedDB: un solo registro. `durability: "strict"` lo pide en disco antes de seguir; el navegador puede no cumplirlo. */
  function diarioIndexedDB(indexedDB, nombre = "finance-guardado-atomico") {
    if (!indexedDB) return null;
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

  /** Exclusión entre pestañas con Web Locks; `undefined` si el navegador no los tiene. */
  function bloqueoWeb(locks, nombre = "finance-guardado-atomico") {
    return locks ? (tarea) => locks.request(nombre, tarea) : undefined;
  }

  return Object.freeze({ MARCA, borrador, crear, diarioIndexedDB, bloqueoWeb });
});
