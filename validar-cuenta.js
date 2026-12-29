// Adaptador aislado para transicion-cuenta.js. El arranque publicado aún no lo carga.
(function adjuntar(ventana) {
  "use strict";

  function crear(proyecto) {
    const config = { ...ventana.SUPABASE_CONFIG };
    if (!/^[a-z0-9-]+$/.test(proyecto) || typeof proyecto !== "string" ||
        !config?.anonKey || config.url?.replace(/\/$/, "") !== `https://${proyecto}.supabase.co`) {
      throw new Error("Proyecto de autenticación incorrecto.");
    }
    // Cliente de consulta sin sesión propia. La renovación corresponde al flujo de
    // acceso. Nunca sustituir la credencial mientras se está decidiendo el cambio.
    function clienteAislado(storageKey, vigente = () => true, alFallar = () => {}) {
      return ventana.supabase.createClient(config.url, config.anonKey, {
        auth: { storageKey, persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: async (url, opciones) => {
          // También se comprueba en cada reintento interno del SDK.
          if (!vigente()) throw new Error("Sesión sustituida");
          try {
            const respuesta = await ventana.fetch(url, {
              ...opciones, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000),
            });
            if (respuesta.status >= 500) alFallar({ status: respuesta.status });
            return respuesta;
          } catch (causa) { alFallar({ status: 0 }); throw causa; }
        } },
      });
    }
    const clave = `sb-${proyecto}-auth-token`;
    const cliente = clienteAislado(`${clave}-consulta`);
    function credencial(inicial) {
      const { access_token: token, user } = JSON.parse(inicial);
      return typeof token === "string" && token.trim() && typeof user?.id === "string" && user.id.trim()
        ? { token, user } : null;
    }
    // El SDK marca con estado 0 lo que no llegó a tener respuesta: sin cobertura,
    // wifi sin salida o tiempo agotado. Equivale a estar sin red aunque
    // navigator.onLine diga lo contrario. Un 5xx o un 429 sí es una respuesta.
    const sinRespuesta = (error) => error?.status === 0;
    const caducada = (texto) => {
      const { expires_at: vence } = JSON.parse(texto);
      return Number.isSafeInteger(vence) && vence > 0 && vence * 1000 <= Date.now();
    };
    let renovacionSinRed = null; // credencial caducada que no se ha podido renovar por falta de red
    async function validar() {
      const pendiente = { estadoSesion: "sin-validar" };
      try {
        const inicial = ventana.localStorage.getItem(clave);
        if (inicial === null) return { estadoSesion: "cerrada" };
        const datos = credencial(inicial);
        if (!datos) return pendiente;
        const { token, user } = datos;
        if (ventana.navigator.onLine === false) return { estadoSesion: "sin-red" };
        // Un acceso caducado recibe 403 aunque la sesión siga viva: preguntar con
        // él parecería un rechazo. Primero hay que renovarlo.
        if (caducada(inicial)) return { estadoSesion: renovacionSinRed === inicial ? "sin-red" : "caducada" };
        const { data, error } = await cliente.auth.getUser(token);
        if (ventana.localStorage.getItem(clave) !== inicial) return pendiente;
        if (error) return { estadoSesion: [401, 403].includes(error.status) ? "rechazada" : sinRespuesta(error) ? "sin-red" : "no-disponible" };
        if (!data?.user?.id) return pendiente;
        if (data.user.id !== user.id) return { estadoSesion: "rechazada" };
        return { estadoSesion: "validada", usuarioValidado: user.id };
      } catch {
        // Un fallo de lectura no acredita nada.
        return pendiente;
      }
    }
    validar.sinRed = () => {
      try {
        return ventana.navigator.onLine === false && Boolean(credencial(ventana.localStorage.getItem(clave)));
      } catch { return false; }
    };
    // Acción explícita desde la pantalla tapada, nunca dentro de validar().
    // No concede acceso. Tras renovar se necesita un arranque limpio con la nueva sesión.
    validar.renovar = async (a) => {
      const pendiente = { estadoSesion: "sin-validar" };
      const rechazo = { estadoSesion: "rechazada" };
      const averia = (error) => ({ estadoSesion: sinRespuesta(error) ? "sin-red" : "no-disponible" });
      let retirada = false;
      const retirar = () => { retirada = true; };
      const cambiar = (evento) => { if (evento.key === clave || evento.key === null) retirar(); };
      try {
        const storage = ventana.localStorage;
        const inicial = storage.getItem(clave);
        if (inicial === null) return { estadoSesion: "cerrada" };
        if (credencial(inicial)?.user.id !== a || !a) return pendiente;
        const { expires_at: vence, refresh_token: anterior } = JSON.parse(inicial);
        if (!Number.isSafeInteger(vence) || vence <= 0) return pendiente;
        if (vence * 1000 > Date.now()) return { estadoSesion: "vigente" };
        if (ventana.navigator.onLine === false) return { estadoSesion: "sin-red" };
        if (typeof anterior !== "string" || !anterior.trim()) return pendiente;
        ventana.addEventListener("pagehide", retirar);
        ventana.addEventListener("storage", cambiar);
        const actual = () => !retirada && storage.getItem(clave) === inicial &&
          !ventana.FinancePuertaCuenta.vuelveDelCorreo(ventana.location);
        // Coordinarse también con clientes del SDK que usan este mismo almacén.
        return await ventana.navigator.locks.request(`lock:${clave}`, { mode: "exclusive", ifAvailable: true }, async (turno) => {
          if (!turno || !actual()) return pendiente;
          let escrita, fallo;
          const resultado = await ventana.FinanceTransicionCuenta.transitar({
            ventana, proyecto, a,
            validar: async () => {
              if (!actual()) return pendiente;
              // Cliente efímero distinto para evitar que el SDK reutilice o
              // renueve implícitamente una sesión de otra consulta.
              // El SDK repite la renovación durante medio minuto. Al primer fallo se
              // deja: ninguna repetición llega a salir y no se pierde una respuesta.
              let cortar, cortada = false;
              const corte = new Promise((resolver) => { cortar = (error) => { cortada = true; resolver({ error }); }; });
              const temporal = clienteAislado(`${clave}-renovacion`, () => !cortada && actual(), (error) => cortar(error));
              const renovacion = temporal.auth.refreshSession({ refresh_token: anterior });
              renovacion.catch(() => {});
              const { data, error } = await Promise.race([renovacion, corte]);
              if (!actual()) return pendiente;
              if (error) return [400, 401, 403].includes(error.status) ? rechazo : (fallo = averia(error));
              const nueva = data?.session;
              if (!nueva || typeof nueva.access_token !== "string" || !nueva.access_token.trim() ||
                  typeof nueva.refresh_token !== "string" || !nueva.refresh_token.trim() ||
                  !Number.isSafeInteger(nueva.expires_at) || nueva.expires_at * 1000 <= Date.now()) return pendiente;
              if (nueva.user?.id !== a || (data.user && data.user.id !== a)) return rechazo;
              const identidad = await temporal.auth.getUser(nueva.access_token);
              if (!actual()) return pendiente;
              if ([401, 403].includes(identidad.error?.status)) return rechazo;
              if (!identidad.error && identidad.data?.user?.id !== a) return rechazo;
              // Si solo falla esta consulta se guarda igualmente: el servidor ya ha
              // gastado la credencial anterior y descartar la nueva cerraría la sesión.
              const texto = JSON.stringify({ ...nueva, user: identidad.data?.user ?? nueva.user });
              storage.setItem(clave, texto);
              if (storage.getItem(clave) !== texto) return pendiente;
              escrita = texto;
              // Nunca abrir ni mover un libro dentro de la renovación.
              return { estadoSesion: "renovada" };
            },
          });
          if (escrita && !retirada && storage.getItem(clave) === escrita) return { estadoSesion: "renovada" };
          if (resultado.motivo === "sesion-rechazada") return rechazo;
          if (!fallo || retirada || storage.getItem(clave) !== inicial) return pendiente;
          if (["sin-red", "no-disponible"].includes(fallo.estadoSesion)) renovacionSinRed = inicial;
          return fallo;
        });
      } catch {
        return pendiente;
      } finally {
        ventana.removeEventListener("pagehide", retirar);
        ventana.removeEventListener("storage", cambiar);
      }
    };
    return validar;
  }
  ventana.FinanceValidarCuenta = { crear };
})(globalThis);
