// La puerta de cuenta para `debt-roadmap.html` (docs/CUENTAS_APARTADAS_DISENO_2026-12-27.md, #975). SIN CONECTAR: la usa la versión que genera `condicionarDeuda`, que aún no se publica.
// La página llega con su contenido como texto, sin ejecutar nada ni leer datos. Dentro de la app espera a que la app diga que sí; abierta sola, valida la cuenta como ella.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else api.arrancar(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PIEZAS = ["vendor/supabase-js-2.117.2.umd.js", "supabase-config.js", "puerta-cuenta.js", "cuenta-apartada.js", "transicion-cuenta.js", "validar-cuenta.js", "inicio-cuenta.js"];

  /** Pone el contenido y ejecuta sus guiones en orden, comprobando antes de cada uno que sigue permitido. */
  async function montar(ventana, comprobar) {
    const doc = ventana.document;
    const plantilla = doc.createElement("template");
    plantilla.innerHTML = JSON.parse(doc.getElementById("cuerpoRetenido").textContent);
    const guiones = [...plantilla.content.querySelectorAll("script")];
    const textos = await Promise.all(guiones.map(async (uno) => {
      const src = uno.getAttribute("src");
      if (!src) return uno.textContent;
      const respuesta = await ventana.fetch(src, { mode: "same-origin", redirect: "error" });
      if (!respuesta.ok || !/javascript/i.test(respuesta.headers.get("content-type"))) throw new Error("Guion no disponible");
      return respuesta.text();
    }));
    comprobar();
    doc.body.replaceChildren(plantilla.content);
    [...doc.body.querySelectorAll("script")].forEach((uno, i) => {
      comprobar();
      const nuevo = doc.createElement("script");
      nuevo.textContent = textos[i];
      uno.replaceWith(nuevo);
    });
  }

  /** `FINANZAS_CASA_PERMITE` la pone la app cuando su puerta abre. Si aún no está, se espera: el simulador puede cargar antes. */
  function dentroDeLaApp(ventana, cada) {
    const permite = () => { try { return ventana.parent.FINANZAS_CASA_PERMITE?.() === true; } catch { return false; } };
    const comprobar = () => { if (!permite()) throw new Error("La app no lo permite"); };
    const mirar = () => { if (permite()) montar(ventana, comprobar).catch(() => ventana.document.body.replaceChildren()); else ventana.setTimeout(mirar, cada); };
    mirar();
  }

  async function sola(ventana) {
    const doc = ventana.document;
    doc.documentElement.hidden = true;
    const salir = () => ventana.location.replace(`cambio-cuenta.html?a=deuda${ventana.location.hash}`);
    try {
      for (const src of PIEZAS) await new Promise((ok, mal) => {
        const guion = doc.createElement("script");
        guion.src = src; guion.onload = ok; guion.onerror = mal;
        doc.head.appendChild(guion);
      });
      const proyecto = new URL(ventana.SUPABASE_CONFIG.url).hostname.split(".")[0];
      const a = ventana.FinancePuertaCuenta.usuarioGuardado(ventana.localStorage, proyecto);
      if (!a) { salir(); return; }
      await ventana.FinanceInicioCuenta.crear({ ventana, proyecto, a, validar: ventana.FinanceValidarCuenta.crear(proyecto),
        montar: (comprobar) => montar(ventana, comprobar), bloquear: salir }).iniciar();
    } catch { salir(); }
  }

  const arrancar = (ventana, { cada = 200 } = {}) => (ventana.parent === ventana ? sola(ventana) : dentroDeLaApp(ventana, cada));
  return { arrancar };
});
