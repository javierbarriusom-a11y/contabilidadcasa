/**
 * views/recuperar-partidas.js — Ajustes · Copia y restauración · «Recuperar partidas perdidas» (19/12/2026).
 *
 * El propietario pidió recuperar los meses de partidas personalizadas que el fallo de #871 quitaba al recargar. Lee las copias de la nube
 * (Supabase, desde el 1/12), enseña los meses que faltan con casillas y añade solo los elegidos, con «Deshacer». Motor puro en
 * canonical-recuperar-partidas.js. Usa el estado global de app.js (customPlanningRows, deletedPlanningRows, supabaseClient…) en el
 * momento del clic. Escucha por delegación en el documento: app.js no cambia de tamaño.
 */
// Recuperar partidas (19/12/2026, decisión del propietario): los meses de partidas personalizadas que el fallo de #871 quitaba al
// recargar siguen en las copias de la nube. Se buscan, se enseñan con casillas y solo se añaden los elegidos, con «Deshacer».
// Motor: canonical-recuperar-partidas.js. Nunca restaura una copia entera: el resto del estado no se toca.
const RECUPERAR_PARTIDAS_DESDE = "2026-12-01T00:00:00Z";
let recuperarPartidasPendientes = null;
let recuperarPartidasDeshacer = null;

function recuperarPartidasExcluida(row) {
  const month = { key: row.monthKey || row.startMonthKey || "" };
  return Boolean(deletedPlanningRows[row.id] || deletedPlanningRows[row.rowId]) || isPlanningRowDeleted(row, month, row.sectionName || "");
}

async function prepareLostPlanningRowsRecovery() {
  const motor = window.FinanceRecuperarPartidas;
  if (!motor) return;
  if (!supabaseClient || !remoteUser) {
    setStateBackupStatus("Inicia sesión para recuperar partidas", "Las copias en la nube están asociadas a tu usuario de Supabase.", "warning");
    return;
  }
  recuperarPartidasPendientes = null;
  setStateBackupStatus("Buscando partidas perdidas", "Comparando las copias de la nube desde el 1 de diciembre con lo que tenéis ahora…");
  const result = await supabaseClient
    .from("finance_state_snapshots")
    .select("id, state, created_at, fingerprint")
    .eq("source_key", sourceStateKey())
    .gte("created_at", RECUPERAR_PARTIDAS_DESDE)
    .order("created_at", { ascending: false })
    .limit(120);
  const store = window.FinanceCanonicalSupabaseStore;
  if (result.error) {
    setStateBackupStatus("No se pudieron leer las copias", escapeHtml(result.error.message || "Error de Supabase."), "danger");
    return;
  }
  const snapshots = (result.data || []).filter((item) => !store || store.verifySnapshot(item).valid);
  const found = motor.findLost({
    currentRows: customPlanningRows,
    snapshots,
    isExcluded: recuperarPartidasExcluida,
    isClosedMonth: isClosedMonthKey,
  });
  if (!found.candidates.length) {
    setStateBackupStatus(
      "No falta ninguna partida",
      `Revisadas ${found.scanned} ${found.scanned === 1 ? "copia" : "copias"}: todos los meses de vuestras partidas están en la app.${found.excluded ? ` ${found.excluded} ${found.excluded === 1 ? "mes borrado" : "meses borrados"} a propósito se dejan como están.` : ""}`,
      "success",
    );
    return;
  }
  recuperarPartidasPendientes = found.candidates;
  const filas = found.candidates.map((item, index) => {
    const id = `recuperarPartida${index}`;
    const importe = Number(item.row.plannedValue ?? item.row.value ?? 0);
    const mes = ledgerMonthLabel(item.monthKey);
    return `<label class="recuperar-partidas-fila" for="${id}"><input type="checkbox" id="${id}" data-recuperar-partida="${index}"${item.selected ? " checked" : ""} /> <span><b>${escapeHtml(item.row.label || "Partida")}</b> · ${escapeHtml(mes)} · ${money(importe)}${item.closed ? " · <em>mes cerrado: cambia un cierre firmado</em>" : ""}</span></label>`;
  }).join("");
  setStateBackupStatus(
    `${found.candidates.length} ${found.candidates.length === 1 ? "mes perdido" : "meses perdidos"}`,
    `<p>Estaban en las copias de la nube y ya no en la app. Nada cambia hasta que confirméis; si quitasteis alguno a propósito, desmarcadlo. Los meses cerrados van desmarcados.</p>
    <fieldset class="recuperar-partidas-lista"><legend class="sr-only">Meses que se pueden recuperar</legend>${filas}</fieldset>
    <div class="state-safety-actions"><button type="button" class="restore-confirm" data-recuperar-accion="confirmar">Recuperar los marcados</button><button type="button" class="restore-cancel" data-recuperar-accion="cancelar">Cancelar</button></div>`,
    "warning",
  );
}

function confirmLostPlanningRowsRecovery() {
  const motor = window.FinanceRecuperarPartidas;
  if (!motor || !recuperarPartidasPendientes) return;
  const elegidos = [...document.querySelectorAll("#stateBackupStatus [data-recuperar-partida]")]
    .filter((input) => input.checked)
    .map((input) => recuperarPartidasPendientes[Number(input.dataset.recuperarPartida)])
    .filter(Boolean);
  if (!elegidos.length) {
    setStateBackupStatus("No has marcado ningún mes", "No se ha cambiado nada.", "warning");
    recuperarPartidasPendientes = null;
    return;
  }
  const antes = customPlanningRows.slice();
  const { rows, added } = motor.restore(customPlanningRows, elegidos);
  customPlanningRows = rows;
  saveCustomPlanningRows();
  recuperarPartidasPendientes = null;
  recuperarPartidasDeshacer = antes;
  render();
  setStateBackupStatus(
    `${added.length} ${added.length === 1 ? "mes recuperado" : "meses recuperados"}`,
    `Ya cuentan en la previsión, Hoy y la Agenda, y se guardan en la nube con la próxima sincronización.
    <div class="state-safety-actions"><button type="button" class="restore-cancel" data-recuperar-accion="deshacer">Deshacer</button></div>`,
    "success",
  );
  document.querySelector('#stateBackupStatus [data-recuperar-accion="deshacer"]')?.focus();
}

function undoLostPlanningRowsRecovery() {
  if (!recuperarPartidasDeshacer) return;
  customPlanningRows = recuperarPartidasDeshacer;
  recuperarPartidasDeshacer = null;
  saveCustomPlanningRows();
  render();
  setStateBackupStatus("Recuperación deshecha", "Las partidas vuelven a estar como antes de recuperar.", "");
  qs("recoverLostPlanningRows")?.focus();
}

function handleLostPlanningRowsAction(event) {
  const accion = event.target.closest?.("[data-recuperar-accion]")?.dataset.recuperarAccion;
  if (accion === "confirmar") confirmLostPlanningRowsRecovery();
  else if (accion === "deshacer") undoLostPlanningRowsRecovery();
  else if (accion === "cancelar") {
    recuperarPartidasPendientes = null;
    setStateBackupStatus("Recuperación cancelada", "No se ha cambiado nada.", "");
    qs("recoverLostPlanningRows")?.focus();
  }
}

document.addEventListener("click", (event) => {
  if (event.target.closest?.("#recoverLostPlanningRows")) prepareLostPlanningRowsRecovery();
  else if (event.target.closest?.("#stateBackupStatus [data-recuperar-accion]")) handleLostPlanningRowsAction(event);
});
