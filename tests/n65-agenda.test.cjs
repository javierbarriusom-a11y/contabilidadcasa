// N65 fase A (D-N75 a = opción 2, 5/12/2026) · la «Agenda de movimientos futuros», siempre a la vista desde el 25/12/2026. El motor
// (canonical-ocurrencias.js) es de solo lectura sobre las filas del motor diario: estas pruebas usan un tramo inventado (ninguna
// cifra del hogar) y fijan el cableado que garantiza que, sin la bandera, la Previsión es la de siempre.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const O = require("../canonical-ocurrencias.js");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// Un tramo como el de canonical-daily-engine.js buildRows: points[0] es la apertura y points[i + 1] el saldo tras events[i].
function fila(date, apertura, eventos) {
  let total = apertura;
  const points = [{ eventId: "opening", total: apertura, beforeTotal: apertura }];
  eventos.forEach((e) => {
    const antes = total;
    if (e.kind === "income") total += e.amount;
    else if (e.kind === "outflow") total -= e.amount;
    points.push({ eventId: e.label, total, beforeTotal: antes });
  });
  return { date, total, events: eventos, points };
}

function tramo() {
  return [
    fila("2027-01-01", 1000, []),
    fila("2027-01-02", 1000, [
      { kind: "income", label: "Cobro A", amount: 500, confidence: "rule", source: "regla local", field: "income" },
      { kind: "outflow", label: "Súper", amount: 20, confidence: "estimated", source: "estimación alisada 1-15", field: "variableOperationalSpend" },
    ]),
    fila("2027-01-08", 1480, [
      { kind: "outflow", label: "Seguro del coche", amount: 400, confidence: "estimated", source: "estimación alisada 1-15", field: "fixedCoreSpend" },
      { kind: "transfer", label: "A la hucha", amount: 100, confidence: "rule", source: "regla", field: "saving" },
    ]),
    fila("2027-01-20", 1080, [
      { kind: "outflow", label: "Recibo grande", amount: 900, confidence: "declared", source: "día de cargo indicado", field: "fixedCoreSpend" },
    ]),
    fila("2027-02-25", 180, [
      { kind: "income", label: "Nómina B", amount: 1200, confidence: "rule", source: "día aprendido de los extractos (3 meses)", field: "income" },
    ]),
  ];
}

test("build: una ocurrencia por cobro o pago con día, con su saldo después, sin el gasto variable ni los traspasos", () => {
  const r = O.build(tramo(), { today: "2027-01-01", dias: 30, floor: 300 });
  assert.equal(r.schema, "finance-canonical-ocurrencias/v1");
  assert.deepEqual(r.items.map((i) => i.label), ["Cobro A", "Seguro del coche", "Recibo grande"], "la nómina del 25/2 cae fuera de 30 días");
  const [cobro, seguro, recibo] = r.items;
  assert.equal(cobro.saldoDespues, 1500);
  assert.equal(seguro.saldoDespues, 1080);
  assert.equal(recibo.saldoDespues, 180);
  assert.equal(r.entra, 500);
  assert.equal(r.sale, 1300);
  assert.equal(r.variableTotal, 20, "el gasto variable se suma aparte, por semana");
  assert.deepEqual(r.variable, [{ semana: "2026-12-28", amount: 20 }]);
  assert.equal(r.traspasos, 1, "los traspasos solo se cuentan: no cambian el total");
});

test("build: certeza, por qué ese día en palabras, y quién cruza el suelo", () => {
  const r = O.build(tramo(), { today: "2027-01-01", dias: 90, floor: 300 });
  const por = Object.fromEntries(r.items.map((i) => [i.label, i]));
  assert.equal(por["Cobro A"].certeza, "cierto");
  assert.match(por["Cobro A"].porQue, /regla de la casa: el día 1/);
  assert.equal(por["Seguro del coche"].certeza, "probable");
  assert.match(por["Seguro del coche"].porQue, /día estimado/);
  assert.match(por["Recibo grande"].porQue, /el día que indicasteis/);
  assert.match(por["Nómina B"].porQue, /aprendido de los extractos[\s\S]*más tardío/);
  assert.equal(por["Recibo grande"].cruzaSuelo, true, "pasa de 1.080 a 180 con el suelo en 300");
  assert.equal(por["Recibo grande"].bajoSuelo, true);
  assert.equal(por["Seguro del coche"].cruzaSuelo, false);
  assert.deepEqual(r.masJusto, { date: "2027-01-20", total: 180, margen: -120 });
});

test("build: ventana desconocida → 30 días; identidad estable y única aunque se repita el nombre en el mes", () => {
  const filas = [fila("2027-01-05", 100, [
    { kind: "outflow", label: "Cuota", amount: 10, confidence: "rule", source: "regla", field: "fixedCoreSpend" },
    { kind: "outflow", label: "Cuota", amount: 10, confidence: "rule", source: "regla", field: "fixedCoreSpend" },
  ])];
  const r = O.build(filas, { today: "2027-01-01", dias: 45 });
  assert.equal(r.dias, 30);
  assert.deepEqual(r.items.map((i) => i.id), ["outflow|Cuota|2027-01", "outflow|Cuota|2027-01|2"]);
  assert.deepEqual(O.build(null, { today: "2027-01-01" }).items, [], "sin filas, sin agenda (y sin fallo)");
});

test("filtrar y agrupar: cobros, pagos, día estimado, desde un importe, búsqueda sin tildes; por semana o por mes", () => {
  const { items } = O.build(tramo(), { today: "2027-01-01", dias: 90, floor: 0 });
  assert.deepEqual(O.filtrar(items, { tipo: "cobros" }).map((i) => i.label), ["Cobro A", "Nómina B"]);
  assert.deepEqual(O.filtrar(items, { tipo: "pagos", revisar: true }).map((i) => i.label), ["Seguro del coche"]);
  assert.deepEqual(O.filtrar(items, { desde: 600 }).map((i) => i.label), ["Recibo grande", "Nómina B"]);
  assert.deepEqual(O.filtrar(items, { busca: "NOMINA" }).map((i) => i.label), ["Nómina B"]);
  const meses = O.agrupar(items, "mes");
  assert.deepEqual(meses.map((g) => [g.clave, g.neto]), [["2027-01", -800], ["2027-02", 1200]]);
  assert.deepEqual(O.agrupar(items, "semana").map((g) => g.clave), ["2026-12-28", "2027-01-04", "2027-01-18", "2027-02-22"]);
  assert.equal(O.modoPara(30), "semana");
  assert.equal(O.modoPara(90), "mes");
});

test("solo lectura: el motor no escribe en las filas que recibe", () => {
  const filas = tramo();
  const antes = JSON.stringify(filas);
  O.build(filas, { today: "2027-01-01", dias: 365, floor: 300 });
  assert.equal(JSON.stringify(filas), antes);
  assert.doesNotMatch(read("canonical-ocurrencias.js"), /localStorage|storageSet|document\./, "ni almacenamiento ni pantalla");
});

test("la Agenda sale siempre, en su pestaña de Plan, y «Lo que viene en 90 días» sigue en Previsión", () => {
  const vista = read("views/prevision-v2.js");
  assert.doesNotMatch(vista, /get\("agenda"\)/, "sin dirección especial");
  assert.match(vista, /function agendaFechaHabilitada\(\) \{\s*return globalThis\.document\?\.documentElement\?\.dataset\?\.tema === "v2"/, "las acciones no piden ?v3=1 ni Tabler");
  assert.match(vista, /previsionV2V3\(\) \|\| e\.plan \|\| e\.ocurrencia/, "lo cambiado aquí se deshace también en «Ajustes hechos»");
  assert.match(vista, /const agendaActiva = previsionV2AgendaActiva\(\)/);
  assert.match(vista, /agendaActiva \? `<div class="prev-v2-parte-agenda">[\s\S]{0,160}FinanceColaFechas[\s\S]{0,120}\$\{previsionV2AgendaHtml\(\{ rows, today, floor \}\)\}/);
  assert.match(vista, /\$\{previsionV2LoQueVieneHtml\(\{ hitos, today \}\)\}/);
  const fn = vista.slice(vista.indexOf("function previsionV2AgendaHtml("), vista.indexOf("function previsionV2AgendaRepintaLista("));
  assert.match(fn, /Próximos cobros y pagos/);
  assert.match(fn, /la agenda no cambia la previsión/);
  // Ni guarda nada ni toca el plan: ventana y filtros viven hasta recargar.
  const agenda = vista.slice(vista.indexOf("// ---- N65 fase A"), vista.indexOf("// ---- FX-51"));
  assert.doesNotMatch(agenda, /localStorage\.setItem|storageSet|saveChargeDays|seriesOverrides/);
  assert.match(vista, /box\?\.addEventListener\("input", previsionV2AgendaInput\)/);
  assert.match(vista, /if \(previsionV2AgendaClick\(event\)\) return; \/\/ N65 fase A/);
});

test("accesibilidad: cada línea es un botón que despliega su detalle, con aria-expanded y aria-controls; la búsqueda tiene etiqueta", () => {
  const vista = read("views/prevision-v2.js");
  assert.match(vista, /class="prev-v2-agenda-linea" data-prevision-v2-agenda-item="[^"]*" aria-expanded="\$\{abierta\}" aria-controls="\$\{detalleId\}"/);
  assert.match(vista, /<label for="prevV2AgendaBusca">Buscar por nombre<\/label><input type="search" id="prevV2AgendaBusca"/);
  assert.match(vista, /aria-live="polite">\$\{previsionV2AgendaListaHtml\(\)\}/);
  const css = read("agenda.css");
  assert.match(css, /\.prev-v2-agenda-linea \{[\s\S]*?min-height: 44px/);
  assert.match(css, /\.prev-v2-agenda-item\.is-bajo \{[\s\S]*?border-left/, "bajo el suelo: borde además del texto, no solo color");
});

test("registro: el motor y la hoja de estilos se cargan, van en la caché sin conexión y en el sitio publicado", () => {
  const html = read("index.html");
  assert.match(html, /<script defer src="canonical-ocurrencias\.js\?v=(?:20261226tres|20261224pv1|20261222importe|20261220f4|20261218pv3|20261218pv1|20261216n165|20261216n167|20261216n164|20261215n96b|20261215n96|20261215n163|20261208n100|20261208n90|20261205n65b?)"><\/script>/);
  assert.ok(html.indexOf("canonical-ocurrencias.js?v=") < html.indexOf("views/prevision-v2.js?v="), "el motor antes de la vista");
  assert.match(html, /<link rel="stylesheet" href="agenda\.css\?v=20261226tres" \/>/);
  assert.match(read("service-worker.js"), /"\.\/canonical-ocurrencias\.js"/);
  assert.match(read("service-worker.js"), /"\.\/agenda\.css"/);
  assert.match(read("tools/build-public-site.mjs"), /"canonical-ocurrencias\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"agenda\.css"/);
});

// Preparación de la fase B (5/12/2026): partida de cada línea, últimos reales y contraste, sin tocar el motor.
test("resolverSerie: solo con una partida inequívoca; si el nombre se repite en dos partidas, no se adivina", () => {
  const candidatos = [{ label: "Seguro del coche", key: "s1" }, { label: "Luz", key: "s2" }, { label: "Luz", key: "s3" }, { label: "Agua", key: "s4" }, { label: "Agua", key: "s4" }];
  assert.equal(O.resolverSerie("seguro del coche", candidatos), "s1", "sin distinguir mayúsculas");
  assert.equal(O.resolverSerie("Luz", candidatos), "", "dos partidas con el mismo nombre: sin partida");
  assert.equal(O.resolverSerie("Agua", candidatos), "s4", "la misma partida dos veces cuenta como una");
  assert.equal(O.resolverSerie("Gas", candidatos), "");
  assert.equal(O.resolverSerie("", candidatos), "");
});

test("ultimosReales: los tres más recientes antes de hoy, en positivo y del más nuevo al más viejo", () => {
  const movs = [
    { date: "2026-09-28", amount: -400 }, { date: "2026-11-27", amount: -410 }, { date: "2026-10-29", amount: -405 },
    { date: "2026-08-30", amount: -399 }, { date: "2026-12-06", amount: -420 }, { date: "mal", amount: -1 },
  ];
  assert.deepEqual(O.ultimosReales(movs, { today: "2026-12-05" }), [
    { date: "2026-11-27", amount: 410 }, { date: "2026-10-29", amount: 405 }, { date: "2026-09-28", amount: 400 },
  ]);
  assert.deepEqual(O.ultimosReales(undefined, { today: "2026-12-05" }), []);
});

test("contraste: prudente u optimista según sea cobro o cargo, y el importe fuera del 10 % de la lista D-N74", () => {
  const reales = [{ date: "2026-11-27", amount: 1000 }, { date: "2026-10-29", amount: 1000 }, { date: "2026-09-28", amount: 1000 }];
  const cobro = (date, amount = 1000) => ({ kind: "income", date, amount });
  const cargo = (date, amount = 1000) => ({ kind: "outflow", date, amount });
  assert.equal(O.contraste(cobro("2027-01-30"), reales).lectura, "prudente", "un cobro contado más tarde que todos los reales");
  assert.equal(O.contraste(cobro("2027-01-20"), reales).lectura, "optimista", "un cobro contado antes de lo que suele llegar");
  assert.equal(O.contraste(cobro("2027-01-28"), reales).lectura, "en línea");
  assert.equal(O.contraste(cargo("2027-01-08"), reales).lectura, "prudente", "un cargo contado antes");
  assert.equal(O.contraste(cargo("2027-01-31"), reales).lectura, "optimista", "un cargo contado después de cuando se carga");
  const r = O.contraste(cobro("2027-01-28", 1150), reales);
  assert.equal(r.mediana, 1000);
  assert.equal(r.desvio, 0.15);
  assert.equal(r.fuera, true);
  assert.equal(O.contraste(cobro("2027-01-28", 1080), reales).fuera, false, "un 8 % queda dentro");
  const uno = O.contraste(cobro("2027-01-20"), reales.slice(0, 1));
  assert.equal(uno.juzga, false, "con un solo real no se juzga");
  assert.deepEqual(uno.dias, [27]);
});

test("la vista: la historia sale en el detalle y marca «conviene revisarlo», sin tocar el motor diario ni app.js", () => {
  const vista = read("views/prevision-v2.js");
  const agenda = vista.slice(vista.indexOf("// ---- N65 fase A"), vista.indexOf("// ---- FX-51"));
  assert.match(agenda, /O\.resolverSerie\(item\.label, previsionV2AgendaCandidatos\(item\.kind, item\.date\.slice\(0, 7\)\)\)/);
  assert.match(agenda, /\$\{previsionV2AgendaHistoriaHtml\(item, historia, today\)\}/);
  assert.match(agenda, / · conviene revisarlo/);
  assert.match(agenda, /if \(!mapping\?\.row \|\| mapping\.split\) return;/, "los movimientos repartidos no cuentan como de una partida");
  assert.doesNotMatch(agenda, /localStorage\.setItem|storageSet|saveChargeDays|seriesOverrides\[/);
  assert.doesNotMatch(read("canonical-daily-input.js") + read("canonical-daily-engine.js"), /seriesKey/, "el motor diario no cambia");
});
