"use strict";

// M0-a. Solo la demo compilada con npm run build:site, sin tráfico externo.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const dist = path.resolve(__dirname, "../dist");
const origen = "https://marea.invalid";

async function probar(motor) {
  const navegador = await motor.launch({ executablePath: motor === chromium ? process.env.PLAYWRIGHT_CHROMIUM_PATH : motor.executablePath() });
  try {
    const p = await navegador.newPage({ serviceWorkers: "block", timezoneId: "Europe/Madrid", viewport: { width: 390, height: 844 } });
    const completa = process.argv.includes("--agenda-completa");
    if (completa) {
      await p.addInitScript({ content: `
        const leerSerieMarea = (${require("./marea-relectura.cjs").toString()})(${require("./marea-serie.cjs").toString()});
        leerSerieMarea.contexto({}, {});
        globalThis.contextoEnsayo = leerSerieMarea.contexto;
        addEventListener("pagehide", () => leerSerieMarea.contexto());
        globalThis.mareaEnsayoSerie = (rows, today) => {
          const corte = (${require("./marea-corte.cjs").toString()})(balancePulseAccounts(), today);
          const modelo = typeof hoyV2UltimoModelo === "undefined" ? null : hoyV2UltimoModelo;
          const balances = modelo?.balances;
          const lectura = globalThis.FinanceCanonicalHomeMargin?.build({ balances, today });
          const inicio = performance.now();
          const serie = ${require("./marea-serie.cjs").toString()};
          const hoy = { ...balances, total: lectura?.today?.total };
          const resultado = leerSerieMarea(rows, today, corte, FinanceCanonicalForecastContract, hoy);
          globalThis.ensayoDuracion = performance.now() - inicio;
          globalThis.ensayoCentimo = serie(rows, today, corte, FinanceCanonicalForecastContract,
            { ...hoy, total: hoy.total + 0.01 }) === rows;
          return resultado;
        };` });
    }
    await p.route("**/*", (ruta) => {
      const url = new URL(ruta.request().url());
      const archivo = path.resolve(dist, "." + url.pathname);
      if (url.origin !== origen || ruta.request().method() !== "GET" || !archivo.startsWith(dist + path.sep) ||
          !fs.statSync(archivo, { throwIfNoEntry: false })?.isFile()) return ruta.abort();
      return ruta.fulfill({ path: archivo });
    });
    await p.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
    const pintura = () => p.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(Math.round(performance.now()))))));
    await p.goto(origen + "/index.html#home");
    const ficha = p.locator("#hoyV2 [data-hoy-v2-ficha]");
    const resultados = [];
    const paridad = completa || process.argv.includes("--exigir-paridad");
    const errores = [];
    p.on("pageerror", (e) => errores.push(e.message));
    for (const [modo, saldo] of [["auto", 10350], ["manual", 10350], ["manual", 13244]]) {
      await ficha.waitFor();
      if (modo === "auto") console.log("Carga hasta Hoy (ms)", await pintura());
      if (modo === "manual") await p.evaluate((total) => {
        // Cambiar la declaración sin reconstruir el calendario ni persistir el ejemplo.
        Object.assign(state, { balanceMode: "manual", balanceDate: "2026-12-28",
          initialCash: total, caixaBalance: total - 5620, mediolanumBalance: 5620 });
        Object.assign(balanceSettings, { manualInitialCash: total, manualCaixaBalance: total - 5620,
          manualMediolanumBalance: 5620, balanceMode: "manual", balanceDate: state.balanceDate });
        renderHomeDashboard();
      }, saldo);
      if (!await ficha.evaluate((el) => el.open)) await ficha.locator("summary").click();
      assert.match(await ficha.innerText(), /cobro del 8 de enero/);
      const hoy = await p.locator("#hoyV2 .hoy-v2-hero .hoy-v2-figure").innerText();
      const detalle = ficha.locator('[data-hoy-v2-desglose="prevision"]');
      await detalle.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      const inicioDetalle = await p.evaluate(() => performance.now());
      await detalle.click();
      await p.locator("#prevV2DiaTitulo").waitFor();
      assert.match(await p.locator("#prevV2DiaTitulo").innerText(), /7 ene/);
      console.log("Abrir Previsión (ms)", Math.round(await pintura() - inicioDetalle));
      // Comprobación adicional en memoria, sin sustituir el DOM ni el contrato de paridad real.
      if (process.argv.includes("--ensayar-cuentas")) {
        const origenDemo = await p.evaluate(() => {
          const { today, floor } = previsionV2AgendaDatos();
          return { today, floor, cuentas: balancePulseAccounts(),
            rows: canonicalDailyEngineRuns.active.rows.filter(r => r.date >= today && r.date <= "2027-01-08") };
        });
        const corte = require("./marea-corte.cjs")(origenDemo.cuentas, origenDemo.today);
        const contraste = require("./marea-paridad.cjs")(origenDemo.rows, origenDemo.cuentas, {
          asOf: origenDemo.today, today: origenDemo.today, floor: origenDemo.floor,
          balance: saldo, nextIncomeDate: "2027-01-08",
        });
        assert.equal(contraste?.coincide, true, JSON.stringify(contraste));
        assert.equal(contraste.hoy.value, saldo - 623 - origenDemo.floor);
        assert.equal(corte?.estimado, modo === "auto");
        const ensayo = await p.evaluate((corte) => {
          const { today, floor } = previsionV2AgendaDatos();
          const horizonte = PREVISION_V2_HORIZONTES.find(h => h.id === previsionV2HorizonteId());
          if (today !== corte.asOf) throw new Error("Corte incompatible");
          const originales = canonicalDailyEngineRuns.active.rows;
          const rows = FinanceCanonicalForecastContract.projectFromAccounts(originales, {
            ...corte, through: "2027-01-31",
          });
          if (!rows) throw new Error("No cuadran las cuentas de la demo.");
          const dia = rows.find(r => r.date === "2027-01-07");
          const raiz = document.createElement("div");
          try {
            raiz.innerHTML = previsionV2Html({ rows, today, floor, horizonte });
            return { cierre: dia.total, bancos: Math.round((dia.checking + dia.savings) * 100),
              minimo: previsionV2AgendaDatos().datos.masJusto, visible: raiz.querySelector(".prev-v2-dia-saldo").textContent,
              original: originales.find(r => r.date === dia.date).total };
          } finally {
            previsionV2Render();
          }
        }, corte);
        console.log("Ensayo aislado", motor.name(), modo, saldo, ensayo);
        assert.equal(ensayo.original, 12621);
        assert.equal(ensayo.cierre, saldo - 623);
        assert.equal(ensayo.bancos, ensayo.cierre * 100);
        assert.equal(ensayo.minimo.total, ensayo.cierre);
        assert.equal(ensayo.minimo.date, "2027-01-07");
        assert.equal(ensayo.minimo.margen, ensayo.cierre - 1500);
        assert.match(ensayo.visible, saldo === 13244 ? /12\.620\s*€/ : /9\.730\s*€/);
      }
      const prevision = await p.evaluate(() => {
        const { datos, today, floor } = previsionV2AgendaDatos();
        const horizonte = PREVISION_V2_HORIZONTES.find((h) => h.id === previsionV2HorizonteId());
        const { tramo } = previsionV2Serie(previsionV2AgendaUltimo.rows, today, horizonte);
        const dia = tramo.find((r) => r.date === "2027-01-07");
        return { fecha: today, ms: globalThis.ensayoDuracion, seguro: globalThis.ensayoCentimo, longitud: previsionV2AgendaUltimo.rows.length,
          activa: canonicalDailyEngineRuns.active.rows.length,
          original: canonicalDailyEngineRuns.active.rows.find(r => r.date === today).openingTotal, apertura: tramo[0].openingTotal, cierre: dia.total, suelo: floor,
          agenda: datos.masJusto, visible: document.querySelector(".prev-v2-dia-saldo").innerText };
      });
      if (completa && modo === "auto") {
        const original = await p.evaluateHandle(() => previsionV2AgendaUltimo.rows);
        await p.locator("#planPrevisionV2 [data-plan-agenda-ver]:visible").first().click({ timeout: 15000 });
        const grafico = await p.evaluateHandle(() => document.querySelector("#planPrevisionV2 .prev-v2-card"));
        const ventana = await p.evaluate(() => previsionV2Agenda.dias);
        for (const dias of [ventana === 7 ? 30 : 7, ventana]) {
          const opcion = p.locator('#planPrevisionV2 [data-prevision-v2-agenda-dias="' + dias + '"]').first();
          await opcion.evaluate(el => el.addEventListener("click", () => {
            globalThis.inicioVentana = performance.now();
          }, { capture: true, once: true }));
          await opcion.click({ timeout: 10000 });
          const fin = await pintura();
          console.log("Clic a pintura (ms)", dias, Math.round(fin - await p.evaluate(() => globalThis.inicioVentana)));
          assert.equal(await p.evaluate(() => previsionV2Agenda.dias), dias);
          assert.equal(await opcion.getAttribute("aria-pressed"), "true");
          assert.equal(await opcion.evaluate(el => document.activeElement === el), true);
          assert.equal(await p.evaluate(el => el?.isConnected, grafico), true);
          assert.equal(await p.evaluate(previa => previsionV2AgendaUltimo.rows === previa, original), true);
          console.log("Ventana", dias, "ms de lectura", await p.evaluate(() => globalThis.ensayoDuracion));
        }
        await grafico.dispose();
        await original.dispose();
        const aislamiento = await p.evaluate(() => {
          const filas = canonicalDailyEngineRuns.active.rows;
          const leer = () => mareaEnsayoSerie(filas, previsionV2AgendaUltimo.today);
          const sesion = {}, hogar = {}, otro = {};
          contextoEnsayo(sesion, hogar);
          const a = leer();
          contextoEnsayo(sesion, otro);
          const b = leer();
          contextoEnsayo({}, otro);
          const c = leer();
          contextoEnsayo();
          const sinSesion = leer();
          contextoEnsayo(sesion, hogar);
          const vuelta = leer();
          return [a !== filas, b !== a, c !== b, sinSesion === filas, vuelta !== a, vuelta === leer()];
        });
        assert.ok(aislamiento.every(Boolean));
        assert.deepEqual(await p.evaluate(() => previsionV2AgendaDatos().datos.masJusto), prevision.agenda);
      }
      await p.goBack();
      const controlBoton = ficha.locator('[data-hoy-v2-desglose="control"]');
      await controlBoton.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await controlBoton.click();
      await p.locator(".control-cuentas .agenda-saldos").first().waitFor();
      const cuentas = await p.evaluate(() => balancePulseAccounts().map((c) => c.known));
      console.log(motor.name(), modo, saldo, hoy, prevision, cuentas);
      assert.equal(cuentas.length, 2);
      assert.ok(cuentas.every((c) => Number.isFinite(c.value)));
      const control = cuentas.reduce((s, c) => s + Math.round(c.value * 100), 0);
      assert.equal(control, saldo * 100);
      assert.equal(prevision.fecha, "2026-12-28");
      assert.equal(prevision.agenda.date, "2027-01-07");
      assert.equal(prevision.suelo, 1500);
      if (completa) assert.equal(prevision.seguro, true);
      assert.equal(prevision.longitud, prevision.activa);
      assert.equal(prevision.original, 13244);
      assert.equal(prevision.apertura, paridad ? saldo : 13244);
      const cierreEsperado = paridad ? saldo - 623 : 12621;
      assert.equal(prevision.cierre, cierreEsperado);
      assert.equal(prevision.agenda.total, prevision.cierre);
      assert.equal(prevision.agenda.margen, prevision.cierre - prevision.suelo);
      assert.match(prevision.visible, cierreEsperado === 12621 ? /12\.620\s*€/ : /9\.730\s*€/);
      for (const cuenta of cuentas) {
        assert.equal(cuenta.source, modo === "auto" ? "estimado" : "declarado");
        assert.equal(cuenta.date, modo === "auto" ? "" : prevision.fecha);
      }
      const margen = Math.round(prevision.agenda.margen * 100);
      const ajuste = Math.round(prevision.apertura * 100) - control;
      // Titular sin decimales. Estos tres escenarios producen euros enteros.
      assert.match(hoy, /^\d{1,2}\.\d{3}\s*€$/);
      const disponible = Number(hoy.replace(/\D/g, "")) * 100;
      assert.equal(disponible, (saldo - 623 - prevision.suelo) * 100);
      assert.equal(margen - disponible, paridad ? 0 : ajuste);
      resultados.push(margen - disponible);
      await p.goBack();
    }
    assert.deepEqual(errores, []);
    assert.deepEqual(resultados, paridad ? [0, 0, 0] : [289400, 289400, 0]);
  } finally { await navegador.close(); }
}

probar(process.argv.includes("--webkit") ? webkit : chromium).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
