// PV-7 (23/12/2026) · el acierto de la previsión de un mes (canonical-acierto-mes.js). Datos SINTÉTICOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const { medir } = require("../canonical-acierto-mes.js");

const L = (serie, fecha, importe) => [serie, fecha, importe, "rule"];
const M = (serie, date, importe, extra = {}) => ({ serie, date, importe, ...extra });
const mide = (lineas, movimientos = [], extra = {}) => medir({ mes: "2027-01", lineas, movimientos, visto: () => true, ...extra });
const uno = (...a) => mide(...a).partidas[0];
const a = (fecha, movs, extra) => { const p = uno([L("expense|a", fecha, 750)], movs.map((m) => (Array.isArray(m) ? M("expense|a", ...m) : M("expense|a", m, 750))), extra); return p.motivo || p.estado; };

test("en fecha hasta 2 días y en importe hasta el 5 %, con los bordes dentro; un paso más, fuera", () => {
  const casos = [["2027-01-08", 105, "acierto"], ["2027-01-12", 95, "acierto"], ["2027-01-13", 100, "otro-dia"], ["2027-01-07", 100, "otro-dia"], ["2027-01-10", 105.01, "otro-importe"], ["2027-01-10", 94.99, "otro-importe"], ["2027-01-20", 50, "otro-dia-e-importe"]];
  casos.forEach(([date, importe, estado]) => assert.equal(uno([L("expense|a", "2027-01-10", 100)], [M("expense|a", date, -importe)]).estado, estado, `${date} ${importe}`));
  assert.equal(uno([L("expense|a", "2027-01-10", 33.4)], [M("expense|a", "2027-01-10", 35.07)]).estado, "acierto", "el 5 % exacto, con céntimos");
});

test("al otro lado del cambio de mes: el cargo cuenta donde se esperaba, y una sola vez", () => {
  assert.equal(a("2027-01-31", ["2027-02-01"]), "acierto");
  assert.equal(a("2027-01-01", ["2026-12-31"]), "acierto");
  assert.equal(a("2027-01-31", ["2027-01-02", "2027-02-01"]), "acierto", "el del 2 de enero es el de diciembre");
  assert.equal(a("2027-01-31", ["2027-01-02"]), "en-otro-mes", "parece el de diciembre, pero hay un cargo en enero: no se dice que no aparezca");
  assert.equal(a("2027-01-31", ["2027-02-28"]), "no-aparece", "el de febrero es de febrero");
  assert.equal(medir({ mes: "2027-02", lineas: [L("expense|a", "2027-02-28", 750)], movimientos: [M("expense|a", "2027-02-01", 750), M("expense|a", "2027-03-01", 750)], visto: () => true }).partidas[0].dias, 1, "y en febrero, el del 1 no se cuenta otra vez");
  assert.equal(a("2027-01-28", ["2027-02-04"]), "en-otro-mes", "una semana después: puede ser, no se afirma");
  assert.equal(a("2027-01-10", ["2027-02-10"]), "no-aparece");
  assert.equal(a("2027-01-28", [["2027-02-08", 750, { mes: "2027-01", fijo: true }]]), "otro-dia", "si el hogar dijo que es de enero, es de enero");
  assert.equal(a("2027-01-31", [["2027-01-31", 750, { mes: "2026-12", fijo: true }]]), "no-aparece", "y si dijo que es de diciembre, no");
});

test("sin movimiento: «no aparece» solo con el periodo entero visto; el final de mes incluye los días de margen", () => {
  const pedidos = [];
  const visto = (serie, desde, hasta) => { pedidos.push([desde, hasta]); return hasta <= "2027-01-31"; };
  assert.deepEqual([a("2027-01-10", [], { visto }), a("2027-01-31", [], { visto })], ["no-aparece", "sin-extracto"]);
  assert.deepEqual(pedidos, [["2027-01-01", "2027-01-31"], ["2027-01-01", "2027-02-02"]]);
  assert.equal(medir({ mes: "2027-01", lineas: [L("expense|a", "2027-01-10", 100)] }).partidas[0].motivo, "sin-extracto", "sin saber qué se ha visto, no se afirma nada");
  assert.equal(medir({ mes: "2026-12", lineas: [L("expense|a", "2026-12-10", 100)], visto: (s, d, h) => h === "2026-12-31" }).partidas[0].estado, "no-aparece", "diciembre acaba el 31");
});

test("pagado en varias veces: se suma si es el mismo día o casi; si no, no se inventa un día", () => {
  const junto = uno([L("expense|a", "2027-01-10", 100)], [M("expense|a", "2027-01-10", 30), M("expense|a", "2027-01-11", 70)]);
  assert.deepEqual([junto.estado, junto.real, junto.llego], ["acierto", 100, "2027-01-11"]);
  const suelto = uno([L("expense|a", "2027-01-08", 1350)], [M("expense|a", "2027-01-28", 175), M("expense|a", "2027-01-03", 1000), M("expense|a", "2027-01-15", 176)]);
  assert.deepEqual([suelto.estado, suelto.motivo, suelto.real, suelto.pagos, suelto.desde, suelto.llego], ["sin-comprobar", "varios-pagos", 1351, 3, "2027-01-03", "2027-01-28"]);
  assert.deepEqual(mide([L("expense|a", "2027-01-05", 40), L("expense|a", "2027-01-20", 40)], [M("expense|a", "2027-01-05", 40)]).partidas.map((p) => p.motivo), ["varias", "varias"]);
});

test("lo que no se puede afirmar queda sin comprobar, con su motivo, y no cuenta ni a favor ni en contra", () => {
  assert.equal(a("2027-01-10", [], { anotados: new Set(["expense|a"]) }), "anotado");
  assert.equal(a("2027-01-10", ["2027-01-10"], { porRevisar: new Set(["expense|a"]) }), "por-revisar");
  assert.equal(a("2027-01-10", [], { borradas: new Set(["expense|a"]) }), "borrada");
  const suelto = (tipo, date, importe) => a("2027-01-10", [], { sinPartida: [{ tipo, date, importe }] });
  assert.equal(suelto("expense", "2027-01-25", -740), "sin-partida");
  assert.deepEqual([suelto("income", "2027-01-25", 740), suelto("expense", "2027-01-25", -600), suelto("expense", "2027-02-25", -740), suelto("expense", "2026-12-25", -740)], Array(4).fill("no-aparece"));
  const r = mide([L("expense|a", "2027-01-10", 100), L("expense|b", "2027-01-05", 50), L("income|n", "2027-01-28", 2000)], [M("expense|b", "2027-01-05", 50), M("income|n", "2027-01-28", 2300)], { anotados: new Set(["expense|a"]) });
  assert.deepEqual(r.resumen, { previstos: 3, sinComprobar: 1, medidos: 2, aciertos: 1, enFecha: 2, enImporte: 1, noAparecen: 0 });
  assert.deepEqual(r.partidas.map((p) => p.serie), ["income|n", "expense|a", "expense|b"], "lo mayor primero");
});

test("lleva si el día previsto era solo una estimación; una foto vacía o rota no inventa", () => {
  assert.deepEqual(mide([["expense|a", "2027-01-08", 9, "estimated"], ["expense|b", "2027-01-08", 8, "rule"]]).partidas.map((p) => p.estimado), [true, false]);
  assert.equal(medir({ mes: "2027-01", lineas: null }).resumen.previstos, 0);
  assert.equal(mide([L("", "2027-01-01", 5), L("expense|a", "mal", 5), L("expense|a", "2027-01-01", 0)]).partidas.length, 0);
});

test("el recibo que siempre llega tarde: no se da por suyo el que está más cerca de lo esperado en otro mes", () => {
  const p = uno([L("expense|a", "2027-01-28", 750)], ["2026-12-04", "2027-01-04", "2027-02-04"].map((d) => M("expense|a", d, 750)));
  assert.deepEqual([p.motivo, p.llego], ["en-otro-mes", "2027-02-04"], "y se enseña el más cercano a su día");
  assert.equal(a("2027-01-05", ["2026-12-30", "2027-01-30"]), "en-otro-mes");
  assert.equal(a("2027-01-05", ["2027-01-30"]), "en-otro-mes");
  assert.equal(uno([["expense|a", "2027-01-08", 750, "estimated"]], [M("expense|a", "2027-01-28", 750)]).dias, 20, "si el día era una estimación, vale el del mes");
  assert.equal(a("2027-01-28", ["2027-01-04", "2027-01-28"]), "varios-pagos", "con otro en su día, no se descarta ninguno");
  assert.equal(a("2027-01-16", ["2027-01-01"]), "otro-dia", "a la misma distancia o más cerca del suyo, es suyo");
});

test("lo que se esperaba en los meses de al lado sale de su foto: un cargo no acierta en dos meses", () => {
  const dos = (mes, fecha, otra, cargos) => { const p = medir({ mes, lineas: [L("expense|a", fecha, 750)], movimientos: cargos.map((d) => M("expense|a", d, 750)), visto: () => true, esperadaEn: (s, paso) => (paso === otra[0] ? otra[1] : null) }).partidas[0]; return p.motivo || p.estado; };
  assert.deepEqual([dos("2027-01", "2027-01-31", [1, ["2027-02-01"]], ["2027-02-01"]), dos("2027-02", "2027-02-01", [-1, ["2027-01-31"]], ["2027-02-01"])], ["en-otro-mes", "acierto"]);
  assert.deepEqual([dos("2027-01", "2027-01-31", [1, ["2027-02-02"]], ["2027-02-01"]), dos("2027-02", "2027-02-02", [-1, ["2027-01-31"]], ["2027-02-01"])], ["en-otro-mes", "acierto"], "a la misma distancia, el mes en que cayó");
  assert.equal(dos("2027-01", "2027-01-31", [-1, []], ["2027-01-02"]), "otro-dia", "si diciembre no la esperaba, el del 2 de enero es el de enero");
});
