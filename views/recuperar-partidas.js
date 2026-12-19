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
let recuperarPartidasContexto = null;

// Revisión de Codex en #875 (19/12): entre la consulta y la confirmación (y hasta «Deshacer») pueden cambiar la sesión, el hogar, los
// borrados y los cierres. La huella del contexto se toma al buscar y se vuelve a comprobar antes de escribir nada.
function recuperarPartidasHuellaContexto() {
  return JSON.stringify([remoteUser?.id || "", rgxHousehold?.household?.id || "", sourceStateKey()]);
}

function recuperarPartidasContextoCambiado() {
  return recuperarPartidasContexto !== recuperarPartidasHuellaContexto();
}

function recuperarPartidasDescartar(titulo, detalle) {
  recuperarPartidasPendientes = null;
  recuperarPartidasDeshacer = null;
  recuperarPartidasContexto = null;
  setStateBackupStatus(titulo, detalle, "warning");
  qs("recoverLostPlanningRows")?.focus();
}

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
  recuperarPartidasDeshacer = null;
  recuperarPartidasContexto = recuperarPartidasHuellaContexto();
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
  if (recuperarPartidasContextoCambiado()) {
    recuperarPartidasDescartar("Ha cambiado la sesión o el hogar", "La búsqueda se ha descartado sin cambiar nada. Vuelve a buscar.");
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
  const fila = (item, index) => {
    const id = `recuperarPartida${index}`;
    const importe = Number(item.row.plannedValue ?? item.row.value ?? 0);
    const mes = ledgerMonthLabel(item.monthKey);
    return `<label class="recuperar-partidas-fila" for="${id}"><input type="checkbox" id="${id}" data-recuperar-partida="${index}"${item.selected ? " checked" : ""} /> <span><b>${escapeHtml(item.row.label || "Partida")}</b> · ${escapeHtml(mes)} · ${money(importe)}${item.closed ? " · <em>mes cerrado: cambia un cierre firmado</em>" : ""}</span></label>`;
  };
  const grupo = (evidencia, leyenda, ayuda) => {
    const filas = found.candidates.map((item, index) => (item.evidence === evidencia ? fila(item, index) : "")).join("");
    return filas ? `<fieldset class="recuperar-partidas-lista" data-recuperar-grupo="${evidencia}"><legend>${leyenda}</legend><p>${ayuda}</p>${filas}</fieldset>` : "";
  };
  const n = found.candidates.length;
  setStateBackupStatus(
    `${n} ${n === 1 ? "mes ausente" : "meses ausentes"} en la app`,
    `<p>Estaban en las copias de la nube y ya no en la app. Ninguno es una pérdida segura: un mes quitado a mano puede no dejar marca. Nada cambia hasta que confirméis.</p>
    ${grupo("patron-871", "Coinciden con el fallo ya corregido", "La partida conserva un solo mes, que es lo que dejaba el fallo. Van marcados; desmarcad los que quitasteis a propósito.")}
    ${grupo("posible", "Posibles meses ausentes", "La partida conserva varios meses: pudisteis quitar estos a propósito. Van desmarcados; marcad solo los que echéis en falta.")}
    <p>Los meses cerrados van siempre desmarcados.</p>
    <div class="state-safety-actions"><button type="button" class="restore-confirm" data-recuperar-accion="confirmar">Recuperar los marcados</button><button type="button" class="restore-cancel" data-recuperar-accion="cancelar">Cancelar</button></div>`,
    "warning",
  );
}

function confirmLostPlanningRowsRecovery() {
  const motor = window.FinanceRecuperarPartidas;
  if (!motor || !recuperarPartidasPendientes) return;
  if (!supabaseClient || !remoteUser || recuperarPartidasContextoCambiado()) {
    recuperarPartidasDescartar("Ha cambiado la sesión o el hogar", "No se ha recuperado nada. Vuelve a buscar con la sesión y el hogar actuales.");
    return;
  }
  const marcados = [...document.querySelectorAll("#stateBackupStatus [data-recuperar-partida]")]
    .filter((input) => input.checked)
    .map((input) => recuperarPartidasPendientes[Number(input.dataset.recuperarPartida)])
    .filter(Boolean);
  if (!marcados.length) {
    setStateBackupStatus("No has marcado ningún mes", "No se ha cambiado nada.", "warning");
    recuperarPartidasPendientes = null;
    return;
  }
  // Se revalida cada mes: borrado o cerrado después de la vista previa → se salta (un cierre solo se toca si se vio el aviso).
  const elegidos = marcados.filter((item) => !recuperarPartidasExcluida(item.row) && (item.closed || !isClosedMonthKey(item.monthKey)));
  const saltados = marcados.length - elegidos.length;
  const { rows, added } = motor.restore(customPlanningRows, elegidos);
  recuperarPartidasPendientes = null;
  if (!added.length) {
    setStateBackupStatus("No se ha recuperado nada", "Los meses marcados ya están en la app, se han borrado o se han cerrado desde la búsqueda.", "warning");
    return;
  }
  customPlanningRows = rows;
  saveCustomPlanningRows();
  render();
  // Huella de cada fila tal como ha quedado guardada: «Deshacer» solo retira las que sigan así.
  const claves = new Set(added.map((row) => motor.keyOf(row)));
  recuperarPartidasDeshacer = {};
  customPlanningRows.forEach((row) => {
    const clave = motor.keyOf(row);
    if (claves.has(clave) && !(clave in recuperarPartidasDeshacer)) recuperarPartidasDeshacer[clave] = motor.fingerprintOf(row);
  });
  const extra = saltados ? ` ${saltados} ${saltados === 1 ? "mes se ha saltado porque se borró o cerró" : "meses se han saltado porque se borraron o cerraron"} desde la búsqueda.` : "";
  setStateBackupStatus(
    `${added.length} ${added.length === 1 ? "mes recuperado" : "meses recuperados"}`,
    `Ya cuentan en la previsión, Hoy y la Agenda, y se guardan en la nube con la próxima sincronización.${extra}
    <div class="state-safety-actions"><button type="button" class="restore-cancel" data-recuperar-accion="deshacer">Deshacer</button></div>`,
    "success",
  );
  document.querySelector('#stateBackupStatus [data-recuperar-accion="deshacer"]')?.focus();
}

function undoLostPlanningRowsRecovery() {
  const motor = window.FinanceRecuperarPartidas;
  if (!motor || !recuperarPartidasDeshacer) return;
  if (recuperarPartidasContextoCambiado()) {
    recuperarPartidasDescartar("No se puede deshacer", "Ha cambiado la sesión o el hogar desde la recuperación. No se ha tocado nada.");
    return;
  }
  const { rows, removed, kept } = motor.undo(customPlanningRows, recuperarPartidasDeshacer);
  recuperarPartidasDeshacer = null;
  recuperarPartidasContexto = null;
  if (removed.length) {
    customPlanningRows = rows;
    saveCustomPlanningRows();
    render();
  }
  const resto = kept ? ` ${kept} ${kept === 1 ? "mes se ha editado o quitado" : "meses se han editado o quitado"} después y se queda${kept === 1 ? "" : "n"} como está${kept === 1 ? "" : "n"}.` : "";
  setStateBackupStatus("Recuperación deshecha", `Se ${removed.length === 1 ? "retira 1 mes recuperado" : `retiran ${removed.length} meses recuperados`}; lo demás no cambia.${resto}`, "");
  qs("recoverLostPlanningRows")?.focus();
}

function handleLostPlanningRowsAction(event) {
  const accion = event.target.closest?.("[data-recuperar-accion]")?.dataset.recuperarAccion;
  if (accion === "confirmar") confirmLostPlanningRowsRecovery();
  else if (accion === "deshacer") undoLostPlanningRowsRecovery();
  else if (accion === "cancelar") {
    recuperarPartidasPendientes = null;
    recuperarPartidasContexto = null;
    setStateBackupStatus("Recuperación cancelada", "No se ha cambiado nada.", "");
    qs("recoverLostPlanningRows")?.focus();
  }
}

document.addEventListener("click", (event) => {
  if (event.target.closest?.("#recoverLostPlanningRows")) prepareLostPlanningRowsRecovery();
  else if (event.target.closest?.("#stateBackupStatus [data-recuperar-accion]")) handleLostPlanningRowsAction(event);
});
