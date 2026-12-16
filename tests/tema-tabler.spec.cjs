const { test, expect } = require("./helpers/navegador-resiliente.cjs");

async function inventario(page) {
  return page.locator("#primarySidebar, #hoyV2, #barraDestinosV2, #anadirFabV2").evaluateAll((roots) =>
    roots.flatMap((root) => [root, ...root.querySelectorAll("a, button, summary, input, select, [role=tab], [role=img]")])
      .filter((el) => el.getClientRects().length)
      .map((el) => [el.id, el.getAttribute("href"), el.getAttribute("aria-label"), el.getAttribute("role")]));
}

for (const width of [390, 1280, 1440]) {
  test(`Tabler conserva acciones, cifras, áreas y destinos a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    const movil = width < 861;
    await page.setViewportSize({ width, height: movil ? 844 : 900 });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    const cifra = page.locator("#hoyV2 .hoy-v2-figure");
    await page.goto("/index.html?tema=v2#home");
    await expect(cifra).toBeVisible({ timeout: 15000 });
    const original = await inventario(page);
    const importe = await cifra.innerText();
    await page.goto("/index.html?tema=tabler#home");
    await expect(cifra).toHaveText(importe, { timeout: 15000 });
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
    await page.goto("/index.html#home");
    await expect(page.locator("html")).toHaveAttribute("data-tabler", "1");
    await page.goto("/index.html?tema=v2#home");
    await expect(page.locator("html")).not.toHaveAttribute("data-tabler", "1");
    expect(errores).toEqual([]);
  });
}
