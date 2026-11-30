// N27 (30/11/2026, D-N67) · precisión de «Recibos que se repiten» (N19) y del nombre limpio del comercio (N20) con un hogar FICTICIO escrito como
// un banco y con la verdad conocida (`tools/synthetic-bank-statement.mjs`). Datos inventados: mide si los motores hacen lo que su autor
// imaginó con conceptos con ruido («COMPRA TARJ. NETFLIX.COM 4512 08/11»), NO lo que escribe el banco del hogar (eso lo mide el informe de N26).
//
// Dos tipos de comprobación, y se distinguen en el nombre:
//   - las que fijan lo que SÍ debe funcionar (no se aflojan para dar verde);
//   - las que fijan una LIMITACIÓN CONOCIDA (medida aquí, documentada en PROJECT_STATE): si algún día se arregla, la prueba falla y obliga a
//     actualizar el documento en lugar de dejar una limitación que ya no existe.
// El código que se prueba es el de la app: las dos funciones de `views/movimientos-v2.js` y `app.js` se sacan de su texto, no se copian.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const raiz = path.resolve(__dirname, "..");
const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const app = codigoApp();
const vista = leer("views/movimientos-v2.js");

function extraer(texto, nombre) {
  const inicio = texto.indexOf(`function ${nombre}(`);
  assert.ok(inicio >= 0, `No existe la función ${nombre}`);
  let paren = 0;
  let cuerpo = -1;
  for (let i = texto.indexOf("(", inicio); i < texto.length; i += 1) {
    if (texto[i] === "(") paren += 1;
    else if (texto[i] === ")") {
      paren -= 1;
      if (paren === 0) { cuerpo = texto.indexOf("{", i); break; }
    }
  }
  let nivel = 0;
  for (let i = cuerpo; i < texto.length; i += 1) {
    if (texto[i] === "{") nivel += 1;
    else if (texto[i] === "}") { nivel -= 1; if (nivel === 0) return texto.slice(inicio, i + 1); }
  }
  throw new Error(`La función ${nombre} no cierra`);
}

function contexto() {
  const ctx = {};
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  ["canonical-comercios.js", "canonical-pattern-rules.js", "canonical-recibos.js"].forEach((f) => vm.runInContext(leer(f), ctx));
  vm.runInContext(extraer(app, "normalizedText"), ctx);
  vm.runInContext(extraer(app, "movementDisplayName"), ctx);
  vm.runInContext(extraer(vista, "movV2RecibosClave"), ctx);
  vm.runInContext(`const movV2NombresCache = new Map(); ${extraer(vista, "movV2NombreLimpio")}`, ctx);
  return ctx;
}

/** Pasa un hogar sintético por los dos motores tal como lo hace la pantalla y devuelve lo detectado por caso. */
function medir(ctx, hogar) {
  const casosDeClave = new Map();
  const movs = hogar.movements.map((m) => {
    const key = ctx.movV2RecibosClave(m);
    const c = casosDeClave.get(key) || {};
    c[m.caso] = (c[m.caso] || 0) + 1;
    casosDeClave.set(key, c);
    return { key, label: ctx.movementDisplayName(m), date: m.date, amount: m.amount };
  });
  const r = ctx.FinanceCanonicalRecibos.recibos(movs, hogar.hoy);
  const casoDe = (key) => Object.entries(casosDeClave.get(key)).sort((a, b) => b[1] - a[1])[0][0];
  const vivos = {};
  const parados = new Set();
  r.recibos.forEach((x) => { (vivos[casoDe(x.key)] ||= []).push(x); });
  r.parados.forEach((x) => parados.add(casoDe(x.key)));
  const nombres = {};
  hogar.movements.forEach((m) => { (nombres[m.caso] ||= new Set()).add(ctx.movV2NombreLimpio(m)); });
  return { r, vivos, parados, nombres };
}

const SEMILLAS = Array.from({ length: 30 }, (_, i) => i + 1);
let modulo;
async function generador() {
  modulo ||= await import(pathToFileURL(path.join(raiz, "tools/synthetic-bank-statement.mjs")).href);
  return modulo;
}

test("el hogar sintético es determinista y trae la verdad conocida de cada caso", async () => {
  const { generateBankStatement } = await generador();
  const a = generateBankStatement({ seed: 7 });
  const b = generateBankStatement({ seed: 7 });
  assert.deepEqual(a.movements, b.movements);
  assert.notDeepEqual(a.movements, generateBankStatement({ seed: 8 }).movements);
  assert.ok(Object.keys(a.truth).length >= 12);
  // Lo que aún no ha pasado no está en el extracto, y los conceptos llevan ruido de banco (cifras y fechas).
  assert.ok(a.movements.every((m) => m.date <= a.hoy));
  assert.ok(a.movements.some((m) => /\d{2}\/\d{2}/.test(m.movement)));
});

test("N19 · todos los recibos reales salen, en las 30 semillas", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  for (const seed of SEMILLAS) {
    const { vivos } = medir(ctx, generateBankStatement({ seed }));
    for (const id of ["gimnasio", "netflix-sube", "spotify", "luz", "movil-sube", "seguro-hogar", "alquiler", "cargo-nuevo"]) {
      assert.equal((vivos[id] || []).length, 1, `semilla ${seed}: «${id}» debe salir una sola vez como recibo`);
    }
  }
});

test("N19 · las dos subidas reales se marcan y ningún recibo fijo se marca como subida", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  for (const seed of SEMILLAS) {
    const { vivos } = medir(ctx, generateBankStatement({ seed }));
    assert.equal(vivos["netflix-sube"][0].subida, true, `semilla ${seed}: Netflix sube un 7,7 %`);
    assert.equal(vivos["movil-sube"][0].subida, true, `semilla ${seed}: el móvil sube un 10,9 %`);
    for (const id of ["gimnasio", "spotify", "seguro-hogar", "alquiler"]) {
      assert.equal(vivos[id][0].subida, false, `semilla ${seed}: «${id}» no ha subido`);
    }
  }
});

test("N19 · «nuevo» y «dejó de llegar» aciertan; un ingreso no es un recibo", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  for (const seed of SEMILLAS) {
    const { vivos, parados } = medir(ctx, generateBankStatement({ seed }));
    assert.equal(vivos["cargo-nuevo"][0].nuevo, true, `semilla ${seed}`);
    assert.deepEqual(Object.keys(vivos).filter((id) => vivos[id][0].nuevo), ["cargo-nuevo"], `semilla ${seed}: solo el cargo nuevo es nuevo`);
    assert.ok(parados.has("cargo-que-paro"), `semilla ${seed}: el cargo que paró sale como «dejó de llegar»`);
    assert.equal(vivos["cargo-que-paro"], undefined);
    assert.equal(vivos["nomina"], undefined, "un ingreso no es un recibo");
  }
});

test("N19 · la luz (variable) se reconoce como «cambia cada mes» en casi todas las semillas y rara vez sale como «subida» (límite medido, no cero)", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  let falsas = 0;
  let variables = 0;
  for (const seed of SEMILLAS) {
    const { vivos } = medir(ctx, generateBankStatement({ seed }));
    if (vivos["luz"][0].subida) falsas += 1;
    if (vivos["luz"][0].variable) variables += 1;
  }
  // Con solo tres meses previos, una luz de dispersión alta puede salir con tres parecidos por azar: entonces ni es «variable» ni se
  // libra de «subida». Medido en 50 semillas: 4 «subida» falsas (8 %). Los umbrales son los que se defienden, no los que dan verde:
  // más de una de cada cuatro falsas, o menos de tres de cada cuatro reconocidas, sería una regresión de la regla «lo variable no sube».
  assert.ok(falsas / SEMILLAS.length <= 0.25, `${falsas} de ${SEMILLAS.length} semillas marcan subida en una luz variable`);
  assert.ok(variables / SEMILLAS.length >= 0.75, `solo ${variables} de ${SEMILLAS.length} semillas reconocen la luz como variable`);
});

test("LIMITACIÓN CONOCIDA N27-A · el comercio del día a día (supermercado, gasolinera) sale como «recibo» y pesa en el total", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  let conFalsos = 0;
  const pesos = [];
  for (const seed of SEMILLAS) {
    const { vivos, r } = medir(ctx, generateBankStatement({ seed }));
    const falsos = ["supermercado", "gasolinera"].filter((id) => vivos[id]);
    if (falsos.length === 2) conFalsos += 1;
    pesos.push(falsos.reduce((s, id) => s + vivos[id][0].mediaMes, 0) / r.totalMes);
  }
  // Hoy el motor suma por mes y por concepto: muchas compras al mes del mismo comercio son un «recibo que cambia cada mes». Si esto
  // deja de ser cierto (p. ej. al exigir como mucho ~1,5 cargos por mes), esta prueba falla: actualizad PROJECT_STATE y N28.
  assert.equal(conFalsos, SEMILLAS.length, "los dos comercios salen como recibo en todas las semillas");
  const media = pesos.reduce((s, x) => s + x, 0) / pesos.length;
  assert.ok(media > 0.2 && media < 0.45, `peso medio de lo falso en «lo que os llega cada mes»: ${(media * 100).toFixed(1)} %`);
});

test("LIMITACIÓN CONOCIDA N27-D · un Bizum a una persona, la mitad de los meses, a veces sale como «recibo»", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  let salen = 0;
  for (const seed of SEMILLAS) {
    if (medir(ctx, generateBankStatement({ seed })).vivos["bizum-persona"]) salen += 1;
  }
  // El motor agrupa por concepto y no distingue a quién se paga: un pago frecuente a la misma persona cumple «casi todos los meses».
  // Puede ser un alquiler de verdad (entonces acierta) o una cena que se repite (entonces no): la pantalla no puede saberlo. Se mide
  // para que se sepa que ocurre; no se afirma que sea un fallo.
  assert.ok(salen > 0 && salen < SEMILLAS.length, `${salen} de ${SEMILLAS.length} semillas`);
});

test("LIMITACIÓN CONOCIDA N27-B · un recibo cuyo concepto lleva el mes en letras no se detecta", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  const { vivos, parados } = medir(ctx, generateBankStatement({ seed: 1 }));
  // «RECIBO COMUNIDAD PROPIETARIOS NOVIEMBRE» → cada mes es un concepto distinto, ninguno llega a tres meses.
  assert.equal(vivos["comunidad-con-mes"], undefined);
  assert.equal(parados.has("comunidad-con-mes"), false);
});

test("N20 · el nombre limpio reconoce las compras con tarjeta y no inventa uno para una persona ni un ingreso", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  const { nombres } = medir(ctx, generateBankStatement({ seed: 1 }));
  assert.deepEqual([...nombres["netflix-sube"]], ["Netflix"]);
  assert.deepEqual([...nombres["spotify"]], ["Spotify"]);
  assert.deepEqual([...nombres["supermercado"]], ["Mercadona"]);
  assert.deepEqual([...nombres["gasolinera"]], ["Repsol"]);
  assert.deepEqual([...nombres["bizum-persona"]], [""], "un Bizum a una persona que se llama como un comercio no es un comercio");
  assert.deepEqual([...nombres["nomina"]], [""], "un ingreso no tiene nombre de comercio");
});

test("N27-C (el hogar, 30/11: «sí a C») · un «RECIBO …» de una entidad del diccionario recibe nombre limpio; un Bizum o una transferencia, no", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  const { nombres } = medir(ctx, generateBankStatement({ seed: 1 }));
  // Antes de este cambio, `typeOf` marcaba como «recibo» cualquier concepto con esa palabra y N20 los dejaba sin nombre: 0 de 3 frente
  // a 4 de 4 en compras con tarjeta, y son justo los que se repiten cada mes.
  assert.deepEqual([...nombres["luz"]], ["Iberdrola"]);
  assert.deepEqual([...nombres["movil-sube"]], ["Movistar"]);
  assert.deepEqual([...nombres["seguro-hogar"]], ["Mapfre"]);
  assert.deepEqual([...nombres["bizum-persona"]], [""], "sigue sin nombre: puede ser una persona");
  const fila = (movement) => ({ movement, details: "", amount: -50, date: "2026-11-01" });
  assert.equal(ctx.movV2NombreLimpio(fila("TRANSFERENCIA A MOVISTAR")), "", "una transferencia sigue sin nombre");
  assert.equal(ctx.movV2NombreLimpio({ ...fila("RECIBO IBERDROLA CLIENTES SAU"), amount: 50 }), "", "un ingreso no tiene nombre de comercio");
});
