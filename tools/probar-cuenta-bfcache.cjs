// Prueba manual aislada. Playwright desactiva normalmente la caché de atrás/adelante.
// Ejecutar desde la raíz con un Chromium que admita bfcache.
"use strict";
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const assert = require("node:assert/strict");

const servidor = http.createServer((req, res) => {
  if (req.url === "/puerta.js") {
    res.writeHead(200, { "Content-Type": "text/javascript" });
    return res.end(fs.readFileSync("puerta-cuenta.js"));
  }
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  if (req.url !== "/a") return res.end("<p>Otra página</p>");
  res.end(`<!doctype html><body><main hidden>Prueba</main><script src="/puerta.js"></script><script>
    const panel = document.querySelector("main");
    addEventListener("pageshow", e => { window.retorno = e.persisted; });
    const control = FinancePuertaCuenta.vigilar({
      ventana: window, proyecto: "zz", titular: "A",
      validar: () => ({ estadoSesion: "validada", usuarioValidado: "A" }),
      tapar() { panel.hidden = true; },
      mostrar() { panel.hidden = false; },
    });
    control.comprobar();
  </script>`);
});

async function probar() {
  let navegador;
  try {
    navegador = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
      ignoreDefaultArgs: ["--disable-back-forward-cache"],
    });
    const pagina = await navegador.newPage();
    const base = "http://127.0.0.1:" + servidor.address().port;
    const cambiar = (id) => pagina.evaluate((usuario) => {
      localStorage.setItem("dueno-del-dispositivo", usuario);
      localStorage.setItem("sb-zz-auth-token", JSON.stringify({ user: { id: usuario } }));
    }, id);
    await pagina.goto(base + "/b");
    await cambiar("A");
    await pagina.goto(base + "/a");
    await pagina.locator("main").waitFor({ timeout: 5000 });
    await pagina.goto(base + "/b");
    await cambiar("B");
    // Una restauración no siempre genera el evento de carga de una navegación nueva.
    await pagina.goBack({ waitUntil: "commit", timeout: 4500 }).catch((error) => {
      if (error.name !== "TimeoutError") throw error;
    });
    await pagina.waitForFunction(() => location.pathname === "/a" && typeof window.retorno === "boolean", null, { timeout: 5000 });
    const resultado = await pagina.evaluate(() => ({ cache: window.retorno, tapado: document.querySelector("main").hidden }));
    assert.equal(resultado.cache, true, "No se ejercitó una restauración real de bfcache");
    assert.equal(resultado.tapado, true, "Se mostró la cuenta anterior");
    console.log("Chromium restauró el documento y mantuvo oculta la cuenta anterior.");
  } finally {
    await navegador?.close();
    servidor.close();
  }
}
servidor.listen(0, "127.0.0.1", () => probar().catch((error) => { console.error(error); process.exitCode = 1; }));
