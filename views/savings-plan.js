// Pantalla «Plan ahorro 821» (`#savings-plan`), sacada de app.js el 24/12/2026: solo se abre desde Laboratorio y no tiene que pesar al abrir Hoy (N151).
// Los cálculos (`savingsPlanCalculations`, `savingsPlanValue`) siguen en app.js: los usan Hoy y Plan.
function savingsPlanFieldSource(key) {
  const detected = savingsDetectedModel();
  const monthLabelText = detected.first12[0]?.month ? `desde ${detected.first12[0].month}` : "desde el inicio del modelo";
  if (key === "baseHouseholdIncome") return `Mediana de ingresos de los próximos 12 meses; las extras se tratan en su mes real.`;
  if (key === "extraApril" || key === "extraDecember") return `Detectada como pico de ingresos frente al recurrente; no se prorratea en el flujo mensual.`;
  if (key === "mortgagePayment") return detected.mortgageAverage
    ? `Detectada por líneas de hipoteca en detalle mensual.`
    : `No aislada en el detalle; queda como referencia revisable.`;
  if (key === "bmwPayment") {
    return detected.bmwMonthsRemaining
      ? `Detectado ${money(detected.bmwPositiveAverage, true)} durante ${detected.bmwMonthsRemaining} ${detected.bmwMonthsRemaining === 1 ? "mes" : "meses"}; último mes ${detected.bmwEndLabel}.`
      : "Sin pagos BMW futuros detectados en el flujo.";
  }
  if (key === "unifiedCreditPayment") {
    const observed = observedUnifiedCreditPayment();
    const modelValue = detected.reunifiedAverage || currentDebtPaymentBreakdown().unified;
    const source = detected.reunifiedAverage
      ? `reunificación detectada en el modelo: ${money(detected.reunifiedAverage, true)} de media 12m`
      : `reunificación de cartera: ${money(modelValue, true)}/mes`;
    const reference = `referencia Plan_Ahorro_821: ${money(observed.plannedReference, true)}`;
    return `${source}; real bancario observado: ${money(observed.value, true)}; ${reference}.`;
  }
  if (key === "otherFixedNonDebt") return `Media de partidas fijas/operativas ${monthLabelText}, separando coche, financiación, proyectos y tarjeta variable.`;
  if (key === "variableSpendTarget") {
    const months = detected.variableOperationalMonths?.length ? detected.variableOperationalMonths.join(", ") : "sin meses suficientes";
    return `Promedio de movimientos variables de tarjeta (${months}), excluyendo MASTER BASICA y deuda.`;
  }
  if (key === "initialEmergencyFund") return "Saldo de ahorro separado estimado a la fecha de análisis o saldo manual introducido.";
  if (key === "bankinterOutsidePlanPayment" || key === "cetelemOutsidePlanPayment") return "Media detectada por concepto si existe; si no, una referencia.";
  return "";
}

function savingsInputValue(key, unit) {
  const value = savingsPlanValue(key);
  if (unit === "%") return value.toFixed(1);
  if (unit === "n") return Number.isInteger(value) ? String(value) : value.toFixed(1);
  return amountInputValue(value);
}

// 24/12/2026 (decisión del hogar): «Plan ahorro 821» queda solo para consulta. Editar cualquier casilla cambiaba también el ahorro mensual objetivo, sin
// avisar ni poder deshacerlo. Lo que ya estuviera cambiado a mano se conserva y se marca.
function renderSavingsPlanAssumptionInput(key, label, unit) {
  const cambiado = key !== "emergencyBufferMonths" && savingsPlanOverrides()[key] !== undefined && savingsPlanValue(key) !== Number(savingsPlanBaseValue(key) || 0);
  const source = `${cambiado ? `Cambiado a mano; detectado: ${unit === "€" ? money(savingsPlanBaseValue(key), true) : savingsPlanBaseValue(key)}. ` : ""}${savingsPlanFieldSource(key)}`;
  return `<div class="savings-assumption-input">
    <span>${escapeHtml(label)}</span>
    <strong class="savings-assumption-value">${escapeHtml(unit === "€" ? money(savingsPlanValue(key), true) : `${savingsInputValue(key, unit).replace(".", ",")}${unit === "%" ? " %" : ""}`)}</strong>
    ${source ? `<small class="savings-field-source">${escapeHtml(source)}</small>` : ""}
  </div>`;
}

function savingsStatusLabel(type) {
  return type === "good" ? "Optimizado" : type === "warn" ? "Ajustable" : "Revisar";
}

function renderSavingsKpiComparison({ title, actual, current, advised, note, status }) {
  return `<div class="savings-kpi savings-kpi-comparison ${status}">
    <div class="savings-kpi-header">
      <span>${escapeHtml(title)}</span>
      <em>${statusDot(status)}</em>
    </div>
    <div class="savings-kpi-columns">
      <div><small>Actual</small><strong>${escapeHtml(actual)}</strong></div>
      <div><small>Corriente</small><strong>${escapeHtml(current)}</strong></div>
      <div><small>Aconsejable</small><strong>${escapeHtml(advised)}</strong></div>
    </div>
    <p>${escapeHtml(note)}</p>
  </div>`;
}

function savingsMonthlyAdvice(row, calc) {
  const extraIncome = Math.max(0, Number(row.income || 0) - Number(calc.values.baseHouseholdIncome || 0));
  const extraToBuffer = extraIncome * (Number(calc.values.extraToBufferPct || 0) / 100);
  const available = Math.max(0, Number(row.netBeforeSaving || 0));
  const advised = round2(Math.min(available, calc.recommendedSaving + extraToBuffer));
  const amortization = round2(Math.max(0, extraIncome * (Number(calc.values.extraToAmortizationPct || 0) / 100)));
  const decisions = projectsForForecastIndex(row.index - 1);
  const decisionNote = decisions.length
    ? decisions
        .map((item) => `${item.source === "debt" ? "Deuda" : "Proyecto"}: ${item.name || "sin nombre"} ${money(item.monthlyAmount, true)}`)
        .join("; ")
    : "";
  const note = decisionNote
    ? decisionNote
    : extraIncome > 500
    ? `Extra detectada: ${money(extraIncome, true)}. Se propone reforzar colchón y reservar ${money(amortization, true)} para amortizar.`
    : row.car > 0 && calc.detected.bmwEndLabel
      ? `BMW activo; termina en ${calc.detected.bmwEndLabel}.`
      : "Mes ordinario calculado desde ingresos y gastos previstos/reales.";
  return { advised, amortization, extraIncome, note };
}

function renderSavingsPeriodAdvice(rows, calc) {
  const container = qs("savingsPeriodAdvice");
  if (!container) return;
  const groups = new Map();
  rows.forEach((row) => {
    const year = String(cashflowYear(row));
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(row);
  });
  container.innerHTML = [...groups.entries()]
    .map(([year, items]) => {
      const advisedAvg = round2(averageRows(items, (row) => savingsMonthlyAdvice(row, calc).advised));
      const currentAvg = round2(averageRows(items, (row) => row.saving));
      const netAvg = round2(averageRows(items, (row) => row.netBeforeSaving));
      const projectAvg = round2(averageRows(items, (row) => row.projectOutflow));
      const minCash = Math.min(...items.map((row) => previsionMetric(row).min));
      const status = minCash < 0 ? "danger" : currentAvg >= advisedAvg * 0.95 ? "good" : "warn";
      const statusText = status === "good" ? "En ritmo" : status === "warn" ? "Ajustar" : "Caja crítica";
      return `<article class="savings-period-item ${status}">
        <div class="savings-period-head">
          <strong>${escapeHtml(year)}</strong>
          <span>${statusText}</span>
        </div>
        <div class="savings-period-metrics">
          <div><small>Ahorro sugerido medio</small><b>${money(advisedAvg, true)}</b></div>
          <div><small>Ahorro aplicado medio</small><b>${money(currentAvg, true)}</b></div>
          <div><small>Margen medio</small><b>${money(netAvg, true)}</b></div>
          <div><small>Proyectos/deuda medio</small><b>${money(projectAvg, true)}</b></div>
        </div>
        <p>${status === "danger" ? "Conviene mover proyectos o reducir ahorro antes de ejecutar." : status === "warn" ? "Hay margen, pero el ahorro aplicado queda por debajo del recomendado." : "El ahorro sugerido encaja con el flujo y las decisiones cargadas."}</p>
      </article>`;
    })
    .join("");
}

function renderSavingsPlan() {
  if (!qs("savingsTable") || !lastSimulation.length) return;
  const rows = savingsRows(48);
  const first = rows[0];
  const last = rows[rows.length - 1];
  const calc = savingsPlanCalculations();
  const firstOutflow = Math.max(1, calc.operationalMonthlyTotal + calc.debtServiceMonthlyTotal);
  const bufferTarget = calc.emergencyFundTarget;
  const debtRatio = calc.debtToIncomeRatio;
  const savingsRate = calc.savingsRate;

  qs("savingsPlanIr").onclick = () => setPlanTab("ahorro");
  qs("savingsAssumptions").innerHTML = savingsPlanFieldMeta
    .map(([key, label, unit]) => renderSavingsPlanAssumptionInput(key, label, unit))
    .join("");

  qs("savingsKpis").innerHTML = [
    renderSavingsKpiComparison({
      title: "Ahorro mensual",
      actual: money(calc.currentSavingTarget, true),
      current: money(calc.currentAppliedAverage, true),
      advised: money(calc.recommendedSaving, true),
      note: "Actual es el objetivo cargado; corriente es lo que el flujo permite; aconsejable se recalcula con colchón y margen.",
      status: calc.currentAppliedAverage >= calc.recommendedSaving * 0.95 ? "good" : calc.currentAppliedAverage >= calc.recommendedSaving * 0.75 ? "warn" : "danger",
    }),
    renderSavingsKpiComparison({
      title: "Tasa de ahorro",
      actual: `${((first?.saving || 0) / Math.max(1, first?.income || 1) * 100).toFixed(1)}%`,
      current: `${(savingsRate * 100).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
      advised: ">= 20%",
      note: "Calculada con ingresos y gastos de los próximos 12 meses; las extras entran en abril/diciembre, no prorrateadas.",
      status: savingsRate >= 0.2 ? "good" : savingsRate >= 0.12 ? "warn" : "danger",
    }),
    renderSavingsKpiComparison({
      title: "Cobertura de colchón",
      actual: `${calc.currentCoverage.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} meses`,
      current: `${calc.projectedCoverage12.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} meses`,
      advised: `${Number(calc.values.emergencyBufferMonths || 6).toLocaleString("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: 0 })} meses`,
      note: "Mide el ahorro separado frente a gasto operativo + deuda media. Si sube el flujo, el objetivo se alcanza antes.",
      status: calc.projectedCoverage12 >= Number(calc.values.emergencyBufferMonths || 6) ? "good" : calc.projectedCoverage12 >= 3 ? "warn" : "danger",
    }),
    renderSavingsKpiComparison({
      title: "Deuda / ingresos",
      actual: `${(calc.detected.firstIncome ? (calc.detected.firstDebt / calc.detected.firstIncome) * 100 : 0).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
      current: `${(debtRatio * 100).toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
      advised: "<= 32%",
      note: "Incluye coche y financiaciones detectadas mes a mes. El BMW desaparece automáticamente al terminar.",
      status: debtRatio <= 0.32 ? "good" : debtRatio <= 0.4 ? "warn" : "danger",
    }),
    renderSavingsKpiComparison({
      title: "Proyectos y deuda simulada",
      actual: `${calc.detected.decisionImpact12.projectCount + calc.detected.decisionImpact12.debtDecisionCount} cargados`,
      current: money(calc.decisionMonthlyNet, true),
      advised: calc.detected.decisionImpact12.netDecisionImpact <= calc.monthlySavingPotential * 12 ? "Asumible 12m" : "Reordenar",
      note: `Proyectos: ${money(calc.detected.decisionImpact12.projectCost, true)}. Amortizaciones: ${money(calc.detected.decisionImpact12.debtAmortization, true)}. Alivio posterior: ${money(calc.detected.decisionImpact12.debtRelief, true)}.`,
      status: calc.detected.decisionImpact12.netDecisionImpact <= calc.monthlySavingPotential * 12 ? "good" : "warn",
    }),
  ]
    .join("");

  qs("savingsSummary").innerHTML = [
    ["Colchón final estimado", money(last.savings, true), last.savings >= bufferTarget ? "positive" : "negative"],
    ["Meses cobertura final", `${(last.savings / Math.max(1, firstOutflow)).toFixed(1)}`, last.savings >= bufferTarget ? "positive" : "negative"],
    ["Total ahorro 48m", money(sumRows(rows, (row) => row.saving), true), "positive"],
    ["Decisiones cargadas 48m", money(calc.detected.decisionImpact48.netDecisionImpact, true), calc.detected.decisionImpact48.netDecisionImpact <= 0 ? "positive" : "negative"],
  ]
    .map(([label, value, klass]) => `<div class="expense-summary-card"><span>${label}</span><strong class="${klass}">${value}</strong></div>`)
    .join("");
  renderSavingsPeriodAdvice(rows, calc);

  const tableRows = rows.map((row) => {
    const coverage = firstOutflow ? row.savings / firstOutflow : 0;
    const advice = savingsMonthlyAdvice(row, calc);
    const deviation = row.saving - advice.advised;
    const status = coverage >= Number(calc.values.emergencyBufferMonths || 6) ? "good" : coverage >= Number(calc.values.emergencyBufferMonths || 6) * 0.7 ? "warn" : "danger";
    return `<tr>
      <td>${escapeHtml(row.month)}</td>
      <td>${money(row.netBeforeSaving, true)}</td>
      <td>${money(row.saving, true)}</td>
      <td>${money(advice.advised, true)}</td>
      <td class="${deviation < 0 ? "negative" : "positive"}">${money(deviation, true)}</td>
      <td>${money(row.savings, true)}</td>
      <td>${coverage.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
      <td>${statusDot(status)}</td>
      <td>${money(advice.amortization, true)}</td>
      <td>${escapeHtml(advice.note)}</td>
    </tr>`;
  });
  qs("savingsTable").innerHTML = `<thead><tr>
    <th>Mes</th><th>Margen antes de ahorrar</th><th>Ahorro corriente</th><th>Ahorro aconsejable</th><th>Desvío</th><th>Colchón fin</th><th>Meses cobertura</th><th>Estado</th><th>Amortización extra</th><th>Lectura</th>
  </tr></thead><tbody>${tableRows.join("")}</tbody>`;

  const formulaRows = [
    ["Ingresos próximos 12m", "Suma mensual real/proyectada / 12", `Incluye extras en su mes: abril ${money(calc.values.extraApril, true)}, diciembre ${money(calc.values.extraDecember, true)}`, money(calc.monthlyIncomeTotal, true), calc.values.extraApril || calc.values.extraDecember ? "OK: extras no prorrateadas en el flujo." : "Revisar si falta alguna extra prevista."],
    [
      "Gasto operativo próximo 12m",
      "Fijos operativos + variable tarjeta",
      `Fijos ${money(calc.values.otherFixedNonDebt, true)} + tarjeta variable ${money(calc.values.variableSpendTarget, true)}; excluye MASTER BASICA, coche, deuda y proyectos.`,
      money(calc.operationalMonthlyTotal, true),
      calc.values.variableSpendTarget > 0 ? "OK: la liquidez descuenta un colchón de gasto variable real." : "Revisar: no hay gasto variable de tarjeta detectado.",
    ],
    ["Deuda reunificada actual", "Líneas de refinanciación/reunificación detectadas", `Modelo 12m: ${money(calc.detected.reunifiedAverage, true)}; cartera actual: ${money(currentDebtPaymentBreakdown().unified, true)}/mes`, money(calc.values.unifiedCreditPayment, true), calc.values.unifiedCreditPayment ? "OK: incluida en la deuda mensual del flujo." : "Revisar: no se detecta reunificación futura."],
    ["Deuda + coche próximo 12m", "Coche + financiaciones del modelo / 12", calc.detected.bmwMonthsRemaining ? `BMW detectado hasta ${calc.detected.bmwEndLabel}; cuota media positiva ${money(calc.values.bmwPayment, true)}.` : "Sin BMW futuro detectado.", money(calc.debtServiceMonthlyTotal, true), calc.debtToIncomeRatio <= 0.32 ? "OK frente al umbral <=32%." : "Revisar deuda: supera el umbral aconsejable."],
    ["Proyectos cargados", "Impactos de proyectos / 12", `${calc.detected.decisionImpact12.projectCount} ${calc.detected.decisionImpact12.projectCount === 1 ? "proyecto" : "proyectos"}: ${money(calc.detected.decisionImpact12.projectCost, true)}`, money(calc.detected.decisionImpact12.projectCost / Math.max(1, calc.rows.length), true), calc.detected.decisionImpact12.projectCost ? "OK: proyecto incluido en caja y ahorro." : "Sin proyectos en el periodo."],
    ["Amortizaciones/liquidaciones cargadas", "Coste de liquidación menos alivio posterior", `${calc.detected.decisionImpact12.debtDecisionCount} ${calc.detected.decisionImpact12.debtDecisionCount === 1 ? "decisión" : "decisiones"}: coste ${money(calc.detected.decisionImpact12.debtAmortization, true)}; alivio ${money(calc.detected.decisionImpact12.debtRelief, true)}`, money(calc.detected.decisionImpact12.netDecisionImpact / Math.max(1, calc.rows.length), true), calc.detected.decisionImpact12.debtDecisionCount ? "OK: amortizaciones y alivios incluidos." : "Sin amortizaciones simuladas en el periodo."],
    ["Margen medio antes de ahorrar", "Ingresos - gasto operativo - deuda - proyectos", `${money(calc.monthlyIncomeTotal, true)} - ${money(calc.totalSpendTarget, true)}`, money(calc.monthlySavingPotential, true), calc.monthlySavingPotential > 0 ? "OK: hay margen positivo." : "Revisar: no hay margen para ahorrar."],
    ["Colchón objetivo", "Gasto esencial medio * meses objetivo", `${money(calc.operationalMonthlyTotal + calc.debtServiceMonthlyTotal, true)} * ${calc.values.emergencyBufferMonths}`, money(calc.emergencyFundTarget, true), "Ajustable según tolerancia de riesgo."],
    ["Gap de colchón", "Colchón objetivo - colchón actual", `${money(calc.emergencyFundTarget, true)} - ${money(calc.currentCushionAmount, true)}`, money(calc.emergencyFundGap, true), calc.emergencyFundGap > 0 ? "Priorizar colchón antes de amortizar agresivamente." : "Colchón cubierto; se puede priorizar amortización/inversión."],
    ["Ahorro aconsejable", "Máximo entre gap repartido y 55% del margen, limitado por caja", `Gap / ${calc.buildMonths} meses y margen ${money(calc.monthlySavingPotential, true)}`, money(calc.recommendedSaving, true), calc.recommendedSaving <= calc.monthlySavingPotential ? "OK: compatible con flujo actual." : "Revisar: supera el margen disponible."],
    ["Amortización extra orientativa", "% de extras destinado a amortizar", `${money(calc.extraTotal, true)} * ${calc.values.extraToAmortizationPct.toFixed(1)}% / 12`, money(calc.suggestedAmortization, true), calc.suggestedAmortization ? "Aplicar en meses de extra o al liquidar deuda concreta." : "Sin extras detectadas en próximos 12 meses."],
  ];
  qs("savingsCalculationTable").innerHTML = `<thead><tr><th>Cálculo</th><th>Criterio</th><th>Dato real usado</th><th>Resultado</th><th>Revisión</th></tr></thead><tbody>${formulaRows
    .map(([name, formula, values, result, review]) => `<tr><td>${escapeHtml(name)}</td><td>${escapeHtml(formula)}</td><td>${escapeHtml(values)}</td><td><strong>${escapeHtml(result)}</strong></td><td>${escapeHtml(review)}</td></tr>`)
    .join("")}</tbody>`;
}
