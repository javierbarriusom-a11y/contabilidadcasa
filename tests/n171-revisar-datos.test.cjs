// N171 · «Revisar mis datos» (16/12/2026; solo con ?v3=1, D-N87): lo que no cuadra, por gravedad, solo lectura. Datos INVENTADOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const R = require("../revisar-datos.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const mov = (date, amount, label = "Compra") => ({ date, amount, label });

test("N171 · con datos que cuadran: ningún hallazgo y el mensaje «Todo cuadra»", () => {
  const r = R.comprobar({ movimientos: [mov("2026-12-10", -20), mov("2026-12-14", 1500, "Nómina")], hoy: "2026-12-16", cuotasPlan: { items: [{ status: "en-plan", label: "Coche" }], orphanRows: [] } });
  assert.deepEqual(r.hallazgos, []);
  assert.equal(r.conAlgo, 0);
  assert.match(R.resultadoHtml(r, "2026-12-16"), /Todo cuadra:<\/strong> 0 de 13 comprobaciones/);
});

test("N171 · fecha no válida, fecha futura e importe no numérico, cada uno con su recuento y ejemplos", () => {
  const r = R.comprobar({ movimientos: [mov("2026-13-40", -5), mov("hoy", -5), mov("2026-12-20", -30, "Mañana"), mov("2026-12-10", "abc"), mov("2026-12-10", null), mov("2026-12-10", 0)], hoy: "2026-12-16" });
  const por = Object.fromEntries(r.hallazgos.map((h) => [h.id, h]));
  assert.equal(por["fecha-no-valida"].n, 2);
  assert.equal(por["fecha-futura"].n, 1);
  assert.match(por["fecha-futura"].ejemplos[0], /2026-12-20 · Mañana/);
  assert.equal(por["sin-importe"].n, 2, "0 € es un importe válido");
  assert.ok(r.hallazgos.every((h) => h.gravedad === "cambia-cifras"));
});

test("N171 · extracto atrasado: más de 45 días desde el último movimiento; justo 45, no", () => {
  const hoy = "2026-12-16";
  assert.equal(R.comprobar({ movimientos: [mov("2026-11-01", -1)], hoy }).hallazgos.length, 0, "45 días");
  const r = R.comprobar({ movimientos: [mov("2026-10-31", -1)], hoy });
  assert.equal(r.hallazgos[0].id, "extracto-atrasado");
  assert.equal(r.hallazgos[0].gravedad, "aviso");
  assert.match(r.hallazgos[0].detalle, /hace 46 días/);
  assert.equal(R.comprobar({ movimientos: [], hoy }).hallazgos.length, 0, "sin movimientos no se inventa un atraso");
});

test("N171 · cuotas del plan (modelo de Deuda) y partidas sin contrato; orden por gravedad", () => {
  const cuotasPlan = { items: [{ status: "fuera-del-plan", label: "Hipoteca" }, { status: "en-plan", label: "Coche" }, { status: "importe-distinto", label: "Préstamo" }, { status: "sin-cuota", label: "Tarjeta" }], orphanRows: [{ label: "Moto" }] };
  const r = R.comprobar({ movimientos: [mov("2026-10-01", -1)], hoy: "2026-12-16", cuotasPlan });
  assert.deepEqual(r.hallazgos.map((h) => h.id), ["cuotas-fuera-del-plan", "partidas-sin-contrato", "extracto-atrasado"]);
  assert.equal(r.hallazgos[0].n, 2);
  assert.deepEqual(r.hallazgos[0].ejemplos, ["Hipoteca", "Préstamo"]);
  assert.equal(r.hallazgos[0].ir, "deuda-contratos");
});

test("N171 · robusto ante entradas raras y no muta lo que lee", () => {
  assert.doesNotThrow(() => R.comprobar());
  assert.doesNotThrow(() => R.comprobar({ movimientos: [null, undefined, {}], hoy: "xx", cuotasPlan: { items: null } }));
  const filas = [mov("2026-12-20", -1)];
  const copia = JSON.stringify(filas);
  R.comprobar({ movimientos: filas, hoy: "2026-12-16" });
  assert.equal(JSON.stringify(filas), copia);
});

test("N171 · el resultado escapa el HTML y cada aviso lleva a su pantalla", () => {
  const r = R.comprobar({ movimientos: [mov("2026-12-20", -1, "<img src=x onerror=alert(1)>")], hoy: "2026-12-16" });
  const html = R.resultadoHtml(r, "2026-12-16");
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img src=x/);
  assert.match(html, /data-revisar-datos-ir="movements"/);
  assert.match(html, /1 de 13 comprobaciones con algo que mirar/);
});

test("N171 · cableado: se carga antes de app.js, está en la copia pública y en la caché; solo lee y no toca app.js", () => {
  const html = read("index.html");
  assert.ok(html.indexOf("revisar-datos.js?v=") > html.indexOf("historial.js?v="));
  assert.ok(html.indexOf("revisar-datos.js?v=") < html.indexOf('<script defer src="app.js'));
  assert.match(read("tools/build-public-site.mjs"), /^ {2}"revisar-datos\.js",$/m);
  assert.match(read("service-worker.js"), /^ {2}"\.\/revisar-datos\.js",$/m);
  const js = read("revisar-datos.js");
  assert.match(js, /if \(!doc \|\| doc\.__revisarDatos \|\| !bandera\(doc\)\) return;/);
  assert.doesNotMatch(js, /localStorage|setItem|save[A-Z]\w*\(/, "solo lee");
  assert.doesNotMatch(read("app.js"), /FinanceRevisarDatos|revisar-datos/);
});

// N174 · traspasos marcados sin su otra mitad (datos INVENTADOS)
const tr = (date, amount, account, extra = {}) => ({ date, amount, label: "Traspaso", account, traspaso: true, ...extra });

test("N174 · una pareja marcada (mismo importe, signo contrario, otra cuenta, ±2 días) no es hallazgo; una suelta, sí", () => {
  const ok = R.comprobar({ movimientos: [tr("2026-12-10", -500, "A"), tr("2026-12-12", 500, "B")], hoy: "2026-12-16" });
  assert.deepEqual(ok.hallazgos, []);
  const sola = R.comprobar({ movimientos: [tr("2026-12-10", -500, "A"), tr("2026-12-14", 500, "B")], hoy: "2026-12-16" });
  const h = sola.hallazgos.find((x) => x.id === "traspaso-sin-pareja");
  assert.equal(h.n, 2, "a 4 días (más de 2) ninguna de las dos halla pareja");
  assert.equal(h.gravedad, "cambia-cifras");
});

test("N174 · cada movimiento se empareja una sola vez; mismo signo, misma cuenta o importe distinto no emparejan", () => {
  const filas = [tr("2026-12-10", -100, "A"), tr("2026-12-10", -100, "A"), tr("2026-12-11", 100, "B")];
  assert.equal(R.traspasosSinPareja(filas, 3).length, 1, "dos salidas y una entrada: una queda sola");
  assert.equal(R.traspasosSinPareja([tr("2026-12-10", -100, "A"), tr("2026-12-10", 100, "A")], 3).length, 2, "misma cuenta: no es traspaso entre cuentas");
  assert.equal(R.traspasosSinPareja([tr("2026-12-10", -100, "A"), tr("2026-12-10", -100, "B")], 3).length, 2, "mismo signo");
  assert.equal(R.traspasosSinPareja([tr("2026-12-10", -100, "A"), tr("2026-12-10", 100.5, "B")], 3).length, 2, "importe distinto");
  assert.equal(R.traspasosSinPareja([tr("2026-12-10", -100, "", {}), tr("2026-12-10", 100, "", {})], 3).length, 0, "sin cuenta conocida no se da por sola");
});

test("N174 · lo no marcado como traspaso (y la devolución de un adelanto) no se mira", () => {
  const filas = [{ date: "2026-12-10", amount: -500, label: "Compra", account: "A" }, { date: "2026-12-10", amount: 300, label: "Devolución de adelanto", account: "B" }];
  assert.deepEqual(R.comprobar({ movimientos: filas, hoy: "2026-12-16" }).hallazgos, []);
});

test("N174 · la ventana viene del motor de traspasos si está cargado, y el cableado lee solo el tipo «Transferencia interna»", () => {
  const motor = require("../canonical-internal-transfers.js");
  assert.equal(R.DIAS_TRASPASO, motor.DAYS, "la misma ventana que «posibles traspasos» de Movimientos");
  const js = read("revisar-datos.js");
  assert.match(js, /actionType === "transferencia_interna"/);
  assert.match(js, /FinanceCanonicalInternalTransfers\?\.DAYS/);
});

// N173 · reglas por palabras que empatan y mandan el mismo movimiento a partidas distintas (datos INVENTADOS, motor real)
const P = require("../canonical-pattern-rules.js");
const reglas = (...defs) => P.rulesOf(Object.fromEntries(defs.map((d, i) => { const b = P.build({ kind: "expense", ...d, now: `2026-12-1${i}T10:00:00Z` }); return [b.key, b.value]; })));
const compra = (label, amount = -20) => ({ date: "2026-12-10", amount, movement: label, details: "" }); // los movimientos reales traen `movement` y `details`

test("N173 · dos reglas con las mismas palabras-número y partidas distintas que encajan a la vez: hallazgo, con la que gana y la tapada", () => {
  const rs = reglas({ words: "kiosko norte", rowKey: "expense|ocio" }, { words: "kiosko centro", rowKey: "expense|prensa" });
  // un movimiento que contiene las cuatro palabras encaja con ambas y empatan en concreción
  const filas = [compra("KIOSKO NORTE CENTRO"), compra("KIOSKO NORTE CENTRO"), compra("OTRA COSA")];
  const r = R.comprobar({ movimientos: filas, hoy: "2026-12-16", reglas: rs, motorReglas: P });
  const h = r.hallazgos.find((x) => x.id === "reglas-contradictorias");
  assert.ok(h, "empatan");
  assert.equal(h.gravedad, "ordena");
  assert.match(h.ejemplos[0], /2 movimientos/);
  assert.match(h.ejemplos[0], /KIOSKO (NORTE|CENTRO)/);
});

test("N173 · la más concreta manda por diseño: más palabras, o con importe frente a sin él, no es contradicción", () => {
  const masPalabras = reglas({ words: "amazon", rowKey: "expense|compras" }, { words: "amazon prime", rowKey: "expense|suscripciones" });
  assert.deepEqual(R.reglasEnConflicto([compra("AMAZON PRIME VIDEO")], masPalabras, P), []);
  const conImporte = reglas({ words: "gimnasio", rowKey: "expense|deporte" }, { words: "gimnasio", rowKey: "expense|salud", amount: 30 });
  assert.deepEqual(R.reglasEnConflicto([compra("GIMNASIO CENTRO", -30)], conImporte, P), []);
});

test("N173 · misma partida, sentidos opuestos, sin motor o con una sola regla: nada", () => {
  const misma = reglas({ words: "kiosko norte", rowKey: "expense|ocio" }, { words: "kiosko centro", rowKey: "expense|ocio" });
  assert.deepEqual(R.reglasEnConflicto([compra("KIOSKO NORTE CENTRO")], misma, P), []);
  const dos = reglas({ words: "kiosko norte", rowKey: "expense|ocio" }, { words: "kiosko centro", rowKey: "expense|prensa" });
  assert.deepEqual(R.reglasEnConflicto([compra("KIOSKO NORTE CENTRO", 20)], dos, P), [], "un ingreso no encaja con reglas de gasto");
  assert.deepEqual(R.reglasEnConflicto([compra("KIOSKO NORTE CENTRO")], dos, null), []);
  assert.deepEqual(R.reglasEnConflicto([compra("KIOSKO NORTE CENTRO")], dos.slice(0, 1), P), []);
  assert.doesNotThrow(() => R.comprobar({ movimientos: [compra("x")], hoy: "2026-12-16", reglas: dos }));
});

test("N173 · el cableado lee las reglas con el motor de la app", () => {
  const js = read("revisar-datos.js");
  assert.match(js, /motorReglas\.rulesOf\(movementMappings\)/);
  assert.match(js, /root\.FinanceCanonicalPatternRules/);
  assert.doesNotMatch(js, /saveMovementMappings|movementMappings\s*=/, "solo lee las reglas");
});

test("N171 · los ejemplos usan el concepto real del movimiento (`movement`), no solo `label`", () => {
  const r = R.comprobar({ movimientos: [{ date: "2026-12-20", amount: -3, movement: "CAFETERIA LA ESQUINA" }], hoy: "2026-12-16" });
  assert.match(r.hallazgos[0].ejemplos[0], /CAFETERIA LA ESQUINA/);
});

// N175 · saldos: se enseña lo que ya calculan Cierre y el libro (datos INVENTADOS)
test("N175 · saldo declarado que descuadra y saltos de saldo; «sin conciliar» y «cuadra» no son hallazgo", () => {
  const cuentas = [
    { id: "caixabank", label: "CaixaBank", declared: 1200, calculated: 1150, diff: 50, status: "descuadra" },
    { id: "mediolanum", label: "Mediolanum", declared: 800, calculated: null, diff: null, status: "sin-conciliar" },
    { id: "otra", label: "Otra", declared: 10, calculated: 10, diff: 0, status: "cuadra" },
  ];
  const r = R.comprobar({ movimientos: [], hoy: "2026-12-16", cuentas, saltosSaldo: 2 });
  const por = Object.fromEntries(r.hallazgos.map((h) => [h.id, h]));
  assert.equal(por["saldo-declarado"].n, 1);
  assert.equal(por["saldo-declarado"].gravedad, "cambia-cifras");
  assert.equal(por["saldo-declarado"].ir, "cierre");
  assert.match(por["saldo-declarado"].ejemplos[0], /CaixaBank: declarado 1200\.00 €, extracto 1150\.00 € \(diferencia 50\.00 €\)/);
  assert.equal(por["saltos-de-saldo"].n, 2);
  assert.equal(por["saltos-de-saldo"].ir, "reconciliation");
  assert.deepEqual(R.comprobar({ movimientos: [], hoy: "2026-12-16", cuentas: cuentas.slice(1), saltosSaldo: 0 }).hallazgos, []);
  assert.deepEqual(R.comprobar({ movimientos: [], hoy: "2026-12-16" }).hallazgos, [], "sin libro calculado no se inventa nada");
});

test("N175 · el cableado reutiliza el cálculo de Cierre y no recalcula el libro (eso escribe)", () => {
  const js = read("revisar-datos.js");
  assert.match(js, /cierreAccountReconciliation\(libro\.entries\)/);
  assert.doesNotMatch(js, /refreshCanonicalLedger\(/, "no recalcula el libro: refreshCanonicalLedger guarda en el almacenamiento");
});

// N181 · el «extracto atrasado» mira el último movimiento de todas las cuentas; aquí, cuenta por cuenta. Datos INVENTADOS.
const delMes = (cuenta, mes, dias) => dias.map((d) => ({ date: `${mes}-${String(d).padStart(2, "0")}`, amount: -10, movement: "Compra", accountId: cuenta }));
const vivaHastaOctubre = () => ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"].flatMap((m) => delMes("tarjeta", m, [3, 17]));
const alDia = () => ["2026-10", "2026-11", "2026-12"].flatMap((m) => delMes("corriente", m, [2, 9]));

test("N181 · una cuenta viva que dejó de traer movimientos mientras otra sigue al día: aviso con su último día", () => {
  const r = R.comprobar({ movimientos: [...vivaHastaOctubre(), ...alDia()], hoy: "2026-12-16" });
  const h = r.hallazgos.find((x) => x.id === "cuenta-sin-extracto");
  assert.ok(h, "debe avisar");
  assert.equal(h.gravedad, "aviso");
  assert.equal(h.n, 1);
  assert.match(h.ejemplos[0], /tarjeta · último movimiento el 2026-10-17 \(hace 60 días\)/);
  assert.ok(!r.hallazgos.some((x) => x.id === "extracto-atrasado"), "el global no salta");
});

test("N181 · no avisa si todo está atrasado (ya lo dice «extracto atrasado»), ni de una cuenta que nunca estuvo viva", () => {
  const todoViejo = R.comprobar({ movimientos: vivaHastaOctubre(), hoy: "2026-12-16" });
  assert.ok(todoViejo.hallazgos.some((x) => x.id === "extracto-atrasado"));
  assert.ok(!todoViejo.hallazgos.some((x) => x.id === "cuenta-sin-extracto"));
  const pocas = R.comprobar({ movimientos: [...delMes("ahorro", "2026-06", [5, 20]), ...alDia()], hoy: "2026-12-16" });
  assert.ok(!pocas.hallazgos.some((x) => x.id === "cuenta-sin-extracto"), "con 2 movimientos no estuvo viva");
  const cada6 = R.comprobar({ movimientos: [...["2025-01", "2025-03", "2025-05", "2025-08", "2026-01", "2026-02"].flatMap((m) => delMes("depo", m, [1])), ...alDia()], hoy: "2026-12-16" });
  assert.ok(!cada6.hallazgos.some((x) => x.id === "cuenta-sin-extracto"), "movimientos en <3 de los 6 últimos meses: no estaba viva");
});

test("N181 · una cuenta al día no avisa y las filas sin cuenta se ignoran", () => {
  const r = R.comprobar({ movimientos: [...alDia(), { date: "2026-05-01", amount: -5, movement: "Sin cuenta" }], hoy: "2026-12-16" });
  assert.deepEqual(r.hallazgos, []);
  assert.deepEqual(R.cuentasSinExtracto([], "2026-12-16"), []);
});

// N182 · lo que `validateContracts` ya calculaba y ninguna pantalla enseñaba. Datos INVENTADOS.
const contratosPrueba = [{ id: "c1", entity: "Banco FICTICIO", type: "préstamo" }, { id: "c2", entity: "Caja FICTICIA", type: "tarjeta" }, { id: "c3", entity: "Otra FICTICIA", type: "préstamo" }];

test("N182 · contratos repetidos, activos sin cuota y suspendidos con cuota se avisan con su nombre y gravedad", () => {
  const problemasContratos = [
    { severity: "warning", code: "duplicate-contract", contractId: "c1" },
    { severity: "warning", code: "active-without-scheduled-payment", contractId: "c2" },
    { severity: "error", code: "suspended-with-scheduled-payment", contractId: "c3" },
    { severity: "warning", code: "missing-required-field", field: "apr", contractId: "c1" },
  ];
  const r = R.comprobar({ movimientos: [], hoy: "2026-12-16", problemasContratos, contratos: contratosPrueba });
  const por = (id) => r.hallazgos.find((h) => h.id === id);
  assert.equal(por("contratos-duplicados").gravedad, "cambia-cifras");
  assert.deepEqual(por("contratos-duplicados").ejemplos, ["Banco FICTICIO · préstamo"]);
  assert.equal(por("contratos-activos-sin-cuota").gravedad, "cambia-cifras");
  assert.deepEqual(por("contratos-activos-sin-cuota").ejemplos, ["Caja FICTICIA · tarjeta"]);
  assert.equal(por("contratos-suspendidos-con-cuota").gravedad, "ordena");
  assert.equal(r.hallazgos.length, 3, "los campos que faltan no son un hallazgo de esta comprobación");
  assert.equal(R.TOTAL_COMPROBACIONES, 13);
});

test("N182 · sin problemas de contratos (o sin la lista) no hay hallazgo; el cableado lee el paquete de contratos sin escribir", () => {
  assert.deepEqual(R.comprobar({ movimientos: [], hoy: "2026-12-16", problemasContratos: [], contratos: contratosPrueba }).hallazgos, []);
  assert.deepEqual(R.comprobar({ movimientos: [], hoy: "2026-12-16" }).hallazgos, []);
  const src = read("revisar-datos.js");
  assert.match(src, /debtContractBundle\(\)/);
  assert.ok(!/storageSet|localStorage\.setItem/.test(src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), "solo lee");
});

// N183 · una partida del plan repetida en el mismo mes (mismo bloque, nombre e importe). Datos INVENTADOS.
const p = (mes, nombre, importe, bloque = "Gastos fijos", tipo = "expense") => ({ mes, tipo, bloque, nombre, importe });

test("N183 · repetición exacta en el mismo mes: avisa con la partida y los meses; no avisa de importes distintos, otro bloque u otro mes", () => {
  const partidas = [
    p("2027-01", "Seguro del coche", 640), p("2027-01", "seguro del  coche", 640), p("2027-02", "Seguro del coche", 640), p("2027-02", "Seguro del coche", 640),
    p("2027-01", "Colegio", 300), p("2027-01", "Colegio", 320),            // importes distintos: puede ser legítimo
    p("2027-01", "Gimnasio", 40), p("2027-01", "Gimnasio", 40, "Ocio"),    // otro bloque
    p("2027-01", "Agua", 30), p("2027-02", "Agua", 30),                    // mismo nombre en meses distintos: una por mes
    p("2027-01", "Cero", 0), p("2027-01", "Cero", 0),                      // sin importe no cuenta
  ];
  const rep = R.partidasRepetidas(partidas);
  assert.equal(rep.length, 1);
  assert.deepEqual(rep[0], { nombre: "Seguro del coche", bloque: "Gastos fijos", importe: 640, meses: ["2027-01", "2027-02"] });
  const r = R.comprobar({ movimientos: [], hoy: "2026-12-16", partidas, formato: (n) => `${n} €` });
  const h = r.hallazgos.find((x) => x.id === "partidas-repetidas");
  assert.equal(h.gravedad, "cambia-cifras");
  assert.equal(h.ir, "plan");
  assert.match(h.ejemplos[0], /«Seguro del coche» \(640 €\) en Gastos fijos, 2 meses desde 2027-01/);
});

test("N183 · sin partidas o sin repeticiones no hay hallazgo; el ingreso repetido también se avisa; el cableado solo lee", () => {
  assert.deepEqual(R.partidasRepetidas([]), []);
  assert.deepEqual(R.partidasRepetidas(undefined), []);
  assert.deepEqual(R.comprobar({ movimientos: [], hoy: "2026-12-16", partidas: [p("2027-01", "Nómina", 2000, "Ingresos", "income")] }).hallazgos, []);
  assert.equal(R.partidasRepetidas([p("2027-01", "Nómina", 2000, "Ingresos", "income"), p("2027-01", "Nómina", 2000, "Ingresos", "income")]).length, 1);
  assert.match(read("revisar-datos.js"), /plannedValueForRowRaw\(fila, mes\)/);
});

// N185 · el resumen para pegar en la conversación: solo recuentos, nunca nombres ni importes. Datos INVENTADOS.
test("N185 · el resumen lleva ids, gravedad y recuentos, y NUNCA los ejemplos ni los importes", () => {
  const r = R.comprobar({
    movimientos: [{ date: "mañana", amount: 5, movement: "COMERCIO SECRETO" }],
    hoy: "2026-12-16",
    problemasContratos: [{ severity: "warning", code: "duplicate-contract", contractId: "c1" }],
    contratos: [{ id: "c1", entity: "Banco SECRETO", type: "préstamo" }],
    partidas: [{ mes: "2027-01", tipo: "expense", bloque: "Fijos", nombre: "Seguro SECRETO", importe: 777 }, { mes: "2027-01", tipo: "expense", bloque: "Fijos", nombre: "Seguro SECRETO", importe: 777 }],
  });
  const t = R.resumenTexto(r, "2026-12-16");
  assert.match(t, /^Revisar mis datos · 2026-12-16 · 13 comprobaciones · 3 con algo/);
  assert.match(t, /- fecha-no-valida · Cambia cifras · n=1 · veredicto: \?/);
  assert.match(t, /- contratos-duplicados · Cambia cifras · n=1 · veredicto: \?/);
  assert.match(t, /- partidas-repetidas · Cambia cifras · n=1 · veredicto: \?/);
  assert.ok(!/SECRETO|777|Banco|Seguro|COMERCIO/.test(t), "ningún nombre ni importe");
  assert.equal(R.resumenTexto(R.comprobar({ movimientos: [], hoy: "2026-12-16" }), "2026-12-16").split("\n").pop(), "Todo cuadra.");
  assert.match(R.resultadoHtml(R.comprobar({ movimientos: [], hoy: "2026-12-16" }), "2026-12-16"), /data-revisar-datos="copiar"/);
  assert.match(R.resultadoHtml(r, "2026-12-16"), /data-revisar-datos="copiar"/);
});
