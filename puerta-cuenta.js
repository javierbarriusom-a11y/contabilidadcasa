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
  const REVALIDAR = "cuenta-requiere-validacion";
  const CONTINUIDAD = "cuenta-continuidad-local";
  // Antes del primer uso del coordinador no hay reserva. Una vez instalada, la
  // ausencia de continuidad indica rechazo, incluso tras recargar sin conexión.
  function requiereValidacion(storage) {
    const marca = storage.getItem(REVALIDAR);
    return marca !== null && (marca !== "1" || storage.getItem(CONTINUIDAD) !== "1");
  }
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
      if (estadoSesion === "sin-red") return !requiereValidacion(storage) ? { pasa: true, motivo: "" } : no("sesion-rechazada");
      if (estadoSesion !== "validada" || !usuarioValidado) return no("sin-validar");
      return usuarioValidado === usuario ? { pasa: true, motivo: "" } : no("otra-cuenta");
    } catch { return no("sin-lectura"); }
  }

  // Una pestaña se vincula a una cuenta durante toda su vida. Al cambiar de
  // cuenta hace falta otro documento, aunque después se vuelva a la primera.
  function vigilar({ ventana, proyecto, titular, validar, tapar, mostrar, preparar = null, avisar = () => {} }) {
    if (typeof titular !== "string" || !titular.trim() || !proyecto) throw new TypeError("Falta titular o proyecto.");
    const clave = `sb-${proyecto}-auth-token`;
    let generacion = 0, retirada = false, abierta = false;
    function cerrar(definitivo = false) {
      generacion += 1;
      const nueva = definitivo && !retirada;
      retirada ||= definitivo;
      abierta = false;
      tapar();
      if (nueva) avisar({ definitivo: true });
    }
    function coincide() {
      try {
        const disco = ventana.localStorage;
        return disco.getItem(CAMBIO_EN_CURSO) === null && disco.getItem(DUENO_DEL_DISPOSITIVO) === titular &&
          usuarioGuardado(disco, proyecto) === titular && !vuelveDelCorreo(ventana.location);
      } catch { return false; }
    }
    // Comprobar también en el punto de uso: el evento storage puede no haber llegado.
    function permite(turno) {
      if (!abierta || retirada || generacion !== turno) return false;
      try {
        // La app renueva su acceso cada hora. Mientras siga siendo la misma titular
        // no se retira la vista: se perdería lo que se esté escribiendo.
        if (coincide() && !ventana.document.hidden) {
          if (!requiereValidacion(ventana.localStorage)) return true;
          if (ventana.localStorage.getItem(CONTINUIDAD) === "?") return false;
        }
      } catch { /* sin lectura se cierra */ }
      cerrar(true);
      return false;
    }
    async function esperarConsulta() {
      if (ventana.localStorage.getItem(CONTINUIDAD) === "?") {
        await ventana.navigator.locks.request("finanzas-casa-dispositivo", { mode: "shared" }, () => {});
      }
    }
    async function comprobar() {
      cerrar();
      if (retirada || ventana.document.hidden) return false;
      if (!coincide()) { cerrar(true); return false; }
      const turno = generacion;
      try {
        const storage = ventana.localStorage;
        const previo = preparar?.();
        if (previo) {
          const { estadoSesion } = await previo ?? {};
          if (turno !== generacion || retirada || ventana.document.hidden) return false;
          if (estadoSesion === "rechazada" || !coincide()) { cerrar(true); return false; }
        }
        const inicial = storage.getItem(clave);
        if (storage.getItem(CONTINUIDAD) === "?") {
          await esperarConsulta();
          if (turno !== generacion || retirada || ventana.document.hidden || !coincide() || storage.getItem(clave) !== inicial) return false;
        }
        const respuesta = await validar();
        if (turno !== generacion || retirada || ventana.document.hidden) return false;
        const decision = decidir({ storage, proyecto, url: ventana.location,
          estadoSesion: respuesta.estadoSesion, usuarioValidado: respuesta.usuarioValidado });
        if (!decision.pasa || requiereValidacion(storage) || !coincide() || storage.getItem(clave) !== inicial) {
          cerrar(respuesta.estadoSesion === "rechazada" || respuesta.estadoSesion === "cerrada" || !coincide());
          if (!retirada) avisar({ definitivo: false });
          return false;
        }
        abierta = true;
        mostrar(turno);
        return true;
      } catch {
        if (turno === generacion) cerrar();
        return false;
      }
    }
    function cambio(e) {
      // Reservar espacio en otra pestaña no invalida una sesión correcta.
      // La retirada sí la invalida aunque llegue seguida de un nuevo permiso.
      if (e.key === CONTINUIDAD && e.newValue !== "1" && e.newValue !== "?") cerrar(true);
      if (e.key === REVALIDAR || (e.key === CONTINUIDAD && e.newValue === "?")) {
        // Ver el resultado tras la consulta exclusiva. Si la pestaña que la
        // inició se cierra, se libera el turno y el veto pendiente queda firme.
        esperarConsulta().then(() => {
          if (!retirada && requiereValidacion(ventana.localStorage)) cerrar(true);
        }).catch(() => cerrar(true));
      }
      if (e.key === clave && coincide()) return; // renovada en otra pestaña, misma titular
      if (e.key === null || [clave, CAMBIO_EN_CURSO, DUENO_DEL_DISPOSITIVO].includes(e.key)) cerrar(true);
    }
    const ocultar = () => cerrar();
    const volver = (e) => { if (e.persisted) void comprobar(); };
    const visibilidad = () => { if (ventana.document.hidden) ocultar(); else void comprobar(); };
    const escuchas = [[ventana, "storage", cambio], [ventana, "pagehide", ocultar],
      [ventana, "pageshow", volver], [ventana.document, "visibilitychange", visibilidad]];
    cerrar();
    for (const [objeto, tipo, tarea] of escuchas) objeto.addEventListener(tipo, tarea);
    function retirar() {
      avisar = () => {};
      cerrar(true);
      for (const [objeto, tipo, tarea] of escuchas) objeto.removeEventListener(tipo, tarea);
    }
    // IndexedDB admite claves compuestas. Nunca intentar el id antiguo a solas:
    // no demuestra a qué cuenta o libro pertenece el archivo.
    function justificantes(turno, libroActual, almacen) {
      const libro = libroActual();
      const valido = (valor) => typeof valor === "string" && valor.trim().length > 0;
      function comprobarLibro() {
        if (!permite(turno) || !valido(libro) || libro !== libroActual()) throw new Error("Acceso al justificante bloqueado.");
      }
      comprobarLibro();
      async function operar(metodo, id, ...args) {
        comprobarLibro();
        if (!valido(id)) throw new TypeError("Falta el identificador del justificante.");
        const claveLocal = ["justificante-v1", titular, libro, id];
        const resultado = await almacen[metodo](claveLocal, ...args);
        comprobarLibro();
        return resultado;
      }
      return {
        async guardar(id, fichero) {
          comprobarLibro();
          // WebKit puede rechazar Blob en IndexedDB en un contexto temporal.
          // Conservar los bytes y metadatos sin cambiar el almacén anterior.
          const bytes = await fichero.arrayBuffer();
          const registro = { bytes, tipo: fichero.type, nombre: fichero.name, modificado: fichero.lastModified };
          await operar("put", id, registro);
        },
        async leer(id) {
          const dato = await operar("get", id);
          comprobarLibro();
          if (dato === null || dato instanceof Blob) return dato;
          if (!(dato?.bytes instanceof ArrayBuffer)) throw new Error("Justificante ilegible.");
          return typeof dato.nombre === "string"
            ? new File([dato.bytes], dato.nombre, { type: dato.tipo, lastModified: dato.modificado })
            : new Blob([dato.bytes], { type: dato.tipo });
        },
        quitar: (id) => operar("remove", id),
      };
    }
    /** ¿Sigue siendo de la misma titular? A diferencia de `permite`, no mira si la pestaña está a la vista. */
    const sigueSiendoSuya = () => !retirada && coincide();
    return { comprobar, permite, retirar, justificantes, sigueSiendoSuya };
  }

  return { vigilar, REVALIDAR, CONTINUIDAD, CAMBIO_EN_CURSO, DUENO_DEL_DISPOSITIVO, decidir, usuarioGuardado, vuelveDelCorreo };
});
