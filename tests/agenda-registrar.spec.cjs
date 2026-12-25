const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// PV-3 (22/12/2026) · «Registrar» en la línea de la Agenda (views/agenda-registrar.js): elegir, revisar y confirmar, con «Deshacer».
// Datos FICTICIOS: un pago de 90 € y un cobro de 500 € en diciembre y enero, y un pago homónimo de otra serie. Reloj: 3/12/2026.
const PAGO = "expense|reg-pago";
const COBRO = "income|reg-cobro";

async function abrirAgenda(page) {
  await page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && typeof monthByKey === "function" && monthByKey("2027-01"));
  await page.locator('[data-plan-tab="prevision"]').click();
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
}

async function preparar(page, { modo = "auto", hoy = new Date(2026, 11, 3, 9, 0, 0) } = {}) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: hoy });
  await page.goto("/index.html?tema=tabler&v3=1&agenda=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await abrirAgenda(page);
  await page.evaluate((manual) => {
    if (manual) { qs("balanceMode").value = "manual"; applyBalanceModeChange(); }
    const fila = (id, kind, label, monthKey, plannedValue) => customPlanningRows.push({ id, custom: true, kind, sectionName: kind === "income" ? "Ingresos" : "Gastos fijos", label, monthKey, plannedValue });
    for (const mes of ["2026-12", "2027-01"]) { fila("reg-pago", "expense", "Pago registrar", mes, 90); fila("reg-cobro", "income", "Cobro registrar", mes, 500); }
    fila("reg-homonima", "expense", "Pago registrar", "2026-12", 90);
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
  }, modo === "manual");
  return errores;
}

const leer = (page) => page.evaluate(() => {
  const items = previsionV2AgendaDatos().datos.items.filter((i) => /\|reg-/.test(i.serie)).map((i) => `${i.serie} ${i.mes} ${i.amount} ${ocurrenciaEstado(i).id}`).sort();
  const hoy = expectedMovementExpectations(isoLocalDate(new Date())).filter((e) => /\|reg-/.test(e.seriesKey)).map((e) => `${e.seriesKey} ${e.month} ${e.arrived}`).sort();
  const cierre = (d) => Math.round(canonicalDailyEngineRuns.active.rows.find((r) => r.date === d).total * 100);
  return { items, hoy, dic: cierre("2026-12-31"), ene: cierre("2027-01-31"), valido: canonicalDailyEngineRuns.active.invariants.valid };
});
const guardado = (page) => page.evaluate(() => JSON.stringify([expenseActuals, incomeActuals, seriesOverrides, storageGet(storageKey("ocurrencia-fechas"), "")]));

async function editor(page, clave) {
  const linea = await page.evaluate((c) => previsionV2AgendaDatos().datos.items.find((i) => `${i.serie}|${i.mes}` === c).id, clave);
  const boton = page.locator(`[data-prevision-v2-agenda-item="${linea}"]`);
  if (await boton.getAttribute("aria-expanded") !== "true") await boton.click();
  const caja = page.locator(`[data-registrar="${clave}"]`);
  if (await caja.getAttribute("open") === null) await caja.locator("summary").click();
  return caja;
}
const aviso = (caja) => caja.locator("[data-registrar-aviso]");
const resumen = (caja) => caja.locator("[data-registrar-resumen]");
const revisar = (caja) => caja.getByRole("button", { name: "Revisar", exact: true });
const confirmar = (caja) => caja.locator('[data-registrar-accion="confirmar"]');
const deshacer = (page) => page.evaluate(() => handleUndoToastClick());

for (const modo of ["auto", "manual"]) {
  test(`otro importe: se revisa en céntimos, se confirma ese número, llega a Hoy y a la previsión, persiste y se deshace (saldo ${modo})`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = await preparar(page, { modo });
    const inicio = await leer(page);
    const bruto = await guardado(page);
    const manual = modo === "manual";
    for (const [serie, texto, real, signo, plan] of [[PAGO, "12.34", 1234, -1, 9000], [COBRO, "1.234,50", 123450, 1, 50000]]) {
      const caja = await editor(page, `${serie}|2026-12`);
      await caja.locator('input[value="llegoOtro"]').check();
      await caja.locator("[data-registrar-importe]").fill(texto);
      await revisar(caja).click();
      await expect(resumen(caja)).toBeFocused();
      await expect(resumen(caja)).toContainText("diciembre de 2026");
      await expect(resumen(caja)).toContainText(real === 1234 ? /12,34\s€/ : /1\.234,50\s€/);
      if (manual) await expect(resumen(caja)).toContainText("incluido en el saldo que pusiste a mano");
      expect(await guardado(page), "revisar no escribe").toBe(bruto);
      await confirmar(caja).click();

      const comprobar = async (d) => {
        // Automático: el real sustituye al previsto. Manual: se da por incluido en el saldo y sale de la previsión. Enero arrastra lo mismo, sin duplicar.
        const cambio = signo * (manual ? -plan : real - plan);
        expect([d.dic - inicio.dic, d.ene - inicio.ene]).toEqual([cambio, cambio]);
        expect(d.valido).toBe(true);
        expect(d.hoy.find((x) => x.startsWith(`${serie} 2026-12`))).toBe(`${serie} 2026-12 true`);
        const propias = (l) => l.filter((x) => x.startsWith(`${serie} 2026-12`));
        expect(propias(d.items)).toEqual(manual ? [] : [`${serie} 2026-12 ${real / 100} llego`]);
        const resto = (l) => l.filter((x) => !x.startsWith(`${serie} 2026-12`));
        expect(resto(d.items), "mes vecino y homónima intactos").toEqual(resto(inicio.items));
      };
      await comprobar(await leer(page));
      await deshacer(page);
      expect(await leer(page)).toEqual(inicio);
      expect(await guardado(page)).toBe(bruto);
      // Otra vez, y ahora sobrevive a una recarga.
      const otra = await editor(page, `${serie}|2026-12`);
      await otra.locator('input[value="llegoOtro"]').check();
      await otra.locator("[data-registrar-importe]").fill(texto);
      await otra.locator("[data-registrar-importe]").press("Enter");
      await confirmar(otra).click();
      await page.reload();
      await abrirAgenda(page);
      await comprobar(await leer(page));
      await page.evaluate((antes) => { [expenseActuals, incomeActuals, seriesOverrides] = JSON.parse(antes); saveExpenseActuals(); saveIncomeActuals(); saveSeriesOverrides(); refreshAllSectionsAfterDataChange(); }, bruto);
      expect(await leer(page)).toEqual(inicio);
    }
    expect(errores).toEqual([]);
  });
}

test("importe previsto y «no llegará este mes»: solo cambian su mes; el foco vuelve a la línea o a la que ocupa su sitio, también al deshacer", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(150000);
  const errores = await preparar(page);
  const inicio = await leer(page);
  let caja = await editor(page, `${PAGO}|2026-12`);
  await caja.getByLabel("Se pagó el importe previsto").check();
  await revisar(caja).click();
  await expect(resumen(caja)).toContainText("la previsión no cambia");
  await confirmar(caja).click();
  let d = await leer(page);
  expect([d.dic, d.ene]).toEqual([inicio.dic, inicio.ene]);
  expect(d.items).toContain(`${PAGO} 2026-12 90 llego`);
  await expect(page.locator(".prev-v2-agenda-linea:focus")).toContainText("Pago registrar");
  await expect(page.locator(".prev-v2-agenda-detalle:visible")).toContainText(/Importe registrado: 90\s€/);
  await expect(page.locator(".prev-v2-agenda-detalle:visible [data-registrar]"), "ya respondida: no se vuelve a preguntar").toHaveCount(0);
  await deshacer(page);

  caja = await editor(page, `${COBRO}|2026-12`);
  await caja.getByLabel("No llegará este mes").check();
  await revisar(caja).click();
  await expect(resumen(caja)).toContainText(/dejará de contar 500\s€ en diciembre de 2026/);
  await confirmar(caja).click();
  d = await leer(page);
  expect([d.dic - inicio.dic, d.ene - inicio.ene]).toEqual([-50000, -50000]);
  expect(d.items.filter((x) => x.startsWith(COBRO))).toEqual([`${COBRO} 2027-01 500 previsto`]);
  await expect(page.locator(".prev-v2-agenda-linea:focus"), "la fila ya no está: el foco no se pierde").toHaveCount(1);
  await expect(page.locator('.prev-v2-agenda-linea[aria-expanded="true"]'), "y no se abre otra en su lugar").toHaveCount(0);
  await deshacer(page);
  expect(await leer(page)).toEqual(inicio);
  await expect(page.locator(".prev-v2-agenda-linea:focus")).toContainText("Cobro registrar");
  expect(errores).toEqual([]);
});

test("nada se escribe con un importe inválido, al cancelar, con Escape, al editar lo revisado ni con dos toques", async ({ page }) => {
  test.setTimeout(150000);
  const errores = await preparar(page);
  const bruto = await guardado(page);
  const caja = await editor(page, `${PAGO}|2026-12`);
  await revisar(caja).click();
  await expect(aviso(caja)).toHaveText("Elige qué ha pasado.");
  await caja.locator('input[value="llegoOtro"]').check();
  const campo = caja.locator("[data-registrar-importe]");
  for (const [texto, dice] of [["", "Escribe el importe."], ["-5", "El importe no puede ser negativo."], ["abc", "No es un importe"], ["1e3", "No es un importe"], [".", "No es un importe"],
    ["10,075", "Usa como máximo dos decimales."], ["12,340", "Usa como máximo dos decimales."], ["90071992547409,93", "demasiado grande"]]) {
    await campo.fill(texto);
    await campo.press("Enter");
    await expect(caja.locator("[data-registrar-error]"), texto).toContainText(dice);
    await expect(campo).toHaveAccessibleDescription(new RegExp(dice.replaceAll(".", "\\.")));
    await expect(campo).toHaveAttribute("aria-invalid", "true");
    await expect(campo).toBeFocused();
    await caja.locator("summary").focus();
    await expect(campo, "al salir del campo se conserva lo escrito").toHaveValue(texto);
    await expect(resumen(caja)).toBeHidden();
  }
  // Editar después de revisar obliga a revisar otra vez.
  await campo.fill("0");
  await expect(campo).not.toHaveAttribute("aria-invalid");
  await revisar(caja).click();
  await expect(resumen(caja)).toContainText("contará como que no salió dinero");
  await campo.fill("70");
  await expect(resumen(caja)).toBeHidden();
  await expect(confirmar(caja)).toHaveCount(0);
  await revisar(caja).click();
  await caja.locator('input[value="llego"]').check();
  await expect(confirmar(caja)).toHaveCount(0);
  await expect(campo).toBeHidden();
  // Escape y Cancelar cierran sin escribir y devuelven el foco.
  await revisar(caja).click();
  await page.keyboard.press("Escape");
  await expect(caja).not.toHaveAttribute("open");
  await expect(caja.locator("summary")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(caja.locator("input:checked"), "no recuerda lo descartado").toHaveCount(0);
  await caja.getByRole("button", { name: "Cancelar" }).click();
  await expect(caja.locator("summary")).toBeFocused();
  // Cerrarlo con su título descarta igual lo escrito.
  await caja.locator("summary").click();
  await caja.locator('input[value="llego"]').check();
  await revisar(caja).click();
  await caja.locator("summary").click();
  await expect(caja.locator("input:checked")).toHaveCount(0);
  await expect(confirmar(caja)).toHaveCount(0);
  expect(await guardado(page)).toBe(bruto);
  // Dos toques seguidos en Confirmar: una sola respuesta y un solo «Deshacer».
  await caja.locator("summary").click();
  await caja.locator('input[value="llegoOtro"]').check();
  await campo.fill("70");
  await revisar(caja).click();
  await confirmar(caja).evaluate((b) => { b.click(); b.click(); });
  expect(await page.evaluate(() => undoStack.length)).toBe(1);
  await deshacer(page);
  expect(await guardado(page)).toBe(bruto);
  expect(errores).toEqual([]);
});

test("si el movimiento cambia mientras se revisa no se pisa: ni un real, ni otro importe del plan, ni una partida borrada", async ({ page }) => {
  test.setTimeout(150000);
  const errores = await preparar(page);
  const casos = {
    real: () => { const row = rowForSeriesKey("expense|reg-pago"); expenseActuals[actualKeyForRow(row, monthByKey("2026-12"))] = 0; },
    plan: () => { const row = rowForSeriesKey("expense|reg-pago"); seriesOverrides[overrideKeyForRow(row, monthByKey("2026-12"))] = { planned: 95 }; },
    borrada: () => { customPlanningRows = customPlanningRows.filter((r) => r.id !== "reg-pago"); },
  };
  for (const [nombre, cambio] of Object.entries(casos)) {
    const caja = await editor(page, `${PAGO}|2026-12`);
    await caja.locator('input[value="llegoOtro"]').check();
    await caja.locator("[data-registrar-importe]").fill("70");
    await revisar(caja).click();
    await expect(confirmar(caja)).toBeVisible();
    const antes = await guardado(page);
    await page.evaluate(cambio);
    const cambiado = await guardado(page);
    await confirmar(caja).click();
    await expect(aviso(caja), nombre).toContainText("ha cambiado y no se ha guardado nada");
    expect(await guardado(page), nombre).toBe(cambiado);
    await page.evaluate((previo) => { [expenseActuals, incomeActuals, seriesOverrides] = JSON.parse(previo); agendaRegistro = null; refreshAllSectionsAfterDataChange(); }, antes);
  }
  // La puerta que escribe tampoco pisa un real ya puesto, aunque la llame otra pantalla.
  const r = await page.evaluate(() => {
    const item = previsionV2AgendaDatos().datos.items.find((i) => i.serie === "expense|reg-homonima");
    answerOcurrencia({ item, respuesta: "llegoOtro", importe: 10 });
    return [answerOcurrencia({ item, respuesta: "llegoOtro", importe: 20 }), answerOcurrencia({ item, respuesta: "noLlegara" }), ocurrenciaEstado(item).importe];
  });
  expect(r).toEqual([{ ok: false, motivo: "ya-respondida" }, { ok: false, motivo: "ya-respondida" }, 10]);
  expect(errores).toEqual([]);
});

for (const [nombre, respuesta] of [["un importe", "llegoOtro"], ["la ausencia", "noLlegara"]]) {
  test(`un mes que se cierra, una segunda ocurrencia o una respuesta que ya no se ofrece, sin repintar: ni se revisa ni se confirma ${nombre}`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = await preparar(page);
    await page.evaluate(() => {
      const [escribir, firmado, opciones, motor] = [answerOcurrencia, isSignedClosedMonthKey, agendaRegistrarOpciones, canonicalDailyEngineRuns];
      window.__escrituras = 0;
      answerOcurrencia = (datos) => { window.__escrituras += 1; return escribir(datos); };
      window.__cambios = {
        cierre: () => { isSignedClosedMonthKey = (mes) => mes === "2026-12" || firmado(mes); },
        // Solo en el cálculo vigente: las filas que se pintaron siguen con un movimiento.
        segunda: () => {
          const rows = motor.active.rows.map((r) => ({ ...r, events: [...(r.events || [])] }));
          const evento = rows.flatMap((r) => r.events).find((e) => e.serie === "expense|reg-pago");
          rows.find((r) => r.date === "2026-12-20").events.push({ ...evento });
          canonicalDailyEngineRuns = { ...motor, active: { ...motor.active, rows } };
        },
        opcion: () => { agendaRegistrarOpciones = () => []; },
      };
      window.__restaurar = () => { isSignedClosedMonthKey = firmado; agendaRegistrarOpciones = opciones; canonicalDailyEngineRuns = motor; };
    });
    const bruto = await guardado(page);
    const caja = await editor(page, `${PAGO}|2026-12`);
    await caja.locator(`input[value="${respuesta}"]`).check();
    if (respuesta === "llegoOtro") await caja.locator("[data-registrar-importe]").fill("70");
    for (const cambio of ["cierre", "segunda", "opcion"]) {
      for (const paso of ["revisar", "confirmar"]) {
        if (paso === "confirmar") await revisar(caja).click();
        await page.evaluate((c) => window.__cambios[c](), cambio);
        await (paso === "revisar" ? revisar(caja) : confirmar(caja)).click();
        await expect(aviso(caja), `${cambio}, ${paso}`).toContainText("ha cambiado y no se ha guardado nada");
        await expect(resumen(caja), `${cambio}, ${paso}`).toBeHidden();
        expect(await page.evaluate(() => [window.__escrituras, agendaRegistro?.revisado ?? null]), `${cambio}, ${paso}`).toEqual([0, null]);
        expect(await guardado(page), `${cambio}, ${paso}`).toBe(bruto);
        await page.evaluate(() => window.__restaurar());
      }
    }
    // Sin impedimento, el mismo recorrido sigue escribiendo una vez.
    await revisar(caja).click();
    await confirmar(caja).click();
    expect(await page.evaluate(() => window.__escrituras)).toBe(1);
    expect((await leer(page)).items.filter((i) => i.startsWith(`${PAGO} 2026-12`))).toEqual(respuesta === "llegoOtro" ? [`${PAGO} 2026-12 70 llego`] : []);
    await deshacer(page);
    expect(await guardado(page)).toBe(bruto);
    expect(errores).toEqual([]);
  });
}

test("con las cifras ocultas no se revisa ni se confirma un importe; lo elegido se conserva al mostrarlas y nada se anuncia con cifras", async ({ page }) => {
  test.setTimeout(150000);
  const errores = await preparar(page);
  const bruto = await guardado(page);
  const ojo = page.locator("#ocultarCifrasToggle");
  let caja = await editor(page, `${PAGO}|2026-12`);
  await caja.locator('input[value="llegoOtro"]').check();
  await caja.locator("[data-registrar-importe]").fill("70,25");
  await revisar(caja).click();
  await expect(resumen(caja)).toContainText(/70,25\s€/);
  await ojo.click();
  await expect(resumen(caja)).not.toContainText("70,25");
  await confirmar(caja).click();
  await expect(aviso(caja)).toContainText("Las cifras están ocultas");
  await revisar(caja).click();
  await expect(aviso(caja)).toContainText("Las cifras están ocultas");
  await expect(resumen(caja)).toBeHidden();
  expect(await guardado(page)).toBe(bruto);
  await ojo.click();
  caja = page.locator(`[data-registrar="${PAGO}|2026-12"]`);
  await expect(caja).toHaveAttribute("open", "");
  await expect(caja.locator("[data-registrar-importe]")).toHaveValue("70,25");
  // «No llegará» no escribe ningún importe: se puede con las cifras ocultas y no las enseña.
  await ojo.click();
  caja = await editor(page, `${COBRO}|2026-12`);
  await caja.locator('input[value="noLlegara"]').check();
  await revisar(caja).click();
  await expect(resumen(caja)).toContainText("•••");
  await expect(resumen(caja)).not.toContainText("500");
  await confirmar(caja).click();
  await expect(page.locator("#appLiveStatus")).toContainText("no llegará este mes");
  await expect(page.locator("#appLiveStatus")).not.toContainText("500");
  expect(errores).toEqual([]);
});

test("un mes que no ha empezado solo admite «no se cargará»; un mes cerrado o una partida repartida lo explican", async ({ page }) => {
  test.setTimeout(150000);
  const errores = await preparar(page);
  const caja = await editor(page, `${PAGO}|2027-01`);
  await expect(caja.locator('input[type="radio"]')).toHaveCount(1);
  await expect(caja).toContainText("cuando empiece enero de 2027");
  const textos = await page.evaluate(() => {
    const item = previsionV2AgendaDatos().datos.items.find((i) => i.serie === "expense|reg-homonima");
    const firmado = isSignedClosedMonthKey;
    isSignedClosedMonthKey = () => true;
    const cerrado = agendaRegistrarHtml(item);
    isSignedClosedMonthKey = firmado;
    const dia = previsionV2AgendaUltimo.rows.find((r) => (r.events || []).some((e) => e.serie === item.serie));
    dia.events.push({ ...dia.events.find((e) => e.serie === item.serie) });
    const repartida = agendaRegistrarHtml(item);
    dia.events.pop();
    return [cerrado, repartida, agendaRegistrarHtml({ ...item, serie: "expense|no-existe" }), agendaRegistrarHtml({ ...item, serie: "" })];
  });
  expect(textos[0]).toContain("ya está cerrado");
  expect(textos[1]).toContain("varios movimientos este mes");
  expect(textos[2]).toContain("No se encuentra la partida");
  expect(textos[3]).toBe("");
  expect(errores).toEqual([]);
});

test("cruce de año: el pago de diciembre movido al 8 de enero se registra en diciembre y el de enero no cambia", async ({ page }) => {
  test.setTimeout(150000);
  const errores = await preparar(page, { hoy: new Date(2027, 0, 5, 9, 0, 0) });
  await page.evaluate(() => {
    localStorage.setItem(storageKey("ocurrencia-fechas"), JSON.stringify({ moves: { "expense|reg-pago|2026-12": { date: "2027-01-08", from: "2026-12-08", at: "" } } }));
    state.balanceDate = "2027-01-02";
    ["balanceDate", "registrarBalanceDate"].forEach((id) => { if (qs(id)) qs(id).value = "2027-01-02"; });
    saveBalanceSettings();
    refreshAllSectionsAfterDataChange();
  });
  const ver = () => page.evaluate(() => [...new Set(previsionV2AgendaDatos().datos.items.filter((i) => i.serie === "expense|reg-pago").map((i) => `${i.mes} ${i.amount} ${ocurrenciaEstado(i).id}`))]);
  expect(await ver()).toEqual(["2026-12 90 movido", "2027-01 90 previsto"]);
  const caja = await editor(page, `${PAGO}|2026-12`);
  await caja.locator('input[value="llegoOtro"]').check();
  await caja.locator("[data-registrar-importe]").fill("80");
  await revisar(caja).click();
  await expect(resumen(caja)).toContainText("diciembre de 2026");
  await expect(resumen(caja)).toContainText("8 ene");
  await confirmar(caja).click();
  const reales = await page.evaluate(() => Object.entries(expenseActuals).filter(([k]) => k.includes("reg-pago")));
  expect(reales).toHaveLength(1);
  expect(reales[0][0]).toMatch(/2026-12$/);
  expect(reales[0][1]).toBe(80);
  expect((await ver()).at(-1)).toBe("2027-01 90 previsto");
  await deshacer(page);
  expect(await ver()).toEqual(["2026-12 90 movido", "2027-01 90 previsto"]);
  expect(errores).toEqual([]);
});

test("al girar el móvil la pantalla se repinta: lo escrito sigue ahí, hay que volver a revisarlo y no se guarda nada", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 390, height: 844 });
  const errores = await preparar(page);
  const bruto = await guardado(page);
  const caja = await editor(page, `${PAGO}|2026-12`);
  await caja.locator('input[value="llegoOtro"]').check();
  await caja.locator("[data-registrar-importe]").fill("70,25");
  // Abrir el teclado del móvil solo cambia el alto: lo revisado se conserva.
  await revisar(caja).click();
  await page.setViewportSize({ width: 390, height: 480 });
  await page.waitForTimeout(400);
  await expect(confirmar(caja)).toHaveCount(1);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(confirmar(caja)).toHaveCount(0);
  await expect(caja).toHaveAttribute("open", "");
  await expect(caja.locator("[data-registrar-importe]")).toHaveValue("70,25");
  await expect(caja.locator('input[value="llegoOtro"]')).toBeChecked();
  expect(await guardado(page)).toBe(bruto);
  expect(errores).toEqual([]);
});

for (const ancho of [390, 1440]) {
  test(`a ${ancho} px: solo con teclado, sin desbordar, dianas de 44 px y sin fallos de accesibilidad`, async ({ page }) => {
    test.setTimeout(150000);
    await page.setViewportSize({ width: ancho, height: 900 });
    const errores = await preparar(page);
    const caja = await editor(page, `${COBRO}|2026-12`);
    await caja.locator("summary").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await expect(caja.locator('input[value="llegoOtro"]')).toBeChecked();
    await page.keyboard.press("Tab");
    await page.keyboard.type("480,505");
    await page.keyboard.press("Enter");
    await expect(caja.locator("[data-registrar-error]")).toBeVisible();
    const conError = await new AxeBuilder({ page }).include(".agenda-registrar[open]").analyze();
    expect(conError.violations.map((v) => v.id)).toEqual([]);
    if (process.env.CAPTURAS) await caja.screenshot({ path: `${process.env.CAPTURAS}/registrar-error-${ancho}.png` });
    await page.keyboard.press("Backspace");
    await expect(caja.locator("[data-registrar-error]"), "corregir quita el aviso").toBeHidden();
    await page.keyboard.press("Enter");
    await expect(resumen(caja)).toBeFocused();
    const medidas = await caja.evaluate((c) => ({
      desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      bajas: [...c.querySelectorAll("button, summary, .agenda-registrar-opcion, [data-registrar-importe]")].filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.outerHTML.slice(0, 80)),
    }));
    expect(medidas).toEqual({ desborde: 0, bajas: [] });
    const axe = await new AxeBuilder({ page }).include(".agenda-registrar[open]").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
    if (process.env.CAPTURAS) await caja.screenshot({ path: `${process.env.CAPTURAS}/registrar-${ancho}.png` }); // la fila entera no cabe: capturarla cambia el ancho y repinta
    await page.keyboard.press("Tab");
    await expect(confirmar(caja)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator(".prev-v2-agenda-linea:focus")).toContainText("Cobro registrar");
    await expect(page.locator("#undoToast")).toContainText(/480,50\s€/);
    expect(errores).toEqual([]);
  });
}
