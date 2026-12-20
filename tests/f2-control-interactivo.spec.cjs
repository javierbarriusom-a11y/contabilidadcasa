const path = require("node:path");
const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// F2 · prototipo interactivo de «Control financiero» (alcance de Codex del 20/12; docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md, §7).
// Datos SINTÉTICOS: una sección «Gastos sintéticos F2» con dos partidas en enero de 2027 (mes abierto; el reloj, el 10/12/2026). La A tiene
// un real de 0 € y la B no tiene registro. Recorrido: cero frente a guion y «registrado parcial · 1 de 2 partidas»; ir a Plan · Mes desde
// Control, dejar un borrador en el previsto de B y registrar su real (en Plan · Mes no se registran reales: se anota como lo haría
// Registrar, con saveExpenseActuals); «Volver a Control financiero» → mismo mes, foco en el botón de origen, 2 de 2 y el borrador
// marcado; recarga → mismo mes; cifras ocultas; teclado; sin desborde a 390 y 1440 px; sin errores; axe sin violaciones.
// Las capturas se guardan en docs/rediseno/f2-capturas/ solo con F2_CAPTURAS=1 (el CI no escribe en el repositorio).
const HOY = new Date(2026, 11, 10, 9, 0, 0);
const MES = "2027-01";
const SECCION = "Gastos sintéticos F2";

async function preparar(page, width, query = "") {
  await page.clock.install({ time: HOY });
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/index.html${query}#home`);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof customPlanningRows !== "undefined" && typeof saveWorkbookOverride === "function");
  await page.evaluate(({ mes, seccion }) => {
    baseData.monthlyPlanning.sections.push({ name: seccion, kind: "expense", rows: [] });
    saveWorkbookOverride();
    customPlanningRows.push({ id: "f2-sintetica-a", custom: true, kind: "expense", sectionName: seccion, label: "Partida A sintética", monthKey: mes, plannedValue: 100 });
    customPlanningRows.push({ id: "f2-sintetica-b", custom: true, kind: "expense", sectionName: seccion, label: "Partida B sintética", monthKey: mes, plannedValue: 50 });
    saveCustomPlanningRows();
    expenseActuals[`f2-sintetica-a|${mes}`] = 0;
    saveExpenseActuals();
    refreshAllSectionsAfterDataChange();
  }, { mes: MES, seccion: SECCION });
}

const panel = (page) => page.locator("#control-cuentas .control-cuentas");
const grupo = (page) => panel(page).locator("details", { has: page.locator(`summary:has-text("${SECCION}")`) });
const fila = (page, nombre) => grupo(page).locator("div.control-fila", { hasText: nombre });

async function abrirControlEnMes(page) {
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
  await expect(panel(page)).toContainText("Seguimiento mensual");
  await panel(page).locator("select[data-control-mes]").selectOption(MES);
  await expect(page.locator("#controlEstado")).toHaveText("Mostrando enero 2027.");
  await grupo(page).locator("summary").click();
}

async function sinDesborde(page, width) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

for (const width of [390, 1440]) {
  test(`F2 · Control interactivo: cero frente a guion, retorno desde Plan · Mes, borrador, recarga, cifras ocultas y teclado a ${width} px`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await preparar(page, width);
    await abrirControlEnMes(page);

    // Cero real frente a ausencia, y cobertura parcial rotulada (sin presentar la diferencia como ahorro).
    const cabecera = grupo(page).locator("summary");
    await expect(cabecera).toContainText("registrado parcial · 1 de 2 partidas");
    await expect(cabecera.locator("span").nth(1)).toHaveText(/^-150\s€$/);
    await expect(cabecera.locator("span").nth(2)).toHaveText(/^0\s€$/);
    await expect(fila(page, "Partida A sintética").locator("span").nth(2)).toHaveText(/^0\s€$/);
    await expect(fila(page, "Partida B sintética").locator("span").nth(2)).toHaveText("—");
    await expect(panel(page)).not.toContainText(/ahorro de|ahorras/i);
    await expect(panel(page).locator("[data-control-mes-estado]")).toHaveText("Mes abierto: el previsto se puede editar · Cierre sin firmar");
    await expect(panel(page)).toContainText(/Próximos movimientos del plan · próximos \d+ días/);
    await sinDesborde(page, width);

    // A Plan · Mes desde Control: el mismo mes y «Volver a Control financiero».
    const origen = panel(page).locator("[data-control-editar]");
    await expect(origen).toHaveAttribute("data-control-editar", MES);
    await origen.click();
    await expect(page).toHaveURL(new RegExp(`#plan\\?desde=control-cuentas&mes=${MES}$`));
    await expect(page.locator("#planMesMonth")).toHaveValue(MES);
    const volver = page.locator("#controlVolver [data-control-volver]");
    await expect(volver).toBeVisible();
    await expect(volver).toHaveText("‹ Volver a Control financiero · enero 2027");
    expect(Math.round((await volver.boundingBox()).height)).toBeGreaterThanOrEqual(44); // redondeo subpíxel
    await sinDesborde(page, width);

    // Un borrador en el previsto de B (el editor de siempre) y su real anotado.
    const previstoB = page.locator('input[aria-label="Previsto de Partida B sintética"]');
    await previstoB.fill("60");
    await previstoB.press("Tab");
    await page.evaluate((mes) => { expenseActuals[`f2-sintetica-b|${mes}`] = 45; saveExpenseActuals(); }, MES);

    // Volver: mismo mes, recalculado, foco en el botón de origen y anuncio breve.
    await volver.click();
    await expect(page).toHaveURL(new RegExp(`#control-cuentas\\?mes=${MES}$`));
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
    await expect(panel(page).locator("[data-control-editar]")).toBeFocused();
    await expect(page.locator("#controlEstado")).toHaveText("Mostrando enero 2027, recalculado con lo editado en Plan · Mes.");
    await grupo(page).locator("summary").click();
    await expect(cabecera).toContainText("2 de 2 partidas con dato real");
    await expect(cabecera).not.toContainText("registrado parcial");
    await expect(cabecera).toContainText("incluye 1 borrador");
    await expect(fila(page, "Partida B sintética")).toContainText(/-60\s€/);
    await expect(fila(page, "Partida B sintética")).toContainText(/borrador · guardado -50\s€/);
    await expect(fila(page, "Partida B sintética").locator("span").nth(2)).toHaveText(/^-45\s€$/);
    await expect(fila(page, "Partida A sintética").locator("span").nth(2)).toHaveText(/^0\s€$/);
    await expect(page.locator("#control-cuentas article")).not.toHaveAttribute("aria-live", /.*/);

    // Atrás vuelve a Plan · Mes con su «Volver».
    await page.goBack();
    await expect(page.locator("#controlVolver [data-control-volver]")).toBeVisible();
    await page.goForward();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);

    // Cifras ocultas: también las marcas nuevas.
    await page.locator("#ocultarCifrasToggle").click();
    await grupo(page).locator("summary").click();
    await expect(fila(page, "Partida B sintética")).toContainText("borrador · guardado ••• €");
    await expect(cabecera).not.toContainText(/\d\s€/);
    await expect(fila(page, "Partida B sintética")).not.toContainText(/\d\s€/);
    await page.locator("#ocultarCifrasToggle").click();

    // Teclado: el selector cambia de mes con las flechas, el foco se queda en él y el grupo se abre con Intro.
    const selector = panel(page).locator("select[data-control-mes]");
    await selector.focus();
    await page.keyboard.press("ArrowUp");
    await expect(selector).not.toHaveValue(MES);
    await expect(selector).toBeFocused();
    await expect(page.locator("#controlEstado")).toHaveText(/^Mostrando .+\.$/);
    await page.keyboard.press("ArrowDown");
    await expect(selector).toHaveValue(MES);
    await expect(selector).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`#control-cuentas\\?mes=${MES}$`));
    const summary = grupo(page).locator("summary");
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(grupo(page)).toHaveAttribute("open", "");

    // Recarga: el mismo mes (va en la URL); el borrador era de la sesión y el real persiste.
    await page.reload();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
    await grupo(page).locator("summary").click();
    await expect(cabecera).toContainText("2 de 2 partidas con dato real");
    await sinDesborde(page, width);
    expect(errores).toEqual([]);
  });

  test(`F2 · Control sin violaciones de axe a ${width} px (y el «Volver» de Plan · Mes)`, async ({ page }) => {
    test.setTimeout(120000);
    await preparar(page, width);
    await abrirControlEnMes(page);
    const control = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(control.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await panel(page).locator("[data-control-editar]").click();
    await expect(page.locator("#controlVolver [data-control-volver]")).toBeVisible();
    const volver = await new AxeBuilder({ page }).include("#controlVolver").analyze();
    expect(volver.violations.map((v) => v.id)).toEqual([]);
  });
}

test("F2 · recarga en Plan · Mes con el enlace de Control: sigue el «Volver» y lleva al mes de la URL", async ({ page }) => {
  test.setTimeout(120000);
  await preparar(page, 1280);
  await page.goto(`/index.html#plan?desde=control-cuentas&mes=${MES}`);
  const volver = page.locator("#controlVolver [data-control-volver]");
  await expect(volver).toBeVisible();
  await volver.click();
  await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
  await expect(panel(page).locator("[data-control-editar]")).toBeFocused();
  // Sin el enlace, Plan no enseña el «Volver».
  await page.evaluate(() => { history.pushState(null, "", "#plan"); setActiveView("plan"); });
  await expect(page.locator("#controlVolver")).toBeHidden();
});

test("F2 · estado del mes en Control: un mes pasado sale «· cerrado» y el estado separa candado y firma", async ({ page }) => {
  test.setTimeout(90000);
  await preparar(page, 1280);
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas"); });
  const selector = panel(page).locator("select[data-control-mes]");
  const pasado = await selector.locator("option").evaluateAll((os) => os.map((o) => ({ v: o.value, t: o.textContent })).find((o) => o.v < "2026-11"));
  expect(pasado.t).toMatch(/ · cerrado/);
  await selector.selectOption(pasado.v);
  await expect(panel(page).locator("[data-control-mes-estado]")).toHaveText(/^Mes cerrado: el previsto está bloqueado \(candado\) · Cierre (sin firmar|firmado)$/);
});

for (const [tema, query] of [["v2", "?tema=v2"], ["clásico", "?tema=clasico"]]) {
  test(`F2 · Control con el tema ${tema}: mismas marcas y el mismo retorno`, async ({ page }) => {
    test.setTimeout(120000);
    await preparar(page, 1280, query);
    await abrirControlEnMes(page);
    await expect(grupo(page).locator("summary")).toContainText("registrado parcial · 1 de 2 partidas");
    await panel(page).locator("[data-control-editar]").click();
    await expect(page.locator("#planMesMonth")).toHaveValue(MES);
    await page.locator("#controlVolver [data-control-volver]").click();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
    await expect(panel(page).locator("[data-control-editar]")).toBeFocused();
  });
}

test.describe("F2 · capturas de Control (Tabler)", () => {
  test.use({ deviceScaleFactor: 2 });
  for (const width of [390, 1440]) {
    test(`captura a ${width} px`, async ({ page }, testInfo) => {
      test.setTimeout(120000);
      await preparar(page, width);
      await abrirControlEnMes(page);
      await page.evaluate((mes) => { visualDraftCells[`expense|f2-sintetica-b|${mes}|planned`] = { rowKey: "expense|f2-sintetica-b", monthKey: mes, mode: "planned", value: 60, oldValue: 50 }; }, MES);
      await page.evaluate(() => { history.pushState(null, "", "#home"); setActiveView("home"); history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas"); });
      await grupo(page).locator("summary").click();
      await expect(grupo(page).locator("summary")).toContainText("incluye 1 borrador");
      const destino = process.env.F2_CAPTURAS === "1"
        ? path.join(__dirname, "..", "docs", "rediseno", "f2-capturas", `control-${width}.png`)
        : testInfo.outputPath(`control-${width}.png`);
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
      await page.screenshot({ path: destino, fullPage: true });
    });
  }
});
