(function attachPuertaCuenta(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinancePuertaCuenta = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createPuertaCuenta() {
  "use strict";

  // SIN CONECTAR (28/12/2026, docs/CUENTAS_APARTADAS_DISENO_2026-12-27.md, #975). La app NO lo carga. Decide, antes de que se ejecute ningún otro guion, si se puede abrir la app con lo que hay en el
  // dispositivo o si antes hay que pasar por la página de cambio de cuenta. Es síncrono, no escribe nada y no lee ningún dato: solo las anotaciones de de quién es y quién tiene la sesión.

  const CAMBIO_EN_CURSO = "cambio-de-cuenta";
  const DUENO_DEL_DISPOSITIVO = "dueno-del-dispositivo";
  const ILEGIBLE = null;

  /** Quién tiene la sesión que guarda Supabase en este proyecto. "": nadie. `ILEGIBLE`: hay algo guardado y no dice de quién. */
  function usuarioGuardado(storage, proyecto) {
    const texto = storage.getItem(`sb-${proyecto}-auth-token`);
    if (texto === null) return "";
    try { const id = JSON.parse(texto)?.user?.id; return typeof id === "string" && id.trim() ? id : ILEGIBLE; } catch { return ILEGIBLE; }
  }

  /** ¿Se llega con el enlace de un correo? Trae la sesión de alguien que aún no se sabe quién es. */
  function vuelveDelCorreo({ hash = "", search = "" } = {}) {
    const trae = (texto, claves) => { const datos = new URLSearchParams(texto.replace(/^[#?]/, "")); return claves.some((clave) => datos.has(clave)); };
    return trae(hash, ["access_token", "refresh_token"]) || trae(search, ["code", "token_hash"]);
  }

  /**
   * `pasa`: se puede abrir la app. Si no, `motivo`: `a-medias`, `correo`, `sesion-ilegible`, `sin-dueno` (hay sesión y no consta de quién es lo que hay), `otra-cuenta` o `sin-lectura`.
   * Solo vale la dueña anotada: la de #971 (`pestana-copia`) la confirma y la anota la página de cambio, una vez. Se exige validación de la sesión o continuidad local de la última cuenta sin red.
   */
  function decidir({ storage, proyecto, url, estadoSesion, usuarioValidado }) {
    const no = (motivo) => ({ pasa: false, motivo });
    if (!proyecto) throw new TypeError("Falta el proyecto de Supabase.");
    try {
      if (storage.getItem(CAMBIO_EN_CURSO) !== null) return no("a-medias");
      if (vuelveDelCorreo(url)) return no("correo");
      const usuario = usuarioGuardado(storage, proyecto);
      if (usuario === ILEGIBLE) return no("sesion-ilegible");
      if (!usuario || estadoSesion === "cerrada") return no("sin-sesion");
      if (estadoSesion === "rechazada") return no("sesion-rechazada");
      const dueno = storage.getItem(DUENO_DEL_DISPOSITIVO) || "";
      if (!dueno) return no("sin-dueno");
      if (dueno !== usuario) return no("otra-cuenta");
      // El llamante distingue una caída de red de una sesión rechazada o aún pendiente.
      if (estadoSesion === "sin-red") return { pasa: true, motivo: "" };
      if (estadoSesion !== "validada" || !usuarioValidado) return no("sin-validar");
      return usuarioValidado === usuario ? { pasa: true, motivo: "" } : no("otra-cuenta");
    } catch { return no("sin-lectura"); }
  }

  return { CAMBIO_EN_CURSO, DUENO_DEL_DISPOSITIVO, decidir, usuarioGuardado, vuelveDelCorreo };
});
