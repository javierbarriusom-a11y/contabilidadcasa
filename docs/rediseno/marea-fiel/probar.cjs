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
      async function comprobarAncho() {
        await p.evaluate(async () => {
          await document.fonts.ready;
          const finitas = document.getAnimations().filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime));
          await Promise.allSettled(finitas.map(a => a.finished));
        });
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      }
      p.on("pageerror", e => errores.push(e.message));
      const url = "https://demo.invalid/" + tipo + ".html";
      const archivo = process.argv.includes("--motor") ? {body:require("./conectar.cjs")(tipo)} : {path:path.join(__dirname,tipo+".html")};
      await p.route("**/*", r => r.request().url() === url ? r.fulfill({...archivo,contentType:"text/html"}) : r.abort());
      await p.goto(url);
      const dia = p.locator("#dia");
      await dia.focus();
      await dia.press("End");
      assert.equal(await dia.inputValue(), "17");
      await p.locator('.pasos [data-go="Agenda"]').click();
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
      await p.locator('.pasos [data-go="Agenda"]').click();
      assert.equal(await p.locator('[data-agdia]').count(),45);
      for (const modo of ["Cronología","Marea","Calendario"]) {
        const boton = p.locator('.agTabs [data-agmodo="'+modo+'"]');
        await boton.click();
        assert.equal(await boton.getAttribute("aria-pressed"),"true");
        assert.equal(await agenda.inputValue(), "17");
        await comprobarAncho();
      }
      await p.locator('nav [data-go="Hoy"]:visible').first().click();
      await p.locator('.pasos [data-go="Control"]').click();
      assert.equal(await p.locator(".c2cuenta").count(),2);
      await comprobarAncho();
      await p.locator('nav [data-go="Hoy"]:visible').first().click();
      await p.locator(".pasos [data-mx]").click();
      const areas = p.locator(".tabs2 button");
      assert.deepEqual(await areas.allTextContents(), ["Resumen","Mes","Caja","Patrimonio y deuda","Seguimiento","Mi hogar"]);
      for (const area of await areas.all()) {
        await area.click();
        assert.equal(await area.getAttribute("aria-pressed"),"true");
        assert.equal(await p.locator(".vista2 h1").textContent(),await area.textContent());
        assert.ok(await p.locator(".mcard a").first().isVisible());
        await comprobarAncho();
      }
      await p.locator(".back2").click();
      assert.ok(await dia.evaluate(el => el === document.activeElement));
      await p.locator(".pasos [data-mx]").click();
      await areas.nth(4).click();
      assert.match(await p.locator(".mcard").first().innerText(), /Ingresos sin confirmar\s*2/);
      await p.locator('.mcard [data-go="Bandeja"]').click();
      await p.locator("#vista").getByText(/nómina/i).first().waitFor({timeout:5000});
      assert.deepEqual(errores,[]);
      console.log(motor.name(), tipo, "OK");
      await p.close();
    }
  } finally { await browser.close(); }
}
(async()=>{for(const motor of [chromium,webkit]) await comprobar(motor);})().catch(e=>{console.error(e);process.exitCode=1;});
