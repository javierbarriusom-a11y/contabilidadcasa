const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");
const path = require("node:path");

// F2 · Hoy (20/12/2026): «Disponible hasta cobrar» con la fecha del mínimo, la fuente y la base; el cierre mensual rotulado aparte;
// cada cifra lleva a su desglose (Plan › Previsión en el día del mínimo, Control con los saldos y su origen) y «Atrás» vuelve a Hoy.
// Datos de la demo (ficticios), con el reloj fijado en el 16/12/2026 como tema-tabler.spec.cjs; los cambios de estado se siembran
// con page.evaluate. Tabler es el diseño por defecto desde #872: se entra sin parámetros.
const HOY = new Date(2026, 11, 16, 12);
const DESTINOS = ["hoy", "control", "movimientos", "plan", "patrimonio", "decidir"];

async function abrirHoy(page) {
  await page.clock.setFixedTime(HOY);
  await page.goto("/index.html#home");
  await expect(page.locator("#hoyV2 [data-hoy-v2-ficha]")).toBeVisible({ timeout: 20000 });
}

// La ficha va plegada (N38, techo de altura de Hoy a 390 px): se abre con teclado desde su resumen.
async function abrirFicha(page, ficha) {
  await expect(ficha).not.toHaveAttribute("open", "");
  await ficha.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(ficha).toHaveAttribute("open", "");
}

for (const width of [390, 1440]) {
  test(`F2 · Hoy: disponible hasta cobrar con fecha, fuente y base, y cierre aparte, a ${width} px`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    const movil = width < 861;
    await page.setViewportSize({ width, height: movil ? 844 : 900 });
    await abrirHoy(page);
    await expect(page.locator("html")).toHaveAttribute("data-tabler", "1");

    const hero = page.locator("#hoyV2 .hoy-v2-hero");
    const ficha = hero.locator("[data-hoy-v2-ficha]");
    const fila = (dt) => ficha.locator("dl > div").filter({ has: page.locator("dt", { hasText: dt }) }).locator("dd");
    await expect(hero.locator(".hoy-v2-kicker")).toContainText("Disponible hasta cobrar");
    await expect(hero.locator(".hoy-v2-figure")).toHaveText("7.555 €");
    await expect(ficha.locator("summary")).toHaveText("Origen de la cifra");
    expect(await ficha.locator("summary").evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    await abrirFicha(page, ficha);
    await expect(hero.locator(".hoy-v2-sentence")).toContainText("Mínimo previsto el 7 de enero.");
    await expect(fila("Período")).toHaveText("De hoy hasta justo antes del cobro del 8 de enero (fecha del calendario del plan).");
    await expect(fila("Fuente")).toHaveText("Saldo estimado del 16 de diciembre (aún sin saldo real declarado). El mínimo sale del calendario de cobros y pagos del plan.");
    await expect(fila("Base")).toContainText("Las dos cuentas bancarias sumadas, menos el suelo de 1.500 €. Sin efectivo");
    await expect(fila("Frente a Plan")).toContainText(/^La previsión de Plan parte de [\d.]+\s€, [\d.]+\s€ más que vuestro saldo/);

    // Cierre mensual y mínimo hasta cobrar: dos cifras, dos rótulos.
    const cierre = hero.locator(".hoy-v2-stat-prevision");
    await expect(cierre.locator("span").first()).toHaveText("Fin de diciembre");
    await expect(cierre.locator(".hoy-v2-stat-base")).toHaveText("Al 31 de diciembre, según el plan.");
    await expect(cierre).toContainText("13.020 €");

    // Dianas, letra y desborde.
    const botones = ficha.locator("[data-hoy-v2-desglose]");
    await expect(botones).toHaveCount(2);
    for (const caja of await botones.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(caja).toBeGreaterThanOrEqual(44);
    const letra = await hero.locator("[data-hoy-v2-ficha] :is(dt, dd, button), .hoy-v2-stat-base").evaluateAll((els) => Math.min(...els.map((el) => parseFloat(getComputedStyle(el).fontSize))));
    expect(letra).toBeGreaterThanOrEqual(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await ficha.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);

    // Seis destinos.
    const destinos = movil ? page.locator("#barraDestinosV2 [data-destino]") : page.locator("#navDestinosV2 [data-destino]");
    expect(await destinos.evaluateAll((els) => [...new Set(els.map((el) => el.dataset.destino))])).toEqual(DESTINOS);

    // Accesibilidad de Hoy.
    await page.mouse.move(0, 0);
    const axe = await new AxeBuilder({ page }).include("#hoyV2").analyze();
    const fallos = axe.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`));
    expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);

    // Teclado: al desglose de la previsión, en el día del mínimo, y vuelta.
    const aPrevision = ficha.locator('[data-hoy-v2-desglose="prevision"]');
    await expect(aPrevision).toHaveText("Ver el 7 de enero en la previsión ›");
    await aPrevision.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#plan$/);
    const dia = page.locator("#prevV2DiaTitulo");
    await expect(dia).toBeVisible({ timeout: 15000 });
    await expect(dia).toContainText("7 ene");
    await expect(dia).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/#home$/);
    await expect(ficha).toBeVisible();
    // Codex en #881: abrir la previsión por otra vía (sin fecha) no hereda el día que fijó la ficha.
    await (movil ? page.locator('#barraDestinosV2 [data-destino="plan"]') : page.locator('#navDestinosV2 [data-destino="plan"]')).first().click();
    await page.locator('[data-plan-tab="prevision"]').click();
    await expect(page.locator(".prev-v2-dia-pista")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".prev-v2-dia-pista")).not.toContainText("Día fijado.");
    await expect(page.locator("[data-prevision-v2-dia-soltar]")).toHaveCount(0);
    await (movil ? page.locator('#barraDestinosV2 [data-destino="hoy"]') : page.locator('#navDestinosV2 [data-destino="hoy"]')).first().click();
    await expect(ficha).toBeVisible();

    // Al Control, con los saldos y su origen, y vuelta.
    const aControl = ficha.locator('[data-hoy-v2-desglose="control"]');
    await aControl.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#control-cuentas$/);
    await expect(page.locator(".control-cuentas .agenda-saldos dt").first()).toBeVisible({ timeout: 15000 });
    await page.goBack();
    await expect(page).toHaveURL(/#home$/);
    await expect(hero.locator(".hoy-v2-figure")).toHaveText("7.555 €");

    // Recarga: la ficha sigue (plegada otra vez).
    await page.reload();
    await expect(ficha).toBeVisible({ timeout: 20000 });
    await abrirFicha(page, ficha);
    await expect(fila("Período")).toContainText("8 de enero");

    // Cifras ocultas: lo nuevo también se tapa.
    const ojo = page.locator("#ocultarCifrasToggle");
    await ojo.click();
    await expect(fila("Base")).toContainText("••• €");
    await expect(fila("Frente a Plan")).not.toContainText(/\d\s€/);
    await expect(hero.locator(".hoy-v2-figure")).toHaveText("••• €");
    await ojo.click();
    await expect(fila("Base")).toContainText("1.500 €");

    // Saldo declarado y sin fecha (sembrados): la fuente cambia de rótulo.
    await page.evaluate(() => { state.balanceMode = "manual"; state.balanceDate = isoLocalDate(new Date()); renderHomeDashboard(); });
    await expect(fila("Fuente")).toContainText("Saldo declarado del 16 de diciembre.");
    // Sin calendario: no se inventa cobro ni mínimo; vuelve el cálculo anterior, dicho.
    await page.evaluate(() => { canonicalDailyEngineRuns.active.rows = []; renderHomeDashboard(); });
    await expect(hero.locator(".hoy-v2-kicker")).toHaveText("Disponible para gastar");
    await expect(fila("Período")).toContainText(/^Sin cobro con fecha: no hay calendario de cobros\. Hoy y el cierre del 31 de diciembre: cuenta la menor de las dos/);
    await expect(ficha.locator('[data-hoy-v2-desglose="prevision"]')).toHaveText("Ver la previsión ›");
    expect(errores).toEqual([]);
  });
}

test("F2 · v2 conserva la ficha y los mismos accesos que Tabler", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.setFixedTime(HOY);
  await page.goto("/index.html?tema=v2#home");
  const ficha = page.locator("#hoyV2 [data-hoy-v2-ficha]");
  await expect(ficha).toBeVisible({ timeout: 20000 });
  await expect(page.locator("html")).not.toHaveAttribute("data-tabler", "1");
  // Codex en #881: con el mismo calendario, v2 enseña la cifra anterior (la menor entre hoy y el cierre), así que no dice «hasta cobrar».
  const hero = page.locator("#hoyV2 .hoy-v2-hero");
  await expect(hero.locator(".hoy-v2-kicker")).toHaveText(/Disponible para gastar/);
  await expect(hero.locator(".hoy-v2-kicker")).not.toHaveAttribute("data-hasta-cobro", "");
  await expect(hero.locator(".hoy-v2-figure")).not.toHaveText("7.555 €");
  await abrirFicha(page, ficha);
  // En v2 el titular es el cálculo anterior (la menor entre hoy y el cierre): la ficha lo dice.
  await expect(ficha.locator("dd").first()).toContainText("Hoy y el cierre del 31 de diciembre: cuenta la menor de las dos");
  await expect(ficha.locator("[data-hoy-v2-desglose]")).toHaveCount(2);
});

// Capturas para la revisión (Tabler, 390 y 1440 px, escala 2). Solo con F2_CAPTURAS=1: el CI no escribe ficheros.
test("F2 · capturas de Hoy", async ({ browser }) => {
  test.skip(!process.env.F2_CAPTURAS, "solo con F2_CAPTURAS=1");
  test.setTimeout(120000);
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width < 861 ? 844 : 900 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await abrirHoy(page);
    await page.mouse.move(0, 0);
    await page.locator("#hoyV2 [data-hoy-v2-ficha]").evaluate((el) => { el.open = true; });
    // A 390 px la tarjeta es más alta que la pantalla: se esconden solo para la foto la cabecera fija, la barra y «Añadir», que la tapan.
    await page.addStyleTag({ content: "#barraDestinosV2, #anadirFabV2, #primarySidebar { visibility: hidden !important; }" });
    await page.locator("#hoyV2 .hoy-v2-hero").screenshot({ path: path.join(__dirname, "..", "docs", "rediseno", "f2-capturas", `hoy-${width}.png`) });
    await context.close();
  }
});
