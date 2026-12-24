"use strict";
// PV-8 · diagnóstico (22/12/2026, docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md). Fija lo que HOY acreditan y lo que no los dos emparejadores de vencimientos,
// para que PV-8 no los use como identidad. Describe el comportamiento actual: no lo aprueba. Datos ficticios.
const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../canonical-ocurrencias.js");
const L = require("../canonical-large-payments.js");

const salida = (date, label, amount, extra = {}) => ({ date, label, kind: "outflow", amount, certeza: "probable", porQue: "día estimado", ...extra });
const pago = (id, label, monthKey, amount, day = null) => ({ id, label, monthKey, amount, day });

test("cotejar es una pista: dos vencimientos homónimos se atribuyen el mismo y único movimiento", () => {
  const r = O.cotejar([pago("coche-1", "Seguro coche", "2027-03", 300), pago("coche-2", "Seguro coche", "2027-03", 300)], [salida("2027-03-08", "Seguro coche", 300, { serie: "expense|a", mes: "2027-03" })]);
  assert.equal(r["coche-1"].coincideImporte, true);
  assert.equal(r["coche-2"].coincideImporte, true);
});

test("cotejar suma series distintas con el mismo nombre y no devuelve la serie ni los candidatos", () => {
  const r = O.cotejar([pago("p", "Seguro", "2027-03", 500)], [salida("2027-03-02", "Seguro", 200, { serie: "expense|a" }), salida("2027-03-20", "Seguro", 300, { serie: "expense|b" })]);
  assert.equal(r.p.importe, 500);
  assert.equal(r.p.coincideImporte, true);
  assert.equal("serie" in r.p || "candidatos" in r.p, false);
});

test("cotejar usa el mes de la fecha, no el de origen: lo movido al mes siguiente deja de casar", () => {
  const movido = salida("2027-04-04", "IBI", 900, { serie: "expense|ibi", mes: "2027-03" });
  assert.deepEqual(O.cotejar([pago("ibi", "IBI", "2027-03", 900)], [movido]), {});
  assert.ok(O.cotejar([pago("ibi", "IBI", "2027-04", 900)], [movido]).ibi, "y casa con el mes al que no pertenece");
});

test("cotejar tolera 0,50 € y no reconoce el mismo pago con otro nombre", () => {
  assert.equal(O.cotejar([pago("a", "IBI", "2027-03", 900)], [salida("2027-03-08", "IBI", 900.5)]).a.coincideImporte, true);
  assert.deepEqual(O.cotejar([pago("a", "Seguro hogar Ficticia", "2027-03", 410)], [salida("2027-03-08", "Seguro hogar", 410)]), {});
});

const mapa = (values, policies) => L.assemble({ rows: values.map(([label, amount]) => ({ id: label, label, values: { "2027-03": amount } })), policies, startMonth: "2027-01", today: "2027-01-10" });
const marzo = (m) => m.months.find((r) => r.monthKey === "2027-03");

test("el mapa anual une el mismo pago una sola vez", () => {
  const m = mapa([["Seguro hogar", 410]], [{ id: "h", name: "Seguro hogar Ficticia", renewalDate: "2027-03-05", premium: 410 }]);
  assert.equal(marzo(m).total, 410);
  assert.equal(m.merged.length, 1);
});

test("límite del mapa anual: sin confirmar, dos pagos distintos de importe parecido se cuentan como uno (y la pantalla dice «parece»)", () => {
  const m = mapa([["Colegio", 405]], [{ id: "c", name: "Seguro coche", renewalDate: "2027-03-05", premium: 400 }]);
  assert.deepEqual(m.merged.map((x) => [x.plan, x.with]), [["Colegio", "Seguro coche"]]);
  assert.equal(marzo(m).total, 400, "los dos pagos suman 805");
});

test("corregido el 24/12: un seguro es una sola partida del plan, la de importe más parecido", () => {
  const m = mapa([["Derrama", 395], ["Colegio", 401]], [{ id: "c", name: "Seguro coche", renewalDate: "2027-03-05", premium: 400 }]);
  assert.deepEqual(m.merged, [{ plan: "Colegio", with: "Seguro coche", monthKey: "2027-03" }]);
  assert.equal(marzo(m).total, 795, "antes contaba solo 400");
});

test("lo que confirmó el hogar manda sobre el parecido: el colegio vuelve a contar y el seguro es su partida", () => {
  const filas = [["Colegio", 405], ["Mapfre", 400]];
  const polizas = [{ id: "c", name: "Seguro coche", renewalDate: "2027-03-05", premium: 400 }];
  const con = (confirmed, values = filas, policies = polizas) => L.assemble({ rows: values.map(([label, amount]) => ({ id: label, label, values: { "2027-03": amount } })), policies, confirmed: confirmed.map((x) => ({ label: x.row, amount: (values.find(([l]) => l === x.row) || [0, 0])[1], ...x })), startMonth: "2027-01", today: "2027-01-10" });
  const m = con([{ policy: "c", monthKey: "2027-03", row: "Mapfre" }]);
  assert.equal(marzo(m).total, 805);
  assert.deepEqual(m.merged, [{ plan: "Mapfre", with: "Seguro coche", monthKey: "2027-03", confirmed: true }]);
  assert.equal(marzo(m).items.find((i) => i.kind === "policy").alsoConfirmed, true);
  // La partida confirmada puede no estar en el mapa (gastos variables, por ejemplo): el seguro sigue estando en el plan.
  const pequena = con([{ policy: "c", monthKey: "2027-03", row: "Cuota", amount: 400 }], [["Colegio", 405]]);
  assert.equal(marzo(pequena).total, 805);
  assert.equal(marzo(pequena).items.find((i) => i.kind === "policy").alsoInPlan, "Cuota");
  // Si la partida ya no está, o hay dos seguros con el mismo identificador, la confirmación no se usa.
  assert.equal(marzo(con([{ policy: "c", monthKey: "2027-03", row: "Otra" }])).items.some((i) => i.alsoConfirmed), false);
  assert.equal(marzo(con([{ policy: "c", monthKey: "2027-03", row: "Mapfre" }], filas, [polizas[0], polizas[0]])).items.some((i) => i.alsoConfirmed), false);
});

test("dos seguros confirmados con la misma partida: solo cuenta el primero", () => {
  const polizas = ["c", "d"].map((id) => ({ id, name: `Seguro ${id}`, renewalDate: "2027-03-05", premium: 700 }));
  const m = L.assemble({ rows: [{ id: "M", label: "Mapfre", values: { "2027-03": 90 } }], policies: polizas, confirmed: polizas.map((p) => ({ policy: p.id, monthKey: "2027-03", row: "M", label: "Mapfre", amount: 700 })), startMonth: "2027-01", today: "2027-01-10" });
  assert.equal(marzo(m).items.filter((i) => i.alsoConfirmed).length, 1);
  assert.equal(marzo(m).total, 1400);
});

const libre = (m) => L.provisions({ items: m.months.flatMap((r) => r.items), today: "2027-01-10", horizonEnd: "2027-12-31" }).total;
const poliza = (premium, name = "Seguro de hogar") => [{ id: "h", name, renewalDate: "2027-03-05", premium }];
const armar = (rows, policies, extra = {}) => L.assemble({ rows: rows.map(([label, amount]) => ({ id: label, label, values: { "2027-03": amount } })), policies, startMonth: "2027-01", today: "2027-01-10", ...extra });

test("un pago partido en varias partidas con su nombre sigue contando una vez; una de más, no", () => {
  const m = armar([["Seguro coche Ana", 300], ["Seguro coche Luis", 300]], poliza(600, "Seguro coche"));
  assert.equal(marzo(m).total, 600);
  assert.equal(marzo(m).items[0].alsoInPlan, "Seguro coche Ana» y «Seguro coche Luis");
  assert.equal(marzo(armar([["Seguro coche Ana", 600], ["Seguro coche Luis", 600]], poliza(600, "Seguro coche"))).total, 1200);
});

test("ni un objetivo ni un cargo periódico le quitan la partida al seguro: «De verdad libre» no resta de más", () => {
  const goals = [{ id: "g", name: "Seguro coche", target: 400, targetDate: "2027-03-01", saved: 0 }];
  const charges = [{ id: "x", label: "RECIBO SEGURO", everyMonths: 12, lastDate: "2026-03-05", amount: -400, partidaLabel: "Seguro coche", planValues: { "2027-03": 400 } }];
  assert.equal(libre(armar([["Seguro coche", 400]], poliza(412, "Seguro coche"), { goals })), 0);
  assert.equal(libre(armar([["Seguro coche", 400]], poliza(412, "Seguro coche"), { charges })), 0);
});

test("si el importe del seguro o de la partida cambia después de confirmar, no desaparece dinero del mapa", () => {
  const con = (plan, premium) => armar([["Recibo anual", plan]], poliza(premium), { confirmed: [{ policy: "h", monthKey: "2027-03", row: "Recibo anual", label: "Recibo anual", amount: plan }] });
  assert.equal(marzo(con(400, 400)).total, 400);
  assert.equal(marzo(con(400, null)).total, 400, "sin prima");
  assert.equal(marzo(con(400, 250)).total, 400, "prima bajo el mínimo");
  assert.equal(marzo(con(4000, 400)).total, 4400, "la partida sube");
});

test("vale el importe previsto o el que espera la previsión, como en la tarjeta; y un seguro sin prima no esconde su partida", () => {
  const con = (extra) => armar([["Colegio", 300]], poliza(410), { confirmed: [{ policy: "h", monthKey: "2027-03", row: "Colegio", label: "Colegio", amount: 300, ...extra }] });
  assert.deepEqual([marzo(con({ expected: 410 })).total, libre(con({ expected: 410 }))], [410, 0], "con lo anotado con tarjeta");
  assert.equal(marzo(con({})).total, 710);
  assert.equal(marzo(armar([["Seguro de hogar", 400]], poliza(null))).total, 400);
  assert.equal(marzo(armar([["Seguro de hogar", 400]], poliza(250))).total, 400, "por debajo del mínimo del mapa");
  assert.equal(marzo(armar([["Seguro de hogar", 400]], poliza(400))).items[0].alsoExact, true);
  assert.equal(marzo(armar([["Seguro de hogar A", 300], ["Seguro de hogar B", 300]], poliza(600))).items[0].alsoExact, false, "repartido: arriba no se puede confirmar");
});
