// Preparar una importación sin que se note (22/12/2026, docs/IMPORTACION_APARTE.md).
//
// Ejecuta el MISMO código que importa de verdad, pero sobre copias de los datos y con un almacén recibido, y devuelve los originales antes de ceder el turno.
// Mientras corre, nada más puede ejecutarse, así que nadie ve el estado intermedio. Lo que tocaría la pantalla o la nube se apunta y se hace al aplicar.
// Con eso, `importar` guarda todo o nada: escribe los cambios de una vez y, si uno no cabe, devuelve los anteriores en el mismo instante.
(function attachImportarAparte(root) {
  "use strict";
  /* global RESTAURAR_TAMBIEN, pendingE11bApply:writable, pendingMovementMappings:writable, selectedCashflowIndex:writable, expandedCashflowYears:writable, expandedPlanningSections:writable, state:writable, baseData:writable, projects:writable, debtLiquidations:writable, decisionEvents:writable, incomeActuals:writable, expenseActuals:writable, monthClosures:writable, importBatches:writable, dataInbox:writable, updateReceipts:writable, receiptAttachments:writable, e11bSettings:writable, balanceSettings:writable, scenarioSettings:writable, customPlanningRows:writable, deletedPlanningRows:writable, seriesOverrides:writable, rowLabelOverrides:writable, movementMappings:writable, movementActionTypes:writable, debtContractOverrides:writable, debtContractCustomEntries:writable, debtContractHiddenExampleIds:writable, debtRoadmapState:writable, budgets:writable, budgetPartidaOverrides:writable, budgetSurplusChoices:writable, lastLocalSaveAt:writable, variableOperationalSpendCacheKey:writable, variableOperationalSpendCache:writable, llegaraTardeIndice:writable, previsionV2DiasCobroCache:writable */

  // Los datos del hogar en memoria: los que se guardan (saveLocalSnapshot) más `state`. Se copian enteros, porque la importación modifica varios por dentro.
  // Uno nuevo que falte aquí lo descubre la prueba que compara TODAS las variables de la app antes y después.
  const DATOS = {
    baseData: [() => baseData, (v) => { baseData = v; }],
    state: [() => state, (v) => { state = v; }],
    projects: [() => projects, (v) => { projects = v; }],
    debtLiquidations: [() => debtLiquidations, (v) => { debtLiquidations = v; }],
    decisionEvents: [() => decisionEvents, (v) => { decisionEvents = v; }],
    incomeActuals: [() => incomeActuals, (v) => { incomeActuals = v; }],
    expenseActuals: [() => expenseActuals, (v) => { expenseActuals = v; }],
    monthClosures: [() => monthClosures, (v) => { monthClosures = v; }],
    importBatches: [() => importBatches, (v) => { importBatches = v; }],
    dataInbox: [() => dataInbox, (v) => { dataInbox = v; }],
    updateReceipts: [() => updateReceipts, (v) => { updateReceipts = v; }],
    receiptAttachments: [() => receiptAttachments, (v) => { receiptAttachments = v; }],
    e11bSettings: [() => e11bSettings, (v) => { e11bSettings = v; }],
    balanceSettings: [() => balanceSettings, (v) => { balanceSettings = v; }],
    scenarioSettings: [() => scenarioSettings, (v) => { scenarioSettings = v; }],
    customPlanningRows: [() => customPlanningRows, (v) => { customPlanningRows = v; }],
    deletedPlanningRows: [() => deletedPlanningRows, (v) => { deletedPlanningRows = v; }],
    seriesOverrides: [() => seriesOverrides, (v) => { seriesOverrides = v; }],
    rowLabelOverrides: [() => rowLabelOverrides, (v) => { rowLabelOverrides = v; }],
    movementMappings: [() => movementMappings, (v) => { movementMappings = v; }],
    movementActionTypes: [() => movementActionTypes, (v) => { movementActionTypes = v; }],
    debtContractOverrides: [() => debtContractOverrides, (v) => { debtContractOverrides = v; }],
    debtContractCustomEntries: [() => debtContractCustomEntries, (v) => { debtContractCustomEntries = v; }],
    debtContractHiddenExampleIds: [() => debtContractHiddenExampleIds, (v) => { debtContractHiddenExampleIds = v; }],
    debtRoadmapState: [() => debtRoadmapState, (v) => { debtRoadmapState = v; }],
    budgets: [() => budgets, (v) => { budgets = v; }],
    budgetPartidaOverrides: [() => budgetPartidaOverrides, (v) => { budgetPartidaOverrides = v; }],
    budgetSurplusChoices: [() => budgetSurplusChoices, (v) => { budgetSurplusChoices = v; }],
  };
  // Cachés y marcas: no son datos y se recalculan solas. Se devuelven tal como estaban.
  const CACHES = {
    lastLocalSaveAt: [() => lastLocalSaveAt, (v) => { lastLocalSaveAt = v; }],
    variableOperationalSpendCacheKey: [() => variableOperationalSpendCacheKey, (v) => { variableOperationalSpendCacheKey = v; }],
    variableOperationalSpendCache: [() => variableOperationalSpendCache, (v) => { variableOperationalSpendCache = v; }],
    llegaraTardeIndice: [() => llegaraTardeIndice, (v) => { llegaraTardeIndice = v; }],
    previsionV2DiasCobroCache: [() => previsionV2DiasCobroCache, (v) => { previsionV2DiasCobroCache = v; }],
  };
  const fotografiar = (grupo) => Object.fromEntries(Object.entries(grupo).map(([nombre, [leer]]) => [nombre, leer()]));
  const poner = (grupo, valores) => Object.entries(grupo).forEach(([nombre, [, escribir]]) => escribir(valores[nombre]));

  /**
   * @param {() => any} tarea la importación. Tiene que ser síncrona: con esperas, la app vería las copias.
   * @param {{ storage: { getItem: (clave: string) => string | null, setItem: (clave: string, valor: string) => void }, tambien?: Record<string, [() => any, (valor: any) => void]> }} opciones donde lee y escribe.
   *   `tambien`: más variables que la tarea cambia, como DATOS; solo se sustituyen enteras, así que no se copian.
   * @returns {{ vigente: () => boolean, aplicar: (opciones?: { subir?: boolean }) => any }} si `tarea` falla, lanza su error con todo devuelto.
   */
  function preparar(tarea, { storage, tambien = {} }) {
    if (api.activa) throw new Error("Ya hay una importación preparándose.");
    if (typeof storage?.getItem !== "function" || typeof storage?.setItem !== "function") throw new Error("Falta el almacén de la preparación.");
    const antes = fotografiar(DATOS);
    const caches = fotografiar(CACHES);
    const otras = fotografiar(tambien);
    let otrasPreparadas;
    const huella = JSON.stringify(antes);
    const copias = structuredClone(antes); // de una vez: lo que dos variables comparten lo siguen compartiendo las copias
    const despues = [];
    let salida;
    let preparado;
    const activa = { storage, despues, subir: false };
    api.activa = activa;
    try {
      poner(DATOS, copias);
      salida = tarea();
      if (typeof salida?.then === "function") throw new Error("La importación no puede tener esperas.");
      preparado = fotografiar(DATOS);
      otrasPreparadas = fotografiar(tambien);
    } finally {
      poner(DATOS, antes);
      poner(CACHES, caches);
      poner(tambien, otras);
      api.activa = null;
    }
    let usado = false;
    /** ¿Los datos siguen como cuando se preparó? Si no, aplicar pisaría lo que haya cambiado mientras tanto. */
    const vigente = () => !usado && JSON.stringify(fotografiar(DATOS)) === huella;
    return {
      vigente,
      /** Pone lo preparado en la app y hace lo aplazado. No escribe en el almacén: eso lo hace antes quien confirma el guardado. */
      aplicar({ subir = true } = {}) {
        if (!vigente()) throw new Error("Los datos han cambiado desde que se preparó la importación.");
        usado = true;
        poner(DATOS, preparado);
        poner(tambien, otrasPreparadas);
        despues.forEach((hacer) => hacer());
        if (subir || activa.subir) scheduleLocalStoreSync(); // al importar de verdad lo pide el propio guardado: recoge en disco y en la nube la previsión ya recalculada
        return salida?.terminar ? salida.terminar() : salida;
      },
    };
  }

  /** Lee del almacén de verdad y se guarda aparte lo que se escriba. */
  function borrador(real) {
    const nuevos = new Map();
    const pendiente = (clave) => (typeof guardadoPendiente === "function" ? guardadoPendiente(clave) : null); // un cambio anterior que no cupo también cuenta
    return {
      getItem: (clave) => (nuevos.has(clave) ? nuevos.get(clave) : pendiente(clave) ?? real.getItem(clave)),
      setItem: (clave, valor) => { nuevos.set(clave, String(valor)); },
      cambios: () => Object.fromEntries([...nuevos].filter(([clave, valor]) => real.getItem(clave) !== valor || pendiente(clave) !== null)),
    };
  }

  class NoGuardado extends Error {
    /** @param {boolean} revertido comprobado leyendo: el almacén está como estaba. */
    constructor(causa, revertido, preparando = false) {
      super(revertido ? "No se pudo guardar y no ha cambiado nada." : "No se pudo guardar ni comprobar que nada haya cambiado.", { cause: causa });
      this.name = "NoGuardado";
      this.revertido = revertido;
      this.preparando = preparando; // falló la importación, no el guardado: repetir no lo arregla
    }
  }

  const PRUEBA_DE_SITIO = "prueba-de-sitio"; // no es un dato: ninguna pestaña la lee

  /** ¿Hay sitio para lo que crecen estos cambios? Reserva ese tamaño en una clave aparte y la quita: ningún dato pasa por un valor provisional que otra pestaña pueda leer. */
  function comprobarSitio(cambios, antes, real) {
    const ocupa = (clave, valor) => (valor === null ? 0 : clave.length + valor.length);
    const crece = Object.keys(cambios).reduce((suma, clave) => suma + ocupa(clave, cambios[clave]) - ocupa(clave, antes[clave]), 0) - PRUEBA_DE_SITIO.length;
    if (crece <= 0) return;
    try { real.setItem(PRUEBA_DE_SITIO, "x".repeat(crece)); } finally { real.removeItem(PRUEBA_DE_SITIO); }
  }

  /**
   * Escribe todos los cambios y comprueba leyendo, o deja lo que había. Sin esperas: ninguna otra acción de esta pestaña puede colarse a mitad.
   * `leido`: el almacén del que se partió. Antes de cada escritura se mira que esa clave siga igual: si otra pestaña la ha cambiado, no se pisa y se vuelve atrás.
   * Al volver atrás solo se tocan las claves escritas aquí: que una tenga el mismo valor no demuestra que lo haya puesto esta.
   */
  function guardar(cambios, real, { leido = null, ensayo = false } = {}) {
    const claves = Object.keys(cambios);
    const antes = Object.fromEntries(claves.map((clave) => [clave, leido ? leido[clave] ?? null : real.getItem(clave)]));
    const escritas = new Set();
    const largo = (valor) => (valor ?? "").length;
    // Primero lo que encoge: así, si el resultado cabe, ningún paso intermedio se queda sin sitio. Al volver atrás, lo mismo.
    const escribir = (cuales, de, a) => [...cuales].sort((x, y) => (largo(a[x]) - largo(de[x])) - (largo(a[y]) - largo(de[y]))).forEach((clave) => {
      if (real.getItem(clave) !== de[clave]) throw new Error("Otra pestaña ha escrito mientras se guardaba.");
      if (de[clave] === a[clave]) return;
      if (a[clave] === null) real.removeItem(clave); else real.setItem(clave, a[clave]);
      escritas.add(clave);
    });
    const estan = (cuales, valores) => [...cuales].every((clave) => real.getItem(clave) === valores[clave]);
    try {
      if (!estan(claves, antes)) throw new Error("Otra pestaña ha escrito mientras se preparaba.");
      comprobarSitio(cambios, antes, real);
    } catch (causa) {
      throw new NoGuardado(causa, true); // aún no se ha escrito nada
    }
    if (ensayo) return;
    try {
      escribir(claves, antes, cambios);
      if (!estan(claves, cambios)) throw new Error("Lo guardado no coincide con lo que se escribió.");
      if (typeof guardadoFallido === "function") claves.forEach((clave) => guardadoFallido(clave)); // lo importado sustituye a lo que esperaba sitio
    } catch (causa) {
      const propias = [...escritas];
      try { escribir(propias.filter((clave) => real.getItem(clave) === cambios[clave]), cambios, antes); } catch { /* se informa como no comprobado */ }
      throw new NoGuardado(causa, estan(propias, antes));
    }
  }

  // El navegador no deja escribir varias claves de una vez ni esperar turno en una escritura normal. Quien va a escribirlas todas lo anuncia y espera a que lo vean las demás
  // pestañas (tardan unos milisegundos); mientras, ellas dejan lo suyo para después (storageSet). Si se cierra a mitad, el anuncio caduca.
  const TURNO = "guardado-en-curso";
  const CADUCA = 3000;
  const turno = () => { const [quien, desde] = String(root.localStorage.getItem(TURNO) || "").split("|"); return Date.now() - Number(desde) < CADUCA ? quien : ""; };
  /** ¿Está otra pestaña escribiéndolo todo? */
  function ocupado() {
    try { return ![PESTANA_ID, ""].includes(turno()); } catch { return false; }
  }

  /**
   * Anuncia el turno. Con el almacén lleno hace sitio apartando un cálculo del motor, que se rehace al abrir (nunca un dato del hogar): si no, nunca se podría restaurar una copia más pequeña.
   * @returns {() => void} devuelve lo apartado, si nadie lo ha vuelto a escribir. Si no se puede anunciar, lanza.
   */
  function anunciar(marca) {
    const real = root.localStorage;
    try { root.localStorage.setItem(TURNO, marca); return () => {}; } catch (causa) {
      const clave = Object.keys(real).filter((k) => k.startsWith("canonical") && !datoDelHogar(k)).sort((a, b) => real.getItem(b).length - real.getItem(a).length)[0];
      const valor = clave && real.getItem(clave);
      if (!valor || valor.length < 200) throw causa;
      const devolver = () => { try { if (real.getItem(clave) === null) real.setItem(clave, valor); } catch { /* se rehace al abrir */ } };
      real.removeItem(clave);
      try { real.setItem(TURNO, marca); } catch (error) { devolver(); throw error; }
      return devolver;
    }
  }

  let enCurso = false;
  let veces = 0;

  /**
   * Hace `tarea` (síncrona) sin otra igual a la vez, en esta pestaña o en otra, y avisando a las demás para que no escriban datos mientras.
   * Si no consta que el turno es de esta operación, no se hace. Lo que haya cambiado durante la espera lo tiene que mirar `tarea`.
   */
  async function exclusiva(tarea) {
    const ocupada = (causa = new Error("Hay otro guardado en curso.")) => new NoGuardado(causa, true);
    if (enCurso || ocupado()) throw ocupada();
    enCurso = true;
    let vez = "", devolver = () => {};
    const nueva = () => { veces += 1; return `${PESTANA_ID}|${Date.now()}|${veces}`; };
    const hacer = async () => {
      vez = nueva();
      try { devolver = anunciar(vez); } catch (causa) { vez = ""; throw ocupada(causa); }
      await new Promise((sigue) => { root.setTimeout(sigue, 120); });
      if (root.localStorage.getItem(TURNO) !== vez || turno() !== PESTANA_ID) throw ocupada(); // otra lo ha pedido a la vez, o esta se ha quedado dormida
      return tarea();
    };
    try {
      if (!root.navigator?.locks?.request) return await hacer(); // navegadores de antes de 2022: solo el anuncio
      return await root.navigator.locks.request("finanzas-casa-dispositivo", { ifAvailable: true }, (cerrojo) => { if (!cerrojo) throw ocupada(); return hacer(); });
    } finally {
      if (vez && root.localStorage.getItem(TURNO) === vez) root.localStorage.removeItem(TURNO);
      devolver();
      enCurso = false;
    }
  }

  /** ¿Se puede leer el almacén del navegador? Sin él se puede revisar un extracto, pero no importarlo (decisión del propietario, 22/12/2026). */
  function disponible() {
    try { root.localStorage.getItem("prueba-de-lectura"); return true; } catch { return false; }
  }

  /** @returns {{ preparado: ReturnType<typeof preparar>, cambios: Record<string, string>, leido: Record<string, string> }} */
  function prepararGuardado(tarea, { tambien = {}, comprobar = null }) {
    const leido = { ...root.localStorage };
    if (typeof pestanaPonerseAlDia === "function") pestanaPonerseAlDia(); // escribe muchas claves enteras: se parte de lo último de las demás pestañas
    comprobar?.();
    if (typeof decidirPuedeEscribir === "function" && decidir.sinSitio.some(({ libro }) => !decidirPuedeEscribir(libro))) throw new NoGuardado(new Error("Falta el registro de la otra versión, o la copia es de otra cuenta."), true);
    try {
      const storage = borrador(root.localStorage);
      const preparado = preparar(tarea, { storage, tambien });
      return { preparado, cambios: storage.cambios(), leido };
    } catch (error) {
      throw new NoGuardado(error, true, true); // no se había escrito nada
    }
  }

  /**
   * Prepara, guarda y solo entonces lo pone en la app. Si lanza `NoGuardado`, los datos de la app no han cambiado.
   * `comprobar`: se llama con lo de las demás pestañas ya puesto y antes de preparar nada; si lanza, no se hace.
   */
  function importar(tarea, { tambien = {}, subir = true, comprobar = null } = {}) {
    const { preparado, cambios, leido } = prepararGuardado(tarea, { tambien, comprobar });
    const escribir = () => guardar(cambios, root.localStorage, { leido });
    if (root.FinanceHistorial?.juntar) root.FinanceHistorial.juntar(root.localStorage, escribir); else escribir();
    return preparado.aplicar({ subir });
  }

  /** ¿Se puede preparar y cabría? No escribe ningún dato. Sirve para no pedirle a la nube un cambio que aquí no se pueda guardar. Si no, lanza `NoGuardado`. */
  function ensayar(tarea, { tambien = {} } = {}) {
    const { cambios, leido } = prepararGuardado(tarea, { tambien });
    guardar(cambios, root.localStorage, { leido, ensayo: true });
  }

  /** Lo que toca la pantalla: ahora, o cuando se aplique si se está preparando sobre copias. */
  function alAplicar(hacer) {
    if (api.activa) api.activa.despues.push(hacer); else hacer();
  }

  const FALLO = {
    noGuardado: ["No se ha guardado", "No se ha podido guardar en este dispositivo. No se ha aplicado ningún cambio. Vuelve a intentarlo."],
    sinPreparar: ["No se ha podido procesar", "No se ha aplicado ningún cambio. Repetirlo no lo arreglará: avisa de este fallo."],
    sinComprobar: ["Sin comprobar", "No se ha podido comprobar si ha quedado guardado. No lo repitas todavía: recarga la página y mira si está."],
  };

  /**
   * Tickets, capturas, tablas pegadas, libros y altas a mano (28/12/2026, #975): `tarea` se guarda entera o no cambia nada, y el fallo se dice junto al botón pulsado, que sigue ahí para repetir.
   * `bloquear`: campos que no se pueden editar mientras espera, porque al acabar desaparecen con lo escrito; vuelven como estaban.
   * `vigente`: si al llegar el turno ya no vale (se ha cancelado o hay otra), no se hace. `hecho` recibe lo que devuelve `tarea`, ya guardado.
   */
  async function todoONada(tarea, { boton = null, bloquear = [], vigente = () => true, hecho = null } = {}) {
    if (todoONada.ocupada) return; // pulsado dos veces
    todoONada.ocupada = true;
    const usuario = durableOutboxId();
    const avisos = () => root.document.querySelectorAll("[data-guardar-fallo]");
    avisos().forEach((aviso) => aviso.remove());
    const bloqueados = bloquear.filter((campo) => campo && !campo.disabled);
    bloqueados.forEach((campo) => { campo.disabled = true; });
    try {
      await exclusiva(() => {
        if (!vigente()) return;
        if (durableOutboxId() !== usuario) throw new NoGuardado(new Error("La sesión ha cambiado desde que se confirmó."), true);
        const salida = importar(tarea, { tambien: { ...RESTAURAR_TAMBIEN, ...PANTALLA } });
        hecho?.(salida);
      });
    } catch (error) {
      if (error?.name !== "NoGuardado") throw error;
      console.error(error.cause || error);
      const [titulo, texto] = error.preparando ? FALLO.sinPreparar : error.revertido ? FALLO.noGuardado : FALLO.sinComprobar;
      const aviso = Object.assign(root.document.createElement("div"), { className: "data-import-log danger" });
      aviso.setAttribute("role", "alert");
      aviso.dataset.guardarFallo = "";
      aviso.style.marginBlock = "12px"; // no pegado al botón
      aviso.innerHTML = `<strong>${titulo}</strong><p>${texto}</p>`;
      if (boton?.isConnected) (boton.closest(".data-actions") || boton).before(aviso);
      else announceStatus(`${titulo}. ${texto}`);
      aviso.scrollIntoView?.({ block: "nearest" });
    } finally {
      bloqueados.forEach((campo) => { campo.disabled = false; });
      todoONada.ocupada = false;
    }
  }
  const PANTALLA = {
    pendingE11bApply: [() => pendingE11bApply, (v) => { pendingE11bApply = v; }],
    pendingMovementMappings: [() => pendingMovementMappings, (v) => { pendingMovementMappings = v; }],
    selectedCashflowIndex: [() => selectedCashflowIndex, (v) => { selectedCashflowIndex = v; }],
    expandedCashflowYears: [() => expandedCashflowYears, (v) => { expandedCashflowYears = v; }],
    expandedPlanningSections: [() => expandedPlanningSections, (v) => { expandedPlanningSections = v; }],
  };

  const api = { activa: null, alAplicar, todoONada, preparar, borrador, guardar, disponible, importar, ensayar, exclusiva, ocupado, NoGuardado };
  root.FinanceImportarAparte = api;
})(globalThis);
