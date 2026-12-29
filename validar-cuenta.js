// Adaptador aislado para transicion-cuenta.js. El arranque publicado aún no lo carga.
(function adjuntar(ventana) {
  "use strict";

  function crear(proyecto) {
    const config = ventana.SUPABASE_CONFIG;
    if (!/^[a-z0-9-]+$/.test(proyecto) || typeof proyecto !== "string" ||
        !config?.anonKey || config.url?.replace(/\/$/, "") !== `https://${proyecto}.supabase.co`) {
      throw new Error("Proyecto de autenticación incorrecto.");
    }
    // Cliente de consulta sin sesión propia. La renovación corresponde al flujo de
    // acceso. Nunca sustituir la credencial mientras se está decidiendo el cambio.
    const cliente = ventana.supabase.createClient(config.url, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (url, opciones) => ventana.fetch(url, {
        ...opciones, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000),
      }) },
    });
    return async function validar() {
      const pendiente = { estadoSesion: "sin-validar" };
      try {
        const clave = `sb-${proyecto}-auth-token`;
        const inicial = ventana.localStorage.getItem(clave);
        if (inicial === null) return { estadoSesion: "cerrada" };
        const { access_token: token, user } = JSON.parse(inicial);
        if (typeof token !== "string" || !token.trim() || typeof user?.id !== "string" || !user.id.trim()) return pendiente;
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
    };
  }
  ventana.FinanceValidarCuenta = { crear };
})(globalThis);
