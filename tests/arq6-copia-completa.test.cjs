const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const FinanceStateContract = require(path.join(root, "state-contract.js"));

// ARQ-6 (paso 3, 24 de septiembre de 2026): la copia de emergencia (A0-9, «Descargar copia completa»)
// solo llevaba el estado que recoge appStatePayload(). Quince almacenes que la app guarda cada uno en
// su propia clave del navegador se perdían al descargar una copia, borrar el navegador y restaurarla
// (reproducido en navegador real): historia que solo se acumula al firmar cada cierre y datos que el
// hogar escribe a mano. Nada lo vigilaba porque cada almacén nuevo se añadía sin mirar la copia.
//
// Esta prueba cierra esa puerta: toda clave que la app escribe en el navegador tiene que estar en el
// estado principal (saveLocalSnapshot), en BACKUP_LOCAL_STORES (app.js) o aquí abajo como excluida
// con su motivo. Una clave nueva sin clasificar, o una exclusión que ya no existe, la ponen en rojo.
// El viaje completo (descargar → borrar → restaurar) se comprueba en navegador en
// tests/qa1-flujos-completos.spec.cjs.

const EXCLUDED = {
  "nube-sin-sesion": "qué había en este equipo antes de cambiar algo sin sesión; se borra al volver a sincronizar y en otro equipo no significa nada",
  "procedencia-nube": "de qué cuenta y revisión confirmada partió la copia de este dispositivo, por libro; en otro equipo no significa nada",
  "nube-cabecera": "de qué revisión de la nube parte lo guardado en este dispositivo, para sus pestañas; en otro equipo no significa nada",
  "guardado-en-curso": "qué pestaña de este dispositivo está escribiendo todos los datos a la vez; caduca a los 3 segundos",
  "pestana-choques": "qué pestaña de este dispositivo escribió encima de otra sin haberla leído; no es un dato",
  "pestana-copia": "de qué cuenta es la copia de los datos puesta en este dispositivo, para no mezclar lo pendiente de elegir; no es un dato",
  // Derivados o copias de algo que ya viaja en la copia.
  "debt-capital-snapshot-at-close":
    "aviso de cuadre derivado del último cierre, no un dato primario (su propio comentario en app.js); se regenera en el siguiente cierre",
  e13SavedScenarios: "copia espejo de scenarioSettings.e13SavedScenarios, que ya viaja en la copia",
  "financeDashboard:workbookOverride:v1": "el libro; la copia lo lleva como workbookData",
  // Preferencias y marcas de este dispositivo, no datos del hogar.
  "financeDashboard:guardado-atomico": "marca técnica del guardado «todo o nada» (prueba de concepto, la app aún no la carga): qué operación quedó a medias en este navegador; sin datos del hogar, y restaurarla en otro equipo sería un error",
  "migration:variable-operational-1750-from-2026-06-v2": "marca de migración ya aplicada",
  "dex5-first-use-at": "fecha de primer uso de este navegador (guía de primeros pasos)",
  "dex5-onboarding-dismissed": "preferencia de este navegador",
  "e17-navigation-preferences": "preferencias de navegación de este dispositivo",
  "period-selector-preference": "preferencia de cadencia por pantalla de este dispositivo",
  "visit-counts": "contador de uso de este dispositivo (ARQ-0), no un dato financiero",
  "theme-preference": "tema claro/oscuro de este dispositivo",
  "ocultar-cifras": "si este dispositivo enseña las cifras o las tapa con «•••» (UND-17): como el tema, una preferencia de quien mira este móvil",
  "usage-days": "panel de uso de este móvil (WP-03): qué días se abrió, edad de los saldos y minutos declarados; sin importes. Un solo móvil (3/10/2026): no se sincroniza",
  "finding-test": "prueba cronometrada de Hoy en este dispositivo (WP-02): segundos y «misma cifra sí/no», sin importes; mide este móvil, no es un dato del hogar",
  "balance-pulse-times": "tiempos del Pulso de saldos en este dispositivo (WP-26): segundos y recuentos de «Coincide»/«Corregir», sin importes; mide este móvil, no es un dato del hogar",
  "reminders-settings": "qué recordatorios quiere este móvil, el umbral de «cargo grande» y cuándo se generó su último .ics (WP-32): describe el calendario de este dispositivo, sin importes del hogar",
  "novedades-ultima-vista": "hasta qué línea de «Novedades» se ha leído en este dispositivo (WP-01), no un dato del hogar",
  "cierre-guia": "casillas de la guía del cierre en este dispositivo (29/10/2026): qué pasos se han marcado cada mes, sin importes; una ayuda para no perderse, no un dato del hogar",
  "finance-e18-local-health": "métricas técnicas locales (E18)",
  "prevision-v2-vista": "preferencia de pantalla de este dispositivo (FX-13): si el gráfico de Plan › Previsión pinta el total o cada cuenta; como el horizonte, no es un dato del hogar",
  "prevision-v2-umbral": "preferencia de pantalla de este dispositivo (FX-12): desde qué importe enseña «Lo que viene» de Plan › Previsión; como el horizonte, no es un dato del hogar",
  "deuda-ofertas-v2-modo": "preferencia de pantalla de este dispositivo (TRE-D5a): si Deuda › Ofertas abre la bandeja nueva o «todo el detalle»; como las de Plan y Contratos, no es un dato del hogar",
  "deuda-contratos-v2-modo": "preferencia de pantalla de este dispositivo (TRE-D4): si Deuda › Contratos abre la vista nueva o «todo el detalle»; como la de Deuda › Plan, no es un dato del hogar",
  "deuda-plan-v2-modo": "preferencia de pantalla de este dispositivo (TRE-D1): si Deuda › Plan abre la vista nueva o «todo el detalle»; como la de Cierre, no es un dato del hogar",
  "kit-entidad": "«lo hemos pedido» y «lo hemos recibido» del certificado de cada deuda (UND-13), un recordatorio de este dispositivo, como «lo he pedido» de XPR-11; lo que cuenta, el capital del certificado, se corrige en Contratos, que sí va en la copia",
  "plan-2027-aplicado": "qué importes del plan de 2027 escribió «Preparar el plan con lo real» y su valor anterior, para deshacerlo en este dispositivo (CAT-11). Los importes aplicados ya van en la copia con el resto del plan.",
  "prevision-v2-cargos": "«lo he pedido» de XPR-11 (mover un día de cargo), un recordatorio de este dispositivo; lo que cuenta, el día nuevo, se guarda al marcarlo hecho en `charge-days`, que sí va en la copia",
  "prevision-v2-fotos": "fotos ligeras de la previsión en cada visita a Plan › Previsión en este dispositivo (FX-40), para «frente a tu visita de ayer»; se rehacen solas en la siguiente visita y subirlas haría que cada visita escribiera en la nube",
  // Trabajo a medias y ayudas de este dispositivo.
  "datos-importar-borrador": "bandeja de importación a medio revisar; se rehace subiendo el fichero",
  "datos-importar-historial-huellas": "aviso de «ya subiste este fichero» durante 7 días en este dispositivo",
  "laboratorio-rejected-writes": "registro de diagnóstico de escrituras rechazadas en Laboratorio",
  // V3 (tras ?v3=1), de este dispositivo a propósito.
  "atajos-apagados": "preferencia de teclado de este dispositivo (N106): apagar los atajos de una letra para quien usa un lector de pantalla",
  "lista-espera": "lista de espera de compras de este dispositivo (N99), solo con ?v3=1; que viaje en la copia y en la nube es tocar app.js, y no cambia ninguna cifra del plan",
  "cuota-liberada-vistas": "«Dejarla libre» de N105 (solo con ?v3=1): qué aviso de cuota liberada ya no se enseña en este dispositivo; un recordatorio, no un dato del plan",
  "historial-cambios": "«Qué hemos cambiado» (N98): lo que se editó en este dispositivo y su valor de antes; subirlo a la copia sería tocar app.js y lo que cuenta, los valores, ya va en la copia",
};

const SOURCES = [
  ...fs.readdirSync(root).filter((name) => name.endsWith(".js") && name !== "eslint.config.js"),
  ...fs.readdirSync(path.join(root, "views")).filter((name) => name.endsWith(".js")).map((name) => `views/${name}`),
];
const corpus = SOURCES.map(read).join("\n");

function constValue(name) {
  const match = corpus.match(new RegExp(`const ${name} = "([^"]+)"`));
  assert.ok(match, `no se encontró el valor de la constante ${name}`);
  return match[1];
}

// Todas las claves que la app escribe en localStorage.
function writtenKeys() {
  const keys = new Set();
  for (const match of corpus.matchAll(/storageKey\("([^"]+)"\)/g)) keys.add(match[1]);
  for (const match of corpus.matchAll(/storageKey\(([A-Z][A-Z0-9_]+)\)/g)) keys.add(constValue(match[1]));
  for (const match of corpus.matchAll(/storageSet\(([A-Z][A-Z0-9_]+)\s*,/g)) keys.add(constValue(match[1]));
  for (const match of corpus.matchAll(/localStorage\.setItem\(([A-Z][A-Z0-9_]+)\s*,/g)) keys.add(constValue(match[1]));
  for (const match of corpus.matchAll(/storage\.setItem\(([A-Z][A-Z0-9_]+)\s*,/g)) keys.add(constValue(match[1]));
  return keys;
}

function mainStateKeys() {
  const source = codigoApp();
  const start = source.indexOf("function saveLocalSnapshot() {");
  const body = source.slice(start, source.indexOf("\n}\n", start));
  const keys = new Set();
  for (const match of body.matchAll(/storageKey\("([^"]+)"\)/g)) keys.add(match[1]);
  for (const match of body.matchAll(/storageKey\(([A-Z][A-Z0-9_]+)\)/g)) keys.add(constValue(match[1]));
  return keys;
}

function backupLocalStores() {
  const match = codigoApp().match(/const BACKUP_LOCAL_STORES = \[([\s\S]*?)\n\];/);
  assert.ok(match, "app.js debería declarar BACKUP_LOCAL_STORES");
  return [...match[1].matchAll(/^\s*"([^"]+)",/gm)].map((entry) => entry[1]);
}

test("toda clave que la app guarda en el navegador está en la copia o excluida con motivo", () => {
  const main = mainStateKeys();
  const local = new Set(backupLocalStores());
  const unclassified = [...writtenKeys()].filter((key) => !main.has(key) && !local.has(key) && !(key in EXCLUDED));
  assert.deepEqual(unclassified, [], `claves sin clasificar (añádelas a BACKUP_LOCAL_STORES en app.js o a EXCLUDED aquí, con motivo): ${unclassified.join(", ")}`);
});

test("las exclusiones y los almacenes de la copia existen de verdad (fallan si sobran)", () => {
  const written = writtenKeys();
  for (const key of Object.keys(EXCLUDED)) assert.ok(written.has(key), `EXCLUDED lista «${key}», que ya no se escribe en ningún sitio`);
  for (const key of backupLocalStores()) assert.ok(written.has(key), `BACKUP_LOCAL_STORES lista «${key}», que ya no se escribe en ningún sitio`);
  for (const key of backupLocalStores()) assert.ok(!(key in EXCLUDED), `«${key}» no puede estar a la vez en la copia y excluida`);
});

test("los almacenes propios viajan en el estado (copia y nube), se restauran y escribirlos sincroniza", () => {
  const source = codigoApp();
  const payloadBuilder = source.slice(source.indexOf("function appStatePayload("), source.indexOf("function stateBackupSummaryMarkup("));
  assert.match(payloadBuilder, /localStores: backupLocalStoresPayload\(\),/);
  const apply = source.slice(source.indexOf("function applyPersistedPayload("), source.indexOf("function saveLocalSnapshot() {"));
  assert.match(apply, /restoreBackupLocalStores\(payload\.localStores\);/);
  // Cada pantalla escribe su almacén por su cuenta: storageSet() tiene que avisar a la sincronización,
  // y restaurar no puede provocar un reenvío a la nube de lo que acaba de llegar de ella.
  const storageSet = source.slice(source.indexOf("function storageSet(key, value) {"), source.indexOf("\n}\n", source.indexOf("function storageSet(key, value) {")));
  assert.match(storageSet, /if \(isBackupLocalStoreKey\(key\)\) scheduleLocalStoreSync\(\);/);
  const schedule = source.slice(source.indexOf("function scheduleLocalStoreSync() {"), source.indexOf("function backupLocalStoresPayload() {"));
  assert.match(schedule, /if \(applyingLocalStores\) return;/);
  assert.match(schedule, /queueRemoteSave\(\)/);
  // La lista se declara antes que storageSet(): una escritura temprana no puede toparse con ella sin inicializar.
  assert.ok(source.indexOf("const BACKUP_LOCAL_STORES = [") < source.indexOf("function storageSet(key, value) {"));
});

test("restaurar no borra almacenes ausentes y conserva una vez el valor local que sustituye", () => {
  const vm = require("node:vm");
  const source = codigoApp();
  const pick = (signature) => {
    const start = source.indexOf(signature);
    assert.ok(start >= 0, signature);
    return source.slice(start, source.indexOf("\n}\n", start) + 2);
  };
  const constBlock = source.slice(source.indexOf("const BACKUP_LOCAL_STORES = ["), source.indexOf("let applyingLocalStores"));
  const store = { "iv1-valuation-snapshots:x": "local-iv1", "pv5-diary:x": "local-pv5" };
  const context = {
    storageKey: (name) => `${name}:x`,
    storageGet: (key, fallback) => (key in store ? store[key] : fallback),
    storageSet: (key, value) => { store[key] = value; },
  };
  vm.runInNewContext(`${constBlock}\nlet applyingLocalStores = false;\n${pick("function restoreBackupLocalStores(stores) {")}\nthis.restore = restoreBackupLocalStores;`, context);
  context.restore({ "iv1-valuation-snapshots": "nube-iv1" });
  assert.equal(store["iv1-valuation-snapshots:x"], "nube-iv1");
  assert.equal(store["iv1-valuation-snapshots:x:antes-de-sincronizar"], "local-iv1");
  assert.equal(store["pv5-diary:x"], "local-pv5", "un almacén que no trae el estado entrante no se toca");
  context.restore({ "iv1-valuation-snapshots": "nube-iv1-v2" });
  assert.equal(store["iv1-valuation-snapshots:x:antes-de-sincronizar"], "local-iv1", "la copia previa se guarda una sola vez");
});

test("el contrato conserva localStores en el viaje completo de la copia y descarta una forma inválida", () => {
  const payload = {
    version: 1, projects: [], debtLiquidations: [], decisionEvents: [], customPlanningRows: [],
    incomeActuals: {}, expenseActuals: {}, balanceSettings: {}, scenarioSettings: {}, deletedPlanningRows: {},
    seriesOverrides: {}, rowLabelOverrides: {}, movementMappings: {}, workbookData: null,
    localStores: { "iv1-valuation-snapshots": '[{"monthKey":"2026-08"}]' },
  };
  const envelope = FinanceStateContract.buildBackupEnvelope(payload);
  assert.equal(envelope.summary.localStores, 1);
  const restored = FinanceStateContract.migrateBackupEnvelope(JSON.parse(JSON.stringify(envelope)));
  assert.equal(FinanceStateContract.validateBackupEnvelope(restored).valid, true);
  assert.deepEqual(restored.payload.localStores, payload.localStores);
  const invalid = FinanceStateContract.migratePayload({ ...payload, localStores: "no es un objeto" });
  assert.equal(invalid.localStores, undefined);
});
