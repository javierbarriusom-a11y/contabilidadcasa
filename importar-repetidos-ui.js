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
 * - numero: fila → número de copia con el que se guarda (1 = sin número). previa: fila → la guardada que es, si ya estaba.
 * - fuera: filas que no se guardan porque se eligió «Guardar solo uno».
 * - dudosas: filas de la pregunta «¿Ya los tienes?», contestadas o no. pendientes: las que faltan por contestar.
 * - identicos: grupos de filas iguales con alguna que no estaba guardada.
 */
function importarRepetidosPlan(rows, bankAccount = "") {
  const plan = { numero: new Map(), previa: new Map(), fuera: new Set(), dudosas: [], pendientes: 0, identicos: [], siMismos: null, siDistintos: null, cuenta: "" };
  const motor = globalThis.FinanceCanonicalImportarRepetidos;
  const candidatas = (rows || []).filter((row) => row.duplicateDecision !== "duplicado");
  if (!motor || !candidatas.length) return plan;
  const cuenta = importarRepetidosCuenta(rows, bankAccount);
  plan.cuenta = cuenta;
  // El mismo saldo tras el mismo cargo, y ninguna cuenta que lo contradiga: es el mismo. Sin esto, volver a importar un mes preguntaría por todo.
  const esLaMisma = (previa, tx) => importarRepetidosTieneSaldo(previa) && importarRepetidosTieneSaldo(tx) && (!previa.account || !cuenta || previa.account === cuenta);
  // El importe, redondeado como en la identidad: un resto de coma flotante no hace distinto un cargo.
  const ficha = (tx, clave) => ({ tx, clave, date: tx.date, amount: round2(Number(tx.amount)) });

  const grupos = new Map();
  candidatas.forEach((row) => {
    const clave = importarRepetidosBase(row.transaction);
    if (!grupos.has(clave)) grupos.set(clave, { filas: [], todas: [], previas: [] });
    grupos.get(clave).filas.push(row);
  });
  (baseData?.transactions || []).forEach((tx) => { if (tx?.date) grupos.get(importarRepetidosBase(tx))?.todas.push(tx); });

  const excepciones = {};
  const unicos = [];
  grupos.forEach((g, clave) => {
    // Si la cuenta del extracto ya tiene alguno guardado, los de otro banco son otros cargos: no explican estas filas.
    const propias = Boolean(cuenta) && g.todas.some((tx) => tx.account === cuenta);
    const orden = (tx) => (esLaMisma(tx, g.filas[0].transaction) ? 0 : 3) + (tx.account === cuenta ? 0 : tx.account ? 2 : 1);
    g.previas = g.todas.filter((tx) => !propias || !tx.account || tx.account === cuenta).sort((a, b) => orden(a) - orden(b));
    g.cuentan = g.filas.length > 1 && g.filas[0].soloUno ? g.filas.slice(0, 1) : g.filas;
    if (g.cuentan.length < g.filas.length) unicos.push(clave);
    g.filas.slice(g.cuentan.length).forEach((row) => plan.fuera.add(row));
    // Las primeras quedan explicadas por el saldo; la pregunta es solo por las demás.
    const seguras = Math.min(g.cuentan.length, g.previas.filter((tx) => esLaMisma(tx, g.filas[0].transaction)).length);
    g.resto = g.cuentan.slice(seguras);
    const mismos = g.resto.filter((row) => row.repetido === "mismos").length;
    if (g.previas.length > seguras && g.resto.length && g.resto.every((row) => row.repetido)) excepciones[clave] = Math.min(mismos, g.previas.length - seguras);
  });

  const resultado = motor.clasificar({
    guardados: [...grupos].flatMap(([clave, g]) => g.previas.map((tx) => ficha(tx, clave))),
    entrantes: candidatas.map((row) => ficha(row.transaction, importarRepetidosBase(row.transaction))),
    identidad: (fila) => fila.clave,
    cuentaDe: () => null, // la app no acredita de qué cuenta es cada movimiento guardado: a falta de saldo, se pregunta
    mismaOperacion: (previa, fila) => esLaMisma(previa.tx, fila.tx),
    excepciones,
    unicos,
  });
  resultado.grupos.forEach((r) => {
    const g = grupos.get(r.clave);
    if (r.dudosa) {
      plan.dudosas.push(...g.resto);
      plan.pendientes += g.resto.filter((row) => !row.repetido).length;
    }
    // Las que ya estaban toman el número de una guardada; las nuevas, el primero libre. Sin contestar no se puede importar: mientras, se cuentan como guardadas.
    const ya = r.yaEstaban === null ? Math.min(g.cuentan.length, g.previas.length) : r.yaEstaban;
    const usados = new Set(g.todas.map(importarRepetidosNumero));
    const seguras = g.cuentan.length - g.resto.length;
    const orden = [...g.cuentan.slice(0, seguras), ...g.resto.slice().sort((a, b) => Number(b.repetido === "mismos") - Number(a.repetido === "mismos"))];
    let libre = 1;
    orden.forEach((row, i) => {
      if (i < ya) { plan.numero.set(row, importarRepetidosNumero(g.previas[i])); plan.previa.set(row, g.previas[i]); return; }
      while (usados.has(libre)) libre += 1;
      usados.add(libre);
      plan.numero.set(row, libre);
    });
    if (r.enFichero > 1 && r.enFichero > g.previas.length) plan.identicos.push({ filas: g.filas, soloUno: r.cuentan === 1, centimos: r.centimos });
  });
  plan.siMismos = resultado.dudosos.siMismos;
  plan.siDistintos = resultado.dudosos.siDistintos;
  return plan;
}

function importarRepetidosNumero(tx) {
  return Number.isInteger(tx.ocurrencia) && tx.ocurrencia > 1 ? tx.ocurrencia : 1;
}

// El movimiento tal como se guardaría, con su número de copia si lo lleva.
function importarRepetidosConNumero(plan, row) {
  const numero = plan.numero.get(row) || 1;
  return numero > 1 ? { ...row.transaction, ocurrencia: numero } : row.transaction;
}

// La pregunta de «posible duplicado» sobra en una fila que no se va a guardar o que ya estaba guardada tal cual. Las nuevas sí la hacen, aunque sean copias.
// La de una compra anotada a mano no sobra: contesta otra cosa.
function importarRepetidosSinDuplicado(plan, row) {
  return plan.fuera.has(row) || (!row.capturePair && plan.previa.has(row));
}

// Otra cuenta es otra pregunta: las respuestas de «¿Ya los tienes?» no valen al cambiarla.
function importarRepetidosOlvidar(session) {
  session.rows.forEach((row) => { row.repetido = null; });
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
    const linea = (row) => `${importarRepetidosDia(row.transaction.date)} · ${movementDisplayName(row.transaction)} · ${money(row.transaction.amount, true)}`;
    const lista = session.repetidosUnoAUno ? `<ul class="imp-rep-lista">${plan.dudosas.map((row) => {
      const boton = (valor, texto) => `<button type="button" class="e19-btn e19-btn-secondary${row.repetido === valor ? " is-active" : ""}" id="${prefijo}Rep-${valor}-${escapeHtml(row.rowId)}" data-imp-rep-fila="${escapeHtml(row.rowId)}" data-imp-rep-valor="${valor}" aria-pressed="${row.repetido === valor}" aria-label="${escapeHtml(`${texto}: ${linea(row)}`)}">${texto}</button>`;
      return `<li><span>${escapeHtml(linea(row))}</span><span class="imp-v2-opciones">${boton("mismos", "Es el mismo")}${boton("distintos", "Es otro")}</span></li>`;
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
          ${importarRepetidosOpcion(`${id}-todos`, id, "todos", veces === 2 ? "Guardar los dos" : `Guardar los ${veces}`, `Son ${veces === 2 ? "dos" : veces} ${g.centimos < 0 ? "compras" : g.centimos ? "ingresos" : "movimientos"}. Total: ${importarRepetidosImporte(g.centimos * veces)}.`, !g.soloUno)}
          ${importarRepetidosOpcion(`${id}-uno`, id, "uno", "Guardar solo uno", `${veces === 2 ? "El otro es un error" : "Los otros son un error"} del extracto. Total: ${importarRepetidosImporte(g.centimos)}.`, g.soloUno)}</div>`;
      }).join("")}</div>`;
  }
  return html;
}

// Conecta las tarjetas recién pintadas dentro de `raiz`. Contestar repinta las dos caras (el asistente y, en una microtarea, la v2); después, el foco vuelve.
function importarRepetidosEnlazar(raiz) {
  const cambiar = (control, aplicar) => {
    if (!datosImportarSession) return;
    aplicar(datosImportarSession);
    datosImportarPersistDraft();
    renderDatosImportar();
    // Si la pregunta ya no hace falta, el foco va a la fila que se ha dado por duplicada.
    queueMicrotask(() => (document.getElementById(control.id) || raiz.querySelector("[data-imp-v2-dup], [data-datos-importar-duplicate]"))?.focus());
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
