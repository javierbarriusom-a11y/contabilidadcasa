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
  try {
    const base = new Map();
    for (const variante of ["marino","marea"]) {
      const p = await navegador.newPage({ serviceWorkers:"block", timezoneId:"Europe/Madrid" });
      const errores = [];
      p.on("pageerror", error => errores.push(error.message));
      await p.route("**/*", ruta => {
        const url = new URL(ruta.request().url());
        const f = path.resolve(dist, "." + url.pathname);
        if (url.origin !== origen || ruta.request().method() !== "GET" || !f.startsWith(dist + path.sep) ||
            !fs.statSync(f,{throwIfNoEntry:false})?.isFile()) return ruta.abort();
        return ruta.fulfill({path:f});
      });
      await p.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
      await p.goto(origen + "/index.html?variante=" + variante + "#home");
      await p.locator("#hoyV2Tab-hoy").waitFor();
      if (variante === "marea") await p.locator(".marea-costa").waitFor();
      for (const width of [375,390,429,430,1440]) {
        await p.setViewportSize({width,height:900});
        await p.locator("#hoyV2Tab-hoy").click();
        await p.locator("#hoyV2Tab-hoy").focus();
        for (const id of ["hoy","mes","caja","patrimonio","seguimiento"]) {
          if (id !== "hoy") await p.keyboard.press("ArrowRight");
          const tab = p.locator("#hoyV2Tab-" + id + '[aria-selected="true"]');
          await tab.waitFor();
          const resultado = await tab.evaluate(el => {
            const panel = document.getElementById(el.getAttribute("aria-controls"));
            return { foco: document.activeElement === el, visible: !!panel?.getClientRects().length,
              ancho: document.documentElement.scrollWidth,
              acciones: [...panel.querySelectorAll("button,a,input,select,textarea,summary")].map(b => [
                b.tagName, b.id, b.getAttribute("href"), b.disabled,
                [...b.attributes].filter(a => a.name.startsWith("data-")).map(a => [a.name,a.value])]) };
          });
          const clave = width + ":" + id;
          assert.ok(resultado.foco && resultado.visible, clave);
          assert.equal(resultado.ancho, width, clave);
          if (variante === "marino") base.set(clave, resultado);
          else assert.deepEqual(resultado, base.get(clave), clave);
        }
      }
      assert.deepEqual(errores, []);
      console.log(motor.name(), variante, base.size);
      await p.close();
    }
  } finally { await navegador.close(); }
}
(async () => { for (const motor of [chromium, webkit]) await probar(motor); })()
  .catch(error => { console.error(error); process.exitCode = 1; });
