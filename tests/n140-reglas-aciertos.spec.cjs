const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// N140 (15/12/2026; D-N91 «sí», recortada por la auditoría del 14/12; solo con ?v3=1) · en la lista «N reglas por palabras» de Movimientos, cada regla dice
// cuántas veces ha acertado en los 90 días que acaban en el último movimiento cargado. Datos FICTICIOS. Sin la bandera, la lista es la de siempre.
async function preparar(page, url, { corto = false } = {}) {
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* sin almacenamiento */ } });
  await page.reload();
  await expect(page.locator("#movimientosV2, #movements").first()).toBeAttached({ timeout: 15000 });
  await page.evaluate((corto) => {
    const fila = availableSeriesRows("expense")[0];
    const rowKey = seriesKeyForRow(fila);
    const regla = (palabras) => {
      const built = FinanceCanonicalPatternRules.build({ kind: "expense", words: palabras, rowKey, label: "x", now: "2026-12-10" });
      movementMappings[built.key] = built.value;
    };
    regla("pepa ficticia"); // solo acertó hace meses
    regla("tienda ficticia"); // sigue acertando
    const fechas = corto ? ["2026-11-20", "2026-12-01"] : ["2026-05-10", "2026-11-20", "2026-12-01", "2026-12-10"];
    const textos = corto ? ["COMPRA TIENDA FICTICIA", "COMPRA TIENDA FICTICIA"] : ["BIZUM A PEPA FICTICIA", "COMPRA TIENDA FICTICIA", "COMPRA TIENDA FICTICIA", "OTRO GASTO SUELTO"];
    baseData.transactions = fechas.map((date, i) => ({ date, month: date.slice(0, 7), movement: textos[i], details: "", amount: -20 - i, accountId: "c1" }));
  }, corto);
}
const lineas = (page) => page.evaluate(() => movV2ReglasPalabras().map((r) => ({ palabras: r.shown, movimientos: r.movimientos, aciertos90: r.aciertos90, linea: movV2ReglaLinea90(r) })));

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
  test(`con ?v3=1 cada regla dice sus aciertos en 90 días y cuántas hay para revisar, a ${viewport.width} px`, async ({ page }) => {
    test.setTimeout(90000);
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    await page.setViewportSize(viewport);
    await preparar(page, "/index.html?v3=1#movimientos");
    const hechas = await lineas(page);
    const pepa = hechas.find((r) => /pepa/i.test(r.palabras));
    const tienda = hechas.find((r) => /tienda/i.test(r.palabras));
    expect(pepa.movimientos).toBe(1); // sigue contando «ahora clasifica» de siempre (todo el histórico)
    expect(pepa.aciertos90).toBe(0);
    expect(pepa.linea).toContain("Sin aciertos en 90 días");
    expect(pepa.linea).toContain("de temporada");
    expect(tienda.aciertos90).toBe(2);
    expect(tienda.linea).toBe("Ha acertado 2 veces en 90 días.");
    const html = await page.evaluate(() => movV2ReglasHtml());
    expect(html).toContain("2 reglas por palabras · 1 para revisar");
    expect(html).toContain("mov-v2-regla-90");
    expect(errores).toEqual([]);
  });
}

test("con menos de 90 días de movimientos no se juzga: «aún no se puede decir» y nada «para revisar»", async ({ page }) => {
  test.setTimeout(90000);
  await preparar(page, "/index.html?v3=1#movimientos", { corto: true });
  const hechas = await lineas(page);
  expect(hechas.every((r) => r.aciertos90 === null)).toBe(true);
  expect(hechas[0].linea).toContain("Aún no se puede decir");
  const html = await page.evaluate(() => movV2ReglasHtml());
  expect(html).not.toContain("para revisar");
});

test("sin ?v3=1 la lista de reglas es la de siempre: ni línea de 90 días ni «para revisar»", async ({ page }) => {
  test.setTimeout(90000);
  await page.addInitScript(() => sessionStorage.setItem("rediseno-v3", "0")); // ?v3=0: la app de antes de que el rediseño fuera de serie (16/12)
  await preparar(page, "/index.html#movimientos");
  const hechas = await lineas(page);
  expect(hechas.every((r) => r.aciertos90 === null && r.linea === "")).toBe(true);
  const html = await page.evaluate(() => movV2ReglasHtml());
  expect(html).toContain("2 reglas por palabras</summary>");
  expect(html).not.toContain("mov-v2-regla-90");
});
