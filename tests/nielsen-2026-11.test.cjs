// Revisión de Nielsen del 4/11/2026 (docs/OPT21_CHECKLIST_NIELSEN.md), lo corregido en la misma sesión.
// Heurísticos 3 y 5: en los diálogos `<form method="dialog">` de index.html el primer
// botón de enviar es «Cancelar», y el navegador usa el primero para Intro. ux-shell.js hace que Intro en un campo de
// texto pulse el que confirma. La e2e «Intro en los diálogos confirma, nunca cancela» lo recorre en el navegador.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const shell = require("../ux-shell.js");

const root = path.resolve(__dirname, "..");

function boton(value, { type = "submit", disabled = false, hidden = false } = {}) {
  return { tagName: "BUTTON", value, disabled, hidden, getAttribute: (n) => (n === "type" ? type : null) };
}
function formulario(method, botones) {
  return { getAttribute: (n) => (n === "method" ? method : null), querySelectorAll: () => botones };
}
function campo(form, { tagName = "INPUT", type = "text" } = {}) {
  return { form, tagName, getAttribute: (n) => (n === "type" ? type : null) };
}

test("con «Cancelar» delante, Intro en un campo de texto va al botón que confirma", () => {
  const confirmar = boton("confirm");
  const form = formulario("dialog", [boton("cancel"), confirmar]);
  assert.equal(shell.dialogEnterTarget(campo(form)), confirmar);
  assert.equal(shell.dialogEnterTarget(campo(form, { type: "date" })), confirmar);
});

test("no toca nada fuera de ese caso: otro método, el confirmar delante, un área de texto, una casilla o sin confirmar usable", () => {
  assert.equal(shell.dialogEnterTarget(campo(formulario("post", [boton("cancel"), boton("confirm")]))), null);
  assert.equal(shell.dialogEnterTarget(campo(formulario("dialog", [boton("confirm"), boton("cancel")]))), null);
  assert.equal(shell.dialogEnterTarget(campo(formulario("dialog", [boton("cancel"), boton("confirm")]), { tagName: "TEXTAREA", type: null })), null);
  assert.equal(shell.dialogEnterTarget(campo(formulario("dialog", [boton("cancel"), boton("confirm")]), { type: "checkbox" })), null);
  assert.equal(shell.dialogEnterTarget(campo(formulario("dialog", [boton("cancel"), boton("confirm", { disabled: true })]))), null);
  // Un botón normal delante no cuenta: el primero «de enviar» sigue siendo «Cancelar».
  assert.equal(shell.dialogEnterTarget(campo(formulario("dialog", [boton("x", { type: "button" }), boton("cancel"), boton("confirm")])))?.value, "confirm");
  assert.equal(shell.dialogEnterTarget({ form: null, tagName: "INPUT", getAttribute: () => "text" }), null);
});

test("los dos diálogos afectados siguen con «Cancelar» delante y ux-shell.js monta el arreglo al cargar", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  for (const id of ["operationConfirmDialog", "homeQuickExpenseDialog"]) {
    const bloque = html.slice(html.indexOf(`id="${id}"`), html.indexOf("</dialog>", html.indexOf(`id="${id}"`)));
    assert.match(bloque, /<form method="dialog"/);
    assert.ok(bloque.indexOf('value="cancel"') < bloque.indexOf('value="confirm"'), `${id}: «Cancelar» va delante`);
  }
  const ux = fs.readFileSync(path.join(root, "ux-shell.js"), "utf8");
  assert.match(ux, /api\.mountDialogEnter\(document\);/);
  // Esc deja «cancel»: WebKit conservaba el «confirm» del cierre anterior (la e2e lo comprueba en Safari).
  assert.match(ux, /doc\.addEventListener\(\s*"cancel",[\s\S]{0,260}dialog\.returnValue = "cancel"/);
  assert.ok(/src="ux-shell\.js\?v=(?:20261212n135c|20261211si|20261121dec45|20261128p2)"/.test(html)); // FX-41 cambió ux-shell.js (novedades con fecha futura): sello nuevo; DEC-45, «¿te sirve?»
});

// Misma revisión (heurísticos 1 y 2): Registrar › «Frescura de tus datos» decía «Todo al día» sin ningún dato, con las
// fichas en «sin dato» y tres tareas «Sin estimar» justo debajo.
test("«Todo al día» solo cuando no queda ninguna tarea sin estimar; si falta el dato, lo dice", () => {
  const datos = fs.readFileSync(path.join(root, "datos-ui.js"), "utf8");
  const rama = datos.slice(datos.indexOf("} else if (queue.allClear && !anyStale) {"), datos.indexOf('} else plan = "";'));
  assert.match(rama, /const sinEstimar = queue\.unestimated\.some\(\(task\) => task\.id !== "pending"\);/);
  assert.match(rama, /sinEstimar\s*\?\s*`<p class="dat-plan"><strong>Aún no se puede ordenar por euros\.<\/strong>/);
  assert.ok(rama.indexOf("Aún no se puede ordenar") < rama.lastIndexOf("<strong>Todo al día.</strong>"), "con tareas sin estimar, nunca «Todo al día»");
  assert.ok(/src="datos-ui\.js\?v=(?:20261116cla1|20261128p2|20261129n8|20261209saldos|20261225cierre|20261228todoonada4)"/.test(fs.readFileSync(path.join(root, "index.html"), "utf8")));
});

// T25 (decisión del hogar del 5/11/2026): la reserva protegida se mide con toda la liquidez en todas partes. Hoy la medía
// con CaixaBank («2.150 € por debajo») y la tira de cifras con toda la liquidez («2.850 € de margen»).
test("T25 · Hoy, la cabecera de siempre y la tira de cifras miden la reserva protegida con toda la liquidez", () => {
  const hoy = fs.readFileSync(path.join(root, "views/hoy-v2.js"), "utf8");
  assert.match(hoy, /const reserveGap = round2\(Number\(balances\?\.total \|\| 0\) - Number\(protectedReserve \|\| 0\)\);/);
  assert.doesNotMatch(hoy, /`CaixaBank, \$\{money\(Math\.abs\(reserveGap\)\)\} por debajo`/);
  // El mínimo operativo de CaixaBank (para los recibos) sigue con su propio aviso.
  assert.match(hoy, /CaixaBank está \$\{escapeHtml\(money\(margin\.caixaShortfall\)\)\} por debajo de su mínimo operativo/);
  const { codigoApp } = require("./helpers/codigo-app.cjs");
  const app = codigoApp();
  assert.match(app, /const reserveMargin = round2\(Number\(balances\.total \|\| 0\) - protectedReserve\); \/\/ T25/);
  assert.doesNotMatch(app, /const reserveMargin = round2\(Number\(balances\.caixa \|\| 0\) - protectedReserve\);/);
  assert.match(app, /La liquidez total queda \$\{money\(reserveMargin, true\)\} por encima de la reserva\./);
});

// Pulido de la misma revisión (T26, T28, T29 y T30), sin decisión del hogar pendiente.
test("T26 · la tira dice «Colchón más justo» en meses, no «Peor mes … 2,4m»", () => {
  const { codigoApp } = require("./helpers/codigo-app.cjs");
  const app = codigoApp();
  const tira = app.slice(app.indexOf("function topbarStatusFigures()"), app.indexOf("function topbarStatusFigures()") + 4000);
  assert.match(tira, /label: "Colchón más justo",/);
  assert.match(tira, /\$\{Math\.abs\(worst\.monthsValue\) === 1 \? "mes" : "meses"\}`/);
  assert.doesNotMatch(tira, /\}m` : "—"/);
});

test("T28 · la tarjeta de Hoy se titula por lo que enseña: «Patrimonio» con el neto primero, o «Deuda» sin activos", () => {
  const hoy = fs.readFileSync(path.join(root, "views/hoy-v2.js"), "utf8");
  const tarjeta = hoy.slice(hoy.indexOf("function hoyV2Patrimonio("), hoy.indexOf("function hoyV2Patrimonio(") + 2000);
  assert.match(tarjeta, /<h3>\$\{net \? "Patrimonio" : "Deuda"\}<\/h3>/);
  assert.ok(tarjeta.indexOf("${net}") < tarjeta.indexOf("Deuda viva ·"), "el patrimonio neto va antes que la deuda");
});

test("T29 · en el móvil las seis pestañas de Plan pasan a dos líneas, sin desplazamiento escondido", () => {
  const css = fs.readFileSync(path.join(root, "tema-v2.css"), "utf8");
  assert.match(css, /@media \(max-width: 640px\) \{\s*:root\[data-tema="v2"\] #plan\.plan-v2-on #planTabs \{\s*flex-wrap: wrap;/);
});

test("T30 · un solo nombre para registrar un gasto, «Ir a Cierre» y el ± % con su etiqueta", () => {
  const hoy = fs.readFileSync(path.join(root, "views/hoy-v2.js"), "utf8");
  assert.match(hoy, />\+ Registrar gasto<\/button>`; \/\/ T30/);
  assert.doesNotMatch(hoy, /\+ Apuntar gasto<\/button>/);
  assert.match(fs.readFileSync(path.join(root, "datos-ui.js"), "utf8"), /action: \{ label: "Ir a Cierre", href: "#cierre" \}/);
  assert.match(fs.readFileSync(path.join(root, "views/presupuesto-mes.js"), "utf8"), /<label class="presupuesto-mes-pct"><span>Ajuste ± %<\/span><input type="number"/);
});
