// F2 · referencia original congelada en Control (decisión del propietario del 20/12/2026, transmitida por Codex):
// «El presupuesto original queda congelado por mes para resultado, saldo máximo y saldo mínimo. […] Si falta el original, indica «Sin
// referencia» y deja la desviación sin calcular. Evita reconstruirlo desde el plan actual.» Documento: docs/rediseno/F2_CONTROL_REFERENCIA_ORIGINAL.md.
// Datos SINTÉTICOS: ninguna partida, cuenta ni importe del hogar. Cargan las funciones reales de Control (views/prevision-v2.js), de
// Plan · Mes (planMesCollect y lo que la alimenta) y `previsionMetric` (app.js); solo se simulan las secciones del plan, el previsto de
// cada partida, la simulación mensual solo con el plan (`lastPlannedSimulation`) y el almacenamiento del navegador.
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

// Los meses se cuentan desde hoy (la captura usa el reloj real): ANTERIOR (cerrado), ACTUAL (en curso), F1 y F2 (futuros).
const mesDesde = (desplazamiento) => {
  const d = new Date();
  const m = new Date(d.getFullYear(), d.getMonth() + desplazamiento, 1);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
};
const [ANTERIOR, ACTUAL, F1, F2] = [-1, 0, 1, 2].map(mesDesde);
const MESES = [ANTERIOR, ACTUAL, F1, F2].map((key) => ({ key, label: key }));
const mesObj = (key) => MESES.find((m) => m.key === key);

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
    openMonthCutoffKey: () => ACTUAL,
    isClosedMonthKey: (key) => sandbox.cerrados.includes(key),
    isSignedClosedMonthKey: () => false,
    cuadroMandosAllMonths: () => MESES,
    planMesSelectedMonth: () => mesObj(ACTUAL),
    storageKey: (name) => `${name}:sintetico`,
    storageGet: (k, fallback = "") => (almacen.has(k) ? almacen.get(k) : fallback),
    storageSet: (k, v) => almacen.set(k, String(v)),
  };
  sandbox.globalThis = sandbox;
  sandbox.almacen = almacen;
  vm.createContext(sandbox);
  vm.runInContext(`${constante("euro")};\n${constante("euroPrecise")};\n${DE_APP.map((n) => extraer(app, n)).join("\n")}\n${DE_PLAN_V2.map((n) => extraer(planV2, n)).join("\n")}`, sandbox);
  vm.runInContext(prevision, sandbox);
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

/** Lo que pinta el bloque: { original: { resultado, maximo, minimo }, vigente, real, desviacion } con el texto de cada cifra y su nota. */
function bloque(html) {
  const salida = {};
  for (const [, id, cuerpo] of html.matchAll(/data-control-ref="(\w+)"[\s\S]*?<dl>([\s\S]*?)<\/dl>/g)) {
    salida[id] = {};
    for (const [, k, valor, nota] of cuerpo.matchAll(/data-control-ref-valor="(\w+)">([^<]*)(?:<small>([^<]*)<\/small>)?/g)) salida[id][k] = { valor: valor.replace(/\s/g, " "), nota: nota || "" };
  }
  return salida;
}

const leer = (v) => JSON.parse(v.almacen.get("control-referencia-original:sintetico") || "{}");

test("F2 · referencia: se captura una vez por mes, solo para meses posteriores al de hoy, con resultado, máximo, mínimo, fecha y origen", () => {
  const v = entorno();
  [ANTERIOR, ACTUAL, F1, F2].forEach((m) => planMes(v, m, { ingreso: 1000, gasto: 750 }));
  v.lastPlannedSimulation = [ACTUAL, F1, F2].map((m) => filaSim(m, { inicio: 2000, neto: 250, salidas: 750, tarde: 150 }));
  const anadidos = v.previsionControlReferenciaCaptura("arranque");
  assert.deepEqual([...anadidos], [F1, F2], "ni el mes en curso ni uno pasado: solo los futuros");
  const guardado = leer(v);
  assert.equal(guardado.esquema, "control-referencia-original/v1");
  assert.deepEqual(Object.keys(guardado.meses).sort(), [F1, F2]);
  const ref = guardado.meses[F1];
  assert.deepEqual([ref.resultado, ref.ingresos, ref.gastos, ref.maximo, ref.minimo], [250, 1000, 750, 2250, 1400]);
  assert.match(ref.capturadoEl, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(ref.origen, "plan guardado (sin borradores ni reales)");
  assert.equal(ref.disparador, "arranque");
  assert.deepEqual([...v.previsionControlReferenciaCaptura("control")], [], "la segunda vez no añade nada");
});

test("F2 · referencia: no se sobrescribe al editar el plan, registrar reales ni recalcular, y sobrevive a «recargar» (otro entorno, mismo almacén)", () => {
  const v = entorno();
  planMes(v, F1, { ingreso: 1000, gasto: 750 });
  v.lastPlannedSimulation = [filaSim(F1, { inicio: 2000, neto: 250, salidas: 750, tarde: 150 })];
  v.previsionControlReferenciaCaptura("arranque");
  const antes = v.almacen.get("control-referencia-original:sintetico");
  planMes(v, F1, { ingreso: 1000, gasto: 900 }); // editar el plan
  v.expenseActuals[`gas|${F1}`] = 700; // registrar un movimiento como real
  v.lastPlannedSimulation = [filaSim(F1, { inicio: 1500, neto: 100, salidas: 900, tarde: 0 })]; // recalcular (meses anteriores cambiados)
  v.previsionControlReferenciaCaptura("control");
  assert.equal(v.almacen.get("control-referencia-original:sintetico"), antes, "el almacén no cambia ni un carácter");
  const otro = entorno();
  otro.almacen.set("control-referencia-original:sintetico", antes);
  otro.previsionControlReferenciaCaptura("arranque");
  assert.equal(otro.almacen.get("control-referencia-original:sintetico"), antes);
  assert.deepEqual(otro.previsionControlReferenciaCargar().meses[F1].resultado, 250);
});

test("F2 · referencia: la función pura nunca toca un mes con referencia ni captura el mes en curso, uno pasado o un candidato incompleto", () => {
  const v = entorno();
  const store = { meses: { [F1]: { resultado: 250, maximo: 2250, minimo: 1400, capturadoEl: "x" } } };
  const candidatos = [
    { mes: F1, resultado: 1, maximo: 1, minimo: 1 },
    { mes: ACTUAL, resultado: 1, maximo: 1, minimo: 1 },
    { mes: ANTERIOR, resultado: 1, maximo: 1, minimo: 1 },
    { mes: F2, resultado: 5, maximo: null, minimo: 1 },
  ];
  const { store: nuevo, anadidos } = v.previsionControlReferenciaAnade(store, candidatos, { mesActual: ACTUAL, ahora: "t", disparador: "prueba" });
  assert.deepEqual([...anadidos], []);
  assert.deepEqual(JSON.parse(JSON.stringify(nuevo.meses)), JSON.parse(JSON.stringify(store.meses)));
});

test("F2 · «Sin referencia»: un mes pasado o en curso sin original no se reconstruye desde el plan actual y la desviación queda «—»", () => {
  const v = entorno();
  planMes(v, ACTUAL, { ingreso: 1000, gasto: 750 });
  v.lastPlannedSimulation = [filaSim(ACTUAL, { inicio: 2000, neto: 250, salidas: 750 })];
  v.previsionControlReferenciaCaptura("control");
  assert.equal(leer(v).meses?.[ACTUAL], undefined, "el mes en curso no se congela con el plan de hoy");
  const html = v.previsionControlMes(ACTUAL);
  const b = bloque(html);
  assert.deepEqual(Object.values(b.original).map((c) => [c.valor, c.nota]), [["—", "Sin referencia"], ["—", "Sin referencia"], ["—", "Sin referencia"]]);
  assert.deepEqual(Object.values(b.desviacion).map((c) => [c.valor, c.nota]), [["—", "sin referencia"], ["—", "sin referencia"], ["—", "sin referencia"]]);
  assert.match(html, /Sin referencia: este mes no se congeló antes de empezar/);
  assert.equal(b.vigente.resultado.valor, "+250 €", "la previsión vigente sí se enseña");
});

test("F2 · ACEPTACIÓN: original +250, revisado +180, real cerrado +200 → desviación −50; los dos extremos originales intactos tras editar, registrar y recalcular", () => {
  const v = entorno();
  // 1) Antes de empezar el mes: plan 1.000 − 750 = +250; la simulación da máximo 2.250 y mínimo 1.400. Se congela al arrancar.
  planMes(v, F1, { ingreso: 1000, gasto: 750 });
  v.lastPlannedSimulation = [filaSim(F1, { inicio: 2000, neto: 250, salidas: 750, tarde: 150 })];
  v.previsionControlReferenciaCaptura("arranque");
  // 2) Revisión del plan: gasto 820 → +180; se recalcula y cambian el inicio y los extremos vigentes.
  planMes(v, F1, { ingreso: 1000, gasto: 820 });
  v.lastPlannedSimulation = [filaSim(F1, { inicio: 1900, neto: 180, salidas: 820, tarde: 100 })];
  v.previsionControlReferenciaCaptura("control");
  // 3) Se registran los reales (1.000 y 800 → +200) y el mes se cierra con todas sus partidas con dato real.
  v.incomeActuals[`ing|${F1}`] = 1000;
  v.expenseActuals[`gas|${F1}`] = 800;
  v.cerrados.push(F1);
  v.previsionControlReferenciaCaptura("control");
  const b = bloque(v.previsionControlMes(F1));
  assert.deepEqual([b.original.resultado.valor, b.original.maximo.valor, b.original.minimo.valor], ["+250 €", "+2.250 €", "+1.400 €"], "original congelado, extremos intactos");
  assert.deepEqual([b.vigente.resultado.valor, b.vigente.maximo.valor, b.vigente.minimo.valor], ["+180 €", "+2.080 €", "+1.180 €"], "previsión vigente revisada");
  assert.equal(b.real.resultado.valor, "+200 €");
  assert.equal(b.desviacion.resultado.valor, "-50 €", "real cerrado − original = 200 − 250");
  assert.equal(b.desviacion.resultado.nota, "real − original");
  assert.deepEqual([b.desviacion.maximo.valor, b.desviacion.maximo.nota], ["-170 €", "previsión vigente − original"], "sin saldo diario real: el extremo se compara con la previsión vigente");
  assert.deepEqual([b.desviacion.minimo.valor, b.desviacion.minimo.nota], ["-220 €", "previsión vigente − original"]);
  const ref = leer(v).meses[F1];
  assert.deepEqual([ref.resultado, ref.maximo, ref.minimo], [250, 2250, 1400], "el almacén sigue con el original");
});

test("F2 · sin real cerrado (mes abierto o registro incompleto) la desviación usa la previsión vigente y lo dice; el real parcial no se toma como resultado", () => {
  const v = entorno();
  planMes(v, F1, { ingreso: 1000, gasto: 750 });
  v.lastPlannedSimulation = [filaSim(F1, { inicio: 2000, neto: 250, salidas: 750 })];
  v.previsionControlReferenciaCaptura("arranque");
  planMes(v, F1, { ingreso: 1000, gasto: 820 });
  v.expenseActuals[`gas|${F1}`] = 800; // solo el gasto: 1 de 2 partidas
  v.cerrados.push(F1);
  const html = v.previsionControlMes(F1);
  const b = bloque(html);
  assert.deepEqual([b.desviacion.resultado.valor, b.desviacion.resultado.nota], ["-70 €", "previsión vigente − original"]);
  assert.deepEqual([b.real.resultado.valor, b.real.resultado.nota], ["-800 €", "parcial: no es el resultado del mes"]);
  assert.match(html, /1 de 2 partidas con dato real · mes cerrado con registro incompleto/);
});

test("F2 · la desviación pura: sin original, sin calcular; con real cerrado, real; si no, vigente; sin nada, sin dato", () => {
  const v = entorno();
  const o = { resultado: 250, maximo: 2250, minimo: 1400 };
  const plano = (x) => JSON.parse(JSON.stringify(x));
  assert.deepEqual(plano(v.previsionControlReferenciaDesviacion(null, { resultado: 1 }, null).resultado), { valor: null, base: "sin-referencia" });
  assert.deepEqual(plano(v.previsionControlReferenciaDesviacion(o, { resultado: 180 }, { cerrado: true, resultado: 200 }).resultado), { valor: -50, base: "real" });
  assert.deepEqual(plano(v.previsionControlReferenciaDesviacion(o, { resultado: 180 }, { cerrado: false, resultado: 200 }).resultado), { valor: -70, base: "vigente" });
  assert.deepEqual(plano(v.previsionControlReferenciaDesviacion(o, { maximo: null }, { cerrado: true, maximo: null }).maximo), { valor: null, base: "sin-dato" });
});

test("F2 · el almacén va en la copia y en la nube (BACKUP_LOCAL_STORES) y Control lo captura al arrancar y al pintarse", () => {
  assert.match(read("app.js"), /^\s*"control-referencia-original", \/\/ F2/m);
  assert.match(prevision, /const CONTROL_REFERENCIA_STORE = "control-referencia-original";/);
  assert.match(extraer(prevision, "previsionV2Init"), /previsionControlReferenciaAlArrancar\(\)/);
  assert.match(extraer(prevision, "previsionControlInit"), /previsionControlReferenciaCaptura\("control"\)/);
  // Con la sesión a medio cargar no se congela nada (la nube puede traer otro plan).
  const v = entorno();
  planMes(v, F1, { ingreso: 1000, gasto: 750 });
  v.lastPlannedSimulation = [filaSim(F1, { inicio: 2000, neto: 250, salidas: 750 })];
  vm.runInContext("var remoteUser = { id: 'u' }; var remoteLoadedUserId = null; var remoteLoadPromise = null;", v);
  assert.equal(v.previsionControlReferenciaCaptura("arranque"), null);
  assert.equal(v.almacen.has("control-referencia-original:sintetico"), false);
  vm.runInContext("remoteLoadedUserId = 'u';", v);
  assert.deepEqual([...v.previsionControlReferenciaCaptura("arranque")], [F1]);
});

test("F2 · real cerrado: un mes cerrado sin todos los datos reales dice qué partidas lo impiden, por su nombre, y marca la cancelada sin importe (H3)", () => {
  const v = entorno();
  planMes(v, F1, { ingreso: 1000, gasto: 750 });
  v.lastPlannedSimulation = [filaSim(F1, { inicio: 2000, neto: 250, salidas: 750 })];
  v.previsionControlReferenciaCaptura("arranque");
  v.incomeActuals[`ing|${F1}`] = 1000; // el ingreso tiene real; el gasto está cancelado sin importe
  v.seriesOverrides[`expense|gas|${F1}`] = { actualStatus: "cancelled" };
  v.cerrados.push(F1);
  const html = v.previsionControlMes(F1);
  assert.match(html, /data-control-ref-faltan>No es real cerrado: falta el dato real de Partida gas sintética \(cancelada sin importe\)\./);
  assert.match(html, /Una partida cancelada sin importe cuenta como sin dato hasta que se decida cómo tratarla \(H3\)\./);
  assert.equal(bloque(html).desviacion.resultado.nota, "previsión vigente − original", "sin real cerrado, la desviación sigue con la vigente");
  // Con todas las partidas con dato real el aviso desaparece y es real cerrado; con el mes abierto, tampoco se avisa.
  delete v.seriesOverrides[`expense|gas|${F1}`];
  v.expenseActuals[`gas|${F1}`] = 800;
  assert.doesNotMatch(v.previsionControlMes(F1), /data-control-ref-faltan/);
  assert.match(v.previsionControlMes(F1), /2 de 2 partidas con dato real · real cerrado/);
  v.cerrados.length = 0;
  delete v.expenseActuals[`gas|${F1}`];
  assert.doesNotMatch(v.previsionControlMes(F1), /data-control-ref-faltan/, "un mes sin cerrar no se explica como «no es real cerrado»");
});

test("F2 · real cerrado: con muchas partidas sin dato real se nombran seis y se dice cuántas más", () => {
  const v = entorno();
  const seccion = { name: "Gastos sintéticos", kind: "expense", rows: [] };
  for (let i = 1; i <= 8; i += 1) seccion.rows.push({ id: `g${i}`, label: `Gasto ${i} sintético`, plan: { [F1]: 10 } });
  v.secciones.push(seccion);
  v.cerrados.push(F1);
  const html = v.previsionControlMes(F1);
  assert.match(html, /falta el dato real de Gasto 1 sintético, Gasto 2 sintético, Gasto 3 sintético, Gasto 4 sintético, Gasto 5 sintético, Gasto 6 sintético y 2 más\./);
});

test("F2 · extremos: el original y la vigente se rotulan «simulado»; el real dice «real: no disponible» en texto, no solo con «—»", () => {
  const v = entorno();
  planMes(v, F1, { ingreso: 1000, gasto: 750 });
  v.lastPlannedSimulation = [filaSim(F1, { inicio: 2000, neto: 250, salidas: 750 })];
  v.previsionControlReferenciaCaptura("arranque");
  const b = bloque(v.previsionControlMes(F1));
  for (const k of ["maximo", "minimo"]) {
    assert.equal(b.original[k].nota, "simulado");
    assert.equal(b.vigente[k].nota, "simulado");
    assert.deepEqual([b.real[k].valor, b.real[k].nota], ["—", "real: no disponible · la app no guarda el saldo diario real"]);
  }
  assert.equal(b.original.resultado.nota, "", "el resultado original no es una simulación del saldo: sin rótulo");
  v.lastPlannedSimulation = []; // el mes sale de la simulación
  assert.equal(bloque(v.previsionControlMes(F1)).vigente.maximo.nota, "fuera de la simulación");
});
