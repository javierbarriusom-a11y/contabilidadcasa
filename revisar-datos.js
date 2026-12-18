/**
 * revisar-datos.js
 *
 * N171 (16/12/2026; N110 recortada; solo con ?v3=1, D-N87): «Revisar mis datos». Las incoherencias aparecían por sorpresa en otra pantalla
 * (una cuota que el plan no paga, un movimiento con fecha de mañana). Un botón en Ajustes › Datos recorre unas pocas comprobaciones y dice,
 * por gravedad, qué hay que mirar y a qué pantalla ir. SOLO LEE: no corrige nada, no guarda nada, no escribe en ningún almacén.
 *
 * Trece comprobaciones, todas sobre datos que la app ya tiene (sin cálculo nuevo):
 *  1. fecha de movimiento no válida · 2. movimiento con fecha posterior a hoy · 3. movimiento sin importe numérico ·
 *  4. último extracto atrasado (más de 45 días) · 5. cuotas de contratos que el plan no paga como el contrato (modelo de Deuda ya existente) ·
 *  6. partidas de financiación del plan sin contrato · 7. (N174) traspasos entre cuentas propias marcados a los que les falta su otra mitad · 8. (N173) reglas por palabras que empatan en concreción y mandan el mismo movimiento a partidas distintas ·
 *  9. (N175) saldo declarado que no cuadra con el último saldo del extracto (el cálculo de Cierre, `cierreAccountReconciliation`) · 11. (N181) una cuenta que dejó de traer movimientos mientras las demás siguen al día · 13. (N183) partidas del plan repetidas (mismo bloque, nombre e importe, dos veces en el mismo mes) · 12. (N182) contratos de deuda incoherentes (duplicados, activos sin cuota, suspendidos con cuota: `validateContracts`, que hasta ahora ninguna pantalla enseñaba) · 10. saltos en la cadena de saldos del extracto (el recuento del libro).
 * Las comprobaciones 9 y 10 NO calculan nada nuevo: leen el último libro calculado (`canonicalLedgerSnapshot`, sin recalcularlo, porque recalcular escribe) y lo enseñan aquí.
 * Lo que NO hace (a propósito): no detecta «el mismo movimiento dos veces» (el importador ya descarta duplicados por identidad); no avisa de reglas
 * donde una es más concreta que otra («amazon» y «amazon prime»: manda la concreta, por diseño; cada regla ya enseña sus choques en Clasificar, N101);
 * no retira los avisos de cada pantalla (aún no se ha medido si sobran).
 *
 * Contrato de DOM (para quien rediseñe la pantalla): #revisarDatosCard, [data-revisar-datos="ir"], [data-revisar-datos-ir="<hash>"],
 * [data-revisar-hallazgo="<id>"]. Las clases son las de siempre (e19-card, e19-btn, e19-kpi-note, e19-badge).
 */
(function exposeRevisarDatos(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceRevisarDatos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createRevisarDatos(root) {
  "use strict";

  const DIAS_ATRASO = 45;
  const GRAVEDADES = Object.freeze([
    { id: "cambia-cifras", titulo: "Cambia cifras", tono: "e19-badge-danger" },
    { id: "ordena", titulo: "Ordena", tono: "e19-badge-warning" },
    { id: "aviso", titulo: "Solo aviso", tono: "e19-badge-neutral" },
  ]);
  const TOTAL_COMPROBACIONES = 13;
  const DIAS_TRASPASO = 2; // los mismos que canonical-internal-transfers.js (DAYS); si el motor está cargado, manda él

  const ISO = /^\d{4}-\d{2}-\d{2}/;
  const diaValido = (texto) => {
    if (typeof texto !== "string" || !ISO.test(texto)) return null;
    const iso = texto.slice(0, 10);
    const t = Date.parse(`${iso}T00:00:00Z`);
    return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === iso ? iso : null;
  };
  const dias = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86400000;

  function cuotasFlojas(cuotas) {
    const items = Array.isArray(cuotas?.items) ? cuotas.items : [];
    return items.filter((item) => item && ["fuera-del-plan", "suspendido-en-plan", "importe-distinto"].includes(item.status));
  }

  const cuenta = (fila) => String(fila.accountId || fila.account || "");

  /**
   * N174 · un traspaso entre cuentas propias marcado por el hogar (no la devolución de un adelanto, que `traspaso` excluye) no es gasto ni ingreso;
   * si no hay otro marcado con el mismo importe y signo contrario, en otra cuenta y a ±días, o falta la otra mitad (otro extracto) o está mal
   * marcado. Cada movimiento se empareja una sola vez. Con la cuenta desconocida no se descarta el emparejamiento (menos falsos positivos).
   * @param {any[]} filas  movimientos con `traspaso: true` los marcados
   * @param {number} ventana  días de diferencia admitidos entre las dos mitades
   */
  function traspasosSinPareja(filas, ventana) {
    const marcados = filas.map((fila, i) => ({ fila, i, importe: Number(fila.amount), dia: diaValido(fila.date) })).filter((m) => m.fila.traspaso === true && Number.isFinite(m.importe) && m.importe !== 0 && m.dia);
    const usados = new Set();
    const sin = [];
    marcados.forEach((m) => {
      if (usados.has(m.i)) return;
      const par = marcados.find((o) => o.i !== m.i && !usados.has(o.i) && Math.sign(o.importe) === -Math.sign(m.importe) && Math.abs(Math.abs(o.importe) - Math.abs(m.importe)) < 0.005
        && Math.abs(dias(o.dia) - dias(m.dia)) <= ventana && (!cuenta(o.fila) || !cuenta(m.fila) || cuenta(o.fila) !== cuenta(m.fila)));
      if (par) { usados.add(m.i); usados.add(par.i); } else sin.push(m.fila);
    });
    return sin;
  }

  /**
   * N181 · el «extracto atrasado» (comprobación 4) mira el último movimiento de TODAS las cuentas: con una cuenta al día, otra que dejó de
   * llegar (la tarjeta, el extracto que no se cargó) queda tapada. Aquí se mira cuenta por cuenta, y solo cuando la comprobación 4 NO salta
   * (si todo está atrasado, ya lo dice ella). Para no avisar de una cuenta que se cerró o que nunca se mueve, hace falta que la cuenta
   * estuviera VIVA: ≥ 6 movimientos y movimientos en ≥ 3 meses distintos de los 6 que preceden a su último movimiento.
   * @returns {Array<{ cuenta: string, ultimo: string, hace: number }>} las más atrasadas primero
   */
  function cuentasSinExtracto(filas, hoy, atraso = DIAS_ATRASO) {
    if (!hoy) return [];
    const porCuenta = new Map();
    filas.forEach((fila) => {
      const id = cuenta(fila);
      const dia = diaValido(fila.date);
      if (!id || !dia) return;
      if (!porCuenta.has(id)) porCuenta.set(id, []);
      porCuenta.get(id).push(dia);
    });
    const ultimoGlobal = [...porCuenta.values()].flat().sort().pop();
    if (!ultimoGlobal || dias(hoy) - dias(ultimoGlobal) > atraso) return [];
    const salida = [];
    porCuenta.forEach((fechas, id) => {
      if (fechas.length < 6) return;
      const ultimo = fechas.reduce((a, b) => (a > b ? a : b));
      const hace = Math.round(dias(hoy) - dias(ultimo));
      if (hace <= atraso) return;
      const desde = dias(ultimo) - 183;
      const meses = new Set(fechas.filter((f) => dias(f) >= desde).map((f) => f.slice(0, 7)));
      if (meses.size >= 3) salida.push({ cuenta: id, ultimo, hace });
    });
    return salida.sort((a, b) => b.hace - a.hace);
  }

  /**
   * N183 · una partida del plan puesta dos veces en el mismo mes (el mismo bloque, el mismo nombre y el mismo importe) suma el gasto, o el
   * ingreso, dos veces en la previsión: pasa al añadir con «+ Partida» una que ya venía de la hoja, o al repetir un alta. Solo se avisa de la
   * repetición EXACTA (nombre e importe): dos partidas con el mismo nombre e importes distintos pueden ser legítimas.
   * @param {Array<{ mes: string, tipo: string, bloque: string, nombre: string, importe: number }>} partidas las del plan, mes a mes
   * @returns {Array<{ nombre: string, bloque: string, importe: number, meses: string[] }>} una entrada por partida repetida, con los meses afectados
   */
  function partidasRepetidas(partidas) {
    const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    const porMes = new Map();
    (Array.isArray(partidas) ? partidas : []).forEach((p) => {
      const importe = Math.round(Number(p?.importe) * 100) / 100;
      if (!p || !p.mes || !Number.isFinite(importe) || importe <= 0 || !norm(p.nombre)) return;
      const clave = `${p.tipo}|${norm(p.bloque)}|${norm(p.nombre)}|${importe}`;
      const celda = `${clave}|${p.mes}`;
      const dato = porMes.get(celda) || { clave, nombre: String(p.nombre), bloque: String(p.bloque || ""), importe, mes: p.mes, n: 0 };
      dato.n += 1;
      porMes.set(celda, dato);
    });
    const grupos = new Map();
    porMes.forEach((d) => {
      if (d.n < 2) return;
      const g = grupos.get(d.clave) || { nombre: d.nombre, bloque: d.bloque, importe: d.importe, meses: [] };
      g.meses.push(d.mes);
      grupos.set(d.clave, g);
    });
    return [...grupos.values()].map((g) => ({ ...g, meses: g.meses.sort() })).sort((a, b) => b.importe - a.importe);
  }

  /**
   * N173 · dos reglas por palabras CONTRADICEN cuando encajan con el mismo movimiento, mandan a partidas distintas y **empatan** en concreción
   * (mismas palabras y las dos con importe o las dos sin él): solo decide la fecha de la última edición, y el hogar no lo sabe. No es una
   * contradicción lo contrario —«amazon» frente a «amazon prime», o con importe frente a sin él—: ahí manda la más concreta, por diseño.
   * `motor` es FinanceCanonicalPatternRules (`matches`, `best`); sin él no se comprueba nada.
   * @param {any[]} filas movimientos
   * @param {any[]} reglas salida de `motor.rulesOf(...)`
   * @returns {Array<{ a: any, b: any, n: number, ejemplos: string[] }>} una entrada por pareja de reglas
   */
  function reglasEnConflicto(filas, reglas, motor) {
    if (!motor || typeof motor.matches !== "function" || typeof motor.best !== "function" || !Array.isArray(reglas) || reglas.length < 2) return [];
    const parejas = new Map();
    filas.forEach((fila) => {
      if (!fila || !Number(fila.amount)) return;
      const encajan = reglas.filter((regla) => motor.matches(regla, fila));
      if (encajan.length < 2) return;
      const gana = motor.best(encajan, fila);
      if (!gana) return;
      encajan.forEach((rival) => {
        if (rival === gana || rival.rowKey === gana.rowKey || rival.words.length !== gana.words.length || (rival.amount !== null && rival.amount !== undefined) !== (gana.amount !== null && gana.amount !== undefined)) return;
        const clave = [gana.key, rival.key].sort().join("\n");
        const par = parejas.get(clave) || { a: gana, b: rival, n: 0, ejemplos: [] };
        par.n += 1;
        if (par.ejemplos.length < 2) par.ejemplos.push(String(fila.movement || fila.label || fila.description || "sin nombre").slice(0, 40));
        parejas.set(clave, par);
      });
    });
    return [...parejas.values()].sort((x, y) => y.n - x.n);
  }

  /**
   * @param {{ movimientos?: any[], hoy: string, cuotasPlan?: any }} entrada
   * @returns {{ hallazgos: Array<{id:string, gravedad:string, titulo:string, n:number, detalle:string, ir:string, ejemplos:string[]}>, comprobaciones: number, conAlgo: number }}
   */
  function comprobar({ movimientos = [], hoy, cuotasPlan = null, diasTraspaso = DIAS_TRASPASO, reglas = [], motorReglas = null, cuentas = null, saltosSaldo = 0, formato = null, problemasContratos = [], contratos = [], partidas = [] } = {}) {
    const hoyIso = diaValido(hoy) || "";
    const filas = Array.isArray(movimientos) ? movimientos.filter(Boolean) : [];
    const hallazgos = [];
    const etiqueta = (fila) => `${String(fila.date || "sin fecha").slice(0, 10)} · ${String(fila.movement || fila.label || fila.description || "sin nombre").slice(0, 40)}`;

    const sinFecha = filas.filter((fila) => !diaValido(fila.date));
    if (sinFecha.length) hallazgos.push({ id: "fecha-no-valida", gravedad: "cambia-cifras", titulo: "Movimientos con una fecha que no es una fecha", n: sinFecha.length, detalle: "No entran en ningún mes: la previsión y los reales no los cuentan.", ir: "movements", ejemplos: sinFecha.slice(0, 3).map(etiqueta) });

    const futuros = hoyIso ? filas.filter((fila) => { const d = diaValido(fila.date); return d && d > hoyIso; }) : [];
    if (futuros.length) hallazgos.push({ id: "fecha-futura", gravedad: "cambia-cifras", titulo: "Movimientos con fecha posterior a hoy", n: futuros.length, detalle: "Un extracto no trae movimientos de mañana: puede ser una fecha mal leída o un año equivocado.", ir: "movements", ejemplos: futuros.slice(0, 3).map(etiqueta) });

    const sinImporte = filas.filter((fila) => fila.amount === null || fila.amount === undefined || fila.amount === "" || !Number.isFinite(Number(fila.amount)));
    if (sinImporte.length) hallazgos.push({ id: "sin-importe", gravedad: "cambia-cifras", titulo: "Movimientos sin importe numérico", n: sinImporte.length, detalle: "Cuentan como 0 € en todo lo que suma.", ir: "movements", ejemplos: sinImporte.slice(0, 3).map(etiqueta) });

    const fechas = filas.map((fila) => diaValido(fila.date)).filter(Boolean).sort();
    const ultimo = fechas[fechas.length - 1];
    if (ultimo && hoyIso && dias(hoyIso) - dias(ultimo) > DIAS_ATRASO) {
      const hace = Math.round(dias(hoyIso) - dias(ultimo));
      hallazgos.push({ id: "extracto-atrasado", gravedad: "aviso", titulo: "El último extracto cargado está atrasado", n: 1, detalle: `El último movimiento es del ${ultimo} (hace ${hace} días): lo real de los meses siguientes aún no está.`, ir: "movements", ejemplos: [] });
    }
    // N182 · `validateContracts` (canonical-debt-contracts.js) ya calcula estas incoherencias, pero ninguna pantalla las enseñaba. No calcula nada nuevo.
    const nombreContrato = new Map((Array.isArray(contratos) ? contratos : []).map((c) => [String(c?.id), [c?.entity, c?.type].filter(Boolean).join(" · ") || "Contrato"]));
    const deContratos = (codigo) => (Array.isArray(problemasContratos) ? problemasContratos : []).filter((p) => p && p.code === codigo);
    const ejemplosContratos = (lista) => [...new Set(lista.map((p) => nombreContrato.get(String(p.contractId)) || "Contrato"))].slice(0, 3);
    const duplicados = deContratos("duplicate-contract");
    if (duplicados.length) hallazgos.push({ id: "contratos-duplicados", gravedad: "cambia-cifras", titulo: "Contratos repetidos (misma entidad, tipo y número)", n: duplicados.length, detalle: "Si es el mismo, su deuda y su cuota se cuentan dos veces. Si son dos distintos sin número de contrato, ponles el número para que no se confundan.", ir: "deuda-contratos", ejemplos: ejemplosContratos(duplicados) });
    const sinCuota = deContratos("active-without-scheduled-payment");
    if (sinCuota.length) hallazgos.push({ id: "contratos-activos-sin-cuota", gravedad: "cambia-cifras", titulo: "Contratos activos con deuda pendiente y sin cuota", n: sinCuota.length, detalle: "La previsión no paga nada de ellos. Si están en pausa, márcalos como suspendidos; si no, falta su cuota.", ir: "deuda-contratos", ejemplos: ejemplosContratos(sinCuota) });
    const suspendidosConCuota = deContratos("suspended-with-scheduled-payment");
    if (suspendidosConCuota.length) hallazgos.push({ id: "contratos-suspendidos-con-cuota", gravedad: "ordena", titulo: "Contratos suspendidos que aún llevan cuota", n: suspendidosConCuota.length, detalle: "Un contrato suspendido no paga: o ya se reanudó, o la cuota sobra.", ir: "deuda-contratos", ejemplos: ejemplosContratos(suspendidosConCuota) });
    const repetidas = partidasRepetidas(partidas);
    if (repetidas.length) hallazgos.push({ id: "partidas-repetidas", gravedad: "cambia-cifras", titulo: "Partidas del plan puestas dos veces en el mismo mes", n: repetidas.length, detalle: "Mismo bloque, mismo nombre y mismo importe: la previsión suma el gasto (o el ingreso) dos veces. Si son dos pagos distintos con el mismo importe, cambia el nombre de uno.", ir: "plan", ejemplos: repetidas.slice(0, 3).map((r) => `«${r.nombre}» (${formato ? formato(r.importe) : r.importe}) en ${r.bloque || "el plan"}, ${r.meses.length === 1 ? r.meses[0] : `${r.meses.length} meses desde ${r.meses[0]}`}`) });
    const sinExtracto = cuentasSinExtracto(filas, hoyIso);
    if (sinExtracto.length) hallazgos.push({ id: "cuenta-sin-extracto", gravedad: "aviso", titulo: "Una cuenta lleva semanas sin movimientos mientras las demás siguen al día", n: sinExtracto.length, detalle: "Suele ser un extracto sin cargar: lo real de esa cuenta no cuenta desde entonces. Si la cuenta se cerró o ya no se usa, no hace falta hacer nada.", ir: "movements", ejemplos: sinExtracto.slice(0, 3).map((c) => `${c.cuenta} · último movimiento el ${c.ultimo} (hace ${c.hace} días)`) });

    const flojas = cuotasFlojas(cuotasPlan);
    if (flojas.length) hallazgos.push({ id: "cuotas-fuera-del-plan", gravedad: "cambia-cifras", titulo: "Cuotas de un préstamo o crédito que el plan no tiene como el contrato", n: flojas.length, detalle: "El contrato dice que pagáis una cuota, pero en el plan mensual no está, o está con otro importe. Por eso la previsión sale de más o de menos. Qué hacer: abrid «Ir a verlo» y, en la cuota señalada, usad «Añadir al plan…» o corregid su importe.", ir: "deuda-contratos", ejemplos: flojas.slice(0, 3).map((item) => String(item.label || "Contrato")) });

    const huerfanas = Array.isArray(cuotasPlan?.orphanRows) ? cuotasPlan.orphanRows : [];
    if (huerfanas.length) hallazgos.push({ id: "partidas-sin-contrato", gravedad: "ordena", titulo: "Pagos de préstamos en el plan que no tienen contrato", n: huerfanas.length, detalle: "Hay una partida de préstamo o financiación en el plan mensual, pero no existe el contrato correspondiente en Deuda. Qué hacer: si el préstamo existe, dadlo de alta en Deuda › Contratos; si ya no existe, quitad la partida del plan.", ir: "deuda-contratos", ejemplos: huerfanas.slice(0, 3).map((fila) => String(fila.label || "Partida")) });

    const solos = traspasosSinPareja(filas, Number.isFinite(diasTraspaso) ? diasTraspaso : DIAS_TRASPASO);
    if (solos.length) hallazgos.push({ id: "traspaso-sin-pareja", gravedad: "cambia-cifras", titulo: "Traspasos entre vuestras cuentas a los que les falta la otra mitad", n: solos.length, detalle: `Un traspaso no cuenta como gasto ni como ingreso. Sin una entrada o salida del mismo importe en otra cuenta (en ±${Number.isFinite(diasTraspaso) ? diasTraspaso : DIAS_TRASPASO} días), o falta cargar un extracto o no era un traspaso.`, ir: "movements", ejemplos: solos.slice(0, 3).map(etiqueta) });

    const choques = reglasEnConflicto(filas, reglas, motorReglas);
    if (choques.length) {
      const nombre = (r) => `«${r.shown || r.words.join(" ")}» → ${r.label || r.rowKey}`;
      hallazgos.push({ id: "reglas-contradictorias", gravedad: "ordena", titulo: "Reglas por palabras que mandan el mismo movimiento a partidas distintas", n: choques.length, detalle: "Empatan en concreción: solo decide cuál se editó la última. Revisad cuál sobra o hacedla más concreta (más palabras o un importe).", ir: "movements", ejemplos: choques.slice(0, 3).map((c) => `${nombre(c.a)} frente a ${nombre(c.b)} (${c.n} ${c.n === 1 ? "movimiento" : "movimientos"})`) });
    }

    const eur = typeof formato === "function" ? formato : (n) => `${(Math.round(n * 100) / 100).toFixed(2)} €`;
    const descuadran = (Array.isArray(cuentas) ? cuentas : []).filter((c) => c && c.status === "descuadra" && Number.isFinite(c.diff));
    if (descuadran.length) hallazgos.push({ id: "saldo-declarado", gravedad: "cambia-cifras", titulo: "Saldo declarado que no cuadra con el último saldo del extracto", n: descuadran.length, detalle: "Lo que escribisteis en Registrar y lo que dice el extracto no coinciden: falta un movimiento, sobra uno o el saldo declarado está desfasado. Cierre lo cruza cuenta a cuenta.", ir: "cierre", ejemplos: descuadran.slice(0, 3).map((c) => `${c.label}: declarado ${eur(c.declared)}, extracto ${eur(c.calculated)} (diferencia ${eur(c.diff)})`) });

    const saltos = Number(saltosSaldo);
    if (Number.isFinite(saltos) && saltos > 0) hallazgos.push({ id: "saltos-de-saldo", gravedad: "ordena", titulo: "Saltos en la cadena de saldos del extracto", n: saltos, detalle: "En el extracto, el saldo que figura tras un movimiento no es el saldo anterior más ese importe: casi siempre falta algún movimiento entre los dos. Qué hacer: abrid «Ir a verlo» (Conciliación), que lista dónde ocurre, y cargad el extracto que falta. Si no sabéis cuál, dejadlo: no cambia vuestras cifras.", ir: "reconciliation", ejemplos: [] });

    const orden = Object.fromEntries(GRAVEDADES.map((g, i) => [g.id, i]));
    hallazgos.sort((a, b) => orden[a.gravedad] - orden[b.gravedad]);
    return { hallazgos, comprobaciones: TOTAL_COMPROBACIONES, conAlgo: hallazgos.length };
  }

  // ---- En la página --------------------------------------------------------------------------------------------------------------------

  function esc(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  const hoyIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  /**
   * N185 · el resumen que se puede pegar en la conversación sin datos del hogar: solo el número de comprobaciones, el id de cada aviso, su
   * gravedad y cuántos hay. Nunca los ejemplos (nombres de comercios, contratos o cuentas) ni importes. Cada línea lleva «veredicto: ?» para
   * que el hogar la complete (útil / ya lo sabía / falso positivo / no lo entiendo).
   */
  function resumenTexto(r, hoy) {
    const gravedad = new Map(GRAVEDADES.map((g) => [g.id, g.titulo]));
    const lineas = [`Revisar mis datos · ${hoy} · ${r.comprobaciones} comprobaciones · ${r.conAlgo} con algo`];
    (r.hallazgos || []).forEach((h) => lineas.push(`- ${h.id} · ${gravedad.get(h.gravedad) || h.gravedad} · n=${h.n} · veredicto: ?`));
    if (!r.conAlgo) lineas.push("Todo cuadra.");
    return lineas.join("\n");
  }

  const BOTON_COPIAR = '<p><button type="button" class="e19-btn e19-btn-secondary" data-revisar-datos="copiar">Copiar el resumen</button> <small>Solo cuentas y tipos de aviso: ningún nombre, cuenta ni importe.</small> <span data-revisar-copiado role="status"></span></p>';

  function resultadoHtml(r, hoy) {
    if (!r.conAlgo) return `<p class="e19-kpi-note" data-revisar-vacio><strong>Todo cuadra:</strong> 0 de ${r.comprobaciones} comprobaciones con algo que mirar (${esc(hoy)}).</p>${BOTON_COPIAR}`;
    const grupos = GRAVEDADES.map((g) => {
      const lista = r.hallazgos.filter((h) => h.gravedad === g.id);
      if (!lista.length) return "";
      return `<h4 class="e19-kpi-note"><span class="e19-badge ${g.tono}">${esc(g.titulo)}</span></h4><ul>${lista.map((h) => `<li data-revisar-hallazgo="${esc(h.id)}"><strong>${esc(h.titulo)}</strong> · ${h.n}<br /><span class="e19-kpi-note">${esc(h.detalle)}${h.ejemplos.length ? ` Por ejemplo: ${h.ejemplos.map(esc).join("; ")}.` : ""}</span> <button type="button" class="e19-btn e19-btn-secondary" data-revisar-datos-ir="${esc(h.ir)}">Ir a verlo</button></li>`).join("")}</ul>`;
    }).join("");
    return `<p class="e19-kpi-note"><strong>${r.conAlgo} de ${r.comprobaciones} comprobaciones con algo que mirar</strong> (${esc(hoy)}). Aquí no se cambia nada: cada aviso lleva a la pantalla donde se arregla.</p>${grupos}${BOTON_COPIAR}`;
  }

  function tarjetaHtml() {
    return `<h3 class="escenario-motor-panel-title">Revisar mis datos</h3>
      <p class="e19-kpi-note">Recorre los movimientos, los traspasos, las reglas por palabras, los saldos, el último extracto y las cuotas de los contratos y dice qué no cuadra. Solo mira: no corrige ni guarda nada.</p>
      <button type="button" class="e19-btn e19-btn-secondary" data-revisar-datos="ir">Revisar mis datos</button>
      <div id="revisarDatosResultado" role="status" aria-live="polite"></div>`;
  }

  function bandera(doc) {
    const d = doc?.documentElement?.dataset || {};
    return d.v3 === "1" && d.tema === "v2";
  }

  function entradaViva() {
    let movimientos = [];
    let cuotasPlan = null;
    try {
      movimientos = (typeof baseData !== "undefined" && baseData?.transactions) || [];
      // Solo el tipo «Transferencia interna» marcado por el hogar: `movementIsInternalTransfer` incluye también la devolución de un adelanto (N8).
      const marcado = typeof actionTypeEntryForMovement === "function" ? (fila) => actionTypeEntryForMovement(fila)?.actionType === "transferencia_interna" : () => false;
      movimientos = movimientos.map((fila) => (fila && marcado(fila) ? { ...fila, traspaso: true } : fila));
    } catch { movimientos = []; }
    try { cuotasPlan = typeof root.svdCuotasPlanModelo === "function" ? root.svdCuotasPlanModelo() : null; } catch { cuotasPlan = null; }
    let reglas = [];
    const motorReglas = root.FinanceCanonicalPatternRules || null;
    try { reglas = motorReglas && typeof movementMappings !== "undefined" ? motorReglas.rulesOf(movementMappings) : []; } catch { reglas = []; }
    // Libro ya calculado: se lee tal cual (refreshCanonicalLedger escribe en el almacenamiento; esta pantalla solo lee).
    let cuentas = null;
    let saltosSaldo = 0;
    try {
      const libro = typeof canonicalLedgerSnapshot !== "undefined" ? canonicalLedgerSnapshot : null;
      if (libro && Array.isArray(libro.entries) && typeof cierreAccountReconciliation === "function") {
        cuentas = cierreAccountReconciliation(libro.entries);
        saltosSaldo = Number(libro.quality?.balanceGapCount) || 0;
      }
    } catch { cuentas = null; saltosSaldo = 0; }
    let problemasContratos = [];
    let contratos = [];
    try {
      const paquete = typeof debtContractBundle === "function" ? debtContractBundle() : null;
      problemasContratos = paquete?.quality?.issues || [];
      contratos = paquete?.contracts || [];
    } catch { problemasContratos = []; contratos = []; }
    // Las partidas del plan de los próximos meses abiertos (las de la hoja y las propias; sin los gastos personales, que no se repiten por nombre).
    const partidas = [];
    try {
      if (typeof forecastMonths === "function" && typeof planningSectionsForMonth === "function") {
        forecastMonths().slice(0, 12).forEach((mes) => ["expense", "income"].forEach((tipo) => {
          planningSectionsForMonth(tipo, mes).forEach((seccion) => {
            const filasSeccion = [...(seccion.sourceRows || []).filter((fila) => !isPlanningRowDeleted(fila, mes, seccion.name)), ...customRowsForSection(tipo, seccion.name, mes)];
            filasSeccion.forEach((fila) => partidas.push({ mes: mes.key, tipo, bloque: seccion.name, nombre: displayLabelForRow(fila), importe: plannedValueForRowRaw(fila, mes) }));
          });
        }));
      }
    } catch { partidas.length = 0; }
    return { movimientos, hoy: hoyIso(), cuotasPlan, cuentas, saltosSaldo, problemasContratos, contratos, partidas, formato: typeof root.money === "function" ? (n) => root.money(n, true) : null, reglas, motorReglas, diasTraspaso: root.FinanceCanonicalInternalTransfers?.DAYS };
  }

  function colocar(doc) {
    const grupo = doc.getElementById("ajustes-datos");
    if (!grupo || doc.getElementById("revisarDatosCard")) return;
    const tarjeta = doc.createElement("article");
    tarjeta.id = "revisarDatosCard";
    tarjeta.className = "e19-card revisar-datos-card";
    tarjeta.innerHTML = tarjetaHtml();
    const titulo = grupo.querySelector("h2, h3");
    if (titulo) titulo.after(tarjeta);
    else grupo.prepend(tarjeta);
  }

  // N185 · copia el resumen (solo recuentos) al portapapeles; si el navegador no deja, lo enseña en un cuadro para copiarlo a mano.
  async function copiarResumen(doc) {
    const texto = doc.__revisarUltimo || "";
    const aviso = doc.querySelector("[data-revisar-copiado]");
    if (!texto || !aviso) return;
    try {
      await root.navigator.clipboard.writeText(texto);
      aviso.textContent = "Copiado. Pégalo en la conversación y cambia cada «?» por tu veredicto.";
    } catch {
      aviso.textContent = "No se ha podido copiar solo: selecciona este texto y cópialo.";
      if (!doc.querySelector("[data-revisar-resumen]")) {
        const area = doc.createElement("textarea");
        area.readOnly = true; area.rows = 6; area.value = texto; area.setAttribute("data-revisar-resumen", "");
        area.setAttribute("aria-label", "Resumen para copiar");
        aviso.after(area);
      }
    }
  }

  function iniciar(doc) {
    if (!doc || doc.__revisarDatos || !bandera(doc)) return;
    doc.__revisarDatos = true;
    const listo = () => {
      colocar(doc);
      doc.addEventListener("click", (event) => {
        const ir = event.target?.closest?.("[data-revisar-datos-ir]");
        if (ir) {
          root.location.hash = ir.dataset.revisarDatosIr;
          return;
        }
        if (event.target?.closest?.('[data-revisar-datos="copiar"]')) { copiarResumen(doc); return; }
        if (!event.target?.closest?.('[data-revisar-datos="ir"]')) return;
        const entrada = entradaViva();
        const caja = doc.getElementById("revisarDatosResultado");
        const resultado = comprobar(entrada);
        doc.__revisarUltimo = resumenTexto(resultado, entrada.hoy);
        if (caja) caja.innerHTML = resultadoHtml(resultado, entrada.hoy);
      });
    };
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", listo, { once: true });
    else listo();
  }

  if (root && root.document && typeof module === "undefined") iniciar(root.document);

  return { DIAS_ATRASO, DIAS_TRASPASO, GRAVEDADES, TOTAL_COMPROBACIONES, diaValido, traspasosSinPareja, reglasEnConflicto, cuentasSinExtracto, partidasRepetidas, resumenTexto, comprobar, resultadoHtml, tarjetaHtml, iniciar };
});
