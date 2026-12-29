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
        const tx = db.transaction(escritura ? ["vigentes", "historial"] : ["vigentes"], escritura ? "readwrite" : "readonly");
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
            resultado = operar(actual, tabla, tx);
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

    function guardar(entrada) {
      const { base, local, guardada, opcion } = structuredClone(entrada || {});
      return ejecutar(true, (actual, tabla, tx) => {
        if (![base, local, guardada].every(corresponde)) return bloqueo("ambito");
        if (!actual || actual.revision !== guardada.revision ||
          JSON.stringify(actual.dato) !== JSON.stringify(guardada.dato)) return bloqueo("revisar");
        const decision = motor.resolver({ base, local, guardada: actual });
        const propuesta = decision.estado === "conflicto" ? decision.elegir(opcion, actual) : decision;
        if (propuesta.estado !== "propuesta") return propuesta;
        const revision = root.crypto.randomUUID();
        const siguiente = { ...actual, revision, dato: propuesta.dato };
        // Mismo commit para las alternativas y la versión nueva. Un fallo de
        // cuota o una colisión de clave abortan ambas escrituras.
        tx.objectStore("historial").add({ base, local, guardada: actual, siguiente }, [...clave, revision]);
        tabla.put(siguiente, clave);
        return { estado: "guardada", revision };
      });
    }

    return {
      iniciar, guardar, cerrar: () => db.close(),
      leer: () => ejecutar(false, (actual) => actual ? { estado: "leida", version: actual } : bloqueo("ausente")),
    };
  }
  root.FinanceTransaccion = { abrir };
})(globalThis);
