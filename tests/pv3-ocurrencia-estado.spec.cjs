const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// PV-3 (18/12/2026) · responder una ocurrencia de la Agenda (mover, no llegará este mes, llegó) con «Deshacer», sobre lo que ya existía. Sin botón todavía (es de Codex):
// la prueba llama a la misma función que llamará la pantalla. Datos FICTICIOS: una partida de 640 € del mes que viene.
async function abrir(page) {
  await page.goto("/index.html?v3=1&agenda=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.evaluate(() => {
    const fecha = addMonths(new Date(), 1);
    customPlanningRows.push({ id: "e2e-pv3", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro PV3", monthKey: monthKey(fecha), plannedValue: 640 });
    refreshAllSectionsAfterDataChange();
  });
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
  await expect(page.locator(".prev-v2-agenda-item", { hasText: "Seguro PV3" })).toBeVisible({ timeout: 15000 });
}

const linea = (page) => page.evaluate(() => {
  const d = previsionV2AgendaDatos();
  const item = d.datos.items.find((i) => i.label === "Seguro PV3");
  return item ? { date: item.date, serie: item.serie, kind: item.kind, amount: item.amount, label: item.label, estado: ocurrenciaEstado(item).id } : null;
});

test("la ocurrencia lleva su serie y empieza «previsto»", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const it = await linea(page);
  expect(it.serie).toBe("expense|e2e-pv3");
  expect(it.estado).toBe("previsto");
});

test("mover a otro día del mes: la Agenda la pone ese día, pasa a «movido» y Deshacer la devuelve", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const antes = await linea(page);
  const nueva = `${antes.date.slice(0, 7)}-25`;
  const r = await page.evaluate((it) => answerOcurrencia({ item: it, respuesta: "mover", fecha: `${it.date.slice(0, 7)}-25` }), antes);
  expect(r.ok).toBe(true);
  await expect.poll(async () => (await linea(page)).date).toBe(nueva);
  expect((await linea(page)).estado).toBe("movido");
  await page.evaluate(() => handleUndoToastClick());
  await expect.poll(async () => (await linea(page)).date).toBe(antes.date);
  expect((await linea(page)).estado).toBe("previsto");
});

test("un día pasado o de otro mes se rechaza sin escribir nada", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const antes = await linea(page);
  const otroMes = await page.evaluate((it) => answerOcurrencia({ item: it, respuesta: "mover", fecha: "2099-01-02" }), antes);
  expect(otroMes).toMatchObject({ ok: false, motivo: "otro-mes" });
  const pasado = await page.evaluate((it) => answerOcurrencia({ item: it, respuesta: "mover", fecha: "2020-01-01" }), antes);
  expect(pasado.ok).toBe(false);
  expect((await linea(page)).date).toBe(antes.date);
  expect(await page.evaluate(() => storageGet(storageKey("ocurrencia-fechas"), ""))).toBe("");
});

test("no llegará este mes: desaparece de ese mes; la partida sigue y Deshacer la devuelve", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const antes = await linea(page);
  const r = await page.evaluate((it) => answerOcurrencia({ item: it, respuesta: "noLlegara" }), antes);
  expect(r.ok).toBe(true);
  await expect.poll(() => linea(page)).toBeNull();
  await page.evaluate(() => handleUndoToastClick());
  await expect.poll(async () => (await linea(page))?.date).toBe(antes.date);
});

test("llegó por otro importe: queda «llegó» con ese importe y Deshacer vuelve a «previsto»", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const antes = await linea(page);
  const sin = await page.evaluate((it) => answerOcurrencia({ item: it, respuesta: "llegoOtro", importe: "" }), antes);
  expect(sin).toMatchObject({ ok: false, motivo: "falta-importe" });
  const r = await page.evaluate((it) => answerOcurrencia({ item: it, respuesta: "llegoOtro", importe: "700,50" }), antes);
  expect(r.ok).toBe(true);
  expect(await page.evaluate((it) => { const e = ocurrenciaEstado(it); return [e.id, e.importe]; }, antes)).toEqual(["llego", 700.5]);
  await page.evaluate(() => handleUndoToastClick());
  expect(await page.evaluate((it) => ocurrenciaEstado(it).id, antes)).toBe("previsto");
});

test("llegó por otro importe: «12.34» y «12,34» guardan 12,34 €, «1.234» guarda 1.234 € y lo inválido no escribe nada", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const antes = await linea(page);
  const responder = (importe) => page.evaluate(([item, valor]) => answerOcurrencia({ item, respuesta: "llegoOtro", importe: valor }), [antes, importe]);
  const guardado = () => page.evaluate(() => JSON.stringify([expenseActuals, incomeActuals, seriesOverrides]));
  const inicial = await guardado();
  for (const importe of [" ", ".", "-", "abc", "-5", "1e3", "12."]) {
    expect(await responder(importe), importe).toMatchObject({ ok: false, motivo: "falta-importe" });
    expect(await guardado(), importe).toBe(inicial);
  }
  for (const [importe, motivo] of [["10,075", "demasiados-decimales"], ["12,340", "demasiados-decimales"], [10.075, "demasiados-decimales"], ["1".repeat(308), "importe-fuera-de-rango"], ["90071992547409,93", "importe-fuera-de-rango"]]) {
    expect(await responder(importe), String(importe).slice(0, 20)).toMatchObject({ ok: false, motivo });
    expect(await guardado()).toBe(inicial);
  }
  for (const [importe, real] of [["12.34", 12.34], ["12,34", 12.34], ["1.234", 1234], ["1.234,50", 1234.5], ["0", 0]]) {
    expect((await responder(importe)).ok, importe).toBe(true);
    expect(await page.evaluate((it) => { const e = ocurrenciaEstado(it); return [e.id, e.importe]; }, antes), importe).toEqual(["llego", real]);
    await page.evaluate(() => handleUndoToastClick());
    expect(await guardado(), `deshacer ${importe}`).toBe(inicial);
  }
});

test("Hoy espera la ocurrencia movida el día al que se movió, y ese día es seguro; sin mover, como siempre", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const r = await page.evaluate(() => {
    const hoy = isoLocalDate(new Date());
    const mes = hoy.slice(0, 7);
    customPlanningRows.push({ id: "e2e-pv3-hoy", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Recibo PV3 hoy", monthKey: mes, plannedValue: 90 });
    refreshAllSectionsAfterDataChange();
    const buscar = () => expectedMovementExpectations(hoy).find((e) => e.seriesKey === "expense|e2e-pv3-hoy" && e.month === mes);
    const antes = buscar();
    storageSet(storageKey("ocurrencia-fechas"), JSON.stringify({ moves: { [`expense|e2e-pv3-hoy|${mes}`]: { date: `${mes}-02`, from: "", at: "" } } }));
    const despues = buscar();
    return { antes: [antes.expectedDate, antes.certain], despues: [despues.expectedDate, despues.certain], mes };
  });
  expect(r.antes[1]).toBe(false);
  expect(r.despues).toEqual([`${r.mes}-02`, true]);
});

test("lo movido pasa a fecha segura, así que «Por revisar» no lo lista como estimada", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  const antes = await linea(page);
  const certezaAntes = await page.evaluate(() => previsionV2AgendaDatos().datos.items.find((i) => i.label === "Seguro PV3").certeza);
  expect(certezaAntes).toBe("probable");
  await page.evaluate((it) => answerOcurrencia({ item: it, respuesta: "mover", fecha: `${it.date.slice(0, 7)}-25` }), antes);
  await expect.poll(() => page.evaluate(() => previsionV2AgendaDatos().datos.items.find((i) => i.label === "Seguro PV3")?.certeza)).toBe("cierto");
});
