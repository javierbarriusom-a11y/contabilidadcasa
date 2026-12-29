"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium, webkit } = require("playwright");

async function probar(motor) {
  const navegador = await motor.launch({ executablePath: motor === chromium ? process.env.PLAYWRIGHT_CHROMIUM_PATH : motor.executablePath() });
  try {
    const contexto = await navegador.newContext({ serviceWorkers: "block", viewport: { width: 360, height: 740 } });
    await contexto.route("**/*", (ruta) => ruta.fulfill({
      contentType: "text/html", body: '<!doctype html><html lang="es"><title>Prueba</title><button id="inicio">Saldos</button></html>',
    }));
    const b = await contexto.newPage(), a = await contexto.newPage();
    for (const p of [b, a]) {
      p.setDefaultTimeout(5000);
      await p.goto("https://saldos.invalid/");
      for (const archivo of ["pestana-tres-versiones.js", "pestana-transaccion.js", "pestana-resolver.js", "pestana-saldos-dialogo.js"]) {
        await p.addScriptTag({ path: path.join(__dirname, "..", archivo) });
      }
      await p.evaluate(async () => {
        window.version = (n) => ({ titular: "A", libro: "demo", generacion: "g", unidad: "balanceSettings", revision: "r1",
          dato: { estado: "valor", valor: { balanceDate: "2026-12-29", balanceMode: "manual", manualCaixaBalance: n,
            manualInitialCash: n, efectivoBalance: 0 } } });
        window.almacen = await window.FinanceTransaccion.abrir(window.version(1), () => true);
      });
    }
    await a.addStyleTag({ path: path.join(__dirname, "..", "pestana-saldos-dialogo.css") });
    await a.addStyleTag({ content: "html { font-size: 200%; }" });
    await a.evaluate(() => window.almacen.iniciar(window.version(1)));
    const editar = (n) => b.evaluate(async (importe) => {
      const base = (await window.almacen.leer()).version;
      const local = { ...base, dato: window.version(importe).dato };
      return window.almacen.guardar({ base, local, guardada: base });
    }, n);
    const leer = () => b.evaluate(async () => (await window.almacen.leer()).version.dato.valor.manualCaixaBalance);
    const abrir = () => a.evaluate(() => {
      document.getElementById("inicio").focus();
      window.turno = new AbortController();
      window.fin = window.FinanceDialogoSaldos.abrir({ base: window.version(1), local: window.version(2),
        almacen: window.almacen, permite: () => true, ocultas: () => false, signal: window.turno.signal });
    });
    const dialogo = a.getByRole("dialog", { name: "Revisar saldos" });
    const resultado = () => a.evaluate(() => window.fin);
    const pulsar = (name) => dialogo.getByRole("button", { name }).click();
    await editar(3);
    await abrir();
    await dialogo.waitFor();
    assert.equal(await a.evaluate(() => document.activeElement.id), "g2Titulo");
    assert.equal(await dialogo.evaluate((d) => d.scrollWidth <= d.clientWidth), true);
    assert.match(await dialogo.innerText(), /Sin dato/);
    assert.match(await dialogo.innerText(), /0,00/);
    await a.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const infracciones = await dialogo.evaluate(async (d) => (await window.axe.run(d)).violations.map((v) => v.id));
    assert.deepEqual(infracciones, []);
    await a.keyboard.press("Escape");
    assert.equal((await resultado()).estado, "cancelada");
    assert.equal(await a.evaluate(() => document.activeElement.id), "inicio");
    assert.equal(await leer(), 3);
    await abrir();
    await pulsar("Decidir más tarde");
    assert.equal((await resultado()).estado, "cancelada");
    assert.equal(await leer(), 3);
    await abrir();
    await pulsar("Volver a revisar");
    await dialogo.getByRole("status").filter({ hasText: "vuelto" }).waitFor();
    await pulsar("Usar copia guardada");
    assert.equal((await resultado()).estado, "guardada");
    assert.equal(await leer(), 3);
    await abrir();
    await dialogo.waitFor();
    await editar(4);
    await pulsar("Usar esta pestaña");
    await dialogo.getByRole("status").filter({ hasText: "vuelto" }).waitFor();
    assert.match(await dialogo.innerText(), /4,00/);
    assert.equal(await leer(), 4);
    await pulsar("Usar esta pestaña");
    assert.equal((await resultado()).estado, "guardada");
    assert.equal(await leer(), 2);
    await abrir();
    await dialogo.waitFor();
    await a.evaluate(() => window.turno.abort());
    assert.equal((await resultado()).motivo, "acceso");
    assert.equal(await a.locator("dialog").count(), 0);
    console.log(motor.name(), "OK");
  } finally { await navegador.close(); }
}
(async () => { for (const motor of [chromium, webkit]) await probar(motor); })().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
