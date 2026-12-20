const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// 20/12/2026 (#888): en tema-v2.css quedó sin cerrar un `@media (max-width: 480px)` de PV-6, y la regla siguiente (dianas de 44 px de
// «Llegará tarde») solo valía a 480 px o menos. El navegador no avisa: cierra la llave al final del fichero. Esta prueba lo detecta en
// cualquier hoja: cada `{` tiene su `}` y la cuenta nunca baja de cero (sin contar comentarios ni cadenas).
function profundidades(css) {
  const limpio = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  let nivel = 0;
  let minimo = 0;
  for (const c of limpio) {
    if (c === "{") nivel += 1;
    else if (c === "}") { nivel -= 1; minimo = Math.min(minimo, nivel); }
  }
  return { final: nivel, minimo };
}

const raiz = path.join(__dirname, "..");
const hojas = fs.readdirSync(raiz).filter((f) => f.endsWith(".css"));

test("hay hojas CSS en la raíz que comprobar", () => {
  assert.ok(hojas.includes("tema-v2.css"));
});

for (const hoja of hojas) {
  test(`${hoja}: llaves equilibradas`, () => {
    const { final, minimo } = profundidades(fs.readFileSync(path.join(raiz, hoja), "utf8"));
    assert.equal(minimo, 0, `${hoja}: se cierra una llave que no estaba abierta`);
    assert.equal(final, 0, `${hoja}: quedan ${final} llaves sin cerrar`);
  });
}

test("la comprobación detecta un @media sin cerrar", () => {
  assert.equal(profundidades("@media (max-width: 480px) { a { b: c; }\n d { e: f; }").final, 1);
  assert.equal(profundidades("/* { */ a { content: '}'; }").final, 0);
});
