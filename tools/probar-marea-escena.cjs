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
  let sinEscena = false, hogarVacio = false, libro = null;
  // Un hogar recién estrenado: la misma app sin partidas, deudas ni saldos.
  const vacio = () => { const caja = { window: {} }; require("node:vm").runInNewContext(fs.readFileSync(path.join(dist, "data.js"), "utf8"), caja); const d = caja.window.FINANCE_DATA;
    const cero = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, typeof v === "number" ? 0 : Array.isArray(v) ? [] : v]));
    return `window.FINANCE_DATA=${JSON.stringify({ ...d, assumptions: { ...cero(d.assumptions), ...libro?.supuestos, extraDebts: [] }, sourcePlan: cero(d.sourcePlan), sourceBalances: libro?.saldos || cero(d.sourceBalances), derived: cero(d.derived), monthlyPlanning: { ...d.monthlyPlanning, sections: d.monthlyPlanning.sections.map((x) => ({ ...x, rows: [] })) } })}`; };
  await contexto.route("**/*", (ruta) => {
    const url = new URL(ruta.request().url()), archivo = path.resolve(dist, "." + url.pathname);
    if (url.origin !== origen || (sinEscena && url.pathname.includes("/marea/escena")) || !archivo.startsWith(dist + path.sep) || !fs.statSync(archivo, { throwIfNoEntry: false })?.isFile()) return ruta.abort();
    if (hogarVacio && url.pathname === "/data.js") return ruta.fulfill({ contentType: "text/javascript", body: vacio() });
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
  assert.ok(fuente.salud > 0); assert.match(await dato("Salud financiera").innerText(), /Salud parcial\s+3 de 5 factores/); assert.doesNotMatch(await dato("Salud financiera").innerText(), /100/);
  assert.equal(numero(await dato("Gasto previsto").locator("strong").innerText()), fuente.gasto);
  assert.equal(numero(await dato("Reserva protegida").locator("strong").innerText()), fuente.reserva);
  assert.match(await dato("Reserva protegida").innerText(), /3\.120\s€ de margen/);
  assert.equal(numero(await dato("Capacidad del mes").locator("strong").innerText()), fuente.margenMes);
  for (const c of await escena.locator(".esc-dato").all()) assert.ok((await c.boundingBox()).height < 190, "tarjeta de altura normal");
  const faltas = (await new AxeBuilder({ page: p }).include("#mareaEscena").include("#primarySidebar").include(width > 860 ? "#mareaEscena" : "#barraDestinosV2").analyze()).violations;
  assert.deepEqual(faltas.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`), [], "axe");
  // 1b. Móvil: de un vistazo, la fecha y los seis accesos, sin nada encima. Con la letra al doble la escena crece y nada se pisa.
  if (width <= 860) {
    const tapados = () => p.evaluate(() => [...document.querySelectorAll("#mareaEscena .esc-mover :is(input, button), #mareaEscena .esc-accesos button, #mareaEscena .esc-confirma button, #primarySidebar .brand-block > button")].filter((b) => { const c = b.getBoundingClientRect(), e = document.elementFromPoint(c.left + c.width / 2, c.top + c.height - 3); return c.bottom > innerHeight || !(e && b.contains(e)) || c.height < 44; }).map((b) => b.textContent.trim() || b.id));
    assert.deepEqual(await tapados(), [], "controles a la vista y sin tapar");
    await p.locator("#mareaBuscar").click(); await p.locator("dialog[open]").first().waitFor(); await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector("dialog[open]"));
    await p.locator("#anadirFabV2").click(); await p.locator("#anadirDialogo[open]").waitFor(); await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector("dialog[open]"));
    for (const [ancho, letra] of [[320, "16px"], [600, "16px"], [820, "16px"], [width, "32px"]]) {
      await p.setViewportSize({ width: ancho, height });
      await p.evaluate((t) => { document.documentElement.style.fontSize = t; dispatchEvent(new Event("resize")); }, letra); await p.waitForTimeout(500);
      assert.deepEqual(await p.evaluate(() => {
        const caja = (q) => document.querySelector(`#mareaEscena ${q}`).getBoundingClientRect(), t = { titulo: caja("h2"), confirma: caja(".esc-confirma"), dia: caja(".esc-dia"), cifra: caja(".esc-disponible"), suelo: caja(".esc-suelo"), casa: caja(".esc-casa"), faro: caja(".esc-faro") }, n = Object.keys(t), mal = [];
        n.forEach((a, i) => n.slice(i + 1).forEach((b) => { if (t[a].bottom > t[b].top + 1 && t[a].top < t[b].bottom - 1 && t[a].right > t[b].left + 1 && t[a].left < t[b].right - 1) mal.push(`${a} y ${b}`); }));
        if (document.documentElement.scrollWidth > innerWidth) mal.push("desborda");
        return mal;
      }), [], `${ancho} px con letra de ${letra}`);
      await foto(`letra-${letra}-${ancho}`);
    }
    // 1c. La barra: seis destinos con su nombre completo para el lector de pantalla, y ninguna etiqueta pisa a otra, tampoco al 200 % de zoom.
    for (const [ancho, letra] of [[width, ""], [width, "32px"], [320, ""], [320, "32px"], [260, ""], [Math.round(width / 2), ""]]) {
      await p.setViewportSize({ width: ancho, height }); await p.evaluate((t) => { document.documentElement.style.fontSize = t; }, letra); await p.waitForTimeout(150);
      const barra = await p.evaluate(() => {
        const t = [...document.querySelectorAll("#barraDestinosV2 a, #anadirFabV2")].map((e) => { const c = e.getBoundingClientRect(), s = e.querySelector("span:last-child") || e; const copia = Object.assign(document.createElement("span"), { textContent: { movimientos: "Movim.", patrimonio: "Patrim." }[e.dataset.destino] || s.textContent.trim() });
          const f = getComputedStyle(s), d = getComputedStyle(s, "::after"); Object.assign(copia.style, { position: "fixed", whiteSpace: "nowrap", fontFamily: f.fontFamily, fontWeight: f.fontWeight, fontSize: f.fontSize === "0px" ? d.fontSize : f.fontSize }); document.body.append(copia); const w = copia.getBoundingClientRect().width; copia.remove();
          return { n: copia.textContent, izq: c.left + (c.width - w) / 2, der: c.right - (c.width - w) / 2, arriba: c.top, abajo: c.bottom, letra: parseFloat(copia.style.fontSize) }; });
        const mal = t.filter((a) => a.izq < -0.5 || a.der > innerWidth + 0.5 || a.abajo > innerHeight + 1 || a.letra < 11).map((a) => `${a.n} fuera o pequeña`);
        t.forEach((a, i) => t.slice(i + 1).forEach((b) => { if (a.arriba < b.abajo - 1 && b.arriba < a.abajo - 1 && a.izq < b.der && b.izq < a.der) mal.push(`${a.n} pisa ${b.n}`); }));
        return mal;
      });
      assert.deepEqual(barra, [], `barra a ${ancho} px ${letra}`);
      for (const nombre of ["Hoy", "Control financiero", "Movimientos", "Plan", "Patrimonio", "Decidir"]) assert.equal(await p.locator("#barraDestinosV2").getByRole("link", { name: nombre, exact: true }).count(), 1, nombre);
    }
    await p.setViewportSize({ width, height }); await p.evaluate(() => { document.documentElement.style.fontSize = ""; dispatchEvent(new Event("resize")); scrollTo(0, 0); });
  }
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
  await p.waitForFunction(() => { const [d, c] = [".esc-dia", ".esc-disponible"].map((q) => document.querySelector(q).getBoundingClientRect()); return d.bottom <= c.top + 1 || d.top >= c.bottom - 1 || d.left >= c.right - 1 || d.right <= c.left + 1; });
  await foto("urgente");
  for (const i of [0, 5, 10, 17]) { // ni la casa ni el día elegido pisan la cifra, con el agua baja
    await control.fill(String(i)); await p.waitForTimeout(700);
    if (width <= 860) assert.deepEqual(await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), c = r(".esc-disponible strong"); return [".esc-casa", ".esc-dia", ".esc-suelo"].filter((q) => { const o = r(q); return o.top + 4 < c.bottom && o.bottom > c.top + 4 && o.left < c.right && o.right > c.left; }); }), [], `día ${i}`);
  }
  await foto("urgente-despues");
  await ojo.click(); await escena.getByText("no llegáis al suelo").waitFor(); assert.doesNotMatch(await escena.innerText(), IMPORTE); await ojo.click();
  // 9. Sin datos: no se inventa nada.
  await p.evaluate(() => MareaEscena.montar({ serie: [], suelo: 1500, margen: null, fechaMinimo: "", etiqueta: "Disponible para gastar", manual: false, cobro: "", cobroPasado: "", confirmado: false, cuentas: [], confirmar() {}, verDia() {} }));
  assert.equal(await cifra.innerText(), "—"); assert.equal(await control.count(), 0); await foto("sin-datos");
  // 10. Si la escena no llega, Hoy sigue con el piloto y su cifra.
  sinEscena = true; await abrir(); await p.locator("#hoyV2 .marea-costa").waitFor(); assert.equal(await escena.count(), 0); assert.ok(await p.locator("#hoyV2 .hoy-v2-figure").isVisible());
  // 11. Hogar vacío: la escena no añade cifras ni falla; la salud se abre y se vuelve, también con las cifras ocultas.
  sinEscena = false; hogarVacio = true; await p.evaluate(() => localStorage.clear()); await abrir(); await escena.waitFor();
  assert.doesNotMatch(await escena.innerText(), /NaN|undefined|Infinity|null/);
  await foto("hogar-vacio");
  // 11a. Sin saldo del banco no se pide confirmar ni se dibuja como actual lo que sale de la previsión; los planes y su gasto previsto siguen.
  const sinSaldo = async (texto) => {
    assert.match(await escena.innerText(), texto); assert.equal(await cifra.innerText(), "—"); assert.equal(await control.count(), 0);
    assert.equal(await escena.locator("[data-marea-coinciden]").count(), 0); assert.doesNotMatch(await escena.innerText(), /Coinciden|8\.750/);
    await escena.getByRole("button", { name: "Introducir saldos", exact: true }).waitFor(); assert.match(await dato("Reserva protegida").innerText(), /Faltan los saldos/);
  };
  await sinSaldo(/Faltan los saldos/);
  for (const t of ["Gasto previsto", "Capacidad del mes"]) assert.match(await dato(t).innerText(), /—[\s\S]*Aún no hay un plan/);
  assert.equal(await escena.locator(".esc-curva").count(), 0);
  // 11a2. El cálculo de #1010 da lo mismo con Marea que sin ella: hogar nuevo, solo un ingreso, importes escritos y 1.750 € antiguos, siempre tras recargar.
  const variable = () => p.evaluate(() => [gastoVariableAcreditado(), ...["2026-12", "2027-03"].map((key) => plannedValueForRow(variableOperationalPlanningRow(), { key })), homeMonthAtAGlance("2026-12-28", 0).plannedExpense, ...lastSimulation.slice(0, 12).map((m) => m.netBeforeSaving)]);
  const igualSinMarea = async (esperado, tarjeta) => {
    await abrir(); await escena.waitFor(); const con = await variable();
    assert.deepEqual(con.slice(0, 3), esperado); assert.match(await dato("Gasto previsto").innerText(), tarjeta);
    await p.goto(`${origen}/index.html?variante=0#home`); await p.locator("#hoyV2 .hoy-v2-hero").waitFor(); assert.equal(await escena.count(), 0); assert.deepEqual(await variable(), con);
    await p.goto(`${origen}/index.html?variante=marea#home`); await p.locator("#hoyV2 .hoy-v2-hero").waitFor();
  };
  const escribe = (planned) => p.evaluate((v) => { seriesOverrides[overrideKeyForRow(variableOperationalPlanningRow(), { key: "2026-12" })] = { planned: v }; saveSeriesOverrides(); }, planned);
  await igualSinMarea([false, 0, 0], /—[\s\S]*Aún no hay un plan/);
  await p.evaluate(() => { customPlanningRows.push({ custom: true, id: "ficticia", kind: "income", label: "Ficticia", sectionName: "Ingresos", monthKey: "2026-12", plannedValue: 2000 }); saveCustomPlanningRows(); });
  await igualSinMarea([false, 0, 0], /0\s€/);
  for (const v of [1750, 600.25, 0]) { await escribe(v); await igualSinMarea([false, v, 0], v === 0 ? /0\s€/ : v === 1750 ? /1\.750\s€/ : /600/); }
  await p.evaluate(() => { scenarioSettings.migrations = { ...scenarioSettings.migrations, [VARIABLE_OPERATIONAL_MIGRATION_KEY]: "2026-07-01" }; forecastMonths().forEach((m) => { seriesOverrides[overrideKeyForRow(variableOperationalPlanningRow(), m)] = { planned: 1750, deleted: false }; }); saveSeriesOverrides(); saveScenarioSettings(); });
  await igualSinMarea([true, 1750, 1750], /1\.750\s€/);
  await p.evaluate(() => localStorage.clear()); await abrir(); await escena.waitFor();
  // 11b. En automático manda la procedencia de cada cuenta en el libro, no los importes de respaldo.
  for (const [saldos, supuestos, falta] of [
    [{ caixaBalance: 900, mediolanumBalance: 0, totalBalance: 900 }, {}, /Falta el saldo de Mediolanum/], [{ mediolanumBalance: -40, totalBalance: 900 }, {}, /Falta el saldo de CaixaBank/],
    [{ caixaBalance: 0, mediolanumBalance: 0, acreditadas: { caixa: true, mediolanum: false } }, {}, /Falta el saldo de Mediolanum/],
    [{}, { initialCash: 9000, newAccountBalance: 1800 }, /Faltan los saldos/], [{ totalBalance: 9000 }, {}, /Faltan los saldos/],
    [{ caixaBalance: 0, mediolanumBalance: 0, totalBalance: 0, acreditadas: { caixa: true, mediolanum: true } }, {}, null], [{ caixaBalance: -120, mediolanumBalance: 300, totalBalance: 180 }, {}, null]]) {
    libro = { saldos, supuestos }; await p.evaluate(() => localStorage.clear()); await abrir(); await escena.waitFor();
    if (falta) await sinSaldo(falta); else { await escena.getByText("¿Coinciden con el banco?").waitFor(); assert.equal(await control.count(), 1); }
  }
  // Al leer el Excel del plan, una celda de saldo vacía no es un 0 escrito.
  assert.deepEqual(await p.evaluate(async () => { await xlsxReady();
    const lee = (c3, d3) => { const vida = XLSX.utils.aoa_to_sheet([["", "", "2026-12-28"], [], ["", "", c3, d3], [], ["", "", "2026-12-01"]]);
      return buildFinanceDataFromWorkbook({ SheetNames: ["Plan_Ahorro_821", "Contabilidad New Life"], Sheets: { Plan_Ahorro_821: XLSX.utils.aoa_to_sheet([["x"]]), "Contabilidad New Life": vida } }, "ficticio.xlsx").sourceBalances.acreditadas; };
    return [lee(0, null), lee(null, -5), lee("0,00 €", 0), lee("", "")]; }), [{ caixa: true, mediolanum: false }, { caixa: false, mediolanum: true }, { caixa: true, mediolanum: true }, { caixa: false, mediolanum: false }]);
  libro = null; await p.evaluate(() => localStorage.clear()); await abrir(); await escena.waitFor();
  const declara = async (saldos) => { await p.evaluate((s) => {
    const clave = storageKey("balanceSettings"); localStorage.setItem(clave, JSON.stringify({ balanceDate: "2026-12-28", balanceMode: "manual", efectivoBalance: 0, ...s })); }, saldos); await abrir(); await escena.waitFor(); };
  for (let vez = 0; vez < 2; vez += 1) { // y al recargar sigue faltando: nadie lo ha rellenado por su cuenta
    await (vez ? abrir() : declara({ manualCaixaBalance: 500 })); await sinSaldo(/Falta el saldo de Mediolanum/);
  }
  await foto("saldo-parcial");
  for (const [caixa, mediolanum] of [[0, 0], [-120.5, 0], [300.25, 40]]) { // un cero o un negativo escritos sí son saldos
    await declara({ manualCaixaBalance: caixa, manualMediolanumBalance: mediolanum, manualInitialCash: caixa + mediolanum });
    for (let vez = 0; vez < 2; vez += 1) {
      if (vez) await abrir();
      await escena.getByText("Saldos confirmados hoy").waitFor(); await control.waitFor();
      assert.equal(await p.evaluate(() => hoyV2UltimoModelo.balances.total), caixa + mediolanum);
      assert.equal(numero((await dia.innerText()).split("\n")[1]), caixa + mediolanum);
    }
  }
  await foto("saldo-declarado");
  await p.evaluate(() => localStorage.clear()); await abrir(); await sinSaldo(/Faltan los saldos/);
  for (const oculto of [false, true]) {
    if (oculto) { await ojo.click(); await p.waitForFunction(() => document.documentElement.classList.contains("cifras-ocultas")); assert.doesNotMatch(await escena.innerText(), IMPORTE); assert.doesNotMatch(await escena.ariaSnapshot(), IMPORTE); assert.equal(await escena.locator(".esc-barra, .esc-curva").count(), 0); }
    await dato("Salud financiera").click(); await p.locator('#hoyV2Tab-patrimonio[aria-selected="true"]').waitFor();
    if (oculto) assert.doesNotMatch(await p.locator("#homeHealthScoreCard").innerText(), IMPORTE);
    await p.locator("#hoyV2Tab-hoy").click(); await escena.waitFor();
  }
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width, "sin desbordar");
  assert.deepEqual(errores, []);
  console.log(motor.name(), tipo, width, "OK");
  await contexto.close();
}

(async () => {
  if (process.env.CAPTURAS) fs.mkdirSync(process.env.CAPTURAS, { recursive: true });
  const navegador = await motor.launch({ executablePath: (motor === chromium && process.env.PLAYWRIGHT_CHROMIUM_PATH) || motor.executablePath() });
  try { await Promise.all([["movil", 390, 844], ["escritorio", 1440, 900]].map((c) => probar(navegador, ...c))); } finally { await navegador.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
