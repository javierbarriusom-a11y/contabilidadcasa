const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { crearNube, compartir, iniciarSesion, listo, fila, anadir, enviar, pendiente } = require("./helpers/nube-compartida.cjs");

// G2-b · dos pestañas cambian lo mismo sin haberse leído: quedan las dos versiones y se pregunta. Datos FICTICIOS y nube simulada.
const abrir = async (page) => { await page.goto("/index.html#plan"); await listo(page); await page.waitForTimeout(1500); };
const reabrir = async (page) => { await page.reload(); await listo(page); };
const congelable = (context) => context.addInitScript(() => { window.addEventListener("storage", (e) => { if (window.__congelada) e.stopImmediatePropagation(); }, true); });
const congelar = (page, si = true) => page.evaluate((v) => { window.__congelada = v; }, si);
const cambiar = (page, id, cambio) => page.evaluate(([x, c]) => { Object.assign(customPlanningRows.find((r) => r.id === x), c); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); }, [id, cambio]);
const quitar = (page, id) => page.evaluate((x) => { customPlanningRows = customPlanningRows.filter((r) => r.id !== x); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); }, id);
const enDisco = (page) => page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem(storageKey("customPlanningRows")) || "[]").map((r) => [r.id, r.plannedValue])));
const registros = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pestana-decidir:")).length);
const enNube = (nube) => Object.fromEntries(nube.tablas.finance_state_snapshots.find((s) => s.id === nube.tablas.finance_source_heads[0].snapshot_id).state.customPlanningRows.map((r) => [r.id, r.plannedValue]));
const pregunta = (page) => page.locator("#decidirDialogo");
const boton = (page, nombre) => pregunta(page).getByRole("button", { name: nombre, exact: true });

const claves = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pestana-decidir:")).map((k) => k.split(":")[1]));
const cuenta = (page, id) => page.evaluate(async (x) => { window.__sesion = x ? { user: { id: x, email: `${x}@example.com` } } : null; await window.__cambiaSesion("", window.__sesion); }, id);
const deOtra = (nube) => Object.entries(nube.tablas).filter(([tabla, filas]) => tabla.startsWith("u-otra/") && filas.length).map(([tabla]) => tabla);
const deEsta = (nube) => JSON.stringify(Object.entries(nube.tablas).filter(([tabla]) => !tabla.startsWith("u-otra/")));
/** El registro no cabe; lo demás, sí. `__lleno = false` libera el sitio. */
const sinSitioRegistro = (page) => page.evaluate(() => {
  const original = Storage.prototype.setItem;
  window.__lleno = true;
  Storage.prototype.setItem = function lleno(k, v) { if (window.__lleno && String(k).startsWith("pestana-decidir:")) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
});

/** Dos pestañas con la partida «luz»; la segunda no se entera de lo que hace la primera hasta que va a guardar. */
async function dos(page, context, { nube = false, ids = ["luz"] } = {}) {
  await congelable(context);
  const remota = nube ? crearNube() : null;
  if (nube) await compartir(context, remota);
  await abrir(page);
  if (nube) await iniciarSesion(page);
  for (const id of ids) await anadir(page, fila(id));
  if (nube) await enviar(page);
  const otra = await context.newPage();
  await abrir(otra);
  if (nube) await iniciarSesion(otra);
  await congelar(otra);
  return { otra, remota };
}

test("sin sesión: se pregunta con las dos versiones, sin nada preseleccionado, y se queda la elegida también al recargar", async ({ page, context }) => {
  test.setTimeout(120000);
  const { otra } = await dos(page, context);
  await cambiar(page, "luz", { plannedValue: 85.05 });
  await anadir(page, fila("de-la-primera"));
  await cambiar(otra, "luz", { plannedValue: 92.4 });
  await expect(pregunta(otra)).toBeVisible();
  await expect(pregunta(otra)).toContainText("«Prueba luz» de febrero de 2027 tiene dos versiones. Hasta que elijas, no se pierde ninguna.");
  await expect(pregunta(otra).locator("article strong")).toHaveText([/92,40/, /85,05/]);
  await expect(otra.locator("#decidirTitulo"), "el foco, en el título").toBeFocused();
  await otra.keyboard.press("Enter");
  expect(await registros(otra), "un Intro no elige").toBe(1);
  await pregunta(otra).getByRole("button", { name: /Quedarme con 85,05/ }).click();
  await expect(pregunta(otra)).toBeHidden();
  expect([await enDisco(otra), await registros(otra)]).toEqual([{ luz: 85.05, "de-la-primera": 40 }, 0]);
  await page.close();
  await reabrir(otra);
  expect(await otra.evaluate(() => customPlanningRows.find((r) => r.id === "luz").plannedValue)).toBe(85.05);
  await otra.waitForTimeout(800);
  await expect(pregunta(otra)).toBeHidden();
});

test("editada en una y quitada en la otra: se puede dejar quitada o recuperar, y Escape lo deja para más tarde sin perder nada", async ({ page, context }) => {
  test.setTimeout(120000);
  const { otra } = await dos(page, context, { ids: ["luz", "gas"] });
  await quitar(page, "luz");
  await cambiar(otra, "luz", { plannedValue: 92.4 });
  await expect(boton(otra, "Dejarla quitada")).toBeVisible();
  await otra.keyboard.press("Escape");
  await expect(pregunta(otra)).toBeHidden();
  await otra.waitForTimeout(1000);
  await expect(pregunta(otra), "no insiste").toBeHidden();
  expect(await registros(otra)).toBe(1);
  await page.close();
  await reabrir(otra);
  await expect(pregunta(otra), "al volver a abrir, se pregunta").toBeVisible();
  await boton(otra, "Dejarla quitada").click();
  await expect(pregunta(otra)).toBeHidden();
  expect([await enDisco(otra), await registros(otra)]).toEqual([{ gas: 40 }, 0]);
});

test("con sesión: no sube nada hasta la última decisión, tampoco desde la otra pestaña ni al reintentar; después sube lo elegido", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra, remota } = await dos(page, context, { nube: true, ids: ["luz", "gas"] });
  await page.evaluate(() => { window.__red = false; });
  await cambiar(page, "luz", { plannedValue: 1.01 });
  await cambiar(page, "gas", { plannedValue: 2.02 });
  await otra.evaluate(() => {
    Object.assign(customPlanningRows.find((r) => r.id === "luz"), { plannedValue: 10.1 });
    Object.assign(customPlanningRows.find((r) => r.id === "gas"), { plannedValue: 20.2 });
    saveCustomPlanningRows();
  });
  await expect(pregunta(otra)).toContainText("1 de 2");
  await page.evaluate(() => { window.__red = true; });
  const antes = JSON.stringify(remota.tablas);
  await enviar(otra);
  await enviar(page);
  await anadir(page, fila("tercera"));
  await enviar(page);
  expect(JSON.stringify(remota.tablas), "la nube no cambia").toBe(antes);
  await expect(otra.locator("#syncStatus")).toContainText("Hasta que elijas una versión no se guarda nada en la nube");
  expect((await pendiente(otra)).payload.customPlanningRows.length, "la cola conserva lo de aquí").toBeGreaterThan(1);
  await pregunta(otra).getByRole("button", { name: /Quedarme con/ }).nth(1).click();
  await expect(pregunta(otra)).toContainText("2 de 2");
  await enviar(otra);
  expect(JSON.stringify(remota.tablas), "falta una").toBe(antes);
  await pregunta(otra).getByRole("button", { name: /Quedarme con/ }).nth(0).click();
  await expect(pregunta(otra)).toBeHidden();
  const queda = await enDisco(otra);
  expect(Object.keys(queda).sort()).toEqual(["gas", "luz", "tercera"]);
  expect([[1.01, 20.2], [10.1, 2.02]], "la segunda de una y la primera de la otra").toContainEqual([queda.luz, queda.gas]);
  await enviar(otra);
  expect(enNube(remota)).toEqual(queda);
});

test("«Decidir más tarde» con sesión: «Sincronizar» lo vuelve a preguntar", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra, remota } = await dos(page, context, { nube: true });
  await cambiar(page, "luz", { plannedValue: 1.01 });
  await cambiar(otra, "luz", { plannedValue: 10.1 });
  await boton(otra, "Decidir más tarde").click();
  await expect(pregunta(otra)).toBeHidden();
  await enviar(otra);
  expect(enNube(remota)).toEqual({ luz: 40 });
  await otra.evaluate(() => qs("syncNow").click());
  await expect(pregunta(otra)).toBeVisible();
});

test("resuelto en una pestaña, la otra deja de preguntar; si ya se había cambiado otra vez, la tercera versión también se ofrece", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra } = await dos(page, context);
  await cambiar(page, "luz", { plannedValue: 1 });
  await cambiar(otra, "luz", { plannedValue: 2 });
  await expect(pregunta(otra)).toBeVisible();
  await congelar(otra, false);
  await page.bringToFront();
  await page.evaluate(() => decidirRevisar());
  await expect(pregunta(page), "también puede decidir la primera").toBeVisible();
  await boton(page, "Decidir más tarde").click();
  await cambiar(page, "luz", { plannedValue: 3 });
  await expect(pregunta(otra).locator("article")).toHaveCount(3);
  await expect(pregunta(otra).locator("article strong").nth(2)).toContainText("3");
  // La primera la decide: la segunda, con la pregunta a la vista, la cierra sola.
  await page.evaluate(() => { decidir.despues.clear(); decidirRevisar(); });
  await pregunta(page).getByRole("button", { name: /Quedarme con 1\D/ }).click();
  await expect(pregunta(page)).toBeHidden();
  await expect(pregunta(otra)).toBeHidden();
  expect([await enDisco(otra), await registros(page)]).toEqual([{ luz: 1 }, 0]);
});

test("las dos eligen a la vez: gana una entera, la otra no la pisa y no queda registro", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra } = await dos(page, context);
  await cambiar(page, "luz", { plannedValue: 1 });
  await cambiar(otra, "luz", { plannedValue: 2 });
  await congelar(otra, false);
  for (const p of [page, otra]) await p.evaluate(() => decidirPreguntas()); // las dos ven lo mismo
  const elegir = (p, valor) => p.evaluate(async (v) => {
    const [que] = decidirPreguntas();
    const cual = que.versiones.findIndex((x) => Object.values(x.valores)[0].plannedValue === v);
    try { await decidirElegir(que, cual); return "elegida"; } catch (error) { return error instanceof DecisionVieja ? "vieja" : String(error); }
  }, valor);
  const salidas = await Promise.all([elegir(page, 1), elegir(otra, 2)]);
  expect(salidas.filter((x) => x === "elegida"), "a la otra se le dice que no").toHaveLength(1);
  expect([await enDisco(page), await registros(page)]).toEqual([{ luz: salidas[0] === "elegida" ? 1 : 2 }, 0]);
});

test("si no cabe el registro, no se escribe encima de lo de la otra; al haber sitio se guardan las dos y se pregunta", async ({ page, context }) => {
  test.setTimeout(120000);
  const { otra } = await dos(page, context);
  await cambiar(page, "luz", { plannedValue: 1 });
  await sinSitioRegistro(otra);
  await cambiar(otra, "luz", { plannedValue: 2 });
  expect([await enDisco(otra), await registros(otra)], "lo de la otra sigue ahí").toEqual([{ luz: 1 }, 0]);
  await expect(otra.locator("#guardadoError")).toBeVisible();
  await otra.evaluate(() => { window.__lleno = false; reintentarGuardados(); });
  await expect(pregunta(otra)).toBeVisible();
  await expect(otra.locator("#guardadoError")).toBeHidden();
  expect([await enDisco(otra), await registros(otra)]).toEqual([{ luz: 2 }, 1]);
});

test("si lo elegido no se puede guardar, se dice y la pregunta sigue con las dos", async ({ page, context }) => {
  test.setTimeout(120000);
  const { otra } = await dos(page, context);
  await cambiar(page, "luz", { plannedValue: 1 });
  await cambiar(otra, "luz", { plannedValue: 2 });
  await expect(pregunta(otra)).toBeVisible();
  await otra.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException("lleno", "QuotaExceededError"); }; });
  await pregunta(otra).getByRole("button", { name: /Quedarme con 1\D/ }).click();
  await expect(pregunta(otra).getByRole("alert")).toContainText("No se pudo guardar");
  expect([await enDisco(otra), await registros(otra)]).toEqual([{ luz: 2 }, 1]);
  await otra.evaluate(() => { Storage.prototype.setItem = window.__set; });
  await pregunta(otra).getByRole("button", { name: /Quedarme con 1\D/ }).click();
  await expect(pregunta(otra)).toBeHidden();
  expect(await enDisco(otra)).toEqual({ luz: 1 });
});

test("lo que una cuenta dejó sin elegir no lo sube ni lo ve otra, desde ninguna pestaña ni al recargar; al resolverlo tampoco sube nada de la otra", async ({ page, context }) => {
  test.setTimeout(180000);
  const { otra, remota } = await dos(page, context, { nube: true });
  await page.evaluate(() => { window.__red = false; }); // lo de la primera no llega a subir
  await cambiar(page, "luz", { plannedValue: 1.01 });
  await cambiar(otra, "luz", { plannedValue: 10.1 });
  await expect(pregunta(otra)).toBeVisible();
  const antes = deEsta(remota);
  await page.evaluate(() => { window.__red = true; });
  for (const p of [page, otra]) { await cuenta(p, null); await cuenta(p, "u-otra"); }
  expect(await otra.evaluate(() => [qs("decidirDialogo").open, qs("decidirDialogo").textContent])).toEqual([false, ""]);
  await anadir(page, fila("de-la-otra-cuenta"));
  for (const p of [page, otra]) await enviar(p);
  await otra.reload();
  await listo(otra);
  await iniciarSesion(otra, { usuario: "u-otra" });
  await anadir(otra, fila("mas"));
  await enviar(otra);
  await otra.evaluate(() => qs("syncNow").click());
  await otra.waitForTimeout(800);
  await expect(otra.locator("#syncStatus")).toContainText("hay una elección pendiente de otra cuenta");
  await expect(otra.locator("#syncStatus")).not.toContainText("ficticio");
  expect(await otra.evaluate(() => [decidirPreguntas().length, qs("decidirDialogo")?.open || false])).toEqual([0, false]);
  expect([deEsta(remota), deOtra(remota), await claves(otra)]).toEqual([antes, [], ["u-ficticio"]]);
  // La primera cuenta vuelve en una pestaña y elige; la otra cuenta sigue abierta en la otra.
  await cuenta(page, null);
  await cuenta(page, "u-ficticio");
  await page.evaluate(() => { closeStartupRecovery(); decidirRevisar(); });
  await expect(pregunta(page)).toBeVisible();
  await pregunta(page).getByRole("button", { name: /Quedarme con 1,01/ }).click();
  await expect(pregunta(page)).toBeHidden();
  await page.waitForTimeout(6000); // la cola espera cuatro segundos
  expect([await claves(page), deOtra(remota)]).toEqual([[], []]);
});

test("sin sitio en una cuenta y con sitio ya en otra: cada registro conserva su cuenta, su origen y sus dos versiones, y dos fallos seguidos no se pisan", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra } = await dos(page, context, { nube: true, ids: ["luz", "gas"] });
  await sinSitioRegistro(otra);
  await cambiar(page, "luz", { plannedValue: 1 });
  await cambiar(otra, "luz", { plannedValue: 2 });
  await cambiar(page, "gas", { plannedValue: 3 });
  await cambiar(otra, "gas", { plannedValue: 4 });
  expect([await registros(otra), await enDisco(otra)]).toEqual([0, { luz: 1, gas: 3 }]);
  await otra.evaluate(async () => {
    window.__sesion = null; await window.__cambiaSesion("", null);
    window.__sesion = { user: { id: "u-otra", email: "u-otra@example.com" } }; await window.__cambiaSesion("", window.__sesion);
  });
  expect(await otra.evaluate(() => decidirBloqueo())).toBe("ajena");
  const guardados = await otra.evaluate(() => {
    const origen = sourceStateKey;
    sourceStateKey = () => "otro-origen";
    window.__lleno = false;
    customPlanningRows.find((r) => r.id === "luz").plannedValue = 99; // lo de ahora no puede colarse en lo que se cerró antes
    const puede = decidirPuedeEscribir(storageKey("customPlanningRows"));
    sourceStateKey = origen;
    return [puede, Object.keys(localStorage).filter((k) => k.startsWith("pestana-decidir:")).sort().map((k) => [k.split(":").slice(0, 3).join(":"), JSON.parse(localStorage.getItem(k)).versiones.map((v) => Object.values(v.valores)[0].plannedValue)]), sourceStateKey()];
  });
  const clave = `pestana-decidir:u-ficticio:${guardados[2]}`;
  expect(guardados.slice(0, 2)).toEqual([true, [[clave, [2, 1]], [clave, [4, 3]]]]);
  expect(await otra.evaluate(() => [decidirPreguntas().length, decidirBloqueo()])).toEqual([0, "ajena"]);
});

for (const [nombre, vuelve] of [["entrar con otra cuenta", "u-otra"], ["salir y volver a entrar con la misma", "u-ficticio"], ["seguir en la misma sesión", ""]]) {
  test(`elegir y, antes de que se escriba, ${nombre}`, async ({ page, context }) => {
    test.setTimeout(150000);
    const { otra } = await dos(page, context, { nube: true });
    await page.evaluate(() => { window.__red = false; });
    await cambiar(page, "luz", { plannedValue: 1 });
    await cambiar(otra, "luz", { plannedValue: 2 });
    await expect(pregunta(otra)).toBeVisible();
    await otra.evaluate(() => { // barrera: la elección se queda esperando el turno
      const { exclusiva } = FinanceImportarAparte;
      FinanceImportarAparte.exclusiva = async (tarea) => { await new Promise((ok) => { window.__soltar = ok; }); return exclusiva(tarea).finally(() => { window.__acabada = true; }); };
    });
    await pregunta(otra).getByRole("button", { name: /Quedarme con 1\D/ }).click();
    await otra.waitForFunction(() => window.__soltar);
    if (vuelve) { await cuenta(otra, null); await cuenta(otra, vuelve); }
    await otra.evaluate(() => window.__soltar());
    await otra.waitForFunction(() => window.__acabada);
    expect([(await enDisco(otra)).luz, await registros(otra)]).toEqual(vuelve ? [2, 1] : [1, 0]);
  });
}

/** La nube de otra cuenta, publicada desde otro navegador. */
async function sembrarOtra(browser, remota, filas) {
  const aparte = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  await compartir(aparte, remota);
  const p = await aparte.newPage();
  await abrir(p);
  await iniciarSesion(p, { usuario: "u-otra" });
  for (const f of filas) await anadir(p, f);
  await enviar(p);
  await aparte.close();
}
const nubeDe = (nube, quien = "") => {
  const cabeza = nube.tablas[`${quien}finance_source_heads`][0].snapshot_id;
  return Object.fromEntries(nube.tablas[`${quien}finance_state_snapshots`].find((x) => x.id === cabeza).state.customPlanningRows.map((r) => [r.id, r.plannedValue]));
};
const ofrece = (page) => page.evaluate(() => decidirPreguntas().map((q) => q.versiones.map((v) => Object.values(v.valores)[0]?.plannedValue ?? "quitada").sort()));

for (const { nombre, suyas, queda, elegirNube, ofrecidas } of [
  { nombre: "con la misma partida y otro importe; la primera reanuda lo suyo", suyas: [["luz", 99]], queda: { luz: 99 }, elegirNube: false, ofrecidas: [[1, 2]] },
  { nombre: "sin esa partida; la primera coge su nube", suyas: [["suya", 77]], queda: { suya: 77 }, elegirNube: true, ofrecidas: [[1, 2, 40]] },
]) {
  test(`otra cuenta carga su copia entera ${nombre}: nada de una llega a la otra`, async ({ page, context, browser }) => {
    test.setTimeout(240000);
    const { otra, remota } = await dos(page, context, { nube: true });
    await sembrarOtra(browser, remota, suyas.map(([id, plannedValue]) => fila(id, { plannedValue })));
    expect(nubeDe(remota, "u-otra/")).toEqual(queda);
    await page.evaluate(() => { window.__red = false; });
    await cambiar(page, "luz", { plannedValue: 1 });
    await cambiar(otra, "luz", { plannedValue: 2 });
    await expect(pregunta(otra)).toBeVisible();
    await page.close();
    const guardado = () => otra.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith("pestana-decidir:")));
    const bloqueo = () => otra.evaluate(() => decidirBloqueo());
    const registro = await guardado();

    // La segunda carga su nube: ya no hay nada de la primera en los datos y puede subir, también al recargar.
    await cuenta(otra, null);
    await cuenta(otra, "u-otra");
    expect([await enDisco(otra), await bloqueo(), await ofrece(otra)]).toEqual([queda, "", []]);
    await anadir(otra, fila("mas", { plannedValue: 5 }));
    await enviar(otra);
    await otra.reload();
    await listo(otra);
    await iniciarSesion(otra, { usuario: "u-otra" });
    const deLaSegunda = { ...queda, mas: 5 };
    expect([nubeDe(remota, "u-otra/"), await enDisco(otra), await bloqueo(), await guardado()]).toEqual([deLaSegunda, deLaSegunda, "", registro]);

    // Vuelve la primera y su nube no contesta: los datos siguen siendo de la segunda.
    await cuenta(otra, null);
    await otra.evaluate(() => { window.__red = false; });
    await cuenta(otra, "u-ficticio");
    await otra.evaluate(() => { closeStartupRecovery(); decidirRevisar(); });
    await otra.waitForTimeout(800);
    expect([await bloqueo(), await ofrece(otra), await otra.evaluate(() => qs("decidirDialogo")?.open || false)]).toEqual(["suspendida", [], false]);
    await otra.evaluate(() => { window.__red = true; });
    await enviar(otra);
    expect([nubeDe(remota), await enDisco(otra), await guardado()]).toEqual([{ luz: 40 }, deLaSegunda, registro]);

    // Recupera su copia: vuelve la pregunta, solo con lo suyo.
    await otra.reload();
    await listo(otra);
    await iniciarSesion(otra);
    await expect(otra.locator("#startupRecoveryDialog")).toBeVisible();
    expect([await bloqueo(), await ofrece(otra)], "con la pregunta de recuperación a la vista, sigue en suspenso").toEqual(["suspendida", []]);
    await otra.locator(elegirNube ? "#recoveryUseRemote" : "#recoveryResumeSync").click();
    await expect(pregunta(otra)).toBeVisible();
    expect(await ofrece(otra)).toEqual(ofrecidas);
    await pregunta(otra).getByRole("button", { name: /Quedarme con 1\D/ }).click();
    await expect(pregunta(otra)).toBeHidden();
    await enviar(otra);
    expect([await enDisco(otra), await registros(otra), nubeDe(remota), nubeDe(remota, "u-otra/")]).toEqual([{ luz: 1 }, 0, { luz: 1 }, deLaSegunda]);
  });
}

test("con la pregunta a la vista, si la copia pasa a ser de otra cuenta se quita, y una elección ya empezada no se escribe encima", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra } = await dos(page, context, { nube: true });
  await page.evaluate(() => { window.__red = false; });
  await cambiar(page, "luz", { plannedValue: 1 });
  await cambiar(otra, "luz", { plannedValue: 2 });
  await expect(pregunta(otra)).toBeVisible();
  const salida = await otra.evaluate(async () => {
    const [que] = decidirPreguntas();
    const { exclusiva } = FinanceImportarAparte;
    FinanceImportarAparte.exclusiva = (tarea) => exclusiva(() => { localStorage.setItem("pestana-copia", "otra-copia|u-otra|si"); return tarea(); }); // otra pestaña la cambia mientras se espera el turno
    return decidirElegir(que, 1).then(() => "elegida", (error) => (error instanceof DecisionVieja ? "vieja" : String(error)));
  });
  expect([salida, await enDisco(otra), await registros(otra), await ofrece(otra)]).toEqual(["vieja", { luz: 2 }, 1, []]);
  await otra.evaluate(() => decidirAlDia());
  await expect(pregunta(otra)).toBeHidden();
  await otra.evaluate(() => localStorage.setItem("pestana-copia", "otra-copia|u-ficticio|no"));
  expect([await otra.evaluate(() => decidirBloqueo()), await ofrece(otra)], "a medio escribir, tampoco").toEqual(["suspendida", []]);
});

/** Lo que no cabe, también tras recargar: las claves que contengan `sessionStorage.lleno`. */
const conCuota = (page) => page.addInitScript(() => {
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function cuota(k, v) {
    const lleno = this === window.localStorage && sessionStorage.getItem("lleno");
    if (lleno && String(k).includes(lleno)) throw new DOMException("lleno", "QuotaExceededError");
    return original.call(this, k, v);
  };
});
const llenar = (page, que) => page.evaluate((v) => { if (v) sessionStorage.setItem("lleno", v); else sessionStorage.removeItem("lleno"); }, que);
const marca = (page) => page.evaluate(() => localStorage.getItem("pestana-copia"));

for (const conMarca of [false, true]) {
  test(`si no cabe anotar de quién es la copia, no se sustituye nada (${conMarca ? "con la marca de la primera cuenta" : "sin marca previa"}); con sitio, se reintenta`, async ({ page, context, browser }) => {
    test.setTimeout(240000);
    const { otra, remota } = await dos(page, context, { nube: true });
    await sembrarOtra(browser, remota, [fila("luz", { plannedValue: 99 })]);
    await conCuota(otra);
    await otra.reload();
    await listo(otra);
    await iniciarSesion(otra);
    await congelar(otra);
    await page.evaluate(() => { window.__red = false; });
    if (!conMarca) await otra.evaluate(() => localStorage.removeItem("pestana-copia"));
    await cambiar(page, "luz", { plannedValue: 1 });
    await cambiar(otra, "luz", { plannedValue: 2 });
    await expect(pregunta(otra)).toBeVisible();
    await llenar(otra, "pestana-copia");
    const antes = await marca(otra);
    expect(Boolean(antes)).toBe(conMarca);
    const intacto = async (quien) => {
      expect([await marca(otra), await enDisco(otra), await registros(otra), nubeDe(remota), nubeDe(remota, "u-otra/")], quien).toEqual([antes, { luz: 2 }, 1, { luz: 40 }, { luz: 99 }]);
      expect(await otra.evaluate(() => customPlanningRows.map((r) => r.plannedValue)), quien).toEqual([2]);
    };

    await cuenta(otra, null);
    await cuenta(otra, "u-otra");
    await expect(otra.locator("#syncStatus")).toContainText("No cabe en este dispositivo. Sigues con los datos anteriores.");
    expect([await otra.evaluate(() => decidirBloqueo()), await ofrece(otra)]).toEqual(["ajena", []]);
    expect(await otra.evaluate(async () => (await ensureDurableOutbox().get(durableOutboxId())) ?? null), "la bandeja de la segunda no lleva los datos de la primera").toBeNull();
    await intacto("al entrar la segunda");
    await otra.reload();
    await listo(otra);
    await iniciarSesion(otra, { usuario: "u-otra" });
    await intacto("al recargar");

    // Vuelve la primera, aquí y en otra pestaña: solo ve lo suyo.
    await cuenta(otra, null);
    await cuenta(otra, "u-ficticio");
    const tercera = await context.newPage();
    await abrir(tercera);
    await iniciarSesion(tercera);
    for (const p of [otra, tercera]) expect([await p.evaluate(() => decidirBloqueo()), await ofrece(p)]).toEqual(["propia", [[1, 2]]]);
    await tercera.close();
    await intacto("con la primera de vuelta");

    // Con sitio, «Sincronizar» carga la nube de la segunda en vez de guardar encima.
    await otra.evaluate(() => closeStartupRecovery());
    await cuenta(otra, null);
    await cuenta(otra, "u-otra");
    await intacto("la segunda, todavía sin sitio");
    await llenar(otra, "");
    await otra.evaluate(() => saveRemoteState(true));
    await expect.poll(() => enDisco(otra)).toEqual({ luz: 99 });
    expect([await otra.evaluate(() => decidirBloqueo()), await ofrece(otra), await registros(otra), nubeDe(remota), nubeDe(remota, "u-otra/")]).toEqual(["", [], 1, { luz: 40 }, { luz: 99 }]);
    expect(await marca(otra)).toMatch(/\|u-otra\s*\|si$/);
  });
}

test("la pregunta de recuperación, sin sitio para la marca: lo dice, no cambia nada y sigue abierta para reintentar", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra, remota } = await dos(page, context, { nube: true });
  await conCuota(otra);
  await page.evaluate(() => { window.__red = false; });
  await cambiar(page, "luz", { plannedValue: 1 });
  await cambiar(otra, "luz", { plannedValue: 2 });
  await expect(pregunta(otra)).toBeVisible();
  await page.close();
  await otra.reload();
  await listo(otra);
  await iniciarSesion(otra);
  await expect(otra.locator("#startupRecoveryDialog")).toBeVisible();
  await llenar(otra, "pestana-copia");
  const antes = await marca(otra);
  for (const cual of ["#recoveryUseRemote", "#recoveryResumeSync", "#recoveryContinueLocal"]) {
    await otra.locator(cual).click();
    await expect(otra.locator("#startupRecoverySummary")).toHaveText("No cabe en este dispositivo. Sigues con los datos anteriores. Libera espacio y vuelve a intentarlo.");
    await expect(otra.locator("#startupRecoveryDialog")).toBeVisible();
    expect([await marca(otra), await enDisco(otra), nubeDe(remota)], cual).toEqual([antes, { luz: 2 }, { luz: 40 }]);
  }
  await llenar(otra, "");
  await otra.locator("#recoveryUseRemote").click();
  await expect(otra.locator("#startupRecoveryDialog")).toBeHidden();
  await expect.poll(() => ofrece(otra)).toEqual([[1, 2, 40]]);
});

test("una copia que se quedó a medias no se da por entera ni escribe encima si otra pestaña ha puesto después la de otra cuenta", async ({ page, context, browser }) => {
  test.setTimeout(200000);
  const { otra, remota } = await dos(page, context, { nube: true });
  await sembrarOtra(browser, remota, [fila("luz", { plannedValue: 99 })]);
  await conCuota(otra);
  await otra.reload();
  await listo(otra);
  await llenar(otra, "customPlanningRows:");
  await iniciarSesion(otra, { usuario: "u-otra" });
  expect(await marca(otra)).toMatch(/\|u-otra\s*\|no$/);
  await congelar(otra);
  await page.evaluate(() => applyRecoveryPayload((decidirCopiaNueva(), appStatePayload()))); // la primera cuenta vuelve a poner la suya
  const puesta = await marca(page);
  expect(puesta).toMatch(/\|u-ficticio\s*\|si$/);
  await llenar(otra, "");
  await otra.evaluate(() => { saveLocalSnapshot(); });
  expect([await marca(page), await enDisco(page), nubeDe(remota), nubeDe(remota, "u-otra/")]).toEqual([puesta, { luz: 40 }, { luz: 40 }, { luz: 99 }]);
});

test("al cambiar de cuenta, lo que la app anota al pintar no deja los datos de la primera en la bandeja de la segunda; un cambio suyo, sí", async ({ page, context, browser }) => {
  test.setTimeout(150000);
  const remota = crearNube();
  await compartir(context, remota);
  await sembrarOtra(browser, remota, [fila("luz", { plannedValue: 99 })]);
  await abrir(page);
  await iniciarSesion(page);
  await anadir(page, fila("luz"));
  await enviar(page);
  const bandeja = () => page.evaluate(async () => (await ensureDurableOutbox().get(durableOutboxId()))?.payload.customPlanningRows.map((r) => r.plannedValue) ?? null);
  await cuenta(page, null);
  // La segunda entra y, antes de pedir su nube, la pantalla se repinta y pide guardar.
  const entrar = () => page.evaluate(() => {
    window.__demora = new Promise((ok) => { window.__soltar = () => { window.__demora = null; ok(); }; });
    window.__sesion = { user: { id: "u-otra", email: "u-otra@example.com" } };
    window.__entrando = window.__cambiaSesion("", window.__sesion);
    queueRemoteSave();
  });
  await entrar();
  await page.waitForTimeout(500);
  expect(await bandeja()).toBeNull();
  await page.evaluate(async () => { window.__soltar(); await window.__entrando; });
  expect([await enDisco(page), await page.evaluate(() => qs("startupRecoveryDialog").open), nubeDe(remota, "u-otra/")]).toEqual([{ luz: 99 }, false, { luz: 99 }]);
  await enviar(page);
  await cuenta(page, null);
  await entrar();
  await cambiar(page, "luz", { plannedValue: 98 });
  await page.waitForTimeout(500);
  expect(await bandeja(), "lo que cambia ella no se pierde").toEqual([98]);
  await page.evaluate(async () => { window.__soltar(); await window.__entrando; });
});

test("con el dispositivo lleno, la nube se carga igual: la marca se hace sitio con los cálculos, que la app rehace", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra } = await dos(page, context, { nube: true });
  await cambiar(page, "luz", { plannedValue: 7 });
  await enviar(page);
  await page.close();
  await otra.evaluate(() => localStorage.removeItem("pestana-copia"));
  await otra.reload();
  await listo(otra);
  await otra.evaluate(() => { // lleno del todo: ni un carácter más de lo que ya hay
    const ocupa = () => Object.entries({ ...localStorage }).reduce((n, [k, v]) => n + k.length + v.length, 0);
    const tope = ocupa(), original = Storage.prototype.setItem;
    Storage.prototype.setItem = function lleno(k, v) {
      const habia = this.getItem(k);
      if (this === window.localStorage && ocupa() - (habia === null ? 0 : k.length + habia.length) + k.length + String(v).length > tope) throw new DOMException("lleno", "QuotaExceededError");
      return original.call(this, k, v);
    };
  });
  await iniciarSesion(otra);
  expect(await otra.evaluate(() => customPlanningRows.map((r) => r.plannedValue))).toEqual([7]);
  expect([await enDisco(otra), await otra.evaluate(() => decidirBloqueo())]).toEqual([{ luz: 7 }, ""]);
  expect(await marca(otra)).toMatch(/\|u-ficticio\s*\|/);
});

for (const conMarca of [false, true]) {
  test(`dos pestañas, ${conMarca ? "con" : "sin"} marca previa: lo que no cupo de la primera cuenta no se mezcla con la copia que pone la segunda en la otra`, async ({ page, context, browser }) => {
    test.setTimeout(240000);
    const { otra, remota } = await dos(page, context, { nube: true });
    await sembrarOtra(browser, remota, [fila("luz", { plannedValue: 99 })]);
    await conCuota(otra);
    await otra.reload();
    await listo(otra);
    await iniciarSesion(otra);
    await congelar(otra);
    for (const p of [page, otra]) await p.evaluate(() => { window.__red = false; });
    if (!conMarca) await otra.evaluate(() => localStorage.removeItem("pestana-copia"));
    await cambiar(page, "luz", { plannedValue: 1 });
    await llenar(otra, "pestana-decidir");
    await cambiar(otra, "luz", { plannedValue: 2 });
    expect([await otra.evaluate(() => decidir.sinSitio.length), await registros(otra), await enDisco(otra)], "las dos versiones, solo en memoria").toEqual([1, 0, { luz: 1 }]);

    // En la otra pestaña entra la segunda. Sin sitio para la marca, no se toca nada; con él, pone la suya.
    await conCuota(page);
    await page.reload();
    await listo(page);
    await llenar(page, "pestana-copia");
    await iniciarSesion(page, { usuario: "u-otra" });
    expect([await enDisco(page), nubeDe(remota), nubeDe(remota, "u-otra/")]).toEqual([{ luz: 1 }, { luz: 40 }, { luz: 99 }]);
    await llenar(page, "");
    await page.evaluate(() => saveRemoteState(true));
    await expect.poll(() => enDisco(page)).toEqual({ luz: 99 });
    const deLaSegunda = await marca(page);

    // Se libera el sitio y la primera reintenta: sus dos versiones quedan guardadas, y ni pregunta, ni escribe encima, ni sube nada.
    await llenar(otra, "");
    await otra.evaluate(() => { window.__red = true; saveLocalSnapshot(); });
    await enviar(otra);
    await otra.waitForTimeout(800);
    const bandejas = (p) => p.evaluate(async () => (await ensureDurableOutbox().get(durableOutboxId()))?.payload.customPlanningRows.map((r) => r.plannedValue) ?? null);
    expect([await registros(otra), await ofrece(otra), await otra.evaluate(() => decidirBloqueo()), await enDisco(otra), await marca(otra)]).toEqual([1, [], "suspendida", { luz: 99 }, deLaSegunda]);
    expect([await otra.evaluate(() => customPlanningRows.map((r) => r.plannedValue)), await bandejas(otra), nubeDe(remota), nubeDe(remota, "u-otra/")]).toEqual([[2], [2], { luz: 40 }, { luz: 99 }]);
    expect(await otra.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith("pestana-decidir:")).map(([, v]) => JSON.parse(v).versiones.map((x) => Object.values(x.valores)[0].plannedValue)))).toEqual([[2, 1]]);
    await expect(pregunta(otra)).toBeHidden();

    await expect.poll(() => bandejas(page), { message: "la segunda, solo lo suyo hasta que se sube", timeout: 15000 }).toBeNull();

    // Al recargar y recuperar su copia, elige entre las suyas.
    await otra.reload();
    await listo(otra);
    await iniciarSesion(otra);
    await otra.locator("#recoveryResumeSync").click();
    await expect(pregunta(otra)).toBeVisible();
    expect(await ofrece(otra)).toEqual([[1, 2]]);
    await pregunta(otra).getByRole("button", { name: /Quedarme con 1\D/ }).click();
    await expect(pregunta(otra)).toBeHidden();
    await enviar(otra);
    expect([nubeDe(remota), nubeDe(remota, "u-otra/")]).toEqual([{ luz: 1 }, { luz: 99 }]);
  });
}

test("control: si nadie cambia la copia, lo que no cupo se pregunta al liberar espacio, con o sin sesión", async ({ page, context }) => {
  test.setTimeout(150000);
  const { otra } = await dos(page, context);
  await conCuota(otra);
  await otra.reload();
  await listo(otra);
  await congelar(otra);
  await otra.evaluate(() => localStorage.removeItem("pestana-copia"));
  await cambiar(page, "luz", { plannedValue: 1 });
  await llenar(otra, "pestana-decidir");
  await cambiar(otra, "luz", { plannedValue: 2 });
  expect(await registros(otra)).toBe(0);
  await llenar(otra, "");
  await otra.evaluate(() => { saveLocalSnapshot(); });
  await expect(pregunta(otra)).toBeVisible();
  expect([await ofrece(otra), await marca(otra), await enDisco(otra)]).toEqual([[[1, 2]], null, { luz: 2 }]);
});

test("dos pestañas con cuentas distintas y sitio de sobra: ninguna escribe ni sube lo de la otra", async ({ page, context, browser }) => {
  test.setTimeout(150000);
  const { otra, remota } = await dos(page, context, { nube: true });
  await sembrarOtra(browser, remota, [fila("luz", { plannedValue: 99 })]);
  await cuenta(page, null);
  await cuenta(page, "u-otra");
  await expect.poll(() => enDisco(page)).toEqual({ luz: 99 });
  await congelar(otra, false);
  await otra.evaluate(() => { pestanaPonerseAlDia(); });
  await cambiar(otra, "luz", { plannedValue: 41 });
  await enviar(otra);
  await expect.poll(() => nubeDe(remota)).toEqual({ luz: 41 });
  expect([await enDisco(otra), await registros(otra), nubeDe(remota, "u-otra/")]).toEqual([{ luz: 99 }, 0, { luz: 99 }]);
  await anadir(page, fila("suya", { plannedValue: 5 }));
  await enviar(page);
  expect([await enDisco(page), nubeDe(remota, "u-otra/"), nubeDe(remota)]).toEqual([{ luz: 99, suya: 5 }, { luz: 99, suya: 5 }, { luz: 41 }]);
});

for (const ancho of [390, 1440]) {
  test(`la pregunta cabe y se maneja con el teclado a ${ancho}`, async ({ page, context }) => {
    test.setTimeout(120000);
    const { otra } = await dos(page, context);
    await otra.setViewportSize({ width: ancho, height: 844 });
    await cambiar(page, "luz", { plannedValue: 1 });
    await cambiar(otra, "luz", { plannedValue: 2 });
    await expect(pregunta(otra)).toBeVisible();
    const medidas = await pregunta(otra).evaluate((d) => ({ sobra: d.scrollWidth - d.clientWidth, altos: [...d.querySelectorAll("button")].map((b) => Math.round(b.getBoundingClientRect().height)) }));
    expect(medidas.sobra).toBeLessThanOrEqual(0);
    expect(Math.min(...medidas.altos)).toBeGreaterThanOrEqual(44);
    await pregunta(otra).screenshot({ path: test.info().outputPath(`decidir-${ancho}.png`) });
    for (let i = 0; i < 3; i += 1) await otra.keyboard.press("Tab");
    await expect(boton(otra, "Decidir más tarde")).toBeFocused();
    await otra.keyboard.press("Enter");
    await expect(pregunta(otra)).toBeHidden();
  });
}

/** Lo que dicen el aviso y el estado. */
const avisos = (page) => page.evaluate(() => { const box = qs("guardadoError"); return { visible: !box.hidden, lleno: box.hasAttribute("data-lleno"), dice: box.innerText, copia: Boolean(qs("guardadoErrorCopia").getClientRects().length), estado: qs("syncStatus").textContent }; });
const nota = (page) => page.evaluate(() => localStorage.getItem(storageKey("month-letters")));
const ponerNota = (page, texto) => page.evaluate((v) => { storageSet(storageKey("month-letters"), v); queueRemoteSave(); }, texto);
const notaEnNube = (nube, quien = "") => {
  const cabeza = nube.tablas[`${quien}finance_source_heads`][0].snapshot_id;
  return nube.tablas[`${quien}finance_state_snapshots`].find((x) => x.id === cabeza).state.localStores?.["month-letters"] ?? null;
};
const bandejaDe = (page, usuario) => page.evaluate(async (u) => (await ensureDurableOutbox().get(durableOutboxId().replace(remoteUser.id, u)))?.payload.customPlanningRows.map((r) => r.plannedValue) ?? null, usuario);

for (const conMarca of [true, false]) {
  test(`entrar con la segunda cuenta en la pestaña de la primera no levanta la protección hasta poner su copia (memoria ${conMarca ? "con" : "sin"} marca)`, async ({ page, context, browser }) => {
    test.setTimeout(240000);
    const { otra, remota } = await dos(page, context, { nube: true });
    await sembrarOtra(browser, remota, [fila("luz", { plannedValue: 99 })]);
    if (!conMarca) { // la primera, abierta sin red en un dispositivo de antes de haber marcas: nada dice de quién es su memoria
      await page.evaluate(() => localStorage.removeItem("pestana-copia"));
      await otra.reload();
      await listo(otra);
      await iniciarSesion(otra, { sinRed: true });
      await congelar(otra);
      expect(await otra.evaluate(() => decidir.leida.usuario)).toBe("");
    }
    // La segunda pone su copia en la otra pestaña.
    await cuenta(page, null);
    await cuenta(page, "u-otra");
    await expect.poll(() => enDisco(page)).toEqual({ luz: 99 });
    await page.waitForTimeout(1500); // lo que la app anota sola al pintar también pide un envío
    await enviar(page);
    await expect.poll(() => page.evaluate(() => { const { requestedRevision, pending } = remoteSaveQueue.snapshot(); return requestedRevision > 0 && !pending; }), { message: "lo suyo, ya subido", timeout: 20000 }).toBe(true);
    expect(await bandejaDe(page, "u-otra")).toBeNull();
    const deLaSegunda = await marca(page);
    // La primera cambia algo, que no cabe en la copia ajena, y sin red se queda en su bandeja.
    await otra.evaluate(() => { window.__red = false; });
    await cambiar(otra, "luz", { plannedValue: 41 });
    await otra.evaluate(async () => { queueRemoteSave(); await new Promise((r) => { setTimeout(r, 400); }); });
    expect([await enDisco(otra), await bandejaDe(otra, "u-ficticio")]).toEqual([{ luz: 99 }, [41]]);

    // Entra la segunda en esa misma pestaña, con su nube retenida: repintar y reintentar no escriben nada encima.
    await otra.evaluate(() => {
      window.__red = true;
      window.__demora = new Promise((r) => { window.__soltar = r; });
      window.__sesion = { user: { id: "u-otra", email: "u-otra@example.com" } };
      window.__entrando = window.__cambiaSesion("", window.__sesion);
    });
    await expect.poll(() => otra.evaluate(() => (window.__retenidas || []).length)).toBeGreaterThan(0);
    await otra.evaluate(() => { refreshAllSectionsAfterDataChange(); saveLocalSnapshot(); queueRemoteSave(); pestanaPonerseAlDia(); });
    await otra.waitForTimeout(600);
    expect(await otra.evaluate(() => [remoteUser.id, remoteLoadedUserId === remoteUser.id, decidirOtraCopia(), decidirPuedeEscribir(storageKey("customPlanningRows")), customPlanningRows.map((r) => r.plannedValue)])).toEqual(["u-otra", false, true, false, [41]]);
    expect([await enDisco(otra), await marca(otra), await bandejaDe(otra, "u-otra"), await bandejaDe(otra, "u-ficticio")]).toEqual([{ luz: 99 }, deLaSegunda, null, [41]]);
    expect([nubeDe(remota), nubeDe(remota, "u-otra/")]).toEqual([{ luz: 40 }, { luz: 99 }]);

    // Llega su nube: se pone su copia y desde ahí se guarda con normalidad.
    await otra.evaluate(async () => { window.__soltar(); window.__demora = null; await window.__entrando; });
    expect(await otra.evaluate(() => startupRecoveryContext), "no se le ofrece lo de la primera").toBeNull();
    expect(await otra.evaluate(() => [customPlanningRows.map((r) => r.plannedValue), decidirOtraCopia(), guardadosFallidos.size])).toEqual([[99], false, 0]);
    await cambiar(otra, "luz", { plannedValue: 98 });
    await enviar(otra);
    expect([await enDisco(otra), nubeDe(remota, "u-otra/"), nubeDe(remota), await bandejaDe(otra, "u-ficticio")]).toEqual([{ luz: 98 }, { luz: 98 }, { luz: 40 }, [41]]);
  });
}

test("con sitio de sobra y la copia de otra cuenta: se avisa de que no está guardado, sin decir que no cabe; con el dispositivo lleno, sí", async ({ page, context, browser }) => {
  test.setTimeout(180000);
  const { otra, remota } = await dos(page, context, { nube: true });
  await sembrarOtra(browser, remota, [fila("luz", { plannedValue: 99 })]);
  await cuenta(page, null);
  await cuenta(page, "u-otra");
  await expect.poll(() => enDisco(page)).toEqual({ luz: 99 });
  await otra.bringToFront();
  await otra.evaluate(() => { window.__red = false; });
  await cambiar(otra, "luz", { plannedValue: 41 });
  await expect.poll(async () => (await avisos(otra)).visible).toBe(true);
  const ajena = await avisos(otra);
  expect(ajena).toMatchObject({ lleno: false, copia: true });
  expect(ajena.dice).toContain("Tu último cambio no se ha guardado en este dispositivo.");
  expect(ajena.dice).toContain("descarga antes una copia completa");
  expect(`${ajena.dice} ${ajena.estado}`).not.toMatch(/cabe|espacio|guardado en este equipo|a salvo/i);
  // La nube lo tiene: deja de avisar de la pérdida y tampoco habla de espacio.
  await otra.evaluate(() => { window.__red = true; });
  await enviar(otra);
  await expect.poll(async () => (await avisos(otra)).dice).toContain("está en la nube, pero no en este dispositivo");
  expect((await avisos(otra)).dice).not.toMatch(/cabe|espacio/i);
  expect([nubeDe(remota), nubeDe(remota, "u-otra/"), await enDisco(otra)]).toEqual([{ luz: 41 }, { luz: 99 }, { luz: 99 }]);
  // Control: si de verdad falta sitio, se dice.
  await conCuota(page);
  await page.reload();
  await listo(page);
  await llenar(page, "customPlanningRows");
  await cambiar(page, "luz", { plannedValue: 3 });
  await expect.poll(async () => (await avisos(page)).lleno).toBe(true);
  expect((await avisos(page)).dice).toMatch(/cabe|espacio/i);
});

test("lo que cada pantalla guarda aparte tampoco se mezcla: ni se sube a la nube de una cuenta lo de la otra, ni pasa a su copia", async ({ page, context, browser }) => {
  test.setTimeout(240000);
  const { otra, remota } = await dos(page, context, { nube: true });
  await sembrarOtra(browser, remota, [fila("luz", { plannedValue: 99 })]);
  await ponerNota(page, '{"de":"primera"}');
  await enviar(page);
  await otra.reload();
  await listo(otra);
  await iniciarSesion(otra);
  await congelar(otra);
  await cuenta(page, null);
  await cuenta(page, "u-otra");
  await ponerNota(page, '{"de":"segunda"}');
  await enviar(page);
  expect([notaEnNube(remota), notaEnNube(remota, "u-otra/")]).toEqual(['{"de":"primera"}', '{"de":"segunda"}']);
  // La primera sigue en su pestaña: lee y sube lo suyo.
  expect(await otra.evaluate(() => storageGet(storageKey("month-letters")))).toBe('{"de":"primera"}');
  await cambiar(otra, "luz", { plannedValue: 41 });
  await enviar(otra);
  expect([nubeDe(remota), notaEnNube(remota), notaEnNube(remota, "u-otra/"), await nota(otra)]).toEqual([{ luz: 41 }, '{"de":"primera"}', '{"de":"segunda"}', '{"de":"segunda"}']);
  await ponerNota(otra, '{"de":"primera","v":2}');
  await enviar(otra);
  expect([notaEnNube(remota), await nota(otra)]).toEqual(['{"de":"primera","v":2}', '{"de":"segunda"}']);
  // Entra la segunda en esa pestaña: lo que la primera tenía sin guardar no pasa a su copia ni a su nube.
  await cuenta(otra, "u-otra");
  await cambiar(otra, "luz", { plannedValue: 98 });
  await enviar(otra);
  expect([await nota(otra), notaEnNube(remota, "u-otra/"), notaEnNube(remota)]).toEqual(['{"de":"segunda"}', '{"de":"segunda"}', '{"de":"primera","v":2}']);
});
