const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// Comparar meses en Control financiero (20/12/2026; views/control-meses.js; docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md §9). Datos SINTÉTICOS sobre la demo
// pública: el reloj el 10/12/2026 (al arrancar se congela el original de enero de 2027; diciembre, en curso, queda «Sin referencia»). Una sección
// sintética con una partida en noviembre (con su real) y otra en enero. Recorrido a 390 y 1440 px: tres columnas que cruzan el año, paridad con el bloque
// de un mes, teclado (Tab hasta las cabeceras, Intro cambia el mes y el foco va al resumen), axe, desplazamiento DENTRO de la tabla sin desbordar la
// página, letra ≥ 13 px, dianas ≥ 44 px, cifras ocultas y ninguna escritura en el almacenamiento.
const HOY = new Date(2026, 11, 10, 9, 0, 0);
const SECCION = "Gastos sintéticos comparar";

const panel = (page) => page.locator("#control-cuentas .control-cuentas");
const comparar = (page) => panel(page).locator("[data-control-meses]");
const celdas = (page, fila) => comparar(page).locator(`tr[data-control-meses-fila="${fila}"] td`);
/** El valor de una celda o de una cifra del bloque, sin su nota. */
const cifra = (loc) => loc.evaluate((el) => (el.firstChild?.textContent || "").replace(/\s/g, " "));

async function preparar(page, width) {
  await page.clock.install({ time: HOY });
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/index.html#home");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof customPlanningRows !== "undefined" && typeof saveWorkbookOverride === "function" && Boolean(globalThis.FinanceControlMeses));
  await expect.poll(() => page.evaluate(() => Boolean(JSON.parse(localStorage.getItem(storageKey("control-referencia-original")) || "{}").meses?.["2027-01"])), { timeout: 20000 }).toBe(true);
  await page.evaluate((seccion) => {
    baseData.monthlyPlanning.sections.push({ name: seccion, kind: "expense", rows: [] });
    saveWorkbookOverride();
    customPlanningRows.push({ id: "cm-nov", custom: true, kind: "expense", sectionName: seccion, label: "Partida noviembre sintética", monthKey: "2026-11", plannedValue: 120 });
    customPlanningRows.push({ id: "cm-ene", custom: true, kind: "expense", sectionName: seccion, label: "Partida enero sintética", monthKey: "2027-01", plannedValue: 80 });
    saveCustomPlanningRows();
    expenseActuals["cm-nov|2026-11"] = 110.25;
    saveExpenseActuals();
    refreshAllSectionsAfterDataChange();
  }, SECCION);
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
  await expect(panel(page)).toContainText("Seguimiento mensual");
  await panel(page).locator("select[data-control-mes]").selectOption("2027-01");
  await expect(comparar(page).locator("h4")).toHaveText("Comparar meses · noviembre 2026 a enero 2027");
}

for (const width of [390, 1440]) {
  test(`Comparar meses: tres meses que cruzan el año, paridad, teclado, foco, desplazamiento interno, cifras ocultas y sin escrituras, a ${width} px`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await preparar(page, width);

    // Debajo del seguimiento mensual, con el mes elegido a la derecha y los dos anteriores (orden cronológico, el año en cada cabecera).
    const orden = await panel(page).evaluate((el) => {
      const matriz = el.querySelector("[data-control-matriz]");
      const tabla = el.querySelector("[data-control-meses]");
      return Boolean(matriz.compareDocumentPosition(tabla) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(orden).toBe(true);
    const cabeceras = comparar(page).locator("thead button[data-control-comparar-mes]");
    await expect(cabeceras).toHaveText(["noviembre 2026", "diciembre 2026", "enero 2027"]);
    await expect(comparar(page).locator("thead th[data-elegido] button")).toHaveAttribute("aria-current", "true");
    await expect(comparar(page).locator("caption")).toHaveText("Previsión vigente, real y original de noviembre 2026 a enero 2027");

    // Paridad al céntimo con el bloque de un mes (columna de enero).
    const bloque = (id, k) => panel(page).locator(`[data-control-ref="${id}"] [data-control-ref-valor="${k}"]`);
    for (const [fila, id, k] of [["resultado-original", "original", "resultado"], ["maximo-original", "original", "maximo"], ["minimo-original", "original", "minimo"],
      ["resultado-vigente", "vigente", "resultado"], ["maximo-vigente", "vigente", "maximo"], ["minimo-vigente", "vigente", "minimo"],
      ["resultado-real", "real", "resultado"], ["resultado-desviacion", "desviacion", "resultado"], ["maximo-desviacion", "desviacion", "maximo"], ["minimo-desviacion", "desviacion", "minimo"]]) {
      expect(await cifra(celdas(page, fila).nth(2)), fila).toBe(await cifra(bloque(id, k)));
    }
    // Diciembre (en curso) sin referencia; noviembre con su real (110,25 €), con el signo del gasto una sola vez.
    await expect(celdas(page, "resultado-original").nth(1)).toHaveText("—Sin referencia");
    expect(await cifra(celdas(page, "gastos-real").nth(0))).toMatch(/^-\d[\d.]*(,\d+)? €$/);
    await expect(celdas(page, "gastos-real").nth(0)).toContainText("1 de");
    await expect(celdas(page, "resultado-variacion").nth(0)).toHaveText("—sin mes anterior con datos");
    await expect(celdas(page, "resultado-variacion").nth(2)).toContainText("previsión vigente en los dos meses");

    // Letra ≥ 13 px en toda la tabla y dianas ≥ 44 px en las cabeceras.
    const menor = await comparar(page).locator("table").evaluate((el) => Math.min(...[...el.querySelectorAll("*")].map((n) => parseFloat(getComputedStyle(n).fontSize))));
    expect(menor).toBeGreaterThanOrEqual(13);
    for (const caja of await cabeceras.evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height))) expect(Math.round(caja)).toBeGreaterThanOrEqual(44);
    // Desplazamiento DENTRO de la tabla (a 390, la tabla es más ancha que su caja) y la página no desborda; la primera columna queda fija.
    const caja = comparar(page).locator(".control-meses-scroll");
    const medidas = await caja.evaluate((el) => ({ scroll: el.scrollWidth, visible: el.clientWidth, overflow: getComputedStyle(el).overflowX }));
    expect(medidas.overflow).toBe("auto");
    if (width === 390) {
      expect(medidas.scroll).toBeGreaterThan(medidas.visible);
      await caja.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      expect(await caja.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      const fija = await comparar(page).locator('tr[data-control-meses-fila="resultado-real"] th').evaluate((th) => ({ pos: getComputedStyle(th).position, left: th.getBoundingClientRect().left - th.closest(".control-meses-scroll").getBoundingClientRect().left }));
      expect(fija.pos).toBe("sticky");
      expect(Math.abs(fija.left)).toBeLessThanOrEqual(2);
      await caja.evaluate((el) => { el.scrollLeft = 0; });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // Nada se escribe al comparar ni al cambiar de mes desde las cabeceras.
    const foto = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
    const antes = await foto();

    // Teclado: Tab desde el selector hasta la cabecera de diciembre; Intro cambia el mes y el foco va al resumen del bloque de un mes.
    await panel(page).locator("select[data-control-mes]").focus();
    for (let i = 0; i < 80; i += 1) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => document.activeElement?.dataset?.controlCompararMes === "2026-12")) break;
    }
    expect(await page.evaluate(() => document.activeElement?.dataset?.controlCompararMes)).toBe("2026-12");
    await page.keyboard.press("Enter");
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2026-12");
    await expect(page.locator("#controlRefTitulo")).toBeFocused();
    await expect(page.locator("#controlRefTitulo")).toContainText("diciembre 2026");
    await expect(page.locator("#controlEstado")).toHaveText("Mostrando diciembre 2026.");
    await expect(comparar(page).locator("thead button[data-control-comparar-mes]")).toHaveText(["octubre 2026", "noviembre 2026", "diciembre 2026"]);
    // Con el ratón, de vuelta a enero desde la tabla repintada… y otra vez desde el selector: la tabla sigue al selector.
    await panel(page).locator("select[data-control-mes]").selectOption("2027-01");
    await expect(comparar(page).locator("thead th[data-elegido] button")).toHaveText("enero 2027");
    await comparar(page).locator('button[data-control-comparar-mes="2026-11"]').click();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2026-11");
    await expect(page.locator("#controlRefTitulo")).toBeFocused();
    expect(await foto()).toBe(antes);

    // Cifras ocultas: ningún importe en la tabla.
    await panel(page).locator("select[data-control-mes]").selectOption("2027-01");
    await page.locator("#ocultarCifrasToggle").click();
    await expect(comparar(page)).not.toContainText(/\d\s?€/);
    await expect(celdas(page, "resultado-vigente").nth(2)).toContainText("••• €");
    await page.locator("#ocultarCifrasToggle").click();
    await expect(celdas(page, "resultado-vigente").nth(2)).not.toContainText("•••");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errores).toEqual([]);
  });

  test(`Comparar meses sin violaciones de axe a ${width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await preparar(page, width);
    const con = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(con.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    // Con una columna «Sin datos» (el primer mes del plan elegido): la tabla sigue siendo válida.
    const primero = await panel(page).locator("select[data-control-mes] option").first().getAttribute("value");
    await panel(page).locator("select[data-control-mes]").selectOption(primero);
    await expect(comparar(page).locator("thead th[data-sin-datos]")).toHaveCount(2);
    await expect(comparar(page).locator("thead th[data-sin-datos]").first()).toContainText("Sin datos");
    const sin = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(sin.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}
