const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const AxeBuilder = require("@axe-core/playwright").default;

// 25/12/2026, petición del hogar («¿dónde está la agenda? No la veo»): la Agenda deja de ser un tramo de Previsión y pasa a pestaña propia de Plan, con acceso desde Hoy.
// Sigue siendo la misma Agenda y la misma cola «Fechas por confirmar». Con la demo.
const tab = (page, id) => page.locator(`[data-plan-tab="${id}"]`);
const agenda = (page) => page.locator("#planPrevisionV2 .prev-v2-agenda");

async function abrir(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  const movil = viewport.width < 641;
  test(`de Hoy a la Agenda en un toque, con la lista en la primera pantalla y cada cosa en su pestaña, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(90000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize(viewport);
    await abrir(page, "/index.html#home");
    const ver = page.locator("#hoyV2 [data-plan-agenda-ver]");
    await expect(ver).toHaveText(/Ver la agenda/, { timeout: 15000 });
    await expect(page.locator("#hoyV2").getByRole("link", { name: /Me lo puedo permitir/ }).or(page.locator("#hoyV2").getByRole("button", { name: /Me lo puedo permitir/ })).first(), "el acceso de siempre sigue").toBeVisible();
    expect((await ver.boundingBox()).height, "diana").toBeGreaterThanOrEqual(movil ? 43.9 : 31.9);
    await ver.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#plan$/);
    await expect(tab(page, "agenda")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#prevV2AgendaTitulo")).toBeFocused();
    await expect(agenda(page).locator(".prev-v2-agenda-linea").first(), "el primer movimiento, sin bajar").toBeInViewport();
    await expect(page.locator("#planPrevisionV2 [data-cola-fechas]")).toBeVisible();
    await expect(page.locator("#planPrevisionV2 .prev-v2-dia"), "el gráfico no está en la Agenda").toBeHidden();
    // Una sola pestaña marcada, y en el móvil no pasan de dos filas.
    await expect(page.locator('#planTabs [aria-selected="true"]')).toHaveCount(1);
    await expect(page.locator('#planTabs [aria-current="true"]')).toHaveText("Agenda");
    const filas = await page.locator("#planTabs button:visible, #planTabs a:visible").evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size);
    expect(filas).toBeLessThanOrEqual(movil ? 2 : 1);
    // Los filtros: en el móvil, plegados; un filtro puesto se anuncia.
    const filtros = agenda(page).locator("[data-agenda-filtros]");
    expect(await filtros.evaluate((d) => d.open)).toBe(!movil);
    if (movil) await filtros.locator("summary").click();
    await agenda(page).locator('[data-prevision-v2-agenda-tipo="pagos"]').click();
    expect(await filtros.evaluate((d) => d.open), "al filtrar, siguen abiertos").toBe(true);
    await expect(filtros.locator("summary")).toContainText("con filtro");
    await agenda(page).locator('[data-prevision-v2-agenda-tipo="todo"]').click();
    const { violations } = await new AxeBuilder({ page }).include("#plan").exclude("#planTabs").analyze(); // las pestañas llevan «aria-selected» desde siempre y muchas reglas dependen de él; lo que se anuncia es «aria-current»
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

    // Previsión: el gráfico y el enlace, sin la lista.
    await tab(page, "prevision").click();
    await expect(page.locator("#planPrevisionV2 .prev-v2-dia")).toBeVisible();
    await expect(agenda(page)).toBeHidden();
    await expect(page.locator("#planPrevisionV2 [data-cola-fechas]")).toBeHidden();
    await expect(page.locator("#planPrevisionV2 .prev-v2-viene"), "«Lo que viene» sigue en Previsión").toHaveCount(1);
    await page.locator("#planPrevisionV2 [data-plan-agenda-ver]").click();
    await expect(tab(page, "agenda")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#prevV2AgendaTitulo")).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(errores).toEqual([]);
  });
}

test("de un movimiento al gráfico y vuelta: cada salto cambia de pestaña", async ({ page }) => {
  await abrir(page, "/index.html?v3=1#plan");
  await tab(page, "agenda").click();
  await agenda(page).locator(".prev-v2-agenda-linea").first().click();
  await agenda(page).getByRole("button", { name: "Ver ese día en el gráfico" }).first().click();
  await expect(tab(page, "prevision")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#planPrevisionV2 .prev-v2-dia")).toBeVisible();
  await page.locator("#planPrevisionV2 [data-prevision-v2-dia-agenda]").click();
  await expect(tab(page, "agenda")).toHaveAttribute("aria-selected", "true");
});

test("en el móvil, una búsqueda plegada se anuncia y quitarla no pierde el foco; el resumen lo conserva al repintar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page, "/index.html#plan");
  await tab(page, "agenda").click();
  const resumen = agenda(page).locator("[data-agenda-filtros] > summary");
  await resumen.click();
  await page.locator("#prevV2AgendaBusca").fill("zzzz");
  await expect(resumen).toHaveText("Filtrar y buscar · con filtro");
  await resumen.click();
  await agenda(page).locator("[data-prevision-v2-agenda-limpiar]").click();
  await expect(resumen).toHaveText("Filtrar y buscar");
  await expect(resumen).toBeFocused();
  await page.evaluate(() => refreshAllSectionsAfterDataChange());
  await expect(resumen).toBeFocused();
});

test("con la Agenda en segundo plano, devolver el foco a su línea lo deja en la pestaña abierta", async ({ page }) => {
  await abrir(page, "/index.html#plan");
  await tab(page, "agenda").click();
  await expect(agenda(page).locator(".prev-v2-agenda-linea").first()).toBeVisible();
  await tab(page, "prevision").click();
  await page.evaluate(() => agendaRegistrarEnfocar("no-existe"));
  await expect(tab(page, "prevision")).toBeFocused();
});

test("el medidor cuenta la Agenda y Previsión por separado, también al pasar de una a otra", async ({ page }) => {
  await abrir(page, "/index.html#plan");
  const cuentas = () => page.evaluate(() => {
    const meses = Object.values(FinanceMedidor.leer().meses || {});
    const de = (id) => meses.map((m) => m[id]).filter(Boolean)[0] || {};
    return [de("agenda").vistas || 0, de("agenda").acciones || 0, de("prevision-v2").vistas || 0];
  });
  await expect(page.locator('[data-plan-panel="mes"]')).toBeVisible();
  expect(await cuentas()).toEqual([0, 0, 0]);
  await tab(page, "agenda").click();
  await expect.poll(cuentas).toEqual([1, 0, 0]);
  await agenda(page).locator(".prev-v2-agenda-linea").first().click();
  await expect.poll(cuentas).toEqual([1, 1, 0]);
  await tab(page, "prevision").click();
  await expect.poll(cuentas, { message: "la visita a Previsión no se pierde aunque se venga de la Agenda" }).toEqual([1, 1, 1]);
  // Un enlace de dentro de la Agenda es de la Agenda, aunque lo atienda el mismo código que los de Previsión.
  await tab(page, "agenda").click();
  await page.locator("[data-cola-fechas] > summary").click();
  await expect.poll(cuentas).toEqual([1, 2, 1]);
  const enPrevision = () => page.evaluate(() => Object.values(FinanceMedidor.leer().meses || {}).map((m) => m["prevision-v2"]?.acciones || 0)[0]);
  await page.locator("[data-cola-fechas]").getByRole("button", { name: "Ver todos los días en Plan › Partidas" }).click();
  await expect(page).toHaveURL(/#planificacion-partidas$/);
  await expect.poll(cuentas).toEqual([1, 3, 1]);
  expect(await enPrevision()).toBe(0);
});

test("sin plan todavía, la Agenda lo dice en vez de quedarse en blanco", async ({ page }) => {
  await abrir(page, "/index.html#plan");
  await tab(page, "agenda").click();
  await page.evaluate(() => { const caja = document.getElementById("planPrevisionV2"); caja.innerHTML = ""; caja.hidden = true; renderPlanTabs(); });
  await expect(page.locator("#planAgendaVacia")).toBeVisible();
  await page.evaluate(() => planAgendaVer());
  await expect(page.locator("#planAgendaVacia")).toBeFocused();
});
