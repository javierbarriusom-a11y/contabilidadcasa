const { VERSION_APP_RE } = require("./helpers/version-app.cjs");
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { codigoApp } = require("./helpers/codigo-app.cjs");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const app = codigoApp("views/deuda.js");
const html = read("index.html");
const css = read("design-tokens.css");
const experience = read("e17-experience.js");
const worker = read("service-worker.js");

// D-1 · pestañas Ruta / Comparar / Contratos. Ruta y Comparar ya eran pantallas completas del
// epic V3 (reconciliado el 15 de agosto con el backlog de nueve pantallas, que las daba por
// "Pendiente" sin conocerlas); se enlazan visualmente como pestañas sin fusionar su DOM. Contratos
// (D-2) es la única construida desde cero: la primera puerta de escritura real de DEBT_PORTFOLIO.

function extractFunction(name) {
  const start = app.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `No existe la función ${name} en app.js`);
  let parenDepth = 0;
  let bodyStart = -1;
  for (let index = app.indexOf("(", start); index < app.length; index += 1) {
    if (app[index] === "(") parenDepth += 1;
    else if (app[index] === ")") {
      parenDepth -= 1;
      if (parenDepth === 0) {
        bodyStart = app.indexOf("{", index);
        break;
      }
    }
  }
  assert.ok(bodyStart >= 0, `No se encontró el cuerpo de ${name}`);
  let depth = 0;
  for (let index = bodyStart; index < app.length; index += 1) {
    if (app[index] === "{") depth += 1;
    else if (app[index] === "}") {
      depth -= 1;
      if (depth === 0) return app.slice(start, index + 1);
    }
  }
  throw new Error(`La función ${name} no cierra sus llaves`);
}

function extractConst(name) {
  const start = app.indexOf(`const ${name} =`);
  assert.ok(start >= 0, `No existe la constante ${name} en app.js`);
  const end = app.indexOf(";\n", start);
  assert.ok(end >= 0, `No se encontró el final de ${name}`);
  return app.slice(start, end + 1);
}

function sandboxWith(names, extra = {}) {
  const context = { ...extra };
  vm.createContext(context);
  vm.runInContext(names.map((name) => extractFunction(name)).join("\n"), context);
  return context;
}

// --- D-1: barra de pestañas de pantalla ------------------------------------------------------

function sandboxTabs() {
  const context = { escapeHtml: (value) => String(value ?? "") };
  vm.createContext(context);
  vm.runInContext(
    [extractConst("DEUDA_SCREEN_TABS"), extractConst("DEUDA_OFERTAS_TABS"), extractConst("DEUDA_SCREEN_TAB_NAV_IDS"), extractConst("DEUDA_OFERTAS_NAV_IDS"),
      extractFunction("deudaScreenTabOf"), extractFunction("deudaScreenTabsHtml"), extractFunction("deudaOfertasTabsHtml")].join("\n"),
    context
  );
  return context;
}

test("D-N28 · tres pestañas, Plan, Contratos y Ofertas, y dentro de Ofertas, Comparar, Préstamo y Simulador visual", () => {
  const ids = [...extractConst("DEUDA_SCREEN_TABS").matchAll(/\{ id: "([\w-]+)", label: "([^"]+)"/g)].map((match) => `${match[1]}=${match[2]}`);
  assert.deepEqual(ids, ["deuda-ruta=Plan", "deuda-contratos=Contratos", "deuda-comparar=Ofertas"]);
  const ofertas = [...extractConst("DEUDA_OFERTAS_TABS").matchAll(/id: "([\w-]+)"/g)].map((match) => match[1]);
  assert.deepEqual(ofertas, ["deuda-comparar", "deuda-prestamo", "deuda-simulador"]);
});

test("D-1/OPT-4/D-N28 · la pestaña activa lleva is-active y aria-current; en una pantalla de Ofertas, «Ofertas» es la activa", () => {
  // OPT-4 (axe: aria-allowed-attr): son enlaces a rutas distintas, no pestañas ARIA; aria-current, como el menú lateral.
  const { deudaScreenTabsHtml } = sandboxTabs();
  const plan = deudaScreenTabsHtml("deuda-ruta");
  assert.match(plan, /class="e19-registrar-tab is-active" href="#deuda-ruta" aria-current="page"><span class="e19-registrar-tab-step" aria-hidden="true">1<\/span>Plan/);
  assert.match(plan, /class="e19-registrar-tab" href="#deuda-contratos"><span class="e19-registrar-tab-step" aria-hidden="true">2<\/span>Contratos/);
  assert.match(plan, /class="e19-registrar-tab" href="#deuda-comparar"><span class="e19-registrar-tab-step" aria-hidden="true">3<\/span>Ofertas/);
  const prestamo = deudaScreenTabsHtml("deuda-prestamo");
  assert.match(prestamo, /class="e19-registrar-tab is-active" href="#deuda-comparar" aria-current="true">/);
  assert.match(prestamo, /class="e19-registrar-tab is-done" href="#deuda-ruta">/);
  assert.match(prestamo, /class="e19-registrar-tab is-done" href="#deuda-contratos">/);
  assert.doesNotMatch(prestamo, /aria-selected/);
  assert.match(deudaScreenTabsHtml("deuda-comparar"), /href="#deuda-comparar" aria-current="page">/);
});

test("D-N28 · la segunda fila de Ofertas marca su pantalla, sin número, y solo se pinta en las tres de Ofertas", () => {
  const context = sandboxTabs();
  const html = context.deudaOfertasTabsHtml("deuda-simulador");
  assert.match(html, /class="deuda-ofertas-tab is-active" href="#deuda-simulador" aria-current="page">Simulador visual/);
  assert.match(html, /class="deuda-ofertas-tab" href="#deuda-comparar">Comparar/);
  assert.doesNotMatch(html, /tab-step/);
  const navIds = vm.runInContext("DEUDA_OFERTAS_NAV_IDS", context);
  assert.deepEqual(Object.keys(navIds), ["deuda-comparar", "deuda-prestamo", "deuda-simulador"]);
  for (const id of Object.values(navIds)) assert.match(html2(), new RegExp(`<nav class="deuda-ofertas-tabs" id="${id}" aria-label="Ofertas"></nav>`));
});

function html2() {
  return fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
}

function sandboxFlowNav() {
  const context = { escapeHtml: (value) => String(value ?? "") };
  vm.createContext(context);
  vm.runInContext(
    [extractConst("DEUDA_OFERTAS_TABS"), extractConst("DEUDA_FLOW"), extractFunction("deudaFlowNavHtml")].join("\n"),
    context
  );
  return context;
}

test("D10/D-N28 · el recorrido es Plan, Contratos y Ofertas (Comparar, Préstamo, Simulador visual); sin «Anterior» al empezar ni «Siguiente» al acabar", () => {
  const { deudaFlowNavHtml } = sandboxFlowNav();
  const first = deudaFlowNavHtml("deuda-ruta");
  assert.doesNotMatch(first, /← /);
  assert.match(first, /href="#deuda-contratos">Contratos →/);
  const contratos = deudaFlowNavHtml("deuda-contratos");
  assert.match(contratos, /href="#deuda-ruta">← Plan/);
  assert.match(contratos, /href="#deuda-comparar">Ofertas: Comparar →/);
  const middle = deudaFlowNavHtml("deuda-prestamo");
  assert.match(middle, /href="#deuda-comparar">← Ofertas: Comparar/);
  assert.match(middle, /href="#deuda-simulador">Ofertas: Simulador visual →/);
  const last = deudaFlowNavHtml("deuda-simulador");
  assert.match(last, /href="#deuda-prestamo">← Ofertas: Préstamo/);
  assert.doesNotMatch(last, / →</);
});

test("D10 · renderDeudaFlowNav escribe en el nav correcto según la pantalla activa", () => {
  const written = {};
  const context = sandboxWith(["deudaFlowNavHtml", "renderDeudaFlowNav"], {
    escapeHtml: (value) => String(value ?? ""),
    DEUDA_FLOW: [
      { id: "deuda-ruta", label: "Plan" },
      { id: "deuda-contratos", label: "Contratos" },
      { id: "deuda-comparar", label: "Ofertas: Comparar" },
    ],
    DEUDA_FLOW_NAV_IDS: { "deuda-ruta": "deudaRutaFlowNav", "deuda-contratos": "deudaContratosFlowNav", "deuda-comparar": "deudaCompararFlowNav" },
    qs: (id) => ({ set innerHTML(value) { written[id] = value; } }),
  });
  context.renderDeudaFlowNav("deuda-contratos");
  assert.match(written.deudaContratosFlowNav, /← Plan/);
  assert.match(written.deudaContratosFlowNav, /Ofertas: Comparar →/);
});

test("D10 · el CSS del indicador de progreso y de la navegación de flujo existe", () => {
  assert.match(css, /\.e19-registrar-tab-step/);
  assert.match(css, /\.e19-registrar-tab\.is-done/);
  assert.match(css, /\.deuda-flow-nav/);
});

test("D10 · las 5 funciones de render de Deuda llaman a renderDeudaFlowNav junto a renderDeudaScreenTabs", () => {
  ["deuda-ruta", "deuda-comparar", "deuda-prestamo", "deuda-contratos", "deuda-simulador"].forEach((id) => {
    assert.match(app, new RegExp(`renderDeudaScreenTabs\\("${id}"\\);\\s*\\n\\s*renderDeudaFlowNav\\("${id}"\\);`));
  });
});

test("D-1 · cada pestalla enlaza con hash real, no con un manejador de clic exclusivo", () => {
  const html2 = extractFunction("deudaScreenTabsHtml");
  assert.match(html2, /href="#\$\{tab\.id\}"/);
});

test("D-1 · renderDeudaScreenTabs escribe en el nav correcto según la pantalla activa", () => {
  const written = {};
  const context = sandboxWith(["deudaScreenTabOf", "deudaScreenTabsHtml", "deudaOfertasTabsHtml", "renderDeudaScreenTabs"], {
    escapeHtml: (value) => String(value ?? ""),
    DEUDA_SCREEN_TABS: [
      { id: "deuda-ruta", label: "Plan" },
      { id: "deuda-contratos", label: "Contratos" },
      { id: "deuda-comparar", label: "Ofertas", screens: ["deuda-comparar", "deuda-prestamo"] },
    ],
    DEUDA_OFERTAS_TABS: [{ id: "deuda-comparar", label: "Comparar" }, { id: "deuda-prestamo", label: "Préstamo" }],
    DEUDA_SCREEN_TAB_NAV_IDS: {
      "deuda-ruta": "deudaRutaScreenTabs",
      "deuda-comparar": "deudaCompararScreenTabs",
      "deuda-prestamo": "deudaPrestamoScreenTabs",
      "deuda-contratos": "deudaContratosScreenTabs",
    },
    DEUDA_OFERTAS_NAV_IDS: { "deuda-comparar": "deudaCompararOfertasTabs", "deuda-prestamo": "deudaPrestamoOfertasTabs" },
    qs: (id) => ({
      set innerHTML(value) {
        written[id] = value;
      },
    }),
  });
  context.renderDeudaScreenTabs("deuda-contratos");
  assert.ok(written.deudaContratosScreenTabs.includes("is-active"));
  assert.ok(!written.deudaRutaScreenTabs);
  assert.ok(!Object.keys(written).some((id) => id.endsWith("OfertasTabs")), "Contratos no lleva la fila de Ofertas");
  context.renderDeudaScreenTabs("deuda-prestamo");
  assert.match(written.deudaPrestamoOfertasTabs, /is-active" href="#deuda-prestamo"/);
});

test("D-1 · las tres secciones llevan su propio contenedor de pestañas en el HTML", () => {
  assert.match(html, /id="deudaRutaScreenTabs"/);
  assert.match(html, /id="deudaCompararScreenTabs"/);
  assert.match(html, /id="deudaContratosScreenTabs"/);
});

test("D-1 · Ruta y Comparar renderizan sus pestañas al pintarse, sin tocar su DOM previo", () => {
  const ruta = extractFunction("renderDeudaRuta");
  assert.match(ruta, /renderDeudaScreenTabs\("deuda-ruta"\)/);
  const comparar = extractFunction("renderDeudaComparar");
  assert.match(comparar, /renderDeudaScreenTabs\("deuda-comparar"\)/);
});

test("D-1 · el enlace principal «Deuda» sigue apuntando a #deuda-ruta, sin regresión", () => {
  assert.match(html, /<a href="#deuda-ruta" class="nav-primary-link">/);
});

test("D-1 · #deuda-contratos tiene entrada en el menú avanzado y en el lanzador", () => {
  assert.match(html, /<a href="#deuda-contratos" data-e17-group="analysis">Contratos de deuda<\/a>/);
  assert.match(experience, /target: "deuda-contratos", label: "Contratos de deuda", group: "analysis"/);
});

test("D-1 · renderActiveSection sabe pintar deuda-contratos", () => {
  assert.match(app, /case "deuda-contratos":\s*\n\s*renderDeudaContratos\(\);/);
});

// --- D-15: simulador visual promovido a cuarta pestaña de Deuda ------------------------------
// Antes vivía como un `<details>` de compatibilidad dentro de `#debt-roadmap` (menú avanzado,
// grupo legacy). A petición del usuario deja de estar oculto/relegado y pasa a ser una pestaña
// más de Deuda, con entrada propia en el menú avanzado y en el lanzador (grupo analysis, como el
// resto de Ruta/Comparar/Contratos). `#debt-roadmap` no se toca: conserva su formulario nativo de
// ofertas (E14b) y su propio enlace, sin relación con este cambio.

test("D-15 · #deuda-simulador tiene entrada en el menú avanzado y en el lanzador", () => {
  assert.match(html, /<a href="#deuda-simulador" data-e17-group="analysis">Simulador visual de deuda<\/a>/);
  assert.match(experience, /target: "deuda-simulador", label: "Simulador visual de deuda", group: "analysis"/);
});

test("D-15 · renderActiveSection sabe pintar deuda-simulador", () => {
  assert.match(app, /case "deuda-simulador":\s*\n\s*renderDeudaSimulador\(\);/);
});

test("D-15 · deuda-simulador lleva su propio contenedor de pestañas y el iframe promovido", () => {
  assert.match(html, /id="deudaSimuladorScreenTabs"/);
  assert.match(html, /id="deuda-simulador"[^>]*view-section|view-section[^>]*id="deuda-simulador"/);
  assert.match(html, /id="debtRoadmapFrame"/);
  assert.doesNotMatch(html, /e14b-legacy/, "el <details> de compatibilidad ya no existe: el iframe se movió a #deuda-simulador");
});

test("D-15 · renderDeudaSimulador pinta sus pestañas y reenvía el estado canónico al iframe", () => {
  const source = extractFunction("renderDeudaSimulador");
  assert.match(source, /renderDeudaScreenTabs\("deuda-simulador"\)/);
  assert.match(source, /sendDebtRoadmapState\(\)/);
});

// --- D-2: contratos como dato canónico editable -----------------------------------------------

// `const` a nivel de módulo no queda como propiedad del objeto de contexto de `vm` (solo las
// `function` de nivel superior sí) — se necesita una función-sonda que las devuelva desde dentro
// del mismo ámbito léxico para poder leerlas desde fuera.
test("D-2/D-2d · los campos editables cubren entidad, tipo, número, cifras, plazos y estado", () => {
  const context = {};
  vm.createContext(context);
  vm.runInContext(
    [
      extractConst("DEBT_CONTRACT_TEXT_FIELDS"),
      extractConst("DEBT_CONTRACT_INTEGER_FIELDS"),
      extractConst("DEBT_CONTRACT_EDITABLE_FIELDS"),
      "function __probeDebtContractFields() { return { DEBT_CONTRACT_TEXT_FIELDS, DEBT_CONTRACT_INTEGER_FIELDS, DEBT_CONTRACT_EDITABLE_FIELDS }; }",
    ].join("\n"),
    context
  );
  const fields = plain(context.__probeDebtContractFields());
  assert.deepEqual(fields.DEBT_CONTRACT_TEXT_FIELDS, ["entity", "type", "number"]);
  assert.deepEqual(fields.DEBT_CONTRACT_INTEGER_FIELDS, ["remainingInstallments"]);
  assert.deepEqual(fields.DEBT_CONTRACT_EDITABLE_FIELDS, [
    "entity",
    "type",
    "number",
    "currentPrincipal",
    "apr",
    "currentPayment",
    "remainingInstallments",
    "paymentStatus",
    // DEB5 (Oleada 3, Bloque 4): deducción fiscal declarada por contrato.
    "fiscalDeductionPct",
    // D9 (Contabilidadcasa 2.0): capital original, para la barra «pagado vs. pendiente».
    "initialPrincipal",
  ]);
});

function sandboxOverrides(overrides, customEntries = [], hiddenExampleIds = []) {
  const context = {
    DEBT_PORTFOLIO: [
      { id: "debt-1", entity: "Entidad A", currentPrincipal: 6000, currentPayment: 180, apr: 12 },
      { id: "debt-2", entity: "Entidad B", currentPrincipal: 3500, currentPayment: 140, apr: null },
    ],
    debtContractOverrides: overrides,
    debtContractCustomEntries: customEntries,
    debtContractHiddenExampleIds: hiddenExampleIds,
  };
  vm.createContext(context);
  vm.runInContext(extractFunction("debtPortfolioWithOverrides"), context);
  return context;
}

test("D-2 · sin overrides ni altas, la cartera con overrides es exactamente DEBT_PORTFOLIO", () => {
  const context = sandboxOverrides({});
  assert.deepEqual(JSON.parse(JSON.stringify(context.debtPortfolioWithOverrides())), context.DEBT_PORTFOLIO);
});

test("D-2 · un override solo cambia los campos corregidos de ese contrato, no el resto", () => {
  const context = sandboxOverrides({ "debt-1": { currentPrincipal: 5000 } });
  const [first, second] = context.debtPortfolioWithOverrides();
  assert.equal(first.currentPrincipal, 5000);
  assert.equal(first.currentPayment, 180, "la cuota no editada se queda como estaba declarada");
  assert.equal(second.currentPrincipal, 3500, "el otro contrato no se toca");
});

test("D-2d · un contrato de ejemplo oculto desaparece de la cartera, aunque siga en DEBT_PORTFOLIO", () => {
  const context = sandboxOverrides({}, [], ["debt-1"]);
  const rows = context.debtPortfolioWithOverrides();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, "debt-2");
});

// --- D-2c: dar de alta un contrato nuevo -----------------------------------------------------

test("D-2c · un contrato dado de alta se añade detrás de DEBT_PORTFOLIO, sin tocarlo", () => {
  const custom = { id: "debt-custom-1", entity: "Entidad D", currentPrincipal: 1000, currentPayment: 50, apr: null };
  const context = sandboxOverrides({}, [custom]);
  const rows = context.debtPortfolioWithOverrides();
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[2], custom);
});

test("D-2c · un override también se aplica a un contrato dado de alta, por su id", () => {
  const custom = { id: "debt-custom-1", entity: "Entidad D", currentPrincipal: 1000, currentPayment: 50, apr: null };
  const context = sandboxOverrides({ "debt-custom-1": { currentPrincipal: 800 } }, [custom]);
  const rows = context.debtPortfolioWithOverrides();
  assert.equal(rows[2].currentPrincipal, 800);
});

function sandboxCustomId(customEntries) {
  const context = {
    DEBT_PORTFOLIO: [{ id: "debt-1" }, { id: "debt-2" }, { id: "debt-3" }],
    debtContractCustomEntries: customEntries,
  };
  vm.createContext(context);
  vm.runInContext(extractFunction("nextDebtContractCustomId"), context);
  return context;
}

test("D-2c · nextDebtContractCustomId nunca choca con los ids de ejemplo ni con los ya dados de alta", () => {
  assert.equal(sandboxCustomId([]).nextDebtContractCustomId(), "debt-custom-1");
  assert.equal(
    sandboxCustomId([{ id: "debt-custom-1" }]).nextDebtContractCustomId(),
    "debt-custom-2"
  );
});

function sandboxAddParse() {
  const context = { round2: (value) => Math.round(Number(value) * 100) / 100 };
  vm.createContext(context);
  vm.runInContext(
    [extractConst("DEBT_CONTRACT_ADD_STATUSES"), extractFunction("deudaContratosAddFormParse")].join("\n"),
    context
  );
  return context;
}

test("D-2c · el alta exige entidad", () => {
  const { deudaContratosAddFormParse } = sandboxAddParse();
  const result = deudaContratosAddFormParse({ entity: "  ", principal: "100" });
  assert.ok(result.error);
});

test("D-2c · el alta exige un capital pendiente numérico y no negativo", () => {
  const { deudaContratosAddFormParse } = sandboxAddParse();
  assert.ok(deudaContratosAddFormParse({ entity: "Banco X", principal: "" }).error);
  assert.ok(deudaContratosAddFormParse({ entity: "Banco X", principal: "-5" }).error);
  assert.ok(deudaContratosAddFormParse({ entity: "Banco X", principal: "abc" }).error);
});

test("D-2c · TAE fuera de 0-60 no se acepta, pero en blanco se guarda como sin dato", () => {
  const { deudaContratosAddFormParse } = sandboxAddParse();
  assert.ok(deudaContratosAddFormParse({ entity: "Banco X", principal: "100", apr: "61" }).error);
  const { entry } = deudaContratosAddFormParse({ entity: "Banco X", principal: "100", apr: "" });
  assert.equal(entry.apr, null);
});

test("D-2c · «Liquidada» fuerza el capital pendiente a 0 aunque se escriba otro importe", () => {
  const { deudaContratosAddFormParse } = sandboxAddParse();
  const { entry } = deudaContratosAddFormParse({ entity: "Banco X", principal: "900", status: "settled" });
  assert.equal(entry.currentPrincipal, 0);
  assert.equal(entry.initialPrincipal, 900, "el capital original declarado no se pierde");
  assert.equal(entry.paymentStatus, "settled");
});

test("D-2c · «Reunificada» marca reunified sin tocar el capital", () => {
  const { deudaContratosAddFormParse } = sandboxAddParse();
  const { entry } = deudaContratosAddFormParse({ entity: "Banco X", principal: "900", status: "reunified" });
  assert.equal(entry.reunified, true);
  assert.equal(entry.currentPrincipal, 900);
});

test("D-2c · el alta válida marca custom:true, para poder borrarla luego", () => {
  const { deudaContratosAddFormParse } = sandboxAddParse();
  const { entry } = deudaContratosAddFormParse({ entity: "Banco X", principal: "100" });
  assert.equal(entry.custom, true);
});

function sandboxAddSubmit(customEntries) {
  let saved = null;
  let rendered = 0;
  const values = {
    entity: "Banco X",
    type: "Crédito",
    number: "",
    principal: "100",
    apr: "",
    payment: "0",
    status: "active",
    installments: "",
  };
  const context = {
    round2: (value) => Math.round(Number(value) * 100) / 100,
    debtContractCustomEntries: customEntries,
    nextDebtContractCustomId: () => "debt-custom-9",
    deudaContratosAddFormValues: () => values,
    saveDebtContractCustomEntries: () => {
      saved = context.debtContractCustomEntries;
    },
    renderDeudaContratos: () => {
      rendered += 1;
    },
    qs: () => ({ reset() {}, set textContent(_value) {}, set hidden(_value) {} }),
  };
  vm.createContext(context);
  vm.runInContext(
    [extractConst("DEBT_CONTRACT_ADD_STATUSES"), extractFunction("deudaContratosAddFormParse"), extractFunction("handleDeudaContratosAddSubmit")].join("\n"),
    context
  );
  return { context, getSaved: () => saved, getRenderCount: () => rendered };
}

test("D-2c · un alta válida se añade a debtContractCustomEntries, se guarda y repinta", () => {
  const { context, getSaved, getRenderCount } = sandboxAddSubmit([]);
  context.handleDeudaContratosAddSubmit({ preventDefault: () => {} });
  assert.equal(context.debtContractCustomEntries.length, 1);
  assert.equal(context.debtContractCustomEntries[0].id, "debt-custom-9");
  assert.deepEqual(getSaved(), context.debtContractCustomEntries);
  assert.equal(getRenderCount(), 1);
});

// D-2d · handleDeudaContratosRemove sustituye a handleDeudaContratosRemoveCustom: ahora también
// sabe borrar un contrato de ejemplo (ocultándolo, ver debtPortfolioWithOverrides). WP-37 (NXP-04): ya no
// pide confirmación (era reversible y no tenía deshacer): lo hace al momento y avisa con «Deshacer», que
// el sandbox recoge en `toast` para poder pulsarlo.
function sandboxRemove(customEntries, overrides, { debtPortfolio = [], hiddenExampleIds = [] } = {}) {
  let savedEntries = null;
  let savedOverrides = null;
  let savedHiddenIds = null;
  let rendered = 0;
  let toast = null;
  const announced = [];
  const context = {
    DEBT_PORTFOLIO: debtPortfolio,
    debtContractCustomEntries: customEntries,
    debtContractOverrides: overrides,
    debtContractHiddenExampleIds: hiddenExampleIds,
    debtContractSourceRows: () => [...debtPortfolio, ...customEntries].map((row) => ({ ...row, ...(overrides[row.id] || {}) })),
    saveDebtContractCustomEntries: () => {
      savedEntries = context.debtContractCustomEntries;
    },
    saveDebtContractOverrides: () => {
      savedOverrides = context.debtContractOverrides;
    },
    saveDebtContractHiddenExampleIds: () => {
      savedHiddenIds = context.debtContractHiddenExampleIds;
    },
    renderDeudaContratos: () => {
      rendered += 1;
    },
    showUndoToast: (message, onUndo) => {
      toast = { message, onUndo };
    },
    announceStatus: (message) => announced.push(message),
    window: {
      confirm: () => {
        throw new Error("quitar un contrato ya no pide confirmación: avisa con «Deshacer»");
      },
    },
  };
  vm.createContext(context);
  vm.runInContext(extractFunction("handleDeudaContratosRemove"), context);
  return {
    context,
    getSavedEntries: () => savedEntries,
    getSavedOverrides: () => savedOverrides,
    getSavedHiddenIds: () => savedHiddenIds,
    getRenderCount: () => rendered,
    getToast: () => toast,
    getAnnounced: () => announced,
  };
}

test("D-2c/D-2d · eliminar un contrato dado de alta lo quita de la lista y de sus overrides, y avisa con «Deshacer»", () => {
  const custom = [{ id: "debt-custom-1", entity: "Entidad D" }];
  const overrides = { "debt-custom-1": { currentPrincipal: 500 } };
  const { context, getSavedEntries, getSavedOverrides, getRenderCount, getToast } = sandboxRemove(custom, overrides);
  context.handleDeudaContratosRemove("debt-custom-1");
  assert.match(getToast().message, /Entidad D/);
  assert.deepEqual(plain(context.debtContractCustomEntries), []);
  assert.deepEqual(plain(context.debtContractOverrides), {});
  assert.deepEqual(plain(getSavedEntries()), []);
  assert.deepEqual(plain(getSavedOverrides()), {});
  assert.equal(getRenderCount(), 1);
});

test("WP-37 · deshacer devuelve el contrato dado de alta y sus overrides tal como estaban", () => {
  const custom = [{ id: "debt-custom-1", entity: "Entidad D" }, { id: "debt-custom-2", entity: "Entidad E" }];
  const overrides = { "debt-custom-1": { currentPrincipal: 500 } };
  const { context, getSavedEntries, getSavedOverrides, getRenderCount, getToast, getAnnounced } = sandboxRemove(custom, overrides);
  context.handleDeudaContratosRemove("debt-custom-1");
  assert.equal(context.debtContractCustomEntries.length, 1);
  getToast().onUndo();
  assert.deepEqual(plain(context.debtContractCustomEntries), plain(custom));
  assert.deepEqual(plain(context.debtContractOverrides), { "debt-custom-1": { currentPrincipal: 500 } });
  assert.deepEqual(plain(getSavedEntries()), plain(custom), "lo recuperado también se guarda");
  assert.deepEqual(plain(getSavedOverrides()), { "debt-custom-1": { currentPrincipal: 500 } });
  assert.equal(getRenderCount(), 2);
  assert.match(getAnnounced().join(" "), /recuperado/);
});

test("D-2c · eliminar un id que no existe no hace nada", () => {
  const { context, getRenderCount } = sandboxRemove([{ id: "debt-custom-1" }], {});
  context.handleDeudaContratosRemove("debt-custom-does-not-exist");
  assert.equal(context.debtContractCustomEntries.length, 1);
  assert.equal(getRenderCount(), 0);
});

test("D-2d · eliminar un contrato de ejemplo lo oculta en vez de tocar DEBT_PORTFOLIO, y deshacer lo vuelve a mostrar", () => {
  const portfolio = [{ id: "debt-1", entity: "Entidad A" }];
  const { context, getSavedHiddenIds, getRenderCount, getToast } = sandboxRemove([], {}, { debtPortfolio: portfolio });
  context.handleDeudaContratosRemove("debt-1");
  assert.deepEqual(plain(context.debtContractHiddenExampleIds), ["debt-1"]);
  assert.deepEqual(plain(getSavedHiddenIds()), ["debt-1"]);
  assert.deepEqual(context.DEBT_PORTFOLIO, portfolio, "DEBT_PORTFOLIO no se muta nunca");
  assert.equal(getRenderCount(), 1);
  getToast().onUndo();
  assert.deepEqual(plain(context.debtContractHiddenExampleIds), []);
  assert.deepEqual(plain(getSavedHiddenIds()), []);
});

test("D-2d · un contrato de ejemplo ya oculto no se puede volver a eliminar", () => {
  const portfolio = [{ id: "debt-1", entity: "Entidad A" }];
  const { context, getRenderCount } = sandboxRemove([], {}, { debtPortfolio: portfolio, hiddenExampleIds: ["debt-1"] });
  context.handleDeudaContratosRemove("debt-1");
  assert.equal(getRenderCount(), 0);
});

test("D-2 · debtContractBundle pasa por debtPortfolioWithOverrides antes de normalizar", () => {
  const bundle = extractFunction("debtContractBundle");
  assert.match(bundle, /DebtContracts\.normalizeContracts\(debtPortfolioWithOverrides\(\)/);
});

// --- D-2: validación de la celda editada --------------------------------------------------

function sandboxParse() {
  const context = {};
  vm.createContext(context);
  vm.runInContext(
    [
      extractConst("DEBT_CONTRACT_TEXT_FIELDS"),
      extractConst("DEBT_CONTRACT_INTEGER_FIELDS"),
      extractFunction("round2"),
      extractFunction("deudaContratosParseFieldValue"),
    ].join("\n"),
    context
  );
  return context;
}

const plain = (value) => JSON.parse(JSON.stringify(value));

test("D-2 · vaciar la celda no escribe un cero: pide borrar el override", () => {
  const { deudaContratosParseFieldValue } = sandboxParse();
  assert.deepEqual(plain(deudaContratosParseFieldValue("currentPrincipal", "")), { clear: true });
  assert.deepEqual(plain(deudaContratosParseFieldValue("currentPrincipal", "   ")), { clear: true });
});

test("D-2 · un capital o cuota negativos no se aceptan", () => {
  const { deudaContratosParseFieldValue } = sandboxParse();
  assert.deepEqual(plain(deudaContratosParseFieldValue("currentPrincipal", "-10")), { invalid: true });
  assert.deepEqual(plain(deudaContratosParseFieldValue("currentPayment", "-1")), { invalid: true });
});

test("D-2 · un TAE por encima de 60% no se acepta, pero 0% sí", () => {
  const { deudaContratosParseFieldValue } = sandboxParse();
  assert.deepEqual(plain(deudaContratosParseFieldValue("apr", "61")), { invalid: true });
  assert.deepEqual(plain(deudaContratosParseFieldValue("apr", "0")), { value: 0 });
});

test("D-2 · un texto no numérico no se acepta, y la coma decimal sí", () => {
  const { deudaContratosParseFieldValue } = sandboxParse();
  assert.deepEqual(plain(deudaContratosParseFieldValue("currentPrincipal", "abc")), { invalid: true });
  assert.deepEqual(plain(deudaContratosParseFieldValue("currentPrincipal", "1234,5")), { value: 1234.5 });
});

test("D-2d · entidad, tipo y número son texto libre: vacío borra el override, cualquier texto se guarda tal cual", () => {
  const { deudaContratosParseFieldValue } = sandboxParse();
  assert.deepEqual(plain(deudaContratosParseFieldValue("entity", "  ")), { clear: true });
  assert.deepEqual(plain(deudaContratosParseFieldValue("entity", " Banco Nuevo ")), { value: "Banco Nuevo" });
  assert.deepEqual(plain(deudaContratosParseFieldValue("type", "Hipoteca")), { value: "Hipoteca" });
  assert.deepEqual(plain(deudaContratosParseFieldValue("number", "")), { clear: true });
});

test("D-2d · plazos restantes es un entero no negativo, truncado si llega con decimales", () => {
  const { deudaContratosParseFieldValue } = sandboxParse();
  assert.deepEqual(plain(deudaContratosParseFieldValue("remainingInstallments", "-1")), { invalid: true });
  assert.deepEqual(plain(deudaContratosParseFieldValue("remainingInstallments", "12,9")), { value: 12 });
  assert.deepEqual(plain(deudaContratosParseFieldValue("remainingInstallments", "")), { clear: true });
});

// --- D-2: escritura desde la celda ----------------------------------------------------------

function sandboxHandler(initialOverrides) {
  let saved = null;
  let rendered = 0;
  const context = {
    debtContractOverrides: initialOverrides,
    DEBT_CONTRACT_TEXT_FIELDS: ["entity", "type", "number"],
    DEBT_CONTRACT_INTEGER_FIELDS: ["remainingInstallments"],
    DEBT_CONTRACT_EDITABLE_FIELDS: [
      "entity",
      "type",
      "number",
      "currentPrincipal",
      "apr",
      "currentPayment",
      "remainingInstallments",
      "paymentStatus",
    ],
    DEBT_CONTRACT_ADD_STATUSES: ["active", "suspended", "reunified", "settled"],
    saveDebtContractOverrides: () => {
      saved = context.debtContractOverrides;
    },
    renderDeudaContratos: () => {
      rendered += 1;
    },
  };
  vm.createContext(context);
  vm.runInContext(
    [
      extractFunction("round2"),
      extractFunction("deudaContratosParseFieldValue"),
      extractFunction("handleDeudaContratosStatusChange"),
      extractFunction("handleDeudaContratosFieldChange"),
    ].join("\n"),
    context
  );
  return { context, getSaved: () => saved, getRenderCount: () => rendered };
}

test("D-2 · escribir un valor válido guarda el override y repinta", () => {
  const { context, getSaved, getRenderCount } = sandboxHandler({});
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "currentPrincipal" }, value: "4500" });
  assert.equal(context.debtContractOverrides["debt-1"].currentPrincipal, 4500);
  assert.deepEqual(getSaved(), context.debtContractOverrides);
  assert.equal(getRenderCount(), 1);
});

test("D-2 · un valor inválido no toca el override, pero repinta para restaurar el último válido", () => {
  const { context, getSaved, getRenderCount } = sandboxHandler({ "debt-1": { currentPrincipal: 4500 } });
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "currentPrincipal" }, value: "-5" });
  assert.deepEqual(context.debtContractOverrides, { "debt-1": { currentPrincipal: 4500 } });
  assert.equal(getSaved(), null, "no se llama a guardar con un valor inválido");
  assert.equal(getRenderCount(), 1);
});

test("D-2 · vaciar el único campo corregido de un contrato borra la entrada entera, no la deja vacía", () => {
  const { context } = sandboxHandler({ "debt-1": { currentPrincipal: 4500 } });
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "currentPrincipal" }, value: "" });
  assert.deepEqual(plain(context.debtContractOverrides), {});
});

test("D-2 · vaciar un campo cuando el contrato tiene otro corregido conserva el otro", () => {
  const { context } = sandboxHandler({ "debt-1": { currentPrincipal: 4500, apr: 9 } });
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "currentPrincipal" }, value: "" });
  assert.deepEqual(plain(context.debtContractOverrides), { "debt-1": { apr: 9 } });
});

test("D-2 · un campo que no está en la lista editable se ignora", () => {
  const { context, getRenderCount } = sandboxHandler({});
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "maturity" }, value: "2030-01" });
  assert.deepEqual(context.debtContractOverrides, {});
  assert.equal(getRenderCount(), 0);
});

test("D-2d · editar la entidad desde la fila guarda el override y repinta", () => {
  const { context, getSaved, getRenderCount } = sandboxHandler({});
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "entity" }, value: "Banco Nuevo" });
  assert.equal(context.debtContractOverrides["debt-1"].entity, "Banco Nuevo");
  assert.deepEqual(getSaved(), context.debtContractOverrides);
  assert.equal(getRenderCount(), 1);
});

test("D-2d · vaciar la entidad borra el override en vez de guardar un nombre vacío", () => {
  const { context } = sandboxHandler({ "debt-1": { entity: "Banco Nuevo" } });
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "entity" }, value: "   " });
  assert.deepEqual(plain(context.debtContractOverrides), {});
});

test("D-2d · editar los plazos restantes trunca a entero", () => {
  const { context } = sandboxHandler({});
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "remainingInstallments" }, value: "18,7" });
  assert.equal(context.debtContractOverrides["debt-1"].remainingInstallments, 18);
});

test("D-2d · cambiar el estado a «Reunificada» guarda paymentStatus y reunified a la vez", () => {
  const { context, getSaved, getRenderCount } = sandboxHandler({});
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "paymentStatus" }, value: "reunified" });
  assert.deepEqual(plain(context.debtContractOverrides["debt-1"]), { paymentStatus: "reunified", reunified: true });
  assert.deepEqual(getSaved(), context.debtContractOverrides);
  assert.equal(getRenderCount(), 1);
});

test("D-2d · cambiar el estado a «Liquidada» fuerza el capital pendiente a 0, igual que en el alta", () => {
  const { context } = sandboxHandler({ "debt-1": { currentPrincipal: 900 } });
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "paymentStatus" }, value: "settled" });
  assert.deepEqual(plain(context.debtContractOverrides["debt-1"]), { currentPrincipal: 0, paymentStatus: "settled", reunified: false });
});

test("D-2d · un estado fuera de las cuatro opciones válidas no se guarda", () => {
  const { context, getSaved, getRenderCount } = sandboxHandler({});
  context.handleDeudaContratosFieldChange({ dataset: { deudaContratoId: "debt-1", deudaContratoField: "paymentStatus" }, value: "en-mora" });
  assert.deepEqual(context.debtContractOverrides, {});
  assert.equal(getSaved(), null);
  assert.equal(getRenderCount(), 1, "repinta para restaurar el select a su último valor válido");
});

// --- D-2: pintado de la fila y de la tabla --------------------------------------------------

test("D-2/D-2d · la fila lleva los inputs de todos los campos editables, con el id y el campo del contrato", () => {
  const row = extractFunction("deudaContratosRowHtml");
  assert.match(row, /data-deuda-contrato-field="entity"/);
  assert.match(row, /data-deuda-contrato-field="type"/);
  assert.match(row, /data-deuda-contrato-field="number"/);
  assert.match(row, /data-deuda-contrato-field="initialPrincipal"/);
  assert.match(row, /data-deuda-contrato-field="currentPrincipal"/);
  assert.match(row, /data-deuda-contrato-field="apr"/);
  assert.match(row, /data-deuda-contrato-field="currentPayment"/);
  assert.match(row, /data-deuda-contrato-field="remainingInstallments"/);
  assert.match(row, /data-deuda-contrato-field="paymentStatus"/);
});

test("D-2d · el botón de eliminar aparece en cualquier fila, no solo en los contratos dados de alta", () => {
  const row = extractFunction("deudaContratosRowHtml");
  assert.doesNotMatch(row, /isCustom \? `<button/, "ya no se condiciona el botón a isCustom");
  assert.match(row, /data-deuda-contrato-remove="\$\{id\}"/);
});

test("D-2 · la insignia «Editado» solo aparece cuando el contrato tiene override", () => {
  const context = {
    escapeHtml: (value) => String(value ?? ""),
    round2: (value) => Math.round(Number(value) * 100) / 100,
    money: (value) => `${Number(value).toFixed(2)} €`,
    DEBT_CONTRACT_ADD_STATUSES: ["active", "suspended", "reunified", "settled"],
  };
  vm.createContext(context);
  vm.runInContext(
    [
      extractFunction("deudaContratosStatusBadge"),
      extractFunction("deudaContratosQualityBadge"),
      extractFunction("deudaContratosStatusOptionsHtml"),
      extractFunction("deudaContratosProgressHtml"),
      extractFunction("deudaContratoEditadoAMano"),
      extractFunction("deudaContratosAcuerdoHtml"),
      extractFunction("deudaContratosRowHtml"),
    ].join("\n"),
    context
  );
  context.debtContractOverrides = { "debt-1": { currentPrincipal: 5000 } };
  const contract = { id: "debt-1", entity: "Entidad A", type: "Crédito", number: "", currentPrincipal: 5000, currentPayment: 180, apr: 12, paymentStatus: "active", dataQuality: { missing: [], confidence: "high" } };
  assert.match(context.deudaContratosRowHtml(contract), /Editado/);
  context.debtContractOverrides = {};
  assert.doesNotMatch(context.deudaContratosRowHtml(contract), /Editado/);
});

test("D-2 · renderDeudaContratos pinta pestañas, cabecera y filas, y usa el desglose real", () => {
  const written = {};
  let notedText = "";
  const context = sandboxWith(
    ["deudaContratosStatusBadge", "deudaContratosQualityBadge", "deudaContratosStatusOptionsHtml", "deudaContratosProgressHtml", "deudaContratoEditadoAMano", "deudaContratosAcuerdoHtml", "deudaContratosRowHtml", "renderDeudaContratos"],
    {
      escapeHtml: (value) => String(value ?? ""),
      round2: (value) => Math.round(Number(value) * 100) / 100,
      money: (value) => `${Number(value).toFixed(2)} €`,
      DEBT_CONTRACT_ADD_STATUSES: ["active", "suspended", "reunified", "settled"],
      debtContractOverrides: { "debt-1": { currentPrincipal: 5000 } },
      debtContractSourceRows: () => [
        { id: "debt-1", entity: "Entidad A", type: "Crédito", number: "", currentPrincipal: 5000, currentPayment: 180, apr: 12, paymentStatus: "active", dataQuality: { missing: [], confidence: "high" } },
        { id: "debt-2", entity: "Entidad B", type: "Tarjeta", number: "", currentPrincipal: 3500, currentPayment: 140, apr: null, paymentStatus: "active", dataQuality: { missing: ["apr"], confidence: "medium" } },
      ],
      renderDeudaScreenTabs: () => {},
      // D10: renderDeudaContratos ya la llama junto a renderDeudaScreenTabs — cubierta de verdad
      // más abajo en este mismo fichero, aquí solo evita que este test reviente.
      renderDeudaFlowNav: () => {},
      // D-2b: renderDeudaContratos pinta también el pie de cuadre — stub aquí, cubierto de verdad en
      // tests/d-2b-cuadre-capital-deuda.test.cjs.
      debtCapitalCuadre: () => ({ status: "sin-cierre", current: 0, atClose: null, diff: null, monthKey: null }),
      deudaContratosCuadreHtml: () => "",
      // 15/11/2026: «Detectadas en vuestros recibos» — cubierta de verdad en tests/rec-recibos-deuda.test.cjs y en su e2e.
      deudaContratosRecibos: () => null,
      deudaContratosDetectadosHtml: () => "",
      // TRE-D5b (D-N44): la capacidad de endeudamiento, en la cabecera de Contratos — cubierta de verdad en tests/d-12-capacidad-endeudamiento.test.cjs.
      debtCapacityStatus: () => ({}),
      debtCapacityHtml: () => "<article>capacidad</article>",
      // DEB5/DEB6 (Oleada 3, Bloque 4): renderDeudaContratos ya las llama al final — cubiertas de
      // verdad en tests/deb5-deb6-prioridad-fiscal-y-consolidacion.test.cjs, aquí solo evita que
      // este test (centrado en la tabla y su cabecera) reviente por dependencias no relacionadas.
      renderDeb5FiscalPriority: () => {},
      // DEB16 (Oleada 4, Bloque 6): renderDeudaContratos ya la llama junto a DEB5 — cubierta de
      // verdad en tests/deb16-avalancha-vs-bola-de-nieve.test.cjs, aquí solo evita que este test
      // reviente.
      renderDeb16PayoffOrder: () => {},
      // DEB13 (Oleada 4, Bloque 6): renderDeudaContratos ya la llama junto a DEB5 — cubierta de
      // verdad en tests/deb13-deuda-cara-dormida.test.cjs, aquí solo evita que este test reviente.
      renderDeb13DormantExpensiveDebtAlert: () => {},
      // D5 (Contabilidadcasa 2.0): renderDeudaContratos ya la llama junto a DEB13 — cubierta de
      // verdad en tests/d5-cruce-deuda-activos.test.cjs, aquí solo evita que este test reviente.
      renderD5DebtAssetCrossing: () => {},
      // GOB16 (Oleada 4, Bloque 7): renderDeudaContratos ya la llama junto a DEB13 — cubierta de
      // verdad en tests/gob16-vigilancia-clausulas-deuda.test.cjs, aquí solo evita que este test
      // reviente.
      renderGob16ClauseWatch: () => {},
      renderDeb6DebtChecklist: () => {},
      qs: (id) => ({
        set innerHTML(value) {
          written[id] = value;
        },
        set textContent(value) {
          notedText = value;
        },
      }),
    }
  );
  context.renderDeudaContratos();
  assert.ok(written.deudaContratosTable.includes("Entidad A"));
  assert.ok(written.deudaContratosTable.includes("Entidad B"));
  assert.match(notedText, /1 de 2 contrato/);
});

// --- D-2: puerta única, persistida como el resto del estado del hogar -------------------------

test("D-2 · debtContractOverrides se carga y se guarda con el mismo patrón que movementMappings", () => {
  assert.match(app, /let debtContractOverrides = \{\};/);
  assert.match(
    app,
    /debtContractOverrides =\s*\n\s*payload\.debtContractOverrides && typeof payload\.debtContractOverrides === "object" \? payload\.debtContractOverrides : \{\};/
  );
  assert.match(app, /storageSet\(storageKey\("debtContractOverrides"\), JSON\.stringify\(debtContractOverrides\)\);/);
  assert.match(app, /debtContractOverrides: JSON\.parse\(storageGet\(storageKey\("debtContractOverrides"\), "\{\}"\)\)/);
  assert.match(app, /debtContractOverrides = \{\};\s*\n\s*debtRoadmapState = \{\};/);
});

test("D-2 · saveDebtContractOverrides persiste y encola la sincronización remota, como saveMovementMappings", () => {
  const fn = extractFunction("saveDebtContractOverrides");
  assert.match(fn, /storageSet\(storageKey\("debtContractOverrides"\)/);
  assert.match(fn, /queueRemoteSave\(\);/);
});

test("D-2 · el payload de sincronización remota incluye debtContractOverrides, con su etiqueta canónica", () => {
  assert.match(app, /rowLabelOverrides,\s*\n\s*movementMappings,\s*\n\s*movementActionTypes,\s*\n\s*debtContractOverrides,/);
  assert.match(app, /debtContractOverrides: "Contrato de deuda",/);
});

test("D-2 · el listener de la tabla delega en handleDeudaContratosFieldChange igual que Plan · Mes con handlePlanMesPlannedChange", () => {
  assert.match(
    app,
    /qs\("deudaContratosTable"\)\?\.addEventListener\("change", \(event\) => \{\s*\n\s*const input = event\.target\.closest\("\[data-deuda-contrato-id\]"\);\s*\n\s*if \(input\) handleDeudaContratosFieldChange\(input\);/
  );
});

test("D-2c · debtContractCustomEntries se carga y se guarda con el mismo patrón que debtContractOverrides", () => {
  assert.match(app, /let debtContractCustomEntries = \[\];/);
  assert.match(
    app,
    /debtContractCustomEntries = Array\.isArray\(payload\.debtContractCustomEntries\) \? payload\.debtContractCustomEntries : \[\];/
  );
  assert.match(app, /storageSet\(storageKey\("debtContractCustomEntries"\), JSON\.stringify\(debtContractCustomEntries\)\);/);
  assert.match(app, /debtContractCustomEntries: JSON\.parse\(storageGet\(storageKey\("debtContractCustomEntries"\), "\[\]"\)\)/);
  assert.match(app, /debtContractOverrides = \{\};\s*\n\s*debtRoadmapState = \{\};\s*\n\s*debtContractCustomEntries = \[\];/);
});

test("D-2c · saveDebtContractCustomEntries persiste y encola la sincronización remota, como saveDebtContractOverrides", () => {
  const fn = extractFunction("saveDebtContractCustomEntries");
  assert.match(fn, /storageSet\(storageKey\("debtContractCustomEntries"\)/);
  assert.match(fn, /queueRemoteSave\(\);/);
});

test("D-2c · el payload de sincronización remota incluye debtContractCustomEntries junto a debtContractOverrides", () => {
  assert.match(app, /debtContractOverrides,\s*\n\s*debtContractCustomEntries,/);
});

test("D-2d · debtContractHiddenExampleIds se carga y se guarda con el mismo patrón que debtContractCustomEntries", () => {
  assert.match(app, /let debtContractHiddenExampleIds = \[\];/);
  assert.match(
    app,
    /debtContractHiddenExampleIds = Array\.isArray\(payload\.debtContractHiddenExampleIds\) \? payload\.debtContractHiddenExampleIds : \[\];/
  );
  assert.match(app, /storageSet\(storageKey\("debtContractHiddenExampleIds"\), JSON\.stringify\(debtContractHiddenExampleIds\)\);/);
  assert.match(app, /debtContractHiddenExampleIds: JSON\.parse\(storageGet\(storageKey\("debtContractHiddenExampleIds"\), "\[\]"\)\)/);
  assert.match(app, /debtContractCustomEntries = \[\];\s*\n\s*debtContractHiddenExampleIds = \[\];/);
  assert.match(app, /debtContractCustomEntries,\s*\n\s*debtContractHiddenExampleIds,/);
});

test("D-2d · saveDebtContractHiddenExampleIds persiste y encola la sincronización remota, como saveDebtContractCustomEntries", () => {
  const fn = extractFunction("saveDebtContractHiddenExampleIds");
  assert.match(fn, /storageSet\(storageKey\("debtContractHiddenExampleIds"\)/);
  assert.match(fn, /queueRemoteSave\(\);/);
});

test("D-2d · la tabla delega el borrado (cualquier contrato) y el alta en sus propios manejadores", () => {
  assert.match(
    app,
    /qs\("deudaContratosTable"\)\?\.addEventListener\("click", \(event\) => \{\s*\n\s*const removeButton = event\.target\.closest\("\[data-deuda-contrato-remove\]"\);\s*\n\s*if \(removeButton\) handleDeudaContratosRemove\(removeButton\.dataset\.deudaContratoRemove\);/
  );
  assert.match(app, /qs\("deudaContratosAddForm"\)\?\.addEventListener\("submit", \(event\) => enviarConVista\("deuda-contratos", event, \(\) => handleDeudaContratosAddSubmit\(event\), qs\("deudaContratosAddError"\)\)\);/);
});

test("D-2c · el formulario de alta y su error viven en el HTML de Deuda › Contratos", () => {
  assert.match(html, /id="deudaContratosAddForm"/);
  assert.match(html, /id="deudaContratosAddEntity"/);
  assert.match(html, /id="deudaContratosAddPrincipal"/);
  assert.match(html, /id="deudaContratosAddError"/);
});

// D10 (Contabilidadcasa 2.0): bump de design-tokens.css y views/deuda.js por la navegación de
// progreso añadida (numeración de pasos, is-done, Anterior/Siguiente) — nuevo CSS y JS reales. El
// literal de la versión de views/deuda.js ya cambió de nuevo (T14, sesión 207): se comprueba el
// formato, no un valor congelado, para no romper con cada bump legítimo posterior.
test("D-1/D-2/D-2d/D10 · viaja en el shell offline versionado, con bump de app.js/deuda.js/design-tokens.css", () => {
  assert.match(worker, /20260821-d1a1/);
  assert.match(html, VERSION_APP_RE);
  assert.match(html, /design-tokens\.css\?v=20261120dec38b/);
  assert.match(app, /views\/deuda\.js\?v=\d{8}[a-z0-9]+/);
});

test("D-2 · el CSS reutiliza .e19-table en vez de declarar una tabla nueva desde cero", () => {
  assert.match(html, /<table class="e19-table deuda-contratos-table" id="deudaContratosTable">/);
  assert.match(css, /\.deuda-contratos-table td input\[type="number"\] \{/);
});
