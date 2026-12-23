"use strict";
// Regla de cargos repetidos al importar (22/12/2026, docs/IMPORTACION_REPETIDOS_REGLA.md). Movimientos INVENTADOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { clasificar } = require("../canonical-importar-repetidos.js");

const identidad = (f) => [f.date, f.movement, f.amount, f.balance ?? ""].join("|");
const segura = (id) => ({ id, procedencia: "elegida" });
const cuentaDe = (f) => (f.account ? segura(f.account) : null);
const cargo = (extra = {}) => ({ date: "2027-01-15", movement: "RECIBO FICTICIO", amount: -50, ...extra });
const ENERO = { from: "2027-01-01", to: "2027-01-31", completo: true, cuenta: segura("A") };
const pedir = (extra) => clasificar({ guardados: [], entrantes: [], identidad, cuentas: ["A", "B"], cuentaDe, cuenta: segura("A"), periodo: ENERO, periodosPrevios: [], ...extra });
const estados = (r) => r.filas.map((f) => f.estado);

test("dos filas idénticas del mismo extracto entran las dos y se avisa", () => {
  const r = pedir({ entrantes: [cargo(), cargo(), cargo({ amount: -7 })] });
  assert.equal(r.listo, true);
  assert.deepEqual(r.entran, { cargos: 3, centimos: -10700 });
  assert.deepEqual(r.repetidas, [{ clave: identidad(cargo()), indices: [0, 1], estado: "nueva", motivo: "nueva", centimos: -5000, enFichero: 2, cuentan: 2, dudosa: false, guardadas: 0, yaEstaban: 0, nuevas: 2 }]);
});

test("reimportar un periodo demostrado no duplica nada y no pregunta, también con cargos idénticos", () => {
  const entrantes = [cargo(), cargo(), cargo({ amount: -7 })];
  const r = pedir({ entrantes, guardados: entrantes.map((f) => ({ ...f, account: "A" })), periodosPrevios: [ENERO] });
  assert.deepEqual([r.listo, r.entran.cargos, r.dudosos.grupos, r.repetidas[0].nuevas], [true, 0, 0, 0]);
  assert.deepEqual(estados(r), ["ya-guardada", "ya-guardada", "ya-guardada"]);
});

test("si antes se perdió uno de dos cargos idénticos, reimportar ese periodo recupera solo el que falta", () => {
  const r = pedir({ entrantes: [cargo(), cargo()], guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO] });
  // Se avisa de que venía dos veces y de que solo entra una, sin decir cuál de las dos filas es.
  assert.deepEqual([estados(r), r.entran.cargos], [["parcial", "parcial"], 1]);
  assert.deepEqual(r.repetidas.map((g) => [g.enFichero, g.yaEstaban, g.nuevas]), [[2, 1, 1]]);
});

test("el mismo cargo en otra cuenta segura es otro cargo", () => {
  const r = pedir({ entrantes: [cargo()], guardados: [cargo({ account: "B" })], periodosPrevios: [ENERO] });
  assert.deepEqual(r.filas, [{ estado: "nueva", motivo: "otra-cuenta" }]);
});

test("sin garantías no elige: pregunta y enseña el efecto de cada respuesta", () => {
  const casos = {
    "guardado sin cuenta": [{ guardados: [cargo()], periodosPrevios: [ENERO] }, "cuenta-sin-confirmar"],
    "extracto con cuenta supuesta": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], cuenta: { id: "A", procedencia: "supuesta" } }, "cuenta-sin-confirmar"],
    "extracto sin cuenta": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], cuenta: null }, "cuenta-sin-confirmar"],
    "sin periodo previo": [{ guardados: [cargo({ account: "A" })] }, "periodo-sin-demostrar"],
    "sin periodo nuevo": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], periodo: null }, "periodo-sin-demostrar"],
    "los dos periodos con los mismos extremos, sin acreditar que estén completos (filtrados)": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ from: "2027-01-01", to: "2027-01-31", cuenta: segura("A") }], periodo: { from: "2027-01-01", to: "2027-01-31" } }, "periodo-sin-demostrar"],
    "solo uno acreditado como completo": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], periodo: { from: "2027-01-01", to: "2027-01-31" } }, "periodo-sin-demostrar"],
    "el periodo completo es de otra cuenta y el de esta, parcial": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ ...ENERO, completo: false }, { ...ENERO, cuenta: segura("B") }] }, "periodo-sin-demostrar"],
    "periodo completo sin cuenta": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ ...ENERO, cuenta: undefined }] }, "periodo-sin-demostrar"],
    "periodo completo con cuenta supuesta": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ ...ENERO, cuenta: { id: "A", procedencia: "supuesta" } }] }, "periodo-sin-demostrar"],
    "el periodo nuevo dice ser de otra cuenta": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], periodo: { ...ENERO, cuenta: segura("B") } }, "periodo-sin-demostrar"],
    "completo dicho de otra forma": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ ...ENERO, completo: "sí" }] }, "periodo-sin-demostrar"],
    "último día del periodo previo": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ from: "2027-01-01", to: "2027-01-15", completo: true, cuenta: segura("A") }] }, "periodo-sin-demostrar"],
    "primer día del nuevo": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [ENERO], periodo: { from: "2027-01-15", to: "2027-02-15", completo: true } }, "periodo-sin-demostrar"],
    "periodo previo mal escrito": [{ guardados: [cargo({ account: "A" })], periodosPrevios: [{ from: "2027-01-01", to: "enero", completo: true, cuenta: segura("A") }] }, "periodo-sin-demostrar"],
  };
  for (const [nombre, [extra, motivo]] of Object.entries(casos)) {
    const entrantes = [cargo(), cargo()];
    const r = pedir({ entrantes, ...extra });
    assert.deepEqual([r.listo, r.entran.cargos, r.filas[0]], [false, 0, { estado: "dudosa", motivo }], nombre);
    assert.deepEqual(r.dudosos, { grupos: 1, filas: 2, pendientes: 1, siMismos: { cargos: 1, centimos: -5000 }, siDistintos: { cargos: 2, centimos: -10000 } }, nombre);
    assert.deepEqual(pedir({ entrantes, ...extra, decision: "mismos" }).entran, r.dudosos.siMismos, nombre);
    assert.deepEqual(pedir({ entrantes, ...extra, decision: "distintos" }).entran, r.dudosos.siDistintos, nombre);
    assert.equal(pedir({ entrantes, ...extra, decision: "lo que sea" }).listo, false, nombre);
  }
});

test("una sola respuesta para todos los dudosos, con excepciones", () => {
  const entrantes = [cargo(), cargo({ amount: -7 })];
  const r = pedir({ entrantes, guardados: entrantes, decision: "mismos", excepciones: { [identidad(entrantes[1])]: "distintos" } });
  assert.deepEqual([r.listo, r.entran, estados(r)], [true, { cargos: 1, centimos: -700 }, ["ya-guardada", "nueva"]]);
});

test("dos meses completos que se solapan una semana: solo se dudan los días de los extremos", () => {
  const dia = (d) => new Date(Date.UTC(2027, 0, d)).toISOString().slice(0, 10);
  const filasDe = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => [1, 2, 3].map((k) => cargo({ date: dia(desde + i), amount: -k }))).flat();
  const guardados = filasDe(1, 31).map((f) => ({ ...f, account: "A" }));
  const r = pedir({ guardados, entrantes: filasDe(25, 55), periodosPrevios: [ENERO], periodo: { from: dia(25), to: dia(55), completo: true } });
  assert.deepEqual([r.dudosos.filas, new Set(r.filas.map((f, i) => (f.estado === "dudosa" ? filasDe(25, 55)[i].date : null)).filter(Boolean))], [6, new Set([dia(25), dia(31)])]);
  assert.equal(r.entran.cargos, 24 * 3);
});

test("una fila sin fecha o importe válidos impide confirmar y no se cuenta", () => {
  for (const mala of [cargo({ date: "2027-02-30" }), cargo({ date: "" }), cargo({ amount: "50" }), cargo({ amount: NaN }), cargo({ amount: 0.001 }), cargo({ amount: -12.345 }), cargo({ amount: 2 ** 45 }), cargo({ amount: -(2 ** 46) }), null]) {
    const r = pedir({ entrantes: [cargo(), mala], guardados: [null] });
    assert.deepEqual([r.listo, r.invalidas, r.entran.cargos], [false, 1, 1]);
  }
});

test("importes: céntimos exactos, con signo, y sumas que no pierden precisión", () => {
  for (const amount of [0.01, -0.01, 0.07, -1.1, 1234.56, -2675.35, 0]) assert.deepEqual(pedir({ entrantes: [cargo({ amount })] }).entran, { cargos: 1, centimos: Number((amount * 100).toFixed(0)) }, String(amount));
});

test("un total que no cabe exacto nunca se da por exacto, ni redondeado ni compensado (caso de Codex)", () => {
  const a = 3002399751580331 / 100;
  const porImporte = { identidad: (f) => String(f.amount) };
  for (const signo of [1, -1]) for (const orden of [[-0.02, a, a, a], [a, a, a, -0.02], [a, -0.02, a, a]]) {
    const entrantes = orden.map((v) => cargo({ amount: v * signo }));
    const r = pedir({ ...porImporte, entrantes });
    assert.deepEqual([r.exacto, r.listo, r.entran], [true, true, { cargos: 4, centimos: 9007199254740991 * signo }], String(orden));
    const d = pedir({ ...porImporte, entrantes, guardados: [cargo({ amount: -0.02 * signo })] });
    assert.deepEqual([d.exacto, d.dudosos.siDistintos.centimos, d.entran.centimos], [false, -2 * signo, null], String(orden));
    assert.deepEqual(pedir({ ...porImporte, entrantes: entrantes.filter((f) => Math.abs(f.amount) > 1), guardados: [entrantes.find((f) => Math.abs(f.amount) > 1)] }).dudosos.siDistintos, { cargos: 3, centimos: null });
  }
});

test("una cuenta solo acredita si es concreta, conocida y se sabe de dónde sale", () => {
  const con = (id, procedencia, cuentas) => pedir({ cuentas, cuenta: { id, procedencia }, cuentaDe: () => ({ id, procedencia }), entrantes: [cargo()], guardados: [cargo()], periodosPrevios: [{ ...ENERO, cuenta: { id, procedencia } }], periodo: { ...ENERO, cuenta: undefined } }).filas[0].estado;
  assert.equal(con("A", "elegida", ["A"]), "ya-guardada");
  assert.equal(con("A", "fuente-inequivoca", ["A"]), "ya-guardada");
  for (const id of ["", " ", " A", "A ", "checking", "Banco", "Por defecto"]) assert.equal(con(id, "elegida", [id]), "dudosa", JSON.stringify(id));
  assert.equal(con("BANCO FICTICIO", "elegida", ["A"]), "dudosa", "un nombre que no es una de las cuentas");
  for (const procedencia of ["supuesta", "", undefined, true]) assert.equal(con("A", procedencia, ["A"]), "dudosa", String(procedencia));
});

test("sin identidad, o con una que se contradice, no agrupa", () => {
  for (const mala of ["", "  ", null, undefined, 7]) {
    const r = pedir({ entrantes: [cargo(), cargo()], identidad: () => mala });
    assert.deepEqual([r.listo, r.invalidas, r.entran.cargos, r.filas[0].motivo], [false, 2, 0, "sin-identidad"]);
  }
  const mismaClave = { identidad: () => "k" };
  for (const otra of [cargo({ amount: -51 }), cargo({ date: "2027-01-16" })]) {
    assert.deepEqual(pedir({ ...mismaClave, entrantes: [cargo(), otra] }).filas.map((f) => f.motivo), ["identidad-contradictoria", "identidad-contradictoria"]);
    assert.equal(pedir({ ...mismaClave, entrantes: [cargo()], guardados: [otra] }).filas[0].motivo, "identidad-contradictoria");
  }
});

test("una guardada sin identidad que podría ser alguna fila impide darlo por listo; no descuenta varios cargos (caso de la revisión)", () => {
  const clave = (f) => (f.sinClave ? "" : identidad(f));
  const entrantes = [cargo(), cargo({ movement: "OTRO FICTICIO" })];
  const con = (extra) => pedir({ identidad: clave, entrantes, guardados: [cargo({ sinClave: true, ...extra })], decision: "mismos" });
  assert.deepEqual([con({}).listo, con({}).sinComparar, con({}).entran.cargos], [false, 1, 2]);
  for (const rara of [{ amount: "-50" }, { date: "2027-01-15T00:00:00Z" }]) assert.equal(con(rara).listo, false, JSON.stringify(rara));
  for (const ajena of [{ amount: -1 }, { date: "2027-01-16" }]) assert.deepEqual([con(ajena).listo, con(ajena).sinComparar], [true, 0], JSON.stringify(ajena));
});

test("de un grupo se puede decir que solo una parte ya estaba", () => {
  const entrantes = [cargo(), cargo()];
  const k = identidad(cargo());
  const con = (respuesta, guardados = entrantes) => pedir({ entrantes, guardados, excepciones: { [k]: respuesta } });
  assert.deepEqual([0, 1, 2].map((v) => con(v).entran), [{ cargos: 2, centimos: -10000 }, { cargos: 1, centimos: -5000 }, { cargos: 0, centimos: 0 }]);
  assert.deepEqual([con(1).listo, estados(con(1))], [true, ["parcial", "parcial"]]);
  for (const mala of [3, -1, 0.5, NaN, "1", null]) assert.equal(con(mala).listo, false, String(mala));
  assert.equal(con(2, [cargo()]).listo, false, "no pueden coincidir más de las guardadas");
});

test("más guardadas que filas: el efecto y los recuentos no salen negativos", () => {
  const guardados = [cargo({ account: "A" }), cargo({ account: "A" }), cargo({ account: "A" }), cargo({ account: "B" })];
  const r = pedir({ entrantes: [cargo(), cargo()], guardados });
  assert.deepEqual([r.dudosos.siMismos, r.dudosos.siDistintos.cargos, r.grupos[0].guardadas], [{ cargos: 0, centimos: 0 }, 2, 3]);
  assert.deepEqual(pedir({ entrantes: [cargo()], guardados, periodosPrevios: [ENERO] }).entran, { cargos: 0, centimos: 0 });
});

test("solo cuentan las respuestas válidas y dirigidas a algo que se pregunta", () => {
  const entrantes = [cargo(), cargo()];
  const k = identidad(cargo());
  assert.equal(pedir({ entrantes, guardados: [cargo()], decision: 1 }).listo, false, "un número solo vale para un cargo concreto");
  assert.equal(pedir({ entrantes, guardados: entrantes, decision: "mismos", excepciones: { [k]: null } }).listo, false, "una excepción sin respuesta no hereda la general");
  const perdida = pedir({ entrantes, guardados: entrantes, decision: "mismos", excepciones: { "mal escrita": "distintos" } });
  assert.deepEqual([perdida.listo, perdida.sinUsar], [false, ["mal escrita"]]);
  assert.deepEqual(pedir({ entrantes, guardados: entrantes.map((f) => ({ ...f, account: "A" })), periodosPrevios: [ENERO], excepciones: { [k]: "distintos" } }).sinUsar, [k]);
});

test("un total inexacto impide confirmar aunque no quede nada por decidir", () => {
  const enorme = 30023997515803.31;
  const r = pedir({ entrantes: Array.from({ length: 4 }, () => cargo({ amount: enorme })) });
  assert.deepEqual([r.dudosos.pendientes, r.invalidas, r.exacto, r.listo, r.entran.centimos], [0, 0, false, false, null]);
  const d = pedir({ entrantes: Array.from({ length: 4 }, () => cargo({ amount: enorme })), guardados: Array.from({ length: 4 }, () => cargo({ amount: enorme })), decision: "mismos" });
  assert.deepEqual([d.entran.centimos, d.exacto, d.listo], [0, false, false], "también si el que no cabe es solo el efecto que se enseña");
});

test("no cambia lo que recibe y el orden de las filas no altera cuántas entran", () => {
  const entrantes = [cargo(), cargo({ amount: -7 }), cargo()];
  const guardados = [cargo({ account: "A" })];
  const antes = JSON.stringify([entrantes, guardados]);
  const uno = pedir({ entrantes, guardados, periodosPrevios: [ENERO] });
  const otro = pedir({ entrantes: [...entrantes].reverse(), guardados, periodosPrevios: [ENERO] });
  assert.equal(JSON.stringify([entrantes, guardados]), antes);
  assert.deepEqual(uno.entran, otro.entran);
  assert.deepEqual(estados(uno), estados(otro).reverse());
});

test("si quien llama demuestra que una guardada es la misma operación, no se pregunta; lo que sobra entra", () => {
  const sin = clasificar({ guardados: [cargo()], entrantes: [cargo(), cargo()], identidad, cuentaDe: () => null });
  assert.equal(sin.dudosos.pendientes, 1);
  const con = clasificar({ guardados: [cargo()], entrantes: [cargo(), cargo()], identidad, cuentaDe: () => null, mismaOperacion: () => true });
  assert.deepEqual([con.dudosos.grupos, con.grupos[0].yaEstaban, con.grupos[0].nuevas, con.entran.cargos], [0, 1, 1, 1]);
});

test("una guardada demostrada y otra dudosa: solo se pregunta por la que falta por explicar", () => {
  const [a, b] = [{ ...cargo(), segura: true }, cargo()];
  const base = { guardados: [a, b], entrantes: [cargo(), cargo()], identidad, cuentaDe: () => null, mismaOperacion: (previa) => Boolean(previa.segura) };
  const r = clasificar(base);
  assert.deepEqual([r.dudosos.siMismos.cargos, r.dudosos.siDistintos.cargos, r.grupos[0].yaEstaban], [0, 1, null]);
  assert.equal(clasificar({ ...base, decision: "distintos" }).grupos[0].nuevas, 1);
  assert.equal(clasificar({ ...base, decision: "mismos" }).grupos[0].nuevas, 0);
});

test("«Guardar solo uno»: cuenta una fila, aunque el extracto traiga más, y se sigue sabiendo cuántas traía", () => {
  const clave = identidad(cargo());
  const r = clasificar({ guardados: [], entrantes: [cargo(), cargo()], identidad, cuentaDe: () => null, unicos: [clave] });
  assert.deepEqual([r.entran.cargos, r.grupos[0].enFichero, r.grupos[0].cuentan, r.repetidas.length], [1, 2, 1, 1]);
});

test("se carga antes que la pantalla que lo usa, y las dos antes que app.js; están en el sitio público y sin conexión", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const orden = ["canonical-importar-repetidos.js", "importar-repetidos-ui.js", 'src="app.js'].map((f) => html.indexOf(f));
  assert.ok(orden[0] > 0 && orden[0] < orden[1] && orden[1] < orden[2]);
  for (const f of ["service-worker.js", "tools/build-public-site.mjs"]) {
    const texto = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
    assert.ok(texto.includes("canonical-importar-repetidos.js") && texto.includes("importar-repetidos-ui.js"), f);
  }
});
