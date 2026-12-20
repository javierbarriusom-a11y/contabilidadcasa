const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// PV-5 (20/12/2026) · «Ver sin ingresos probables e inciertos» en Plan › Previsión (solo con ?v3=1): junto a «¿Y si…?», la misma previsión diaria sin los
// cobros declarados probables o inciertos en WP-35 que siguen pendientes en el horizonte; dos trazos y la frase antes del gráfico; cerrar devuelve la vista
// anterior; no escribe nada. Datos FICTICIOS: dos cobros inventados en enero, declarados «incierto» y «probable», y uno de ellos ya cobrado en parte.
const HOY = new Date(2026, 11, 16, 12);

async function sembrar(page, { declarar = true } = {}) {
  await page.evaluate((declarar) => {
    customPlanningRows.push({ id: "pv5-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro ficticio PV5", monthKey: "2027-01", plannedValue: 2500 });
    customPlanningRows.push({ id: "pv5-parcial", custom: true, kind: "income", sectionName: "Ingresos", label: "Parcial ficticio PV5", monthKey: "2027-01", plannedValue: 800 });
    saveCustomPlanningRows();
    // Ingreso parcial: de los 800 previstos ya se anotaron 100 como cobrados.
    incomeActuals["pv5-parcial|2027-01"] = 100;
    saveIncomeActuals();
    if (declarar) {
      storageSet(storageKey("forecast-layers-data"), JSON.stringify({ incomes: { "income:income|pv5-cobro": { level: "incierto", probability: 40 }, "income:income|pv5-parcial": { level: "probable", probability: 80 } } }));
    }
    refreshAllSectionsAfterDataChange();
    previsionV2Render();
  }, declarar);
  await estable(page);
}

async function abrir(page, url = "/index.html?v3=1#plan") {
  await page.clock.setFixedTime(HOY);
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await page.waitForFunction(() => document.getElementById("planPrevisionV2")?.querySelector("[data-prevision-v2-prueba]"), null, { timeout: 20000 });
}

const almacen = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
async function estable(page) {
  let previo = await almacen(page);
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(1500);
    const ahora = await almacen(page);
    if (ahora === previo) return ahora;
    previo = ahora;
  }
  throw new Error("el almacenamiento no se estabiliza");
}
// Lo que cambia con cualquier acción y no es dato del hogar (como en PV-6).
const NO_SON_DATOS = ["medidor-utilidad", "prevision-v2-fotos", "canonicalDailyEngineV1", "canonicalEngineV1", "finance-e18-local-health", "historial-cambios"];
const datosCambiados = (antes, despues) => JSON.parse(despues).filter(([k, v]) => !JSON.parse(antes).some(([k2, v2]) => k2 === k && v2 === v))
  .map(([k]) => k).filter((k) => !NO_SON_DATOS.some((p) => k.startsWith(p)));

const zona = (page) => page.locator("#planPrevisionV2");
const chip = (page) => zona(page).locator('[data-prevision-v2-prueba="sin-inciertos"]');

for (const width of [390, 1440]) {
  test(`PV-5 · ver sin ingresos probables e inciertos: dos trazos, frase antes del gráfico, teclado, cifras ocultas y vuelta a la vista anterior, a ${width} px`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize({ width, height: width < 861 ? 844 : 900 });
    await abrir(page);
    await sembrar(page);
    const antes = await estable(page);

    // La vista anterior: «Imprevisto» elegido. Luego, con teclado, «Ver sin ingresos probables e inciertos».
    await zona(page).locator('[data-prevision-v2-prueba="imprevisto"]').click();
    await expect(zona(page).locator('[data-prevision-v2-prueba="imprevisto"]')).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page)).toHaveText("Ver sin ingresos probables e inciertos");
    await chip(page).focus();
    await page.keyboard.press("Enter");
    await expect(chip(page)).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page)).toBeFocused();

    const frase = zona(page).locator("[data-sin-inciertos-frase]");
    await expect(frase).toBeVisible({ timeout: 20000 });
    // Solo lo pendiente: el cobro incierto entra; el parcial, ya cobrado, se queda y se dice.
    await expect(frase).toContainText(/^\s*Sin el ingreso probable o incierto de este horizonte \([\d.]+\s€\), el punto más bajo (no cambia|baja|sigue)/);
    await expect(frase).toContainText(/el \d{1,2} [a-z]{3}/);
    await expect(frase).toContainText(/suelo/);
    const detalle = zona(page).locator("[data-sin-inciertos]");
    await expect(detalle.locator("li")).toHaveCount(1);
    await expect(detalle.locator("li")).toContainText("Cobro ficticio PV5");
    await expect(detalle.locator("li")).toContainText("Incierto 40 %");
    await expect(detalle).toContainText("Se quedan porque ya llegaron");
    await expect(detalle).toContainText("«Parcial ficticio PV5»");
    // Dos trazos (el plan y la comparación), no una banda nueva; la frase antes del gráfico.
    const grafico = zona(page).locator(".prev-v2-card .ck-prevision").first();
    await expect(grafico.locator("polyline.ck-plan")).toHaveCount(1);
    await expect(grafico.locator("polyline.ck-escenario")).toHaveCount(1);
    const [yFrase, yGrafico] = await Promise.all([frase.evaluate((el) => el.getBoundingClientRect().top), grafico.evaluate((el) => el.getBoundingClientRect().top)]);
    expect(yFrase).toBeLessThan(yGrafico);
    // Sin «Sumar otra prueba» ni «Guardar como escenario»: no escribe.
    await expect(zona(page).locator("[data-prevision-v2-segunda]")).toHaveCount(0);
    await expect(zona(page).locator("[data-prevision-v2-guardar]")).toHaveCount(0);

    // Accesibilidad, dianas y desborde.
    const fallos = (await new AxeBuilder({ page }).include("[data-sin-inciertos]").include("[data-sin-inciertos-frase]").analyze()).violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`));
    expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    for (const alto of await zona(page).locator('[data-sin-inciertos] button, [data-prevision-v2-prueba="sin-inciertos"]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(alto).toBeGreaterThanOrEqual(44);
    expect(await detalle.evaluate((el) => Math.min(...[...el.querySelectorAll("p, small, li, button")].map((n) => parseFloat(getComputedStyle(n).fontSize))))).toBeGreaterThanOrEqual(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // Cifras ocultas: la frase y la lista, sin importes.
    await page.evaluate(() => { FinanceOcultarCifras.alternar(); previsionV2Render(); });
    await expect(frase).not.toContainText("€");
    await expect(frase).toContainText(/el punto más bajo/);
    await expect(detalle.locator("li strong")).toHaveCount(0);
    await page.evaluate(() => { FinanceOcultarCifras.alternar(); previsionV2Render(); });

    // Cerrar con el botón (teclado): vuelve «Imprevisto», el foco va al chip.
    await detalle.locator("[data-prevision-v2-sin-inciertos-cerrar]").focus();
    await page.keyboard.press("Enter");
    await expect(zona(page).locator('[data-prevision-v2-prueba="imprevisto"]')).toHaveAttribute("aria-pressed", "true");
    await expect(chip(page)).toHaveAttribute("aria-pressed", "false");
    await expect(chip(page)).toBeFocused();
    await expect(zona(page).locator("[data-sin-inciertos-frase]")).toHaveCount(0);
    // Volver a pulsar el chip también cierra (con Espacio).
    await page.keyboard.press(" ");
    await expect(chip(page)).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press(" ");
    await expect(zona(page).locator('[data-prevision-v2-prueba="imprevisto"]')).toHaveAttribute("aria-pressed", "true");

    // Plan intacto: ni partidas, ni importes, ni la certeza declarada.
    const despues = await estable(page);
    expect(datosCambiados(antes, despues), "ver y cerrar la comparación no escribe datos").toEqual([]);
    expect(errores).toEqual([]);
  });
}

test("PV-5 · sin candidatos no hay entrada ni pista; sin ?v3=1, tampoco", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page);
  await sembrar(page, { declarar: false });
  await expect(zona(page).locator('[data-prevision-v2-prueba="ysi"]')).toBeVisible();
  await expect(chip(page)).toHaveCount(0);
  await expect(zona(page)).not.toContainText("probables e inciertos");
  // Con la certeza declarada pero sin ?v3=1: nada.
  await page.evaluate(() => storageSet(storageKey("forecast-layers-data"), JSON.stringify({ incomes: { "income:income|pv5-cobro": { level: "incierto", probability: 40 } } })));
  await page.goto("/index.html?v3=0#plan");
  await page.locator('[data-plan-tab="prevision"]').click();
  await page.waitForFunction(() => document.getElementById("planPrevisionV2")?.querySelector("[data-prevision-v2-prueba]"), null, { timeout: 20000 });
  await expect(chip(page)).toHaveCount(0);
});
