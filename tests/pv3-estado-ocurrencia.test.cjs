const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const O = require("../canonical-ocurrencias.js");
const { parseAmountInput: leerImporte } = require("../ux-shell.js");

// PV-3 (18/12/2026): el estado de una ocurrencia y sus respuestas desde la Agenda, sobre lo que ya existe (real de la partida, mes anulado, almacén de PV-1, aplazamiento).
const item = (extra) => ({ id: "x", serie: "expense|r1", label: "Seguro", kind: "outflow", amount: 300, date: "2026-12-20", ...extra });
const R = (respuesta, extra = {}, it = item()) => O.resolverOcurrencia({ item: it, respuesta, today: "2026-12-18", leerImporte, ...extra });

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

// Decisión del propietario (22/12/2026, #854): «12.34» y «12,34» son 12,34 €; «1.234», mil doscientos treinta y cuatro. El lector es el de los campos de importe.
test("PV-3 «llegó por otro importe»: lee el importe como los campos de la app, al céntimo", () => {
  const centimos = (importe) => Math.round(R("llegoOtro", { importe }).efecto.importe * 100);
  const casos = {
    "12.34": 1234, "12,34": 1234, "1.234": 123400, "1.234,50": 123450, "1234,5": 123450, "1,234.56": 123456, "1.234.567": 123456700,
    " 700,50 € ": 70050, "0": 0, "0,00": 0, "0,01": 1,
  };
  for (const [importe, esperado] of Object.entries(casos)) assert.equal(centimos(importe), esperado, JSON.stringify(importe));
  for (const [importe, esperado] of [[0, 0], [12.34, 1234], [1234.5, 123450]]) assert.equal(centimos(importe), esperado, String(importe));
});

test("PV-3 «llegó por otro importe»: lo que no es un importe se rechaza y no produce ningún efecto", () => {
  const malos = [
    "", " ", "\u00a0", ".", ",", "-", "+", "\u2212", "€", "abc", "12a", "1e3", "0x10", "Infinity", "NaN", "1.2.3", "12.", "-5", "\u22125", "5-",
    null, undefined, -5, NaN, Infinity, -Infinity, true, [], {},
  ];
  for (const importe of malos) assert.deepEqual(R("llegoOtro", { importe }), { ok: false, motivo: "falta-importe" }, `${typeof importe} ${String(importe)}`);
});

// Dictamen de Codex y opción A del propietario (22/12/2026, #908): más de dos decimales se rechaza sin redondear; lo que no se puede guardar al céntimo, también.
test("PV-3 «llegó por otro importe»: más de dos decimales se rechaza sin redondear, y «1.234» sigue siendo mil doscientos treinta y cuatro", () => {
  for (const importe of ["10,075", "12,345", "12,340", "12.3456", "1,234", "1234.567", "1.234,567", "1,234.567", "0,000", " 12,345 € ", 10.075, 0.001]) {
    assert.deepEqual(R("llegoOtro", { importe }), { ok: false, motivo: "demasiados-decimales" }, `${typeof importe} ${importe}`);
  }
  for (const [importe, esperado] of [["1.234", 1234], ["1.234,50", 1234.5], ["12.34", 12.34], ["12,34", 12.34], ["1.234.567", 1234567], ["0", 0], ["0,01", 0.01], [0.01, 0.01], [10.07, 10.07]]) {
    assert.equal(R("llegoOtro", { importe }).efecto.importe, esperado, String(importe));
  }
});

test("PV-3 «llegó por otro importe»: lo que no se puede guardar al céntimo exacto se rechaza, en texto y en número; hasta el límite, no se pierde ninguno", () => {
  for (const importe of ["1".repeat(308), "90071992547409,93", "35184372088832", "35.184.372.088.832,00", 1e308, Number.MAX_SAFE_INTEGER, 2 ** 45]) {
    assert.deepEqual(R("llegoOtro", { importe }), { ok: false, motivo: "importe-fuera-de-rango" }, String(importe).slice(0, 30));
  }
  const exacto = (centimos) => {
    const texto = `${centimos / 100n},${String(centimos % 100n).padStart(2, "0")}`;
    for (const importe of [texto, Number(texto.replace(",", "."))]) assert.equal(R("llegoOtro", { importe }).efecto?.importe.toFixed(2), texto.replace(",", "."), texto);
  };
  const limite = 2n ** 45n * 100n;
  for (let c = 1n; c <= 20000n; c += 1n) { exacto(c); exacto(limite - c); exacto(limite / 2n + c); exacto(limite / 3n + c); }
});

test("PV-3 «llegó por otro importe»: sin lector no se adivina el texto, y la app siempre pasa el suyo", () => {
  assert.deepEqual(R("llegoOtro", { importe: "12.34", leerImporte: undefined }), { ok: false, motivo: "falta-importe" });
  assert.equal(R("llegoOtro", { importe: 12.34, leerImporte: undefined }).efecto.importe, 12.34);
  assert.match(fs.readFileSync(path.join(__dirname, "..", "esperados-ui.js"), "utf8"), /resolverOcurrencia\(\{[^}]*leerImporte: globalThis\.FinanceUxShell\?\.parseAmountInput/);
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
  assert.match(esp, /showUndoToast\(message, \(\) => \{ if \(laboratorioWriteGuard\("Deshacer la respuesta"\)\) return; undo\(\); refreshAllSectionsAfterDataChange\(\); alDeshacer\?\.\(\); \}\)/);
  const eng = fs.readFileSync(path.join(__dirname, "..", "canonical-expected-movements.js"), "utf8");
  assert.doesNotMatch(eng, /noLlegara|ocurrencia/i, "el detector de Hoy no se toca: sus respuestas y botones son los de siempre");
});

test("PV-3 lectura: Hoy espera lo movido el día al que se movió (seguro) y «Por revisar» no lista lo ya respondido", () => {
  const raiz = path.join(__dirname, "..");
  const esp = fs.readFileSync(path.join(raiz, "esperados-ui.js"), "utf8");
  assert.match(esp, /expectedDate: movida \? movida\.date : timing\.date, certain: Boolean\(movida\) \|\|/);
  assert.match(fs.readFileSync(path.join(raiz, "views/prevision-v2.js"), "utf8"), /\["llego", "no-llegara"\]\.includes\(ocurrenciaEstado\(item\)\.id\)/);
});

test("PV-3 «Registrar» en la Agenda: el archivo se carga antes que la Previsión, va en la web y sin conexión, y no escribe por su cuenta", () => {
  const raiz = path.join(__dirname, "..");
  const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
  const html = leer("index.html");
  assert.ok(html.indexOf("views/agenda-registrar.js?v=") > 0 && html.indexOf("views/agenda-registrar.js?v=") < html.indexOf("views/prevision-v2.js?v="));
  assert.match(leer("service-worker.js"), /"\.\/views\/agenda-registrar\.js"/);
  assert.match(leer("tools/build-public-site.mjs"), /"views\/agenda-registrar\.js"/);
  const vista = leer("views/agenda-registrar.js");
  assert.doesNotMatch(vista, /storageSet|localStorage|seriesOverrides\[|expenseActuals|incomeActuals|Number\(campo|parseFloat/, "solo escribe answerOcurrencia");
  assert.match(vista, /if \(!agendaFechaHabilitada\(\) \|\| !item\.serie\) return "";/, "dentro del piloto");
});
