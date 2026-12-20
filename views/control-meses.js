/**
 * views/control-meses.js · «Comparar meses» en Control financiero (20/12/2026; docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md §9). Contrato propuesto por Claude
 * y aprobado por Codex (revisor de UX), debajo del seguimiento mensual de `#control-cuentas`.
 *
 * Qué enseña: el mes elegido en el selector y los dos anteriores (tres meses consecutivos, el más antiguo a la izquierda, con el año en cada cabecera, así
 * que el cruce de diciembre a enero se lee). Por mes: ingresos, gastos y resultado de la previsión vigente y del real (con su cobertura «N de M»); el
 * original congelado (resultado, saldo máximo y mínimo; sin él, «—» con «Sin referencia», nunca reconstruido); la desviación frente al original con la regla
 * de #884 y su base escrita; y la variación del resultado frente al mes anterior con la MISMA base en los dos meses.
 *
 * Sin cálculo nuevo: cada cifra sale de las funciones del bloque de un mes (views/prevision-v2.js): `previsionControlVigente` (plan guardado, sin borradores,
 * y extremos de la simulación solo con el plan), `previsionControlReal` (solo partidas con dato real, con su cobertura), el almacén de la referencia
 * (`previsionControlReferenciaCargar`), `previsionControlReferenciaDesviacion` y el mismo formato (`previsionControlCifra`). Por eso la columna del mes
 * elegido coincide al céntimo con el bloque de un mes. Lo único propio es restar el mes anterior (variación) y contar meses hacia atrás.
 *
 * Reglas del contrato:
 *   · un mes que no está en el plan (`cuadroMandosAllMonths`) sale como «Sin datos»: no se salta al siguiente que exista ni se rellena con 0;
 *   · el gasto se pinta con su signo una sola vez («-750 €»): la vigente y el real lo guardan en positivo y aquí se niega al pintarlo;
 *   · variación: real cerrado − real cerrado si los DOS meses tienen real cerrado (mes cerrado y todas las partidas con dato real); si no, previsión
 *     vigente − previsión vigente, rotulado; nunca se mezcla vigente con real. La primera columna, o la que sigue a un mes sin datos, «—»;
 *   · cada cabecera de un mes con datos es un botón que cambia el selector a ese mes (lo cablea `previsionControlInit`); no escribe nada.
 *
 * La parte de datos (`mesAnterior`, `meses`, `modelo`, `variacion`) se prueba en Node con las funciones reales de Control; `html` también.
 */
(function attachControlMeses(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceControlMeses = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createControlMeses(root) {
  "use strict";

  const COLUMNAS = 3; // reserva: 6 y 12 meses y la navegación entre años llegarán con la ampliación de la matriz (Codex, d)
  const MES = /^\d{4}-\d{2}$/;
  const g = (nombre) => root[nombre];

  /** "2027-01" → "2026-12". */
  function mesAnterior(clave) {
    if (!MES.test(String(clave || ""))) return "";
    const [y, m] = clave.split("-").map(Number);
    return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  }

  /** Las claves de las columnas, de la más antigua a la elegida. */
  function meses(clave, n = COLUMNAS) {
    const fuera = [clave];
    while (fuera.length < n) fuera.unshift(mesAnterior(fuera[0]));
    return fuera;
  }

  /** Variación del resultado frente al mes anterior, con la misma base en los dos meses. */
  function variacion(prev, actual) {
    if (!prev?.existe || !actual?.existe) return { valor: null, base: "sin-anterior" };
    const ambosReal = prev.real.cerrado && actual.real.cerrado && Number.isFinite(prev.real.resultado) && Number.isFinite(actual.real.resultado);
    if (ambosReal) return { valor: g("round2")(actual.real.resultado - prev.real.resultado), base: "real" };
    if (Number.isFinite(prev.vigente.resultado) && Number.isFinite(actual.vigente.resultado)) {
      const mixto = prev.real.cerrado !== actual.real.cerrado;
      return { valor: g("round2")(actual.vigente.resultado - prev.vigente.resultado), base: mixto ? "vigente-mixto" : "vigente" };
    }
    return { valor: null, base: "sin-dato" };
  }

  /** Los datos de las tres columnas, con las funciones del bloque de un mes. Solo lee. */
  function modelo(clave) {
    const todos = g("cuadroMandosAllMonths")();
    const referencia = g("previsionControlReferenciaCargar")().meses;
    const columnas = meses(clave).map((key) => {
      const mes = todos.find((m) => m.key === key);
      if (!mes) return { key, existe: false, elegido: key === clave };
      const datos = g("planMesCollect")(mes);
      const vigente = g("previsionControlVigente")(mes);
      const real = g("previsionControlReal")(mes, datos);
      const original = referencia[key] || null;
      const desviacion = g("previsionControlReferenciaDesviacion")(original, vigente, real);
      return { key, existe: true, elegido: key === clave, vigente, real, original, desviacion };
    });
    columnas.forEach((col, i) => { if (col.existe) col.variacion = variacion(columnas[i - 1], col); });
    return columnas;
  }

  const esc = (texto) => g("escapeHtml")(String(texto ?? ""));
  const cifra = (n) => g("previsionControlCifra")(n);
  const nombre = (key) => g("planV2MonthName")(key);
  const partidas = (n) => (n === 1 ? "partida" : "partidas");
  const estadoMes = (col) => (!col.existe ? "Sin datos: este mes no está en el plan"
    : col.real.cerrado ? "real cerrado" : col.real.mesCerrado ? "cerrado, registro incompleto" : "sin cerrar");
  const BASE_DESV = { real: "real cerrado", vigente: "vigente", "sin-referencia": "sin referencia", "sin-dato": "sin dato con que comparar" };
  const BASE_VAR = {
    real: "real cerrado en los dos meses",
    vigente: "previsión vigente en los dos meses",
    "vigente-mixto": "previsión vigente en los dos meses (solo uno tiene real cerrado)",
    "sin-anterior": "sin mes anterior con datos",
    "sin-dato": "sin dato con que comparar",
  };

  function celda(valor, nota, atributo) {
    return `<td data-control-meses-valor="${atributo}">${valor}${nota ? `<small>${esc(nota)}</small>` : ""}</td>`;
  }

  /** Las filas: [id, rótulo, (columna con datos) → [valor ya formateado, nota]]. */
  const FILAS = [
    ["ingresos-vigente", "Ingresos · previsión vigente", (c) => [cifra(c.vigente.ingresos), ""]],
    ["ingresos-real", "Ingresos · real", (c) => (c.real.ingresos.suma === null
      ? ["—", `sin dato real · 0 de ${c.real.ingresos.total}`]
      : [cifra(c.real.ingresos.suma), `${c.real.ingresos.conDato} de ${c.real.ingresos.total} ${partidas(c.real.ingresos.total)}`])],
    ["gastos-vigente", "Gastos · previsión vigente", (c) => [cifra(-c.vigente.gastos || 0), ""]],
    ["gastos-real", "Gastos · real", (c) => (c.real.gastos.suma === null
      ? ["—", `sin dato real · 0 de ${c.real.gastos.total}`]
      : [cifra(-c.real.gastos.suma || 0), `${c.real.gastos.conDato} de ${c.real.gastos.total} ${partidas(c.real.gastos.total)}`])],
    ["resultado-vigente", "Resultado · previsión vigente", (c) => [cifra(c.vigente.resultado), ""]],
    ["resultado-real", "Resultado · real", (c) => [cifra(c.real.resultado),
      c.real.resultado === null ? "sin dato real" : `${c.real.conDato} de ${c.real.total} ${partidas(c.real.total)} · ${c.real.cerrado ? "real cerrado" : "parcial: no es el resultado del mes"}`]],
    ["resultado-original", "Resultado · original", (c) => (c.original ? [cifra(c.original.resultado), ""] : ["—", "Sin referencia"])],
    ["resultado-desviacion", "Resultado · desviación frente al original", (c) => [cifra(c.desviacion.resultado.valor), BASE_DESV[c.desviacion.resultado.base]]],
    ["resultado-variacion", "Resultado · variación frente al mes anterior", (c) => [cifra(c.variacion.valor), BASE_VAR[c.variacion.base]]],
    ["maximo-original", "Saldo máximo · original", (c) => (c.original ? [cifra(c.original.maximo), "simulado"] : ["—", "Sin referencia"])],
    ["maximo-vigente", "Saldo máximo · previsión vigente", (c) => [cifra(c.vigente.maximo), c.vigente.maximo === null ? "fuera de la simulación" : "simulado"]],
    ["maximo-real", "Saldo máximo · real", () => ["—", "real: no disponible"]],
    ["maximo-desviacion", "Saldo máximo · desviación frente al original", (c) => [cifra(c.desviacion.maximo.valor), BASE_DESV[c.desviacion.maximo.base]]],
    ["minimo-original", "Saldo mínimo · original", (c) => (c.original ? [cifra(c.original.minimo), "simulado"] : ["—", "Sin referencia"])],
    ["minimo-vigente", "Saldo mínimo · previsión vigente", (c) => [cifra(c.vigente.minimo), c.vigente.minimo === null ? "fuera de la simulación" : "simulado"]],
    ["minimo-real", "Saldo mínimo · real", () => ["—", "real: no disponible"]],
    ["minimo-desviacion", "Saldo mínimo · desviación frente al original", (c) => [cifra(c.desviacion.minimo.valor), BASE_DESV[c.desviacion.minimo.base]]],
  ];
  const GRUPOS = [["Ingresos", 0, 2], ["Gastos", 2, 4], ["Resultado", 4, 9], ["Saldo máximo", 9, 13], ["Saldo mínimo", 13, 17]];

  function cabecera(col) {
    const titulo = esc(nombre(col.key));
    const estado = `<small>${esc(estadoMes(col))}</small>`;
    if (!col.existe) return `<th scope="col" data-control-meses-col="${esc(col.key)}" data-sin-datos>${titulo}${estado}</th>`;
    const actual = col.elegido ? ' aria-current="true"' : "";
    return `<th scope="col" data-control-meses-col="${esc(col.key)}"${col.elegido ? " data-elegido" : ""}>
      <button type="button" class="e19-btn e19-btn-secondary" data-control-comparar-mes="${esc(col.key)}"${actual}>${titulo}</button>${estado}</th>`;
  }

  /** La tabla. `clave` es el mes que enseña el bloque de un mes (el del selector). */
  function html(clave) {
    if (!MES.test(String(clave || ""))) return "";
    const cols = modelo(clave);
    const fila = ([id, rotulo, valor]) => `<tr data-control-meses-fila="${id}"><th scope="row">${esc(rotulo)}</th>${cols
      .map((c) => (c.existe ? celda(...valor(c), id) : celda("—", "sin datos", id))).join("")}</tr>`;
    const cuerpos = GRUPOS.map(([grupo, desde, hasta]) => `<tbody data-control-meses-grupo="${esc(grupo)}">${FILAS.slice(desde, hasta).map(fila).join("")}</tbody>`).join("");
    const rango = `${nombre(cols[0].key)} a ${nombre(cols.at(-1).key)}`;
    return `<section class="control-meses" aria-labelledby="controlMesesTitulo" data-control-meses>
      <h4 id="controlMesesTitulo" class="control-ref-titulo">Comparar meses · ${esc(rango)}</h4>
      <p class="e19-kpi-note">El mes elegido y los dos anteriores, con las mismas cifras que el bloque de un mes. Pulsa un mes para verlo arriba.</p>
      <div class="control-meses-scroll" role="region" aria-labelledby="controlMesesCaption" tabindex="0">
        <table class="control-meses-tabla">
          <caption id="controlMesesCaption">Previsión vigente, real y original de ${esc(rango)}</caption>
          <thead><tr><th scope="col">Cifra</th>${cols.map(cabecera).join("")}</tr></thead>
          ${cuerpos}
        </table>
      </div>
      <p class="e19-kpi-note">Previsión vigente: plan guardado, sin borradores. Real: solo partidas con dato real («N de M»); el guion es falta de dato, no cero. Desviación: real cerrado − original con el mes cerrado y todas sus partidas con dato real; si no, vigente − original. Variación: la misma base en los dos meses. Los saldos máximo y mínimo son simulados; el real no está disponible porque la app no guarda el saldo diario real.</p>
    </section>`;
  }

  return Object.freeze({ COLUMNAS, mesAnterior, meses, variacion, modelo, html });
});
