const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// PV-8 · diagnóstico (22/12/2026, docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md): qué vencimientos entran en la previsión de caja y por qué ruta.
// Datos FICTICIOS y reloj fijo (10/1/2027). Solo observa: no hay código de producto en esta entrega.
async function preparar(page) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date(2027, 0, 10, 9, 0, 0) });
  await page.goto("/index.html?v3=1&agenda=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && typeof monthByKey === "function" && monthByKey("2027-06") && canonicalDailyEngineRuns.active?.rows?.length);
  // Un cargo anual ficticio de hace diez meses, para marcarlo después como «cada 12 meses».
  await page.evaluate(() => {
    baseData.transactions.push({ id: "pv8-cargo", date: "2026-04-15", month: "2026-04", amount: -360, movement: "CARGO ANUAL FICTICIO PV8", details: "" });
    refreshAllSectionsAfterDataChange();
  });
  return errores;
}

const leer = (page) => page.evaluate(() => {
  const filas = canonicalDailyEngineRuns.active.rows;
  const mapa = mapaPagosBuild(FinanceCanonicalLargePayments);
  return {
    saldos: filas.map((r) => `${r.date} ${Math.round(r.total * 100)}`),
    marzo: Math.round(filas.find((r) => r.date === "2027-03-31").total * 100),
    mapa: mapa.months.flatMap((m) => m.items.map((i) => `${i.kind} ${i.label} ${i.monthKey} ${i.amount}`)).filter((t) => /PV8|tax/.test(t)).sort(),
    unidos: mapa.merged.filter((x) => /PV8/.test(x.plan)).length,
  };
});

test("seguros, objetivos con fecha, la Renta y los cargos periódicos salen en el mapa anual y no mueven ni un saldo de la previsión", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await preparar(page);
  const antes = await leer(page);
  await page.evaluate(() => {
    insurancePolicies().push({ id: "pv8-poliza", name: "Seguro PV8", renewalDate: "2027-03-05", premium: 410 });
    saveScenarioSettings();
    const p2 = p2State();
    saveP2State({ ...p2, goals: [...(p2.goals || []), { id: "pv8-meta", name: "Viaje PV8", type: "custom", target: 1500, saved: 100, targetDate: "2027-05-20", status: "active" }] });
    const cargo = baseData.transactions.find((t) => t.id === "pv8-cargo");
    movementActionTypes[movementMappingKey(cargo)] = { actionType: "gasto_fijo", recurring: true, everyMonths: 12, updatedAt: new Date().toISOString() };
    refreshAllSectionsAfterDataChange();
  });
  const despues = await leer(page);
  expect(despues.mapa).toEqual(expect.arrayContaining(["policy Seguro PV8 2027-03 410", "goal Viaje PV8 2027-05 1500", expect.stringMatching(/^periodic .*PV8.* 2027-04 360$/i), expect.stringMatching(/^tax .* 2027-06 null$/)]));
  expect(despues.saldos).toEqual(antes.saldos);
  expect(errores).toEqual([]);
});

test("lo que mueve la previsión es la partida del plan, una sola vez, esté o no el seguro en el inventario", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await preparar(page);
  const antes = await leer(page);
  await page.evaluate(() => {
    customPlanningRows.push({ id: "pv8-plan", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro PV8", monthKey: "2027-03", plannedValue: 410 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
  });
  const conPlan = await leer(page);
  expect(antes.marzo - conPlan.marzo).toBe(41000);
  await page.evaluate(() => {
    insurancePolicies().push({ id: "pv8-poliza", name: "Seguro PV8", renewalDate: "2027-03-05", premium: 410 });
    saveScenarioSettings();
    refreshAllSectionsAfterDataChange();
  });
  const conAmbos = await leer(page);
  expect(conAmbos.saldos).toEqual(conPlan.saldos);
  expect(conAmbos.unidos).toBe(1);
  expect(conAmbos.mapa.filter((t) => t.includes("Seguro PV8"))).toEqual(["policy Seguro PV8 2027-03 410"]);
  expect(errores).toEqual([]);
});
