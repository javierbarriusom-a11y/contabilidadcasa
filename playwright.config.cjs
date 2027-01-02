const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  // N7 (28/11/2026): un solo proceso, como siempre (las pruebas corren en el orden del fichero, una detrás de otra). Lo que cambia es que
  // e2e, a11y y safari son «fullyParallel»: no para correr a la vez, sino para que `--shard` pueda repartir sus pruebas entre trabajos
  // del CI (con un fichero de 300 pruebas, sin esto el reparto es por fichero y un trozo se lo lleva todo).
  workers: 1,
  retries: 0,
  reporter: "line",
  use: {
    baseURL: "http://127.0.0.1:4182",
    browserName: "chromium",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    // Servidor que solo registra las peticiones que fallan: las ~120.000 líneas de peticiones correctas enterraban en el log del
    // CI el error de la prueba que fallaba (tools/serve-dist.py).
    command: "npm run build:site && python3 tools/serve-dist.py 4182 dist",
    url: "http://127.0.0.1:4182/index.html",
    reuseExistingServer: true,
  },
  projects: [
    // e18-visual-regression compara píxeles: fija el canal "chrome" real (no el Chromium empaquetado
    // con Playwright) para que el render de fuentes/GPU sea reproducible entre ejecuciones.
    { name: "desktop", testMatch: "e18-visual-regression.spec.cjs", use: { channel: "chrome", viewport: { width: 1280, height: 720 } } },
    { name: "mobile", testMatch: "e18-visual-regression.spec.cjs", use: { ...devices["iPhone 13"], channel: "chrome", viewport: { width: 390, height: 844 } } },
    // QA-1: acepta comportamiento, no píxeles — sin canal fijado, usa el Chromium que Playwright
    // resuelva en cada máquina (el empaquetado por defecto), sin depender de tener Chrome instalado.
    { name: "e2e", fullyParallel: true, testMatch: ["qa1-flujos-completos.spec.cjs", "formulario-antes-de-vista.spec.cjs", "aviso-deshacer-antiguas.spec.cjs", "procedencia-copia.spec.cjs", "entradas-todo-o-nada.spec.cjs", "deshacer-lote-reales.spec.cjs", "cuenta-apartada.spec.cjs", "guardado-fallido.spec.cjs", "guardado-fiabilidad.spec.cjs", "pestana-decidir.spec.cjs", "dia-no-guardado.spec.cjs", "f0-marino-destinos.spec.cjs", "d3-resumen-plegable.spec.cjs", "hoy-explicacion-columna.spec.cjs", "ajustes-pliegues.spec.cjs", "n149-forzado.spec.cjs", "nube-dos-versiones.spec.cjs", "importar-todo-o-nada.spec.cjs", "importar-cuota-real.spec.cjs", "gasto-variable-sin-plan.spec.cjs", "pv7-foto-mes.spec.cjs", "pv7-acierto-mes.spec.cjs", "pv8-seguro-incluido.spec.cjs", "plan-colchon.spec.cjs", "titulo-por-enlace.spec.cjs", "version-anterior.spec.cjs", "plan-huchas.spec.cjs", "agenda-visible.spec.cjs", "pestana-agenda.spec.cjs", "pv9-deja-de-contar.spec.cjs", "n151-peso-arranque.spec.cjs", "n144-mes-raro.spec.cjs", "n146-gastos-anuales.spec.cjs", "n145-grafico-agenda.spec.cjs", "n158-liquidacion-directa.spec.cjs", "n160-cartera-plegada.spec.cjs", "n141-extracto-parecido.spec.cjs", "cierre-historico.spec.cjs", "n140-reglas-aciertos.spec.cjs", "n162-ajustes-hechos.spec.cjs", "n163-mapa-agenda.spec.cjs", "pv8-vencimientos-diagnostico.spec.cjs", "pv8-trazado-datos.spec.cjs", "guardado-atomico-prueba.spec.cjs", "almacenamiento-lleno-diagnostico.spec.cjs", "importar-aparte.spec.cjs", "cargos-identicos.spec.cjs", "importar-repetidos.spec.cjs", "importacion-identidad-diagnostico.spec.cjs", "n96-metas-agenda.spec.cjs", "n168-veredicto.spec.cjs", "n164-por-revisar.spec.cjs", "n167-fiabilidad.spec.cjs", "n165-naturaleza.spec.cjs", "n170-fijar-dia.spec.cjs", "n171-revisar-datos.spec.cjs", "n176-cuota-al-plan.spec.cjs", "pv3-ocurrencia-estado.spec.cjs", "agenda-registrar.spec.cjs", "pv1-hoja-agenda.spec.cjs", "agenda-fecha-coherencia.spec.cjs", "c869-control-financiero.spec.cjs", "tema-tabler.spec.cjs", "recuperar-partidas.spec.cjs", "f0-piloto-marino.spec.cjs", "f2-control-interactivo.spec.cjs", "f2-hoy-disponible.spec.cjs", "f4-llegara-tarde.spec.cjs", "pv6-cola-fechas.spec.cjs", "hoy-ventana-corta.spec.cjs", "pv5-sin-inciertos.spec.cjs", "tema-v2-media-480.spec.cjs", "f2-control-referencia.spec.cjs", "control-comparar-meses.spec.cjs", "control-meses-partidas.spec.cjs", "n75-tabla-vista-previa.spec.cjs", "ocultar-cifras-sin-guardado.spec.cjs", "pulso-saldo-ausente.spec.cjs", "recuperar-contrasena.spec.cjs"], use: { viewport: { width: 1280, height: 720 }, launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {} } },
    // OPT-4: axe-core contra las pantallas que QA-1 ya visita. Igual que "e2e", sin canal de Chrome
    // fijado — no comprueba píxeles, así que no necesita el Chrome real del proyecto "desktop".
    { name: "a11y", fullyParallel: true, testMatch: "opt4-axe-accessibility.spec.cjs", use: { viewport: { width: 1280, height: 720 }, launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {} } },
    // P4: presupuesto de rendimiento por pantalla (tiempo de apertura + llamadas al desglose de planificación).
    { name: "perf-screens", testMatch: "p4-presupuesto-pantallas.spec.cjs", use: { viewport: { width: 1280, height: 720 }, launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {} } },
    // RD-WK (P14 del rediseño, 19/10/2026): las pruebas de las pantallas v2 a 390 px (etiqueta @safari en qa1) repetidas en
    // WebKit, el motor del Safari del iPhone del hogar. Se instala aparte en el CI (`npx playwright install --with-deps webkit`).
    // Un reintento, solo aquí y solo en el CI (decisión del hogar del 28/10/2026): en un día fallaron de vez en cuando tres
    // pruebas distintas que solo corren en WebKit. Lo que pasa al reintentarlo queda como «flaky» y su primer intento, en el
    // registro (paso de Safari en pages.yml); dos fallos seguidos siguen bloqueando. Chromium no reintenta.
    // 17/11/2026: con movimiento reducido. `html { scroll-behavior: smooth }` hace que WebKit anime el desplazamiento con el
    // que Playwright acerca un elemento antes de pulsarlo, y el clic cae donde estaba un instante antes: XDA-10 en #625,
    // «CLA-01 y CLA-02» en #628 e «Importar v2» y «Hoy, cambio 2» en el despliegue 1447 fallaron así. La app ya quita
    // animaciones y desplazamiento suave con `prefers-reduced-motion` (styles.css, OPT-9); nada de su lógica depende de ello.
    // 2/1/2027: va en `contextOptions`. Suelto en `use`, Playwright lo ignoraba sin avisar y la página seguía animando el desplazamiento:
    // un toque podía caer en otro sitio hasta agotar el tiempo. importar-todo-o-nada.spec.cjs comprueba que llega al navegador.
    // 25/12/2026: también los flujos de diciembre (Agenda, importar, seguros, colchón, nube): hasta entonces solo se habían probado en Chromium.
    { name: "safari", fullyParallel: true, testMatch: ["guardado-fiabilidad.spec.cjs", "aviso-deshacer-antiguas.spec.cjs", "procedencia-copia.spec.cjs", "qa1-flujos-completos.spec.cjs", "formulario-antes-de-vista.spec.cjs", "entradas-todo-o-nada.spec.cjs", "deshacer-lote-reales.spec.cjs", "cuenta-apartada.spec.cjs", "pv1-hoja-agenda.spec.cjs", "agenda-registrar.spec.cjs", "importar-todo-o-nada.spec.cjs", "importar-cuota-real.spec.cjs", "gasto-variable-sin-plan.spec.cjs", "importar-repetidos.spec.cjs", "plan-colchon.spec.cjs", "pv8-seguro-incluido.spec.cjs", "pv9-deja-de-contar.spec.cjs", "pv7-acierto-mes.spec.cjs", "nube-dos-versiones.spec.cjs", "titulo-por-enlace.spec.cjs", "n170-fijar-dia.spec.cjs", "hoy-explicacion-columna.spec.cjs", "agenda-visible.spec.cjs", "plan-huchas.spec.cjs", "recuperar-contrasena.spec.cjs"], grep: /@safari/, retries: process.env.CI ? 1 : 0, use: { ...devices["iPhone 13"], browserName: "webkit", viewport: { width: 390, height: 844 }, contextOptions: { reducedMotion: "reduce" } } },
  ],
});
