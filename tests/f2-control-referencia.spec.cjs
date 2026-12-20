const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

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
