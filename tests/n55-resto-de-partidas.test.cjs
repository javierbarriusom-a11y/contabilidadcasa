"use strict";
// 11/12/2026 · el panel «¿Me fío de la previsión?» no deja partidas pequeñas sin su botón «Ajustar 12 meses».
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vista = fs.readFileSync(path.join(__dirname, "..", "views/prevision-v2.js"), "utf8");

test("el panel enseña, plegadas, las partidas que se apartan del plan más allá de las ocho primeras, con su botón de ajustar", () => {
  assert.match(vista, /function previsionV2ContrasteRestoHtml\(revisar, c\) \{\n  const resto = revisar\.slice\(PREVISION_V2_CONTRASTE_TOP\);\n  if \(!resto\.length\) return "";/);
  assert.match(vista, /<details class="prev-v2-contraste-resto">/);
  assert.match(vista, /previsionV2ContrasteAccionesHtml\(resto\.filter\(\(row\) => !row\.deja\), c\.ajustables\)/);
  assert.match(vista, /\$\{previsionV2ContrasteRestoHtml\(revisar, c\)\}/, "está en el panel, entre las acciones y el ajuste de 12 meses");
});

test("el umbral de desvío deja pasar un gimnasio de 111 € previsto frente a 84 € real (27 €)", () => {
  const E = require("../canonical-forecast-contrast.js");
  const meses = ["2026-09", "2026-10", "2026-11"];
  const r = E.contrast({
    months: meses, nextMonthKey: "2026-12",
    rows: [{ key: "gimnasio", label: "Gimnasio", kind: "expense", planned: Object.fromEntries(meses.map((m) => [m, 111])), future: Array(12).fill(111), next: { amount: 111 } }],
    observed: meses.map((m) => ({ key: "gimnasio", monthKey: m, amount: 84, day: 5 })),
  });
  const fila = r.rows.find((x) => x.key === "gimnasio");
  assert.equal(fila.revisar, true);
  assert.equal(fila.ajuste.delta, -27);
});
