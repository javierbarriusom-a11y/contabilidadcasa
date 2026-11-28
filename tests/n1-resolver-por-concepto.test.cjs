// N1 (28/11/2026, D-N61 a) · Cierre › Resolver diferencias, «Resolver por concepto»: las tareas de clasificación agrupadas por la
// clave de la regla (sin el mes) y por signo. Datos FICTICIOS.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const cierre = fs.readFileSync(path.join(__dirname, "..", "views/cierre.js"), "utf8");

function extract(name) {
  const start = cierre.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  let depth = 0;
  for (let i = cierre.indexOf("{", cierre.indexOf(")", start)); i < cierre.length; i += 1) {
    if (cierre[i] === "{") depth += 1;
    else if (cierre[i] === "}" && --depth === 0) return cierre.slice(start, i + 1);
  }
  throw new Error(name);
}

const entradas = {
  a: { id: "a", kind: "expense", date: "2026-10-03", signedAmount: -275, movement: "SERV.FINANCIER", details: "Recibo octubre" },
  b: { id: "b", kind: "expense", date: "2026-10-23", signedAmount: -275, movement: "SERV.FINANCIER", details: "Recibo noviembre" },
  c: { id: "c", kind: "expense", date: "2026-10-13", signedAmount: -250, movement: "SERV.FINANCIER", details: "Recibo octubre" },
  d: { id: "d", kind: "income", date: "2026-10-15", signedAmount: 275, movement: "SERV.FINANCIER", details: "Recibo octubre" },
  e: { id: "e", kind: "expense", date: "2026-10-09", signedAmount: -40, movement: "TIENDA", details: "" },
};
const tarea = (id, label = "SERV.FINANCIER · Recibo") => ({ cause: "unclassified", id: `classify-${id}`, action: "classify", label, target: "movements" });

function sandbox() {
  const context = {
    round2: (v) => Math.round(v * 100) / 100,
    escapeHtml: (v) => String(v ?? ""),
    money: (v) => `${v} €`,
    formatIsoDate: (v) => v,
    cierreLedgerEntryById: (id) => entradas[id] || null,
    cierreEntryAsTransaction: (e) => ({ movement: e.movement, details: e.details, amount: e.signedAmount }),
    // La clave de la regla sin el mes: «Recibo octubre» y «Recibo noviembre» son el mismo concepto.
    movementMappingGroupKey: (t) => `${t.movement}|${String(t.details).replace(/octubre|noviembre/, "mes")}`,
    movementMappingKey: (t) => `${t.movement}|${t.details}`,
  };
  vm.createContext(context);
  ["cierreTaskEntryId", "cierreClasificacionGrupos", "cierreClasificacionGrupoHtml", "cierreTaskItemHtml"].forEach((n) => vm.runInContext(extract(n), context));
  return context;
}

test("misma clave (aunque cambie el mes del concepto) → un grupo; otro concepto → otro; ingreso y gasto, separados", () => {
  const c = sandbox();
  const { grupos, sueltas } = c.cierreClasificacionGrupos([tarea("a"), tarea("b"), tarea("c"), tarea("d"), tarea("e", "TIENDA")]);
  assert.equal(sueltas.length, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(grupos.map((g) => g.tareas.length))), [3, 1, 1], "los tres recibos juntos, primero");
  const recibos = grupos[0];
  assert.equal(recibos.total, -800, "importes distintos en el mismo grupo: se suman");
  assert.equal(recibos.desde, "2026-10-03");
  assert.equal(recibos.hasta, "2026-10-23");
  assert.ok(grupos.some((g) => g.key.startsWith("income|")), "el ingreso con el mismo concepto va aparte");
});

test("una tarea sin movimiento en el ledger va suelta, como antes", () => {
  const c = sandbox();
  const { grupos, sueltas } = c.cierreClasificacionGrupos([tarea("a"), tarea("zzz", "Huérfana")]);
  assert.equal(grupos.length, 1);
  assert.equal(sueltas.length, 1);
});

test("la fila del grupo: total como titular, concepto y rango, «Ver los N» plegado y los botones con lo que mostrará «Qué ocurrirá»", () => {
  const c = sandbox();
  const { grupos } = c.cierreClasificacionGrupos([tarea("a"), tarea("b"), tarea("c")]);
  const html = c.cierreClasificacionGrupoHtml(grupos[0]);
  assert.match(html, /<strong>3 movimientos · <span class="negative">-800 €<\/span><\/strong>/);
  assert.match(html, /SERV\.FINANCIER · Recibo · del 2026-10-03 al 2026-10-23/);
  assert.match(html, /<details><summary>Ver los 3<\/summary>/);
  assert.match(html, /data-cierre-task-classify="b" data-cierre-grupo-n="3" data-cierre-grupo-rango="del 2026-10-03 al 2026-10-23" data-cierre-grupo-total="-800">Clasificar los 3/);
  assert.equal((html.match(/class="conciliar-task-item"/g) || []).length, 4, "la fila del grupo y las 3 de siempre, plegadas");
  const uno = c.cierreClasificacionGrupoHtml(c.cierreClasificacionGrupos([tarea("e", "TIENDA")]).grupos[0]);
  assert.doesNotMatch(uno, /data-cierre-grupo/, "un concepto con un solo movimiento se ve como siempre");
});

test("la ventana dice «Qué ocurrirá» con el grupo, y clasificar o crear partida se pueden deshacer", () => {
  assert.match(cierre, /data-cierre-que-ocurrira><strong>Qué ocurrirá:<\/strong> se clasificarán los \$\{cierreClassifyGrupo\.n\} movimientos de este concepto/);
  assert.match(cierre, /cierreClassifyAviso\(grupo \? `Partida guardada para los \$\{grupo\.n\} movimientos/);
  assert.match(cierre, /cierreClassifyAviso\(grupo \? `«\$\{label\}» creada y los \$\{grupo\.n\} movimientos clasificados\.` : `«\$\{label\}» creada y el movimiento clasificado\.`, foto, sharedId\);/);
  assert.match(cierre, /function cierreClassifyDeshacer\(foto, creadasId = null\)/);
});
