const path = require("node:path");
const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// PV-8 · trazado (22/12/2026, docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md): qué identidad, cuenta, divisa y mes de origen existen de verdad en el motor y en los
// movimientos, antes y después de recargar. Datos FICTICIOS y reloj fijo (10/1/2027). Solo observa: el clasificador lo inyecta la prueba, la app no lo carga.
const listo = (page) => page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && typeof monthByKey === "function" && monthByKey("2027-06") && canonicalDailyEngineRuns.active?.rows?.length);
async function abrir(page) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date(2027, 0, 10, 9, 0, 0) });
  await page.goto("/index.html?v3=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await listo(page);
  return errores;
}
const recalcular = (page) => page.evaluate(() => {
  canonicalDailyEngineRuns = { base: null, active: null, planned: null };
  refreshAllSectionsAfterDataChange();
});

test("motor: serie y mes de origen aguantan recarga y cambio de nombre; cuenta y divisa no existen, ni con vínculo", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await abrir(page);
  await page.evaluate(() => {
    insurancePolicies().push({ id: "pv8-poliza", name: "Seguro PV8", renewalDate: "2027-03-05", premium: 410 });
    saveScenarioSettings();
    customPlanningRows.push({ id: "pv8-plan", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro PV8", monthKey: "2027-03", plannedValue: 410 });
    saveCustomPlanningRows();
  });
  await recalcular(page);
  const leer = async () => {
    await page.addScriptTag({ path: path.join(__dirname, "..", "canonical-vencimientos.js") });
    return page.evaluate(() => {
      const eventos = canonicalDailyEngineRuns.active.rows.flatMap((r) => r.events);
      const poliza = insurancePolicies().find((p) => p.id === "pv8-poliza");
      const suyo = eventos.filter((e) => e.serie === "expense|pv8-plan");
      const seguro = { tipo: "seguro", id: poliza.id, mes: "2027-03", nombre: poliza.name, sentido: "outflow", importe: poliza.premium, cuenta: poliza.cuenta, divisa: poliza.currency };
      const vinculos = [{ origen: { tipo: "seguro", id: poliza.id, mes: "2027-03" }, destino: { serie: "expense|pv8-plan", mes: "2027-03" } }];
      const clasificar = (vencimiento, enlaces) => {
        const r = FinanceCanonicalVencimientos.clasificar({ vencimientos: [vencimiento], ocurrencias: eventos, vinculos: enlaces }).resultados[0];
        return [r.estado, r.motivo, r.faltan];
      };
      return {
        poliza: Object.keys(poliza).sort(),
        suyo: suyo.map((e) => ({ id: e.id, label: e.label, serie: e.serie, mes: e.mes, amount: e.amount })),
        cuentas: [...new Set(eventos.map((e) => e.accountId))],
        conDivisa: eventos.filter((e) => "currency" in e).length,
        sinSerie: [...new Set(eventos.filter((e) => !e.serie).map((e) => e.field))].sort(),
        sinVinculo: clasificar(seguro, [])[0],
        conVinculo: clasificar(seguro, vinculos),
        // Aunque el hogar declarase la cuenta y la divisa del vencimiento, las del movimiento siguen sin conocerse.
        declarado: clasificar({ ...seguro, cuenta: "cuenta-ficticia-1", divisa: "EUR" }, vinculos),
        generica: clasificar({ ...seguro, cuenta: "checking", divisa: "EUR" }, vinculos),
      };
    });
  };
  const antes = await leer();
  expect(antes.poliza).toEqual(["id", "name", "premium", "renewalDate"]);
  expect(antes.suyo).toEqual([expect.objectContaining({ label: "Seguro PV8", serie: "expense|pv8-plan", mes: "2027-03", amount: 410 })]);
  expect(antes.cuentas, "una categoría, no una cuenta").toEqual(["checking"]);
  expect(antes.conDivisa).toBe(0);
  expect(antes.sinSerie).toEqual(["saving", "variableOperationalSpend"]);
  expect(antes.sinVinculo).toBe("revisar");
  for (const caso of ["conVinculo", "declarado", "generica"]) expect(antes[caso], caso).toEqual(["no-comprobable", "faltan-datos", ["cuenta", "divisa"]]);

  await page.reload();
  await listo(page);
  expect(await leer(), "recargar no añade ni pierde evidencia").toEqual(antes);

  // Otro nombre y otra partida antes: la serie y el mes se conservan; el id del movimiento es su posición y cambia.
  await page.evaluate(() => {
    rowLabelOverrides["expense|pv8-plan"] = "Póliza renombrada";
    customPlanningRows.push({ id: "pv8-antes", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Otra PV8", monthKey: "2027-02", plannedValue: 5 });
    saveCustomPlanningRows();
  });
  await recalcular(page);
  const despues = await leer();
  expect(despues.suyo).toEqual([expect.objectContaining({ label: "Póliza renombrada", serie: "expense|pv8-plan", mes: "2027-03", amount: 410 })]);
  expect(despues.suyo[0].id).not.toBe(antes.suyo[0].id);
  for (const caso of ["conVinculo", "declarado", "generica"]) expect(despues[caso], caso).toEqual(antes[caso]);
  expect(errores).toEqual([]);
});

test("movimientos: la cuenta elegida al importar se conserva, pero ni llega al plan ni distingue dos cargos iguales", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await abrir(page);
  await page.evaluate(() => {
    customPlanningRows.push({ id: "pv8-plan", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro PV8", monthKey: "2027-03", plannedValue: 410 });
    saveCustomPlanningRows();
    const cargo = (movement, extra = {}) => ({ date: "2026-12-05", month: "2026-12", amount: -50, movement, details: "", ...extra });
    const seguro = cargo("CARGO SEGURO PV8", { account: "Mediolanum" });
    movementMappings[movementMappingKey(seguro)] = { kind: "expense", rowKey: "expense|pv8-plan", updatedAt: "2027-01-10T09:00:00.000Z" };
    saveMovementMappings();
    baseData.transactions = mergeTransactions(baseData.transactions, [
      seguro, cargo("SIN CUENTA PV8"),
      cargo("CARGO IGUAL PV8", { account: "CaixaBank" }), cargo("CARGO IGUAL PV8", { account: "Mediolanum" }),
      cargo("CON SALDO PV8", { account: "CaixaBank", balance: 100 }), cargo("CON SALDO PV8", { account: "Mediolanum", balance: 200 }),
    ]);
    saveWorkbookOverride();
  });
  await recalcular(page);
  const leer = () => page.evaluate(() => ({
    filas: baseData.transactions.filter((t) => /PV8/.test(t.movement)).map((t) => `${t.movement} · ${t.account || "-"}`).sort(),
    libro: canonicalLedgerTransactions().filter((t) => /(SEGURO|SIN CUENTA) PV8/.test(t.movement)).map((t) => [t.movement, t.accountId, t.mapping.rowKey || ""]).sort(),
    plan: canonicalDailyEngineRuns.active.rows.flatMap((r) => r.events).filter((e) => e.serie === "expense|pv8-plan").map((e) => e.accountId),
  }));
  const antes = await leer();
  expect(antes.filas, "sin saldo, dos cargos iguales de bancos distintos se quedan en uno").toEqual([
    "CARGO IGUAL PV8 · Mediolanum", "CARGO SEGURO PV8 · Mediolanum", "CON SALDO PV8 · CaixaBank", "CON SALDO PV8 · Mediolanum", "SIN CUENTA PV8 · -"]);
  expect(antes.libro, "la cuenta del segundo no la ha dicho nadie").toEqual([["CARGO SEGURO PV8", "mediolanum", "expense|pv8-plan"], ["SIN CUENTA PV8", "caixabank", ""]]);
  expect(antes.plan, "el cargo pasado está en Mediolanum; la previsión de la misma partida sigue diciendo «checking»").toEqual(["checking"]);
  await page.reload();
  await listo(page);
  expect(await leer()).toEqual(antes);
  expect(errores).toEqual([]);
});
