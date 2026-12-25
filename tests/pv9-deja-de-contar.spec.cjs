const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// PV-9 (24/12/2026) · «¿Me fío de la previsión?» dice lo que se sigue cobrando y el plan deja de contar, y deja añadirlo o decir que ha terminado.
// Datos FICTICIOS y reloj fijo (24/12/2026). Sin banderas.
const ANCHO = Number(process.env.ANCHO || 390);
test.use({ viewport: { width: ANCHO, height: 844 }, colorScheme: ANCHO > 390 ? "dark" : "light" });
const MESES = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
const panel = (page) => page.locator("#planPrevisionV2 .prev-v2-contraste");
const foto = async (page, nombre) => { if (process.env.FOTOS) await panel(page).screenshot({ style: ".app-header, header, nav, [class*=fab], [class*=skip] { visibility: hidden !important; }", path: `${process.env.FOTOS}/${nombre}-${ANCHO}.png` }); };
const guardado = (page) => page.evaluate(() => JSON.stringify([customPlanningRows, seriesOverrides]));
const plan = (page, id, mes) => page.evaluate(([id, mes]) => {
  const month = monthByKey(mes, forecastMonths());
  return planningSectionsForMonth("expense", month).flatMap((s) => s.rows).filter((r) => r.id === id).map((r) => plannedValueForRow(r, month));
}, [id, mes]);

async function sembrar(page, partidas) {
  await page.evaluate(({ partidas, MESES }) => {
    const tx = [];
    partidas.forEach((p) => {
      if (!customPlanningRows.some((r) => r.id === p.id)) p.meses.forEach((monthKey) => customPlanningRows.push({ id: p.id, custom: true, kind: "expense", sectionName: p.bloque || "Gastos fijos", label: p.label, monthKey, plannedValue: p.importe }));
      if (p.cargos !== false) MESES.forEach((m) => tx.push({ date: `${m}-05`, month: m, movement: p.label, amount: -p.importe, accountId: "c1" }));
    });
    // Que los meses estén completos de extracto.
    MESES.forEach((m) => ["01", "12", "28"].forEach((d) => tx.push({ date: `${m}-${d}`, month: m, movement: "COMPRA EJEMPLO", amount: -11, accountId: "c1" })));
    baseData.transactions = mergeTransactions(baseData.transactions || [], tx);
    saveCustomPlanningRows();
    refreshMovementRollups();
    refreshAllSectionsAfterDataChange();
  }, { partidas, MESES });
  await page.locator('[data-plan-tab="prevision"]').click();
  await expect(panel(page)).toBeVisible({ timeout: 15000 });
}
async function preparar(page, partidas) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date(2026, 11, 24, 9, 0, 0) });
  await page.goto("/index.html#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && canonicalDailyEngineRuns.active?.rows?.length);
  await sembrar(page, partidas);
  return errores;
}
const GIMNASIO = { id: "p-gim", label: "Gimnasio ejemplo", importe: 62, meses: [...MESES, "2026-12", "2027-01"] };
const ACADEMIA = { id: "p-aca", label: "Academia ejemplo", importe: 90, meses: ["2026-03"] };
const boton = (page, nombre) => panel(page).getByRole("button", { name: nombre });

test("añadir al plan: enseña el efecto antes, rellena la misma partida sin tocar lo que había y se deshace del todo", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(60000);
  const errores = await preparar(page, [GIMNASIO]);
  await expect(panel(page)).toContainText("al mes y el plan deja de contarlo desde febrero de 2027");
  await expect(panel(page).locator(".prev-v2-contraste-acciones li", { hasText: "Gimnasio ejemplo" }), "la frase va también junto a los botones").toContainText("deja de contarlo desde febrero de 2027");
  await foto(page, "1-aviso");
  const antes = await guardado(page);
  await boton(page, "Añadir al plan… Gimnasio ejemplo").click();
  const caja = page.locator("[data-plan-falta]");
  await expect(caja).toContainText("de febrero de 2027 a noviembre de 2027: 10 meses");
  await expect(caja).toContainText("Punto más bajo");
  expect(await guardado(page), "mirar no guarda nada").toBe(antes);
  await foto(page, "2-efecto");
  await caja.getByRole("button", { name: "Cancelar" }).click();
  await expect(caja).toHaveCount(0);
  await expect(boton(page, "Añadir al plan… Gimnasio ejemplo")).toBeFocused();
  await boton(page, "Añadir al plan… Gimnasio ejemplo").click();
  const aplicar = caja.locator('[data-prevision-v2-falta="aplicar"]');
  await aplicar.click();
  if (await aplicar.count()) await aplicar.click();
  await expect(boton(page, "Añadir al plan… Gimnasio ejemplo")).toHaveCount(0);
  expect(await plan(page, "p-gim", "2027-01")).toEqual([62]);
  expect(await plan(page, "p-gim", "2027-02"), "una sola fila, la suya").toEqual([62]);
  expect(await plan(page, "p-gim", "2027-11")).toEqual([62]);
  await foto(page, "3-anadido");
  // Aguanta recargar, y desde «Ajustes hechos» se deshace sin dejar restos.
  await page.reload();
  await page.waitForFunction(() => canonicalDailyEngineRuns.active?.rows?.length);
  await sembrar(page, [GIMNASIO]);
  expect(await plan(page, "p-gim", "2027-02")).toEqual([62]);
  await page.locator("#prevV2Libro summary").click();
  await page.locator("[data-prevision-v2-libro-deshacer]").click();
  expect(await guardado(page)).toBe(antes);
  await expect(panel(page)).toContainText("deja de contarlo desde febrero de 2027");
  expect(errores).toEqual([]);
});

test("«Ha terminado» se recuerda al recargar, no cambia el plan y se puede volver a preguntar", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(60000);
  const errores = await preparar(page, [GIMNASIO]);
  const antes = await guardado(page);
  await boton(page, "Ha terminado Gimnasio ejemplo").click();
  await expect(panel(page)).toContainText("Marcadas como terminadas: «Gimnasio ejemplo»");
  await foto(page, "4-terminado");
  await page.reload();
  await page.waitForFunction(() => canonicalDailyEngineRuns.active?.rows?.length);
  await sembrar(page, [GIMNASIO]);
  await expect(boton(page, "Ha terminado Gimnasio ejemplo")).toHaveCount(0);
  expect(await guardado(page)).toBe(antes);
  await boton(page, "Volver a preguntar Gimnasio ejemplo").click();
  await expect(boton(page, "Ha terminado Gimnasio ejemplo")).toBeVisible();
  await page.locator("#undoToast button, .undo-toast button").first().click();
  await expect(panel(page)).toContainText("Marcadas como terminadas");
  expect(errores).toEqual([]);
});

test("una partida que el plan ya no tenía también sale, y avisa si hay otro pago parecido que no ha llegado", async ({ page }) => {
  const errores = await preparar(page, [ACADEMIA, { id: "p-nueva", label: "Academia nueva", importe: 91, meses: ["2026-12", "2027-01"], cargos: false }]);
  await expect(panel(page).locator("tr", { hasText: "Academia ejemplo" }).first()).toContainText("el plan no lo cuenta");
  await boton(page, "Añadir al plan… Academia ejemplo").click();
  await expect(page.locator("[data-plan-falta]")).toContainText("el plan ya cuenta «Academia nueva»");
  await foto(page, "5-parecido");
  const { violations } = await new AxeBuilder({ page }).include("#planPrevisionV2 .prev-v2-contraste").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar").toBe(true);
  expect(errores).toEqual([]);
});

const anadir = async (page, nombre) => {
  await boton(page, `Añadir al plan… ${nombre}`).click();
  const aplicar = page.locator('[data-prevision-v2-falta="aplicar"]');
  await aplicar.click();
  if (await aplicar.count()) await aplicar.click();
  await expect(aplicar).toHaveCount(0);
};

test("al añadirla deja de decir que falta; deshacer no pierde un gasto ya cobrado y en el Laboratorio no escribe", async ({ page }) => {
  test.setTimeout(60000);
  await preparar(page, [ACADEMIA]);
  await anadir(page, "Academia ejemplo");
  await page.locator(".prev-v2-contraste-detalle > summary").click();
  await expect(panel(page).locator("tr", { hasText: "Academia ejemplo" }).last()).toContainText("ya lo cuenta de aquí en adelante");
  await page.evaluate(() => { expenseActuals["p-aca|2026-12"] = 90; refreshAllSectionsAfterDataChange(); });
  await page.locator("#prevV2Libro summary").click();
  await page.evaluate(() => { window.__guardia = laboratorioWriteGuard; laboratorioWriteGuard = () => true; });
  const antes = await guardado(page);
  await page.locator("[data-prevision-v2-libro-deshacer]").click();
  expect(await guardado(page), "solo lectura").toBe(antes);
  await page.evaluate(() => { laboratorioWriteGuard = window.__guardia; });
  await page.locator("[data-prevision-v2-libro-deshacer]").click();
  expect(await plan(page, "p-aca", "2026-12"), "su fila sigue: el real de diciembre se cuenta").toEqual([0]);
  expect(await plan(page, "p-aca", "2027-01")).toEqual([]);
});

test("deshacer deja sin contar un mes que no contaba, aunque tuviera un importe suelto guardado", async ({ page }) => {
  await preparar(page, [GIMNASIO]);
  await page.evaluate(() => { seriesOverrides["expense|p-gim|2027-06"] = { planned: 50 }; refreshAllSectionsAfterDataChange(); });
  const antes = await guardado(page);
  await anadir(page, "Gimnasio ejemplo");
  expect(await plan(page, "p-gim", "2027-06")).toEqual([62]);
  await page.locator("#prevV2Libro summary").click();
  await page.locator("[data-prevision-v2-libro-deshacer]").click();
  expect(await plan(page, "p-gim", "2027-06")).toEqual([]);
  expect(await guardado(page)).toBe(antes);
});

test("un mes ya cerrado no lo toca «Deshacer»", async ({ page }) => {
  test.setTimeout(60000);
  await preparar(page, [ACADEMIA]);
  await anadir(page, "Academia ejemplo");
  const quedan = await page.evaluate(() => {
    const original = isClosedMonthKey;
    isClosedMonthKey = (key) => key <= "2027-01" || original(key);
    const r = previsionV2LibroDeshacer(previsionV2LibroLeer()[0].id);
    isClosedMonthKey = original;
    return { r, meses: customPlanningRows.filter((x) => x.id === "p-aca").map((x) => x.monthKey), previstos: Object.keys(seriesOverrides).filter((k) => k.includes("p-aca")).length };
  });
  expect(quedan).toEqual({ r: { restaurados: 10, omitidos: 2 }, meses: ["2026-03", "2026-12", "2027-01"], previstos: 2 });
});

test("no ofrece añadir lo variable ni un préstamo; un 0 escrito se avisa y un mes cancelado no se toca", async ({ page }) => {
  test.setTimeout(60000);
  await preparar(page, [GIMNASIO, { id: "p-sup", label: "Supermercado ejemplo", importe: 300, meses: ["2026-03"], bloque: "Gastos variables" }, { id: "p-pre", label: "Cuota coche ejemplo", importe: 200, meses: ["2026-03"], bloque: "Financiaciones" }]);
  await expect(boton(page, "Añadir al plan… Gimnasio ejemplo")).toBeVisible();
  await expect(boton(page, /Añadir al plan… Supermercado/)).toHaveCount(0);
  await page.locator(".prev-v2-contraste-detalle > summary").click();
  await expect(panel(page).locator("tr", { hasText: "Supermercado ejemplo" }).last()).toContainText("Va dentro de «Gasto variable estimado»");
  await expect(boton(page, "Añadir al plan… Cuota coche ejemplo"), "lo del bloque de deuda lo vigila Contratos").toHaveCount(0);
  await page.evaluate(() => {
    seriesOverrides["expense|p-gim|2027-02"] = { planned: 0 };
    seriesOverrides["expense|p-gim|2027-03"] = { actualStatus: "cancelled" };
    refreshAllSectionsAfterDataChange();
  });
  await boton(page, "Añadir al plan… Gimnasio ejemplo").click();
  await expect(page.locator("[data-plan-falta]")).toContainText("9 meses");
  await expect(page.locator("[data-plan-falta]")).toContainText("En 1 de esos meses habíais puesto 0 €: también cambia.");
  // Con otro «Qué ocurrirá» abierto, esta caja se aparta: comparten la vista previa.
  await page.evaluate(() => { previsionV2AjustePendiente = { key: "expense|p-gim", kind: "expense", label: "Gimnasio ejemplo", delta: 5 }; previsionV2ContrasteCache = { key: "", value: null }; previsionV2Render(); });
  await expect(page.locator("[data-plan-falta]")).toHaveCount(0);
});

test("si no se puede descargar lo dice, no cambia nada y al volver a pulsar funciona", async ({ page, context }) => {
  await page.addInitScript(() => { try { Object.defineProperty(navigator, "serviceWorker", { value: undefined }); } catch { /* ya definido */ } });
  await context.route("**/views/plan-falta.js*", (route) => route.abort(), { times: 1 });
  await preparar(page, [GIMNASIO]);
  await boton(page, "Añadir al plan… Gimnasio ejemplo").click();
  await expect(page.locator("#prevV2FaltaAviso")).toContainText("No se ha podido abrir");
  await boton(page, "Añadir al plan… Gimnasio ejemplo").click();
  await expect(page.locator("[data-plan-falta]")).toBeVisible();
});

test("el aviso de Movimientos lleva a ponerle partida a ese cargo y conserva sus tres respuestas", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 24, 9, 0, 0) });
  await page.goto("/index.html#movements");
  await page.waitForFunction(() => canonicalDailyEngineRuns.active?.rows?.length);
  await page.evaluate(() => {
    const tx = [];
    ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"].forEach((m) => {
      tx.push({ date: `${m}-05`, month: m, movement: "CUOTA ZUMBARTE", amount: -37, accountId: "c1" });
      tx.push({ date: `${m}-15`, month: m, movement: "COMPRA GRANDE", amount: -900 - Number(m.slice(-2)) * 90, accountId: "c1" });
    });
    baseData.transactions = mergeTransactions([], tx);
    refreshMovementRollups();
    render();
  });
  const aviso = page.locator("#anomaliasCuerpo .ano-aviso", { hasText: "CUOTA ZUMBARTE" });
  await expect(aviso.locator("[data-anomalia-respuesta]")).toHaveCount(3);
  await page.evaluate(() => document.querySelectorAll("#anomaliasCuerpo").forEach((el) => { for (let d = el.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; }));
  if (process.env.FOTOS) await aviso.screenshot({ path: `${process.env.FOTOS}/6-movimientos-${ANCHO}.png` });
  await aviso.getByRole("button", { name: "Ponerle partida" }).click();
  await expect(page.locator("#clasificarV2")).toContainText(/cuota zumbarte/i);
});
