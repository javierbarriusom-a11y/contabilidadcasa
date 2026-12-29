"use strict";
// Prueba del comparador aislado con dos pestañas y almacenamiento compartido.
// Sin cargar la app. Las escrituras de la segunda pestaña simulan otros editores.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const { CanonicalBudgetSchema: esquema } = require("../canonical-budget-schema.js");

async function probar(motor) {
  const browser = await motor.launch(motor === chromium ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : { executablePath: motor.executablePath() });
  try {
    const contexto = await browser.newContext({ serviceWorkers: "block" });
    await contexto.route("**/*", (ruta) => ruta.fulfill({ contentType: "text/html", body: "<!doctype html><title>Prueba</title>" }));
    const una = await contexto.newPage(), otra = await contexto.newPage();
    for (const pagina of [una, otra]) await pagina.goto("https://presupuesto.invalid/");
    for (const archivo of ["canonical-budget-schema.js", "pestana-tres-versiones.js"]) {
      await una.addScriptTag({ path: path.join(__dirname, "..", archivo) });
    }
    const inicial = ["Coche", "Seguros", "Otros gastos"].map((categoryId, i) =>
      esquema.create({ categoryId, amountCap: [100, 30, 20][i], monthYear: "2026-12" }));
    const version = (revision, importes) => ({
      titular: "A", libro: "demo", generacion: "g1", unidad: "presupuestos", revision,
      dato: { estado: "valor", valor: {
        budgets: inicial.map((tope, i) => ({ ...tope, amountCap: importes[i] })),
        budgetPartidaOverrides: {}, budgetSurplusChoices: {},
      } },
    });
    // La entrega entre procesos no es síncrona. Esperar a que se observe la
    // nueva versión mide el comparador, no garantiza una escritura atómica.
    const guardar = async (v) => {
      await otra.evaluate((dato) => localStorage.setItem("prueba", JSON.stringify(dato)), v);
      await una.waitForFunction((dato) => localStorage.getItem("prueba") === dato, JSON.stringify(v));
    };
    const base = version("r1", [100, 30, 20]);
    const destinos = [[89.99, 40.01, 20], [89.99, 30, 30.01]];
    for (const i of [0, 1]) {
      await guardar(version("r2", destinos[1 - i]));
      const estado = await una.evaluate((entrada) => {
        window.decision = window.FinanceTresVersiones.resolver({
          ...entrada, guardada: JSON.parse(localStorage.getItem("prueba")),
        });
        return window.decision.estado;
      }, { base, local: version("r1", destinos[i]) });
      assert.equal(estado, "conflicto");
      const elegir = (opcion) => una.evaluate((o) => window.decision.elegir(o, JSON.parse(localStorage.getItem("prueba"))), opcion);
      for (const opcion of ["local", "guardada"]) {
        const propuesta = await elegir(opcion);
        assert.deepEqual(propuesta.dato.valor.budgets.map((b) => b.amountCap), destinos[opcion === "local" ? i : 1 - i]);
      }
      const tercera = version("r3", [90, 35, 25]);
      await guardar(tercera);
      assert.deepEqual(await elegir("local"), { estado: "bloqueado", motivo: "revisar" });
      await otra.reload();
      assert.deepEqual(await otra.evaluate(() => JSON.parse(localStorage.getItem("prueba"))), tercera);
    }
    console.log(motor.name(), "OK");
  } finally {
    await browser.close();
  }
}
(async () => { for (const motor of [chromium, webkit]) await probar(motor); })().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
