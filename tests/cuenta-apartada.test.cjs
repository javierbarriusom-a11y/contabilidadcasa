"use strict";
// Núcleo de «apartar los datos al cambiar de cuenta» (27/12/2026, docs/CUENTAS_APARTADAS_DISENO_2026-12-27.md, #975). Valores FICTICIOS. La app no carga el módulo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const C = require("../cuenta-apartada.js");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const RAIZ = path.join(__dirname, "..");
const clon = (v) => (v === undefined ? undefined : structuredClone(v));
const AJENAS = { "sb-ficticio-auth-token": "credencial", "otra-web": "de otro sitio", "projects-de-otra": "no es nuestra", "juego:partida": "3" };
const APARATO = { "tema-preferencia": "tabler", "ocultar-cifras": "1", "solo-mirar": "candado" };
const DE_A = { "projects:Libro A.xlsx": "[1]", "seriesOverrides:demo": "{a}", "month-letters:demo:antes-de-sincronizar": "carta de A", "financeDashboard:workbookOverride:v1": "libro de A", "pestana-copia": "1|cuenta-a|si",
  "financeDashboard:durableOutbox:v1:cuenta-a:x": "{pendiente}", "historial-cambios": "[a]", "migration:variable-operational-may-2026-zero-v1:demo": "1" };
const DE_B = { "projects:demo": "[2]", "payslips:demo": "[b]" };

let n = 0; // cada operación, con su identificador y su hora
/** `disco` y `bd` sobreviven al cierre. Tras `vida` escrituras el proceso muere: nada más se escribe. `limite`, la cuota de `localStorage`. */
function aparato(disco, bd, { vida = Infinity, limite = Infinity, sesion = () => "cuenta-b", antes = () => {}, muda = false, almacen = {} } = {}) {
  let hechas = 0;
  const viva = () => { hechas += 1; if (hechas > vida) throw new Error("proceso muerto"); };
  const ocupa = () => Object.entries(disco).reduce((t, [k, v]) => t + k.length + v.length, 0);
  const storage = {
    get length() { return Object.keys(disco).length; },
    key: (i) => Object.keys(disco)[i] ?? null,
    getItem: (k) => (Object.hasOwn(disco, k) ? disco[k] : null),
    setItem: (k, v) => {
      viva();
      if (muda) return;
      const previo = disco[k];
      disco[k] = String(v);
      if (ocupa() <= limite) return;
      if (previo === undefined) delete disco[k]; else disco[k] = previo;
      throw new Error("QuotaExceededError");
    },
    removeItem: (k) => { viva(); if (!muda) delete disco[k]; },
  };
  const base = {
    leer: async (donde, id) => { antes("leer", donde); return clon(bd[donde][id]); },
    listar: async (donde) => Object.values(clon(bd[donde])),
    escribir: async ({ poner = [], anadir = [], quitar = [] }) => {
      antes("escribir", poner[0]?.[0]);
      viva(); // una transacción: entra todo o nada
      if (anadir.some(([donde, valor]) => bd[donde][valor.id])) throw new Error("ConstraintError");
      anadir.forEach(([donde, valor]) => { bd[donde][valor.id] = clon(valor); });
      poner.forEach(([donde, valor]) => { bd[donde][valor.id] = clon(valor); });
      quitar.forEach(([donde, id]) => { delete bd[donde][id]; });
    },
  };
  const c = C.crear({ storage, almacen: { ...base, ...almacen }, sesion, ahora: () => `2026-12-27T${String(n).padStart(9, "0")}Z`, nuevaId: () => { n += 1; return `op-${n}`; } });
  return { c, escrituras: () => hechas };
}
const vacia = () => ({ apartados: {}, diario: {}, entregas: {} });
const deTipo = (disco, tipo) => Object.fromEntries(Object.entries(disco).filter(([k]) => C.clase(k) === tipo));
const propias = (disco) => deTipo(disco, "propia");
const inicio = () => ({ ...AJENAS, ...APARATO, ...DE_A, [C.DUENO_DEL_DISPOSITIVO]: "cuenta-a" });
const intacto = (disco) => { assert.deepEqual(deTipo(disco, "ajena"), AJENAS); assert.deepEqual(deTipo(disco, "dispositivo"), APARATO); };
const titularDe = (bd, titular) => Object.values(bd.apartados).filter((x) => x.titular === titular);

test("A → B: lo de A queda apartado entero, B empieza sin nada y no se toca lo ajeno ni lo del aparato", async () => {
  const disco = inicio(), bd = vacia();
  assert.deepEqual(await aparato(disco, bd).c.cambiar({ a: "cuenta-b" }), { dueno: "cuenta-b", otraSesion: false });
  assert.deepEqual(propias(disco), {});
  assert.equal(disco[C.DUENO_DEL_DISPOSITIVO], "cuenta-b");
  assert.equal(disco[C.CAMBIO_EN_CURSO], undefined);
  intacto(disco);
  assert.deepEqual(titularDe(bd, "cuenta-a").map((x) => [x.datos, x.comprobado, x.tardias]), [[DE_A, true, []]]);
  assert.deepEqual(bd.diario, {});
  assert.equal(JSON.stringify(bd).includes("credencial"), false, "la sesión no se copia");
});

test("A → B → A → B: cada una recupera lo suyo byte a byte, y lo repuesto deja de estar apartado", async () => {
  const disco = inicio(), bd = vacia();
  await aparato(disco, bd).c.cambiar({ a: "cuenta-b" });
  Object.assign(disco, DE_B);
  await aparato(disco, bd, { sesion: () => "cuenta-a" }).c.cambiar({ a: "cuenta-a" });
  assert.deepEqual(propias(disco), DE_A);
  assert.deepEqual(Object.values(bd.apartados).map((x) => x.titular), ["cuenta-b"]);
  await aparato(disco, bd).c.cambiar({ a: "cuenta-b" });
  assert.deepEqual(propias(disco), DE_B);
  assert.deepEqual(titularDe(bd, "cuenta-a")[0].datos, DE_A);
  intacto(disco);
});

test("la misma cuenta no aparta nada; solo deja constancia de su dueña", async () => {
  const disco = { ...AJENAS, ...APARATO, ...DE_A }, bd = vacia();
  await aparato(disco, bd, { sesion: () => "cuenta-a" }).c.cambiar({ segun: "cuenta-a", a: "cuenta-a" });
  assert.deepEqual([propias(disco), disco[C.DUENO_DEL_DISPOSITIVO], bd], [DE_A, "cuenta-a", vacia()]);
});

test("dueña desconocida: se aparta sin asignarla, y no se repone a nadie", async () => {
  const disco = { ...AJENAS, ...APARATO, ...DE_A }, bd = vacia();
  await aparato(disco, bd).c.cambiar({ a: "cuenta-b" });
  assert.deepEqual([propias(disco), titularDe(bd, C.DESCONOCIDO)[0].datos], [{}, DE_A]);
  await aparato(disco, bd, { sesion: () => "cuenta-a" }).c.cambiar({ a: "cuenta-a" });
  assert.deepEqual(propias(disco), {});
  assert.equal(titularDe(bd, C.DESCONOCIDO).length, 1);
});

// El corte se prueba en TODAS las escrituras, no en una selección.
for (const conLoSuyo of [false, true]) {
  for (const vuelve of ["cuenta-b", "cuenta-a", "cuenta-c"]) {
    test(`corte en cada escritura (B ${conLoSuyo ? "con" : "sin"} lo suyo apartado) y al abrir está ${vuelve}: nadie ve lo ajeno y no se pierde nada`, async () => {
      const preparar = () => {
        const bd = vacia();
        if (conLoSuyo) bd.apartados.previo = { id: "previo", titular: "cuenta-b", creado: "2026-12-01", comprobado: true, datos: { ...DE_B }, inventario: C.inventario(DE_B), tardias: [] };
        return { disco: inicio(), bd };
      };
      const entero = preparar(), total = aparato(entero.disco, entero.bd);
      await total.c.cambiar({ a: "cuenta-b" });
      assert.ok(total.escrituras() >= 12);
      for (let vida = 0; vida < total.escrituras(); vida += 1) {
        const { disco, bd } = preparar();
        await assert.rejects(aparato(disco, bd, { vida }).c.cambiar({ a: "cuenta-b" }), C.NoCambiado);
        intacto(disco);
        if (vida > 0) assert.ok(disco[C.CAMBIO_EN_CURSO], `corte ${vida}: consta que está a medias`);
        const otra = aparato(disco, bd, { sesion: () => vuelve }).c;
        let queda = vida === 0 ? await otra.cambiar({ a: vuelve }) : await otra.reanudar();
        if (queda.otraSesion) queda = await otra.cambiar({ a: vuelve });
        assert.deepEqual(queda, { dueno: vuelve, otraSesion: false }, `corte ${vida}`);
        assert.deepEqual(propias(disco), { "cuenta-a": DE_A, "cuenta-b": conLoSuyo ? DE_B : {}, "cuenta-c": {} }[vuelve], `corte ${vida}`);
        if (vuelve !== "cuenta-a") assert.deepEqual(titularDe(bd, "cuenta-a").filter((x) => x.comprobado).map((x) => x.datos), [DE_A], `corte ${vida}: lo de A, una vez`);
        if (vuelve !== "cuenta-b" && conLoSuyo) assert.deepEqual(titularDe(bd, "cuenta-b").filter((x) => x.comprobado).map((x) => x.datos), [DE_B], `corte ${vida}: lo de B`);
        assert.deepEqual([bd.diario, disco[C.CAMBIO_EN_CURSO]], [{}, undefined]);
        intacto(disco);
      }
    });
  }
}

test("un segundo corte al reanudar tampoco pierde nada", async () => {
  for (let primera = 1; primera < 16; primera += 1) for (let segunda = 0; segunda < 16; segunda += 1) {
    const disco = inicio(), bd = vacia();
    bd.apartados.previo = { id: "previo", titular: "cuenta-b", creado: "2026-12-01", comprobado: true, datos: { ...DE_B }, inventario: C.inventario(DE_B), tardias: [] };
    await aparato(disco, bd, { vida: primera }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
    await aparato(disco, bd, { vida: segunda }).c.reanudar().catch(() => {});
    await aparato(disco, bd).c.reanudar();
    assert.deepEqual([propias(disco), titularDe(bd, "cuenta-a").map((x) => x.datos)], [DE_B, [DE_A]], `${primera}/${segunda}`);
  }
});

test("si no se puede apartar, no se ha tocado nada de A y se dice que no está a salvo", async () => {
  const motivo = async (opciones) => {
    const disco = inicio(), bd = vacia();
    const error = await aparato(disco, bd, opciones).c.cambiar({ a: "cuenta-b" }).catch((e) => e);
    assert.ok(error instanceof C.NoCambiado);
    assert.deepEqual([propias(disco), disco[C.DUENO_DEL_DISPOSITIVO], error.aSalvo], [DE_A, "cuenta-a", false]);
    return error.motivo;
  };
  const falla = async () => { throw new Error("QuotaExceededError"); };
  assert.equal(await motivo({ almacen: { escribir: falla } }), "apartar");
  assert.equal(await motivo({ almacen: { leer: falla } }), "comprobar");
  assert.equal(await motivo({ almacen: { leer: async () => undefined } }), "comprobar");
  assert.equal(await motivo({ almacen: { listar: falla } }), "comprobar");
  assert.equal(await motivo({ almacen: { leer: (() => { let v = 0; return async () => { v += 1; return v === 1 ? undefined : { datos: { ...DE_A, "projects:Libro A.xlsx": "[otra cosa]" } }; }; })() } }), "comprobar");
  assert.equal(await motivo({ limite: 10 }), "marca");
  assert.equal(await motivo({ muda: true }), "marca", "«Solo mirar» descarta las escrituras sin avisar");
});

test("si no cabe lo de B, lo de A está a salvo, sigue a medias y se puede reintentar", async () => {
  const disco = inicio(), bd = vacia(), grande = { "projects:demo": "x".repeat(5000) };
  bd.apartados.previo = { id: "previo", titular: "cuenta-b", creado: "2026-12-01", comprobado: true, datos: grande, inventario: C.inventario(grande), tardias: [] };
  const error = await aparato(disco, bd, { limite: 1500 }).c.cambiar({ a: "cuenta-b" }).catch((e) => e);
  assert.deepEqual([error.motivo, error.aSalvo, Boolean(disco[C.CAMBIO_EN_CURSO])], ["reponer", true, true]);
  await aparato(disco, bd).c.reanudar();
  assert.deepEqual([propias(disco), titularDe(bd, "cuenta-a")[0].datos], [grande, DE_A]);
});

test("otra pestaña de A escribe mientras se aparta: entra en la copia", async () => {
  const disco = inicio(), bd = vacia();
  let veces = 0;
  await aparato(disco, bd, { antes: (que) => { if (que === "leer" && !veces) { veces += 1; disco["projects:Libro A.xlsx"] = "[1,9]"; } } }).c.cambiar({ a: "cuenta-b" });
  assert.deepEqual([propias(disco), titularDe(bd, "cuenta-a")[0].datos], [{}, { ...DE_A, "projects:Libro A.xlsx": "[1,9]" }]);
});

test("si otra pestaña no para de escribir, no se cambia nada", async () => {
  const disco = inicio(), bd = vacia();
  let v = 0;
  const error = await aparato(disco, bd, { antes: (que) => { if (que === "leer") { v += 1; disco["projects:Libro A.xlsx"] = `[vez ${v}]`; } } }).c.cambiar({ a: "cuenta-b" }).catch((e) => e);
  assert.deepEqual([error.motivo, error.aSalvo, disco["projects:Libro A.xlsx"]], ["cambiado", false, `[vez ${v}]`]);
});

test("una pestaña congelada escribe después de apartar: se guarda con lo de A, B no lo ve, y al volver A se conserva para revisarlo", async () => {
  const disco = inicio(), bd = vacia();
  await aparato(disco, bd, { vida: 5 }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
  assert.equal(Object.values(bd.diario)[0].fase, "apartado");
  Object.assign(disco, { "projects:Libro A.xlsx": "[tarde]", "payslips:demo": "[nómina tardía]" });
  await aparato(disco, bd).c.reanudar();
  assert.deepEqual(propias(disco), {});
  const deA = titularDe(bd, "cuenta-a")[0];
  assert.deepEqual([deA.datos, deA.tardias.map((t) => [t.clave, t.valor])], [DE_A, [["projects:Libro A.xlsx", "[tarde]"], ["payslips:demo", "[nómina tardía]"]]]);
  await aparato(disco, bd, { sesion: () => "cuenta-a" }).c.cambiar({ a: "cuenta-a" });
  assert.deepEqual(propias(disco), DE_A);
  assert.equal(titularDe(bd, "cuenta-a")[0].tardias.length, 2);
  // y no se vuelve a reponer por encima de lo que A haga después
  disco["projects:Libro A.xlsx"] = "[posterior]";
  await aparato(disco, bd).c.cambiar({ a: "cuenta-b" });
  await aparato(disco, bd, { sesion: () => "cuenta-a" }).c.cambiar({ a: "cuenta-a" });
  assert.equal(disco["projects:Libro A.xlsx"], "[posterior]");
});

test("si mientras tanto entra C, o sale B, se avisa de que no se puede destapar", async () => {
  for (const ahora of ["cuenta-c", ""]) {
    const disco = inicio(), bd = vacia();
    assert.deepEqual(await aparato(disco, bd, { sesion: () => ahora }).c.cambiar({ a: "cuenta-b" }), { dueno: "cuenta-b", otraSesion: true });
    assert.deepEqual(propias(disco), {});
  }
});

test("a medias y sin nadie dentro: no se decide para quién, y lo de A sigue sin tocar", async () => {
  const disco = inicio(), bd = vacia();
  await aparato(disco, bd, { vida: 2 }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
  await assert.rejects(aparato(disco, bd, { sesion: () => "" }).c.reanudar(), C.NoCambiado);
  assert.deepEqual([propias(disco), Boolean(disco[C.CAMBIO_EN_CURSO])], [DE_A, true]);
});

test("una marca ilegible cuenta como cambio a medias", async () => {
  for (const vida of [2, 5, 8]) {
    const disco = inicio(), bd = vacia();
    await aparato(disco, bd, { vida }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
    disco[C.CAMBIO_EN_CURSO] = "{rota";
    const { c } = aparato(disco, bd);
    assert.equal(c.pendiente(), true);
    await c.reanudar();
    assert.deepEqual([propias(disco), titularDe(bd, "cuenta-a").map((x) => x.datos), disco[C.CAMBIO_EN_CURSO]], [{}, [DE_A], undefined], `corte ${vida}`);
  }
});

test("quien llama no puede cambiar de quién son los datos: si dice otra dueña, no se hace nada", async () => {
  for (const segun of ["cuenta-b", "cuenta-c"]) for (const a of ["cuenta-b", "cuenta-a"]) {
    const disco = inicio(), bd = vacia();
    const error = await aparato(disco, bd, { sesion: () => a }).c.cambiar({ segun, a }).catch((e) => e);
    assert.deepEqual([error.motivo, disco, bd], ["dueno", inicio(), vacia()], `${segun} → ${a}`);
  }
  // Sin dueña anotada, solo vale lo que confirme la marca de la copia puesta (#971), y si está entera.
  const sin = (copia) => ({ ...AJENAS, ...APARATO, ...DE_A, "pestana-copia": copia });
  for (const copia of ["1|cuenta-c|si", "1|cuenta-b|no", "1||si", "rota"]) {
    const disco = sin(copia), bd = vacia();
    assert.equal((await aparato(disco, bd).c.cambiar({ segun: "cuenta-b", a: "cuenta-b" }).catch((e) => e)).motivo, "dueno", copia);
    assert.deepEqual([disco, bd], [sin(copia), vacia()]);
  }
  const disco = sin("1|cuenta-a                            |si"), bd = vacia();
  await aparato(disco, bd).c.cambiar({ segun: "cuenta-a", a: "cuenta-b" });
  assert.deepEqual([propias(disco), titularDe(bd, "cuenta-a").length], [{}, 1]);
  for (let vida = 1; vida < 12; vida += 1) { // y un corte en cualquier punto no hace dudar de quién era
    const d = sin("1|cuenta-a|si"), b = vacia();
    await aparato(d, b, { vida }).c.cambiar({ segun: "cuenta-a", a: "cuenta-b" }).catch(() => {});
    if (d[C.CAMBIO_EN_CURSO]) await aparato(d, b).c.reanudar();
    assert.deepEqual([propias(d), titularDe(b, "cuenta-a").length], [{}, 1], `corte ${vida}`);
  }
});

test("si las anotaciones no cuadran, se para sin enseñar, quitar ni cambiar nada", async () => {
  const DE_C = { "projects:demo": "[de C]" }, copiaDe = (id, titular, datos, mas = {}) => ({ id, titular, creado: "2026-12-01", comprobado: true, datos, inventario: C.inventario(datos), tardias: [], ...mas });
  const casos = {
    "el destino es de C": (bd, diario) => { bd.apartados.deC = copiaDe("deC", "cuenta-c", DE_C); Object.assign(diario, { reponer: "deC", inventarioReponer: C.inventario(DE_C) }); },
    "el destino no está comprobado": (bd) => { bd.apartados.previo.comprobado = false; },
    "el destino no existe": (bd, diario) => { diario.reponer = "ninguno"; },
    "el destino es lo recién apartado": (bd, diario) => { diario.reponer = diario.op; },
    "no consta que hay algo que reponer": (bd, diario) => { diario.reponer = ""; },
    "falta un libro en el destino": (bd) => { delete bd.apartados.previo.datos["projects:demo"]; },
    "el destino trae una clave ajena": (bd) => { bd.apartados.previo.datos["otra-web"] = "x"; bd.apartados.previo.inventario = C.inventario(bd.apartados.previo.datos); },
    "lo apartado no está comprobado": (bd, diario) => { bd.apartados[diario.op].comprobado = false; },
    "lo apartado es de otra": (bd, diario) => { bd.apartados[diario.op].titular = "cuenta-c"; },
    "falta algo en lo apartado": (bd, diario) => { delete bd.apartados[diario.op].datos["projects:Libro A.xlsx"]; },
    "falta lo apartado": (bd, diario) => { delete bd.apartados[diario.op]; },
    "la marca es de otra operación": (bd, diario, disco) => { disco[C.CAMBIO_EN_CURSO] = JSON.stringify({ op: "otra", de: "cuenta-a", a: "cuenta-b" }); },
    "la marca es para otra cuenta": (bd, diario, disco) => { disco[C.CAMBIO_EN_CURSO] = JSON.stringify({ op: diario.op, de: "cuenta-a", a: "cuenta-c" }); },
    "el diario es para otra cuenta": (bd, diario) => { diario.a = "cuenta-c"; },
    "la dueña que consta es otra": (bd, diario, disco) => { disco[C.DUENO_DEL_DISPOSITIVO] = "cuenta-c"; },
    "fase desconocida": (bd, diario) => { diario.fase = "otra"; },
    "hay dos diarios": (bd, diario) => { bd.diario.otro = { ...diario, id: "otro", op: "otro" }; },
  };
  for (const [caso, estropear] of Object.entries(casos)) {
    const disco = inicio(), bd = vacia();
    bd.apartados.previo = copiaDe("previo", "cuenta-b", { ...DE_B });
    await aparato(disco, bd, { vida: 3 }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
    const [diario] = Object.values(bd.diario);
    assert.equal(diario.fase, "apartado");
    estropear(bd, diario, disco);
    const antes = clon([disco, bd]);
    const error = await aparato(disco, bd).c.reanudar().catch((e) => e);
    assert.deepEqual([error.motivo, error.aSalvo], ["incoherente", false], caso);
    assert.deepEqual([disco, bd], antes, `${caso}: nada cambia`);
  }
});

test("a medias antes de apartar: si lo guardado con ese identificador no es de la operación, no se quita ni se escribe encima", async () => {
  const buena = (titular, mas = {}) => ({ titular, creado: "2026-12-01", comprobado: true, datos: { "projects:demo": "[de C]" }, inventario: C.inventario({ "projects:demo": "[de C]" }), tardias: [], ...mas });
  const casos = {
    "la copia es de C y está comprobada": (bd, op) => { bd.apartados[op] = { id: op, ...buena("cuenta-c") }; },
    "la copia es de C, sin comprobar": (bd, op) => { bd.apartados[op] = { id: op, ...buena("cuenta-c", { comprobado: false }) }; },
    "la copia es de A, pero ya comprobada": (bd, op) => { bd.apartados[op].comprobado = true; },
    "la copia lleva escrituras tardías": (bd, op) => { bd.apartados[op].tardias = [{ clave: "projects:demo", valor: "x" }]; },
    "la copia ya se repuso": (bd, op) => { bd.apartados[op].repuesto = "2026-12-02"; },
    "falta la copia": (bd, op) => { delete bd.apartados[op]; },
    "falta el diario y hay una copia": (bd, op) => { delete bd.diario[op]; },
    "falta el diario y la copia es de C": (bd, op) => { delete bd.diario[op]; bd.apartados[op] = { id: op, ...buena("cuenta-c") }; },
    "el diario es de otra dueña": (bd, op) => { bd.diario[op].de = "cuenta-c"; },
    "el diario lleva otro identificador": (bd, op) => { bd.diario[op].op = "otra"; },
  };
  for (const vuelve of ["cuenta-a", "cuenta-b", "cuenta-c"]) for (const [caso, estropear] of Object.entries(casos)) {
    const disco = inicio(), bd = vacia();
    await aparato(disco, bd, { vida: 2 }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
    const [{ op, fase }] = Object.values(bd.diario);
    assert.equal(fase, "apartando");
    estropear(bd, op);
    const antes = clon([disco, bd]);
    const error = await aparato(disco, bd, { sesion: () => vuelve }).c.reanudar().catch((e) => e);
    assert.equal(error.motivo, "incoherente", `${caso}, vuelve ${vuelve}`);
    assert.deepEqual([disco, bd], antes, `${caso}, vuelve ${vuelve}: nada cambia`);
  }
});

test("quedó un cambio a medias y su marca ha desaparecido: no se empieza otro encima", async () => {
  for (const vida of [2, 3, 5]) {
    const disco = inicio(), bd = vacia();
    await aparato(disco, bd, { vida }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
    delete disco[C.CAMBIO_EN_CURSO];
    const antes = clon([disco, bd]);
    assert.equal((await aparato(disco, bd).c.cambiar({ a: "cuenta-b" }).catch((e) => e)).motivo, "incoherente");
    assert.deepEqual([disco, bd], antes);
  }
});

test("solo falta quitar la marca, pero lo de A no consta apartado: se para", async () => {
  const disco = inicio(), bd = vacia(), entero = aparato(inicio(), vacia());
  await entero.c.cambiar({ a: "cuenta-b" });
  await aparato(disco, bd, { vida: entero.escrituras() - 1 }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
  assert.deepEqual([bd.diario, disco[C.DUENO_DEL_DISPOSITIVO], Boolean(disco[C.CAMBIO_EN_CURSO])], [{}, "cuenta-b", true]);
  const bien = clon([disco, bd]);
  assert.deepEqual(await aparato(...bien).c.reanudar(), { dueno: "cuenta-b", otraSesion: false });
  bd.apartados = {};
  const antes = clon([disco, bd]);
  assert.equal((await aparato(disco, bd).c.reanudar().catch((e) => e)).motivo, "incoherente");
  assert.deepEqual([disco, bd], antes);
});

test("cambia quién vuelve en cada corte (B, luego C, luego A): sigue siendo una operación legítima", async () => {
  for (let segunda = 0; segunda < 14; segunda += 1) for (const final of ["cuenta-a", "cuenta-b", "cuenta-c"]) {
    const disco = inicio(), bd = vacia();
    await aparato(disco, bd, { vida: 2 }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
    await aparato(disco, bd, { vida: segunda, sesion: () => "cuenta-c" }).c.reanudar().catch(() => {});
    const { c } = aparato(disco, bd, { sesion: () => final });
    if ((await c.reanudar()).otraSesion) await c.cambiar({ a: final });
    assert.deepEqual([propias(disco), titularDe(bd, "cuenta-a").map((x) => x.datos)], final === "cuenta-a" ? [DE_A, []] : [{}, [DE_A]], `${segunda} ${final}`);
  }
});

test("a medias antes de apartar, y la dueña que consta ya no es la de la marca: se para", async () => {
  const disco = inicio(), bd = vacia();
  await aparato(disco, bd, { vida: 1 }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
  disco[C.DUENO_DEL_DISPOSITIVO] = "cuenta-c";
  const antes = clon([disco, bd]);
  assert.equal((await aparato(disco, bd).c.reanudar().catch((e) => e)).motivo, "incoherente");
  assert.deepEqual([disco, bd], antes);
});

test("lo apartado de quien entra está dañado: se para antes de tocar lo de A, no empieza sin ello", async () => {
  const disco = inicio(), bd = vacia();
  bd.apartados.previo = { id: "previo", titular: "cuenta-b", creado: "2026-12-01", comprobado: true, datos: { "projects:demo": "[2]" }, inventario: C.inventario(DE_B), tardias: [] };
  const error = await aparato(disco, bd).c.cambiar({ a: "cuenta-b" }).catch((e) => e);
  assert.deepEqual([error.motivo, propias(disco), Boolean(bd.apartados.previo)], ["incoherente", DE_A, true]);
});

test("el inventario separa los libros de lo que no lleva libro", () => {
  assert.deepEqual(C.inventario(DE_A), {
    libros: [["Libro A.xlsx", ["projects:Libro A.xlsx"]], ["demo", ["month-letters:demo:antes-de-sincronizar", "seriesOverrides:demo"]]],
    globales: ["financeDashboard:durableOutbox:v1:cuenta-a:x", "financeDashboard:workbookOverride:v1", "historial-cambios", "migration:variable-operational-may-2026-zero-v1:demo", "pestana-copia"],
  });
});

test("el resumen de lo apartado no enseña datos ni nombres de clave", async () => {
  const disco = inicio(), bd = vacia(), { c } = aparato(disco, bd);
  await c.cambiar({ a: "cuenta-b" });
  const [uno] = await c.resumen();
  assert.deepEqual(Object.keys(uno).sort(), ["claves", "comprobado", "creado", "id", "libros", "repuesto", "tardias", "titular"]);
  assert.equal(uno.claves, Object.keys(DE_A).length);
});

test("toda clave de localStorage que usa el código está clasificada: ningún almacén nuevo se queda a la vista de otra cuenta por olvido", () => {
  const ficheros = [...fs.readdirSync(RAIZ).map((f) => f), ...fs.readdirSync(path.join(RAIZ, "views")).map((f) => `views/${f}`)].filter((f) => /\.(js|html)$/.test(f) && !["guardado-atomico.js", "cuenta-apartada.js"].includes(f));
  const fuentes = ficheros.map((f) => fs.readFileSync(path.join(RAIZ, f), "utf8"));
  const declaradas = (s) => [...s.matchAll(/(?:const|let|var)\s+([A-Z][A-Z0-9_]*)\s*=\s*["'`]([^"'`$]+)["'`]/g)].map((m) => [m[1], m[2]]);
  const constantes = new Map(fuentes.flatMap(declaradas));
  const usadas = new Set();
  fuentes.forEach((s) => {
    const suyas = new Map(declaradas(s)); // el mismo nombre (CLAVE) se usa en varios ficheros
    const literal = (texto) => [/^["'`][^$]*["'`]$/.test(texto) ? texto.slice(1, -1) : suyas.get(texto) || constantes.get(texto)].filter(Boolean);
    for (const m of s.matchAll(/storageKey\(\s*([^()]*?)\s*[,)]/g)) literal(m[1]).forEach((n) => usadas.add(`${n}:libro`));
    for (const m of s.matchAll(/(?:storageSet|storageGet|(?:[sS]torage|ls)(?:\(\))?\??\.(?:setItem|getItem|removeItem))\(\s*([^(),]+?)\s*[,)]/g)) literal(m[1]).forEach((n) => usadas.add(n));
  });
  const app = codigoApp();
  for (const lista of ["BACKUP_LOCAL_STORES", "ESTADO_PRINCIPAL"]) for (const m of app.split(`const ${lista} = [`)[1].split("\n];")[0].matchAll(/^\s*"([^"]+)"|, "([^"]+)"/gm)) usadas.add(`${m[1] || m[2]}:libro`);
  usadas.delete("prueba-de-lectura"); // solo se intenta leer; nunca se escribe
  assert.ok(usadas.has("planDeudaV5SinEntidad C"), "también lo que guardan las páginas que se abren solas");
  assert.ok(usadas.size > 140, `solo se han encontrado ${usadas.size}`);
  const deLaPestana = ["hoy-v2-area", "ajustes-area", "piloto-tabler", "rediseno-v3", "finanzas-casa-vueltas"]; // sessionStorage: qué área o aspecto se mira, o cuántas vueltas ha dado la puerta; no lleva datos y se pierde al cerrar la pestaña
  assert.deepEqual([...usadas].filter((clave) => C.clase(clave) === "ajena" && !deLaPestana.includes(clave)).sort(), []);
});

test("la app no carga el núcleo: ni index.html, ni el service worker, ni la web publicada", () => {
  for (const f of ["index.html", "service-worker.js", "tools/build-public-site.mjs"]) assert.equal(fs.readFileSync(path.join(RAIZ, f), "utf8").includes("cuenta-apartada"), false, f);
  assert.equal(codigoApp().includes("FinanceCuentaApartada"), false);
});

// Entregas tardías (28/12/2026, #854 8138298543): lo que una pestaña tiene solo en memoria, guardado aparte desde que se cambia.
const cambioDeA = (mas = {}) => ({ titular: "cuenta-a", libro: "demo", generacion: "g1", cambio: "c1", clave: "seriesOverrides:demo", valor: "{tardío de A}", ...mas });
const deA = (disco, bd, mas = {}) => aparato(disco, bd, { sesion: () => "cuenta-a", ...mas }).c;

test("una entrega se guarda con su titular, su libro y su generación, y no toca lo que hay puesto", async () => {
  const disco = inicio(), bd = vacia(), antes = clon(disco);
  const [id] = await deA(disco, bd).entregar([cambioDeA(), cambioDeA({ cambio: "c2", clave: "projects:demo", valor: null })]);
  assert.deepEqual(disco, antes);
  assert.equal(Object.keys(bd.entregas).length, 2);
  const { cuando, ...guardada } = bd.entregas[id];
  assert.ok(cuando);
  assert.deepEqual(guardada, { ...cambioDeA(), id });
});

test("repetir una entrega no la duplica; la misma con otro contenido se conserva además, sin pisar", async () => {
  const disco = inicio(), bd = vacia(), c = deA(disco, bd);
  const [uno] = await c.entregar([cambioDeA(), cambioDeA()]);
  const primera = clon(bd.entregas[uno]);
  assert.deepEqual(await c.entregar([cambioDeA()]), [uno]);
  const [dos] = await c.entregar([cambioDeA({ valor: "{otra versión}" })]);
  assert.notEqual(dos, uno);
  assert.deepEqual(bd.entregas[uno], primera);
  assert.deepEqual(Object.values(bd.entregas).map((x) => x.valor), ["{tardío de A}", "{otra versión}"]);
  await c.entregar([cambioDeA({ generacion: "g2" }), cambioDeA({ titular: "cuenta-b" })]); // otra generación u otra persona: es otro cambio
  assert.equal(Object.keys(bd.entregas).length, 4);
});

test("sin sitio, con un corte o si lo guardado no coincide, falla sin guardar a medias; al repetir, entra una vez", async () => {
  const dos = [cambioDeA(), cambioDeA({ cambio: "c2", valor: "{2}" })];
  const falla = async () => { throw new Error("QuotaExceededError"); };
  for (const roto of [{ almacen: { escribir: falla } }, { almacen: { listar: falla } }, { vida: 0 }]) {
    const disco = inicio(), bd = vacia(), antes = clon([disco, bd]);
    const error = await deA(disco, bd, roto).entregar(dos).catch((e) => e);
    assert.deepEqual([error.motivo, error.aSalvo, [disco, bd]], ["entregar", false, antes]);
    await deA(disco, bd).entregar(dos);
    assert.equal(Object.keys(bd.entregas).length, 2);
  }
  // Escrita, pero la confirmación no llega o lo releído es otra cosa: tampoco se da por buena, y al repetir no se duplica.
  const disco = inicio(), bd = vacia();
  let vez = 0;
  const listar = async () => { vez += 1; return vez === 1 ? [] : Object.values(clon(bd.entregas)).map((x) => ({ ...x, valor: "otro" })); };
  assert.equal((await deA(disco, bd, { almacen: { listar } }).entregar(dos).catch((e) => e)).motivo, "entregar");
  await deA(disco, bd).entregar(dos);
  assert.equal(Object.keys(bd.entregas).length, 2);
});

test("una entrega sin titular, libro, generación o cambio, o con una clave que no es de ese libro, se rechaza", async () => {
  const disco = inicio(), bd = vacia();
  const malas = [{ titular: undefined }, { libro: "" }, { generacion: undefined }, { cambio: "" }, { valor: undefined }, { valor: 3 }, { clave: "otra-web" }, { clave: "tema-preferencia" }, { clave: "sb-ficticio-auth-token" }, { clave: "projects:Libro A.xlsx" }, { clave: "projects:Libro A.xlsx:antes-de-sincronizar" }];
  for (const mala of malas) await assert.rejects(deA(disco, bd).entregar([cambioDeA(), cambioDeA(mala)]), TypeError, JSON.stringify(mala));
  assert.deepEqual(bd, vacia());
  await deA(disco, bd).entregar([cambioDeA({ clave: "historial-cambios" }), cambioDeA({ clave: "projects:demo:antes-de-sincronizar" }), cambioDeA({ titular: C.DESCONOCIDO })]);
  assert.equal(Object.keys(bd.entregas).length, 3);
});

test("A → B → A con un cambio posterior de A: la entrega sigue aparte, no pisa lo nuevo y B no la ve", async () => {
  const disco = inicio(), bd = vacia();
  const [id] = await deA(disco, bd).entregar([cambioDeA()]);
  await aparato(disco, bd).c.cambiar({ a: "cuenta-b" });
  const [tarde] = await aparato(disco, bd).c.entregar([cambioDeA({ cambio: "c2", valor: "{al despertar}" })]); // la pestaña de A, con B ya dentro
  assert.deepEqual(propias(disco), {});
  assert.deepEqual(await aparato(disco, bd).c.entregas("cuenta-b"), []);
  assert.equal((await aparato(disco, bd).c.entregas("cuenta-a").catch((e) => e)).motivo, "dueno");
  await deA(disco, bd).cambiar({ a: "cuenta-a" });
  disco["seriesOverrides:demo"] = "{posterior de A}";
  assert.deepEqual((await deA(disco, bd).entregas("cuenta-a")).map((x) => [x.id, x.valor]).sort(), [[id, "{tardío de A}"], [tarde, "{al despertar}"]].sort());
  assert.equal(disco["seriesOverrides:demo"], "{posterior de A}");
  await deA(disco, bd).retirarEntregas("cuenta-a", [id]);
  assert.deepEqual(Object.keys(bd.entregas), [tarde]);
});

test("ver o retirar entregas: solo su dueña, con su sesión, lo suyo puesto y sin un cambio a medias", async () => {
  const disco = inicio(), bd = vacia();
  const [suya] = await deA(disco, bd).entregar([cambioDeA()]);
  const [deB] = await deA(disco, bd).entregar([cambioDeA({ titular: "cuenta-b" })]);
  const [deNadie] = await deA(disco, bd).entregar([cambioDeA({ titular: C.DESCONOCIDO })]);
  const antes = clon(bd);
  const motivo = (tarea) => tarea.then(() => "bien", (e) => e.motivo);
  assert.equal(await motivo(aparato(disco, bd, { sesion: () => "cuenta-b" }).c.entregas("cuenta-a")), "dueno", "ha entrado otra");
  assert.equal(await motivo(aparato(disco, bd, { sesion: () => "" }).c.entregas("cuenta-a")), "dueno", "sin sesión");
  assert.equal(await motivo(deA(disco, bd).entregas(C.DESCONOCIDO)), "dueno");
  assert.equal(await motivo(deA({ ...disco, [C.CAMBIO_EN_CURSO]: "{}" }, bd).entregas("cuenta-a")), "dueno");
  let dentro = "cuenta-a"; // sale mientras se lee
  assert.equal(await motivo(aparato(disco, bd, { sesion: () => dentro, almacen: { listar: async () => { dentro = "cuenta-b"; return Object.values(bd.entregas); } } }).c.entregas("cuenta-a")), "dueno");
  for (const ajena of [deB, deNadie]) assert.equal(await motivo(deA(disco, bd).retirarEntregas("cuenta-a", [suya, ajena])), "incoherente");
  assert.deepEqual(bd, antes);
});

test("un cambio de cuenta cortado en cualquier escritura no pierde ni mueve las entregas", async () => {
  for (let vida = 0; vida < 14; vida += 1) {
    const disco = inicio(), bd = vacia();
    await deA(disco, bd).entregar([cambioDeA()]);
    const antes = clon(bd.entregas);
    await aparato(disco, bd, { vida }).c.cambiar({ a: "cuenta-b" }).catch(() => {});
    if (disco[C.CAMBIO_EN_CURSO]) await aparato(disco, bd).c.reanudar();
    assert.deepEqual(bd.entregas, antes, `corte ${vida}`);
  }
});

test("una retirada antigua no se lleva una entrega posterior del mismo cambio, ni sola ni en lote", async () => {
  const disco = inicio(), bd = vacia(), c = deA(disco, bd);
  const [vieja] = await c.entregar([cambioDeA()]);
  await c.retirarEntregas("cuenta-a", [vieja]);
  const [nueva] = await c.entregar([cambioDeA({ valor: "{nuevo}" })]);
  const [igual] = await c.entregar([cambioDeA()]); // el mismo contenido que se retiró: es otra entrega
  assert.equal(new Set([vieja, nueva, igual]).size, 3);
  await c.retirarEntregas("cuenta-a", [vieja]);
  assert.deepEqual((await c.entregas("cuenta-a")).map(({ id }) => id), [nueva, igual]);
  await c.retirarEntregas("cuenta-a", [vieja, igual]);
  assert.deepEqual((await c.entregas("cuenta-a")).map(({ valor }) => valor), ["{nuevo}"]);
});

test("si sale o entra otra mientras se retira, no se quita nada", async () => {
  const disco = inicio(), bd = vacia();
  const [id] = await deA(disco, bd).entregar([cambioDeA()]);
  for (const despues of ["cuenta-b", ""]) {
    let dentro = "cuenta-a";
    const { c } = aparato(disco, bd, { sesion: () => dentro, almacen: { listar: async () => { dentro = despues; return Object.values(clon(bd.entregas)); } } });
    assert.equal((await c.retirarEntregas("cuenta-a", [id]).catch((e) => e)).motivo, "dueno");
    assert.deepEqual(Object.keys(bd.entregas), [id]);
  }
});
