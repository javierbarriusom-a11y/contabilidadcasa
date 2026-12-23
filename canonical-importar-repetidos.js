(function attachCanonicalImportarRepetidos(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalImportarRepetidos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCanonicalImportarRepetidos() {
  "use strict";

  // Al importar un extracto, ¿qué filas son nuevas y cuáles ya estaban? (22/12/2026, docs/IMPORTACION_REPETIDOS_REGLA.md; decisiones del hogar en #854.)
  // Clasifica y nada más: no escribe, no fusiona y no toca lo guardado. Sin DOM, sin red, sin almacenamiento y sin reloj. Lo usa importar-repetidos-ui.js.
  //
  //   · Dentro de un mismo extracto, dos filas idénticas son dos cargos: entran las dos y se avisa.
  //   · Frente a lo guardado, solo se da una fila por «ya guardada» sin preguntar si la cuenta está acreditada en ambos lados Y quien llama acredita que los
  //     dos extractos traen TODAS las operaciones de ese día. Que un día caiga dentro de dos periodos no lo demuestra: pueden estar filtrados. Los días de
  //     los extremos no valen nunca: el banco pudo cortar el extracto a media jornada.
  //   · Con cuentas acreditadas y distintas, es otro cargo.
  //   · En lo demás no se elige: es dudoso, y todos los dudosos se resuelven con UNA pregunta que enseña el efecto en cargos y en total.
  //   · Entre filas idénticas solo se sabe CUÁNTAS son nuevas, nunca cuáles: el resultado se da por grupo y no se reparte por orden.

  const SCHEMA_ID = "finance-importar-repetidos/v1";
  const DECISIONES = Object.freeze(["mismos", "distintos"]);
  const PROCEDENCIAS = Object.freeze(["elegida", "fuente-inequivoca"]);
  const FECHA = /^\d{4}-\d{2}-\d{2}$/;
  const LIMITE = 2 ** 45; // en euros, como en canonical-ocurrencias.js: por encima, pasar a céntimos y volver ya no da el mismo importe
  // Nombres que no designan una cuenta concreta.
  const GENERICOS = new Set(["cuenta", "banco", "checking", "savings", "corriente", "ahorro", "principal", "default", "por defecto", "otra", "desconocida", "sin cuenta"]);

  const esFecha = (v) => typeof v === "string" && FECHA.test(v) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
  /** Céntimos exactos o null. No redondea: 0,001 no es un importe. */
  const centimos = (v) => {
    if (typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) >= LIMITE) return null;
    const c = Math.round(v * 100);
    return c / 100 === v ? c + 0 : null;
  };
  const esClave = (v) => typeof v === "string" && v.trim() !== "";
  const completo = (p) => Boolean(p) && p.completo === true && esFecha(p.from) && esFecha(p.to) && p.from <= p.to;
  const dentro = (fecha, p) => completo(p) && p.from < fecha && fecha < p.to;

  /**
   * @param {object} entrada
   * @param {any[]} entrada.guardados movimientos ya guardados.
   * @param {any[]} entrada.entrantes filas del extracto nuevo.
   * @param {(fila: any) => string} entrada.identidad la clave por la que dos filas son idénticas (hoy, `transactionIdentity`; sin la cuenta).
   * @param {string[]} [entrada.cuentas] ids estables de las cuentas concretas que existen. Un id que no esté aquí no acredita nada.
   * @param {(fila: any) => ({ id: string, procedencia: string } | null)} entrada.cuentaDe cuenta de un movimiento guardado y de dónde se sabe.
   * @param {{ id: string, procedencia: string } | null} [entrada.cuenta] cuenta del extracto nuevo y de dónde se sabe.
   * @param {{ from: string, to: string, completo?: boolean, cuenta?: { id: string, procedencia: string } }[]} [entrada.periodosPrevios] cada uno con su cuenta: el de otra no demuestra nada. `completo` solo si está acreditado que traía todas las operaciones.
   * @param {{ from: string, to: string, completo?: boolean, cuenta?: { id: string, procedencia: string } } | null} [entrada.periodo] el que cubre el extracto nuevo; si lleva cuenta, tiene que ser la del extracto.
   * @param {"mismos" | "distintos" | null} [entrada.decision] respuesta para todos los dudosos.
   * @param {(previa: any, fila: any) => boolean} [entrada.mismaOperacion] quien llama afirma que esa guardada ES la misma operación (p. ej., deja el mismo saldo): no se pregunta.
   * @param {string[]} [entrada.unicos] identidades de las que el usuario eligió guardar solo una: las demás filas iguales son un error del extracto.
   * @param {Record<string, string | number>} [entrada.excepciones] respuesta para una identidad concreta; un número dice cuántas de sus filas ya estaban.
   */
  function clasificar({ guardados, entrantes, identidad, cuentas = [], cuentaDe, cuenta = null, periodosPrevios = [], periodo = null, decision = null, excepciones = {}, mismaOperacion = () => false, unicos = [] }) {
    const concretas = new Set(cuentas.filter((id) => esClave(id) && id === id.trim() && !GENERICOS.has(id.toLowerCase())));
    const acreditada = (c) => (c && PROCEDENCIAS.includes(c.procedencia) && concretas.has(c.id) ? c.id : null);
    const propia = acreditada(cuenta);
    const filas = entrantes.map(() => /** @type {{ estado: string, motivo: string }} */ (null));
    const porClave = new Map();
    entrantes.forEach((fila, indice) => {
      const importe = fila ? centimos(fila.amount) : null;
      if (importe === null || !esFecha(fila.date)) { filas[indice] = { estado: "no-valida", motivo: "sin-fecha-o-importe" }; return; }
      const clave = identidad(fila);
      if (!esClave(clave)) { filas[indice] = { estado: "no-valida", motivo: "sin-identidad" }; return; }
      if (!porClave.has(clave)) porClave.set(clave, { clave, indices: [], primera: fila, segura: 0, misma: 0, sinSaber: 0, otra: 0, fecha: fila.date, centimos: importe, contradictoria: false });
      const grupo = porClave.get(clave);
      grupo.indices.push(indice);
      if (grupo.fecha !== fila.date || grupo.centimos !== importe) grupo.contradictoria = true;
    });
    let sinComparar = 0;
    guardados.forEach((fila) => {
      if (!fila) return;
      const clave = identidad(fila);
      const [fecha, importe] = [fila.date, centimos(fila.amount)];
      if (!esClave(clave)) { // no se sabe con qué fila se corresponde: si podría ser alguna, no se da nada por listo
        if (importe === null || !esFecha(fecha) || [...porClave.values()].some((g) => g.fecha === fecha && g.centimos === importe)) sinComparar += 1;
        return;
      }
      const grupo = porClave.get(clave);
      if (!grupo) return;
      if (grupo.fecha !== fecha || grupo.centimos !== importe) { grupo.contradictoria = true; return; }
      if (mismaOperacion(fila, grupo.primera)) { grupo.segura += 1; return; }
      const suya = acreditada(cuentaDe(fila));
      if (!suya || !propia) grupo.sinSaber += 1;
      else if (suya === propia) grupo.misma += 1;
      else grupo.otra += 1;
    });

    // Los totales se llevan en enteros sin límite: con números corrientes, multiplicar o sumar podía redondear sin que se notara al compensarse.
    const suma = () => ({ cargos: 0, centimos: 0n });
    const entran = suma();
    const dudosos = { grupos: 0, filas: 0, pendientes: 0, siMismos: suma(), siDistintos: suma() };
    const anotar = (total, cuantos, importe) => { total.cargos += cuantos; total.centimos += BigInt(cuantos) * BigInt(importe); };
    const totales = [entran, dudosos.siMismos, dudosos.siDistintos];
    const cabe = (total) => Number.isSafeInteger(Number(total.centimos));
    /** Un total que no cabe exacto se da como null, nunca redondeado. */
    const salida = (total) => ({ cargos: total.cargos, centimos: cabe(total) ? Number(total.centimos) : null });

    const grupos = [];
    const usadas = new Set();
    porClave.forEach((g) => {
      const n = unicos.includes(g.clave) ? 1 : g.indices.length;
      if (g.contradictoria) { g.indices.forEach((indice) => { filas[indice] = { estado: "no-valida", motivo: "identidad-contradictoria" }; }); return; }
      const previos = g.misma + g.sinSaber;
      const seguras = Math.min(n, g.segura);
      const resto = n - seguras; // las que quedan por explicar con las demás guardadas
      const maximo = Math.min(resto, previos); // cuántas de estas filas pueden ser las ya guardadas
      const acreditado = g.sinSaber === 0 && dentro(g.fecha, periodo) && (!periodo.cuenta || acreditada(periodo.cuenta) === propia) && periodosPrevios.some((p) => dentro(g.fecha, p) && acreditada(p.cuenta) === propia);
      /** @type {number | null} */
      let yaEstaban = 0;
      let motivo = seguras ? "misma-operacion" : g.otra ? "otra-cuenta" : "nueva";
      const dudosa = maximo > 0 && !acreditado;
      if (maximo && acreditado) {
        yaEstaban = maximo;
        motivo = "periodo-ya-importado";
      } else if (dudosa) {
        dudosos.grupos += 1;
        dudosos.filas += n;
        anotar(dudosos.siMismos, resto - maximo, g.centimos);
        anotar(dudosos.siDistintos, resto, g.centimos);
        const propiaRespuesta = Object.hasOwn(excepciones, g.clave);
        if (propiaRespuesta) usadas.add(g.clave);
        const respuesta = propiaRespuesta ? excepciones[g.clave] : DECISIONES.includes(decision) ? decision : null;
        if (respuesta === "mismos") yaEstaban = maximo;
        else if (respuesta === "distintos") yaEstaban = 0;
        else yaEstaban = typeof respuesta === "number" && Number.isInteger(respuesta) && respuesta >= 0 && respuesta <= maximo ? respuesta : null;
        motivo = yaEstaban !== null ? "decidido" : g.sinSaber ? "cuenta-sin-confirmar" : "periodo-sin-demostrar";
        if (yaEstaban === null) dudosos.pendientes += 1;
      }
      if (yaEstaban !== null) yaEstaban += seguras;
      const nuevas = yaEstaban === null ? null : n - yaEstaban;
      if (nuevas !== null) anotar(entran, nuevas, g.centimos);
      const estado = nuevas === null ? "dudosa" : nuevas === n ? "nueva" : nuevas === 0 ? "ya-guardada" : "parcial";
      g.indices.forEach((indice) => { filas[indice] = { estado, motivo }; });
      grupos.push({ clave: g.clave, indices: g.indices, estado, motivo, centimos: g.centimos, enFichero: g.indices.length, cuentan: n, dudosa, guardadas: previos + g.segura, yaEstaban, nuevas });
    });

    const invalidas = filas.filter((fila) => fila.estado === "no-valida").length;
    const exacto = totales.every(cabe);
    const sinUsar = Object.keys(excepciones).filter((clave) => !usadas.has(clave)); // una respuesta para algo que no se pregunta: el usuario creería haberla dado
    return {
      schemaId: SCHEMA_ID, listo: dudosos.pendientes === 0 && invalidas === 0 && sinComparar === 0 && sinUsar.length === 0 && exacto, exacto, filas, grupos, entran: salida(entran),
      repetidas: grupos.filter((g) => g.enFichero > 1), dudosos: { ...dudosos, siMismos: salida(dudosos.siMismos), siDistintos: salida(dudosos.siDistintos) }, invalidas, sinComparar, sinUsar,
    };
  }

  return Object.freeze({ SCHEMA_ID, DECISIONES, PROCEDENCIAS, clasificar });
});
