/**
 * informe-uso-motor.js
 *
 * N26 (30/11/2026, D-N67 aprobada) · «Informe de uso y calidad para pegar». Motor puro, sin DOM, red ni almacenamiento: construye, lee y suma
 * el informe que el hogar copia desde Ajustes › Uso de la app y pega en la conversación (o en el otro móvil, para sumar las dos mitades
 * del medidor, que vive en el navegador de cada dispositivo).
 *
 * LA REGLA QUE IMPORTA: **solo agregados**. Ningún concepto, importe, nombre, comercio, referencia ni cuenta. Se garantiza por construcción y
 * se comprueba dos veces:
 *   - `construir` solo copia números, booleanos, fechas, ids de función de la lista blanca y nombres de área de la lista blanca;
 *   - `soloAgregados` recorre el resultado y rechaza cualquier texto que no sea uno de esos. `aTexto` no emite nada que no lo pase.
 * El repositorio es público: el informe no entra en él ni en ninguna petición de red; sale por el portapapeles y lo pega el hogar.
 *
 * «Sin datos aún» no es un veredicto: una función con pocas vistas se dice así y no se interpreta (regla de N17).
 */
(function attachInformeUsoMotor(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceInformeUso = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createInformeUsoMotor() {
  "use strict";

  const PREFIJO = "FINANZAS-INFORME-1";
  const VERSION = 1;
  const MAX_TEXTO = 40000;
  const MAX_DISPOSITIVOS = 4;
  /** Las vistas por debajo de esto no bastan para decir nada de una función. */
  const MIN_VISTAS = 5;
  const AREAS = Object.freeze(["hoy", "mes", "caja", "patrimonio", "seguimiento"]);
  /** N37: las pantallas largas cuya altura se mide (lista blanca), como las áreas de Hoy. */
  const RUTAS = Object.freeze(["partidas", "cartera", "ajustes"]);
  /** N37: ficheros de la app donde hubo un fallo (solo el nombre del fichero, nunca el mensaje). Misma forma que el medidor. */
  const RE_FICHERO = /^(?:otro|(?:views\/)?[\w.-]{1,60}\.js)$/;
  const CAMPOS_USO = ["vistas", "acciones", "diasAccion", "descartes", "deshechos"];
  const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;
  const RE_MES = /^\d{4}-\d{2}$/;
  const RE_ID = /^[a-z0-9-]{1,40}$/;

  const entero = (v, max = 1e9) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.min(Math.floor(Number(v)), max) : 0);
  const entOnull = (v, max = 1e9) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Math.min(Math.floor(Number(v)), max));
  const triestado = (v) => (v === true ? true : v === false ? false : null);
  const fechaOnada = (v) => (RE_FECHA.test(String(v || "")) ? String(v) : "");

  function mediana(valores) {
    if (!valores.length) return null;
    const orden = [...valores].sort((a, b) => a - b);
    const mid = Math.floor(orden.length / 2);
    return orden.length % 2 ? orden[mid] : Math.round((orden[mid - 1] + orden[mid]) / 2);
  }

  /** Lo de Hoy medido en este dispositivo: por área y ancho, la mediana de las muestras (px redondeados a 10) y cuántas. */
  function alturasPorArea(muestras) {
    const grupos = new Map();
    (Array.isArray(muestras) ? muestras : []).forEach((m) => {
      if (!AREAS.includes(m?.a)) return;
      const ancho = entero(m.w, 4000);
      const px = entero(m.h, 100000);
      if (!ancho || !px) return;
      const clave = `${m.a}|${ancho}`;
      if (!grupos.has(clave)) grupos.set(clave, { area: m.a, ancho, valores: [] });
      grupos.get(clave).valores.push(px);
    });
    return [...grupos.values()]
      .map((g) => ({ area: g.area, ancho: g.ancho, px: mediana(g.valores), n: g.valores.length }))
      .sort((a, b) => AREAS.indexOf(a.area) - AREAS.indexOf(b.area) || a.ancho - b.ancho);
  }

  /** N37: la altura de Partidas, Cartera y Ajustes en este dispositivo, por ruta y ancho (mediana, y cuántas muestras). */
  function pantallasPorRuta(muestras) {
    const grupos = new Map();
    (Array.isArray(muestras) ? muestras : []).forEach((m) => {
      if (!RUTAS.includes(m?.r)) return;
      const ancho = entero(m.w, 4000);
      const px = entero(m.h, 100000);
      if (!ancho || !px) return;
      const clave = `${m.r}|${ancho}`;
      if (!grupos.has(clave)) grupos.set(clave, { ruta: m.r, ancho, valores: [] });
      grupos.get(clave).valores.push(px);
    });
    return [...grupos.values()]
      .map((g) => ({ ruta: g.ruta, ancho: g.ancho, px: mediana(g.valores), n: g.valores.length }))
      .sort((a, b) => RUTAS.indexOf(a.ruta) - RUTAS.indexOf(b.ruta) || a.ancho - b.ancho);
  }

  /** N37: los fallos por mes y fichero (los dos últimos meses). Solo cuentas y nombres de fichero de la app. */
  function limpiarFallos(f) {
    const salida = {};
    Object.entries(f && typeof f === "object" ? f : {}).filter(([mes]) => RE_MES.test(mes)).sort().slice(-2).forEach(([mes, ficheros]) => {
      const fila = {};
      Object.entries(ficheros && typeof ficheros === "object" ? ficheros : {}).slice(0, 20).forEach(([fichero, n]) => {
        if (RE_FICHERO.test(fichero) && entero(n)) fila[fichero] = entero(n, 10000);
      });
      if (Object.keys(fila).length) salida[mes] = fila;
    });
    return salida;
  }

  function limpiarCalidad(c) {
    if (!c || typeof c !== "object") return null;
    const r = c.recibos && typeof c.recibos === "object" ? c.recibos : null;
    const n = c.nombres && typeof c.nombres === "object" ? c.nombres : null;
    const e = c.efectivo && typeof c.efectivo === "object" ? c.efectivo : null;
    return {
      meses: entOnull(c.meses, 600),
      movimientos: entOnull(c.movimientos),
      pctPartida: entOnull(c.pctPartida, 100),
      reglas: entOnull(c.reglas),
      recibos: r ? { vivos: entero(r.vivos), subida: entero(r.subida), nuevo: entero(r.nuevo), variable: entero(r.variable), parados: entero(r.parados) } : null,
      nombres: n ? { conceptos: entero(n.conceptos), reconocidos: entero(n.reconocidos), movimientos: entero(n.movimientos), movReconocidos: entero(n.movReconocidos) } : null,
      efectivo: e ? { pct10: entOnull(e.pct10, 1000), mov: entero(e.mov), meses: entero(e.meses) } : null, // N143: décimas de % del gasto variable de 12 meses en «Efectivo»; null = no medible (dato ausente no es cero)
    };
  }

  /** N123: el dispositivo por dentro (letra base, área segura, campos pequeños, zoom al enfocar), todo en números. Sin dato: null. */
  function limpiarSistema(x) {
    if (!x || typeof x !== "object") return null;
    return {
      dpr10: entOnull(x.dpr10, 100), seguraArriba: entOnull(x.seguraArriba, 400), seguraAbajo: entOnull(x.seguraAbajo, 400),
      letraBase: entOnull(x.letraBase, 100), escala: entOnull(x.escala, 1000), campos: entOnull(x.campos, 10000), camposPequenos: entOnull(x.camposPequenos, 10000),
      minTexto: entOnull(x.minTexto, 100), minSelect: entOnull(x.minSelect, 100), minArea: entOnull(x.minArea, 100), zoomsAlEnfocar: entOnull(x.zoomsAlEnfocar, 100000),
      motorN: entOnull(x.motorN, 100000), motorPrimera: entOnull(x.motorPrimera, 600000), motorMediana: entOnull(x.motorMediana, 600000), motorP95: entOnull(x.motorP95, 600000), // N133
    };
  }

  /** N97: los arranques medidos, en agregado (cuántos, mediana y p90 en ms). Sin arranques: null. */
  function arranquePorDispositivo(muestras) {
    const ms = (Array.isArray(muestras) ? muestras : []).map((e) => entero(e?.ms, 60000)).filter((v) => v > 0).sort((a, b) => a - b);
    if (!ms.length) return null;
    return { n: ms.length, mediana: mediana(ms), p90: ms[Math.min(ms.length - 1, Math.ceil(ms.length * 0.9) - 1)] };
  }
  /** N136: las veces que la app arrancó de cero tras ocultarse (n) y las que fue hacía menos de 10 minutos (cortas). Sin ninguna: null. */
  function limpiarVueltas(v) {
    const n = entero(v?.n, 100000);
    return n > 0 ? { n, cortas: Math.min(entero(v?.cortas, 100000), n) } : null;
  }
  function limpiarArranque(a) {
    if (!a || typeof a !== "object" || !(entero(a.n) > 0)) return null;
    return { n: entero(a.n, 1000), mediana: entero(a.mediana, 60000), p90: entero(a.p90, 60000) };
  }

  /**
   * @param {{ hoy: string, ids: string[], medidor: object, dispositivo?: object, calidad?: object }} entrada
   *   `ids`: los ids de función que el medidor conoce (lista blanca). `medidor`: su almacén ya normalizado (`FinanceMedidor.normalize`).
   *   `dispositivo`: { ancho, alto, instalada, nube, copiaDias, persistente }.
   */
  function construir({ hoy, ids = [], medidor = {}, dispositivo = {}, calidad = null } = {}) {
    const blancos = new Set(ids.filter((id) => RE_ID.test(String(id))));
    const uso = {};
    Object.entries(medidor.meses || {}).forEach(([mes, porFuncion]) => {
      if (!RE_MES.test(mes)) return;
      const fila = {};
      Object.entries(porFuncion || {}).forEach(([id, c]) => {
        if (!blancos.has(id)) return;
        const valores = CAMPOS_USO.map((k) => entero(c?.[k]));
        if (valores.some(Boolean)) fila[id] = valores;
      });
      if (Object.keys(fila).length) uso[mes] = fila;
    });
    // Solo los dos últimos meses con datos: el informe es una foto, no un archivo.
    const ultimos = Object.keys(uso).sort().slice(-2);
    const usoRecortado = Object.fromEntries(ultimos.map((m) => [m, uso[m]]));
    const informe = {
      v: VERSION,
      generado: fechaOnada(hoy),
      uso: usoRecortado,
      dispositivos: [{
        ancho: entero(dispositivo.ancho, 4000),
        alto: entero(dispositivo.alto, 4000),
        instalada: triestado(dispositivo.instalada),
        nube: triestado(dispositivo.nube),
        copiaDias: entOnull(dispositivo.copiaDias, 36500),
        persistente: triestado(dispositivo.persistente), // N25: ¿el navegador concedió almacenamiento persistente? (null: no se pudo pedir)
        desde: fechaOnada(medidor.desde),
        hoy: alturasPorArea(medidor.alturas),
        clasico: triestado(dispositivo.clasico),
        pantallas: pantallasPorRuta(medidor.pantallas),
        fallos: limpiarFallos(medidor.fallos),
        arranque: arranquePorDispositivo(medidor.arranques),
        vueltas: limpiarVueltas(medidor.vueltas), // N136
        calidad: limpiarCalidad(calidad),
        sistema: limpiarSistema(dispositivo.sistema), // N123
      }],
    };
    return informe;
  }

  const CLAVES = new Set(["v", "generado", "uso", "dispositivos", "ancho", "alto", "instalada", "nube", "copiaDias", "persistente", "desde", "hoy", "calidad", "area", "px", "n", "clasico", "pantallas", "ruta", "fallos", "arranque", "mediana", "p90", "vueltas", "cortas",
    "meses", "movimientos", "pctPartida", "reglas", "recibos", "vivos", "subida", "nuevo", "variable", "parados", "nombres", "conceptos", "reconocidos", "movReconocidos", "efectivo", "pct10", "mov",
    "sistema", "dpr10", "seguraArriba", "seguraAbajo", "letraBase", "escala", "camposPequenos", "minTexto", "minSelect", "minArea", "zoomsAlEnfocar", "campos", "motorN", "motorPrimera", "motorMediana", "motorP95"]);

  /**
   * ¿Todo lo que lleva el informe es un número, un booleano, una fecha, un mes, una clave del esquema, un área de la lista blanca o un id
   * de función de la lista blanca? (y nada más). Es la segunda comprobación de privacidad: no confía en `construir`.
   */
  function soloAgregados(informe, ids = []) {
    const blancos = new Set(ids);
    const mal = [];
    const valor = (v, ruta) => {
      if (v === null || typeof v === "boolean") return;
      if (typeof v === "number") { if (!Number.isFinite(v) || v < 0) mal.push(ruta); return; }
      if (typeof v === "string") {
        if (!(v === "" || RE_FECHA.test(v) || (ruta.endsWith(".area") && AREAS.includes(v)) || (ruta.endsWith(".ruta") && RUTAS.includes(v)))) mal.push(`${ruta} (texto)`);
        return;
      }
      if (Array.isArray(v)) { v.forEach((x, i) => valor(x, `${ruta}[${i}]`)); return; }
      if (typeof v === "object") {
        Object.entries(v).forEach(([k, x]) => {
          if (!CLAVES.has(k)) mal.push(`${ruta}.${k} (clave)`);
          else if (k === "uso") uso(x);
          else if (k === "fallos") fallos(x);
          else valor(x, `${ruta}.${k}`);
        });
        return;
      }
      mal.push(ruta);
    };
    const uso = (u) => {
      Object.entries(u || {}).forEach(([mes, fila]) => {
        if (!RE_MES.test(mes)) { mal.push(`uso.${mes} (mes)`); return; }
        Object.entries(fila || {}).forEach(([id, valores]) => {
          if (!RE_ID.test(id) || (ids.length && !blancos.has(id))) { mal.push(`uso.${mes}.${id} (función)`); return; }
          if (!Array.isArray(valores) || valores.length !== CAMPOS_USO.length || valores.some((x) => !Number.isFinite(x) || x < 0)) mal.push(`uso.${mes}.${id} (cuentas)`);
        });
      });
    };
    const fallos = (f) => {
      Object.entries(f || {}).forEach(([mes, fila]) => {
        if (!RE_MES.test(mes)) { mal.push(`fallos.${mes} (mes)`); return; }
        Object.entries(fila || {}).forEach(([fichero, n]) => {
          if (!RE_FICHERO.test(fichero)) mal.push(`fallos.${mes}.${fichero} (fichero)`);
          else if (!Number.isFinite(n) || n < 0) mal.push(`fallos.${mes}.${fichero} (cuenta)`);
        });
      });
    };
    valor(informe, "informe");
    return { ok: mal.length === 0, mal };
  }

  function aTexto(informe, ids = []) {
    const guarda = soloAgregados(informe, ids);
    if (!guarda.ok) throw new Error(`El informe llevaría algo que no es un agregado: ${guarda.mal.slice(0, 3).join(", ")}`);
    const texto = `${PREFIJO} ${JSON.stringify(informe)}`;
    if (texto.length > MAX_TEXTO) throw new Error("El informe es demasiado largo.");
    return texto;
  }

  /** Lee un texto pegado. Devuelve { ok, informe } o { ok: false, motivo }. Reconstruye el informe campo a campo: nada ajeno pasa. */
  function leerTexto(texto, ids = []) {
    const t = String(texto || "").trim();
    if (!t.startsWith(PREFIJO)) return { ok: false, motivo: "Eso no parece un informe de la app." };
    if (t.length > MAX_TEXTO) return { ok: false, motivo: "El informe es demasiado largo." };
    let crudo;
    try {
      crudo = JSON.parse(t.slice(PREFIJO.length).trim());
    } catch {
      return { ok: false, motivo: "El informe está cortado o tiene caracteres de más: copiadlo entero." };
    }
    if (!crudo || crudo.v !== VERSION || !Array.isArray(crudo.dispositivos) || !crudo.dispositivos.length) return { ok: false, motivo: "Es de otra versión de la app." };
    const blancos = new Set(ids);
    const uso = {};
    Object.entries(crudo.uso || {}).forEach(([mes, fila]) => {
      if (!RE_MES.test(mes) || !fila || typeof fila !== "object") return;
      const limpia = {};
      Object.entries(fila).forEach(([id, valores]) => {
        if (!RE_ID.test(id) || (ids.length && !blancos.has(id)) || !Array.isArray(valores)) return;
        limpia[id] = CAMPOS_USO.map((_, i) => entero(valores[i]));
      });
      if (Object.keys(limpia).length) uso[mes] = limpia;
    });
    const dispositivos = crudo.dispositivos.slice(0, MAX_DISPOSITIVOS).map((d) => ({
      ancho: entero(d?.ancho, 4000),
      alto: entero(d?.alto, 4000),
      instalada: triestado(d?.instalada),
      nube: triestado(d?.nube),
      copiaDias: entOnull(d?.copiaDias, 36500),
      persistente: triestado(d?.persistente),
      desde: fechaOnada(d?.desde),
      hoy: (Array.isArray(d?.hoy) ? d.hoy : []).filter((h) => AREAS.includes(h?.area)).map((h) => ({ area: h.area, ancho: entero(h.ancho, 4000), px: entero(h.px, 100000), n: entero(h.n, 1000) })),
      clasico: triestado(d?.clasico),
      pantallas: (Array.isArray(d?.pantallas) ? d.pantallas : []).filter((h) => RUTAS.includes(h?.ruta)).map((h) => ({ ruta: h.ruta, ancho: entero(h.ancho, 4000), px: entero(h.px, 100000), n: entero(h.n, 1000) })),
      fallos: limpiarFallos(d?.fallos),
      arranque: limpiarArranque(d?.arranque),
      vueltas: limpiarVueltas(d?.vueltas),
      calidad: limpiarCalidad(d?.calidad),
      sistema: limpiarSistema(d?.sistema),
    }));
    return { ok: true, informe: { v: VERSION, generado: fechaOnada(crudo.generado), uso, dispositivos } };
  }

  /** Suma dos informes: el uso se suma por mes y función; cada dispositivo conserva lo suyo (la calidad no se suma). */
  function sumar(a, b) {
    const uso = {};
    [a, b].forEach((inf) => Object.entries(inf?.uso || {}).forEach(([mes, fila]) => {
      uso[mes] ||= {};
      Object.entries(fila).forEach(([id, valores]) => {
        uso[mes][id] ||= CAMPOS_USO.map(() => 0);
        valores.forEach((v, i) => { uso[mes][id][i] += entero(v); });
      });
    }));
    const dispositivos = [...(a?.dispositivos || []), ...(b?.dispositivos || [])].slice(0, MAX_DISPOSITIVOS);
    const generado = [a?.generado, b?.generado].filter(Boolean).sort().at(-1) || "";
    return { v: VERSION, generado, uso, dispositivos };
  }

  /** Por función y mes: la tasa de acción (días de acción / vistas) o «sin datos aún» si hay menos de MIN_VISTAS vistas. */
  function lecturaFuncion(valores) {
    const [vistas, , diasAccion] = valores || [];
    if (!(vistas >= MIN_VISTAS)) return { suficiente: false, vistas: entero(vistas), tasa: null };
    return { suficiente: true, vistas, tasa: Math.min(100, Math.round((diasAccion / vistas) * 100)) };
  }

  /** Líneas para leer el informe antes de copiarlo (lo que va a salir, dicho en llano). */
  function resumen(informe) {
    const lineas = [];
    const d = informe?.dispositivos || [];
    lineas.push(d.length === 1 ? "1 dispositivo" : `${d.length} dispositivos`);
    const meses = Object.keys(informe?.uso || {}).sort();
    const funciones = new Set();
    meses.forEach((m) => Object.keys(informe.uso[m]).forEach((id) => funciones.add(id)));
    lineas.push(funciones.size ? `uso de ${funciones.size} ${funciones.size === 1 ? "función" : "funciones"} en ${meses.length === 1 ? "1 mes" : `${meses.length} meses`}` : "sin uso medido aún");
    const alturas = d.flatMap((x) => x.hoy || []).length;
    lineas.push(alturas ? `${alturas} ${alturas === 1 ? "altura" : "alturas"} de Hoy` : "sin alturas de Hoy aún (se miden al abrir Hoy)");
    const pantallas = d.flatMap((x) => x.pantallas || []).length;
    lineas.push(pantallas ? `${pantallas} ${pantallas === 1 ? "altura" : "alturas"} de Partidas, Cartera o Ajustes` : "sin alturas de Partidas, Cartera ni Ajustes aún (se miden al abrirlas)");
    const fallos = d.reduce((t, x) => t + Object.values(x.fallos || {}).reduce((u, fila) => u + Object.values(fila).reduce((a, n) => a + n, 0), 0), 0);
    lineas.push(fallos ? `${fallos} ${fallos === 1 ? "fallo" : "fallos"} de la app (solo el fichero, nunca el mensaje)` : "ningún fallo de la app");
    const arr = d.map((x) => x.arranque).filter(Boolean);
    const seg = (ms) => (ms / 1000).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    lineas.push(arr.length
      ? `Hoy con cifras al abrir: ${arr.map((a) => `${seg(a.mediana)} s de mediana (${a.n} ${a.n === 1 ? "arranque" : "arranques"})`).join(" y ")}`
      : "sin arranques medidos aún (se miden al abrir la app)");
    const vueltas = d.map((x) => x.vueltas).filter(Boolean);
    lineas.push(vueltas.length
      ? `Arranques de cero tras ocultarse la app: ${vueltas.map((v) => `${v.n} (${v.cortas} en menos de 10 min)`).join(" y ")}`
      : "sin arranques de cero tras ocultarse aún (N136: decide si hace falta un borrador del gasto a medias)");
    d.map((x) => x.sistema).filter(Boolean).forEach((x) => {
      if (x.campos) lineas.push(`${x.campos} campos visibles, ${x.camposPequenos} por debajo de 16 px${x.zoomsAlEnfocar ? `; la página se amplió ${x.zoomsAlEnfocar} ${x.zoomsAlEnfocar === 1 ? "vez" : "veces"} al enfocar un campo` : ""}`);
    });
    d.map((x) => x.sistema).filter(Boolean).forEach((x) => {
      if (x.motorN) lineas.push(`Motor de la previsión: ${x.motorN} ${x.motorN === 1 ? "simulación" : "simulaciones"}, la primera en ${x.motorPrimera} ms, mediana ${x.motorMediana} ms, p95 ${x.motorP95} ms${x.motorMediana > 300 ? " (pasa del presupuesto de 300 ms: la vista previa avisa «Calculando…»)" : ""}`);
    });
    if (d.some((x) => x.clasico === true)) lineas.push("tema clásico en uso");
    return lineas;
  }

  return { PREFIJO, VERSION, MIN_VISTAS, AREAS, RUTAS, construir, soloAgregados, aTexto, leerTexto, sumar, lecturaFuncion, resumen, alturasPorArea };
});
