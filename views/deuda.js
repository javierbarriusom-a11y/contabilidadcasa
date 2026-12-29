// PERF-1 (FASE 6, escala #2): código exclusivo de las vistas "deuda-comparar", "deuda-ruta",
// "deuda-contratos" y "deuda-simulador", extraído de app.js. Se carga bajo demanda (ver
// loadViewChunk() en app.js) la primera vez que se visita cualquiera de las cuatro — es un solo
// fragmento porque comparten helpers entre sí (renderDeudaCompararModes/renderDeudaRuta/
// renderDeudaContratos), no cuatro. <script> clásico, no módulo ES: sus declaraciones de nivel
// superior aterrizan en el mismo scope global de siempre. Lo que otras vistas necesitan
// (debtAmortizationSchedule para Análisis; saveDebtCapitalSnapshotAtClose/debtCapitalCuadre para
// Cierre) se quedó en app.js.

function renderDeudaCompararModes() {
  const contractSelect = qs("deudaCompararModeContract");
  const modeSelect = qs("deudaCompararModeSelect");
  const fieldsBox = qs("deudaCompararModeFields");
  const resultBox = qs("deudaCompararModeResult");
  const compareBody = qs("deudaCompararModeCompareBody");
  const applyButton = qs("deudaCompararModeApply");
  if (!contractSelect || !modeSelect || !fieldsBox || !resultBox) return;

  const contracts = escenarioMotorDebtOptions();
  if (!contracts.length) {
    contractSelect.innerHTML = '<option value="">Sin deudas vivas</option>';
    modeSelect.innerHTML = "";
    fieldsBox.innerHTML = "";
    resultBox.innerHTML = '<p class="e19-kpi-note">Sin deudas vivas: no hay ningún contrato al que aplicar un modo.</p>';
    if (compareBody) compareBody.innerHTML = "";
    if (applyButton) applyButton.disabled = true;
    return;
  }
  if (!debtModeContractId || !contracts.some((contract) => contract.id === debtModeContractId)) {
    debtModeContractId = contracts[0].id;
  }
  const contract = debtModeSelectedContract();
  const def = debtModeDefById(debtModeId);

  if (document.activeElement !== contractSelect) contractSelect.innerHTML = debtModeContractOptionsHtml(contracts, debtModeContractId);
  if (!modeSelect.childElementCount) {
    modeSelect.innerHTML = DEBT_MODE_DEFINITIONS.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.label)}</option>`).join("");
  }
  if (document.activeElement !== modeSelect) modeSelect.value = debtModeId;

  const baseInput = escenarioMotorBaseInput();
  if (!fieldsBox.contains(document.activeElement)) {
    const campos = debtModeVisibleCampos(def);
    const values = debtModeEffectiveValues();
    fieldsBox.innerHTML = campos
      .map((field) =>
        escenarioMotorFieldHtml(field, baseInput.months, values, {
          idPrefix: "debtModeField",
          dataAttr: "data-debt-mode-field",
          wrapAttr: "data-debt-mode-field-wrap",
        })
      )
      .join("");
  }

  const reserveValue = debtStrategyReserveValue;
  const activeResult = debtModeResultForContract(contract, def, debtModeEffectiveValues(), baseInput, reserveValue);
  if (!activeResult.available) {
    resultBox.innerHTML = `<p class="e19-kpi-note is-warn">${escapeHtml(debtModeUnavailableNote(contract, activeResult))}</p>`;
    if (applyButton) applyButton.disabled = true;
  } else {
    const info = escenarioMotorResultInfo(activeResult.resultado?.resultado);
    resultBox.innerHTML = `
      <div><span>Mes resuelto</span><strong>${escapeHtml(activeResult.mesResuelto ? escenarioMotorMonthLabel(activeResult.mesResuelto) : "—")}</strong></div>
      <div><span>Coste</span><strong>${escapeHtml(escenarioMotorDecisionAmountText(activeResult.decision))}</strong></div>
      <div><span>Caja mínima</span><strong>${money(activeResult.cajaMinima ?? 0, true)}</strong></div>
      <div><span>Resultado</span><strong><span class="e19-badge ${info.badge}">${escapeHtml(info.text)}</span></strong></div>
    `;
    if (applyButton) applyButton.disabled = !activeResult.viable;
  }

  // D-6 · los ocho a la vez sobre el mismo contrato. El modo activo usa sus valores editados en el
  // formulario de arriba (para que la fila se mueva mientras se teclea); el resto usa sus propios
  // valores por defecto, nunca los del modo activo — mezclar importes de un modo en otro daría una
  // comparación que no es la que cada modo ofrecería por sí solo.
  if (compareBody) {
    const planBaseline = debtModePlanBaseline(baseInput, reserveValue);
    const rows = DEBT_MODE_DEFINITIONS.map((item) => {
      const itemValues = item.id === debtModeId ? debtModeEffectiveValues() : debtModeDefaultValues(contract, item);
      const itemResult = debtModeResultForContract(contract, item, itemValues, baseInput, reserveValue);
      return { item, itemResult };
    });
    compareBody.innerHTML = rows
      .map(({ item, itemResult }) => {
        const rowClass = item.id === debtModeId ? ' class="is-active"' : "";
        if (!itemResult.available) {
          return `<tr${rowClass} data-deuda-comparar-mode-row="${escapeHtml(item.id)}">
            <td>${escapeHtml(item.label)}</td>
            <td colspan="5">${escapeHtml(debtModeUnavailableNote(contract, itemResult))}</td>
            <td><button type="button" class="e19-btn e19-btn-secondary" data-deuda-comparar-mode-usar="${escapeHtml(item.id)}">Usar</button></td>
          </tr>`;
        }
        return `<tr${rowClass} data-deuda-comparar-mode-row="${escapeHtml(item.id)}">
          <td>${escapeHtml(item.label)}</td>
          ${debtModeIndicatorsHtml(item, itemResult, contract, planBaseline)}
          <td><button type="button" class="e19-btn e19-btn-secondary" data-deuda-comparar-mode-usar="${escapeHtml(item.id)}">Usar</button></td>
        </tr>`;
      })
      .join("");
    renderDeudaCompararModeInsight(rows, contract);
  }
}

// D-6: "el plan" es el escenario sin ninguna decisión de deuda — el mismo concepto que "no tocar
// nada" ya usa la comparativa de las cuatro estrategias, aplicado aquí a los ocho modos de un solo
// contrato. Caja mínima es la única cifra directamente comparable contra ese plan (coste y cuota
// del plan son cero/las declaradas por definición, así que se colorean contra el propio contrato:
// coste frente al principal pendiente, cuota resultante frente a la cuota actual).
function debtModePlanBaseline(baseInput, reserveValue) {
  const result = runEscenarioMotor(baseInput, [], debtStrategyEffectiveReserve(reserveValue));
  if (!result || !result.valid) return null;
  const cajaMinima = result.series?.length ? Math.min(...result.series.map((row) => row.totalLiquidity)) : null;
  return { cajaMinima };
}

// La cuota que queda tras cada modo depende del tipo: una amortización única salda del todo (cuota
// futura: 0), refinanciar y retomar pagos declaran su propia cuota nueva, y la fraccionada añade un
// extra mensual sin tocar la cuota declarada del contrato (por eso devuelve la misma, no null: sigue
// siendo una cifra real y comparable, solo que no cambia con este modo).
function debtModeResultingPayment(def, itemResult, contract) {
  const params = itemResult.decision?.params || {};
  if (def.tipoId === "amortizacion") return 0;
  if (def.tipoId === "refinanciacion") return Number.isFinite(Number(params.nuevaCuota)) ? Number(params.nuevaCuota) : null;
  if (def.tipoId === "retomar_pagos") return Number.isFinite(Number(params.cuota)) ? Number(params.cuota) : null;
  if (def.tipoId === "amortizacion_fraccionada") return round2(Number(contract?.currentPayment || 0));
  return null;
}

function debtModeCosteNumeric(def, itemResult) {
  const params = itemResult.decision?.params || {};
  if (def.tipoId === "amortizacion") return round2(Number(params.importe || 0));
  if (def.tipoId === "amortizacion_fraccionada") return round2(Number(params.importeMensual || 0) * Number(params.meses || 0));
  if (def.tipoId === "refinanciacion") return round2(Number(params.nuevoPrincipal || 0));
  if (def.tipoId === "retomar_pagos") return round2(Number(params.cuota || 0));
  return 0;
}

function debtCompareToneClass(comparison) {
  return comparison === "mejor" ? "positive" : comparison === "peor" ? "negative" : "";
}

// Cinco indicadores del criterio: mes resuelto, caja mínima (vs el plan sin decisión), coste (vs el
// principal pendiente: pagar menos que la deuda entera es la única forma honesta de "mejor" sin
// inventar un coste de referencia para el plan, que por definición es cero), cuota resultante (vs
// la cuota actual) y el resultado viable/no viable.
function debtModeIndicatorsHtml(item, itemResult, contract, planBaseline) {
  const info = escenarioMotorResultInfo(itemResult.resultado?.resultado);
  const cajaComparison = planBaseline?.cajaMinima === null || planBaseline?.cajaMinima === undefined
    ? ""
    : (itemResult.cajaMinima ?? 0) >= planBaseline.cajaMinima
      ? "mejor"
      : "peor";
  const principal = Number(contract?.currentPrincipal || 0);
  const coste = debtModeCosteNumeric(item, itemResult);
  const costeComparison = principal > 0 ? (coste < principal ? "mejor" : "peor") : "";
  const cuotaActual = Number(contract?.currentPayment || 0);
  const cuotaResultante = debtModeResultingPayment(item, itemResult, contract);
  const cuotaComparison = cuotaResultante === null ? "" : cuotaResultante < cuotaActual ? "mejor" : cuotaResultante > cuotaActual ? "peor" : "";
  return `
    <td>${escapeHtml(itemResult.mesResuelto ? escenarioMotorMonthLabel(itemResult.mesResuelto) : "—")}</td>
    <td class="${debtCompareToneClass(cajaComparison)}">${money(itemResult.cajaMinima ?? 0, true)}</td>
    <td class="${debtCompareToneClass(costeComparison)}">${money(coste, true)}</td>
    <td class="${debtCompareToneClass(cuotaComparison)}">${cuotaResultante === null ? "—" : money(cuotaResultante, true)}</td>
    <td><span class="e19-badge ${info.badge}">${escapeHtml(info.text)}</span></td>
  `;
}

// D-6: veredicto en prosa que nombra el supuesto principal — mismo patrón que deudaCompararInsight
// para las estrategias, aplicado al modo con mejor caja mínima entre los viables de este contrato.
function renderDeudaCompararModeInsight(rows, contract) {
  const insight = qs("deudaCompararModeInsight");
  if (!insight) return;
  const viable = rows.filter(({ itemResult }) => itemResult.available && itemResult.viable);
  if (!viable.length || !contract) {
    insight.hidden = true;
    return;
  }
  const best = viable.reduce((top, current) => ((current.itemResult.cajaMinima ?? -Infinity) > (top.itemResult.cajaMinima ?? -Infinity) ? current : top));
  insight.hidden = false;
  insight.innerHTML = `<strong>${escapeHtml(best.item.label)} deja la mejor caja mínima para ${escapeHtml(escenarioMotorDebtLabel(contract))}</strong>
    <p>Caja mínima de ${money(best.itemResult.cajaMinima ?? 0, true)}, resuelta en ${escapeHtml(best.itemResult.mesResuelto ? escenarioMotorMonthLabel(best.itemResult.mesResuelto) : "—")}. Supuesto principal: TIN, cuota y plazo son los declarados en el contrato o los que se hayan escrito arriba — cambiarlos cambia esta comparación.</p>`;
}

function handleDeudaCompararModeContractChange(event) {
  debtModeContractId = event.target.value;
  debtModeValues = {};
  renderDeudaCompararModes();
}

function handleDeudaCompararModeSelectChange(event) {
  debtModeId = event.target.value;
  debtModeValues = {};
  renderDeudaCompararModes();
}

function handleDeudaCompararModeFieldChange(event) {
  const key = event.target?.dataset?.debtModeField;
  if (!key) return;
  const def = debtModeDefById(debtModeId);
  const type = escenarioMotorTypeById(def.tipoId);
  const field = type?.campos.find((item) => item.key === key);
  if (!field) return;
  debtModeValues[key] = escenarioMotorReadFieldValue(field, event.target);
  renderDeudaCompararModes();
}

function handleDeudaCompararModeCompareClick(event) {
  const button = event.target.closest("[data-deuda-comparar-mode-usar]");
  if (!button) return;
  debtModeId = button.dataset.deudaCompararModeUsar;
  debtModeValues = {};
  renderDeudaCompararModes();
}

function handleDeudaCompararModeApply() {
  const contract = debtModeSelectedContract();
  const def = debtModeDefById(debtModeId);
  const result = debtModeResultForContract(contract, def, debtModeEffectiveValues(), escenarioMotorBaseInput(), debtStrategyReserveValue);
  if (!result.available || !result.viable) return;
  escenarioMotorDecisions = [{ ...result.decision, id: escenarioMotorNewDecisionId() }];
  escenarioMotorGuardrailValue = debtStrategyReserveValue;
  escenarioMotorNavigate("escenario-aplicar");
}

// La nota al pie de cada tarjeta. Es el único sitio donde se explica por qué una estrategia no
// tiene cifras, así que nunca se queda en blanco cuando falta algo: o dice qué falta, o dice qué
// hace la estrategia, o no dice nada porque no hay nada que advertir.
function debtStrategyStatusNote(entry) {
  if (entry.id === "consolidar") {
    const plan = entry.consolidacion;
    if (!plan || !plan.available) {
      if (plan?.motivo === "cartera") {
        return `Reunificar exige al menos dos deudas vivas; ahora mismo el motor ve ${plan.contracts.length}.`;
      }
      return "Falta la oferta: escribe arriba el TIN y el plazo que te ofrecen y esta estrategia se simula como las otras tres.";
    }
    if (!entry.viable) return "Con esta oferta no hay ningún mes del horizonte en que la reunificación respete la reserva mínima.";
    return `Sustituye ${plan.contracts.length} deudas por un préstamo de ${money(plan.principal, true)} a ${plan.plazo} meses: ${money(plan.cuota, true)} al mes. No exige desembolso.`;
  }
  if (entry.total === 0) return "Referencia: nada cambia.";
  if (entry.viable) return "";
  return `${entry.aplicadas}/${entry.total} decisiones viables en este horizonte.`;
}

function renderDeudaComparar() {
  renderDeudaScreenTabs("deuda-comparar");
  renderDeudaFlowNav("deuda-comparar");
  renderScenarioDependencyNotice("deuda-comparar");
  const grid = qs("deudaCompararGrid");
  if (!grid) return;
  const reserveField = qs("deudaCompararReserve");
  if (debtStrategyReserveValue === null) debtStrategyReserveValue = debtStrategyReserveDefault();
  if (reserveField && document.activeElement !== reserveField) reserveField.value = debtStrategyReserveValue ?? "";
  renderDeudaCompararReserveNote();
  renderDeudaCompararOffer();
  renderDeudaCompararModes();

  const baseInput = escenarioMotorBaseInput();
  const summaries = DEBT_STRATEGY_DEFINITIONS.map((def) => ({ id: def.id, def, ...debtStrategySummary(def.id, baseInput, debtStrategyReserveValue) }));
  const recommendedId = debtStrategyRecommended(summaries);
  // T-5 · sin motor, `costeTotal` y `cajaMinima` valen 0 porque no se ha calculado nada, y «0,00 €»
  // se lee como una respuesta. Junto al aviso rojo sería además contradictorio: se escribe «—».
  const calculado = !missingScenarioDependencies().length;
  const cifra = (value) => (calculado ? money(value ?? 0, true) : "—");

  grid.innerHTML = summaries
    .map((entry) => {
      const isRecommended = entry.id === recommendedId;
      const statusNote = debtStrategyStatusNote(entry);
      // V3-3 · «Consolidar» sin oferta no es una estrategia sin cifras: es una estrategia que no se
      // ha podido simular. Sus KPI se escriben «—» por la misma razón que en modo degradado (T-5):
      // un «0,00 €» ahí se leería como un resultado calculado.
      const sinCalcular = entry.id === "consolidar" && entry.consolidacion && !entry.consolidacion.available;
      const kpi = (value) => (sinCalcular ? "—" : cifra(value));
      return `<article class="e19-card deuda-decidir-strategy-card${isRecommended ? " is-recommended" : ""}">
        ${isRecommended ? '<span class="e19-badge e19-badge-success deuda-decidir-strategy-flag">Recomendada</span>' : ""}
        <h3>${escapeHtml(entry.def.label)}</h3>
        <p class="e19-kpi-note">${escapeHtml(entry.def.desc)}</p>
        <div class="deuda-decidir-strategy-kpis">
          <div><span>Si la aplicáis, libres en</span><strong>${escapeHtml(sinCalcular ? "—" : deudaRutaFechaCorta(entry.libreDeDeuda))}</strong></div>
          <div><span>${escapeHtml(entry.def.costeLabel || DEBT_STRATEGY_COSTE_LABEL)}</span><strong>${kpi(entry.costeTotal)}</strong></div>
          <div><span>Caja mínima</span><strong>${kpi(entry.cajaMinima)}</strong></div>
        </div>
        ${statusNote ? `<p class="e19-kpi-note ${entry.viable && entry.total > 0 ? "" : "is-warn"}">${escapeHtml(statusNote)}</p>` : ""}
        <div class="deuda-decidir-strategy-actions">
          <button type="button" class="e19-btn e19-btn-secondary" data-deuda-comparar-ruta="${escapeHtml(entry.id)}">Ver ruta</button>
          ${entry.total > 0 && !sinCalcular ? `<button type="button" class="e19-btn e19-btn-secondary" data-deuda-comparar-guardar="${escapeHtml(entry.id)}">Guardar como escenario</button>` : ""}
          ${isRecommended ? `<button type="button" class="e19-btn e19-btn-primary" data-deuda-comparar-aplicar="${escapeHtml(entry.id)}">Aplicar la recomendada</button>` : ""}
        </div>
      </article>`;
    })
    .join("");

  globalThis.renderDeudaOfertasV2?.(); // TRE-D5a (views/deuda-ofertas-v2.js): la bandeja de ofertas, con lo que se acaba de pintar
  const insight = qs("deudaCompararInsight");
  const noTouch = summaries.find((entry) => entry.id === "no-tocar");
  const recommended = summaries.find((entry) => entry.id === recommendedId);
  if (insight) {
    if (recommended && noTouch && recommended.id !== "no-tocar") {
      const costeDelta = round2(noTouch.costeTotal - recommended.costeTotal);
      // D-11: coste marginal por mes de demora — cuántos meses de más se tarda en quedar libre de
      // deuda por seguir en "no tocar nada" en vez de decidir ya, y cuánto sale de media cada uno de
      // esos meses. Mismo costeDelta ya calculado arriba, repartido entre los meses reales de
      // diferencia (debtStrategyMonthsBetween devuelve null sin dos fechas reales que restar).
      const monthsDelay = debtStrategyMonthsBetween(recommended.libreDeDeuda, noTouch.libreDeDeuda);
      const costeMarginalTexto = monthsDelay > 0 && costeDelta
        ? ` Cada mes que se tarda en decidir cuesta de media ${money(round2(Math.abs(costeDelta) / monthsDelay), true)}.`
        : "";
      insight.hidden = false;
      insight.innerHTML = `<strong>${escapeHtml(recommended.def.label)} sale mejor que no tocar nada</strong>
        <p>${escapeHtml(deudaCompararFechaRuta(recommended))} (sin tocar nada, según los plazos firmados: ${escapeHtml(deudaMesLargo(noTouch.libreDeDeuda))})${costeDelta ? `, con ${money(Math.abs(costeDelta), true)} ${costeDelta >= 0 ? "menos" : "más"} de coste ejecutado` : ""}.${costeMarginalTexto}</p>`;
    } else {
      insight.hidden = true;
    }
  }
}

// V6-1 · de dónde sale la cifra que hay en la casilla: de la reserva operativa del hogar, de un
// valor escrito solo para esta comparación, o de nada. Se dice cuál de los tres, nunca se supone.
function renderDeudaCompararReserveNote() {
  const note = qs("deudaCompararReserveNote");
  if (!note) return;
  const household = cuadroMandosReserve();
  if (Number.isFinite(debtStrategyReserveValue) && household > 0 && round2(debtStrategyReserveValue) === round2(household)) {
    note.textContent = `Es tu reserva operativa (${money(household, true)}). Cámbiala aquí solo para esta comparación.`;
    return;
  }
  if (Number.isFinite(debtStrategyReserveValue)) {
    note.textContent = household > 0
      ? `Solo para esta comparación. Tu reserva operativa es ${money(household, true)}.`
      : "Solo para esta comparación: no se guarda como reserva del hogar.";
    return;
  }
  note.textContent = household > 0
    ? `Vacío usa un suelo de 0 €. Tu reserva operativa es ${money(household, true)}.`
    : "Sin reserva operativa configurada: se secuencia con un suelo de 0 €. Puedes fijarla en Ajustes.";
}

// V3-3 · las tres casillas de la oferta y la nota que dice qué se está comparando. La nota no
// repite lo que ya está escrito en las casillas: dice de qué se compone el principal —que es lo
// único que el usuario no teclea y podría malinterpretar— y qué pasa con la comisión.
function renderDeudaCompararOffer() {
  const offer = debtConsolidationOffer();
  const fields = [
    ["deudaCompararOfferTin", offer.tin],
    ["deudaCompararOfferPlazo", offer.plazo],
    ["deudaCompararOfferComision", offer.comision],
  ];
  fields.forEach(([id, value]) => {
    const field = qs(id);
    if (field && document.activeElement !== field) field.value = Number.isFinite(value) ? value : "";
  });
  const expiresAtField = qs("deudaCompararOfferExpiresAt");
  if (expiresAtField && document.activeElement !== expiresAtField) expiresAtField.value = offer.expiresAt || "";

  const note = qs("deudaCompararOfferNote");
  if (!note) return;
  const plan = debtConsolidationPlan();
  if (plan.motivo === "cartera") {
    note.textContent = `Con ${plan.contracts.length} ${plan.contracts.length === 1 ? "deuda viva" : "deudas vivas"} no hay nada que reunificar: hacen falta al menos dos.`;
    return;
  }
  if (!plan.available) {
    note.textContent = "Sin TIN y plazo no se puede calcular la cuota, así que «Consolidar» no se compara. La comisión es opcional.";
    return;
  }
  const comisionTexto = plan.comision > 0
    ? ` (${money(plan.saldos, true)} de saldos + ${money(plan.comision, true)} de comisión, financiada dentro del préstamo)`
    : "";
  // D-10/E-13: la vigencia es opcional, así que solo se avisa cuando existe.
  const expiry = offer.expiresAt ? debtOfferExpiryStatus(offer.expiresAt) : null;
  const vigenciaTexto = expiry
    ? expiry.expired
      ? ` Oferta CADUCADA desde ${escenarioMotorMonthLabel(offer.expiresAt)}.`
      : expiry.dueSoon
        ? ` Oferta a punto de caducar: vence ${escenarioMotorMonthLabel(offer.expiresAt)}.`
        : ` Vigente hasta ${escenarioMotorMonthLabel(offer.expiresAt)}.`
    : "";
  note.textContent = `Principal del préstamo nuevo: ${money(plan.principal, true)}${comisionTexto}. Devolverías ${money(plan.totalDevuelto, true)} en total, ${money(plan.intereses, true)} de intereses.${vigenciaTexto}`;
}

function handleDeudaCompararOfferInput() {
  const read = (id, { entero = false } = {}) => {
    const raw = (qs(id)?.value ?? "").trim();
    if (raw === "") return null;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) return null;
    return entero ? Math.round(value) : value;
  };
  saveDebtConsolidationOffer({
    tin: read("deudaCompararOfferTin"),
    plazo: read("deudaCompararOfferPlazo", { entero: true }),
    comision: read("deudaCompararOfferComision"),
    expiresAt: qs("deudaCompararOfferExpiresAt")?.value || "",
  });
  renderDeudaComparar();
}

function handleDeudaCompararOfferClear() {
  saveDebtConsolidationOffer({ tin: null, plazo: null, comision: null, expiresAt: "" });
  ["deudaCompararOfferTin", "deudaCompararOfferPlazo", "deudaCompararOfferComision", "deudaCompararOfferExpiresAt"].forEach((id) => {
    const field = qs(id);
    if (field) field.value = "";
  });
  renderDeudaComparar();
  announceStatus("Oferta de reunificación borrada. «Consolidar» vuelve a quedarse sin cifras.");
}

function handleDeudaCompararReserveInput(event) {
  const value = Number(event.target.value);
  debtStrategyReserveValue = Number.isFinite(value) && value > 0 ? value : null;
  renderDeudaComparar();
}

function handleDeudaCompararVerRuta(strategyId) {
  deudaRutaSelectedStrategy = strategyId;
  escenarioMotorNavigate("deuda-ruta");
}

function handleDeudaCompararAplicar(strategyId) {
  debtStrategyDecisionsToEscenario(strategyId);
  escenarioMotorNavigate("escenario-aplicar");
}

// D-13: "guardar sin comprometerse" — hasta ahora la única vía desde Deuda › Comparar era "Aplicar
// la recomendada" (D-8, exige motivo y toca el plan). Reutiliza el mismo puente a decisiones que ya
// usa esa vía (debtStrategyDecisionsToEscenario) pero persiste directamente como "guardado" en
// escenario-motor-saved (la misma persistencia reproducible de E-10), sin pasar por el formulario de
// aplicar ni tocar ningún contrato.
// E-13: si la estrategia es "Consolidar" y la oferta de reunificación declara vigencia (D-10), el
// escenario guardado queda enlazado a esa fecha (`ofertaExpiresAt`) para que #escenario-guardados
// pueda marcarlo caducado si la oferta vence antes de aplicarse. Las demás estrategias no dependen
// de ninguna oferta con vencimiento, así que no llevan esa marca.
function handleDeudaCompararGuardarComoEscenario(strategyId) {
  const def = DEBT_STRATEGY_DEFINITIONS.find((item) => item.id === strategyId);
  if (!def) return;
  // E-11b: diez escenarios vivos como máximo, como al guardar desde Escenarios y desde Plan › Previsión (7/11/2026).
  // El mismo diálogo que Escenarios («Ir a archivar» lo cablea app.js), y antes de tocar el borrador del simulador.
  if (loadEscenarioMotorSaved().filter((entry) => !entry.archived).length >= 10) {
    qs("escenarioMotorLimitDialog")?.showModal?.();
    announceStatus(`«${def.label}» no se ha guardado: ya hay 10 escenarios en Escenarios › Guardados. Archiva uno para hacer sitio.`);
    return;
  }
  debtStrategyDecisionsToEscenario(strategyId);
  if (!escenarioMotorDecisions.length) return;
  const offerExpiresAt = strategyId === "consolidar" ? debtConsolidationOffer().expiresAt || "" : "";
  const saved = loadEscenarioMotorSaved();
  escenarioMotorSavedSeq += 1;
  saved.unshift({
    id: `escenario-guardado-${Date.now()}-${escenarioMotorSavedSeq}`,
    nombre: `Comparar · ${def.label}`,
    motivo: "Guardado desde Deuda › Comparar, sin aplicar.",
    estado: "guardado",
    fecha: new Date().toISOString(),
    decisiones: JSON.parse(JSON.stringify(escenarioMotorDecisions)),
    guardrailValue: escenarioMotorGuardrailValue,
    ofertaExpiresAt: offerExpiresAt,
  });
  saveEscenarioMotorSavedList(saved);
  announceStatus(`«${def.label}» guardado como escenario en Escenarios › Guardados. No se ha aplicado nada.`);
}

// Deuda viva = principal pendiente de los contratos que la ruta todavía no ha resuelto en firme
// ("aplicada"). Como cada decisión es un pago total, es una función escalón exacta a partir de
// mesResuelto — no una aproximación de calendario de amortización mes a mes.
function buildDeudaVivaSeries(months, contracts, decisions, resultadosById) {
  const payoffMonthByDebt = new Map();
  // V3-3 · una reunificación no borra deuda: cierra varias y abre una. Si solo se descontaran las
  // cerradas, la gráfica enseñaría la deuda cayendo a cero el mes de la firma, que es exactamente
  // la mentira que hace atractiva a la reunificación. El préstamo nuevo entra en la serie con su
  // principal desde el mes en que se firma y sigue ahí hasta que se agota su plazo — la misma
  // función escalón que se usa para las demás, con la misma simplificación declarada.
  const prestamosNuevos = [];
  decisions.forEach((decision) => {
    const resultado = resultadosById.get(decision.id);
    if (resultado?.resultado !== "aplicada" || !resultado.mesResuelto) return;
    if (decision.tipo === "reunificacion") {
      (decision.params.deudaIds || []).forEach((deudaId) => payoffMonthByDebt.set(deudaId, resultado.mesResuelto));
      const startIndex = months.findIndex((month) => month.monthKey === resultado.mesResuelto);
      const lastIndex = startIndex < 0 ? -1 : startIndex + Math.max(1, Math.floor(Number(decision.params.nuevoPlazo) || 0)) - 1;
      prestamosNuevos.push({
        desde: resultado.mesResuelto,
        // Sin mes de cierre dentro del horizonte, el préstamo sigue vivo hasta el final del tramo
        // dibujado: se dice con `null`, no se inventa un cierre que no se ha calculado.
        hasta: lastIndex >= 0 && lastIndex < months.length ? months[lastIndex].monthKey : null,
        principal: Number(decision.params.nuevoPrincipal) || 0,
      });
      return;
    }
    payoffMonthByDebt.set(decision.params.deudaId, resultado.mesResuelto);
  });
  return months.map((month) => {
    const total = contracts.reduce((sum, contract) => {
      const payoffMonth = payoffMonthByDebt.get(contract.id);
      const alreadySettled = payoffMonth && payoffMonth <= month.monthKey;
      return alreadySettled ? sum : sum + Number(contract.currentPrincipal || 0);
    }, 0);
    const nuevos = prestamosNuevos.reduce((sum, prestamo) => {
      const vigente = prestamo.desde <= month.monthKey && (!prestamo.hasta || month.monthKey <= prestamo.hasta);
      return vigente ? sum + prestamo.principal : sum;
    }, 0);
    return { monthKey: month.monthKey, deudaViva: round2(total + nuevos) };
  });
}

// El horizonte completo del motor (hasta 10 años) hace que la liquidez proyectada crezca muy por
// encima del principal de deuda, que solo importa en los primeros años: en una escala compartida la
// deuda queda aplastada en un hilo casi invisible. Se recorta la ventana a los últimos 6 meses tras
// saldarse la última deuda (o 36 meses si nunca llega a saldarse del todo en este horizonte), igual
// que el mockup solo muestra ~3 años en vez de los 10 completos.
function deudaRutaChartWindow(deudaSeries, liquidezSeries, months) {
  const lastAliveIndex = deudaSeries.reduce((last, row, index) => (row.deudaViva > 0 ? index : last), -1);
  const end = lastAliveIndex === -1 ? Math.min(months.length, 36) : Math.min(months.length, lastAliveIndex + 7);
  return { deudaSeries: deudaSeries.slice(0, end), liquidezSeries: liquidezSeries.slice(0, end), months: months.slice(0, end) };
}

function renderDeudaRutaChart(deudaSeries, liquidezSeries, months) {
  const svg = qs("deudaRutaChart");
  if (!svg || !deudaSeries.length) return;
  const width = svg.clientWidth || 640;
  const height = 200;
  const pad = { left: 60, right: 16, top: 16, bottom: 26 };
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = "";

  const values = [...deudaSeries.map((row) => row.deudaViva), ...liquidezSeries.map((row) => row.totalLiquidity)];
  const minV = Math.min(...values, 0);
  const maxV = Math.max(...values, 1);
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const n = deudaSeries.length;
  const x = (i) => pad.left + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
  const y = (value) => pad.top + plotH - ((value - minV) / Math.max(1, maxV - minV)) * plotH;

  const deudaLine = deudaSeries.map((row, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(2)} ${y(row.deudaViva).toFixed(2)}`).join(" ");
  const deudaArea = `${deudaLine} L ${x(n - 1).toFixed(2)} ${(pad.top + plotH).toFixed(2)} L ${x(0).toFixed(2)} ${(pad.top + plotH).toFixed(2)} Z`;
  const liquidezLine = liquidezSeries.map((row, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(2)} ${y(row.totalLiquidity).toFixed(2)}`).join(" ");

  let markup = `<path class="chart-area-deuda" d="${deudaArea}" />`;
  markup += `<path class="chart-line-deuda" d="${deudaLine}" />`;
  markup += `<path class="chart-line-liquidez" d="${liquidezLine}" />`;
  projectChartTickIndexes(months, width).forEach((idx) => {
    markup += `<text class="chart-label" x="${(x(idx) - 14).toFixed(2)}" y="${height - 6}">${escapeHtml(months[idx]?.month || "")}</text>`;
  });
  svg.insertAdjacentHTML("beforeend", markup);
}

// Una ruta vacía puede serlo por dos motivos muy distintos: porque la estrategia no propone nada
// («No tocar nada») o porque no se ha podido construir («Consolidar» sin oferta). Decir «sin
// decisiones» en los dos casos dejaría al usuario sin saber que le falta teclear algo.
function deudaRutaEmptyTimelineText(summary) {
  const plan = summary.consolidacion;
  if (plan && !plan.available) {
    return plan.motivo === "cartera"
      ? `Reunificar exige al menos dos deudas vivas; ahora mismo el motor ve ${plan.contracts.length}.`
      : "Sin la oferta de reunificación (TIN y plazo) no hay ruta que dibujar: se introduce en «Comparar estrategias».";
  }
  return "Sin decisiones: la deuda sigue su calendario actual.";
}

// D-9: los mismos cuatro requisitos que ya exige `E14DebtOperations.prepareApplication` antes de
// aceptar una aplicación — esta lista es solo su vista previa, no una segunda validación con
// criterio propio. El motivo no se comprueba aquí: lo exige el propio diálogo de confirmación al
// aplicar (`requestOperationConfirmation`), así que queda como nota informativa, no bloqueante.
function deudaRutaOfferChecklist(offer, simulation, reserve) {
  const requiredDocuments = E14DebtOperations?.REQUIRED_DOCUMENTS || [];
  const missingDocuments = requiredDocuments.filter((doc) => !(offer?.documents || []).includes(doc));
  const reserveSafe = simulation ? simulation.minimumLiquidity >= reserve : null;
  return [
    {
      ok: offer?.status === "accepted",
      label: offer?.status === "accepted" ? "Oferta registrada con sus condiciones" : "La oferta todavía no está marcada como aceptada",
    },
    {
      ok: requiredDocuments.length ? !missingDocuments.length : null,
      label: `Documentos: ${requiredDocuments.length - missingDocuments.length} de ${requiredDocuments.length || 3}`,
    },
    {
      ok: reserveSafe,
      label:
        reserveSafe === null
          ? "Reserva: sin poder calcular todavía"
          : reserveSafe
            ? "Reserva protegida tras aplicar"
            : "La reserva quedaría bajo el mínimo tras aplicar",
    },
    { ok: null, label: "Motivo de la decisión — se pide al confirmar" },
  ];
}

// D-13 (repaso pixel-perfect del 21 de agosto): edita la oferta ya registrada in situ, con la
// misma validación que usaba el alta en #debt-roadmap (`E14DebtOperations.normalizeOffer`) — no
// una segunda regla de negocio. El contrato de la oferta no se toca aquí (ya viene fijado al
// registrarla); solo sus condiciones.
function updateE14bOffer(offerId, patch) {
  if (!E14DebtOperations) return null;
  const workspace = e14bWorkspace();
  const index = workspace.offers.findIndex((item) => item.id === offerId);
  if (index === -1) return null;
  const existing = workspace.offers[index];
  const contract = debtTargetById(existing.contractId, { includePlanned: true }) || {};
  const normalized = E14DebtOperations.normalizeOffer({ ...existing, ...patch, id: existing.id, contractId: existing.contractId }, contract);
  if (!normalized.valid) return normalized;
  workspace.offers[index] = normalized;
  queueRemoteSave();
  return normalized;
}

function deudaRutaOfferEditFormHtml(offer) {
  const documents = offer.documents || [];
  return `<div class="deuda-ruta-offer-edit">
    <p class="e19-kpi-note">Corrige las condiciones de esta oferta sin salir de Deuda — misma validación que ya usaba el Plan de deuda heredado.</p>
    <div class="deuda-ruta-offer-edit-grid">
      <label>Contraparte<input type="text" id="deudaRutaOfferEditCounterpart" value="${escapeHtml(offer.counterpart || "")}" /></label>
      <label>Vigencia hasta<input type="month" id="deudaRutaOfferEditExpiresAt" value="${escapeHtml(offer.expiresAt || "")}" /></label>
      <label>Importe total pactado<input type="number" min="0" step="0.01" id="deudaRutaOfferEditAmount" value="${escapeHtml(String(offer.amount ?? 0))}" /></label>
      <label>Modalidad<select id="deudaRutaOfferEditPaymentType">
        <option value="single-payment"${offer.paymentType === "single-payment" ? " selected" : ""}>Pago único</option>
        <option value="refinancing"${offer.paymentType === "refinancing" ? " selected" : ""}>Refinanciación</option>
        <option value="resume-payments"${offer.paymentType === "resume-payments" ? " selected" : ""}>Retomar pagos</option>
      </select></label>
      <label>Cuota mensual<input type="number" min="0" step="0.01" id="deudaRutaOfferEditInstallment" value="${escapeHtml(String(offer.installment ?? 0))}" /></label>
      <label>Duración (meses)<input type="number" min="0" step="1" id="deudaRutaOfferEditTermMonths" value="${escapeHtml(String(offer.termMonths ?? 0))}" /></label>
    </div>
    <div class="deuda-ruta-offer-edit-documents">
      <label><input type="checkbox" id="deudaRutaOfferEditDocOffer"${documents.includes("offer") ? " checked" : ""} /> Oferta o acuerdo</label>
      <label><input type="checkbox" id="deudaRutaOfferEditDocAuthority"${documents.includes("identity-or-authority") ? " checked" : ""} /> Identidad o mandato</label>
      <label><input type="checkbox" id="deudaRutaOfferEditDocTerms"${documents.includes("payment-terms") ? " checked" : ""} /> Condiciones de pago</label>
      <label><input type="checkbox" id="deudaRutaOfferEditAccepted"${offer.status === "accepted" ? " checked" : ""} /> Oferta aceptada expresamente</label>
    </div>
    <div class="deuda-ruta-offer-edit-actions">
      <button type="button" class="e19-btn e19-btn-primary" id="deudaRutaOfferEditSave">Guardar cambios</button>
      <button type="button" class="e19-btn e19-btn-secondary" id="deudaRutaOfferEditCancel">Cancelar</button>
    </div>
  </div>`;
}

function handleDeudaRutaOfferEditSubmit(offerId) {
  const documents = [
    qs("deudaRutaOfferEditDocOffer")?.checked ? "offer" : "",
    qs("deudaRutaOfferEditDocAuthority")?.checked ? "identity-or-authority" : "",
    qs("deudaRutaOfferEditDocTerms")?.checked ? "payment-terms" : "",
  ].filter(Boolean);
  const patch = {
    counterpart: qs("deudaRutaOfferEditCounterpart")?.value,
    expiresAt: qs("deudaRutaOfferEditExpiresAt")?.value,
    amount: parseAmount(qs("deudaRutaOfferEditAmount")?.value),
    paymentType: qs("deudaRutaOfferEditPaymentType")?.value,
    installment: parseAmount(qs("deudaRutaOfferEditInstallment")?.value),
    termMonths: Number(qs("deudaRutaOfferEditTermMonths")?.value || 0),
    documents,
    status: qs("deudaRutaOfferEditAccepted")?.checked ? "accepted" : "received",
  };
  const result = updateE14bOffer(offerId, patch);
  if (!result) return;
  deudaRutaOfferStatusMessage = result.valid
    ? "Oferta actualizada."
    : `No se guardaron los cambios: ${result.issues.filter((issue) => issue !== "amount-unusual").join(", ")}.`;
  if (result.valid) deudaRutaOfferEditOpen = false;
  renderDeudaRutaOffer();
}

// V3-4 · la «oferta en curso» del mockup 4d vivía solo en #asesor-decision; esta tarjeta la trae a
// la propia vista de Deuda, reutilizando asesorDecisionOpenOffers() y asesorDecisionFundingHtml()
// tal cual — mismos datos, sin recalcular nada.
// D-8/D-9 (15 de agosto, sesión de seguimiento de la auditoría): la tarjeta dejó de enrutar a
// #debt-roadmap para "revisar y aplicar" — aplica in situ llamando a applyE14bOffer(), la misma
// puerta de escritura que ya usaba esa pantalla (regla transversal 01), tras seleccionar la oferta
// en el workspace de E14b (mismo gesto que ya hacía este botón).
// D-13 (repaso pixel-perfect del 21 de agosto de 2026, Deuda.pdf sección B): el enlace a
// #debt-roadmap para «editar oferta» se sustituye por un formulario plegable in situ
// (`deudaRutaOfferEditFormHtml`/`updateE14bOffer`), y la tarjeta pasa a fondo oscuro cuando hay una
// oferta real — `#deudaRutaOfferCard` es el mismo `<article>` de siempre, solo gana `.is-active`.
function renderDeudaRutaOffer() {
  const target = qs("deudaRutaOffer");
  if (!target) return;
  const card = qs("deudaRutaOfferCard");
  const offer = asesorDecisionOpenOffers()[0];
  if (!offer) {
    card?.classList.remove("is-active");
    deudaRutaOfferEditOpen = false;
    target.innerHTML = `<p class="e19-kpi-note">Sin ofertas de deuda abiertas ahora mismo.</p>`;
    return;
  }
  card?.classList.add("is-active");
  const contract = debtTargetById(offer.contractId, { includePlanned: true });
  const forecast = e14bForecast();
  const reserve = Math.max(0, Number(agentCaixaFloor?.() || 0));
  const simulation = forecast && E14DebtOperations ? E14DebtOperations.simulateStrategy(e14bStrategyForOffer(offer), forecast) : null;
  const checks = deudaRutaOfferChecklist(offer, simulation, reserve);
  // La deuda ya decidida no es uno de los cuatro requisitos del mockup — es un conflicto de estado
  // aparte, pero igual de bloqueante: sin esto el botón saldría habilitado y `applyE14bOffer()`
  // fallaría en silencio (su aviso vive en #e14bStatus, dentro de #debt-roadmap, invisible aquí).
  const alreadyDecided = debtLiquidations.some((item) => item.targetId === offer.contractId);
  const expiry = debtOfferExpiryStatus(offer.expiresAt);
  const blocked = alreadyDecided || checks.some((check) => check.ok === false);
  target.innerHTML = `
    <div class="deuda-ruta-offer-eyebrow">
      <span>Oferta en curso</span>
      ${expiry.expired ? `<span class="deuda-ruta-offer-expiry">Caducada</span>` : expiry.dueSoon ? `<span class="deuda-ruta-offer-expiry">Caduca pronto</span>` : ""}
    </div>
    <h3 class="escenario-motor-panel-title">${escapeHtml(offer.counterpart || "Sin contraparte")}</h3>
    <p class="asesor-decision-subtitle">${contract ? `${escapeHtml(contract.entity)}${contract.type ? ` ${escapeHtml(contract.type)}` : ""}` : ""}${offer.expiresAt ? ` · <span class="${expiry.status === "danger" ? "is-danger" : ""}">vence ${escapeHtml(escenarioMotorMonthLabel(offer.expiresAt))}</span>` : ""}</p>
    <div class="asesor-decision-stats">
      <div class="asesor-decision-stat"><span>Importe</span><strong>${money(offer.amount, true)}</strong></div>
      <div class="asesor-decision-stat"><span>Intereses ahorrados</span><strong>${money(offer.discount, true)}</strong></div>
      ${offer.installment > 0 ? `<div class="asesor-decision-stat"><span>Cuota resultante</span><strong>${money(offer.installment, true)}</strong></div>` : ""}
    </div>
    <div class="asesor-decision-funding">${asesorDecisionFundingHtml(offer.amount)}</div>
    <p class="panel-kicker">Requisitos para aplicar</p>
    <ul class="deuda-ruta-checklist" id="deudaRutaOfferChecklist">${checks
      .map((check) => `<li class="deuda-ruta-check${check.ok === false ? " is-danger" : check.ok === null ? " is-neutral" : " is-ok"}">${escapeHtml(check.label)}</li>`)
      .join("")}</ul>
    ${expiry.expired ? `<p class="e19-kpi-note is-danger" id="deudaRutaOfferExpiry">Oferta caducada desde ${escapeHtml(escenarioMotorMonthLabel(offer.expiresAt))}: comprueba con ${escapeHtml(offer.counterpart || "la contraparte")} si sigue en pie antes de aplicarla.</p>` : expiry.dueSoon ? `<p class="e19-kpi-note is-danger" id="deudaRutaOfferExpiry">Oferta a punto de caducar: vence ${escapeHtml(escenarioMotorMonthLabel(offer.expiresAt))}.</p>` : ""}
    ${alreadyDecided ? `<p class="e19-kpi-note is-danger">Esta deuda ya tiene una decisión aplicada — revísala o deshazla antes de aplicar otra.</p>` : ""}
    ${deudaRutaOfferStatusMessage ? `<p class="e19-kpi-note" id="deudaRutaOfferStatus">${escapeHtml(deudaRutaOfferStatusMessage)}</p>` : ""}
    <div class="deuda-ruta-offer-edit-actions">
      <button type="button" class="e19-btn e19-btn-primary" id="deudaRutaOfferApply"${blocked ? " disabled" : ""}>Aplicar al plan</button>
      <button type="button" class="e19-btn e19-btn-secondary" id="deudaRutaOfferEdit" aria-expanded="${deudaRutaOfferEditOpen ? "true" : "false"}">${deudaRutaOfferEditOpen ? "Cerrar edición" : "Ver documentos y editar oferta"}</button>
    </div>
    ${deudaRutaOfferEditOpen ? deudaRutaOfferEditFormHtml(offer) : ""}
  `;
  const applyButton = qs("deudaRutaOfferApply");
  if (applyButton) {
    applyButton.addEventListener("click", async () => {
      e14bWorkspace().selectedOfferId = offer.id;
      await applyE14bOffer();
      deudaRutaOfferStatusMessage = qs("e14bStatus")?.textContent || "";
      renderDeudaRutaOffer();
    });
  }
  const editLink = qs("deudaRutaOfferEdit");
  if (editLink) {
    editLink.addEventListener("click", () => {
      deudaRutaOfferEditOpen = !deudaRutaOfferEditOpen;
      renderDeudaRutaOffer();
    });
  }
  const saveButton = qs("deudaRutaOfferEditSave");
  if (saveButton) saveButton.addEventListener("click", () => handleDeudaRutaOfferEditSubmit(offer.id));
  const cancelButton = qs("deudaRutaOfferEditCancel");
  if (cancelButton) {
    cancelButton.addEventListener("click", () => {
      deudaRutaOfferEditOpen = false;
      renderDeudaRutaOffer();
    });
  }
}

// Deuda.pdf (05 de 9, sección B) · «Orden de ataque»: una tabla por contrato (Capital/TIN/Cuota/
// Peso y fin previsto) con fila Total, fusionando lo que antes eran tres piezas separadas — el
// selector de estrategia grande, la lista «Ruta propuesta» (decisiones ya resueltas) y la tarjeta
// «Cartera» (peso por contrato). Ningún cálculo nuevo: reutiliza `contract.currentPrincipal`/
// `apr`/`currentPayment` (ya usados por `debtAmortizationSchedule`) y `resultadosById` (ya
// calculado por `renderDeudaRuta` a partir de `runEscenarioMotor`) para el «fin previsto» de las
// decisiones de la estrategia activa; sin decisión (Consolidar reunifica en un solo préstamo, No
// tocar nada no acelera nada), la celda dice «según calendario» en vez de fingir una fecha.
function deudaRutaAttackRowHtml(index, contract, decisionByContractId, resultadosById, maxPrincipal) {
  const capital = Number(contract.currentPrincipal) || 0;
  const cuota = Number(contract.currentPayment) || 0;
  // `contract.apr` es `null` (no 0) cuando no se conoce el TIN — Number(null) da 0, así que hay
  // que descartar null/undefined explícitamente antes de convertir, o un TIN desconocido se vería
  // como un crédito al 0 % (mismo criterio que ya usaba el editor de Contratos, línea ~25799).
  const aprPct = contract.apr === null || contract.apr === undefined ? NaN : Number(contract.apr);
  const weightPct = maxPrincipal > 0 ? Math.round((capital / maxPrincipal) * 100) : 0;
  const decision = decisionByContractId.get(contract.id);
  const resultado = decision ? resultadosById.get(decision.id) : null;
  const finLabel = resultado?.mesResuelto ? escenarioMotorMonthLabel(resultado.mesResuelto) : "según calendario";
  return `<tr>
    <td>${index + 1}</td>
    <td>${escapeHtml(escenarioMotorDebtLabel(contract))}</td>
    <td>${money(capital, true)}</td>
    <td>${Number.isFinite(aprPct) ? `${aprPct.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : "—"}</td>
    <td>${cuota > 0 ? money(cuota, true) : '<span title="Sin cuota declarada">—</span>'}</td>
    <td><div class="deuda-ruta-attack-weight"><div class="deuda-ruta-attack-weight-bar"><span style="width:${weightPct}%"></span></div><small>${escapeHtml(finLabel)}</small></div></td>
  </tr>`;
}

function renderDeudaRutaAttackTable(contracts, summary, resultadosById, def) {
  const body = qs("deudaRutaAttackBody");
  const foot = qs("deudaRutaAttackFoot");
  const note = qs("deudaRutaAttackNote");
  // D-N40 · TRE-D0: lo que haría esta ruta (antes, titular de la pantalla) se dice aquí y en condicional: es una forma de hacerlo, no el plan.
  const siAplicais = summary && Number.isFinite(summary.total) && typeof deudaRutaSubtitulo === "function"
    ? ` Si aplicáis esta ruta: ${deudaRutaSubtitulo(def, typeof deudaRutaSelectedStrategy === "string" ? deudaRutaSelectedStrategy : "", summary)}`
    : "";
  if (note) note.textContent = `${def?.desc || ""}${siAplicais}`.trim();
  if (!body) return;
  if (!contracts.length) {
    body.innerHTML = `<tr><td colspan="6" class="registrar-mes-empty">${escapeHtml(deudaRutaEmptyTimelineText(summary))}</td></tr>`;
    if (foot) foot.innerHTML = "";
    return;
  }
  const decisionByContractId = new Map(
    summary.decisions.filter((decision) => decision.tipo === "amortizacion").map((decision) => [decision.params.deudaId, decision]),
  );
  const maxPrincipal = Math.max(1, ...contracts.map((contract) => Number(contract.currentPrincipal) || 0));
  body.innerHTML = contracts
    .map((contract, index) => deudaRutaAttackRowHtml(index, contract, decisionByContractId, resultadosById, maxPrincipal))
    .join("");
  const totalCapital = round2(contracts.reduce((sum, contract) => sum + (Number(contract.currentPrincipal) || 0), 0));
  const totalCuota = round2(contracts.reduce((sum, contract) => sum + (Number(contract.currentPayment) || 0), 0));
  // Media ponderada por capital, solo sobre los contratos con TIN conocido — uno sin TIN cuenta
  // como 0 % en la ponderación (infla a la baja la media), no como si no existiera.
  const knownApr = contracts.filter((contract) => contract.apr !== null && contract.apr !== undefined);
  const knownAprCapital = round2(knownApr.reduce((sum, contract) => sum + (Number(contract.currentPrincipal) || 0), 0));
  const avgApr = knownAprCapital > 0
    ? knownApr.reduce((sum, contract) => sum + Number(contract.apr) * (Number(contract.currentPrincipal) || 0), 0) / knownAprCapital
    : null;
  const avgAprLabel = avgApr === null ? "sin TIN declarado" : `media ${avgApr.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  // `summary.libreDeDeuda` es una clave de mes real solo cuando la ruta de verdad termina de pagar
  // dentro del horizonte; si no, ya es una frase descriptiva («sin fecha estimable...») — el título
  // de la pantalla la muestra completa, así que aquí basta con la estrategia para no repetirla.
  const esFechaLibre = /^\d{4}-\d{2}/.test(String(summary.libreDeDeuda || ""));
  const libreLabel = esFechaLibre ? `Con esta ruta, libres en ${escenarioMotorMonthLabel(summary.libreDeDeuda)}` : def?.label || ""; // D-N40: comparación con nombre
  if (foot) {
    foot.innerHTML = `<tr>
      <td></td>
      <td>Total</td>
      <td>${money(totalCapital, true)}</td>
      <td>${escapeHtml(avgAprLabel)}</td>
      <td>${money(totalCuota, true)}</td>
      <td>${escapeHtml(libreLabel)}</td>
    </tr>`;
  }
}

// DEC-29 (décima auditoría; 22/11/2026): el titular de Deuda › Plan nunca dice «sin deuda» ni «sin fecha estimable» encima de una
// fecha. `libreDeDeuda` (escenarioMotorLibreDeDeuda) es un mes, un mes «· queda deuda sin cuota activa», «sin fecha estimable · sin
// cuota activa», «fuera de horizonte» o «sin deuda pendiente»; cada caso, una frase. `deudas`: el estado final de la ruta (o los
// contratos), para contar las que no tienen cuota.
// `etiqueta`: cómo se escribe el mes (D-N40: con el año entero, como Hoy y la tira: «oct 27» se leía «27 de octubre»).
function deudaRutaTitulo(libreDeDeuda, deudas, etiqueta = escenarioMotorMonthLabel) {
  const valor = String(libreDeDeuda || "");
  const escenarioMotorMonthLabel = etiqueta;
  const sinCuota = (Array.isArray(deudas) ? deudas : []).filter((d) => Number(d?.currentPrincipal) > 0 && d?.paymentStatus !== "active").length;
  const faltan = sinCuota === 1 ? "falta 1 sin cuota" : `faltan ${sinCuota} sin cuota`;
  const mes = valor.match(/^(\d{4}-\d{2})/);
  if (mes && / · queda deuda sin cuota activa/.test(valor)) return `Libre de las deudas con cuota en ${escenarioMotorMonthLabel(mes[1])} · ${faltan}`;
  if (mes && / · queda deuda fuera del plan/.test(valor)) return `Libre de las deudas que entran en el plan en ${escenarioMotorMonthLabel(mes[1])}`; // D-N40
  if (mes) return `Sin deuda en ${escenarioMotorMonthLabel(mes[1])}`;
  if (valor === "sin deuda pendiente") return "Sin deuda pendiente";
  if (valor.startsWith("sin fecha estimable")) return `Sin fecha: ninguna deuda tiene cuota activa (${faltan})`;
  if (valor === "fuera de horizonte") return "Libre de deuda más allá del horizonte del plan";
  return valor ? `Libre de deuda: ${valor}` : "Libre de deuda: —";
}

// D-N40 · TRE-D0: en Comparar, la fecha de una ruta es una comparación y se dice en condicional, con el año entero; «sin deuda pendiente»
// (la ruta lo liquida todo con caja dentro del horizonte) no se escribe como si fuera el estado de hoy.
function deudaMesLargo(valor) {
  return escenarioMotorMonthLabel(valor).replace(/ (\d{2})(?=$| · )/, " 20$1");
}

// La cifra de una tarjeta de estrategia (su etiqueta ya dice «Si la aplicáis»): nunca «sin deuda pendiente» como si fuera hoy.
function deudaRutaFechaCorta(valor) {
  return String(valor || "") === "sin deuda pendiente" ? "todo, dentro del horizonte" : deudaMesLargo(valor);
}

function deudaCompararFechaRuta(ruta) {
  const nombre = `Si aplicáis «${ruta.def.label.toLowerCase()}»`;
  if (String(ruta.libreDeDeuda || "") === "sin deuda pendiente") return `${nombre}, lo saldáis todo dentro del horizonte del plan`;
  return `${nombre}, libres en ${deudaMesLargo(ruta.libreDeDeuda)}`;
}

// D-N40 · TRE-D0: el titular es la fecha única (la de Hoy y la tira), no el final de la ruta de la pestaña activa *ejecutada*
// (con «Avalancha», liquidar con caja, decía «Sin deuda pendiente» con deuda viva). Esa ruta se dice en «Orden de ataque», en condicional.
// La fecha depende de los controles del plan óptimo y del plan guardado: cada cambio repinta titular y tira (renderPlanOptimo y el
// seguimiento la llaman), no solo el pintado entero de la pantalla.
function deudaRutaPintarFechaUnica(contracts = escenarioMotorDebtOptions()) {
  const outlook = homeDebtOutlook();
  const titleEl = qs("deudaRutaTitle");
  if (titleEl) {
    titleEl.textContent = deudaRutaTitulo(outlook.libreDeDeuda, contracts, (v) => escenarioMotorMonthLabel(v).replace(/ (\d{2})(?=$| · )/, " 20$1"));
    titleEl.dataset.fechaLibre = "unica";
  }
  const subtitleEl = qs("deudaRutaSubtitle");
  if (subtitleEl) subtitleEl.textContent = deudaRutaSubtituloFuente(outlook);
  if (typeof renderTopbarStatusStrip === "function") renderTopbarStatusStrip((location.hash || "#home").slice(1) || "home");
  globalThis.renderDeudaPlanV2?.(); // TRE-D1: la vista nueva lee la misma fecha y el mismo plan (views/deuda-plan-v2.js)
}

// D-N40 · TRE-D0: de dónde sale la fecha del titular (la única de la app); las demás fechas de la pantalla son comparaciones con nombre.
function deudaRutaSubtituloFuente(outlook) {
  if (!outlook || outlook.settled) return "";
  if (outlook.fuente === "plan-guardado") return "Según vuestro plan, el guardado con «Este es nuestro plan». Las demás fechas de esta pantalla son comparaciones.";
  if (outlook.fuente === "plan-optimo") return "Según el plan óptimo de abajo, con lo que tenéis elegido. Las demás fechas de esta pantalla son comparaciones.";
  return "Según los plazos firmados: el plan óptimo no se puede calcular con los datos de Contratos (falta la TAE o el plazo de alguna deuda).";
}

// DEC-29: sin «0 € de coste total ejecutado»; si la ruta no cuesta nada, no se dice.
function deudaRutaSubtitulo(def, estrategia, summary) {
  const partes = [`${summary.total} ${summary.total === 1 ? "decisión" : "decisiones"}`];
  if (Number(summary.costeTotal) > 0) partes.push(`${money(summary.costeTotal, true)} de ${(def?.costeLabel || DEBT_STRATEGY_COSTE_LABEL).toLowerCase()}`);
  partes.push(`caja mínima ${money(summary.cajaMinima ?? 0, true)}`);
  return `${def?.label || estrategia}: ${partes.join(", ")}.`;
}

function renderDeudaRuta() {
  renderDeudaScreenTabs("deuda-ruta");
  renderDeudaFlowNav("deuda-ruta");
  renderScenarioDependencyNotice("deuda-ruta");
  const capacityEl = qs("deudaRutaCapacity");
  if (capacityEl) capacityEl.innerHTML = debtCapacityHtml(debtCapacityStatus());
  renderDeudaRutaOffer();
  globalThis.renderCaminoDeuda?.(globalThis.FinanceCanonicalDebtPayoffPath, escenarioMotorDebtOptions()); // WP-19 (camino-deuda-ui.js)
  globalThis.renderPlanOptimo?.(globalThis.FinanceCanonicalDebtPayoffPath, escenarioMotorDebtOptions(), globalThis.FinanceCanonicalDebtOptimalPlan); // plan óptimo de saldo (21/11/2026), encima del camino
  if (debtStrategyReserveValue === null) debtStrategyReserveValue = debtStrategyReserveDefault();
  const tabs = qs("deudaRutaTabs");
  if (tabs) {
    tabs.innerHTML = DEBT_STRATEGY_DEFINITIONS.map(
      // Auditoría del 8/12/2026: el contenedor es role="tablist" (index.html); sin role="tab" aquí, axe lo daba por crítico.
      (def) => `<button type="button" role="tab" aria-selected="${def.id === deudaRutaSelectedStrategy}" class="deuda-decidir-tab${def.id === deudaRutaSelectedStrategy ? " is-active" : ""}" data-deuda-ruta-tab="${escapeHtml(def.id)}">${escapeHtml(def.label)}</button>`
    ).join("");
  }

  const baseInput = escenarioMotorBaseInput();
  const contracts = escenarioMotorDebtOptions();
  const summary = debtStrategySummary(deudaRutaSelectedStrategy, baseInput, debtStrategyReserveValue);
  const def = DEBT_STRATEGY_DEFINITIONS.find((item) => item.id === deudaRutaSelectedStrategy);
  const resultadosById = new Map((summary.result?.resultados || []).map((item) => [item.id, item]));

  deudaRutaPintarFechaUnica(contracts);

  const deudaViva = buildDeudaVivaSeries(baseInput.months, contracts, summary.decisions, resultadosById);
  const chartWindow = deudaRutaChartWindow(deudaViva, summary.result?.series || [], baseInput.months);
  renderDeudaRutaChart(chartWindow.deudaSeries, chartWindow.liquidezSeries, chartWindow.months);

  // D-4 · en el mismo orden de ataque que la pestaña activa (avalancha/bola de nieve); consolidar y
  // no tocar no ordenan nada (`debtStrategyOrderedContracts` devuelve []), así que caen al orden
  // declarado de la cartera — el mismo orden que ya usaba el calendario de amortización de abajo.
  const orderedForCalendar = debtStrategyOrderedContracts(deudaRutaSelectedStrategy);
  const calendarContracts = orderedForCalendar.length ? orderedForCalendar : contracts;

  renderDeudaRutaAttackTable(calendarContracts, summary, resultadosById, def);

  const checklist = qs("deudaRutaChecklist");
  const applyButton = qs("deudaRutaApply");
  const reserveConfigured = Number.isFinite(debtStrategyReserveValue);
  const effectiveReserve = debtStrategyEffectiveReserve(debtStrategyReserveValue);
  const reserveOk = (summary.cajaMinima ?? 0) >= effectiveReserve;
  const checks = [
    {
      ok: reserveOk,
      label: reserveOk
        ? reserveConfigured
          ? "Reserva mínima protegida durante toda la ruta"
          : "No baja de 0 € en ningún mes (sin reserva mínima configurada)"
        : reserveConfigured
        ? "La ruta baja de la reserva mínima indicada"
        : "La ruta deja la caja en negativo en algún mes",
    },
    {
      ok: summary.total === 0 ? null : summary.viable,
      label: summary.total === 0
        ? deudaRutaEmptyTimelineText(summary)
        : summary.viable
        ? "Todas las decisiones tienen mes viable"
        : `${summary.total - summary.aplicadas} ${(summary.total - summary.aplicadas) === 1 ? "decisión" : "decisiones"} sin mes viable en este horizonte`,
    },
  ];
  if (checklist) {
    checklist.innerHTML = checks
      .map((check) => `<li class="deuda-ruta-check${check.ok === false ? " is-danger" : check.ok === null ? " is-neutral" : " is-ok"}">${escapeHtml(check.label)}</li>`)
      .join("");
  }
  if (applyButton) applyButton.disabled = summary.total === 0 || !summary.viable;

  // A16-5: siempre visible, no solo con Bola de nieve seleccionada — es contexto de decisión antes
  // de aplicar cualquiera de las dos, no una nota que solo aparece cuando ya se ha elegido.
  const motivationalGapNote = qs("deudaRutaMotivationalGapNote");
  if (motivationalGapNote) motivationalGapNote.textContent = deudaRutaMotivationalGapText(debtStrategyMotivationalGap(baseInput, debtStrategyReserveValue));

  // DI3: aviso aparte de las revolving detectadas, con su orden de prioridad por TAE — no
  // sustituye a la ruta activa, es contexto adicional visible siempre, igual que A16-5.
  const revolvingNote = qs("deudaRutaRevolvingNote");
  if (revolvingNote) revolvingNote.textContent = deudaRutaRevolvingText(DebtContracts?.prioritizeRevolving(contracts) || []);

  const aggregate = debtStrategyAggregateCalendar(summary.decisions, resultadosById, calendarContracts, baseInput.months);
  const baselineInterest = debtAmortizationTotalInterest(calendarContracts, baseInput.months.length);
  const amortChart = qs("deudaRutaAmortChart");
  if (amortChart) amortChart.innerHTML = debtRutaAmortChartHtml(aggregate.series);
  const amortStats = qs("deudaRutaAmortStats");
  if (amortStats) amortStats.innerHTML = debtRutaAmortStatsHtml(aggregate, baselineInterest);

  renderDeudaRutaCalendar(calendarContracts, baseInput.months);
}

// D-4 · qué mes liquida esta ruta cada contrato de golpe (y con qué préstamo nuevo, si es una
// reunificación) — el mismo escaneo de decisiones que ya hace `buildDeudaVivaSeries` para su
// escalón, pero devolviendo los datos que hacen falta para amortizar de verdad el préstamo nuevo
// (cuota y TAE), no solo su magnitud plana.
function debtStrategyPayoffPlan(months, decisions, resultadosById) {
  const payoffMonthByDebt = new Map();
  const nuevosPrestamos = [];
  decisions.forEach((decision) => {
    const resultado = resultadosById.get(decision.id);
    if (resultado?.resultado !== "aplicada" || !resultado.mesResuelto) return;
    if (decision.tipo === "reunificacion") {
      (decision.params.deudaIds || []).forEach((deudaId) => payoffMonthByDebt.set(deudaId, resultado.mesResuelto));
      nuevosPrestamos.push({
        id: `reunificada-${decision.id}`,
        label: "Préstamo de reunificación",
        currentPrincipal: Number(decision.params.nuevoPrincipal) || 0,
        currentPayment: Number(decision.params.nuevaCuota) || 0,
        apr: round2((Number(decision.params.nuevoTIN) || 0) * 100),
        desde: resultado.mesResuelto,
      });
      return;
    }
    payoffMonthByDebt.set(decision.params.deudaId, resultado.mesResuelto);
  });
  return { payoffMonthByDebt, nuevosPrestamos };
}

// El calendario francés natural de debtAmortizationSchedule, más el mes (índice absoluto en
// `months`) en el que la estrategia liquida el contrato de golpe, si lo hace antes de que terminara
// por su cuenta — sin recortar `rows` aquí: una deuda «stalled» (sin cuota que cubra ni el interés)
// solo trae una fila por diseño, no porque el saldo desaparezca el mes siguiente, así que el corte
// real de meses vive en quien agrega (`debtStrategyAggregateCalendar`), no aquí. Sin mes de
// liquidación, o si llega después de que el contrato ya hubiera terminado solo, no hay nada que
// truncar.
function debtAmortizationScheduleForPlan(contract, months, payoffMonthKey) {
  const schedule = debtAmortizationSchedule(contract, months.length);
  if (!payoffMonthKey) return { ...schedule, payoffIndex: null };
  const payoffIndex = months.findIndex((month) => month.monthKey === payoffMonthKey);
  if (payoffIndex < 0 || (schedule.complete && payoffIndex >= schedule.rows.length)) return { ...schedule, payoffIndex: null };
  return { ...schedule, payoffIndex };
}

// D-4 · el calendario agregado que faltaba: capital vivo mes a mes sumando todos los contratos bajo
// la estrategia activa (cada uno con su calendario declarado, truncado si esta ruta lo liquida antes
// de golpe) más el préstamo nuevo de una reunificación desde el mes en que se firma. Con 0
// decisiones (Mín./no-tocar) coincide exactamente con solo mínimos: no hay nada que adelantar.
function debtStrategyAggregateCalendar(decisions, resultadosById, contracts, months) {
  const { payoffMonthByDebt, nuevosPrestamos } = debtStrategyPayoffPlan(months, decisions, resultadosById);
  const entries = contracts.map((contract) => ({
    label: escenarioMotorDebtLabel(contract),
    offset: 0,
    schedule: debtAmortizationScheduleForPlan(contract, months, payoffMonthByDebt.get(contract.id) || null),
  }));
  nuevosPrestamos.forEach((prestamo) => {
    const offset = months.findIndex((month) => month.monthKey === prestamo.desde);
    if (offset < 0) return;
    const remaining = months.slice(offset);
    entries.push({ label: prestamo.label, offset, schedule: { ...debtAmortizationSchedule(prestamo, remaining.length), payoffIndex: null } });
  });

  const capital = months.map(() => 0);
  let totalInterest = 0;
  let firstPayoff = null;
  entries.forEach((entry) => {
    const rows = entry.schedule.rows;
    // Una deuda «stalled» (cuota que no cubre ni el interés, o sin cuota declarada) solo genera UNA
    // fila — `debtAmortizationSchedule` corta ahí a propósito para no fingir una amortización que no
    // ocurre — pero su saldo no desaparece los meses siguientes: sigue ahí, congelado, hasta que la
    // ruta la liquide de golpe (si lo hace) o se acabe el horizonte. Sin este relleno, el agregado la
    // haría desaparecer del total a partir del mes 2, como si se hubiera pagado sola.
    const flatBalance = entry.schedule.stalled && rows.length ? rows[rows.length - 1].balance : null;
    // El corte real de la ruta (si lo hay) manda incluso sobre el relleno congelado: a partir de ahí
    // no queda saldo, se haya llegado ahí amortizando de verdad o estancado.
    const cutoff = entry.schedule.payoffIndex ?? Infinity;
    for (let index = entry.offset; index < capital.length && index < cutoff; index += 1) {
      const localIndex = index - entry.offset;
      if (localIndex < rows.length) {
        capital[index] += rows[localIndex].balance;
        totalInterest += rows[localIndex].interest;
      } else if (flatBalance !== null) {
        capital[index] += flatBalance;
      }
    }
    const completionIndex =
      entry.schedule.payoffIndex !== null && entry.schedule.payoffIndex !== undefined
        ? entry.schedule.payoffIndex
        : entry.schedule.complete && entry.schedule.rows.length
        ? entry.offset + entry.schedule.rows.length - 1
        : null;
    if (completionIndex !== null && completionIndex >= 0 && completionIndex < months.length && (!firstPayoff || completionIndex < firstPayoff.index)) {
      firstPayoff = { index: completionIndex, label: entry.label };
    }
  });
  // Recorta la cola de meses ya saldados (capital 0): el mockup deja de dibujar barras en cuanto la
  // deuda llega a cero, no arrastra el resto del horizonte del motor (hasta 10 años) en blanco.
  let lastActive = capital.length - 1;
  while (lastActive > 0 && capital[lastActive] <= 0.01) lastActive -= 1;
  return {
    series: capital.slice(0, lastActive + 1).map((value, index) => ({ monthKey: months[index].monthKey, month: months[index].month, capital: round2(Math.max(0, value)) })),
    totalInterest: round2(totalInterest),
    firstPayoff: firstPayoff ? { label: firstPayoff.label, month: months[firstPayoff.index]?.month, monthKey: months[firstPayoff.index]?.monthKey } : null,
  };
}

// El total de intereses «solo mínimos»: la misma cuota francesa de cada contrato, nunca tocada por
// ninguna decisión — el mismo cálculo que ya pinta cada `<details>` del calendario por contrato, solo
// que sumado. Es el baseline con el que D-4 compara la estrategia activa.
function debtAmortizationTotalInterest(contracts, maxMonths) {
  return round2(contracts.reduce((sum, contract) => sum + debtAmortizationSchedule(contract, maxMonths).rows.reduce((s, row) => s + row.interest, 0), 0));
}

function debtRutaAmortChartHtml(series) {
  if (!series.length) return '<p class="e19-kpi-note">Sin deuda viva: no hay calendario que proyectar.</p>';
  const max = Math.max(1, ...series.map((row) => row.capital));
  const bars = series
    .map(
      (row) =>
        `<div class="deuda-ruta-amort-bar" style="height:${Math.max(2, Math.round((row.capital / max) * 100))}%" title="${escapeHtml(row.month)} · ${money(row.capital, true)}"></div>`
    )
    .join("");
  const mid = series[Math.floor((series.length - 1) / 2)];
  return `<div class="deuda-ruta-amort-chart">${bars}</div>
    <div class="deuda-ruta-amort-axis"><span>${escapeHtml(series[0]?.month || "")}</span><span>${escapeHtml(mid?.month || "")}</span><span>${escapeHtml(series.at(-1)?.month || "")}</span></div>`;
}

function debtRutaAmortStatsHtml(aggregate, baselineInterest) {
  const delta = round2(baselineInterest - aggregate.totalInterest);
  const deltaText =
    Math.abs(delta) < 0.01
      ? "Igual que solo mínimos: esta ruta no adelanta ningún pago."
      : delta > 0
      ? `${money(delta, true)} menos que solo mínimos`
      : `${money(Math.abs(delta), true)} más que solo mínimos`;
  return `
    <div class="deuda-ruta-amort-stat"><span>Primer contrato liquidado</span><strong>${
      aggregate.firstPayoff ? `${escapeHtml(aggregate.firstPayoff.month)} · ${escapeHtml(aggregate.firstPayoff.label)}` : "Ninguno dentro de este horizonte"
    }</strong></div>
    <div class="deuda-ruta-amort-stat"><span>Intereses totales</span><strong>${money(aggregate.totalInterest, true)}</strong></div>
    <div class="deuda-ruta-amort-stat"><span>Frente a solo mínimos</span><strong>${escapeHtml(deltaText)}</strong></div>
  `;
}

function renderDeudaRutaCalendar(contracts, months) {
  const container = qs("deudaRutaCalendar");
  if (!container) return;
  if (!contracts.length) {
    container.innerHTML = '<p class="e19-kpi-note">Sin deudas vivas: no hay calendario que mostrar.</p>';
    return;
  }
  container.innerHTML = contracts
    .map((contract) => {
      const schedule = debtAmortizationSchedule(contract, months.length);
      const totalInterest = round2(schedule.rows.reduce((sum, row) => sum + row.interest, 0));
      const label = escenarioMotorDebtLabel(contract);
      const summary = schedule.stalled
        ? !(Number(contract.currentPayment) > 0)
          ? `${label} · sin cuota declarada: no hay calendario que proyectar`
          : `${label} · la cuota declarada no cubre ni el interés: no amortiza`
        : !schedule.complete
        ? `${label} · no llega a saldo cero dentro de los ${months.length} meses del horizonte`
        : `${label} · saldada en ${months[schedule.rows.length - 1]?.month || "—"} · ${money(totalInterest, true)} de interés total`;
      const rowsHtml = schedule.rows
        .map(
          (row) => `<tr>
            <td>${escapeHtml(months[row.month - 1]?.month || `Mes ${row.month}`)}</td>
            <td>${money(row.payment, true)}</td>
            <td>${money(row.interest, true)}</td>
            <td>${money(row.principal, true)}</td>
            <td>${money(row.balance, true)}</td>
          </tr>`
        )
        .join("");
      return `<details class="deuda-ruta-calendar-item">
          <summary>${escapeHtml(summary)}</summary>
          <div class="table-wrap">
            <table class="e19-table">
              <thead><tr><th>Mes</th><th>Cuota</th><th>Interés</th><th>Capital</th><th>Saldo</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </details>`;
    })
    .join("");
}

function handleDeudaRutaTab(strategyId) {
  deudaRutaSelectedStrategy = strategyId;
  renderDeudaRuta();
}

function handleDeudaRutaApply() {
  debtStrategyDecisionsToEscenario(deudaRutaSelectedStrategy);
  escenarioMotorNavigate("escenario-aplicar");
}

// D-1 · Ruta, Comparar y Contratos comparten una misma barra de pestañas de pantalla (distinta de
// `deudaRutaTabs`, que son las cuatro estrategias dentro de Ruta). No se fusionan en una sola
// sección: Ruta y Comparar ya eran pantallas completas del epic V3, y Contratos es la única de las
// tres que se construye desde cero ahora — cada una sigue siendo su propio `view-section` con su
// propio hash, solo se enlazan visualmente como pestañas.
// I1 (Contabilidadcasa 2.0): «Apalancamiento» (5ª pestaña, OPT-24) sale de aquí hacia el hub
// Inversión (`INVERSION_SCREEN_TABS`, views/inversion.js) — vuelve a las 4 pestañas de siempre.
// D-N28 (21/11/2026, decisión del hogar: «Sí» a UND-15): tres pestañas, Plan · Contratos · Ofertas. Plan es la de siempre de Ruta (el
// plan óptimo arriba, el camino y el calendario); Ofertas agrupa Comparar, Préstamo y el simulador visual, que responden a «¿y si
// aceptamos esta oferta?», en una segunda fila. Las cinco pantallas siguen siendo `view-section` propias con su hash de siempre: los
// enlaces viejos (#deuda-ruta, #deuda-comparar…) llevan a su sitio y no se retira nada.
const DEUDA_SCREEN_TABS = [
  { id: "deuda-ruta", label: "Plan" },
  { id: "deuda-contratos", label: "Contratos" },
  { id: "deuda-comparar", label: "Ofertas", screens: ["deuda-comparar", "deuda-prestamo", "deuda-simulador"] },
];
const DEUDA_OFERTAS_TABS = [
  { id: "deuda-comparar", label: "Comparar" },
  { id: "deuda-prestamo", label: "Préstamo" },
  { id: "deuda-simulador", label: "Simulador visual" },
];
const DEUDA_SCREEN_TAB_NAV_IDS = {
  "deuda-ruta": "deudaRutaScreenTabs",
  "deuda-comparar": "deudaCompararScreenTabs",
  "deuda-prestamo": "deudaPrestamoScreenTabs",
  "deuda-contratos": "deudaContratosScreenTabs",
  "deuda-simulador": "deudaSimuladorScreenTabs",
};
const DEUDA_OFERTAS_NAV_IDS = {
  "deuda-comparar": "deudaCompararOfertasTabs",
  "deuda-prestamo": "deudaPrestamoOfertasTabs",
  "deuda-simulador": "deudaSimuladorOfertasTabs",
};

// La pestaña de arriba a la que pertenece una pantalla (Ofertas para Comparar, Préstamo y el simulador).
function deudaScreenTabOf(screenId) {
  return DEUDA_SCREEN_TABS.find((tab) => tab.id === screenId || (tab.screens || []).includes(screenId)) || null;
}

// D10 (Contabilidadcasa 2.0): las pestañas llevan número de paso y las anteriores a la activa se marcan "is-done" (mismo lenguaje
// visual que el asistente de importación). "Progreso" es solo la posición en esta secuencia: todas leen la misma puerta
// (debtContractBundle(), ver D-2 más abajo), así que "completado" no valida datos, solo el recorrido.
function deudaScreenTabsHtml(activeId) {
  // OPT-4 (axe: aria-allowed-attr, crítico): cada pestaña es un enlace real a otra ruta con su propio hash (son view-section
  // independientes, no un único panel), así que `aria-selected` no vale; `aria-current="page"` marca el enlace activo, como el menú.
  const activeTab = deudaScreenTabOf(activeId);
  const activeIndex = activeTab ? DEUDA_SCREEN_TABS.indexOf(activeTab) : -1;
  return DEUDA_SCREEN_TABS.map((tab, index) => {
    const isActive = tab === activeTab;
    const isDone = activeIndex >= 0 && index < activeIndex;
    const stateClass = isActive ? " is-active" : isDone ? " is-done" : "";
    const current = isActive ? (tab.id === activeId ? ' aria-current="page"' : ' aria-current="true"') : "";
    return `<a class="e19-registrar-tab${stateClass}" href="#${tab.id}"${current}><span class="e19-registrar-tab-step" aria-hidden="true">${index + 1}</span>${escapeHtml(tab.label)}</a>`;
  }).join("");
}

// D-N28: la segunda fila de Ofertas (sin número: no es un recorrido en orden, como las áreas de Hoy).
function deudaOfertasTabsHtml(activeId) {
  return DEUDA_OFERTAS_TABS.map((tab) => {
    const isActive = tab.id === activeId;
    return `<a class="deuda-ofertas-tab${isActive ? " is-active" : ""}" href="#${tab.id}"${isActive ? ' aria-current="page"' : ""}>${escapeHtml(tab.label)}</a>`;
  }).join("");
}

function renderDeudaScreenTabs(activeId) {
  const nav = qs(DEUDA_SCREEN_TAB_NAV_IDS[activeId]);
  if (nav) nav.innerHTML = deudaScreenTabsHtml(activeId);
  const ofertas = qs(DEUDA_OFERTAS_NAV_IDS[activeId]);
  if (ofertas) ofertas.innerHTML = deudaOfertasTabsHtml(activeId);
}

const DEUDA_FLOW_NAV_IDS = {
  "deuda-ruta": "deudaRutaFlowNav",
  "deuda-comparar": "deudaCompararFlowNav",
  "deuda-prestamo": "deudaPrestamoFlowNav",
  "deuda-contratos": "deudaContratosFlowNav",
  "deuda-simulador": "deudaSimuladorFlowNav",
};

// D10: un par de enlaces "Anterior/Siguiente" al pie de cada pantalla, como enlaces reales al hash de la vecina. D-N28: el recorrido
// es Plan → Contratos → Comparar → Préstamo → Simulador visual (las tres últimas, dentro de Ofertas). Sin "Anterior" en la primera
// ni "Siguiente" en la última.
const DEUDA_FLOW = [
  { id: "deuda-ruta", label: "Plan" },
  { id: "deuda-contratos", label: "Contratos" },
  ...DEUDA_OFERTAS_TABS.map((tab) => ({ id: tab.id, label: `Ofertas: ${tab.label}` })),
];

function deudaFlowNavHtml(activeId) {
  const index = DEUDA_FLOW.findIndex((tab) => tab.id === activeId);
  if (index < 0) return "";
  const prev = index > 0 ? DEUDA_FLOW[index - 1] : null;
  const next = index < DEUDA_FLOW.length - 1 ? DEUDA_FLOW[index + 1] : null;
  const prevHtml = prev ? `<a class="e19-btn e19-btn-secondary" href="#${prev.id}">← ${escapeHtml(prev.label)}</a>` : "<span></span>";
  const nextHtml = next ? `<a class="e19-btn e19-btn-primary" href="#${next.id}">${escapeHtml(next.label)} →</a>` : "<span></span>";
  return `${prevHtml}${nextHtml}`;
}

function renderDeudaFlowNav(activeId) {
  const nav = qs(DEUDA_FLOW_NAV_IDS[activeId]);
  if (nav) nav.innerHTML = deudaFlowNavHtml(activeId);
}

// D-2 · Contratos como dato canónico editable. DEBT_PORTFOLIO es la cartera de ejemplo; aquí se
// corrige capital pendiente, TAE o cuota cuando no coinciden con el contrato real. La corrección
// se guarda por contrato en `debtContractOverrides` y pasa por `debtContractBundle()` — la misma
// puerta que ya leen Ruta, Comparar, Hoy y el motor de escenarios, así que no hace falta avisar a
// nadie más: en cuanto se guarda, todo lo que lee la cartera ve el valor corregido la próxima vez
// que se renderiza.
function deudaContratosStatusBadge(paymentStatus) {
  const map = {
    active: { label: "Activa", tone: "e19-badge-neutral" },
    suspended: { label: "Pagos suspendidos", tone: "e19-badge-warning" },
    reunified: { label: "Reunificada", tone: "e19-badge-neutral" },
    settled: { label: "Liquidada", tone: "e19-badge-success" },
  };
  return map[paymentStatus] || { label: paymentStatus || "—", tone: "e19-badge-neutral" };
}

function deudaContratosQualityBadge(quality) {
  const missing = quality?.missing?.length || 0;
  if (!missing) return { label: "Dato completo", tone: "e19-badge-success" };
  if (quality?.confidence === "medium") return { label: `Falta ${missing} ${missing === 1 ? "dato" : "datos"}`, tone: "e19-badge-warning" };
  return { label: `${missing === 1 ? "Falta" : "Faltan"} ${missing} ${missing === 1 ? "dato" : "datos"}`, tone: "e19-badge-danger" };
}

function deudaContratosStatusOptionsHtml(current) {
  return DEBT_CONTRACT_ADD_STATUSES.map(
    (value) => `<option value="${value}"${value === current ? " selected" : ""}>${escapeHtml(deudaContratosStatusBadge(value).label)}</option>`
  ).join("");
}

// D9 (Contabilidadcasa 2.0): barra visual de progreso «pagado vs. pendiente» sobre initialPrincipal/
// currentPrincipal, ambos ya declarados por contrato — ningún cálculo nuevo. Sin capital inicial
// declarado (0, o igual al pendiente porque nunca se corrigió tras dar de alta el contrato), no hay
// nada honesto que mostrar como "pagado": se dice explícitamente en vez de fingir un 0% que no es
// un progreso real, solo la ausencia del dato. El "ahorro de intereses" que pedía la nota original
// del backlog no se añade aquí: la única cifra de ese tipo que calcula la app (AP1/APX6) es el
// resultado de una simulación puntual con un importe elegido a mano, no un dato pasivo de la ficha
// del contrato — pintarla aquí sin ese importe sería inventar una precisión que no existe.
function deudaContratosProgressHtml(contract) {
  const initial = round2(Number(contract.initialPrincipal) || 0);
  const current = Math.max(0, round2(Number(contract.currentPrincipal) || 0));
  if (!(initial > 0) || initial <= current) {
    return `<span class="e19-kpi-note" title="Declara el capital inicial del contrato para ver el progreso">Sin capital inicial declarado</span>`;
  }
  const paid = Math.max(0, round2(initial - current));
  const paidPct = Math.min(100, Math.round((paid / initial) * 100));
  return `<div class="deuda-contratos-progress">
      <div class="deuda-contratos-progress-bar"><span style="width:${paidPct}%"></span></div>
      <small>${money(paid, true)} pagado (${paidPct}%) de ${money(initial, true)}</small>
    </div>`;
}

// SVD-3 (17/11/2026): el acuerdo aceptado se guarda junto a las correcciones del contrato (`debtContractOverrides`), pero no es
// una corrección a mano: no cuenta como «Editado».
function deudaContratoEditadoAMano(id) {
  return Object.keys(debtContractOverrides[id] || {}).some((field) => field !== "agreement");
}

function deudaContratosAcuerdoHtml(contract) {
  const agreement = contract.agreement;
  if (agreement?.status !== "accepted" || !debtContractOverrides[contract.id]?.agreement) return "";
  const id = escapeHtml(contract.id);
  const terms = [
    agreement.settlementAmount > 0 ? `pago de ${money(agreement.settlementAmount, true)}` : "",
    agreement.payment > 0 && agreement.duration > 0 ? `${agreement.duration} cuotas de ${money(agreement.payment, true)}` : "",
  ].filter(Boolean).join(" + ");
  const desde = agreement.startMonth ? ` desde ${agreement.startMonth.split("-").reverse().join("/")}` : "";
  // SVD-5: si su pago sigue en el plan y si ya sale en los extractos.
  const seguimiento = typeof svdSeguimientoDe === "function" ? svdSeguimientoDe(contract.id) : null;
  const aviso = deudaContratosSeguimientoHtml(contract, seguimiento);
  return `<div class="deuda-contratos-acuerdo">
      <span class="e19-badge e19-badge-success" title="${escapeHtml(`Acuerdo aceptado: ${terms}${desde}`)}">Acuerdo aceptado</span>
      <small>${escapeHtml(terms)}${escapeHtml(desde)}</small>
      ${agreement.documentId ? `<button type="button" class="secondary-button" data-svd-ver-justificante="${id}">Ver justificante</button>` : ""}
      <button type="button" class="secondary-button" data-svd-quitar-acuerdo="${id}">Quitar el acuerdo</button>
      ${aviso}
    </div>`;
}

function deudaContratosSeguimientoHtml(contract, seguimiento) {
  if (!seguimiento) return "";
  const id = escapeHtml(contract.id);
  const fecha = (iso) => String(iso || "").split("-").reverse().join("/");
  if (contract.agreement?.fulfilledAt || seguimiento.estado === "ya-liquidado") {
    const pagado = contract.agreement?.paymentDate ? ` Pago del ${escapeHtml(fecha(contract.agreement.paymentDate))}.` : "";
    return `<small data-svd-seguimiento="cumplido">Acuerdo cumplido: contrato liquidado.${pagado}</small>`;
  }
  if (seguimiento.plan === "sin-decision") {
    return `<small data-svd-seguimiento="sin-decision"><strong>Su pago ya no está en el plan</strong> (se quitó en Plan › Decisiones): Ruta sigue el acuerdo, pero la previsión no paga ese dinero.</small>
      <button type="button" class="secondary-button" data-svd-reapuntar="${id}">Volver a apuntarlo en el plan</button>`;
  }
  if (seguimiento.estado === "cumplido") {
    const pago = seguimiento.pago;
    const como = pago?.match === "por-importe" ? " (por el importe; el movimiento no lleva el nombre de la entidad)" : "";
    return `<small data-svd-seguimiento="cumplido">El pago pactado sale en el extracto${pago ? `: ${money(pago.amount, true)} el ${escapeHtml(fecha(pago.date))}, «${escapeHtml(pago.label)}»${escapeHtml(como)}` : ""}.</small>
      <button type="button" class="secondary-button" data-svd-liquidar="${id}">Marcar el contrato como liquidado</button>`;
  }
  if (seguimiento.cuotas) return `<small data-svd-seguimiento="${escapeHtml(seguimiento.estado)}">Cuotas pactadas vistas en el extracto: ${seguimiento.cuotas.vistas} de ${seguimiento.cuotas.pactadas}.</small>`;
  if (seguimiento.estado === "sin-pago") return `<small data-svd-seguimiento="sin-pago">El mes del pago ya pasó y no se ve en los extractos: ¿se ha importado el extracto de ese mes?</small>`;
  return "";
}

function deudaContratosRowHtml(contract) {
  const edited = deudaContratoEditadoAMano(contract.id);
  const isCustom = Boolean(contract.custom);
  const quality = deudaContratosQualityBadge(contract.dataQuality);
  const aprValue = contract.apr === null || contract.apr === undefined ? "" : contract.apr;
  const installments = Math.max(0, Math.floor(Number(contract.remainingInstallments) || 0));
  const id = escapeHtml(contract.id);
  const entityLabel = escapeHtml(contract.entity);
  return `<tr data-deuda-contrato-row="${id}"${isCustom ? ' class="deuda-contratos-row-custom"' : ""}>
      <td class="deuda-contratos-entity">
        <input type="text" class="deuda-contratos-entity-input" maxlength="80" data-deuda-contrato-id="${id}" data-deuda-contrato-field="entity" value="${entityLabel}" aria-label="Entidad de ${entityLabel}" />
        <span class="deuda-contratos-entity-meta">
          <input type="text" maxlength="40" placeholder="Tipo" data-deuda-contrato-id="${id}" data-deuda-contrato-field="type" value="${escapeHtml(contract.type)}" aria-label="Tipo de contrato de ${entityLabel}" />
          <input type="text" maxlength="60" placeholder="Número" data-deuda-contrato-id="${id}" data-deuda-contrato-field="number" value="${escapeHtml(contract.number || "")}" aria-label="Número de contrato de ${entityLabel}" />
        </span>
        ${contract.reunified ? `<a href="#deuda-ruta" aria-label="Ver Plan reunificado de ${entityLabel}">Ver Plan reunificado</a>` : ""}
      </td>
      <td><input type="number" min="0" step="0.01" inputmode="decimal" data-deuda-contrato-id="${id}" data-deuda-contrato-field="initialPrincipal" value="${round2(contract.initialPrincipal)}" placeholder="sin dato" aria-label="Capital inicial de ${entityLabel}" /></td>
      <td><input type="number" min="0" step="0.01" inputmode="decimal" data-deuda-contrato-id="${id}" data-deuda-contrato-field="currentPrincipal" value="${round2(contract.currentPrincipal)}" aria-label="Capital pendiente de ${entityLabel}" /></td>
      <td>${deudaContratosProgressHtml(contract)}</td>
      <td><input type="number" min="0" max="60" step="0.01" inputmode="decimal" data-deuda-contrato-id="${id}" data-deuda-contrato-field="apr" value="${aprValue}" placeholder="sin dato" aria-label="TAE de ${entityLabel}" /></td>
      <td><input type="number" min="0" step="0.01" inputmode="decimal" data-deuda-contrato-id="${id}" data-deuda-contrato-field="currentPayment" value="${round2(contract.currentPayment)}" aria-label="Cuota mensual de ${entityLabel}" /></td>
      <td><input type="number" min="0" max="100" step="1" inputmode="numeric" data-deuda-contrato-id="${id}" data-deuda-contrato-field="fiscalDeductionPct" value="${contract.fiscalDeductionPct > 0 ? contract.fiscalDeductionPct : ""}" placeholder="0" aria-label="Deducción fiscal de ${entityLabel} (%)" /></td>
      <td><input type="number" min="0" step="1" inputmode="numeric" data-deuda-contrato-id="${id}" data-deuda-contrato-field="remainingInstallments" value="${installments}" aria-label="Plazos restantes de ${entityLabel}" /></td>
      <td><select data-deuda-contrato-id="${id}" data-deuda-contrato-field="paymentStatus" aria-label="Estado de ${entityLabel}">${deudaContratosStatusOptionsHtml(contract.paymentStatus)}</select></td>
      <td><span class="e19-badge ${quality.tone}">${escapeHtml(quality.label)}</span>${edited ? ' <span class="e19-badge e19-badge-neutral">Editado</span>' : ""}${deudaContratosAcuerdoHtml(contract)}
        <button type="button" class="secondary-button deuda-kit-boton" data-kit-entidad="${id}" aria-label="Kit para hablar con ${entityLabel}">Kit para la entidad</button></td>
      <td><button type="button" class="deuda-contratos-row-remove" data-deuda-contrato-remove="${id}" aria-label="Eliminar el contrato de ${entityLabel}">×</button></td>
    </tr>`;
}

function renderDeudaContratos() {
  globalThis.attachKitEntidad?.(document); // UND-13 (kit-entidad-ui.js): el kit para hablar con cada entidad, desde la fila
  renderDeudaScreenTabs("deuda-contratos");
  renderDeudaFlowNav("deuda-contratos");
  const capacityEl = qs("deudaContratosCapacity"); // TRE-D5b (D-N44): la capacidad, en la cabecera
  if (capacityEl) capacityEl.innerHTML = debtCapacityHtml(debtCapacityStatus());
  const body = qs("deudaContratosTable");
  if (!body) return;
  const contracts = debtContractSourceRows();
  body.innerHTML = `<thead><tr>
        <th>Entidad</th><th>Capital inicial</th><th>Capital pendiente</th><th>Progreso</th><th>TAE</th><th>Cuota mensual</th><th>Deducción fiscal (%)</th><th>Plazos restantes</th><th>Estado</th><th>Calidad del dato</th><th><span class="sr-only">Acciones</span></th>
      </tr></thead>
      <tbody>${contracts.map(deudaContratosRowHtml).join("")}</tbody>`;
  const overriddenCount = contracts.filter((contract) => deudaContratoEditadoAMano(contract.id)).length;
  const note = qs("deudaContratosNote");
  if (note) {
    note.textContent = overriddenCount
      ? `${overriddenCount} de ${contracts.length} ${contracts.length === 1 ? "contrato" : "contratos"} con capital, TAE o cuota corregidos a mano. Se usan en Ruta, Comparar y en las cifras de deuda de Hoy.`
      : `Valores declarados de ejemplo (${contracts.length} ${contracts.length === 1 ? "contrato" : "contratos"}). Corrige capital, TAE o cuota si no coinciden con el contrato real — se guardan en este navegador y no en ningún sitio más.`;
  }
  const detectadosEl = qs("deudaContratosDetectados");
  if (detectadosEl) detectadosEl.innerHTML = `${deudaContratosDetectadosHtml(deudaContratosRecibos())}${typeof deudaContratosVariosHtml === "function" ? deudaContratosVariosHtml() : ""}`;
  const cuadreEl = qs("deudaContratosCuadre");
  if (cuadreEl) cuadreEl.innerHTML = `${deudaContratosCuadreHtml(debtCapitalCuadre())}${typeof svdCuotasPlanModelo === "function" ? deudaContratosCuotasPlanHtml(svdCuotasPlanModelo()) : ""}`;
  renderDeb5FiscalPriority(contracts);
  renderDeb16PayoffOrder(contracts);
  renderDeb13DormantExpensiveDebtAlert(contracts);
  renderD5DebtAssetCrossing(contracts);
  renderGob16ClauseWatch(contracts);
  renderDeb6DebtChecklist(contracts);
  globalThis.renderDeudaContratosV2?.(); // TRE-D4 (views/deuda-contratos-v2.js): la vista nueva, con lo que se acaba de pintar
}

// DEB5 (Oleada 3, Bloque 4): prioridad multideuda ajustada por fiscalidad — orden de "mayor coste
// real" entre TODAS las deudas activas con TAE declarado, usando el TAE efectivo tras la deducción
// fiscal de cada contrato (columna de arriba). Se recalcula en cada redibujado de la tabla, sin
// formulario propio: la única fuente de datos es la propia tabla de contratos.
function renderDeb5FiscalPriority(contracts) {
  const note = qs("deb5FiscalPriorityNote");
  if (!note) return;
  const engine = window.FinanceDebtContracts;
  const result = engine?.fiscalAdjustedDebtPriority?.(contracts);
  if (!result || !result.calculable) {
    note.innerHTML = `<p class="e19-kpi-note">Sin deudas activas con TAE declarado todavía — nada que priorizar.</p>`;
    return;
  }
  const items = result.rows
    .map((row) => `<li class="commit-barrier-item">${row.priorityRank}. <strong>${escapeHtml(row.entity)}</strong> — TAE nominal ${row.nominalAprPct}%${row.fiscalDeductionPct > 0 ? `, ${row.fiscalDeductionPct}% deducible → TAE efectivo <strong>${row.effectiveAprPct}%</strong>` : ""}</li>`)
    .join("");
  const warning = result.reorderedByFiscal
    ? `<p class="e19-kpi-note is-warn">La deducción fiscal cambia este orden frente al TAE nominal solo — revisa antes de amortizar "la de interés más alto" sin más.</p>`
    : "";
  note.innerHTML = `<ol class="commit-barrier-list">${items}</ol>${warning}`;
}

// DEB16 (Oleada 4, Bloque 6, DE-8): DEB5 (arriba) ordena todas las deudas activas por coste real
// (TAE efectivo tras deducción fiscal) — la lógica de "avalancha" de los métodos clásicos de repago
// de varias deudas. Nunca pregunta si el hogar prefiere en su lugar "bola de nieve" (empezar por la
// de menor capital pendiente, para ir cerrando deudas antes y ganar impulso psicológico, aunque no
// sea la de mayor coste). Distinto de DEB7 (preferencia agregada coste-mínimo vs. libre-de-deudas
// sobre el veredicto de UNA deuda en AP1): aquí la pregunta es el ORDEN entre VARIAS deudas
// simultáneas, no si amortizar o invertir. `simulateDebtConsolidation` (DEB6) da el coste de
// consolidar, nunca este orden. Reutiliza tal cual las mismas filas ya calculadas por
// `fiscalAdjustedDebtPriority()` (DEB5, misma llamada de arriba) — sin filtro ni motor propio — y
// solo las reordena según la estrategia declarada. Nunca decide cuál de las dos "es mejor": ambas
// son igual de válidas, una prioriza el coste financiero y la otra el impulso de ver deudas cerradas.
const DEB16_STRATEGY_LABEL = {
  avalancha: "avalancha (mayor coste real primero)",
  "bola-de-nieve": "bola de nieve (menor capital pendiente primero)",
};

function deb16PayoffStrategy() {
  return state?.deb16PayoffStrategy === "bola-de-nieve" ? "bola-de-nieve" : "avalancha";
}

function syncDeb16PayoffStrategyControl() {
  const select = qs("deb16PayoffStrategySelect");
  if (select && document.activeElement !== select) select.value = deb16PayoffStrategy();
}

function handleDeb16PayoffStrategyChange() {
  if (!state) return;
  state.deb16PayoffStrategy = qs("deb16PayoffStrategySelect")?.value === "bola-de-nieve" ? "bola-de-nieve" : "avalancha";
  saveScenarioSettings();
  syncDeb16PayoffStrategyControl();
  renderDeb16PayoffOrder();
}

function deb16OrderedRows(priorityResult, strategy) {
  if (!priorityResult || !priorityResult.calculable) return [];
  const ordered = strategy === "bola-de-nieve"
    ? [...priorityResult.rows].sort((a, b) => a.currentPrincipal - b.currentPrincipal)
    : [...priorityResult.rows].sort((a, b) => b.effectiveAprPct - a.effectiveAprPct);
  return ordered.map((row, index) => ({ ...row, payoffRank: index + 1 }));
}

function deb16PayoffOrderHtml(priorityResult, strategy) {
  const rows = deb16OrderedRows(priorityResult, strategy);
  if (!rows.length) return `<p class="e19-kpi-note">Sin deudas activas con TAE declarado todavía — nada que ordenar.</p>`;
  const items = rows
    .map((row) => `<li class="commit-barrier-item">${row.payoffRank}. <strong>${escapeHtml(row.entity)}</strong> — ${money(row.currentPrincipal, true)} pendiente${strategy === "avalancha" ? `, TAE efectivo ${row.effectiveAprPct}%` : ""}</li>`)
    .join("");
  return `<p class="e19-kpi-note">Estrategia declarada: ${DEB16_STRATEGY_LABEL[strategy] || strategy}.</p><ol class="commit-barrier-list">${items}</ol>`;
}

function renderDeb16PayoffOrder(contracts) {
  const note = qs("deb16PayoffOrderNote");
  const engine = window.FinanceDebtContracts;
  if (!note || !engine) return;
  syncDeb16PayoffStrategyControl();
  const priorityResult = engine.fiscalAdjustedDebtPriority(contracts || debtContractSourceRows());
  note.innerHTML = deb16PayoffOrderHtml(priorityResult, deb16PayoffStrategy());
}

// DEB13 (Oleada 4, Bloque 6): alerta de "deuda cara dormida" — DEB5 (arriba) ya prioriza QUÉ deuda
// amortizar primero, pero nunca avisa cuando el coste real de una deuda concreta (TAE efectivo tras
// deducción fiscal) supera con claridad la rentabilidad que la propia cartera del hogar espera
// obtener (IV5), mientras nadie la está amortizando de hecho — "dormida" porque no está bajo
// revisión activa en el comparador AP1. Cruce automático nuevo con compareAmortizeVsInvest (AP1):
// mismo motor que ya usa el propio comparador, aplicado aquí con el capital pendiente y el plazo
// real de cada contrato en vez de un importe/horizonte escrito a mano, para evaluar TODA deuda
// activa sin esperar a que el hogar la seleccione en AP1. Nunca decide amortizar por su cuenta:
// solo señala qué deuda(s) cumplen la condición, dejando la acción al comparador de siempre.
function deb13DormantExpensiveDebtAlerts(contracts) {
  const priorityEngine = window.FinanceDebtContracts;
  const comparator = window.FinanceDebtComparator;
  const portfolioEngine = window.FinanceCanonicalPortfolio;
  if (!priorityEngine || !comparator || !portfolioEngine) return [];
  const annualReturnPct = iv5PortfolioAnnualReturnPct();
  if (annualReturnPct === null) return [];
  const priority = priorityEngine.fiscalAdjustedDebtPriority(contracts);
  if (!priority.calculable) return [];
  const contractsById = new Map((contracts || []).map((contract) => [contract.id, contract]));
  return priority.rows
    .map((row) => {
      const contract = contractsById.get(row.id);
      const months = Math.round(Number(contract?.remainingInstallments) || 0);
      if (!(row.currentPrincipal > 0) || months <= 0) return null;
      const investmentResult = portfolioEngine.opportunityCost({ amount: row.currentPrincipal, months, annualReturnPct });
      const result = comparator.compareAmortizeVsInvest({
        amount: row.currentPrincipal, months, debtAnnualRatePct: row.effectiveAprPct,
        remainingPrincipal: row.currentPrincipal, investmentResult,
      });
      if (!result.calculable || result.assessment !== "amortizar") return null;
      return { entity: row.entity, effectiveAprPct: row.effectiveAprPct, annualReturnPct, amortizeSavings: result.amortizeSavings, investGain: result.investGain };
    })
    .filter(Boolean);
}

function renderDeb13DormantExpensiveDebtAlert(contracts) {
  const note = qs("deb13DormantDebtAlert");
  if (!note) return;
  const alerts = deb13DormantExpensiveDebtAlerts(contracts);
  if (!alerts.length) {
    note.innerHTML = "";
    return;
  }
  const items = alerts
    .map((alert) => `<li class="commit-barrier-item warning"><strong>${escapeHtml(alert.entity)}</strong>: TAE efectivo ${alert.effectiveAprPct}% frente al ${alert.annualReturnPct}% que rinde hoy tu cartera — amortizarla ahorraría ${money(alert.amortizeSavings, true)} de intereses frente a los ${money(alert.investGain, true)} que ganarías manteniéndola invertida en ese mismo plazo.</li>`)
    .join("");
  note.innerHTML = `<p class="e19-kpi-note is-warn"><strong>Deuda cara dormida (DEB13):</strong> ninguna acción activa la está amortizando, y su coste real ya supera lo que tu cartera espera rendir.</p><ul class="commit-barrier-list">${items}</ul>`;
}

// D5 (Contabilidadcasa 2.0): DEB13 (arriba) ya avisa SI conviene amortizar frente al XIRR agregado
// de la cartera, pero nunca dice CON QUÉ posición concreta se pagaría ni cuenta el coste fiscal
// real de venderla — cruza el inventario de deuda con las posiciones reales de
// normalizePositions() (IV1/IV2) vía debtCancellationCandidates() (canonical-debt-comparator.js):
// para cada deuda activa, qué posición(es) cubrirían su principal pendiente neto de ese impuesto, y
// si el ahorro de intereses de amortizar (mismo compareAmortizeVsInvest de siempre) sigue ganando
// una vez restado ese coste fiscal real. Nunca decide ni ejecuta nada — solo señala.
function d5DebtAssetCrossingRows(contracts) {
  const priorityEngine = window.FinanceDebtContracts;
  const comparator = window.FinanceDebtComparator;
  const portfolioEngine = window.FinanceCanonicalPortfolio;
  if (!priorityEngine || !comparator || !portfolioEngine) return [];
  const annualReturnPct = iv5PortfolioAnnualReturnPct();
  if (annualReturnPct === null) return [];
  const priority = priorityEngine.fiscalAdjustedDebtPriority(contracts);
  if (!priority.calculable) return [];
  const positions = portfolioEngine.normalizePositions(iv1PositionsList()).positions;
  const crossing = comparator.debtCancellationCandidates({
    debts: priority.rows,
    positions,
    savingsTaxRatePct: dividendSpanishSavingsRatePct(),
  });
  if (!crossing.calculable) return [];
  const contractsById = new Map((contracts || []).map((contract) => [contract.id, contract]));
  return crossing.rows.map((row) => {
    if (!row.fundable) return { ...row, calculable: false };
    const priorityRow = priority.rows.find((item) => item.id === row.id);
    const contract = contractsById.get(row.id);
    const months = Math.round(Number(contract?.remainingInstallments) || 0);
    if (!priorityRow || months <= 0) return { ...row, calculable: false };
    const investmentResult = portfolioEngine.opportunityCost({ amount: row.currentPrincipal, months, annualReturnPct });
    const ap1 = comparator.compareAmortizeVsInvest({
      amount: row.currentPrincipal,
      months,
      debtAnnualRatePct: priorityRow.effectiveAprPct,
      remainingPrincipal: row.currentPrincipal,
      investmentResult,
    });
    if (!ap1.calculable) return { ...row, calculable: false };
    const netAmortizeBenefit = round2(ap1.amortizeSavings - row.bestMatch.taxCost);
    const investGain = ap1.investGain;
    const netAssessment = investGain === null
      ? "invertir-no-calculable"
      : netAmortizeBenefit > investGain ? "amortizar" : netAmortizeBenefit < investGain ? "invertir" : "neutral";
    return { ...row, calculable: true, months, amortizeSavings: ap1.amortizeSavings, investGain, netAmortizeBenefit, netAssessment };
  });
}

function d5DebtAssetCrossingHtml(rows) {
  const items = rows
    .map((row) => {
      if (!row.fundable) {
        return `<li class="commit-barrier-item"><strong>${escapeHtml(row.entity)}</strong> (${money(row.currentPrincipal, true)} pendiente): ninguna posición individual de tu cartera cubre ese importe neto del impuesto de venderla.</li>`;
      }
      const altNote = row.alternativeCount > 0 ? ` (+${row.alternativeCount} ${row.alternativeCount === 1 ? "alternativa" : "alternativas"} más)` : "";
      const matchNote = `${escapeHtml(row.bestMatch.label)} (${money(row.bestMatch.currentValue, true)}${row.bestMatch.taxCost > 0 ? `, coste fiscal real ${money(row.bestMatch.taxCost, true)} de venderla` : ""})${altNote}`;
      if (!row.calculable) {
        return `<li class="commit-barrier-item"><strong>${escapeHtml(row.entity)}</strong> (${money(row.currentPrincipal, true)} pendiente): se cancelaría vendiendo ${matchNote}, pero falta el plazo real del contrato o el TAE declarado para comparar frente a invertir.</li>`;
      }
      const verdictLabel = row.netAssessment === "invertir-no-calculable"
        ? "sin veredicto (falta XIRR real de tu cartera)"
        : AP1_ASSESSMENT_LABEL[row.netAssessment] || row.netAssessment;
      const investLine = row.investGain === null ? "sin cartera comparable" : `${money(row.investGain, true)} de invertir en ese mismo plazo`;
      return `<li class="commit-barrier-item"><strong>${escapeHtml(row.entity)}</strong> (${money(row.currentPrincipal, true)} pendiente): se cancelaría vendiendo ${matchNote} — ahorro neto de intereses ${money(row.netAmortizeBenefit, true)} (ya restado el coste fiscal) frente a ${investLine}: conviene <strong>${escapeHtml(verdictLabel)}</strong>.</li>`;
    })
    .join("");
  return `<ul class="commit-barrier-list">${items}</ul>`;
}

function renderD5DebtAssetCrossing(contracts) {
  const note = qs("d5DebtAssetCrossingNote");
  if (!note) return;
  const rows = d5DebtAssetCrossingRows(contracts);
  note.innerHTML = rows.length
    ? d5DebtAssetCrossingHtml(rows)
    : `<p class="e19-kpi-note">Sin cartera de inversión registrada, sin deudas activas con TAE declarado, o sin XIRR real de cartera todavía: nada que cruzar.</p>`;
}

// GOB16 (Oleada 4, Bloque 7, O-7): vigilancia de cláusulas de deuda más allá de TAE y capital.
// Acotado a lo que DEB4 (radar de refinanciación) y DEB8 (ventana de comisión decreciente, ambas
// Oleada 3) no cubren: vinculación de productos exigida por el contrato, comisión de apertura ya
// declarada (dato de referencia, sin motor propio) y fecha de revisión del diferencial pactado —
// reutiliza tal cual `rebalanceCalendarReviewStatus()` (INV17/GOB13, canonical-portfolio.js) para
// "cuántos meses hace que se revisó", en vez de escribir un cuarto ayudante de meses. Las cláusulas
// se declaran por contrato (`scenarioSettings.gob16DebtClauses`, mismo patrón de dato del hogar que
// `savingsPlan`/`assumptionRegistry`) — nunca inferidas: un contrato sin declarar no genera ninguna
// alerta.
function gob16DebtClauses() {
  return scenarioSettings.gob16DebtClauses && typeof scenarioSettings.gob16DebtClauses === "object" ? scenarioSettings.gob16DebtClauses : {};
}

function gob16ContractClause(contractId) {
  const clause = gob16DebtClauses()[contractId] || {};
  return {
    linkedProducts: String(clause.linkedProducts || "").trim(),
    linkedProductsCompliant: clause.linkedProductsCompliant !== false,
    // D7 (Contabilidadcasa 2.0): puntos de TAE que el banco aplicaría de más si se pierde la
    // vinculación — declarado por el hogar, nunca inferido. A 0 (sin declarar), la nota de
    // vinculación se queda cualitativa, igual que antes de esta tarea.
    bonusRatePenaltyPct: Math.max(0, Number(clause.bonusRatePenaltyPct) || 0),
    openingFeePct: Math.max(0, Number(clause.openingFeePct) || 0),
    rateReviewIntervalMonths: Math.max(0, Math.floor(Number(clause.rateReviewIntervalMonths) || 0)),
    lastRateReviewAt: String(clause.lastRateReviewAt || "").trim(),
  };
}

function gob16SaveContractClause(contractId, field, rawValue) {
  if (!state || !contractId) return;
  const current = gob16ContractClause(contractId);
  const patch = field === "linkedProductsCompliant" ? { linkedProductsCompliant: Boolean(rawValue) }
    : field === "bonusRatePenaltyPct" ? { bonusRatePenaltyPct: Math.max(0, Math.min(100, Number(String(rawValue).replace(",", ".")) || 0)) }
    : field === "openingFeePct" ? { openingFeePct: Math.max(0, Math.min(100, Number(String(rawValue).replace(",", ".")) || 0)) }
    : field === "rateReviewIntervalMonths" ? { rateReviewIntervalMonths: Math.max(0, Math.floor(Number(rawValue) || 0)) }
    : field === "lastRateReviewAt" ? { lastRateReviewAt: String(rawValue || "").trim() }
    : { linkedProducts: String(rawValue || "").trim() };
  scenarioSettings.gob16DebtClauses = { ...gob16DebtClauses(), [contractId]: { ...current, ...patch } };
  saveScenarioSettings();
}

function gob16RateReviewStatus(contractId, referenceDate = new Date()) {
  const clause = gob16ContractClause(contractId);
  const engine = window.FinanceCanonicalPortfolio;
  if (!engine || !clause.rateReviewIntervalMonths) return null;
  return engine.rebalanceCalendarReviewStatus({ lastReviewedAt: clause.lastRateReviewAt, intervalMonths: clause.rateReviewIntervalMonths }, referenceDate);
}

function gob16ClauseRowHtml(contract, isOpen) {
  const id = escapeHtml(contract.id);
  const entityLabel = escapeHtml(contract.entity);
  const clause = gob16ContractClause(contract.id);
  const review = gob16RateReviewStatus(contract.id);
  const reviewNote = !review
    ? "Sin intervalo de revisión declarado."
    : review.reviewed
    ? `Última revisión hace ${review.monthsSinceReview} ${review.monthsSinceReview === 1 ? "mes" : "meses"}${review.due ? " — toca revisarlo." : "."}`
    : "Nunca declarada — toca revisarlo.";
  const summary = !clause.linkedProductsCompliant || (review && review.due)
    ? `${entityLabel} — revisar`
    : entityLabel;
  // D7 (Contabilidadcasa 2.0): coste anual en euros de la penalización de TAE, solo cuando el hogar
  // ha declarado el porcentaje — sin ese dato se queda en la nota cualitativa que ya existía.
  const penaltyCostAnnual = clause.bonusRatePenaltyPct > 0
    ? round2((clause.bonusRatePenaltyPct / 100) * (Number(contract.currentPrincipal) || 0))
    : 0;
  const linkedProductsNote = !clause.linkedProductsCompliant
    ? penaltyCostAnnual > 0
      ? `Vinculación NO cumplida: coste extra estimado de ${money(penaltyCostAnnual, true)}/año mientras no se cumpla (TAE +${clause.bonusRatePenaltyPct} pto. sobre el capital actual).`
      : "Vinculación NO cumplida: el banco podría dejar de aplicar la bonificación pactada."
    : penaltyCostAnnual > 0
      ? `Sin riesgo de vinculación declarado. Si se incumpliera, el coste extra estimado sería de ${money(penaltyCostAnnual, true)}/año.`
      : "Sin riesgo de vinculación declarado.";
  return `<details class="deuda-ruta-calendar-item" data-gob16-clause-card="${id}"${isOpen ? " open" : ""}>
      <summary>${summary}</summary>
      <label class="month-picker"><span>Vinculación de productos exigida</span>
        <input type="text" maxlength="120" placeholder="p. ej. seguro de vida, nómina domiciliada" data-gob16-contract-id="${id}" data-gob16-field="linkedProducts" value="${escapeHtml(clause.linkedProducts)}" aria-label="Vinculación de productos de ${entityLabel}" />
      </label>
      <label class="month-picker">
        <input type="checkbox" data-gob16-contract-id="${id}" data-gob16-field="linkedProductsCompliant" ${clause.linkedProductsCompliant ? "checked" : ""} aria-label="Vinculación cumplida de ${entityLabel}" />
        <span>Vinculación cumplida hoy</span>
      </label>
      <label class="month-picker"><span>Penalización de TAE si se incumple (puntos)</span>
        <input type="number" min="0" max="100" step="0.01" inputmode="decimal" placeholder="0" data-gob16-contract-id="${id}" data-gob16-field="bonusRatePenaltyPct" value="${clause.bonusRatePenaltyPct > 0 ? clause.bonusRatePenaltyPct : ""}" aria-label="Penalización de TAE de ${entityLabel}" />
      </label>
      <label class="month-picker"><span>Comisión de apertura declarada (%)</span>
        <input type="number" min="0" max="100" step="0.01" inputmode="decimal" placeholder="0" data-gob16-contract-id="${id}" data-gob16-field="openingFeePct" value="${clause.openingFeePct > 0 ? clause.openingFeePct : ""}" aria-label="Comisión de apertura de ${entityLabel}" />
      </label>
      <label class="month-picker"><span>Revisar diferencial cada (meses)</span>
        <input type="number" min="0" max="60" step="1" inputmode="numeric" placeholder="0" data-gob16-contract-id="${id}" data-gob16-field="rateReviewIntervalMonths" value="${clause.rateReviewIntervalMonths > 0 ? clause.rateReviewIntervalMonths : ""}" aria-label="Intervalo de revisión del diferencial de ${entityLabel}" />
      </label>
      <label class="month-picker"><span>Última revisión del diferencial</span>
        <input type="month" data-gob16-contract-id="${id}" data-gob16-field="lastRateReviewAt" value="${escapeHtml(clause.lastRateReviewAt)}" aria-label="Fecha de la última revisión del diferencial de ${entityLabel}" />
      </label>
      <p class="e19-kpi-note${clause.linkedProductsCompliant ? "" : " is-danger"}">${linkedProductsNote}</p>
      <p class="e19-kpi-note${review && review.due ? " is-danger" : ""}">${reviewNote}</p>
    </details>`;
}

function renderGob16ClauseWatch(contracts) {
  const box = qs("gob16ClauseWatch");
  if (!box) return;
  // Editar un campo repinta toda la vigilancia (mismo patrón que el resto de tarjetas de esta
  // pantalla) — sin esto, el <details> que se estaba editando se cerraría solo en cada cambio.
  const openIds = new Set(Array.from(box.querySelectorAll("details[open]")).map((el) => el.dataset.gob16ClauseCard));
  const active = (contracts || []).filter((contract) => contract.paymentStatus === "active");
  box.innerHTML = active.length
    ? active.map((contract) => gob16ClauseRowHtml(contract, openIds.has(contract.id))).join("")
    : `<p class="e19-kpi-note">Sin deudas activas que vigilar todavía.</p>`;
}

function handleGob16ClauseFieldChange(input) {
  const contractId = input?.dataset?.gob16ContractId;
  const field = input?.dataset?.gob16Field;
  if (!contractId || !field) return;
  gob16SaveContractClause(contractId, field, input.type === "checkbox" ? input.checked : input.value);
  renderGob16ClauseWatch(debtContractSourceRows());
}

// DEB6 (Oleada 3, Bloque 4): simulador de consolidación — casillas para elegir qué deudas activas
// entrarían en un préstamo nuevo, comparado contra mantenerlas por separado. Nada se ejecuta: es
// una simulación de lectura, igual que AP1/Comparar.
function renderDeb6DebtChecklist(contracts) {
  const box = qs("deb6DebtChecklist");
  if (!box) return;
  const eligible = contracts.filter((contract) => contract.paymentStatus === "active" && contract.currentPrincipal > 0);
  if (eligible.length < 2) {
    box.innerHTML = `<p class="e19-kpi-note">Hacen falta al menos dos deudas activas para simular una consolidación.</p>`;
    return;
  }
  box.innerHTML = eligible
    .map((contract) => `<label class="commit-barrier-item">
        <input type="checkbox" data-deb6-contract-checkbox="${escapeHtml(contract.id)}" />
        ${escapeHtml(contract.entity)} — ${money(contract.currentPrincipal, true)}${contract.apr ? ` a ${contract.apr}% TAE` : ""}
      </label>`)
    .join("");
  const resultNote = qs("deb6ConsolidationNote");
  if (resultNote) resultNote.innerHTML = "";
  deb6LastResult = null;
}

function deb6SelectedContractIds() {
  return Array.from(document.querySelectorAll("[data-deb6-contract-checkbox]:checked")).map((el) => el.dataset.deb6ContractCheckbox);
}

// D2 (Contabilidadcasa 2.0): el simulador es de lectura pura (ver comentario de arriba) — nunca
// marca ningún contrato como reunificado ni toca la única cifra global de reunificación ya
// declarada (`reunified`/`unifiedPlan`, canonical-debt-contracts.js). Lo que sí faltaba era un
// enlace: sin él, el hogar tenía que reteclear a mano el TIN y el plazo ya simulados aquí en la
// oferta de «Comparar estrategias» (`deudaCompararOfferTin`/`Plazo`) para ver la comparación
// completa con las otras tres estrategias. Guarda el último resultado calculable para que el botón
// de «usar esta oferta» tenga algo que copiar.
let deb6LastResult = null;

function handleDeb6UseOfferInComparar() {
  if (!deb6LastResult) return;
  saveDebtConsolidationOffer({
    tin: deb6LastResult.newRatePct,
    plazo: deb6LastResult.newTermMonths,
    comision: null,
    expiresAt: "",
  });
  const note = qs("deb6ConsolidationNote");
  if (note) {
    note.innerHTML += `<p class="e19-kpi-note">TIN y plazo copiados a la oferta de «Comparar estrategias» — ábrela para ver la comparación completa con las otras estrategias.</p>`;
  }
}

function handleDeb6Simulate() {
  const note = qs("deb6ConsolidationNote");
  if (!note) return;
  const engine = window.FinanceDebtContracts;
  if (!engine) return;
  deb6LastResult = null;
  const contractIds = deb6SelectedContractIds();
  const newRatePct = Number(String(qs("deb6NewLoanRatePct")?.value || "").trim().replace(",", "."));
  const newTermMonths = Math.round(Number(String(qs("deb6NewLoanTermMonths")?.value || "").trim().replace(",", ".")));
  const result = engine.simulateDebtConsolidation({
    contracts: debtContractSourceRows(),
    contractIds,
    newLoan: { annualRatePct: newRatePct, termMonths: newTermMonths },
  });
  if (!result.calculable) {
    note.innerHTML = `<p class="e19-kpi-note is-warn">${
      result.reason === "need-at-least-two-debts"
        ? "Selecciona al menos dos deudas activas para consolidar."
        : "Declara el TAE y el plazo del préstamo nuevo."
    }</p>`;
    return;
  }
  deb6LastResult = result;
  const deltaLabel = result.worthIt
    ? `ahorro de ${money(Math.abs(result.totalCostDelta), true)}`
    : `${money(Math.abs(result.totalCostDelta), true)} MÁS caro`;
  note.innerHTML = `<p>Consolidar ${result.contractIds.length} deudas (${money(result.totalPrincipal, true)} de capital) en un préstamo nuevo a ${result.newRatePct}% durante ${result.newTermMonths} meses: cuota de ${money(result.newMonthlyPayment, true)}/mes (antes ${money(result.currentMonthlyPayment, true)}/mes por separado), coste total ${money(result.newTotalCost, true)} frente a ${money(result.currentTotalCost, true)} manteniéndolas separadas — <strong>${deltaLabel}</strong> frente a no consolidar.</p>
    <button type="button" class="e19-btn e19-btn-secondary" data-deb6-use-offer>Usar esta oferta en «Comparar estrategias»</button>`;
}

// D-15 · el simulador visual promovido desde «Herramientas avanzadas» a pestaña de Deuda: al
// entrar en la pestaña se reenvía el estado canónico al iframe por si los contratos cambiaron
// desde la última vez que se cargó (alta/edición en Contratos, nueva ruta en Ruta/Comparar).
// Deuda › Préstamo para saldar (14/11/2026): la pinta prestamo-deuda-ui.js con canonical-loan-payoff-plan.js, sobre los mismos
// contratos que «Camino a deuda cero» (escenarioMotorDebtOptions). Simulación: no escribe nada (A11-4).
function renderDeudaPrestamo() {
  renderDeudaScreenTabs("deuda-prestamo");
  renderDeudaFlowNav("deuda-prestamo");
  globalThis.renderPrestamoDeuda?.(globalThis.FinanceCanonicalLoanPayoffPlan, escenarioMotorDebtOptions(), globalThis.FinanceCanonicalLoanOffersCompare, globalThis.FinanceCanonicalSolvencia);
}

function renderDeudaSimulador() {
  renderDeudaScreenTabs("deuda-simulador");
  renderDeudaFlowNav("deuda-simulador");
  sendDebtRoadmapState();
  // SVD-6 (18/11/2026): el simulador como pantalla de la app, con el tema v2 y contratos reales (views/deuda-simulador-v2.js).
  if (typeof renderDeudaSimuladorV2 === "function") renderDeudaSimuladorV2();
}

// I1 (Contabilidadcasa 2.0): «Deuda y apalancamiento» (OPT-24) sale de Deuda hacia el hub
// Inversión — decisión explícita del hogar (sesión 201): las 5 áreas de inversión quedan juntas
// en un solo sitio en vez de repartir Apalancamiento entre Deuda y las otras 4. Ver
// renderInversionApalancamiento() en views/inversion.js.

// Vacío = «sin corregir», nunca cero ni cadena vacía forzada: borra el override y vuelve al valor
// declarado en vez de clavar un dato que se leería como real. Un valor fuera de rango no se guarda
// ni se avisa aparte — el redibujado siguiente vuelve a enseñar el último valor válido, la misma
// disciplina que ya usan los demás campos numéricos de la app. Entidad/tipo/número son texto libre
// (D-2d): igual que el capital, vaciarlos borra el override en vez de guardar "".
function deudaContratosParseFieldValue(field, raw) {
  const trimmed = String(raw ?? "").trim();
  if (DEBT_CONTRACT_TEXT_FIELDS.includes(field)) {
    return trimmed === "" ? { clear: true } : { value: trimmed };
  }
  if (trimmed === "") return { clear: true };
  const value = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(value) || value < 0) return { invalid: true };
  if (field === "apr" && value > 60) return { invalid: true };
  if (field === "fiscalDeductionPct" && value > 100) return { invalid: true };
  if (DEBT_CONTRACT_INTEGER_FIELDS.includes(field)) return { value: Math.floor(value) };
  return { value: round2(value) };
}

// D-2d · el estado no sigue la disciplina «vacío = sin corregir» del resto de campos porque es un
// <select>, siempre con un valor de los cuatro válidos — nunca en blanco. Además necesita escribir
// más de un campo a la vez: `reunified` y (para «Liquidada») `currentPrincipal` a 0, exactamente
// las mismas reglas de negocio que ya aplicaba el alta (`deudaContratosAddFormParse`), para que el
// normalizador (`canonical-debt-contracts.js`, que deriva paymentStatus de esos campos, no del
// texto) clasifique el contrato como se acaba de pedir.
function handleDeudaContratosStatusChange(id, rawValue) {
  if (!DEBT_CONTRACT_ADD_STATUSES.includes(rawValue)) {
    renderDeudaContratos();
    return;
  }
  const nextContract = { ...(debtContractOverrides[id] || {}) };
  nextContract.paymentStatus = rawValue;
  nextContract.reunified = rawValue === "reunified";
  if (rawValue === "settled") nextContract.currentPrincipal = 0;
  debtContractOverrides = { ...debtContractOverrides, [id]: nextContract };
  saveDebtContractOverrides();
  renderDeudaContratos();
}

function handleDeudaContratosFieldChange(input) {
  const id = input.dataset.deudaContratoId;
  const field = input.dataset.deudaContratoField;
  if (!id || !DEBT_CONTRACT_EDITABLE_FIELDS.includes(field)) return;
  if (field === "paymentStatus") {
    handleDeudaContratosStatusChange(id, input.value);
    return;
  }
  const parsed = deudaContratosParseFieldValue(field, input.value);
  if (parsed.invalid) {
    renderDeudaContratos();
    return;
  }
  const nextContract = { ...(debtContractOverrides[id] || {}) };
  if (parsed.clear) delete nextContract[field];
  else nextContract[field] = parsed.value;
  const nextOverrides = { ...debtContractOverrides };
  if (Object.keys(nextContract).length) nextOverrides[id] = nextContract;
  else delete nextOverrides[id];
  debtContractOverrides = nextOverrides;
  saveDebtContractOverrides();
  renderDeudaContratos();
}

// D-2c · dar de alta un contrato a mano, desde el propio formulario de Deuda › Contratos, en vez
// de inventar valores de ejemplo. Solo entidad y capital pendiente son obligatorios — el resto
// puede quedar «sin dato», igual que los contratos de ejemplo.
const DEBT_CONTRACT_ADD_STATUSES = ["active", "suspended", "reunified", "settled"];

function deudaContratosAddFormParse(values) {
  const entity = String(values.entity ?? "").trim();
  if (!entity) return { error: "Falta el nombre de la entidad." };
  const principalRaw = String(values.principal ?? "").trim();
  const principal = Number(principalRaw.replace(",", "."));
  if (principalRaw === "" || !Number.isFinite(principal) || principal < 0) {
    return { error: "El capital pendiente tiene que ser un número igual o mayor que 0." };
  }
  const aprRaw = String(values.apr ?? "").trim();
  const apr = aprRaw === "" ? null : Number(aprRaw.replace(",", "."));
  if (apr !== null && (!Number.isFinite(apr) || apr < 0 || apr > 60)) {
    return { error: "La TAE tiene que ser un número entre 0 y 60, o dejarla en blanco." };
  }
  const paymentRaw = String(values.payment ?? "").trim();
  const payment = paymentRaw === "" ? 0 : Number(paymentRaw.replace(",", "."));
  if (!Number.isFinite(payment) || payment < 0) {
    return { error: "La cuota mensual tiene que ser un número igual o mayor que 0." };
  }
  const installmentsRaw = String(values.installments ?? "").trim();
  const installments = installmentsRaw === "" ? 0 : Math.floor(Number(installmentsRaw.replace(",", ".")));
  if (!Number.isFinite(installments) || installments < 0) {
    return { error: "Los plazos restantes tienen que ser un número entero igual o mayor que 0." };
  }
  const status = DEBT_CONTRACT_ADD_STATUSES.includes(values.status) ? values.status : "active";
  // «Liquidada» solo es real con capital pendiente en 0 — así lo exige el normalizador
  // (canonical-debt-contracts.js): con capital pendiente > 0 no lo clasificaría como liquidado
  // aunque aquí se declare, así que se fuerza para no guardar un estado que luego no se vería.
  const currentPrincipal = status === "settled" ? 0 : round2(principal);
  return {
    entry: {
      entity,
      type: String(values.type || "Crédito").trim() || "Crédito",
      number: String(values.number ?? "").trim(),
      initialPrincipal: round2(principal),
      currentPrincipal,
      originalPayment: round2(payment),
      currentPayment: round2(payment),
      reunified: status === "reunified",
      paymentStatus: status,
      apr,
      remainingInstallments: Math.max(0, installments),
      maturity: "",
      custom: true,
    },
  };
}

// 15/11/2026 («hazlo tú por mí directamente», hogar): las cuotas de los créditos ya están en los recibos. Se detectan por entidad y
// contrato (canonical-debt-receipts.js) y se dan de alta con un toque. Los recibos no dicen el capital pendiente ni la TAE: el
// capital se pide (sin él, el contrato se leería como liquidado) y la TAE puede quedar por confirmar. Nada se da de alta solo.
const DEUDA_EJEMPLO_ENTIDADES = new Set(["Entidad A", "Entidad B", "Entidad C"]);

function deudaContratosRecibos() {
  const engine = globalThis.FinanceCanonicalDebtReceipts;
  const transactions = baseData?.transactions || [];
  if (!engine || !transactions.length) return null;
  const movements = transactions.map((row) => {
    const mapping = mappingForMovement(row);
    return {
      date: row.date,
      amount: Number(row.amount || 0),
      label: movementDisplayName(row),
      details: `${row.movement || ""} ${row.details || ""}`,
      category: row.category || "",
      block: mapping ? (mapping.row.sectionName === "Financiaciones" ? "financiacion" : "otro") : null,
    };
  });
  return engine.detect(movements, { today: isoLocalDate(new Date()), contracts: debtContractSourceRows() });
}

function deudaContratosEjemplosVisibles() {
  return DEBT_PORTFOLIO.filter((row) => !debtContractHiddenExampleIds.includes(row.id) && !debtContractOverrides[row.id] && DEUDA_EJEMPLO_ENTIDADES.has(row.entity));
}

function deudaContratosDetectadoFilaHtml(debt) {
  const key = escapeHtml(debt.key);
  const entity = escapeHtml(debt.entity);
  const origen = debt.recognised ? `<span class="deuda-detectados-origen">En el extracto: ${escapeHtml(debt.sourceLabel)}${debt.reference && !debt.sourceLabel.toLowerCase().includes(debt.reference) ? ` · ${escapeHtml(debt.reference.toUpperCase())}` : ""}</span>` : "";
  const datos = `<p class="deuda-detectados-datos">${escapeHtml(debt.type)} · cuota <strong>${money(debt.payment)}</strong> · último recibo ${escapeHtml(shortDate(debt.lastDate))} (${money(debt.lastAmount)}) · en ${debt.months} ${debt.months === 1 ? "mes" : "meses"}</p>`;
  const accion = debt.registered
    ? `<p><span class="e19-badge e19-badge-success">Ya en Contratos</span></p>`
    : `<div class="deuda-detectados-alta">
        <label>Capital pendiente (€)<input type="text" inputmode="decimal" class="deuda-detectados-input" data-deuda-detectado-capital="${key}" aria-describedby="deudaDetectadosAyuda" /></label>
        <label>TAE (%)<input type="text" inputmode="decimal" class="deuda-detectados-input" data-deuda-detectado-tae="${key}" placeholder="por confirmar" /></label>
        <button type="button" class="e19-btn e19-btn-secondary" data-deuda-detectado-alta="${key}" aria-label="Dar de alta ${entity}">Dar de alta</button>
      </div>`;
  return `<li class="deuda-detectados-item" data-deuda-detectado="${key}"><p class="deuda-detectados-entidad"><strong>${entity}</strong>${origen}</p>${datos}${accion}</li>`;
}

function deudaContratosDetectadosHtml(result) {
  if (!result || !result.debts.length) return "";
  const vivas = result.debts.filter((debt) => debt.active);
  const terminadas = result.debts.filter((debt) => !debt.active);
  const ejemplos = deudaContratosEjemplosVisibles();
  const cuantas = `<strong>${vivas.length} ${vivas.length === 1 ? "financiación viva" : "financiaciones vivas"}</strong> (${money(result.activeMonthly)} al mes)`;
  const pendientes = result.pending === vivas.length
    ? `, ${vivas.length === 1 ? "sin dar de alta" : "ninguna dada de alta"} en Contratos`
    : ` y <strong>${result.pending} sin dar de alta</strong> (${money(result.pendingMonthly)} al mes)`;
  const resumen = result.pending
    ? `En vuestros recibos hay ${cuantas}${pendientes}. La cuota y la entidad salen de los recibos; el capital pendiente y la TAE no vienen en ellos: ponedlos (la TAE puede quedar por confirmar) y pulsad «Dar de alta».`
    : `Las ${vivas.length} financiaciones vivas de vuestros recibos (${money(result.activeMonthly)} al mes) ya están en Contratos.`;
  const tabla = vivas.length ? `<ul class="deuda-detectados-lista">${vivas.map(deudaContratosDetectadoFilaHtml).join("")}</ul>` : "";
  const fin = terminadas.length
    ? `<p class="e19-kpi-note">Sin recibos este mes ni el anterior (terminadas o pagadas de otra forma): ${terminadas.map((debt) => `${escapeHtml(debt.entity)} (último en ${escapeHtml(debt.lastMonth)})`).join(", ")}.</p>`
    : "";
  const ejemplosHtml = ejemplos.length
    ? `<p class="e19-kpi-note is-warn">La lista de abajo aún tiene ${ejemplos.length === 1 ? "un contrato de ejemplo" : `${ejemplos.length} contratos de ejemplo`} (${ejemplos.map((row) => escapeHtml(row.entity)).join(", ")}): cuentan en Ruta, Préstamo y Hoy como si fueran vuestros. <button type="button" class="hoy-v2-link" data-deuda-detectado-ejemplos>Quitar los de ejemplo</button></p>`
    : "";
  return `<section class="e19-card deuda-detectados" aria-labelledby="deudaDetectadosTitulo">
      <h3 class="e19-card-title" id="deudaDetectadosTitulo" tabindex="-1">Detectadas en vuestros recibos</h3>
      <p class="e19-kpi-note" id="deudaDetectadosAyuda">${resumen}</p>
      ${tabla}
      <p class="pre-error" id="deudaDetectadosError" role="alert" hidden></p>
      ${fin}
      ${ejemplosHtml}
    </section>`;
}

function deudaContratosDetectadoError(texto) {
  const el = qs("deudaDetectadosError");
  if (!el) return;
  el.textContent = texto;
  el.hidden = !texto;
}

// «Dar de alta varios contratos a la vez» (15/11/2026, petición del hogar con siete contratos por dar de alta): una línea por
// contrato («Entidad; tipo; capital; TAE; cuota»), pegada o tecleada. El texto lo separa `parseBulkContracts`
// (canonical-debt-contracts.js) y cada línea pasa por las mismas reglas que el alta de uno en uno (`deudaContratosAddFormParse`).
// O entran todas o ninguna: si una línea no se entiende, dice cuál y por qué, y no da de alta nada. Las que ya están en
// Contratos (misma entidad y mismo capital) se saltan, para que pegar dos veces no duplique. Con «Deshacer».
let deudaVariosTexto = "";
let deudaVariosAviso = { texto: "", error: false };

function deudaContratosVariosHtml() {
  deudaVariosTexto = qs("deudaContratosVarios")?.value ?? deudaVariosTexto; // lo que se esté escribiendo sobrevive al repintado
  // Plegada de entrada («uno entra, uno sale», XGO-01): no añade un titular a lo que Contratos enseña por defecto. Se queda
  // abierta si ya lo estaba, si hay texto a medias o si acaba de decir algo.
  const abierta = Boolean(qs("deudaVariosTarjeta")?.open) || Boolean(deudaVariosTexto) || Boolean(deudaVariosAviso.texto);
  return `<details class="e19-card deuda-varios" id="deudaVariosTarjeta"${abierta ? " open" : ""}>
      <summary id="deudaVariosTitulo">Dar de alta varios contratos a la vez</summary>
      <p class="e19-kpi-note" id="deudaVariosAyuda">Una línea por contrato: <strong>Entidad; tipo; capital pendiente; TAE; cuota</strong>. Solo la entidad y el capital son obligatorios; el tipo es crédito, tarjeta, préstamo, hipoteca u otro. Lo que no sepáis, en blanco: se corrige luego en la tabla.</p>
      <label class="deuda-varios-campo"><span>Contratos, uno por línea</span>
        <textarea id="deudaContratosVarios" rows="5" spellcheck="false" autocapitalize="off" aria-describedby="deudaVariosAyuda deudaVariosAviso" placeholder="Banco Ejemplo; tarjeta; 1.250,00; 21; 60&#10;Financiera Ejemplo; préstamo; 3.400">${escapeHtml(deudaVariosTexto)}</textarea></label>
      <div class="deuda-varios-acciones"><button type="button" class="e19-btn e19-btn-primary" data-deuda-varios-alta>Dar de alta</button></div>
      <p class="e19-kpi-note${deudaVariosAviso.error ? " is-danger" : ""}" id="deudaVariosAviso" role="${deudaVariosAviso.error ? "alert" : "status"}"${deudaVariosAviso.texto ? "" : " hidden"}>${escapeHtml(deudaVariosAviso.texto)}</p>
    </details>`;
}

function deudaContratosVariosAlta() {
  const texto = qs("deudaContratosVarios")?.value ?? "";
  const parsed = globalThis.FinanceDebtContracts?.parseBulkContracts?.(texto);
  const decir = (aviso, error) => {
    const campo = qs("deudaContratosVarios");
    if (campo) campo.value = error ? texto : ""; // renderDeudaContratos lo relee del campo
    deudaVariosTexto = error ? texto : "";
    deudaVariosAviso = { texto: aviso, error };
    renderDeudaContratos();
    announceStatus(aviso);
    (error ? qs("deudaContratosVarios") : qs("deudaVariosTitulo"))?.focus?.();
  };
  if (!parsed) return decir("No se ha podido cargar la lectura de la lista; recarga la app.", true);
  if (!parsed.rows.length && !parsed.errors.length) return decir("Escribe o pega al menos una línea: Entidad; tipo; capital.", true);
  const fallos = parsed.errors.map((item) => `línea ${item.line}: ${item.error}`);
  const entradas = [];
  parsed.rows.forEach((row) => {
    const result = deudaContratosAddFormParse({ entity: row.entity, type: row.type, principal: String(row.principal), apr: row.apr === null ? "" : String(row.apr), payment: row.payment === null ? "" : String(row.payment), status: "active" });
    if (result.error) fallos.push(`línea ${row.line}: ${result.error}`);
    else entradas.push(result.entry);
  });
  if (fallos.length) return decir(`No he dado de alta nada. ${fallos.length === 1 ? "Hay una línea que no entiendo" : `Hay ${fallos.length} líneas que no entiendo`}: ${fallos.join("; ")}.`, true);
  const clave = (entry) => `${normalizedText(entry.entity)}|${round2(entry.currentPrincipal)}`;
  const yaEstan = new Set(debtContractSourceRows().map(clave));
  const nuevas = [];
  entradas.forEach((entry) => {
    if (yaEstan.has(clave(entry))) return;
    yaEstan.add(clave(entry));
    nuevas.push(entry);
  });
  const saltadas = entradas.length - nuevas.length;
  const cola = saltadas ? ` ${saltadas === 1 ? "Una ya estaba" : `${saltadas} ya estaban`} en Contratos (misma entidad y capital) y no se ${saltadas === 1 ? "repite" : "repiten"}.` : "";
  if (!nuevas.length) return decir(`Nada nuevo que dar de alta.${cola}`, false);
  const antes = debtContractCustomEntries;
  nuevas.forEach((entry) => {
    debtContractCustomEntries = [...debtContractCustomEntries, { id: nextDebtContractCustomId(), ...entry }];
  });
  saveDebtContractCustomEntries();
  const sinTae = nuevas.filter((entry) => entry.apr === null).length;
  const hecho = `${nuevas.length === 1 ? "Un contrato dado" : `${nuevas.length} contratos dados`} de alta.${sinTae ? ` ${sinTae === 1 ? "Uno queda" : `${sinTae} quedan`} con la TAE por confirmar.` : ""}${cola}`;
  decir(hecho, false);
  showUndoToast(hecho, () => {
    debtContractCustomEntries = antes;
    saveDebtContractCustomEntries();
    deudaVariosAviso = { texto: "", error: false };
    renderDeudaContratos();
    announceStatus("Alta deshecha: los contratos pegados ya no están.");
  });
}

function handleDeudaContratosDetectadosClick(event) {
  if (event.target.closest("[data-deuda-varios-alta]")) return deudaContratosVariosAlta();
  if (event.target.closest("[data-deuda-detectado-ejemplos]")) {
    const ids = deudaContratosEjemplosVisibles().map((row) => row.id);
    if (!ids.length) return;
    const antes = debtContractHiddenExampleIds;
    debtContractHiddenExampleIds = [...debtContractHiddenExampleIds, ...ids];
    saveDebtContractHiddenExampleIds();
    renderDeudaContratos();
    qs("deudaDetectadosTitulo")?.focus?.();
    showUndoToast(`${ids.length === 1 ? "Contrato de ejemplo quitado" : `${ids.length} contratos de ejemplo quitados`}.`, () => {
      debtContractHiddenExampleIds = antes;
      saveDebtContractHiddenExampleIds();
      renderDeudaContratos();
      announceStatus("Contratos de ejemplo recuperados.");
    });
    return;
  }
  const boton = event.target.closest("[data-deuda-detectado-alta]");
  if (!boton) return;
  const key = boton.dataset.deudaDetectadoAlta;
  const debt = deudaContratosRecibos()?.debts.find((row) => row.key === key);
  if (!debt || debt.registered) return;
  const fila = boton.closest("li");
  const capital = fila?.querySelector("[data-deuda-detectado-capital]")?.value ?? "";
  const tae = fila?.querySelector("[data-deuda-detectado-tae]")?.value ?? "";
  if (!String(capital).trim()) {
    deudaContratosDetectadoError(`Falta el capital pendiente de ${debt.entity}: sin él se leería como liquidada. Lo dice vuestra app del banco o el último extracto del crédito.`);
    fila?.querySelector("[data-deuda-detectado-capital]")?.focus();
    return;
  }
  const result = deudaContratosAddFormParse({ entity: debt.entity, type: debt.type, number: debt.reference.toUpperCase(), principal: capital, apr: tae, payment: String(debt.payment), status: "active", installments: "" });
  if (result.error) {
    deudaContratosDetectadoError(`${debt.entity}: ${result.error}`);
    return;
  }
  const id = nextDebtContractCustomId();
  debtContractCustomEntries = [...debtContractCustomEntries, { id, ...result.entry, provenance: "receipts", source: "movimientos", receiptKey: debt.key }];
  saveDebtContractCustomEntries();
  renderDeudaContratos();
  const siguiente = qs("deudaContratosDetectados")?.querySelector("[data-deuda-detectado-capital]");
  (siguiente || qs("deudaDetectadosTitulo"))?.focus?.();
  announceStatus(`${debt.entity} dada de alta en Contratos con ${money(debt.payment)} de cuota${result.entry.apr === null ? "; TAE por confirmar" : ""}.`);
  showUndoToast(`${debt.entity} dada de alta.`, () => {
    debtContractCustomEntries = debtContractCustomEntries.filter((entry) => entry.id !== id);
    saveDebtContractCustomEntries();
    renderDeudaContratos();
    announceStatus(`Alta de ${debt.entity} deshecha.`);
  });
}

function deudaContratosAddFormValues() {
  return {
    entity: qs("deudaContratosAddEntity")?.value,
    type: qs("deudaContratosAddType")?.value,
    number: qs("deudaContratosAddNumber")?.value,
    principal: qs("deudaContratosAddPrincipal")?.value,
    apr: qs("deudaContratosAddApr")?.value,
    payment: qs("deudaContratosAddPayment")?.value,
    status: qs("deudaContratosAddStatus")?.value,
    installments: qs("deudaContratosAddInstallments")?.value,
  };
}

function handleDeudaContratosAddSubmit(event) {
  event.preventDefault();
  const errorEl = qs("deudaContratosAddError");
  const result = deudaContratosAddFormParse(deudaContratosAddFormValues());
  if (result.error) {
    if (errorEl) {
      errorEl.textContent = result.error;
      errorEl.hidden = false;
    }
    return;
  }
  debtContractCustomEntries = [...debtContractCustomEntries, { id: nextDebtContractCustomId(), ...result.entry }];
  saveDebtContractCustomEntries();
  if (errorEl) {
    errorEl.textContent = "";
    errorEl.hidden = true;
  }
  qs("deudaContratosAddForm")?.reset();
  renderDeudaContratos();
}

// D-2d · eliminar ya no está reservado a lo dado de alta a mano: un contrato de ejemplo también se
// puede quitar, aunque no exista en ningún array borrable (`DEBT_PORTFOLIO` es código). Se marca en
// `debtContractHiddenExampleIds` — la misma puerta única que ya filtra `debtPortfolioWithOverrides` —
// en vez de mutar la constante.
// WP-37 (NXP-04): quitar un contrato es reversible, así que se hace al momento y avisa con «Deshacer»
// (10 s, la misma pila que alertas y objetivos) en lugar de pedir un `confirm()` nativo. Se guardan las
// tres colecciones tal como estaban —ninguna se muta, se sustituyen— y deshacer las devuelve enteras.
function handleDeudaContratosRemove(id) {
  if (!id) return;
  const isCustom = debtContractCustomEntries.some((entry) => entry.id === id);
  const isExample = !isCustom && DEBT_PORTFOLIO.some((entry) => entry.id === id) && !debtContractHiddenExampleIds.includes(id);
  if (!isCustom && !isExample) return;
  const label = debtContractSourceRows().find((row) => row.id === id)?.entity || "este contrato";
  const before = { custom: debtContractCustomEntries, hidden: debtContractHiddenExampleIds, overrides: debtContractOverrides };
  if (isCustom) {
    debtContractCustomEntries = debtContractCustomEntries.filter((entry) => entry.id !== id);
    saveDebtContractCustomEntries();
  } else {
    debtContractHiddenExampleIds = [...debtContractHiddenExampleIds, id];
    saveDebtContractHiddenExampleIds();
  }
  if (debtContractOverrides[id]) {
    const nextOverrides = { ...debtContractOverrides };
    delete nextOverrides[id];
    debtContractOverrides = nextOverrides;
    saveDebtContractOverrides();
  }
  renderDeudaContratos();
  showUndoToast(`Contrato de «${label}» eliminado.`, () => {
    debtContractCustomEntries = before.custom;
    debtContractHiddenExampleIds = before.hidden;
    debtContractOverrides = before.overrides;
    saveDebtContractCustomEntries();
    saveDebtContractHiddenExampleIds();
    saveDebtContractOverrides();
    renderDeudaContratos();
    announceStatus(`Contrato de «${label}» recuperado.`);
  });
}

// SVD-R1 (17/11/2026, «ponerlos realistas»): ¿la previsión paga las cuotas de los contratos? Cruza cada contrato con las partidas
// de financiación del plan del mes que viene (lo que la previsión cuenta como deuda) por el nombre de la entidad y el importe
// (`matchPlanInstallments`, canonical-debt-contracts.js). Solo lo enseña: no cambia el plan. Plegado (XGO-01).
// N176 (17/12/2026; solo con ?v3=1) · de «No está en el plan» a la acción. Con la cuota de un contrato activo que el plan no paga, «Añadir al
// plan» propone UNA partida de financiación (la del contrato: entidad, cuota) en cada mes abierto desde el mes que viene hasta la última cuota
// (o el final de la previsión) y enseña «Qué pasará con el suelo» (la simulación en seco de N75: previsionV2VistaPrevia) ANTES de escribir. Nada
// se guarda hasta «Aplicar»; reutiliza customPlanningRows (la misma partida que «+ Partida»), así que se cambia y se borra en Plan › Partidas, y
// «Deshacer» la quita entera. Si el plan no tiene un bloque de financiación, no propone nada y lo dice (no inventa bloques). Solo cuotas
// «fuera del plan»: no toca partidas que ya existen (importe distinto, ¿es esta?, suspendidas) porque eso cambia lo que el hogar escribió.
let deudaCuotaArreglo = null; // { id, fase: "vista", filas, desde, hasta } · { id, fase: "hecho", rowId, label, n }

function deudaCuotaArregloActivo() {
  const d = globalThis.document?.documentElement?.dataset || {};
  return d.v3 === "1" && d.tema === "v2" && typeof previsionV2VistaPrevia === "function";
}

function deudaCuotaArregloSeccion() {
  const secciones = baseData?.monthlyPlanning?.sections || [];
  return secciones.find((s) => s.kind === "expense" && normalizedText(s.name).includes("financi")) || null;
}

/** Las filas que se añadirían, o { error }. Puro: no escribe. */
function deudaCuotaArregloFilas(contractId, modelo = svdCuotasPlanModelo()) {
  const item = modelo?.items?.find((x) => x.id === contractId);
  const contrato = debtContractSourceRows().find((c) => c.id === contractId);
  if (!item || !contrato || item.status !== "fuera-del-plan" || !(item.payment > 0)) return { error: "Esta cuota ya no está fuera del plan." };
  const seccion = deudaCuotaArregloSeccion();
  if (!seccion) return { error: "El plan no tiene un bloque de financiación donde ponerla: créalo en Plan › Partidas y vuelve aquí." };
  const meses = forecastMonths();
  const inicio = Math.max(0, meses.findIndex((m) => m.key === modelo.monthKey));
  const tope = Math.floor(Number(contrato.remainingInstallments) || 0);
  let candidatos = meses.slice(inicio).filter((m) => !(typeof isClosedMonthKey === "function" && isClosedMonthKey(m.key)));
  if (tope > 0) candidatos = candidatos.slice(0, tope);
  if (!candidatos.length) return { error: "No quedan meses abiertos en la previsión donde añadirla." };
  const id = `custom-expense-cuota-${Date.now()}`;
  const filas = candidatos.map((m) => ({ id, custom: true, kind: "expense", sectionName: seccion.name, label: item.label, monthKey: m.key, plannedValue: round2(item.payment) }));
  return { filas, item, desde: candidatos[0].label, hasta: candidatos.at(-1).label, seccion: seccion.name, limitada: tope > 0 && tope < meses.length - inicio };
}

function deudaCuotaArregloHtml(item) {
  if (!deudaCuotaArregloActivo()) return "";
  const a = deudaCuotaArreglo && deudaCuotaArreglo.id === item.id ? deudaCuotaArreglo : null;
  if (a?.fase === "hecho") {
    return `<div class="prev-v2-ajuste" role="status" data-deuda-cuota-arreglo="hecho"><p class="e19-kpi-note">Añadida «${escapeHtml(a.label)}» en ${a.n} ${a.n === 1 ? "mes" : "meses"}. La previsión ya la cuenta; se cambia o se borra en Plan › Partidas. <button type="button" class="hoy-v2-link" data-deuda-cuota-arreglo-deshacer>Deshacer</button></p></div>`;
  }
  if (a?.fase === "vista") {
    const today = isoLocalDate(new Date());
    const vista = previsionV2VistaPrevia([], today, { filas: a.filas });
    const f = a.filas[0];
    const boton = vista.estado && typeof previsionV2VistaBoton === "function"
      ? previsionV2VistaBoton(vista.estado, "data-deuda-cuota-arreglo-aplicar")
      : `<button type="button" class="e19-btn e19-btn-primary" data-deuda-cuota-arreglo-aplicar>Aplicar</button>`;
    return `<div class="e19-card prev-v2-ajuste" role="group" aria-label="Añadir la cuota al plan" data-deuda-cuota-arreglo="vista">
      <p><strong>Qué ocurrirá:</strong> se añade la partida «${escapeHtml(f.label)}» de ${escapeHtml(money(f.plannedValue, true))} al mes en «${escapeHtml(f.sectionName)}», de ${escapeHtml(a.desde)} a ${escapeHtml(a.hasta)} (${a.filas.length} ${a.filas.length === 1 ? "mes" : "meses"}${a.limitada ? ", hasta la última cuota del contrato" : ""}). No toca ninguna otra partida.</p>
      ${vista.html}
      <p>${boton} <button type="button" class="hoy-v2-link" data-deuda-cuota-arreglo-cancelar>Cancelar</button></p>
    </div>`;
  }
  return `<div data-deuda-cuota-arreglo="cerrado"><button type="button" class="hoy-v2-link" data-deuda-cuota-arreglo-ver="${escapeHtml(item.id)}">Añadir al plan…</button> <small>Antes de guardar se ve qué pasa con el suelo.</small></div>`;
}

function deudaCuotaArregloClick(event) {
  const boton = event.target.closest?.("[data-deuda-cuota-arreglo-ver],[data-deuda-cuota-arreglo-aplicar],[data-deuda-cuota-arreglo-cancelar],[data-deuda-cuota-arreglo-deshacer]");
  if (!boton || !deudaCuotaArregloActivo()) return;
  const li = boton.closest("[data-deuda-cuota-plan]");
  const id = li?.dataset.deudaCuotaPlan || deudaCuotaArreglo?.id;
  const tiene = (nombre) => boton.hasAttribute(`data-deuda-cuota-arreglo-${nombre}`);
  if (tiene("ver")) {
    const r = deudaCuotaArregloFilas(id);
    if (r.error) { announceStatus(r.error); deudaCuotaArreglo = null; }
    else deudaCuotaArreglo = { id, fase: "vista", filas: r.filas, desde: r.desde, hasta: r.hasta, limitada: r.limitada };
  } else if (tiene("cancelar")) {
    globalThis.previsionV2Peligro?.().reiniciar();
    deudaCuotaArreglo = null;
  } else if (tiene("aplicar") && deudaCuotaArreglo?.fase === "vista") {
    if (typeof laboratorioWriteGuard === "function" && laboratorioWriteGuard("Añadir la cuota al plan")) return;
    const a = deudaCuotaArreglo;
    const hoy = isoLocalDate(new Date());
    if (typeof previsionV2VistaPideConfirmar === "function" && previsionV2VistaPideConfirmar(previsionV2VistaPrevia([], hoy, { sincrono: true, filas: a.filas }).estado)) { renderDeudaContratos(); return; }
    globalThis.previsionV2Peligro?.().reiniciar();
    a.filas.forEach((fila) => customPlanningRows.push(fila));
    saveCustomPlanningRows();
    deudaCuotaArreglo = { id: a.id, fase: "hecho", rowId: a.filas[0].id, label: a.filas[0].label, n: a.filas.length };
    refreshAllSectionsAfterDataChange();
    announceStatus(`Añadida «${a.filas[0].label}» al plan en ${a.filas.length} meses. La previsión ya la cuenta.`);
  } else if (tiene("deshacer") && deudaCuotaArreglo?.fase === "hecho") {
    const rowId = deudaCuotaArreglo.rowId;
    customPlanningRows = customPlanningRows.filter((fila) => fila.id !== rowId);
    saveCustomPlanningRows();
    deudaCuotaArreglo = null;
    refreshAllSectionsAfterDataChange();
    announceStatus("Cuota quitada del plan.");
  } else return;
  renderDeudaContratos();
  const caja = document.getElementById("deudaCuotasPlan");
  if (caja) caja.open = true;
  caja?.querySelector("[data-deuda-cuota-arreglo] button, [data-deuda-cuota-plan] button")?.focus?.();
}
if (typeof document !== "undefined" && !globalThis.__deudaCuotaArregloEscucha) {
  globalThis.__deudaCuotaArregloEscucha = true;
  document.addEventListener("click", deudaCuotaArregloClick);
}

const DEUDA_CUOTAS_PLAN_ESTADOS = {
  "en-plan": { label: "En el plan", tone: "e19-badge-success" },
  "importe-distinto": { label: "En el plan, otro importe", tone: "e19-badge-warning" },
  "por-importe": { label: "¿Es esta?", tone: "e19-badge-warning" },
  "fuera-del-plan": { label: "No está en el plan", tone: "e19-badge-danger" },
  "suspendido-en-plan": { label: "Suspendido, pero en el plan", tone: "e19-badge-warning" },
  "sin-cuota": { label: "Sin cuota", tone: "e19-badge-neutral" },
};

function deudaContratosCuotasPlanHtml(modelo) {
  if (!modelo || !Array.isArray(modelo.items) || !modelo.items.length) return "";
  const mes = escapeHtml(modelo.monthLabel || modelo.monthKey || "el mes que viene");
  const filas = modelo.items.map((item) => {
    const estado = DEUDA_CUOTAS_PLAN_ESTADOS[item.status] || DEUDA_CUOTAS_PLAN_ESTADOS["sin-cuota"];
    const partida = item.row ? `«${escapeHtml(item.row.label)}» · ${money(item.row.amount, true)}` : "—";
    const nota = item.status === "importe-distinto" ? ` (${item.diff > 0 ? "+" : ""}${money(item.diff, true)} frente al contrato)`
      : item.status === "por-importe" ? " (mismo importe, sin el nombre de la entidad)" : "";
    const cuota = item.payment > 0 ? `cuota ${money(item.payment, true)}` : "sin cuota";
    const arreglo = item.status === "fuera-del-plan" || (deudaCuotaArreglo?.id === item.id && deudaCuotaArreglo.fase === "hecho") ? deudaCuotaArregloHtml(item) : ""; // N176: tras Aplicar la cuota ya está «en el plan» y aun así hay que ver el «Deshacer»
    return `<li data-deuda-cuota-plan="${escapeHtml(item.id)}"><strong>${escapeHtml(item.label)}</strong> · ${cuota} <span class="e19-badge ${estado.tone}">${escapeHtml(estado.label)}</span>${item.row ? `<br><small>Partida: ${partida}${escapeHtml(nota)}</small>` : ""}${arreglo}</li>`;
  }).join("");
  const t = modelo.totals || {};
  const resumen = [];
  if (t.missingPayment > 0) resumen.push(`La previsión no paga ${money(t.missingPayment, true)} al mes de cuotas de contratos activos: en esa cifra es optimista.`);
  if (t.suspendedInPlan > 0) resumen.push(`Paga ${money(t.suspendedInPlan, true)} al mes de partidas de contratos que hoy no pagan cuota: en esa cifra es pesimista.`);
  if (!resumen.length) resumen.push("Todas las cuotas que se pagan están en el plan con el nombre de su entidad.");
  const huerfanas = (modelo.orphanRows || []).length
    ? `<p class="e19-kpi-note">Partidas de financiación del plan sin contrato: ${modelo.orphanRows.map((row) => `«${escapeHtml(row.label)}» (${money(row.amount, true)})`).join(", ")}. O son deudas que faltan en Contratos, o el nombre de la partida no dice la entidad.</p>`
    : "";
  return `<details id="deudaCuotasPlan"${deudaCuotaArreglo ? " open" : ""}>
      <summary>¿Están las cuotas en el plan? (${mes})</summary>
      <p class="e19-kpi-note">La previsión cuenta como deuda las partidas de financiación de Plan › Mes. Aquí se cruzan con la cuota de cada contrato, por el nombre de la entidad y el importe. No se cambia nada.</p>
      <ul>${filas}</ul>
      <p class="e19-kpi-note"><strong>${escapeHtml(resumen.join(" "))}</strong></p>
      ${huerfanas}
    </details>`;
}

function deudaContratosCuadreHtml(cuadre) {
  if (cuadre.status === "sin-cierre") {
    return `<p class="e19-kpi-note">Sin ningún cierre firmado todavía: no hay una foto de la deuda viva con la que comparar el capital editado.</p>`;
  }
  if (cuadre.status === "cuadra") {
    return `<p class="e19-kpi-note">Cuadra con la deuda viva del cierre de ${escapeHtml(ledgerMonthLabel(cuadre.monthKey))}: ${money(cuadre.atClose, true)}.</p>`;
  }
  return `<div>
    <p class="e19-kpi-note is-danger">No cuadra con la deuda viva del cierre de ${escapeHtml(ledgerMonthLabel(cuadre.monthKey))}: ${money(cuadre.atClose, true)} en el cierre, ${money(cuadre.current, true)} ahora — diferencia de ${money(Math.abs(cuadre.diff), true)}. Nunca se guarda un descuadre en silencio.</p>
    <div class="deuda-contratos-cuadre-actions">
      <button type="button" class="e19-btn e19-btn-secondary" id="deudaContratosCuadreAdjust">Ajustar aquí</button>
      <button type="button" class="e19-btn e19-btn-secondary" data-home-nav="cierre">Ir a Cierre</button>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------------------------
// T14 (segundo incremento, sesión 207): lógica de datos del comparador de las 8 estrategias de
// deuda (avalancha/bola de nieve/consolidar/no tocar, más los 8 "modos" de un solo contrato de
// D-5/D-6) — catálogo, decisiones, resultado y oferta de reunificación — movida aquí desde app.js.
// Antes de mover una sola línea se auditaron los 42 identificadores de nivel superior de ese bloque
// uno a uno contra el archivo completo: `homeDebtOutlook` (Hoy/Registrar/Plan la llaman en caliente
// al arrancar, antes de que este fragmento se cargue) y todo lo que ella misma necesita en cadena
// (`debtStrategySummary`, `debtStrategyResult`, `debtStrategyDecisions`,
// `debtStrategyOrderedContracts`, `debtStrategyEffectiveReserve`, `debtStrategyReserveDefault`) se
// quedaron en app.js pese a vivir en este mismo bloque — moverlas habría roto Hoy con un
// `ReferenceError` en cada carga en frío. `debtStrategyLibreDeDeudaRank` se queda igual, la llama
// `registrarRecalcFigures` (Registrar, eager). `debtAmortizationSchedule` también se queda, ya
// documentado en la cabecera de arriba: lo usa Análisis, un fragmento lazy distinto de este.
// ---------------------------------------------------------------------------------------------
// ---------------------------------------------------------------------------------------------
// Comparador de estrategias + plan de deuda · ruta (mockups 1b/1c). Construidos sobre el mismo
// motor E20 (resolveEscenario) que #escenario-simular, no sobre el pipeline heredado de
// debt-liquidation-plan (DEBT_LIQUIDATION_ASSUMPTIONS, entidades hardcodeadas): cada estrategia es
// una lista de decisiones "amortizacion" (pago total, modo "optimo") sobre la cartera real
// (canonicalDebtContractRows), ordenada según el criterio de la estrategia.
//
// V3-3 · «Consolidar» como cuarta estrategia. Hasta el 10 de agosto de 2026 la pantalla declaraba
// que reunificar no se podía comparar «porque exigiría inventar unas condiciones de préstamo (TAE,
// plazo) que no existen todavía como oferta real en los datos». El diagnóstico era correcto y la
// salida también: no fabricar la oferta. Lo que faltaba era pedirla. Ahora la oferta se introduce
// —TIN, plazo y comisión de apertura— y la estrategia se simula con el mismo motor que las otras
// tres, mediante una única decisión `reunificacion`. Sin oferta introducida la tarjeta sigue sin
// dar cifras y dice qué falta: se compara una oferta real o no se compara nada.
// ---------------------------------------------------------------------------------------------
const DEBT_STRATEGY_DEFINITIONS = [
  { id: "avalancha", label: "Avalancha", desc: "Salda primero la deuda con mayor TAE." },
  { id: "bola-nieve", label: "Bola de nieve", desc: "Salda primero la deuda con menor saldo." },
  {
    id: "consolidar",
    label: "Consolidar",
    desc: "Cierra todas las deudas y las sustituye por un préstamo único con las condiciones que te ofrezcan.",
    // Las otras tres miden «coste ejecutado» = capital desembolsado para cerrar deudas. Consolidar
    // no desembolsa nada: su coste son los intereses del préstamo nuevo, que sí se pueden calcular
    // exactos a partir de la propia oferta. Cada tarjeta dice qué mide su cifra en vez de compartir
    // una etiqueta que sería falsa para una de ellas.
    costeLabel: "Intereses del nuevo préstamo",
  },
  { id: "no-tocar", label: "No tocar nada", desc: "Sigue el calendario actual de cada deuda, sin decisiones nuevas." },
];

const DEBT_STRATEGY_COSTE_LABEL = "Coste total ejecutado";

let debtStrategyReserveValue = null;
let deudaRutaSelectedStrategy = "avalancha";
// D-9: `applyE14bOffer()` escribe su resultado en #e14bStatus, que solo vive en #debt-roadmap —
// sin esto, aplicar desde la tarjeta de Ruta y que el motor bloquee (p. ej. la deuda ya tiene una
// decisión aplicada) no daría ninguna señal visible aquí. Se recuerda entre renders porque
// renderDeudaRutaOffer() reconstruye el HTML entero tras cada intento.
let deudaRutaOfferStatusMessage = "";
// D-13 (repaso pixel-perfect del 21 de agosto): el formulario de edición de la oferta, plegado por
// defecto — evita construir sus campos en cada render cuando nadie los está usando.
let deudaRutaOfferEditOpen = false;

// ---------------------------------------------------------------------------------------------
// V3-3 · la oferta de reunificación. Se guarda aparte del modelo del hogar (`state`) porque no es
// un dato del hogar: es una oferta de un tercero que puede caducar, cambiar o descartarse sin que
// nada de la contabilidad se mueva. Vive en el mismo almacén local que los escenarios guardados,
// con su propia clave, y persiste entre sesiones para no tener que reteclearla en cada visita.
// ---------------------------------------------------------------------------------------------
const DEBT_CONSOLIDATION_OFFER_KEY = "deuda-oferta-reunificacion";
const DEBT_CONSOLIDATION_MAX_TIN = 60;
const DEBT_CONSOLIDATION_MAX_PLAZO = 480;

function debtConsolidationOffer() {
  try {
    const parsed = JSON.parse(storageGet(storageKey(DEBT_CONSOLIDATION_OFFER_KEY), "{}"));
    if (!parsed || typeof parsed !== "object") return { tin: null, plazo: null, comision: null };
    // Ojo con el atajo `Number.isFinite(Number(value))`: `Number(null)` y `Number("")` valen 0, así
    // que un campo vacío se leería como un TIN del 0 % — una oferta sin intereses que nadie ha
    // hecho. Un hueco se distingue de un cero antes de convertir nada.
    const num = (value) => {
      if (value === null || value === undefined || value === "") return null;
      const parsedValue = Number(value);
      return Number.isFinite(parsedValue) ? parsedValue : null;
    };
    // D-13/E-13: vigencia opcional de la oferta ("YYYY-MM", mismo formato que la de D-10) — no
    // exige nada nuevo para calcular "Consolidar" (T-4/D-11), solo permite declarar hasta cuándo
    // sigue en pie, para que un escenario guardado desde esta oferta (D-13) pueda marcarse caducado
    // (E-13) si vence antes de aplicarse.
    return { tin: num(parsed.tin), plazo: num(parsed.plazo), comision: num(parsed.comision), expiresAt: typeof parsed.expiresAt === "string" ? parsed.expiresAt : "" };
  } catch {
    return { tin: null, plazo: null, comision: null, expiresAt: "" };
  }
}

function saveDebtConsolidationOffer(offer) {
  storageSet(storageKey(DEBT_CONSOLIDATION_OFFER_KEY), JSON.stringify(offer || {}));
}

// El TIN se acepta al 0 % (existen ofertas promocionales sin intereses) pero el plazo no: sin plazo
// no hay cuota que calcular. Los topes son los mismos que exige `canonical-scenario-schema.js` para
// `reunificacion`, comprobados aquí antes de construir la decisión para no mandar al motor algo que
// el esquema rechazaría.
function debtConsolidationOfferComplete(offer) {
  const tinOk = Number.isFinite(offer.tin) && offer.tin >= 0 && offer.tin <= DEBT_CONSOLIDATION_MAX_TIN;
  const plazoOk = Number.isFinite(offer.plazo) && Number.isInteger(offer.plazo) && offer.plazo >= 1 && offer.plazo <= DEBT_CONSOLIDATION_MAX_PLAZO;
  return tinOk && plazoOk;
}

// Cuota francesa: la misma fórmula que usa cualquier cuadro de amortización. Con TIN 0 % el límite
// de la fórmula es principal/plazo, que se calcula aparte para no dividir entre cero.
function debtConsolidationMonthlyPayment(principal, tinAnnualPct, months) {
  if (!(principal > 0) || !(months >= 1)) return null;
  const monthlyRate = Number(tinAnnualPct) / 100 / 12;
  if (!(monthlyRate > 0)) return round2(principal / months);
  return round2((principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months)));
}

// El plan de consolidación, o la razón exacta por la que todavía no hay ninguno. Nunca devuelve
// cifras a medias: o hay oferta y cartera suficiente, o `available: false` con un motivo que la
// pantalla enseña tal cual.
//
// El principal del préstamo nuevo es la suma de los saldos vivos más la comisión de apertura. Se
// financia la comisión (que es como se firman casi todas las reunificaciones) en vez de tratarla
// como pago en efectivo aparte: el motor no modela `comisiones` como flujo de caja —lo dice la
// cabecera de `canonical-scenario-engine.js`— así que pasarla por ese campo la haría desaparecer
// del cálculo sin avisar. Sumada al principal sí cuenta, y se dice en la pantalla.
function debtConsolidationPlan() {
  const offer = debtConsolidationOffer();
  const contracts = escenarioMotorDebtOptions();
  if (contracts.length < 2) {
    return { available: false, motivo: "cartera", offer, contracts };
  }
  if (!debtConsolidationOfferComplete(offer)) {
    return { available: false, motivo: "sin-oferta", offer, contracts };
  }
  const saldos = round2(contracts.reduce((sum, contract) => sum + Number(contract.currentPrincipal || 0), 0));
  const comision = Number.isFinite(offer.comision) && offer.comision > 0 ? round2(offer.comision) : 0;
  const principal = round2(saldos + comision);
  const cuota = debtConsolidationMonthlyPayment(principal, offer.tin, offer.plazo);
  if (!(cuota > 0)) {
    return { available: false, motivo: "sin-cuota", offer, contracts };
  }
  const totalDevuelto = round2(cuota * offer.plazo);
  return {
    available: true,
    offer,
    contracts,
    deudaIds: contracts.map((contract) => contract.id),
    saldos,
    comision,
    principal,
    cuota,
    plazo: offer.plazo,
    tin: offer.tin,
    totalDevuelto,
    intereses: round2(totalDevuelto - principal),
  };
}


// A16-5: avalancha (ataca primero el TAE más alto) y bola de nieve (ataca primero el saldo más
// pequeño) ya se comparan por separado, pestaña a pestaña, con su propio "coste total ejecutado" —
// pero nada decía nunca, en euros, cuánto cuesta elegir la opción motivadora (bola de nieve, premia
// victorias rápidas) en vez de la matemáticamente óptima (avalancha, minimiza el interés total).
// Reutiliza debtStrategySummary tal cual, sin recalcular nada: solo resta sus dos costeTotal. Si
// cualquiera de las dos no es viable en este horizonte, la comparación no significa nada — se
// devuelve null en vez de una cifra que compararía una ruta completa con una a medias.
function debtStrategyMotivationalGap(baseInput, reserveValue) {
  const optimal = debtStrategySummary("avalancha", baseInput, reserveValue);
  const motivational = debtStrategySummary("bola-nieve", baseInput, reserveValue);
  if (!optimal.total || !motivational.total || !optimal.viable || !motivational.viable) return null;
  return {
    optimalCost: optimal.costeTotal,
    motivationalCost: motivational.costeTotal,
    extraCost: round2(motivational.costeTotal - optimal.costeTotal),
  };
}

// A16-5: la copia no da por hecho que la motivadora siempre sale más cara — dice lo que la cifra
// diga de verdad para no afirmar algo falso en una cartera donde no se cumpliera.
function deudaRutaMotivationalGapText(gap) {
  if (!gap) return "";
  if (gap.extraCost > 0) {
    return `Elegir Bola de nieve en vez de Avalancha costaría ${money(gap.extraCost, true)} más en tu cartera actual (Avalancha ${money(gap.optimalCost, true)} · Bola de nieve ${money(gap.motivationalCost, true)}).`;
  }
  if (gap.extraCost < 0) {
    return `En tu cartera actual, Bola de nieve sale ${money(Math.abs(gap.extraCost), true)} más barata que Avalancha (Avalancha ${money(gap.optimalCost, true)} · Bola de nieve ${money(gap.motivationalCost, true)}).`;
  }
  return `Avalancha y Bola de nieve cuestan lo mismo en tu cartera actual: ${money(gap.optimalCost, true)}.`;
}

// DI3: redacta el orden de prioridad de las deudas revolving detectadas (ya calculado por
// `prioritizeRevolving`, TAE descendente) — sin ninguna, no dice nada en vez de forzar una frase vacía.
function deudaRutaRevolvingText(prioritized = []) {
  if (!prioritized.length) return "";
  const list = prioritized.map((contract) => `${contract.entity} (${contract.apr ?? "TAE desconocido"}%)`).join(", ");
  return `Revolving detectada — suele concentrar el TAE más alto: ${list}. Prioridad de pago sugerida en ese orden.`;
}

// escenarioMotorLibreDeDeuda no siempre devuelve una fecha "YYYY-MM": puede devolver "sin deuda
// pendiente", "sin fecha estimable · sin cuota activa" (nada queda con cuota activa que proyectar,
// típicamente porque esta estrategia ya saldó todo lo accionable y solo queda un registro fantasma
// sin cuota, como una reunificación histórica) o "fuera de horizonte" (sí queda cuota activa, pero
// su cierre cae más allá del horizonte modelado). Comparar estos textos como cadenas ordena mal
// ("sin..." va antes que cualquier fecha real por alfabeto, no porque sea mejor) — se traduce cada
// caso a un rango explícito antes de comparar: sin deuda pendiente/sin cuota que proyectar cuentan
// como lo mejor posible (nada más se puede acelerar), una fecha real ordena por su propio valor, y
// fuera de horizonte cuenta como lo peor (no se sabe cuándo termina).
// D-11: meses exactos entre dos claves "YYYY-MM" (nunca por resta de fechas, que arrastra días).
// Solo se calcula entre dos fechas reales — con "sin deuda pendiente"/"fuera de horizonte" de por
// medio no hay un número de meses que dividir (regla transversal 04), así que null en vez de una
// cifra inventada.
function debtStrategyMonthsBetween(fromKey, toKey) {
  if (!/^\d{4}-\d{2}$/.test(String(fromKey)) || !/^\d{4}-\d{2}$/.test(String(toKey))) return null;
  const [fromYear, fromMonth] = fromKey.split("-").map(Number);
  const [toYear, toMonth] = toKey.split("-").map(Number);
  return (toYear - fromYear) * 12 + (toMonth - fromMonth);
}

// Recomendada = la primera libre de deuda (por el rango de arriba) entre las estrategias que
// resolvieron TODAS sus decisiones (viable); en empate, la de menor coste total ejecutado. Si
// ninguna es viable, no se recomienda nada en vez de forzar una elección sobre un resultado a medias.
function debtStrategyRecommended(summaries) {
  const viable = summaries.filter((entry) => entry.viable && entry.total > 0);
  if (!viable.length) return null;
  return viable
    .slice()
    .sort((a, b) => debtStrategyLibreDeDeudaRank(a.libreDeDeuda).localeCompare(debtStrategyLibreDeDeudaRank(b.libreDeDeuda)) || a.costeTotal - b.costeTotal)
    .at(0).id;
}

function debtStrategyDecisionsToEscenario(strategyId) {
  escenarioMotorDecisions = debtStrategyDecisions(strategyId).map((decision) => ({ ...decision, id: escenarioMotorNewDecisionId() }));
  escenarioMotorGuardrailValue = debtStrategyReserveValue;
}

// ---------------------------------------------------------------------------------------------
// D-5 · los ocho modos de liquidación que solo existían en la heredada `#debt-control`
// (`debtModeLabel`/`debtPayoffMode`), migrados sobre el motor canónico en vez de reimplementados:
// son los cuatro tipos de decisión de deuda de un solo contrato que `canonical-scenario-engine.js`
// ya resuelve (`amortizacion`, `amortizacion_fraccionada`, `refinanciacion`, `retomar_pagos` —
// `reunificacion` ya vive en la estrategia «Consolidar» y `acuerdo_quita` no tenía equivalente en
// la heredada) cruzados con las dos planificaciones que el motor ya sabe resolver
// (`planificacion.modo`: óptimo busca el primer mes viable, manual usa el mes elegido). Los campos
// y el `params()`/`mes()`/`titulo()` de cada tipo son los mismos de `ESCENARIO_MOTOR_TYPES` —no hay
// un segundo constructor de decisiones de deuda— solo se les añade el interruptor óptimo/manual que
// ese catálogo no ofrece (siempre pide un mes porque es el mismo formulario para las once
// decisiones, con y sin deuda de por medio).
// D-6 · con eso ya construido, comparar «plan frente a modo» es aplicar los ocho a la vez sobre el
// contrato elegido y enseñar el resultado en una tabla, igual que las tarjetas de estrategia de
// arriba comparan avalancha/bola de nieve/consolidar/no tocar.
// ---------------------------------------------------------------------------------------------
const DEBT_MODE_DEFINITIONS = Object.freeze([
  { id: "optimize", tipoId: "amortizacion", planMode: "optimo", label: "Amortización óptima" },
  { id: "fixed", tipoId: "amortizacion", planMode: "manual", label: "Amortización manual" },
  { id: "spread-optimize", tipoId: "amortizacion_fraccionada", planMode: "optimo", label: "Fraccionada con inicio óptimo" },
  { id: "spread", tipoId: "amortizacion_fraccionada", planMode: "manual", label: "Fraccionada" },
  { id: "retomar-optimize", tipoId: "retomar_pagos", planMode: "optimo", label: "Retomar pagos con inicio óptimo" },
  { id: "retomar", tipoId: "retomar_pagos", planMode: "manual", label: "Retomar pagos" },
  { id: "refinance-optimize", tipoId: "refinanciacion", planMode: "optimo", label: "Refinanciación con inicio óptimo" },
  { id: "refinance", tipoId: "refinanciacion", planMode: "manual", label: "Refinanciación" },
]);

let debtModeContractId = null;
let debtModeId = DEBT_MODE_DEFINITIONS[0].id;
let debtModeValues = {};

function debtModeDefById(id) {
  return DEBT_MODE_DEFINITIONS.find((def) => def.id === id) || DEBT_MODE_DEFINITIONS[0];
}

function debtModeSelectedContract() {
  const contracts = escenarioMotorDebtOptions();
  return contracts.find((contract) => contract.id === debtModeContractId) || contracts[0] || null;
}

// Los campos del tipo real menos `deudaId` (lo elige el desplegable de contrato de esta pantalla,
// no el formulario de modo) y menos el mes manual cuando el modo es «óptimo» (lo busca el motor
// solo, como ya hace `debtStrategyDecisions` con avalancha/bola de nieve).
function debtModeVisibleCampos(def) {
  const type = escenarioMotorTypeById(def.tipoId);
  if (!type) return [];
  return type.campos.filter((field) => {
    if (field.key === "deudaId") return false;
    if (def.planMode === "optimo" && (field.key === "mes" || field.key === "mesInicio")) return false;
    return true;
  });
}

function debtModeDefaultValues(contract, def) {
  const principal = round2(Number(contract?.currentPrincipal || 0));
  const payment = round2(Number(contract?.currentPayment || 0));
  const firstMonth = escenarioMotorBaseInput().months[0]?.monthKey || "";
  const base = { deudaId: contract?.id || "" };
  if (def.tipoId === "amortizacion") return { ...base, importe: principal || undefined, mes: firstMonth };
  if (def.tipoId === "amortizacion_fraccionada") {
    const importeMensual = payment > 0 ? payment : principal > 0 ? round2(principal / 12) : undefined;
    const meses = importeMensual > 0 ? Math.max(1, Math.ceil(principal / importeMensual)) : undefined;
    return { ...base, importeMensual, meses, mes: firstMonth };
  }
  if (def.tipoId === "refinanciacion") return { ...base, nuevoPrincipal: principal || undefined, nuevaCuota: undefined, nuevoTIN: undefined, nuevoPlazo: undefined, mes: firstMonth };
  if (def.tipoId === "retomar_pagos") {
    // Una deuda suspendida trae `currentPayment: 0` (no hay cuota activa que leer): la cuota a
    // retomar por defecto es la original, la misma fuente que ya usaba `debtResumePlan` en la
    // heredada, no un cero que el usuario tendría que corregir a mano cada vez.
    const resumeCuota = payment > 0 ? payment : round2(Number(contract?.originalPayment || 0)) || undefined;
    return { ...base, cuota: resumeCuota, mesInicio: firstMonth };
  }
  return base;
}

// La única sugerencia que se calcula sola en vez de partir en blanco: con principal, TIN y plazo ya
// escritos, la cuota nueva sale de la misma fórmula francesa que usa «Consolidar»
// (`debtConsolidationMonthlyPayment`, genérica pese al nombre) — nunca sobrescribe lo que el usuario
// ya haya tecleado en esa casilla.
function debtModeEffectiveValues() {
  const contract = debtModeSelectedContract();
  const def = debtModeDefById(debtModeId);
  const merged = { ...debtModeDefaultValues(contract, def), ...debtModeValues, deudaId: contract?.id || "" };
  if (
    def.tipoId === "refinanciacion" &&
    !Number.isFinite(merged.nuevaCuota) &&
    Number.isFinite(merged.nuevoPrincipal) &&
    Number.isFinite(merged.nuevoTIN) &&
    Number.isFinite(merged.nuevoPlazo)
  ) {
    const computed = debtConsolidationMonthlyPayment(merged.nuevoPrincipal, merged.nuevoTIN, merged.nuevoPlazo);
    if (computed) merged.nuevaCuota = computed;
  }
  return merged;
}

// Construye la decisión sin pedirle nada al motor todavía: si falta un campo obligatorio para el
// tipo elegido (el caso normal nada más entrar en «Refinanciación», sin TIN ni plazo todavía) se
// dice que no hay nada que calcular, igual que «Consolidar» sin oferta — nunca se manda al motor un
// importe a medio escribir.
function debtModeDecisionForContract(contract, def, values) {
  const type = escenarioMotorTypeById(def?.tipoId);
  if (!type || !contract) return { available: false };
  const effectiveValues = { ...values, deudaId: contract.id };
  // O-1: titularOrigen/titularDestino son opcionales en el esquema (por defecto "hogar" si no se
  // tocan) — igual que "parcial", no forman parte de la completitud mínima para calcular.
  const requiredKeys = type.campos
    .map((field) => field.key)
    .filter((key) => key !== "parcial" && key !== "titularOrigen" && key !== "titularDestino" && !(def.planMode === "optimo" && (key === "mes" || key === "mesInicio")));
  const missing = requiredKeys.some((key) => {
    const value = effectiveValues[key];
    return value === undefined || value === null || value === "" || (typeof value === "number" && !Number.isFinite(value));
  });
  if (missing) return { available: false };
  const mesManual = def.planMode === "manual" ? type.mes(effectiveValues) : null;
  if (def.planMode === "manual" && !mesManual) return { available: false };
  const params = type.params(effectiveValues);
  // `retomar_pagos` exige `mesInicio` en sus params incluso en modo óptimo: el motor lo sustituye
  // por cada mes candidato al buscar (`withResolvedMonth` en canonical-scenario-engine.js), pero el
  // valor de partida tiene que existir para que el objeto sea válido antes de esa búsqueda.
  if (def.tipoId === "retomar_pagos" && def.planMode === "optimo") {
    params.mesInicio = escenarioMotorBaseInput().months[0]?.monthKey || "";
  }
  const planificacion = def.planMode === "optimo" ? { modo: "optimo" } : { modo: "manual", mesManual };
  return {
    available: true,
    decision: {
      id: escenarioMotorNewDecisionId(),
      tipo: def.tipoId,
      titulo: escenarioMotorTrim(type.titulo(effectiveValues, { debtLabel: escenarioMotorDebtLabelById }) || type.label),
      activa: true,
      orden: 0,
      planificacion,
      params,
    },
  };
}

// Punto único que consultan tanto el panel de resultado del modo activo como cada fila de la
// comparativa de los ocho: mismas tres razones de "no disponible" en los dos sitios (sin motor
// cargado, retomar sobre una deuda que no está suspendida, o faltan datos), nunca un cálculo
// distinto según desde dónde se mire.
function debtModeResultForContract(contract, def, values, baseInput, reserveValue) {
  if (missingScenarioDependencies().length) return { available: false, reason: "sin-motor" };
  if (def.tipoId === "retomar_pagos" && contract && contract.paymentStatus !== "suspended") {
    return { available: false, reason: "no-suspendida" };
  }
  const built = debtModeDecisionForContract(contract, def, values);
  if (!built.available) return { available: false, reason: "faltan-datos" };
  const result = runEscenarioMotor(baseInput, [built.decision], debtStrategyEffectiveReserve(reserveValue));
  if (!result || !result.valid) return { available: false, reason: "sin-motor" };
  const resultado = (result.resultados || [])[0] || null;
  const cajaMinima = result.series?.length ? Math.min(...result.series.map((row) => row.totalLiquidity)) : null;
  return {
    available: true,
    decision: built.decision,
    resultado,
    cajaMinima,
    viable: resultado?.resultado === "aplicada",
    mesResuelto: resultado?.mesResuelto || null,
  };
}

function debtModeUnavailableNote(contract, result) {
  if (result.reason === "sin-motor") return "No se puede simular: falta el motor de Escenario.";
  if (result.reason === "no-suspendida") return `Retomar pagos solo aplica a una deuda con los pagos suspendidos; ${escenarioMotorDebtLabel(contract)} no lo está.`;
  return "Faltan datos para simular este modo: complétalos arriba.";
}

function debtModeContractOptionsHtml(contracts, selectedId) {
  return contracts
    .map((contract) => `<option value="${escapeHtml(contract.id)}"${contract.id === selectedId ? " selected" : ""}>${escapeHtml(escenarioMotorDebtLabel(contract))} · ${money(contract.currentPrincipal, true)}</option>`)
    .join("");
}

// 19/11/2026 · La cuota de la refinanciación reunificada, en los datos del hogar (scenarioSettings.reunifiedDebt; app.js,
// reunifiedDebtSettings). Se pinta con Contratos; guardar la escribe en los datos, la copia y la nube, y repinta.
function renderRefinanciacionCuota() {
  const form = qs("refinanciacionCuotaForm");
  if (!form) return;
  const settings = reunifiedDebtSettings() || { payment: 0, installments: 0, fromMonth: "", rowKey: "" };
  const activo = document.activeElement;
  const pon = (id, valor) => { const el = qs(id); if (el && el !== activo) el.value = valor; };
  pon("refinanciacionCuota", settings.payment ? String(settings.payment).replace(".", ",") : "");
  pon("refinanciacionCuotas", settings.installments ? String(settings.installments) : "");
  pon("refinanciacionDesde", settings.fromMonth || "");
  const select = qs("refinanciacionPartida");
  if (select && select !== activo) select.innerHTML = movementMappingOptions("expense", settings.rowKey).replace("Sin asignar todavía", "Ninguna partida");
  if (!form.dataset.refinanciacionListo) {
    form.dataset.refinanciacionListo = "1";
    form.addEventListener("submit", guardarRefinanciacionCuota);
  }
}

function guardarRefinanciacionCuota(event) {
  event?.preventDefault?.();
  const estado = qs("refinanciacionCuotaEstado");
  const payment = parseAmount(qs("refinanciacionCuota")?.value);
  const installments = Math.round(Number(qs("refinanciacionCuotas")?.value));
  const fromMonth = String(qs("refinanciacionDesde")?.value || "");
  const rowKey = String(qs("refinanciacionPartida")?.value || "");
  if (!(payment >= 0) || payment === null) { if (estado) estado.textContent = "Indica la cuota (0 o más)."; return; }
  if (!(installments > 0)) { if (estado) estado.textContent = "Indica cuántas cuotas tiene (1 o más)."; return; }
  if (rowKey && !/^\d{4}-\d{2}$/.test(fromMonth)) { if (estado) estado.textContent = "Indica desde qué mes la paga esa partida."; return; }
  const antes = scenarioSettings.reunifiedDebt ? { ...scenarioSettings.reunifiedDebt } : null;
  scenarioSettings.reunifiedDebt = { payment, installments, fromMonth, rowKey, updatedAt: new Date().toISOString() };
  saveScenarioSettings();
  if (typeof queueRemoteSave === "function") queueRemoteSave();
  refreshAllSectionsAfterDataChange();
  const texto = `Guardada: ${money(payment, true)} al mes, ${installments} cuotas${rowKey && fromMonth ? `, desde ${ledgerMonthLabel(fromMonth)}` : ""}.`;
  if (estado) estado.textContent = texto;
  showUndoToast(texto, () => {
    if (antes) scenarioSettings.reunifiedDebt = antes;
    else delete scenarioSettings.reunifiedDebt;
    saveScenarioSettings();
    if (typeof queueRemoteSave === "function") queueRemoteSave();
    refreshAllSectionsAfterDataChange();
  });
}
