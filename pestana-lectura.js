"use strict";

// G2-c aislado. Leer una instantánea JSON completa de appStatePayload({includeCanonical:false}).
// El llamante acredita titular, libro, generación y revisión de origen. La foto
// local se lee aparte en el mismo turno. null significa ausencia comprobada,
// nunca un fallo al leer. No se envían a la nube las fichas ni sus dependencias.
(function conectar(root, crear) {
  if (typeof module === "object" && module.exports) {
    module.exports = crear(require("./pestana-tres-versiones.js"), require("./pestana-contratos.js"));
  } else root.FinanceLecturaPestana = crear(root.FinanceTresVersiones, root.FinanceContratosPestana);
})(globalThis, function crear(general, contratos) {
  const bloqueo = (motivo) => ({ estado: "bloqueado", motivo });
  const texto = (s) => typeof s === "string" && s.trim().length > 0;
  const mapa = (x) => x && typeof x === "object" && Object.getPrototypeOf(x) === Object.prototype;
  const foto = "debt-capital-snapshot-at-close";
  const camposPlan = ["budgets", "budgetPartidaOverrides", "budgetSurplusChoices"];
  const camposDeuda = ["debtContracts", "debtLiquidations", "debtContractOverrides", "debtContractCustomEntries",
    "debtContractHiddenExampleIds", "debtRoadmapState", "decisionEvents", "monthClosures"];
  const compartidos = ["incomeActuals", "expenseActuals", "movementMappings", "movementActionTypes",
    "seriesOverrides", "rowLabelOverrides", "customPlanningRows", "deletedPlanningRows", "savingsPlan"];
  const listas = new Set(["budgets", "debtContracts", "debtLiquidations", "debtContractCustomEntries",
    "debtContractHiddenExampleIds", "decisionEvents", "monthClosures", "customPlanningRows"]);
  const seleccionar = (estado, campos) => Object.fromEntries(campos.map((k) => [k, estado[k]]));

  function saldoValido(saldo) {
    // En el primer arranque es {}. Los bancos no declarados pueden faltar
    // incluso en manual. No sustituir un vacío por cero ni sumar el efectivo.
    if (!mapa(saldo)) return false;
    if (!Object.keys(saldo).length) return true;
    if (!["auto", "manual"].includes(saldo.balanceMode) || !/^\d{4}-\d{2}-\d{2}$/.test(saldo.balanceDate)) return false;
    if (new Date(saldo.balanceDate).toISOString().slice(0, 10) !== saldo.balanceDate) return false;
    return ["manualCaixaBalance", "manualMediolanumBalance", "manualInitialCash", "efectivoBalance"].every((k) =>
      !Object.hasOwn(saldo, k) || saldo[k] === null || saldo[k] === "" || Number.isFinite(saldo[k]));
  }

  function leer({ estado, ambito, fotoCapital } = {}) {
    try {
      if (!mapa(ambito) || !["titular", "libro", "generacion", "revision"].every((k) => texto(ambito[k])) ||
          estado?.sourceWorkbook !== ambito.libro) return bloqueo("ambito");
      if (estado.version !== 1 || !saldoValido(estado.balanceSettings) || !mapa(estado.localStores) ||
        (fotoCapital !== null && !mapa(fotoCapital))) return bloqueo("incompleta");
      for (const k of [...camposPlan, ...camposDeuda, ...compartidos]) {
        if (!Object.hasOwn(estado, k) || !(listas.has(k) ? Array.isArray : mapa)(estado[k])) return bloqueo("incompleta");
      }
      const origen = seleccionar(ambito, ["titular", "libro", "generacion", "revision"]);
      const dependencias = seleccionar(estado, compartidos);
      const referencias = Object.fromEntries(Object.entries(estado.localStores).filter(([k]) =>
        /^(plan-optimo-|deuda-cierres$|month-close-balances$|cierre-|prevision-ajustes$)/.test(k)));
      if (!Object.values(referencias).every(texto)) return bloqueo("almacen");
      const valores = {
        balanceSettings: estado.balanceSettings,
        presupuestos: seleccionar(estado, camposPlan),
        "contratos-pagos-cierres": { ...seleccionar(estado, camposDeuda), ...dependencias, referencias, [foto]: fotoCapital },
      };
      const unidades = {};
      for (const [unidad, valor] of Object.entries(valores)) {
        const version = { ...origen, unidad, dato: { estado: "valor", valor } };
        const motor = unidad === "contratos-pagos-cierres" ? contratos : general;
        const resultado = motor.resolver({ base: version, local: version, guardada: version });
        if (resultado.estado !== "propuesta") return bloqueo(resultado.motivo || "incompleta");
        unidades[unidad] = Object.freeze({ ...version, dato: resultado.dato });
      }
      return Object.freeze({ estado: "leida", unidades: Object.freeze(unidades) });
    } catch { return bloqueo("dato"); }
  }

  // Presupuesto y cierre dependen de los mismos movimientos. Las tres fichas
  // no son permisos para aplicar cambios independientes sobre un conjunto distinto.
  function preparar(unidad, base, local, guardada) {
    const fotos = [base, local, guardada];
    const nombres = ["balanceSettings", "presupuestos", "contratos-pagos-cierres"];
    if (!nombres.includes(unidad)) return bloqueo("unidad");
    for (const f of fotos) {
      if (f?.estado !== "leida" || !mapa(f.unidades)) return bloqueo("incompleta");
      const origen = f.unidades[unidad];
      for (const nombre of nombres) {
        const version = f.unidades[nombre];
        if (!origen || version?.unidad !== nombre || version.dato?.estado !== "valor" ||
            !mapa(version.dato.valor)) return bloqueo("incompleta");
        if (!["titular", "libro", "generacion", "revision"].every((k) =>
          texto(origen[k]) && origen[k] === version[k])) return bloqueo("ambito");
      }
    }
    const [b, l, g] = fotos.map((f) => f.unidades[unidad]);
    if (b.revision !== l.revision || !["titular", "libro", "generacion"].every((k) => b[k] === l[k] && b[k] === g[k])) return bloqueo("ambito");
    if (unidad === "presupuestos" || unidad === "contratos-pagos-cierres") {
      const dependencia = unidad === "presupuestos" ? "contratos-pagos-cierres" : "presupuestos";
      const valores = fotos.map((f) => JSON.stringify(f.unidades[dependencia].dato));
      if (new Set(valores).size > 1) return bloqueo("dependencias");
    }
    return { estado: "preparada", base: b, local: l, guardada: g };
  }
  return { leer, preparar };
});
