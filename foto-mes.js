// PV-7 (primera pieza): la foto de lo que la previsión daba para cada cobro y pago de un mes, tomada ANTES de que empiece. Diseño y límites:
// docs/PV7_FOTO_DEL_MES.md. No pinta nada ni cambia ninguna cifra: guarda con qué comparar después («llegó en fecha y por su importe»).
//
// Por qué no basta lo que ya había: la referencia de Control (F2) guarda totales, y N167 compara con la fecha de HOY, que el hogar puede haber corregido.
//
// Regla: durante un mes se guarda la foto del siguiente y se renueva si la previsión cambia; al empezar ese mes ya no se toca. Vale, por tanto, la
// última previsión anterior al día 1. Lo que no se fotografió no se reconstruye. (F2 hace lo contrario, congelar cuanto antes: es otra pregunta.)
//
// Almacén `foto-mes` (en la copia y la nube): { esquema, meses: { "AAAA-MM": { tomadaEl, lineas: [[serie, fecha, importe, confianza]] } } }.
// `serie` es la clave de la partida (`tipo|id`); no se guardan nombres. Script de pantalla: solo declaraciones, y el registro de su fusión.

const FOTO_MES_STORE = "foto-mes";
const FOTO_MES_ESQUEMA = "foto-mes/v1";
const FOTO_MES_MAXIMO = 24; // meses que se conservan (unos 3 KB cada uno)

function fotoMesSiguiente(hoy) {
  const [y, m] = hoy.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

/** Pura: las ocurrencias de un mes en las filas del motor diario. Sin clave de partida (gasto variable repartido, traspasos) no hay qué esperar. */
function fotoMesLineas(rows, mes) {
  return (Array.isArray(rows) ? rows : [])
    .flatMap((row) => (row?.events || []).filter((e) => e?.serie && e.mes === mes && e.kind !== "transfer").map((e) => [e.serie, row.date, round2(Number(e.amount)), e.confidence || ""]))
    .filter(([, fecha, importe]) => /^\d{4}-\d{2}-\d{2}$/.test(fecha) && Number.isFinite(importe) && importe !== 0)
    .sort((a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); return x < y ? -1 : x > y ? 1 : 0; });
}

/** Una foto vale si tiene líneas y se tomó antes de empezar su mes (el día local va en `tomadaEl`, «AAAA-MM-DD|instante UTC»). */
function fotoMesVale(mes, foto) {
  return /^\d{4}-\d{2}$/.test(mes) && /^\d{4}-\d{2}-\d{2}\|/.test(foto?.tomadaEl || "") && foto.tomadaEl.slice(0, 7) < mes && Array.isArray(foto.lineas) && foto.lineas.length > 0;
}

/** Pura: el almacén que dice un texto, o null si no es de este esquema (roto, u otra versión). */
function fotoMesLee(texto) {
  try {
    const v = JSON.parse(texto);
    if (v?.esquema !== FOTO_MES_ESQUEMA || !v.meses || typeof v.meses !== "object") return null;
    return Object.fromEntries(Object.entries(v.meses).filter(([mes, foto]) => fotoMesVale(mes, foto)));
  } catch {
    return null;
  }
}

function fotoMesTexto(meses) {
  return JSON.stringify({ esquema: FOTO_MES_ESQUEMA, meses: Object.fromEntries(Object.keys(meses).sort().slice(-FOTO_MES_MAXIMO).map((mes) => [mes, meses[mes]])) });
}

/** Cuál de dos fotos del mismo mes vale: la tomada más tarde (por instante, no por el día local); a igual instante, la de texto mayor (determinista). */
function fotoMesUltima(a, b) {
  const orden = (f) => `${f.tomadaEl.split("|")[1]}|${JSON.stringify(f.lineas)}`;
  return orden(a) >= orden(b) ? a : b;
}

/**
 * La fusión al llegar la nube o restaurar una copia (restoreBackupLocalStores, app.js): unión por mes, con la foto más tardía. Así un móvil no borra
 * los meses que solo tenía el otro. Si lo que llega no se entiende y lo de aquí sí, se queda lo de aquí; en otro caso, la política general.
 */
function fotoMesFusiona(actual, entrante) {
  const local = fotoMesLee(actual);
  const llega = fotoMesLee(entrante);
  if (!local || !Object.keys(local).length) return entrante;
  if (!llega) return actual;
  const meses = { ...llega };
  Object.entries(local).forEach(([mes, foto]) => { meses[mes] = meses[mes] ? fotoMesUltima(foto, meses[mes]) : foto; });
  return fotoMesTexto(meses);
}

globalThis.backupLocalStoreMerges = { ...(globalThis.backupLocalStoreMerges || {}), [FOTO_MES_STORE]: fotoMesFusiona };

/** Toma o renueva la foto del mes que viene. Devuelve el mes guardado, o null si no había nada que guardar. Nunca rompe la app. */
function fotoMesTomar() {
  try {
    if (globalThis.FinanceImportarAparte?.activa) return null; // se está preparando una importación sobre copias
    const conSesion = typeof remoteUser !== "undefined" && remoteUser;
    if (typeof remoteLoadPromise !== "undefined" && remoteLoadPromise) return null; // la nube está llegando
    if (conSesion && typeof remoteLoadedUserId !== "undefined" && remoteLoadedUserId !== remoteUser.id) return null;
    const clave = storageKey(FOTO_MES_STORE);
    const guardado = storageGet(clave, "");
    const meses = guardado ? fotoMesLee(guardado) : {};
    if (!meses) return null; // lo que hay no se entiende: no se sobrescribe
    const ahora = new Date();
    const hoy = isoLocalDate(ahora);
    const mes = fotoMesSiguiente(hoy);
    const lineas = fotoMesLineas(canonicalDailyEngineRuns.active?.rows, mes);
    if (!lineas.length || JSON.stringify(meses[mes]?.lineas) === JSON.stringify(lineas)) return null;
    const texto = fotoMesTexto({ ...meses, [mes]: { tomadaEl: `${hoy}|${ahora.toISOString()}`, lineas } });
    // Como F2: con sesión, por el camino que sube a la nube; sin ella, solo esta clave, sin un guardado completo del estado por mirar la app.
    if (conSesion) storageSet(clave, texto); else window.localStorage.setItem(clave, texto);
    return mes;
  } catch {
    return null; // sin foto ahora: se reintenta al abrir o al volver a la app
  }
}
