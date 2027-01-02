// «Comparar meses › Por partidas» en Control financiero (20/12/2026; views/control-meses-partidas.js; docs/CONTROL_MESES_PARTIDAS.md). Contrato propuesto
// por Claude en #854 y aprobado por Codex: Totales por defecto, grupos plegados con su subtotal, identidad estable de la partida (renombrada, homónima,
// cambio de grupo sin duplicar ni mover su histórico), ausencia ≠ cero, cobertura parcial, borradores excluidos, sin recortar filas, sin media ni
// acumulado, y paridad al céntimo de subtotales y totales con el plan guardado y con «Totales». Datos SINTÉTICOS: ninguna partida, cuenta ni importe del
// hogar. Cargan las funciones reales de Control (views/prevision-v2.js), de Plan · Mes (planMesCollect y lo que la alimenta) y de «Comparar meses»;
// solo se simulan las secciones del plan, el previsto de cada partida y el almacenamiento del navegador.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const { codigoApp } = require("./helpers/codigo-app.cjs");
const app = codigoApp();
const planV2 = read("views/plan-v2.js");
const prevision = read("views/prevision-v2.js");
const controlMeses = read("views/control-meses.js");
const partidasJs = read("views/control-meses-partidas.js");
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

const [NOV, DIC, ENE] = ["2026-11", "2026-12", "2027-01"];

/**
 * Plan sintético: `secciones` = [{ name, kind, rows: [{ id, plan: { mes: importe }, labels: { mes: nombre } | label, seccion?: { mes: otra } }] }]. Una fila
 * está en un mes si su `plan` tiene ese mes; su nombre de ese mes es `labels[mes]` (o `label`); `mover[mes]` la pone en otra sección ese mes.
 */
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
    planningSectionsForMonth: (kind, month) => {
      const fuera = [];
      for (const s of sandbox.secciones.filter((x) => !kind || x.kind === kind)) {
        if (!fuera.some((f) => f.name === s.name && f.kind === s.kind)) fuera.push({ name: s.name, kind: s.kind, rows: [] });
      }
      for (const s of sandbox.secciones.filter((x) => !kind || x.kind === kind)) {
        for (const r of s.rows) {
          if (r.plan[month.key] === undefined) continue;
          const destino = r.mover?.[month.key] || s.name;
          let sec = fuera.find((f) => f.name === destino && f.kind === s.kind);
          if (!sec) { sec = { name: destino, kind: s.kind, rows: [] }; fuera.push(sec); }
          sec.rows.push({ id: r.id, kind: s.kind, label: r.labels?.[month.key] || r.label, plan: r.plan });
        }
      }
      return fuera.filter((s) => s.rows.length);
    },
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
  sandbox.meses = [NOV, DIC, ENE].map((key) => ({ key, label: key }));
  sandbox.escrituras = 0;
  sandbox.globalThis = sandbox;
  sandbox.almacen = almacen;
  vm.createContext(sandbox);
  vm.runInContext(`${constante("euro")};\n${constante("euroPrecise")};\n${DE_APP.map((n) => extraer(app, n)).join("\n")}\n${DE_PLAN_V2.map((n) => extraer(planV2, n)).join("\n")}`, sandbox);
  vm.runInContext(prevision, sandbox);
  vm.runInContext(controlMeses, sandbox);
  vm.runInContext(partidasJs, sandbox);
  const set = sandbox.storageSet;
  sandbox.storageSet = (k, val) => { sandbox.escrituras += 1; set(k, val); };
  const ls = sandbox.localStorage.setItem;
  sandbox.localStorage.setItem = (k, val) => { sandbox.escrituras += 1; ls(k, val); };
  return sandbox;
}

/**
 * Escenario: dos secciones de ingresos y dos de gastos, con céntimos que no suman redondo; una partida renombrada, dos homónimas, una que cambia de
 * grupo, una ausente en un mes y otra con 0 guardado; reales parciales; noviembre y diciembre cerrados.
 */
function escenario(v) {
  v.secciones.push(
    { name: "Nómina sintética", kind: "income", rows: [
      { id: "ing-a", label: "Ingreso A sintético", plan: { [NOV]: 1000.1, [DIC]: 1000.2, [ENE]: 1000.3 } },
    ] },
    { name: "Extras sintéticos", kind: "income", rows: [
      { id: "ing-b", label: "Extra sintético", plan: { [DIC]: 33.33, [ENE]: 0 } }, // ausente en noviembre; 0 guardado en enero
    ] },
    { name: "Fijos sintéticos", kind: "expense", rows: [
      { id: "g-ren", labels: { [NOV]: "Nombre viejo sintético", [DIC]: "Nombre viejo sintético", [ENE]: "Nombre nuevo sintético" }, plan: { [NOV]: 50.55, [DIC]: 50.55, [ENE]: 51.05 } },
      { id: "g-hom1", label: "Homónima sintética", plan: { [NOV]: 10.1, [DIC]: 10.2, [ENE]: 10.3 } },
      { id: "g-hom2", label: "homónima sintética", plan: { [NOV]: 20.01, [DIC]: 20.02, [ENE]: 20.03 } },
      { id: "g-mov", label: "Se mueve sintética", plan: { [NOV]: 7.77, [DIC]: 8.88, [ENE]: 9.99 }, mover: { [ENE]: "Variables sintéticos" } },
    ] },
    { name: "Variables sintéticos", kind: "expense", rows: [
      { id: "g-var", label: "Variable sintética", plan: { [NOV]: 0.1, [DIC]: 0.2, [ENE]: 0.3 } },
    ] },
  );
  v.incomeActuals[`ing-a|${NOV}`] = 1000.1;
  v.expenseActuals[`g-ren|${NOV}`] = 49.99;
  v.expenseActuals[`g-hom1|${NOV}`] = 11;
  v.expenseActuals[`g-hom2|${NOV}`] = 20.01;
  v.expenseActuals[`g-mov|${NOV}`] = 7.5;
  v.expenseActuals[`g-var|${NOV}`] = 0.1;
  v.expenseActuals[`g-ren|${DIC}`] = 50.55; // diciembre: solo una de las fijas → parcial
  v.cerrados.push(NOV, DIC);
}

const P = (v) => v.FinanceControlMesesPartidas;
const modelo = (v, clave = ENE, n = 3) => P(v).modelo(clave, [...v.FinanceControlMeses.meses(clave, n)]);
const plano = (x) => JSON.parse(JSON.stringify(x));
const texto = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
/** Una celda de la tabla: { vigente, real, notas, estado } por `data-control-partidas-valor`. */
function celdaDe(html, atributo) {
  const esc = atributo.replace(/[|#.*+?^${}()[\]\\]/g, "\\$&");
  const m = html.match(new RegExp(`<td data-control-partidas-valor="${esc}"(?: data-estado="([\\w-]+)")?>([\\s\\S]*?)</td>`));
  assert.ok(m, `sin celda ${atributo}`);
  const cuerpo = m[2];
  const vig = cuerpo.match(/data-vigente><span class="control-partidas-et">Vigente<\/span> <span>([^<]*)<\/span>/);
  const real = cuerpo.match(/data-real><span class="control-partidas-et">Real<\/span> <span>([^<]*)<\/span>/);
  return { estado: m[1] || "", vigente: vig ? vig[1].replace(/\s/g, " ") : null, real: real ? real[1].replace(/\s/g, " ") : null,
    notas: [...cuerpo.matchAll(/<small[^>]*>([^<]*)<\/small>/g)].map((x) => x[1]), guion: /<span aria-hidden="true">—<\/span>/.test(cuerpo) };
}

test("Por partidas: paridad al céntimo de subtotales y totales con el plan guardado, con el real de Control y con «Totales»", () => {
  const v = entorno();
  escenario(v);
  const m = modelo(v);
  for (const mes of v.meses) {
    const guardado = v.previsionControlPlanGuardado(mes);
    const real = v.previsionControlReal(mes);
    for (const [kind, campo] of [["income", "ingresos"], ["expense", "gastos"]]) {
      const subs = m.grupos.filter((g) => g.kind === kind && g.porMes[mes.key]).map((g) => g.porMes[mes.key]);
      const centimos = subs.reduce((a, s) => a + Math.round(s.vigente * 100), 0);
      assert.equal(centimos, Math.round(guardado[campo] * 100), `${mes.key} ${kind}: subtotales = plan guardado al céntimo`);
      const total = m.totales.find((t) => t.kind === kind).porMes[mes.key];
      assert.equal(total.vigente, guardado[campo]);
      assert.equal(total.real, real[campo].suma, `${mes.key} ${kind}: real = previsionControlReal`);
      assert.equal(total.conDato, real[campo].conDato);
      assert.equal(total.total, real[campo].total);
      // Cada subtotal es la suma de las partidas de ESE mes en ese grupo (la del seguimiento mensual sin borradores).
      for (const g of m.grupos.filter((x) => x.kind === kind && x.porMes[mes.key])) {
        const lineas = v.planMesCollect(mes)[kind].filter((f) => `${f.kind}|${f.sectionName}` === g.id);
        assert.equal(Math.round(g.porMes[mes.key].vigente * 100), Math.round(lineas.reduce((a, f) => a + f.planned, 0) * 100), `${g.id} ${mes.key}`);
      }
    }
  }
  // Las filas «Ingresos · total» y «Gastos · total» pintan lo mismo que «Ingresos/Gastos · previsión vigente» y «· real» de «Totales».
  const totales = v.FinanceControlMeses.html(ENE);
  const filaTotales = (id) => [...totales.matchAll(new RegExp(`<tr data-control-meses-fila="${id}">([\\s\\S]*?)</tr>`, "g"))][0][1]
    .match(/<td data-control-meses-valor="[\w-]+">([^<]*)/g).map((x) => x.replace(/.*>/, "").replace(/\s/g, " "));
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  for (const [kind, nombre] of [["income", "ingresos"], ["expense", "gastos"]]) {
    assert.deepEqual([NOV, DIC, ENE].map((k) => celdaDe(html, `${kind}#${k}`).vigente), filaTotales(`${nombre}-vigente`));
    const reales = [NOV, DIC, ENE].map((k) => celdaDe(html, `${kind}#${k}`).real);
    assert.deepEqual(reales, filaTotales(`${nombre}-real`));
  }
  assert.equal(celdaDe(html, `expense#${NOV}`).vigente, "-88,53 €", "50,55 + 10,1 + 20,01 + 7,77 + 0,1");
});

test("Por partidas: una partida renombrada es una sola fila, con el nombre del mes más reciente y «antes: …»", () => {
  const v = entorno();
  escenario(v);
  const m = modelo(v);
  const fijas = m.grupos.find((g) => g.id === "expense|Fijos sintéticos");
  const ren = fijas.partidas.filter((p) => p.key === "expense:expense|g-ren");
  assert.equal(ren.length, 1);
  assert.equal(ren[0].label, "Nombre nuevo sintético");
  assert.deepEqual(plano(ren[0].antes), ["Nombre viejo sintético"]);
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  assert.equal((html.match(/data-control-partidas-fila="expense:expense\|g-ren"/g) || []).length, 1);
  assert.match(html, /Nombre nuevo sintético<small>antes: Nombre viejo sintético<\/small>/);
  assert.doesNotMatch(html, />Nombre viejo sintético</, "el nombre viejo no es otra fila");
  // Con diciembre elegido (el nombre viejo es el más reciente de la ventana), la fila se llama como en diciembre.
  assert.equal(modelo(v, DIC).grupos.find((g) => g.id === "expense|Fijos sintéticos").partidas.find((p) => p.key === "expense:expense|g-ren").label, "Nombre viejo sintético");
});

test("Por partidas: dos homónimas son dos filas, por su identificador, rotuladas", () => {
  const v = entorno();
  escenario(v);
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas", abiertos: new Set(["expense|Fijos sintéticos"]) });
  assert.match(html, /data-control-partidas-fila="expense:expense\|g-hom1"><th scope="row" id="\w+" tabindex="-1">Homónima sintética<small>homónima · 1 de 2<\/small>/);
  assert.match(html, /data-control-partidas-fila="expense:expense\|g-hom2"><th scope="row" id="\w+" tabindex="-1">homónima sintética<small>homónima · 2 de 2<\/small>/);
  assert.equal(celdaDe(html, `expense:expense|g-hom1#${NOV}`).vigente, "-10,10 €");
  assert.equal(celdaDe(html, `expense:expense|g-hom2#${NOV}`).vigente, "-20,01 €");
});

test("Por partidas: cambio de grupo sin duplicar la fila ni mover su histórico", () => {
  const v = entorno();
  escenario(v);
  const m = modelo(v);
  const con = m.grupos.filter((g) => g.partidas.some((p) => p.key === "expense:expense|g-mov")).map((g) => g.id);
  assert.deepEqual([...con], ["expense|Variables sintéticos"], "una sola fila, en el grupo del mes más reciente");
  const fijas = m.grupos.find((g) => g.id === "expense|Fijos sintéticos");
  const variables = m.grupos.find((g) => g.id === "expense|Variables sintéticos");
  // Noviembre y diciembre: su cifra sigue en el subtotal de «Fijos» (el grupo de ESE mes); enero, en «Variables».
  assert.equal(fijas.porMes[NOV].vigente, 88.43); // 50,55 + 10,1 + 20,01 + 7,77
  assert.equal(variables.porMes[NOV].vigente, 0.1);
  assert.equal(fijas.porMes[ENE].vigente, 81.38); // 51,05 + 10,3 + 20,03
  assert.equal(variables.porMes[ENE].vigente, 10.29); // 9,99 + 0,3
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  assert.equal((html.match(/data-control-partidas-fila="expense:expense\|g-mov"/g) || []).length, 1);
  assert.match(html, /Se mueve sintética<small>antes en Gastos › Fijos sintéticos<\/small>/);
  const nov = celdaDe(html, `expense:expense|g-mov#${NOV}`);
  assert.equal(nov.vigente, "-7,77 €");
  assert.equal(nov.estado, "otro-grupo");
  assert.ok(nov.notas.includes("en el subtotal de Gastos › Fijos sintéticos"), nov.notas.join(" | "));
  const ene = celdaDe(html, `expense:expense|g-mov#${ENE}`);
  assert.equal(ene.vigente, "-9,99 €");
  assert.equal(ene.notas.length, 1, "en enero, sin nota de otro grupo (solo «sin dato real»)");
});

test("Por partidas: «no está en el plan» (ausencia) no es 0 €; un 0 guardado es «0 €»; un mes fuera del plan, «sin datos»", () => {
  const v = entorno();
  escenario(v);
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  const ausente = celdaDe(html, `income:income|ing-b#${NOV}`);
  assert.deepEqual([ausente.estado, ausente.guion, ausente.vigente, ausente.notas], ["ausente", true, null, ["no está en el plan"]]);
  const grupoAusente = celdaDe(html, `income|Extras sintéticos#${NOV}`);
  assert.deepEqual([grupoAusente.estado, grupoAusente.notas], ["ausente", ["no está en el plan"]]);
  const cero = celdaDe(html, `income:income|ing-b#${ENE}`);
  assert.equal(cero.vigente, "0 €");
  assert.equal(cero.real, "—");
  const gastoCero = (() => { const w = entorno(); escenario(w); w.secciones[3].rows[0].plan[ENE] = 0; return celdaDe(w.FinanceControlMeses.html(ENE, { vista: "partidas" }), `expense:expense|g-var#${ENE}`); })();
  assert.equal(gastoCero.vigente, "0 €", "un gasto de 0 no lleva «-»");
  // Diciembre fuera del plan: toda la columna «sin datos», sin ceros.
  v.meses = v.meses.filter((x) => x.key !== DIC);
  const sin = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  for (const at of [`income|Nómina sintética#${DIC}`, `expense:expense|g-ren#${DIC}`, `expense#${DIC}`]) {
    const c = celdaDe(sin, at);
    assert.deepEqual([c.estado, c.notas], ["sin-datos", ["sin datos"]], at);
  }
  assert.doesNotMatch(sin, new RegExp(`data-control-partidas-valor="[^"]*#${DIC}"[^>]*>(?:(?!</td>)[\\s\\S])*€`), "ningún importe en el mes sin datos");
});

test("Por partidas: cobertura del real (completa, parcial, sin dato) en el subtotal, y «—» sin dato en la partida", () => {
  const v = entorno();
  escenario(v);
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  const nov = celdaDe(html, `expense|Fijos sintéticos#${NOV}`);
  assert.deepEqual([nov.estado, nov.real, nov.notas], ["completo", "-88,50 €", ["4 de 4 partidas con dato real", "incluye 1 partida que ahora está en Gastos › Variables sintéticos"]]);
  const dic = celdaDe(html, `expense|Fijos sintéticos#${DIC}`);
  assert.deepEqual([dic.estado, dic.real, dic.notas], ["parcial", "-50,55 €", ["registrado parcial · 1 de 4 partidas", "incluye 1 partida que ahora está en Gastos › Variables sintéticos"]]);
  const ene = celdaDe(html, `expense|Fijos sintéticos#${ENE}`);
  assert.deepEqual([ene.estado, ene.real, ene.notas], ["sin-real", "—", ["sin dato real · 0 de 3"]]);
  const partida = celdaDe(html, `expense:expense|g-hom1#${DIC}`);
  assert.deepEqual([partida.real, partida.notas], ["—", ["sin dato real"]]);
  assert.equal(celdaDe(html, `expense:expense|g-hom1#${NOV}`).real, "-11 €");
});

test("Por partidas: los borradores no cuentan (ni en la partida ni en el subtotal) y la leyenda lo dice", () => {
  const v = entorno();
  escenario(v);
  const antes = plano(modelo(v));
  v.visualDraftCells[v.visualDraftCellKey("expense|g-hom1", ENE, "planned")] = { value: 999, oldValue: 10.3, mode: "planned" };
  assert.equal(v.planMesCollect(v.meses[2]).expense.find((f) => f.key === "expense:expense|g-hom1").planned, 999, "el borrador existe en Plan · Mes");
  const despues = modelo(v);
  assert.equal(despues.borradores, 1);
  assert.deepEqual(plano(despues.grupos), antes.grupos, "subtotales y partidas, con lo guardado");
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  assert.equal(celdaDe(html, `expense:expense|g-hom1#${ENE}`).vigente, "-10,30 €");
  assert.match(html, /Hay 1 cambio sin guardar en estos meses: no cuentan aquí/);
  assert.match(html, /previsión vigente \(plan guardado, sin borradores\)/);
  assert.doesNotMatch(v.FinanceControlMeses.html(ENE, { vista: "partidas" }).replace("Hay 1 cambio", ""), /999/);
});

test("Por partidas: grupos plegados por defecto con su subtotal; desplegados con su botón (aria-expanded, aria-controls); sin recortar filas", () => {
  const v = entorno();
  escenario(v);
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  const botones = [...html.matchAll(/<button type="button" class="control-partidas-plegar" data-control-partidas-grupo-boton="([^"]+)" aria-expanded="(\w+)" aria-controls="(\w+)">/g)];
  assert.deepEqual(botones.map((b) => [b[1], b[2]]), [["income|Nómina sintética", "false"], ["income|Extras sintéticos", "false"], ["expense|Fijos sintéticos", "false"], ["expense|Variables sintéticos", "false"]]);
  for (const [, , , id] of botones) assert.match(html, new RegExp(`<tbody id="${id}" data-control-partidas-grupo=`));
  const filas = [...html.matchAll(/<tr data-control-partidas-fila="([^"]+)"( hidden)?>/g)];
  assert.equal(filas.length, 7, "todas las partidas en la tabla");
  assert.ok(filas.every((f) => f[2]), "plegadas: ocultas");
  assert.match(html, /data-control-partidas-todos aria-expanded="false" aria-controls="controlMesesTabla">Desplegar todos los grupos/);
  const abierta = v.FinanceControlMeses.html(ENE, { vista: "partidas", abiertos: new Set(["expense|Fijos sintéticos"]) });
  assert.match(abierta, /data-control-partidas-grupo-boton="expense\|Fijos sintéticos" aria-expanded="true"/);
  assert.equal([...abierta.matchAll(/<tr data-control-partidas-fila="expense:expense\|g-[a-z0-9]+">/g)].length, 3, "las tres de «Fijos» en enero, visibles");
  // Sin recorte por rendimiento: 12 meses × 150 partidas, todas en la tabla.
  const w = entorno();
  const claves = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`);
  w.meses = claves.map((key) => ({ key, label: key }));
  w.secciones.push({ name: "Muchas sintéticas", kind: "expense", rows: Array.from({ length: 150 }, (_, i) => ({ id: `m${i}`, label: `Sintética ${i}`, plan: Object.fromEntries(claves.map((k) => [k, i + 0.01])) })) });
  const grande = w.FinanceControlMeses.html("2026-12", { ventana: 12, vista: "partidas" });
  assert.equal([...grande.matchAll(/<tr data-control-partidas-fila=/g)].length, 150);
  assert.equal([...grande.matchAll(/<td data-control-partidas-valor=/g)].length, (150 + 1 + 2) * 12);
  assert.match(grande, /1 grupo y 150 partidas/);
});

test("Por partidas: conmutador «Totales · Por partidas» (Totales por defecto), mismas columnas, sin «Ver detalle», media, acumulado ni desviación", () => {
  const v = entorno();
  escenario(v);
  const M = v.FinanceControlMeses;
  assert.equal(P(v).vistaValida("partidas"), "partidas");
  for (const x of [undefined, "", "Partidas", "totales", "otra"]) assert.equal(P(v).vistaValida(x), "totales", String(x));
  assert.equal(P(v).vistaDeHash("#control-cuentas?mes=2027-01&vista=partidas", "control-cuentas"), "partidas");
  assert.equal(P(v).vistaDeHash("#control-cuentas?mes=2027-01&vista=x", "control-cuentas"), "totales");
  assert.equal(P(v).vistaDeHash("#control-cuentas?mes=2027-01", "control-cuentas"), null);
  assert.equal(P(v).vistaDeHash("#plan?desde=control-cuentas&mes=2027-01&ventana=6&vista=partidas", "plan"), "partidas");
  assert.equal(P(v).vistaDeHash("#plan?mes=2027-01&vista=partidas", "plan"), null);
  const pulsados = (html) => [...html.matchAll(/data-control-meses-vista="(\w+)" aria-pressed="(\w+)">([^<]+)</g)].map((x) => x.slice(1));
  const totales = M.html(ENE);
  assert.deepEqual(pulsados(totales), [["totales", "true", "Totales"], ["partidas", "false", "Por partidas"]]);
  assert.match(totales, /role="group" aria-labelledby="controlMesesVistaTitulo"/);
  assert.doesNotMatch(totales, /data-control-partidas/);
  const doce = M.html(ENE, { ventana: 12, vista: "partidas" });
  assert.deepEqual(pulsados(doce), [["totales", "false", "Totales"], ["partidas", "true", "Por partidas"]]);
  assert.doesNotMatch(doce, /data-control-meses-detalle/, "«Ver detalle» es de Totales");
  const cols = (html) => [...html.matchAll(/<th scope="col" data-control-meses-col="([\d-]+)"/g)].map((x) => x[1]);
  assert.deepEqual(cols(doce), cols(M.html(ENE, { ventana: 12 })), "las mismas doce columnas");
  assert.match(doce, /data-control-meses-ventana="12" aria-pressed="true"/);
  assert.match(doce, /data-control-meses-anio="-1"/);
  assert.match(doce, /<th scope="col" data-control-meses-col="2027-01" data-elegido>\s*<button type="button" class="e19-btn e19-btn-secondary" data-control-comparar-mes="2027-01" aria-current="true">/);
  assert.doesNotMatch(texto(doce).replace(/Sin original, desviación, media ni acumulado por partida\./, ""), /\b(media|acumulado|desviación|original)\b/i);
  assert.match(doce, /<div class="control-meses-scroll" role="region" aria-labelledby="controlMesesCaption" tabindex="0">/);
});

test("Por partidas: cifras ocultas tapan todos los importes, y pintar no escribe nada", () => {
  const v = entorno();
  escenario(v);
  const html = v.FinanceControlMeses.html(ENE, { ventana: 12, vista: "partidas", abiertos: new Set(["expense|Fijos sintéticos", "income|Extras sintéticos"]) });
  // Cada cifra vive en su propio nodo de texto: tapar nodo a nodo (como ocultar-cifras.js) no deja ningún importe.
  const nodos = [...html.matchAll(/>([^<]+)</g)].map((x) => enmascarar(x[1]));
  assert.ok(nodos.some((n) => n.includes("••• €")));
  assert.equal(nodos.filter((n) => /\d\s?€/.test(n)).length, 0, nodos.filter((n) => /\d\s?€/.test(n)).join(" | "));
  assert.equal(v.escrituras, 0);
  assert.doesNotMatch(partidasJs, /localStorage|sessionStorage|storageSet|saveWorkbookOverride|history\./, "el módulo solo lee");
});

test("Por partidas: módulo propio cargado tras «Comparar meses», en la copia sin conexión y en el sitio; app.js sin tocar; URL e historial", () => {
  const index = read("index.html");
  const a = index.indexOf('src="views/control-meses.js?v=');
  const b = index.indexOf('src="views/control-meses-partidas.js?v=');
  assert.ok(a > 0 && b > a);
  assert.match(read("service-worker.js"), /"\.\/views\/control-meses-partidas\.js"/);
  assert.match(read("tools/build-public-site.mjs"), /"views\/control-meses-partidas\.js"/);
  assert.doesNotMatch(read("app.js"), /control-meses-partidas|FinanceControlMesesPartidas|previsionControlVista/);
  // El modo va en la URL (omitido en Totales), en el historial y se lee como la ventana; los grupos abiertos, solo en memoria.
  assert.match(prevision, /previsionControlVista === "partidas" \? "&vista=partidas" : ""/);
  assert.match(prevision, /previsionControlVista = previsionControlVistaLee\("control-cuentas"\)/);
  assert.match(extraer(prevision, "previsionControlVolverPinta"), /previsionControlVistaLee\("plan"\)[\s\S]*#control-cuentas\?\$\{previsionControlConsulta\(/);
  assert.match(extraer(prevision, "previsionControlCompararSeguro"), /vista: previsionControlVista, abiertos: previsionControlPartidasAbiertos/);
  const init = extraer(prevision, "previsionControlInit");
  assert.match(init, /\[data-control-meses-vista\]/);
  assert.match(init, /\[data-control-partidas-grupo-boton\]/);
  assert.doesNotMatch([init, extraer(prevision, "previsionControlVistaLee")].join("\n"), /localStorage|sessionStorage|storageSet|saveWorkbookOverride/);
});

// ---- Revisión de Codex en #894: la diferencia del grupo antiguo, trazable desde su propio subtotal ---------------------------------------------------
/** Sin doble cómputo: en cada grupo y mes, partidas propias + trasladadas = subtotal; y cada cifra cuenta en un solo subtotal. */
function sinDobleComputo(v, m) {
  const c = (n) => Math.round(n * 100);
  for (const g of m.grupos) {
    for (const [k, s] of Object.entries(g.porMes)) {
      const propias = g.partidas.filter((p) => p.porMes[k]?.grupo === g.id).reduce((a, p) => a + c(p.porMes[k].vigente), 0);
      const fuera = (g.fueraPorMes[k] || []).reduce((a, p) => a + c(p.porMes[k].vigente), 0);
      assert.equal(propias + fuera, c(s.vigente), `${g.id} ${k}: propias + trasladadas = subtotal`);
    }
  }
  for (const mes of v.meses) {
    const todas = m.grupos.flatMap((g) => g.partidas).reduce((a, p) => a + (p.porMes[mes.key] ? c(p.porMes[mes.key].vigente) : 0), 0);
    const guardado = v.previsionControlPlanGuardado(mes);
    assert.equal(todas, c(guardado.ingresos) + c(guardado.gastos), `${mes.key}: cada partida una vez`);
    const subtotales = m.grupos.reduce((a, g) => a + (g.porMes[mes.key] ? c(g.porMes[mes.key].vigente) : 0), 0);
    assert.equal(subtotales, todas, `${mes.key}: subtotales = partidas`);
  }
}
const sinImporte = (html) => assert.doesNotMatch(html, /\d\s?€/);

test("Por partidas · #894 escenario A: la única partida del grupo se trasladó; el grupo antiguo sigue con su subtotal, la nota y una fila-referencia", () => {
  const v = entorno();
  v.secciones.push(
    { name: "Solo sintético", kind: "expense", rows: [{ id: "t1", label: "Trasladada sintética", plan: { [NOV]: 12.34, [DIC]: 12.35, [ENE]: 12.36 }, mover: { [ENE]: "Destino sintético" } }] },
    { name: "Destino sintético", kind: "expense", rows: [{ id: "d1", label: "Propia de destino sintética", plan: { [NOV]: 5.01, [DIC]: 5.02, [ENE]: 5.03 } }] },
  );
  const m = modelo(v);
  sinDobleComputo(v, m);
  const solo = m.grupos.find((g) => g.id === "expense|Solo sintético");
  assert.equal(solo.partidas.length, 0);
  assert.deepEqual([...solo.trasladadas].map((p) => p.key), ["expense:expense|t1"]);
  assert.deepEqual([...Object.keys(solo.fueraPorMes)], [NOV, DIC]);
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  // Plegado: el subtotal de noviembre y diciembre lo dice; enero, «no está en el plan».
  for (const k of [NOV, DIC]) {
    const c = celdaDe(html, `expense|Solo sintético#${k}`);
    assert.ok(c.notas.includes("incluye 1 partida que ahora está en Gastos › Destino sintético"), c.notas.join(" | "));
  }
  assert.equal(celdaDe(html, `expense|Solo sintético#${NOV}`).vigente, "-12,34 €");
  assert.equal(celdaDe(html, `expense|Solo sintético#${ENE}`).estado, "ausente");
  assert.match(html, /data-control-partidas-grupo-boton="expense\|Solo sintético"[^>]*><span>Gastos › Solo sintético<\/span><small>sin partidas propias en la ventana · 1 ahora en otro grupo<\/small>/);
  // Fila-referencia, oculta con el grupo plegado, sin importe, con el botón que lleva a la fila de destino.
  const ref = html.match(/<tr data-control-partidas-referencia="expense:expense\|t1"( hidden)?>([\s\S]*?)<\/tr>/);
  assert.ok(ref && ref[1], "oculta con el grupo plegado");
  sinImporte(ref[2]);
  assert.match(ref[2], /<th scope="row">Trasladada sintética<small>ahora en Gastos › Destino sintético<\/small><\/th>/);
  assert.match(ref[2], /Su cifra de noviembre 2026, diciembre 2026 cuenta en este subtotal; se ve en su fila de Gastos › Destino sintético\./);
  const destino = ref[2].match(/data-control-partidas-ir="expense:expense\|t1" data-destino="expense\|Destino sintético" aria-controls="(\w+)">Ir a la partida en Gastos › Destino sintético<\/button>/);
  assert.ok(destino);
  assert.match(html, new RegExp(`<tr data-control-partidas-fila="expense:expense\\|t1" hidden><th scope="row" id="${destino[1]}" tabindex="-1">Trasladada sintética`));
  assert.equal((html.match(/data-control-partidas-fila="expense:expense\|t1"/g) || []).length, 1, "una sola fila con importes");
  // Desplegado, la referencia se ve.
  assert.match(v.FinanceControlMeses.html(ENE, { vista: "partidas", abiertos: new Set(["expense|Solo sintético"]) }), /<tr data-control-partidas-referencia="expense:expense\|t1">/);
});

test("Por partidas · #894 escenario B: una trasladada y otra que permanece; sin doble cómputo; notas sin importes", () => {
  const v = entorno();
  escenario(v); // g-mov: de «Fijos» (noviembre y diciembre) a «Variables» (enero); las demás de «Fijos» se quedan
  const m = modelo(v);
  sinDobleComputo(v, m);
  const fijas = m.grupos.find((g) => g.id === "expense|Fijos sintéticos");
  assert.deepEqual([...fijas.trasladadas].map((p) => p.key), ["expense:expense|g-mov"]);
  assert.equal(fijas.partidas.length, 3);
  const html = v.FinanceControlMeses.html(ENE, { vista: "partidas", abiertos: new Set(["expense|Fijos sintéticos"]) });
  for (const k of [NOV, DIC]) assert.ok(celdaDe(html, `expense|Fijos sintéticos#${k}`).notas.includes("incluye 1 partida que ahora está en Gastos › Variables sintéticos"));
  assert.ok(!celdaDe(html, `expense|Fijos sintéticos#${ENE}`).notas.some((n) => n.startsWith("incluye")), "en enero ya no está en Fijos");
  assert.ok(!celdaDe(html, `expense|Variables sintéticos#${ENE}`).notas.some((n) => n.startsWith("incluye")));
  assert.match(html, /<small>3 partidas · 1 ahora en otro grupo<\/small>/);
  assert.match(html, /<tr data-control-partidas-referencia="expense:expense\|g-mov"><th scope="row">Se mueve sintética<small>ahora en Gastos › Variables sintéticos/);
  // Varias trasladadas a destinos distintos: cuántas y dónde.
  v.secciones[2].rows.find((r) => r.id === "g-hom1").mover = { [ENE]: "Variables sintéticos" };
  v.secciones[2].rows.find((r) => r.id === "g-hom2").mover = { [ENE]: "Otros sintéticos" };
  const m2 = modelo(v);
  sinDobleComputo(v, m2);
  const html2 = v.FinanceControlMeses.html(ENE, { vista: "partidas" });
  assert.deepEqual([...celdaDe(html2, `expense|Fijos sintéticos#${NOV}`).notas].filter((n) => n.startsWith("incluye")),
    ["incluye 2 partidas que ahora están en Gastos › Variables sintéticos; incluye 1 partida que ahora está en Gastos › Otros sintéticos"]);
  // Ninguna nota ni referencia lleva cifras; con cifras ocultas, nada.
  for (const [, nota] of html2.matchAll(/<small[^>]*>([^<]*)<\/small>/g)) assert.doesNotMatch(nota, /€/);
  for (const [, fila] of html2.matchAll(/<tr data-control-partidas-referencia="[^"]+"[^>]*>([\s\S]*?)<\/tr>/g)) sinImporte(fila);
});
