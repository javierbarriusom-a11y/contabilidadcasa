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

// Como «Recalcular» de Hoy: si las entradas no cambian, la app reutiliza el resultado guardado y la comparación no diría nada.
async function recalcular(page) {
  expect(await page.evaluate(() => {
    const previo = canonicalDailyEngineRuns.active;
    canonicalDailyEngineRuns = { base: null, active: null, planned: null };
    refreshAllSectionsAfterDataChange();
    return Boolean(canonicalDailyEngineRuns.active?.rows?.length) && canonicalDailyEngineRuns.active !== previo;
  }), "el motor se ha vuelto a calcular").toBe(true);
}

const leer = (page) => page.evaluate(() => {
  const filas = canonicalDailyEngineRuns.active.rows;
  const mapa = mapaPagosBuild(FinanceCanonicalLargePayments);
  return {
    // Cada día, en céntimos: cierre y mínimo entre movimientos del total, la corriente y el ahorro.
    saldos: filas.map((r) => [r.date, ...["total", "checking", "savings"].flatMap((c) => [r[c], Math.min(...r.points.map((p) => p[c]))].map((n) => Math.round(n * 100)))].join(" ")),
    puntos: filas.reduce((n, r) => n + r.points.length, 0),
    distintos: filas.filter((r) => Math.min(...r.points.map((p) => p.total)) < r.total).length,
    marzo: Math.round(filas.find((r) => r.date === "2027-03-31").total * 100),
    mapa: mapa.months.flatMap((m) => m.items.map((i) => `${i.kind} ${i.label} ${i.monthKey} ${i.amount}`)).filter((t) => /PV8|tax/.test(t)).sort(),
    unidos: mapa.merged.filter((x) => /PV8/.test(x.plan)).length,
  };
});

test("la Renta ya figura en el calendario sin importe y ningún movimiento de la previsión la representa", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await preparar(page);
  // Observación estática: la pone el calendario, no se puede añadir ni quitar para comparar.
  expect((await leer(page)).mapa).toEqual([expect.stringMatching(/^tax Campaña de la Renta .* 2027-06 null$/)]);
  expect(await page.evaluate(() => canonicalDailyEngineRuns.active.rows.flatMap((r) => r.events).filter((e) => /campaña de la renta/i.test(e.label || "")).length)).toBe(0);
  expect(errores).toEqual([]);
});

test("un seguro, un objetivo con fecha y un cargo periódico, uno a uno: salen en el mapa y no mueven ni un cierre ni un mínimo diario", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await preparar(page);
  const antes = await leer(page);
  expect(antes.saldos.every((t) => !t.includes("NaN") && !t.includes("Infinity"))).toBe(true);
  expect(antes.puntos).toBeGreaterThan(antes.saldos.length);
  expect(antes.distintos, "hay días cuyo mínimo no es el cierre: la comparación de mínimos dice algo").toBeGreaterThan(0);
  const fuentes = [
    [/^policy Seguro PV8 2027-03 410$/, () => {
      insurancePolicies().push({ id: "pv8-poliza", name: "Seguro PV8", renewalDate: "2027-03-05", premium: 410 });
      saveScenarioSettings();
    }],
    [/^goal Viaje PV8 2027-05 1500$/, () => {
      const p2 = p2State();
      saveP2State({ ...p2, goals: [...(p2.goals || []), { id: "pv8-meta", name: "Viaje PV8", type: "custom", target: 1500, saved: 100, targetDate: "2027-05-20", status: "active" }] });
    }],
    [/^periodic .*PV8.* 2027-04 360$/, () => {
      const cargo = baseData.transactions.find((t) => t.id === "pv8-cargo");
      movementActionTypes[movementMappingKey(cargo)] = { actionType: "gasto_fijo", recurring: true, everyMonths: 12, updatedAt: new Date().toISOString() };
    }],
  ];
  let mapa = antes.mapa.length;
  for (const [linea, anadir] of fuentes) {
    await page.evaluate(anadir);
    await recalcular(page);
    const ahora = await leer(page);
    mapa += 1;
    expect(ahora.mapa).toHaveLength(mapa);
    expect(ahora.mapa).toContainEqual(expect.stringMatching(linea));
    expect(ahora.saldos, String(linea)).toEqual(antes.saldos);
  }
  expect(errores).toEqual([]);
});

test("lo que mueve la previsión es la partida del plan, una sola vez, esté o no el seguro en el inventario", async ({ page }) => {
  test.setTimeout(120000);
  const errores = await preparar(page);
  const antes = await leer(page);
  await page.evaluate(() => {
    customPlanningRows.push({ id: "pv8-plan", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro PV8", monthKey: "2027-03", plannedValue: 410 });
    saveCustomPlanningRows();
  });
  await recalcular(page);
  const conPlan = await leer(page);
  expect(antes.marzo - conPlan.marzo).toBe(41000);
  await page.evaluate(() => {
    insurancePolicies().push({ id: "pv8-poliza", name: "Seguro PV8", renewalDate: "2027-03-05", premium: 410 });
    saveScenarioSettings();
  });
  await recalcular(page);
  const conAmbos = await leer(page);
  expect(conAmbos.saldos).toEqual(conPlan.saldos);
  expect(conAmbos.unidos).toBe(1);
  expect(conAmbos.mapa.filter((t) => t.includes("Seguro PV8"))).toEqual(["policy Seguro PV8 2027-03 410"]);
  expect(errores).toEqual([]);
});
