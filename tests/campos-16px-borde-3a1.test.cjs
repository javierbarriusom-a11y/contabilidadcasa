"use strict";
// Auditoría Impeccable 9/12/2026 (P1): campos de formulario del tema v2.
//   1) 16 px en el móvil (Safari en iPhone hace zoom al enfocar un campo de menos de 16 px).
//   2) Borde del campo ≥ 3:1 sobre su fondo (WCAG 1.4.11), en claro y en oscuro.
// La medida real (530 campos en 55 rutas, claro y oscuro, a 390 px) se hizo en el navegador; esto vigila que
// el token y las reglas no desaparezcan ni se rebajen.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const css = read("tema-v2.css");
const tokens = read("design-tokens.css");

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function tokenValues(source, name) {
  return [...source.matchAll(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6});`, "g"))].map((m) => m[1]);
}

test("--e19-field-border: un valor en claro y dos en oscuro, en tema-v2.css y en design-tokens.css", () => {
  [css, tokens].forEach((source) => {
    const values = tokenValues(source, "--e19-field-border");
    assert.equal(values.length, 3, "claro, oscuro automático y oscuro forzado");
  });
});

test("el borde del campo llega a 3:1 sobre blanco y sobre el lienzo (claro) y sobre las tres superficies (oscuro)", () => {
  const [claro, oscuroAuto, oscuroForzado] = tokenValues(css, "--e19-field-border");
  ["#ffffff", "#f4f5f2", "#f7f8f6"].forEach((fondo) => {
    assert.ok(ratio(claro, fondo) >= 3, `claro ${claro} sobre ${fondo}: ${ratio(claro, fondo).toFixed(2)}`);
  });
  [oscuroAuto, oscuroForzado].forEach((borde) => {
    ["#1a201d", "#202724", "#161c19"].forEach((fondo) => {
      assert.ok(ratio(borde, fondo) >= 3, `oscuro ${borde} sobre ${fondo}: ${ratio(borde, fondo).toFixed(2)}`);
    });
  });
});

test("reglas al final de tema-v2.css: borde de campo, 16 px solo en el móvil y los campos en error se respetan", () => {
  const inicio = css.indexOf("Campos de formulario · auditoría de diseño 9/12/2026");
  const fin = css.indexOf("Hoy en el móvil · auditoría de diseño 9/12/2026");
  const bloque = css.slice(inicio, fin > inicio ? fin : undefined);
  assert.ok(inicio > css.indexOf("Rediseño C1 · Plan › Mes") && bloque.length < 3200, "el bloque va al final, para ganar a las reglas de cada componente");
  assert.match(bloque, /border-color: var\(--e19-field-border\)/);
  assert.match(bloque, /\.plan-v2-importe \{/, "el importe de Plan dibuja el borde en su contenedor");
  assert.match(bloque, /input:not\([^)]*\[type="checkbox"\][^)]*\[type="range"\][^)]*\)/, "casillas y deslizadores quedan fuera");
  assert.match(bloque, /:not\(\[aria-invalid="true"\]\)/, "un campo en error conserva su color de error");
  assert.match(bloque, /@media \(max-width: 860px\) \{[\s\S]*font-size: 16px;/, "16 px solo en el móvil");
  assert.doesNotMatch(bloque, /@container/, "tema-v2.css no admite @container");
});
