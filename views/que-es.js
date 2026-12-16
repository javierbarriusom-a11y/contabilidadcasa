// N31 · «¿Qué es esto?» (D-N74 C2, 4/12/2026): una línea en castellano llano para cada término de Hoy y de Plan › Previsión que
// quien solo consulta no tiene por qué conocer. El término lleva un subrayado de puntos; al tocarlo, la definición aparece debajo y se
// vuelve a esconder con otro toque. Sin hojas, sin titulares (XGO-01) y sin el «en vuestro caso» de la propuesta de N31: una cifra mal
// puesta en una definición es peor que ninguna, y C2 solo pide la línea. Cada definición sale del código que calcula esa cifra (citado
// al lado): si el cálculo cambia, cambia aquí. Se mide como una función más (medidor «que-es»): si en dos cierres no se toca, se retira.
(function attachQueEs(root) {
  "use strict";

  // Valor inicial del suelo: canonical-home-margin.js (DEFAULT_LIQUIDITY_FLOOR, decisión del hogar del 1/10/2026).
  const SUELO_INICIAL = "1.500 €";

  const TERMINOS = Object.freeze({
    // canonical-home-margin.js: «Disponible para gastar» = la menor de (saldo total − suelo) y (liquidez prevista a fin de mes − suelo).
    disponible: "Lo que podéis gastar sin bajar del suelo, ni hoy ni a fin de mes según el plan: la menor de las dos cifras, con todas vuestras cuentas sumadas.",
    // canonical-home-margin.js (liquidityFloor) y la Previsión, que mide el punto más bajo contra él.
    suelo: `El mínimo de dinero, sumando todas vuestras cuentas, por debajo del cual no queréis bajar. Si no lo habéis fijado, la app usa ${SUELO_INICIAL}. No es la reserva protegida.`,
    // canonical-decisions.js transferForMonth y canonical-savings-agent.js nextMonthReserve: reserva protegida = reserva operativa (app.js
    // agentCaixaFloor(); 2.500 € si no se ha fijado) + pagos previstos del mes siguiente (salvo traspaso «solo hasta el suelo»). hoy-v2.js
    // (T25: se compara con toda la liquidez). No cambia «Disponible».
    reserva: "Lo que debe quedar en la cuenta corriente: la reserva operativa de Ajustes más, normalmente, los pagos del mes siguiente. Se compara con toda la liquidez y no cambia lo disponible (que mide el suelo).",
    // prevision-v2.js previsionV2LibreHtml (XPR-08, D-N9 b): lo que queda sobre el suelo menos lo que el plan aún no descuenta.
    libre: "Lo que queda sobre el suelo en el punto más bajo, después de restar lo que ya deberíais ir apartando para pagos grandes que vienen y el plan aún no cuenta.",
    // canonical-forecast-contract.js cushionMonthsOverReserve (N118, 10/12/2026): (liquidez − reserva protegida) ÷ (gasto corriente + cuotas de deuda), media de los 12 primeros meses.
    // Una sola medida: Hoy (savingsCushionToday, app.js), Previsión, Análisis, Escenarios y los avisos usan la misma.
    colchon: "Cuántos meses de lo que pagáis al mes (gasto y cuotas de deuda) cubre el dinero que queda por encima de la reserva protegida. Es la misma medida en toda la app; el objetivo, en Ajustes.",
    // Plan › Partidas: cada línea del plan; los movimientos del banco se asignan a una para comparar lo previsto con lo real.
    partida: "Cada línea de vuestro plan (Vivienda, Supermercado, Ocio…). Cada movimiento del banco se asigna a una partida, y así se compara lo previsto con lo real.",
  });

  // El término, como botón dentro de la frase. `texto` es lo que se lee (ya escapado por quien llama si viene de fuera).
  function boton(id, texto) {
    if (!TERMINOS[id]) return texto;
    return `<button type="button" class="que-es" data-que-es="${id}" aria-expanded="false">${texto}</button>`;
  }

  // En un texto ya escapado que viene de un motor (los títulos de «Decidir esta semana»): la primera vez que sale la palabra, entera y
  // sin distinguir mayúsculas, pasa a ser el término. Si no sale, el texto queda igual.
  function marcar(html, id, palabra) {
    if (!TERMINOS[id] || !palabra) return html;
    const re = new RegExp(`(^|[^\\p{L}])(${palabra})(?![\\p{L}])`, "iu");
    return String(html).replace(re, (_, antes, encontrada) => `${antes}${boton(id, encontrada)}`);
  }

  const api = { TERMINOS, SUELO_INICIAL, boton, marcar };
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceQueEs = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// Las vistas lo llaman así: `${queEs("suelo", "suelo")}`. Sin este fichero cargado, el texto sale tal cual.
function queEs(id, texto) {
  return globalThis.FinanceQueEs?.boton(id, texto) ?? texto;
}

function queEsEn(html, id, palabra) {
  return globalThis.FinanceQueEs?.marcar(html, id, palabra) ?? html;
}

let queEsSiguiente = 0;

// Un solo oyente en el documento: Hoy y la Previsión se repintan con innerHTML y un oyente por botón se perdería en cada repintado.
// La definición va justo detrás del párrafo que tiene el término (o al final de su caja, si no es un párrafo).
function queEsAlternar(button) {
  const abierta = button.getAttribute("aria-controls");
  const existente = abierta ? document.getElementById(abierta) : null;
  if (existente) {
    existente.remove();
    button.setAttribute("aria-expanded", "false");
    button.removeAttribute("aria-controls");
    return;
  }
  const texto = button.dataset.queEs === "disponible" && button.closest("[data-hasta-cobro]")
    ? "Es el menor margen previsto sobre el suelo desde hoy hasta justo antes del próximo cobro, incluidos los pagos del mes siguiente que lleguen antes."
    : globalThis.FinanceQueEs?.TERMINOS[button.dataset.queEs];
  if (!texto) return;
  queEsSiguiente += 1;
  const def = document.createElement("p");
  def.className = "que-es-def";
  def.id = `queEsDef${queEsSiguiente}`;
  def.textContent = texto;
  const caja = button.closest("p, li, div");
  if (caja?.tagName === "P") caja.insertAdjacentElement("afterend", def);
  else (caja || button.parentElement).appendChild(def);
  button.setAttribute("aria-controls", def.id);
  button.setAttribute("aria-expanded", "true");
  globalThis.FinanceMedidor?.anotar?.("que-es", "accion");
}

function setupQueEs() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest?.("[data-que-es]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation(); // en captura: dentro de una tarjeta que navega al tocarla, explicar no es navegar
    queEsAlternar(button);
  }, true);
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupQueEs);
  else setupQueEs();
}
