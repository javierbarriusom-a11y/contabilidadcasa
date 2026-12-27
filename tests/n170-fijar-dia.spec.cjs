const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs");

// N170 (16/12/2026) · en el detalle de una línea de la Agenda con día estimado: proponer el día de sus últimos movimientos, ver «Qué pasará con el suelo»
// y solo entonces guardar el día de cargo (el mismo almacén de Plan › Partidas). Datos FICTICIOS: una partida del mes que viene y reales el día 15.
async function abrir(page, url) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await page.locator('[data-plan-tab="prevision"]').click();
  await abrirHerramientasPrevision(page);
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.evaluate(() => {
    const fecha = addMonths(new Date(), 1);
    customPlanningRows.push({ id: "e2e-seguro-coche", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro del coche", monthKey: monthKey(fecha), plannedValue: 640 });
    refreshAllSectionsAfterDataChange();
    const hoy = new Date();
    const dia = (meses) => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - meses, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-15`; };
    globalThis.previsionV2AgendaRealesMapa = () => ({ get: () => [{ date: dia(1), amount: -640 }, { date: dia(2), amount: -640 }, { date: dia(3), amount: -640 }] });
  });
  await page.locator('[data-prevision-v2-agenda-dias="90"]').click();
  const linea = page.locator(".prev-v2-agenda-item", { hasText: "Seguro del coche" }).locator(".prev-v2-agenda-linea");
  await expect(linea).toBeVisible({ timeout: 15000 });
  await linea.click();
  await page.locator(".prev-v2-agenda-item", { hasText: "Seguro del coche" }).locator("[data-agenda-fijar] > summary").click(); // plegado, como las otras acciones
  return page.locator(".prev-v2-agenda-item", { hasText: "Seguro del coche" });
}

const guardado = (page) => page.evaluate(() => loadChargeDays().series["expense|e2e-seguro-coche"]?.day ?? null);

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`propone el día, enseña el efecto en el suelo y solo guarda al aplicar, a ${viewport.width} px`, { tag: viewport.width === 390 ? ["@safari"] : [] }, async ({ page }) => {
    test.setTimeout(150000);
    await page.setViewportSize(viewport);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    const item = await abrir(page, "/index.html#plan");
    const bloque = item.locator("[data-agenda-fijar='pedir']");
    await expect(bloque).toBeVisible();
    await expect(bloque.locator("[data-agenda-fijar-dia]")).toHaveValue("15");
    await expect(bloque).toContainText("el día de sus últimos movimientos");
    expect(await guardado(page)).toBeNull();
    await bloque.locator("[data-prevision-v2-agenda-dia-pedir]").click();
    const vista = item.locator("[data-agenda-fijar='vista'] [data-prevision-vista-previa]");
    await expect(vista).toBeVisible({ timeout: 15000 });
    expect(await guardado(page), "ver el efecto no guarda nada").toBeNull();
    // Cancelar: vuelve a pedir y no guarda.
    await item.locator("[data-prevision-v2-dia-cancelar]").click();
    const plegado = page.locator(".prev-v2-agenda-item", { hasText: "Seguro del coche" }).locator("[data-agenda-fijar='pedir'] > summary");
    await expect(plegado, "al cancelar, el foco vuelve a la acción").toBeFocused();
    expect(await guardado(page)).toBeNull();
    await page.keyboard.press("Enter");
    // Aplicar (si el efecto baja del suelo pide un segundo toque).
    await page.locator(".prev-v2-agenda-item", { hasText: "Seguro del coche" }).locator("[data-prevision-v2-agenda-dia-pedir]").click();
    const aplicar = page.locator("[data-agenda-fijar='vista'] [data-prevision-v2-dia-aplicar]");
    await aplicar.click();
    if ((await guardado(page)) === null) await page.locator("[data-agenda-fijar='vista'] [data-prevision-v2-dia-aplicar]").click();
    await expect.poll(() => guardado(page)).toBe(15);
    await expect(page.locator("#prevV2AgendaTitulo"), "el foco se queda en la Agenda").toBeFocused();
    expect(await page.evaluate(() => Object.values(FinanceMedidor.leer().meses || {}).map((m) => m["prevision-v2"]?.acciones || 0)[0]), "fijar el día desde la Agenda cuenta en la Agenda").toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar").toBe(true);
    expect(errores).toEqual([]);
  });
}

test("un día fuera de 1-31 no abre la vista previa ni guarda", async ({ page }) => {
  test.setTimeout(150000);
  const item = await abrir(page, "/index.html#plan");
  const bloque = item.locator("[data-agenda-fijar='pedir']");
  await bloque.locator("[data-agenda-fijar-dia]").fill("40");
  await bloque.locator("[data-prevision-v2-agenda-dia-pedir]").click();
  await expect(bloque).toContainText("Escribe un día del 1 al 31.");
  await expect(page.locator("[data-agenda-fijar='vista']")).toHaveCount(0);
  expect(await guardado(page)).toBeNull();
});

test("donde se puede fijar el día no se manda a la partida a ponerlo, pero Partidas sigue a un toque", async ({ page }) => {
  test.setTimeout(150000);
  const item = await abrir(page, "/index.html#plan");
  await expect(item.getByRole("button", { name: /¿Sabes el día/ })).toHaveCount(0);
  await expect(item).toContainText("Para cambiar el importe de todos los meses, abre su partida.");
  await item.getByRole("button", { name: "Abrir Plan › Partidas" }).click();
  await expect(page).toHaveURL(/#planificacion-partidas$/);
});

test("ver el día desde la Agenda no abre el contraste de Previsión, y con el almacén lleno ni guarda ni cuenta", async ({ page }) => {
  test.setTimeout(150000);
  const item = await abrir(page, "/index.html#plan");
  await item.locator("[data-prevision-v2-agenda-dia-pedir]").click();
  await item.locator("[data-prevision-v2-dia-cancelar]").click();
  expect(await page.evaluate(() => previsionV2ContrasteAbierto)).toBe(false);
  const acciones = () => page.evaluate(() => Object.values(FinanceMedidor.leer().meses || {}).map((m) => m.agenda?.acciones || 0)[0]);
  await page.keyboard.press("Enter");
  await item.locator("[data-prevision-v2-agenda-dia-pedir]").click();
  const antes = await acciones();
  await page.evaluate(() => { globalThis.saveChargeDays = () => false; });
  const aplicar = page.locator("[data-agenda-fijar='vista'] [data-prevision-v2-dia-aplicar]");
  await aplicar.click();
  if (await aplicar.count()) await aplicar.click();
  await expect(aplicar).toHaveCount(0);
  expect(await guardado(page)).toBeNull();
  expect(await acciones()).toBe(antes);
});

// 24/12/2026 · Un día que baja del suelo: el cobro llega el 5 y el pago, del mismo importe, pasa al 2.
async function diaMalo(page) {
  await abrir(page, "/index.html#plan");
  await page.evaluate(() => {
    const mes = monthKey(addMonths(new Date(), 1));
    customPlanningRows.find((fila) => fila.id === "e2e-seguro-coche").plannedValue = 48000;
    customPlanningRows.push({ id: "e2e-cobro", custom: true, kind: "income", sectionName: "Ingresos", label: "Cobro ficticio", monthKey: mes, plannedValue: 48000 });
    saveChargeDays([["income|e2e-cobro", "5", "declarado"]], "");
    saveCustomPlanningRows();
    refreshAllSectionsAfterDataChange();
    previsionV2Render();
  });
  const pedir = page.locator(".prev-v2-agenda-item", { hasText: "Seguro del coche" }).first().locator("[data-agenda-fijar='pedir']");
  await pedir.locator("[data-agenda-fijar-dia]").fill("2");
  await pedir.locator("[data-prevision-v2-agenda-dia-pedir]").click();
  return page.locator("[data-agenda-fijar='vista'] [data-prevision-v2-dia-aplicar]");
}

test("un día que baja del suelo se guarda al segundo toque, no se queda preguntando", async ({ page }) => {
  test.setTimeout(150000);
  const aplicar = await diaMalo(page);
  await expect(aplicar).toHaveText("Aplicar…", { timeout: 15000 });
  await aplicar.press("Enter");
  await expect(aplicar).toHaveText("Sí, aplicar aunque baje del suelo");
  expect(await guardado(page), "el primer toque no guarda").toBeNull();
  await aplicar.press("Enter");
  await expect.poll(() => guardado(page)).toBe(2);
});

test("con dos cajas a la vista en un dispositivo lento, la pantalla deja de repintarse y solo se arma la pulsada", async ({ page }) => {
  test.setTimeout(150000);
  const aplicar = await diaMalo(page);
  const cola = page.locator('[data-cola-fechas] [data-cola-fechas-accion="confirmar"]');
  await expect(aplicar).toHaveText("Aplicar…", { timeout: 15000 });
  await page.evaluate(() => FinanceColaFechas.abrir());
  for (let i = 0; i < 40 && !(await cola.count()); i += 1) await page.locator('[data-cola-fechas] [data-cola-fechas-accion="saltar"]').click();
  await expect(cola).toBeVisible();
  await page.evaluate(() => {
    globalThis.__previsionV2PresupuestoMs = -1; // todo cálculo cuenta como lento
    globalThis.__pintados = 0;
    new MutationObserver(() => { globalThis.__pintados += 1; }).observe(document.getElementById("planPrevisionV2"), { childList: true });
    customPlanningRows.find((fila) => fila.id === "e2e-seguro-coche").plannedValue = 47900;
    refreshAllSectionsAfterDataChange();
    previsionV2Render();
  });
  await page.waitForTimeout(2500);
  const antes = await page.evaluate(() => globalThis.__pintados);
  expect(antes).toBeGreaterThan(0);
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => globalThis.__pintados), "sin tocar nada, nada se repinta").toBe(antes);
  await expect(page.locator('[data-prevision-vista-previa="calculando"]')).toHaveCount(0);
  // Las dos en rojo: si la confirmación fuera compartida, la otra también diría «Sí…».
  await page.evaluate(() => {
    const vistaPrevia = globalThis.previsionV2VistaPrevia;
    globalThis.previsionV2VistaPrevia = (...datos) => ({ ...vistaPrevia(...datos), estado: "malo" });
    previsionV2Render();
  });
  await expect(cola).toHaveText(/…$/);
  await aplicar.click();
  await expect(aplicar).toHaveText("Sí, aplicar aunque baje del suelo");
  await expect(cola).not.toHaveText(/Sí, confirmar/);
});

test("en una partida que se repite, el foco va a la línea abierta también al confirmar en rojo", async ({ page }) => {
  test.setTimeout(150000);
  await page.goto("/index.html#plan");
  await page.locator('[data-plan-tab="agenda"]').click();
  await page.locator('[data-prevision-v2-agenda-dias="365"]').click();
  const item = page.locator(".prev-v2-agenda-item", { hasText: "Vivienda" }).nth(2);
  await item.locator(".prev-v2-agenda-linea").click();
  await item.locator("[data-agenda-fijar] > summary").click();
  await item.locator("[data-agenda-fijar-dia]").fill("9");
  await item.locator("[data-prevision-v2-agenda-dia-pedir]").click();
  const aplicar = item.locator("[data-prevision-v2-dia-aplicar]");
  await expect(aplicar).toBeFocused();
  await page.evaluate(() => { const v = globalThis.previsionV2VistaPrevia; globalThis.previsionV2VistaPrevia = (...d) => ({ ...v(...d), estado: "malo" }); });
  await aplicar.press("Enter");
  await expect(aplicar).toHaveText("Sí, aplicar aunque baje del suelo");
  await expect(aplicar).toBeFocused();
});

// 27/12/2026 · Un repintado (llega la nube, un cálculo) no se lleva lo escrito, y lo que se aplica es lo que se ha enseñado.
const repintar = (page) => page.evaluate(() => { previsionV2Render(); });
const abiertaDe = (page, texto) => page.locator(".prev-v2-agenda-item", { hasText: texto });

for (const ancho of [390, 1440]) {
  test(`un repintado conserva el día escrito y el foco, y cancelar lo limpia, a ${ancho} px`, { tag: ancho === 390 ? ["@safari"] : [] }, async ({ page }) => {
    test.setTimeout(150000);
    await page.setViewportSize({ width: ancho, height: 900 });
    const item = await abrir(page, "/index.html#plan");
    const campo = item.locator("[data-agenda-fijar-dia]");
    await campo.fill("22");
    await repintar(page);
    await expect(campo).toBeVisible();
    await expect(campo).toHaveValue("22");
    await expect(campo).toBeFocused();
    const ver = item.locator("[data-prevision-v2-agenda-dia-pedir]");
    await ver.focus();
    await repintar(page);
    await expect(ver).toBeFocused();
    await expect(campo).toHaveValue("22");
    expect(await guardado(page)).toBeNull();
    // Con el efecto a la vista, el foco sigue en la acción, pero nunca en «Aplicar».
    await ver.click();
    await expect(item.locator("[data-prevision-v2-dia-aplicar]")).toBeFocused();
    await repintar(page);
    await expect(item.locator("[data-agenda-fijar='vista'] > summary")).toBeFocused();
    await item.locator("[data-prevision-v2-dia-cancelar]").click();
    await page.keyboard.press("Enter");
    await expect(campo, "cancelar limpia lo escrito").toHaveValue("15");
    await repintar(page);
    await expect(campo).toHaveValue("15");
    expect(await guardado(page)).toBeNull();
  });
}

test("el día escrito no pasa a otra línea ni a otra partida, y no vuelve al abrir la primera de nuevo", async ({ page }) => {
  test.setTimeout(150000);
  await abrir(page, "/index.html#plan");
  await page.evaluate(() => {
    customPlanningRows.push({ id: "e2e-seguro-moto", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Seguro de la moto", monthKey: monthKey(addMonths(new Date(), 1)), plannedValue: 90 });
    refreshAllSectionsAfterDataChange();
  });
  const coche = abiertaDe(page, "Seguro del coche"), moto = abiertaDe(page, "Seguro de la moto");
  await expect(moto).toBeVisible({ timeout: 15000 });
  if (!(await coche.locator("[data-agenda-fijar-dia]").isVisible())) {
    await coche.locator(".prev-v2-agenda-linea").click();
    await coche.locator("[data-agenda-fijar] > summary").click();
  }
  await coche.locator("[data-agenda-fijar-dia]").fill("22");
  await moto.locator(".prev-v2-agenda-linea").click();
  await repintar(page);
  await moto.locator("[data-agenda-fijar] > summary").click();
  await expect(moto.locator("[data-agenda-fijar-dia]")).toHaveValue("15");
  await coche.locator(".prev-v2-agenda-linea").click();
  await repintar(page);
  await coche.locator("[data-agenda-fijar] > summary").click();
  await expect(coche.locator("[data-agenda-fijar-dia]")).toHaveValue("15");
  expect(await guardado(page)).toBeNull();
});

test("si la previsión cambia con el efecto a la vista, se recalcula y no se guarda nada que no se haya enseñado", async ({ page }) => {
  test.setTimeout(150000);
  const item = await abrir(page, "/index.html#plan");
  await item.locator("[data-prevision-v2-agenda-dia-pedir]").click();
  const vista = item.locator("[data-agenda-fijar='vista']");
  const tabla = vista.locator("[data-prevision-vista-previa] table");
  const antes = await tabla.innerText();
  // Cambia el importe sin que la Agenda se haya repintado todavía, y se pulsa «Aplicar» en ese momento.
  await page.evaluate(() => {
    globalThis.__pintar = globalThis.previsionV2Render;
    globalThis.previsionV2Render = () => true;
    customPlanningRows.push({ id: "e2e-otro", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "Otro gasto", monthKey: monthKey(addMonths(new Date(), 1)), plannedValue: 900 });
    refreshAllSectionsAfterDataChange();
  });
  const huella = await page.evaluate(() => previsionV2VistaHuella());
  await page.waitForFunction((h) => previsionV2VistaHuella() !== h || customPlanningRows.length, huella);
  await page.waitForTimeout(1500);
  await page.evaluate(() => { globalThis.previsionV2Render = globalThis.__pintar; });
  await vista.locator("[data-prevision-v2-dia-aplicar]").click();
  expect(await guardado(page), "el primer toque enseña lo nuevo, no guarda").toBeNull();
  await expect(vista.locator("summary")).toBeFocused();
  expect(await tabla.innerText()).not.toBe(antes);
  await vista.locator("[data-prevision-v2-dia-aplicar]").click();
  if ((await guardado(page)) === null) await vista.locator("[data-prevision-v2-dia-aplicar]").click(); // si baja del suelo, pide confirmarlo
  await expect.poll(() => guardado(page)).toBe(15);
});

test("si no se puede calcular el efecto, desde la Agenda no se puede aplicar; al volver, sí", async ({ page }) => {
  test.setTimeout(150000);
  const item = await abrir(page, "/index.html#plan");
  await item.locator("[data-prevision-v2-agenda-dia-pedir]").click();
  const vista = item.locator("[data-agenda-fijar='vista']");
  await expect(vista.locator("[data-prevision-v2-dia-aplicar]")).toBeVisible();
  const sinMotor = (si) => page.evaluate((v) => {
    globalThis.__simular ||= globalThis.previsionV2VistaSimular;
    globalThis.previsionV2VistaSimular = v ? () => null : globalThis.__simular;
    previsionV2VistaRecientes = []; previsionV2VistaCache = { key: "", value: null };
  }, si);
  await sinMotor(true);
  await vista.locator("[data-prevision-v2-dia-aplicar]").click();
  await expect(vista).toContainText("Hasta que se pueda, este cambio no se puede aplicar.");
  await expect(vista.locator("[data-prevision-v2-dia-aplicar]")).toHaveCount(0);
  await expect(vista.locator("[data-prevision-v2-dia-cancelar]")).toBeVisible();
  expect(await guardado(page)).toBeNull();
  await sinMotor(false);
  await repintar(page);
  await expect(vista.locator("[data-prevision-v2-dia-aplicar]")).toBeVisible();
  expect(await guardado(page)).toBeNull();
});

/** Dispositivo lento, sin nada calculado y con el cálculo retenido hasta `soltar`. */
const lentoYRetenido = (page) => page.evaluate(() => {
  globalThis.__previsionV2PresupuestoMs = -1;
  if (!previsionV2MotorMedidas()) previsionV2MotorAnotar(5);
  previsionV2VistaRecientes = []; previsionV2VistaCache = { key: "", value: null };
  const original = window.setTimeout;
  globalThis.__retenidos = [];
  window.setTimeout = (f, ms, ...resto) => (ms === 30 ? globalThis.__retenidos.push(f) : original(f, ms, ...resto));
});
const soltar = (page) => page.evaluate(() => { globalThis.__retenidos.splice(0).forEach((f) => f()); });

for (const resultado of ["seguro", "fallido"]) {
  test(`en un dispositivo lento no se puede aplicar antes de ver el efecto; resultado ${resultado}`, { tag: resultado === "seguro" ? ["@safari"] : [] }, async ({ page }) => {
    test.setTimeout(150000);
    const item = await abrir(page, "/index.html#plan");
    await lentoYRetenido(page);
    if (resultado === "fallido") await page.evaluate(() => { globalThis.previsionV2VistaSimular = () => null; });
    await item.locator("[data-prevision-v2-agenda-dia-pedir]").click();
    const vista = item.locator("[data-agenda-fijar='vista']"), aplicar = vista.locator("[data-prevision-v2-dia-aplicar]"), titulo = vista.locator("summary");
    await expect(vista.locator('[data-prevision-vista-previa="calculando"]')).toHaveText("Calculando qué pasará con el suelo…");
    await expect(aplicar).toHaveCount(0);
    await expect(vista.locator("[data-prevision-v2-dia-cancelar]")).toBeVisible();
    await expect(titulo).toBeFocused();
    // Intro, dos veces (pliega y despliega), y un clic en un «Aplicar» de otro momento: nada de eso guarda.
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await page.evaluate(() => {
      const viejo = Object.assign(document.createElement("button"), { type: "button" });
      viejo.dataset.previsionV2DiaAplicar = "";
      document.querySelector('[data-agenda-fijar="vista"] .prev-v2-dia-cambio').append(viejo);
      globalThis.__guardar = globalThis.saveChargeDays; globalThis.__guardados = 0;
      globalThis.saveChargeDays = (...datos) => { globalThis.__guardados += 1; return globalThis.__guardar(...datos); };
      viejo.click();
    });
    expect([await guardado(page), await page.evaluate(() => globalThis.__guardados)]).toEqual([null, 0]);
    await soltar(page);
    await expect(titulo, "al llegar el resultado, el foco no va a «Aplicar»").toBeFocused();
    expect(await guardado(page), "enseñar el resultado no guarda").toBeNull();
    if (resultado === "fallido") {
      await expect(vista).toContainText("Hasta que se pueda, este cambio no se puede aplicar.");
      await expect(aplicar).toHaveCount(0);
    } else {
      await expect(vista.locator("[data-prevision-vista-previa] table")).toBeVisible();
      await aplicar.click();
      if ((await guardado(page)) === null) await aplicar.click(); // si baja del suelo, pide confirmarlo
    }
    await page.reload();
    await page.waitForFunction(() => typeof loadChargeDays === "function");
    expect(await guardado(page)).toBe(resultado === "seguro" ? 15 : null);
  });
}

test("en un dispositivo lento, al llegar el cálculo se enseña solo, sin guardar", async ({ page }) => {
  test.setTimeout(150000);
  const item = await abrir(page, "/index.html#plan");
  await lentoYRetenido(page);
  await item.locator("[data-prevision-v2-agenda-dia-pedir]").click();
  const vista = item.locator("[data-agenda-fijar='vista']");
  await expect(vista.locator('[data-prevision-vista-previa="calculando"]')).toBeVisible();
  await repintar(page);
  await expect(vista.locator('[data-prevision-vista-previa="calculando"]'), "repintar no lo da por visto").toBeVisible();
  await expect(vista.locator("[data-prevision-v2-dia-aplicar]")).toHaveCount(0);
  await soltar(page);
  await expect(vista.locator("[data-prevision-vista-previa] table")).toBeVisible();
  await expect(vista.locator("[data-prevision-v2-dia-aplicar]")).toBeVisible();
  await expect(vista.locator("summary")).toBeFocused();
  expect(await guardado(page)).toBeNull();
  // Fuera de la Agenda, el aviso de mientras se calcula es el de siempre.
  expect(await page.evaluate(() => { previsionV2VistaRecientes = []; previsionV2VistaCache = { key: "", value: null }; return previsionV2VistaPrevia([], isoLocalDate(new Date()), { dias: [["expense|e2e-seguro-coche", 9]], siempre: true }).html; })).toContain("«Aplicar» funciona ya");
});
