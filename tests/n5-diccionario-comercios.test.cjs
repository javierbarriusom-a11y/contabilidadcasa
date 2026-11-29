// N5 (29/11/2026, D-N65 a) · el diccionario local de comercios: la última señal de Clasificar, palabras enteras, confianza media como
// mucho, sin proponer nada si el hogar no tiene una partida que encaje, y medido aparte. Conceptos INVENTADOS al estilo del banco.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const C = require("../canonical-comercios.js");
const medidor = require("../medidor-utilidad.js");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

test("N5 · reconoce el comercio como lo escribe el banco, por palabras enteras", () => {
  const casos = [
    ["COMPRA TARJ. MERCADONA 1234", "Mercadona", "supermercado"],
    ["REPSOL E.S. 22.311", "Repsol", "combustible"],
    ["REPSOL LUZ Y GAS 0099", "Repsol Luz y Gas", "energia"], // la de más palabras gana
    ["ZARA HOME 223 MADRID", "Zara Home", "hogar"],
    ["RECIBO IBERDROLA CLIENTES SAU", "Iberdrola", "energia"],
    ["DIA RETAIL ESPAÑA 0231", "Dia", "supermercado"],
    ["CANAL DE ISABEL II", "Canal de Isabel II", "agua"],
    ["UBER EATS*PEDIDO", "Uber Eats", "restauracion"],
  ];
  casos.forEach(([texto, nombre, tipo]) => {
    const hit = C.identificar(texto);
    assert.ok(hit, texto);
    assert.equal(hit.nombre, nombre, texto);
    assert.equal(hit.tipo, tipo, texto);
  });
  // «DIA» o «SOL» sueltos son palabras corrientes; un trozo de palabra no cuenta.
  ["PAGO DIA 5", "SOL Y SOMBRA BAR", "TRANSF A MERCADONAS SL", "ZARAGOZA PARKINGS"].forEach((texto) => assert.equal(C.identificar(texto)?.nombre === "Dia" || C.identificar(texto)?.nombre === "Mercadona" || C.identificar(texto)?.nombre === "Zara", false, texto));
  assert.ok(C.NUMERO >= 300, `unos 300 comercios o más (${C.NUMERO})`);
  Object.entries(C.TIPOS).forEach(([id, t]) => assert.ok(t.es && t.partida && t.fuertes.length, id));
});

test("N5 · la partida que encaja: media por su nombre; baja por el bloque, con empate o si el comercio vende de todo; ninguna, null", () => {
  const partidas = [
    { key: "a", label: "Alimentación", section: "Gastos de la casa" },
    { key: "b", label: "Luz", section: "Suministros" },
    { key: "c", label: "Varios", section: "Suministros" },
  ];
  assert.deepEqual(C.partidaPara("supermercado", partidas), { key: "a", label: "Alimentación", confianza: "media", por: "nombre", empate: false });
  assert.equal(C.partidaPara("energia", partidas).key, "b");
  assert.equal(C.partidaPara("agua", partidas), null, "«Suministros» como bloque no basta para el agua: su palabra fuerte es «agua»");
  assert.deepEqual(C.partidaPara("energia", [{ key: "c", label: "Varios", section: "Luz y gas" }]), { key: "c", label: "Varios", confianza: "baja", por: "bloque", empate: false });
  assert.equal(C.partidaPara("supermercado", [{ key: "a", label: "Comida" }, { key: "d", label: "Compras" }]).confianza, "baja", "dos encajan igual");
  assert.equal(C.partidaPara("bazar", [{ key: "d", label: "Compras" }], { ambiguo: true }).confianza, "baja", "Amazon vende de todo");
  assert.equal(C.partidaPara("supermercado", [{ key: "x", label: "Gimnasio" }]), null);
});

test("N5 · en Clasificar es la última señal, solo para gastos con comercio, y sin partida ofrece «+ Nueva partida» con el nombre del tipo", () => {
  const clas = read("views/clasificar-v2.js");
  assert.match(clas, /return clasV2Recurrente\(group\) \|\| parecido \|\| clasV2Diccionario\(group\); \/\/ N5: la última señal/);
  const tipo = clas.slice(clas.indexOf("function clasV2DiccionarioTipo("), clas.indexOf("function clasV2Diccionario("));
  assert.match(tipo, /group\?\.kind !== "expense" \|\| clasV2Tipo\(group\) !== "comercio"/, "un Bizum o una transferencia a una persona no es un comercio");
  assert.match(clas, /fuente: "diccionario"/);
  assert.match(clas, /Lo dice el diccionario de comercios de la app, no lo que habéis clasificado\./);
  assert.match(clas, /data-clas-v2-nueva-diccionario=/);
  assert.match(clas, /clasV2NewName = delDiccionario\.dataset\.clasV2NuevaDiccionario/);
  assert.match(clas, /\.\.\.\(proposal\?\.fuente \? \{ fuente: proposal\.fuente \} : \{\}\)/, "la fuente va al medidor");
  const html = read("index.html");
  assert.ok(html.indexOf('src="canonical-comercios.js?v=') > 0 && html.indexOf('src="canonical-comercios.js?v=') < html.indexOf('src="views/clasificar-v2.js?v='), "el diccionario carga antes que Clasificar");
});

test("N5 · el medidor anota las propuestas del diccionario aparte y dice cuántas se aceptan tal cual (la regla de retirada)", () => {
  let store = medidor.normalize({});
  store = medidor.registrarClasificacion(store, { confianza: "media", talCual: true, segundos: 3, fuente: "diccionario", hoy: "2026-12-02" });
  store = medidor.registrarClasificacion(store, { confianza: "baja", talCual: false, segundos: 5, fuente: "diccionario", hoy: "2026-12-02" });
  store = medidor.registrarClasificacion(store, { confianza: "alta", talCual: true, segundos: 2, hoy: "2026-12-02" });
  store = medidor.registrarClasificacion(store, { confianza: "sin", tipo: "bizum", fuente: "diccionario", hoy: "2026-12-02" });
  const vuelta = medidor.normalize(JSON.parse(JSON.stringify(store)));
  assert.deepEqual(vuelta.calibracion.map((e) => e.f || ""), ["d", "d", "", ""], "sin propuesta no lleva fuente; se conserva al leer");
  const k = medidor.calibracion(vuelta, "2026-12");
  assert.deepEqual(k.diccionario, { grupos: 2, talCual: 1, pct: 50 });
  assert.match(medidor.frase("clasificar-v2", { ...medidor.resumen(vuelta, "clasificar-v2", "2026-12"), vistas: 1 }), /2 propuestas del diccionario de comercios, 50 % tal cual/);
});
