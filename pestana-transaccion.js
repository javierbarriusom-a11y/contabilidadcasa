"use strict";

// G2-c aislado. Solo la copia de IndexedDB es autoridad aquí. Nunca se deduce
// vigencia de un evento storage ni de una copia localStorage de otra pestaña.
// El llamante aporta permiso síncrono del turno y valida su sesión al abrir.
(function conectar(root) {
  const campos = ["titular", "libro", "generacion", "unidad"];
  const bloqueo = (motivo) => ({ estado: "bloqueado", motivo });
  const nombre = "finanzas-casa-g2c-aislado";
  const texto = (v) => typeof v === "string" && v.trim();

  async function abrir(ambito, permite) {
    const clave = campos.map((k) => ambito?.[k]);
    if (!clave.every(texto) || typeof permite !== "function" || permite() !== true) throw new Error("Acceso denegado");
    const motor = clave[3] === "contratos-pagos-cierres" ? root.FinanceContratosPestana : root.FinanceTresVersiones;
    if (typeof motor?.resolver !== "function") throw new Error("Falta el comparador de esta unidad");
    const corresponde = (v) => campos.every((k, i) => v?.[k] === clave[i]);
    const db = await new Promise((resolve, reject) => {
      const peticion = root.indexedDB.open(nombre, 1);
      peticion.onupgradeneeded = () => {
        peticion.result.createObjectStore("vigentes");
        peticion.result.createObjectStore("historial");
      };
      peticion.onerror = () => reject(peticion.error);
      peticion.onsuccess = () => resolve(peticion.result);
    });
    db.onversionchange = () => db.close();

    // Nunca esperar al diálogo dentro de una transacción. Si la foto mostrada
    // quedó vieja, hay que reconstruir la decisión desde la última copia.
    function ejecutar(escritura, operar) {
      return new Promise((resolve) => {
        const tx = db.transaction(["vigentes", "historial"], escritura ? "readwrite" : "readonly");
        let resultado = bloqueo("almacen");
        tx.onabort = () => resolve(bloqueo("almacen"));
        tx.oncomplete = () => {
          try { resolve(permite() === true ? resultado : bloqueo("acceso")); }
          catch { resolve(bloqueo("acceso")); }
        };
        const tabla = tx.objectStore("vigentes");
        const consulta = tabla.get(clave);
        consulta.onsuccess = () => {
          try {
            if (permite() !== true) { resultado = bloqueo("acceso"); return; }
            const actual = consulta.result;
            if (actual && !corresponde(actual)) { resultado = bloqueo("ambito"); return; }
            resultado = operar(actual, tabla, tx, (fin) => { resultado = fin; });
          } catch { tx.abort(); }
        };
      }).catch(() => bloqueo("almacen"));
    }

    function iniciar(version) {
      const inicial = structuredClone(version);
      return ejecutar(true, (actual, tabla) => {
        if (actual !== undefined) return bloqueo("revisar");
        if (!corresponde(inicial)) return bloqueo("ambito");
        const comprobacion = motor.resolver({ base: inicial, local: inicial, guardada: inicial });
        if (comprobacion.estado !== "propuesta") return comprobacion;
        tabla.add(inicial, clave);
        return { estado: "inicializada" };
      });
    }

    const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

    function registrar(tx, tabla, base, local, actual, propuesta, origen = null) {
      const revision = root.crypto.randomUUID();
      const siguiente = { ...actual, revision, dato: propuesta.dato };
      // Nunca actualizar el registro anterior. Un fallo de cuota o una
      // colisión abortan a la vez el nuevo registro y la nueva versión.
      tx.objectStore("historial").add({ base, local, guardada: actual, siguiente, origen }, [...clave, revision]);
      tabla.put(siguiente, clave);
      return { estado: "guardada", revision };
    }

    // Reproducir la decisión con el motor de su unidad, sin confiar en los
    // importes del diálogo. Verifica consistencia, no autentica una firma.
    function valido(registro, revision, actual) {
      const { base, local, guardada, siguiente } = registro;
      if (![base, local, guardada, siguiente].every(corresponde) || siguiente.revision !== revision ||
        (revision === actual.revision && !igual(siguiente.dato, actual.dato))) return false;
      const decision = motor.resolver({ base, local, guardada });
      const coincide = (p) => p.estado === "propuesta" && igual(p.dato, siguiente.dato);
      return decision.estado === "conflicto"
        ? ["local", "guardada"].some((opcion) => coincide(decision.elegir(opcion, guardada)))
        : coincide(decision);
    }

    function consultar(revision, vigente, escritura, operar) {
      if (!texto(revision) || !texto(vigente)) return Promise.resolve(bloqueo("revision"));
      return ejecutar(escritura, (actual, tabla, tx, terminar) => {
        if (!actual || actual.revision !== vigente) return bloqueo("revisar");
        const peticion = tx.objectStore("historial").get([...clave, revision]);
        peticion.onsuccess = () => {
          try {
            if (permite() !== true) return terminar(bloqueo("acceso"));
            const registro = peticion.result;
            if (!registro) return terminar(bloqueo("ausente"));
            if (!valido(registro, revision, actual)) return terminar(bloqueo("historial"));
            terminar(operar(registro, actual, tabla, tx));
          } catch { tx.abort(); }
        };
        return bloqueo("almacen");
      });
    }

    function historial(revision, vigente) {
      return consultar(revision, vigente, false, (registro) => ({ estado: "leida", registro }));
    }

    function recuperar({ revision, vigente, opcion } = {}) {
      if (!["local", "guardada"].includes(opcion)) return Promise.resolve(bloqueo("opcion"));
      return consultar(revision, vigente, true, (registro, actual, tabla, tx) => {
        const base = registro.siguiente;
        const local = { ...base, dato: registro[opcion].dato };
        if (clave[3] === "contratos-pagos-cierres") {
          for (const k of ["monthClosures", "debt-capital-snapshot-at-close"]) {
            if (!igual(actual.dato.valor[k], local.dato.valor[k])) return bloqueo("conciliar-cierre");
          }
        }
        // Una edición posterior nunca pierde frente a la recuperación.
        // Solo aceptar la combinación si el motor demuestra independencia.
        const propuesta = motor.resolver({ base, local, guardada: actual });
        if (propuesta.estado === "conflicto") return bloqueo("revisar");
        if (propuesta.estado !== "propuesta") return propuesta;
        if (igual(propuesta.dato, actual.dato)) return { estado: "sin-cambios", revision: vigente };
        return registrar(tx, tabla, base, local, actual, propuesta, { revision, opcion });
      });
    }

    function guardar(entrada) {
      const { base, local, guardada, opcion } = structuredClone(entrada || {});
      return ejecutar(true, (actual, tabla, tx) => {
        if (![base, local, guardada].every(corresponde)) return bloqueo("ambito");
        if (!actual || actual.revision !== guardada.revision ||
          JSON.stringify(actual.dato) !== JSON.stringify(guardada.dato)) return bloqueo("revisar");
        const decision = motor.resolver({ base, local, guardada: actual });
        const propuesta = decision.estado === "conflicto" ? decision.elegir(opcion, actual) : decision;
        if (propuesta.estado !== "propuesta") return propuesta;
        return registrar(tx, tabla, base, local, actual, propuesta);
      });
    }

    return {
      iniciar, guardar, historial, recuperar, cerrar: () => db.close(),
      leer: () => ejecutar(false, (actual) => actual ? { estado: "leida", version: actual } : bloqueo("ausente")),
    };
  }
  root.FinanceTransaccion = { abrir };
})(globalThis);
