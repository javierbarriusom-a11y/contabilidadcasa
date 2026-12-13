const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Distill tanda B (14/12/2026, opción A del hogar): cada grupo de Ajustes lleva sus fichas en un desplegable cerrado (`details.ajustes-pliegue`).
// Lo importante no es que se pliegue, sino que nada quede inalcanzable: los enlaces profundos, el buscador y los avisos tienen que abrir el grupo.

const GRUPOS = ["hogar", "reserva", "seguros", "fiscal", "patrimonio", "laboratorio", "operacion", "datos"];

// Un destino de dentro de cada grupo, de los que la app lleva a la vista o enfoca desde otras pantallas.
const DESTINOS = [
  { grupo: "hogar", selector: "#a18RuleList" },
  { grupo: "reserva", selector: "#ajustesReserve" },
  { grupo: "reserva", selector: "#ajustesLiquidityFloor" },
  { grupo: "laboratorio", selector: "[data-fep-interruptor]" },
  { grupo: "datos", selector: "#recordatoriosCard" },
  { grupo: "datos", selector: "#exportStateBackup" },
];

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test.describe(`Distill B · Ajustes plegado a ${viewport.width} px`, () => {
    test.use({ viewport });

    async function abrirAjustes(page) {
      await page.goto("/index.html#ajustes");
      await expect(page.locator("#ajustes-hogar-title")).toBeAttached({ timeout: 20000 });
    }

    test("cada grupo trae su desplegable y las fichas dentro, sin tarjetas anidadas", async ({ page }) => {
      test.setTimeout(60000);
      const errores = [];
      page.on("pageerror", (e) => errores.push(String(e)));
      await abrirAjustes(page);
      for (const g of GRUPOS) {
        const pliegue = page.locator(`#ajustes-${g} > details.ajustes-pliegue#ajustesPliegue-${g}`);
        await expect(pliegue, g).toHaveCount(1);
        expect(await pliegue.locator(":scope > summary").textContent(), `${g}: el resumen dice qué hay dentro`).toMatch(/\S{4}/);
        expect(await pliegue.locator(".e19-card").count(), `${g}: ninguna tarjeta dentro de la tarjeta`).toBe(0);
      }
      expect(errores).toEqual([]);
    });

    for (const { grupo, selector } of DESTINOS) {
      test(`enlace profundo: scrollIntoView y focus sobre ${selector} abren «${grupo}»`, async ({ page }) => {
        test.setTimeout(60000);
        await abrirAjustes(page);
        const pliegue = page.locator(`#ajustesPliegue-${grupo}`);
        await pliegue.evaluate((d) => { d.open = false; });
        await page.evaluate((sel) => document.querySelector(sel).scrollIntoView(), selector);
        await expect(pliegue).toHaveJSProperty("open", true);
        await expect(page.locator(selector).first()).toBeVisible();
        // y por foco: se cierra, se vuelve a enfocar
        await pliegue.evaluate((d) => { d.open = false; });
        await page.evaluate((sel) => document.querySelector(sel).focus(), selector);
        await expect(pliegue).toHaveJSProperty("open", true);
      });
    }

    test("enfocar el resumen del desplegable no lo abre, y un clic sí", async ({ page }) => {
      test.setTimeout(60000);
      await abrirAjustes(page);
      const pliegue = page.locator("#ajustesPliegue-seguros");
      await pliegue.evaluate((d) => { d.open = false; });
      await page.evaluate(() => document.querySelector("#ajustesPliegue-seguros > summary").focus());
      await expect(pliegue).toHaveJSProperty("open", false);
      await pliegue.locator(":scope > summary").click();
      await expect(pliegue).toHaveJSProperty("open", true);
    });

    test("un aviso dentro de un grupo plegado lo dice en el resumen y abre el grupo una vez", async ({ page }) => {
      test.setTimeout(60000);
      await abrirAjustes(page);
      const pliegue = page.locator("#ajustesPliegue-fiscal");
      await pliegue.evaluate((d) => { d.open = false; });
      await page.evaluate(() => { document.getElementById("ajustesAssumptionExpiryRadar").hidden = false; });
      await expect(pliegue.locator(":scope > summary .ajustes-pliegue-aviso")).toHaveText(/Supuestos caducados/);
      await expect(pliegue).toHaveJSProperty("open", true);
      await page.evaluate(() => { document.getElementById("ajustesAssumptionExpiryRadar").hidden = true; });
      await expect(pliegue.locator(":scope > summary .ajustes-pliegue-aviso")).toHaveCount(0);
      // ya se abrió una vez: si el hogar lo cierra, no se le vuelve a abrir
      await pliegue.evaluate((d) => { d.open = false; });
      await page.evaluate(() => { document.getElementById("ajustesAssumptionExpiryRadar").hidden = false; });
      await expect(pliegue).toHaveJSProperty("open", false);
    });

    test("«Datos y exportación» dice cuándo fue la última copia en su resumen", async ({ page }) => {
      test.setTimeout(60000);
      await abrirAjustes(page);
      await expect(page.locator("#ajustesPliegue-datos > summary [data-ajustes-copia]")).toHaveText(/Copia|copia/, { timeout: 15000 });
    });

    test("el modo sesión con asesor oculta «Herramientas» aunque esté dentro del desplegable", async ({ page }) => {
      test.setTimeout(60000);
      await abrirAjustes(page);
      const resultado = await page.evaluate(() => {
        const marcas = [...document.querySelectorAll("#ajustes details.ajustes-pliegue p.e19-ajustes-group-title")].filter((p) => (p.textContent || "").trim() === "Herramientas");
        const antes = marcas.map((p) => p.hidden);
        globalThis.applyAdvisorSessionMode?.(true);
        const activado = marcas.map((p) => p.hidden);
        const resumenes = [...document.querySelectorAll("#ajustes details.ajustes-pliegue > summary")].map((s) => s.hidden);
        globalThis.applyAdvisorSessionMode?.(false);
        const desactivado = marcas.map((p) => p.hidden);
        return { n: marcas.length, antes, activado, resumenes, desactivado };
      });
      expect(resultado.n).toBeGreaterThan(0);
      expect(resultado.antes.every((h) => h === false)).toBe(true);
      expect(resultado.activado.every((h) => h === true)).toBe(true);
      expect(resultado.resumenes.every((h) => h === false)).toBe(true);
      expect(resultado.desactivado.every((h) => h === false)).toBe(true);
    });

    test("el buscador de Ajustes (?v3=1) indexa las fichas de dentro de cada desplegable, no el desplegable", async ({ page }) => {
      test.setTimeout(60000);
      await page.goto("/index.html?v3=1#ajustes");
      await expect(page.locator("#ajustes-hogar-title")).toBeAttached({ timeout: 20000 });
      const titulos = await page.evaluate(() => globalThis.FinanceAjustesBuscador.indexar(document).map((e) => e.titulo));
      for (const esperado of ["Reserva operativa", "Suelo de liquidez", "Inventario de pólizas", "Tablas fiscales", "Cuentas remuneradas"]) {
        expect(titulos, esperado).toContain(esperado);
      }
      expect(titulos.some((t) => /^(Hogar compartido|Exportar)/.test(t)), "también las de Datos").toBe(true);
      expect(titulos.length).toBeGreaterThan(20);
    });
  });
}
