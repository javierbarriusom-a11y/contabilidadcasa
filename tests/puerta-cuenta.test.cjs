// La decisión de abrir la app o pasar antes por el cambio de cuenta. Datos ficticios. La app aún no lo carga.
const test = require("node:test");
const assert = require("node:assert/strict");
const { decidir, CAMBIO_EN_CURSO, DUENO_DEL_DISPOSITIVO } = require("../puerta-cuenta.js");
const fs = require("node:fs");
const path = require("node:path");

const SESION = "sb-zz-auth-token";
const sesionDe = (id) => JSON.stringify({ access_token: "ficticio", user: { id } });
const almacen = (datos, leidas = []) => ({ getItem: (clave) => { leidas.push(clave); return Object.hasOwn(datos, clave) ? datos[clave] : null; }, setItem() { throw new Error("no debe escribir"); }, removeItem() { throw new Error("no debe borrar"); } });
const ver = (datos, url = {}) => decidir({ storage: almacen(datos), proyecto: "zz", url, estadoSesion: "validada", usuarioValidado: "A" });

test("puerta · pasa solo si quien tiene la sesión es quien consta, y está validada", () => {
  const pasa = { pasa: true, motivo: "" };
  assert.deepEqual(ver({ [SESION]: sesionDe("A"), [DUENO_DEL_DISPOSITIVO]: "A" }), pasa);
  assert.equal(ver({ [DUENO_DEL_DISPOSITIVO]: "A" }).motivo, "sin-sesion");
  assert.equal(ver({}).motivo, "sin-sesion");
  assert.deepEqual(ver({ [SESION]: sesionDe("B"), [DUENO_DEL_DISPOSITIVO]: "A" }), { pasa: false, motivo: "otra-cuenta" });
});

test("puerta · sin dueña anotada no pasa, aunque la marca de #971 diga que es la misma: la confirma la página de cambio", () => {
  assert.equal(ver({ [SESION]: sesionDe("A") }).motivo, "sin-dueno");
  assert.equal(ver({ [SESION]: sesionDe("A"), "pestana-copia": "1|A|si" }).motivo, "sin-dueno");
});

test("puerta · un cambio a medias manda sobre todo lo demás, aunque su anotación no se entienda", () => {
  for (const marca of ["", "{", '{"op":"1","de":"A","a":"B"}']) assert.equal(ver({ [CAMBIO_EN_CURSO]: marca, [SESION]: sesionDe("A"), [DUENO_DEL_DISPOSITIVO]: "A" }).motivo, "a-medias");
});

test("puerta · el enlace de un correo no abre la app; otros enlaces sí", () => {
  const mia = { [SESION]: sesionDe("A"), [DUENO_DEL_DISPOSITIVO]: "A" };
  for (const url of [{ hash: "#access_token=x&refresh_token=y&type=signup" }, { search: "?code=x" }, { search: "?token_hash=x&type=email" }]) assert.equal(ver(mia, url).motivo, "correo");
  for (const url of [{ hash: "#registrar", search: "?tema=clasico" }, { hash: "#nocode=1" }, { hash: "", search: "" }]) assert.equal(ver(mia, url).pasa, true);
});

test("puerta · ante la duda no pasa: sesión ilegible o navegador que no deja leer", () => {
  for (const texto of ["", "{", "null", "{}", '{"user":{}}', '{"user":{"id":""}}', '{"user":{"id":7}}']) assert.equal(ver({ [SESION]: texto, [DUENO_DEL_DISPOSITIVO]: "A" }).motivo, "sesion-ilegible", texto);
  const negado = { getItem() { throw new Error("denegado"); } };
  assert.deepEqual(decidir({ storage: negado, proyecto: "zz", url: {} }), { pasa: false, motivo: "sin-lectura" });
  assert.throws(() => decidir({ storage: almacen({}), url: {} }), TypeError);
});

test("puerta · la sesión de otro proyecto en el mismo origen no cuenta", () => {
  assert.equal(ver({ "sb-otro-auth-token": sesionDe("B"), [DUENO_DEL_DISPOSITIVO]: "A" }).motivo, "sin-sesion");
});

test("puerta · no lee ningún dato y usa las mismas anotaciones que el núcleo", () => {
  const leidas = [];
  decidir({ storage: almacen({ [SESION]: sesionDe("A"), [DUENO_DEL_DISPOSITIVO]: "A", expenseActuals: "{}" }, leidas), proyecto: "zz", url: {} });
  assert.deepEqual(leidas, [CAMBIO_EN_CURSO, SESION, DUENO_DEL_DISPOSITIVO]);
  const nucleo = fs.readFileSync(path.join(__dirname, "..", "cuenta-apartada.js"), "utf8");
  assert.ok(nucleo.includes(`CAMBIO_EN_CURSO = "${CAMBIO_EN_CURSO}"`) && nucleo.includes(`DUENO_DEL_DISPOSITIVO = "${DUENO_DEL_DISPOSITIVO}"`));
});

test("puerta · la app todavía no la carga", () => {
  assert.ok(!fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").includes("puerta-cuenta"));
});

test("puerta · sesión validada, sin red, cerrada, rechazada y respuesta tardía", () => {
  const mirar = (estadoSesion, usuarioValidado, local = "A") => decidir({
    storage: almacen({ [SESION]: sesionDe(local), [DUENO_DEL_DISPOSITIVO]: "A" }),
    proyecto: "zz", estadoSesion, usuarioValidado,
  });
  assert.equal(mirar("sin-red").pasa, true);
  assert.equal(mirar("sin-red", undefined, "B").pasa, false);
  assert.equal(mirar("cerrada", "A").motivo, "sin-sesion");
  assert.equal(mirar("rechazada", "A").motivo, "sesion-rechazada");
  assert.equal(mirar("validada", "B").motivo, "otra-cuenta");
  for (const estado of [undefined, "pendiente", "error", "validada"]) assert.equal(mirar(estado).pasa, false);
});
