const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");

// 25/12/2026 · Si un cambio no cabe en el dispositivo, storageSet lo dejaba en memoria sin decirlo: se perdía al cerrar. Ahora hay un aviso en todas las
// pantallas, el menú deja de decir «guardado a las…» y todo vuelve a su sitio cuando se guarda. Datos de la demo; el almacén lleno, simulado.
const llenar = (page, parte = "") => page.evaluate((solo) => {
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function lleno(k, v) { if (String(k).includes(solo)) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
  globalThis.__vaciar = () => { Storage.prototype.setItem = original; };
}, parte);

for (const ancho of [390, 1440]) {
  test(`un cambio que no se guarda se dice en todas las pantallas y la copia lo lleva, a ${ancho} px`, async ({ page }) => {
    test.setTimeout(90000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize({ width: ancho, height: ancho < 861 ? 844 : 900 });
    await page.goto("/index.html#plan");
    await page.waitForFunction(() => typeof saveLocalSnapshot === "function" && canonicalEngineRuns.active?.rows?.length);
    const aviso = page.locator("#guardadoError");
    await page.evaluate(() => { saveLocalSnapshot(); updateSyncUi("prueba"); });
    await expect(aviso, "guardando bien, nada").toBeHidden();
    await expect(page.locator("#durabilityTime")).toHaveText(/^Guardado a las/);
    await llenar(page);
    // Un guardado de arranque sin cambios puede actualizar la hora sin escribir en disco.
    const hora = await page.evaluate(() => {
      const antes = lastLocalSaveAt;
      customPlanningRows.push({ id: "e2e-sin-guardar", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Pago ficticio", monthKey: "2027-03", plannedValue: 77 });
      saveLocalSnapshot();
      return antes;
    });
    expect(hora).toBeTruthy();
    await expect(aviso).toBeVisible();
    await expect(aviso).toHaveText(/^Tu último cambio no está guardado\. No cabe en este dispositivo\. Si cierras la app, se pierde: descarga antes una copia completa\./, { useInnerText: true });
    await expect(page.locator("#durabilityTime"), "sin decir que se guardó").toHaveText("último cambio sin guardar");
    expect(await page.evaluate(() => lastLocalSaveAt), "la hora es la de la última vez que sí").toBe(hora);
    if (ancho > 1023) await expect(page.locator("#navPieV2")).toContainText("último cambio sin guardar");

    // Acompaña al bajar, no lo tapa la cabecera y no desborda.
    await page.mouse.move(ancho - 40, 600);
    await page.mouse.wheel(0, 900);
    await expect(aviso).toBeInViewport({ ratio: 1 });
    expect(await aviso.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + 20, r.top + 6)); })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).include("#guardadoError").analyze()).violations.map((v) => v.id)).toEqual([]);
    await page.evaluate(() => { location.hash = "#movements"; });
    await expect(page.locator("#movements")).toBeVisible();
    await expect(aviso, "en cualquier pantalla").toBeVisible();

    // La copia sale de lo que hay en la app, así que lleva el cambio que no cupo.
    const descarga = page.waitForEvent("download");
    await aviso.getByRole("button", { name: "Descargar copia completa" }).click();
    expect(require("node:fs").readFileSync(await (await descarga).path(), "utf8")).toContain("e2e-sin-guardar");

    // Vuelve a caber: el siguiente guardado lo escribe todo y el aviso se va.
    await page.evaluate(() => { globalThis.__vaciar(); saveLocalSnapshot(); });
    await expect(aviso).toBeHidden();
    await expect(page.locator("#durabilityTime")).toHaveText(/^Guardado a las/);
    expect(await page.evaluate(() => localStorage.getItem(storageKey("customPlanningRows")))).toContain("e2e-sin-guardar");
    expect(errores).toEqual([]);
  });
}

async function arrancar(page) {
  await page.goto("/index.html#plan");
  await page.waitForFunction(() => typeof saveLocalSnapshot === "function" && canonicalEngineRuns.active?.rows?.length);
  await page.waitForTimeout(1500); // que acaben los guardados del arranque
}
const aviso = (page) => page.locator("#guardadoError");

test("un almacén de los que viajan con la copia: se lee, se copia y se sube lo nuevo; un segundo cambio no pierde el primero; al caber, se guarda", async ({ page }) => {
  await arrancar(page);
  await page.evaluate(() => { storageSet(storageKey("deuda-ofertas"), '["vieja"]'); });
  await llenar(page, "deuda-ofertas");
  const leido = await page.evaluate(() => {
    const clave = storageKey("deuda-ofertas");
    storageSet(clave, '["vieja","A"]');
    storageSet(clave, JSON.stringify([...JSON.parse(storageGet(clave)), "B"])); // leer, añadir y escribir, como hacen las pantallas
    return [storageGet(clave), localStorage.getItem(clave), backupLocalStoresPayload()["deuda-ofertas"], appStatePayload().localStores?.["deuda-ofertas"]];
  });
  expect(leido).toEqual(['["vieja","A","B"]', '["vieja"]', '["vieja","A","B"]', '["vieja","A","B"]']);
  await expect(aviso(page)).toBeVisible();
  const descarga = page.waitForEvent("download");
  await aviso(page).getByRole("button", { name: "Descargar copia completa" }).click();
  const copia = JSON.stringify(JSON.parse(require("node:fs").readFileSync(await (await descarga).path(), "utf8")));
  expect(copia).toContain(JSON.stringify('["vieja","A","B"]').slice(1, -1));
  await page.evaluate(() => { globalThis.__vaciar(); saveLocalSnapshot(); });
  await expect(aviso(page)).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem(storageKey("deuda-ofertas")))).toBe('["vieja","A","B"]');
});

test("con el almacén lleno no se repite el guardado: la subida a la nube tiene su espera", async ({ page }) => {
  await arrancar(page);
  await page.evaluate(() => {
    globalThis.__guardados = 0;
    const original = globalThis.saveLocalSnapshot;
    globalThis.saveLocalSnapshot = function contado() { globalThis.__guardados += 1; return original.apply(this, arguments); };
  });
  await llenar(page, "deuda-ofertas");
  await page.evaluate(() => storageSet(storageKey("deuda-ofertas"), '["x"]'));
  await page.waitForTimeout(6000);
  expect(await page.evaluate(() => globalThis.__guardados), "uno, el que pide el cambio").toBe(1);
  await expect(aviso(page)).toBeVisible();
});

test("no pisa lo que cambió otra pestaña ni devuelve lo borrado", async ({ page }) => {
  await arrancar(page);
  await page.evaluate(() => { storageSet(storageKey("payslips"), '"vieja"'); });
  await llenar(page);
  await page.evaluate(() => { storageSet(storageKey("payslips"), '"nueva"'); storageSet(storageKey("ocurrencia-fechas"), '{"x":1}'); llegaraTardeRestaurar(storageKey("ocurrencia-fechas"), null); });
  expect(await page.evaluate(() => {
    globalThis.__vaciar();
    localStorage.setItem(storageKey("payslips"), '"otra pestaña"');
    saveLocalSnapshot();
    return [localStorage.getItem(storageKey("payslips")), localStorage.getItem(storageKey("ocurrencia-fechas"))];
  })).toEqual(['"otra pestaña"', null]);
  await expect(aviso(page)).toBeHidden();
});

test("una importación que falla no retira el aviso de un cambio que sigue sin guardarse; una que sale bien lo incluye", async ({ page }) => {
  await arrancar(page);
  await llenar(page, "deuda-ofertas");
  const importar = () => page.evaluate(() => {
    const clave = storageKey("deuda-ofertas");
    try {
      const r = FinanceImportarAparte.importar(() => { storageSet(clave, JSON.stringify([...JSON.parse(storageGet(clave, "[]")), "importada"])); return 1; });
      return ["bien", typeof r];
    } catch (error) { return [error.name]; }
  });
  await page.evaluate(() => storageSet(storageKey("deuda-ofertas"), '["pendiente"]'));
  expect(await importar()).toEqual(["NoGuardado"]);
  await expect(aviso(page)).toBeVisible();
  await page.evaluate(() => globalThis.__vaciar());
  expect((await importar())[0]).toBe("bien");
  expect(await page.evaluate(() => localStorage.getItem(storageKey("deuda-ofertas")))).toBe('["pendiente","importada"]');
  await page.evaluate(() => saveLocalSnapshot());
  await expect(aviso(page)).toBeHidden();
});

test("ni un cálculo ni un contador que no quepan alarman a nadie", async ({ page }) => {
  await arrancar(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function lleno(k, v) { if (/canonicalEngineV1|visit-counts|dex5|migration/.test(k)) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
    saveLocalSnapshot();
    storageSet(storageKey("visit-counts"), "{}");
  });
  await expect(aviso(page)).toBeHidden();
});

test("el libro importado que no cabe también avisa, y se guarda en cuanto cabe", async ({ page }) => {
  await arrancar(page);
  await llenar(page, "workbookOverride");
  await page.evaluate(() => { saveWorkbookOverride(); saveLocalSnapshot(); });
  await expect(aviso(page)).toBeVisible();
  await expect(page.locator("#durabilityTime")).toHaveText("último cambio sin guardar");
  await page.evaluate(() => { globalThis.__vaciar(); saveLocalSnapshot(); });
  await expect(aviso(page)).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem(WORKBOOK_OVERRIDE_KEY)?.length > 100)).toBe(true);
});

test("un día que no se guarda no se lleva por delante lo que ya esperaba sitio, y un fallo al pintar no deja la nube sin pedir", async ({ page }) => {
  await arrancar(page);
  await llenar(page, "charge-days");
  const [antes, despues] = await page.evaluate(() => {
    const clave = storageKey("charge-days");
    const [a, b] = chargeDayRows();
    storageSet(clave, JSON.stringify(FinanceCanonicalChargeDays.setDay({ series: {} }, a.key, "4", { source: "declarado" })));
    const previo = storageGet(clave);
    saveChargeDays([[b.key, "9", "declarado"]], "Guardado");
    return [previo, storageGet(clave)];
  });
  expect(despues).toBe(antes);
  await expect(aviso(page)).toBeVisible();
  expect(await page.evaluate(() => {
    globalThis.__vaciar();
    const original = globalThis.renderNavegacionV2;
    globalThis.renderNavegacionV2 = () => { throw new Error("pintado"); };
    try { reintentarGuardados(); } catch { /* el fallo provocado */ }
    globalThis.renderNavegacionV2 = original;
    return reintentandoGuardados;
  })).toBe(false);
});

test("lo que se importa sustituye a lo que esperaba sitio, aunque sea igual a lo que hay en el dispositivo", async ({ page }) => {
  await arrancar(page);
  await page.evaluate(() => storageSet(storageKey("deuda-ofertas"), '["D"]'));
  await llenar(page, "deuda-ofertas");
  expect(await page.evaluate(() => {
    const clave = storageKey("deuda-ofertas");
    storageSet(clave, '["P"]');
    globalThis.__vaciar();
    FinanceImportarAparte.importar(() => { storageSet(clave, '["D"]'); return 1; });
    return storageGet(clave);
  })).toBe('["D"]');
  await expect(aviso(page)).toBeHidden();
});

test("importar lo mismo que ya esperaba sitio no dice que ha ido bien si sigue sin caber", async ({ page }) => {
  await arrancar(page);
  await page.evaluate(() => storageSet(storageKey("deuda-ofertas"), '["D"]'));
  await llenar(page, "deuda-ofertas");
  expect(await page.evaluate(() => {
    const clave = storageKey("deuda-ofertas");
    storageSet(clave, '["P"]');
    try { FinanceImportarAparte.importar(() => { storageSet(clave, '["P"]'); return 1; }); return "bien"; } catch (error) { return [error.name, storageGet(clave), localStorage.getItem(clave)]; }
  })).toEqual(["NoGuardado", '["P"]', '["D"]']);
  await expect(aviso(page)).toBeVisible();
});

test("si llega algo de la nube sin sitio, lo que esperaba en este dispositivo se aparta y se avisa; al caber, quedan los dos", async ({ page }) => {
  await arrancar(page);
  await page.evaluate(() => storageSet(storageKey("deuda-ofertas"), '["D"]'));
  await llenar(page, "deuda-ofertas");
  const leer = () => page.evaluate(() => [storageKey("deuda-ofertas"), `${storageKey("deuda-ofertas")}${LOCAL_STORE_PRE_SYNC_SUFFIX}`].map((k) => storageGet(k)));
  await page.evaluate(() => { storageSet(storageKey("deuda-ofertas"), '["P"]'); restoreBackupLocalStores({ "deuda-ofertas": '["nube"]' }); });
  expect(await leer()).toEqual(['["nube"]', '["P"]']);
  await expect(aviso(page)).toBeVisible();
  await page.evaluate(() => { globalThis.__vaciar(); saveLocalSnapshot(); });
  await expect(aviso(page)).toBeHidden();
  expect(await page.evaluate(() => [localStorage.getItem(storageKey("deuda-ofertas")), localStorage.getItem(`${storageKey("deuda-ofertas")}${LOCAL_STORE_PRE_SYNC_SUFFIX}`)])).toEqual(['["nube"]', '["P"]']);
});
