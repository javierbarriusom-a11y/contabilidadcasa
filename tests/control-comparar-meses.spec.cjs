const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");
const { instalarRegistroEscrituras, esperarLibroEstable, marcaEscrituras, escriturasDesde, describirEscrituras } = require("./helpers/escrituras-almacenamiento.cjs");

// Comparar meses en Control financiero (20/12/2026; views/control-meses.js; docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md §9). Datos SINTÉTICOS sobre la demo
// pública: el reloj el 10/12/2026 (al arrancar se congela el original de enero de 2027; diciembre, en curso, queda «Sin referencia»). Una sección
// sintética con una partida en noviembre (con su real) y otra en enero. Recorrido a 390 y 1440 px: tres columnas que cruzan el año, paridad con el bloque
// de un mes, teclado (Tab hasta las cabeceras, Intro cambia el mes y el foco va al resumen), axe, desplazamiento DENTRO de la tabla sin desbordar la
// página, letra ≥ 13 px, dianas ≥ 44 px, cifras ocultas y ninguna escritura en el almacenamiento.
const HOY = new Date(2026, 11, 10, 9, 0, 0);
const SECCION = "Gastos sintéticos comparar";

const panel = (page) => page.locator("#control-cuentas .control-cuentas");
const comparar = (page) => panel(page).locator("[data-control-meses]");
const celdas = (page, fila) => comparar(page).locator(`tr[data-control-meses-fila="${fila}"] td`);
/** El valor de una celda o de una cifra del bloque, sin su nota. */
const cifra = (loc) => loc.evaluate((el) => (el.firstChild?.textContent || "").replace(/\s/g, " "));

async function preparar(page, width) {
  await instalarRegistroEscrituras(page);
  await page.clock.install({ time: HOY });
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/index.html#home");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.waitForFunction(() => typeof customPlanningRows !== "undefined" && typeof saveWorkbookOverride === "function" && Boolean(globalThis.FinanceControlMeses));
  await expect.poll(() => page.evaluate(() => Boolean(JSON.parse(localStorage.getItem(storageKey("control-referencia-original")) || "{}").meses?.["2027-01"])), { timeout: 20000 }).toBe(true);
  await page.evaluate((seccion) => {
    baseData.monthlyPlanning.sections.push({ name: seccion, kind: "expense", rows: [] });
    saveWorkbookOverride();
    customPlanningRows.push({ id: "cm-nov", custom: true, kind: "expense", sectionName: seccion, label: "Partida noviembre sintética", monthKey: "2026-11", plannedValue: 120 });
    customPlanningRows.push({ id: "cm-ene", custom: true, kind: "expense", sectionName: seccion, label: "Partida enero sintética", monthKey: "2027-01", plannedValue: 80 });
    saveCustomPlanningRows();
    expenseActuals["cm-nov|2026-11"] = 110.25;
    saveExpenseActuals();
    refreshAllSectionsAfterDataChange();
  }, SECCION);
  await page.evaluate(() => { history.pushState(null, "", "#control-cuentas"); setActiveView("control-cuentas", { focus: true }); });
  await expect(panel(page)).toContainText("Seguimiento mensual");
  await panel(page).locator("select[data-control-mes]").selectOption("2027-01");
  await expect(comparar(page).locator("h4")).toHaveText("Comparar meses · noviembre 2026 a enero 2027");
}

for (const width of [390, 1440]) {
  test(`Comparar meses: tres meses que cruzan el año, paridad, teclado, foco, desplazamiento interno, cifras ocultas y sin escrituras, a ${width} px`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await preparar(page, width);

    // Debajo del seguimiento mensual, con el mes elegido a la derecha y los dos anteriores (orden cronológico, el año en cada cabecera).
    const orden = await panel(page).evaluate((el) => {
      const matriz = el.querySelector("[data-control-matriz]");
      const tabla = el.querySelector("[data-control-meses]");
      return Boolean(matriz.compareDocumentPosition(tabla) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(orden).toBe(true);
    const cabeceras = comparar(page).locator("thead button[data-control-comparar-mes]");
    await expect(cabeceras).toHaveText(["noviembre 2026", "diciembre 2026", "enero 2027"]);
    await expect(comparar(page).locator("thead th[data-elegido] button")).toHaveAttribute("aria-current", "true");
    await expect(comparar(page).locator("caption")).toHaveText("Previsión vigente, real y original de noviembre 2026 a enero 2027");

    // Paridad al céntimo con el bloque de un mes (columna de enero).
    const bloque = (id, k) => panel(page).locator(`[data-control-ref="${id}"] [data-control-ref-valor="${k}"]`);
    for (const [fila, id, k] of [["resultado-original", "original", "resultado"], ["maximo-original", "original", "maximo"], ["minimo-original", "original", "minimo"],
      ["resultado-vigente", "vigente", "resultado"], ["maximo-vigente", "vigente", "maximo"], ["minimo-vigente", "vigente", "minimo"],
      ["resultado-real", "real", "resultado"], ["resultado-desviacion", "desviacion", "resultado"], ["maximo-desviacion", "desviacion", "maximo"], ["minimo-desviacion", "desviacion", "minimo"]]) {
      expect(await cifra(celdas(page, fila).nth(2)), fila).toBe(await cifra(bloque(id, k)));
    }
    // Diciembre (en curso) sin referencia; noviembre con su real (110,25 €), con el signo del gasto una sola vez.
    await expect(celdas(page, "resultado-original").nth(1)).toHaveText("—Sin referencia");
    expect(await cifra(celdas(page, "gastos-real").nth(0))).toMatch(/^-\d[\d.]*(,\d+)? €$/);
    await expect(celdas(page, "gastos-real").nth(0)).toContainText("1 de");
    await expect(celdas(page, "resultado-variacion").nth(0)).toHaveText("—sin mes anterior con datos");
    await expect(celdas(page, "resultado-variacion").nth(2)).toContainText("previsión vigente en los dos meses");

    // Letra ≥ 13 px en toda la tabla y dianas ≥ 44 px en las cabeceras.
    const menor = await comparar(page).locator("table").evaluate((el) => Math.min(...[...el.querySelectorAll("*")].map((n) => parseFloat(getComputedStyle(n).fontSize))));
    expect(menor).toBeGreaterThanOrEqual(13);
    for (const caja of await cabeceras.evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height))) expect(Math.round(caja)).toBeGreaterThanOrEqual(44);
    // Desplazamiento DENTRO de la tabla (a 390, la tabla es más ancha que su caja) y la página no desborda; la primera columna queda fija.
    const caja = comparar(page).locator(".control-meses-scroll");
    const medidas = await caja.evaluate((el) => ({ scroll: el.scrollWidth, visible: el.clientWidth, overflow: getComputedStyle(el).overflowX }));
    expect(medidas.overflow).toBe("auto");
    if (width === 390) {
      expect(medidas.scroll).toBeGreaterThan(medidas.visible);
      await caja.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      expect(await caja.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      const fija = await comparar(page).locator('tr[data-control-meses-fila="resultado-real"] th').evaluate((th) => ({ pos: getComputedStyle(th).position, left: th.getBoundingClientRect().left - th.closest(".control-meses-scroll").getBoundingClientRect().left }));
      expect(fija.pos).toBe("sticky");
      expect(Math.abs(fija.left)).toBeLessThanOrEqual(2);
      await caja.evaluate((el) => { el.scrollLeft = 0; });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // Nada se escribe al comparar ni al cambiar de mes desde las cabeceras. La foto «antes» espera a que el arranque y preparar() terminen de
    // guardar (el libro canónico se reescribe con un temporizador; helpers/escrituras-almacenamiento.cjs): sin eso, con red lenta, una
    // reescritura tardía del libro caía después de la foto. La comparación es íntegra (todas las claves, generatedAt incluido) y, además, se
    // registra cada escritura desde la primera interacción: una reescritura con el mismo valor no cambia la foto, pero también falla.
    const foto = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
    await esperarLibroEstable(page);
    const antes = await foto();
    const marca = await marcaEscrituras(page);

    // Teclado: Tab desde el selector hasta la cabecera de diciembre; Intro cambia el mes y el foco va al resumen del bloque de un mes.
    await panel(page).locator("select[data-control-mes]").focus();
    for (let i = 0; i < 80; i += 1) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => document.activeElement?.dataset?.controlCompararMes === "2026-12")) break;
    }
    expect(await page.evaluate(() => document.activeElement?.dataset?.controlCompararMes)).toBe("2026-12");
    await page.keyboard.press("Enter");
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2026-12");
    await expect(page.locator("#controlRefTitulo")).toBeFocused();
    await expect(page.locator("#controlRefTitulo")).toContainText("diciembre 2026");
    await expect(page.locator("#controlEstado")).toHaveText("Mostrando diciembre 2026.");
    await expect(comparar(page).locator("thead button[data-control-comparar-mes]")).toHaveText(["octubre 2026", "noviembre 2026", "diciembre 2026"]);
    // Con el ratón, de vuelta a enero desde la tabla repintada… y otra vez desde el selector: la tabla sigue al selector.
    await panel(page).locator("select[data-control-mes]").selectOption("2027-01");
    await expect(comparar(page).locator("thead th[data-elegido] button")).toHaveText("enero 2027");
    await comparar(page).locator('button[data-control-comparar-mes="2026-11"]').click();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2026-11");
    await expect(page.locator("#controlRefTitulo")).toBeFocused();
    const escritas = await escriturasDesde(page, marca);
    expect(escritas, `Escrituras desde la primera interacción: ${describirEscrituras(escritas)}`).toEqual([]);
    expect(await foto(), `La foto cambió; escrituras desde la primera interacción: ${describirEscrituras(escritas)}`).toBe(antes);

    // Cifras ocultas: ningún importe en la tabla.
    await panel(page).locator("select[data-control-mes]").selectOption("2027-01");
    await page.locator("#ocultarCifrasToggle").click();
    await expect(comparar(page)).not.toContainText(/\d\s?€/);
    await expect(celdas(page, "resultado-vigente").nth(2)).toContainText("••• €");
    await page.locator("#ocultarCifrasToggle").click();
    await expect(celdas(page, "resultado-vigente").nth(2)).not.toContainText("•••");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errores).toEqual([]);
  });

  test(`Comparar meses sin violaciones de axe a ${width} px`, async ({ page }) => {
    test.setTimeout(120000);
    await preparar(page, width);
    const con = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(con.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    // Con una columna «Sin datos» (el primer mes del plan elegido): la tabla sigue siendo válida.
    const primero = await panel(page).locator("select[data-control-mes] option").first().getAttribute("value");
    await panel(page).locator("select[data-control-mes]").selectOption(primero);
    await expect(comparar(page).locator("thead th[data-sin-datos]")).toHaveCount(2);
    await expect(comparar(page).locator("thead th[data-sin-datos]").first()).toContainText("Sin datos");
    const sin = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(sin.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}

// El registro de escrituras ve lo que la foto no ve: una reescritura con el mismo valor (byte a byte) deja la foto igual, pero cuenta como escritura y
// hace fallar «sin escrituras». Aquí se provoca a mano, sobre el libro canónico y sin pasar por la app (localStorage directo: no programa nada más).
test("Comparar meses: el registro detecta una reescritura idéntica que la foto no ve", async ({ page }) => {
  test.setTimeout(120000);
  await preparar(page, 1440);
  const foto = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  await esperarLibroEstable(page);
  const antes = await foto();
  const marca = await marcaEscrituras(page);
  await page.evaluate(() => { const k = storageKey("canonicalLedgerV1"); localStorage.setItem(k, localStorage.getItem(k)); });
  expect(await foto()).toBe(antes);
  const escritas = await escriturasDesde(page, marca);
  expect(escritas.map(({ op, clave, identica, reason }) => ({ op, clave, identica, reason }))).toEqual([
    { op: "set", clave: await page.evaluate(() => storageKey("canonicalLedgerV1")), identica: true, reason: expect.any(String) },
  ]);
  expect(describirEscrituras(escritas)).toMatch(/^set canonicalLedgerV1\S* \(reason: [\w-]+\) \[idéntica\] @\d+ ms$/);
});

// ---- §10 · Ampliación: ventana de 3, 6 o 12 meses y año anterior/siguiente (propuesta de Claude aprobada por Codex, 20/12) -----------------------------
const ventanaBtn = (page, n) => comparar(page).locator(`[data-control-meses-ventana="${n}"]`);
const anioBtn = (page, dir) => comparar(page).locator(`[data-control-meses-anio="${dir}"]`);
const claves = (page) => comparar(page).locator("thead th[data-control-meses-col]").evaluateAll((ths) => ths.map((th) => th.dataset.controlMesesCol));
const foco = (page) => page.evaluate(() => {
  const el = document.activeElement;
  return el && el !== document.body ? el.dataset.controlMesesVentana || el.dataset.controlMesesAnio || (el.hasAttribute("data-control-meses-detalle") ? "detalle" : el.id || el.tagName) : "body";
});
/** El mes elegido visible dentro de la caja desplazable (sin quedar bajo la primera columna fija ni fuera por la derecha). */
const elegidoVisible = (page) => comparar(page).locator(".control-meses-scroll").evaluate((caja) => {
  const th = caja.querySelector("th[data-elegido]").getBoundingClientRect();
  const c = caja.getBoundingClientRect();
  const fija = caja.querySelector("thead th:first-child").getBoundingClientRect();
  return th.right <= c.right + 1 && th.left >= fija.right - 1;
});

for (const width of [390, 1440]) {
  test(`Comparar meses §10: ventana 6 y 12, «Ver detalle», año anterior y siguiente con teclado, foco, límites, URL, recarga, Plan y vuelta, a ${width} px`, async ({ page }) => {
    test.setTimeout(240000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
    await preparar(page, width);
    const foto = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
    // La foto de partida, cuando la app ha terminado de guardar lo que preparar() cambió (el libro y el motor se guardan con retardo): 1 s
    // seguido sin ninguna escritura, con límite y diagnóstico (helpers/escrituras-almacenamiento.cjs). Desde aquí se registra cada escritura.
    await esperarLibroEstable(page);
    const antes = await foto();
    const marca = await marcaEscrituras(page);

    // Por defecto, 3; el conmutador es un grupo con nombre y tres botones con aria-pressed.
    await expect(comparar(page).locator('[role="group"][aria-labelledby="controlMesesVentanaTitulo"] button')).toHaveText(["3 meses", "6 meses", "12 meses"]);
    await expect(ventanaBtn(page, 3)).toHaveAttribute("aria-pressed", "true");
    expect(await claves(page)).toEqual(["2026-11", "2026-12", "2027-01"]);

    // Teclado: Tab desde el selector hasta «6 meses» e Intro. Seis columnas terminando en enero, el foco sigue en el botón y la URL lleva mes y ventana.
    await panel(page).locator("select[data-control-mes]").focus();
    for (let i = 0; i < 80 && (await foco(page)) !== "6"; i += 1) await page.keyboard.press("Tab");
    expect(await foco(page)).toBe("6");
    await page.keyboard.press("Enter");
    await expect(ventanaBtn(page, 6)).toHaveAttribute("aria-pressed", "true");
    await expect(ventanaBtn(page, 3)).toHaveAttribute("aria-pressed", "false");
    expect(await claves(page)).toEqual(["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"]);
    expect(await foco(page)).toBe("6");
    await expect(page.locator("#controlEstado")).toHaveText("Comparando 6 meses: de agosto 2026 a enero 2027.");
    expect(await page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&ventana=6");
    await expect(comparar(page).locator("[data-control-meses-intervalo]")).toContainText("De agosto 2026 a enero 2027 · 6 meses");
    expect(await elegidoVisible(page)).toBe(true);
    await expect(comparar(page).locator("tbody[hidden]")).toHaveCount(0);

    // 12 meses con el ratón: solo las filas del resultado; «Ver detalle» (teclado) enseña las 17 sin mover el foco.
    await ventanaBtn(page, 12).click();
    expect((await claves(page)).length).toBe(12);
    expect((await claves(page))[0]).toBe("2026-02");
    expect(await elegidoVisible(page)).toBe(true);
    await expect(comparar(page).locator("tbody[hidden]")).toHaveCount(4);
    await expect(comparar(page).locator('tbody[data-control-meses-grupo="Resultado"] tr')).toHaveCount(5);
    for (const fila of ["resultado-vigente", "resultado-real", "resultado-original", "resultado-desviacion", "resultado-variacion"]) await expect(comparar(page).locator(`tr[data-control-meses-fila="${fila}"]`)).toBeVisible();
    await expect(comparar(page).locator('tr[data-control-meses-fila="ingresos-vigente"]')).toBeHidden();
    const detalle = comparar(page).locator("[data-control-meses-detalle]");
    await expect(detalle).toHaveAttribute("aria-expanded", "false");
    await detalle.focus();
    await page.keyboard.press("Enter");
    await expect(detalle).toHaveAttribute("aria-expanded", "true");
    await expect(comparar(page).locator("tbody[hidden]")).toHaveCount(0);
    expect(await foco(page)).toBe("detalle");
    // Doce columnas: se desplazan DENTRO de la caja; la página no desborda; letra ≥ 13 px y dianas ≥ 44 px.
    const caja = comparar(page).locator(".control-meses-scroll");
    expect(await caja.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const menor = await comparar(page).evaluate((el) => Math.min(...[...el.querySelectorAll("table *, .control-meses-herramientas *")].filter((n) => n.getClientRects().length).map((n) => parseFloat(getComputedStyle(n).fontSize))));
    expect(menor).toBeGreaterThanOrEqual(13);
    for (const alto of await comparar(page).locator(".control-meses-herramientas button").evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height))) expect(Math.round(alto)).toBeGreaterThanOrEqual(44);

    // Año siguiente con el teclado: +12, la ventana y la expansión se conservan, las dos tablas se repintan, el foco sigue en el botón y se anuncia.
    // (La demo tiene plan de julio de 2026 en adelante: enero de 2026 no existe, así que desde enero de 2027 «Año anterior» empieza desactivado.)
    await expect(anioBtn(page, "-1")).toBeDisabled();
    await expect(comparar(page).locator('[data-control-meses-motivo="-1"]')).toHaveText("No hay plan para enero 2026");
    await expect(anioBtn(page, "-1")).toHaveAttribute("aria-describedby", "controlMesesMotivo-1");
    await anioBtn(page, "1").focus();
    await page.keyboard.press("Enter");
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2028-01");
    await expect(page.locator("#controlRefTitulo")).toContainText("enero 2028");
    expect(await claves(page)).toEqual(["2027-02", "2027-03", "2027-04", "2027-05", "2027-06", "2027-07", "2027-08", "2027-09", "2027-10", "2027-11", "2027-12", "2028-01"]);
    await expect(comparar(page).locator("[data-control-meses-detalle]")).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#controlEstado")).toContainText("Mostrando enero 2028.");
    expect(await page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2028-01&ventana=12");
    expect(await elegidoVisible(page)).toBe(true);
    // Año anterior (teclado) vuelve a enero de 2027; allí el botón pulsado se desactiva: el foco pasa a «Año siguiente» y se anuncia el límite.
    await anioBtn(page, "-1").focus();
    await page.keyboard.press("Enter");
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2027-01");
    await expect(anioBtn(page, "-1")).toBeDisabled();
    expect(await foco(page)).toBe("1");
    await expect(page.locator("#controlEstado")).toHaveText("Mostrando enero 2027. Límite: no hay plan para enero 2026.");
    expect((await claves(page))[0]).toBe("2026-02");
    await expect(comparar(page).locator('thead th[data-sin-datos]')).toHaveCount(5); // febrero a junio de 2026, antes del plan: «Sin datos»

    // El otro extremo: año siguiente hasta el límite.
    for (let i = 0; i < 12 && !(await anioBtn(page, "1").isDisabled()); i += 1) {
      await anioBtn(page, "1").click();
      await expect(page.locator("#controlEstado")).toContainText("Mostrando");
    }
    await expect(anioBtn(page, "1")).toBeDisabled();
    await expect(comparar(page).locator('[data-control-meses-motivo="1"]')).toHaveText(/^No hay plan para \S+ \d{4}$/);
    expect(["-1", "controlRefTitulo"]).toContain(await foco(page));
    await expect(page.locator("#controlEstado")).toContainText("Límite: no hay plan para");

    // De vuelta a enero de 2027 (selector) y recargar: el mes y la ventana siguen.
    await panel(page).locator("select[data-control-mes]").selectOption("2027-01");
    expect(await page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&ventana=12");
    // Ventanas, detalle y años sin escribir nada: el almacenamiento, idéntico (la recarga y Plan regeneran el motor por su cuenta; por eso se mide aquí),
    // y ninguna escritura registrada, tampoco una que repita el mismo valor.
    const escritas = await escriturasDesde(page, marca);
    expect(escritas, `Escrituras desde la primera interacción: ${describirEscrituras(escritas)}`).toEqual([]);
    expect(await foto(), `La foto cambió; escrituras desde la primera interacción: ${describirEscrituras(escritas)}`).toBe(antes);
    await page.reload();
    await expect(panel(page).locator("select[data-control-mes]")).toHaveValue("2027-01");
    await expect(ventanaBtn(page, 12)).toHaveAttribute("aria-pressed", "true");
    expect((await claves(page)).length).toBe(12);
    expect(await elegidoVisible(page)).toBe(true);

    // A Plan · Mes y vuelta: la URL de Plan lleva la ventana y «Volver» la recupera; Atrás y Adelante repintan con su mes y ventana.
    await panel(page).locator("[data-control-editar]").click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#plan?desde=control-cuentas&mes=2027-01&ventana=12");
    await page.locator("[data-control-volver]").click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&ventana=12");
    await expect(ventanaBtn(page, 12)).toHaveAttribute("aria-pressed", "true");
    await ventanaBtn(page, 6).click();
    expect((await claves(page)).length).toBe(6);
    await page.goBack();
    await expect.poll(() => page.evaluate(() => location.hash)).toContain("#plan?desde=control-cuentas");
    await page.goForward();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#control-cuentas?mes=2027-01&ventana=6");
    await expect(ventanaBtn(page, 6)).toHaveAttribute("aria-pressed", "true");
    expect((await claves(page)).length).toBe(6);

    // Cifras ocultas con 12 meses y el detalle abierto: ningún importe.
    await ventanaBtn(page, 12).click();
    if ((await comparar(page).locator("[data-control-meses-detalle]").getAttribute("aria-expanded")) !== "true") await comparar(page).locator("[data-control-meses-detalle]").click();
    await page.locator("#ocultarCifrasToggle").click();
    await expect(comparar(page)).not.toContainText(/\d\s?€/);
    await page.locator("#ocultarCifrasToggle").click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // Tampoco tras recargar e ir a Plan: la ventana vive en la URL y el historial, nunca en el almacenamiento.
    expect(await page.evaluate(() => Object.entries(localStorage).filter(([k, v]) => /ventana|controlDetalle|controlMes/i.test(k + v)).map(([k]) => k))).toEqual([]);
    expect(errores).toEqual([]);
  });

  test(`Comparar meses §10: ventana inválida en la URL → 3, y axe con 12 meses y un botón de año desactivado, a ${width} px`, async ({ page }) => {
    test.setTimeout(150000);
    await preparar(page, width);
    await page.evaluate(() => { location.hash = "#control-cuentas?mes=2027-01&ventana=7"; });
    await expect(ventanaBtn(page, 3)).toHaveAttribute("aria-pressed", "true");
    expect((await claves(page)).length).toBe(3);
    await ventanaBtn(page, 12).click();
    for (let i = 0; i < 12 && !(await anioBtn(page, "1").isDisabled()); i += 1) await anioBtn(page, "1").click();
    await expect(anioBtn(page, "1")).toBeDisabled();
    const plegado = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(plegado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await comparar(page).locator("[data-control-meses-detalle]").click();
    const abierto = await new AxeBuilder({ page }).include("#control-cuentas").analyze();
    expect(abierto.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}
