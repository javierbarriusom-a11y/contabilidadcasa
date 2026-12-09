/**
 * lista-espera.js
 *
 * N99 · Lista de espera de compras, la regla de los 30 días (8/12/2026, «sigue con todo lo que puedas sin mí»; solo con ?v3=1, D-N87).
 * «¿Me lo puedo permitir?» (UND-08) contesta en el momento del impulso, pero no ayuda a esperar ni vuelve a preguntar.
 *
 * En la hoja de «¿Me lo puedo permitir?», con un importe escrito: «¿Qué es?» y «Apuntarlo y decidir el …» (30 días después). Ese día, Hoy
 * enseña arriba una tarjeta: «Hace 30 días queríais el sofá (900 €)» con la respuesta de hoy (la misma frase y el mismo cálculo de la hoja)
 * y tres botones: «Lo compramos», «Esperar 30 días más» y «Ya no lo queremos». La lista en espera, plegada en la misma hoja, con «Quitar».
 *
 * Me aparto de la propuesta en lo mismo que UND-08 y por lo mismo: «Lo compramos» NO crea un gasto previsto en el plan (escribir en el plan
 * desde aquí se saltaría el «Qué ocurrirá», decisión 6): solo cierra la espera; el gasto llega con el extracto o se apunta en Plan. Y la
 * lista es de este dispositivo (que viaje en la copia y en la nube es tocar app.js); lo dice.
 */
(function exposeListaEspera(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceListaEspera = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createListaEspera(root) {
  "use strict";

  const CLAVE_ESPERA = "lista-espera";
  const DIAS = 30;
  const MAX = 50;

  function sumarDias(iso, dias) {
    const d = new Date(`${iso}T12:00:00`);
    d.setDate(d.getDate() + dias);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function hoyIso(fecha = new Date()) {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
  }

  // ---- Puro ----------------------------------------------------------------------------------------------------------------------------

  function limpiar(items) {
    return (Array.isArray(items) ? items : []).filter((i) => i && typeof i.id === "string" && typeof i.que === "string" && Number(i.importe) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(String(i.decidir || "")));
  }

  /** Apunta una compra. Error si falta el qué o el importe; nunca más de 50 en espera. */
  function apuntar(items, { que, importe, hoy, dias = DIAS, id }) {
    const texto = String(que || "").trim().slice(0, 60);
    const euros = Math.round(Number(importe) * 100) / 100;
    if (!texto) return { error: "Escribid qué es." };
    if (!(euros > 0)) return { error: "Escribid cuánto cuesta arriba." };
    const vivos = limpiar(items);
    if (vivos.filter((i) => i.estado === "esperando").length >= MAX) return { error: `Ya hay ${MAX} cosas esperando: decidid alguna antes.` };
    const nuevo = { id: id || `e${Date.now().toString(36)}`, que: texto, importe: euros, creado: hoy, decidir: sumarDias(hoy, dias), estado: "esperando" };
    return { items: [...vivos, nuevo], nuevo };
  }

  /** Las que toca decidir hoy (o antes y siguen esperando), la más antigua primero. */
  function vencidas(items, hoy) {
    return limpiar(items).filter((i) => i.estado === "esperando" && i.decidir <= hoy).sort((a, b) => (a.decidir < b.decidir ? -1 : 1));
  }

  function esperando(items) {
    return limpiar(items).filter((i) => i.estado === "esperando").sort((a, b) => (a.decidir < b.decidir ? -1 : 1));
  }

  /** «comprado» y «descartado» cierran; «esperar» aplaza 30 días desde hoy; «quitar» la borra sin más. */
  function resolver(items, id, accion, hoy) {
    const vivos = limpiar(items);
    if (accion === "quitar") return vivos.filter((i) => i.id !== id);
    return vivos.map((i) => {
      if (i.id !== id) return i;
      if (accion === "esperar") return { ...i, decidir: sumarDias(hoy, DIAS), aplazada: (i.aplazada || 0) + 1 };
      if (accion === "comprado" || accion === "descartado") return { ...i, estado: accion, cerrada: hoy };
      return i;
    });
  }

  function diasDesde(desde, hasta) {
    return Math.round((new Date(`${hasta}T12:00:00`) - new Date(`${desde}T12:00:00`)) / 864e5);
  }

  // ---- En la página --------------------------------------------------------------------------------------------------------------------

  function leer() {
    try {
      const datos = JSON.parse(root.localStorage?.getItem(CLAVE_ESPERA) || "null");
      return limpiar(datos?.items);
    } catch {
      return [];
    }
  }

  function guardar(items) {
    try {
      root.localStorage.setItem(CLAVE_ESPERA, JSON.stringify({ v: 1, items }));
      return true;
    } catch {
      return false; // «Solo mirar» o sin almacenamiento
    }
  }

  function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  const euros = (n) => (typeof root.money === "function" ? root.money(n, true) : `${n} €`);
  const fechaCorta = (iso) => (typeof root.hoyV2ShortDay === "function" ? root.hoyV2ShortDay(iso) : iso);

  function bandera(doc) {
    const d = doc?.documentElement?.dataset || {};
    return d.v3 === "1" && d.tema === "v2";
  }

  function bloqueHtml(items, hoy) {
    const lista = esperando(items);
    const filas = lista.map((i) => `<li><span>${esc(i.que)} · ${esc(euros(i.importe))} · decidir el ${esc(fechaCorta(i.decidir))}</span><button type="button" class="hoy-v2-link" data-espera="quitar" data-espera-id="${esc(i.id)}" aria-label="Quitar ${esc(i.que)} de la lista">Quitar</button></li>`).join("");
    return `<label class="month-picker espera-que"><span>¿Qué es? (para apuntarlo)</span><input type="text" id="esperaQue" maxlength="60" autocomplete="off" /></label>
      <button type="button" class="e19-btn e19-btn-secondary" data-espera-apuntar>Apuntarlo y decidir el ${esc(fechaCorta(sumarDias(hoy, DIAS)))}</button>
      <p class="e19-kpi-note" id="esperaEstado" role="status" aria-live="polite"></p>
      ${lista.length ? `<details class="espera-lista"><summary>En espera (${lista.length})</summary><ul>${filas}</ul></details>` : ""}
      <p class="e19-kpi-note">La regla de los 30 días: ese día, Hoy os lo vuelve a preguntar con la previsión de entonces. Se guarda en este dispositivo y no toca el plan.</p>`;
  }

  function pintarBloque(doc) {
    const dialogo = doc.getElementById("permitirDialog");
    if (!dialogo || !bandera(doc)) return;
    let bloque = doc.getElementById("esperaBloque");
    if (!bloque) {
      bloque = doc.createElement("div");
      bloque.id = "esperaBloque";
      bloque.className = "espera";
      (doc.getElementById("permitirGrafico") || dialogo.lastElementChild)?.after(bloque);
    }
    const que = doc.getElementById("esperaQue")?.value || "";
    bloque.innerHTML = bloqueHtml(leer(), hoyIso());
    const campo = doc.getElementById("esperaQue");
    if (campo) campo.value = que;
  }

  function veredicto(item, hoy) {
    try {
      const entrada = root.permitirEntrada();
      const r = root.FinanceMeLoPuedoPermitir.responder({ ...entrada, importe: item.importe, fecha: hoy });
      return root.permitirFraseHtml(r);
    } catch {
      return "Mirad «¿Me lo puedo permitir?» con la previsión de hoy.";
    }
  }

  function tarjetaHoyHtml(lista, hoy) {
    return lista.slice(0, 2).map((i) => {
      const hace = diasDesde(i.creado, hoy);
      return `<section class="hoy-v2-card espera-hoy" aria-label="Lista de espera: ${esc(i.que)}">
        <p class="hoy-v2-kicker">Lista de espera</p>
        <p class="espera-hoy-titulo">Hace ${hace} ${hace === 1 ? "día" : "días"} queríais <strong>${esc(i.que)}</strong> (${esc(euros(i.importe))}). ¿Sigue en pie?</p>
        <p class="espera-hoy-veredicto">${veredicto(i, hoy)}</p>
        <div class="espera-hoy-botones">
          <button type="button" class="e19-btn e19-btn-secondary" data-espera="comprado" data-espera-id="${esc(i.id)}">Lo compramos</button>
          <button type="button" class="e19-btn e19-btn-secondary" data-espera="esperar" data-espera-id="${esc(i.id)}">Esperar 30 días más</button>
          <button type="button" class="e19-btn e19-btn-secondary" data-espera="descartado" data-espera-id="${esc(i.id)}">Ya no lo queremos</button>
        </div>
      </section>`;
    }).join("");
  }

  function pintarHoy(doc) {
    const hoyBox = doc.getElementById("hoyV2");
    if (!hoyBox || !bandera(doc)) return;
    const lista = vencidas(leer(), hoyIso());
    let caja = doc.getElementById("esperaHoy");
    if (!lista.length) {
      caja?.remove();
      return;
    }
    if (!caja) {
      caja = doc.createElement("div");
      caja.id = "esperaHoy";
      hoyBox.prepend(caja);
    }
    caja.innerHTML = tarjetaHoyHtml(lista, hoyIso());
  }

  function iniciar(doc = root.document) {
    if (!doc || doc.__listaEspera || !bandera(doc)) return;
    doc.__listaEspera = true;
    const hoyBox = doc.getElementById("hoyV2");
    if (hoyBox && typeof root.MutationObserver === "function") {
      // Hoy se repinta entero: si se lleva la tarjeta, se vuelve a poner (sin observar lo que pone esta misma función).
      const obs = new root.MutationObserver(() => {
        if (doc.getElementById("esperaHoy") || !vencidas(leer(), hoyIso()).length) return;
        obs.disconnect();
        pintarHoy(doc);
        obs.takeRecords();
        obs.observe(hoyBox, { childList: true });
      });
      obs.observe(hoyBox, { childList: true });
    }
    pintarHoy(doc);
    const dialogo = doc.getElementById("permitirDialog");
    if (dialogo && typeof root.MutationObserver === "function") {
      new root.MutationObserver(() => {
        if (dialogo.open) pintarBloque(doc);
      }).observe(dialogo, { attributes: true, attributeFilter: ["open"] });
    }
    doc.addEventListener("click", (event) => {
      if (event.target?.closest?.("[data-espera-apuntar]")) {
        const r = apuntar(leer(), { que: doc.getElementById("esperaQue")?.value, importe: String(doc.getElementById("permitirImporte")?.value || "").replace(",", "."), hoy: hoyIso() });
        const estado = () => doc.getElementById("esperaEstado");
        if (r.error) {
          if (estado()) estado().textContent = r.error;
          return;
        }
        if (!guardar(r.items)) {
          if (estado()) estado().textContent = "No se ha podido guardar en este dispositivo («Solo mirar» puesto o sin almacenamiento).";
          return;
        }
        doc.getElementById("esperaQue").value = "";
        pintarBloque(doc);
        if (estado()) estado().textContent = `Apuntado: ${r.nuevo.que}. El ${fechaCorta(r.nuevo.decidir)} os lo vuelvo a preguntar en Hoy.`;
        return;
      }
      const boton = event.target?.closest?.("[data-espera]");
      if (!boton) return;
      const accion = boton.dataset.espera;
      const items = resolver(leer(), boton.dataset.esperaId, accion, hoyIso());
      if (!guardar(items)) return;
      if (accion === "quitar") pintarBloque(doc);
      else {
        pintarHoy(doc);
        const dicho = { comprado: "Hecho. El gasto llegará con el extracto o lo apuntáis en Plan.", esperar: "Os lo vuelvo a preguntar dentro de 30 días.", descartado: "Fuera de la lista." }[accion];
        if (dicho && typeof root.announceStatus === "function") root.announceStatus(dicho);
      }
    });
  }

  if (root && root.document && typeof module === "undefined") {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", () => iniciar(root.document), { once: true });
    else iniciar(root.document);
  }

  return { CLAVE: CLAVE_ESPERA, DIAS, MAX, sumarDias, apuntar, vencidas, esperando, resolver, diasDesde, tarjetaHoyHtml, iniciar };
});
