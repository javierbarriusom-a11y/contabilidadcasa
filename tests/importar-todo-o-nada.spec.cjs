"use strict";
// Importar guarda todo o nada (22/12/2026, docs/IMPORTACION_APARTE.md), por la pantalla y con el navegador lleno de verdad. Datos INVENTADOS.
const { test, expect } = require("@playwright/test");
const CSV = "Fecha;Concepto;Importe;Saldo\n10/12/2026;SUPERMERCADO FICTICIO;-61,30;938,70\n12/12/2026;CAFETERIA FICTICIA;-3,20;935,50\n";
const NO_GUARDADO = "No se pudo guardar el extracto en este dispositivo. No se ha aplicado ningún cambio. Conserva el archivo y vuelve a intentarlo.";
const listo = (page) => page.waitForFunction(() => typeof datosImportarApply === "function" && canonicalDailyEngineRuns.active?.rows?.length);
const ver = (page) => page.evaluate(() => ({ movimientos: baseData.transactions.filter((t) => /FICTICI/.test(t.movement)).length, lotes: importBatches.length, reglas: Object.keys(movementMappings).length,
  huellas: datosImportarLoadAppliedHashes().length, disco: Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => k !== "finance-e18-local-health" && k !== "relleno").sort()) }));

async function revisar(page, tema = "") {
  await page.goto(`/index.html${tema}#registrar`);
  await listo(page);
  await page.locator('[data-registrar-tab="import"]').click();
  await page.setInputFiles("#registrarImportFileInput", { name: "extracto-ficticio.csv", mimeType: "text/csv", buffer: Buffer.from(CSV) });
  await page.evaluate(() => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); });
}
/** Ocupa todo el sitio que queda, hasta el último carácter. */
const llenar = (page) => page.evaluate(() => {
  let texto = "";
  for (let paso = 4 * 1024 * 1024; paso >= 1; paso = Math.floor(paso / 2)) { try { localStorage.setItem("relleno", texto + "x".repeat(paso)); texto += "x".repeat(paso); } catch { /* no cabe: medio paso */ } }
});

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`sin sitio no cambia nada y se dice junto al botón; con sitio, «Reintentar» importa una vez, a ${width} px`, { tag: width === 390 ? ["@safari"] : [] }, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await revisar(page);
    const importar = page.locator("[data-imp-v2-importar]");
    await page.selectOption("#importarV2Cuenta", { index: 1 });
    await page.waitForTimeout(1500); // lo que la app aplaza al leer el fichero
    await llenar(page);
    const antes = await ver(page);
    await importar.click();
    const aviso = page.locator("#importarV2 [data-importar-fallo]");
    await expect(aviso).toContainText(NO_GUARDADO);
    await expect(aviso).toContainText("Sin espacio en el navegador");
    await expect(aviso).toHaveAttribute("role", "alert");
    await expect(importar).toHaveCount(0);
    await expect(aviso.getByRole("button", { name: "Reintentar" })).toBeFocused();
    expect(await ver(page)).toEqual(antes);
    expect(antes.lotes).toBe(0);
    for (const nombre of ["Reintentar", "Cancelar"]) expect((await aviso.getByRole("button", { name: nombre }).boundingBox()).height).toBeGreaterThanOrEqual(width === 390 ? 44 : 36);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

    // Reintentar sin sitio: lo mismo otra vez. Cancelar: la revisión, con su cuenta elegida.
    await aviso.getByRole("button", { name: "Reintentar" }).click();
    await expect(aviso).toContainText(NO_GUARDADO);
    expect(await ver(page)).toEqual(antes);
    await aviso.getByRole("button", { name: "Cancelar" }).click();
    await expect(aviso).toHaveCount(0);
    await expect(importar).toBeFocused();
    await expect(page.locator("#importarV2Cuenta")).not.toHaveValue("");

    await importar.click();
    await expect(aviso).toContainText(NO_GUARDADO);
    await page.evaluate(() => localStorage.removeItem("relleno"));
    await aviso.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.locator("#importarV2")).toContainText("2 movimientos importados");
    const hecho = async () => { const { movimientos, lotes, huellas } = await ver(page); return [movimientos, lotes, huellas]; };
    expect(await hecho()).toEqual([2, 1, 1]);
    await page.reload(); await listo(page);
    expect(await hecho()).toEqual([2, 1, 1]);
    expect(errores).toEqual([]);
  });
}

test("falle la escritura que falle, el disco y la memoria quedan como estaban", async ({ page }) => {
  await revisar(page);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const foto = () => JSON.stringify([Object.entries({ ...localStorage }).sort(), baseData, importBatches, movementMappings, expenseActuals, state]);
    const antes = foto();
    const poner = Storage.prototype.setItem;
    const malos = [];
    let k = 1;
    for (; k < 60; k += 1) {
      let n = 0;
      Storage.prototype.setItem = function (clave, valor) { n += 1; if (n === k) throw new DOMException("lleno", "QuotaExceededError"); return poner.call(this, clave, valor); };
      let error = null;
      try { FinanceImportarAparte.importar(() => { const x = datosImportarApply(datosImportarSession, { motivo: "Prueba" }); return { terminar: () => x }; }); } catch (e) { error = e; }
      Storage.prototype.setItem = poner;
      if (!error) break;
      if (error.name !== "NoGuardado" || !error.revertido || foto() !== antes) malos.push([k, error.name, error.revertido]);
    }
    return { malos, escrituras: k - 1 };
  });
  expect(r.malos).toEqual([]);
  expect(r.escrituras).toBeGreaterThan(5);
});

test("si ni siquiera se puede volver atrás, no se afirma que no haya cambiado nada", async ({ page }) => {
  await revisar(page);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const poner = Storage.prototype.setItem;
    let n = 0;
    Storage.prototype.setItem = function (clave, valor) { n += 1; if (n > 3) throw new DOMException("denegado", "SecurityError"); return poner.call(this, clave, valor); };
  });
  await page.locator("[data-imp-v2-importar]").click();
  const aviso = page.locator("#importarV2 [data-importar-fallo]");
  await expect(aviso).toContainText("No se pudo comprobar si el extracto quedó guardado");
  await expect(aviso).not.toContainText("No se ha aplicado");
  await expect(aviso.getByRole("button")).toHaveText(["Recargar"]);
});

test("sin almacén en el navegador se puede revisar, pero no importar", { tag: "@safari" }, async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.getItem = () => { throw new DOMException("denegado", "SecurityError"); }; Storage.prototype.setItem = () => { throw new DOMException("denegado", "SecurityError"); }; });
  await revisar(page);
  const pantalla = page.locator("#importarV2");
  await expect(pantalla.locator("[data-importar-fallo]")).toContainText("Este navegador no permite guardar el extracto con seguridad.");
  await expect(pantalla).toContainText("SUPERMERCADO FICTICIO");
  await expect(pantalla.getByRole("button", { name: "Importar", exact: true })).toBeDisabled();
});

test("el asistente de siempre da el mismo aviso y también reintenta", async ({ page }) => {
  await revisar(page);
  await page.waitForTimeout(1500);
  await page.locator("[data-imp-v2-clasico]").click();
  await page.evaluate(() => { datosImportarSession.step = 4; renderDatosImportar(); });
  await llenar(page);
  await page.getByRole("button", { name: "Incorporar al plan" }).click();
  const aviso = page.locator("[data-importar-fallo]").filter({ visible: true }).last();
  await expect(aviso).toContainText(NO_GUARDADO);
  await expect(page.locator('[data-importar-fallo][role="alert"]'), "con las dos vistas abiertas se anuncia una vez").toHaveCount(1);
  await page.evaluate(() => localStorage.removeItem("relleno"));
  await aviso.getByRole("button", { name: "Reintentar" }).click();
  await expect.poll(() => page.evaluate(() => importBatches.length)).toBe(1);
});

test("con el historial de cambios encendido (?v3=1) la vuelta atrás también cabe, y al importar se anota una vez", async ({ page }) => {
  await page.goto("/index.html?v3=1#registrar");
  await listo(page);
  await page.locator('[data-registrar-tab="import"]').click();
  await page.evaluate(() => { movementMappings["ficticia previa"] = { kind: "expense", rowKey: seriesKeyForRow(availableSeriesRows("expense")[0]), updatedAt: "2026-12-01T09:00:00.000Z" }; saveMovementMappings(); });
  const filas = Array.from({ length: 25 }, (_, i) => `${String((i % 20) + 1).padStart(2, "0")}/12/2026;COMERCIO FICTICIO ${i};-${i + 1},00;`).join("\n");
  await page.setInputFiles("#registrarImportFileInput", { name: "extracto-ficticio.csv", mimeType: "text/csv", buffer: Buffer.from(`Fecha;Concepto;Importe;Saldo\n${filas}\n`) });
  await page.locator("[data-imp-v2-importar]").waitFor();
  await page.evaluate(() => { const rowKey = seriesKeyForRow(availableSeriesRows("expense")[0]); datosImportarSession.rows.slice(0, 5).forEach((row) => { row.decision = { tipo: "otra-partida", rowKey }; }); datosImportarPersistDraft(); });
  await page.waitForTimeout(1500);
  await llenar(page);
  const intentar = () => page.evaluate(() => {
    const disco = () => JSON.stringify(Object.entries({ ...localStorage }).sort());
    const antes = disco();
    try { FinanceImportarAparte.importar(() => datosImportarApply(datosImportarSession, { motivo: "Prueba" })); return { hecho: true }; } catch (e) { return { nombre: e.name, revertido: e.revertido, igual: disco() === antes }; }
  });
  expect(await intentar()).toEqual({ nombre: "NoGuardado", revertido: true, igual: true });
  await page.evaluate(() => localStorage.removeItem("relleno"));
  const lineas = () => page.evaluate(() => JSON.parse(localStorage.getItem("historial-cambios") || "[]").filter((l) => l.almacen === "movementMappings").length);
  const previas = await lineas();
  expect(await intentar()).toEqual({ hecho: true });
  expect(await lineas()).toBeGreaterThan(previas);
});

test("un error de la app no se presenta como falta de sitio ni invita a repetir", async ({ page }) => {
  await revisar(page);
  await page.waitForTimeout(1500);
  const antes = await ver(page);
  await page.evaluate(() => { globalThis.applyMovementMappingsToActuals = () => { throw new TypeError("fallo ficticio"); }; });
  await page.locator("[data-imp-v2-importar]").click();
  const aviso = page.locator("#importarV2 [data-importar-fallo]");
  await expect(aviso).toContainText("La app no ha podido procesar este extracto. No se ha aplicado ningún cambio.");
  await expect(aviso.getByRole("button")).toHaveText(["Cancelar"]);
  expect(await ver(page)).toEqual(antes);
});

test("si el navegador deja leer pero no escribir, queda en solo revisión", async ({ page }) => {
  await revisar(page);
  await page.waitForTimeout(1500);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("denegado", "SecurityError"); }; });
  await page.locator("[data-imp-v2-importar]").click();
  const aviso = page.locator("#importarV2 [data-importar-fallo]");
  await expect(aviso).toContainText("Este navegador no permite guardar el extracto con seguridad.");
  await expect(aviso).toBeFocused();
  await page.evaluate(() => { datosImportarSession.rows[0].duplicateDecision = "duplicado"; renderDatosImportar(); });
  await expect(aviso, "cambiar una fila no lo arregla").toBeVisible();
  await expect(page.locator("#importarV2").getByRole("button", { name: "Importar", exact: true })).toBeDisabled();
});

test("cambiar las filas con el aviso abierto devuelve el botón normal con sus bloqueos", async ({ page }) => {
  await revisar(page);
  await page.waitForTimeout(1500);
  await llenar(page);
  await page.locator("[data-imp-v2-importar]").click();
  await expect(page.locator("#importarV2 [data-importar-fallo]")).toBeVisible();
  await page.evaluate(() => { datosImportarSession.rows.forEach((row) => { row.duplicateDecision = "duplicado"; }); renderDatosImportar(); });
  await expect(page.locator("#importarV2 [data-importar-fallo]")).toHaveCount(0);
  await expect(page.locator("[data-imp-v2-importar]")).toBeDisabled();
});

test("si falla el guardado, las respuestas de «¿Ya los tienes?» y «Guardar solo uno» se conservan; al cambiarlas vuelve el botón normal", { tag: "@safari" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await revisar(page);
  const fila = "12/12/2026;CAFETERIA FICTICIA;-3,20\n";
  const cargar = async (filas) => { // sin saldo: con saldo la app reconoce lo guardado y no pregunta
    await page.locator("#importarV2 [data-imp-v2-otro]").click();
    await page.setInputFiles("#registrarImportFileInput", { name: "otro.csv", mimeType: "text/csv", buffer: Buffer.from(`Fecha;Concepto;Importe\n${filas}`) });
  };
  await cargar(fila);
  await page.selectOption("#importarV2Cuenta", "CaixaBank");
  await page.locator("[data-imp-v2-importar]").click();
  await expect(page.locator("#importarV2")).toContainText("1 movimiento importado");
  await cargar(`${fila}14/12/2026;PAN FICTICIO;-2,00\n14/12/2026;PAN FICTICIO;-2,00\n`);
  await page.selectOption("#importarV2Cuenta", "CaixaBank");
  const dudosas = page.locator('#importarV2 [data-imp-rep-tarjeta="dudosas"]');
  const mismo = dudosas.getByRole("radio", { name: /Es el mismo/ });
  await mismo.check();
  await page.waitForTimeout(1500);
  await llenar(page);
  await page.locator("[data-imp-v2-importar]").click();
  const aviso = page.locator("#importarV2 [data-importar-fallo]");
  await expect(aviso).toContainText(NO_GUARDADO);
  await expect(mismo).toBeChecked();
  const tapado = () => aviso.getByRole("button", { name: "Reintentar" }).evaluate((b) => { const r = b.getBoundingClientRect(); return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 2)); });
  await expect.poll(tapado, "la barra de abajo no tapa «Reintentar» (el desplazamiento es suave)").toBe(false);
  await page.evaluate(() => localStorage.removeItem("relleno"));
  await page.locator('#importarV2 [data-imp-rep-tarjeta="identicos"]').getByRole("radio", { name: /Guardar solo uno/ }).check();
  await expect(aviso).toHaveCount(0);
  await page.locator("[data-imp-v2-importar]").click();
  await expect(page.locator("#importarV2")).toContainText("importado");
  expect(await page.evaluate(() => baseData.transactions.filter((t) => /FICTICI/.test(t.movement)).map((t) => t.movement).sort())).toEqual(["CAFETERIA FICTICIA", "PAN FICTICIO"]);
});

test("reintentar cuando lo guardado ha cambiado: no importa, y el foco va a la pregunta nueva", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await revisar(page);
  await page.locator("#importarV2 [data-imp-v2-otro]").click();
  await page.setInputFiles("#registrarImportFileInput", { name: "otro.csv", mimeType: "text/csv", buffer: Buffer.from("Fecha;Concepto;Importe\n12/12/2026;CAFETERIA FICTICIA;-3,20\n") });
  await page.selectOption("#importarV2Cuenta", "CaixaBank");
  await page.waitForTimeout(1500);
  await llenar(page);
  await page.locator("[data-imp-v2-importar]").click();
  await expect(page.locator("#importarV2 [data-importar-fallo]")).toContainText(NO_GUARDADO);
  await page.evaluate(() => { localStorage.removeItem("relleno"); baseData.transactions = [...baseData.transactions, { ...datosImportarSession.rows[0].transaction, account: "CaixaBank" }]; });
  await page.locator("#importarV2").getByRole("button", { name: "Reintentar" }).click();
  await expect(page.locator('#importarV2 [data-imp-rep-tarjeta="dudosas"] input').first()).toBeFocused();
  await expect(page.locator("[data-imp-v2-importar]")).toBeDisabled();
  expect((await ver(page)).lotes).toBe(0);
});

test("lo que pasa mientras espera su turno: si cambia la cuenta o la revisión no importa; si se edita otra cosa, se conserva; pulsar dos veces importa una", async ({ page }) => {
  await revisar(page);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(async () => {
    const session = datosImportarSession;
    const foto = () => JSON.stringify([Object.entries({ ...localStorage }).filter(([k]) => datoDelHogar(k) && !k.startsWith("canonical")).sort(), importBatches, baseData.transactions.length]);
    let subidas = 0;
    queueRemoteSave = () => { subidas += 1; };
    const probar = async (durante, deshacer) => {
      const antes = foto();
      const fin = datosImportarIncorporar(session, "Prueba ficticia");
      durante(); await fin;
      const sinReintento = !session.fallo && !document.querySelector("[data-importar-fallo-accion=reintentar]");
      deshacer();
      return [foto() === antes, subidas, datosImportarSession === session, sinReintento];
    };
    const fila = session.rows[0], decision = fila.decision;
    const cuenta = await probar(() => { remoteUser = { id: "otra-cuenta" }; }, () => { remoteUser = null; });
    const banco = session.fileMeta.bankAccount;
    const cambioBanco = await probar(() => { session.fileMeta.bankAccount = "otra"; }, () => { session.fileMeta.bankAccount = banco; });
    const revision = await probar(() => { fila.decision = "otra"; }, () => { fila.decision = decision; });
    const fin = [datosImportarIncorporar(session, "Prueba ficticia"), datosImportarIncorporar(session, "Prueba ficticia")];
    customPlanningRows.push({ id: "escrita-mientras", custom: true, kind: "expense", sectionName: "Gastos fijos", monthKey: "2027-02", label: "Ficticia", plannedValue: 1 }); saveCustomPlanningRows();
    await Promise.all(fin);
    return { cuenta, cambioBanco, revision, lotes: importBatches.length, sesion: datosImportarSession, resultado: datosImportarLastResult.imported, guardada: localStorage.getItem(storageKey("customPlanningRows")).includes("escrita-mientras") };
  });
  expect(r).toEqual({ cuenta: [true, 0, true, true], cambioBanco: [true, 0, true, true], revision: [true, 0, true, true], lotes: 1, sesion: null, resultado: 2, guardada: true });
});

test("un lote solapado conserva los 830 anteriores y reintenta solo los 30 nuevos", async ({page}) => {
  test.setTimeout(150000);
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00+01:00"));
  await page.goto("/index.html#registrar");
  await listo(page);
  await page.locator('[data-registrar-tab="import"]').click();
  await page.evaluate(() => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); });
  const filas = Array.from({length:860}, (_, i) => {
    const fecha = new Date(Date.UTC(2025,11,23+Math.floor(i*373/859))).toISOString().slice(0,10).split("-").reverse().join("/");
    return fecha+";FICTICIO "+i+";-1,00;"+(9999-i)+",00";
  });
  async function subir(n) {
    const csv = "Fecha;Concepto;Importe;Saldo\n"+filas.slice(0,n).join("\n");
    await page.setInputFiles("#registrarImportFileInput",{name:"lote"+n+".csv",mimeType:"text/csv",buffer:Buffer.from(csv)});
    await page.selectOption("#importarV2Cuenta",{index:1});
    await page.waitForTimeout(1800);
  }
  const incorporar = page.locator("[data-imp-v2-importar]");
  await subir(830);
  await incorporar.click();
  await page.waitForFunction(()=>importBatches.length===1);
  await page.locator("#importarV2 [data-imp-v2-otro]").click();
  await subir(860);
  await expect(incorporar).toContainText("30 movimientos nuevos");
  const antes = await ver(page);
  expect(antes.movimientos).toBe(830);
  await llenar(page);
  await incorporar.click();
  const aviso = page.locator("#importarV2 [data-importar-fallo]");
  await expect(aviso).toContainText("Sin espacio en el navegador",{timeout:30000});
  expect(await ver(page)).toEqual(antes);
  await page.evaluate(()=>localStorage.removeItem("relleno"));
  await aviso.getByRole("button",{name:"Reintentar"}).click();
  await page.waitForFunction(()=>importBatches.length===2);
  const nombres = () => page.evaluate(()=>baseData.transactions.map(t=>t.movement).filter(m=>/^FICTICIO \d+$/.test(m)).sort());
  const esperados = filas.map((_,i)=>"FICTICIO "+i).sort();
  expect(await nombres()).toEqual(esperados);
  await page.reload();
  await listo(page);
  expect(await nombres()).toEqual(esperados);
});

const XLSX = require("../vendor/xlsx.full.min.js");
const C = ["Fecha", "Movimiento", "Importe", "Saldo"];
const MIXTO = { Enero: [C, ["10/12/2026", "LUZ FICTICIA", -61.3, 938.7], ["10/12/2026", "LUZ FICTICIA", -61.3, 877.4]], Febrero: [["FECHA", "MOVIMIENTO", "IMPORTE", "SALDO"], ["12/12/2026", "AGUA FICTICIA", -3.2, 874.2]] };
const SIN_LEER = { Marzo: [["Fecha", "Descripción", "Importe", "Saldo"], ["14/12/2026", "GAS FICTICIO", -9, 865.2]] };
function excel(hojas) {
  const libro = XLSX.utils.book_new();
  Object.entries(hojas).forEach(([hoja, filas]) => XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(filas), hoja));
  return { name: "mixto.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from(XLSX.write(libro, { type: "array", bookType: "xlsx" })) };
}
async function abrirImportar(page, tema = "") {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/index.html${tema}#registrar`);
  await listo(page);
  await page.locator('[data-registrar-tab="import"]').click();
  await page.evaluate(() => { globalThis.requestOperationConfirmation = async () => ({ reason: "Prueba ficticia" }); });
}
const ficticios = (page) => page.evaluate(() => baseData.transactions.filter((t) => /FICTICI/.test(t.movement)).map((t) => [t.date, t.movement, t.amount, t.balance]).sort((a, b) => b[3] - a[3]));
const ESPERADAS = [["2026-12-10", "LUZ FICTICIA", -61.3, 938.7], ["2026-12-10", "LUZ FICTICIA", -61.3, 877.4], ["2026-12-12", "AGUA FICTICIA", -3.2, 874.2]];
const cobertura = (page) => page.evaluate(() => ({ registrado: FinanceCobertura.leer().ranges.map((r) => r.source), visto: FinanceCanonicalLedgerCoverage.covers(FinanceCobertura.efectivos(), "CaixaBank", "2026-12-10", "2026-12-12") }));

test("libro mixto bien leído: entra entero, sin pasos de más, y cubre el periodo", async ({ page }) => {
  await abrirImportar(page);
  await page.setInputFiles("#registrarImportFileInput", excel(MIXTO));
  await page.selectOption("#importarV2Cuenta", "CaixaBank");
  await expect(page.locator("[data-importar-parcial]")).toHaveCount(0);
  await page.locator("[data-imp-v2-importar]").click();
  await page.waitForFunction(() => importBatches.length === 1);
  expect(await ficticios(page)).toEqual(ESPERADAS);
  expect(await cobertura(page)).toEqual({ registrado: ["declarado"], visto: true });
});

test("lectura parcial: dice qué falta y pide confirmarlo; cancelar no escribe, cambiar la revisión lo vuelve a pedir y el periodo no queda cubierto", { tag: "@safari" }, async ({ page }) => {
  await abrirImportar(page);
  const foto = () => page.evaluate(() => JSON.stringify([baseData.transactions, importBatches, FinanceCobertura.leer(), movementMappings]));
  const libro = excel({ ...MIXTO, ...SIN_LEER }), importar = page.locator("[data-imp-v2-importar]"), acepto = page.locator("#importarV2 [data-importar-parcial-acepto]");
  await page.evaluate(() => FinanceCobertura.asegurar());
  const antes = await foto();
  await page.setInputFiles("#registrarImportFileInput", libro);
  await expect(page.locator("#importarV2 [data-importar-parcial]")).toContainText("La hoja «Marzo» tiene Fecha e Importe, pero no se ha leído");
  await expect(importar).toBeDisabled();
  await expect(page.locator("#importarV2Bloqueo")).toContainText("confirma lo que queda fuera");
  await page.evaluate(() => handleDatosImportarConfirmar()); // ni por otro camino
  await page.locator("#importarV2 [data-imp-v2-otro]").click();
  expect(await foto()).toBe(antes);

  await page.setInputFiles("#registrarImportFileInput", libro);
  await acepto.check();
  await expect(acepto).toBeFocused();
  await expect(importar).toBeEnabled();
  await page.selectOption("#importarV2Cuenta", "CaixaBank"); // cambia la revisión
  await expect(acepto).not.toBeChecked();
  await expect(importar).toBeDisabled();
  await acepto.check();
  await expect(page.locator("[data-cob-tras]")).toContainText("no se dará por cubierto en CaixaBank");
  await llenar(page);
  await importar.click();
  await expect(page.locator("#importarV2 [data-importar-fallo]")).toContainText("No se ha aplicado ningún cambio", { timeout: 30000 });
  expect(await ficticios(page)).toEqual([]);
  await page.evaluate(() => localStorage.removeItem("relleno"));
  await page.locator("#importarV2 [data-importar-fallo]").getByRole("button", { name: "Reintentar" }).click();
  await page.waitForFunction(() => importBatches.length === 1);
  for (let vez = 0; vez < 2; vez += 1) {
    if (vez) { await page.reload(); await listo(page); }
    expect(await ficticios(page)).toEqual(ESPERADAS);
    expect(await cobertura(page)).toEqual({ registrado: ["parcial"], visto: false });
  }
});

test("el asistente de siempre pide la misma confirmación", async ({ page }) => {
  await abrirImportar(page, "?tema=clasico");
  await page.setInputFiles("#registrarImportFileInput", excel({ ...MIXTO, ...SIN_LEER }));
  await page.waitForFunction(() => datosImportarSession);
  await page.evaluate(() => { datosImportarSession.rows.forEach((row) => { row.decision = { tipo: "ignorar" }; }); datosImportarSession.step = 4; renderDatosImportar(); });
  const incorporar = page.getByRole("button", { name: "Incorporar al plan" }).filter({ visible: true }), acepto = page.locator("[data-importar-parcial-acepto]").filter({ visible: true });
  await expect(incorporar).toBeDisabled();
  await acepto.check();
  await expect(incorporar).toBeEnabled();
  await incorporar.click();
  await page.waitForFunction(() => importBatches.length === 1);
  expect(await ficticios(page)).toEqual(ESPERADAS);
});

test("dos columnas Importe que discrepan: no se importa nada, ni como extracto ni como libro del plan", async ({ page }) => {
  await abrirImportar(page);
  const antes = await page.evaluate(() => JSON.stringify([baseData, importBatches]));
  for (const [a, b] of [[-7, -8], [-8, -7]]) {
    await page.setInputFiles("#registrarImportFileInput", excel({ Hoja1: [["Fecha", "Movimiento", "Importe", "IMPORTE", "Saldo"], ["10/12/2026", "LUZ FICTICIA", a, b, 993]] }));
    await expect(page.getByText("2 columnas Importe con valores distintos (fila 2").filter({ visible: true }).first()).toBeVisible();
    expect(await page.evaluate(() => datosImportarSession)).toBeNull();
  }
  // El plan: los mismos lectores, hasta su vista previa.
  const plan = await page.evaluate(({ C }) => {
    const hoja = (filas) => XLSX.utils.aoa_to_sheet(filas), libro = (filas) => ({ SheetNames: ["Movimientos_cuenta"], Sheets: { Movimientos_cuenta: hoja(filas) } });
    const r = {};
    try { loadTransactionsFromWorkbook(libro([[...C, "IMPORTE"], ["10/12/2026", "LUZ FICTICIA", -7, 993, -8]]), null, { avisos: [], dudas: [] }); } catch (error) { r.error = error.message; }
    const lectura = { avisos: [], dudas: [] }, transactions = extractoSepararFechas(loadTransactionsFromWorkbook(libro([C, ["10/12/2026", "LUZ FICTICIA", -7, 993], ["11/12/2026", "ROTO FICTICIO", "no consta", 993]]), null, lectura), lectura);
    stageE7Workbook({ ...structuredClone(baseData), transactions }, "plan-ficticio.xlsx", "registrar", lectura);
    const boton = document.getElementById(E7_IMPORT_TARGETS.registrar.confirmWorkbookId), log = document.getElementById(E7_IMPORT_TARGETS.registrar.logId), casilla = log.querySelector("[data-importar-parcial-acepto]");
    r.antes = boton.disabled; r.texto = log.textContent; r.filas = transactions.length;
    casilla.click(); r.marcada = boton.disabled; casilla.click(); r.desmarcada = boton.disabled;
    return r;
  }, { C });
  expect(plan.error).toContain("2 columnas Importe con valores distintos");
  expect(plan.texto).toContain("no consta");
  expect([plan.filas, plan.antes, plan.marcada, plan.desmarcada]).toEqual([1, true, false, true]);
  expect(await page.evaluate(() => JSON.stringify([baseData, importBatches]))).toBe(antes);
});

test("en Safari las pruebas corren de verdad con movimiento reducido, sin desplazamiento animado", { tag: "@safari" }, async ({ page }, info) => {
  test.skip(info.project.name !== "safari", "Solo lo pide el proyecto de Safari");
  await page.goto("/index.html");
  expect(await page.evaluate(() => [matchMedia("(prefers-reduced-motion: reduce)").matches, getComputedStyle(document.documentElement).scrollBehavior])).toEqual([true, "auto"]);
});
