const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Recuperar partidas (19/12/2026, decisión del propietario). La nube se simula: se sustituye supabaseClient por uno falso que devuelve
// copias con meses que faltan. Datos ficticios. Comprueba la vista previa, que solo entra lo marcado, que sobrevive a recargar (arreglo de
// #871), «Deshacer», el mes cerrado desmarcado y que a 390 px nada se sale.

const SERIE = { id: "custom-prueba-recuperar", custom: true, kind: "expense", sectionName: "Ocio", label: "Clases de natación" };

async function abrirDatos(page) {
  await page.goto("/index.html#ajustes");
  await expect(page.locator("#ajustes-hogar-title")).toBeAttached({ timeout: 20000 });
  // En móvil Ajustes se filtra por áreas: «Datos y avisos».
  const area = page.locator("#ajustesArea-datos");
  if (await area.isVisible()) await area.click();
  await page.locator("#ajustesPliegue-datos > summary").click();
}

async function preparar(page) {
  await page.evaluate((serie) => {
    customPlanningRows.push({ ...serie, monthKey: "2027-01", plannedValue: 45 });
    saveCustomPlanningRows();
    const filas = [
      { ...serie, monthKey: "2027-01", plannedValue: 45 },
      { ...serie, monthKey: "2027-02", plannedValue: 45 },
      { ...serie, monthKey: "2027-03", plannedValue: 50 },
    ];
    const datos = [{ id: "copia-1", created_at: "2026-12-12T09:00:00Z", fingerprint: "x", state: { customPlanningRows: filas } }];
    const consulta = { select: () => consulta, eq: () => consulta, gte: () => consulta, order: () => consulta, limit: async () => ({ data: datos, error: null }) };
    supabaseClient = { from: () => consulta };
    remoteUser = { id: "usuario-demo" };
    window.FinanceCanonicalSupabaseStore = { ...(window.FinanceCanonicalSupabaseStore || {}), verifySnapshot: () => ({ valid: true }) };
    window.queueRemoteSave = () => {};
  }, SERIE);
}

const meses = (page) => page.evaluate((id) => customPlanningRows.filter((r) => r.id === id).map((r) => r.monthKey).sort(), SERIE.id);

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test.describe(`Recuperar partidas a ${viewport.width} px`, () => {
    test.use({ viewport });

    test("vista previa, solo lo marcado, sobrevive a recargar y Deshacer", async ({ page }) => {
      test.setTimeout(90000);
      const errores = [];
      page.on("pageerror", (e) => errores.push(String(e)));
      await abrirDatos(page);
      await preparar(page);
      await page.locator("#recoverLostPlanningRows").click();
      const estado = page.locator("#stateBackupStatus");
      await expect(estado).toContainText("2 meses ausentes");
      await expect(estado).toContainText("Coinciden con el fallo");
      const casillas = estado.locator("[data-recuperar-partida]");
      await expect(casillas).toHaveCount(2);
      await expect(casillas.nth(0)).toBeChecked();
      // Nada cambia antes de confirmar.
      expect(await meses(page)).toEqual(["2027-01"]);
      const caja = await estado.boundingBox();
      expect(caja.x + caja.width).toBeLessThanOrEqual(viewport.width + 1);
      const fila = await estado.locator(".recuperar-partidas-fila").first().boundingBox();
      expect(fila.height).toBeGreaterThanOrEqual(44);
      // Se desmarca marzo: solo vuelve febrero.
      await casillas.nth(1).uncheck();
      await estado.locator('[data-recuperar-accion="confirmar"]').click();
      await expect(estado).toContainText("1 mes recuperado");
      await expect(estado.locator('[data-recuperar-accion="deshacer"]')).toBeFocused();
      expect(await meses(page)).toEqual(["2027-01", "2027-02"]);
      await estado.locator('[data-recuperar-accion="deshacer"]').click();
      expect(await meses(page)).toEqual(["2027-01"]);
      await expect(page.locator("#recoverLostPlanningRows")).toBeFocused();
      // Otra vez, todo, y se recarga: con el arreglo de #871 los meses siguen ahí.
      await page.locator("#recoverLostPlanningRows").click();
      await estado.locator('[data-recuperar-accion="confirmar"]').click();
      expect(await meses(page)).toEqual(["2027-01", "2027-02", "2027-03"]);
      await page.reload();
      await expect(page.locator("#ajustes-hogar-title")).toBeAttached({ timeout: 20000 });
      expect(await meses(page)).toEqual(["2027-01", "2027-02", "2027-03"]);
      expect(errores).toEqual([]);
    });
  });
}

test("sin sesión avisa y un mes cerrado va desmarcado", async ({ page }) => {
  test.setTimeout(60000);
  await abrirDatos(page);
  await page.evaluate(() => { supabaseClient = null; });
  await page.locator("#recoverLostPlanningRows").click();
  await expect(page.locator("#stateBackupStatus")).toContainText("Inicia sesión");
  await preparar(page);
  await page.evaluate(() => { window.__cerrado = isClosedMonthKey; isClosedMonthKey = (k) => k === "2027-02"; });
  await page.locator("#recoverLostPlanningRows").click();
  const casillas = page.locator("#stateBackupStatus [data-recuperar-partida]");
  await expect(casillas).toHaveCount(2);
  await expect(page.locator("#stateBackupStatus")).toContainText("mes cerrado");
  await expect(casillas.nth(0)).not.toBeChecked();
  await expect(casillas.nth(1)).toBeChecked();
});

test("Deshacer respeta lo cambiado después; cambio de hogar o sesión descarta; recarga", async ({ page }) => {
  test.setTimeout(90000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await abrirDatos(page);
  await preparar(page);
  const estado = page.locator("#stateBackupStatus");
  // 1) Recupera febrero y marzo; después se edita febrero y se añade abril (B). Deshacer solo quita marzo.
  await page.locator("#recoverLostPlanningRows").click();
  await estado.locator('[data-recuperar-accion="confirmar"]').click();
  await expect(estado).toContainText("2 meses recuperados");
  await page.evaluate((serie) => {
    customPlanningRows.find((r) => r.id === serie.id && r.monthKey === "2027-02").plannedValue = 70;
    customPlanningRows.push({ ...serie, monthKey: "2027-04", plannedValue: 45 });
    saveCustomPlanningRows();
  }, SERIE);
  await estado.locator('[data-recuperar-accion="deshacer"]').click();
  await expect(estado).toContainText("1 mes se ha editado o quitado");
  expect(await meses(page)).toEqual(["2027-01", "2027-02", "2027-04"]);
  expect(await page.evaluate((id) => customPlanningRows.find((r) => r.id === id && r.monthKey === "2027-02").plannedValue, SERIE.id)).toBe(70);
  // 2) Se busca, cambia el hogar antes de confirmar: no se escribe nada.
  await page.locator("#recoverLostPlanningRows").click();
  await expect(estado).toContainText("1 mes ausente");
  await expect(estado.locator('[data-recuperar-grupo="posible"] [data-recuperar-partida]')).not.toBeChecked();
  await estado.locator("[data-recuperar-partida]").check();
  await page.evaluate(() => { rgxHousehold = { ...rgxHousehold, household: { id: "otro-hogar" } }; });
  await estado.locator('[data-recuperar-accion="confirmar"]').click();
  await expect(estado).toContainText("Ha cambiado la sesión o el hogar");
  expect(await meses(page)).toEqual(["2027-01", "2027-02", "2027-04"]);
  // 3) Recupera marzo, cambia la sesión: Deshacer no toca nada.
  await page.locator("#recoverLostPlanningRows").click();
  await estado.locator("[data-recuperar-partida]").check();
  await estado.locator('[data-recuperar-accion="confirmar"]').click();
  await expect(estado).toContainText("1 mes recuperado");
  await page.evaluate(() => { remoteUser = { id: "otro-usuario" }; });
  await estado.locator('[data-recuperar-accion="deshacer"]').click();
  await expect(estado).toContainText("No se puede deshacer");
  expect(await meses(page)).toEqual(["2027-01", "2027-02", "2027-03", "2027-04"]);
  // 4) Un mes borrado entre la búsqueda y la confirmación se salta.
  await page.evaluate(() => { remoteUser = { id: "usuario-demo" }; });
  await page.evaluate((serie) => {
    for (let i = customPlanningRows.length - 1; i >= 0; i -= 1) if (customPlanningRows[i].id === serie.id && customPlanningRows[i].monthKey === "2027-03") customPlanningRows.splice(i, 1);
    saveCustomPlanningRows();
  }, SERIE);
  await page.locator("#recoverLostPlanningRows").click();
  await estado.locator("[data-recuperar-partida]").check();
  await page.evaluate(() => { window.__borrado = recuperarPartidasExcluida; recuperarPartidasExcluida = (row) => row.monthKey === "2027-03"; });
  await estado.locator('[data-recuperar-accion="confirmar"]').click();
  await expect(estado).toContainText("No se ha recuperado nada");
  // 5) Recarga: lo que quedó sigue ahí.
  await page.reload();
  await expect(page.locator("#ajustes-hogar-title")).toBeAttached({ timeout: 20000 });
  expect(await meses(page)).toEqual(["2027-01", "2027-02", "2027-04"]);
  expect(errores).toEqual([]);
});
