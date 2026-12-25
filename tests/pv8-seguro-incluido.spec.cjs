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

test("confirmar un seguro: propone la cuenta sin confirmarla, lo guarda, aguanta recargar y se puede deshacer", { tag: "@safari" }, async ({ page }) => {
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
  await expect(hueco(page)).toContainText("Propuesta: el último cargo de esta partida, del 5 de marzo de 2026, salió de Mediolanum.");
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
  await expect(hueco(page)).toContainText(/Lo confirmasteis, pero ya no coincide: 410\s€ en la partida y 430\s€ en el seguro\./);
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
  await expect(hueco(page, "segunda"), "el pago ya confirmado deja de proponerse").toContainText("El pago parecido de marzo de 2027 ya está confirmado para otro seguro.");
  await page.evaluate(() => { scenarioSettings.vencimientoVinculos = { version: 9 }; saveScenarioSettings(); renderMapaPagos(mapaPagosEngine()); });
  await expect(hueco(page)).toContainText("No se pueden leer las confirmaciones guardadas. No se ha cambiado nada.");
  await expect(hueco(page).getByRole("button")).toHaveCount(0);
  expect(await vinculos(page)).toEqual({ version: 9 });
  // Cada causa, con su nombre y sin aconsejar borrar un seguro: con el identificador repetido, quitar uno quita los dos.
  const ver = (cambio) => page.evaluate((c) => {
    scenarioSettings.vencimientoVinculos = { version: 1, vinculos: [{ origen: { tipo: "objetivo", id: "vida", mes: "2027-09" }, destino: { serie: "x|y", mes: "2027-09" } }], cuentas: [] };
    if (c === "repetido") insurancePolicies().find((p) => p.id === "segunda").id = "hogar";
    if (c === "sin-prevision") canonicalDailyEngineRuns = { base: null, active: null, planned: null };
    mapaPagosSeguros(qs("mapaPagosCuerpo"));
    seguroIncluidoPintar(document);
  }, cambio);
  await ver("otro-tipo");
  await expect(hueco(page, "vida"), "un vínculo de otro tipo no es suyo").toContainText("No hay ningún pago parecido");
  await ver("repetido");
  await expect(hueco(page)).toContainText("hay otro seguro guardado con el mismo identificador. No borréis ninguno");
  await ver("sin-prevision");
  await expect(hueco(page, "vida")).toContainText("Todavía no se puede comprobar: la previsión no está calculada.");
});

const confirmarHogar = async (page, id = "hogar", nombre = /Seguro hogar/, cuenta = "CaixaBank") => {
  await hueco(page, id).getByRole("button", { name: "Comprobarlo" }).click();
  await hueco(page, id).getByRole("radio", { name: nombre }).check();
  await hueco(page, id).getByRole("combobox").selectOption(cuenta);
  await hueco(page, id).getByRole("button", { name: "Es este pago" }).click();
  await expect(hueco(page, id)).toContainText("Sí, ya está contado");
};

test("la inflación y el escenario no impiden confirmar ni desmienten lo confirmado: se compara con el plan", async ({ page }) => {
  test.setTimeout(45000);
  await preparar(page, { polizas: [HOGAR], partidas: PARTIDAS });
  const con = (datos) => page.evaluate((x) => {
    if (x.annualInflation) { qs("annualInflation").value = x.annualInflation; qs("annualInflation").dispatchEvent(new Event("input", { bubbles: true })); }
    if (x.escenario) applyScenario(x.escenario);
    refreshAllSectionsAfterDataChange();
    renderMapaPagos(mapaPagosEngine());
    return canonicalDailyEngineRuns.active.rows.flatMap((r) => r.events).find((e) => e.serie === "expense|p-hogar" && e.mes === "2027-03").amount;
  }, datos);
  expect(await con({ annualInflation: 3 }), "la previsión sí lleva la inflación").toBeGreaterThan(410);
  await confirmarHogar(page);
  await expect(hueco(page)).toContainText(/8 de marzo, 410\s€, desde CaixaBank/);
  expect(await con({ escenario: "prudente" }), "Prudente sube los gastos").toBeGreaterThan(413);
  await expect(hueco(page)).toContainText("Sí, ya está contado");
});

test("deshacer no borra lo que haya llegado después, y desde el Laboratorio en solo lectura no se guarda nada", async ({ page }) => {
  test.setTimeout(45000);
  await preparar(page, { polizas: [HOGAR], partidas: PARTIDAS });
  await confirmarHogar(page);
  const nube = await page.evaluate(() => { const v = structuredClone(scenarioSettings.vencimientoVinculos); v.cuentas.push({ tipo: "seguro", id: "de-la-nube", mes: "2027-05", cuenta: "CaixaBank", visto: { fecha: "", cuenta: "" } }); scenarioSettings.vencimientoVinculos = v; return v; });
  await page.getByRole("button", { name: "Deshacer" }).click();
  expect(await vinculos(page)).toEqual(nube);
  await expect(hueco(page), "a la vista, no solo para el lector de pantalla").toContainText("No se ha deshecho: las confirmaciones han cambiado después.");
  // Con el aviso a la vista, un error del formulario sale en su sitio y se anuncia.
  await page.evaluate(() => { seguroIncluidoAbierto = "hogar|2027-03"; scenarioSettings.vencimientoVinculos.vinculos = []; seguroIncluidoPintar(document); });
  await hueco(page).getByRole("button", { name: "Es este pago" }).click();
  await expect(hueco(page).getByRole("alert")).toHaveText("Elegid cuál de los pagos es.");
  await page.evaluate((v) => { seguroIncluidoAbierto = ""; scenarioSettings.vencimientoVinculos = v; seguroIncluidoPintar(document); }, nube);
  await page.evaluate(() => { laboratorioReadOnlySession = "plan"; });
  await hueco(page).getByRole("button", { name: "Quitar la confirmación" }).click();
  expect(await vinculos(page), "solo lectura").toEqual(nube);
  await expect(hueco(page)).toContainText("Sí, ya está contado");
});

test("al año siguiente propone el pago que se confirmó: un toque, sin confirmarlo solo, y no si algo no cuadra o se dijo que son dos", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(60000);
  const errores = await preparar(page, { polizas: [HOGAR], partidas: [{ id: "p-hogar", label: "Seguro hogar", monthKey: "2027-03", plannedValue: 410 }] });
  const guardado = { version: 1, vinculos: [{ origen: { tipo: "seguro", id: "hogar", mes: "2026-03" }, destino: { serie: "expense|p-hogar", mes: "2026-03" } }],
    cuentas: ["partida", "seguro"].map((tipo) => ({ tipo, id: tipo === "seguro" ? "hogar" : "expense|p-hogar", mes: "2026-03", cuenta: "Mediolanum", visto: { fecha: "", cuenta: "" } })) };
  const poner = (cambio = {}) => page.evaluate(({ guardado, cambio }) => {
    scenarioSettings.vencimientoVinculos = structuredClone(guardado);
    scenarioSettings.pagosDistintos = cambio.distintos || [];
    window.__cargos = cambio.cargos || [];
    insurancePolicies()[0].premium = cambio.prima || 410;
    saveScenarioSettings();
    renderMapaPagos(mapaPagosEngine());
    seguroIncluidoPintar(document);
    document.querySelectorAll("#mapaPagosCuerpo [data-seguro-id]").forEach((el) => { el.closest("details").open = true; });
  }, { guardado, cambio });
  const uno = () => hueco(page).getByRole("button", { name: "Sí, es el mismo" });
  await poner();
  await expect(hueco(page)).toContainText(/Sin confirmar\. En marzo de 2026 confirmasteis que era «Seguro hogar»\. Ahora está el \d+ de marzo, 410\s€, y saldría de Mediolanum, como entonces\./);
  expect(await vinculos(page), "proponer no confirma").toEqual(guardado);
  await foto(page, "12-otro-anio");
  expect((await new AxeBuilder({ page }).include('[data-seguro-id="hogar"]').analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.evaluate(() => { laboratorioReadOnlySession = "plan"; });
  await uno().click();
  expect(await vinculos(page), "solo lectura").toEqual(guardado);
  await page.evaluate(() => { laboratorioReadOnlySession = null; });
  await uno().click();
  await expect(hueco(page)).toContainText(/Sí, ya está contado.*desde Mediolanum/);
  await expect(hueco(page).getByRole("button").first()).toBeFocused();
  expect((await vinculos(page)).vinculos, "el del año pasado se conserva").toHaveLength(2);
  await page.evaluate(() => handleUndoToastClick());
  expect(await vinculos(page)).toEqual(guardado);
  await hueco(page).getByRole("button", { name: "Elegir otro" }).click();
  await expect(hueco(page).getByRole("radio")).toHaveCount(1);
  await hueco(page).getByRole("button", { name: "Cancelar" }).click();
  // El último cargo de la partida puede ser de otro seguro: si no es la cuenta de entonces, se dicen las dos y no hay un toque.
  const cargo = (cuenta) => [{ fecha: "2026-12-05", cuenta, serie: "expense|p-hogar" }];
  await poner({ cargos: cargo("CaixaBank") });
  await expect(hueco(page)).toContainText("Se pagó desde Mediolanum, pero el último cargo de esa partida salió de CaixaBank.");
  await expect(uno()).toHaveCount(0);
  await foto(page, "14-otro-anio-cuenta");
  await poner({ cargos: cargo("Mediolanum") });
  // Un cargo nuevo entre lo que se ve y el toque: no se confirma, se dice y el foco se queda en la tarjeta.
  await page.evaluate((c) => { window.__cargos = c; }, cargo("CaixaBank"));
  await uno().click();
  await expect(hueco(page)).toContainText("Los datos han cambiado. No se ha confirmado nada: comprobadlo otra vez.");
  await expect(hueco(page).getByRole("button").first()).toBeFocused();
  expect(await vinculos(page)).toEqual(guardado);
  await page.evaluate((c) => { window.__cargos = c; seguroIncluidoPintar(document); }, cargo("Mediolanum"));
  await expect(hueco(page), "con el aviso anterior a la vista, el toque vale").toContainText("Los datos han cambiado");
  await page.evaluate(() => { seguroIncluidoAviso = { clave: "", texto: "" }; }); // como tras tocar otra tarjeta: el aviso sigue pintado aquí
  await page.evaluate(() => { globalThis.FinanceOcultarCifras.alternar(); });
  await expect(hueco(page)).toContainText("•••");
  await uno().click();
  await expect(hueco(page)).toContainText(/Sí, ya está contado.*desde Mediolanum/);
  await expect(hueco(page).getByRole("button").first(), "con las cifras ocultas tampoco se pliega").toBeFocused();
  await page.evaluate(() => { globalThis.FinanceOcultarCifras.alternar(); });
  // Un vínculo con el mes o la cuenta mal guardados no se enseña ni estropea nada.
  for (const mes of ["", "0", ["2026-03"]]) {
    await page.evaluate(({ g, mes }) => { g.vinculos.push({ origen: { tipo: "seguro", id: "hogar", mes }, destino: { serie: "expense|p-hogar", mes } }); g.cuentas.forEach((c) => { c.cuenta = "checking"; }); scenarioSettings.vencimientoVinculos = g; window.__cargos = []; seguroIncluidoPintar(document); }, { g: guardado, mes });
    await expect(hueco(page)).toContainText("En marzo de 2026 confirmasteis que era «Seguro hogar».");
    await expect(uno()).toHaveCount(0);
  }
  await poner({ cargos: ["CaixaBank", "Mediolanum"].map((cuenta) => ({ fecha: "2026-12-05", cuenta, serie: "expense|p-hogar" })) });
  await expect(uno(), "dos cuentas ese día: no se elige").toHaveCount(0);
  await expect(hueco(page).getByRole("button", { name: "Comprobarlo" })).toBeVisible();
  await poner({ prima: 430 });
  await expect(hueco(page)).toContainText(/Esta vez no coincide: 410\s€ en la partida y 430\s€ en el seguro\./);
  await expect(uno()).toHaveCount(0);
  await foto(page, "13-otro-anio-importe");
  await poner({ distintos: ["policy:hogar>expense|p-hogar"] });
  await expect(hueco(page), "dijo que son dos: no se insiste").toContainText("Sin confirmar. Hay un pago parecido");
  expect(errores).toEqual([]);
});

test("con un movimiento de verdad propone la cuenta elegida al importar, y dos seguros de una partida no se estropean", async ({ page }) => {
  test.setTimeout(45000);
  await preparar(page, { polizas: [HOGAR, { id: "auto", name: "Seguro de auto", renewalDate: "2027-09-05", premium: 300 }], partidas: [] });
  await page.evaluate(() => {
    // Una partida con dos pagos: 410 en marzo y 300 en septiembre. El cargo se clasifica con su regla, como al importar.
    const fila = planningSectionsForMonth("expense", monthByKey("2027-03")).flatMap((s) => s.rows.map((row) => ({ s, row }))).find(({ s, row }) => !row.custom && !isVariableOperationalRow(row) && !isFinancingPlanningRow(s, row) && planningSectionsForMonth("expense", monthByKey("2027-09")).some((x) => x.rows.some((y) => y.id === row.id))).row;
    const serie = seriesKeyForRow(fila);
    rowLabelOverrides[serie] = "Seguro";
    seriesOverrides[`${serie}|2027-03`] = { planned: 410 };
    seriesOverrides[`${serie}|2027-09`] = { planned: 300 };
    const cargo = { date: "2026-03-05", month: "2026-03", movement: "RECIBO SEGURO FICTICIO", details: "", amount: -400, balance: 900, account: "Mediolanum" };
    baseData.transactions = mergeTransactions(baseData.transactions || [], [cargo]);
    movementMappings[transactionIdentity(baseData.transactions.find((t) => t.movement === cargo.movement))] = { kind: "expense", rowKey: serie, updatedAt: "2026-12-10T09:00:00.000Z" };
    refreshMovementRollups();
    canonicalDailyEngineRuns = { base: null, active: null, planned: null };
    refreshAllSectionsAfterDataChange();
    renderMapaPagos(mapaPagosEngine());
    document.querySelectorAll("#mapaPagosCuerpo [data-seguro-id]").forEach((el) => { el.closest("details").open = true; });
  });
  await hueco(page).getByRole("button", { name: "Comprobarlo" }).click();
  await hueco(page).getByRole("radio", { name: /^Seguro/ }).check();
  await expect(hueco(page).getByRole("combobox")).toHaveValue("Mediolanum");
  await hueco(page).getByRole("button", { name: "Es este pago" }).click();
  await expect(hueco(page)).toContainText("desde Mediolanum");
  await confirmarHogar(page, "auto", /^Seguro/, "CaixaBank");
  await expect(hueco(page), "el otro sigue confirmado").toContainText("desde Mediolanum");
});

test("si el pago desaparece no ofrece «Revisar» en vano, y un fallo de descarga se puede reintentar", async ({ page, context }) => {
  test.setTimeout(45000);
  await context.route("**/views/seguro-incluido.js*", (route) => route.abort(), { times: 1 });
  await page.addInitScript(() => { try { Object.defineProperty(navigator, "serviceWorker", { value: undefined }); } catch { /* ya definido */ } });
  await preparar(page, { polizas: [HOGAR], partidas: PARTIDAS.slice(0, 1) });
  await expect(hueco(page)).toContainText("No se pudo comprobar");
  await hueco(page).getByRole("button", { name: "Reintentar" }).click();
  await expect(hueco(page)).toContainText("Sin confirmar");
  await confirmarHogar(page);
  await page.evaluate(() => { customPlanningRows = customPlanningRows.filter((r) => r.id !== "p-hogar"); saveCustomPlanningRows(); canonicalDailyEngineRuns = { base: null, active: null, planned: null }; refreshAllSectionsAfterDataChange(); renderMapaPagos(mapaPagosEngine()); });
  await expect(hueco(page)).toContainText("El pago que confirmasteis ya no está en la previsión.");
  await expect(hueco(page).getByRole("button", { name: "Revisar" })).toHaveCount(0);
  await expect(hueco(page).getByRole("button", { name: /Ver el plan de marzo/ })).toBeVisible();
});

test("al confirmar, el mapa deja de tomar otro pago parecido por este seguro y corrige su total", async ({ page }) => {
  test.setTimeout(60000);
  const errores = await preparar(page, { polizas: [HOGAR], partidas: [{ id: "p-abu", label: "Seguro de hogar de los abuelos", monthKey: "2027-03", plannedValue: 412 }, { id: "p-rec", label: "Recibo anual", monthKey: "2027-03", plannedValue: 410 }] });
  const total = () => page.evaluate(() => mapaPagosBuild(mapaPagosEngine()).months.find((m) => m.monthKey === "2027-03").total);
  const pago = page.locator('#mapaPagosCuerpo .mpg-item:has([data-seguro-id="hogar"])');
  await expect(pago).toContainText("Parece el mismo pago que «Seguro de hogar de los abuelos»");
  await foto(page, "7-parece");
  const mal = await total();
  await confirmarHogar(page, "hogar", /Recibo anual/, "CaixaBank");
  await expect(pago).toContainText("Es «Recibo anual», del plan de gastos, como confirmasteis: se cuenta una sola vez.");
  expect(await total(), "vuelve a contar el otro (412) y quita el suyo (410)").toBe(mal + 2);
  await expect(hueco(page).getByRole("button").first()).toBeFocused();
  await foto(page, "8-confirmado");
  expect(errores).toEqual([]);
});

test("«Son dos pagos distintos»: cuenta los dos, también tras recargar, y se vuelve atrás sin tocar la previsión", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(60000);
  const errores = await preparar(page, { polizas: [HOGAR], partidas: [{ id: "p-col", label: "Colegio trimestre", monthKey: "2027-03", plannedValue: 412 }] });
  const leer = () => page.evaluate(() => ({ marzo: mapaPagosBuild(mapaPagosEngine()).months.find((m) => m.monthKey === "2027-03").total, caja: JSON.stringify(canonicalDailyEngineRuns.active.rows.map((r) => r.total)) }));
  const pago = page.locator('#mapaPagosCuerpo .mpg-item:has([data-seguro-id="hogar"])');
  const inicio = await leer();
  await foto(page, "9-parece-uno");
  await page.evaluate(() => { window.__guardia = laboratorioWriteGuard; laboratorioWriteGuard = () => true; });
  await pago.getByRole("button", { name: "Son dos pagos distintos" }).click();
  expect(await leer(), "Laboratorio").toEqual(inicio);
  await page.evaluate(() => { laboratorioWriteGuard = window.__guardia; });
  await pago.getByRole("button", { name: "Son dos pagos distintos" }).click();
  await expect(pago).toContainText("«Colegio trimestre», del plan de gastos, es otro pago, como dijisteis: se cuentan los dos.");
  await expect(pago.getByRole("button", { name: "Volver a contarlos como uno" })).toBeFocused();
  const dos = { ...inicio, marzo: inicio.marzo + 412 };
  expect(await leer()).toEqual(dos);
  await foto(page, "10-son-dos");
  const aviso = await page.locator("#undoToast").boundingBox();
  expect([aviso.x >= 0, aviso.x + aviso.width <= ANCHO, aviso.height < 110], "el aviso largo se lee en pocas líneas y no se sale").toEqual([true, true, true]);
  if (process.env.FOTOS) await page.locator("#undoToast").screenshot({ path: `${process.env.FOTOS}/11-aviso-${ANCHO}.png` });
  const axe = await new AxeBuilder({ page }).include("#mapaPagosCuerpo").analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.evaluate(() => handleUndoToastClick());
  expect(await leer(), "Deshacer").toEqual(inicio);
  expect(await page.evaluate(() => "pagosDistintos" in scenarioSettings), "sin rastro").toBe(false);
  await pago.getByRole("button", { name: "Son dos pagos distintos" }).click();
  await page.reload();
  await listo(page);
  await verMapa(page);
  expect((await leer()).marzo).toBe(dos.marzo);
  await pago.getByRole("button", { name: "Volver a contarlos como uno" }).click();
  expect((await leer()).marzo).toBe(inicio.marzo);
  await expect(pago.getByRole("button", { name: "Son dos pagos distintos" })).toBeFocused();
  expect(errores).toEqual([]);
});

test("confirmar que es el mismo pago retira el «son dos»: si luego cambia la prima no se resucita; Deshacer repone las dos cosas", async ({ page }) => {
  test.setTimeout(60000);
  await preparar(page, { polizas: [HOGAR], partidas: [{ id: "p-rec", label: "Recibo anual", monthKey: "2027-03", plannedValue: 410 }] });
  const pago = page.locator('#mapaPagosCuerpo .mpg-item:has([data-seguro-id="hogar"])');
  const distintos = () => page.evaluate(() => scenarioSettings.pagosDistintos);
  await pago.getByRole("button", { name: "Son dos pagos distintos" }).click();
  expect(await distintos()).toEqual(["policy:hogar>expense|p-rec"]);
  await confirmarHogar(page, "hogar", /Recibo anual/, "CaixaBank");
  expect(await distintos()).toBeUndefined();
  await page.evaluate(() => handleUndoToastClick());
  expect(await distintos()).toEqual(["policy:hogar>expense|p-rec"]);
  expect(await vinculos(page)).toBeUndefined();
  await confirmarHogar(page, "hogar", /Recibo anual/, "CaixaBank");
  await page.evaluate(() => { insurancePolicies()[0].premium = 414; saveScenarioSettings(); renderMapaPagos(mapaPagosEngine()); });
  await expect(pago).not.toContainText("como dijisteis");
  // Un objetivo antiguo sin identificador: se cuenta, pero no se ofrece separarlo.
  const ofrecido = await page.evaluate(() => {
    const original = p2State;
    let n = 0;
    p2State = () => ({ ...original(), goals: [{ id: `goal-azar-${n += 1}`, name: "Viaje", target: 412, saved: 0, targetDate: "2027-03-20", type: "other", status: "active" }] });
    try { return mapaPagosBuild(mapaPagosEngine()).months.flatMap((m) => m.items).filter((i) => i.kind === "goal").map((i) => i.id); } finally { p2State = original; }
  });
  expect(ofrecido).toEqual(["goal:objetivo-0"]);
});

test("un pago confirmado de «Gastos variables» también deja de restarse, y un vínculo roto no estropea los demás", async ({ page }) => {
  test.setTimeout(45000);
  const errores = await preparar(page, { polizas: [HOGAR], partidas: [{ id: "p-var", label: "Recibo anual", monthKey: "2027-03", plannedValue: 410, sectionName: "Gastos variables" }] });
  const falta = () => page.evaluate(() => FinanceCanonicalLargePayments.provisions({ items: mapaPagosBuild(mapaPagosEngine()).months.flatMap((m) => m.items), today: "2027-01-10", horizonEnd: "2027-12-31" }).items.some((i) => i.id.startsWith("policy:hogar")));
  expect(await falta()).toBe(true);
  await confirmarHogar(page, "hogar", /Recibo anual/, "CaixaBank");
  expect(await falta()).toBe(false);
  await page.evaluate(() => scenarioSettings.vencimientoVinculos.vinculos.unshift({ origen: { tipo: "seguro" } }, null));
  expect(await falta()).toBe(false);
  await page.evaluate(() => { scenarioSettings.vencimientoVinculos.version = 9; });
  expect(await falta()).toBe(true);
  expect(errores).toEqual([]);
});

test("si la tarjeta lo da por contado con lo anotado con tarjeta, el mapa también; y solo remite arriba si allí se puede comprobar", async ({ page }) => {
  test.setTimeout(45000);
  const errores = await preparar(page, { polizas: [HOGAR], partidas: [{ id: "p-col", label: "Colegio", monthKey: "2027-03", plannedValue: 405 }] });
  const texto = () => page.evaluate(() => mapaPagosBodyHtml(mapaPagosEngine()));
  expect(await texto()).toContain("el total se quedaría corto.");
  await page.evaluate(() => { const antes = forwardPlanningInfo; forwardPlanningInfo = (row, month) => (row.id === "p-col" && month.key === "2027-03" ? { ...antes(row, month), value: 410 } : antes(row, month)); refreshAllSectionsAfterDataChange(); });
  await confirmarHogar(page, "hogar", /Colegio/, "CaixaBank");
  expect(await texto()).toContain("Es «Colegio», del plan de gastos, como confirmasteis");
  expect(errores).toEqual([]);
});
