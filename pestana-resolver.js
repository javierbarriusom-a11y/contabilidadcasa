"use strict";

// G2-c aislado. Cada vista sirve para una sola revisión. El llamante conserva
// su edición pendiente hasta recibir «guardada» y retira la vista al salir.
// Cancelar no escribe ni borra el borrador. La conexión pertenece al llamante.
(function conectar(root, fabrica) {
  if (typeof module === "object" && module.exports) {
    module.exports = fabrica(require("./pestana-tres-versiones.js"), require("./pestana-contratos.js"));
  } else root.FinanceResolverPestana = fabrica(root.FinanceTresVersiones, root.FinanceContratosPestana);
})(globalThis, function crear(general, contratos) {
  const bloqueo = (motivo) => ({ estado: "bloqueado", motivo });
  async function abrir({ almacen, base, local, permite }) {
    const autorizado = () => {
      try { return permite() === true; } catch { return false; }
    };
    if (!autorizado()) return bloqueo("acceso");
    const motor = base?.unidad === "contratos-pagos-cierres" ? contratos : general;
    if (!motor?.resolver) return bloqueo("comparador");
    let partida, edicion;
    try {
      partida = structuredClone(base);
      edicion = structuredClone(local);
    } catch { return bloqueo("dato"); }

    async function consultar(actualizada) {
      if (!autorizado()) return bloqueo("acceso");
      let lectura;
      try { lectura = await almacen.leer(); } catch { return bloqueo("almacen"); }
      if (!autorizado()) return bloqueo("acceso");
      if (lectura.estado !== "leida") return lectura;
      const entrada = { base: partida, local: edicion, guardada: lectura.version };
      const resultado = motor.resolver(entrada);
      if (resultado.estado === "bloqueado") return resultado;
      const conflicto = resultado.estado === "conflicto";
      let estado = "abierta";
      function comprobar() {
        if (!autorizado()) estado = "acceso";
        return estado === "abierta" ? null : bloqueo(estado);
      }
      function cancelar() {
        const error = comprobar();
        if (error) return error;
        estado = "cancelada";
        return { estado };
      }
      async function revisar() {
        const error = comprobar();
        if (error) return error;
        estado = "caducada";
        return consultar(true);
      }
      async function elegir(opcion) {
        const error = comprobar();
        if (error) return error;
        if (conflicto) {
          // Impide ofrecer un guardado para cierres que necesitan conciliación.
          const seleccion = resultado.elegir(opcion, entrada.guardada);
          if (seleccion.estado !== "propuesta") return seleccion;
        } else if (opcion !== "propuesta") return bloqueo("opcion");
        estado = "guardando";
        let respuesta;
        try { respuesta = await almacen.guardar({ ...entrada, opcion }); }
        catch { respuesta = bloqueo("almacen"); }
        estado = "caducada";
        if (!autorizado()) return bloqueo("acceso");
        // No repetir la elección anterior, aunque la nueva decisión sea automática.
        if (respuesta.estado === "bloqueado" && respuesta.motivo === "revisar") return consultar(true);
        return respuesta;
      }
      return Object.freeze({
        estado: resultado.estado, revision: entrada.guardada.revision, actualizada,
        base: structuredClone(partida.dato), local: structuredClone(edicion.dato),
        guardada: structuredClone(entrada.guardada.dato),
        propuesta: conflicto ? null : resultado.dato,
        cancelar, revisar, elegir,
      });
    }
    return consultar(false);
  }
  return { abrir };
});
