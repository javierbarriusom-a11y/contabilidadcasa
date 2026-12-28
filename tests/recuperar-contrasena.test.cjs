const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const R = require("../recuperar-contrasena.js");
const N = require("../nueva-contrasena.js");

test("el enlace lleva a su página, sin nada de la dirección actual", () => {
  assert.equal(R.pagina("https://a.test/casa/?tema=v2#ajustes?x=/y"), "https://a.test/casa/nueva-contrasena.html");
  assert.equal(R.pagina("https://a.test/casa/index.html#home"), "https://a.test/casa/nueva-contrasena.html");
});

test("pedirlo: sin email no llama; no dice si la cuenta existe; distingue la espera del fallo", async () => {
  const llamadas = [];
  const cliente = (respuesta) => ({ auth: { resetPasswordForEmail: async (...que) => { llamadas.push(que); if (respuesta instanceof Error) throw respuesta; return respuesta; } } });
  assert.deepEqual(await R.pedir(cliente({}), "", "https://a.test/"), R.TEXTO.falta);
  assert.equal(llamadas.length, 0);
  assert.deepEqual(await R.pedir(cliente({ error: null }), "a@a.test", "https://a.test/"), R.TEXTO.enviado);
  assert.deepEqual(llamadas, [["a@a.test", { redirectTo: "https://a.test/nueva-contrasena.html" }]]);
  assert.deepEqual(await R.pedir(cliente({ error: { status: 429 } }), "a@a.test", "https://a.test/"), R.TEXTO.espera);
  for (const mal of [{ error: { status: 500 } }, new TypeError("red")]) assert.deepEqual(await R.pedir(cliente(mal), "a@a.test", "https://a.test/"), R.TEXTO.fallo);
});

test("solo vale un enlace de recuperación con sus dos credenciales", () => {
  assert.deepEqual(N.delEnlace("#access_token=a&refresh_token=b&type=recovery"), { access_token: "a", refresh_token: "b" });
  for (const no of ["", "#home", "#access_token=a&refresh_token=b&type=signup", "#access_token=a&type=recovery", "#error=access_denied&error_code=otp_expired"]) assert.equal(N.delEnlace(no), null, no);
});

test("si no se acepta, dice por qué; un fallo de red no es un enlace caducado", () => {
  assert.match(N.porque({ name: "AuthRetryableFetchError", status: 0 }), /conexión/);
  assert.match(N.porque({ code: "same_password", status: 422 }), /misma/);
  assert.match(N.porque({ code: "weak_password", status: 422 }), /larga/);
  assert.match(N.porque({ status: 422, message: "Password should be at least 6 characters." }), /larga/);
  assert.match(N.porque({ status: 422, message: "New password should be different from the old password." }), /misma/);
  assert.equal(N.porque({ status: 403 }), null);
  assert.match(N.porque({ status: 418 }), /No se ha podido/);
});

test("la página no carga la app ni guarda la sesión", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "nueva-contrasena.html"), "utf8"), js = fs.readFileSync(path.join(__dirname, "..", "nueva-contrasena.js"), "utf8");
  assert.ok(html.indexOf("history.replaceState") < html.indexOf("<style>"), "la dirección se limpia antes de cargar nada");
  assert.doesNotMatch(html, /<script[^>]*\ssrc=|<link/);
  assert.deepEqual([...html.matchAll(/\["\w+", "([^"?]+)[^"]*"\]/g)].map(([, src]) => src), ["vendor/supabase-js-2.117.2.umd.js", "supabase-config.js", "nueva-contrasena.js"]);
  assert.match(js, /persistSession: false/);
  assert.doesNotMatch(js, /localStorage|sessionStorage|indexedDB|console\./);
});
