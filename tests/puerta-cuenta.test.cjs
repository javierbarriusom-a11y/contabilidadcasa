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

function ventanaDePrueba(validar) {
  const ventana = new EventTarget();
  ventana.document = new EventTarget();
  const datos = { [SESION]: sesionDe("A"), [DUENO_DEL_DISPOSITIVO]: "A" };
  ventana.localStorage = almacen(datos);
  const vista = { visible: false };
  const control = require("../puerta-cuenta.js").vigilar({ ventana, proyecto: "zz", titular: "A", validar,
    tapar() { vista.visible = false; }, mostrar(turno) { vista.visible = true; vista.turno = turno; } });
  return { control, datos, vista, ventana };
}
const validaA = () => ({ estadoSesion: "validada", usuarioValidado: "A" });

test("pestaña · no reutiliza una respuesta tras ocultar y volver", async () => {
  const respuestas = [];
  const { control, vista, ventana } = ventanaDePrueba(() => new Promise((ok) => respuestas.push(ok)));
  const primera = control.comprobar();
  ventana.dispatchEvent(new Event("pagehide"));
  const segunda = control.comprobar();
  respuestas[1](validaA());
  assert.equal(await segunda, true);
  respuestas[0]({ estadoSesion: "rechazada" });
  assert.equal(await primera, false);
  assert.equal(control.permite(vista.turno), true);
  control.retirar();
  assert.equal(vista.visible, false);
  assert.equal(await control.comprobar(), false);
});

test("pestaña · rechazada no se reabre al perder la red", async () => {
  let estadoSesion = "rechazada";
  const { control, vista } = ventanaDePrueba(() => ({ estadoSesion }));
  assert.equal(await control.comprobar(), false);
  estadoSesion = "sin-red";
  assert.equal(await control.comprobar(), false);
  assert.equal(vista.visible, false);
});

test("pestaña · invalida lecturas tardías antes de recibir storage", async () => {
  for (const [clave, valor] of [[SESION, sesionDe("B")], [DUENO_DEL_DISPOSITIVO, "B"], [CAMBIO_EN_CURSO, "{}"]]) {
    const { control, datos, vista } = ventanaDePrueba(validaA);
    assert.ok(await control.comprobar());
    datos[clave] = valor;
    assert.equal(control.permite(vista.turno), false);
    assert.equal(vista.visible, false);
  }
});

test("pestaña · renovar el acceso de la misma titular no retira la vista; salir o cambiar, sí", async () => {
  for (const [valor, sigue] of [[sesionDe("A") + " ", true], [sesionDe("B"), false], [null, false]]) {
    const { control, datos, vista, ventana } = ventanaDePrueba(validaA);
    await control.comprobar();
    if (valor === null) delete datos[SESION]; else datos[SESION] = valor;
    ventana.dispatchEvent(Object.assign(new Event("storage"), { key: SESION, newValue: valor }));
    assert.equal(control.permite(vista.turno), sigue);
    assert.equal(vista.visible, sigue);
  }
});

test("pestaña · solo el último turno validado puede entregar un justificante", async () => {
  const { control, vista } = ventanaDePrueba(validaA);
  await control.comprobar();
  const anterior = vista.turno;
  await control.comprobar();
  assert.equal(control.permite(anterior), false);
  assert.equal(control.permite(vista.turno), true);
});

test("justificantes · no devuelve una lectura si cambia el libro mientras se espera", async () => {
  const { control, vista } = ventanaDePrueba(validaA);
  await control.comprobar();
  let libro = "uno", resolver;
  const acceso = control.justificantes(vista.turno, () => libro, {
    get: () => new Promise((ok) => { resolver = ok; }),
  });
  const peticion = acceso.leer("mismo-id");
  libro = "dos";
  resolver("privado");
  await assert.rejects(peticion, /bloqueado/);
  await assert.rejects(acceso.quitar("mismo-id"), /bloqueado/);
  assert.throws(() => control.justificantes(vista.turno, () => "", {}), /bloqueado/);
});

test("justificantes · se descarta la respuesta después de salir de la cuenta", async () => {
  const { control, vista, datos } = ventanaDePrueba(validaA);
  await control.comprobar();
  const acceso = control.justificantes(vista.turno, () => "libro", {
    get: async () => { delete datos[SESION]; return "privado"; },
  });
  await assert.rejects(acceso.leer("mismo-id"), /bloqueado/);
  assert.equal(vista.visible, false);
});
