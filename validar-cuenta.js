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
    function clienteAislado(storageKey, vigente = () => true) {
      return ventana.supabase.createClient(config.url, config.anonKey, {
        auth: { storageKey, persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: (url, opciones) => {
          // También se comprueba en cada reintento interno del SDK.
          if (!vigente()) throw new Error("Sesión sustituida");
          return ventana.fetch(url, {
            ...opciones, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000),
          });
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
    async function validar() {
      const pendiente = { estadoSesion: "sin-validar" };
      try {
        const inicial = ventana.localStorage.getItem(clave);
        if (inicial === null) return { estadoSesion: "cerrada" };
        const datos = credencial(inicial);
        if (!datos) return pendiente;
        const { token, user } = datos;
        if (ventana.navigator.onLine === false) return { estadoSesion: "sin-red" };
        const { data, error } = await cliente.auth.getUser(token);
        if (ventana.localStorage.getItem(clave) !== inicial) return pendiente;
        if (error) return [401, 403].includes(error.status) ? { estadoSesion: "rechazada" } : pendiente;
        if (!data?.user?.id) return pendiente;
        if (data.user.id !== user.id) return { estadoSesion: "rechazada" };
        return { estadoSesion: "validada", usuarioValidado: user.id };
      } catch {
        // Un fallo de lectura, un tiempo agotado o un error HTTP no acreditan uso sin red.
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
          let escrita;
          const resultado = await ventana.FinanceTransicionCuenta.transitar({
            ventana, proyecto, a,
            validar: async () => {
              if (!actual()) return pendiente;
              // Cliente efímero distinto para evitar que el SDK reutilice o
              // renueve implícitamente una sesión de otra consulta.
              const temporal = clienteAislado(`${clave}-renovacion`, actual);
              const { data, error } = await temporal.auth.refreshSession({ refresh_token: anterior });
              if (!actual()) return pendiente;
              if (error) return [400, 401, 403].includes(error.status) ? rechazo : pendiente;
              const nueva = data?.session;
              if (!nueva || typeof nueva.access_token !== "string" || !nueva.access_token.trim() ||
                  typeof nueva.refresh_token !== "string" || !nueva.refresh_token.trim() ||
                  !Number.isSafeInteger(nueva.expires_at) || nueva.expires_at * 1000 <= Date.now()) return pendiente;
              if (nueva.user?.id !== a || (data.user && data.user.id !== a)) return rechazo;
              const identidad = await temporal.auth.getUser(nueva.access_token);
              if (!actual()) return pendiente;
              if (identidad.error) return [401, 403].includes(identidad.error.status) ? rechazo : pendiente;
              if (identidad.data?.user?.id !== a) return rechazo;
              const texto = JSON.stringify({ ...nueva, user: identidad.data.user });
              storage.setItem(clave, texto);
              if (storage.getItem(clave) === texto) escrita = texto;
              // Nunca abrir ni mover un libro dentro de la renovación.
              return pendiente;
            },
          });
          if (escrita && !retirada && storage.getItem(clave) === escrita) return { estadoSesion: "renovada" };
          return resultado.motivo === "sesion-rechazada" ? rechazo : pendiente;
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
