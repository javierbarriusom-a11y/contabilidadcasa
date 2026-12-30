const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// F0 del rediseño (D1, propietario 19/12/2026): piloto marino/coral aislado sobre Tabler, voluntario y reversible. Criterios de Codex:
// entrada limpia, enlace combinado, preferencia guardada, vuelta atrás y sin red; sin cambio en V3, Agenda, cálculos ni persistencia.

const acento = (page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--e19-accent").trim().toLowerCase());
const hojas = (page) => page.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"]')].filter((l) => l.href.includes("tema-marino.css")).length);
const listo = (page) => expect(page.locator("#hoyV2 .hoy-v2-figure")).toBeVisible({ timeout: 20000 });

test("entrada limpia sin variante; enlace, recuerdo, vuelta atrás y solo sobre Tabler", async ({ page }) => {
  test.setTimeout(90000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await page.goto("/index.html?tema=tabler#home");
  await listo(page);
  const original = await acento(page);
  const cifra = await page.locator("#hoyV2 .hoy-v2-figure").textContent();
  expect(await page.locator("html").getAttribute("data-variante")).toBeNull();
  expect(await hojas(page)).toBe(0);
  // Enlace combinado: Tabler + variante (+ V3 y Agenda, que siguen siendo interruptores aparte).
  await page.goto("/index.html?tema=tabler&variante=marino&v3=1&agenda=1#home");
  await listo(page);
  await expect(page.locator("html")).toHaveAttribute("data-variante", "marino");
  await expect(page.locator("html")).toHaveAttribute("data-v3", "1");
  expect(await hojas(page)).toBe(1);
  await expect.poll(() => acento(page)).toBe("#1b2b4b");
  // Ningún cálculo cambia: la cifra protagonista es la misma (sin V3, para comparar lo mismo).
  await page.goto("/index.html?tema=tabler&v3=0#home");
  await listo(page);
  await expect(page.locator("html")).toHaveAttribute("data-variante", "marino");
  await expect(page.locator("#hoyV2 .hoy-v2-figure")).toHaveText(cifra);
  // Sin el tema Tabler no actúa, aunque esté guardada.
  await page.goto("/index.html?tema=v2#home");
  await listo(page);
  expect(await page.locator("html").getAttribute("data-variante")).toBeNull();
  expect(await hojas(page)).toBe(0);
  // Vuelta atrás: ?variante=0 la quita y no vuelve al recargar.
  await page.goto("/index.html?tema=tabler&variante=0#home");
  await listo(page);
  expect(await page.locator("html").getAttribute("data-variante")).toBeNull();
  await page.reload();
  await listo(page);
  expect(await page.locator("html").getAttribute("data-variante")).toBeNull();
  expect(await acento(page)).toBe(original);
  expect(await page.evaluate(() => localStorage.getItem("tabler-variante"))).toBeNull();
  expect(errores).toEqual([]);
});

for (const [width, height] of [[390, 844], [1440, 900]]) {
  for (const oscuro of [false, true]) {
    test(`contraste y suelo con la variante a ${width} px${oscuro ? " en oscuro" : ""}`, async ({ page }) => {
      test.setTimeout(90000);
      await page.setViewportSize({ width, height });
      if (oscuro) await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/index.html?tema=tabler&variante=marino#home");
      await listo(page);
      await expect(page.locator("html")).toHaveAttribute("data-variante", "marino");
      const suelo = page.locator(".hoy-v2-chart-floor").first();
      await expect(suelo).toBeAttached();
      {
        const trazo = await suelo.evaluate((el) => ({ color: getComputedStyle(el).stroke, guiones: getComputedStyle(el).strokeDasharray }));
        expect(trazo.color).toBe(oscuro ? "rgb(255, 159, 135)" : "rgb(232, 102, 74)");
        expect(trazo.guiones).not.toBe("none"); // el suelo se distingue por el trazo, no solo por el color
      }
      const r = await new AxeBuilder({ page }).include("#hoyV2").withRules(["color-contrast"]).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
      const desborde = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(desborde).toBeLessThanOrEqual(0);
    });
  }
}

test("sin red: la hoja de la variante sale de la caché del service worker", async ({ page, context }) => {
  test.setTimeout(90000);
  await page.goto("/index.html?tema=tabler&variante=marino#home");
  await listo(page);
  const listo_sw = await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) return "sin-sw";
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 15000))]);
    return reg ? "ok" : "sin-registro";
  });
  expect(listo_sw).toBe("ok");
  await expect.poll(async () => page.evaluate(async () => Boolean(await caches.match("./tema-marino.css", { ignoreSearch: true }) || await caches.match(new URL("tema-marino.css", location.href).href, { ignoreSearch: true }))), { timeout: 20000 }).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await listo(page);
  await expect(page.locator("html")).toHaveAttribute("data-variante", "marino");
  await expect.poll(() => acento(page)).toBe("#1b2b4b");
  await context.setOffline(false);
});

// Mandato del propietario del 20/12/2026 (#854): el piloto se activa y se quita desde Ajustes, sin enlaces ni favoritos.
test("Ajustes › Diseño de la app: la casilla del piloto lo activa y lo quita, se recuerda y solo actúa con Tabler", async ({ page }) => {
  test.setTimeout(90000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await page.goto("/index.html#ajustes");
  const pliegue = page.locator("#temaAppPliegue");
  await pliegue.locator("summary").click();
  const casilla = page.locator("#temaAppVariante");
  await expect(casilla).toBeEnabled();
  await expect(casilla).not.toBeChecked();
  const caja = await page.locator("#temaAppVarianteCaja label").boundingBox();
  expect(caja.height).toBeGreaterThanOrEqual(44);
  // Con teclado: foco y espacio.
  await casilla.focus();
  await Promise.all([page.waitForURL(/variante=marino/), page.keyboard.press("Space")]);
  await expect(page.locator("html")).toHaveAttribute("data-variante", "marino");
  await expect(page.locator("#temaAppVariante")).toBeChecked();
  await expect(page.locator("#temaAppPliegue")).toHaveAttribute("open", "");
  expect(await page.evaluate(() => localStorage.getItem("tabler-variante"))).toBe("marino");
  // Se recuerda al entrar por el enlace habitual.
  await page.goto("/index.html#home");
  await listo(page);
  await expect(page.locator("html")).toHaveAttribute("data-variante", "marino");
  // Quitarlo desde Ajustes.
  await page.goto("/index.html#ajustes");
  await page.locator("#temaAppPliegue summary").click();
  await Promise.all([page.waitForURL(/variante=0/), page.locator("#temaAppVariante").uncheck()]);
  expect(await page.locator("html").getAttribute("data-variante")).toBeNull();
  expect(await hojas(page)).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem("tabler-variante"))).toBeNull();
  // Con otro diseño la casilla queda desactivada y lo explica.
  await page.goto("/index.html?tema=v2#ajustes");
  await page.locator("#temaAppPliegue summary").click();
  await expect(page.locator("#temaAppVariante")).toBeDisabled();
  await expect(page.locator("#temaAppVarianteNota")).toContainText("Solo se ve con Tabler");
  await page.goto("/index.html?tema=tabler#home");
  expect(errores).toEqual([]);
});

test("Marea se activa con teclado y al salir conserva marino sin duplicar las casillas", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/index.html#ajustes");
  await page.locator("#temaAppPliegue summary").click();
  const control = page.locator("#temaAppMarea");
  await expect(control).toBeEnabled();
  await expect(control).not.toBeChecked();
  const html = page.locator("html");
  await control.focus();
  await Promise.all([page.waitForURL(/variante=marea/), page.keyboard.press("Space")]);
  await expect(html).toHaveAttribute("data-marea", "hoy");
  await expect(control).toBeChecked();
  await expect(page.locator("#temaAppVariante")).toBeChecked();
  await control.focus();
  await Promise.all([page.waitForURL(/variante=marino/), page.keyboard.press("Space")]);
  await expect(control).not.toBeChecked();
  await expect(html).toHaveAttribute("data-variante", "marino");
  expect(await html.getAttribute("data-marea")).toBeNull();
});
