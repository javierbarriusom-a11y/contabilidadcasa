"use strict";
// N75 (D-N90 d, 10/12/2026): «Qué pasará con el suelo» antes de «Aplicar». Solo con ?v3=1 (D-N87) y SIEMPRE en seco.
// Guardia estática: el comportamiento real lo cubre «N75 ·» en qa1-flujos-completos.spec.cjs.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "views", "prevision-v2.js"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "..", "tema-v2.css"), "utf8");
const cuerpo = (nombre) => {
  const i = src.indexOf(`function ${nombre}(`);
  assert.ok(i >= 0, `existe ${nombre}`);
  const sig = src.indexOf("\nfunction ", i + 10);
  return src.slice(i, sig < 0 ? undefined : sig);
};

test("N75 · la simulación restaura en un finally y no persiste ni sustituye ejecuciones del motor", () => {
  const sim = cuerpo("previsionV2VistaSimular");
  assert.match(sim, /captureEngineRun:\s*false/, "no captura ejecución del motor");
  assert.match(sim, /finally\s*\{[\s\S]*seriesOverrides[\s\S]*forecastAssumptions/, "restaura overrides y supuestos en finally");
  assert.doesNotMatch(sim, /canonicalDailyEngineRuns\s*(\.\w+\s*)?=[^=]/, "no asigna ejecuciones diarias");
  assert.doesNotMatch(sim, /canonicalEngineRuns\s*(\.\w+\s*)?=[^=]|canonicalScenarioResults\s*(\.\w+\s*)?=[^=]/, "no asigna ejecuciones ni resultados persistentes");
  assert.doesNotMatch(sim, /saveSeriesOverrides|refreshAllSectionsAfterDataChange|saveState|render\(/, "no guarda ni repinta");
  assert.match(sim, /catch\s*\{\s*return null/, "nunca lanza: devuelve null");
});

test("N75 · solo existe con ?v3=1 y el flujo sin simulación sigue aplicando", () => {
  assert.match(cuerpo("previsionV2VistaPrevia"), /siempre = false \} = \{\}\) \{\s*if \(!\(previsionV2V3\(\) \|\| siempre\)/, "vista previa vacía sin v3, salvo que quien la pide diga «siempre» (PV-9)");
  assert.match(cuerpo("previsionV2VistaPideConfirmar"), /\(estado, siempre = false\) \{\s*if \(!\(previsionV2V3\(\) \|\| siempre\)\s*\|\|\s*estado !== "malo"/, "solo pide segundo toque en rojo y con v3");
  assert.match(cuerpo("previsionV2VistaPrevia"), /sin-datos[\s\S]*funciona como siempre/, "si no se puede simular, no bloquea");
});

test("N75 · está cableada en los dos flujos con «Qué ocurrirá» y el rojo no se usa como único aviso", () => {
  for (const f of ["previsionV2VariableAplicarHtml", "previsionV2VariableAplicarClick", "previsionV2AjusteHtml", "previsionV2AjusteClick"]) {
    assert.match(cuerpo(f), /previsionV2Vista(Previa|Boton|PideConfirmar)/, `${f} usa la vista previa`);
  }
  assert.match(cuerpo("previsionV2VistaPrevia"), /marca = \{ ok: "✓", aviso: "▲", malo: "✖" \}/, "icono además de color");
  assert.match(css, /\.prev-v2-vista-previa/, "estilos de la vista previa");
  assert.match(css, /prev-v2-aplicar-malo/, "estilo del botón en rojo");
});

test("N75 · si entre los dos toques cambian los datos, se vuelve a pedir la confirmación con la vista nueva", () => {
  const peligro = require("../ux-shell.js").peligro();
  const contexto = { previsionV2VistaCache: { key: "a" } };
  const pedir = new Function("previsionV2Peligro", "ctx", `let previsionV2PeligroVisto = { key: "", huella: "" }; const previsionV2V3 = () => true, previsionV2VistaHuella = () => "";
    ${cuerpo("previsionV2VistaPideConfirmar").replaceAll("previsionV2VistaCache", "ctx.previsionV2VistaCache")}
    return previsionV2VistaPideConfirmar;`)(() => peligro, contexto);
  assert.equal(pedir("malo"), true, "primer toque: se lee y se arma");
  contexto.previsionV2VistaCache = { key: "b" };
  assert.equal(pedir("malo"), true, "con otros datos no aplica: se lee otra vez");
  assert.equal(pedir("malo"), false, "segundo toque sobre lo mismo: aplica");
  assert.equal(pedir("malo"), true, "y la siguiente empieza de cero");
  peligro.reiniciar();
});

test("N75 · que otro gasto cambie solo de día también cuenta como datos nuevos: el botón vuelve a «Aplicar…»", () => {
  const peligro = require("../ux-shell.js").peligro();
  const runs = { active: { monthlyFingerprint: "m", fingerprint: "d1" } };
  const { pedir, boton } = new Function("previsionV2Peligro", "canonicalDailyEngineRuns", `let previsionV2PeligroVisto = { key: "", huella: "" }; const previsionV2V3 = () => true;
    const previsionV2VistaCache = { get key() { return previsionV2VistaHuella(); } };
    ${["previsionV2VistaHuella", "previsionV2VistaPideConfirmar", "previsionV2PeligroArmado", "previsionV2VistaBoton"].map(cuerpo).join("\n")}
    return { pedir: previsionV2VistaPideConfirmar, boton: () => previsionV2VistaBoton("malo", "x") };`)(() => peligro, runs);
  assert.match(cuerpo("previsionV2VistaPrevia"), /const key = `[^\n]*previsionV2VistaHuella\(\)/);
  assert.equal(pedir("malo"), true);
  assert.match(boton(), /Sí, aplicar aunque baje/);
  runs.active = { monthlyFingerprint: "m", fingerprint: "d2" };
  assert.match(boton(), />Aplicar…</);
  assert.equal(pedir("malo"), true, "se vuelve a leer");
  assert.equal(pedir("malo"), false);
  peligro.reiniciar();
});
