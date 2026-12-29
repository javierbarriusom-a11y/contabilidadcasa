"use strict";

// G2-c aislado. Solo prepara una copia de appStatePayload({includeCanonical:false}).
// El llamante aporta la revisión del libro observado y las dos versiones de la
// transacción. Antes de persistir habrá que volver a comprobar el turno y la
// revisión en el almacén, no usar esta copia como autorización para escribir.
(function conectar(root, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./pestana-lectura.js"));
  else root.FinanceAplicarSaldos = fabrica(root.FinanceLecturaPestana);
})(globalThis, function crear(lectura) {
  const bloqueo = (motivo) => ({ estado: "bloqueado", motivo });
  const importes = ["manualInitialCash", "manualCaixaBalance", "manualMediolanumBalance", "efectivoBalance"];
  const conocidos = new Set(["balanceDate", "balanceMode", ...importes]);
  const extras = (v) => Object.fromEntries(Object.entries(v).filter(([k]) => !conocidos.has(k)));
  function igual(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    const claves = Object.keys(a);
    return claves.length === Object.keys(b).length && claves.every((k) => Object.hasOwn(b, k) && igual(a[k], b[k]));
  }

  function centimos(n) {
    const c = Math.round(n * 100);
    return Number.isSafeInteger(c) && c / 100 === n ? c : NaN;
  }

  function compatible(antes, despues) {
    if (!igual(extras(antes), extras(despues))) return false;
    for (const k of importes) {
      // No deducir ceros ni borrar importes declarados al recibir una ficha parcial.
      if (Number.isFinite(antes[k]) && !Number.isFinite(despues[k])) return false;
      if (Number.isFinite(despues[k]) && !Number.isSafeInteger(centimos(despues[k]))) return false;
    }
    const { manualCaixaBalance: a, manualMediolanumBalance: b, manualInitialCash: total } = despues;
    // En automático las cifras manuales son referencias, no el saldo de hoy.
    // Si solo se declaró un banco, la app también puede tener un total estimado.
    return despues.balanceMode !== "manual" || !Number.isFinite(a) || !Number.isFinite(b) ||
      centimos(a) + centimos(b) === centimos(total);
  }

  function preparar({ estado, ambito, fotoCapital, anterior, siguiente } = {}) {
    try {
      if (![anterior, siguiente].every((v) => v?.unidad === "balanceSettings" &&
        ["titular", "libro", "generacion"].every((k) => v[k] === ambito?.[k]))) return bloqueo("ambito");
      if (ambito?.revision !== anterior.revision || typeof siguiente.revision !== "string" ||
          !siguiente.revision.trim() || siguiente.revision === anterior.revision) return bloqueo("revision");
      const inicial = lectura.leer({ estado, ambito, fotoCapital });
      if (inicial.estado !== "leida") return inicial;
      if (!igual(inicial.unidades.balanceSettings.dato, anterior.dato)) return bloqueo("revisar");
      if (siguiente.dato?.estado !== "valor") return bloqueo("dato");
      const copia = structuredClone(estado);
      copia.balanceSettings = structuredClone(siguiente.dato.valor);
      const revision = siguiente.revision;
      const final = lectura.leer({ estado: copia, ambito: { ...ambito, revision }, fotoCapital });
      if (final.estado !== "leida") return final;
      if (!igual(final.unidades.balanceSettings.dato, siguiente.dato) ||
          !compatible(estado.balanceSettings, copia.balanceSettings)) return bloqueo("saldo");
      return { estado: "preparada", copia, revision };
    } catch { return bloqueo("dato"); }
  }

  return { preparar };
});
