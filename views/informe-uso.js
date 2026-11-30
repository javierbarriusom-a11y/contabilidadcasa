// views/informe-uso.js · N26 (30/11/2026): Ajustes › Uso de la app › «Informe para pegar». Plegado y sin titular. Al abrirlo genera el informe de ESTE
// dispositivo (informe-uso-motor.js): uso por función de los dos últimos meses, la altura de Hoy por área, y la calidad con los movimientos
// reales (recibos, nombres reconocidos, reglas, meses con datos, % con partida). SOLO agregados: ningún concepto, importe ni nombre. Nada sale de la
// app sin el toque de «Copiar» y el informe no entra en el repositorio ni en ninguna petición de red. Con «Sumar el del otro dispositivo» se pega el
// informe del segundo móvil y se obtiene uno solo (el medidor vive en el navegador de cada dispositivo). Solo funciones a nivel superior.

function informeUsoCalidad() {
  const hoy = isoLocalDate(new Date());
  const filas = (typeof baseData === "undefined" ? [] : baseData?.transactions || []).filter((row) => row && Number(row.amount));
  const meses = new Set(filas.map((row) => String(row.date || "").slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m)));
  const calidad = { meses: meses.size, movimientos: filas.length, pctPartida: null, reglas: null, recibos: null, nombres: null };
  try {
    const meta = typeof clasV2Meta === "function" ? clasV2Meta() : null;
    if (Number.isFinite(meta?.pct)) calidad.pctPartida = meta.pct;
  } catch {
    // sin gasto reciente: se queda en null
  }
  try {
    const motor = globalThis.FinanceCanonicalPatternRules;
    if (motor && typeof movementMappings !== "undefined") calidad.reglas = motor.rulesOf(movementMappings).length;
  } catch {
    calidad.reglas = null;
  }
  try {
    const r = typeof movV2RecibosDatos === "function" ? movV2RecibosDatos(hoy) : null;
    calidad.recibos = r
      ? { vivos: r.recibos.length, subida: r.subidas, nuevo: r.nuevos, variable: r.variables, parados: r.parados.length }
      : { vivos: 0, subida: 0, nuevo: 0, variable: 0, parados: 0 };
  } catch {
    calidad.recibos = null;
  }
  try {
    if (typeof movV2NombreLimpio === "function" && typeof movV2RecibosClave === "function") {
      const conceptos = new Map();
      let movimientos = 0;
      let movReconocidos = 0;
      filas.forEach((row) => {
        if (!(Number(row.amount) < 0)) return;
        if (typeof movementIsInternalTransfer === "function" && movementIsInternalTransfer(row)) return;
        movimientos += 1;
        const reconocido = Boolean(movV2NombreLimpio(row));
        if (reconocido) movReconocidos += 1;
        const clave = movV2RecibosClave(row);
        conceptos.set(clave, Boolean(conceptos.get(clave)) || reconocido);
      });
      calidad.nombres = { conceptos: conceptos.size, reconocidos: [...conceptos.values()].filter(Boolean).length, movimientos, movReconocidos };
    }
  } catch {
    calidad.nombres = null;
  }
  return calidad;
}

function informeUsoDispositivo() {
  let instalada = null;
  try {
    instalada = Boolean(globalThis.matchMedia?.("(display-mode: standalone)")?.matches || globalThis.navigator?.standalone === true);
  } catch {
    instalada = null;
  }
  const estado = typeof copiaAvisoEstado === "function" ? copiaAvisoEstado() : null;
  return {
    ancho: globalThis.innerWidth || 0,
    alto: globalThis.innerHeight || 0,
    instalada,
    nube: typeof remoteUser === "undefined" ? null : Boolean(remoteUser),
    copiaDias: Number.isFinite(estado?.dias) ? estado.dias : null,
  };
}

function informeUsoConstruir() {
  const motor = globalThis.FinanceInformeUso;
  const medidor = globalThis.FinanceMedidor;
  if (!motor || !medidor) return null;
  const ids = medidor.FUNCIONES.map((f) => f.id);
  const hoy = isoLocalDate(new Date());
  let crudo = null;
  try {
    crudo = JSON.parse(globalThis.localStorage?.getItem(medidor.STORAGE_KEY) || "null");
  } catch {
    crudo = null;
  }
  const store = medidor.normalize(crudo);
  return { ids, informe: motor.construir({ hoy, ids, medidor: store, dispositivo: informeUsoDispositivo(), calidad: informeUsoCalidad() }) };
}

function informeUsoMostrar(informe, ids, titulo) {
  const motor = globalThis.FinanceInformeUso;
  const campo = document.getElementById("informeUsoTexto");
  const lineas = document.getElementById("informeUsoResumen");
  const etiqueta = document.getElementById("informeUsoEtiqueta");
  if (!campo || !motor) return;
  campo.value = motor.aTexto(informe, ids);
  if (lineas) lineas.textContent = `Va a copiarse: ${motor.resumen(informe).join(" · ")}.`;
  if (etiqueta) etiqueta.textContent = titulo;
}

function informeUsoPintar() {
  const cuerpo = document.getElementById("informeUso");
  if (!cuerpo || !globalThis.FinanceInformeUso) return;
  const hecho = informeUsoConstruir();
  if (!hecho) return;
  cuerpo.innerHTML = `
    <p class="e19-kpi-note">Para decidir con datos qué se queda y qué se retira (la revisión del 14/1) sin que vuestros datos salgan: <strong>solo cuentas</strong> —cuántas veces se usó cada función, cuánto mide Hoy en este dispositivo y cuántos recibos y nombres reconoce la app con vuestros movimientos—. Ningún concepto, importe, nombre ni cuenta. Nada sale hasta que pulséis «Copiar»; luego lo pegáis en la conversación.</p>
    <label class="huella-extracto-etiqueta" for="informeUsoTexto" id="informeUsoEtiqueta">Informe de este dispositivo</label>
    <p class="e19-kpi-note" id="informeUsoResumen"></p>
    <textarea id="informeUsoTexto" class="huella-extracto-texto" readonly rows="8" spellcheck="false"></textarea>
    <div class="huella-extracto-acciones">
      <button type="button" class="e19-btn e19-btn-secondary" id="informeUsoCopiar">Copiar el informe</button>
      <span class="e19-kpi-note" id="informeUsoEstado" role="status" aria-live="polite"></span>
    </div>
    <label class="huella-extracto-etiqueta" for="informeUsoOtro">¿Tenéis otro dispositivo? Pegad aquí su informe y se suman</label>
    <textarea id="informeUsoOtro" class="huella-extracto-texto" rows="3" spellcheck="false" placeholder="FINANZAS-INFORME-1 …"></textarea>
    <div class="huella-extracto-acciones">
      <button type="button" class="e19-btn e19-btn-secondary" id="informeUsoSumar">Sumar el del otro dispositivo</button>
      <span class="e19-kpi-note" id="informeUsoSumaEstado" role="status" aria-live="polite"></span>
    </div>`;
  informeUsoMostrar(hecho.informe, hecho.ids, "Informe de este dispositivo");
  globalThis.__informeUsoActual = hecho;
}

async function informeUsoCopiar() {
  const campo = document.getElementById("informeUsoTexto");
  const estado = document.getElementById("informeUsoEstado");
  if (!campo) return;
  let copiada = false;
  try {
    await navigator.clipboard.writeText(campo.value);
    copiada = true;
  } catch {
    campo.focus();
    campo.select();
    try {
      copiada = document.execCommand("copy");
    } catch {
      copiada = false;
    }
  }
  if (estado) estado.textContent = copiada ? "Copiado. Pegadlo en la conversación." : "No se ha podido copiar solo: está seleccionado, copiadlo a mano.";
  if (copiada) globalThis.FinanceMedidor?.anotar("informe-uso", "accion");
}

function informeUsoSumar() {
  const motor = globalThis.FinanceInformeUso;
  const otro = document.getElementById("informeUsoOtro");
  const estado = document.getElementById("informeUsoSumaEstado");
  const actual = globalThis.__informeUsoActual;
  if (!motor || !otro || !actual) return;
  const leido = motor.leerTexto(otro.value, actual.ids);
  if (!leido.ok) {
    if (estado) estado.textContent = leido.motivo;
    return;
  }
  const suma = motor.sumar(actual.informe, leido.informe);
  informeUsoMostrar(suma, actual.ids, `Informe sumado de ${suma.dispositivos.length} dispositivos`);
  if (estado) estado.textContent = `Sumado: ya son ${suma.dispositivos.length} dispositivos. Copiad el informe de arriba.`;
}

function setupInformeUso() {
  const card = document.getElementById("informeUsoCard");
  if (!card || card.dataset.enlazada) return;
  card.dataset.enlazada = "1";
  card.addEventListener("toggle", () => {
    if (!card.open) return;
    informeUsoPintar();
    globalThis.FinanceMedidor?.anotar("informe-uso", "vista");
  });
  card.addEventListener("click", (event) => {
    if (event.target?.closest?.("#informeUsoCopiar")) informeUsoCopiar();
    else if (event.target?.closest?.("#informeUsoSumar")) informeUsoSumar();
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupInformeUso);
  else setupInformeUso();
}
