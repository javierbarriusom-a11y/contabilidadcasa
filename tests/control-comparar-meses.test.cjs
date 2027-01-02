// Comparar meses en Control financiero (20/12/2026; views/control-meses.js; docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md §9). Contrato propuesto por Claude y
// aprobado por Codex: el mes elegido y los dos anteriores; ingresos, gastos y resultado (vigente y real con cobertura), original, desviación (regla de #884)
// y variación frente al mes anterior con la misma base. Datos SINTÉTICOS: ninguna partida, cuenta ni importe del hogar. Cargan las funciones reales de Control
// (views/prevision-v2.js), de Plan · Mes (planMesCollect y lo que la alimenta) y `previsionMetric`; solo se simulan las secciones del plan, el previsto de
// cada partida, la simulación mensual solo con el plan y el almacenamiento del navegador.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const app = codigoApp(); // app.js y lo desalojado de él (previsionMetric vive en partidas-ui.js)
const planV2 = read("views/plan-v2.js");
const prevision = read("views/prevision-v2.js");
const controlMeses = read("views/control-meses.js");
const { enmascarar } = require("../ocultar-cifras.js");
const UxShell = require("../ux-shell.js");

function extraer(fuente, nombre) {
  const start = fuente.indexOf(`function ${nombre}(`);
  assert.ok(start >= 0, `No existe la función ${nombre}`);
  let parens = 0;
  let bodyStart = -1;
  for (let i = fuente.indexOf("(", start); i < fuente.length; i += 1) {
    if (fuente[i] === "(") parens += 1;
    else if (fuente[i] === ")" && --parens === 0) { bodyStart = fuente.indexOf("{", i); break; }
  }
  let depth = 0;
  for (let i = bodyStart; i < fuente.length; i += 1) {
    if (fuente[i] === "{") depth += 1;
    else if (fuente[i] === "}" && --depth === 0) return fuente.slice(start, i + 1);
  }
  throw new Error(`Cuerpo sin cerrar en ${nombre}`);
}

function constante(nombre) {
  const start = app.indexOf(`const ${nombre} = new Intl.NumberFormat(`);
  return app.slice(start, app.indexOf("});", start) + 3);
}

const DE_APP = ["money", "round2", "escapeHtml", "localDateFromIso", "isoLocalDate", "displayShortDate", "formatAmountField", "actualsForKind", "actualKeyForRow",
  "seriesKeyForRow", "displayLabelForRow", "overrideKeyForRow", "seriesOverrideForRow", "sinGastoVariableDeOficio", "visualDraftCellKey", "visualDraftForCell",
  "actualAwareInfo", "cuadroMandosCellValue", "planMesCollect", "previsionMetric"];
const DE_PLAN_V2 = ["planV2MonthName", "planV2InputValue"];

// Meses fijos que cruzan el año: noviembre (cerrado y completo), diciembre (cerrado e incompleto) y enero (futuro, abierto).
const [NOV, DIC, ENE] = ["2026-11", "2026-12", "2027-01"];
const MESES = [NOV, DIC, ENE].map((key) => ({ key, label: key }));

/** Una fila de la simulación mensual con lo que lee `previsionMetric`: máximo = inicio + resultado; mínimo = inicio − salidas antes del cobro. */
const filaSim = (mes, { inicio, neto, salidas, tarde = 0 }) => ({ detailMonthKey: mes, startLiquidity: inicio, netBeforeSaving: neto, outflowsBeforeSaving: salidas, endOfMonthOutflows: tarde, prePayrollIncome: 0 });

function entorno() {
  const almacen = new Map();
  const sandbox = {
    console, Intl, URLSearchParams, Date,
    document: { readyState: "loading", addEventListener() {}, documentElement: { dataset: {} } },
    localStorage: { getItem: (k) => (almacen.has(k) ? almacen.get(k) : null), setItem: (k, v) => almacen.set(k, String(v)) },
    FinanceUxShell: UxShell,
    incomeActuals: {}, expenseActuals: {}, seriesOverrides: {}, visualDraftCells: {}, rowLabelOverrides: {},
    secciones: [],
    cerrados: [],
    lastPlannedSimulation: [],
    planningSectionsForMonth: (kind, month) => sandbox.secciones.filter((s) => !kind || s.kind === kind)
      .map((s) => ({ name: s.name, kind: s.kind, rows: s.rows.filter((r) => r.plan[month.key] !== undefined).map((r) => ({ ...r, kind: s.kind })) })),
    plannedValueForRow: (row, month) => Number(row.plan[month.key] || 0),
    plannedValueForVisualRow: (row, month) => Number(row.plan[month.key] || 0),
    cardAccruedForRow: () => 0,
    isVariableOperationalRow: () => false,
    openMonthCutoffKey: () => ENE,
    isClosedMonthKey: (key) => sandbox.cerrados.includes(key),
    isSignedClosedMonthKey: () => false,
    cuadroMandosAllMonths: () => sandbox.meses,
    planMesSelectedMonth: () => sandbox.meses.find((m) => m.key === ENE),
    storageKey: (name) => `${name}:sintetico`,
    storageGet: (k, fallback = "") => (almacen.has(k) ? almacen.get(k) : fallback),
    storageSet: (k, v) => almacen.set(k, String(v)),
  };
  sandbox.meses = MESES.slice();
  sandbox.escrituras = 0;
  sandbox.globalThis = sandbox;
  sandbox.almacen = almacen;
  vm.createContext(sandbox);
  vm.runInContext(`${constante("euro")};\n${constante("euroPrecise")};\n${DE_APP.map((n) => extraer(app, n)).join("\n")}\n${DE_PLAN_V2.map((n) => extraer(planV2, n)).join("\n")}`, sandbox);
  vm.runInContext(prevision, sandbox);
  vm.runInContext(controlMeses, sandbox);
  // Toda escritura cuenta: comparar no escribe nada.
  const set = sandbox.storageSet;
  sandbox.storageSet = (k, val) => { sandbox.escrituras += 1; set(k, val); };
  const ls = sandbox.localStorage.setItem;
  sandbox.localStorage.setItem = (k, val) => { sandbox.escrituras += 1; ls(k, val); };
  return sandbox;
}

/** Plan sintético de un mes: un ingreso y un gasto. */
function planMes(v, mes, { ingreso, gasto }) {
  const fila = (kind, id) => {
    const seccion = v.secciones.find((s) => s.kind === kind) || (v.secciones.push({ name: kind === "income" ? "Ingresos sintéticos" : "Gastos sintéticos", kind, rows: [] }), v.secciones.at(-1));
    let row = seccion.rows.find((r) => r.id === id);
    if (!row) { row = { id, label: `Partida ${id} sintética`, plan: {} }; seccion.rows.push(row); }
    return row;
  };
  fila("income", "ing").plan[mes] = ingreso;
  fila("expense", "gas").plan[mes] = gasto;
}

/** Lo que pinta el bloque de un mes: { original, vigente, real, desviacion } → { resultado, maximo, minimo } con { valor, nota }. */
function bloque(html) {
  const salida = {};
  for (const [, id, cuerpo] of html.matchAll(/data-control-ref="(\w+)"[\s\S]*?<dl>([\s\S]*?)<\/dl>/g)) {
    salida[id] = {};
    for (const [, k, valor, nota] of cuerpo.matchAll(/data-control-ref-valor="(\w+)">([^<]*)(?:<small>([^<]*)<\/small>)?/g)) salida[id][k] = { valor: valor.replace(/\s/g, " "), nota: nota || "" };
  }
  return salida;
}

/** La tabla de «Comparar meses»: { fila: [{ valor, nota }, …] } por columna, y las cabeceras. */
function tabla(html) {
  const filas = {};
  for (const [, id, cuerpo] of html.matchAll(/<tr data-control-meses-fila="([\w-]+)">([\s\S]*?)<\/tr>/g)) {
    filas[id] = [...cuerpo.matchAll(/<td data-control-meses-valor="[\w-]+">([^<]*)(?:<small>([^<]*)<\/small>)?<\/td>/g)].map(([, valor, nota]) => ({ valor: valor.replace(/\s/g, " "), nota: nota || "" }));
  }
  const cabeceras = [...html.matchAll(/<th scope="col" data-control-meses-col="([\d-]+)"([^>]*)>([\s\S]*?)<\/th>/g)]
    .map(([, key, attrs, cuerpo]) => ({ key, sinDatos: attrs.includes("data-sin-datos"), elegido: attrs.includes("data-elegido"), boton: /data-control-comparar-mes="[\d-]+"/.test(cuerpo), texto: cuerpo.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() }));
  return { filas, cabeceras };
}

/**
 * Escenario del cruce de año: noviembre cerrado y completo (real cerrado, con original), diciembre cerrado e incompleto (sin original) y enero futuro
 * (con original). Noviembre está fuera de la simulación (anterior al saldo); diciembre y enero, dentro.
 */
function cruce(v) {
  planMes(v, NOV, { ingreso: 1000, gasto: 750 });
  planMes(v, DIC, { ingreso: 1100, gasto: 900 });
  planMes(v, ENE, { ingreso: 1000, gasto: 820 });
  v.incomeActuals[`ing|${NOV}`] = 1000;
  v.expenseActuals[`gas|${NOV}`] = 800;
  v.expenseActuals[`gas|${DIC}`] = 950; // solo el gasto: 1 de 2
  v.cerrados.push(NOV, DIC);
  v.lastPlannedSimulation = [filaSim(DIC, { inicio: 1700, neto: 200, salidas: 900, tarde: 0 }), filaSim(ENE, { inicio: 1900, neto: 180, salidas: 820, tarde: 100 })];
  v.almacen.set("control-referencia-original:sintetico", JSON.stringify({ esquema: "control-referencia-original/v1", meses: {
    [NOV]: { resultado: 260, ingresos: 1000, gastos: 740, maximo: 2200, minimo: 1300, capturadoEl: "2026-10-01T08:00:00.000Z", origen: "plan guardado (sin borradores ni reales)", disparador: "arranque" },
    [ENE]: { resultado: 250, ingresos: 1000, gastos: 750, maximo: 2250, minimo: 1400, capturadoEl: "2026-12-01T08:00:00.000Z", origen: "plan guardado (sin borradores ni reales)", disparador: "arranque" },
  } }));
}

const valores = (t, id) => t.filas[id].map((c) => c.valor);
const notas = (t, id) => t.filas[id].map((c) => c.nota);

test("Comparar meses: el mes elegido y los dos anteriores en orden cronológico, cruzando el año, con el año en cada cabecera", () => {
  const v = entorno();
  cruce(v);
  assert.deepEqual([...v.FinanceControlMeses.meses(ENE)], [NOV, DIC, ENE]);
  assert.deepEqual([...v.FinanceControlMeses.meses("2027-02")], [DIC, ENE, "2027-02"]);
  assert.equal(v.FinanceControlMeses.mesAnterior("2027-01"), "2026-12");
  const t = tabla(v.FinanceControlMeses.html(ENE));
  assert.deepEqual(t.cabeceras.map((c) => c.key), [NOV, DIC, ENE]);
  assert.deepEqual(t.cabeceras.map((c) => c.texto), ["noviembre 2026 real cerrado", "diciembre 2026 cerrado, registro incompleto", "enero 2027 sin cerrar"]);
  assert.deepEqual(t.cabeceras.map((c) => c.boton), [true, true, true], "cada cabecera de un mes con datos es un botón");
  assert.deepEqual(t.cabeceras.map((c) => c.elegido), [false, false, true]);
});

test("Comparar meses: vigente, real con cobertura, original, desviación con su base y variación con la misma base (cerrado completo, incompleto y futuro)", () => {
  const v = entorno();
  cruce(v);
  const t = tabla(v.FinanceControlMeses.html(ENE));
  assert.deepEqual(valores(t, "ingresos-vigente"), ["+1.000 €", "+1.100 €", "+1.000 €"]);
  assert.deepEqual(valores(t, "gastos-vigente"), ["-750 €", "-900 €", "-820 €"]);
  assert.deepEqual(valores(t, "resultado-vigente"), ["+250 €", "+200 €", "+180 €"]);
  assert.deepEqual(valores(t, "ingresos-real"), ["+1.000 €", "—", "—"]);
  assert.deepEqual(notas(t, "ingresos-real"), ["1 de 1 partida", "sin dato real · 0 de 1", "sin dato real · 0 de 1"], "ausente no es cero");
  assert.deepEqual(valores(t, "gastos-real"), ["-800 €", "-950 €", "—"]);
  assert.deepEqual(valores(t, "resultado-real"), ["+200 €", "-950 €", "—"]);
  assert.deepEqual(notas(t, "resultado-real"), ["2 de 2 partidas · real cerrado", "1 de 2 partidas · parcial: no es el resultado del mes", "sin dato real"]);
  assert.deepEqual(valores(t, "resultado-original"), ["+260 €", "—", "+250 €"]);
  assert.deepEqual(notas(t, "resultado-original"), ["", "Sin referencia", ""], "sin original: «Sin referencia», nunca reconstruido");
  assert.deepEqual(valores(t, "resultado-desviacion"), ["-60 €", "—", "-70 €"]);
  assert.deepEqual(notas(t, "resultado-desviacion"), ["real cerrado", "sin referencia", "vigente"]);
  // Variación: noviembre sin anterior; diciembre frente a noviembre con vigente en los dos (solo noviembre es real cerrado); enero, vigente.
  assert.deepEqual(valores(t, "resultado-variacion"), ["—", "-50 €", "-20 €"]);
  assert.deepEqual(notas(t, "resultado-variacion"), ["sin mes anterior con datos", "previsión vigente en los dos meses (solo uno tiene real cerrado)", "previsión vigente en los dos meses"]);
  // Extremos: el original y la vigente, «simulado»; el real, «no disponible»; noviembre fuera de la simulación.
  assert.deepEqual(valores(t, "maximo-original"), ["+2.200 €", "—", "+2.250 €"]);
  assert.deepEqual(notas(t, "maximo-original"), ["simulado", "Sin referencia", "simulado"]);
  assert.deepEqual(valores(t, "maximo-vigente"), ["—", "+1.900 €", "+2.080 €"]);
  assert.deepEqual(notas(t, "maximo-vigente"), ["fuera de la simulación", "simulado", "simulado"]);
  assert.deepEqual(notas(t, "maximo-real"), ["real: no disponible", "real: no disponible", "real: no disponible"]);
  assert.deepEqual(valores(t, "maximo-desviacion"), ["—", "—", "-170 €"]);
  assert.deepEqual(notas(t, "maximo-desviacion"), ["sin dato con que comparar", "sin referencia", "vigente"]);
  assert.deepEqual(valores(t, "minimo-desviacion"), ["—", "—", "-220 €"]);
});

test("Comparar meses: la variación con real cerrado en los dos meses usa el real de los dos; nunca mezcla vigente y real", () => {
  const v = entorno();
  cruce(v);
  v.incomeActuals[`ing|${DIC}`] = 1100; // diciembre ya completo: real 1.100 − 950 = +150
  const t = tabla(v.FinanceControlMeses.html(ENE));
  assert.deepEqual(valores(t, "resultado-variacion").slice(1), ["-50 €", "-20 €"]);
  assert.deepEqual(notas(t, "resultado-variacion").slice(1), ["real cerrado en los dos meses", "previsión vigente en los dos meses (solo uno tiene real cerrado)"]);
  const plano = (x) => JSON.parse(JSON.stringify(x));
  const M = v.FinanceControlMeses;
  const col = (real, vig, cerrado) => ({ existe: true, real: { cerrado, resultado: real }, vigente: { resultado: vig } });
  assert.deepEqual(plano(M.variacion(col(200, 250, true), col(150, 200, true))), { valor: -50, base: "real" });
  assert.deepEqual(plano(M.variacion(col(200, 250, true), col(150, 200, false))), { valor: -50, base: "vigente-mixto" }, "200 − 250 (vigente), no 150 − 200 mezclado");
  assert.deepEqual(plano(M.variacion(col(200, 250, true), col(null, 100, false))), { valor: -150, base: "vigente-mixto" });
  assert.deepEqual(plano(M.variacion({ existe: false }, col(1, 1, true))), { valor: null, base: "sin-anterior" });
});

test("Comparar meses: un mes que no está en el plan sale «Sin datos», sin ceros ni saltar al siguiente que exista", () => {
  const v = entorno();
  cruce(v);
  v.meses = v.meses.filter((m) => m.key !== DIC); // el plan no tiene diciembre
  const html = v.FinanceControlMeses.html(ENE);
  const t = tabla(html);
  assert.deepEqual(t.cabeceras.map((c) => c.key), [NOV, DIC, ENE], "diciembre sigue en su sitio");
  assert.deepEqual(t.cabeceras.map((c) => [c.sinDatos, c.boton]), [[false, true], [true, false], [false, true]], "sin botón: el selector no tiene ese mes");
  assert.match(t.cabeceras[1].texto, /diciembre 2026 Sin datos: este mes no está en el plan/);
  for (const [id, celdas] of Object.entries(t.filas)) assert.deepEqual([celdas[1].valor, celdas[1].nota], ["—", "sin datos"], `${id}: «Sin datos», nunca 0`);
  // Enero ya no tiene un mes anterior con datos: su variación no se calcula contra noviembre.
  assert.deepEqual([t.filas["resultado-variacion"][2].valor, t.filas["resultado-variacion"][2].nota], ["—", "sin mes anterior con datos"]);
  assert.doesNotMatch(html, /data-control-meses-valor="[\w-]+">\+?0 €/, "ninguna celda inventa un cero");
});

test("Comparar meses: el gasto lleva su signo una sola vez y un gasto previsto de 0 sale «0 €», no «-0 €»", () => {
  const v = entorno();
  cruce(v);
  planMes(v, ENE, { ingreso: 1000, gasto: 0 });
  const t = tabla(v.FinanceControlMeses.html(ENE));
  for (const id of ["gastos-vigente", "gastos-real"]) {
    for (const c of t.filas[id].filter((x) => x.valor !== "—" && x.valor !== "0 €")) {
      assert.match(c.valor, /^-\d/, `${id}: ${c.valor} con un solo «-» delante`);
      assert.doesNotMatch(c.valor, /--|−-|-−|\+/);
    }
  }
  assert.equal(t.filas["gastos-vigente"][2].valor, "0 €");
});

test("Comparar meses: paridad al céntimo con el bloque de un mes en la columna del mes elegido (cada uno de los tres meses)", () => {
  const v = entorno();
  cruce(v);
  v.incomeActuals[`ing|${ENE}`] = 1000.37; // céntimos
  v.expenseActuals[`gas|${ENE}`] = 812.49;
  v.cerrados.push(ENE);
  planMes(v, DIC, { ingreso: 1100.55, gasto: 900.1 });
  for (const key of [NOV, DIC, ENE]) {
    const t = tabla(v.FinanceControlMeses.html(key));
    const i = t.cabeceras.findIndex((c) => c.elegido);
    assert.equal(i, 2, "el mes elegido es la última columna");
    const b = bloque(v.previsionControlMes(key));
    const par = [
      ["resultado-original", b.original.resultado], ["maximo-original", b.original.maximo], ["minimo-original", b.original.minimo],
      ["resultado-vigente", b.vigente.resultado], ["maximo-vigente", b.vigente.maximo], ["minimo-vigente", b.vigente.minimo],
      ["resultado-real", b.real.resultado],
      ["resultado-desviacion", b.desviacion.resultado], ["maximo-desviacion", b.desviacion.maximo], ["minimo-desviacion", b.desviacion.minimo],
    ];
    for (const [id, celda] of par) assert.equal(t.filas[id][i].valor, celda.valor, `${key} · ${id}`);
    // La base de la desviación es la misma (escrita más corta: «real cerrado» / «vigente»).
    const traduce = { "real − original": "real cerrado", "previsión vigente − original": "vigente", "sin referencia": "sin referencia", "sin dato con que comparar": "sin dato con que comparar" };
    for (const k of ["resultado", "maximo", "minimo"]) assert.equal(t.filas[`${k}-desviacion`][i].nota, traduce[b.desviacion[k].nota], `${key} · base de ${k}`);
    // Ingresos y gastos vigentes: los del plan guardado, como el resultado vigente del bloque.
    const plan = v.previsionControlPlanGuardado(v.meses.find((m) => m.key === key));
    assert.equal(t.filas["ingresos-vigente"][i].valor, v.previsionControlCifra(plan.ingresos).replace(/\s/g, " "));
    assert.equal(t.filas["gastos-vigente"][i].valor, v.previsionControlCifra(-plan.gastos).replace(/\s/g, " "));
  }
  const t = tabla(v.FinanceControlMeses.html(ENE));
  assert.equal(t.filas["resultado-real"][2].valor, "+187,88 €", "1.000,37 − 812,49 al céntimo");
  assert.equal(t.filas["resultado-desviacion"][2].valor, "-62,12 €", "real cerrado − original");
});

test("Comparar meses: los borradores sin guardar no entran (previsión vigente = plan guardado)", () => {
  const v = entorno();
  cruce(v);
  const antes = tabla(v.FinanceControlMeses.html(ENE));
  vm.runInContext(`visualDraftCells[visualDraftCellKey("expense|gas", "${ENE}", "planned")] = { mode: "planned", value: 5000, oldValue: 820 };`, v);
  assert.match(v.previsionControlMes(ENE), /-5\.000 €/, "el borrador sí está en la tabla de partidas (plan vigente con borradores)");
  const despues = tabla(v.FinanceControlMeses.html(ENE));
  assert.deepEqual(despues.filas["gastos-vigente"], antes.filas["gastos-vigente"]);
  assert.deepEqual(despues.filas["resultado-vigente"], antes.filas["resultado-vigente"]);
});

test("Comparar meses: con las cifras ocultas no queda ningún importe y comparar no escribe nada", () => {
  const v = entorno();
  cruce(v);
  const almacenAntes = JSON.stringify([...v.almacen.entries()]);
  const html = v.FinanceControlMeses.html(ENE);
  v.FinanceControlMeses.modelo(ENE);
  v.FinanceControlMeses.html(DIC);
  assert.equal(v.escrituras, 0, "ni storageSet ni localStorage");
  assert.equal(JSON.stringify([...v.almacen.entries()]), almacenAntes);
  const oculto = enmascarar(html);
  assert.doesNotMatch(oculto, /\d\s?€/, "ningún importe a la vista");
  assert.match(oculto, /••• €/);
  // Cada cifra va con su «€» en el mismo nodo de texto (el ojo tapa nodo a nodo).
  for (const [, texto] of html.matchAll(/data-control-meses-valor="[\w-]+">([^<]*)/g)) assert.ok(texto === "—" || /€$/.test(texto), texto);
});

test("Comparar meses: tabla semántica (caption, th scope, región desplazable con foco) y conectada a Control sin tocar app.js", () => {
  const v = entorno();
  cruce(v);
  const html = v.FinanceControlMeses.html(ENE);
  assert.match(html, /<caption id="controlMesesCaption">Previsión vigente, real y original de noviembre 2026 a enero 2027<\/caption>/);
  assert.match(html, /<div class="control-meses-scroll" role="region" aria-labelledby="controlMesesCaption" tabindex="0">/);
  assert.equal((html.match(/<th scope="row">/g) || []).length, 17);
  assert.equal((html.match(/<th scope="col"/g) || []).length, 4);
  assert.match(html, /<h4 id="controlMesesTitulo"/, "h4: XGO-01 cuenta h2 y h3, la superficie no cambia");
  assert.equal(v.FinanceControlMeses.html("no-es-un-mes"), "");
  // Cableado: bajo el seguimiento mensual, con el mismo mes; el clic en una cabecera cambia el mes y lleva el foco al resumen.
  assert.match(extraer(prevision, "previsionControlCuentas"), /<div data-control-matriz>[\s\S]*<div data-control-comparar>\$\{previsionControlCompararSeguro\(/);
  const init = extraer(prevision, "previsionControlInit");
  assert.match(init, /\[data-control-comparar-mes\]/);
  assert.match(init, /#controlRefTitulo/);
  const index = read("index.html");
  const a = index.indexOf('src="views/prevision-v2.js?v=');
  const b = index.indexOf('src="views/control-meses.js?v=');
  assert.ok(a > 0 && b > a, "control-meses.js después de prevision-v2.js");
  assert.match(read("service-worker.js"), /"\.\/views\/control-meses\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"views\/control-meses\.js"/);
  assert.doesNotMatch(read("app.js"), /control-meses|FinanceControlMeses/);
  assert.match(prevision, /control-cuentas\.css\?v=20261220f2cm2/);
});

// ---- §10 · Ampliación: ventana de 3, 6 o 12 meses y año anterior/siguiente (propuesta de Claude aprobada por Codex, 20/12) -----------------------------

/** Las claves de `desde` a `hasta`, ambos incluidos. */
function rango(desde, hasta) {
  const fuera = [];
  for (let [y, m] = desde.split("-").map(Number); `${y}-${String(m).padStart(2, "0")}` <= hasta; m === 12 ? (y += 1, m = 1) : (m += 1)) fuera.push(`${y}-${String(m).padStart(2, "0")}`);
  return fuera;
}

/** Plan sintético de 2026-01 a 2027-12, con dos huecos intercalados (mayo y septiembre de 2026), reales en los meses cerrados y céntimos. */
function plan24(v, { huecos = ["2026-05", "2026-09"] } = {}) {
  const claves = rango("2026-01", "2027-12").filter((k) => !huecos.includes(k));
  v.meses = claves.map((key) => ({ key, label: key }));
  claves.forEach((key, i) => planMes(v, key, { ingreso: 1000 + i * 10.25, gasto: 700 + i * 7.5 }));
  for (const key of claves.filter((k) => k <= "2026-11")) {
    v.incomeActuals[`ing|${key}`] = 1001.13;
    v.expenseActuals[`gas|${key}`] = 698.41;
    v.cerrados.push(key);
  }
  v.lastPlannedSimulation = claves.filter((k) => k >= "2026-12").map((k, i) => filaSim(k, { inicio: 1500 + i * 3, neto: 120.5, salidas: 640, tarde: 20 }));
  v.almacen.set("control-referencia-original:sintetico", JSON.stringify({ esquema: "control-referencia-original/v1", meses: Object.fromEntries(claves.filter((k) => k >= "2027-01")
    .map((k) => [k, { resultado: 300.5, ingresos: 1000, gastos: 699.5, maximo: 2100, minimo: 1300, capturadoEl: "2026-12-01T08:00:00.000Z", origen: "plan guardado (sin borradores ni reales)", disparador: "arranque" }])) }));
  return claves;
}

test("§10 · ventana válida 3, 6 o 12; ausente o inválida (en la URL o pedida), 3; la URL manda solo si lleva el parámetro", () => {
  const v = entorno();
  const M = v.FinanceControlMeses;
  assert.deepEqual([...M.VENTANAS], [3, 6, 12]);
  for (const [valor, esperado] of [[3, 3], [6, 6], [12, 12], ["6", 6], ["12", 12], ["7", 3], ["doce", 3], ["", 3], [null, 3], [undefined, 3], ["6.0", 3], ["-12", 3], [24, 3]]) {
    assert.equal(M.ventanaValida(valor), esperado, String(valor));
  }
  assert.equal(M.ventanaDeHash("#control-cuentas?mes=2027-01&ventana=12", "control-cuentas"), 12);
  assert.equal(M.ventanaDeHash("#control-cuentas?mes=2027-01&ventana=5", "control-cuentas"), 3, "inválida en la URL → 3");
  assert.equal(M.ventanaDeHash("#control-cuentas?ventana=", "control-cuentas"), 3);
  assert.equal(M.ventanaDeHash("#control-cuentas?mes=2027-01", "control-cuentas"), null, "sin parámetro: manda el historial");
  assert.equal(M.ventanaDeHash("#control-cuentas", "control-cuentas"), null);
  assert.equal(M.ventanaDeHash("#plan?desde=control-cuentas&mes=2027-01&ventana=6", "plan"), 6, "al ir a Plan · Mes y volver");
  assert.equal(M.ventanaDeHash("#plan?mes=2027-01&ventana=6", "plan"), null, "en Plan, solo si se viene de Control");
  // Pedida en `html`: inválida pinta tres columnas.
  cruce(v);
  for (const pedida of [0, 5, "x", undefined]) assert.equal(tabla(M.html(ENE, { ventana: pedida })).cabeceras.length, 3, String(pedida));
  assert.match(M.html(ENE, { ventana: 5 }), /data-ventana="3"/);
});

test("§10 · ventanas de 6 y 12 que cruzan el año, terminan en el mes elegido y dejan los huecos en su sitio («Sin datos», sin saltar)", () => {
  const v = entorno();
  plan24(v);
  const M = v.FinanceControlMeses;
  assert.deepEqual([...M.meses(ENE, 6)], ["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", ENE]);
  assert.deepEqual([...M.meses("2027-03", 12)], rango("2026-04", "2027-03"));
  const t6 = tabla(M.html(ENE, { ventana: 6 }));
  assert.deepEqual(t6.cabeceras.map((c) => c.key), ["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", ENE]);
  assert.deepEqual(t6.cabeceras.map((c) => c.sinDatos), [false, true, false, false, false, false]);
  assert.deepEqual(t6.cabeceras.map((c) => c.elegido), [false, false, false, false, false, true], "el elegido, a la derecha");
  assert.match(t6.cabeceras[1].texto, /^septiembre 2026 Sin datos/, "el año en cada cabecera");
  const html12 = M.html("2027-03", { ventana: 12 });
  const t12 = tabla(html12);
  assert.equal(t12.cabeceras.length, 12);
  assert.deepEqual(t12.cabeceras.filter((c) => c.sinDatos).map((c) => c.key), ["2026-05", "2026-09"]);
  assert.match(html12, /<h4 id="controlMesesTitulo" class="control-ref-titulo">Comparar meses · abril 2026 a marzo 2027<\/h4>/);
  assert.match(html12, /De abril 2026 a marzo 2027 · 12 meses: el mes elegido y los once anteriores/, "el intervalo escrito");
  for (const celdas of Object.values(t12.filas)) {
    assert.equal(celdas.length, 12);
    for (const i of [1, 5]) assert.deepEqual([celdas[i].valor, celdas[i].nota], ["—", "sin datos"], "un hueco nunca es 0");
  }
});

test("§10 · un hueco intermedio: la columna siguiente no calcula la variación contra un mes no consecutivo (6 y 12)", () => {
  const v = entorno();
  plan24(v);
  const M = v.FinanceControlMeses;
  for (const ventana of [6, 12]) {
    const t = tabla(M.html(ENE, { ventana }));
    const keys = t.cabeceras.map((c) => c.key);
    const tras = keys.indexOf("2026-10"); // después de septiembre, «Sin datos»
    assert.deepEqual([t.filas["resultado-variacion"][tras].valor, t.filas["resultado-variacion"][tras].nota], ["—", "sin mes anterior con datos"], `${ventana}: octubre no se compara con agosto`);
    const nov = keys.indexOf("2026-11");
    assert.deepEqual([t.filas["resultado-variacion"][nov].valor, t.filas["resultado-variacion"][nov].nota], ["0 €", "real cerrado en los dos meses"], "noviembre sí, frente a octubre (mismo real: 0 €)");
    if (ventana === 12) {
      const jun = keys.indexOf("2026-06");
      assert.equal(t.filas["resultado-variacion"][jun].valor, "—", "junio, tras mayo «Sin datos»");
      assert.equal(t.filas["resultado-variacion"][keys.indexOf("2026-07")].nota, "real cerrado en los dos meses");
    }
  }
  // Y en el modelo: la columna tras el hueco tiene `variacion` sin valor.
  const cols = M.modelo(ENE, 12);
  assert.deepEqual(JSON.parse(JSON.stringify(cols.find((c) => c.key === "2026-10").variacion)), { valor: null, base: "sin-anterior" });
});

test("§10 · paridad al céntimo de CADA columna de 6 y 12 con el bloque de un mes de ese mes", () => {
  const v = entorno();
  plan24(v);
  const M = v.FinanceControlMeses;
  for (const [clave, ventana] of [[ENE, 6], ["2027-03", 12], ["2026-12", 12]]) {
    const t = tabla(M.html(clave, { ventana, detalle: true }));
    t.cabeceras.forEach((col, i) => {
      if (col.sinDatos) return;
      const b = bloque(v.previsionControlMes(col.key));
      for (const [id, celda] of [["resultado-original", b.original.resultado], ["maximo-original", b.original.maximo], ["minimo-original", b.original.minimo],
        ["resultado-vigente", b.vigente.resultado], ["maximo-vigente", b.vigente.maximo], ["minimo-vigente", b.vigente.minimo], ["resultado-real", b.real.resultado],
        ["resultado-desviacion", b.desviacion.resultado], ["maximo-desviacion", b.desviacion.maximo], ["minimo-desviacion", b.desviacion.minimo]]) {
        assert.equal(t.filas[id][i].valor, celda.valor, `${clave}/${ventana} · ${col.key} · ${id}`);
      }
    });
  }
  const t = tabla(M.html("2026-11", { ventana: 6 }));
  assert.equal(t.filas["resultado-real"][5].valor, "+302,72 €", "1.001,13 − 698,41 al céntimo");
});

test("§10 · con 12 meses: solo las filas del resultado; «Ver detalle» (aria-expanded) recupera las 17; con 3 y 6, todas y sin el botón", () => {
  const v = entorno();
  plan24(v);
  const M = v.FinanceControlMeses;
  const ocultos = (html) => [...html.matchAll(/<tbody data-control-meses-grupo="([^"]+)"( hidden)?>/g)].filter(([, , h]) => h).map(([, g]) => g);
  for (const ventana of [3, 6]) {
    const html = M.html(ENE, { ventana });
    assert.deepEqual(ocultos(html), [], `${ventana}: todas las filas`);
    assert.doesNotMatch(html, /data-control-meses-detalle/);
  }
  const plegada = M.html(ENE, { ventana: 12 });
  assert.deepEqual(ocultos(plegada), ["Ingresos", "Gastos", "Saldo máximo", "Saldo mínimo"]);
  assert.match(plegada, /<tbody data-control-meses-grupo="Resultado">[\s\S]*resultado-vigente[\s\S]*resultado-real[\s\S]*resultado-original[\s\S]*resultado-desviacion[\s\S]*resultado-variacion/);
  assert.match(plegada, /<button type="button" class="e19-btn e19-btn-secondary" data-control-meses-detalle aria-expanded="false" aria-controls="controlMesesTabla">Ver detalle<\/button>/);
  assert.equal((plegada.match(/<th scope="row">/g) || []).length, 17, "las 17 siguen en la tabla, ocultas");
  const abierta = M.html(ENE, { ventana: 12, detalle: true });
  assert.deepEqual(ocultos(abierta), []);
  assert.match(abierta, /aria-expanded="true"/);
  // El conmutador: tres botones con aria-pressed, en un grupo con nombre.
  assert.match(plegada, /<div class="control-meses-ventana" role="group" aria-labelledby="controlMesesVentanaTitulo"><span id="controlMesesVentanaTitulo">Meses a comparar<\/span>/);
  assert.deepEqual([...plegada.matchAll(/data-control-meses-ventana="(\d+)" aria-pressed="(\w+)">(\d+) meses/g)].map((m) => m.slice(1)), [["3", "false", "3"], ["6", "false", "6"], ["12", "true", "12"]]);
});

test("§10 · año anterior y siguiente: ±12 desde el mes elegido; sin plan para el destino, desactivado con el motivo escrito", () => {
  const v = entorno();
  plan24(v);
  const M = v.FinanceControlMeses;
  assert.equal(M.mesMasAnios("2027-01", 1), "2028-01");
  assert.equal(M.mesMasAnios("2027-01", -1), "2026-01");
  const plano = (x) => JSON.parse(JSON.stringify(x));
  assert.deepEqual(plano(M.navegacion("2026-06")), { anterior: { destino: "2025-06", existe: false, motivo: "No hay plan para junio 2025" }, siguiente: { destino: "2027-06", existe: true, motivo: "" } });
  assert.deepEqual(plano(M.navegacion("2027-01").siguiente), { destino: "2028-01", existe: false, motivo: "No hay plan para enero 2028" });
  assert.equal(M.navegacion("2027-05").anterior.existe, false, "mayo 2026 es un hueco del plan");
  const html = M.html("2027-01", { ventana: 6 });
  assert.match(html, /data-control-meses-anio="-1" data-destino="2026-01">‹ Año anterior<\/button>/);
  assert.match(html, /data-control-meses-anio="1" data-destino="2028-01" disabled aria-describedby="controlMesesMotivo1">Año siguiente ›<\/button>/);
  assert.match(html, /<small id="controlMesesMotivo1" data-control-meses-motivo="1">No hay plan para enero 2028<\/small>/);
  // Al pasar de año se conserva la ventana (la pide quien pinta) y el mes destino es el elegido.
  const t = tabla(M.html(M.navegacion("2027-01").anterior.destino, { ventana: 6 }));
  assert.deepEqual(t.cabeceras.map((c) => c.key), rango("2025-08", "2026-01"));
  assert.deepEqual(t.cabeceras.map((c) => c.sinDatos), [true, true, true, true, true, false], "antes del plan, «Sin datos»");
});

test("§10 · 6 y 12 meses: ninguna escritura y ningún importe con las cifras ocultas", () => {
  const v = entorno();
  plan24(v);
  const antes = JSON.stringify([...v.almacen.entries()]);
  const htmls = [6, 12].flatMap((ventana) => [v.FinanceControlMeses.html(ENE, { ventana }), v.FinanceControlMeses.html(ENE, { ventana, detalle: true })]);
  v.FinanceControlMeses.navegacion(ENE);
  assert.equal(v.escrituras, 0);
  assert.equal(JSON.stringify([...v.almacen.entries()]), antes);
  for (const html of htmls) {
    assert.doesNotMatch(enmascarar(html), /\d\s?€/);
    for (const [, texto] of html.matchAll(/data-control-meses-valor="[\w-]+">([^<]*)/g)) assert.ok(texto === "—" || /€$/.test(texto), texto);
  }
});

test("§10 · cableado: la ventana en la URL y en history.state (nunca en almacenamiento), también al ir a Plan · Mes y volver", () => {
  const init = extraer(prevision, "previsionControlInit");
  assert.match(init, /\[data-control-meses-ventana\]/);
  assert.match(init, /\[data-control-meses-anio\]/);
  assert.match(init, /\[data-control-meses-detalle\]/);
  assert.match(init, /controlVentana: previsionControlVentana/);
  assert.match(init, /#plan\?desde=control-cuentas&\$\{previsionControlConsulta\(/);
  assert.match(init, /previsionControlVentanaLee\("control-cuentas"\)/);
  assert.match(extraer(prevision, "previsionControlVolverPinta"), /previsionControlVentanaLee\("plan"\)[\s\S]*#control-cuentas\?\$\{previsionControlConsulta\(/);
  assert.match(extraer(prevision, "previsionControlCompararSeguro"), /ventana: previsionControlVentana, detalle: previsionControlDetalle/);
  const ampliacion = [init, extraer(prevision, "previsionControlVentanaLee"), extraer(prevision, "previsionControlCompararAlElegido"), controlMeses].join("\n");
  assert.doesNotMatch(ampliacion, /localStorage|sessionStorage|storageSet|saveWorkbookOverride/, "comparar no escribe");
  assert.match(read("index.html"), /views\/control-meses\.js\?v=20261220cm2(?:-cmp)?"/);
});
