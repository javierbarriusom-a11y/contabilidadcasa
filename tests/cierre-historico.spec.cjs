const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Cierre histórico (15/12/2026, petición del hogar; solo con ?v3=1) · «Cerrar como histórico los meses anteriores»: firma los meses sin firmar anteriores al primero
// que el hogar firmó de verdad, un cierre por mes, SIN guardar saldos, patrimonio ni cartas. La nube se simula con una RPC falsa. Datos FICTICIOS.
async function preparar(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof renderCierre === "function" && typeof baseData !== "undefined");
  await page.evaluate(() => {
    const fila = (mes, dia) => ({ date: `${mes}-${dia}`, valueDate: `${mes}-${dia}`, month: mes, movement: "SUPER FICTICIO", details: "", amount: -20, balance: null, account: "CaixaBank", source: "csv" });
    baseData.transactions = mergeTransactions(baseData.transactions || [], ["2026-01", "2026-02", "2026-03", "2026-08"].map((m) => fila(m, "10")));
    monthClosures = [{ id: "c-jul", monthKey: "2026-07", status: "closed", closedAt: "2026-07-31T10:00:00.000Z", occurredAt: "2026-07-31T10:00:00.000Z", reason: "Mes conciliado y revisado", actuals: { income: {}, expense: {} } }];
    window.__rpc = [];
    remoteUser = { id: "usuario-ficticio", email: "ficticio@example.test" };
    remoteHeadSnapshotId = "head-0";
    supabaseClient = { rpc: async (nombre, args) => { window.__rpc.push({ nombre, mes: args.p_month_key, motivo: args.p_reason, esperado: args.p_expected_head_snapshot_id }); return { error: null }; } };
    window.__confirmaciones = 0;
    requestOperationConfirmation = async ({ defaultReason }) => { window.__confirmaciones += 1; return { reason: defaultReason }; };
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`cierra como histórico los meses anteriores al primero firmado, sin tocar saldos ni patrimonio, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize(viewport);
    await preparar(page, "/index.html?v3=1#cierre");
    const antes = await page.evaluate(() => JSON.stringify([localStorage.getItem(storageKey("debt-capital-snapshot-at-close")), localStorage.getItem(storageKey("month-close-balances"))]));
    await page.evaluate(() => renderCierre());
    const boton = page.locator("[data-cierre-historico]");
    await expect(boton).toBeVisible();
    await expect(boton).toContainText("3 meses anteriores");
    expect(await boton.getAttribute("data-cierre-historico")).toBe("2026-01,2026-02,2026-03"); // agosto (posterior al primero firmado) queda fuera
    await boton.click();
    await expect.poll(() => page.evaluate(() => window.__rpc.length)).toBe(3);
    const rpc = await page.evaluate(() => window.__rpc);
    expect(rpc.map((r) => r.mes)).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(rpc[0].motivo).toMatch(/^Histórico aceptado como cierto/);
    expect(rpc[0].esperado).toBe("head-0");
    expect(rpc[1].esperado).not.toBe("head-0"); // cada cierre parte de la versión que dejó el anterior
    expect(await page.evaluate(() => window.__confirmaciones)).toBe(2); // doble confirmación
    const firmados = await page.evaluate(() => ["2026-01", "2026-02", "2026-03", "2026-08"].map((m) => isSignedClosedMonthKey(m)));
    expect(firmados).toEqual([true, true, true, false]);
    // Nada de lo que un cierre normal guarda con los datos de hoy.
    expect(await page.evaluate(() => JSON.stringify([localStorage.getItem(storageKey("debt-capital-snapshot-at-close")), localStorage.getItem(storageKey("month-close-balances"))]))).toBe(antes);
    await expect(page.locator("#monthCloseStatus")).toContainText("3 meses cerrados como histórico");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errores).toEqual([]);
  });
}

test("si la nube falla a mitad, se para, dice cuántos y los firmados se quedan", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await preparar(page, "/index.html?v3=1#cierre");
  await page.evaluate(() => {
    supabaseClient = { rpc: async (nombre, args) => { window.__rpc.push({ mes: args.p_month_key }); return args.p_month_key === "2026-02" ? { error: { message: "Otra sesión publicó una revisión más reciente." } } : { error: null }; } };
    renderCierre();
  });
  await page.locator("[data-cierre-historico]").click();
  await expect(page.locator("#monthCloseStatus")).toContainText("Se cerraron 1 de 3");
  expect(await page.evaluate(() => ["2026-01", "2026-02"].map((m) => isSignedClosedMonthKey(m)))).toEqual([true, false]);
});

test("sin ?v3=1 no hay botón", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await page.setViewportSize({ width: 1280, height: 900 });
  await preparar(page, "/index.html#cierre");
  await page.evaluate(() => renderCierre());
  await expect(page.locator("[data-cierre-historico]")).toHaveCount(0);
});
