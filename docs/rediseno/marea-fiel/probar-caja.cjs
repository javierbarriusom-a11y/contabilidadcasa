"use strict";

// Accesos Marea. Solo la demo compilada con npm run build:site, sin tráfico externo.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const dist = path.resolve(__dirname, "../../../dist");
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
    const tipo = width===390 ? "movil" : "escritorio";
    await p.goto(origen+"/index.html?variante=marea#home");
    await p.locator("#hoyV2 .hoy-v2-figure").first().waitFor();
    await p.addScriptTag({content:"window.leerCaja="+require("./caja.cjs").toString()});
    const datos=await p.evaluate(()=>[leerCaja(),leerCaja(37),leerCaja(0,true)]);
    assert.equal(datos[2],null);
    // Al día siguiente el último saldo ya no acredita el disponible actual.
    await p.clock.setFixedTime(new Date("2026-12-29T12:00:00+01:00"));
    datos.push(await p.evaluate(()=>leerCaja()));
    assert.equal(datos[3],null);
    await p.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
    const html=require("./conectar.cjs")(tipo)
      .replace("function detalle(i){",()=>"window.alternarCifras=()=>A.ocultar();"+require("./caja.cjs").render.toString()+"\nfunction detalle(i){")
      .replace(/^\(\)=>card\('Hasta el próximo cobro'.*$/m,"()=>cajaConectada(window.datosCaja),")
      .replace('${indicadores()}<div class="dos">','${i===2?"":indicadores()}<div class="dos">');
    await p.route(origen+"/demo",r=>r.fulfill({body:html,contentType:"text/html"}));
    await p.goto(origen+"/demo");
    await p.locator(".pasos [data-mx]").click();
    for(const [i,d] of datos.entries()){
      await p.evaluate(valor=>{window.datosCaja=valor},d);
      await p.locator('.tabs2 [data-mx="2"]').click();
      const caja=p.locator(".vista2 .dos");
      if(!d){
        assert.match(await caja.innerText(),/Faltan datos/);
        assert.doesNotMatch(await caja.innerText(),/€/);
        assert.equal(await caja.locator(".track").count(),0);
        await caja.getByText("Control de cuentas",{exact:true}).waitFor();
        continue;
      }
      const valores=await caja.locator(".mrow b").allTextContents();
      const centimos=valores.map(t=>Number(t.replace(/[^0-9-]/g,"")));
      const delta=i*37;
      assert.deepEqual(centimos,[1035000+delta,972700+delta,150000,822700+delta,723000,312000+delta]);
      assert.match(await caja.innerText(),/7 de enero/);
    }
    // Volver del estado incompleto con privacidad activa. La barra también revela proporciones.
    for(const oculto of [true,false]){
      await p.evaluate(valor=>{window.datosCaja=valor;window.alternarCifras()},datos[0]);
      await p.locator('.tabs2 [data-mx="2"]').click();
      const caja=p.locator(".vista2 .dos");
      const cifras=await caja.locator(".mrow b").allTextContents();
      assert.equal(cifras.length,6);
      assert.ok(cifras.every(t=>oculto ? t==="•••• €" : /[0-9]/.test(t)));
      assert.equal(await caja.locator(".track").count(),oculto?0:1);
      await caja.getByText("Abrir agenda",{exact:true}).waitFor();
    }
    assert.deepEqual(errores,[]);
    console.log(motor.name(),tipo,"OK");
  } finally {await navegador.close();}
}
(async()=>{for(const width of [390,1440]) await probar(process.argv.includes("--webkit")?webkit:chromium,width)})()
.catch(e=>{console.error(e);process.exitCode=1});
