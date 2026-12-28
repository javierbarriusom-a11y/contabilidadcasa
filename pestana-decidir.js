"use strict";
// G2-b (27/12/2026, docs/GUARDADO_FIABILIDAD_2026-12-26.md): dos pestañas han cambiado lo mismo sin haberse leído. Antes de que la segunda escriba encima, las dos versiones
// quedan en un registro propio de esa operación; la app sigue con la última, sin darla por elegida, y pregunta (pestana-decidir-ui.js, que se carga al preguntar).
// Mientras quede algo sin decidir no se sube nada a la nube, tampoco con otra cuenta en el mismo dispositivo. Solo lo que se junta elemento a elemento (PESTANA_JUNTABLES): saldos, deuda, cierres y presupuestos son G2-c.

const DECIDIR = "pestana-decidir:"; // + dueño + operación. Una clave por operación: dos pestañas no pueden pisarse el registro
const DECIDIR_UI = "pestana-decidir-ui.js?v=20261228avisodeshacer2";
const decidir = {
  veces: 0,
  sinSitio: [], // { donde, texto, libro, copia }: registros que no han cabido, ya cerrados con su cuenta, origen y versiones; mientras, esa clave tampoco se escribe
  despues: new Set(), // «Decidir más tarde», hasta que se vuelva a abrir la app o cambie lo que hay que decidir
  abierta: false,
  leida: null, // la copia de la que sale lo que esta pestaña tiene en memoria
  almacenes: new Map(), // clave → lo último que esta pestaña leyó de la suya
  copiaNueva: "", // la copia entera que se está poniendo, hasta que conste escrita
  sinCargar: "", // la cuenta cuya nube no se ha podido poner: «Sincronizar» lo vuelve a intentar
  datosAlEntrar: "", // lo que había al entrar la cuenta de ahora
};

// De quién es la copia de los datos que hay puesta: `id|cuenta|si`. Cambia cada vez que se pone otra entera (la de la nube, la recuperada o una restaurada), no al editarla. `no`: a medio escribir.
const DECIDIR_COPIA = "pestana-copia";
const decidirCopiaDe = (texto) => {
  const [id = "", usuario = "", entera = "si"] = (texto || "").split("|");
  return { id, usuario: usuario.trim(), entera: entera === "si" };
};
const decidirCopia = () => decidirCopiaDe(guardadoEnDisco(DECIDIR_COPIA));
const DECIDIR_NO_CABE = "No cabe en este dispositivo. Sigues con los datos anteriores. Libera espacio y vuelve a intentarlo.";

/** Escribe la marca. Si no cabe, hace sitio con los cálculos guardados, que la app rehace sola; si ni así, los deja como estaban. */
function decidirCopiaMarcar(texto) {
  const poner = (clave, valor) => { try { window.localStorage.setItem(clave, valor); return true; } catch (error) { console.error(error); return false; } };
  if (poner(DECIDIR_COPIA, texto)) return true;
  const quitados = [];
  for (const clave of Object.keys(window.localStorage).filter((k) => k.startsWith("canonical"))) {
    quitados.push([clave, guardadoEnDisco(clave)]);
    window.localStorage.removeItem(clave);
    if (poner(DECIDIR_COPIA, texto)) return true;
  }
  quitados.forEach(([clave, valor]) => poner(clave, valor));
  return false;
}
/**
 * Se va a poner otra copia entera, de la cuenta de ahora. Preparada aparte, la marca se escribe junto con sus datos; si no, antes se anota que está a medias. Si no cabe, devuelve `false` y no se
 * toca nada: nunca se sustituye sin marca. Por eso no tenerla solo puede querer decir que nadie ha sustituido lo que hay. Mide siempre lo mismo.
 */
function decidirCopiaNueva() {
  const nueva = `${Date.now()}-${Math.random().toString().slice(2, 8).padEnd(6, "0")}|${(remoteUser?.id || "").padEnd(36)}`;
  const aparte = globalThis.FinanceImportarAparte?.activa;
  if (aparte) aparte.storage.setItem(DECIDIR_COPIA, `${nueva}|si`);
  else if (decidirCopiaMarcar(`${nueva}|no`)) decidir.copiaNueva = nueva;
  else {
    updateSyncUi(DECIDIR_NO_CABE, "warn");
    if (qs("startupRecoveryDialog")?.open) qs("startupRecoverySummary").textContent = DECIDIR_NO_CABE;
    return false;
  }
  if (!aparte && decidir.leida?.usuario && decidir.leida.usuario !== remoteUser?.id) [...guardadosFallidos.keys()].forEach((clave) => guardadoFallido(clave)); // lo que esperaba sitio era de la otra cuenta
  decidir.leida = decidirCopiaDe(nueva);
  return true;
}
/**
 * ¿Hay puesta la copia de una cuenta que no es la de esta memoria o no es la de la sesión? Entonces ni se lee ni se escribe encima: esta pestaña sigue con lo suyo, sin guardar aquí. Solo
 * mira: entrar con la otra cuenta no cambia de quién es la memoria. Se levanta al poner aquí la copia de quien ha entrado (`decidirCopiaNueva`) o al recargar.
 */
function decidirOtraCopia() {
  const aparte = globalThis.FinanceImportarAparte?.activa;
  const puesta = aparte ? decidirCopiaDe(aparte.storage.getItem(DECIDIR_COPIA)) : decidirCopia();
  if (!decidir.leida || puesta.id === decidir.leida.id || !puesta.usuario) return false;
  return [decidir.leida.usuario, remoteUser?.id].some((usuario) => usuario && usuario !== puesta.usuario);
}
/** Los almacenes propios de cada pantalla se leen siempre del dispositivo y viajan en lo que se sube. Con la copia de otra cuenta puesta, valen los últimos que esta pestaña leyó de la suya. */
function decidirAlmacen(clave, leido) {
  if (globalThis.FinanceImportarAparte?.activa || !decidir.leida || !isBackupLocalStoreKey(clave)) return leido;
  if (decidirOtraCopia()) return decidir.almacenes.get(clave) ?? null;
  decidir.almacenes.set(clave, leido);
  return leido;
}
/** Lo de la copia puesta ya está en la memoria (pestanaPonerseAlDia). */
function decidirAdoptada() {
  const puesta = decidirCopia();
  if (decidir.leida) decidir.leida = { ...puesta, usuario: puesta.usuario || decidir.leida.usuario };
}
/** Cambia la sesión: si no constaba de quién era la memoria, es de la cuenta que la ha estado usando. */
function decidirSesionAnterior(usuario) {
  if (usuario && decidir.leida && !decidir.leida.usuario) decidir.leida.usuario = usuario;
}
/** Por qué no se escribe: solo es el sitio si falta por guardar el registro de la otra versión. Si es la cuenta, no se dice que no quepa. */
const decidirMotivo = (clave) => (decidir.sinSitio.some(({ libro }) => libro === clave)
  ? new DOMException("No cabe el registro de la otra versión.", "QuotaExceededError")
  : new Error("Los datos guardados son de otra cuenta."));
const decidirDatosClave = () => window.FinanceCanonicalSupabaseStore?.inputsKey(appStatePayload()) || "";
/** La nube de esta cuenta no se ha podido poner: los datos siguen siendo los de antes. */
function decidirSinCargar() {
  decidir.sinCargar = remoteUser.id;
  window.clearTimeout(remoteSaveTimer);
  remoteSaveTimer = null;
  remoteSaveQueue?.reset();
}
/** Hasta poner la nube de quien acaba de entrar, lo que la app anota sola al pintar no es un cambio suyo: en su bandeja, después se le ofrecerían como suyos los datos de la cuenta anterior. */
const decidirNadaSuyo = () => remoteLoadedUserId !== remoteUser?.id && decidir.datosAlEntrar === decidirDatosClave();
/** ¿Consta ya escrita entera? Si algo no ha cabido, sigue a medias y se mira en el siguiente guardado. Solo se cierra la propia: si otra pestaña ha puesto después la suya, ya no es esta. */
function decidirCopiaPuesta() {
  if (!decidir.copiaNueva || globalThis.FinanceImportarAparte?.activa || [...guardadosFallidos.keys()].some((clave) => !clave.startsWith("canonical"))) return;
  if (decidirCopia().id === decidirCopiaDe(decidir.copiaNueva).id) {
    try { window.localStorage.setItem(DECIDIR_COPIA, `${decidir.copiaNueva}|si`); } catch (error) { console.error(error); return; }
  }
  decidir.copiaNueva = "";
  window.setTimeout(() => { globalThis.decidirAlDia?.(); decidirRevisar(); }, 300);
}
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

/** Cierra el registro de cada elemento con las dos versiones y de quién son, y lo guarda antes de que lo de aquí se escriba encima de lo de la otra. */
function decidirRegistrar(nombre, antes, mio, nuevo, claves) {
  const libro = pestanaClaveDe(nombre), copia = decidirCopia().id;
  decidirGruposDe(nombre, antes, mio, nuevo, claves).forEach(({ serie, clave, valores }) => {
    decidir.veces += 1;
    const versiones = [{ valores: valores[0], pestana: PESTANA_ID, cuando: new Date().toISOString() }, { valores: valores[1], pestana: "", cuando: "" }];
    decidir.sinSitio.push({ donde: `${decidirPrefijo(remoteUser?.id)}${PESTANA_ID}.${decidir.veces}`, texto: JSON.stringify({ v: 1, almacen: nombre, libro, copia, serie, clave, versiones }), libro, copia });
  });
  decidirPuedeEscribir(libro);
}

/** ¿Se puede escribir esta clave? No, mientras lo que pisaría de otra pestaña no conste en ningún sitio. Cada guardado lo vuelve a intentar, tal como se cerró: ni otra cuenta ni otro valor. */
function decidirPuedeEscribir(clave) {
  if (!decidir.sinSitio.length) return !datoDelHogar(clave) || !decidirOtraCopia();
  decidir.sinSitio = decidir.sinSitio.filter(({ donde, texto }) => {
    try { window.localStorage.setItem(donde, texto); return false; } catch (error) { console.error(error); return true; }
  });
  window.setTimeout(decidirRevisar, 300);
  return (!datoDelHogar(clave) || !decidirOtraCopia()) && !decidir.sinSitio.some(({ libro }) => libro === clave);
}

/** Los registros de este dispositivo que hablan de los datos que hay puestos, sean de quien sean. */
const decidirTodos = () => Object.keys(window.localStorage).filter((clave) => clave.startsWith(DECIDIR)).sort()
  .map((donde) => ({ donde, ...pestanaJson(guardadoEnDisco(donde), "null") })).filter((r) => r.v === 1 && Object.hasOwn(PESTANA_JUNTABLES, r.almacen) && Array.isArray(r.versiones) && r.libro === pestanaClaveDe(r.almacen));

/** Los de esta cuenta y los que se hicieron sin sesión. Los de otra cuenta no se leen para preguntar. */
const decidirEsPropio = ({ donde }) => [decidirPrefijo(remoteUser?.id), decidirPrefijo("")].some((prefijo) => donde.startsWith(prefijo));
/** ¿Habla de la copia que hay puesta? Lo es si no se ha cambiado desde entonces o si es otra de la misma cuenta. Con la de otra, queda en suspenso: ni se pregunta ni se compara. */
function decidirVigente({ donde, copia = "" }, puesta = decidirCopia()) {
  return puesta.entera && (copia === puesta.id || (puesta.usuario !== "" && donde.startsWith(decidirPrefijo(puesta.usuario))));
}
const decidirRegistros = () => decidirTodos().filter((r) => decidirEsPropio(r) && decidirVigente(r));

/**
 * Por qué no se puede subir: `propia`, `ajena` (la dejó otra cuenta y su valor provisional sigue en los datos del dispositivo), `suspendida` (es de esta cuenta, pero la copia
 * puesta es de otra o está a medio escribir) o nada.
 */
function decidirBloqueo() {
  const abiertos = [...decidirTodos(), ...decidir.sinSitio], puesta = decidirCopia();
  const vigentes = abiertos.filter((r) => decidirVigente(r, puesta));
  if (vigentes.some(decidirEsPropio)) return "propia";
  if (vigentes.length) return "ajena";
  const deEstaCuenta = remoteUser && abiertos.some(({ donde }) => donde.startsWith(decidirPrefijo(remoteUser.id)));
  return deEstaCuenta || (abiertos.length && !puesta.entera) ? "suspendida" : "";
}
const DECIDIR_MENSAJES = {
  propia: "Has cambiado lo mismo en dos pestañas. Hasta que elijas una versión no se guarda nada en la nube: pulsa «Sincronizar» para elegir. Tu versión local está a salvo.",
  ajena: "En este dispositivo hay una elección pendiente de otra cuenta. Hasta que se resuelva entrando con ella, no se guarda nada en la nube. Tu versión local está a salvo.",
  suspendida: "Tienes una elección pendiente, pero los datos de este dispositivo no son los de tu copia. Hasta que la recuperes, no se guarda nada en la nube. Tu versión local está a salvo.",
};

/** Cuenta, origen y sesión de ahora: salir y volver a entrar con la misma ya es otro. */
function decidirContexto() {
  guardadoMarca();
  return `${guardadoSesion.id}|${guardadoSesion.vez}`;
}
/** Ha cambiado la cuenta o el origen: lo que se estuviera preguntando se quita de la pantalla en el momento. */
function decidirOtroContexto() {
  decidir.datosAlEntrar = remoteUser ? decidirDatosClave() : "";
  globalThis.decidirOcultar?.();
  window.setTimeout(decidirRevisar, 300);
}

/** Lo que hay ahora en la app de ese elemento, o de esa serie entera. */
function decidirAhora({ almacen, serie, clave }) {
  const mapa = pestanaElementos(PESTANA_DATOS[almacen][0](), PESTANA_JUNTABLES[almacen]);
  return mapa && Object.fromEntries([...mapa].filter(([k]) => (serie ? pestanaSerie(k) === serie : k === clave)));
}
const decidirIguales = (x, y) => Object.keys({ ...x, ...y }).every((clave) => decidirNorma(x[clave]) === decidirNorma(y[clave]));

/** Una pregunta por elemento, con todas sus versiones distintas. Si lo de ahora no es ninguna (se ha cambiado después), también se enseña. */
function decidirPreguntas() {
  const contexto = decidirContexto(), copia = decidirCopia().id;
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
    return { ...pregunta, contexto, firma: JSON.stringify([copia, pregunta.id, pregunta.registros, pregunta.versiones.map((v) => v.valores)]) };
  });
}

/** Se ha preguntado por una cosa y ahora es otra: la ha decidido o cambiado otra pestaña. */
class DecisionVieja extends Error {}

/** Pone la versión elegida, comprueba que ha quedado escrita y solo entonces retira sus registros. Si no se puede guardar, lanza y todo sigue como estaba. */
async function decidirElegir(pregunta, cual) {
  const aparte = globalThis.FinanceImportarAparte;
  if (decidirContexto() !== pregunta.contexto) throw new DecisionVieja();
  await aparte.exclusiva(() => {
    if (decidirContexto() !== pregunta.contexto) throw new DecisionVieja();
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
    if (!decidirBloqueo()) queueRemoteSave(); // la cola compara con la revisión de la nube, como siempre: aquí no se da ninguna por buena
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
  if (event.key !== null && !event.key.startsWith(DECIDIR) && event.key !== DECIDIR_COPIA && !pestana.base?.has(event.key)) return;
  window.setTimeout(() => { globalThis.decidirAlDia?.(); decidirRevisar(); }, 300); // la otra escribe varias claves seguidas
});
["focus", "visibilitychange", "focusout", "close"].forEach((tipo) => window.addEventListener(tipo, () => window.setTimeout(decidirRevisar, 300), true)); // «close»: al cerrar otro diálogo
document.addEventListener("click", (event) => { if (event.target.closest?.("#syncNow")) { decidir.despues.clear(); decidirRevisar(); } }, true); // «Sincronizar» vuelve a preguntar lo aplazado
