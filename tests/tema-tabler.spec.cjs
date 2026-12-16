const { test, expect } = require("./helpers/navegador-resiliente.cjs");

async function inventario(page) {
  return page.locator("#primarySidebar, #hoyV2, #barraDestinosV2, #anadirFabV2").evaluateAll((roots) =>
    roots.flatMap((root) => [root, ...root.querySelectorAll("a, button, summary, input, select, [role=tab], [role=img]")])
      .filter((el) => el.getClientRects().length)
      .map((el) => [el.id, el.getAttribute("href"), el.getAttribute("aria-label"), el.getAttribute("role")]));
}

for (const width of [390, 1280, 1440]) {
  test(`Tabler conserva acciones, cierre mensual, áreas y destinos a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    const movil = width < 861;
    await page.setViewportSize({ width, height: movil ? 844 : 900 });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    const cifra = page.locator("#hoyV2 .hoy-v2-figure");
    await page.goto("/index.html?tema=v2#home");
    await expect(cifra).toBeVisible({ timeout: 15000 });
    const original = await inventario(page);
    const stats = page.locator("#hoyV2 .hoy-v2-stats");
    const desglose = await stats.textContent();
    const anterior = await page.locator("#homeBudgetGlance").textContent();
    expect(anterior).toContain("Disponible para gastar");
    await page.goto("/index.html?tema=tabler#home");
    await expect(cifra).toBeVisible({ timeout: 15000 });
    await expect(stats).toHaveText(desglose);
    await expect(page.locator("#homeBudgetGlance")).toHaveText(anterior);
    await expect(page.locator("html")).toHaveAttribute("data-tabler", "1");
    expect(await inventario(page)).toEqual(original);
    const abrir = page.locator(movil ? "#anadirFabV2" : "#anadirMenuV2");
    const boton = await abrir.boundingBox();
    expect(boton.width).toBeGreaterThanOrEqual(44);
    if (movil) {
      const ultimo = await page.locator("#barraDestinosV2 a").last().boundingBox();
      expect(ultimo.x + ultimo.width).toBeLessThanOrEqual(boton.x);
      expect(boton.y).toBeGreaterThanOrEqual(ultimo.y);
    } else {
      const lateral = await page.locator("#primarySidebar").boundingBox();
      expect(boton.x + boton.width).toBeLessThanOrEqual(lateral.width);
    }
    await abrir.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#anadirDialogo [data-anadir-opcion]")).toHaveCount(4);
    await page.keyboard.press("Escape");
    await expect(abrir).toBeFocused();
    if (movil) await page.locator("#mobileNavToggle").click();
    const contextos = page.locator("#familyContextSwitch button");
    await expect(contextos).toHaveCount(3);
    expect(await contextos.evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth))).toBe(true);
    for (const id of ["p1", "p2", "household"]) {
      const contexto = page.locator(`[data-family-context="${id}"]`);
      await contexto.click();
      await expect(contexto).toHaveAttribute("aria-pressed", "true");
    }
    await page.locator(".nav-v2-buscar").click();
    await expect(page.locator("#e17LauncherDialog")).toBeVisible();
    await page.keyboard.press("Escape");
    if (await page.locator("#primarySidebar.mobile-open").count()) await page.locator("#mobileNavToggle").click();
    for (const area of ["mes", "caja", "patrimonio", "seguimiento", "hoy"]) {
      const tab = page.locator("#hoyV2Tab-" + area);
      const rect = await tab.boundingBox();
      expect(rect.x + rect.width).toBeLessThanOrEqual(width);
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
    }
    await page.locator("[data-hoy-v2-expense]").first().click();
    await expect(page.locator("#homeQuickExpenseDialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator("#hoyV2 [data-hoy-v2-detail][aria-expanded]").click();
    await expect(page.locator("#homeKpis")).toBeVisible();
    await expect(page.locator("#homeBudgetGlance")).toBeVisible();
    await page.goto("/index.html#home");
    await expect(page.locator("html")).toHaveAttribute("data-tabler", "1");
    await page.goto("/index.html?tema=v2#home");
    await expect(page.locator("html")).not.toHaveAttribute("data-tabler", "1");
    expect(errores).toEqual([]);
  });
}

for (const width of [390, 1280]) {
  test(`Hasta cobrar cruza el año y Hoy identifica el saldo de partida a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
    const nota = page.locator("#hoyV2 .hoy-v2-provenance");
    const linea = page.locator("#hoyV2 .hoy-v2-chart-line");
    const cifra = page.locator("#hoyV2 .hoy-v2-figure");
    const ojo = page.locator("#ocultarCifrasToggle");
    await page.goto("/index.html?tema=v2#home");
    await expect(cifra).toHaveText("8.850 €", { timeout: 15000 });
    await expect(nota).not.toContainText("La curva parte");
    const puntos = await linea.getAttribute("points");

    await page.goto("/index.html?tema=tabler#home");
    await expect(cifra).toHaveText("7.555 €", { timeout: 15000 });
    await expect(linea).toHaveAttribute("points", puntos);
    await expect(page.locator("#hoyV2 .hoy-v2-sentence")).toContainText("7 de enero");
    await expect(page.locator("#hoyV2 .hoy-v2-stat-prevision")).toContainText("13.020 €");
    await page.locator("#hoyV2 [data-que-es=disponible]").click();
    await expect(page.locator("#hoyV2 .que-es-def")).toContainText("justo antes del próximo cobro");
    await expect(nota).toContainText("saldo estimado del 16 dic (10.350 €)");
    await ojo.click();
    await expect(nota).toContainText("••• €");
    await expect(cifra).toHaveText("••• €");
    await ojo.click();
    await expect(cifra).toHaveText("7.555 €");
    await page.evaluate(() => {
      state.balanceMode = "manual";
      state.balanceDate = isoLocalDate(new Date());
      renderHomeDashboard();
    });
    await expect(nota).toContainText("saldo declarado del 16 dic");
    await page.evaluate(() => {
      canonicalDailyEngineRuns.active.rows = [];
      renderHomeDashboard();
    });
    await expect(nota).not.toContainText("La curva parte");
    await expect(page.locator("#hoyV2 .hoy-v2-kicker")).toHaveText("Disponible para gastar");
    await expect(page.locator("#hoyV2 [data-hoy-v2-recalcular]")).toBeVisible();
  });

  test(`Previsión identifica la apertura del plan total y por cuentas a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
    const ojo = page.locator("#ocultarCifrasToggle");
    const origen = page.locator("[data-prevision-origen]");
    await page.goto("/index.html?tema=tabler#plan");
    await page.locator('[data-plan-tab="prevision"]').click();
    await expect(origen).toBeVisible({ timeout: 15000 });
    const [total, corriente, ahorro] = await page.evaluate(() => {
      const row = previsionV2Ultimo.puntos[0];
      return [money(row.openingTotal), money(row.openingChecking), money(row.openingSavings)];
    });
    await expect(origen).toContainText(`El plan parte de ${total} al inicio del 16 dic`);
    await page.locator('[data-prevision-v2-vista="cuentas"]').click();
    await expect(origen).toContainText(`${corriente} en la cuenta corriente y ${ahorro} en ahorro`);
    await expect(page.locator(".prev-v2-leyenda")).toBeVisible();
    await ojo.click();
    await expect(origen).toContainText("••• € en la cuenta corriente y ••• € en ahorro");
    await ojo.click();
    await page.goto("/index.html?tema=v2#plan");
    await page.locator('[data-plan-tab="prevision"]').click();
    await expect(page.locator("#planPrevisionV2 .ck-figure").first()).toBeVisible();
    await expect(origen).toHaveCount(0);
  });
}
