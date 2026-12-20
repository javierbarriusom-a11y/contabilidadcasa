const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// PV-6 (20/12/2026) · «Fechas por confirmar» en Plan › Previsión (solo con ?v3=1): la que más puede mover el punto más bajo primero, con el día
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
    refreshAllSectionsAfterDataChange();
    previsionV2Render();
  }, SERIE);
}

// La demo trae sus propios pagos estimados: se salta (sin escribir) hasta que la partida ficticia es la de delante. Devuelve cuántas se saltaron.
async function alFrente(page) {
  const c = page.locator("[data-cola-fechas]");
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
}

const almacen = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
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
    const antes = await almacen(page);
    await expect(item.locator("[data-prevision-vista-previa]")).toBeVisible({ timeout: 20000 });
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
    const cambiado = JSON.parse(await almacen(page)).filter(([k, v]) => !JSON.parse(antes).some(([k2, v2]) => k2 === k && v2 === v)).map(([k]) => k)
      .filter((k) => k !== "medidor-utilidad" && !k.startsWith("prevision-v2-fotos"));
    expect(cambiado.map((k) => k.split(":")[0]), cambiado.join(", ")).toEqual(["charge-days"]);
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

test("PV-6 · acceso desde «Por revisar» y nada sin ?v3=1", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page);
  await sembrar(page);
  const ir = page.locator('[data-prevision-revisar] [data-cola-fechas-accion="ir"]');
  await expect(ir).toBeVisible({ timeout: 20000 });
  await ir.click();
  await expect(page.locator("[data-cola-fechas] #colaFechasActual")).toBeFocused();
  await abrir(page, "/index.html?v3=0#plan");
  await expect(page.locator("[data-cola-fechas]")).toHaveCount(0);
});
