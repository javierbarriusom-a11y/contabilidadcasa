(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceRecoveryGuide = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function timestamp(value) {
    const parsed = Date.parse(value || "");
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function shortFingerprint(value) {
    return String(value || "sin huella").slice(0, 12);
  }

  function assessRecovery(input = {}) {
    if (!input.pendingRecord) return { required: false, kind: "none", options: [] };
    const localAt = input.pendingRecord.savedAt || input.pendingRecord.payload?.updatedAt || "";
    const remoteAt = input.remoteUpdatedAt || "";
    const conflict = input.remoteHeadKnown === false || Boolean(input.remoteHeadSnapshotId && (input.pendingRecord.baseHeadSnapshotId ?? null) !== input.remoteHeadSnapshotId); // nube vacía: nada que pisar
    return {
      required: true,
      kind: conflict ? "conflict" : "pending",
      localAt,
      remoteAt,
      localIsNewer: timestamp(localAt) > timestamp(remoteAt),
      localFingerprint: shortFingerprint(input.localFingerprint),
      remoteFingerprint: shortFingerprint(input.remoteFingerprint),
      options: conflict
        ? ["continue-local", "download-local", "use-remote"]
        : ["resume-sync", "continue-local", "download-local", "use-remote"],
    };
  }

  /**
   * De qué revisión de la nube puede partir este equipo (23/12/2026). Regla: solo de una que ya tenga APLICADA. Antes se adoptaba la recién leída sin
   * aplicarla (dos versiones sin resolver, lectura a medias, un guardado durante la carga) y el siguiente guardado, automático o no, pisaba lo del otro equipo.
   *   now: lo que vale mientras se carga. Con una pendiente hecha sobre esa misma revisión (o con la nube vacía), esa. Con una pendiente de otra, la base de
   *        la pendiente y «sin conocer»: nada se envía hasta que el hogar elija. Sin pendiente, «sin conocer» hasta aplicar la nube.
   *   cloud: la revisión leída, que se adopta al aplicarla (headApplied).
   */
  function headAfterLoad({ pendingRecord = null, known = false, snapshotId = null } = {}) {
    const cloud = { known: Boolean(known), snapshotId: known ? snapshotId || null : null };
    if (!pendingRecord) return { conflict: false, now: { known: false, snapshotId: null }, cloud };
    const base = pendingRecord.baseHeadSnapshotId ?? null;
    const conflict = !cloud.known || Boolean(cloud.snapshotId && base !== cloud.snapshotId);
    return { conflict, now: conflict ? { known: false, snapshotId: base } : cloud, cloud };
  }

  /** La revisión que se puede adoptar al aplicar lo leído: si la vigente no se pudo leer y lo que hay es otra copia, ninguna. */
  function headApplied(cloud, { activeError = null, snapshotId = null } = {}) {
    return activeError && snapshotId !== cloud.snapshotId ? { known: false, snapshotId: null } : cloud;
  }

  // ── Qué hay solo en cada versión (diseño del 23/12/2026) ─────────────────────────────────────────────────────────────────────────────
  // Sin una versión común con la que comparar no se sabe si algo es nuevo en un lado o se borró en el otro: se dice «solo está aquí» y nada más.
  const NOMBRES = {
    projects: "proyectos", debtLiquidations: "decisiones de deuda", debtRoadmapState: "plan de deuda", debtContracts: "contratos de deuda", debtContractOverrides: "contratos de deuda",
    debtContractCustomEntries: "contratos de deuda", debtContractHiddenExampleIds: "contratos de deuda", budgets: "presupuestos", budgetPartidaOverrides: "presupuestos",
    budgetSurplusChoices: "presupuestos", balanceSettings: "saldos y cuentas", scenarioSettings: "supuestos y ajustes", savingsPlan: "supuestos y ajustes", movementMappings: "clasificación de movimientos",
    movementActionTypes: "clasificación de movimientos", deletedPlanningRows: "partidas quitadas", rowLabelOverrides: "nombres de partidas", receiptAttachments: "tickets y facturas",
    workbookData: "libro de Excel", dataInbox: "bandeja de importación", updateReceipts: "bandeja de importación",
  };
  // Se calculan solos o ya se cuentan aparte: decirlos no ayuda a elegir.
  const DERIVADOS = new Set(["version", "updatedAt", "sourceWorkbook", "canonicalSnapshot", "canonicalLedgerSnapshot", "derivedFingerprint", "canonicalEngineRuns", "canonicalDailyEngineRuns", "canonicalDecisionRun", "customPlanningRows",
    "seriesOverrides", "incomeActuals", "expenseActuals", "importBatches", "monthClosures", "localStores"]);
  const AUTOMATICOS = new Set(["liquidity-backtest", "foto-mes", "forecast-bridge-snapshots", "control-referencia-original", "pvc6-forecast-snapshots", "pv3-learning-snapshot",
    "pvc17-health-snapshot", "iv1-valuation-snapshots", "deuda-hitos"]);

  function estable(value) {
    if (Array.isArray(value)) return `[${value.map(estable).join(",")}]`;
    if (value && typeof value === "object") return `{${Object.keys(value).filter((k) => value[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${estable(value[k])}`).join(",")}}`;
    return JSON.stringify(value ?? null);
  }
  const vacio = (value) => value === undefined || value === null || value === "" || ["[]", "{}"].includes(estable(value));
  const distinto = (a, b) => (vacio(a) && vacio(b) ? false : estable(a) !== estable(b));
  const objeto = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
  const lista = (value) => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);
  const almacen = (value) => { try { return JSON.parse(value); } catch { return value; } };
  const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const nombra = (nombres) => { const n = [...new Set(nombres)]; return n.length > 3 ? `${n.slice(0, 2).join(", ")} y ${n.length - 2} más` : n.join(", "); };
  const mesTexto = (key) => { const f = new Date(`${key}-15T12:00:00`); return Number.isNaN(f.getTime()) ? String(key) : f.toLocaleDateString("es-ES", { month: "short", year: "numeric" }); };

  /** Los movimientos guardados que hay en `mia` y no en `otra`, contando los repetidos. Sin libro en un lado no se puede decir. */
  function movimientosSolo(mia, otra) {
    if (!Array.isArray(mia.workbookData?.transactions) || !Array.isArray(otra.workbookData?.transactions)) return 0;
    const clave = (t) => estable([t.accountId || "", t.date || "", t.amount ?? null, t.movement || "", t.details || "", t.balance ?? null]);
    const quedan = new Map();
    lista(otra.workbookData.transactions).forEach((t) => quedan.set(clave(t), (quedan.get(clave(t)) || 0) + 1));
    return lista(mia.workbookData.transactions).filter((t) => { const n = quedan.get(clave(t)) || 0; quedan.set(clave(t), n - 1); return n <= 0; }).length;
  }

  /** La última operación de cada mes: un mes cerrado y luego reabierto está abierto. */
  function ultimaDelMes(state) {
    const cuando = (c) => String(c.occurredAt || c.reopenedAt || c.closedAt || "");
    const meses = new Map();
    lista(state.monthClosures).forEach((c) => { const previa = meses.get(c.monthKey); if (!previa || cuando(c) >= cuando(previa)) meses.set(c.monthKey, c); });
    return meses;
  }

  /** Las líneas de `mia` que no están igual en `otra`. `nameFor(serie)`: el nombre de una partida del libro. */
  function soloEn(mia, otra, nameFor) {
    const lineas = [];
    const serie = (row) => `${row.kind}|${row.id}`;
    const propias = new Map(lista(mia.customPlanningRows).map((row) => [serie(row), row]));
    const ajenas = new Set(lista(otra.customPlanningRows).map(serie));
    const nombre = (key) => objeto(mia.rowLabelOverrides)[key] || propias.get(key)?.label || nameFor(key) || "otra partida";
    const partidas = [...propias.keys()].filter((key) => !ajenas.has(key));
    if (partidas.length) lineas.push(`${cuenta(partidas.length, "partida", "partidas")}: ${nombra(partidas.map(nombre))}`);

    const importes = new Set();
    const previstos = (state) => new Map(lista(state.customPlanningRows).map((row) => [`${serie(row)}|${row.monthKey}`, row.plannedValue]));
    const previstosOtra = previstos(otra);
    previstos(mia).forEach((valor, key) => { const s = key.slice(0, key.lastIndexOf("|")); if (ajenas.has(s) && distinto(valor, previstosOtra.get(key))) importes.add(s); });
    Object.entries(objeto(mia.seriesOverrides)).forEach(([key, valor]) => { const s = key.slice(0, key.lastIndexOf("|")); if (!partidas.includes(s) && distinto(valor, objeto(otra.seriesOverrides)[key])) importes.add(s); });
    if (importes.size) lineas.push(`${cuenta(importes.size, "partida con otro importe", "partidas con otro importe")}: ${nombra([...importes].map(nombre))}`);

    const reales = ["income", "expense"].flatMap((kind) => Object.entries(objeto(mia[`${kind}Actuals`]))
      .filter(([key, valor]) => distinto(valor, objeto(otra[`${kind}Actuals`])[key])).map(([key]) => `${kind}|${key.slice(0, key.lastIndexOf("|"))}`));
    if (reales.length) lineas.push(`${cuenta(reales.length, "importe real", "importes reales")}: ${nombra(reales.map(nombre))}`);

    // Se cuentan los movimientos, no los lotes: el mismo extracto importado en los dos equipos son dos lotes y ningún movimiento de más.
    const movimientos = movimientosSolo(mia, otra);
    if (movimientos) lineas.push(cuenta(movimientos, "movimiento", "movimientos"));

    const cerrados = (state) => new Set([...ultimaDelMes(state)].filter(([, c]) => c.status === "closed").map(([key]) => key));
    const cierresOtra = cerrados(otra);
    const cierres = [...cerrados(mia)].filter((key) => !cierresOtra.has(key)).sort();
    if (cierres.length) lineas.push(`${cierres.length === 1 ? "Cierre" : "Cierres"} de ${nombra(cierres.map(mesTexto))}`);
    return lineas;
  }

  // Los movimientos del libro se cuentan aparte, y sus resúmenes salen de ellos: aquí, lo demás. Un libro sin leer por la app (null) frente a otro sí es una diferencia.
  // De los supuestos y del plan de deuda se quita lo que la app anota sola: la hora del último cálculo, la nota diaria y la última visita.
  function sinRecalculos(key, value) {
    if (key === "workbookData" && value) {
      const plan = objeto(value.monthlyPlanning), estimado = (row) => (row?.id === "variable-operational-spend" ? { ...row, planned: null } : row); // «Gasto variable estimado» sale de los movimientos
      return { ...value, transactions: Array.isArray(value.transactions), categoryMonthly: null, topMerchants: null, derived: null, metadata: { ...objeto(value.metadata), generatedAt: null },
        monthlyPlanning: Array.isArray(plan.sections) ? { ...plan, sections: plan.sections.map((s) => ({ ...s, rows: lista(s?.rows).map(estimado) })) } : value.monthlyPlanning };
    }
    if (key === "debtRoadmapState" && value) return { ...value, svdUltimaVisita: null };
    if (key !== "scenarioSettings" || !value) return value;
    return { ...value, healthScoreHistory: null, forecastAssumptions: { ...objeto(value.forecastAssumptions), generatedAt: null }, alerts: lista(value.alerts).map((alert) => ({ ...alert, createdAt: null, updatedAt: null })) };
  }
  const conjunto = (value) => lista(value).map(estable).sort().join("\n");

  /** Lo que difiere en partidas, cierres e importaciones y no lo dice ninguna línea: sin esto se afirmaría «los mismos datos» sin serlo. */
  function sinExplicar(local, cloud, lineas) {
    const otros = [];
    const detalle = (state) => new Map(lista(state.customPlanningRows).map((row) => [`${row.kind}|${row.id}|${row.monthKey}`, estable({ ...row, plannedValue: null })]));
    const a = detalle(local), b = detalle(cloud);
    if ([...a].some(([key, valor]) => b.has(key) && b.get(key) !== valor)) otros.push("detalles de partidas");
    const cierreA = ultimaDelMes(local), cierreB = ultimaDelMes(cloud);
    const mesesDistintos = [...new Set([...cierreA.keys(), ...cierreB.keys()])].filter((key) => (cierreA.get(key)?.status === "closed") === (cierreB.get(key)?.status === "closed") && distinto(cierreA.get(key), cierreB.get(key)));
    if (mesesDistintos.length) otros.push(`cierre de ${nombra(mesesDistintos.sort().map(mesTexto))}`);
    if (!lineas.some((linea) => /movimientos?$/.test(linea)) && conjunto(local.importBatches) !== conjunto(cloud.importBatches)) otros.push("historial de importaciones");
    const queda = [["customPlanningRows", "detalles de partidas"], ["monthClosures", "historial de cierres"]].filter(([key]) => conjunto(local[key]) !== conjunto(cloud[key]));
    if (!lineas.length && !otros.length) queda.forEach(([, nombre]) => otros.push(nombre));
    return otros;
  }

  /** Quedarse con la versión de este dispositivo no borra los cierres y reaperturas de la nube: tienen su propio registro y volverían al recargar. */
  function withCloudClosures(local, cloud) {
    const propios = new Set(lista(local?.monthClosures).map((c) => c.id));
    const ajenos = lista(cloud?.monthClosures).filter((c) => c.id && !propios.has(c.id));
    const cuando = (c) => String(c.occurredAt || c.reopenedAt || c.closedAt || "");
    if (!ajenos.length) return local;
    const junto = { ...local, monthClosures: [...lista(local.monthClosures), ...ajenos].sort((x, y) => cuando(x).localeCompare(cuando(y))) };
    // Los saldos por cuenta de cada cierre van en su propio almacén: los del cierre más reciente de cada mes.
    const saldos = (state) => objeto(almacen(objeto(state?.localStores)["month-close-balances"]));
    const mios = saldos(local), suyos = saldos(cloud), meses = { ...objeto(mios.months) };
    const nuevos = Object.entries(objeto(suyos.months)).filter(([mes, s]) => s && (!meses[mes] || String(s.closedAt || "") > String(meses[mes].closedAt || "")));
    if (nuevos.length) junto.localStores = { ...objeto(local.localStores), "month-close-balances": JSON.stringify({ ...suyos, ...mios, months: { ...meses, ...Object.fromEntries(nuevos) } }) };
    return junto;
  }

  /** Qué hay solo en cada versión, y en qué más difieren sin poder decir de quién es. `null`: no hay dos versiones que comparar. */
  function compareVersions(local, cloud, { nameFor = () => "" } = {}) {
    if (!local || typeof local !== "object" || !cloud || typeof cloud !== "object") return null;
    const otros = new Set();
    new Set([...Object.keys(local), ...Object.keys(cloud)]).forEach((key) => { if (!DERIVADOS.has(key) && distinto(sinRecalculos(key, local[key]), sinRecalculos(key, cloud[key]))) otros.add(NOMBRES[key] || "otros datos"); });
    const a = objeto(local.localStores), b = objeto(cloud.localStores);
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach((key) => { if (distinto(almacen(a[key]), almacen(b[key]))) otros.add(AUTOMATICOS.has(key) ? "registros automáticos" : "respuestas y ajustes"); });
    const mia = soloEn(local, cloud, nameFor), otra = soloEn(cloud, local, nameFor);
    sinExplicar(local, cloud, [...mia, ...otra]).forEach((nombre) => otros.add(nombre));
    return { local: mia, cloud: otra, otros: [...otros].sort((x, y) => x.localeCompare(y, "es")) };
  }

  const escapa = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /** Lo que enseña el diálogo. Con dos versiones: qué hay solo en cada una. Con cambios pendientes, como siempre. */
  function dialogView(assessment, { local, cloud, nameFor, canKeepLocal = false } = {}) {
    const conflicto = assessment.kind === "conflict";
    const fecha = (value) => (timestamp(value) ? new Date(value).toLocaleString("es-ES", conflicto ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" } : undefined) : "Fecha no disponible");
    const tarjeta = (titulo, cuando, pie) => `<article><span>${titulo}</span><strong>${fecha(cuando)}</strong>${pie}</article>`;
    if (!conflicto) {
      return {
        title: "Hay cambios pendientes de una sesión anterior",
        summary: "La copia local puede reanudar su sincronización, conservarse sin publicar o compararse con la nube.",
        comparison: tarjeta("Copia local", assessment.localAt, `<small>Huella ${escapa(assessment.localFingerprint)}</small>`) + tarjeta("Versión de la nube", assessment.remoteAt, `<small>Huella ${escapa(assessment.remoteFingerprint)}</small>`),
        hint: "Nada se sustituye sin elegir una acción. Descargar la copia local permite conservar ambas versiones.",
        later: "Continuar con la copia local", useCloud: "Usar la versión de la nube", keepLocal: false,
      };
    }
    let cambios = null;
    try { cambios = compareVersions(local, cloud, { nameFor }); } catch { /* sin comparación: quedan las fechas */ }
    const pie = (lineas) => (!cambios ? "" : lineas.length ? `<small>Solo está aquí:</small><ul>${lineas.map((l) => `<li>${escapa(l)}</li>`).join("")}</ul>` : "<small>Nada identificado solo aquí.</small>");
    const iguales = cambios && !cambios.local.length && !cambios.cloud.length && !cambios.otros.length;
    const nota = !cloud ? "No se ha podido leer la versión de la nube." : !cambios ? "No se ha podido comparar el contenido de las dos versiones." : iguales ? "Las dos versiones tienen los mismos datos." : cambios.otros.length ? `También difieren en: ${cambios.otros.join(", ")}.` : "";
    return {
      title: "Hay dos versiones que necesitan tu decisión",
      summary: "Este dispositivo y la nube tienen cambios distintos. Hasta que elijas, no se sustituye nada.",
      comparison: tarjeta("Este dispositivo", assessment.localAt, pie(cambios?.local)) + tarjeta("La nube", assessment.remoteAt, pie(cambios?.cloud)) + (nota ? `<p>${escapa(nota)}</p>` : ""),
      hint: `${canKeepLocal && cloud ? `Si te quedas con la de este dispositivo, la de la nube sigue en el historial de Ajustes${withCloudClosures(local, cloud) !== local ? " y sus cierres y reaperturas de mes se conservan" : ""}. ` : ""}${cloud ? "Si te quedas con la de la nube, lo que solo está aquí se pierde: descarga antes la copia local." : "Descarga la copia local para conservarla."}`,
      later: "Decidir más tarde", useCloud: "Quedarme con la de la nube", keepLocal: canKeepLocal,
    };
  }

  // Sin cabecera, una copia dañada tampoco equivale a una nube vacía.
  function unverifiedCloudError(authoritative, legacyError, normalizedError, snapshots) {
    if (authoritative.state) return null;
    if (legacyError || normalizedError) return legacyError || normalizedError;
    return authoritative.cloudHead.snapshotId || snapshots?.length
      ? { message: "ninguna de sus copias pasa la verificación" } : null;
  }

  return { unverifiedCloudError, assessRecovery, shortFingerprint, headAfterLoad, headApplied, compareVersions, dialogView, withCloudClosures };
});
