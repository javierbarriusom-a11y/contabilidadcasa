const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// Aviso del propietario, 24/12/2026: al tocar «Reserva protegida» en Hoy (pantalla ancha), la explicación se llevaba la columna de la cifra principal, que salía a un dígito por línea y pisada.
// Se abren todas las explicaciones de la cabecera, una a una y juntas. Datos de la demo.
const medir = (page) => page.evaluate(() => {
  const caja = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; };
  const pisa = (a, b) => a.x < b.r - 1 && b.x < a.r - 1 && a.y < b.b - 1 && b.y < a.b - 1;
  const cabecera = document.querySelector("#hoyV2 .hoy-v2-hero-head");
  const cifra = cabecera.querySelector(".hoy-v2-figure");
  const [izquierda, derecha] = [...cabecera.children].map(caja);
  const cifras = [...cabecera.querySelectorAll(".hoy-v2-stat")].map(caja);
  const texto = document.createRange();
  texto.selectNodeContents(cifra);
  return {
    lineas: new Set([...texto.getClientRects()].map((r) => Math.round(r.top))).size,
    pisada: pisa(izquierda, derecha) || pisa(caja(texto), derecha) || cifras.some((a, i) => cifras.some((b, j) => j > i && pisa(a, b))),
    fuera: [...cabecera.querySelectorAll("*")].some((el) => el.getBoundingClientRect().right > cabecera.getBoundingClientRect().right + 1),
    desborda: document.documentElement.scrollWidth > window.innerWidth,
  };
});

for (const tema of ["tabler", "v2"]) {
  test(`abrir las explicaciones de Hoy no aplasta la cifra principal a ningún ancho (${tema})`, { tag: tema === "tabler" ? ["@safari"] : [] }, async ({ page }) => {
    test.setTimeout(60000);
    await page.goto(`/index.html?tema=${tema}#home`);
    const terminos = page.locator("#hoyV2 .hoy-v2-hero-head [data-que-es]");
    await expect(terminos.first()).toBeVisible();
    const bien = { lineas: 1, pisada: false, fuera: false, desborda: false };
    for (const width of [390, 1024, 1280, 1499, 1500, 1600, 1920, 2560]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await medir(page), `cerradas, ${width} px`).toEqual(bien);
      const n = await terminos.count();
      expect(n).toBeGreaterThan(1);
      for (let i = 0; i < n; i += 1) {
        await terminos.nth(i).click();
        expect(await medir(page), `con ${i + 1} abiertas, ${width} px`).toEqual(bien);
      }
      if (process.env.FOTOS && [390, 1600].includes(width)) await page.locator("#hoyV2 .hoy-v2-hero").screenshot({ path: `${process.env.FOTOS}/hoy-explicacion-${tema}-${width}.png` });
      for (let i = 0; i < n; i += 1) await terminos.nth(i).click();
      await expect(page.locator("#hoyV2 .hoy-v2-hero-head .que-es-def")).toHaveCount(0);
    }
  });
}
