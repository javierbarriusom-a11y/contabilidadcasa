"use strict";
// Auditoría Impeccable, P2 (10/12/2026): los botones de 38 px pasan a 44 px en el móvil (≤ 860 px) del tema v2.
// Medido en el navegador a 390 px en 14 pantallas: 128 elementos interactivos de 24-43 px antes, 27 después (los que quedan son
// puntos de estado de 24 px, enlaces en línea y desplegables que fijan su propio alto); a 1440 px, idéntico (1.611 de 1.807 antes
// y después). Esto vigila que la regla no desaparezca ni pierda su forma: con `:where()` mantiene la especificidad de la global.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "..", "tema-v2.css"), "utf8");
const base = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");

test("la regla global de styles.css sigue en 38 px (el escritorio no cambia)", () => {
  assert.match(base, /\nbutton \{\s*min-height: 38px;/);
});

test("tema-v2.css sube los botones a 44 px solo en ≤ 860 px y con :where() para no pisar los overrides de clase", () => {
  const bloque = css.match(/@media \(max-width: 860px\) \{\s*:where\(:root\[data-tema="v2"\]\) button \{\s*min-height: 44px;\s*\}[\s\S]*?\n\}\n?$/);
  assert.ok(bloque, "falta el bloque final de 44 px con :where()");
  assert.match(bloque[0], /\.visual-save-actions button/);
  assert.match(bloque[0], /\.secondary-button/);
  // fuera de ese media no hay ninguna regla que suba el botón global en escritorio
  const fuera = css.replace(bloque[0], "");
  assert.doesNotMatch(fuera, /:where\(:root\[data-tema="v2"\]\) button \{/);
});

test("el bloque es el último de la hoja: lo que vaya después no lo debilita", () => {
  assert.ok(css.trimEnd().endsWith("}"));
  assert.ok(css.lastIndexOf(':where(:root[data-tema="v2"]) button') > css.lastIndexOf(".hoy-v2-areas .e19-registrar-tab"));
});
