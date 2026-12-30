"use strict";
const {chromium, webkit} = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");

async function comprobar(motor) {
  const browser = await motor.launch({executablePath: motor === chromium && process.env.PLAYWRIGHT_CHROMIUM_PATH || motor.executablePath()});
  try {
    for (const [tipo,width] of [["escritorio",1440],["movil",390]]) {
      const p = await browser.newPage({viewport:{width,height:900}, serviceWorkers:"block"});
      const errores = [];
      p.on("pageerror", e => errores.push(e.message));
      const url = "https://demo.invalid/" + tipo + ".html";
      await p.route("**/*", r => r.request().url() === url ? r.fulfill({path:path.join(__dirname,tipo+".html"),contentType:"text/html"}) : r.abort());
      await p.goto(url);
      const dia = p.locator("#dia");
      await dia.focus();
      await dia.press("End");
      assert.equal(await dia.inputValue(), "17");
      await p.locator("#detalle-hoy > summary").click();
      await p.locator('#detalle-hoy [data-go="Agenda"]').first().click();
      const agenda = p.locator("#dag");
      assert.equal(await agenda.inputValue(), "17");
      assert.ok(await agenda.evaluate(el => el === document.activeElement));
      await agenda.press("End");
      assert.equal(await agenda.inputValue(), "44");
      await p.locator('nav [data-go="Hoy"]:visible').first().click({timeout:5000});
      assert.equal(await dia.inputValue(), "17");
      assert.ok(await dia.evaluate(el => el === document.activeElement));
      assert.equal(await p.locator('nav [aria-current="page"]').getAttribute("data-go"), "Hoy");
      assert.equal(await p.locator('nav [data-go="Bandeja"] em').getAttribute("aria-label"), "2 por revisar");
      const panel = p.locator("#detalle-hoy");
      await panel.locator(":scope > summary").click({timeout:5000});
      const areas = panel.locator("details");
      assert.equal(await areas.count(),5);
      for (const area of await areas.all()) {
        if (!await area.evaluate(el=>el.open)) await area.locator("summary").click({timeout:5000});
        assert.ok(await area.locator("a").first().isVisible());
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      }
      assert.match(await areas.last().innerText(), /Ingresos pendientes de respuesta\s*2/);
      await areas.last().getByText("Abrir bandeja").click({timeout:5000});
      await p.locator("#vista").getByText(/nómina/i).first().waitFor({timeout:5000});
      assert.deepEqual(errores,[]);
      console.log(motor.name(), tipo, "OK");
      await p.close();
    }
  } finally { await browser.close(); }
}
(async()=>{for(const motor of [chromium,webkit]) await comprobar(motor);})().catch(e=>{console.error(e);process.exitCode=1;});
