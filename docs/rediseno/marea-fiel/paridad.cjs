"use strict";
const {chromium} = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const generar = require("./conectar.cjs");

async function medir(browser, html, width) {
  const p = await browser.newPage({viewport:{width,height:1000}, reducedMotion:"reduce",serviceWorkers:"block"});
  const errores = [];
  p.on("pageerror", e => errores.push(e.message));
  const url = "https://demo.invalid/";
  const body = html.replace("function arranca(d){",
    'globalThis.medida=()=>[hoy(),hoy([{i:0,x:-10.01,t:"test"}])];function arranca(d){');
  await p.route("**/*", r => r.request().url() === url ? r.fulfill({body, contentType:"text/html"}) : r.abort());
  await p.goto(url);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(800);
  const valores = await p.evaluate(() => window.medida().map(({disp,min,m,p,s}) =>
    [Math.round(disp*100),Math.round(min*100),m,p,s.map(x=>Math.round(x*100))]));
  const imagen = await p.screenshot({animations:"disabled"});
  await p.close();
  assert.deepEqual(errores,[]);
  return {valores,imagen};
}

(async function comprobar() {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH || chromium.executablePath()});
  try {
    for (const [tipo,width] of [["escritorio",1440],["movil",390]]) {
      const referencia = await medir(browser,fs.readFileSync(path.join(__dirname,tipo+".html"),"utf8"),width);
      const actual = await medir(browser,generar(tipo),width);
      assert.deepEqual(actual.valores,referencia.valores);
      assert.deepEqual(actual.valores.map(v=>v[0]),[822700,821699]);
      assert.ok(actual.imagen.equals(referencia.imagen),tipo+" cambia visualmente");
      console.log(tipo,"OK",actual.valores[0][4].length,"días");
    }
  } finally { await browser.close(); }
})();
