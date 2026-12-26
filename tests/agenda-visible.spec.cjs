const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// 25/12/2026 · La Agenda y sus tres acciones, siempre en Plan › Agenda (sin ?v3=1, sin ?agenda=1 y sin Tabler); lo que sigue en prueba, no. Con la demo.
async function abrir(page, query = "") {
  await page.goto(`/index.html${query}#plan`);
  await page.waitForFunction(() => typeof monthByKey === "function" && baseData?.monthlyPlanning?.months?.length);
  await page.locator('[data-plan-tab="agenda"]').click();
}
const lineaDe = (page, id) => page.locator(`[data-prevision-v2-agenda-item="${id}"]`);

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`la Agenda sale sola, cambia un importe con su efecto delante, sigue al recargar y se deshace, a ${viewport.width} px`, { tag: viewport.width === 390 ? ["@safari"] : [] }, async ({ page }) => {
    test.setTimeout(75000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.setViewportSize(viewport);
    await abrir(page);
    const agenda = page.locator("#planPrevisionV2 .prev-v2-agenda");
    await expect(agenda).toBeVisible();
    await expect(page.locator("#planPrevisionV2 .prev-v2-viene"), "«Lo que viene» sigue").toHaveCount(1);
    await expect(page.locator(".agenda-fecha-libro"), "sin fechas movidas, la lista no ocupa sitio").toBeHidden();
    await expect(page.locator(".agenda-cierres, [data-agenda-naturaleza], [data-agenda-fijar], [data-fiabilidad]"), "lo que sigue en prueba no sale").toHaveCount(0);
    const antes = await page.evaluate(() => {
      const item = previsionV2AgendaDatos().datos.items.find((i) => i.kind === "outflow" && i.serie);
      return { id: item.id, clave: `${item.serie}|${item.mes}`, importe: item.amount, bruto: JSON.stringify([seriesOverrides, previsionV2LibroLeer()]) };
    });
    await lineaDe(page, antes.id).click();
    const hoja = page.locator("[data-agenda-hoja]:visible");
    await expect(hoja.locator("summary")).toHaveText(["Mover fecha · Solo esta vez", "Cambiar importe · Solo esta vez", /^Registrar pago/]);
    const caja = hoja.locator("[data-importe]");
    await caja.locator("summary").click();
    await caja.locator("[data-registrar-importe]").fill(String(Math.round(antes.importe) + 10));
    await caja.locator('[data-importe-accion="ver"]').click();
    await expect(caja.locator("[data-importe-resumen]"), "el efecto, antes de aplicar").toContainText("Punto más bajo");
    for (const boton of await caja.locator("button:visible, summary, input").all()) expect((await boton.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => JSON.stringify([seriesOverrides, previsionV2LibroLeer()])), "ver no guarda").toBe(antes.bruto);
    await caja.locator('[data-importe-accion="aplicar"]').click();
    expect(await page.evaluate((c) => previsionV2AgendaDatos().datos.items.find((i) => `${i.serie}|${i.mes}` === c).amount, antes.clave)).toBe(Math.round(antes.importe) + 10);
    await page.reload();
    await page.locator('[data-plan-tab="agenda"]').click();
    expect(await page.evaluate(() => previsionV2LibroHtml()), "también en «Ajustes hechos», cuando hay extractos que contrastar").toContain("Ajustes hechos (1)");
    const libro = page.locator("[data-importe-libro]");
    await libro.locator("summary").click();
    await libro.locator("[data-importe-volver]").click();
    expect(await page.evaluate((c) => previsionV2AgendaDatos().datos.items.find((i) => `${i.serie}|${i.mes}` === c).amount, antes.clave)).toBe(antes.importe);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sin desbordar").toBe(true);
    expect(errores).toEqual([]);
  });
}

for (const [nombre, query] of [["claro", ""], ["oscuro", ""], ["Tabler", "?tema=tabler"], ["marino", "?tema=tabler&variante=marino"]]) {
  test(`las acciones de la Agenda se leen bien: ${nombre}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await abrir(page, query);
    if (nombre === "oscuro") await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
    await page.locator("[data-prevision-v2-agenda-item]").first().click();
    const hoja = page.locator("[data-agenda-hoja]:visible");
    await hoja.locator("details").last().locator("summary").click();
    await expect(hoja.locator("fieldset")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include("#planPrevisionV2 .prev-v2-agenda").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.failureSummary).join(" ")}`)).toEqual([]);
  });
}

test("en el tema clásico la previsión es la de siempre", async ({ page }) => {
  await page.goto("/index.html?tema=clasico#plan");
  await page.waitForFunction(() => typeof monthByKey === "function" && baseData?.monthlyPlanning?.months?.length);
  await expect(page.locator('[data-plan-tab="agenda"]'), "sin pestaña Agenda").toBeHidden();
  await page.evaluate(() => setPlanTab("agenda"));
  await expect(page.locator('[data-plan-tab="prevision"]'), "quien la pida va a Previsión").toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#planPrevisionTable")).toBeVisible();
  await expect(page.locator(".prev-v2-agenda")).toHaveCount(0);
});

test("mover una fecha avisa si deja la previsión bajo el suelo; «Deshacer» devuelve el foco al movimiento", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 3, 9, 0, 0) });
  await abrir(page);
  // Un cobro y un pago inventados del mismo importe: si el cobro de diciembre se retrasa, el pago de enero cae antes y el punto más bajo baja.
  const clave = await page.evaluate(() => {
    customPlanningRows.push({ id: "cobro-suelo", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro inventado", monthKey: "2026-12", plannedValue: 9000 });
    customPlanningRows.push({ id: "pago-suelo", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Pago inventado", monthKey: "2027-01", plannedValue: 9000 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    return "income|cobro-suelo";
  });
  const fila = await page.evaluate((c) => { const i = previsionV2AgendaDatos().datos.items.find((x) => x.serie === c); return { id: i.id, date: i.date }; }, clave);
  const mover = async (to) => {
    if (await lineaDe(page, fila.id).getAttribute("aria-expanded") !== "true") await lineaDe(page, fila.id).click();
    const caja = page.locator("[data-agenda-hoja]:visible [data-fecha-item]");
    if (await caja.getAttribute("open") === null) await caja.locator("summary").click();
    await caja.locator("input").fill(to);
    await caja.locator('[data-fecha-accion="ver"]').click();
    return caja;
  };
  const { minimo, to } = await page.evaluate(({ c, from }) => {
    const O = FinanceCanonicalOcurrencias;
    const destino = "2027-01-10";
    const a = O.avisoMinimo({ rows: llegaraTardeFilas(), today: isoLocalDate(new Date()), serie: c, kind: "income", from, to: destino });
    return { minimo: a, to: destino };
  }, { c: clave, from: fila.date });
  expect(minimo.cambia, "retrasarlo mueve el punto más bajo").toBe(true);
  let caja = await mover(to);
  await expect(caja.locator('[data-fecha-accion="ver"]')).toHaveText("Confirmar cambio");
  await expect(caja.locator('[role="status"]')).not.toContainText("vuestro suelo");
  await page.evaluate((m) => { state.liquidityFloor = Math.floor(m) + 100; }, minimo.despues.importe);
  await caja.locator("input").fill(to);
  await caja.locator('[data-fecha-accion="cancelar"]').click();
  caja = await mover(to);
  await expect(caja.locator('[role="status"]')).toContainText(/Quedaría \d+\s€ por debajo de vuestro suelo de/);
  await expect(caja.locator('[data-fecha-accion="ver"]')).toHaveText("Confirmar aunque baje del suelo");
  await page.evaluate(() => { window.__ojo = FinanceOcultarCifras.activo; FinanceOcultarCifras.activo = () => true; });
  await caja.locator('[data-fecha-accion="cancelar"]').click();
  caja = await mover(to);
  await expect(caja.locator('[role="status"]'), "con el ojo también avisa, sin cifras").toContainText("Quedaría por debajo de vuestro suelo.");
  await expect(caja.locator('[data-fecha-accion="ver"]')).toHaveText("Confirmar aunque baje del suelo");
  await page.evaluate(() => { FinanceOcultarCifras.activo = window.__ojo; });
  // La cuenta corriente, aparte: con el total holgado y el mínimo de la cuenta justo por encima de donde quedaría, avisa ella.
  const cuenta = await page.evaluate(({ c, from, to: destino }) => {
    const rows = llegaraTardeFilas();
    const e = rows.find((r) => r.date === from).events.find((x) => x.serie === c);
    const hoy = isoLocalDate(new Date());
    const medir = (filas) => previsionV2VistaMedir(filas.filter((r) => r.date >= from && r.date < destino), hoy).check.low; // los días que cambian
    return { antes: medir(rows), despues: medir(FinanceCanonicalOcurrencias.desplazarSerie(rows, { from, to: destino, amount: e.amount, kind: "income", accountId: e.accountId })) };
  }, { c: clave, from: fila.date, to });
  expect(cuenta.despues, "retrasarlo baja la cuenta corriente").toBeLessThan(cuenta.antes - 1);
  const revisar = async (reserva, suelo) => {
    await page.evaluate(({ r, s }) => { state.operatingReserve = r; state.liquidityFloor = s; }, { r: reserva, s: suelo });
    await caja.locator('[data-fecha-accion="cancelar"]').click();
    caja = await mover(to);
  };
  const reserva = Math.max(1, Math.floor(cuenta.despues) + 50);
  await revisar(reserva, 0);
  await expect(caja.locator('[role="status"]')).toContainText(/La cuenta corriente quedaría [\d.]+\s€ por debajo de su mínimo de/);
  await expect(caja.locator('[role="status"]')).not.toContainText("vuestro suelo");
  await expect(caja.locator('[data-fecha-accion="ver"]')).toHaveText("Confirmar aunque baje del mínimo");
  // Un mínimo peor meses después no puede callar el hueco de ahora.
  await page.evaluate(() => {
    customPlanningRows.push({ id: "pago-lejano", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Pago lejano inventado", monthKey: "2027-10", plannedValue: 60000 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
  });
  const lejos = await page.evaluate(({ from, to: destino }) => {
    const hoy = isoLocalDate(new Date());
    const baja = previsionV2VistaMedir(llegaraTardeFilas(), hoy).check;
    return { low: baja.low, fuera: baja.lowDate < from || baja.lowDate > destino };
  }, { from: fila.date, to });
  expect(lejos.fuera && lejos.low < cuenta.despues, "el peor día del año queda fuera del tramo").toBe(true);
  caja = page.locator("[data-agenda-hoja]:visible [data-fecha-item]");
  caja = await mover(to);
  await expect(caja.locator('[role="status"]')).toContainText(/La cuenta corriente quedaría [\d.]+\s€ por debajo de su mínimo de/);
  await revisar(0, 0);
  await expect(caja.locator('[role="status"]'), "sin reserva operativa no hay mínimo que avisar").not.toContainText("cuenta corriente");
  await expect(caja.locator('[data-fecha-accion="ver"]')).toHaveText("Confirmar cambio");
  await caja.locator('[data-fecha-accion="ver"]').click();
  expect(await page.evaluate((c) => previsionV2AgendaDatos().datos.items.find((i) => i.serie === c)?.date ?? "", clave)).not.toBe(fila.date);
  await page.evaluate(() => handleUndoToastClick());
  await expect(page.locator("[data-prevision-v2-agenda-item]:focus")).toContainText("Cobro inventado");
});

test("adelantar un pago avisa aunque su día de antes ya cierre más bajo por otro cargo", async ({ page }) => {
  await page.clock.install({ time: new Date(2027, 0, 5, 9, 0, 0) });
  await abrir(page);
  const r = await page.evaluate(() => {
    ["Pago que se adelanta", "Pago grande inventado"].forEach((label, i) => customPlanningRows.push({ id: `adelanto-${i}`, custom: true, kind: "expense", sectionName: "Gastos fijos", label, monthKey: "2027-01", plannedValue: i ? 9000 : 700 }));
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    const serie = "expense|adelanto-0";
    const from = previsionV2AgendaDatos().datos.items.find((x) => x.serie === serie).date;
    const hoy = isoLocalDate(new Date());
    const vispera = Math.min(...llegaraTardeFilas().filter((x) => x.date >= hoy && x.date < from).map((x) => x.total));
    const mover = () => agendaFechaBajoSuelo({ serie, kind: "outflow", from, to: hoy });
    state.operatingReserve = 0;
    state.liquidityFloor = Math.floor(vispera) - 300; // hoy se cumple; con el pago de 700 € adelantado, no
    const justo = mover();
    state.liquidityFloor = Math.floor(vispera) - 800;
    return { from, hoy, justo, holgado: mover(), cierre: llegaraTardeFilas().find((x) => x.date === from).total, vispera };
  });
  expect(r.from > r.hoy && r.cierre < r.vispera - 700, "el día de antes ya cierra más bajo que el hueco").toBe(true);
  expect(r.justo).toMatch(/Quedaría (399|400|401)\s€ por debajo de vuestro suelo/);
  expect(r.holgado).toBe("");
});
