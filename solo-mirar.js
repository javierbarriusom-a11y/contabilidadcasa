/**
 * solo-mirar.js
 *
 * N103 · «Solo mirar»: un candado de escritura para este dispositivo (8/12/2026, «continua» del hogar tras N97-N106). Convierte la
 * condición (3) de A3 («mirar, no tocar», `docs/APP_CERRADA_D-N74.md`) en un mecanismo: con el candado puesto, **nada de lo que se toque
 * se guarda ni se sincroniza**. Se pone y se quita en Ajustes (solo con `?v3=1` mientras dure la bandera, D-N87); **una vez puesto, manda
 * siempre**, con bandera o sin ella, hasta que se quita con su PIN.
 *
 * No toca app.js (está a una línea de su techo, ARQ-4). Bloquea en los tres sitios por donde sale un dato, para cualquier pantalla:
 *   1. `localStorage` (setItem, removeItem, clear): lo que la app guarda en el dispositivo. Se deja pasar solo la clave del candado y
 *      las preferencias de aspecto (tema y modo claro/oscuro), que no son datos del hogar.
 *   2. IndexedDB (put, add, delete, clear de un almacén): la bandeja persistente de sincronización (durable-outbox.js) y P2. Así un
 *      cambio hecho con el candado tampoco queda esperando para subirse cuando se quite.
 *   3. `fetch` de escritura (POST, PUT, PATCH, DELETE) a la nube del hogar (Supabase), salvo la autenticación: la sesión se renueva igual.
 * Además, en la pantalla: no se puede escribir en ningún campo ni marcar casillas o elegir en listas, y una franja arriba lo dice.
 *
 * **Lo que NO es:** seguridad. El PIN evita un toque sin querer, no a alguien que quiera saltárselo (está en este dispositivo, en claro).
 * Lo que se cambie en memoria antes de que salte el bloqueo se pierde al recargar: no llega a ningún sitio.
 */
(function exposeSoloMirar(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceSoloMirar = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createSoloMirar(root) {
  "use strict";

  const CLAVE = "solo-mirar";
  const PERMITIDAS = new Set([CLAVE, "tema-preferencia", "theme-preference"]);
  const ESCRITURA = new Set(["POST", "PUT", "PATCH", "DELETE"]);
  let original = null; // los métodos sin envolver, para que el propio candado pueda guardar su estado

  function leerEstado(storage) {
    try {
      const raw = (original?.getItem || root.Storage?.prototype?.getItem)?.call(storage, CLAVE);
      const v = raw ? JSON.parse(raw) : null;
      return v && v.activo === true && /^\d{4}$/.test(String(v.pin || "")) ? v : null;
    } catch {
      return null;
    }
  }

  function local() {
    try {
      return root.localStorage || null;
    } catch {
      return null;
    }
  }

  function activo() {
    const ls = local();
    return Boolean(ls && leerEstado(ls));
  }

  /** ¿Se deja pasar esta escritura? Pura: se prueba sin navegador. */
  function permiteClave(clave) {
    return PERMITIDAS.has(String(clave));
  }

  function permitePeticion(url, metodo, nube) {
    const m = String(metodo || "GET").toUpperCase();
    if (!ESCRITURA.has(m)) return true;
    const u = String(url || "");
    if (!nube || !u.startsWith(nube)) return true;
    return /\/auth\/v1\//.test(u);
  }

  // 8/12 (arreglo): anotar el bloqueo en la salud de la app escribe en localStorage, que vuelve a bloquear y a anotar: sin esta guarda,
  // cada escritura de la app recursaba hasta agotar la pila y abrir la app con el candado tardaba 10-15 s (en el CI, más que la prueba).
  let anotando = false;
  function bloqueado(que) {
    if (!anotando) {
      anotando = true;
      try {
        root.FinanceE18Health?.record?.(`solo-mirar-${que}`);
      } catch {
        /* sin registro */
      } finally {
        anotando = false;
      }
    }
    return new (root.DOMException || Error)("Solo mirar: este dispositivo no guarda cambios.", "NotAllowedError");
  }

  function poner(pin) {
    if (!/^\d{4}$/.test(String(pin || ""))) return false;
    const ls = local();
    if (!ls) return false;
    (original?.setItem || root.Storage.prototype.setItem).call(ls, CLAVE, JSON.stringify({ activo: true, pin: String(pin), desde: new Date().toISOString() }));
    return true;
  }

  function quitar(pin) {
    const ls = local();
    const estado = ls && leerEstado(ls);
    if (!estado) return true;
    if (String(pin) !== estado.pin) return false;
    (original?.removeItem || root.Storage.prototype.removeItem).call(ls, CLAVE);
    return true;
  }

  function envolverAlmacenamiento() {
    const proto = root.Storage?.prototype;
    if (!proto || proto.__soloMirar) return;
    original = { getItem: proto.getItem, setItem: proto.setItem, removeItem: proto.removeItem, clear: proto.clear };
    const esLocal = (s) => s === local();
    proto.setItem = function setItemSoloMirar(clave, valor) {
      if (esLocal(this) && activo() && !permiteClave(clave)) throw bloqueado("local");
      return original.setItem.call(this, clave, valor);
    };
    proto.removeItem = function removeItemSoloMirar(clave) {
      if (esLocal(this) && activo() && !permiteClave(clave)) throw bloqueado("local");
      return original.removeItem.call(this, clave);
    };
    proto.clear = function clearSoloMirar() {
      if (esLocal(this) && activo()) throw bloqueado("local");
      return original.clear.call(this);
    };
    proto.__soloMirar = true;
  }

  function envolverIndexedDB() {
    const proto = root.IDBObjectStore?.prototype;
    if (!proto || proto.__soloMirar) return;
    ["put", "add", "delete", "clear"].forEach((nombre) => {
      const antes = proto[nombre];
      if (typeof antes !== "function") return;
      proto[nombre] = function idbSoloMirar(...args) {
        if (activo()) throw bloqueado("idb");
        return antes.apply(this, args);
      };
    });
    proto.__soloMirar = true;
  }

  function envolverFetch() {
    const antes = root.fetch;
    if (typeof antes !== "function" || antes.__soloMirar) return;
    const envuelto = function fetchSoloMirar(entrada, opciones) {
      if (activo()) {
        const url = typeof entrada === "string" ? entrada : entrada?.url || String(entrada || "");
        const metodo = opciones?.method || (typeof entrada === "object" && entrada?.method) || "GET";
        const nube = root.SUPABASE_CONFIG?.url || root.supabaseConfig?.url || "https://txlpeozcnpfzscotxhzu.supabase.co";
        if (!permitePeticion(url, metodo, nube)) return Promise.reject(bloqueado("nube"));
      }
      return antes.call(this, entrada, opciones);
    };
    envuelto.__soloMirar = true;
    root.fetch = envuelto;
  }

  // ---- En la pantalla --------------------------------------------------------------------------------------------------------------

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  function franjaHtml() {
    return `<p class="solo-mirar-texto"><svg class="solo-mirar-icono" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg> <span><strong>Solo mirar.</strong> En este dispositivo no se guarda nada de lo que toquéis.</span></p><form class="solo-mirar-quitar" data-solo-mirar-quitar><label for="soloMirarPinQuitar">PIN para quitarlo</label><input id="soloMirarPinQuitar" inputmode="numeric" autocomplete="off" maxlength="4" data-solo-mirar-pin /><button type="submit" class="e19-btn e19-btn-secondary">Quitar</button><span class="solo-mirar-error" role="alert"></span></form>`;
  }

  function tarjetaHtml() {
    return `<h3 class="escenario-motor-panel-title">Solo mirar en este dispositivo</h3><p>Para enseñar la app sin riesgo: con el candado puesto, nada de lo que se toque se guarda ni se sube a la nube. Se quita con un PIN de 4 cifras. Evita un toque sin querer; no es una contraseña.</p><form class="solo-mirar-poner" data-solo-mirar-poner><label for="soloMirarPinPoner">PIN de 4 cifras</label><input id="soloMirarPinPoner" inputmode="numeric" autocomplete="off" maxlength="4" /><button type="submit" class="e19-btn e19-btn-primary">Poner «Solo mirar»</button><span class="solo-mirar-error" role="alert"></span></form>`;
  }

  function esCampoDeLaApp(el) {
    return Boolean(el?.closest?.("input, textarea, select, [contenteditable='true']")) && !el.closest("[data-solo-mirar-quitar]");
  }

  function pintar(doc) {
    const html = doc.documentElement;
    const on = activo();
    html.toggleAttribute("data-solo-mirar", on);
    let franja = doc.getElementById("soloMirarFranja");
    if (on && !franja && doc.body) {
      franja = doc.createElement("div");
      franja.id = "soloMirarFranja";
      franja.className = "solo-mirar-franja";
      franja.setAttribute("role", "region");
      franja.setAttribute("aria-label", "Solo mirar");
      franja.innerHTML = franjaHtml();
      (doc.getElementById("mainContent") || doc.body).prepend(franja);
    } else if (!on && franja) {
      franja.remove();
    }
    const v3 = html.dataset.v3 === "1" && html.dataset.tema === "v2";
    const grupo = doc.getElementById("ajustes-hogar");
    let tarjeta = doc.getElementById("soloMirarCard");
    if (v3 && !on && grupo && !tarjeta) {
      tarjeta = doc.createElement("article");
      tarjeta.id = "soloMirarCard";
      tarjeta.className = "e19-card solo-mirar-card";
      tarjeta.innerHTML = tarjetaHtml();
      const titulo = grupo.querySelector("h2, h3");
      if (titulo?.nextSibling) titulo.after(tarjeta);
      else grupo.prepend(tarjeta);
    } else if ((!v3 || on) && tarjeta) {
      tarjeta.remove();
    }
  }

  function iniciarPantalla(doc = root.document) {
    if (!doc || doc.__soloMirar) return;
    doc.__soloMirar = true;
    pintar(doc);
    const parar = (event) => {
      if (!activo() || !esCampoDeLaApp(event.target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    doc.addEventListener("beforeinput", parar, true);
    doc.addEventListener("paste", parar, true);
    doc.addEventListener("drop", parar, true);
    doc.addEventListener("click", (event) => {
      if (activo() && event.target?.closest?.("input[type='checkbox'], input[type='radio']") && esCampoDeLaApp(event.target)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    doc.addEventListener("keydown", (event) => {
      if (activo() && event.target?.closest?.("select") && esCampoDeLaApp(event.target) && event.key !== "Tab") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    doc.addEventListener("mousedown", (event) => {
      if (activo() && event.target?.closest?.("select") && esCampoDeLaApp(event.target)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    doc.addEventListener("submit", (event) => {
      const poner_ = event.target?.closest?.("[data-solo-mirar-poner]");
      const quitar_ = event.target?.closest?.("[data-solo-mirar-quitar]");
      if (!poner_ && !quitar_) {
        if (activo()) { event.preventDefault(); event.stopImmediatePropagation(); }
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      const form = poner_ || quitar_;
      const pin = form.querySelector("input")?.value || "";
      const error = form.querySelector(".solo-mirar-error");
      const ok = poner_ ? poner(pin) : quitar(pin);
      if (!ok) {
        if (error) error.textContent = poner_ ? "Escribe 4 cifras." : "Ese no es el PIN.";
        return;
      }
      root.location?.reload?.();
    }, true);
    const vigia = () => pintar(doc);
    root.addEventListener?.("hashchange", vigia);
    if (typeof root.MutationObserver === "function" && doc.getElementById("ajustes")) {
      new root.MutationObserver(vigia).observe(doc.getElementById("ajustes"), { attributes: true, attributeFilter: ["hidden"] });
    }
  }

  // Los envoltorios, ya: antes de que app.js (también con defer, detrás) guarde nada. **Solo si el candado está puesto al cargar**:
  // ponerlo y quitarlo recargan la página, así que sin candado no se envuelve nada y la app corre exactamente como siempre.
  if (root && root.document && typeof module === "undefined") {
    if (activo()) {
      envolverAlmacenamiento();
      envolverIndexedDB();
      envolverFetch();
    }
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", () => iniciarPantalla(root.document), { once: true });
    else iniciarPantalla(root.document);
  }

  return { CLAVE, activo, poner, quitar, permiteClave, permitePeticion, esc };
});
