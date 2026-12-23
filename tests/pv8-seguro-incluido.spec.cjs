const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

const { AxeBuilder } = require("@axe-core/playwright");

// PV-8 (23/12/2026) · «¿Está ya en la previsión?» en los seguros del mapa anual de pagos grandes. Datos FICTICIOS y reloj fijo (10/1/2027).
const ANCHO = Number(process.env.ANCHO || 390);
test.use({ viewport: { width: ANCHO, height: 844 }, colorScheme: ANCHO > 390 ? "dark" : "light" });

const hueco = (page, id = "hogar") => page.locator(`#mapaPagosCuerpo [data-seguro-id="${id}"]`);
const vinculos = (page) => page.evaluate(() => scenarioSettings.vencimientoVinculos);
const listo = (page) => page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && typeof monthByKey === "function" && monthByKey("2027-06") && canonicalDailyEngineRuns.active?.rows?.length);
const foto = async (page, nombre) => { if (process.env.FOTOS) await page.locator('#mapaPagosCuerpo .mpg-item:has([data-seguro-id="hogar"])').screenshot({ path: `${process.env.FOTOS}/${nombre}-${ANCHO}.png` }); };

async function verMapa(page) {
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await expect(page.locator("#mapaPagosCuerpo [data-seguro-id]").first()).not.toBeEmpty({ timeout: 15000 });
  await page.evaluate(() => document.querySelectorAll("#mapaPagosCuerpo [data-seguro-id]").forEach((el) => { el.closest("details").open = true; }));
}

async function preparar(page, { polizas, partidas, cargos = [] }) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date(2027, 0, 10, 9, 0, 0) });
  await page.goto("/index.html#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await listo(page);
  await page.evaluate(({ polizas, partidas, cargos }) => {
    polizas.forEach((p) => insurancePolicies().push(p));
    saveScenarioSettings();
    partidas.forEach((p) => customPlanningRows.push({ custom: true, kind: "expense", sectionName: "Gastos fijos", ...p }));
    saveCustomPlanningRows();
    // El último cargo de una partida, con la cuenta elegida al importar: se intercepta la clasificación, que es de otra pieza.
    const original = canonicalLedgerTransactions;
    window.__cargos = cargos;
    canonicalLedgerTransactions = () => [...original(), ...window.__cargos.map((c) => ({ date: c.fecha, account: c.cuenta, mapping: { rowKey: c.serie } }))];
    canonicalDailyEngineRuns = { base: null, active: null, planned: null };
    refreshAllSectionsAfterDataChange();
  }, { polizas, partidas, cargos });
  await verMapa(page);
  return errores;
}
const HOGAR = { id: "hogar", name: "Seguro de hogar", renewalDate: "2027-03-05", premium: 410 };
const PARTIDAS = [{ id: "p-hogar", label: "Seguro hogar", monthKey: "2027-03", plannedValue: 410 }, { id: "p-otra", label: "Hogar", monthKey: "2027-03", plannedValue: 460 }];

test("confirmar un seguro: propone la cuenta sin confirmarla, lo guarda, aguanta recargar y se puede deshacer", async ({ page }) => {
  test.setTimeout(45000);
  const errores = await preparar(page, { polizas: [HOGAR], partidas: PARTIDAS, cargos: [{ fecha: "2026-03-05", cuenta: "Mediolanum", serie: "expense|p-hogar" }] });
  const total = await page.evaluate(() => canonicalDailyEngineRuns.active.rows.at(-1).total);
  await expect(hueco(page)).toContainText("Sin confirmar");
  await foto(page, "1-sin-confirmar");
  await hueco(page).getByRole("button", { name: "Comprobarlo" }).click();
  await hueco(page).getByRole("button", { name: "Es este pago" }).click();
  await expect(hueco(page).getByRole("alert")).toHaveText("Elegid cuál de los pagos es.");
  await hueco(page).getByRole("radio", { name: /Seguro hogar/ }).check();
  await expect(hueco(page).getByRole("alert"), "al elegir, el aviso se va").toBeHidden();
  await expect(hueco(page).getByRole("combobox")).toHaveValue("Mediolanum");
  await expect(hueco(page)).toContainText("Propuesta: el último cargo de esta partida, del 5 de marzo, salió de Mediolanum.");
  expect(await vinculos(page), "proponer no guarda").toBeUndefined();
  const axe = await new AxeBuilder({ page }).include('[data-seguro-id="hogar"]').analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await foto(page, "2-elegir");
  await hueco(page).getByRole("button", { name: "Es este pago" }).click();
  await expect(hueco(page)).toContainText("Sí, ya está contado");
  await foto(page, "3-confirmado");
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(hueco(page)).toContainText("Sin confirmar");
  expect(await vinculos(page), "deshacer deja lo que había").toBeUndefined();

  await hueco(page).getByRole("button", { name: "Comprobarlo" }).click();
  await hueco(page).getByRole("radio", { name: /Seguro hogar/ }).check();
  await hueco(page).getByRole("button", { name: "Es este pago" }).click();
  await expect(hueco(page)).toContainText("Sí, ya está contado");
  expect(await page.evaluate(() => canonicalDailyEngineRuns.active.rows.at(-1).total), "la previsión no cambia").toBe(total);
  expect(await page.evaluate(() => Boolean(appStatePayload().scenarioSettings?.vencimientoVinculos)), "va en la copia").toBe(true);
  await page.reload();
  await listo(page);
  await verMapa(page);
  await expect(hueco(page)).toContainText("Sí, ya está contado");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sin desbordar").toBe(true);
  expect(errores).toEqual([]);
});

test("si el importe cambia o el último cargo sale de otra cuenta deja de estar confirmado, dice por qué y se puede revisar", async ({ page }) => {
  test.setTimeout(45000);
  await preparar(page, { polizas: [HOGAR], partidas: PARTIDAS });
  const confirmar = async () => {
    await hueco(page).getByRole("radio", { name: /Seguro hogar/ }).check();
    await hueco(page).getByRole("combobox").selectOption("CaixaBank");
    await hueco(page).getByRole("button", { name: "Es este pago" }).click();
    await expect(hueco(page)).toContainText("Sí, ya está contado");
  };
  await hueco(page).getByRole("button", { name: "Comprobarlo" }).click();
  await expect(hueco(page).getByRole("radio", { name: /^Hogar/ }), "otro importe no se puede confirmar").toBeDisabled();
  await confirmar();
  const repintar = () => page.evaluate(() => { canonicalDailyEngineRuns = { base: null, active: null, planned: null }; refreshAllSectionsAfterDataChange(); renderMapaPagos(mapaPagosEngine());
    document.querySelectorAll("#mapaPagosCuerpo [data-seguro-id]").forEach((el) => { el.closest("details").open = true; }); }); // con otro importe, el mapa lo pinta plegado
  await page.evaluate(() => { window.__cargos = [{ fecha: "2027-01-08", cuenta: "Mediolanum", serie: "expense|p-hogar" }]; });
  await repintar();
  await expect(hueco(page)).toContainText("El último cargo de «Seguro hogar» salió de Mediolanum. Confirmad otra vez de qué cuenta se paga.");
  await expect(page.getByRole("button", { name: "Deshacer" })).toBeVisible();
  if (process.env.FOTOS) await page.clock.runFor(12000);
  await foto(page, "4-otra-cuenta");
  await hueco(page).getByRole("button", { name: "Revisar" }).click();
  await confirmar();
  await page.evaluate(() => { insurancePolicies()[0].premium = 430; saveScenarioSettings(); });
  await repintar();
  await expect(hueco(page)).toContainText(/Lo confirmasteis, pero ya no coincide: 410\s€ en la previsión y 430\s€ en el seguro\./);
  await foto(page, "5-importe");
  await hueco(page).getByRole("button", { name: "Quitar la confirmación" }).click();
  await expect(hueco(page)).toContainText("Sin confirmar");
});

test("sin pago parecido lo dice y lleva al plan; dos seguros no comparten pago; lo guardado ilegible no se toca", async ({ page }) => {
  test.setTimeout(45000);
  await preparar(page, { polizas: [HOGAR, { ...HOGAR, id: "segunda", name: "Seguro de la casa" }, { ...HOGAR, id: "vida", name: "Vida", renewalDate: "2027-09-05", premium: 999 }], partidas: PARTIDAS });
  await expect(hueco(page, "vida")).toContainText("No hay ningún pago parecido en septiembre");
  await expect(hueco(page, "vida").getByRole("button", { name: /Ver el plan de septiembre/ })).toBeVisible();
  for (const [id, texto] of [["hogar", "Sí, ya está contado"]]) {
    await hueco(page, id).getByRole("button", { name: "Comprobarlo" }).click();
    await hueco(page, id).getByRole("radio", { name: /Seguro hogar/ }).check();
    await hueco(page, id).getByRole("combobox").selectOption("CaixaBank");
    await hueco(page, id).getByRole("button", { name: "Es este pago" }).click();
    await expect(hueco(page, id)).toContainText(texto);
  }
  await expect(hueco(page, "segunda"), "el pago ya confirmado deja de proponerse").toContainText("No hay ningún pago parecido");
  await page.evaluate(() => { scenarioSettings.vencimientoVinculos = { version: 9 }; saveScenarioSettings(); renderMapaPagos(mapaPagosEngine()); });
  await expect(hueco(page)).toContainText("No se pueden leer las confirmaciones guardadas. No se ha cambiado nada.");
  await expect(hueco(page).getByRole("button")).toHaveCount(0);
  expect(await vinculos(page)).toEqual({ version: 9 });
});
