const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// PV-1 (24/12/2026) · Acciones de un movimiento de la Agenda, juntas: mover fecha, cambiar importe «solo esta vez» (views/agenda-hoja.js) y registrar.
// Datos FICTICIOS: un pago de 90 € y un cobro de 500 € en diciembre y enero, y un pago homónimo de otra serie. Reloj: 3/12/2026.
const PAGO = "expense|hoja-pago|2026-12";
const COBRO = "income|hoja-cobro|2026-12";
const foto = (locator, nombre) => (process.env.FOTOS ? locator.screenshot({ path: `${process.env.FOTOS}/${nombre}-${process.env.ANCHO || 390}.png` }) : null);

async function abrirAgenda(page) {
  await page.waitForFunction(() => typeof saveCustomPlanningRows === "function" && typeof monthByKey === "function" && monthByKey("2027-01"));
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
}

async function preparar(page) {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.install({ time: new Date(2026, 11, 3, 9, 0, 0) });
  await page.goto("/index.html?tema=tabler&v3=1&agenda=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await abrirAgenda(page);
  await page.evaluate(() => {
    const fila = (id, kind, label, monthKey, plannedValue) => customPlanningRows.push({ id, custom: true, kind, sectionName: kind === "income" ? "Ingresos" : "Gastos fijos", label, monthKey, plannedValue });
    for (const mes of ["2026-12", "2027-01"]) { fila("hoja-pago", "expense", "Pago ejemplo", mes, 90); fila("hoja-cobro", "income", "Cobro ejemplo", mes, 500); }
    fila("hoja-homonima", "expense", "Pago ejemplo", "2026-12", 90);
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
  });
  return errores;
}

const leer = (page) => page.evaluate(() => {
  const cierre = (d) => Math.round(canonicalDailyEngineRuns.active.rows.find((r) => r.date === d).total * 100);
  const items = previsionV2AgendaDatos().datos.items.filter((i) => /\|hoja-/.test(i.serie)).map((i) => `${i.serie} ${i.mes} ${i.date} ${i.amount}`).sort();
  return { items, dic: cierre("2026-12-31"), ene: cierre("2027-01-31"), valido: canonicalDailyEngineRuns.active.invariants.valid };
});
const guardado = (page) => page.evaluate(() => JSON.stringify([seriesOverrides, expenseActuals, incomeActuals, previsionV2LibroLeer(), storageGet(storageKey("ocurrencia-fechas"), "")]));
const deshacer = (page) => page.evaluate(() => handleUndoToastClick());

async function abrir(page, clave, selector) {
  const id = await page.evaluate((c) => previsionV2AgendaDatos().datos.items.find((i) => `${i.serie}|${i.mes}` === c).id, clave);
  const linea = page.locator(`[data-prevision-v2-agenda-item="${id}"]`);
  if (await linea.getAttribute("aria-expanded") !== "true") await linea.click();
  const hoja = page.locator("[data-agenda-hoja]:visible");
  const caja = hoja.locator(selector);
  if (await caja.getAttribute("open") === null) await caja.locator("summary").click();
  return caja;
}
const importe = (page, clave) => abrir(page, clave, `[data-importe="${clave}"]`);
const campo = (caja) => caja.locator("[data-registrar-importe]");
const accion = (caja, nombre) => caja.locator(`[data-importe-accion="${nombre}"]`);

test("cambiar el importe solo esta vez: enseña el efecto antes, mueve la previsión justo eso, sobrevive a recargar y se deshace", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(75000);
  const errores = await preparar(page);
  const inicio = await leer(page);
  const bruto = await guardado(page);
  for (const [clave, texto, delta] of [[PAGO, "120,50", -3050], [COBRO, "450", -5000]]) {
    const caja = await importe(page, clave);
    await campo(caja).fill(texto);
    await campo(caja).press("Enter");
    const resumen = caja.locator("[data-importe-resumen]");
    await expect(resumen).toBeFocused();
    await expect(resumen).toContainText(clave === PAGO ? /pasa de 90\s€ a 120,50\s€, solo en diciembre de 2026/ : /pasa de 500\s€ a 450\s€/);
    await expect(resumen).toContainText("Punto más bajo");
    expect(await guardado(page), "ver no escribe").toBe(bruto);
    if (clave === PAGO) await foto(page.locator("[data-agenda-hoja]:visible"), "2-importe");
    await accion(caja, "aplicar").click();
    const d = await leer(page);
    expect([d.dic - inicio.dic, d.ene - inicio.ene, d.valido]).toEqual([delta, delta, true]);
    const otras = (l) => l.filter((x) => !x.startsWith(clave.replace("|2026-12", " 2026-12")));
    expect(otras(d.items), "enero y la homónima, intactos").toEqual(otras(inicio.items));
    await deshacer(page);
    expect(await guardado(page)).toBe(bruto);
    expect(await leer(page)).toEqual(inicio);
  }
  const caja = await importe(page, PAGO);
  await campo(caja).fill("120,50");
  await accion(caja, "ver").click();
  await accion(caja, "aplicar").click();
  const cambiado = await leer(page);
  await page.reload();
  await abrirAgenda(page);
  expect(await leer(page)).toEqual(cambiado);
  expect(errores).toEqual([]);
});

test("un segundo cambio sustituye al primero; se vuelve al plan desde la misma línea o desde «Ajustes hechos»", async ({ page }) => {
  test.setTimeout(75000);
  await preparar(page);
  const inicio = await leer(page);
  const poner = async (texto) => {
    const caja = await importe(page, PAGO);
    await campo(caja).fill(texto);
    await accion(caja, "ver").click();
    await accion(caja, "aplicar").click();
  };
  await poner("120");
  await poner("150");
  expect(await page.evaluate(() => previsionV2LibroLeer().map((e) => [e.antes, e.delta, e.ocurrencia]))).toEqual([[90, 60, "expense|hoja-pago|2026-12"]]);
  let caja = await importe(page, PAGO);
  await expect(caja).toContainText(/Antes de cambiarlo aquí eran 90\s€/);
  await foto(page.locator("[data-agenda-hoja]:visible"), "3-cambiado");
  await caja.locator("[data-importe-volver]").click();
  expect(await leer(page)).toEqual(inicio);
  expect(await page.evaluate(() => previsionV2LibroLeer().length)).toBe(0);
  await deshacer(page);
  expect((await leer(page)).dic - inicio.dic, "deshacer la vuelta").toBe(-6000);
  // También desde la lista de cambios activos, tras recargar.
  await page.reload();
  await abrirAgenda(page);
  const libro = page.locator("[data-importe-libro]");
  await expect(libro.locator("summary")).toHaveText("Cambios de importe activos (1)");
  await libro.locator("summary").click();
  await expect(libro).toContainText(/Pago ejemplo · diciembre de 2026: 150\s€/);
  await libro.locator("[data-importe-volver]").click();
  expect(await leer(page)).toEqual(inicio);
  await expect(libro).toHaveCount(0);
  // Es la misma entrada de «Ajustes hechos»: deshacerla allí también vale.
  await poner("120");
  expect(await page.evaluate(() => previsionV2LibroHtml())).toContain("solo en dic 2026");
  await page.evaluate(() => previsionV2LibroDeshacer(previsionV2LibroLeer().at(-1).id));
  expect(await leer(page)).toEqual(inicio);
  await poner("120");
  await poner("90");
  expect(await page.evaluate(() => previsionV2LibroLeer().filter((e) => !e.deshecho).length), "poner el del plan es volver").toBe(0);
  caja = await importe(page, PAGO);
  await expect(caja.locator("[data-importe-volver]")).toHaveCount(0);
});

test("nada se escribe con un importe inválido, al cancelar, con las cifras ocultas, desde el Laboratorio ni si el pago cambia mientras tanto", async ({ page }) => {
  test.setTimeout(75000);
  await preparar(page);
  const bruto = await guardado(page);
  const caja = await importe(page, PAGO);
  const error = caja.locator("[data-registrar-error]");
  for (const [texto, dice] of [["", "Escribe el importe."], ["-5", "no puede ser negativo"], ["12,345", "dos decimales"], ["abc", "No es un importe"], ["90", "ya tiene el plan"], ["0", "Si no se va a cargar, dilo en «Registrar pago»"]]) {
    await campo(caja).fill(texto);
    await accion(caja, "ver").click();
    await expect(error).toContainText(dice);
    await expect(campo(caja)).toBeFocused();
    await expect(accion(caja, "aplicar")).toHaveCount(0);
  }
  await campo(caja).fill("120");
  await accion(caja, "ver").click();
  await campo(caja).fill("130");
  await expect(accion(caja, "aplicar"), "editar invalida lo visto").toHaveCount(0);
  await campo(caja).press("Escape");
  await expect(caja.locator("summary")).toBeFocused();
  await caja.locator("summary").click();
  await expect(campo(caja)).toHaveValue("");
  await campo(caja).fill("120");
  await accion(caja, "ver").click();
  await page.evaluate(() => { window.__guardia = laboratorioWriteGuard; laboratorioWriteGuard = () => true; });
  await accion(caja, "aplicar").click();
  expect(await guardado(page), "Laboratorio").toBe(bruto);
  await page.evaluate(() => { laboratorioWriteGuard = window.__guardia; window.__ojo = FinanceOcultarCifras.activo; FinanceOcultarCifras.activo = () => true; });
  await accion(caja, "aplicar").click();
  await expect(caja.locator("[data-importe-aviso]")).toContainText("cifras están ocultas");
  await page.evaluate(() => { FinanceOcultarCifras.activo = window.__ojo; });
  await accion(caja, "ver").click();
  await page.evaluate(() => { expenseActuals["hoja-pago|2026-12"] = 95; });
  await accion(caja, "aplicar").click();
  await expect(caja.locator("[data-importe-aviso]")).toContainText("no se ha guardado nada");
  expect(await page.evaluate(() => Object.keys(seriesOverrides).filter((k) => k.includes("hoja-pago")).length)).toBe(0);
});

test("si deja la previsión bajo el suelo hay que confirmarlo dos veces", { tag: "@safari" }, async ({ page }) => {
  await preparar(page);
  await page.evaluate(() => {
    const filas = canonicalDailyEngineRuns.active.rows.filter((r) => r.date <= "2027-12-02");
    state.liquidityFloor = Math.floor(Math.min(...filas.map((r) => r.total))) - 5;
  });
  const bruto = await guardado(page);
  const caja = await importe(page, PAGO);
  await campo(caja).fill("400");
  await accion(caja, "ver").click();
  await expect(caja).toContainText("baja de vuestro suelo");
  await accion(caja, "aplicar").click();
  expect(await guardado(page)).toBe(bruto);
  await expect(accion(caja, "aplicar")).toHaveText("Sí, aplicar aunque baje del suelo");
  await accion(caja, "aplicar").click();
  expect(await guardado(page)).not.toBe(bruto);
});

test("mover la fecha dice cómo queda el punto más bajo y se vuelve atrás en la misma línea", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(90000);
  await preparar(page);
  const inicio = await leer(page);
  const FECHA = `[data-serie-fecha="expense|hoja-pago"]`;
  let caja = await abrir(page, PAGO, FECHA);
  await caja.locator("input").fill("2026-12-28");
  await caja.getByRole("button", { name: "Revisar cambio" }).click();
  await expect(caja.locator('[role="status"]')).toContainText(/punto más bajo previsto/i);
  await foto(page.locator("[data-agenda-hoja]:visible"), "4-fecha");
  await caja.getByRole("button", { name: "Confirmar cambio" }).click();
  expect((await leer(page)).items).toContain("expense|hoja-pago 2026-12 2026-12-28 90");
  caja = await abrir(page, PAGO, FECHA);
  await caja.getByRole("button", { name: "Volver a la fecha del plan" }).click();
  expect(await leer(page)).toEqual(inicio);

  // Llegará tarde: hasta el 10 del mes siguiente, contando en su mes. El 11, no.
  caja = await abrir(page, PAGO, FECHA);
  await caja.locator("input").fill("2027-01-11");
  await caja.getByRole("button", { name: "Revisar cambio" }).click();
  await expect(caja.locator('[role="status"]')).toContainText("Como mucho, el 10 ene");
  await caja.locator("input").fill("2027-01-10");
  await caja.getByRole("button", { name: "Revisar cambio" }).click();
  await expect(caja.locator('[role="status"]')).toContainText("Sigue contando en diciembre de 2026");
  await caja.getByRole("button", { name: "Confirmar cambio" }).click();
  const tarde = await leer(page);
  expect(tarde.items.filter((x) => x.startsWith("expense|hoja-pago "))).toEqual(["expense|hoja-pago 2026-12 2027-01-10 90", inicio.items.find((x) => x.startsWith("expense|hoja-pago 2027-01"))]);
  expect([tarde.dic - inicio.dic, tarde.ene - inicio.ene, tarde.valido], "sale de diciembre y vuelve en enero, sin contarse dos veces").toEqual([9000, 0, true]);
  await page.reload();
  await abrirAgenda(page);
  expect(await leer(page)).toEqual(tarde);
  caja = await abrir(page, PAGO, FECHA);
  await expect(caja.locator("input")).toHaveValue("2027-01-10");
  await caja.getByRole("button", { name: "Volver a la fecha del plan" }).click();
  expect(await leer(page)).toEqual(inicio);
});

// Hallazgos de la revisión independiente del 24/12.
test("con «Ajustar» sobre el mismo mes, deshacer los dos en cualquier orden devuelve el plan original", async ({ page }) => {
  test.setTimeout(75000);
  await preparar(page);
  const inicio = await leer(page);
  const ajustar = () => page.evaluate(() => {
    const cambios = previsionV2AjusteCambios({ key: "expense|hoja-pago", kind: "expense", delta: 10, alcance: "3" }, "2026-12");
    cambios.forEach((c) => { seriesOverrides[c.key] = { ...(c.previo || {}), planned: c.despues }; });
    previsionV2LibroGuardar([...previsionV2LibroLeer(), { id: "aj1", fecha: "2026-12-03", label: "Pago ejemplo", delta: 10, desde: cambios[0].month, hasta: cambios.at(-1).month, cambios: cambios.map((c) => ({ key: c.key, previo: c.previo, despues: seriesOverrides[c.key] })) }]);
    saveSeriesOverrides(); refreshAllSectionsAfterDataChange();
    return cambios.length;
  });
  const poner = async () => {
    const caja = await importe(page, PAGO);
    await campo(caja).fill("150");
    await accion(caja, "ver").click();
    await accion(caja, "aplicar").click();
  };
  expect(await ajustar()).toBe(2);
  await poner();
  await page.evaluate(() => previsionV2LibroDeshacer("aj1"));
  let caja = await importe(page, PAGO);
  await expect(caja.locator("[data-importe-volver]")).toHaveText(/Volver a 90\s€/);
  await caja.locator("[data-importe-volver]").click();
  expect(await leer(page)).toEqual(inicio);
  expect(await page.evaluate(() => Object.keys(seriesOverrides).filter((k) => k.includes("hoja-pago")))).toEqual([]);

  await page.evaluate(() => previsionV2LibroGuardar([]));
  await poner();
  await ajustar();
  await page.evaluate(() => previsionV2LibroDeshacer(previsionV2LibroLeer().find((e) => e.ocurrencia).id));
  expect((await leer(page)).dic - inicio.dic, "sigue el ajuste de encima").toBe(-7000);
  await page.evaluate(() => previsionV2LibroDeshacer("aj1"));
  expect(await leer(page)).toEqual(inicio);

  // Importes que coinciden (100, 110, 100, 110): se deshacen por el medio y aun así se vuelve al original. El mes firmado no se toca; la última no se poda.
  const r = await page.evaluate(() => {
    const key = "expense|hoja-pago|2026-12";
    const capa = (id, antes, valor, extra) => ({ id, label: id, delta: 1, desde: "2026-12", hasta: "2026-12", cambios: [{ key, previo: antes ? { planned: antes } : undefined, despues: { planned: valor } }], ...extra });
    previsionV2LibroGuardar([capa("a", 0, 100), capa("b", 100, 110), capa("c", 110, 100), capa("d", 100, 110)]);
    seriesOverrides[key] = { planned: 110 };
    ["b", "d", "c", "a"].forEach((id) => previsionV2LibroDeshacer(id));
    const queda = seriesOverrides[key] || null;
    const firmado = isSignedClosedMonthKey;
    isSignedClosedMonthKey = () => true;
    previsionV2LibroGuardar([capa("f", 0, 100, { ocurrencia: "expense|hoja-pago|2026-12" })]);
    seriesOverrides[key] = { planned: 100 };
    const enFirmado = [previsionV2LibroDeshacer("f"), seriesOverrides[key].planned];
    isSignedClosedMonthKey = firmado;
    enFirmado.push(previsionV2LibroDeshacer("f").restaurados); // mes reabierto: sigue pudiéndose deshacer
    previsionV2LibroGuardar([...Array.from({ length: 30 }, (_, i) => capa(`v${i}`, 0, 1)), capa("ultima", 0, 1, { hasta: "2026-11" })]);
    return [queda, enFirmado, previsionV2LibroLeer().at(-1).id];
  });
  expect(r).toEqual([null, [{ restaurados: 0, omitidos: 1, cerrado: true }, 100, 1], "ultima"]);
});

test("un importe que no cambiaría nada se dice y no se aplica; con un real guardado no se ofrece; el libro no pierde un ajuste vigente", async ({ page }) => {
  test.setTimeout(75000);
  await preparar(page);
  const bruto = await guardado(page);
  await page.evaluate(() => { window.__devengo = cardAccruedForRow; cardAccruedForRow = (row, month) => (row.id === "hoja-pago" && month.key === "2026-12" ? 200 : window.__devengo(row, month)); refreshAllSectionsAfterDataChange(); });
  let caja = await importe(page, PAGO);
  await campo(caja).fill("120");
  await accion(caja, "ver").click();
  await expect(caja.locator("[data-registrar-error]")).toContainText(/No cambiaría nada: la previsión seguiría contando 200\s€/);
  await expect(accion(caja, "aplicar")).toHaveCount(0);
  await campo(caja).fill("250");
  await accion(caja, "ver").click();
  await expect(accion(caja, "aplicar"), "por encima de lo anotado sí cuenta").toBeVisible();
  expect(await guardado(page)).toBe(bruto);
  const quedan = await page.evaluate(() => {
    cardAccruedForRow = window.__devengo;
    const e = (id, extra) => ({ id, label: id, delta: 1, desde: "2026-12", hasta: "2027-11", cambios: [], ...extra });
    previsionV2LibroGuardar([e("grande"), e("pasado", { hasta: "2026-10" }), e("hecho", { deshecho: "2026-12-01" }), ...Array.from({ length: 30 }, (_, i) => e(`n${i}`))]);
    const ids = previsionV2LibroLeer().map((x) => x.id);
    previsionV2LibroGuardar([]);
    seriesOverrides["expense|hoja-pago|2026-12"] = { actual: 95 };
    saveSeriesOverrides(); refreshAllSectionsAfterDataChange();
    return [ids.length, ids[0], ids.includes("pasado"), ids.includes("hecho"), Boolean(actualAwareInfo(rowForSeriesKey("expense|hoja-pago"), monthByKey("2026-12")).hasActual)];
  });
  expect(quedan).toEqual([31, "grande", false, false, true]);
  await expect(page.locator(`[data-importe="${PAGO}"]`)).toHaveCount(0);
});

test("con los saldos ya en enero: el pago de diciembre movido conserva su importe cambiado, se puede revertir y volver a una fecha pasada pide confirmarlo", async ({ page }) => {
  test.setTimeout(75000);
  await preparar(page);
  let caja = await importe(page, PAGO);
  await campo(caja).fill("150");
  await accion(caja, "ver").click();
  await accion(caja, "aplicar").click();
  caja = await abrir(page, PAGO, "[data-serie-fecha]");
  await caja.locator("input").fill("2027-01-08");
  await caja.getByRole("button", { name: "Revisar cambio" }).click();
  await caja.getByRole("button", { name: "Confirmar cambio" }).click();
  await page.clock.setFixedTime(new Date(2027, 0, 5, 9, 0, 0));
  await page.reload();
  await abrirAgenda(page);
  await page.evaluate(() => { qs("balanceMode").value = "manual"; applyBalanceModeChange(); refreshAllSectionsAfterDataChange(); });
  const propio = () => page.evaluate(() => previsionV2AgendaDatos().datos.items.filter((i) => i.serie === "expense|hoja-pago" && i.mes === "2026-12").map((i) => [i.date, i.amount]));
  expect(await propio()).toEqual([["2027-01-08", 150]]);
  caja = await abrir(page, PAGO, "[data-serie-fecha]");
  await expect(caja.locator("input")).toHaveAttribute("min", "2027-01-06");
  const bruto = await guardado(page);
  await caja.locator('[data-fecha-accion="volver"]').click();
  await expect(caja.locator('[role="status"]')).toContainText("ya ha pasado");
  expect(await guardado(page), "avisa antes de escribir").toBe(bruto);
  await caja.locator('[data-fecha-accion="cancelar"]').click();
  await caja.locator("summary").click();
  await caja.locator('[data-fecha-accion="volver"]').click();
  await expect(caja.locator('[role="status"]'), "tras cancelar, vuelve a avisar").toContainText("ya ha pasado");
  expect(await guardado(page)).toBe(bruto);
  await page.locator("[data-importe-libro] summary").click();
  await page.locator("[data-importe-libro] [data-importe-volver]").click();
  expect(await propio()).toEqual([["2027-01-08", 90]]);
});

test("si la pantalla se rehace mientras se escribe, el foco, lo escrito y el cursor se quedan donde estaban", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(60000);
  const errores = await preparar(page);
  const foco = () => page.evaluate(() => { const el = document.activeElement; return [el.closest("[data-importe]")?.dataset.importe || el.closest("[data-registrar]")?.dataset.registrar || "", el.value, el.selectionStart]; });
  const llegaAlgo = () => page.evaluate(() => refreshAllSectionsAfterDataChange());
  for (const abrirla of [importe, async (p, clave) => { const caja = await abrir(p, clave, `[data-registrar="${clave}"]`); await caja.locator('input[value="llegoOtro"]').check(); return caja; }]) {
    const caja = await abrirla(page, PAGO);
    await campo(caja).fill("1234");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await llegaAlgo();
    expect(await foco()).toEqual([PAGO, "1234", 2]);
    await page.keyboard.type(",");
    expect((await foco())[1], "se sigue escribiendo en el mismo sitio").toBe("12,34");
    // Si estaba leyendo lo revisado, que se borra al rehacer la pantalla, el foco va al botón para volver a verlo.
    const revisar = caja.locator('[data-importe-accion="ver"], [data-registrar-accion="revisar"]');
    await revisar.click();
    await expect(caja.locator(".agenda-registrar-resumen")).toBeFocused();
    await llegaAlgo();
    await expect(revisar).toBeFocused();
    await expect(caja.locator(".agenda-registrar-resumen")).toBeHidden();
    await caja.getByRole("button", { name: "Cancelar" }).click();
  }
  const fecha = await abrir(page, PAGO, "details:has(input[type=date])");
  await fecha.locator("input[type=date]").fill("2026-12-20");
  await llegaAlgo();
  expect(await page.evaluate(() => [document.activeElement.type, document.activeElement.value])).toEqual(["date", "2026-12-20"]);
  const revisarFecha = fecha.locator('[data-fecha-accion="ver"]'); // el mismo botón confirma cuando ya está revisado
  await revisarFecha.click();
  await expect(revisarFecha).toHaveText(/Confirmar/);
  await revisarFecha.focus();
  await llegaAlgo();
  await expect(revisarFecha).toHaveText("Revisar cambio");
  await expect(revisarFecha).toBeFocused();
  // En el buscador, el cursor sigue donde estaba.
  const filtros = page.locator("#planPrevisionV2 [data-agenda-filtros]"); // en el móvil están plegados
  if (!(await filtros.evaluate((d) => d.open))) await filtros.locator("summary").click();
  await page.locator("[data-prevision-v2-agenda-busca]").focus();
  await page.keyboard.type("Pag");
  await llegaAlgo();
  await page.keyboard.type("o ejem");
  await expect(page.locator("[data-prevision-v2-agenda-busca]")).toHaveValue("Pago ejem");
  // «Fijar el día» no conserva lo escrito y «Aplicar» guardaría con datos nuevos: ahí el foco no se devuelve.
  await page.locator('[data-prevision-v2-agenda-dias="30"]').click(); // con 90 días hay dos «Aplicar» iguales
  await abrir(page, PAGO, "details:has(input[type=date])");
  const dia = page.locator("[data-agenda-fijar-dia]:visible").first();
  const desplegar = () => page.locator("[data-agenda-fijar='pedir'] > summary:visible").first().click();
  await desplegar();
  await dia.fill("2");
  await llegaAlgo();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await desplegar();
  await dia.fill("28");
  await page.locator("[data-prevision-v2-agenda-dia-pedir]:visible").first().click();
  const aplicarDia = page.locator("#planPrevisionV2 [data-prevision-v2-dia-aplicar]:visible").first();
  await aplicarDia.focus();
  await llegaAlgo();
  await expect(aplicarDia).toBeVisible();
  await expect(aplicarDia).not.toBeFocused();
  // Fuera de la Previsión no se toca el foco.
  await page.evaluate(() => { document.activeElement.blur(); refreshAllSectionsAfterDataChange(); });
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  expect(errores).toEqual([]);
});

test("en solo lectura desde Laboratorio tampoco se mueve la fecha", async ({ page }) => {
  await preparar(page);
  const bruto = await guardado(page);
  const caja = await abrir(page, PAGO, "[data-serie-fecha]");
  await caja.locator("input").fill("2026-12-28");
  await caja.getByRole("button", { name: "Revisar cambio" }).click();
  await page.evaluate(() => { laboratorioWriteGuard = () => true; });
  await caja.getByRole("button", { name: "Confirmar cambio" }).click();
  await expect(caja.locator('[role="status"]')).toContainText("no se ha guardado nada");
  expect(await guardado(page)).toBe(bruto);
});

test.describe("sin el service worker", () => {
  // En WebKit, con él activo, el fichero llega de su copia y el corte de la prueba no se produce (medido el 27/12/2026): no había nada que reintentar.
  test.use({ serviceWorkers: "block" });
  test("si no se puede descargar, mover y registrar siguen; al repintar se reintenta", { tag: "@safari" }, async ({ page, context }) => {
    await context.route("**/views/agenda-hoja.js*", (route) => route.abort());
    const errores = await preparar(page);
    const caja = await abrir(page, PAGO, "[data-registrar]");
    await expect(caja.getByText("Se pagó el importe previsto")).toBeVisible();
    await expect(page.locator("[data-importe]")).toHaveCount(0);
    await context.unroute("**/views/agenda-hoja.js*");
    await page.locator('[data-prevision-v2-agenda-dias="30"]').click();
    await expect(page.locator("[data-importe]").first()).toBeAttached();
    expect(errores).toEqual([]);
  });
});

for (const ancho of [390, 1440]) {
  test(`a ${ancho} px: una acción abierta a la vez, con teclado, sin desbordar, dianas de 44 px y sin fallos de accesibilidad`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: ancho, height: 844 });
    await preparar(page);
    const fecha = await abrir(page, PAGO, "[data-serie-fecha]");
    await fecha.locator("summary").focus();
    await page.keyboard.press("Enter");
    if (process.env.FOTOS) await page.locator(".prev-v2-agenda-item", { has: page.locator("[data-agenda-hoja]:visible") }).screenshot({ path: `${process.env.FOTOS}/1-hoja-${ancho}.png` });
    await fecha.locator("summary").click();
    const caja = await importe(page, PAGO);
    await expect(fecha).not.toHaveAttribute("open", "");
    await campo(caja).fill("120");
    await campo(caja).press("Enter");
    await page.keyboard.press("Tab");
    const hoja = page.locator("[data-agenda-hoja]:visible");
    const medidas = await hoja.evaluate((el) => ({
      desborda: document.documentElement.scrollWidth > window.innerWidth || el.scrollWidth > el.clientWidth + 1,
      bajas: [...el.querySelectorAll("button, summary, input[type=text]")].filter((n) => n.offsetParent && n.getBoundingClientRect().height < 44).map((n) => n.textContent || n.id),
    }));
    expect(medidas).toEqual({ desborda: false, bajas: [] });
    const { violations } = await new AxeBuilder({ page }).include("[data-agenda-hoja]:not([hidden] *)").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
  });
}
