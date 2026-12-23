/**
 * historial.js
 *
 * N98 · «Qué hemos cambiado» (8/12/2026, «sigue con todo lo que puedas sin mí»; solo con ?v3=1, D-N87). Hasta hoy solo se deshacía al
 * quitar (8 s) y la Previsión decía qué cifras se movían, no qué se editó. Si alguien cambia un previsto, un saldo o un supuesto por error,
 * no había forma de saber qué valor tenía.
 *
 * Cómo, sin tocar app.js (en su techo, ARQ-4): toda escritura de la app pasa por `localStorage.setItem` (storageSet). Con la bandera, al
 * cargar se envuelve `setItem` y, para los almacenes del hogar que se editan a mano (WATCH), se compara el valor de antes con el nuevo y se
 * anota cada hoja que cambia («Plan › Luz · dic 2026 · previsto: 85 € → 110 €»). Un cambio repetido sobre lo mismo en 2 minutos se funde
 * (se conserva el «antes» de verdad). Límite: 90 días o 2.000 líneas, lo que llegue antes.
 *
 * Deshacer una línea NO escribe en el almacenamiento por su cuenta: cambia esa hoja en el objeto vivo de la app y llama a su propio
 * `save…()`, que guarda, sube a la nube y vuelve a pintar como cualquier edición (y queda anotado: se puede rehacer). Si la hoja ha vuelto
 * a cambiar desde entonces, lo dice y pide una segunda pulsación.
 *
 * Solo anota tras el primer toque o tecla en la página (lo que la app escribe al arrancar no es una edición).
 *
 * Lo que NO hace (a propósito): no viaja en la copia ni en la nube (es de este dispositivo: guardarlo allí es tocar app.js); no anota
 * lo que se cambia sin la bandera; no anota sellos de tiempo, registros ni fotos automáticas (no son ediciones).
 */
(function exposeHistorial(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceHistorial = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createHistorial(root) {
  "use strict";

  const CLAVE_HISTORIAL = "historial-cambios";
  const MAX_LINEAS = 2000;
  const MAX_DIAS = 90;
  const MAX_POR_ESCRITURA = 12;
  const FUNDIR_MS = 2 * 60 * 1000;
  const RUIDO = /(?:^|[a-z])(?:At|Ts)$|^(?:ts|timestamp|updated|created|saved|lastSeen|assumptionRegistry|forecastAssumptions|fingerprint|registry|history|historial|snapshots?|migrations|log)$/;

  // Los almacenes que el hogar edita a mano, con su nombre en pantalla y la función de la app que los guarda (para deshacer).
  const WATCH = Object.freeze({
    seriesOverrides: { nombre: "Plan", guardar: "saveSeriesOverrides" },
    rowLabelOverrides: { nombre: "Plan · nombres de partida", guardar: "saveRowLabelOverrides" },
    customPlanningRows: { nombre: "Plan · partidas añadidas", guardar: "saveCustomPlanningRows" },
    budgets: { nombre: "Presupuestos", guardar: "saveBudgets" },
    budgetPartidaOverrides: { nombre: "Presupuestos · por partida", guardar: "saveBudgetPartidaOverrides" },
    balanceSettings: { nombre: "Saldos y cuentas", guardar: null },
    scenarioSettings: { nombre: "Supuestos y ajustes", guardar: "saveScenarioSettings" },
    debtContractOverrides: { nombre: "Deuda · contratos", guardar: "saveDebtContractOverrides" },
    movementMappings: { nombre: "Reglas de Clasificar", guardar: "saveMovementMappings" },
  });

  const CAMPOS = {
    planned: "previsto", deleted: "quitada", amount: "importe", balance: "saldo", label: "nombre", rowKey: "partida", rate: "tipo", tin: "TIN", tae: "TAE",
    balanceDate: "fecha del saldo", balanceMode: "cómo se calcula el saldo", manualInitialCash: "efectivo inicial", efectivoBalance: "efectivo",
    operatingReserve: "reserva operativa", liquidityFloor: "suelo de liquidez", emergencyBufferMonths: "meses de colchón",
    annualInflation: "inflación anual", annualIncomeGrowth: "subida anual de ingresos", recommendedSavings: "ahorro recomendado", currentScenario: "escenario",
  };
  const DINERO = /^(?:planned|amount|balance|importe|saldo|capital|cuota|payment|limit|floor)$|(?:Balance|Amount|Cash|Savings|Monthly|Reserve)$/;
  const PORCENTAJE = /(?:Pct|Rate|Percent)$|^(?:tin|tae|rate|inflation|annualInflation|annualIncomeGrowth)$/;

  function almacenDe(clave) {
    const nombre = String(clave || "").split(":")[0];
    return Object.prototype.hasOwnProperty.call(WATCH, nombre) ? nombre : null;
  }

  function parse(texto) {
    if (texto === null || texto === undefined || texto === "") return undefined;
    try {
      return JSON.parse(texto);
    } catch {
      return undefined;
    }
  }

  const esObjeto = (v) => v !== null && typeof v === "object";

  // Las hojas que cambian entre dos valores JSON: [{ ruta, antes, despues }]. Un objeto que aparece o desaparece entero se abre en sus hojas.
  function diferencias(antes, despues, ruta = [], salida = []) {
    if (ruta.length && RUIDO.test(String(ruta[ruta.length - 1]))) return salida;
    if (esObjeto(antes) || esObjeto(despues)) {
      if (Array.isArray(antes) !== Array.isArray(despues) && esObjeto(antes) && esObjeto(despues)) {
        salida.push({ ruta, antes: JSON.stringify(antes), despues: JSON.stringify(despues), resumen: true });
        return salida;
      }
      const a = esObjeto(antes) ? antes : {};
      const d = esObjeto(despues) ? despues : {};
      const claves = [...new Set([...Object.keys(a), ...Object.keys(d)])];
      claves.forEach((k) => diferencias(a[k], d[k], [...ruta, k], salida));
      return salida;
    }
    if (antes !== despues && !(antes === undefined && despues === null) && !(antes === null && despues === undefined)) salida.push({ ruta, antes, despues });
    return salida;
  }

  function leerLineas(storage) {
    const lista = parse(storage?.getItem?.(CLAVE_HISTORIAL));
    return Array.isArray(lista) ? lista.filter((l) => l && typeof l.t === "number" && Array.isArray(l.ruta)) : [];
  }

  function podar(lineas, ahora) {
    const limite = ahora - MAX_DIAS * 24 * 60 * 60 * 1000;
    return lineas.filter((l) => l.t >= limite).slice(-MAX_LINEAS);
  }

  // Puro: las líneas tras anotar una escritura (de `antesTexto` a `despuesTexto`) del almacén `almacen`.
  function anotar(lineas, almacen, antesTexto, despuesTexto, ahora) {
    // Crear el almacén (la primera carga, un dispositivo nuevo) no es una edición: solo se anota lo que cambia de un valor que ya había.
    if (antesTexto === despuesTexto || antesTexto === null || antesTexto === undefined || antesTexto === "") return lineas;
    const cambios = diferencias(parse(antesTexto), parse(despuesTexto));
    if (!cambios.length) return lineas;
    const nuevas = cambios.length > MAX_POR_ESCRITURA
      ? [{ t: ahora, almacen, ruta: [], antes: null, despues: null, resumen: true, n: cambios.length }]
      : cambios.map((c) => ({ t: ahora, almacen, ruta: c.ruta.map(String), antes: c.antes, despues: c.despues, ...(c.resumen ? { resumen: true } : {}) }));
    const salida = [...lineas];
    nuevas.forEach((linea) => {
      const misma = (l) => !l.resumen && !linea.resumen && l.almacen === linea.almacen && l.ruta.join("\u0000") === linea.ruta.join("\u0000");
      let indice = -1;
      for (let i = salida.length - 1; i >= 0; i -= 1) if (misma(salida[i])) { indice = i; break; }
      if (indice >= 0 && ahora - salida[indice].t <= FUNDIR_MS) {
        const fundida = { ...salida[indice], t: ahora, despues: linea.despues };
        salida.splice(indice, 1);
        if (fundida.antes !== fundida.despues) salida.push(fundida); // volver al valor de partida en 2 minutos no es un cambio
      } else {
        salida.push(linea);
      }
    });
    return podar(salida, ahora);
  }

  // ---- Cómo se dice ----------------------------------------------------------------------------------------------------------------

  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];

  function mesCorto(clave) {
    const m = /^(\d{4})-(\d{2})$/.exec(clave);
    return m ? `${MESES[Number(m[2]) - 1]} ${m[1]}` : clave;
  }

  function nombrePartida(kind, serie, nombres) {
    try {
      const fila = nombres?.fila?.(kind, serie);
      if (fila) return nombres.etiqueta(fila);
    } catch {
      /* sin la app: la clave tal cual */
    }
    return serie.split("|").slice(1).join(" ").replace(/[-_]/g, " ");
  }

  // «manualCaixaBalance» → «manual caixa balance»: mejor que la clave pegada cuando no hay nombre propio.
  function legible(seg) {
    return String(seg).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ").toLowerCase();
  }

  function rutaTexto(linea, nombres) {
    const ruta = [...linea.ruta];
    const partes = [WATCH[linea.almacen]?.nombre || linea.almacen];
    if (linea.almacen === "seriesOverrides" && ruta.length) {
      const [kind, id, mes] = String(ruta.shift()).split("|");
      partes.push(`${nombrePartida(kind, `${kind}|${id}`, nombres)}${mes ? ` · ${mesCorto(mes)}` : ""}`);
    } else if ((linea.almacen === "rowLabelOverrides" || linea.almacen === "budgetPartidaOverrides") && ruta.length) {
      const serie = String(ruta.shift());
      partes.push(nombrePartida(serie.split("|")[0], serie, nombres));
    }
    ruta.forEach((seg) => partes.push(CAMPOS[seg] || (/^\d+$/.test(seg) ? `n.º ${Number(seg) + 1}` : legible(seg))));
    return partes.join(" › ");
  }

  const DE_SIEMPRE = new Set(["seriesOverrides", "rowLabelOverrides", "budgetPartidaOverrides"]);

  function valorTexto(valor, campo, dinero, almacen = "") {
    if (valor === undefined || valor === null || valor === "") return DE_SIEMPRE.has(almacen) ? "el de siempre" : "nada";
    if (typeof valor === "boolean") return valor ? "sí" : "no";
    if (typeof valor === "number") {
      if (DINERO.test(campo) && typeof dinero === "function") return dinero(valor);
      if (PORCENTAJE.test(campo)) return `${String(Math.round(valor * 1000) / 1000).replace(".", ",")} %`;
      return String(valor).replace(".", ",");
    }
    const texto = String(valor);
    return `«${texto.length > 60 ? `${texto.slice(0, 57)}…` : texto}»`;
  }

  function deshacible(linea) {
    return !linea.resumen && linea.ruta.length > 0 && !esObjeto(linea.antes) && Boolean(WATCH[linea.almacen]?.guardar);
  }

  function fraseLinea(linea, { dinero, nombres } = {}) {
    if (linea.resumen && !linea.ruta.length) return `${WATCH[linea.almacen]?.nombre || linea.almacen}: ${linea.n} cambios a la vez (una importación o una copia)`;
    const campo = linea.ruta[linea.ruta.length - 1] || "";
    if (linea.resumen) return `${rutaTexto(linea, nombres)}: cambió de forma`;
    return `${rutaTexto(linea, nombres)}: ${valorTexto(linea.antes, campo, dinero, linea.almacen)} → ${valorTexto(linea.despues, campo, dinero, linea.almacen)}`;
  }

  // ---- Deshacer ----------------------------------------------------------------------------------------------------------------------

  // Lo que hay ahora en esa hoja del objeto vivo.
  function valorEn(objeto, ruta) {
    return ruta.reduce((acc, k) => (esObjeto(acc) ? acc[k] : undefined), objeto);
  }

  // Pone `valor` en la ruta (undefined = quitar la hoja y los padres que queden vacíos). Puro sobre el objeto que se le da.
  function ponerEn(objeto, ruta, valor) {
    const padres = [];
    let actual = objeto;
    for (let i = 0; i < ruta.length - 1; i += 1) {
      if (!esObjeto(actual[ruta[i]])) {
        if (valor === undefined) return objeto;
        actual[ruta[i]] = /^\d+$/.test(ruta[i + 1]) ? [] : {};
      }
      padres.push([actual, ruta[i]]);
      actual = actual[ruta[i]];
    }
    const hoja = ruta[ruta.length - 1];
    if (valor === undefined) {
      delete actual[hoja];
      for (let i = padres.length - 1; i >= 0; i -= 1) {
        const [padre, k] = padres[i];
        if (esObjeto(padre[k]) && !Array.isArray(padre[k]) && !Object.keys(padre[k]).length) delete padre[k];
        else break;
      }
    } else {
      actual[hoja] = valor;
    }
    return objeto;
  }

  // ---- En la página ------------------------------------------------------------------------------------------------------------------

  function bandera(doc) {
    const d = doc?.documentElement?.dataset || {};
    return d.v3 === "1" && d.tema === "v2";
  }

  let original = null;
  // Solo se anota lo que llega después de que alguien toque la página: lo que la app escribe al arrancar (migraciones, normalizar, el
  // primer guardado de un dispositivo nuevo) no es una edición del hogar.
  let tocado = false;
  let filtro = "hoy";
  let pendiente = null; // { t, i } de la línea que pide segunda pulsación
  let aviso = null; // { t, i, texto } de la línea que no se pudo deshacer desde aquí

  let juntando = null; // escrituras de un guardado «todo o nada» en marcha: [almacén, antes, después]

  function guardarLineas(storage, escrituras) {
    try {
      const lineas = escrituras.reduce((lista, [almacen, antes, despues]) => anotar(lista, almacen, antes, despues, Date.now()), leerLineas(storage));
      // Vuelve a pasar por la envoltura, pero su clave no es de un almacén vigilado: no se anota a sí misma.
      storage.setItem(CLAVE_HISTORIAL, JSON.stringify(lineas));
      root.document && repintar(root.document);
    } catch {
      /* el historial nunca impide guardar */
    }
  }

  // Un guardado «todo o nada» (importar-aparte.js): se anota al terminar bien. Si falla, nada; así el historial no ocupa el sitio que hace falta para volver atrás.
  function juntar(storage, guardar) {
    juntando = [];
    let escrituras;
    try {
      guardar();
      escrituras = juntando;
    } finally {
      juntando = null;
    }
    if (escrituras.length) guardarLineas(storage, escrituras);
  }

  function envolver(storageProto, storage) {
    if (!storageProto || original) return;
    original = storageProto.setItem;
    storageProto.setItem = function setItemHistorial(clave, valor) {
      const almacen = this === storage ? almacenDe(clave) : null;
      const antes = almacen ? this.getItem(clave) : null;
      original.call(this, clave, valor);
      if (!almacen || !tocado) return;
      const escritura = [almacen, antes, String(valor)];
      if (juntando) juntando.push(escritura); else guardarLineas(storage, [escritura]);
    };
  }

  function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  function ayudas() {
    const dinero = typeof root.money === "function" ? (n) => root.money(n, true) : (n) => `${n} €`;
    const fila = typeof root.planningRowBySeriesKey === "function" ? root.planningRowBySeriesKey : null;
    const etiqueta = typeof root.displayLabelForRow === "function" ? root.displayLabelForRow : (row) => row?.label || "";
    return { dinero, nombres: fila ? { fila, etiqueta } : null };
  }

  function hora(t) {
    const d = new Date(t);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function dia(t, ahora) {
    const d = new Date(t);
    const hoy = new Date(ahora);
    const mismo = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    if (mismo(d, hoy)) return "Hoy";
    const ayer = new Date(hoy);
    ayer.setDate(hoy.getDate() - 1);
    if (mismo(d, ayer)) return "Ayer";
    return `${d.getDate()} ${MESES[d.getMonth()]}${d.getFullYear() !== hoy.getFullYear() ? ` ${d.getFullYear()}` : ""}`;
  }

  function filtrar(lineas, cual, ahora) {
    if (cual === "todo") return lineas;
    const desde = new Date(ahora);
    desde.setHours(0, 0, 0, 0);
    if (cual === "semana") desde.setDate(desde.getDate() - 6);
    return lineas.filter((l) => l.t >= desde.getTime());
  }

  function listaHtml(lineas, ahora, opciones) {
    const vistas = filtrar(lineas, filtro, ahora).map((l) => ({ l, i: lineas.indexOf(l) })).reverse();
    if (!vistas.length) {
      return `<p class="e19-kpi-note">${lineas.length ? "Nada en este periodo. Prueba con «Todo»." : "Aún no habéis cambiado nada desde que el historial está puesto (empieza a anotar con la vista nueva, ?v3=1)."}</p>`;
    }
    const grupos = [];
    vistas.slice(0, 200).forEach((v) => {
      const d = dia(v.l.t, ahora);
      if (!grupos.length || grupos[grupos.length - 1].d !== d) grupos.push({ d, items: [] });
      grupos[grupos.length - 1].items.push(v);
    });
    const linea = ({ l, i }) => {
      const campo = l.ruta[l.ruta.length - 1] || "";
      const pide = pendiente && pendiente.t === l.t && pendiente.i === i;
      const boton = deshacible(l)
        ? `<button type="button" class="e19-btn e19-btn-secondary hist-volver" data-hist-volver="${i}" data-hist-t="${l.t}">${pide ? "Volver igualmente" : esc(`Volver a ${valorTexto(l.antes, campo, opciones.dinero, l.almacen)}`.replace(/^Volver a el /, "Volver al "))}</button>`
        : "";
      const otro = aviso && aviso.t === l.t && aviso.i === i ? aviso.texto : "";
      const nota = pide
        ? `<span class="hist-aviso" role="alert">Ha vuelto a cambiar desde entonces (ahora: ${esc(valorTexto(pendiente.ahora, campo, opciones.dinero, l.almacen))}).</span>`
        : otro ? `<span class="hist-aviso" role="alert">${esc(otro)}</span>` : "";
      return `<li class="hist-linea"><span class="hist-hora">${esc(hora(l.t))}</span><span class="hist-que">${esc(fraseLinea(l, opciones))}${nota}</span>${boton}</li>`;
    };
    return grupos.map((g) => `<p class="hist-dia">${esc(g.d)}</p><ul class="hist-lista" aria-label="${esc(g.d)}">${g.items.map(linea).join("")}</ul>`).join("");
  }

  function tarjetaHtml(lineas, ahora) {
    const opciones = ayudas();
    const botones = [["hoy", "Hoy"], ["semana", "7 días"], ["todo", "Todo"]]
      .map(([v, t]) => `<button type="button" class="registrar-mes-filter${filtro === v ? " is-active" : ""}" data-hist-filtro="${v}" aria-pressed="${filtro === v}">${t}</button>`)
      .join("");
    return `<h3 class="escenario-motor-panel-title">Qué hemos cambiado</h3>
      <p class="e19-kpi-note">Cada edición del plan, los presupuestos, los supuestos, las reglas y los contratos, con su valor de antes y «Volver a…». Es de este dispositivo: no va en la copia ni en la nube. Guarda 90 días.</p>
      <div class="registrar-mes-filters" role="group" aria-label="Periodo">${botones}</div>
      <div class="hist-cuerpo" aria-live="polite">${listaHtml(lineas, ahora, opciones)}</div>`;
  }

  function repintar(doc) {
    const tarjeta = doc.getElementById("historialCard");
    if (!tarjeta) return;
    const enfocado = doc.activeElement && tarjeta.contains(doc.activeElement) ? doc.activeElement.dataset?.histFiltro || null : null;
    tarjeta.innerHTML = tarjetaHtml(leerLineas(root.localStorage), Date.now());
    if (enfocado) tarjeta.querySelector(`[data-hist-filtro="${enfocado}"]`)?.focus();
  }

  function colocar(doc) {
    const grupo = doc.getElementById("ajustes-datos");
    if (!grupo || doc.getElementById("historialCard")) return;
    const tarjeta = doc.createElement("article");
    tarjeta.id = "historialCard";
    tarjeta.className = "e19-card historial-card";
    const titulo = grupo.querySelector("h2, h3");
    if (titulo) titulo.after(tarjeta);
    else grupo.prepend(tarjeta);
    repintar(doc);
  }

  // Deshace una línea: cambia la hoja en el objeto vivo de la app y llama a su `save…()` (guarda, sube y repinta como cualquier edición).
  function volver(doc, indice, forzar = false) {
    const lineas = leerLineas(root.localStorage);
    const linea = lineas[indice];
    if (!linea || !deshacible(linea)) return { hecho: false, motivo: "no-deshacible" };
    const vivo = vivoDe(linea.almacen);
    const guardar = root[WATCH[linea.almacen].guardar];
    if (!vivo || typeof guardar !== "function") return { hecho: false, motivo: "sin-app" };
    const ahora = valorEn(vivo, linea.ruta);
    if (!forzar && JSON.stringify(ahora) !== JSON.stringify(linea.despues)) {
      pendiente = { t: linea.t, i: indice, ahora };
      repintar(doc);
      return { hecho: false, motivo: "cambio-despues" };
    }
    pendiente = null;
    ponerEn(vivo, linea.ruta, linea.antes);
    // Los ajustes de primer nivel se guardan desde `state` (saveScenarioSettings los copia de ahí): se cambian también allí.
    const espejo = linea.almacen === "scenarioSettings" && linea.ruta.length === 1 ? estadoVivo() : null;
    if (espejo && Object.prototype.hasOwnProperty.call(espejo, linea.ruta[0])) espejo[linea.ruta[0]] = linea.antes;
    guardar();
    const quedo = valorEn(vivoDe(linea.almacen), linea.ruta);
    if (JSON.stringify(quedo ?? null) !== JSON.stringify(linea.antes ?? null)) {
      // El guardado lo recalcula desde otro sitio (p. ej. los supuestos del hogar): no se insiste ni se deja a medias.
      aviso = { t: linea.t, i: indice, texto: "Este se calcula desde su pantalla: cámbialo allí." };
      repintar(doc);
      return { hecho: false, motivo: "recalculado" };
    }
    if (typeof root.render === "function") root.render();
    repintar(doc);
    return { hecho: true };
  }

  // Los objetos vivos de la app son `let` globales de app.js: se leen por su nombre (comparten el ámbito global de los scripts clásicos).
  function vivoDe(almacen) {
    try {
      switch (almacen) {
        case "seriesOverrides": return seriesOverrides;
        case "rowLabelOverrides": return rowLabelOverrides;
        case "customPlanningRows": return customPlanningRows;
        case "budgets": return budgets;
        case "budgetPartidaOverrides": return budgetPartidaOverrides;
        case "scenarioSettings": return scenarioSettings;
        case "debtContractOverrides": return debtContractOverrides;
        case "movementMappings": return movementMappings;
        default: return null;
      }
    } catch {
      return null;
    }
  }

  function estadoVivo() {
    try {
      return typeof state === "object" && state ? state : null;
    } catch {
      return null;
    }
  }

  function iniciar(doc = root.document) {
    if (!doc || doc.__historial || !bandera(doc)) return;
    doc.__historial = true;
    try {
      envolver(root.Storage?.prototype, root.localStorage);
    } catch {
      /* sin almacenamiento: sin historial */
    }
    const marcar = (event) => {
      if (event.isTrusted) tocado = true;
    };
    ["pointerdown", "keydown"].forEach((tipo) => doc.addEventListener(tipo, marcar, true));
    const listo = () => {
      colocar(doc);
      doc.addEventListener("click", (event) => {
        const f = event.target?.closest?.("[data-hist-filtro]");
        if (f) {
          filtro = f.dataset.histFiltro;
          pendiente = null;
          aviso = null;
          return repintar(doc);
        }
        const v = event.target?.closest?.("[data-hist-volver]");
        if (v) {
          const i = Number(v.dataset.histVolver);
          volver(doc, i, Boolean(pendiente && pendiente.i === i && pendiente.t === Number(v.dataset.histT)));
        }
      });
    };
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", listo, { once: true });
    else listo();
  }

  if (root && root.document && typeof module === "undefined") iniciar(root.document);

  return { CLAVE: CLAVE_HISTORIAL, MAX_LINEAS, MAX_DIAS, FUNDIR_MS, WATCH, almacenDe, diferencias, anotar, podar, fraseLinea, valorTexto, deshacible, valorEn, ponerEn, juntar, iniciar };
});
