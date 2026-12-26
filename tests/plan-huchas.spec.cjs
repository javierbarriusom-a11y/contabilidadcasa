const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// 25/12/2026 · Las huchas se ven en Plan › Ahorro y objetivos, y «Ver Huchas» lleva allí. Son una lista aparte de los objetivos de ahorro. Datos FICTICIOS y reloj fijo.
const HUCHAS = [
  { id: "h1", name: "Viaje ejemplo", target: 1200, targetDate: "2027-02-15", contributions: [{ id: "a1", amount: 200.5, date: "2026-11-02" }, { id: "a2", amount: 100, date: "2026-12-01" }] },
  { id: "h2", name: "Reforma ejemplo con un nombre largo de verdad", target: 9000, targetDate: "2026-10-01", status: "paused" },
  { id: "h3", name: "<b>Bici</b>", target: 300, contributions: [{ id: "a3", amount: 300, date: "2026-11-02" }] },
];

async function abrir(page, { ancho = 390, huchas = HUCHAS, query = "", hash = "#estado-semana" } = {}) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.setViewportSize({ width: ancho, height: 844 });
  await page.clock.install({ time: new Date(2026, 11, 3, 9, 0, 0) });
  await page.goto(`/index.html${query}${hash}`);
  await page.waitForFunction(() => typeof planHuchasHtml === "function" && canonicalEngineRuns.active?.rows?.length);
  await page.evaluate((goals) => { saveP2State({ ...p2State(), goals }); refreshAllSectionsAfterDataChange(); }, huchas);
  return errores;
}

for (const ancho of [390, 1440]) {
  test(`«Ver Huchas» abre Plan con las mismas huchas, y se gestionan donde siempre, a ${ancho} px`, { tag: ancho === 390 ? ["@safari"] : [] }, async ({ page }) => {
    const errores = await abrir(page, { ancho });
    const semana = page.locator("#estadoSemanaRoot");
    await expect(semana).toContainText("Viaje ejemplo");
    await semana.getByRole("button", { name: "Ver Huchas" }).click();
    const bloque = page.locator(".plan-huchas");
    await expect(bloque.getByRole("heading", { name: "Huchas" })).toBeFocused();
    await expect(bloque.getByRole("heading", { name: "Huchas" })).toBeInViewport();
    await expect(page.locator('[data-plan-tab="ahorro"]')).toHaveAttribute("aria-selected", "true");
    const filas = bloque.getByRole("listitem");
    await expect(filas).toHaveCount(3);
    await expect(filas.nth(0)).toContainText(/300,50\s€ de 1\.200\s€/);
    await expect(filas.nth(0)).toContainText(/Para el 15 de febrero de 2027 · faltan 899,50\s€/);
    await expect(filas.nth(1)).toContainText(/1 de octubre de 2026: la fecha ya pasó · en pausa · faltan 9\.000\s€/);
    await expect(filas.nth(2)).toContainText("<b>Bici</b>"); // el nombre es texto
    await expect(filas.nth(2)).toContainText("Sin fecha · completa");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).include(".plan-huchas").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.failureSummary).join(" ")}`)).toEqual([]);

    await bloque.getByRole("button", { name: "Gestionar huchas" }).press("Enter");
    await expect(page.locator("#p2-goals h3")).toBeFocused();
    await expect(page.locator("#p2-goals h3")).toBeInViewport();
    // Una aportación hecha allí se ve en Plan al volver.
    const ficha = page.locator('[data-goal-id="h1"]');
    await ficha.locator('[name="amount"]').fill("99.5");
    await ficha.getByRole("button", { name: "Registrar aportación" }).click();
    await page.evaluate(() => setPlanTab("mes"));
    await page.locator("#savings-agent > .version-anterior a").click();
    await expect(bloque).toBeInViewport();
    await expect(filas.nth(0)).toContainText(/400\s€ de 1\.200\s€/);
    expect(errores).toEqual([]);
  });
}

test("sin huchas lo dice y lleva a crear una; verlas no guarda nada ni toca los objetivos de ahorro", async ({ page }) => {
  const errores = await abrir(page, { huchas: [] });
  await page.locator("#estadoSemanaRoot").getByRole("button", { name: "Ver Huchas" }).click();
  const bloque = page.locator(".plan-huchas");
  await expect(bloque).toContainText("Todavía no hay ninguna hucha.");
  const antes = await page.evaluate(() => JSON.stringify([scenarioSettings.p2, scenarioSettings.savingsGoals]));
  await page.evaluate(() => renderPlanAhorro());
  expect(await page.evaluate(() => JSON.stringify([scenarioSettings.p2, scenarioSettings.savingsGoals]))).toBe(antes);
  await bloque.getByRole("button", { name: "Crear una hucha" }).click();
  await expect(page.locator("#p2-goals [data-goal-form]")).toBeVisible();
  expect(errores).toEqual([]);
});

test("en la Agenda, «Ver huchas» enseña la meta de la que habla", async ({ page }) => {
  const errores = await abrir(page, { query: "?v3=1&agenda=1", hash: "#plan" });
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
  await expect(page.locator("[data-agenda-metas]")).toContainText("faltan");
  await page.getByRole("button", { name: "Ver huchas", exact: true }).click();
  await expect(page.locator(".plan-huchas")).toBeInViewport();
  expect(errores).toEqual([]);
});

const aLaVista = (titulo) => titulo.evaluate((el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + 5, r.top + r.height / 2) === el; });

for (const ancho of [390, 1440]) {
  test(`con muchas huchas se empieza por su título, sin que nada lo tape, a ${ancho} px`, async ({ page }) => {
    await abrir(page, { ancho, huchas: Array.from({ length: 25 }, (_, i) => ({ id: `m${i}`, name: `Hucha ${i + 1}`, target: 100 })) });
    await page.locator("#estadoSemanaRoot").getByRole("button", { name: "Ver Huchas" }).click();
    const titulo = page.locator(".plan-huchas h3");
    await expect(titulo).toBeFocused();
    await expect.poll(() => aLaVista(titulo)).toBe(true);
  });
}

for (const ancho of [390, 1440]) {
  test(`si el foco pasa a otro campo antes de llegar a las huchas, tampoco se le quita, a ${ancho} px`, { tag: ancho === 390 ? ["@safari"] : [] }, async ({ page }) => {
    const errores = await abrir(page, { ancho });
    await page.evaluate(() => planHuchasVer());
    await expect(page.locator(".plan-huchas h3")).toBeFocused();
    const vueltas = await page.evaluate(async () => {
      const campo = Object.assign(document.createElement("input"), { id: "elegido" });
      document.body.append(campo);
      let n = 0;
      document.addEventListener("focusin", (e) => { if (e.target !== campo) n += 1; });
      document.querySelector("[data-plan-huchas-gestionar]").focus();
      n = 0;
      planHuchasGestionar();
      campo.focus({ preventScroll: true }); // en el mismo instante: la primera pasada es a los 60 ms
      await new Promise((listo) => setTimeout(listo, 1500));
      return n;
    });
    expect(vueltas, "nadie más toma el foco").toBe(0);
    await expect(page.locator("#p2-goals h3")).toBeVisible();
    await expect(page.locator("#elegido")).toBeFocused();
    expect(errores).toEqual([]);
  });
}

test("en un móvil lento, «Gestionar huchas» también llega a las huchas", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page);
  await page.evaluate(() => planHuchasVer());
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await page.locator(".plan-huchas").getByRole("button", { name: "Gestionar huchas" }).evaluate((el) => el.click());
  const titulo = page.locator("#p2-goals h3");
  await expect(titulo).toBeFocused({ timeout: 30000 });
  await expect.poll(() => aLaVista(titulo), { timeout: 30000 }).toBe(true);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
});

test("una hucha con solo el mes, sin importe o cancelada lo dice", async ({ page }) => {
  await abrir(page, { huchas: [{ id: "x1", name: "Solo mes", target: 100, targetDate: "2026-12" }, { id: "x2", name: "Sin importe", target: 0 }, { id: "x3", name: "Dejada", target: 50, status: "cancelled" }] });
  await page.evaluate(() => planHuchasVer());
  const filas = page.locator(".plan-huchas li");
  await expect(filas.nth(0)).toContainText("Para diciembre de 2026 · faltan");
  await expect(filas.nth(1)).toContainText("sin importe");
  await expect(filas.nth(2)).toContainText("cancelada");
});

for (const ancho of [390, 1440]) {
  test(`al llegar a las huchas, si el foco pasa al importe no se le quita, a ${ancho} px`, { tag: ancho === 390 ? ["@safari"] : [] }, async ({ page }) => {
    // Sin tocar ni teclear: así mueven el foco un lector de pantalla o el relleno automático. Antes volvía al título y lo escrito se perdía.
    const errores = await abrir(page, { ancho });
    await page.locator("#estadoSemanaRoot").getByRole("button", { name: "Ver Huchas" }).click();
    await page.locator(".plan-huchas").getByRole("button", { name: "Gestionar huchas" }).press("Enter");
    const titulo = page.locator("#p2-goals h3");
    await expect(titulo).toBeFocused();
    const importe = page.locator('[data-goal-id="h1"] [name="amount"]');
    const vueltas = await importe.evaluate(async (campo) => {
      let n = 0;
      document.querySelector("#p2-goals h3").addEventListener("focus", () => { n += 1; });
      campo.focus({ preventScroll: true });
      await new Promise((listo) => setTimeout(listo, 1500)); // diez pasadas de planHuchasIr
      return n;
    });
    expect(vueltas, "el título no recupera el foco").toBe(0);
    await expect(importe).toBeFocused();
    expect(errores).toEqual([]);
  });
}
