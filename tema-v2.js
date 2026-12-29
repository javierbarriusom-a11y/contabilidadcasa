// Rediseño (docs/rediseno/ESTADO.md): guarda la elección de tema. Desde el 19/12/2026 Tabler es el de por defecto (#854); v2 y el
// clásico siguen disponibles y se recuerdan en este dispositivo.
//
// El script en línea de <head> (index.html) solo lee la preferencia y la URL para pintar ya con el tema correcto (mismo criterio que T7).
// Este, diferido, es el único que escribe «tema-preferencia»:
//   ?tema=clasico → recuerda el clásico en este navegador
//   ?tema=v2      → recuerda v2 (antes de Tabler se borraba la preferencia; ahora v2 ya no es el de por defecto)
//   ?tema=tabler  → olvida la elección y vuelve al de por defecto (Tabler)
// El selector «Diseño de la app» de Ajustes recarga con ese parámetro, así que pasa por aquí.
// También guarda «tabler-variante», el piloto marino/coral de Tabler (F0, D1 del 19/12/2026):
//   ?variante=marino → lo recuerda en este dispositivo · ?variante=0 → lo olvida. La casilla de Ajustes («Diseño de la app») recarga con ellos.
(function exposeTemaApp(root) {
  const TEMAS = ["tabler", "v2", "clasico"];
  function guardar(tema) {
    try {
      if (tema === "tabler") window.localStorage.removeItem("tema-preferencia");
      else if (tema === "v2" || tema === "clasico") window.localStorage.setItem("tema-preferencia", tema);
    } catch {
      // Sin almacenamiento (navegación privada, bloqueos): la elección dura solo esta visita.
    }
  }
  function actual(doc = root.document) {
    const html = doc?.documentElement;
    if (!html || html.dataset.tema !== "v2") return "clasico";
    return html.dataset.tabler === "1" ? "tabler" : "v2";
  }
  /** La misma página con ?tema=… y en Ajustes, para recargar con el tema elegido. */
  function urlTema(href, tema) {
    const url = new URL(href);
    url.searchParams.set("tema", TEMAS.includes(tema) ? tema : "tabler");
    url.hash = "ajustes";
    return url.toString();
  }
  /** La misma página con ?variante=marino o ?variante=0 y en Ajustes: activa o quita el piloto marino/coral (F0). */
  function urlVariante(href, activo) {
    const url = new URL(href);
    url.searchParams.set("variante", activo ? "marino" : "0");
    url.hash = "ajustes";
    return url.toString();
  }
  const NOMBRES = { tabler: "Tabler", v2: "diseño v2", clasico: "el de siempre" };
  function pintarSelector(doc = root.document) {
    const caja = doc?.getElementById("temaAppSelector");
    if (!caja) return;
    const elegido = actual(doc);
    caja.querySelectorAll('input[name="temaApp"]').forEach((input) => { input.checked = input.value === elegido; });
    const pliegue = caja.closest("details");
    const resumen = pliegue?.querySelector("[data-tema-app-actual]");
    if (resumen) resumen.textContent = `: ${NOMBRES[elegido] || NOMBRES.tabler}`;
    // Tras elegir, la página vuelve con ?tema=…#ajustes: el desplegable se abre para que se vea lo elegido.
    const params = new URLSearchParams(root.location?.search || "");
    if (pliegue && (TEMAS.includes(params.get("tema")) || params.has("variante"))) pliegue.open = true;
    const marea = doc.getElementById("temaAppMarea");
    if (marea) {
      marea.checked = doc.documentElement.dataset.marea === "hoy";
      marea.disabled = elegido !== "tabler";
      marea.addEventListener("change", () => {
        const url = new URL(root.location.href);
        url.searchParams.set("variante", marea.checked ? "marea" : "marino");
        root.location.href = url.href;
      });
    }
    const piloto = doc.getElementById("temaAppVariante");
    if (piloto) {
      piloto.checked = doc.documentElement.dataset.variante === "marino";
      piloto.disabled = elegido !== "tabler";
      const nota = doc.getElementById("temaAppVarianteNota");
      if (nota) nota.textContent = elegido === "tabler"
        ? "Prueba de colores sobre Tabler; las cifras no cambian. Desmárcalo para volver."
        : "Solo se ve con Tabler: elige Tabler arriba para probarlo.";
      if (!piloto.dataset.listo) {
        piloto.dataset.listo = "1";
        piloto.addEventListener("change", () => root.location.assign(urlVariante(root.location.href, piloto.checked)));
      }
    }
    if (caja.dataset.listo) return;
    caja.dataset.listo = "1";
    caja.addEventListener("change", (event) => {
      const input = event.target.closest('input[name="temaApp"]');
      if (!input || input.value === actual(doc)) return;
      root.location.assign(urlTema(root.location.href, input.value));
    });
  }
  const pedido = new URLSearchParams(root.location?.search || "").get("tema");
  if (TEMAS.includes(pedido)) guardar(pedido);
  const variante = new URLSearchParams(root.location?.search || "").get("variante");
  try {
    if (variante === "marea") window.localStorage.setItem("tabler-variante", "marea");
    if (variante === "marino") window.localStorage.setItem("tabler-variante", "marino");
    if (variante === "0") window.localStorage.removeItem("tabler-variante");
  } catch {
    // Sin almacenamiento: la variante dura solo esta visita (el <head> la lee de la URL).
  }
  root.FinanceTemaApp = { TEMAS, guardar, actual, urlTema, urlVariante, pintarSelector };
  if (root.document?.readyState === "loading") root.document.addEventListener("DOMContentLoaded", () => pintarSelector());
  else pintarSelector();
})(globalThis);
