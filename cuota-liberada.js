/**
 * cuota-liberada.js
 *
 * N105 · La cuota que se libera (8/12/2026, «sigue con todo lo que puedas sin mí»; solo con ?v3=1, D-N87). «Camino a deuda cero» dice
 * cuándo acaba cada contrato, pero no qué pasa después: el mes en que termina un préstamo su cuota desaparece del plan y el dinero se
 * diluye en el gasto variable sin que nadie decida.
 *
 * Con el mismo motor y los mismos contratos que el camino (FinanceCanonicalDebtPayoffPath sobre escenarioMotorDebtOptions, sin extra):
 *  - en Hoy, desde un mes antes de la última cuota: «El mes que viene se libera la cuota de X: 185 €/mes desde marzo», con «¿Y si la
 *    pasamos a la siguiente deuda?» (abre Deuda › Ruta con ese extra escrito en «Camino a deuda cero»: la proyección dice qué cambia, sin
 *    escribir nada), «Subir el ahorro» (Plan) y «Dejarla libre» (no vuelve a salir para ese contrato, en este dispositivo);
 *  - en Deuda › Ruta, bajo el camino, las cuotas que se liberan en los próximos 12 meses.
 *
 * Me aparto de la propuesta: ninguna opción escribe en el plan (se saltaría el «Qué ocurrirá», decisión 6); llevan a la pantalla donde
 * se decide, con la cifra puesta. Y no va en la Agenda (sigue tras ?agenda=1). Sin préstamos que acaben en 12 meses, no sale nada.
 */
(function exposeCuotaLiberada(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCuotaLiberada = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCuotaLiberada(root) {
  "use strict";

  const CLAVE_VISTAS = "cuota-liberada-vistas";
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  function sumarMeses(clave, n) {
    const [a, m] = clave.split("-").map(Number);
    const d = new Date(Date.UTC(a, m - 1 + n, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  }

  function mesTexto(clave, hoyClave) {
    const [a, m] = clave.split("-").map(Number);
    return `${MESES[m - 1]}${String(a) !== hoyClave.slice(0, 4) ? ` de ${a}` : ""}`;
  }

  // ---- Puro ----------------------------------------------------------------------------------------------------------------------------

  /** Las cuotas que se liberan en los próximos `meses` meses: { id, label, cuota, ultimaClave, desdeClave, mesesFaltan }, la primera antes. */
  function liberadas(proyeccion, hoyClave, meses = 12) {
    const limite = sumarMeses(hoyClave, meses);
    return (proyeccion?.included || [])
      .filter((r) => r && r.payoffMonthKey && Number(r.payment) > 0 && !r.stalled && r.payoffMonthKey >= hoyClave && r.payoffMonthKey <= limite)
      .map((r) => {
        const [a1, m1] = hoyClave.split("-").map(Number);
        const [a2, m2] = r.payoffMonthKey.split("-").map(Number);
        return { id: r.id, label: r.label, cuota: Math.round(Number(r.payment) * 100) / 100, ultimaClave: r.payoffMonthKey, desdeClave: sumarMeses(r.payoffMonthKey, 1), mesesFaltan: (a2 - a1) * 12 + (m2 - m1) };
      })
      .sort((a, b) => (a.ultimaClave < b.ultimaClave ? -1 : a.ultimaClave > b.ultimaClave ? 1 : 0));
  }

  /** Las que Hoy enseña: la última cuota este mes o el que viene, y no marcadas «Dejarla libre». */
  function paraHoy(lista, vistas = {}) {
    return lista.filter((c) => c.mesesFaltan <= 1 && !vistas[`${c.id}|${c.ultimaClave}`]);
  }

  // ---- En la página --------------------------------------------------------------------------------------------------------------------

  function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  const euros = (n) => (typeof root.money === "function" ? root.money(n, true) : `${n} €`);

  function bandera(doc) {
    const d = doc?.documentElement?.dataset || {};
    return d.v3 === "1" && d.tema === "v2";
  }

  function hoyClave() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  function calcular() {
    try {
      const motor = root.FinanceCanonicalDebtPayoffPath;
      const contratos = typeof root.escenarioMotorDebtOptions === "function" ? root.escenarioMotorDebtOptions() : [];
      if (!motor || !contratos?.length) return [];
      return liberadas(motor.project(contratos, { startMonthKey: hoyClave(), extraMonthly: 0 }), hoyClave());
    } catch {
      return [];
    }
  }

  function vistas() {
    try {
      return JSON.parse(root.localStorage?.getItem(CLAVE_VISTAS) || "{}") || {};
    } catch {
      return {};
    }
  }

  function tarjetaHtml(c, hoy) {
    const cuando = c.mesesFaltan === 0 ? "Este mes" : "El mes que viene";
    return `<section class="hoy-v2-card cuota-liberada" aria-label="Cuota que se libera: ${esc(c.label)}">
      <p class="hoy-v2-kicker">Deuda</p>
      <p class="cuota-liberada-titulo">${cuando} se paga la última cuota de <strong>${esc(c.label)}</strong>: se liberan <strong>${esc(euros(c.cuota))}/mes</strong> desde ${esc(mesTexto(c.desdeClave, hoy))}.</p>
      <p class="e19-kpi-note">Si nadie decide, se diluye en el gasto del mes. Mirad qué pasa con cada opción antes de cambiar nada: aquí no se cambia nada.</p>
      <div class="cuota-liberada-botones">
        <button type="button" class="e19-btn e19-btn-secondary" data-cuota-liberada="deuda" data-cuota="${esc(String(c.cuota))}">¿Y si la pasamos a la siguiente deuda?</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-cuota-liberada="ahorro">Subir el ahorro</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-cuota-liberada="libre" data-cuota-id="${esc(`${c.id}|${c.ultimaClave}`)}">Dejarla libre</button>
      </div>
    </section>`;
  }

  function pintarHoy(doc) {
    const hoyBox = doc.getElementById("hoyV2");
    if (!hoyBox) return;
    const lista = paraHoy(calcular(), vistas());
    let caja = doc.getElementById("cuotaLiberadaHoy");
    if (!lista.length) {
      caja?.remove();
      return;
    }
    if (!caja) {
      caja = doc.createElement("div");
      caja.id = "cuotaLiberadaHoy";
      hoyBox.prepend(caja);
    }
    caja.innerHTML = lista.slice(0, 2).map((c) => tarjetaHtml(c, hoyClave())).join("");
  }

  function pintarRuta(doc) {
    const resultado = doc.getElementById("caminoDeudaResultado");
    if (!resultado) return;
    const lista = calcular();
    let nota = doc.getElementById("cuotaLiberadaRuta");
    if (!lista.length) {
      nota?.remove();
      return;
    }
    if (!nota) {
      nota = doc.createElement("div");
      nota.id = "cuotaLiberadaRuta";
      nota.className = "cuota-liberada-ruta";
      resultado.after(nota);
    }
    const hoy = hoyClave();
    nota.innerHTML = `<p class="e19-kpi-note"><strong>Cuotas que se liberan en los próximos 12 meses</strong> (sin extra). «Probarla como extra» la pone en el camino desde hoy; la de verdad empieza el mes que dice, así que el adelanto real es algo menor.</p><ul>${lista
      .map((c) => `<li>${esc(c.label)}: ${esc(euros(c.cuota))}/mes desde ${esc(mesTexto(c.desdeClave, hoy))} · <button type="button" class="hoy-v2-link" data-cuota-liberada="deuda" data-cuota="${esc(String(c.cuota))}">probarla como extra</button></li>`)
      .join("")}</ul>`;
  }

  function probarComoExtra(doc, cuota) {
    let intentos = 0;
    let visto = 0;
    const escribir = () => {
      // Con la vista nueva de Deuda › Plan, «Camino a deuda cero» está en «Ver todo el detalle»: se abre en cuanto se pinta.
      const detalle = doc.querySelector('#deudaPlanV2:not([hidden]) [data-dpv2="detalle"]');
      if (detalle?.getClientRects().length) detalle.click();
      const campo = doc.getElementById("caminoDeudaExtra");
      visto = campo?.getClientRects().length ? visto + 1 : 0;
      if (visto < 2) {
        if ((intentos += 1) < 60) root.setTimeout(escribir, 50); // dos pasadas seguidas a la vista: ya no lo esconde un repintado
        return;
      }
      campo.value = String(cuota);
      campo.dispatchEvent(new root.Event("input", { bubbles: true }));
      campo.closest("article")?.scrollIntoView({ block: "start" });
      campo.focus({ preventScroll: true });
    };
    root.setTimeout(escribir, 50);
  }

  function ir(doc, destino) {
    const enlace = [...doc.querySelectorAll(`a[href="#${destino}"]`)].find((a) => a.getClientRects().length);
    if (enlace) enlace.click();
    else root.location.hash = destino;
  }

  function observar(doc, el, pintar, opciones) {
    if (!el || typeof root.MutationObserver !== "function") return;
    const obs = new root.MutationObserver(() => {
      obs.disconnect();
      try {
        pintar(doc);
      } finally {
        obs.takeRecords();
        obs.observe(el, opciones);
      }
    });
    obs.observe(el, opciones);
  }

  function iniciar(doc = root.document) {
    if (!doc || doc.__cuotaLiberada || !bandera(doc)) return;
    doc.__cuotaLiberada = true;
    observar(doc, doc.getElementById("hoyV2"), pintarHoy, { childList: true });
    observar(doc, doc.getElementById("caminoDeudaResultado"), pintarRuta, { childList: true });
    pintarHoy(doc);
    doc.addEventListener("click", (event) => {
      const boton = event.target?.closest?.("[data-cuota-liberada]");
      if (!boton) return;
      const que = boton.dataset.cuotaLiberada;
      if (que === "deuda") {
        if (!doc.getElementById("caminoDeudaExtra")?.getClientRects().length) ir(doc, "deuda-ruta");
        probarComoExtra(doc, Number(boton.dataset.cuota));
      } else if (que === "ahorro") {
        ir(doc, "plan");
      } else if (que === "libre") {
        try {
          root.localStorage.setItem(CLAVE_VISTAS, JSON.stringify({ ...vistas(), [boton.dataset.cuotaId]: true }));
        } catch {
          /* «Solo mirar»: se vuelve a enseñar al recargar */
        }
        boton.closest(".cuota-liberada")?.remove();
      }
    });
  }

  if (root && root.document && typeof module === "undefined") {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", () => iniciar(root.document), { once: true });
    else iniciar(root.document);
  }

  return { CLAVE_VISTAS, liberadas, paraHoy, sumarMeses, mesTexto, tarjetaHtml, iniciar };
});
