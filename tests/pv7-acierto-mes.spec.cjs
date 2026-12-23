const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// PV-7 (23/12/2026) · «¿Acertó la previsión?» con la app entera: la foto la toma la app en diciembre y en febrero se compara con los movimientos. Datos FICTICIOS.
const tarjeta = (page) => page.locator(".acierto-mes");

/** Toma la foto de enero en diciembre y abre la app en febrero, con unos movimientos hechos a partir de la foto. */
async function enFebrero(page, { cubierto = true } = {}) {
  await page.clock.install({ time: new Date("2026-12-23T10:00:00") });
  await page.goto("/index.html#plan");
  await expect.poll(() => page.evaluate(() => (localStorage.getItem(storageKey("foto-mes")) || "").includes('"2027-01"')), { timeout: 45000 }).toBe(true);
  await page.locator('[data-plan-tab="prevision"]').click();
  await page.evaluate(() => previsionV2Render());
  await expect(tarjeta(page)).toContainText("Enero será el primer mes que se podrá medir");
  await page.clock.setSystemTime(new Date("2027-02-08T10:00:00"));
  await page.reload();
  await expect.poll(() => page.evaluate(() => typeof appReady === "undefined" || Boolean(canonicalDailyEngineRuns.active?.rows?.length)), { timeout: 45000 }).toBe(true);
  await page.locator('[data-plan-tab="prevision"]').click();
  return page.evaluate((visto) => {
    const lineas = fotoMesLee(localStorage.getItem(storageKey("foto-mes")))["2027-01"].lineas;
    const mas = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
    const veces = {};
    lineas.forEach(([s]) => { veces[s] = (veces[s] || 0) + 1; });
    const unicas = lineas.filter(([s, f]) => veces[s] === 1 && f <= "2027-01-25").sort((a, b) => b[2] - a[2]);
    // El primero llega tarde, el segundo por otro importe, el tercero no llega, el cuarto tiene un cargo sin partida que se le parece; los demás, bien.
    const [tarde, otro, no, duda] = unicas;
    baseData.transactions = baseData.transactions.filter((t) => String(t.date).slice(0, 7) < "2027-01");
    const mete = (serie, date, importe, conPartida = true) => {
      const tipo = serie.split("|")[0];
      const tx = { date, month: date.slice(0, 7), amount: tipo === "income" ? importe : -importe, movement: `Ficticio ${serie} ${conPartida}`, details: "", balance: 0 };
      baseData.transactions.push(tx);
      if (conPartida) movementMappings[transactionIdentity(tx)] = { kind: tipo, rowKey: serie };
    };
    lineas.forEach((l) => {
      const [serie, fecha, importe] = l;
      if (l === no) return;
      if (l === duda) mete(serie, fecha, importe, false);
      else if (l === tarde) mete(serie, mas(fecha, 5), importe);
      else if (l === otro) mete(serie, fecha, round2(importe * 1.2));
      else mete(serie, fecha, importe);
    });
    const cuentas = [...new Set(["CaixaBank", ...baseData.transactions.map((t) => coberturaCuentaDe(t))])];
    if (visto) coberturaGuardar({ version: 1, ranges: cuentas.map((account) => ({ account, from: "2026-01-01", to: "2027-02-05", source: "declarado" })) });
    else { baseData.transactions = baseData.transactions.filter((t) => t.date < "2027-01-01"); coberturaGuardar({ version: 1, ranges: [] }); }
    applicationRenderRevision += 1;
    refreshAllSectionsAfterDataChange();
    const nombre = ([s]) => displayLabelForRow(rowForSeriesKey(s));
    return { n: lineas.length, tarde: nombre(tarde), otro: nombre(otro), no: nombre(no), duda: nombre(duda) };
  }, cubierto);
}

test("en febrero dice cuántos de enero acertaron, enseña los que no y deja aparte lo que no se puede comprobar", async ({ page }) => {
  test.setTimeout(150000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  const d = await enFebrero(page);
  await expect(tarjeta(page)).toContainText(`En enero, ${d.n - 4} de ${d.n - 1} cobros y pagos comprobados llegaron como decía la previsión; 1 queda sin comprobar.`);
  const fila = (estado) => tarjeta(page).locator(`[data-acierto-estado="${estado}"]`);
  await expect(fila("otro-dia")).toContainText(d.tarde);
  await expect(fila("otro-dia")).toContainText("5 días más tarde");
  await expect(fila("otro-dia")).toContainText("(día estimado)");
  await expect(fila("otro-importe")).toContainText(d.otro);
  await expect(fila("no-llego")).toContainText(d.no);
  await tarjeta(page).locator("summary").click();
  await expect(fila("sin-comprobar")).toContainText(d.duda);
  await expect(fila("sin-comprobar")).toContainText("puede ser este");
  await page.evaluate(() => previsionV2Render());
  await expect(fila("sin-comprobar")).toBeVisible(); // sigue abierto al repintar
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await tarjeta(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    if (process.env.CAPTURAS) await tarjeta(page).screenshot({ path: `${process.env.CAPTURAS}/acierto-${width}.png` });
  }
  expect(errores).toEqual([]);
});

test("en Cierre, la misma frase en una línea, con el enlace a Previsión", async ({ page }) => {
  test.setTimeout(150000);
  const d = await enFebrero(page);
  await page.evaluate(() => { location.hash = "#cierre"; });
  const linea = page.locator("[data-acierto-cierre]");
  await expect(linea).toContainText(`En enero, ${d.n - 4} de ${d.n - 1}`, { timeout: 20000 });
  await linea.locator("a").click();
  await expect(tarjeta(page)).toBeVisible();
});

test("sin extractos de enero no se afirma nada", async ({ page }) => {
  test.setTimeout(150000);
  const d = await enFebrero(page, { cubierto: false });
  await expect(tarjeta(page)).toContainText(`Aún no se puede medir enero: de ${d.n} cobros y pagos previstos`);
  await expect(tarjeta(page).locator('[data-acierto-estado="no-llego"]')).toHaveCount(0);
  await page.evaluate(() => { location.hash = "#cierre"; });
  await expect(page.locator("#cierreAprendizaje")).not.toBeEmpty({ timeout: 20000 });
  await expect(page.locator("[data-acierto-cierre]")).toHaveCount(0);
});
