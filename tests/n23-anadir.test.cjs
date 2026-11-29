// N23 (29/11/2026, D-N66 con D-N52) · la hoja «Añadir» (views/anadir-v2.js). Sin DOM: la lógica pura y el registro del fichero.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const A = require("../views/anadir-v2.js");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("cuatro opciones, cada una con título y detalle, y los ids que la pantalla espera", () => {
  assert.deepEqual(A.OPCIONES.map((o) => o.id), ["gasto", "extracto", "saldo", "reales"]);
  A.OPCIONES.forEach((o) => { assert.ok(o.titulo.length > 3); assert.ok(o.detalle.length > 10); });
});

test("el botón no sale donde ya se están metiendo datos", () => {
  ["registrar", "registrar-mes", "datos-importar", "data-entry", "update-data", "conciliar"].forEach((v) => assert.equal(A.botonEn(v), false, v));
  ["home", "movements", "plan", "cierre", "patrimonio-resumen"].forEach((v) => assert.equal(A.botonEn(v), true, v));
});

test("cada opción abre algo que ya existe: no se reescribe nada, se cambia la puerta", () => {
  const js = read("views/anadir-v2.js");
  assert.match(js, /\$\("homeQuickExpenseOpen"\)/, "el gasto, la hoja de Hoy");
  assert.match(js, /#datos-importar/);
  assert.match(js, /#registrar-mes/);
  assert.match(js, /setRegistrarTab\("balances"\)/);
  const index = read("index.html");
  ["homeQuickExpenseOpen", 'id="datos-importar"', 'id="registrar-mes"'].forEach((x) => assert.ok(index.includes(x), x));
});

test("el fichero está registrado donde lo pide el proyecto", () => {
  assert.match(read("index.html"), /views\/anadir-v2\.js\?v=/);
  assert.match(read("service-worker.js"), /"\.\/views\/anadir-v2\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"views\/anadir-v2\.js"/);
});

test("D-N52: las tres entradas se ocultan solo en el tema v2 y no se borran", () => {
  const css = read("tema-v2.css");
  assert.match(css, /:root\[data-tema="v2"\] #advancedNav :is\(a\[href="#data-entry"\], a\[href="#update-data"\], a\[href="#herramientas-datos"\]\)/);
  const index = read("index.html");
  ["#data-entry", "#update-data", "#herramientas-datos"].forEach((h) => assert.ok(index.includes(`href="${h}"`), `${h} sigue en el menú de siempre`));
});

// N20 (29/11/2026, D-N66) · el nombre limpio del comercio en la lista de Movimientos: se muestra, no se reescribe.
test("N20 · el nombre limpio usa el diccionario de N5, solo en gastos y sin Bizum ni transferencias; el dato del banco no se toca", () => {
  const js = read("views/movimientos-v2.js");
  assert.match(js, /function movV2NombreLimpio\(row\)/);
  assert.match(js, /!\(Number\(row\.amount\) < 0\)\) return ""/, "solo gastos");
  assert.match(js, /FinanceCanonicalPatternRules\?\.typeOf\?\.\(row\)/, "ni Bizum ni transferencias ni recibos a una persona");
  assert.match(js, /En el banco: \$\{banco\}/, "el del banco, al pasar por encima");
  assert.match(js, /\$\{movV2NombreLimpio\(item\.row\)\} \$\{item\.partida/, "la búsqueda encuentra por los dos nombres");
  assert.ok(!/row\.movement\s*=\s*/.test(js), "no se reescribe el movimiento");
});
