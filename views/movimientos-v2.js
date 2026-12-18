// Rediseño · fase A4, PR-1 (docs/rediseno/HANDOFF.md §5 «B3 · Movimientos» y §5b, referencias/png/Movimientos.png
// y MovimientosDesktop.png).
//
// Movimientos v2: «¿qué ha pasado?». La bandeja arriba, la lista agrupada por día con la partida como etiqueta (y
// «¿partida?» si falta), filtros por cuenta y el acceso a Cierre al final. Con 0 movimientos, un solo bloque que lleva
// a Importar. Solo se ve con el tema v2 (<html data-tema="v2">); sin la bandera este fichero no pinta nada.
//
// No es un motor nuevo ni clasifica nada: lee baseData.transactions y la partida de cada movimiento con
// mappingForMovement (el mismo diccionario de reglas de siempre), y tocar un movimiento abre el mismo panel de
// detalle de la vista de siempre (openMovementDetailRow, app.js), donde se cambia su partida. La vista de siempre
// sigue en el DOM: «Ver todo el detalle» la vuelve a enseñar entera (rango de fechas, tipo de acción, selección en
// lote, comercios, totales). La tarjeta de anomalías (WP-36) no se oculta: es parte de la bandeja.
//
// Lo que la referencia enseña y aún no existe (extracto que llega por Compartir, XDA-02; cobros que el extracto
// confirma solo, XDA-08) va plegado en una línea, sin construirlo aquí. La cobertura de 90 días por cuenta (XDA-04
// PR-2, cobertura-ui.js) va entre la bandeja y la lista, como en la referencia, solo si hay algún extracto.
// Script clásico con defer, cargado antes de app.js (mismo scope global que el resto de views/*.js).

const MOV_V2_DETAIL_CLASS = "mov-v2-detalle";
const MOV_V2_PAGE = 40;
const MOV_V2_ACCOUNT_LABELS = { caixabank: "CaixaBank", mediolanum: "Mediolanum", efectivo: "Efectivo" };

let movV2Filter = "todas";
let movV2Search = "";
let movV2Rango = "todo"; // N11: el filtro de fechas rápido de «Buscar y sumar» (mes · año · 12m · todo), solo con búsqueda
let movV2SearchOpen = false;
let movV2Limit = MOV_V2_PAGE;
let movV2Shown = [];

function movV2Active() {
  return document.documentElement.dataset.tema === "v2";
}

function movV2Account(row) {
  return String(row.account || MOV_V2_ACCOUNT_LABELS[row.accountId] || "").trim();
}

function movV2Partida(row) {
  if (!Number(row.amount)) return null;
  const mapping = mappingForMovement(row);
  if (mapping?.split) return `Dividido en ${mapping.split.length} partidas`; // DAT-07
  if (mapping) return displayLabelForRow(mapping.row);
  if (typeof adelantoEsCobro === "function" && adelantoEsCobro(row)) return "Devolución"; // N8: la de un adelanto, emparejada
  // DAT-05 (15/11/2026): un traspaso entre cuentas propias no pide partida; se dice lo que es.
  return typeof movementIsInternalTransfer === "function" && movementIsInternalTransfer(row) ? MOV_V2_TRASPASO : null;
}

// DAT-05 · Las parejas de traspaso que propone el motor (canonical-internal-transfers.js): una salida y una entrada del mismo
// importe, en cuentas distintas, con dos días o menos de diferencia, donde al menos una de las dos pide partida. Las que el
// hogar dijo que no lo son quedan en «traspasos-descartados» (va en la copia, BACKUP_LOCAL_STORES).
const MOV_V2_TRASPASO = "Traspaso";
const MOV_V2_TRASPASOS_KEY = "traspasos-descartados";
const MOV_V2_TRASPASOS_VISIBLES = 3;
const MOV_V2_TRASPASOS_GUARDADAS = 300;

function movV2TraspasosDescartados() {
  try {
    const value = JSON.parse(storageGet(storageKey(MOV_V2_TRASPASOS_KEY), "[]"));
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

function movV2Traspasos() {
  const motor = globalThis.FinanceCanonicalInternalTransfers;
  if (!motor || typeof movementIsInternalTransfer !== "function") return [];
  const byId = new Map();
  const movements = (baseData?.transactions || []).filter((row) => row && Number(row.amount)).map((row) => {
    const id = transactionIdentity(row);
    byId.set(id, row);
    return { id, date: row.date, amount: Number(row.amount), account: movV2Account(row), settled: Boolean(mappingForMovement(row)) || movementIsInternalTransfer(row) };
  });
  return motor.pairs(movements, { dismissed: movV2TraspasosDescartados() });
}

function movV2TraspasoHtml(pair) {
  const gap = pair.gap === 0 ? "el mismo día" : pair.gap === 1 ? "con un día de diferencia" : `con ${pair.gap} días de diferencia`;
  const duda = pair.ambiguous ? " Hay más de una entrada que encaja: miradlo antes." : "";
  return `<li class="mov-v2-card mov-v2-esperado mov-v2-traspaso">
    <span class="mov-v2-av" aria-hidden="true">${movV2Icon('<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"></path>')}</span>
    <div class="mov-v2-main"><strong>${escapeHtml(money(pair.amount, true))} de ${escapeHtml(pair.from)} a ${escapeHtml(pair.to)}</strong>
      <span class="mov-v2-meta">Sale el ${escapeHtml(movV2Date(pair.date, { day: "numeric", month: "long" }))} y entra ${escapeHtml(gap)}.${duda}</span>
      <div class="mov-v2-esperado-acciones">
        <button type="button" class="e19-btn e19-btn-primary" data-mov-v2-traspaso-si="${escapeHtml(pair.key)}">Es un traspaso</button>
        <button type="button" class="e19-btn e19-btn-secondary" data-mov-v2-traspaso-no="${escapeHtml(pair.key)}">No lo es</button>
      </div></div>
  </li>`;
}

function movV2TraspasosHtml(pairs) {
  if (!pairs.length) return "";
  const rest = pairs.length - MOV_V2_TRASPASOS_VISIBLES;
  return `<div class="mov-v2-traspasos">
    <p class="mov-v2-meta"><strong>${pairs.length === 1 ? "Un posible traspaso" : `${pairs.length} posibles traspasos`} entre vuestras cuentas.</strong> Mismo importe, de una cuenta a otra. No es gasto ni ingreso: marcado, deja de pedir partida.</p>
    <ul class="mov-v2-esperados" aria-label="Posibles traspasos entre vuestras cuentas">${pairs.slice(0, MOV_V2_TRASPASOS_VISIBLES).map(movV2TraspasoHtml).join("")}</ul>
    ${rest > 0 ? `<p class="mov-v2-meta">Y ${rest === 1 ? "otro más" : `otros ${rest}`}: ${rest === 1 ? "sale" : "salen"} al contestar ${rest === 1 ? "uno de estos" : "estos"}.</p>` : ""}
  </div>`;
}

// Marca las dos puntas como «Transferencia interna», solo esos dos movimientos (clave transactionIdentity), con «Deshacer».
function movV2TraspasoSi(key) {
  const pair = movV2Traspasos().find((item) => item.key === key);
  if (!pair || typeof movementActionTypes === "undefined") return;
  const ids = [pair.outId, pair.inId];
  const foto = ids.map((id) => [id, movementActionTypes[id] ? { ...movementActionTypes[id] } : null]);
  const updatedAt = new Date().toISOString();
  ids.forEach((id) => {
    movementActionTypes[id] = { actionType: "transferencia_interna", recurring: null, everyMonths: null, updatedAt };
  });
  const guardar = () => {
    saveMovementActionTypes();
    refreshAllSectionsAfterDataChange();
    movimientosV2Render();
  };
  guardar();
  const texto = `Traspaso de ${money(pair.amount, true)} de ${pair.from} a ${pair.to} marcado: ya no pide partida ni cuenta como gasto.`;
  showUndoToast(texto, () => {
    foto.forEach(([id, value]) => {
      if (value) movementActionTypes[id] = value;
      else delete movementActionTypes[id];
    });
    guardar();
  });
  announceStatus(texto);
}

// Reglas por palabras (CLA-01 y CLA-02), todas a la vista (16/11/2026): hasta ahora solo se veían y se quitaban desde la ficha de
// un movimiento que clasificaran. Una regla así clasifica sola lo que llega, así que hace falta un sitio donde repasarlas: qué
// palabras piden, a qué partida llevan, cuántos movimientos clasifican ahora y «Quitar», con «Deshacer». Plegado de entrada (no
// añade un titular: XGO-01) y solo si hay alguna.
let movV2ReglasAbiertas = false;

// N140 (15/12/2026; solo con ?v3=1, D-N87), recortada tras la auditoría del 14/12: ninguna regla «gana la primera» (gana la más concreta) y el
// importador no detecta choques; lo único que el hogar no puede saber es si una regla sigue acertando. Una línea por regla —«acierta N
// veces en 90 días»— sobre el mismo recorrido que ya cuenta «ahora clasifica N», sin almacén nuevo. Los 90 días acaban en el último
// movimiento cargado (no en hoy: un extracto llega con retraso) y, con menos de 90 días de movimientos, se dice «aún no se puede decir».
// Nunca quita nada solo: una regla de temporada (IBI, seguro anual) sale «sin aciertos» y el texto lo advierte.
const MOV_V2_REGLAS_VENTANA_DIAS = 90;
const movV2ReglasHaciaDias = (iso) => Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`) / 86400000;

function movV2ReglasActiva() {
  return document.documentElement?.dataset?.v3 === "1";
}

function movV2ReglasPalabras() {
  const motor = globalThis.FinanceCanonicalPatternRules;
  if (!motor) return [];
  const reglas = motor.rulesOf(movementMappings);
  if (!reglas.length) return []; // sin reglas no se recorre el extracto
  const v3 = movV2ReglasActiva();
  const filas = baseData?.transactions || [];
  let primero = Infinity;
  let ultimo = -Infinity;
  if (v3) {
    filas.forEach((row) => {
      const dia = row && row.date ? movV2ReglasHaciaDias(row.date) : NaN;
      if (Number.isFinite(dia)) {
        if (dia < primero) primero = dia;
        if (dia > ultimo) ultimo = dia;
      }
    });
  }
  const puedeDecir = v3 && Number.isFinite(ultimo) && ultimo - primero >= MOV_V2_REGLAS_VENTANA_DIAS;
  const desde = ultimo - MOV_V2_REGLAS_VENTANA_DIAS;
  const cuenta = new Map();
  const recientes = new Map();
  filas.forEach((row) => {
    const key = row && Number(row.amount) ? mappingForMovement(row)?.patternKey : null;
    if (!key) return;
    cuenta.set(key, (cuenta.get(key) || 0) + 1);
    if (puedeDecir && movV2ReglasHaciaDias(row.date) > desde) recientes.set(key, (recientes.get(key) || 0) + 1);
  });
  return reglas
    .map((rule) => {
      const partida = planningRowBySeriesKey(rule.kind, rule.rowKey);
      return {
        ...rule,
        partida: partida ? `${partida.sectionName} · ${displayLabelForRow(partida)}` : "",
        movimientos: cuenta.get(rule.key) || 0,
        // null = no se puede decir (sin bandera o con menos de 90 días de movimientos)
        aciertos90: puedeDecir ? recientes.get(rule.key) || 0 : null,
      };
    })
    .sort((a, b) => b.movimientos - a.movimientos || a.shown.localeCompare(b.shown, "es"));
}

function movV2ReglaLinea90(rule) {
  if (rule.aciertos90 === null) return movV2ReglasActiva() ? "Aún no se puede decir si sigue acertando: hay menos de 90 días de movimientos." : "";
  if (rule.aciertos90 === 0) return "Sin aciertos en 90 días (puede ser de temporada: no se quita sola).";
  return rule.aciertos90 === 1 ? "Ha acertado una vez en 90 días." : `Ha acertado ${rule.aciertos90} veces en 90 días.`;
}

function movV2ReglasHtml() {
  const reglas = movV2ReglasPalabras();
  if (!reglas.length) return "";
  movV2ReglasAbiertas = qs("movV2Reglas")?.open ?? movV2ReglasAbiertas;
  const paraRevisar = reglas.filter((rule) => rule.aciertos90 === 0).length; // N140: solo cuenta con ?v3=1 y 90 días cargados
  const filas = reglas.map((rule) => {
    const importe = rule.amount ? ` de unos ${money(rule.amount, true)}` : "";
    const destino = rule.partida
      ? `van a <strong>${escapeHtml(rule.partida)}</strong>`
      : `<strong>su partida ya no existe</strong>: no clasifica nada`;
    const ahora = rule.movimientos === 0 ? "ahora no clasifica ningún movimiento" : rule.movimientos === 1 ? "ahora clasifica un movimiento" : `ahora clasifica ${rule.movimientos} movimientos`;
    const linea90 = movV2ReglaLinea90(rule);
    return `<li class="mov-v2-card mov-v2-regla">
      <div class="mov-v2-main"><strong>«${escapeHtml(rule.shown)}»</strong>
        <span class="mov-v2-meta">Los ${rule.kind === "income" ? "ingresos" : "gastos"} con ${rule.words.length === 1 ? "esa palabra" : "esas palabras"}${importe} ${destino}; ${ahora}.</span>${linea90 ? `
        <span class="mov-v2-meta mov-v2-regla-90">${escapeHtml(linea90)}</span>` : ""}</div>
      <button type="button" class="e19-btn e19-btn-secondary" data-mov-v2-regla-quitar="${escapeHtml(rule.key)}" aria-label="Quitar la regla de palabras «${escapeHtml(rule.shown)}»">Quitar</button>
    </li>`;
  });
  return `<details class="mov-v2-reglas" id="movV2Reglas"${movV2ReglasAbiertas ? " open" : ""}>
    <summary>${reglas.length === 1 ? "Una regla por palabras" : `${reglas.length} reglas por palabras`}${paraRevisar ? ` · ${paraRevisar} para revisar` : ""}</summary>
    <p class="mov-v2-meta">Clasifican solas lo que llega con esas palabras, aunque cambie el resto del concepto. Se crean en Clasificar («Recordar también por palabras»).</p>
    <ul class="mov-v2-esperados" aria-label="Reglas por palabras">${filas.join("")}</ul>
  </details>`;
}

// N19 (29/11/2026, D-N66) · «Recibos que se repiten» (canonical-recibos.js): lo que os llega cada mes, cuánto es y cuál ha cambiado.
// Plegado, como las reglas por palabras (no añade titular: XGO-01), y solo si hay alguno. El concepto se agrupa SIN cifras (una
// referencia o una fecha que cambia cada mes no parte el recibo en dos, que es lo que hace la clave de las reglas) y sin traspasos
// entre vuestras cuentas. Lo que ya variaba cada mes (la luz) se dice «cambia cada mes» y no se marca como subida.
let movV2RecibosAbiertos = false;

// N28 (N27-B): el banco escribe a veces el mes en letras («RECIBO COMUNIDAD PROPIETARIOS NOVIEMBRE»): cada mes sería un concepto distinto y
// ninguno llegaría a tres meses. Solo se quitan los nombres COMPLETOS de mes como palabra entera; las abreviaturas («mar», «may», «dic») no,
// porque podrían ser parte de otro nombre y fusionarían conceptos distintos.
function movV2RecibosClave(row) {
  const limpio = (v) => normalizedText(v || "").replace(/[^a-z]+/g, " ")
    .replace(/\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/g, " ")
    .replace(/\s+/g, " ").trim();
  return `${Number(row.amount) < 0 ? "g" : "i"}|${limpio(row.movement)}|${limpio(row.details)}`;
}

function movV2RecibosDatos(hoy = isoLocalDate(new Date())) {
  const motor = globalThis.FinanceCanonicalRecibos;
  if (!motor) return null;
  const movs = (baseData?.transactions || [])
    .filter((row) => row && Number(row.amount) && !movementIsInternalTransfer(row))
    .map((row) => ({ key: movV2RecibosClave(row), label: movementDisplayName(row), date: row.date, amount: Number(row.amount) }));
  const r = motor.recibos(movs, hoy);
  return r.ok && (r.recibos.length || r.parados.length) ? r : null;
}

function movV2ReciboFila(r) {
  const eur = (v) => money(v, true);
  const pct = String(r.subidaPct).replace(".", ",");
  const cambio = r.subida
    ? `<strong>Ha subido</strong>: de ${escapeHtml(eur(r.antes))} a ${escapeHtml(eur(r.ultimoImporte))} (+${escapeHtml(pct)} %)`
    : r.variable
      ? `Cambia cada mes · de media ${escapeHtml(eur(r.mediaMes))}`
      : `${escapeHtml(eur(r.ultimoImporte))} cada mes`;
  const nuevo = r.nuevo ? " · <strong>Nuevo</strong>: lleva tres meses seguidos" : "";
  return `<li class="mov-v2-card mov-v2-regla"><div class="mov-v2-main"><strong>${escapeHtml(r.label)}</strong>
    <span class="mov-v2-meta">${cambio}${nuevo} · unos ${escapeHtml(eur(r.anual))} al año · ${r.meses} meses</span></div></li>`;
}

function movV2RecibosHtml() {
  const r = movV2RecibosDatos();
  if (!r) return "";
  movV2RecibosAbiertos = qs("movV2Recibos")?.open ?? movV2RecibosAbiertos;
  const n = r.recibos.length;
  const partes = [n === 1 ? "Un recibo" : `${n} recibos`, `${money(r.totalMes, true)} al mes`];
  if (r.subidas) partes.push(r.subidas === 1 ? "uno ha subido" : `${r.subidas} han subido`);
  const tope = 20;
  const filas = r.recibos.slice(0, tope).map(movV2ReciboFila).join("");
  const mas = n > tope ? `<p class="mov-v2-meta">y ${n - tope} más, de menos importe.</p>` : "";
  const parados = r.parados.length
    ? `<p class="mov-v2-meta">${r.parados.length === 1 ? "Uno dejó de llegar" : `${r.parados.length} dejaron de llegar`} (su último cargo es de hace más de un mes): ${r.parados.slice(0, 5).map((p) => escapeHtml(p.label)).join(", ")}${r.parados.length > 5 ? "…" : ""}.</p>`
    : "";
  return `<details class="mov-v2-reglas" id="movV2Recibos"${movV2RecibosAbiertos ? " open" : ""}>
    <summary>Recibos que se repiten · ${partes.join(" · ")}</summary>
    <p class="mov-v2-meta">Lo que os llega cada mes, por concepto. Un recibo que ya cambiaba cada mes (la luz, el móvil con consumo) no se marca como subida: solo los de importe fijo.</p>
    ${n ? `<ul class="mov-v2-esperados" aria-label="Recibos que se repiten">${filas}</ul>${mas}` : ""}${parados}
  </details>`;
}

function movV2ReglaQuitar(key) {
  const antes = movementMappings[key];
  if (!antes) return;
  const regla = movV2ReglasPalabras().find((item) => item.key === key);
  const guardar = () => {
    saveMovementMappings();
    applyMovementMappingsToActuals();
    pendingMovementMappings = buildPendingMovementMappings(baseData.transactions || []);
    saveIncomeActuals();
    saveExpenseActuals();
    refreshAllSectionsAfterDataChange();
    movimientosV2Render();
  };
  movV2ReglasAbiertas = true;
  delete movementMappings[key];
  guardar();
  const vuelven = regla?.movimientos ? ` ${regla.movimientos === 1 ? "Un movimiento vuelve" : `${regla.movimientos} movimientos vuelven`} a pedir partida.` : "";
  const texto = `Regla de palabras «${regla?.shown || ""}» quitada.${vuelven}`;
  showUndoToast(texto, () => {
    movementMappings[key] = antes;
    guardar();
    announceStatus(`Regla de palabras «${regla?.shown || ""}» recuperada.`);
  });
  announceStatus(texto);
  (qs("movV2Reglas")?.querySelector("summary") || qs("movimientosV2")?.querySelector("h1, h2"))?.focus?.();
}

function movV2TraspasoNo(key) {
  const antes = movV2TraspasosDescartados();
  const guardar = (list) => {
    storageSet(storageKey(MOV_V2_TRASPASOS_KEY), JSON.stringify(list.slice(-MOV_V2_TRASPASOS_GUARDADAS)));
    movimientosV2Render();
  };
  guardar([...antes.filter((item) => item !== key), key]);
  const texto = "De acuerdo, no es un traspaso: no vuelvo a proponer esa pareja.";
  showUndoToast(texto, () => guardar(antes));
  announceStatus(texto);
}

function movV2Date(iso, options) {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", options).format(date).replace(".", "");
}

function movV2DayLabel(iso) {
  const text = movV2Date(iso, { weekday: "long", day: "numeric", month: "short" }).replace(",", "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function movV2Amount(amount) {
  const value = Number(amount || 0);
  return `${value > 0 ? "+" : ""}${money(value, true)}`;
}

function movV2Icon(path) {
  return `<svg class="mov-v2-ico" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

// Todos los movimientos, del más reciente al más antiguo, con lo que la pantalla necesita de cada uno.
function movV2AllRows() {
  return (baseData?.transactions || [])
    .slice()
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .map((row) => ({ row, account: movV2Account(row), partida: movV2Partida(row) }));
}

function movV2Filtered(all) {
  const search = normalizedText(movV2Search);
  return all.filter((item) => {
    if (movV2Filter === "sin-partida" && (item.partida || !Number(item.row.amount))) return false;
    if (movV2Filter !== "todas" && movV2Filter !== "sin-partida" && item.account !== movV2Filter) return false;
    if (!search) return true;
    if (!movV2EnRango(item.row.date)) return false;
    const amount = Math.abs(Number(item.row.amount || 0));
    return normalizedText(`${item.row.movement} ${item.row.details} ${movV2NombreLimpio(item.row)} ${item.partida || ""} ${item.row.amount} ${money(amount, true)}`).includes(search);
  });
}

// N11 (29/11/2026, D-N62) · «Buscar y sumar»: con una búsqueda, la franja dice cuánto suma lo encontrado (con su signo), cuántos
// movimientos y la media al mes, una barra por mes de los últimos 12 y un filtro de fechas rápido. Los traspasos entre vuestras
// cuentas no suman (no son gasto ni ingreso). La lista sigue debajo para comprobar qué ha entrado («luz» también encuentra a una Luz).
const MOV_V2_RANGOS = [["mes", "Este mes"], ["anyo", "Este año"], ["12m", "12 meses"], ["todo", "Todo"]];

function movV2EnRango(fecha, hoy = isoLocalDate(new Date())) {
  const f = String(fecha || "").slice(0, 10);
  if (movV2Rango === "mes") return f.slice(0, 7) === hoy.slice(0, 7);
  if (movV2Rango === "anyo") return f.slice(0, 4) === hoy.slice(0, 4);
  if (movV2Rango === "12m") return f >= movV2MesMas(hoy.slice(0, 7), -11);
  return true;
}

function movV2MesMas(k, n) {
  const m = Number(k.slice(0, 4)) * 12 + Number(k.slice(5, 7)) - 1 + n;
  return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
}

function movV2Suma(items, hoy = isoLocalDate(new Date())) {
  const traspaso = (row) => typeof movementIsInternalTransfer === "function" && movementIsInternalTransfer(row);
  const cuentan = items.filter((item) => Number(item.row.amount) && !traspaso(item.row));
  const r2 = (v) => Math.round(v * 100) / 100;
  const total = r2(cuentan.reduce((s, item) => s + Number(item.row.amount), 0));
  const meses = [...new Set(cuentan.map((item) => String(item.row.date).slice(0, 7)))].sort();
  const span = meses.length ? Math.max(1, (Number(meses.at(-1).slice(0, 4)) * 12 + Number(meses.at(-1).slice(5, 7))) - (Number(meses[0].slice(0, 4)) * 12 + Number(meses[0].slice(5, 7))) + 1) : 0;
  const ultimos = Array.from({ length: 12 }, (_, i) => movV2MesMas(hoy.slice(0, 7), i - 11));
  const porMes = ultimos.map((mes) => ({ mes, total: r2(cuentan.filter((item) => String(item.row.date).startsWith(mes)).reduce((s, item) => s + Number(item.row.amount), 0)) }));
  return { n: cuentan.length, traspasos: items.length - cuentan.length, total, mediaMes: span ? r2(total / span) : 0, meses: span, porMes };
}

function movV2SumaHtml(filtered) {
  if (!normalizedText(movV2Search)) return "";
  const s = movV2Suma(filtered);
  const mesCorto = (k) => ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][Number(k.slice(5, 7)) - 1];
  const max = Math.max(1, ...s.porMes.map((m) => Math.abs(m.total)));
  const barras = s.porMes.map((m, i) => {
    const h = Math.round((Math.abs(m.total) / max) * 28);
    return `<rect x="${i * 10}" y="${30 - h}" width="7" height="${Math.max(h, m.total ? 1 : 0)}" rx="1" fill="currentColor"${m.total > 0 ? ' opacity="0.55"' : ""}></rect>`;
  }).join("");
  const conDato = s.porMes.filter((m) => m.total);
  const lectura = conDato.length ? `Por mes, de ${mesCorto(s.porMes[0].mes)} a ${mesCorto(s.porMes.at(-1).mes)}: ${conDato.map((m) => `${mesCorto(m.mes)} ${money(m.total, true)}`).join(", ")}.` : "Nada en los últimos 12 meses.";
  const rangos = MOV_V2_RANGOS.map(([id, label]) => `<button type="button" class="mov-v2-chip${movV2Rango === id ? " is-active" : ""}" data-mov-v2-rango="${id}" aria-pressed="${movV2Rango === id}">${label}</button>`).join("");
  return `<div class="mov-v2-card" data-mov-v2-suma style="padding:12px 16px;margin-bottom:12px">
      <p role="status"><strong class="mov-v2-importe${s.total > 0 ? " is-pos" : ""}" data-mov-v2-suma-total>${escapeHtml(movV2Amount(s.total))}</strong> · ${s.n} ${s.n === 1 ? "movimiento" : "movimientos"}${s.meses > 1 ? ` · ${escapeHtml(money(s.mediaMes, true))} de media al mes` : ""}${s.traspasos ? ` · ${s.traspasos} ${s.traspasos === 1 ? "traspaso" : "traspasos"} entre vuestras cuentas, sin sumar` : ""}</p>
      <svg viewBox="0 0 118 31" width="118" height="31" style="width:118px;height:31px;min-height:0;display:block;margin:6px 0" role="img" aria-label="${escapeHtml(lectura)}">${barras}</svg>
      <div class="mov-v2-chips" role="group" aria-label="Fechas de la búsqueda">${rangos}</div>
      ${s.n && typeof globalThis.eventosAbrirBloque === "function" ? `<button type="button" class="e19-btn e19-btn-secondary" style="margin-top:8px" data-mov-v2-evento>Poner estos ${s.n} en un evento…</button>` : ""}
    </div>`;
}

function movV2ListaConSuma(all) {
  const filtered = movV2Filtered(all);
  return `${movV2SumaHtml(filtered)}${movV2List(filtered)}`;
}

// Los accesos mueven el foco dentro de la pantalla. La ruta sigue siendo #movements.
function movV2Accesos(hayFilas, hayBandeja) {
  return `<nav class="mov-accesos" aria-label="Ir a una sección de Movimientos">
    ${hayBandeja ? '<button type="button" data-mov-ir="bandeja">Bandeja</button>' : ""}
    ${hayFilas ? '<button type="button" data-mov-ir="lista">Movimientos</button>' : ""}
    <button type="button" data-mov-ir="detalle">Detalle completo</button>
  </nav>`;
}

function movV2Enfocar(elemento) {
  if (!elemento) return;
  if (elemento.matches("h2, h3")) elemento.tabIndex = -1;
  elemento.focus({ preventScroll: true });
  elemento.scrollIntoView({ block: "start", behavior: "instant" });
}

function movV2PrepararDetalle() {
  const cabecera = qs("movements").querySelector(".movement-detail-title");
  if (!cabecera || cabecera.querySelector(".mov-aviso-filtros")) return;
  cabecera.querySelector("h2").textContent = "Detalle completo";
  qs("movementImportLegacyCard").querySelector("h3").textContent = "Importar un extracto CSV o Excel";
  const ayuda = document.createElement("p");
  ayuda.className = "mov-aviso-filtros";
  ayuda.textContent = "La búsqueda y los filtros de este detalle son independientes de los de la lista.";
  cabecera.querySelector(".e19-subtitle").after(ayuda);
  qs("movementDateFrom").closest("label").querySelector("span").textContent = "Desde";
  qs("movementDateTo").closest("label").querySelector("span").textContent = "Hasta";
}

function movV2Header(hasRows, hayBandeja = hasRows) {
  const piloto = document.documentElement.dataset.tabler === "1";
  const search = hasRows
    ? `<button type="button" class="e19-btn e19-btn-secondary mov-v2-icon-btn mov-v2-solo-movil" data-mov-v2-search aria-label="Buscar movimientos" aria-expanded="${movV2SearchOpen || Boolean(piloto && movV2Search)}" aria-controls="movV2Buscar">${movV2Icon('<circle cx="11" cy="11" r="6.5"></circle><path d="m20 20-4.2-4.2"></path>')}</button>`
    : "";
  const cierre = hasRows ? `<button type="button" class="e19-btn e19-btn-secondary mov-v2-solo-ancho" data-mov-v2-nav="cierre">${escapeHtml(movV2CloseTitle())}</button>` : "";
  return `<div class="mov-v2-header">
    <h2 class="mov-v2-title">Movimientos</h2>
    <div class="mov-v2-actions">${search}${cierre}
      <button type="button" class="e19-btn e19-btn-primary mov-v2-importar" data-mov-v2-nav="datos-importar" aria-label="Importar extracto">${movV2Icon('<path d="M12 5v14M5 12h14"></path>')}<span class="${piloto ? "mov-importar-texto" : "mov-v2-solo-ancho"}">Importar</span></button>
    </div>
  </div>${piloto ? movV2Accesos(hasRows, hayBandeja) : ""}`;
}

// Cobros y cargos esperados (WP-14 + WP-27, esperados-ui.js): «¿ha llegado la nómina?», «el recibo no ha llegado».
// Desde el 25/10/2026, primer cambio de Hoy tras levantar su congelación, con el tema v2 viven aquí y no en la bandeja
// de decisiones de Hoy: se contestan mirando el extracto, que es lo que enseña esta pantalla (referencia: «cobros
// confirmados» en la bandeja de Movimientos.png). Las respuestas son los mismos botones de siempre: esperados-ui.js
// los atiende por delegación en todo el documento y, al contestar, repinta esta pantalla (renderDecisionInboxCard).
// Hoy estuvo congelado hasta el 25/10/2026 (BACKLOG_DEFINITIVO.md §4): el cambio se publica antes, pero solo se activa
// ese día. Antes, las preguntas siguen en la bandeja de Hoy como siempre. Pasado el 25/10 esta puerta ya no hace nada.
const MOV_V2_ESPERADOS_DESDE = "2026-10-25";

function movV2EsperadosAqui() {
  return movV2Active() && isoLocalDate(new Date()) >= MOV_V2_ESPERADOS_DESDE;
}

function movV2Esperados() {
  return movV2EsperadosAqui() && typeof expectedMovementInboxItems === "function" ? expectedMovementInboxItems() : [];
}

globalThis.movV2EsperadosAqui = movV2EsperadosAqui;

function movV2EsperadoHtml(item) {
  const income = item.source === "Cobro esperado";
  const icon = income ? '<path d="M12 19V5M6 11l6-6 6 6"></path>' : '<path d="M12 5v14M6 13l6 6 6-6"></path>';
  const actions = item.html || `<button type="button" class="e19-btn e19-btn-secondary" data-mov-v2-nav="${escapeHtml(item.target || "registrar")}">Revisar</button>`;
  return `<li class="mov-v2-card mov-v2-esperado">
    <span class="mov-v2-av ${income ? "is-pos" : "is-warn"}" aria-hidden="true">${movV2Icon(icon)}</span>
    <div class="mov-v2-main"><strong>${escapeHtml(item.title)}</strong><span class="mov-v2-meta">${escapeHtml(item.text)}</span>
      <div class="mov-v2-esperado-acciones">${actions}</div></div>
  </li>`;
}

function movV2EsperadosList(esperados) {
  return esperados.length
    ? `<ul class="mov-v2-esperados" aria-label="Cobros y cargos por confirmar">${esperados.map(movV2EsperadoHtml).join("")}</ul>`
    : "";
}

function movV2BandejaHead(count, grupos = 0, traspasos = 0, esperados = 0) {
  if (count && document.documentElement.dataset.tabler === "1") {
    const partes = [
      grupos ? `<li>1 bloque de clasificación con ${grupos === 1 ? "un concepto" : `${grupos} conceptos`} sin partida</li>` : "",
      traspasos ? `<li>${traspasos === 1 ? "1 posible traspaso" : `${traspasos} posibles traspasos`}</li>` : "",
      esperados ? `<li>${esperados === 1 ? "1 cobro o cargo por confirmar" : `${esperados} cobros o cargos por confirmar`}</li>` : "",
    ];
    return `<div class="mov-v2-section-head"><h3>Bandeja</h3>
      <details class="mov-asuntos"><summary>${count === 1 ? "1 asunto" : `${count} asuntos`}</summary><ul>${partes.join("")}</ul></details>
    </div>`;
  }
  return `<div class="mov-v2-section-head"><h3>Bandeja</h3><span>${count ? `${count} ${count === 1 ? "cosa" : "cosas"}` : "nada pendiente"}</span></div>`;
}

// DEC-18 (18/11/2026): la meta de D-N11 (95 % del gasto importado con partida antes del 1/12) a la vista en la bandeja, con la
// misma cifra que Funciones en prueba y el medidor (clasV2Meta, views/clasificar-v2.js): cuánto falta y cuántos de los
// conceptos que más suman bastan. Barra fina, azul hasta la meta y tinta al llegar; sin rojo. Sin gasto importado, nada.
function movV2MetaHtml() {
  const meta = typeof clasV2Meta === "function" ? clasV2Meta() : null;
  if (!meta) return "";
  const hecho = meta.pct >= meta.objetivo;
  const bastan = meta.grupos === 1 ? "basta el concepto que más suma" : `bastan los ${meta.grupos} conceptos que más suman`;
  const texto = hecho
    ? `Gasto con partida (últimos 90 días): ${meta.pct} % · objetivo del ${meta.objetivo} % cumplido`
    : `Gasto con partida (últimos 90 días): ${meta.pct} % · objetivo ${meta.objetivo} % · faltan ${money(meta.falta)}${meta.grupos ? `; ${bastan}` : ""}`;
  return `<div class="mov-v2-meta-partida${hecho ? " is-hecho" : ""}">
    <p class="mov-v2-meta">${escapeHtml(texto)}</p>
    <div class="mov-v2-meta-barra" role="progressbar" aria-label="Gasto con partida, últimos 90 días" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${meta.pct}">
      <span style="width:${Math.min(100, Math.max(0, meta.pct))}%"></span><i style="left:${meta.objetivo}%" aria-hidden="true"></i>
    </div>
  </div>`;
}

// Bandeja: lo que pide algo. Los movimientos sin partida (agrupados por concepto, que es la unidad de las reglas: dar
// partida a uno se la da a los demás con el mismo concepto) y los cobros y cargos esperados por confirmar. Las
// anomalías del extracto (WP-36) son su propia tarjeta, justo debajo. La tarjeta abre Clasificar por lotes (A5,
// views/clasificar-v2.js); el filtro «Sin partida» sigue en la lista.
function movV2Bandeja(all, esperados = []) {
  const sinPartida = all.filter((item) => Number(item.row.amount) && !item.partida);
  const groupKey = typeof movementMappingGroupKey === "function" ? movementMappingGroupKey : movementMappingKey; // sin el mes, como Clasificar
  const grupos = new Set(sinPartida.map((item) => groupKey(item.row))).size;
  const traspasos = movV2Traspasos();
  const head = movV2BandejaHead((grupos ? 1 : 0) + esperados.length + traspasos.length, grupos, traspasos.length, esperados.length);
  const body = grupos
    ? `<button type="button" class="mov-v2-card mov-v2-fila-bandeja" data-mov-v2-clasificar>
        <span class="mov-v2-av is-warn" aria-hidden="true">${grupos}</span>
        <span class="mov-v2-main"><strong>${grupos === 1 ? "Un concepto sin partida" : `${grupos} conceptos sin partida`}</strong>
          <span class="mov-v2-meta">${sinPartida.length} ${sinPartida.length === 1 ? "movimiento" : "movimientos"} · clasifícalos por grupos, de 5 en 5, con propuesta y deshacer</span></span>
        <span aria-hidden="true">›</span>
      </button>`
    : `<p class="mov-v2-card mov-v2-vacio-linea">Todos los movimientos tienen partida.</p>`;
  return `<section class="mov-v2-bandeja" aria-label="Bandeja">${head}${body}${movV2MetaHtml()}${movV2TraspasosHtml(traspasos)}${typeof adelantosBandejaHtml === "function" ? adelantosBandejaHtml() : ""}${movV2EsperadosList(esperados)}${movV2RecibosHtml()}${movV2ReglasHtml()}</section>`;
}

// Rediseño B5: la puerta del Repaso semanal (views/repaso-v2.js). No es algo pendiente, así que va aparte de la bandeja,
// con lo que costó el último.
function movV2Repaso() {
  if (typeof globalThis.repasoV2Open !== "function") return "";
  const resumen = globalThis.FinanceRepaso?.resumen?.();
  const ultimo = resumen?.ultimo;
  const dias = ultimo ? Math.round((new Date(`${isoLocalDate(new Date())}T12:00:00`) - new Date(`${ultimo.date}T12:00:00`)) / 86400000) : null;
  const meta = ultimo
    ? `El último, ${dias <= 0 ? "hoy" : dias === 1 ? "ayer" : `hace ${dias} días`}, en ${Math.max(1, Math.round(ultimo.seconds / 60))} min`
    : "Saldos, extracto, lo que vino y la bandeja, en orden";
  return `<button type="button" class="mov-v2-card mov-v2-fila-bandeja mov-v2-repaso" data-mov-v2-repaso>
    <span class="mov-v2-av" aria-hidden="true">${movV2Icon('<circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path>')}</span>
    <span class="mov-v2-main"><strong>Repaso semanal · unos 5 min</strong><span class="mov-v2-meta">${escapeHtml(meta)}</span></span>
    <span aria-hidden="true">›</span>
  </button>`;
}

// Sin movimientos también se puede contestar si ha llegado un cobro (registra el real): la bandeja sale solo con eso.
function movV2BandejaSoloEsperados(esperados) {
  return esperados.length ? `<section class="mov-v2-bandeja" aria-label="Bandeja">${movV2BandejaHead(esperados.length, 0, 0, esperados.length)}${movV2EsperadosList(esperados)}</section>` : "";
}

function movV2Chips(all) {
  const accounts = [...new Set(all.map((item) => item.account).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const chips = [["todas", accounts.length > 1 ? "Todas las cuentas" : "Todas"], ...accounts.map((account) => [account, account]), ["sin-partida", "Sin partida"]];
  return `<div class="mov-v2-chips" role="group" aria-label="Filtrar movimientos">${chips
    .map(([id, label]) => `<button type="button" class="mov-v2-chip${movV2Filter === id ? " is-active" : ""}" data-mov-v2-filtro="${escapeHtml(id)}" aria-pressed="${movV2Filter === id}">${escapeHtml(label)}</button>`)
    .join("")}</div>`;
}

function movV2Tag(partida) {
  return partida ? `<span class="mov-v2-tag">${escapeHtml(partida)}</span>` : `<span class="mov-v2-tag is-missing">¿partida?</span>`;
}

// N20 (29/11/2026, D-N66) · el nombre limpio del comercio: «COMPRA TARJ. MERCADONA 1234 08/11» se lee «Mercadona» en la lista. Se MUESTRA, no
// se reescribe: el dato del banco no se toca (la huella de importación y los emparejados dependen de él), sigue en la ficha y, al pasar por
// encima, en el título del nombre. Mismo criterio que el diccionario de Clasificar (N5): solo gastos, y no un Bizum o una transferencia, que pueden ser a una persona
// que se llama como un comercio (un recibo domiciliado sí: es siempre de una entidad, N27-C). La búsqueda encuentra por los dos nombres.
const movV2NombresCache = new Map();

function movV2NombreLimpio(row) {
  // 3/12/2026: el nombre que el hogar le puso (ficha › «Mi nombre para este movimiento») manda sobre el del diccionario y vale para ingresos.
  const propio = typeof globalThis.fichaMovNombrePropio === "function" ? globalThis.fichaMovNombrePropio(row) : "";
  if (propio) return propio;
  const comercios = globalThis.FinanceCanonicalComercios;
  if (!comercios?.identificar || !row || !(Number(row.amount) < 0)) return "";
  const texto = `${row.movement || ""} ${row.details || ""}`.trim();
  if (movV2NombresCache.has(texto)) return movV2NombresCache.get(texto);
  let nombre = "";
  try {
    // N27-C (30/11/2026, el hogar: «sí a C»): un «RECIBO IBERDROLA…» es una domiciliación de una entidad y sí lleva nombre; Bizum y
    // transferencias no (pueden ser a una persona que se llama como un comercio).
    const tipo = globalThis.FinanceCanonicalPatternRules?.typeOf?.(row);
    if (!tipo || tipo === "recibo") nombre = (comercios.identificar(row.movement) || comercios.identificar(texto))?.nombre || "";
  } catch {
    nombre = "";
  }
  if (movV2NombresCache.size > 5000) movV2NombresCache.clear();
  movV2NombresCache.set(texto, nombre);
  return nombre;
}

function movV2Row(item, index) {
  const { row, account, partida } = item;
  const amount = Number(row.amount || 0);
  const banco = String(row.movement || row.details || "Movimiento");
  const limpio = movV2NombreLimpio(row);
  const concept = limpio || banco;
  const distinto = Boolean(limpio) && normalizedText(limpio) !== normalizedText(banco);
  const cuenta = document.documentElement.dataset.tabler === "1" && account ? `, ${account}` : "";
  const initial = partida ? concept.trim().charAt(0).toUpperCase() || "·" : "?";
  return `<li><button type="button" class="mov-v2-fila" data-mov-v2-index="${index}" aria-label="${escapeHtml(`${concept}${distinto ? ` (en el banco: ${banco})` : ""}, ${movV2Amount(amount)}, ${movV2Date(row.date, { day: "numeric", month: "long" })}${partida ? `, ${partida}` : ", sin partida"}${cuenta}. Abrir el detalle`)}">
    <span class="mov-v2-fecha">${escapeHtml(movV2Date(row.date, { day: "numeric", month: "short" }))}</span>
    <span class="mov-v2-av${amount > 0 ? " is-pos" : ""}" aria-hidden="true">${escapeHtml(initial)}</span>
    <span class="mov-v2-main"><strong${distinto ? ` title="${escapeHtml(`En el banco: ${banco}`)}"` : ""}>${escapeHtml(concept)}</strong><span class="mov-v2-solo-movil">${movV2Tag(partida)}</span></span>
    <span class="mov-v2-cuenta">${escapeHtml(account || "—")}</span>
    <span class="mov-v2-partida">${movV2Tag(partida)}</span>
    <span class="mov-v2-importe${amount > 0 ? " is-pos" : ""}">${escapeHtml(movV2Amount(amount))}</span>
  </button></li>`;
}

function movV2List(filtered) {
  movV2Shown = filtered.slice(0, movV2Limit).map((item) => item.row);
  if (!filtered.length) return `<p class="mov-v2-card mov-v2-vacio-linea">Ningún movimiento con este filtro.</p>`;
  const groups = [];
  filtered.slice(0, movV2Limit).forEach((item, index) => {
    const last = groups.at(-1);
    if (last?.date === item.row.date) last.items.push([item, index]);
    else groups.push({ date: item.row.date, items: [[item, index]] });
  });
  const more = filtered.length > movV2Limit
    ? `<button type="button" class="e19-btn e19-btn-secondary mov-v2-mas" data-mov-v2-mas>Ver ${Math.min(MOV_V2_PAGE, filtered.length - movV2Limit)} más (quedan ${filtered.length - movV2Limit})</button>`
    : "";
  return `<p class="e19-kpi-note mov-v2-pista">Toca un movimiento para cambiarle la partida (o el nombre de la partida).</p>
  <div class="mov-v2-tabla">
    <div class="mov-v2-cabecera mov-v2-solo-ancho" aria-hidden="true"><span>Fecha</span><span>Concepto</span><span>Cuenta</span><span>Partida</span><span>Importe</span></div>
    ${groups.map((group) => `<p class="mov-v2-dia">${escapeHtml(movV2DayLabel(group.date))}</p><ul class="mov-v2-grupo">${group.items.map(([item, index]) => movV2Row(item, index)).join("")}</ul>`).join("")}
  </div>${more}`;
}

function movV2CloseTitle() {
  const info = typeof closeTargetInfo === "function" ? closeTargetInfo() : null;
  const key = info?.monthKey || isoLocalDate(new Date()).slice(0, 7);
  return `Cierre de ${movV2Date(`${key}-15`, { month: "long" })}`;
}

function movV2Cierre() {
  const info = typeof closeTargetInfo === "function" ? closeTargetInfo() : null;
  const current = isoLocalDate(new Date()).slice(0, 7);
  const key = info?.monthKey || current;
  const next = new Date(`${current}-15T12:00:00`);
  next.setMonth(next.getMonth() + 1);
  const meta = key < current ? "Ya se puede cerrar: saldos, movimientos y firma" : `Se abre el 1 de ${movV2Date(isoLocalDate(next), { month: "long" })}`;
  return `<button type="button" class="mov-v2-card mov-v2-fila-bandeja mov-v2-solo-movil" data-mov-v2-nav="cierre">
    <span class="mov-v2-av" aria-hidden="true">${movV2Icon('<path d="M4 6.5h16v14H4zM4 10.5h16M8 3.5v5M16 3.5v5"></path>')}</span>
    <span class="mov-v2-main"><strong>${escapeHtml(movV2CloseTitle())}</strong><span class="mov-v2-meta">${escapeHtml(meta)}</span></span>
    <span aria-hidden="true">›</span>
  </button>`;
}

function movV2DetailButton() {
  const open = qs("movements")?.classList.contains(MOV_V2_DETAIL_CLASS);
  return `<button type="button" class="e19-btn e19-btn-secondary mov-v2-detalle-btn" data-mov-v2-detail aria-expanded="${Boolean(open)}">${open ? "Ocultar el detalle" : "Ver todo el detalle"}</button>`;
}

function movV2Empty() {
  return `<div class="mov-v2-card mov-v2-vacio">
    <span class="mov-v2-av" aria-hidden="true">${movV2Icon('<path d="M4 13.5V19h16v-5.5"></path><path d="M12 15V4M8 8l4-4 4 4"></path>')}</span>
    <h3>Todavía no hay movimientos</h3>
    <p class="mov-v2-meta">Importa el extracto de tu banco (CSV o Excel) y aquí verás qué ha pasado cada día, con su partida. Sin movimientos, el cierre de mes y la previsión trabajan a ciegas.</p>
    <button type="button" class="e19-btn e19-btn-primary" data-mov-v2-nav="datos-importar">Importar extracto</button>
  </div>`;
}

function movV2Pending() {
  const compartir = globalThis.FinanceBuzon?.disponible?.() ? "" : "el extracto por Compartir, ";
  return `<p class="mov-v2-pending"><span class="mov-v2-dot" aria-hidden="true"></span>Aún no llegan solos: ${compartir ? `el extracto por Compartir y ` : ""}los cobros que el extracto confirma.</p>`;
}

// XDA-02 · PR-2: los extractos que han llegado por el Atajo y esperan a importarse (buzon-extractos.js). Arriba del todo,
// porque es lo más fresco que tiene la pantalla; sin nada en el buzón, no ocupa sitio.
function movV2Buzon() {
  const buzon = globalThis.FinanceBuzon;
  return `${buzon?.htmlAviso?.() || ""}${buzon?.htmlPendientes?.() || ""}`;
}

function movV2OpenDetail(index) {
  const row = movV2Shown[Number(index)];
  if (row && typeof openMovementDetailRow === "function") openMovementDetailRow(row);
}

function movV2Navigate(target) {
  if (!document.getElementById(target)?.classList.contains("view-section")) return;
  history.pushState(null, "", `#${target}`);
  setActiveView(target);
}

function movV2BindOnce(root) {
  if (root.dataset.bound) return;
  root.dataset.bound = "1";
  root.addEventListener("click", (event) => {
    // XGO-02: abrir, filtrar, clasificar o ir a otra pantalla es usarla; «Ver todo el detalle» es apartarse de ella.
    if (event.target.closest("[data-mov-v2-nav], [data-mov-v2-clasificar], [data-mov-v2-repaso], [data-mov-v2-filtro], [data-mov-v2-index], [data-home-expected]")) globalThis.FinanceMedidor?.anotar("movimientos-v2", "accion");
    else if (event.target.closest("[data-mov-v2-detail]") && !qs("movements")?.classList.contains(MOV_V2_DETAIL_CLASS)) globalThis.FinanceMedidor?.anotar("movimientos-v2", "descarte");
    const piloto = document.documentElement.dataset.tabler === "1";
    const salto = event.target.closest("[data-mov-ir]")?.dataset.movIr;
    if (piloto && salto) {
      const section = qs("movements");
      if (salto === "detalle" && !section.classList.contains(MOV_V2_DETAIL_CLASS)) {
        // Mismo botón y registro de uso que al final de la lista.
        section.querySelector("[data-mov-v2-detail]").click();
        return;
      }
      const destino = { bandeja: ".mov-v2-bandeja h3", lista: ".mov-lista-titulo", detalle: ".movement-detail-title h2" };
      return movV2Enfocar(section.querySelector(destino[salto]));
    }
    const nav = event.target.closest("[data-mov-v2-nav]");
    // XDA-02 · PR-1: «Importar» abre ya el selector de archivos (views/importar-v2.js).
    if (nav?.dataset.movV2Nav === "datos-importar" && typeof globalThis.importarV2Elegir === "function") return globalThis.importarV2Elegir();
    if (nav) return movV2Navigate(nav.dataset.movV2Nav);
    const repaso = event.target.closest("[data-mov-v2-repaso]");
    if (repaso) return globalThis.repasoV2Open?.(repaso); // rediseño B5, views/repaso-v2.js
    const reglaQuitar = event.target.closest("[data-mov-v2-regla-quitar]");
    if (reglaQuitar) return movV2ReglaQuitar(reglaQuitar.dataset.movV2ReglaQuitar);
    const traspasoSi = event.target.closest("[data-mov-v2-traspaso-si]");
    if (traspasoSi) return movV2TraspasoSi(traspasoSi.dataset.movV2TraspasoSi);
    const traspasoNo = event.target.closest("[data-mov-v2-traspaso-no]");
    if (traspasoNo) return movV2TraspasoNo(traspasoNo.dataset.movV2TraspasoNo);
    const clasificar = event.target.closest("[data-mov-v2-clasificar]");
    if (clasificar) return globalThis.clasificarV2Open?.(clasificar); // rediseño A5, views/clasificar-v2.js
    const rango = event.target.closest("[data-mov-v2-rango]");
    if (rango) {
      movV2Rango = rango.dataset.movV2Rango;
      movV2Limit = MOV_V2_PAGE;
      const list = qs("movimientosV2Filas");
      if (list) list.innerHTML = movV2ListaConSuma(movV2AllRows());
      list?.querySelector(`[data-mov-v2-rango="${movV2Rango}"]`)?.focus();
      globalThis.FinanceMedidor?.anotar("movimientos-v2", "accion");
      return;
    }
    const filtro = event.target.closest("[data-mov-v2-filtro]");
    if (filtro) {
      movV2Filter = filtro.dataset.movV2Filtro;
      movV2Limit = MOV_V2_PAGE;
      movimientosV2Render();
      if (piloto) qs("movimientosV2Lista").querySelector('[data-mov-v2-filtro][aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    const fila = event.target.closest("[data-mov-v2-index]");
    if (fila) return movV2OpenDetail(fila.dataset.movV2Index);
    // N34: lo encontrado, en un evento de una vez (con la lista a la vista y sin marcar lo que ya está en otro evento).
    if (event.target.closest("[data-mov-v2-evento]")) {
      globalThis.eventosAbrirBloque?.(movV2Filtered(movV2AllRows()).map((item) => item.row));
      return;
    }
    if (event.target.closest("[data-mov-v2-mas]")) {
      const primeraNueva = movV2Limit;
      movV2Limit += MOV_V2_PAGE;
      movimientosV2Render();
      if (piloto) movV2Enfocar(qs("movimientosV2Lista").querySelector(`[data-mov-v2-index="${primeraNueva}"]`));
      return;
    }
    if (event.target.closest("[data-mov-v2-search]")) {
      if (piloto) {
        const input = qs("movV2Buscar");
        movV2SearchOpen = Boolean(movV2Search) || !movV2SearchOpen;
        input.classList.toggle("is-open", movV2SearchOpen);
        event.target.closest("[data-mov-v2-search]").setAttribute("aria-expanded", String(movV2SearchOpen));
        if (movV2SearchOpen) movV2Enfocar(input);
        return;
      }
      movV2SearchOpen = !movV2SearchOpen;
      movimientosV2Render();
      if (movV2SearchOpen) qs("movV2Buscar")?.focus();
      return;
    }
    if (event.target.closest("[data-mov-v2-detail]")) {
      const section = qs("movements");
      const open = !section.classList.contains(MOV_V2_DETAIL_CLASS);
      section.classList.toggle(MOV_V2_DETAIL_CLASS, open);
      movimientosV2Render();
      if (piloto) {
        if (open) movV2Enfocar(section.querySelector(".movement-detail-title h2"));
        else section.querySelector("[data-mov-v2-detail]")?.focus();
        return;
      }
      if (open) qs("movements")?.querySelector(".movement-detail-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
  root.addEventListener("input", (event) => {
    if (event.target.id !== "movV2Buscar") return;
    movV2Search = event.target.value;
    movV2Limit = MOV_V2_PAGE;
    const list = qs("movimientosV2Filas");
    if (list) list.innerHTML = movV2ListaConSuma(movV2AllRows());
  });
}

function movimientosV2Render() {
  const top = qs("movimientosV2");
  const bottom = qs("movimientosV2Lista");
  if (!top || !bottom) return;
  if (!movV2Active()) {
    top.hidden = bottom.hidden = true;
    top.innerHTML = bottom.innerHTML = "";
    qs("movements")?.classList.remove("mov-v2-vacia");
    return;
  }
  const all = movV2AllRows();
  const esperados = movV2Esperados();
  const piloto = document.documentElement.dataset.tabler === "1";
  if (piloto) movV2PrepararDetalle();
  // Sin movimientos, un solo bloque que lleva a Importar: la tarjeta de anomalías (que solo diría «importa el
  // extracto» otra vez) queda tras «Ver todo el detalle».
  qs("movements")?.classList.toggle("mov-v2-vacia", !all.length);
  movV2BindOnce(top);
  movV2BindOnce(bottom);
  if (!all.length) {
    movV2Shown = [];
    top.innerHTML = `${movV2Header(false, esperados.length > 0)}${movV2Buzon()}${movV2Repaso()}${movV2BandejaSoloEsperados(esperados)}${movV2Empty()}`;
    bottom.innerHTML = movV2DetailButton();
  } else {
    if (movV2Filter !== "todas" && movV2Filter !== "sin-partida" && !all.some((item) => item.account === movV2Filter)) movV2Filter = "todas";
    top.innerHTML = `${movV2Header(true)}${movV2Buzon()}${movV2Repaso()}${movV2Bandeja(all, esperados)}`;
    bottom.innerHTML = `${globalThis.FinanceCobertura?.tiraHtml?.({ titulo: true }) || ""}${movV2Pending()}
      <div class="mov-v2-filtros">
        ${piloto ? '<h3 class="mov-lista-titulo">Movimientos</h3>' : ""}
        <input type="search" id="movV2Buscar" class="mov-v2-buscar${movV2SearchOpen || movV2Search ? " is-open" : ""}" placeholder="Buscar concepto, importe o partida" aria-label="Buscar concepto, importe o partida" value="${escapeHtml(movV2Search)}" />
        ${movV2Chips(all)}
      </div>
      <div id="movimientosV2Filas">${movV2ListaConSuma(all)}</div>
      ${movV2Cierre()}
      ${movV2DetailButton()}`;
  }
  top.hidden = bottom.hidden = false;
  if (qs("movements")?.hidden === false) globalThis.FinanceMedidor?.anotar("movimientos-v2", "vista"); // XGO-02
}

globalThis.movimientosV2Render = movimientosV2Render;

// N44 (1/12/2026) · el lanzador «Buscar o abrir» responde también a un concepto. Si lo escrito no encaja con ninguna tarea («mercadona», «luz»,
// «dentista»), en vez de «No encuentro esa tarea» dice cuánto suman los últimos 12 meses de movimientos con ese concepto (el cálculo de N11, el mismo
// `movV2Suma`: los traspasos entre vuestras cuentas no cuentan) y ofrece abrirlos en Movimientos con la búsqueda ya puesta. Solo lee; no cambia datos.
// Devuelve "" si no hay nada que decir (el lanzador conserva entonces su mensaje de siempre).
function movV2LanzadorHtml(query, hoy = isoLocalDate(new Date())) {
  const termino = normalizedText(query).trim();
  if (termino.length < 3 || !(baseData?.transactions || []).length) return "";
  const desde = `${movV2MesMas(hoy.slice(0, 7), -11)}-01`;
  const items = movV2AllRows().filter((item) => String(item.row.date).slice(0, 10) >= desde
    && normalizedText(`${item.row.movement} ${item.row.details} ${movV2NombreLimpio(item.row)} ${item.partida || ""}`).includes(termino));
  const nombre = escapeHtml(String(query).trim());
  if (!items.length) return `<p>No encuentro esa tarea ni ningún movimiento de los últimos 12 meses con «${nombre}».</p>`;
  const s = movV2Suma(items, hoy);
  if (!s.n) return `<p>«${nombre}» solo aparece en traspasos entre vuestras cuentas, que no suman.</p>`;
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  return `<div class="e17-launcher-answer" data-e17-concepto-respuesta>
    <strong>${escapeHtml(movV2Amount(s.total))} en los últimos 12 meses con «${nombre}»</strong>
    <p>${plural(s.n, "movimiento", "movimientos")} · ${escapeHtml(movV2Amount(s.mediaMes))} de media al mes${s.traspasos ? ` · ${plural(s.traspasos, "traspaso", "traspasos")} entre vuestras cuentas no suman` : ""}.</p>
    <button type="button" class="e19-btn e19-btn-secondary" data-e17-target="movements" data-e17-concepto="${nombre}">Ver los ${s.n} en Movimientos</button>
  </div>`;
}

// Antes de que el lanzador navegue (este oyente va en fase de captura), deja puesta la búsqueda: en Movimientos v2 el estado de la lista; en el clásico, su caja.
function movV2LanzadorEnlazar() {
  if (globalThis.__movV2LanzadorEnlazado || typeof document?.addEventListener !== "function") return;
  globalThis.__movV2LanzadorEnlazado = true;
  document.addEventListener("click", (event) => {
    const boton = event.target?.closest?.("[data-e17-concepto]");
    if (!boton) return;
    const termino = String(boton.dataset.e17Concepto || "");
    movV2Search = termino;
    movV2SearchOpen = true;
    movV2Rango = "12m";
    movV2Filter = "todas";
    movV2Limit = MOV_V2_PAGE;
    globalThis.FinanceMedidor?.anotar("lanzador-concepto", "accion");
    globalThis.setTimeout(() => {
      const clasica = document.getElementById("movementSearch");
      if (clasica && document.documentElement.dataset.tema !== "v2") {
        clasica.value = termino;
        clasica.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }, 0);
  }, true);
}
if (typeof document?.addEventListener === "function") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", movV2LanzadorEnlazar);
  else movV2LanzadorEnlazar();
}

