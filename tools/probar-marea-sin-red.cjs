"use strict";
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const dist = path.resolve(__dirname, "../dist");
const tipos = { ".js":"application/javascript", ".html":"text/html", ".css":"text/css", ".webp":"image/webp", ".json":"application/json" };
async function probar(motor) {
  let cortado = false, actualizar = false;
  const servidor = http.createServer((req, res) => {
    if (cortado) return req.socket.destroy();
    const ruta = new URL(req.url, "http://localhost").pathname;
    const archivo = path.resolve(dist, "." + (ruta === "/" ? "/index.html" : ruta));
    if (!archivo.startsWith(dist + path.sep) || !fs.statSync(archivo, {throwIfNoEntry:false})?.isFile()) {
      res.writeHead(404).end(); return;
    }
    res.writeHead(200, {"Content-Type": tipos[path.extname(archivo)] || "application/octet-stream", "Cache-Control":"no-store"});
    if (actualizar && ruta === "/service-worker.js") {
      res.end(fs.readFileSync(archivo, "utf8").replace(/const CACHE_NAME = "[^"]+";/, 'const CACHE_NAME = "marea-segunda-version";'));
      return;
    }
    fs.createReadStream(archivo).pipe(res);
  });
  await new Promise(resolve => servidor.listen(0,"127.0.0.1",resolve));
  const origen = "http://127.0.0.1:" + servidor.address().port;
  let b;
  try {
    b = await motor.launch(motor === chromium ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH} : {executablePath: motor.executablePath()});
    const contexto = await b.newContext({timezoneId:"Europe/Madrid",viewport:{width:390,height:844}});
    const p = await contexto.newPage();
    await p.context().route("**/*", r => new URL(r.request().url()).origin === origen ? r.continue() : r.abort());
    await p.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
    await p.goto(origen + "/index.html?variante=0#home");
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null);
    assert.equal(await p.evaluate(async () => !!await caches.match("./marea/hoy.css")), false);
    await p.goto(origen + "/index.html?variante=marea#home");
    await p.waitForFunction(async () => (await Promise.all(["hoy.css","casa.webp","faro.webp"].map(x => caches.match("./marea/"+x)))).every(Boolean));
    if (process.argv.includes("--actualizar")) {
      const otra = await p.context().newPage();
      await otra.goto(origen + "/index.html?variante=0#home");
      for (const tab of [p, otra]) await tab.evaluate(() => {
        window.controlPrevio = navigator.serviceWorker.controller;
      });
      actualizar = true;
      await p.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
      for (const tab of [p, otra]) await tab.waitForFunction(() =>
        navigator.serviceWorker.controller && navigator.serviceWorker.controller !== window.controlPrevio);
      await p.waitForFunction(async () => {
        if (!(await caches.keys()).includes("marea-segunda-version")) return false;
        const segunda = await caches.open("marea-segunda-version");
        return (await Promise.all(["hoy.css","casa.webp","faro.webp"].map(x => segunda.match("./marea/" + x)))).every(Boolean);
      });
      assert.equal(await otra.locator(".marea-costa").count(), 0);
    }
    cortado = true;
    await p.reload();
    await p.locator(".marea-costa").waitFor();
    assert.equal(await p.locator(".marea-costa").evaluate(el => getComputedStyle(el).display),"grid");
    assert.match(await p.locator(".marea-saldo").innerText(), /10.350/);
    await p.evaluate(() => Promise.all(["casa","faro"].map(x => { const i = new Image(); i.src = "./marea/"+x+".webp"; return i.decode(); })));
    console.log(motor.name(),"OK");
  } finally { await b?.close(); servidor.close(); servidor.closeAllConnections(); }
}
Promise.allSettled([probar(chromium),probar(webkit)]).then(resultados => {
  for (const r of resultados) if (r.status === "rejected") { console.error(r.reason); process.exitCode=1; }
});
