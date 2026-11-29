// N2 (28/11/2026, D-N61 a) · Cierre › «Ajustar el mes siguiente con lo aprendido». En la comprobación 3 de Cierre (las partidas que más
// se desviaron), «¿Ajusto diciembre con lo aprendido? Puedes revisarlo antes» y «Revisar ajuste», como en `CierreDesktop.png`. Abre una
// hoja (la de «Preparar el plan del año que viene», CAT-11, con sus clases `p27`) a escala de mes: para cada partida, lo real de este
// mes, la media de los últimos 3 meses o dejarlo (canonical-ajuste-mes.js). «Qué ocurrirá» antes de aplicar y deshacer entero desde la
// misma línea. Solo toca el plan del mes siguiente: ni reales, ni Cierre, ni la firma (firmar no depende de ajustar, ni al revés).
//
// Script de pantalla: se carga antes de app.js y comparte su ámbito global (qs, escapeHtml, money, planMesCollect, cuadroMandosAllMonths,
// cuadroMandosStageCell, saveVisualChanges, storageGet/Set/Key…), que solo se usan al pintar o al pulsar.
(function attachAjusteMesUi(root) {
  "use strict";

  const CLAVE = "ajuste-mes-aplicado";
  const MEDIDOR = "ajuste-mes";
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  let elecciones = {};
  let mesAbierto = "";
  let nota = "";

  let motorRecibido = null;
  const motor = () => motorRecibido; // lo pasa quien pinta la línea (views/cierre-v2.js o views/cierre.js), como CAT-11
  const dialogo = () => (typeof qs === "function" ? qs("ajusteMesDialogo") : null);
  const esc = (v) => escapeHtml(String(v ?? ""));
  const euros = (v) => money(Math.round(Number(v) || 0));
  const nombreMes = (key) => (/^\d{4}-\d{2}$/.test(String(key || "")) ? MESES[Number(key.slice(5, 7)) - 1] : "");

  function meses() {
    return typeof cuadroMandosAllMonths === "function" ? cuadroMandosAllMonths() : [];
  }

  function siguienteDe(monthKey) {
    const lista = meses();
    const i = lista.findIndex((m) => m.key === monthKey);
    return i >= 0 ? lista[i + 1] || null : null;
  }

  function leerAplicado() {
    try {
      const valor = JSON.parse(storageGet(storageKey(CLAVE), "null"));
      return valor && typeof valor === "object" && Array.isArray(valor.cambios) ? valor : null;
    } catch {
      return null;
    }
  }

  function guardarAplicado(valor) {
    try {
      storageSet(storageKey(CLAVE), JSON.stringify(valor));
    } catch {
      /* sin almacenamiento: el deshacer dura lo que la pestaña */
    }
  }

  // Las mismas partidas que enseña la comprobación 3: las tres de gasto que más se desviaron este mes.
  function desvios(monthKey) {
    if (typeof root.cierreV2Desvios === "function") return root.cierreV2Desvios(monthKey);
    const month = meses().find((m) => m.key === monthKey);
    if (!month || typeof planMesCollect !== "function") return [];
    return planMesCollect(month).expense
      .filter((entry) => entry.hasActual && Math.abs(Number(entry.variance) || 0) >= 0.5)
      .sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance))
      .slice(0, 3);
  }

  function calcular(monthKey) {
    const m = motor();
    const siguiente = siguienteDe(monthKey);
    if (!m || !siguiente || typeof planMesCollect !== "function") return null;
    if (typeof isClosedMonthKey === "function" && isClosedMonthKey(siguiente.key)) return null;
    const lista = meses();
    const i = lista.findIndex((x) => x.key === monthKey);
    const ventana = lista.slice(Math.max(0, i - 2), i + 1);
    const porMes = ventana.map((month) => planMesCollect(month).expense);
    const siguientes = planMesCollect(siguiente).expense;
    const partidas = desvios(monthKey).map((entry) => {
      const key = seriesKeyForRow(entry.row);
      const enSiguiente = siguientes.find((e) => seriesKeyForRow(e.row) === key);
      if (!enSiguiente) return null;
      const reales = porMes.map((lista2) => {
        const e = lista2.find((x) => seriesKeyForRow(x.row) === key);
        return e && e.hasActual ? Number(e.usado || 0) : null;
      });
      return { key, label: entry.label, previstoSiguiente: Number(enSiguiente.planned || 0), reales };
    }).filter(Boolean);
    const modelo = m.propuesta({ mesSiguiente: siguiente.key, partidas });
    return modelo.ok && modelo.items.length ? { monthKey, modelo } : null;
  }

  // ---------- La línea de la comprobación 3 ----------

  function entradaHtml(monthKey, engine) {
    if (engine) motorRecibido = engine;
    const aplicado = leerAplicado();
    if (aplicado && aplicado.mes === monthKey) {
      return `<p class="e19-kpi-note" data-ajuste-mes-entrada>${esc(nombreMes(aplicado.siguiente).replace(/^./, (c) => c.toUpperCase()))} ajustado con lo aprendido: ${aplicado.cambios.length} ${aplicado.cambios.length === 1 ? "partida" : "partidas"}. <button type="button" class="link-button" data-ajm="deshacer">Deshacer</button></p>`;
    }
    const calc = calcular(monthKey);
    if (!calc) return "";
    return `<div class="cierre-v2-acciones" data-ajuste-mes-entrada><p class="e19-kpi-note">¿Ajusto ${esc(nombreMes(calc.modelo.mesSiguiente))} con lo aprendido? Puedes revisarlo antes.</p><button type="button" class="e19-btn e19-btn-secondary" data-ajm="abrir" data-ajm-mes="${esc(monthKey)}">Revisar ajuste</button></div>`;
  }

  // ---------- La hoja ----------

  function filaHtml(item) {
    const eleccion = elecciones[item.key] || item.porDefecto;
    const nombre = `ajm-${item.key}`;
    const opcion = (valor, texto) => `<label><input type="radio" name="${esc(nombre)}" value="${valor}" data-ajm-key="${esc(item.key)}"${eleccion === valor ? " checked" : ""}> ${texto}</label>`;
    const opciones = [
      opcion("real", `Lo real de este mes: ${esc(euros(item.real))}`),
      item.media !== null ? opcion("media", `La media de ${item.meses} meses: ${esc(euros(item.media))}`) : "",
      opcion("mantener", `Dejarlo en ${esc(euros(item.previsto))}`),
    ].join("");
    return `<li class="p27-fila">
      <p class="p27-fila-titulo"><strong>${esc(item.label)}</strong> <span>gasto</span></p>
      <p class="p27-fila-nota">${esc(item.nota)}</p>
      <fieldset class="p27-opciones"><legend>Para ${esc(item.label)}</legend>${opciones}</fieldset>
    </li>`;
  }

  function html(calc) {
    const { modelo } = calc;
    const mes = nombreMes(modelo.mesSiguiente);
    const lista = motor().cambios(modelo, elecciones);
    const pendiente = typeof visualHasPendingChanges === "function" && visualHasPendingChanges();
    const que = lista.length
      ? `Se cambia el previsto de ${lista.length} ${lista.length === 1 ? "partida" : "partidas"} en ${esc(mes)}: ${lista.map((c) => `${esc(modelo.items.find((i) => i.key === c.key)?.label || "")} de ${esc(euros(c.from))} a ${esc(euros(c.to))}`).join("; ")}. No cambia ningún real ni el cierre; se puede deshacer entero.`
      : "No se cambia nada.";
    return `<div class="p27-in">
      <div class="p27-cabeza">
        <div><p class="p27-kicker">Cierre</p><h2 id="ajmTitulo">Ajustar ${esc(mes)} con lo aprendido</h2></div>
        <button type="button" class="e19-btn e19-btn-secondary p27-cerrar" data-ajm="cerrar" aria-label="Cerrar «Ajustar ${esc(mes)} con lo aprendido»">×</button>
      </div>
      <p class="p27-historia">Las partidas que más se desviaron este mes. Solo toca el plan de ${esc(mes)}; firmar no depende de esto.</p>
      <ul class="p27-lista">${modelo.items.map(filaHtml).join("")}</ul>
      <div class="p27-pie">
        <p class="p27-kicker">Qué ocurrirá</p>
        <p data-ajm-que>${que}</p>
        ${pendiente ? '<p class="p27-fila-aviso" role="status">Tenéis cambios sin guardar en el plan. Guardadlos o descartadlos en Plan antes de aplicar esto, para no mezclarlos.</p>' : ""}
        ${nota ? `<p class="p27-fila-aviso" role="status">${esc(nota)}</p>` : ""}
        <div class="p27-acciones">
          <button type="button" class="e19-btn e19-btn-primary" data-ajm="aplicar"${lista.length && !pendiente ? "" : " disabled"}>Ajustar ${esc(mes)}</button>
          <button type="button" class="e19-btn e19-btn-secondary" data-ajm="cerrar">Cancelar</button>
        </div>
      </div>
    </div>`;
  }

  function pintarHoja() {
    const dlg = dialogo();
    const calc = calcular(mesAbierto);
    if (!dlg) return;
    dlg.innerHTML = calc ? html(calc) : '<div class="p27-in"><div class="p27-cabeza"><h2 id="ajmTitulo">Ajustar el mes siguiente</h2><button type="button" class="e19-btn e19-btn-secondary p27-cerrar" data-ajm="cerrar" aria-label="Cerrar">×</button></div><p>No hay nada que ajustar ahora.</p></div>';
  }

  function repintarCierre() {
    if (typeof renderCierre === "function") renderCierre();
  }

  function abrir(monthKey) {
    const dlg = dialogo();
    if (!dlg || typeof dlg.showModal !== "function") return;
    elecciones = {};
    nota = "";
    mesAbierto = monthKey;
    pintarHoja();
    if (!dlg.open) dlg.showModal();
    dlg.querySelector('[data-ajm="cerrar"]')?.focus?.();
    root.FinanceMedidor?.anotar?.(MEDIDOR, "vista");
  }

  function escribir(celdas) {
    let escritas = 0;
    celdas.forEach(({ key, monthKey, value }) => {
      if (cuadroMandosStageCell(key, monthKey, value)) escritas += 1;
    });
    if (escritas) saveVisualChanges();
    return escritas;
  }

  function aplicar() {
    const calc = calcular(mesAbierto);
    if (!calc) return;
    if (typeof visualHasPendingChanges === "function" && visualHasPendingChanges()) {
      nota = "Hay cambios sin guardar en el plan: no se ha aplicado nada.";
      pintarHoja();
      return;
    }
    const lista = motor().cambios(calc.modelo, elecciones);
    const escritas = escribir(lista.map((c) => ({ key: c.key, monthKey: c.monthKey, value: c.to })));
    guardarAplicado({ mes: calc.monthKey, siguiente: calc.modelo.mesSiguiente, cambios: lista.map((c) => ({ key: c.key, monthKey: c.monthKey, from: c.from })) });
    root.FinanceMedidor?.anotar?.(MEDIDOR, "accion");
    dialogo()?.close();
    repintarCierre();
    announceStatus(`${nombreMes(calc.modelo.mesSiguiente).replace(/^./, (c) => c.toUpperCase())} ajustado: ${escritas} ${escritas === 1 ? "previsto" : "previstos"}. Se puede deshacer en Cierre.`);
  }

  function deshacer() {
    const aplicado = leerAplicado();
    if (!aplicado) return;
    if (typeof visualHasPendingChanges === "function" && visualHasPendingChanges()) {
      announceStatus("Hay cambios sin guardar en el plan: guardadlos o descartadlos antes de deshacer.");
      return;
    }
    const escritas = escribir(aplicado.cambios.map((c) => ({ key: c.key, monthKey: c.monthKey, value: c.from })));
    guardarAplicado(null);
    repintarCierre();
    announceStatus(`Deshecho: ${escritas} ${escritas === 1 ? "previsto vuelve" : "previstos vuelven"} a lo de antes.`);
  }

  function alPulsar(event) {
    const boton = event.target.closest?.("[data-ajm]");
    if (!boton) return;
    const accion = boton.dataset.ajm;
    if (accion === "abrir") abrir(boton.dataset.ajmMes);
    else if (accion === "deshacer") deshacer();
    else if (accion === "cerrar") dialogo()?.close();
    else if (accion === "aplicar") aplicar();
  }

  function alCambiar(event) {
    const input = event.target.closest?.("input[data-ajm-key]");
    if (!input) return;
    elecciones[input.dataset.ajmKey] = input.value;
    pintarHoja();
    dialogo()?.querySelector(`input[name="${CSS.escape(input.name)}"][value="${CSS.escape(input.value)}"]`)?.focus?.();
  }

  function enganchar() {
    document.addEventListener("click", alPulsar);
    dialogo()?.addEventListener("change", alCambiar);
    root.addEventListener("hashchange", () => { if (dialogo()?.open) dialogo().close(); });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "complete") enganchar();
    else document.addEventListener("DOMContentLoaded", enganchar, { once: true });
  }

  root.ajusteMesEntradaHtml = entradaHtml;
  root.FinanceAjusteMesUi = { abrir, aplicar, deshacer, entradaHtml, calcular };
})(typeof globalThis !== "undefined" ? globalThis : this);
