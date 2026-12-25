const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// Fase 4 del mandato del propietario (20/12/2026; docs/LLEGARA_TARDE_Y_SOLO_ESTA_VEZ_2026-12-19.md §4): «Llegará tarde» (cargos) y «Aún no» (cobros) abren el
// selector de fecha de PV-1, hasta el día 10 INCLUSIVE del mes siguiente, con el aviso del mínimo antes de aplicar y «Deshacer».
// Datos FICTICIOS: «Recibo tarde F4» (90 €, día de cargo 12) y «Cobro tarde F4» (500 €), en diciembre y en enero (mes vecino). Reloj: 20/12/2026.
const HOY = new Date(2026, 11, 20, 9, 0, 0);
const CARGO = "expense|f4-recibo";
const COBRO = "income|f4-cobro";
const MES = "2026-12";
const ID_CARGO = `${CARGO}|${MES}`;

async function sembrar(page) {
  await page.evaluate(() => {
    customPlanningRows.push({ id: "f4-recibo", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Recibo tarde F4", monthKey: "2026-12", plannedValue: 90 });
    customPlanningRows.push({ id: "f4-recibo", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Recibo tarde F4", monthKey: "2027-01", plannedValue: 90 });
    customPlanningRows.push({ id: "f4-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro tarde F4", monthKey: "2026-12", plannedValue: 500 });
    customPlanningRows.push({ id: "f4-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro tarde F4", monthKey: "2027-01", plannedValue: 500 });
    saveCustomPlanningRows();
    saveChargeDays([["expense|f4-recibo", "12", "declarado"]], "e2e");
    refreshAllSectionsAfterDataChange();
  });
}

// La demo no importa extractos y tiene otros esperados: la bandeja se limita a las dos partidas de la prueba (con su fecha y su estado REALES) y el cobro,
// de fecha estimada en la demo, se trata como seguro para que se pregunte. Se vuelve a poner tras cada recarga (no se guarda nada).
async function soloLosDeLaPrueba(page) {
  await page.waitForFunction(() => typeof expectedMovementExpectations === "function" && typeof monthByKey === "function" && monthByKey("2026-12") && monthByKey("2027-01") && typeof llegaraTardeAbrir === "function");
  await page.evaluate(({ cargo, cobro }) => {
    const real = globalThis.__f4Real || expectedMovementExpectations;
    globalThis.__f4Real = real;
    expectedMovementExpectations = (today) => real(today).filter((e) => e.seriesKey === cargo || e.seriesKey === cobro).map((e) => (e.seriesKey === cobro ? { ...e, certain: true } : e));
    expectedLedgerCoveredUntil = () => "2026-12-20";
    expectedLedgerCoveredRanges = () => [{ from: "2000-01-01", to: "2026-12-20" }];
    renderDecisionInboxCard();
  }, { cargo: CARGO, cobro: COBRO });
}

async function abrir(page, url) {
  await page.clock.install({ time: HOY });
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && typeof saveChargeDays === "function" && typeof monthByKey === "function" && monthByKey("2026-12"));
  await sembrar(page);
  await soloLosDeLaPrueba(page);
}

const almacenes = (page) => page.evaluate(() => ({
  fechas: localStorage.getItem(storageKey("ocurrencia-fechas")),
  respuestas: localStorage.getItem(storageKey("expected-answers")),
}));

// Lo que cada pantalla sabe de la ocurrencia de diciembre: previsión diaria, Agenda/Control (la misma lista de ocurrencias), Hoy (lo esperado) y su estado.
const leer = (page, serie) => page.evaluate(({ serie: s }) => {
  const hoy = isoLocalDate(new Date());
  const rows = canonicalDailyEngineRuns.active.rows;
  const eventos = rows.flatMap((r) => (r.events || []).filter((e) => e.serie === s).map((e) => ({ date: r.date, mes: e.mes, amount: e.amount, kind: e.kind })));
  const ocurrencias = globalThis.FinanceCanonicalOcurrencias.build(rows, { today: hoy, dias: 90, floor: 0 }).items.filter((i) => i.serie === s)
    .map((i) => ({ date: i.date, mes: i.mes, estado: ocurrenciaEstado(i).id, certeza: i.certeza }));
  const esperado = expectedMovementExpectations(hoy).filter((e) => e.seriesKey === s).map((e) => ({ mes: e.month, date: e.expectedDate, certain: e.certain }));
  const preguntas = (expectedMovementsResult()?.items || []).filter((i) => i.seriesKey === s).map((i) => i.id);
  const minimo = globalThis.FinanceCanonicalOcurrencias.minimoPrevisto(rows, { desde: hoy, hasta: "2027-12-20" });
  return { eventos, ocurrencias, esperado, preguntas, minimo };
}, { serie });

const bandeja = (page) => page.locator("#movimientosV2 .mov-v2-esperados");
const pregunta = (page, texto) => bandeja(page).locator("li", { hasText: texto });

for (const ancho of [390, 1440]) {
  test(`«Llegará tarde» con fecha: el 8 de enero, aviso del mínimo, coherencia, Deshacer byte a byte, recarga y «No sé cuándo» (${ancho} px)`, async ({ page }) => {
    test.setTimeout(240000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await page.setViewportSize({ width: ancho, height: 900 });
    await abrir(page, "/index.html?v3=1&agenda=1#movements");

    const inicio = await leer(page, CARGO);
    expect(inicio.eventos).toEqual([
      { date: "2026-12-12", mes: "2026-12", amount: 90, kind: "outflow" },
      { date: "2027-01-12", mes: "2027-01", amount: 90, kind: "outflow" },
    ]);
    expect(inicio.preguntas).toEqual([ID_CARGO]);
    const almacenesAntes = await almacenes(page);

    const q = pregunta(page, "«Recibo tarde F4» no ha llegado");
    await expect(q).toBeVisible({ timeout: 20000 });
    const tarde = q.locator('[data-expected-response="late"]');
    await expect(tarde).toHaveText("Llegará tarde");
    // Teclado: Enter sobre «Llegará tarde» abre el selector con hoy + 3 puesto y el foco en el campo.
    await tarde.focus();
    await page.keyboard.press("Enter");
    const campo = q.locator("[data-expected-fecha]");
    await expect(campo).toBeFocused();
    await expect(campo).toHaveValue("2026-12-23");
    await expect(campo).toHaveAttribute("min", "2026-12-21");
    await expect(campo).toHaveAttribute("max", "2027-01-10");
    await expect(q.getByLabel("Nueva fecha")).toBeVisible();
    await expect(q.locator("[data-expected-fecha-minimo]")).toHaveAttribute("role", "status");

    // Día 11 → error junto al campo, que ofrece «No sé cuándo»; «Aplicar» no escribe nada.
    await campo.fill("2027-01-11");
    const error = q.locator("[data-expected-fecha-error]");
    await expect(error).toBeVisible();
    await expect(error).toContainText("Como mucho, el 10");
    await expect(error).toContainText("«No sé cuándo»");
    await expect(campo).toHaveAttribute("aria-invalid", "true");
    await q.locator('[data-expected-fecha-accion="aplicar"]').click();
    await expect(campo).toBeFocused();
    expect(await almacenes(page)).toEqual(almacenesAntes);
    await campo.fill("2026-12-20");
    await expect(error).toHaveText("Elige un día a partir de mañana.");

    // El 8 de enero: el aviso del mínimo antes de aplicar, con la cifra de la serie recalculada a mano.
    await campo.fill("2027-01-08");
    await expect(error).toBeHidden();
    const esperadoMin = await page.evaluate(() => {
      const O = globalThis.FinanceCanonicalOcurrencias;
      const rows = canonicalDailyEngineRuns.active.rows;
      return O.minimoPrevisto(O.desplazarSerie(rows, { from: "2026-12-12", to: "2027-01-08", amount: 90, kind: "outflow" }), { desde: "2026-12-20", hasta: "2027-12-20" });
    });
    await expect(q.locator("[data-expected-fecha-minimo]")).toContainText("Punto más bajo previsto (12 meses)");
    await expect(page.locator("#movimientosV2")).not.toHaveCSS("overflow-x", "scroll");
    const anchoDoc = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(anchoDoc, "sin desborde horizontal").toBeLessThanOrEqual(ancho);
    // Dianas de 44 px y letra ≥ 11 px en el selector.
    const medidas = await q.locator(".expected-fecha").evaluate((caja) => ({
      botones: [...caja.querySelectorAll("button, input")].map((b) => Math.round(b.getBoundingClientRect().height)),
      letras: [...caja.querySelectorAll("p, label, button, input")].map((n) => parseFloat(getComputedStyle(n).fontSize)),
    }));
    for (const alto of medidas.botones) expect(alto).toBeGreaterThanOrEqual(44);
    for (const letra of medidas.letras) expect(letra).toBeGreaterThanOrEqual(11);
    // axe dentro de la bandeja, con el selector abierto.
    const axe = await new AxeBuilder({ page }).include("#movimientosV2 .mov-v2-esperados").analyze();
    expect(axe.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`))).toEqual([]);

    await q.locator('[data-expected-fecha-accion="aplicar"]').click();
    await expect(q).toBeHidden();
    await expect(page.locator("#undoToastMessage")).toContainText("se cargará el 8 ene");
    await expect(page.locator("#appLiveStatus")).toContainText("se cargará el 8 ene");
    // La pregunta ya no está: el foco va a la siguiente de la bandeja (la del cobro); sin más preguntas iría a «Deshacer» (prueba del cobro, abajo).
    await expect(pregunta(page, "¿Ha llegado «Cobro tarde F4»?").locator("[data-home-expected]").first()).toBeFocused();

    const comprobarMovida = async ({ minimo = true } = {}) => {
      const d = await leer(page, CARGO);
      // Previsión diaria: la de diciembre (de diciembre) el 8 de enero y la de enero el 12, una vez cada una; cargo con signo de salida.
      expect(d.eventos).toEqual([
        { date: "2027-01-08", mes: "2026-12", amount: 90, kind: "outflow" },
        { date: "2027-01-12", mes: "2027-01", amount: 90, kind: "outflow" },
      ]);
      // Agenda y Control (la misma lista de ocurrencias): ese día y «movido»; la de enero, prevista.
      expect(d.ocurrencias).toEqual([
        { date: "2027-01-08", mes: "2026-12", estado: "movido", certeza: "cierto" },
        { date: "2027-01-12", mes: "2027-01", estado: "previsto", certeza: "cierto" },
      ]);
      // Hoy y la bandeja: se espera el 8 (seguro) y no se pregunta antes.
      expect(d.esperado.find((e) => e.mes === "2026-12")).toEqual({ mes: "2026-12", date: "2027-01-08", certain: true });
      expect(d.preguntas).toEqual([]);
      // El mínimo, el que anunció el aviso (contrastado con la serie que ha recalculado la app).
      if (minimo) expect(d.minimo).toEqual(esperadoMin);
      return d;
    };
    await comprobarMovida();
    const despues = await almacenes(page);
    expect(JSON.parse(despues.fechas).moves[ID_CARGO]).toMatchObject({ date: "2027-01-08", from: "2026-12-12" });
    expect(despues.respuestas, "sin aplazamiento previo, el almacén de respuestas no se toca").toBe(almacenesAntes.respuestas);

    // «Deshacer»: los dos almacenes byte a byte como estaban, la pregunta vuelve y el foco vuelve a «Llegará tarde».
    await page.locator("#undoToastButton").click();
    expect(await almacenes(page)).toEqual(almacenesAntes);
    await expect(q.locator('[data-expected-response="late"]')).toBeFocused();
    expect((await leer(page, CARGO)).eventos[0]).toEqual({ date: "2026-12-12", mes: "2026-12", amount: 90, kind: "outflow" });

    // «No sé cuándo» = el aplazamiento de siempre (hoy + 3, `count`), y en la previsión cuenta ese día.
    await q.locator('[data-expected-response="late"]').click();
    await expect(q.locator("[data-expected-fecha]")).toBeFocused();
    await q.getByRole("button", { name: "No sé cuándo" }).click();
    await expect(q).toBeHidden();
    await expect(page.locator("#undoToastMessage")).toContainText("te lo vuelvo a preguntar el 23 dic");
    const aplazado = await almacenes(page);
    expect(JSON.parse(aplazado.respuestas).snoozes[ID_CARGO]).toEqual({ until: "2026-12-23", count: 1 });
    expect(aplazado.fechas).toBeNull();
    await expect.poll(async () => (await leer(page, CARGO)).eventos[0]).toEqual({ date: "2026-12-23", mes: "2026-12", amount: 90, kind: "outflow" });

    // Pasado el aplazamiento vuelve a preguntar («Llevas 1 aplazamiento»); con fecha, mover BORRA el aplazamiento y Deshacer devuelve los dos almacenes exactos.
    await page.clock.setFixedTime(new Date(2026, 11, 23, 9, 0, 0));
    await page.evaluate(() => { refreshAllSectionsAfterDataChange(); renderDecisionInboxCard(); });
    await expect(q).toContainText("Llevas 1 aplazamiento");
    const antesDeMover = await almacenes(page);
    await q.locator('[data-expected-response="late"]').click();
    await expect(q.locator("[data-expected-fecha]")).toHaveValue("2026-12-26");
    await q.locator("[data-expected-fecha]").fill("2027-01-08");
    await q.locator("[data-expected-fecha]").press("Enter"); // teclado: Enter en el campo aplica
    await expect(q).toBeHidden();
    const movido = await almacenes(page);
    expect(JSON.parse(movido.respuestas).snoozes[ID_CARGO], "mover borra el aplazamiento").toBeUndefined();
    expect(JSON.parse(movido.fechas).moves[ID_CARGO]).toMatchObject({ date: "2027-01-08", from: "2026-12-12" });
    expect((await leer(page, CARGO)).ocurrencias[0]).toEqual({ date: "2027-01-08", mes: "2026-12", estado: "movido", certeza: "cierto" });
    await page.locator("#undoToastButton").click();
    expect(await almacenes(page), "Deshacer: los dos almacenes byte a byte").toEqual(antesDeMover);
    await expect(q.locator('[data-expected-response="late"]')).toBeFocused();

    // Otra vez, y ahora se comprueba en las otras vistas y tras recargar.
    await q.locator('[data-expected-response="late"]').click();
    await q.locator("[data-expected-fecha]").fill("2027-01-08");
    await q.locator('[data-expected-fecha-accion="aplicar"]').click();
    await expect(q).toBeHidden();
    await comprobarMovida({ minimo: false });
    // Agenda: la línea del 8 de enero con su estado, y su «Solo esta vez» sigue limitado a diciembre.
    await page.goto("/index.html?v3=1&agenda=1#plan");
    await page.locator('[data-plan-tab="prevision"]').click();
    await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
    const agenda = await page.evaluate((s) => previsionV2AgendaDatos().datos.items.filter((i) => i.serie === s).map((i) => [i.date, ocurrenciaEstado(i).id]), CARGO);
    expect(agenda).toEqual([["2027-01-08", "movido"], ["2027-01-12", "previsto"]]);
    // Control: se pinta con esa misma lista de ocurrencias.
    await page.goto("/index.html?v3=1&agenda=1#home");
    if (await page.locator("#abrirControl").isVisible()) {
      await page.locator("#abrirControl").click();
      await expect(page).toHaveURL(/#control-cuentas/);
      await expect(page.locator(".control-cuentas")).toBeVisible();
    }
    await page.goto("/index.html?v3=1&agenda=1#movements");
    const guardado = await almacenes(page);
    await page.reload();
    await soloLosDeLaPrueba(page);
    await comprobarMovida({ minimo: false });
    expect(await almacenes(page), "la recarga conserva lo movido tal cual").toEqual(guardado);
    await expect(pregunta(page, "«Recibo tarde F4»")).toHaveCount(0);

    // «Cancelar» y Escape cierran sin escribir y devuelven el foco (se prueba con el cobro, más abajo).
    expect(errores, errores.join(" | ")).toEqual([]);
  });
}

test("«Aún no» de un cobro: mismo selector y mismo margen; Escape y Cancelar no escriben; aplicar y Deshacer", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
  await page.setViewportSize({ width: 390, height: 900 });
  await abrir(page, "/index.html#movements");
  const inicio = await leer(page, COBRO);
  const desde = inicio.esperado.find((e) => e.mes === MES).date;
  expect(desde < "2026-12-18", `el cobro de diciembre ya debía haber llegado (${desde})`).toBe(true);
  const q = pregunta(page, "¿Ha llegado «Cobro tarde F4»?");
  await expect(q).toBeVisible({ timeout: 20000 });
  const antes = await almacenes(page);
  const aunNo = q.locator('[data-expected-response="notYet"]');
  await expect(aunNo).toHaveText("Aún no");
  await aunNo.click();
  const campo = q.locator("[data-expected-fecha]");
  await expect(campo).toHaveValue("2026-12-22"); // hoy + 2
  await expect(campo).toHaveAttribute("max", "2027-01-10");
  await page.keyboard.press("Escape");
  await expect(aunNo).toBeFocused();
  await aunNo.click();
  await q.getByRole("button", { name: "Cancelar" }).click();
  await expect(aunNo).toBeFocused();
  expect(await almacenes(page)).toEqual(antes);

  await aunNo.click();
  await campo.fill("2027-01-10"); // el día 10 inclusive
  await expect(q.locator("[data-expected-fecha-error]")).toBeHidden();
  const aviso = q.locator("[data-expected-fecha-minimo]");
  await expect(aviso).toContainText(/Punto más bajo previsto \(12 meses\)/);
  // Con el retraso, el total bajo el suelo o la cuenta corriente bajo su mínimo: el mismo aviso que «Mover fecha» de la Agenda, y se retira si ya no toca.
  await expect(aviso.locator(".agenda-fecha-bajo")).toHaveCount(0);
  const poner = async (suelo, reserva) => {
    await page.evaluate(({ s, r, serie, from }) => {
      window.__antesF4 ??= [state.liquidityFloor, state.operatingReserve];
      const rows = canonicalDailyEngineRuns.active.rows;
      const tras = FinanceCanonicalOcurrencias.desplazarSerie(rows, { from, to: "2027-01-10", amount: rows.find((x) => x.date === from).events.find((e) => e.serie === serie).amount, kind: "income" })
        .filter((x) => x.date >= "2026-12-20" && x.date < "2027-01-10");
      state.liquidityFloor = s === null ? 0 : Math.floor(Math.min(...tras.map((x) => x.total))) + s;
      state.operatingReserve = r === null ? 0 : Math.floor(Math.min(...tras.map((x) => x.checking))) + r;
    }, { s: suelo, r: reserva, serie: COBRO, from: desde });
    await campo.fill("2027-01-09");
    await campo.fill("2027-01-10");
  };
  await poner(100, null);
  await expect(aviso.locator(".agenda-fecha-bajo")).toHaveText(/^Quedaría (99|100)\s€ por debajo de vuestro suelo de [\d.]+\s€ el /);
  await poner(null, 100);
  await expect(aviso.locator(".agenda-fecha-bajo")).toHaveText(/^La cuenta corriente quedaría (99|100)\s€ por debajo de su mínimo de [\d.]+\s€ el /);
  await poner(null, null);
  await expect(aviso.locator(".agenda-fecha-bajo")).toHaveCount(0);
  await page.evaluate(() => { [state.liquidityFloor, state.operatingReserve] = window.__antesF4; });
  const anunciado = await page.evaluate(({ serie, from }) => {
    const O = globalThis.FinanceCanonicalOcurrencias;
    return O.avisoMinimo({ rows: canonicalDailyEngineRuns.active.rows, today: "2026-12-20", serie, kind: "income", from, to: "2027-01-10" });
  }, { serie: COBRO, from: desde });
  await q.locator('[data-expected-fecha-accion="aplicar"]').click();
  await expect(q).toBeHidden();
  await expect(page.locator("#undoToastMessage")).toContainText("se espera el 10 ene");
  await expect(pregunta(page, "«Recibo tarde F4» no ha llegado").locator("[data-home-expected]").first()).toBeFocused(); // la siguiente de la bandeja
  const d = await leer(page, COBRO);
  expect(d.eventos.filter((e) => e.mes === MES)).toEqual([{ date: "2027-01-10", mes: MES, amount: 500, kind: "income" }]);
  expect(d.eventos.filter((e) => e.mes === "2027-01")).toHaveLength(1);
  expect(d.minimo).toEqual(anunciado.despues);
  await page.locator("#undoToastButton").click();
  expect(await almacenes(page)).toEqual(antes);
  await expect(aunNo).toBeFocused();
  expect(errores, errores.join(" | ")).toEqual([]);
});

// Los tres temas: la bandeja existe en Tabler y v2 (Movimientos) y en el clásico (Hoy). La misma función en los tres.
for (const [tema, url, lista] of [
  ["v2", "/index.html?tema=v2#movements", "#movimientosV2 .mov-v2-esperados"],
  ["clásico", "/index.html?tema=clasico#home", "#homeDecisionInboxList"],
]) {
  test(`tema ${tema}: «Llegará tarde» abre el selector, aplica el 8 de enero y Deshacer lo devuelve`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.setViewportSize({ width: 390, height: 900 });
    await abrir(page, url);
    const q = page.locator(lista).locator("li", { hasText: "«Recibo tarde F4» no ha llegado" });
    await expect(q).toBeVisible({ timeout: 20000 });
    const antes = await almacenes(page);
    await q.locator('[data-expected-response="late"]').click();
    await q.locator("[data-expected-fecha]").fill("2027-01-08");
    await expect(q.locator("[data-expected-fecha-minimo]")).toContainText("Punto más bajo previsto");
    const medidas = await q.locator(".expected-fecha button, .expected-fecha input").evaluateAll((ns) => ns.map((n) => Math.round(n.getBoundingClientRect().height)));
    for (const alto of medidas) expect(alto).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const axe = await new AxeBuilder({ page }).include(lista).analyze();
    expect(axe.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`))).toEqual([]);
    await q.locator('[data-expected-fecha-accion="aplicar"]').click();
    await expect(q).toBeHidden();
    expect((await leer(page, CARGO)).ocurrencias[0]).toEqual({ date: "2027-01-08", mes: MES, estado: "movido", certeza: "cierto" });
    await page.locator("#undoToastButton").click();
    expect(await almacenes(page)).toEqual(antes);
    await expect(q.locator('[data-expected-response="late"]')).toBeFocused();
    expect(errores, errores.join(" | ")).toEqual([]);
  });
}

// ---- Revisión de Codex (20/12/2026) ---------------------------------------------------------------------------------------------------------------------------

test("Deshacer por clave: mover A, mover después B desde la Agenda, deshacer A conserva B; si A cambió después, no se toca y se dice", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.setViewportSize({ width: 390, height: 900 });
  await abrir(page, "/index.html?v3=1&agenda=1#movements");
  const antes = await almacenes(page);
  const q = pregunta(page, "«Recibo tarde F4» no ha llegado");
  await expect(q).toBeVisible({ timeout: 20000 });
  await q.locator('[data-expected-response="late"]').click();
  await q.locator("[data-expected-fecha]").fill("2027-01-08");
  await q.locator('[data-expected-fecha-accion="aplicar"]').click();
  await expect(q).toBeHidden();
  // B: el cobro de diciembre se mueve al 28/12 desde la Agenda («Solo esta vez», PV-1), con el aviso de A todavía en pantalla.
  const cobroDesde = (await leer(page, COBRO)).esperado.find((e) => e.mes === MES).date;
  const hechoB = await page.evaluate(({ serie, from }) => saveOcurrenciaFecha({ serie, mes: "2026-12", kind: "income", from, date: "2026-12-28", today: "2026-12-20" }), { serie: COBRO, from: cobroDesde });
  expect(hechoB.ok).toBe(true);
  const conB = await almacenes(page);
  expect(Object.keys(JSON.parse(conB.fechas).moves).sort()).toEqual([`${COBRO}|${MES}`, ID_CARGO].sort());
  await page.locator("#undoToastButton").click();
  const tras = await almacenes(page);
  expect(JSON.parse(tras.fechas).moves, "A deshecho; B se conserva").toEqual({ [`${COBRO}|${MES}`]: JSON.parse(conB.fechas).moves[`${COBRO}|${MES}`] });
  expect(tras.respuestas).toBe(antes.respuestas);
  expect((await leer(page, CARGO)).eventos[0]).toEqual({ date: "2026-12-12", mes: "2026-12", amount: 90, kind: "outflow" });
  expect((await leer(page, COBRO)).ocurrencias.find((o) => o.mes === MES)).toMatchObject({ date: "2026-12-28", estado: "movido" });
  await expect(q.locator('[data-expected-response="late"]')).toBeFocused();

  // Si la propia A cambia después (otra fecha, desde la Agenda), «Deshacer» no la pisa: lo dice y no escribe nada.
  await q.locator('[data-expected-response="late"]').click();
  await q.locator("[data-expected-fecha]").fill("2027-01-08");
  await q.locator('[data-expected-fecha-accion="aplicar"]').click();
  await expect(q).toBeHidden();
  await page.evaluate((serie) => saveOcurrenciaFecha({ serie, mes: "2026-12", kind: "outflow", from: "2026-12-12", date: "2026-12-30", today: "2026-12-20" }), CARGO);
  const cambiada = await almacenes(page);
  await page.locator("#undoToastButton").click();
  await expect(page.locator("#appLiveStatus")).toContainText("No se ha deshecho");
  expect(await almacenes(page)).toEqual(cambiada);
  expect(errores, errores.join(" | ")).toEqual([]);
});

test("Bandeja vacía: tras aplicar la última pregunta, el foco va a «Deshacer»; y Control enseña la fila movida (menos de cinco movimientos)", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.setViewportSize({ width: 390, height: 900 });
  await abrir(page, "/index.html?v3=1&agenda=1#movements");
  // Solo el cargo en la bandeja.
  await page.evaluate((cargo) => {
    const real = globalThis.__f4Real;
    expectedMovementExpectations = (today) => real(today).filter((e) => e.seriesKey === cargo);
    renderDecisionInboxCard();
  }, CARGO);
  const q = pregunta(page, "«Recibo tarde F4» no ha llegado");
  await expect(q).toBeVisible({ timeout: 20000 });
  await expect(bandeja(page).locator("[data-home-expected]")).toHaveCount(4);
  await q.locator('[data-expected-response="late"]').click();
  await q.locator("[data-expected-fecha]").fill("2027-01-08");
  await q.locator('[data-expected-fecha-accion="aplicar"]').click();
  await expect(q).toBeHidden();
  await expect(page.locator("#undoToastButton")).toBeFocused();

  // Control: con una ventana corta y solo las partidas de la prueba en el plan (todas las demás fuera de diciembre y enero), la lista tiene menos de cinco
  // filas y la del 8 de enero se ve, con su día conocido.
  await page.evaluate(({ cargo, cobro }) => {
    ["2026-12", "2027-01"].forEach((key) => {
      const month = monthByKey(key);
      ["income", "expense"].forEach((kind) => planningSectionsForMonth(kind, month).forEach((section) => section.rows.forEach((row) => {
        const serie = seriesKeyForRow(row);
        if (serie !== cargo && serie !== cobro) seriesOverrides[overrideKeyForRow(row, month)] = { deleted: true };
      })));
    });
    saveSeriesOverrides();
    refreshAllSectionsAfterDataChange();
  }, { cargo: CARGO, cobro: COBRO });
  await page.goto("/index.html?v3=1&agenda=1#control-cuentas");
  const lista = page.locator(".control-cuentas h3:has-text('Próximos movimientos') ~ ul li");
  await expect(page.locator(".control-cuentas")).toBeVisible({ timeout: 20000 });
  const n = await lista.count();
  expect(n, "menos de cinco movimientos").toBeLessThan(5);
  const fila = lista.filter({ hasText: "Recibo tarde F4" }).first();
  await expect(fila).toBeVisible();
  await expect(fila.locator("time")).toHaveAttribute("datetime", "2027-01-08");
  await expect(fila).toContainText("Día conocido");
  await expect(fila).toContainText("−90");
  expect(errores, errores.join(" | ")).toEqual([]);
});

test("Repaso semanal: pinta la pregunta, abre el selector dentro del diálogo, aplica y vuelve a pintar; Escape cierra el selector, no el repaso", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.setViewportSize({ width: 390, height: 900 });
  await abrir(page, "/index.html?v3=1&agenda=1#movements");
  await page.waitForFunction(() => typeof repasoV2Open === "function" && document.querySelector("[data-mov-v2-repaso]"), null, { timeout: 20000 });
  await page.click("[data-mov-v2-repaso]");
  const dialogo = page.locator("#repasoV2");
  await expect(dialogo).toBeVisible();
  await page.evaluate(() => { repasoV2.paso = 2; repasoV2Render(); });
  const q = dialogo.locator(".rep-v2-esperado", { hasText: "«Recibo tarde F4» no ha llegado" });
  await expect(q).toBeVisible();
  const antes = await almacenes(page);
  await q.locator('[data-expected-response="late"]').click();
  const campo = q.locator("[data-expected-fecha]");
  await expect(campo).toBeVisible();
  await expect(campo).toBeFocused();
  await expect(campo).toHaveAttribute("max", "2027-01-10");
  await page.keyboard.press("Escape");
  await expect(dialogo).toBeVisible();
  await expect(q.locator('[data-expected-response="late"]')).toBeFocused();
  expect(await almacenes(page)).toEqual(antes);
  await q.locator('[data-expected-response="late"]').click();
  await campo.fill("2027-01-08");
  await expect(q.locator("[data-expected-fecha-minimo]")).toContainText("Punto más bajo previsto");
  await q.locator('[data-expected-fecha-accion="aplicar"]').click();
  await expect(dialogo.locator(".rep-v2-esperado", { hasText: "«Recibo tarde F4»" })).toHaveCount(0);
  await expect(dialogo).toBeVisible();
  expect(JSON.parse((await almacenes(page)).fechas).moves[ID_CARGO]).toMatchObject({ date: "2027-01-08" });
  await expect(dialogo.locator(".rep-v2-esperado [data-home-expected]").first()).toBeFocused(); // la siguiente pregunta, dentro del diálogo
  expect(errores, errores.join(" | ")).toEqual([]);
});

// Cruce de mes: los saldos se ponen ya en enero (la previsión empieza en enero) con el recibo de diciembre movido al 8 o al 10 de enero.
async function enEnero(page, { dia = 2, movidoA = "2027-01-08" } = {}) {
  await page.clock.install({ time: new Date(2027, 0, dia, 9, 0, 0) });
  await page.goto("/index.html?v3=1&agenda=1#movements");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && typeof monthByKey === "function" && monthByKey("2027-01") && typeof llegaraTardeAbrir === "function");
  await sembrar(page);
  await page.evaluate(({ clave, movidoA: fecha }) => {
    localStorage.setItem(storageKey("ocurrencia-fechas"), JSON.stringify({ moves: { [clave]: { date: fecha, from: "2026-12-12", at: "2026-12-20T09:00:00.000Z" } } }));
    state.balanceDate = "2027-01-02";
    ["balanceDate", "registrarBalanceDate"].forEach((id) => { if (qs(id)) qs(id).value = "2027-01-02"; });
    saveBalanceSettings();
    refreshAllSectionsAfterDataChange();
  }, { clave: ID_CARGO, movidoA });
  await page.waitForFunction(() => monthKey(modelStartDate()) === "2027-01");
}

// Un extracto con el recibo (dentro del mismo lote que la importación: DEC-12, la casación de fase 4 y los reales), con una regla de concepto a la partida.
const importar = (page, { fecha, importe }) => page.evaluate(({ fecha: date, importe: amount, cargo }) => {
  const t = { date, valueDate: date, month: date.slice(0, 7), movement: "RECIBO TARDE F4", details: "Recibo sintético", amount, balance: null, account: "" };
  movementMappings = { ...movementMappings, [movementMappingKey(t)]: { kind: "expense", rowKey: cargo, label: "Recibo tarde F4", updatedAt: "t" } };
  baseData = { ...baseData, transactions: mergeTransactions(baseData.transactions || [], [t]) };
  refreshMovementRollups();
  expectedAutoConfirmOnImport([t]);
  const hechos = llegaraTardeImputarAlImportar([t]);
  applyMovementMappingsToActuals();
  saveMovementMappings(); saveIncomeActuals(); saveExpenseActuals();
  refreshAllSectionsAfterDataChange();
  renderDecisionInboxCard();
  return { hechos, id: transactionIdentity(t) };
}, { fecha, importe, cargo: CARGO });

const realesDe = (page) => page.evaluate((cargo) => {
  const row = rowForSeriesKey(cargo);
  return { dic: expenseActuals[actualKeyForRow(row, expectedMonthByKey("2026-12"))] ?? null, ene: expenseActuals[actualKeyForRow(row, expectedMonthByKey("2027-01"))] ?? null };
}, CARGO);

test("Cruce de mes: con los saldos de enero, el recibo de diciembre movido al 8/01 sigue en la previsión; al importarlo cuenta para diciembre y el de enero se conserva", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
  await page.setViewportSize({ width: 390, height: 900 });
  await enEnero(page);
  const d = await leer(page, CARGO);
  expect(d.eventos, "la de diciembre el 8 (de diciembre) y la propia de enero el 12; una vez cada una").toEqual([
    { date: "2027-01-08", mes: "2026-12", amount: 90, kind: "outflow" },
    { date: "2027-01-12", mes: "2027-01", amount: 90, kind: "outflow" },
  ]);
  expect(d.ocurrencias.map((o) => [o.date, o.mes, o.estado])).toEqual([["2027-01-08", "2026-12", "movido"], ["2027-01-12", "2027-01", "previsto"]]);
  expect(d.preguntas, "aún no toca preguntar por ninguna").toEqual([]);
  // Importe exacto en caja el día movido, no antes.
  const caja = await page.evaluate(() => {
    const rows = canonicalDailyEngineRuns.active.rows;
    const r = (date) => rows.find((row) => row.date === date);
    return { siete: r("2027-01-07").outflows, ocho: r("2027-01-08").events.filter((e) => e.mes === "2026-12").map((e) => e.amount), valido: canonicalDailyEngineRuns.active.invariants.valid };
  });
  expect(caja.ocho).toEqual([90]);
  expect(caja.valido).toBe(true);
  // Recarga: igual.
  await page.reload();
  await page.waitForFunction(() => typeof monthByKey === "function" && monthByKey("2027-01") && canonicalDailyEngineRuns?.active?.rows?.length);
  expect((await leer(page, CARGO)).eventos).toEqual(d.eventos);

  // Llega el recibo el 8/01 (extracto): cuenta para diciembre; la mensualidad de enero sigue prevista el 12; nada se pregunta dos veces.
  await page.clock.setFixedTime(new Date(2027, 0, 9, 9, 0, 0));
  const imp = await importar(page, { fecha: "2027-01-08", importe: -90 });
  expect(imp.hechos.map((h) => [h.decision, h.mes])).toEqual([["movida", "2026-12"]]);
  expect(await realesDe(page)).toEqual({ dic: 90, ene: null });
  const tras = await leer(page, CARGO);
  expect(tras.eventos.filter((e) => e.mes === "2026-12"), "ya llegó: no se arrastra").toEqual([]);
  expect(tras.eventos.filter((e) => e.mes === "2027-01")).toEqual([{ date: "2027-01-12", mes: "2027-01", amount: 90, kind: "outflow" }]);
  expect(tras.esperado.find((e) => e.mes === "2027-01")).toMatchObject({ date: "2027-01-12", certain: true });
  expect(tras.preguntas).toEqual([]);
  await expect(bandeja(page).locator("li", { hasText: "Recibo tarde F4" })).toHaveCount(0);
  expect(errores, errores.join(" | ")).toEqual([]);
});

test("Cruce de mes ambiguo: el recibo del 10/01 encaja con diciembre (movido al 10) y con enero (el 12): queda por revisar, sin marcar enero; el hogar elige y puede deshacer", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.setViewportSize({ width: 390, height: 900 });
  await enEnero(page, { dia: 16, movidoA: "2027-01-10" });
  await page.evaluate(() => { expectedLedgerCoveredUntil = () => "2027-01-16"; expectedLedgerCoveredRanges = () => [{ from: "2000-01-01", to: "2027-01-16" }]; });
  // Antes de importar, el 16/01 ya toca preguntar por el de diciembre (movido al 10): la bandeja lo pregunta aunque la previsión empiece en enero.
  expect((await leer(page, CARGO)).preguntas).toEqual([ID_CARGO]);
  const imp = await importar(page, { fecha: "2027-01-10", importe: -90 });
  expect(imp.hechos.map((h) => [h.decision, h.candidatos])).toEqual([["revisar", ["2026-12", "2027-01"]]]);
  expect(await realesDe(page), "no cuenta en ninguno mientras está por revisar").toEqual({ dic: null, ene: null });
  const d = await leer(page, CARGO);
  expect(d.preguntas, "sin pregunta duplicada: solo «¿De qué mes es?»").toEqual([]);
  const q = bandeja(page).locator("li", { hasText: "¿De qué mes es «Recibo tarde F4»?" });
  await expect(q).toBeVisible({ timeout: 20000 });
  await expect(q).toContainText("no cuenta en ninguno de los dos");
  await expect(bandeja(page).locator("li", { hasText: "Recibo tarde F4" })).toHaveCount(1);
  const dic = q.getByRole("button", { name: "Es el de dic 26" });
  await expect(q.getByRole("button", { name: "Es el de ene 27" })).toBeVisible();
  const medidas = await q.locator("button").evaluateAll((ns) => ns.map((n) => Math.round(n.getBoundingClientRect().height)));
  for (const alto of medidas) expect(alto).toBeGreaterThanOrEqual(44);
  await dic.click();
  await expect(page.locator("#undoToastMessage")).toContainText("cuenta para dic 26");
  expect(await realesDe(page)).toEqual({ dic: 90, ene: null });
  await expect(bandeja(page).locator("li", { hasText: "¿De qué mes es" })).toHaveCount(0);
  await page.locator("#undoToastButton").click();
  expect(await realesDe(page), "Deshacer: otra vez por revisar").toEqual({ dic: null, ene: null });
  await expect(bandeja(page).locator("li", { hasText: "¿De qué mes es «Recibo tarde F4»?" })).toBeVisible();
  expect(errores, errores.join(" | ")).toEqual([]);
});

test("Cruce de mes y registro: en enero, «Ya está pagado» del recibo de diciembre movido escribe en diciembre; la mensualidad de enero se conserva", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.setViewportSize({ width: 390, height: 900 });
  await enEnero(page, { dia: 16, movidoA: "2027-01-10" });
  await page.evaluate(() => { expectedLedgerCoveredUntil = () => "2027-01-16"; expectedLedgerCoveredRanges = () => [{ from: "2000-01-01", to: "2027-01-16" }]; renderDecisionInboxCard(); });
  const q = pregunta(page, "«Recibo tarde F4» no ha llegado");
  await expect(q).toBeVisible({ timeout: 20000 });
  await expect(q).toContainText("10 ene");
  await q.locator('[data-expected-response="paid"]').click();
  await expect(page.locator("#undoToastMessage")).toContainText("registrado");
  expect(await realesDe(page)).toEqual({ dic: 90, ene: null });
  const d = await leer(page, CARGO);
  expect(d.eventos, "la de diciembre ya no se arrastra; la de enero, en su día").toEqual([{ date: "2027-01-12", mes: "2027-01", amount: 90, kind: "outflow" }]);
  expect(d.esperado.find((e) => e.mes === "2027-01"), "la de enero se sigue esperando el 12").toEqual({ mes: "2027-01", date: "2027-01-12", certain: true });
  expect(d.preguntas, "la de diciembre ya llegó: no se vuelve a preguntar").toEqual([]);
  await expect(bandeja(page).locator("li", { hasText: "Recibo tarde F4" })).toHaveCount(0);
  expect(errores, errores.join(" | ")).toEqual([]);
});

test("Hoy: «Disponible hasta cobrar» y su mínimo no anticipan el cobro movido (Tabler, por defecto)", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.setViewportSize({ width: 390, height: 900 });
  await abrir(page, "/index.html#movements");
  const titular = async () => {
    await page.evaluate(() => { history.pushState(null, "", "#home"); setActiveView("home"); });
    const hero = page.locator("#hoyV2 .hoy-v2-hero");
    await expect(hero).toBeVisible({ timeout: 20000 });
    const datos = await page.evaluate(() => {
      const hero = document.querySelector("#hoyV2 .hoy-v2-hero");
      return { kicker: hero.querySelector(".hoy-v2-kicker")?.textContent.trim(), cifra: hero.querySelector(".hoy-v2-figure")?.textContent.trim(), frase: hero.querySelector(".hoy-v2-sentence")?.textContent.trim() };
    });
    await page.evaluate(() => { history.pushState(null, "", "#movements"); setActiveView("movements"); });
    await soloLosDeLaPrueba(page);
    return datos;
  };
  const antes = await titular();
  expect(antes.kicker).toContain("Disponible hasta cobrar");
  const q = pregunta(page, "¿Ha llegado «Cobro tarde F4»?");
  await expect(q).toBeVisible({ timeout: 20000 });
  await q.locator('[data-expected-response="notYet"]').click();
  await q.locator("[data-expected-fecha]").fill("2027-01-10");
  await q.locator('[data-expected-fecha-accion="aplicar"]').click();
  await expect(q).toBeHidden();
  // El cobro de diciembre ya no está antes del 10/01 en la serie de la que sale la cifra.
  const serie = await page.evaluate((s) => canonicalDailyEngineRuns.active.rows.filter((r) => r.date >= "2026-12-20" && r.date < "2027-01-10").flatMap((r) => r.events.filter((e) => e.serie === s && e.mes === "2026-12")).length, COBRO);
  expect(serie).toBe(0);
  const despues = await titular();
  // La cifra hasta cobrar y su mínimo no cuentan con esos 500 € antes: no suben al moverlo (ya no se suponía cobrado) y el mínimo no cambia de día.
  expect(despues).toEqual(antes);
  expect(errores, errores.join(" | ")).toEqual([]);
});
