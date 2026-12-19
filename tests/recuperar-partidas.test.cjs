const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const motor = require("../canonical-recuperar-partidas.js");

// Datos ficticios de la demo.
const fila = (mes, importe = 40, extra = {}) => ({ id: "custom-gimnasio", custom: true, kind: "expense", sectionName: "Ocio", label: "Gimnasio", monthKey: mes, plannedValue: importe, ...extra });
const copia = (fecha, filas) => ({ created_at: fecha, state: { customPlanningRows: filas } });

test("recupera los meses que el fallo quitó y deja los presentes", () => {
  const actuales = [fila("2026-12")];
  const r = motor.findLost({ currentRows: actuales, snapshots: [copia("2026-12-12T10:00:00Z", [fila("2026-12"), fila("2027-01"), fila("2027-02")])] });
  assert.deepEqual(r.candidates.map((c) => c.monthKey), ["2027-01", "2027-02"]);
  assert.ok(r.candidates.every((c) => c.selected));
  assert.equal(r.scanned, 1);
});

test("toma el importe de la copia más reciente que tenía el mes", () => {
  const r = motor.findLost({
    currentRows: [fila("2026-12")],
    snapshots: [copia("2026-12-14T10:00:00Z", [fila("2027-01", 55)]), copia("2026-12-12T10:00:00Z", [fila("2027-01", 40)])],
  });
  assert.equal(r.candidates[0].row.plannedValue, 55);
  assert.equal(r.candidates[0].firstSeenAt, "2026-12-12T10:00:00Z");
  assert.equal(r.candidates[0].lastSeenAt, "2026-12-14T10:00:00Z");
});

test("no resucita una serie borrada entera ni un mes con marca de borrado", () => {
  const otra = { ...fila("2027-01"), id: "custom-borrada", label: "Borrada" };
  const r = motor.findLost({
    currentRows: [fila("2026-12")],
    snapshots: [copia("2026-12-12T10:00:00Z", [otra, fila("2027-01"), fila("2027-02")])],
    isExcluded: (row) => row.monthKey === "2027-02",
  });
  assert.deepEqual(r.candidates.map((c) => c.monthKey), ["2027-01"]);
  assert.equal(r.excluded, 1);
});

test("un mes cerrado se señala y va desmarcado", () => {
  const r = motor.findLost({
    currentRows: [fila("2026-12")],
    snapshots: [copia("2026-12-12T10:00:00Z", [fila("2026-11")])],
    isClosedMonth: (key) => key === "2026-11",
  });
  assert.equal(r.candidates[0].closed, true);
  assert.equal(r.candidates[0].selected, false);
});

test("la homónima de otro id no se mezcla y otra clase (cobro) es otra serie", () => {
  const cobro = { ...fila("2027-01"), kind: "income" };
  const r = motor.findLost({ currentRows: [fila("2026-12")], snapshots: [copia("2026-12-12T10:00:00Z", [cobro])] });
  assert.equal(r.candidates.length, 0);
});

test("restore añade solo lo elegido, sin duplicar ni tocar la lista recibida", () => {
  const actuales = [fila("2026-12")];
  const congelada = JSON.stringify(actuales);
  const { rows, added } = motor.restore(actuales, [{ row: fila("2027-01") }, { row: fila("2027-01") }, { row: fila("2026-12") }]);
  assert.equal(JSON.stringify(actuales), congelada);
  assert.equal(added.length, 1);
  assert.deepEqual(rows.map((r) => r.monthKey), ["2026-12", "2027-01"]);
});

test("lo recuperado sobrevive a la carga (canonicalizePayload con el arreglo de #871)", () => {
  const estado = require("../canonical-state.js");
  const { rows } = motor.restore([fila("2026-12")], [{ row: fila("2027-01") }, { row: fila("2027-02") }]);
  const tras = estado.canonicalizePayload({ customPlanningRows: rows });
  assert.equal(tras.customPlanningRows.length, 3);
});

test("la app lo carga, lo publica y lo cablea al botón de Ajustes", () => {
  const raiz = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(raiz, "views/recuperar-partidas.js"), "utf8");
  assert.ok(html.indexOf('src="canonical-recuperar-partidas.js?v=') > 0 && html.indexOf('src="canonical-recuperar-partidas.js?v=') < html.indexOf('src="app.js?v='));
  assert.match(html, /id="recoverLostPlanningRows"/);
  assert.match(fs.readFileSync(path.join(raiz, "service-worker.js"), "utf8"), /"\.\/canonical-recuperar-partidas\.js"/);
  assert.match(fs.readFileSync(path.join(raiz, "tools/build-public-site.mjs"), "utf8"), /"canonical-recuperar-partidas\.js"/);
  assert.match(app, /#recoverLostPlanningRows"\)\) prepareLostPlanningRowsRecovery\(\)/);
  assert.ok(html.indexOf('src="views/recuperar-partidas.js?v=') > 0);
  // Nunca restaura una copia entera: solo añade filas a customPlanningRows.
  const cuerpo = app.slice(app.indexOf("function confirmLostPlanningRowsRecovery"), app.indexOf("function undoLostPlanningRowsRecovery"));
  assert.doesNotMatch(cuerpo, /applyPersistedPayload|restore_finance_snapshot/);
});

test("distingue lo que coincide con el fallo (un solo mes vivo) de los posibles meses ausentes", () => {
  const otra = (mes) => ({ ...fila(mes), id: "custom-academia", label: "Academia" });
  const r = motor.findLost({
    currentRows: [fila("2026-12"), otra("2026-12"), otra("2027-02")],
    snapshots: [copia("2026-12-12T10:00:00Z", [fila("2026-12"), fila("2027-01"), otra("2026-12"), otra("2027-01"), otra("2027-02")])],
  });
  const porMes = Object.fromEntries(r.candidates.map((c) => [`${c.row.id}|${c.monthKey}`, c]));
  assert.equal(porMes["custom-gimnasio|2027-01"].evidence, "patron-871");
  assert.equal(porMes["custom-gimnasio|2027-01"].selected, true);
  assert.equal(porMes["custom-academia|2027-01"].evidence, "posible");
  assert.equal(porMes["custom-academia|2027-01"].selected, false);
});

test("undo retira solo lo recuperado e intacto: lo añadido o editado después se queda", () => {
  const { rows } = motor.restore([fila("2026-12")], [{ row: fila("2027-01") }, { row: fila("2027-02") }]);
  const huellas = Object.fromEntries(rows.slice(1).map((r) => [motor.keyOf(r), motor.fingerprintOf(r)]));
  // Después de recuperar: se añade B (otro mes y otra partida) y se edita febrero.
  const despues = rows.map((r) => (r.monthKey === "2027-02" ? { ...r, plannedValue: 99 } : r));
  despues.push(fila("2027-03"), { ...fila("2027-01"), id: "custom-otra" });
  const congelada = JSON.stringify(despues);
  const { rows: tras, removed, kept } = motor.undo(despues, huellas);
  assert.equal(JSON.stringify(despues), congelada);
  assert.deepEqual(removed.map((r) => r.monthKey), ["2027-01"]);
  assert.equal(kept, 1);
  assert.deepEqual(tras.map((r) => `${r.id}|${r.monthKey}|${r.plannedValue}`), [
    "custom-gimnasio|2026-12|40", "custom-gimnasio|2027-02|99", "custom-gimnasio|2027-03|40", "custom-otra|2027-01|40",
  ]);
});

test("la huella no depende del orden de las claves", () => {
  assert.equal(motor.fingerprintOf({ a: 1, b: { c: 2, d: 3 } }), motor.fingerprintOf({ b: { d: 3, c: 2 }, a: 1 }));
  assert.notEqual(motor.fingerprintOf({ a: 1 }), motor.fingerprintOf({ a: 2 }));
});
