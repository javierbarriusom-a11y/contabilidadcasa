// D-N74 (4/12/2026, el hogar: «Ok a lo que propones») · la lista de «app cerrada» y la regla de congelación. Hasta enseñarla, solo se construye
// lo que está en docs/APP_CERRADA_D-N74.md, más los arreglos de fallos. Esta prueba fija que la lista no se pierda ni se vacíe en silencio.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const leer = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("la lista tiene sus 15 puntos (A1-A3, B1-B5, C1-C4, D1-D2) y la regla de congelación", () => {
  const t = leer("docs/APP_CERRADA_D-N74.md");
  ["A1", "A2", "A3", "B1", "B2", "B3", "B4", "B5", "C1", "C2", "C3", "C4", "D1", "D2"].forEach((p) =>
    assert.match(t, new RegExp(`^\\| ${p} \\|`, "m"), `falta el punto ${p}`)
  );
  assert.match(t, /## E\. La regla de congelación/);
  assert.match(t, /Solo se construye lo que está en esta lista, más los arreglos de fallos/);
  assert.match(t, /## Después de enseñarla/);
});

test("las respuestas del hogar quedan escritas: crédito fuera, solo consulta, 22/12 con el 10/1 de reserva, 90 % y 10 %", () => {
  const t = leer("docs/APP_CERRADA_D-N74.md");
  assert.match(t, /Ok a lo que propones/);
  assert.match(t, /\(b\) El crédito \| \*\*Fuera\*\*/);
  assert.match(t, /\*\*Solo consulta\*\*/);
  assert.match(t, /22\/12\/2026[\s\S]*10\/1\/2027/);
  assert.match(t, /\*\*90 %\*\*[\s\S]*\*\*10 %\*\*/);
  assert.match(t, /«sí» expreso a retirar N46/, "C4 retira una pantalla: se confirma antes");
});

// E2 la retiró el usuario el 8/12 (D-N80): las 10 propuestas son funcionalidades nuevas, pero la regla 1 (solo se construye la lista) sigue.
test("la página de arranque manda a la lista; las 10 propuestas son nuevas (D-N80) y no se construyen sin el «sí» del hogar", () => {
  const vivo = leer("docs/ESTADO_VIVO.md");
  assert.match(vivo, /docs\/APP_CERRADA_D-N74\.md/);
  assert.match(vivo, /D-N80/);
  assert.match(vivo, /no se construye ninguna sin el «sí» del hogar/);
  const lista = leer("docs/APP_CERRADA_D-N74.md");
  assert.match(lista, /Retirada por el usuario el 8\/12 \(D-N80\)/);
  assert.match(lista, /Solo se construye lo que está en esta lista, más los arreglos de fallos/, "la regla 1 sigue");
  assert.match(leer("CLAUDE.md"), /## Cada conversación nueva: análisis crítico; cada semana, diez grandes funcionalidades/);
  assert.match(leer("CLAUDE.md"), /D-N88 b, «semanales»/, "D-N88 (b): las diez propuestas, una vez por semana");
});
