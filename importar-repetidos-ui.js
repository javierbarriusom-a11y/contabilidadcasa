// Cargos repetidos al importar un extracto (decisiones y pantallas aprobadas por el propietario el 22/12/2026, docs/IMPORTACION_REPETIDOS_REGLA.md):
//   · «Cargos idénticos»: el extracto trae dos o más filas iguales. Se guardan todas salvo que se elija guardar solo una.
//   · «¿Ya los tienes?»: filas iguales a otras ya guardadas y sin saldo que lo demuestre. Una sola pregunta, o una a una.
// La regla vive en canonical-importar-repetidos.js; aquí se le dan los datos, se guarda la respuesta en cada fila de la sesión
// (`row.repetido` = "mismos" | "distintos"; `row.soloUno` = true) y se pinta. Lo usan la revisión v2 y el asistente de siempre.
//
// Script de pantalla: se carga antes de app.js y comparte su ámbito global. Solo declara funciones; nada se ejecuta al cargarse.

function importarRepetidosTieneSaldo(tx) {
  return Boolean(tx) && tx.balance !== null && tx.balance !== undefined && tx.balance !== "" && Number.isFinite(Number(tx.balance));
}

// La identidad sin el número de copia: lo que hace iguales a dos cargos.
function importarRepetidosBase(tx) {
  return transactionIdentity(tx.ocurrencia === undefined ? tx : { ...tx, ocurrencia: undefined });
}

function importarRepetidosCuenta(rows, bankAccount) {
  return bankAccount || (typeof datosImportarSession !== "undefined" && datosImportarSession?.rows === rows ? datosImportarSession.fileMeta?.bankAccount || "" : "");
}

/**
 * Qué se hace con cada fila. No escribe nada.
 * - numero: fila → número de copia con el que se guarda (1 = sin número).
 * - fuera: filas que no se guardan porque se eligió «Guardar solo uno».
 * - dudosas: filas de la pregunta «¿Ya los tienes?», contestadas o no. pendientes: las que faltan.
 * - identicos: grupos de filas iguales con alguna que no estaba guardada.
 */
function importarRepetidosPlan(rows, bankAccount = "") {
  const plan = { numero: new Map(), fuera: new Set(), dudosas: [], pendientes: 0, identicos: [], siMismos: null, siDistintos: null };
  const motor = globalThis.FinanceCanonicalImportarRepetidos;
  const candidatas = (rows || []).filter((row) => row.duplicateDecision !== "duplicado");
  if (!motor || !candidatas.length) return plan;
  const cuenta = importarRepetidosCuenta(rows, bankAccount);
  const claves = candidatas.map((row) => importarRepetidosBase(row.transaction));
  const grupos = new Map();
  claves.forEach((clave, i) => { if (!grupos.has(clave)) grupos.set(clave, []); grupos.get(clave).push(candidatas[i]); });
  const previas = new Map();
  const claveDe = new Map(candidatas.map((row, i) => [row.transaction, claves[i]]));
  (baseData?.transactions || []).forEach((tx) => {
    if (!tx?.date) return;
    const clave = importarRepetidosBase(tx);
    if (!grupos.has(clave)) return;
    claveDe.set(tx, clave);
    if (!previas.has(clave)) previas.set(clave, []);
    previas.get(clave).push(tx);
  });
  const excepciones = {};
  const unicos = [];
  grupos.forEach((filas, clave) => {
    const cuentan = filas.length > 1 && filas[0].soloUno ? filas.slice(0, 1) : filas;
    if (cuentan.length < filas.length) unicos.push(clave);
    if (!previas.has(clave) || !cuentan.every((row) => row.repetido)) return;
    const mismos = cuentan.filter((row) => row.repetido === "mismos").length;
    excepciones[clave] = mismos === cuentan.length || mismos > previas.get(clave).length ? "mismos" : mismos;
  });
  const resultado = motor.clasificar({
    guardados: [...previas.values()].flat(),
    entrantes: candidatas.map((row) => row.transaction),
    identidad: (tx) => claveDe.get(tx) || "",
    cuentaDe: () => null, // la app no acredita de qué cuenta es cada movimiento guardado: a falta de saldo, se pregunta
    // El mismo saldo tras el mismo cargo, y ninguna cuenta que lo contradiga: es el mismo. Sin esto, volver a importar un mes preguntaría por todo.
    mismaOperacion: (previa, tx) => importarRepetidosTieneSaldo(previa) && importarRepetidosTieneSaldo(tx) && (!previa.account || !cuenta || previa.account === cuenta),
    excepciones,
    unicos,
  });
  resultado.grupos.forEach((g) => {
    const filas = g.indices.map((i) => candidatas[i]);
    filas.slice(g.cuentan).forEach((row) => plan.fuera.add(row));
    const cuentan = filas.slice(0, g.cuentan);
    if (g.dudosa) { plan.dudosas.push(...cuentan); if (g.yaEstaban === null) plan.pendientes += cuentan.length; }
    // Las que ya estaban toman el número de una guardada (de su cuenta, si la hay); las nuevas, el primero libre.
    const guardadas = (previas.get(g.clave) || []).slice().sort((a, b) => Number(b.account === cuenta) - Number(a.account === cuenta));
    const numeros = guardadas.map((tx) => (Number.isInteger(tx.ocurrencia) && tx.ocurrencia > 1 ? tx.ocurrencia : 1));
    const usados = new Set(numeros);
    const ya = g.yaEstaban === null ? Math.min(g.cuentan, numeros.length) : g.yaEstaban; // sin contestar no se puede importar: mientras, se cuentan como guardadas
    const orden = cuentan.slice().sort((a, b) => Number(b.repetido === "mismos") - Number(a.repetido === "mismos"));
    let libre = 1;
    orden.forEach((row, i) => {
      if (i < ya) { plan.numero.set(row, numeros[i]); return; }
      while (usados.has(libre)) libre += 1;
      usados.add(libre);
      plan.numero.set(row, libre);
    });
    if (g.enFichero > 1 && g.enFichero > g.guardadas) plan.identicos.push({ filas, soloUno: g.cuentan === 1, centimos: g.centimos });
  });
  plan.siMismos = resultado.dudosos.siMismos;
  plan.siDistintos = resultado.dudosos.siDistintos;
  return plan;
}

// El movimiento tal como se guardaría, con su número de copia si lo lleva.
function importarRepetidosConNumero(plan, row) {
  const numero = plan.numero.get(row) || 1;
  return numero > 1 ? { ...row.transaction, ocurrencia: numero } : row.transaction;
}

function importarRepetidosImporte(centimos) {
  return centimos === null ? "" : `${centimos > 0 ? "+" : ""}${money(centimos / 100, true)}`;
}

function importarRepetidosDia(iso) {
  const [y, m, d] = String(iso || "").slice(0, 10).split("-").map(Number);
  return y && m && d ? `${d} ${new Intl.DateTimeFormat("es-ES", { month: "short" }).format(new Date(y, m - 1, 1)).replace(".", "")}` : "";
}

function importarRepetidosOpcion(id, nombre, valor, titulo, detalle, marcada) {
  return `<label class="imp-v2-saldo imp-rep-opcion"><input type="radio" id="${id}" name="${nombre}" value="${valor}" data-imp-rep="${nombre}"${marcada ? " checked" : ""} />
    <span><strong>${titulo}</strong><small>${detalle}</small></span></label>`;
}

// Las dos tarjetas. `prefijo` separa las de la revisión v2 y las del asistente de siempre: pueden estar a la vez en la página.
function importarRepetidosHtml(session, prefijo) {
  const plan = importarRepetidosPlan(session.rows, session.fileMeta?.bankAccount);
  const sustantivo = (filas, n) => (filas.every((row) => Number(row.transaction.amount) < 0) ? (n === 1 ? "cargo" : "cargos") : n === 1 ? "movimiento" : "movimientos");
  let html = "";
  const n = plan.dudosas.length;
  if (n) {
    const uno = n === 1;
    const todas = (valor) => plan.dudosas.every((row) => row.repetido === valor);
    const { siMismos, siDistintos } = plan;
    const siSon = siMismos.cargos
      ? `${siMismos.cargos === 1 ? "Se añade solo el que sobra" : `Se añaden solo los ${siMismos.cargos} que sobran`}: ${importarRepetidosImporte(siMismos.centimos)}.`
      : uno ? "No se añade." : `No se añade ninguno de los ${n}.`;
    const lista = session.repetidosUnoAUno ? `<ul class="imp-rep-lista">${plan.dudosas.map((row) => {
      const boton = (valor, texto) => `<button type="button" class="e19-btn e19-btn-secondary${row.repetido === valor ? " is-active" : ""}" id="${prefijo}Rep-${valor}-${escapeHtml(row.rowId)}" data-imp-rep-fila="${escapeHtml(row.rowId)}" data-imp-rep-valor="${valor}" aria-pressed="${row.repetido === valor}">${texto}</button>`;
      return `<li><span>${escapeHtml(importarRepetidosDia(row.transaction.date))} · ${escapeHtml(movementDisplayName(row.transaction))} · ${escapeHtml(money(row.transaction.amount, true))}</span><span class="imp-v2-opciones">${boton("mismos", "Es el mismo")}${boton("distintos", "Es otro")}</span></li>`;
    }).join("")}</ul>` : "";
    html += `<div class="mov-v2-card imp-v2-cuadre is-aviso imp-rep" data-imp-rep-tarjeta="dudosas"><div class="mov-v2-section-head"><h3>¿Ya ${uno ? "lo" : "los"} tienes?</h3><span>${plan.pendientes ? `${plan.pendientes} por decidir` : "decidido"}</span></div>
      <p class="mov-v2-meta">${n} ${sustantivo(plan.dudosas, n)} ${uno ? "coincide" : "coinciden"} en fecha, concepto e importe con ${uno ? "otro que ya está guardado" : `${sustantivo(plan.dudosas, 2)} que ya están guardados`}. No puedo saber si ${uno ? "es el mismo" : "son los mismos"}.</p>
      <div role="radiogroup" aria-label="¿Ya ${uno ? "lo" : "los"} tienes?">
        ${importarRepetidosOpcion(`${prefijo}RepMismos`, `${prefijo}Rep`, "mismos", uno ? "Es el mismo" : "Son los mismos", siSon, todas("mismos"))}
        ${importarRepetidosOpcion(`${prefijo}RepDistintos`, `${prefijo}Rep`, "distintos", uno ? "Es otro" : "Son otros", `${uno ? "Se añade" : `Se añaden los ${n}`}: ${importarRepetidosImporte(siDistintos.centimos)}.`, todas("distintos"))}
      </div>${uno ? "" : `
      <button type="button" class="imp-v2-link" id="${prefijo}RepUnoAUno" data-imp-rep-uno-a-uno aria-expanded="${Boolean(session.repetidosUnoAUno)}">${session.repetidosUnoAUno ? "Ocultar la lista" : `Ver los ${n} y decidir uno a uno`}</button>${lista}`}</div>`;
  }
  if (plan.identicos.length) {
    const iguales = plan.identicos.reduce((suma, g) => suma + g.filas.length, 0);
    html += `<div class="mov-v2-card imp-v2-cuadre is-aviso imp-rep" data-imp-rep-tarjeta="identicos"><div class="mov-v2-section-head"><h3>${plan.identicos.every((g) => g.centimos < 0) ? "Cargos" : "Movimientos"} idénticos</h3><span>${iguales} iguales</span></div>
      ${plan.identicos.map((g) => {
        const veces = g.filas.length;
        const tx = g.filas[0].transaction;
        const id = `${prefijo}Igual-${escapeHtml(g.filas[0].rowId)}`;
        const texto = `El extracto trae ${veces} veces ${escapeHtml(movementDisplayName(tx))}, ${escapeHtml(importarRepetidosDia(tx.date))}, ${escapeHtml(money(tx.amount, true))}.`;
        return `<p class="mov-v2-meta" id="${id}-t">${texto}</p><div role="radiogroup" aria-labelledby="${id}-t">
          ${importarRepetidosOpcion(`${id}-todos`, id, "todos", veces === 2 ? "Guardar los dos" : `Guardar los ${veces}`, `Son ${veces === 2 ? "dos" : veces} ${g.centimos < 0 ? "compras" : "ingresos"}. Total: ${importarRepetidosImporte(g.centimos * veces)}.`, !g.soloUno)}
          ${importarRepetidosOpcion(`${id}-uno`, id, "uno", "Guardar solo uno", `${veces === 2 ? "El otro es un error" : "Los otros son un error"} del extracto. Total: ${importarRepetidosImporte(g.centimos)}.`, g.soloUno)}</div>`;
      }).join("")}</div>`;
  }
  return html;
}

// Conecta las tarjetas recién pintadas dentro de `raiz`. `repintar` vuelve a pintar la pantalla; después, el foco vuelve al mismo control.
function importarRepetidosEnlazar(raiz, repintar) {
  const cambiar = (control, aplicar) => {
    if (!datosImportarSession) return;
    aplicar(datosImportarSession);
    datosImportarPersistDraft();
    repintar();
    document.getElementById(control.id)?.focus();
  };
  raiz.querySelectorAll("[data-imp-rep-tarjeta] input[type=radio]").forEach((input) => input.addEventListener("change", () => cambiar(input, (session) => {
    const plan = importarRepetidosPlan(session.rows, session.fileMeta?.bankAccount);
    if (input.closest("[data-imp-rep-tarjeta]").dataset.impRepTarjeta === "dudosas") { plan.dudosas.forEach((row) => { row.repetido = input.value; }); return; }
    const grupo = plan.identicos.find((g) => input.name.endsWith(`Igual-${g.filas[0].rowId}`));
    grupo?.filas.forEach((row) => { row.soloUno = input.value === "uno"; });
  })));
  raiz.querySelectorAll("[data-imp-rep-fila]").forEach((boton) => boton.addEventListener("click", () => cambiar(boton, (session) => {
    const row = session.rows.find((item) => item.rowId === boton.dataset.impRepFila);
    if (row) row.repetido = boton.dataset.impRepValor;
  })));
  raiz.querySelectorAll("[data-imp-rep-uno-a-uno]").forEach((boton) => boton.addEventListener("click", () => cambiar(boton, (session) => { session.repetidosUnoAUno = !session.repetidosUnoAUno; })));
}
