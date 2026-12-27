"use strict";
// La pregunta de G2-b: las versiones de un mismo elemento, una tarjeta y un botón para cada una, sin ninguna preseleccionada (pestana-decidir.js decide cuándo y qué se escribe).
(function attachDecidir(root) {
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const mesTexto = (clave) => { const [anyo, mes] = String(clave || "").split("-"); return MESES[Number(mes) - 1] ? `${MESES[Number(mes) - 1]} de ${anyo}` : ""; };
  const ALMACENES = {
    projects: "Proyecto", decisionEvents: "Decisión", debtContractHiddenExampleIds: "Contrato oculto", deletedPlanningRows: "Partida quitada", seriesOverrides: "Ajuste de una partida",
    rowLabelOverrides: "Nombre de una partida", budgetPartidaOverrides: "Presupuesto de una partida", budgetSurplusChoices: "Sobrante del presupuesto", incomeActuals: "Ingreso real",
    expenseActuals: "Gasto real", movementMappings: "Partida de un movimiento", movementActionTypes: "Tipo de un movimiento", receiptAttachments: "Justificante de un movimiento",
  };
  const CAMPOS = { label: "Nombre", monthKey: "Mes", sectionName: "Grupo", plannedValue: "Importe", amount: "Importe", planned: "Previsto", name: "Nombre", day: "Día", date: "Fecha", note: "Nota" };
  const DINERO = new Set(["plannedValue", "amount", "planned"]);
  const campoTexto = (campo, valor) => (valor === undefined || valor === null || valor === "" ? "sin dato" : DINERO.has(campo) ? money(Number(valor), true) : campo === "monthKey" ? mesTexto(valor) : String(valor));

  /** Nombre de la partida a la que apunta una clave («expense|id», «id|mes»…), si se conoce. */
  function nombreDe(clave) {
    const filas = ["income", "expense"].flatMap((tipo) => availableSeriesRows(tipo));
    const fila = filas.find((f) => [seriesKeyForRow(f), String(f.id).toLocaleLowerCase("es")].some((id) => clave === id || clave.toLocaleLowerCase("es").startsWith(`${id}|`)));
    return fila ? displayLabelForRow(fila) : "";
  }

  /** Qué es, de cuándo, y cómo se lee cada versión: un titular, lo que la distingue y el texto de su botón. */
  function describir(pregunta) {
    const items = pregunta.versiones.map((v) => Object.entries(v.valores).sort(([x], [y]) => x.localeCompare(y)));
    const todos = items.flat();
    const clave = pregunta.clave || todos[0]?.[0] || "";
    const primero = todos.find(([, item]) => item?.label || item?.name)?.[1];
    const meses = new Set(pregunta.serie ? todos.map(([k]) => k.match(/\b\d{4}-\d{2}\b/)?.[0]) : [clave.match(/\b\d{4}-\d{2}\b/)?.[0]]);
    const mes = meses.size === 1 ? mesTexto([...meses][0]) : "";
    const titulo = primero?.label || primero?.name || nombreDe(clave) || ALMACENES[pregunta.almacen] || "Un dato";
    const esObjeto = todos.some(([, item]) => item && typeof item === "object");
    const difieren = esObjeto && !pregunta.serie ? [...new Set(todos.flatMap(([, item]) => Object.keys(item)))].filter((campo) => new Set(items.filter((i) => i.length).map((i) => JSON.stringify(i[0][1][campo]))).size > 1) : [];
    const principal = todos.map(([, item]) => ["plannedValue", "amount", "planned"].find((campo) => item?.[campo] !== undefined)).find(Boolean);
    const versiones = items.map((lista) => {
      if (!lista.length) return { valor: "Quitada", detalles: [], quitada: true };
      const [, item] = lista[0];
      if (pregunta.serie) return { valor: lista.map(([, fila]) => campoTexto("plannedValue", fila.plannedValue)).filter((v, i, x) => x.indexOf(v) === i).join(" · "), detalles: meses.size === 1 && lista.length === 1 ? [] : lista.slice(0, 6).map(([, fila]) => `${mesTexto(fila.monthKey || fila.startMonthKey)}: ${campoTexto("plannedValue", fila.plannedValue)}`).concat(lista.length > 6 ? [`y ${lista.length - 6} meses más`] : []) };
      if (!esObjeto) return { valor: /Actuals$/.test(pregunta.almacen) ? money(Number(item), true) : pregunta.almacen === "movementMappings" ? nombreDe(String(item)) || String(item) : item === true ? "Sí" : String(item), detalles: [] };
      const conocidos = difieren.filter((campo) => CAMPOS[campo] && campo !== principal);
      return { valor: principal ? campoTexto(principal, item[principal]) : campoTexto("", item.name || item.label || ALMACENES[pregunta.almacen]),
        detalles: [...conocidos.map((campo) => `${CAMPOS[campo]}: ${campoTexto(campo, item[campo])}`), ...(difieren.some((campo) => !CAMPOS[campo]) ? ["Cambian también otros datos"] : [])] };
    });
    const deAqui = pregunta.versiones.some((v) => v.pestana === PESTANA_ID);
    const etiquetas = pregunta.versiones.map((v, i) => (v.posterior ? "Ahora en la app" : v.pestana === PESTANA_ID ? "En esta pestaña" : deAqui || i > 0 ? "En la otra pestaña" : "En una pestaña"));
    const repetidas = new Set(versiones.map((v) => v.valor)).size < versiones.length;
    const una = (e) => ({ "En esta pestaña": "la de esta pestaña", "En la otra pestaña": "la de la otra pestaña", "En una pestaña": "la primera" })[e] || "lo que hay ahora en la app";
    versiones.forEach((v, i) => {
      v.etiqueta = etiquetas[i];
      v.boton = v.quitada ? "Dejarla quitada" : `Quedarme con ${repetidas ? una(etiquetas[i]) : v.valor}`;
      v.cuando = pregunta.versiones[i].cuando;
    });
    return { titulo, mes, versiones };
  }

  function cuandoTexto(iso) {
    if (!iso) return "";
    const fecha = new Date(iso), hora = fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    return `Cambiado ${fecha.toDateString() === new Date().toDateString() ? "hoy" : `el ${fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long" })}`} a las ${hora}`;
  }

  let dialogo = null, foco = null, pregunta = null, hechas = 0, eligiendo = false;

  function crear() {
    dialogo = document.createElement("dialog");
    dialogo.id = "decidirDialogo";
    dialogo.className = "startup-recovery-dialog";
    dialogo.setAttribute("aria-labelledby", "decidirTitulo");
    document.body.append(dialogo);
    dialogo.addEventListener("cancel", (event) => { event.preventDefault(); if (!eligiendo) despues(); }); // Escape es «Decidir más tarde»
    dialogo.addEventListener("click", (event) => {
      const boton = event.target.closest?.("[data-decidir]");
      if (!boton || eligiendo) return;
      if (boton.dataset.decidir === "despues") despues(); else elegir(Number(boton.dataset.decidir));
    });
  }

  const pendientes = () => decidirPreguntas().filter((p) => !decidir.despues.has(p.firma));

  function pintar(aviso = "") {
    const lista = pendientes();
    if (!lista.length) { cerrar(); return; }
    [pregunta] = lista;
    const { titulo, mes, versiones } = describir(pregunta), total = hechas + lista.length;
    const cuantas = { 2: "dos", 3: "tres", 4: "cuatro" }[versiones.length] || versiones.length;
    const loDemas = !guardadosFallidos.size && !pestana.choque;
    dialogo.innerHTML = `<div class="startup-recovery-card">
      <p class="panel-kicker">Dos pestañas abiertas${total > 1 ? ` · ${hechas + 1} de ${total}` : ""}</p>
      <h2 id="decidirTitulo" tabindex="-1">Has cambiado lo mismo en dos pestañas</h2>
      <p>«${escapeHtml(titulo)}»${mes ? ` de ${mes}` : ""} tiene ${cuantas} versiones. Hasta que elijas, no se pierde ninguna.</p>
      <div class="startup-recovery-comparison">${versiones.map((v) => `<article><span>${v.etiqueta}</span><strong>${escapeHtml(v.valor)}</strong><small>${[cuandoTexto(v.cuando), ...v.detalles].filter(Boolean).map(escapeHtml).join("<br>")}</small></article>`).join("")}
      ${loDemas ? "<p>Lo demás que has cambiado en las dos pestañas ya está guardado.</p>" : ""}</div>
      <p class="data-hint" role="alert">${escapeHtml(aviso)}</p>
      <div class="startup-recovery-actions">${versiones.map((v, i) => `<button type="button" class="secondary-button" data-decidir="${i}">${escapeHtml(v.boton)}</button>`).join("")}<button type="button" class="secondary-button" data-decidir="despues">Decidir más tarde</button></div></div>`;
    if (!dialogo.open) dialogo.showModal();
    const titular = dialogo.querySelector("h2");
    titular.style.setProperty("outline", "none", "important"); // no es un control: el recuadro taparía el texto, como en la pregunta de recuperación
    titular.focus(); // desde el principio, y sin que un Intro elija versión
  }

  function cerrar() {
    if (dialogo.open) dialogo.close();
    dialogo.replaceChildren();
    decidir.abierta = false;
    hechas = 0;
    pregunta = null;
    const vuelve = foco?.isConnected ? foco : foco?.id && qs(foco.id);
    if (vuelve) vuelve.focus({ preventScroll: true });
    foco = null;
  }

  function despues() {
    pendientes().forEach((p) => decidir.despues.add(p.firma)); // no se vuelve a preguntar por ninguna hasta abrir la app otra vez
    cerrar();
  }

  async function elegir(cual) {
    eligiendo = true;
    dialogo.querySelectorAll("button").forEach((boton) => { boton.disabled = true; });
    let aviso = "";
    try {
      await decidirElegir(pregunta, cual);
      hechas += 1;
    } catch (error) {
      if (!(error instanceof DecisionVieja)) { console.error(error.cause || error); aviso = error.name === "NoGuardado" ? error.message : "No se pudo guardar."; }
    }
    eligiendo = false;
    if (dialogo.open) pintar(aviso); // si se ha ocultado mientras, no se vuelve a enseñar
  }

  root.decidirPreguntar = () => {
    if (!dialogo) crear();
    foco = document.activeElement === document.body ? null : document.activeElement;
    pintar();
  };
  /** Ha cambiado la cuenta: ni el contenido ni los botones de la anterior siguen a la vista. */
  root.decidirOcultar = () => { if (dialogo?.open) cerrar(); };
  /** Otra pestaña ha decidido o cambiado algo: si es lo que se está preguntando, se vuelve a pintar con lo de ahora. */
  root.decidirAlDia = () => {
    if (!dialogo?.open || eligiendo) return;
    pestanaPonerseAlDia();
    if (decidirPreguntas().find((p) => p.id === pregunta?.id)?.firma !== pregunta?.firma) pintar();
  };
})(globalThis);
