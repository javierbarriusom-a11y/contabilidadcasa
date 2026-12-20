const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// Aviso de ventana corta en «Disponible hasta cobrar» (20/12/2026; opción B de Codex sobre docs/DISCREPANCIA_HASTA_COBRAR_2026-12-20.md;
// docs/rediseno/F2_HOY_AVISO_VENTANA_CORTA.md). Datos de la demo (ficticios) más una partida SINTÉTICA, «Cobro tarde F4» (500 €, diciembre y enero),
// sembrada como en tests/f4-llegara-tarde.spec.cjs; su cobro de diciembre (vencido el 8/12) se mueve «solo esta vez» al 23/12 con
// saveOcurrenciaFecha, lo mismo que hace la Agenda. Reloj fijado el 20/12/2026 a las 9:00. Tabler, el diseño por defecto.
const HOY = new Date(2026, 11, 20, 9, 0, 0);
const COBRO = "income|f4-cobro";

async function abrir(page) {
  await page.clock.install({ time: HOY });
  await page.goto("/index.html#home");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && typeof saveOcurrenciaFecha === "function" && typeof monthByKey === "function" && monthByKey("2026-12"));
  await expect(page.locator("#hoyV2 .hoy-v2-hero .hoy-v2-figure")).toBeVisible({ timeout: 20000 });
}

async function sembrarCobroAdelantado(page) {
  await page.evaluate((serie) => {
    customPlanningRows.push({ id: "f4-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro tarde F4", monthKey: "2026-12", plannedValue: 500 });
    customPlanningRows.push({ id: "f4-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro tarde F4", monthKey: "2027-01", plannedValue: 500 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    const desde = canonicalDailyEngineRuns.active.rows.flatMap((r) => (r.events || []).filter((e) => e.serie === serie && e.mes === "2026-12").map(() => r.date))[0];
    const hecho = saveOcurrenciaFecha({ serie, mes: "2026-12", kind: "income", from: desde, date: "2026-12-23", today: "2026-12-20" });
    if (!hecho?.ok) throw new Error(`No se movió el cobro (${desde})`);
    refreshAllSectionsAfterDataChange();
  }, COBRO);
}

for (const ancho of [390, 1440]) {
  test(`Ventana corta: aviso junto al importe, cifras ocultas, sin desborde y axe (${ancho} px)`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await page.setViewportSize({ width: ancho, height: ancho < 861 ? 844 : 900 });
    await abrir(page);
    await expect(page.locator("html")).toHaveAttribute("data-tabler", "1");
    const hero = page.locator("#hoyV2 .hoy-v2-hero");
    const aviso = hero.locator(".hoy-v2-ventana");

    // Sin el caso (la demo tal cual, el cobro de diciembre no existe): la ventana llega a las nóminas y no hay aviso.
    await expect(hero.locator(".hoy-v2-kicker")).toContainText("Disponible hasta cobrar");
    await expect(hero.locator(".hoy-v2-sentence")).toContainText("Mínimo previsto el 7 de enero.");
    await expect(aviso).toHaveCount(0);

    // Con el cobro de 500 € adelantado al 23/12: el cálculo no cambia (8.682 €, mínimo el 22/12) y el aviso sale entre el importe y la frase.
    await sembrarCobroAdelantado(page);
    await expect(hero.locator(".hoy-v2-figure")).toHaveText("8.682 €");
    await expect(hero.locator(".hoy-v2-sentence")).toContainText("Mínimo previsto el 22 de diciembre.");
    await expect(aviso).toHaveText("!Cubre hasta el 22 dic. Si gastáis esta cifra, desde el 31 dic quedaríais por debajo del suelo; lo peor, el 7 ene (−403 €).");
    await expect(aviso).toHaveAttribute("role", "note");
    await expect(aviso).toHaveAttribute("data-hoy-v2-ventana", "2027-01-07");
    const orden = await hero.evaluate((el) => {
      const figura = el.querySelector(".hoy-v2-figure");
      const nota = el.querySelector(".hoy-v2-ventana");
      return figura.nextElementSibling === nota && nota.nextElementSibling?.classList.contains("hoy-v2-sentence");
    });
    expect(orden, "el aviso va justo debajo del importe").toBe(true);
    // Texto además de color, letra ≥ 13 px, sin dianas nuevas y sin desborde.
    expect(await aviso.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(13);
    await expect(aviso.locator("a, button, [tabindex]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ancho);
    expect(await aviso.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    const caja = await aviso.boundingBox();
    expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);

    await page.mouse.move(0, 0);
    const axe = await new AxeBuilder({ page }).include("#hoyV2").analyze();
    const fallos = axe.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`));
    expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);

    // Cifras ocultas: dice hasta qué día cubre y cuándo aparece el riesgo, sin ningún importe (ni siquiera «••• €»).
    const ojo = page.locator("#ocultarCifrasToggle");
    await ojo.click();
    await expect(hero.locator(".hoy-v2-figure")).toHaveText("••• €");
    await expect(aviso.locator(".hoy-v2-ventana-texto")).toHaveText("Cubre hasta el 22 dic. Si gastáis esta cifra, desde el 31 dic quedaríais por debajo del suelo; lo peor, el 7 ene.", { useInnerText: true });
    // Repintado con las cifras ya ocultas: el importe ni se pinta.
    await page.evaluate(() => renderHomeDashboard());
    await expect(aviso.locator(".hoy-v2-ventana-importe")).toHaveCount(0);
    await expect(aviso).not.toContainText("€");
    await expect(aviso).toContainText("lo peor, el 7 ene.");
    // Recarga con las cifras ocultas (se recuerdan; el cobro movido también): igual, sin importe.
    await page.reload();
    await expect(aviso).toBeVisible({ timeout: 20000 });
    await expect(aviso).not.toContainText("€");
    await ojo.click();
    await expect(aviso).toContainText("(−403 €).");
    expect(errores).toEqual([]);
  });
}

test("Ventana corta: en v2 el titular es «Disponible para gastar» (otra cifra) y no lleva el aviso", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: HOY });
  await page.goto("/index.html?tema=v2#home");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof saveOcurrenciaFecha === "function" && typeof monthByKey === "function" && monthByKey("2026-12"));
  await expect(page.locator("#hoyV2 .hoy-v2-hero .hoy-v2-figure")).toBeVisible({ timeout: 20000 });
  await sembrarCobroAdelantado(page);
  await expect(page.locator("#hoyV2 .hoy-v2-kicker")).toHaveText("Disponible para gastar");
  await expect(page.locator("#hoyV2 .hoy-v2-ventana")).toHaveCount(0);
});
