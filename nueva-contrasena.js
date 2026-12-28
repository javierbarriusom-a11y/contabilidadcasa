// La página a la que lleva el enlace del correo. Solo cambia la contraseña: no abre la app, no lee sus datos y su sesión vive en memoria, así que la que hubiera en el dispositivo
// (que puede ser de otra persona) sigue como estaba. Las credenciales del enlace se quitan de la dirección antes de nada.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root?.document) api.arrancar(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /** Las credenciales del enlace, o null si no sirve para esto. */
  function delEnlace(hash) {
    const datos = new URLSearchParams(String(hash).replace(/^#/, ""));
    const access_token = datos.get("access_token"), refresh_token = datos.get("refresh_token");
    return datos.get("type") === "recovery" && access_token && refresh_token ? { access_token, refresh_token } : null;
  }
  const deRed = (error) => error?.name === "AuthRetryableFetchError" || error instanceof TypeError || error?.status === 0 || error?.status >= 500;
  /** Qué decir cuando no se acepta la contraseña. `null`: el enlace ya no vale. */
  function porque(error) {
    if (deRed(error)) return "No hay conexión. La contraseña no consta como cambiada. Vuelve a intentarlo.";
    const dice = String(error?.message || ""); // por si el servidor no manda el código
    if (error?.code === "same_password" || /different from the old/i.test(dice)) return "Es la misma que tenías. Escribe otra.";
    if (error?.code === "weak_password" || /at least \d+ characters/i.test(dice)) return "Es demasiado fácil o corta. Prueba con una más larga.";
    if (error?.status === 429) return "Demasiados intentos. Espera un minuto y vuelve a intentarlo.";
    if ([401, 403].includes(error?.status) || error?.name === "AuthSessionMissingError") return null;
    return "No se ha podido cambiar. Vuelve a intentarlo.";
  }

  function arrancar(root) {
    const doc = root.document, enlace = delEnlace(root.location.hash);
    root.history.replaceState(null, "", root.location.pathname);
    const ver = (cual) => doc.querySelectorAll("[data-pantalla]").forEach((una) => {
      una.hidden = una.dataset.pantalla !== cual;
      if (!una.hidden) una.querySelector("h1").focus();
    });
    let cliente = null, dentro = false;
    async function comprobar() {
      if (!enlace) return ver("caducado");
      ver("comprobando");
      try {
        const { url, anonKey } = root.SUPABASE_CONFIG;
        cliente ||= root.supabase.createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "nueva-contrasena" } });
        const { data, error } = await cliente.auth.setSession(enlace);
        if (error && deRed(error)) return ver("sin-conexion");
        if (error || !data?.session) return ver("caducado");
        dentro = true;
        doc.getElementById("cuenta").textContent = data.session.user?.email || "";
        return ver("nueva");
      } catch { return ver("sin-conexion"); }
    }
    const campo = doc.getElementById("clave"), aviso = doc.getElementById("aviso"), boton = doc.getElementById("guardar"), mostrar = doc.getElementById("mostrar");
    const decir = (texto) => { aviso.textContent = texto; aviso.hidden = !texto; campo.setAttribute("aria-invalid", String(Boolean(texto))); };
    mostrar.addEventListener("change", () => { campo.type = mostrar.checked ? "text" : "password"; });
    doc.getElementById("formulario").addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (!dentro || boton.getAttribute("aria-busy") === "true") return;
      if (!campo.value) { decir("Escribe la contraseña nueva."); campo.focus(); return; }
      decir(""); boton.setAttribute("aria-busy", "true"); boton.textContent = "Guardando…"; campo.readOnly = true;
      let error;
      try { ({ error } = await cliente.auth.updateUser({ password: campo.value })); } catch (causa) { error = causa; }
      boton.removeAttribute("aria-busy"); boton.textContent = "Guardar contraseña"; campo.readOnly = false;
      if (error) { const texto = porque(error); if (texto === null) { ver("caducado"); return; } decir(texto); campo.focus(); return; }
      campo.value = ""; dentro = false;
      ver("hecho");
      cliente.auth.signOut({ scope: "local" }).catch(() => {}); // solo la de este enlace
    });
    doc.getElementById("reintentar").addEventListener("click", comprobar);
    comprobar();
  }

  return { delEnlace, porque, arrancar };
});
