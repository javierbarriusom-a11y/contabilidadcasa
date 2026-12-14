// N160 (14/12/2026; «plegar Cartera ahora», D-N91) · Inversión › Cartera: el gráfico, la lista de posiciones y el libro de operaciones
// quedan a la vista; los formularios de alta, aportación y venta, y el análisis y la comparativa, van en dos desplegables cerrados.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const areas = fs.readFileSync(path.join(__dirname, "..", "ajustes-areas.js"), "utf8");
const pos = (needle) => { const at = html.indexOf(needle); assert.ok(at >= 0, `falta ${needle}`); return at; };

test("el gráfico, la lista y el libro van antes del desplegable de formularios; los formularios, dentro", () => {
  const pliegue = pos('id="carteraPliegue-registro"');
  assert.ok(pos('id="iv1ChartCard"') < pliegue && pos('id="iv1PositionList"') < pliegue && pos('id="opsCard"') < pliegue, "lo que se mira, a la vista");
  for (const id of ["iv1PositionAdd", "iv1ContributionAdd", "iv1DisposalAdd", "iv1ScheduledContributionAdd"]) assert.ok(pos(`id="${id}"`) > pliegue, `${id} dentro del desplegable`);
  assert.ok(pos('id="iv1PositionAdd"') < pos('id="carteraPliegue-analisis"'), "el desplegable de formularios acaba antes del análisis");
});

test("los dos desplegables nacen cerrados y con resumen propio", () => {
  for (const id of ["carteraPliegue-registro", "carteraPliegue-analisis"]) {
    const m = html.match(new RegExp(`<details[^>]*id="${id}"[^>]*>\\s*<summary>([^<]+)</summary>`));
    assert.ok(m, id);
    assert.doesNotMatch(m[0], /\sopen[\s>]/, `${id} cerrado`);
  }
});

test("lo que la app enfoca dentro de un desplegable de Cartera lo abre", () => {
  assert.match(areas, /details\.cartera-pliegue/);
  assert.match(areas, /#inversion-cartera details\.cartera-pliegue/);
});

test("el aviso del gráfico de ejemplo dice dónde se añade la primera posición", () => {
  assert.match(html, /En cuanto añadas la primera \(en «Añadir posiciones, aportaciones y ventas», justo debajo\)/);
});
