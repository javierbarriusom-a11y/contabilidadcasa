const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N96 (15/12/2026; solo con ?v3=1 y ?agenda=1) · las metas con fecha salen en la Agenda como hitos, sin tocar saldos. Datos FICTICIOS.
async function abrir(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.evaluate(() => {
    const fecha = new Date(); fecha.setDate(fecha.getDate() + 40);
    const iso = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
    const estado = p2State();
    saveP2State({ ...estado, goals: [...(estado.goals || []), { id: "e2e-viaje", name: "Viaje de verano", target: 2000, saved: 500, targetDate: iso, status: "active", type: "other" }] });
    refreshAllSectionsAfterDataChange();
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`con ?v3=1&agenda=1 la meta sale como hito y no cambia las cifras, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await abrir(page, "/index.html?v3=1&agenda=1#plan");
    await page.locator("[data-prevision-v2-agenda-dias='90']").click();
    const hito = page.locator("[data-agenda-meta='e2e-viaje']");
    await expect(hito).toBeVisible({ timeout: 15000 });
    await expect(hito).toContainText("Viaje de verano");
    await expect(hito).toContainText("faltan");
    await expect(page.locator("[data-agenda-metas]")).toContainText("no suman en lo que entra o sale");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar").toBe(true);
    expect(errores).toEqual([]);
  });
}

test("sin ?v3=1 la Agenda no enseña metas", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await abrir(page, "/index.html?agenda=1#plan");
  await expect(page.locator("[data-agenda-metas]")).toHaveCount(0);
});
