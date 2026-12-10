"use strict";
// N121 (10/12/2026) · primera mitad: el vocabulario no puede empeorar.
// La auditoría del 9/12 (F3) encontró «colchón» usado para euros en pantallas distintas de la que se corrigió, y «reserva» para meses.
// Renombrarlas es decisión del hogar; lo que sí se puede hacer ya es que el número de líneas no crezca (como el techo de ARQ-4).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const techo = JSON.parse(fs.readFileSync(path.join(raiz, "docs/gobierno/vocabulario-techo.json"), "utf8")).techo;
const archivos = ["app.js", "index.html", "camino-deuda-ui.js", ...fs.readdirSync(path.join(raiz, "views")).filter((f) => f.endsWith(".js")).sort().map((f) => `views/${f}`)];
const COLCHON_CON_EUROS = /[Cc]olch[oó]n[^`"\n]{0,60}(money\(|\$\{[^}]*money|€)/;
const RESERVA_EN_MESES = /[Rr]eserva (protegida|operativa)[^`"\n]{0,50}meses/;

function cuenta(regex) {
  const porArchivo = {};
  for (const archivo of archivos) {
    let n = 0;
    for (const linea of fs.readFileSync(path.join(raiz, archivo), "utf8").split("\n")) {
      const t = linea.trim();
      if (t.startsWith("//") || t.startsWith("*")) continue;
      if (regex.test(linea)) n += 1;
    }
    if (n) porArchivo[archivo] = n;
  }
  return porArchivo;
}

for (const [clave, regex, que] of [
  ["colchonConEuros", COLCHON_CON_EUROS, "«colchón» con euros (el colchón son meses; los euros son la reserva o el suelo)"],
  ["reservaEnMeses", RESERVA_EN_MESES, "«reserva» con meses (la reserva son euros; los meses son el colchón)"],
]) {
  test(`N121 · el vocabulario no empeora: ${que}`, () => {
    const hoy = cuenta(regex);
    for (const [archivo, n] of Object.entries(hoy)) {
      const limite = techo[clave][archivo] ?? 0;
      assert.ok(n <= limite, `${archivo}: ${n} líneas con ${que}, el techo es ${limite}. Usa «reserva»/«suelo» para euros y «colchón» para meses (views/que-es.js), o declara la diferencia en «¿Qué es esto?».`);
    }
  });
}

test("N121 · el techo no se queda por encima de la realidad (si baja, se baja el número)", () => {
  for (const [clave, regex] of [["colchonConEuros", COLCHON_CON_EUROS], ["reservaEnMeses", RESERVA_EN_MESES]]) {
    const hoy = cuenta(regex);
    for (const [archivo, limite] of Object.entries(techo[clave])) {
      assert.equal(hoy[archivo] ?? 0, limite, `${archivo}: quedan ${hoy[archivo] ?? 0} y el techo dice ${limite}; baja el número en docs/gobierno/vocabulario-techo.json`);
    }
  }
});
