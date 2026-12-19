const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Coherencia del cambio de fecha individual de Agenda (PV-1/PV-3, UI de Codex) con Control, Hoy y Previsión.
// Datos FICTICIOS: una partida de 90 € del mes en curso, con el reloj fijado el 3/12/2026. Se prueban las dos bases de saldo (auto y manual).
// Comprueba que mover SOLO esta vez: (1) se ve igual en Agenda, Control, Hoy y la previsión diaria; (2) sobrevive a una recarga;
// (3) al volver a la fecha del plan todo queda como estaba, sin tocar la partida ni duplicar movimientos; (4) el saldo de cierre de mes no cambia.
const HOY = new Date(2026, 11, 3, 9, 0, 0);
const SERIE = "expense|coherencia-fecha";
const ETIQUETA = "Recibo coherencia";

async function preparar(page, modo) {
  await page.clock.install({ time: HOY });
  await page.goto("/index.html?tema=tabler&v3=1&agenda=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  if (modo === "manual") {
    await page.evaluate(() => { qs("balanceMode").value = "manual"; applyBalanceModeChange(); });
  }
  await abrirAgenda(page);
  await page.evaluate((etiqueta) => {
    customPlanningRows.push({ id: "coherencia-fecha", custom: true, kind: "expense", sectionName: "Gastos fijos", label: etiqueta, monthKey: "2026-12", plannedValue: 90 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
  }, ETIQUETA);
}

async function abrirAgenda(page) {
  if (!page.url().includes("#plan")) await page.goto(page.url().split("#")[0] + "#plan");
  await page.locator('[data-plan-tab="prevision"]').click();
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
}

// Todo lo que cada pantalla sabe de la partida, leído de lo que pinta o calcula cada una.
const leer = (page) => page.evaluate(({ serie, etiqueta }) => {
  const hoy = isoLocalDate(new Date());
  const items = previsionV2AgendaDatos().datos.items.filter((i) => i.serie === serie);
  const esperado = expectedMovementExpectations(hoy).filter((e) => e.seriesKey === serie && e.month === hoy.slice(0, 7));
  const rows = canonicalDailyEngineRuns.active.rows.map((r) => [r.date, Math.round(r.total * 100) / 100]);
  return {
    agenda: items.map((i) => ({ date: i.date, amount: i.amount, certeza: i.certeza })),
    hoy: esperado.map((e) => ({ date: e.expectedDate, certain: e.certain })),
    rows,
    plan: JSON.stringify(customPlanningRows.filter((r) => r.id === "coherencia-fecha")),
    otras: JSON.stringify(customPlanningRows.filter((r) => r.id !== "coherencia-fecha")),
    etiqueta,
  };
}, { serie: SERIE, etiqueta: ETIQUETA });

const controlFilas = async (page) => {
  await page.goto(page.url().split("#")[0] + "#home");
  await page.locator("#abrirControl").click();
  await expect(page).toHaveURL(/#control-cuentas$/);
  return page.locator(".control-cuentas li", { hasText: ETIQUETA }).locator("time").evaluateAll((els) => els.map((e) => e.getAttribute("datetime")));
};

for (const modo of ["auto", "manual"]) {
  test(`mover una fecha en Agenda llega a Control, Hoy y la previsión, persiste y se revierte (saldo ${modo})`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await preparar(page, modo);

    const inicio = await leer(page);
    expect(inicio.agenda).toHaveLength(1);
    const original = inicio.agenda[0].date;
    expect(inicio.hoy).toHaveLength(1);
    const nueva = original === "2026-12-04" ? "2026-12-05" : "2026-12-04";
    expect(await controlFilas(page)).toEqual([original]);
    await abrirAgenda(page);

    // Mover desde la Agenda con el editor real: revisar, confirmar.
    const linea = page.locator(".prev-v2-agenda-linea", { hasText: ETIQUETA }).first();
    await linea.click();
    const editor = page.locator(`[data-fecha-item][data-serie-fecha="${SERIE}"]:visible`);
    await editor.locator("summary").click();
    await editor.locator("input").fill(nueva);
    await editor.getByText("Revisar cambio").click();
    await editor.getByText("Confirmar cambio").click();
    await expect(page.locator(".agenda-fecha-libro")).toContainText(ETIQUETA);

    const comprobarMovida = async (despues) => {
      // Agenda: una sola línea, en el día nuevo, mismo importe, ahora con fecha segura.
      expect(despues.agenda).toEqual([{ date: nueva, amount: inicio.agenda[0].amount, certeza: "cierto" }]);
      // Hoy: la espera el día nuevo y como segura.
      expect(despues.hoy).toEqual([{ date: nueva, certain: true }]);
      // Previsión diaria: solo difieren los días entre las dos fechas; el resto, incluido el cierre de mes, idéntico.
      const [a, b] = [original, nueva].sort();
      const distintos = despues.rows.filter(([d, t], i) => t !== inicio.rows[i][1]).map(([d]) => d);
      expect(distintos.length).toBeGreaterThan(0);
      for (const d of distintos) expect(d >= a && d < b, `el día ${d} no debería cambiar`).toBe(true);
      expect(despues.rows.length).toBe(inicio.rows.length);
      expect(despues.rows.at(-1)).toEqual(inicio.rows.at(-1));
      expect(despues.rows.find(([d]) => d === "2026-12-31")).toEqual(inicio.rows.find(([d]) => d === "2026-12-31"));
      // La partida y las demás no se tocan.
      expect(despues.plan).toBe(inicio.plan);
      expect(despues.otras).toBe(inicio.otras);
    };
    await comprobarMovida(await leer(page));
    expect(await controlFilas(page)).toEqual([nueva]);

    // Recarga: se conserva (también en Control y Hoy) y la fecha de la serie en otros meses no se mueve.
    await page.reload();
    await abrirAgenda(page);
    await comprobarMovida(await leer(page));
    expect(await controlFilas(page)).toEqual([nueva]);

    // Revertir desde el libro de ajustes.
    await abrirAgenda(page);
    const libro = page.locator(".agenda-fecha-libro");
    await libro.locator("summary").click();
    await libro.locator(`[data-serie-fecha="${SERIE}"] button`).click();
    await expect(libro.locator(`[data-serie-fecha="${SERIE}"]`)).toHaveCount(0);
    const final = await leer(page);
    expect(final).toEqual(inicio);
    expect(await controlFilas(page)).toEqual([original]);
    await page.reload();
    await abrirAgenda(page);
    expect(await leer(page)).toEqual(inicio);
    expect(await page.evaluate(() => globalThis.FinanceCanonicalOcurrencias.fechasVigentes(loadOcurrenciaFechas(), isoLocalDate(new Date())))).toEqual([]);
    expect(await page.evaluate(() => state.balanceMode)).toBe(modo);
    expect(errores).toEqual([]);
  });
}
