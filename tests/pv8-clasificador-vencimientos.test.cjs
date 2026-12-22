"use strict";
// PV-8 (22/12/2026) · canonical-vencimientos.js: parecerse no es ser el mismo. Datos ficticios.
const test = require("node:test");
const assert = require("node:assert/strict");
const V = require("../canonical-vencimientos.js");

const venc = (id, extra = {}) => ({ tipo: "seguro", id, mes: "2027-03", nombre: "Seguro coche", sentido: "outflow", importe: 300, cuenta: "checking", divisa: "EUR", ...extra });
const ocu = (serie, extra = {}) => ({ serie, mes: "2027-03", date: "2027-03-08", label: "Seguro coche", kind: "outflow", amount: 300, accountId: "checking", currency: "EUR", ...extra });
const vinculo = (id, serie, extra = {}) => ({ origen: { tipo: "seguro", id, mes: "2027-03" }, destino: { serie, mes: "2027-03" }, ...extra });
const uno = (datos) => V.clasificar(datos).resultados[0];
const estados = (datos) => V.clasificar(datos).resultados.map((r) => [r.estado, r.motivo]);

test("incluido solo con vínculo, un único movimiento y todos los datos iguales", () => {
  const r = uno({ vencimientos: [venc("a")], ocurrencias: [ocu("expense|1")], vinculos: [vinculo("a", "expense|1")] });
  assert.deepEqual([r.estado, r.motivo, r.movimiento.serie, r.movimiento.fecha], ["incluido", "vinculo-verificado", "expense|1", "2027-03-08"]);
  // El nombre no interviene: con vínculo, puede llamarse de otra forma.
  assert.equal(uno({ vencimientos: [venc("a", { nombre: "Póliza Ficticia" })], ocurrencias: [ocu("expense|1")], vinculos: [vinculo("a", "expense|1")] }).estado, "incluido");
});

test("un parecido perfecto y único, sin vínculo, es «revisar» y no preselecciona nada", () => {
  const r = uno({ vencimientos: [venc("a")], ocurrencias: [ocu("expense|1")] });
  assert.deepEqual([r.estado, r.motivo, r.movimiento, r.candidatos.length], ["revisar", "parecido-sin-vinculo", null, 1]);
  assert.deepEqual(r.candidatos[0].comparacion, { sentido: "igual", importe: "igual", cuenta: "igual", divisa: "igual" });
});

test("un movimiento no se reutiliza: dos vencimientos iguales lo ven compartido y ninguno se lo queda", () => {
  const r = V.clasificar({ vencimientos: [venc("a"), venc("b")], ocurrencias: [ocu("expense|1")] }).resultados;
  r.forEach((x) => assert.deepEqual([x.estado, x.movimiento, x.candidatos[0].compartido], ["revisar", null, true]));
  // Acreditado para uno, deja de ser candidato del otro.
  assert.deepEqual(estados({ vencimientos: [venc("b"), venc("a")], ocurrencias: [ocu("expense|1")], vinculos: [vinculo("a", "expense|1")] }), [["sin-coincidencia", "parecidos-ya-vinculados"], ["incluido", "vinculo-verificado"]]);
});

test("invertir el orden de dos vencimientos que compiten conserva las dos ambigüedades, con vínculos disputados o sin ellos", () => {
  const dos = [venc("a"), venc("b", { nombre: "Seguro coche Ficticia" })]; // «a» se parece más: tampoco se lo queda
  const vinculos = [vinculo("a", "expense|1"), vinculo("b", "expense|1")];
  for (const [motivo, enlaces] of [["parecido-sin-vinculo", []], ["movimiento-disputado", vinculos]]) {
    for (const vencimientos of [dos, [...dos].reverse()]) {
      for (const orden of [enlaces, [...enlaces].reverse()]) {
        const r = V.clasificar({ vencimientos, ocurrencias: [ocu("expense|1")], vinculos: orden }).resultados;
        assert.deepEqual(r.map((x) => x.id), vencimientos.map((v) => v.id));
        r.forEach((x) => assert.deepEqual([x.estado, x.motivo, x.movimiento, x.candidatos.map((c) => c.serie)], ["revisar", motivo, null, ["expense|1"]]));
      }
    }
  }
});

test("series homónimas: se devuelven por separado, sin sumar", () => {
  const r = uno({ vencimientos: [venc("a", { importe: 500 })], ocurrencias: [ocu("expense|2", { amount: 300, date: "2027-03-20" }), ocu("expense|1", { amount: 200 })] });
  assert.deepEqual([r.estado, r.motivo], ["revisar", "varios-candidatos"]);
  assert.deepEqual(r.candidatos.map((c) => [c.serie, c.importe, c.diferenciaImporte]), [["expense|1", 200, -300], ["expense|2", 300, -200]]);
});

test("cuenta el mes de origen, no la fecha: lo movido al mes siguiente sigue siendo del suyo", () => {
  const movido = ocu("expense|1", { date: "2027-04-04" });
  assert.equal(uno({ vencimientos: [venc("a")], ocurrencias: [movido], vinculos: [vinculo("a", "expense|1")] }).estado, "incluido");
  assert.equal(uno({ vencimientos: [venc("a")], ocurrencias: [movido] }).candidatos[0].fecha, "2027-04-04");
  assert.equal(uno({ vencimientos: [venc("a", { mes: "2027-04" })], ocurrencias: [movido] }).estado, "sin-coincidencia");
});

test("un vínculo que se contradice va a revisar, dato a dato y sin tolerancia", () => {
  for (const [dato, cambio] of [["importe", { amount: 300.01 }], ["cuenta", { accountId: "savings" }], ["divisa", { currency: "USD" }], ["sentido", { kind: "income" }]]) {
    const r = uno({ vencimientos: [venc("a")], ocurrencias: [ocu("expense|1", cambio)], vinculos: [vinculo("a", "expense|1")] });
    assert.deepEqual([r.estado, r.motivo, r.contradice, r.movimiento], ["revisar", "vinculo-contradictorio", [dato], null], dato);
  }
});

test("lo que falta no se da por bueno: ni cuenta, ni divisa, ni importe; y vacío no es cero", () => {
  for (const [dato, campo] of [["importe", { importe: null }], ["cuenta", { cuenta: "" }], ["divisa", { divisa: undefined }]]) {
    const r = uno({ vencimientos: [venc("a", campo)], ocurrencias: [ocu("expense|1")], vinculos: [vinculo("a", "expense|1")] });
    assert.deepEqual([r.estado, r.motivo, r.faltan], ["no-comprobable", "faltan-datos", [dato]], dato);
  }
  assert.equal(uno({ vencimientos: [venc("a", { importe: 0 })], ocurrencias: [ocu("expense|1", { amount: 0 })], vinculos: [vinculo("a", "expense|1")] }).estado, "incluido");
  for (const importe of [Number.NaN, Infinity, -1, 10.005, 2 ** 45, "300", ""]) assert.deepEqual(uno({ vencimientos: [venc("a", { importe })], ocurrencias: [] }).faltan, ["importe"], String(importe));
});

test("sin candidatos es «sin coincidencia»; sin importe ni candidatos, «no comprobable»", () => {
  assert.deepEqual(estados({ vencimientos: [venc("a"), venc("renta", { nombre: "Campaña", importe: null })], ocurrencias: [ocu("expense|9", { label: "Colegio", amount: 90 })] }), [["sin-coincidencia", "sin-candidatos"], ["no-comprobable", "faltan-datos"]]);
  assert.equal(uno({ vencimientos: [venc("a")], ocurrencias: [ocu("income|1", { kind: "income" })] }).estado, "sin-coincidencia", "un cobro no es candidato de un pago");
});

test("identificadores: ausentes, repetidos o de mes imposible no se comprueban", () => {
  for (const [dato, campo] of [["id", { id: "" }], ["tipo", { tipo: " " }], ["mes", { mes: "2027-13" }], ["sentido", { sentido: "?" }]]) {
    assert.deepEqual([uno({ vencimientos: [venc("a", campo)], ocurrencias: [ocu("expense|1")] }).motivo, uno({ vencimientos: [venc("a", campo)] }).faltan], ["sin-identificador-fiable", [dato]]);
  }
  assert.deepEqual(estados({ vencimientos: [venc("a"), venc("a")], ocurrencias: [ocu("expense|1")], vinculos: [vinculo("a", "expense|1")] }), Array(2).fill(["no-comprobable", "identificador-repetido"]));
  // Un separador dentro del id no confunde dos orígenes.
  assert.deepEqual(estados({ vencimientos: [venc("b|c", { tipo: "a" }), venc("c", { tipo: "a|b" })] }), Array(2).fill(["sin-coincidencia", "sin-candidatos"]));
});

test("vínculos: únicos en los dos sentidos, huérfanos señalados y varios movimientos sin elegir", () => {
  const dos = [venc("a"), venc("b")];
  assert.deepEqual(estados({ vencimientos: dos, ocurrencias: [ocu("expense|1")], vinculos: [vinculo("a", "expense|1"), vinculo("b", "expense|1")] }), Array(2).fill(["revisar", "movimiento-disputado"]));
  assert.deepEqual(estados({ vencimientos: [venc("a")], ocurrencias: [ocu("expense|1"), ocu("expense|2")], vinculos: [vinculo("a", "expense|1"), vinculo("a", "expense|2")] }), [["revisar", "vinculo-repetido"]]);
  assert.deepEqual(estados({ vencimientos: [venc("a")], ocurrencias: [ocu("expense|1")], vinculos: [vinculo("a", "expense|no-existe")] }), [["no-comprobable", "vinculo-huerfano"]]);
  assert.deepEqual(estados({ vencimientos: [venc("a")], ocurrencias: [ocu("expense|1"), ocu("expense|1", { date: "2027-03-20" })], vinculos: [vinculo("a", "expense|1")] }), [["revisar", "varios-movimientos"]]);
  assert.deepEqual(V.clasificar({ vencimientos: [], vinculos: [vinculo("z", "expense|1")] }).vinculosSinOrigen, [vinculo("z", "expense|1")]);
});

test("un movimiento sin serie se enseña, pero no se puede vincular", () => {
  assert.equal(uno({ vencimientos: [venc("a")], ocurrencias: [ocu("")] }).candidatos[0].vinculable, false);
  assert.equal(uno({ vencimientos: [venc("a")], ocurrencias: [ocu("")], vinculos: [vinculo("a", "")] }).motivo, "vinculo-huerfano");
});

test("nombres: ignora acentos y orden, pero exige palabras enteras", () => {
  const parecido = (nombre, label) => uno({ vencimientos: [venc("a", { nombre, importe: 1 })], ocurrencias: [ocu("expense|1", { label })] }).estado;
  assert.equal(parecido("Seguro del Hogar Ficticia", "HOGAR, seguro"), "revisar");
  assert.equal(parecido("Póliza", "poliza"), "revisar");
  assert.equal(parecido("IBI", "Recibidos"), "sin-coincidencia");
  assert.equal(parecido("", "Seguro"), "sin-coincidencia");
});

test("no modifica lo que recibe, no depende del orden y soporta entradas raras", () => {
  const congelar = (x) => { Object.values(x).forEach((y) => y && typeof y === "object" && congelar(y)); return Object.freeze(x); };
  const datos = congelar({ vencimientos: [venc("a"), venc("b"), venc("c", { nombre: "IBI", importe: 9 })], ocurrencias: [ocu("expense|1"), ocu("expense|2")], vinculos: [vinculo("b", "expense|2")] });
  const porId = (r) => Object.fromEntries(r.resultados.map((x) => [x.id, x]));
  const revertido = { vencimientos: [...datos.vencimientos].reverse(), ocurrencias: [...datos.ocurrencias].reverse(), vinculos: datos.vinculos };
  assert.deepEqual(porId(V.clasificar(datos)), porId(V.clasificar(revertido)));
  assert.deepEqual(V.clasificar().resultados, []);
  assert.deepEqual(V.clasificar({ vencimientos: null, ocurrencias: "x", vinculos: [null, 3] }).resultados, []);
  V.clasificar(datos).resultados.forEach((r) => assert.ok(V.ESTADOS.includes(r.estado)));
});
