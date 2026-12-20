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

test("F2 · recarga en Plan · Mes con el enlace de Control: Plan · Mes abre el mes de la URL y «Volver» lleva a él", async ({ page }) => {
  test.setTimeout(120000);
  await preparar(page, 1280);
  // Una carga de verdad (no un cambio de hash en la misma página), con un mes distinto del que Plan · Mes abre por defecto.
  await page.goto(`/index.html#plan?desde=control-cuentas&mes=${MES}`);
  await page.reload();
  const volver = page.locator("#controlVolver [data-control-volver]");
  await expect(volver).toBeVisible();
  await expect(page.locator("#planMesMonth")).toHaveValue(MES);
  // Tras la llegada, la navegación de Plan sigue siendo la de siempre: cambiar de mes no se deshace.
  const otro = await page.locator("#planMesMonth option").evaluateAll((os, mes) => os.map((o) => o.value).find((v) => v !== mes), MES);
  await page.evaluate((v) => planV2GoToMonth(v), otro);
  await expect(page.locator("#planMesMonth")).toHaveValue(otro);
  await page.waitForTimeout(400);
  await expect(page.locator("#planMesMonth")).toHaveValue(otro);
  await volver.click();
  await expect(page).toHaveURL(new RegExp(`#control-cuentas\\?mes=${MES}$`));
  await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
  await expect(panel(page).locator("[data-control-editar]")).toBeFocused();
  // Sin el enlace, Plan no enseña el «Volver».
  await page.evaluate(() => { history.pushState(null, "", "#plan"); setActiveView("plan"); });
  await expect(page.locator("#controlVolver")).toBeHidden();
});

test("F2 · cada entrada del historial conserva su mes: A, editar, volver, elegir B y Atrás hasta la primera entrada → A", async ({ page }) => {
  test.setTimeout(120000);
  await preparar(page, 1280);
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
  const selector = panel(page).locator("select[data-control-mes]");
  await selector.selectOption(MES); // A
  await expect(page).toHaveURL(/#control-cuentas$/, { timeout: 5000 }); // ruta limpia
  await panel(page).locator("[data-control-editar]").click();
  await expect(page.locator("#planMesMonth")).toHaveValue(MES);
  await page.locator("#controlVolver [data-control-volver]").click();
  await expect(page).toHaveURL(new RegExp(`#control-cuentas\\?mes=${MES}$`));
  const b = "2027-02";
  await selector.selectOption(b); // B, en la entrada de «Volver»
  await expect(page).toHaveURL(new RegExp(`#control-cuentas\\?mes=${b}$`));
  await page.goBack(); // Plan · Mes
  await expect(page).toHaveURL(new RegExp(`#plan\\?desde=control-cuentas&mes=${MES}$`));
  await page.goBack(); // la primera entrada de Control, sin ?mes=
  await expect(page).toHaveURL(/#control-cuentas$/);
  await expect(selector).toHaveValue(MES);
  await page.reload(); // la entrada conserva su mes también al recargar
  await expect(selector).toHaveValue(MES);
  await page.goForward();
  await page.goForward();
  await expect(page).toHaveURL(new RegExp(`#control-cuentas\\?mes=${b}$`));
  await expect(selector).toHaveValue(b);
});

test("F2 · estado del mes: un mes firmado (cierre sintético) dice «· firmado» y «Cierre firmado»; uno solo cerrado, «sin firmar»", async ({ page }) => {
  test.setTimeout(90000);
  await preparar(page, 1280);
  await page.evaluate(() => {
    monthClosures = [{ id: "f2-cierre-sintetico", monthKey: "2026-10", status: "closed", closedAt: "2026-11-02T10:00:00.000Z", occurredAt: "2026-11-02T10:00:00.000Z", reason: "Cierre sintético F2", actuals: { income: {}, expense: {} } }];
    history.pushState(null, "", "#control-cuentas");
    setActiveView("control-cuentas");
  });
  const selector = panel(page).locator("select[data-control-mes]");
  await expect(selector.locator('option[value="2026-10"]')).toHaveText("octubre 2026 · cerrado · firmado");
  await expect(selector.locator('option[value="2026-09"]')).toHaveText("septiembre 2026 · cerrado");
  await expect(selector.locator(`option[value="${MES}"]`)).toHaveText("enero 2027");
  const estado = panel(page).locator("[data-control-mes-estado]");
  await selector.selectOption("2026-10");
  await expect(estado).toHaveText("Mes cerrado: el previsto está bloqueado (candado) · Cierre firmado");
  await selector.selectOption("2026-09");
  await expect(estado).toHaveText("Mes cerrado: el previsto está bloqueado (candado) · Cierre sin firmar");
});

test("F2 · flujo nativo de reales: el real de B anotado en Registrar › Reales del mes llega a Control al volver (2 de 2)", async ({ page }) => {
  test.setTimeout(150000);
  await preparar(page, 1280);
  await abrirControlEnMes(page);
  await expect(grupo(page).locator("summary")).toContainText("registrado parcial · 1 de 2 partidas");
  await panel(page).locator("[data-control-editar]").click();
  await expect(page.locator("#controlVolver [data-control-volver]")).toBeVisible();
  // Lo real se anota donde lo anota el hogar: Registrar › Reales del mes, en el campo «Real de …» de la partida.
  // (como lo hace el menú: una entrada nueva en el historial y la pantalla)
  await page.evaluate(() => { history.pushState(null, "", "#registrar"); setActiveView("registrar", { focus: true }); });
  await expect(page.locator("#registrar")).toBeVisible();
  await page.evaluate(() => setRegistrarTab("actuals"));
  await page.locator("#registrarActualsMonth").selectOption(MES);
  const real = page.locator('input[aria-label="Real de Partida B sintética"]');
  await expect(real).toBeVisible();
  await real.fill("45");
  await real.press("Tab");
  await expect.poll(() => page.evaluate((mes) => expenseActuals[`f2-sintetica-b|${mes}`], MES)).toBe(45);
  // Atrás hasta Plan · Mes y «Volver a Control financiero».
  await page.goBack();
  const volver = page.locator("#controlVolver [data-control-volver]");
  await expect(volver).toBeVisible();
  await volver.click();
  await expect(panel(page).locator("select[data-control-mes]")).toHaveValue(MES);
  await grupo(page).locator("summary").click();
  await expect(grupo(page).locator("summary")).toContainText("2 de 2 partidas con dato real");
  await expect(grupo(page).locator("summary")).not.toContainText("registrado parcial");
  await expect(fila(page, "Partida B sintética").locator("span").nth(2)).toHaveText(/^-45\s€$/);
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
      // Solo rótulos sintéticos en la captura: las cuentas y los próximos movimientos de la demo se renombran (solo en esta página).
      await page.evaluate(() => {
        const cuentas = balancePulseAccounts;
        window.balancePulseAccounts = () => cuentas().map((c, i) => ({ ...c, label: `Cuenta sintética ${i + 1}` }));
        const ocurrencias = globalThis.FinanceCanonicalOcurrencias;
        globalThis.FinanceCanonicalOcurrencias = { ...ocurrencias, build: (...args) => {
          const datos = ocurrencias.build(...args);
          return { ...datos, items: datos.items.map((item, i) => ({ ...item, label: `Movimiento sintético ${i + 1}` })) };
        } };
        history.pushState(null, "", "#home"); setActiveView("home"); history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas");
      });
      await expect(panel(page)).toContainText("Cuenta sintética 1");
      await grupo(page).locator("summary").click();
      await expect(grupo(page).locator("summary")).toContainText("incluye 1 borrador");
      const destino = process.env.F2_CAPTURAS === "1"
        ? path.join(__dirname, "..", "docs", "rediseno", "f2-capturas", `control-${width}.png`)
        : testInfo.outputPath(`control-${width}.png`);
      // Sin la cabecera, la barra de destinos, «Añadir» ni el enlace de saltar, que flotan sobre la pantalla al hacer la captura entera.
      await page.evaluate(() => {
        document.activeElement?.blur();
        const control = document.getElementById("control-cuentas");
        document.querySelectorAll("body *").forEach((el) => {
          if (control.contains(el) || el.contains(control)) return;
          const { position } = getComputedStyle(el);
          if (position === "fixed" || position === "sticky" || /Saltar al contenido/.test(el.textContent || "") && el.children.length === 0) el.style.visibility = "hidden";
        });
        window.scrollTo(0, 0);
      });
      // Recortada a la pantalla de Control (sin la cabecera ni el menú, que llevan cifras y nombres de la demo).
      const caja = await page.locator("#control-cuentas").evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; });
      await page.screenshot({ path: destino, fullPage: true, clip: caja });
      const texto = await page.locator("#control-cuentas").innerText();
      expect(texto).not.toMatch(/CaixaBank|Mediolanum|Persona [AB12]/);
    });
  }
});
