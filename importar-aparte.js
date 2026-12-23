// Preparar una importación sin que se note (22/12/2026, docs/IMPORTACION_APARTE.md). La app NO lo carga todavía.
//
// Ejecuta el MISMO código que importa de verdad, pero sobre copias de los datos y con un almacén recibido, y devuelve los originales antes de ceder el turno.
// Mientras corre, nada más puede ejecutarse, así que nadie ve el estado intermedio. Lo que tocaría la pantalla o la nube se apunta y se hace al aplicar.
(function attachImportarAparte(root) {
  "use strict";
  /* global state:writable, baseData:writable, projects:writable, debtLiquidations:writable, decisionEvents:writable, incomeActuals:writable, expenseActuals:writable, monthClosures:writable, importBatches:writable, dataInbox:writable, updateReceipts:writable, receiptAttachments:writable, e11bSettings:writable, balanceSettings:writable, scenarioSettings:writable, customPlanningRows:writable, deletedPlanningRows:writable, seriesOverrides:writable, rowLabelOverrides:writable, movementMappings:writable, movementActionTypes:writable, debtContractOverrides:writable, debtContractCustomEntries:writable, debtContractHiddenExampleIds:writable, debtRoadmapState:writable, budgets:writable, budgetPartidaOverrides:writable, budgetSurplusChoices:writable, lastLocalSaveAt:writable, variableOperationalSpendCacheKey:writable, variableOperationalSpendCache:writable, llegaraTardeIndice:writable, previsionV2DiasCobroCache:writable */

  // Los datos del hogar en memoria: los que se guardan (saveLocalSnapshot) más `state`. Se copian enteros, porque la importación modifica varios por dentro.
  // Uno nuevo que falte aquí lo descubre la prueba que compara TODAS las variables de la app antes y después.
  const DATOS = {
    baseData: [() => baseData, (v) => { baseData = v; }],
    state: [() => state, (v) => { state = v; }],
    projects: [() => projects, (v) => { projects = v; }],
    debtLiquidations: [() => debtLiquidations, (v) => { debtLiquidations = v; }],
    decisionEvents: [() => decisionEvents, (v) => { decisionEvents = v; }],
    incomeActuals: [() => incomeActuals, (v) => { incomeActuals = v; }],
    expenseActuals: [() => expenseActuals, (v) => { expenseActuals = v; }],
    monthClosures: [() => monthClosures, (v) => { monthClosures = v; }],
    importBatches: [() => importBatches, (v) => { importBatches = v; }],
    dataInbox: [() => dataInbox, (v) => { dataInbox = v; }],
    updateReceipts: [() => updateReceipts, (v) => { updateReceipts = v; }],
    receiptAttachments: [() => receiptAttachments, (v) => { receiptAttachments = v; }],
    e11bSettings: [() => e11bSettings, (v) => { e11bSettings = v; }],
    balanceSettings: [() => balanceSettings, (v) => { balanceSettings = v; }],
    scenarioSettings: [() => scenarioSettings, (v) => { scenarioSettings = v; }],
    customPlanningRows: [() => customPlanningRows, (v) => { customPlanningRows = v; }],
    deletedPlanningRows: [() => deletedPlanningRows, (v) => { deletedPlanningRows = v; }],
    seriesOverrides: [() => seriesOverrides, (v) => { seriesOverrides = v; }],
    rowLabelOverrides: [() => rowLabelOverrides, (v) => { rowLabelOverrides = v; }],
    movementMappings: [() => movementMappings, (v) => { movementMappings = v; }],
    movementActionTypes: [() => movementActionTypes, (v) => { movementActionTypes = v; }],
    debtContractOverrides: [() => debtContractOverrides, (v) => { debtContractOverrides = v; }],
    debtContractCustomEntries: [() => debtContractCustomEntries, (v) => { debtContractCustomEntries = v; }],
    debtContractHiddenExampleIds: [() => debtContractHiddenExampleIds, (v) => { debtContractHiddenExampleIds = v; }],
    debtRoadmapState: [() => debtRoadmapState, (v) => { debtRoadmapState = v; }],
    budgets: [() => budgets, (v) => { budgets = v; }],
    budgetPartidaOverrides: [() => budgetPartidaOverrides, (v) => { budgetPartidaOverrides = v; }],
    budgetSurplusChoices: [() => budgetSurplusChoices, (v) => { budgetSurplusChoices = v; }],
  };
  // Cachés y marcas: no son datos y se recalculan solas. Se devuelven tal como estaban.
  const CACHES = {
    lastLocalSaveAt: [() => lastLocalSaveAt, (v) => { lastLocalSaveAt = v; }],
    variableOperationalSpendCacheKey: [() => variableOperationalSpendCacheKey, (v) => { variableOperationalSpendCacheKey = v; }],
    variableOperationalSpendCache: [() => variableOperationalSpendCache, (v) => { variableOperationalSpendCache = v; }],
    llegaraTardeIndice: [() => llegaraTardeIndice, (v) => { llegaraTardeIndice = v; }],
    previsionV2DiasCobroCache: [() => previsionV2DiasCobroCache, (v) => { previsionV2DiasCobroCache = v; }],
  };
  const fotografiar = (grupo) => Object.fromEntries(Object.entries(grupo).map(([nombre, [leer]]) => [nombre, leer()]));
  const poner = (grupo, valores) => Object.entries(grupo).forEach(([nombre, [, escribir]]) => escribir(valores[nombre]));

  /**
   * @param {() => any} tarea la importación. Tiene que ser síncrona: con esperas, la app vería las copias.
   * @param {{ storage: { getItem: (clave: string) => string | null, setItem: (clave: string, valor: string) => void } }} opciones donde lee y escribe.
   * @returns {{ vigente: () => boolean, aplicar: () => any }} si `tarea` falla, lanza su error con todo devuelto.
   */
  function preparar(tarea, { storage }) {
    if (api.activa) throw new Error("Ya hay una importación preparándose.");
    if (typeof storage?.getItem !== "function" || typeof storage?.setItem !== "function") throw new Error("Falta el almacén de la preparación.");
    const antes = fotografiar(DATOS);
    const caches = fotografiar(CACHES);
    const huella = JSON.stringify(antes);
    const copias = structuredClone(antes); // de una vez: lo que dos variables comparten lo siguen compartiendo las copias
    const despues = [];
    let salida;
    let preparado;
    api.activa = { storage, despues };
    try {
      poner(DATOS, copias);
      salida = tarea();
      if (typeof salida?.then === "function") throw new Error("La importación no puede tener esperas.");
      preparado = fotografiar(DATOS);
    } finally {
      poner(DATOS, antes);
      poner(CACHES, caches);
      api.activa = null;
    }
    let usado = false;
    /** ¿Los datos siguen como cuando se preparó? Si no, aplicar pisaría lo que haya cambiado mientras tanto. */
    const vigente = () => !usado && JSON.stringify(fotografiar(DATOS)) === huella;
    return {
      vigente,
      /** Pone lo preparado en la app y hace lo aplazado. No escribe en el almacén: eso lo hace antes quien confirma el guardado. */
      aplicar() {
        if (!vigente()) throw new Error("Los datos han cambiado desde que se preparó la importación.");
        usado = true;
        poner(DATOS, preparado);
        despues.forEach((hacer) => hacer());
        scheduleLocalStoreSync(); // al importar de verdad lo pide el propio guardado: recoge en disco y en la nube la previsión ya recalculada
        return salida?.terminar ? salida.terminar() : salida;
      },
    };
  }

  const api = { activa: null, preparar };
  root.FinanceImportarAparte = api;
})(globalThis);
