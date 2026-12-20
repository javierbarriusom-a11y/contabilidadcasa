const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");
const { instalarRegistroEscrituras, esperarLibroEstable, marcaEscrituras, escriturasDesde, describirEscrituras } = require("./helpers/escrituras-almacenamiento.cjs");

// «Comparar meses › Por partidas» en Control financiero (20/12/2026; views/control-meses-partidas.js; docs/CONTROL_MESES_PARTIDAS.md). Datos SINTÉTICOS
// sobre la demo pública, con el reloj el 10/12/2026: dos secciones sintéticas de gastos con una partida renombrada (noviembre → enero), dos homónimas y
// una que cambia de sección en enero. Recorrido a 390 y 1440 px: conmutador (Totales por defecto, teclado, aria-pressed, URL), grupos plegados con su
// subtotal, plegar y desplegar con el teclado conservando el foco, paridad de los totales con «Totales» y del subtotal con el seguimiento mensual,
// ventanas 6 y 12, años, recarga, Plan · Mes y vuelta, cifras ocultas, desplazamiento interno, letra ≥ 13 px, dianas ≥ 44 px, axe y ninguna escritura.
const HOY = new Date(2026, 11, 10, 9, 0, 0);
const [SA, SB, SC] = ["Gastos sintéticos partidas A", "Gastos sintéticos partidas B", "Gastos sintéticos partidas C"];

const panel = (page) => page.locator("#control-cuentas .control-cuentas");
const comparar = (page) => panel(page).locator("[data-control-meses]");
const vistaBtn = (page, v) => comparar(page).locator(`[data-control-meses-vista="${v}"]`);
const ventanaBtn = (page, n) => comparar(page).locator(`[data-control-meses-ventana="${n}"]`);
const grupoBtn = (page, seccion) => comparar(page).locator(`[data-control-partidas-grupo-boton="expense|${seccion}"]`);
const filas = (page, seccion) => comparar(page).locator(`tbody[data-control-partidas-grupo="expense|${seccion}"] tr[data-control-partidas-fila]`);
const claves = (page) => comparar(page).locator("thead th[data-control-meses-col]").evaluateAll((ths) => ths.map((th) => th.dataset.controlMesesCol));
/** El primer texto de una celda (Totales) o la cifra de su línea «Vigente»/«Real» (Por partidas). */
const valorTotales = (page, fila, i) => comparar(page).locator(`tr[data-control-meses-fila="${fila}"] td`).nth(i).evaluate((el) => (el.firstChild?.textContent || "").replace(/\s/g, " "));
const valorPartidas = (page, atributo, linea) => comparar(page).locator(`td[data-control-partidas-valor="${atributo}"] [data-${linea}] span:last-child`).evaluate((el) => el.textContent.replace(/\s/g, " "));
const foto = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));

async function preparar(page, width) {
  await instalarRegistroEscrituras(page);
  await page.clock.install({ time: HOY });
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/index.html#home");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof customPlanningRows !== "undefined" && typeof saveWorkbookOverride === "function" && Boolean(globalThis.FinanceControlMesesPartidas));
  await expect.poll(() => page.evaluate(() => Boolean(JSON.parse(localStorage.getItem(storageKey("control-referencia-original")) || "{}").meses?.["2027-01"])), { timeout: 20000 }).toBe(true);
  await page.evaluate(([a, b, c]) => {
    baseData.monthlyPlanning.sections.push({ name: a, kind: "expense", rows: [] }, { name: b, kind: "expense", rows: [] }, { name: c, kind: "expense", rows: [] });
    saveWorkbookOverride();
    const fila = (id, sectionName, label, monthKey, plannedValue) => customPlanningRows.push({ id, custom: true, kind: "expense", sectionName, label, monthKey, plannedValue });
    fila("cp-ren", a, "Renombrada vieja sintética", "2026-11", 40.1);
    fila("cp-ren", a, "Renombrada nueva sintética", "2027-01", 45.2);
    fila("cp-hom1", a, "Homónima sintética", "2027-01", 10.33);
    fila("cp-hom2", a, "Homónima sintética", "2027-01", 20.34);
    fila("cp-mov", a, "Se mueve sintética", "2026-12", 30);
    fila("cp-mov", b, "Se mueve sintética", "2027-01", 31.5);
    fila("cp-cero", b, "Cero sintética", "2027-01", 0);
    // #894, escenario A: la única partida de C pasa a B en enero (escenario B: «cp-mov» deja A, donde siguen otras).
    fila("cp-solo", c, "Única trasladada sintética", "2026-11", 14.5);
    fila("cp-solo", c, "Única trasladada sintética", "2026-12", 14.5);
    fila("cp-solo", b, "Única trasladada sintética", "2027-01", 15);
    saveCustomPlanningRows();
    expenseActuals["cp-ren|2026-11"] = 39.99;
    saveExpenseActuals();
    refreshAllSectionsAfterDataChange();
  }, [SA, SB, SC]);
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
  await expect(panel(page)).toContainText("Seguimiento mensual");
  await panel(page).locator("select[data-control-mes]").selectOption("2027-01");
  await expect(comparar(page).locator("h4")).toHaveText("Comparar meses · noviembre 2026 a enero 2027");
}

for (const width of [390, 1440]) {
  test(`Por partidas: conmutador, grupos plegados, teclado y foco, paridad, ventanas, años, URL, recarga, Plan y vuelta, cifras ocultas y sin escrituras, a ${width} px`, async ({ page }) => {
    test.setTimeout(240000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await preparar(page, width);
    await esperarLibroEstable(page);
    const antes = await foto(page);
    const marca = await marcaEscrituras(page);

    // Totales por defecto; se leen sus filas de ingresos y gastos para la paridad.
    await expect(comparar(page).locator('[role="group"][aria-labelledby="controlMesesVistaTitulo"] button')).toHaveText(["Totales", "Por partidas"]);
    await expect(vistaBtn(page, "totales")).toHaveAttribute("aria-pressed", "true");
    await expect(vistaBtn(page, "partidas")).toHaveAttribute("aria-pressed", "false");
    await expect(comparar(page).locator("[data-control-partidas]")).toHaveCount(0);
    const totales = {};
    for (const fila of ["ingresos-vigente", "ingresos-real", "gastos-vigente", "gastos-real"]) totales[fila] = await Promise.all([0, 1, 2].map((i) => valorTotales(page, fila, i)));
    // El subtotal de la sección A en el seguimiento mensual de enero (sin borradores en la demo).
    const resumenA = await panel(page).locator("[data-control-matriz] details summary").filter({ hasText: SA }).locator("span").nth(1).evaluate((el) => (el.firstChild?.textContent || "").replace(/\s/g, " "));

    // Teclado: Tab hasta «Por partidas» e Intro. El foco sigue en el botón, se anuncia y la URL lleva el modo.
    await panel(page).locator("select[data-control-mes]").focus();
    for (let i = 0; i < 80 && !(await page.evaluate(() => document.activeElement?.dataset?.controlMesesVista === "partidas")); i += 1) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(vistaBtn(page, "partidas")).toHaveAttribute("aria-pressed", "true");
    await expect(vistaBtn(page, "partidas")).toBeFocused();
    await expect(page.locator("#controlEstado")).toHaveText(/^Por partidas: \d+ grupos con su subtotal\.$/);
    expect(await page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&vista=partidas");
    expect(await claves(page)).toEqual(["2026-11", "2026-12", "2027-01"]);

    // Grupos plegados con su subtotal: ninguna partida visible; todas en la tabla.
    await expect(comparar(page).locator("tr[data-control-partidas-fila]:visible")).toHaveCount(0);
    expect(await comparar(page).locator("tr[data-control-partidas-fila]").count()).toBeGreaterThan(5);
    await expect(grupoBtn(page, SA)).toHaveAttribute("aria-expanded", "false");
    // Paridad: «Ingresos/Gastos · total» = las filas de «Totales»; subtotal de A en enero = el del seguimiento mensual.
    for (const [kind, nombre] of [["income", "ingresos"], ["expense", "gastos"]]) {
      for (const [i, mes] of ["2026-11", "2026-12", "2027-01"].entries()) {
        expect(await valorPartidas(page, `${kind}#${mes}`, "vigente"), `${nombre} vigente ${mes}`).toBe(totales[`${nombre}-vigente`][i]);
        expect(await valorPartidas(page, `${kind}#${mes}`, "real"), `${nombre} real ${mes}`).toBe(totales[`${nombre}-real`][i]);
      }
    }
    expect(await valorPartidas(page, `expense|${SA}#2027-01`, "vigente")).toBe(resumenA);
    expect(resumenA).toBe("-75,87 €"); // 45,2 + 10,33 + 20,34: la partida movida ya no está en A en enero
    expect(await valorPartidas(page, `expense|${SA}#2026-12`, "vigente")).toBe("-30 €"); // en diciembre, la movida cuenta en A

    // Desplegar A con el teclado (Intro): sus partidas a la vista, el foco sigue en el botón; Espacio la pliega.
    await grupoBtn(page, SA).focus();
    await page.keyboard.press("Enter");
    await expect(grupoBtn(page, SA)).toHaveAttribute("aria-expanded", "true");
    await expect(grupoBtn(page, SA)).toBeFocused();
    await expect(filas(page, SA)).toHaveCount(3);
    await expect(filas(page, SA).locator("th")).toHaveText([/^Renombrada nueva sintética\s*antes: Renombrada vieja sintética$/, /^Homónima sintética\s*homónima · 1 de 2$/, /^Homónima sintética\s*homónima · 2 de 2$/]);
    await expect(page.locator("#controlEstado")).toHaveText(`Gastos › ${SA}: 3 partidas visibles y 1 referencia a una partida que ahora está en otro grupo.`);
    // Ausencia frente a cero y cobertura: la renombrada no está en diciembre; en noviembre tiene su real.
    await expect(comparar(page).locator('td[data-control-partidas-valor="expense:expense|cp-ren#2026-12"]')).toHaveText("—no está en el plan");
    expect(await valorPartidas(page, "expense:expense|cp-ren#2026-11", "real")).toBe("-39,99 €");
    await page.keyboard.press("Space");
    await expect(grupoBtn(page, SA)).toHaveAttribute("aria-expanded", "false");
    await expect(filas(page, SA).first()).toBeHidden();
    await expect(grupoBtn(page, SA)).toBeFocused();
    // B con el ratón: la movida, una sola vez, con su cifra de diciembre «en el subtotal de» A; la de 0 guardado, «0 €».
    await grupoBtn(page, SB).click();
    await expect(comparar(page).locator('tr[data-control-partidas-fila="expense:expense|cp-mov"]')).toHaveCount(1);
    await expect(filas(page, SB)).toHaveCount(3);
    await expect(comparar(page).locator('td[data-control-partidas-valor="expense:expense|cp-mov#2026-12"]')).toContainText(`en el subtotal de Gastos › ${SA}`);
    expect(await valorPartidas(page, "expense:expense|cp-cero#2027-01", "vigente")).toBe("0 €");
    await grupoBtn(page, SB).click();
    await expect(filas(page, SB).first()).toBeHidden();

    // #894 · la diferencia, trazable desde el subtotal histórico, con los grupos plegados. Escenario B (A conserva partidas propias) y escenario A
    // (C ya no tiene ninguna: sigue con su subtotal, la nota y una fila-referencia).
    const nota = (seccion, mes) => comparar(page).locator(`td[data-control-partidas-valor="expense|${seccion}#${mes}"] small[data-control-partidas-trasladadas]`);
    await expect(nota(SA, "2026-12")).toHaveText(`incluye 1 partida que ahora está en Gastos › ${SB}`);
    await expect(nota(SA, "2027-01")).toHaveCount(0);
    for (const mes of ["2026-11", "2026-12"]) await expect(nota(SC, mes)).toHaveText(`incluye 1 partida que ahora está en Gastos › ${SB}`);
    await expect(nota(SC, "2026-11")).toBeVisible();
    await expect(grupoBtn(page, SC).locator("small")).toHaveText("sin partidas propias en la ventana · 1 ahora en otro grupo");
    expect(await valorPartidas(page, `expense|${SC}#2026-11`, "vigente")).toBe("-14,50 €");
    await expect(comparar(page).locator(`td[data-control-partidas-valor="expense|${SC}#2027-01"]`)).toHaveText("—no está en el plan");
    // Desplegar C con el teclado: la fila-referencia, sin importe; «Ir a la partida» (teclado) despliega B y lleva el foco a la fila.
    await grupoBtn(page, SC).focus();
    await page.keyboard.press("Enter");
    const ref = comparar(page).locator('tr[data-control-partidas-referencia="expense:expense|cp-solo"]');
    await expect(ref).toBeVisible();
    await expect(ref.locator("th")).toHaveText(/^Única trasladada sintética\s*ahora en Gastos › /);
    await expect(ref).toContainText("Su cifra de noviembre 2026, diciembre 2026 cuenta en este subtotal");
    await expect(ref).not.toContainText("€");
    await expect(page.locator("#controlEstado")).toHaveText(`Gastos › ${SC}: 0 partidas visibles y 1 referencia a una partida que ahora está en otro grupo.`);
    const ir = ref.locator("[data-control-partidas-ir]");
    expect(Math.round(await ir.evaluate((b) => b.getBoundingClientRect().height))).toBeGreaterThanOrEqual(44);
    await page.keyboard.press("Tab");
    await expect(ir).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(grupoBtn(page, SB)).toHaveAttribute("aria-expanded", "true");
    const destino = comparar(page).locator('tr[data-control-partidas-fila="expense:expense|cp-solo"] th');
    await expect(destino).toBeFocused();
    await expect(page.locator("#controlEstado")).toHaveText(`Única trasladada sintética, en Gastos › ${SB}.`);
    await expect(comparar(page).locator('tr[data-control-partidas-fila="expense:expense|cp-solo"]')).toHaveCount(1);
    expect(await valorPartidas(page, "expense:expense|cp-solo#2026-11", "vigente")).toBe("-14,50 €");
    // Sin doble cómputo: el total de gastos de noviembre sigue siendo el de Totales (comprobado arriba) y en A, desplegado, también hay referencia.
    await grupoBtn(page, SA).click();
    await expect(comparar(page).locator('tr[data-control-partidas-referencia="expense:expense|cp-mov"]')).toBeVisible();
    await grupoBtn(page, SA).click();

    // Medidas: caja desplazable, página sin desbordar, letra ≥ 13 px, dianas ≥ 44 px.
    const caja = comparar(page).locator(".control-meses-scroll");
    expect(await caja.evaluate((el) => getComputedStyle(el).overflowX)).toBe("auto");
    if (width === 390) expect(await caja.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const menor = await comparar(page).evaluate((el) => Math.min(...[...el.querySelectorAll("table *, .control-meses-herramientas *, .control-partidas-todos *")].filter((n) => n.getClientRects().length).map((n) => parseFloat(getComputedStyle(n).fontSize))));
    expect(menor).toBeGreaterThanOrEqual(13);
    for (const alto of await comparar(page).locator(".control-meses-herramientas button, .control-partidas-todos button, button.control-partidas-plegar, [data-control-partidas-ir]:visible").evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height))) expect(Math.round(alto)).toBeGreaterThanOrEqual(44);

    // Ventana 12 (sin «Ver detalle»), año siguiente y vuelta: el modo y los grupos abiertos se conservan.
    await ventanaBtn(page, 12).click();
    expect((await claves(page)).length).toBe(12);
    expect(await page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&ventana=12&vista=partidas");
    await expect(comparar(page).locator("[data-control-meses-detalle]")).toHaveCount(0);
    await expect(grupoBtn(page, SB)).toHaveAttribute("aria-expanded", "true");
    if (width === 390) expect(await caja.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await comparar(page).locator('[data-control-meses-anio="1"]').click();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2028-01");
    await expect(vistaBtn(page, "partidas")).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2028-01&ventana=12&vista=partidas");
    await comparar(page).locator('[data-control-meses-anio="-1"]').click();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2027-01");
    await ventanaBtn(page, 6).click();
    expect(await claves(page)).toEqual(["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"]);
    // «Desplegar todos los grupos» y otra vez a plegar.
    const todos = comparar(page).locator("[data-control-partidas-todos]");
    await todos.click();
    await expect(todos).toHaveAttribute("aria-expanded", "true");
    await expect(todos).toHaveText("Plegar todos los grupos");
    await expect(comparar(page).locator('button.control-partidas-plegar[aria-expanded="false"]')).toHaveCount(0);
    await todos.click();
    await expect(comparar(page).locator("tr[data-control-partidas-fila]:visible")).toHaveCount(0);

    // Nada escrito al cambiar de modo, plegar, desplegar, ventanas y años: ni la foto cambia ni hay escrituras registradas (se mide antes del ojo de
    // cifras ocultas, que guarda su preferencia y su uso por su cuenta).
    const escritas = await escriturasDesde(page, marca);
    expect(escritas, `Escrituras: ${describirEscrituras(escritas)}`).toEqual([]);
    expect(await foto(page)).toBe(antes);

    // Cifras ocultas, con todos los grupos desplegados: ningún importe.
    await todos.click();
    await page.locator("#ocultarCifrasToggle").click();
    await expect(comparar(page)).not.toContainText(/\d\s?€/);
    await page.locator("#ocultarCifrasToggle").click();
    await todos.click();

    // Recarga: modo y ventana siguen; los grupos vuelven plegados (su apertura solo vive en memoria).
    await page.reload();
    await expect(vistaBtn(page, "partidas")).toHaveAttribute("aria-pressed", "true");
    await expect(ventanaBtn(page, 6)).toHaveAttribute("aria-pressed", "true");
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2027-01");
    await expect(comparar(page).locator("tr[data-control-partidas-fila]:visible")).toHaveCount(0);

    // A Plan · Mes y vuelta: la URL de Plan lleva el modo y «Volver» lo recupera.
    await panel(page).locator("[data-control-editar]").click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#plan?desde=control-cuentas&mes=2027-01&ventana=6&vista=partidas");
    await page.locator("[data-control-volver]").click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&ventana=6&vista=partidas");
    await expect(vistaBtn(page, "partidas")).toHaveAttribute("aria-pressed", "true");
    await expect(comparar(page).locator("[data-control-partidas]")).toHaveCount(1);
    // De vuelta a Totales: el parámetro desaparece de la URL.
    await vistaBtn(page, "totales").click();
    expect(await page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&ventana=6");
    await expect(comparar(page).locator("[data-control-partidas]")).toHaveCount(0);
    await expect(comparar(page).locator('tr[data-control-meses-fila="gastos-vigente"]')).toBeVisible();
    // Cambiar de modo reemplaza la entrada (como la ventana): Atrás va a Plan con «Por partidas» y Adelante vuelve a esta, ya en «Totales».
    await page.goBack();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#plan?desde=control-cuentas&mes=2027-01&ventana=6&vista=partidas");
    await page.goForward();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&ventana=6");
    await expect(vistaBtn(page, "totales")).toHaveAttribute("aria-pressed", "true");
    await expect(comparar(page).locator("[data-control-partidas]")).toHaveCount(0);
    expect(await page.evaluate(() => Object.entries(localStorage).filter(([k, v]) => /controlVista|vista=partidas|control-partidas/i.test(k + v)).map(([k]) => k))).toEqual([]);
    expect(errores).toEqual([]);
  });

  test(`Por partidas sin violaciones de axe (plegado, desplegado y con 12 meses) a ${width} px`, async ({ page }) => {
    test.setTimeout(150000);
    await preparar(page, width);
    await vistaBtn(page, "partidas").click();
    const axe = async () => (await new AxeBuilder({ page }).include("#control-cuentas").analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    expect(await axe()).toEqual([]);
    await comparar(page).locator("[data-control-partidas-todos]").click();
    expect(await axe()).toEqual([]);
    await ventanaBtn(page, 12).click();
    await expect(comparar(page).locator("thead th[data-sin-datos]")).not.toHaveCount(0);
    expect(await axe()).toEqual([]);
  });
}
