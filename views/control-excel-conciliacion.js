/** Control · Como en Excel. Consulta de un mes sin acceso al plan ni al almacenamiento. */
(function attachControlExcelConciliacion(root) {
  "use strict";

  const rangos = [
    { fila: 39, desde: 15, hasta: 38 },
    { fila: 58, desde: 41, hasta: 57 },
    { fila: 90, desde: 61, hasta: 89 },
  ];

  function centimos(importe) {
    if (!Number.isFinite(importe)) return null;
    const valor = Math.round((Math.abs(importe) + Number.EPSILON) * 100);
    return Number.isSafeInteger(valor) ? Math.sign(importe) * valor || 0 : null;
  }

  // Un conjunto vacío o con algún importe desconocido no equivale a cero.
  function total(partidas) {
    if (!partidas.length) return null;
    let suma = 0;
    for (const partida of partidas) {
      const valor = centimos(partida.firmado);
      if (valor === null || !Number.isSafeInteger(suma + valor)) return null;
      suma += valor;
    }
    return suma / 100;
  }

  /**
   * Recibe gastos guardados en euros, en el signo del plan, y correspondencias explícitas.
   * Las etiquetas, la sección y el orden no intervienen en la asignación.
   * El plan conserva todas sus líneas. La fila 98 solo suma las asignaciones inequívocas.
   */
  function conciliar(partidas = []) {
    const grupos = rangos.map(rango => ({ ...rango, partidas: [] }));
    const excluidas = [], sinAsignar = [], duplicadas = [];
    const claves = new Map(), filas = new Map();
    const lineas = partidas.map(partida => {
      const key = typeof partida.key === "string" ? partida.key.trim() : "";
      const fila = Number.isSafeInteger(partida.fila) ? partida.fila : null;
      const valor = centimos(partida.importe);
      if (key) claves.set(key, (claves.get(key) || 0) + 1);
      if (fila !== null) filas.set(fila, (filas.get(fila) || 0) + 1);
      return { ...partida, key, fila, firmado: valor === null ? null : -valor / 100 || 0, motivo: null };
    });

    // Dos pasadas para apartar también la primera aparición de cada conflicto.
    for (const partida of lineas) {
      const { key, fila } = partida;
      const grupo = grupos.find(g => fila >= g.desde && fila <= g.hasta);
      if (claves.get(key) > 1 || ((grupo || fila === 96) && filas.get(fila) > 1)) {
        partida.motivo = claves.get(key) > 1 ? "clave" : "fila";
        duplicadas.push(partida);
      } else if (!key || (!grupo && fila !== 96)) {
        partida.motivo = !key ? "sin-clave" : fila === null ? "sin-fila" : "fuera-de-rango";
        sinAsignar.push(partida);
      } else if (fila === 96) {
        excluidas.push(partida);
      } else {
        grupo.partidas.push(partida);
      }
    }

    for (const grupo of grupos) grupo.total = total(grupo.partidas);
    const total98 = total(grupos.flatMap(grupo => grupo.partidas));
    const totalPlan = total(lineas);
    const diferencia = totalPlan === null || total98 === null ? null
      : total([{ firmado: totalPlan }, { firmado: -total98 }]);
    const completa = diferencia !== null && grupos.every(grupo => grupo.total !== null)
      && !sinAsignar.length && !duplicadas.length;
    return { grupos, excluidas, sinAsignar, duplicadas, total98, totalPlan, diferencia, completa };
  }

  const api = { conciliar };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceControlExcelConciliacion = api;
})(globalThis);
