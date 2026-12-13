/**
 * ajustes-buscador.js
 *
 * N102 (8/12/2026, «continua» del hogar; solo con ?v3=1, D-N87): el buscador «Buscar o hacer…» (⌘K) encuentra también las tarjetas de
 * Ajustes. Con R5 se ve una sola área a la vez, así que «tae», «reserva», «nombres» o «exportar» exigían saber en qué área vive cada cosa.
 *
 * No toca app.js (está en su techo, ARQ-4): cuando el lanzador pinta sus resultados (#e17LauncherResults), este archivo añade debajo un
 * bloque «En Ajustes» con las tarjetas que casan, cada una con su área («Cuentas y reserva › Hogar y cuentas»). El botón lleva
 * `data-e17-target="ajustes"`, así que cerrar el diálogo y navegar lo hace el lanzador de siempre; después, aquí, se cambia al área de la
 * tarjeta (lo hace ajustes-areas.js al desplazarse), se abre si está plegada y se enfoca su primer campo.
 *
 * Solo lee el DOM de Ajustes: el índice son el titular de cada tarjeta, el de su grupo, su primera nota y las etiquetas de sus campos.
 * Nunca el contenido de tablas (ahí hay conceptos y nombres del hogar, que ya busca N44 en Movimientos).
 */
(function exposeAjustesBuscador(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceAjustesBuscador = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createAjustesBuscador(root) {
  "use strict";

  const MAXIMO = 6;

  function normalizar(texto) {
    return String(texto || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function limpio(texto) {
    return String(texto || "").replace(/^[●○•\s]+/, "").replace(/\s+/g, " ").trim();
  }

  // Puro: entradas {titulo, grupo, area, texto} → las que contienen todas las palabras de la consulta, las de titular primero.
  function buscar(indice, consulta, maximo = MAXIMO) {
    const palabras = normalizar(consulta).split(" ").filter((p) => p.length >= 2);
    if (!palabras.length) return [];
    return (indice || [])
      .map((entrada, posicion) => {
        const titulo = normalizar(entrada.titulo);
        const grupo = normalizar(entrada.grupo); // el área no: «Cuentas y reserva» casaría con media app
        const resto = normalizar(entrada.texto);
        let puntos = 0;
        for (const palabra of palabras) {
          if (titulo.includes(palabra)) puntos += titulo.startsWith(palabra) || titulo.includes(` ${palabra}`) ? 4 : 3;
          else if (grupo.includes(palabra)) puntos += 2;
          else if (resto.includes(palabra)) puntos += 1;
          else return null;
        }
        return { entrada, puntos, posicion };
      })
      .filter(Boolean)
      .sort((a, b) => b.puntos - a.puntos || a.posicion - b.posicion)
      .slice(0, maximo)
      .map((r) => r.entrada);
  }

  function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  // El índice se lee del DOM cada vez (37 tarjetas, < 5 ms): así sale lo que la bandera o un flujo enseñe en ese momento.
  function indexar(doc) {
    const nombresArea = {};
    doc.querySelectorAll("[data-ajustes-area-tab]").forEach((tab) => { nombresArea[tab.dataset.ajustesAreaTab] = limpio(tab.textContent); });
    const indice = [];
    doc.querySelectorAll("#ajustes .e19-ajustes-group[data-ajustes-area]").forEach((grupo) => {
      if (grupo.hidden) return;
      const grupoTitulo = limpio(grupo.querySelector(".e19-ajustes-group-title")?.textContent);
      const area = nombresArea[grupo.dataset.ajustesArea] || "";
      [...grupo.querySelectorAll(".e19-card, .e19-medicion-item, details")]
        .filter((tarjeta) => {
          // Ajustes entera puede estar escondida (se busca desde otra pantalla); lo que cuenta es lo escondido dentro del grupo.
          // Tanda B (14/12/2026): el desplegable del grupo (`.ajustes-pliegue`) es transparente: se indexan las fichas de dentro, no él.
          const escondida = tarjeta.closest("[hidden]");
          return !tarjeta.matches(".ajustes-pliegue") && !tarjeta.parentElement?.closest(".e19-card:not(.ajustes-pliegue), .e19-medicion-item, details:not(.ajustes-pliegue)") && !(escondida && grupo.contains(escondida));
        })
        .forEach((tarjeta) => {
          const cabeza = tarjeta.matches("details") ? tarjeta.querySelector(":scope > summary") : tarjeta.querySelector("h2, h3, h4, summary");
          const titulo = limpio(cabeza?.textContent);
          if (!titulo) return;
          const nota = limpio(tarjeta.querySelector("p")?.textContent).slice(0, 240);
          const etiquetas = [...tarjeta.querySelectorAll("label > span, legend")].map((e) => limpio(e.textContent)).join(" ");
          indice.push({ titulo, grupo: grupoTitulo, area, texto: `${nota} ${etiquetas}`, el: tarjeta });
        });
    });
    return indice;
  }

  function bandera(doc) {
    const d = doc.documentElement?.dataset || {};
    return d.v3 === "1" && d.tema === "v2";
  }

  let ultimo = [];

  function html(resultados, consulta) {
    if (!resultados.length) return "";
    const botones = resultados
      .map((r, i) => `<button type="button" data-e17-target="ajustes" data-ajb="${i}"><strong>${esc(r.titulo)}</strong><span>${esc([r.area, r.grupo].filter(Boolean).join(" › "))}</span></button>`)
      .join("");
    return `<div class="ajb-grupo" role="group" aria-label="En Ajustes, ${resultados.length} con «${esc(consulta)}»"><p class="ajb-titulo">En Ajustes</p>${botones}</div>`;
  }

  function pintar(doc) {
    const caja = doc.getElementById("e17LauncherResults");
    if (!caja) return;
    caja.querySelector(".ajb-grupo")?.remove();
    if (!bandera(doc)) return;
    const consulta = doc.getElementById("e17LauncherSearch")?.value || "";
    ultimo = buscar(indexar(doc), consulta);
    if (!ultimo.length) return;
    // Si el lanzador no encontró nada, su «No encuentro esa tarea…» sobra: lo dice el bloque de Ajustes.
    const vacio = [...caja.children].find((el) => el.tagName === "P" && /^No encuentro esa tarea/.test(el.textContent || ""));
    vacio?.remove();
    caja.insertAdjacentHTML("beforeend", html(ultimo, consulta));
  }

  function llevar(doc, entrada) {
    const tarjeta = entrada?.el;
    if (!tarjeta?.isConnected) return;
    if (tarjeta.matches("details")) tarjeta.open = true;
    tarjeta.scrollIntoView({ block: "start" }); // ajustes-areas.js cambia antes al área de la tarjeta
    const campo = tarjeta.querySelector("input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])");
    (campo || tarjeta.querySelector("h2, h3, h4, summary"))?.focus?.({ preventScroll: true });
  }

  function iniciar(doc = root.document) {
    if (!doc || doc.__ajustesBuscador) return;
    doc.__ajustesBuscador = true;
    const caja = doc.getElementById("e17LauncherResults");
    if (!caja || typeof root.MutationObserver !== "function") return;
    // El lanzador reescribe la caja entera en cada tecla; al añadir nuestro bloque se deja de observar, para no volver a pintar por ello.
    const observador = new root.MutationObserver(() => {
      observador.disconnect();
      try {
        pintar(doc);
      } finally {
        observador.takeRecords();
        observador.observe(caja, { childList: true });
      }
    });
    observador.observe(caja, { childList: true });
    doc.addEventListener("click", (event) => {
      const boton = event.target?.closest?.("[data-ajb]");
      if (!boton) return;
      const entrada = ultimo[Number(boton.dataset.ajb)];
      // El lanzador ya cerró el diálogo y navegó (su escucha va antes); se espera a que Ajustes esté a la vista.
      root.setTimeout(() => llevar(doc, entrada), 60);
    });
  }

  if (root && root.document && typeof module === "undefined") {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", () => iniciar(root.document), { once: true });
    else iniciar(root.document);
  }

  return { MAXIMO, normalizar, buscar, html, indexar, pintar, iniciar };
});
