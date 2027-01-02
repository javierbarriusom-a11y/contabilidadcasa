// Rediseño · fase A4, PR-2 (docs/rediseno/HANDOFF.md §5 «E1 · Importar», referencias/png/Importar.png e
// ImportarDesktop.png).
//
// Importar v2, en Registrar › Importar extracto: elegir el fichero, revisarlo con su cuadre y confirmar, con deshacer.
// Solo se ve con el tema v2 (<html data-tema="v2">); sin la bandera este fichero no pinta nada.
//
// No es un importador nuevo: es otra cara del mismo asistente (datosImportarSession, app.js). Lee el fichero con el
// mismo input y los mismos perfiles de extracto (WP-51), marca duplicados y capturas a mano con las mismas piezas
// (WP-53), importa con datosImportarApply dentro del mismo lote reversible y con la misma confirmación, y el cuadre
// sale del motor de saldos que ya existe (canonical-balance-pulse.js, statementContinuity). Lo que cambia, por decisión
// del hogar del 21/10/2026 (ESTADO.md §3b, P17 y P18):
//   · los duplicados SEGUROS (misma fecha, mismo importe y mismo concepto que algo ya registrado) se descartan solos,
//     tachados y con «No es duplicado»; los parecidos (otro día u otro texto) y las capturas a mano siguen preguntando;
//   · lo que no tiene partida se importa igual y espera en la bandeja de Movimientos («¿partida?»).
// El cuadre (P11): si el extracto trae saldos y no cuadran, no se importa; sin saldos, se importa con aviso.
// El asistente de siempre sigue entero tras «Ver el asistente de siempre».
// Lo que la referencia enseña y aún no existe va plegado en una línea, sin construirlo aquí. La cobertura tras importar
// (XDA-04 PR-2, cobertura-ui.js) va bajo el cuadre, como en ImportarDesktop.png.
// Script clásico con defer, cargado antes de app.js (mismo scope global que el resto de views/*.js).

const IMP_V2_CLASSIC_CLASS = "imp-v2-clasico";
const IMP_V2_PREVIEW = 8;

let impV2ShowAll = false;
let impV2ToqueEn = null; // XDA-02 · PR-1: cuándo se pulsó «Importar» fuera de esta pantalla (performance.now())

function impV2Active() {
  return document.documentElement.dataset.tema === "v2";
}

function impV2Icon(path) {
  return `<svg class="mov-v2-ico" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

function impV2ShortDate(iso) {
  const [, month, day] = String(iso || "").slice(0, 10).split("-");
  return day && month ? `${day}/${month}` : "—";
}

function impV2Amount(amount) {
  const value = Number(amount || 0);
  return `${value > 0 ? "+" : ""}${money(value, true)}`;
}

function impV2HasBalance(row) {
  return row && row.balance !== null && row.balance !== undefined && row.balance !== "" && Number.isFinite(Number(row.balance));
}

// Duplicado seguro: algo ya registrado con la misma fecha, el mismo importe y el mismo concepto. Otro día u otro texto
// puede ser un cargo legítimo repetido, así que esos siguen preguntando.
function impV2SafeDuplicate(row) {
  if (row.capturePair) return false;
  const tx = row.transaction;
  const key = movementMappingKey(tx);
  return (row.duplicates || []).some((existing) => existing.date === tx.date && round2(existing.amount) === round2(tx.amount) && movementMappingKey(existing) === key);
}

// Marca los duplicados seguros que aún no tienen decisión. Nunca pisa una decisión ya tomada: «No es duplicado» deja la
// fila en «distinto» y no se vuelve a marcar.
function impV2MarkSafeDuplicates(session) {
  let changed = false;
  // Uno a uno: cada movimiento guardado explica una sola fila. Con una guardada y dos en el extracto, la segunda se pregunta.
  const libres = (row) => (row.duplicates || []).filter((existing) => !usados.has(existing) && impV2SafeDuplicate({ transaction: row.transaction, duplicates: [existing] }));
  const usados = new Set();
  const plan = importarRepetidosPlan(session.rows);
  session.rows.filter((row) => row.duplicateDecision === "duplicado").forEach((row) => { const [existing] = libres(row); if (existing) usados.add(existing); });
  session.rows.forEach((row) => {
    // Si se contestó «Es otro», el parecido se pregunta: una regla automática no anula la respuesta.
    if (row.duplicateDecision || row.capturePair || row.repetido === "distintos" || importarRepetidosSinDuplicado(plan, row)) return;
    const [existing] = libres(row);
    if (!existing) return;
    usados.add(existing);
    row.duplicateDecision = "duplicado";
    changed = true;
  });
  if (changed) datosImportarPersistDraft();
  return changed;
}

function impV2NeedsDecision(row, plan) {
  return !(plan && importarRepetidosSinDuplicado(plan, row)) && !row.duplicateDecision && (Boolean(row.capturePair) || (row.duplicates || []).length > 0);
}

function impV2Counts(session) {
  const rows = session.rows;
  const included = datosImportarIncludedTransactions(rows);
  const plan = importarRepetidosPlan(rows);
  const discarded = rows.filter((row) => row.duplicateDecision === "duplicado").length + plan.fuera.size;
  const pending = rows.filter((row) => impV2NeedsDecision(row, plan)).length;
  // Las filas idénticas a otras ya guardadas (el mes entero importado otra vez) no son duplicados por decidir: se funden
  // sin repetirse. Se cuentan aparte y no van a la bandeja otra vez (ensayo del cierre, 29/10/2026).
  const yaGuardados = new Set((baseData?.transactions || []).map(transactionIdentity));
  const yaEstaban = included.filter((transaction) => yaGuardados.has(transactionIdentity(transaction))).length;
  const withoutPartida = rows.filter((row) => !plan.fuera.has(row) && row.duplicateDecision !== "duplicado" && row.duplicateDecision !== "misma" && impV2Prior(row, plan)?.status !== "regla-previa" && !yaGuardados.has(transactionIdentity(importarRepetidosConNumero(plan, row)))).length;
  return { repetidos: plan, included: included.length, nuevos: included.length - yaEstaban, yaEstaban, discarded, pending, withoutPartida };
}

function impV2ImportarLabel(counts) {
  if (!counts.yaEstaban) return `Importar ${counts.included} ${counts.included === 1 ? "movimiento" : "movimientos"}`;
  return counts.nuevos ? `Importar ${counts.nuevos} ${counts.nuevos === 1 ? "movimiento nuevo" : "movimientos nuevos"}` : "Importar (no hay movimientos nuevos)";
}

// Las filas con saldo en orden cronológico: el del fichero si encadena, o al revés (muchos bancos ponen lo último arriba).
function impV2Cronologico(rows) {
  const withBalance = rows.filter((row) => impV2HasBalance(row) && Number.isFinite(Number(row.amount)));
  const ordered = new Set(withBalance.map((row) => Number(row.statementOrder || 0))).size > 1
    ? withBalance.slice().sort((a, b) => Number(a.statementOrder || 0) - Number(b.statementOrder || 0))
    : withBalance.slice();
  const chains = (list) => list.every((row, index) => !index || Math.abs(round2(Number(list[index - 1].balance) + Number(row.amount)) - Number(row.balance)) <= 0.02);
  if (chains(ordered)) return ordered;
  const reversed = ordered.slice().reverse();
  return chains(reversed) ? reversed : ordered.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

// Mes a mes (petición del hogar del 1/11/2026, antes del primer cierre): qué confirma o completa el extracto en cada mes
// que trae. «Ya estaban» son las filas idénticas a otras guardadas; «solo en la app», lo de esa cuenta y ese mes que el
// extracto no trae, y solo se cuenta si el periodo exportado cubre el mes entero. Un mes firmado NUNCA se actualiza
// solo: si el extracto lo contradice se dice y se lleva a Cierre para reabrirlo (la firma tiene que seguir valiendo).
function impV2Meses(session) {
  const mesDe = (tx) => tx.month || String(tx.date || "").slice(0, 7);
  const rows = session.rows.map((row) => row.transaction);
  const plan = importarRepetidosPlan(session.rows);
  const identidad = (row) => transactionIdentity(importarRepetidosConNumero(plan, row));
  const guardadas = new Set((baseData?.transactions || []).map(transactionIdentity));
  const delFichero = new Set(session.rows.map(identidad));
  const cuenta = session.fileMeta.bankAccount || "";
  const periodo = globalThis.FinanceCobertura?.sesion?.(session) || null;
  const cronologico = impV2Cronologico(rows);
  const meses = [...new Set(rows.map(mesDe).filter(Boolean))].sort().reverse();
  return meses.map((mes) => {
    const delMes = session.rows.filter((row) => mesDe(row.transaction) === mes);
    const entran = delMes.filter((row) => row.duplicateDecision !== "duplicado" && !plan.fuera.has(row));
    const yaEstaban = entran.filter((row) => guardadas.has(identidad(row))).length;
    const nuevos = entran.length - yaEstaban;
    const descartados = delMes.length - entran.length;
    const ultimo = cronologico.filter((tx) => mesDe(tx) === mes).at(-1);
    const [y, m] = mes.split("-").map(Number);
    const finMes = `${mes}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
    const completo = Boolean(periodo && periodo.from <= `${mes}-01` && periodo.to >= finMes);
    const soloApp = cuenta && completo
      ? (baseData?.transactions || []).filter((tx) => tx.account === cuenta && mesDe(tx) === mes && !delFichero.has(transactionIdentity(tx))).length
      : null;
    const firmado = isSignedClosedMonthKey(mes);
    // Antes de que empiece el plan no hay partidas: los movimientos entran como historial (días de cargo, presupuesto por
    // categorías, análisis), pero ese mes no tiene reales que poner al día.
    const enPlan = (baseData?.monthlyPlanning?.months || []).some((month) => month.key === mes);
    let tono = "ok";
    let veredicto;
    if (firmado) {
      const difiere = nuevos > 0 || soloApp > 0;
      tono = difiere ? "aviso" : "ok";
      veredicto = difiere ? "Firmado con diferencias: no cambia solo; para corregirlo, reábrelo en Cierre" : "Firmado y confirmado";
    } else if (!completo) {
      tono = "neutro";
      veredicto = nuevos ? `El extracto no cubre el mes entero; entran ${nuevos}` : "El extracto no cubre el mes entero";
    } else if (!nuevos) {
      veredicto = "Confirmado: ya estaba todo";
    } else if (!yaEstaban) {
      veredicto = "Nuevo: entra entero";
    } else {
      veredicto = `Se completa: ${nuevos} ${nuevos === 1 ? "nuevo" : "nuevos"}`;
    }
    if (!firmado && soloApp > 0) tono = "aviso";
    return { mes, enExtracto: delMes.length, yaEstaban, nuevos, descartados, saldoFin: ultimo ? Number(ultimo.balance) : null, completo, soloApp, firmado, enPlan, tono, veredicto };
  });
}

function impV2MesNombre(mes) {
  const [y, m] = String(mes).split("-").map(Number);
  return `${new Intl.DateTimeFormat("es-ES", { month: "long" }).format(new Date(y, m - 1, 1))} ${y}`;
}

function impV2MesesHtml(session) {
  const meses = impV2Meses(session);
  if (!meses.length) return "";
  const cuenta = session.fileMeta.bankAccount || "";
  const resumen = [
    ["Confirmado", "confirmado", "confirmados"], ["Nuevo", "nuevo", "nuevos"], ["Se completa", "se completa", "se completan"],
    ["El extracto no cubre", "incompleto", "incompletos"], ["Firmado y", "firmado y confirmado", "firmados y confirmados"], ["Firmado con", "firmado con diferencias", "firmados con diferencias"],
  ].map(([inicio, uno, varios]) => {
    const n = meses.filter((item) => item.veredicto.startsWith(inicio)).length;
    return n ? `${n} ${n === 1 ? uno : varios}` : "";
  }).filter(Boolean).join(" · ");
  const filas = meses.map((item) => {
    const soloApp = item.soloApp > 0 ? `<small>${item.soloApp} en la app que el extracto no trae: ¿anotados a mano o de otra cuenta? Míralos en Movimientos.</small>` : "";
    const fueraPlan = item.enPlan ? "" : "<small>Historial: antes de que empiece el plan.</small>";
    const incompleto = !item.completo && !item.firmado ? "<small>Si exportaste el mes entero, ajústalo en «¿Qué periodo exportaste?».</small>" : "";
    const cierre = item.firmado && item.tono === "aviso" ? ` <button type="button" class="imp-v2-link" data-imp-v2-nav="cierre">Ir a Cierre</button>` : "";
    return `<tr class="is-${item.tono}">
      <th scope="row">${escapeHtml(impV2MesNombre(item.mes))}</th>
      <td data-imp-v2-col="Del extracto">${item.enExtracto}</td>
      <td data-imp-v2-col="Ya estaban">${item.yaEstaban}</td>
      <td data-imp-v2-col="Nuevos">${item.nuevos}${item.descartados ? ` <small>(${item.descartados} descartado${item.descartados === 1 ? "" : "s"})</small>` : ""}</td>
      <td data-imp-v2-col="Saldo a fin de mes">${item.saldoFin === null ? "—" : escapeHtml(money(item.saldoFin, true))}</td>
      <td class="imp-v2-veredicto">${escapeHtml(item.veredicto)}${cierre}${soloApp}${incompleto}${fueraPlan}</td>
    </tr>`;
  }).join("");
  const historial = meses.some((item) => !item.enPlan)
    ? " Los meses de historial, antes de que empiece el plan, no tienen partidas: sus movimientos entran y sirven para los días de cargo, el presupuesto por categorías y el análisis, pero no ponen reales."
    : "";
  const nota = (cuenta
    ? "«Ya estaban»: idénticos a lo que tenías. Los meses sin firmar se ponen al día al importar; los firmados no cambian."
    : "Elige la cuenta para comparar también al revés: lo que la app tiene de ese mes y el extracto no trae.") + historial;
  return `<details class="mov-v2-card imp-v2-meses" open>
    <summary><strong>Mes a mes</strong> <span class="mov-v2-meta">${meses.length} ${meses.length === 1 ? "mes" : "meses"}: ${escapeHtml(resumen)}</span></summary>
    <div class="imp-v2-meses-scroll"><table class="imp-v2-meses-tabla">
      <thead><tr><th scope="col">Mes</th><th scope="col">Del extracto</th><th scope="col">Ya estaban</th><th scope="col">Nuevos</th><th scope="col">Saldo a fin de mes</th><th scope="col">Veredicto</th></tr></thead>
      <tbody>${filas}</tbody>
    </table></div>
    <p class="mov-v2-meta">${escapeHtml(nota)}</p>
  </details>`;
}

// Cuadre: saldo inicial + movimientos = saldo final. Las rupturas las da el motor de saldos (statementContinuity, que
// prueba los dos órdenes); las cifras, el orden que encadena sin rupturas.
function impV2Cuadre(session) {
  const rows = session.rows.map((row) => row.transaction);
  const withBalance = rows.filter((row) => impV2HasBalance(row) && Number.isFinite(Number(row.amount)));
  if (withBalance.length < 2) return { status: "sin-saldos" };
  const engine = globalThis.FinanceCanonicalBalancePulse;
  const continuity = engine?.statementContinuity ? engine.statementContinuity(rows) : { checked: 0, gaps: [] };
  if (continuity.gaps.length) return { status: "no-cuadra", gaps: continuity.gaps };
  const chrono = impV2Cronologico(rows);
  const first = chrono[0];
  const last = chrono.at(-1);
  const initial = round2(Number(first.balance) - Number(first.amount));
  const final = round2(Number(last.balance));
  return { status: "cuadra", initial, final, movements: round2(final - initial), from: first.date, to: last.date };
}

// La partida puesta a un movimiento concreto es suya, no de su copia: para las copias se mira con su número.
function impV2Prior(row, plan) {
  return (plan?.numero.get(row) || 1) > 1 ? datosImportarPriorClassification(importarRepetidosConNumero(plan, row)) : row.prior;
}

function impV2State(row, plan) {
  const tx = row.transaction;
  if (plan?.fuera.has(row)) return { kind: "dup", text: "repetido en el extracto: se guarda solo uno" };
  if (plan?.dudosas.includes(row) && row.repetido !== "distintos" && !(row.capturePair && !row.duplicateDecision)) {
    if (!row.repetido) return { kind: "duda", text: "igual que uno guardado: decide en «¿Ya los tienes?»" };
    const [antes, ahora] = [plan.previa.get(row)?.account, plan.cuenta];
    if (plan.previa.has(row)) return { kind: "dup", text: antes && ahora && antes !== ahora ? `ya lo tenías en ${antes}: pasa a ${ahora}` : "ya lo tenías" };
  }
  if (row.capturePair) {
    if (row.duplicateDecision === "misma") return { kind: "dup", text: "la misma compra que anotaste: se queda la del banco" };
    if (!row.duplicateDecision) return { kind: "duda", text: "¿Es la misma compra que anotaste a mano?", options: [["misma", "Es la misma"], ["distinto", "Son distintas"]] };
  } else if ((row.duplicates || []).length && !(plan && importarRepetidosSinDuplicado(plan, row))) {
    if (row.duplicateDecision === "duplicado") return { kind: "dup", text: impV2SafeDuplicate(row) ? "duplicado" : "duplicado (lo decidiste)", undo: true };
    if (!row.duplicateDecision) {
      const other = row.duplicates[0];
      return { kind: "duda", text: `¿Duplicado de «${movementDisplayName(other)}» del ${impV2ShortDate(other.date)}?`, options: [["duplicado", "Es duplicado"], ["distinto", "Son distintos"]] };
    }
  }
  const prior = impV2Prior(row, plan);
  if (prior?.status === "regla-previa" && prior.mapping) return { kind: "ok", text: displayLabelForRow(prior.mapping.row) };
  return { kind: "bandeja", text: Number(tx.amount) ? "sin partida: a la bandeja" : "importe 0" };
}

function impV2Line(row, plan) {
  const tx = row.transaction;
  const state = impV2State(row, plan);
  const options = state.options
    ? `<span class="imp-v2-opciones">${state.options.map(([value, label]) => `<button type="button" class="e19-btn e19-btn-secondary" data-imp-v2-dup="${value}" data-imp-v2-row="${escapeHtml(row.rowId)}">${escapeHtml(label)}</button>`).join("")}</span>`
    : "";
  const undo = state.undo ? ` <button type="button" class="imp-v2-link" data-imp-v2-dup="distinto" data-imp-v2-row="${escapeHtml(row.rowId)}">No es duplicado</button>` : "";
  return `<li class="imp-v2-linea is-${state.kind}">
    <span class="imp-v2-fecha">${escapeHtml(impV2ShortDate(tx.date))}</span>
    <span class="imp-v2-concepto"><span class="imp-v2-texto">${escapeHtml(movementDisplayName(tx))}</span><span class="imp-v2-estado">${escapeHtml(state.text)}${undo}</span>${options}</span>
    <span class="imp-v2-importe">${escapeHtml(impV2Amount(tx.amount))}</span>
  </li>`;
}

function impV2Header() {
  return `<button type="button" class="imp-v2-volver" data-imp-v2-nav="movements">${impV2Icon('<path d="m15 6-6 6 6 6"></path>')}Movimientos</button>
    <h3 class="mov-v2-title">Importar extracto</h3>`;
}

function impV2Pending(text) {
  return `<p class="mov-v2-pending"><span class="mov-v2-dot" aria-hidden="true"></span>${escapeHtml(text)}</p>`;
}

function impV2ClassicButton() {
  const open = qs("importarV2")?.closest("article")?.classList.contains(IMP_V2_CLASSIC_CLASS);
  return `<button type="button" class="e19-btn e19-btn-secondary mov-v2-detalle-btn" data-imp-v2-clasico aria-expanded="${Boolean(open)}">${open ? "Ocultar el asistente de siempre" : "Ver el asistente de siempre"}</button>`;
}

function impV2Sources() {
  const input = datosImportarTarget().fileInputId;
  // XDA-02 · PR-2: lo que espera en el buzón, arriba; el Atajo, debajo del CSV o Excel (buzon-extractos.js).
  const buzon = globalThis.FinanceBuzon;
  const atajo = buzon?.htmlAtajo?.() || ""; // vacío sin sesión o sin el buzón desplegado
  return `${buzon?.htmlPendientes?.() || ""}<label class="mov-v2-card mov-v2-fila-bandeja imp-v2-fuente" for="${input}">
      <span class="mov-v2-av" aria-hidden="true">${impV2Icon('<path d="M4 5h16v14H4zM4 10h16M10 5v14"></path>')}</span>
      <span class="mov-v2-main"><strong>CSV o Excel</strong><span class="mov-v2-meta">El extracto que descargas del banco. El formato se detecta solo.</span></span>
      <span aria-hidden="true">›</span>
    </label>
    ${atajo}
    ${globalThis.FinanceExtractoPdf?.fuenteHtml?.() || ""}
    ${atajo ? "" : impV2Pending("Aún no: desde la app del banco con Compartir.")}`;
}

function impV2CuadreHtml(cuadre) {
  if (cuadre.status === "sin-saldos") {
    return `<div class="mov-v2-card imp-v2-cuadre is-aviso"><div class="mov-v2-section-head"><h3>Cuadre</h3><span>sin saldos</span></div>
      <p class="mov-v2-meta">El extracto no trae saldos, así que no puedo comprobar que estén todos los movimientos. Se importa igual: si falta alguno, el cierre del mes lo verá.</p></div>`;
  }
  if (cuadre.status === "no-cuadra") {
    const where = cuadre.gaps.slice(0, 3).map((gap) => (gap.from === gap.to ? `el ${impV2ShortDate(gap.from)}` : `entre el ${impV2ShortDate(gap.from)} y el ${impV2ShortDate(gap.to)}`)).join("; ");
    return `<div class="mov-v2-card imp-v2-cuadre is-error" role="alert"><div class="mov-v2-section-head"><h3>Cuadre</h3><span>no cuadra</span></div>
      <p class="mov-v2-meta"><strong>No se importa:</strong> faltan movimientos ${escapeHtml(where)}${cuadre.gaps.length > 3 ? ` y en ${cuadre.gaps.length - 3} ${(cuadre.gaps.length - 3) === 1 ? "tramo" : "tramos"} más` : ""} (el saldo no es el anterior más el movimiento). Descarga de nuevo ese tramo del banco.</p></div>`;
  }
  return `<div class="mov-v2-card imp-v2-cuadre"><div class="mov-v2-section-head"><h3>Cuadre</h3><span class="imp-v2-ok">cuadra al céntimo</span></div>
    <dl class="imp-v2-cuentas">
      <dt>Saldo inicial · ${escapeHtml(impV2ShortDate(cuadre.from))}</dt><dd>${escapeHtml(money(cuadre.initial, true))}</dd>
      <dt>Movimientos</dt><dd>${escapeHtml(impV2Amount(cuadre.movements))}</dd>
      <dt class="is-total">Saldo final · ${escapeHtml(impV2ShortDate(cuadre.to))}</dt><dd class="is-total">${escapeHtml(money(cuadre.final, true))}</dd>
    </dl>
    <p class="mov-v2-meta">Cada saldo del extracto es el anterior más su movimiento. Si no cuadrara, no se importaría.</p></div>`;
}

function impV2AccountSelect(session) {
  const options = ['<option value="">¿De qué cuenta es?</option>']
    .concat(DATOS_IMPORTAR_ACCOUNTS.map((account) => `<option value="${escapeHtml(account)}"${session.fileMeta.bankAccount === account ? " selected" : ""}>${escapeHtml(account)}</option>`))
    .join("");
  return `<label class="imp-v2-cuenta"><span class="mov-v2-meta">Cuenta</span><select id="importarV2Cuenta">${options}</select></label>`;
}

function impV2BalanceOffer(session) {
  const offer = typeof datosImportarBalanceOffer === "function" ? datosImportarBalanceOffer(session) : null;
  if (offer?.status !== "ofrecer") return "";
  return `<label class="imp-v2-saldo"><input type="checkbox" id="importarV2Saldo"${session.balanceOffer === false ? "" : " checked"} />
    <span>Usar ${escapeHtml(money(offer.value, true))} (${escapeHtml(impV2ShortDate(offer.date))}) como saldo de ${escapeHtml(offer.accountLabel)}.${offer.same ? " Es el que ya tenías: solo cambia la fecha." : ""}</span></label>`;
}

function impV2Review(session) {
  const counts = impV2Counts(session);
  const cuadre = impV2Cuadre(session);
  const summary = datosImportarFileSummary(session.rows.map((row) => row.transaction), session.fileMeta.sourceLabel);
  const porDecidir = counts.repetidos.pendientes;
  const espera = (row) => Number(impV2NeedsDecision(row, counts.repetidos) || (!row.repetido && counts.repetidos.dudosas.includes(row)));
  const ordered = session.rows.slice().sort((a, b) => espera(b) - espera(a) || String(b.transaction.date).localeCompare(String(a.transaction.date)));
  const shown = impV2ShowAll ? ordered : ordered.slice(0, IMP_V2_PREVIEW);
  const more = !impV2ShowAll && ordered.length > IMP_V2_PREVIEW ? `<button type="button" class="imp-v2-link imp-v2-todas" data-imp-v2-todas>Ver las ${ordered.length}</button>` : "";
  const impedimento = datosImportarImpedimento(session); // no se pudo guardar, o este navegador no puede
  const blocked = cuadre.status === "no-cuadra" ? "el extracto no cuadra" : counts.pending ? `${counts.pending} ${counts.pending === 1 ? "posible duplicado" : "posibles duplicados"} por decidir` : porDecidir ? `${porDecidir} ${porDecidir === 1 ? "cargo" : "cargos"} por decidir` : !counts.included ? "no queda nada que importar" : datosImportarParcialPendiente(session) ? "confirma lo que queda fuera" : "";
  const notes = [
    counts.yaEstaban ? `${counts.yaEstaban} ${counts.yaEstaban === 1 ? "ya estaba" : "ya estaban"} en la app y no se repiten` : "",
    counts.discarded ? `${counts.discarded} ${counts.discarded === 1 ? "duplicado descartado" : "duplicados descartados"}` : "",
    counts.withoutPartida ? `${counts.withoutPartida} sin partida ${counts.withoutPartida === 1 ? "irá" : "irán"} a la bandeja` : "",
    "se puede deshacer",
  ].filter(Boolean).join(" · ");
  const warnings = [
    session.fileMeta.aviso || "",
    session.fileMeta.repeated ? `Ya importaste un fichero con el mismo contenido (${session.fileMeta.repeated.fileName}).` : "",
    summary.closedMonths.length ? `Toca ${summary.closedMonths.length} ${summary.closedMonths.length === 1 ? "mes ya firmado" : "meses ya firmados"}: sus reales no cambian.` : "",
  ].filter(Boolean).map((text) => `<p class="mov-v2-meta is-warn">${escapeHtml(text)}</p>`).join("");
  return `<div class="imp-v2-grid">
      <section class="mov-v2-card imp-v2-lineas" aria-label="Líneas del extracto">
        <div class="imp-v2-lineas-head">
          <strong>${session.rows.length} ${session.rows.length === 1 ? "línea reconocida" : "líneas reconocidas"}</strong>
          <span class="mov-v2-meta">${escapeHtml(session.fileMeta.fileName)} · ${escapeHtml(impV2ShortDate(summary.from))}–${escapeHtml(impV2ShortDate(summary.to))}</span>
        </div>
        ${warnings}
        <ul class="imp-v2-lista">${shown.map((row) => impV2Line(row, counts.repetidos)).join("")}</ul>
        ${more}
      </section>
      ${impV2MesesHtml(session)}
      <div class="imp-v2-lado">
        ${impV2AccountSelect(session)}
        ${globalThis.FinanceCobertura?.revisionHtml?.(session) || ""}
        ${impV2CuadreHtml(cuadre)}
        ${impV2BalanceOffer(session)}
        ${globalThis.FinanceCobertura?.trasImportarHtml?.(session) || ""}
        ${importarRepetidosHtml(session, "v2")}
        ${datosImportarParcialHtml(session)}
        ${impedimento ? `<div class="mov-v2-card imp-v2-cuadre is-error" role="alert" tabindex="-1" data-importar-fallo><div class="mov-v2-section-head"><h3>${impedimento.titulo}</h3><span>${impedimento.estado}</span></div>
          <p class="mov-v2-meta">${impedimento.texto}</p>${impedimento.botones ? `<div class="imp-v2-acciones">${impedimento.botones}</div>` : ""}</div>` : ""}
        ${impedimento ? (impedimento.botones ? "" : `<button type="button" class="e19-btn e19-btn-primary imp-v2-importar" disabled aria-describedby="importarV2Bloqueo">Importar</button>
        <p class="mov-v2-meta imp-v2-nota" id="importarV2Bloqueo">No se puede importar en este navegador.</p>`) : `<button type="button" class="e19-btn e19-btn-primary imp-v2-importar" data-imp-v2-importar${blocked ? ` disabled aria-describedby="importarV2Bloqueo"` : ""}>${escapeHtml(impV2ImportarLabel(counts))}</button>
        <p class="mov-v2-meta imp-v2-nota" id="importarV2Bloqueo">${escapeHtml(blocked ? `No se puede importar todavía: ${blocked}.` : notes)}</p>`}
        <button type="button" class="imp-v2-link" data-imp-v2-otro>Elegir otro fichero</button>
      </div>
    </div>`;
}

function impV2Success(result) {
  return `<div class="mov-v2-card mov-v2-vacio" role="status">
    <span class="mov-v2-av is-pos" aria-hidden="true">${impV2Icon('<path d="m5 12.5 4.5 4.5L19 7.5"></path>')}</span>
    <h3>${result.yaEstaban ? `${result.nuevos} ${result.nuevos === 1 ? "movimiento nuevo importado" : "movimientos nuevos importados"}` : `${result.imported} ${result.imported === 1 ? "movimiento importado" : "movimientos importados"}`}</h3>
    <p class="mov-v2-meta">De «${escapeHtml(result.fileName || "")}».${result.yaEstaban ? ` ${result.yaEstaban} ${result.yaEstaban === 1 ? "ya estaba" : "ya estaban"} en la app y no se han repetido.` : ""}${result.duplicadosDescartados ? ` ${result.duplicadosDescartados} ${result.duplicadosDescartados === 1 ? "duplicado descartado" : "duplicados descartados"}.` : ""}${result.capturasSustituidas ? ` ${result.capturasSustituidas} ${result.capturasSustituidas === 1 ? "anotado a mano sustituido" : "anotados a mano sustituidos"} por su fila del banco.` : ""}${result.balance ? ` Saldo de ${escapeHtml(result.balance.account)}: ${escapeHtml(money(result.balance.value, true))}.` : ""} Lo que no tiene partida te espera en la bandeja de Movimientos.</p>
    ${globalThis.previsionV2ImportacionHtml?.(result.prevision) || ""}
    <div class="imp-v2-acciones">
      <button type="button" class="e19-btn e19-btn-primary" data-imp-v2-nav="movements">Ver en Movimientos</button>
      <button type="button" class="e19-btn e19-btn-secondary" data-imp-v2-deshacer>Deshacer</button>
      <button type="button" class="imp-v2-link" data-imp-v2-otro>Importar otro</button>
    </div>
  </div>`;
}

// «Deshacer» es el «Deshacer último lote» de siempre (con su confirmación). Si el lote se deshizo, se vuelve a empezar.
async function impV2Undo() {
  const batchId = datosImportarLastResult?.batchId;
  await undoLastImportBatch();
  if (batchId && !importBatches.some((batch) => batch.id === batchId && batch.status === "applied")) {
    globalThis.FinanceMedidor?.anotar("importar-v2", "deshecho", { clave: `deshecho-${batchId}` }); // XGO-02
    datosImportarLastResult = null;
    renderDatosImportar();
  }
}

function impV2Navigate(target) {
  if (!document.getElementById(target)?.classList.contains("view-section")) return;
  history.pushState(null, "", `#${target}`);
  setActiveView(target);
}

function impV2BindOnce(root) {
  if (root.dataset.bound) return;
  root.dataset.bound = "1";
  root.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-imp-v2-nav]");
    if (nav) return impV2Navigate(nav.dataset.impV2Nav);
    const dup = event.target.closest("[data-imp-v2-dup]");
    if (dup) {
      const row = datosImportarSession?.rows.find((item) => item.rowId === dup.dataset.impV2Row);
      if (!row) return;
      row.duplicateDecision = dup.dataset.impV2Dup;
      datosImportarPersistDraft();
      return importarV2Render();
    }
    if (event.target.closest("[data-imp-v2-todas]")) {
      impV2ShowAll = true;
      return importarV2Render();
    }
    if (event.target.closest("[data-importar-fallo-accion]")) return handleDatosImportarFallo(event);
    if (event.target.closest("[data-imp-v2-importar]")) return handleDatosImportarConfirmar();
    // XDA-03 · nivel 1: el texto pegado de un PDF, al motor de líneas (canonical-statement-lines.js) y a la revisión de siempre.
    if (event.target.closest("[data-imp-v2-pdf-leer]")) {
      const campo = qs("importarV2PdfTexto");
      const texto = campo?.value || "";
      if (campo) campo.value = ""; // lo pegado no se queda en la pantalla
      if (!texto.trim()) return;
      return Promise.resolve(globalThis.FinanceExtractoPdf?.leer(texto, window.FinanceCanonicalStatementLines)).then(() => importarV2Render());
    }
    if (event.target.closest("[data-imp-v2-pdf-copiar]")) {
      const diag = globalThis.FinanceExtractoPdf?.diagnosticoTexto?.() || "";
      return diag && navigator.clipboard?.writeText(diag).catch(() => {});
    }
    if (event.target.closest("[data-imp-v2-deshacer]")) return impV2Undo();
    if (event.target.closest("[data-imp-v2-otro]")) {
      extractoPerfilesOlvidar();
      globalThis.FinanceExtractoPdf?.olvidar?.();
      datosImportarSession = null;
      datosImportarLastResult = null;
      datosImportarClearDraft();
      impV2ShowAll = false;
      return renderDatosImportar();
    }
    if (event.target.closest("[data-imp-v2-clasico]")) {
      if (!root.closest("article")?.classList.contains(IMP_V2_CLASSIC_CLASS)) globalThis.FinanceMedidor?.anotar("importar-v2", "descarte"); // XGO-02
      root.closest("article")?.classList.toggle(IMP_V2_CLASSIC_CLASS);
      renderDatosImportar(); // el asistente de siempre se repinta con las decisiones tomadas aquí
    }
  });
  root.addEventListener("change", (event) => {
    if (!datosImportarSession) return;
    if (event.target.matches("[data-importar-parcial-acepto]")) return handleDatosImportarParcial(event);
    if (event.target.id === "importarV2Cuenta") {
      datosImportarSession.fileMeta.bankAccount = event.target.value || "";
      importarRepetidosOlvidar(datosImportarSession);
      datosImportarPersistDraft();
      importarV2Render();
    } else if (event.target.id === "importarV2CubreDesde" || event.target.id === "importarV2CubreHasta") {
      // XDA-04: el periodo que cubre el extracto (cobertura-ui.js valida que contenga todos sus movimientos).
      globalThis.FinanceCobertura?.cambioCampo?.(datosImportarSession, event.target.id, event.target.value);
      datosImportarPersistDraft();
      importarV2Render();
      qs(event.target.id)?.focus();
    } else if (event.target.id === "importarV2Saldo") {
      datosImportarSession.balanceOffer = event.target.checked;
      datosImportarPersistDraft();
    }
  });
}

function importarV2Render() {
  const root = qs("importarV2");
  if (!root) return;
  const article = root.closest("article");
  if (!impV2Active()) {
    root.hidden = true;
    root.innerHTML = "";
    article?.classList.remove("imp-v2-pintado");
    return;
  }
  impV2BindOnce(root);
  let body;
  // XGO-02: un extracto importado es la acción (una vez por lote, aunque se repinte); con un fichero cargado, la vista.
  if (datosImportarLastResult) {
    // XDA-02 · PR-1: si se llegó con un toque desde Movimientos o el repaso, también los segundos hasta aquí.
    const segundos = impV2ToqueEn !== null ? (performance.now() - impV2ToqueEn) / 1000 : null;
    impV2ToqueEn = null;
    globalThis.FinanceMedidor?.anotar("importar-v2", "accion", { clave: datosImportarLastResult.batchId || `${datosImportarLastResult.fileName}-${datosImportarLastResult.imported}`, segundos });
    globalThis.FinanceBuzon?.alImportar?.(datosImportarLastResult); // XDA-02 · PR-2: si venía del buzón, sale de él
    body = impV2Success(datosImportarLastResult);
  } else if (datosImportarSession) {
    globalThis.FinanceMedidor?.anotar("importar-v2", "vista");
    // Con el asistente de siempre abierto, se decide allí como siempre (uno a uno); los seguros solo se marcan aquí.
    if (!article?.classList.contains(IMP_V2_CLASSIC_CLASS)) impV2MarkSafeDuplicates(datosImportarSession);
    body = impV2Review(datosImportarSession);
  } else {
    impV2ShowAll = false;
    body = impV2Sources();
  }
  // XDA-03: lo leído del texto pegado de un PDF (o por qué no se pudo leer), encima de su revisión o de las fuentes.
  const avisoPdf = globalThis.FinanceExtractoPdf?.avisoHtml?.(datosImportarLastResult ? { fileMeta: {} } : datosImportarSession) || "";
  root.innerHTML = `${impV2Header()}${globalThis.FinanceBuzon?.htmlAviso?.() || ""}${avisoPdf}${body}${impV2ClassicButton()}`;
  if (datosImportarSession && !datosImportarLastResult) importarRepetidosEnlazar(root);
  root.hidden = false;
  article?.classList.add("imp-v2-pintado");
}

// XDA-02 · PR-1 (25/10/2026): «Importar en un toque». Desde Movimientos y desde el paso «Extracto» del repaso, el botón
// lleva a Importar y abre ya el selector de archivos (en el iPhone, lo recién descargado sale arriba); al elegir, se ve la
// revisión. Una revisión a medias no se pisa: se enseña tal cual. Mide los segundos del toque al extracto importado, la
// línea base contra la que se juzgará el buzón (PR-2). El clic sobre el input va dentro del mismo toque del usuario,
// que es lo que exige Safari para abrir el selector.
function importarV2Elegir() {
  if (!(activeViewId === "registrar" && registrarActiveTab === "import")) impV2Navigate("datos-importar"); // lleva a Registrar › Importar
  if (!impV2Active() || datosImportarSession) return;
  if (datosImportarLastResult) {
    datosImportarLastResult = null;
    renderDatosImportar();
  }
  const input = qs(datosImportarTarget().fileInputId);
  if (!input || input.disabled) return;
  impV2ToqueEn = performance.now();
  input.click();
}

globalThis.importarV2Render = importarV2Render;
globalThis.importarV2Elegir = importarV2Elegir;
