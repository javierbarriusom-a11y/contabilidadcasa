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

test("N27-A (arreglado en N28) · el comercio del día a día (supermercado, gasolinera) ya no sale como «recibo» y el total es el de los recibos reales", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  const desvios = [];
  for (const seed of SEMILLAS) {
    const h = generateBankStatement({ seed });
    const { vivos, r } = medir(ctx, h);
    assert.equal(vivos["supermercado"], undefined, `semilla ${seed}: el supermercado suma 8-12 compras al mes, no es un recibo`);
    assert.equal(vivos["gasolinera"], undefined, `semilla ${seed}: la gasolinera suma 2-4 compras al mes, no es un recibo`);
    // El total del motor frente a la suma de lo que de verdad es recibo (media de los últimos seis meses de cada uno, como hace el motor).
    const reales = Object.values(h.truth).filter((t) => t.esperado.recibo).map((t) => t.id);
    const verdad = reales.reduce((suma, id) => suma + (vivos[id]?.[0]?.mediaMes || 0), 0);
    desvios.push(Math.abs(r.totalMes - verdad) / verdad);
  }
  // Lo único que puede separar el total de la verdad es un Bizum frecuente que cumple «casi todos los meses» (N27-D, medido abajo).
  assert.ok(Math.max(...desvios) < 0.05, `desvío máximo del total frente a los recibos reales: ${(Math.max(...desvios) * 100).toFixed(1)} %`);
});

test("N28 · lo que sí es consumo no entra, pero un recibo con un cargo extra suelto sigue entrando (media de cargos por mes ≤ 1,5)", () => {
  const R = require("../canonical-recibos.js");
  const mov = (date, amount) => ({ key: "g|x", label: "X", date, amount });
  const meses = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];
  const conExtra = meses.flatMap((m, i) => (i === 2 ? [mov(`${m}-05`, -30), mov(`${m}-20`, -30)] : [mov(`${m}-05`, -30)]));
  assert.equal(R.recibos(conExtra, "2026-11-20").recibos.length, 1, "un mes con dos cargos entre cinco: media 1,2");
  const dosAlMes = meses.flatMap((m) => [mov(`${m}-05`, -20), mov(`${m}-20`, -20)]);
  assert.equal(R.recibos(dosAlMes, "2026-11-20").recibos.length, 0, "dos compras cada mes: media 2, es consumo");
});

test("N27-B (arreglado en N28) · un recibo cuyo concepto lleva el mes en letras se detecta como uno solo", async () => {
  const { generateBankStatement } = await generador();
  const ctx = contexto();
  for (const seed of SEMILLAS) {
    const { vivos } = medir(ctx, generateBankStatement({ seed }));
    assert.equal((vivos["comunidad-con-mes"] || []).length, 1, `semilla ${seed}: «RECIBO COMUNIDAD PROPIETARIOS <mes>» es un recibo`);
  }
});

test("N28 · solo se quitan los meses escritos enteros: una abreviatura o una palabra que los contiene no fusiona conceptos distintos", () => {
  const ctx = contexto();
  const k = (movement) => ctx.movV2RecibosClave({ amount: -10, movement, details: "" });
  assert.equal(k("RECIBO COMUNIDAD ENERO"), k("RECIBO COMUNIDAD DICIEMBRE"));
  assert.equal(k("RECIBO COMUNIDAD NOVIEMBRE 2026"), k("RECIBO COMUNIDAD ABRIL 2027"));
  assert.notEqual(k("PAGO MAR"), k("PAGO MAY"), "«mar» y «may» pueden ser parte de otro nombre");
  assert.notEqual(k("MAYORISTA LUZ"), k("MAYOR LUZ"), "«mayo» dentro de otra palabra no se toca");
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
