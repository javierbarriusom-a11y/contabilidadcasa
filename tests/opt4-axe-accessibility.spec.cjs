const { test, expect } = require("./helpers/navegador-resiliente.cjs"); // relanza el navegador si se cayó solo entre pruebas
const { AxeBuilder } = require("@axe-core/playwright");
// TRE-D1: lo de siempre de Deuda › Plan, en «todo el detalle»; la vista nueva tiene su propia prueba (deudaPlanNueva).
const { deudaDeSiempre, deudaPlanNueva, deudaContratosNueva, deudaOfertasNueva } = require("./helpers/deuda-plan-nueva.cjs");
test.beforeEach(async ({ page }) => { await deudaDeSiempre(page); });
const { abrirHerramientasPrevision } = require("./helpers/herramientas-prevision.cjs"); // N61: Plan B y Mapa, en «Más herramientas»

// Rediseño A4 (PR-2): con el tema v2, Registrar › Importar extracto enseña Importar v2 y el asistente de cuatro pasos
// queda tras «Ver el asistente de siempre». Las pruebas que recorren ese asistente lo abren antes, como haría el hogar.
async function abrirAsistenteDeSiempre(page) {
  const boton = page.locator("#importarV2 [data-imp-v2-clasico]");
  await boton.or(page.locator("#registrarImportSteps")).first().waitFor({ timeout: 15000 });
  if ((await boton.isVisible()) && (await boton.getAttribute("aria-expanded")) !== "true") await boton.click();
}

// OPT-4 (Bloque 1): `tools/check-accessibility.mjs` solo comprueba cuatro patrones de marcado
// (IDs duplicados, foco principal, estado vivo, diálogos) — cero medida real de WCAG. Este spec
// corre axe-core contra las pantallas que QA-1 (tests/qa1-flujos-completos.spec.cjs) ya visita, en
// vez de escribir un recorrido nuevo. Mismo patrón que QA-1: navegador real, fuera de `npm run
// verify` pero en el CI desde el 24 de septiembre de 2026 (`npm run test:a11y-axe` en
// .github/workflows/pages.yml). Hasta entonces se ejecutaba solo a mano, y Hoy llevaba tiempo en rojo
// sin que nadie lo viera (heading-order: el aviso de primeros pasos de DEX5 usaba un h3 delante del
// h2 de la pantalla).
//
// Triage de la primera pasada (29 de agosto de 2026): axe encontró critical (aria-allowed-attr en
// pestañas de Deuda que usaban aria-selected en un <a> sin role="tab"), serious
// (scrollable-region-focusable en los .table-wrap que desbordan, sin tabindex) y moderate/minor
// (región sin landmark, <th> vacío sin etiqueta) — los cuatro corregidos y comprobados aquí en
// firme (cero violaciones admitidas de esos tipos). color-contrast (serious) reveló un problema
// mucho más amplio de lo esperado: cada corrección destapaba más elementos con el mismo defecto
// (colores por debajo de 4,5:1 repartidos por decenas de componentes — insignias, enlaces sin
// estilo, texto sobre fondos de color). Se corrigieron seis casos concretos (el chip de guardado,
// el token --e19-eyebrow huérfano de T-2, la especificidad que le robaba su color a .e19-subtitle,
// la insignia de peligro, la insignia de aviso y el encabezado de la guía de pantalla) sin tocar
// los tokens compartidos --teal/--red/--e19-warning (84/42/17 usos cada uno) para no cambiar el
// aspecto de toda la app sin revisión. El resto de color-contrast queda fuera de esta tarea:
// necesita una auditoría propia del sistema de diseño, no encaja en "barato" — motivo explícito
// para no bloquear con esto `npm run verify` todavía (BACKLOG_OPTIMIZACION.md, tareas de OPT-4).

const screens = [
  { hash: "#home", root: "#home" },
  { hash: "#presupuesto-mes", root: "#presupuestoMesRoot" },
  { hash: "#deuda-comparar", root: "#deuda-comparar" },
  { hash: "#analisis", root: "#analisis" },
  { hash: "#cierre", root: "#cierre" },
  { hash: "#conciliar", root: "#conciliar" },
];

async function seedExpenseHistory(page) {
  await page.evaluate(() => {
    const imported = ["2026-04", "2026-05", "2026-06", "2026-07"].map((month, index) => ({
      date: `${month}-05`,
      movement: `Compra de prueba ${index}`,
      amount: -(180 + index * 5),
      month,
      category: "alimentacion",
      balance: null,
    }));
    baseData.transactions = mergeTransactions(baseData.transactions || [], imported);
    refreshMovementRollups();
  });
}

test.describe("OPT-4 · axe-core contra las pantallas de QA-1", () => {
  for (const screen of screens) {
    test(`${screen.hash}: sin violaciones críticas de accesibilidad, salvo el contraste ya conocido`, async ({ page }) => {
      await page.goto("/index.html");
      await page.waitForLoadState("networkidle");
      await seedExpenseHistory(page);
      await page.evaluate((hash) => { location.hash = hash; }, screen.hash);
      await page.waitForTimeout(400);

      const results = await new AxeBuilder({ page }).analyze();
      const nonContrast = results.violations.filter((violation) => violation.id !== "color-contrast");
      expect(
        nonContrast,
        nonContrast.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodo(s)`).join("\n"),
      ).toEqual([]);
    });
  }
});

// Deuda › Préstamo para saldar (14/11/2026): axe entero (contraste incluido) dentro de la pestaña, en claro y en oscuro, con una cartera
// INVENTADA que cancela algo (así se ven la política con ✓/✕, los cuatro caminos, el gráfico y el calendario).
for (const scheme of ["light", "dark"]) {
  test.describe(`Deuda › Préstamo · accesibilidad en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#deuda-prestamo: sin violaciones, contraste incluido", async ({ page }) => {
      await page.goto("/index.html#deuda-prestamo");
      await expect(page.locator("#prestamoResultado .pre-oferta")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        const cartera = [
          { id: "t", entity: "Entidad T", type: "Tarjeta revolving", paymentStatus: "active", currentPrincipal: 4200, currentPayment: 150, apr: 21.84 },
          { id: "c", entity: "Entidad C", type: "Préstamo consumo", paymentStatus: "active", currentPrincipal: 9000, currentPayment: 260, apr: 12.5 },
          { id: "a", entity: "Entidad A", type: "Financiación coche", paymentStatus: "active", currentPrincipal: 6000, currentPayment: 320, apr: 7.9 },
        ];
        window.escenarioMotorDebtOptions = () => cartera;
        renderPrestamoDeuda(FinanceCanonicalLoanPayoffPlan, cartera);
      });
      await expect(page.locator("#prestamoResultado .pre-camino")).toHaveCount(4);
      const results = await new AxeBuilder({ page }).include("#deuda-prestamo").analyze();
      expect(results.violations, results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`).join("\n")).toEqual([]);
    });
  });
}

// SVD-0 (17/11/2026): el simulador visual de deuda vive en un iframe (debt-roadmap.html) y ninguna prueba miraba dentro.
// Medido ese día a 390 px: 28 nodos con fallos críticos (25 campos sin etiqueta y 3 desplegables sin nombre). Es un
// trinquete: no puede empeorar, y cada PR del bloque SVD que lo mejore baja el tope. Tampoco puede salirse por la derecha.
// SVD-2 (17/11/2026): cada etiqueta unida a su campo (svdEtiquetas): de 28 a 0. Queda el contraste (serio), para SVD-6.
test.describe("SVD-0 · Simulador visual de deuda (iframe)", () => {
  test("a 390 px: sin fallos críticos y nada fuera por la derecha", async ({ page }) => {
    const TOPE_CRITICOS = 0;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/debt-roadmap.html");
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).analyze();
    const criticos = results.violations.filter((violation) => violation.impact === "critical");
    const nodos = criticos.reduce((total, violation) => total + violation.nodes.length, 0);
    expect(nodos, criticos.map((v) => `${v.id}: ${v.nodes.length}`).join("\n")).toBeLessThanOrEqual(TOPE_CRITICOS);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "sin desbordar en horizontal").toBe(true);
  });
});

// Deuda › Contratos · «Detectadas en vuestros recibos» (15/11/2026): axe entero dentro de la tarjeta, en claro y en oscuro, con recibos INVENTADOS.
for (const scheme of ["light", "dark"]) {
  test.describe(`Deuda › Contratos · detectadas en recibos · accesibilidad en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#deudaContratosDetectados: sin violaciones, contraste incluido", async ({ page }) => {
      await page.goto("/index.html#deuda-contratos");
      await expect(page.locator("#deudaContratosTable")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        const tx = ["2026-10", "2026-11"].flatMap((m) => [
          { date: `${m}-08`, movement: "ECITC0000000000", details: "A00000000000", amount: -150, month: m, category: "Creditos antiguos", accountId: "c1" },
          { date: `${m}-05`, movement: "SERV.FINANCIER", amount: -330, month: m, category: "Creditos antiguos", accountId: "c1" },
        ]);
        baseData.transactions = mergeTransactions(baseData.transactions || [], tx);
        refreshMovementRollups();
        renderDeudaContratos();
      });
      await expect(page.locator("#deudaContratosDetectados section.deuda-detectados")).toBeVisible();
      const results = await new AxeBuilder({ page }).include("#deudaContratosDetectados").analyze();
      expect(results.violations, results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`).join("\n")).toEqual([]);
    });
  });
}

// WP-28 / WP-16: las tablas «Ver como tabla» del kit de gráficos. En modo oscuro, una regla global de styles.css (`tbody tr:nth-child(even)
// { background: #fafbfc }`) dejaba texto claro sobre casi blanco (1,12:1) y nadie lo vio porque el contraste queda fuera de la suite de arriba.
// Aquí SÍ se mide, solo en lo que es del kit, en claro y en oscuro, con el cono de Escenarios y la banda de caja de Previsión.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-28/WP-16 · contraste de los gráficos del kit en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const view of [
      { hash: "#new-life-simulation", host: "#e13AdvancedAnalysis", open: null },
      { hash: "#prevision", host: "#previsionBandaCard", open: "#previsionBandaResumen" },
    ]) {
      test(`${view.hash}: sin fallos de contraste dentro de .ck-figure`, async ({ page }) => {
        await page.goto(`/index.html${view.hash}`);
        await page.reload();
        if (view.open) await page.locator(view.open).click();
        await expect(page.locator(`${view.host} .ck-figure`)).toBeVisible({ timeout: 15000 });
        await page.locator(`${view.host} .ck-tabla summary`).click();
        const results = await new AxeBuilder({ page }).include(`${view.host} .ck-figure`).withRules(["color-contrast"]).analyze();
        const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${node.target.join(" ")}: ${node.any[0]?.data?.contrastRatio}`));
        expect(nodes, nodes.slice(0, 5).join("\n")).toEqual([]);
      });
    }
  });
}

// Auditoría del 7/10/2026: dos reglas globales de styles.css rompían cosas sin que ninguna prueba lo viera. Se mide el RESULTADO en el navegador
// (las causas están fijadas en tests/audit-svg-tablas-oscuro.test.cjs).
//   · Modo oscuro: ninguna fila de tabla con texto y fondo a menos de 3:1 (antes ≈ 1,1:1 en 24 vistas).
//   · Ningún SVG se sale por debajo de su contenedor (antes, las barras de «Valor por posición» medían 350 px en pistas de 14 px).
const DARK_TABLE_VIEWS = ["home", "registrar", "plan", "new-life-simulation", "deuda-ruta", "registrar-mes", "ajustes", "visual-detail", "debt-liquidation-plan", "cashflow"];

test.describe("auditoría 7/10 · tablas en modo oscuro", () => {
  test.use({ colorScheme: "dark" });
  for (const view of DARK_TABLE_VIEWS) {
    test(`#${view}: ninguna fila de tabla ilegible`, async ({ page }) => {
      await page.goto(`/index.html#${view}`);
      await page.reload();
      await page.waitForTimeout(1500);
      await page.evaluate((id) => document.querySelectorAll(`#${id} details`).forEach((d) => { d.open = true; }), view);
      const bad = await page.evaluate((id) => {
        const lum = (c) => { const m = c.match(/[\d.]+/g); if (!m) return 0; const [r, g, b] = m.slice(0, 3).map((n) => { n = Number(n) / 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const found = [];
        document.querySelectorAll(`#${id} tbody tr, #${id} thead tr`).forEach((tr) => {
          if (tr.getBoundingClientRect().height === 0) return;
          const cell = tr.querySelector("td, th");
          if (!cell) return;
          const bg = getComputedStyle(tr).backgroundColor;
          if ((bg.match(/[\d.]+/g) || [])[3] === "0") return;
          const bl = lum(bg);
          const fl = lum(getComputedStyle(cell).color);
          const ratio = (Math.max(bl, fl) + 0.05) / (Math.min(bl, fl) + 0.05);
          if (ratio < 3) found.push(`${(tr.closest("table")?.id || tr.closest("table")?.className || "table").toString().slice(0, 40)}: ${ratio.toFixed(2)}`);
        });
        return [...new Set(found)];
      }, view);
      expect(bad, `filas ilegibles en ${view}: ${bad.join(", ")}`).toEqual([]);
    });
  }
});

test("auditoría 7/10 · ningún SVG de Inversión › Cartera se sale de su contenedor", async ({ page }) => {
  await page.goto("/index.html#inversion-cartera");
  await page.reload();
  await expect(page.locator("#iv1ChartScroll .iv1-chart-row-track svg").first()).toBeAttached({ timeout: 15000 });
  const overflowing = await page.evaluate(() => [...document.querySelectorAll("#iv1ChartScroll svg")].map((svg) => Math.round(svg.getBoundingClientRect().bottom - svg.parentElement.getBoundingClientRect().bottom)).filter((px) => px > 4));
  expect(overflowing, "barras de «Valor por posición» que se salen de su pista").toEqual([]);
});

// WP-32: la tarjeta de recordatorios de Ajustes, medida en claro y en oscuro (casillas, lista, avisos).
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-32 · contraste de la tarjeta de recordatorios en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#ajustes: sin fallos de contraste ni de accesibilidad dentro de la tarjeta", async ({ page }) => {
      await page.addInitScript(() => { sessionStorage.setItem("rediseno-v3", "0"); sessionStorage.setItem("agenda-v2", "0"); }); // la app de antes del 16/12: v3 y Agenda apagados
      await page.goto("/index.html#ajustes");
      await page.reload();
      await page.evaluate(() => document.querySelectorAll("details.ajustes-pliegue").forEach((d) => { d.open = true; })); // tanda B: cada grupo de Ajustes va plegado
      await expect(page.locator("#recordatoriosResumen .rec-lista")).toBeVisible({ timeout: 15000 });
      const results = await new AxeBuilder({ page }).include("#recordatoriosCard").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-14 + WP-27: las preguntas de «¿ha llegado…?» en la bandeja de Hoy, en claro y en oscuro (con dos esperados inyectados sobre filas reales).
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-14/27 · contraste de las preguntas de la bandeja en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#home: sin fallos de contraste ni de accesibilidad dentro de la bandeja", async ({ page }) => {
      await page.goto("/index.html?tema=clasico#home"); // con el tema clásico las preguntas siguen en Hoy; con el v2, en Movimientos (abajo)
      await page.reload();
      await page.waitForFunction(() => typeof monthByKey === "function" && monthByKey(isoLocalDate(new Date()).slice(0, 7)));
      await page.evaluate(() => {
        const today = isoLocalDate(new Date());
        const key = today.slice(0, 7);
        const month = monthByKey(key);
        const incomeRow = planningSectionsForMonth("income", month)[0].rows[0];
        const expRow = planningSectionsForMonth("expense", month).find((section) => section.name !== VARIABLE_OPERATIONAL_SECTION).rows[0];
        const back = (days) => { const date = new Date(); date.setDate(date.getDate() - days); return isoLocalDate(date); };
        expectedMovementExpectations = () => [
          { id: "i", kind: "income", seriesKey: seriesKeyForRow(incomeRow), label: displayLabelForRow(incomeRow), month: key, expectedDate: back(5), certain: true, plannedAmount: 3000, history: [] },
          { id: "e", kind: "expense", seriesKey: seriesKeyForRow(expRow), label: displayLabelForRow(expRow), month: key, expectedDate: back(9), certain: true, plannedAmount: 80, history: [{ date: back(40), amount: 80 }] },
        ];
        expectedLedgerCoveredUntil = () => today;
        expectedLedgerCoveredRanges = () => [{ from: "2000-01-01", to: today }]; // XDA-04: la misma cobertura, como periodo
        renderDecisionInboxCard();
      });
      await expect(page.locator("#homeDecisionInboxList [data-expected-response]").first()).toBeVisible({ timeout: 15000 });
      const results = await new AxeBuilder({ page }).include("#homeDecisionInboxCard").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// Hoy, cambio 1 (25/10/2026): con el tema v2 las mismas preguntas viven en la bandeja de Movimientos, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`Hoy, cambio 1 · contraste de las preguntas en la bandeja de Movimientos en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#movements: sin fallos de contraste ni de accesibilidad dentro de la bandeja", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 9, 26, 10, 0, 0) }); // el cambio se activa el 25/10
      await page.goto("/index.html#movements");
      await page.reload();
      await page.waitForFunction(() => typeof monthByKey === "function" && monthByKey(isoLocalDate(new Date()).slice(0, 7)) && typeof movimientosV2Render === "function");
      await page.evaluate(() => {
        const today = isoLocalDate(new Date());
        const key = today.slice(0, 7);
        const month = monthByKey(key);
        const incomeRow = planningSectionsForMonth("income", month)[0].rows[0];
        const expRow = planningSectionsForMonth("expense", month).find((section) => section.name !== VARIABLE_OPERATIONAL_SECTION).rows[0];
        const back = (days) => { const date = new Date(); date.setDate(date.getDate() - days); return isoLocalDate(date); };
        expectedMovementExpectations = () => [
          { id: "i", kind: "income", seriesKey: seriesKeyForRow(incomeRow), label: displayLabelForRow(incomeRow), month: key, expectedDate: back(5), certain: true, plannedAmount: 3000, history: [] },
          { id: "e", kind: "expense", seriesKey: seriesKeyForRow(expRow), label: displayLabelForRow(expRow), month: key, expectedDate: back(9), certain: true, plannedAmount: 80, history: [{ date: back(40), amount: 80 }] },
        ];
        expectedLedgerCoveredUntil = () => today;
        expectedLedgerCoveredRanges = () => [{ from: "2000-01-01", to: today }]; // XDA-04: la misma cobertura, como periodo
        renderDecisionInboxCard();
      });
      await expect(page.locator("#movimientosV2 .mov-v2-esperado [data-expected-response]").first()).toBeVisible({ timeout: 15000 });
      const results = await new AxeBuilder({ page }).include("#movimientosV2 .mov-v2-bandeja").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// Hoy, cambio 2 (semana del 1/11/2026): la entrada al Repaso semanal en Hoy, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`Hoy, cambio 2 · contraste de la entrada al repaso en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#hoyV2: sin fallos de contraste ni de accesibilidad en la línea del repaso", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 3, 10, 0, 0) }); // el cambio se activa el 1/11
      await page.goto("/index.html#home");
      const linea = page.locator("#hoyV2 [data-hoy-v2-repaso]");
      await expect(linea).toBeVisible({ timeout: 15000 });
      const results = await new AxeBuilder({ page }).include("#hoyV2 [data-hoy-v2-repaso]").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// DEC-23 (semana del 30/11/2026): «Hecho esta semana» en Hoy, con el repaso de la semana hecho, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`DEC-23 · contraste de «Hecho esta semana» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#hoyV2: sin fallos de contraste ni de accesibilidad en la línea del repaso hecho", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 11, 2, 10, 0, 0) }); // miércoles 2/12; el cambio se activa el 30/11
      await page.goto("/index.html#home");
      await page.evaluate(() => localStorage.setItem(storageKey("repaso-semanal"), JSON.stringify({ runs: [{ date: "2026-12-01", seconds: 260, saldos: true, importado: false, clasificados: 4 }] })));
      await page.reload();
      const linea = page.locator("#hoyV2 [data-hoy-v2-hecho]");
      await expect(linea).toBeVisible({ timeout: 15000 });
      const results = await new AxeBuilder({ page }).include("#hoyV2 [data-hoy-v2-hecho]").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// Hoy por áreas (21/11/2026): las pestañas y el área Mes (la barra del mes y lo previsto frente a lo real), en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`Hoy por áreas · contraste de las pestañas y del área Mes en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#hoyV2: sin fallos de contraste ni de accesibilidad en las pestañas y el área Mes", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 21, 10, 0, 0) });
      await page.goto("/index.html#home");
      await page.locator('#hoyV2 [role="tab"][data-hoy-v2-area="mes"]').click();
      await expect(page.locator("#hoyV2 .hoy-v2-desvios")).toBeVisible({ timeout: 15000 });
      const results = await new AxeBuilder({ page }).include("#hoyV2 .hoy-v2-areas").include("#hoyV2Panel").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// D-N33 (23/11/2026): el escenario de supuestos en Ajustes y el aviso de la cabecera, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`D-N33 · contraste del escenario y su aviso en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 1280, height: 900 } });
    test("#escenarioAjustesCard y #escenarioAviso: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.addInitScript(() => { sessionStorage.setItem("rediseno-v3", "0"); sessionStorage.setItem("agenda-v2", "0"); }); // la app de antes del 16/12: v3 y Agenda apagados
      await page.goto("/index.html#ajustes");
      await page.evaluate(() => document.querySelectorAll("details.ajustes-pliegue").forEach((d) => { d.open = true; })); // tanda B: cada grupo de Ajustes va plegado
      await page.locator('#escenarioAjustesCard [data-escenario-elegir="prudente"]').click({ timeout: 20000 });
      await expect(page.locator("#escenarioAviso")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#escenarioAjustesCard").include("#escenarioAviso").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// DUO-D3 y D-N38 (24/11/2026): las comisiones por contrato del plan óptimo y la hoja de la revisión trimestral, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`DUO-D3 y D-N38 · contraste de las comisiones y de la revisión trimestral en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#planOptimoComisiones y #revisionTrimestralCard: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
      await arrancarEnCaliente(page, { viewport: { width: 390, height: 844 } });
      await page.evaluate(() => { location.hash = "#deuda-ruta"; });
      await page.locator("#planOptimoComisiones summary").click({ timeout: 20000 });
      await expect(page.locator("#planOptimoComisiones fieldset").first()).toBeVisible();
      await page.mouse.move(0, 0);
      let results = await new AxeBuilder({ page }).include("#planOptimoComisiones").analyze();
      let nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
      await page.evaluate(() => { location.hash = "#ajustes"; });
      const tab = page.locator("#ajustesArea-uso");
      if (await tab.isVisible()) await tab.click();
      await page.locator("#revisionTrimestralCard summary").click({ timeout: 20000 });
      await page.locator('#revisionTrimestralCard [data-revision-fila="pantalla:debt-roadmap"] select').selectOption("retira");
      await page.mouse.move(0, 0);
      results = await new AxeBuilder({ page }).include("#revisionTrimestralCard").analyze();
      nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// DUO-D1 (24/11/2026): el seguimiento del plan de deuda con un mes hecho, la pregunta de un mes sin encontrar y «Otra cantidad» abierta,
// en claro y en oscuro. Contratos y movimientos INVENTADOS.
for (const scheme of ["light", "dark"]) {
  test.describe(`DUO-D1 · contraste del seguimiento del plan de deuda en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#planSeguimiento: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
      // 1/12/2026: el seguimiento espera DIAS_GRACIA (5) días de cada mes antes de preguntar por el anterior; con la fecha real, esta prueba fallaba los días 1-5.
      // Se fija el reloj a mitad de mes (no cambia ninguna aserción).
      await page.clock.install({ time: new Date(2026, 11, 15, 10, 0, 0) });
      await arrancarEnCaliente(page, { viewport: { width: 390, height: 844 } });
      await page.evaluate(() => { location.hash = "#deuda-ruta"; });
      await page.locator("#planSeguimiento [data-seg-guardar]").click({ timeout: 20000 });
      await page.evaluate(() => {
        const S = FinanceSeguimientoPlanDeuda;
        const key = storageKey("plan-deuda-compromiso");
        const foto = JSON.parse(storageGet(key, "null"));
        foto.meses = foto.meses.map((m) => ({ ...m, mes: S.sumarMeses(m.mes, -2) }));
        storageSet(key, JSON.stringify(foto));
        const m0 = foto.meses[0];
        baseData.transactions = mergeTransactions(baseData.transactions || [], [{ date: `${m0.mes}-08`, valueDate: `${m0.mes}-08`, month: m0.mes, movement: "BANCO FICTICIO AMORTIZACION", details: "", amount: -(m0.cuota + m0.extra), balance: null, account: "CaixaBank", source: "extracto bancario" }]);
        refreshMovementRollups();
        render();
      });
      await page.evaluate(() => { location.hash = "#deuda-contratos"; });
      await page.evaluate(() => { location.hash = "#deuda-ruta"; });
      await page.locator("#planSeguimiento [data-seg-otra]").click({ timeout: 20000 });
      await expect(page.locator("#segOtraImporte")).toBeVisible();
      await expect(page.locator("#planSeguimiento [data-seg-detectado]")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planSeguimiento").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// DUO-04 (23/11/2026): la salud del cálculo abierta en Ajustes › Uso de la app y la línea de extractos atrasados de Hoy (desde el 21/12),
// en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`DUO-04 · contraste de la salud del cálculo y de los extractos atrasados en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#saludMotorCard y [data-hoy-v2-extractos]: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 11, 22, 10, 0, 0) });
      await page.goto("/index.html#home");
      // Los datos de ejemplo no traen movimientos: uno INVENTADO de hace 20 días en la cuenta con extracto deja el extracto atrasado.
      await page.waitForFunction(() => typeof render === "function" && globalThis.FinanceSaludMotor, null, { timeout: 20000 });
      await page.evaluate(() => {
        baseData.transactions = mergeTransactions(baseData.transactions || [], [{ date: "2026-12-02", valueDate: "2026-12-02", month: "2026-12", movement: "SUPER FICTICIO", details: "", amount: -30, balance: null, account: "CaixaBank", source: "extracto bancario" }]);
        refreshMovementRollups();
        render();
      });
      const linea = page.locator("#hoyV2 [data-hoy-v2-extractos]");
      await expect(linea).toBeVisible({ timeout: 20000 });
      let results = await new AxeBuilder({ page }).include("#hoyV2 [data-hoy-v2-extractos]").analyze();
      let nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
      await page.evaluate(() => { location.hash = "#ajustes"; });
      const tab = page.locator("#ajustesArea-uso");
      if (await tab.isVisible()) await tab.click();
      const card = page.locator("#saludMotorCard");
      await card.locator("summary").click({ timeout: 20000 });
      await expect(card.locator("[data-salud-recalcular]")).toBeVisible();
      await page.mouse.move(0, 0);
      results = await new AxeBuilder({ page }).include("#saludMotorCard").analyze();
      nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// UND-08 (22/11/2026; la línea de Hoy desde el 14/12): «¿Me lo puedo permitir?» con una respuesta, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`UND-08 · contraste de «¿Me lo puedo permitir?» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#permitirDialog: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 11, 15, 10, 0, 0) });
      await page.goto("/index.html#home");
      await page.locator("#hoyV2 [data-permitir-abrir]").click({ timeout: 20000 });
      await page.fill("#permitirImporte", "999999");
      await expect(page.locator("#permitirRespuesta")).not.toBeEmpty();
      const results = await new AxeBuilder({ page }).include("#permitirDialog").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// UND-13 (22/11/2026): el kit para hablar con la entidad, con el certificado pedido, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`UND-13 · contraste del kit para hablar con la entidad en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#kitEntidad: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.goto("/index.html#deuda-contratos");
      const boton = page.locator("[data-kit-entidad]").first();
      await expect(boton).toBeVisible({ timeout: 15000 });
      await boton.click();
      await page.locator('#kitEntidad [data-kit-marcar="pedido"]').click();
      await expect(page.locator('#kitEntidad [data-kit-hecho="pedido"]')).toBeVisible();
      const results = await new AxeBuilder({ page }).include("#kitEntidad").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// UND-06 (activo desde el 7/12) y UND-17 (22/11/2026): los indicadores de las áreas de Hoy y el ojo de la cabecera (puesto y sin poner),
// en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`UND-06 y UND-17 · contraste de los indicadores de Hoy y del ojo en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#hoyV2 y la cabecera: sin fallos de contraste ni de accesibilidad con indicadores y con las cifras ocultas", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 11, 9, 10, 0, 0) });
      await page.goto("/index.html#home");
      await expect(page.locator("#hoyV2 .hoy-v2-areas")).toBeVisible({ timeout: 15000 });
      const revisar = async () => {
        const results = await new AxeBuilder({ page }).include("#hoyV2 .hoy-v2-areas").include(".brand-block").analyze();
        return results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      };
      let nodes = await revisar();
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
      await page.locator("#ocultarCifrasToggle").click();
      await expect(page.locator("#ocultarCifrasToggle")).toHaveAttribute("aria-pressed", "true");
      await page.mouse.move(0, 0);
      nodes = await revisar();
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// DEC-45 (21/11/2026): «¿te sirve?» en Novedades, con una respuesta marcada, en claro y en oscuro (la barra lateral es oscura en los dos).
for (const scheme of ["light", "dark"]) {
  test.describe(`DEC-45 · contraste de «¿te sirve?» en Novedades en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 1440, height: 900 } });
    test("#versionStamp: sin fallos de contraste ni de accesibilidad con los botones y uno pulsado", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 21, 10, 0, 0) });
      await page.goto("/index.html#home");
      await page.locator("#versionStamp > summary").click();
      const si = page.locator('#novedadesList li[data-novedad="2026-11-21-te-sirve"] [data-novedad-sirve="si"]');
      await si.click();
      await expect(si).toHaveAttribute("aria-pressed", "true");
      await page.mouse.move(0, 0); // sin el borde del ratón encima
      const results = await new AxeBuilder({ page }).include("#versionStamp").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// XDA-02 · PR-2: el buzón de extractos (lo que espera y los datos del Atajo) en Importar, en claro y en oscuro. Sin red: el
// estado del buzón se pone a mano con una sesión falsa.
for (const scheme of ["light", "dark"]) {
  test.describe(`XDA-02 · contraste del buzón de extractos en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#importarV2: sin fallos de contraste ni de accesibilidad en el buzón y en la tarjeta del Atajo", async ({ page }) => {
      await page.goto("/index.html#datos-importar");
      await expect(page.locator("#importarV2 .imp-v2-fuente")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        supabaseClient = { from: () => ({}), storage: { from: () => ({}) } };
        remoteUser = { id: "u-test" };
        window.SUPABASE_CONFIG = { url: "https://ejemplo.supabase.co", anonKey: "x" };
        const e = FinanceBuzon._estado;
        e.disponible = true;
        e.cargadoEn = Date.now() + 3600000;
        const ahora = new Date().toISOString();
        e.pendientes = [{ id: "a", object_path: "u-test/a.csv", file_name: "octubre.csv", kind: "csv", received_at: ahora }, { id: "b", object_path: "u-test/b.pdf", file_name: "extracto.pdf", kind: "pdf", received_at: ahora }];
        e.nuevoToken = "T".repeat(43);
        e.aviso = "Extracto borrado del buzón.";
        importarV2Render();
      });
      await expect(page.locator("#importarV2 .buzon-pendientes")).toBeVisible();
      await expect(page.locator("#importarV2 .buzon-atajo.is-nuevo")).toBeVisible();
      await page.locator("#importarV2 .buzon-pasos summary").click();
      const results = await new AxeBuilder({ page }).include("#importarV2").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// XDA-04 · PR-1: la revisión de Importar con la pregunta del periodo (con su aviso de fecha no válida), en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`XDA-04 · contraste del periodo del extracto en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#importarV2: sin fallos de contraste ni de accesibilidad en la revisión con el periodo", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 9, 26, 10, 0, 0) });
      await page.goto("/index.html#datos-importar");
      await expect(page.locator("#importarV2 .imp-v2-fuente")).toBeVisible({ timeout: 15000 });
      await page.setInputFiles("#registrarImportFileInput", { name: "octubre.csv", mimeType: "text/csv", buffer: Buffer.from("Fecha;Concepto;Importe;Saldo\n03/10/2026;NOMINA FICTICIA;3000,00;4000,00\n20/10/2026;LUZ FICTICIA;-94,12;3905,88\n") });
      await expect(page.locator("#importarV2 .imp-v2-cubre")).toBeVisible({ timeout: 15000 });
      await page.locator("#importarV2CubreDesde").fill("2026-10-05");
      await expect(page.locator("#importarV2 .imp-v2-cubre")).toContainText("no puede empezar después");
      const results = await new AxeBuilder({ page }).include("#importarV2").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// XDA-04 · PR-2: «Cobertura tras importar» en la revisión y la tira de 90 días de Movimientos, con un hueco desplegado
// y lo estimado en la leyenda, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`XDA-04 · PR-2 · contraste de la tira de cobertura en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#importarV2 y #movements: sin fallos de contraste ni de accesibilidad en la cobertura", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 12, 10, 0, 0) });
      await page.goto("/index.html#datos-importar");
      await expect(page.locator("#importarV2 .imp-v2-fuente")).toBeVisible({ timeout: 15000 });
      await page.setInputFiles("#registrarImportFileInput", { name: "octubre.csv", mimeType: "text/csv", buffer: Buffer.from("Fecha;Concepto;Importe;Saldo\n10/10/2026;SUPER FICTICIO;-50,00;3950,00\n02/11/2026;NOMINA FICTICIA;3000,00;6950,00\n") });
      await expect(page.locator("#importarV2 [data-cob-tras]")).toBeVisible({ timeout: 15000 });
      const check = async (selector) => {
        const results = await new AxeBuilder({ page }).include(selector).analyze();
        return results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      };
      let nodes = await check("#importarV2 [data-cob-tras]");
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
      await page.locator("#importarV2 [data-imp-v2-importar]").click();
      await page.click("#operationConfirmSubmit");
      await expect(page.locator("#importarV2")).toContainText("2 movimientos importados", { timeout: 15000 });
      // Un hueco del 4 al 9 oct, lo de antes estimado y Mediolanum sin extractos.
      await page.evaluate(() => localStorage.setItem(storageKey("ledger-coverage"), JSON.stringify({ version: 1, ranges: [{ account: "CaixaBank", from: "2026-08-01", to: "2026-10-03", source: "estimado" }, { account: "CaixaBank", from: "2026-10-10", to: "2026-11-02", source: "declarado" }] })));
      await page.goto("/index.html#movements");
      const tira = page.locator("#movimientosV2Lista .cob-tira");
      await expect(tira).toBeVisible({ timeout: 15000 });
      await tira.locator('[data-cob-cuenta="CaixaBank"] summary').click();
      await expect(tira.locator(".cob-tira-pista").first()).toBeVisible();
      await expect(tira).toContainText("estimado");
      nodes = await check("#movimientosV2Lista .cob-tira");
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// XDA-03 · nivel 1: la fuente «Texto de un PDF» abierta y su aviso con el diagnóstico, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`XDA-03 · contraste del texto de un PDF en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#importarV2: sin fallos de contraste ni de accesibilidad con la fuente abierta y su aviso", async ({ page }) => {
      await page.goto("/index.html#datos-importar");
      await expect(page.locator("#importarV2 .imp-v2-fuente")).toBeVisible({ timeout: 15000 });
      await page.locator("#importarV2 .imp-v2-pdf > summary").click();
      await page.locator("#importarV2PdfTexto").fill("01/10/2026 NOMINA FICTICIA 3.000,00");
      await page.locator("#importarV2 [data-imp-v2-pdf-leer]").click();
      await expect(page.locator("#importarV2 .imp-v2-pdf-aviso")).toBeVisible();
      await page.locator("#importarV2 .imp-v2-pdf > summary").click();
      await page.locator("#importarV2 .imp-v2-pdf-aviso summary").click();
      const results = await new AxeBuilder({ page }).include("#importarV2").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
    });
  });
}

// Rediseño B5 · Repaso semanal: el paso de saldos (con una cuenta corrigiéndose) y el de extracto, en claro y en oscuro, móvil y escritorio.
for (const scheme of ["light", "dark"]) {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    test.describe(`Repaso semanal · accesibilidad en modo ${scheme} a ${viewport.width} px`, () => {
      test.use({ colorScheme: scheme, viewport });
      test("#repasoV2: sin fallos de contraste ni de accesibilidad en saldos y extracto", async ({ page }) => {
        await page.goto("/index.html#movements");
        await page.reload();
        await page.waitForFunction(() => typeof repasoV2Open === "function" && document.querySelector("[data-mov-v2-repaso]"), null, { timeout: 20000 });
        await page.click("[data-mov-v2-repaso]");
        const repaso = page.locator("#repasoV2");
        await repaso.locator('[data-rep-v2-coincide="caixa"]').click();
        await repaso.locator('[data-rep-v2-corregir="mediolanum"]').click();
        await repaso.locator('[data-rep-v2-saldo="mediolanum"]').fill("2.614,20");
        const check = async () => {
          const results = await new AxeBuilder({ page }).include("#repasoV2").analyze();
          return results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
        };
        let nodes = await check();
        expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
        await repaso.locator("[data-rep-v2-guardar]").click();
        await expect(repaso.locator("#repasoV2Titulo")).toHaveText("¿Importamos el extracto?");
        nodes = await check();
        expect(nodes, nodes.slice(0, 6).join("\n")).toEqual([]);
      });
    });
  }
}

// El selector de la prueba cronometrada de Hoy (Ajustes) era un fieldset blanco en oscuro: 1,14:1. Es el control que el hogar usa el 9/10 (WP-02).
for (const scheme of ["light", "dark"]) {
  test.describe(`auditoría 7/10 · selector de la prueba de Hoy en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#ajustes › .prueba-hoy-modo: texto legible", async ({ page }) => {
      await page.addInitScript(() => { sessionStorage.setItem("rediseno-v3", "0"); sessionStorage.setItem("agenda-v2", "0"); }); // la app de antes del 16/12: v3 y Agenda apagados
      await page.goto("/index.html#ajustes");
      await page.reload();
      await expect(page.locator(".prueba-hoy-modo")).toBeAttached({ timeout: 15000 });
      await page.locator(".prueba-hoy-modo").scrollIntoViewIfNeeded();
      const results = await new AxeBuilder({ page }).include(".prueba-hoy-modo").withRules(["color-contrast"]).analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.join("\n")).toEqual([]);
    });
  });
}


// WP-13: la tarjeta de índices de Deuda › Contratos, medida en claro y en oscuro con sus tres estados (vigente, caducado, sin dato).
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-13 · contraste de la tarjeta de índices en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#deuda-contratos: sin fallos de contraste ni de accesibilidad dentro de la tarjeta", async ({ page }) => {
      await page.goto("/index.html#deuda-contratos");
      await page.reload();
      const card = page.locator("#indicesCard");
      await expect(card.locator("[data-indices-index]")).toHaveCount(3, { timeout: 15000 });
      const daysAgo = (days) => page.evaluate((n) => isoLocalDate(new Date(Date.now() - n * 86400000)), days);
      await card.locator('[data-indices-index="euribor12m"] [data-indices-valor]').fill("2,35");
      await card.locator('[data-indices-index="euribor12m"] [data-indices-fecha]').fill(await daysAgo(2));
      await card.locator('[data-indices-index="euribor12m"] [data-indices-guardar]').click();
      await card.locator('[data-indices-index="estr"] [data-indices-valor]').fill("1,9");
      await card.locator('[data-indices-index="estr"] [data-indices-fecha]').fill(await daysAgo(20));
      await card.locator('[data-indices-index="estr"] [data-indices-guardar]').click();
      await card.locator('[data-indices-index="estr"] summary').click();
      await expect(card).toContainText("Vigente");
      await expect(card).toContainText("Caducado");
      await expect(card).toContainText("Sin dato");
      const results = await new AxeBuilder({ page }).include("#indicesCard").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-20: la tarjeta de revisión del tipo variable, en claro y en oscuro: sin hipoteca (ejemplo desplegado) y con resultado, avisos, bonificación y Euribor caducado.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-20 · contraste de la tarjeta de revisión del tipo en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#deuda-contratos: sin fallos de contraste ni de accesibilidad dentro de la tarjeta", async ({ page }) => {
      await page.goto("/index.html#deuda-contratos");
      await page.reload();
      const card = page.locator("#revisionTipoCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      await card.locator("#revisionTipoEjemplo summary").click();
      await expect(card.locator("#revisionTipoEjemplo")).toContainText("EJEMPLO");
      const sinHipoteca = await new AxeBuilder({ page }).include("#revisionTipoCard").analyze();
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fmt(sinHipoteca), fmt(sinHipoteca).slice(0, 5).join("\n")).toEqual([]);

      await page.fill("#deudaContratosAddEntity", "Banco Ejemplo");
      await page.selectOption("#deudaContratosAddType", "Hipoteca");
      await page.fill("#deudaContratosAddPrincipal", "120000");
      await page.fill("#deudaContratosAddPayment", "680");
      await page.fill("#deudaContratosAddInstallments", "240");
      await page.locator('#deudaContratosAddForm button[type="submit"]').click();
      await expect(card.locator("#revisionTipoForm")).toBeVisible({ timeout: 15000 });
      const daysFromNow = (days) => page.evaluate((n) => isoLocalDate(new Date(Date.now() + n * 86400000)), days);
      const daysAgo = (days) => page.evaluate((n) => isoLocalDate(new Date(Date.now() - n * 86400000)), days);
      // Euribor caducado (hace 50 días: vale 35) para que salga el aviso, y una revisión ya pasada que se desplaza.
      await page.fill('[data-indices-index="euribor12m"] [data-indices-valor]', "2,35");
      await page.fill('[data-indices-index="euribor12m"] [data-indices-fecha]', await daysAgo(50));
      await page.locator('[data-indices-index="euribor12m"] [data-indices-guardar]').click();
      await page.fill("#revisionTipoSpread", "0,99");
      await page.fill("#revisionTipoBonus", "0,30");
      await page.fill("#revisionTipoDate", await daysFromNow(-20));
      await card.locator("#revisionTipoGuardar").click();
      const result = card.locator("#revisionTipoResultado");
      await expect(result).toContainText("caducado");
      await expect(result).toContainText("ya pasó");
      await expect(result).toContainText("Si pierdes la bonificación");
      const conResultado = await new AxeBuilder({ page }).include("#revisionTipoCard").analyze();
      expect(fmt(conResultado), fmt(conResultado).slice(0, 5).join("\n")).toEqual([]);
      await page.fill("#revisionTipoDate", await daysFromNow(20));
      await card.locator("#revisionTipoGuardar").click();
      await expect(result).toContainText("aviso activo");
      const conAviso = await new AxeBuilder({ page }).include("#revisionTipoCard").analyze();
      expect(fmt(conAviso), fmt(conAviso).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-19: la tarjeta «Camino a deuda cero» de Deuda › Ruta, en claro y en oscuro, sin extra y con extra (hitos, frase y avisos visibles).
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-19 · contraste de la tarjeta de camino a deuda cero en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#deuda-ruta: sin fallos de contraste ni de accesibilidad dentro de la tarjeta", async ({ page }) => {
      await page.goto("/index.html#deuda-ruta");
      await page.reload();
      const card = page.locator("#caminoDeudaCard");
      await expect(card.locator(".cam-hero")).toHaveCount(3, { timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const sinExtra = await new AxeBuilder({ page }).include("#caminoDeudaCard").analyze();
      expect(fmt(sinExtra), fmt(sinExtra).slice(0, 5).join("\n")).toEqual([]);
      await page.fill("#caminoDeudaExtra", "120");
      await expect(card).toContainText("más al mes");
      const conExtra = await new AxeBuilder({ page }).include("#caminoDeudaCard").analyze();
      expect(fmt(conExtra), fmt(conExtra).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-31: la tarjeta «Nóminas y retenciones» de Herramientas › Fiscal, en claro y en oscuro: vacía, y con nóminas, aviso de cambio y meses que faltan.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-31 · contraste de la tarjeta de nóminas en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#herramientas-fiscal: sin fallos de contraste ni de accesibilidad dentro de la tarjeta", async ({ page }) => {
      await page.goto("/index.html#herramientas-fiscal");
      await page.reload();
      const card = page.locator("#nominasCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await card.locator(".nom-texto summary").click();
      const vacia = await new AxeBuilder({ page }).include("#nominasCard").analyze();
      expect(fmt(vacia), fmt(vacia).slice(0, 5).join("\n")).toEqual([]);
      const year = (await page.evaluate(() => new Date().getFullYear())) - 1;
      for (const [month, pct] of [[1, "15,32"], [2, "15,32"], [4, "13,1"]]) {
        await page.fill("#nominasTitular", "Persona A");
        await page.fill("#nominasMes", `${year}-${String(month).padStart(2, "0")}`);
        await page.fill("#nominasBruto", "2.100,00");
        await page.fill("#nominasLiquido", "1.644,93");
        await page.fill("#nominasPct", pct);
        await page.locator('#nominasForm button[type="submit"]').click();
      }
      await expect(card.locator(".nom-aviso")).toBeVisible();
      await expect(card.locator(".nom-faltan")).toBeVisible();
      await card.locator(".nom-lista summary").click();
      const llena = await new AxeBuilder({ page }).include("#nominasCard").analyze();
      expect(fmt(llena), fmt(llena).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-36: la tarjeta «Cosas raras en tus movimientos», en claro y en oscuro: sin extracto reciente y con avisos y sus respuestas.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-36 · contraste de la tarjeta de anomalías en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#movements: sin fallos de contraste ni de accesibilidad dentro de la tarjeta", async ({ page }) => {
      await page.goto("/index.html#movements");
      await page.reload();
      // Rediseño A4: con el tema v2 y sin movimientos, la tarjeta queda tras «Ver todo el detalle».
      const detalle = page.locator("#movimientosV2Lista [data-mov-v2-detail]");
      await detalle.or(page.locator("#anomaliasCard")).first().waitFor({ timeout: 15000 });
      if (await detalle.isVisible()) await detalle.click();
      const card = page.locator("#anomaliasCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await expect(card.locator("#anomaliasCuerpo")).toContainText("No puedo mirar lo reciente");
      const sinExtracto = await new AxeBuilder({ page }).include("#anomaliasCard").analyze();
      expect(fmt(sinExtracto), fmt(sinExtracto).slice(0, 5).join("\n")).toEqual([]);
      await page.evaluate(() => {
        const iso = (date) => isoLocalDate(date);
        const today = new Date();
        const back = (days) => iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days));
        const rows = [];
        let balance = 3000;
        const add = (date, amount, movement) => rows.push({ date, month: date.slice(0, 7), movement, details: "", amount, balance: (balance += 1), accountId: "caixabank" });
        // El mismo día del mes que hoy (como mucho el 28): el cobro del mes pasado queda siempre dentro de la ventana de 45 días. Con el día 5 fijo
        // la prueba fallaba a partir del ~21 de cada mes (como la de qa1, sesión 314).
        const ancla = Math.min(today.getDate(), 28);
        for (let k = 1; k <= 6; k += 1) {
          const month = new Date(today.getFullYear(), today.getMonth() - k, 1);
          add(iso(new Date(month.getFullYear(), month.getMonth(), ancla)), -12.99, "SUSCRIPCION FICTICIA");
        }
        add(back(9), -62.3, "RECIBO SEGURO FICTICIO");
        add(back(6), 62.3, "DEVOLUCION RECIBO SEGURO FICTICIO");
        add(back(4), -45, "COMPRA TARJ GASOLINERA FICTICIA");
        add(back(4), -45, "COMPRA TARJ GASOLINERA FICTICIA");
        add(back(2), -4.5, "COMISION MANTENIMIENTO CUENTA");
        baseData.transactions = mergeTransactions(baseData.transactions || [], rows);
        refreshMovementRollups();
        renderAnomalias(FinanceCanonicalStatementAnomalies);
      });
      await expect(card.locator(".ano-aviso")).toHaveCount(4); // los tres de siempre y la suscripción mensual sin partida
      await card.locator('[data-anomalia-respuesta="normal"]').first().click();
      await expect(card.locator("#anomaliasNota")).toContainText("Deshacer");
      const conAvisos = await new AxeBuilder({ page }).include("#anomaliasCard").analyze();
      expect(fmt(conAvisos), fmt(conAvisos).slice(0, 5).join("\n")).toEqual([]);
      // Con la lista de patrones silenciados abierta.
      await card.locator(".ano-aviso", { hasText: "Comisión" }).locator('[data-anomalia-respuesta="normalAlways"]').click();
      await card.locator(".ano-silenciados summary").click();
      await expect(card.locator("[data-anomalia-vigilar]")).toBeVisible();
      const conSilenciados = await new AxeBuilder({ page }).include("#anomaliasCard").analyze();
      expect(fmt(conSilenciados), fmt(conSilenciados).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-37: el catálogo de estados completos (design-system.html#estados), en claro y en oscuro. Es la referencia de la que copian las pantallas.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-37 · contraste del catálogo de estados en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("design-system.html#estados: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      // design-system.html es una página de referencia que no se publica en el sitio: se abre desde el disco, con sus hojas al lado.
      await page.goto(require("node:url").pathToFileURL(require("node:path").join(__dirname, "..", "design-system.html")).href + "#estados");
      const section = page.locator("#estados");
      await expect(section).toBeVisible();
      await expect(section.locator("[data-estado]")).toHaveCount(6);
      const results = await new AxeBuilder({ page }).include("#estados").analyze();
      const nodes = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(nodes, nodes.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-38: la tarjeta «Plan B del hogar» de Plan › Previsión, en claro y en oscuro: vacía, el asistente (disparador, acciones, firma) y el plan firmado.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-38 · contraste de la tarjeta del plan B en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#plan");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      await page.locator('[data-plan-tab="prevision"]').click();
      await abrirHerramientasPrevision(page);
      const card = page.locator("#planBCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const body = card.locator("#planBCuerpo");
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0); // sin el puntero encima: el estado «hover» de un botón no es lo que se mide aquí
        const results = await new AxeBuilder({ page }).include("#planBCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await card.locator(".pb-palanca summary").click();
      await revisar("vacío con la palanca abierta");
      await body.locator('[data-estado-accion="planb-empezar"]').click();
      await body.locator('input[name="planbModo"][value="amount"]').check();
      await body.locator('input[data-planb-campo="amount"]').fill("12000");
      await body.locator('input[data-planb-campo="amount"]').dispatchEvent("change");
      await revisar("paso 1");
      await body.locator('[data-planb-paso="2"]').click();
      await revisar("paso 2 vacío");
      await body.locator("[data-planb-anadir]").click();
      await body.locator("[data-planb-anadir]").click();
      await body.locator('select[data-planb-accion="1"]').selectOption("credit-line");
      await body.locator('input[data-planb-accion="1"][data-planb-campo="amount"]').fill("3000");
      await body.locator('input[data-planb-accion="1"][data-planb-campo="amount"]').dispatchEvent("change");
      await revisar("paso 2 con acciones");
      await body.locator('[data-planb-paso="3"]').click();
      await revisar("paso 3");
      await body.locator('[data-planb-firma="0"]').fill("Ana");
      await body.locator('[data-planb-firma="1"]').fill("Luis");
      await body.locator("[data-planb-firmar]").click();
      await expect(body.locator("[data-planb-status]")).toBeVisible();
      await revisar("plan firmado");
    });
  });
}

// WP-39: la tarjeta «Política de inversión del hogar» de Inversión › Rebalanceo, en claro y en oscuro: vacía, el formulario de seis preguntas, la política
// firmada con la cartera fuera de ella y la consulta de una operación.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-39 · contraste de la tarjeta de política de inversión en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Inversión › Rebalanceo: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#inversion-rebalanceo");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#politicaCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const body = card.locator("#politicaCuerpo");
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0); // sin el puntero encima: el estado «hover» de un botón no es lo que se mide aquí
        const results = await new AxeBuilder({ page }).include("#politicaCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await page.evaluate(() => {
        scenarioSettings.portfolioTargets = { etf: 70, fondo: 30 };
        scenarioSettings.portfolioPositions = [
          { id: "p-etf", type: "etf", label: "ETF", quantity: 10, costBasis: 5000, currentValue: 5000, asOf: "2026-10-01" },
          { id: "p-cripto", type: "cripto", label: "Cripto", quantity: 1, costBasis: 2000, currentValue: 2000, asOf: "2026-10-01" },
          { id: "p-fondo", type: "fondo", label: "Fondo", quantity: 1, costBasis: 3000, currentValue: 3000, asOf: "2026-10-01" },
        ];
        saveScenarioSettings();
        renderPoliticaInversion(FinanceCanonicalInvestmentPolicy, true);
      });
      await revisar("vacío");
      await body.locator('[data-estado-accion="politica-empezar"]').click();
      await revisar("formulario");
      await body.locator('input[data-pol-path="purpose.text"]').fill("jubilación");
      await body.locator('input[data-pol-path="purpose.horizonYears"]').fill("20");
      await body.locator('select[data-pol-path="contribution.mode"]').selectOption("surplus");
      await body.locator('input[data-pol-path="exclusions.noCrypto"]').check();
      await body.locator('[data-pol-firma="0"]').fill("Ana");
      await body.locator('[data-pol-firma="1"]').fill("Luis");
      await body.locator("[data-politica-firmar]").click();
      await expect(body.locator("[data-politica-estado]")).toBeVisible();
      await revisar("firmada con la cartera fuera de la política");
      await body.locator(".pol-consulta summary").click();
      await body.locator("#politicaOpActivo").selectOption("cripto");
      await body.locator("[data-politica-probar]").click();
      await expect(body.locator("[data-politica-veredicto]")).toBeVisible();
      await revisar("consulta con veredicto");
    });
  });
}

// Hover del botón primario, en claro y en oscuro: con el puntero encima el texto tiene que seguir cumpliendo 4,5:1. En oscuro daba 3,91:1
// (--e19-accent-hover, más claro que el reposo, con texto blanco) y el resto de pruebas lo esquivaban moviendo el puntero fuera.
for (const scheme of ["light", "dark"]) {
  test.describe(`Hover del botón primario en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("el botón principal de un estado vacío cumple el contraste con el puntero encima", async ({ page }) => {
      await page.goto("/index.html#plan");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      await page.locator('[data-plan-tab="prevision"]').click();
      await abrirHerramientasPrevision(page);
      const boton = page.locator('#planBCuerpo [data-estado-accion="planb-empezar"]');
      await expect(boton).toBeVisible({ timeout: 15000 });
      await boton.hover();
      await page.waitForTimeout(400); // la transición del fondo dura 0,15 s: se mide ya asentado
      const colores = await boton.evaluate((el) => { const s = getComputedStyle(el); return { fondo: s.backgroundColor, texto: s.color }; });
      const resultado = await new AxeBuilder({ page }).include('#planBCuerpo [data-estado-accion="planb-empezar"]').analyze();
      const fallos = resultado.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, `hover (${colores.fondo} con ${colores.texto}): ${fallos.join("\n")}`).toEqual([]);
    });
  });
}

// WP-40: la tarjeta «Conciliación con la CIRBE» de Deuda › Contratos, en claro y en oscuro: vacía, con la conciliación (cuadra, difiere, falta, aval, vencido,
// contratos que no salen en el informe) y con el informe viejo.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-40 · contraste de la tarjeta de la CIRBE en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Deuda › Contratos: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#deuda-contratos");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#cirbeCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#cirbeCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await revisar("vacío");
      await page.evaluate(() => {
        const d = new Date(); d.setDate(d.getDate() - 60);
        storageSet(storageKey("cirbe-report"), JSON.stringify({ reportDate: isoLocalDate(d), rows: [
          { id: "a", entity: "Cetelem", kind: "prestamo", amount: 6100, titularidad: "titular", reportOf: "Ana" },
          { id: "b", entity: "Entidad B", kind: "tarjeta", amount: 3000, overdue: 250, titularidad: "cotitular", reportOf: "Ana" },
          { id: "c", entity: "Wizink", kind: "tarjeta", amount: 1800 },
          { id: "d", entity: "Banco Fiador", kind: "aval", amount: 20000 },
        ] }));
        renderCirbe(FinanceCanonicalCirbe, true);
      });
      await expect(card.locator(".cir-fila")).toHaveCount(5);
      await revisar("conciliación");
      await card.locator(".cir-form summary").click();
      await card.locator(".cir-filas summary").click();
      await revisar("formulario y filas abiertos");
      await page.evaluate(() => {
        const d = new Date(); d.setDate(d.getDate() - 400);
        storageSet(storageKey("cirbe-report"), JSON.stringify({ reportDate: isoLocalDate(d), rows: [{ id: "a", entity: "Cetelem", kind: "prestamo", amount: 6000 }] }));
        renderCirbe(FinanceCanonicalCirbe, true);
      });
      await expect(card.locator(".cir-aviso")).toContainText("más de un año");
      await revisar("informe viejo");
    });
  });
}

// WP-41: la tarjeta «Deuda en la sombra y TAE real» de Deuda › Contratos, en claro y en oscuro: sin extracto reciente, con avisos (y su respuesta) y con el resultado de la calculadora.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-41 · contraste de la tarjeta de deuda en la sombra en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Deuda › Contratos: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#deuda-contratos");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#sombraCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#sombraCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await expect(card.locator("#sombraLista")).toContainText("No puedo mirar lo reciente");
      await revisar("sin extracto reciente");
      await page.evaluate(() => {
        const iso = (date) => isoLocalDate(date);
        const today = new Date();
        const back = (days) => iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days));
        const rows = [];
        let balance = 3000;
        const add = (date, amount, movement) => rows.push({ date, month: date.slice(0, 7), movement, details: "", amount, balance: (balance += 1), accountId: "caixabank" });
        add(back(40), -30, "MOVISTAR CUOTA TERMINAL 2 DE 24");
        add(back(10), -30, "MOVISTAR CUOTA TERMINAL 3 DE 24");
        add(back(72), -25, "COMPRA FINANCIADA TIENDA FICTICIA");
        add(back(42), -25, "COMPRA FINANCIADA TIENDA FICTICIA");
        add(back(12), -25, "COMPRA FINANCIADA TIENDA FICTICIA");
        // El mismo día (tope 28) de tres meses seguidos, como en qa1: «hace 63, 33 y 3 días» dejaba dos cargos en el mismo mes del 1 al 3 de un mes que sigue a uno de 31.
        const sameDay = (monthsBack) => iso(new Date(today.getFullYear(), today.getMonth() - monthsBack, Math.min(today.getDate(), 28)));
        add(sameDay(2), -12.99, "NETFLIX FICTICIO");
        add(sameDay(1), -12.99, "NETFLIX FICTICIO");
        add(sameDay(0), -12.99, "NETFLIX FICTICIO");
        baseData.transactions = mergeTransactions(baseData.transactions || [], rows);
        refreshMovementRollups();
        renderDeudaSombra(FinanceCanonicalShadowDebt);
      });
      await expect(card.locator(".som-aviso")).toHaveCount(2);
      await revisar("con avisos");
      // PR-4: la lista plegada de cargos mensuales sin marcar, primero cerrada (ya revisada arriba) y luego abierta.
      await card.locator("#sombraRecurrentes summary").click();
      await expect(card.locator("#sombraRecurrentes li")).toHaveCount(1);
      await revisar("con la lista de cargos sin marcar abierta");
      await card.locator('[data-sombra-respuesta="not-debt"]').first().click();
      await expect(card.locator("#sombraNota")).toContainText("Deshacer");
      await revisar("tras responder");
      await card.locator(".som-calc summary").click();
      await card.locator("#sombraPrecio").fill("1000");
      await card.locator("#sombraPlazos").fill("10");
      await card.locator("#sombraCuota").fill("100");
      await card.locator("#sombraComision").fill("30");
      await card.locator('#sombraForm button[type="submit"]').click();
      await expect(card.locator(".som-tae")).toBeVisible();
      await revisar("calculadora con resultado");
      await card.locator("#sombraPrecio").fill("");
      await card.locator('#sombraForm button[type="submit"]').click();
      await expect(card.locator("#sombraError")).toBeVisible();
      await revisar("calculadora con error");
    });
  });
}

// WP-42: la tarjeta «¿Dónde va el próximo euro?» de Deuda › Plan (antes Deuda › Comparar; TRE-D5b), en claro y en oscuro: vacía, con error de validación, con la escalera completa (los cuatro peldaños), sin veredicto y parcial.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-42 · contraste de la escalera del próximo euro en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Deuda › Plan (desde TRE-D5b): sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#deuda-ruta");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#proxEuroCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#proxEuroCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      const stub = (liquidity) => page.evaluate((liq) => {
        globalThis.accountBalancesFromState = () => ({ total: liq });
        globalThis.cuadroMandosReserve = () => 3000;
        globalThis.canonicalDebtContractRows = () => [{ id: "t1", entity: "Tarjeta Ficticia", type: "Tarjeta", paymentStatus: "active", currentPrincipal: 1000, apr: 21, fiscalDeductionPct: 0 }];
        state.fiscalWithholdingRate = 37;
        state.dividendSpanishSavingsRatePct = 19;
        renderProximoEuro(FinanceCanonicalNextEuro);
      }, liquidity);
      await stub(1000);
      await expect(card.locator("#proxEuroResultado")).toContainText("¿Cuánto hay que colocar?");
      await revisar("vacía");
      await card.locator('#proxEuroForm button[type="submit"]').click();
      await expect(card.locator("#proxEuroError")).toBeVisible();
      await revisar("con error de validación");
      await card.locator("#proxEuroImporte").fill("6000");
      await card.locator("#proxEuroRentabilidad").fill("7");
      await card.locator('#proxEuroForm button[type="submit"]').click();
      await expect(card.locator("[data-peu-rung]")).toHaveCount(4);
      await revisar("escalera completa");
      await card.locator("#proxEuroRentabilidad").fill("");
      await card.locator('#proxEuroForm button[type="submit"]').click();
      await expect(card.locator('[data-peu-rung="invest"]')).toContainText("Sin veredicto");
      await revisar("sin veredicto");
      await stub(null);
      await expect(card.locator(".peu-aviso")).toBeVisible();
      await revisar("parcial");
    });
  });
}

// WP-43: la tarjeta «Puente de previsión» de Plan › Previsión, en claro y en oscuro: vacía, con un solo cierre, con la cascada (relevante y pequeña) y con la tabla abierta.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-43 · contraste del puente de previsión en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      // La tarjeta es del tema clásico desde el 8/11/2026; en el tema nuevo, el puente dentro de «Por qué» (prueba «FX-40 · contraste…»).
      await page.goto("/index.html?tema=clasico#plan");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      await page.locator('[data-plan-tab="prevision"]').click();
      const card = page.locator("#puenteCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#puenteCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await expect(card.locator("#puenteCuerpo")).toContainText("Todavía no hay ninguna previsión congelada");
      await revisar("vacía");
      const freezeWith = (month, tweak) => page.evaluate(({ month, tweak }) => {
        const engine = FinanceCanonicalForecastBridge;
        const series = JSON.parse(JSON.stringify(canonicalScenarioResults.base.forecast.series));
        const year = Number(series[0].monthKey.slice(0, 4));
        let shift = 0;
        if (tweak) series.forEach((row) => {
          if (row.monthKey === `${year}-12`) { row.totals.outflowsBeforeSaving += tweak; row.components.outflow.project = tweak; shift -= tweak; }
          if (row.monthKey >= `${year}-12`) row.totals.closingLiquidity += shift;
        });
        const result = engine.freezeYearEnd({ monthKey: `${year}-${month}`, closedAt: `${year}-${month}-28T10:00:00Z`, series, actuals: { income: 5000, recurring: 4250, debt: 480 } });
        puenteSave(engine.upsert(puenteLoad(), result.snapshot));
        renderPuentePrevision(engine);
      }, { month, tweak });
      await freezeWith("08", 0);
      await expect(card.locator('[data-estado="vacio"]')).toContainText("Falta un segundo cierre");
      await revisar("un solo cierre");
      await freezeWith("09", 1000);
      await expect(card.locator(".pte-frase")).toBeVisible();
      await revisar("cascada relevante");
      await card.locator(".pte-tabla summary").click();
      await revisar("tabla abierta");
      await freezeWith("10", 1000);
      await expect(card.locator(".pte-frase")).toContainText("no cambia");
      await revisar("sin cambio");
    });
  });
}

// WP-44: la tarjeta «Calma, cobertura y exposición» de Inversión › Cartera, en claro y en oscuro: sin serie, con la caída (nivel alto, sin política firmada), con cobertura y con un depósito por encima del límite.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-44 · contraste de calma, cobertura y exposición en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Inversión › Cartera: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#inversion-cartera");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#calmaCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#calmaCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await expect(card.locator("#calmaCaida")).toContainText("Todavía no hay serie");
      await revisar("sin serie");
      await card.locator("#calmaTasa").fill("20");
      await card.locator('#calmaForm button[type="submit"]').click();
      await expect(card.locator("#calmaError")).toBeVisible();
      await revisar("con error de validación");
      await page.evaluate(() => {
        const iso = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return isoLocalDate(d); };
        scenarioSettings.portfolioPositions = [{ id: "cal-a", type: "fondo", label: "Fondo de prueba", quantity: 0, costBasis: 1000, currentValue: 700, asOf: iso(-10), acquisitionDate: iso(-400), provenance: "declared", contributions: [{ id: "c1", date: iso(-55), amount: 300, quantity: 0 }] }];
        scenarioSettings.assets = [{ id: "cal-local", type: "inmueble", label: "Local de prueba", value: 100000, monthlyRentIncome: 300, provenance: "declared" }];
        saveScenarioSettings();
        savePortfolioValuations({ valuations: [
          { date: iso(-100), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 1000, cost: 1000 }] },
          { date: iso(-40), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 1200, cost: 1300 }] },
          { date: iso(-10), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 700, cost: 1300 }] },
        ], timings: [] });
        globalThis.accountBalancesFromState = () => ({ caixa: 150000, mediolanum: 90000, total: 240000 });
        renderCalmaCobertura(FinanceCanonicalCalmCoverage);
      });
      await card.locator("#calmaTasa").fill("4");
      await card.locator("#calmaTitulares-caixa").fill("1");
      await card.locator('#calmaForm button[type="submit"]').click();
      await expect(card.locator("#calmaCaida .cal-cifra")).toBeVisible();
      await expect(card.locator("#calmaDepositos .cal-aviso")).toBeVisible();
      await revisar("caída, cobertura y depósito por encima del límite");
      await page.evaluate(() => {
        const iso = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return isoLocalDate(d); };
        savePortfolioValuations({ valuations: [
          { date: iso(-200), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 1000, cost: 1000 }] },
          { date: iso(-150), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 1200, cost: 1300 }] },
          { date: iso(-100), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 700, cost: 1300 }] },
        ], timings: [] });
        renderCalmaCobertura(FinanceCanonicalCalmCoverage);
      });
      await expect(card.locator("#calmaCaida .cal-aviso").first()).toContainText("La última valoración es del");
      await revisar("valoración antigua");
    });
  });
}

// WP-45: la tarjeta «Frescura de tus datos y qué hacer primero» de Registrar › Saldos, en claro y en oscuro: con datos antiguos y cola, con tiempos medidos y con lo no estimable.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-45 · contraste de la frescura y la cola de datos en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Registrar › Saldos: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#registrar");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#datosCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#datosCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      const stub = (opts) => page.evaluate(({ balanceAge, mode, statementAge, pending, pulse, positions }) => {
        const iso = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return isoLocalDate(d); };
        state.balanceMode = mode;
        state.balanceDate = iso(-balanceAge);
        globalThis.canonicalLedgerTransactions = () => (statementAge === null ? [] : [{ date: iso(-statementAge) }]);
        globalThis.expectedMovementsResult = () => ({ status: "ok", items: Array.from({ length: pending }, (_, i) => ({ id: `p${i}`, plannedAmount: 100 })), overflow: 0 });
        globalThis.readBalancePulseTimes = () => ({ times: pulse.map((seconds) => ({ seconds })) });
        scenarioSettings.portfolioPositions = positions ? [{ id: "dat-a", type: "fondo", label: "Fondo de prueba", quantity: 0, costBasis: 1000, currentValue: 1000, asOf: iso(-50), acquisitionDate: iso(-400), provenance: "declared" }] : [];
        renderDatosCola(FinanceCanonicalDataQueue);
      }, opts);
      await stub({ balanceAge: 0, mode: "manual", statementAge: 0, pending: 0, pulse: [], positions: false });
      await expect(card.locator("[data-dat-ficha]")).toHaveCount(6);
      await revisar("todo al día");
      await stub({ balanceAge: 10, mode: "manual", statementAge: 6, pending: 3, pulse: [], positions: true });
      await expect(card.locator(".dat-plan")).toContainText("Con 3 minutos hoy");
      await revisar("datos antiguos y cola");
      await stub({ balanceAge: 10, mode: "manual", statementAge: 6, pending: 3, pulse: [12, 18, 30], positions: true });
      await expect(card.locator('[data-dat-tarea="balances"]')).toContainText("medido");
      await revisar("con tiempos medidos");
      await stub({ balanceAge: 10, mode: "auto", statementAge: null, pending: 0, pulse: [], positions: true });
      await expect(card.locator("h4", { hasText: "Sin estimar" })).toBeVisible();
      await revisar("solo lo no estimable");
    });
  });
}

// WP-46: la tarjeta «Patrimonio neto: serie y proyección» de Inversión › Cartera, en claro y en oscuro: sin cierres, con 2, con la serie, con la proyección sin supuestos y con los tres escenarios y la tabla abierta.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-46 · contraste del patrimonio neto en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Inversión › Cartera: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#inversion-cartera");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#patrimonioCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#patrimonioCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await page.evaluate(() => {
        scenarioSettings.assets = [{ id: "pat-casa", type: "inmueble", label: "Vivienda de prueba", value: 150000, provenance: "declared" }, { id: "pat-cuenta", type: "cuenta", label: "Cuenta vieja", value: 3000, provenance: "declared" }];
        scenarioSettings.portfolioPositions = [{ id: "pat-a", type: "fondo", label: "Fondo de prueba", quantity: 0, costBasis: 18000, currentValue: 20000, asOf: "2026-10-01", acquisitionDate: "2025-01-01", provenance: "declared" }];
        saveScenarioSettings();
        globalThis.accountBalancesFromState = () => ({ caixa: 6000, mediolanum: 4000, total: 10000 });
        globalThis.totalDebtOutstanding = () => 12000;
        renderPatrimonio(FinanceCanonicalNetWorth);
      });
      await expect(card.locator("#patrimonioSerie")).toContainText("Todavía no hay ninguna foto");
      await revisar("sin cierres");
      const snap = (month, cash) => page.evaluate(({ month, cash }) => { recordPatrimonioSnapshot(month, `${month}-28T10:00:00Z`, { total: cash }); renderPatrimonio(FinanceCanonicalNetWorth); }, { month, cash });
      await snap("2026-08", 9000);
      await snap("2026-09", 9500);
      await expect(card.locator("#patrimonioSerie")).toContainText("llevas 2");
      await revisar("con 2 cierres");
      await snap("2026-10", 10500);
      await expect(card.locator("#patrimonioSerie .ck-figure")).toHaveCount(1);
      await expect(card.locator("#patrimonioProyeccion .pat-aviso")).toBeVisible();
      await revisar("serie y proyección sin supuestos");
      const set = (id, value) => card.locator(`#${id}`).fill(String(value));
      await set("patrimonioRend-low", 1); await set("patrimonioReval-low", 0);
      await set("patrimonioRend-base", 4); await set("patrimonioReval-base", 2);
      await set("patrimonioRend-high", 7); await set("patrimonioReval-high", 4);
      await set("patrimonioObjetivo", 200000);
      await card.locator('#patrimonioForm button[type="submit"]').click();
      await expect(card.locator("#patrimonioProyeccion .ck-frase")).toContainText("estaría entre");
      await card.locator("#patrimonioProyeccion .ck-tabla summary").click();
      await revisar("tres escenarios y tabla abierta");
      await card.locator("#patrimonioRend-low").fill("80");
      await card.locator('#patrimonioForm button[type="submit"]').click();
      await expect(card.locator("#patrimonioError")).toBeVisible();
      await revisar("con error de validación");
    });
  });
}

// WP-47: la tarjeta «Repartir la nómina» de Plan › Mes (antes Deuda › Comparar; TRE-D5b), en claro y en oscuro: vacía, con el reparto (filas, steppers, avisos), con un aviso de tope y con el borrador guardado.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-47 · contraste del reparto de la nómina en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Mes (desde TRE-D5b): sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#plan");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#nominaCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#nominaCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await revisar("vacía");
      await page.evaluate(() => {
        globalThis.accountBalancesFromState = () => ({ total: 4000 });
        globalThis.cuadroMandosReserve = () => 3000;
        globalThis.canonicalDebtContractRows = () => [{ id: "t1", entity: "Tarjeta Ficticia", type: "Tarjeta", paymentStatus: "active", currentPrincipal: 400, apr: 21, fiscalDeductionPct: 0 }, { id: "p1", entity: "Préstamo Ficticio", type: "Préstamo", paymentStatus: "active", currentPrincipal: 5000, apr: 3, fiscalDeductionPct: 0 }];
        state.fiscalWithholdingRate = 37;
        const original = nominaConfirmed;
        globalThis.nominaConfirmed = (today) => original(today, (label) => /Ingreso Persona A/.test(label));
        globalThis.nominaHeadroom = () => ({ headroom: 1200, floor: 1500, lowest: 2700, staleDays: 2, declared: false, quality: "wide" });
        const month = monthByKey(isoLocalDate(new Date()).slice(0, 7));
        actualsForKind("income")[actualKeyForRow(planningSectionsForMonth("income", month)[0].rows[0], month)] = 3000;
        renderNominaReparto(FinanceCanonicalPayrollSplit);
      });
      await expect(card.locator("[data-nom-row]")).toHaveCount(6);
      await revisar("con el reparto");
      await card.locator('[data-nom-row="pension"] [data-nom-step="50"]').click();
      await expect(card.locator(".nom-nota")).toBeVisible();
      await revisar("con aviso de tope");
      await card.locator('[data-nom-row="pension"] [data-nom-step="-50"]').click();
      await revisar("con dinero sin repartir");
      await card.locator('[data-nom-action="aplicar"]').click();
      await expect(card.locator("[data-nom-draft]")).toHaveCount(1);
      await revisar("con el borrador guardado");
      await card.locator("input[data-nom-done]").first().check();
      await revisar("con una transferencia hecha");
    });
  });
}

// WP-48: la tarjeta «Libro de operaciones» de Inversión › Cartera, en claro y en oscuro: vacía, con el libro, con el editor (y su error), con el «antes / después» y con una venta sin lotes.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-48 · contraste del libro de operaciones en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Inversión › Cartera: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#inversion-cartera");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#opsCard");
      await expect(card).toBeAttached({ timeout: 15000 });
      await card.scrollIntoViewIfNeeded();
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#opsCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await revisar("vacía");
      await page.evaluate(() => {
        saveIv1PositionsList([{ id: "A", type: "fondo", label: "Fondo A", provenance: "manual", asOf: "2026-09-01", acquisitionDate: "2020-01-10", quantity: 100, costBasis: 10000, currentValue: 5200, contributions: [{ id: "c1", date: "2021-06-01", amount: 6000, quantity: 50 }, { id: "c2", date: "2022-01-01", amount: 500, quantity: 0 }], disposals: [{ id: "s1", date: "2026-03-01", quantitySold: 120, saleProceeds: 15000 }] }]);
        renderIv1PositionList();
      });
      await expect(card.locator("[data-ops-row]")).toHaveCount(4);
      await revisar("con el libro");
      await card.locator('[data-ops-row="c1"] [data-ops-action="edit"]').click();
      await revisar("con el editor");
      await card.locator("#opsFecha").fill("");
      await card.locator('#opsForm button[type="submit"]').click();
      await expect(card.locator("#opsError")).toBeVisible();
      await revisar("con error de validación");
      await card.locator("#opsFecha").fill("2026-06-01");
      await card.locator('#opsForm button[type="submit"]').click();
      await expect(card.locator(".ops-aviso-fuerte")).toBeVisible();
      await revisar("con una venta sin lotes");
      await card.locator('[data-ops-action="cancel"]').click();
      await card.locator('[data-ops-row="s1"] [data-ops-action="edit"]').click();
      await card.locator("#opsImporte").fill("14000");
      await card.locator('#opsForm button[type="submit"]').click();
      await expect(card.locator(".ops-cambios")).toBeVisible();
      await revisar("con el antes y después");
    });
  });
}

// WP-49: la tarjeta «Mapa anual de pagos grandes» de Plan › Previsión, en claro y en oscuro: con solo la Renta sin importe, con pagos de todos los estados (sin reserva, reservado, financiado, vacío) y con un detalle abierto.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-49 · contraste del mapa de pagos grandes en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#plan");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      await page.locator('[data-plan-tab="prevision"]').click();
      await abrirHerramientasPrevision(page);
      const card = page.locator("#mapaPagosCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#mapaPagosCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await expect(card.locator("#mapaPagosCuerpo")).toContainText("ninguno con importe conocido");
      await revisar("solo la Renta, sin importe");
      await page.evaluate(() => {
        const at = (offset, day = 5) => { const date = addMonths(new Date(), offset); return { key: monthKey(date), iso: `${monthKey(date)}-${String(day).padStart(2, "0")}` }; };
        insurancePolicies().push({ id: "ax-hogar", name: "Seguro del hogar", renewalDate: at(3).iso, premium: 410 });
        saveScenarioSettings();
        customPlanningRows.push({ id: "ax-ibi", custom: true, kind: "expense", sectionName: "Gastos fijos", label: "IBI", monthKey: at(5).key, plannedValue: 900 });
        const goal = (id, name, target, targetDate, saved) => ({ id, name, type: "project", target, targetDate, status: "active", contributions: saved ? [{ id: `${id}-c`, amount: saved, date: "2026-01-01", label: "Ahorro" }] : [] });
        saveP2State({ ...p2State(), goals: [goal("ax-coche", "Coche", 8000, at(4, 28).iso, 8000), goal("ax-reforma", "Reforma", 2500, at(7, 10).iso, 600), goal("ax-dentista", "Dentista", 800, at(2, 10).iso, 0)] });
        renderMapaPagos(FinanceCanonicalLargePayments);
      });
      await expect(card.locator(".mpg-item")).toHaveCount(6);
      await expect(card.locator(".mpg-estado-financiado")).toBeVisible();
      await expect(card.locator(".mpg-estado-parcial")).toBeVisible();
      await expect(card.locator(".mpg-estado-sin-reserva").first()).toBeVisible();
      await expect(card.locator(".mpg-estado-vacio")).toBeVisible();
      await revisar("todos los estados");
      await card.locator(".mpg-item summary").first().click();
      await revisar("con un detalle abierto");
      await card.locator(".mpg-tabla summary").click();
      await revisar("tabla abierta");
    });
  });
}

// WP-50: la tarjeta «Vivienda y local por índice» de Inversión › Cartera, en claro y en oscuro: vacía, con inmuebles sin índice, con la estimación activada y el LTV, con un aviso de validación y con un inmueble sin índice de su trimestre.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-50 · contraste de la vivienda y el local por índice en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Inversión › Cartera: sin fallos de contraste ni de accesibilidad en ninguno de sus estados", async ({ page }) => {
      await page.goto("/index.html#inversion-cartera");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const card = page.locator("#indiceViviendaCard");
      await expect(card).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#indiceViviendaCard").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await expect(card.locator('[data-estado="vacio"]')).toContainText("No hay ninguna vivienda ni local registrado");
      await revisar("vacía");
      await page.evaluate(() => {
        scenarioSettings.assets = [
          { id: "ax-casa", type: "inmueble", label: "Vivienda", value: 300000, asOf: "2025-05-10", provenance: "declared" },
          { id: "ax-local", type: "inmueble", label: "Local", value: 200000, asOf: "2025-11-20", provenance: "declared" },
        ];
        saveScenarioSettings();
        globalThis.canonicalDebtContractRows = () => [{ type: "Hipoteca", entity: "Banco", currentPrincipal: 150000 }];
        renderIndiceVivienda(FinanceCanonicalIndexValuation);
      });
      await expect(card.locator(".ivi-inmueble")).toHaveCount(2);
      await revisar("inmuebles sin índice");
      await card.locator("[data-ivi-add-series] button").click();
      await expect(card.locator("[data-ivi-add-series] [data-ivi-error]")).toContainText("Ponle un nombre");
      await revisar("con un aviso de validación");
      await page.evaluate(() => {
        indiceViviendaSave(FinanceCanonicalIndexValuation.normalizeStore({ series: [{ id: "serie-1", label: "IPV prueba", points: [{ quarter: "2025-T2", value: 165 }, { quarter: "2026-T2", value: 180 }] }], links: { "ax-casa": { seriesId: "serie-1", useEstimate: true }, "ax-local": { seriesId: "serie-1", useEstimate: false } } }));
        renderIndiceVivienda(FinanceCanonicalIndexValuation);
      });
      await expect(card.locator(".ivi-chip")).toBeVisible();
      await expect(card.locator(".ivi-ltv")).toContainText("con el estimado");
      await revisar("con la estimación activada, el LTV y un inmueble sin índice de su trimestre");
    });
  });
}

// WP-51: el panel «Cómo he leído este fichero» de Registrar › Importar extracto, en claro y en oscuro: con avisos y filas con error, y con la lectura fallida (estado de error y columnas sin papel).
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-51 · contraste del panel de lectura de extracto en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Registrar › Importar extracto: sin fallos de contraste ni de accesibilidad con avisos, errores y lectura fallida", async ({ page }) => {
      await page.goto("/index.html#registrar");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      await page.click('[data-registrar-tab="import"]');
      await abrirAsistenteDeSiempre(page);
      await expect(page.locator("#registrarImportFileInput")).toBeAttached({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#registrarImportPanel").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await page.setInputFiles("#registrarImportFileInput", { name: "a.csv", mimeType: "text/csv", buffer: Buffer.from("Titulo\nFecha;Concepto;Importe;Saldo\n03/04/2026;A;-10,00;90,00\n05/06/2026;B;12abc;85,00\n07/06/2026;C;1.000,00;1.085,00\n") });
      await expect(page.locator("#registrarImportPanel .epf")).toBeVisible({ timeout: 15000 });
      await expect(page.locator("#registrarImportPanel .epf-errores")).toBeVisible();
      await revisar("con avisos y filas con error");
      await page.click("#registrarImportReplaceFile");
      await page.setInputFiles("#registrarImportFileInput", { name: "b.csv", mimeType: "text/csv", buffer: Buffer.from("25/09/2026;SUPER;-12,50;100,00\n26/09/2026;LUZ;-60,00;40,00\n") });
      await expect(page.locator("#registrarImportPanel .epf")).toContainText("No he podido leer el fichero");
      await revisar("con la lectura fallida y las columnas sin papel");
    });
  });
}

// WP-53: el candidato del paso 3 de Importar extracto cuando es algo anotado a mano (captura rápida), en claro y en oscuro: la tarjeta con las dos filas, el motivo y las dos decisiones (con y sin decidir).
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-53 · contraste del candidato «anotado a mano» en el paso 3 en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Registrar › Importar extracto › duplicados: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.goto("/index.html#registrar");
      await page.waitForFunction(() => typeof handleE17QuickCapture === "function");
      const today = await page.evaluate(() => isoLocalDate(new Date()));
      await page.evaluate((date) => handleE17QuickCapture({ e17CreateAmount: "23.4", e17CreateConcept: "Mercadona", e17CreateKind: "expense", e17CreateDate: date }), today);
      await page.click('[data-registrar-tab="import"]');
      await abrirAsistenteDeSiempre(page);
      await expect(page.locator("#registrarImportFileInput")).toBeAttached({ timeout: 15000 });
      const fecha = today.split("-").reverse().join("/");
      await page.setInputFiles("#registrarImportFileInput", { name: "a.csv", mimeType: "text/csv", buffer: Buffer.from(`Fecha;Concepto;Importe;Saldo\n${fecha};COMPRA TARJ. 4412 MERCADONA SA;-23,40;976,60\n${fecha};FARMACIA LOPEZ;-23,40;953,20\n`) });
      await page.selectOption("#registrarImportAccount", "CaixaBank");
      await page.$eval("#registrarImportNext", (button) => button.click());
      for (let index = 0; index < 5; index += 1) {
        const pending = await page.evaluate(() => { const button = document.querySelector('[data-datos-importar-classify="ignorar"]:not(.is-active)'); button?.click(); return Boolean(button); });
        if (!pending) break;
      }
      await page.$eval("#registrarImportNext", (button) => button.click());
      await expect(page.locator("#registrarImportPanel [data-captura-duplicado]").first()).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#registrarImportPanel").analyze();
      expect(fmt(results), `con candidatos sin decidir: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
    });
  });
}

// WP-29: la carta del mes en Cierre, en claro y en oscuro, como borrador (mes abierto) y firmada con «Cartas anteriores» desplegadas.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-29 · contraste de la carta del mes en Cierre en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Cierre › carta del mes: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 2, 9, 0, 0) });
      await page.goto("/index.html#cierre");
      // También renderCierre (views/cierre.js, que se descarga al visitar Cierre): el título ya viene en el HTML y recordCartaMes se carga
      // al arrancar, así que sin esperarla la prueba podía llamar a renderCierre antes de que llegara (11/11/2026, al sumar un script).
      await page.waitForFunction(() => typeof recordCartaMes === "function" && typeof renderCierre === "function" && document.querySelector("#cierreTitle")?.textContent.trim().length > 3, null, { timeout: 20000 });
      await page.evaluate(() => {
        const month = cuadroMandosAllMonths().find((item) => item.key === "2026-10");
        const rows = planMesCollect(month);
        const set = (entry, value) => { (entry.kind === "income" ? incomeActuals : expenseActuals)[actualKeyForRow(entry.row, month)] = value; };
        rows.income.forEach((entry) => { if (entry.planned) set(entry, entry.planned); });
        rows.expense.filter((entry) => entry.planned).forEach((entry, index) => set(entry, index === 0 ? entry.planned + 180 : entry.planned));
        renderCierre();
      });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await expect(page.locator("#cartaMes")).toContainText("borrador");
      await page.mouse.move(0, 0);
      const draft = await new AxeBuilder({ page }).include("#cartaMes").analyze();
      expect(fmt(draft), `borrador: ${fmt(draft).slice(0, 5).join("\n")}`).toEqual([]);
      // Firmada, con una carta anterior desplegada.
      await page.evaluate(() => {
        recordCartaMes("2026-09", "2026-10-02T09:00:00.000Z", null); // sin partidas en septiembre: no escribe nada, no rompe
        const store = FinanceCanonicalMonthLetter.upsert(JSON.parse(storageGet(storageKey("month-letters"), "[]")), FinanceCanonicalMonthLetter.toRecord({ calculable: true, monthKey: "2026-09", text: "Septiembre cierra con 400 € de margen, tal como se preveía. Se basa en las 6 partidas, todas con real.", words: 17, summary: { plannedNet: 400, realNet: 400, diffNet: 0, total: 6, withReal: 6 } }, { closedAt: "2026-10-02T09:00:00.000Z" }));
        storageSet(storageKey("month-letters"), JSON.stringify(store));
        // La carta de septiembre solo se lista si septiembre está firmado (una carta de un mes reabierto no vale).
        const september = FinanceCanonicalMonthClose.closeMonth(appStatePayload(), "2026-09", { id: "axe29-sep", closedAt: "2026-10-02T09:00:00.000Z", reason: "axe" });
        monthClosures = september.monthClosures;
        const payload = FinanceCanonicalMonthClose.closeMonth(appStatePayload(), "2026-10", { id: "axe29", closedAt: "2026-11-02T09:00:00.000Z", reason: "axe" });
        monthClosures = payload.monthClosures;
        recordCartaMes("2026-10", "2026-11-02T09:00:00.000Z", null);
        renderCierre();
      });
      await expect(page.locator("#cartaMes")).toContainText("Escrita al firmar el cierre");
      await page.locator("#cartaMes summary").click();
      await expect(page.locator("#cartaMes")).toContainText("Septiembre cierra con 400");
      await page.mouse.move(0, 0);
      const signed = await new AxeBuilder({ page }).include("#cartaMes").analyze();
      expect(fmt(signed), `firmada: ${fmt(signed).slice(0, 5).join("\n")}`).toEqual([]);
    });
  });
}

// WP-34: la revisión base cero en Plan › Partidas, en claro y en oscuro: una partida con propuesta y aviso de «¿sigue existiendo?», el aviso de cambios preparados y la lista de ya revisadas desplegada.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-34 · contraste de la revisión base cero en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Partidas › revisión base cero: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2027, 0, 12, 9, 0, 0) });
      await page.goto("/index.html#planificacion-partidas");
      await page.waitForFunction(() => typeof renderBaseCero === "function" && document.querySelector("#baseCeroResumen")?.textContent.includes("partidas"), null, { timeout: 20000 });
      await page.locator("#baseCeroCard > summary").click();
      await page.evaluate(() => {
        [860, 880, 850, 870, 865, 875].forEach((value, index) => { expenseActuals[`expense-home|2026-${String(7 + index).padStart(2, "0")}`] = value; });
        applicationRenderRevision += 1;
        baseCeroState.key = "expense|expense-home";
        renderBaseCero(FinanceCanonicalZeroBase);
      });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await expect(page.locator('#baseCero [data-bc="ajustar"]')).toBeVisible();
      await page.mouse.move(0, 0);
      const first = await new AxeBuilder({ page }).include("#baseCeroCard").analyze();
      expect(fmt(first), `con propuesta: ${fmt(first).slice(0, 5).join("\n")}`).toEqual([]);
      // Con un ajuste preparado, el aviso de cambios y una partida mantenida en la lista de ya revisadas.
      await page.locator('#baseCero [data-bc="ajustar"]').click();
      await page.locator('#baseCero [data-bc="mantener"]').click();
      await page.locator("#baseCero .bc-hechas summary").click();
      await expect(page.locator("#baseCero .bc-pendiente")).toBeVisible();
      await page.mouse.move(0, 0);
      const second = await new AxeBuilder({ page }).include("#baseCeroCard").analyze();
      expect(fmt(second), `con cambios preparados y revisadas: ${fmt(second).slice(0, 5).join("\n")}`).toEqual([]);
    });
  });
}

// WP-35: la previsión en capas y los ingresos con certeza en Plan › Previsión, en claro y en oscuro: la barra con patrón y su leyenda, un ingreso incierto con su chip y su probabilidad, y las listas desplegadas.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-35 · contraste de la previsión en capas en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión › capas: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 9, 12, 9, 0, 0) });
      await page.goto("/index.html#prevision");
      await page.waitForFunction(() => typeof renderCapasPrevision === "function" && document.querySelector("#capasResumen"), null, { timeout: 20000 });
      await page.locator("#capasCard > summary").click();
      await expect(page.locator("#capas .cp-barra")).toBeVisible({ timeout: 15000 });
      await page.locator("#capas summary", { hasText: "Ingresos: certeza de cada uno" }).click();
      await page.locator("#capas .cp-ingreso", { hasText: "Ingreso Persona B" }).locator("[data-capa-nivel]").selectOption("incierto");
      await page.locator("#capas summary", { hasText: "Gastos: en qué capa está cada partida" }).click();
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await expect(page.locator("#capas .cp-chip", { hasText: "Incierto 50 %" })).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#capasCard").analyze();
      expect(fmt(results), `capas: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
    });
  });
}

// WP-38 PR-2: el aviso del plan B en Cierre, en claro y en oscuro, en cada nivel (salta, borrador, sin disparar, no se puede vigilar).
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-38 · contraste del aviso del plan B en Cierre en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#cierre: sin fallos de contraste ni de accesibilidad dentro del aviso, en cada nivel", async ({ page }) => {
      await page.goto("/index.html#cierre");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const niveles = [
        ["salta, firmado", { trigger: { mode: "amount", amount: 99999999, consecutive: 2, horizon: 6 }, actions: [{ kind: "cut-discretionary", pct: 20, months: 3 }, { kind: "credit-line", amount: 1500 }], signed: true }, "triggered"],
        ["salta, borrador", { trigger: { mode: "amount", amount: 99999999, consecutive: 2, horizon: 6 }, actions: [{ kind: "cut-discretionary", pct: 20, months: 3 }], signed: false }, "triggered"],
        ["sin disparar", { trigger: { mode: "amount", amount: 1, consecutive: 2, horizon: 6 }, actions: [{ kind: "cut-discretionary", pct: 20, months: 3 }], signed: true }, "ok"],
        ["no se puede vigilar", { trigger: { mode: "amount", amount: 5000, consecutive: 2, horizon: 6 }, actions: [], signed: false }, "incomplete"],
      ];
      for (const [etiqueta, plan, estado] of niveles) {
        await page.evaluate(({ trigger, actions, signed }) => {
          const engine = FinanceCanonicalContingencyPlan;
          let value = engine.normalizePlan({ trigger, actions });
          if (signed) value = engine.sign(value, { signers: ["Ana", "Luis"], today: "2026-10-13" }).plan;
          storageSet(storageKey("contingency-plan"), JSON.stringify(value));
        }, plan);
        await page.reload();
        const aviso = page.locator("#planBAviso");
        await expect(aviso.locator("[data-planb-aviso-status]")).toHaveAttribute("data-planb-aviso-status", estado, { timeout: 15000 });
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#planBAviso").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      }
    });
  });
}


// WP-39 PR-2: la política al registrar una compra o venta (bloque en «Qué cambia si guardas», con y sin motivo pedido) y la constancia en la tarjeta de la política, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-39 · contraste de la política al registrar en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Inversión › Cartera y Rebalanceo: sin fallos de contraste ni de accesibilidad en el aviso, el motivo y la constancia", async ({ page }) => {
      await page.goto("/index.html#inversion-cartera");
      await page.reload();
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      await expect(page.locator("#opsCard")).toBeAttached({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await page.evaluate(() => {
        saveIv1PositionsList([
          { id: "A", type: "fondo", label: "Fondo A ficticio", provenance: "manual", asOf: "2026-10-01", acquisitionDate: "2020-01-10", quantity: 100, costBasis: 7000, currentValue: 8000, contributions: [], disposals: [] },
          { id: "D", type: "accion", label: "Acción D ficticia", provenance: "manual", asOf: "2026-10-01", acquisitionDate: "2021-01-10", quantity: 10, costBasis: 1500, currentValue: 2000, contributions: [], disposals: [] },
          { id: "C", type: "cripto", label: "Cripto C ficticia", provenance: "manual", asOf: "2026-10-01", acquisitionDate: "2024-01-10", quantity: 1, costBasis: 100, currentValue: 100, contributions: [], disposals: [] },
        ]);
        renderIv1PositionList();
        const engine = FinanceCanonicalInvestmentPolicy;
        const draft = engine.normalizePolicy({ purpose: { text: "jubilación", horizonYears: 20 }, allocation: { targets: { fondo: 80, accion: 20 }, bandPct: 5 }, contribution: { mode: "fixed", monthly: 300 }, exclusions: { noCrypto: true }, drawdown: { at20: "keep-contributing", at35: "hold" }, review: { everyMonths: 12 } });
        politicaSave(engine.sign(draft, { signers: ["Ana", "Luis"], today: "2026-10-13" }).policy);
      });
      const body = page.locator("#opsCuerpo");
      // Contradice (motivo obligatorio, con su error visible).
      await body.locator("#opsPosicion").selectOption("C");
      await body.locator('[data-ops-action="add-buy"]').click();
      await body.locator("#opsFecha").fill("2026-10-10");
      await body.locator("#opsImporte").fill("500");
      await body.locator('#opsForm button[type="submit"]').click();
      await expect(body.locator('[data-ops-politica="contradicts"]')).toBeVisible();
      await body.locator('[data-ops-action="save"]').click();
      await expect(body.locator("#opsMotivoError")).toBeVisible();
      await page.mouse.move(0, 0);
      const contradice = await new AxeBuilder({ page }).include("#opsCuerpo").analyze();
      expect(fmt(contradice), `contradice: ${fmt(contradice).slice(0, 5).join("\n")}`).toEqual([]);
      // Se registra con motivo y se mira la constancia en la tarjeta de la política.
      await body.locator("#opsMotivo").fill("Prueba pequeña");
      await body.locator('[data-ops-action="save"]').click();
      await expect(page.locator("#undoToastMessage")).toContainText("Operación añadida");
      // Un «ojo»: venta sin saber la caída.
      await body.locator("#opsPosicion").selectOption("A");
      await body.locator('[data-ops-action="add-sell"]').click();
      await body.locator("#opsFecha").fill("2026-10-11");
      await body.locator("#opsUnidades").fill("1");
      await body.locator("#opsImporte").fill("120");
      await body.locator('#opsForm button[type="submit"]').click();
      await expect(body.locator('[data-ops-politica="warns"]')).toBeVisible();
      await page.mouse.move(0, 0);
      const ojo = await new AxeBuilder({ page }).include("#opsCuerpo").analyze();
      expect(fmt(ojo), `ojo: ${fmt(ojo).slice(0, 5).join("\n")}`).toEqual([]);
      await page.goto("/index.html#inversion-rebalanceo");
      const card = page.locator("#politicaCard");
      await expect(card.locator("[data-politica-constancia]")).toBeVisible({ timeout: 15000 });
      await card.locator(".pol-constancia-lista summary").click();
      await page.mouse.move(0, 0);
      const constancia = await new AxeBuilder({ page }).include("#politicaCard").analyze();
      expect(fmt(constancia), `constancia: ${fmt(constancia).slice(0, 5).join("\n")}`).toEqual([]);
    });
  });
}

// Bloque D (15-oct-2026): Cierre con el asistente, las listas de comprobación y los cuatro avisos
// (plan B, deuda en la sombra, puente, calma) a la vez, en claro y en oscuro y en ancho de escritorio
// y de móvil. Los avisos ya estaban limpios; lo que fallaba era el asistente (pasos bloqueados con
// opacity), las listas de comprobación y la nota ámbar: se corrigió en cierre-a11y.css.
for (const scheme of ["light", "dark"]) {
  test.describe(`Bloque D · contraste de Cierre con los cuatro avisos en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Cierre con datos: sin fallos de contraste ni de accesibilidad, en 1280 y en 390", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 2, 9, 0, 0) });
      await page.goto("/index.html#cierre");
      await page.waitForFunction(() => typeof renderCierre === "function" && typeof puenteSave === "function" && document.querySelector("#cierreTitle")?.textContent.trim().length > 3, null, { timeout: 20000 });
      await page.evaluate(() => {
      const iso = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return isoLocalDate(d); };
      // Plan B firmado y que salta.
      const plan = FinanceCanonicalContingencyPlan;
      let p = plan.normalizePlan({ trigger: { mode: "amount", amount: 99999999, consecutive: 2, horizon: 6 }, actions: [{ kind: "cut-discretionary", pct: 20, months: 3 }, { kind: "credit-line", amount: 1500 }] });
      p = plan.sign(p, { signers: ["Ana", "Luis"], today: "2026-10-13" }).plan;
      storageSet(storageKey("contingency-plan"), JSON.stringify(p));
      // Deuda en la sombra.
      const rows = [];
      let balance = 3000;
      const add = (date, amount, movement) => rows.push({ date, month: date.slice(0, 7), movement, details: "", amount, balance: (balance += 1), accountId: "caixabank" });
      const back = (days) => { const d = new Date(); d.setDate(d.getDate() - days); return isoLocalDate(d); };
      add(back(40), -30, "MOVISTAR CUOTA TERMINAL 2 DE 24");
      add(back(10), -30, "MOVISTAR CUOTA TERMINAL 3 DE 24");
      add(back(8), -49.9, "KLARNA PAGO 2 DE 3");
      baseData.transactions = mergeTransactions([], rows);
      refreshMovementRollups();
      // Puente con un cambio relevante.
      const bridge = FinanceCanonicalForecastBridge;
      const series = JSON.parse(JSON.stringify(canonicalScenarioResults.base.forecast.series));
      const year = Number(series[0].monthKey.slice(0, 4));
      const first = bridge.freezeYearEnd({ monthKey: `${year}-09`, closedAt: `${year}-10-02T10:00:00Z`, series, actuals: null });
      const amount = Math.max(1, Math.round(Math.abs(first.snapshot.yearEndLiquidity) * 30 / 100));
      const worse = JSON.parse(JSON.stringify(series));
      let shift = 0;
      worse.forEach((row) => {
        if (row.monthKey === `${year}-12`) { row.totals.outflowsBeforeSaving += amount; row.components.outflow.project = (row.components.outflow.project || 0) + amount; shift -= amount; }
        if (row.monthKey >= `${year}-12`) row.totals.closingLiquidity += shift;
      });
      const second = bridge.freezeYearEnd({ monthKey: `${year}-10`, closedAt: `${year}-11-02T10:00:00Z`, series: worse, actuals: null });
      puenteSave(bridge.upsert(bridge.upsert([], first.snapshot), second.snapshot));
      // Calma en caídas: tres valoraciones y una caída del 41 %.
      scenarioSettings.portfolioPositions = [{ id: "cal-a", type: "fondo", label: "Fondo de prueba", quantity: 0, costBasis: 1000, currentValue: 700, asOf: iso(-10), acquisitionDate: iso(-400), provenance: "declared", contributions: [] }];
      saveScenarioSettings();
      savePortfolioValuations({ valuations: [
        { date: iso(-100), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 1000, cost: 1000 }] },
        { date: iso(-40), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 1200, cost: 1000 }] },
        { date: iso(-10), savedAt: new Date().toISOString(), points: [{ id: "cal-a", value: 700, cost: 1000 }] },
      ], timings: [] });
      renderCierre();
      });
      const visibles = await page.evaluate(() => ["planBAviso", "sombraAviso", "puenteAviso", "calmaAviso"].filter((id) => { const el = document.getElementById(id); return el && !el.hidden && el.getBoundingClientRect().height > 0; }));
      expect(visibles, "los cuatro avisos tienen que estar a la vista para que la medida valga").toHaveLength(4);
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      for (const size of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(size);
        await page.waitForTimeout(300);
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#cierre").analyze();
        expect(fmt(results), `${size.width}: ${fmt(results).slice(0, 6).join("\n")}`).toEqual([]);
      }
    });
  });
}

// WP-23 PR-2: «Tus datos fiscales» en la tarjeta de la campaña fiscal, en claro y en oscuro y en escritorio y móvil: con el formulario abierto y vacío (ejemplo), con
// errores (campos marcados y resumen) y guardado con datos (sin las marcas de ejemplo). Cifras ficticias.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-23 PR-2 · contraste de «Tus datos fiscales» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#herramientas-fiscal: formulario vacío, con errores y guardado, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      test.setTimeout(180000); // ocho análisis de axe y dos anchos en una sola prueba: en una máquina lenta pasa de los 30 s por defecto
      await page.clock.install({ time: new Date(2026, 9, 20, 12, 0, 0) });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      for (const size of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(size);
        await page.goto("/index.html#herramientas-fiscal");
        await page.evaluate(() => { storageSet(storageKey("fiscal-data"), ""); storageSet(storageKey("fiscal-done"), ""); });
        await page.reload();
        const card = page.locator("#campanaFiscalCard");
        await expect(card).toBeVisible({ timeout: 15000 });
        await expect(page.locator("#fiscalDatosDetails")).toHaveJSProperty("open", true);
        await page.mouse.move(0, 0);
        const vacio = await new AxeBuilder({ page }).include("#campanaFiscalCard").analyze();
        expect(fmt(vacio), `${size.width} vacío: ${fmt(vacio).slice(0, 5).join("\n")}`).toEqual([]);
        // Con errores: una cifra fuera de rango y un texto que no es un número.
        await page.fill("#fiscalDatos-0-marginalRatePct", "300");
        await page.fill("#fiscalDatos-0-donationsAmount", "abc");
        await page.fill("#fiscalDatos-1-label", "Luis");
        await page.fill("#fiscalDatos-1-annualGross", "30000");
        await page.getByRole("button", { name: "Guardar mis datos" }).click();
        await expect(page.locator("#fiscalDatosError")).toBeVisible();
        await page.mouse.move(0, 0);
        const errores = await new AxeBuilder({ page }).include("#campanaFiscalCard").analyze();
        expect(fmt(errores), `${size.width} errores: ${fmt(errores).slice(0, 5).join("\n")}`).toEqual([]);
        // Guardado.
        await page.fill("#fiscalDatos-0-label", "Ana");
        await page.fill("#fiscalDatos-0-marginalRatePct", "30");
        await page.fill("#fiscalDatos-0-donationsAmount", "300");
        await page.fill("#fiscalDatos-0-pensionContributed", "500");
        await page.selectOption("#fiscalDatos-0-hasEmployerPlan", "no");
        await page.getByRole("button", { name: "Guardar mis datos" }).click();
        await expect(card).toHaveAttribute("data-ejemplo", "false");
        await page.mouse.move(0, 0);
        const guardado = await new AxeBuilder({ page }).include("#campanaFiscalCard").analyze();
        expect(fmt(guardado), `${size.width} guardado: ${fmt(guardado).slice(0, 5).join("\n")}`).toEqual([]);
        // PR-3: con una tarea marcada como hecha (botones, progreso, fila «hecho» y la píldora «Hecha»).
        await card.getByRole("button", { name: /^Marcar como hecho: Ana, Aportar/ }).click();
        await expect(card.locator(".fc-hecho-hecha")).toHaveCount(1);
        await page.mouse.move(0, 0);
        const hecho = await new AxeBuilder({ page }).include("#campanaFiscalCard").analyze();
        expect(fmt(hecho), `${size.width} hecho: ${fmt(hecho).slice(0, 5).join("\n")}`).toEqual([]);
      }
    });
  });
}

// 3/11/2026 · la ficha de un movimiento rehecha (dos bloques, «¿A cuáles?» en opciones, error y confirmación), en claro y en
// oscuro: recién abierta, con el error del tipo de acción y con lo guardado. Movimientos INVENTADOS.
for (const scheme of ["light", "dark"]) {
  test.describe(`Ficha de un movimiento · contraste en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Movimientos: la ficha sin fallos de contraste ni de accesibilidad en sus estados", async ({ page }) => {
      await page.goto("/index.html#movements");
      await page.waitForFunction(() => typeof mergeTransactions === "function" && typeof fichaMovSincroniza === "function", null, { timeout: 20000 });
      await page.evaluate(() => {
        const rows = [["2026-09-29", "FINANCIE-SEPTIEMB"], ["2026-10-30", "FINANCIE-OCTUBRE"]].map(([date, movement]) => ({
          date, valueDate: date, month: date.slice(0, 7), movement, details: "Recibo entidad ficticia", amount: -120, balance: 2000, accountId: "caixabank", account: "CaixaBank",
        }));
        baseData.transactions = mergeTransactions(baseData.transactions || [], rows);
        refreshMovementRollups();
        openMovementDetailRow(baseData.transactions.find((row) => row.movement === "FINANCIE-OCTUBRE"));
      });
      const ficha = page.locator("#movementDetailDialog");
      await expect(ficha).toBeVisible();
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const revisar = async (etiqueta) => {
        await page.mouse.move(0, 0);
        const results = await new AxeBuilder({ page }).include("#movementDetailDialog").analyze();
        expect(fmt(results), `${etiqueta}: ${fmt(results).slice(0, 5).join("\n")}`).toEqual([]);
      };
      await revisar("recién abierta");
      await ficha.locator("#movementDetailRecurring").selectOption("3");
      await ficha.locator("#movementDetailActionTypeSave").click();
      await expect(ficha.locator("#movementDetailActionTypeError")).toBeVisible();
      await revisar("con el error del tipo de acción");
      const opcion = await ficha.locator("#movementDetailPartida option").evaluateAll((list) => list.map((o) => o.value).filter(Boolean)[0]);
      await ficha.locator("#movementDetailPartida").selectOption(opcion);
      await ficha.locator("label:has(#movementDetailRemember)").click();
      await ficha.locator("#movementDetailSave").click();
      await expect(ficha.locator(".ficha-mov-aviso")).toBeVisible();
      await revisar("con lo guardado y «Deshacer»");
    });
  });
}

// 3/11/2026 · el mapa de pagos con un cargo «cada 6 meses» que falta en el plan (línea «No está del todo en el plan…» y botón «Ajustar en Plan › Mes»), en claro y en oscuro. INVENTADO.
for (const scheme of ["light", "dark"]) {
  test.describe(`Cargos cada N meses · contraste del mapa de pagos en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión: el cargo que falta en el plan, abierto, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 3, 10, 0, 0) });
      await page.goto("/index.html#movements");
      await page.waitForFunction(() => typeof mergeTransactions === "function" && typeof mapaPagosPeriodicos === "function", null, { timeout: 20000 });
      await page.evaluate(() => {
        const rows = [["2026-03-14", "SEGURO SEMESTRAL FICTICIO"], ["2026-09-14", "SEGURO SEMESTRAL FICTICIO"]].map(([date, movement]) => ({ date, month: date.slice(0, 7), movement, details: "", amount: -480, balance: 3000, accountId: "caixabank" }));
        baseData.transactions = mergeTransactions(baseData.transactions || [], rows);
        movementActionTypes[movementMappingKey(rows[1])] = { actionType: "gasto_fijo", recurring: true, everyMonths: 6, updatedAt: new Date().toISOString() };
        refreshMovementRollups();
        history.pushState(null, "", "#plan");
        setActiveView("plan");
      });
      await page.locator('[data-plan-tab="prevision"]').click();
      await abrirHerramientasPrevision(page);
      const item = page.locator("#mapaPagosCuerpo .mpg-item", { hasText: "SEGURO SEMESTRAL FICTICIO" }).first();
      await item.locator("summary").click();
      await expect(item.locator("[data-mapa-pagos-plan]")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#mapaPagosCard").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// Rediseño C2 + FX-20/FX-21 (6/11/2026) · la Previsión nueva con una prueba de estrés elegida, en claro y en oscuro: la cifra,
// el gráfico con la línea de la prueba, las píldoras «Comparar con» y la tabla de impacto. Desde el 7/11 (FX-10 PR-2, FX-31), también
// el panel del día y la hoja de la insignia de confianza abierta. Datos de la demo.
for (const scheme of ["light", "dark"]) {
  test.describe(`Rediseño C2 · contraste de la Previsión nueva con una prueba de estrés en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión: «Comparar con» un sueldo menos, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 6, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      await v2.locator('[data-prevision-v2-prueba="sueldo-menos"]').click();
      await expect(v2.locator(".prev-v2-impacto-tabla")).toBeVisible();
      // FX-10 PR-2 y FX-31: el panel del día y la hoja de la insignia de confianza, abierta. XPR-08: «De verdad libre» con un seguro FICTICIO.
      await page.evaluate(() => {
        globalThis.insurancePolicies = () => [{ id: "f1", name: "Seguro FICTICIO de la casa", renewalDate: "2027-03-15", premium: 600 }];
        previsionV2Render();
      });
      await expect(v2.locator(".prev-v2-libre")).toBeVisible();
      await expect(v2.locator(".prev-v2-dia")).toBeVisible();
      await v2.locator("[data-prevision-v2-confianza]").click();
      await expect(v2.locator("#prevV2Confianza")).toBeVisible();
      await expect(v2.locator("[data-prevision-v2-guardar]")).toBeVisible(); // FX-21: «Guardar como escenario»
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
      // FX-21: el aviso de los diez escenarios vivos y, hecho sitio, la prueba ya guardada.
      await page.evaluate(() => saveEscenarioMotorSavedList(Array.from({ length: 10 }, (_, index) => ({ id: `axe-${index}`, nombre: `Escenario FICTICIO ${index + 1}`, estado: "guardado", decisiones: [] }))));
      await v2.locator("[data-prevision-v2-guardar]").click();
      await expect(v2.locator(".prev-v2-guardar-aviso")).toBeVisible();
      await page.evaluate(() => saveEscenarioMotorSavedList([]));
      await page.mouse.move(0, 0);
      const conAviso = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallosAviso = conAviso.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallosAviso, fallosAviso.slice(0, 5).join("\n")).toEqual([]);
      await v2.locator("[data-prevision-v2-guardar]").click();
      await expect(v2.locator(".prev-v2-guardar")).toContainText("Guardada en Escenarios");
      await page.mouse.move(0, 0);
      const guardada = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallosGuardada = guardada.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallosGuardada, fallosGuardada.slice(0, 5).join("\n")).toEqual([]);
      // FX-20: dos pruebas a la vez (un sueldo menos y un imprevisto), con «Sumar otra prueba» y la nota «por separado».
      await v2.locator('[data-prevision-v2-segunda="imprevisto"]').click();
      await expect(v2.locator(".prev-v2-separado")).toBeVisible();
      await page.mouse.move(0, 0);
      const doble = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallosDoble = doble.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallosDoble, fallosDoble.slice(0, 5).join("\n")).toEqual([]);
      // FX-20 (8/11): uno de los escenarios guardados en «Comparar con», con su selector etiquetado.
      const guardadoId = await page.evaluate(() => loadEscenarioMotorSaved()[0].id);
      await v2.locator("[data-prevision-v2-guardado]").selectOption(guardadoId);
      await expect(v2.locator(".prev-v2-impacto-frase")).toContainText("Con «Prueba ·");
      await page.mouse.move(0, 0);
      const conGuardado = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallosGuardado = conGuardado.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallosGuardado, fallosGuardado.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-20 completa (10/11/2026) · la deuda y el patrimonio a 24 meses con un escenario guardado que amortiza (FICTICIO): las filas nuevas
// de la tabla y la frase que cuadra caja y deuda, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-20 completa · contraste de la deuda y el patrimonio a 24 meses en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión con un escenario que amortiza: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 6, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        saveEscenarioMotorSavedList([{ id: "axe-amortiza", nombre: "Amortizar FICTICIO", estado: "guardado", savedAt: "2026-11-06T10:00:00.000Z",
          decisiones: [{ id: "dec_axeamortizaficticia000", tipo: "amortizacion", orden: 0, activa: true, planificacion: { modo: "manual", mesManual: "2027-01" }, params: { deudaId: "debt-reunified-cetelem", importe: 2000, parcial: true } }] }]);
        previsionV2Render();
      });
      await v2.locator("[data-prevision-v2-guardado]").selectOption("axe-amortiza");
      await expect(v2.locator(".prev-v2-patrimonio")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-22 PR-2 (10/11/2026) · los atajos del panel del día y la palanca «Aplazar un pago» con un pago elegido, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-22 PR-2 · contraste de aplazar un pago en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión con un pago aplazado desde el panel del día: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 6, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      // FX-03: el día más bajo no tiene pagos que aplazar; el 8 dic sí (seis días antes, con ←).
      await v2.locator('[data-ck-id="prevision-v2"] .ck-scrub').focus();
      for (let paso = 0; paso < 6; paso += 1) await page.keyboard.press("ArrowLeft");
      await expect(v2.locator("[data-prevision-v2-aplazar]").first()).toBeVisible();
      await v2.locator("[data-prevision-v2-aplazar]").first().click();
      await expect(v2.locator(".prev-v2-impacto-frase")).toContainText("aplazado del");
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-41 (23/11/2026) · Hoy con un aviso de previsión en «Decidir esta semana» (suelo INVENTADO de 7.000 €), en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-41 · contraste de los avisos de previsión en Hoy en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Hoy con un aviso de previsión: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 23, 10, 0, 0) });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/index.html#home");
      await expect(page.locator("#hoyV2 .hoy-v2-header")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => { state.liquidityFloor = 7000; render(); });
      await expect(page.locator("#hoyV2 [data-hoy-v2-prevision]")).toHaveCount(1);
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#hoyV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-13 (10/11/2026) · el gráfico por cuenta, con su leyenda y su tabla abierta, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-13 · contraste de la previsión por cuenta en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión por cuenta, con la tabla abierta: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 10, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      await v2.locator('.prev-v2-vista [data-prevision-v2-vista="cuentas"]').click();
      await v2.locator(".ck-tabla > summary").click();
      await expect(v2.locator(".prev-v2-leyenda")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-22 (9/11/2026) · «¿Y si…?» con un gasto único escrito y su resultado, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-22 · contraste de «¿Y si…?» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión con «¿Y si…?», sus palancas y el resultado: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 9, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      await v2.locator('[data-prevision-v2-prueba="ysi"]').click();
      await v2.locator("#prevV2YSi-unico-amount").fill("4.000");
      await v2.locator("#prevV2YSi-unico-amount").press("Tab");
      await expect(v2.locator(".prev-v2-impacto-frase")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-23 PR-2 (9/11/2026) · Escenarios › Comparar con dos pruebas sin guardar y sus minigráficos, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-23 · contraste de Comparar con las pruebas sin guardar en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Escenarios › Comparar con dos pruebas marcadas: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 9, 10, 0, 0) });
      await page.goto("/index.html#escenario-guardados");
      await page.waitForFunction(() => typeof renderEscenarioComparar === "function", null, { timeout: 20000 });
      await page.evaluate(() => escenarioMotorNavigate("escenario-comparar"));
      await page.locator('[data-escenario-comparar-pick="preset:sueldo-menos"]').check();
      await page.locator('[data-escenario-comparar-pick="preset:imprevisto"]').check();
      await expect(page.locator("#escenarioCompararBody svg.escenario-motor-spark")).toHaveCount(3);
      const results = await new AxeBuilder({ page }).include("#escenario-comparar").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-42 (9/11/2026) · la previsión en el «Listo» del Repaso, con aviso (suelo INVENTADO de 8.000 €), en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-42 · contraste de la previsión en el Listo del Repaso en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Repaso › Listo con la tarjeta de la previsión y su aviso: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 9, 10, 0, 0) });
      await page.goto("/index.html#home");
      await expect(page.locator("#home")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => { state.liquidityFloor = 8000; repasoV2Open(); repasoV2.paso = 3; repasoV2Avanzar(); });
      await expect(page.locator("#repasoV2 .rep-v2-prevision.is-bad")).toBeVisible();
      const results = await new AxeBuilder({ page }).include("#repasoV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-51 PR-2 (9/11/2026) · «Con estos supuestos» abierto en la Previsión, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-51 · contraste de «Con estos supuestos» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión con «Con estos supuestos» abierto: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 9, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      await v2.locator(".prev-v2-supuestos > summary").click();
      await expect(v2.locator(".prev-v2-supuesto").first()).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-12 (9/11/2026) · «Lo que viene en 90 días» abierto, por semanas, con el umbral y «¿sabes el día?», en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-12 · contraste de «Lo que viene» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión con «Lo que viene en 90 días» abierto: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.addInitScript(() => { sessionStorage.setItem("rediseno-v3", "0"); sessionStorage.setItem("agenda-v2", "0"); }); // la app de antes del 16/12: v3 y Agenda apagados
      await page.clock.install({ time: new Date(2026, 10, 9, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      await v2.locator(".prev-v2-viene > summary").click();
      await expect(v2.locator(".prev-v2-viene-semana").first()).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-37 (8/11/2026) · el aviso de recálculo fallido, abierto con su detalle técnico, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-37 · contraste del aviso de recálculo fallido en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Hoy con el aviso «No se ha podido recalcular» y su detalle abierto: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 9, 10, 0, 0) });
      await page.goto("/index.html#home");
      await expect(page.locator("#home")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        const motor = globalThis.FinanceCanonicalDailyEngine;
        const original = motor.buildSnapshot;
        motor.buildSnapshot = (...args) => ({ ...original(...args), invariants: { valid: false, issues: [{ type: "fallo-de-prueba" }] } });
        const campo = document.getElementById("annualInflation");
        campo.value = "3";
        campo.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await page.clock.runFor(200);
      const aviso = page.locator("#recalculoError");
      await expect(aviso).toBeVisible();
      await aviso.locator("summary").click();
      await expect(aviso.locator("[data-recalculo-detalle]")).toBeVisible();
      const results = await new AxeBuilder({ page }).include("#recalculoError").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// FX-40 (8/11/2026) · «qué ha cambiado desde tu última visita» con su hoja abierta, en claro y en oscuro. Datos de la demo.
for (const scheme of ["light", "dark"]) {
  test.describe(`FX-40 · contraste de «qué ha cambiado» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión con la línea y la hoja del puente abiertas: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 6, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      await page.clock.setSystemTime(new Date(2026, 10, 9, 10, 0, 0));
      await page.reload();
      await page.locator('[data-plan-tab="prevision"]').click();
      await expect(v2).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => { const campo = document.getElementById("annualInflation"); campo.value = "3.5"; campo.dispatchEvent(new Event("input", { bubbles: true })); });
      await page.clock.runFor(200);
      await page.evaluate(() => previsionV2Render());
      // Con el puente del 31/12 dentro de la hoja (8/11/2026): dos cierres, el segundo con un extraordinario de 1.000 €.
      await page.evaluate(() => {
        const engine = FinanceCanonicalForecastBridge;
        const base = canonicalScenarioResults.base.forecast.series;
        const year = Number(base[0].monthKey.slice(0, 4));
        const freeze = (month, extra) => {
          const series = JSON.parse(JSON.stringify(base));
          let shift = 0;
          series.forEach((row) => {
            if (row.monthKey === `${year}-12`) { row.totals.outflowsBeforeSaving += extra; row.components.outflow.project = extra; shift -= extra; }
            if (row.monthKey >= `${year}-12`) row.totals.closingLiquidity += shift;
          });
          const first = { ...series[0], monthKey: `${year}-${month}` };
          puenteSave(engine.upsert(puenteLoad(), engine.freezeYearEnd({ monthKey: `${year}-${month}`, closedAt: `${year}-${month}-28T10:00:00Z`, series: [first, ...series.filter((row) => row.monthKey !== first.monthKey)], actuals: { income: 5000, recurring: 4250, debt: 480 } }).snapshot));
        };
        freeze("09", 0); freeze("10", 1000);
        previsionV2Render();
      });
      await v2.locator("[data-prevision-v2-cambios]").click();
      await expect(page.locator("#prevV2Cambios")).toBeVisible();
      await expect(page.locator("#prevV2Puente .pte-cascada")).toBeVisible();
      await page.locator("#prevV2Puente .pte-tabla summary").click();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// XPR-07 dentro de C2 (7/11/2026) · la tarjeta «Para no bajar del suelo el …» de la Previsión nueva, en claro y en oscuro. Suelo INVENTADO.
for (const scheme of ["light", "dark"]) {
  test.describe(`XPR-07 en C2 · contraste de «el arreglo más barato» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión con un descubierto en 30 días: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 10, 10, 0, 0) });
      await page.goto("/index.html#plan");
      await page.locator('[data-plan-tab="prevision"]').click();
      const v2 = page.locator("#planPrevisionV2");
      await expect(v2).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => { state.liquidityFloor = 7000; render(); });
      await expect(v2.locator(".prev-v2-arreglo")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// Rediseño C3 (4/11/2026) · el cierre nuevo en claro y en oscuro: las tres comprobaciones, la confianza, lo que guarda la firma y
// «Firmar» bloqueado con lo que falta. Movimientos INVENTADOS.
for (const scheme of ["light", "dark"]) {
  test.describe(`Rediseño C3 · contraste del cierre nuevo en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Cierre: sin fallos de contraste ni de accesibilidad, con «Firmar» bloqueado y su motivo", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 4, 10, 0, 0) });
      await page.goto("/index.html#cierre");
      await page.waitForFunction(() => typeof renderCierre === "function" && typeof renderCierreV2 === "function" && document.querySelector("#cierreTitle")?.textContent.trim().length > 3, null, { timeout: 20000 });
      await page.evaluate(() => {
        let balance = 5000;
        const partida = displayLabelForRow(availableSeriesRows("expense")[0]);
        const add = (date, amount, movement) => ({ date, month: date.slice(0, 7), movement, details: "", amount, balance: (balance += amount), accountId: "caixabank" });
        baseData.transactions = mergeTransactions([], [add("2026-10-03", -80, partida), add("2026-10-12", -45, "TIENDA RARA FICTICIA")]);
        refreshMovementRollups();
        renderCierre();
      });
      await expect(page.locator("#cierreV2")).toHaveAttribute("data-modo", "v2");
      await page.locator("#cierreSignButton").click({ force: true });
      await expect(page.locator("#cierreFirmaFalta")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#cierreV2").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-21 · PR-3: «El local alquilado para la Renta» abierto, en claro y en oscuro: vacío (lo que falta y el formulario) y con datos (las
// cuentas de los dos declarantes, lo que se arrastra y la actualización de la renta). Local FICTICIO.
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-21 · PR-3 · contraste del local alquilado en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#herramientas-fiscal: el local abierto, vacío y con datos, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.goto("/index.html#herramientas-fiscal");
      await page.reload();
      const caja = page.locator("#rentaLocal");
      await expect(caja).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await page.evaluate(() => { delete scenarioSettings.wp21Local; saveScenarioSettings(); });
      await caja.locator("summary").first().click();
      await expect(caja.locator(".informe-renta-falta")).toBeVisible();
      const vacio = await new AxeBuilder({ page }).include("#rentaLocal").analyze();
      expect(fmt(vacio), fmt(vacio).slice(0, 5).join("\n")).toEqual([]);
      await page.evaluate(() => {
        const y = String(new Date().getFullYear());
        scenarioSettings.wp21Local = { inmueble: { titular: "household", rentaMensual: 900, inquilinoRetiene: true, actualizacion: { tipo: "fijo", mes: 3, porcentaje: 3 }, costeAdquisicion: 150000, pctConstruccion: 60, valorCatastralConstruccion: 70000, amortizacionAcumulada: 27000 },
          ejercicios: { [y]: { mesesAlquilado: 12, ibi: 600, intereses: 1500, reparacion: 10000, pendientes: [] } } };
        saveScenarioSettings();
      });
      await caja.getByLabel("Ejercicio").selectOption(String(new Date().getFullYear() - 1));
      await caja.getByLabel("Ejercicio").selectOption(String(new Date().getFullYear()));
      await expect(caja.locator(".local-renta-tabla").first()).toBeVisible();
      await caja.locator(".local-renta-datos summary").click();
      const lleno = await new AxeBuilder({ page }).include("#rentaLocal").analyze();
      expect(fmt(lleno), fmt(lleno).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// WP-21 · PR-2: «Informe de inversión para la Renta» abierto, en claro y en oscuro: con lo que falta y con el informe completo (tablas desplazables).
for (const scheme of ["light", "dark"]) {
  test.describe(`WP-21 · contraste del informe de la Renta en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#herramientas-fiscal: el informe abierto, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.goto("/index.html#herramientas-fiscal");
      await page.reload();
      const caja = page.locator("#informeRenta");
      await expect(caja).toBeVisible({ timeout: 15000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      await page.evaluate(() => {
        const y = String(new Date().getFullYear());
        scenarioSettings.portfolioPositions = [{ id: "ax-a", type: "fondo", label: "Fondo A", quantity: 10, costBasis: 1000, currentValue: 1100, acquisitionDate: `${Number(y) - 2}-01-10`, asOf: `${y}-10-01`, provenance: "declared",
          disposals: [{ id: "ax-v1", date: `${y}-03-01`, quantitySold: 5, saleProceeds: 900 }] }];
        scenarioSettings.wp21Rendimientos = [{ id: "ax-d1", fecha: `${y}-06-01`, tipo: "dividendo", posicionId: "ax-a", integro: 200, retencionEspana: null, retencionOrigen: 30, paisOrigen: "" }];
        saveScenarioSettings();
      });
      await caja.locator("summary").click();
      await expect(caja.locator(".informe-renta-falta")).toBeVisible();
      const falta = await new AxeBuilder({ page }).include("#informeRenta").analyze();
      expect(fmt(falta), fmt(falta).slice(0, 5).join("\n")).toEqual([]);
      await page.evaluate(() => { scenarioSettings.portfolioPositions[0].titular = "p1"; saveScenarioSettings(); });
      await caja.getByLabel("Declarante").selectOption("p2");
      await caja.getByLabel("Declarante").selectOption("p1");
      await expect(caja.locator(".informe-renta-tabla").first()).toBeVisible();
      const lleno = await new AxeBuilder({ page }).include("#informeRenta").analyze();
      expect(fmt(lleno), fmt(lleno).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// XDA-10 · PR-3: la línea «Antes de decidir» (con su enlace y su nota) bajo el veredicto del simulador de aportación a pensiones, en claro y en
// oscuro. Es la misma línea de los demás simuladores y de «Comparar con»: medirla aquí cubre su contraste en todos.
for (const scheme of ["light", "dark"]) {
  test.describe(`XDA-10 · contraste de «Antes de decidir» en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#inversion-jubilacion: el veredicto de la aportación con la línea, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.goto("/index.html#inversion-jubilacion");
      await expect(page.locator("#pensionSimRun")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        state.balanceMode = "manual";
        state.balanceDate = isoLocalDate(new Date(Date.now() - 12 * 86400000));
        qs("pensionSimContribution").value = String(Math.round(accountBalancesFromState().caixa - agentCaixaFloor() - 50));
      });
      await page.locator("#pensionSimRun").click();
      await expect(page.locator("#pensionSimNote .antes-decidir")).toHaveAttribute("data-antes-decidir", "yes");
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const res = await new AxeBuilder({ page }).include("#pensionSimNote").analyze();
      expect(fmt(res), fmt(res).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// CLA-01 y CLA-02 · «Recordar también por palabras» (15/11/2026): axe entero dentro del panel de Clasificar con la casilla
// marcada (palabras, importe y la frase de lo que cogería), en claro y en oscuro, con movimientos INVENTADOS.
for (const scheme of ["light", "dark"]) {
  test.describe(`Clasificar · recordar por palabras · accesibilidad en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test("#clasificarV2 con la regla por palabras abierta: sin violaciones, contraste incluido", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 15, 10, 0, 0) });
      await page.goto("/index.html#movements");
      await expect(page.locator("#movimientosV2")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        const hoy = isoLocalDate(new Date());
        const rows = [[-43, "REF 000456"], [-41, "REF 000123"]].map(([amount, ref]) => ({ date: hoy, month: hoy.slice(0, 7), movement: `RECIBO AGUAS DEL VALLE ${ref}`, details: "", amount, balance: null, account: "CaixaBank", source: "Extracto" }));
        baseData.transactions = mergeTransactions(baseData.transactions || [], rows);
        refreshMovementRollups();
        render();
      });
      await page.locator("#movimientosV2 [data-mov-v2-clasificar]").click();
      const panel = page.locator("#clasificarV2");
      if (!(await panel.locator("#clasificarV2Otra").isVisible())) await panel.locator("[data-clas-v2-otra]").click();
      await panel.locator("#clasificarV2Otra").selectOption({ index: 1 });
      await panel.locator("[data-clas-v2-patron]").check();
      await expect(panel.locator("#clasificarV2PatronVista")).toContainText("ahora cogería un movimiento sin partida");
      const results = await new AxeBuilder({ page }).include("#clasificarV2").analyze();
      expect(results.violations, results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`).join("\n")).toEqual([]);
    });
  });
}

// DAT-05 · Posibles traspasos entre cuentas propias (15/11/2026): axe entero dentro de la bandeja de Movimientos con una
// pareja propuesta, en claro y en oscuro, con movimientos INVENTADOS.
for (const scheme of ["light", "dark"]) {
  test.describe(`Movimientos · posibles traspasos · accesibilidad en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test(".mov-v2-bandeja con una pareja de traspaso: sin violaciones, contraste incluido", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 15, 10, 0, 0) });
      await page.goto("/index.html#movements");
      await expect(page.locator("#movimientosV2")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        const mov = (date, amount, movement, account) => ({ date, month: date.slice(0, 7), movement, details: "", amount, balance: null, account, source: "Extracto" });
        baseData.transactions = mergeTransactions(baseData.transactions || [], [mov("2026-11-12", -500, "TRASPASO FICTICIO A OTRA CUENTA", "CaixaBank"), mov("2026-11-13", 500, "TRASPASO FICTICIO RECIBIDO", "Mediolanum")]);
        refreshMovementRollups();
        render();
      });
      await expect(page.locator("#movimientosV2 .mov-v2-traspaso")).toHaveCount(1);
      const results = await new AxeBuilder({ page }).include("#movimientosV2 .mov-v2-bandeja").analyze();
      expect(results.violations, results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`).join("\n")).toEqual([]);
    });
  });
}

// Deuda › Contratos · «Dar de alta varios contratos a la vez» (15/11/2026): axe entero dentro de la tarjeta, con el aviso de error
// a la vista, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`Deuda › Contratos · alta de varios · accesibilidad en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test(".deuda-varios con una línea que no se entiende: sin violaciones, contraste incluido", async ({ page }) => {
      await page.goto("/index.html#deuda-contratos");
      const tarjeta = page.locator("#deudaContratosDetectados .deuda-varios");
      await expect(tarjeta).toBeVisible({ timeout: 15000 });
      await tarjeta.locator("summary").click();
      await tarjeta.locator("#deudaContratosVarios").fill("Banco FICTICIO; leasing; 100");
      await tarjeta.locator("[data-deuda-varios-alta]").click();
      await expect(tarjeta.locator("#deudaVariosAviso")).toContainText("No he dado de alta nada");
      const results = await new AxeBuilder({ page }).include("#deudaContratosDetectados .deuda-varios").analyze();
      expect(results.violations, results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`).join("\n")).toEqual([]);
    });
  });
}

// Movimientos · reglas por palabras, todas a la vista (16/11/2026): axe entero dentro de la bandeja con el desplegable abierto, en
// claro y en oscuro, con un movimiento INVENTADO y su regla.
for (const scheme of ["light", "dark"]) {
  test.describe(`Movimientos · reglas por palabras · accesibilidad en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme, viewport: { width: 390, height: 844 } });
    test(".mov-v2-bandeja con el desplegable de reglas abierto: sin violaciones, contraste incluido", async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 10, 15, 10, 0, 0) });
      await page.goto("/index.html#movements");
      await expect(page.locator("#movimientosV2")).toBeVisible({ timeout: 15000 });
      await page.evaluate(() => {
        const hoy = isoLocalDate(new Date());
        baseData.transactions = mergeTransactions(baseData.transactions || [], [{ date: hoy, month: hoy.slice(0, 7), movement: "RECIBO AGUAS DEL VALLE REF 000123", details: "", amount: -41, balance: null, account: "CaixaBank", source: "Extracto" }]);
        const partida = availableSeriesRows("expense")[0];
        const regla = FinanceCanonicalPatternRules.build({ kind: "expense", words: "aguas valle", rowKey: seriesKeyForRow(partida), label: displayLabelForRow(partida), amount: 41, now: "2026-11-15T10:00:00.000Z" });
        movementMappings[regla.key] = regla.value;
        refreshMovementRollups();
        render();
      });
      const reglas = page.locator("#movimientosV2 #movV2Reglas");
      await reglas.locator("summary").click();
      await expect(reglas.locator(".mov-v2-regla")).toContainText("ahora clasifica un movimiento");
      const results = await new AxeBuilder({ page }).include("#movimientosV2 .mov-v2-bandeja").analyze();
      expect(results.violations, results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`).join("\n")).toEqual([]);
    });
  });
}

// DEC-41 (18/11/2026) · el aviso de la copia de seguridad, en Ajustes y en el Listo del Repaso, en claro y en oscuro. Movimiento
// inventado (la demo no trae ninguno, y sin datos que perder el aviso no sale).
for (const scheme of ["light", "dark"]) {
  test.describe(`DEC-41 · contraste del aviso de la copia en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Ajustes y Repaso › Listo con el aviso: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.addInitScript(() => { sessionStorage.setItem("rediseno-v3", "0"); sessionStorage.setItem("agenda-v2", "0"); }); // la app de antes del 16/12: v3 y Agenda apagados
      await page.clock.install({ time: new Date(2026, 10, 18, 10, 0, 0) });
      await page.goto("/index.html#ajustes");
      await expect(page.locator("#copiaAvisoAjustes")).toBeAttached({ timeout: 15000 });
      await page.evaluate(() => {
        const hoy = isoLocalDate(new Date());
        baseData.transactions = mergeTransactions(baseData.transactions || [], [{ date: hoy, month: hoy.slice(0, 7), movement: "SUPER FICTICIO", details: "", amount: -12, balance: null, account: "CaixaBank", source: "Extracto" }]);
        scenarioSettings.lastEmergencyBackupAt = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString();
        copiaAvisoPintarAjustes();
      });
      await expect(page.locator("#copiaAvisoAjustes .copia-aviso")).toBeVisible();
      const enAjustes = await new AxeBuilder({ page }).include("#copiaAvisoAjustes").analyze();
      await page.evaluate(() => { delete scenarioSettings.lastEmergencyBackupAt; repasoV2Open(); repasoV2.paso = 3; repasoV2Avanzar(); });
      await expect(page.locator("#repasoV2 .copia-aviso.is-urgente")).toBeVisible();
      const enRepaso = await new AxeBuilder({ page }).include("#repasoV2").analyze();
      const fallos = [...enAjustes.violations, ...enRepaso.violations].flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// TRE-D1 (25/11/2026): la vista nueva de Deuda › Plan, en claro y en oscuro, con contratos dados de alta (arranque en caliente), sin plan
// guardado y con él (con «Cómo vais» y los botones del mes).
for (const scheme of ["light", "dark"]) {
  test.describe(`TRE-D1 · Deuda › Plan nuevo en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#deudaPlanV2: sin fallos de contraste ni de accesibilidad, sin plan guardado y con él", async ({ page }) => {
      test.setTimeout(120000);
      const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
      await arrancarEnCaliente(page);
      await page.evaluate(() => { location.hash = "deuda-ruta"; });
      await deudaPlanNueva(page);
      const vista = page.locator("#deudaPlanV2");
      await expect(vista.locator("#dpv2Fecha")).toBeVisible({ timeout: 20000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const sinPlan = await new AxeBuilder({ page }).include("#deudaPlanV2").analyze();
      expect(fmt(sinPlan), fmt(sinPlan).slice(0, 5).join("\n")).toEqual([]);
      await vista.locator('[data-dpv2="guardar"]').click();
      await expect(vista.locator(".dpv2-vais")).toBeVisible({ timeout: 10000 });
      const conPlan = await new AxeBuilder({ page }).include("#deudaPlanV2").analyze();
      expect(fmt(conPlan), fmt(conPlan).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// TRE-D2 (25/11/2026): el panel «Ajustar el plan», abierto, con sus plegados abiertos y con un importe fijo (todos los controles a la
// vista), en claro y en oscuro, a 1280 y a 390 px.
for (const scheme of ["light", "dark"]) {
  test.describe(`TRE-D2 · Deuda › Ajustar el plan en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      test(`#deudaPlanV2Ajustar a ${viewport.width} px: sin fallos de contraste ni de accesibilidad`, async ({ page }) => {
        test.setTimeout(120000);
        const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
        await arrancarEnCaliente(page, { viewport });
        await page.evaluate(() => { location.hash = "deuda-ruta"; });
        await deudaPlanNueva(page);
        await expect(page.locator("#deudaPlanV2 #dpv2Fecha")).toBeVisible({ timeout: 20000 });
        await page.locator('#deudaPlanV2 [data-dpv2="ajustar"]').click();
        const panel = page.locator("#deudaPlanV2Ajustar");
        await expect(panel.locator("#dpv2AjustarVista")).toContainText("libres en");
        await panel.locator('input[name="planOptimoModo"][value="fijo"]').check();
        for (const id of ["planOptimoQuitas", "planOptimoComisiones", "planOptimoMargen"]) await panel.locator(`#${id} > summary`).click();
        const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
        const r = await new AxeBuilder({ page }).include("#deudaPlanV2Ajustar").analyze();
        expect(fmt(r), fmt(r).slice(0, 5).join("\n")).toEqual([]);
      });
    }
  });
}

// TRE-D3c (25/11/2026): «Comparar con otras formas», abierto, en claro y en oscuro, a 1280 y a 390 px.
for (const scheme of ["light", "dark"]) {
  test.describe(`TRE-D3c · Deuda › Comparar con otras formas en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      test(`#deudaPlanV2Comparar a ${viewport.width} px: sin fallos de contraste ni de accesibilidad`, async ({ page }) => {
        test.setTimeout(120000);
        const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
        await arrancarEnCaliente(page, { viewport });
        await page.evaluate(() => { location.hash = "deuda-ruta"; });
        await deudaPlanNueva(page);
        await expect(page.locator("#deudaPlanV2 #dpv2Fecha")).toBeVisible({ timeout: 20000 });
        await page.locator('#deudaPlanV2 [data-dpv2="comparar"]').click();
        await expect(page.locator('#deudaPlanV2Comparar [data-dpv2-cmp-fila="plan"]')).toBeVisible({ timeout: 15000 });
        const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
        const r = await new AxeBuilder({ page }).include("#deudaPlanV2Comparar").analyze();
        expect(fmt(r), fmt(r).slice(0, 5).join("\n")).toEqual([]);
      });
    }
  });
}

// TRE-D5b (D-N44, 26/11/2026): «¿Dónde va el próximo euro?» en su panel de Deuda › Plan nuevo, con la escalera calculada, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`TRE-D5b · la escalera del próximo euro en su panel en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      test(`#deudaPlanV2Euro a ${viewport.width} px: sin fallos de contraste ni de accesibilidad`, async ({ page }) => {
        test.setTimeout(120000);
        const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
        await arrancarEnCaliente(page, { viewport });
        await page.evaluate(() => { location.hash = "deuda-ruta"; });
        await deudaPlanNueva(page);
        await expect(page.locator("#deudaPlanV2 #dpv2Fecha")).toBeVisible({ timeout: 20000 });
        await page.locator('#deudaPlanV2 [data-dpv2="euro"]').click();
        const panel = page.locator("#deudaPlanV2Euro");
        await panel.locator("#proxEuroImporte").fill("1000");
        await panel.locator('#proxEuroForm button[type="submit"]').click();
        await expect(panel.locator("[data-peu-rung]").first()).toBeVisible({ timeout: 15000 });
        await page.mouse.move(0, 0);
        const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
        const r = await new AxeBuilder({ page }).include("#deudaPlanV2Euro").analyze();
        expect(fmt(r), fmt(r).slice(0, 5).join("\n")).toEqual([]);
      });
    }
  });
}

// TRE-D4 (25/11/2026): Deuda › Contratos nuevo y la ficha de un contrato, en claro y en oscuro, a 1280 y a 390 px.
for (const scheme of ["light", "dark"]) {
  test.describe(`TRE-D4 · Deuda › Contratos nuevo en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      test(`#deudaContratosV2 y la ficha a ${viewport.width} px: sin fallos de contraste ni de accesibilidad`, async ({ page }) => {
        test.setTimeout(120000);
        const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
        await arrancarEnCaliente(page, { viewport });
        await page.evaluate(() => { location.hash = "deuda-contratos"; });
        await deudaContratosNueva(page);
        await expect(page.locator("#deudaContratosV2 .cv2-tarjeta")).toHaveCount(2, { timeout: 20000 });
        await page.locator("#deudaContratosV2 [data-dcv2-herramientas] > summary").click();
        const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
        const vista = await new AxeBuilder({ page }).include("#deudaContratosV2").analyze();
        expect(fmt(vista), fmt(vista).slice(0, 5).join("\n")).toEqual([]);
        await page.locator("#deudaContratosV2 [data-dcv2-editar]").first().click();
        await expect(page.locator("#deudaContratoFicha #dcv2Previa")).not.toBeEmpty();
        const ficha = await new AxeBuilder({ page }).include("#deudaContratoFicha").analyze();
        expect(fmt(ficha), fmt(ficha).slice(0, 5).join("\n")).toEqual([]);
      });
    }
  });
}

// TRE-D5a (25/11/2026): la bandeja de Ofertas (con una oferta de cada tono) y «Añadir una oferta», en claro y en oscuro, a 1440 y a 390 px.
for (const scheme of ["light", "dark"]) {
  test.describe(`TRE-D5a · Deuda › Ofertas en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      test(`#deudaOfertasV2 y «Añadir una oferta» a ${viewport.width} px: sin fallos de contraste ni de accesibilidad`, async ({ page }) => {
        test.setTimeout(120000);
        const { arrancarEnCaliente } = require("./helpers/arranque-en-caliente.cjs");
        await arrancarEnCaliente(page, { viewport });
        await page.evaluate(() => {
          const t = escenarioMotorDebtOptions().find((c) => /FICTICIO/.test(c.entity));
          storageSet(storageKey("deuda-ofertas"), JSON.stringify([
            { id: "o1", tipo: "traspaso", contratoId: t.id, entidad: "Entidad FICTICIA", meses: 12, taeDespues: 18, comisionPct: 3, vence: "2099-12-15", estado: "abierta" },
            { id: "o2", tipo: "reunificacion", entidad: "Banco FICTICIO", tin: 14, plazo: 96, comision: 300, estado: "abierta" },
            { id: "o3", tipo: "quita", contratoId: t.id, importe: 1900, estado: "abierta" },
          ]));
          location.hash = "deuda-comparar";
        });
        await deudaOfertasNueva(page);
        await expect(page.locator("#deudaOfertasV2 .dov2-oferta")).toHaveCount(3, { timeout: 20000 });
        for (const d of await page.locator("#deudaOfertasV2 .dov2-letra").all()) await d.locator("summary").click();
        const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
        const bandeja = await new AxeBuilder({ page }).include("#deudaOfertasV2").analyze();
        expect(fmt(bandeja), fmt(bandeja).slice(0, 5).join("\n")).toEqual([]);
        await page.locator('#deudaOfertasV2 [data-dov2="anadir"]').click();
        await page.locator("#dov2-meses").fill("12");
        await expect(page.locator("#dov2AnadirVista")).not.toBeEmpty();
        const anadir = await new AxeBuilder({ page }).include("#deudaOfertaAnadir").analyze();
        expect(fmt(anadir), fmt(anadir).slice(0, 5).join("\n")).toEqual([]);
      });
    }
  });
}

// R1, primera parte (26/11/2026): la cabecera con «Guía» y el punto de estado, con la hoja abierta, y la guía con lo que decía el
// recuadro, en claro y en oscuro, a 1440 y a 390 px.
for (const scheme of ["light", "dark"]) {
  test.describe(`R1 · la cabecera con el punto de estado y la guía en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      test(`.topbar con #estadoHoja abierta y #e17FlowGuideDialog a ${viewport.width} px: sin fallos de contraste ni de accesibilidad`, async ({ page }) => {
        test.setTimeout(120000);
        await page.setViewportSize(viewport);
        await page.goto("/index.html#cierre");
        await expect(page.locator("#estadoPunto")).toBeVisible({ timeout: 20000 });
        await page.locator("#estadoPunto").click();
        await expect(page.locator("#durabilityStatus")).toBeVisible();
        await page.mouse.move(0, 0);
        const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
        // R1, segunda parte: en el móvil el punto es la insignia de la marca FC; se analiza con la cabecera.
        const cabecera = await new AxeBuilder({ page }).include(".topbar").include(".sidebar .brand-mark").analyze();
        expect(fmt(cabecera), fmt(cabecera).slice(0, 5).join("\n")).toEqual([]);
        await page.keyboard.press("Escape");
        // En el móvil, «Guía» va en la franja, que sale al abrir el punto (R1, segunda parte).
        if (viewport.width === 390) await page.locator("#estadoPunto").click();
        await page.locator("#topbarGuia").click();
        await expect(page.locator("#e17FlowGuideContexto")).toBeVisible();
        const guia = await new AxeBuilder({ page }).include("#e17FlowGuideDialog").analyze();
        expect(fmt(guia), fmt(guia).slice(0, 5).join("\n")).toEqual([]);
      });
    }
  });
}

// Deuda › Préstamo · «Comparar con otra oferta» (26/11/2026): la tarjeta de la comparación, en claro y en oscuro, a 1280 y a 390 px.
for (const scheme of ["light", "dark"]) {
  test.describe(`Préstamo · comparar dos ofertas en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      test(`#prestamoComparar y el desplegable a ${viewport.width} px: sin fallos de contraste ni de accesibilidad`, async ({ page }) => {
        test.setTimeout(90000);
        await page.setViewportSize(viewport);
        await page.goto("/index.html#deuda-prestamo");
        await expect(page.locator("#prestamoResultado .pre-oferta")).toBeVisible({ timeout: 15000 });
        await page.locator("#prestamoOfertaB > summary").click();
        await page.fill("#prestamoBCapital", "12000");
        await page.fill("#prestamoBPlazo", "60");
        await page.fill("#prestamoBTin", "6.9");
        await page.fill("#prestamoBSeguro", "15");
        await expect(page.locator("#prestamoComparar")).toBeVisible({ timeout: 10000 });
        await page.mouse.move(0, 0);
        const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
        const r = await new AxeBuilder({ page }).include("#prestamoComparar").include("#prestamoOfertaB").analyze();
        expect(fmt(r), fmt(r).slice(0, 5).join("\n")).toEqual([]);
      });
    }
  });
}

// R2 (D-N50, 27/11/2026): el menú de cinco destinos (con el «Más» de un destino abierto y el pie) a 1440 px, y la barra inferior y el
// menú del móvil a 390 px, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`R2 · Cinco destinos en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("#navDestinosV2 y #navPieV2 a 1440 px: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      test.setTimeout(90000);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/index.html#deuda-contratos");
      await expect(page.locator('#navDestinosV2 .nav-v2-mas a[aria-current="page"]')).toBeVisible({ timeout: 20000 });
      await page.mouse.move(0, 0);
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const r = await new AxeBuilder({ page }).include("#navDestinosV2").include("#navPieV2").include(".family-context-card").analyze();
      expect(fmt(r), fmt(r).slice(0, 5).join("\n")).toEqual([]);
    });
    test("#barraDestinosV2 y el menú abierto a 390 px: sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      test.setTimeout(90000);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/index.html#plan");
      await expect(page.locator("#barraDestinosV2")).toBeVisible({ timeout: 20000 });
      const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      const barra = await new AxeBuilder({ page }).include("#barraDestinosV2").analyze();
      expect(fmt(barra), fmt(barra).slice(0, 5).join("\n")).toEqual([]);
      await page.locator("#mobileNavToggle").click();
      await expect(page.locator("#navDestinosV2")).toBeVisible();
      const menu = await new AxeBuilder({ page }).include("#navDestinosV2").include("#navPieV2").analyze();
      expect(fmt(menu), fmt(menu).slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// CAT-11 (D-N46, 27/11/2026): la línea «Preparar el plan de 2027» y su hoja abierta, con el desplegable abierto, en claro y en oscuro,
// a 1280 y a 390 px, en el tema v2 y en el clásico (mismas funciones en los dos).
for (const scheme of ["light", "dark"]) {
  test.describe(`CAT-11 · Plan 2027 con lo real en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      for (const tema of ["", "?tema=clasico"]) {
        test(`#plan2027Entrada y #plan2027Dialogo a ${viewport.width} px${tema ? " (clásico)" : ""}: sin fallos de contraste ni de accesibilidad`, async ({ page }) => {
          test.setTimeout(120000);
          await page.setViewportSize(viewport);
          await page.clock.install({ time: new Date(2026, 10, 27, 9, 0, 0) });
          await page.goto(`/index.html${tema}#plan`);
          await expect(page.locator("#plan2027Entrada")).toBeVisible({ timeout: 20000 });
          await page.evaluate(() => {
            [860, 880, 850, 870].forEach((value, index) => { expenseActuals[`expense-home|2026-${String(7 + index).padStart(2, "0")}`] = value; });
            applicationRenderRevision += 1;
          });
          const fmt = (results) => results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
          const entrada = await new AxeBuilder({ page }).include("#plan2027Entrada").analyze();
          expect(fmt(entrada), fmt(entrada).slice(0, 5).join("\n")).toEqual([]);
          await page.locator('#plan2027Entrada [data-p27="abrir"]').click();
          const hoja = page.locator("#plan2027Dialogo");
          await expect(hoja.locator(".p27-fila", { hasText: "Vivienda" })).toBeVisible();
          await hoja.locator("details.p27-grupo > summary").click();
          await page.mouse.move(0, 0);
          const r = await new AxeBuilder({ page }).include("#plan2027Dialogo").analyze();
          expect(fmt(r), fmt(r).slice(0, 5).join("\n")).toEqual([]);
        });
      }
    }
  });
}

// N3 (29/11/2026) · Patrimonio › Resumen, en claro y en oscuro, con el contraste incluido.
for (const scheme of ["light", "dark"]) {
  test(`N3 · Patrimonio › Resumen sin violaciones de accesibilidad, contraste incluido, en ${scheme === "light" ? "claro" : "oscuro"}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/index.html#patrimonio-resumen");
    await expect(page.locator("#patrimonioResumen [data-pat-res-neto]")).toBeVisible({ timeout: 20000 });
    const results = await new AxeBuilder({ page }).include("#patrimonio-resumen").analyze();
    expect(results.violations, results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`).join("\n")).toEqual([]);
  });
}

// N61 (D-N72, 4/12/2026): las tres preguntas de la Previsión v2 (regiones con nombre) y «Más herramientas de previsión», abierto, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`N61 · Previsión en tres preguntas en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Plan › Previsión: las tres preguntas y «Más herramientas» abierto, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.goto("/index.html#plan");
      await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
      await page.reload();
      await page.locator('[data-plan-tab="prevision"]').click();
      await expect(page.locator("#planPrevisionV2 section.prev-v2-pregunta").first()).toBeVisible({ timeout: 15000 });
      await abrirHerramientasPrevision(page);
      await expect(page.locator("#planBCard")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#planPrevisionV2").include("#prevV2Herramientas > summary").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// N25 (4/12/2026): el aviso de la pestaña de Safari en Hoy (simulada con navigator.standalone = false), con los pasos abiertos, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`N25 · aviso de la pestaña de Safari en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Hoy: el aviso, su botón y sus pasos, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.addInitScript(() => { Object.defineProperty(Navigator.prototype, "standalone", { configurable: true, get: () => false }); });
      await page.goto("/index.html#home");
      await page.waitForFunction(() => typeof copiaAvisoHoyHtml === "function" && typeof render === "function", null, { timeout: 20000 });
      await page.evaluate(() => {
        const hoy = isoLocalDate(new Date());
        baseData.transactions = mergeTransactions(baseData.transactions || [], [{ date: hoy, month: hoy.slice(0, 7), movement: "SUPER FICTICIO", details: "", amount: -12, balance: null, account: "CaixaBank", source: "Extracto" }]);
        delete scenarioSettings.lastEmergencyBackupAt;
        render();
      });
      const aviso = page.locator('#home [data-copia-aviso="hoy"]');
      await expect(aviso).toBeVisible({ timeout: 15000 });
      await aviso.locator(".copia-aviso-como summary").click();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include('#home [data-copia-aviso="hoy"]').analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// N31 (D-N74 C2, 4/12/2026): «¿Qué es esto?» en la cifra de Hoy, con la definición del suelo abierta, en claro y en oscuro.
for (const scheme of ["light", "dark"]) {
  test.describe(`N31 · ¿qué es esto? en modo ${scheme}`, () => {
    test.use({ colorScheme: scheme });
    test("Hoy: los términos con puntos y una definición abierta, sin fallos de contraste ni de accesibilidad", async ({ page }) => {
      await page.goto("/index.html#home");
      const hero = page.locator("#home .hoy-v2-hero");
      await expect(hero).toBeVisible({ timeout: 20000 });
      await hero.locator('button[data-que-es="suelo"]').first().click();
      await expect(hero.locator(".que-es-def")).toBeVisible();
      await page.mouse.move(0, 0);
      const results = await new AxeBuilder({ page }).include("#home .hoy-v2-hero").analyze();
      const fallos = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id}: ${node.target.join(" ")} ${node.any[0]?.data?.contrastRatio ?? ""}`));
      expect(fallos, fallos.slice(0, 5).join("\n")).toEqual([]);
    });
  });
}

// N115 (a) (8/12/2026, D-N88 c): el tema v2 entero, contraste incluido, y la letra mínima de 11 px. Medido ese día en estas 14 pantallas,
// claro y oscuro, a 390 y 1440 px: 134 nodos por debajo de 4,5:1 (26 combinaciones) y 9 tipos de texto por debajo de 11 px; tras el arreglo
// (tema-v2.css, bloque «N115 (a)»), 0 y 0. Es firme: un color o un tamaño nuevo que no llegue rompe aquí, con el nodo y la pantalla.
const N115_RUTAS = ["#home", "#movements", "#presupuesto-mes", "#prevision", "#planificacion-partidas", "#deuda-ruta", "#deuda-contratos",
  "#deuda-prestamo", "#inversion-cartera", "#patrimonio-resumen", "#cierre", "#analisis", "#ajustes", "#registrar"];
for (const scheme of ["light", "dark"]) {
  for (const width of [390, 1440]) {
    test.describe(`N115 · tema v2 en ${scheme} a ${width} px`, () => {
      test.use({ colorScheme: scheme, viewport: { width, height: 900 } });
      test("contraste ≥ 4,5:1 y letra ≥ 11 px en las 14 pantallas", async ({ page }) => {
        test.setTimeout(180000);
        await page.goto("/index.html");
        await page.waitForLoadState("networkidle");
        const fallos = [];
        for (const ruta of N115_RUTAS) {
          await page.evaluate((h) => { location.hash = h; }, ruta);
          await page.waitForTimeout(700);
          const res = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
          for (const v of res.violations) for (const n of v.nodes.slice(0, 3)) fallos.push(`${ruta} contraste: ${n.target.join(" ")} · ${(n.any[0] || {}).message || ""}`);
          const pequenos = await page.evaluate(() => {
            const out = [];
            for (const el of document.querySelectorAll("body *")) {
              if (!el.offsetParent && getComputedStyle(el).position !== "fixed") continue;
              const texto = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent.trim()).join("");
              if (!texto || el.closest("svg, sup, sub, .sr-only, .visually-hidden")) continue;
              const size = parseFloat(getComputedStyle(el).fontSize);
              if (size < 11) out.push(`${size}px ${el.tagName.toLowerCase()}.${[...el.classList].join(".")} «${texto.slice(0, 30)}»`);
            }
            return out.slice(0, 3);
          });
          for (const p of pequenos) fallos.push(`${ruta} letra: ${p}`);
        }
        expect(fallos, fallos.join("\n")).toEqual([]);
      });
    });
  }
}

// Auditoría Impeccable del 8/12/2026 (arreglado el 9/12): axe entero, no solo contraste, en las mismas 14 pantallas a 390 y 1440 px.
// Ese día salían 5 fallos críticos o serios: las pestañas de estrategia de Deuda › Plan (vista de siempre) role="tablist" sin role="tab"
// (critical; la auditoría no lo vio porque mira la vista nueva), las pestañas de Registrar con aria-selected sin role="tab" (critical), los selectores de
// titular de Ajustes sin nombre (critical), la banda de Previsión con role="img" y botones dentro (serious) y cuatro zonas que se
// desplazan sin poder llegar con el teclado (serious), más un <th> vacío en Partidas (minor). Tras el arreglo, 0 de cualquier impacto.
for (const width of [390, 1440]) {
  test.describe(`Auditoría 8/12 · axe entero a ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });
    test("ningún fallo de axe (fuera del contraste, que mide N115) en las 14 pantallas", async ({ page }) => {
      test.setTimeout(180000);
      await page.goto("/index.html");
      await page.waitForLoadState("networkidle");
      const fallos = [];
      for (const ruta of N115_RUTAS) {
        await page.evaluate((h) => { location.hash = h; }, ruta);
        await page.waitForTimeout(700);
        const res = await new AxeBuilder({ page }).disableRules(["color-contrast"]).analyze();
        for (const v of res.violations) for (const n of v.nodes.slice(0, 3)) fallos.push(`${ruta} ${v.impact} ${v.id}: ${n.target.join(" ")}`);
      }
      expect(fallos, fallos.join("\n")).toEqual([]);
    });
  });
}

// La cifra de Hoy no pisa «Fin de mes»: de 1024 a 1499 px la cabecera iba en dos columnas y la de la cifra bajaba a 0-218 px.
test.describe("Auditoría 8/12 · la cifra de Hoy cabe en su columna", () => {
  for (const width of [390, 1024, 1280, 1366, 1440, 1600]) {
    test(`a ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/index.html#home");
      const figura = page.locator("p.hoy-v2-figure").first();
      await expect(figura).toBeVisible({ timeout: 15000 });
      const m = await figura.evaluate((e) => {
        const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect();
        const s = document.querySelector(".hoy-v2-stats")?.getBoundingClientRect();
        const solapa = Boolean(s) && !(t.right <= s.left || t.left >= s.right || t.bottom <= s.top || t.top >= s.bottom);
        return { texto: Math.round(t.width), caja: Math.round(e.getBoundingClientRect().width), solapa };
      });
      expect(m.texto, `el texto mide ${m.texto} px y su caja ${m.caja}`).toBeLessThanOrEqual(m.caja + 1);
      expect(m.solapa, "la cifra se monta sobre las cifras de la derecha").toBe(false);
      // 9/12/2026: «Reserva protegida» (un término «¿qué es?») heredaba el alto mínimo de 38 px de los botones y bajaba su cifra 21 px
      // respecto a «Fin de mes». Las dos etiquetas, las dos cifras y las dos notas, a la misma altura.
      const filas = await page.locator(".hoy-v2-stat").evaluateAll((stats) => stats.map((s) => ["span", "strong", "small"].map((t) => Math.round(s.querySelector(t).getBoundingClientRect().top))));
      expect(filas.length).toBe(2);
      expect(filas[1], "etiqueta, cifra y nota de «Reserva protegida» a la altura de las de «Fin de mes»").toEqual(filas[0]);
    });
  }
});

// Registrar: pestañas de verdad, que se recorren con las flechas y solo la activa entra en el tabulador.
test("Auditoría 8/12 · las pestañas de Registrar van con las flechas", async ({ page }) => {
  await page.goto("/index.html#registrar");
  const saldo = page.locator('#registrarTabs [data-registrar-tab="balances"]');
  await expect(saldo).toBeVisible({ timeout: 15000 });
  await expect(page.locator("#registrarTabs")).toHaveAttribute("role", "tablist");
  await saldo.focus();
  await page.keyboard.press("ArrowRight");
  const reales = page.locator('#registrarTabs [data-registrar-tab="actuals"]');
  await expect(reales).toHaveAttribute("aria-selected", "true");
  await expect(reales).toBeFocused();
  await expect(saldo).toHaveAttribute("tabindex", "-1");
  await page.keyboard.press("End");
  await expect(page.locator('#registrarTabs [data-registrar-tab="batch"]')).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(saldo).toHaveAttribute("aria-selected", "true");
});

// Auditoría Impeccable del 8/12/2026, puntos de diseño (9/12): dianas (axe target-size, WCAG 2.5.8: 2 fallos ese día, la casilla
// «La financio» de Partidas y «Herramientas avanzadas» de Inversión), ninguna tarjeta dentro de otra (el gráfico y el libro de
// operaciones de Inversión lo eran) y las etiquetas de cifras que iban a 11,5 px, a 12,5 o más.
for (const width of [390, 1440]) {
  test.describe(`Auditoría 8/12 · diseño a ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });
    test("dianas de 24 px o bien separadas, sin tarjetas anidadas y etiquetas de cifras a 12,5 px", async ({ page }) => {
      test.setTimeout(180000);
      await page.goto("/index.html");
      await page.waitForLoadState("networkidle");
      const fallos = [];
      for (const ruta of N115_RUTAS) {
        await page.evaluate((h) => { location.hash = h; }, ruta);
        await page.waitForTimeout(700);
        const res = await new AxeBuilder({ page }).withRules(["target-size"]).analyze();
        for (const v of res.violations) for (const n of v.nodes.slice(0, 3)) fallos.push(`${ruta} diana: ${n.target.join(" ")}`);
        const otros = await page.evaluate(() => {
          const vis = (e) => e.getClientRects().length > 0 && !e.closest("[hidden]");
          const sec = document.querySelector("main section.view-section:not([hidden])") || document;
          const out = [...sec.querySelectorAll(".e19-card .e19-card")].filter(vis).filter((e) => getComputedStyle(e).borderLeftStyle !== "none" || getComputedStyle(e).boxShadow !== "none").map((e) => `tarjeta anidada: ${e.id || e.className}`);
          for (const e of sec.querySelectorAll(":is(.asesor-decision-stat, .e19-registrar-recalc-item, .account-balance-chip) > span")) {
            if (vis(e) && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12.5) out.push(`etiqueta a ${getComputedStyle(e).fontSize}: «${e.textContent.trim().slice(0, 30)}»`);
          }
          return out.slice(0, 3);
        });
        for (const o of otros) fallos.push(`${ruta} ${o}`);
      }
      expect(fallos, fallos.join("\n")).toEqual([]);
    });
  });
}
