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
    const demo = require("./conectar.cjs")(tipo);
    await p.route(origen+"/demo", r=>r.fulfill({body:demo,contentType:"text/html"}));
    await p.goto(origen+"/demo");
    const enlaces = await p.locator(".pasos > :is(a,button)").evaluateAll(
      lista=>lista.map(a=>a.outerHTML));
    assert.equal(enlaces.length,6);
    await p.goto(origen+"/index.html?variante=marea#home");
    assert.equal(await p.evaluate(()=>baseData.metadata.sourceWorkbook),"demo-publico-anonimizado");
    await p.addScriptTag({content:"window.conectarDestinos="+require("./destinos.cjs").toString()});
    for (const [nombre,selector,destino] of [
      ["gasto","#hoyV2 [data-hoy-v2-expense]","#homeQuickExpenseDialog[open]"],
      ["Permitir","#hoyV2 [data-permitir-abrir]","#permitirDialog[open]"],
      ["detalle","#hoyV2 [data-hoy-v2-detail][aria-expanded]","#home.hoy-v2-detalle"],
      ["Importar",null,"#registrarTab-import[aria-selected=true]"],
      ["Control","#abrirControl","#control-cuentas"],
      ["Agenda","#hoyV2 [data-plan-agenda-ver]","#plan .prev-v2-agenda"]
    ]) {
      await p.locator(selector || "#hoyV2 .hoy-v2-atajos").first().waitFor({timeout:12000});
      await p.evaluate(({enlaces,selector,nombre})=>{
        const home=document.querySelector("#home");
        const montar=()=>{
          const barra=document.createElement("div");
          barra.innerHTML=enlaces.join("");
          window.conectarDestinos(barra,home);
          return barra;
        };
        if (selector) {
          const original=home.querySelector(selector);
          const prueba=montar();
          original.disabled=true;
          try {
            prueba.querySelector('[data-destino='+nombre+']').click();
            if (![prueba,montar()].every(b=>b.querySelector('[data-destino='+nombre+']').disabled))
              throw Error("Permiso no respetado");
          } finally { original.disabled=false; }
        }
        document.querySelector("#prueba")?.remove();
        const barra=montar();
        barra.id="prueba";
        home.querySelector("#hoyV2 .hoy-v2-atajos").prepend(barra);
      },{enlaces,selector,nombre});
      await p.locator('#prueba [data-destino='+nombre+']').click({timeout:30000});
      await p.locator(destino).first().waitFor({timeout:15000});
      if (nombre==="detalle") {
        const boton=p.locator("#prueba [data-destino=detalle]");
        assert.equal(await boton.getAttribute("aria-expanded"),"true");
        await boton.click();
        assert.equal(await boton.getAttribute("aria-expanded"),"false");
        await p.locator(destino).waitFor({state:"detached"});
      } else if (nombre==="gasto" || nombre==="Permitir") {
        await p.keyboard.press("Escape");
        await p.locator(destino).waitFor({state:"detached"});
      } else await p.goBack();
      console.log(tipo,nombre);
      await p.locator("#home").waitFor();
    }
    assert.deepEqual(errores,[]);
    console.log(motor.name(),tipo,"OK");
  } finally {await navegador.close();}
}
(async()=>{for(const width of [390,1440]) await probar(process.argv.includes("--webkit")?webkit:chromium,width)})()
.catch(e=>{console.error(e);process.exitCode=1});
