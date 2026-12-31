"use strict";
// Adaptador de demostración. Solo delega en controles disponibles de la vista activa.
module.exports = function conectarDestinos(barra, home) {
  const importar = barra.querySelector('[data-go="Importar"]');
  if (!importar) throw new Error("Falta Importar");
  // La aplicación controla esta ruta mediante delegación en data-home-nav.
  const entrada = document.createElement("button");
  entrada.type = "button";
  entrada.className = importar.className;
  entrada.textContent = importar.textContent;
  entrada.dataset.homeNav = "datos-importar";
  entrada.dataset.destino = "Importar";
  importar.replaceWith(entrada);
  const rutas = {
    Control:"#abrirControl", Agenda:"#hoyV2 [data-plan-agenda-ver]",
    Permitir:"#hoyV2 [data-permitir-abrir]", gasto:"#hoyV2 [data-hoy-v2-expense]",
    detalle:"#hoyV2 [data-hoy-v2-detail][aria-expanded]"
  };
  for (const [nombre, selector] of Object.entries(rutas)) {
    const enlace = barra.querySelector(nombre==="gasto" ? "[data-a=gasto]" :
      nombre==="detalle" ? "[data-mx='0']" : 'a[data-go="'+nombre+'"]');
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
    const reflejar = () => {
      if (nombre !== "detalle") return;
      const fuente = origen();
      if (!fuente) return;
      boton.setAttribute("aria-expanded",fuente.getAttribute("aria-expanded"));
      boton.textContent = fuente.textContent;
    };
    reflejar();
    boton.onclick = () => {
      const activo = origen();
      if (activo) { activo.click(); reflejar(); }
      else boton.disabled = true;
    };
    enlace.replaceWith(boton);
  }
};
