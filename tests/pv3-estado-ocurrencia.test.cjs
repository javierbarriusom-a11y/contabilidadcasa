const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const O = require("../canonical-ocurrencias.js");

// PV-3 (18/12/2026): el estado de una ocurrencia y sus respuestas desde la Agenda, sobre lo que ya existe (real de la partida, mes anulado, almacén de PV-1, aplazamiento).
const item = (extra) => ({ id: "x", serie: "expense|r1", label: "Seguro", kind: "outflow", amount: 300, date: "2026-12-20", ...extra });
const R = (respuesta, extra = {}, it = item()) => O.resolverOcurrencia({ item: it, respuesta, today: "2026-12-18", ...extra });

// Fase 4 (20/12/2026, Codex): UNA sola regla de prioridad, la del motor: lo movido manda sobre lo aplazado (antes, «tarde» > «movido»).
test("PV-3 estado: prioridad anulada > llegó > movida > tarde > previsto, y sin datos es «previsto»", () => {
  assert.equal(O.estadoOcurrencia({}).id, "previsto");
  assert.equal(O.estadoOcurrencia({ movida: { date: "2026-12-22", from: "2026-12-10" } }).id, "movido");
  assert.equal(O.estadoOcurrencia({ movida: { date: "2026-12-22" }, aplazadaHasta: "2026-12-21" }).id, "movido");
  assert.equal(O.estadoOcurrencia({ aplazadaHasta: "2026-12-21" }).id, "tarde");
  assert.deepEqual(O.estadoOcurrencia({ real: 0, aplazadaHasta: "2026-12-21" }), { id: "llego", texto: "Ya llegó", importe: 0 }, "un real de 0 € cuenta como llegado");
  assert.equal(O.estadoOcurrencia({ anulada: true, real: 10 }).id, "no-llegara");
  assert.equal(O.estadoOcurrencia({ real: null }).id, "previsto");
});

test("PV-3 respuestas: llegó por lo previsto o por otro importe (con coma española), y exige el importe", () => {
  assert.deepEqual(R("llego").efecto, { tipo: "real", importe: 300 });
  assert.deepEqual(R("llegoOtro", { importe: "1.234,50" }).efecto, { tipo: "real", importe: 1234.5 });
  assert.deepEqual(R("llegoOtro", { importe: "0" }).efecto, { tipo: "real", importe: 0 });
  assert.equal(R("llegoOtro", { importe: "" }).motivo, "falta-importe");
  assert.equal(R("llegoOtro", { importe: "abc" }).motivo, "falta-importe");
  assert.equal(R("llegoOtro", { importe: "-5" }).motivo, "falta-importe");
});

test("PV-3 respuestas: mover valida como PV-1 y avisa del adelanto de un cobro; no llegará anula solo ese mes; deshacer devuelve la fecha", () => {
  const r = R("mover", { fecha: "2026-12-28" });
  assert.deepEqual([r.ok, r.adelanto, r.efecto], [true, false, { tipo: "mover", from: "2026-12-20", date: "2026-12-28" }]);
  assert.equal(R("mover", { fecha: "2027-01-02" }).motivo, "otro-mes");
  assert.equal(R("mover", { fecha: "2026-12-10" }).motivo, "pasado");
  const cobro = item({ kind: "income", date: "2026-12-28", amount: 2000 });
  assert.equal(R("mover", { fecha: "2026-12-20" }, cobro).adelanto, true);
  assert.deepEqual(R("noLlegara").efecto, { tipo: "anular-mes" });
  assert.deepEqual(R("deshacer").efecto, { tipo: "mover", from: "2026-12-20", date: "" });
  assert.equal(R("noLlegara").mes, "2026-12");
});

test("PV-3 respuestas: sin la clave de la partida (ejecución anterior a PV-2) o con una respuesta desconocida no se hace nada", () => {
  assert.equal(R("llego", {}, item({ serie: "" })).motivo, "sin-serie");
  assert.equal(R("pagado").motivo, "respuesta-desconocida");
});

test("PV-3 cableado: esperados-ui lee el estado de lo que ya existe y ejecuta con «Deshacer»; la bandeja de Hoy no cambia", () => {
  const esp = fs.readFileSync(path.join(__dirname, "..", "esperados-ui.js"), "utf8");
  assert.match(esp, /function ocurrenciaEstado\(item\)/);
  assert.match(esp, /function answerOcurrencia\(\{ item, respuesta/);
  assert.match(esp, /showUndoToast\(message, \(\) => \{ undo\(\); refreshAllSectionsAfterDataChange\(\); \}\)/);
  const eng = fs.readFileSync(path.join(__dirname, "..", "canonical-expected-movements.js"), "utf8");
  assert.doesNotMatch(eng, /noLlegara|ocurrencia/i, "el detector de Hoy no se toca: sus respuestas y botones son los de siempre");
});

test("PV-3 lectura: Hoy espera lo movido el día al que se movió (seguro) y «Por revisar» no lista lo ya respondido", () => {
  const raiz = path.join(__dirname, "..");
  const esp = fs.readFileSync(path.join(raiz, "esperados-ui.js"), "utf8");
  assert.match(esp, /expectedDate: movida \? movida\.date : timing\.date, certain: Boolean\(movida\) \|\|/);
  assert.match(fs.readFileSync(path.join(raiz, "views/prevision-v2.js"), "utf8"), /\["llego", "no-llegara"\]\.includes\(ocurrenciaEstado\(item\)\.id\)/);
});
