"use strict";

// Accesos Marea. Solo la demo compilada con npm run build:site, sin tráfico externo.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const dist = path.resolve(__dirname, "../dist");
const origen = "https://marea.invalid";

async function probar(motor, width) {
  const navegador = await motor.launch({ executablePath: motor === chromium ? process.env.PLAYWRIGHT_CHROMIUM_PATH : motor.executablePath() });
  try {
    const p = await navegador.newPage({ serviceWorkers: "block", timezoneId: "Europe/Madrid", viewport: { width, height: 844 } });
    await p.route("**/*", (ruta) => {
      const url = new URL(ruta.request().url());
      const archivo = path.resolve(dist, "." + url.pathname);
      if (url.origin !== origen || ruta.request().method() !== "GET" || !archivo.startsWith(dist + path.sep) ||
          !fs.statSync(archivo, { throwIfNoEntry: false })?.isFile()) return ruta.abort();
      return ruta.fulfill({ path: archivo });
    });
    await p.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
    const errores = [];
    p.on("pageerror", e => errores.push(e.message));
    await p.goto(origen + "/index.html?variante=marea#home");
    assert.equal(await p.evaluate(() => baseData.metadata.sourceWorkbook), "demo-publico-anonimizado");
    const barra = p.locator("#hoyV2 .hoy-v2-atajos");
    await barra.waitFor();
    assert.equal(await barra.locator("button").count(), 6);
    assert.equal(await p.locator('#home [data-home-nav="control-cuentas"]:visible').count(), 1);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    const detalle = p.locator("#hoyV2 [data-hoy-v2-detail][aria-expanded]");
    for (const estado of ["true", "false"]) {
      await detalle.click();
      assert.equal(await detalle.getAttribute("aria-expanded"), estado);
      assert.equal(await p.locator('#home [data-home-nav="control-cuentas"]:visible').count(), 1);
    }
    const importe = () => p.locator("#hoyV2 .hoy-v2-figure").first().innerText();
    const antes = await importe();
    for (const [accion, destino] of [
      ['[data-home-nav="control-cuentas"]', "#control-cuentas"],
      ['[data-home-nav="datos-importar"]', "#registrarTab-import[aria-selected=true]"],
      ["[data-plan-agenda-ver]", "#plan .prev-v2-agenda"],
    ]) {
      await barra.locator(accion).click();
      await p.locator(destino).first().waitFor({timeout:15000});
      await p.goBack();
      await barra.waitFor();
      assert.equal(await importe(), antes);
    }
    await barra.locator("[data-permitir-abrir]").click();
    await p.locator("#permitirDialog[open]").waitFor();
    await p.keyboard.press("Escape");
    await barra.locator("[data-hoy-v2-expense]").click();
    await p.locator("dialog[open]").first().waitFor();
    await p.keyboard.press("Escape");
    assert.deepEqual(errores, []);
    console.log(motor.name(), width, "OK");
  } finally { await navegador.close(); }
}

(async () => {
  for (const width of [390, 1440]) await probar(process.argv.includes("--webkit") ? webkit : chromium, width);
})().catch(error => { console.error(error); process.exitCode = 1; });
