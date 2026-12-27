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
    portfolio-valuations prevision-ajustes prevision-v2-cargos prevision-v2-fotos projects pv3-learning-snapshot pv5-diary pvc16-non-recurring-months pvc17-health-snapshot pvc6-forecast-snapshots
    rate-indices rate-review receiptAttachments reminders-settings repaso-semanal revision-trimestral rowLabelOverrides scenarioSettings seriesOverrides shadow-debt-answers
    statement-anomaly-answers statement-profiles-data traspasos-descartados updateReceipts visit-counts zero-base-data`.split(/\s+/));
  const SIN_LIBRO = new Set(`balance-pulse-times cierre-v2-modo cuota-liberada-vistas deuda-contratos-v2-modo deuda-ofertas-v2-modo deuda-plan-v2-modo elegir-partida-recientes
    finance-e18-local-health financeDashboard:workbookOverride:v1 finanzas-borrador-gasto finanzas-oculto-en finding-test funciones-en-prueba funciones-en-prueba-banderas funciones-en-prueba-volver
    historial-cambios lista-espera medidor-utilidad novedades-ultima-vista nube-cabecera nube-sin-sesion pestana-choques pestana-copia plegados-aperturas prevision-v2-horizonte
    prevision-v2-umbral prevision-v2-vista simulador-v2-modo usage-days`.split(/\s+/));
  const PREFIJOS = ["financeDashboard:durableOutbox:v1:", "nube-restauracion:", "pestana-decidir:", "migration:variable-operational-"];
  /** Preferencias del aparato, sin datos de nadie, y el candado de «Solo mirar», que cambiar de cuenta no puede quitar. Ampliar esta lista es dejar algo a la vista de la otra cuenta. */
  const DEL_DISPOSITIVO = new Set("atajos-apagados finanzas-almacen-persistente guardado-en-curso ocultar-cifras solo-mirar tabler-variante tema-preferencia theme-preference".split(" "));

  /** «propia» se aparta; «dispositivo», «mecanismo» y «ajena» no se leen, ni se copian, ni se quitan. */
  function clase(clave) {
    if (clave === CAMBIO_EN_CURSO || clave === DUENO_DEL_DISPOSITIVO) return "mecanismo";
    if (DEL_DISPOSITIVO.has(clave)) return "dispositivo";
    if (SIN_LIBRO.has(clave) || PREFIJOS.some((prefijo) => clave.startsWith(prefijo))) return "propia";
    const corte = clave.indexOf(":");
    return corte > 0 && CON_LIBRO.has(clave.slice(0, corte)) ? "propia" : "ajena";
  }

  const iguales = (a, b) => {
    const [ka, kb] = [Object.keys(a), Object.keys(b)];
    return ka.length === kb.length && ka.every((clave) => Object.hasOwn(b, clave) && a[clave] === b[clave]);
  };

  /** Por qué no se ha podido: `marca`, `apartar`, `comprobar`, `cambiado` (otra pestaña no para de escribir), `reponer` o `anotar`. `aSalvo`: lo anterior ya está apartado y comprobado. */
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
          await almacen.escribir({ poner: [["diario", { ...cambio, id: cambio.op, fase: "apartando" }], ["apartados", { id: cambio.op, titular: cambio.de, creado: ahora(), comprobado: false, datos, tardias: [] }]] });
        } catch (causa) { throw new NoCambiado("apartar", false, causa); }
        let copia;
        try { copia = await almacen.leer("apartados", cambio.op); } catch (causa) { throw new NoCambiado("comprobar", false, causa); }
        if (!copia || !iguales(copia.datos, datos)) throw new NoCambiado("comprobar", false);
        if (!iguales(datos, propias())) continue;
        const destino = (await almacen.listar("apartados").catch((causa) => { throw new NoCambiado("comprobar", false, causa); }))
          .filter((apartado) => apartado.comprobado && apartado.titular === cambio.a && cambio.a !== DESCONOCIDO).sort((x, y) => y.creado.localeCompare(x.creado))[0];
        const diario = { ...cambio, id: cambio.op, fase: "apartado", reponer: destino?.id || "" };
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

    /** Desde aquí lo anterior está a salvo. Deja el dispositivo exactamente con lo de quien entra. Repetirlo da lo mismo. */
    async function completar(diario) {
      try {
        const repuesto = diario.reponer ? await almacen.leer("apartados", diario.reponer) : null;
        if (diario.reponer && !repuesto) throw new Error("Falta lo que había que reponer.");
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
     * `de`: la dueña de lo que hay; `DESCONOCIDO` si no consta, y entonces se aparta sin asignarlo a nadie. Con un cambio a medias, primero lo termina.
     */
    async function cambiar({ de = dueno(), a }) {
      if (!a) throw new TypeError("Falta la cuenta que entra.");
      if (marca()) return reanudar(a);
      if (de === a) { try { poner(DUENO_DEL_DISPOSITIVO, a); } catch (causa) { throw new NoCambiado("marca", false, causa); } return { dueno: a, otraSesion: sesion() !== a }; }
      const cambio = { op: nuevaId(), de, a };
      try { poner(CAMBIO_EN_CURSO, JSON.stringify(cambio)); } catch (causa) { throw new NoCambiado("marca", false, causa); }
      return completar(await apartar(cambio));
    }

    /** Sigue un cambio que se quedó a medias. `a`: quién tiene la sesión ahora. Si lo anterior aún no estaba a salvo y ha vuelto su dueña, se deja como estaba. */
    async function reanudar(a = sesion()) {
      const pendiente = marca();
      if (!pendiente) return { dueno: dueno(), otraSesion: sesion() !== dueno() };
      let diario;
      try { diario = pendiente.op ? await almacen.leer("diario", pendiente.op) : (await almacen.listar("diario"))[0]; } catch (causa) { throw new NoCambiado("comprobar", false, causa); }
      if (diario?.fase === "apartado") return completar(diario);
      if (!diario && pendiente.a && dueno() === pendiente.a) return terminar(pendiente.a); // solo faltaba quitar la marca
      // Lo de antes sigue en su sitio, sin tocar.
      const de = pendiente.op ? pendiente.de : diario?.de || dueno();
      if (!a) throw new NoCambiado("comprobar", false); // sin nadie dentro no se sabe para quién: sigue a medias
      if (a === de) {
        try {
          if (diario) await almacen.escribir({ quitar: [["diario", diario.op], ["apartados", diario.op]] }); // copia sin comprobar de lo que sigue puesto
          poner(DUENO_DEL_DISPOSITIVO, de);
        } catch (causa) { throw new NoCambiado("anotar", false, causa); }
        return terminar(de);
      }
      const cambio = { op: diario?.op || pendiente.op || nuevaId(), de, a };
      try { poner(CAMBIO_EN_CURSO, JSON.stringify(cambio)); } catch (causa) { throw new NoCambiado("marca", false, causa); }
      return completar(await apartar(cambio));
    }

    /** Qué hay apartado, sin los datos: ni valores ni nombres de clave. */
    const resumen = async () => (await almacen.listar("apartados")).map(({ id, titular, creado, comprobado, datos, tardias, repuesto = "" }) => ({ id, titular, creado, comprobado, repuesto, claves: Object.keys(datos).length, tardias: tardias.length }));

    return { cambiar, reanudar, resumen, dueno, pendiente: () => storage.getItem(CAMBIO_EN_CURSO) !== null };
  }

  /** Dos almacenes en una base propia. Cada `escribir` es una transacción: entra todo o nada. */
  function almacenIndexedDb(indexedDB = globalThis.indexedDB, nombre = "finanzas-casa-cuentas") {
    async function operar(modo, tarea) {
      const base = await new Promise((resolver, rechazar) => {
        const peticion = indexedDB.open(nombre, 1);
        peticion.onupgradeneeded = () => ["apartados", "diario"].forEach((almacen) => peticion.result.createObjectStore(almacen, { keyPath: "id" }));
        peticion.onsuccess = () => resolver(peticion.result);
        peticion.onerror = () => rechazar(peticion.error);
        peticion.onblocked = () => rechazar(new Error("Otra pestaña tiene ocupada la base."));
      });
      try {
        return await new Promise((resolver, rechazar) => {
          const transaccion = base.transaction(["apartados", "diario"], modo, { durability: "strict" });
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
      escribir: ({ poner = [], quitar = [] }) => operar("readwrite", (t) => {
        poner.forEach(([almacen, valor]) => t.objectStore(almacen).put(valor));
        quitar.forEach(([almacen, id]) => t.objectStore(almacen).delete(id));
      }),
    };
  }

  return { crear, almacenIndexedDb, clase, NoCambiado, CAMBIO_EN_CURSO, DUENO_DEL_DISPOSITIVO, DESCONOCIDO, CON_LIBRO, SIN_LIBRO, PREFIJOS, DEL_DISPOSITIVO };
});
