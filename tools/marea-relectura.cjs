"use strict";

// Una sola lectura por vista. Las filas del motor son registros de datos
// mutables. Comparar también eventos y puntos internos, incluso sin cambiar de array.
module.exports = function relectura(proyectar) {
  let ultima;
  function iguales(a, b) {
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a) && a.length !== b.length) return false;
    const claves = Object.keys(a);
    if (claves.length !== Object.keys(b).length) return false;
    for (const k of claves) {
      if (!Object.hasOwn(b, k) || !iguales(a[k], b[k])) return false;
    }
    return true;
  }
  let sesion, hogar;
  function leer(rows, today, corte, motor, hoy) {
    if (!sesion || !hogar) return rows;
    const entrada = { today, corte, hoy };
    if (ultima && ultima.rows === rows && ultima.motor === motor &&
        iguales(entrada, ultima.entrada) && iguales(rows, ultima.copia)) return ultima.resultado;
    ultima = undefined;
    const resultado = proyectar(rows, today, corte, motor, hoy);
    if (resultado !== rows) {
      const foto = structuredClone({ entrada, copia: rows });
      ultima = { ...foto, rows, motor, resultado };
    }
    return resultado;
  }
  // Referencias opacas del ensayo, sin nombres ni credenciales.
  leer.contexto = (turno, casa) => {
    if (sesion !== turno || hogar !== casa) ultima = undefined;
    if (!turno || !casa) {
      sesion = hogar = undefined;
      return;
    }
    sesion = turno;
    hogar = casa;
  };
  return leer;
};
