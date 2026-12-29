// La página por la que se pasa cuando la puerta no deja abrir la app (docs/CUENTAS_APARTADAS_DISENO_2026-12-27.md, #975). SIN CONECTAR: ni el sitio publicado ni la app la usan todavía.
// No carga nada de la app ni enseña datos: decide qué pantalla toca, deja entrar o salir y, cuando `transicion-cuenta.js` lo permite, vuelve a la app en un documento nuevo.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCambioCuenta = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TEXTO = {
    falta: "Escribe tu email y tu contraseña.",
    faltaEmail: "Escribe tu email y vuelve a pulsar «He olvidado la contraseña».",
    noCoincide: "Email o contraseña incorrectos.",
    sinConfirmar: "Email pendiente de confirmar. Revisa tu correo y Spam.",
    espera: "Demasiados intentos. Espera un minuto y vuelve a intentarlo.",
    sinRed: "No hay conexión. Vuelve a intentarlo cuando la tengas.",
    fallo: "No se ha podido entrar. Vuelve a intentarlo.",
    guardar: "Este navegador no ha podido guardar la sesión. Vuelve a intentarlo.",
    // Los mismos que en la app (recuperar-contrasena.js), sin decir si la cuenta existe.
    enviando: "Enviando el enlace…",
    enviado: "Si hay una cuenta con ese email, recibirás un enlace para cambiar la contraseña. Mira también en Spam.",
    esperaEnlace: "Espera un minuto antes de pedir otro enlace.",
    falloEnlace: "No se ha podido enviar el enlace. Comprueba la conexión y vuelve a intentarlo.",
  };
  const VUELTAS = "finanzas-casa-vueltas"; // en sessionStorage: cuántas veces seguidas se ha devuelto a la app
  const MAX_VUELTAS = 3, OCUPADO = 12, SEGUIDAS = 30000;

  function porque(error) {
    const dice = String(error?.message || "");
    if (error?.status === 0 || error instanceof TypeError) return TEXTO.sinRed;
    if (error?.status === 429) return TEXTO.espera;
    if (error?.code === "email_not_confirmed" || /email not confirmed/i.test(dice)) return TEXTO.sinConfirmar;
    if (error?.code === "invalid_credentials" || /invalid login credentials/i.test(dice)) return TEXTO.noCoincide;
    return TEXTO.fallo;
  }

  /** Qué pantalla corresponde cuando la transición dice que no. `null`: volver a mirar desde el principio. */
  function pantallaDe(motivo, sinRed) {
    if (motivo === "sesion-rechazada") return "rechazada";
    if (["sin-sesion", "sesion-ilegible"].includes(motivo)) return "entrar";
    if (motivo === "sesion-distinta") return null;
    if (["otra-cuenta", "sin-dueno"].includes(motivo)) return sinRed ? "primera" : motivo === "sin-dueno" ? "desconocidos" : "fallo";
    return "fallo";
  }

  function arrancar(ventana, { espera = 500, ir = (url) => ventana.location.replace(url) } = {}) {
    const doc = ventana.document, puerta = ventana.FinancePuertaCuenta, cuentas = ventana.FinanceCuentaApartada, config = ventana.SUPABASE_CONFIG;
    const proyecto = new URL(config.url).hostname.split(".")[0], clave = `sb-${proyecto}-auth-token`;
    const validar = ventana.FinanceValidarCuenta.crear(proyecto);
    const cliente = ventana.supabase.createClient(config.url, config.anonKey, {
      auth: { storageKey: `${clave}-entrada`, persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    // Un enlace del correo ya ha confirmado la cuenta en el servidor. No se entra con él: se quita de la dirección y se pide la contraseña.
    if (puerta.vuelveDelCorreo(ventana.location)) ventana.history.replaceState(null, "", ventana.location.pathname);
    // Solo se vuelve a la app o al simulador de deuda abierto solo. Nunca a una dirección que venga escrita.
    const destino = `${new URLSearchParams(ventana.location.search).get("a") === "deuda" ? "debt-roadmap.html" : "./"}${ventana.location.hash}`;
    let ronda = 0, espacioNuevo = false, ocupada = false;

    function ver(cual) {
      doc.querySelectorAll("[data-pantalla]").forEach((una) => { una.hidden = una.dataset.pantalla !== cual; });
      doc.querySelector(`[data-pantalla="${cual}"] h1`).focus();
    }
    /** La cuenta que ya consta en la copia de #971, y si hay algo nuestro guardado aquí. */
    function loQueHay() {
      const disco = ventana.localStorage;
      const [, usuario = "", entera = ""] = (disco.getItem("pestana-copia") || "").split("|");
      const propias = Array.from({ length: disco.length }, (_, i) => disco.key(i)).some((una) => cuentas.clase(una) === "propia");
      return { segun: entera === "si" ? usuario.trim() : "", propias, dueno: disco.getItem(puerta.DUENO_DEL_DISPOSITIVO) || "", aMedias: disco.getItem(puerta.CAMBIO_EN_CURSO) !== null };
    }
    function volver() {
      const guardado = ventana.sessionStorage;
      const [antes = 0, desde = 0] = (guardado.getItem(VUELTAS) || "").split("|").map(Number);
      const seguida = Date.now() - desde < SEGUIDAS;
      const vueltas = (seguida && antes || 0) + 1;
      if (vueltas > MAX_VUELTAS) { guardado.removeItem(VUELTAS); ver("fallo"); return; } // la app la devuelve una y otra vez: mejor parar y decirlo
      guardado.setItem(VUELTAS, `${vueltas}|${Date.now()}`);
      ir(destino);
    }

    async function comprobar() {
      const esta = ++ronda, seguimos = () => esta === ronda;
      try {
        for (let vez = 0; vez < OCUPADO; vez += 1) {
          const disco = ventana.localStorage, a = puerta.usuarioGuardado(disco, proyecto);
          const { segun, propias, dueno, aMedias } = loQueHay();
          const sinAcreditar = !dueno && !aMedias && !segun && propias;
          if (!a) return ver(sinAcreditar && !espacioNuevo ? "desconocidos" : "entrar");
          if (sinAcreditar && !espacioNuevo) return ver("desconocidos");
          ver("cambiando");
          const { estadoSesion } = await validar.renovar(a);
          if (!seguimos()) return undefined;
          if (estadoSesion === "rechazada") return ver("rechazada");
          let respuesta = "";
          const consultar = Object.assign(async () => { const dicho = await validar(); respuesta = dicho.estadoSesion; return dicho; }, { sinRed: validar.sinRed });
          // Sin dueño y sin nada guardado es un dispositivo nuevo: no hay nada que preguntar.
          const fin = await ventana.FinanceTransicionCuenta.transitar({ ventana, proyecto, a, validar: consultar, segun: dueno || aMedias ? "" : segun, espacioNuevo: espacioNuevo || !propias });
          if (!seguimos()) return undefined;
          if (fin.pasa) return volver();
          if (fin.motivo !== "ocupado") {
            // Con el servidor averiado no se sabe si la cuenta tiene datos: ni «primera vez» ni «datos antiguos».
            if (respuesta === "no-disponible" && ["otra-cuenta", "sin-dueno"].includes(fin.motivo)) return ver("fallo");
            const cual = pantallaDe(fin.motivo, respuesta === "sin-red" || ventana.navigator.onLine === false);
            if (cual) return ver(cual);
          }
          await new Promise((seguir) => { ventana.setTimeout(seguir, espera); });
          if (!seguimos()) return undefined;
        }
      } catch { /* sin almacenamiento o algo que no se esperaba */ }
      return seguimos() ? ver("fallo") : undefined;
    }

    const decir = (form, texto, error = true) => {
      const aviso = form.querySelector(".error");
      aviso.textContent = texto; aviso.hidden = !texto;
      form.querySelectorAll("input").forEach((campo) => campo.setAttribute("aria-invalid", String(Boolean(texto) && error)));
    };
    /** Una acción a la vez, por mucho que se pulse. */
    async function hacer(boton, tarea) {
      if (ocupada) return;
      ocupada = true; boton.setAttribute("aria-busy", "true");
      try { await tarea(); } finally { ocupada = false; boton.removeAttribute("aria-busy"); }
    }
    async function entrar(form) {
      const { email, clave: contrasena } = form.elements;
      if (!email.value.trim() || !contrasena.value) { decir(form, TEXTO.falta); (email.value.trim() ? contrasena : email).focus(); return; }
      decir(form, "");
      let data, error;
      try { ({ data, error } = await cliente.auth.signInWithPassword({ email: email.value.trim(), password: contrasena.value })); } catch (causa) { error = causa; }
      const sesion = data?.session;
      if (error || !sesion?.user?.id || !sesion.access_token || !sesion.refresh_token) { decir(form, porque(error)); contrasena.focus(); return; }
      // Se guarda como lo hace el SDK. Las pestañas abiertas con otra cuenta se tapan al verlo.
      const texto = JSON.stringify(sesion);
      try {
        await ventana.navigator.locks.request(`lock:${clave}`, () => {
          ventana.localStorage.setItem(clave, texto);
          if (ventana.localStorage.getItem(clave) !== texto) throw new Error("No se ha guardado.");
        });
      } catch { decir(form, TEXTO.guardar); return; }
      contrasena.value = "";
      ventana.sessionStorage.removeItem(VUELTAS);
      await comprobar();
    }
    async function olvidada(form) {
      const { email } = form.elements;
      if (!email.value.trim()) { decir(form, TEXTO.faltaEmail); email.focus(); return; }
      decir(form, TEXTO.enviando, false);
      let error;
      try { ({ error } = await cliente.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: new URL("nueva-contrasena.html", ventana.location.href.split(/[?#]/)[0]).href })); } catch (causa) { error = causa; }
      decir(form, !error ? TEXTO.enviado : error.status === 429 ? TEXTO.esperaEnlace : TEXTO.falloEnlace, Boolean(error));
    }
    /** Quita la sesión de este dispositivo. Los datos se quedan donde están, tapados. */
    async function salir() {
      const texto = ventana.localStorage.getItem(clave);
      ventana.localStorage.removeItem(clave);
      espacioNuevo = false;
      ventana.sessionStorage.removeItem(VUELTAS);
      void comprobar();
      try { // y, si hay red, también en el servidor
        const { access_token, refresh_token } = JSON.parse(texto);
        const { error } = await cliente.auth.setSession({ access_token, refresh_token });
        if (!error) await cliente.auth.signOut({ scope: "local" });
      } catch { /* sin red caduca sola */ }
    }

    doc.querySelectorAll("form").forEach((form) => {
      form.addEventListener("submit", (evento) => { evento.preventDefault(); void hacer(form.querySelector("[type=submit]"), () => entrar(form)); });
    });
    const acciones = {
      olvidada: (boton) => olvidada(boton.closest("form")),
      reintentar: () => { ventana.sessionStorage.removeItem(VUELTAS); return comprobar(); },
      salir,
      // Las dos dejan apartado y sin asignar lo que no se sabe de quién es. La primera permite entrar con otra cuenta.
      "mi-cuenta": () => { espacioNuevo = true; ronda += 1; ver("entrar"); },
      "espacio-nuevo": () => { espacioNuevo = true; return comprobar(); },
    };
    doc.querySelectorAll("[data-accion]").forEach((boton) => boton.addEventListener("click", () => { void hacer(boton, () => acciones[boton.dataset.accion](boton)); }));
    // Otra pestaña ha entrado o salido, o se vuelve atrás desde la app.
    ventana.addEventListener("storage", (e) => { if (!ocupada && (e.key === clave || e.key === null)) void comprobar(); });
    ventana.addEventListener("pageshow", (e) => { if (e.persisted) void comprobar(); });
    return comprobar();
  }

  return { arrancar, pantallaDe, porque, TEXTO };
});
