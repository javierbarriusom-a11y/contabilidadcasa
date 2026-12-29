(function attachCuentaApartada(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCuentaApartada = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCuentaApartada() {
  "use strict";

  // NÚCLEO SIN CONECTAR (27/12/2026, docs/CUENTAS_APARTADAS_DISENO_2026-12-27.md, #975). La app NO lo carga. Al entrar otra cuenta en el dispositivo, aparta en IndexedDB todo lo de la anterior,
  // lo comprueba y pone lo de quien entra. No decide cuándo, no pinta nada y no recarga: eso es de quien lo llame, que además tiene que tener la app tapada y el turno exclusivo.
  //
  //   1. Marca en `localStorage` (se lee al abrir, antes que ningún dato).   2. Copia en IndexedDB.   3. Se relee y se compara con lo que hay.   4. «apartado»: ya está a salvo.
  //   5. Se quita lo anterior y se pone lo de quien entra.   6. Se comprueba y se quitan las anotaciones.
  //
  // Hasta el paso 4 no se ha tocado nada y se puede dejar. Desde el 4 se completa hacia delante, y repetirlo da lo mismo.

  const CAMBIO_EN_CURSO = "cambio-de-cuenta";
  const DUENO_DEL_DISPOSITIVO = "dueno-del-dispositivo";
  const DESCONOCIDO = "";

  // El origen (…github.io) se comparte con otros sitios: solo se toca lo que se reconoce como de Finanzas Casa. tests/cuenta-apartada.test.cjs exige que toda clave que use el código conste aquí.
  /** Van con el nombre del libro detrás: «seriesOverrides:Mi libro.xlsx». */
  const CON_LIBRO = new Set(`adelantos-hogar ajuste-mes-aplicado anyo-resumen balanceSettings bank-actuals-applied budgetPartidaOverrides budgetSurplusChoices budgets
    calm-coverage-inputs canonicalDailyEngineV1 canonicalDecisionsV1 canonicalEngineV1 canonicalLedgerV1 canonicalStateV1 capture-log card-cycles card-purchases charge-days cierre-aprendizaje
    cierre-guia cierre-report-archive cirbe-report contingency-plan control-referencia-original customPlanningRows dataInbox datos-importar-borrador datos-importar-historial-huellas
    datos-importar-ignorados debt-capital-snapshot-at-close debtContractCustomEntries debtContractHiddenExampleIds debtContractOverrides debtLiquidations debtRoadmapState decisionEvents
    decisionWorkflowV1 deletedPlanningRows deuda-cierres deuda-hitos deuda-oferta-reunificacion deuda-ofertas deuda-prestamo-saldar dex5-first-use-at dex5-onboarding-dismissed e11b
    e13SavedScenarios e17-navigation-preferences escenario-motor-custom-types escenario-motor-saved eventos-hogar expected-answers expected-auto expenseActuals fiscal-data fiscal-done
    forecast-bridge-snapshots forecast-layers-data foto-mes gasto-variable-apartados housing-index-data importBatches incomeActuals investment-policy iv1-valuation-snapshots kit-entidad
    laboratorio-rejected-writes ledger-coverage liquidity-backtest mes-plantilla-nombres month-close-balances month-letters monthClosures movementActionTypes movementMappings net-worth-data
    new-life-definitive next-euro-inputs nombres-movimientos ocurrencia-fechas payroll-split-drafts payslips period-selector-preference personal-allowances plan-2027-aplicado
    plan-anyo-pasado-descartados plan-deuda-compromiso plan-deuda-respuestas plan-optimo-colchon plan-optimo-comisiones plan-optimo-margen plan-optimo-orden plan-optimo-quitas policy-reasons
    portfolio-valuations prevision-ajustes prevision-v2-cargos prevision-v2-fotos procedencia-nube projects pv3-learning-snapshot pv5-diary pvc16-non-recurring-months pvc17-health-snapshot pvc6-forecast-snapshots
    rate-indices rate-review receiptAttachments reminders-settings repaso-semanal revision-trimestral rowLabelOverrides scenarioSettings seriesOverrides shadow-debt-answers
    statement-anomaly-answers statement-profiles-data traspasos-descartados updateReceipts visit-counts zero-base-data`.split(/\s+/));
  const SIN_LIBRO = new Set(`balance-pulse-times cierre-v2-modo cuota-liberada-vistas deuda-contratos-v2-modo deuda-ofertas-v2-modo deuda-plan-v2-modo elegir-partida-recientes
    finance-e18-local-health financeDashboard:workbookOverride:v1 finanzas-borrador-gasto finanzas-oculto-en finding-test funciones-en-prueba funciones-en-prueba-banderas funciones-en-prueba-volver
    historial-cambios lista-espera medidor-utilidad novedades-ultima-vista nube-cabecera nube-sin-sesion pestana-choques pestana-copia plegados-aperturas prevision-v2-horizonte
    prevision-v2-umbral prevision-v2-vista simulador-v2-modo usage-days`.split(/\s+/));
  SIN_LIBRO.add("planDeudaV5SinEntidad C"); // debt-roadmap.html abierto fuera de la app; lleva un espacio
  const PREFIJOS = ["financeDashboard:durableOutbox:v1:", "nube-restauracion:", "pestana-decidir:", "migration:variable-operational-"];
  /** Preferencias del aparato, sin datos de nadie, y el candado de «Solo mirar», que cambiar de cuenta no puede quitar. Ampliar esta lista es dejar algo a la vista de la otra cuenta. */
  const DEL_DISPOSITIVO = new Set("atajos-apagados finanzas-almacen-persistente guardado-en-curso ocultar-cifras solo-mirar tabler-variante tema-preferencia theme-preference".split(" "));

  /** «propia» se aparta; «dispositivo», «mecanismo» y «ajena» no se leen, ni se copian, ni se quitan. */
  function clase(clave) {
    if (clave === CAMBIO_EN_CURSO || clave === DUENO_DEL_DISPOSITIVO || clave === "cuenta-requiere-validacion" || clave === "cuenta-continuidad-local") return "mecanismo";
    if (DEL_DISPOSITIVO.has(clave)) return "dispositivo";
    if (SIN_LIBRO.has(clave) || PREFIJOS.some((prefijo) => clave.startsWith(prefijo))) return "propia";
    const corte = clave.indexOf(":");
    return corte > 0 && CON_LIBRO.has(clave.slice(0, corte)) ? "propia" : "ajena";
  }

  const iguales = (a, b) => {
    const [ka, kb] = [Object.keys(a), Object.keys(b)];
    return ka.length === kb.length && ka.every((clave) => Object.hasOwn(b, clave) && a[clave] === b[clave]);
  };

  /** Qué libros y qué claves sin libro lleva una copia. Se guarda con ella y se vuelve a calcular antes de reponerla: tiene que salir lo mismo. */
  function inventario(datos) {
    const libros = {}, globales = [];
    Object.keys(datos).sort().forEach((clave) => {
      const corte = clave.indexOf(":");
      if (corte < 1 || !CON_LIBRO.has(clave.slice(0, corte))) { globales.push(clave); return; }
      const libro = clave.slice(corte + 1).replace(/:antes-de-sincronizar$/, "");
      libros[libro] = [...(libros[libro] || []), clave];
    });
    return { libros: Object.entries(libros).sort(([x], [y]) => (x < y ? -1 : 1)), globales };
  }
  const mismoInventario = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const libroDe = (clave) => (CON_LIBRO.has(clave.slice(0, Math.max(0, clave.indexOf(":")))) ? clave.slice(clave.indexOf(":") + 1).replace(/:antes-de-sincronizar$/, "") : null);
  /** Lo que identifica una entrega y su contenido: con esto igual, es la misma repetida. */
  const contenido = ({ titular, libro, generacion, cambio, clave, valor }) => JSON.stringify([titular, libro, generacion, cambio, clave, valor]);
  /** Un cambio que se puede guardar aparte: consta de quién es, en qué libro, desde qué generación y cuál es. `valor` null: lo ha borrado. */
  function comprobarEntrega({ titular, libro, generacion, cambio, clave, valor }) {
    const textos = [libro, generacion, cambio, clave].every((texto) => typeof texto === "string" && texto);
    if (!textos || typeof titular !== "string" || !(typeof valor === "string" || valor === null)) throw new TypeError("La entrega no dice de quién es, de qué libro o qué cambia.");
    if (clase(clave) !== "propia" || ![null, libro].includes(libroDe(clave))) throw new TypeError("La clave no es de ese libro.");
    return { titular, libro, generacion, cambio, clave, valor };
  }

  /** Una copia que se puede usar: de quien se espera, comprobada, solo con claves nuestras y con el inventario que se anotó. */
  const copiaValida = (copia, id, titular) => Boolean(copia && copia.id === id && copia.titular === titular && copia.comprobado === true && copia.datos && Array.isArray(copia.tardias)
    && Object.entries(copia.datos).every(([clave, valor]) => clase(clave) === "propia" && typeof valor === "string") && mismoInventario(copia.inventario, inventario(copia.datos)));

  /** Por qué no se ha podido: `dueno` (quien llama dice una dueña que no es la que consta), `incoherente` (las anotaciones no cuadran: no se toca ni se enseña nada), `marca`, `apartar`, `comprobar`, `cambiado` (otra pestaña no para de escribir), `reponer`, `anotar` o `entregar`. `aSalvo`: lo anterior ya está apartado y comprobado. */
  class NoCambiado extends Error {
    constructor(motivo, aSalvo, cause) {
      super(`No se ha podido cambiar de cuenta (${motivo}).`, { cause });
      this.motivo = motivo;
      this.aSalvo = aSalvo;
    }
  }

  /**
   * @param {{ storage: Storage, almacen: ReturnType<typeof almacenIndexedDb>, sesion: () => string, ahora?: () => string, nuevaId?: () => string }} opciones
   * `sesion`: la cuenta que tiene la sesión en este momento. Se vuelve a mirar antes de dar el cambio por hecho.
   */
  function crear({ storage, almacen, sesion, ahora = () => new Date().toISOString(), nuevaId = () => globalThis.crypto.randomUUID() }) {
    const claves = () => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((clave) => clase(clave) === "propia");
    const propias = () => Object.fromEntries(claves().map((clave) => [clave, storage.getItem(clave)]));
    const marca = () => {
      const texto = storage.getItem(CAMBIO_EN_CURSO);
      if (texto === null) return null;
      try { const { op, de, a } = JSON.parse(texto); if (op && a) return { op, de: de || DESCONOCIDO, a }; } catch { /* ilegible: consta que hay un cambio a medias, no cuál */ }
      return { op: "", de: DESCONOCIDO, a: "" };
    };
    /** De quién es la copia puesta según #971. Solo se mira si aún no consta la dueña: es lo único que puede confirmar lo que diga quien llama. */
    const duenoAnterior = () => {
      const [, usuario = "", entera = ""] = (storage.getItem("pestana-copia") || "").split("|");
      return entera === "si" ? usuario.trim() : DESCONOCIDO;
    };
    const dueno = () => storage.getItem(DUENO_DEL_DISPOSITIVO) || DESCONOCIDO;
    /** Escribe y lo comprueba: «Solo mirar» descarta las escrituras sin dar error. */
    const poner = (clave, valor) => {
      storage.setItem(clave, valor);
      if (storage.getItem(clave) !== valor) throw new Error("El navegador no ha guardado el dato.");
    };

    /** Copia, relee y compara con lo que hay ahora. Si otra pestaña ha escrito entre medias, vuelve a empezar. No toca `localStorage`. */
    async function apartar(cambio) {
      for (let vez = 0; vez < 4; vez += 1) {
        const datos = propias();
        try {
          await almacen.escribir({ poner: [["diario", { ...cambio, id: cambio.op, fase: "apartando" }], ["apartados", { id: cambio.op, titular: cambio.de, creado: ahora(), comprobado: false, datos, inventario: inventario(datos), tardias: [] }]] });
        } catch (causa) { throw new NoCambiado("apartar", false, causa); }
        let copia;
        try { copia = await almacen.leer("apartados", cambio.op); } catch (causa) { throw new NoCambiado("comprobar", false, causa); }
        if (!copia || !iguales(copia.datos, datos) || !mismoInventario(copia.inventario, inventario(datos))) throw new NoCambiado("comprobar", false);
        if (!iguales(datos, propias())) continue;
        const destino = (await almacen.listar("apartados").catch((causa) => { throw new NoCambiado("comprobar", false, causa); }))
          .filter((apartado) => apartado.comprobado && apartado.titular === cambio.a).sort((x, y) => y.creado.localeCompare(x.creado))[0];
        if (destino && !copiaValida(destino, destino.id, cambio.a)) throw new NoCambiado("incoherente", false); // hay algo suyo, pero no es de fiar: mejor parar que empezar sin ello
        const diario = { ...cambio, id: cambio.op, fase: "apartado", inventario: copia.inventario, reponer: destino?.id || "", inventarioReponer: destino?.inventario || null };
        try { await almacen.escribir({ poner: [["apartados", { ...copia, comprobado: true }], ["diario", diario]] }); } catch (causa) { throw new NoCambiado("anotar", false, causa); }
        return diario;
      }
      throw new NoCambiado("cambiado", false);
    }

    /** Lo que ha aparecido y no es ni lo apartado ni lo que se está poniendo: lo ha escrito una pestaña atrasada. Se guarda con lo de su titular antes de quitarlo. */
    async function guardarTardias(diario, destino) {
      for (let vez = 0; vez < 4; vez += 1) {
        const apartado = await almacen.leer("apartados", diario.op);
        if (!apartado?.comprobado) throw new Error("Falta lo apartado.");
        const consta = (clave, valor) => apartado.datos[clave] === valor || destino[clave] === valor || apartado.tardias.some((t) => t.clave === clave && t.valor === valor);
        const nuevas = Object.entries(propias()).filter(([clave, valor]) => !consta(clave, valor)).map(([clave, valor]) => ({ clave, valor, cuando: ahora() }));
        if (!nuevas.length) return consta;
        await almacen.escribir({ poner: [["apartados", { ...apartado, tardias: [...apartado.tardias, ...nuevas] }]] });
      }
      throw new Error("Otra pestaña no deja de escribir.");
    }

    /** Antes de tocar nada: la operación, la marca, la dueña, lo apartado y lo que se va a reponer tienen que contar lo mismo. Si no, se para. Devuelve lo que hay que reponer. */
    async function comprobarDiario(diario) {
      const no = (que) => { throw new NoCambiado("incoherente", false, new Error(que)); };
      const puesta = marca();
      if (diario.fase !== "apartado" || !diario.op || diario.id !== diario.op || !diario.a || diario.a === diario.de) no("La operación no es válida.");
      if (!puesta || (puesta.op && (puesta.op !== diario.op || puesta.de !== diario.de || puesta.a !== diario.a))) no("La marca es de otra operación.");
      if (![diario.de, diario.a].includes(dueno())) no("La dueña que consta es otra.");
      const apartado = await almacen.leer("apartados", diario.op);
      if (!copiaValida(apartado, diario.op, diario.de) || !mismoInventario(apartado.inventario, diario.inventario)) no("Lo apartado no es de esta operación.");
      if (!diario.reponer) {
        if ((await almacen.listar("apartados")).some((copia) => copia.titular === diario.a && copia.comprobado)) no("Quien entra tiene algo apartado y no consta.");
        return null;
      }
      const repuesto = await almacen.leer("apartados", diario.reponer);
      if (diario.reponer === diario.op || !copiaValida(repuesto, diario.reponer, diario.a) || !mismoInventario(repuesto.inventario, diario.inventarioReponer)) no("Lo que se iba a reponer no es de quien entra.");
      return repuesto;
    }

    /** Desde aquí lo anterior está a salvo. Deja el dispositivo exactamente con lo de quien entra. Repetirlo da lo mismo. */
    async function completar(diario) {
      try {
        const repuesto = await comprobarDiario(diario);
        const destino = repuesto?.datos || {};
        const consta = await guardarTardias(diario, destino);
        const sobran = claves().filter((clave) => storage.getItem(clave) !== destino[clave]);
        if (sobran.some((clave) => !consta(clave, storage.getItem(clave)))) throw new Error("Otra pestaña ha escrito a la vez."); // sin esperas entre esto y quitarlas
        sobran.forEach((clave) => storage.removeItem(clave));
        Object.entries(destino).forEach(([clave, valor]) => { if (storage.getItem(clave) !== valor) poner(clave, valor); });
        poner(DUENO_DEL_DISPOSITIVO, diario.a);
        if (!iguales(propias(), destino)) throw new Error("Lo puesto no coincide.");
        // Lo repuesto vuelve a estar en su sitio y comprobado: deja de estar apartado. Si llevaba escrituras tardías, se conserva para poder revisarlas.
        const quitar = [["diario", diario.op]];
        if (repuesto && !repuesto.tardias.length) quitar.push(["apartados", repuesto.id]);
        await almacen.escribir({ quitar, poner: repuesto?.tardias.length ? [["apartados", { ...repuesto, comprobado: false, repuesto: ahora() }]] : [] });
      } catch (causa) { throw causa instanceof NoCambiado ? causa : new NoCambiado("reponer", true, causa); }
      return terminar(diario.a);
    }

    function terminar(a) {
      try {
        storage.removeItem(CAMBIO_EN_CURSO);
        if (storage.getItem(CAMBIO_EN_CURSO) !== null) throw new Error("El navegador no ha quitado la marca.");
      } catch (causa) { throw new NoCambiado("anotar", true, causa); }
      return { dueno: a, otraSesion: sesion() !== a };
    }

    /**
     * De la cuenta dueña a `a`. Devuelve el dueño y `otraSesion`: mientras tanto ha entrado otra (o nadie), y no se puede destapar sin volver a mirar.
     * La dueña es la que consta en el dispositivo. `segun`, lo que cree quien llama, no puede cambiarla: si no coincide, no se hace nada. Si no consta ninguna, `segun` solo vale cuando lo
     * confirma la marca de #971; sin confirmar, lo que hay se aparta sin asignarlo a nadie. Con un cambio a medias, primero lo termina. Hay que llamarla con el turno exclusivo.
     */
    async function cambiar({ a, segun = "" }) {
      if (!a) throw new TypeError("Falta la cuenta que entra.");
      if (marca()) return reanudar(a);
      const de = dueno() || (segun && segun === duenoAnterior() ? segun : DESCONOCIDO);
      if (segun && segun !== de) throw new NoCambiado("dueno", false);
      if (de === a) { try { poner(DUENO_DEL_DISPOSITIVO, a); } catch (causa) { throw new NoCambiado("marca", false, causa); } return { dueno: a, otraSesion: sesion() !== a }; }
      const cambio = { op: nuevaId(), de, a };
      let previos;
      try { previos = [await almacen.leer("apartados", cambio.op), ...await almacen.listar("diario")].filter(Boolean); } catch (causa) { throw new NoCambiado("comprobar", false, causa); }
      if (previos.length) throw new NoCambiado("incoherente", false); // hay un cambio a medias sin su marca, o ese identificador ya está usado
      try { poner(CAMBIO_EN_CURSO, JSON.stringify(cambio)); if (de && !dueno()) poner(DUENO_DEL_DISPOSITIVO, de); } catch (causa) { throw new NoCambiado("marca", false, causa); }
      return completar(await apartar(cambio));
    }

    /** Sigue un cambio que se quedó a medias. `a`: quién tiene la sesión ahora. Si lo anterior aún no estaba a salvo y ha vuelto su dueña, se deja como estaba. */
    async function reanudar(a = sesion()) {
      const pendiente = marca();
      if (!pendiente) return { dueno: dueno(), otraSesion: sesion() !== dueno() };
      let diarios;
      try { diarios = await almacen.listar("diario"); } catch (causa) { throw new NoCambiado("comprobar", false, causa); }
      const [diario] = diarios;
      if (diarios.length > 1 || (diario && pendiente.op && diario.op !== pendiente.op)) throw new NoCambiado("incoherente", false);
      if (diario?.fase === "apartado") return completar(diario);
      if (diario && diario.fase !== "apartando") throw new NoCambiado("incoherente", false);
      // Aún sin apartar, o ya terminado. Lo que haya guardado con el identificador de esta operación tiene que ser suyo: si no, ni se quita ni se escribe encima.
      const op = diario?.op || pendiente.op;
      let copia;
      try { copia = op ? await almacen.leer("apartados", op) : undefined; } catch (causa) { throw new NoCambiado("comprobar", false, causa); }
      if (!diario && pendiente.a && dueno() === pendiente.a) { // solo faltaba quitar la marca
        if (!copiaValida(copia, op, pendiente.de)) throw new NoCambiado("incoherente", false);
        return terminar(pendiente.a);
      }
      // La copia provisional se escribe a la vez que el diario: o están las dos, o ninguna. La cuenta que entra sí puede variar: si vuelve otra, se anota primero en la marca.
      const provisional = copia && copia.id === op && copia.titular === diario?.de && copia.comprobado === false && !copia.repuesto && copia.tardias?.length === 0;
      const cuadra = diario ? provisional && diario.id === op && (!pendiente.op || pendiente.de === diario.de) : !copia;
      if (!cuadra) throw new NoCambiado("incoherente", false);
      // Lo de antes sigue en su sitio, sin tocar.
      const de = diario ? diario.de : pendiente.op ? pendiente.de : dueno();
      if (dueno() !== de && !(dueno() === DESCONOCIDO && de === duenoAnterior())) throw new NoCambiado("incoherente", false);
      if (!a) throw new NoCambiado("comprobar", false); // sin nadie dentro no se sabe para quién: sigue a medias
      if (a === de) {
        try {
          if (diario) await almacen.escribir({ quitar: [["diario", diario.op], ["apartados", diario.op]] }); // copia sin comprobar de lo que sigue puesto
          poner(DUENO_DEL_DISPOSITIVO, de);
        } catch (causa) { throw new NoCambiado("anotar", false, causa); }
        return terminar(de);
      }
      const cambio = { op: op || nuevaId(), de, a };
      try { poner(CAMBIO_EN_CURSO, JSON.stringify(cambio)); if (de && !dueno()) poner(DUENO_DEL_DISPOSITIVO, de); } catch (causa) { throw new NoCambiado("marca", false, causa); }
      return completar(await apartar(cambio));
    }

    /**
     * Guarda aparte cambios que aún no constan en el dispositivo, desde que se hacen y con quién los hizo: `{ titular, libro, generacion, cambio, clave, valor }`. `titular` DESCONOCIDO solo si de verdad no consta.
     * No toca lo que hay puesto. Entran todos o ninguno, y se releen: si lanza, quien llama los conserva en memoria y puede repetir. Repetir lo mismo no lo duplica; el mismo `cambio` con otro
     * contenido se guarda además, sin pisar el anterior. Hay que llamarla con el turno exclusivo, el mismo que para cambiar de cuenta.
     */
    async function entregar(cambios) {
      const pedidas = [...new Map(cambios.map(comprobarEntrega).map((una) => [contenido(una), una])).entries()];
      try {
        const tenemos = new Map((await almacen.listar("entregas")).map((una) => [contenido(una), una.id]));
        const nuevas = pedidas.filter(([que]) => !tenemos.has(que)).map(([que, una]) => {
          const id = nuevaId(); // nunca se repite: una retirada antigua no puede llevarse una entrega posterior
          tenemos.set(que, id);
          return { ...una, id, cuando: ahora() };
        });
        if (nuevas.length) await almacen.escribir({ anadir: nuevas.map((una) => ["entregas", una]) });
        const quedan = new Map((await almacen.listar("entregas")).map((una) => [una.id, contenido(una)]));
        if (pedidas.some(([que]) => quedan.get(tenemos.get(que)) !== que)) throw new Error("Lo guardado no coincide.");
        return pedidas.map(([que]) => tenemos.get(que));
      } catch (causa) { throw new NoCambiado("entregar", false, causa); }
    }

    /** Solo su dueña, con la sesión puesta, lo suyo en el dispositivo y ningún cambio a medias. Lo que no se sabe de quién es no se puede pedir por aquí. */
    const soloSuyo = (titular) => { if (!titular || titular !== dueno() || titular !== sesion() || marca()) throw new NoCambiado("dueno", false); };
    /** Lo que `titular` tiene entregado y sin resolver. No se aplica solo: puede haber cambiado lo mismo después. */
    async function entregas(titular) {
      soloSuyo(titular);
      const suyas = (await almacen.listar("entregas")).filter((una) => una.titular === titular);
      soloSuyo(titular); // ha podido salir mientras se leía
      return suyas.sort((x, y) => x.cuando.localeCompare(y.cuando));
    }
    /** Quita las que ya constan en su sitio o ha resuelto su dueña. Las que otra pestaña ya había quitado se pasan por alto; si alguna es de otra persona, no se quita ninguna. */
    async function retirarEntregas(titular, ids) {
      soloSuyo(titular);
      const pedidas = new Set(ids);
      if ((await almacen.listar("entregas")).some((una) => pedidas.has(una.id) && una.titular !== titular)) throw new NoCambiado("incoherente", false);
      soloSuyo(titular); // ha podido salir mientras se leía
      try { await almacen.escribir({ quitar: ids.map((id) => ["entregas", id]) }); } catch (causa) { throw new NoCambiado("anotar", false, causa); }
    }

    /** Qué hay apartado, sin los datos: ni valores ni nombres de clave. */
    const resumen = async () => (await almacen.listar("apartados")).map(({ id, titular, creado, comprobado, datos, tardias, repuesto = "" }) => ({ id, titular, creado, comprobado, repuesto, claves: Object.keys(datos).length, libros: inventario(datos).libros.length, tardias: tardias.length }));

    return { cambiar, reanudar, entregar, entregas, retirarEntregas, resumen, dueno, pendiente: () => storage.getItem(CAMBIO_EN_CURSO) !== null };
  }

  const ALMACENES = ["apartados", "diario", "entregas"];
  /** Tres almacenes en una base propia. Cada `escribir` es una transacción: entra todo o nada. */
  function almacenIndexedDb(indexedDB = globalThis.indexedDB, nombre = "finanzas-casa-cuentas") { // versión 2: con «entregas»
    async function operar(modo, tarea) {
      const base = await new Promise((resolver, rechazar) => {
        const peticion = indexedDB.open(nombre, 2);
        peticion.onupgradeneeded = () => ALMACENES.filter((almacen) => !peticion.result.objectStoreNames.contains(almacen)).forEach((almacen) => peticion.result.createObjectStore(almacen, { keyPath: "id" }));
        peticion.onsuccess = () => resolver(peticion.result);
        peticion.onerror = () => rechazar(peticion.error);
        peticion.onblocked = () => rechazar(new Error("Otra pestaña tiene ocupada la base."));
      });
      try {
        return await new Promise((resolver, rechazar) => {
          const transaccion = base.transaction(ALMACENES, modo, { durability: "strict" });
          let resultado;
          transaccion.oncomplete = () => resolver(resultado?.result);
          transaccion.onabort = () => rechazar(transaccion.error || new Error("Se ha cancelado la escritura."));
          try { resultado = tarea(transaccion); } catch (causa) { transaccion.abort(); rechazar(causa); }
        });
      } finally { base.close(); }
    }
    return {
      leer: (almacen, id) => operar("readonly", (t) => t.objectStore(almacen).get(id)),
      listar: (almacen) => operar("readonly", (t) => t.objectStore(almacen).getAll()),
      escribir: ({ poner = [], anadir = [], quitar = [] }) => operar("readwrite", (t) => {
        anadir.forEach(([almacen, valor]) => t.objectStore(almacen).add(valor)); // si ya existe, falla todo: nunca pisa
        poner.forEach(([almacen, valor]) => t.objectStore(almacen).put(valor));
        quitar.forEach(([almacen, id]) => t.objectStore(almacen).delete(id));
      }),
    };
  }

  return { crear, almacenIndexedDb, clase, inventario, NoCambiado, CAMBIO_EN_CURSO, DUENO_DEL_DISPOSITIVO, DESCONOCIDO, CON_LIBRO, SIN_LIBRO, PREFIJOS, DEL_DISPOSITIVO };
});
