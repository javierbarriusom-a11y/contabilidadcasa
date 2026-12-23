// PV-7 · «¿Acertó la previsión?»: el último mes terminado que se fotografió (foto-mes.js) frente a los extractos (motor: canonical-acierto-mes.js).
// Se enseña entero en Plan › Previsión › «¿Me fío?» y en una línea en Cierre. Solo lee: no guarda nada ni cambia ninguna cifra.
// Script de pantalla: solo declaraciones; `baseData` y el resto de app.js se leen al usarse.

const ACIERTO_MES_ATRAS = 3; // meses anteriores a lo medido que se miran para saber en qué cuentas está cada partida
let aciertoMesAbierto = false;
let aciertoMesCache = { key: "", value: null };

function aciertoMesMas(mes, n) {
  const total = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** Una pasada por los movimientos desde un mes, con las mismas exclusiones que los reales (bankActualTotals, app.js): los que tienen partida, los que no y en
 *  qué cuentas se ha visto cada una. Lo que no viene de un extracto (anotado a mano, tique, compra provisional con tarjeta) no prueba que llegara ese día. */
function aciertoMesMovimientos(desde) {
  const movimientos = [];
  const sinPartida = [];
  const cuentas = new Map();
  const aMano = new Set();
  const noBanco = ["manual-quick-capture", "receipt-photo", "captura-hoja"]; // los de canonical-month-close-balances.js y la compra provisional con tarjeta
  const adelantos = typeof adelantosParaReales === "function" ? adelantosParaReales() : null;
  (baseData?.transactions || []).forEach((tx) => {
    const importe = Number(tx.amount || 0);
    const date = String(tx.date || "").slice(0, 10);
    if (!importe || date < `${desde}-01`) return;
    const mapping = mappingForMovement(tx);
    const deBanco = !noBanco.includes(String(tx.source || ""));
    if (!mapping?.row) { if (tx.source !== "captura-hoja") sinPartida.push({ tipo: importe > 0 ? "income" : "expense", date, importe }); return; }
    if (mapping.revisar || adelantos?.esDevolucion(tx, mapping)) return;
    const mes = mapping.mes || String(tx.month || date).slice(0, 7);
    // Lo que cargó el banco, sin descontar lo adelantado por otros: aquí se mide si el cargo llegó como se esperaba, no lo que costó.
    const partes = mapping.split || [{ row: mapping.row, amount: Math.abs(importe) }];
    partes.forEach((parte) => {
      if (!parte.row) return;
      const serie = seriesKeyForRow(parte.row);
      if (!deBanco) { aMano.add(`${serie}|${mes}`); return; }
      if (!cuentas.has(serie)) cuentas.set(serie, new Set());
      cuentas.get(serie).add(coberturaCuentaDe(tx));
      movimientos.push({ serie, date, mes, fijo: Boolean(mapping.mes), importe: Number(parte.amount || 0) });
    });
  });
  return { movimientos, sinPartida, cuentas, aMano };
}

/** Lo que pide el motor para un mes. */
function aciertoMesDatos(mes, fotos, { movimientos, sinPartida, cuentas, aMano }) {
  const revision = globalThis.llegaraTardeEnRevision?.() || new Set();
  const month = monthByKey(mes, baseData?.monthlyPlanning?.months || []);
  const { lineas } = fotos[mes];
  const series = [...new Set(lineas.map(([serie]) => serie))];
  const filas = new Map(series.map((serie) => [serie, planningRowBySeriesKey(serie.split("|")[0], serie)]));
  // Solo periodos de extractos importados: lo «estimado» va del primer al último movimiento y daría por visto un mes que nadie importó.
  const rangos = (coberturaLeer()?.ranges || []).filter((r) => r.source !== "estimado");
  const todas = [...new Set(rangos.map((r) => r.account))];
  const vecinos = new Set([aciertoMesMas(mes, -1), mes, aciertoMesMas(mes, 1)]);
  return {
    mes, lineas, sinPartida, movimientos: movimientos.filter((m) => vecinos.has(m.mes) || vecinos.has(m.date.slice(0, 7))),
    borradas: new Set(series.filter((serie) => !filas.get(serie))),
    porRevisar: new Set(series.filter((serie) => revision.has(`${serie}|${mes}`))),
    anotados: new Set(series.filter((serie) => {
      const row = month && filas.get(serie);
      return aMano.has(`${serie}|${mes}`) || (Boolean(row) && actualsForKind(row.kind)[actualKeyForRow(row, month)] !== undefined);
    })),
    esperadaEn: (serie, paso) => fotos[aciertoMesMas(mes, paso)]?.lineas.filter(([clave]) => clave === serie).map(([, fecha]) => fecha) || null,
    // Todas las cuentas donde se ha visto la partida; si no se ha visto en ninguna, todas las que tienen extractos.
    visto: (serie, desde, hasta) => {
      const suyas = cuentas.has(serie) ? [...cuentas.get(serie)] : todas;
      return suyas.length > 0 && suyas.every((cuenta) => coberturaMotor().covers(rangos, cuenta, desde, hasta));
    },
  };
}

/** Los meses fotografiados: { proximo } si aún no ha terminado ninguno, o { ultimo, anteriores } con su medida. null si no hay foto o algo falla. */
function aciertoMesResultado(motor, today) {
  try {
    const fotos = motor ? fotoMesLee(storageGet(storageKey(FOTO_MES_STORE), "")) : null;
    const claves = Object.keys(fotos || {}).sort();
    if (!claves.length) return null;
    const terminados = claves.filter((mes) => mes < today.slice(0, 7)).slice(-3).reverse();
    if (!terminados.length) return { proximo: claves[0] };
    const key = `${today}|${applicationRenderRevision}|${(baseData?.transactions || []).length}|${claves.length}`;
    if (aciertoMesCache.key === key) return aciertoMesCache.value;
    const datos = aciertoMesMovimientos(aciertoMesMas(terminados[terminados.length - 1], -ACIERTO_MES_ATRAS));
    const [ultimo, ...anteriores] = terminados.map((mes) => motor.medir(aciertoMesDatos(mes, fotos, datos)));
    aciertoMesCache = { key, value: { ultimo, anteriores: anteriores.filter((m) => m.resumen.medidos) } };
    return aciertoMesCache.value;
  } catch {
    return null; // antes ninguna medida que una equivocada
  }
}

function aciertoMesNombre(mes) {
  return new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1, 1).toLocaleDateString("es-ES", { month: "long" });
}

function aciertoMesFrase({ mes, resumen: r }) {
  const nombre = aciertoMesNombre(mes);
  if (!r.medidos) return `Aún no se puede medir ${nombre}: de ${r.previstos} cobros y pagos previstos, ninguno se puede comprobar con los extractos importados.`;
  return `En ${nombre}, <strong>${r.aciertos} de ${r.medidos}</strong> cobros y pagos comprobados llegaron como decía la previsión${r.sinComprobar ? `; ${r.sinComprobar} ${r.sinComprobar === 1 ? "queda" : "quedan"} sin comprobar` : ""}.`;
}

function aciertoMesMotivo(p) {
  const dia = (iso) => escapeHtml(displayShortDate(iso));
  return {
    "sin-extracto": "Falta importar el extracto de todo el mes en su cuenta.",
    "sin-partida": "Hay un movimiento sin partida por un importe parecido: puede ser este.",
    "en-otro-mes": `Hay un movimiento de esta partida el ${dia(p.llego)}, de ${money(p.real || 0, true)}: puede ser este.`,
    "varios-pagos": `En ${p.pagos} movimientos, del ${dia(p.desde)} al ${dia(p.llego)}: ${money(p.real || 0, true)} en total. No hay un solo día que comparar.`,
    varias: "La previsión la contaba más de una vez en el mes: no se puede saber cuál es cuál.",
    anotado: "Lo anotasteis a mano: no hay un extracto con que comprobarlo.",
    "por-revisar": "Falta decir de qué mes es su movimiento.",
    borrada: "Al quitarla del plan, sus movimientos ya no se pueden reconocer.",
  }[p.motivo] || "";
}

function aciertoMesFila(p, mes) {
  const row = planningRowBySeriesKey(p.tipo, p.serie);
  const medido = p.estado !== "sin-comprobar" && p.llego;
  const dias = Math.abs(p.dias || 0);
  const tarde = `${dias} ${dias === 1 ? "día" : "días"} ${p.dias > 0 ? "más tarde" : "antes"}`;
  const diferencia = p.real === null ? "" : `${money(Math.abs(p.real - p.importe), true)} ${p.real > p.importe ? "más" : "menos"}`;
  const lectura = { "otro-dia": tarde, "otro-importe": diferencia, "otro-dia-e-importe": `${tarde} y ${diferencia}`, "no-aparece": `No aparece en ${aciertoMesNombre(mes)}`, "sin-comprobar": aciertoMesMotivo(p) }[p.estado] || "";
  return `<li data-acierto-estado="${escapeHtml(p.estado)}" data-acierto-motivo="${escapeHtml(p.motivo)}"><strong>${escapeHtml(row ? displayLabelForRow(row) : "Una partida que ya no está en el plan")}</strong>
      <span>${lectura}</span>
      <small>Previsto el ${escapeHtml(displayShortDate(p.fecha))}, ${money(p.importe, true)}${p.estimado ? " (día estimado)" : ""}${medido ? ` · ${p.tipo === "income" ? "llegó" : "se cargó"} el ${escapeHtml(displayShortDate(p.llego))}, ${money(p.real, true)}` : ""}</small></li>`;
}

function aciertoMesHtml(motor, today) {
  const r = aciertoMesResultado(motor, today);
  if (!r) return "";
  const cabecera = `<p class="e19-eyebrow" id="aciertoMesTitulo">¿Acertó la previsión?</p>`;
  if (r.proximo) {
    const nombre = aciertoMesNombre(r.proximo);
    return `<section class="e19-card acierto-mes" aria-labelledby="aciertoMesTitulo">${cabecera}
      <p>${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} será el primer mes que se podrá medir. Cuando termine e importéis sus extractos, veréis aquí cuántos cobros y pagos llegaron en su día y por su importe.</p></section>`;
  }
  const { ultimo, anteriores } = r;
  const fallos = ultimo.partidas.filter((p) => !["acierto", "sin-comprobar"].includes(p.estado));
  const sin = ultimo.partidas.filter((p) => p.estado === "sin-comprobar");
  const s = ultimo.resumen;
  return `<section class="e19-card acierto-mes" aria-labelledby="aciertoMesTitulo">${cabecera}
    <p>${aciertoMesFrase(ultimo)}</p>
    ${s.medidos ? `<p class="e19-kpi-note">${s.enFecha} en su día y ${s.enImporte} por su importe${s.noAparecen ? `; ${s.noAparecen} no ${s.noAparecen === 1 ? "aparece" : "aparecen"}` : ""}.</p>` : ""}
    ${fallos.length ? `<ul class="acierto-mes-lista" aria-label="Lo que no salió como se esperaba">${fallos.map((p) => aciertoMesFila(p, ultimo.mes)).join("")}</ul>` : ""}
    ${sin.length ? `<details${aciertoMesAbierto ? " open" : ""} data-acierto-sin><summary>Sin comprobar (${sin.length})</summary><ul class="acierto-mes-lista">${sin.map((p) => aciertoMesFila(p, ultimo.mes)).join("")}</ul>
      <p><button type="button" class="hoy-v2-link" data-prevision-v2-nav="movements">Ir a Movimientos</button></p></details>` : ""}
    ${anteriores.length ? `<p class="e19-kpi-note">Antes: ${anteriores.map((m) => `${escapeHtml(aciertoMesNombre(m.mes))}, ${m.resumen.aciertos} de ${m.resumen.medidos}`).join(" · ")}.</p>` : ""}
    <p class="e19-kpi-note">Compara lo que la previsión decía antes de empezar el mes con los extractos. Acierta lo que llega con 2 días de margen como mucho y se aparta del importe un 5 % como mucho.${fallos.some((p) => p.estimado && /^otro-dia/.test(p.estado)) ? " Con «día estimado», la app no sabía el día: si lo indicáis en su partida, acertará más." : ""}</p>
  </section>`;
}

/** Cierre › «El cierre alimenta el aprendizaje»: el mismo dato en una línea. Sin mes medido, nada. */
function aciertoMesLineaCierre(motor, today) {
  const r = aciertoMesResultado(motor, today);
  if (!r?.ultimo?.resumen.medidos) return "";
  const enlace = document.documentElement.dataset.tema === "v2" ? ` <button type="button" class="hoy-v2-link" data-imp-prevision-nav="acierto">Ver cuáles, en Plan › Previsión</button>` : ""; // la tarjeta solo está en el diseño nuevo
  return `<p class="acierto-mes-cierre" data-acierto-cierre>${aciertoMesFrase(r.ultimo)}${enlace}</p>`;
}
