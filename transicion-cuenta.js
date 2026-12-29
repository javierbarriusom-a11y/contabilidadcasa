(function adjuntar(root, crear) {
  if (typeof module === "object" && module.exports) module.exports = crear(require("./puerta-cuenta.js"), require("./cuenta-apartada.js"));
  else root.FinanceTransicionCuenta = crear(root.FinancePuertaCuenta, root.FinanceCuentaApartada);
})(globalThis, function crearTransicion(puerta, cuentas) {
  "use strict";

  // Aislado de la app. La pantalla permanece tapada durante toda la operación.
  // El resultado solo permite iniciar una vigilancia nueva, nunca reutilizar la vista de otra sesión.
  const no = (motivo) => ({ pasa: false, motivo });
  async function transitar({ ventana, proyecto, validar, a, segun = "", espacioNuevo = false, almacen }) {
    if (!proyecto || typeof a !== "string" || !a.trim()) return no("sin-sesion");
    const clave = `sb-${proyecto}-auth-token`;
    let retirada = false;
    const retirar = () => { retirada = true; };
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
        // Solo una caída de red clasificada por el validador permite continuidad local.
        const { estadoSesion, usuarioValidado } = await validar();
        if (!vigente()) return no("sesion-distinta");
        if (estadoSesion === "rechazada" || estadoSesion === "cerrada") {
          storage.setItem(puerta.REVALIDAR, "1");
          if (storage.getItem(puerta.REVALIDAR) !== "1") return no("sin-escritura");
          return no("sesion-rechazada");
        }
        if (estadoSesion === "sin-red") return { estadoSesion };
        if (estadoSesion !== "validada" || usuarioValidado !== a) return no("sin-validar");
        const mecanismo = cuentas.crear({ storage, sesion, almacen: almacen ?? cuentas.almacenIndexedDb(ventana.indexedDB) });
        if (!mecanismo.pendiente() && !mecanismo.dueno() && !segun && espacioNuevo !== true) return no("sin-dueno");
        if (mecanismo.pendiente() || mecanismo.dueno() !== a) {
          const fin = await mecanismo.cambiar({ a, segun });
          if (!vigente() || fin.otraSesion || fin.dueno !== a) return no("sesion-distinta");
        }
        storage.removeItem(puerta.REVALIDAR);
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
