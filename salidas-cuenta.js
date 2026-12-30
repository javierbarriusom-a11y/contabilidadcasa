// Lo que sale de la app hacia fuera de la pantalla, por cuenta: justificantes y descargas (docs/CUENTAS_APARTADAS_DISENO_2026-12-27.md, #975). SIN CONECTAR: la app no lo carga.
// Conserva la interfaz de `P2PrivateStore`, así que quien lo usa (p2-ui, registrar-ui, deuda-simulador-puente, app.js) no cambia.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceSalidasCuenta = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /**
   * @param {{ almacen: object, inicio: object, libro: () => string, nube: () => object }} opciones
   * `almacen`: el `P2PrivateStore` de siempre. `inicio`: lo que devuelve `FinanceInicioCuenta.crear`. `nube`: `FinanceP2Bridge`, que ya guarda bajo la cuenta que tiene la sesión.
   */
  function justificantes({ almacen, inicio, libro, nube }) {
    const suyo = () => inicio.justificantes(libro, almacen);
    const bloqueado = () => { if (!inicio.sigueSiendoSuya()) throw new Error("Acceso al justificante bloqueado."); };
    const put = async (id, fichero) => suyo().guardar(id, fichero);
    const get = async (id) => suyo().leer(id);
    function vigilarLibro() {
      const origen = libro();
      function verificar() {
        bloqueado();
        if (typeof origen !== "string" || !origen.trim() || libro() !== origen) throw new Error("Acceso al justificante bloqueado.");
      }
      verificar();
      return verificar;
    }
    /** No revelar el archivo anterior ni asignarlo a la cuenta actual. */
    async function sinTitular(id) {
      const verificar = vigilarLibro();
      const local = await get(id);
      verificar();
      if (local !== null) return false;
      const existe = (await almacen.get(id)) !== null;
      verificar();
      return existe;
    }
    async function saveAttachment(id, file) {
      const verificar = vigilarLibro();
      const clave = await almacen.requestSessionKey();
      verificar();
      const createdAt = new Date().toISOString();
      if (clave) {
        try {
          const cifrado = await almacen.encrypt(file, clave);
          verificar();
          const remotePath = await nube().uploadPrivateAttachment(id, cifrado);
          verificar();
          return { storage: "cloud", remotePath, mimeType: file.type, createdAt };
        } catch { verificar(); /* sin conexión: se queda en el dispositivo, como hasta ahora */ }
      }
      await put(id, file);
      verificar();
      return { storage: "local", mimeType: file.type, createdAt };
    }
    async function getOrDecrypt(enlace) {
      const verificar = vigilarLibro();
      const local = await get(enlace.inboxItemId);
      verificar();
      if (local || enlace.storage !== "cloud" || !enlace.remotePath) return local;
      const clave = await almacen.requestSessionKey();
      verificar();
      if (!clave) return null;
      const cifrado = await nube().downloadPrivateAttachment(enlace.remotePath);
      verificar();
      const abierto = await almacen.decrypt(cifrado, clave);
      verificar(); // ha podido entrar otra cuenta mientras se descargaba
      return abierto;
    }
    return { ...almacen, put, get, remove: async (id) => suyo().quitar(id), saveAttachment, getOrDecrypt, sinTitular };
  }

  /**
   * Toda descarga de la app pasa por `URL.createObjectURL`. Con otra cuenta en el dispositivo no se crea ninguna más, y las que quedaban abiertas dejan de servir.
   * Devuelve la función que las retira; hay que llamarla cuando la puerta se cierra.
   */
  function descargas({ ventana, inicio }) {
    const { createObjectURL, revokeObjectURL } = ventana.URL, abiertas = new Set();
    ventana.URL.createObjectURL = (objeto) => {
      if (!inicio.sigueSiendoSuya()) throw new Error("La cuenta ha cambiado: no se descarga nada.");
      const url = createObjectURL.call(ventana.URL, objeto);
      abiertas.add(url);
      return url;
    };
    ventana.URL.revokeObjectURL = (url) => { abiertas.delete(url); revokeObjectURL.call(ventana.URL, url); };
    return () => { abiertas.forEach((url) => revokeObjectURL.call(ventana.URL, url)); abiertas.clear(); };
  }

  return { justificantes, descargas };
});
