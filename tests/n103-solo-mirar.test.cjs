// N103 · «Solo mirar» (8/12/2026, «continua» del hogar): candado de escritura por dispositivo. Bloquea localStorage, IndexedDB y las
// escrituras a la nube (no la autenticación); no toca app.js. La tarjeta para ponerlo, solo con ?v3=1; la franja, siempre que esté puesto.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const S = require("../solo-mirar.js");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const NUBE = "https://txlpeozcnpfzscotxhzu.supabase.co";

test("N103 · qué deja pasar: lecturas, la autenticación y lo que no es de la nube; nunca una escritura de datos", () => {
  assert.equal(S.permitePeticion(`${NUBE}/rest/v1/finance_state`, "GET", NUBE), true);
  assert.equal(S.permitePeticion(`${NUBE}/rest/v1/finance_state`, "POST", NUBE), false);
  assert.equal(S.permitePeticion(`${NUBE}/rest/v1/finance_state?id=eq.1`, "patch", NUBE), false);
  assert.equal(S.permitePeticion(`${NUBE}/rest/v1/finance_state`, "DELETE", NUBE), false);
  assert.equal(S.permitePeticion(`${NUBE}/auth/v1/token?grant_type=refresh_token`, "POST", NUBE), true, "la sesión se renueva");
  assert.equal(S.permitePeticion("https://otro.example/x", "POST", NUBE), true, "solo la nube del hogar");
  assert.equal(S.permiteClave("solo-mirar"), true);
  assert.equal(S.permiteClave("tema-preferencia"), true);
  assert.equal(S.permiteClave("financeDashboard:projects:finance"), false);
});

test("N103 · se carga el primero de los scripts con defer, antes de app.js, y se publica", () => {
  const html = read("index.html");
  const primero = html.indexOf("<script defer src=");
  assert.equal(html.search(/<script defer src="solo-mirar\.js\?v=(?:20261208n103b|20261208n103)"><\/script>/), primero, "el primero con defer");
  assert.ok(html.indexOf("solo-mirar.js") < html.indexOf('<script defer src="app.js'));
  assert.match(html, /<link rel="stylesheet" href="solo-mirar\.css\?v=20261208n103" \/>/);
  for (const f of ["solo-mirar.js", "solo-mirar.css"]) {
    assert.match(read("tools/build-public-site.mjs"), new RegExp(`^ {2}"${f.replace(".", "\\.")}",$`, "m"));
    assert.match(read("service-worker.js"), new RegExp(`^ {2}"\\./${f.replace(".", "\\.")}",$`, "m"));
  }
});

test("N103 · envuelve los tres sitios por donde sale un dato y la tarjeta va tras la bandera", () => {
  const js = read("solo-mirar.js");
  assert.match(js, /proto\.setItem = function setItemSoloMirar/);
  assert.match(js, /\["put", "add", "delete", "clear"\]\.forEach/);
  assert.match(js, /root\.fetch = envuelto;/);
  assert.match(js, /if \(activo\(\)\) \{\n {6}envolverAlmacenamiento\(\);\n {6}envolverIndexedDB\(\);\n {6}envolverFetch\(\);/, "sin candado al cargar, no se envuelve nada");
  assert.match(js, /const v3 = html\.dataset\.v3 === "1" && html\.dataset\.tema === "v2";/);
  assert.doesNotMatch(read("app.js"), /solo-mirar|SoloMirar/, "no toca app.js");
  const css = read("solo-mirar.css");
  assert.match(css, /\.solo-mirar-icono \{[^}]*min-height: 0;/);
  assert.match(css, /\.solo-mirar-quitar input,\n\.solo-mirar-poner input \{[^}]*min-height: 44px;/);
});

// 8/12 (arreglo): anotar un bloqueo en la salud de la app escribe en localStorage y volvía a bloquear y anotar, hasta agotar la pila en
// cada escritura: con el candado, abrir la app tardaba 10-15 s. La guarda deja una sola anotación por bloqueo y la escritura sigue fallando.
test("N103 · un bloqueo se anota una vez, sin recursión, y la escritura sigue bloqueada", () => {
  const vm = require("node:vm");
  const datos = new Map([["solo-mirar", JSON.stringify({ activo: true, pin: "1234" })]]);
  class Storage {
    getItem(k) { return datos.has(k) ? datos.get(k) : null; }
    setItem(k, v) { datos.set(k, String(v)); }
    removeItem(k) { datos.delete(k); }
    clear() { datos.clear(); }
  }
  const localStorage = new Storage();
  let anotaciones = 0;
  const doc = { readyState: "loading", addEventListener() {}, getElementById() { return null; }, documentElement: { dataset: {}, toggleAttribute() {} } };
  const root = { Storage, localStorage, document: doc, addEventListener() {}, DOMException: class extends Error { constructor(m, n) { super(m); this.name = n; } },
    FinanceE18Health: { record() { anotaciones += 1; localStorage.setItem("salud", "x"); } } };
  root.globalThis = root;
  vm.runInNewContext(read("solo-mirar.js"), root);
  assert.throws(() => localStorage.setItem("financeDashboard:x", "1"), (e) => e.name === "NotAllowedError");
  assert.equal(anotaciones, 1, "una sola anotación, no una por nivel de pila");
  assert.equal(datos.has("financeDashboard:x"), false);
  assert.equal(datos.has("salud"), false, "la anotación tampoco se guarda con el candado");
});
