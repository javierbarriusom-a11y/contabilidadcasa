// Registro de escrituras en localStorage y espera a que el libro canónico quede estable (20/12/2026; endurece «sin escrituras» de
// tests/control-comparar-meses.spec.cjs tras el fallo de la verificación de #890 en GitHub Pages: la foto «antes» se tomó mientras
// el libro canónico (`canonicalLedgerV1:<perfil>`) aún se iba a reescribir con `reason: "state-change"`, mismo contenido y mismo
// `fingerprint`, solo con otro `generatedAt`).
//
// Por qué una espera y no una señal: la app no expone ninguna señal de «reconstrucción terminada». La reescritura con
// `reason: "state-change"` la hace scheduleCanonicalRefresh() (app.js): un temporizador de 80 ms que se reprograma en cada
// queueRemoteSave() y no deja rastro al terminar (`canonicalRefreshTimer` conserva el id viejo). Y queueRemoteSave() puede llegar
// tarde: al escribir una clave de respaldo (p. ej. `control-referencia-original`, que el arranque congela), scheduleLocalStoreSync()
// la programa 900 ms después. La cadena completa son unos 980 ms sin nada visible en la página. Esperar a esas variables no
// dice si queda algo pendiente. Por eso se espera a que el libro exista y a que NADIE escriba en localStorage durante 1 s
// continuo. Cualquier escritura, aunque repita el valor, reinicia el contador. Hay un límite explícito. Si se alcanza, la
// prueba falla con un diagnóstico: cuántas escrituras hubo y las últimas claves con su `reason` cuando son del libro.
//
// Reloj simulado: la spec usa page.clock.install(), que deja correr el tiempo de la página al ritmo real (no lo congela).
// El temporizador de 80 ms de la app vence igual que sin reloj simulado. La espera se mide con el reloj de Node (real, fuera de la
// página) y los instantes del registro con performance.now(), que page.clock no toca. Así no depende del Date simulado.
//
// Privacidad: el registro guarda solo el nombre de la clave, la operación, si el valor era idéntico al anterior y, para el
// libro, su `reason`. Nunca guarda valores, ni siquiera en el mensaje de un fallo.

const LIBRO = /^canonicalLedgerV1(:|$)/;

/** Instala el registro antes de que cargue la app (vale para cada carga: goto, reload…). */
async function instalarRegistroEscrituras(page) {
  await page.addInitScript(() => {
    const registro = [];
    Object.defineProperty(window, "__escrituras", { value: registro, configurable: false });
    const esLibro = (clave) => /^canonicalLedgerV1(:|$)/.test(String(clave));
    const anotar = (storage, op, clave, valor) => {
      if (storage !== window.localStorage) return;
      let anterior = null;
      try { anterior = storage.getItem(clave); } catch { /* sin almacenamiento */ }
      const nota = { op, clave: String(clave), t: Math.round(performance.now()) };
      if (op === "set") nota.identica = anterior === String(valor);
      if (op === "remove") nota.identica = anterior === null; // borrar lo que no existe no cambia nada
      if (op === "set" && esLibro(clave)) {
        try { nota.reason = String(JSON.parse(valor)?.reason ?? ""); } catch { nota.reason = "(no es JSON)"; }
      }
      registro.push(nota);
    };
    const { setItem, removeItem, clear } = Storage.prototype;
    Storage.prototype.setItem = function (clave, valor) { anotar(this, "set", clave, valor); return setItem.call(this, clave, valor); };
    Storage.prototype.removeItem = function (clave) { anotar(this, "remove", clave); return removeItem.call(this, clave); };
    Storage.prototype.clear = function () { anotar(this, "clear", "*"); return clear.call(this); };
  });
}

/** Número de escrituras registradas en la carga actual: marca desde la que se cuentan las que vengan después. */
const marcaEscrituras = (page) => page.evaluate(() => window.__escrituras.length);

/** Escrituras registradas desde la marca (sin valores). */
const escriturasDesde = (page, marca) => page.evaluate((m) => window.__escrituras.slice(m), marca);

/** Una línea por escritura, legible en el mensaje de un fallo. */
function describirEscrituras(lista) {
  if (!lista.length) return "ninguna";
  return lista.map((e) => `${e.op} ${e.clave}${e.reason !== undefined ? ` (reason: ${e.reason})` : ""}${e.identica ? " [idéntica]" : ""} @${e.t} ms`).join("; ");
}

/**
 * Espera a que el libro canónico exista y a que localStorage pase `quieto` ms seguidos sin ninguna escritura (contando las
 * reescrituras idénticas). Falla con diagnóstico si no lo consigue en `limite` ms.
 */
async function esperarLibroEstable(page, { quieto = 1000, limite = 15000, paso = 100 } = {}) {
  const inicio = Date.now();
  const marcaInicial = await marcaEscrituras(page);
  let vistas = marcaInicial;
  let desde = Date.now();
  for (;;) {
    const estado = await page.evaluate(() => ({
      n: window.__escrituras.length,
      libro: Object.keys(localStorage).some((k) => /^canonicalLedgerV1(:|$)/.test(k)),
    }));
    if (!estado.libro || estado.n !== vistas) {
      vistas = estado.n;
      desde = Date.now(); // el contador vuelve a empezar
    } else if (Date.now() - desde >= quieto) {
      return { escriturasDuranteLaEspera: vistas - marcaInicial, ms: Date.now() - inicio };
    }
    if (Date.now() - inicio > limite) {
      const durante = await escriturasDesde(page, marcaInicial);
      const libro = durante.filter((e) => LIBRO.test(e.clave));
      throw new Error(
        `El almacenamiento no se quedó quieto ${quieto} ms seguidos en ${limite} ms (libro canónico ${estado.libro ? "presente" : "AUSENTE"}). `
        + `${durante.length} escrituras durante la espera, ${libro.length} del libro; últimas: ${describirEscrituras(durante.slice(-8))}.`,
      );
    }
    await new Promise((r) => setTimeout(r, paso));
  }
}

module.exports = { instalarRegistroEscrituras, esperarLibroEstable, marcaEscrituras, escriturasDesde, describirEscrituras };
