// N38 · el manifiesto de alturas está bien formado y cubre las ocho pantallas largas. La comparación con el navegador es la e2e de qa1
// («N38 · Techo de altura por pantalla»); esto vigila que nadie vacíe la base ni quite una pantalla sin decirlo.
const test = require("node:test");
const assert = require("node:assert/strict");
const alturas = require("./helpers/alturas.cjs");

const m = alturas.leerManifiesto();

test("el manifiesto lleva una base de alto y caracteres para cada una de las ocho pantallas, a 390 px", () => {
  assert.equal(m.ancho, 390);
  assert.deepEqual(Object.keys(m.base).sort(), [...alturas.RUTAS].sort());
  assert.ok(alturas.RUTAS.length >= 8);
  for (const [ruta, b] of Object.entries(m.base)) {
    assert.match(ruta, /^#[a-z0-9-]+$/);
    // Tanda B (14/12/2026): Ajustes plegado mide 910 px a 390 px (antes 4.750); el suelo de 1.000 px ya no valía, el de 500 sigue cazando una medida rota.
    assert.ok(Number.isInteger(b.alto) && b.alto >= 500 && b.alto <= 20000, `${ruta}: alto ${b.alto}`);
    assert.ok(Number.isInteger(b.caracteres) && b.caracteres >= 500, `${ruta}: caracteres ${b.caracteres}`);
  }
  assert.match(m._que, /SUELO/);
  assert.match(m.fecha, /^\d{4}-\d{2}-\d{2}$/);
});
