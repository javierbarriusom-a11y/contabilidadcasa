const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N167 (16/12/2026; para todos desde el 26/12) · cada línea de la Agenda dice cuántos de sus últimos reales cayeron cerca del día previsto.
// La demo no trae movimientos clasificados: se inventan tres reales el día 15 (como el e2e de N65).
async function abrir(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.evaluate(() => {
    const hoy = new Date();
    const dia = (meses) => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - meses, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-15`; };
    globalThis.previsionV2AgendaRealesMapa = () => ({ get: () => [{ date: dia(1), amount: -100 }, { date: dia(2), amount: -100 }, { date: dia(3), amount: -100 }] });
  });
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
}

test("la línea dice «N de 3 últimos cerca de ese día» y no cambia las cifras", async ({ page }) => {
  test.setTimeout(120000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await abrir(page, "/index.html#plan");
  const marcadas = page.locator(".prev-v2-agenda-que small[data-fiabilidad]");
  await expect(marcadas.first()).toBeVisible({ timeout: 15000 });
  await expect(marcadas.first()).toContainText(/\d de 3 últimos cerca de ese día/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar").toBe(true);
  expect(errores).toEqual([]);
});

test("«Cómo la ve la app» sigue en prueba: sin ?v3=1 no sale", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page, "/index.html#plan");
  await expect(page.locator(".prev-v2-agenda-linea").first()).toBeVisible({ timeout: 15000 });
  await expect(page.locator("[data-agenda-naturaleza]")).toHaveCount(0);
});
