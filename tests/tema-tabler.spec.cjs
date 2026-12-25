const { test, expect } = require("./helpers/navegador-resiliente.cjs");

async function inventario(page) {
  return page.locator("#primarySidebar, #hoyV2, #barraDestinosV2, #anadirFabV2").evaluateAll((roots) =>
    roots.flatMap((root) => [root, ...root.querySelectorAll("a, button, summary, input, select, [role=tab], [role=img]")])
      .filter((el) => el.getClientRects().length)
      .map((el) => [el.id, el.getAttribute("href"), el.getAttribute("aria-label"), el.getAttribute("role")]));
}

for (const width of [390, 1280, 1440]) {
  test(`Tabler conserva acciones, cierre mensual, áreas y destinos a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    const movil = width < 861;
    await page.setViewportSize({ width, height: movil ? 844 : 900 });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    const cifra = page.locator("#hoyV2 .hoy-v2-figure");
    await page.goto("/index.html?tema=v2#home");
    await expect(cifra).toBeVisible({ timeout: 15000 });
    const original = await inventario(page);
    const stats = page.locator("#hoyV2 .hoy-v2-stats");
    const desglose = await stats.textContent();
    const anterior = await page.locator("#homeBudgetGlance").textContent();
    expect(anterior).toContain("Disponible para gastar");
    await page.goto("/index.html?tema=tabler#home");
    await expect(cifra).toBeVisible({ timeout: 15000 });
    await expect(stats).toHaveText(desglose);
    await expect(page.locator("#homeBudgetGlance")).toHaveText(anterior);
    await expect(page.locator("html")).toHaveAttribute("data-tabler", "1");
    expect(await inventario(page)).toEqual(original);
    const abrir = page.locator(movil ? "#anadirFabV2" : "#anadirMenuV2");
    const boton = await abrir.boundingBox();
    expect(boton.width).toBeGreaterThanOrEqual(44);
    if (movil) {
      // Decisión de Codex en #872 (opción A): por debajo de 430 px Añadir flota por encima de la barra, separado en vertical.
      const barra = await page.locator("#barraDestinosV2").boundingBox();
      expect(boton.y + boton.height).toBeLessThanOrEqual(barra.y);
    } else {
      const lateral = await page.locator("#primarySidebar").boundingBox();
      expect(boton.x + boton.width).toBeLessThanOrEqual(lateral.width);
    }
    await abrir.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#anadirDialogo [data-anadir-opcion]")).toHaveCount(4);
    await page.keyboard.press("Escape");
    await expect(abrir).toBeFocused();
    if (movil) await page.locator("#mobileNavToggle").click();
    const contextos = page.locator("#familyContextSwitch button");
    await expect(contextos).toHaveCount(3);
    expect(await contextos.evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth))).toBe(true);
    for (const id of ["p1", "p2", "household"]) {
      const contexto = page.locator(`[data-family-context="${id}"]`);
      await contexto.click();
      await expect(contexto).toHaveAttribute("aria-pressed", "true");
    }
    await page.locator(".nav-v2-buscar").click();
    await expect(page.locator("#e17LauncherDialog")).toBeVisible();
    await page.keyboard.press("Escape");
    if (await page.locator("#primarySidebar.mobile-open").count()) await page.locator("#mobileNavToggle").click();
    for (const area of ["mes", "caja", "patrimonio", "seguimiento", "hoy"]) {
      const tab = page.locator("#hoyV2Tab-" + area);
      const rect = await tab.boundingBox();
      expect(rect.x + rect.width).toBeLessThanOrEqual(width);
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
    }
    await page.locator("[data-hoy-v2-expense]").first().click();
    await expect(page.locator("#homeQuickExpenseDialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator("#hoyV2 [data-hoy-v2-detail][aria-expanded]").click();
    await expect(page.locator("#homeKpis")).toBeVisible();
    await expect(page.locator("#homeBudgetGlance")).toBeVisible();
    await page.goto("/index.html#home");
    await expect(page.locator("html")).toHaveAttribute("data-tabler", "1");
    await page.goto("/index.html?tema=v2#home");
    await expect(page.locator("html")).not.toHaveAttribute("data-tabler", "1");
    expect(errores).toEqual([]);
  });
}

for (const width of [390, 1280]) {
  test(`Hasta cobrar cruza el año y Hoy identifica el saldo de partida a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
    const nota = page.locator("#hoyV2 .hoy-v2-provenance");
    const linea = page.locator("#hoyV2 .hoy-v2-chart-line");
    const cifra = page.locator("#hoyV2 .hoy-v2-figure");
    const ojo = page.locator("#ocultarCifrasToggle");
    await page.goto("/index.html?tema=v2#home");
    await expect(cifra).toHaveText("8.850 €", { timeout: 15000 });
    await expect(nota).not.toContainText("La curva parte");
    const puntos = await linea.getAttribute("points");

    await page.goto("/index.html?tema=tabler#home");
    await expect(cifra).toHaveText("7.555 €", { timeout: 15000 });
    await expect(linea).toHaveAttribute("points", puntos);
    await expect(page.locator("#hoyV2 .hoy-v2-sentence")).toContainText("7 de enero");
    await expect(page.locator("#hoyV2 .hoy-v2-stat-prevision")).toContainText("13.020 €");
    await page.locator("#hoyV2 [data-que-es=disponible]").click();
    await expect(page.locator("#hoyV2 .que-es-def")).toContainText("justo antes del próximo cobro");
    await expect(nota).toContainText("saldo estimado del 16 dic (10.350 €)");
    await ojo.click();
    await expect(nota).toContainText("••• €");
    await expect(cifra).toHaveText("••• €");
    await ojo.click();
    await expect(cifra).toHaveText("7.555 €");
    await page.evaluate(() => {
      state.balanceMode = "manual";
      state.balanceDate = isoLocalDate(new Date());
      renderHomeDashboard();
    });
    await expect(nota).toContainText("saldo declarado del 16 dic");
    await page.evaluate(() => {
      canonicalDailyEngineRuns.active.rows = [];
      renderHomeDashboard();
    });
    await expect(nota).not.toContainText("La curva parte");
    await expect(page.locator("#hoyV2 .hoy-v2-kicker")).toHaveText("Disponible para gastar");
    await expect(page.locator("#hoyV2 [data-hoy-v2-recalcular]")).toBeVisible();
  });

  test(`Previsión identifica la apertura del plan total y por cuentas a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
    const ojo = page.locator("#ocultarCifrasToggle");
    const origen = page.locator("[data-prevision-origen]");
    await page.goto("/index.html?tema=tabler#plan");
    await page.locator('[data-plan-tab="prevision"]').click();
    await expect(origen).toBeVisible({ timeout: 15000 });
    const [total, corriente, ahorro] = await page.evaluate(() => {
      const row = previsionV2Ultimo.puntos[0];
      return [money(row.openingTotal), money(row.openingChecking), money(row.openingSavings)];
    });
    await expect(origen).toContainText(`El plan parte de ${total} al inicio del 16 dic`);
    await page.locator('[data-prevision-v2-vista="cuentas"]').click();
    await expect(origen).toContainText(`${corriente} en la cuenta corriente y ${ahorro} en ahorro`);
    await expect(page.locator(".prev-v2-leyenda")).toBeVisible();
    await ojo.click();
    await expect(origen).toContainText("••• € en la cuenta corriente y ••• € en ahorro");
    await ojo.click();
    await page.goto("/index.html?tema=v2#plan");
    await page.locator('[data-plan-tab="prevision"]').click();
    await expect(page.locator("#planPrevisionV2 .ck-figure").first()).toBeVisible();
    await expect(origen).toHaveCount(0);
  });
}

for (const width of [390, 1280]) {
  test(`Previsión mantiene el mínimo del plan al elegir otro día a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
    const root = page.locator("#planPrevisionV2");
    const figura = root.locator('[data-ck-id="prevision-v2"]');
    const marca = figura.locator(".ck-marca-plan");
    const dia = root.locator("#prevV2DiaTitulo");
    const slider = figura.getByRole("slider");
    const periodo = (id) => root.locator(`[data-prevision-v2-horizonte="${id}"]`);
    const abrir = async (tema) => {
      await page.goto(`/index.html?tema=${tema}#plan`);
      await page.locator('[data-plan-tab="prevision"]').click();
      await expect(slider).toBeVisible({ timeout: 15000 });
    };
    const plan = () => figura.locator(".ck-plan").getAttribute("points");
    const comprobarMinimo = async () => {
      // La marca debe coincidir con el vértice del mínimo diario, incluso en los periodos agrupados.
      const index = await page.evaluate(() => {
        const { tramo, puntos } = previsionV2Ultimo;
        const low = FinanceCanonicalForecastContract.lowPoint(tramo);
        return puntos.findIndex((row) => row.date === low.date);
      });
      expect(index).toBeGreaterThanOrEqual(0);
      const [x, y] = (await plan()).split(" ")[index].split(",").map(Number);
      const posicion = await marca.evaluate((el) => [parseFloat(el.style.left), parseFloat(el.style.top)]);
      expect(posicion).toEqual([x, y]);
    };

    await abrir("v2");
    await expect(marca).toHaveCount(0);
    const trazado = await plan();
    const titular = await root.locator(".prev-v2-cifra").textContent();
    await abrir("tabler");
    await expect(marca).toBeVisible();
    expect(await plan()).toBe(trazado);
    await comprobarMinimo();
    if (width === 390) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      const guia = await figura.locator(".prev-v2-guia-grafico").boundingBox();
      const nav = await page.locator("#barraDestinosV2").boundingBox();
      expect(guia.y + guia.height).toBeLessThan(nav.y);
    }
    const inicial = await dia.textContent();
    const lectura = await figura.locator("[data-ck-readout]").textContent();
    const posicion = await marca.getAttribute("style");
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(dia).not.toHaveText(inicial);
    await expect(figura.locator("[data-ck-readout]")).not.toHaveText(lectura);
    await expect(marca).toHaveAttribute("style", posicion);
    await expect(root.locator(".prev-v2-cifra")).toHaveText(titular);

    for (const id of ["12m", "24m", "full", "3m"]) {
      await periodo(id).click();
      await expect(periodo(id)).toHaveAttribute("aria-pressed", "true");
      expect((await periodo(id).boundingBox()).height).toBeGreaterThanOrEqual(44);
      await comprobarMinimo();
    }
    const confianza = root.locator("[data-prevision-v2-confianza]");
    await confianza.click();
    await expect(root.locator("#prevV2Confianza")).toBeVisible();
    await confianza.click();
    await expect(root.locator("#prevV2Confianza")).toBeHidden();
    const tabla = figura.locator("summary");
    await tabla.click();
    await expect(figura.locator("table")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await tabla.click();
    await root.locator('[data-prevision-v2-vista="cuentas"]').click();
    await expect(marca).toHaveCount(0);
    await expect(figura.locator(".prev-v2-guia-grafico")).toHaveCount(0);
    await expect(figura.locator(".prev-v2-leyenda")).toBeVisible();
    await root.locator('[data-prevision-v2-vista="total"]').click();
    await root.locator('[data-prevision-v2-prueba="imprevisto"]').click();
    await expect(figura.locator(".ck-escenario-1").first()).toBeVisible();
    await comprobarMinimo();
  });
}

for (const width of [390, 1280]) {
  test(`Decidir conserva los tipos, la comparación y el acceso a la revisión a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
    const seccion = page.locator("#escenario-simular");
    const tipo = seccion.locator("#escenarioMotorType");
    const nota = seccion.locator("#escenarioMotorCoincidencia");
    const aplicar = seccion.locator("#escenarioMotorGoApply");
    const tabla = seccion.locator("#escenarioMotorKpis table");
    const ayuda = seccion.locator(".simular-ayuda summary");
    const abrir = async (tema) => {
      await page.goto(`/index.html?tema=${tema}#escenario-simular`);
      await expect(tipo.locator("option").first()).toBeAttached({ timeout: 15000 });
    };
    const catalogo = () => tipo.evaluate((el) => Array.from(el.options, (o) => [o.value, o.text]));
    const saldos = () => seccion.locator("#topbarStatusStrip .topbar-status-figure").allTextContents();
    const simular = async () => {
      await tipo.selectOption("imprevisto");
      await seccion.locator("#escenarioMotorField_importe").fill("1200");
      await seccion.locator("#escenarioMotorForm button[type=submit]").click();
      await expect(tabla.locator("tbody tr")).toHaveCount(6);
      return tabla.locator("tbody tr").evaluateAll((filas) => filas.map((fila) => Array.from(fila.cells).slice(1).map((td) => td.textContent)));
    };

    await abrir("v2");
    await expect(nota).toBeHidden();
    await expect(ayuda).toHaveCount(0);
    const texto = await seccion.locator(".section-title .e19-subtitle").textContent();
    const tipos = await catalogo();
    const cifras = await saldos();
    expect(cifras.length).toBeGreaterThanOrEqual(5);
    const valores = await simular();
    const validacion = seccion.locator("#escenarioMotorValidationList");
    await expect(validacion.getByText("Reserva protegida", { exact: true })).toBeVisible();
    await expect(tabla.locator("tbody td").first()).toHaveText("Reserva protegida");

    await abrir("tabler");
    await expect(seccion.locator(".section-title h2")).toHaveText("Simular una decisión");
    await expect(seccion.locator(".visual-controls .e19-badge")).toBeVisible();
    await expect(seccion.locator(".escenario-motor-layout + #topbarStatusStrip")).toBeVisible();
    expect(await saldos()).toEqual(cifras);
    expect(await catalogo()).toEqual(tipos);
    await expect(nota).toBeVisible();
    await expect(aplicar).toBeDisabled();
    if (width === 390) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      const boton = await seccion.locator("#escenarioMotorForm button[type=submit]").boundingBox();
      const barra = await page.locator("#barraDestinosV2").boundingBox();
      expect(boton.y + boton.height).toBeLessThan(barra.y);
    }
    await ayuda.press("Enter");
    await expect(seccion.locator(".simular-ayuda p")).toBeVisible();
    await expect(seccion.locator(".simular-ayuda p")).toHaveText(texto);
    await ayuda.press("Enter");
    await seccion.locator("#escenarioMotorCustomToggle").click();
    await expect(seccion.locator("#escenarioMotorCustomLabel")).toBeVisible();
    await seccion.locator("#escenarioMotorCustomToggle").click();
    await expect(seccion.locator("#escenarioMotorGuardrail")).toBeVisible();
    expect(await simular()).toEqual(valores);
    await expect(validacion.getByText("Saldo mínimo indicado", { exact: true })).toBeVisible();
    await expect(seccion.locator("#topbarStatusStrip")).toContainText("Reserva protegida");
    const peorMes = tabla.locator("tr").filter({ hasText: "Peor mes" });
    await expect(peorMes.locator("td")).toHaveText(["Peor mes", "dic 26 · 13.020 €", "dic 26 · 11.820 €", "-1.200 €"]);
    await expect(nota).toBeHidden();
    await expect(tabla.locator("tbody td").first()).toHaveText("Liquidez final");
    await expect(tabla.locator("tbody tr").first().locator("td").last()).toHaveText("-1.200 €");
    await seccion.locator("#escenarioMotorFamilyToggle").click();
    await expect(seccion.locator("#escenarioMotorFamilyCard")).toBeVisible();
    await seccion.locator("#escenarioMotorFamilyToggle").click();
    await expect(tabla).toBeVisible();
    await aplicar.click();
    await expect(page.locator("#escenarioAplicarKpis tbody td").first()).toHaveText("Liquidez final");
    await expect(page.locator("#escenarioAplicarValidationList").getByText("Saldo mínimo indicado", { exact: true })).toBeVisible();
    await page.locator("#escenarioAplicarBack").click();
    const minimo = seccion.locator("#escenarioMotorGuardrail");
    await minimo.fill("12000");
    await expect(aplicar).toBeDisabled();
    await expect(seccion.locator("#escenarioMotorAutoAdjust")).toBeVisible();
    await expect(seccion.locator("#escenarioMotorSaveAviso")).toBeVisible();
    await minimo.fill("");
    await expect(aplicar).toBeEnabled();
    await seccion.locator("[data-escenario-motor-remove]").click();
    await expect(nota).toBeVisible();
    await expect(aplicar).toBeDisabled();
    await seccion.locator('[data-e17-target="escenario-guardados"]').click();
    await expect(page.locator("#escenario-guardados #topbarStatusStrip")).toBeVisible();
    await page.locator('#escenario-guardados [data-e17-target="escenario-simular"]').click();
    await expect(ayuda).toHaveCount(1);
    await expect(seccion.locator(".e19-registrar-tab")).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

for (const width of [390, 1280]) {
  test(`Guardados y Comparar mantienen decisiones, importes y acciones a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date(2026, 11, 18, 12));
    const guardados = page.locator("#escenario-guardados");
    const lista = guardados.locator("#escenarioGuardadosList");
    const tabla = page.locator("#escenarioCompararBody");
    const casilla = (id) => page.locator(`[data-escenario-comparar-pick="${id}"]`);
    const accion = (nombre, id) => lista.locator(`[data-escenario-guardado-${nombre}="${id}"]`);
    const abrir = async (tema) => {
      await page.goto(`/index.html?tema=${tema}#escenario-guardados`);
      await page.waitForFunction(() => typeof renderEscenarioGuardados === "function");
      await expect(guardados).toBeVisible();
    };
    const comparar = async () => {
      const fichas = await lista.locator(".escenario-motor-saved-meta strong").allTextContents();
      await page.locator("#escenarioGuardadosCompare").click();
      await expect(tabla.locator("tbody tr")).toHaveCount(7);
      const valores = await tabla.locator("tbody tr").evaluateAll((filas) =>
        filas.map((fila) => Array.from(fila.cells).slice(1).map((td) => td.querySelector("polyline")?.getAttribute("points") || td.textContent)));
      return { fichas, valores };
    };
    await abrir("v2");
    const texto = await guardados.locator(".section-title .e19-subtitle").textContent();
    await page.evaluate(() => {
      const lista = ["vigente", "guardado", "aviso", "propuesto", "guardado"].map((estado, n) => ({
        id: "s" + n, estado, nombre: n ? "Escenario " + n : "Cocina <pendiente>", archived: n === 4,
        fecha: "2026-12-10", motivo: "Ejemplo", guardrailValue: 7000,
        decisiones: [{ id: "d" + n, tipo: "imprevisto", titulo: "Gasto", activa: true, orden: 0,
          planificacion: { modo: "manual", mesManual: "2026-12" }, params: { importe: 1200 + n * 100, mes: "2026-12" } }],
      }));
      saveEscenarioMotorSavedList(lista);
      renderEscenarioGuardados();
    });
    const anterior = await comparar();
    await expect(tabla.locator(".comparar-archivado")).toHaveCount(0);
    await abrir("tabler");
    await expect(guardados.locator(".e19-eyebrow")).toHaveText("Decidir");
    await expect(guardados.locator(".e19-registrar-tab")).toHaveText(["Simular", "Guardados", "Asesor", "Segunda opinión"]);
    await guardados.locator(".simular-ayuda summary").press("Enter");
    await expect(guardados.locator(".simular-ayuda p")).toHaveText(texto);
    await expect(lista.locator(".escenario-motor-saved-card")).toHaveCount(5);
    await expect(lista.locator(".escenario-motor-saved-meta").first()).toContainText("Fin de cuotas activas");
    expect(await page.evaluate(() => rotuloDeudaGuardados([{ libreDeDeuda: "2029-11" }]))).toBe("Libre de deuda");
    expect(await lista.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await comparar()).toEqual(anterior);
    await expect(tabla.locator("svg")).toHaveCount(5);
    await expect(tabla.locator("tr").filter({ hasText: "Peor mes" })).toContainText("dic 26 · 11.820 €");
    await expect(tabla.locator("tr").filter({ hasText: "Fin de cuotas activas" })).toContainText("queda deuda sin cuota activa");
    await expect(casilla("s2")).toHaveCount(0);
    await expect(casilla("s4")).toBeChecked();
    await expect(page.locator("#escenarioCompararPicker .comparar-archivado")).toBeVisible();
    await expect(tabla.locator("th").last()).toHaveText("Escenario 4 Archivado");
    if (width === 390) {
      const etiqueta = tabla.locator("th").first();
      const inicio = (await etiqueta.boundingBox()).x;
      await tabla.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      expect(await tabla.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      expect((await etiqueta.boundingBox()).x).toBeCloseTo(inicio);
    }
    await expect(casilla("preset:euribor")).toBeDisabled();
    await expect(page.locator("#escenarioCompararPicker .is-off")).toContainText("falta");
    for (const id of ["s4", "s3", "s1", "s0"]) {
      await casilla(id).press("Space");
      await expect(casilla(id)).toBeFocused();
    }
    await expect(tabla).toContainText("Marca al menos un escenario");
    await casilla("preset:imprevisto").check();
    await expect(tabla.locator("th")).toHaveCount(3);
    expect(await tabla.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await casilla("preset:sueldo-menos").check();
    await expect(tabla.locator("th")).toHaveCount(4);
    await page.locator("#escenarioCompararBack").click();
    await accion("archive", "s1").click();
    await lista.locator("summary").click();
    await expect(lista.locator("summary")).toHaveText("Archivados · 2");
    await accion("restore", "s1").click();
    await accion("load", "s1").click();
    await expect(page.locator("#escenarioMotorGuardrail")).toHaveValue("7000");
    expect(await page.evaluate(() => escenarioMotorDecisions[0].params.importe)).toBe(1300);
    const volver = page.locator('#escenario-simular [data-e17-target="escenario-guardados"]');
    await volver.click();
    await page.locator("#escenarioGuardadosNew").click();
    await expect(page.locator("#escenarioMotorGuardrail")).toHaveValue("");
    await expect(page.locator("#escenarioMotorCoincidencia")).toBeVisible();
    await volver.click();
    const dialogo = page.locator("#escenarioGuardadosBorrar");
    await accion("delete", "s0").click();
    await expect(dialogo).toContainText("Cocina <pendiente>");
    await expect(dialogo).toContainText("liquidaciones de deuda");
    await expect(dialogo.locator('[value="cancelar"]')).toBeFocused();
    await dialogo.locator('[value="cancelar"]').click();
    await expect(accion("delete", "s0")).toBeFocused();
    await accion("delete", "s1").click();
    await expect(dialogo).not.toContainText("liquidaciones de deuda");
    await dialogo.locator('[value="eliminar"]').click();
    await expect(accion("delete", "s1")).toHaveCount(0);
    await accion("delete", "s0").click();
    await page.keyboard.press("Escape");
    await expect(dialogo).toBeHidden();
    expect(await page.evaluate(() => loadEscenarioMotorSaved().map((entry) => entry.id))).toEqual(["s0", "s2", "s3", "s4"]);
    await page.evaluate(() => { saveEscenarioMotorSavedList([]); renderEscenarioGuardados(); });
    await expect(page.locator("#escenarioGuardadosEmpty")).toHaveText("Todavía no tienes escenarios guardados");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

for (const width of [390, 1280]) {
  test(`Movimientos mantiene bandeja, lista, búsquedas, lotes y exportación a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.setFixedTime(new Date(2026, 11, 18, 12));
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    const top = page.locator("#movimientosV2");
    const lista = page.locator("#movimientosV2Lista");
    const filas = lista.locator(".mov-v2-fila");
    const buscar = lista.locator("#movV2Buscar");
    const lupa = top.locator("[data-mov-v2-search]");
    const filtro = (cuenta) => lista.locator(`[data-mov-v2-filtro="${cuenta}"]`);
    const ir = (id) => top.locator(`[data-mov-ir="${id}"]`).click();
    const abrir = async (tema) => {
      await page.goto(`/index.html?tema=${tema}#movements`);
      await expect(top.locator(".mov-v2-vacio")).toBeVisible({ timeout: 15000 });
      await expect(top.locator('[data-mov-v2-nav="datos-importar"]')).toHaveCount(2);
      await page.evaluate(() => {
        const rows = Array.from({ length: 44 }, (_, i) => ({
          date: i < 2 ? "2026-12-18" : "2026-11-15", month: i < 2 ? "2026-12" : "2026-11",
          account: i === 1 ? "Mediolanum" : "CaixaBank", amount: i === 1 ? -20 : -10,
          movement: i < 3 ? "Mercado " + i : "Ejemplo " + i, details: "", balance: 2000 - i,
        }));
        baseData.transactions = mergeTransactions([], rows);
        refreshMovementRollups();
        renderDetailedMovements();
        renderAnomalias(FinanceCanonicalStatementAnomalies);
        movimientosV2Render();
      });
      await expect(filas).toHaveCount(40);
    };
    const lectura = async () => {
      if (width === 390) await lupa.click();
      await buscar.fill("Mercado");
      await expect(filas).toHaveCount(3);
      return {
        conceptos: await filas.locator("strong").allTextContents(),
        importes: await filas.locator(".mov-v2-importe").allTextContents(),
        suma: await lista.locator("[data-mov-v2-suma] [role=status]").innerText(),
        meses: await lista.locator("[data-mov-v2-suma] svg").getAttribute("aria-label"),
      };
    };
    await abrir("v2");
    await expect(top.locator(".mov-accesos")).toHaveCount(0);
    const original = await lectura();
    await abrir("tabler");
    await ir("bandeja");
    await expect(top.locator(".mov-v2-bandeja h3")).toBeFocused();
    await top.locator(".mov-asuntos summary").press("Enter");
    await expect(top.locator(".mov-asuntos ul")).toContainText("bloque de clasificación");
    await expect(page.locator("#anomaliasCard")).toBeVisible();
    await top.locator("[data-mov-v2-clasificar]").click();
    await expect(page.locator("#clasificarV2")).toBeVisible();
    await page.keyboard.press("Escape");
    await ir("lista");
    await expect(lista.locator(".mov-lista-titulo")).toBeFocused();
    await expect(filas.first()).toBeInViewport();
    await expect(filas.first().locator(".mov-v2-cuenta")).toBeVisible();
    await lista.locator("[data-mov-v2-mas]").click();
    await expect(filas).toHaveCount(44);
    await expect(filas.nth(40)).toBeFocused();
    await filtro("Mediolanum").click();
    await expect(filtro("Mediolanum")).toBeFocused();
    await expect(filas).toHaveCount(1);
    await expect(filas).toContainText("Mercado 1");
    await filas.click();
    await expect(page.locator("#movementDetailDialog")).toContainText("Mercado 1");
    await page.keyboard.press("Escape");
    await filtro("sin-partida").click();
    await expect(filtro("sin-partida")).toHaveAttribute("aria-pressed", "true");
    await filtro("todas").click();
    expect(await lectura()).toEqual(original);
    if (width === 390) {
      await lupa.click();
      await expect(buscar).toBeFocused();
      await expect(buscar).toHaveValue("Mercado");
      await expect(lupa).toHaveAttribute("aria-expanded", "true");
    }
    await lista.locator('[data-mov-v2-rango="mes"]').click();
    await expect(lista.locator("[data-mov-v2-suma-total]")).toHaveText("-30 €");
    await expect(filas).toHaveCount(2);
    await expect(lista.locator("[data-mov-v2-rango]")).toHaveCount(4);
    await lista.locator("[data-mov-v2-evento]").click();
    await expect(page.locator("#eventoBloqueDialogo")).toBeVisible();
    await page.keyboard.press("Escape");
    await ir("detalle");
    const titulo = page.locator("#movements .movement-detail-title h2");
    await expect(titulo).toHaveText("Detalle completo");
    await expect(page.locator("#movementImportLegacyCard h3")).toHaveText("Importar un extracto CSV o Excel");
    await expect(titulo).toBeFocused();
    await expect(page.locator("#movementRows tr")).toHaveCount(44);
    await page.locator("#movementSearch").fill("Ejemplo 43");
    await expect(page.locator("#movementRows tr")).toHaveCount(1);
    await expect(buscar).toHaveValue("Mercado");
    await expect(filas).toHaveCount(2);
    await page.locator("#movementsSelectAll").check();
    await expect(page.locator("#movementsBulkBar")).toBeVisible();
    await page.locator("#movementsBulkClear").click();
    await expect(page.locator("#movementsBulkBar")).toBeHidden();
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#movementsExportButton").click()]);
    const csv = await require("node:fs/promises").readFile(await download.path(), "utf8");
    expect(csv).toContain("Ejemplo 43");
    expect(csv).not.toContain("Mercado");
    await ir("detalle");
    await expect(titulo).toBeVisible();
    await lista.locator("[data-mov-v2-detail]").click();
    await expect(titulo).toBeHidden();
    expect(await lista.locator(".mov-v2-chips").evaluateAll((grupos) => grupos.every((g) => g.scrollWidth <= g.clientWidth))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const [selector] = await Promise.all([page.waitForEvent("filechooser"), top.locator(".mov-v2-importar").click()]);
    expect(await selector.element().getAttribute("type")).toBe("file");
    expect(errores).toEqual([]);
  });
}

for (const width of [390, 1280]) {
  test(`El enlace conjunto mantiene Tabler, V3 y Agenda al navegar y recargar a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.setViewportSize({ width, height: 844 });
    const nav = page.locator(width < 861 ? "#barraDestinosV2" : "#navDestinosV2");
    const html = page.locator("html");
    const comprobar = async (id) => {
      await expect(page.locator("#" + id)).toBeVisible({ timeout: 15000 });
      await expect(page).toHaveURL(new RegExp("\\?tema=tabler&v3=1&agenda=1#" + id + "$"));
      await expect(html).toHaveAttribute("data-tema", "v2");
      await expect(html).toHaveAttribute("data-tabler", "1");
      await expect(html).toHaveAttribute("data-v3", "1");
    };
    const plan = page.locator("#planPrevisionV2");
    const agenda = plan.locator(".prev-v2-agenda");
    const resumen = plan.locator(".prev-v2-viene");
    // Línea base en V2 (con Tabler por defecto desde el 19/12 hay que pedirla): desde el 25/12 «Lo que viene en 90 días» sigue debajo de la Agenda en todos los diseños.
    await page.goto("/index.html?tema=v2&v3=1&agenda=1#plan");
    await page.locator('[data-plan-tab="agenda"]').click();
    await expect(agenda).toBeVisible();
    await expect(resumen).toHaveCount(1);
    await expect(agenda.locator(".agenda-cierres")).toHaveCount(0);
    await page.goto("/index.html?tema=tabler&v3=1&agenda=1#home");
    await expect(page.locator("#hoyV2 .hoy-v2-figure")).toBeVisible({ timeout: 15000 });
    await comprobar("home");
    await nav.locator('a[href="#plan"]').first().click();
    await comprobar("plan");
    await page.locator('[data-plan-tab="prevision"]').click();
    await expect(plan.locator(".ck-marca-plan")).toBeVisible();
    await page.locator('[data-plan-tab="agenda"]').click();
    await agenda.locator('[data-prevision-v2-agenda-dias="90"]').click();
    await expect(agenda.locator(".prev-v2-agenda-frase")).toBeVisible();
    await expect(agenda.locator(".agenda-saldos dt")).toHaveText(["Cierre de hoy", "Mínimo durante el día", "Último cierre disponible"]);
    const caso = await page.evaluate(() => {
      const today = "2026-12-18";
      const rows = [{ date: today, total: 2200, points: [{ total: 500 }, { total: 200 }, { total: 2200 }] }];
      const datos = FinanceCanonicalOcurrencias.build(rows, { today, dias: 7, floor: 300 });
      const caja = document.createElement("div");
      caja.innerHTML = previsionV2AgendaCierres(rows, datos, today);
      return {
        saldos: [...caja.querySelectorAll("dd")].map((el) => el.firstChild.textContent),
        esperado: [2200, 200, 2200].map((v) => previsionV2Saldo(v, today, today)),
        serie: previsionV2AgendaFijarDiaHtml({ kind: "outflow", certeza: "probable", date: today, id: "pago", label: "Pago" }, { serie: "gasto", reales: [] }),
      };
    });
    expect(caso.saldos).toEqual(caso.esperado);
    expect(caso.serie).toContain("Toda la serie en Plan");
    const cierres = agenda.locator(".agenda-cierres");
    await cierres.locator("summary").click();
    const saldos = cierres.locator("li strong");
    const previstos = await page.evaluate(() => {
      const { rows, today } = previsionV2AgendaUltimo;
      const hasta = previsionV2AgendaDatos().datos.hasta;
      return rows.filter((r) => r.date >= today && r.date <= hasta).map((r) => previsionV2Saldo(r.total, r.date, today));
    });
    expect(previstos.length).toBeGreaterThan(1);
    await expect(saldos).toHaveText(previstos);
    if (!(await agenda.locator("[data-agenda-filtros]").evaluate((d) => d.open))) await agenda.locator("[data-agenda-filtros] > summary").click();
    await agenda.locator("input[type=search]").fill("sin coincidencias xyz");
    await expect(saldos).toHaveText(previstos);
    await agenda.locator("input[type=search]").fill("");
    await cierres.locator("summary").click();
    await agenda.locator(".prev-v2-agenda-linea").first().click();
    await page.locator('[data-plan-tab="prevision"]').click();
    await resumen.locator("summary").click();
    const otro = resumen.locator('[data-prevision-v2-umbral][aria-pressed="false"]').first();
    const valor = await otro.getAttribute("data-prevision-v2-umbral");
    await otro.click();
    await expect(resumen.locator(`[data-prevision-v2-umbral="${valor}"]`)).toHaveAttribute("aria-pressed", "true");
    await page.locator('[data-plan-tab="agenda"]').click();
    await expect(agenda).toBeVisible();
    await nav.locator('a[href="#movements"]').first().click();
    await comprobar("movements");
    await expect(page.locator("#movimientosV2 .mov-accesos")).toBeVisible();
    await expect(page.locator("#topbarStatusStrip .topbar-status-figure:visible")).toHaveCount(5);
    await page.reload();
    await comprobar("movements");
    await nav.locator('a[href="#plan"]').first().click();
    await page.locator('[data-plan-tab="agenda"]').click();
    await expect(agenda).toBeVisible();
    expect(errores).toEqual([]);
  });
}

for (const width of [390, 1280]) {
  test(`Solo esta vez permite revisar, cancelar y volver al plan tras recargar a ${width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/index.html?tema=tabler&v3=1&agenda=1#plan");
    const abrir = async () => {
      await page.locator('[data-plan-tab="agenda"]').click();
      await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
    };
    await abrir();
    await page.evaluate(() => {
      customPlanningRows.push({ id: "agenda-test", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro demostración", monthKey: monthKey(addMonths(new Date(), 1)), plannedValue: 640 });
      saveCustomPlanningRows();
      refreshAllSectionsAfterDataChange();
    });
    const linea = page.locator(".prev-v2-agenda-linea", { hasText: "Seguro demostración" }).first();
    await linea.click();
    const editor = page.locator('[data-fecha-item][data-serie-fecha="expense|agenda-test"]:visible');
    await editor.locator("summary").click();
    const campo = editor.locator("input");
    const antes = await campo.inputValue();
    const nueva = antes.slice(0, 8) + (antes.endsWith("25") ? "24" : "25");
    await campo.fill(nueva);
    await editor.getByText("Revisar cambio").click();
    await editor.getByText("Cancelar").click();
    await editor.locator("summary").click();
    await expect(campo).toHaveValue(antes);
    await editor.getByText("Revisar cambio").click();
    await expect(editor.getByRole("status")).toContainText("diferente");
    await campo.fill(nueva);
    await editor.getByText("Revisar cambio").click();
    await editor.getByText("Confirmar cambio").click();
    const libro = page.locator(".agenda-fecha-libro");
    await expect(libro).toContainText("Seguro demostración");
    await page.reload();
    await abrir();
    await libro.locator("summary").click();
    const ajuste = libro.locator('[data-serie-fecha="expense|agenda-test"]');
    await expect(ajuste).toHaveAttribute("data-fecha-base", nueva);
    await ajuste.locator("button").click();
    await expect(ajuste).toHaveCount(0);
    await expect(page.locator('[data-fecha-item][data-serie-fecha="expense|agenda-test"]').first()).toHaveAttribute("data-fecha-base", antes);
  });
}

for (const width of [390, 1280]) {
  test(`Control mensual abre el mes elegido y consulta fechas de ambos extractos a ${width} px`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/index.html?tema=tabler&v3=1&agenda=1#home");

    const panel = page.locator(".control-cuentas");

    await page.evaluate(() => {
      baseData.transactions = [
        { date: "2026-01-03", amount: 20, balance: 1234.56, account: "CaixaBank" },
        { date: "2026-01-02", amount: -50, balance: 3456.78, account: "Mediolanum" },
      ];
      state.balanceMode = "auto";
      previsionV2Render();
    });
    await page.locator("#abrirControl").click();
    await expect(page).toHaveURL(/#control-cuentas$/);
    await expect(panel).toContainText("fechas distintas");
    await expect(panel.locator(".agenda-saldos dd").first()).toContainText("234,56");
    await expect(panel.locator(".agenda-saldos dd").last()).toContainText("456,78");
    await panel.locator("summary.control-fila").first().click();
    await expect(panel.locator("details[open] div.control-fila").first()).toBeVisible();
    await expect(panel.locator("select")).toBeVisible();
    await panel.locator("select").selectOption({ index: 1 });
    const key = await panel.locator("select").inputValue();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await panel.locator("[data-control-editar]").click();
    await expect(page.locator("#planMesMonth")).toHaveValue(key);

    await page.goBack();
    await expect(panel.locator("select")).toHaveValue(key);
    await panel.locator("[data-control-agenda]").click();
    await expect(page.locator("#prevV2AgendaTitulo")).toBeFocused();
    await page.goBack();
    for (const destino of ["datos-importar", "movements"]) {
      await panel.locator(`[data-prevision-v2-nav="${destino}"]`).click();
      if (destino === "datos-importar") await expect(page.locator("#registrarTab-import")).toHaveAttribute("aria-selected", "true");
      else await expect(page.locator("#movements")).toBeVisible();
      await page.goBack();
      await expect(panel.locator("select")).toHaveValue(key);
    }
    await panel.locator("[data-control-saldos]").click();
    await expect(page.locator("#registrarTab-balances")).toHaveAttribute("aria-selected", "true");
    await page.evaluate(() => { baseData.transactions[0].balance = 1987.65; });
    await page.goBack();
    await expect(panel.locator(".agenda-saldos dd").first()).toContainText("987,65");
    await page.reload();
    await expect(panel.locator("select")).toBeVisible();
  });
}

// Decisión de Codex en #872 (19/12, opción A): por debajo de 430 px «Añadir» con texto flota sobre la barra y los seis destinos tienen
// el ancho completo; desde 430 px va al lado sin solaparse. En todos: etiquetas completas en una línea, letra ≥ 11 px, dianas ≥ 44 px, y
// al final del desplazamiento el último control no queda bajo el botón ni bajo la barra.
// «ancha»: la barra con DejaVu Sans, la fuente ancha del CI (en local la del sistema es más estrecha y escondía el corte a 430 px).
for (const fuente of ["sistema", "ancha"]) for (const width of [375, 390, 429, 430]) {
  test(`Tabler: barra de seis destinos y Añadir a ${width} px (fuente ${fuente})`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/index.html?tema=tabler#home");
    await expect(page.locator("#hoyV2 .hoy-v2-figure")).toBeVisible({ timeout: 15000 });
    if (fuente === "ancha") await page.addStyleTag({ content: '#barraDestinosV2 *, #anadirFabV2 { font-family: "DejaVu Sans", sans-serif !important; }' });
    const enlaces = page.locator("#barraDestinosV2 a");
    await expect(enlaces).toHaveCount(6);
    const fab = page.locator("#anadirFabV2");
    await expect(fab).toBeVisible();
    await expect(fab).toContainText("Añadir");
    const boton = await fab.boundingBox();
    const barra = await page.locator("#barraDestinosV2").boundingBox();
    const ultimo = await enlaces.last().boundingBox();
    expect(boton.width).toBeGreaterThanOrEqual(44);
    expect(boton.height).toBeGreaterThanOrEqual(44);
    if (width < 430) {
      expect(boton.y + boton.height).toBeLessThanOrEqual(barra.y);
      expect(ultimo.x + ultimo.width).toBeGreaterThan(width - 70);
    } else {
      expect(ultimo.x + ultimo.width).toBeLessThanOrEqual(boton.x);
    }
    const medidas = await enlaces.evaluateAll((els) => els.map((a) => {
      const span = a.querySelector("span");
      const r = a.getBoundingClientRect();
      return {
        cortado: span ? span.scrollWidth > span.clientWidth + 1 || span.getBoundingClientRect().height > 20 : false,
        letra: span ? parseFloat(getComputedStyle(span).fontSize) : 99,
        ancho: r.width,
        alto: r.height,
      };
    }));
    for (const m of medidas) {
      expect(m.cortado).toBe(false);
      expect(m.letra).toBeGreaterThanOrEqual(11);
      expect(Math.min(m.ancho, m.alto)).toBeGreaterThanOrEqual(44);
    }
    // Al final del desplazamiento, el último elemento pulsable del contenido queda por encima del botón y de la barra.
    // La página puede crecer al desplazarse (contenido diferido): se baja hasta que el alto se estabiliza.
    let alto = -1;
    for (let i = 0; i < 10; i += 1) {
      const nuevo = await page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); return document.documentElement.scrollHeight; });
      await page.waitForTimeout(400);
      if (nuevo === alto) break;
      alto = nuevo;
    }
    const libre = await page.evaluate(() => {
      const fab = document.querySelector("#anadirFabV2").getBoundingClientRect();
      const barra = document.querySelector("#barraDestinosV2").getBoundingClientRect();
      const tope = Math.min(fab.top, barra.top);
      const visibles = [...document.querySelectorAll("main a, main button, main summary, main input, main select")]
        .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden")
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.height > 0 && r.bottom > 0);
      const ultimo = visibles.sort((a, b) => b.bottom - a.bottom)[0];
      return { ultimo: ultimo ? ultimo.bottom : 0, tope, fin: document.querySelector("#mainContent").getBoundingClientRect().bottom };
    });
    expect(libre.ultimo).toBeLessThanOrEqual(libre.tope + 1);
    // Y todo el contenido, no solo el último control: el cuerpo reserva la barra y el botón.
    expect(libre.fin).toBeLessThanOrEqual(libre.tope + 1);
  });
}
