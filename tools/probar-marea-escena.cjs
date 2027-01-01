"use strict";
// Marea · la escena de Hoy en la app compilada, con los datos ficticios públicos, perfil limpio y sin red externa.
// npm run build:site && node tools/probar-marea-escena.cjs [--webkit]   ·   CAPTURAS=carpeta guarda una imagen por estado.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const { default: AxeBuilder } = require("@axe-core/playwright");
const dist = path.resolve(__dirname, "../dist");
const origen = "http://localhost";
const motor = process.argv.includes("--webkit") ? webkit : chromium;
const IMPORTE = /\d[\d.,]*[\s\u00a0\u202f]*€/;

async function probar(navegador, tipo, width, height) {
  const contexto = await navegador.newContext({ serviceWorkers: "block", timezoneId: "Europe/Madrid", locale: "es-ES", viewport: { width, height } });
  const p = await contexto.newPage(), errores = [];
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errores.push(e.message));
  // WebKit anima el desplazamiento de Playwright y el clic cae donde estaba el botón (ver «safari» en playwright.config.cjs). Aquí se prueba
  // la animación del agua, así que no vale pedir movimiento reducido: solo se quita el desplazamiento suave y se espera a que pare.
  await p.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: "html{scroll-behavior:auto!important}" }))));
  const quieta = () => p.evaluate(() => new Promise((ok) => { let y = -1, n = 0; const mira = setInterval(() => { n = scrollY === y ? n + 1 : 0; y = scrollY; if (n > 3) { clearInterval(mira); ok(); } }, 50); }));
  let sinEscena = false;
  await contexto.route("**/*", (ruta) => {
    const url = new URL(ruta.request().url()), archivo = path.resolve(dist, "." + url.pathname);
    if (url.origin !== origen || (sinEscena && url.pathname.includes("/marea/escena")) || !archivo.startsWith(dist + path.sep) || !fs.statSync(archivo, { throwIfNoEntry: false })?.isFile()) return ruta.abort();
    return ruta.fulfill({ path: archivo });
  });
  await p.clock.setFixedTime(new Date("2026-12-28T12:00:00+01:00"));
  // Con «#home» en la dirección, goto a la misma no recarga en Chromium.
  const abrir = async () => { await (p.url().startsWith(origen) ? p.reload() : p.goto(`${origen}/index.html?variante=marea#home`)); await p.locator("#hoyV2 .hoy-v2-hero").waitFor(); };
  const escena = p.locator("#mareaEscena"), cifra = escena.locator(".esc-disponible strong"), dia = escena.locator(".esc-dia"), control = p.locator("#mareaDia");
  const foto = async (n) => { if (process.env.CAPTURAS) { await p.waitForTimeout(900); await p.screenshot({ path: path.join(process.env.CAPTURAS, `${n}-${tipo}.png`) }); } };
  const motorDia = (i) => p.evaluate((n) => { const f = canonicalDailyEngineRuns.active.rows, a = f.findIndex((r) => r.date === "2026-12-28"); return [f[a + n].date, Math.round(((n ? f[a + n].total : f[a].openingTotal) + 10350 - f[a].openingTotal) * 100) / 100]; }, i);
  const numero = (t) => Number(t.replace(/[^\d,−-]/g, "").replace("−", "-").replace(",", "."));

  await abrir();
  await escena.waitFor();
  // 1. Las cifras, al céntimo, y la página entera a la vista desde arriba.
  await p.waitForFunction(() => scrollY === 0);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width, "sin desbordar");
  assert.equal(numero(await cifra.innerText()), 8227);
  assert.match(await cifra.innerText(), /≈/);
  assert.match(await escena.innerText(), /7 de enero, con 9\.727\s€/);
  await foto("normal"); if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, `entera-${tipo}.png`), fullPage: true });
  // Los cuatro indicadores dicen lo mismo que las tarjetas de siempre y que el plan del mes.
  const dato = (t) => escena.locator(".esc-dato", { hasText: t });
  const fuente = await p.evaluate(() => ({ salud: Number(document.getElementById("homeHealthScoreValue").textContent), gasto: homeMonthAtAGlance("2026-12-28", 0).plannedExpense, reserva: hoyV2UltimoModelo.protectedReserve, margenMes: lastSimulation.find((r) => r.detailMonthKey === "2026-12").netBeforeSaving }));
  assert.equal(await dato("Salud financiera").locator("strong").innerText(), `${Math.round(fuente.salud)} / 100`);
  assert.match(await dato("Salud financiera").innerText(), /Parcial: faltan 2 de 5/);
  assert.equal(numero(await dato("Gasto previsto").locator("strong").innerText()), fuente.gasto);
  assert.equal(numero(await dato("Reserva protegida").locator("strong").innerText()), fuente.reserva);
  assert.match(await dato("Reserva protegida").innerText(), /3\.120\s€ de margen/);
  assert.equal(numero(await dato("Capacidad del mes").locator("strong").innerText()), fuente.margenMes);
  for (const c of await escena.locator(".esc-dato").all()) assert.ok((await c.boundingBox()).height < 190, "tarjeta de altura normal");
  const faltas = (await new AxeBuilder({ page: p }).include("#mareaEscena").include(width > 860 ? "#primarySidebar" : "#mareaEscena").analyze()).violations;
  assert.deepEqual(faltas.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`), [], "axe");
  // 2. Mover la fecha: cada día enseña lo que dice el motor, y el disponible no cambia.
  for (const i of [0, 5, 10, 11, 17]) {
    await control.fill(String(i));
    const [, valor] = await motorDia(i);
    await p.waitForFunction((v) => document.querySelector(".esc-dia b").textContent.replace(/[^\d,]/g, "").replace(",", ".") === String(v), valor);
    assert.match(await control.getAttribute("aria-valuetext"), IMPORTE);
    assert.equal(numero(await cifra.innerText()), 8227, "el disponible no depende del día elegido");
  }
  await control.focus(); await p.keyboard.press("Home"); await p.keyboard.press("ArrowRight");
  assert.equal(await control.inputValue(), "1", "con el teclado");
  const caja = await escena.locator(".esc-mar").boundingBox();
  await p.mouse.move(caja.x + 150, caja.y + caja.height * 0.5); await p.mouse.down(); await p.mouse.move(caja.x + caja.width * 0.6, caja.y + caja.height * 0.5); await p.mouse.up();
  assert.ok(Number(await control.inputValue()) > 5, "arrastrando la casa");
  await control.fill("10"); await foto("dia-minimo");
  // 3. Parar el agua: no cambia ni un píxel, y se recuerda.
  const lienzo = () => p.evaluate(() => document.querySelector(".esc-mar canvas").toDataURL());
  const pausa = p.locator("[data-marea-pausa]");
  await p.waitForTimeout(600);
  const a = await lienzo(); await p.waitForTimeout(250); assert.notEqual(await lienzo(), a, "el agua se mueve");
  await pausa.click(); assert.equal(await pausa.innerText(), "Mover el agua");
  await p.waitForTimeout(80); const b = await lienzo(); await p.waitForTimeout(250); assert.equal(await lienzo(), b, "parada");
  await abrir(); await escena.waitFor(); assert.equal(await pausa.innerText(), "Mover el agua"); await pausa.click();
  // 4. Cifras ocultas: ni importes ni una curva que los insinúe; se recuerda y vuelve.
  const ojo = p.locator("#ocultarCifrasToggle");
  await ojo.click();
  await p.waitForFunction(() => /•••/.test(document.querySelector(".esc-disponible strong").textContent));
  assert.doesNotMatch(await escena.innerText(), IMPORTE);
  assert.doesNotMatch(await escena.ariaSnapshot(), IMPORTE);
  assert.equal(await escena.locator(".esc-barra, .esc-curva").count(), 0, "ni barras ni curva");
  assert.doesNotMatch(await escena.locator(".esc-datos").innerText(), /\d+ %|\d+ \/ 100/);
  assert.doesNotMatch(await control.getAttribute("aria-valuetext"), IMPORTE);
  await pausa.click(); await p.waitForTimeout(80);
  const casaY = async (i) => { await control.fill(String(i)); await p.waitForTimeout(60); return p.evaluate(() => document.querySelector(".esc-casa").getBoundingClientRect().top); };
  assert.ok(Math.abs(await casaY(0) - await casaY(17)) < 14, "el nivel no delata el saldo");
  await pausa.click(); await foto("cifras-ocultas");
  await abrir(); await escena.waitFor(); assert.doesNotMatch(await escena.innerText(), IMPORTE, "tras recargar");
  await ojo.click(); await p.waitForFunction(() => /8\.227/.test(document.querySelector(".esc-disponible strong").textContent));
  // 5. «Sí, coinciden»: queda guardado con fecha de hoy, sobrevive a recargar y «Deshacer» devuelve también el modo.
  const saldos = () => p.evaluate(() => [state.balanceMode, state.balanceDate, accountBalancesFromState().total]);
  const antes = await saldos();
  await p.locator("[data-marea-coinciden]").click();
  await escena.getByText("Saldos confirmados hoy").waitFor();
  assert.deepEqual(await saldos(), ["manual", "2026-12-28", 10350]);
  assert.doesNotMatch(await cifra.innerText(), /≈/);
  await foto("confirmado");
  await p.locator(".undo-toast button").first().click();
  await p.locator("[data-marea-coinciden]").waitFor();
  assert.deepEqual(await saldos(), antes);
  await p.locator("[data-marea-coinciden]").click(); await escena.getByText("Saldos confirmados hoy").waitFor();
  await abrir(); await escena.getByText("Saldos confirmados hoy").waitFor();
  assert.deepEqual(await saldos(), ["manual", "2026-12-28", 10350], "tras recargar");
  // 6. Los accesos llevan a su sitio y se puede volver.
  await control.fill("10"); await p.locator("[data-marea-ver-dia]").click();
  await p.locator("#prevV2DiaTitulo").waitFor(); assert.match(await p.locator("#prevV2DiaTitulo").innerText(), /7/);
  await p.goBack(); await escena.waitFor(); assert.equal(await control.inputValue(), "10", "vuelve al día elegido");
  for (const [nombre, destino] of [["Control de cuentas", "#control-cuentas"], ["Importar", "#registrarTab-import[aria-selected=true]"]]) {
    await escena.getByRole("button", { name: nombre, exact: true }).click();
    await p.locator(destino).waitFor(); assert.equal(await p.locator("#home").isVisible(), false, nombre);
    await p.goBack(); await escena.waitFor();
  }
  await escena.getByRole("button", { name: "Agenda", exact: true }).click(); await p.locator("#plan").waitFor(); await p.goBack(); await escena.waitFor();
  for (const nombre of ["+ Registrar gasto", "Simular"]) { await escena.getByRole("button", { name: nombre, exact: true }).click(); await p.locator("dialog[open]").first().waitFor(); await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector("dialog[open]")); }
  // Los indicadores abren su área y desde la pestaña Hoy se vuelve a la escena.
  for (const [nombre, area] of [["Gasto previsto", "mes"], ["Reserva protegida", "caja"], ["Salud financiera", "patrimonio"]]) {
    await dato(nombre).click(); await p.locator(`#hoyV2Tab-${area}[aria-selected="true"]`).waitFor();
    if (area === "patrimonio") assert.equal(await p.evaluate(() => document.activeElement.id), "homeHealthScoreCard");
    assert.equal(await escena.count(), 0); await p.locator("#hoyV2Tab-hoy").click(); await escena.waitFor();
  }
  await dato("Capacidad del mes").click(); await p.locator("#home").waitFor({ state: "hidden" }); await p.goBack(); await escena.waitFor();
  await quieta();
  await escena.getByRole("button", { name: /Ver todo el detalle/ }).click(); await p.locator("#home.hoy-v2-detalle").waitFor();
  await quieta();
  await escena.getByRole("button", { name: "Ocultar el detalle" }).click(); await p.locator("#home:not(.hoy-v2-detalle)").waitFor(); await escena.getByRole("button", { name: /Ver todo el detalle/ }).click();
  // 7. Menú: la barra estrecha y, con «Más», todo lo de siempre.
  if (width > 860) {
    await p.evaluate(() => scrollTo(0, 0));
    const mas = p.locator("#mareaMas"); await mas.click();
    for (const s of ["#advancedNav", "#familyContextSwitch", "#syncPanel", "#navPieV2", "#versionStamp"]) assert.ok(await p.locator(s).isVisible(), s);
    await foto("menu"); await p.keyboard.press("Escape"); assert.equal(await mas.getAttribute("aria-expanded"), "false");
  }
  // 8. Números rojos: se dice el día y cuánto falta, también en la curva.
  await p.evaluate(() => { document.getElementById("home").classList.remove("hoy-v2-detalle"); setBalancePulseState({ caixa: 1100, mediolanum: 800 }, isoLocalDate(new Date())); scrollTo(0, 0); });
  await p.locator('.esc-mar[data-marea-estado="riesgo"]').waitFor();
  assert.equal(numero(await cifra.innerText()), -223); assert.match(await escena.locator("h2").innerText(), /7 de enero faltan 223\s€/);
  await p.waitForFunction(() => document.querySelector(".esc-dia").getBoundingClientRect().bottom <= document.querySelector(".esc-disponible").getBoundingClientRect().top + 1 || document.querySelector(".esc-dia").getBoundingClientRect().left >= document.querySelector(".esc-disponible").getBoundingClientRect().right - 1);
  await foto("urgente");
  await ojo.click(); await escena.getByText("no llegáis al suelo").waitFor(); assert.doesNotMatch(await escena.innerText(), IMPORTE); await ojo.click();
  // 9. Sin datos: no se inventa nada.
  await p.evaluate(() => MareaEscena.montar({ serie: [], suelo: 1500, margen: null, fechaMinimo: "", etiqueta: "Disponible para gastar", manual: false, cobro: "", cobroPasado: "", confirmado: false, cuentas: [], confirmar() {}, verDia() {} }));
  assert.equal(await cifra.innerText(), "—"); assert.equal(await control.count(), 0); await foto("sin-datos");
  // 10. Si la escena no llega, Hoy sigue con el piloto y su cifra.
  sinEscena = true; await abrir(); await p.locator("#hoyV2 .marea-costa").waitFor(); assert.equal(await escena.count(), 0); assert.ok(await p.locator("#hoyV2 .hoy-v2-figure").isVisible());
  assert.deepEqual(errores, []);
  console.log(motor.name(), tipo, width, "OK");
  await contexto.close();
}

(async () => {
  if (process.env.CAPTURAS) fs.mkdirSync(process.env.CAPTURAS, { recursive: true });
  const navegador = await motor.launch({ executablePath: (motor === chromium && process.env.PLAYWRIGHT_CHROMIUM_PATH) || motor.executablePath() });
  try { await Promise.all([["movil", 390, 844], ["escritorio", 1440, 900]].map((c) => probar(navegador, ...c))); } finally { await navegador.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
