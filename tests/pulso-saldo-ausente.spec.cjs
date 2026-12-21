const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { instalarRegistroEscrituras, esperarLibroEstable, marcaEscrituras, escriturasDesde, describirEscrituras } = require("./helpers/escrituras-almacenamiento.cjs");

// H9 en la interfaz (docs/PULSO_SALDO_AUSENTE_2026-12-20.md): el Pulso de saldos, tal como lo enseña Control financiero, conserva la
// AUSENCIA de un saldo declarado («Sin saldo», o el extracto si lo hay), un 0 escrito sigue siendo «0,00 €» y en «Auto por fecha»
// el reparto del plan no se rotula como declarado. Estado sintético sembrado en localStorage antes de cargar (datos de la demo,
// ficticios). Consultar el Pulso no escribe nada.
//
const CLAVE = "balanceSettings:demo-publico-anonimizado";
const HOY = new Date(2026, 11, 16, 12);
const DECLARADO = "2026-12-10";

async function abrirControl(page, sembrado) {
  await instalarRegistroEscrituras(page);
  await page.addInitScript(([clave, valor]) => {
    if (sessionStorage.getItem("pulso-sembrado")) return; // solo la primera carga: la recarga ve lo que quedó
    sessionStorage.setItem("pulso-sembrado", "1");
    localStorage.setItem(clave, JSON.stringify(valor));
  }, [CLAVE, sembrado]);
  await page.clock.setFixedTime(HOY);
  await page.goto("/index.html#control-cuentas");
  await expect(page.locator(".control-cuentas .agenda-saldos dt").first()).toBeVisible({ timeout: 20000 });
}

const fila = (page, cuenta) => page.locator(".control-cuentas .agenda-saldos > div").filter({ has: page.locator("dt", { hasText: cuenta }) }).locator("dd");

/** Cambia el estado en memoria y repinta Control por su vía (sin render(), que volvería a normalizar los saldos). */
async function repintar(page, cambio) {
  await page.evaluate(cambio);
  await page.evaluate(() => { const vista = qs("control-cuentas"); vista.hidden = true; vista.hidden = false; });
}

for (const width of [390, 1440]) {
  test(`Pulso de saldos · ausente, extracto, cero y fechas iguales en «Real manual», sin escrituras, a ${width} px`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.setViewportSize({ width, height: width < 861 ? 844 : 900 });
    await abrirControl(page, { balanceDate: DECLARADO, balanceMode: "manual", manualInitialCash: 500, manualCaixaBalance: 0, manualMediolanumBalance: 500, efectivoBalance: 0 });
    await esperarLibroEstable(page);
    const marca = await marcaEscrituras(page);

    // (c) Cero explícito: «0,00 €», declarado, con su fecha.
    await expect(fila(page, "CaixaBank")).toContainText("0,00 €");
    await expect(fila(page, "CaixaBank")).toContainText("Saldo declarado · 10 dic");
    await expect(fila(page, "Mediolanum")).toContainText("500,00 €");

    // (a) Una sola cuenta ausente: esa «Sin saldo», la otra con su importe.
    await repintar(page, () => { state.caixaBalance = null; });
    await expect(fila(page, "CaixaBank")).toContainText("Sin saldo");
    await expect(fila(page, "CaixaBank")).toContainText("Actualiza el saldo o importa un extracto");
    await expect(fila(page, "CaixaBank")).not.toContainText("€");
    await expect(fila(page, "Mediolanum")).toContainText("500,00 €");
    for (const vacio of ["", "  ", "abc"]) {
      await page.evaluate((v) => { state.caixaBalance = v; }, vacio);
      await page.evaluate(() => { const vista = qs("control-cuentas"); vista.hidden = true; vista.hidden = false; });
      await expect(fila(page, "CaixaBank")).toContainText("Sin saldo");
    }
    expect(await page.evaluate(() => balancePulseAccounts().map((c) => c.known.source))).toEqual(["ninguno", "declarado"]);

    // (b) Ausente + extracto: el extracto, aunque sea anterior a la fecha de los saldos.
    await repintar(page, () => { state.caixaBalance = null; baseData.transactions = [{ date: "2026-12-01", amount: -10, balance: 321.45, account: "CaixaBank" }]; });
    await expect(fila(page, "CaixaBank")).toContainText("321,45 €");
    await expect(fila(page, "CaixaBank")).toContainText("Extracto · 1 dic");

    // (d) Fechas iguales: con declarado, gana el declarado (regla de knownBalance); ausente, el extracto.
    await repintar(page, () => { state.caixaBalance = 100; baseData.transactions = [{ date: "2026-12-10", amount: -10, balance: 90, account: "CaixaBank" }]; });
    await expect(fila(page, "CaixaBank")).toContainText("100,00 €");
    await expect(fila(page, "CaixaBank")).toContainText("Saldo declarado · 10 dic");
    await repintar(page, () => { state.caixaBalance = null; });
    await expect(fila(page, "CaixaBank")).toContainText("90,00 €");
    await expect(fila(page, "CaixaBank")).toContainText("Extracto · 10 dic");

    // (g) Consultar el Pulso (Control y la lectura) no escribe nada.
    await page.evaluate(() => { balancePulseAccounts(); accountBalancesForPulse(); });
    const escritas = await escriturasDesde(page, marca);
    expect(escritas, describirEscrituras(escritas)).toEqual([]);

    // Letra, desborde.
    const letra = await page.locator(".control-cuentas .agenda-saldos :is(dt, dd, small)").evaluateAll((els) => Math.min(...els.map((el) => parseFloat(getComputedStyle(el).fontSize))));
    expect(letra).toBeGreaterThanOrEqual(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // (f) Recarga: lo guardado (el 0 escrito) sigue siendo «0,00 €» declarado; lo que se cambió en memoria no se guardó.
    await page.reload();
    await expect(fila(page, "CaixaBank")).toContainText("0,00 €", { timeout: 20000 });
    await expect(fila(page, "CaixaBank")).toContainText("Saldo declarado · 10 dic");
    const guardado = await page.evaluate((clave) => JSON.parse(localStorage.getItem(clave)), CLAVE);
    expect(guardado.manualCaixaBalance).toBe(0);
    expect(guardado.manualMediolanumBalance).toBe(500);
    expect(errores).toEqual([]);
  });
}

test("Pulso de saldos · «Auto por fecha»: el reparto del plan no es un declarado; con extracto, el extracto; tras recargar, igual", async ({ page }) => {
  test.setTimeout(150000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirControl(page, { balanceDate: DECLARADO, balanceMode: "auto", manualInitialCash: 500, manualCaixaBalance: 0, manualMediolanumBalance: 500, efectivoBalance: 0 });
  await esperarLibroEstable(page);
  const marca = await marcaEscrituras(page);

  const comprobarAuto = async () => {
    const cuentas = await page.evaluate(() => balancePulseAccounts().map((c) => c.known));
    for (const known of cuentas) {
      expect(known.source).toBe("estimado");
      expect(known.date).toBe("");
      expect(Number.isFinite(known.value)).toBe(true);
    }
    for (const cuenta of ["CaixaBank", "Mediolanum"]) {
      await expect(fila(page, cuenta)).toContainText("sin fecha");
      await expect(fila(page, cuenta)).not.toContainText("Saldo declarado");
    }
  };
  await comprobarAuto();

  await repintar(page, () => { baseData.transactions = [{ date: "2026-12-01", amount: -1, balance: 77, account: "Mediolanum" }]; });
  await expect(fila(page, "Mediolanum")).toContainText("77,00 €");
  await expect(fila(page, "Mediolanum")).toContainText("Extracto · 1 dic");
  await expect(fila(page, "CaixaBank")).toContainText("sin fecha");

  await page.evaluate(() => { balancePulseAccounts(); accountBalancesForPulse(); });
  const escritas = await escriturasDesde(page, marca);
  expect(escritas, describirEscrituras(escritas)).toEqual([]);

  await page.reload();
  await expect(page.locator(".control-cuentas .agenda-saldos dt").first()).toBeVisible({ timeout: 20000 });
  await comprobarAuto();
  expect(errores).toEqual([]);
});

for (const mode of ["manual", "auto"]) {
  test("H9 · arranque, recarga y edición aislada en " + mode, async ({ page }) => {
    test.setTimeout(120000);
    const seed = { balanceDate: DECLARADO, balanceMode: mode, manualInitialCash: 3000, manualCaixaBalance: null, manualMediolanumBalance: 500, efectivoBalance: 0 };
    await abrirControl(page, seed);
    const saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), CLAVE);
    for (let n = 0; n < 2; n++) {
      if (n) await page.reload();
      await expect(fila(page, "CaixaBank")).toContainText(mode === "manual" ? "Sin saldo" : "Estimado", { timeout: 20000 });
      await esperarLibroEstable(page);
      expect(await saved()).toEqual(seed);
      if (mode === "auto") {
        expect(await page.evaluate(() => repasoV2Modelo().items.every((i) => i.canConfirm && i.known.source === "estimado"))).toBe(true);
      }
    }
    expect(await page.evaluate((key) => window.__escrituras.filter((e) => e.clave === key && !e.identica), CLAVE)).toEqual([]);
    if (mode === "auto") return;
    const edit = (id, value) => page.evaluate(([key, amount]) => {
      const field = qs(key);
      field.value = amount;
      field.dispatchEvent(new Event("change", { bubbles: true }));
    }, [id, value]);
    await edit("registrarMediolanumBalance", "600");
    expect(await saved()).toMatchObject({ manualCaixaBalance: null, manualMediolanumBalance: 600 });
    await edit("registrarCaixaBalance", "0");
    await page.reload();
    await expect(fila(page, "CaixaBank")).toContainText("Saldo declarado", { timeout: 20000 });
    expect(await saved()).toMatchObject({ manualCaixaBalance: 0, manualMediolanumBalance: 600 });
  });
}
