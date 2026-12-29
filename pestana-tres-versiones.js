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

  // G2-c. Se entregan juntos los tres almacenes de presupuesto, nunca por
  // separado. upsert regenera id y appliedAt. La identidad es categoría y periodo.
  const campos = { monthly: "monthYear", weekly: "weekKey", annual: "year", quarterly: "quarterKey", semester: "semesterKey" };
  const esMes = (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
  const objeto = (v) => v && typeof v === "object" && !Array.isArray(v);
  const texto = (v) => typeof v === "string" && v.trim();
  const clave = (...partes) => JSON.stringify(partes);

  function indexarPresupuesto({ estado, valor }) {
    const schema = typeof require === "function" ? require("./canonical-budget-schema.js") : globalThis.FinanceCanonicalBudgetSchema;
    if (!schema?.CanonicalBudgetSchema?.validate || estado !== "valor" || !objeto(valor) || Object.keys(valor).length !== 3 ||
      !Array.isArray(valor.budgets) || !objeto(valor.budgetPartidaOverrides) || !objeto(valor.budgetSurplusChoices)) return null;
    const filas = new Map(), ids = new Set();
    for (const b of valor.budgets) {
      if (b.id != null) {
        if (!texto(b.id) || ids.has(b.id)) return null;
        ids.add(b.id);
      }
      const periodo = b.period ?? "monthly";
      if (!Object.hasOwn(campos, periodo) || !schema.CanonicalBudgetSchema.validate(b) ||
        !Number.isSafeInteger(centimos(b.amountCap)) || (periodo === "monthly" && !esMes(b.monthYear))) return null;
      const id = clave("tope", b.categoryId, periodo, b[campos[periodo]]);
      if (filas.has(id)) return null;
      filas.set(id, b);
    }
    for (const [serie, categoria] of Object.entries(valor.budgetPartidaOverrides)) {
      if (!texto(serie) || !texto(categoria)) return null;
      filas.set(clave("partida", serie), categoria);
    }
    for (const [mes, destinos] of Object.entries(valor.budgetSurplusChoices)) {
      if (!esMes(mes) || !objeto(destinos)) return null;
      filas.set(clave("mes", mes), true);
      for (const [categoria, d] of Object.entries(destinos)) {
        if (!texto(categoria) || !["flexible", "ahorro-fijo", "holgura"].includes(d?.choice) ||
          !Number.isSafeInteger(centimos(d.amount)) || d.amount < 0) return null;
        filas.set(clave("destino", categoria, mes), d);
      }
    }
    return filas;
  }

  function dependencias(base, rama) {
    const cambios = new Set();
    const afectados = new Set();
    const categorias = new Set();
    let origenDesconocido = false;
    for (const id of new Set([...base.keys(), ...rama.keys()])) {
      if (igual(base.get(id), rama.get(id))) continue;
      cambios.add(id);
      const [tipo, nombre, periodo] = JSON.parse(id);
      if (tipo === "mes") continue;
      afectados.add(id);
      if (tipo === "partida") {
        // Sin override, la categoría implícita depende de la clasificación de la partida.
        for (const lado of [base, rama]) {
          if (lado.has(id)) categorias.add(lado.get(id));
          else origenDesconocido = true;
        }
      }
      if (tipo === "destino") {
        afectados.add(clave("tope", nombre, "monthly", periodo));
        if ([base, rama].some((lado) => lado.get(id)?.choice === "holgura")) {
          const [a, m] = periodo.split("-").map(Number);
          const siguiente = (m === 12 ? a + 1 : a) + "-" + String(m % 12 + 1).padStart(2, "0");
          afectados.add(clave("tope", nombre, "monthly", siguiente));
        }
      }
    }
    return { cambios, afectados, categorias, origenDesconocido };
  }

  function comparteImporte(a, b) {
    for (const id of a.afectados) {
      if (b.afectados.has(id)) return true;
      const [tipo, categoria] = JSON.parse(id);
      if (tipo !== "partida" && (b.origenDesconocido || b.categorias.has(categoria))) return true;
    }
    return false;
  }

  // Dos upserts de la misma decisión pueden regenerar identificador y fecha.
  // Si todas las decisiones son equivalentes se conserva la foto guardada intacta.
  function mismaDecision(a, b) {
    if (a.size !== b.size) return false;
    for (const [id, dato] of a) {
      if (!b.has(id)) return false;
      const [tipo] = JSON.parse(id);
      const contenido = (fila) => {
        if (tipo !== "tope" && tipo !== "destino") return fila;
        const { appliedAt, ...valor } = fila;
        if (tipo === "tope") delete valor.id;
        return valor;
      };
      if (!igual(contenido(dato), contenido(b.get(id)))) return false;
    }
    return true;
  }

  // handleBudgetEnvelopeTransfer guarda los dos topes en un único saveBudgets,
  // sin id de traspaso. Nunca aceptar parcialmente una rama que toca el mismo
  // origen o destino. Se pregunta por el conjunto si no se demuestra independencia.
  function combinarPresupuestos([base, local, guardada]) {
    const a = dependencias(base, local);
    const b = dependencias(base, guardada);
    if (comparteImporte(a, b) || comparteImporte(b, a)) return null;
    const union = new Map(guardada);
    for (const id of a.cambios) {
      if (local.has(id)) union.set(id, local.get(id));
      else union.delete(id);
    }
    const budgets = [], partidas = [], meses = new Map();
    for (const [id, dato] of union) {
      const [tipo, nombre, mes] = JSON.parse(id);
      if (tipo === "tope") budgets.push(dato);
      if (tipo === "partida") partidas.push([nombre, dato]);
      if (tipo === "mes" && !meses.has(nombre)) meses.set(nombre, []);
      if (tipo === "destino") {
        if (!meses.has(mes)) meses.set(mes, []);
        meses.get(mes).push([nombre, dato]);
      }
    }
    const budgetSurplusChoices = Object.fromEntries(Array.from(meses, ([m, pares]) => [m, Object.fromEntries(pares)]));
    return copiar({ estado: "valor", valor: { budgets, budgetPartidaOverrides: Object.fromEntries(partidas), budgetSurplusChoices } });
  }

  function resolver(entrada) {
    const { base, local, guardada } = entrada || {};
    if (!mismoAmbito(base, local) || !mismoAmbito(base, guardada)) return bloqueo("ambito");
    if (![base, local, guardada].every(revisionValida) || base.revision !== local.revision) return bloqueo("revision");
    let datos;
    try { datos = [base, local, guardada].map(ficha); } catch { return bloqueo("dato"); }
    let presupuestos;
    if (base.unidad === "presupuestos") {
      try { presupuestos = datos.map(indexarPresupuesto); } catch { return bloqueo("dato"); }
      if (presupuestos.includes(null)) return bloqueo("dato");
    }
    const [b, l, g] = datos;
    const proponer = (dato) => ({ estado: "propuesta", dato, revision: guardada.revision });
    if (igual(l, g) || igual(b, l)) return proponer(g);
    if (igual(b, g)) return proponer(l);
    if (presupuestos && mismaDecision(presupuestos[1], presupuestos[2])) return proponer(g);
    const combinacion = presupuestos && combinarPresupuestos(presupuestos);
    if (combinacion && indexarPresupuesto(combinacion)) return proponer(combinacion);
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
