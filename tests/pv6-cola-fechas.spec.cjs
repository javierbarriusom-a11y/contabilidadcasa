const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// PV-6 (20/12/2026) · «Fechas por confirmar» en Plan › Previsión (plegada y sin dirección especial desde el 25/12): la que más puede mover el punto más bajo primero, con el día
// que proponen los extractos, el efecto en el suelo ANTES de escribir, «Confirmar» con «Deshacer», «Otra fecha» y «Saltar» (sin escribir).
// Datos FICTICIOS: una partida inventada el mes que viene, con un importe grande para que encabece la cola, y reales inventados el día 2.
const HOY = new Date(2026, 11, 16, 12);
const SERIE = "expense|e2e-pv6-matricula";

async function sembrar(page) {
  await page.evaluate((serie) => {
    const fecha = addMonths(new Date(), 1);
    const id = serie.split("|")[1];
    customPlanningRows.push({ id, custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Matrícula ficticia", monthKey: monthKey(fecha), plannedValue: 48000 });
    const hoy = new Date();
    const dia = (meses) => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - meses, 2); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-02`; };
    const original = previsionV2AgendaRealesMapa;
    globalThis.previsionV2AgendaRealesMapa = () => {
      const mapa = original();
      return { get: (clave) => (clave === serie ? [{ date: dia(1), amount: -48000 }, { date: dia(2), amount: -48000 }, { date: dia(3), amount: -48000 }] : mapa.get(clave)) };
    };
    // La partida sintética se guarda YA (como haría el hogar al crearla): si solo vive en memoria, la escritura de cualquier almacén (también la de
    // los días de cargo al confirmar) programa, 900 ms después, el guardado completo del estado (scheduleLocalStoreSync → queueRemoteSave →
    // saveLocalSnapshot), que la escribiría entonces y parecería un cambio de partidas hecho por «Confirmar» (CI de 38a876be).
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    previsionV2Render();
  }, SERIE);
  await estable(page);
}

// La demo trae sus propios pagos estimados: se salta (sin escribir) hasta que la partida ficticia es la de delante. Devuelve cuántas se saltaron.
async function alFrente(page) {
  const c = page.locator("[data-cola-fechas]");
  if (!(await c.evaluate((d) => d.open))) await c.locator(":scope > summary").click(); // plegada desde el 25/12
  await expect(c.locator("[data-cola-fechas-serie]")).toBeVisible({ timeout: 20000 });
  for (let i = 0; i < 40; i += 1) {
    if (await c.locator(`[data-cola-fechas-serie="${SERIE}"]`).count()) return i;
    await c.locator('[data-cola-fechas-accion="saltar"]').click();
  }
  throw new Error("la partida ficticia no aparece en la cola");
}

/** El orden de la cola, en la página: el riesgo no sube de una a la siguiente. */
const ordenada = (page) => page.evaluate(() => {
  const today = isoLocalDate(new Date());
  const rows = canonicalDailyEngineRuns.active.rows;
  const items = FinanceCanonicalOcurrencias.build(rows, { today, dias: 365 }).items;
  const mapa = previsionV2AgendaRealesMapa();
  const m = FinanceColaFechas.construir({ rows, today, items, historial: (s) => mapa.get(s) || [] });
  return m.cola.every((c, i) => i === 0 || m.cola[i - 1].riesgo >= c.riesgo) && m.total > 1;
});

async function abrir(page, url = "/index.html?v3=1#plan", { limpiar = true } = {}) {
  await page.clock.setFixedTime(HOY);
  await page.goto(url);
  if (limpiar) {
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
    await page.reload();
  }
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.locator('[data-plan-tab="agenda"]').click();
}

const almacen = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));

/** Espera a que el almacenamiento deje de cambiar (dos lecturas iguales separadas más que el guardado diferido de 900 ms) y lo devuelve. */
async function estable(page) {
  let previo = await almacen(page);
  for (let i = 0; i < 20; i += 1) {
    await page.waitForTimeout(1500);
    const ahora = await almacen(page);
    if (ahora === previo) return ahora;
    previo = ahora;
  }
  throw new Error("el almacenamiento no se estabiliza");
}

// Claves que cambian con CUALQUIER acción y no son datos del hogar: el contador de uso, la foto de la previsión de «Qué ha cambiado desde tu
// visita» (FX-40), las cachés derivadas del motor (se recalculan desde los datos), la salud local (diagnóstico) y el historial de cambios (el
// registro de lo que se hizo; no es un dato que se cambie). Todo lo demás —partidas, importes, ajustes— tiene que quedar igual.
const NO_SON_DATOS = ["medidor-utilidad", "prevision-v2-fotos", "canonicalDailyEngineV1", "canonicalEngineV1", "finance-e18-local-health", "historial-cambios"];
const esDato = (clave) => !NO_SON_DATOS.some((p) => clave === p || clave.startsWith(`${p}:`) || clave.startsWith(p));
/** Claves de datos que difieren entre dos fotos del almacenamiento (sin el sufijo del libro). */
const datosCambiados = (antes, despues) => JSON.parse(despues).filter(([k, v]) => !JSON.parse(antes).some(([k2, v2]) => k2 === k && v2 === v))
  .map(([k]) => k).filter(esDato).map((k) => k.split(":")[0]);
/** El contenido de las partidas personalizadas (importes incluidos) en una foto del almacenamiento. */
const partidas = (foto) => JSON.parse(foto).find(([k]) => k.split(":")[0] === "customPlanningRows")?.[1] ?? null;
const guardado = (page) => page.evaluate((serie) => loadChargeDays().series[serie] || null, SERIE);
const cola = (page) => page.locator("[data-cola-fechas]");

for (const width of [390, 1440]) {
  test(`PV-6 · la cola: propuesta del historial, simulación sin escribir, confirmar con teclado y deshacer, a ${width} px`, async ({ page }) => {
    test.setTimeout(180000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize({ width, height: width < 861 ? 844 : 900 });
    await abrir(page);
    await sembrar(page);
    const c = cola(page);
    await expect(c).toBeVisible({ timeout: 20000 });
    expect(await ordenada(page), "de más a menos riesgo para el mínimo").toBe(true);
    const saltadas = await alFrente(page);
    const item = c.locator(`[data-cola-fechas-serie="${SERIE}"]`);
    await expect(item.locator(".cola-fechas-pos")).toContainText(new RegExp(`^Fecha ${saltadas + 1} de \\d+`));
    await expect(item).toContainText("Ahora: el día 8");
    await expect(item.locator("[data-cola-fechas-propuesta]")).toHaveAttribute("data-cola-fechas-propuesta", "habitual");
    await expect(item.locator("[data-cola-fechas-propuesta]")).toContainText("Los últimos 3 meses se cargó los días 2, 2 y 2: se propone el día 2.");
    await expect(item.locator("[data-cola-fechas-riesgo]")).toContainText(/se cargara el día 2.*(bajaría unos|no cambiaría)/);

    // La simulación ya está a la vista y no ha escrito nada.
    await expect(item.locator("[data-prevision-vista-previa]")).toBeVisible({ timeout: 20000 });
    const antes = await estable(page);
    expect(await almacen(page), "ver el efecto no escribe nada").toBe(antes);
    expect(await guardado(page)).toBeNull();

    // Accesibilidad, dianas, letra, desborde.
    const fallos = (await new AxeBuilder({ page }).include("[data-cola-fechas]").analyze()).violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")}`));
    expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    for (const alto of await c.locator("button").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) expect(alto).toBeGreaterThanOrEqual(44);
    expect(await c.evaluate((el) => Math.min(...[...el.querySelectorAll("p, small, button, label, td, th")].map((n) => parseFloat(getComputedStyle(n).fontSize))))).toBeGreaterThanOrEqual(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await c.evaluate((el) => [...el.querySelectorAll("*")].filter((n) => n.getBoundingClientRect().right > el.getBoundingClientRect().right + 1).map((n) => `${n.tagName}.${n.className} ${Math.round(n.getBoundingClientRect().right)} > ${Math.round(el.getBoundingClientRect().right)} sw=${el.scrollWidth} cw=${el.clientWidth}`)), "nada se sale de la tarjeta").toEqual([]);

    // «Otra fecha» con teclado: abre el campo, el foco va a él; un día fuera de rango no escribe nada; «Cancelar» devuelve el foco.
    await item.locator('[data-cola-fechas-accion="otra"]').focus();
    await page.keyboard.press("Enter");
    const campo = c.locator("[data-cola-fechas-dia]");
    await expect(campo).toBeFocused();
    await campo.fill("40");
    await c.locator('[data-cola-fechas-accion="ver"]').focus();
    await page.keyboard.press("Enter");
    await expect(c.locator("[data-cola-fechas-aviso]")).toContainText("Escribe un día del 1 al 31.");
    await expect(c.locator("[data-cola-fechas-dia]")).toBeFocused();
    await c.locator("[data-cola-fechas-dia]").fill("5");
    await c.locator('[data-cola-fechas-accion="ver"]').click();
    await expect(c.locator('[data-cola-fechas-accion="confirmar"]')).toHaveText(/Confirmar el día 5/);
    await expect(c.locator('[data-cola-fechas-accion="confirmar"]')).toBeFocused();
    expect(await almacen(page), "simular otra fecha tampoco escribe").toBe(antes);
    await c.locator('[data-cola-fechas-accion="cancelar"]').click();
    await expect(c.locator('[data-cola-fechas-accion="otra"]')).toBeFocused();

    // Confirmar el día propuesto con el teclado (si baja del suelo, el segundo toque del freno de N135).
    const confirmar = c.locator('[data-cola-fechas-accion="confirmar"]');
    await expect(confirmar).toHaveText(/Confirmar el día 2/);
    await confirmar.focus();
    await page.keyboard.press("Enter");
    if ((await guardado(page)) === null) {
      await expect(c.locator('[data-cola-fechas-accion="confirmar"]')).toHaveText("Sí, confirmar aunque baje del suelo");
      await c.locator('[data-cola-fechas-accion="confirmar"]').focus();
      await page.keyboard.press("Enter");
    }
    await expect.poll(() => guardado(page).then((g) => g?.day ?? null)).toBe(2);
    expect((await guardado(page)).source).toBe("sugerido");
    const aviso = c.locator("[data-cola-fechas-aviso]");
    await expect(aviso).toContainText("Hecho: «Matrícula ficticia» se carga el día 2 todos los meses.");
    await expect(aviso).toBeFocused();
    await expect(c.locator(`[data-cola-fechas-serie="${SERIE}"]`), "confirmada, sale de la cola").toHaveCount(0);
    // De los datos, solo ha cambiado el almacén de días de cargo (además, como en cualquier acción, el contador de uso y la foto de la previsión
    // que alimenta «Qué ha cambiado desde tu visita», FX-40); el importe de la partida, igual.
    // Se espera también al guardado diferido (900 ms): si «Confirmar» tocara partidas o importes, aparecería aquí.
    const despues = await estable(page);
    expect(datosCambiados(antes, despues), "de los datos, solo los días de cargo").toEqual(["charge-days"]);
    expect(partidas(antes), "la partida sintética está guardada antes de confirmar").toContain("e2e-pv6-matricula");
    expect(partidas(despues), "partidas e importes, idénticos").toBe(partidas(antes));
    expect(await page.evaluate(() => customPlanningRows.find((r) => r.id === "e2e-pv6-matricula")?.plannedValue)).toBe(48000);

    // Deshacer: vuelve a la fecha estimada y a la cola.
    await aviso.locator('[data-cola-fechas-accion="deshacer"]').click();
    await expect.poll(() => guardado(page)).toBeNull();
    await expect(c.locator("[data-cola-fechas-aviso]")).toContainText("Deshecho: «Matrícula ficticia» vuelve a la fecha estimada.");
    await expect(c.locator(`[data-cola-fechas-serie="${SERIE}"]`)).toBeVisible();
    expect(errores).toEqual([]);
  });
}

test("PV-6 · saltar no escribe; sin historial no propone; recarga: lo confirmado se queda; con las cifras ocultas, sin importes", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page);
  await sembrar(page);
  const c = cola(page);
  await alFrente(page);
  const antes = await almacen(page);
  await c.locator('[data-cola-fechas-accion="saltar"]').click();
  await expect(c.locator(`[data-cola-fechas-serie="${SERIE}"]`)).toHaveCount(0);
  await expect(c.locator("[data-cola-fechas-aviso]")).toContainText("Saltada: no se ha guardado nada.");
  expect(await almacen(page), "saltar no escribe").toBe(antes);

  // Sin historial (el mapa de reales vacío para esa partida): dice que no hay día que proponer y no ofrece «Confirmar» hasta escribir uno.
  await page.evaluate((serie) => { globalThis.previsionV2AgendaRealesMapa = () => ({ get: () => [] }); FinanceColaFechas._estado.saltadas.clear(); previsionV2Render(); }, SERIE);
  await alFrente(page);
  const item = c.locator(`[data-cola-fechas-serie="${SERIE}"]`);
  await expect(item.locator("[data-cola-fechas-propuesta]")).toHaveAttribute("data-cola-fechas-propuesta", "sin-historial");
  await expect(item).toContainText("no hay un día que proponer");
  await expect(item.locator('[data-cola-fechas-accion="confirmar"]')).toHaveCount(0);
  // Otra fecha → fin de mes, y confirmar (declarado).
  await item.locator('[data-cola-fechas-accion="otra"]').click();
  await c.locator('[data-cola-fechas-accion="fin-de-mes"]').click();
  await expect(c.locator('[data-cola-fechas-accion="confirmar"]')).toHaveText(/Confirmar fin de mes/);
  await c.locator('[data-cola-fechas-accion="confirmar"]').click();
  if ((await guardado(page)) === null) await c.locator('[data-cola-fechas-accion="confirmar"]').click();
  await expect.poll(() => guardado(page).then((g) => g?.day ?? null)).toBe("eom");
  expect((await guardado(page)).source).toBe("declarado");

  // Con el ojo: ninguna cifra en euros a la vista en la cola (la partida vuelve a la cola tras «Deshacer» para que haya cifras que tapar).
  await c.locator('[data-cola-fechas-accion="deshacer"]').click();
  await alFrente(page);
  expect(await c.evaluate((el) => /\d\s?€/.test(el.textContent)), "con el ojo abierto, hay cifras").toBe(true);
  await page.locator("#ocultarCifrasToggle").click();
  await expect.poll(() => cola(page).evaluate((el) => /\d\s?€/.test(el.textContent))).toBe(false);
  await page.locator("#ocultarCifrasToggle").click();

  // Recarga: lo confirmado se queda (es el día de cargo de siempre, en su almacén).
  await page.evaluate((serie) => saveChargeDays([[serie, "eom", "declarado"]], ""), SERIE);
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  expect((await guardado(page))?.day).toBe("eom");
});

test("PV-6 · «Por revisar» (N164) sin accesos nuevos; la cola en su tarjeta con el alcance a la vista antes de confirmar; igual sin ?v3=1", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  await sembrar(page);
  await page.locator('[data-plan-tab="prevision"]').click();
  await expect(page.locator("[data-prevision-revisar]")).toBeVisible({ timeout: 20000 });
  await expect(page.locator('[data-prevision-revisar] [data-cola-fechas-accion]'), "N164 sin acceso nuevo a la cola").toHaveCount(0);
  await page.locator('[data-plan-tab="agenda"]').click();
  const c = cola(page);
  await alFrente(page);
  const item = c.locator(`[data-cola-fechas-serie="${SERIE}"]`);
  const alcance = item.locator("[data-cola-fechas-alcance]");
  await expect(alcance).toBeVisible();
  await expect(alcance).toContainText("Se aplicará a todos los meses de esta partida. Para mover solo una fecha, usa la Agenda («Mover fecha · Solo esta vez»)");
  await expect(item.locator('[data-cola-fechas-accion="confirmar"]')).toHaveAttribute("aria-describedby", "colaFechasAlcance");
  expect(await item.evaluate((el) => {
    const a = el.querySelector("[data-cola-fechas-alcance]");
    const b = el.querySelector('[data-cola-fechas-accion="confirmar"]');
    return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  }), "el alcance se lee antes que «Confirmar»").toBe(true);
  // Solo pagos: ningún cobro en la cola (aplazados hasta definir su almacenamiento).
  expect(await page.evaluate(() => {
    const today = isoLocalDate(new Date());
    const rows = canonicalDailyEngineRuns.active.rows;
    const items = FinanceCanonicalOcurrencias.build(rows, { today, dias: 365 }).items;
    return FinanceColaFechas.construir({ rows, today, items }).cola.every((x) => x.kind === "outflow" && !x.serie.startsWith("income|"));
  })).toBe(true);
  await abrir(page, "/index.html?v3=0#plan");
  await expect(cola(page), "sin dirección especial: plegada, con su cuenta").not.toHaveAttribute("open", "");
  await expect(cola(page).locator(":scope > summary")).toHaveText(/^\s*Fechas por confirmar · \d+ pagos con el día estimado\s*$/);
  await expect(cola(page).locator("[data-cola-fechas-serie]"), "plegada no simula nada").toHaveCount(0);
});

// Revisión de Codex en #883: «Deshacer» no pisa una edición posterior de la misma serie ni toca otras series; y lo guardado sobrevive a recargar.
async function confirmarPropuesta(page) {
  const c = cola(page);
  await alFrente(page);
  const confirmar = c.locator(`[data-cola-fechas-serie="${SERIE}"] [data-cola-fechas-accion="confirmar"]`);
  await expect(confirmar).toHaveText(/Confirmar el día 2/);
  await confirmar.click();
  if ((await guardado(page)) === null) await c.locator('[data-cola-fechas-accion="confirmar"]').click();
  await expect.poll(() => guardado(page).then((g) => g?.day ?? null)).toBe(2);
  await expect(c.locator("[data-cola-fechas-aviso]")).toContainText("Hecho: «Matrícula ficticia» se carga el día 2 todos los meses.");
}

/** Cambia el día de una partida en Plan › Partidas › «Días de cargo de las partidas» (el editor de siempre) y vuelve a la Previsión. */
async function cambiarEnPartidas(page, serie, valor) {
  await page.evaluate(() => { location.hash = "#planificacion-partidas"; });
  const tarjeta = page.locator("#cargoDiaCard");
  await expect(tarjeta).toBeVisible({ timeout: 20000 });
  if (!(await tarjeta.evaluate((d) => d.open))) await tarjeta.locator(":scope > summary").click();
  const select = tarjeta.locator(`[data-cargo-dia="${serie}"]`);
  await expect(select).toBeVisible({ timeout: 20000 });
  await select.selectOption(valor);
  await expect(page.locator("#cargoDiaEstado")).toContainText("Guardado");
  await page.evaluate(() => { location.hash = "#plan"; });
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.locator('[data-plan-tab="agenda"]').click();
  await expect(cola(page)).toBeVisible({ timeout: 20000 });
}

const entrada = (page, serie) => page.evaluate((s) => loadChargeDays().series[s] || null, serie);

test("PV-6 · confirmar A, cambiar A desde Partidas y deshacer desde la cola: se conserva la edición posterior y se avisa; tras recargar, sigue", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await page.setViewportSize({ width: 390, height: 844 });
  await abrir(page);
  await sembrar(page);
  await confirmarPropuesta(page);
  await cambiarEnPartidas(page, SERIE, "12");
  const editada = await entrada(page, SERIE);
  expect(editada).toMatchObject({ day: 12, source: "declarado" });
  const deshacer = cola(page).locator('[data-cola-fechas-aviso] [data-cola-fechas-accion="deshacer"]');
  await expect(deshacer).toBeVisible();
  const antes = await estable(page);
  await deshacer.click();
  const aviso = cola(page).locator('[data-cola-fechas-aviso][role="status"]');
  await expect(aviso).toContainText("No se ha deshecho: el día de «Matrícula ficticia» se cambió después (ahora, el día 12). Se conserva ese cambio");
  await expect(aviso).toBeFocused();
  await expect(aviso.locator('[data-cola-fechas-accion="deshacer"]'), "sin un segundo «Deshacer»").toHaveCount(0);
  expect(await entrada(page, SERIE), "la edición de Partidas, intacta").toEqual(editada);
  const despues = await estable(page);
  expect(datosCambiados(antes, despues), "deshacer no ha escrito ningún dato (ni días de cargo ni partidas)").toEqual([]);
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  expect(await entrada(page, SERIE), "tras recargar, sigue la edición posterior").toEqual(editada);
  expect(errores).toEqual([]);
});

test("PV-6 · confirmar A, cambiar B y deshacer A: A vuelve a su estado previo y B queda intacta; tras recargar, igual", async ({ page }) => {
  test.setTimeout(180000);
  const errores = [];
  page.on("pageerror", (e) => errores.push(String(e)));
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrir(page);
  await sembrar(page);
  await confirmarPropuesta(page);
  // B: otra partida cualquiera del editor de Partidas (de la demo, ficticia), distinta de A.
  await page.evaluate(() => { location.hash = "#planificacion-partidas"; });
  const tarjeta = page.locator("#cargoDiaCard");
  await expect(tarjeta).toBeVisible({ timeout: 20000 });
  if (!(await tarjeta.evaluate((d) => d.open))) await tarjeta.locator(":scope > summary").click();
  const B = await tarjeta.locator("[data-cargo-dia]").evaluateAll((els, a) => els.map((el) => el.dataset.cargoDia).find((k) => k && k !== a), SERIE);
  expect(B, "hay otra partida en el editor").toBeTruthy();
  await cambiarEnPartidas(page, B, "17");
  const entradaB = await entrada(page, B);
  expect(entradaB).toMatchObject({ day: 17, source: "declarado" });
  await cola(page).locator('[data-cola-fechas-aviso] [data-cola-fechas-accion="deshacer"]').click();
  await expect(cola(page).locator("[data-cola-fechas-aviso]")).toContainText("Deshecho: «Matrícula ficticia» vuelve a la fecha estimada.");
  await expect.poll(() => entrada(page, SERIE)).toBeNull();
  expect(await entrada(page, B), "B intacta (día, fuente y hora)").toEqual(entradaB);
  await alFrente(page);
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  expect(await entrada(page, SERIE), "tras recargar, A sigue sin día").toBeNull();
  expect(await entrada(page, B), "tras recargar, B sigue igual").toEqual(entradaB);
  expect(errores).toEqual([]);
});

test("PV-6 · si los datos cambian con la confirmación pedida, «Sí, confirmar…» vuelve a «Confirmar…» y no escribe", async ({ page }) => {
  await abrir(page);
  // Un cobro del mismo importe el día 5: pagar el 2 deja la cuenta sin él tres días, y eso sí baja del suelo.
  await page.evaluate(() => {
    const fecha = addMonths(new Date(), 1);
    customPlanningRows.push({ id: "e2e-pv6-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro ficticio", monthKey: monthKey(fecha), plannedValue: 48000 });
    saveChargeDays([["income|e2e-pv6-cobro", "5", "declarado"]], "");
  });
  await sembrar(page);
  await alFrente(page);
  const boton = page.locator('[data-cola-fechas] [data-cola-fechas-accion="confirmar"]');
  await expect(boton).toHaveText(/^Confirmar .*…$/, { timeout: 15000 });
  await boton.press("Enter");
  await expect(boton).toHaveText("Sí, confirmar aunque baje del suelo");
  await page.evaluate(() => {
    const fecha = addMonths(new Date(), 1);
    customPlanningRows.push({ id: "e2e-pv6-otro", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Otro gasto ficticio", monthKey: monthKey(fecha), plannedValue: 700 });
    refreshAllSectionsAfterDataChange();
    previsionV2Render();
  });
  await alFrente(page);
  await expect(boton).toHaveText(/^Confirmar .*…$/, { timeout: 5000 });
  await boton.press("Enter");
  await expect(boton).toHaveText("Sí, confirmar aunque baje del suelo");
  await expect(page.locator('[data-cola-fechas] [data-cola-fechas-accion="deshacer"]')).toHaveCount(0);
});

for (const width of [390, 1440]) {
  test(`PV-6 · sin dirección especial: el enlace de la nota del gráfico abre la cola, se confirma, se deshace y se pliega, a ${width} px`, async ({ page }) => {
    test.setTimeout(150000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize({ width, height: width < 861 ? 844 : 900 });
    await abrir(page, "/index.html#plan");
    await sembrar(page);
    await page.locator('[data-plan-tab="prevision"]').click();
    const enlace = page.getByRole("button", { name: "confirmar el día de los pagos grandes" });
    await expect(enlace).toBeVisible({ timeout: 20000 });
    await enlace.focus();
    await page.keyboard.press("Enter");
    const c = cola(page);
    await expect(c).toHaveAttribute("open", "");
    await expect(page.locator('[data-plan-tab="agenda"]'), "abre su pestaña").toHaveAttribute("aria-selected", "true");
    await expect(c.locator("#colaFechasActual"), "el foco, en la primera").toBeFocused();
    await expect(c.locator("#colaFechasActual")).toBeInViewport();
    await expect(page, "no sale de Plan").toHaveURL(/#plan$/);
    const previa = await entrada(page, SERIE);
    await confirmarPropuesta(page);
    await expect(c, "tras guardar sigue abierta").toHaveAttribute("open", "");
    await c.locator('[data-cola-fechas-accion="deshacer"]').click();
    await expect.poll(() => entrada(page, SERIE)).toEqual(previa);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), "sin desborde").toBeLessThanOrEqual(width);
    await c.locator(":scope > summary").focus();
    await page.keyboard.press("Enter");
    await expect(c).not.toHaveAttribute("open", "");
    await expect(c.locator(":scope > summary"), "al plegar, el foco sigue en ella").toBeFocused();
    expect(errores, errores.join("\n")).toEqual([]);
  });
}

test("PV-6 · sin pagos por confirmar no ocupa sitio y el enlace sigue llevando a Plan › Partidas", async ({ page }) => {
  test.setTimeout(90000);
  await abrir(page, "/index.html#plan");
  await expect(cola(page)).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => {
    const O = FinanceCanonicalOcurrencias;
    globalThis.FinanceCanonicalOcurrencias = { ...O, build: (...a) => { const d = O.build(...a); return { ...d, items: d.items.map((i) => ({ ...i, certeza: "confirmado" })) }; } };
    previsionV2Render();
  });
  await expect(cola(page)).toHaveCount(0);
  await page.locator('[data-plan-tab="prevision"]').click();
  await page.getByRole("button", { name: "confirmar el día de los pagos grandes" }).click();
  await expect(page.locator("#planificacion-partidas")).toBeVisible();
});

test("PV-6 · si la pantalla se rehace, no se pierde lo escrito ni el foco; un botón no recupera el foco para que Intro no confirme algo cambiado", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page, "/index.html#plan");
  const c = cola(page);
  await c.locator(":scope > summary").click();
  await c.locator('[data-cola-fechas-accion="otra"]').click();
  const campo = c.locator("[data-cola-fechas-dia]");
  await campo.pressSequentially("2");
  await page.evaluate(() => refreshAllSectionsAfterDataChange());
  await expect(campo).toBeFocused();
  await page.keyboard.type("7");
  await expect(campo).toHaveValue("27");
  // Plegar y reabrir: sigue ahí.
  await c.locator(":scope > summary").click();
  await page.evaluate(() => previsionV2Render());
  await expect(c.locator(":scope > summary"), "el foco sigue en la línea").toBeFocused();
  await page.keyboard.press("Enter");
  await expect(campo).toHaveValue("27");
  // Dispositivo lento: nombra el botón que hay, y al terminar el cálculo el foco va a la partida.
  await page.evaluate(() => { globalThis.__previsionV2PresupuestoMs = -1; });
  // Un cálculo previo (tarda «mucho») y, al pedir otro día, se lee el texto en el mismo instante: al terminar el cálculo ya sería otro.
  await c.locator('[data-cola-fechas-accion="ver"]').click();
  await expect(c.locator('[data-cola-fechas-accion="confirmar"]')).toHaveText(/Confirmar el día 27/);
  await expect(c.locator("[data-prevision-vista-previa] table")).toBeVisible({ timeout: 15000 });
  await campo.fill("26");
  const calculando = await page.evaluate(() => { document.querySelector('[data-cola-fechas-accion="ver"]').click(); return document.querySelector("[data-cola-fechas] [data-prevision-vista-previa]").textContent; });
  expect(calculando).toContain("«Confirmar» funciona ya");
  expect(calculando).toContain("antes de guardar");
  await expect(c.locator("[data-prevision-vista-previa] table")).toBeVisible({ timeout: 15000 });
  // Se escribe otro día sin pedir verlo: ni el efecto ni el botón del anterior siguen delante.
  await campo.fill("28");
  await expect(c.locator('[data-cola-fechas-efecto], [data-cola-fechas-accion="confirmar"]')).toHaveCount(0);
  await expect(campo).toBeFocused();
  await c.locator('[data-cola-fechas-accion="ver"]').click();
  await expect(c.locator('[data-cola-fechas-accion="confirmar"]')).toHaveText(/Confirmar el día 28/);
  await page.evaluate(() => { document.querySelector('[data-cola-fechas-accion="confirmar"]').focus(); previsionV2Render(); });
  await expect(c.locator("#colaFechasActual")).toBeFocused();
});

test("PV-6 · con el almacén lleno dice que no se ha guardado y conserva el día elegido; confirmada la última y plegada, el foco no se pierde", async ({ page }) => {
  test.setTimeout(120000);
  await abrir(page, "/index.html#plan");
  await sembrar(page);
  const c = cola(page);
  await alFrente(page);
  await c.locator('[data-cola-fechas-accion="otra"]').click();
  await c.locator("[data-cola-fechas-dia]").fill("20");
  await c.locator('[data-cola-fechas-accion="ver"]').click();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function lleno(k, v) { if (String(k).includes("charge-days")) throw new DOMException("lleno", "QuotaExceededError"); return original.call(this, k, v); };
    globalThis.__vaciar = () => { Storage.prototype.setItem = original; };
  });
  await c.locator('[data-cola-fechas-accion="confirmar"]').click();
  await expect(c.locator("[data-cola-fechas-aviso]")).toContainText("No se ha podido guardar el día");
  expect(await guardado(page)).toBeNull();
  await expect(c.locator("[data-cola-fechas-dia]")).toHaveValue("20");
  await expect(page.locator("#cargoDiaEstado"), "Partidas tampoco dice que se guardó").not.toContainText("Hecho");
  await page.evaluate(() => globalThis.__vaciar());
  await c.locator('[data-cola-fechas-accion="confirmar"]').click();
  await expect.poll(() => guardado(page).then((g) => g?.day ?? null)).toBe(20);
  await page.evaluate(() => {
    const O = FinanceCanonicalOcurrencias;
    globalThis.FinanceCanonicalOcurrencias = { ...O, build: (...a) => { const d = O.build(...a); return { ...d, items: d.items.map((i) => ({ ...i, certeza: "confirmado" })) }; } };
    previsionV2Render();
  });
  await expect(c, "abierta, el «Deshacer» sigue a la vista").toContainText("Deshacer");
  await c.locator(":scope > summary").focus();
  await page.keyboard.press("Enter");
  await expect(c).toHaveCount(0);
  await expect(page.locator("#prevV2AgendaTitulo")).toBeFocused();
});
