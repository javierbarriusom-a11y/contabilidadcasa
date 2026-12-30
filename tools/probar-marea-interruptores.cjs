"use strict";
// Caracterización de main antes de M1. No carga la app, la nube ni las hojas de estilo.
// Para repetir la línea base tras modificar index.html:
// git show c0860019:index.html | node tools/probar-marea-interruptores.cjs --stdin
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright");

const html = fs.readFileSync(process.argv.includes("--stdin") ? 0 : path.resolve(__dirname, "../index.html"), "utf8");
const inicio = html.indexOf('<link rel="manifest"');
assert.ok(inicio > 0 && html.indexOf('get("v3")') < inicio);
const inicioHTML = html.slice(0, inicio) + "</head><body></body></html>";

async function probar(motor) {
  const b = await motor.launch(motor === chromium && process.env.PLAYWRIGHT_CHROMIUM_PATH ?
    { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : motor === webkit ? { executablePath: webkit.executablePath() } : {});
  try {
    const p = await b.newPage({ serviceWorkers: "block" });
    const errores = [];
    p.on("pageerror", e => errores.push(e.message));
    const base = "https://marea.invalid/";
    await p.route("**/*", ruta => ruta.request().url().startsWith(base) && ruta.request().isNavigationRequest()
      ? ruta.fulfill({ contentType: "text/html", body: inicioHTML }) : ruta.abort());
    let casos = 0;
    async function ver(query, tema, marino, v3, marea = false) {
      await p.goto(base + query);
      const real = await p.evaluate(() => ({
        marcas: { ...document.documentElement.dataset },
        hojas: document.querySelectorAll('link[href^="tema-marino.css"]').length,
      }));
      const marcas = {};
      if (tema !== "clasico") marcas.tema = "v2";
      if (tema === "tabler") marcas.tabler = "1";
      if (marino) marcas.variante = "marino";
      if (marea) marcas.marea = "hoy";
      if (v3) marcas.v3 = "1";
      assert.deepEqual(real, { marcas, hojas: Number(marino) }, "URL " + query);
      casos++;
    }
    await ver("", "tabler", false, false);
    if (!process.argv.includes("--stdin")) {
      await ver("?variante=marea", "tabler", true, false, true);
      await ver("?tema=v2&variante=marea", "v2", false, false);
    }
    // v3visual pertenece a la propuesta aparcada #831, no se interpreta en la base.
    for (const tema of ["tabler", "v2", "clasico"])
      for (const variante of ["0", "marino"])
        for (const v3 of ["0", "1"])
          for (const v3visual of ["0", "1"])
            await ver("?" + new URLSearchParams({ tema, variante, v3, v3visual }),
              tema, tema === "tabler" && variante === "marino", tema !== "clasico" && v3 === "1");
    await ver("", "tabler", false, true);
    await p.evaluate(() => {
      localStorage.setItem("tema-preferencia", "clasico");
      localStorage.setItem("tabler-variante", "marino");
      sessionStorage.setItem("piloto-tabler", "1");
    });
    await ver("?v3=0", "clasico", false, false);
    await ver("?tema=tabler", "tabler", true, false);
    await ver("?tema=tabler&variante=0", "tabler", false, false);
    assert.deepEqual(await p.evaluate(() => [localStorage.getItem("tabler-variante"),
      localStorage.getItem("tema-preferencia"), sessionStorage.getItem("piloto-tabler")]), ["marino", "clasico", null]);
    await p.addInitScript(() => {
      for (const key of ["localStorage", "sessionStorage"])
        Object.defineProperty(window, key, { get() { throw new DOMException("Bloqueado", "SecurityError"); } });
    });
    await ver("?tema=tabler&variante=marino", "tabler", true, false);
    await ver("?tema=tabler&variante=0", "tabler", false, false);
    assert.deepEqual(errores, []);
    console.log(motor.name(), casos, "casos de arranque correctos");
  } finally { await b.close(); }
}

(async () => { for (const motor of [chromium, webkit]) await probar(motor); })()
  .catch(error => { console.error(error); process.exitCode = 1; });
