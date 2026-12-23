// PV-7 (23/12/2026) · el acierto de la previsión de un mes (canonical-acierto-mes.js). Datos SINTÉTICOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const { medir } = require("../canonical-acierto-mes.js");

const L = (serie, fecha, importe) => [serie, fecha, importe, "rule"];
const M = (serie, date, importe) => ({ serie, date, importe });
const mide = (lineas, movimientos = [], extra = {}) => medir({ mes: "2027-01", lineas, movimientos, visto: () => true, ...extra });
const uno = (...a) => mide(...a).partidas[0];

test("en fecha hasta 2 días y en importe hasta el 5 %, con los bordes dentro; un paso más, fuera", () => {
  const casos = [["2027-01-08", 105, "acierto"], ["2027-01-12", 95, "acierto"], ["2027-01-13", 100, "otro-dia"], ["2027-01-07", 100, "otro-dia"], ["2027-01-10", 105.01, "otro-importe"], ["2027-01-10", 94.99, "otro-importe"], ["2027-01-20", 50, "otro-dia-e-importe"]];
  casos.forEach(([date, importe, estado]) => assert.equal(uno([L("expense|a", "2027-01-10", 100)], [M("expense|a", date, -importe)]).estado, estado, `${date} ${importe}`));
  assert.equal(uno([L("expense|a", "2027-01-31", 100)], [M("expense|a", "2027-02-02", 100)]).dias, 2, "cruza el mes sin perder la cuenta");
});

test("sin movimiento: «no llegó» solo con el periodo entero visto; el final de mes incluye los días de margen", () => {
  assert.equal(uno([L("expense|a", "2027-01-10", 100)]).estado, "no-llego");
  const pedidos = [];
  const visto = (serie, desde, hasta) => { pedidos.push([desde, hasta]); return hasta <= "2027-01-31"; };
  assert.deepEqual([uno([L("expense|a", "2027-01-10", 100)], [], { visto }).estado, uno([L("expense|a", "2027-01-31", 100)], [], { visto }).motivo], ["no-llego", "sin-extracto"]);
  assert.deepEqual(pedidos, [["2027-01-01", "2027-01-31"], ["2027-01-01", "2027-02-02"]]);
  assert.equal(medir({ mes: "2027-01", lineas: [L("expense|a", "2027-01-10", 100)] }).partidas[0].motivo, "sin-extracto", "sin saber qué se ha visto, no se afirma nada");
  assert.equal(medir({ mes: "2026-12", lineas: [L("expense|a", "2026-12-10", 100)], visto: (s, d, h) => h === "2026-12-31" }).partidas[0].estado, "no-llego", "diciembre acaba el 31");
});

test("lo que no se puede afirmar queda sin comprobar, con su motivo, y no cuenta ni a favor ni en contra", () => {
  const linea = [L("expense|a", "2027-01-10", 100)];
  assert.equal(uno(linea, [], { anotados: new Set(["expense|a"]) }).motivo, "anotado");
  assert.equal(uno(linea, [M("expense|a", "2027-01-10", 100)], { porRevisar: new Set(["expense|a"]) }).motivo, "por-revisar");
  assert.equal(uno(linea, [], { sinPartida: [{ tipo: "expense", date: "2027-01-25", importe: -98 }] }).motivo, "sin-partida");
  for (const otro of [{ tipo: "income", date: "2027-01-25", importe: 98 }, { tipo: "expense", date: "2027-01-25", importe: -80 }, { tipo: "expense", date: "2027-02-25", importe: -98 }]) {
    assert.equal(uno(linea, [], { sinPartida: [otro] }).estado, "no-llego");
  }
  const r = mide([...linea, L("expense|b", "2027-01-05", 50), L("income|n", "2027-01-28", 2000)], [M("expense|b", "2027-01-05", 50), M("income|n", "2027-01-28", 2300)], { anotados: new Set(["expense|a"]) });
  assert.deepEqual(r.resumen, { previstos: 3, sinComprobar: 1, medidos: 2, aciertos: 1, enFecha: 2, enImporte: 1, noLlegaron: 0 });
  assert.deepEqual(r.partidas.map((p) => p.serie), ["income|n", "expense|a", "expense|b"], "lo mayor primero");
});

test("varios movimientos: un recibo en dos pagos es un previsto; dos previstos no comparten el mismo pago", () => {
  assert.deepEqual((({ estado, real, llego }) => ({ estado, real, llego }))(uno([L("expense|a", "2027-01-10", 100)], [M("expense|a", "2027-01-10", 30), M("expense|a", "2027-01-11", 70)])), { estado: "acierto", real: 100, llego: "2027-01-11" });
  const dos = [L("expense|a", "2027-01-05", 40), L("expense|a", "2027-01-20", 40)];
  assert.deepEqual(mide(dos, [M("expense|a", "2027-01-19", 40), M("expense|a", "2027-01-06", 40)]).partidas.map((p) => p.dias), [1, -1]);
  assert.deepEqual(mide(dos, [M("expense|a", "2027-01-06", 40)]).partidas.map((p) => p.estado), ["acierto", "no-llego"]);
  assert.deepEqual(mide([L("expense|a", "2027-01-06", 40), L("expense|a", "2027-01-06", 90)], [M("expense|a", "2027-01-06", 90), M("expense|a", "2027-01-06", 40)]).partidas.map((p) => p.estado), ["acierto", "acierto"], "el mismo día, por importe");
});

test("lleva si el día previsto era solo una estimación", () => {
  assert.deepEqual(mide([["expense|a", "2027-01-08", 9, "estimated"], ["expense|b", "2027-01-08", 8, "rule"]]).partidas.map((p) => p.estimado), [true, false]);
});

test("una foto vacía o con líneas rotas no rompe ni inventa", () => {
  assert.deepEqual(medir({ mes: "2027-01", lineas: null }).resumen, { previstos: 0, sinComprobar: 0, medidos: 0, aciertos: 0, enFecha: 0, enImporte: 0, noLlegaron: 0 });
  assert.equal(mide([L("", "2027-01-01", 5), L("expense|a", "mal", 5), L("expense|a", "2027-01-01", 0)]).partidas.length, 0);
});
