"use strict";

// Marea · demo compilada con datos sintéticos y red externa bloqueada.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const dist = path.resolve(__dirname, "../dist");
const origen = "https://marea.invalid";

async function probar(motor) {
  const navegador = await motor.launch({ executablePath: motor === chromium ? process.env.PLAYWRIGHT_CHROMIUM_PATH : motor.executablePath() });
  try { for(const [tipo,width,height] of [["movil",390,844],["escritorio",1440,900]]) {
    const p = await navegador.newPage({ serviceWorkers: "block", timezoneId: "Europe/Madrid", viewport: { width,height } });
    await p.route("**/*", (ruta) => {
      const url = new URL(ruta.request().url());
      const archivo = path.resolve(dist, "." + url.pathname);
      if (url.origin !== origen || ruta.request().method() !== "GET" || !archivo.startsWith(dist + path.sep) ||
          !fs.statSync(archivo, { throwIfNoEntry: false })?.isFile()) return ruta.abort();
      return ruta.fulfill({ path: archivo });
    });
    await p.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
    await p.goto(origen + "/index.html?variante=marea#home");
    const costa = p.locator("#hoyV2 .marea-costa");
    await costa.waitFor();
    assert.match(await costa.innerText(), /10.350\s*€/);
    const cifra = p.locator("#hoyV2 .hoy-v2-hero .hoy-v2-figure");
    assert.match(await cifra.innerText(), /8.227\s*€/);
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    await p.locator("#hoyV2 .hoy-v2-hero").first().evaluate(el => window.scrollTo({top: el.getBoundingClientRect().top + scrollY - 94, behavior:"instant"}));
    await p.waitForTimeout(500);
    if (process.env.CAPTURAS && motor === chromium) await p.screenshot({path:path.join(process.env.CAPTURAS,tipo+"-hoy.png"), animations:"disabled"});
    const ojo = p.locator("#ocultarCifrasToggle");
    await ojo.click();
    await costa.waitFor({state:"hidden"});
    assert.doesNotMatch(await p.locator("body").ariaSnapshot(), /Si los saldos son correctos, llegáis al cobro con margen/);
    await ojo.click();
    await costa.waitFor({state:"visible"});
    const ficha = p.locator("#hoyV2 [data-hoy-v2-ficha]");
    if (!await ficha.evaluate(el => el.open)) await ficha.locator("summary").click();
    const detalle = ficha.locator('[data-hoy-v2-desglose="prevision"]');
    // La cabecera fija puede cubrir el botón tras el cambio de altura al ocultar cifras.
    await detalle.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await detalle.click();
    await p.locator("#prevV2DiaTitulo").waitFor();
    await p.goto(origen + "/index.html?variante=0#home");
    await cifra.waitFor();
    assert.equal(await costa.count(), 0);
    assert.match(await cifra.innerText(), /8.227\s*€/);
    await p.route("**/marea/hoy.css*", ruta => ruta.abort());
    await p.goto(origen + "/index.html?variante=marea#home");
    await cifra.waitFor();
    assert.equal(await costa.count(), 1);
    assert.equal(await costa.isVisible(), false);
    await ojo.click();
    await p.locator("html.cifras-ocultas").waitFor({state:"attached"});
    assert.equal(await costa.isVisible(), false);
    assert.doesNotMatch(await p.locator("body").ariaSnapshot(), /Si los saldos son correctos, llegáis al cobro con margen/);
    console.log(motor.name(), tipo, "OK");
    await p.close();
  } } finally { await navegador.close(); }
}
(async () => { for (const motor of [chromium, webkit]) await probar(motor); })()
  .catch(error => { console.error(error); process.exitCode = 1; });
