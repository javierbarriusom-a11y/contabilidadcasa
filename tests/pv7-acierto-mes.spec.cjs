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

test("en febrero dice cuántos de enero acertaron, enseña los que no y deja aparte lo que no se puede comprobar", { tag: "@safari" }, async ({ page }) => {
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
  await expect(fila("no-aparece")).toContainText(d.no);
  await expect(fila("no-aparece")).toContainText("No aparece en enero");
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
  await page.evaluate(() => setPlanTab("mes")); // Plan estaba en otra pestaña: el enlace lleva a la tarjeta igual
  await linea.locator("button").click();
  await expect(tarjeta(page)).toBeVisible();
});

test("sin extractos de enero no se afirma nada", async ({ page }) => {
  test.setTimeout(150000);
  const d = await enFebrero(page, { cubierto: false });
  await expect(tarjeta(page)).toContainText(`Aún no se puede medir enero: de ${d.n} cobros y pagos previstos`);
  await expect(tarjeta(page).locator('[data-acierto-estado="no-aparece"]')).toHaveCount(0);
  await page.evaluate(() => { location.hash = "#cierre"; });
  await expect(page.locator("#cierreAprendizaje")).not.toBeEmpty({ timeout: 20000 });
  await expect(page.locator("[data-acierto-cierre]")).toHaveCount(0);
});

test("casos reales: cambio de mes, extracto que falta, partida borrada, anotado a mano, dividido, varias compras, otra cuenta y mes elegido", async ({ page }) => {
  test.setTimeout(150000);
  await enFebrero(page);
  const r = await page.evaluate(() => {
    const serie = "expense|e2e-acierto";
    customPlanningRows.push({ id: "e2e-acierto", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Recibo", monthKey: "2027-01", plannedValue: 750 });
    const cubre = (account, from, to, source = "declarado") => ({ account, from, to, source });
    const TODO = [cubre("CaixaBank", "2026-06-01", "2027-02-05")];
    const caso = ({ fecha = "2027-01-10", movs = [], rangos = TODO, serieFoto = serie, febrero, adelantado = 0 }) => {
      baseData.transactions = [];
      movementMappings = {};
      movs.forEach(({ date, importe = 750, source, account, mes, partes, sin }, i) => {
        const tx = { date, month: date.slice(0, 7), amount: -importe, movement: `Mov ${i}`, details: "", balance: 0, ...(source ? { source } : {}), ...(account ? { account } : {}) };
        baseData.transactions.push(tx);
        if (!sin) movementMappings[transactionIdentity(tx)] = { kind: "expense", rowKey: serie, ...(mes ? { f4: true, mes } : {}), ...(partes ? { split: partes.map((amount, n) => ({ rowKey: n ? baseSerie : serie, amount })) } : {}) };
      });
      coberturaGuardar({ version: 1, ranges: rangos });
      storageSet(storageKey("adelantos-hogar"), JSON.stringify({ adelantos: adelantado ? { [transactionIdentity(baseData.transactions[0])]: { importe: adelantado, quien: "Ana", fecha: "", estado: "pendiente", cobroId: "", gasto: 750, dia: fecha } } : {} }));
      const foto = (dia, tomadaEl) => ({ tomadaEl, lineas: [[serieFoto, dia, 750, "rule"]] });
      localStorage.setItem(storageKey("foto-mes"), JSON.stringify({ esquema: "foto-mes/v1", meses: { "2027-01": foto(fecha, "2026-12-23|1"), ...(febrero ? { "2027-02": foto(febrero, "2027-01-23|1") } : {}) } }));
      applicationRenderRevision += 1;
      const p = aciertoMesResultado(FinanceCanonicalAciertoMes, "2027-02-08").ultimo.partidas[0];
      return `${p.motivo || p.estado} ${p.real ?? "-"}`;
    };
    const baseSerie = seriesKeyForRow(availableSeriesRows("expense").find((x) => seriesKeyForRow(x) !== serie));
    const pares = {
      "31 → 1": { fecha: "2027-01-31", movs: [{ date: "2027-02-01" }] },
      "1 → 31": { fecha: "2027-01-01", movs: [{ date: "2026-12-31" }] },
      "28 → 4": { fecha: "2027-01-28", movs: [{ date: "2027-02-04" }] },
      "enero sin importar": { rangos: [], movs: [{ date: "2026-12-10" }, { date: "2027-02-04", sin: true }] },
      "solo estimado": { rangos: [cubre("CaixaBank", "2026-06-01", "2027-02-05", "estimado")] },
      "cambió de cuenta": { rangos: [cubre("CaixaBank", "2026-06-01", "2027-01-05"), cubre("Mediolanum", "2026-06-01", "2027-02-05")], movs: [{ date: "2026-12-10" }, { date: "2027-02-10", account: "Mediolanum" }] },
      "visto entero": {},
      borrada: { serieFoto: "expense|ya-no-esta" },
      "a mano": { movs: [{ date: "2027-01-10", source: "manual-quick-capture" }] },
      "banco y compra provisional": { movs: [{ date: "2027-01-10" }, { date: "2027-01-10", importe: 60, source: "captura-hoja" }] },
      dividido: { movs: [{ date: "2027-01-10", importe: 1000, partes: [750, 250] }] },
      "varias compras": { movs: [{ date: "2027-01-03", importe: 500 }, { date: "2027-01-28", importe: 251 }] },
      "solo compra provisional": { movs: [{ date: "2027-01-10", source: "captura-hoja" }] },
      "adelantado entero": { movs: [{ date: "2027-01-10" }], adelantado: 750 },
      "adelantado en parte": { movs: [{ date: "2027-01-10" }], adelantado: 300 },
      "el de febrero": { fecha: "2027-01-31", febrero: "2027-02-01", movs: [{ date: "2027-02-01" }] },
      "siempre una semana tarde": { fecha: "2027-01-28", movs: [{ date: "2026-12-04" }, { date: "2027-01-04" }, { date: "2027-02-04" }] },
      "2 de enero": { fecha: "2027-01-31", movs: [{ date: "2026-12-31" }, { date: "2027-01-02" }] },
      "mes elegido": { fecha: "2027-01-28", movs: [{ date: "2027-02-08", mes: "2027-01" }] },
    };
    const antes = Object.fromEntries(Object.entries(pares).map(([k, v]) => [k, caso(v)]));
    // Clasificar después de haberlo medido: el resultado cambia, no se queda el de antes.
    caso({ movs: [{ date: "2027-01-10", sin: true }] });
    movementMappings[transactionIdentity(baseData.transactions[0])] = { kind: "expense", rowKey: serie };
    refreshAllSectionsAfterDataChange();
    antes["clasificado después"] = aciertoMesResultado(FinanceCanonicalAciertoMes, "2027-02-08").ultimo.partidas[0].estado;
    return antes;
  });
  expect(r).toEqual({
    "31 → 1": "acierto 750", "1 → 31": "acierto 750", "28 → 4": "en-otro-mes 750", "enero sin importar": "sin-extracto -", "solo estimado": "sin-extracto -", "cambió de cuenta": "sin-extracto -",
    "visto entero": "no-aparece -", borrada: "borrada -", "a mano": "anotado -", "banco y compra provisional": "acierto 750", dividido: "acierto 750", "varias compras": "varios-pagos 751",
    "solo compra provisional": "anotado -", "adelantado entero": "acierto 750", "adelantado en parte": "acierto 750", "el de febrero": "en-otro-mes 750", "siempre una semana tarde": "en-otro-mes 750", "2 de enero": "en-otro-mes 750",
    "mes elegido": "otro-dia 750", "clasificado después": "acierto",
  });
  // Un nombre muy largo no desborda la tarjeta en el móvil.
  await page.setViewportSize({ width: 390, height: 900 });
  await page.evaluate(() => { customPlanningRows.find((x) => x.id === "e2e-acierto").label = "Reciboconunnombrelarguisimosinningunespacioenmedio".repeat(2); baseData.transactions = []; applicationRenderRevision += 1; previsionV2Render(); });
  await expect(tarjeta(page)).toContainText("No aparece en enero");
  expect(await tarjeta(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});
