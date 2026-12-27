"use strict";
// Núcleo de «apartar los datos al cambiar de cuenta» en un navegador de verdad: IndexedDB, cierre de la página y dos pestañas (27/12/2026, #975). Datos FICTICIOS; la app no carga el módulo.
const { test, expect } = require("@playwright/test");
const path = require("node:path");

const MODULO = path.join(__dirname, "..", "cuenta-apartada.js");
const DE_A = { "projects:demo": "[de A]", "month-letters:demo": "carta de A · ñ € 🙂", "financeDashboard:workbookOverride:v1": "x".repeat(900000), "pestana-copia": "1|a|si" };
const RESTO = { "sb-ficticio-auth-token": "credencial", "otra-web": "ajena", "tema-preferencia": "tabler" };
/** Una página del mismo origen sin la app: solo el módulo. */
async function abrir(context) {
  const page = await context.newPage();
  await page.route("**/vacia.html", (ruta) => ruta.fulfill({ contentType: "text/html", body: "<!doctype html><title>vacía</title>" }));
  await page.goto("/vacia.html");
  await page.addScriptTag({ path: MODULO });
  await page.evaluate(() => {
    window.nucleo = (sesion, almacen = {}) => FinanceCuentaApartada.crear({ storage: localStorage, almacen: { ...FinanceCuentaApartada.almacenIndexedDb(), ...almacen }, sesion: () => sesion });
    window.propias = () => Object.fromEntries(Object.keys(localStorage).filter((k) => FinanceCuentaApartada.clase(k) === "propia").map((k) => [k, localStorage.getItem(k)]));
  });
  return page;
}
const sembrar = (page) => page.evaluate((datos) => { Object.entries(datos).forEach(([k, v]) => localStorage.setItem(k, v)); }, { ...DE_A, ...RESTO, "dueno-del-dispositivo": "a" });
const propias = (page) => page.evaluate(() => window.propias());
test.use({ serviceWorkers: "block" });

test("A → B → A en IndexedDB: byte a byte, y lo que no es nuestro sigue igual @safari", async ({ context }) => {
  const page = await abrir(context);
  await sembrar(page);
  expect(await page.evaluate(() => nucleo("b").cambiar({ a: "b" }))).toEqual({ dueno: "b", otraSesion: false });
  expect(await propias(page)).toEqual({});
  await page.evaluate(() => localStorage.setItem("payslips:demo", "[de B]"));
  expect(await page.evaluate(() => nucleo("a").resumen())).toMatchObject([{ titular: "a", claves: 4, comprobado: true, tardias: 0 }]);
  await page.evaluate(() => nucleo("a").cambiar({ a: "a" }));
  expect(await propias(page)).toEqual(DE_A);
  expect(await page.evaluate((claves) => Object.fromEntries(claves.map((k) => [k, localStorage.getItem(k)])), Object.keys(RESTO))).toEqual(RESTO);
  expect(await page.evaluate(() => nucleo("a").resumen())).toMatchObject([{ titular: "b", claves: 1 }]);
});

for (const paso of [1, 2, 3]) {
  test(`la página se cierra en la escritura ${paso} de IndexedDB: al abrir otra se termina y no falta nada @safari`, async ({ context }) => {
    const page = await abrir(context);
    await sembrar(page);
    await page.evaluate((cual) => {
      const real = FinanceCuentaApartada.almacenIndexedDb();
      let veces = 0;
      const escribir = async (que) => { veces += 1; if (veces === cual) { window.parada = true; await new Promise(() => {}); } return real.escribir(que); };
      void nucleo("b", { escribir }).cambiar({ a: "b" });
    }, paso);
    await page.waitForFunction(() => window.parada);
    await page.close();
    const otra = await abrir(context);
    expect(await otra.evaluate(() => nucleo("b").pendiente())).toBe(true);
    expect(await otra.evaluate(() => nucleo("b").reanudar())).toEqual({ dueno: "b", otraSesion: false });
    expect([await propias(otra), await otra.evaluate(() => nucleo("b").pendiente())]).toEqual([{}, false]);
    await otra.evaluate(() => nucleo("a").cambiar({ a: "a" }));
    expect(await propias(otra)).toEqual(DE_A);
  });
}

test("otra pestaña escribe después de apartar: se conserva con lo de A y B no lo ve @safari", async ({ context }) => {
  const [page, congelada] = [await abrir(context), await abrir(context)];
  await sembrar(page);
  await page.evaluate(() => {
    const real = FinanceCuentaApartada.almacenIndexedDb();
    const seguir = new Promise((ok) => { window.seguir = ok; });
    const escribir = async (que) => { await real.escribir(que); if (que.poner.some(([, valor]) => valor.fase === "apartado")) { window.parada = true; await seguir; } };
    window.hecho = nucleo("b", { escribir }).cambiar({ a: "b" });
  });
  await page.waitForFunction(() => window.parada);
  await congelada.evaluate(() => localStorage.setItem("projects:demo", "[tardío de A]"));
  await expect.poll(() => page.evaluate(() => localStorage.getItem("projects:demo"))).toBe("[tardío de A]");
  await page.evaluate(async () => { window.seguir(); await window.hecho; });
  expect(await propias(page)).toEqual({});
  expect(await page.evaluate(() => nucleo("b").resumen())).toMatchObject([{ titular: "a", claves: 4, tardias: 1 }]);
});

test("sin IndexedDB no se cambia nada @safari", async ({ context }) => {
  const page = await abrir(context);
  await sembrar(page);
  const error = await page.evaluate(() => {
    const almacen = FinanceCuentaApartada.almacenIndexedDb({ open() { throw new Error("no disponible"); } });
    return nucleo("b", almacen).cambiar({ a: "b" }).then(() => null, (e) => [e.motivo, e.aSalvo]);
  });
  expect([error, await propias(page)]).toEqual([["comprobar", false], DE_A]);
});
