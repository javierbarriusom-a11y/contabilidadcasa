"use strict";

// Solo datos sintéticos. El segundo editor guarda de verdad en IndexedDB.
// No se esperan eventos de storage ni se abre la aplicación.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium, webkit } = require("playwright");

async function probar(motor) {
  const browser = await motor.launch({ executablePath: motor === chromium ? process.env.PLAYWRIGHT_CHROMIUM_PATH : motor.executablePath() });
  try {
    const contexto = await browser.newContext({ serviceWorkers: "block" });
    await contexto.route("**/*", (ruta) => ruta.fulfill({ contentType: "text/html", body: "<!doctype html><title>Prueba</title>" }));
    const a = await contexto.newPage(), b = await contexto.newPage();
    for (const pagina of [a, b]) {
      await pagina.goto("https://resolver.invalid/");
      for (const archivo of ["pestana-tres-versiones.js", "pestana-contratos.js", "pestana-transaccion.js", "pestana-resolver.js"]) {
        await pagina.addScriptTag({ path: path.join(__dirname, "..", archivo) });
      }
      await pagina.evaluate(async () => {
        window.permite = () => true;
        window.base = { titular: "A", libro: "demo", generacion: "g1", unidad: "prueba", revision: "r1", dato: { estado: "valor", valor: 1 } };
        window.almacen = await window.FinanceTransaccion.abrir(window.base, window.permite);
        window.abrir = (base, valor) => window.FinanceResolverPestana.abrir({
          almacen: window.almacen, base, local: { ...base, dato: { estado: "valor", valor } }, permite: window.permite,
        });
      });
    }
    const editar = (n) => b.evaluate(async (valor) => {
      const base = (await window.almacen.leer()).version;
      const vista = await window.abrir(base, valor);
      return vista.elegir("propuesta");
    }, n);
    const leer = () => b.evaluate(async () => (await window.almacen.leer()).version);
    assert.equal((await a.evaluate(() => window.almacen.iniciar(window.base))).estado, "inicializada");
    const segunda = await editar(3);
    assert.equal(segunda.estado, "guardada");
    assert.equal(await a.evaluate(async () => (await window.abrir(window.base, 2)).cancelar().estado), "cancelada");
    assert.equal((await leer()).revision, segunda.revision);
    await a.evaluate(async () => { window.vista = await window.abrir(window.base, 2); });
    const tercera = await editar(4);
    const cambio = await a.evaluate(async () => {
      const vista = await window.vista.elegir("local");
      window.revisada = vista;
      return [vista.estado, vista.actualizada, vista.revision, vista.local.valor, vista.guardada.valor];
    });
    assert.deepEqual(cambio, ["conflicto", true, tercera.revision, 2, 4]);
    assert.equal((await leer()).revision, tercera.revision);
    const final = await a.evaluate(() => window.revisada.elegir("local"));
    assert.equal(final.estado, "guardada");
    const actual = await leer();
    assert.equal(actual.revision, final.revision);
    assert.equal(actual.dato.valor, 2);
    console.log(motor.name(), "OK");
  } finally { await browser.close(); }
}
(async () => { for (const motor of [chromium, webkit]) await probar(motor); })().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
