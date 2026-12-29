(function adjuntar(root, crear) {
  if (typeof module === "object" && module.exports) module.exports = crear(require("./puerta-cuenta.js"), require("./cuenta-apartada.js"));
  else root.FinanceTransicionCuenta = crear(root.FinancePuertaCuenta, root.FinanceCuentaApartada);
})(globalThis, function crearTransicion(puerta, cuentas) {
  "use strict";

  // Aislado de la app. La pantalla permanece tapada durante toda la operación.
  // El resultado solo permite iniciar una vigilancia nueva, nunca reutilizar la vista de otra sesión.
  const no = (motivo) => ({ pasa: false, motivo });
  const SIN_RECHAZO = new Set(["sin-red", "no-disponible", "caducada", "renovada"]);
  // El indicador de instalación distingue el rechazo previo (sin continuidad)
  // de una primera apertura. Nunca se persiste una credencial aquí.
  function reservar(storage) {
    const instalada = storage.getItem(puerta.REVALIDAR);
    if (instalada !== null) return instalada === "1";
    try {
      storage.setItem(puerta.CONTINUIDAD, "1");
      if (storage.getItem(puerta.CONTINUIDAD) !== "1") return false;
      storage.setItem(puerta.REVALIDAR, "1");
      return storage.getItem(puerta.REVALIDAR) === "1";
    } catch { return false; }
  }
  async function transitar({ ventana, proyecto, validar, a, segun = "", espacioNuevo = false, almacen }) {
    if (!proyecto || typeof a !== "string" || !a.trim()) return no("sin-sesion");
    const clave = `sb-${proyecto}-auth-token`;
    let retirada = false, pendienteDe = null;
    const mecanismoDe = (storage, sesion) => cuentas.crear({ storage, sesion, almacen: almacen ?? cuentas.almacenIndexedDb(ventana.indexedDB) });
    // La primera vez tras actualizar puede ser sin red. Si la marca de #971 ya
    // dice que lo que hay es de quien tiene la sesión, solo se anota: no mueve nada.
    async function reconocer(storage, sesion) {
      if (segun !== a) return;
      const mecanismo = mecanismoDe(storage, sesion);
      if (!mecanismo.pendiente() && !mecanismo.dueno()) await mecanismo.cambiar({ a, segun });
    }
    // Cerrar la página con la consulta sin responder no es un rechazo: se repone
    // el permiso previo. Si la respuesta llega después, se atiende igualmente.
    const retirar = () => {
      retirada = true;
      const { storage, inicial } = pendienteDe ?? {};
      pendienteDe = null;
      try { if (storage && storage.getItem(clave) === inicial) storage.setItem(puerta.CONTINUIDAD, "1"); } catch { /* queda el veto */ }
    };
    const cambio = (evento) => { if (evento.key === null || evento.key === clave) retirar(); };
    try {
      const storage = ventana.localStorage;
      const inicial = storage.getItem(clave);
      const sesion = () => puerta.usuarioGuardado(storage, proyecto);
      const vigente = () => !retirada && !puerta.vuelveDelCorreo(ventana.location) &&
        sesion() === a && storage.getItem(clave) === inicial;
      if (!vigente()) return no("sesion-distinta");
      ventana.addEventListener("storage", cambio);
      ventana.addEventListener("pagehide", retirar);
      const resultado = await ventana.navigator.locks.request("finanzas-casa-dispositivo", {
        mode: "exclusive", ifAvailable: true,
      }, async (turno) => {
        if (!turno) return no("ocupado");
        if (!vigente()) return no("sesion-distinta");
        // El adaptador solo confirma aquí la desconexión y la forma de la
        // credencial local. Nunca se consulta la red sin poder persistir el veto.
        if (ventana.navigator.onLine === false && validar.sinRed?.() === true) {
          await reconocer(storage, sesion);
          return { estadoSesion: "sin-red" };
        }
        if (!reservar(storage)) return no("sin-escritura");
        const autorizada = storage.getItem(puerta.CONTINUIDAD) === "1";
        // Si falla incluso el borrado tras un rechazo, el cierre o el corte
        // del proceso, queda el veto previo. Solo afecta a la sesión en curso.
        if (autorizada) {
          try {
            storage.setItem(puerta.CONTINUIDAD, "?");
            if (storage.getItem(puerta.CONTINUIDAD) !== "?") return no("sin-escritura");
          } catch { return no("sin-escritura"); }
        }
        if (autorizada) pendienteDe = { storage, inicial };
        const { estadoSesion, usuarioValidado } = await validar();
        pendienteDe = null;
        const misma = storage.getItem(clave) === inicial;
        // El rechazo se anota aunque la página se esté cerrando.
        if (misma && (estadoSesion === "rechazada" || estadoSesion === "cerrada")) {
          try { storage.setItem(puerta.CONTINUIDAD, "?"); } catch { /* se intenta borrar */ }
          try { storage.removeItem(puerta.CONTINUIDAD); } catch { /* el veto ya está guardado */ }
          return no("sesion-rechazada");
        }
        // Solo un rechazo quita el permiso local (decisión del propietario, 28/12/2026).
        // Una caída, un servidor que no responde o un acceso caducado lo dejan como estaba.
        if (autorizada && (misma || estadoSesion === "renovada") && SIN_RECHAZO.has(estadoSesion)) storage.setItem(puerta.CONTINUIDAD, "1");
        if (estadoSesion === "renovada") return no("renovada");
        if (!vigente()) return no("sesion-distinta");
        // Un servidor averiado se trata como la falta de red (decisión del propietario, 29/12/2026).
        if (estadoSesion === "sin-red" || estadoSesion === "no-disponible") {
          await reconocer(storage, sesion);
          return { estadoSesion: "sin-red" };
        }
        if (SIN_RECHAZO.has(estadoSesion)) return no(estadoSesion);
        if (estadoSesion !== "validada" || usuarioValidado !== a) return no("sin-validar");
        const mecanismo = mecanismoDe(storage, sesion);
        if (!mecanismo.pendiente() && !mecanismo.dueno() && !segun && espacioNuevo !== true) return no("sin-dueno");
        if (mecanismo.pendiente() || mecanismo.dueno() !== a) {
          const fin = await mecanismo.cambiar({ a, segun });
          if (!vigente() || fin.otraSesion || fin.dueno !== a) return no("sesion-distinta");
        }
        if (storage.getItem(puerta.CONTINUIDAD) !== "1") {
          storage.setItem(puerta.CONTINUIDAD, "1");
          if (storage.getItem(puerta.CONTINUIDAD) !== "1") return no("sin-escritura");
        }
        return { estadoSesion, usuarioValidado };
      });
      if (resultado.pasa === false) return resultado;
      if (!vigente()) return no("sesion-distinta");
      return puerta.decidir({ storage, proyecto, url: ventana.location, ...resultado });
    } catch (error) {
      return no(error instanceof cuentas.NoCambiado ? "cambio-incompleto" : "sin-comprobar");
    } finally {
      ventana.removeEventListener("storage", cambio);
      ventana.removeEventListener("pagehide", retirar);
    }
  }
  return { transitar };
});
