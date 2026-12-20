// F2 · D5a (20/12/2026): matriz de correspondencias de «Control financiero» (#866, #869, #870) con la hoja de referencia del hogar.
// La hoja NO está en el repositorio y no debe subirse: la equivalencia queda pendiente de contrastar por el propietario. Estas pruebas
// fijan el comportamiento ACTUAL de las funciones de Control con datos SINTÉTICOS (ninguna partida, cuenta ni importe del hogar), sin
// tocar motores ni vistas. Documento: docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md. Donde una prueba fija un hueco (cero frente a ausente,
// borrador frente a pagado, cancelado), lo dice su nombre: es comportamiento actual, no criterio aprobado.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const app = read("app.js");
const planV2 = read("views/plan-v2.js");
const prevision = read("views/prevision-v2.js");
const Pulse = require("../canonical-balance-pulse.js");
const Ocurrencias = require("../canonical-ocurrencias.js");
const Contract = require("../canonical-forecast-contract.js");
const UxShell = require("../ux-shell.js");

/** Saca una función declarada (`function nombre(`) del texto de un fichero, contando paréntesis y llaves. */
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

/** Las constantes de formato de importes de app.js, tal cual. */
function constante(nombre) {
  const start = app.indexOf(`const ${nombre} = new Intl.NumberFormat(`);
  assert.ok(start >= 0, `No existe la constante ${nombre}`);
  return app.slice(start, app.indexOf("});", start) + 3);
}

const DE_APP = ["money", "round2", "escapeHtml", "localDateFromIso", "displayShortDate", "formatAmountField", "actualsForKind", "actualKeyForRow",
  "seriesKeyForRow", "displayLabelForRow", "overrideKeyForRow", "seriesOverrideForRow", "visualDraftCellKey", "visualDraftForCell",
  "actualAwareInfo", "cuadroMandosCellValue", "planMesCollect"];
const DE_PLAN_V2 = ["planV2MonthName", "planV2InputValue"];

const MES = { key: "2026-11", label: "nov 2026" };
const MESES = [{ key: "2026-10", label: "oct 2026" }, MES, { key: "2026-12", label: "dic 2026" }];

/**
 * Un entorno con las funciones reales de Control (views/prevision-v2.js) y de Plan · Mes (planMesCollect y lo que la alimenta, de
 * app.js). Solo se simula lo que no es de Control: de dónde salen las secciones del plan y el previsto de cada partida.
 * `secciones`: [{ name, kind, rows: [{ id, label, plan: { "AAAA-MM": n }, variable? }] }].
 */
function entorno({ secciones = [], reales = {}, realesIngreso = {}, overrides = {}, borradores = {}, cuentas = [], acumulado = {}, cerrados = [], corte = "2026-12" } = {}) {
  const sandbox = {
    console, Intl, URLSearchParams,
    document: { readyState: "loading", addEventListener() {}, documentElement: { dataset: {} } },
    localStorage: { getItem: () => null, setItem() {} },
    FinanceUxShell: UxShell,
    FinanceCanonicalOcurrencias: Ocurrencias,
    FinanceCanonicalForecastContract: Contract,
    incomeActuals: realesIngreso,
    expenseActuals: reales,
    seriesOverrides: overrides,
    visualDraftCells: borradores,
    rowLabelOverrides: {},
    planningSectionsForMonth: (kind, month) => secciones.filter((s) => !kind || s.kind === kind)
      .map((s) => ({ name: s.name, kind: s.kind, rows: s.rows.map((r) => ({ ...r, kind: s.kind })) }))
      .map((s) => ({ ...s, rows: s.rows.filter((r) => r.plan[month.key] !== undefined) })),
    plannedValueForRow: (row, month) => Number(row.plan[month.key] || 0),
    plannedValueForVisualRow: (row, month) => Number(row.plan[month.key] || 0),
    cardAccruedForRow: (row, month) => Number(acumulado[`${row.id}|${month.key}`] || 0),
    isVariableOperationalRow: (row) => Boolean(row.variable),
    openMonthCutoffKey: () => corte,
    isClosedMonthKey: (key) => cerrados.includes(key),
    cuadroMandosAllMonths: () => MESES,
    planMesSelectedMonth: () => MES,
    balancePulseAccounts: () => cuentas,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(`${constante("euro")};\n${constante("euroPrecise")};\n${DE_APP.map((n) => extraer(app, n)).join("\n")}\n${DE_PLAN_V2.map((n) => extraer(planV2, n)).join("\n")}`, sandbox);
  vm.runInContext(prevision, sandbox);
  return sandbox;
}

/** Las filas de la matriz pintada: [{ titulo, detalle, plan, registrado }], en orden (cabeceras de grupo y partidas). */
function filas(html) {
  return [...html.matchAll(/<(?:div|summary) class="control-fila"><span>([^<]*)(?:<small>([^<]*)<\/small>)?<\/span><span>([^<]*)<\/span><span>([^<]*)<\/span>/g)]
    .map(([, titulo, detalle, plan, registrado]) => ({ titulo, detalle: detalle || "", plan: plan.replace(/\s/g, " "), registrado: registrado.replace(/\s/g, " ") }));
}

const fijos = (rows) => ({ name: "Gastos fijos sintéticos", kind: "expense", rows });
const ingresos = (rows) => ({ name: "Ingresos sintéticos", kind: "income", rows });

// ------------------------------------------------------------------------------------------------------------------------------------
// Caso pedido por Codex: partida A con plan 100 y registrado 0; partida B con plan y sin registro.
// ------------------------------------------------------------------------------------------------------------------------------------

test("F2 · caso Codex: A (plan 100, registrado 0) dice «0 €»; B (plan 50, sin registro) dice «—»; el grupo, cobertura parcial «1 de 2»", () => {
  const v = entorno({
    secciones: [fijos([{ id: "a", label: "Partida A sintética", plan: { "2026-11": 100 } }, { id: "b", label: "Partida B sintética", plan: { "2026-11": 50 } }])],
    reales: { "a|2026-11": 0 },
  });
  const html = v.previsionControlMes("2026-11");
  const [grupo, a, b] = filas(html);
  assert.deepEqual(grupo, { titulo: "Gastos fijos sintéticos", detalle: "1 de 2 con dato real", plan: "-150 €", registrado: "0 €" });
  assert.deepEqual(a, { titulo: "Partida A sintética", detalle: "", plan: "-100 €", registrado: "0 €" }, "un cero registrado se ve como cero");
  assert.deepEqual(b, { titulo: "Partida B sintética", detalle: "", plan: "-50 €", registrado: "—" }, "sin dato real, guion: nunca el previsto");
  assert.match(html, /El guion indica que falta ese dato\./);
  // Hueco documentado (matriz §4, H1): el grupo compara un plan de 2 partidas (150) con un registrado de 1 (0). La cobertura sale en
  // número de partidas, no en importe, y no hay «pendiente» (50) ni diferencia.
  assert.doesNotMatch(html, /pendiente|diferencia/i);
});

test("F2 · el «0 €» registrado no lleva signo menos aunque el gasto se pinte en negativo (money convierte −0 en 0)", () => {
  const v = entorno({ secciones: [fijos([{ id: "a", label: "Partida A sintética", plan: { "2026-11": 100 } }])], reales: { "a|2026-11": 0 } });
  const [, a] = filas(v.previsionControlMes("2026-11"));
  assert.equal(a.registrado, "0 €");
  assert.doesNotMatch(a.registrado, /^-/);
});

test("F2 · sin ningún dato real en el grupo: cabecera con guion y «0 de 2»; con todos, «2 de 2» y la suma", () => {
  const filasPlan = [{ id: "a", label: "A sintética", plan: { "2026-11": 100 } }, { id: "b", label: "B sintética", plan: { "2026-11": 50 } }];
  const vacio = filas(entorno({ secciones: [fijos(filasPlan)] }).previsionControlMes("2026-11"));
  assert.deepEqual(vacio[0], { titulo: "Gastos fijos sintéticos", detalle: "0 de 2 con dato real", plan: "-150 €", registrado: "—" });
  assert.deepEqual(vacio.slice(1).map((f) => f.registrado), ["—", "—"]);
  const lleno = filas(entorno({ secciones: [fijos(filasPlan)], reales: { "a|2026-11": 90, "b|2026-11": 55.5 } }).previsionControlMes("2026-11"));
  assert.deepEqual(lleno[0], { titulo: "Gastos fijos sintéticos", detalle: "2 de 2 con dato real", plan: "-150 €", registrado: "-145,50 €" });
});

test("F2 · signo: ingresos en positivo y gastos en negativo, en plan y en registrado; un reembolso mayor que el gasto cambia de signo sin aviso", () => {
  const v = entorno({
    secciones: [ingresos([{ id: "n", label: "Ingreso sintético", plan: { "2026-11": 1000 } }]), fijos([{ id: "r", label: "Gasto con reembolso sintético", plan: { "2026-11": 30 } }])],
    realesIngreso: { "n|2026-11": 1000 },
    reales: { "r|2026-11": -20 },
  });
  const [gIng, ing, gGas, gas] = filas(v.previsionControlMes("2026-11"));
  assert.equal(gIng.titulo, "Ingresos sintéticos");
  assert.deepEqual([ing.plan, ing.registrado], ["1.000 €", "1.000 €"]);
  assert.equal(gGas.titulo, "Gastos fijos sintéticos");
  assert.deepEqual([gas.plan, gas.registrado], ["-30 €", "20 €"], "comportamiento actual: el reembolso neto sale positivo en la columna de gastos");
});

test("F2 · los grupos se separan por tipo y sección: una sección de ingresos y otra de gastos con el mismo nombre no se mezclan", () => {
  const v = entorno({
    secciones: [{ name: "Otros sintéticos", kind: "income", rows: [{ id: "x", label: "X", plan: { "2026-11": 10 } }] },
      { name: "Otros sintéticos", kind: "expense", rows: [{ id: "y", label: "Y", plan: { "2026-11": 10 } }] }],
  });
  const grupos = filas(v.previsionControlMes("2026-11")).filter((f) => f.detalle);
  assert.deepEqual(grupos.map((g) => g.plan), ["10 €", "-10 €"]);
});

// ------------------------------------------------------------------------------------------------------------------------------------
// Borradores, cancelados, mes en curso y tarjeta: lo que hoy no se distingue (huecos H2-H5 del documento).
// ------------------------------------------------------------------------------------------------------------------------------------

test("F2 · borrador: «Plan vigente» usa el importe en borrador sin marcarlo; el borrador nunca cuenta como registrado", () => {
  const v = entorno({
    secciones: [fijos([{ id: "a", label: "A sintética", plan: { "2026-11": 100 } }])],
    borradores: { "expense|a|2026-11|planned": { value: 120, oldValue: 100, mode: "planned" } },
  });
  const datos = v.planMesCollect(MES);
  assert.equal(datos.expense[0].plannedDraft, true, "planMesCollect sí sabe que es borrador");
  const html = v.previsionControlMes("2026-11");
  const [, a] = filas(html);
  assert.deepEqual([a.plan, a.registrado], ["-120 €", "—"]);
  assert.doesNotMatch(html.slice(html.indexOf("A sintética")), /borrador/i, "hueco H2: la fila no dice que 120 es un borrador ni enseña los 100 guardados");
});

test("F2 · cancelado sin importe: sale «—», igual que un dato ausente (hueco H3)", () => {
  const v = entorno({
    secciones: [fijos([{ id: "a", label: "A sintética", plan: { "2026-11": 100 } }])],
    overrides: { "expense|a|2026-11": { actualStatus: "cancelled" } },
  });
  const info = v.actualAwareInfo({ id: "a", kind: "expense", plan: { "2026-11": 100 } }, MES);
  assert.equal(info.status, "cancelled");
  assert.equal(info.value, 0, "el motor ya lo cuenta como 0");
  const [grupo, a] = filas(v.previsionControlMes("2026-11"));
  assert.equal(a.registrado, "—");
  assert.equal(grupo.detalle, "0 de 1 con dato real");
});

test("F2 · mes en curso, gasto variable: registrado es lo gastado hasta hoy, sin rótulo «en curso» (hueco H4)", () => {
  const v = entorno({
    secciones: [{ name: "Gastos variables", kind: "expense", rows: [{ id: "v", label: "Variable sintético", plan: { "2026-11": 300 }, variable: true }] }],
    reales: { "v|2026-11": 120 },
    corte: "2026-11",
  });
  const info = v.actualAwareInfo({ id: "v", kind: "expense", variable: true, plan: { "2026-11": 300 } }, MES);
  assert.equal(info.inProgress, true);
  assert.equal(info.value, 300, "el motor cuenta lo mayor entre previsto y gastado");
  const html = v.previsionControlMes("2026-11");
  const [, fila] = filas(html);
  assert.deepEqual([fila.plan, fila.registrado], ["-300 €", "-120 €"]);
  assert.doesNotMatch(html, /en curso/i);
});

test("F2 · compras con tarjeta aún sin cargo (WP-30): Control enseña «—» aunque el motor ya las cuente (hueco H5)", () => {
  const v = entorno({ secciones: [fijos([{ id: "t", label: "Tarjeta sintética", plan: { "2026-11": 50 } }])], acumulado: { "t|2026-11": 80 } });
  const info = v.actualAwareInfo({ id: "t", kind: "expense", plan: { "2026-11": 50 } }, MES);
  assert.deepEqual([info.hasActual, info.value, info.source], [false, 80, "Acumulado con tarjeta"]);
  assert.equal(filas(v.previsionControlMes("2026-11"))[1].registrado, "—");
});

// ------------------------------------------------------------------------------------------------------------------------------------
// Selector de mes, edición y retorno.
// ------------------------------------------------------------------------------------------------------------------------------------

test("F2 · selector: el mes pedido queda elegido y el botón de editar lleva ese mes; sin meses, un aviso", () => {
  const v = entorno({ secciones: [fijos([{ id: "a", label: "A", plan: { "2026-10": 1, "2026-11": 1 } }])], cerrados: ["2026-10"] });
  const html = v.previsionControlMes("2026-10");
  assert.match(html, /<option value="2026-10" selected>octubre 2026<\/option>/);
  assert.match(html, /data-control-editar="2026-10">Revisar partidas en Plan · Mes<\/button>/);
  assert.doesNotMatch(html, /cerrado/, "hueco H6: a diferencia de Plan · Mes, el selector de Control no marca los meses cerrados (candado)");
  v.cuadroMandosAllMonths = () => [];
  v.planMesSelectedMonth = () => null;
  assert.equal(v.previsionControlMes("2026-11"), "<p>Aún no hay meses en el plan.</p>");
});

test("F2 · un mes que no existe cae en el mes elegido en Plan · Mes (no en el pedido)", () => {
  const v = entorno({ secciones: [fijos([{ id: "a", label: "A", plan: { "2026-11": 1 } }])] });
  assert.match(v.previsionControlMes("2030-01"), /<option value="2026-11" selected>/);
});

test("F2 · edición y retorno (lectura del código): editar abre Plan · Mes en el mes de Control; el mes elegido se recuerda hasta recargar", () => {
  const init = prevision.slice(prevision.indexOf("function previsionControlInit("), prevision.indexOf("function previsionV2Init("));
  assert.match(init, /setPlanTab\("mes"\);\s*planV2GoToMonth\(editar\.dataset\.controlEditar\);/, "abre el editor nativo en el mes elegido");
  assert.match(init, /previsionControlClave = event\.target\.value;/, "el mes elegido se guarda en memoria");
  assert.match(init, /new MutationObserver\(pintar\)\.observe\(vista, \{ attributes: true, attributeFilter: \["hidden"\] \}\);/, "al volver, se repinta con lo editado");
  assert.match(prevision, /let previsionControlClave = "";/, "hueco H7: solo en memoria, se pierde al recargar");
  assert.doesNotMatch(prevision, /data-control-volver/, "hueco H7: Plan · Mes no ofrece «Volver a Control»; se vuelve con Atrás o la navegación");
  // El candado (P-8b) vive en Plan · Mes: Control no edita ningún importe, solo lleva al editor que lo aplica.
  const cuentas = prevision.slice(prevision.indexOf("function previsionControlMes("), prevision.indexOf("function previsionV2Html("));
  assert.doesNotMatch(cuentas, /<input/);
});

// ------------------------------------------------------------------------------------------------------------------------------------
// Saldos por cuenta: valor, origen y fecha (canonical-balance-pulse.js y previsionControlCuentas).
// ------------------------------------------------------------------------------------------------------------------------------------

const cuenta = (id, label, known) => ({ id, label, known, planDelta: null });
const vacioOcurrencias = { items: [], dias: 30 };

test("F2 · saldos: valor, origen y fecha por cuenta; con fechas distintas, aviso y ninguna suma", () => {
  const v = entorno({
    cuentas: [cuenta("c1", "Cuenta sintética 1", { value: 1234.5, date: "2026-11-30", source: "extracto" }),
      cuenta("c2", "Cuenta sintética 2", { value: 0, date: "2026-11-28", source: "declarado" })],
  });
  const html = v.previsionControlCuentas(vacioOcurrencias, "2026-12-01");
  assert.match(html, /<dt>Cuenta sintética 1<\/dt><dd>1\.234,50 €\s*<small>Extracto · 30 nov<\/small>/);
  assert.match(html, /<dt>Cuenta sintética 2<\/dt><dd>0,00 €\s*<small>Saldo declarado · 28 nov<\/small>/, "un saldo 0 es cero, no «Sin saldo»");
  assert.match(html, /Las cuentas tienen fechas distintas\. Actualiza los saldos para compararlos\./);
  assert.doesNotMatch(html, /Total|1\.234,50 € \+/, "no suma saldos de días distintos");
});

test("F2 · saldos: sin valor, «Sin saldo» y la acción; misma fecha, sin aviso", () => {
  const v = entorno({
    cuentas: [cuenta("c1", "Cuenta sintética 1", { value: null, date: "", source: "ninguno" }),
      cuenta("c2", "Cuenta sintética 2", { value: 10, date: "2026-11-30", source: "declarado" })],
  });
  const html = v.previsionControlCuentas(vacioOcurrencias, "2026-12-01");
  assert.match(html, /<dd>Sin saldo\s*<small>Actualiza el saldo o importa un extracto<\/small>/);
  assert.doesNotMatch(html, /fechas distintas/, "una cuenta sin fecha no cuenta para el aviso");
});

test("F2 · origen: el extracto más reciente gana al declarado; a igual fecha, el declarado (canonical-balance-pulse)", () => {
  const extracto = { value: 200, date: "2026-11-30" };
  assert.deepEqual(Pulse.knownBalance({ declared: { value: 150, date: "2026-11-20" }, statement: extracto }), { value: 200, date: "2026-11-30", source: "extracto" });
  assert.deepEqual(Pulse.knownBalance({ declared: { value: 150, date: "2026-11-30" }, statement: extracto }), { value: 150, date: "2026-11-30", source: "declarado" });
});

test("F2 · hueco H8: un saldo sin fecha (modo «Auto por fecha») se rotula «Saldo declarado» y la fecha sale vacía", () => {
  const known = Pulse.knownBalance({ declared: { value: 500, date: "" }, statement: null });
  assert.deepEqual(known, { value: 500, date: "", source: "declarado" });
  const v = entorno({ cuentas: [cuenta("c1", "Cuenta sintética 1", known)] });
  assert.match(v.previsionControlCuentas(vacioOcurrencias, "2026-12-01"), /<small>Saldo declarado · <\/small>/);
});

test("F2 · hueco H9: knownBalance convierte un declarado null en 0 (Number(null) es finito): ausente pasa a cero", () => {
  assert.deepEqual(Pulse.knownBalance({ declared: { value: null, date: "2026-11-30" }, statement: null }), { value: 0, date: "2026-11-30", source: "declarado" });
  assert.deepEqual(Pulse.knownBalance({ declared: { value: undefined, date: "2026-11-30" }, statement: null }), { value: null, date: "", source: "ninguno" });
});

// ------------------------------------------------------------------------------------------------------------------------------------
// Próximos movimientos del plan (canonical-ocurrencias.js sobre el motor diario).
// ------------------------------------------------------------------------------------------------------------------------------------

test("F2 · próximos movimientos: hasta cinco, con signo, certeza y la ventana de la Agenda; sin traspasos ni importes < 0,50", () => {
  const ev = (kind, label, amount, confidence = "declared") => ({ kind, label, amount, confidence });
  const fila = (date, events) => ({ date, total: 1000, events, points: [{ total: 1000 }, ...events.map(() => ({ total: 1000 }))] });
  const rows = [
    fila("2026-12-02", [ev("income", "Cobro sintético", 500), ev("transfer", "Traspaso sintético", 100), ev("expense", "Céntimos", 0.2)]),
    fila("2026-12-03", [ev("expense", "Pago sintético 1", 40, "estimated")]),
    fila("2026-12-04", [ev("expense", "Pago sintético 2", 41), ev("expense", "Pago sintético 3", 42)]),
    fila("2026-12-05", [ev("expense", "Pago sintético 4", 43), ev("expense", "Pago sintético 5", 44)]),
  ];
  const datos = Ocurrencias.build(rows, { today: "2026-12-01", dias: 30 });
  assert.equal(datos.items.length, 6);
  const v = entorno();
  const html = v.previsionControlCuentas(datos, "2026-12-01");
  const lista = html.slice(html.indexOf("<ul>"), html.indexOf("</ul>"));
  assert.equal((lista.match(/<li>/g) || []).length, 5);
  assert.match(lista, /Cobro sintético<small>Día conocido<\/small><\/span>\s*<strong>\+500\s€<\/strong>/);
  assert.match(lista, /Pago sintético 1<small>Día estimado<\/small><\/span>\s*<strong>−40\s€<\/strong>/);
  assert.doesNotMatch(lista, /Traspaso|Céntimos|Pago sintético 5/);
  assert.match(html, /en los próximos 30 días/);
  assert.match(v.previsionControlCuentas(vacioOcurrencias, "2026-12-01"), /<p>Sin cobros ni pagos con fecha en este periodo\.<\/p>/);
});

test("F2 · acciones de Control: saldos, extracto, movimientos y Previsión/Agenda llevan a los flujos que ya gobiernan cada dato", () => {
  const html = entorno().previsionControlCuentas(vacioOcurrencias, "2026-12-01");
  assert.match(html, /data-prevision-v2-nav="registrar" data-control-saldos>Actualizar saldos</);
  assert.match(html, /data-prevision-v2-nav="datos-importar">Importar extracto</);
  assert.match(html, /data-prevision-v2-nav="movements">Ver movimientos reales</);
  assert.match(html, /data-control-agenda>Ver la previsión</, "sin ?agenda=1, «Ver la previsión»");
});
