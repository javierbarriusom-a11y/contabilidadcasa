"use strict";
// G2-b (27/12/2026, docs/GUARDADO_FIABILIDAD_2026-12-26.md): dos pestañas han cambiado lo mismo sin haberse leído. Antes de que la segunda escriba encima, las dos versiones
// quedan en un registro propio de esa operación; la app sigue con la última, sin darla por elegida, y pregunta (pestana-decidir-ui.js, que se carga al preguntar).
// Mientras quede algo sin decidir no se sube nada a la nube. Solo lo que se junta elemento a elemento (PESTANA_JUNTABLES): saldos, deuda, cierres y presupuestos son G2-c.

const DECIDIR = "pestana-decidir:"; // + dueño + operación. Una clave por operación: dos pestañas no pueden pisarse el registro
const DECIDIR_UI = "pestana-decidir-ui.js?v=20261227decidir3";
const decidir = {
  veces: 0,
  sinRegistro: new Map(), // almacén → { antes, nuevo, claves }: no ha cabido el registro, así que lo de aquí tampoco se escribe
  despues: new Set(), // «Decidir más tarde», hasta que se vuelva a abrir la app o cambie lo que hay que decidir
  abierta: false,
};
const decidirNorma = (item) => (item === null || item === undefined ? "" : pestanaNorma("elemento", { valor: item }));
const decidirPrefijo = (usuario) => `${DECIDIR}${usuario || ""}:${sourceStateKey()}:`;

/** Un choque de toda la serie (moverla a meses distintos) es una sola pregunta; los demás, uno por elemento. */
function decidirGruposDe(nombre, antes, mio, nuevo, claves) {
  const [a, m, n] = [antes, mio, nuevo].map((valor) => pestanaElementos(valor, PESTANA_JUNTABLES[nombre]));
  const enSerie = nombre === "customPlanningRows" ? pestanaSeriesEnChoque(a, m, n) : new Set();
  const series = new Set(claves.map(pestanaSerie).filter((serie) => enSerie.has(serie)));
  const version = (mapa, cuales) => Object.fromEntries(cuales.filter((clave) => mapa.has(clave)).map((clave) => [clave, mapa.get(clave)]));
  const deSerie = (mapa, serie) => version(mapa, [...mapa.keys()].filter((clave) => pestanaSerie(clave) === serie));
  return [...[...series].map((serie) => ({ serie, valores: [deSerie(m, serie), deSerie(n, serie)] })),
    ...claves.filter((clave) => !series.has(pestanaSerie(clave))).map((clave) => ({ clave, valores: [version(m, [clave]), version(n, [clave])] }))];
}

/** Guarda las dos versiones antes de que lo de aquí se escriba encima de lo de la otra. O todas o ninguna. Devuelve si constan. */
function decidirRegistrar(nombre, antes, mio, nuevo, claves) {
  const puestos = [];
  try {
    decidirGruposDe(nombre, antes, mio, nuevo, claves).forEach(({ serie, clave, valores }) => {
      decidir.veces += 1;
      const donde = `${decidirPrefijo(remoteUser?.id)}${PESTANA_ID}.${decidir.veces}`;
      const versiones = [{ valores: valores[0], pestana: PESTANA_ID, cuando: new Date().toISOString() }, { valores: valores[1], pestana: "", cuando: "" }];
      window.localStorage.setItem(donde, JSON.stringify({ v: 1, almacen: nombre, serie, clave, versiones }));
      puestos.push(donde);
    });
  } catch (error) {
    console.error(error);
    puestos.forEach((donde) => window.localStorage.removeItem(donde));
    decidir.sinRegistro.set(nombre, { antes, nuevo, claves });
    return false;
  }
  decidir.sinRegistro.delete(nombre);
  window.setTimeout(decidirRevisar, 300);
  return true;
}

/** ¿Se puede escribir esta clave? No, mientras lo que pisaría de otra pestaña no conste en ningún sitio. Cada guardado lo vuelve a intentar. */
function decidirPuedeEscribir(clave) {
  if (!decidir.sinRegistro.size) return true;
  const nombre = pestana.base?.get(clave)?.nombre, falta = decidir.sinRegistro.get(nombre);
  return !falta || decidirRegistrar(nombre, falta.antes, PESTANA_DATOS[nombre][0](), falta.nuevo, falta.claves);
}

/** Los registros de esta cuenta y los que se hicieron sin sesión, que siguen en este dispositivo. Los de otra cuenta, no. */
function decidirRegistros() {
  const prefijos = [...new Set([decidirPrefijo(remoteUser?.id), decidirPrefijo("")])];
  return Object.keys(window.localStorage).filter((clave) => prefijos.some((prefijo) => clave.startsWith(prefijo))).sort()
    .map((donde) => ({ donde, ...pestanaJson(guardadoEnDisco(donde), "null") })).filter((r) => r.v === 1 && Object.hasOwn(PESTANA_JUNTABLES, r.almacen) && Array.isArray(r.versiones));
}

const decidirFalta = () => decidir.sinRegistro.size > 0 || decidirRegistros().length > 0;

/** Lo que hay ahora en la app de ese elemento, o de esa serie entera. */
function decidirAhora({ almacen, serie, clave }) {
  const mapa = pestanaElementos(PESTANA_DATOS[almacen][0](), PESTANA_JUNTABLES[almacen]);
  return mapa && Object.fromEntries([...mapa].filter(([k]) => (serie ? pestanaSerie(k) === serie : k === clave)));
}
const decidirIguales = (x, y) => Object.keys({ ...x, ...y }).every((clave) => decidirNorma(x[clave]) === decidirNorma(y[clave]));

/** Una pregunta por elemento, con todas sus versiones distintas. Si lo de ahora no es ninguna (se ha cambiado después), también se enseña. */
function decidirPreguntas() {
  const preguntas = new Map();
  decidirRegistros().forEach((registro) => {
    const id = JSON.stringify([registro.almacen, registro.serie || "", registro.clave || ""]);
    if (!preguntas.has(id)) preguntas.set(id, { id, almacen: registro.almacen, serie: registro.serie, clave: registro.clave, registros: [], versiones: [] });
    const pregunta = preguntas.get(id);
    pregunta.registros.push(registro.donde);
    registro.versiones.forEach((version) => { if (!pregunta.versiones.some((v) => decidirIguales(v.valores, version.valores))) pregunta.versiones.push(version); });
  });
  return [...preguntas.values()].map((pregunta) => {
    const ahora = decidirAhora(pregunta);
    if (ahora && !pregunta.versiones.some((v) => decidirIguales(v.valores, ahora))) pregunta.versiones.push({ valores: ahora, pestana: "", cuando: "", posterior: true });
    return { ...pregunta, firma: JSON.stringify([pregunta.id, pregunta.registros, pregunta.versiones.map((v) => v.valores)]) };
  });
}

/** Se ha preguntado por una cosa y ahora es otra: la ha decidido o cambiado otra pestaña. */
class DecisionVieja extends Error {}

/** Pone la versión elegida, comprueba que ha quedado escrita y solo entonces retira sus registros. Si no se puede guardar, lanza y todo sigue como estaba. */
async function decidirElegir(pregunta, cual) {
  const aparte = globalThis.FinanceImportarAparte;
  const cuenta = durableOutboxId();
  await aparte.exclusiva(() => {
    if (durableOutboxId() !== cuenta) throw new DecisionVieja();
    pestanaPonerseAlDia();
    const ahora = decidirPreguntas().find((p) => p.id === pregunta.id);
    if (ahora?.firma !== pregunta.firma) throw new DecisionVieja();
    const { valores } = pregunta.versiones[cual], [leer, poner] = PESTANA_DATOS[pregunta.almacen], identidad = PESTANA_JUNTABLES[pregunta.almacen];
    const enDisco = () => pestanaElementos(pestanaJson(guardadoEnDisco(pestanaClaveDe(pregunta.almacen)), PESTANA_DATOS[pregunta.almacen][2]), identidad);
    if (!decidirIguales(decidirAhora(pregunta), valores)) {
      aparte.importar(() => {
        const mapa = pestanaElementos(leer(), identidad), habia = Object.keys(decidirAhora(pregunta));
        habia.filter((clave) => !Object.hasOwn(valores, clave)).forEach((clave) => mapa.delete(clave));
        Object.entries(valores).forEach(([clave, item]) => mapa.set(clave, item));
        poner(pestanaDeElementos(identidad, [...mapa]));
        saveLocalSnapshot();
      }, { subir: false });
      saveLocalSnapshot();
    }
    const escrito = enDisco();
    if (!escrito || !decidirIguales(Object.fromEntries([...escrito].filter(([k]) => (pregunta.serie ? pestanaSerie(k) === pregunta.serie : k === pregunta.clave))), valores)) throw new aparte.NoGuardado(new Error("Lo elegido no consta escrito."), false);
    pregunta.registros.forEach((donde) => window.localStorage.removeItem(donde));
    decidir.despues.delete(pregunta.firma);
    if (!decidirFalta()) queueRemoteSave(); // la cola compara con la revisión de la nube, como siempre: aquí no se da ninguna por buena
  });
  refreshFromPersistedState();
}

/** Pregunta si hay algo que decidir, la pestaña se ve y no hay nada a medio escribir ni otra pregunta abierta. */
function decidirRevisar() {
  if (decidir.abierta || document.hidden || !pestana.base || startupRecoveryContext || pestanaAMedias()) return;
  if (!decidirPreguntas().some((pregunta) => !decidir.despues.has(pregunta.firma))) return;
  decidir.abierta = true;
  loadChunkSrc(DECIDIR_UI).then(() => globalThis.decidirPreguntar()).catch((error) => { console.error(error); decidir.abierta = false; }); // sin él no se pierde nada: se vuelve a intentar
}

window.addEventListener("storage", (event) => {
  if (event.key !== null && !event.key.startsWith(DECIDIR) && !pestana.base?.has(event.key)) return;
  window.setTimeout(() => { globalThis.decidirAlDia?.(); decidirRevisar(); }, 300); // la otra escribe varias claves seguidas
});
["focus", "visibilitychange", "focusout", "close"].forEach((tipo) => window.addEventListener(tipo, () => window.setTimeout(decidirRevisar, 300), true)); // «close»: al cerrar otro diálogo
document.addEventListener("click", (event) => { if (event.target.closest?.("#syncNow")) { decidir.despues.clear(); decidirRevisar(); } }, true); // «Sincronizar» vuelve a preguntar lo aplazado
