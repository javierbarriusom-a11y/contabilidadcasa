"use strict";
// Con las cifras ocultas no se ve ni se anuncia ningún importe. Solo las demos locales, sin tráfico externo.
// node probar-privacidad.cjs [--webkit] [--motor] [--dir=ruta con otros escritorio.html y movil.html]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright");

const IMPORTE = /\d[\d.,]*[\s\u00a0\u202f]*(?:€|euros?(?![a-z]))|(?<!•••• )€[\s\u00a0]*\d/i;
// Cantidades de la demo que podrían salir sin el símbolo.
const SUELTO = /(?<![\d.,])(?:\d{1,3}(?:\.\d{3})+|4730|5620|10350|4800|2600|1750|1500|1350|7230|6000|12000|3500|2500|600|750|400|295|185)(?![\d.,])/;
const dir = process.argv.find(a => a.startsWith("--dir="))?.slice(6) || __dirname;
const motor = process.argv.includes("--webkit") ? webkit : chromium;
const conMotor = process.argv.includes("--motor");

// Todo lo que está en el documento: texto, nombres accesibles y valores de campos legibles.
function leer() {
  const t = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const el = n.nodeType === 3 ? n.parentElement : n;
    if (el.closest("script,style,[hidden],#cajp,#cajd,header.pb")) continue;
    if (n.nodeType === 3) { if (n.data.trim()) t.push(n.data); continue; }
    for (const a of ["aria-label", "aria-valuetext", "aria-description", "title", "alt", "placeholder", "label"])
      if (n.hasAttribute(a)) t.push(n.getAttribute(a));
    if (n.matches("input")) {
      if (["number", "text", "search"].includes(n.type)) t.push("campo " + n.value);
      // Un deslizador de importe sin texto alternativo anuncia el número.
      if (n.matches("[data-i^=precio][type=range]") && !n.hasAttribute("aria-valuetext")) t.push("deslizador " + n.value);
    }
  }
  return t;
}

async function probar(nombre, width) {
  const browser = await motor.launch({ executablePath: motor === chromium ? process.env.PLAYWRIGHT_CHROMIUM_PATH || motor.executablePath() : motor.executablePath() });
  const fallos = [];
  try {
    const p = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block", reducedMotion: "reduce" });
    const errores = [];
    p.on("pageerror", e => errores.push(e.message));
    const base = conMotor ? require("./conectar.cjs")(nombre) : fs.readFileSync(path.resolve(dir, nombre + ".html"), "utf8");
    const body = base.replace("function arranca(d){", "window.irA=v=>go(v);window.pantallas=()=>PANT.map(p=>p.id);function arranca(d){");
    const url = "https://demo.invalid/" + nombre + ".html";
    await p.route("**/*", r => r.request().url().split("#")[0] === url ? r.fulfill({ body, contentType: "text/html" }) : r.abort());
    await p.goto(url);
    const cdp = motor === chromium ? await p.context().newCDPSession(p) : null;
    const pausa = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))));

    async function sinImportes(donde) {
      await pausa();
      const textos = await p.evaluate(leer);
      // Árbol accesible. El del navegador (Chromium) ya entrega puntos en un campo de contraseña.
      // El valor de un deslizador se excluye: arriba se exige aria-valuetext en los de importe.
      if (cdp) {
        const { nodes } = await cdp.send("Accessibility.getFullAXTree");
        for (const n of nodes) if (!n.ignored) for (const v of [n.name, n.role?.value === "slider" ? null : n.value, n.description])
          if (v?.value !== undefined) textos.push(String(v.value));
      }
      // El árbol que calcula Playwright sí lee el valor de una contraseña: se vacía mientras se toma.
      await p.evaluate(() => document.querySelectorAll("input[type=password]").forEach(e => { e.dataset.valor = e.value; e.value = ""; }));
      textos.push(...(await p.locator("body").ariaSnapshot()).split("\n").map(t => t.replace(/^(\s*- slider[^:]*):.*$/, "$1")));
      await p.evaluate(() => document.querySelectorAll("input[type=password]").forEach(e => { e.value = e.dataset.valor; delete e.dataset.valor; }));
      // Los años y las rutas no son importes.
      const malos = [...new Set(textos.filter(t => IMPORTE.test(t) || SUELTO.test(t)))];
      if (malos.length) fallos.push(donde + ": " + malos.slice(0, 4).map(t => t.trim().slice(0, 100)).join(" | "));
    }
    const visible = s => p.locator(s + ":visible").first();
    const foco = () => p.evaluate(() => { const a = document.activeElement; return a === document.body ? "body" : a.id || a.dataset.a || a.tagName; });
    async function comprobarFoco(esperado, donde) {
      const f = await foco();
      if (f !== esperado) fallos.push(donde + ": el foco acaba en " + f + " y no en " + esperado);
    }
    async function foto(v) {
      await p.evaluate(v => window.irA(v), v);
      await pausa();
      return p.evaluate(() => [document.querySelector("#vista").innerText,
        [...document.querySelectorAll("#vista [aria-label],#vista [aria-valuetext]")].map(e => e.getAttribute("aria-label") + "/" + e.getAttribute("aria-valuetext")),
        [...document.querySelectorAll("#vista input")].map(e => e.type + ":" + e.value + ":" + e.getAttribute("autocomplete"))]);
    }

    const pantallas = await p.evaluate(() => window.pantallas().filter(v => !["Noche", "MGasto"].includes(v)));
    const antes = {};
    for (const v of pantallas) antes[v] = await foto(v);
    await p.evaluate(() => window.irA("Hoy"));

    // 1. Ocultar desde el menú propio de cada formato, con teclado.
    if (width < 900) {
      await visible('[data-go="Mas"]').click();
      await visible('#vista .busq[data-a="busca"]').click();
      await p.locator("#dlg [role=option]", { hasText: "Ocultar las cifras" }).click();
      await pausa();
      await comprobarFoco("busca", "buscador");
      await visible('nav [data-go="Hoy"]').click();
    } else {
      const boton = visible('.nav [data-a="ocultar"]');
      await boton.focus();
      await boton.press("Enter");
      await comprobarFoco("ocultar", "barra lateral, teclado");
      await boton.press("Enter");
      await boton.click();
      await comprobarFoco("ocultar", "barra lateral, ratón");
    }
    await sinImportes("Hoy tras ocultar");
    const hoy = await p.locator("#vista").innerText();
    if (!/llegáis/i.test(hoy)) fallos.push("Hoy pierde el veredicto de urgencia");
    if (!/de enero/.test(hoy)) fallos.push("Hoy oculta fechas");

    // 2. Recorrido por todas las pantallas, apartados del detalle y ventanas.
    for (const v of pantallas) { await p.evaluate(v => window.irA(v), v); await sinImportes(v); }
    for (const modo of ["Cronología", "Marea", "Calendario"]) {
      await p.evaluate(() => window.irA("Agenda"));
      await visible('[data-agmodo="' + modo + '"]').click();
      await sinImportes("Agenda " + modo);
    }
    await p.evaluate(() => window.irA("Prevision"));
    await visible('[data-a="ver:calor"]').click();
    await sinImportes("Mapa de calor");
    await p.evaluate(() => window.irA("Hoy"));
    const graficas = ".mx .track:visible,.mx .ring:visible,.mx .spline:visible,.barra:visible";
    assert.equal(await p.locator(graficas).count(), 0, "proporciones a la vista en Hoy");
    await visible(".pasos [data-mx]").click();
    for (let i = 0; i < 6; i++) { await p.locator(".tabs2 button").nth(i).click(); await sinImportes("detalle " + i); }
    assert.equal(await p.locator(graficas).count(), 0, "proporciones a la vista");
    await p.locator(".back2").click();
    async function ventana(v, selector, nombre) {
      await p.evaluate(v => window.irA(v), v);
      const b = p.locator(selector + ":visible").first();
      if (!await b.count()) return fallos.push("no aparece " + nombre);
      await b.click();
      await sinImportes("ventana " + nombre);
      const campo = p.locator("#dlg input:not([type=checkbox])").first();
      if (await campo.count() && await campo.getAttribute("data-tapado") !== null) {
        await campo.fill("123"); await sinImportes("campo escrito en " + nombre);
        assert.equal(await campo.inputValue(), "123");
      }
      await p.keyboard.press("Escape");
    }
    await ventana("Hoy", '#vista [data-a="saldos"]', "saldos");
    await ventana("Inversion", '#vista [data-a="inv"]', "inversión");
    await ventana("Ahorro", '#vista [data-a="obj"]', "objetivo");
    await ventana("Contratos", '#vista [data-a="llama:b"]', "llamada");
    if (width >= 900) await ventana("Hoy", '#vista [data-a="gasto"]', "gasto");
    // Lo que se pinta después: aviso e historial creados con las cifras ocultas.
    await p.evaluate(() => window.irA("Bandeja"));
    await visible('#vista [data-a="cob2:0"]').click();
    await p.locator("#f-x").fill("4900");
    await sinImportes("campo de otro importe");
    await p.locator("#dlg .b.p").click();
    await sinImportes("Bandeja tras responder");
    // La respuesta dada a ciegas conserva su cifra en el historial y vuelve a verse al mostrar.
    async function interruptor() {
      await p.evaluate(() => window.irA(window.pantallas().includes("Mas") ? "Mas" : "Ajustes"));
      await visible("#aj-oculto").click();
      await comprobarFoco("aj-oculto", "casilla, ratón");
      await p.evaluate(() => window.irA("Bandeja"));
    }
    await interruptor();
    assert.match(await p.locator("#vista").innerText(), /recibida, 4\.900\s€/);
    await interruptor();
    await sinImportes("historial otra vez oculto");
    await p.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<div id="tarde" title="Quedan 8.227 €"><svg aria-label="1.500&nbsp;€"><text>−250 €</text></svg>Son 12,50 euros el 28 de diciembre</div>'));
    await sinImportes("pintado posterior");
    assert.equal(await p.locator("#tarde").evaluate(e => /28 de diciembre/.test(e.textContent)), true);
    await p.evaluate(() => document.querySelector("#tarde").remove());

    // 3. Persiste al recargar y al navegar.
    await p.reload();
    await sinImportes("tras recargar");
    await p.evaluate(() => window.irA("Deuda"));
    await sinImportes("Deuda tras recargar");

    // 4. Mostrar desde el interruptor: todo vuelve tal cual.
    await p.evaluate(() => window.irA(window.pantallas().includes("Mas") ? "Mas" : "Ajustes"));
    const casilla = visible("#aj-oculto");
    await casilla.focus();
    await casilla.press("Space");
    assert.equal(await casilla.isChecked(), false);
    await comprobarFoco("aj-oculto", "casilla");
    for (const v of pantallas) {
      // Ajustes y «Más» reflejan el propio interruptor y la respuesta dada en Bandeja ya no está tras recargar.
      assert.deepEqual(await foto(v), antes[v], v + " no vuelve igual");
    }
    assert.equal(await p.locator('input[type=password],[data-tapado]').count(), 0);
    await p.reload();
    await p.evaluate(() => window.irA("Deuda"));
    assert.match(await p.locator("#vista h1").innerText(), /6\.000\s€/);

    assert.deepEqual(errores, []);
    assert.deepEqual(fallos, []);
    console.log(motor.name(), nombre, width, "OK");
  } catch (e) {
    console.log(motor.name(), nombre, width, "FALLA", fallos.length, "hallazgos");
    for (const f of fallos) console.log("  -", f);
    if (!fallos.length || !e.actual) console.log("  ", e.message.split("\n").slice(0, 12).join("\n   "));
    process.exitCode = 1;
  } finally { await browser.close(); }
}
(async () => { for (const [nombre, width] of [["movil", 390], ["escritorio", 1440]]) await probar(nombre, width); })();
