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

test("entregas tardías en IndexedDB: dos pestañas a la vez, cierre y A → B → A @safari", async ({ context }) => {
  const [page, otra] = [await abrir(context), await abrir(context)];
  await sembrar(page);
  const entregar = (p, cambio, valor) => p.evaluate(([c, v]) => navigator.locks.request("prueba-turno", () => nucleo("a").entregar([{ titular: "a", libro: "demo", generacion: "g1", cambio: c, clave: "projects:demo", valor: v }])), [cambio, valor]);
  const [una, dos] = await Promise.all([entregar(page, "c1", "[1]"), entregar(otra, "c1", "[2]")]); // el mismo cambio, distinto: quedan los dos
  expect(una).not.toEqual(dos);
  expect(await entregar(otra, "c1", "[1]"), "repetido: el mismo").toEqual(una);
  await otra.close();
  await page.evaluate(() => nucleo("b").cambiar({ a: "b" }));
  expect(await page.evaluate(() => nucleo("b").entregas("a").then(() => "se ven", (e) => e.motivo))).toBe("dueno");
  await page.evaluate(() => nucleo("a").cambiar({ a: "a" }));
  expect(await propias(page)).toEqual(DE_A);
  expect((await page.evaluate(() => nucleo("a").entregas("a"))).map((x) => x.valor).sort()).toEqual(["[1]", "[2]"]);
});

test("entregas tardías: una escritura que se cancela no deja nada a medias y se puede repetir @safari", async ({ context }) => {
  const page = await abrir(context);
  await sembrar(page);
  const lote = (page_) => page_.evaluate(() => nucleo("a").entregar(["c1", "c2"].map((cambio) => ({ titular: "a", libro: "demo", generacion: "g1", cambio, clave: "projects:demo", valor: cambio }))).then((ids) => ids.length, (e) => e.motivo));
  await page.evaluate(() => {
    const real = IDBObjectStore.prototype.add;
    let veces = 0;
    IDBObjectStore.prototype.add = function add(valor) { veces += 1; if (veces === 2) { IDBObjectStore.prototype.add = real; throw new DOMException("lleno", "QuotaExceededError"); } return real.call(this, valor); };
  });
  expect(await lote(page)).toBe("entregar");
  expect(await page.evaluate(() => nucleo("a").entregas("a"))).toEqual([]);
  expect(await lote(page)).toBe(2);
  expect(await page.evaluate(() => nucleo("a").entregas("a").then((x) => x.length))).toBe(2);
});

test("una retirada repetida desde otra pestaña, también tras cerrar y abrir, no se lleva la entrega nueva @safari", async ({ context }) => {
  const [page, otra] = [await abrir(context), await abrir(context)];
  await sembrar(page);
  const entregar = (p, valor) => p.evaluate((v) => nucleo("a").entregar([{ titular: "a", libro: "demo", generacion: "g1", cambio: "c1", clave: "projects:demo", valor: v }]), valor);
  const retirar = (p, ids) => p.evaluate((lista) => nucleo("a").retirarEntregas("a", lista), ids);
  const quedan = (p) => p.evaluate(() => nucleo("a").entregas("a").then((x) => x.map(({ valor }) => valor)));
  const vieja = await entregar(page, "[X]");
  await retirar(page, vieja);
  await entregar(page, "[Y]");
  await retirar(otra, vieja);
  expect(await quedan(otra)).toEqual(["[Y]"]);
  await Promise.all([page.close(), otra.close()]);
  const nueva = await abrir(context);
  const zeta = await entregar(nueva, "[Z]");
  await retirar(nueva, [...vieja, ...zeta]);
  expect(await quedan(nueva)).toEqual(["[Y]"]);
});

test("una base de la versión anterior, sin «entregas», se amplía y conserva lo apartado @safari", async ({ context }) => {
  const page = await abrir(context);
  await sembrar(page);
  await page.evaluate(() => new Promise((ok, no) => {
    const peticion = indexedDB.open("finanzas-casa-cuentas", 1);
    peticion.onupgradeneeded = () => ["apartados", "diario"].forEach((a) => peticion.result.createObjectStore(a, { keyPath: "id" }));
    peticion.onerror = () => no(peticion.error);
    peticion.onsuccess = () => {
      const t = peticion.result.transaction("apartados", "readwrite");
      const datos = { "payslips:demo": "[de B]" };
      t.objectStore("apartados").put({ id: "previo", titular: "b", creado: "2026-12-01", comprobado: true, datos, inventario: FinanceCuentaApartada.inventario(datos), tardias: [] });
      t.oncomplete = () => { peticion.result.close(); ok(); };
    };
  }));
  await page.evaluate(() => nucleo("a").entregar([{ titular: "a", libro: "demo", generacion: "g1", cambio: "c1", clave: "projects:demo", valor: "[1]" }]));
  await page.evaluate(() => nucleo("b").cambiar({ a: "b" }));
  expect(await propias(page)).toEqual({ "payslips:demo": "[de B]" });
});
