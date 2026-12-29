"use strict";

// G2-c (#975). Aislado de la app. Cada versión representa una unidad COMPLETA,
// incluidas sus dependencias. El llamante identifica la unidad antes de comparar.
// La local lleva la revisión de la que partió. La guardada, la que se acaba de leer.
// Un resultado es una propuesta para validar bajo el turno exclusivo, nunca una escritura.
(function conectar(root, fabrica) {
  const api = fabrica();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceTresVersiones = api;
})(globalThis, function crear() {
  const ambito = ["titular", "libro", "generacion", "unidad"];
  const bloqueo = (motivo) => ({ estado: "bloqueado", motivo });
  const mismoAmbito = (a, b) => ambito.every((k) =>
    typeof a?.[k] === "string" && a[k].trim() && a[k] === b?.[k]);
  const revisionValida = (v) => typeof v?.revision === "string" && v.revision.trim();

  // Solo JSON de disco. No convertir NaN en null, ni quitar claves con undefined.
  function copiar(x) {
    if (x === null || typeof x === "string" || typeof x === "boolean" || Number.isFinite(x)) return x;
    if (Array.isArray(x)) return Object.freeze(Array.from(x, copiar));
    if (x && typeof x === "object" && Object.getPrototypeOf(x) === Object.prototype) {
      return Object.freeze(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, copiar(v)])));
    }
    throw new TypeError("Dato no representable");
  }

  function ficha(v) {
    const dato = v.dato;
    if (dato.estado === "valor" && Object.hasOwn(dato, "valor") && Object.keys(dato).length === 2) return copiar(dato);
    if (["ausente", "borrado"].includes(dato.estado) && Object.keys(dato).length === 1) return copiar(dato);
    throw new TypeError("Falta el estado del dato");
  }

  function igual(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    const claves = Object.keys(a);
    return claves.length === Object.keys(b).length && claves.every((k) => Object.hasOwn(b, k) && igual(a[k], b[k]));
  }

  const bancos = ["manualCaixaBalance", "manualMediolanumBalance"];
  function centimos(n) {
    if (!Number.isFinite(n)) return NaN;
    const c = Math.round(n * 100);
    return Number.isSafeInteger(c) && c / 100 === n ? c : NaN;
  }

  // saveBalanceSettings comparte fecha, modo y total. No deducir ningún
  // importe ausente. El efectivo y cualquier otra propiedad deben seguir iguales.
  function combinarBancos(datos) {
    if (!datos.every((d) => d.estado === "valor" && d.valor?.balanceMode === "manual" && typeof d.valor.balanceDate === "string" && d.valor.balanceDate.trim())) return null;
    const [base, local, guardada] = datos.map((d) => d.valor);
    const resto = ({ manualCaixaBalance, manualMediolanumBalance, manualInitialCash, ...otros }) => otros;
    if (!igual(resto(base), resto(local)) || !igual(resto(base), resto(guardada))) return null;
    for (const v of [base, local, guardada]) {
      const suma = centimos(v[bancos[0]]) + centimos(v[bancos[1]]);
      if (suma !== centimos(v.manualInitialCash)) return null;
    }
    const resultado = { ...base };
    for (const k of bancos) {
      if ((base[k] === local[k]) === (base[k] === guardada[k])) return null;
      resultado[k] = base[k] === local[k] ? guardada[k] : local[k];
    }
    const total = centimos(resultado[bancos[0]]) + centimos(resultado[bancos[1]]);
    resultado.manualInitialCash = total / 100;
    return centimos(resultado.manualInitialCash) === total ? copiar({ estado: "valor", valor: resultado }) : null;
  }

  function resolver({ base, local, guardada }) {
    if (!mismoAmbito(base, local) || !mismoAmbito(base, guardada)) return bloqueo("ambito");
    if (![base, local, guardada].every(revisionValida) || base.revision !== local.revision) return bloqueo("revision");
    let datos;
    try { datos = [base, local, guardada].map(ficha); } catch { return bloqueo("dato"); }
    const [b, l, g] = datos;
    const proponer = (dato) => ({ estado: "propuesta", dato, revision: guardada.revision });
    if (igual(l, g) || igual(b, l)) return proponer(g);
    if (igual(b, g)) return proponer(l);
    const saldo = base.unidad === "balanceSettings" && combinarBancos(datos);
    if (saldo) return proponer(saldo);
    // El diálogo conserva la foto original. Un tercer cambio invalida la elección,
    // aunque la revisión nominal no haya avanzado o el contenido se haya repuesto.
    const origen = Object.fromEntries(ambito.map((k) => [k, base[k]]));
    const revision = guardada.revision;
    function elegir(opcion, actual) {
      if (!mismoAmbito(origen, actual)) return bloqueo("ambito");
      if (actual.revision !== revision) return bloqueo("revisar");
      try { if (!igual(g, ficha(actual))) return bloqueo("revisar"); } catch { return bloqueo("dato"); }
      if (!["local", "guardada"].includes(opcion)) return bloqueo("opcion");
      return { estado: "propuesta", dato: opcion === "local" ? l : g, revision };
    }
    return { estado: "conflicto", base: b, local: l, guardada: g, elegir };
  }
  return { resolver };
});
