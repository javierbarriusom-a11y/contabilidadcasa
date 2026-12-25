const { test, expect } = require("./helpers/navegador-resiliente.cjs");
const { AxeBuilder } = require("@axe-core/playwright");

// D2 (roadmap, fase 5): con el piloto marino, V3 y Agenda encendidos, los seis destinos y «Añadir» tienen que hacer lo mismo que en Tabler.
const PILOTO = "/index.html?tema=tabler&variante=marino&v3=1&agenda=1#home";
const DESTINOS = [
  ["home", "Hoy"], ["control-cuentas", "Control"], ["movements", "Movimientos"],
  ["plan", "Plan"], ["patrimonio-resumen", "Patrimonio"], ["escenario-simular", "Decidir"],
];
const listo = (page) => expect(page.locator("#hoyV2 .hoy-v2-figure")).toBeVisible({ timeout: 20000 });
const navegacion = (width) => (width < 861 ? "#barraDestinosV2" : "#navDestinosV2 .nav-v2-destinos");

for (const [width, height] of [[390, 844], [1440, 900]]) {
  for (const oscuro of [false, true]) {
    test(`marino: los seis destinos abren su pantalla a ${width} px${oscuro ? " en oscuro" : ""}`, async ({ page }) => {
      test.setTimeout(90000);
      const errores = [];
      page.on("pageerror", (e) => errores.push(String(e)));
      await page.setViewportSize({ width, height });
      if (oscuro) await page.emulateMedia({ colorScheme: "dark" });
      await page.goto(PILOTO);
      await listo(page);
      const nav = page.locator(navegacion(width));
      const enlaces = nav.locator("[data-destino] > a[href], a[data-destino]");
      await expect(enlaces).toHaveCount(6);
      // De atrás adelante: así también se pulsa «Hoy» estando fuera de él.
      for (const [id, nombre] of [...DESTINOS].reverse()) {
        const enlace = nav.locator(`a[href="#${id}"]`).first();
        await expect(enlace).toContainText(nombre);
        await enlace.click();
        await expect(page.locator(`#${id}`)).toBeVisible();
        await expect(page.locator(".view-section:visible")).toHaveCount(1);
        await expect(nav.locator(`a[href="#${id}"]`).first()).toHaveAttribute("aria-current", "page");
        await expect(page.locator("html")).toHaveAttribute("data-variante", "marino");
        const { violations } = await new AxeBuilder({ page }).include(navegacion(width)).withRules(["color-contrast"]).analyze();
        expect(violations.flatMap((v) => v.nodes.map((n) => `${id}: ${n.target} ${n.failureSummary}`))).toEqual([]);
      }
      expect(errores).toEqual([]);
    });
  }

  for (const oscuro of [false, true]) test(`marino: «Añadir» conserva sus cuatro opciones a ${width} px${oscuro ? " en oscuro" : ""}`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height });
    if (oscuro) await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(PILOTO);
    await listo(page);
    const boton = page.locator(width < 861 ? "#anadirFabV2" : "#anadirMenuV2");
    const hoja = page.locator("#anadirDialogo");
    if (width < 861) { // en el menú de escritorio el botón es solo un icono, y axe no mide el contraste de los iconos
      const delBoton = await new AxeBuilder({ page }).include("#anadirFabV2").withRules(["color-contrast"]).analyze();
      expect(delBoton.passes.length).toBe(1);
      expect(delBoton.violations.flatMap((v) => v.nodes.map((n) => n.failureSummary))).toEqual([]);
    }
    await boton.click();
    await expect(hoja.locator("[data-anadir-opcion]")).toHaveCount(4);
    const { violations } = await new AxeBuilder({ page }).include("#anadirDialogo").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join()}`)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(hoja).toBeHidden();
    await expect(boton).toBeFocused();
    const destinos = {
      gasto: () => expect(page.locator("#homeQuickExpenseDialog")).toBeVisible(),
      extracto: () => expect(page.locator("#registrarTab-import")).toHaveAttribute("aria-selected", "true"),
      saldo: () => expect(page.locator("#registrarTab-balances")).toHaveAttribute("aria-selected", "true"),
      reales: () => expect(page.locator("#registrar-mes")).toBeVisible(),
    };
    for (const [opcion, llega] of Object.entries(destinos)) {
      await page.goto("about:blank"); // la misma dirección no recarga: el formulario anterior seguiría abierto
      await page.goto(PILOTO);
      await listo(page);
      if (opcion === "saldo") { // Saldos es la pestaña de entrada: se deja otra elegida para ver que «Añadir» la cambia
        await page.evaluate(() => { location.hash = "#datos-importar"; });
        await expect(page.locator("#registrarTab-import")).toHaveAttribute("aria-selected", "true");
        await page.evaluate(() => { location.hash = "#home"; });
        await listo(page);
      }
      await boton.click();
      await hoja.locator(`[data-anadir-opcion="${opcion}"]`).click();
      await expect(hoja).toBeHidden();
      await llega();
    }
  });
}

// La variante solo cambia colores: la barra y «Añadir» ocupan lo mismo que en Tabler, cuya medida ya comprueba tema-tabler.spec.cjs.
for (const width of [375, 390, 429, 430]) {
  test(`marino: la barra y «Añadir» miden como en Tabler a ${width} px`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 800 });
    const medir = () => page.evaluate(() => [...document.querySelectorAll("#barraDestinosV2 a, #barraDestinosV2 a span, #anadirFabV2")]
      .map((el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(" "); })
      .concat(getComputedStyle(document.body).paddingBottom)); // el hueco que la página reserva bajo la barra
    await page.goto("/index.html?tema=tabler&variante=0&v3=1&agenda=1#home");
    await listo(page);
    const tabler = await medir();
    expect(tabler).toHaveLength(14);
    await page.goto(PILOTO);
    await listo(page);
    await expect(page.locator("html")).toHaveAttribute("data-variante", "marino");
    expect(await medir()).toEqual(tabler);
  });
}
