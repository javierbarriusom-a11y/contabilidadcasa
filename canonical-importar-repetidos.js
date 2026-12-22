(function attachCanonicalImportarRepetidos(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalImportarRepetidos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCanonicalImportarRepetidos() {
  "use strict";

  // Al importar un extracto, ¿qué filas son nuevas y cuáles ya estaban? (22/12/2026, docs/IMPORTACION_REPETIDOS_REGLA.md; decisiones del hogar en #854.)
  // Clasifica y nada más: no escribe, no fusiona y no toca lo guardado. Sin DOM, sin red, sin almacenamiento y sin reloj. Ninguna pantalla lo carga todavía.
  //
  //   · Dentro de un mismo extracto, dos filas idénticas son dos cargos: entran las dos y se avisa.
  //   · Frente a lo guardado, solo se da una fila por «ya guardada» sin preguntar si la cuenta es segura en ambos lados Y ese día cae entero dentro de un
  //     periodo ya importado y del nuevo. Los días de los extremos no valen: el banco pudo cortar el extracto a media jornada.
  //   · Con cuentas seguras y distintas, es otro cargo.
  //   · En lo demás no se elige: es dudoso, y todos los dudosos se resuelven con UNA pregunta que enseña el efecto en cargos y en total.

  const SCHEMA_ID = "finance-importar-repetidos/v1";
  const DECISIONES = Object.freeze(["mismos", "distintos"]);
  const FECHA = /^\d{4}-\d{2}-\d{2}$/;
  const LIMITE = 2 ** 45; // por encima, los céntimos dejan de representarse con exactitud (como en canonical-ocurrencias.js)

  const esFecha = (v) => typeof v === "string" && FECHA.test(v) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
  const centimos = (v) => (typeof v === "number" && Number.isFinite(v) && Math.abs(v * 100) < LIMITE ? Math.round(v * 100) : null);
  const esPeriodo = (p) => Boolean(p) && esFecha(p.from) && esFecha(p.to) && p.from <= p.to;
  const dentro = (fecha, p) => esPeriodo(p) && p.from < fecha && fecha < p.to;
  /** Una cuenta solo cuenta como segura si quien llama lo afirma expresamente. */
  const cuentaSegura = (c) => (c && c.segura === true && typeof c.id === "string" && c.id !== "" ? c.id : null);

  /**
   * @param {object} entrada
   * @param {any[]} entrada.guardados movimientos ya guardados.
   * @param {any[]} entrada.entrantes filas del extracto nuevo, en su orden.
   * @param {(fila: any) => string} entrada.identidad la clave por la que dos filas son idénticas (hoy, `transactionIdentity`; sin la cuenta).
   * @param {(fila: any) => ({ id: string, segura: boolean } | null)} entrada.cuentaDe cuenta de un movimiento guardado.
   * @param {{ id: string, segura: boolean } | null} [entrada.cuenta] cuenta del extracto nuevo.
   * @param {{ from: string, to: string }[]} [entrada.periodosPrevios] periodos REGISTRADOS de esa cuenta; los estimados no demuestran nada.
   * @param {{ from: string, to: string } | null} [entrada.periodo] el que cubre el extracto nuevo.
   * @param {"mismos" | "distintos" | null} [entrada.decision] respuesta para todos los dudosos.
   * @param {Record<string, string>} [entrada.excepciones] respuesta distinta para una identidad concreta.
   */
  function clasificar({ guardados, entrantes, identidad, cuentaDe, cuenta = null, periodosPrevios = [], periodo = null, decision = null, excepciones = {} }) {
    const propia = cuentaSegura(cuenta);
    const filas = entrantes.map(() => /** @type {{ estado: string, motivo: string }} */ (null));
    const grupos = new Map();
    entrantes.forEach((fila, indice) => {
      if (!fila || !esFecha(fila.date) || centimos(fila.amount) === null) { filas[indice] = { estado: "no-valida", motivo: "sin-fecha-o-importe" }; return; }
      const clave = identidad(fila);
      if (!grupos.has(clave)) grupos.set(clave, { clave, indices: [], misma: 0, sinSaber: 0, otra: 0, fecha: fila.date, centimos: centimos(fila.amount) });
      grupos.get(clave).indices.push(indice);
    });
    guardados.forEach((fila) => {
      const grupo = fila && grupos.get(identidad(fila));
      if (!grupo) return;
      const suya = cuentaSegura(cuentaDe(fila));
      if (!suya || !propia) grupo.sinSaber += 1;
      else if (suya === propia) grupo.misma += 1;
      else grupo.otra += 1;
    });

    const suma = () => ({ cargos: 0, centimos: 0 });
    const entran = suma();
    const dudosos = { grupos: 0, filas: 0, pendientes: 0, siMismos: suma(), siDistintos: suma() };
    const repetidas = [];
    const anotar = (total, cuantos, grupo) => { total.cargos += cuantos; total.centimos += cuantos * grupo.centimos; };

    grupos.forEach((grupo) => {
      const n = grupo.indices.length;
      const previos = grupo.misma + grupo.sinSaber;
      const siMismos = Math.max(0, n - previos);
      const demostrado = grupo.sinSaber === 0 && dentro(grupo.fecha, periodo) && periodosPrevios.some((p) => dentro(grupo.fecha, p));
      let nuevas = n;
      let motivo = grupo.otra ? "otra-cuenta" : "nueva";
      if (previos && demostrado) {
        nuevas = siMismos;
        motivo = "periodo-ya-importado";
      } else if (previos) {
        dudosos.grupos += 1;
        dudosos.filas += n;
        anotar(dudosos.siMismos, siMismos, grupo);
        anotar(dudosos.siDistintos, n, grupo);
        const respuesta = Object.hasOwn(excepciones, grupo.clave) ? excepciones[grupo.clave] : decision;
        motivo = grupo.sinSaber ? "cuenta-sin-confirmar" : "periodo-sin-demostrar";
        if (!DECISIONES.includes(respuesta)) {
          dudosos.pendientes += 1;
          grupo.indices.forEach((indice) => { filas[indice] = { estado: "dudosa", motivo }; });
          return;
        }
        nuevas = respuesta === "mismos" ? siMismos : n;
        motivo = `decidido-${respuesta}`;
      }
      anotar(entran, nuevas, grupo);
      // Son idénticas: cuál es «la nueva» no significa nada, solo cuántas. Ningún recibo ni partida puede apoyarse en esta elección.
      grupo.indices.forEach((indice, orden) => { filas[indice] = orden < n - nuevas ? { estado: "ya-guardada", motivo } : { estado: "nueva", motivo }; });
      if (nuevas > 1) repetidas.push({ clave: grupo.clave, veces: nuevas, centimos: grupo.centimos });
    });

    const invalidas = filas.filter((fila) => fila.estado === "no-valida").length;
    return { schemaId: SCHEMA_ID, listo: dudosos.pendientes === 0 && invalidas === 0, filas, entran, repetidas, dudosos, invalidas };
  }

  return Object.freeze({ SCHEMA_ID, DECISIONES, clasificar });
});
