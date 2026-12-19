const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const leer = (nombre) => fs.readFileSync(path.join(__dirname, "..", nombre), "utf8");
const html = leer("index.html");
const tema = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find((m) => m[1].includes("tema-preferencia"))[1];

function visitar(search, sessionStorage, localStorage) {
  const dataset = {};
  vm.runInNewContext(tema, { window: { location: { search }, sessionStorage, localStorage }, document: { documentElement: { dataset } }, URLSearchParams });
  return dataset;
}

// 19/12/2026 (#854): Tabler es el de por defecto. Manda la URL; sin URL, lo guardado (v2 o clásico); sin nada, Tabler.
// La marca de sesión del piloto («piloto-tabler») ya no decide nada y se borra para que no anule una elección posterior.
test("Tabler por defecto; v2 y clásico guardados se respetan; la URL manda; la marca de sesión ya no cuenta", () => {
  const datos = new Map([["piloto-tabler", "1"]]);
  const sesion = {
    getItem: (clave) => datos.get(clave),
    setItem: (clave, valor) => datos.set(clave, valor),
    removeItem: (clave) => datos.delete(clave),
  };
  const guardado = (valor) => ({ getItem: (clave) => (clave === "tema-preferencia" ? valor : null) });
  const tabler = { tema: "v2", tabler: "1" };
  assert.deepEqual(visitar("", sesion, guardado(null)), tabler, "entrada limpia: Tabler");
  assert.equal(datos.size, 0, "la marca antigua del piloto se borra");
  assert.deepEqual(visitar("", sesion, guardado("clasico")), {}, "el clásico guardado se respeta");
  assert.deepEqual(visitar("", sesion, guardado("v2")), { tema: "v2" }, "v2 guardado se respeta");
  assert.deepEqual(visitar("?tema=tabler&v3=1&agenda=1", sesion, guardado("clasico")), tabler, "el enlace combinado manda en esa carga");
  assert.deepEqual(visitar("?tema=v2", sesion, guardado(null)), { tema: "v2" });
  assert.deepEqual(visitar("?tema=clasico", sesion, guardado(null)), {});
  assert.deepEqual(visitar("?v3=1&agenda=1", sesion, guardado(null)), tabler, "V3 y Agenda no deciden el tema");
  assert.deepEqual(visitar("", sesion, guardado("tabler-raro")), tabler, "un valor desconocido no rompe: Tabler");
});

test("sin almacenamiento manda la URL y, sin ella, Tabler", () => {
  assert.deepEqual(visitar("?tema=tabler"), { tema: "v2", tabler: "1" });
  assert.deepEqual(visitar(""), { tema: "v2", tabler: "1" });
  assert.deepEqual(visitar("?tema=v2"), { tema: "v2" });
  assert.deepEqual(visitar("?tema=clasico"), {});
});

test("tema-v2.js recuerda v2 y clásico, y elegir Tabler olvida la elección (vuelve al de por defecto)", () => {
  const vm = require("node:vm");
  const correr = (search, inicial) => {
    const datos = new Map(inicial ? [["tema-preferencia", inicial]] : []);
    const localStorage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v), removeItem: (k) => datos.delete(k) };
    const contexto = { window: { localStorage }, location: { search, href: "https://x.test/app/" + search }, document: { readyState: "complete", getElementById: () => null }, URLSearchParams, URL };
    contexto.globalThis = contexto;
    vm.runInNewContext(leer("tema-v2.js"), contexto);
    return { valor: datos.get("tema-preferencia") ?? null, api: contexto.FinanceTemaApp };
  };
  assert.equal(correr("?tema=v2", null).valor, "v2");
  assert.equal(correr("?tema=clasico", "v2").valor, "clasico");
  assert.equal(correr("?tema=tabler", "clasico").valor, null);
  assert.equal(correr("", "v2").valor, "v2", "sin parámetro no se toca");
  assert.equal(correr("?tema=otro", "v2").valor, "v2");
  const { api } = correr("", null);
  assert.equal(api.urlTema("https://x.test/app/?v3=1#movements", "v2"), "https://x.test/app/?v3=1&tema=v2#ajustes");
  assert.equal(api.urlTema("https://x.test/app/", "raro"), "https://x.test/app/?tema=tabler#ajustes");
});

test("Ajustes ofrece los tres diseños en un solo grupo de opciones", () => {
  const html = leer("index.html");
  const caja = html.slice(html.indexOf('id="temaAppSelector"'), html.indexOf("</fieldset>", html.indexOf('id="temaAppSelector"')));
  assert.deepEqual([...caja.matchAll(/name="temaApp" value="([a-z0-9]+)"/g)].map((m) => m[1]), ["tabler", "v2", "clasico"]);
  assert.match(caja, /<legend/);
  // Decisión de UX de Codex (19/12): en los ajustes generales de arriba, antes de las áreas; no dentro de un área ni de Laboratorio.
  const pos = html.indexOf('id="temaAppSelector"');
  assert.ok(pos > html.indexOf('id="gob7AdvisorModeToggle"') && pos < html.indexOf('id="ajustesAreas"'), "entre el modo asesor y las áreas");
  assert.ok(pos < html.indexOf('id="ajustes-hogar"') && pos < html.indexOf('id="ajustes-laboratorio"'), "fuera de los grupos de área");
  // N38: plegado, con el diseño actual en la línea; tema-v2.js la rellena y lo abre al volver de un cambio.
  const pliegue = html.slice(html.lastIndexOf('<details', html.indexOf('id="temaAppPliegue"')), pos);
  assert.match(pliegue, /<details[^>]*id="temaAppPliegue"[\s\S]*<summary>Diseño de la app<span data-tema-app-actual><\/span><\/summary>/);
  assert.match(leer("tema-v2.js"), /data-tema-app-actual/);
});

test("el CSS del piloto está en el sitio y en la precarga, siempre limitado a data-tabler", () => {
  for (const archivo of ["index.html", "tools/build-public-site.mjs", "service-worker.js"]) {
    assert.ok(leer(archivo).includes("tema-tabler.css"), archivo);
  }
  const css = leer("tema-tabler.css").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector] of css.matchAll(/([^{}]+)\{/g)) {
    if (!selector.trim().startsWith("@media")) assert.match(selector.trim(), /^:root\[data-tabler="1"\]/);
  }
});
