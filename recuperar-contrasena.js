// Pedir el enlace para cambiar la contraseña (aprobado por el propietario el 28/12/2026). El enlace abre `nueva-contrasena.html`, una página aparte: ni entra en la app
// ni toca la sesión ni los datos de este dispositivo. Script de pantalla: lee `supabaseClient` (app.js) al pulsar.
// La respuesta tiene su sitio, `#syncRespuesta`: en la línea de sincronización la borraría el siguiente guardado.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root?.document) api.enlazar(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TEXTO = {
    falta: "Escribe tu email y vuelve a pulsar «He olvidado la contraseña».",
    enviando: "Enviando el enlace…",
    enviado: "Si hay una cuenta con ese email, recibirás un enlace para cambiar la contraseña. Mira también en Spam.", // sin decir si la cuenta existe
    espera: "Espera un minuto antes de pedir otro enlace.",
    fallo: "No se ha podido enviar el enlace. Comprueba la conexión y vuelve a intentarlo.",
  };
  const pagina = (href) => new URL("nueva-contrasena.html", href.split(/[?#]/)[0]).href;

  /** @returns {Promise<string>} qué decir */
  async function pedir(cliente, email, href) {
    if (!email) return TEXTO.falta;
    try {
      const { error } = await cliente.auth.resetPasswordForEmail(email, { redirectTo: pagina(href) });
      if (!error) return TEXTO.enviado;
      return error.status === 429 ? TEXTO.espera : TEXTO.fallo;
    } catch { return TEXTO.fallo; }
  }

  function enlazar(root) {
    const boton = root.document.getElementById("syncOlvidada"), campo = root.document.getElementById("syncEmail"), respuesta = root.document.getElementById("syncRespuesta");
    boton?.addEventListener("click", async () => {
      if (boton.getAttribute("aria-busy") === "true" || typeof supabaseClient === "undefined" || !supabaseClient) return;
      const email = campo.value.trim();
      boton.setAttribute("aria-busy", "true");
      if (email) respuesta.textContent = TEXTO.enviando;
      const que = await pedir(supabaseClient, email, root.location.href);
      boton.removeAttribute("aria-busy");
      respuesta.textContent = que;
      if (!email) campo.focus();
    });
  }

  return { pedir, pagina, enlazar, TEXTO };
});
