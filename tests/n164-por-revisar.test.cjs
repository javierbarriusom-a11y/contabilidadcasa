const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../canonical-ocurrencias.js");

// N164 (16/12/2026): «Por revisar». Puro: junta tres fuentes y las ordena por lo que pesan; no resuelve nada.
const item = (extra) => ({ id: "i1", label: "Seguro coche", amount: 600, date: "2026-12-08", certeza: "probable", porQue: "estimación alisada", kind: "outflow", ...extra });

test("N164: sin dudas, la lista sale vacía", () => {
  assert.deepEqual(O.porRevisar({ items: [item({ certeza: "cierto" })] }), { total: 0, filas: [], mas: 0 });
  assert.equal(O.porRevisar(null).total, 0);
});

test("N164: reúne las tres fuentes, cada fila con a dónde ir, ordenadas por importe", () => {
  const r = O.porRevisar({
    items: [item(), item({ id: "i2", label: "Colegio", amount: 1200 })],
    esperados: [{ id: "e1", label: "Nómina", kind: "income", expectedDate: "2026-12-03", daysLate: 4, plannedAmount: 2000 }],
    adelantos: { vencidos: [{ id: "a1", quien: "Marta", importe: 150, fecha: "2026-11-30" }], sinFecha: [{ id: "a2", quien: "Pedro", importe: 80 }], yaLlegados: [] },
  });
  assert.equal(r.total, 5);
  assert.deepEqual(r.filas.map((f) => f.tipo), ["retrasada", "estimado", "estimado", "vencido", "sin-fecha"]);
  assert.equal(r.filas[0].nav, "home");
  assert.match(r.filas[0].detalle, /4 días/);
  assert.equal(r.filas.find((f) => f.tipo === "estimado" && f.titulo === "Colegio").nav, "planificacion-partidas");
});

test("N164: tope de 5 y dice cuántas quedan; una partida repetida cada mes cuenta una vez", () => {
  const items = Array.from({ length: 8 }, (_, i) => item({ id: `i${i}`, label: `Pago ${i}`, amount: 100 + i }));
  items.push(item({ id: "rep", label: "Pago 0", date: "2027-01-08" }));
  const r = O.porRevisar({ items });
  assert.equal(r.filas.length, 5);
  assert.equal(r.total, 8);
  assert.equal(r.mas, 3);
});
