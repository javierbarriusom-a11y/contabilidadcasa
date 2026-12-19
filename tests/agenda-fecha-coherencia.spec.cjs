const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Coherencia del cambio de fecha individual de Agenda (PV-1/PV-3, UI de Codex) con Control, Hoy y Previsión.
// Datos FICTICIOS: una partida de 90 € del mes en curso, con el reloj fijado el 3/12/2026. Se prueban las dos bases de saldo (auto y manual).
// Comprueba que mover SOLO esta vez: (1) se ve igual en Agenda, Control, Hoy y la previsión diaria; (2) sobrevive a una recarga;
// (3) al volver a la fecha del plan todo queda como estaba, sin tocar la partida ni duplicar movimientos; (4) el saldo de cierre de mes no cambia.
// Seguimiento de la revisión de Codex en #868 (19/12): cada día afectado cambia exactamente 90,00 € con el signo esperado y ningún otro día
// cambia; el día 31/12 tiene que existir en las dos series; el mínimo resultante es el esperado; la misma partida en enero (mes vecino) y otra
// partida con el mismo nombre (homónima) no se mueven.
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
    customPlanningRows.push({ id: "coherencia-fecha", custom: true, kind: "expense", sectionName: "Gastos fijos", label: etiqueta, monthKey: "2027-01", plannedValue: 90 }); // mes vecino
    customPlanningRows.push({ id: "coherencia-homonima", custom: true, kind: "expense", sectionName: "Gastos fijos", label: etiqueta, monthKey: "2026-12", plannedValue: 90 }); // homónima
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
  const todos = previsionV2AgendaDatos().datos.items;
  const items = todos.filter((i) => i.serie === serie && i.date.startsWith("2026-12"));
  const esperado = expectedMovementExpectations(hoy).filter((e) => e.seriesKey === serie && e.month === hoy.slice(0, 7));
  const rows = canonicalDailyEngineRuns.active.rows.map((r) => [r.date, Math.round(r.total * 100)]); // en céntimos
  const ver = (i) => ({ date: i.date, amount: i.amount, certeza: i.certeza });
  return {
    agenda: items.map(ver),
    vecino: todos.filter((i) => i.serie === serie && i.date.startsWith("2027-01")).map(ver),
    homonima: todos.filter((i) => i.serie === "expense|coherencia-homonima").map(ver),
    hoy: esperado.map((e) => ({ date: e.expectedDate, certain: e.certain })),
    rows,
    // Ordenadas: la carga las ordena por su clave, así que se compara el contenido, no el orden.
    plan: customPlanningRows.filter((r) => r.id.startsWith("coherencia-")).map((r) => JSON.stringify(r)).sort(),
    otras: customPlanningRows.filter((r) => !r.id.startsWith("coherencia-")).map((r) => JSON.stringify(r)).sort(),
    etiqueta,
  };
}, { serie: SERIE, etiqueta: ETIQUETA });

const controlFilas = async (page) => {
  await page.goto(page.url().split("#")[0] + "#home");
  await page.locator("#abrirControl").click();
  await expect(page).toHaveURL(/#control-cuentas$/);
  // La homónima sale también (mismo nombre): Control no distingue series, así que se compara la lista ordenada de fechas.
  return (await page.locator(".control-cuentas li", { hasText: ETIQUETA }).locator("time").evaluateAll((els) => els.map((e) => e.getAttribute("datetime")))).sort();
};

for (const modo of ["auto", "manual"]) {
  test(`mover una fecha en Agenda llega a Control, Hoy y la previsión, persiste y se revierte (saldo ${modo})`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await preparar(page, modo);

    const inicio = await leer(page);
    expect(inicio.agenda).toHaveLength(1);
    expect(inicio.vecino, "la misma partida en enero").toHaveLength(1);
    expect(inicio.homonima, "la homónima de diciembre").toHaveLength(1);
    const original = inicio.agenda[0].date;
    expect(inicio.hoy).toHaveLength(1);
    const nueva = original === "2026-12-04" ? "2026-12-05" : "2026-12-04";
    expect(await controlFilas(page)).toEqual([original, inicio.homonima[0].date].sort());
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
      // Previsión diaria, día a día y en céntimos: entre las dos fechas cambia exactamente el importe, con el signo que toca (un pago que se
      // adelanta resta antes; uno que se atrasa, después); fuera de ese tramo, nada. El 31/12 existe en las dos series y no cambia.
      const [a, b] = [original, nueva].sort();
      const signo = nueva < original ? -1 : 1;
      const importe = Math.round(inicio.agenda[0].amount * 100);
      expect(importe).toBe(9000);
      const antes = new Map(inicio.rows);
      const ahora = new Map(despues.rows);
      expect([...ahora.keys()]).toEqual([...antes.keys()]);
      expect(antes.has("2026-12-31") && ahora.has("2026-12-31"), "el 31/12 en las dos series").toBe(true);
      expect(ahora.get("2026-12-31")).toBe(antes.get("2026-12-31"));
      let afectados = 0;
      for (const [d, t] of antes) {
        const esperadoDia = d >= a && d < b ? t + signo * importe : t;
        if (d >= a && d < b) afectados += 1;
        expect(ahora.get(d), `el ${d}`).toBe(esperadoDia);
      }
      expect(afectados).toBeGreaterThan(0);
      // El mínimo resultante es el de la serie esperada.
      const minimoEsperado = Math.min(...[...antes].map(([d, t]) => (d >= a && d < b ? t + signo * importe : t)));
      expect(Math.min(...ahora.values())).toBe(minimoEsperado);
      // El mes vecino y la homónima, intactos.
      expect(despues.vecino).toEqual(inicio.vecino);
      expect(despues.homonima).toEqual(inicio.homonima);
      // La partida y las demás no se tocan.
      expect(despues.plan).toEqual(inicio.plan);
      expect(despues.plan).toHaveLength(3); // la partida en diciembre y enero, y la homónima: ninguna se pierde al recargar
      expect(despues.otras).toEqual(inicio.otras);
    };
    await comprobarMovida(await leer(page));
    expect(await controlFilas(page)).toEqual([nueva, inicio.homonima[0].date].sort());

    // Recarga: se conserva (también en Control y Hoy) y la fecha de la serie en otros meses no se mueve.
    await page.reload();
    await abrirAgenda(page);
    await comprobarMovida(await leer(page));
    expect(await controlFilas(page)).toEqual([nueva, inicio.homonima[0].date].sort());

    // Revertir desde el libro de ajustes.
    await abrirAgenda(page);
    const libro = page.locator(".agenda-fecha-libro");
    await libro.locator("summary").click();
    await libro.locator(`[data-serie-fecha="${SERIE}"] button`).click();
    await expect(libro.locator(`[data-serie-fecha="${SERIE}"]`)).toHaveCount(0);
    const final = await leer(page);
    expect(final).toEqual(inicio);
    expect(await controlFilas(page)).toEqual([original, inicio.homonima[0].date].sort());
    await page.reload();
    await abrirAgenda(page);
    expect(await leer(page)).toEqual(inicio);
    expect(await page.evaluate(() => globalThis.FinanceCanonicalOcurrencias.fechasVigentes(loadOcurrenciaFechas(), isoLocalDate(new Date())))).toEqual([]);
    expect(await page.evaluate(() => state.balanceMode)).toBe(modo);
    expect(errores).toEqual([]);
  });
}
