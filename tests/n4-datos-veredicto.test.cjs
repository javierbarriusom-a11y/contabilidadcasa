// N4 (28/11/2026, D-N61 a) · Deuda › Préstamo › «Comparar las dos ofertas»: «Faltan datos que mueven el veredicto».
// Las dos ofertas reales del hogar (D-N60: sus cifras pueden ir al repositorio) y contratos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const Compare = require("../canonical-loan-offers-compare.js");
const Plan = require("../canonical-loan-payoff-plan.js");

const contratos = [
  { id: "tarjeta", entity: "Entidad T", type: "Tarjeta revolving", paymentStatus: "active", currentPrincipal: 8000, currentPayment: 250, apr: 21.84 },
  { id: "consumo", entity: "Entidad C", type: "Préstamo consumo", paymentStatus: "active", currentPrincipal: 10000, currentPayment: 300, apr: 12.5 },
];
const base = { startMonthKey: "2026-12", selection: "auto", extraMonthly: 0, keepPaying: false, monthlyIncome: 4000 };
const A = { label: "Oferta A", capital: 18000, months: 72, tinPct: 8.5, openingFeePct: 0 };
const B = { label: "Oferta B", capital: 18000, months: 72, tinPct: 6.9, openingFeePct: 3, insuranceMonthly: 26.84 };
const todo = { finalidad: "confirmado", cancelacion: "confirmado" };

test("el motor reproduce las cifras de las dos ofertas del banco (si no, no habría que fiarse de la comparación)", () => {
  const a = Plan.loanTerms(A);
  const b = Plan.loanTerms(B);
  assert.equal(a.payment, 320.01);
  assert.equal(a.totalInterest, 5040.72);
  assert.equal(a.taePct, 8.84);
  assert.equal(b.payment, 306.02);
  assert.ok(Math.abs(b.totalInterest - 4033.6) < 0.5, `intereses de B ${b.totalInterest} ≈ 4.033,60 (redondeo de la cuota)`);
  assert.equal(b.taePct, 8.29);
  assert.equal(b.netFunds, 17460, "540 € de comisión: se reciben 17.460 €");
  const r = Compare.compare(contratos, base, [A, B]);
  assert.ok(Math.abs(r.b.loanCost - 6506.08) < 0.5, `B con seguro ${r.b.loanCost} ≈ 6.506,08`);
  const sin = Compare.compare(contratos, base, [A, { ...B, insuranceMonthly: 0 }]);
  assert.ok(Math.abs(sin.b.loanCost - 4573.6) < 0.5, `B sin seguro ${sin.b.loanCost} ≈ 4.573,60`);
  assert.equal(r.a.loanCost, 5040.72);
});

test("sin respuestas, todo está pendiente y el veredicto es provisional; lo guardado antes de N4 carga igual", () => {
  const r = Compare.compareConDatos(contratos, base, [A, B]);
  assert.equal(r.ok, true);
  assert.equal(r.estado.firme, false);
  assert.equal(r.estado.faltan, 5, "A: finalidad y cancelación; B: además el seguro");
  assert.deepEqual(r.estado.porOferta.a.map((p) => p.id), ["finalidad", "cancelacion"]);
  assert.deepEqual(r.estado.porOferta.b.map((p) => p.id), ["seguro", "finalidad", "cancelacion"]);
  assert.deepEqual(Compare.datosOf({ datos: { seguro: "quizá" } }), { seguro: "pendiente", finalidad: "pendiente", cancelacion: "pendiente" });
});

test("el seguro, en sus tres respuestas: pendiente se cuenta y da la rama «si fuera opcional»; opcional lo quita; obligatorio lo deja", () => {
  const pendiente = Compare.compareConDatos(contratos, base, [A, B]);
  assert.equal(pendiente.b.insuranceMonthly, 26.84, "pendiente: se cuenta (lo prudente)");
  assert.equal(pendiente.verdict.recommended, "a", "con el seguro, gana A");
  assert.equal(pendiente.ramas.length, 1);
  assert.equal(pendiente.ramas[0].oferta, "b");
  assert.equal(pendiente.ramas[0].cambia, true, "sin el seguro, la decisión cambia");
  assert.equal(pendiente.ramas[0].recommended, "b");

  const opcional = Compare.compareConDatos(contratos, base, [A, { ...B, datos: { seguro: "opcional" } }]);
  assert.equal(opcional.b.insuranceMonthly, 0);
  assert.equal(opcional.verdict.recommended, "b");
  assert.equal(opcional.ramas.length, 0, "ya no hay nada que suponer");

  const obligatorio = Compare.compareConDatos(contratos, base, [A, { ...B, datos: { seguro: "obligatorio" } }]);
  assert.equal(obligatorio.b.insuranceMonthly, 26.84);
  assert.equal(obligatorio.verdict.recommended, "a");
  assert.equal(obligatorio.ramas.length, 0);
});

test("finalidad y cancelación: el veredicto solo es firme con todo confirmado, y sin seguro no se pregunta por él", () => {
  const casi = Compare.compareConDatos(contratos, base, [{ ...A, datos: todo }, { ...B, datos: { seguro: "opcional", finalidad: "confirmado" } }]);
  assert.equal(casi.estado.firme, false);
  assert.equal(casi.estado.faltan, 1);
  assert.deepEqual(casi.estado.porOferta.b.map((p) => p.id), ["cancelacion"]);
  const firme = Compare.compareConDatos(contratos, base, [{ ...A, datos: todo }, { ...B, datos: { ...todo, seguro: "obligatorio" } }]);
  assert.equal(firme.estado.firme, true);
  assert.equal(firme.estado.faltan, 0);
  assert.equal(firme.preguntas.a, "");
  assert.equal(firme.preguntas.b, "");
  assert.ok(!Compare.pendientesOf({ ...A }).some((p) => p.id === "seguro"), "A no lleva seguro");
});

test("las preguntas al banco salen solo de lo pendiente y llevan las cifras de la oferta", () => {
  const r = Compare.compareConDatos(contratos, base, [{ ...A, datos: { cancelacion: "confirmado" } }, B]);
  assert.match(r.preguntas.a, /^Para Oferta A, pedid por escrito:/);
  assert.match(r.preguntas.a, /TIN del 8,5 %/);
  assert.doesNotMatch(r.preguntas.a, /cancelar o amortizar/);
  assert.match(r.preguntas.b, /seguro de 26,84 € al mes es opcional/);
  assert.equal(r.preguntas.b.split("\n").length, 4);
});

test("la pantalla usa la comparación con datos, guarda las respuestas y «Probar en toda la app» usa la oferta resuelta", () => {
  const ui = read("prestamo-deuda-ui.js");
  assert.match(ui, /compareEngine\.compareConDatos \|\| compareEngine\.compare/);
  assert.match(ui, /datos: prestamoDatosDe\(saved\.datos\)/, "A recuerda sus respuestas");
  assert.match(ui, /datos: prestamoDatosDe\(b\.datos\)/, "B también");
  assert.match(ui, /data-prestamo-dato="\$\{lado\}:\$\{q\.id\}"/);
  assert.match(ui, /<fieldset><legend>/, "cada pregunta es un grupo con su leyenda");
  assert.match(ui, /cruda\.datos\.seguro === "opcional" \? 0/, "un seguro opcional no entra en el escenario");
  assert.match(ui, /keepDatos/, "«Volver a la oferta de partida» no borra las respuestas");
});
