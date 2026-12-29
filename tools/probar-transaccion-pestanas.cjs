"use strict";
// Dos conexiones reales de IndexedDB. Sin eventos storage, esperas ni sondeo.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const { CanonicalBudgetSchema } = require("../canonical-budget-schema.js");

async function preparar(pagina, ambito) {
  await pagina.goto("https://g2c.invalid/");
  for (const archivo of ["canonical-budget-schema.js", "pestana-tres-versiones.js", "pestana-contratos.js", "pestana-transaccion.js"]) {
    await pagina.addScriptTag({ path: path.join(__dirname, "..", archivo) });
  }
  await pagina.evaluate(async (datos) => {
    window.autorizada = true;
    window.copia = await window.FinanceTransaccion.abrir(datos, () => window.autorizada);
  }, ambito);
}

const historial = (p, revision, vigente) => p.evaluate(([r, v]) => window.copia.historial(r, v), [revision, vigente]);
const recuperar = (p, entrada) => p.evaluate((v) => window.copia.recuperar(v), entrada);
const leer = (p) => p.evaluate(async () => (await window.copia.leer()).version);
const guardar = (p, entrada) => p.evaluate((v) => window.copia.guardar(v), entrada);
const revisar = { estado: "bloqueado", motivo: "revisar" };

async function probar(motor) {
  const browser = await motor.launch({ executablePath: motor === chromium ? process.env.PLAYWRIGHT_CHROMIUM_PATH : motor.executablePath() });
  try {
    const contexto = await browser.newContext({ serviceWorkers: "block" });
    await contexto.route("**/*", (ruta) => ruta.fulfill({ contentType: "text/html", body: "<!doctype html><title>Prueba</title>" }));
    const paginas = [await contexto.newPage(), await contexto.newPage()];
    const filas = ["Coche", "Seguros", "Otros gastos"].map((categoryId, i) =>
      CanonicalBudgetSchema.create({ categoryId, amountCap: [100, 30, 20][i], monthYear: "2026-12" }));
    for (const i of [0, 1]) {
      const ambito = { titular: "A", libro: "demo", generacion: "g" + i, unidad: "presupuestos" };
      const a = paginas[i], b = paginas[1 - i];
      await Promise.all(paginas.map((p) => preparar(p, ambito)));
      const version = (revision, importes) => ({
        ...ambito, revision, dato: { estado: "valor", valor: {
          budgets: filas.map((fila, j) => ({ ...fila, amountCap: importes[j] })),
          budgetPartidaOverrides: {}, budgetSurplusChoices: {},
        } },
      });
      const base = version("r1", [100, 30, 20]);
      const local = version("r1", [89.99, 40.01, 20]);
      const rival = version("r1", [89.99, 30, 30.01]);
      assert.equal((await a.evaluate((v) => window.copia.iniciar(v), base)).estado, "inicializada");
      const primera = await guardar(b, { base, local: rival, guardada: base });
      assert.equal(primera.estado, "guardada");
      const guardada = await leer(a);
      assert.equal(guardada.revision, primera.revision);
      const entrada = { base, local, guardada, opcion: "local" };
      assert.equal(await a.evaluate((v) => window.FinanceTresVersiones.resolver(v).estado, entrada), "conflicto");
      const tercera = version(primera.revision, [90, 35, 25]);
      const otro = await guardar(b, { base: guardada, local: tercera, guardada });
      assert.equal(otro.estado, "guardada");
      assert.deepEqual(await guardar(a, entrada), revisar);
      const vigente = await leer(a);
      assert.deepEqual(vigente, { ...tercera, revision: otro.revision });
      const intento = { ...entrada, guardada: vigente };
      assert.equal((await guardar(a, { ...intento, local: { ...local, titular: "B" } })).motivo, "ambito");

      // Forzar aborto tras encolar el histórico y la nueva revisión.
      await a.evaluate(() => {
        const original = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (...args) {
          IDBObjectStore.prototype.put = original;
          const solicitud = original.apply(this, args);
          this.transaction.abort();
          return solicitud;
        };
      });
      assert.equal((await guardar(a, intento)).motivo, "almacen");
      assert.deepEqual(await leer(b), vigente);

      // Dos decisiones sobre la misma revisión. Solo puede entrar una.
      const resultados = await Promise.all([guardar(a, intento), guardar(b, { ...intento, opcion: "guardada" })]);
      const ganador = resultados.findIndex((r) => r.estado === "guardada");
      assert.notEqual(ganador, -1);
      assert.deepEqual(resultados[1 - ganador], revisar);
      await preparar(a, ambito);
      const final = await leer(a);
      assert.equal(final.revision, resultados[ganador].revision);
      assert.deepEqual(final.dato, ganador === 0 ? local.dato : vigente.dato);
      const original = await historial(a, final.revision, final.revision);
      assert.equal(original.estado, "leida");
      assert.deepEqual(original.registro.local, local);
      assert.deepEqual(original.registro.guardada, vigente);
      const opcion = ganador === 0 ? "guardada" : "local";
      const solicitud = { revision: final.revision, vigente: final.revision, opcion };
      const recuperada = await recuperar(a, solicitud);
      assert.equal(recuperada.estado, "guardada");
      assert.notEqual(recuperada.revision, final.revision);
      assert.deepEqual(await recuperar(b, solicitud), revisar);
      assert.deepEqual(await historial(b, final.revision, final.revision), revisar);
      await preparar(b, ambito);
      const restaurada = await leer(b);
      assert.deepEqual(restaurada.dato, original.registro[opcion].dato);
      assert.equal(restaurada.revision, recuperada.revision);
      assert.deepEqual(await historial(b, final.revision, restaurada.revision), original);
      const copia = await historial(b, restaurada.revision, restaurada.revision);
      assert.deepEqual(copia.registro.guardada, final);
      assert.deepEqual(copia.registro.origen, { revision: final.revision, opcion });
      assert.equal((await historial(b, "desconocida", restaurada.revision)).motivo, "ausente");
      // Un cambio posterior incompatible exige una revisión incluso si el
      // diálogo conoce el número de versión nuevo.
      const otra = version(restaurada.revision, [80, 40, 30]);
      const posterior = await guardar(b, { base: restaurada, local: otra, guardada: restaurada });
      assert.equal(posterior.estado, "guardada");
      assert.deepEqual(await recuperar(a, { ...solicitud, vigente: posterior.revision }), revisar);
      assert.deepEqual((await leer(b)).dato, otra.dato);
      await a.evaluate(() => { window.autorizada = false; });
      assert.equal((await historial(a, final.revision, posterior.revision)).motivo, "acceso");
      assert.equal((await recuperar(a, { ...solicitud, vigente: posterior.revision })).motivo, "acceso");
      assert.deepEqual(await guardar(a, intento), { estado: "bloqueado", motivo: "acceso" });
    }
    const pagina = paginas[0];
    const ambito = { titular: "A", libro: "demo", generacion: "g1", unidad: "contratos-pagos-cierres" };
    await preparar(pagina, ambito);
    const valor = { debtContracts: [], debtLiquidations: [], monthClosures: [], incomeActuals: {},
      expenseActuals: {}, "debt-capital-snapshot-at-close": null };
    const base = { ...ambito, revision: "v1", dato: { estado: "valor", valor } };
    const local = structuredClone(base);
    local.dato.valor.debtContracts = [{ id: "duplicado" }, { id: "duplicado" }];
    const iniciar = (v) => pagina.evaluate((dato) => window.copia.iniciar(dato), v);
    assert.equal((await iniciar(local)).motivo, "contratos");
    assert.equal((await iniciar(base)).estado, "inicializada");
    assert.equal((await guardar(pagina, { base, local, guardada: base })).motivo, "contratos");
    assert.deepEqual(await leer(pagina), base);
    const monthKey = "2026-12", closedAt = "2026-12-29T13:00:00Z";
    const cerrada = structuredClone(base);
    cerrada.dato.valor = {
      ...require("../canonical-month-close.js").closeMonth(valor, monthKey, { id: "c1", closedAt }),
      "debt-capital-snapshot-at-close": { monthKey, closedAt, total: 250 },
    };
    const cierre = await guardar(pagina, { base, local: cerrada, guardada: base });
    assert.equal(cierre.estado, "guardada");
    const rescate = { revision: cierre.revision, vigente: cierre.revision, opcion: "guardada" };
    assert.equal((await recuperar(pagina, rescate)).motivo, "conciliar-cierre");
    assert.deepEqual((await leer(pagina)).dato, cerrada.dato);
    console.log(motor.name(), "OK en ambos órdenes");
  } finally { await browser.close(); }
}

(async () => { for (const motor of [chromium, webkit]) await probar(motor); })().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
