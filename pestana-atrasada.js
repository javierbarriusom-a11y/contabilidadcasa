"use strict";
// Varias pestañas abiertas a la vez (26/12/2026; G1, G3 y G6 de docs/GUARDADO_FIABILIDAD_2026-12-26.md). Cada guardado reescribe el estado entero con lo que la
// pestaña tiene en memoria: una que se quedó atrás, solo con abrir Hoy, borraba lo hecho en otra, aquí y en lo pendiente de subir, o pedía elegir entre «dos versiones».
// Ahora cada pestaña recuerda qué leyó de cada clave. Si otra la ha cambiado y esta no, coge lo del dispositivo; si solo ha cambiado esta, escribe. Si las dos han
// cambiado la misma, se juntan los elementos distintos (G2, `pestanaJuntar`). Si han cambiado el mismo, quedan las dos versiones y se pregunta (pestana-decidir.js).
// En lo que no se junta queda el último, y con sesión la nube pregunta: esa pestaña no se apunta la revisión de la otra.
// Sin aviso ni recarga: los datos se ponen al día al momento y la pantalla se repinta cuando no hay nada a medio escribir.
/* global projects:writable, debtLiquidations:writable, decisionEvents:writable, incomeActuals:writable, expenseActuals:writable, monthClosures:writable, importBatches:writable, dataInbox:writable, updateReceipts:writable, receiptAttachments:writable, e11bSettings:writable, balanceSettings:writable, scenarioSettings:writable, customPlanningRows:writable, deletedPlanningRows:writable, seriesOverrides:writable, rowLabelOverrides:writable, movementMappings:writable, movementActionTypes:writable, debtContractOverrides:writable, debtContractCustomEntries:writable, debtContractHiddenExampleIds:writable, debtRoadmapState:writable, budgets:writable, budgetPartidaOverrides:writable, budgetSurplusChoices:writable, decisionWorkflow:writable, currentScenario:writable, remoteHeadSnapshotId:writable, remoteHeadSettled:writable, nubeSinSesion:writable, remoteLoadedUserId:writable, selectorSignature:writable, visualMonthSelectorSignature:writable, visualAddSectionSignature:writable, visualBulkEditorSignature:writable, dataEntryMonthSignature:writable, seriesEditorSignature:writable, simulationSignature:writable */

const PESTANA_CABECERA = "nube-cabecera"; // la revisión de la nube de la que parte lo guardado en este dispositivo
const PESTANA_PROCEDENCIA = "procedencia-nube"; // por libro: de qué cuenta y revisión, confirmada por la nube, partió la copia de este dispositivo
const PESTANA_CHOQUES = "pestana-choques"; // clave → qué pestaña escribió encima de lo de otra sin haberlo leído
const PESTANA_ID = `${Date.now()}-${Math.random()}`;

// Cada clave del estado principal que es dato del hogar: cómo se lee, cómo se pone y qué vale vacía. Los cálculos se rehacen. Lo vigila tests/pestana-atrasada.test.cjs.
const PESTANA_DATOS = {
  projects: [() => projects, (v) => { projects = v; }, "[]"],
  debtLiquidations: [() => debtLiquidations, (v) => { debtLiquidations = v; }, "[]"],
  decisionEvents: [() => decisionEvents, (v) => { decisionEvents = v; }, "[]"],
  incomeActuals: [() => incomeActuals, (v) => { incomeActuals = v; }, "{}"],
  expenseActuals: [() => expenseActuals, (v) => { expenseActuals = v; }, "{}"],
  monthClosures: [() => monthClosures, (v) => { monthClosures = v; }, "[]"],
  importBatches: [() => importBatches, (v) => { importBatches = v; }, "[]"],
  dataInbox: [() => dataInbox, (v) => { dataInbox = v; }, "[]"],
  updateReceipts: [() => updateReceipts, (v) => { updateReceipts = v; }, "[]"],
  receiptAttachments: [() => receiptAttachments, (v) => { receiptAttachments = v; }, "{}"],
  e11b: [() => e11bSettings, (v) => { e11bSettings = v; }, "{}"],
  balanceSettings: [() => balanceSettings, (v) => { balanceSettings = v; }, "{}"],
  scenarioSettings: [() => scenarioSettings, (v) => { scenarioSettings = v; }, "{}"],
  customPlanningRows: [() => customPlanningRows, (v) => { customPlanningRows = v; }, "[]"],
  deletedPlanningRows: [() => deletedPlanningRows, (v) => { deletedPlanningRows = v; }, "{}"],
  seriesOverrides: [() => seriesOverrides, (v) => { seriesOverrides = v; }, "{}"],
  rowLabelOverrides: [() => rowLabelOverrides, (v) => { rowLabelOverrides = v; }, "{}"],
  movementMappings: [() => movementMappings, (v) => { movementMappings = v; }, "{}"],
  movementActionTypes: [() => movementActionTypes, (v) => { movementActionTypes = v; }, "{}"],
  debtContractOverrides: [() => debtContractOverrides, (v) => { debtContractOverrides = v; }, "{}"],
  debtContractCustomEntries: [() => debtContractCustomEntries, (v) => { debtContractCustomEntries = v; }, "[]"],
  debtContractHiddenExampleIds: [() => debtContractHiddenExampleIds, (v) => { debtContractHiddenExampleIds = v; }, "[]"],
  debtRoadmapState: [() => debtRoadmapState, (v) => { debtRoadmapState = v; }, "{}"],
  budgets: [() => budgets, (v) => { budgets = v; }, "[]"],
  budgetPartidaOverrides: [() => budgetPartidaOverrides, (v) => { budgetPartidaOverrides = v; }, "{}"],
  budgetSurplusChoices: [() => budgetSurplusChoices, (v) => { budgetSurplusChoices = v; }, "{}"],
  decisionWorkflow: [() => decisionWorkflow, (v) => { decisionWorkflow = v; }, "null"],
};

const pestana = {
  base: null, // clave completa → { nombre, disco: lo que se leyó o escribió, mia: lo que había en memoria entonces }
  libro: null, // el libro importado, tal como se leyó
  cabecera: null, // la última revisión compartida que ya se ha tenido en cuenta: solo cuenta una posterior
  sustituye: false, // se acaba de poner un estado entero a propósito (la nube, una copia, deshacer): se escribe tal cual
  choque: false, // esta pestaña ha pisado algo que no había leído: no puede dar por suya la revisión de la otra
  propias: new Set(), // lo que ha cambiado esta y aún no está en la nube
  cambios: 0, // cuántas veces ha cambiado algo esta pestaña
  anotada: null, // lo último que esta pestaña ha mandado a la bandeja (la promesa de su escritura)
  novedades: 0, // cuántas veces se ha puesto al día
  publicando: false, // hay una escritura en la nube ya preparada: la revisión de la que parte no se mueve
  esperaTurno: 15000,
  pintar: false,
  recargar: false,
};
const pestanaBorradores = new Set();

const pestanaClaveDe = (nombre) => storageKey(nombre === "decisionWorkflow" ? DECISION_WORKFLOW_KEY : nombre);
const pestanaNorma = (nombre, valor) => window.FinanceCanonicalSupabaseStore?.inputsKey({ [nombre]: valor }) ?? JSON.stringify(valor); // sin lo que la app anota sola

function pestanaJson(texto, vacio) {
  try { return pestanaLeerTexto(texto ?? vacio); } catch { return undefined; }
}
/** Los lotes de importación se guardan compactados (canonical-e5-operations.js); lo demás, tal cual. Quien compare con lo de memoria tiene que pasar por aquí. */
const pestanaLeerTexto = (texto) => { const valor = JSON.parse(texto); return window.FinanceCanonicalE5?.expandirLotes?.(valor) ?? valor; };
const pestanaTextoDe = (nombre) => { const valor = PESTANA_DATOS[nombre][0](); return (nombre === "importBatches" && window.FinanceCanonicalE5?.lotesATexto?.(valor)) || JSON.stringify(valor); };

/** Recién leído el dispositivo. Lo que hay en memoria se anota después, en `pestanaLista`, con las correcciones del arranque hechas. */
function pestanaLeida() {
  decidir.leida ??= decidirCopia();
  pestana.base = new Map(Object.keys(PESTANA_DATOS).map((nombre) => [pestanaClaveDe(nombre), { nombre, disco: guardadoEnDisco(pestanaClaveDe(nombre)), mia: null }]));
  pestana.libro = guardadoEnDisco(WORKBOOK_OVERRIDE_KEY);
  backupLocalStoresPayload(); // y los almacenes de cada pantalla (decidirAlmacen)
  pestanaCabeceraVista();
}

function pestanaLista() {
  pestana.sustituye = false;
  pestana.base?.forEach((base) => { base.mia = JSON.stringify(PESTANA_DATOS[base.nombre][0]()); });
  window.setTimeout(decidirRevisar, 1000); // lo que se dejó para más tarde
}

/** Pone `nuevo` dentro de `viejo` y conserva los objetos de siempre: un formulario abierto sigue apuntando a la partida que está cambiando. */
function pestanaPonerEn(viejo, nuevo) {
  if (!viejo || !nuevo || typeof viejo !== "object" || typeof nuevo !== "object" || Array.isArray(viejo) !== Array.isArray(nuevo) || Object.isFrozen(viejo)) return nuevo;
  if (Array.isArray(viejo)) {
    const porId = new Map(viejo.filter((item) => item?.id).map((item) => [item.id, item]));
    const lista = nuevo.map((item) => {
      const mismo = item?.id ? porId.get(item.id) : null;
      if (mismo) porId.delete(item.id); // dos con el mismo id no pueden acabar siendo el mismo objeto
      return mismo ? pestanaPonerEn(mismo, item) : item;
    });
    viejo.length = 0;
    lista.forEach((item) => viejo.push(item));
    return viejo;
  }
  Object.keys(viejo).forEach((clave) => { if (!Object.hasOwn(nuevo, clave)) delete viejo[clave]; });
  Object.keys(nuevo).forEach((clave) => { viejo[clave] = pestanaPonerEn(viejo[clave], nuevo[clave]); });
  return viejo;
}

/**
 * Los ajustes van todos en una clave, y ahí anota la app sola la nota de salud del día: se comparan uno a uno. Uno que no existía cuando se leyó y la otra
 * pestaña ya tiene es el de ella (esta solo lo rellena con su valor por defecto).
 */
function pestanaJuntarAjustes(antes, mios, nuevos) {
  const valor = { ...nuevos };
  let choque = false;
  Object.keys({ ...antes, ...mios }).forEach((campo) => {
    const norma = (de) => pestanaNorma("scenarioSettings", { [campo]: de?.[campo] });
    if (norma(mios) === norma(antes) || norma(mios) === norma(nuevos)) return;
    if (norma(nuevos) !== norma(antes)) {
      if (antes?.[campo] === undefined) return;
      choque = true;
    }
    if (mios[campo] === undefined) delete valor[campo]; else valor[campo] = mios[campo];
  });
  return { valor, choque };
}

// G2: lo que se puede juntar elemento a elemento si las dos pestañas lo han cambiado, y cómo se reconoce cada uno. Cada elemento es indivisible: el importe de una y el mes
// de la otra darían una partida que nadie ha escrito. Lo que no está aquí no se junta: saldos (importe y fecha van a la par), deuda, cierres, presupuestos e importaciones.
// La misma identidad con la que el estado canónico quita repetidos (canonical-state.js): si aquí fueran dos y allí una, al recargar se perdería la otra.
const pestanaTexto = (valor) => String(valor ?? "").trim().toLocaleLowerCase("es");
const pestanaClave = (item) => pestanaTexto(item?.id);
/** Una partida repite el id en varios meses. El tipo no la distingue. */
function pestanaClaveFila(item) {
  const [id, mes] = [item?.rowId || item?.id, item?.monthKey || item?.startMonthKey].map(pestanaTexto);
  return id && mes && `${id}|${mes}`;
}
const pestanaSerie = (clave) => clave.slice(0, clave.lastIndexOf("|"));
const PESTANA_JUNTABLES = {
  customPlanningRows: pestanaClaveFila,
  projects: pestanaClave,
  decisionEvents: pestanaClave,
  debtContractHiddenExampleIds: (item) => (typeof item === "string" ? item : undefined),
  deletedPlanningRows: null, seriesOverrides: null, rowLabelOverrides: null, budgetPartidaOverrides: null, budgetSurplusChoices: null, // por clave
  incomeActuals: null, expenseActuals: null, movementMappings: null, movementActionTypes: null, receiptAttachments: null,
};
// Una importación escribe todo esto a la vez. La de otra pestaña entra entera, con lo de aquí encima; una a medias aquí no se junta por partes.
const PESTANA_IMPORTACION = ["importBatches", "dataInbox", "updateReceipts"];
const PESTANA_CON_IMPORTACION = new Set(["incomeActuals", "expenseActuals", "movementMappings", "movementActionTypes", "receiptAttachments"]);

/** Los elementos por su identidad. Null si alguno no la tiene o se repite: entonces no se sabe qué es de quién. */
function pestanaElementos(valor, identidad) {
  if (!identidad) return valor && typeof valor === "object" && !Array.isArray(valor) ? new Map(Object.entries(valor)) : null;
  if (!Array.isArray(valor)) return null;
  const mapa = new Map(valor.map((item) => [identidad(item), item]));
  return mapa.size === valor.length && ![undefined, null, ""].some((nada) => mapa.has(nada)) ? mapa : null;
}

/**
 * Las series de partidas que no se pueden juntar mes a mes. Mover una partida es quitarla de un mes y ponerla en otro: si la otra pestaña también ha tocado esa serie, saldría
 * dos veces. Lo mismo si una la ha quitado entera o si una le quita un mes y la otra le pone otro.
 */
function pestanaSeriesEnChoque(a, m, n) {
  const series = new Map();
  [a, m, n].forEach((mapa, lado) => mapa.forEach((item, clave) => {
    const serie = pestanaSerie(clave);
    if (!series.has(serie)) series.set(serie, [new Map(), new Map(), new Map()]);
    series.get(serie)[lado].set(clave, pestanaNorma("elemento", { valor: item }));
  }));
  const difiere = (x, y) => x.size !== y.size || [...x].some(([clave, valor]) => y.get(clave) !== valor);
  const faltan = (x, y) => [...x.keys()].some((clave) => !y.has(clave)); // algo de x que no está en y
  return new Set([...series].filter(([, [antes, mio, nuevo]]) => {
    if (!difiere(antes, mio) || !difiere(antes, nuevo) || !difiere(mio, nuevo)) return false;
    const quita = faltan(antes, mio) || faltan(antes, nuevo), pone = faltan(mio, antes) || faltan(nuevo, antes);
    return (quita && pone) || (antes.size > 0 && (!mio.size || !nuevo.size));
  }).map(([serie]) => serie));
}

/**
 * Junta lo que han cambiado las dos a partir de lo que leyeron: altas de una y de otra, bajas y cambios de elementos distintos. Si han cambiado el mismo (o una lo ha
 * cambiado y la otra lo ha quitado) queda el de esta, como hasta ahora, y se dice cuál (`claves`). Null si no se puede juntar.
 */
function pestanaJuntar(nombre, antes, mios, nuevos) {
  if (!Object.hasOwn(PESTANA_JUNTABLES, nombre)) return null;
  const identidad = PESTANA_JUNTABLES[nombre];
  const [a, m, n] = [antes, mios, nuevos].map((valor) => pestanaElementos(valor, identidad));
  if (!a || !m || !n) return null;
  const filas = nombre === "customPlanningRows";
  const orden = (mapa, otro) => [...mapa.keys()].filter((clave) => otro.has(clave)).join("\n");
  // Si cualquiera las ha cambiado de orden, no se sabe cuál vale. En las partidas el orden no dice nada: el estado canónico las ordena por su cuenta al recargar.
  if (identidad && !filas && [[m, a], [n, a], [m, n]].some(([x, y]) => orden(x, y) !== orden(y, x))) return null;
  const series = filas ? pestanaSeriesEnChoque(a, m, n) : new Set();
  const norma = (mapa, clave) => (mapa.has(clave) ? pestanaNorma("elemento", { valor: mapa.get(clave) }) : null);
  const claves = [];
  /** ¿Vale el de esta pestaña? Si no, el de la otra. */
  const vale = (clave) => {
    if (series.has(pestanaSerie(clave))) { claves.push(clave); return true; }
    const [antesDe, mio, nuevo] = [a, m, n].map((mapa) => norma(mapa, clave));
    if (mio === antesDe || mio === nuevo) return false;
    if (nuevo !== antesDe) claves.push(clave);
    return true;
  };
  const juntos = [];
  n.forEach((item, clave) => {
    const deAqui = vale(clave);
    if (!deAqui) juntos.push([clave, item]); else if (m.has(clave)) juntos.push([clave, m.get(clave)]);
  });
  // Lo que solo está aquí: altas, que van delante si aquí se pusieron delante (el registro de decisiones), y lo cambiado aquí que la otra ha quitado.
  const delante = [];
  let vistoComun = false;
  m.forEach((item, clave) => {
    if (n.has(clave) || a.has(clave)) vistoComun = true;
    if (n.has(clave)) return;
    if (vale(clave)) (vistoComun || !a.size ? juntos : delante).push([clave, item]);
  });
  return { valor: pestanaDeElementos(identidad, [...delante, ...juntos]), choque: claves.length > 0, claves };
}

const pestanaDeElementos = (identidad, pares) => JSON.parse(JSON.stringify(identidad ? pares.map(([, item]) => item) : Object.fromEntries(pares)));

/** Otra ha escrito encima de unos elementos de aquí sin haberlos leído, pero con lo demás bien juntado: vale lo suyo salvo esos. */
function pestanaRecuperar(nombre, mios, nuevos, claves) {
  const identidad = PESTANA_JUNTABLES[nombre];
  const [m, n] = [mios, nuevos].map((valor) => pestanaElementos(valor, identidad));
  if (!m || !n) return null;
  claves.forEach((clave) => { if (m.has(clave)) n.set(clave, m.get(clave)); else n.delete(clave); });
  return pestanaDeElementos(identidad, [...n]);
}

/**
 * ¿Ha quitado una pestaña una partida (o uno de sus meses) y la otra ha cambiado algo que apunta a ella: un real, un ajuste del mes, un nombre, una clasificación? Cada cosa
 * va en su propia clave, así que por separado no se vería. `versiones`: nombre → [lo que se leyó, lo de aquí, lo de la otra].
 */
function pestanaCruce(versiones) {
  const mapas = new Map(Object.entries(versiones).map(([nombre, trio]) => [nombre, trio.map((valor) => pestanaElementos(valor, PESTANA_JUNTABLES[nombre]))]).filter(([, trio]) => trio.every(Boolean)));
  const quitadas = (lado) => {
    const [antes] = mapas.get("customPlanningRows") || [];
    const ahora = mapas.get("customPlanningRows")?.[lado];
    const series = new Set([...(ahora?.keys() || [])].map(pestanaSerie));
    const deFilas = [...(antes?.keys() || [])].filter((clave) => !ahora.has(clave)).map((clave) => (series.has(pestanaSerie(clave)) ? clave : pestanaSerie(clave)));
    const [borradasAntes] = mapas.get("deletedPlanningRows") || [];
    const deBorradas = [...(mapas.get("deletedPlanningRows")?.[lado] || [])].filter(([clave, valor]) => valor && !borradasAntes.get(clave) && /^(income|expense)\|/.test(clave))
      .map(([clave]) => pestanaTexto(clave.slice(clave.indexOf("|") + 1)));
    return [...deFilas, ...deBorradas];
  };
  const tocado = (lado) => [...mapas].filter(([nombre]) => nombre !== "deletedPlanningRows").flatMap(([, trio]) => [...trio[lado]]
    .filter(([clave, valor]) => JSON.stringify(trio[0].get(clave)) !== JSON.stringify(valor))
    .map(([clave, valor]) => `|${clave}|${JSON.stringify(valor)}|`.replace(/["\\]+/g, "|").toLocaleLowerCase("es")));
  return [[1, 2], [2, 1]].some(([uno, otro]) => {
    const refs = quitadas(uno);
    return refs.length > 0 && tocado(otro).some((texto) => refs.some((ref) => texto.includes(`|${ref}|`)));
  });
}

/** Lo mismo, con lo que hay ahora en esta pestaña y en el dispositivo. */
function pestanaHayCruce() {
  const versiones = {};
  let quizas = false;
  pestana.base.forEach((base, clave) => {
    if (base.mia === null || !Object.hasOwn(PESTANA_JUNTABLES, base.nombre)) return;
    const [leer, , vacio] = PESTANA_DATOS[base.nombre];
    const disco = guardadoEnDisco(clave);
    const mio = leer();
    if (disco === base.disco && JSON.stringify(mio) === base.mia) return;
    if (["customPlanningRows", "deletedPlanningRows"].includes(base.nombre)) quizas = true;
    const antes = pestanaJson(base.mia, vacio);
    versiones[base.nombre] = [antes, mio, disco === base.disco ? antes : pestanaJson(disco, vacio)];
  });
  return quizas && pestanaCruce(versiones);
}

/** ¿Hay algo en el dispositivo que esta pestaña no ha leído, entre lo que se junta? */
const pestanaOtraHaEscrito = () => [...pestana.base].some(([clave, base]) => base.mia !== null && Object.hasOwn(PESTANA_JUNTABLES, base.nombre) && guardadoEnDisco(clave) !== base.disco);

/** ¿Hay aquí una importación que aún no se ha guardado? */
function pestanaHayImportacion() {
  return PESTANA_IMPORTACION.some((nombre) => JSON.stringify(PESTANA_DATOS[nombre][0]()) !== pestana.base.get(pestanaClaveDe(nombre)).mia);
}

/** En `pestana-choques`, quién escribió encima de lo de otra: su id, o su id y en qué elementos. */
const pestanaChoqueDe = (choque) => (Array.isArray(choque) ? choque[0] : choque);

/** Una clave que otra pestaña ha escrito. Devuelve si lo que se ve ha cambiado. */
function pestanaClavePuesta(base, disco, choques, importacion = false) {
  const [leer, poner, vacio] = PESTANA_DATOS[base.nombre];
  const nuevo = pestanaJson(disco, vacio);
  if (nuevo === undefined) return false; // ilegible: se queda lo de aquí
  const mio = leer();
  const antes = pestanaJson(base.mia, vacio);
  const norma = (valor) => pestanaNorma(base.nombre, valor);
  const cambiada = JSON.stringify(mio) !== base.mia && norma(mio) !== norma(antes);
  if (norma(mio) === norma(nuevo) && !cambiada) {
    poner(pestanaPonerEn(mio, nuevo));
    Object.assign(base, { disco, mia: JSON.stringify(leer()) });
    return false;
  }
  if (norma(mio) === norma(nuevo)) { // ya coinciden: lo escribió esta por otro camino, o las dos lo mismo
    Object.assign(base, { disco, mia: JSON.stringify(mio) });
    pestanaAnotarPropia(base.nombre);
    return false;
  }
  const junto = !cambiada || (importacion && PESTANA_CON_IMPORTACION.has(base.nombre)) ? null
    : base.nombre === "scenarioSettings" ? pestanaJuntarAjustes(antes, mio, nuevo) : pestanaJuntar(base.nombre, antes, mio, nuevo);
  if (junto) {
    // Las dos versiones, a su registro antes de escribir la de aquí (pestana-decidir.js): se pregunta y, mientras, no se sube nada. Si no cabe o no se sabe describir, lo de siempre.
    const registrado = junto.claves?.length > 0;
    if (registrado) decidirRegistrar(base.nombre, antes, mio, nuevo, junto.claves);
    if (junto.choque && !registrado) { pestana.choque = true; choques[base.nombre] = junto.claves ? [PESTANA_ID, ...junto.claves] : PESTANA_ID; } // la otra tiene que saber que lo suyo no se ha leído
    poner(pestanaPonerEn(mio, junto.valor));
    Object.assign(base, { disco, mia: JSON.stringify(nuevo) }); // lo que esta ha cambiado sigue sin guardar
    return true;
  }
  const porElementos = Array.isArray(choques[base.nombre]);
  // Sin sesión no hay nube con la que comparar: en esos elementos vale lo último que se ha escrito.
  const pisada = !cambiada && pestana.propias.has(base.nombre) && choques[base.nombre] && pestanaChoqueDe(choques[base.nombre]) !== PESTANA_ID && (!porElementos || remoteUser);
  const recuperado = pisada && porElementos ? pestanaRecuperar(base.nombre, mio, nuevo, choques[base.nombre].slice(1)) : null;
  if (recuperado) {
    pestana.choque = true;
    poner(pestanaPonerEn(mio, recuperado));
    Object.assign(base, { disco, mia: JSON.stringify(nuevo) });
    return false; // sin repintar: repintar guarda, y no debe imponerse sola a la otra
  }
  if (cambiada || pisada) {
    pestana.choque = true;
    if (cambiada) choques[base.nombre] = PESTANA_ID;
    Object.assign(base, { disco, mia: pisada ? "null" : base.mia }); // lo de aquí vuelve a escribirse en el siguiente guardado
    return false;
  }
  poner(pestanaPonerEn(mio, nuevo));
  Object.assign(base, { disco, mia: JSON.stringify(leer()) });
  return true;
}

/** El libro importado (los movimientos del banco viven en él), si otra pestaña lo ha cambiado. Con otro nombre cambian todas las claves: se vuelve a abrir la app. */
function pestanaLibroPuesto() {
  const disco = guardadoEnDisco(WORKBOOK_OVERRIDE_KEY);
  if (disco === pestana.libro) return false;
  pestana.libro = disco;
  const libro = pestanaJson(disco || null, "null");
  if (!libro?.metadata || !libro.monthlyPlanning || pestanaNorma("workbookData", libro) === pestanaNorma("workbookData", baseData)) return false;
  if (libro.metadata.sourceWorkbook !== baseData?.metadata?.sourceWorkbook) { pestana.recargar = pestana.choque = true; return false; }
  loadWorkbookOverride();
  return true;
}

function pestanaAnotarPropia(nombre) {
  pestana.propias.add(nombre);
  pestana.cambios += 1;
}

/** Coge del dispositivo lo que otra pestaña haya cambiado y esta no. No repinta: eso, cuando se pueda (`pestanaPintar`). Devuelve si había algo nuevo. */
function pestanaPonerseAlDia() {
  if (!pestana.base || pestana.sustituye || globalThis.FinanceImportarAparte?.activa || decidirOtraCopia()) return false;
  if (!pestana.base.has(pestanaClaveDe("projects"))) { pestanaLeida(); pestanaLista(); return false; } // aquí se ha importado otro libro: sus claves llevan otro nombre
  const cabecera = guardadoEnDisco(PESTANA_CABECERA); // antes que los datos: así lo que se lee ya incluye lo publicado
  const choques = pestanaJson(guardadoEnDisco(PESTANA_CHOQUES), "{}") || {};
  const choquesAntes = JSON.stringify(choques);
  const puestas = [];
  const importacion = pestanaHayImportacion(); // antes de tocar nada
  if (pestanaHayCruce()) { pestana.choque = true; choques.customPlanningRows ||= [PESTANA_ID]; }
  let vistos = false;
  pestana.base.forEach((base, clave) => {
    const disco = guardadoEnDisco(clave);
    if (base.mia === null || disco === base.disco) return;
    const propias = pestana.cambios;
    if (pestanaClavePuesta(base, disco, choques, importacion)) vistos = true;
    if (pestana.cambios === propias) puestas.push(base.nombre); // lo que escribió esta misma (importar guarda por su cuenta) no es de otra
  });
  decidirAdoptada();
  if (pestanaLibroPuesto()) { puestas.push("libro"); vistos = true; }
  if (JSON.stringify(choques) !== choquesAntes) storageSet(PESTANA_CHOQUES, JSON.stringify(choques));
  pestanaCabeceraPuesta(cabecera);
  if (!puestas.length) return false;
  pestana.novedades += 1;
  pestanaSinSesionAlDia();
  if (vistos) {
    selectorSignature = visualMonthSelectorSignature = visualAddSectionSignature = visualBulkEditorSignature = dataEntryMonthSignature = seriesEditorSignature = simulationSignature = "";
    if (puestas.includes("scenarioSettings") || puestas.includes("balanceSettings")) pestanaAjustesAlEstado();
    scheduleCanonicalRefresh("state-change");
    pestana.pintar = true;
  }
  return true;
}

/** `state` sale de los ajustes; sin esto, el siguiente guardado volvería a escribir los de antes. Lo que está a medio escribir se queda como está. */
function pestanaAjustesAlEstado() {
  if (!state) return;
  const aMedias = [...pestanaBorradores].filter((campo) => campo.isConnected).map((campo) => [campo, campo.value, campo.checked]);
  currentScenario = scenarioSettings.currentScenario || "Base";
  writeControls({ ...baseData.assumptions, ...scenarioSettings, autoCapSavings: scenarioSettings.autoCapSavings ?? true });
  aMedias.forEach(([campo, valor, marcado]) => { if (campo.type === "checkbox" || campo.type === "radio") campo.checked = marcado; else if (campo.type !== "file") campo.value = valor; });
}

/** Lo de aquí ya incluye lo que otra pestaña cambió sin sesión: vale el punto de partida que anotó ella (nube-sin-sesion.js). */
function pestanaSinSesionAlDia() {
  if (!nubeSinSesion) return;
  const guardado = nubeSinSesionLeer();
  if (guardado?.cambios) nubeSinSesion = guardado;
  else if (!nubeSinSesion.cambios) nubeSinSesion.datos = nubeSinSesionClave();
}

/** Antes de escribir una clave del estado: si otra pestaña la ha cambiado, primero se pone al día. Devuelve lo que hay que escribir. */
function pestanaAntesDeEscribir(clave, valor) {
  const base = pestana.base?.get(clave);
  if (!base || base.mia === null || pestana.sustituye || decidirOtraCopia()) return valor;
  const relacionadas = valor !== base.mia && Object.hasOwn(PESTANA_JUNTABLES, base.nombre); // un real apunta a una partida, que va en otra clave
  if (guardadoEnDisco(clave) === base.disco && !(relacionadas && pestanaOtraHaEscrito())) return valor;
  pestanaPonerseAlDia();
  return pestanaTextoDe(base.nombre);
}

/** Escrita de verdad (no se llama si no ha cabido: esa clave sigue sin guardar). */
function pestanaEscrita(clave, valor) {
  if (clave === WORKBOOK_OVERRIDE_KEY) { pestana.libro = valor; return; }
  const base = pestana.base?.get(clave);
  if (!base) return;
  const disco = valor;
  if (base.nombre === "importBatches") valor = JSON.stringify(pestanaJson(disco, "[]")); // en memoria van enteros
  if (base.mia !== null && valor !== base.mia && pestanaNorma(base.nombre, pestanaJson(valor, "null")) !== pestanaNorma(base.nombre, pestanaJson(base.mia, "null"))) {
    pestanaAnotarPropia(base.nombre);
    const choques = pestanaJson(guardadoEnDisco(PESTANA_CHOQUES), "{}") || {};
    if (choques[base.nombre] && pestanaChoqueDe(choques[base.nombre]) !== PESTANA_ID) { delete choques[base.nombre]; storageSet(PESTANA_CHOQUES, JSON.stringify(choques)); } // se ha escrito sabiendo lo que había
  }
  Object.assign(base, { disco, mia: valor });
}

/** Con todo lo publicado o leído de la nube ya en el dispositivo, las demás pestañas pueden partir de esa revisión. */
function pestanaCabeceraAnotar() {
  if (!pestana.base || !remoteUser || !remoteHeadKnown || !remoteHeadSnapshotId || decidirOtraCopia()) return;
  if (pestana.choque || guardadosFallidos.size) { pestanaProcedencia(false); return; }
  if (guardadoEnDisco(PESTANA_CABECERA) !== pestana.cabecera) { pestanaPonerseAlDia(); return; } // otra ha apuntado una posterior mientras esta acababa: no se retrocede
  const texto = JSON.stringify({ usuario: remoteUser.id, snapshotId: remoteHeadSnapshotId, asentada: remoteHeadSettled });
  if (texto !== guardadoEnDisco(PESTANA_CABECERA)) storageSet(PESTANA_CABECERA, texto);
  pestana.cabecera = guardadoEnDisco(PESTANA_CABECERA);
  if (startupRecoveryContext) startupRecoveryContext.cabecera = pestana.cabecera; // la ha apuntado esta, no otra
  pestanaProcedencia(true);
}

/**
 * Anota por libro la revisión confirmada y su cuenta (28/12/2026, P0 entre cuentas, #975). Acredita solo esa base: no dice de quién es lo que se haya cambiado después ni lo que ya hubiera.
 * Nadie la lee todavía. Si no se puede anotar, se quita la de otra cuenta, que ya no valdría. Va directa al almacén: que falle no puede contar como un dato sin guardar ni avisar de nada.
 */
function pestanaProcedencia(confirmada) {
  try {
    const clave = storageKey(PESTANA_PROCEDENCIA), usuario = remoteUser.id, almacen = window.localStorage; // aquí dentro: el navegador puede negar hasta el propio almacén
    const previa = pestanaJson(almacen.getItem(clave), "null");
    if (confirmada && previa?.usuario === usuario && previa.snapshotId === remoteHeadSnapshotId) return;
    if (confirmada && !globalThis.FinanceImportarAparte?.ocupado()) {
      const texto = JSON.stringify({ usuario, origen: sourceStateKey(), snapshotId: remoteHeadSnapshotId, anotada: new Date().toISOString() });
      try { almacen.setItem(clave, texto); } catch { /* no cabe: se mira abajo */ }
      if (almacen.getItem(clave) === texto) return;
    }
    if (almacen.getItem(clave) !== null && previa?.usuario !== usuario) almacen.removeItem(clave);
  } catch { /* sin almacén no hay nada que anotar */ }
}

/** Lo que la nube acaba de decir, o lo que se acaba de elegir, manda sobre la revisión compartida que hubiera hasta ahora. */
function pestanaCabeceraVista() {
  pestana.cabecera = guardadoEnDisco(PESTANA_CABECERA);
}

function pestanaCabeceraPuesta(texto) {
  if (texto === pestana.cabecera || pestana.choque || pestana.publicando || !remoteHeadKnown) return;
  pestana.cabecera = texto;
  const cabecera = pestanaJson(texto, "null");
  if (!cabecera?.snapshotId || cabecera.usuario !== remoteUser?.id || cabecera.snapshotId === remoteHeadSnapshotId) return;
  remoteHeadSnapshotId = cabecera.snapshotId;
  remoteHeadSettled = cabecera.asentada || null;
  if (remoteSaveQueue?.snapshot().lastError?.code === "REMOTE_WRITE_CONFLICT") window.setTimeout(() => remoteSaveQueue?.flush()); // el choque era con lo que ya se ha cogido
}

/** Con qué se abrió la pregunta de recuperación. Si otra pestaña cambia o publica algo con ella a la vista, lo que enseña ya no vale. */
const pestanaPregunta = () => ({ datos: nubeSinSesionClave(), cabecera: guardadoEnDisco(PESTANA_CABECERA), sesion: decidirContexto() });
async function pestanaPreguntaVieja(context) {
  pestanaPonerseAlDia();
  const ahora = pestanaPregunta();
  if (ahora.datos === context.datos && ahora.cabecera === context.cabecera && ahora.sesion === context.sesion) return false;
  closeStartupRecovery();
  remoteLoadedUserId = null;
  await readDurableRemoteSave();
  await loadRemoteState(); // con lo de ahora: si sigue habiendo algo que decidir, se vuelve a preguntar
  return true;
}

/**
 * Elegida la nube, ya puesta: retira de la bandeja lo que se ha enseñado y lo último que esta pestaña haya anotado hasta ahora, cada uno por el identificador de su escritura. Lo que se anote
 * después se queda, aunque sea de esta pestaña y vuelva al mismo valor. `vigente: false`: la sesión ha cambiado mientras tanto y no se sigue. `editado`: hay algo posterior, que sube como cualquier otro cambio.
 */
async function pestanaRetirarDescartado(context) {
  const bandeja = ensureDurableOutbox(), id = durableOutboxId(), sesion = decidirContexto(), puesta = nubeSinSesionClave(), anotada = pestana.anotada;
  const vigente = () => decidirContexto() === sesion;
  let retirada = await bandeja.remove(id, Infinity, context.record);
  if (!vigente()) return { vigente: false };
  const mia = await Promise.resolve(anotada).catch(() => null);
  if (!vigente()) return { vigente: false };
  const queda = retirada === "fallo" ? null : await bandeja.get(id);
  if (!vigente()) return { vigente: false };
  if (queda && mia && window.FinanceDurableOutbox.same(queda, mia)) retirada = await bandeja.remove(id, Infinity, mia);
  return { vigente: vigente(), retirada, editado: pestana.anotada !== anotada || nubeSinSesionClave() !== puesta };
}

/** Un estado puesto a propósito ya está guardado. `nube`: además es el de la nube, así que aquí no queda nada propio por subir. */
function pestanaSustituida(nube = false) {
  decidirCopiaPuesta();
  if ((!pestana.sustituye && !nube) || globalThis.FinanceImportarAparte?.activa) return; // preparado aparte: aún no se ha guardado nada
  pestana.sustituye = false;
  pestana.choque = false;
  pestanaCabeceraVista();
  if (nube) { sinSitio.nube = guardadoMarca(); pestana.propias.clear(); pestanaCabeceraAnotar(); }
}

/** Las pestañas publican de una en una: cada una parte de lo que ha dejado la anterior. Si otra no suelta el turno no se compite: lo pendiente se queda y se reintenta. */
async function pestanaTurno(tarea) {
  if (!navigator.locks?.request) return tarea(); // sin turnos en este navegador: la nube solo acepta a quien parte de la última revisión
  const espera = new AbortController();
  const limite = window.setTimeout(() => espera.abort(), pestana.esperaTurno);
  let dentro = false;
  try {
    return await navigator.locks.request("finanzas-casa-nube", { signal: espera.signal }, () => { dentro = true; window.clearTimeout(limite); return tarea(); });
  } catch (error) {
    window.clearTimeout(limite);
    if (dentro) throw error;
    if (espera.signal.aborted) throw Object.assign(new Error("Otra pestaña está sincronizando."), { code: "TURNO_OCUPADO", retryable: true });
    return tarea(); // el navegador no permite usar turnos aquí
  }
}

/** De qué usuario, revisión y datos sale lo que se va a publicar. Si al tener el turno ya no es lo mismo, no vale. */
const pestanaMarca = () => [remoteUser?.id, sourceStateKey(), remoteHeadSnapshotId, pestana.novedades, pestana.cambios].join("|");
const pestanaCaptura = () => ({ payload: appStatePayload(), marca: pestanaMarca() });

/** Lo que hay que publicar ahora mismo, con lo de las demás pestañas. Entre esto y la revisión de la que parte la escritura no puede pasar nada: va todo seguido. */
function pestanaParaPublicar(captura) {
  pestanaPonerseAlDia();
  const bloqueo = decidirBloqueo();
  if (bloqueo) throw Object.assign(new Error(decidir.sinCargar === remoteUser?.id ? DECIDIR_NO_CABE : DECIDIR_MENSAJES[bloqueo]), { code: "DECISION_PENDIENTE", retryable: false });
  if (pestanaMarca() === captura.marca) return captura.payload;
  refreshCanonicalSnapshot("state-change");
  refreshCanonicalLedger("state-change");
  return appStatePayload();
}

/** Mientras se escribe en la nube, la revisión de partida no cambia. Si la rechaza porque otra pestaña publicó antes y aquí ya está lo suyo, se vuelve a componer. */
async function pestanaPublicando(tarea) {
  const partida = remoteHeadSnapshotId;
  pestana.publicando = true;
  try {
    return await tarea();
  } catch (error) {
    pestana.publicando = false;
    if (error?.code === "REMOTE_WRITE_CONFLICT") {
      pestanaPonerseAlDia();
      if (remoteHeadKnown && remoteHeadSnapshotId !== partida) error.retryable = true;
    }
    throw error;
  } finally {
    pestana.publicando = false;
  }
}

function pestanaAMedias() {
  const activo = document.activeElement;
  if (document.querySelector("dialog[open]") || activo?.isContentEditable || activo?.matches?.("textarea, select, input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio])")) return true;
  pestanaBorradores.forEach((campo) => { if (!campo.isConnected) pestanaBorradores.delete(campo); });
  return [...pestanaBorradores].some((campo) => campo.getClientRects().length > 0 && (campo.type === "checkbox" || campo.type === "radio" ? campo.checked !== campo.defaultChecked : campo.value !== campo.defaultValue && campo.value !== ""));
}

/** Repinta con lo nuevo si la pestaña se ve y no hay nada a medio escribir; si no, espera al siguiente momento. */
function pestanaPintar() {
  if ((!pestana.pintar && !pestana.recargar) || document.hidden || pestanaAMedias()) return;
  if (pestana.recargar) { if (!guardadosFallidos.size) window.location.reload(); return; }
  pestana.pintar = false;
  const foco = document.activeElement?.id;
  refreshFromPersistedState();
  if (foco && document.activeElement === document.body) qs(foco)?.focus({ preventScroll: true });
}

let pestanaEspera = 0;
function pestanaRevisar() {
  window.clearTimeout(pestanaEspera);
  pestanaEspera = window.setTimeout(() => { pestanaPonerseAlDia(); pestanaPintar(); }, 60); // la otra escribe muchas claves seguidas
}

window.addEventListener("storage", (event) => {
  if (event.key === null || event.key === WORKBOOK_OVERRIDE_KEY || event.key === PESTANA_CABECERA || pestana.base?.has(event.key)) pestanaRevisar();
});
window.addEventListener("hashchange", () => { pestanaPonerseAlDia(); }, true); // antes de pintar la pantalla a la que se va
window.addEventListener("pageshow", (event) => { if (event.persisted) pestanaRevisar(); });
window.addEventListener("focus", pestanaRevisar);
document.addEventListener("visibilitychange", () => { if (!document.hidden) pestanaRevisar(); });
document.addEventListener("input", (event) => { if (event.target?.matches?.("input, textarea, select")) pestanaBorradores.add(event.target); }, true);
document.addEventListener("focusout", () => { if (pestana.pintar || pestana.recargar) pestanaRevisar(); });

const guardadoSesion = { id: "", vez: 0 };
/** De qué cuenta, origen y sesión es la versión de ahora. Un acuse solo vale para la marca con la que salió: ni para otra cuenta ni para la misma tras volver a entrar. */
function guardadoMarca() {
  const id = durableOutboxId();
  if (id !== guardadoSesion.id) {
    Object.assign(guardadoSesion, { id, vez: guardadoSesion.vez + 1 });
    decidirOtroContexto();
  }
  return [id, guardadoSesion.vez, sinSitio.version].join("|");
}

/** Dónde está lo que no ha cabido aquí: `perdido` (en ningún sitio), `pendiente` (esperando a la nube) o `nube` (la nube ya lo tiene). Solo se dice «nube» con su acuse. */
function guardadoDonde() {
  if (!guardadosFallidos.size || guardadoAplazado) return "";
  const sube = [...guardadosFallidos.keys()].every((key) => !key.endsWith(LOCAL_STORE_PRE_SYNC_SUFFIX) && (key !== WORKBOOK_OVERRIDE_KEY || baseData?.metadata?.sourceWorkbookStatus === "Leído desde la app"));
  if (sube && remoteUser && sinSitio.nube === guardadoMarca()) return "nube";
  return sube && remoteUser && sinSitio.sinBandeja !== guardadoMarca() ? "pendiente" : "perdido";
}

/** El aviso, la hora, el pie del menú y el estado dicen lo mismo. Devuelve si ha cambiado. */
function guardadoDecir() {
  const donde = guardadoDonde(), lleno = [...guardadosFallidos.values()].every((fallo) => fallo.lleno);
  if (sinSitio.dicho === donde + lleno) return false;
  sinSitio.dicho = donde + lleno;
  const box = qs("guardadoError");
  if (box) {
    box.dataset.estado = donde;
    box.toggleAttribute("data-lleno", lleno);
    box.hidden = !donde;
  }
  updateSyncUi(...ultimoEstado);
  if (qs("durabilityTime")) qs("durabilityTime").textContent = horaGuardadoTexto();
  try { globalThis.renderNavegacionV2?.(); } catch (error) { console.error(error); } // el pie del menú repite esa línea; pintarlo mal no puede deshacer un guardado
  return true;
}
