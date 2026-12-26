// XGO-02 · Medidor de utilidad por función (ficha XGO-02 de docs/PROPUESTA_SEPTIMA_AUDITORIA_2026-10-17.md; P10: PR
// aparte, justo detrás de «Funciones en prueba»).
//
// Cada función registra, en este navegador y solo en agregado, si se vio, si se actuó, si se descartó y si se
// deshizo. Sin importes ni conceptos: cuentas por mes y, para Hoy, los segundos hasta la primera acción.
// - vista: días distintos en que se vio (un repintado no es otra vista; si no, la tasa de acción saldría falsa);
// - acción: cada vez que se usó para hacer algo (aceptar una regla, importar un extracto, abrir un movimiento…);
// - descarte: cada vez que se apartó (saltar un grupo, «Ver todo el detalle» o volver al diseño de siempre);
// - deshecho: cada vez que se deshizo lo hecho con ella.
// La tasa de acción es la parte de los días vistos en los que además se actuó.
//
// Lo leen dos sitios: Ajustes › Uso de la app (informe mensual por función, junto al panel de uso de WP-03) y
// «Funciones en prueba» (XGO-03), que enseña el dato junto a la métrica de cada función para que la revisión de las
// dos semanas se conteste con datos y no por impresión.
//
// XDA-05 · PR-1 (26/10/2026): además, la calibración de Clasificar. Por cada grupo aceptado, su confianza (alta, media,
// baja o sin propuesta), si se aceptó la propuesta tal cual o se eligió otra partida, los segundos que costó y si luego
// se deshizo; desde el 14/11/2026, si no había propuesta, el tipo del grupo (TIPOS_SIN). Tampoco aquí hay conceptos ni importes. De ahí sale la puerta del PR-2 (aceptar en bloque los grupos de
// confianza alta): 20 grupos de alta o más, con el 95 % o más aceptados tal cual y sin deshacer.
//
// Coste del cierre (4/11/2026, sesión 399; plan de la sesión aprobado por el hogar): cuánto cuesta de verdad cerrar un
// mes, para comparar el de noviembre con la línea base de octubre (unos 45 min, dicho por el hogar). Mientras haya un
// mes ya terminado sin firmar (el que enseña Cierre), cuenta el tiempo activo en Cierre, Movimientos (con Clasificar)
// y Registrar (saldos e Importar): entre dos toques, teclas o desplazamientos seguidos, como mucho 3 min, que un rato
// parado no es trabajo. Guarda también los días en que se trabajó, los grupos sin partida de ese mes al empezar a
// medir y, al firmar, cuántos movimientos quedaron en «Por clasificar». Sin importes ni conceptos, y solo en este
// navegador (el hogar cierra en el ordenador). Lo enseñan «Lo que guarda la firma» en el cierre nuevo y el informe de
// Uso de la app, junto a «Cierre nuevo».
(function exposeFinanceMedidor(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceMedidor = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createFinanceMedidor() {
  "use strict";

  const STORAGE_KEY = "medidor-utilidad";
  const KEEP_MONTHS = 6;
  const KEEP_CLAVES = 50;
  const KEEP_TIEMPOS = 30;
  const EVENTOS = ["vista", "accion", "descarte", "deshecho"];
  const KEEP_CALIBRACION = 300;
  // N26: las áreas de Hoy (las de HOY_V2_AREAS) y cuántas alturas se guardan.
  const AREAS_HOY = ["hoy", "mes", "caja", "patrimonio", "seguimiento"];
  const KEEP_ALTURAS = 40;
  // N97: los últimos arranques medidos y el tope (un minuto: más es una carga en segundo plano, no una espera).
  const KEEP_ARRANQUES = 30;
  const MAX_ARRANQUE_MS = 60000;
  // N37: la altura de otras tres pantallas largas (id de la vista → nombre en el informe), medida igual que la de Hoy.
  const PANTALLAS = Object.freeze({ "planificacion-partidas": "partidas", "inversion-cartera": "cartera", ajustes: "ajustes" });
  const RUTAS_PANTALLA = Object.freeze(Object.values(PANTALLAS));
  const CONFIANZAS = ["alta", "media", "baja", "sin"];
  // XDA-05 (14/11/2026): de qué tipo es cada grupo que se aceptó sin propuesta, para saber qué señal le falta a la
  // propuesta (Bizum a una persona, transferencia, recibo, comercio que el hogar aún no tenía en ninguna regla o concepto
  // sin ningún nombre reconocible). Solo el tipo: ni el concepto ni el importe. [singular, plural], en el orden del informe.
  const TIPOS_SIN = {
    bizum: ["Bizum", "Bizum"],
    transferencia: ["transferencia", "transferencias"],
    recibo: ["recibo", "recibos"],
    comercio: ["comercio sin reglas", "comercios sin reglas"],
    "sin-nombre": ["sin nombre reconocible", "sin nombre reconocible"],
  };
  const PUERTA_GRUPOS = 20;
  const PUERTA_PCT = 95;
  const CIERRE_PAUSA_S = 180;
  const CIERRE_VISTAS = ["cierre", "movements", "registrar"];
  const KEEP_CIERRES = 12;
  // DEC-45: «¿te sirve?» en Novedades. Una respuesta por línea (la última), con su fecha; como mucho estas.
  const KEEP_NOVEDADES = 300;
  const OPINIONES = ["si", "no"];
  // UND-26: fallos por fichero y mes; como mucho estos ficheros por mes y este número por fichero.
  const FICHERO_FALLO = /^(?:otro|(?:views\/)?[\w.-]{1,60}\.js)$/;
  const KEEP_FICHEROS_FALLO = 30;
  const MAX_FALLOS = 9999;
  // El primer cierre real (octubre de 2026) no se midió: lo dijo el hogar el 4/11 (docs/REVISION_POST_CIERRE_2026-11.md).
  const CIERRE_LINEA_BASE = { mes: "2026-10", minutos: 45 };

  // Lo que se mide de cada función y cómo se dice ([singular, plural]; vacío = no aplica). El orden es el del informe.
  const FUNCIONES = [
    { id: "tema-v2", nombre: "Diseño nuevo", accion: null, descarte: ["vuelta al de siempre", "vueltas al de siempre"], deshecho: null },
    { id: "hoy-v2", nombre: "Hoy nuevo", accion: ["acción", "acciones"], descarte: ["vez «Ver todo el detalle»", "veces «Ver todo el detalle»"], deshecho: null },
    { id: "movimientos-v2", nombre: "Movimientos nuevo", accion: ["acción", "acciones"], descarte: ["vez «Ver todo el detalle»", "veces «Ver todo el detalle»"], deshecho: null },
    { id: "importar-v2", nombre: "Importar en tres pasos", accion: ["extracto importado", "extractos importados"], descarte: ["vez al asistente de siempre", "veces al asistente de siempre"], deshecho: ["lote deshecho", "lotes deshechos"] },
    { id: "clasificar-v2", nombre: "Clasificar por lotes", accion: ["regla aceptada", "reglas aceptadas"], descarte: ["grupo saltado", "grupos saltados"], deshecho: ["regla deshecha", "reglas deshechas"] },
    { id: "repaso-v2", nombre: "Repaso semanal", accion: ["repaso terminado", "repasos terminados"], descarte: ["repaso a medias", "repasos a medias"], deshecho: null },
    // DEC-22: el aviso del domingo del calendario abre el repaso. Cada apertura desde ese enlace es una acción.
    { id: "repaso-enlace", nombre: "Repaso desde el calendario", accion: ["repaso empezado desde el aviso", "repasos empezados desde el aviso"], descarte: null, deshecho: null },
    { id: "cierre-v2", nombre: "Cierre nuevo", accion: ["acción o firma", "acciones o firmas"], descarte: ["vez «el cierre paso a paso»", "veces «el cierre paso a paso»"], deshecho: null },
    { id: "prevision-v2", nombre: "Previsión nueva", accion: ["horizonte cambiado o ida a otra pantalla", "horizontes cambiados o idas a otra pantalla"], descarte: ["vez «Ver todo el detalle»", "veces «Ver todo el detalle»"], deshecho: null },
    // Pestaña propia desde el 25/12/2026: hasta ese día lo suyo contaba en «Previsión nueva».
    { id: "agenda", nombre: "Agenda (Plan)", accion: ["movimiento abierto, filtrado o cambiado", "movimientos abiertos, filtrados o cambiados"], descarte: null, deshecho: null },
    { id: "deuda-plan-v2", nombre: "Deuda nueva", accion: ["mes marcado o plan guardado", "meses marcados o planes guardados"], descarte: ["vez «Ver todo el detalle»", "veces «Ver todo el detalle»"], deshecho: null },
    // TRE-D2: el panel «Ajustar el plan». Una apertura con algún ajuste tocado es una acción; «Restablecer lo recomendado», un descarte.
    { id: "deuda-ajustar", nombre: "Ajustar el plan", accion: ["apertura con un ajuste", "aperturas con algún ajuste"], descarte: ["vez «Restablecer lo recomendado»", "veces «Restablecer lo recomendado»"], deshecho: null },
    // TRE-D3c: «Comparar con otras formas». Acción: ver una ruta, usar el otro orden o guardar una forma como escenario.
    { id: "deuda-comparar", nombre: "Comparar con otras formas", accion: ["ida a una forma o escenario guardado", "idas a una forma o escenarios guardados"], descarte: null, deshecho: null },
    // TRE-D4: Deuda › Contratos nuevo. Acción: un contrato guardado desde su ficha; descarte: «Ver todo el detalle».
    { id: "deuda-contratos-v2", nombre: "Contratos nuevos", accion: ["contrato guardado desde su ficha", "contratos guardados desde su ficha"], descarte: ["vez «Ver todo el detalle»", "veces «Ver todo el detalle»"], deshecho: null },
    // TRE-D5a: la bandeja de Ofertas. Acción: una oferta añadida, metida en el plan, guardada como escenario o al historial.
    { id: "deuda-ofertas-v2", nombre: "Ofertas nuevas", accion: ["oferta añadida o decidida", "ofertas añadidas o decididas"], descarte: ["vez «Ver todo el detalle»", "veces «Ver todo el detalle»"], deshecho: null },
    { id: "simulador-v2", nombre: "Simulador de deuda nuevo", accion: ["estrategia guardada o acuerdo marcado", "estrategias guardadas o acuerdos marcados"], descarte: ["vez «Ver el simulador anterior»", "veces «Ver el simulador anterior»"], deshecho: null },
    { id: "huella-extracto", nombre: "Huella anónima del extracto", accion: ["huella copiada", "huellas copiadas"], descarte: null, deshecho: null },
    { id: "copia-aviso", nombre: "Aviso de la copia de seguridad", accion: ["copia descargada desde el aviso", "copias descargadas desde el aviso"], descarte: null, deshecho: null },
    { id: "plan-v2", nombre: "Plan nuevo", accion: ["previsto guardado o ida a otra pantalla", "previstos guardados o idas a otra pantalla"], descarte: ["vez «la tabla de siempre»", "veces «la tabla de siempre»"], deshecho: null },
    { id: "aportado", nombre: "Aportado frente a valor", accion: ["valoración buscada desde aquí", "valoraciones buscadas desde aquí"], descarte: ["vez apagada", "veces apagada"], deshecho: null },
    { id: "siguiente-paso", nombre: "Siguiente paso de la cartera", accion: ["acción seguida desde aquí", "acciones seguidas desde aquí"], descarte: ["vez apagada", "veces apagada"], deshecho: null },
    { id: "dinero-parado", nombre: "Dinero parado", accion: ["vez llevado a la escalera o comparado", "veces llevado a la escalera o comparado"], descarte: ["vez apagado", "veces apagado"], deshecho: null },
    { id: "cierre-guia", nombre: "Guía del cierre", accion: ["paso marcado", "pasos marcados"], descarte: ["vez plegada", "veces plegada"], deshecho: null },
    { id: "antes-de-decidir", nombre: "Antes de decidir", accion: null, descarte: ["vez apagada", "veces apagada"], deshecho: null },
    { id: "descubierto", nombre: "El arreglo más barato", accion: null, descarte: ["vez apagada", "veces apagada"], deshecho: null },
    { id: "ver-ejemplo", nombre: "Ver con datos de ejemplo", accion: ["alta empezada tras el ejemplo", "altas empezadas tras el ejemplo"], descarte: ["vez apagada", "veces apagada"], deshecho: null },
    { id: "lo-que-pide", nombre: "Lo que la app te pide", accion: ["dato buscado desde aquí", "datos buscados desde aquí"], descarte: ["vez apagada", "veces apagada"], deshecho: null },
    // FX-62 (BACKLOG_NOVIEMBRE_OLEADA_1.md, S0): Previsión y Escenarios, medidos antes de rehacerlos (C2, FX-20), para que su
    // revisión de 14 días tenga un antes con que compararse.
    { id: "prevision", nombre: "Previsión", accion: ["horizonte, mes o periodo elegido", "horizontes, meses o periodos elegidos"], descarte: null, deshecho: null },
    { id: "escenarios", nombre: "Escenarios", accion: ["decisión simulada o escenario guardado", "decisiones simuladas o escenarios guardados"], descarte: null, deshecho: null },
    // DEC-45 (21/11/2026): «¿te sirve?» en cada línea reciente de Novedades. Vista = abrir Novedades; «sí» cuenta como acción,
    // «no» como descarte y quitar la respuesta como deshecho. Qué línea dice cada cosa se guarda aparte (`novedades`).
    { id: "novedades", nombre: "Novedades («¿te sirve?»)", accion: ["«sí, me sirve»", "«sí, me sirve»"], descarte: ["«no me sirve»", "«no me sirve»"], deshecho: ["respuesta quitada", "respuestas quitadas"] },
    { id: "banda-dia", nombre: "Qué mueve cada día", accion: ["día de cargo buscado desde aquí", "días de cargo buscados desde aquí"], descarte: ["vez apagada", "veces apagada"], deshecho: null },
    // UND-23 (undécima auditoría; 22/11/2026): las áreas de Hoy, una a una. Vista = días en que se abrió el área; acción = lo
    // que se hizo desde ella (las mismas acciones que cuenta «Hoy nuevo»). Con la revisión de las dos semanas, el área que no se
    // abra se funde en otra. El tiempo en cada área no se mide: haría falta un reloj por área y no cambia esa decisión.
    { id: "hoy-area-hoy", nombre: "Hoy · área «Hoy»", accion: ["acción desde el área", "acciones desde el área"], descarte: null, deshecho: null },
    { id: "hoy-area-mes", nombre: "Hoy · área «Mes»", accion: ["acción desde el área", "acciones desde el área"], descarte: null, deshecho: null },
    { id: "hoy-area-caja", nombre: "Hoy · área «Caja»", accion: ["acción desde el área", "acciones desde el área"], descarte: null, deshecho: null },
    { id: "hoy-area-patrimonio", nombre: "Hoy · área «Patrimonio y deuda»", accion: ["acción desde el área", "acciones desde el área"], descarte: null, deshecho: null },
    { id: "hoy-area-seguimiento", nombre: "Hoy · área «Seguimiento»", accion: ["acción desde el área", "acciones desde el área"], descarte: null, deshecho: null },
    // UND-02: los días en que Hoy no pudo dibujar la previsión (vista) y las veces que se pulsó «Recalcular» (acción). Objetivo: 0.
    { id: "hoy-sin-grafico", nombre: "Hoy · «No he podido dibujar la previsión»", accion: ["vez «Recalcular»", "veces «Recalcular»"], descarte: null, deshecho: null },
    // UND-06: las aperturas de un área de Hoy que llevaba indicador (a comparar con las vistas de cada área, UND-23).
    { id: "hoy-indicador", nombre: "Hoy · áreas abiertas con indicador", accion: ["apertura con indicador", "aperturas con indicador"], descarte: null, deshecho: null },
    // UND-13 (DEC-26): el kit para hablar con cada entidad. Vista = días en que se abrió; acción = certificado pedido o recibido.
    { id: "kit-entidad", nombre: "Kit para hablar con la entidad", accion: ["certificado pedido o recibido", "certificados pedidos o recibidos"], descarte: null, deshecho: null },
    // UND-08 (DEC-31): «¿Me lo puedo permitir?». Acción = una consulta con respuesta (una por hoja abierta). Métrica: consultas por semana.
    { id: "me-lo-permito", nombre: "¿Me lo puedo permitir?", accion: ["consulta", "consultas"], descarte: null, deshecho: null },
    // UND-17 (DEC-36): el ojo de la cabecera. Acción = ocultar las cifras; descarte = volver a enseñarlas. Vista = días en que se tocó.
    // D-N38 (duodécima auditoría): lo que la primera revisión trimestral (semana del 14/12) tiene que poder juzgar. El escenario de
    // supuestos (D-N33) no se medía: acción = elegir un escenario. Y las funciones nuevas de la duodécima, que ya anotaban.
    { id: "escenario-supuestos", nombre: "Escenario de supuestos", accion: ["escenario elegido", "escenarios elegidos"], descarte: null, deshecho: null },
    { id: "salud-motor", nombre: "Salud del cálculo", accion: ["vez «Recalcular todo»", "veces «Recalcular todo»"], descarte: null, deshecho: null },
    { id: "seguimiento-plan", nombre: "Seguimiento del plan de deuda", accion: ["plan guardado o mes contestado", "planes guardados o meses contestados"], descarte: ["vez dejado de seguir", "veces dejado de seguir"], deshecho: null },
    { id: "hitos-deuda", nombre: "Cierre de las deudas saldadas", accion: ["paso de cierre marcado", "pasos de cierre marcados"], descarte: null, deshecho: null },
    // N26: el informe para pegar. Vista = días en que se abrió; acción = informe copiado; descarte = informe del otro dispositivo sumado.
    // N34: poner varios movimientos en un evento de una vez. Vista = hoja abierta; acción = movimientos puestos (una vez por aplicar); deshecho = deshacer.
    { id: "eventos-bloque", nombre: "Eventos en bloque", accion: ["vez puestos en un evento", "veces puestos en un evento"], descarte: null, deshecho: ["vez deshecho", "veces deshecho"] },
    { id: "informe-uso", nombre: "Informe para pegar", accion: ["informe copiado", "informes copiados"], descarte: null, deshecho: null },
    { id: "copia-prueba", nombre: "Probar una copia", accion: null, descarte: null, deshecho: null },
    { id: "lanzador-concepto", nombre: "Buscar un concepto en el lanzador", accion: ["búsqueda abierta en Movimientos", "búsquedas abiertas en Movimientos"], descarte: null, deshecho: null },
    // N31 (D-N74 C2): «¿Qué es esto?» en los términos de Hoy y la Previsión. Acción = una definición abierta. Si en dos cierres no se toca, se retira.
    { id: "que-es", nombre: "¿Qué es esto?", accion: ["definición abierta", "definiciones abiertas"], descarte: null, deshecho: null },
    { id: "ocultar-cifras", nombre: "Ocultar cifras", accion: ["vez ocultadas", "veces ocultadas"], descarte: ["vez enseñadas de nuevo", "veces enseñadas de nuevo"], deshecho: null },
  ];

  function cuenta(n, [uno, varios]) {
    return `${n} ${n === 1 ? uno : varios}`;
  }

  function isoDate(date = new Date()) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function emptyStore() {
    return { meses: {}, ultimaVista: {}, ultimaAccion: {}, claves: {}, tiempos: {}, calibracion: [], cierres: {}, novedades: {}, fallos: {}, alturas: [], pantallas: [], arranques: [], vueltas: { n: 0, cortas: 0 }, desde: "" };
  }

  function normalize(raw) {
    const store = emptyStore();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return store;
    for (const [mes, porFuncion] of Object.entries(raw.meses || {})) {
      if (!/^\d{4}-\d{2}$/.test(mes) || !porFuncion || typeof porFuncion !== "object") continue;
      store.meses[mes] = {};
      for (const [id, cuentas] of Object.entries(porFuncion)) {
        const limpio = {};
        for (const key of ["vistas", "acciones", "diasAccion", "descartes", "deshechos"]) {
          const n = Number(cuentas?.[key]);
          limpio[key] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
        }
        store.meses[mes][id] = limpio;
      }
    }
    for (const key of ["ultimaVista", "ultimaAccion"]) {
      for (const [id, iso] of Object.entries(raw[key] || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) store[key][id] = iso;
    }
    for (const [id, lista] of Object.entries(raw.claves || {})) if (Array.isArray(lista)) store.claves[id] = lista.map(String).slice(-KEEP_CLAVES);
    for (const [id, lista] of Object.entries(raw.tiempos || {})) {
      if (Array.isArray(lista)) store.tiempos[id] = lista.map(Number).filter((n) => Number.isFinite(n) && n >= 0).slice(-KEEP_TIEMPOS);
    }
    if (Array.isArray(raw.calibracion)) {
      store.calibracion = raw.calibracion
        .filter((e) => e && Number.isInteger(e.i) && /^\d{4}-\d{2}$/.test(String(e.m)) && CONFIANZAS.includes(e.c))
        .map((e) => ({ i: e.i, m: e.m, c: e.c, t: e.c !== "sin" && e.t === true, x: e.x === true, s: typeof e.s === "number" && Number.isFinite(e.s) && e.s >= 0 ? e.s : null, ...(e.c === "sin" && Object.hasOwn(TIPOS_SIN, e.o) ? { o: e.o } : {}), ...(e.c !== "sin" && e.f === "d" ? { f: "d" } : {}) }))
        .slice(-KEEP_CALIBRACION);
    }
    for (const [mes, c] of Object.entries(raw.cierres || {})) {
      if (!/^\d{4}-\d{2}$/.test(mes) || !c || typeof c !== "object") continue;
      const entero = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
      const s = Number(c.s);
      store.cierres[mes] = {
        s: Number.isFinite(s) && s > 0 ? Math.round(s) : 0,
        dias: Array.isArray(c.dias) ? [...new Set(c.dias.map(String).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort().slice(-31) : [],
        grupos: entero(c.grupos),
        firmado: /^\d{4}-\d{2}-\d{2}$/.test(String(c.firmado || "")) ? c.firmado : "",
        porClasificar: entero(c.porClasificar),
      };
    }
    if (raw.novedades && typeof raw.novedades === "object" && !Array.isArray(raw.novedades)) {
      store.novedades = Object.fromEntries(Object.entries(raw.novedades)
        .filter(([id, o]) => /^[\w-]{1,80}$/.test(id) && OPINIONES.includes(o?.v) && /^\d{4}-\d{2}-\d{2}$/.test(String(o?.f || "")))
        .map(([id, o]) => [id, { v: o.v, f: o.f }])
        .sort((a, b) => b[1].f.localeCompare(a[1].f))
        .slice(0, KEEP_NOVEDADES));
    }
    for (const [mes, porFichero] of Object.entries(raw.fallos || {})) {
      if (!/^\d{4}-\d{2}$/.test(mes) || !porFichero || typeof porFichero !== "object") continue;
      const limpio = Object.entries(porFichero)
        .filter(([fichero, n]) => FICHERO_FALLO.test(fichero) && Number.isInteger(n) && n > 0)
        .slice(0, KEEP_FICHEROS_FALLO)
        .map(([fichero, n]) => [fichero, Math.min(n, MAX_FALLOS)]);
      if (limpio.length) store.fallos[mes] = Object.fromEntries(limpio);
    }
    // N26: la altura de Hoy en este dispositivo (área, ancho, alto en px redondeado a 10, día). Solo números y el nombre de un área.
    if (Array.isArray(raw.alturas)) {
      store.alturas = raw.alturas
        .filter((e) => e && AREAS_HOY.includes(e.a) && Number.isInteger(e.w) && e.w > 0 && e.w <= 4000 && Number.isInteger(e.h) && e.h > 0 && e.h <= 100000 && /^\d{4}-\d{2}-\d{2}$/.test(String(e.d || "")))
        .map((e) => ({ a: e.a, w: e.w, h: e.h, d: e.d }))
        .slice(-KEEP_ALTURAS);
    }
    // N37: lo mismo para Partidas, Cartera y Ajustes (ruta, ancho, alto en px redondeado a 10, día).
    if (Array.isArray(raw.pantallas)) {
      store.pantallas = raw.pantallas
        .filter((e) => e && RUTAS_PANTALLA.includes(e.r) && Number.isInteger(e.w) && e.w > 0 && e.w <= 4000 && Number.isInteger(e.h) && e.h > 0 && e.h <= 100000 && /^\d{4}-\d{2}-\d{2}$/.test(String(e.d || "")))
        .map((e) => ({ r: e.r, w: e.w, h: e.h, d: e.d }))
        .slice(-KEEP_ALTURAS);
    }
    // N97 (8/12/2026): cuánto tarda Hoy en tener cifras al abrir la app (ms desde el inicio de la carga, día). Solo números.
    if (Array.isArray(raw.arranques)) {
      store.arranques = raw.arranques
        .filter((e) => e && Number.isInteger(e.ms) && e.ms > 0 && e.ms <= MAX_ARRANQUE_MS && /^\d{4}-\d{2}-\d{2}$/.test(String(e.d || "")))
        .map((e) => ({ ms: e.ms, d: e.d }))
        .slice(-KEEP_ARRANQUES);
    }
    // N136 (12/12/2026): cuántas veces la app arrancó de nuevo tras haberse ocultado hacía poco (solo dos contadores, sin fechas ni contenido).
    if (raw.vueltas && typeof raw.vueltas === "object") {
      const n = Number.isInteger(raw.vueltas.n) && raw.vueltas.n > 0 ? Math.min(raw.vueltas.n, VUELTAS_MAX) : 0;
      const cortas = Number.isInteger(raw.vueltas.cortas) && raw.vueltas.cortas > 0 ? Math.min(raw.vueltas.cortas, n) : 0;
      store.vueltas = { n, cortas };
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(raw.desde || ""))) store.desde = raw.desde;
    return store;
  }

  // UND-26 (undécima auditoría; 22/11/2026): los errores de JavaScript de este navegador, contados por fichero y mes. Solo el
  // nombre del fichero (el de la app: «app.js», «views/hoy-v2.js»…) y el número; nunca el mensaje, que puede llevar datos.
  function ficheroDeFallo(origen) {
    const texto = String(origen || "");
    const match = texto.match(/(?:^|\/)((?:views\/)?[\w.-]+\.js)(?:[?#:]|$)/);
    return match && FICHERO_FALLO.test(match[1]) ? match[1] : "otro";
  }

  function registrarFallo(store, origen, hoy = isoDate()) {
    const mes = hoy.slice(0, 7);
    const fichero = ficheroDeFallo(origen);
    const delMes = store.fallos[mes] || (store.fallos[mes] = {});
    if (!(fichero in delMes) && Object.keys(delMes).length >= KEEP_FICHEROS_FALLO) return store;
    delMes[fichero] = Math.min(MAX_FALLOS, (delMes[fichero] || 0) + 1);
    if (!store.desde) store.desde = hoy;
    return prune(store, hoy);
  }

  function fraseFallos(store, mes) {
    const delMes = Object.entries(store.fallos?.[mes] || {}).sort((a, b) => b[1] - a[1]);
    if (!delMes.length) return "Ningún fallo de la app este mes en este navegador.";
    const total = delMes.reduce((sum, [, n]) => sum + n, 0);
    return `${total} ${total === 1 ? "fallo" : "fallos"} de la app este mes: ${delMes.slice(0, 5).map(([f, n]) => `${n} en ${f}`).join(", ")}${delMes.length > 5 ? "…" : ""}. Solo el fichero, nunca el mensaje.`;
  }

  function prune(store, hoy) {
    const meses = Object.keys(store.meses).sort();
    const corte = meses.slice(0, Math.max(0, meses.length - KEEP_MONTHS));
    corte.forEach((mes) => delete store.meses[mes]);
    const fallos = Object.keys(store.fallos || {}).sort();
    fallos.slice(0, Math.max(0, fallos.length - KEEP_MONTHS)).forEach((mes) => delete store.fallos[mes]);
    const cierres = Object.keys(store.cierres).sort();
    cierres.slice(0, Math.max(0, cierres.length - KEEP_CIERRES)).forEach((mes) => delete store.cierres[mes]);
    if (!store.desde) store.desde = hoy;
    return store;
  }

  // Registra un evento. `clave` evita contar dos veces lo mismo (un lote importado que se repinta); `segundos` guarda
  // el tiempo hasta la primera acción (Hoy). Devuelve el almacén nuevo, sin tocar el que recibe.
  function registrar(raw, id, evento, { hoy = isoDate(), clave = "", segundos = null } = {}) {
    const store = normalize(raw);
    if (!id || !EVENTOS.includes(evento)) return store;
    if (clave) {
      const vistas = store.claves[id] || [];
      if (vistas.includes(String(clave))) return store;
      store.claves[id] = [...vistas, String(clave)].slice(-KEEP_CLAVES);
    }
    const mes = hoy.slice(0, 7);
    if (!store.meses[mes]) store.meses[mes] = {};
    if (!store.meses[mes][id]) store.meses[mes][id] = { vistas: 0, acciones: 0, diasAccion: 0, descartes: 0, deshechos: 0 };
    const c = store.meses[mes][id];
    if (evento === "vista") {
      if (store.ultimaVista[id] === hoy) return prune(store, hoy);
      store.ultimaVista[id] = hoy;
      c.vistas += 1;
    } else if (evento === "accion") {
      c.acciones += 1;
      if (store.ultimaAccion[id] !== hoy) {
        store.ultimaAccion[id] = hoy;
        c.diasAccion += 1;
      }
      const s = Number(segundos);
      if (segundos !== null && Number.isFinite(s) && s >= 0) store.tiempos[id] = [...(store.tiempos[id] || []), Math.round(s * 10) / 10].slice(-KEEP_TIEMPOS);
    } else if (evento === "descarte") {
      c.descartes += 1;
    } else {
      c.deshechos += 1;
    }
    return prune(store, hoy);
  }

  // XDA-05: un grupo aceptado en Clasificar. `talCual` = se aceptó la partida propuesta (sin propuesta, nunca lo es);
  // `segundos` = desde que se enseñó el grupo hasta aceptarlo (como mucho 10 min: un rato con la app abierta no es
  // tardar). Cada registro lleva un número para poder marcarlo después como deshecho (corregirClasificacion). `tipo`, solo
  // para los grupos sin propuesta: uno de TIPOS_SIN (desde el 14/11/2026; los de antes no lo llevan).
  // N5 (29/11/2026): `fuente: "diccionario"` marca las propuestas del diccionario de comercios (f: "d"), para medirlas aparte: es la
  // regla de retirada de N5 (menos del 30 % tal cual en dos cierres) y separa lo que antes eran «comercios sin reglas».
  function registrarClasificacion(raw, { confianza = "sin", talCual = false, segundos = null, tipo = "", fuente = "", hoy = isoDate() } = {}) {
    const store = normalize(raw);
    const c = CONFIANZAS.includes(confianza) ? confianza : "sin";
    const s = Number(segundos);
    const i = (store.calibracion.at(-1)?.i || 0) + 1;
    const o = c === "sin" && Object.hasOwn(TIPOS_SIN, tipo) ? { o: tipo } : {};
    const f = c !== "sin" && fuente === "diccionario" ? { f: "d" } : {};
    store.calibracion = [...store.calibracion, { i, m: hoy.slice(0, 7), c, t: c !== "sin" && talCual === true, x: false, s: segundos !== null && Number.isFinite(s) && s >= 0 ? Math.round(Math.min(s, 600) * 10) / 10 : null, ...o, ...f }].slice(-KEEP_CALIBRACION);
    return prune(store, hoy);
  }

  // Deshacer la regla es corregir la propuesta: ese grupo ya no cuenta como aceptado tal cual.
  // N26: una muestra de la altura de Hoy en este dispositivo. Una por área, ancho y día (la última del día): repintar no la multiplica.
  function registrarAltura(raw, { area = "", ancho = 0, px = 0, hoy = isoDate() } = {}) {
    const store = normalize(raw);
    const w = Math.round(Number(ancho));
    const h = Math.round(Number(px) / 10) * 10;
    if (!AREAS_HOY.includes(area) || !(w > 0 && w <= 4000) || !(h > 0 && h <= 100000)) return store;
    store.alturas = [...store.alturas.filter((e) => !(e.a === area && e.w === w && e.d === hoy)), { a: area, w, h, d: hoy }].slice(-KEEP_ALTURAS);
    return store;
  }

  // N97: un arranque (ms hasta que Hoy tiene cifras). Se redondea a 10 ms; los que pasan de un minuto (la app se abrió en segundo plano) no cuentan.
  function registrarArranque(raw, { ms = 0, hoy = isoDate() } = {}) {
    const store = normalize(raw);
    const v = Math.round(Number(ms) / 10) * 10;
    if (!(v > 0 && v <= MAX_ARRANQUE_MS)) return store;
    store.arranques = [...store.arranques, { ms: v, d: hoy }].slice(-KEEP_ARRANQUES);
    return store;
  }

  // N97: se mide una vez por carga, solo si la página empezó visible (abierta en segundo plano, el reloj no dice nada) y solo hasta que
  // el bloque de cifras de Hoy (#homeKpis) tiene contenido: la misma señal que `tools/measure-load.mjs`, para comparar las dos cifras.
  function medirArranque(doc = globalThis.document, reloj = globalThis.performance) {
    if (!doc || !reloj?.now || doc.visibilityState === "hidden" || typeof MutationObserver === "undefined") return;
    let hecho = false;
    let oculto = false;
    doc.addEventListener("visibilitychange", () => { if (doc.visibilityState === "hidden") oculto = true; });
    const mirar = () => {
      if (hecho) return true;
      const kpis = doc.getElementById("homeKpis");
      if (!kpis || !kpis.children.length) return false;
      hecho = true;
      if (!oculto) guardar(registrarArranque(leer(), { ms: reloj.now() }));
      return true;
    };
    if (mirar()) return;
    const obs = new MutationObserver(() => { if (mirar()) obs.disconnect(); });
    obs.observe(doc.documentElement || doc, { childList: true, subtree: true });
    globalThis.setTimeout?.(() => obs.disconnect(), MAX_ARRANQUE_MS);
  }

  // N136 (12/12/2026) · ¿se pierde lo que se estaba escribiendo al cambiar de app? Antes de construir un borrador de formulario se mide lo que lo
  // justificaría: cuántas veces la página arranca DE CERO (carga nueva, no recarga ni vuelta desde memoria) habiéndose ocultado hacía menos de 10 minutos
  // (la pestaña o la PWA se cerró por falta de memoria mientras el hogar miraba otra app). Se guarda la hora de ocultarse (una marca, nada más)
  // y, al cargar, se cuenta. Solo contadores: ni qué se estaba haciendo ni cuándo.
  const VUELTAS_MAX = 100000;
  const VUELTA_CORTA_MS = 10 * 60 * 1000;
  const VUELTA_VALE_MS = 6 * 60 * 60 * 1000; // más de seis horas fuera ya no es «cambiar de app un momento»
  const VUELTA_CLAVE = "finanzas-oculto-en";
  function registrarVuelta(raw, { fueraMs = 0 } = {}) {
    const store = normalize(raw);
    if (!(Number.isFinite(fueraMs) && fueraMs > 0 && fueraMs <= VUELTA_VALE_MS)) return store;
    store.vueltas = { n: Math.min(store.vueltas.n + 1, VUELTAS_MAX), cortas: Math.min(store.vueltas.cortas + (fueraMs <= VUELTA_CORTA_MS ? 1 : 0), VUELTAS_MAX) };
    return store;
  }
  function medirVuelta(doc = globalThis.document, almacen = null, ahora = Date.now(), tipoNavegacion = "") {
    try {
      almacen = almacen || globalThis.localStorage;
      const marca = Number(almacen.getItem(VUELTA_CLAVE));
      almacen.removeItem(VUELTA_CLAVE);
      if (marca > 0 && tipoNavegacion !== "reload" && tipoNavegacion !== "back_forward") guardar(registrarVuelta(leer(), { fueraMs: ahora - marca }));
      const marcar = () => { try { almacen.setItem(VUELTA_CLAVE, String(Date.now())); } catch { /* sin almacenamiento: no se mide */ } };
      doc?.addEventListener?.("visibilitychange", () => { if (doc.visibilityState === "hidden") marcar(); });
      globalThis.addEventListener?.("pagehide", marcar);
    } catch { /* medir no debe romper la app */ }
  }

  // N37: una muestra de la altura de una pantalla larga. Una por ruta, ancho y día.
  function registrarPantalla(raw, { ruta = "", ancho = 0, px = 0, hoy = isoDate() } = {}) {
    const store = normalize(raw);
    const w = Math.round(Number(ancho));
    const h = Math.round(Number(px) / 10) * 10;
    if (!RUTAS_PANTALLA.includes(ruta) || !(w > 0 && w <= 4000) || !(h > 0 && h <= 100000)) return store;
    store.pantallas = [...store.pantallas.filter((e) => !(e.r === ruta && e.w === w && e.d === hoy)), { r: ruta, w, h, d: hoy }].slice(-KEEP_ALTURAS);
    return store;
  }

  function corregirClasificacion(raw, i) {
    const store = normalize(raw);
    store.calibracion = store.calibracion.map((e) => (e.i === i ? { ...e, x: true } : e));
    return store;
  }

  function mediana(valores) {
    if (!valores.length) return null;
    const orden = [...valores].sort((a, b) => a - b);
    const mid = Math.floor(orden.length / 2);
    return orden.length % 2 ? orden[mid] : Math.round(((orden[mid - 1] + orden[mid]) / 2) * 10) / 10;
  }

  // Cuentas de una función en un mes ("2026-10") o en todo lo guardado (mes vacío), con su tasa de acción.
  function resumen(raw, id, mes = "") {
    const store = normalize(raw);
    const total = { vistas: 0, acciones: 0, diasAccion: 0, descartes: 0, deshechos: 0 };
    Object.entries(store.meses)
      .filter(([key]) => !mes || key === mes)
      .forEach(([, porFuncion]) => {
        const c = porFuncion[id];
        if (c) Object.keys(total).forEach((key) => (total[key] += c[key]));
      });
    const tasa = total.vistas ? Math.min(100, Math.round((total.diasAccion / total.vistas) * 100)) : null;
    const tiempos = store.tiempos[id] || [];
    const r = { ...total, tasa, medianaSegundos: mediana(tiempos), veces: tiempos.length };
    if (id === "clasificar-v2") r.calibracion = calibracion(store, mes);
    return r;
  }

  // La calibración de un mes (o de todo lo guardado): la parte de las propuestas aceptadas tal cual, en total y por
  // confianza (por lo bajo: un 94,6 % no se enseña como 95), los segundos por grupo y la puerta del PR-2, que se mira
  // siempre con todo lo guardado.
  function calibracion(raw, mes = "") {
    const todos = normalize(raw).calibracion;
    const lista = todos.filter((e) => !mes || e.m === mes);
    const tasa = (es) => {
      const con = es.filter((e) => e.c !== "sin");
      const bien = con.filter((e) => e.t && !e.x).length;
      return { grupos: con.length, talCual: bien, pct: con.length ? Math.floor((bien / con.length) * 100) : null };
    };
    const porConfianza = Object.fromEntries(["alta", "media", "baja"].map((c) => [c, tasa(lista.filter((e) => e.c === c))]));
    const alta = tasa(todos.filter((e) => e.c === "alta"));
    const segundos = lista.map((e) => e.s).filter((s) => s !== null);
    return {
      registros: lista.length,
      ...tasa(lista),
      porConfianza,
      sinPropuesta: lista.filter((e) => e.c === "sin").length,
      diccionario: tasa(lista.filter((e) => e.f === "d")),
      sinPorTipo: Object.fromEntries(Object.keys(TIPOS_SIN).map((o) => [o, lista.filter((e) => e.c === "sin" && e.o === o).length]).filter(([, n]) => n)),
      deshechos: lista.filter((e) => e.x).length,
      medianaSegundos: mediana(segundos),
      veces: segundos.length,
      puerta: { grupos: alta.grupos, pct: alta.pct, faltan: Math.max(0, PUERTA_GRUPOS - alta.grupos), cumple: alta.grupos >= PUERTA_GRUPOS && alta.talCual * 100 >= PUERTA_PCT * alta.grupos },
    };
  }

  function decimal(n) {
    return String(n).replace(".", ",");
  }

  // « (3 Bizum, 1 transferencia, 1 comercio sin reglas)»: de más a menos y, a igualdad, en el orden de TIPOS_SIN. Los
  // registrados antes del 14/11/2026 no llevan tipo y se dicen aparte; si ninguno lo lleva, no se dice nada.
  function fraseSinPorTipo(k) {
    const porTipo = Object.entries(k.sinPorTipo || {});
    if (!porTipo.length) return "";
    const orden = Object.keys(TIPOS_SIN);
    const partes = porTipo.sort((a, b) => b[1] - a[1] || orden.indexOf(a[0]) - orden.indexOf(b[0])).map(([o, n]) => cuenta(n, TIPOS_SIN[o]));
    const sinTipo = k.sinPropuesta - porTipo.reduce((suma, [, n]) => suma + n, 0);
    if (sinTipo > 0) partes.push(`${sinTipo} sin tipo anotado`);
    return ` (${partes.join(", ")})`;
  }

  // La calibración en palabras, para la línea de Clasificar del informe y de «Funciones en prueba».
  function fraseCalibracion(k) {
    if (!k?.registros) return "";
    const partes = [];
    if (k.grupos) {
      const porConfianza = ["alta", "media", "baja"].filter((c) => k.porConfianza[c].grupos).map((c) => `${c} ${k.porConfianza[c].pct} % de ${k.porConfianza[c].grupos}`);
      partes.push(`${k.pct} % de las propuestas aceptadas tal cual (${k.talCual} de ${k.grupos}${porConfianza.length > 1 ? `; ${porConfianza.join(", ")}` : ""})`);
    }
    if (k.diccionario?.grupos) partes.push(`${cuenta(k.diccionario.grupos, ["propuesta del diccionario de comercios", "propuestas del diccionario de comercios"])}, ${k.diccionario.pct} % tal cual`);
    if (k.sinPropuesta) partes.push(cuenta(k.sinPropuesta, ["grupo sin propuesta", "grupos sin propuesta"]) + fraseSinPorTipo(k));
    if (k.medianaSegundos !== null) partes.push(`${decimal(k.medianaSegundos)} s por grupo (mediana de ${k.veces}; objetivo 4 s)`);
    // La puerta de «aceptar en bloque» (XDA-05 PR-2) ya no se enseña: el hogar retiró la propuesta el 13/11/2026 (con 0 grupos de
    // confianza alta en noviembre, 5 de 7 sin propuesta y 0 de 2 tal cual, el atasco está en las propuestas, no en aceptarlas de
    // una vez). Se sigue calculando en calibracion().puerta, por si se retoma.
    return partes.join(" · ");
  }

  function mesesGuardados(raw) {
    return Object.keys(normalize(raw).meses).sort().reverse();
  }

  // Una línea por función, en palabras: lo que enseñan el informe y «Funciones en prueba».
  function frase(id, r) {
    const f = FUNCIONES.find((item) => item.id === id);
    if (!f || (!r.vistas && !r.acciones && !r.descartes && !r.deshechos)) return "aún sin usar";
    const partes = [`vista ${r.vistas} ${r.vistas === 1 ? "día" : "días"}`];
    if (f.accion) partes.push(`${cuenta(r.acciones, f.accion)}${r.tasa === null ? "" : ` (actuasteis el ${r.tasa} % de los días)`}`);
    if (id === "hoy-v2" && r.medianaSegundos !== null) partes.push(`${String(r.medianaSegundos).replace(".", ",")} s hasta la primera acción (mediana de ${r.veces})`);
    if (id === "importar-v2" && r.medianaSegundos !== null) partes.push(`${String(Math.round(r.medianaSegundos)).replace(".", ",")} s del toque en «Importar» al extracto importado (mediana de ${r.veces})`);
    if (id === "repaso-v2" && r.medianaSegundos !== null) partes.push(`${String(Math.round((r.medianaSegundos / 60) * 10) / 10).replace(".", ",")} min por repaso (mediana de ${r.veces})`);
    if (f.descarte) partes.push(cuenta(r.descartes, f.descarte));
    if (f.deshecho) partes.push(cuenta(r.deshechos, f.deshecho));
    const k = fraseCalibracion(r.calibracion);
    if (k) partes.push(k);
    return partes.join(" · ");
  }

  // ---------- DEC-45 · «¿te sirve?» en Novedades ----------

  // La respuesta a una línea de Novedades: "si", "no" o "" (quitarla). Repetir la misma no cuenta otra vez; cambiar de «sí» a «no»
  // cuenta el «no» (el informe dice lo que se respondió, no lo que queda). Devuelve el almacén nuevo, sin tocar el que recibe.
  function opinarNovedad(raw, id, valor, { hoy = isoDate() } = {}) {
    let store = normalize(raw);
    if (!/^[\w-]{1,80}$/.test(String(id || "")) || !(valor === "" || OPINIONES.includes(valor))) return store;
    const antes = store.novedades[id]?.v || "";
    if (antes === valor) return store;
    if (valor) {
      store.novedades[id] = { v: valor, f: hoy };
      store = registrar(store, "novedades", valor === "si" ? "accion" : "descarte", { hoy });
    } else {
      delete store.novedades[id];
      store = registrar(store, "novedades", "deshecho", { hoy });
    }
    return store;
  }

  function opinionNovedad(raw, id) {
    return normalize(raw).novedades[id]?.v || "";
  }

  /** La línea del informe: cuántas líneas sirven y cuántas no, y cuáles no (las tres más recientes, por su texto). */
  function fraseNovedades(raw, entries = []) {
    const opiniones = Object.entries(normalize(raw).novedades);
    if (!opiniones.length) return "";
    const si = opiniones.filter(([, o]) => o.v === "si").length;
    const no = opiniones.filter(([, o]) => o.v === "no");
    const textos = no.slice(0, 3).map(([id]) => entries.find((entry) => entry?.id === id)?.texto).filter(Boolean)
      .map((texto) => `«${texto.length > 60 ? `${texto.slice(0, 59).trimEnd()}…` : texto}»`);
    const base = `Respondidas ${opiniones.length}: ${cuenta(si, ["os sirve", "os sirven"])} y ${cuenta(no.length, ["no", "no"])}`;
    return `${base}${textos.length ? `. No os sirven: ${textos.join("; ")}${no.length > textos.length ? ` y ${no.length - textos.length} más` : ""}` : ""}.`;
  }

  // ---------- Coste del cierre ----------

  function nuevoCierre() {
    return { s: 0, dias: [], grupos: null, firmado: "", porClasificar: null };
  }

  // Suma el tiempo activo de un rato de trabajo en el cierre del mes `mes` (nunca más de una pausa por llamada). Un mes
  // ya firmado no suma: lo de después no es cierre. `grupos` (sin partida del mes) solo se guarda la primera vez.
  function registrarTiempoCierre(raw, { mes = "", segundos = 0, hoy = isoDate(), grupos = null } = {}) {
    const store = normalize(raw);
    if (!/^\d{4}-\d{2}$/.test(mes)) return store;
    const c = store.cierres[mes] || nuevoCierre();
    if (c.firmado) return store;
    const n = Number(segundos);
    if (Number.isFinite(n) && n > 0) c.s = Math.round(c.s + Math.min(n, CIERRE_PAUSA_S));
    if (!c.dias.includes(hoy)) c.dias = [...c.dias, hoy].sort().slice(-31);
    if (c.grupos === null && Number.isInteger(grupos) && grupos >= 0) c.grupos = grupos;
    store.cierres[mes] = c;
    return prune(store, hoy);
  }

  // La firma del mes: el día en que se vio firmado y cuántos movimientos quedaron en «Por clasificar». Solo la primera.
  function registrarFirmaCierre(raw, { mes = "", hoy = isoDate(), porClasificar = null } = {}) {
    const store = normalize(raw);
    const c = store.cierres[mes];
    if (!c || c.firmado) return store;
    c.firmado = hoy;
    if (Number.isInteger(porClasificar) && porClasificar >= 0) c.porClasificar = porClasificar;
    return store;
  }

  function cierre(raw, mes = "") {
    const store = normalize(raw);
    const clave = mes || Object.keys(store.cierres).sort().at(-1) || "";
    const c = store.cierres[clave];
    if (!c) return null;
    return { mes: clave, minutos: Math.round(c.s / 60), dias: c.dias.length, grupos: c.grupos, firmado: c.firmado, porClasificar: c.porClasificar };
  }

  function mesCorto(mes) {
    const [y, m] = mes.split("-").map(Number);
    return new Intl.DateTimeFormat("es-ES", { month: "long" }).format(new Date(y, m - 1, 15));
  }

  // «18 min activos en 2 días (octubre: unos 45, dicho por vosotros) · 12 grupos sin partida al empezar · firmado con
  // 3 en «Por clasificar»». Con menos de un minuto todavía no dice nada.
  function fraseCierre(c, { conMes = true, conFirma = true } = {}) {
    if (!c || c.minutos < 1) return "";
    const base = c.mes !== CIERRE_LINEA_BASE.mes ? ` (${mesCorto(CIERRE_LINEA_BASE.mes)}: unos ${CIERRE_LINEA_BASE.minutos}, dicho por vosotros)` : "";
    const partes = [`${c.minutos} min activos${c.dias > 1 ? ` en ${c.dias} días` : ""}${base}`];
    if (c.grupos !== null) partes.push(`${c.grupos} ${c.grupos === 1 ? "grupo" : "grupos"} sin partida al empezar`);
    if (conFirma && c.firmado) partes.push(c.porClasificar ? `firmado con ${c.porClasificar} en «Por clasificar»` : "firmado");
    else if (conFirma) partes.push("sin firmar todavía");
    return `${conMes ? `Cierre de ${mesCorto(c.mes)}: ` : ""}${partes.join(" · ")}`;
  }

  // ---------- Navegador ----------

  function storage() {
    try {
      return globalThis.localStorage || null;
    } catch {
      return null;
    }
  }

  function leer() {
    try {
      return normalize(JSON.parse(storage()?.getItem(STORAGE_KEY) || "null"));
    } catch {
      return emptyStore();
    }
  }

  function guardar(store) {
    try {
      storage()?.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Navegación privada o almacenamiento bloqueado: esta visita no cuenta.
    }
  }

  // Lo llaman las pantallas: `globalThis.FinanceMedidor?.anotar("clasificar-v2", "accion")`.
  function anotar(id, evento, opciones = {}) {
    guardar(registrar(leer(), id, evento, opciones));
    if (globalThis.document?.getElementById("medidorUtilidadLista")) pintarInforme();
  }

  // N26: lo llama Hoy tras pintarse (con el detalle cerrado: abierto, la altura no es la de Hoy).
  function anotarAltura(area, elemento, { detalle = false } = {}) {
    if (detalle || !elemento?.getBoundingClientRect) return;
    const alto = elemento.getBoundingClientRect().height;
    if (!(alto > 0)) return;
    guardar(registrarAltura(leer(), { area, ancho: globalThis.innerWidth || 0, px: alto }));
  }

  // N37: se mide sola al llegar a Partidas, Cartera o Ajustes (sin tocar app.js): pasado un momento, la altura de la vista activa.
  function medirPantalla(doc = globalThis.document) {
    const id = String(globalThis.location?.hash || "").replace("#", "").split("?")[0];
    const ruta = PANTALLAS[id];
    const vista = ruta ? doc?.getElementById?.(id) : null;
    if (!vista || vista.hidden || !vista.getBoundingClientRect) return;
    const alto = vista.getBoundingClientRect().height;
    if (!(alto > 0)) return;
    guardar(registrarPantalla(leer(), { ruta, ancho: globalThis.innerWidth || 0, px: alto }));
  }

  // XDA-05: lo llama Clasificar al aceptar un grupo; devuelve el número del registro, para marcarlo si se deshace.
  function anotarClasificacion(opciones = {}) {
    const store = registrarClasificacion(leer(), opciones);
    guardar(store);
    if (globalThis.document?.getElementById("medidorUtilidadLista")) pintarInforme();
    return store.calibracion.at(-1)?.i || 0;
  }

  // DEC-45: lo llama ux-shell.js al tocar «Sí» o «No» en una línea de Novedades. Devuelve la respuesta que queda.
  function opinar(id, valor) {
    const store = opinarNovedad(leer(), id, valor);
    guardar(store);
    if (globalThis.document?.getElementById("medidorUtilidadLista")) pintarInforme();
    return store.novedades[id]?.v || "";
  }

  function opinion(id) {
    return opinionNovedad(leer(), id);
  }

  function corregir(i) {
    if (!i) return;
    guardar(corregirClasificacion(leer(), i));
    if (globalThis.document?.getElementById("medidorUtilidadLista")) pintarInforme();
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  }

  function nombreMes(mes) {
    const [y, m] = mes.split("-").map(Number);
    return new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 15));
  }

  let mesElegido = "";

  // Ajustes › Uso de la app: el informe mensual, una ficha por función (en el móvil una tabla escondía los valores,
  // mismo criterio que el panel de uso).
  function pintarInforme(doc = globalThis.document) {
    const lista = doc?.getElementById("medidorUtilidadLista");
    if (!lista) return;
    const store = leer();
    const meses = mesesGuardados(store);
    const select = doc.getElementById("medidorUtilidadMes");
    if (!meses.includes(mesElegido)) mesElegido = meses[0] || "";
    if (select) {
      select.innerHTML = meses.length ? meses.map((mes) => `<option value="${mes}"${mes === mesElegido ? " selected" : ""}>${escapeHtml(nombreMes(mes))}</option>`).join("") : `<option value="">${escapeHtml(nombreMes(isoDate().slice(0, 7)))}</option>`;
    }
    lista.innerHTML = FUNCIONES.map((f) => {
      const r = resumen(store, f.id, mesElegido);
      const tasa = r.tasa === null ? "—" : `${r.tasa} %`;
      const dato = f.id === "clasificar-v2" ? globalThis.clasificarV2CoberturaFrase?.() || "" : f.id === "cierre-v2" ? fraseCierre(cierre(store)) : f.id === "novedades" ? fraseNovedades(store, globalThis.FinanceNovedades || []) : ""; // XDA-05, coste del cierre y DEC-45
      return `<li><div class="panel-uso-cabecera"><strong>${escapeHtml(f.nombre)}</strong><span class="panel-uso-valor" title="Tasa de acción">${escapeHtml(f.accion ? tasa : "—")}</span></div><p class="e19-kpi-note">${escapeHtml(frase(f.id, r))}</p>${dato ? `<p class="e19-kpi-note">${escapeHtml(dato)}</p>` : ""}</li>`;
    }).join("") + `<li data-medidor-fallos><div class="panel-uso-cabecera"><strong>Fallos de la app</strong><span class="panel-uso-valor">${escapeHtml(String(Object.values(store.fallos?.[mesElegido] || {}).reduce((sum, n) => sum + n, 0)))}</span></div><p class="e19-kpi-note">${escapeHtml(fraseFallos(store, mesElegido || isoDate().slice(0, 7)))}</p></li>`; // UND-26
    const desde = doc.getElementById("medidorUtilidadDesde");
    if (desde) desde.textContent = store.desde ? `Datos desde el ${store.desde.split("-").reverse().join("/")}, solo en este navegador.` : "Aún no hay datos: empieza a contar hoy.";
  }

  // El mes que se está cerrando: el que enseña Cierre, si ya terminó y no está firmado. Un mes en curso no cuenta:
  // usar Movimientos a mitad de mes no es cerrar. Las funciones son de app.js y de views/*.js (scripts clásicos).
  function mesEnCierre() {
    try {
      const mes = typeof closeTargetMonthKey === "function" ? closeTargetMonthKey() : "";
      if (!/^\d{4}-\d{2}$/.test(mes) || mes >= isoDate().slice(0, 7)) return "";
      if (typeof isSignedClosedMonthKey === "function" && isSignedClosedMonthKey(mes)) return "";
      return mes;
    } catch {
      return "";
    }
  }

  // `activeViewId` es de app.js (un `let` de script clásico: no cuelga de globalThis).
  function vistaActiva(doc) {
    try {
      if (typeof activeViewId === "string" && activeViewId) return activeViewId;
    } catch {
      // sin app.js
    }
    return doc.querySelector(".view-section:not([hidden])")?.id || "";
  }

  function gruposSinPartida(mes) {
    try {
      if (typeof clasV2PendingGroups !== "function") return null;
      const deMes = (row) => String(row?.month || row?.date || "").slice(0, 7) === mes;
      return clasV2PendingGroups().filter((g) => (g.rows || []).some(deMes)).length;
    } catch {
      return null;
    }
  }

  // Un mes medido que ya sale firmado: se anota la firma con lo que quedó en «Por clasificar».
  function comprobarFirmas() {
    try {
      const store = leer();
      let nuevo = null;
      for (const [mes, c] of Object.entries(store.cierres)) {
        if (c.firmado || typeof isSignedClosedMonthKey !== "function" || !isSignedClosedMonthKey(mes)) continue;
        const porClasificar = typeof cierrePorClasificarContados === "function" ? cierrePorClasificarContados(mes) : null;
        nuevo = registrarFirmaCierre(nuevo || store, { mes, porClasificar });
      }
      if (nuevo) guardar(nuevo);
    } catch {
      // Sin la app cargada (pruebas, arranque): ya se mirará la próxima vez.
    }
  }

  let cierreUltimo = 0;
  let cierrePendiente = 0;
  let cierreMes = "";

  function volcarCierre() {
    if (!cierreMes || cierrePendiente <= 0) return;
    const store = leer();
    const grupos = store.cierres[cierreMes]?.grupos == null ? gruposSinPartida(cierreMes) : null;
    guardar(registrarTiempoCierre(store, { mes: cierreMes, segundos: cierrePendiente, grupos }));
    cierrePendiente = 0;
  }

  function actividadCierre(doc) {
    if (doc.hidden) return;
    const mes = CIERRE_VISTAS.includes(vistaActiva(doc)) ? mesEnCierre() : "";
    const ahora = Date.now();
    if (mes !== cierreMes) {
      volcarCierre();
      cierreMes = mes;
      cierreUltimo = 0;
    }
    if (!mes) return;
    if (cierreUltimo && ahora - cierreUltimo <= CIERRE_PAUSA_S * 1000) cierrePendiente += (ahora - cierreUltimo) / 1000;
    cierreUltimo = ahora;
    if (cierrePendiente >= 15) volcarCierre();
  }

  function vigilarCierre(doc) {
    let ultimoScroll = 0;
    const alActuar = () => actividadCierre(doc);
    doc.addEventListener("pointerdown", alActuar, true);
    doc.addEventListener("keydown", alActuar, true);
    globalThis.addEventListener?.(
      "scroll",
      () => {
        const ahora = Date.now();
        if (ahora - ultimoScroll < 5000) return;
        ultimoScroll = ahora;
        alActuar();
      },
      { passive: true, capture: true },
    );
    const parar = () => {
      volcarCierre();
      cierreUltimo = 0;
      comprobarFirmas();
    };
    doc.addEventListener("visibilitychange", parar);
    globalThis.addEventListener?.("pagehide", parar);
    globalThis.addEventListener?.("hashchange", parar);
    // Al firmar se repinta Cierre: tras un toque en Cierre se mira si el mes ya sale firmado (una lectura del almacén).
    doc.addEventListener("click", (event) => {
      if (event.target?.closest?.("#cierre")) globalThis.setTimeout?.(comprobarFirmas, 1500);
    });
    globalThis.setTimeout?.(comprobarFirmas, 3000);
  }

  function anotarFallo(origen) {
    guardar(registrarFallo(leer(), origen));
  }

  // UND-26: se escucha desde que carga este fichero (antes que app.js), para contar también los fallos del arranque.
  function vigilarFallos(win = globalThis) {
    win.addEventListener?.("error", (event) => {
      if (event?.filename || event?.error) anotarFallo(event.filename || event.error?.stack || "");
    });
    win.addEventListener?.("unhandledrejection", (event) => anotarFallo(event?.reason?.stack || ""));
  }

  function init(doc = globalThis.document) {
    if (!doc) return;
    vigilarCierre(doc);
    if (doc.documentElement?.dataset?.tema === "v2") anotar("tema-v2", "vista");
    doc.getElementById("medidorUtilidadMes")?.addEventListener("change", (event) => {
      mesElegido = event.target.value;
      pintarInforme(doc);
    });
    globalThis.addEventListener?.("hashchange", () => {
      pintarInforme(doc);
      globalThis.setTimeout?.(() => medirPantalla(doc), 1500);
    });
    globalThis.setTimeout?.(() => medirPantalla(doc), 3000);
    pintarInforme(doc);
  }

  if (typeof document !== "undefined") {
    vigilarFallos(globalThis);
    medirArranque(document);
    medirVuelta(document, null, Date.now(), globalThis.performance?.getEntriesByType?.("navigation")?.[0]?.type || "");
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init(document));
    else init(document);
  }

  return { STORAGE_KEY, AREAS_HOY, RUTAS_PANTALLA, registrarArranque, medirArranque, registrarVuelta, medirVuelta, registrarAltura, anotarAltura, registrarPantalla, medirPantalla, FUNCIONES, TIPOS_SIN, ficheroDeFallo, registrarFallo, fraseFallos, PUERTA_GRUPOS, PUERTA_PCT, CIERRE_PAUSA_S, CIERRE_VISTAS, CIERRE_LINEA_BASE, normalize, registrar, opinarNovedad, opinionNovedad, fraseNovedades, opinar, opinion, registrarClasificacion, corregirClasificacion, calibracion, resumen, mesesGuardados, frase, registrarTiempoCierre, registrarFirmaCierre, cierre, fraseCierre, leer, anotar, anotarClasificacion, deshacerClasificacion: corregir, pintarInforme };
});
