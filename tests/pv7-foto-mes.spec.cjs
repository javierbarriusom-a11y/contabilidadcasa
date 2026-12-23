const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// PV-7 (23/12/2026) · la foto del mes que viene con la app entera: se toma al abrir, viaja en la copia y deja de cambiar al empezar el mes. Datos FICTICIOS.
const foto = (page) => page.evaluate(() => JSON.parse(localStorage.getItem(storageKey("foto-mes")) || '{"meses":{}}').meses);

test("se toma al abrir, coincide con la Agenda, viaja en la copia y al empezar el mes ya no cambia", async ({ page }) => {
  test.setTimeout(150000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date("2026-12-23T10:00:00") });
  await page.goto("/index.html?v3=1&agenda=1#plan");
  await expect.poll(async () => Object.keys(await foto(page)), { timeout: 45000 }).toEqual(["2027-01"]);
  const enero = (await foto(page))["2027-01"];

  // Lo guardado es lo que enseña la Agenda para enero: mismas partidas, días e importes.
  const agenda = await page.evaluate(() => {
    const O = globalThis.FinanceCanonicalOcurrencias;
    const d = O.build(canonicalDailyEngineRuns.active.rows, { today: "2026-12-23", dias: 90, floor: 0 });
    return d.items.filter((i) => i.serie && i.mes === "2027-01").map((i) => `${i.serie} ${i.date} ${i.amount}`).sort();
  });
  expect(agenda.length).toBeGreaterThan(3);
  expect(enero.lineas.filter((l) => l[2] >= 0.5).map((l) => `${l[0]} ${l[1]} ${l[2]}`).sort()).toEqual(agenda);

  // En la copia, y una copia sin ella no la borra.
  const enCopia = await page.evaluate(() => backupLocalStoresPayload()["foto-mes"]);
  expect(JSON.parse(enCopia).meses["2027-01"]).toEqual(enero);
  await page.evaluate(() => restoreBackupLocalStores({ "foto-mes": '{"esquema":"foto-mes/v1","meses":{}}' }));
  expect((await foto(page))["2027-01"]).toEqual(enero);

  // Un cambio en el plan antes de enero la renueva.
  await page.evaluate(() => {
    customPlanningRows.push({ id: "e2e-pv7", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro PV7", monthKey: "2027-01", plannedValue: 640 });
    refreshAllSectionsAfterDataChange();
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(async () => (await foto(page))["2027-01"].lineas.find((l) => l[0] === "expense|e2e-pv7")?.[2], { timeout: 15000 }).toBe(640);
  const ultima = (await foto(page))["2027-01"];

  // Ya en enero: se fotografía febrero y enero queda como estaba.
  await page.clock.setSystemTime(new Date("2027-01-02T10:00:00"));
  await page.reload();
  await expect.poll(async () => Object.keys(await foto(page)), { timeout: 45000 }).toEqual(["2027-01", "2027-02"]);
  expect((await foto(page))["2027-01"]).toEqual(ultima);
  expect(errores).toEqual([]);
});
