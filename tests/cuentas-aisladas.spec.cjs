const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { crearNube, compartir, iniciarSesion, listo, fila, anadir, enviar } = require("./helpers/nube-compartida.cjs");

// P0 de privacidad (27/12/2026, docs/CUENTAS_AISLADAS_DIAGNOSTICO_2026-12-27.md): en una sola pestaña sale una cuenta (A), entra otra (B) y vuelve la primera.
// Datos FICTICIOS y nube simulada. DEFECTO ABIERTO: `hoy` es lo que se mezcla en `main` b472d1ca, no lo que debe pasar. Lo correcto es siempre `[]`; quien lo corrija pone `[]` en todos los casos.
const ref = (mes, n) => JSON.stringify({ esquema: "control-referencia-original/v1", meses: { [mes]: { resultado: n, maximo: n, minimo: n, capturadoEl: "2026-12-01" } } });
const DE_A = { "month-letters": '{"de":"A"}', "fiscal-data": '{"de":"A"}', "control-referencia-original": ref("2027-05", 111) };
const TODO = ["control-referencia-original", "fiscal-data", "month-letters"];
const CASOS = [
  { caso: "B no los tiene", hoy: TODO },
  { caso: "B no los tiene, tras recargar", via: "recarga", hoy: TODO },
  { caso: "B no los tiene y su nube tarda", via: "tardia", hoy: TODO },
  { caso: "B los tiene vacíos", deB: { "month-letters": "{}", "fiscal-data": "[]" }, hoy: ["control-referencia-original"] },
  { caso: "B tiene los suyos", deB: { "month-letters": '{"de":"B"}', "fiscal-data": '{"de":"B"}' }, hoy: ["control-referencia-original"] },
  { caso: "B tiene los suyos y uno se fusiona", deB: { "month-letters": '{"de":"B"}', "fiscal-data": '{"de":"B"}', "control-referencia-original": ref("2027-06", 222) }, hoy: ["control-referencia-original"] },
];

const abrir = async (page) => { await page.goto("/index.html?tema=tabler&v3=1&agenda=1#plan"); await listo(page); await page.waitForTimeout(1500); };
const cuenta = (page, id) => page.evaluate(async (x) => { window.__sesion = x ? { user: { id: x, email: `${x}@example.com` } } : null; await window.__cambiaSesion("", window.__sesion); }, id);
const poner = (page, stores) => page.evaluate((x) => { Object.entries(x).forEach(([k, v]) => storageSet(storageKey(k), v)); queueRemoteSave(); }, stores);
const editar = (page, valor) => page.evaluate((v) => { customPlanningRows[0].plannedValue = v; saveCustomPlanningRows(); }, valor);
const estado = (nube, quien = "") => {
  const cabeza = nube.tablas[`${quien}finance_source_heads`]?.[0]?.snapshot_id;
  return cabeza ? nube.tablas[`${quien}finance_state_snapshots`].find((x) => x.id === cabeza).state : null;
};
const partidas = (s) => s?.customPlanningRows.map((r) => `${r.id} ${r.plannedValue}`) ?? null;
/** Los almacenes de A que aparecen en un estado: por su texto, o por su mes en el que se fusiona. */
const deA = (stores = {}) => TODO.filter((k) => (k.startsWith("control") ? JSON.parse(stores[k] || "{}").meses?.["2027-05"]?.resultado === 111 : stores[k] === DE_A[k]));
const exporta = (page) => page.evaluate(() => appStatePayload().localStores);

async function entraA(page, context, nube) {
  await compartir(context, nube);
  await abrir(page);
  await iniciarSesion(page);
  await anadir(page, fila("de-a", { monthKey: mesQueViene() }));
  await poner(page, DE_A);
  await enviar(page);
  expect([deA(estado(nube).localStores), partidas(estado(nube))]).toEqual([TODO, ["de-a 40"]]);
}
/** La nube de B, publicada desde otro navegador. */
async function sembrarB(browser, nube, stores = {}) {
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  await compartir(context, nube);
  const page = await context.newPage();
  await abrir(page);
  await iniciarSesion(page, { usuario: "u-b" });
  await anadir(page, fila("de-b", { plannedValue: 99 }));
  await poner(page, stores);
  await enviar(page);
  await context.close();
  expect([deA(estado(nube, "u-b/").localStores), partidas(estado(nube, "u-b/"))]).toEqual([[], ["de-b 99"]]);
}

for (const { caso, deB, via, hoy } of CASOS) {
  test(`de A a B, ${caso}: lo de A que B lee y sube (defecto abierto)`, async ({ page, context, browser }) => {
    test.setTimeout(120000);
    const nube = crearNube();
    await sembrarB(browser, nube, deB);
    await entraA(page, context, nube);
    await cuenta(page, null);
    if (via === "recarga") {
      await page.reload();
      await listo(page);
      await iniciarSesion(page, { usuario: "u-b" });
    } else if (via === "tardia") {
      await page.evaluate(() => { window.__demora = new Promise((ok) => { window.__soltar = ok; }); });
      const entrando = cuenta(page, "u-b");
      await page.waitForFunction(() => window.__retenidas?.length);
      await page.evaluate(() => { window.__soltar(); window.__demora = null; });
      await entrando;
    } else await cuenta(page, "u-b");
    // Sus partidas sí son las suyas; los almacenes aparte, no.
    expect([await page.evaluate(() => customPlanningRows.map((r) => r.id)), deA(await exporta(page))]).toEqual([["de-b"], hoy]);
    await editar(page, 98);
    await enviar(page);
    expect([partidas(estado(nube, "u-b/")), deA(estado(nube, "u-b/").localStores)]).toEqual([["de-b 98"], hoy]);
    expect([partidas(estado(nube)), deA(estado(nube).localStores)], "la nube de A no cambia").toEqual([["de-a 40"], TODO]);
  });
}

test("de A a B con la nube de B vacía: se crea con todo lo de A, sin tocar nada (defecto abierto)", async ({ page, context }) => {
  test.setTimeout(90000);
  const nube = crearNube();
  await entraA(page, context, nube);
  await cuenta(page, null);
  await cuenta(page, "u-b");
  await enviar(page);
  // Lo correcto: que la nube de B no reciba nada de A.
  expect([partidas(estado(nube, "u-b/")), deA(estado(nube, "u-b/").localStores)]).toEqual([["de-a 40"], TODO]);
});

test("de A a B sin red: B ve lo de A y, si edita, queda como suyo en su bandeja; no llega a subir (defecto abierto)", async ({ page, context, browser }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await sembrarB(browser, nube);
  await entraA(page, context, nube);
  await cuenta(page, null);
  await page.evaluate(() => { window.__red = false; });
  await cuenta(page, "u-b");
  // Lo correcto: ni sus partidas ni sus almacenes, ni en pantalla ni en la bandeja.
  expect([await page.evaluate(() => customPlanningRows.map((r) => r.id)), deA(await exporta(page))]).toEqual([["de-a"], TODO]);
  await editar(page, 77);
  await expect.poll(() => page.evaluate(async () => (await ensureDurableOutbox().get(durableOutboxId()))?.payload?.customPlanningRows.map((r) => `${r.id} ${r.plannedValue}`))).toEqual(["de-a 77"]);
  await page.evaluate(async () => { window.__red = true; await loadRemoteState(); });
  await enviar(page).catch(() => {});
  expect([partidas(estado(nube, "u-b/")), deA(estado(nube, "u-b/").localStores)], "la revisión de la nube lo frena").toEqual([["de-b 99"], []]);
});

test("de A a B y vuelta a A: lo que B anotó llega a la nube de A (defecto abierto)", async ({ page, context, browser }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await sembrarB(browser, nube, { "month-letters": '{"de":"B"}' });
  await entraA(page, context, nube);
  await cuenta(page, null);
  await cuenta(page, "u-b");
  await poner(page, { "charge-days": '{"de":"B"}' });
  await enviar(page);
  await cuenta(page, null);
  await cuenta(page, "u-ficticio");
  await editar(page, 41);
  await enviar(page);
  const { localStores, ...a } = estado(nube);
  expect([partidas(a), localStores["month-letters"], localStores["fiscal-data"]], "lo que A tenía, sí vuelve").toEqual([["de-a 41"], '{"de":"A"}', '{"de":"A"}']);
  expect(localStores["charge-days"], "lo correcto: undefined").toBe('{"de":"B"}');
});

// ---- Barreras: por dónde sale lo de A sin que B haga nada ----------------------------------------------------------------------------
const conRef = { "control-referencia-original": ref("2027-06", 222) };
/** Las respuestas que se pidan desde ahora esperan a `soltar`. */
const retener = (page) => page.evaluate(() => { window.__retenidas = []; window.__demora = new Promise((ok) => { window.__soltar = ok; }); });
/** La partida de A, a la vista en la Agenda a 90 días. */
const enAgenda = (page) => page.locator("#planPrevisionV2").getByText("Prueba de-a").filter({ visible: true });
async function abrirAgenda(page) {
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
}
const mesQueViene = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };

test("barrera de subida: B no toca nada y la app sube sola lo que ha fusionado (defecto abierto)", async ({ page, context, browser }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await sembrarB(browser, nube, conRef);
  await entraA(page, context, nube);
  await cuenta(page, null);
  await cuenta(page, "u-b");
  // Lo correcto: que no llegue nunca.
  await expect.poll(() => deA(estado(nube, "u-b/").localStores), { timeout: 15000 }).toEqual(TODO);
});

test("barrera de descarga: la copia que descarga B lleva lo de A (defecto abierto)", async ({ page, context, browser }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await sembrarB(browser, nube);
  await entraA(page, context, nube);
  await cuenta(page, null);
  await cuenta(page, "u-b");
  const descarga = page.waitForEvent("download");
  await page.evaluate(() => { qs("guardadoErrorCopia").click(); });
  const copia = JSON.parse(require("node:fs").readFileSync(await (await descarga).path(), "utf8")).payload;
  expect([copia.customPlanningRows.map((r) => r.id), deA(copia.localStores)], "lo correcto: [[\"de-b\"], []]").toEqual([["de-b"], TODO]);
});

test("barrera de pantalla: mientras llega la nube de B se sigue viendo lo de A (defecto abierto); a B no se le sube nada", async ({ page, context, browser }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await sembrarB(browser, nube);
  await entraA(page, context, nube);
  await abrirAgenda(page);
  await expect(enAgenda(page).first()).toBeVisible();
  await cuenta(page, null);
  await retener(page);
  const entrando = cuenta(page, "u-b");
  await page.waitForFunction(() => window.__retenidas.length);
  await expect(enAgenda(page).first(), "lo correcto: que no se vea").toBeVisible();
  await page.evaluate(() => { queueRemoteSave(); flushQueuedRemoteSave(); });
  await page.waitForTimeout(1500);
  expect([partidas(estado(nube, "u-b/")), deA(estado(nube, "u-b/").localStores)], "hasta que se conoce su nube no se escribe").toEqual([["de-b 99"], []]);
  await page.evaluate(() => { window.__soltar(); window.__demora = null; });
  await entrando;
  await expect(enAgenda(page), "al llegar la suya, ya no").toHaveCount(0);
});

for (const llega of ["la cabecera", "la copia entera"]) {
  test(`barrera de respuesta tardía: ${llega} de A llega cuando ya ha entrado B, y se descarta`, async ({ page, context, browser }) => {
    test.setTimeout(120000);
    const nube = crearNube();
    await sembrarB(browser, nube, { "month-letters": '{"de":"B"}' });
    await entraA(page, context, nube);
    await page.reload();
    await listo(page);
    await iniciarSesion(page, { usuario: "u-b" });
    await cuenta(page, null);
    await retener(page);
    const deAquella = cuenta(page, "u-ficticio");
    await page.waitForFunction(() => window.__retenidas.includes("finance_month_closures"));
    if (llega !== "la cabecera") {
      await page.evaluate(() => { const antes = window.__soltar; window.__retenidas = []; window.__demora = new Promise((ok) => { window.__soltar = ok; }); antes(); });
      await page.waitForFunction(() => window.__retenidas.includes("finance_state_snapshots"));
    }
    await page.evaluate(() => { window.__demora = null; });
    await cuenta(page, null);
    await cuenta(page, "u-b");
    await page.evaluate(() => window.__soltar());
    await deAquella;
    await page.waitForTimeout(1500);
    const veB = () => page.evaluate(() => [customPlanningRows.map((r) => `${r.id} ${r.plannedValue}`), storageGet(storageKey("month-letters")), decidirCopia().usuario]);
    expect(await veB()).toEqual([["de-b 99"], '{"de":"B"}', "u-b"]);
    await editar(page, 98);
    await enviar(page);
    expect([partidas(estado(nube, "u-b/")), partidas(estado(nube))], "su cambio llega a su nube, y nada a la de A").toEqual([["de-b 98"], ["de-a 40"]]);
    await expect(page.locator("#syncStatus")).not.toContainText("Otra sesión");
  });
}

test("barrera de respuesta tardía: la misma cuenta sale y vuelve a entrar; lo que pidió antes no pisa lo que ha cambiado después", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await entraA(page, context, nube);
  await cuenta(page, null);
  await retener(page);
  const deAntes = cuenta(page, "u-ficticio");
  await page.waitForFunction(() => window.__retenidas.includes("finance_month_closures"));
  await page.evaluate(() => { window.__demora = null; });
  await cuenta(page, null);
  await cuenta(page, "u-ficticio");
  await editar(page, 41);
  await enviar(page);
  await page.evaluate(() => window.__soltar());
  await deAntes;
  await editar(page, 42);
  await enviar(page);
  expect([await page.evaluate(() => customPlanningRows.map((r) => r.plannedValue)), partidas(estado(nube))]).toEqual([[42], ["de-a 42"]]);
});

test("barrera de respuesta tardía: lo que A dejó sin subir, si se lee tarde, no se le ofrece a B", async ({ page, context, browser }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await sembrarB(browser, nube);
  await entraA(page, context, nube);
  await page.evaluate(() => { window.__red = false; });
  await editar(page, 41);
  await expect.poll(() => page.evaluate(async () => Boolean(await ensureDurableOutbox().get(durableOutboxId())))).toBe(true);
  await page.reload();
  await listo(page);
  await iniciarSesion(page, { usuario: "u-b" });
  // Su entrada deja una subida suya en marcha (la fusión, defecto abierto): si sale antes de que acabe, después se le ofrece lo suyo, y no es lo que se mide.
  await expect.poll(async () => { await enviar(page); return page.evaluate(async () => Boolean(await ensureDurableOutbox().get(durableOutboxId())) || Boolean(localStoreSyncTimer) || Boolean(remoteSaveTimer)); }, { timeout: 30000 }).toBe(false);
  await cuenta(page, null);
  await page.evaluate(() => {
    const bandeja = ensureDurableOutbox(), leer = bandeja.get;
    window.__bandeja = new Promise((ok) => { window.__soltarBandeja = ok; });
    bandeja.get = async (id) => { const r = await leer(id); if (id.includes("u-ficticio")) await window.__bandeja; return r; };
  });
  const deAquella = cuenta(page, "u-ficticio");
  await page.waitForTimeout(300);
  await cuenta(page, null);
  await cuenta(page, "u-b");
  await page.evaluate(() => window.__soltarBandeja());
  await deAquella;
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => [remoteUser.id, durableResumeRecord?.payload?.customPlanningRows?.map((r) => r.id) ?? null, Boolean(qs("startupRecoveryDialog")?.open), customPlanningRows.map((r) => r.id)])).toEqual(["u-b", null, false, ["de-b"]]);
});

// ---- Lo que la corrección tiene que conservar (hoy se cumple) ------------------------------------------------------------------------
test("conservar: la misma cuenta sale, anota algo y vuelve a entrar, también tras recargar: no pierde nada suyo", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await entraA(page, context, nube);
  await cuenta(page, null);
  await poner(page, { "charge-days": '{"sin":"sesion"}' });
  expect([await page.evaluate(() => customPlanningRows.map((r) => r.id)), deA(await exporta(page))], "sin sesión sigue teniendo lo suyo").toEqual([["de-a"], TODO]);
  await cuenta(page, "u-ficticio");
  await enviar(page);
  await page.reload();
  await listo(page);
  await iniciarSesion(page);
  const s = await exporta(page);
  expect([await page.evaluate(() => customPlanningRows.map((r) => r.id)), deA(s), s["charge-days"], estado(nube).localStores["charge-days"]]).toEqual([["de-a"], TODO, '{"sin":"sesion"}', '{"sin":"sesion"}']);
});

test("conservar: lo hecho sin cuenta sube la primera vez que se entra, si la nube está vacía", async ({ page, context }) => {
  test.setTimeout(90000);
  const nube = crearNube();
  await compartir(context, nube);
  await abrir(page);
  await anadir(page, fila("de-a"));
  await poner(page, DE_A);
  await iniciarSesion(page);
  await enviar(page);
  expect([partidas(estado(nube)), deA(estado(nube).localStores)]).toEqual([["de-a 40"], TODO]);
});

test("conservar: la misma cuenta en dos dispositivos junta los meses que solo tenía cada uno", async ({ page, context, browser }) => {
  test.setTimeout(120000);
  const nube = crearNube();
  await entraA(page, context, nube);
  const otro = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  await compartir(otro, nube);
  const segunda = await otro.newPage();
  await abrir(segunda);
  await segunda.evaluate((x) => storageSet(storageKey("control-referencia-original"), x), conRef["control-referencia-original"]);
  await iniciarSesion(segunda);
  await expect.poll(() => Object.keys(JSON.parse(estado(nube).localStores["control-referencia-original"]).meses).filter((m) => ["2027-05", "2027-06"].includes(m)), { timeout: 15000 }).toEqual(["2027-05", "2027-06"]);
  await otro.close();
});
