// N149 (14/12/2026): contraste alto y colores forzados en el tema v2. Guardián de que los bloques existen y de que no usan colores literales.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const css = fs.readFileSync(path.join(__dirname, "..", "tema-v2.css"), "utf8");

function bloque(media) {
  const i = css.indexOf(`@media (${media})`, css.indexOf("N149 (14/12/2026"));
  assert.ok(i > 0, `falta @media (${media}) del N149`);
  let depth = 0;
  for (let j = css.indexOf("{", i); j < css.length; j++) {
    if (css[j] === "{") depth++;
    if (css[j] === "}" && --depth === 0) return css.slice(i, j + 1);
  }
  throw new Error("bloque sin cerrar");
}

test("N149: prefers-contrast: more refuerza el borde de los campos con tokens", () => {
  const b = bloque("prefers-contrast: more");
  assert.match(b, /--e19-field-border:\s*var\(--e19-ink\)/);
  assert.doesNotMatch(b, /#[0-9a-f]{3,8}\b|rgba?\(/i, "sin colores literales");
});

test("N149: forced-colors da contorno a lo que era solo relleno y marca lo seleccionado con colores del sistema", () => {
  const b = bloque("forced-colors: active");
  assert.match(b, /border:\s*1px solid ButtonText !important/);
  assert.match(b, /border:\s*3px solid Highlight !important/);
  assert.match(b, /text-decoration:\s*underline/);
  for (const sel of ["aria-selected", "aria-current", "aria-pressed", "is-active"]) assert.ok(b.includes(sel), sel);
  assert.doesNotMatch(b, /#[0-9a-f]{3,8}\b|rgba?\(/i, "sin colores literales");
});

test("N149: el bloque no usa @container (DESIGN.md)", () => {
  assert.doesNotMatch(bloque("forced-colors: active"), /@container/);
});
