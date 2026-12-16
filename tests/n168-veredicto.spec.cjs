const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N168 (16/12/2026; solo con ?v3=1) · la misma frase de veredicto, con su confianza, en Hoy y en la Agenda de Previsión. Datos de la demo.
async function limpiar(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
}

test("con ?v3=1 Hoy y la Agenda dicen la misma frase con la confianza", async ({ page }) => {
  test.setTimeout(120000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await limpiar(page, "/index.html?v3=1&agenda=1");
  const hoy = page.locator("[data-hoy-veredicto]");
  await expect(hoy).toBeVisible({ timeout: 15000 });
  const textoHoy = (await hoy.textContent()).trim();
  expect(textoHoy).toMatch(/próximos 30 días entran .* y salen /);
  expect(textoHoy).toMatch(/Confianza (media|alta)\.$|^Aún no lo sabemos con seguridad: /);
  await page.goto("/index.html?v3=1&agenda=1#plan");
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  const frase = page.locator(".prev-v2-agenda-frase");
  await expect(frase).toBeVisible({ timeout: 15000 });
  const textoAgenda = (await frase.textContent()).trim();
  expect(textoAgenda, "la misma frase, palabra por palabra (los dos a 30 días)").toBe(textoHoy);
  expect(textoAgenda).toMatch(/Confianza (baja|media|alta)\.$|^Aún no lo sabemos con seguridad: /);
  expect(errores).toEqual([]);
});

test("sin ?v3=1 Hoy no añade la frase y la Agenda dice lo de siempre, sin confianza", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await limpiar(page, "/index.html?agenda=1");
  await expect(page.locator("[data-hoy-veredicto]")).toHaveCount(0);
  await page.goto("/index.html?agenda=1#plan");
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  const frase = page.locator(".prev-v2-agenda-frase");
  await expect(frase).toBeVisible({ timeout: 15000 });
  expect(await frase.textContent()).not.toMatch(/Confianza|Aún no lo sabemos/);
});
