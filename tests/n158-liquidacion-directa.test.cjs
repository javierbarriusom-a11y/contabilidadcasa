// N158 (14/12/2026; petición del hogar, solo con ?v3=1) · una deuda sin cuota ni TAE entra en el plan si se quita de golpe, con una
// liquidación directa. Sin la salida, todo como antes. Contratos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const V = require("../views/deuda-contratos-v2.js");

const susp = { id: "s1", entity: "Pagos FICTICIOS", type: "Préstamo", currentPrincipal: 2754, initialPrincipal: 0, apr: null, currentPayment: 0, paymentStatus: "suspended" };
const sinTae = { id: "a1", entity: "Banco FICTICIO", type: "Préstamo", currentPrincipal: 900, initialPrincipal: 1000, apr: null, currentPayment: 50, paymentStatus: "active" };

test("sin la salida (sin bandera) se sigue pidiendo la TAE, como antes", () => {
  const f = V.faltan([susp, sinTae]);
  assert.deepEqual(f.filter((x) => x.campo === "apr").map((x) => x.id), ["s1", "a1"]);
});

test("con liquidaciones: lo suspendido y lo que tiene salida no piden TAE ni cuota; el capital inicial sí, que cambia el % pagado", () => {
  const liq = new Map([["a1", { mes: "2027-03", importe: 900 }]]);
  const f = V.faltan([susp, sinTae], { liquidaciones: liq });
  assert.deepEqual(f.filter((x) => x.campo === "apr" || x.campo === "currentPayment"), []);
  assert.deepEqual(f.map((x) => x.campo), ["initialPrincipal"], "solo s1 (a1 tiene capital inicial)");
});

test("tarjetas: «Se salda en…» con su salida; «Liquidación directa» ofrecida a lo que está fuera del plan; sin liquidaciones nada de eso", () => {
  const liq = new Map([["a1", { mes: "2027-03", importe: 900 }]]);
  const t = V.tarjetas([susp, sinTae], { liquidaciones: liq });
  const a = t.find((x) => x.id === "a1");
  const s = t.find((x) => x.id === "s1");
  assert.equal(a.salida.importe, 900);
  assert.ok(a.insignias.some((i) => /^Se salda en marzo de 2027$/.test(i.texto)));
  assert.ok(!a.insignias.some((i) => i.texto === "Sin TAE"));
  assert.equal(s.puedeLiquidar, true);
  assert.ok(!s.insignias.some((i) => i.texto === "Sin TAE"), "suspendida: la TAE no mueve nada");
  const antes = V.tarjetas([susp, sinTae]);
  assert.ok(antes.every((x) => !x.salida && !x.puedeLiquidar));
  assert.ok(antes.find((x) => x.id === "s1").insignias.some((i) => i.texto === "Sin TAE"));
});

test("un acuerdo aceptado de un solo pago cuenta como salida; uno con cuotas, no", () => {
  const solo = { ...susp, id: "x", agreement: { status: "accepted", settlementAmount: 1500, payment: 0, duration: 0, startMonth: "2027-02" } };
  const cuotas = { ...susp, id: "y", agreement: { status: "accepted", settlementAmount: 0, payment: 100, duration: 12, startMonth: "2027-02" } };
  const m = V.liquidacionesDe([solo, cuotas]);
  assert.deepEqual(m.get("x"), { mes: "2027-02", importe: 1500 });
  assert.equal(m.has("y"), false);
});
