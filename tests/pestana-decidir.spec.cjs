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
  await otra.evaluate(() => {
    const original = Storage.prototype.setItem;
    window.__lleno = true;
    Storage.prototype.setItem = function lleno(k, v) { if (window.__lleno && String(k).startsWith("pestana-decidir:")) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
  });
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
