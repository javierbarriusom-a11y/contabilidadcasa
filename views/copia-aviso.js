/**
 * views/copia-aviso.js · DEC-41 (décima auditoría §4.8; 18/11/2026, «sigue con más cosas que puedas avanzar sin el hogar»).
 *
 * La copia de seguridad que avisa. Los datos del hogar viven en el navegador: si Safari borra los datos del sitio (lo hace con
 * las webs que no se abren en un tiempo, o al limpiar el historial), sin una copia o la nube se pierden. La app ya apunta cuándo
 * se descargó la última copia (`scenarioSettings.lastEmergencyBackupAt`, desde RGX1), pero solo lo decía en una pantalla de
 * herramientas avanzadas. Aquí se dice donde se ve: en Ajustes, encima del botón de la copia, y en el «Listo» del repaso.
 *
 *   · con la nube conectada, o sin datos que guardar, no dice nada;
 *   · con una copia de 30 días o menos, tampoco;
 *   · de 31 a 60 días, una línea con «Descargar copia»;
 *   · de más de 60 días, o si no consta ninguna, la misma línea con más énfasis (sin rojo hasta los 60 días, como pedía DEC-41).
 *
 * El botón es la misma copia completa de siempre (`downloadStateBackup`, app.js): no toca ningún dato. La parte pura
 * (`FinanceCopiaAviso.estado`) se prueba en Node; el pintado va aparte. Sin titulares (XGO-01).
 */
(function attachCopiaAviso(root) {
  "use strict";

  const DIAS_AVISO = 30;
  const DIAS_URGENTE = 60;
  const DIA_MS = 24 * 60 * 60 * 1000;

  /**
   * Qué decir de la copia. `ultimaCopia`: la fecha ISO de la última copia descargada (o vacía). `nube`: si hay sesión en la
   * nube. `hayDatos`: si hay algo que perder. `hoy`: la fecha de referencia.
   * @param {{ ultimaCopia?: string, nube?: boolean, hayDatos?: boolean, hoy?: Date }} [input]
   * @returns {{ nivel: "aviso" | "urgente", dias: number | null, texto: string } | null}
   */
  function estado({ ultimaCopia = "", nube = false, hayDatos = false, hoy = new Date() } = {}) {
    if (nube || !hayDatos) return null;
    const cuando = ultimaCopia ? new Date(ultimaCopia).getTime() : NaN;
    if (!Number.isFinite(cuando)) {
      return { nivel: "urgente", dias: null, texto: "No consta ninguna copia descargada desde este navegador. Vuestros datos solo están aquí: si el navegador los borra, se pierden." };
    }
    const dias = Math.max(0, Math.floor((hoy.getTime() - cuando) / DIA_MS));
    if (dias <= DIAS_AVISO) return null;
    const hace = `La última copia descargada es de hace ${dias} días.`;
    return dias > DIAS_URGENTE
      ? { nivel: "urgente", dias, texto: `${hace} Vuestros datos solo están en este navegador: si los borra, se pierde todo lo de después.` }
      : { nivel: "aviso", dias, texto: `${hace} Conviene descargar otra: los datos viven en este navegador.` };
  }

  /**
   * N25 (D-N67 b, respondida con el informe de N26 del 4/12/2026: la app se usa desde una pestaña de Safari, con la nube activa y sin
   * ninguna copia descargada). Qué decir cuando la app vive en una pestaña de Safari del iPhone: iOS borra lo que guarda una web que no se
   * abre en siete días, salvo que esté en la pantalla de inicio. `pestanaIos`: `navigator.standalone === false` (la propiedad solo existe
   * en el Safari de iOS y iPadOS; vale true si se abre desde el icono). Devuelve null si no aplica.
   *   · `enHoy`: true solo si además no hay copia de 30 días o menos (en Hoy, lo que pide hacer algo; en Ajustes, siempre).
   *   · la app instalada guarda sus datos APARTE de Safari: con nube, se vuelve a entrar y bajan; sin nube, se restaura la copia.
   * @param {{ pestanaIos?: boolean, nube?: boolean, ultimaCopia?: string, hayDatos?: boolean, hoy?: Date }} [input]
   */
  function pestana({ pestanaIos = false, nube = false, ultimaCopia = "", hayDatos = false, hoy = new Date() } = {}) {
    if (!pestanaIos || !hayDatos) return null;
    const cuando = ultimaCopia ? new Date(ultimaCopia).getTime() : NaN;
    const dias = Number.isFinite(cuando) ? Math.max(0, Math.floor((hoy.getTime() - cuando) / DIA_MS)) : null;
    const copiaVieja = dias === null || dias > DIAS_AVISO;
    const riesgo = "Estáis usando la app desde una pestaña de Safari: si pasa una semana sin abrirla, el iPhone puede borrar lo que guarda en él.";
    const red = nube
      ? "La nube tiene vuestros datos; una copia descargada no depende de ella."
      : "Ahora mismo vuestros datos solo están en este iPhone.";
    const copia = dias === null
      ? "No consta ninguna copia descargada desde este navegador."
      : dias === 0 ? "Última copia descargada: hoy." : `Última copia descargada: hace ${dias} ${dias === 1 ? "día" : "días"}.`;
    const pasos = [
      "Descargad antes una copia.",
      "En Safari, «Compartir» (el cuadrado con la flecha) › «Añadir a pantalla de inicio» › «Añadir».",
      nube
        ? "Abridla desde el icono y entrad otra vez en la nube: la app instalada guarda sus datos aparte de Safari y los baja de ahí."
        : "Abridla desde el icono y restaurad la copia en Ajustes › Datos: la app instalada guarda sus datos aparte de Safari y empieza vacía.",
    ];
    return { nivel: copiaVieja && !nube ? "urgente" : "aviso", dias, copiaVieja, enHoy: copiaVieja, texto: `${riesgo} ${red}`, copia, pasos };
  }

  const api = { DIAS_AVISO, DIAS_URGENTE, estado, pestana };
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCopiaAviso = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// La app: el estado con los datos de esta sesión, el pintado y el botón.

function copiaAvisoEstado() {
  const settings = typeof scenarioSettings === "undefined" ? {} : scenarioSettings || {};
  const transacciones = typeof baseData === "undefined" ? [] : baseData?.transactions || [];
  const nube = typeof remoteUser !== "undefined" && Boolean(remoteUser);
  return globalThis.FinanceCopiaAviso?.estado({ ultimaCopia: settings.lastEmergencyBackupAt || "", nube, hayDatos: transacciones.length > 0 }) || null;
}

// N25: ¿la app está en una pestaña de Safari de iOS? (`navigator.standalone` solo existe allí; false = pestaña, true = desde el icono.)
function copiaPestanaIos() {
  try {
    return typeof navigator !== "undefined" && navigator.standalone === false;
  } catch {
    return false;
  }
}

function copiaPestanaEstado() {
  const settings = typeof scenarioSettings === "undefined" ? {} : scenarioSettings || {};
  const transacciones = typeof baseData === "undefined" ? [] : baseData?.transactions || [];
  const nube = typeof remoteUser !== "undefined" && Boolean(remoteUser);
  return globalThis.FinanceCopiaAviso?.pestana({ pestanaIos: copiaPestanaIos(), nube, ultimaCopia: settings.lastEmergencyBackupAt || "", hayDatos: transacciones.length > 0 }) || null;
}

// N25: la línea de la pestaña de Safari. En Hoy, corta y solo si falta una copia reciente; en Ajustes, con la última copia y los pasos a la vista.
function copiaPestanaHtml(aviso, donde) {
  const pasos = `<ol class="copia-aviso-pasos">${aviso.pasos.map((paso) => `<li>${escapeHtml(paso)}</li>`).join("")}</ol>`;
  const boton = aviso.copiaVieja ? '<button type="button" class="e19-btn e19-btn-secondary" data-copia-aviso-descargar>Descargar copia ahora</button>' : "";
  const cuerpo = donde === "hoy"
    ? `<p>${escapeHtml(aviso.texto)} ${escapeHtml(aviso.copia)}</p>${boton}<details class="copia-aviso-como"><summary>Cómo añadirla a la pantalla de inicio</summary>${pasos}</details>`
    : `<p>${escapeHtml(aviso.texto)} ${escapeHtml(aviso.copia)} <b>Añadidla a la pantalla de inicio:</b></p>${boton}${pasos}`;
  return `<div class="copia-aviso copia-aviso-pestana${aviso.nivel === "urgente" ? " is-urgente" : ""}" role="status" data-copia-aviso="${escapeHtml(donde)}" data-copia-pestana>${cuerpo}</div>`;
}

// N25: lo que pinta Hoy (views/hoy-v2.js), o "".
function copiaAvisoHoyHtml() {
  const aviso = copiaPestanaEstado();
  if (!aviso?.enHoy) return "";
  globalThis.FinanceMedidor?.anotar("copia-aviso", "vista");
  return copiaPestanaHtml(aviso, "hoy");
}

// La línea, o "" si no hay nada que decir. `donde` solo distingue el medidor (Ajustes o repaso). En Ajustes, si la app está en una pestaña de
// Safari de iOS, la línea de N25 sustituye a la de DEC-41 (ya dice lo de la copia): una sola línea.
function copiaAvisoHtml(donde = "ajustes") {
  const pestana = donde === "ajustes" ? copiaPestanaEstado() : null;
  if (pestana) {
    if (pestana.copiaVieja) globalThis.FinanceMedidor?.anotar("copia-aviso", "vista");
    return copiaPestanaHtml(pestana, "ajustes");
  }
  const aviso = copiaAvisoEstado();
  if (!aviso) return "";
  globalThis.FinanceMedidor?.anotar("copia-aviso", "vista");
  return `<div class="copia-aviso${aviso.nivel === "urgente" ? " is-urgente" : ""}" role="status" data-copia-aviso="${escapeHtml(donde)}">
    <p>${escapeHtml(aviso.texto)}</p>
    <button type="button" class="e19-btn e19-btn-secondary" data-copia-aviso-descargar>Descargar copia</button>
  </div>`;
}

// Distill tanda B: «Datos y exportación» va plegado y su resumen dice cuándo fue la última copia; si hay aviso de copia, se abre solo (una vez).
function copiaResumenAjustes() {
  const marca = document.querySelector("[data-ajustes-copia]");
  if (!marca) return;
  const settings = typeof scenarioSettings === "undefined" ? {} : scenarioSettings || {};
  const cuando = settings.lastEmergencyBackupAt ? new Date(settings.lastEmergencyBackupAt).getTime() : NaN;
  const dias = Number.isFinite(cuando) ? Math.max(0, Math.floor((Date.now() - cuando) / (24 * 60 * 60 * 1000))) : null;
  marca.textContent = dias === null ? "· Sin copia descargada" : dias === 0 ? "· Copia: hoy" : `· Copia: hace ${dias} ${dias === 1 ? "día" : "días"}`;
}

function copiaAvisoPintarAjustes() {
  const caja = document.getElementById("copiaAvisoAjustes");
  if (caja) caja.innerHTML = copiaAvisoHtml("ajustes");
  copiaResumenAjustes();
  const pliegue = caja?.closest("details.ajustes-pliegue");
  if (pliegue && caja.innerHTML.trim() && !pliegue.dataset.avisoAbierto) {
    pliegue.dataset.avisoAbierto = "1";
    pliegue.open = true;
  }
}

function setupCopiaAviso() {
  if (document.documentElement.dataset.copiaAviso) return;
  document.documentElement.dataset.copiaAviso = "1";
  document.addEventListener("click", (event) => {
    const boton = event.target?.closest?.("[data-copia-aviso-descargar]");
    if (boton) {
      if (typeof downloadStateBackup === "function") downloadStateBackup();
      globalThis.FinanceMedidor?.anotar("copia-aviso", "accion");
      const caja = boton.closest(".copia-aviso");
      if (caja?.dataset.copiaPestana !== undefined) {
        // N25: en Hoy, con la copia ya descargada, la línea se va; en Ajustes se repinta (sigue diciendo lo de la pantalla de inicio).
        if (caja.dataset.copiaAviso === "hoy" && !copiaPestanaEstado()?.enHoy) caja.outerHTML = '<p class="copia-aviso-hecho" role="status">Copia descargada. Guardadla fuera del móvil (correo, nube, ordenador).</p>';
      } else if (caja && !copiaAvisoEstado()) caja.outerHTML = '<p class="copia-aviso-hecho" role="status">Copia descargada. Guardadla fuera del móvil (correo, nube, ordenador).</p>';
      copiaAvisoPintarAjustes();
      return;
    }
    // El botón de siempre de Ajustes también cuenta: al descargar, la línea se va.
    if (event.target?.closest?.("#exportStateBackup")) setTimeout(copiaAvisoPintarAjustes, 0);
  });
  window.addEventListener("hashchange", () => {
    if (String(location.hash || "").startsWith("#ajustes")) copiaAvisoPintarAjustes();
  });
  copiaAvisoPintarAjustes();
  copiaPedirPersistencia();
}

// N25: pedir al navegador, una vez, que no borre lo que guarda la app (`navigator.storage.persist()`), y apuntar lo que responde en este
// dispositivo (el informe de N26 lo lleva). En el Safari de iOS no garantiza nada: lo que protege es la copia y la pantalla de inicio.
const COPIA_PERSISTENTE_CLAVE = "finanzas-almacen-persistente";

function copiaPersistente() {
  try {
    const valor = globalThis.localStorage?.getItem(COPIA_PERSISTENTE_CLAVE);
    return valor === "1" ? true : valor === "0" ? false : null;
  } catch {
    return null;
  }
}

function copiaPedirPersistencia() {
  const almacen = typeof navigator !== "undefined" ? navigator.storage : null;
  if (!almacen?.persist || copiaPersistente() === true) return;
  const apuntar = (concedido) => {
    try {
      globalThis.localStorage?.setItem(COPIA_PERSISTENTE_CLAVE, concedido ? "1" : "0");
    } catch {
      // sin almacenamiento: el informe dirá «sin dato»
    }
  };
  Promise.resolve(almacen.persisted ? almacen.persisted() : false)
    .then((ya) => (ya ? true : almacen.persist()))
    .then((concedido) => apuntar(Boolean(concedido)))
    .catch(() => {});
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupCopiaAviso);
  else setupCopiaAviso();
}


// N36 (1/12/2026) · «Probar la copia»: al elegir un fichero de copia, además de validarlo, dice cuántos movimientos lleva, hasta qué día llega y qué
// diferencia hay con lo de ahora, ANTES de que nadie pulse «Restaurar» (la restauración sigue pidiendo confirmación y cancelar no cambia nada).
// Solo lee: el cálculo es `FinanceSnapshotRestore.buildBackupComparison` (puro, con prueba). Devuelve "" si no puede decir nada.
function copiaPruebaMarkup(envelope) {
  const motor = globalThis.FinanceSnapshotRestore;
  if (!motor?.buildBackupComparison) return "";
  let c;
  try {
    c = motor.buildBackupComparison({ workbookData: typeof baseData === "undefined" ? null : baseData }, envelope?.payload || {});
  } catch {
    return "";
  }
  const dia = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "—");
  const plural = (n, uno, varios) => `${n.toLocaleString("es-ES")} ${n === 1 ? uno : varios}`;
  let lineas;
  if (c.sinMovimientos) {
    lineas = ["Esta copia no lleva movimientos propios: usaría los del libro empaquetado de la app."];
  } else {
    lineas = [`<b>${plural(c.copia.n, "movimiento", "movimientos")}</b> en ${plural(c.copia.meses, "mes", "meses")}; el último es del <b>${dia(c.copia.ultimo)}</b>.`];
    if (c.ahora) lineas.push(`Ahora tenéis ${plural(c.ahora.n, "movimiento", "movimientos")}; el último es del ${dia(c.ahora.ultimo)}.`);
    if (c.posteriores > 0) lineas.push(`<b>Ojo:</b> restaurarla quitaría ${plural(c.posteriores, "movimiento posterior", "movimientos posteriores")} al último de la copia.`);
    else if (c.ahora && c.delta > 0) lineas.push(`La copia tiene ${plural(c.delta, "movimiento", "movimientos")} que ahora no están.`);
    else if (c.ahora && c.delta === 0) lineas.push("Tiene los mismos movimientos que ahora.");
  }
  globalThis.FinanceMedidor?.anotar("copia-prueba", "vista");
  return `<div class="copia-prueba" role="status" data-copia-prueba>${lineas.map((l) => `<p>${l}</p>`).join("")}<p><i>Nada ha cambiado: solo se restaura si pulsáis «Confirmar restauración».</i></p></div>`;
}
