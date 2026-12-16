const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N165 (16/12/2026; solo con ?v3=1 y ?agenda=1) · el detalle de una línea de la Agenda dice de qué naturaleza ve la app la partida. Solo orientativo.
// La demo no trae movimientos clasificados: se inventan 24 meses de reales el día 5, con importe parecido, y el primer movimiento de la app hace 2 años.
async function abrir(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.evaluate(() => {
    const hoy = new Date();
    const reales = Array.from({ length: 24 }, (_, i) => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - 1 - i, 5); return { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-05`, amount: -100 }; });
    globalThis.previsionV2AgendaRealesMapa = () => ({ get: () => reales });
    baseData.transactions = [...(baseData.transactions || []), { ...(baseData.transactions?.[0] || {}), date: reales.at(-1).date, amount: -1, description: "inicio e2e" }];
  });
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
}

test("con ?v3=1&agenda=1 el detalle dice cómo ve la app la partida y que no cambia la previsión", async ({ page }) => {
  test.setTimeout(120000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await abrir(page, "/index.html?v3=1&agenda=1#plan");
  const primera = page.locator(".prev-v2-agenda-linea").first();
  await expect(primera).toBeVisible({ timeout: 15000 });
  await primera.click();
  const detalle = page.locator(`#${await primera.getAttribute("aria-controls")}`);
  const nota = detalle.locator("[data-agenda-naturaleza]");
  await expect(nota).toBeVisible();
  await expect(nota).toContainText("Cómo la ve la app:");
  await expect(nota).toContainText("Solo orientativo: no cambia la previsión.");
  await expect(nota).toHaveAttribute("data-agenda-naturaleza", "fija"); // 24 meses el día 5 con el mismo importe
  expect(errores).toEqual([]);
});

test("sin ?v3=1 el detalle no dice nada de naturaleza", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await abrir(page, "/index.html?agenda=1#plan");
  const primera = page.locator(".prev-v2-agenda-linea").first();
  await primera.click();
  await expect(page.locator("[data-agenda-naturaleza]")).toHaveCount(0);
});
