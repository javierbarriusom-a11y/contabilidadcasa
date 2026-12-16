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

test("Tabler se superpone a V2 por pestaña, sin escribir la preferencia del dispositivo", () => {
  const datos = new Map();
  const sesion = {
    getItem: (clave) => datos.get(clave),
    setItem: (clave, valor) => datos.set(clave, valor),
    removeItem: (clave) => datos.delete(clave),
  };
  const local = { getItem: () => "clasico" };
  const piloto = { tema: "v2", tabler: "1" };
  assert.deepEqual(visitar("", sesion, local), {});
  assert.deepEqual(visitar("?tema=tabler", sesion, local), piloto);
  assert.deepEqual(visitar("?agenda=1&v3=0", sesion, local), piloto);
  assert.deepEqual(visitar("", undefined, local), {});
  assert.deepEqual(visitar("?tema=clasico", sesion, local), {});
  assert.deepEqual(visitar("", sesion, local), {});
  visitar("?tema=tabler", sesion, local);
  assert.deepEqual(visitar("?tema=v2", sesion, local), { tema: "v2" });
  assert.equal(datos.size, 0);
});

test("sin almacenamiento, Tabler solo se activa por URL", () => {
  assert.deepEqual(visitar("?tema=tabler"), { tema: "v2", tabler: "1" });
  assert.deepEqual(visitar(""), { tema: "v2" });
  assert.deepEqual(visitar("?tema=clasico"), {});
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
