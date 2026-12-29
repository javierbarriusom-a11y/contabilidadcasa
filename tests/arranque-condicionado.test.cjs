// La app no tiene guiones hasta que la puerta de cuenta valida. La construcción todavía no lo usa.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const cargar = () => import("../tools/arranque-condicionado.mjs");
const real = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const EN_LINEA = 6;
const pagina = (bloque, { cabeza = "<script>1</script>", cola = "" } = {}) => `<!doctype html><html><head><meta charset="utf-8" />${cabeza}</head><body>\n${bloque}\n${cola}</body></html>`;
const DOS = '<script defer src="a.js?v=1"></script>\n<!-- nota -->\n  <script defer src="b.js"></script>';
/** Lo que se escribiría con esa puerta. */
const escrito = (html, puerta, entreTandas) => {
  const salida = [], contexto = vm.createContext({ ...puerta, document: { write: (texto) => { salida.push(texto); } } });
  for (const [, bloque] of html.matchAll(/<script>(if\(globalThis\.ARRANQUE_PERMITIDO[\s\S]*?)<\/script>/g)) { vm.runInContext(bloque, contexto); entreTandas?.(contexto); }
  return salida;
};

test("arranque · con la app real: ningún guion de la app fuera del texto, y la puerta va la primera", async () => {
  const { condicionar, PUERTA } = await cargar();
  const { html, guiones } = condicionar(real, { enLinea: EN_LINEA });
  assert.equal(guiones.length, (real.match(/<script defer src=/g) || []).length);
  assert.equal((html.match(/<script defer/g) || []).length, 0);
  assert.equal(html.match(/<script\b[^>]*>/)[0] + "</script>", PUERTA);
  assert.deepEqual([...html.matchAll(/<script\b[^>]*\bsrc=[^>]*>/g)].map(([e]) => `${e}</script>`), [PUERTA]);
  assert.deepEqual(escrito(html, { FinancePuertaCuenta: { abierta: true } }).join("\n").split("\n"), real.match(/<script defer src="[^"]+"><\/script>/g), "los mismos, en el mismo orden y una vez");
});

test("arranque · sin un sí expreso no se escribe nada: puerta ausente, antigua, pendiente, denegada o parecida a un sí", async () => {
  const { condicionar } = await cargar();
  const { html } = condicionar(pagina(DOS), { enLinea: 1 });
  for (const puerta of [{}, { FinancePuertaCuenta: undefined }, { FinancePuertaCuenta: {} }, ...[false, null, undefined, 1, "true", {}, Promise.resolve(true)].map((abierta) => ({ FinancePuertaCuenta: { abierta } }))]) assert.deepEqual(escrito(html, puerta), []);
  assert.deepEqual(escrito(html, { FinancePuertaCuenta: { abierta: true } }), ['<script defer src="a.js?v=1"></script>\n<script defer src="b.js"></script>']);
});

test("arranque · una estructura inesperada para la construcción", async () => {
  const { condicionar } = await cargar();
  const falla = (html, motivo, enLinea = 1) => assert.throws(() => condicionar(html, { enLinea }), motivo);
  falla(pagina(""), /no hay guiones/);
  falla(pagina(`${DOS}\n<script>leer()</script>`), /se esperaban 1/);
  falla(pagina(`${DOS}\n<script defer src="c.js" onload="x()"></script>`), /no se sabe condicionar/);
  falla(pagina(`${DOS}\n<script defer src='c.js'></script>`), /no se sabe condicionar/);
  falla(pagina(`${DOS}\n<p>texto</p>\n<script defer src="a.js?v=1"></script>`), /repetido/);
  falla(pagina(DOS, { cola: '<script src="tarde.js"></script>' }), /no se sabe condicionar/);
  falla(pagina(DOS, { cola: '<script async type="module" src="tarde.js"></script>' }), /no se sabe condicionar/);
  falla(pagina(DOS, { cabeza: '<script defer src="antes.js"></script><script>1</script>' }), /<body>/);
  falla(pagina(DOS).replace('<meta charset="utf-8" />', ""), /la primera/);
  falla(pagina(DOS).replace("<head>", "<head><script>0</script>"), /la primera/, 2);
});

test("arranque · lo que hay entre dos tandas se queda en su sitio y sale aunque la puerta no abra", async () => {
  const { condicionar } = await cargar();
  const { html, guiones } = condicionar(pagina(`${DOS}\n<dialog id="d">x</dialog>\n<script defer src="c.js"></script>`), { enLinea: 1 });
  assert.equal(guiones.length, 3);
  const abrir = (contexto) => { contexto.FinancePuertaCuenta = { abierta: true }; };
  assert.deepEqual(escrito(html, {}, abrir), [], "un sí que llega entre dos tandas no abre media app");
  assert.equal(escrito(html, { FinancePuertaCuenta: { abierta: true } }, (contexto) => { contexto.FinancePuertaCuenta = null; }).length, 2);
  assert.match(html, /<\/script>\n<dialog id="d">x<\/dialog>\n<script>if\(/);
});

test("arranque · la construcción todavía no lo usa", () => {
  assert.ok(!fs.readFileSync(path.join(__dirname, "..", "tools", "build-public-site.mjs"), "utf8").includes("arranque-condicionado"));
});

test("deuda · el cuerpo viaja entero como texto y nada de la página se ejecuta por sí solo", async () => {
  const { condicionarDeuda } = await cargar();
  const fuente = fs.readFileSync(path.join(__dirname, "..", "debt-roadmap.html"), "utf8");
  const html = condicionarDeuda(fuente);
  const etiquetas = [...html.matchAll(/<script\b[^>]*>/g)].map(([una]) => una);
  assert.deepEqual(etiquetas, ['<script type="application/json" id="cuerpoRetenido">', '<script src="puerta-deuda.js">']);
  assert.equal(JSON.parse(html.split('id="cuerpoRetenido">')[1].split("</script>")[0]), fuente.split("<body>")[1].split("</body>")[0]);
  assert.equal(html.split("<body>")[0], fuente.split("<body>")[0]);
  assert.throws(() => condicionarDeuda(fuente.replace("</head>", "<script>1</script></head>")));
  assert.throws(() => condicionarDeuda(fuente.replace("<body>", "<body hidden>")));
});
