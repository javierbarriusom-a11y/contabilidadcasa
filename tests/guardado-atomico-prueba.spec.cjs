const path = require("node:path");
const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Prueba de concepto del guardado «todo o nada» (22/12/2026, docs/GUARDADO_ATOMICO_PRUEBA.md) en un navegador real: localStorage, IndexedDB, Web Locks y la
// importación de verdad. El módulo lo inyecta la prueba: la app no lo carga. Movimientos FICTICIOS, sin sesión en la nube.
const MODULO = path.join(__dirname, "..", "guardado-atomico.js");
const listo = (page) => page.waitForFunction(() => typeof datosImportarApply === "function" && canonicalDailyEngineRuns.active?.rows?.length);
const VACIA = "/version.json"; // mismo origen, sin la app: aquí se recupera ANTES de que nadie lea

async function abrirApp(page, limpiar = false) {
  await page.goto("/index.html?v3=1#registrar");
  if (limpiar) { await page.evaluate(() => { localStorage.clear(); }); await page.reload(); }
  await listo(page);
  await page.addScriptTag({ path: MODULO });
}
const crear = () => { const G = globalThis.FinanceGuardadoAtomico; return G.crear({ storage: localStorage, diario: G.diarioIndexedDB(indexedDB), bloqueo: G.bloqueoWeb(navigator.locks) }); };
const conCrear = (page) => page.evaluate(`globalThis.guardadoPrueba = (${crear})()`);
// Prepara la importación entera en memoria: mientras corre, todo lo que la app escribe va al borrador y el almacén no se toca.
// `devolverMemoria`: además deja la app como estaba. Sin eso, cualquier guardado posterior persiste la importación sin confirmar (ver la prueba).
const preparar = (page, devolverMemoria = true) => page.evaluate((devolver) => {
  const S = Storage.prototype;
  const real = { getItem: S.getItem, setItem: S.setItem, removeItem: S.removeItem };
  const borrador = FinanceGuardadoAtomico.borrador({ getItem: (k) => real.getItem.call(localStorage, k) });
  const foto = () => JSON.stringify(Object.entries(localStorage).sort());
  const antes = foto();
  Object.assign(S, { getItem: (k) => borrador.getItem(k), setItem: (k, v) => borrador.setItem(k, v), removeItem: (k) => borrador.removeItem(k) });
  if (baseData.metadata.sourceWorkbookStatus !== "Leído desde la app") refreshMovementRollups(); // como la importación: sin esto la copia no lleva el libro
  const memoria = JSON.parse(JSON.stringify(appStatePayload({ includeCanonical: false })));
  try {
    const filas = [1, 2, 3].map((i) => ({ date: `2027-01-0${i}`, valueDate: `2027-01-0${i}`, month: "2027-01", movement: `FICTICIO ${i}`, details: "", amount: -10 * i, balance: 500 - i, category: "Otros", source: "csv", statementOrder: i }));
    const rows = datosImportarBuildRows(filas);
    rows[0].decision = { tipo: "otra-partida", rowKey: seriesKeyForRow(availableSeriesRows("expense")[0]) };
    datosImportarApply({ fileMeta: { fileName: "f.csv", sourceLabel: "f.csv", hash: "huella-f", bankAccount: "CaixaBank" }, rows }, { motivo: "Prueba ficticia" });
    globalThis.cambiosPrueba = borrador.cambios();
    if (devolver) { applyPersistedPayload(memoria); refreshFromPersistedState(); }
  } finally { Object.assign(S, real); }
  return { intacto: foto() === antes, claves: Object.keys(globalThis.cambiosPrueba) };
}, devolverMemoria);
const foto = (page) => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== "relleno")));
const estado = (page) => page.evaluate(() => ({ movimientos: baseData.transactions.map((t) => t.amount), lotes: importBatches.length, huella: Boolean(datosImportarFindAppliedHash("huella-f")) }));
const NADA = { movimientos: [], lotes: 0, huella: false };
const TODO = { movimientos: [-10, -20, -30], lotes: 1, huella: true };

test.beforeEach(async ({ page }) => { test.setTimeout(120000); await page.clock.install({ time: new Date(2027, 0, 10, 9, 0, 0) }); });

test("la importación real se prepara sin tocar el almacén, se confirma entera, sobrevive a la recarga y se puede deshacer", async ({ page }) => {
  await abrirApp(page, true);
  const p = await preparar(page);
  expect(p.intacto).toBe(true);
  for (const parte of ["workbookOverride", "importBatches", "movementMappings", "expenseActuals", "balanceSettings", "ledger-coverage", "historial-huellas"]) expect(p.claves.some((k) => k.includes(parte)), parte).toBe(true);
  expect(await estado(page), "la memoria vuelve a lo anterior").toEqual(NADA);
  await page.evaluate(() => { saveWorkbookOverride(); saveLocalSnapshot(); }); // un guardado cualquiera posterior
  await abrirApp(page);
  expect(await estado(page), "sin confirmar no hay nada").toEqual(NADA);
  await preparar(page);
  const cambios = await page.evaluate(() => globalThis.cambiosPrueba);
  await page.goto(VACIA);
  await page.addScriptTag({ path: MODULO });
  await conCrear(page);
  expect(await page.evaluate((c) => guardadoPrueba.confirmar({ id: "op-1", desde: 0, cambios: c }), cambios)).toEqual({ estado: "confirmado", repetido: false, version: 1 });
  await abrirApp(page);
  expect(await estado(page)).toEqual(TODO);
  // El «Deshacer» de la app, con su confirmación ya respondida.
  await page.evaluate(async () => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); await undoLastImportBatch(); });
  expect((await estado(page)).movimientos).toEqual([]);
  await page.reload();
  await listo(page);
  expect((await estado(page)).movimientos).toEqual([]);
});

test("no basta con el borrador: si la memoria no se devuelve, el siguiente guardado cualquiera persiste lo no confirmado", async ({ page }) => {
  await abrirApp(page, true);
  expect((await preparar(page, false)).intacto).toBe(true);
  await page.evaluate(() => { saveWorkbookOverride(); saveLocalSnapshot(); });
  await abrirApp(page);
  // Desde el 26/12/2026 (pestana-atrasada.js) la app toma lo que no está en el dispositivo por algo que otra pestaña ha cambiado: el lote tampoco queda. Sigue siendo una mezcla.
  expect(await estado(page), "movimientos sin el lote ni la huella: una mezcla").toEqual({ ...TODO, lotes: 0, huella: false });
});

test("con el navegador lleno de verdad se rechaza sin cambiar un solo valor; al hacer sitio, el reintento entra una vez", async ({ page }) => {
  await abrirApp(page, true);
  await preparar(page);
  const cambios = await page.evaluate(() => globalThis.cambiosPrueba);
  await page.goto(VACIA);
  await page.addScriptTag({ path: MODULO });
  await conCrear(page);
  const antes = await foto(page);
  await page.evaluate(() => { // llena hasta dejar menos de 200 caracteres
    let relleno = "";
    for (let paso = 1048576; paso >= 100; paso = Math.floor(paso / 2)) {
      for (;;) { try { localStorage.setItem("relleno", relleno + "x".repeat(paso)); relleno += "x".repeat(paso); } catch { break; } }
    }
  });
  const confirmar = () => page.evaluate((c) => guardadoPrueba.confirmar({ id: "op-1", desde: 0, cambios: c }), cambios);
  expect(await confirmar()).toEqual({ estado: "rechazado", motivo: "sin-espacio", revertido: true });
  expect(await foto(page)).toEqual(antes);
  await page.evaluate(() => localStorage.removeItem("relleno"));
  expect(await confirmar()).toEqual({ estado: "confirmado", repetido: false, version: 1 });
  expect(await confirmar()).toEqual({ estado: "confirmado", repetido: true, version: 1 });
  await abrirApp(page);
  expect(await estado(page)).toEqual(TODO);
});

test("si se corta a mitad, recuperar antes de leer lo completa entero, y otra pestaña no puede escribir hasta entonces", async ({ page, context }) => {
  await abrirApp(page, true);
  await preparar(page);
  const cambios = await page.evaluate(() => globalThis.cambiosPrueba);
  await page.goto(VACIA);
  await page.addScriptTag({ path: MODULO });
  await conCrear(page);
  const antes = await foto(page);
  const cortado = await page.evaluate((c) => {
    const S = Storage.prototype;
    const real = { setItem: S.setItem, removeItem: S.removeItem };
    let quedan = 4; // la marca y tres claves; después no se escribe nada más, ni la reversión
    S.setItem = function escribir(k, v) { if (quedan <= 0) throw new Error("cortado"); quedan -= 1; return real.setItem.call(this, k, v); };
    S.removeItem = function borrar(k) { if (quedan <= 0) throw new Error("cortado"); quedan -= 1; return real.removeItem.call(this, k); };
    return guardadoPrueba.confirmar({ id: "op-1", desde: 0, cambios: c }).finally(() => Object.assign(S, real));
  }, cambios);
  expect(cortado.estado).toBe("incierto");
  expect(await foto(page)).not.toEqual(antes);

  const otra = await context.newPage();
  await otra.goto(VACIA);
  await otra.addScriptTag({ path: MODULO });
  await conCrear(otra);
  expect((await otra.evaluate(() => guardadoPrueba.confirmar({ id: "op-2", desde: 0, cambios: { prueba: "1" } }))).motivo).toBe("operacion-anterior-sin-resolver");
  await page.close();
  expect((await otra.evaluate(() => guardadoPrueba.recuperar())).estado).toBe("confirmado");
  await abrirApp(otra);
  expect(await estado(otra)).toEqual(TODO);
});

test("dos pestañas a la vez: la misma operación entra una vez y dos distintas sobre lo mismo no se pisan", async ({ page, context }) => {
  const otra = await context.newPage();
  for (const p of [page, otra]) { await p.goto(VACIA); await p.addScriptTag({ path: MODULO }); await conCrear(p); }
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("prueba", "0"); });
  const pedir = (p, id, valor, desde) => p.evaluate(([i, v, d]) => guardadoPrueba.confirmar({ id: i, desde: d, cambios: { prueba: v } }), [id, valor, desde]);
  const iguales = await Promise.all([pedir(page, "op", "1", 0), pedir(otra, "op", "1", 0)]);
  expect(iguales.map((r) => `${r.estado} ${r.repetido}`).sort()).toEqual(["confirmado false", "confirmado true"]);
  const distintas = await Promise.all([pedir(page, "op-a", "a", 1), pedir(otra, "op-b", "b", 1)]);
  expect(distintas.map((r) => r.motivo || r.estado).sort()).toEqual(["confirmado", "obsoleta"]);
  // Reintentar la primera desde la otra pestaña no la vuelve a aplicar.
  const queda = await page.evaluate(() => localStorage.getItem("prueba"));
  expect(await pedir(otra, "op", "1", 0)).toEqual({ estado: "confirmado", repetido: true, version: 2 });
  expect(await otra.evaluate(() => localStorage.getItem("prueba"))).toBe(queda);
});
