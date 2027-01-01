const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");
const { instalarRegistroEscrituras, esperarLibroEstable, marcaEscrituras, escriturasDesde, describirEscrituras } = require("./helpers/escrituras-almacenamiento.cjs");

// F2 · referencia original congelada en Control (decisión del propietario del 20/12/2026; docs/rediseno/F2_CONTROL_REFERENCIA_ORIGINAL.md).
// Datos SINTÉTICOS sobre la demo pública: el reloj el 10/12/2026; al arrancar, la app congela el original de los meses posteriores
// (enero de 2027 incluido) con el plan de la demo. Después entra una sección sintética con dos partidas en enero (100 + 50 €): eso ya es
// editar el plan, así que la previsión vigente baja 150 € y el original no se mueve. Recorrido: ver los cuatro bloques (Original,
// Previsión vigente, Real, Desviación); editar el plan desde Control (B a 60 € con «Guardar cambios» de Plan · Mes), anotar un real,
// recalcular, volver y recargar: el original (resultado, máximo y mínimo) sigue igual; diciembre (mes en curso, sin referencia) dice
// «Sin referencia» y «—»; cifras ocultas; sin desborde a 390 y 1440 px; axe sin violaciones.
const HOY = new Date(2026, 11, 10, 9, 0, 0);
const MES = "2027-01";
const SECCION = "Gastos sintéticos referencia";

const panel = (page) => page.locator("#control-cuentas .control-cuentas");
const bloque = (page, id) => panel(page).locator(`[data-control-ref="${id}"]`);
const valor = (page, id, k) => bloque(page, id).locator(`[data-control-ref-valor="${k}"]`);
/** «+1.234,50 €» → 1234.5 (el texto de la cifra, sin su nota). */
const numero = async (loc) => {
  const texto = await loc.evaluate((dd) => dd.firstChild?.textContent || "");
  return Number(texto.replace(/[^\d,+-]/g, "").replace(",", "."));
};
const original = (page) => page.evaluate(() => JSON.parse(localStorage.getItem(storageKey("control-referencia-original")) || "{}"));

async function preparar(page, width) {
  await page.clock.install({ time: HOY });
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/index.html#home");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof customPlanningRows !== "undefined" && typeof saveWorkbookOverride === "function");
  // La captura al arrancar: enero de 2027 ya tiene su original antes de que nadie toque el plan. Diciembre (en curso), no.
  await expect.poll(async () => Boolean((await original(page)).meses?.[MES]), { timeout: 20000 }).toBe(true);
  expect((await original(page)).meses["2026-12"]).toBeUndefined();
  await page.evaluate(({ mes, seccion }) => {
    baseData.monthlyPlanning.sections.push({ name: seccion, kind: "expense", rows: [] });
    saveWorkbookOverride();
    customPlanningRows.push({ id: "f2-ref-a", custom: true, kind: "expense", sectionName: seccion, label: "Partida A sintética", monthKey: mes, plannedValue: 100 });
    customPlanningRows.push({ id: "f2-ref-b", custom: true, kind: "expense", sectionName: seccion, label: "Partida B sintética", monthKey: mes, plannedValue: 50 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
  }, { mes: MES, seccion: SECCION });
}

async function abrirControlEnMes(page, mes = MES) {
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
  await expect(panel(page)).toContainText("Seguimiento mensual");
  await panel(page).locator("select[data-control-mes]").selectOption(mes);
  await expect(panel(page).locator("[data-control-referencia] h4").first()).toContainText(mes === MES ? "enero 2027" : "diciembre 2026");
}

async function sinDesborde(page, width) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

const centimos = async (loc) => {
  await expect(loc).toHaveText(/\d\s*€/);
  return Math.round((await numero(loc)) * 100);
};

for (const width of [390, 1440]) {
  test(`F2 · referencia original: tres columnas y desviación, editar el plan desde Control, anotar un real, recalcular y recargar sin tocar el original, a ${width} px`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await preparar(page, width);
    const guardado = (await original(page)).meses[MES];
    await abrirControlEnMes(page);

    // Los cuatro bloques, con sus títulos y la fecha de captura del original.
    for (const [id, titulo] of [["original", "Original"], ["vigente", "Previsión vigente"], ["real", "Real"], ["desviacion", "Desviación frente al original"]]) {
      await expect(bloque(page, id).locator("h4")).toHaveText(titulo);
    }
    await expect(bloque(page, "original")).toContainText("Congelado el 10 dic · plan guardado, sin borradores ni reales");
    expect(await numero(valor(page, "original", "resultado"))).toBe(guardado.resultado);
    expect(await numero(valor(page, "original", "maximo"))).toBe(guardado.maximo);
    expect(await numero(valor(page, "original", "minimo"))).toBe(guardado.minimo);
    // La sección sintética entró después de la captura: la previsión vigente tiene 150 € más de gasto y la desviación lo dice.
    expect(await numero(valor(page, "vigente", "resultado"))).toBeCloseTo(guardado.resultado - 150, 2);
    expect(await numero(valor(page, "desviacion", "resultado"))).toBeCloseTo(-150, 2);
    await expect(valor(page, "desviacion", "resultado")).toContainText("previsión vigente − original");
    await expect(bloque(page, "real")).toContainText("mes sin cerrar");
    await expect(valor(page, "real", "maximo")).toContainText("la app no guarda el saldo diario real");
    await sinDesborde(page, width);
    // Dianas y letra: el selector y el botón de editar, ≥ 44 px; ninguna letra del bloque por debajo de 11 px.
    expect(Math.round((await panel(page).locator("[data-control-editar]").boundingBox()).height)).toBeGreaterThanOrEqual(44);
    const menor = await panel(page).locator("[data-control-referencia]").evaluate((el) => Math.min(...[...el.querySelectorAll("*")].map((n) => parseFloat(getComputedStyle(n).fontSize))));
    expect(menor).toBeGreaterThanOrEqual(11);

    // Editar el plan desde Control con el editor de siempre: B a 60 € y «Guardar cambios».
    await panel(page).locator("[data-control-editar]").click();
    await expect(page.locator("#planMesMonth")).toHaveValue(MES);
    const previstoB = page.locator('input[aria-label="Previsto de Partida B sintética"]');
    await previstoB.fill("60");
    await previstoB.press("Tab");
    await page.locator("[data-plan-mes-impact-save]").click();
    await expect.poll(() => page.evaluate(() => Object.keys(visualDraftCells).length)).toBe(0);
    // Anotar un real (como Registrar) y recalcular los meses.
    await page.evaluate((mes) => {
      expenseActuals[`f2-ref-a|${mes}`] = 95;
      saveExpenseActuals();
      recomputeModelIfNeeded(true);
      refreshAllSectionsAfterDataChange();
    }, MES);
    await page.locator("#controlVolver [data-control-volver]").click();
    await expect(page).toHaveURL(new RegExp(`#control-cuentas\\?mes=${MES}$`));
    await expect(page.locator("#controlEstado")).toHaveText("Mostrando enero 2027, recalculado con lo editado en Plan · Mes.");
    // El original no se mueve; la previsión vigente y el real sí.
    expect(await numero(valor(page, "original", "resultado"))).toBe(guardado.resultado);
    expect(await numero(valor(page, "original", "maximo"))).toBe(guardado.maximo);
    expect(await numero(valor(page, "original", "minimo"))).toBe(guardado.minimo);
    expect(await numero(valor(page, "vigente", "resultado"))).toBeCloseTo(guardado.resultado - 160, 2);
    expect(await numero(valor(page, "desviacion", "resultado"))).toBeCloseTo(-160, 2);
    await expect(valor(page, "real", "resultado")).toContainText("parcial: no es el resultado del mes");
    expect((await original(page)).meses[MES]).toEqual(guardado);

    // Recargar: el original sigue, con su fecha de captura.
    await page.reload();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
    expect(await numero(valor(page, "original", "resultado"))).toBe(guardado.resultado);
    expect(await numero(valor(page, "original", "maximo"))).toBe(guardado.maximo);
    expect(await numero(valor(page, "original", "minimo"))).toBe(guardado.minimo);
    await expect(bloque(page, "original")).toContainText("Congelado el 10 dic");
    expect((await original(page)).meses[MES]).toEqual(guardado);

    // Cifras ocultas: también las del bloque.
    await page.locator("#ocultarCifrasToggle").click();
    await expect(panel(page).locator("[data-control-referencia]")).not.toContainText(/\d\s€/);
    await expect(valor(page, "original", "resultado")).toContainText("••• €");
    await page.locator("#ocultarCifrasToggle").click();

    // Un mes sin referencia (diciembre, en curso): «Sin referencia» y la desviación sin calcular, sin reconstruirla del plan de hoy.
    await panel(page).locator("select[data-control-mes]").selectOption("2026-12");
    await expect(bloque(page, "original")).toContainText("Sin referencia: este mes no se congeló antes de empezar");
    for (const k of ["resultado", "maximo", "minimo"]) {
      await expect(valor(page, "original", k)).toHaveText("—Sin referencia");
      await expect(valor(page, "desviacion", k)).toHaveText("—sin referencia");
    }
    expect((await original(page)).meses["2026-12"]).toBeUndefined();
    await sinDesborde(page, width);
    expect(errores).toEqual([]);
  });

  test(`F2 · referencia original sin violaciones de axe a ${width} px (con y sin referencia)`, async ({ page }) => {
    test.setTimeout(120000);
    await preparar(page, width);
    await abrirControlEnMes(page);
    const con = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(con.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await panel(page).locator("select[data-control-mes]").selectOption("2026-12");
    await expect(bloque(page, "original")).toContainText("Sin referencia");
    const sin = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(sin.violations.map((v) => v.id)).toEqual([]);
  });
}

// Revisión de Codex del 20/12 sobre 77422ed7: la sincronización no pierde ni sustituye en silencio originales ya congelados del mismo
// hogar. En la página real (con la fusión que registra views/prevision-v2.js): llega una «nube» sintética con otro enero capturado
// ANTES (1/12) y sin febrero; prevalece la captura más antigua, febrero se conserva, el conflicto se dice en Control, la unión se
// programa para subir (queueRemoteSave) y todo sigue tras recargar. Los extremos se rotulan «simulado» y el real «no disponible».
test("F2 · referencia original: la nube con otra captura más antigua del mismo mes no borra ni sustituye en silencio, y persiste tras recargar, a 390 px", async ({ page }) => {
  test.setTimeout(150000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: HOY });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/index.html#home");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await expect.poll(async () => Boolean((await original(page)).meses?.[MES] && (await original(page)).meses?.["2027-02"]), { timeout: 20000 }).toBe(true);
  const local = await original(page);
  const subidas = await page.evaluate(({ mes }) => {
    window.__subidas = 0;
    const previa = window.queueRemoteSave;
    window.queueRemoteSave = (...a) => { window.__subidas += 1; return previa(...a); };
    // La nube sintética: solo enero, capturado el 1/12 (antes que el del dispositivo, 10/12) y con otras cifras.
    const nube = { esquema: "control-referencia-original/v1", meses: { [mes]: { resultado: 1, ingresos: 2, gastos: 1, maximo: 3, minimo: 0, capturadoEl: "2026-12-01T08:00:00.000Z", origen: "plan guardado (sin borradores ni reales)", disparador: "arranque" } } };
    restoreBackupLocalStores({ "control-referencia-original": JSON.stringify(nube) });
    return window.__subidas;
  }, { mes: MES });
  expect(subidas).toBe(0); // nada sube mientras se aplica la nube…
  await expect.poll(() => page.evaluate(() => window.__subidas), { timeout: 5000 }).toBe(1); // …y después sube la unión, una vez
  const fusion = await original(page);
  expect(fusion.meses[MES].capturadoEl).toBe("2026-12-01T08:00:00.000Z");
  expect(fusion.meses["2027-02"]).toEqual(local.meses["2027-02"]);
  expect(fusion.conflictos.map((c) => [c.mes, c.descartado.capturadoEl])).toEqual([[MES, local.meses[MES].capturadoEl]]);
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
  await panel(page).locator("select[data-control-mes]").selectOption(MES);
  await expect(bloque(page, "original").locator("[data-control-ref-conflicto]")).toContainText("se conserva la primera congelada");
  await expect(valor(page, "original", "maximo")).toContainText("simulado");
  await expect(valor(page, "vigente", "minimo")).toContainText("simulado");
  await expect(valor(page, "real", "maximo")).toContainText("real: no disponible");
  await page.reload();
  const recargado = await original(page);
  expect(recargado.meses).toEqual(fusion.meses);
  expect(recargado.conflictos).toEqual(fusion.conflictos);
  await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
  await expect(bloque(page, "original").locator("[data-control-ref-conflicto]")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(errores).toEqual([]);
});

// Regla final (revisión de Codex del 20/12, alternativa prudente): un almacén ILEGIBLE que llega de la nube o de una copia no sustituye
// una referencia válida del mismo hogar ni se propaga; la próxima subida lleva lo local. En la página real y tras recargar.
test("F2 · referencia original: la nube con el almacén ilegible no sobrescribe la referencia válida, la subida lleva lo local y sigue tras recargar", async ({ page }) => {
  test.setTimeout(150000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: HOY });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/index.html#home");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await expect.poll(async () => Boolean((await original(page)).meses?.[MES]), { timeout: 20000 }).toBe(true);
  const antes = await page.evaluate(() => localStorage.getItem(storageKey("control-referencia-original")));
  const r = await page.evaluate(() => {
    window.__subidas = [];
    const previa = window.queueRemoteSave;
    window.queueRemoteSave = (...a) => { window.__subidas.push(backupLocalStoresPayload()["control-referencia-original"]); return previa(...a); };
    restoreBackupLocalStores({ "control-referencia-original": '{"esquema":"control-referencia-original/v1","meses":{"2027-01":{"resultado":' });
    return { subidas: window.__subidas.length, rastro: localStorage.getItem(`${storageKey("control-referencia-original")}:antes-de-sincronizar`) };
  });
  expect(r).toEqual({ subidas: 0, rastro: null });
  await expect.poll(() => page.evaluate(() => window.__subidas.length), { timeout: 5000 }).toBe(1);
  expect(await page.evaluate(() => window.__subidas[0])).toBe(antes); // lo que sube es lo local válido
  expect(await page.evaluate(() => localStorage.getItem(storageKey("control-referencia-original")))).toBe(antes);
  await page.reload();
  await expect.poll(() => page.evaluate(() => localStorage.getItem(storageKey("control-referencia-original")))).toBe(antes);
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
  await panel(page).locator("select[data-control-mes]").selectOption(MES);
  expect(await numero(valor(page, "original", "resultado"))).toBe(JSON.parse(antes).meses[MES].resultado);
  expect(errores).toEqual([]);
});

test("F2 · referencia original: restaurar (camino de Ajustes) una copia con el almacén ilegible conserva la referencia válida y sigue tras recargar", async ({ page }) => {
  test.setTimeout(150000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  // Enero de 2027 debe ser futuro al crear la referencia y al restaurar. Mantener los temporizadores reales de Ajustes.
  await page.clock.setFixedTime(HOY);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/index.html#ajustes");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await expect.poll(async () => Boolean((await original(page)).meses?.[MES]), { timeout: 20000 }).toBe(true);
  const antes = await page.evaluate(() => localStorage.getItem(storageKey("control-referencia-original")));
  // La copia: la de la app (buildBackupEnvelope sobre appStatePayload), con este almacén truncado y otro almacén con un dato sintético.
  const copia = await page.evaluate(() => {
    const payload = JSON.parse(JSON.stringify(appStatePayload())); // como el fichero: lo que no es JSON no viaja (si no, el checksum no cuadra)
    payload.localStores = { ...(payload.localStores || {}), "control-referencia-original": "{roto", "fiscal-data": '{"marca":"f2-sintetica"}' };
    return JSON.stringify(window.FinanceStateContract.buildBackupEnvelope(payload, { appVersion: "e3-emergency-backup" }));
  });
  // El mismo camino que «Seleccionar copia» y «Confirmar restauración» de Ajustes, sin el selector de ficheros: se valida la copia con
  // migrateBackupEnvelope/validateBackupEnvelope (como handleStateBackupSelection) y se confirma con confirmStateRestore() →
  // applyPersistedPayload → restoreBackupLocalStores.
  const valida = await page.evaluate((texto) => {
    const sobre = window.FinanceStateContract.migrateBackupEnvelope(JSON.parse(texto));
    pendingStateRestore = sobre;
    return window.FinanceStateContract.validateBackupEnvelope(sobre).valid;
  }, copia);
  expect(valida).toBe(true);
  await page.evaluate(() => confirmStateRestore());
  await expect(page.locator("#stateBackupStatus")).toContainText("Restauración completada");
  expect(await page.evaluate(() => localStorage.getItem(storageKey("control-referencia-original")))).toBe(antes);
  expect(await page.evaluate(() => localStorage.getItem(storageKey("fiscal-data")))).toBe('{"marca":"f2-sintetica"}');
  await page.reload();
  await expect.poll(() => page.evaluate(() => localStorage.getItem(storageKey("control-referencia-original")))).toBe(antes);
  expect(errores).toEqual([]);
});

for (const width of [390, 1440]) {
  test(`Control · Como en Excel conserva la simulación y la privacidad a ${width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await preparar(page, width);
    await abrirControlEnMes(page);
    const hoja = panel(page).locator("[data-excel-mes]");
    const antes = await original(page);
    const saldo = await valor(page, "vigente", "maximo").innerText();
    await hoja.locator("summary").first().focus();
    await page.keyboard.press("Enter");
    await expect(hoja.locator(".excel-hoja")).toContainText("enero 2027");
    await expect(hoja).toContainText("diciembre 2026");
    await sinDesborde(page, width);
    await hoja.locator(".excel-pasos summary").click();
    await expect(hoja).toContainText("noviembre 2026");
    expect(await valor(page, "vigente", "maximo").innerText()).toBe(saldo);
    const axe = await new AxeBuilder({ page }).include("[data-excel-mes]").analyze();
    expect(axe.violations.map(v => v.id)).toEqual([]);
    await page.locator("#ocultarCifrasToggle").click();
    await expect(hoja).not.toContainText(/\d\s€/);
    await expect(hoja.locator("dd").first()).toContainText("••• €");
    expect(await original(page)).toEqual(antes);
    await sinDesborde(page, width);
  });
}

test("Control · arrastre de la hoja, transición de año, céntimos y huecos", async ({ page }) => {
  await preparar(page, 390);
  await abrirControlEnMes(page);
  const cuentas = await page.evaluate(() => {
    const plan = [
      { key: "2026-12", ingresos: 100.12, gastos: 40 },
      { key: "2027-01", ingresos: 230, gastos: 50 },
      { key: "2027-02", ingresos: 0, gastos: 300 },
    ];
    return [
      controlExcelSerie(plan).map(m => [m.resultado, m.maximo, m.minimo]),
      controlExcelSerie([plan[0], plan[2]]),
      controlExcelSerie([{ ...plan[0], ingresos: null }]),
    ];
  });
  expect(cuentas).toEqual([[[60.12, 60.12, -40], [50.12, 110.24, 10.12], [-70, 40.24, -189.76]], [], []]);
  await page.locator("#ocultarCifrasToggle").click();
  const hoja = panel(page).locator("[data-excel-mes]");
  await hoja.locator("summary").first().click();
  await expect(hoja.locator("dd").first()).toContainText("••• €");
  await expect(hoja).not.toContainText(/\d\s€/);
});

for (const width of [390, 1440]) {
  test(`Control · conciliación de gastos por filas y partidas a ${width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await instalarRegistroEscrituras(page);
    await preparar(page, width);
    await page.evaluate(({ mes, seccion }) => {
      const { months, sections } = baseData.monthlyPlanning;
      sections.find((section) => section.name === seccion).rows.push(
        ...[["a", 15, 100.12], ["b", 96, 50.34], ["c", 16, -0.07], ["d", 41, 0]].map(([letra, row, importe]) => ({
          id: `f2-ref-fila-${letra}`, label: `Partida ${letra.toUpperCase()} de origen sintética`, row, kind: "expense",
          planned: months.map(({ key }) => key === mes ? importe : 0),
        })),
      );
      Object.assign(customPlanningRows.find((row) => row.id === "f2-ref-a"), { plannedValue: 1.23, row: 41 });
      customPlanningRows.splice(customPlanningRows.findIndex((row) => row.id === "f2-ref-b"), 1);
      saveWorkbookOverride();
      saveCustomPlanningRows();
      refreshAllSectionsAfterDataChange();
    }, { mes: MES, seccion: SECCION });
    await abrirControlEnMes(page);
    await esperarLibroEstable(page);
    const marca = await marcaEscrituras(page);
    const foto = () => page.evaluate(() => Object.keys(localStorage).sort().map((key) => [key, localStorage.getItem(key)]));
    const antes = await foto();
    const simulacion = await valor(page, "vigente", "maximo").innerText();
    const ojo = page.locator("#ocultarCifrasToggle");
    const hoja = panel(page).locator("[data-excel-mes]");
    const entrada = hoja.locator(":scope > summary");
    const gastos = hoja.locator("details.excel-gastos");
    const desglose = gastos.locator(":scope > summary");
    const conciliacion = gastos.locator(".excel-conciliacion");
    const grupo = conciliacion.locator("details.excel-grupo").filter({ hasText: /Fila 39/i });
    const resumen = grupo.locator(":scope > summary");
    const filas = grupo.locator("li.excel-partida");
    const partida = (letra) => conciliacion.locator("li.excel-partida").filter({ hasText: `Partida ${letra} de origen sintética` });
    const personalizada = conciliacion.locator("li.excel-partida").filter({ hasText: "Partida A sintética" });

    await entrada.focus();
    await page.keyboard.press("Enter");
    await expect(desglose).toContainText("enero 2027");
    await expect(conciliacion).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(hoja.getByRole("button", { name: "Ver año natural", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(desglose).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(conciliacion).toBeVisible();
    await expect(desglose).toBeFocused();
    await expect(filas.first()).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(resumen).toBeFocused();
    await page.keyboard.press("Space");
    await expect(resumen).toBeFocused();
    await expect(partida("A")).toBeVisible();
    await expect(partida("C")).toBeVisible();
    expect(await centimos(partida("A").locator("strong"))).toBe(-10012);
    expect(await centimos(partida("C").locator("strong"))).toBe(7);
    const subtotal = await centimos(resumen.locator("strong"));
    expect(subtotal).toBe((await Promise.all((await filas.locator("strong").all()).map(centimos))).reduce((a, b) => a + b, 0));
    const subtotales = await conciliacion.locator("details.excel-grupo > summary strong").all();
    expect(subtotales).toHaveLength(3);
    await expect(conciliacion.locator("details.excel-grupo > summary").filter({ hasText: /Fila 58/i }).locator("strong")).toHaveText("0 €");
    const fila98 = (await Promise.all(subtotales.map(centimos))).reduce((a, b) => a + b, 0);
    expect(await centimos(conciliacion.locator(".excel-total98 strong"))).toBe(fila98);
    const total = await centimos(desglose.locator("strong"));
    expect(await centimos(conciliacion.locator(".excel-diferencia strong"))).toBe(total - fila98);
    await expect(partida("B")).toHaveCount(1);
    await expect(partida("B")).toBeHidden();
    await conciliacion.locator("details.excel-grupo > summary").filter({ hasText: /Excluidas/i }).click();
    await expect(partida("B")).toBeVisible();
    expect(await centimos(partida("B").locator("strong"))).toBe(-5034);
    await conciliacion.locator("details.excel-grupo > summary").filter({ hasText: /Sin asignar/i }).click();
    await expect(personalizada).toBeVisible();
    expect(await centimos(personalizada.locator("strong"))).toBe(-123);
    expect(await valor(page, "vigente", "maximo").innerText()).toBe(simulacion);
    for (const control of [desglose, resumen]) {
      expect(Math.round((await control.boundingBox()).height)).toBeGreaterThanOrEqual(44);
    }
    await sinDesborde(page, width);
    const axe = await new AxeBuilder({ page }).include(".excel-gastos").analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);

    // Abrir grupos y consultar las partidas no escribe ni preferencias ni datos.
    expect(await escriturasDesde(page, marca)).toEqual([]);
    expect(await foto()).toEqual(antes);

    // Ocultar con las partidas abiertas y abrir otro mes con el ojo activado.
    await ojo.click();
    await expect(ojo).toHaveAttribute("aria-pressed", "true");
    await expect(conciliacion).toBeHidden();
    await expect(gastos).not.toContainText(/\d\s*€/);
    await expect(desglose.locator("strong")).toHaveText("••• €");
    await abrirControlEnMes(page, "2026-12");
    await expect(hoja).not.toHaveAttribute("open", "");
    await entrada.click();
    await expect(desglose).toContainText("diciembre 2026");
    await desglose.click();
    await expect(gastos).toHaveAttribute("open", "");
    await expect(conciliacion).toBeHidden();
    await expect(gastos).not.toContainText(/\d\s*€/);
    await ojo.click();
    await expect(ojo).toHaveAttribute("aria-pressed", "false");
    await expect(hoja).toHaveAttribute("open", "");
    await expect(conciliacion).toBeVisible();
    await expect(personalizada).toHaveCount(0);
    expect(await centimos(desglose.locator("strong"))).not.toBe(total);
    await sinDesborde(page, width);

    await abrirControlEnMes(page);
    await entrada.click();
    await desglose.click();
    expect(await centimos(conciliacion.locator(".excel-total98 strong"))).toBe(fila98);

    // El ojo y la navegación actualizan sus métricas locales preexistentes.
    const metricas = ["medidor-utilidad", "finance-e18-local-health"];
    const sinMetricas = items => items.filter(([key]) => !metricas.includes(key));
    await esperarLibroEstable(page);
    const escrituras = await escriturasDesde(page, marca);
    expect(escrituras.filter(e => e.op !== "set" || !metricas.includes(e.clave)).map(({ op, clave }) => [op, clave]), describirEscrituras(escrituras)).toEqual([
      ["set", "ocultar-cifras"],
      ["remove", "ocultar-cifras"],
    ]);
    expect(sinMetricas(await foto())).toEqual(sinMetricas(antes));
  });
}

for (const width of [390, 1440]) {
  test(`Control · mínimo ajustado con filas 8 y 9 a ${width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await instalarRegistroEscrituras(page);
    await preparar(page, width);
    await page.evaluate((mes) => {
      const { months, sections } = baseData.monthlyPlanning;
      const ingresos = sections.find(({ kind }) => kind === "income");
      ingresos.rows.push({
        id: "f2-ref-fila-8", label: "Ingreso de origen sintético", kind: "income", row: 8,
        planned: months.map(({ key }) => key === mes ? 0 : null),
      });
      customPlanningRows.push({
        id: "f2-ref-fila-9-manual", label: "Ingreso personalizado sintético", kind: "income", row: 9,
        custom: true, sectionName: ingresos.name, monthKey: mes, plannedValue: 400,
      });
      saveWorkbookOverride();
      saveCustomPlanningRows();
      refreshAllSectionsAfterDataChange();
    }, MES);
    await abrirControlEnMes(page);
    await esperarLibroEstable(page);
    const marca = await marcaEscrituras(page);
    const metricas = ["medidor-utilidad", "finance-e18-local-health"];
    const foto = () => page.evaluate((excluir) => Object.keys(localStorage).sort().filter((key) => !excluir.includes(key))
      .map((key) => [key, localStorage.getItem(key)]), metricas);
    const antes = await foto();
    const saldoSimulado = await valor(page, "vigente", "minimo").innerText();
    const hoja = panel(page).locator("[data-excel-mes]");
    const entrada = hoja.locator(":scope > summary");
    const ajuste = hoja.locator("details.excel-ajuste");
    const resumen = ajuste.locator(":scope > summary");
    const fila8 = ajuste.locator("[data-ajuste-fila='8']");
    const fila9 = ajuste.locator("[data-ajuste-fila='9']");
    const manual8 = fila8.locator("#excelFila8");
    const manual9 = fila9.locator("#excelFila9");
    const variaciones = ajuste.locator(".excel-ajuste-variaciones strong");
    const saldos = ajuste.locator(".excel-ajuste-saldos strong");
    const apertura = hoja.locator("#excelInicio");
    const ojo = page.locator("#ocultarCifrasToggle");

    await entrada.focus();
    await page.keyboard.press("Enter");
    await expect(resumen).toBeVisible();
    expect(await ajuste.getAttribute("open")).toBeNull();
    await resumen.focus();
    await page.keyboard.press("Space");
    await expect(resumen).toBeFocused();
    await expect(fila8).toContainText("Ingreso de origen sintético");
    await expect(fila8.locator("strong")).toHaveText("0 €");
    await expect(manual8).toHaveCount(0);
    await expect(manual9).toHaveValue("");
    await expect(fila9).not.toContainText("Ingreso personalizado sintético");
    await expect(variaciones.last()).toContainText(/pendiente/i);
    const maximo = await centimos(hoja.locator(".excel-hoja dd").nth(3));
    const minimo = await centimos(hoja.locator(".excel-hoja dd").nth(4));
    expect(await centimos(variaciones.first())).toBe(maximo);
    await expect(saldos.first()).toBeHidden();

    await manual9.fill("0");
    expect(await centimos(variaciones.last())).toBe(minimo);
    await manual9.fill("10,123");
    await expect(manual9).toHaveAttribute("aria-invalid", "true");
    await expect(variaciones.last()).toContainText(/pendiente/i);
    await manual9.fill("10,12");
    expect(await centimos(variaciones.last())).toBe(minimo + 1012);
    await apertura.fill("1.250,50");
    expect(await centimos(saldos.first())).toBe(maximo + 125050);
    expect(await centimos(saldos.last())).toBe(minimo + 1012 + 125050);
    expect(await valor(page, "vigente", "minimo").innerText()).toBe(saldoSimulado);
    await sinDesborde(page, width);
    const axe = await new AxeBuilder({ page }).include(".excel-ajuste").analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
    expect(await escriturasDesde(page, marca)).toEqual([]);

    await ojo.click();
    await expect(ojo).toHaveAttribute("aria-pressed", "true");
    await expect(manual9).toBeHidden();
    await expect(apertura).toBeHidden();
    await expect(variaciones.first()).toBeHidden();
    await expect(saldos.first()).toBeHidden();
    await expect(ajuste).not.toContainText(/\d\s*€/);
    await abrirControlEnMes(page, "2026-12");
    await entrada.click();
    await resumen.click();
    await expect(manual8).toBeHidden();
    await expect(ajuste).not.toContainText(/\d\s*€/);
    await ojo.click();
    await expect(ojo).toHaveAttribute("aria-pressed", "false");
    await expect(manual8).toBeVisible();
    await expect(fila8).toContainText(/sin importe/i);
    await expect(manual8).toHaveValue("");
    await expect(manual9).toHaveValue("");
    await expect(apertura).toHaveValue("");
    await expect(variaciones.last()).toContainText(/pendiente/i);
    await sinDesborde(page, width);

    await esperarLibroEstable(page);
    const escrituras = await escriturasDesde(page, marca);
    expect(escrituras.filter(e => e.op !== "set" || !metricas.includes(e.clave)).map(({ op, clave }) => [op, clave]), describirEscrituras(escrituras)).toEqual([
      ["set", "ocultar-cifras"],
      ["remove", "ocultar-cifras"],
    ]);
    expect(await foto()).toEqual(antes);
  });
}

for (const width of [390, 1440]) {
  test(`Control · saldo de apertura opcional y privado a ${width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await preparar(page, width);
    await abrirControlEnMes(page);
    const hoja = panel(page).locator("[data-excel-mes]");
    await hoja.locator("summary").first().click();
    const campo = hoja.getByLabel(/Saldo al 1 de/);
    const extremos = hoja.locator(".excel-extremos strong");
    const variaciones = hoja.locator(".excel-hoja dd");
    const max = await numero(variaciones.nth(3));
    const min = await numero(variaciones.nth(4));
    await expect(extremos).toHaveCount(0);
    for (const [texto, base] of [["0", 0], ["-10,05", -10.05], ["1.250,50", 1250.5]]) {
      await campo.fill(texto);
      expect(await numero(extremos.first())).toBeCloseTo(max + base, 2);
      expect(await numero(extremos.last())).toBeCloseTo(min + base, 2);
    }
    await sinDesborde(page, width);
    const axe = await new AxeBuilder({ page }).include(".excel-base").analyze();
    expect(axe.violations.map(v => v.id)).toEqual([]);
    await page.locator("#ocultarCifrasToggle").click();
    await expect(campo).toBeHidden();
    await expect(hoja.locator(".excel-extremos")).toBeHidden();
    await page.locator("#ocultarCifrasToggle").click();
    await campo.fill("12,345");
    await expect(campo).toHaveAttribute("aria-invalid", "true");
    await expect(extremos).toHaveCount(0);
    await hoja.getByRole("button", { name: "Borrar", exact: true }).click();
    await expect(campo).toHaveValue("");
    await campo.fill("100");
    await panel(page).locator("select[data-control-mes]").selectOption("2026-12");
    await hoja.locator("summary").first().click();
    await expect(campo).toHaveValue("");
  });
}

for (const width of [390, 1440]) {
  test(`Control · histórico independiente y temporal a ${width} px`, async ({ page }) => {
    test.setTimeout(150000);
    await instalarRegistroEscrituras(page);
    await preparar(page, width);
    await abrirControlEnMes(page);
    await esperarLibroEstable(page);
    const marca = await marcaEscrituras(page);
    const antes = await original(page);
    const hoja = panel(page).locator("[data-excel-mes]");
    const entrada = hoja.locator(":scope > summary");
    const historico = hoja.locator(".excel-historico");
    const resumen = historico.locator("summary");
    const apertura = hoja.locator("#excelInicio");
    const referencias = historico.locator("input");
    const deltas = historico.locator(".excel-delta strong");
    await entrada.click();
    await resumen.focus();
    await page.keyboard.press("Enter");
    await expect(historico).toContainText("enero 2027");
    await page.keyboard.press("Tab");
    await expect(referencias.first()).toBeFocused();
    const serie = hoja.locator(".excel-hoja dd");
    const resultado = await centimos(serie.nth(2));
    const max = await centimos(serie.nth(3));
    const min = await centimos(serie.nth(4));
    await referencias.first().fill("-1.000,01");
    await referencias.nth(1).fill("0");
    await referencias.last().fill("1,23");
    expect(await centimos(deltas.first())).toBe(resultado + 100001);
    await expect(deltas.last()).toHaveText("Pendiente");
    await apertura.fill("-10,01");
    expect(await centimos(deltas.nth(1))).toBe(max - 1001);
    expect(await centimos(deltas.last())).toBe(min - 1001 - 123);
    await hoja.locator(".excel-ajuste summary").click();
    await hoja.locator("#excelFila8").fill("88");
    await hoja.locator("#excelFila9").fill("99");
    expect(await centimos(deltas.last())).toBe(min - 1001 - 123);
    await referencias.last().fill("1,234");
    await expect(referencias.last()).toHaveAttribute("aria-invalid", "true");
    await expect(deltas.last()).toHaveText("Pendiente");
    await referencias.last().fill("999.999.999.999,99");
    await sinDesborde(page, width);
    const axe = await new AxeBuilder({ page }).include(".excel-historico").analyze();
    expect(axe.violations.map(v => v.id)).toEqual([]);
    await hoja.locator(".excel-base button").click();
    await expect(deltas.nth(1)).toHaveText("Pendiente");
    await expect(referencias.last()).toHaveValue("999.999.999.999,99");
    await historico.locator("button").click();
    await expect(referencias.first()).toBeFocused();
    await expect(deltas).toHaveText(["Pendiente", "Pendiente", "Pendiente"]);
    await referencias.first().fill("10");
    expect(await escriturasDesde(page, marca)).toEqual([]);
    const ojo = page.locator("#ocultarCifrasToggle");
    await ojo.click();
    await expect(referencias.first()).toBeHidden();
    await expect(deltas.first()).toBeHidden();
    await expect(historico).not.toContainText(/\d\s*€/);
    await abrirControlEnMes(page, "2026-12");
    await entrada.click();
    await resumen.click();
    await expect(referencias.first()).toBeHidden();
    await ojo.click();
    await expect(referencias.first()).toHaveValue("");
    await expect(deltas).toHaveText(["Pendiente", "Pendiente", "Pendiente"]);
    expect(await original(page)).toEqual(antes);
  });
}

for (const { width, tactil } of [{ width: 390, tactil: true }, { width: 390, tactil: false }, { width: 1440, tactil: false }]) {
  test.describe(`Control · Como en Excel, un solo año, ${tactil ? "táctil" : "teclado"}`, () => {
    test.use({ hasTouch: tactil });
    test(`con un solo año, volver a abrirlo reintenta la lectura fallida a ${width} px`, async ({ page }) => {
      test.setTimeout(150000);
      await instalarRegistroEscrituras(page);
      await preparar(page, width);
      // Plan sintético de un único año, con un hueco en marzo: el selector no ofrece otro año con el que forzar la relectura.
      await page.evaluate(() => {
        const todos = cuadroMandosAllMonths;
        cuadroMandosAllMonths = (...args) => todos(...args).filter((m) => m.key.startsWith("2027-") && m.key !== "2027-03");
        window.__lecturaRota = false;
        window.__lecturas = 0;
        previsionControlPlanGuardado = (mes) => {
          window.__lecturas++;
          if (window.__lecturaRota) throw new Error("Fallo sintético");
          return mes.key === "2027-01" ? { ingresos: 50, gastos: 50 } : { ingresos: 0, gastos: 10 };
        };
      });
      await abrirControlEnMes(page);
      await esperarLibroEstable(page);
      const antes = await original(page);
      const marca = await marcaEscrituras(page);
      const activar = (loc) => tactil ? loc.tap() : loc.press("Enter");
      const hoja = panel(page).locator("[data-excel-mes]");
      const acceso = hoja.locator("[data-excel-anual]");
      const anual = hoja.locator(".excel-ano");
      const ano = anual.locator("[data-excel-ano]");
      const inicio = anual.locator("[data-excel-inicio]");
      const aviso = anual.getByRole("alert");
      const filas = anual.locator("[data-excel-fila]");
      const mes = (clave) => anual.locator(`[data-excel-fila="${clave}"]`);
      const campo = hoja.locator("#excelInicio");
      const ojo = page.locator("#ocultarCifrasToggle");
      const lecturas = () => page.evaluate(() => window.__lecturas);
      const romper = (rota) => page.evaluate((valor) => { window.__lecturaRota = valor; }, rota);

      await activar(hoja.locator(":scope > summary"));
      // «toggle» es asíncrono: el fallo entra cuando el mes ya se ha leído, o fallaría esa primera lectura y no la del año.
      await expect(acceso).toBeVisible();
      await campo.fill("12,34");
      await romper(true);
      await activar(acceso);
      await expect(ano.locator("option")).toHaveCount(1);
      // Con un solo año no se ofrece una alternativa imposible.
      await expect(aviso).toHaveText("No se pudo leer el año. Vuelve al mes para intentarlo de nuevo.");
      await expect(ano).toBeFocused();
      await sinDesborde(page, width);

      // Sin bucle: con el aviso a la vista no se relee solo. Si vuelve a fallar al entrar, el aviso continúa.
      let leidas = await lecturas();
      await page.clock.runFor(5000);
      expect(await lecturas()).toBe(leidas);
      await activar(inicio);
      await expect(acceso).toBeFocused();
      await activar(acceso);
      await expect(aviso).toHaveCount(1);
      await expect(filas).toHaveCount(0);
      expect(await lecturas()).toBeGreaterThan(leidas);

      // Se recupera con el ojo puesto: los meses aparecen y los importes siguen ocultos hasta mostrarlos.
      await romper(false);
      await activar(inicio);
      await activar(ojo);
      await activar(acceso);
      await expect(ano).toBeFocused();
      await expect(aviso).toHaveCount(0);
      await expect(filas).toHaveCount(12);
      await expect(mes("2027-01").locator("[data-excel-resultado]")).toBeHidden();
      expect(await anual.innerText()).not.toContain("€");
      await activar(ojo);
      await expect(mes("2027-01").locator("[data-excel-resultado] strong")).toHaveText("0 €");
      await expect(mes("2027-03")).toContainText("Sin datos");
      await expect(mes("2027-04")).toContainText("Sin arrastre");
      await sinDesborde(page, width);

      // Un año ya leído no se vuelve a calcular. El importe manual se conserva en el mismo mes y caduca al cambiar.
      leidas = await lecturas();
      await activar(inicio);
      await expect(campo).toHaveValue("12,34");
      await activar(acceso);
      await expect(filas).toHaveCount(12);
      expect(await lecturas()).toBe(leidas);
      await activar(anual.locator('[data-excel-detalle="2027-02"]'));
      await expect(hoja.locator("[data-excel-volver]")).toBeFocused();
      await expect(campo).toHaveValue("");

      expect(await original(page)).toEqual(antes);
      await esperarLibroEstable(page);
      const metricas = ["medidor-utilidad", "finance-e18-local-health"];
      const escrituras = await escriturasDesde(page, marca);
      expect(escrituras.filter((e) => e.op !== "set" || !metricas.includes(e.clave)).map(({ op, clave }) => [op, clave]), describirEscrituras(escrituras)).toEqual([
        ["set", "ocultar-cifras"],
        ["remove", "ocultar-cifras"],
      ]);
    });
  });
}

for (const width of [390, 1440]) {
  test(`Control · Como en Excel: año natural, hueco, detalle, retorno y privacidad a ${width} px`, async ({ page }) => {
    test.setTimeout(150000);
    await instalarRegistroEscrituras(page);
    await preparar(page, width);
    await page.evaluate(() => {
      const plan = baseData.monthlyPlanning;
      plan.months = plan.months.filter(({ key }) => key !== "2027-03");
      for (const section of plan.sections) {
        for (const row of section.rows) {
          row.planned = plan.months.map(() => 0);
          // El ajuste guardado neutraliza las fórmulas de gasto variable y cuotas de la demo.
          for (const month of plan.months) seriesOverrides[overrideKeyForRow(row, month)] = { planned: 0 };
        }
      }
      customPlanningRows.length = 0;
      const partidas = [
        ["income", "2026-12", 125.25],
        ["income", "2027-01", 75.50],
        ["expense", "2026-12", 10],
        ["expense", "2027-01", 125.25],
        ["expense", "2027-02", 100],
        ["expense", "2027-04", 40],
      ];
      for (const [kind, monthKey, plannedValue] of partidas) {
        const sectionName = plan.sections.find((section) => section.kind === kind).name;
        customPlanningRows.push({ id: `f2-anual-${kind}-${monthKey}`, custom: true, kind, sectionName, label: "Partida anual sintética", monthKey, plannedValue });
      }
      saveWorkbookOverride();
      saveCustomPlanningRows();
      saveSeriesOverrides();
      refreshAllSectionsAfterDataChange();
    });
    await abrirControlEnMes(page, "2026-12");
    const control = panel(page);
    const comparar = control.locator("[data-control-meses]");
    const ventana = comparar.locator('[data-control-meses-ventana="6"]');
    const partidas = comparar.getByRole("button", { name: "Por partidas", exact: true });
    await ventana.click();
    await partidas.click();
    await expect(comparar.locator("caption")).toContainText("Por partidas");
    await esperarLibroEstable(page);
    const marca = await marcaEscrituras(page);
    const antes = await original(page);
    const hoja = control.locator("[data-excel-mes]");
    const entrada = hoja.locator(":scope > summary");
    const acceso = hoja.locator("[data-excel-anual]");
    const ano = hoja.locator("[data-excel-ano]");
    const filas = hoja.locator("[data-excel-fila]");
    const mes = (clave) => hoja.locator(`[data-excel-fila="${clave}"]`);
    const detalleFebrero = hoja.locator('[data-excel-detalle="2027-02"]');
    const volver = hoja.locator("[data-excel-volver]");
    const ojo = page.locator("#ocultarCifrasToggle");

    await entrada.press("Enter");
    await acceso.press("Enter");
    await expect(ano).toHaveValue("2026");
    await expect(filas).toHaveCount(12);
    await expect(mes("2026-06")).toContainText("Sin datos");
    await expect(ano).toBeFocused();
    await ano.press("ArrowDown");
    await expect(ano).toHaveValue("2027");
    await expect(ano).toBeFocused();
    const claves = Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, "0")}`);
    await expect.poll(() => filas.evaluateAll((elementos) => elementos.map((el) => el.dataset.excelFila))).toEqual(claves);
    await expect(control.locator("[data-control-mes]")).toHaveValue("2026-12");

    // Enero usa los ingresos de diciembre y da cero. Marzo falta y abril carece de arrastre.
    await expect(mes("2027-01").locator("[data-excel-origen]")).toContainText("diciembre 2026");
    await expect(mes("2027-01").locator("[data-excel-resultado] strong")).toHaveText("0 €");
    await expect(mes("2027-02").locator("[data-excel-origen]")).toContainText("enero 2027");
    for (const [campo, importe] of [["resultado", -2450], ["maximo", -3450], ["minimo", -11000]]) {
      const cifra = mes("2027-02").locator(`[data-excel-${campo}] strong`);
      expect(await centimos(cifra)).toBe(importe);
    }
    await expect(mes("2027-03")).toContainText("Sin datos");
    await expect(mes("2027-03").locator("[data-excel-detalle]")).toHaveCount(0);
    await expect(mes("2027-04")).toContainText("Sin arrastre");
    await expect(mes("2027-04").locator("[data-excel-resultado], [data-excel-detalle]")).toHaveCount(0);
    await sinDesborde(page, width);

    await detalleFebrero.press("Enter");
    await expect(volver).toBeFocused();
    await expect(hoja.getByRole("heading", { name: "Resultado · febrero 2027", exact: true })).toBeVisible();
    expect(await centimos(hoja.locator(".excel-hoja dd").nth(2))).toBe(-2450);
    await expect(volver).toHaveText("Volver al año 2027");
    await volver.press("Enter");
    await expect(ano).toHaveValue("2027");
    await expect(detalleFebrero).toBeFocused();
    await expect(comparar.getByRole("heading", { name: /Comparar meses/ })).toBeVisible();
    await expect(ventana).toHaveAttribute("aria-pressed", "true");
    await expect(partidas).toHaveAttribute("aria-pressed", "true");
    await expect(comparar.locator("caption")).toContainText("Por partidas");
    await sinDesborde(page, width);
    const axe = await new AxeBuilder({ page }).include(".excel-control").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

    await ojo.click();
    await expect(ojo).toHaveAttribute("aria-pressed", "true");
    await expect(ano).toBeVisible();
    await expect(ano).toHaveValue("2027");
    for (const campo of ["resultado", "maximo", "minimo"]) {
      const cifras = filas.locator(`[data-excel-${campo}]`).getByText(/\d\s*€/);
      await expect(cifras.filter({ visible: true })).toHaveCount(0);
    }
    await expect(mes("2027-03")).toContainText("Sin datos");
    await expect(mes("2027-04")).toContainText("Sin arrastre");
    await sinDesborde(page, width);

    expect(await original(page)).toEqual(antes);
    await esperarLibroEstable(page);
    const metricas = ["medidor-utilidad", "finance-e18-local-health"];
    const escrituras = await escriturasDesde(page, marca);
    expect(escrituras.filter(e => e.op !== "set" || !metricas.includes(e.clave)).map(({ op, clave }) => [op, clave]), describirEscrituras(escrituras)).toEqual([
      ["set", "ocultar-cifras"],
    ]);
  });
}

for (const width of [390, 1440]) {
  test(`Control · auditoría anual con ojo previo, importes largos y recuperación a ${width} px`, async ({ page }) => {
    test.setTimeout(180000);
    await preparar(page, width);
    await abrirControlEnMes(page);
    const ojo = page.locator("#ocultarCifrasToggle");
    await ojo.click();
    const hoja = panel(page).locator("[data-excel-mes]");
    await hoja.locator("summary").first().press("Enter");
    // Una fuente sintética permite simular la caída de un año sin tocar el plan guardado.
    await page.evaluate(() => {
      const leer = previsionControlPlanGuardado;
      previsionControlPlanGuardado = (mes) => {
        if (mes.key === "2028-01") throw new Error("Fallo sintético");
        if (mes.key === "2027-01") return { ingresos: 0, gastos: 123456789012.99, resultado: -123456789012.99 };
        return leer(mes);
      };
    });
    const abrir = hoja.locator("[data-excel-anual]");
    await abrir.press("Enter");
    const anual = hoja.locator(".excel-ano");
    const ano = anual.locator("select");
    const enero = anual.locator('[data-excel-fila="2027-01"]');
    await expect(enero.locator("[data-excel-resultado]")).toBeHidden();
    expect(await anual.innerText()).not.toContain("€");
    await ojo.click();
    await expect(enero.locator("[data-excel-resultado]")).toBeVisible();
    await expect(enero.locator("[data-excel-resultado] strong")).toHaveText(/^-.*[,]\d\d\s*€/);
    await sinDesborde(page, width);
    expect(await anual.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await ano.selectOption("2028");
    await expect(anual.getByRole("alert")).toHaveText("No se pudo leer el año. Vuelve al mes para intentarlo de nuevo o prueba otro año.");
    await expect(anual.locator("[data-excel-fila]")).toHaveCount(0);
    await ano.selectOption("2027");
    await expect(enero.locator("[data-excel-resultado]")).toBeVisible();
    await anual.locator("[data-excel-inicio]").press("Enter");
    await expect(abrir).toBeFocused();
    const campo = hoja.getByLabel(/Saldo al 1 de/);
    await campo.fill("12,34");
    await abrir.press("Enter");
    await anual.locator('[data-excel-detalle="2027-02"]').press("Enter");
    await expect(campo).toHaveValue("");
    await hoja.locator("[data-excel-volver]").press("Enter");
    await anual.locator("[data-excel-inicio]").press("Enter");
    await expect(campo).toHaveValue("");
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
  });
}
