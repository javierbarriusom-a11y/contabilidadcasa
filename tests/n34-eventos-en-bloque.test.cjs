// N34 (30/11/2026, D-N67) · poner varios movimientos en un evento de una vez, desde una búsqueda. Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const E = require("../canonical-eventos.js");

const leer = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const FILAS = [
  { clave: "a", fecha: "2026-12-20", importe: -30 },
  { clave: "b", fecha: "2026-12-21", importe: -10 },
  { clave: "c", fecha: "2026-12-22", importe: 15 }, // una devolución o un ingreso
  { clave: "d", fecha: "2026-12-23", importe: -5, traspaso: true }, // entre cuentas propias
  { clave: "e", fecha: "2026-12-24", importe: -7 },
  { clave: "f", fecha: "2027-02-01", importe: -9 },
  { clave: "g", fecha: "2026-12-26", importe: 0 },
];
const ETIQUETAS = { b: "navidad", e: "vacaciones" };

test("el plan: un gasto libre va marcado; lo ya puesto, fijo; lo de otro evento y los ingresos, sin marcar; un traspaso no se ofrece", () => {
  const plan = E.planBloque(FILAS, ETIQUETAS, "navidad");
  assert.deepEqual(plan.map((f) => [f.clave, f.estado, f.marcada, f.fija]), [
    ["a", "libre", true, false],
    ["b", "ya", true, true],
    ["c", "ingreso", false, false],
    ["e", "otro", false, false],
    ["f", "libre", true, false],
  ]);
  assert.equal(plan.find((f) => f.clave === "e").desde, "vacaciones", "dice de qué evento vendría");
  const conNombre = E.planBloque([{ clave: "z", fecha: "2026-12-20", importe: -1, nombre: "Juguetes" }], {}, "navidad");
  assert.equal(conNombre[0].nombre, "Juguetes", "el plan conserva el nombre para enseñarlo en la lista");
  assert.equal(E.planBloque([{ clave: "z", fecha: "2026-12-20", importe: -1 }], {}, "navidad")[0].nombre, "", "sin nombre, vacío y no «undefined»");
});

test("el periodo deja fuera lo de fuera (el alquiler del 1/1 no es de Navidad), inclusivo en los dos extremos", () => {
  const plan = E.planBloque(FILAS, ETIQUETAS, "navidad", { desde: "2026-12-20", hasta: "2026-12-24" });
  assert.deepEqual(plan.map((f) => f.clave), ["a", "b", "c", "e"]);
  assert.deepEqual(E.planBloque(FILAS, ETIQUETAS, "navidad", { desde: "2027-01-01" }).map((f) => f.clave), ["f"]);
  assert.deepEqual(E.planBloque(FILAS, ETIQUETAS, "navidad", { desde: "basura", hasta: "" }).length, 5, "una fecha mal escrita no filtra");
});

test("qué ocurrirá: cuántos se ponen, cuántos vienen de otro evento, cuántos ya estaban y cuánto suman (una devolución resta)", () => {
  const plan = E.planBloque(FILAS, ETIQUETAS, "navidad");
  assert.deepEqual(E.resumenBloque(plan, new Set(["a", "f"])), { poner: 2, deOtro: 0, yaEstan: 1, suma: 39 });
  assert.deepEqual(E.resumenBloque(plan, new Set(["a", "c", "e"])), { poner: 3, deOtro: 1, yaEstan: 1, suma: 22 });
  assert.deepEqual(E.resumenBloque(plan, new Set(["b"])), { poner: 0, deOtro: 0, yaEstan: 1, suma: 0 }, "lo que ya estaba no cuenta como puesto");
  assert.deepEqual(E.resumenBloque([], new Set()), { poner: 0, deOtro: 0, yaEstan: 0, suma: 0 });
});

test("aplicar pone solo lo elegido, recuerda lo que había y deshacer lo devuelve todo a como estaba", () => {
  const r = E.aplicarBloque(ETIQUETAS, ["a", "e", "b"], "navidad");
  assert.deepEqual(r.etiquetas, { b: "navidad", e: "navidad", a: "navidad" });
  assert.deepEqual(r.antes, { a: "", e: "vacaciones" });
  assert.equal(r.puestas, 2, "b ya estaba");
  assert.deepEqual(E.deshacerBloque(r.etiquetas, r.antes), ETIQUETAS);
  assert.deepEqual(ETIQUETAS, { b: "navidad", e: "vacaciones" }, "no muta lo recibido");
  assert.equal(E.aplicarBloque({}, ["x"], "").puestas, 0, "sin evento no se pone nada");
});

test("poner en bloque solo cuenta: el gasto del evento sale de lo etiquetado, como con la ficha", () => {
  const evento = { id: "navidad", nombre: "Navidad 2026", presupuesto: 100, desde: "2026-12-20", hasta: "2027-01-06" };
  const r = E.aplicarBloque({}, ["a", "b"], "navidad");
  const movs = FILAS.map((f) => ({ clave: f.clave, importe: f.importe, traspaso: f.traspaso }));
  assert.equal(E.resumen(evento, movs, r.etiquetas, "2026-12-25").gastado, 40);
});

test("cableado: el botón sale en «Buscar y sumar», la hoja vive en eventos-ui.js y no escribe nada que no sean etiquetas", () => {
  const vista = leer("views/movimientos-v2.js");
  assert.match(vista, /data-mov-v2-evento>Poner estos \$\{s\.n\} en un evento…/);
  assert.match(vista, /globalThis\.eventosAbrirBloque\?\.\(movV2Filtered\(movV2AllRows\(\)\)\.map\(\(item\) => item\.row\)\)/);
  const ui = leer("eventos-ui.js");
  assert.match(ui, /root\.eventosAbrirBloque = abrirBloque/);
  assert.match(ui, /bloque\.marcadas\.delete\(f\.clave\); pintarResumenBloque\(\);/, "marcar una fila no rehace la lista (se perdería el foco del teclado)");
  assert.match(ui, /FinanceMedidor\?\.anotar\?\.\("eventos-bloque", "accion"\)/);
  assert.match(ui, /FinanceMedidor\?\.anotar\?\.\("eventos-bloque", "deshecho"\)/);
  assert.doesNotMatch(ui, /movementMappings|customPlanningRows|baseData\.transactions\s*=/, "no cambia partidas ni movimientos");
  assert.ok(require("../medidor-utilidad.js").FUNCIONES.some((f) => f.id === "eventos-bloque"));
  const sug = new Function(`${ui.slice(ui.indexOf("function sugerenciaNavidad"), ui.indexOf("function dialogoBloque"))}; const hoyIso = () => "2026-11-30"; return sugerenciaNavidad;`)();
  assert.deepEqual(sug("2026-11-30"), { nombre: "Navidad 2026", desde: "2026-12-20", hasta: "2027-01-06" });
  assert.deepEqual(sug("2027-01-03"), { nombre: "Navidad 2026", desde: "2026-12-20", hasta: "2027-01-06" });
  assert.equal(sug("2026-06-10"), null, "fuera de temporada no sugiere");
});
