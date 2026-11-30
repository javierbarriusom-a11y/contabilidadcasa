// N32 (30/11/2026, D-N67 f) · PROJECT_STATE.md deja de crecer sin límite y cada sesión arranca por una página.
// Guarda cuatro cosas: (1) el documento vivo no pasa de 120 entradas (si pasa, se archiva a docs/historial/, sin resumir); (2) la página de arranque
// cabe en menos de 150 líneas y no se inflaría hasta ser otro PROJECT_STATE; (3) todo enlace a docs/historial/ existe; (4) CLAUDE.md y la skill apuntan a ella.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.resolve(__dirname, "..");
const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const MAX_ENTRADAS = 120;
const MAX_LINEAS_VIVO = 150;

test("PROJECT_STATE.md tiene como mucho 120 entradas: por encima, se archiva a docs/historial/ sin resumir", () => {
  const entradas = leer("PROJECT_STATE.md").split("\n").filter((l) => l.startsWith("## Cierre de sesión")).length;
  assert.ok(entradas >= 1);
  assert.ok(entradas <= MAX_ENTRADAS, `${entradas} entradas: mover las más antiguas a docs/historial/ (como el 28/9, el 30/10 y el 30/11), sin resumir, y enlazarlas en «Historial archivado»`);
});

test("las entradas archivadas existen, siguen enteras y su cabecera dice cuántas son", () => {
  const archivo = leer("docs/historial/PROJECT_STATE_2026-10-09_a_2026-11-14.md");
  const n = archivo.split("\n").filter((l) => l.startsWith("## Cierre de sesión")).length;
  assert.equal(n, 202, "se movieron 202 entradas, sin perder ninguna");
  assert.match(archivo, /202 entradas, de la 304 a la 471/);
  assert.ok(archivo.includes("## Cierre de sesión — 14 de noviembre de 2026 (471)"));
  assert.ok(archivo.includes("## Cierre de sesión — 9 de octubre de 2026 (304)"));
});

test("todo enlace a docs/historial/ de PROJECT_STATE.md apunta a un fichero que existe", () => {
  const enlaces = [...leer("PROJECT_STATE.md").matchAll(/docs\/historial\/([A-Za-z0-9_.\-]+\.md)/g)].map((m) => m[1]);
  assert.ok(enlaces.length >= 3, "los tres archivos del historial están enlazados");
  enlaces.forEach((f) => assert.ok(fs.existsSync(path.join(raiz, "docs/historial", f)), `no existe docs/historial/${f}`));
});

test("las entradas de cada día del 28 al 30/11 llevan su propia cabecera (no cuelgan de la del 27/11)", () => {
  const t = leer("PROJECT_STATE.md");
  ["28", "29", "30"].forEach((d) => assert.match(t, new RegExp(`^## Cierre de sesión — ${d} de noviembre de 2026`, "m"), `falta la cabecera del ${d}/11`));
  assert.ok(t.indexOf("## Cierre de sesión — 30 de noviembre") < t.indexOf("## Cierre de sesión — 29 de noviembre"), "orden descendente");
  assert.ok(t.indexOf("## Cierre de sesión — 29 de noviembre") < t.indexOf("## Cierre de sesión — 28 de noviembre"));
  assert.ok(t.indexOf("## Cierre de sesión — 28 de noviembre") < t.indexOf("## Cierre de sesión — 27 de noviembre"));
});

test("docs/ESTADO_VIVO.md cabe en menos de 150 líneas y trae lo que hace falta para arrancar", () => {
  const t = leer("docs/ESTADO_VIVO.md");
  const lineas = t.split("\n").length;
  assert.ok(lineas < MAX_LINEAS_VIVO, `${lineas} líneas: es una página de arranque, no otro historial; mover el detalle a PROJECT_STATE.md`);
  ["Dónde estamos", "Qué espera al hogar", "npm ci", "Guardianes", "Siguiente decisión libre"].forEach((x) => assert.ok(t.includes(x), `falta «${x}»`));
  assert.match(t, /ACTUALIZAR/);
});

test("CLAUDE.md y la skill de flujo mandan a leer primero docs/ESTADO_VIVO.md", () => {
  assert.match(leer("CLAUDE.md"), /## Lectura de arranque[\s\S]*docs\/ESTADO_VIVO\.md/);
  assert.match(leer(".claude/skills/finanzas-casa-workflow/SKILL.md"), /Primero `docs\/ESTADO_VIVO\.md`/);
});
