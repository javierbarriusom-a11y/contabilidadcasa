const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// N145 (14/12/2026; para todos desde el 26/12) · del día elegido en el gráfico de Previsión a ese día en la Agenda. Con la demo.
// Abre la Agenda en ese día (con los filtros quitados) y deja el foco en él.
async function abrir(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await expect(page.locator('[data-plan-tab="prevision"]')).toBeVisible({ timeout: 15000 });
  await page.locator('[data-plan-tab="prevision"]').click();
  await expect(page.locator("#planPrevisionV2 .prev-v2-dia")).toBeVisible({ timeout: 15000 });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`el día del gráfico abre la Agenda en ese día, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await abrir(page, "/index.html#plan");
    const enlace = page.locator("#planPrevisionV2 [data-prevision-v2-dia-agenda]");
    await expect(enlace).toBeVisible();
    await expect(enlace).toHaveText("Qué lo causa, en la Agenda"); // el día elegido de salida es el punto más bajo

    // Con filtros puestos que lo esconderían: el enlace los quita.
    await page.locator('[data-plan-tab="agenda"]').click();
    const filtros = page.locator("#planPrevisionV2 [data-agenda-filtros]");
    if (!(await filtros.evaluate((d) => d.open))) await filtros.locator("summary").click();
    await page.locator('#planPrevisionV2 [data-prevision-v2-agenda-tipo="cobros"]').click();
    await page.locator('[data-plan-tab="prevision"]').click();
    const fecha = await enlace.getAttribute("data-prevision-v2-dia-agenda");
    await page.locator("#planPrevisionV2 [data-prevision-v2-dia-agenda]").click();
    await expect(page.locator('[data-plan-tab="agenda"]'), "salta a su pestaña").toHaveAttribute("aria-selected", "true");
    const destino = page.locator("#planPrevisionV2 [data-agenda-dia-resaltado], #planPrevisionV2 [data-agenda-dia-nada]").first();
    await expect(destino).toBeVisible();
    await expect(page.locator('#planPrevisionV2 [data-prevision-v2-agenda-tipo="todo"]')).toHaveAttribute("aria-pressed", "true");
    const resaltadas = page.locator("#planPrevisionV2 [data-agenda-dia-resaltado]");
    if (await resaltadas.count()) {
      await expect(resaltadas.first().locator(".prev-v2-agenda-linea")).toBeFocused();
      expect(await resaltadas.count()).toBeGreaterThan(0);
    } else {
      await expect(page.locator("#planPrevisionV2 [data-agenda-dia-nada]")).toContainText(/Nada previsto con día fijo|no hay cobros ni pagos con día fijo/);
    }
    // Un día de más adelante, sin nada fijo o con algo: siempre queda una línea señalada (el día, o lo último de antes) con el foco en ella.
    await page.locator('[data-plan-tab="prevision"]').click();
    await page.evaluate(() => { const p = previsionV2Ultimo.puntos; previsionV2Dia = { date: p[Math.min(p.length - 1, 20)].date, fijado: true }; previsionV2PintaDia(); });
    await page.locator("#planPrevisionV2 [data-prevision-v2-dia-agenda]").click();
    // Según el día de hoy en la demo, ese día puede no tener nada fijo ni nada antes en la ventana: entonces la Agenda lo dice en vez de señalar una línea.
    const senaladas = page.locator("#planPrevisionV2 [data-agenda-dia-resaltado]");
    await expect(senaladas.or(page.locator("#planPrevisionV2 [data-agenda-dia-nada]")).first()).toBeVisible();
    if (await senaladas.count()) {
      await expect(senaladas.first()).toContainText("el día del gráfico");
      await expect(senaladas.first().locator(".prev-v2-agenda-linea")).toBeFocused();
    }
    expect(fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar en horizontal").toBe(true);
    expect(errores).toEqual([]);
  });
}

test("un día a más de 12 meses no ofrece el salto: la Agenda no llega", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page, "/index.html#plan");
  await page.getByRole("button", { name: /Hasta 20/ }).first().click();
  await page.evaluate(() => { const p = previsionV2Ultimo.puntos; previsionV2Dia = { date: p[p.length - 1].date, fijado: true }; previsionV2PintaDia(); });
  await expect(page.locator("#planPrevisionV2 .prev-v2-dia")).toBeVisible();
  await expect(page.locator("#planPrevisionV2 [data-prevision-v2-dia-agenda]")).toHaveCount(0);
});
