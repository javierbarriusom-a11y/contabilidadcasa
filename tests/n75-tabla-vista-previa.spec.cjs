const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N75 · «Qué pasará con el suelo» (`.prev-v2-vista-tabla`, previsionV2VistaPrevia) heredaba `table { min-width: 1120px }` de styles.css: a 390 px
// las columnas Ahora/Después/Diferencia quedaban fuera de la pantalla sin desborde medible en `scrollWidth` (docs/N75_TABLA_DESBORDE_2026-12-20.md).
// Aquí se mide el borde de CADA celda contra su contenedor y la ventana, en los tres recorridos que la pintan (Agenda › «Fijar el día de cargo»,
// «Ajustar» y la cola de PV-6), con cifras largas, teclado y las cifras ocultas, y que abrir la vista previa no escribe nada.
// Datos FICTICIOS: importes inventados de 7 cifras con decimales.

const ANCHOS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];

// Claves que cambian con cualquier acción y no son datos del hogar (las mismas que tests/pv6-cola-fechas.spec.cjs).
const NO_SON_DATOS = ["medidor-utilidad", "prevision-v2-fotos", "canonicalDailyEngineV1", "canonicalEngineV1", "finance-e18-local-health", "historial-cambios"];
const almacen = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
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
const datosCambiados = (antes, despues) => {
  const a = new Map(JSON.parse(antes));
  const d = new Map(JSON.parse(despues));
  return [...new Set([...a.keys(), ...d.keys()])].filter((k) => a.get(k) !== d.get(k)).filter((k) => !NO_SON_DATOS.some((p) => k.startsWith(p)));
};

/**
 * Mide la tabla dentro de `vista` ([data-prevision-vista-previa]): devuelve las celdas cuyo borde se sale de la propia vista previa, de su
 * contenedor (la caja «Qué ocurrirá» o la tarjeta de la cola), de cualquier antepasado hasta #planPrevisionV2 o de la ventana; las que recortan su
 * contenido; y las cifras partidas en dos líneas. Con todo dentro, lista vacía.
 */
function medirTabla(vista, contenedorSel) {
  const tabla = vista.querySelector(".prev-v2-vista-tabla");
  if (!tabla) return { fallos: ["no hay tabla"], celdas: 0, ancho: 0 };
  const contenedor = vista.closest(contenedorSel);
  const ventana = document.documentElement.clientWidth;
  const limites = [["vista previa", vista], ["contenedor", contenedor]];
  for (let el = contenedor?.parentElement; el && el.id !== "planPrevisionV2"; el = el.parentElement) limites.push([`${el.tagName}.${el.className}`.slice(0, 60), el]);
  const fallos = [];
  const celdas = [...tabla.querySelectorAll("th, td")].filter((c) => !c.closest(".sr-only") && c.getBoundingClientRect().width > 1); // > 1: la cabecera vacía «Medida» queda oculta a la vista a ≤ 600 px
  for (const celda of celdas) {
    const r = celda.getBoundingClientRect();
    const nombre = `${celda.tagName} «${celda.textContent.trim().slice(0, 24)}»`;
    if (r.left < -0.5 || r.right > ventana + 0.5) fallos.push(`${nombre} fuera de la ventana: ${Math.round(r.left)}–${Math.round(r.right)} de ${ventana}`);
    for (const [quien, el] of limites) {
      const b = el.getBoundingClientRect();
      if (r.right > b.right + 0.5 || r.left < b.left - 0.5) fallos.push(`${nombre} se sale de ${quien}: ${Math.round(r.right)} > ${Math.round(b.right)}`);
    }
    if (celda.scrollWidth > celda.clientWidth + 1) fallos.push(`${nombre} recorta su contenido: ${celda.scrollWidth} > ${celda.clientWidth}`);
    // La cifra (signo y dígitos del primer texto de la celda) en una sola línea: ningún dígito partido ni escondido. El «€» puede saltar de línea
    // solo si la cifra no cabe (8 dígitos en la caja más estrecha); hasta 7 dígitos cabe entera también con el «€» (lo mide `enteras`).
    const texto = celda.tagName === "TD" ? [...celda.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.nodeValue)) : null;
    const cifra = texto ? /[−-]?\d[\d.,]*/.exec(texto.nodeValue) : null;
    if (texto && cifra) {
      const rango = document.createRange();
      rango.setStart(texto, cifra.index);
      rango.setEnd(texto, cifra.index + cifra[0].length);
      const todo = document.createRange();
      todo.selectNodeContents(texto);
      if (cifra[0].replace(/\D/g, "").length <= 7 && new Set([...todo.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size > 1) fallos.push(`${celda.tagName} «${texto.nodeValue}»: cifra de hasta 7 dígitos partida con su «€»`);
      const lineas = new Set([...rango.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
      if (lineas.size > 1) fallos.push(`${nombre} parte los dígitos en ${lineas.size} líneas`);
      const rr = rango.getBoundingClientRect();
      if (rr.right > r.right + 0.5) fallos.push(`${nombre}: la cifra acaba en ${Math.round(rr.right)}, fuera de su celda (${Math.round(r.right)})`);
    }
  }
  for (const [quien, el] of limites.slice(1)) {
    const b = el.getBoundingClientRect();
    if (b.right > ventana + 0.5) fallos.push(`${quien} acaba en ${Math.round(b.right)}, fuera de la ventana (${ventana})`);
  }
  return { fallos, celdas: celdas.length, ancho: Math.round(tabla.getBoundingClientRect().width), derecha: Math.round(tabla.getBoundingClientRect().right), contenedor: Math.round(contenedor?.getBoundingClientRect().width || 0), minWidth: getComputedStyle(tabla).minWidth, texto: tabla.textContent };
}

async function comprobarTabla(page, vista, contenedorSel, recorrido) {
  await expect(vista.locator(".prev-v2-vista-tabla")).toBeVisible({ timeout: 20000 });
  const m = await vista.evaluate(medirTabla, contenedorSel);
  console.log(`N75 · ${recorrido}: min-width ${m.minWidth}, tabla ${m.ancho} px (borde derecho ${m.derecha}), contenedor ${m.contenedor} px, ${m.celdas} celdas`);
  expect(m.celdas, "la tabla tiene sus celdas a la vista").toBeGreaterThanOrEqual(9);
  expect(m.fallos, m.fallos.slice(0, 8).join("\n")).toEqual([]);
  // Cifras largas: al menos una cifra de 7 dígitos (x.xxx.xxx €) entera en la tabla.
  expect(m.texto, "hay una cifra de 7 dígitos entera").toMatch(/\d\.\d{3}\.\d{3}\s?€/);
  // Sigue siendo una tabla para el lector de pantalla (también cuando a ≤ 600 px cada fila se coloca en dos líneas).
  const tabla = vista.getByRole("table", { name: "Antes y después de aplicar, próximos 12 meses" });
  await expect(tabla).toHaveCount(1);
  await expect(tabla.getByRole("rowheader", { name: "Punto más bajo" })).toHaveCount(1);
  for (const col of ["Ahora", "Después", "Diferencia"]) await expect(tabla.getByRole("columnheader", { name: col })).toHaveCount(1);
  expect(await tabla.getByRole("cell").count()).toBeGreaterThanOrEqual(6);
}

/** Desde `inicio` (ya enfocado), con Tab, hasta el botón `destino`: el foco nunca cae en <body> y el botón queda a la vista. */
async function tabularHasta(page, destino) {
  for (let i = 0; i < 40; i += 1) {
    const estado = await page.evaluate((sel) => ({ body: document.activeElement === document.body || !document.activeElement, llega: Boolean(document.activeElement?.matches?.(sel)) }), destino);
    expect(estado.body, "el foco no se pierde en <body>").toBe(false);
    if (estado.llega) {
      const caja = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { left: r.left, right: r.right, ancho: document.documentElement.clientWidth }; });
      expect(caja.left).toBeGreaterThanOrEqual(-0.5);
      expect(caja.right).toBeLessThanOrEqual(caja.ancho + 0.5);
      return i;
    }
    await page.keyboard.press("Tab");
  }
  throw new Error(`no se llega con el teclado a ${destino}`);
}

async function sinCifras(page, vista) {
  expect(await vista.evaluate((el) => /\d\s?€/.test(el.textContent)), "con el ojo abierto, hay cifras").toBe(true);
  await page.locator("#ocultarCifrasToggle").click();
  await expect.poll(() => vista.evaluate((el) => /\d\s?€/.test(el.textContent)), { message: "con las cifras ocultas, ningún importe" }).toBe(false);
  await page.locator("#ocultarCifrasToggle").click();
}

// ---- Agenda › «Fijar el día de cargo» (N170) ------------------------------------------------------------------------------------------------
async function abrirAgenda(page) {
  await page.goto("/index.html?v3=1&agenda=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.evaluate(() => {
    const fecha = addMonths(new Date(), 1);
    customPlanningRows.push({ id: "e2e-n75-obra", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Obra ficticia", monthKey: monthKey(fecha), plannedValue: 1234567.89 });
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    const hoy = new Date();
    const dia = (meses) => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - meses, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-15`; };
    globalThis.previsionV2AgendaRealesMapa = () => ({ get: () => [{ date: dia(1), amount: -1234567.89 }, { date: dia(2), amount: -1234567.89 }, { date: dia(3), amount: -1234567.89 }] });
  });
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
  const linea = page.locator(".prev-v2-agenda-item", { hasText: "Obra ficticia" }).locator(".prev-v2-agenda-linea");
  await expect(linea).toBeVisible({ timeout: 15000 });
  await linea.click();
  await page.locator(".prev-v2-agenda-item", { hasText: "Obra ficticia" }).locator("[data-agenda-fijar] > summary").click(); // plegado, como las otras acciones
  return page.locator(".prev-v2-agenda-item", { hasText: "Obra ficticia" });
}

for (const viewport of ANCHOS) {
  test(`N75 · Agenda «Fijar el día de cargo»: cada celda dentro, cifras largas, teclado, cifras ocultas y sin escribir, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    const item = await abrirAgenda(page);
    const pedir = item.locator("[data-agenda-fijar='pedir'] [data-prevision-v2-agenda-dia-pedir]");
    await expect(pedir).toBeVisible();
    const antes = await estable(page);
    // Con el teclado: Intro sobre «Ver qué pasaría».
    await pedir.focus();
    await page.keyboard.press("Enter");
    const vista = page.locator("[data-agenda-fijar='vista'] [data-prevision-vista-previa]");
    await expect(vista).toBeVisible({ timeout: 20000 });
    expect(datosCambiados(antes, await estable(page)), "abrir la vista previa no escribe nada").toEqual([]);
    await comprobarTabla(page, vista, ".prev-v2-ajuste", `Agenda a ${viewport.width} px`);
    // Si el redibujo dejó el foco en <body>, se vuelve a la vista con Tab desde el bloque (como haría el lector de pantalla tras el aviso).
    if (await page.evaluate(() => document.activeElement === document.body)) await page.locator("[data-agenda-fijar='vista']").evaluate((el) => { el.tabIndex = -1; el.focus(); });
    await tabularHasta(page, "[data-agenda-fijar='vista'] [data-prevision-v2-dia-aplicar]");
    expect(datosCambiados(antes, await estable(page)), "tabular hasta «Aplicar» no escribe nada").toEqual([]);
    // (El ojo no se incluye en la comprobación de escritura: al alternarlo, la app guarda su preferencia y con ella el estado completo.)
    await sinCifras(page, page.locator("[data-agenda-fijar='vista']"));
    expect(errores).toEqual([]);
  });
}

// ---- «Ajustar» (N75/N162) -------------------------------------------------------------------------------------------------------------------
async function abrirAjustar(page) {
  await page.clock.install({ time: new Date(2026, 11, 3, 9, 0, 0) });
  await page.goto("/index.html?v3=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await expect(page.locator('[data-plan-tab="prevision"]')).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => {
    const meses = ["2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
    const tx = [];
    meses.forEach((m, i) => {
      tx.push({ date: `${m}-03`, movement: "COMPRA SUPERMERCADO EJEMPLO", amount: -(900 + i * 4), month: m, category: "Alimentacion", accountId: "c1" });
      tx.push({ date: `${m}-12`, movement: `COMPRA TIENDA ${i}`, amount: -500, month: m, category: "Otros gastos", accountId: "c1" });
    });
    baseData.transactions = mergeTransactions(baseData.transactions || [], tx);
    refreshMovementRollups();
    render();
  });
  await page.locator('[data-plan-tab="prevision"]').click();
  const fila = await page.evaluate(() => {
    const row = availableSeriesRows("expense").find((r) => forecastMonths().some((m) => plannedValueForRow(r, m) > 0));
    return { key: seriesKeyForRow(row), label: row.label || seriesKeyForRow(row) };
  });
  await page.evaluate(({ key, label }) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.id = "n75Pedir";
    boton.textContent = "Ajustar (prueba)";
    Object.assign(boton.dataset, { previsionV2Ajustar: key, kind: "expense", label, delta: "1234567.89" });
    document.querySelector("#planPrevisionV2 .prev-v2-contraste").appendChild(boton);
  }, fila);
}

for (const viewport of ANCHOS) {
  test(`N75 · «Ajustar»: cada celda dentro, cifras largas, teclado, cifras ocultas y sin escribir, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await abrirAjustar(page);
    const antes = await estable(page);
    const origen = await page.evaluate(() => JSON.stringify(seriesOverrides));
    await page.locator("#n75Pedir").focus();
    await page.keyboard.press("Enter");
    const vista = page.locator("#planPrevisionV2 .prev-v2-ajuste [data-prevision-vista-previa]");
    await expect(vista).toBeVisible({ timeout: 20000 });
    expect(await page.evaluate(() => JSON.stringify(seriesOverrides)), "abrir la vista previa no toca la previsión").toBe(origen);
    expect(datosCambiados(antes, await estable(page)), "abrir la vista previa no escribe nada").toEqual([]);
    await comprobarTabla(page, vista, ".prev-v2-ajuste", `Ajustar a ${viewport.width} px`);
    if (await page.evaluate(() => document.activeElement === document.body)) await page.locator("#planPrevisionV2 .prev-v2-ajuste").evaluate((el) => { el.tabIndex = -1; el.focus(); });
    await tabularHasta(page, "#planPrevisionV2 [data-prevision-v2-ajuste-aplicar]");
    expect(datosCambiados(antes, await estable(page)), "tabular hasta «Aplicar» no escribe nada").toEqual([]);
    await sinCifras(page, page.locator("#planPrevisionV2 .prev-v2-ajuste"));
    expect(await page.evaluate(() => JSON.stringify(seriesOverrides)), "ni el teclado ni el ojo tocan la previsión").toBe(origen);
    expect(errores).toEqual([]);
  });
}

// ---- Cola de fechas (PV-6) ------------------------------------------------------------------------------------------------------------------
const SERIE = "expense|e2e-n75-matricula";
async function abrirCola(page) {
  await page.clock.setFixedTime(new Date(2026, 11, 16, 12));
  await page.goto("/index.html?v3=1#plan");
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.evaluate((serie) => {
    const fecha = addMonths(new Date(), 1);
    customPlanningRows.push({ id: serie.split("|")[1], custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Matrícula ficticia", monthKey: monthKey(fecha), plannedValue: 2345678.91 });
    const hoy = new Date();
    const dia = (meses) => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - meses, 2); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-02`; };
    const original = previsionV2AgendaRealesMapa;
    globalThis.previsionV2AgendaRealesMapa = () => {
      const mapa = original();
      return { get: (clave) => (clave === serie ? [{ date: dia(1), amount: -2345678.91 }, { date: dia(2), amount: -2345678.91 }, { date: dia(3), amount: -2345678.91 }] : mapa.get(clave)) };
    };
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    previsionV2Render();
  }, SERIE);
  const c = page.locator("[data-cola-fechas]");
  await page.evaluate(() => FinanceColaFechas.abrir());
  await expect(c.locator("[data-cola-fechas-serie]")).toBeVisible({ timeout: 20000 });
  for (let i = 0; i < 40 && !(await c.locator(`[data-cola-fechas-serie="${SERIE}"]`).count()); i += 1) await c.locator('[data-cola-fechas-accion="saltar"]').click();
  return c.locator(`[data-cola-fechas-serie="${SERIE}"]`);
}

for (const viewport of ANCHOS) {
  test(`N75 · cola de PV-6: cada celda dentro, cifras largas, teclado, cifras ocultas y sin escribir, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    const item = await abrirCola(page);
    await expect(item).toBeVisible();
    const vista = item.locator("[data-prevision-vista-previa]");
    await expect(vista).toBeVisible({ timeout: 20000 });
    const antes = await estable(page);
    expect(await page.evaluate((s) => loadChargeDays().series[s] || null, SERIE), "ver el efecto no guarda el día").toBeNull();
    await comprobarTabla(page, vista, "[data-cola-fechas]", `Cola PV-6 a ${viewport.width} px`);
    // Teclado: desde la cabecera de la partida en la cola, con Tab, hasta «Confirmar».
    await item.evaluate((el) => { el.tabIndex = -1; el.focus(); });
    await tabularHasta(page, '[data-cola-fechas] [data-cola-fechas-accion="confirmar"]');
    expect(datosCambiados(antes, await estable(page)), "ver la simulación y tabular hasta «Confirmar» no escribe nada").toEqual([]);
    await sinCifras(page, item);
    expect(await page.evaluate((s) => loadChargeDays().series[s] || null, SERIE), "ni el teclado ni el ojo guardan el día").toBeNull();
    expect(errores).toEqual([]);
  });
}

// ---- Tema clásico: la vista previa no existe (solo con v2 y ?v3=1), así que la tabla no puede heredar el min-width genérico ahí -----------------
test("N75 · con ?tema=clasico&v3=1 la vista previa no se pinta", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/index.html?tema=clasico&v3=1#plan");
  await expect(page.locator('[data-plan-tab="prevision"]')).toBeVisible({ timeout: 15000 });
  const r = await page.evaluate(() => ({ tema: document.documentElement.dataset.tema || "", html: previsionV2VistaPrevia([{ key: "x", month: "2027-01", antes: 1, despues: 2 }], isoLocalDate(new Date())).html }));
  expect(r.tema).not.toBe("v2");
  expect(r.html).toBe("");
  await expect(page.locator(".prev-v2-vista-tabla")).toHaveCount(0);
});
