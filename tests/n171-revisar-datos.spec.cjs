const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// N171 (16/12/2026) · «Revisar mis datos» en Ajustes › Datos: lista lo que no cuadra, por gravedad, y lleva a la pantalla donde se arregla.
// Solo lee. Datos FICTICIOS inyectados en memoria (nada se guarda).
async function abrir(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`lista lo que no cuadra, escapa el texto, lleva a su pantalla y no guarda nada, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(150000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await abrir(page, "/index.html?v3=1#ajustes");
    const tarjeta = page.locator("#revisarDatosCard");
    await expect(tarjeta).toHaveCount(1, { timeout: 20000 });
    await page.locator("#ajustesArea-datos").click();
    await expect(tarjeta).toBeVisible();
    await page.evaluate(() => {
      const d = new Date(); d.setDate(d.getDate() + 5);
      const futura = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      // N174: un traspaso marcado sin su otra mitad (el tipo de acción lo da la app; aquí, una marca de prueba).
      globalThis.actionTypeEntryForMovement = (row) => (row.marca ? { actionType: "transferencia_interna" } : null);
      baseData.transactions = [{ date: futura, amount: -30, movement: "<b>Mañana</b>" }, { date: "2026-12-01", amount: "no", label: "Sin importe" },
        { date: "2026-12-02", amount: -500, movement: "Traspaso a ahorro", account: "corriente", marca: true },
        { date: "2026-12-03", amount: -12, movement: "KIOSKO NORTE CENTRO", details: "" }];
      // N173: dos reglas por palabras que empatan en concreción y mandan a partidas distintas (motor real, partidas inventadas).
      const P = FinanceCanonicalPatternRules;
      const a = P.build({ kind: "expense", words: "kiosko norte", rowKey: "expense|ocio", now: "2026-12-10T10:00:00Z" });
      const b = P.build({ kind: "expense", words: "kiosko centro", rowKey: "expense|prensa", now: "2026-12-11T10:00:00Z" });
      movementMappings = { ...movementMappings, [a.key]: a.value, [b.key]: b.value };
      // N175: el último libro calculado trae un saldo declarado que no cuadra y un salto de saldo (se enseña lo que ya calculan Cierre y el libro).
      canonicalLedgerSnapshot = { entries: [], quality: { balanceGapCount: 1 } };
      globalThis.cierreAccountReconciliation = () => [{ id: "caixabank", label: "CaixaBank", declared: 1200, calculated: 1150, diff: 50, status: "descuadra" }];
    });
    // Solo lee: durante el clic (el manejador es síncrono) no hay ninguna escritura en el almacenamiento. Se mide dentro de la página porque la
    // app puede escribir por su cuenta entre dos lecturas (datos de la demo en el CI) y eso no es de N171.
    const escrituras = await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      let n = 0;
      Storage.prototype.setItem = function (...args) { n += 1; return original.apply(this, args); };
      try { document.querySelector('#revisarDatosCard [data-revisar-datos="ir"]').click(); } finally { Storage.prototype.setItem = original; }
      return n;
    });
    expect(escrituras, "solo lee: el clic no escribe en el almacenamiento").toBe(0);
    const futura = tarjeta.locator('[data-revisar-hallazgo="fecha-futura"]');
    await expect(futura).toBeVisible();
    await expect(futura).toContainText("fecha posterior a hoy");
    await expect(tarjeta.locator('[data-revisar-hallazgo="sin-importe"]')).toBeVisible();
    await expect(tarjeta.locator('[data-revisar-hallazgo="reglas-contradictorias"]')).toContainText("KIOSKO");
    await expect(tarjeta.locator('[data-revisar-hallazgo="saldo-declarado"]')).toContainText("CaixaBank");
    await expect(tarjeta.locator('[data-revisar-hallazgo="saltos-de-saldo"]')).toBeVisible();
    await expect(tarjeta.locator('[data-revisar-hallazgo="traspaso-sin-pareja"]')).toContainText("falta la otra mitad");
    expect(await tarjeta.locator("b").count(), "el texto del movimiento no se interpreta como HTML").toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar").toBe(true);
    await futura.locator("[data-revisar-datos-ir]").dispatchEvent("click");
    await expect(page).toHaveURL(/#movements$/);
    expect(errores).toEqual([]);
  });
}

test("sin movimientos que revisar, «Todo cuadra»; y con ?v3=0 no hay tarjeta", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page, "/index.html?v3=1#ajustes");
  const tarjeta = page.locator("#revisarDatosCard");
  await expect(tarjeta).toHaveCount(1, { timeout: 20000 });
  await page.locator("#ajustesArea-datos").click();
  await expect(tarjeta).toBeVisible();
  await page.evaluate(() => { baseData.transactions = []; globalThis.svdCuotasPlanModelo = () => null; canonicalLedgerSnapshot = null; });
  await tarjeta.locator('[data-revisar-datos="ir"]').dispatchEvent("click");
  await expect(tarjeta.locator("[data-revisar-vacio]")).toContainText("Todo cuadra");
  await abrir(page, "/index.html?v3=0#ajustes");
  await expect(page.locator("#revisarDatosCard")).toHaveCount(0);
});

test("N182 · contratos repetidos o activos sin cuota salen en «Revisar mis datos» y llevan a Deuda › Contratos", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page, "/index.html?v3=1#ajustes");
  const tarjeta = page.locator("#revisarDatosCard");
  await expect(tarjeta).toHaveCount(1, { timeout: 20000 });
  await page.locator("#ajustesArea-datos").click();
  await page.evaluate(() => {
    baseData.transactions = []; globalThis.svdCuotasPlanModelo = () => null; canonicalLedgerSnapshot = null;
    globalThis.debtContractBundle = () => ({ contracts: [{ id: "x1", entity: "Banco FICTICIO", type: "préstamo" }, { id: "x2", entity: "Caja FICTICIA", type: "tarjeta" }], quality: { issues: [{ severity: "warning", code: "duplicate-contract", contractId: "x1" }, { severity: "warning", code: "active-without-scheduled-payment", contractId: "x2" }] } });
  });
  await tarjeta.locator('[data-revisar-datos="ir"]').dispatchEvent("click");
  await expect(tarjeta.locator('[data-revisar-hallazgo="contratos-duplicados"]')).toContainText("Banco FICTICIO · préstamo");
  await expect(tarjeta.locator('[data-revisar-hallazgo="contratos-activos-sin-cuota"]')).toContainText("Caja FICTICIA · tarjeta");
  await tarjeta.locator('[data-revisar-hallazgo="contratos-duplicados"] [data-revisar-datos-ir]').dispatchEvent("click");
  await expect(page).toHaveURL(/#deuda-contratos$/);
});

test("N183 · una partida puesta dos veces en el mismo mes sale en «Revisar mis datos»; el plan de la demo no da falsos positivos", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page, "/index.html?v3=1#ajustes");
  const tarjeta = page.locator("#revisarDatosCard");
  await expect(tarjeta).toHaveCount(1, { timeout: 20000 });
  await page.locator("#ajustesArea-datos").click();
  await page.evaluate(() => { baseData.transactions = []; globalThis.svdCuotasPlanModelo = () => null; canonicalLedgerSnapshot = null; });
  await tarjeta.locator('[data-revisar-datos="ir"]').dispatchEvent("click");
  await expect(tarjeta.locator("[data-revisar-vacio]")).toContainText("Todo cuadra"); // el plan de la demo, sin repeticiones
  const antes = await page.evaluate(() => JSON.stringify(customPlanningRows));
  await page.evaluate(() => {
    const mes = forecastMonths()[1];
    const seccion = baseData.monthlyPlanning.sections.find((s) => s.kind === "expense");
    ["a", "b"].forEach((x) => customPlanningRows.push({ id: `e2e-n183-${x}`, custom: true, kind: "expense", sectionName: seccion.name, label: "Seguro FICTICIO", monthKey: mes.key, plannedValue: 321 }));
  });
  await tarjeta.locator('[data-revisar-datos="ir"]').dispatchEvent("click");
  await expect(tarjeta.locator('[data-revisar-hallazgo="partidas-repetidas"]')).toContainText("«Seguro FICTICIO»");
  await tarjeta.locator('[data-revisar-hallazgo="partidas-repetidas"] [data-revisar-datos-ir]').dispatchEvent("click");
  await expect(page).toHaveURL(/#plan$/);
  expect(antes).not.toContain("e2e-n183"); // el aviso no escribió nada: las dos partidas las puso la propia prueba
});

test("N185 · «Copiar el resumen» copia solo recuentos; si el navegador no deja, enseña un cuadro para copiarlo", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page, "/index.html?v3=1#ajustes");
  const tarjeta = page.locator("#revisarDatosCard");
  await expect(tarjeta).toHaveCount(1, { timeout: 20000 });
  await page.locator("#ajustesArea-datos").click();
  await page.evaluate(() => {
    baseData.transactions = [{ date: "mañana", amount: 5, movement: "COMERCIO SECRETO", account: "caixabank" }]; globalThis.svdCuotasPlanModelo = () => null; canonicalLedgerSnapshot = null;
    globalThis.__copiado = null;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => { globalThis.__copiado = t; } } });
  });
  await tarjeta.locator('[data-revisar-datos="ir"]').dispatchEvent("click");
  await tarjeta.locator('[data-revisar-datos="copiar"]').dispatchEvent("click");
  await expect(tarjeta.locator("[data-revisar-copiado]")).toContainText("Copiado");
  const copiado = await page.evaluate(() => globalThis.__copiado);
  expect(copiado).toMatch(/^Revisar mis datos · \d{4}-\d{2}-\d{2} · 13 comprobaciones · 1 con algo/);
  expect(copiado).toContain("- fecha-no-valida · Cambia cifras · n=1 · veredicto: ?");
  expect(copiado).not.toContain("SECRETO");
  // Sin permiso para el portapapeles: un cuadro con el texto.
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("denegado"); } } }));
  await tarjeta.locator('[data-revisar-datos="copiar"]').dispatchEvent("click");
  await expect(tarjeta.locator("[data-revisar-resumen]")).toHaveValue(/fecha-no-valida/);
});
