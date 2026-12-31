"use strict";
// Adaptador de demostración. Solo delega en controles disponibles de la vista activa.
module.exports = function conectarDestinos(barra, home) {
  const rutas = {Control:"#abrirControl", Agenda:"#hoyV2 [data-plan-agenda-ver]"};
  for (const [nombre, selector] of Object.entries(rutas)) {
    const enlace = barra.querySelector('a[data-go="'+nombre+'"]');
    if (!enlace) throw new Error("Falta acceso "+nombre);
    const origen = () => {
      const b = home.querySelector(selector);
      return b?.matches("button:enabled") && !b.closest('[hidden],[inert],[aria-disabled=true]') &&
        b.getClientRects().length && getComputedStyle(b).visibility==="visible" ? b : null;
    };
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = enlace.className;
    boton.textContent = enlace.textContent;
    boton.dataset.destino = nombre;
    boton.disabled = !origen();
    boton.onclick = () => {
      const activo = origen();
      if (activo) activo.click();
      else boton.disabled = true;
    };
    enlace.replaceWith(boton);
  }
};
