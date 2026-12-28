const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { crearNube, compartir, iniciarSesion, listo, fila, anadir, enviar } = require("./helpers/nube-compartida.cjs");

// De qué cuenta y revisión de la nube partió la copia de este dispositivo, por libro (28/12/2026, P0 entre cuentas, #975; diseño en #854, 8143330589). Solo se anota: nadie la lee.
// Datos FICTICIOS y nube simulada.
const abrir = async (page) => { await page.goto("/index.html#plan"); await listo(page); await page.waitForTimeout(1500); };
const cuenta = (page, id) => page.evaluate(async (x) => { window.__sesion = x ? { user: { id: x, email: `${x}@example.com` } } : null; await window.__cambiaSesion("", window.__sesion); }, id);
const procedencia = (page) => page.evaluate(() => JSON.parse(localStorage.getItem(storageKey("procedencia-nube")) || "null"));
const deQuien = async (page) => { const p = await procedencia(page); return p && [p.usuario, p.snapshotId]; };
const cabeza = (nube, quien = "") => nube.tablas[`${quien}finance_source_heads`]?.[0]?.snapshot_id;
const cambiar = (page, valor) => page.evaluate((v) => { customPlanningRows[0].plannedValue = v; saveCustomPlanningRows(); }, valor);
/** El almacén rechaza solo esta anotación. */
const rechazar = (page) => page.evaluate(() => {
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function escribir(k, v) { if (String(k).startsWith("procedencia-nube:")) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
});
async function empezar(page, context) {
  const nube = crearNube();
  await compartir(context, nube);
  await abrir(page);
  expect(await procedencia(page), "sin sesión no se anota nada").toBeNull();
  await iniciarSesion(page);
  await anadir(page, fila("de-a"));
  await enviar(page);
  return nube;
}

test("se anota al guardar en la nube y al cargarla, sigue al salir y no cambia con lo que se edita sin subir @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  const primera = cabeza(nube);
  expect(await deQuien(page)).toEqual(["u-ficticio", primera]);
  await cambiar(page, 41);
  await enviar(page);
  expect(cabeza(nube)).not.toBe(primera);
  expect(await deQuien(page)).toEqual(["u-ficticio", cabeza(nube)]);
  const anotada = await procedencia(page);
  await cuenta(page, null);
  await cambiar(page, 42);
  expect(await procedencia(page), "un cambio local no acredita nada nuevo").toEqual(anotada);
  await page.evaluate(() => localStorage.removeItem(storageKey("procedencia-nube")));
  await page.evaluate(() => { customPlanningRows[0].plannedValue = 41; saveCustomPlanningRows(); });
  await page.reload();
  await listo(page);
  await iniciarSesion(page);
  await expect.poll(() => deQuien(page), "con solo cargarla").toEqual(["u-ficticio", cabeza(nube)]);
});

test("entra otra cuenta: pasa a la suya cuando su nube está puesta, no antes; una respuesta tardía de la primera no la cambia @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  const deA = ["u-ficticio", cabeza(nube)];
  await page.evaluate(() => { window.__demora = new Promise((ok) => { window.__soltar = ok; }); window.__retenidas = []; });
  await cambiar(page, 43);
  await page.evaluate(() => { flushQueuedRemoteSave(); window.__envio = Promise.resolve(ensureRemoteSaveQueue().flush()).catch(() => {}); });
  await page.waitForFunction(() => window.__retenidas.length);
  await cuenta(page, null);
  const entrando = cuenta(page, "u-b");
  await page.waitForTimeout(500);
  expect(await deQuien(page), "la nube de B aún no ha contestado").toEqual(deA);
  await page.evaluate(() => { window.__soltar(); window.__demora = null; });
  await entrando;
  await page.evaluate(() => window.__envio);
  await anadir(page, fila("de-b"));
  await enviar(page);
  expect(await deQuien(page)).toEqual(["u-b", cabeza(nube, "u-b/")]);
});

test("si no se puede anotar: guarda en la nube igual, no avisa, y no queda la de otra cuenta @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  const nube = await empezar(page, context);
  const deA = await deQuien(page);
  await rechazar(page);
  await cambiar(page, 44);
  await enviar(page);
  expect(nube.tablas.finance_state_snapshots.find((s) => s.id === cabeza(nube)).state.customPlanningRows[0].plannedValue).toBe(44);
  expect(await deQuien(page), "la misma cuenta: la revisión de la que partió sigue siendo cierta").toEqual(deA);
  const calla = () => page.evaluate(() => [guardadosFallidos.size, document.querySelector("#guardadoError")?.offsetParent ? "avisa" : "calla", qs("syncBadge").textContent]);
  expect(await calla()).toEqual([0, "calla", "Nube"]);
  await cuenta(page, null);
  await cuenta(page, "u-b");
  await anadir(page, fila("de-b"));
  await enviar(page);
  expect(await procedencia(page), "de quién parte no consta").toBeNull();
  expect(await calla()).toEqual([0, "calla", "Nube"]);
});

test("con un conflicto o un dato sin guardar no se acredita la revisión nueva; cada libro lleva la suya", async ({ page, context }) => {
  test.setTimeout(120000);
  await empezar(page, context);
  const anotar = (prepara) => page.evaluate((que) => {
    const leer = () => JSON.parse(localStorage.getItem(storageKey("procedencia-nube")) || "null")?.snapshotId ?? null;
    const [libro, usuario, choque, cabezaReal] = [baseData.metadata.sourceWorkbook, remoteUser, pestana.choque, remoteHeadSnapshotId];
    remoteHeadSnapshotId = "revision-nueva";
    if (que === "choque" || que === "choque-otra") pestana.choque = true;
    if (que === "choque-otra") remoteUser = { id: "u-otra" };
    if (que === "sin-guardar") guardadosFallidos.set("projects:x", { valor: "[]" });
    if (que === "libro") baseData.metadata.sourceWorkbook = "Otro libro ficticio.xlsx";
    pestanaCabeceraAnotar();
    const aqui = leer();
    guardadosFallidos.delete("projects:x");
    [baseData.metadata.sourceWorkbook, remoteUser, pestana.choque, remoteHeadSnapshotId] = [libro, usuario, choque, cabezaReal];
    return [aqui, leer()];
  }, prepara);
  const real = (await procedencia(page)).snapshotId;
  expect(await anotar("choque")).toEqual([real, real]);
  expect(await anotar("sin-guardar")).toEqual([real, real]);
  expect(await anotar("libro")).toEqual(["revision-nueva", real]);
  expect(await anotar("choque-otra")).toEqual([null, null]);
});

test("si el navegador niega el propio almacén, la anotación calla y no altera nada @safari", async ({ page, context }) => {
  test.setTimeout(120000);
  await empezar(page, context);
  const antes = await procedencia(page);
  const r = await page.evaluate(() => {
    const original = Object.getOwnPropertyDescriptor(window, "localStorage");
    let negado = 0, error = "";
    Object.defineProperty(window, "localStorage", { configurable: true, get() { negado += 1; throw new DOMException("denegado", "SecurityError"); } });
    try { pestanaProcedencia(true); pestanaProcedencia(false); } catch (e) { error = e.name; } finally {
      if (original) Object.defineProperty(window, "localStorage", original); else delete window.localStorage;
    }
    return { negado, error, sinGuardar: guardadosFallidos.size };
  });
  expect(r).toEqual({ negado: 2, error: "", sinGuardar: 0 });
  expect(await procedencia(page)).toEqual(antes);
});
