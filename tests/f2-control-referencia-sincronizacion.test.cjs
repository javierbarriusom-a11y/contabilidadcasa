// F2 · referencia original congelada: sincronización y copias (revisión de Codex del 20/12/2026 sobre 77422ed7).
// «Antes de publicar demuestra con datos sintéticos que la sincronización no pierde originales ya congelados del mismo hogar. Prueba
// nube con referencia existente frente a dispositivo desactualizado, copia anterior sin almacén y recarga tras sincronizar. […]
// verifica que escribir por localStorage no omite la sincronización.»
// Documento: docs/rediseno/F2_CONTROL_REFERENCIA_ORIGINAL.md §2 bis. Datos SINTÉTICOS: ningún importe ni partida del hogar.
// Se cargan las funciones REALES de app.js que guardan y restauran los almacenes de la copia (BACKUP_LOCAL_STORES, storageKey,
// storageGet, storageSet, isBackupLocalStoreKey, scheduleLocalStoreSync, backupLocalStoresPayload, restoreBackupLocalStores) y la
// vista entera de Previsión (views/prevision-v2.js, que registra la fusión propia de este almacén). La «nube» es un objeto en memoria con
// el `localStores` que subiría appStatePayload(); `queueRemoteSave` se sustituye por un contador que sube ese payload a la nube simulada.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const appJs = read("app.js");
const prevision = read("views/prevision-v2.js");

function extraer(fuente, nombre) {
  const start = fuente.indexOf(`function ${nombre}(`);
  assert.ok(start >= 0, `No existe la función ${nombre}`);
  let depth = 0;
  for (let i = fuente.indexOf("{", fuente.indexOf(")", start)); i < fuente.length; i += 1) {
    if (fuente[i] === "{") depth += 1;
    else if (fuente[i] === "}" && --depth === 0) return fuente.slice(start, i + 1);
  }
  throw new Error(`Cuerpo sin cerrar en ${nombre}`);
}

function bloqueConst(nombre) {
  const start = appJs.indexOf(`const ${nombre} = [`);
  assert.ok(start >= 0, `No existe ${nombre}`);
  return appJs.slice(start, appJs.indexOf("\n];", start) + 3);
}

const ALMACEN = "control-referencia-original";
const DE_APP = ["storageKey", "storageGet", "guardadoEnDisco", "guardadoPendiente", "guardadoFallido", "storageSet", "isBackupLocalStoreKey", "scheduleLocalStoreSync", "backupLocalStoresPayload", "restoreBackupLocalStores"];

/** Un dispositivo: su propio localStorage (o el de una «recarga», si se pasa) y el libro del hogar activo. */
function dispositivo(hogar = "hogar-sintetico-a", almacen = new Map()) {
  const sandbox = {
    console, Intl, URLSearchParams, Date, JSON,
    document: { readyState: "loading", addEventListener() {}, documentElement: { dataset: {} } },
    memoryStorage: {},
    baseData: { metadata: { sourceWorkbook: hogar } },
    subidas: 0,
    nube: null,
  };
  sandbox.window = {
    localStorage: { getItem: (k) => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)) },
    setTimeout: (fn) => { sandbox.pendientes.push(fn); return sandbox.pendientes.length; },
    clearTimeout: () => {},
  };
  sandbox.pendientes = [];
  sandbox.localStorage = sandbox.window.localStorage;
  sandbox.globalThis = sandbox;
  sandbox.almacen = almacen;
  vm.createContext(sandbox);
  vm.runInContext(`${bloqueConst("BACKUP_LOCAL_STORES")}
const LOCAL_STORE_PRE_SYNC_SUFFIX = ":antes-de-sincronizar";
const reintentandoGuardados = false;
const guardadosFallidos = new Map(); // nada ha fallado: el aviso de «sin guardar» no entra en juego
let applyingLocalStores = false;
let localStoreSyncTimer = null;
function round2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }
function isoLocalDate(d) { return d.toISOString().slice(0, 10); }
function displayShortDate(iso) { return iso; }
function escapeHtml(s) { return String(s); }
// La subida de siempre: queueRemoteSave() sube appStatePayload(), cuyo localStores es backupLocalStoresPayload().
function queueRemoteSave() { globalThis.subidas += 1; if (globalThis.nube) globalThis.nube.localStores = backupLocalStoresPayload(); }
${DE_APP.map((n) => extraer(appJs, n)).join("\n")}`, sandbox);
  vm.runInContext(prevision, sandbox);
  /** Ejecuta los temporizadores pendientes (el agrupado de 900 ms de scheduleLocalStoreSync). */
  sandbox.correr = () => { const lista = sandbox.pendientes.splice(0); lista.forEach((fn) => fn()); };
  return sandbox;
}

const clave = (hogar = "hogar-sintetico-a") => `${ALMACEN}:${hogar}`;
const ref = (resultado, maximo, minimo, capturadoEl) => ({ resultado, ingresos: resultado + 500, gastos: 500, maximo, minimo, capturadoEl, origen: "plan guardado (sin borradores ni reales)", disparador: "arranque" });
const tienda = (meses, extra = {}) => JSON.stringify({ esquema: "control-referencia-original/v1", meses, ...extra });
const leer = (v, hogar) => JSON.parse(v.almacen.get(clave(hogar)) || "{}");
const plano = (x) => JSON.parse(JSON.stringify(x));

const ENE_NUBE = ref(250, 2250, 1400, "2026-12-01T08:00:00.000Z"); // la primera congelada (otro dispositivo, con sesión)
const ENE_DESACTUALIZADO = ref(90, 1900, 1100, "2026-12-10T08:00:00.000Z"); // la de un dispositivo sin sesión con un plan anterior
const FEB_LOCAL = ref(120, 2100, 1300, "2026-12-10T08:00:00.000Z"); // un mes que solo tenía el dispositivo desactualizado

test("F2 · sincronización: la política general SIN la fusión perdería en silencio el mes que solo tenía el dispositivo y cambiaría el de enero (prueba del problema)", () => {
  const v = dispositivo();
  delete v.backupLocalStoreMerges[ALMACEN]; // la política de siempre: el entrante sustituye el almacén entero
  v.almacen.set(clave(), tienda({ "2027-01": ENE_DESACTUALIZADO, "2027-02": FEB_LOCAL }));
  v.restoreBackupLocalStores({ [ALMACEN]: tienda({ "2027-01": ENE_NUBE }) });
  assert.deepEqual(Object.keys(leer(v).meses), ["2027-01"], "febrero se pierde (solo queda en :antes-de-sincronizar, una vez)");
  assert.ok(v.almacen.get(`${clave()}:antes-de-sincronizar`), "rastro único de la política de siempre");
});

test("F2 · sincronización (a): nube con enero congelado frente a un dispositivo desactualizado que capturó otro enero → prevalece la captura más antigua, el conflicto queda registrado y febrero no se pierde", () => {
  const nube = { localStores: { [ALMACEN]: tienda({ "2027-01": ENE_NUBE }) } };
  const v = dispositivo();
  v.nube = nube;
  v.almacen.set(clave(), tienda({ "2027-01": ENE_DESACTUALIZADO, "2027-02": FEB_LOCAL }));
  // Llega la nube (loadRemoteStateOnce → applyPersistedPayload → restoreBackupLocalStores).
  v.restoreBackupLocalStores(nube.localStores);
  const local = leer(v);
  assert.deepEqual(plano(local.meses["2027-01"]), ENE_NUBE, "enero: la captura del 1/12 (la más antigua), no la del 10/12");
  assert.deepEqual(plano(local.meses["2027-02"]), FEB_LOCAL, "febrero, que solo tenía este dispositivo, se conserva");
  assert.equal(local.conflictos.length, 1);
  assert.deepEqual([local.conflictos[0].mes, local.conflictos[0].conservado], ["2027-01", ENE_NUBE.capturadoEl]);
  assert.deepEqual(plano(local.conflictos[0].descartado), ENE_DESACTUALIZADO, "la descartada se guarda entera, no se pierde en silencio");
  // Como se conservó algo local, se programa la subida (una sola) y la nube queda con la unión.
  assert.equal(v.subidas, 0, "nada sube mientras se aplica la nube");
  v.correr();
  assert.equal(v.subidas, 1);
  assert.deepEqual(Object.keys(JSON.parse(nube.localStores[ALMACEN]).meses), ["2027-01", "2027-02"]);
  assert.equal(JSON.parse(nube.localStores[ALMACEN]).meses["2027-01"].capturadoEl, ENE_NUBE.capturadoEl);
});

test("F2 · sincronización (a, al revés): si la captura más antigua es la del dispositivo, se queda la suya y la de la nube va al registro; los dos dispositivos convergen", () => {
  const antiguo = ref(250, 2250, 1400, "2026-11-20T08:00:00.000Z");
  const reciente = ref(90, 1900, 1100, "2026-12-05T08:00:00.000Z");
  const nube = { localStores: { [ALMACEN]: tienda({ "2027-01": reciente }) } };
  const a = dispositivo();
  a.nube = nube;
  a.almacen.set(clave(), tienda({ "2027-01": antiguo }));
  a.restoreBackupLocalStores(nube.localStores);
  assert.deepEqual(plano(leer(a).meses["2027-01"]), antiguo);
  a.correr(); // sube la unión
  // El otro dispositivo (el que tenía la reciente) recibe la nube: se queda la antigua y su captura queda en el registro, no se pierde.
  const b = dispositivo();
  b.almacen.set(clave(), tienda({ "2027-01": reciente }));
  b.restoreBackupLocalStores(nube.localStores);
  assert.deepEqual(plano(leer(b).meses), plano(leer(a).meses), "los dos dispositivos acaban con el mismo almacén");
  assert.deepEqual(plano(leer(b).conflictos.map((c) => [c.mes, c.descartado.capturadoEl])), [["2027-01", reciente.capturadoEl]]);
  // La fusión es conmutativa (con la misma fecha de detección).
  const x = { meses: { "2027-01": antiguo } };
  const y = { meses: { "2027-01": reciente, "2027-02": FEB_LOCAL } };
  assert.deepEqual(plano(a.previsionControlReferenciaFusiona(x, y, "t")), plano(a.previsionControlReferenciaFusiona(y, x, "t")));
});

test("F2 · sincronización: la misma captura en los dos lados no registra conflicto ni sube nada; volver a fusionar no duplica el registro", () => {
  const nube = { localStores: { [ALMACEN]: tienda({ "2027-01": ENE_NUBE }) } };
  const v = dispositivo();
  v.nube = nube;
  v.almacen.set(clave(), nube.localStores[ALMACEN]);
  v.restoreBackupLocalStores(nube.localStores);
  v.correr();
  assert.equal(v.subidas, 0);
  assert.equal(leer(v).conflictos, undefined);
  const w = dispositivo();
  w.almacen.set(clave(), tienda({ "2027-01": ENE_DESACTUALIZADO }));
  w.restoreBackupLocalStores(nube.localStores);
  const primera = w.almacen.get(clave());
  w.restoreBackupLocalStores({ [ALMACEN]: primera });
  w.restoreBackupLocalStores({ [ALMACEN]: tienda({ "2027-01": ENE_DESACTUALIZADO }) });
  assert.equal(leer(w).conflictos.length, 1, "un conflicto, una entrada");
  assert.deepEqual(plano(leer(w).meses["2027-01"]), ENE_NUBE);
});

test("F2 · copias (b): restaurar una copia anterior SIN el almacén no borra las referencias; una copia con menos meses tampoco las quita", () => {
  const v = dispositivo();
  const antes = tienda({ "2027-01": ENE_NUBE, "2027-02": FEB_LOCAL });
  v.almacen.set(clave(), antes);
  v.restoreBackupLocalStores({ "fiscal-data": "{}" }); // copia de antes de F2: no trae el almacén
  assert.equal(v.almacen.get(clave()), antes, "intacto, ni un carácter");
  v.restoreBackupLocalStores({}); // copia sin localStores
  v.restoreBackupLocalStores(undefined);
  assert.equal(v.almacen.get(clave()), antes);
  v.restoreBackupLocalStores({ [ALMACEN]: tienda({ "2027-01": ENE_NUBE }) }); // copia anterior, solo con enero
  assert.deepEqual(Object.keys(leer(v).meses), ["2027-01", "2027-02"]);
  // La política general de los demás almacenes no cambia: una copia sigue sustituyendo el almacén entero.
  v.almacen.set("fiscal-data:hogar-sintetico-a", '{"a":1}');
  v.restoreBackupLocalStores({ "fiscal-data": '{"b":2}' });
  assert.equal(v.almacen.get("fiscal-data:hogar-sintetico-a"), '{"b":2}');
  assert.deepEqual(Object.keys(v.backupLocalStoreMerges), [ALMACEN], "solo este almacén declara una fusión propia");
});

test("F2 · copias: sin nada local, lo que llega se guarda tal cual; JSON de otra forma u otro esquema sigue la política general; ilegible SIN referencia local válida, también", () => {
  const v = dispositivo();
  const llega = tienda({ "2027-01": ENE_NUBE });
  v.restoreBackupLocalStores({ [ALMACEN]: llega });
  assert.equal(v.almacen.get(clave()), llega);
  v.correr();
  assert.equal(v.subidas, 0, "no hay nada local que subir");
  // Regla cambiada el 20/12 (QA-1 · copia de seguridad completa): restaurar una copia devuelve el almacén tal cual venía. Solo se fusiona
  // un entrante de este esquema; lo demás sustituye, como en todos los almacenes, y lo local queda una vez en «:antes-de-sincronizar».
  const otraForma = JSON.stringify([{ monthKey: "2026-08", closedAt: "2026-09-01T10:00:00.000Z", marca: "sintetica" }]);
  v.restoreBackupLocalStores({ [ALMACEN]: otraForma });
  assert.equal(v.almacen.get(clave()), otraForma, "otra forma: tal cual");
  assert.equal(v.almacen.get(`${clave()}:antes-de-sincronizar`), llega, "lo local anterior, con su rastro único");
  // Regla final del 20/12 (alternativa prudente de Codex): el ilegible solo se guarda si aquí NO hay referencia válida (lo local ya es otraForma).
  v.restoreBackupLocalStores({ [ALMACEN]: "{roto" });
  assert.equal(v.almacen.get(clave()), "{roto", "ilegible sin referencia local válida: política general, tal cual");
  assert.equal(v.previsionControlReferenciaFusionaTexto(llega, tienda({}, { esquema: "control-referencia-original/v2" })), tienda({}, { esquema: "control-referencia-original/v2" }), "otro esquema: tal cual");
  v.correr();
  assert.equal(v.subidas, 0, "sustituir no programa subidas");
});

// Regla final (revisión de Codex del 20/12, alternativa prudente): «distingue JSON ilegible de JSON válido de otra forma antes del retorno de
// entrante. Si el entrante es ilegible y existe referencia local válida del mismo hogar, consérvala sin sobrescribirla ni propagar el dato
// corrupto. Mantén la política general para el marcador válido de QA-1 y la fusión por mes para datos reconocidos.»
const ILEGIBLES = ["{roto", '{"esquema":"control-referencia-original/v1","meses":{"2027-01":{"resultado":', "", "no es json"];

test("F2 · ilegible (nube): con referencia local válida se conserva sin sobrescribirla, sin rastro «:antes-de-sincronizar», y la subida lleva lo local; persiste tras recargar", () => {
  for (const corrupto of ILEGIBLES) {
    const valido = tienda({ "2027-01": ENE_NUBE, "2027-02": FEB_LOCAL });
    const nube = { localStores: { [ALMACEN]: corrupto } };
    const v = dispositivo();
    v.nube = nube;
    v.almacen.set(clave(), valido);
    v.restoreBackupLocalStores(nube.localStores);
    assert.equal(v.almacen.get(clave()), valido, `local intacto ante ${JSON.stringify(corrupto)}`);
    assert.equal(v.almacen.get(`${clave()}:antes-de-sincronizar`), undefined, "no se escribe nada: ni el corrupto ni un rastro");
    assert.equal(v.previsionControlReferenciaFusionaTexto(valido, corrupto), valido);
    assert.equal(v.subidas, 0, "nada sube mientras se aplica la nube");
    v.correr();
    assert.equal(v.subidas, 1, "una subida programada…");
    assert.equal(nube.localStores[ALMACEN], valido, "…que lleva lo local válido, nunca el corrupto");
    // Recarga: el mismo navegador, un entorno nuevo; lee lo mismo y otra llegada corrupta tampoco lo toca.
    const r = dispositivo("hogar-sintetico-a", v.almacen);
    assert.deepEqual(plano(r.previsionControlReferenciaCargar().meses), plano(JSON.parse(valido).meses));
    r.restoreBackupLocalStores({ [ALMACEN]: corrupto });
    assert.equal(r.almacen.get(clave()), valido);
    r.correr();
    const subidasTrasCorrupto = r.subidas;
    r.restoreBackupLocalStores(nube.localStores); // la nube ya reparada con lo local: nada cambia, nada sube
    r.correr();
    assert.equal(r.subidas, subidasTrasCorrupto);
    assert.equal(r.almacen.get(clave()), valido);
    assert.equal(r.almacen.get(`${clave()}:antes-de-sincronizar`), undefined);
  }
});

test("F2 · ilegible (copia): restaurar una copia con el almacén corrupto conserva la referencia local; los demás almacenes se restauran como siempre; persiste tras recargar", () => {
  const v = dispositivo();
  const valido = tienda({ "2027-01": ENE_DESACTUALIZADO }, { conflictos: [{ mes: "2027-01", conservado: ENE_DESACTUALIZADO.capturadoEl, descartado: ENE_NUBE, detectadoEl: "t" }] });
  v.almacen.set(clave(), valido);
  v.almacen.set("fiscal-data:hogar-sintetico-a", '{"a":1}');
  v.restoreBackupLocalStores({ [ALMACEN]: ILEGIBLES[1], "fiscal-data": '{"b":2}' });
  assert.equal(v.almacen.get(clave()), valido, "la referencia y su registro de conflictos, intactos");
  assert.equal(v.almacen.get("fiscal-data:hogar-sintetico-a"), '{"b":2}', "el resto de la copia se restaura");
  const r = dispositivo("hogar-sintetico-a", v.almacen);
  assert.equal(r.previsionControlReferenciaCargar().conflictos.length, 1);
  assert.deepEqual(plano(r.previsionControlReferenciaCargar().meses["2027-01"]), ENE_DESACTUALIZADO);
  // Copia antigua sin el almacén (y sin localStores): no toca lo local.
  r.restoreBackupLocalStores({ "fiscal-data": "{}" });
  r.restoreBackupLocalStores({});
  assert.equal(r.almacen.get(clave()), valido);
  // Un almacén reconocido que llega después se fusiona por mes, como siempre.
  r.restoreBackupLocalStores({ [ALMACEN]: tienda({ "2027-02": FEB_LOCAL }) });
  assert.deepEqual(Object.keys(leer(r).meses), ["2027-01", "2027-02"]);
});

test("F2 · ilegible: sin referencia local válida (nada, otra forma u otro ilegible) sigue la política general; el marcador válido de QA-1 también sustituye", () => {
  const v = dispositivo();
  assert.equal(v.previsionControlReferenciaFusionaTexto("", "{roto"), "{roto", "sin nada local");
  assert.equal(v.previsionControlReferenciaFusionaTexto("{viejo", "{roto"), "{roto", "lo local tampoco se entiende");
  assert.equal(v.previsionControlReferenciaFusionaTexto('[{"marca":"sintetica"}]', "{roto"), "{roto", "lo local es de otra forma");
  assert.equal(v.previsionControlReferenciaFusionaTexto('{"esquema":"otro","meses":{}}', "{roto"), "{roto", "lo local es de otro esquema");
  // El marcador de QA-1 (JSON válido de otra forma) sobre una referencia válida: política general, lo local queda una vez de rastro.
  const valido = tienda({ "2027-01": ENE_NUBE });
  const marcador = JSON.stringify([{ monthKey: "2026-08", closedAt: "2026-09-01T10:00:00.000Z", marca: `qa1-${ALMACEN}` }]);
  v.almacen.set(clave(), valido);
  v.restoreBackupLocalStores({ [ALMACEN]: marcador });
  assert.equal(v.almacen.get(clave()), marcador);
  assert.equal(v.almacen.get(`${clave()}:antes-de-sincronizar`), valido);
  v.correr();
  assert.equal(v.subidas, 0, "sustituir no programa subidas");
});

test("F2 · ilegible: aislamiento de hogares; la clave lleva el libro y la referencia válida de un hogar nunca protege ni toca la de otro", () => {
  const almacen = new Map();
  const deA = tienda({ "2027-01": ENE_NUBE });
  almacen.set(clave("hogar-sintetico-a"), deA);
  const b = dispositivo("hogar-sintetico-b", almacen);
  b.restoreBackupLocalStores({ [ALMACEN]: "{roto" });
  assert.equal(almacen.get(clave("hogar-sintetico-b")), "{roto", "el hogar B no tiene referencia válida: política general en SU clave");
  assert.equal(almacen.get(clave("hogar-sintetico-a")), deA, "la del hogar A, intacta");
  const a = dispositivo("hogar-sintetico-a", almacen);
  a.restoreBackupLocalStores({ [ALMACEN]: "{otro roto" });
  assert.equal(almacen.get(clave("hogar-sintetico-a")), deA, "el hogar A conserva la suya");
  assert.equal(almacen.get(clave("hogar-sintetico-b")), "{roto", "y no toca la del hogar B");
  assert.equal(almacen.get(`${clave("hogar-sintetico-a")}:antes-de-sincronizar`), undefined);
});

test("F2 · captura: un almacén que existe pero no es de este esquema no se sobrescribe (no se entiende); vacío o de este esquema, sí se captura", () => {
  const v = dispositivo();
  const hoy = new Date();
  const mes = (d) => { const m = new Date(hoy.getFullYear(), hoy.getMonth() + d, 1); return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`; };
  v.lastPlannedSimulation = [{ detailMonthKey: mes(1) }];
  v.cuadroMandosAllMonths = () => [{ key: mes(1) }];
  v.planningSectionsForMonth = () => [{ rows: [{ plan: 10 }] }];
  v.plannedValueForVisualRow = (row) => row.plan;
  v.previsionMetric = () => ({ max: 20, min: 5 });
  vm.runInContext("var lastPlannedSimulation = globalThis.lastPlannedSimulation;", v);
  for (const ajeno of ['[{"marca":"sintetica"}]', "{roto", '{"esquema":"otro","meses":{}}']) {
    v.almacen.set(clave(), ajeno);
    assert.deepEqual([...v.previsionControlReferenciaCaptura("arranque")], [], `no toca ${ajeno}`);
    assert.equal(v.almacen.get(clave()), ajeno);
  }
  v.almacen.delete(clave());
  assert.deepEqual([...v.previsionControlReferenciaCaptura("arranque")], [mes(1)]);
});

test("F2 · recarga (c): tras sincronizar, otro arranque con el mismo navegador lee las mismas referencias y la captura no las toca", () => {
  const nube = { localStores: { [ALMACEN]: tienda({ "2027-01": ENE_NUBE }) } };
  const v = dispositivo();
  v.nube = nube;
  v.almacen.set(clave(), tienda({ "2027-01": ENE_DESACTUALIZADO, "2027-02": FEB_LOCAL }));
  v.restoreBackupLocalStores(nube.localStores);
  v.correr();
  const guardado = v.almacen.get(clave());
  const recargado = dispositivo("hogar-sintetico-a", v.almacen); // el mismo localStorage, un entorno nuevo
  const meses = recargado.previsionControlReferenciaCargar().meses;
  assert.deepEqual(plano(meses["2027-01"]), ENE_NUBE);
  assert.deepEqual(plano(meses["2027-02"]), FEB_LOCAL);
  assert.equal(recargado.previsionControlReferenciaCargar().conflictos.length, 1, "el registro de conflictos también persiste");
  // Al recargar llega otra vez la nube (ya con la unión): no cambia nada ni se sube nada.
  recargado.restoreBackupLocalStores(nube.localStores);
  recargado.correr();
  assert.equal(recargado.almacen.get(clave()), guardado);
  assert.equal(recargado.subidas, 0);
  // Una captura nueva (la de siempre, que solo añade meses) conserva el registro de conflictos.
  const { store } = recargado.previsionControlReferenciaAnade(recargado.previsionControlReferenciaCargar(), [{ mes: "2027-03", resultado: 1, maximo: 2, minimo: 0 }], { mesActual: "2026-12", ahora: "2026-12-11T00:00:00.000Z", disparador: "control" });
  assert.equal(store.conflictos.length, 1);
  assert.deepEqual(Object.keys(store.meses).sort(), ["2027-01", "2027-02", "2027-03"]);
});

test("F2 · hogares (d): la clave lleva el libro; fusionar la nube de un hogar nunca toca ni mezcla la referencia de otro", () => {
  const almacen = new Map();
  const a = dispositivo("hogar-sintetico-a", almacen);
  almacen.set(clave("hogar-sintetico-a"), tienda({ "2027-01": ENE_DESACTUALIZADO }));
  almacen.set(clave("hogar-sintetico-b"), tienda({ "2027-02": FEB_LOCAL }));
  const deB = almacen.get(clave("hogar-sintetico-b"));
  a.restoreBackupLocalStores({ [ALMACEN]: tienda({ "2027-01": ENE_NUBE }) });
  assert.equal(almacen.get(clave("hogar-sintetico-b")), deB, "el otro hogar, intacto");
  assert.deepEqual(Object.keys(leer(a, "hogar-sintetico-a").meses), ["2027-01"], "febrero del hogar B no entra en el hogar A");
  assert.equal(a.storageKey(ALMACEN), clave("hogar-sintetico-a"));
  const b = dispositivo("hogar-sintetico-b", almacen);
  assert.deepEqual(Object.keys(b.previsionControlReferenciaCargar().meses), ["2027-02"]);
});

test("F2 · subida (e): con sesión, la captura escribe por storageSet() y programa la sincronización; la nube recibe las referencias", () => {
  assert.doesNotMatch(extraer(prevision, "previsionControlReferenciaCaptura"), /localStorage\.setItem/, "la captura escribe por su función de escritura");
  assert.match(extraer(prevision, "previsionControlReferenciaCaptura"), /previsionControlReferenciaEscribe\(/);
  assert.match(extraer(prevision, "previsionControlReferenciaEscribe"), /if \(conNube\) \{ storageSet\(clave, texto\); return; \}/);
  const nube = { localStores: {} };
  const v = dispositivo();
  v.nube = nube;
  vm.runInContext("var remoteUser = { id: 'u-sintetico' }; var remoteLoadedUserId = 'u-sintetico'; var supabaseClient = {};", v);
  // Lo mínimo que lee la captura (sintético): dos meses futuros en el plan y en la simulación solo con el plan.
  const hoy = new Date();
  const mes = (d) => { const m = new Date(hoy.getFullYear(), hoy.getMonth() + d, 1); return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`; };
  const [F1, F2] = [mes(1), mes(2)];
  v.lastPlannedSimulation = [F1, F2].map((k) => ({ detailMonthKey: k }));
  v.cuadroMandosAllMonths = () => [{ key: F1 }, { key: F2 }];
  v.planningSectionsForMonth = (kind) => [{ rows: [{ plan: kind === "income" ? 1000 : 750 }] }];
  v.plannedValueForVisualRow = (row) => row.plan;
  v.previsionMetric = () => ({ max: 2250, min: 1400 });
  vm.runInContext("var lastPlannedSimulation = globalThis.lastPlannedSimulation;", v);
  assert.deepEqual([...v.previsionControlReferenciaCaptura("arranque")], [F1, F2]);
  v.correr();
  assert.equal(v.subidas, 1, "la escritura programa una subida");
  assert.deepEqual(Object.keys(JSON.parse(nube.localStores[ALMACEN]).meses), [F1, F2], "y la nube recibe las referencias");
  assert.deepEqual([...v.previsionControlReferenciaCaptura("control")], [], "la segunda vez no añade nada");
  v.correr();
  assert.equal(v.subidas, 1, "sin cambios no hay subida");
});

test("F2 · subida (e, sin sesión): la captura escribe la clave sola y no dispara un guardado completo (WP-45: mirar no guarda); sube después con la sesión", () => {
  const v = dispositivo();
  const hoy = new Date();
  const mes = (d) => { const m = new Date(hoy.getFullYear(), hoy.getMonth() + d, 1); return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`; };
  const [F1, F2] = [mes(1), mes(2)];
  v.lastPlannedSimulation = [F1, F2].map((k) => ({ detailMonthKey: k }));
  v.cuadroMandosAllMonths = () => [{ key: F1 }, { key: F2 }];
  v.planningSectionsForMonth = (kind) => [{ rows: [{ plan: kind === "income" ? 1000 : 750 }] }];
  v.plannedValueForVisualRow = (row) => row.plan;
  v.previsionMetric = () => ({ max: 2250, min: 1400 });
  vm.runInContext("var lastPlannedSimulation = globalThis.lastPlannedSimulation;", v);
  assert.deepEqual([...v.previsionControlReferenciaCaptura("arranque")], [F1, F2]);
  assert.equal(v.pendientes.length, 0, "no programa la sincronización (que haría saveLocalSnapshot)");
  v.correr();
  assert.equal(v.subidas, 0);
  assert.deepEqual(Object.keys(leer(v).meses), [F1, F2], "pero queda guardada en el navegador");
  // Al iniciar sesión llega una nube con este almacén y menos meses: la fusión conserva los locales y programa la subida.
  const nube = { localStores: { [ALMACEN]: tienda({ [F1]: ref(1, 2, 0, "2026-01-01T00:00:00.000Z") }) } };
  v.nube = nube;
  v.restoreBackupLocalStores(nube.localStores);
  v.correr();
  assert.equal(v.subidas, 1, "una subida");
  assert.deepEqual(Object.keys(JSON.parse(nube.localStores[ALMACEN]).meses), [F1, F2], "la nube recibe el mes que solo tenía el navegador");
  // Si la nube no trae el almacén, el local no se toca y viaja en el siguiente guardado (backupLocalStoresPayload lo incluye).
  const w = dispositivo();
  w.almacen.set(clave(), v.almacen.get(clave()));
  w.restoreBackupLocalStores({ "fiscal-data": "{}" });
  assert.equal(w.almacen.get(clave()), v.almacen.get(clave()));
  assert.equal(w.backupLocalStoresPayload()[ALMACEN], v.almacen.get(clave()));
});

test("F2 · todos los caminos de restauración pasan por restoreBackupLocalStores (nube, copia en fichero, recuperación, deshacer importación)", () => {
  assert.match(extraer(appJs, "applyPersistedPayload"), /restoreBackupLocalStores\(payload\.localStores\)/);
  assert.equal((appJs.match(/restoreBackupLocalStores\(/g) || []).length, 3, "una definición y dos llamadas: applyPersistedPayload y, al guardar encima de la nube, sus registros automáticos");
  assert.match(extraer(appJs, "loadRemoteStateOnce"), /restoreBackupLocalStores\(normalizedStore\.automaticStores\(authoritative\.state\)\)/);
  assert.match(extraer(appJs, "restoreBackupLocalStores"), /globalThis\.backupLocalStoreMerges\?\.\[name\]/);
  // La vista registra la fusión al cargarse, antes que app.js (scripts diferidos en orden).
  const html = read("index.html");
  assert.ok(html.indexOf('src="views/prevision-v2.js') < html.indexOf('src="app.js'), "views/prevision-v2.js se carga antes que app.js");
});
