# Estado del proyecto

Fecha de revisión: 19 de octubre de 2026 (sesión 320). **Único backlog vivo desde el 5/11/2026: `BACKLOG_NOVIEMBRE_OLEADA_1.md` (§0, §1 y §4); reglas, recetas y panel en `BACKLOG_DEFINITIVO.md` (§4, §10 y §12); plan de los WP en `docs/PLAN_DESARROLLO_DEFINITIVO.md`. Desarrollo iniciado el 3/10/2026: Ola 1 en curso.**

## Índice de decisiones vigentes (GOB3 — trimestral, T3 2026: jul-sep)

Este documento se archiva por bloques desde el 28 de septiembre de 2026 (sesión 258): cuando
supera unas ~100 entradas de cierre de sesión recientes, las más antiguas se mueven tal cual (sin
resumir ni perder detalle) a `docs/historial/`, con un enlace aquí mismo. Este índice no repite el
detalle de cada cierre — vive en su propia entrada, en orden cronológico descendente más abajo —
solo señala qué decisiones de fondo siguen aplicando *hoy*, para no tener que releer el historial
completo. Se regenera una vez por trimestre (próxima revisión: T4 2026, oct-dic); una decisión que
quede invalidada por un cierre posterior se retira de aquí en la siguiente regeneración, no al
momento.

- **Plan de UX por olas (30 de septiembre de 2026, sesiones 268–279)**: decisiones del hogar que siguen aplicando — camino B de la Ola 1 (nueve pantallas, ritmos como
  rótulos, **cero pantallas nuevas**); retirar una pantalla = **redirigir sin borrar código** y solo con el informe «Uso de la app» y OK pantalla a pantalla (el contador vive
  en el navegador de cada dispositivo); rendimiento «carga honesta» (pantallas ocultas de partida, cabecera en su estado final, LCP de Lighthouse a aviso con el mismo umbral,
  puerta `test:load-budget` de contenido de Hoy en visita repetida); **nunca cambiar umbrales de CI ni relajar una prueba para dar verde**. Móviles del hogar: iPhone 17 e
  iPhone 15 Pro. La Ola 2 (Hoy con veredicto, modo consulta) **espera cinco decisiones del hogar**; el modo consulta recomendado es solo nivel 1 y **no protege** —el nivel 2
  contradice `docs/OPT22_MODELO_HOGAR.md`—. Estado completo, bloqueos y deuda técnica en `BACKLOG_UX_OLAS.md`.
- **Repositorio vivo**: `contabilidadcasa` es el único repositorio en desarrollo; `finanzas-casa-def`
  queda congelado desde el 10 de agosto de 2026 y no recibe cambios. Detalle y motivo en `CLAUDE.md`.
- **Publicación sin pedir permiso cada vez**: validar → actualizar estado → commit/push → PR en
  borrador → fusionar a `main` en cuanto el CI esté en verde, todo en el mismo turno, sin
  confirmación explícita en cada paso (decisión del 10 de agosto de 2026, `CLAUDE.md`). Los frenos
  (no publicar en rojo, nunca push directo a `main`, nunca hacia `finanzas-casa-def`, consultar si
  el cambio va más allá de lo pedido o borra datos) siguen en pie.
- **Ninguna acción financiera real se ejecuta sola** (`A11-4`): comprar, vender, amortizar,
  transferir o tomar deuda nueva siempre exige confirmación explícita del hogar. Todo motor nuevo,
  incluida la Oleada 3 completa, respeta este contrato — nunca se ha revisado ni se espera revisar.
- **Reparto por titular (`p1`/`p2`/`household`)**: el modelo de propiedad de deuda (`E14`),
  gastos compartidos (`A18-1`/`A18-2`/`A18-3`, `canonical-household-split.js`) y hogar compartido
  remoto con roles y áreas (`E9-1`/`RGX1`/`RGX2`) coexisten como fuentes de "quién es quién" — no se
  ha unificado en un único modelo de identidad, y no hace falta mientras ninguna de las tres
  necesite leer a las otras dos.
- **El crédito Lombard (`APX2`/`APX3`) queda fuera del guardarraíl general de deuda (`AP4`)**: tiene
  garantía real y un perfil de riesgo distinto al resto de deuda para invertir; toda tarea nueva de
  apalancamiento (`LEV1`, `LEV3`...) respeta la misma exclusión salvo que se declare lo contrario.
  El techo de `LEV1` sí aplica a la deuda Lombard tomada, solo el guardarraíl de condiciones mínimas
  (`AP4`) no.
- **Sin serie histórica de valoraciones por posición ni clasificación de clase de activo/sector/
  divisa**: hueco de datos documentado desde la Oleada 2 (`APX4`/`IVX1`/`IVX5`) que sigue vigente y
  ya ha reducido el alcance de varias tareas de la Oleada 3 (`INV1`, `INV2`, `INV4`, `LEV5`, `LEV6`).
  Cualquier tarea nueva que necesite correlación o volatilidad de cartera real choca con el mismo
  hueco hasta que se decida abrir esa dimensión de datos.
- **La app puede ser directiva, no solo informativa, cuando ayude de verdad** (decisión del hogar,
  12 de septiembre de 2026, sesión 177): hasta ahora casi toda tarjeta fiscal/de cartera cerraba con
  "esto es información, nunca una recomendación". A partir de esta sesión, en tareas nuevas se puede
  saltar esa coletilla cuando de verdad aporte más ser directivo (p. ej. `INV18` dice en qué orden
  vender, no solo el coste de cada opción por separado) — a criterio de quien construye, sin pedir
  permiso cada vez. Alcance original: solo tareas nuevas a partir de esa fecha; las pantallas ya
  publicadas con ese disclaimer no se tocarían retroactivamente salvo petición expresa del hogar.
  **El hogar pidió esa retroactividad el 18 de septiembre de 2026 (`T4`, sesión 204)**: inventario
  completo de 19 pantallas + 1 caso límite, 9 pasaron a directivas (`FC5`, `INV6`, `AP3`, `LEV14`,
  `LEV9`, `LEV10`, `LEV11`, `DEB10`/`DEB5`; `APX2` ya lo era), 8 se quedaron informativas con el
  motivo documentado en el código (`FC3`, `A15-2`, `LPX4`, `LPX3`, `RGX1`, `LPX5`, `APX3`, reparto
  mensual estacional — no hay una respuesta directiva honesta que dar), y `FCX1` se quedó informativa
  al descubrirse que el retrofit exigiría fabricar el cálculo de la modalidad en renta (`I5`, hueco
  sin cerrar). `GOB15` quedó fuera a propósito, reservada a su propia sesión. Detalle completo en el
  cierre de sesión 204. Lo que no cambia: los límites reales del cálculo (heurísticas no exactas,
  reducciones fiscales no modeladas, etc.) se siguen declarando siempre — ser directivo no es dejar
  de ser honesto sobre lo que el motor no sabe.
- **`BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_3.md` cerrada (9 de septiembre de 2026, sesión 163c)**:
  43/44 tareas accionables construidas o reducidas con motivo, 1 postergada (`GOB5`, condición
  externa). `BACKLOG_INDICE.md` sigue siendo el mapa de qué documento es la fuente viva de cada
  cola — consultarlo antes de retomar cualquier cola antigua, incluida esta ya cerrada.
- **Tres condiciones externas siguen sin resolverse**, sin fecha conocida ninguna de las tres
  (detalle en `BACKLOG_INDICE.md`, Bloque 0): el reloj de 30 días de `OPT-2` (arranca el 29 de
  agosto), activación de infraestructura de IA en producción (`A5-1`, desbloquea `RGX3`/`DEX6`), y
  contratación de un proveedor PSD2 (`O-6`). **10 de septiembre de 2026 (sesión 164): `A5-1` avanzó
  de código pero la condición sigue sin cumplirse** — ver el cierre de sesión inmediatamente abajo.
  **24 de septiembre de 2026 (sesión 240): `OPT-10`-`OPT-13` ya no dependen solo del reloj de
  `OPT-2`**: el hogar las aplazó al 23 de octubre con el mismo criterio que la Cola B (preguntar antes
  si el uso ha sido intenso), y una pantalla de uso menos que mensual no se declara «sin uso» con 30
  días de datos.
- **A5-1 usa Anthropic, no OpenAI (10 de septiembre de 2026, sesión 164)**: el backend privado del
  asistente llama a `https://api.anthropic.com/v1/messages` (`ANTHROPIC_API_KEY`/`ANTHROPIC_MODEL`),
  no a OpenAI — decisión explícita del hogar: ya tiene cuenta y facturación con Anthropic, evita
  abrir un proveedor nuevo solo para esto. Cualquier tarea futura que toque `private-backend.js` o
  `A5_ACTIVATION.md` debe asumir Anthropic como proveedor por defecto.
- **Las cuatro decisiones de alcance del §10.5 de `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_4.md` quedaron
  resueltas explícitamente por el hogar (12 de septiembre de 2026, sesión 171)**: `PVC14` (ensemble
  ponderado) se construirá con pesos ajustables por el hogar, no fijos; `INV16` (correlación
  cualitativa) se construirá declarada y editable por el hogar, no una tabla fija; `LEV14`
  (apalancamiento parcial escalonado) se construirá, pero solo como simulador informativo, nunca
  ejecuta nada; `GOB15` (simulador de vender la vivienda habitual) se confirma para una sesión futura
  dedicada. Detalle completo de cada decisión en la nota de la fila correspondiente de
  `BACKLOG_ULTIMATE_SEPTIEMBRE_OLEADA_4.md`. **`INV16` y `LEV14` ya están construidas (sesión 173)**;
  `PVC14` ya está construida (sesión 178); `GOB15` sigue siendo apuesta L, reservada a sesión propia.
  **`T4` (sesión 204) pasó `LEV14` a lenguaje directivo** (recomienda escalonar o no según el
  veredicto ya calculado) sin tocar el invariante de "nunca ejecuta nada" — ver el cierre de sesión
  204 para el detalle completo de qué más cambió.
- **Cero dependencias externas de UI, reafirmado explícitamente (20 de septiembre de 2026, sesión
  216)**: ya era la práctica real de toda la app (todos los gráficos son SVG a mano, sin librería),
  pero `I9` era la primera tarea que obligaba a decidirlo por escrito para una pantalla concreta. El
  hogar decidió mantenerlo — cualquier gráfico o componente interactivo nuevo se construye a mano,
  sin abrir una librería de UI "solo para esa pantalla". Detalle y razonamiento en el cierre de
  sesión 216.

## Historial archivado

Las sesiones anteriores a la 166 (hasta el 10 de septiembre de 2026 inclusive) se movieron sin
resumir ni recortar a
[`docs/historial/PROJECT_STATE_hasta-2026-09-10.md`](docs/historial/PROJECT_STATE_hasta-2026-09-10.md)
el 28 de septiembre de 2026 (sesión 258), para que abrir este documento al empezar una sesión
cueste menos: de 19.364 a unas 5.800 líneas. Es un archivo, no un resumen — el contenido es idéntico
al que había aquí antes de moverlo. Solo hace falta abrir el archivo cuando una tarea concreta pida
el detalle de una sesión anterior a la 166; el índice de decisiones vigentes de arriba sigue
cubriendo lo que aplica hoy sin necesidad de leerlo.

Las sesiones del 11 de septiembre al 8 de octubre de 2026 (de la 166b a la 303) se movieron igual, sin
resumir, a [`docs/historial/PROJECT_STATE_2026-09-11_a_2026-10-08.md`](docs/historial/PROJECT_STATE_2026-09-11_a_2026-10-08.md)
el 30 de octubre de 2026 (sesión 379): el documento había llegado a 281 entradas y unas 9.300 líneas.

## Cierre de sesión — 27 de noviembre de 2026 (559): D-N57, la asignación flexible en «Registrar gasto» y «+ Nueva partida» en la ficha de un movimiento; cuatro propuestas (regla 8)

- **El hogar** (27/11, sesión coordinadora; la de `…PH6bLMm` hace R2 y no fusiona): comprobar el CI de #699 y el despliegue de #698 y, en verde, fusionar #699 y avisar a R2; el crédito personal (decidir y después registrar); y dos peticiones con captura: **asignar un gasto a un mes, un periodo o meses concretos** y **crear una partida nueva desde la clasificación** (la ficha de PELAYO MUTUA, 832,26 €, «Sin asignar todavía»). Además, 6-10 funciones nuevas.
- **Coordinación, a la hora de este cierre:** el despliegue de #698 (run 46042689107) y el CI de #699 (run 46050965593, cabeza `ac91913`, no `666a557`: su sesión añadió el traspaso) **seguían en marcha**, igual que el de #700 (R2). No se fusiona nada en amarillo; el orden sigue #699 → #700 → este.
- **D-N57 (decisión del hogar, 27/11):** con varios meses, **las dos cosas, eligiendo**: repetir el importe y repartir un pago.
  - **Repetir, hecho.** «Registrar gasto»: partida nueva con el concepto (lo de siempre) o una existente; «¿Qué meses?» solo este mes (por defecto, el camino de siempre por `submitHomeQuickExpense`) · un periodo · meses concretos. Real hasta el mes de la ventana; previsto después (un gasto que no ha pasado no es real). En una existente, el previsto sube con «antes → después»; las de deuda no se tocan. «Qué ocurrirá» mes a mes y «Deshacer» de 10 s. Nuevo `gasto-flexible-ui.js` (parte pura `gastoFlexPlan`); `app.js` cambia 2 líneas (techo ARQ-4) y pasa a `?v=20261127dn57` con su huella (CAT-17).
  - **Repartir, a su PR (F1).** Repartir un real descuadra Cierre mes a mes; necesita una provisión que Cierre trate como traspaso. Diseño en `docs/PROPUESTA_DN57_ASIGNACION_FLEXIBLE_2026-11-27.md` §3, apoyado en WP-49 y DAT-05.
- **Ficha de un movimiento:** «¿No está? + Nueva partida» bajo el selector, la de Clasificar (previsto 0 €, desde el mes del movimiento, sin firmados; un nombre que existe elige esa). Crear no asigna: queda elegida y «Guardar partida» hace lo de siempre.
- **Cuatro propuestas (regla 8; el prompt pedía 6-10 y manda la regla del hogar),** sin adoptar, en §4 del documento: P1 repartir y apartar (fase 2); P2 un solo «Elegir partida» con buscador en lugar de cinco `<select>` nativos; P3 errores en su campo en todos los diálogos (el globo nativo de la captura señalaba «Bloque» cuando faltaba el concepto); P4 que «Registrar gasto» deje de crear una partida por gasto (defecto: la partida de la regla del concepto, y juntar las sueltas).
- **Visto y no cambiado:** «¿Era de ago 26?» sale el 27/11 porque agosto sigue sin firmar (CIE-01); se recomienda limitarlo al mes inmediatamente anterior (§5 del documento).
- **D-N58 (el hogar, 27/11): «Sí a las 4 propuestas».** P1 a P4 en F1; orden recomendado P3 → P4 (a) → P2 (con DS-1) → P1, cada una en su PR y midiendo antes (documento §4).
- **Crédito personal:** el hogar mandó la **oferta A** (préstamo preconcedido de una financiera; captura) y mandará una B para comparar. Comprobada a mano: cuota, intereses y TAE cuadran con el sistema francés, sin comisión de apertura ni seguros declarados. **Las cifras no van al repositorio** (como los contratos, que solo viven en el navegador del hogar). No se puede pasar aún por `canonical-loan-offers-compare.js`: el motor necesita los contratos de deuda del hogar (saldo, tipo, cuota, plazo, estado), que no están aquí; se piden. Preparado: la oferta A va en Deuda › Ofertas › Préstamo y la B en «Comparar con otra oferta». «Lo hemos firmado», **560**.
- **Coordinación, al cierre (22:55 UTC):** #699 fusionado por esta sesión (squash `f854b87`, CI 46050965593 en verde con Safari), desplegado (run 46063453480) y con «Published availability» en verde. #700 (R2) trajo `main`, pasó su CI (46068705578) y entró en `main` a las 22:39 (`81c6da5`). Esta rama trae `main` con los dos: conflictos de versiones resueltos dejando todas las entradas (Novedades, huella, PROJECT_STATE 559/558/557), y `app.js` y `novedades.js` pasan a `?v=20261127dn57b` con su huella. Tras juntar: `npm test` **7.082/7.082**, lint, typecheck, a11y, rendimiento, build, privacidad y smoke en verde, `mobile-overflow` 415 y e2e en Chromium de D-N57, R2, CAT-11, ficha, WP-30 y DAT-07 **44/44**.
- **28/11, de madrugada: `main` en rojo dos veces seguidas en Safari, y su arreglo.** Los despliegues de `81c6da5` (#700, R2) y de `5bf338f` (#701) fallaron solo en el proyecto `safari` a 390 px: el aviso «N contratos dados de alta» se quedaba vacío tras pulsar «Dar de alta» (1 fallida y 4 intermitentes en el primero; 2 fallidas en el segundo: Deuda › Ruta y TRE-D4). El sitio se quedó en `f854b87` (#699). **No se relanzó** (PROJECT_STATE 531). **Causa:** R2 esconde la barra inferior mientras se escribe en un campo y la devolvía en el mismo `focusout`; en WebKit, tocar el botón justo después de escribir quita el foco al apoyar el dedo, la barra reaparece debajo y el toque cae en ella. Afecta también a un iPhone de verdad, no solo a las pruebas. **Arreglo** (`views/navegacion-v2.js?v=20261128barra`): la barra vuelve 450 ms después y solo si ningún campo tiene el foco; la e2e de R2 comprueba que sigue fuera justo al dejar el campo. Validación: `npm test` **7.082/7.082**, lint, typecheck, build, privacidad y smoke; e2e en Chromium de R2, el alta de varios contratos, Deuda › Ruta, UND-01, TRE-D4, TRE-D5b, DUO-D1 y D-N57 **23/23**. Safari, en el CI.
- **28/11 · P3 (D-N58), «sigue con P3»: el error de un formulario, en su campo.** Nuevo `errores-campo.js`: un oyente de `invalid` en captura para toda la app cancela el globo nativo, escribe el error bajo el campo («Falta «Concepto».», «Elige…»), pone `aria-invalid` y `aria-describedby` y lleva el foco al primero que falla; se quita al corregir y al cerrar el diálogo. Cubre todos los formularios con `required` (Registrar gasto, alta de contrato, objetivos, ofertas, CIRBE, confirmar operación, escenario, renta), también los que se pintan después. «Registrar gasto» dice además el importe que no se entiende, que antes no cerraba la ventana sin decir nada. `app.js` (1 línea) a `?v=20261128p3` con su huella; `styles.css` y `novedades.js` a `20261128p3` (10 pruebas de versiones lo admiten). Validación: `npm test` **7.085/7.085** (3 nuevas), lint, typecheck; e2e nuevas de P3 a 390 y 1440 px **2/2**. Batería en Chromium de los formularios afectados (e2e + axe: P3, D-N57, WP-30, Registrar, Contratos, CIRBE, objetivos, escenarios, nóminas, ficha, operación, Hoy y Deuda) **236/236**; Safari, en el CI. **CI de #704 en rojo (1 de 411, la e2e de P3 a 390 px): «Cancelar» no cerraba «Registrar gasto».** Causa real: el aviso de importe de WP-11 (`ux-shell.js`) usa el mismo id `<campo>-error` y lo quita al salir del campo; se llevaba el de P3 y el formulario se movía bajo el dedo. Arreglo (`errores-campo.js?v=20261128p3b`): id propio `<campo>-campo-error`, el error se quita solo al escribir (`input`, no `change`) y al cerrar el diálogo se limpian todos. La e2e comprueba que salir del campo sin escribir no lo quita. `npm test` **7.085/7.085**; la e2e de P3 repetida 5 veces por ancho, **10/10**.
- **28/11 · P4 (a) (D-N58), «sigue con P4»: «Registrar gasto» propone la partida que ya usa el concepto.** La de la regla de Movimientos (`mappingForMovement`: del concepto, de cualquier mes, de palabras o la partida que se llama igual), con su pista; «Partida nueva» solo si no hay. Sigue al concepto mientras se escribe; elegida otra a mano, no se toca. **P4 (b)** (juntar las partidas de un solo gasto) **no se hace todavía**: hay que medirlas en el navegador del hogar y quitar partidas necesita su visto bueno (CLAUDE.md). Va en #704 con P3. Validación: `npm test` **7.086/7.086**, lint; la batería e2e de P4, P3, D-N57, WP-30 y Registrar en Chromium, en marcha al hacer este commit. La batería local anterior de P3 con el arreglo del id: **110/110**.
- **28/11 · #703 y #704 publicados.** #703 (la barra de R2) desplegado en verde a las 05:33 y «Published availability» en verde: R2 y D-N57 en el sitio. #704 (P3 y P4 a) fusionado (`bbf6df5`) con su CI en verde; batería local de los flujos de la ventana de Registrar (D-N57, WP-30, WP-25, WP-53) **17/17**.
- **28/11 · P2 (D-N58), «sigue con P2»: «Elegir partida» con buscador.** Eran **ocho** selectores de partida, no cinco (también Importar, Datos y la asignación en bloque). Nuevo `elegir-partida.js`: combobox ARIA 1.2 sobre el `<select>` de siempre, que sigue siendo la fuente de verdad (oculto a la vista, `tabindex=-1`, `aria-hidden`): elegir le pone el valor y dispara su `change`, así que ninguna pantalla cambia cómo guarda, y las pruebas que usan `selectOption` siguen valiendo. Busca sin acentos por nombre o bloque; propuesta, 3 recientes (en el dispositivo), todo por bloque y «+ Nueva partida» (ficha y Clasificar). Intro en el buscador no envía el diálogo (`ux-shell.js`) ni llega a los atajos de Clasificar. Versiones a `20261128p2` (`app.js` `p2b`, por la de `views/cierre.js`), con su huella; 15 pruebas de versiones lo admiten. Validación: `npm test` **7.089/7.089** (3 nuevas), lint; e2e nuevas de P2 a 390 y 1440 px **4/4**; la batería de Clasificar, ficha, Dividir, Cierre, Importar, Movimientos, Registrar y el axe, en marcha al hacer este commit; Safari, en el CI.
- **28/11 · P2: la batería local de Clasificar, ficha, Dividir, Cierre, Importar, Movimientos, Registrar y el axe, 144/144** en Chromium.
- **28/11 · P1 (a) (D-N58), «sigue con P1»: «Apartar cada mes» en el Mapa de pagos.** Un toque crea la hucha de un pago grande sin reserva (objetivo con su importe y su fecha), que el mapa ya contaba como «reservado»; «Qué ocurrirá» antes y «Deshacer» después. No mueve dinero, no cambia la previsión (la e2e compara la huella) ni toca Cierre. **P1 (b)** (repartir un pago ya hecho) cambia cómo cuentan los reales en Cierre: **D-N59**, recomendada la opción 1 (solo en el análisis). Validación: `npm test` **7.089/7.089**; e2e de P1 a 390 y 1280 px **2/2**; batería de Mapa de pagos, Previsión y axe **100/100**. Va detrás de #705 (P2), para no reiniciar su CI.
- **28/11 · D-N59 (el hogar: «opción 1, solo en el análisis») y P1 (b) hecho.** Nuevo `canonical-coste-mensual.js` (puro; ARQ-3 de 138 a 139, consumidor `planV2CosteMensualHtml` en `views/plan-v2.js`): en «Ritmo del mes» de Plan › Mes, el coste del mes con los pagos marcados «cada N meses» repartidos (lo gastado − lo que de ellos cayó en el mes con partida + importe ÷ N de cada uno). Los reales y Cierre no cambian. Validación: `npm test` **7.093/7.093** (4 nuevas), lint; e2e de D-N59 a 390 y 1440 px **2/2** (comprueba que no escribe reales); la batería de Plan › Mes, Plan 2027, el Mapa de pagos, P1 y el axe **29/29** en Chromium.
- **28/11 · P4 (b), «haz el contador»: Plan › Partidas cuenta las partidas de un solo gasto.** Plegada y oculta sin ninguna; con su lista y el total de real. Cuenta las de «Registrar gasto» (`custom-expense-…`) con fila en un solo mes, sin las borradas. Con 5 o más pide decidir juntarlas; con menos, dice que no compensa. Solo mide. Validación: `npm test` **7.095/7.095** (2 nuevas), lint; e2e del contador a 390 y 1440 px **2/2**; la batería de Partidas, P4 y el axe **10/10** en Chromium.
- **28/11 · Crédito: oferta B recibida y comparada con la A, de oferta a oferta** (cifras fuera del repositorio, como las de la A). Comprobado a mano: la cuota de la B lleva dentro un seguro mensual y su TAE sale de descontar la comisión de apertura del dinero recibido, sin el seguro; con el seguro, la B sale más cara que la A, y sin él, más barata. La comparación frente a «no pedir nada» y la revisión de deudas en impago siguen esperando la captura de Deuda › Contratos, que no ha llegado (llegaron las dos ofertas).
- **28/11 · Crédito, «trata estas capturas como contratos y ver su impacto en todo el resto de pantallas»: «Probar en toda la app» en Deuda › Préstamo.** Las capturas son las dos ofertas, no contratos: los contratos de deuda del hogar viven en su navegador, y el impacto se calcula allí. Un botón por oferta guarda la oferta como escenario de reunificación (el motor de Escenarios: cierra las deudas que cancela enteras y abre el préstamo con su cuota, seguros incluidos) y abre Plan › Previsión comparándola con hoy (FX-20: caja, deuda y patrimonio). No aplica nada; «Aplicar» en Escenarios lo haría real y retirable. Validación: `npm test` **7.095/7.095**, lint; e2e a 390 y 1280 px **2/2** (escenario de reunificación con su TIN, la Previsión con «Con «Préstamo · …»», el plan intacto y deshacer); la batería de Préstamo, Escenarios, FX-20, Ofertas y el axe **55/55** en Chromium.
- **28/11 · D-N60 (el hogar): las cifras de las ofertas de crédito van al repositorio a partir de ahora** («incorpóralas al repositorio y a partir de ahora estarán»). Sustituye a lo anotado más arriba en esta misma entrada («cifras fuera del repositorio»). Las dos ofertas, comprobadas, con la comparación y la recomendación pendiente, están en `docs/traspasos/2026-11-28_traspaso.md` §3 bis: **A** (Cetelem) 18.000 € a 72 m, TIN 8,50 %, TAE 8,84 %, cuota 320,01 €, intereses 5.040,72 €, sin comisión; **B** 18.000 € a 72 m, TIN 6,90 %, TAE 8,29 %, cuota 306,02 € + 26,84 €/mes de seguro, comisión 540 € descontada (llegan 17.460 €), intereses 4.033,60 €. Coste total: A 5.040,72 €; B con seguro 6.506,08 €; B sin seguro 4.573,60 €.
- **28/11 · #707 publicado: Cierre › Resolver diferencias con fecha e importe en cada tarea de clasificación** (petición del hogar con captura: 25 filas iguales de «SERV.FINANCIER · Recibo entidad de financiación»). Cada tarea de «Clasificación» enseña `fecha · importe` (con su signo y su color, como la vista ampliada) en lugar de repetir «Abrir no modifica nada.»; sin entrada en el ledger, conserva el texto de siempre. `views/cierre.js` y `tests/c-3b-clasificar-en-cierre.test.cjs` (+2, 16/16). Lleva además `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-28.md` (N1-N4). Su fila en `docs/rediseno/ESTADO.md` §2 la añade el PR de documentación siguiente (faltaba). **CI:** run 1644 (46162421807), cabeza `82e26ba`, de 15:56 a 17:47 UTC (**111 min**), en verde con Safari (19 min): e2e 55 min, axe 29 min. La coordinadora estaba parada y desconectada, con el traspaso de #707 a «la próxima sesión»: la fusionó la sesión siguiente (squash **`ce5f0d5`**, `expectedHeadSha`, 17:49). Despliegue de `main`: run 1646 (46172484197) **en marcha** al escribir esto; el 1645 (`f8704e7`, #708) lo canceló el propio flujo (`cancel-in-progress: true`), como siempre que entra un push detrás. «Published availability» de `ce5f0d5`: **pendiente** del despliegue.
- **28/11 · Corrección de una cifra anterior:** los «11 fallos idénticos en `main`» que el PR de #707 atribuía a A-2, el hover y A-13 eran del **contenedor sin `node_modules`** (sin `npm ci` fallan las siete del build del sitio publicado, la de configuración del proyecto `safari` de Playwright y tres ficheros que cargan dependencias: `duo01-prueba-de-efecto`, `safari-movimiento-reducido` y `tre-d2-ajustar-plan`), no del código. Con `npm ci`, `main` en `f8704e7`: `npm test` **7.095/7.095** y lint en verde; sobre `ce5f0d5` (con #707) y esta documentación, **7.097/7.097** y lint en verde. Cualquier sesión nueva: `npm ci` antes de `npm test`.
- **28/11 · D-N61 (b), el hogar: «a partir de ahora serán siempre 10 propuestas por sesión».** La **regla 8** (D-N56 g, cuatro como máximo) **queda levantada**. D-N61 (a), aprobar N1-N4 y su orden (N4, N1, N2, N3), sigue pendiente.
- **28/11 · Diez propuestas nuevas, N5-N14, sin adoptar** (§6 de `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-28.md`), cada una comprobada en el código y en `capacidades.json` (se descartaron las que ya existen: ⌘K, «¿Me lo puedo permitir?», gasto hormiga, PDF, buzón, calendario, carta del mes, suscripciones que suben, renovaciones). **N5** diccionario local de comercios en Clasificar (si el dato del medidor del 4/12 lo pide); **N6** plegar Apalancamiento, Fiscal y Rebalanceo de Inversión (−44 de 234 titulares; pliega lo que está en uso); **N7** el CI en paralelo (111 min en serie, 304 de 399 pruebas en un fichero con `fullyParallel: false`; objetivo ~35 min); **N8** «Lo que os deben» (gastos adelantados y reembolsos); **N9** «El año pasado, este mes» (cargos anuales sin plan; antes del 1/12); **N10** «Lo que el banco os va a mirar» (ratio de endeudamiento hoy, con A y con B, ingresos y CIRBE, imprimible); **N11** «Buscar y sumar» en Movimientos; **N12** «Vuestra inflación» frente al IPC; **N13** «2026 en una página» al firmar diciembre; **N14** sobres de evento (Navidad). Orden recomendado: N7, N9, N10, N11, N14, N13, N8, N6, N12, N5. Se pide **D-N62**. Se propone además una regla de reposición: de las diez de cada sesión, al menos tres cierran, pliegan o retiran algo.
- **28/11 · #709 publicado** (squash `1f94671`, CI 46173232005 en verde, 75 min). Se fusionó después de que el despliegue de #707 (run 1646) acabara en verde, para que `cancel-in-progress` no lo cancelase; «Published availability» 442 en verde sobre `ce5f0d5`.
- **28/11 · D-N61 (a), el hogar: «1 y 2 adelante con tus sugerencias».** Aprobadas N1-N4 en el orden N4, N1 (midiendo antes cuántas tareas comparten clave), N2, N3 (esperando a #702). **N4 entra como excepción explícita a D-N53** (sin superficie nueva hasta el 14/1): el hogar la aprueba.
- **28/11 · D-N62, el hogar: aprobadas N5-N14** (a), el orden recomendado N7, N9, N10, N11, N14, N13, N8, N6, N12, N5 (b) y la regla de reposición: de cada 10 propuestas, al menos 3 cierran, pliegan o retiran algo (c). N7 (CI en paralelo) va después de N4 porque N4 es lo que el hogar pidió para el crédito.
- **28/11 · D-N63, el hogar, sobre el crédito: «no quiero decidir aún, quiero poder comparar en la app».** No se elige oferta; la recomendación (B sin seguro solo si es opcional por escrito; si no, A) queda como lectura, no como decisión.
- **28/11 · N4 hecho: Deuda › Préstamo › «Comparar las dos ofertas» con los datos que mueven el veredicto.** En `canonical-loan-offers-compare.js` (puro), `compareConDatos`: cada oferta lleva sus respuestas (seguro pendiente / opcional / obligatorio, solo si la oferta lo lleva; finalidad y comisión por cancelar, pendiente / confirmado por escrito), «pendiente» por defecto y lo guardado antes de N4 carga como pendiente. El seguro pendiente **se cuenta** (lo prudente) y aparte sale la rama «si el seguro de B resulta opcional…» con lo que costaría y si cambia la ganadora: comparar sin decidir. El antetítulo dice «Provisional: faltan N datos» o «Veredicto firme»; las preguntas al banco salen de lo pendiente, con las cifras de la oferta y «Copiar las preguntas». «Probar en toda la app» usa la oferta resuelta (opcional = sin seguro; pendiente se cuenta y lo dice el motivo del escenario). Cada pregunta es un `fieldset` con `legend` y radios; sin clases nuevas. **Con las ofertas reales el motor reproduce las del banco** (A 320,01 € y 5.040,72 €, TAE 8,84 %; B 306,02 € y 4.033,44 € frente a 4.033,60 por el redondeo de la cuota, TAE 8,29 %, 17.460 € recibidos; B con seguro 6.505,92 € y sin él 4.573,44 €), en `tests/n4-datos-veredicto.test.cjs` (6). Validación local: `npm test` **7.103/7.103**, lint, typecheck, a11y, rendimiento, build, privacidad y smoke en verde; e2e de Préstamo en Chromium **8/8** (las dos nuevas de N4 a 1280 y 390 `@safari`) y axe de Préstamo **6/6**. Safari, en el CI.
- **28/11 · #710 (N4) publicado:** CI 46185206298 en verde (77 min, Safari incluido), squash `5cd7eaf` a las 21:30.
- **28/11 · N7 (D-N62), «continúa con lo siguiente»: el CI en paralelo.** `pages.yml` pasa de un trabajo en serie a **checks** (verify, Lighthouse, desbordamiento, pantallas, carga), **e2e** en 3 trozos, **axe** en 2 y **Safari** en 2, todos a la vez con `fail-fast: false`; **publish** (build y artefacto de Pages, solo fuera de los PR) espera a los cuatro y **deploy** a publish. Ninguna prueba cambia ni deja de bloquear. En `playwright.config.cjs`, `workers: 1` (un proceso, en el orden del fichero, como antes) y `fullyParallel: true` solo en e2e, a11y y safari, para que `--shard` reparta por prueba y no por fichero: 143/142/142 en e2e, 108/108 en axe y 62/62 en Safari (`--list`). Cada trabajo guarda sus trazas con el nombre del trozo. **Se aparta de la propuesta en dos cosas:** en vez de medir con `--workers=2 --repeat-each=2`, se mantiene un proceso por trozo y se probó en local el trozo 3/3 de e2e, que empieza a mitad del fichero sin las pruebas anteriores (si una dependiera del orden, ahí fallaría); y la medición informativa de WebKit pasa al trozo 1 de Safari. Pruebas: nueva `tests/n7-ci-en-paralelo.test.cjs` (3) y adaptadas `ci-informe-playwright`, `rdwk-safari` y `xgo01` (leían el flujo en serie). `main` no tiene protección de rama ni reglas: cambiar el check «verify» por varios no bloquea las fusiones. Si el primer CI en paralelo falla por el reparto, se vuelve al flujo en serie en el mismo PR.
- **28/11 · N7: el trozo 3/3 de e2e en local, 142/142 en 11 minutos**, empezando a mitad del fichero sin las pruebas anteriores: ninguna depende del orden.
- **28/11 · N9 (D-N62), «El año pasado, este mes»** (tenía fecha: antes del 1/12). Nuevo `canonical-anyo-pasado.js` (puro; ARQ-3 de 139 a 140, consumidor `planV2AnyoModelo` en `views/plan-v2.js`): los cargos del mismo mes del año anterior que **no** aparecen en los 3 meses de antes del que se planifica (no son de cada mes), de 30 € o más, sin traspasos ni cuotas de deuda, y cuya partida no tiene previsto en ese mes o no le llega; agrupados por concepto (la clave de las reglas de Movimientos), del mayor al menor, 8 como mucho y «y N más». En **Plan › Mes** del mes actual o futuros, la tarjeta «En diciembre de 2025 pagasteis esto y no está en el plan» (sin nada que decir, no sale), **en los dos temas** (en el clásico, bajo la tabla). Cada cargo: **«Ponerlo en el plan»** sube el previsto de su partida en ese importe **como cambio sin guardar** (`cuadroMandosStageCell`, el pie «Impacto del cambio» de siempre: nada se guarda solo; con un año de historia no se sabe si vuelve) y **«Fue una vez»** no lo vuelve a proponer (con deshacer; la lista va en la copia, `plan-anyo-pasado-descartados`). Sin partida, solo «Fue una vez» y la indicación de clasificarlo. Lo que escribe vive en `app.js` (`handlePlanAnyoPoner`, `handlePlanAnyoUnaVez`): la v2 de Plan no escribe por su cuenta (redis-c1). **Se aparta de la propuesta:** no entra todavía en «Preparar el plan» (CAT-11); y «Ponerlo» suma el importe al previsto que ya hubiera (no lo sustituye), que es lo prudente cuando la partida cubre también otros gastos. Pruebas: `tests/n9-anyo-pasado.test.cjs` (6), e2e «N9 · El año pasado, este mes» a 390 (`@safari`) y 1440 px con ponerlo, «Fue una vez» con deshacer y la tabla de siempre; axe de la tarjeta en claro y oscuro (ad hoc). `npm test` **7.112/7.112**, lint, typecheck, a11y, rendimiento, build, privacidad y smoke en verde; XGO-01 (inventario de titulares) en verde: con los datos de demostración no sale la tarjeta.
- **28/11 · #711 (N7 + N9) publicado.** CI del PR (head `4984972`) en verde en **21 min** (22:26-22:47): checks 6,9; e2e 14,5 / 13,9 / 21,1 con 143 + 143 + 143 = **429** (427 de antes + las 2 de N9); axe 15,4 / 11,6 (108 por trozo); Safari 7,5 / 10,7 (62 en el 2/2). Antes, 73-111 min. Se fusionó (squash `1e97738`, 23:05) después de que el despliegue de N4 (run 1651, `5cd7eaf`, 21:30-23:05 con el flujo en serie) acabara en verde y su «Published availability» (445) también. **Primer run en paralelo en `main`** (1653, 46199903129): todos los trabajos en verde, **publish y deploy incluidos** (los que en un PR no corren), **19,5 min** de la fusión al despliegue (23:05-23:24,5). El trozo más largo es e2e (14-18 min): con cuatro trozos bajaría unos minutos más. Se medirá en los cinco PR siguientes.
- **28/11 · N1 (D-N61 a), Cierre › «Resolver por concepto».** **Lo que destapó el código:** clasificar un movimiento en Cierre **ya** crea la regla de su concepto (`movementMappings[movementMappingKey]`), que vale para los demás movimientos con ese concepto de cualquier mes (`movementMappingForAnyMonth`): las 25 filas de la captura eran 25 lecturas de una sola decisión, no 25 decisiones. **La medición pedida (cuántas tareas comparten clave) no se puede hacer aquí:** los datos del hogar no están en el repositorio; la pantalla la da ahora en su titular («Clasificación · 25 · 1 concepto») y en `data-cierre-clasificacion-tareas` / `-conceptos`. Agrupar es seguro aunque sean pocas: lo que no comparte clave queda en su propio grupo. En `views/cierre.js` (`cierreClasificacionGrupos`, `cierreClasificacionGrupoHtml`): las tareas de «Clasificación» por la clave sin el mes (la de Clasificar v2) y por signo; una fila por concepto con **el total como titular** («3 movimientos · −825 €», como el mockup 4f), el concepto y el rango de fechas, **«Clasificar los N»** y «Crear partida», y **«Ver los N»** plegado con la lista de siempre (la de #707). Un concepto con un solo movimiento se ve como antes. La ventana dice **«Qué ocurrirá»** (cuántos, de cuándo a cuándo, por cuánto; los futuros irán solos) y, tras aplicar, **deshacer** (la regla, los reales recalculados y, si se creó, la partida). Las otras causas (saldo, banco/real, capital) no cambian (C-4). Vive en el Cierre de siempre, donde está la lista de tareas (el nuevo lleva a Clasificar v2, que ya agrupa). Pruebas: `tests/n1-resolver-por-concepto.test.cjs` (4), C-3b y `partidas-serie-completa` adaptadas, e2e «N1 · Resolver por concepto» a 390 (`@safari`) y 1440 px (clasificar los 3 de una vez y deshacer); las 46 e2e de Cierre y sus 9 axe en verde en local.
- **28/11 · #712 (N1 y las cifras del CI) publicado:** CI del PR en verde en 18 min (head `b7d8357`), squash `ed8fb89` a las 23:57.
- **29/11 · N2 (D-N61 a), Cierre › «Ajustar el mes siguiente con lo aprendido».** En la comprobación 3 del Cierre nuevo (las partidas que más se desviaron), como en `CierreDesktop.png`: «¿Ajusto noviembre con lo aprendido? Puedes revisarlo antes» y **«Revisar ajuste»**; en el de siempre, junto a la firma. Abre una hoja con las clases de la de CAT-11 (`p27`), a escala de mes: para cada partida, **lo real de este mes**, **la media de los meses con real** (hasta 3) o **dejarlo**. Nuevo `canonical-ajuste-mes.js` (puro; ARQ-3 de 140 a 141, consumidor en `views/cierre-v2.js` y `views/cierre.js`, que le pasan el motor como renderPlanMes a CAT-11): lo que ya está en línea (menos de 10 € o del 10 %) se deja; **con un mes de historia se propone lo de este mes y se dice** («Con un mes no hay tendencia»); con dos o tres, si este mes se aparta más de un 20 % de la media, la media (un mes raro no manda). **«Qué ocurrirá»** enumera partida a partida de cuánto a cuánto; aplicar escribe **solo el plan del mes siguiente** (`cuadroMandosStageCell` + `saveVisualChanges`, como CAT-11; no con cambios del plan sin guardar; un mes siguiente cerrado no se toca) y **se deshace entero** desde la misma línea («Noviembre ajustado con lo aprendido: N partidas · Deshacer»; en la copia, `ajuste-mes-aplicado`). **Firmar y ajustar no dependen uno de otro.** Nuevo `ajuste-mes-ui.js` y `<dialog id="ajusteMesDialogo">`. Pruebas: `tests/n2-ajuste-mes.test.cjs` (5), e2e «N2 · Ajustar el mes siguiente» a 390 (`@safari`) y 1440 px (aplicar solo noviembre, ningún real cambia, no firma, deshacer), axe de la hoja en claro y oscuro (ad hoc); las 53 e2e de Cierre y sus 9 axe en verde en local. **Se mide** (medidor «ajuste-mes»): si nadie pulsa «Revisar ajuste» en dos cierres, se retira.
- **29/11 · N10 (D-N62), Deuda › Préstamo › «Lo que el banco os va a mirar».** Un bloque plegado (`<details>`) bajo la comparación, con lo que el banco mirará antes de aprobar el crédito, junto: **el ratio de endeudamiento** hoy y con cada oferta (la cuota total de deudas de cada una entre los ingresos netos; cancelar deudas puede bajarlo aunque se pida más) frente a una referencia del **35 %, dicha como referencia y no como norma**; **los ingresos que cuentan** (la media de las nóminas ordinarias de los 3 meses anteriores, sumando titulares; sin nóminas, los escritos en la pestaña, y lo dice; sin nada, no hay ratio); y **la CIRBE** tal como está conciliada en su pestaña (sin informe, limpia, con diferencias o con importes vencidos, «el banco lo verá», con tacto). **«Imprimir para el banco»** abre una página aparte con las tres cifras, sin nombres de deudas, cuentas ni conceptos (Ocultar cifras no la afecta). Nuevo `canonical-solvencia.js` (puro; ARQ-3 de 141 a 142; `views/deuda.js` lo pasa a `renderPrestamoDeuda`, como el comparador). Pruebas: `tests/n10-solvencia.test.cjs` (5), e2e «N10» a 390 (`@safari`) y 1280 px (el ratio es cuota ÷ ingresos, la CIRBE sin informe y lo impreso sin el nombre de la deuda), axe del bloque abierto en claro y oscuro (ad hoc); las 17 e2e de Préstamo y sus 6 axe en verde en local. **Excepción a D-N53** (+1 titular plegado), ligada a la decisión del crédito en curso, como pedía la propuesta. El primer CI de #713 lo cazó XGO-01 (lo plegado de `#deuda-prestamo` pasa de 3 a 4): `docs/gobierno/superficie.json` actualizado con `ACTUALIZAR_SUPERFICIE=1`, que es lo que la excepción aprobaba.
- **29/11 · #713 (N2 y N10) publicado:** CI en verde en 22 min tras el arreglo de `superficie.json` (head `0ff184d`), squash `033752b` a la 01:04.
- **29/11 · N11 (D-N62), Movimientos › «Buscar y sumar».** Con una búsqueda en la vista nueva, una franja encima de la lista: **el total con su signo** (gasto en tinta, ingreso en verde, las clases de la lista), **cuántos movimientos** y **la media al mes** (de su primer mes al último), **una barra por mes de los últimos 12** (SVG con su lectura en `aria-label`) y un **filtro de fechas rápido** (este mes · este año · 12 meses · todo, que solo actúa con búsqueda). **Los traspasos entre vuestras cuentas no suman** y se dice cuántos hay. Se recalcula al teclear sobre la lista ya filtrada (sin motor nuevo: `movV2Suma` en `views/movimientos-v2.js`). Sin búsqueda, no sale (0 titulares). **El tema clásico ya lo tenía** (M-9, los totales de la vista filtrada, y sus filtros de fecha). **Se aparta de la propuesta:** las dos acciones sobre el resultado («Asignar todos a una partida» y «Crear regla de palabras con esta búsqueda») quedan fuera: hoy no tienen una entrada directa que reutilizar y construirla es superficie nueva; se piden si se echan en falta. **Lo que destapó:** axe cazó que el rojo de `.negative` no llega al contraste en oscuro dentro de la tarjeta (se usan las clases de la lista), y una regla global `svg { min-height: 350px }` de los gráficos estiraba la barra (anulada en línea). Pruebas: `tests/n11-buscar-y-sumar.test.cjs` (4), e2e «N11 · Buscar y sumar» a 390 (`@safari`) y 1440 px, axe de la franja con gasto e ingreso en claro y oscuro (ad hoc); las 48 e2e de Movimientos y XGO-01 en verde en local.
- **29/11 · N14 (D-N62), «Eventos»** (lo que la propuesta llamaba «sobres de evento»; se llaman **eventos** porque «Sobres» ya es otra cosa en la app, la de las liquidaciones al cerrar). **Comprobado antes:** los «proyectos» de la previsión son gastos grandes del simulador de decisiones y no llevan real; ningún almacén existente cuenta gasto entre partidas por fechas: no se duplica nada. Un evento (nombre, presupuesto opcional, fechas) **cuenta** los movimientos que el hogar le pone desde su ficha (sección «Evento», con «+ Nuevo evento…» en línea); **no asigna**: la partida y los reales no cambian (la e2e compara `expenseActuals`, `incomeActuals` y `movementMappings` antes y después). Cuenta lo etiquetado aunque caiga fuera de sus fechas (un regalo del 25/11 es de Navidad); una devolución resta; un traspaso no cuenta. Mientras dura, una línea en **Hoy › Mes** («Navidad 2026: 640 € de 1.200 €, quedan 12 días»), en los dos temas (en el clásico, en «El mes en una línea»). Nuevo `canonical-eventos.js` (puro; ARQ-3 de 142 a 143, se lo pasan `views/hoy-v2.js` y `app.js`) y `eventos-ui.js`; el almacén `eventos-hogar` va en la copia y, como todos los de `BACKUP_LOCAL_STORES`, se sincroniza solo (`storageSet` → `scheduleLocalStoreSync`; lo mismo vale para los de N9 y N2). **Se deja para después, dicho:** etiquetar en bloque desde «Buscar y sumar» (como las acciones de N11) y «la Navidad pasada fueron…» (falta un año de datos). **Lo que destapó:** con la ficha abierta (modal), el aviso de deshacer queda detrás y Escape lo dispara; se deshace al cerrarla o volviendo a elegir. Pruebas: `tests/n14-eventos.test.cjs` (5), e2e «N14 · Eventos» a 390 (`@safari`) y 1440 px; axe de la sección en claro y oscuro (ad hoc); las 62 e2e de ficha, Hoy y XGO-01 en verde en local.
- **29/11 · Superficie y D-N53:** N9 (+1 en Plan › Mes, solo con algo que decir), N2 (+1 línea en la comprobación 3), N10 (+1 plegado) y N14 (+1 en Hoy mientras dura un evento) entran bajo D-N62 como excepciones aprobadas a D-N53, como N4.
- **29/11 · #714 (N11 y N14) publicado:** CI en verde (head `8a34dd9`), squash `9416a48` a las 01:57; despliegue 1663 en verde a las 02:18 y «Published availability» lanzada.
- **29/11 · N13 (D-N62), Cierre › «2026 en una página»** (con fecha: antes del 31/12). En **diciembre y enero**, bajo la carta del mes, «Ver 2026 en una página» abre (en la hoja de CAT-11, `p27`) el año leído de lo que la app ya tiene: **las cuatro cifras** (lo que entró, lo que salió, lo que ahorrasteis, frente a lo previsto en esos mismos meses, y **la deuda quitada** según la primera y la última foto del patrimonio del año; sin dos fotos, lo dice), **el ahorro de cada mes** (barras con su lectura en `aria-label`), **lo que más pesó** (las 3 partidas de gasto que más se apartaron en el año), **el acierto de la previsión** (el error medio de la del día 1 frente a la caja real del cierre, en los meses comparables), **«Preparar el plan de 2027»** (abre CAT-11) e **«Imprimir»** (una página aparte, sin botones). **Dice desde cuándo las cifras son firmes**: cuántos meses tienen datos, de cuál a cuál y cuántos están firmados; solo cuentan los meses con algún real. Con el año ya terminado, el resumen se guarda (`anyo-resumen`, en la copia). Nuevo `canonical-anyo-resumen.js` (puro; reutiliza `summarize` de la carta del mes, WP-29; ARQ-3 de 143 a 144, se lo pasa `views/cierre.js`) y `anyo-pagina-ui.js`, `<p id="anyoPaginaEntrada">` y `<dialog id="anyoPaginaDialogo">`. **Se aparta de la propuesta:** sin la inflación del hogar (N12 no existe todavía) y la entrada sale en diciembre y enero en Cierre, no solo al firmar diciembre. Pruebas: `tests/n13-anyo-en-una-pagina.test.cjs` (5), e2e «N13 · 2026 en una página» a 390 (`@safari`) y 1440 px (las cifras, el mes a mes, lo que más pesó, imprimir sin botones, «Preparar el plan de 2027») y que en noviembre no sale; axe de la hoja en claro y oscuro (ad hoc); las 47 e2e de Cierre, carta, CAT-11 y XGO-01 en verde en local (una pasada previa tuvo un fallo de «Rediseño C3 · Cierre nuevo» a 1440 que no se repitió ni sola ni en el lote: se vigila en el CI).
- **29/11 · #715 (N13) publicado:** CI en verde (head `ae3ef70`), squash `6bcd128` a las 02:42; despliegue 1665 en verde a las 03:02 y «Published availability» lanzada.
- **29/11 · D-N64, el hogar, sobre N8: «También en reales y Cierre»** (recomendación de Claude; lo contrario de D-N59, porque aquí el dinero vuelve). Lo adelantado sale del gasto real de su partida, también en Cierre; lo que no se cobra vuelve al gasto con «Ya no lo esperamos»; los meses firmados no se tocan.
- **29/11 · N8 (D-N62, D-N64), «Lo que os deben».** En la ficha de un **gasto**, «¿Os lo devuelven?»: cuánto (vacío = todo; una parte, como la de otro en una cena; nunca más de lo pagado), quién y cuándo, más o menos. **Esa parte sale del gasto real de su partida**: `bankActualTotals` (app.js) le pregunta a `adelantosParaReales()` una sola vez por pasada y baja cada parte de un movimiento dividido en proporción; el corte de los meses firmados va antes, así que no se tocan (marcar un gasto de un mes firmado se rechaza y se dice). Recalcular dos veces no lo descuenta dos veces (la e2e lo comprueba). **En la bandeja de Movimientos** se propone emparejar la devolución cuando llega (como los traspasos de DAT-05): un ingreso de importe igual o parecido (±5 %, mínimo 1 €) desde el día del adelanto hasta 60 días después de su fecha; un toque. **Emparejada, se trata como un traspaso en todas partes** (`movementIsInternalTransfer` consulta `adelantoEsCobro`): no pide partida (ni en Clasificar, ni en Cierre, ni en «Sin clasificar»), no es ingreso y en la lista se lee «Devolución». **«Ya no lo esperamos»** la devuelve al gasto; «No era un adelanto» la quita. En **Hoy › Mes**, en los dos temas, «Os deben 214 € (3)», con los que pasan de 30 días de su fecha. Nuevo `canonical-adelantos.js` (puro; ARQ-3 de 144 a 145) y `adelantos-ui.js`; el almacén `adelantos-hogar` va en la copia y se sincroniza. ARQ-4: `app.js` se queda en su techo (32.155 líneas): la lógica vive en `adelantos-ui.js`. **Se deja para después, dicho:** que la previsión cuente con la devolución en su fecha como cobro esperado (WP-14) — no hay una entrada directa que reutilizar. N11, N9 y Eventos suman los movimientos tal cual del banco (una búsqueda enseña el cargo y la devolución). Pruebas: `tests/n8-adelantos.test.cjs` (5), `dat05-traspasos-internos` adaptada (el predicado del traspaso), e2e «N8 · Lo que os deben» a 390 (`@safari`) y 1440 px (baja exactamente lo adelantado y una sola vez, Hoy, emparejar, no es ingreso ni pide partida, «Devolución», quitar devuelve el real); axe de la sección y de la bandeja en claro y oscuro (ad hoc); 129 e2e de Cierre, Movimientos, ficha, Hoy, DAT-05, Registrar y XGO-01 en verde en local. Superficie: +1 sección en la ficha, +1 línea en Hoy (solo con algo pendiente) y +1 bloque en la bandeja (solo con parejas), bajo D-N62.
- **29/11 · #716 (N8) publicado:** CI en verde (head `910080d`), squash `60b48ae` a las 06:42; despliegue 1667 en verde a las 07:02 y «Published availability» lanzada.
- **29/11 · N6 (D-N62), Inversión › «Herramientas avanzadas»: −44 titulares de 234 (190).** Con el tema v2, Inversión enseña Cartera y Jubilación; **Rebalanceo, Fiscal y Apalancamiento** pasan a un plegado «Herramientas avanzadas» en la misma fila de pestañas. **No se borra nada**: las tres vistas, su código y sus rutas siguen (un enlace a `#inversion-apalancamiento` abre la vista y su pestaña sale activa arriba). **Señal:** el plegado se abre solo y dice por qué si la cartera se ha desviado de su política más del umbral de rebalanceo (`rebalanceSuggestions`, IV6) o en la campaña fiscal (diciembre) o de la renta (abril a junio). Con el tema de siempre, las cinco pestañas como antes. Se mide al abrirlo a mano (medidor «inversion-avanzadas»). XGO-01: `superficie.json` con las tres rutas fuera del recorrido por defecto (6 + 9 + 29 = 44 titulares y 6 plegados) y la **base de 224 a 180** (trinquete). Todo en `views/inversion.js`. Pruebas: `tests/n6-inversion-avanzadas.test.cjs` (3), e2e «N6» a 390 (`@safari`) y 1440 px (las tres rutas abren con su pestaña activa), en la campaña fiscal se abre sola y con el tema de siempre no cambia; axe de la fila en claro y oscuro (ad hoc).
- **29/11 · N12 (D-N62), «Vuestra inflación»** en Plan › Análisis (una tarjeta) y en una línea de «2026 en una página» (N13). Nuevo `canonical-inflacion-hogar.js` (puro; ARQ-3 de 145 a 146): por partida de gasto, **cada mes se empareja con el mismo mes del año anterior** cuando los dos tienen gasto; una partida se compara con **al menos 3 meses emparejados** y 20 € el año anterior, y se dice cuántos. **Gastar más no es inflación**: se separa la **frecuencia** (cuántos cargos) del **importe medio por cargo** («hay más cargos: más compras, no más caras» frente a «sube lo que cuesta cada cargo: se parece a un precio»). La inflación del hogar es lo que cuestan juntas las partidas comparables frente al año anterior, comparada con **el IPC que el hogar apunta** en Índices de referencia (sin IPC, no se compara: se pide apuntarlo). **Los datos salen de los movimientos del banco** (lo gastado con partida y cuántos cargos, mes a mes, sin el mes en curso ni Financiaciones), no del plan: el plan empieza más tarde que la historia del banco. **Con la historia de hoy (13 meses) casi no hay meses emparejados**: la tarjeta lo dice («todavía no hay historia para compararlo») y se irá llenando. El reunir datos vive en `anyo-pagina-ui.js` (`inflacionHogarDatos`, que se carga siempre), porque lo usan Análisis y N13. **Se aparta de la propuesta:** sin «Marcar para comparar a la renovación» (A16-4): queda para cuando haya partidas que suban. Pruebas: `tests/n12-inflacion-hogar.test.cjs` (5), e2e «N12 · Vuestra inflación» a 390 (`@safari`) y 1440 px (sin historia lo dice; con agosto-octubre de dos años, +10 % frente a un IPC del 2,9 % y «se parece a un precio»).
- **29/11 · N8, seguimiento («el follow-up de N8»): la previsión y lo que os deben.** El motor de la previsión cuenta los ingresos por meses desde el plan y **no tiene un cobro suelto con fecha** que se pueda añadir sin cambiar todas sus cifras (el modelo mensual, Escenarios y el contraste con el cierre). En vez de tocar ese núcleo, **Plan › Previsión dice debajo del gráfico**: «Os deben 80 € (1): la previsión no lo cuenta. Si llega, la caja estará 80 € mejor. El primero se espera el …». Sin nada pendiente, no dice nada. Si el hogar quiere que la línea lo cuente, es una decisión aparte (cambia la previsión). Prueba: e2e «N8 · la Previsión dice lo que os deben» (`@safari`). 102 e2e de Previsión, Análisis, N8, N12 y N13 en verde en local.
- **29/11 · #717 (N6, N12 y el seguimiento de N8) publicado:** CI en verde (head `e811aa5`, 8 trabajos), squash `e6bb5cb` a las 08:43; despliegue 1670 en verde a las 09:08 y «Published availability» 453 en verde a las 09:10.
- **29/11 · D-N65, el hogar, sobre lo que quedaba de la tanda: «haz las 3».** (a) **N5 ahora**, sin esperar al dato del medidor del 4/12 que la condicionaba; (b) **la previsión cuenta lo que os deben** (Claude recomendaba dejarlo en la nota de N8: es dinero que no ha llegado); (c) **N3**, que esperaba a #702. Coste de cada una, dicho y aceptado: (a) se pierde la prueba limpia de qué señal faltaba (los comercios ya no salen «sin propuesta»); por eso el medidor anota aparte las propuestas del diccionario y la regla de retirada de N5 (menos del 30 % aceptadas tal cual en dos cierres) se mide solo sobre ellas; (b) la caja prevista sube con dinero esperado: si no llega, la previsión se equivoca por ese importe, y la nota lo dice con la cifra; (c) N3 toca la navegación que #702 también toca: #702 tendrá que traer `main` y volver a medir su base (`node tools/ds-medida.mjs --escribir`), que ya estaba medida sobre `81c6da5`.
- **29/11 · D-N65 (b): la previsión cuenta lo que os deben.** **Un solo punto**: `canonicalEngineInput` (app.js) le pasa sus meses a `adelantosEnPrevision` (adelantos-ui.js), así que Hoy, Plan › Previsión, Escenarios y las pruebas de estrés leen la misma entrada (decisión 11, una sola previsión). Cuenta los adelantos **pendientes con fecha esperada desde el día de los saldos** (`state.balanceDate`, no hoy), como un cobro **ese día**; **no cuenta**, y lo dice: los sin fecha (no hay día donde ponerlos), los vencidos (su fecha ya pasó y no han llegado) y los que ya tienen en el banco, hasta el día de los saldos, un ingreso que encaja (ese dinero ya está en el saldo: contarlo lo duplicaría). Motor puro en `canonical-adelantos.js` (`paraPrevision`, `enMeses`): el cobro cae **entero y en su día** sin mover el resto del ingreso del mes — el importe se divide por el factor de la política (ingreso × subida anual) y su peso en el reparto diario se escala a los eventos de ingreso que ya hay; sin eventos, el ingreso de siempre va el día 8, el del motor diario. La nota de N8 bajo el gráfico pasa a «La previsión cuenta 80 € que os deben el 10 dic, el día que esperáis cobrarlo. Si no llega, la caja estará 80 € peor. No cuenta 25 €: uno sin fecha.» El «Os deben» de la tabla de impacto de FX-20 es otra cosa (préstamos que el hogar dio, de los contratos de deuda) y no se suma con esto. `app.js` sigue en su techo (32.155): se cambió la línea `months,` de la entrada, no se añadió ninguna. Pruebas: `tests/dn65-adelantos-en-prevision.test.cjs` (5: qué cuenta y qué no; el cobro cae su día y nada más se mueve con nómina con día, sin eventos y con factor y subida anual, con las invariantes del motor diario en verde; un solo punto en app.js); e2e «D-N65 · la Previsión cuenta lo que os deben…» `@safari` (la nota y +80 € justo desde el 10 dic, igual el 9).
- **29/11 · N5 (D-N62, D-N65 a), Clasificar › diccionario local de comercios.** Nuevo `canonical-comercios.js` (puro, sin red; ARQ-3 de 146 a 147, consumidor `views/clasificar-v2.js`): **533 nombres** de comercios y emisores habituales en España en **24 tipos** (supermercado, combustible, luz y gas, agua, teléfono, seguros, salud, farmacia, transporte, aparcamiento y peajes, restauración, suscripciones, ropa, hogar, tecnología, impuestos, financieras, educación, deporte, mascotas, viajes, ocio, cuidado personal y «vende de todo»). **Palabras enteras y seguidas**; los nombres corrientes piden dos («DIA RETAIL», «SUPERMERCADOS DIA»; «SOL» no está); gana el patrón más largo («REPSOL LUZ» antes que «REPSOL»). **Es la última señal** (`clasV2Diccionario`, detrás de las cinco de siempre), **solo para gastos con comercio** (un Bizum, una transferencia o un recibo a una persona no lo son). Busca la partida del hogar por su nombre (confianza **media** con una sola que lleva una palabra fuerte) o por su bloque, una palabra débil, un empate o un comercio que vende de todo (Amazon, El Corte Inglés…) (**baja**); nunca alta. El porqué lo dice: «Mercadona es un supermercado; vuestra partida que encaja es «Alimentación». Lo dice el diccionario de comercios de la app, no lo que habéis clasificado.» **Sin partida que encaje no propone**: dice el tipo y ofrece «+ Nueva partida «Mascotas»» con el nombre puesto. **Medida:** el medidor anota la fuente (`f: "d"`) y el informe de Uso dice «N propuestas del diccionario de comercios, X % tal cual», la cifra de la regla de retirada. Si en el mismo grupo se crea una partida, cuenta la propuesta de antes de crearla (si no, la partida recién creada se propondría a sí misma y saldría «tal cual»). Pruebas: `tests/n5-diccionario-comercios.test.cjs` (4); e2e «N5 · Clasificar con el diccionario de comercios» a 390 (`@safari`) y 1440 px.
- **29/11 · N3 (D-N61 a, D-N65 c), Patrimonio › Resumen: la portada del destino Patrimonio** (R3 de la auditoría de diseño), de `PatrimonioDesktop.png` y `Patrimonio.png`. Nueva ruta `#patrimonio-resumen` (`views/patrimonio-resumen.js`; solo lee). **La respuesta:** el patrimonio neto protagonista (rojo si es negativo), «Lo que tenéis menos lo que debéis. La deuda pesa más que el efectivo; la cartera y la vivienda aún no están registradas.» y la barra deuda frente a activos. **Las cuatro filas:** efectivo en cuentas, cartera, vivienda y local, deuda; lo que no tiene dato se pliega a una línea con su enlace («Añadir posiciones» a Inversión; «Añadir inmueble» a Ajustes › Patrimonio con el foco en el primer campo), nunca «Sin datos» (decisión 4). **«Dentro de 10 años»:** la proyección de WP-46 que ya existía (`canonical-net-worth.js` `project`, sobre la previsión de liquidez de siempre y el calendario de la deuda: decisión 11, ningún motor nuevo), escenario central, con «Sin rendimiento ni revalorización declarados: los tres escenarios coinciden» y «Añadir supuestos» (a Inversión › Cartera, al formulario). **La serie:** cierre a cierre desde las fotos de cada firma (`net-worth-data`); con menos de 3 completas, una línea plegada que dice cuántas hay. **Dos accesos:** Inversión y Deuda (con los contratos vivos de `homeDebtOutlook`, los mismos que la franja). Pestañas Resumen · Inversión · Deuda arriba. **Una sola cifra:** el neto es el de WP-46 (saldos + cartera + vivienda y otros − deuda, sin contar dos veces los activos que ya son cuentas o cartera); **Hoy** enseña ahora esa misma cifra (cuando la enseñaba: con activos declarados) y la fila lleva al Resumen — antes Hoy usaba solo los activos declarados de A14 menos la deuda, sin los saldos reales, y las dos pantallas podían discrepar. **Navegación:** el destino Patrimonio entra por el Resumen (antes, por Deuda), su «Más» es Deuda · Inversión · Contratos (los Comparadores pasan a «Más pantallas» y al buscador: con cuatro, el menú pasaba de 900 px de alto); en el clásico, un enlace más en «Patrimonio e inversión» y una entrada en el buscador (NAV-1: 26 → 27 enlaces del grupo; menú avanzado 44 → 45). `app.js`: el título de la vista en una línea y otra entrada compactada (queda en 32.153, bajo su techo). **Se aparta del diseño:** Inversión y Deuda conservan sus propias pestañas (las tres de arriba solo están en el Resumen); el «0 de 3 cierres firmados» cuenta fotos con el patrimonio completo, no firmas. **#702** (DS-0/DS-1, de otra sesión, en borrador desde el 28/11) toca `views/navegacion-v2.js`: al traer `main` tendrá un conflicto en la línea del destino Patrimonio y tendrá que volver a medir su base. Pruebas: `tests/n3-patrimonio-resumen.test.cjs` (3); e2e «N3 · Patrimonio › Resumen» a 390 (`@safari`) y 1440 px y la de Hoy + clásico; axe de la pantalla en claro y oscuro **con el contraste**; capturas 1440×900 y 390×844 en claro y oscuro revisadas.
- **29/11 · #718 y #719 publicados: la tanda N1-N14, cerrada.**
  - **#718** (D-N65 b + N5): squash `c69fa8a`, despliegue 1672 en verde a las 12:26 UTC, «Published availability» 454 en verde.
  - **#719** (N3): squash `732da10`. El primer intento del despliegue 1675 falló **solo** en `actions/configure-pages` por la API de Pages de GitHub («Get Pages site failed. Error: Server Error», después «Resource not accessible by integration»), con todas las pruebas en verde. Se relanzaron una vez los trabajos fallidos y quedó en verde a las 13:10. «Published availability» 455, en verde.
  - Traspaso y prompt de arranque: `docs/traspasos/2026-11-29_traspaso_tanda_N1-N14_cerrada.md`.
- **29/11 · Diez propuestas nuevas, N15-N24, sin adoptar** (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-29.md`; solo documentación, ningún código). Hallazgos: catorce funciones en dos días con casi ninguna medida de uso; **el modo consulta (O2-4) sigue sin una línea de código** aunque el hogar son dos personas y una solo consulta Hoy; Ajustes es el 31 % de los titulares (59 de 190); sin cola común de avisos; el control de conflictos entre dos móviles **sí existe** (verificado el mismo día: era un falso positivo de la primera lectura; N24 cerrada). Quitar el tema clásico se descarta (v2 solo cambia estilos y Hoy). Las diez: N15 modo consulta · N16 cola de avisos · N17 revisión de adopción 14/1 · N18 Ajustes −30 · N19 recibos y ficha del comercio (CAT-03/CON-05) · N20 reglas y nombre limpio (CAT-12/13) · N21 el ritual de enero · N22 Decidir: el crédito de punta a punta (R4) · N23 el «+» central (CAT-07) · ~~N24 dos móviles, una verdad~~ (verificada: no hacía falta). Cuatro pliegan o retiran (D-N62 c: N16, N17, N18, N23). Pide **D-N66**. El backlog que se conserva está en su §3.
- **29/11 · N24, verificada y cerrada (sin cambios en la app).** La propuesta suponía que no había control de conflictos entre dos móviles. **Sí lo hay**: la RPC de Supabase compara `p_expected_head_snapshot_id` (`supabase_schema.sql`), `app.js` lanza `REMOTE_WRITE_CONFLICT` con «tu versión local está a salvo», hay una bandeja durable de arranque y restaurar es una transacción con vista previa; `remote-save-queue.test.cjs` lo cubre. Falso positivo de la primera lectura (miré tres ficheros y no el comportamiento). **N20 se reduce:** la lista de reglas por palabras ya está a la vista (`reglas-lista`, Movimientos); queda el nombre limpio del comercio.
- **29/11 · N21 (D-N66, «todo lo que no dependa de mí»), el ritual de enero.** Del **20 de diciembre al 14 de enero**, en Cierre bajo «Ver 2026 en una página»: tres pasos con su estado, **sin estado nuevo**: «Firmar diciembre» (`isClosedMonthKey`), «Apuntar el IPC más reciente» (el IPC de Índices de referencia está al día, `status(...).state === "fresh"`) y «Preparar el plan de 2027» (CAT-11 aplicado; con botón). Cuando están los tres, «el año 2026 está al día». **Se aparta de la propuesta:** tres pasos y no cinco; «subida de nómina» no tiene dato que leer (una casilla a mano sería ruido) y «ver 2026 en una página» ya es el botón de arriba. Motor puro `ritualEnero` en `canonical-anyo-resumen.js` (sin canonical nuevo: ARQ-3 sigue en 147); `plan-2027-ui.js` expone `aplicado`; `<div id="ritualEneroCaja">` en `index.html`, sin titulares (superficie intacta). Pruebas: `tests/n21-ritual-enero.test.cjs` (3), e2e «N21» a 390 (`@safari`) y 1440 px (0 de 3 → 1 de 3 al apuntar el IPC → abre el plan; el 10/12 y el 20/1 no sale); axe en claro y oscuro (ad hoc, 0 violaciones). Validación: `npm test` 7.168/7.168, lint y typecheck en verde, 49 e2e de Cierre, N13, CAT-11 y XGO-01 en verde en local. Capacidad `ritual-enero` y novedad.
- **29/11 · N16, cerrada sin construir.** Medido antes (P-C): Hoy **ya tiene** lo que se proponía. «Decidir esta semana» (`hoyV2Decisions`) ordena de más a menos euros la previsión y los avisos FX-41 y corta en 3, y `decisionInboxItems()` es la bandeja común de seis fuentes. Lo que queda fuera (os deben, eventos) son líneas informativas, silenciosas cuando están vacías. Un `canonical-avisos.js` duplicaría; el problema real (Hoy largo para quien solo consulta) es de N15. La premisa de la propuesta era mía y estaba mal medida.
- **29/11 · N19 (D-N66), Movimientos › «Recibos que se repiten».** Plegado al pie de la bandeja, como «Reglas por palabras» (**0 titulares**). Lo que os llega cada mes por concepto, cuánto es al mes y al año, cuál **ha subido**, cuál es **nuevo** (tres meses seguidos, empezó hace poco) y cuál **dejó de llegar** (último cargo de hace más de un mes). **Lo que cambia respecto a lo que se creía:** la detección que existía (A16-3, `detectRecurringSubscriptions`) agrupa por concepto **y por importe exacto**, así que solo ve cuotas fijas y **no ve la luz, el gas ni el móvil con consumo**, que son lo que más pesa; no bastaba con «sacar a la luz un motor». Nuevo `canonical-recibos.js` (puro; ARQ-3 de 147 a 148, consumidor `views/movimientos-v2.js`): agrupa solo por concepto, mensual (al menos 3 meses y casi todos los del tramo), importe del mes = suma de cargos menos devoluciones, y **la regla que importa: un recibo cuyo importe ya variaba antes (dispersión de los 3 meses previos > 10 %) se dice «cambia cada mes» y NO se marca como subida**; una subida es ≥ 5 % y ≥ 1 € sobre la media de los 3 previos. El concepto se agrupa **sin cifras** (una referencia o fecha que cambia no parte el recibo, que es lo que hace la clave de las reglas) y sin traspasos entre cuentas propias. **Se deja fuera, dicho:** la ficha del comercio (CON-05: historial, partida y movimientos de un recibo) y «marcar para comparar a la renovación» (A16-4); los recibos no mensuales (anuales, trimestrales: el IBI o el seguro del coche) no se detectan. **Limitación que no he podido medir:** el conjunto de demostración no trae movimientos, así que solo se probó con datos inventados; **la primera medida es con los movimientos reales del hogar** (cuántos recibos salen, si alguno sale partido en dos por cómo escribe el banco el concepto, y si «ha subido» acierta). Pruebas: `tests/n19-recibos.test.cjs` (10), e2e «N19» a 390 (`@safari`) y 1440 px; axe en claro y oscuro (ad hoc, 0 violaciones). Validación: `npm test` 7.178/7.178, lint y typecheck en verde, 23 e2e de Movimientos, N8, N11, XGO-01 y N19 en verde en local. Capacidad `recibos-que-se-repiten` y novedad.
- **29/11 · Despliegue de #721 (68b5490):** el primer intento falló en `e2e en Chromium (2/3)` por un `SIGSEGV` de Chromium del ejecutor en «Navegador que se cae entre pruebas» (los mismos trabajos habían pasado en el PR con el mismo árbol); se relanzó **una vez** el trabajo fallido, pasó, `publish` y `deploy` en verde a las 15:34 y «Published availability» 457 en verde. Segundo tropiezo del día ajeno al código tras `configure-pages` de #719.
- **29/11 · D-N66, el hogar: «aprobado todo, sigue con N20 y N23».** Aprobadas N15-N24, su orden, la entrevista previa de N15 (D4/D5 vigentes), N21 antes del 20/12, **D-N52** (sacar del menú `#data-entry`, `#update-data` y `#herramientas-datos`), N22 sin construir «Lo hemos firmado» hasta que haya firma, y N24 ya cerrada. **Siguen esperando** (no dependen de código): la entrevista de N15, la decisión del 14/12 de N18, las respuestas del banco para N22 y el cierre de diciembre para N17.
- **29/11 · N23 (D-N66, D-N52), «Añadir».** **Medido antes (CAT-15), y cambió el diseño:** desde Hoy, a 390 px, apuntar un gasto ya cuesta **4 toques** (abrir, concepto, importe, Registrar) con el botón de Hoy a la vista: es el objetivo de CAT-07 (≤ 4) y ya se cumplía. La hoja «Añadir» no gana velocidad: desde otra pantalla cuesta 5 (Añadir · Un gasto · concepto · importe · Registrar), los mismos que pasando antes por Hoy. Lo que aporta es llegar desde **cualquier** pantalla sin cambiar antes, y vaciar tres entradas del menú. **Se aparta del diseño y de CAT-07:** `Hoy.png` trae la barra de **cinco** destinos **sin «+»** (el «+» central era idea de la decimocuarta auditoría) y a 390 px un sexto hueco truncaría «Movimientos»; por eso el botón no va en la barra. `views/anadir-v2.js` (nuevo, sin tocar `navegacion-v2.js` salvo `menuHtml`): hoja de cuatro opciones, **cada una abre lo que ya existe** (la hoja de «+ Registrar gasto» de Hoy, `#datos-importar`, Registrar › Saldos, `#registrar-mes`); **móvil:** píldora «+ Añadir» fija sobre la barra de destinos que se va con ella (al bajar, al escribir, con el menú abierto) y **no sale** donde ya se meten datos; **escritorio:** un cuadrado «+» en la misma fila que el buscador (en su propia fila el menú de `#cierre` pasaba de 900 px: 934). **D-N52:** `#data-entry`, `#update-data` y `#herramientas-datos` se ocultan con CSS en «Más pantallas» del tema v2; siguen en su enlace y en el buscador, y el tema de siempre no cambia. **Lo que destapó:** la regla global `svg { min-height: 350px }` de los gráficos estiró el icono (ya me pasó con N11): el icono lleva su tamaño; y Movimientos ya tiene un «+» de Importar, por eso el botón lleva texto. **Dos pruebas adaptadas a un cambio deliberado, sin aflojar lo que comprueban:** `tests/r2-cinco-destinos.test.cjs` (el menú empieza por la fila del buscador y «Añadir», no solo por el buscador) y la e2e «Rediseño A4 · Movimientos v2» (la fila se busca por «Mercadona», no por el concepto del banco; el del banco se sigue comprobando en la ficha). **El CI de #723 cazó un fallo mío (WebKit, «DUO-D1 · Seguimiento del plan de deuda» a 390 px):** el botón flotante (z-index 69) quedó **encima del aviso «Deshacer»** (60-61) y le interceptaba el clic; en Chromium local no se veía (fuentes más estrechas) y la reproduje de forma determinista con un aviso largo antes de corregir (rojo → verde). Ahora el botón va **por debajo de los avisos (z-index 55) y se aparta mientras haya uno** (`.undo-toast` o `.update-toast`). Medido en 20 pantallas a 390 px, en reposo no hay nada fijo bajo el botón; **no he ejercitado** los elementos fijos que solo salen en ciertos estados (la píldora del repaso en Hoy, que va por encima con z-index 60; las barras de impacto de Plan y del cuadro de mandos): si alguno se ve tapado, es el primer sitio donde mirar. No pude instalar WebKit en este entorno (el proxy bloquea la descarga), así que la corrección se verifica con la prueba determinista en Chromium y con el CI. Superficie: 0 titulares (la hoja es un diálogo cerrado). Pruebas: `tests/n23-anadir.test.cjs` (6), e2e «N23» a 390 (`@safari`) y 1440 px (los toques, las otras tres opciones, el botón se va con la barra, no tapa el aviso de deshacer, el escritorio y D-N52 con el tema de siempre); axe en claro y oscuro (botón, hoja y lateral, ad hoc, 0 violaciones); `test:mobile-overflow` sin contenido cortado en 420 visitas. Capacidad `anadir` y novedad.
- **29/11 · N20 (D-N66), el nombre limpio del comercio, reducida a lo que faltaba.** La lista de reglas por palabras ya estaba a la vista (`reglas-lista`); queda el nombre. En la lista de Movimientos, «COMPRA TARJ. MERCADONA 1234 08/11» se lee **«Mercadona»** (el diccionario de N5 con su mismo criterio: solo gastos, y no un Bizum, una transferencia o un recibo a una persona, que no son un comercio aunque la palabra coincida). **Se muestra, no se reescribe:** el dato del banco no se toca (la huella de importación y los emparejados dependen de él), sigue en la ficha, al pasar por encima (`title`) y en la etiqueta accesible («Mercadona (en el banco: …)»). **La búsqueda encuentra por los dos nombres.** Una caché por concepto evita recalcular el diccionario en cada render. Prueba: e2e «N20» a 390 y 1440 px (Mercadona, un Bizum que la nombra y un ingreso no se renombran, se busca por «1234» y por «netflix») y una comprobación del código en `tests/n23-anadir.test.cjs`. **Limitación:** como N19, solo contrastado con datos inventados; la primera medida es con los movimientos reales (cuántos conceptos reconoce el diccionario y si alguno se lee mal).
- **29-30/11 · Traspaso de cierre:** `docs/traspasos/2026-11-30_traspaso_N16-N24_publicadas.md` (decisiones, cifras, correcciones a mis propias propuestas, pendientes y prompt de arranque). #721 (`68b5490`), #722 (`1cb5da6`) y #723 (`25f1ae7`) publicados; «Published availability» 457, 458 y 460 en verde. El MCP de GitHub quedó retirado al final de la sesión: desde ahora, `gh api` REST.
- **30/11 · Diez propuestas nuevas, N25-N34, sin adoptar** (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30.md`; solo documentación, ningún código). **Nadie ha contestado** (`main` sigue en `25f1ae7`; #724 y #702 sin comentarios; las fechas de 14/12 y 20/12 no han llegado): no había nada que actuar. **Lo medido** (límites en el documento): `npm test` **7.184/7.184** tras `npm ci` (sin él, 7.175 con **11 fallos que son `esbuild` y Playwright sin instalar**, no del producto); carga en el CI, **13 ejecuciones del 25 al 29/11, mediana de la visita repetida 1,8-3,2 s frente a 5 s, plana** (mi 4,2 s local era un contenedor lento, no un hallazgo); superficie 190 titulares, Ajustes 59 (31 %); Hoy con la demo, 2.657 px a 390 px; `PROJECT_STATE.md` 959 KB y 289 entradas. **Dos correcciones a mi propio texto del 29/11:** los «11.400 px» de Hoy son de septiembre y anteriores a «Hoy por áreas» (21/11), así que «Hoy ha engordado» no estaba medido; y la lista de novedades ya solo enseña 14 días (no es un problema). **Hallazgos:** hay **dos detectores de recibos con cifras distintas** (A16-3 por concepto e importe exacto en Plan › Análisis y la bandeja; N19 por concepto en Movimientos); el medidor **no se puede exportar ni juntar**; no hay `navigator.storage.persist()` ni aviso de «instalada» (riesgo de borrado en Safari tras siete días sin uso, **por confirmar**: depende de si el hogar tiene la app instalada y la sincronización remota). Las diez: N25 datos a salvo en el iPhone · N26 informe de uso y calidad para pegar · N27 hogar sintético con verdad conocida para recibos y nombre del comercio · N28 un solo detector de recibos (pliega) · N29 Hoy con techo de altura (pliega) · N30 recibos de varios meses, ficha del comercio y comparar a la renovación · N31 «¿Qué es esto?» (definiciones con vuestro número) · N32 archivar `PROJECT_STATE.md` y arrancar con una página (pliega) · N33 dos móviles: elegir «lo de aquí / lo de allí» · N34 Navidad en bloque (antes del 15/12). Tres pliegan (N28, N29, N32; D-N62 c); ninguna añade titulares (D-N53). Orden: N27, N26, N25, N34, N28, N32, N33, N29, N31, N30. El backlog que se conserva está en su §3. Pide **D-N67** (seis preguntas, la b y la e son del hogar).
- **30/11 · D-N67 aprobada por el hogar: «aprobado N25-N34, empieza por N27».** Orden recomendado: N27, N26, N25, N34, N28, N32, N33, N29, N31, N30 (sigue sin responderse la pregunta b: app instalada y sincronización remota; N25 y N33 esperan).
- **30/11 · N27 hecha: hogar sintético con ruido de banco y verdad conocida para N19 y N20.** Nuevo `tools/synthetic-bank-statement.mjs` (determinista, 14 casos: recibos fijos, dos subidas reales, luz variable, cargo nuevo, cargo que paró, supermercado, gasolinera, comunidad con el mes en letras, Bizum a una persona, nómina; conceptos como «COMPRA TARJ. NETFLIX.COM 4512 08/11») y `tests/n27-hogar-sintetico-recibos.test.cjs` (10 pruebas; las dos funciones de la pantalla se sacan de su texto, no se copian). **Sin tocar código de la app.** Datos inventados: mide si N19 y N20 hacen lo que su autor imaginó, **no** lo que escribe el banco del hogar (eso es N26). **Lo que acierta (30 semillas):** los 8 recibos reales salen una vez; las dos subidas reales (+7,7 % y +10,9 %) se marcan y ningún recibo fijo sube; «nuevo» y «dejó de llegar» aciertan; un ingreso no es recibo; el nombre limpio reconoce las compras con tarjeta (Netflix, Spotify, Mercadona, Repsol) y no inventa uno para un Bizum a una persona. **Cuatro limitaciones medidas, fijadas como pruebas «LIMITACIÓN CONOCIDA» (si se arreglan, la prueba falla y obliga a actualizar esto):** **A) el comercio del día a día sale como «recibo que cambia cada mes»:** supermercado y gasolinera salen en 50 de 50 semillas y pesan de media el **31,5 % de «lo que os llega cada mes»** (el total de N19 está inflado; la magnitud con datos reales depende de cuánto compréis, el mecanismo no); **B) un concepto con el mes en letras («… NOVIEMBRE») no se detecta** (cada mes es un concepto distinto); **C) ningún «RECIBO …» recibe nombre limpio** aunque Iberdrola, Movistar y Mapfre estén en el diccionario (`typeOf` marca como «recibo» cualquier concepto con esa palabra y N20 los deja sin nombre; son justo los que se repiten cada mes: 0 de 3 frente a 4 de 4 en compras con tarjeta); **D) un Bizum frecuente a la misma persona a veces sale como recibo** (puede ser un alquiler de verdad; la pantalla no lo sabe). Además, una luz variable sale como «subida» falsa en 4 de 50 semillas (8 %; con tres meses previos parecidos por azar) y deja de reconocerse como «variable». **No se arregla nada aquí** (cambiaría la cifra de una pantalla en uso; CLAUDE.md): A y B van a **N28** (un solo detector, que exige poco más de un cargo al mes) y C se somete a decisión (cambia lo que enseña Movimientos). Validación: `npm test` **7.194/7.194** (10 nuevas), lint y typecheck en verde.
- **30/11 · N27-C hecha (el hogar: «sí a C»): «RECIBO …» de una entidad del diccionario recibe nombre limpio en Movimientos.** Un solo cambio en `movV2NombreLimpio` (`views/movimientos-v2.js`): solo se excluyen Bizum y transferencias (pueden ser a una persona que se llama como un comercio); un recibo domiciliado es siempre de una entidad. Resultado en el hogar sintético de N27: la luz, el móvil y el seguro pasan de **0 de 3** a **3 de 3** con nombre («Iberdrola», «Movistar», «Mapfre»). **No toca Clasificar (N5)**, que usa su propio criterio. La prueba «LIMITACIÓN CONOCIDA N27-C» pasa a comprobar el arreglo. Pendientes de N27: A (el comercio del día a día sale como recibo, ~31 % del total) y B (el mes en letras) van a **N28**.
- **30/11 · N26 hecha: «Informe para pegar» en Ajustes › Uso de la app.** Plegado, **sin titular** (superficie: titulares 190 igual; **plegados de Ajustes 6 → 7**, registrado en `superficie.json`). Al abrirlo genera el informe de **este** dispositivo: uso por función de los dos últimos meses (lo que ya cuenta el medidor), **altura de Hoy por área y ancho** (nueva: Hoy anota su altura 1,8 s tras pintarse, con el detalle cerrado, redondeada a 10 px, una muestra por área, ancho y día; hasta 40), y **calidad con los movimientos reales**: meses con datos, movimientos, % con partida, reglas, recibos vivos / que subieron / nuevos / variables / parados y conceptos reconocidos por el diccionario (de conceptos distintos y de movimientos); más si la app está instalada, si hay sesión remota y los días de la última copia (**lo que decide N25 y N33**). «Copiar el informe» y «Sumar el del otro dispositivo» (pega el del segundo móvil y los junta: el uso se suma por mes y función, cada dispositivo conserva su calidad; hasta cuatro). **Solo agregados, comprobado dos veces:** `construir` solo copia números, booleanos, fechas, ids de la lista blanca del medidor y áreas de la lista blanca; `soloAgregados` recorre el resultado y `aTexto` **se niega a emitir** algo que no pase; `leerTexto` reconstruye campo a campo, así que un texto manipulado no cuela nada. Sin red (ni `fetch` ni `sendBeacon`), el informe sale por el portapapeles y lo pega el hogar. Nuevo `informe-uso-motor.js` (puro; **no** es `canonical-*`, ARQ-3 sigue en 148) y `views/informe-uso.js`; `medidor-utilidad.js` (`alturas`, `registrarAltura`, `anotarAltura`, función «Informe para pegar»), `views/hoy-v2.js` (3 líneas), versiones `20261130n26` en `index.html`, service worker y build. **Se apartó de la propuesta:** las alturas **no se miden al generar el informe** (Hoy está oculto en Ajustes, mediría 0): se anotan al abrir Hoy y el informe lleva la mediana de lo anotado, así que **el informe dirá «sin alturas de Hoy aún» hasta que se abra Hoy en ese dispositivo con la versión nueva**. Y no lleva euros ni el total de N19 (un importe): las cuentas bastan para N27-A. **Limitación:** el informe del dispositivo es del navegador que lo genera; la otra mitad se suma pegando. Validación: `npm run verify` completo en verde, `npm test` **7.204/7.204** (10 de N26 y la de N27-C reescrita), e2e «N26» a 390 (`@safari`) y 1440 px, XGO-01 (plegados), N19, N20, DEC-13 y Hoy por áreas **13/13**, axe del informe en claro y oscuro a 390 y 1440 px **0 violaciones** (ad hoc). Capacidad `informe-para-pegar` y dos novedades.
- **30/11 · N34 hecha (D-N67, «N34»): «Poner estos en un evento» desde «Buscar y sumar».** En Movimientos, con una búsqueda, la franja de la suma lleva el botón **«Poner estos N en un evento…»** y abre una hoja con **la lista entera a la vista, cada fila con su casilla**: el evento (el que está en curso, otro, o «+ Nuevo evento…» con la **sugerencia «Navidad 2026», 20/12 a 6/1** en noviembre, diciembre y hasta mediados de enero), un periodo opcional («Solo del… al…») y «Qué ocurrirá» («3 movimientos, 100 € en total · 1 ya estaban»; las devoluciones restan). **Reglas** (motor puro en `canonical-eventos.js`: `planBloque`, `resumenBloque`, `aplicarBloque`, `deshacerBloque`): un gasto libre va marcado; lo que ya está en este evento, fijo; **lo que está en OTRO evento sale sin marcar y dice de cuál** (no se quita de donde está sin que se vea); un ingreso sale sin marcar (una devolución se puede marcar y resta); un traspaso entre cuentas propias no se ofrece. **No toca partidas ni reales** (el evento solo cuenta, igual que desde la ficha; comprobado en la e2e comparando plan, ajustes y mapeos antes y después). «Deshacer» devuelve cada movimiento a lo que tenía y retira el evento si se creó en esa acción. Hasta 400 filas (las más recientes, con aviso). **Medidor:** función «Eventos en bloque» (vista, acción y deshecho): es la medida de la propuesta (cuántos eventos con más de diez movimientos). `views/movimientos-v2.js` (botón y un clic), `eventos-ui.js` (hoja), `medidor-utilidad.js`; versiones `20261130n34`. **Lo que destapó el escaparate:** al mirar la captura, la lista decía «undefined» donde iba el nombre (el plan no lo llevaba): corregido y con prueba en la unitaria y en la e2e; y marcar una casilla rehacía toda la lista (perdía el foco del teclado): ahora solo se actualiza el resumen. **Límite, dicho:** la entrada es **una búsqueda** (la hoja no sale sin texto en el buscador); el periodo recorta lo encontrado, no sustituye a la búsqueda. «Todo lo de unas fechas» sin ninguna palabra no está (arrastraría el alquiler y lo fijo, que es justo lo que la propuesta advertía); si el hogar lo quiere, sería una entrada aparte. Superficie: **0 titulares y 0 plegados** (XGO-01 en verde sin cambios). Validación: `npm run verify` completo en verde, `npm test` **7.210/7.210** (6 de N34), e2e «N34» a 390 (`@safari`) y 1440 px, y N14, N11, N26, N19, N20, XGO-01 y XGO-02 **16/16** en local; axe de la hoja en claro y oscuro a 390 y 1440 px **0 violaciones** (ad hoc). Capacidad `eventos` ampliada y una novedad. **Aún con datos inventados:** la primera medida real es el próximo mes con Navidad en marcha.
- **30/11 · N28 hecha (D-N67, «sigue con N28»): un solo detector de recibos, y dos arreglos del motor que la medida pidió antes.** **Lo medido primero** (hogar sintético de N27, datos inventados, 30 semillas; el tamaño del efecto es sintético porque el generador pone cifras en casi todos los conceptos): **A16-3 (Plan › Análisis) veía 2 de los 9 recibos reales, 938 €/mes**, y **N19 (Movimientos) veía 8 de 9 pero sumaba ~1.590-1.650 € (tres semillas medidas)** porque contaba el supermercado y la gasolinera. **Unificar sin más hacia N19 habría llevado ese error a Análisis**, así que el orden fue: motor, volver a medir, y solo entonces la pantalla. **Corrección a mi propia propuesta:** la ficha de N28 decía que A16-3 «solo ve cuotas fijas»; **no es la causa**. A16-3 se pierde gimnasio, Netflix y Spotify, que son fijos: su clave (`movementMappingKey`) conserva las cifras, así que una referencia o una fecha en el concepto parte cada mes en un grupo distinto. Ya está corregido en la cabecera de `canonical-recibos.js`. **Motor (`canonical-recibos.js`)**: (1) **N27-A arreglada:** se cuenta los cargos por mes y se aparta el grupo con **más de 1,5 cargos de media en sus meses con cargo** (`MAX_CARGOS_MES`): el supermercado (8-12 al mes) y la gasolinera (2-4) dejan de ser «recibos»; un recibo con un cargo extra suelto (media 1,2) sigue entrando. (2) **N27-B arreglada** (`movV2RecibosClave`): se quitan los **nombres completos de mes como palabra entera** («RECIBO COMUNIDAD … NOVIEMBRE»); no las abreviaturas ni las palabras que los contienen («mar», «may», «mayorista»), para no fusionar conceptos distintos. **Re-medido:** los 9 recibos reales salen **en las 30 semillas** (también la comunidad con el mes en letras), el total medio es **1.209 € frente a 1.208 € de los recibos que de verdad lo son**, y **todo lo mensual que veía A16-3 está dentro de N19** (en los datos inventados; D-N67 d, «manda Movimientos», queda sin conflicto). Quedan 2 falsos en 30 semillas: el Bizum frecuente (N27-D, límite documentado: la pantalla no puede saber si es un alquiler o una cena). **Análisis (`views/analisis.js`)**: la tarjeta «Recurrentes y suscripciones detectadas» **lee los recibos y el total de Movimientos** (`movV2RecibosDatos`, que existe en los dos temas) y lo dice («Es el mismo total que “Recibos que se repiten” en Movimientos»), con un enlace «Verlos en Movimientos» **solo con el tema v2** (en el clásico esa tarjeta no se pinta). **A16-3 no se borra y no se «alimenta del motor nuevo»** (otra corrección a la ficha: N19 solo acepta mensuales y el aviso de renovación solo dice algo útil para cadencias de más de un mes; sobre un recibo mensual imprimiría siempre «Se cobra cada mes»): **se queda solo con lo no mensual** (cargo igual cada 2-3 meses), en su sección «No son mensuales», con su aviso de renovación (A16-4) y **su coste anual real (importe × 12 ÷ cadencia; antes era importe × 12 aunque fuera trimestral, que lo inflaba)**, y **fuera del total mensual**. **P8 («subieron de precio sin que nadie lo confirmara») en Análisis sale ahora de las «Ha subido» de N19**, que ven también los conceptos con cifras (el detector de P8 no veía la subida de Netflix con ruido). **No se toca `app.js` salvo la versión de la vista** (CAT-17: `20261130n28`, huella regenerada). **Lo que sigue siendo un tercer detector:** el aviso de gasto fantasma de **Hoy** (`ghostExpenseCandidatesResult` en `app.js`, bandeja de decisiones) **sigue sobre A16-3**, igual de ciego al ruido del banco; no se ha tocado por estar fuera de lo pedido y por el techo de `app.js` (ARQ-4). Va al backlog (§3 del documento del 30/11). **Efectos a tener en cuenta:** el informe de N26 usa la misma clave y `movV2RecibosDatos`, así que sus cifras de «recibos» y «conceptos» cambian respecto a lo que habría dado antes (aún no hay ninguna línea base pegada, así que no se rompe nada). **Una cifra en una pantalla en uso cambia** (el total de Análisis, que era menor y de otro criterio): hay una novedad que lo dice. Pruebas: `tests/n28-un-solo-detector.test.cjs` (6: mismo total y misma lista en las 30 semillas, el total no es el de A16-3 ni el inflado, nada de lo mensual se pierde, lo no mensual sigue y no suma, «Ha subido»/«Repetir hoy» y el enlace solo en v2, vacío); N27-A y N27-B pasan de «limitación conocida» a comprobación positiva, más dos pruebas nuevas del filtro de cargos y de los meses; las de A16-3, A16-4 y P8 que fijaban el cableado se actualizaron a conciencia (no se aflojó ninguna). **Validación:** `npm run verify` completo en verde, `npm test` **7.220/7.220** (7.210 + 10), e2e «N28» a 390 (`@safari`) y 1440 px (mismo total que Movimientos, sin el supermercado, lo trimestral aparte, el enlace, sin tocar partidas, ajustes ni mapeos), N26, N19, N20 y N34 **16/16** en local, axe de Análisis en verde. WebKit no está en este contenedor: el CI lo ejecuta. Capacidad `recibos-que-se-repiten` ampliada (`#analisis`, origen N28) y una novedad. Superficie: 0 titulares y 0 plegados. **Aún con datos inventados:** lo definitivo es cuántos recibos y conceptos reconoce la app con vuestros movimientos (informe de N26).
- **D-N67 pedida** (30/11, N25-N34) y D-N66 con sus esperas abiertas. **Siguiente decisión libre: D-N68.** **Siguiente PROJECT_STATE: 560** (de #702); la 561, «Lo hemos firmado».
## Cierre de sesión — 27 de noviembre de 2026 (558): CAT-11, preparar el plan de 2027 con lo real (D-N46, opción C con la ventana de la opción 3)

- **El hogar** (27/11): «D-N46, C y aplicar ya como previsión»; tras ver que la historia era corta, «opción 3»; permiso para la copia del motor en una rama sin PR.
- **Qué hace.** Una línea en Plan › Mes, en los dos temas (decisión 10): «¿Preparamos el plan de 2027 con lo real?». Abre una hoja, inferior en el móvil y lateral en el escritorio, con:
  - la conclusión: gastos de 2027 frente a lo previsto hoy;
  - los meses de historia que hay («La base son 4 meses (jul–oct)… En marzo se repite»);
  - «Lo que cambia», con tres opciones por partida: lo real, el último trimestre si se aparta más de un 20 %, o dejarla;
  - «Se queda como está», plegado y con el porqué de cada partida;
  - «Qué ocurrirá» antes de «Aplicar».
  - Aplicar escribe en el plan guardado (`cuadroMandosStageCell` + `saveVisualChanges`) y Previsión lo usa al momento. Deshacer, entero, desde la misma línea.
  - Con cambios pendientes en el borrador del plan no aplica ni deshace, para no mezclarlos. No toca 2026, 2028 ni los meses ya cerrados (pensando en H-38).
- **Motor puro** `canonical-plan-2027.js`, con 19 pruebas. Reutiliza la evidencia de base cero (WP-34), no la copia:
  - mediana de los meses con real;
  - solo aplana lo mensual: el seguro anual y las pagas extra conservan su forma, y un real suelto no se multiplica por 12;
  - no toca lo bloqueado (contratos de deuda, fórmulas, tarjetas);
  - no arrastra un plan que ya recoge una subida reciente;
  - no vuelve a añadir lo que salió del plan;
  - ignora diferencias triviales;
  - el aviso del trimestre solo con 6 meses o más.
- **Inflación:** las partidas, a precios de hoy. La previsión ya la compone desde el mes en curso (`simulateHistoricalReference`, `modelStartDate`) y sumarla en el plan la contaría dos veces; la hoja dice cuánto añadirá. Hubo una corrección por el camino: un primer cálculo contaba desde julio de 2026 (`baseModelStartDate`), que solo usa la proyección de los saldos de partida.
- **Se aparta de TRE-12:** una sola hoja y no tres pasos con «Lado a lado»; sin inflación por categoría; «los recibos que suben» esperan a CAT-03.
- **Medido en la app:** la ventana real es de julio a octubre de 2026 (4 meses; en diciembre, 5), porque solo hay reales en los meses del plan. De ahí la opción 3 y H-38.
- **Ficheros:**
  - `canonical-plan-2027.js`, `plan-2027-ui.js` y `plan-2027.css` (propio, solo tokens; no toca `tema-v2.css`);
  - una línea en `renderPlanMes` (`app.js`, que pasa el motor: el consumidor de ARQ-3);
  - el contenedor y el diálogo en `index.html`;
  - Service Worker y lista del build.
- **Guardias propias aplicadas:**
  - `app.js` a `?v=20261127cat11`, con su huella anotada por `tools/huella-app.mjs` (CAT-17);
  - la línea de Novedades, con su capacidad «plan-anual» en `capacidades.json` (CAT-01);
  - `novedades.js` a `20261127cat11`, en las cinco listas fijadas;
  - ARQ-3 a 138 motores, con su consumidor;
  - la clave del deshacer (`plan-2027-aplicado`) excluida de la copia con su motivo, porque los importes aplicados ya van en ella.
- **Visto en capturas** (390 y 1440, claro y oscuro, v2 y clásico). Corregidos: «Cambia 1 partida», el aviso que repetía la mediana, las opciones en negrita con fondo gris del `fieldset` global, el triángulo del plegado, y el contraste del enlace en el clásico oscuro (4,28:1 → tinta).
- **Validación** (sobre `claude/zen-franklin-e1r1l2` con `main` `3fcdef13`):
  - `npm test` **7.068/7.068**;
  - `lint` y `typecheck` en verde;
  - batería Chromium e2e + a11y + perf-screens **617/617** (37,5 min), con la e2e nueva (1280 y 390 `@safari`: aplicar sube la previsión de febrero de 2027 y deshacer la devuelve) y axe 8/8 (dos temas, claro y oscuro, dos anchos);
  - `test:mobile-overflow` **415 visitas sin nada cortado**;
  - WebKit, solo en el CI.
- **Operativo:** #698 fusionado a las ~17:35 UTC (squash `03afd3a`). La rama `claude/zen-franklin-e1r1l2` se reinició desde ese `main` y lleva solo los cambios de CAT-11 (aplicados limpios). Sobre esa base: `npm test` **7.068/7.068**, con lint y typecheck en verde. La batería y mobile-overflow de arriba se pasaron con el mismo código sobre `3fcdef13`; lo que cambió entre medias en `main` son documentos y las guardias de CAT-01 y CAT-17, que esa misma pasada de `npm test` ya cubre. La copia sigue en `claude/zen-franklin-plan2027-copia`. Orden: CAT-11 → R2 (557).
## Cierre de sesión — 27 de noviembre de 2026 (557): R2, la navegación de cinco destinos (D-N50, CAT-06)

- **El hogar** (27/11): «sigue el orden acordado pero coordínate con esta conversación» (la sesión que lleva la secuencia y las fusiones). Orden: #697 → #698 → CAT-11 (558, #699) → R2. Esta sesión construye y valida R2 y abre su PR en borrador; **la fusión la decide la sesión coordinadora**.
- **R2** (auditoría de diseño §4; D-N50, «sí» del hogar el 25/11; decimocuarta auditoría, CAT-06), de `Navegacion.png`, `HoyDesktop.png` y `Hoy.png`. Con el tema v2 (`views/navegacion-v2.js`, nuevo):
  - **Menú del escritorio:** «Buscar o hacer… ⌘K» (el buscador de siempre) y cinco destinos con su pregunta: Hoy «¿Vamos bien?», Movimientos «¿Qué ha pasado?», Plan «¿Qué viene?», Patrimonio «¿Cuánto tenemos y debemos?», Decidir «¿Qué hacemos con el dinero?». Bajo el destino en que se está, su «Más» (cuatro como mucho, la regla de profundidad del diseño) con la pantalla actual marcada. Al pie, la persona (la tarjeta de siempre, en una fila), Ajustes con el guardado («Local · guardado a las 14:00») y la ayuda.
  - **Cada pantalla tiene su destino** (`destinoDe`, probado contra todas las `view-section` de `index.html`): Movimientos recoge Registrar, Cierre, Importar y la conciliación; Plan, Presupuesto, Partidas, Esta semana y las previsiones; Patrimonio, Deuda e Inversión; Decidir, Escenarios, Asesor y Segunda opinión.
  - **Barra inferior del móvil** (DUO-05 rehecha): los cinco destinos con icono. Se esconde cuando el hogar baja (rueda, dedo o teclado; lo que la página se desplaza sola al pintarse no cuenta: en Deuda baja ~90 px y la escondía nada más entrar), mientras se escribe en un campo y con el menú abierto; vuelve al subir y siempre al final de la pantalla. El cuerpo deja libre su alto, y **todo lo fijo o pegado abajo sale por encima** (la píldora del repaso, los avisos de «Deshacer», las barras de impacto y la de Importar, «Actualizando cálculos…»): es lo que tumbó DUO-05, y lo que dio el único fallo de la primera batería (la píldora del repaso, tapada).
  - **No se retira nada:** el menú de siempre sigue en el DOM; sus entradas principales no se ven (cada una está en un destino, en su «Más» o en el pie; lo comprueba la prueba unitaria) y «Herramientas avanzadas» pasa a «Más pantallas», plegada, que ya no se abre sola (TRE-08 sigue en el clásico). «N por revisar» sale del menú con la entrada de Ajustes (queda en el ancla de Laboratorio y en su resumen). Todo cuelga de `:has(> #navDestinosV2:not([hidden]))`: si el script falla, se ve el menú de siempre. En el clásico, nada cambia.
  - **Medido** (demo, Chromium, 1440 × 900): el menú, de ~1.660 px (2.828 con el grupo abierto en Contratos) a **≤ 900 px en cada destino** con su «Más» (criterio de hecho de CAT-06).
  - **Se aparta del diseño:** sin «+» en la barra (CAT-07, con D-N52 pendiente) ni avatar con la persona; Patrimonio entra por Deuda mientras no exista su Resumen (R3); Decidir, por Escenarios (el próximo euro vive en Deuda › Plan desde TRE-D5b).
- **`app.js`:** una línea en `setActiveView` (`renderNavegacionV2`), por donde pasa toda navegación; versión `20261127r2` con su huella (CAT-17). `novedades.js` (`20261127r2`, añadida a las cinco listas fijadas) con su línea, apuntada en `capacidades.json` como «noSonCapacidad» (reorganización).
- **Pruebas:** `tests/r2-cinco-destinos.test.cjs` (6); e2e «R2 · Cinco destinos» a 1440 (el menú ≤ 900 px en cada destino, «Más», pie, buscador), a 390 `@safari` (la barra lleva a su sitio, se esconde al bajar y al escribir, no tapa el final, con el menú abierto no está) y en el clásico (el menú de siempre y TRE-08 como estaba); axe del menú, el pie y la barra en claro y oscuro. **TRE-08:** con el v2, el grupo no se abre solo; y su medida del documento pasa a contar la pantalla con su franja (antes medía `<main>` sin la franja de 57 px y pasaba porque el menú viejo era más alto que cualquier pantalla; con 900 px lo destapó). No se relaja ninguna.
- **Validación** con main (f854b874, #699 CAT-11) dentro, versión `20261127r2b` de `app.js` (huella) y de `novedades.js`: `npm test` **7.074/7.074**; batería e2e + a11y + perf-screens en Chromium **623/624**: el que faltó, WP-43 (aviso del puente en Cierre), por una carrera de la prueba y no de R2: esperaba a `#cierreVersions`, que está en `index.html` desde el principio, y con la máquina cargada sembraba llamando a `renderCierre` antes de que `views/cierre.js` se cargara. Las cuatro siembras de Cierre que esperaban así esperan ahora a `renderCierre` (no se relaja nada); con ello, las 40 de Cierre con 6 procesos, **40/40**. `test:mobile-overflow` **415 visitas sin nada cortado**. Antes, con main 03afd3a (#698): 7.055/7.055 y **614/614**, y el CI de #700 en verde con Safari.
- **Siguiente:** R1 fase C (Movimientos), CAT-07 (el «+», D-N52) y R3 (Patrimonio › Resumen, la entrada de su destino).

## Cierre de sesión — 27 de noviembre de 2026 (556): coordinación de sesiones con #694 en rojo; CON-05 a CON-08 y el plan del sistema de diseño (D-N56); CAT-01, el inventario de capacidades; CAT-17, la versión de `app.js`

- **El hogar** (27/11, conversación nueva): comprobar si #694 está fusionado y desplegado, coordinar las ramas de las otras sesiones y proponer cuatro funciones grandes, además de un plan para aplicar el sistema de diseño del PDF en todas las pantallas, conservando CON-01 a CON-04 y lo pendiente.
- **#694 (R1 parte 2, PROJECT_STATE 555) no está fusionado.** Su CI 45967233019 sobre `8111f3c2` terminó en rojo a las 10:02 UTC: falló 1 de 111 pruebas de Safari, también al reintentar. Es `qa1-flujos-completos.spec.cjs:5944`, «panel del día e insignia de confianza»: esperaba «Martes 8 dic» y recibió «Sábado 19 dic», con el reloj fijado.
  - En el run anterior de #694 (45937303234) fallaron o fueron intermitentes otras cuatro pruebas de Plan/Previsión en Safari, que en `main` (run 45949733528) pasan.
  - Diagnóstico enviado a su sesión (`…QD8zu4f`), que sigue trabajando en ella. No se ha tocado su rama.
- **Reparto acordado por mensaje:**
  - `claude/great-ptolemy-fphgd4` → #694;
  - `claude/zen-ritchie-a6e7u4` → #697 (documentos);
  - `claude/zen-franklin-e1r1l2` → esta (documentos);
  - R2 (D-N50) → rama nueva desde `main` con #694 ya dentro, porque toca el mismo marco.
  - Orden de fusión: #694 → #697 → esta → R2. Números: esta toma PROJECT_STATE 556 y D-N56; R2, la 557.
- **Nuevo `docs/PROPUESTA_CON05_CON08_Y_PLAN_DISENO_2026-11-27.md`:**
  - **CON-05**, la ficha de un comercio o recibo: dentro de CAT-03.
  - **CON-06**, una sola cola de avisos con «Posponer» y «No aplica»: ocho motores de aviso, sin poder posponer ninguno.
  - **CON-07**, el arranque con tres extractos, el primer plan en 20 minutos: antes de WP-54, para que mida la app y no la configuración.
  - **CON-08**, «¿Y si…?» desde cualquier cifra: al catálogo, con FX-25.
- **Plan de diseño DS-0 a DS-5**, con lo medido en `tema-v2.css`:
  - el color está bien tokenizado;
  - hay **25 tamaños de letra** frente a 6 del sistema (185 declaraciones);
  - hay 243 espaciados fuera de la rejilla 4/8 y 18 radios fuera de {12, 16, 24}.
  - Propone tokens de escala y una **guardia de diseño en el CI como trinquete** (DS-0 y DS-1, F1) y migrar pantalla a pantalla.
- **CAT-01 hecho** (F0, fila 4; el hogar pidió «continúa con la siguiente tarea que puedas mientras esperas»). Se eligió porque no toca pantallas ni el marco, que están en #694 y en R2.
  - Nuevo `docs/gobierno/capacidades.json`: las 224 líneas de Novedades se reparten en **97 capacidades** y **17 que no lo son** (arreglos, formatos y mudanzas, cada una con su porqué).
  - Cada capacidad lleva su verbo, sinónimos, dónde se hace y su sigla de origen. De las siglas de origen, unas 25 se comprobaron contra la cabecera de su módulo: 16 estaban mal y se corrigieron. Las 101 existen en el repositorio, pero la atribución del resto sale de leer Novedades y no está comprobada una a una.
  - Guardia nueva, `tests/cat01-capacidades.test.cjs` (4 pruebas; la cuarta comprueba que cada ruta de «donde» existe en la app, para cuando CAT-02 navegue por ellas): cada línea de Novedades, una sola vez en el inventario; ninguna huérfana; y las cinco funciones que la decimocuarta auditoría no encontraba se encuentran por su palabra.
  - Comprobado que la guardia salta: quitando una línea, 1 fallo con el mensaje de qué hacer; restaurada, 3/3.
- **CAT-17 hecho** (F1, fila 7; adelantado porque no choca con #694 ni con R2). **El riesgo era real:** `app.js` cambió en cinco PR desde el 25/11 (TRE-D4, TRE-D5a, TRE-D5b, R1 y CIE-01) con el mismo `?v=20261125dn40`, porque ~30 pruebas fijaban ese valor.
  - 28 pruebas pasan a comprobar el **formato** (`tests/helpers/version-app.cjs`, `AAAAMMDD` + sufijo). Las otras dos de la lista fijan otros ficheros y no se tocan. Ninguna comprobación se relaja: la que garantizaba algo (que la versión cambie con el fichero) es ahora la guardia.
  - Guardia nueva, `tests/cat17-version-app.test.cjs`: `docs/gobierno/huella-app.json` guarda la sha256 de `app.js` por cada versión. Si el fichero cambia y la versión no, el CI se pone en rojo con el mensaje de qué hacer.
  - Herramienta nueva, `tools/huella-app.mjs`: anota la huella y se niega si la versión ya se usó con otra huella.
  - El historial empieza con `20261125dn40` (la huella de `app.js` en `76310f6`, sacada de git) y `20261127cat17`, la de hoy. **`app.js` pasa a `?v=20261127cat17`.**
  - `tests/xgo01-codigo-app-pruebas.test.cjs`: la nueva prueba entra en la lista que ya admitía leer `app.js` como fichero (techo de líneas, minificado), porque necesita su huella.
  - Comprobado que salta: con un comentario añadido a `app.js` sin subir la versión, 1 fallo; restaurado, 2/2. La herramienta, vuelta a `dn40`, se niega.
  - **Para R2 y quien toque `app.js`:** subir el `?v=` y ejecutar `node tools/huella-app.mjs`. Dos ramas que lo hagan en paralelo chocan en `huella-app.json`; se resuelve dejando las dos entradas.
- **Decisiones del hogar del 27/11** (en esta conversación, sobre el resumen de las tres). Registradas en la Propuesta final (§4, §5.1, §6 y §7), en `ESTADO.md` §4 y en el documento de CON-05 a CON-08:
  - **D-N46: opción C**, y aplicarlo ya a la previsión. La base es la mediana de 12 meses; si el último trimestre se aparta más de un 20 % y 10 €, se enseñan las dos cifras. El 20 % es un parámetro. Hacen falta 6 meses con real para comparar; solo se aplana lo mensual y lo bloqueado no se toca. Las partidas se escriben a precios de hoy, porque la previsión ya aplica la inflación de Ajustes; sumarla en el plan la contaría dos veces. Lo aceptado se escribe en las partidas de 2027, que es lo que lee Previsión, tras «Qué ocurrirá». Se construye ya (CAT-11), sin esperar a diciembre.
  - **D-N55:** CON-01 en **F1** (no en F0: agosto y septiembre se firman con CIE-01), CON-04 en F1, CON-02 y CON-03 al catálogo.
  - **D-N56: sí a todo.** CON-05 dentro de CAT-03, CON-06 y CON-07 en F2, CON-08 al catálogo, DS-0/DS-1 en F1, tipografía (b) con un «cuerpo compacto» de 13,5 solo en tablas (desviación en `ESTADO.md` §4), y la **regla 8 de §7: cuatro propuestas como máximo por conversación**, aunque el prompt de arranque pida 6-10.
  - **D-N53 sigue abierta;** lo adoptado entra como excepción explícita del hogar.
  - Corregido en el documento de CON-05 a CON-08: CON-06 no tiene que ir antes que CON-04.
  - **Siguiente decisión libre: D-N57.**
- **La ventana del Plan 2027, medida en la app (27/11):** solo hay reales en los meses del plan, que empieza en julio de 2026. Con los datos de ejemplo, la ventana va de julio a octubre (4 meses; en diciembre, 5), así que el aviso del trimestre de la opción C no puede saltar este año. **El hogar eligió la opción 3:** el plan se hace ahora con la mediana de julio a noviembre, avisando de «poca historia», y se repite en marzo de 2027 con 8 meses (tarea H-38). Descartada la opción 2 (ampliar la ventana con los extractos anteriores a julio).
- **El motor de CAT-11 ya está construido** (`canonical-plan-2027.js`, 17 pruebas). Además de lo anterior: no arrastra un plan que ya recoge una subida reciente, no vuelve a añadir lo que salió del plan, ignora diferencias triviales con los umbrales de base cero y solo escribe en los meses que tiene cada partida. Con permiso del hogar, la copia está en la rama `claude/zen-franklin-plan2027-copia` (sin PR), porque la guardia ARQ-3 no admite un motor sin pantalla.
- **CAT-11 (Plan 2027), siguiente:** el motor se construye en local y se publica junto con su pantalla en un PR propio (PROJECT_STATE 558; la 557 es de R2) cuando #694 haya desplegado. La pantalla toca Plan › Mes, `index.html` y `tema-v2.css`, y la guardia ARQ-3 no admite un motor sin pantalla.
- **También se cuestiona** el formato de pedir 6-10 funciones por conversación: se propone un máximo de 4, cada una sustituyendo algo o con fecha (D-N56 g).
- **Validación** (documentos más un JSON y una prueba unitaria, sin pantallas, así que `npm test` y no `verify` ni la batería de navegador): sobre `main` `bcdfc927`, `npm test` **7.039/7.039** con los documentos y **7.042/7.042** con CAT-01 y **7.044/7.044** con CAT-17 y **7.045/7.045** con la guardia de rutas de CAT-01. Con `main` `3fcdef13` dentro (#694, fusionado a las ~12:45 UTC), `npm test` **7.049/7.049**; el choque en PROJECT_STATE se resolvió conservando las dos entradas, 556 y 555. Con `main` `eb434cb6` dentro (#697, traspaso), la fusión entra limpia y `npm test` sigue en **7.049/7.049**. Como CAT-17 cambia `index.html` (solo el `?v=` de `app.js`), además: `lint`, `typecheck`, `build:site` (con `app.js?v=20261127cat17` en `dist`), `test:privacy` y `test:smoke` en verde. Sin pantallas, así que no se pasa la batería de navegador; el CI la pasa entera. Un primer intento dio 11 fallos de build y de Playwright porque al contenedor le faltaba `node_modules`; tras `npm ci`, todo verde.
- **Operativo:** rama `claude/zen-franklin-e1r1l2`, solo documentos. **No se fusiona hasta que #694 haya entrado y desplegado** (petición del hogar), ni antes de #697.

## Cierre de sesión — 27 de noviembre de 2026 (555): R1, segunda parte, fases A y B (el título a menos de 100 px), sobre la primera de #691

- **Operativo:** dos sesiones de Claude hicieron por separado R1, primera parte, en la misma rama; la de la otra sesión (#691, `views/marco-v2.js`) es la que sigue, porque el punto lleva su palabra (WCAG 1.4.1) y lo que decía el recuadro «Estado» se lee en la guía. Se acordó entre las dos: #691 y #692 los fusiona la otra sesión; esta rehace la rama y **porta encima sus fases A y B**, y descarta su primera parte (queda en local, `local/r1-fases-ab`, sin publicar).
- **El hogar** (26/11): «sigue con la segunda parte de R1 mientras corre la batería»; «sigue con la fase B mientras corre la batería»; «ok, sigue con el plan y porta A y B sobre #691».
- **R1, segunda parte, fases A y B** (auditoría de diseño §4: el título a menos de 100 px del borde). Medido sin datos con #691, lo que separaba el título: la franja (57 px), la tira de cinco cifras (71 px en el escritorio, **205** en el móvil) y, en Deuda e Inversión, sus pestañas encima del título. Con el tema v2: (1) el antetítulo de la franja, que repetía el título, fuera (el `<h1>` de la página sigue). (2) `views/marco-v2.js` trae **la tira y las pestañas de la pantalla** (con su «Anterior / Siguiente») **debajo de la cabecera que se ve**: los mismos nodos, ids y manejadores; sin cabecera a la vista vuelven a su sitio. En el móvil, la tira es una fila que se desliza. (3) **En el móvil, el punto es la insignia de la marca FC**, con un signo además del color (✓, hueco, !) y su palabra en el nombre accesible y en la hoja, y **la franja solo sale con algo que decir** (abierta, sin conexión, escenario distinto de Base; «Guía» va en ella). Se pliega a cero en vez de quitarse: con `display: none` la página perdía su `<h1>` (axe, page-has-heading-one, lo vio la batería de la versión anterior). En el escritorio, el punto con su palabra y «Guía» siguen en la franja, como en #691. **Título** (escritorio / móvil, antes → ahora): Ajustes y Registrar 165→94 / 357→99; Inversión 215→94 / 446→99; Préstamo y Simulador 331→94 / 538→99; Deuda › Plan 144→90 / 202→95; Ofertas 194→89 / 253→94; Plan 84 / 139→86; Cierre 94 / 152→99. **Fuera aún:** Hoy (130 / 135, el aviso de primeros pasos, TRE-09) y Movimientos (196 / 215: su vista nueva se repinta entera; fase C).
- **Se aparta de la versión anterior de la fase A:** la marca de simulación ya no abre la franja en el móvil (con #691 va en la hoja); en Préstamo y Simulador la franja salía solo con «Guía».
- **Pruebas:** `tests/r1-marco-comun.test.cjs` (de 6 a 9: la franja plegada y no quitada, la insignia con su signo y su área de toque, la colocación de la tira y las pestañas); e2e «R1 · El título arriba» a 1440 y 390 px (`@safari`) en Plan, Cierre, Registrar, Ajustes, FAQs, Inversión (cartera y fiscal), Préstamo y Simulador: < 100 px, pestañas y tira debajo, sin desbordar, el punto en su sitio. La e2e de la primera parte toca fuera en la marca (el antetítulo ya no sale) y a 390 abre el punto antes de «Guía» (en el móvil va en la franja); la comprobación del cierre «fuera de la hoja» admite el punto movido (`#topbarStatus, #estadoPunto`). Versiones `?v=` de `tema-v2.css` y `views/marco-v2.js` (`r1b`), con las listas de cinco pruebas ampliadas. Ninguna se relaja.
- **Lo que destapó el movimiento reducido de verdad (CI sobre 8111f3c2):** con el desplazamiento ya instantáneo, «Rediseño C2 · panel del día» a 390 px en Safari dio el 19 dic en vez del 8 dic. «Volver al punto más bajo» devuelve el foco al gráfico; la página se desplaza bajo un puntero quieto (el del toque en el enlace) y WebKit manda un `pointermove` en el mismo punto de la pantalla: el gráfico, con el día ya suelto, tomaba el que quedaba debajo (≈25 dic, el 80 % del gráfico tocado antes) y las seis flechas acababan en el 19. Con el desplazamiento animado de antes ese evento caía en otro sitio por casualidad. Es un fallo de la app (también con «Reducir movimiento» en el iPhone): **`chart-kit.js` ya no mueve el día con un `pointermove` del ratón en el mismo punto que el anterior** (por tipo de puntero); moverlo de verdad sigue cambiándolo y el dedo arrastrado, igual. Prueba unitaria nueva en `tests/wp28-kit-graficos.test.cjs`; versión `?v=` de `chart-kit.js`.
- **Validación final** (con el arreglo del gráfico): `npm test` **7.043/7.043**; batería e2e + a11y + perf-screens en Chromium **607/607**; `test:mobile-overflow` **415 sin nada cortado**; «safari» en WebKit local con fuentes como las del runner **111/111**.
- **Validación** tras traer main (5cb9c751, #693) y el arreglo de WebKit: `npm test` **7.039/7.039**; «safari» en WebKit local **110/110**; e2e y axe de R1 y del plan óptimo en Chromium 16/16. Antes, sobre main 337d7af8, con #691 y #692: `npm test` **7.037/7.037**; `test:mobile-overflow` **415 visitas sin nada cortado**; batería e2e + a11y + perf-screens en Chromium **605/605**. Antes, sobre la cabeza de #691 sola, 595/597: los dos, el axe de la cabecera de R1 a 390 px (claro y oscuro), que tocaba «Guía» con la hoja cerrada; en el móvil va en la franja, que sale al abrir el punto: la prueba lo abre antes y analiza también la insignia de la marca.
- **CI de #694: rojo tres veces (3fe0502e, 8301b5f5 y su relanzamiento) en «plan óptimo · pregunta antes» a 390 px en Safari, y causa encontrada, que no era de R1.** El `check()` de «avalancha» tras recargar: el toque caía en el radio de «bola de nieve», en la barra de arriba o en la tarjeta, o «no cambiaba el estado»; en el último, también FX-51, FX-12 y DEC-30 intermitentes (Plan › Previsión no se abría). Con WebKit instalado en local (se añadió `cdn.playwright.dev` al entorno de la sesión) y bajo carga, se reproduce **también sobre main** (3 de 20). Instrumentado: durante la acción, `scrollY` iba y venía en varios fotogramas, un desplazamiento animado. **WebKit 26.5 no aplica la opción de contexto `reducedMotion: "reduce"` del proyecto «safari»**: dentro de la página `matchMedia("(prefers-reduced-motion: reduce)")` da `false` y sigue `html { scroll-behavior: smooth }`, así que cada desplazamiento de Playwright antes de un clic se animaba y el toque llegaba con la página aún en marcha. Con `page.emulateMedia({ reducedMotion: "reduce" })` sí se aplica (`true`, `auto`, el desplazamiento al instante). **Arreglo** en `tests/helpers/navegador-resiliente.cjs` (el que usan las e2e): en WebKit, si el proyecto pide movimiento reducido, se aplica con `emulateMedia` en cada página. No se relaja nada: es lo que la configuración ya pedía. Con él, en WebKit con fuentes como las del runner (DejaVu Sans) y 6 procesos, esas cinco pruebas ×8: **ningún fallo de toque** (antes 4 de 6; queda un `page.reload` sin tiempo por la máquina saturada, que main también tiene); el proyecto «safari» entero **110/110**. Es la misma causa de lo que se colgaba en los CI de #692 y #693 (TRE-D3c y esta).
- **Siguiente:** R1, fase C (Movimientos), y R2 (D-N50). **Siguiente número de decisión libre: D-N51.** Pendientes del hogar: D-N41, D-N43, D-N45 a D-N47, DUO-05 rehecha, DUO-02 y UND-21.

## Cierre de sesión — 27 de noviembre de 2026 (554): documentos de la decimocuarta auditoría y la Propuesta final en `main`; CON-01 a CON-04 (D-N55)

- **El hogar** (27/11): seguir con el traspaso y proponer cuatro funciones grandes de uso y experiencia, conservando lo pendiente de los backlogs anteriores.
- **Publicado (solo documentos):** `docs/PROPUESTA_DECIMOCUARTA_AUDITORIA_2026-11-26.md`, `docs/PROPUESTA_FINAL_NOVIEMBRE_2026.md`, los traspasos `2026-11-26_traspaso-2.md` y `2026-11-27_traspaso.md` y la línea de `BACKLOG_INDICE.md`. Vienen de la rama `claude/compassionate-cannon-3xgwu2`. Esa rama partía de una base antigua y arrastraba código que ya está en `main` por #691-#693, así que solo se traen esos cinco ficheros.
- **Propuesta final, §10 nuevo:** CON-01 (mapa de meses y extractos en Cierre), CON-02 («¿De dónde sale?» igual en toda la app), CON-03 (diario de cambios con deshacer) y CON-04 (decisiones y tareas del hogar en «Decidir esta semana»). Ninguna añade superficie: cada una junta piezas que ya existen y dice qué retira, porque D-N53 pide no añadir funciones hasta el 14/1. Se pide **D-N55** (recomendación: sí a CON-01 en F0 y a CON-04 en F1). **Siguiente decisión libre: D-N56.**
- **Lo pendiente de los backlogs anteriores** sigue en la Propuesta final §3 (destino F0-F4) y §6 (disparador posterior a la 1.0); no se ha perdido nada.
- **CIE-01:** lo llevaba otra sesión en paralelo, que es quien abrió #695. Esta se retiró de esa rama para no reiniciar su CI. Sobre el mismo código, con `main` `5cb9c75` dentro, la batería **completa** e2e + a11y + perf-screens en Chromium dio **605/605** (32,8 min); además, `npm test` 7.039/7.039 y `test:mobile-overflow` con 415 visitas sin nada cortado.
- **Validación de este PR** (solo documentos): sobre `main` `5cb9c75`, `npm run verify` en verde con `npm test` **7.036/7.036**; con `main` `d55436a` dentro, `npm test` **7.039/7.039**.
- **Traspaso (27/11, 10:00 UTC):** `docs/traspasos/2026-11-27_traspaso-2.md`. #696 desplegado (45949733528) y availability en verde (45959086326, 45965042987); esta sesión no deja nada pendiente. El único PR abierto, #694 (555), es de otra sesión.
- **Operativo:** rama `claude/zen-ritchie-a6e7u4`, con `main` `d55436a` dentro (#695, CIE-01, fusionado por la otra sesión a las ~04:25 UTC). Se fusiona cuando acabe el despliegue de `d55436a`, para no cancelarlo.
## Cierre de sesión — 26 de noviembre de 2026 (552): CIE-01, cerrar los meses atrasados (agosto y septiembre) con los saldos de su extracto

- **El hogar** (26/11): «incorpora al backlog el cerrar el mes de agosto, que sigue abierto»; después, «continúa con lo que sigue». CIE-01 es F0 en la Propuesta final.
- **Por qué no se podía:** Cierre solo dejaba elegir el mes en curso o el anterior (`closeTarget`), y al firmar guardaba **los saldos de hoy** como saldos de cierre. El servidor (`close_finance_month`) sí admite cualquier mes no cerrado: no hacía falta tocarlo.
- **Lo hecho:**
  - `closeTarget` recibe los meses con movimientos y devuelve en `pending` los anteriores al mes anterior que siguen sin firmar, el más antiguo primero; se puede elegir uno (`late: true`). Por defecto, nada cambia.
  - `balancesAtMonthEnd` (nuevo, en `canonical-month-close-balances.js`): por cuenta conciliable, el saldo tras el último movimiento del banco de ese mes; en el último día, el que cierra la cadena de saldos (el mismo criterio que la conciliación de Cierre); si el día no encadena, lo dice. Sin movimientos con saldo ese mes, la cuenta **falta**: ni el saldo de hoy ni el de otro mes.
  - En Cierre, «Sin firmar de antes: Cerrar ago 26 · Cerrar sept 26…». Elegido uno, las cuentas se comprueban con el extracto a fin de ese mes; «Lo que guarda la firma» enseña esos saldos y «sin saldo en el extracto» donde falta; al firmar se guardan esos (`pendingMonthCloseBalances` nunca usa los de hoy para un mes atrasado). El efectivo no tiene extracto y no se guarda para un mes atrasado.
  - Novedades, con su línea.
- **Pruebas:** `tests/cie01-cerrar-meses-atrasados.test.cjs` (3); e2e «CIE-01 · Cerrar un mes atrasado» a 1280 y 390 px (`@safari`), con el arranque en caliente: elige el más antiguo, comprueba el saldo de CaixaBank del extracto (distinto del de hoy) y «sin saldo» en Mediolanum, y vuelve al mes por defecto. Firmar necesita la nube y no se prueba en el navegador. Versiones: `canonical-month-close-balances.js`, `views/cierre.js` y `views/cierre-v2.js` a `20261126cie01` (dos listas de pruebas, ampliadas).
- **Validación:** `npm test` **7.033/7.033**; `npm run verify` en verde (el tipo JSDoc de `closeTarget` gana `pastMonths`); e2e + axe de Cierre en Chromium (el cierre nuevo, la guía, el mes anterior sin firmar, el ensayo de octubre y CIE-01) **47/47**; `test:mobile-overflow` **415 visitas sin nada cortado**.
- **Operativo (27/11):** #693 (CAT-14) fusionado a las 02:37 UTC con su CI en verde (squash `5cb9c75`). En Safari, 108 en verde y 1 *flaky*. Esta rama, con `main` dentro: en los choques manda `main` y encima va solo el commit propio de CIE-01, porque la rama arrastraba #692 y CAT-14 sin aplastar. El diff frente a `main` son los 11 ficheros de CIE-01. **Validación:** `npm test` **7.039/7.039**; `npm run verify` en verde; e2e + axe + perf-screens de Cierre, CIE-01, XGO-01 y R1 en Chromium **56/56**; `test:mobile-overflow` **415 visitas sin nada cortado**.
- **Lo que dijo el cronómetro de CAT-14** (CI de #693, cabeza `11ce1095`), en «plan óptimo · pregunta antes» a 390 px @safari: alta y Deuda › Ruta en 4,3 s, la pregunta en 1,3 s, la bola de nieve en 0,8 s y la recarga en 1,1 s. Después, **52,5 s colgada en «cambiada a la avalancha»**: el `check()` de la casilla `planOptimoOrden=avalancha` y su «Orden elegido: avalancha». Pasó al repetirla. La causa queda acotada a ese tramo; falta saber si es el `check()` de WebKit o el repintado de la app.
- **Tarea del hogar:** firmar agosto y septiembre desde Cierre cuando esté publicado, con sus extractos importados (si falta el de una cuenta, Cierre lo dice antes de firmar).

## Cierre de sesión — 26 de noviembre de 2026 (551): CAT-14, los oyentes de los campos de index.html se enganchan al cargar

- **El hogar** (26/11, noche): «continúa con lo que sigue si puedes». Siguiente de F0 (`docs/PROPUESTA_FINAL_NOVIEMBRE_2026.md`): **CAT-14**, buscar el patrón del fallo de DUO-D3 en toda la app.
- **Barrido:** 26 funciones `attach*(doc)` en 24 ficheros. Solo es un fallo cuando el oyente atiende un campo que **ya está en `index.html`** antes de pintar la pantalla y el pintado lo reescribe desde su estado: lo tecleado al entrar se pierde. Los que pintan sus propios controles, los formularios que se leen al enviar y «¿Me lo puedo permitir?» (sus campos viven en un diálogo que solo abre el propio oyente) no lo tienen.
- **Tres casos:** el plan óptimo (arreglado en #690), Préstamo para saldar (en #692) y **«Camino a deuda cero»**, arreglado aquí: su «Extra al mes» se perdía igual. Reproducido en Chromium escribiendo al entrar: sin el arreglo, la casilla vuelve a 0 y el cálculo no lo recoge; con él, 250 en la casilla y en el cálculo.
- **La guardia:** `tests/cat14-oyentes-desde-la-carga.test.cjs` recorre todos los `attach*(doc)` y falla si uno atiende (en `input` o `change`) un campo de `index.html` y no se engancha al cargar. Comprobado que detecta la regresión (quitando el arreglo de Camino se pone en rojo con el motivo) y que sigue mirando los tres casos.
- **Adaptada, sin relajar:** la prueba unitaria de DUO-D3 simulaba un documento con un solo oyente por tipo de evento; con Camino también escuchando `input` al cargar, ahora guarda y avisa a todos, como un navegador. Las mismas comprobaciones.
- **Validación:** `npm test` **7.030/7.030**; `npm run verify` en verde; e2e de Camino, plan óptimo y DUO-D3/D5 en Chromium **22/22**.
- **Versión de `camino-deuda-ui.js` a `20261127cat14`** (para que la caché no sirva el fichero sin el arreglo), añadida a la lista de versiones admitidas de UND-11/12. Tras traer `main` (#692): `npm test` **7.030/7.030** y `npm run verify` en verde.
- **Primer CI de #693 (cabeza adca0a18), rojo en Safari:** 1 fallo y 1 *flaky*, 106 en verde; todo lo demás en verde (e2e 393, axe 200, perf-screens 3). Falla «plan óptimo de saldo › pregunta antes de empezar por la más pequeña» a 390 px, sin tiempo a los 60 s en sus dos intentos; *flaky*, TRE-D3c «cada Ver…» a 390 px (sin tiempo a los 150 s, 8 s al repetir). **No es de este cambio:** la misma prueba del plan óptimo ya se quedó sin tiempo en el primer intento del CI de #692 (`main`), y pasó al repetirla en 15 s. Además, el oyente nuevo de Camino descarta cualquier campo que no sea el suyo. **Tampoco es lentitud:** en Chromium con la CPU a ×4 la prueba entera tarda unos 20 s. Y en las dos pruebas la captura del fallo está ya en el último paso, con todo comprobado: algo se cuelga en WebKit. Las trazas no se pueden bajar desde este entorno (el almacén de artefactos no está permitido). **Hecho:** el cronómetro por tramos del proyecto (`tests/helpers/cronometro-pasos.cjs`) en las dos pruebas. Si vuelve a pasar, el registro del CI dirá qué tramo se colgó. No cambia tiempos ni comprobaciones. `npm test` **7.030/7.030**; las 10 e2e de los dos grupos en Chromium, en verde.
- **Operativo:** #692 (comparar dos préstamos) fusionado el 26/11 a las 23:59 UTC con su CI en verde (squash `36855ae`). #691 (R1, primera parte) fusionado el 27/11 a las 01:25 UTC con su CI en verde (squash `337d7af`); traído a esta rama sin conflictos: `npm test` **7.036/7.036** y `npm run verify` en verde. Esta rama, `claude/cat14-oyentes-al-cargar`, con `main` dentro; su PR, en borrador, y fusión con su CI en verde.

## Cierre de sesión — 26 de noviembre de 2026 (550): Deuda › Préstamo · comparar dos ofertas (petición urgente del hogar); cerrar agosto, al backlog

- **El hogar** (26/11, tarde): «quiero priorizar por urgencia (he de tomar una decisión mañana) el poder estimar el impacto positivo o negativo de la solicitud de un crédito personal para afrontar las deudas actuales, pudiendo comparar dos ofertas». Y: «incorpora al backlog el cerrar el mes de agosto, que sigue abierto».
- **Lo que ya había** (comprobado antes de construir): Deuda › Préstamo para saldar (14/11) simula **una** oferta frente a seguir como hoy, con el motor de «Camino a deuda cero» (`canonical-loan-payoff-plan.js`). Faltaba comparar dos.
- **«Comparar con otra oferta»**, en esa pestaña: un desplegable con la segunda oferta (nombre, capital, plazo, TIN, apertura, amortización anticipada y **seguros o vinculaciones al mes**) y una tarjeta arriba del resultado. Motor nuevo y puro, `canonical-loan-offers-compare.js`: pasa las dos por **el mismo motor** con las mismas deudas y los mismos supuestos, y añade:
  - los **seguros o vinculaciones** (la TAE no los incluye): suben la cuota, lo que cuesta el préstamo y el **coste efectivo anual** (la TIR con el seguro dentro);
  - **el impacto de cada una frente a no pedir nada**, con su signo en palabras («Mejor», «Peor», «Igual»): euros de intereses, comisiones y seguros hasta la deuda cero, lo que sube o baja lo que se paga al mes en deudas y la fecha de deuda cero;
  - **quién gana cada criterio** (seis) y una recomendación por el coste total pagando solo las cuotas, con su porqué; si ninguna ahorra frente a no pedir nada, lo dice («lo que compran es una cuota más baja, no un ahorro»); si una no cancela ninguna deuda, no se recomienda; si deja una deuda **a medias** (la comisión de apertura recorta el dinero neto), lo dice con lo que bastaría pedir para cancelarla entera, y la cuota se compara acabada esa parte.
  - Lo que se escribe se recuerda en este navegador, como el resto de la pestaña; «Quitar la otra oferta» con deshacer. Es una simulación: no pide ni escribe nada (A11-4).
- **De paso, el patrón de DUO-D3 en esta pestaña:** sus oyentes se enganchaban en el primer pintado; ahora al cargar, y los manejadores cargan el estado si aún no lo hay (lo tecleado al entrar no se pierde; la e2e lo prueba escribiendo el nombre antes del pintado).
- **Lo que destaparon las pruebas:** una regla genérica `table { min-width: 1120px }` de `styles.css` sacaba las columnas de la tabla fuera de su caja (se anula como en `.account-balance-table`); el axe pidió la caja desplazable enfocable y con nombre, y una cabecera con contraste en oscuro.
- **Cerrar agosto, al backlog** (con F0 de la Propuesta final): hoy no se puede cerrar bien. Cierre solo deja elegir el mes en curso o el anterior (`closeTarget` de `canonical-month-close-balances.js`), y al firmar guarda **los saldos de hoy** como saldos de cierre. Para cerrar agosto (y septiembre, también sin firmar, H11) hace falta: elegir cualquier mes pasado sin firmar; tomar como saldo de cierre el último saldo del extracto de ese mes por cuenta (no el de hoy), y avisar si falta; firmar en orden (agosto antes que septiembre) sin reabrir octubre; y la carta y el backtest de ese mes. Tarea del hogar después: firmar agosto y septiembre.
- **Pruebas:** `tests/pre-comparar-ofertas.test.cjs` (8); e2e «Deuda › Préstamo · comparar dos ofertas» a 1280 y 390 px (`@safari`); axe de la tarjeta y el desplegable en claro y oscuro a 1280 y 390. Adaptadas, sin relajar: el cableado de la pestaña (el tercer argumento) y el recuento de ARQ-3 (136 → 137, con su consumidor real).
- **Validación:** `npm test` **7.028/7.028**; `npm run verify` en verde; e2e + axe de Préstamo, Contratos y DUO-D3 en Chromium **21/21**; `test:mobile-overflow` **415 visitas sin nada cortado**.
- **CI de #692, primer intento (cabeza 85997f3): rojo solo en XGO-01.** Lo plegado que se ve por defecto pasa de 126 a 127: «Comparar con otra oferta» es un plegado nuevo en `#deuda-prestamo` (de 3 a 4). Es lo buscado (la segunda oferta, plegada hasta que se pide) y lo plegado se registra sin techo: manifiesto regenerado con `ACTUALIZAR_SUPERFICIE=1`, que solo cambia esa línea; los titulares, sin cambios. El resto del CI, en verde hasta ese paso (e2e 392 pasadas).
- **TRE-D3c, partida en dos pruebas** (las formas y «Guardar como escenario»; cada «Ver…» a su sitio): el CI de #691 la vio agotar sus 150 s a 390 px en el WebKit del CI en los dos intentos **llegando al final** (la pantalla de Préstamo ya estaba pintada en el contexto del error); en el de #690 ya había salido *flaky*. Las mismas comprobaciones, ninguna menos, y el mismo límite de tiempo para cada parte; 4/4 en Chromium. Va en este PR para que no caiga igual, y #691 lo recibe al traer `main`.
- **Operativo:** #691 (R1, primera parte) tiene su primer CI en rojo: TRE-D3c a 390 px @safari (arriba) y FX-20 *flaky*; la sesión 013z8ecQD8zu (misma rama) propone portar su segunda parte de R1 sobre `views/marco-v2.js` cuando #691 se fusione. Este PR sale de `main` (c4add6e0) y no toca la cabecera.

## Cierre de sesión — 26 de noviembre de 2026 (549): #690 publicado; R1, primera parte (el punto de estado, «Guía» en la cabecera y sin la tira en Cierre, Contratos y Ofertas)

- **Operativo:** #690 (TRE-D5b; PROJECT_STATE 548). Su primer CI (cabeza 7612c765) salió **rojo en Safari**: DUO-D3 a 390 px, en sus dos intentos (TRE-D1 y TRE-D3c a 390 px, *flaky*). Causa y arreglo en la 548: los oyentes del plan óptimo se enganchaban en el primer pintado de Deuda › Plan y lo escrito antes se perdía; ahora se enganchan al cargar. El segundo CI, sobre 3bb8d24, **en verde, Safari incluido** (verify, 1 h 21 min). Fusionado con squash por el hogar a las 13:02: **main c4add6e0**. Su despliegue, el **1583**, en curso al abrir este PR; la disponibilidad se lanza cuando termine. Rama desde la cabeza de #690 (ya con `main` dentro, 21529c0) y R1 encima.
- **El commit de R1 de la sesión anterior (3c3243e1, worktree `local/r1-marco`) se perdió con su contenedor:** R1, primera parte, se ha rehecho desde la auditoría de diseño §4 (R1) y D-N49. Lección: lo que se valida en un worktree se sube a una rama de copia al momento.
- **R1, primera parte** (solo con el tema v2, en todas las pantallas; el clásico, como estaba): (1) **el punto de estado** (TRE-09): las tres píldoras (el dato, el guardado con su hora y la fuente) pasan a una hoja que abre un punto con una palabra en la cabecera: verde «Sincronizado», ámbar «Solo en este equipo», rojo «Revisar», con el tono del chip de siempre; Escape la cierra y devuelve el foco, y también tocar fuera o cambiar de pantalla. Los avisos que salen solo cuando hacen falta (sin conexión, escenario distinto de Base) siguen a la vista. (2) **«Guía» en la cabecera**: el recuadro «Estado · Guía de este flujo» deja de pintarse; lo que decía (para qué sirve, el estado con la fecha de análisis y el siguiente paso) se lee en la guía. En Hoy, Registrar y Movimientos, que no tenían recuadro y traen su botón, no sale. (3) **D-N49**: sin la tira de cinco cifras en Cierre, Deuda › Contratos y Deuda › Ofertas con su vista nueva (con «todo el detalle», sigue). El código nuevo va en `views/marco-v2.js` (`app.js` estaba en su techo de ARQ-4: dos llamadas). Novedades, con su línea.
- **Medido** (demo, Chromium): el título de Cierre, de 232 a **94 px** del borde a 1440; el de Plan, de 223 a **139 px** a 390. **No se cumple aún** el criterio de hecho de R1 (título a menos de 100 px en todas las pantallas a 1440 y 390): depende de la segunda parte, la cabecera de pantalla única.
- **Se aparta de la propuesta:** el punto lleva su palabra al lado (no solo el color, por WCAG 1.4.1) y vive en la franja superior, no junto al ojo de UND-17 (en el escritorio el ojo está en el menú). La versión de `app.js` se queda en `20261125dn40`.
- **Pruebas:** `tests/r1-marco-comun.test.cjs` (6); e2e «R1» a 1440 y 390 px (`@safari`) y en el clásico; axe de la cabecera con la hoja abierta y de la guía, en claro y oscuro, a 1440 y 390. **DEC-39** abre el punto antes de mirar el chip y comprueba que en el clásico la fuente se sigue pintando tras el aviso (`order: 1`). Las listas de versiones admitidas de once pruebas, ampliadas con `r1a`. Ninguna se relaja.
- **Validación** (sobre el árbol de R1 antes de juntarlo con el arreglo de #690): `npm test` **7.025/7.025**; `npm run verify` en verde; `test:mobile-overflow` **415 visitas sin nada cortado**; batería e2e + a11y + perf-screens en Chromium **593/595** (34,9 min). Los dos fallos, explicados y arreglados: (1) **XGO-01**: lo plegado que se ve por defecto baja de **126 a 105** (el recuadro era un plegado en 21 rutas), manifiesto regenerado con `ACTUALIZAR_SUPERFICIE=1`, titulares sin cambios; (2) la e2e de R1 a 390 px «tocaba fuera» en el título, que la hoja abierta tapa (como debe): ahora toca el antetítulo. Después, 9/9 (XGO-01, R1 y sus axe). El arreglo de #690, por su lado, 14/14 en las e2e de Deuda. **Juntos** (esta rama, R1 sobre `main` c4add6e0): `npm test` **7.026/7.026**, `verify` en verde y **60/60** en las e2e y axe de R1, XGO-01, DEC-39, DUO-D1/D3/D5 y TRE-D1 a TRE-D5 en Chromium (4,3 min).
- **Con `main` dentro (27/11, tras #692, comparar dos préstamos):** conflictos resueltos juntando las dos partes (Novedades, PROJECT_STATE y las e2e y axe de R1 y de Préstamo); el manifiesto de XGO-01 con R1 y la comparación a la vez (`#deuda-prestamo`, de 4 a 3: el recuadro sale y «Comparar con otra oferta» entra), confirmado por la propia e2e. `npm test` **7.034/7.034**; `npm run verify` en verde; e2e + axe de XGO-01, R1, Préstamo y TRE-D3c en Chromium **21/21**. `test:mobile-overflow` con `main` dentro: **415 visitas sin nada cortado**.
- **Siguiente:** R1, segunda parte (la cabecera de pantalla única: H1 corto con el control segmentado al lado; el título a menos de 100 px en todas) y R2 (D-N50). Pendiente del mensaje del hogar del 26/11: el análisis crítico con propuestas de mejora y el repaso del backlog no implementado. **Siguiente número de decisión libre: D-N51.**

## Cierre de sesión — 26 de noviembre de 2026 (548): #689 publicado; lo que no eran ofertas, a su sitio (TRE-D5b, D-N44)

- **Operativo:** el despliegue de #688 es el **1577**: **en verde** (00:13); «Published availability» **423** (lanzada a las 00:29, sobre 52558f0c) **en verde**. #689 (Ofertas, TRE-D5a; PROJECT_STATE 547): su primer CI (cabeza 248053bc) falló en la e2e de 195 px (la casilla de fecha de «Añadir una oferta»; causa y arreglo en la 547); el segundo, sobre 4b74965a, **en verde** (1 h 17 min). Listo y fusionado con squash y la cabeza comprobada a las 02:01: **main 8c83ab3b**. Su despliegue, el **1580**, **en verde** (03:28); «Published availability» **424** (lanzada a las 03:31) **en verde**. Rama desde main con `git merge -s ours`. Con esto, los cinco PR de Deuda de la auditoría de diseño están publicados.
- **El hogar** (26/11): «ok, adelante» a TRE-D5b.
- **TRE-D5b · D-N44:** se **mueven** (no se retiran ni se copian: las mismas tarjetas, con sus ids, manejadores y lo guardado) las tres piezas de Ofertas que no eran ofertas. (1) **La escalera del próximo euro, con «Dinero parado»**, a Deuda › Plan, debajo del plan óptimo, que ya llevaba a ella (su enlace a Ofertas pasa a un botón que baja hasta ella); con la vista nueva, un **cuarto acceso, «¿Dónde va el próximo euro?»**, abre su panel: la tarjeta se trae al panel y vuelve a su sitio al cerrarlo (como los controles de «Ajustar»). (2) **«Repartir la nómina»**, a Plan › Mes, bajo la tabla del mes, donde se confirma la nómina; su aviso «escríbela en la escalera, arriba» pasa a un botón que lleva a ella. (3) **La capacidad de endeudamiento**, a la cabecera de Contratos (la tarjeta de siempre, en el detalle) y, en la vista nueva, una línea bajo el resumen con el mismo cálculo que la alerta de Hoy (porcentaje, umbral, margen y avales). **«Ver adónde va el próximo euro»** de Plan › Mes ya no lleva a Ofertas: va a Deuda › Plan y abre la escalera en cuanto se pinta. Ofertas queda solo con ofertas (la bandeja y, en el detalle, las estrategias, la oferta de reunificación y los modos de liquidación). Novedades, con su línea.
- **Lo que destapó:** (a) la nómina dependía de la escalera **en la misma pantalla**: su rentabilidad esperada de invertir se escribe en la escalera y la nómina la lee de lo guardado; ahora están en pantallas distintas y la nota de la nómina lleva a la escalera en vez de decir «arriba». (b) En Plan › Mes nuevo la tarjeta de la nómina perdía el relleno (el texto pegado al borde): se le da el de las demás tarjetas de la pantalla.
- **Se aparta de la propuesta:** la escalera no va *dentro* de «¿Por qué este orden?» (esa sección no existe en la vista nueva), sino en su acceso. La línea de capacidad bajo el héroe de Plan «solo si pasa del umbral» (H-9/DUO-D10) no se ha hecho. La versión de `app.js` se queda en `20261125dn40` (la fijan unas veinte pruebas; los cuatro PR anteriores de Deuda tampoco la cambiaron); sí cambian las de los ficheros con comportamiento nuevo.
- **Pruebas:** `tests/tre-d5b-salen-de-ofertas.test.cjs` (5); e2e «TRE-D5b» a 1280 y 390 px (`@safari`); axe del panel en claro y oscuro a 1280 y 390; las e2e y axe de la escalera, la nómina y el dinero parado, en su pantalla nueva (la de la nómina frente a la política rellena la escalera en Deuda › Plan y la lee en Plan › Mes, sin recargar); las de cableado (D-12, WP-47, DUO-D4, C1, D-2), con el sitio nuevo y comprobando que ya no están en Ofertas (y la de C1 sigue exigiendo que no haya botón cuando no sobra nada). Ninguna se relaja.
- **Validación:** `npm test` **7.019/7.019**; lint, tipos y `test:privacy` en verde; `test:mobile-overflow` **415 visitas sin nada cortado**; batería e2e + a11y + perf-screens en Chromium **586/588** (33,6 min, un proceso), con los dos fallos explicados y arreglados abajo y comprobados después (XGO-01 en verde; DUO-D5/D2, **60/60** con dos procesos; las e2e de TRE-D5b, D-2 y Contratos, 11/11).
- **Los dos fallos de la batería:** (1) **XGO-01** (el inventario de titulares visibles): el traslado mueve titulares de Ofertas a Deuda › Plan, Plan › Mes y Contratos. `docs/gobierno/superficie.json` se regenera con su mecanismo (`ACTUALIZAR_SUPERFICIE=1`) y suma uno sobre el techo solo porque el inventario cuenta dos veces Plan › Mes (Plan abre en Mes): una **excepción** con fecha, cuánto, qué y por qué, como pide la regla; no se pliega nada para cuadrar. (2) **DUO-D5/D2 a 390 px, el fallo ocasional que llevaba días sin causa:** reproducido (1 de 20 con dos procesos) e instrumentado. **No era el registro de DUO-D2:** el «0» del capital de la tarjeta no llegaba a guardarse. La prueba escribía en Contratos mientras la pantalla aún decía «Actualizando cálculos» (`aria-busy`, entre ~90 y ~165 ms tras entrar): en ese intervalo la casilla perdía el foco (con la tabla visible y sin que nadie llamara a `blur()` ni a `focus()`), el «0» se tecleaba en el título y se perdía. Arreglo en la prueba: entrar y esperar a que la pantalla termine (`aria-busy` fuera, lo mismo que anuncia «… lista») antes de escribir; **60/60** después (antes, un 5-10 % de fallos). No se relaja nada: se sincroniza con la señal de la propia app. **Queda sin explicar** qué quita el foco durante el cálculo; para una persona (que no escribe a los 100 ms de entrar) no se ha visto, y no se toca la app sin entenderlo (dos arreglos probados en la app no lo resolvían y se retiraron).
- **CI de #690, primer intento (cabeza 7612c765): rojo en Safari** (todo lo demás en verde: verify, Lighthouse, `test:mobile-overflow`, e2e 389/389, axe 196/196, perf-screens y load-budget). **DUO-D3 a 390 px @safari falló en sus dos intentos**: escribía 300 en «Al mes de más» y el plan seguía con la cifra de partida («entre 270 € y 2.670 €»). TRE-D1 y TRE-D3c a 390 px, *flaky* (tiempo agotado al primer intento, en verde al segundo). **Causa (un fallo de la app, no de la prueba):** los oyentes del plan óptimo (`input`, `change`, `click` en `camino-deuda-ui.js`) solo se enganchaban en `renderPlanOptimo`, la primera vez que se pinta Deuda › Plan; lo que se escribía antes de ese primer pintado (al entrar desde otra pantalla en un teléfono lento) se perdía. La prueba entra desde Contratos y Safari es más lento que Chromium; TRE-D5b añadió trabajo al pintado de Deuda › Plan (la escalera). **Reproducido en Chromium** escribiendo justo al entrar: sin oyentes, el campo acababa en 440 y el plan sin el importe. **Arreglo:** los oyentes se enganchan al cargar el script (una sola vez; el pintado ya no los vuelve a poner); reproducido otra vez, el plan dice «300 € al mes de más». Prueba nueva en `tests/duod3-coste-real-amortizar.test.cjs`; versión de `camino-deuda-ui.js` a `20261126tred5d`. Después: `npm test` **7.020/7.020**, `verify` en verde y las e2e de Deuda en Chromium (DUO-D1, DUO-D3, DUO-D5/D2, TRE-D1, TRE-D2, TRE-D3c, TRE-D5b a 1280 y 390) **14/14**. WebKit no se puede instalar en este entorno: Safari lo dice el CI.
- **DUO-D5/D2** (pendiente de la 547): **causa encontrada** (escribir mientras la pantalla calcula; arriba) y arreglada en la prueba. Queda abierto, menor, qué quita el foco durante el cálculo.
- **Siguiente:** R1 y R2 (D-N50: 5 destinos y barra inferior). **Siguiente número de decisión libre: D-N51.** Pendientes del hogar: D-N41, D-N43, D-N45 a D-N47, DUO-05 rehecha, DUO-02 y UND-21.

## Cierre de sesión — 25 de noviembre de 2026 (547): #688 publicado; Deuda › Ofertas como bandeja con el veredicto de cada oferta (TRE-D5a)

- **Operativo:** el «Verify and deploy Pages» de #687 es el **1574**: **en verde** (20:03). «Published availability» **422** (la programada de las 21:38, sobre 203c8582) **en verde**. #688 (Contratos + TRE-23, el arreglo de Cierre y el de 195 px; PROJECT_STATE 546): CI en verde sobre su cabeza c24a0642 (verify, 1 h 13 min, con `test:mobile-overflow` en verde), listo y fusionado con squash y la cabeza comprobada a las 22:55: **main 52558f0c**. Su despliegue, el **1577**, en curso al abrir este PR; la disponibilidad se lanza cuando termine. Rama desde main con `git merge -s ours`; Ofertas, traída del worktree local en que se hizo y se validó mientras corría el CI (el árbol es idéntico al validado).
- **El hogar** (25/11): «sí, sigue con Ofertas después de Contratos».
- **TRE-D5a · Deuda › Ofertas nuevo** (auditoría de diseño §5.2, PR 5; propuesta §2.5b; D-N44; referencia `DeudaTREOfertasDesktop`): una línea con lo abierto; **una tarjeta por oferta** con sus condiciones, cuándo vence y **el veredicto frente a vuestro plan** («Os compensa: X € menos» / «No os compensa: X € más» / «Casi igual»), calculado con **el mismo motor y la misma salida al mes** que el plan óptimo; «La letra pequeña» de cada tipo; acciones según lo que el plan sabe representar (una quita entra en el plan y se saca con deshacer; una reunificación se guarda como escenario, el de siempre; un traspaso aceptado se apunta en la ficha del contrato); **«Añadir una oferta»** con el veredicto en vivo; **«Qué podéis pedir»** desde los contratos, con «Preparar la llamada» (kit de UND-13); plegados, el simulador, la calculadora de préstamo y el historial. Motor puro nuevo, `canonical-debt-offers.js`. **Sin migrar nada:** las quitas se leen de las de «Ajustar el plan» y la reunificación de siempre de la suya; solo los tipos nuevos se guardan en `deuda-ofertas` (en la copia). Lo de siempre, tras «Ver todo el detalle» (`deuda-ofertas-v2-modo`).
- **Lo que destapó, y se dice en pantalla:** (1) una quita sin pago inicial obliga a juntar el importe con lo de cada mes mientras la deuda sigue generando intereses, y a menudo la deuda baja antes de llegar al importe: **no compensa**; pagada de golpe con la caja, con la misma salida, sí. La tarjeta da las dos respuestas y dice si la caja llega sin bajar del suelo. (2) Un traspaso que el plan salda antes de que acabe el 0 % no depende de la TAE de después; se dice, para que no parezca que ese campo no hace nada.
- **Se aparta de la propuesta:** «Avisadme 5 días antes» queda para los recordatorios de WP-32. Sacar de Ofertas lo que no son ofertas (D-N44: la escalera del próximo euro, «Dinero parado», «Repartir la nómina», la capacidad) va en **TRE-D5b**, su propio PR; mientras, todo sigue tras «Ver todo el detalle».
- **Pruebas:** `tests/tre-d5-ofertas-motor.test.cjs` (5) y `tests/tre-d5-ofertas.test.cjs` (5); e2e «TRE-D5a» a 1440 y 390 px (`@safari`), con la bandeja y «Añadir una oferta» a 195 px con el texto ensanchado a propósito; axe de la bandeja y del diálogo en claro y oscuro; **DUO-01 con «Deuda › Añadir una oferta» y sus 9 efectos**; ARQ-3 a 136 ficheros `canonical-*` (el nuevo, con consumidor); arq6 con la clave nueva en la copia. Versiones `?v=`.
- **Validación** (sobre el mismo árbol de este PR): `npm test` **7.014/7.014**; lint y tipos en verde; `test:mobile-overflow` **415 visitas sin nada cortado**; batería e2e + a11y + perf-screens en Chromium **581/582**. Al juntar el CSS de Ofertas con el arreglo de 195 px de #688 se perdió una llave de cierre; la cazaron las unitarias (redis-b5, xda02) y se arregló antes de la batería.
- **El primer CI de #689 (cabeza 248053bc) falló en una e2e:** la nueva de 195 px con el texto ensanchado vio salirse «Vence el» y su casilla en «Añadir una oferta». **Causa:** la casilla de fecha tiene un ancho mínimo propio que depende de la fuente (con las del CI, más que la columna), y la rejilla interna de cada campo (`.dcv2-campo`, la misma de la ficha de Contratos) crecía hasta él en vez de encogerse; el ensanchado de la prueba no llegaba a las casillas (`letter-spacing` no se hereda en ellas), así que en local no se veía. **Arreglo:** la rejilla del campo es `minmax(0, 1fr)` y las casillas y desplegables pueden encogerse (`min-width: 0`). **La prueba se endurece, no se relaja:** el ensanchado llega también a casillas y desplegables, y la de Contratos mira además la ficha a 195 px. Con el código de antes falla en local exactamente igual que en el CI («SPAN.», «INPUT.»); con el arreglo pasa, y con el ensanchado a 1,5 px tampoco se sale nada. Después: `npm test` **7.014/7.014**, lint y tipos en verde, `test:mobile-overflow` **415 visitas sin nada cortado**; batería e2e + a11y + perf-screens en Chromium **582/582** (30,7 min, un proceso, sin un fallo; también DUO-D5/D2, que sigue anotado abajo porque su causa no está encontrada).
- **Pendiente de investigar, sin causa raíz:** el único fallo de la batería, «DUO-D5 y DUO-D2 · Cada 50 € más y el cierre de una deuda saldada» a 390 px (no aparece el aviso de «Cerrar las deudas saldadas» tras poner a cero el capital de la tarjeta). Lo he visto **dos veces, siempre en baterías largas de dos procesos sobre los worktrees**; no falló en las de un proceso, el CI no lo ha visto nunca y pasa **24 de 24** repetido (aislado y con cuatro procesos). Hipótesis más probable, sin confirmar: el primer registro de DUO-D2 llega tarde, y esa función da por «ya saldada al empezar» —y no celebra— cualquier deuda que vea saldada en su primera pasada. No se relaja la prueba; queda para una sesión con la causa encontrada.
- **Siguiente número de decisión libre: D-N51.** Pendientes del hogar: D-N41, D-N43, D-N45 a D-N47, DUO-05 rehecha, DUO-02 y UND-21; y si TRE-D5b (sacar lo de D-N44) va como PR aparte, como propongo.

## Cierre de sesión — 25 de noviembre de 2026 (546): #687 publicado; Deuda › Contratos en tarjetas con su ficha (TRE-D4 + TRE-23) y un arreglo de Cierre

- **Operativo:** el «Verify and deploy Pages» de #686 es el **1572**: **en verde** (18:37). #687 (TRE-D3c, PROJECT_STATE 545): CI en verde sobre su cabeza 2b547ea6 (1 h 11 min), listo y fusionado con squash y la cabeza comprobada a las 18:52: **main 203c8582**. «Published availability» **421** **en verde** (lanzada a las 19:18; comprobado antes que nadie la había lanzado desde la 420; mira lo publicado, que a esa hora era el 1572, porque el 1574 de #687 seguía en curso). Rama desde main con `git merge -s ours`; Contratos y el arreglo de Cierre, traídos del worktree local en que se hicieron mientras corría el CI.
- **El hogar** (25/11): «sigue con el PR 4 de Contratos cuando publiques TRE-D3c»; «sí, sigue con Ofertas después de Contratos».
- **TRE-D4 + TRE-23 · Deuda › Contratos nuevo** (auditoría de diseño §5.2, PR 4; propuesta §2.5; referencia `DeudaTREContratos`): una línea con lo vivo; **«Faltan N datos que mueven las cifras»**, solo lo que se puede escribir aquí y mueve algo (la TAE y la cuota, sin las que la deuda no entra en el plan; el capital inicial, para el % pagado), con a quién afecta y su porqué, y **«Completar ahora · 1 de N»**; **una tarjeta por contrato** en el orden del plan (lo que debe, TAE, cuota, % pagado con su barra, «con el plan, fuera en …», insignias, «Editar» y el kit de UND-13); **«Herramientas de contratos (11)»** plegado, todas a dos toques, incluidas las tres de D-N41, que no se retiran; y **la ficha** (diez campos en cuatro grupos, **vista previa en vivo** —el % pagado, en cuántos meses acaba solo con su cuota, los plazos del contrato al lado (si no cuadran, se ve), la TAE tras la deducción y el estado—, validación en su campo y **«Guardar» con deshacer**, por `handleDeudaContratosFieldChange`, la misma función que la tabla). **TRE-23:** `views/componentes-v2.js` (tarjeta de lista, banda con acción, plegado con contador y marco de panel), para Ofertas y R1. Lo de siempre, tras «Ver todo el detalle» (`deuda-contratos-v2-modo`; el `beforeEach` común lo pone en «anterior», que también necesita el arranque en caliente). 0 desbordamiento a 320 px.
- **Lo que destapó:** la insignia de siempre «Faltan N datos» cuenta campos de calidad que la pantalla no deja escribir (titular, procedencia, vencimiento): la banda nueva no los cuenta. Y la ficha no precarga el capital inicial cuando es igual a lo pendiente (es justo el dato que falta).
- **Arreglo de Cierre (fuera de Deuda, un fallo real):** el cierre de siempre y el nuevo pintan los dos `#cierreSignButton` y `#cierreFirmaFalta`; al tocar «Firmar» con algo pendiente, el aviso «Para firmar falta…» podía escribirse en el del cierre de siempre (oculto) y el hogar no veía nada, según el orden de pintado. Ahora sale junto al botón pulsado. Era el fallo de la e2e «Rediseño C3 · Cierre nuevo» a 390 px que salía de vez en cuando en las baterías (543 y la de Ofertas). Prueba nueva (`tests/cierre-firma-boton-pulsado.test.cjs`, que falla con el código de antes) y la e2e de Cierre 18/18 con cuatro procesos a la vez.
- **Pruebas:** `tests/tre-d4-contratos.test.cjs` (6), e2e «TRE-D4» a 1280 y 390 px (`@safari`) y a 320, axe de la vista y la ficha en claro y oscuro, **DUO-01 con «Deuda › Ficha de contrato» y sus 10 efectos** (el helper sabe elegir en un `<select>`); arq6 (la clave de modo, con nombre propio de constante: el escáner resuelve las claves por el nombre y la de Plan ya se llamaba `MODO_KEY`). Versiones `?v=`.
- **Validación:** `npm test` **7.004/7.004**; lint, tipos y `test:privacy` en verde. Batería e2e + a11y + perf-screens en Chromium sobre el contenido de Contratos (compilación aparte, puerto 4191): **574/575**; el único fallo (DUO-D5 y DUO-D2 a 390 px, el cierre de una deuda saldada) no se reproduce en 14 repeticiones (aislado y con cuatro procesos), y su recorrido usa la tabla de siempre en modo «anterior», donde la vista nueva solo pinta el aviso de «Volver». La batería de Contratos + Ofertas: **580/581**, con el fallo de Cierre ya explicado y arreglado aquí.
- **El primer CI de #688 (cabeza 1e1ecf41) falló en `test:mobile-overflow`:** a 195 px (DEC-38: un móvil de 390 px con el zoom al 200 %), con las fuentes del CI, la cabecera, la banda y la lista de Contratos llegaban a 212 px. En local cabía por poco, y ese paso no estaba en mi batería local (es un script aparte, no Playwright): fallo mío. **Arreglo:** la rejilla de Contratos y de Ofertas no crece por su contenido (`minmax(0, 1fr)`) y los botones y las entradas del plegado parten línea; comprobado con el texto ensanchado a propósito (nada fuera) y la e2e de TRE-D4 lo prueba así a 195 px. `test:mobile-overflow` pasa a la validación local de cada PR. Después del arreglo: `npm test` **7.004/7.004**, `test:mobile-overflow` 415 visitas sin nada cortado y la batería **575/575** (32,9 min, sin un fallo).
- **En local, sin subir:** Ofertas (TRE-D5a), validada (7.014/7.014, e2e, axe y DUO-01); va en su PR después de este.
- **Siguiente número de decisión libre: D-N51.** Pendientes del hogar: D-N41, D-N43, D-N45 a D-N47, DUO-05 rehecha, DUO-02 y UND-21; y si Ofertas va en uno o en dos PR (5a la bandeja, 5b sacar lo de D-N44).

## Cierre de sesión — 25 de noviembre de 2026 (545): #685 y #686 publicados; Deuda › «Comparar con otras formas» (TRE-D3c) y un arreglo de TRE-D1

- **Operativo:** el «Verify and deploy Pages» de #685 es el **1570**: **en verde** (desplegado a las 16:05). «Published availability» **420** sobre 76310f61 **en verde** (comprobado antes que nadie la había lanzado; el primer intento dio un 502 de GitHub y no llegó a lanzarse). #686 (TRE-D2, PROJECT_STATE 544): CI en verde sobre su cabeza 136662d5 (1 h 30 min; Safari el último), listo y fusionado con squash y la cabeza comprobada a las 17:18: **main 9ee2f25f**. Su despliegue, el **1572**, en curso al abrir este PR. Rama desde main con `git merge -s ours`.
- **El hogar** (25/11): «sigue con TRE-D3c cuando publiques TRE-D2»; «continúa mientras la batería de pruebas sigue»; «sigue con el PR 4 de Contratos cuando publiques TRE-D3c»; «sí, sigue con Ofertas después de Contratos».
- **TRE-D3c · «Comparar con otras formas»** (auditoría de diseño §5.2, PR 3; propuesta §2.4): el acceso de la vista nueva abre un panel con una fila por forma de saldar, con el mismo formato (cuándo acabáis, la cifra con lo que mide, cómo deja la caja y sus «Ver…» a lo de siempre): el plan con lo elegido, el otro orden si no coinciden («Usar este orden»), pagar de golpe con la caja la más cara o la más pequeña primero («Ver la ruta» con su pestaña y «Guardar como escenario», el de siempre), juntarlas en un préstamo (con oferta, sus intereses y su cuota; sin ella, «Probar un préstamo») y solo las cuotas («Ver el camino»). Comparar no cambia nada. **Se aparta de la propuesta:** «según los plazos firmados» y «no tocar nada» son el mismo cálculo y van en la fila de solo las cuotas (con nota si no cuadran con capital, cuota y TAE); las rutas de la caja no tienen intereses comparables y su cifra dice lo que se paga de golpe.
- **Lo que destapó, y se dice en pantalla:** (1) la ruta de la caja comprueba la **reserva operativa** (o, sin ella, solo que la caja no quede en negativo), no la **reserva protegida** del plan: con los contratos ficticios dejaría la caja en 2.850 € frente a 7.230 €; cada fila dice qué reserva mira y avisa si baja de la protegida; (2) su motor dice «sin deuda pendiente» cuando lo salda todo (el estado final, no una fecha: el fallo de TRE-D0); la fila da el mes del último pago.
- **Arreglo de TRE-D1 (publicado en #685):** «Ver todo el detalle» y luego «Volver a la vista nueva», sin recargar, se quedaba en el aviso (la vista no olvidaba su último pintado). La e2e de TRE-D1 recargaba entre medias y no lo veía; ahora prueba el caso sin recargar.
- **Pruebas:** `tests/tre-d3c-comparar.test.cjs` (4), una más en `redis-tre-d1` (el arreglo), e2e «TRE-D3c» a 1280 y 390 px (`@safari`) con cada «Ver…» a su sitio en un toque, axe en claro y oscuro a 1280 y 390, DUO-01 con la pantalla registrada (solo botones de ir: sin excepciones). Versiones `?v=`.
- **Validación:** `npm test` **6.997/6.997**; lint, tipos y `test:privacy` en verde; batería e2e + a11y + perf-screens en Chromium **568/568** (31,7 min), corrida mientras se publicaba TRE-D2 contra una compilación aparte (`BUILD_PUBLIC_SITE_DEST`, puerto 4190) con el mismo contenido que este PR.
- **En local, sin subir:** el PR 4 (TRE-D4 + TRE-23, Contratos en tarjetas con su ficha y los componentes comunes; batería 574/575, el fallo único no se reproduce en 14 repeticiones) y el comienzo de Ofertas (el motor del veredicto). Van en sus PR, en este orden.
- **Siguiente número de decisión libre: D-N51.** Pendientes del hogar: D-N41, D-N43, D-N45 a D-N47, DUO-05 rehecha, DUO-02 y UND-21; y si Ofertas va en uno o en dos PR (5a la bandeja, 5b sacar lo de D-N44).

## Cierre de sesión — 25 de noviembre de 2026 (544): #685 publicado; Deuda › «Ajustar el plan» en panel (TRE-D2)

- **Operativo:** el CI de #685 (Deuda: una sola fecha, Plan nuevo y colchón primero; PROJECT_STATE 543) terminó en verde sobre su cabeza 39e9b9a0 (verify, 1 h 11 min). Pasó a listo y se fusionó con squash y la cabeza comprobada a las 14:52: **main 76310f61**. Su «Verify and deploy Pages» es el **1570**: en curso al abrir el PR de TRE-D2 (verify, mobile-overflow y e2e en verde); su resultado y la disponibilidad, en la entrada siguiente. La rama siguió desde main con `git merge -s ours`.
- **TRE-D2 · «Ajustar el plan»** (auditoría de diseño §5.2, PR 2 de los cinco de Deuda; propuesta de la decimotercera §2.3): el acceso de la vista nueva abre un panel (derecho de 440 px en el escritorio, con el héroe a la vista a la izquierda; hoja inferior en el móvil; el patrón de Clasificar) con **los controles del plan óptimo de siempre**, prestados mientras está abierto (los mismos nodos, ids, manejadores y lo guardado; al cerrar vuelven a su sitio y en su orden), agrupados en Cuánto al mes (con − 50 € / + 50 €; el importe solo con «fijo»: el único control de «al mes» de la vista), En qué orden (con los dos resultados o que coinciden), Colchón primero y Lo que cambia el coste (con contador). Arriba, fija, la **vista previa** con la fecha y el ahorro *con estos ajustes* (y la del plan guardado si es otra) y «Este es nuestro plan» / «Guardar estos ajustes como nuestro plan» (el de DUO-D1, con deshacer). Pie: «Restablecer lo recomendado» (no toca quitas ni comisiones: son datos de los contratos) y «Listo». Medido en el medidor («deuda-ajustar») y en Funciones en prueba.
- **Arreglo de TRE-D1 que salió al mirar las capturas:** el acceso resumía «0 € al mes» con «un importe fijo» recién elegido (leía una variable que es null hasta escribir un importe); ahora, el importe que usa el plan. Fijado en la e2e.
- **Se aparta de la propuesta §2.3** (dicho en ESTADO §2): sin deslizador con marcas +50 a +200 (la tabla de DUO-D5 sigue en el detalle) ni tarjetas por orden (una frase con los dos resultados); el tipo variable es un resultado del plan, no un control.
- **Pruebas:** `tests/tre-d2-ajustar-plan.test.cjs` (6); e2e «TRE-D2» a 1280 y a 390 px (`@safari`): los controles dentro y uno solo de cada, hoja o panel según el ancho sin desbordar, los pasos de 50 €, la vista previa y el héroe que se mueven juntos, restablecer, Escape con el foco de vuelta y los controles en su orden en la tarjeta de siempre, guardar y sustituir; axe del panel en claro y oscuro a 1280 y 390; **DUO-01 con la pantalla «Deuda › Ajustar el plan» y 12 efectos que miran lo que ve el hogar en el panel (nunca el resultado oculto), sin excepciones nuevas**. La e2e de TRE-D1 entraba en el detalle por «Ajustar el plan»; ahora entra por «Ver todo el detalle» (mismo recorrido; lo de «Ajustar» lo prueba la de TRE-D2). Versiones `?v=` de los ficheros tocados (y las listas de las pruebas que las fijan).
- **Validación:** `npm test` **6.992/6.992**; lint, tipos, `test:privacy`, accesibilidad estructural, rendimiento y humo en verde; batería e2e + a11y + perf-screens en Chromium **562/562** (33,3 min), sin repeticiones.
- **Siguiente:** TRE-D3c «Comparar con otras formas» (PR 3 de Deuda). **Siguiente número de decisión libre: D-N51.** Pendientes del hogar: D-N41 (afecta al PR 4), D-N43, D-N45 a D-N47, DUO-05 rehecha, DUO-02 y UND-21.

## Cierre de sesión — 25 de noviembre de 2026 (543): una sola fecha de libre de deuda (D-N40), Deuda › Plan nuevo (TRE-D1) y colchón primero (D-N42); TRE-07, TRE-08 en parte y TRE-10; segunda pasada de la decimotercera y auditoría de diseño

- **Operativo:** #684 (decimotercera auditoría y maqueta de Deuda, PROJECT_STATE 542) lo fusionó la otra conversación a las 10:35 con la cabeza comprobada (8051cf85; CI de su PR en verde): **main 3a6e3c13**. Su «Verify and deploy Pages» es el **1568**: **en verde** (e2e, accesibilidad, rendimiento, presupuesto de carga y Safari; desplegado a las 11:51). «Published availability» **418** (lanzada a mano, sobre 3a6e3c13) **en verde**; se comprobó antes que nadie la había lanzado sobre ese despliegue.
- **El hogar** (25/11): «sí a D-N40, empieza por TRE-D0 y TRE-07»; después, «sí a D-N42 y D-N44, sigue con TRE-08 y TRE-10». Luego «sí a D-N49 y D-N50, sigue con TRE-D1» y «A, rehaz el historial y sigue con TRE-D3». D-N44 (lo que sale de Ofertas) queda decidida y sin construir (con la bandeja de Ofertas, PR 5 del plan de Deuda).
- **Segunda pasada de la decimotercera** (`docs/PROPUESTA_DECIMOTERCERA_AUDITORIA_2026-11-25.md` §7, misma propuesta y siglas): medida con el arranque en caliente en 18 rutas y luego en las 53 del menú. Hallazgos: el menú del escritorio estiraba cada pantalla (~2.000 px de vacío); en el iPhone la cifra de Hoy cae fuera de la primera pantalla la primera semana de cada dispositivo; una quinta fecha de «libre de deuda» en la tira; texto de ingeniero; Ajustes en el escritorio, 25.645 px y 145 campos. Funciones nuevas TRE-12 a TRE-23 (Plan 2027 desde lo real de 2026, reglas de clasificación en una hoja, dividir un movimiento, recibos que suben, componentes comunes…) y el repaso de lo que queda sin hacer del backlog (con descartes razonados). Decisiones nuevas D-N45 a D-N48.
- **D-N40 · TRE-D0 (P0):** una sola fecha de «libres de deuda» en toda la app: la del plan guardado («Este es nuestro plan», DUO-D1) o, sin él, la del plan óptimo con lo elegido (`deudaFechaUnica`, `camino-deuda-ui.js`); si el plan no se puede calcular, la de los plazos firmados, nombrada. La leen la tira («según el plan óptimo» / «según vuestro plan»), Hoy, el titular de Deuda › Plan (con su fuente) y el héroe del plan, y se repintan al mover un control o guardar el plan. **Dos fallos de corrección arreglados:** (1) el titular salía de la ruta de «Orden de ataque» *ejecutada* («Sin deuda pendiente» con deuda viva); esa ruta se dice ahora en condicional, también en Comparar («Si la aplicáis, libres en…»); (2) **un contrato sin plazo declarado contaba como saldado este mes** (`escenarioMotorContractPayoffMonth`): de ahí la «nov 2026» de la tira y de Hoy con 7.500 € ficticios vivos; ahora el plazo sale de capital, cuota y TAE. La caché de la fecha incluye la previsión, la capacidad y el suelo (sin ellos, Hoy se quedaba con la fecha de antes de tener previsión: oct frente a sept en la medida). Años con cuatro cifras en el titular y en Comparar. El calendario de amortización y «Cómo se apaga la deuda» siguen siendo de la ruta de la pestaña activa, en condicional (pasarlos al motor del plan es TRE-D1).
- **TRE-07:** e2e que recorre las 53 rutas del menú con el arranque en caliente y exige que, con deuda viva, nada diga «Sin deuda pendiente», que tira, Hoy, titular y héroe den el mismo mes y que cualquier otra fecha de «libre(s)» diga con qué se compara; más Hoy, Deuda y Comparar a 390 px (`@safari`) y el caso del plan guardado.
- **TRE-08, en parte:** «Herramientas avanzadas» se cierra al volver a una pantalla principal si se abrió sola (si la abre el hogar, se queda), y no se abre en las pantallas con entrada principal fuera de él. Vacío bajo Hoy a 1280 px: de ~2.100 a ~150 px; bajo Deuda › Plan y Ajustes, ninguno. **No se ha hecho el desplazamiento propio del menú:** contradice la regla del 1/8/2026 (E7, «escritorio usa el scroll único de página»); se consulta como **D-N48**. Corrección de la propia auditoría: «Cuadro de mandos» no estaba repetido, son dos pantallas con el mismo nombre (se ve con D-N45).
- **TRE-10:** sin códigos internos, fechas ISO ni decimales con punto en pantalla, y una e2e que lo comprueba en las 53 rutas. La primera pasada (18 rutas) vio 9 fugas; la prueba encontró 13 más («(E15)», «(E16)», «(E12b)», «(R-11)» y fechas ISO en el Centro de alertas, el Asesor ejecutivo, la simulación de vida nueva y el widget). Corregidas todas.
- **Auditoría de diseño** (el hogar subió el PDF de diseño: «audita la app también a nivel de diseño… Hazme una propuesta. Luego prioriza la finalización del rediseño de la pantalla de deudas»): `docs/rediseno/AUDITORIA_DISENO_2026-11-25.md`, con hojas comparativas diseño frente a app en `docs/rediseno/auditoria-2026-11-25/`. El PDF es el mismo diseño de `referencias/`; 9 de 16 pantallas hechas; la diferencia transversal es el marco (≈250 px de cromo antes del título y otra cabecera de pantalla) y la navegación de 5 destinos. Deuda en cinco PR (TRE-D1 Plan nuevo, TRE-D2 Ajustar, TRE-D3c Comparar, TRE-23 + TRE-D4 Contratos, Ofertas). D-N49 (tira de cinco cifras fuera donde hay cifra protagonista) y D-N50 (5 destinos y barra inferior, después de Deuda): **«sí» del hogar el mismo día**; con D-N50, D-N48 deja de hacer falta. Corrección propia: `#prevision` es la «Previsión mensual» antigua, no Plan › Previsión.
- **TRE-D1 · Deuda › Plan nuevo** («sí a D-N49 y D-N50, sigue con TRE-D1»): `views/deuda-plan-v2.js` sobre los motores de siempre, con la fecha única arriba, «Este mes» con «Ya lo he pagado» / «Este mes no puedo» (las respuestas del seguimiento de DUO-D1), «Cómo vais», el orden por contrato con lo adelantado rayado y tres accesos; lo de siempre detrás de «Ver todo el detalle» (se recuerda y se deshace). Sin la tira de cinco cifras en esta pantalla (D-N49). 1.037 px a 1440 y 1.474 a 390 (antes 3.863 y 6.304). Las pruebas de lo de siempre entran en «todo el detalle» con un `beforeEach` común (`tests/helpers/deuda-plan-nueva.cjs`, el mismo mecanismo que `cierre-v2-modo`); la vista nueva tiene sus e2e, su axe y su sitio en DUO-01. Fuera todavía: barra de «% pagado» (falta el capital inicial: TRE-D6) y «Mejor día» (TRE-D4).
- **Privacidad (fallo mío, corregido):** la auditoría de diseño llevó en su primer commit (`e823186b`, en la rama remota, sin PR) los nombres de los miembros del hogar que salen en el PDF; la prueba de privacidad lo cazó. Corregido en el commit siguiente (texto y hojas comparativas). Con el permiso del hogar («A, rehaz el historial»), la rama se rehízo sin ese commit (el texto y las hojas ya corregidos, en uno) y se subió con `--force-with-lease`: ninguna rama remota lo contiene.
- **TRE-D3 · D-N42, colchón primero:** `colchonPrimero` en el motor del plan (`canonical-debt-optimal-plan.js`): si la liquidez prevista está bajo la reserva protegida, lo de más se queda en el colchón hasta llegar a ella; con alguna deuda por encima del umbral de TAE (15 % de entrada, editable), a medias con esa deuda; después, lo de siempre. Solo rebaja el extra del plan de partida, así que nunca baja del suelo. Activo de entrada, con su casilla y su umbral en el plan óptimo (en la copia: `plan-optimo-colchon`) y una nota que dice qué hace o por qué no cambia nada (sin reserva, sin previsión, por encima de la reserva o apagado). La fecha única lo incluye; la vista nueva lo dice en la respuesta («Primero, el colchón: os faltan…») y en «Este mes» (lo que se queda en la cuenta). Con el arranque en caliente la liquidez está por encima de la reserva: el caso «bajo la reserva» lo prueban las unitarias (5) y la prueba de efecto lo registra con su explicación.
- **Pruebas que cambian, todas por decisión del hogar y sin relajar nada:** DEC-29 (fijaba el titular a la ruta ejecutada: ahora exige que nunca salga de ahí), el localizador de la etiqueta con el año entero (un solo sitio de construcción), el aviso del calendario sin «(E15)», las de Deuda › Plan de siempre que entran en «todo el detalle» (`beforeEach` común), DUO-01 con la pantalla nueva y los dos controles de colchón primero, la copia (`deuda-plan-v2-modo` excluida como preferencia del dispositivo; `plan-optimo-colchon` en la copia), y las versiones `?v=` de los ficheros tocados.
- **Validación:** `npm test` **6.986/6.986**; lint y tipos en verde; batería e2e + a11y + perf-screens en Chromium **555/556** (32,2 min): el único fallo, Cierre a 390 px («el 4/11 con octubre sin firmar…», que esta rama no toca), pasa **6/6** repetido aislado (intermitente). Batería anterior, antes de TRE-D1: 550/552 con dos intermitentes que también pasaron aisladas (la máquina compartía CPU con capturas).
- **Siguiente número de decisión libre: D-N51.** Pendientes del hogar: D-N41, D-N43, D-N45 a D-N47, DUO-05 rehecha, DUO-02 y UND-21.

## Cierre de sesión — 25 de noviembre de 2026 (542): decimotercera auditoría, Deuda con una sola verdad

- **Operativo:** el despliegue de main b7cba35d (solo PROJECT_STATE 540) es el **1562, en rojo**; lo arregló otra conversación en #683 (Safari al abrir Registrar › Importar; entrada **541**), ya en main (b25e43c8). El sitio sigue con el contenido del 1560 (verde). «Published availability» **415** (programada, sobre b7cba35d) **en verde**. No se lanza otra ni se duplica el arreglo; esta entrada se numera 542 por eso y no se fusiona antes que #683.
- **El hogar** (25/11): análisis crítico, nuevas funciones, lo que queda del backlog con énfasis en el plan de saldo de deuda y un plan para que Deuda sea más intuitiva sin perder información.
- **Nueva propuesta** `docs/PROPUESTA_DECIMOTERCERA_AUDITORIA_2026-11-25.md` (TRE-nn). Hallazgo principal, medido con el arranque en caliente (contratos ficticios): Deuda › Plan enseña **cuatro fechas de «libre de deuda»** (tira, plan óptimo, camino/simulador y titular) y el titular dice **«Sin deuda pendiente» con deuda viva**, porque sale del estado final de la estrategia heredada *ejecutada* (`deudaRutaTitulo` ← `escenarioMotorLibreDeDeuda`), no del plan que la pantalla propone; el calendario de amortización hereda el mismo motor («intereses totales 0 €»). Deuda › Plan mide 3.863 px a 1280 y 6.304 a 390 con dos contratos; Contratos, 4.235 px y 70 campos visibles. Propuesta: TRE-D0 (P0: titular y fecha única) y TRE-07 (coherencia de cifras protagonistas en el CI); rediseño en fases TRE-D1 a D5 (hero, «Este mes», «Cómo vais», Gantt, panel «Ajustar el plan», «Comparar con otras formas», Contratos en tarjetas con ficha) con inventario de dónde va cada pieza; plan de saldo v5 (TRE-D3 colchón primero bajo el suelo, día del pago, ingresos extraordinarios, progreso estimado, desviaciones explicadas, estrés); y TRE-01 a 07 fuera de Deuda.
- **Maqueta navegable** (el hogar: «haz la maqueta y la ponemos en la documentación»): `docs/rediseno/referencias/html/DeudaTRE.html`, responsive de 320 a 1440 px, con Plan, «Ajustar el plan», «Comparar con otras formas» y Contratos en tarjetas con su ficha; calcula en vivo con los contratos FICTICIOS. Capturas en `png/DeudaTRE*.png` y fila D3-TRE en `referencias/INDICE.md`. Medida: Deuda › Plan de 3.863 a 1.340 px (1440) y de 6.304 a 2.211 px (390), sin desbordamiento ni errores de página.
- **Ofertas** (el hogar: «¿qué veremos en esa sección?»): propuesta §2.5b y vista `#ofertas` de la maqueta. Hoy mezcla siete cosas y solo dos son ofertas; pasa a ser la bandeja de ofertas de las entidades, cada una con su veredicto frente al plan (mismo motor y misma salida al mes), «Qué podéis pedir» desde los contratos y, plegados, el simulador, la calculadora de préstamo y el historial. La escalera del próximo euro, «Repartir la nómina» y la capacidad salen a Plan, Plan › Mes y Contratos (D-N44, se consulta). Medida en la maqueta: 1.343 px a 1440 y 2.708 a 390.
- **Decisiones que pide:** D-N40 (una sola fecha), D-N41 (retiradas en Contratos), D-N42 (colchón primero), D-N43 (reparto por titular), D-N44 (lo que sale de Ofertas). Siguen pendientes DUO-05 rehecha, DUO-02 y UND-21.
- Traspaso del hilo en `docs/traspasos/2026-11-25_traspaso.md`.
- **Validación:** solo documentación; `npm test` **6.964/6.964** sin cambios de código.
- **Siguiente número de decisión libre: D-N45** si se aceptan D-N40 a D-N44.

## Cierre de sesión — 25 de noviembre de 2026 (541): el despliegue 1562 en rojo por una carrera de WebKit; arreglo de la prueba y traspaso

- «Published availability» **414 en verde** (main 85aee9df, #681 en el sitio).
- #682 (solo PROJECT_STATE 540) fusionado: **main b7cba35d**. Su «Verify and deploy Pages» **1562 en rojo**: en Safari, «Rediseño A4 · Importar v2» a
  390 px falló dos veces en `qa1-flujos-completos.spec.cjs:7518` con Registrar aún en «Saldo de cuentas» (se perdió el toque en la pestaña). Código
  idéntico al de #681, que pasó: es la carrera de WebKit de #672, del 1518 y de `abrirAltaVarios`. **Sin relanzar.** El sitio sigue en 1560.
- Arreglo: `tests/helpers/abrir-importar-registrar.cjs` repite el toque hasta ver la revisión de Importar v2 (`setRegistrarTab` es idempotente);
  lo usan las dos e2e de Safari que empiezan así (Importar v2 y el ensayo del cierre de octubre). No se relaja ninguna comprobación.
- Traspaso del hilo en `docs/traspasos/2026-11-24_traspaso.md`.
- **Validación:** `npm test` **6.964/6.964**; lint en verde; las dos e2e tocadas, en Chromium, **4/4** (390 y 1440 px). Safari, en el CI.
- **Siguiente número de decisión libre: D-N40.**

## Cierre de sesión — 24 de noviembre de 2026 (540): todo lo de la duodécima hecho hasta hoy, en el sitio

- **#680 (DUO-D3 y D-N38):** «Verify and deploy Pages» **1558 en verde** (main 0533def2) y «Published availability» **413 en verde**.
- **#681 (D-N39, DUO-D6, DUO-D10 y DUO-D8):** CI en verde a la primera, Safari incluido, sin relanzar. Paso a listo y fusión con squash comprobada la cabeza 31f6ac29: **main 85aee9df**. «Verify and deploy Pages» **1560 en verde**; «Published availability» lanzada sobre main.
- Rama de trabajo rehecha desde origin/main + `merge -s ours` de la rama remota anterior.
- **Desde hoy, en Hoy y a la vez** (D-N39): «Hecho esta semana», el indicador por área, «¿Me lo puedo permitir?», los extractos atrasados, la pregunta del seguimiento del plan y el hito al saldar una deuda. Riesgo a vigilar en la revisión trimestral: el medidor no separa el efecto de cada cambio y Hoy puede saturarse; una función sin uso puede deberse a la avalancha y no a que sobre.
- **Pendiente del hogar:** DUO-05 rehecha como barra que se esconde al bajar (sí/no); DUO-02 (un solo «¿Y si…?») retira una pantalla en uso; UND-21 depende de D-N11.
- **Validación:** solo documentación; `npm test` sin cambios de código respecto a la 539 (6.964/6.964).
- **Siguiente número de decisión libre: D-N40.**

## Cierre de sesión — 24 de noviembre de 2026 (539): D-N39, todo lo que esperaba fecha, ya; DUO-D6, DUO-D10 y DUO-D8; la barra inferior, aparte

- **Publicado de antes:** «Verify and deploy Pages» **1556 en verde** (#679 en el sitio) y «Published availability» **412 en verde**. #680 (DUO-D3 y D-N38) con su CI en verde, Safari incluido: fusionado comprobada la cabeza c15bf737, **main 0533def2**; su despliegue, en curso al escribir esto.
- **D-N39** (24/11, el hogar: «quiero que adelantes todo lo que esté bloqueado por fechas»). **Sustituye a D-N30** («un cambio de Hoy por semana»). Las seis puertas de fecha pasan al 24/11: DEC-23 «Hecho esta semana» (antes 30/11), UND-06 indicador por área (7/12), UND-08 «¿Me lo puedo permitir?» (14/12), los extractos atrasados de DUO-04 (21/12), la pregunta del seguimiento de DUO-D1 (28/12) y el hito de DUO-D2 (4/1/2027); la revisión trimestral, ya. **Coste, dicho al hogar:** el medidor ya no puede atribuir a cada cambio de Hoy su efecto por separado. Las constantes `*_DESDE` se conservan con la fecha nueva; las pruebas de «antes de la fecha» pasan al 24/11 (`tests/dn39-adelantos.test.cjs` fija que ninguna quede por delante).
- **Lo que esperaba al cierre de diciembre:**
  - **DUO-D6** (D-N36): en el kit para hablar con la entidad, solo en tarjetas revolving, «¿Es abusiva la TAE de la tarjeta?»: la TAE frente a la media de las revolving del mes de la contratación (la escribe el hogar, del Banco de España; nunca se supone). Más de 6 puntos (criterio del Supremo, 2023) es **indicio**, nunca «es usura»; con a quién consultar y cómo reclamar.
  - **DUO-D10** (D-N36): el ratio deuda/ingresos y su aviso (H-9, umbral configurable) **ya existían**; con el 40 % o más de los ingresos previstos, una línea neutra en las decisiones de Hoy sobre la ayuda profesional y la Ley de Segunda Oportunidad.
  - **DUO-D8**: «Al 0 % hasta (mes)» por contrato, junto a la comisión. El motor no cobra intereses durante la promoción, también en el calendario de hoy (si no, el ahorro contaría intereses que nunca se iban a pagar); el plan dice si se salda antes o cuánto quedará y cuánto más al mes la saldaría. El control de contenido cortado encontró el grupo de campos saliéndose 8 px a 320 px: pasa a una rejilla que se adapta.
  - **DUO-D4 y DUO-D7 ya existían** (la escalera del próximo euro de WP-42 y la pestaña Préstamo, con comisiones y la trampa de volver a usar la tarjeta): error mío de la duodécima no verlas; no se duplican, el plan lleva a ellas.
- **DUO-05 (barra inferior, D-N37) no sale todavía.** Fija abajo, tapaba controles cerca del borde inferior y la batería dio decenas de fallos en pantallas ajenas (Playwright desplaza el control hasta el borde y queda debajo). Ocultarla en las pruebas sería relajarlas; desplazar la página dentro de un contenedor cambiaría el desplazamiento de toda la app. **Se revierte** (d65041b) y se rehará como barra que se esconde al bajar y vuelve al subir (DEC-10), con su propia batería.
- **Pendiente del hogar:** DUO-02 (un solo «¿Y si…?») retira una pantalla en uso; se consulta. UND-21 depende de D-N11.
- **Versiones:** `views/hoy-v2.js`, `seguimiento-plan-ui.js`, `hitos-deuda-ui.js`, `revision-trimestral-ui.js`, `camino-deuda-ui.js` y `seguimiento-plan.css` a `20261124dn39`; `canonical-debt-optimal-plan.js` y `canonical-debt-payoff-path.js` a `20261124duod8`; `kit-entidad-ui.js` y `app.js` a `20261124duod6` (pruebas de versión al día).
- **Validación:** `npm test` **6.964/6.964**; lint y typecheck en verde. Batería en Chromium (e2e + a11y + perf-screens) sin la barra: **547/547**. Con la barra: 44 fallos en la primera parte, cortada para revertirla. Tras el arreglo de la rejilla: `test:mobile-overflow` **415 visitas** sin contenido cortado y las e2e/axe de DUO-D3 y DUO-01, 5/5. Safari, en el CI.
- **Siguiente número de decisión libre: D-N40.**

## Cierre de sesión — 24 de noviembre de 2026 (538): el coste real de amortizar (DUO-D3) y la hoja de la revisión trimestral (D-N38)

- **Publicado de antes:** #679 (DUO-D1, DUO-D5 y DUO-D2) con su CI en verde, Safari incluido: fusionado comprobada la cabeza 28a6c45b, **main 921d2cb0**. «Verify and deploy Pages» **1556 en verde**: **en el sitio**. «Published availability» lanzada a mano tras él.
- **El hogar** (24/11): «empieza por DUO-D3 y luego continúa con D-N38».
- **DUO-D3 · El coste real de amortizar**, en el plan óptimo:
  - «Comisión por amortizar antes» (plegada, un grupo por contrato: la de ahora y, si baja, a cuánto y desde qué mes; nunca se supone; en la copia, `plan-optimo-comisiones`). El motor (`comisiones`, `ordenNeto`, `costeComisiones`, `avisosComision`) ordena la avalancha por lo que rinde amortizar de verdad (TAE tras la deducción fiscal de DEB5 menos la comisión repartida en los años que quedan) y resta del ahorro lo pagado en comisiones (los intereses de menos no cambian). Comprobado con contratos inventados: un 3 % en un préstamo al 4,5 % que acaba en 3 años pone primero la hipoteca al 4 % y, pagando la comisión en los dos órdenes, ahorra 78 €.
  - Si la comisión baja en menos de dos años: «Esperad a {mes}…» con lo que se pagaría de más; el plan no lo retrasa solo. En una deuda que se cancela con quita, la comisión no cuenta y se dice (lo encontró la prueba de efecto: escribirla no cambiaba nada y no se explicaba).
  - Con pago inicial que no salda la deuda: reducir plazo o cuota con APX6 (`FinanceDebtComparator.amortizeReduceQuotaVsTerm`); por defecto plazo, cuota si la previsión de los 6 meses siguientes es justa, con lo que cuesta. Sin plazo declarado (tarjeta), el que sale de cuota y TAE.
  - Con tipo variable (diferencial en la revisión del tipo, WP-20): el rango si el Euribor sube o baja un punto, o que no mueve el mes. El texto fijo del plan ya no dice «sin comisiones ni cambios de tipo».
- **D-N38 · La hoja de la revisión trimestral** (`revision-trimestral.js`, puro, y `revision-trimestral-ui.js`), en Ajustes › Uso de la app, plegada: las 10 pantallas de «Versiones anteriores» (por sus aperturas, con el nombre del menú) y cada función del medidor (este mes y el anterior), con una propuesta y su porqué (sin abrir en 30 días o sin uso, retirar; vista pero con acción en menos del 20 % de los días, fundir), los candidatos de la duodécima marcados (los dos planes de deuda heredados, el escenario de supuestos, Laboratorio sin uso), la decisión del hogar y «Copiar el acta». **No retira nada.** En la copia (`revision-trimestral`). El medidor mide desde hoy el escenario de supuestos (antes no se medía) y las funciones nuevas de la duodécima (salud del cálculo, seguimiento del plan, cierre de deudas), que ya anotaban pero no salían en el informe. **Aviso:** la revisión del 14/12 tendrá unas tres semanas de datos de esas funciones.
- **Versiones:** plan óptimo y `camino-deuda-ui.js` a `20261124duod3`; `app.js`, `medidor-utilidad.js`, `escenario-ui.js`, `seguimiento-plan.css` y la revisión a `20261124dn38` (pruebas de versión al día). XGO-01: un plegado más en Deuda › Plan (8 → 9) y otro en Ajustes (6 → 7), inventario actualizado.
- **Validación:** `npm test` **6.954/6.954** (14 nuevas: 9 de DUO-D3, 5 de D-N38); lint y typecheck en verde. Batería en Chromium (e2e + a11y + perf-screens) sobre DUO-D3: **541/543**; los dos fallos, WP-37 (esqueleto de 1,5 s) y «Cierre · el mes anterior sin firmar» a 390 px, que este cambio no toca y que ya fallaban con el contenedor cargado (entradas 532 y 536), pasan solos. Con D-N38: las e2e de DUO-D3, D-N38, DUO-01, DUO-04 y XGO-01, y las dos repetidas: **13/13**; axe de lo nuevo y de Ajustes: **11/11**; `test:mobile-overflow`: **415 visitas** sin contenido cortado. Safari, en el CI.
- **Siguiente:** la semana del 14/12, la revisión trimestral con el hogar (la hoja está en el sitio desde este PR); después, DUO-D4 (la cascada del siguiente euro) y, tras el cierre de diciembre, DUO-05 (barra inferior, D-N37), DUO-D6 y DUO-D10 (D-N36).
- **Siguiente número de decisión libre: D-N39.**

## Cierre de sesión — 24 de noviembre de 2026 (537): el plan de deuda que se sigue (DUO-D1), cada 50 € más (DUO-D5) y el cierre de cada deuda (DUO-D2)

- **Publicado de antes:** #678 (DUO-01, DUO-D9, UND-01 y DUO-04) con su segundo CI en verde, Safari incluido, tras arreglar la prueba de la carrera de WebKit: fusionado comprobada la cabeza b15442c3, **main 10549cf7**. «Verify and deploy Pages» **1554 en verde**: **en el sitio**. «Published availability» **410 en verde**, lanzada a mano. Antes, 1551 (#677) en verde y su availability.
- **El hogar** (24/11): «sí, empieza con DUO-D1» y, mientras esperaba la batería, «sigue con DUO-D2 y DUO-D5».
- **DUO-D1 · Seguimiento del plan de deuda (D-N35).** `seguimiento-plan-deuda.js` (puro) y `seguimiento-plan-ui.js`, bajo el plan óptimo en Deuda › Plan, sin titular nuevo:
  - «Este es nuestro plan» guarda una foto: por mes, a qué deuda va lo de más, cuánto (el extra más las cuotas ya liberadas: el motor del plan devuelve ahora `pools`, lo de cada mes del tramo) y la cuota de esa deuda.
  - Cada mes busca en los movimientos lo pagado a ese contrato (por su referencia de 6 cifras o más, su entidad o la que reconoce el motor de recibos); lo de más es lo pagado menos la cuota. Un pago de más hecho en los 5 primeros días del mes siguiente cuenta para el mes al que le faltaba, solo hasta completarlo y sin contarlo dos veces. Margen: un 10 % o 10 € por debajo es hecho.
  - Lo encontrado se da por hecho y se dice (fecha y concepto), con «No era esto». Lo que no se encuentra en un mes cerrado (pasados los días de gracia) se pregunta, de uno en uno: «Sí», «Otra cantidad» o «Este mes no». El mes en curso nunca pregunta.
  - Meses con forma (● ◐ ○ ? … ·), racha, lo puesto frente a lo previsto, la fecha comprometida frente a la del plan con los saldos de hoy. «Un mes sin poner de más es una decisión, no un fallo.» «Dejar de seguirlo» y «Guardar el plan de ahora en su lugar», con deshacer.
  - En Hoy, la pregunta en «Decidir esta semana», **desde el 28/12** (D-N30). En la copia: `plan-deuda-compromiso` y `plan-deuda-respuestas`.
- **DUO-D5 · Cada 50 € más.** En el plan óptimo, una tabla (+50, +100, +150, +200 € al mes frente al plan de ahora, mismo motor y orden: meses antes, intereses de menos y fecha) y una frase con dónde empieza a rendir poco (cuando cada 50 € más adelanta un mes o menos). **Me aparto de la propuesta:** tabla y no mini gráfico, porque cuatro filas con dos medidas de escala distinta pedirían dos ejes. El control de contenido cortado encontró que la tabla heredaba el `table { min-width: 1120px }` genérico: anulado (`min-width: 0`) como en las demás tablas e19.
- **DUO-D2 · Hitos y cierre.** `hitos-deuda.js` (puro) y `hitos-deuda-ui.js`: bajo el seguimiento, «Cerrar las deudas saldadas» con tres pasos por deuda (la carta de saldo cero, que termina al tenerla y no al pedirla; la baja en ficheros o «No hacía falta»; la CIRBE comprobada), con su fecha; completo, en una línea. En Hoy, el día en que la app ve por primera vez una deuda saldada, una tarjeta teñida sin confeti con a dónde va su cuota, **desde el 4/1/2027** (D-N30: 21/12 DUO-04, 28/12 DUO-D1). La primera vez que corre, lo ya saldado se marca como antiguo: ni se celebra ni pide cierre. En la copia: `deuda-hitos` y `deuda-cierres`.
- **Versiones:** `canonical-debt-optimal-plan.js`, `camino-deuda-ui.js`, `views/hoy-v2.js`, `app.js` y los ficheros de DUO-D1 a `20261124duod1`; los de DUO-D2 a `20261124duod2` (pruebas de versión al día). Prueba de efecto (D-N34): «Este es nuestro plan» registrado.
- **Validación:** `npm test` **6.940/6.940** (18 nuevas: 11 de DUO-D1, 7 de DUO-D2 y DUO-D5); lint y typecheck en verde. Batería en Chromium (e2e + a11y + perf-screens) sobre DUO-D1: **539/539**. Con DUO-D2 y DUO-D5, repetidas las e2e de las pantallas tocadas (Deuda › Plan, Hoy, DUO-01, UND-01, XGO-01…): **28/28**, y tras el arreglo de la tabla, 5/5; axe de Deuda y Hoy: **77/77** (con las dos nuevas de DUO-D1, en claro y oscuro). `test:mobile-overflow`: **415 visitas** sin contenido cortado. Safari, en el CI.
- **Siguiente número de decisión libre: D-N39.**

## Cierre de sesión — 23 de noviembre de 2026 (536): DUO-01 (prueba de efecto), DUO-D9, UND-01 completo y DUO-04 (salud del cálculo)

- **Publicado de antes:** «Verify and deploy Pages» **1549 en verde** (main bf8b68a1, #676): **D-N33 en el sitio**; «Published availability» **407 en verde**, lanzada a mano. #677 (PROJECT_STATE 535 y la duodécima auditoría) con su CI en verde: fusionado comprobada la cabeza 61919257, **main 27cdd841**; su despliegue, en curso al escribir esto.
- **El hogar** (23/11): «empieza con DUO-01 y DUO-D9» y, mientras esperaba el CI, «sigue con UND-01 y DUO-04».
- **DUO-01 · Prueba de efecto (D-N34).** `tests/helpers/efecto-controles.cjs`: censo de los controles visibles (campos, selectores, casillas, botones con estado) de las pantallas v2 y de las tarjetas del escenario y de la salud del cálculo; cada uno, con su efecto registrado o una excepción con su motivo (las pestañas de Hoy, el interruptor de Sobres y el texto del PDF en Importar). La e2e «DUO-01 · Prueba de efecto de los controles» toca cada control y espera que cambien las **cifras** (no el texto) de la zona que observa, o que la pantalla diga por qué no. Comprobado que detecta lo que debe: anulando la capa del escenario (el fallo de D-N33) falla en «Escenario Prudente»; quitando una excepción, señala el control sin registrar. **Lo que destapó al montarla:**
  - Deuda › Plan: con deudas en las que la más cara es también la más pequeña, cambiar el orden o el margen no movía nada y no se decía. Ahora: «Orden recomendado: avalancha. Con vuestras deudas, los dos órdenes coinciden…» (o «solo hay una deuda»).
  - Simulador visual: «Las cuotas de hoy ya están en el plan» solo cambiaba el margen de «Mes a mes» (plegado); el aviso visible («El mes más caro… más que / dentro de la capacidad») comparaba el pago total con la capacidad. Ahora sale del margen del motor (`margenMinimo`) y la tarjeta enseña el «margen más justo».
- **DUO-D9 · Lo impagado y la fecha de «libres».** Una deuda con los pagos suspendidos sin oferta de quita sigue fuera del cálculo, pero ahora la cifra lo dice: «Libre de las deudas que entran · sin contar X € con los pagos suspendidos» (o cuánto no entra y cuánto es impago). La nota la nombra aparte y da la salida que sirve (una oferta de quita la mete en el plan; para pedirla, el kit para hablar con la entidad) en vez de «completadlas en Contratos». Lo mismo en «Camino a deuda cero». Motor: `suspended` en lo excluido; el plan devuelve `completo` y `fueraDeLaFecha`, y el aviso «fuera» lleva su desglose (sin cambiar el total de siempre).
- **UND-01, 11 de 11:** Clasificar y el Repaso semanal, en arranque en caliente (diálogos abiertos desde la bandeja de Movimientos con lo guardado).
- **DUO-04 · Salud del cálculo** (`salud-motor.js`, puro; `salud-motor-ui.js`; `salud-motor.css`; recoge UND-03 y UND-22). En Ajustes › Uso de la app, **plegada y sin titular nuevo**: el resumen va en la línea plegada («● Todo calculado (4 de 4) · un extracto atrasado») y se abre sola si algo falla. Dentro: plan mensual, previsión diaria, deuda y previsión de caja con su forma (● ◐ ○), cuándo se calcularon y sus filas; el último error del recálculo; el último movimiento de cada cuenta (atrasado: más de 10 días); «Recalcular todo» (registrado en la prueba de efecto). En Hoy, la línea de extractos atrasados que lleva a Importar, **activa desde el 21/12** (D-N30: 30/11 DEC-23, 7/12 UND-06, 14/12 UND-08). XGO-01: un plegado más en Ajustes (5 → 6; los plegados no tienen techo), inventario actualizado.
- **Versiones:** `canonical-debt-payoff-path.js`, `canonical-debt-optimal-plan.js` y `camino-deuda-ui.js` a `20261123duod9`; `views/deuda-simulador-v2.js` a `20261123duo01`; `app.js`, `views/hoy-v2.js`, `salud-motor*` a `20261123duo04` (pruebas de versión al día). `tools/build-public-site.mjs` copia los tres ficheros nuevos.
- **Validación:** `npm test` **6.922/6.922**; lint y typecheck en verde. Batería en Chromium (e2e + a11y + perf-screens) sobre DUO-01 y DUO-D9: **527/531**. Tres de los fallos eran de este cambio y se arreglaron (WP-19 y el plan óptimo a 1280 y 390 px esperaban los textos de antes); el cuarto, «Cierre · el mes anterior sin firmar» a 390 px, no lo toca y pasa solo. Repetidas tras reconstruir el sitio con todo (UND-01, DUO-01 y DUO-04 incluidas): **14/14** y XGO-01 en verde con el inventario nuevo. Axe de la salud del cálculo y de la línea de Hoy, en claro y en oscuro: **2/2** (y las de D-N33 y Ajustes, 4/4). `test:mobile-overflow`: **415 visitas** sin contenido cortado. Safari, en el CI.
- **Primer CI de #678, en rojo solo en Safari:** UND-01 y UND-13 a 390 px (las dos, también en su reintento) no llegaban a escribir en «Dar de alta varios contratos a la vez»: el toque en el `<summary>` recién recargada la página no abría el desplegable. La prueba del plan óptimo, con los mismos pasos, pasó en la misma ejecución, y en Chromium todo pasa: es la carrera de WebKit de #672 y del 1518. **Sin relanzar**, se arregla la prueba: `tests/helpers/abrir-alta-varios.cjs` repite el toque mientras el desplegable siga cerrado hasta ver el campo (como `abrirPlanPrevision`), en los 15 sitios que lo abren. En Chromium, las e2e que lo usan: **29/29**.
- **Despliegue 1551** (#677) **en verde**; «Published availability» lanzada a mano tras él.
- **Siguiente número de decisión libre: D-N39.**

## Cierre de sesión — 23 de noviembre de 2026 (535): D-N33 fusionado; duodécima auditoría y cinco decisiones del hogar (D-N34 a D-N38)

- **Publicado de antes:** «Verify and deploy Pages» **1547 en verde** (main 3ec12e9c, #675); «Published availability» **406 en verde**, lanzada a mano tras él. CI de #676 (D-N33) **en verde, Safari incluido** (run 1548): marcado como listo y fusionado con squash comprobada la cabeza 4707929f, **main bf8b68a1**. Su despliegue, en curso al escribir esto; se anota en la siguiente entrada.
- **Duodécima auditoría** (`docs/PROPUESTA_DUODECIMA_AUDITORIA_2026-11-23.md`, propuesta; el backlog vivo sigue siendo `BACKLOG_DEFINITIVO.md`). Lo más grave: controles publicados que no cambian ninguna cifra sin que ninguna prueba lo vea (D-N33 fue el cuarto caso de avería silenciosa en un mes). En deuda, comprobado en el código: una deuda en impago sin oferta de quita no entra en la fecha de «libres de deuda» (lo dice una nota de avisos, no la fecha, y la nota pide completarla en Contratos, que no sirve para un impago); el plan óptimo no lee las comisiones de amortización de DEB8, supone siempre «reducir plazo» y proyecta con el tipo de hoy. Propone el plan v3 (seguimiento con detección automática, hitos y cierre, coste real de amortizar, cada 50 € más, cascada del siguiente euro) y v4 (indicio de usura en revolving, consolidación, promociones, ratio de endeudamiento), y en uso: prueba de efecto, salud del motor, barra inferior, deshacer, revisión trimestral con fecha.
- **El hogar** (23/11): «ok a las cinco, D-N34 a D-N38».
  - **D-N34 · Prueba de efecto obligatoria:** ningún control nuevo se publica sin una prueba de que al tocarlo cambia alguna cifra visible o se dice por qué no (DUO-01).
  - **D-N35 · Seguimiento del plan de deuda:** si la app encuentra en los movimientos el pago extra previsto, lo da por hecho y lo dice, con «No era esto» para corregir; solo pregunta si no lo encuentra (DUO-D1).
  - **D-N36 · Indicio de usura en revolving y ratio de endeudamiento** con aviso de ayuda, siempre como indicio y con lenguaje neutro (DUO-D6, DUO-D10).
  - **D-N37 · Barra inferior en el móvil:** Hoy, Movimientos, Plan, Deuda y «Más» (DUO-05, UND-07), después del cierre de diciembre para respetar D-N30.
  - **D-N38 · Primera revisión trimestral la semana del 14/12** con cuatro candidatos (escenario de supuestos si no se usa, plan heredado, UND-19, tarjetas de Laboratorio sin uso en 30 días); retirar sigue pidiendo el «sí» pantalla a pantalla.
- **Siguiente número de decisión libre: D-N39.**
- **Siguiente paso (§5 de la propuesta):** semana del 30/11, DUO-01 (prueba de efecto), DUO-D9 (la fecha de «libres» que no cuenta lo impagado), UND-01 (las dos pantallas que faltan) y DUO-04 (salud del motor y extractos atrasados).
- **Validación:** solo cambia la documentación; `npm test` **6.907/6.907** (en un contenedor nuevo, tras `npm ci`: sin dependencias instaladas fallaban 9 pruebas de build y de Playwright por no encontrar sus módulos, no por el cambio).

## Cierre de sesión — 23 de noviembre de 2026 (534): el escenario de supuestos, a Ajustes y ahora de verdad (D-N33)

- **Publicado de antes:** #675 (PROJECT_STATE 533, solo documentación) con su CI en verde: fusionado comprobada la cabeza 8a1a6288, main 3ec12e9c. Su despliegue y «Published availability» se anotan en la siguiente entrada.
- **El hogar** (23/11), sobre la caja «Escenario activo · Base» de la barra lateral: «sí, hazlo así, las tres partes» — (1) elegirlo en Ajustes › Plan y operación con un selector como el de Hogar / Persona 1 / Persona 2; (2) quitarlo de la barra lateral; (3) si no es «Base», avisarlo en la cabecera de todas las pantallas con «Volver a Base».
- **Lo que apareció al probarlo:** el escenario **no cambiaba ninguna cifra**. `applyScenario` escribía los preajustes y `writeControls` (`state = { ...nextState, ...scenarioSettings }`) los pisaba con lo guardado del hogar en el mismo paso; solo cambiaba el rótulo, también en el Simulador. Arreglarlo aplicando los preajustes habría sobrescrito la política guardada y «Base» habría devuelto los valores de ejemplo. Consultado, el hogar eligió **«que funcione, sin tocar datos»**.
- **D-N33 · El escenario es una capa temporal** sobre los cinco supuestos del hogar (ahorro objetivo, inflación, colchón y los factores de ingresos y gastos): `capa` en `escenario-ui.js`, aplicada en `readStateFromControls` (cada pintado) y en `writeControls`. Los campos del Simulador y `scenarioSettings` guardan siempre lo del hogar; solo se guarda qué escenario está puesto (`currentScenario`). Prudente: ingresos ×0,95, gastos ×1,12, inflación de al menos el 3,5 %, ahorro objetivo ×0,65. Ahorro alto: gastos ×0,9, ahorro ×1,2, colchón de 3 meses. **Me aparto de los preajustes de antes en dos cosas:** la inflación de Prudente no baja de la del hogar, y su ahorro objetivo no tiene el mínimo fijo de 800 € (venía de los datos de ejemplo). Con la demo: tasa de ahorro 9 % (Base) → 0 % (Prudente) → 18 % (Ahorro alto) → 9 % al volver.
- **Pantalla:** `#escenarioAjustesCard` en Ajustes › Plan y operación (detrás de «Viabilidad del día de cargo»), con los ids de siempre (`scenarioName`, `scenarioStatus`, `miniSavingsRate`, `miniRunway`, `miniDebtShift`), así que app.js no cambia dónde escribe; `#escenarioAviso` en la cabecera (`role="status"`, ámbar, en claro y oscuro). El botón activo usa un verde fijo (#0f766e): con el `--teal` del modo oscuro el blanco se quedaba en 3,41:1. Novedades: una línea. XGO-01: un plegado menos en cada ruta (la caja de la barra lateral, 155 → 123) y un titular más en Ajustes (233 sobre un techo de 232): inventario actualizado y una excepción anotada (+1, decisión del hogar).
- **Validación:** `npm test` 6907/6907 (4 nuevas en `tests/dn33-escenario-ajustes.test.cjs`). Batería de Chromium (e2e + a11y + perf-screens): 528/530; los dos fallos, XGO-01 (el inventario, esperado y actualizado) y «Rediseño C3 · Cierre nuevo» a 390 px (botón no visible bajo carga), pasan solos y repetidos (8/8). `check-mobile-overflow`: 415 visitas sin contenido cortado. Safari solo en el CI.
- **Siguiente número de decisión libre: D-N34.**

## Cierre de sesión — 23 de noviembre de 2026 (533): tres propuestas de Claude, aceptadas por el hogar (D-N30, D-N31 y D-N32)

- **Publicado de antes:** #674 («Laboratorio y uso» en dos áreas) con su CI en verde, Safari incluido: fusionado comprobada la cabeza 335b4d56, main f2e00f01. «Verify and deploy Pages» **1543** (#673) y **1545** (#674) **en verde**; «Published availability» lanzada a mano tras cada uno.
- **El hogar** (23/11): «ok a las tres, mantenlas así». Pasan de propuesta a decisión:
  - **D-N30 · Un cambio de Hoy por semana, con puertas de fecha:** el indicador por área (UND-06) entra el **7/12** y «¿Me lo puedo permitir?» (UND-08) el **14/12**; así la revisión de las áreas de UND-23 se mide sin indicadores y Hoy no cambia dos veces la misma semana (ESTADO §8.7).
  - **D-N31 · Rendimiento equivalente de una quita sin cuota** (UND-11): lo perdonado entre lo pagado (400 € por 600 €, un 66,7 %), no el 40 % del texto de la ficha; es lo que compara dónde rinde más cada euro.
  - **D-N32 · Ocultar cifras emborrona todos los campos numéricos** (UND-17), no solo los de importe; al tocarlos para escribir se ven.
- **Siguiente número de decisión libre: D-N33.**
- **Validación:** solo cambia la documentación.

## Cierre de sesión — 23 de noviembre de 2026 (532): «Laboratorio y uso» se parte en dos áreas (decisión del hogar)

- **Publicado de antes:** «Verify and deploy Pages» **1541 en verde** (main da2d9c44, #672: UND-04 en el sitio); «Published availability» lanzada a mano tras él. #673 (PROJECT_STATE 531) fusionado, main 5329848c; su despliegue, en curso al escribir esto.
- **El hogar** (23/11, a la propuesta de la entrada 530): «sí, parte Laboratorio y uso en dos áreas».
- **Hecho:** Ajustes en el móvil pasa de seis áreas a siete: «Laboratorio» (Funciones en prueba y Laboratorio) y «Uso de la app» (panel de uso, lo que la app te pide, medidor de utilidad, huella del extracto, prueba de 30 s). Sin mover tarjetas: cada grupo de siempre ya era uno de los dos.
- **La métrica, medida otra vez a 390 × 844 con la demo:** Laboratorio **11,9** pantallas (antes, con Uso, 20,0) y Uso de la app **8,6**; el resto igual (Navegación 1,4; Plan y operación 2,2; Cuentas y reserva 5,3; Patrimonio, seguros y fiscal 6,6; Datos y avisos 8,3). El área más alta baja de 20 a 11,9, pero cuatro de siete siguen por encima del objetivo de 6. Lo que queda ya no se arregla con áreas: son tarjetas largas (Laboratorio, el medidor), y se decide con lo que se use (UND-24).
- **Versiones:** `ajustes-areas.js` y `styles.css` a `20261122und04b`.
- **Pruebas:** `tests/und04-ajustes-areas.test.cjs` con las ocho áreas; la e2e de UND-04 recorre las ocho; la de XDA-01 toca la pestaña «Uso de la app» después del interruptor de «Laboratorio» (la tarjeta y su interruptor quedan en áreas distintas, como para el hogar).
- **Validación:** `npm test` **6.903/6.903**. Batería en navegador (e2e, a11y y perf-screens en Chromium): **523/526**; los 3 fallos: XDA-01 (de este cambio, arriba) y dos que este cambio no toca y que fallan con el contenedor cargado (WP-37, el esqueleto de 1,5 s, ya anotado en la 528; y WP-44 · aviso de calma en Cierre, «renderCierre is not defined» al cargar Cierre). Repetidas aparte, con las de UND-04: **9/9**. `test:mobile-overflow` **415 visitas** sin nada cortado. Safari, en el CI.

## Cierre de sesión — 23 de noviembre de 2026 (531): #672 (UND-04) fusionado tras un relanzamiento diagnóstico autorizado; la semana del 7/12, publicada

- **«Verify and deploy Pages» 1539 en verde** (main 3116185e, #671: DEC-38 en Inversión y Escenarios); «Published availability» lanzada a mano tras él.
- **El primer CI de #672 (UND-04) falló solo en Safari**, en «Rediseño A4 · Importar v2» a 390 px, que UND-04 no toca: en el iPhone simulado, el toque en la pestaña «Importar» de Registrar no cambió de pestaña, en el intento y en su reintento. No se reprodujo aquí: Chromium con el iPhone emulado (táctil, modo móvil) pasa 3/3, y el contenedor no tiene WebKit; en el código de UND-04 no hay nada que llegue a Registrar (su única pieza global, la envoltura de `focus` y `scrollIntoView`, solo actúa dentro de un grupo de Ajustes).
- **Relanzamiento diagnóstico, con el visto bueno del hogar** (la regla es no relanzar sin arreglar; se pidió permiso para esta excepción): un solo relanzamiento del trabajo fallido, para separar una carrera de WebKit de un fallo de UND-04. **Pasó entero, Safari incluido**: era una carrera de WebKit en esa prueba, como las de #555 y #556 en Importar. Si vuelve a salir, la siguiente vez se arregla la prueba (activar la pestaña con el teclado, como en el 1518), no se relanza.
- **#672 fusionado** comprobada la cabeza 0822731d, **main da2d9c44**. Su despliegue, en curso al escribir esto.
- **La semana del 7/12 de la undécima auditoría queda publicada:** UND-08 (#670), DEC-38 en Inversión y Escenarios (#671) y UND-04 (#672). Con las del 23/11 y el 30/11, las tres semanas del §6.
- **Validación:** solo cambia este documento.

## Cierre de sesión — 23 de noviembre de 2026 (530): UND-04, Ajustes por áreas en el móvil (D-N29)

- **Publicado de antes:** «Verify and deploy Pages» **1537 en verde** (main d1e72051, #670: UND-08 en el sitio; la línea de Hoy, desde el 14/12); «Published availability» lanzada a mano tras él. #671 (DEC-38 en Inversión y Escenarios) con su CI en verde: fusionado comprobada la cabeza bba29853, **main 3116185e**; su despliegue, en curso al escribir esto.
- **Decisión del hogar, D-N29** (22/11, a la pregunta de UND-04): «Áreas solo en el móvil». En el móvil se entra por un área; en el escritorio, todo como antes.
- **UND-04** (`ajustes-areas.js`, nuevo):
  - en el móvil (≤ 860 px), una fila de pestañas (`tablist`, flechas, Inicio y Fin; se desplaza en horizontal si no cabe) con **Cuentas y reserva · Plan y operación · Patrimonio, seguros y fiscal · Datos y avisos · Laboratorio y uso · Navegación · Ver todo**, que allí sustituye al índice de anclas; el área dura la sesión;
  - las áreas agrupan **los diez grupos de siempre** por CSS, sin mover ninguna tarjeta. **Me aparto de la ficha:** proponía «Pareja y titulares» y «Avisos» como áreas propias, lo que obligaba a mover tarjetas entre grupos; se puede hacer después si las áreas se usan;
  - **un fallo real que encontró la batería:** la app lleva a tarjetas de Ajustes desde otras pantallas (el camino a un supuesto desde la Previsión, la línea de la copia de seguridad, la vuelta a «Funciones en prueba») y en el móvil quedaban escondidas. Antes de desplazarse o enfocar algo dentro de Ajustes, se cambia a su área (una envoltura de `scrollIntoView` y `focus`, en vez de tocar cada sitio que lleva allí);
  - **la métrica de la ficha, medida a 390 × 844 con la demo:** Ajustes entero, 35.234 px (41,7 pantallas). Por área: Navegación 1,4; Plan y operación 2,2; Cuentas y reserva 5,3; Patrimonio, seguros y fiscal 6,6; Datos y avisos 8,3; **Laboratorio y uso 20,0**. El objetivo (ninguna por encima de 6) se cumple en tres de seis; Laboratorio y uso es casi la mitad de Ajustes. Propuesta (sin hacer): partirla en «Laboratorio» y «Uso de la app».
- **Pruebas:** `tests/und04-ajustes-areas.test.cjs` (3), nueva; e2e a 390 `@safari` (pestañas, teclado, «Ver todo», se recuerda, cada área más corta que el total) y a 1280 (sin pestañas, todo a la vista). 13 e2e de otras funciones que entran en Ajustes en el móvil tocan antes la pestaña de su área (`abrirAreaDeAjustes`, lo que haría el hogar); la de DEC-38 mira que el índice del móvil (las pestañas) tampoco va fijo.
- **Versiones:** `ajustes-areas.js` y `funciones-en-prueba.js` a `20261122und04`; `styles.css` y `novedades.js` a `20261122und04`.
- **Validación:** `npm test` **6.903/6.903** (+3), lint y typecheck. Batería en navegador (e2e, a11y y perf-screens en Chromium): la primera, **512/526** (14 fallos, todos de este cambio: las 13 e2e que entraban en Ajustes en el móvil y el fallo real de arriba) más una unitaria (el orden de los atributos que lee ARQ-0); corregidos, la segunda, **526/526**. Sobre esta rama (lo mismo más DEC-38, `git diff` solo en esos dos ficheros): `npm test` 6.903/6.903 y `test:mobile-overflow` **410 visitas** sin nada cortado. Safari, en el CI.
- **Con esto, la semana del 7/12 de la undécima auditoría queda hecha** (UND-04, UND-08 y DEC-38 en Inversión y Escenarios).

## Cierre de sesión — 22 de noviembre de 2026 (529): DEC-38 en Inversión y Escenarios (a 195 px, vigilado por el CI)

- **Publicado de antes:** #670 (UND-08) con su CI en verde a la primera, Safari incluido: marcado listo y fusionado comprobada la cabeza 0ff6c949, **main d1e72051**. Su despliegue, en curso al escribir esto: lo anota la entrada siguiente.
- **DEC-38 en Inversión y Escenarios** (undécima §6, semana del 7/12): medidas a 195 px (el zoom al 200 % en 390 px), con sus pestañas internas, las nueve pantallas (Inversión: cartera, rebalanceo, fiscal, jubilación y apalancamiento; Escenarios: simular, aplicar, guardados y comparar) **no cortan nada**: no hacía falta CSS. Pasan a la lista que `test:mobile-overflow` mira a 195 px (`REVISADAS_A_195`, de 10 a 19), así que el CI avisará si algo se sale en adelante. Lección de #660: el CI usa una fuente algo más ancha; si alguna corta allí, se arregla en ese PR.
- **Pruebas:** `tests/dec38-paso3-195.test.cjs` comprueba las nueve en la lista.
- **Validación:** `npm test` **6.900/6.900** y `npm run test:mobile-overflow` **380 visitas** (+9) sin nada cortado. Sin cambio de pantalla: no hace falta la batería en navegador.
- **Detrás:** UND-04 (Ajustes por áreas en el móvil, D-N29), hecho en local; se publica cuando se fusione este.

## Cierre de sesión — 22 de noviembre de 2026 (528): UND-08, «¿Me lo puedo permitir?» (la línea de Hoy, desde el 14/12)

- **Publicado de antes:** #669 (PROJECT_STATE 527) fusionado, main b9e7ecdf; «Verify and deploy Pages» **1535 en verde**; «Published availability» **397 en verde** (la de #668) y otra lanzada a mano tras el 1535.
- **El hogar:** «sigue con la semana del 7/12» (undécima §6: UND-04, UND-08 y DEC-38 en Inversión y Escenarios). Esta es la primera entrega.
- **UND-08** (`me-lo-puedo-permitir.js`, nuevo; DEC-31): una línea «¿Me lo puedo permitir? ›» bajo la cifra de Hoy abre una hoja con dos campos (cuánto y cuándo):
  - con la previsión diaria de Hoy (la línea de su gráfico) y su suelo: desde la fecha del gasto, cada día baja ese importe; se mira el día más bajo de la ventana (30 días tras el gasto, o hasta 6 días después del cobro si es más tarde);
  - «**Sí**, y el día más justo os quedan X € sobre el suelo» (margen de 150 € o más), «**Sí, pero justo**: el 14 os quedáis a 120 € del suelo» o «**No sin mover algo**» con dos opciones calculadas: esperar al cobro (si entonces cabe) y el importe que cabe en esa fecha (a la decena por abajo). Si sin el gasto ya se baja del suelo, lo dice, en vez de un «no» que no es por el gasto;
  - el gráfico de Hoy con el gasto restado; medidor «¿Me lo puedo permitir?» (una consulta por hoja abierta: la métrica de la ficha, consultas por semana);
  - **no guarda nada. Me aparto de la ficha:** sin «Apuntarlo como previsto», porque apuntar en el plan desde aquí se saltaría el «Qué ocurrirá» (decisión 6).
  - **Puerta de fecha, decisión mía (`HOY_V2_PERMITIR_DESDE`):** la línea sale el **14/12**; el 7/12 entra el indicador por área (UND-06) y Hoy cambia una vez por semana (ESTADO §8.7).
- **Versiones:** `me-lo-puedo-permitir.js` a `20261122und08`; `views/hoy-v2.js`, `tema-v2.css`, `medidor-utilidad.js` y `novedades.js` a `20261122und08`.
- **Pruebas:** `tests/und08-me-lo-puedo-permitir.test.cjs` (4), nueva; e2e antes del 14/12 y, el 15/12, a 1440 y 390 px `@safari` (paridad con el cálculo, «no» con un importe enorme, nada guardado salvo el medidor, foco de vuelta); axe de la hoja en claro y oscuro.
- **Validación:** `npm run verify` en verde: `npm test` **6.900/6.900** (+4). Batería en navegador (e2e, a11y y perf-screens en Chromium): **523 pasan y 1 falla**, «WP-37 · estados completos · una vista que tarda enseña un esqueleto…» (no ve el esqueleto de 1,5 s de Deuda › Plan con el contenedor cargado), que UND-08 no toca; repetida aparte, **3/3** (`--repeat-each=3`, 12/12 del grupo WP-37). La anoto como frágil en carga; no se ha relajado. `test:mobile-overflow` **371 visitas** sin nada cortado. Safari, en el CI.
- **DEC-38 en Inversión y Escenarios, medido:** a 195 px, con sus pestañas internas, las nueve pantallas (Inversión ×5, Escenarios ×4) **no cortan nada**. Va en su PR detrás de este (las añade a la lista que el CI mira a 195 px).
- **UND-04 (Ajustes por áreas), sin empezar a propósito:** esconder grupos por defecto toca 48 referencias de las e2e y lo que el hogar ve hoy en Ajustes; antes, una pregunta al hogar (en el resumen de esta sesión).

## Cierre de sesión — 22 de noviembre de 2026 (527): la semana del 30/11 de la undécima auditoría, publicada entera

- **«Verify and deploy Pages» 1531 en verde** (main 65f70670): publica #666 (UND-11 y UND-12; su 1529 había salido en rojo por la caída del Chromium del CI, sin relanzar) y #667 (UND-17 y UND-06). «Published availability» **396 en verde**, lanzada a mano.
- **#668 (UND-13)** con su CI en verde a la primera, Safari incluido: marcado listo y fusionado comprobada la cabeza 59b3cb68, **main e78b6786**. «Verify and deploy Pages» **1533 en verde**: UND-13 en el sitio. «Published availability» lanzada a mano a las 18:23; su resultado lo anota la entrada siguiente.
- **En el sitio desde hoy:** el plan óptimo v2 (UND-11 y UND-12), ocultar cifras (UND-17), el indicador por área de Hoy (UND-06, activo desde el 7/12) y el kit para hablar con la entidad (UND-13). Con UND-01, UND-02, UND-23, UND-26 y DEC-29 (semana del 23/11), las dos primeras semanas de la undécima auditoría (§6) quedan hechas.
- **Propuestas de Claude que el hogar no ha contestado todavía:** la puerta de UND-06 hasta el 7/12; el rendimiento equivalente de una quita sin cuota como lo perdonado entre lo pagado (66,7 % en el ejemplo de la ficha, no 40 %); que UND-17 emborrone todos los campos numéricos, no solo los de importe.
- **Siguiente, pendiente de que el hogar lo pida:** la semana del 7/12 (UND-04, Ajustes por áreas; UND-08, «¿Me lo puedo permitir?»; DEC-38 en Inversión y Escenarios).
- **Validación:** solo cambia este documento; `npm test` **6.896/6.896** en la rama rehecha desde main.

## Cierre de sesión — 22 de noviembre de 2026 (526): UND-13, kit para hablar con cada entidad; despliegue 1529 en rojo (Chromium del CI se cae al arrancar)

- **«Verify and deploy Pages» 1529 (main 2fef2fbf, #666) en rojo: no publicó.** Falló 1 de 345 e2e, «DEC-22 · con el diseño de siempre se queda en Hoy, sin errores», que no toca #666. **Causa:** el Chromium del CI se cayó al arrancar (`Received signal 11 SEGV_MAPERR` en el proceso de la GPU, tras «InitializeSandbox() called with multiple threads in process gpu-process») y la prueba acabó con «browserContext.close: Test ended». Es un fallo del navegador del ejecutor, no de la app: la misma prueba pasó en el CI de #666 y en el de #667, y no hay código que arreglar. **No se relanzó.** #666 se publica con el despliegue de #667, como en el 1518.
- **#667 (UND-17 y UND-06)** con su CI en verde a la primera, Safari incluido: marcado listo y fusionado comprobada la cabeza e26dd910, **main 65f70670**. Su despliegue publica #666 y #667: lo anota la entrada siguiente.
- **UND-13, kit para hablar con cada entidad** (`kit-entidad-ui.js`, nuevo; DEC-26): «Kit para la entidad» en cada fila de Deuda › Contratos abre una hoja con:
  - los datos del contrato;
  - qué pedir según el estado: siempre el certificado de deuda con el desglose (capital, intereses ordinarios, de demora, comisiones y gastos) y el cuadro de pagos; con impago, cuánto aceptarían para cancelarla y un plan de pagos; al día, cuánto cuesta amortizar antes; tarjeta, los intereses y la TAE de cada periodo; al terminar, la carta de saldo cero y la baja de los ficheros;
  - un guion para la llamada y una carta con los datos del contrato y **huecos para lo personal** (la app no pone nombres ni DNI en ningún papel);
  - «Imprimir» (solo la hoja, sin `:has()`, como el informe de la Renta), «Copiar la carta» y el seguimiento «Lo hemos pedido» / «Lo hemos recibido», con fecha, en este navegador (fuera de la copia, como «lo he pedido» de XPR-11). El medidor los cuenta: es la métrica de la ficha. **Nada se envía.**
- **Versiones:** `kit-entidad-ui.js` a `20261122und13`; `views/deuda.js` (en el mapa de `app.js`), `styles.css`, `medidor-utilidad.js` y `novedades.js` a `20261122und13`.
- **Pruebas:** `tests/und13-kit-entidad.test.cjs` (5), nueva; e2e a 1280 y 390 px `@safari` (abre, apunta el pedido, imprime solo la hoja, devuelve el foco, se recuerda, medidor); axe del kit en claro y oscuro.
- **Validación:** el código de esta rama es **idéntico** al árbol validado en local con UND-17 y UND-06 (`git diff` solo en documentación): `npm test` 6.896/6.896, lint y typecheck; batería en navegador **517/519**, los 2 fallos en mi e2e de UND-13 (esperaba «1 contratos dados de alta»; la app dice «Un contrato dado de alta.»), corregida y **2/2**; `test:mobile-overflow` **371 visitas** sin nada cortado. Safari, en el CI.
- **Con esto, la semana del 30/11 de la undécima auditoría queda hecha** (UND-11, UND-12, UND-13, UND-17 y UND-06). Lo siguiente es la del 7/12: UND-04 (Ajustes por áreas), UND-08 («¿Me lo puedo permitir?») y DEC-38 en Inversión y Escenarios.

## Cierre de sesión — 22 de noviembre de 2026 (525): UND-17 (ocultar cifras) y UND-06 (indicador por área de Hoy, activo desde el 7/12)

- **Publicado de antes:** «Verify and deploy Pages» **1527 en verde** (main 13d4b69f, #665: UND-01 en el sitio); «Published availability» **395 en verde**, lanzada a mano. #666 (UND-11 y UND-12) con su CI en verde a la primera, Safari incluido: marcado listo y fusionado comprobada la cabeza d20057f6, **main 2fef2fbf**. Su despliegue, en curso al escribir esto: lo anota la entrada siguiente.
- **UND-17, ocultar cifras con un toque** (`ocultar-cifras.js`, nuevo; DEC-36):
  - un ojo en la cabecera (en el móvil, a la izquierda de «Menú»; en el escritorio, junto al nombre de la app), interruptor con `aria-pressed` y nombre fijo («Ocultar las cifras»);
  - no hay un único formateador de importes (`money()` y una treintena de formatos propios), así que se tapa el texto ya pintado: todo lo que tiene forma de importe en euros pasa a «••• €», también en los gráficos (sin las cifras del eje) y en `aria-label`, `title`, `aria-valuetext` y `placeholder`; un MutationObserver tapa lo que se pinta mientras está activo. Al volver a tocarlo, se restaura y se repinta;
  - los campos numéricos (todos, no solo los de importe), borrosos mientras no se usan; al tocarlos para escribir se ven;
  - se recuerda en el dispositivo y no viaja en la copia (como el tema). **No es seguridad:** porcentajes, fechas y descargas siguen con sus cifras;
  - medidor: «Ocultar cifras» (ocultar = acción, volver a enseñar = descarte).
- **UND-06, indicador por área de Hoy** (`hoyV2IndicadoresDe`): Mes, número de partidas por encima de lo previsto (rojo, regla del hogar); Caja, punto rojo con avisos de la previsión a 30 días (FX-41); Seguimiento, decisiones abiertas (número, sin rojo); Patrimonio y deuda no lleva. El texto va en el nombre de la pestaña («Caja, un aviso de caja en los próximos 30 días»). El medidor cuenta las aperturas de un área con indicador, para compararlas con las vistas de UND-23.
  - **Puerta de fecha, decisión mía que el hogar puede deshacer cambiando una fecha (`HOY_V2_INDICADORES_DESDE`):** activo desde el **7/12**. Con indicadores antes, la revisión de las áreas a las dos semanas (UND-23, desde el 22/11) mediría qué áreas abre el indicador y no cuáles busca el hogar; y la semana del 30/11 ya tiene su cambio de Hoy (DEC-23, ESTADO §8.7).
- **Versiones:** `ocultar-cifras.js` a `20261122und17`; `styles.css`, `medidor-utilidad.js` y `novedades.js` a `20261122und17`; `views/hoy-v2.js` y `tema-v2.css` a `20261122und06`. Las pruebas que las comprueban, ensanchadas. El bloque nuevo de 195 px usa `@media (width < 260px)` (lo mismo que `max-width: 259px`): la prueba de DEC-38 lee el último bloque de 259 px.
- **Pruebas:** `tests/und17-ocultar-cifras.test.cjs` (4) y `tests/und06-indicador-area.test.cjs` (5), nuevas; e2e de UND-17 (tapa, sigue tapando otra pantalla, se recuerda, vuelve, medidor) a 1280 y 390 px `@safari`; e2e de UND-06 antes y después del 7/12 a 1440 y 390 px `@safari`; axe de los indicadores y del ojo (puesto y sin poner) en claro y oscuro.
- **Validación:** sobre el árbol con UND-17, UND-06 y UND-13 juntos (worktree aparte): `npm test` 6.896/6.896, lint y typecheck; batería en navegador (e2e, a11y y perf-screens en Chromium): **517/519**, los 2 fallos en la e2e de UND-13 (esperaba «1 contratos dados de alta»; la app dice «Un contrato dado de alta.»), corregida y **2/2**; `test:mobile-overflow` **371 visitas** sin nada cortado. Sobre esta rama (solo UND-17 y UND-06, rehecha desde main): `npm test` **6.891/6.891** (+9), lint y typecheck; las de Hoy por áreas, UND-17, UND-06, XGO-01, UND-01 y DEC-23 en e2e y a11y: **22/22**. Safari, en el CI.
- **Detrás:** UND-13 (kit para hablar con la entidad), validado, en su PR cuando se fusione este. `docs/traspasos/2026-11-22_traspaso-2.md`: el traspaso de esta conversación a las 13:10 UTC.

## Cierre de sesión — 22 de noviembre de 2026 (524): UND-11 y UND-12, plan óptimo v2 (quitas dentro del cálculo y la liquidez mes a mes)

- **Publicado de antes:** «Verify and deploy Pages» **1525 en verde** (main 9856a114, #664: DEC-29, UND-02, UND-23 y UND-26 ya en el sitio); «Published availability» **394 en verde**, lanzada a mano. #665 (UND-01) con su CI 1526 en verde, Safari incluido: marcado listo y fusionado comprobada la cabeza 9dd02ee0, **main 13d4b69f**. Su despliegue, el 1527, en curso al escribir esto (e2e ya en verde): lo anota la entrada siguiente.
- **El hogar:** «empieza» con el traspaso del 22/11: tras #665, la semana del 30/11 de la undécima auditoría (§6). Esta es la primera de sus entregas.
- **UND-12, la liquidez mes a mes** (`liquidityPlan` en `canonical-debt-optimal-plan.js`):
  - «Al mes» pasa a «Lo que permita la previsión (sin bajar del suelo)», por defecto, o «Un importe fijo» (escribir un importe lo elige);
  - cada mes pone lo que sobra ese mes en la previsión mensual (los meses en negativo ponen 0), siempre que lo puesto hasta entonces no deje **ningún** mes, ni ese ni los siguientes, por debajo del suelo de Hoy. La liquidez de hoy no se toca: es la del pago inicial;
  - se compara con **el importe fijo más alto que tampoco baja del suelo** (la v1 con la misma liquidez mínima, la métrica de la ficha) y se dice cuál sale mejor, también si gana el fijo;
  - los tramos dicen el mínimo, el máximo y el total de cada uno; si la previsión ya baja del suelo sin poner nada, se avisa.
- **UND-11, quitas dentro del cálculo** (`settlements` en `canonical-debt-payoff-path.js`; NTC-05, mismo motor):
  - «Ofertas de quita», plegable, una casilla por contrato (recordada en el navegador y en la copia: `plan-optimo-quitas`); parte de la oferta registrada en Contratos si la hay;
  - una quita es un destino más del extra: se junta y, al llegar a lo ofrecido (o al saldo, si con las cuotas baja de ahí), la deuda se cancela; lo que faltaba es lo perdonado. Una deuda sin cuota activa entra con el saldo quieto (la convención de SVD-3);
  - se ordena por su **rendimiento equivalente** (`settlementYield`): con cuota, la tasa a la que pagar la quita vale las cuotas que quedan (exacta); sin cuota, lo perdonado entre lo pagado. **Me aparto del texto de la ficha:** decía que un 40 % de quita sobre 1.000 € «vale como una deuda al 40 %»; lo que se compara es dónde rinde más cada euro puesto, y son 400 € por 600 €: un 66,7 %;
  - el pago inicial puede ir a la quita; «Lo que os ahorráis» = intereses + lo perdonado; si las cuotas dejan la deuda por debajo de lo ofrecido antes de juntarlo, se dice que no perdona nada;
  - **no propone ni acepta nada** (decisión 6): enlaza a Ofertas › Simulador visual, que tiene su «Qué ocurrirá».
- **XGO-01:** Deuda › Plan pasa de 8 a 9 plegados (el de las quitas); los titulares no cambian. Manifiesto al día.
- **Versiones:** los dos motores, `camino-deuda-ui.js` y `camino-deuda.css` a `20261122und11`; `novedades.js` y `app.js` (la clave nueva en la copia) a `20261122und11`, con las 28 pruebas que comprueban la de `app.js`.
- **Pruebas:** `tests/und11-und12-plan-optimo-v2.test.cjs` (8), nueva; e2e «UND-11 y UND-12» a 1280 y 390 px `@safari`, con paridad de motor y la comprobación de que ningún mes baja del suelo.
- **Validación:** `npm run verify` en verde: `npm test` **6.882/6.882** (+8), lint y typecheck. Batería en navegador (e2e, a11y y perf-screens en Chromium, `dist` y servidor nuevos): **505/508** en 30,1 min. Los 3 fallos, de este cambio: el inventario de XGO-01 (el plegable nuevo) y mi e2e nueva a los dos anchos, que esperaba un espacio normal antes del «€» (es duro). Corregidos y repetidos: **3/3**. `npm run test:mobile-overflow`: **371 visitas** sin nada cortado. Safari, en el CI.
- **Lo siguiente, ya hecho en local y validado por separado:** UND-17 (ocultar cifras) con UND-06 (indicador por área, activo desde el 7/12), y UND-13 (kit para hablar con la entidad), cada uno en su PR detrás de este.

## Cierre de sesión — 22 de noviembre de 2026 (523): UND-01, pruebas de arranque en caliente

- **Qué:** `tests/helpers/arranque-en-caliente.cjs` (`arrancarEnCaliente(page)`) deja un estado sintético con la forma del dato real y vuelve a abrir la app con lo guardado y nada en memoria. El estado:
  - dos contratos dados de alta por «varios a la vez», con los de ejemplo ocultos;
  - seis meses de movimientos (nómina, súper y luz) y un apunte a mano.
  La e2e «UND-01 · Arranque en caliente» recorre, a 1280 y a 390 px `@safari`, **9 pantallas v2**: Hoy (cifra, gráfico y la previsión diaria con filas), Movimientos (los 19 movimientos guardados y la bandeja), Plan › Mes, Plan › Previsión, Cierre, Deuda › Plan (plan óptimo y camino, titular sin «sin fecha estimable»), el simulador visual, Registrar › Importar y Deuda › Contratos. En cada una, sin «No he podido recalcular» y sin errores de página.
- **Por qué:** todas las pruebas en navegador arrancaban sin nada guardado, y el gráfico de Hoy estuvo once días perdido. Solo fallaba al volver a abrir la app con datos.
- **Métrica de la ficha:** pantallas v2 con prueba en caliente / total = **9 / 11**. Quedan Clasificar (diálogo sobre Movimientos) y el Repaso semanal (diálogo con puerta de semana), que piden su propio estado.
- **Lo que enseñó al escribirla:** con movimientos sin clasificar, Movimientos v2 abre por la bandeja y no por la lista de días. No es un fallo: la e2e comprueba lo que de verdad sale.
- **Publicado de antes:** #664 (DEC-29, UND-02, UND-23, UND-26) con su CI en verde, Safari incluido. Fusionado comprobada la cabeza 948fce31: main 9856a114. Su despliegue estaba en curso al escribir esto: **lo comprueba la siguiente conversación** (el hogar continúa desde otra cuenta).
- **Validación:** `npm test` **6.874/6.874** y lint en verde (solo cambian pruebas y documentación; ninguna pantalla). La e2e «UND-01 · Arranque en caliente», en local en Chromium: **2/2** (1280 y 390 px). Safari, en el CI.

## Cierre de sesión — 22 de noviembre de 2026 (522): DEC-29, UND-02, UND-23 y UND-26 (fiabilidad de la undécima auditoría)

- **Publicado de antes:** #663 (Safari repintaba la sección al desplazarse) con su CI en verde, Safari incluido. Fusionado comprobada la cabeza 08c83c08: main 62ed19fc. **«Verify and deploy Pages» 1523 en verde:** se publican por fin #661, #662 y #663. «Published availability» **392 en verde**, lanzada a mano.
- **El hogar:** «Sigue». Siguiendo el orden de la undécima auditoría (§6, semana del 23/11: fiabilidad), van las cuatro tareas acotadas. UND-01 (pruebas de arranque en caliente, M) queda para su propio PR.
- **DEC-29, Deuda › Plan sin contradicción** (`deudaRutaTitulo`, `deudaRutaSubtitulo` en `views/deuda.js`):
  - con deudas sin cuota, ya no dice «Sin deuda en oct 2029 · queda deuda sin cuota activa», sino «Libre de las deudas con cuota en oct 2029 · falta 1 sin cuota»;
  - sin ninguna cuota activa: «Sin fecha: ninguna deuda tiene cuota activa (faltan N sin cuota)»; fuera del horizonte: «Libre de deuda más allá del horizonte del plan»;
  - el subtítulo deja de decir «0 € de coste total ejecutado» cuando la ruta no cuesta nada.
- **UND-02, «No he podido dibujar…» en lugar del hueco:** si el gráfico de la previsión de Hoy no sale (motor diario sin filas, fechas fuera de su tramo), Hoy enseña «⚠ No he podido dibujar la previsión de estos días» y «Recalcular», que rehace la previsión diaria y repinta. Antes, un fallo y un «sin datos» se veían igual. En el medidor: «Hoy · No he podido dibujar la previsión» (días en que salta y veces «Recalcular»); el objetivo es 0.
- **UND-23, las áreas de Hoy en el medidor:** una función por área (Hoy, Mes, Caja, Patrimonio y deuda, Seguimiento). Vista = días en que se abrió el área; acción = lo que se hizo desde ella. Con la revisión de las dos semanas, el área que no se abra se funde en otra. **No se mide el tiempo en cada área:** haría falta un reloj por área y no cambia esa decisión.
- **UND-26, fallos sin datos:** los errores de JavaScript de este navegador, contados por fichero de la app y mes (`views/hoy-v2.js`, `app.js`…). Nunca se guarda el mensaje, que puede llevar datos. Se escucha desde que carga el medidor (antes que `app.js`), para contar también el arranque. Ajustes › Uso de la app añade la fila «Fallos de la app».
- **Versiones:** `views/hoy-v2.js`, `medidor-utilidad.js`, `tema-v2.css` y `novedades.js` a `20261122und`; `views/deuda.js` a `20261122dec29`. Las pruebas de versiones aceptan las nuevas.
- **Pruebas:**
  - `tests/dec29-ruta-sin-contradiccion.test.cjs` (4) y `tests/und23-und26-medidor.test.cjs` (4), nuevas;
  - e2e de UND-02 en «Hoy por áreas»: sin filas, el aviso; con «Recalcular», el gráfico vuelve y el medidor lo cuenta.
- **Validación:** `npm test` **6.874/6.874** (+8), lint y typecheck en verde. `npm run test:mobile-overflow` sobre un `dist` nuevo: **371 visitas** sin nada cortado. Batería en navegador (e2e, a11y y perf-screens en Chromium, servidor y `dist` nuevos): **503 pasan y 1 falla, la e2e nueva de UND-02**. Detectó un fallo real: «Recalcular» no volvía a dibujar nada, porque `render()` solo recalcula si cambia la firma del modelo (`simulationSignature`) y no se borraba. Ahora se borra. Repetidas aparte las de Hoy (áreas, cambios 1 y 2, FX-01, DEC-20, DEC-23, XGO-02) en e2e y a11y: **26/26**. Safari, en el CI.

## Cierre de sesión — 22 de noviembre de 2026 (521): Safari repintaba la sección entera al desplazarse (despliegues 1518 y 1521 en rojo)

- **Publicado de antes:** #662 (lo que dejó #658 y el primer arreglo del 1518) con su CI en verde, Safari incluido. Fusionado comprobada la cabeza 352183cc: main dfa50159. #658 se cerró sin fusionar, con un comentario.
- **«Verify and deploy Pages» 1521 en rojo, otra vez en Safari a 390 px: no publicó.** Ni #661 ni #662 están en el sitio todavía. Dos pruebas distintas de las del 1518:
  - FX-01 (Previsión): el resumen de la banda no se quedaba quieto en 60 s;
  - la de D-N27 (Contratos): el plegable «dar de alta varios» se cerraba solo y el cuadro de texto nunca llegaba a verse.
  La misma cabeza había pasado en el CI del PR una hora antes.
- **Causa raíz** (el arreglo del 1518 trataba solo un síntoma): `app.js` repintaba entera la sección activa en cada `resize` de la ventana. En el móvil, Safari lanza `resize` cuando su barra se esconde o aparece al desplazarse, y solo cambia el alto. Cada desplazamiento rehacía la pantalla: los plegables se volvían a crear cerrados y lo que se iba a tocar se movía. Tres pantallas distintas con el mismo síntoma, y solo en WebKit. **Para el hogar, en un iPhone, era un fallo real:** al desplazarse se cerraban los plegables abiertos y la pantalla daba saltos.
- **Arreglo:** solo se repinta si cambia el **ancho** (`resizeChangesLayout`/`handleWindowResize`). Lo que depende del tamaño (gráficos, tablas, el menú del móvil) depende del ancho. La e2e de D-N27 pasa a 60 s: dos recargas y el alta de tres contratos superan 30 s en Safari. `app.js` a `20261122resize`. **No se relanzó para conseguir el verde.**
- **El arreglo del 1518 sigue:** el `scroll-margin-top` evita que el foco quede bajo la cabecera fija (WCAG 2.4.11), y la activación por teclado de la e2e sigue siendo válida.
- **Pruebas:** `tests/resize-solo-ancho.test.cjs` (2), nueva.
- **Validación:** `npm test` **6.866/6.866** (+2) y lint en verde. Batería en navegador en local (e2e, a11y y perf-screens en Chromium, con servidor y `dist` recién construidos): **503/503** en 26,7 min. En Chromium no se reproduce (no esconde barra al desplazarse); la lectura en Safari es la de este CI.

## Cierre de sesión — 21 de noviembre de 2026 (520): lo que dejó #658 (otra conversación), portado y publicado desde aquí

- **Publicado de antes:** #661 (D-N23, D-N27 y D-N28) con su CI en verde a la primera (59 min, Safari incluido), fusionado comprobada la cabeza 857e919f: main 0551b53a. **Su despliegue, el 1518, en rojo: no publicó.** Falló en Safari una sola prueba, la e2e de D-N28 a 390 px: al pulsar «Ofertas», el toque caía cada vez en otro elemento (la cabecera fija, el subtítulo, «Contratos →»). En el CI del PR había pasado con la misma cabeza: una carrera de WebKit. Causa: al abrir `#deuda-ruta`, el navegador desplaza hasta la sección y deja la fila de pestañas arriba, bajo la cabecera fija de 70 px, mientras Ruta acaba de pintarse. **No se relanzó para conseguir el verde.** Arreglo en este PR: las filas de pestañas de Deuda dejan 88 px arriba al desplazarse o recibir el foco (`scroll-margin-top`; también es WCAG 2.4.11, el foco no queda tapado), y la e2e activa las pestañas con el teclado (el mismo enlace, sin depender de un punto que se mueve). `camino-deuda.css` a `20261121dn28b`. Lo de #661 se publica con este PR.
- **El hogar:** «Todo lo que esté pendiente de otras conversaciones hazlo tú». Lo único abierto era #658 (borrador, sin la main de #660), con lo que #659 no cubría. Se porta a esta rama, que ya llevaba #661, y **#658 se cierra sin fusionar** al publicarse este; su trabajo queda aquí.
- **Qué trae, tal cual lo hizo aquella conversación** (no se ha cambiado nada; se ha comprobado de nuevo):
  - **DEC-22, el foco sin opener:** si el enlace del aviso del domingo abría el repaso antes de que Hoy pintara su entrada, no había opener y, al cerrar, el foco se quedaba en `<body>`, también con el reintento de #659. El repaso abierto desde el enlace va marcado «encima de Hoy» (`repasoV2Open(…, { desdeHoy: true })`). Hacen falta las dos defensas;
  - **Ajustes a 195 px:** el índice deja de ir fijo arriba (a 195 × 422 px medía 439 px y tapaba la pantalla entera al bajar);
  - **Plan › Mes a 195 px:** cada partida y cada bloque, en una columna (el nombre se montaba sobre su importe y la nota salía a una palabra por línea);
  - **la fila «Ahorro» de Plan › Mes:** su explicación salía pegada al nombre y en negrita («AHORROmeta del plan…»), a cualquier ancho. Va como «Financiaciones»;
  - **`docs/traspasos/2026-11-21_traspaso.md`**, el traspaso de aquella conversación. Su pendiente 1 (fusionar #658) queda cumplido aquí.
- **Versiones:** `styles.css` y `tema-v2.css` a `20261121d658`; `views/repaso-v2.js` a `20261121foco2`. Las pruebas de versiones aceptan las nuevas.
- **Una advertencia que deja el traspaso, contrastada:** #660 (Hoy por áreas) **sí se saltó «un cambio de Hoy por semana»** (ESTADO §8.7): las semanas del 23/11 y del 30/11 ya tenían el suyo (FX-41 y DEC-23). Fue una petición directa del hogar, así que se publicó, pero en dos semanas entran tres cambios de Hoy. Lo de «nada de Deuda hasta D-N16» no aplica: D-N16 ya está contestada («la foto real de la deuda es los contratos que subí»).
- **Pruebas:** de #658, las de DEC-22 (+1) y DEC-38 (+1) y dos e2e (Plan › Mes y Ajustes a 195 px; el foco sin entrada pintada, a 390 px `@safari`).
- **Validación:** `npm test` **6.864/6.864** (+2) y lint en verde. Batería en navegador en local (e2e, a11y y perf-screens en Chromium, con un servidor arrancado por la propia batería y su `dist` recién construido): **503/503** en 26,7 min, con las dos e2e de #658. Safari, en el CI.

## Cierre de sesión — 21 de noviembre de 2026 (519): D-N23, D-N27 y D-N28 decididas y hechas (el acuerdo sustituye a la cuota desde su mes; el plan óptimo pregunta antes de empezar por la más pequeña; Deuda en tres pestañas)

- **Publicado de antes:** #660 (Hoy por áreas, plan óptimo, undécima auditoría) fusionado: main af7e33d7. «Verify and deploy Pages» **1516 en verde**; «Published availability» lanzada a mano después.
- **El hogar contestó las tres decisiones de la undécima auditoría:** D-N23 «ok» (el criterio realista); la de la bola de nieve, «ok, pero me preguntas antes y poder modificar»; la de Deuda en tres pestañas, «Sí».
- **Renumeradas:** la undécima auditoría llamó D-N24 y D-N25 a las dos nuevas, pero esos números ya eran de privacidad (19/11: el repositorio privado y los nombres en Ajustes). Pasan a ser **D-N27** (bola de nieve) y **D-N28** (tres pestañas), y así constan en la propuesta (§5.4), el backlog y el código.
- **D-N23, el realista** (`docs/SVD_DISENO.md` §14.1):
  - **El plan:** un acuerdo aceptado con la entidad (SVD-3, `svdAcuerdo`) deja de restar la cuota de hoy desde el propio mes del acuerdo, no desde el siguiente (`debtReliefStartIndex` en `app.js`). El mismo inicio usan el detalle de la decisión, el detalle de Deuda (`views/debt-control.js`), la hoja «Qué ocurrirá» (`deuda-simulador-puente.js`, que ya lo dice así) y el motor canónico de decisiones (`canonical-decisions.js`). Las demás decisiones de deuda del plan siguen como siempre.
  - **Escenarios:** la estrategia guardada desde el simulador lleva `planificacion.cuotaMesCambio: "sustituye"`, un campo opcional nuevo del esquema; sin él, o con «se-paga», todo sigue igual. El motor (`buildContractSchedule`) empieza lo nuevo el propio mes. Las estrategias guardadas antes se leen con el criterio nuevo sin reescribirlas (`escenarioMotorSavedCriterio`).
  - **Paridad:** la prueba de SVD-4 pasa de «el escenario paga exactamente una cuota de hoy más» a **la misma serie, mes a mes**, en quita, refinanciación e híbrido. El mensaje al guardar ya no avisa de una diferencia que no hay: «En Previsión sale la misma liquidez que aquí».
  - **Lo que cambia en vuestras cifras:** con un acuerdo ya aplicado, la previsión sube una cuota de hoy el mes del acuerdo (deja de pagarse dos veces ese mes). Queda desbloqueado, sin hacer, pasar el simulador al motor de Ruta (SVD-6).
- **D-N27, la bola de nieve se pregunta:**
  - el plan óptimo enseña la avalancha mientras no se elija orden;
  - si la bola de nieve cuesta como mucho el margen más y salda antes la primera deuda, sale una pregunta («¿Empezáis por la más pequeña?») con lo que cuesta y cuántos meses antes salda la primera, y dos botones;
  - el orden elegido se recuerda (y viaja en la copia: `plan-optimo-orden`) y se cambia en «Orden»;
  - el margen (de entrada 3 % o 150 €) se edita en «Cuándo os pregunta si empezar por la más pequeña» (`plan-optimo-margen`).
  `canonical-debt-optimal-plan.js` ya no elige la bola de nieve: devuelve `sugerencia`, `pregunta` y `chosen`, y admite `strategy` y `tolerance`.
- **D-N28, Deuda en tres pestañas:**
  - arriba, **1 Plan · 2 Contratos · 3 Ofertas**; Plan es la de Ruta;
  - dentro de Ofertas, una segunda fila sin número con Comparar, Préstamo y el simulador visual;
  - las cinco pantallas siguen siendo propias, con su hash: los enlaces de siempre llevan a su sitio y **no se retira nada**;
  - cabeceras «Deuda · Plan» y «Deuda · Ofertas · …»; el recorrido Anterior/Siguiente sigue el orden nuevo; el menú lateral no cambia.
- **Lecciones de esta sesión:**
  - **El servidor de las pruebas en navegador se reutiliza** (`reuseExistingServer`). Al parar una batería, su servidor siguió vivo con el `dist` de las 19:51, y la batería siguiente y `test:mobile-overflow` probaron esa construcción vieja, sin D-N28. Se paró todo, se reconstruyó y se repitieron las dos. Antes de una batería: ningún `serve-dist` vivo, o `npm run build:site` justo antes.
  - Una comprobación a 195 px hecha a mano destapó un fallo en mi propia e2e de D-N27: el alta en bloque no reconoce el tipo «coche». Ahora es «préstamo».
- **Pruebas:**
  - `tests/d-n23-cuota-mes-acuerdo.test.cjs` (4), nueva;
  - `tests/svd4-paridad-escenario.test.cjs`, rehecha (6: paridad exacta, el criterio de siempre sin la marca y el esquema);
  - `tests/plan-optimo-deuda.test.cjs` (7, +2);
  - pestañas de Deuda y NAV-4, rehechas;
  - e2e nuevas: «pregunta antes de empezar por la más pequeña» y «D-N28 · Deuda en tres pestañas», las dos a 390 px (`@safari`) y a 1280; las de SVD-3/SVD-4 y Préstamo, al día.
  - Versiones a `20261121dn23` (motores de escenarios, adaptador, decisiones, `escenarios-ui.js`, el puente, `app.js` y `views/debt-control.js`), `20261121dn27` (el motor del plan óptimo) y `20261121dn28` (`views/deuda.js`, `camino-deuda-ui.js`, `camino-deuda.css` y `novedades.js`).
- **Validación:** **`npm run verify` en verde, por partes** (las 6.862 unitarias, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke; +8). `npm run test:mobile-overflow` sobre un `dist` recién construido: **371 visitas** sin nada cortado. Además, a mano a 195 px: el plan óptimo con la pregunta y el margen abiertos, y las tres pantallas de Ofertas, sin nada fuera.
  - **Batería en navegador** (e2e, a11y y perf-screens en Chromium): **496 pasan y 5 fallan, todas de este cambio**:
    - el inventario de titulares (XGO-01) ya no llegaba a Préstamo ni al simulador, porque su recorrido solo seguía la primera fila de pestañas. Ahora sigue también la de Ofertas. El manifiesto solo cambia de orden, más un plegable nuevo en Plan (el del margen; los plegables no tienen techo);
    - la e2e de D-N28 esperaba `aria-current="true"` en Comparar, que es la propia dirección de Ofertas (`"page"`);
    - las dos de D-N27 usaban el tipo «coche», y tras recargar el plegable del margen vuelve cerrado.
  - **Repetidas aparte** sobre una construcción nueva: lo de Deuda, Escenarios, SVD, WP-19 y XGO-01, en e2e y a11y: **67/67** y luego **4/4**.
  - **Lo que esa pasada mezcló:** también lancé el proyecto `safari`. Sus 88 pruebas no arrancan aquí (no hay WebKit en el contenedor), y la lectura en Safari es la del CI.
- **Sin tocar, de otra conversación:** #658 (el foco de DEC-22 sin opener, Plan › Mes y el índice de Ajustes a 195 px, la fila «Ahorro») sigue abierto en borrador, sin la main de #660 incorporada. No es mío y no lo toco: si al fusionar este se quiere integrar, que lo diga el hogar.

## Cierre de sesión — 21 de noviembre de 2026 (518): Hoy por áreas; plan óptimo de saldo en Deuda › Ruta; undécima auditoría

- **Publicado de antes:** #659 (DEC-38 tandas 3 a 5, el gráfico de Hoy, el foco del repaso en Safari) con su CI en verde a la primera (66 min, Safari incluido), comprobada la cabeza 3a170e2a: main 96088460. Su despliegue, en curso al escribir esto, publica también #657 (el 1507 no publicó).
- **El hogar:** «La pantalla llamada Hoy ha perdido su gráfico y su detalle de mes… tiene muchos datos interesantes, pero están todos en una sola página… ¿Podemos agruparlo por áreas temáticas, como en Deuda?», «Sigue analizando la app de manera crítica… propón nuevas mejoras y features… revisa del backlog anterior lo no implementado» y «Quiero seguir con un plan optimizado de saldo de deuda».
- **Hoy por áreas:** cinco pestañas bajo la cabecera, accesibles (`tablist`, flechas, Inicio y Fin), con el aspecto de las de Deuda **sin número** (no es un recorrido en orden):
  - **Hoy**, la de entrada: cifra con su gráfico, «Decidir esta semana», repaso, y en la columna el mes y la deuda con «Detalle del mes ›» y «Patrimonio y deuda ›»;
  - **Mes:** la barra del mes, las tres partidas que más se desvían (las de Cierre), «El mes en una línea» (ingresos, previsto, real, desviación, sin clasificar, irá a ahorro) y el presupuesto y objetivos del mes. Es el «detalle de mes» que el hogar echaba en falta, que solo salía con «Ver todo el detalle»;
  - **Caja:** hasta el siguiente ingreso, meses a vigilar y el seguimiento predictivo;
  - **Patrimonio y deuda:** la tarjeta de deuda, las cifras de deuda, capacidad, reserva y riesgo, y la salud financiera;
  - **Seguimiento:** decisiones abiertas, qué cambió, próximos hitos, lectura del hogar, señales y la vista por titular.
  El área dura lo que la pestaña del navegador (`sessionStorage`). Cambiar de área no cuenta como acción en el medidor. **No se retira nada:** las áreas reparten por CSS bloques de la Hoy de siempre, y «Ver todo el detalle» sigue enseñándolo todo. Una trampa anotada en el CSS: `.home-context-layout` también lleva la clase `.home-layout`.
- **De paso, un fallo que ya existía:** en el móvil, las filas de «Decisiones abiertas» (sin número) cedían su columna de 34 px al texto, que salía letra a letra. Una columna, en los dos temas.
- **Plan óptimo de saldo**, en Deuda › Ruta encima de «Camino a deuda cero»:
  - lo que se pone al mes (de entrada, la capacidad libre) y un pago inicial opcional;
  - orden recomendado con su porqué: la avalancha, salvo que la bola de nieve cueste ≤ 3 % o 150 € más y salde antes la primera deuda;
  - libre de deuda frente a hoy, intereses ahorrados, primera deuda saldada y los tramos, con las cuotas liberadas redirigidas.
  `canonical-debt-optimal-plan.js` es un orquestador puro sobre el motor del camino (NTC-05), no un motor nuevo. Propone, no ejecuta.
- **XGO-01:** Deuda › Ruta pasa de 7 a 8 titulares. Excepción escrita en `docs/gobierno/superficie.json`, con la condición de retirarla si el camino se funde en el plan (UND-15).
- **Undécima auditoría** (`docs/PROPUESTA_UNDECIMA_AUDITORIA_2026-11-21.md`, propuesta):
  - **fiabilidad silenciosa:** todas las pruebas en navegador arrancan sin nada guardado, y la app esconde un cálculo fallido en lugar de avisar;
  - **arquitectura:** el patrón de áreas, para Ajustes e Inversión;
  - **Deuda:** seis superficies para una sola pregunta;
  - **medición:** se mide, pero no decide.
  Repasa las 31 funciones abiertas de la décima, propone 26 nuevas (UND-01 a UND-26) y da la hoja de ruta del plan óptimo (v2: quitas y liquidez mes a mes; v3: seguimiento; v4: préstamo dentro del cálculo y Deuda en tres pestañas). **Decisiones que pide:** D-N23 (sigue abierta), D-N24 (la tolerancia de la bola de nieve) y D-N25 (Deuda en tres pestañas).
- **Pruebas:** `tests/hoy-por-areas.test.cjs` (5) y `tests/plan-optimo-deuda.test.cjs` (5), nuevas; e2e «Hoy por áreas» (a 390 `@safari` y 1440, teclado, y el gráfico tras guardar y recargar) y «plan óptimo de saldo» (a 390 `@safari` y 1280, con paridad de motor); axe de las pestañas y del área Mes en claro y oscuro. ARQ-3 pasa de 134 a 135 `canonical-*.js`. Versiones: `views/hoy-v2.js`, `tema-v2.css`, `styles.css` y `novedades.js` a `20261121areas`; `camino-deuda-ui.js`, `camino-deuda.css` y el motor a `20261121plan`; `views/deuda.js` a `20261121plan`. Las pruebas que comprueban versiones aceptan las nuevas.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **6.854/6.854** (+11). Batería completa en local, antes de rehacer la rama sobre main (e2e + a11y, Chromium): **492/494** en 28,6 min. Las dos que fallaron eran de este cambio y ya pasan: el inventario de titulares (la excepción) y la e2e SVD-2b, que leía la primera cifra de Ruta y ahora encuentra la del plan; lee la del camino. Rehecha la rama sobre main (conflictos solo en dos pruebas de versiones): e2e y a11y de Hoy por áreas, el plan, XGO-01, SVD-2b, DEC-22, DEC-23, DEC-38, el repaso y los cambios de Hoy, **48/48**. **El primer CI de #660 falló en `test:mobile-overflow`**, que no pasé en local antes de subir (un descuido). Como el CI recorre también cada área de Hoy, a 195 px la etiqueta «Cerca del umbral» de una cifra de Patrimonio y deuda se salía. Ya baja bajo su título. **El segundo CI falló igual en otra fila de la misma área** (la cifra de cada fila de la salud financiera), que en local no se salía: el CI usa otra fuente, algo más ancha. Corregida esa lista entera, y para no depender de la fuente, las áreas de Hoy se han recorrido también a 185 px: nada fuera (a 175 px queda un desborde de 2 px en Caja, fuera de lo exigido). `npm run test:mobile-overflow` en local: **371 visitas** sin nada cortado.

## Cierre de sesión — 21 de noviembre de 2026 (517): DEC-38, paso 3, tandas 3 a 5 (Plan › Mes, Cierre, Ajustes, Deuda, la cabecera y el simulador visual a 195 px); Hoy recupera su gráfico al recargar

- **Publicado de antes:** #657 (DEC-38, tandas 1 y 2) fusionado con su CI en verde a la primera (54 min, Safari incluido), comprobada la cabeza cd25ef21: main 9755b60d, mismo árbol. «Verify and deploy Pages» **1507 en rojo: no publicó.** Falló en Safari la e2e de DEC-22 (#651), ya existente: al cerrar el repaso abierto desde el enlace del domingo, el foco tenía que volver a su línea en Hoy y se quedaba en el `<body>`, también en el reintento. En el CI del PR, con la misma cabeza, pasó: era una carrera. **No se relanzó para conseguir el verde** (CLAUDE.md): WebKit devuelve el foco al elemento de antes de abrir el `<dialog>` *después* del evento `close`, y abierto desde un enlace ese elemento es el `<body>`. Corregido en este PR (`views/repaso-v2.js`): el foco se repite en la vuelta siguiente, solo si se ha quedado en el `<body>`. `views/repaso-v2.js` pasa a `?v=20261121foco`. Sin WebKit en el contenedor, la lectura en Safari es la del CI. #657 y este PR se publican juntos al fusionar este.
- **El traspaso se perdió con el contenedor:** el worktree de las tandas 3 y 4 (commit local 2a2a0d5e, sin subir) ya no existía. Se rehicieron desde el traspaso, midiendo de nuevo cada pantalla a 195 px.
- **El hogar:** «Sigue con la siguiente tanda: la cabecera y el simulador visual», además de las tandas 3 y 4 que ya estaban vistas. Las tres tandas van en este PR.
- **Qué, a 195 px (390 px con el zoom al 200 %), solo CSS y solo por debajo de 260 px:**
  - **la cabecera del móvil, de 117 a 46 px:** solo «FC» y «Menú». El nombre de la app y del plan no cabían y ocupaban más de un cuarto de una pantalla de 422 px de alto. El menú se sigue abriendo igual. En los dos temas;
  - **Plan › Mes:** la leyenda de «Sin asignar», una por línea (se quedaba en 69 px) y la fila de financiaciones en una columna (su texto se quedaba en 2 px);
  - **Cierre:** cada comprobación con el icono encima del texto, la guía plegada con su título a lo ancho, y la columna de la derecha (confianza, lo que guarda la firma y «Firmar») ya no se sale;
  - **Ajustes:** las tarjetas de «Versiones anteriores» y el panel de uso (título y etiqueta, o texto y botón, bajan de línea; se salían 20 elementos);
  - **Deuda:** las tarjetas de estrategia de Comparar (mínimo de 220 px, se salían 51 elementos), las cifras de Ruta, cada hito con su nombre a lo ancho, «Probar a 60 meses» de Préstamo, los avisos y el paso siguiente del flujo. `design-tokens.css` y `camino-deuda.css` se cargan después de `styles.css`: estas reglas llevan `section`/`main` para ganar a las suyas;
  - **el simulador visual nuevo (SVD-6):** las cuatro cifras una debajo de otra («7.500 €» se partía en «7.50 / 0 €»), el nombre del contrato y su importe, los campos y el «Mes a mes»;
  - **el simulador de siempre, dentro de su iframe (`debt-roadmap.html`):** a ese zoom el documento mide 177 px y sus rejillas de `1fr` cortaban por la derecha tarjetas, campos y cifras (medía 303 px de ancho). Una columna que sí estrecha, menos relleno, títulos que se parten y la tabla del semáforo con desplazamiento propio. El iframe pide `?v=20261121dec38d`.
- **Hoy había perdido su gráfico (lo dijo el hogar), y era un fallo, no el diseño.** Desde el 10/11 (#605) la previsión diaria se guarda compactada, sin sus filas día a día (`compactCanonicalDailyRun`). Al volver a abrir la app con el mismo plan, `refreshCanonicalDailyAudit` reutilizaba esa copia vacía. Sin filas, el gráfico de Hoy desaparecía, y con él lo demás que lee `canonicalDailyEngineRuns.*.rows` (17 sitios). En la demo no se veía porque arranca sin nada guardado. Reproducido: 3.714 filas y gráfico en la primera carga; ninguna fila ni gráfico tras guardar y recargar. Ahora la copia solo se reutiliza si trae sus filas; si no, se recalcula. Una línea de `app.js`, sin cambiar su recuento.
- **CI:** `REVISADAS_A_195` suma `plan`, `cierre`, `ajustes` y las cinco pestañas de Deuda (10 pantallas). El iframe no lo recorre el CI: lo vigila la e2e.
- **Pruebas:** `tests/dec38-paso3-195.test.cjs` (6, +3); `tests/hoy-grafico-tras-recargar.test.cjs` (2, nueva, con la función de verdad en un `vm`); e2e «la cabecera, Plan › Mes, Cierre, Ajustes y Deuda» a 195 × 422 con contratos FICTICIOS de nombre largo, el simulador nuevo y el de siempre (el documento del iframe no puede ser más ancho que el iframe). Versiones de `styles.css` y `tema-v2.css` a `20261121dec38d`, ajustadas en las seis pruebas que las comprueban.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **6.842/6.842** (+5). `npm run test:mobile-overflow` en verde (**347 visitas**, 10 pantallas a 195 px). Batería completa en local (e2e + a11y, Chromium): **485/486** en 27,3 min. La que falló es la e2e nueva: medía las cifras del simulador mientras se repintaban («Actualizando cálculos…»; ancho 0). Ya espera a verlas y mide con reintento; repetida 3 veces, 3 en verde. Tras el arreglo del foco: `npm run verify` **6.843/6.843** (+1) y, en Chromium, las e2e y a11y del repaso, DEC-22, DEC-23 y DEC-38 **34/34**.

## Cierre de sesión — 21 de noviembre de 2026 (516): DEC-38, paso 3, primeras dos tandas: Hoy, Movimientos, Previsión y Clasificar a 195 px

- **Publicado de antes:** #656 (DEC-45) fusionado con su CI en verde a la primera (70 min, Safari incluido): main 82456009. «Verify and deploy Pages» **1505** en verde, publicado a las 10:16 UTC; «Published availability» **388** (lanzada a mano a las 10:21, tras publicarse) en verde. DEC-45 está en el sitio.
- **El hogar:** «Sigue con DEC-38, empezando por Hoy y Movimientos» y, después, «Sigue con la siguiente tanda: Clasificar y Previsión». Las dos tandas, en este PR: son la misma entrega.
- **Qué:** a 195 px (un móvil de 390 px con el zoom de la página al 200 %), sin salirse y sin apretar el texto. Solo CSS y solo por debajo de 260 px, salvo tres rejillas sin columnas que no dejaban estrechar la suya (`minmax(0, 1fr)` en el titular de Hoy y en la tira de cobertura; no cambian nada a 260 px o más):
  - **todas las pantallas:** 8 px de margen a los lados en vez de 14;
  - **Hoy:** la cifra protagonista más pequeña (y puede partirse), las dos cifras de debajo una encima de otra, «Decidir esta semana» en una columna (número, texto, nivel y botón; el texto se quedaba en 18 px), títulos y filas que bajan de línea, y los botones de la guía de primeros pasos uno debajo de otro;
  - **Movimientos:** el título a 20 px, las filas de la bandeja con el icono arriba y el texto debajo, cada movimiento con la inicial y el importe arriba y el concepto debajo a todo el ancho (se quedaba en una letra por línea) y la tira de cobertura sin cortar;
  - **Previsión:** «Qué lo mueve» del panel del día (el concepto se partía letra a letra);
  - **Clasificar:** el nombre del grupo a 17 px (se partía a media palabra) y los dos botones uno encima de otro, «Aceptar y siguiente» arriba (en fila, se salía por la derecha del panel).
- **Lección, anotada en la décima:** con la comprobación del CI solo salían 5 elementos; mirando las capturas, bastantes más. «Nada se sale» no es «se lee»: a este ancho, cada pantalla se mira. Por eso hay e2e que miden el ancho que le queda al texto.
- **Visto y no hecho aquí:** Plan › Mes no se lee a 195 px (cabeceras de bloque montadas sobre su importe); el hogar pidió después esa tanda (Plan › Mes y Cierre), que va en el PR siguiente.
- **CI:** `tools/check-mobile-overflow.mjs` mira también a 195 px las pantallas ya revisadas (`REVISADAS_A_195`: Hoy y Movimientos); las demás se suman por tandas. Clasificar es un diálogo y no lo recorre: lo vigila la e2e.
- **Pruebas:** `tests/dec38-paso3-195.test.cjs` (3); e2e «DEC-38 · a 195 px» (2: Hoy y Movimientos con movimientos FICTICIOS de conceptos largos; Previsión y Clasificar); `dec38-reflujo-320` y `t9-recorte-pantalla` con el ancho nuevo. Versiones de `styles.css` y `tema-v2.css` a `20261121dec38c` (ajustadas en `audit-svg-tablas-oscuro`, `e17-interface`, `t8-alto-contraste-y-reduced-motion`, `dec23-hecho-esta-semana`, `dec30-semana-que-viene` y `dec45-te-sirve`).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **6.837/6.837** (+3). `npm run test:mobile-overflow` en verde (337 visitas, con 195 px). Batería completa en local (e2e + a11y, Chromium): **485/485** (23,0 min).

## Cierre de sesión — 21 de noviembre de 2026 (515): DEC-45, «¿te sirve?» en Novedades

- **Publicado de antes:** #655 (DEC-30) fusionado con su CI en verde a la primera (59 min, Safari incluido): main 18de42b5. «Verify and deploy Pages» **1503** en verde, publicado a las 06:33 UTC; «Published availability» **386** (la programada de las 07:00, ya tras publicarse) y **387** (lanzada a mano a las 07:02), las dos en verde. DEC-30 está en el sitio.
- **El hogar:** «Sigue con DEC-45» (décima auditoría §4.9: «hoy se publica sin saber si se usa»).
- **Qué:** las líneas de Novedades (menú, en los dos temas) preguntan «¿Te sirve?» con «Sí» y «No» (`aria-pressed`; tocar la marcada la quita; se cambia en su sitio, sin repintar la lista, y el foco no salta). Cada botón, nombrado por su línea (`role="group"` con `aria-labelledby` de la pregunta y el texto) y de 24 px de alto (WCAG 2.5.8).
- **Al medidor** (`medidor-utilidad.js`, función «Novedades («¿te sirve?»)»): abrir Novedades es la vista; «sí», acción; «no», descarte; quitar la respuesta, deshecho. Aparte, la respuesta de cada línea (`novedades`: identificador, «si»/«no» y fecha; como mucho 300, sin texto ni importes, solo en este navegador). Ajustes › Uso de la app lo dice: «Respondidas N: X os sirven y Y no. No os sirven: «…»» (las tres más recientes, cortadas a 60 caracteres).
- **Me aparto de la propuesta en una cosa:** no pregunta en «cada línea» sino en las de las dos últimas semanas (el plazo de P9 para juzgar una función) y en las ya respondidas, para poder cambiar la respuesta. El 21/11 hay 202 líneas, 128 de los últimos 30 días; en todas serían unos 400 botones en el menú. Sin medidor (si no cargara), la lista es la de siempre.
- **Código:** `ux-shell.js` (`novedadPregunta`, `NOVEDADES_SIRVE_DIAS`, el pintado y el clic delegado), `medidor-utilidad.js` (`opinarNovedad`, `opinionNovedad`, `fraseNovedades`, `opinar`, `opinion`), `styles.css`, `novedades.js` (su línea); `app.js` sin cambios. Versiones de esos cuatro a `20261121dec45`.
- **Pruebas:** `tests/dec45-te-sirve.test.cjs` (6); e2e «DEC-45» a 390 px (`@safari`) y 1440 px (responder, cambiar, quitar, lo antiguo sin botones, se recuerda al recargar, nada del texto en lo guardado y el informe de Uso de la app) y con el diseño de siempre; axe de Novedades con una respuesta marcada en claro y oscuro. Versiones ajustadas en `audit-svg-tablas-oscuro`, `e17-interface`, `t8-alto-contraste-y-reduced-motion`, `nielsen-2026-11`, `cierre-coste`, `dec22-enlace-repaso`, `dec23-hecho-esta-semana` y `dec30-semana-que-viene`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **6.834/6.834** (+6). Batería completa en local (e2e + a11y, Chromium): **483/483** (21,5 min).

## Cierre de sesión — 21 de noviembre de 2026 (514): DEC-30, la semana que viene en una frase

- **Publicado de antes:** #654 (DEC-23) fusionado con su CI en verde: main 56901fb3. «Verify and deploy Pages» **1501** en verde, publicado a las 23:50 UTC del 20/11; «Published availability» **385** (lanzada a mano a las 00:02 del 21/11, tras publicarse), en verde. DEC-23 está en el sitio y se ve desde el lunes 30/11.
- **Qué (décima auditoría §4.6, «sigue con todo lo que puedas que no depende de nosotros»):** una frase con la semana que viene, en Plan › Previsión (debajo del gráfico y del panel del día, en la misma tarjeta) y la primera del «Listo» del repaso: «En los próximos 7 días salen unos 410 € y no entra nada» (la demo) o, con un cobro a media semana, «…; el jueves es el día más justo». Dos cifras como mucho: lo que sale y lo que entra de hoy a dentro de 6 días, de las filas del motor diario (los traspasos entre cuentas propias no cuentan), a la decena (FX-04). Lectura, no previsión nueva: no cambia con el horizonte ni con una prueba superpuesta. Sin titular ni tarjeta nuevos.
- **Decisiones de diseño, anotadas en la décima y en ESTADO.md §2:**
  - «los próximos 7 días» y no «esta semana»: en un repaso de domingo, la de lunes a domingo sería un día, y así no se confunde con «Esta semana» de «Lo que viene», que suma solo desde 150 €;
  - el día más justo (el de saldo previsto más bajo) solo se dice si no es el último de los 7: con el gasto del día a día repartido y sin cobro, el saldo baja hasta el final y el día lo pondría el corte, no la semana;
  - **en la Previsión, debajo del gráfico y no en el titular:** la primera versión iba bajo la frase del punto más bajo y la batería lo cazó (2 de 478): empujaba el gráfico 25 px y a 1440 × 900 dejaba de caber sin desplazar (904 px) y, a 390 px, salía de la primera pantalla;
  - **en el repaso siguen siendo tres líneas como mucho (FX-42):** semana, punto más bajo y, con aviso (bajar del suelo o de la reserva de la cuenta), el aviso; sin aviso, qué ha cambiado desde la última visita. Con aviso, esa línea se queda en la Previsión, a un toque.
- **Código:** `canonical-forecast-contract.js` (`weekAhead`, `WEEK_DAYS` y la cifra «Los próximos 7 días» en `METRICS`), `views/prevision-v2.js` (`previsionV2SemanaFrase`, la tarjeta y `previsionV2ResumenRepaso`), `tema-v2.css`, `novedades.js`; `app.js` sin cambios. Versiones de esos cuatro a `20261121dec30`.
- **Pruebas:** `tests/dec30-semana-que-viene.test.cjs` (5); e2e «DEC-30» a 390 px (`@safari`) y 1440 px (cifras iguales a las del motor, debajo del gráfico, igual al cambiar de horizonte y la misma frase en el «Listo»); la de FX-42 con las tres líneas nuevas; el contraste lo cubre el axe de la Previsión en claro y oscuro. Ajustadas las versiones en `xgo02-prevision-vista`, `fx10-pr3-rango`, `dec22-enlace-repaso` y `dec23-hecho-esta-semana`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **6.828/6.828** (+5). Batería completa en local (e2e + a11y, Chromium): 476 de 478 con la frase en el titular (los 2 de arriba, de verdad y no de tiempos) y **478/478** con ella debajo del gráfico (22,1 min).

## Cierre de sesión — 20 de noviembre de 2026 (513): DEC-23, «Hecho esta semana» en Hoy (activo desde el 30/11)

- **Publicado de antes:** «Verify and deploy Pages» **1497** (main 56a1875a, #651: DEC-22) en verde, publicado a las 21:31 UTC; «Published availability» **384** (lanzada a mano a las 21:39, tras publicarse), en verde. **DEC-22 ya está en el sitio:** el hogar tiene que volver a descargar los recordatorios. #653 (PROJECT_STATE 512 y el traspaso del 20/11) fusionado con su CI en verde: main 61617bec.
- **Qué (décima auditoría §4.4, «sigue con todo lo que puedas que no depende de nosotros»):** con el repaso de esta semana (lunes a domingo) hecho, Hoy enseña en el hueco de la entrada al repaso, que hasta ahora quedaba vacío, «Repaso hecho el martes» y, debajo, lo que se sepa: los grupos clasificados en ese repaso, el % del gasto con partida de los últimos 90 días (la cifra de la bandeja, DEC-18, `clasV2Meta`) y las semanas seguidas. Conclusión y no acción: tarjeta teñida y sin botón (ESTADO.md §3, decisión 1); lo que no se sabe no se dice (decisión 4). El lunes siguiente vuelve la entrada. No añade titular.
- **Es el cambio de Hoy de la semana del 30/11** (uno por semana, ESTADO.md §8.7; la del 23/11 es FX-41): se publica ya con puerta de fecha (`HOY_V2_HECHO_DESDE = "2026-11-30"`) y su línea de Novedades lleva esa fecha.
- **Grupos clasificados:** el repaso cuenta los grupos sin partida al abrirse y al terminar (`repasoV2ContarGrupos`) y guarda la diferencia (`clasificados`, solo el número) en su registro. **Desviación anotada en la décima:** si durante el repaso se importa un extracto con conceptos nuevos, se queda corto, nunca de más.
- **Pruebas:** `tests/dec23-hecho-esta-semana.test.cjs` (5); e2e «DEC-23» (3: la puerta, y 390 px `@safari` y 1440 px con la vuelta de la entrada el lunes); axe en claro y oscuro; `redis-b5-repaso` vigila el registro con el número nuevo. En la demo, a 2/12, no hay gasto importado en 90 días y la línea no dice el %, como debe. Versiones de `tema-v2.css`, `views/hoy-v2.js`, `views/repaso-v2.js` y `novedades.js` a `20261120dec23`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **6.823/6.823** (+5). Batería completa en local (e2e + a11y, Chromium): **476/476** (23,4 min).

## Cierre de sesión — 20 de noviembre de 2026 (512): despliegue 1494; #651 fusionado; #652 cerrado; traspaso del 20/11

- **Publicado de antes:** «Verify and deploy Pages» **1494** (main 57c8b88c: #649 y #650, DEC-38 pasos 1 y 2) en verde, publicado a las 20:23 UTC. La «Published availability» programada **382** (20:09) corrió antes de publicarse, así que se lanzó otra a mano: **383** (20:31), en verde. #651 (DEC-22) fusionado con su CI en verde a la primera (ejecución 1495, 71 min, Safari incluido), squash con la cabeza 1e9f6542 comprobada: main **56a1875a**. Su despliegue, **1497**, en curso al cerrar esta entrada.
- **#652 cerrado sin fusionar** (decisión del hogar, 20/11): otra conversación, la de `claude/awesome-newton-8i898z`, hizo DEC-22 en paralelo y abrió #652 a las 20:24 con otro mecanismo (`?abrir=repaso#home` en la búsqueda, sin medirlo aparte). Con #651 ya en `main` chocaba y habría dejado dos maneras de abrir el repaso. Se le avisó para que no lo reabra. De #652 se aprovecha solo su traspaso público.
- **Traspaso:** `docs/traspasos/2026-11-20_traspaso.md` (el de #652, corregido: #650 al tercer CI, DEC-22 por #651 con su mecanismo, #652 cerrado), y el backlog §1 apunta a él. Lección anotada en sus próximos pasos: una sola conversación por rama y por entrega; antes de empezar, mirar los PR abiertos.
- **Pendiente del hogar:** cuando acabe el 1497, volver a descargar los recordatorios en Ajustes › «Recordatorios en el calendario del móvil» e importarlos en el móvil (actualiza los avisos ya puestos; no los duplica).
- **Validación:** solo documentación: `npm test` **6.818/6.818**, incluida la prueba de privacidad que recorre todo el repositorio (también el traspaso).

## Cierre de sesión — 20 de noviembre de 2026 (511): DEC-22, el aviso del domingo abre el repaso; #650 fusionado

- **Publicado de antes:** #650 (DEC-38, paso 2) fusionado con su CI en verde al tercer intento (ejecución 1493, 51 min; `test:mobile-overflow` en verde a 320 y 260 px con las fuentes del CI), squash con la cabeza 37b07938 comprobada: main 57c8b88c. El despliegue de #649 (**1491**) quedó **cancelado** al fusionar #650, sustituido por el **1494** (main 57c8b88c), que lleva #649 y #650 y estaba en curso al cerrar esta entrada; hasta que acabe, el sitio sigue con #648. La «Published availability» **381** (en verde) se lanzó a mano antes de que terminara el 1491, así que no cubre ni #649 ni #650.
- **Qué (DEC-22, petición «sigue con todo lo que puedas que no depende de nosotros»):** el `.ics` de Ajustes › Recordatorios lleva en cada aviso del domingo del repaso semanal un enlace a la app con `#home?abrir=repaso`, en el detalle («Empezar el repaso ahora: …») y en el campo `URL` del evento (RFC 5545 §3.8.4.6; el calendario de Apple lo enseña aparte). La dirección es la de la página desde la que se descarga el fichero, sin `?` ni `#` (`appBaseUrl`, solo http/https); sin ella, el aviso sale como antes. El título no cambia y el enlace no lleva importes ni datos (la marca va en el `#`, que el navegador no envía al servidor).
- **Al abrir el enlace** (al cargar y al cambiar el `#`, tras la nube y tras `load`, como el enlace de registro WP-25): `views/repaso-v2.js` (`repasoV2DesdeEnlace`) quita la marca de la dirección (recargar no lo reabre) y abre el repaso encima de Hoy, con la entrada de Hoy como origen del foco al cerrarlo. Con el diseño de siempre no hay repaso: se queda en Hoy y lo anuncia. Cada apertura desde el enlace cuenta en Uso de la app como «Repaso desde el calendario» (`repaso-enlace`), la métrica que pedía la propuesta.
- **El hogar tiene que descargar otra vez los recordatorios** (Ajustes › «Recordatorios en el calendario del móvil») e importarlos en el móvil: el identificador de cada aviso es el de siempre (`rec-repaso-AAAA-MM-DD`), así que el fichero nuevo actualiza los ya puestos en vez de duplicarlos. Línea en Novedades.
- **De la sesión anterior se perdió el trabajo local de DEC-22** (rama `dec22-local` y parche, nunca subidos): el contenedor era nuevo. Rehecho desde cero y respaldado en la rama de trabajo antes de validar.
- **Pruebas:** `tests/dec22-enlace-repaso.test.cjs` (7); e2e «DEC-22» (3: a 390 px en Chromium y Safari, a 1440 px y con el tema clásico) y la descarga de WP-32 comprueba el campo URL. Versiones de `canonical-reminders.js`, `recordatorios-ui.js`, `views/repaso-v2.js`, `medidor-utilidad.js`, `novedades.js` y `app.js` a `20261120dec22`, con las pruebas que las fijaban.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **6.818/6.818** (+7). Batería completa en local (e2e + a11y, Chromium): **471/471** (23,3 min), sobre el mismo árbol que este PR.

## Cierre de sesión — 20 de noviembre de 2026 (510): DEC-38, paso 2 (zoom al 150 %, 260 px)

- **Publicado de antes:** «Verify and deploy Pages» **1488** (main 1c7cfe07, #648: DEC-14 y DEC-39) en verde. #649 (DEC-38, paso 1) fusionado con su CI en verde al segundo intento (main 66f5bfd3); su despliegue, 1491, y una «Published availability» lanzada a mano, en curso al cerrar esta entrada.
- **Qué:** a 260 px (un móvil de 390 px con el zoom de la página al 150 %) se salían 12 pantallas; ahora, ninguna fuera de cinco de «Versiones anteriores» (Asesor ejecutivo, Mapa de calor, Plan de liquidación de deuda, Agente de ahorro y Asesor virtual) que no se arreglan mientras el hogar decide si se retiran (D-N15). `tools/check-mobile-overflow.mjs` mira ahora 260 px en todas las demás (lista `PENDIENTES_A_260`: al retirar o arreglar una, se quita).
- **La causa común:** columnas de rejilla que no se dejan estrechar por debajo de lo que mide su contenido (`display: grid` sin columnas, o con `1fr`, que es `minmax(auto, 1fr)`). Con `grid-template-columns: minmax(0, 1fr)` en Movimientos (`.mov-v2`), Deuda › Préstamo (`.pre-condiciones`, `.pre-par`), las fichas del panel de uso (`.panel-uso-lista li`), Deuda › Control (`.debt-priority-plan`), el simulador de proyectos (`.decision-right`), Ajustes › Laboratorio y los datos fiscales (y `min-inline-size: 0` en su `fieldset`, que si no nunca baja de su contenido). Además, por debajo de 360 px: «Importar» baja bajo el título de Movimientos, el día de cargo y el importe de Préstamo bajan de línea y `.month-picker` pierde su mínimo de 190 px.
- **El CI vio dos más a 260 px** (primera pasada en rojo, a los 6 minutos, en `test:mobile-overflow`): justo los dos restos que en local salían a 240 px, Registrar › Lote y Excel (`.data-card`, ahora `minmax(0, 1fr)`) y una pastilla de «nueva vida» (`.module-heading` y la cabecera de `.e6-quality-card` bajan de línea por debajo de 360 px). La diferencia de las fuentes del CI es, por tanto, de unos 20 px: en local, ahora nada cortado a 240 px.
- **Margen para el CI:** sus fuentes miden algo más que las de la máquina de desarrollo (en el paso 1, el CI vio a 320 px lo que aquí salía a 300). Comprobado en local a 250 px sin nada cortado y a 240 px con solo dos restos (Registrar › Lote y Excel y una pastilla de «nueva vida»).
- **Pruebas:** `tests/dec38-reflujo-320.test.cjs` (2: +1), `t9-recorte-pantalla`, y dos que fijaban el formato del sello de `fiscal-campana.css` y `tema-v2.css`. Sellos de `styles.css`, `design-tokens.css`, `tema-v2.css`, `fiscal-campana.css` y `prestamo-deuda.css` a `20261120dec38b`.

## Cierre de sesión — 20 de noviembre de 2026 (509): DEC-38, paso 1 (reflujo a 320 px); #648 fusionado

- **Publicado de antes:** #648 (DEC-14 y DEC-39) fusionado con su CI en verde (main 1c7cfe07); su despliegue, en la siguiente entrada.
- **DEC-38, medido el 20/11** con la misma comprobación del CI (`tools/check-mobile-overflow.mjs`, la demo, todas las pantallas y sus pestañas): la app usa tamaños fijos en px, así que el texto grande del sistema no les afecta y lo que cuenta es el zoom de la página, que estrecha el ancho útil. A **320 px** (WCAG 1.4.10; un móvil de 390 px con el zoom al 120 %) se salían **2** pantallas; a **260 px** (al 150 %), **12**; a **195 px** (al 200 %), **43**.
- **Paso 1 (este PR):** las de 320 px, solo con CSS y solo por debajo de 360 px (por encima nada cambia): el simulador «nueva vida» (las etiquetas de mes del cono, `.pv4-cone-labels`, se encogen y se recortan) y Análisis (el segmentado de la ventana con sus dos descargas pasa a dos líneas). La comprobación del CI mira ahora también **320 px**: 68 visitas sin nada cortado.
- **Lo que queda de DEC-38:** a 260 px, entre las doce, **Movimientos**, Plan › partidas y Deuda › Comparar y Préstamo; el resto son «Versiones anteriores» pendientes de D-N15 (arreglarlas puede ser trabajo perdido). A 195 px es trabajo de varias sesiones.
- **El CI vio tres más** (primera pasada en rojo, a los 5 minutos, en `test:mobile-overflow`): con sus fuentes, algo más anchas que las de la máquina de desarrollo, a 320 px se salían también los botones de guardar de Plan › partidas y del detalle visual (`.visual-save-panel`, ahora el texto encima y los botones debajo) y los de cada estrategia de Deuda › Comparar (ahora bajan de línea). No es un fallo al azar: es el margen de las fuentes. Arreglados con el mismo criterio (solo por debajo de 360 px) y comprobado en local a 320, 300 y 290 px (204 visitas sin nada cortado), para dejar margen.
- **Pruebas:** `tests/dec38-reflujo-320.test.cjs` (1) y el anchos de `t9-recorte-pantalla`; versiones de `styles.css` y `design-tokens.css` a `20261120dec38`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.810/6.810 (+1). Batería completa en local: **468/468** (24,6 min).

## Cierre de sesión — 20 de noviembre de 2026 (508): DEC-14 y DEC-39; lo que queda de la décima, con lo que necesita decisión

- **El hogar:** «Sigue con todo lo que puedas que no depende de nosotros». Lo que queda de la décima auditoría (§5 y §6), separado en lo que se puede hacer sin decisión y lo que no.
- **DEC-14** (Clasificar): sin reglas del comercio, nombre de partida ni palabras en común (o si CLA-03 solo da confianza baja), la propuesta puede venir del calendario: `canonical-pattern-rules.js`, `recurring`, la partida a la que ya fueron en dos meses distintos o más movimientos del mismo signo con importe ± 10 % (mínimo 1 €) y a ± 3 días del mismo día del mes (con la vuelta del cambio de mes). Confianza media como mucho y el porqué («Se carga cada mes hacia el día 5 por unos 42 €; en 2 meses distintos lo llevasteis a esta partida»); con empate, nada. Solo propone: la regla guardada no mira el día. Falta validarla con la huella del banco del hogar (DEC-13).
- **DEC-39** (todas las pantallas): sin red, una línea ámbar bajo el chip de la nube («Sin conexión · los datos son los de este dispositivo. Lo que cambiéis se guarda aquí», y con sesión, «…y se subirá a la nube al volver la conexión») y los botones de la nube apagados con «Necesita conexión a internet»; al volver, como estaban (solo enciende los que apagó él) y, con sesión, se intenta ya el guardado pendiente (la cola lo reintenta sola cada 10 s y la bandeja durable sobrevive a una recarga). `sin-conexion-ui.js`; app.js lo repinta al cambiar el chip.
- **No hecho, y por qué:**
  - **DEC-21** (un nombre para cada colchón): unas 800 apariciones de «colchón», «reserva protegida», «reserva operativa», «suelo» y «fondo de emergencia», que no son sinónimos sino conceptos distintos (el suelo de la política, la reserva operativa de Ajustes, el objetivo en meses). Elegir qué palabra es qué es una decisión de vocabulario del hogar, no un barrido.
  - **DEC-03** (una insignia de procedencia): fundiría tres indicadores que dicen cosas distintas (real/simulación/decisión aplicada, dónde se guardan los datos y «Saldos estimados» de Hoy); quitaría «Simulación» de esas pantallas y cambia Hoy fuera de su cambio semanal. Se consulta.
  - **DEC-17** (deshacer una tanda días después): con extractos nuevos de por medio, los reales hay que recalcularlos sin tocar los meses firmados; riesgo de cifras. Más adelante, con su diseño.
  - **DEC-38** (texto al 200 %): la app usa tamaños fijos en px; el texto grande del sistema no les afecta y lo que cuenta es el zoom de página (≈ 195 px de ancho a 390 px). Primero medir.
- **Pruebas:** `tests/dec14-recibo-importe-dia.test.cjs` (4), `tests/dec39-sin-conexion.test.cjs` (3), una de integración en `redis-a5-clasificar` y la e2e «DEC-39 · Sin conexión» (red cortada de verdad). Versiones: `app.js` y `styles.css` a `20261120dec39`, `novedades.js`, `canonical-pattern-rules.js` y `views/clasificar-v2.js`. Dos líneas de Novedades.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.809/6.809 (+8). Batería completa en local: 467/467 con DEC-14 solo y **468/468** con DEC-39 (25,4 min).

## Cierre de sesión — 20 de noviembre de 2026 (507): la cuota de la refinanciación, paso 2 de 2

- **El hogar:** «Ya la he abierto y cuadra, haz el paso 2». La migración del paso 1 ya llevó la cuota a sus datos (`scenarioSettings.reunifiedDebt`, en la nube).
- **Publicado de antes:** «Published availability» 379 (workflow_dispatch, 5ff282fb) en verde.
- **Publicado:** #647 fusionado (main a9c845ce) con su CI en verde; «Verify and deploy Pages» **1486** en verde y «Published availability» **380** (workflow_dispatch, a9c845ce) en verde.
- **Paso 2** (este PR): fuera de `app.js` `LEGACY_REUNIFIED_DEBT` (el importe de siempre y la regla por el nombre de la entidad), `migrateReunifiedDebtSetting` y sus dos llamadas (al arrancar y en `refreshFromPersistedState`). Sin el dato del hogar ni el de la demo, no hay cuota ni plan unificado: no se inventa nada.
- **Lo que queda y conviene saber:**
  - restaurar una copia anterior al 19/11 deja la refinanciación sin cuota (la previsión vuelve a lo que diga la partida del plan): se vuelve a poner en Deuda › Contratos › «La cuota de la refinanciación reunificada»;
  - el nombre de esa entidad sigue en el código, sin importe, en las reglas que reconocen conceptos del banco y en el identificador del plan reunificado; no es una cifra del hogar y no se ha tocado.
- **Pruebas:** `tests/refinanciacion-datos.test.cjs` (4: la prueba de la migración se cambia por la de que no vuelvan ni el importe, ni la regla por etiqueta, ni la migración, y de que sin dato no hay cuota); versión de `app.js` (`20261120refi2`) en 28 pruebas.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.801/6.801. Batería completa en local: 465 de 467 a la primera; los 2 que cayeron (WP-37, el esqueleto de una vista que tarda, y SVD-2, el aviso del simulador al cambiar la TAE en Contratos) son de tiempos y pasaron al repetirlos (2/2, y SVD-2 tres veces seguidas 3/3).

## Cierre de sesión — 20 de noviembre de 2026 (506): despliegues de #644, #645 y #646

- **«Verify and deploy Pages» 1482** (main 19ace754, #645) en verde, Safari incluido: publica también #644 (DAT-07 y DEC-12), cuyo despliegue 1480 cayó por una caída de Chromium (SEGV) en XDA-04; en la 1482 esa prueba pasó.
- **1484** (main 5ff282fb, #646, la cuota de la refinanciación a los datos del hogar, paso 1) en verde. «Published availability» 377 y 378 en verde sobre 5ff282fb; la 379, lanzada.
- **Esperando al hogar:** abrir la app una vez (con la nube) para que la cuota de la refinanciación pase a sus datos, y confirmarlo; entonces, el paso 2 (borrar `LEGACY_REUNIFIED_DEBT` del código). Confirmado el 20/11: el paso 2, en la 507.

## Cierre de sesión — 19 de noviembre de 2026 (505): la cuota de la refinanciación sale del código (paso 1 de 2); #644 y #645 fusionados

- **Publicado de antes:** #644 (DAT-07 y DEC-12) y #645 (privacidad, fases 4 y 5) fusionados con su CI en verde. El despliegue de #644 (1480) salió en **rojo por una caída de Chromium** (SEGV) en el runner, en mitad de XDA-04: 312 pasadas, 1 fallida; el mismo árbol pasó entero en el CI del PR y en local. No se relanzó: el despliegue de #645 (1482) lo incluye y estaba en marcha al cerrar esta entrada (su resultado, en la siguiente).
- **El hogar:** «Saca el importe de la refinanciación a nuestros datos»; decisiones del mismo día: «dos pasos, sin tocar cifras» y «otro importe de ejemplo» en la demo; «avísame cuando esté publicado para abrir la app».
- **Paso 1 de 2** (este PR):
  - la cuota, el número de cuotas, el mes desde el que manda y la partida que la paga son datos del hogar (`scenarioSettings.reunifiedDebt`, en la copia y la nube); la demo trae los suyos (`baseData.assumptions.reunifiedDebt`);
  - los usan la previsión (la cuota en su partida desde su mes, por la clave de la partida y no por el nombre de la entidad), el plan unificado de Contratos (cuota, coste e «Incluida en …»), la cuota total y el «Desde …» de Deuda (antes fijo en mayo de 2026);
  - `migrateReunifiedDebtSetting` copia una vez lo que había en el código (`LEGACY_REUNIFIED_DEBT`) a los datos del hogar al arrancar o al llegar una copia o la nube, solo si su plan tiene la partida de esa refinanciación, nunca en la demo y sin pisar lo ya guardado: ninguna cifra cambia;
  - Deuda › Contratos: «La cuota de la refinanciación reunificada», plegado y sin titular, para cambiarla, con «Deshacer»;
  - **demo:** préstamo reunificado de ejemplo de 185 € y 36 cuotas (inventado, con interés) y el acuerdo de ejemplo a 295 €, para que las financiaciones sigan sumando 480 €: la previsión de la demo no cambia. Un primer intento con 200 € y 30 cuotas dejaba el préstamo al 0 % y rompía lo que enseña «amortizar no se pierde»; se cambió el ejemplo, no la prueba.
- **Paso 2** (cuando el hogar confirme que ha abierto la app): borrar `LEGACY_REUNIFIED_DEBT` (el importe y la regla por el nombre de la entidad).
- **Pruebas:** `tests/refinanciacion-datos.test.cjs` (4: lectura, regla por partida y mes, migración única y solo con la partida, sin importe fuera del paso 1); la línea base de la demo; el inventario de superficie (#deuda-contratos, 9 → 10 plegados); versiones de `app.js`, `views/deuda.js` (cinco rutas) y `views/debt-control.js`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.801/6.801 (+4). Batería completa en local: primera pasada 428/467 (39 por las cifras de la demo con 200 €); tras el ajuste de la demo, **467 de 467** (24,7 min).

## Cierre de sesión — 19 de noviembre de 2026 (504): privacidad, fases 4 y 5 (claves neutras con migración; el candado en todo el repositorio)

- **El hogar:** «Sigue con la fase 4 de privacidad» y «Sigue con la fase 5 de privacidad» (D-N26: claves neutras con migración probada). Detalle en `docs/PRIVACIDAD_NOMBRES.md`.
- **Fase 4: las claves de las dos personas son «p1»/«p2»** en todo lo que se guarda, en cuatro bloques: 4a, el reparto de gastos compartidos y la separación patrimonial; 4b, el crédito del simulador «nueva vida» (`p2Credit…`); 4c, el titular de Escenarios; 4d, la cartera, el informe y los datos de la Renta, el local, los objetivos, P2 y la vista familiar.
  - **Migración por lectura doble:** todo lector acepta «p1»/«p2» y la clave de siempre (por su huella, sin escribirla); todo lo que se escribe va con «p1»/«p2». Una copia antigua, el navegador o la nube dan las mismas cifras sin un paso de conversión que pudiera quedarse a medias. Un escenario guardado antes sigue validando.
  - **Dos fugas cerradas:** el título y el detalle de «Refinanciar» y «Reunificar» enseñaban la clave en bruto; el CSV del informe de la Renta llevaba la clave en el nombre.
  - **Prueba de ida y vuelta:** `tests/privacidad-fase4.test.cjs` (7) y una más en O-1: mismos datos con la clave de siempre y con «p1»/«p2», mismas cifras.
- **Fase 5: sin los nombres en el repositorio.**
  - Pruebas: las que comprueban el reconocimiento de la nómina por el nombre de siempre lo toman de `tests/helpers/miembros.cjs` (`NOMBRE`, base64); el oro del motor de fechas guarda `{p1}`, `{p1Largo}` y `{p2}`; las demás usan nombres inventados.
  - Documentación: «Persona 1»/«Persona 2» y `p1`/`p2` en 38 ficheros (backlogs, manual, historial de PROJECT_STATE, maquetas, referencias de diseño en HTML).
  - **El candado:** `tests/privacidad-repositorio.test.cjs` recorre todo el repositorio palabra a palabra (sin acentos ni mayúsculas) y falla con un nombre de pila en cualquier forma; `tools/check-public-privacy.mjs` vigila además el sitio publicado con la huella de los nombres sueltos (probado con uno en mayúsculas y con acento: lo para y solo enseña la huella).
  - **Lo que no cubre:** las referencias de diseño en PNG y el PDF (imágenes) y el historial de git (D-N24, del hogar).
- **Propuesta, se consulta:** `app.js` lleva un importe del hogar (`CURRENT_REUNIFIED_DEBT_PAYMENT`) y una regla por el nombre de su entidad (`adjustedDebtPlannedValue`); sacarlos cambia cómo se calcula la previsión.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.797/6.797 (+9).
  - Batería completa en local con la fase 4: 456/467. Las 11 que fallaron: diez e2e de la Renta que elegían las opciones por su valor antiguo (pasadas a «p1»/«p2») y WP-37, que falló porque lancé `npm test` a la vez y la máquina se quedó sin CPU (el esqueleto de Deuda no llegó en 10 s). Repetidas tras el arreglo: 11 de 11. Desde entonces solo cambian pruebas, documentación y la herramienta de privacidad (dentro de `verify`), ningún fichero de la app.

## Cierre de sesión — 19 de noviembre de 2026 (503): DAT-07 (dividir un movimiento) y DEC-12 (los esperados se confirman solos al importar)

- **Publicado de antes:** #643 (privacidad, fase 3) fusionado con su CI en verde. El despliegue de #642 (1476) quedó **cancelado, no fallido**: el de #643 (1478) lo sustituyó al llegar y salió en verde (Safari incluido), así que el sitio tiene las fases 1, 2 y 3. «Published availability» 375, en verde.
- **El hogar:** «Haz DAT-07 y DEC-12» (el visto bueno que esperaban, porque tocan datos) y, sobre DEC-12, «confirma solo al importar».
- **DAT-07 · dividir un movimiento** (`canonical-movement-split.js`, puro; `ficha-movimiento-ui.js`):
  - en la ficha, «Dividir en varias partidas», plegado dentro del bloque «Partida» y sin titular: de 2 a 8 trozos, partidas distintas, cada uno mayor que cero; la barra (`<progress>` nativo) y una frase dicen lo que falta o sobra, y «Guardar la división» solo se enciende cuando cuadra al céntimo;
  - se guarda en la regla «solo este movimiento» (`movementMappings[identidad]`) con `split`, la partida mayor como `rowKey` y la que hubiera antes (`previo`): copia, nube y «Deshacer» sin almacén nuevo, y lo que pregunta «¿tiene partida?» no cambia;
  - `mappingForMovement` lo devuelve con `source: "split"` y `bankActualTotals` reparte el importe: cada partida recibe su parte del real por el camino de siempre (banco + lo anotado aparte); si deja de cuadrar (una partida borrada), va entero a la partida mayor;
  - «Quitar la división» devuelve lo de antes; la lista de Movimientos dice «Dividido en N partidas» en los dos temas;
  - **lo que no reparte todavía:** el ritmo del gasto variable (Plan) y los análisis que leen el libro movimiento a movimiento ven el movimiento entero en su partida mayor.
- **DEC-12 · confirmar solos los esperados** (`canonical-expected-movements.js` `autoConfirm`; `esperados-ui.js`):
  - solo al importar (decisión del hogar), dentro del lote de la importación guiada y antes de pasar los movimientos a los reales: «Deshacer último lote» lo devuelve; abrir la app no escribe nada;
  - se confirma un esperado con fecha segura, sin real y sin anular si el extracto trae **un único** movimiento sin partida (ni traspaso), del mismo signo, por su importe ± 2 % y entre 3 días antes y 5 después, que no encaja con otro esperado; con duda, la pregunta de siempre;
  - confirmar es clasificar ese movimiento en la partida esperada (`auto: "DEC-12"`); el real sale del banco;
  - el resultado de la importación lo dice; la bandeja (Movimientos con el v2, Hoy con el clásico, Repaso), «N confirmados solos» con la lista plegada, «No era esto» por fila (sin partida, la pareja no se repite, la pregunta vuelve si toca; con «Deshacer») y «Entendido»;
  - almacén `expected-auto` en la copia y la nube (BACKUP_LOCAL_STORES);
  - **falta medirlo** frente a su objetivo (−70 % de preguntas contestadas a mano), con extractos reales.
- **Novedades:** dos entradas.
- **Pruebas:**
  - nuevas: `tests/dat07-dividir-movimiento.test.cjs` (6: motor, importes tecleados, división que deja de cuadrar, `mappingForMovement` y `bankActualTotals` aislados, ficha y registro) y `tests/dec12-esperados-confirmados-solos.test.cjs` (5: ventana, ± 2 %, duda en los dos sentidos, solo fecha segura y sin real, «No era esto» y cableado dentro del lote);
  - e2e: «DAT-07 · dividir un movimiento» y «DEC-12 · los esperados…», a 390 px (también Safari en el CI) y 1440 px;
  - actualizadas a propósito: ARQ-3 (134 módulos `canonical-*`), el retorno de la importación (nd2), versiones de la ficha, de Movimientos y de `app.js`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.788/6.788 (+11). **Batería completa en local: 467 de 467** (25,1 min). Safari, solo en el CI.

## Cierre de sesión — 19 de noviembre de 2026 (502): privacidad, fase 3 (las reglas por nombre y la plantilla de financiaciones); #642 fusionado

- **#642 (fases 1 y 2) fusionado** con su CI en verde; su despliegue («Verify and deploy Pages» 1476) estaba en curso al cerrar esta entrada: sus números, en la siguiente.
- **Fase 3** (`docs/PRIVACIDAD_NOMBRES.md`, «Fase 3, cómo quedó»):
  - `household-members.js`: `huella()` (cyrb53), `personasEnTexto()`, `nominaDe()` y `contieneHuella()`; las claves de siempre y las formas del nombre de cada persona van por su huella, y `clave()` ya no adivina por longitud y primera letra;
  - las reglas sin el nombre: nómina principal y día 25 del motor de fechas, nómina previa a la principal, salario de la persona 2 en Planificación y Partidas, titular del simulador de proyectos e `inferOwner` de P2 y de la vista familiar; la prueba de oro de 493 casos no cambia;
  - palabra a palabra: antes «intereses» contaba como el nombre de la persona 2 en el simulador de proyectos;
  - el titular del crédito guarda «p1»/«p2» y lee los proyectos de siempre; tres sitios enseñaban la clave en bruto;
  - **la plantilla de financiaciones sale del código**: las filas son las de los datos del hogar; quedan las huellas de los subgrupos del Excel, de las dos filas quitadas y de las ocho fuera de la fórmula del gasto variable;
  - ningún nombre con mayúscula queda en lo que se publica (también comentarios de `canonical-household-split.js` y `canonical-scenario-schema.js`); quedan las claves de datos en minúscula (fase 4).
- **Una fuga en el sitio público, cerrada:** la plantilla metía en la demo 22 filas a cero con nombres de las personas y de sus tarjetas. Al quitarla, la demo perdía los 180 € que una de esas filas recibía por una regla del código, y 50 pruebas de navegador cambiaban de cifra; la demo trae ahora su propia fila de ejemplo con ese importe (`tools/build-public-demo-data.mjs`) y sus cifras son las de antes.
- **Hallazgo, para la fase 5:** `app.js` lleva un importe del hogar (`CURRENT_REUNIFIED_DEBT_PAYMENT`) y una regla por el nombre de su entidad (`adjustedDebtPlannedValue`).
- **El hogar:** «Haz DAT-07 y DEC-12» (el visto bueno que faltaba) y, sobre DEC-12, «confirma solo al importar». Van en sus propios PR.
- **Pruebas:**
  - `tests/privacidad-nombres.test.cjs`: 8 (+2); recorre todo lo que se publica buscando un nombre o una regla que lo busque, y comprueba las huellas de la plantilla;
  - cinco pruebas que aíslan el motor de fechas o funciones de `app.js` reciben el módulo de miembros, como en el navegador;
  - e2e: la revisión base cero crea su propia partida dormida (la demo solo las tenía por la plantilla) y «FX-22 PR-2» mide las tres cajas a la vez y espera a que la previsión termine de pintarse (carrera con la máquina cargada; 8/8 aislada);
  - versión de `app.js` en 28 pruebas;
  - la línea base de los datos de la demo (`tests/fixtures/finance-data-baseline.json`, con `tools/capture-baseline.mjs`): una fila más y 22.680 € más de gasto previsto (180 € × 126 meses), lo esperado.
- **Validación:**
  - `npm run verify` en verde, salida 0, sobre el árbol final: `npm test` 6.777/6.777 (+2). Antes, `tsc` paró porque los motores puros arrastraban la parte de la app de `household-members.js` (arreglado) y la línea base de la demo saltó al cambiar la demo (regenerada).
  - Batería completa en local: primera pasada 413/463 (las 50 de la demo, arriba); tras el arreglo, 48/50 de las fallidas y las 2 restantes arregladas; **pasada completa final 463 de 463** (24,3 min). Safari, solo en el CI.

## Cierre de sesión — 19 de noviembre de 2026 (501): privacidad, fases 1 y 2 (los nombres del hogar fuera del código público)

- **El hogar:** «Haz esta tarea aquí: Quitar nombres del hogar del código público». Inventario y plan en `docs/PRIVACIDAD_NOMBRES.md`, que no escribe ningún nombre. Decisiones del hogar del mismo día: **D-N24**, poner el repositorio en privado (lo hace el hogar en GitHub); **D-N25**, los nombres en Ajustes y, mientras tanto, «Persona 1» y «Persona 2»; **D-N26**, claves neutras con migración probada.
- **Inventario:** 846 líneas en unos 90 ficheros: claves de datos guardados, texto visible, reglas que reconocen partidas por el nombre, la plantilla de financiaciones del Excel del hogar, pruebas y documentación.
- **Lo más grave estaba en la propia protección de privacidad:** `tools/check-public-privacy.mjs` escribía en claro cuatro nombres completos (dos de ellos de terceros) y el nombre de una empresa.
- **Fase 1:** ahora guarda la huella SHA-256 de cada frase normalizada (minúsculas, sin acentos, palabras separadas por un espacio) y la de su primera palabra. Detecta igual un nombre escrito con acentos, guiones o espacios dobles (comprobado con un sitio de prueba) y, al fallar, enseña la huella, no la frase. Límite, dicho en el fichero: una huella sin sal no protege frente a quien ya sospecha el nombre y lo prueba.
- **Fase 2** (`household-members.js`, antes de `app.js`):
  - los nombres que se ven salen de `scenarioSettings.householdNames` (copia y nube) y se escriben en Ajustes › Hogar y cuentas › «Cómo os llamáis», plegado y sin titular; mientras no se escriban, «Persona 1» y «Persona 2»;
  - en el código, las dos personas son `{p1}` y `{p2}`;
  - cambiados unos 95 textos: el selector de vista familiar, el titular de escenarios, la renta y el local, el reparto y el saldo de gastos compartidos, la separación patrimonial, la familia de Datos, el crédito y la hucha del simulador de proyectos y las pantallas de «Versiones anteriores»;
  - los motores puros dicen «la nómina principal», «el salario del día 25» y «bonus».
- **Lo que queda, a propósito:** los valores que guarda el simulador de proyectos, cómo se infiere el titular por el nombre de una partida, la plantilla de financiaciones y las claves internas (fases 3 y 4), y las pruebas y la documentación (fase 5).
- **El historial de git sigue público:** limpiar el árbol no lo borra. Por eso D-N24 (privado) es lo que de verdad lo quita de la vista; lo hace el hogar.
- **Pruebas:**
  - nueva: `tests/privacidad-nombres.test.cjs` (6), que falla si vuelve a verse un nombre y no los escribe (los lee de base64);
  - nuevo ayudante: `tests/helpers/miembros.cjs`;
  - actualizadas a propósito: cinco pruebas que ejecutan funciones de `app.js` aisladas, tres de las reglas de fechas (y su fichero de referencia `ntc1-timing-golden.json`), dos de la renta y tres e2e de la renta, que esperan ahora «Persona 1/2» o la etiqueta neutra;
  - inventario de superficie: Ajustes pasa de 5 a 6 desplegables; los titulares no cambian.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.775/6.775 (+6). En la primera pasada, `eslint` paró por una función de prueba que había quedado sin uso; quitada. **Batería completa de navegador en local (e2e + axe): 463 de 463** (24,9 min). Safari, solo en el CI.

## Cierre de sesión — 19 de noviembre de 2026 (500): despliegue de #641

- **Despliegue de #641 (DEC-20, verbos en «Decidir esta semana»):** «Verify and deploy Pages» 1474 en verde (Safari incluido) y «Published availability» 373 en verde.
- **Publicado el 18 y el 19/11, sin cambiar ninguna cifra:** #636 (SVD-6 fase 1 y «Desde vuestra última visita»), #637 (DEC-13 y DEC-18), #638 (DEC-41), #639 (DEC-44), #640 (DEC-40) y #641 (DEC-20).
- **De la décima auditoría no queda nada que pueda hacerse sin el hogar sin tocar sus datos o su vocabulario.** Esperan: la huella del extracto (DEC-14, DEC-46), D-N17 (DEC-16), el visto bueno a DAT-07 y DEC-12, el nombre de cada colchón (DEC-21), DEC-03 (cambia la insignia de procedencia de todas las pantallas; se consulta), D-N16, D-N23, «ponerlos realistas» y quitar los nombres del hogar del repositorio público.

## Cierre de sesión — 19 de noviembre de 2026 (499): despliegue de #640; #641 fusionado

- **Despliegue de #640 (DEC-40, lo plegado también es superficie):** «Verify and deploy Pages» 1472 en verde (Safari incluido) y «Published availability» 372 en verde.
- **#641 (DEC-20, verbos en «Decidir esta semana») fusionado** con su CI en verde; su despliegue, en la entrada siguiente.
- **Lo que queda espera al hogar:** la huella del extracto, D-N17 (DEC-16), el visto bueno a DAT-07 y DEC-12, el nombre único de cada colchón (DEC-21), D-N16, D-N23, «ponerlos realistas» y quitar los nombres del hogar del repositorio público.

## Cierre de sesión — 18 de noviembre de 2026 (498): DEC-20, verbos concretos en «Decidir esta semana»

- **El hogar:** «Continúa con lo que puedas hacer sin mí». DEC-20 es una de las correcciones que la décima auditoría (§6) deja hacer en paralelo porque no cambian cifras.
- **Qué cambia** (`app.js`, `UX_ALERT_DESTINOS`; `views/hoy-v2.js`): los avisos de Ajustes › Alertas en «Decidir esta semana» ya no dicen «Revisar alerta» ni llevan al Centro de alertas (de «Versiones anteriores»). Según su indicador:
  - saldo de la cuenta, caja mínima, colchón en meses y capacidad libre: «Ver la previsión» → Plan › Previsión (en el tema nuevo, el mismo camino que los avisos de FX-41, con su propio atributo para no confundirse con ellos);
  - ratio de deuda: «Ver la ruta de la deuda»; desviación de la cartera: «Rebalancear en Inversión»; concentración: «Ver la cartera»; decisiones vencidas: «Revisar las decisiones» (Ajustes);
  - un indicador que no esté en la tabla: «Ver la regla del aviso», a su regla.
- **Sin «Vence el»:** la fecha de esas reglas es cuándo revisar la regla (por defecto, 30 días tras crearla), no un plazo para decidir; se presentaba como fecha límite. Ahora van entre las que no tienen fecha, detrás de las que sí la tienen de verdad.
- **Visto al probar:** la demo dispara un aviso de caja. Con el primer intento llevaba el mismo atributo que los avisos de previsión de FX-41 y sus tres pruebas, que cuentan esos avisos, fallaron. No se tocaron: el aviso de la regla lleva su propio atributo y comparte el destino.
- **Pruebas:** nueva `tests/dec20-verbos-avisos.test.cjs` (3); versión de `app.js` (20261118dec20) en las seis que la fijan; e2e «DEC-20 · Verbos en «Decidir esta semana»» (`@safari`, 390 px).
- **Dos carreras en pruebas, encontradas por la batería y arregladas:**
  - e2e de DEC-40 (#640, ya publicado): el evento `toggle` llega un instante después del clic y la prueba leía antes lo anotado (1 de 4). Ahora espera a que esté.
  - e2e «XDA-03 · texto de un PDF» (anterior a hoy): esperaba el texto «3 movimientos», que puede verse antes de que el lote quede guardado, y leía los movimientos en ese instante. Ahora espera a los movimientos. Las dos, 40 de 40 en 8 repeticiones.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.769/6.769 (+3). **Batería completa de navegador en local: 461 de 463**; los 2 fallos, las carreras de arriba, arregladas y repetidas 8 veces en verde. Safari, solo en el CI.

## Cierre de sesión — 18 de noviembre de 2026 (497): DEC-40, lo plegado también es superficie (solo medir)

- **El hogar:** «Continúa con lo que puedas hacer sin mí». DEC-40 es P0 en la décima auditoría (§4.8, encaje XGO-01 y XGO-02) y no cambia pantallas: la auditoría vio que «uno entra, uno sale» se cumplía plegando.
- **Inventario** (`tests/helpers/superficie.cjs`, e2e «XGO-01 · Uno entra, uno sale»): además de los titulares, cuenta ruta a ruta los desplegables cerrados cuyo resumen se ve por defecto (fuera del menú, la cabecera y los diálogos, y no dentro de otro cerrado). `docs/gobierno/superficie.json` gana «plegados»: **151 en 32 rutas** (frente a 231 titulares; el que más, Ayuda con 14). Sin techo, solo registro; la misma e2e exige que coincida y los titulares no cambian.
- **Aperturas** (`views/plegados-medidor.js`, antes de `app.js`): marca los desplegables que vienen en `index.html` (id o pantalla + resumen sin cifras) y anota, en este navegador, cuántas veces se abre cada uno y el último día. Lo que se pinta con datos del hogar no lleva clave y no se anota.
- **Uso de la app:** «Desplegables: N de M abiertos en los últimos 60 días en este navegador», con el día desde el que se anota; hasta tener 60 días no propone retirar ninguno, y después dice cuántos son candidatos (se decide con el hogar).
- **Pruebas:** nueva `tests/dec40-plegados.test.cjs` (4); `xgo01-uno-entra-uno-sale` comprueba «plegados» (1 más) y la llamada nueva; e2e «DEC-40 · Desplegables abiertos».
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.766/6.766 (+5). **Batería completa de navegador en local (e2e + axe): 462 de 462** (22,4 min). Safari, solo en el CI.

## Cierre de sesión — 18 de noviembre de 2026 (496): despliegue de #639

- **Despliegue de #639 (DEC-44, cuánto se usan las «Versiones anteriores»):** «Verify and deploy Pages» 1470 en verde (Safari incluido) y «Published availability» 370 en verde.
- **Publicado hoy, sin cambiar ninguna cifra:** SVD-6 fase 1 y «Desde vuestra última visita» (#636), DEC-13 y DEC-18 (#637), DEC-41 (#638) y DEC-44 (#639).
- **Esperando al hogar:** la huella del extracto pegada en la conversación (validar Clasificar y decidir DEC-14); D-N17 (de ella depende DEC-16); el visto bueno a DAT-07 (dividir un movimiento) y DEC-12 (confirmar solos los esperados), que tocan datos; D-N16, D-N23 y «ponerlos realistas» en Deuda; y quitar los nombres del hogar del repositorio público (pide migrar claves guardadas).

## Cierre de sesión — 18 de noviembre de 2026 (495): despliegue de #638

- **Despliegue de #638 (DEC-41, la copia de seguridad que avisa):** «Verify and deploy Pages» 1468 en verde (Safari incluido) y «Published availability» 369 en verde.
- **#639 (DEC-44) fusionado** con su CI en verde; su despliegue, en la entrada siguiente.

## Cierre de sesión — 18 de noviembre de 2026 (494): DEC-44, cuánto se usan las «Versiones anteriores» (solo medir)

- **El hogar:** «Sigue con más cosas que puedas avanzar sin el hogar». DEC-44 es P0 «solo medir» en la décima auditoría y alimenta D-N15 (retiradas), que sigue siendo del hogar.
- **Qué hace** (`laboratorio-ui.js`, Ajustes › Uso de la app, bajo el resumen): «Versiones anteriores: N de M abiertas en los últimos 30 días en este navegador. Sin abrir en 30 días: …». Con el contador de siempre (`viewVisitSummary`: veces y última apertura por pantalla); las pantallas, las del grupo del menú, con su nombre del menú.
  - **«Registrar reales del mes» no se cuenta:** lleva a Registrar (`REGISTRAR_LEGACY_HASH_TABS`) y nunca tuvo contador propio; la línea lo dice aparte.
  - **Límite a la vista:** es por navegador. Si el hogar abre una heredada solo en el iPhone, en el ordenador saldrá «sin abrir». Para decidir, mirar los dos.
  - No retira nada.
- **Error mío cazado por la e2e:** salía la frase descriptiva de cada pantalla (`viewTitles`), no su nombre del menú.
- **Pruebas:** nueva `tests/dec44-versiones-anteriores.test.cjs` (4); e2e «DEC-44 · Versiones anteriores en Uso de la app».
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.761/6.761 (+4).
  - **Batería completa de navegador en local (e2e + axe): 461 de 461** (24,2 min).
- **Despliegue de #638 (DEC-41):** en curso al abrir este PR; sus cifras van en la entrada siguiente.

## Cierre de sesión — 18 de noviembre de 2026 (493): DEC-41, la copia de seguridad que avisa

- **El hogar:** «Sigue con más cosas que puedas avanzar sin el hogar». DEC-41 es P0 en la décima auditoría, no toca datos ni cifras y protege lo que más se puede perder: los datos viven en el navegador y Safari puede borrarlos (sitios que no se abren en un tiempo, limpiar el historial).
- **Qué hace** (`views/copia-aviso.js`; la parte pura, `FinanceCopiaAviso.estado`, se prueba en Node):
  - lee la fecha que la app ya apuntaba al descargar la copia completa (`scenarioSettings.lastEmergencyBackupAt`, desde RGX1), que hasta ahora solo salía en el simulacro de «Herramientas avanzadas · Datos»;
  - con la nube conectada o sin movimientos que perder, no dice nada; con una copia de 30 días o menos, tampoco;
  - de 31 a 60 días, una línea ámbar con «Descargar copia»; de más de 60 o sin ninguna copia, la misma con el borde más marcado. Nunca rojo (DEC-41: «sin rojo hasta 60 días»);
  - **dónde:** en Ajustes, encima de «Descargar copia completa», y en el «Listo» del repaso semanal, bajo la previsión;
  - el botón es la copia completa de siempre (`downloadStateBackup`); al descargar, la línea se va y dice que se guarde fuera del móvil;
  - en el medidor: vista al enseñarse, acción al descargar desde ella. Sin titulares (XGO-01).
- **Lo que no hace, a propósito:** no salta en Hoy (DEC-41 pedía Ajustes y el repaso; Hoy tiene su cambio por semana) y no cuenta la nube como «copia» por fecha: con sesión en la nube, no avisa.
- **Pruebas:**
  - nueva: `tests/dec41-copia-aviso.test.cjs` (3);
  - actualizadas a propósito: versiones de `styles.css` (audit-svg-tablas-oscuro, e17-interface, t8), del medidor (cierre-coste) y del repaso (redis-b5-repaso, xda04-pr2-tira);
  - e2e: «DEC-41 · Copia de seguridad que avisa» (`@safari`, 390 px: línea a 45 días, descarga real y la línea se va; sin copia, en el «Listo» del repaso);
  - axe: «DEC-41 · contraste del aviso de la copia» en claro y oscuro (la demo no trae movimientos y el aviso no salía en las de siempre).
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.757/6.757 (+3). En la primera pasada fallaron 2, las dos versiones del repaso fijadas en pruebas; arregladas.
  - **Batería completa de navegador en local (e2e + axe): 460 de 460** (22,6 min).
  - Safari, solo en el CI.
- **Visto de paso, sin tocar:** los nombres de pila del hogar aparecen en unos 29 ficheros (textos y claves del modelo Hogar/persona/persona, OPT-22), y el repositorio es público. Quitarlos pide migrar claves guardadas: queda propuesto como tarea aparte, para el hogar.

## Cierre de sesión — 18 de noviembre de 2026 (492): despliegue de #637

- **Despliegue de #637 (DEC-13 y DEC-18):** «Verify and deploy Pages» 1466 en verde (Safari incluido) y «Published availability» 368 en verde. La huella anónima del extracto y el % con partida en la bandeja ya están en el sitio.
- **Esperando al hogar:** la huella pegada en la conversación (para validar Clasificar y decidir DEC-14), D-N17 (de ella depende DEC-16), D-N16, D-N23 y «ponerlos realistas».

## Cierre de sesión — 18 de noviembre de 2026 (491): DEC-13 (huella anónima del extracto) y DEC-18 (el % con partida en la bandeja); despliegue de #636

- **Despliegue de #636 («Desde vuestra última visita» y SVD-6 fase 1):** «Verify and deploy Pages» 1464 en verde (Safari incluido, 29 min) y «Published availability» 367 en verde.
- **El hogar:** «Sigue con más cosas que puedas avanzar sin el hogar». Elegidas dos de las seis que la décima auditoría propone hasta el 4/12 (§6), porque caben en D-N11 (ya decidida: que lo que entra quede con partida) y no cambian ninguna cifra. D-N17 (adoptar la lista entera) sigue abierta.
- **DEC-13 · Huella anónima del extracto** (Ajustes › Uso de la app, plegada y sin titular; `canonical-extract-fingerprint.js` + `views/huella-extracto.js`):
  - de cada concepto que pide partida queda solo su **forma**: las palabras de cómo se pagó, de una lista cerrada (BIZUM, RECIBO, COMPRA TARJ…), y lo demás como «palabras», «mes», «número de N cifras» o «código»; los enlaces («DE», «DEL») desaparecen y las palabras seguidas se dicen una vez, para que la forma no cuente las letras de un nombre;
  - por forma: movimientos, cuentas, conceptos distintos y emisores; de ellos, cuántos se repiten en varios meses con importe (± 10 %) y día (± 3) fijos, que es la pregunta de DEC-14;
  - sin importes, fechas, nombres, comercios, referencias ni cuentas, y lo dice en su segunda línea; lo que se ve es exactamente lo que se copia («Copiar la huella», y si el navegador no deja, queda seleccionada);
  - en el medidor: vista al abrirla, acción al copiar.
- **DEC-18 · El % con partida en la bandeja de Movimientos**, bajo la fila de Clasificar: «Gasto con partida (últimos 90 días): N % · objetivo 95 % · faltan X €; bastan los K conceptos que más suman», con una barra fina (acento hasta la meta, verde al llegar, nunca rojo).
  - **Me aparto de la propuesta:** decía «este mes»; uso la misma cifra que Funciones en prueba y el medidor (90 días), que es con la que se hará la revisión del 4/12. Dos porcentajes distintos para una sola meta confundirían. `clasV2Meta` sale de la misma cuenta que `clasV2Coverage`, que ahora la usa.
- **No hecho, a propósito:** DEC-16 (un contador único para el repaso) sustituye cuatro tarjetas y cambia lo que se ve en Movimientos y en el repaso: espera a D-N17.
- **Errores míos cazados al probar:**
  - la huella salía vacía en la app: leía `globalThis.baseData`, que no existe (`baseData` es un `let` de `app.js`). Lo cazó la e2e;
  - el motor quedaba fuera de ARQ-3 (su pantalla estaba en la raíz, no en `views/`); movida a `views/huella-extracto.js`;
  - comentarios dentro de un tipo JSDoc, que `tsc` rechaza.
- **Pruebas:**
  - nuevas: `tests/dec13-huella-extracto.test.cjs` (6, entre ellas una que busca en la huella los nombres, importes, fechas y referencias de los movimientos inventados) y `tests/dec18-meta-partida.test.cjs` (3);
  - actualizadas a propósito: versiones de `styles.css` (audit-svg-tablas-oscuro, e17-interface, t8), del medidor (cierre-coste), de Clasificar (cla-reglas-por-palabras) y de Movimientos (xda04-pr2-tira); recuento de ARQ-3, de 132 a 133;
  - e2e: «DEC-13 · Huella anónima del extracto» y «DEC-18 · El % con partida en la bandeja» (las dos `@safari`, a 390 px).
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.754/6.754 (+9).
  - **Batería completa de navegador en local (e2e + axe): 457 de 457** en verde (25 min), con la pantalla ya en `views/`. El arreglo del JSDoc vino después y solo cambia un comentario.
  - Safari, solo en el CI.

## Cierre de sesión — 18 de noviembre de 2026 (490): «Desde vuestra última visita» y SVD-6 fase 1 (el simulador como pantalla de la app); despliegue de #635

- **Despliegue de #635 (paridad de SVD-4):** «Verify and deploy Pages» 1462 en verde y «Published availability» 365 en verde.
- **El hogar:** «Ok, haz la 3 y la 4».
- **3 · «Desde vuestra última visita»** (`docs/SVD_DISENO.md` §13.1):
  - al abrir el simulador, una caja cuenta lo que ha cambiado fuera desde la última vez: contratos nuevos o que ya no están, capital o cuota y acuerdos (aplicado, su pago fuera del plan, pagado, cumplido, sin pago), con «Entendido»;
  - la primera vez no dice nada;
  - `visitSnapshot` y `sinceLastVisit` en el adaptador (puros); la foto va en el estado del simulador (`svdUltimaVisita`, operativo), sin clave nueva, y solo se renueva con «Entendido».
- **Un fallo real, cazado por esa prueba:** al volver de Contratos, el simulador seguía con los datos de la visita anterior. La app no repinta una vista si su revisión no cambia, y editar un contrato no la sube. Afectaba también al aviso de deriva de SVD-2. Ahora el puente reenvía los datos en cada visita a `#deuda-simulador`.
- **4 · SVD-6 fase 1** (`docs/SVD_DISENO.md` §15, `docs/rediseno/ESTADO.md` §2). Con el tema v2 y contratos reales, Deuda › Simulador visual es una pantalla de la app (de `Deuda.png` y `Taller.png`):
  - **cuatro cifras arriba:** deuda a simular, libre de deuda frente a Ruta, total pagado con la quita, y el mes más caro frente a la capacidad;
  - **una fila por contrato:** estrategia en cuatro opciones, sus campos, una barra, lo que da, y el acuerdo o la propuesta, con «La entidad lo ha aceptado» (secundario, y nada con «Esperar»);
  - **además:** «Desde vuestra última visita», «Mes a mes» plegado y «Guardar como escenario».
- **Paridad con el de siempre:** usa el mismo motor y el mismo estado que el simulador de siempre. La e2e de paridad pone una quita y una refinanciación en la nueva y comprueba en la de siempre el mismo total pagado, duración, pico y 30 primeros meses.
- **El de siempre sigue entero**, tras «Ver el simulador anterior» y con los contratos de ejemplo. Sin titulares nuevos (XGO-01). Está en Funciones en prueba y en el medidor como «Simulador de deuda nuevo».
- **Errores míos cazados al probar:**
  - una deuda sin cuota en «Esperar» salía como acabada el mes 0;
  - la pantalla nueva reenviaba el estado al de siempre en cada tecla, con riesgo de que su eco pisara la tecla siguiente. Ahora solo se reenvía al pasar a él y en cada visita.
- **Lo que falta de SVD-6:**
  - graduar;
  - pasar al motor de Ruta (tras D-N23);
  - retirar el `iframe` (se consulta).
- **Pruebas:**
  - nuevas: `tests/svd5-desde-visita.test.cjs` (5) y `tests/redis-svd6-simulador-v2.test.cjs` (7);
  - actualizada a propósito: `cierre-coste.test.cjs` (versión del medidor);
  - e2e: «SVD-5 · Desde vuestra última visita» (1) y «SVD-6» (3: paridad, 390 `@safari` y contratos de ejemplo);
  - las ocho e2e del simulador de siempre (SVD-1 a SVD-5) entran ahora con «Ver el simulador anterior» elegido: siguen probando el `iframe`, que conserva todas sus funciones.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.745/6.745 (+12).
  - **Batería completa de navegador en local: 446 de 455.** Ocho fallos eran esas e2e del simulador de siempre, que se encontraban con la pantalla nueva (arregladas: 14/14 del bloque SVD en verde).
  - El noveno fue XUX-02 (Inversión › «Ver cómo quedaría»: la hoja enseñó el título del ejemplo anterior). No toca nada de esto, pasó 8 de 8 al repetirlo y no he encontrado la causa (puede ser el foco que devuelve la hoja al cerrarse); queda anotado, sin causa inventada.
  - Safari, solo en el CI.

## Cierre de sesión — 18 de noviembre de 2026 (489): SVD-4, paridad con Previsión medida (una cuota de hoy; D-N23); despliegue de #634; e2e WP-25 sin carrera

- **Despliegue de #634 (SVD-5 y SVD-4):** «Verify and deploy Pages» 1460 en verde y «Published availability» 364 en verde.
- **Paridad medida entre el simulador y la misma estrategia en Escenarios / Previsión** (`docs/SVD_DISENO.md` §14.1, `tests/svd4-paridad-escenario.test.cjs`). No es la misma liquidez; la diferencia es exacta y acotada.
  - **Escenarios y las decisiones del plan** (también la de SVD-3) siguen el criterio prudente de siempre: el mes del cambio todavía se paga la cuota de hoy y lo nuevo empieza el mes siguiente.
  - **El simulador y Ruta con acuerdos** dejan de pagarla desde ese mes.
  - **Ejemplo** (contrato inventado, cuota de 150 €, estrategia el tercer mes):
    - quita de 2.000 €: el simulador paga 150 · 150 · 2.000; Escenarios, 150 · 150 · 2.150;
    - refinanciación: las mismas 18 cuotas nuevas, un mes más tarde en Escenarios;
    - al acabar, Escenarios ha pagado exactamente una cuota de hoy más.
  - **Una suposición mía, corregida por la prueba:** creí que Previsión iría siempre por debajo. En una refinanciación, el mes del cambio va unos euros por encima, porque paga la cuota de hoy en vez de la nueva.
- **Qué se ha hecho, sin cambiar ningún motor** (los números de varias pantallas dependen de los dos criterios):
  - la prueba fija la diferencia exacta;
  - al guardar, el simulador dice «al acabar, la liquidez sale X € más baja que aquí» (`svdDiferenciaEscenario`), y la nota del escenario guardado también.
- **D-N23 (nueva, para el hogar):** ¿un solo criterio en toda la app, y cuál? La misma diferencia existe entre el plan y Ruta con un acuerdo aplicado. Recomendación: el realista solo para lo que sale de un acuerdo o del simulador; lo demás de Escenarios, igual.
- **e2e WP-25 («enlace de registro prellenado»), fallo de la batería explicado:** la partida se crea en el evento `close` del diálogo, que el navegador lanza en una tarea posterior a ocultarlo, y la prueba la contaba en cuanto la ventana se ocultaba. Ahora espera a la partida (`expect.poll`). Repetida 6 veces, en verde. La app no cambia.
- `deuda-simulador-puente.js` con `?v=20261117svd4b`.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.733/6.733 (+3).
  - **Batería completa de navegador en local: 450 de 451.** El fallo fue WP-25, por la causa de arriba; arreglado, pasa 6/6.
  - Safari, solo en el CI.

## Cierre de sesión — 17 de noviembre de 2026 (488): SVD-5 (lo que pasa fuera vuelve al acuerdo) y SVD-4 (la estrategia a Escenarios, «Lo hemos propuesto»); despliegue de #633

- **Despliegue de #633 (SVD-R1):** «Verify and deploy Pages» 1458 en verde y «Published availability» 362 en verde.
- **El hogar:** «Sigue de momento con más cosas que puedas avanzar sin el hogar». SVD-5 y SVD-4 no necesitan datos del hogar. «Ponerlos realistas» sigue esperando a que el hogar mire el cuadre de cuotas.
- **SVD-5 · la vuelta** (`docs/SVD_DISENO.md` §13). Cierra un hueco de SVD-3: si la decisión de un acuerdo se quitaba desde Plan › Decisiones, Ruta seguía el acuerdo pero la previsión ya no pagaba su dinero, y nadie lo decía.
  - `agreementFollowUp` (`canonical-debt-contracts.js`, puro) dice, de cada acuerdo aceptado, si su decisión sigue en el plan y si el pago único pactado sale en los extractos. Lo busca en su mes o uno al lado, por importe (±1 % o ±2 €), y por el nombre de la entidad o, si no lo lleva, por ser el único movimiento con ese importe. También cuenta las cuotas pactadas que se ven pagadas. Estados: cumplido, pendiente, en curso, sin pago y ya liquidado.
  - En Contratos:
    - «Su pago ya no está en el plan» con «Volver a apuntarlo en el plan»;
    - «El pago pactado sale en el extracto» con «Marcar el contrato como liquidado» (capital 0; el acta dice «Ejecutada»);
    - las cuotas vistas;
    - «el mes pasó sin pago».
    Las dos acciones tienen «Deshacer».
  - El simulador dice lo mismo en la línea del acuerdo.
- **SVD-4** (`docs/SVD_DISENO.md` §14):
  - **«Guardar esta estrategia como escenario»:** `scenarioDecisionsFromRoadmap` (puro) pasa la estrategia a Escenarios con sus tipos:
    - quita → `acuerdo_quita`;
    - refinanciación o híbrido → `amortizacion` parcial más `refinanciacion`.
    Se guarda como FX-21: esquema, sin duplicar, diez vivos, sin aplicar. El motor de Escenarios aplica las decisiones (probado).
  - **«Lo hemos propuesto a la entidad»:** la fecha de la propuesta y el día de la respuesta se guardan con el estado del simulador (estado operativo). Salen en Hoy › «Decidir esta semana» cuando faltan 7 días o se ha pasado el plazo, y en el calendario del móvil con un tipo nuevo, `debtProposal` (sin nombres en el título, con su casilla para apagarlo).
- **Errores míos encontrados por las pruebas y arreglados:**
  - el seguimiento se guardaba 300 ms y, tras quitar una decisión, devolvía el estado de antes; ahora se recalcula cuando cambian sus entradas;
  - el tipo de calendario nuevo no tenía su casilla en la pantalla de recordatorios;
  - su campo `proposals` no estaba en el tipo JSDoc del motor, y lo cazó `tsc`.
- **Una prueba de SVD-1** («lo que solo estaba guardado dentro del iframe se rescata una vez») falló una vez en local durante el desarrollo. Después pasó 14 de 14 (12 repeticiones seguidas y 2 sueltas). Revisé el rescate y no encontré la causa: queda anotado, sin una explicación inventada.
- **Lo que falta:**
  - SVD-4: la paridad de liquidez entre un escenario guardado y el simulador;
  - SVD-5: «Desde vuestra última visita» (necesitaría guardar un dato nuevo, así que se consulta antes) y archivar supuestos;
  - «ponerlos realistas» (con el hogar).
- Versiones con `?v=20261117svd4` (también `canonical-reminders.js`, `recordatorios-ui.js` y `views/hoy-v2.js`). Dos líneas en Novedades.
- **Pruebas:**
  - nuevas: `tests/svd5-seguimiento-acuerdo.test.cjs` (9) y `tests/svd4-escenario-simulador.test.cjs` (9);
  - actualizadas a propósito: `wp32-recordatorios.test.cjs` (el tipo nuevo), `recordatorio-repaso-semanal.test.cjs` (versión), `redis-hoy2-repaso.test.cjs` (la línea de Hoy), `deuda-alta-varios-contratos.test.cjs` (versiones) y el e2e WP-32 (de 8 a 9 casillas);
  - e2e: SVD-5 (1) y SVD-4 (2).
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.730/6.730 (+18); lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke.
  - **Batería completa de navegador en local: 450 de 451.** El fallo fue el e2e WP-32, que contaba 8 casillas y ahora hay 9; actualizado, pasa (2/2). Safari, solo en el CI.

## Cierre de sesión — 17 de noviembre de 2026 (487): SVD-R1, ¿están las cuotas en el plan? (primer paso de «ponerlos realistas»); despliegues de #631 y #632

- **Despliegues:**
  - #631 (SVD-2b): «Verify and deploy Pages» 1454 en verde y «Published availability» 360 en verde.
  - #632 (SVD-3): 1456 en verde (16:10 UTC) y «Published availability» 361 en verde.
- **El hogar dijo «Continúa»** sin contestar si las cuotas de los contratos están en Plan › Mes. En vez de meterlas a ciegas, que podía hacer que la previsión las pagase dos veces, la app lo comprueba.
- **Corrección de un hallazgo mío** (entradas 483 y 485, `docs/SVD_DISENO.md` §9 y §10): la deuda de la previsión **no** es «coche + refinanciación, dos filas del plan». Son todas las partidas que `isFinancingPlanningRow` clasifica como financiación (una sección «Financi…», o un concepto con préstamo, tarjeta, crédito…), más las del coche. Las cuotas pueden estar ya en la previsión.
- **`matchPlanInstallments`** (`canonical-debt-contracts.js`, puro): cruza cada contrato con las partidas de financiación de un mes.
  - Enlaza por el nombre de la entidad, sin palabras genéricas ni acentos, o por los 4 últimos dígitos del número de contrato.
  - Cada partida se asigna a un contrato como mucho.
  - Resultados posibles: en el plan / otro importe / ¿es esta? (solo por importe) / no está / suspendido pero en el plan.
  - Lista también las partidas de financiación sin contrato.
- **Deuda › Contratos:** bloque plegado «¿Están las cuotas en el plan? (mes)», con el estado y la partida de cada contrato, lo que la previsión no paga o paga de más y las partidas sin contrato. Lee las partidas del mes que viene con la misma función que la previsión (gastos `refi`). No cambia nada.
- **Simulador:** junto a la casilla «las cuotas ya están en el plan», una línea con cuántas lo están según Plan › Mes y cuánto falta. No marca la casilla.
- **SVD-3, mejor:** al aplicar un acuerdo, deja de restarse la partida del plan que lleva el nombre de la entidad, con su importe. Si no hay partida a su nombre, no se resta nada, y la hoja lo explica. La casilla del simulador solo se usa si el plan no se puede leer.
- **Arreglado de paso:** el simulador escribía «1.500 € €» en el texto del acuerdo aceptado (SVD-3), porque `svdEuro` ya pone el símbolo.
- **Pendiente con el hogar:** meter en el plan las cuotas que falten, o corregir las de otro importe, cuando vea el cuadre y diga cuáles; y decir de quién son las partidas «¿es esta?» y las que no tienen contrato.
- Versiones con `?v=20261117svdr1`. Línea en Novedades.
- **Pruebas:**
  - `tests/svdr1-cuotas-en-plan.test.cjs` (10);
  - `deuda-alta-varios-contratos.test.cjs` actualizada a propósito (versiones);
  - e2e «SVD-R1» (Contratos, simulador, acuerdo con la partida del plan, sin «€ €»);
  - el bloque abierto a 390 px no desborda (se pasó de tabla a lista porque la tabla medía 1.120 px) y axe no da fallos.
- **Una prueba que fallaba al azar, arreglada:** XDA-04 (periodo que cubre el extracto). Comprobaba que el registro no guardase importes buscando «94» en todo el texto, y falló porque la marca de tiempo `recordedAt` terminaba en «…02.894Z». Ahora la comprobación deja fuera la marca de tiempo; la regla de privacidad que vigila no cambia. Repetida 4 veces, en verde.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.712/6.712 (+10); lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke. **Batería completa de navegador en local: 447 de 448**. El fallo fue XDA-04, por la causa de arriba; ya arreglada, pasa. Safari, solo en el CI.

## Cierre de sesión — 17 de noviembre de 2026 (486): SVD-3, aplicar un acuerdo aceptado con su justificante; #631 fusionado

- **#631 (SVD-2b) fusionado** con el CI en verde. Despliegue: ejecución 1454 en curso al abrir este PR; su resultado y el de «Published availability» van en la entrada siguiente.
- **Petición del hogar (D-N21, D-N22):** el hogar marca a mano lo aceptado y sube un justificante; SVD-3 va después de SVD-2b.
- **En el simulador**, cada cuenta con contrato real tiene «La entidad lo ha aceptado: aplicar el acuerdo».
  - Toma la estrategia, el pago único, la cuota, el plazo y el mes de la cuenta.
  - Se niega, con el motivo, si la cuenta está en «Esperar», si falta el importe o la cuota, si el mes ya ha pasado o queda fuera de la previsión, o si ya hay un acuerdo o una decisión en el plan para esa deuda.
- **La hoja «Qué ocurrirá»** (en la app) enseña antes de tocar nada:
  - el contrato hoy y con el acuerdo, con la quita o lo que cuesta financiarlo;
  - el dinero que sale;
  - el punto más bajo de la cuenta y la liquidez al final de la previsión, antes y después, frente al suelo;
  - la fecha de deuda cero de Ruta, antes y después.
  Sin justificante, no deja aplicar.
- **Al confirmar, una sola operación:**
  - el contrato guarda el acuerdo (`debtContractOverrides`, el mismo sitio que las correcciones, sin clave nueva ni líneas en `app.js`);
  - el plan, una decisión aprobada con el dinero (`applyDebtDecision`);
  - el acta, su entrada;
  - el justificante, `P2PrivateStore`.
  Un «Deshacer» de 30 s lo devuelve todo.
- **En Contratos:** «Acuerdo aceptado» con sus términos, «Ver justificante» y «Quitar el acuerdo» (que cancela también la decisión del plan, con acta y «Deshacer»). Un acuerdo no cuenta como «Editado».
- **Ruta, Préstamo y Patrimonio** (`canonical-debt-payoff-path.js`) siguen el acuerdo desde su mes:
  - hasta entonces, la cuota de hoy, o el saldo quieto si el contrato está suspendido;
  - ese mes, el pago único y las cuotas pactadas, y la deuda saldada con la última;
  - el extra no va a una deuda con acuerdo.
  Sin acuerdo aceptado, las mismas cifras de antes, con prueba.
- **Me aparto del diseño en un punto, y lo dejo escrito** (`docs/SVD_DISENO.md` §11): el capital del contrato **no** baja. Hoy ya descuenta la deuda que cubre una decisión del plan, y bajarla también en el contrato la contaría dos veces. El contrato guarda la deuda y cómo se paga; el plan, el dinero.
- **La cuota de hoy** solo deja de restarse en el plan si la casilla del simulador dice que está en el plan; si no, se inventaría liquidez.
- **Límites que quedan a la vista:**
  - una refinanciación hace que Hoy dé la deuda por cubierta, como cualquier decisión de deuda;
  - «Deshacer» no borra la copia cifrada en la nube, si se subió;
  - el diálogo de la clave dice «esta foto».
- **Pendiente con el hogar:** qué es «ponerlos realistas». Se lee como meter las cuotas en el plan y recalcular la previsión (D-N12), sin confirmar. Antes hay que saber si las cuotas de los contratos ya están como partidas en Plan › Mes, o se pagarían dos veces en la previsión.
- Versiones con `?v=20261117svd3` (`debt-roadmap.html`, contratos, Ruta, adaptador, puente, `views/deuda.js` y Novedades). Línea en Novedades.
- **Pruebas:**
  - `tests/svd3-acuerdo-aceptado.test.cjs` (12);
  - 3 actualizadas a propósito (el campo `acuerdo`, las funciones nuevas de la fila de Contratos y las versiones);
  - e2e «SVD-3 · Aplicar un acuerdo aceptado con su justificante» (2): el flujo entero, del simulador al «Deshacer», con Contratos, plan, acta, Hoy, previsión y Ruta, y «Quitar el acuerdo»;
  - la hoja a 390 px, axe sin fallos.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.702/6.702 (+12); lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke. **Batería completa de navegador en local: 447/447** (Chromium). Safari, solo en el CI.

## Cierre de sesión — 17 de noviembre de 2026 (485): SVD-2b, «Esperar» paga la cuota de hoy y el simulador cuadra con Ruta

- **Decisión del hogar (D-N22, 17/11):** «De momento, vamos con SVD-2b: que "Esperar" siga pagando la cuota de hoy y que el simulador cuadre con Ruta. Después vendría SVD-3, aplicar un acuerdo aceptado con su justificante, y luego los ponemos realistas». «Realistas» se lee como meter las cuotas de los contratos en el plan y recalcular la previsión (D-N12); está sin confirmar.
- **Motor del simulador** (`legacy-debt-roadmap-engine.js`):
  - paga la cuota de hoy con la cuenta de «Camino a deuda cero»: interés sobre el saldo, la cuota o lo que quede, y la misma tolerancia de cierre;
  - en «Esperar», todos los meses; en las demás estrategias, hasta su mes de inicio, y la estrategia se calcula sobre lo que quede ese mes;
  - sin cuota de hoy, exactamente lo de antes.
- **Adaptador:**
  - la cuota de hoy de cada contrato sale con las reglas con que Ruta lo incluye, y la TAE deducida, con `impliedMonthlyRate` de Ruta, que se le pasa;
  - el resumen de Ruta sin extra, sobre los mismos contratos y el mismo «hoy» que Deuda › Ruta.
- **En el simulador:**
  - «Esperar: seguir pagando la cuota de hoy», o «sin pagar nada (no entra en Ruta)» con el porqué;
  - la línea «acaba en …, como Deuda › Ruta, y paga lo mismo», con aviso si no cuadra;
  - la casilla «Las cuotas de hoy de estos contratos ya están en el plan» (sin marcar; si se marca, el margen no las resta otra vez; se recuerda).
- **Dos fallos que ya existían, arreglados de paso:**
  - el mes base era un desplegable fijo de julio a septiembre de 2026 y el de la previsión no se aplicaba;
  - una cuenta real nueva entraba en «Quita y pago único», que con quita 0 % es pagarlo todo el mes 1; ahora entra en «Esperar».
- Versiones con `?v=20261117svd2b`, también del motor, que carga el `iframe`. Línea en Novedades.
- **Pruebas:**
  - `tests/svd2b-esperar-cuota-ruta.test.cjs` (5): mismo fin y total que Ruta contrato a contrato, con TAE declarada y deducida;
  - 1 actualizada en `tests/canonical-e14-debt-adapter.test.cjs`;
  - e2e de SVD-2b: el mes coincide con el que enseña la pantalla de Ruta; la casilla cambia el margen y se recuerda; el mes base es el de hoy.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.690/6.690 (+5); lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke. **Batería completa de navegador en local: 445/445** (Chromium).

## Cierre de sesión — 17 de noviembre de 2026 (484): despliegues de #629 y #630 (SVD-1 y SVD-2 en el sitio)

- **Despliegue de #629** (Safari con movimiento reducido; `main` `32b9c64`): ejecución **1449**, en verde a las 09:25Z, Safari incluido. «Published availability» **358** (a mano), en verde.
  - Como el despliegue de #628 (1447) había fallado, con este se publicó también #628 (décima auditoría y bloque SVD con SVD-0), que no cambia la app.
- **#630 fusionado** (`main` `a074562`, 09:45Z) con su CI en verde a la primera (ejecución 1451, Safari incluido) y la batería local de 444/444.
  - Despliegue: ejecución **1452**, en verde a las 10:54Z. «Published availability» **359** (a mano), en verde.
  - **SVD-1 y SVD-2 ya están en el sitio:** el simulador deja de sumar las cuentas de ejemplo y lee de Contratos cada deuda.
- **Lo que tiene que hacer el hogar al abrir Deuda › Simulador visual:** contestar una vez a qué contrato corresponde lo que tenía simulado en «Entidad A / gestor» y en «Entidad B» (o «No corresponde a ninguno»).
- **Pendiente del hogar para SVD-2b y SVD-3:** si las cuotas de sus siete contratos están como partidas en Plan › Mes (la deuda de la previsión es solo «coche + refinanciación»).
- Sin cambios de código en esta entrada.

## Cierre de sesión — 17 de noviembre de 2026 (483): SVD-2, el simulador visual de deuda lee de Contratos lo que dice cada deuda

- **Petición del hogar (17/11):** «Sigue con SVD-2». Va en el mismo PR que SVD-1 (#630): el aviso de commits sin subir obligó a subirlo antes de que #630 se fusionara.
- **Modelo de lectura v2** (`canonical-e14-debt-adapter.js`, sin quitar nada de v1):
  - por contrato: TAE, cuota, cuotas pendientes, estado, pagos suspendidos, atraso y sus meses, y revolving. Lo que no se sabe llega en `null`, no 0;
  - una huella por contrato (`contractFingerprint`);
  - la capacidad de los 12 primeros meses;
  - el suelo del hogar, que manda `deuda-simulador-puente.js`.
- **En el simulador:**
  - cada cuenta real con «De Contratos, solo lectura: …» y el enlace a Contratos;
  - deriva: si el contrato cambia después de verlo aquí, lo dice («TAE: 21,9 → 19,5») con «Entendido», guardado en `acct_<id>_base`;
  - bajo la calculadora, el mes más justo, si el mes más caro del escenario no cabe y el suelo (aviso si la reserva a preservar queda por debajo);
  - sin contratos de ejemplo, ni rastro de «Entidad C»;
  - cifras con los miles agrupados, como `money()`.
- **Accesibilidad:** las etiquetas, unidas a sus campos. axe crítico a 390 px, **de 28 a 0**, y el trinquete del CI baja a 0. Queda el contraste (serio), para SVD-6.
- **Corrección de lo escrito en SVD-0:** la TAE del bloque de cada cuenta del simulador es la de la *refinanciación* (un supuesto del hogar), no la del contrato. La del contrato llega aparte, de solo lectura.
- **Hallazgo que frena SVD-2b y SVD-3:** la parte de deuda de la previsión (`components.outflow.debt`) es **solo «coche + refinanciación», dos filas del plan**, y no sale de Deuda › Contratos.
  - Si las cuotas de los contratos del hogar no están como partidas del plan, la previsión es optimista y el simulador no puede restarlas «otra vez».
  - Por eso «Esperar» sigue sin pagar la cuota de ahora en el simulador, y la paridad de motores y el margen mes a mes pasan a **SVD-2b**.
  - **Pregunta al hogar:** ¿están las cuotas de sus siete contratos como partidas en Plan › Mes?
- **Despliegue de #629:** ejecución 1449, aún en curso al escribir esto (más lenta que otras); su resultado y «Published availability», en la entrada siguiente.
- **Pruebas:**
  - `tests/svd2-simulador-lectura.test.cjs` (5);
  - actualizadas a propósito: `tests/canonical-e14-debt-adapter.test.cjs` (1) y `tests/svd0-simulador-contrato.test.cjs` (3);
  - e2e «SVD-2 · El simulador visual de deuda lee Contratos y avisa si cambian»;
  - trinquete de axe a 0. Versiones `?v=20261117svd2` y línea en Novedades.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.685/6.685 (+5); lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke. Las e2e y el axe del bloque SVD, 4/4 en Chromium. La batería completa de navegador estaba en marcha al subir: su resultado va en el PR, y no se fusiona sin ella.

## Cierre de sesión — 17 de noviembre de 2026 (482): SVD-1, el simulador visual de deuda con los contratos reales del hogar; #629 fusionado

- **Decisiones del hogar (17/11):**
  - **D-N16:** «la foto real de la deuda es los contratos que subí a la app el domingo»;
  - **D-N20:** «empieza svd1 ya»;
  - **D-N21:** «lo aceptado lo marco yo manualmente y subo un justificante», que SVD-3 exigirá antes de aplicar un acuerdo.
  - Aviso dado una vez: el saldo impagado de un informe de solvencia puede no ser el capital pendiente.
- **Fallo que el hogar tenía desde el 16/11, al quitar los contratos de ejemplo:**
  - en el simulador, las cuentas fijas «Entidad A / gestor» y «Entidad B» seguían sumando su saldo de ejemplo encima de las deudas reales: el modelo canónico las dejaba «ambiguas» sin saldo y el simulador conservaba el que tenía;
  - medido con dos contratos inventados que suman 7.500 €: el simulador partía de **18.000 €**. Todo pago único, pico o duración que diera desde entonces llevaba esa deuda inexistente.
- **Qué hace SVD-1** (`docs/SVD_DISENO.md` §8):
  - `canonical-e14-debt-adapter.js`: `fixedAccountStatus` (enlazada, sin contrato con saldo 0, o ambigua como antes) y `fixedAccounts` en el modelo de lectura. El inventario ya clasifica la aportación extra, los campos `acct_<id>_*` y `migracion`;
  - `debt-roadmap.html`:
    - las cuentas fijas sin contrato salen del cálculo, de la tabla y del gráfico, y se ocultan;
    - si había algo simulado en ellas, pregunta una vez a qué contrato real pasarlo (los supuestos, nunca el saldo), con «Deshacer» y «No corresponde a ninguno»;
    - dentro de la app ya no guarda su propia copia en `localStorage`; la que hubiera se rescata una vez;
  - **el puente sale de `app.js`** a `deuda-simulador-puente.js` (5 funciones, sin cambiar una coma): `app.js` 32.091 → 32.024 líneas y techo 32.203 → 32.155 (trinquete);
  - versiones: `debt-roadmap.html`, `canonical-e14-debt-adapter.js` y `novedades.js` con `?v=20261117svd1`; línea en Novedades.
- **#629 fusionado** (`main` `32b9c64`, 08:17Z) con su CI en verde a la primera, ejecución 1448, Safari incluido: confirma el arreglo del movimiento reducido. Su despliegue, ejecución **1449**, estaba en curso al abrir este PR; su resultado y «Published availability» van en la entrada siguiente.
- **Un tropiezo, mío:** el primer intento de fusionar #629 llevaba un SHA de cabecera escrito de memoria y GitHub lo rechazó (409). No cambió nada; se fusionó con el SHA leído de git.
- **Pruebas:**
  - `tests/svd1-simulador-enlace.test.cjs` (4);
  - SVD-0 (3 actualizadas a propósito para describir lo nuevo) y D1 fase 2 (2 actualizadas);
  - la del desalojo en `tests/xgo01-sin-funciones-duplicadas.test.cjs`;
  - e2e «SVD-1 · Simulador visual de deuda con los contratos reales» (2): cuentas fijas fuera; migración con deshacer, descartar y persistencia tras recargar; sin copia en el `iframe`; rescate.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.680/6.680 (+5); lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke;
  - **batería completa de navegador en local antes de subir: 443/443** (e2e y axe, Chromium), incluida «FX-22 PR-2» a 1.440 px, que otras veces fallaba en la tanda larga;
  - una primera tanda se paró a medias porque el servidor reutilizado servía una compilación anterior a los sellos de versión; la de 443 es sobre la compilación buena.
- **Lo que sigue (SVD-2):**
  - los textos del simulador siguen hablando de «Entidad C» y de la negociación de septiembre;
  - la TAE sigue siendo un supuesto del simulador;
  - de los contratos reales llega solo el capital.

## Cierre de sesión — 17 de noviembre de 2026 (481): #628 fusionado; su despliegue (1447) en rojo en Safari, y la causa común de los fallos de Safari

- **#628 fusionado** (`main` `d112134`, a las 06:29Z) con su CI en verde a la primera tras el arreglo (ejecución 1446, Safari incluido): décima auditoría, bloque SVD con SVD-0 y PROJECT_STATE 478 a 480.
- **Despliegue de #628, ejecución 1447, en rojo** (07:16Z). Solo falló el paso de WebKit; el sitio no se publicó y sigue sirviendo lo de #627.
  - #628 no cambia la app (documentación y pruebas), así que el sitio no se queda sin nada.
  - **«Published availability» no se lanza:** no hubo despliegue que comprobar.
  - Fallaron dos pruebas que #628 no toca:
    - «Rediseño A4 · Importar v2» a 390 px, en los dos intentos: el clic en la pestaña «Importar extracto» no llegó y la página siguió en «Saldo de cuentas»;
    - «Hoy, cambio 2», el foco tras cerrar el repaso: pasó al repetir.
  - El mismo código había pasado una hora antes en el CI del PR.
- **Causa común**, la misma que el fallo de «CLA-01 y CLA-02» de la entrada 479 y, muy probablemente, el de XDA-10 en #625 (entrada 476, «hipótesis sin reproducir»):
  - `html { scroll-behavior: smooth }` hace que WebKit anime el desplazamiento con el que Playwright acerca un elemento por debajo del pliegue antes de pulsarlo;
  - el clic cae donde estaba el elemento un instante antes, o el elemento «no es estable»;
  - por eso falla al azar y en pruebas distintas cada vez.
- **Arreglo, en la configuración y no prueba a prueba:** el proyecto `safari` de `playwright.config.cjs` corre con `reducedMotion: "reduce"`.
  - Es válido porque la app ya quita animaciones y desplazamiento suave con `prefers-reduced-motion` (`styles.css`, OPT-9) y ninguna lógica suya depende de ello.
  - `tests/safari-movimiento-reducido.test.cjs` (2) vigila la opción y la regla de CSS que la justifica.
  - Aquí no hay WebKit: la prueba de verdad es el CI de este PR y el despliegue siguiente.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.675/6.675 (+2); lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke. Sin cambios en la app.

## Cierre de sesión — 17 de noviembre de 2026 (480): SVD-0, el simulador visual de deuda descrito con pruebas (sin cambio visible)

- **Por qué:** el hogar repitió la petición del bloque SVD con un «continúa». El plan ya estaba en `docs/SVD_DISENO.md`. SVD-0 es lo único del bloque que no necesita decisión suya (D-N16, D-N20): no cambia ninguna pantalla ni cifra.
- **`tests/svd0-simulador-contrato.test.cjs` (6)** describe cómo se conecta hoy el simulador:
  - las dos cuentas principales se enlazan por el nombre de los contratos de ejemplo, y los contratos reales entran solo con su capital;
  - de la previsión llega una media de capacidad, no los meses;
  - del inventario de campos, la aportación extra de D1 fase 1 y todos los campos de las cuentas adicionales de D1 fase 2 quedaron sin clasificar, y la TAE figura como supuesto del simulador;
  - el simulador guarda una segunda copia en el `localStorage` del `iframe`;
  - la app lo hidrata al cargar y en cada recálculo;
  - aplicar una oferta crea una decisión en el plan sin tocar el contrato.
- **Lo que no miraba ninguna prueba**, medido con el simulador suelto en Chromium:
  - 17.833 px de alto en el móvil;
  - axe, a 390 px: 28 nodos con fallos críticos (25 campos sin etiqueta y 3 desplegables sin nombre), 16 de contraste y una zona con desplazamiento sin foco;
  - nada fuera por la derecha.
  - Queda como **trinquete** en `tests/opt4-axe-accessibility.spec.cjs`: como mucho 28 críticos, y sin desbordar. SVD-2 o SVD-6 lo bajan a 0.
- Inventario y mediciones, en `docs/SVD_DISENO.md` §7; SVD-0, hecho en `BACKLOG_NOVIEMBRE_OLEADA_1.md` §5.8.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.673/6.673 (+6); lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke. Las 6 unitarias nuevas y el trinquete de axe en verde (Chromium). Sin cambios en la app.

## Cierre de sesión — 17 de noviembre de 2026 (479): bloque SVD (simulador visual de deuda conectado), plan de implementación; la prueba «CLA-01 y CLA-02» estable en Safari

- **Petición del hogar (17/11):** «que el simulador visual de deuda se alimente de los datos del resto de secciones y que a la vez los datos actualicen el resto de secciones cuando corresponda. Inclúyelo en el backlog y haz un plan de implementación». Es un plan: no se ha tocado código de Deuda (sigue pendiente D-N16).
- **Lo que hay hoy, leído en el código:**
  - `debt-roadmap.html` en un `iframe` recibe en cada recálculo el capital de los contratos que se llamen literalmente «Entidad A» y «Entidad B» (los de ejemplo), solo el capital del resto y una media de la capacidad de la previsión;
  - devuelve su estado y una oferta borrador, que aplicada crea una decisión en el plan pero **no cambia el contrato**;
  - proyecta con el motor heredado, no con el de «Camino a deuda cero».
- **El historial dice** (sesiones 255-257, 28/9) que el hogar confirmó que el simulador es la herramienta de una negociación real y activa con dos acreedores. Cuadra con el informe de solvencia de dos entidades y refuerza D-N16; añadido a la décima auditoría §1.4.
- **Plan** (`docs/SVD_DISENO.md`, `BACKLOG_NOVIEMBRE_OLEADA_1.md` §5.8): siete PR.
  - SVD-0: pruebas e inventario, sin cambio visible; puede empezar ya.
  - SVD-1: el puente sale de `app.js` y las cuentas se enlazan por id de contrato, con migración.
  - SVD-2: lectura completa con deriva y paridad de motores.
  - SVD-3: «Aplicar el acuerdo», que cambia contrato, plan y acta en una operación con un «Deshacer» y sin contar dos veces.
  - SVD-4: escenarios y tareas.
  - SVD-5: la vuelta desde el extracto.
  - SVD-6: simulador nativo; retirar el `iframe` se consulta.
  - Absorbe DEC-24 y DEC-27. Decisiones nuevas: D-N20 (cuándo empieza) y D-N21 (qué cuenta como acuerdo aceptado).
- **CI de #628 en rojo en `8425763`** (solo cambiaba esta documentación): la e2e «CLA-01 y CLA-02», de #627, en WebKit a 390 px, dos intentos. El clic en el resumen del desplegable de reglas lo interceptaban por turnos el aviso «Deshacer» (fijo abajo), la cabecera fija y la tarjeta de anomalías, con el elemento «no estable».
  - **Causa:** `html { scroll-behavior: smooth }` hace que WebKit anime el desplazamiento previo al clic; además, los «Deshacer» de Clasificar (10 s) tapan el pie de la bandeja.
  - **Arreglo, solo en la prueba:** movimiento reducido emulado (como ya respeta la app con `prefers-reduced-motion`) y el reloj de la prueba adelantado 11 s hasta que el aviso se va.
  - En Chromium pasa 3 de 3. En WebKit solo se ve en el CI (aquí no hay WebKit).
  - **Observación sin arreglar:** en el móvil, un «Deshacer» tapa durante 10 s lo último de la pantalla.
- **Validación:** `npm run verify` en verde, salida 0 (`npm test` 6.667/6.667; lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); la e2e arreglada, 3/3 en Chromium. Sin batería completa de navegador: no cambia ninguna pantalla, solo una prueba y documentación.

## Cierre de sesión — 16 de noviembre de 2026 (478): décima auditoría (uso y experiencia, 46 funciones `DEC-nn`); despliegue de #627

- **Petición del hogar (16/11):** comprobar el despliegue de #627, preguntar por la foto vigente de su deuda antes de tocar Deuda o Préstamo y «seguir analizando la app de manera crítica […] más de 40 nuevas adicionales […] especialmente en uso y experiencia de usuario y optimizando lo ya desarrollado. Revisa del backlog anterior las nuevas funcionalidades que no hayan sido implementadas».
- **Despliegue de #627** (`main` `712ef9f`, fusionado a las 12:59Z del 16/11): ejecución **1442**, en verde a las 14:06Z (más lenta que otras: e2e 30 min, axe 19 min; ningún fallo). «Published availability» **354** (a mano), en verde. El desplegable de reglas por palabras de Movimientos ya está en el sitio.
- **Décima auditoría** (`docs/PROPUESTA_DECIMA_AUDITORIA_2026-11-16.md`, propuesta; el backlog vivo no cambia). Medido hoy con la demo en Chromium a 390 × 844 y 1440 × 900:
  - 60 vistas y 54 enlaces en el menú lateral; Ajustes, 34.000 px de alto en el móvil con 59 titulares, 115 campos y 108 botones; Inversión › Cartera, 9.100 px; Deuda › Contratos, 5.600 px con una tabla de 10 columnas;
  - la cabecera de Hoy enseña cinco cifras en euros; en el móvil Hoy empieza a 208 px (507 px con «Primeros pasos» abierta);
  - el inventario de titulares (XGO-01) va por 231 frente a una base de 224, con 3 excepciones: lo nuevo cumple la regla plegándose, no retirando nada;
  - la demo lleva la insignia «Dato real» junto a «Saldos estimados»; dos de las tres decisiones de Hoy dicen «Revisar alerta»; Deuda › Ruta titula «sin fecha estimable» encima de una fecha (ya señalado en HANDOFF §5 y en el riesgo R-1 de WP-54).
- **Deuda (sin tocar):** el informe de solvencia trae saldo impagado, que suele ser exigible entero y no en cuotas; Contratos solo tiene cuatro estados y ningún importe de atraso, mientras el «Plan deuda óptimo» heredado sí modelaba ficheros, quitas y atrasos. La app guarda dos fotos distintas de la deuda, más la del informe. **No se toca Deuda ni Préstamo hasta que el hogar diga cuál es la foto vigente (D-N16).**
- **Catálogo:** 46 funciones `DEC-01` a `DEC-46` en nueve ámbitos (confianza del dato, navegación móvil, entrada y clasificación, Hoy, deuda, previsión, pareja, accesibilidad y rendimiento, gobierno); 14 optimizan lo que ya existe. Tres principios propuestos (P-A: cada función nueva dice qué retira; P-B: móvil primero, respuesta en la primera pantalla; P-C: probar con la forma del dato real).
- **Lo que sigue sin hacer:** de las 53 de la novena, 47 (hechas DAT-05, CLA-01, CLA-03, CLA-02 sin «quién debe a quién» y la medición de PRV-01). Recomendación por ID en el §3 del documento: 9 se fusionan con `DEC-nn`, 11 bajan y **CLA-04 (gestos) se replantea** porque el hogar descartó las tarjetas que se deslizan (DEC-15). FX-nn y séptima auditoría abiertas, en §3.2 y §3.3.
- **Hasta el 4/12, dentro de D-N11 (§6):** DEC-13 (huella anónima del extracto, para validar lo construido del 14 al 16/11 con su banco), DEC-18 y DEC-16 (el % con partida y lo pendiente en la bandeja), DEC-12 (confirmar solos los esperados), DEC-14 (importe típico y día del mes) y DAT-07 (dividir un movimiento); y medir para retirar (DEC-40, DEC-44).
- **Decisiones nuevas que pide:** D-N16 (foto de la deuda y certificado de deuda por entidad), D-N17 (adoptar la lista y el orden), D-N18 (graduación por defecto a los 28 días) y D-N19 (alcance de «hazlo tú en mi lugar»).
- También: `BACKLOG_NOVIEMBRE_OLEADA_1.md` §0, `BACKLOG_INDICE.md` (que tampoco tenía la novena) y `ESTADO.md` §8, con los principios como propuesta.
- **Validación:** solo documentación, sin cambios de código ni de pantallas. `npm run verify` en verde, salida 0: `npm test` 6.667/6.667; lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke. Sin batería de navegador: no cambia ninguna pantalla (las mediciones del diagnóstico se hicieron con un guion de Playwright aparte, fuera del repositorio).

## Cierre de sesión — 16 de noviembre de 2026 (477): todas las reglas por palabras a la vista en Movimientos; despliegue de #626

- **Por qué:** era un hueco declarado en la entrada 475. Una regla por palabras (CLA-01 y CLA-02) clasifica sola lo que llega, y solo se veía y se quitaba desde la ficha de un movimiento que clasificara; si una cogía de más, no había dónde repasarlas. El hogar dijo «continúa»; se eligió cerrar ese hueco antes de abrir nada nuevo.
- **Qué hace:** desplegable «N reglas por palabras» al pie de la bandeja de Movimientos (tema v2), **plegado de entrada** y solo si hay alguna: no añade un titular («uno entra, uno sale», XGO-01; el manifiesto no cambia).
  - De cada regla: sus palabras, el importe si lo pide, a qué partida lleva y cuántos movimientos clasifica ahora. Si la partida ya no existe, lo dice («no clasifica nada»).
  - «Quitar» recalcula los reales con la secuencia de siempre y se deshace; el desplegable se queda abierto.
  - Sin reglas no se recorre el extracto. Sin líneas nuevas en `app.js`. `views/movimientos-v2.js`, `tema-v2.css` y `novedades.js` con `?v=20261116reg1`.
- **Lo que sigue sin hacer:** en el tema clásico no hay lista (allí la regla se sigue quitando desde la ficha del movimiento, que existe en los dos temas). De CLA-02, «quién debe a quién».
- **Despliegue de #626** (`main` `cd4533b`, fusionado a las 07:44Z del 16/11 con su CI en verde a la primera, Safari incluido): ejecución **1438**, en verde a las 08:31Z. «Published availability» **353** (a mano), en verde. El desplegable «Dar de alta varios contratos a la vez» ya está en el sitio.
- **Traspaso para el próximo hilo:** `docs/traspasos/2026-11-16_traspaso.md` (decisiones del hogar, lo publicado, lo que Claude propuso sin validar, pendientes y riesgos; sin importes ni nombres). `BACKLOG_NOVIEMBRE_OLEADA_1.md` §1 lo señala como primer paso.
- **La prueba XDA-10 reforzada** pasó en WebKit en el CI de #626 y en el de este PR. Dos ejecuciones no prueban la hipótesis de la entrada 476; si vuelve a fallar, hay que mirarlo con WebKit delante.
- **Pruebas:**
  - `tests/cla-reglas-por-palabras.test.cjs` (12, +1): el desplegable, que no recorre el extracto sin reglas, y quitar con deshacer;
  - e2e a 390 px, dentro de la de «CLA-01 y CLA-02»: plegado de entrada, lo que clasifica, quitar, deshacer y que siga abierto;
  - axe de la bandeja con el desplegable abierto, en claro y en oscuro.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.667/6.667; lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke;
  - **batería completa en local antes de fusionar** (lo que faltó en la entrega anterior): accesibilidad 151/151; navegador 288/289 (Chromium). El fallo, «FX-22 PR-2 · aplazar un pago» a 1.440 px, no toca nada de esta entrega: sola pasa (2/2), falló igual el 15/11 con otra rama y en el CI pasa. Se atribuye a la tanda larga en el contenedor (el navegador se cierra solo); sin diagnosticar más;
  - CI de este PR en verde sobre `bce3829` (verify, e2e completo, axe, Safari), antes de añadir esta entrada.

## Cierre de sesión — 15 de noviembre de 2026 (476): dar de alta varios contratos a la vez; el fallo de Safari en el CI de #625; despliegue de #625

- **Petición del hogar (15/11):** enseñó un informe de un fichero de solvencia con siete operaciones (dos entidades; préstamos y tarjetas) y pidió «dalos de alta en la aplicación como contratos de deuda». **No se puede desde aquí:** los contratos viven en su navegador y el repositorio es público (ni importes ni nombres). Se le entregó, fuera del repositorio, un guion que usa el formulario «Añadir contrato» de la propia app, probado en local.
- **Avisos dados al hogar, sin validar:** el informe da el «saldo impagado», que puede no ser todo el capital pendiente; suma casi lo mismo que el préstamo simulado; contradice lo anotado el 14-15/11 (sin revolving, poco pendiente). Se recomendó confirmar capital y TAE con cada entidad, preguntar por una quita antes de refinanciar y comprobar si quien pediría el préstamo figura como cotitular. Reabre la conveniencia de DEU-02, que el hogar rechazó; la decisión sigue siendo suya.
- **«Dar de alta varios contratos a la vez»** (Deuda › Contratos, bajo «Detectadas en vuestros recibos»; sirve también en el móvil, donde no hay consola):
  - una línea por contrato, «Entidad; tipo; capital; TAE; cuota», separada por punto y coma o tabulador. Solo la entidad y el capital son obligatorios; los importes, como se escriben en España («2.754,03») o con punto decimal;
  - `parseBulkContracts` y `parseSpanishNumber`, en `canonical-debt-contracts.js` (sin motor nuevo; ARQ-3 sigue en 132). Cada línea pasa por las reglas del alta de uno en uno (`deudaContratosAddFormParse`);
  - **entran todas o ninguna:** si una línea no se entiende, dice cuál y por qué, y el texto se queda para corregirlo;
  - lo que ya está en Contratos (misma entidad y mismo capital) no se repite. Con «Deshacer»;
  - **plegada de entrada.** La primera versión era una tarjeta abierta y el CI la paró: «uno entra, uno sale» (XGO-01), `#deuda-contratos` pasaba de 12 a 13 titulares. Se plegó en un desplegable en vez de escribir una excepción: el inventario no cambia;
  - sin líneas nuevas en `app.js` (usa el manejador que ya tenía el contenedor). `views/deuda.js`, `styles.css`, `canonical-debt-contracts.js` y `novedades.js` con `?v=20261116var1`.
- **El fallo de Safari en el CI de #625** (ejecución con cabecera `8c35db7`): solo el paso de WebKit, en la prueba antigua «XDA-10 · Antes de decidir» a 390 px; dos intentos seguidos, en líneas distintas, sin encontrar la línea de aviso. Verde al repetir el trabajo, una sola vez.
  - No era del diff: el hogar de ejemplo no tiene movimientos (medido: 0), así que las reglas por palabras y los traspasos no calculan nada ahí, y en Chromium la prueba pasa aquí y en el CI.
  - **Hipótesis, sin reproducir** (en el entorno de trabajo no hay WebKit): la prueba lee la liquidez y el suelo antes de que la app tenga la simulación. Ahora espera a `lastSimulation` y a que la vista esté pintada. Si vuelve a fallar, la hipótesis era mala.
- **Despliegue de #625** (`main` `399e724`, fusionado a las 21:34Z): ejecución **1434**, en verde a las 22:29Z. «Published availability» **351** (a mano), en verde.
- **Un tropiezo de procedimiento:** tras el squash de #625, reiniciar la rama pedía forzar el push y el entorno lo bloqueó. Se hizo fusionando `main` en la rama, sin forzar; el resultado es el mismo.
- **Pruebas:**
  - `tests/deuda-alta-varios-contratos.test.cjs` (4): importes, líneas, errores con su línea e integración;
  - e2e a 390 px: plegada de entrada; una línea mal escrita no da de alta nada; corregida, entran todas; pegar otra vez no duplica; se deshace y lo demás sigue tras recargar;
  - axe de la tarjeta con el aviso de error a la vista, en claro y en oscuro;
  - la prueba XDA-10 reforzada, en verde en Chromium (390 y 1.280 px).
- **Validación:**
  - antes de plegar la tarjeta: `npm run verify` en verde, salida 0 (`npm test` 6.666/6.666; lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke), y 24 axe y 12 e2e de Deuda en verde;
  - después de plegarla: `npm test` 6.666/6.666, lint, tipos, accesibilidad estructural y privacidad en verde; las pruebas del alta de varios, la de «Detectadas en vuestros recibos», sus axe y la de superficie (XGO-01) en verde (Chromium). **Sin repetir** build, rendimiento ni smoke tras ese último cambio, que solo toca una vista y su estilo;
  - **lección:** el primer push de esta entrega solo llevaba las pruebas de navegador relacionadas, y la de superficie no lo era a primera vista. La batería completa de navegador se ha lanzado en local antes de este push; su resultado se dice en el PR.

## Cierre de sesión — 15 de noviembre de 2026 (475): CLA-01, CLA-02, CLA-03 y DAT-05, el primer bloque de la novena auditoría («seguimos con el backlog y las nuevas funcionalidades»); despliegue de #624

- **Encargo del hogar (15/11):** «seguimos con el backlog y las nuevas funcionalidades que puedas» y, después, «sigue con todo lo que puedas, y lo que dependa de restricciones o pruebas por mi parte, hazlo tú en mi lugar». **Cómo se ha leído:** las pruebas las hace Claude con datos inventados y decide los detalles de diseño sin preguntar; **no** se ha leído como permiso para saltarse decisiones del hogar (D-N11, el Lote 1 rechazado, D-N12 a D-N15), ni se puede escribir en sus datos, que viven en su navegador.
- **Qué se eligió y por qué:** el primer bloque del orden de la novena auditoría (§6: DAT-05, CLA-01, CLA-02), más CLA-03. Es lo único de ese orden que no choca con D-N11 («que lo que entra quede con partida» hasta el 4/12, sin previsión nueva): el Lote 2 del traspaso (PRV-02, PRV-05, SUS-01) es previsión y espera a la revisión del 4/12. D-N14 (el orden) sigue sin contestar: se ha seguido el propuesto.
- **El problema:** una regla de Clasificar se guarda por concepto exacto. El Bizum a una persona lleva cada vez su texto y el recibo de un emisor, una referencia distinta cada mes: son un concepto nuevo cada vez, sin regla y sin propuesta (los tipos que el medidor apunta como «sin propuesta» desde el 14/11).
- **«Recordar también por palabras»** (casilla nueva en cada grupo de Clasificar, sin marcar de entrada; motor puro `canonical-pattern-rules.js`, nº 131 de ARQ-3):
  - la regla reconoce el movimiento por las palabras que no cambian (todas, en el concepto o en el detalle, en cualquier orden) y, si se pide, por un importe parecido (± 10 %, mínimo 1 €);
  - las palabras las propone la app —las comunes a los movimientos del grupo, sin las que dicen cómo se pagó («bizum», «recibo», «transferencia»…), sin números y sin meses— y las decide el hogar: se pueden editar. No se adivina el formato del banco;
  - el importe sale pedido de entrada en lo que no es un Bizum y tiene importes parecidos (un recibo); en un Bizum, no;
  - antes de aceptar dice cuántos movimientos sin partida de otros grupos cogería ya, y cuánto suman; con la casilla marcada y sin palabras que valgan no acepta a medias;
  - lo que coge sale de lo que queda de la tanda (no se pregunta dos veces) y se deshace con la regla del grupo (aviso de 10 s y fin de la tanda).
- **Dónde vive y qué manda:** en el mismo diccionario de reglas (`movementMappings`), con clave propia («patron|tipo|palabras»): va en la copia y en la sincronización sin almacén nuevo. Orden en `mappingForMovement`: solo este movimiento → concepto exacto → concepto de cualquier mes → **palabras** → nombre de la partida. Si encajan varias reglas por palabras, la más concreta (más palabras; a igualdad, la que pide importe).
- **Quitarla:** la ficha del movimiento dice «por la regla de palabras «…»» y lleva «Quitar esa regla», con «Deshacer».
- **Lo que no hace, a propósito** (CLA-01 lo nombraba): no mira el día del mes, la periodicidad ni la cuenta. Un recibo se adelanta por un festivo y el mismo emisor cobra en varias cuentas; con el importe basta para separar, y lo que no encaja sigue en la bandeja.
- **Lo que no hace y falta** (CLA-02): la agenda no guarda «quién debe a quién» en los Bizum compartidos, ni hay una pantalla con todas las reglas por palabras (se ven y se quitan desde la ficha de un movimiento que clasifiquen).
- **CLA-03 · «Como lo que ya clasificasteis»:** sin reglas del comercio ni nombre de partida en el concepto, la propuesta es la partida del movimiento ya clasificado que más se parece (más palabras que identifican en común y, a igualdad, importe parecido; `nearest`, en el mismo motor). Confianza media o baja, nunca alta: es un parecido, no una regla. No pisa las dos señales de siempre. La calibración de XDA-05 la mide como cualquier propuesta.
- **DAT-05 · traspasos entre cuentas propias** (motor puro `canonical-internal-transfers.js`, nº 132 de ARQ-3):
  - **qué es un traspaso:** el movimiento que el hogar ha marcado con el tipo de acción «Transferencia interna» (el de la ficha), en ese movimiento o por la regla de su concepto. Una propuesta sin confirmar no cuenta;
  - **qué cambia:** no pide partida. Sale de los grupos de Clasificar, de la bandeja y del filtro «Sin partida» de Movimientos (donde se lee «Traspaso»), de la lista de siempre, de lo que el cierre deja «Por clasificar» y del % de gasto importado con partida (ni numerador ni denominador). No toca ningún real. La medición del gasto variable ya los quitaba;
  - **bandeja de Movimientos:** propone las parejas (una salida y una entrada del mismo importe, en cuentas distintas, con dos días o menos; al menos una punta pide partida), de tres en tres, con «Es un traspaso» y «No lo es». Si había más de una entrada candidata, lo avisa. Marcar es por movimiento y se deshace; lo descartado no vuelve (`traspasos-descartados`, en `BACKUP_LOCAL_STORES`);
  - **Clasificar:** «No es un gasto: es un traspaso entre cuentas nuestras» marca el grupo por su concepto (y los que vengan), con «Deshacer». Es lo que sirve si solo se importa una de las dos cuentas, porque entonces no hay pareja que proponer;
  - **se aparta de la auditoría:** pedía «aceptar en bloque»; va pareja a pareja, porque el hogar retiró el bloque en Clasificar (13/11) y dos movimientos del mismo importe en cuentas distintas no siempre son un traspaso.
- **Deuda › Préstamo avisa de los contratos de ejemplo** (riesgo del traspaso del 15/11): mientras sigan en Contratos sin tocar, la pestaña dice arriba «Estas cifras no son todavía las vuestras», cuántos son y lleva a Contratos. Antes solo lo decía la tarjeta de Contratos. `prestamo-deuda-ui.js?v=20261116cla1`.
- **Sin saber del hogar:** si importa una cuenta o varias (se preguntó; sin respuesta, se han hecho los dos caminos).
- **Riesgos declarados:**
  - sin probar con un extracto del hogar: no se conoce cómo escribe su banco los Bizum (si la persona va en el concepto o en el detalle). Por eso las palabras son editables y se enseña lo que cogería;
  - una palabra sola y corriente puede coger de más (un nombre que también es un comercio). La vista previa cuenta lo de ahora, no lo que venga;
  - una regla por palabras clasifica sola lo que llegue después: es el primer automatismo de Clasificar desde que el hogar retiró «aceptar en bloque» (13/11). Va sin marcar y la pide el hogar grupo a grupo; la calibración de XDA-05 no la mide todavía.
- **Despliegue de #624** (`main` `318add6`, fusionado a las 13:43Z con su CI 1429 en verde): ejecución **1431**, en verde a las 14:51Z (68 minutos: el runner fue más lento de lo habitual, sin fallos). «Published availability» **349** (a mano), en verde.
- `canonical-pattern-rules.js`, `views/clasificar-v2.js`, `datos-ui.js`, `ficha-movimiento-ui.js`, `tema-v2.css` y `novedades.js` con `?v=20261116cla1`; `canonical-internal-transfers.js`, `views/movimientos-v2.js` y `views/cierre.js` con `?v=20261116dat05`; los dos motores, añadidos a la caché offline y al sitio público. `app.js` 32.091 líneas (+3; techo 32.203). Dos líneas en Novedades.
- **Pruebas:**
  - `tests/cla-reglas-por-palabras.test.cjs` (11): palabras propuestas, limpieza de lo tecleado, Bizum por persona, recibo por emisor e importe, prioridad entre reglas, la clave como fuente de las palabras, el parecido de CLA-03 y la integración;
  - `tests/dat05-traspasos-internos.test.cjs` (7): la pareja, una sola pareja por movimiento, la entrada antes que la salida, lo ya decidido, lo descartado y la integración;
  - e2e a 390 px: «CLA-01 y CLA-02» (Bizum y recibo, lo que cogería, sin palabras que valgan, deshacer, lo que viene después y quitar desde la ficha), «CLA-03» (el segundo Bizum a la misma persona llega con propuesta) y «DAT-05» (pareja, deshacer, «No lo es», traspaso desde Clasificar y el cierre);
  - axe del panel de Clasificar con la regla abierta y de la bandeja con una pareja, en claro y en oscuro;
  - el e2e de «Deuda › Préstamo para saldar» (1.280 y 390 px) comprueba el aviso y que calla al quitar los de ejemplo;
  - `tests/m1-m11-movimientos.test.cjs` (M-5) al día: «sin clasificar» ya no cuenta los traspasos marcados.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.662/6.662; lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke;
  - 62 e2e de Clasificar, Movimientos, Importar, Repaso y Cierre en verde (Chromium). **Sin pasar aquí en WebKit:** las tres pruebas nuevas llevan `@safari` y las ejecuta el CI.

## Cierre de sesión — 15 de noviembre de 2026 (474): Deuda › Contratos detecta las financiaciones en los recibos («hazlo tú por mí directamente»); respuestas del hogar; despliegue de #623

- **Respuestas del hogar (15/11, sin importes aquí):**
  - el pago aplazado de los servicios financieros son mensualidades antiguas diferidas, sin intereses, de las que queda poco;
  - el servicio legal **no se repite**: se aparta de la medición y no se proyecta;
  - **ya no aplazan compras** («queremos dejar de hacerlo»);
  - piden que las financiaciones se den de alta en Contratos por ellos.
- **Por qué no se puede «por ellos» del todo:** sus datos viven en su navegador (y en su copia), no en el repositorio, y los recibos no traen ni el capital pendiente ni la TAE. Sin capital, un contrato se lee como liquidado. Lo que sí se puede hacer es que la app lea los recibos y deje el alta a un toque.
- **«Detectadas en vuestros recibos»** (tarjeta nueva encima de la tabla de Contratos; motor puro `canonical-debt-receipts.js`, nº 130 de ARQ-3):
  - agrupa las cuotas de crédito (partida de Financiaciones o, sin partida, la categoría que pone la app al importar) por entidad y referencia de contrato, sin las liquidaciones de tarjeta que se pagan enteras;
  - de cada una dice: nombre legible (de «ECITC», «BANKINTER CONS», «LIQUID.VISA ORO», «SERV.FINANCIER»…), cuota de ahora (mediana de los tres últimos meses), último recibo, meses con recibo, si sigue viva y si ya está en Contratos;
  - el alta pide el capital pendiente; la TAE puede quedar por confirmar; con «Deshacer»; guarda `provenance: "receipts"`, `source: "movimientos"` y `receiptKey`.
- **Contratos de ejemplo:** si aún están (Entidad A, B y C, sin corregir), la tarjeta lo avisa —cuentan en Ruta, Préstamo y Hoy como si fueran del hogar— y los quita con un toque y «Deshacer».
- **Despliegue de #623** (`main` `f281442`, fusionado a las 09:34Z con su CI 1426 en verde): ejecución **1427**, en verde a las 10:27Z. «Published availability» **348** (a mano), en verde.
- `canonical-debt-receipts.js?v=20261116rec1`, `views/deuda.js?v=20261116rec1`, `styles.css?v=20261116rec1`; añadido a la caché offline y al sitio público.
- **Pruebas:**
  - `tests/rec-recibos-deuda.test.cjs` (6);
  - e2e «Deuda › Contratos · detectadas en vuestros recibos» (detecta, pide el capital, da de alta con y sin TAE, quita los de ejemplo, a 390 px);
  - axe de la tarjeta en claro y en oscuro.
- **Validación:**
  - `npm test` 6.644/6.644;
  - lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke en verde;
  - 13 e2e de Deuda y XGO-01 en verde.

## Cierre de sesión — 15 de noviembre de 2026 (473): «Apartar» en «Lo que más pesa»; la tarjeta del gasto variable ya no se sale de su sitio; respuestas del hogar sobre los servicios financieros y el traspaso a la sociedad

- **Respuestas del hogar (15/11, sin importes aquí):** el «recibo entidad de financiación» de los servicios financieros es **pago aplazado de compras con tarjeta, sin intereses**, con compras antiguas que terminan en unos meses (no revolving); la app ya lo trata como cuota por su categoría. El traspaso a la sociedad es **un servicio legal pagado a principios de año**: no es consumo del día a día.
- **«Apartar»:** en «Qué hay dentro › Lo que más pesa», cada concepto (salvo la línea de tarjeta) lleva un botón «Apartar»: deja de contar en la medición y en la detección de lo repetido, y sale listado en «Apartados por vosotros» con lo que suma y en cuántos meses, con «Devolver». Solo cambia la medición, nunca la previsión. Se guarda por concepto en `gasto-variable-apartados` (en este navegador y en la copia: añadida a `BACKUP_LOCAL_STORES`). El motor recibe `setAside` y devuelve `setAside`.
- **Arreglo de maquetación encontrado al probarlo:** la tabla de «Qué hay dentro» ensanchaba la tarjeta, el texto se cortaba a la derecha y la columna del botón quedaba fuera de la vista. La tarjeta pasa a una sola columna `minmax(0, 1fr)` y la tabla se desplaza dentro de su caja.
- `canonical-variable-recalibration.js?v=20261116prv01e`, `views/prevision-v2.js?v=20261116prv01e`, `tema-v2.css?v=20261116prv01e`.
- **Pruebas:** `tests/prv01-gasto-variable.test.cjs` (apartar quita el concepto de la base y lo lista); e2e «Apartar quita un concepto de la medición, persiste al recargar y Devolver lo trae de vuelta».
- **Validación:** `npm test` 6.638/6.638; lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke en verde; 49 e2e de Previsión y PRV-01 en verde.
- **Pendiente del hogar:** si el servicio legal se repite cada año (si sí, en el recálculo irá como gasto anual en su mes); dar de alta en Deuda › Contratos las financiaciones con su capital, cuota, TAE y fecha de fin; D-N12 (cuándo aplicar el recálculo).

## Cierre de sesión — 15 de noviembre de 2026 (472): «lo que más pesa» del hogar: las cuotas de créditos sin partida no son gasto variable; la tarjeta Carrefour con el mes cortado; despliegue de #622

- **Captura del hogar (15/11, sin importes aquí)** de «Lo que más pesa»: primero las liquidaciones de tarjeta; después, varios **recibos de créditos sin partida** (financiación de El Corte Inglés, Financiera El Corte Inglés, Bankinter Consumer, una Visa Oro, CaixaBank Payments y un «recibo entidad de financiación» de unos servicios financieros), un Bizum con partida, un traspaso a una sociedad y una liquidación «FINANCIE-DICIEMBR».
- **Dos fallos de la medición que destapa:**
  1. **El banco corta el mes** («FINANCIE-DICIEMBR», también «SEPTIEMB» o «NOVIEMBR»): el patrón pedía el nombre entero y esa liquidación de la tarjeta Carrefour no se reconocía. Ahora vale el principio del nombre del mes.
  2. **Las cuotas de créditos sin partida contaban como gasto variable**, y eran una parte grande de la cifra. Ahora, sin partida ni tipo puestos a mano, decide la categoría que la app ya pone al importar (`classifyTransaction`): «Creditos antiguos», «Refinanciacion» y «Coche» cuentan como **cuota**; «Traspasos/ahorro», como **traspaso**. Lo puesto a mano manda. En «Qué hay dentro», una línea con la media de las cuotas de deuda que se han quitado.
- **Lectura para el hogar (en la conversación, con sus cifras):** sin esas cuotas, el consumo real queda muy por encima de lo que prevé su plan (casi cero) y bastante por debajo de la primera cifra. Y las cuotas de esas financiaciones son mucho mayores que la del préstamo de la pestaña Préstamo: hay que darlas de alta en Deuda › Contratos (capital, cuota y TAE) para que la simulación del préstamo las vea.
- **Pendiente del hogar:** confirmar qué es el «recibo entidad de financiación» de los servicios financieros (préstamo o tarjeta) y si el traspaso a la sociedad es gasto o no.
- **Despliegue de #622** (`main` `57ecfeb`, fusionado a las 22:40Z con su CI en verde): ejecución **1424**, en verde a las 23:33Z. «Published availability» **346** (a mano).
- `views/prevision-v2.js?v=20261116prv01d`.
- **Pruebas:** `tests/prv01-gasto-variable.test.cjs` (el patrón con el mes cortado; la categoría decide la cuota sin partida; la línea de cuotas); e2e de PRV-01 con una cuota de crédito sin partida que no entra y un «FINANCIE-DICIEMBR» que cuenta como tarjeta.
- **Validación:** `npm run verify` 6.637/6.637 (lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); e2e de PRV-01 en verde.

## Cierre de sesión — 14 de noviembre de 2026 (471): el gasto variable medido, a la vista en Previsión (el hogar no lo encontraba), con «lo que más pesa»; la primera medición real; despliegues de #620 y #621

- **El hogar (14/11, noche):** «no encuentro estos datos», con la captura de los pasos que le di (Previsión › insignia «Confianza…» › «Gasto variable · previsto frente a real»).
- **Por qué no lo encontraba (error de diseño de Claude, no del hogar):** la medición iba **dentro de la hoja de la insignia**, que solo se pinta si Previsión tiene punto más bajo y si el cálculo de confianza no falla; y, si la medición fallaba al leer los datos reales, **no enseñaba nada**, ni un aviso. Con cualquiera de las tres cosas, la pantalla quedaba igual que antes.
- **Qué se hace:**
  - `views/prevision-v2.js`: la medición pasa a una **tarjeta propia en Previsión**, a la vista, debajo de la tarjeta principal y antes del año a año (`section.e19-card.prev-v2-variable`, con título en `<p>` como las vecinas: no cambia el inventario de titulares). Sale de la hoja de la insignia.
  - **Nunca en blanco:** sin el cálculo cargado, sin movimientos importados o si algo falla, una línea plegada que lo dice («no se ha podido medir (motivo)», «importa los extractos…», «hacen falta 6 meses y hay N»).
  - `tema-v2.css`: la tarjeta con el relleno de sus vecinas. Novedades con la línea nueva (y la anterior ya no manda a la hoja). `?v=20261116prv01c`.
- **Primera medición con los datos del hogar (captura del 14/11, sin importes aquí):**
  - **Lo previsto** en la fila de gasto variable de los meses comparables es **prácticamente cero**: la migración de los 1.750 € (entrada 469) **no se aplicó en su plan** (se salta si la fila ya tenía cifras propias). El hogar tenía razón: su previsión no cuenta gasto variable. Corregido otra vez en la auditoría (§0 y §1.1).
  - **Lo real** sale **muy alto** para ser solo consumo, con mucha variación de un mes a otro: probablemente lleva traspasos a cuentas no importadas, préstamos o recibos sin partida o pagos anuales. No se recalcula nada hasta depurarlo.
  - **Qué se añade:** en el motor, `topConcepts` (los 10 conceptos que más pesan en el variable de los meses de la base, con su media al mes, en cuántos meses aparecen y si tienen partida; las compras con tarjeta como una línea); en la tarjeta, «Qué hay dentro» con esa tabla y una línea que avisa de no fiarse de la cifra hasta mirarla. Dar partida fija o de financiación, o el tipo «transferencia interna», a un concepto lo saca de la medición. `canonical-variable-recalibration.js?v=20261116prv01c`.
- **Despliegues:**
  - **#620** (`main` `61a996a`): ejecución **1418**, en verde a las 17:52Z. «Published availability» **343** (a mano), en verde.
  - **#621** (`main` `340684a`, fusionado a las 19:00Z con su CI en verde): ejecución **1421**, en verde a las 19:54Z. «Published availability» **344** (a mano), en verde.
- **Pruebas:** `tests/prv01-gasto-variable.test.cjs` (+1: lo que más pesa; la tarjeta va en la vista y no en la hoja; las líneas de fallo, sin motor y sin movimientos); e2e de PRV-01 (visible al entrar en Previsión, sin abrir nada, fuera de la hoja, y «lo que más pesa» con el súper primero y la tarjeta como una línea); e2e de C2, FX-31 y XGO-01 en verde (los titulares no cambian).
- **Validación:** `npm run verify` 6.637/6.637 (lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); e2e de PRV-01, C2, FX-31 y XGO-01 en verde.

## Cierre de sesión — 14 de noviembre de 2026 (470): la Mastercard se paga entera (D-N12, pregunta 1); las tarjetas Carrefour son «Financie-<mes>»; despliegues de #619 y #620

- **Respuesta del hogar (14/11):** «La mastercard la pagamos entera NO revolving». Es la pregunta 1 de D-N12 y la que más cambiaba el modelo del recálculo.
- **Qué cambia:** nada en las cifras: es el supuesto con el que la medición de PRV-01 ya trabajaba (modo «total»: de la liquidación de la tarjeta vuelve al gasto variable lo que no son suscripciones). Cambia el texto de la hoja «Por qué la confianza es…» («Las tarjetas se pagan enteras cada mes (lo confirmasteis el 14/11)», sin el «Supuesto, pendiente…») y la auditoría (§3.6 pregunta 1 contestada; §3.2; el umbral de extraordinario, el que de verdad mide). `views/prevision-v2.js?v=20261116prv01b`.
- **Extracto del hogar (14/11), una captura sin más datos aquí:** las dos tarjetas Carrefour del hogar se liquidan en CaixaBank con el concepto **«Financie-<mes>»** («Financie-octubre»), una por tarjeta.
  - **Fallo que destapa en la medición de #620:** ese concepto no se reconocía como liquidación de tarjeta (el patrón solo tenía «Master básica» y variantes de «Carrefour») y suele llevar partida de Financiaciones, así que se tomaba por una **cuota** y quedaba **fuera** del gasto variable: el real habría salido muy por debajo.
  - **Arreglo:** `PREVISION_V2_TARJETA_LIQUIDACION` reconoce «financie-<mes>» (solo con un mes detrás: «Recibo entidad de financiación» o «Financiera … cuota 3» no). Lo previsto con que se compara suma ahora, además de la fila de variable y las asignaciones, **lo que el plan reserva en las filas de las tarjetas** (las de Ajustes › Tarjetas y las que reciben esos cargos), y la hoja dice el desglose. En el motor, una liquidación de tarjeta con partida de Financiaciones ya no cuenta como cuota en el desglose. `canonical-variable-recalibration.js?v=20261116prv01b`.
- **Despliegues:**
  - **#619** (`main` `164faa7`): ejecución **1416**, en verde a las 16:37Z. «Published availability» **342** (a mano), en verde.
  - **#620** (`main` `61a996a`, fusionado a las 16:47Z con su CI en verde): ejecución **1418**, en curso al escribir esta entrada; su resultado y su availability, en el próximo PR.
- **Sigue pendiente de D-N12:** las dos cifras de la hoja (lo real y lo previsto) y cuándo aplicar el recálculo (antes o después del 4/12). Las preguntas 2 a 5 tienen valor recomendado y no bloquean.
- **Pruebas:** `tests/prv01-gasto-variable.test.cjs` (+1: una liquidación con partida de Financiaciones es tarjeta; la hoja dice lo confirmado; el patrón reconoce «Financie-<mes>» y no otros recibos de financiación; lo previsto suma las filas de las tarjetas); e2e de PRV-01 con un «Financie-octubre» que cuenta en la columna de la tarjeta; las dos pruebas que fijan la versión de `prevision-v2.js`.
- **Validación:** `npm run verify` 6.636/6.636 (lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); e2e de PRV-01 en verde.

## Cierre de sesión — 14 de noviembre de 2026 (469): PRV-01, primera parte: el gasto variable medido frente a lo previsto; despliegues de #618 y #619

- **Despliegues:**
  - **#618** (`main` `ff14a48`, fusionado a las 14:22Z): «Verify and deploy Pages», ejecución **1414**, sola con el push, en verde a las 15:25Z. «Published availability» **341** (a mano), en verde.
  - **#619** (`main` `164faa7`, fusionado a las 15:32Z, con el CI 1415 en verde): ejecución **1416**, sola con el push, en curso al escribir esta entrada; su resultado y su «Published availability» se anotan en el próximo PR.
  - Para no cancelar un despliegue con otro (`cancel-in-progress` en `pages.yml`), #619 se fusionó después de que 1414 terminara.
- **Petición del hogar:** «¿Seguimos?», tras la novena auditoría, sin contestar todavía D-N12.
- **Corrección de una lectura de Claude (entrada 468 y la auditoría):** «la previsión no tiene gasto variable» era incorrecto para la app. El libro de origen no lo tenía, pero desde junio la migración `variable-operational-1750-from-2026-06-v2` fija el «Gasto variable estimado» en **1.750 €/mes en toda la previsión** (de los que salen las asignaciones personales). El modelo que lo calcularía (`variableOperationalSpendModel`) queda tapado y solo mira tres categorías, sin la Mastercard. El problema real es una cifra fija para diez años que nadie ha contrastado con lo real. Corregido en la auditoría (§0, §1.1 y §3.1).
- **Qué se hace (el paso que no depende de D-N12 y no cambia la previsión):**
  - `canonical-variable-recalibration.js` (nuevo, puro): el variable de cada mes completo sin depender de la clasificación (salidas − fijos − cuotas − traspasos, también los emparejados entre cuentas propias a ±2 días − liquidaciones de tarjeta − recurrentes sin partida − extraordinarios); de la tarjeta vuelve lo que no son suscripciones si se paga entera (modo «aplazado» preparado para cuando conteste el hogar); base por media recortada de 12 meses (hacen falta 6); estacionalidad contraída; prueba contra el pasado del método y de lo previsto; proyección hasta 2036 en euros de hoy (calculada, no aplicada).
  - `views/prevision-v2.js`: `previsionV2GastoVariable` lee los movimientos con su partida y su tipo de acción, la fila de cada tarjeta (Ajustes › Tarjetas) y lo previsto (fila de variable + asignaciones personales) de todos los meses del plan; la hoja «Por qué la confianza es…» enseña la media real, lo previsto, la diferencia, la desviación de cada uno contra el pasado y, plegado, el detalle por mes. Con menos de 6 meses, una línea que lo dice. Solo con el tema v2 (la hoja es de la Previsión nueva). `?v=20261116prv01`; estilos en `tema-v2.css`.
  - Novedades; auditoría corregida; ESTADO §8; §0 del backlog.
- **Límites, dichos:** supone tarjetas pagadas enteras hasta que el hogar diga lo contrario; «meses completos» son los que van del segundo mes con movimientos al anterior al actual (no mira aún la cobertura por cuenta de XDA-04); las suscripciones de la tarjeta se reconocen por el nombre de la partida.
- **Pruebas:** `tests/prv01-gasto-variable.test.cjs` (9: el reparto de un mes, tarjeta aplazada, base y estacionalidad, prueba contra el pasado, puerta de 6 meses, proyección a 2036 sin inflación, meses completos, traspasos emparejados y cableado sin escrituras); e2e «PRV-01 · gasto variable previsto frente a real» en `qa1` (la previsión no cambia); `arq3` (129 motores) y las dos pruebas que fijan la versión de `prevision-v2.js`.
- **Validación:** `npm run verify` 6.635/6.635 (lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); e2e de Previsión (C2, FX-10 PR-3, FX-31 y PRV-01): 13 de 13.

## Cierre de sesión — 14 de noviembre de 2026 (468): Deuda › Préstamo para saldar; novena auditoría (53 funciones y plan para recalcular la previsión hasta 2036); despliegue de #617

- **Despliegue de #617** (`main` `1c32f46`): «Verify and deploy Pages», ejecución **1410**, salió sola con el push y terminó en verde a las 13:46Z del 14/11 (verify 52 min, deploy 15 s). «Published availability» **339** (a mano), en verde; la programada **338** (13:32Z) también.
- **#618 fusionado** por squash a las 14:22Z del 14/11 (`main` `1c32f46` → `ff14a48`), con su CI en verde (ejecución 1412, `verify` 13:17–14:21Z). Su despliegue y su «Published availability» se anotan en el próximo PR.
- **Peticiones del hogar (14/11):**
  1. «Analiza la app de manera crítica… más de 40 funciones nuevas… previsiones y actualización de datos… inversiones, deuda actual y nueva».
  2. Recalcular las previsiones hasta 2036: el libro de origen no tenía gasto variable, solo fijos y suscripciones; las suscripciones se pagan con la Mastercard Carrefour. «Me lo propones y ejecutamos».
  3. Un plan agresivo de saldo de deuda con un préstamo que pediría un miembro del hogar (condiciones del pantallazo de un simulador bancario), en una sección ligada a Deuda, para verlo en pareja y con los parámetros editables.
- **Qué se hace:**
  - **Deuda › Préstamo** (`#deuda-prestamo`, quinta pestaña entre Comparar y Contratos):
    - `canonical-loan-payoff-plan.js` (nuevo, puro): `loanTerms` (cuota francesa redondeada como el banco, intereses = cuota × plazo − capital, TAE como TIR sobre lo recibido con la comisión de apertura) y `plan` (qué cancela: por defecto solo lo más caro que la TAE, de mayor a menor, la última en parte; a mano, lo elegido; sobrante y capital que bastaría; cuatro caminos con el motor de «Camino a deuda cero»: hoy, con préstamo, plan agresivo y mismo esfuerzo sin préstamo; política de deuda; avisos). La hipoteca, fuera por defecto.
    - `canonical-debt-payoff-path.js`: opción `redirectFreed` (bola de nieve: desde el mes siguiente a saldar una deuda, su cuota va a la siguiente) y `extraApplied` por fila. Sin la opción, el resultado es idéntico (prueba de igualdad).
    - `prestamo-deuda-ui.js` y `prestamo-deuda.css`: controles fijos en `index.html` (no se repintan), resultado en `#prestamoResultado`; condiciones recordadas con `storageKey("deuda-prestamo-saldar")`, que viaja en la copia (`BACKUP_LOCAL_STORES`). De `Taller.png` la política con ✓/✕ y «Probar a 60 meses»; la oferta imita el simulador del banco. Sin nada que cancelar, solo la oferta, el porqué y la elección (comparar caminos sería pedir dinero para dejarlo parado).
    - Cableado: `views/deuda.js` (pestaña, flujo y `renderDeudaPrestamo`), `app.js` (+11 líneas, 32.086 de 32.203: vista, trozo diferido, cabecera «Deuda · Préstamo», naturaleza «simulación», `case`, clave de la copia; `views/deuda.js?v=20261114pre1`), menú avanzado, lanzador (`e17-experience.js`), sitio publicado, service worker y Novedades.
    - Gobierno: `docs/gobierno/superficie.json` con `#deuda-prestamo: 4` y una excepción fechada (+4, petición expresa del hogar).
  - **Novena auditoría** (`docs/PROPUESTA_NOVENA_AUDITORIA_2026-11-14.md`, propuesta): diagnóstico crítico (la previsión ha estado sesgada al alza; superficie; el cuello de botella es clasificar; Deuda e Inversión sin una respuesta), lo que hay que comprobar antes de pedir el préstamo (finalista «coche ecológico», titularidad y CIRBE, seguro, comisión por amortizar antes, recaída, posible usura de una revolving), **el plan para recalcular la previsión hasta 2036** (método en 7 pasos con backtest y criterio ≤ 10 %; asistente de 4 pasos; opciones A y B; choque con D-N11) y **53 funciones** en 9 áreas, con lo que no hacer y la secuencia de 90 días. Decisiones nuevas para el hogar: **D-N12** (recálculo; sobre todo si la Mastercard Carrefour se paga entera o aplazada), **D-N13** (tipo de préstamo y TIN real), **D-N14** (orden de las 12 primeras) y **D-N15** (retiradas).
  - ESTADO §2 (fila nueva) y §8 (nota del 14/11); §0 del backlog de noviembre.
- **No se hace (y por qué):**
  - El recálculo de la previsión: el hogar pidió proponerlo antes de ejecutarlo, y D-N11 dice «sin previsión nueva hasta el 4/12». Espera a D-N12.
  - No es el rediseño de Deuda (D3, tras NTC-05): no rehace pestañas ni añade motor.
- **Límites, dichos en la pantalla:** sin seguros ni vinculaciones en la TAE; las deudas actuales con su capital, cuota y TAE declarados, sin cambios de tipo; la comisión por amortizar antes solo si se declara; sin ingresos no se juzga el ratio.
- **Pruebas:**
  - `tests/pre-prestamo-saldar.test.cjs` (17): las cifras del banco, TAE con comisión, TIN 0, rangos, selección automática y a mano, cancelación parcial, sin nada que cancelar, paridad de «hoy» con Camino, plan agresivo y mismo esfuerzo, política a 60 meses, ratio solo con ingresos, comisión por amortizar antes, `redirectFreed` sin cambio por defecto, cableado y reglas del rediseño.
  - Actualizadas: `d1-d2-deuda-tabs-contratos` (cinco pestañas), `nav1`, `navigation-structure` (26 y 44 enlaces), `arq3` (128 motores).
  - e2e «Deuda › Préstamo para saldar» en `qa1` (1280 y 390 px, `@safari`) y axe completo con contraste en claro y oscuro en `opt4`; inventario de superficie regenerado con la e2e de XGO-01.
- **Validación:** `npm run verify` 6.626/6.626 (lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); e2e «Deuda › Préstamo para saldar» 2 de 2 y XGO-01 en verde; axe de la pestaña 2 de 2.

## Cierre de sesión — 14 de noviembre de 2026 (467): #617 publicado; el extracto del hogar dice que los movimientos estaban al día y que lo atascado es clasificar

- **#617 fusionado** a las 12:53:31Z por squash (`main` `99aed85` → **`1c32f46`**), con el CI de su cabeza `9668cb7` en verde (ejecución 1409, `verify` de 12:00:42Z a 12:52:58Z; `deploy` se salta en los PR).
  - **El push de la fusión sí disparó «Verify and deploy Pages»: ejecución 1410**, en curso desde las 12:53:38Z al escribir esta entrada. Su resultado y el número de «Published availability» se anotan en la entrada siguiente; queda una comprobación programada en este hilo para las 13:44Z.
- **Extracto del hogar (14/11)**, importado de nuevo en Importar v2 para «ver cómo se actualiza y desbloquear» (capturas en la conversación; sin importes aquí, el repositorio es público):
  - CaixaBank, del 7/8 al 12/11: **200 movimientos, 0 nuevos**, «cuadra al céntimo». Mes a mes: agosto y noviembre «el extracto no cubre el mes entero» (por las fechas del propio extracto), septiembre «confirmado: ya estaba todo», octubre «firmado y confirmado». Botón: «Importar (no hay movimientos nuevos)».
  - Comprobado en `importar-extracto-ui.js`: importar aun sin nuevos registra el periodo cubierto (`FinanceCobertura.registrar`) y aplica la oferta de saldo final (`applyDatosImportarBalanceOffer`), dentro del lote y con «Deshacer». Se recomendó al hogar pulsarlo y ajustar el periodo solo si en el banco eligió otras fechas.
- **Corrección de una lectura de Claude (entrada 464):** «el bucle de datos está parado, un solo día de importación» era incorrecto en su mitad de datos. Los movimientos estaban al día hasta el 12/11; lo que sigue sin usarse es el repaso semanal. **El atasco es clasificar:** 71 % del gasto con partida frente al 95 %. Anotado en `docs/REVISION_POST_CIERRE_2026-11.md` («Corrección del 14/11»).
- **D-N11, decidida por el hogar el mismo 14/11 («Decidida: sí», a propuesta de Claude):** la prioridad hasta el 4/12 pasa de «que entren los datos» a **«que lo que entra quede con partida»**: clasificar hasta el 95 % antes del 1/12, con el repaso semanal como momento para hacerlo. Sigue sin construirse previsión nueva hasta la revisión de salida.
- **Tarea del hogar nueva, H-37:** clasificar lo pendiente de agosto a noviembre con #617 ya publicado (recargando la app antes) y mandar la línea de Clasificar del medidor. Antes de publicarse, los grupos sin propuesta quedarían «sin tipo anotado».
- **Documentación al día:** §0, §5.7 (H-37) y §7 (D-N11) de `BACKLOG_NOVIEMBRE_OLEADA_1.md`; la hoja de revisión; esta entrada; el traspaso del hilo en `docs/traspasos/2026-11-14_traspaso.md`. ESTADO.md ya recogía #617 (§2 y §8, paso 6).
- **Validación:** solo documentación; `npm test` 6.609/6.609.

## Cierre de sesión — 14 de noviembre de 2026 (466): el medidor dice de qué tipo eran los grupos sin propuesta de Clasificar; y los despliegues de #615 y #616

- **Despliegues de #615 y #616** (sin anotar hasta hoy; comprobados en GitHub Actions):
  - **#615** (`main` `137a8a6`): «Verify and deploy Pages», ejecución **1406**, salió sola con el push y terminó en verde a las 20:08Z del 13/11. «Published availability» **335** (a mano), en verde; la programada 334 también.
  - **#616** (`main` `99aed85`): ejecución **1408**, sola con el push, en verde a las 21:34Z del 13/11. «Published availability» **336** (a mano), en verde; la programada 337 del 14/11 a las 06:15Z también.
  - Esta vez el push de la fusión sí disparó el despliegue (con #614 no lo hizo, entrada 464).
- **Petición del hogar:** «adelante con el tipo en el medidor», a propuesta de Claude.
- **Por qué:**
  - En noviembre, 5 de 7 grupos se aceptaron sin propuesta. Qué señal le falta a la propuesta depende de qué eran: Bizum a personas, transferencias o comercios nuevos (entrada 465).
  - El medidor solo guardaba la confianza, si fue tal cual, los segundos y si se deshizo. Esos grupos ya están clasificados y no vuelven a Clasificar: preguntar al hogar dependía de su memoria, y la revisión del 4/12 se habría encontrado igual.
- **Qué se hace:**
  - `views/clasificar-v2.js`: `clasV2Tipo(group)`. Primero cómo se pagó, en el concepto o el detalle: **Bizum**, **transferencia** (también «trf», «transf», «traspaso») o **recibo** («recibo», «domiciliación», «adeudo»). Si no, **comercio sin reglas** (el concepto tiene la palabra de comercio que buscan las reglas, `clasV2Merchant`) o **sin nombre reconocible** («TPV 4455 12»). Al aceptar un grupo sin propuesta, el tipo va al medidor. `?v=20261114tipo`.
  - `medidor-utilidad.js`: `TIPOS_SIN`; el registro de calibración lleva `o` (el tipo) **solo si no había propuesta y solo con uno de los cinco**. Nunca el concepto ni el importe. `calibracion().sinPorTipo` y la frase: «5 grupos sin propuesta (3 Bizum, 1 transferencia, 1 comercio sin reglas)», de más a menos. Los registros de antes del 14/11 no llevan tipo: salen como «N sin tipo anotado» y, si ninguno lo lleva, la frase de siempre. `?v=20261114tipo`.
  - Hoja de revisión (`docs/REVISION_POST_CIERRE_2026-11.md`, Clasificar el 4/12): qué señal mejorar según el tipo que domine, y nada que construir con menos de 5 grupos con tipo.
  - ESTADO §2 (XDA-05 PR-1) y §8 (paso 6), y §0 del backlog de noviembre.
- **Límites, dichos:**
  - Solo mide los grupos **aceptados** sin propuesta, como el «5 de 7». Los saltados o los que acaban en «Por clasificar» no llevan tipo.
  - El medidor cuenta por dispositivo: lo del iPhone y lo del ordenador salen aparte.
  - Con muestras de 5 a 10 grupos al mes, es una señal para elegir, no una prueba.
- **Pruebas:**
  - `tests/xda05-calibracion-clasificar.test.cjs` (+2): el tipo solo en los «sin» y solo de la lista, al guardar y al leer; la frase, el orden, los de antes y la frase de siempre sin tipos.
  - `tests/redis-a5-clasificar.test.cjs` (+1 y una línea): los cinco tipos con conceptos de ejemplo, que Clasificar y el medidor usan los mismos cinco, y que al aceptar solo el grupo sin propuesta lleva tipo.
  - e2e «XDA-05 · Calibración de Clasificar» en `qa1`: el grupo sin propuesta guarda `o: "comercio"` y el informe dice «(1 comercio sin reglas)».
  - `tests/cierre-coste.test.cjs`: la versión nueva del medidor.
- **Validación:** `npm run verify` 6.609/6.609 (lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); e2e de Clasificar, XDA-05, medidor, Funciones en prueba y Cierre: 14 de 14.

## Cierre de sesión — 13 de noviembre de 2026 (465): el repaso semanal, cada domingo en el calendario del móvil

- **Petición del hogar:** «continúa», con la prioridad que decidió el mismo día: hasta el 4/12, que entren los datos y no más previsión (entrada 464).
- **Por qué esto:**
  - El repaso semanal «aporta» (respuesta del hogar), pero en noviembre no se hizo ninguno.
  - Hoy, donde sale su línea, se vio 7 días de 7. No falta encontrarlo: falta el hábito.
  - Los recordatorios del `.ics` (WP-32) tenían siete tipos y ninguno para el repaso.
- **Qué se hace:**
  - `canonical-reminders.js`: tipo nuevo `weeklyReview`, encendido por defecto.
    - Un evento cada domingo del horizonte (`REVIEW_WEEKDAY = 0`, el último día de la semana del repaso, de lunes a domingo), con su alarma.
    - Título sin importes: «Repaso semanal de las cuentas · unos 5 min». El detalle dice desde dónde se abre.
    - Con 6 meses de horizonte son 26 eventos: caben de sobra bajo el tope de 150.
  - `recordatorios-ui.js` y `index.html`: su casilla en «Recordatorios en el calendario del móvil» (Ajustes) y su nombre en el resumen («repasos semanales»). `?v=20261113repaso`.
  - Novedades: una línea. **Para tenerlo, el hogar tiene que volver a descargar el fichero** (Ajustes › Recordatorios › «Descargar recordatorios (.ics)»), porque el `.ics` no se actualiza solo.
- **Lo que no se hace, y por qué:** mejorar las propuestas de Clasificar. En noviembre, 5 de 7 grupos se quedaron sin propuesta.
  - La propuesta usa dos señales: las reglas del mismo comercio y el nombre de una partida dentro del concepto.
  - Qué señal falta depende de qué conceptos eran: Bizum a personas, transferencias o comercios nuevos.
  - Con 7 grupos y sin verlos, construirlo sería otra vez trabajar a ciegas. **Se pregunta al hogar** de qué tipo eran, sin importes.
- **Pruebas:**
  - `tests/recordatorio-repaso-semanal.test.cjs` (3): domingos, el primero y el último, título y `.ics`, encendido por defecto y apagable, y la casilla.
  - Las que construyen «solo un tipo» apagan también `weeklyReview` (`wp32`, `wp40`, `wp20`, `fis3`), igual que con `forecast` en FX-41.
  - La e2e de WP-32 cuenta 8 casillas y busca el título del repaso en el fichero descargado.
- **Validación:** `npm run verify` 6.606/6.606 (lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); e2e de WP-32, CIRBE y FX-41: 8 de 8; axe de Ajustes: 5 de 5.

## Cierre de sesión — 13 de noviembre de 2026 (464): la hoja de las revisiones del 14 al 20/11 con la lectura del medidor; el medidor no anotaba la Previsión nueva; y #614 publicado, con un despliegue que no salió solo

- **#614 (XDA-10 PR-3) publicado:**
  - Fusionado a las 14:47Z (`main` **`e5e6868`**), con el CI de su cabeza `1533e39` en verde, Safari incluido.
  - **El push de la fusión no disparó «Verify and deploy Pages».** GitHub devolvió un 502 a la llamada de fusionar, aunque la fusión entró, y no salió ninguna ejecución para `e5e6868`. El sitio se quedó en `6b5be92` (#611, desplegado a las 13:58Z) hasta que lo vio la comprobación programada de las 15:50Z.
  - Se lanzó a mano el mismo workflow (`workflow_dispatch` sobre `main`, ejecución 1402). `verify` y `deploy` salieron en verde, y el artefacto se publicó a las 16:37:30Z. «Published availability» (ejecución 333) también salió en verde, sobre `e5e6868`.
  - **Lección:** tras una fusión, mirar que exista la ejecución de despliegue de ese commit, no solo que el CI del PR estuviera en verde.
- **Sesiones:** a petición del hogar, todo pasa por un solo hilo.
  - Se archivaron las sesiones terminadas de #607, #608/#610, XDA-04 PR-2, «Mejoras app financiera» y #611.
  - La comprobación programada de FX-41 del 23/11 se rehízo en este hilo y se borró la de la sesión archivada.
- **Petición del hogar:** «la que tú creas mejor».
  - Del P0 y el P1 no queda nada que Claude pueda hacer sin el hogar.
  - Lo que más desbloquea son las revisiones del 14 al 18/11, de las que dependen D1-D2 y la navegación de 5 destinos. No tenían hoja de criterios: la de `docs/REVISION_POST_CIERRE_2026-11.md` llegaba hasta el 12/11.
- **Qué se hace:** una sección nueva en `docs/REVISION_POST_CIERRE_2026-11.md`, «Del 14 al 20/11». Lleva el criterio escrito antes de ver los datos para seis revisiones: Plan › Mes (14/11), Hoy (16/11), Clasificar, Cierre y Dinero parado (18/11) y Previsión (20/11). Lleva también la recomendación para D-N2, D-N5 y D-N7, con fecha 18/11.
- **Lo que la hoja corrige** (propuestas de Claude, a consultar):
  - **Cierre nuevo y H10 no se pueden juzgar el 18/11.** Su métrica es «cierres firmados desde aquí» y desde el 4/11 no ha habido ningún cierre. Se propone el 4/12, tras el cierre de noviembre.
  - **Clasificar y H12, tampoco.** La decisión del 4/11 dice «con el cierre de noviembre», que es del 1 al 3/12. Se propone el 4/12. Para H12, si entonces hay menos de 10 grupos de confianza alta medidos, se decide bajar la puerta o retirar la propuesta, en vez de esperar meses.
  - **Hoy (16/11), sin un tercer aplazamiento sin medir.**
    - La línea base de WP-02 está pendiente desde el 16/10, y Hoy cambió el 9/11 y el 13/11.
    - Dos salidas: hacer los tres intentos ese día (unos 3 minutos) o pasar la métrica al uso.
  - **Previsión (20/11):** si no llega a 2 días por semana, aplazar al 4/12 y no apagar, porque cambió mucho el 13/11 con #607.
- **El hogar mandó las capturas del medidor de noviembre** (Ajustes › Uso de la app; del 1 al 13/11, en su dispositivo). Al leerlas aparece un fallo:
  - **Fallo del medidor (XGO-02):** «Previsión nueva» salía «aún sin usar» aunque se abriera.
    - **Causa:** `previsionV2Render()` solo anotaba la visita si la pestaña estaba a la vista al pintar. La vista se pinta con Plan, casi siempre con «Mes» delante.
    - Al pulsar «Previsión», `setPlanTab()` (`app.js`) solo quita el `hidden` del panel, sin repintar.
    - Comprobado en Chromium: abrir Plan y pulsar «Previsión» anotaba `plan-v2`, pero no `prevision-v2`.
  - **Arreglo** (`views/prevision-v2.js`, sin tocar `app.js`):
    - `previsionV2AnotaVista()` anota solo si Plan, el panel y la vista nueva están a la vista.
    - La llaman el pintado y un `MutationObserver` del `hidden` de los tres. Así vale para cualquier vía: la pestaña, el punto de Hoy, «Ver la previsión» o «Hasta 2036».
    - `?v=` del script: `20261113xgo02vista`.
  - **Pruebas:**
    - `tests/xgo02-prevision-vista.test.cjs` (1).
    - e2e «XGO-02 · Previsión vista» en `qa1`: con «Mes», 0 visitas; al abrir «Previsión», 1. Falla sin el arreglo y pasa con él.
  - **Los demás contadores con «aún sin usar», revisados:**
    - `plan-v2` sí anota: comprobado en el navegador.
    - `prevision` (FX-62, Herramientas) y `escenarios` se anotan al pintar su propia vista, que se pinta al abrirla. No tienen el mismo problema.
- **Lectura del medidor**, añadida a la hoja:
  - Hoy: 7 días, 1 acción y 473,3 s hasta la primera acción. La métrica de tiempo no sirve para una pantalla que se lee: se propone graduar por uso.
  - Clasificar:
    - 0 % tal cual (0 de 2), 5 de 7 grupos sin propuesta y 71 % del gasto con partida.
    - 0 grupos de confianza alta: se propone retirar «aceptar en bloque» (H12) y mirar la cobertura de las propuestas.
  - Repaso semanal: sin usar en noviembre, con un solo día de importación. El bucle de datos está parado.
  - Previsión nueva: sin dato por el fallo. Su revisión pasa al 4/12.
  - **Propuesta:** priorizar estas tres semanas que entren datos y aplicar el 4/12 la regla de parada con datos de verdad.
- **Decisiones del hogar sobre la hoja (13/11)** — «1- a veces, 2- aporta, 3- sí»:
  - Usa la app «a veces» en el iPhone, donde el medidor cuenta aparte. El repaso semanal «aporta» y se queda.
  - Hoy se gradúa por uso. En `funciones-en-prueba.js`, la métrica pasa a «días con Hoy visto sin pulsar «Ver todo el detalle»».
  - **H12: se retira «aceptar en bloque»** (XDA-05 PR-2).
    - `medidor-utilidad.js` deja de enseñar la puerta en la línea de Clasificar, aunque `calibracion().puerta` se sigue calculando.
    - Pruebas al día: `tests/xda05-calibracion-clasificar.test.cjs` y la e2e de Clasificar en `qa1`.
  - Cierre nuevo con H10, Clasificar y Previsión nueva se revisan el **4/12**. Plan › Mes, con el plan de diciembre; Dinero parado, en enero.
  - D-N2, D-N5 y D-N7 quedan confirmadas.
  - **Prioridad hasta el 4/12: que entren los datos.** No se construye más previsión hasta la revisión de salida.
  - Anotadas en la hoja, en el §0 y las tareas del hogar del backlog, en `BACKLOG_DEFINITIVO.md` (H10, H12 y calendario) y en ESTADO §8, paso 6.
- **Validación:** `npm run verify` 6.603/6.603 (lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke); e2e de Previsión, Plan, FX-1x a FX-5x y XGO-02: 78 de 78. Con las decisiones del hogar aplicadas: `verify` 6.603/6.603 y e2e de Clasificar, XDA-05, Funciones en prueba, medidor y XGO: 16 de 16.

## Cierre de sesión — 13 de noviembre de 2026 (463): XDA-10 · PR-3, «Antes de decidir» en los simuladores de inversión; y #610 fusionado

- **#610 fusionado** el 13/11 a las 11:24Z, por squash (`main` `9baea44` → **`c342409`**, con el mismo árbol que su cabeza `7d8566d`):
  - El CI de esa cabeza salió en verde en todos sus pasos, Safari incluido (ejecución 1390, de 10:20Z a 11:23Z).
  - Lo fusionó la sesión que lo llevaba, 30 s después del verde. Su línea del §0 del backlog fue en #612, fusionado a las 12:20Z (`main` `406aa29`). Esta sesión abrió otra para lo mismo (#613) y la cerró como duplicada. Este PR integra `main` con las dos líneas: la de XDA-10 arriba y la de #610 debajo.
  - **Despliegue a Pages** del push a `main` (ejecución 1393): en verde en todos sus pasos, Safari incluido. El job `deploy` subió el artefacto verificado a las 12:15:36Z.
  - **Sitio publicado:** «Published availability» (`availability.yml`), lanzada a mano a las 12:19:50Z sobre `c342409` porque la programada de las 12:17Z aún no había corrido. En verde: la portada, `app.js`, `data.js` y `version.json` responden y llevan lo que deben.
    - No mira `laboratorio-ui.js` uno por uno. Va en la lista del sitio publicado, y el smoke del CI lo valida sobre el mismo artefacto.
    - Desde el contenedor de Claude no se llega a `github.io` (el proxy rechaza el host), así que la comprobación es esa.
- **Petición del hogar:** «continúa con la siguiente tarea del backlog».
- **Por qué esta fila:** en el P0 de noviembre no queda nada que pueda hacer Claude (entrada 461). En el P1, la nota de XDA-10 PR-2 (fila 11) dejaba pendiente «los simuladores de inversión (PR-3)», sin puerta ni dependencia del hogar. Lo demás del P1 sigue esperando: FX-21 resto y H-36 al hogar; D1-D2 y la navegación, a las revisiones del 14 al 18/11; WP-34 y WP-54 son de enero y diciembre.
- **Qué simuladores de inversión miran los saldos** (revisados los seis de Inversión):
  - **Aportación a un plan de pensiones** (A15-4, Inversión › Jubilación): «tras aportar, seguirían X por encima de la reserva protegida» o «la dejaría por debajo». Es la cuenta corriente frente a la reserva: los saldos le pueden dar la vuelta.
  - **Guardarraíl del simulador de apalancamiento** (AP3, Inversión › Deuda y apalancamiento; el escalonado LEV14 usa el mismo): el colchón frente a su suelo.
  - **La garantía del Lombard** (APX3) ya la tenía desde el PR-1. El rescate de pensiones, la cartera, el rebalanceo y el desapalancamiento no deciden con saldos: no llevan línea.
- **Qué se hace** (`antes-de-decidir-ui.js`, con el mismo motor `canonical-decision-freshness.js` y las mismas reglas de honestidad):
  - `antesDeDecidirPensionHtml`: el margen es lo que queda sobre la reserva. Si la aportación ya la rompe, solo cambiaría si ha entrado dinero, que no se estima («conviene actualizar»). Sin saldo con que medirlo, nada.
  - `antesDeDecidirApalancamientoHtml`: el margen es el colchón menos su suelo. **Solo cuando lo decide el colchón:** si el guardarraíl lo para la cuota de la deuda actual o una incidencia de deuda, unos saldos frescos no lo cambian y no se dice nada. Si solo lo para el colchón, «conviene actualizar». La línea va en la caja del guardarraíl, así que sale una vez para los dos simuladores.
  - `app.js`: las dos llamadas, **sin líneas nuevas** (32.075 de 32.203). Su sello `?v=` no cambia: las llamadas usan `?.`, así que un `app.js` en caché con el script nuevo, o al revés, no rompe nada. Sí cambia el de `antes-de-decidir-ui.js`.
  - La ficha de «Antes de decidir» en Funciones en prueba nombra los dos simuladores nuevos, y Novedades lleva su línea.
- **Pruebas:**
  - `tests/xda10-pr3-antes-de-decidir.test.cjs` (4): pensiones (le da la vuelta, no la cambia, rompe la reserva, sin saldo, al día, por calendario, apagada), apalancamiento (superado, holgado, parado solo por el colchón, parado por la cuota con el colchón bien y mal, sin colchón, al día) y que `app.js` pide las dos líneas.
  - e2e «XDA-10 · PR-3» en `qa1`: pensiones a 390 (`@safari`) y 1280 px con los cuatro estados; apalancamiento a 1280 px, con el colchón a una distancia fija del suelo para no depender de la demo.
  - axe de la línea en el simulador de pensiones, en claro y en oscuro (`opt4`). Ninguna prueba de axe miraba aún la línea «Antes de decidir».
- **Validación** (sobre la cabeza de #610, con el mismo árbol que `c342409`, el `main` de después):
  - `npm run verify` en verde: 6.597/6.597, con lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke.
  - e2e de XDA-10 (PR-1, PR-2 y PR-3): 8 de 8. axe de la línea: 2 de 2. Safari, en el CI.
  - **CI de la rama ya integrada con #612** (`74c6cc3`): en verde en todos sus pasos, Safari incluido, de 12:22Z a 13:14Z.
  - **Con #611 dentro** (`main` `6b5be92`, integrado después; las dos entradas querían ser la 462, y esta pasa a la 463):
    - `npm run verify` en verde: 6.602/6.602.
    - e2e de XDA-10, apalancamiento, AP1, AP3 y LEV: 33 de 33.
    - axe de la línea: 2 de 2.
- **Visto de paso, fuera de esta tarea:** el bloqueo «El colchón de emergencia no llega al suelo» del guardarraíl de apalancamiento enseña las cifras con `toFixed(2)` («12345.67», sin € ni miles), contra la decisión 7 de `docs/rediseno/ESTADO.md`. Se arregla en origen, en el motor, en una tarea aparte (ESTADO §5): la propuso esta sesión y otra la hizo en #611, fusionado a las 13:12Z (`main` `6b5be92`, entrada 462). No choca con este cambio: las pruebas de aquí leen el título del bloqueo y su `id`, no el detalle con las cifras. Comprobado con los dos juntos (abajo).
- **XDA-10 queda completa** (PR-1, PR-2 y PR-3). Su revisión sigue la de Funciones en prueba: si nunca salta porque los datos siempre están al día, queda como etiqueta.
## Cierre de sesión — 13 de noviembre de 2026 (462): el guardarraíl de apalancamiento (AP4) da las cifras en formato español

- **Qué se pintaba mal:**
  - En Inversión › Deuda y apalancamiento › «Simulador de apalancamiento» (`#ap3BarrierStatus`), los dos bloqueos con cifras salían con formato de programador.
  - El colchón salía con `toFixed(2)`: «El colchón actual (12345.67) no llega al suelo configurado (15000.00)».
  - La cuota salía con punto decimal: «35.2%».
  - Va contra `docs/rediseno/ESTADO.md` §3 (decisión 7) y §5 (los textos de los motores se arreglan en origen, motor a motor).
- **Qué se hizo:**
  - `canonical-leverage-barrier.js` (motor puro) formata él mismo con dos funciones nuevas: `euros()` (enteros, punto de miles, «€», «−» si es negativo) y `percentOneDecimal()` (coma decimal, espacio antes de «%»).
  - Mismo criterio que `euros()` de `canonical-decision-freshness.js`, sin `Intl`: es-ES no agrupa los millares de 4 cifras.
  - Ahora sale «El colchón actual (12.346 €) no llega al suelo configurado (15.000 €)» y «el 35,2 % del ingreso mensual neto, por encima del 35 % que…».
  - Versión del script en `index.html`: `20261113ap4fmt`.
- **Lo que no cambia:**
  - `id`, `title`, umbrales y campos del resultado (`checks[].value` sigue siendo la proporción en bruto).
  - Ningún consumidor lee el texto del detalle: `app.js` lo pinta tal cual y las pruebas comparan por `id`.
  - La etiqueta interna del check no se pinta en ninguna pantalla, pero también pasa a «…del 35 % del ingreso» (petición del hogar).
- **Prueba:** `tests/fmt-leverage-barrier-cifras.test.cjs` (5).
  - Comprueba los dos textos enteros, la agrupación con 4 y 7 cifras, el signo negativo, el 35,0 % y el 123,5 %.
  - Comprueba también la etiqueta del check y que el motor no usa `toFixed`.
- **Validación:**
  - `npm run verify` en verde: 6.594/6.594 más lint, typecheck, a11y, rendimiento, build, privacidad y smoke.
  - e2e de `qa1` con apalancamiento (XDA-10 y las demás de `-g "XDA-10|apalanc|AP3|AP1|LEV"`): 30/30.
  - En la app servida desde `dist`, forzando los dos bloqueos, la caja enseña «12.346 €», «15.000 €» y «35,2 %», sin errores de página.
  - Con los datos de demo el guardarraíl pasa y no enseña ningún bloqueo.
  - Tras el cambio de la etiqueta (mismo PR), `npm test` 6.595/6.595, lint y typecheck en verde; el `verify` completo, el del CI.
  - Tras fusionar `main` con #610 en la rama (conflicto solo en este documento; esta entrada pasa de 460 a 462), `npm test` 6.598/6.598, lint y typecheck en verde.

## Cierre de sesión — 13 de noviembre de 2026 (461): XGO-01 PR-4, Laboratorio sale de app.js; el margen bajo el techo vuelve a ~130 líneas

- **Petición del hogar:** «sigue con el backlog».
- **Por qué esto y no otra fila:**
  - **P0 de noviembre (§5.1):** sin filas que pueda hacer Claude. Todo está hecho, llega con #607 (FX-03, FX-43) o lo tiene el hogar (H-35; WP-23 espera a H-03).
  - **P1 fuera de #607:**
    - FX-21 resto: espera al hogar.
    - D1-D2 y la navegación de 5 destinos: esperan a las revisiones del 14 al 18/11 (ESTADO §8).
    - WP-34 y WP-54: son de enero y diciembre.
  - **FX-40, «falta medir el plan por separado»:** obliga a guardar la entrada entera del plan en cada foto, algo que se descartó a propósito por el peso. Además toca Previsión, que #607 acababa de reescribir.
  - **Lo que sí estaba desbloqueado:** el margen de `app.js`. Con #607 y el cambio del «Deshacer», 32.401 líneas frente a un techo de 32.426, es decir, 25 líneas. La primera entrega de diciembre que añadiera lógica habría chocado con él.
- **Qué se hace:** las 33 funciones de Laboratorio («Funciones en prueba» de Ajustes, L-1…L-10, T-4, OPT-2) y del informe de uso de la app (ARQ-0) pasan tal cual al nuevo `laboratorio-ui.js`.
  - El corte se hace con `acorn`, no a ojo: cada declaración de función de primer nivel del tramo, con los comentarios que lleva encima.
  - **Solo funciones.** Las constantes y variables siguen en `app.js`, porque `laboratorioSelectedHash` se inicializa con `LABORATORIO_CATALOG`, que se declara allí: en un script que carga antes, aún no existiría.
  - Las funciones de días de cargo del mismo tramo (WP-04, WP-08) se quedan en `app.js`: son de otro dominio.
- **Resultado:** `app.js` pasa de 32.399 a 32.073 líneas, y a **32.075** ya integrado con `main` (con #607). El techo baja por el trinquete (P7) a **32.203**: 128 líneas de margen.
- **Sin choque con #607** (preparado cuando aún salía el 16/11; al final se fusionó el 13/11, entrada 459, y esta rama se integró con `main` después):
  - La etiqueta `<script>`, el service worker y la lista del sitio publicado van en huecos que #607 no toca. Fusión de prueba de #607 encima: sin conflictos y `npm test` 6.593/6.593.
  - **El sello de `app.js` en `index.html` no cambia, a diferencia de la PR-3.** #607 cambia justo la línea anterior, y cambiarlo daría conflicto. Tampoco hace falta: un `app.js` viejo en caché junto al script nuevo declararía dos veces las mismas funciones, idénticas, y eso no es un error. Solo lo serían `let` y `const`, y no se mueve ninguno.
- **Pruebas:** en `tests/xgo01-sin-funciones-duplicadas.test.cjs`, una nueva, que comprueba:
  - las funciones están en `laboratorio-ui.js` y no en `app.js`;
  - ese fichero solo tiene funciones y comentarios;
  - las constantes y variables siguen en `app.js`;
  - se carga antes que `app.js`;
  - figura en la caché del service worker y en el sitio publicado.

  `FICHEROS_APP` lo incluye, y `tests/arq4-techo-app-js.test.cjs` lleva el techo nuevo con su historia.
- **Validación:**
  - `npm run verify` en verde (6.535/6.535 antes de integrar `main`; 6.593/6.593 después, con #607 dentro).
  - Ya integrado con `main`: 62 de 62 e2e y a11y de Firmar cierre, Registrar gasto, carta del mes, Ajustes, Laboratorio, XGO y Deshacer.
  - **Playwright completo en local** (e2e, a11y y perf-screens): 383 de 385. Ninguno de los dos fallos es de este cambio, y los dos eran de la prueba:
    - **Contraste de la carta del mes (WP-29, a11y):** «renderCierre is not defined». En `main`, antes de #607, fallaba 3 de 12. La prueba esperaba a `recordCartaMes` y al título de Cierre, que pueden estar listos antes de que llegue la vista diferida `views/cierre.js`.
      - #607 traía el mismo arreglo (esperar también a `renderCierre`). Al integrar `main` se queda el suyo; con él, 24 de 24.
    - **«Registrar gasto · el día 2 va a noviembre» (e2e):** `null.entries` al leer `capture-log` justo después de cerrar el diálogo.
      - **Causa:** el formulario es `<form method="dialog">`. Al enviar, el diálogo se cierra al instante, pero el evento `close`, que es el que guarda (`submitHomeQuickExpense` → `recordCaptureLog`), llega en una tarea aparte. Con la máquina cargada, la lectura de la prueba podía adelantarse.
      - Para una persona no tiene efecto: el guardado llega milisegundos después.
      - **Arreglado en la prueba:** espera a que la entrada esté guardada antes de leerla. Igual en «Registrar gasto sin tarjetas», que tenía la misma carrera.
      - Comprobado: 16 de 16, las dos pruebas ×8 con 4 procesos en paralelo para cargar la máquina.

## Cierre de sesión — 13 de noviembre de 2026 (460): el «Deshacer» se cierra al cambiar de pantalla (tapaba «Firmar cierre» a 390 px); #608 desplegado y #607 comprobado sobre el main nuevo

- **#608 (DISK-IO):** fusionado el 12/11 a las 21:34Z (main `329feee`). «Verify and deploy Pages» en verde y la comprobación del sitio publicado de las 23:34Z, también.
- **#607 sobre el main nuevo** (fusión de prueba en local, sin tocar su rama):
  - Sin conflictos: `PROJECT_STATE.md`, `app.js` e `index.html` se combinan solos.
  - `npm test` 6.590/6.590 (las 6.583 de #607 más las 7 de DISK-IO). Lint, tipos, accesibilidad, rendimiento, build, privacidad y smoke, en verde.
  - `app.js` fusionado: 32.400 líneas (techo ARQ-4, 32.426) y 1,72 MB (techo, 2 MB). Con el cambio del «Deshacer» (abajo), 32.401: **quedan 25 líneas de margen**, y lo siguiente que añada lógica debe ir en un módulo aparte.
  - Con `-X ours` el árbol fusionado es idéntico al de una fusión normal, y los ficheros de DISK-IO quedan intactos. Aun así, la tarea del 16/11 decía «fusión normal con -X ours», que ante un conflicto tiraría en silencio la parte de main. Quedó sin efecto: #607 se fusionó el 13/11 y la tarea se borró (entrada 459).
- **«Ensayo del cierre» a 390 px fallaba al azar** (en local, de 2 a 6 de cada 10; en el CI pasaba):
  - **Causa, comprobada con la prueba instrumentada:** el aviso de «Deshacer» de la regla creada en el paso de clasificar dura 10 s y flota sobre la parte baja de la pantalla. Según dónde quedara el desplazamiento, «Firmar cierre» quedaba debajo (y = 770 de 844 px), y el clic forzado (`force: true`, por `aria-disabled`) caía en `#undoToastMessage`. En las 6 fallidas de 10, el clic cayó en el aviso; en las 4 buenas, en el botón.
  - **No era solo la prueba: a una persona en el móvil le pasaba lo mismo.** Tocaba «Firmar cierre» y no ocurría nada, porque el toque caía en el aviso.
  - **Decisión del hogar (13/11):** «que el aviso se cierre al cambiar de pantalla».
    - `setActiveView` (`app.js`, +1 línea) llama a `hideUndoToast()` solo cuando la pantalla cambia de verdad. Repintar la misma pantalla no se come el «Deshacer».
    - Todas las vías de navegación pasan por ahí (menú, hash, `data-e17-target`, `navigateE17`), en los dos temas.
    - Revisadas las 34 llamadas a `showUndoToast`: ninguna muestra el aviso y cambia de pantalla en el mismo paso, así que ningún «Deshacer» se cierra nada más aparecer.
    - Dentro de una pantalla (pestañas, pasos del cierre, bandeja) dura sus 10 s, como hasta ahora.
  - **Pruebas:**
    - `tests/undo-toast-cambio-pantalla.test.cjs` (2): el cierre va en `if (viewChanged)`, y `hideUndoToast` vacía la pila y cancela sus temporizadores. Sin el cambio falla.
    - La e2e del ensayo comprueba que el aviso de la última regla se ve en Movimientos y se va al abrir Cierre. Además mira que lo que hay bajo el centro de «Firmar cierre» es el botón, que es lo que tocaría un dedo. `force` queda solo por `aria-disabled`.
    - Antes del cambio en la app se comprobó que esa guarda caza el fallo: sin ella, 8 de 8 con «nada tapa «Firmar cierre»».
  - `app.js`: 32.399 líneas. Con #607 encima serían 32.401 de 32.426.
- **Validación:** `npm run verify` en verde (6.534/6.534).
## Cierre de sesión — 13 de noviembre de 2026 (459): #607 fusionado hoy, tres días antes de lo previsto

- **Decisión del hogar:** «fusiona hoy». Antes de fusionar, Claude avisó del coste:
  - #607 lleva FX-03, el cambio de Hoy previsto para la semana del 16/11.
  - La semana del 9/11 ya tenía el suyo: el punto de confianza en Hoy, fusionado el 9/11.
  - Con dos en la misma semana, la revisión a los 14 días no puede atribuir a cada cambio su efecto.
  - Claude recomendaba esperar al lunes; el hogar decidió fusionar.
- **Qué se hizo:**
  - #607 fusionado (squash, `73d0606`) sobre `main` con #608. No había conflictos.
  - Antes, en local, #607 junto con `main`: `npm test` 6.590/6.590 y `app.js` en 32.400 líneas, dentro del techo de 32.426.
  - CI de la cabeza `9f055f6`, en verde.
  - Borrada la tarea programada del lunes (`trig_01W2BzURRDi2DcoSXwwmRMWc`) para que no lo intente otra vez.
- **Novedades:** las 13 líneas con fecha del 16/11 pasan al 13/11. Las de fecha futura no se enseñan hasta su día (`novedadesVigentes`, FX-41), así que no se habrían visto hasta el lunes. Los `id` no cambian. La de FX-41 sigue con fecha del 23/11, como su puerta.
- **Consecuencia:** la semana del 16/11 se queda sin cambio de Hoy nuevo. FX-41 sigue apagado hasta el 23/11 por su puerta de fecha.
- **Documentos:** «en #607, sale el 16/11» pasa a «en #607, fusionado el 13/11» en `BACKLOG_NOVIEMBRE_OLEADA_1.md` y `docs/rediseno/ESTADO.md`, más una línea en el §0 del backlog.
- **Validación:** `npm run verify` en verde (6.590/6.590).

## Cierre de sesión — 12 de noviembre de 2026 (458): DISK-IO, Supabase sin presupuesto de disco; copias ligeras, menos lecturas y menos guardados

- **Aviso de Supabase (12/11, 18:01):** «your project is running out of Disk IO Budget». El hogar pasó las cifras de la base (consultas de solo lectura en el SQL Editor):
  - **Unos 381 MB de los 500 del plan gratuito.** Al pasar de 500 MB el proyecto queda en solo lectura y la app deja de sincronizar. Es un riesgo más cercano que la lentitud.
  - `finance_state_snapshots` ocupaba 229 MB: 264 copias completas, de 830 kB de media, que nunca se borraban. `finance_audit_log`, 113 MB. El libro, las cuentas y las deudas no llegan a 10 MB.
  - 157 guardados del 31/10 al 12/11, 64 de ellos el 3/11.
  - **Lo que pesaba la copia vigente, sin comprimir:** lotes de importación 2,4 MB, libro calculado 1,75 MB, libro 810 kB, buzón de datos 387 kB, foto canónica 309 kB y motor diario 187 kB.
  - Las estadísticas de Postgres salían a cero: la instancia se reinició hace poco.
- **Por qué gastaba tanto:**
  - Cada guardado (0,65 s después de cada cambio) subía una copia completa y reescribía todas las filas del libro.
  - Al abrir la app se leían 20 copias completas, y la línea de tiempo de Datos, otras 30.
  - **Los lotes de importación se anidaban.** La foto «antes» de cada lote llevaba los lotes anteriores, cada uno con su propia foto, y deshacer nunca la usa (`undoImportBatch` pone encima la lista vigente).
- **Fase 1 · copias ligeras** (`canonical-supabase-store.js`, `canonical-e5-operations.js`):
  - `cloudState` saca de la copia de la nube lo que la app recalcula: foto canónica, libro calculado, motores y decisión calculada. En su lugar guarda `derivedFingerprint`, la huella de esa parte sin el `reason` del libro.
    - Así la huella de la copia sigue cambiando cuando cambia algo calculado, y la regla de no subir un estado idéntico (Ola 2) funciona igual. La primera versión no llevaba esa huella y la prueba de Ola 2 lo destapó: un cambio solo en lo calculado se habría quedado sin subir.
    - Las proyecciones (cuentas, libro, deudas…) se siguen sacando del estado entero.
    - El cierre y la reapertura de mes guardan también la copia ligera.
  - **Lotes:** `createImportBatch` ya no mete los lotes anteriores en la foto «antes», y `compactImportBatches` compacta al leer y al guardar los que ya existían.
  - **Comprobado en la demo:** con la copia ligera, lo calculado se rehace en las cinco pantallas, sin errores y con la misma huella. La copia pasa de 195 kB a 21 kB. Con los datos del hogar se espera bajar de unos 6 MB sin comprimir a algo cercano a 1,5 MB, a falta de medirlo.
- **Fase 2 · menos lecturas y menos guardados** (`app.js`, +7 líneas; `datos-ui.js`):
  - Al abrir la app, las 20 copias completas solo se leen si la vigente no se puede verificar.
  - La línea de tiempo de Datos lee las copias sin su contenido, que no usaba.
  - Los guardados esperan 4 s en vez de 0,65 s, y se hacen ya al ocultar o cerrar la página (`visibilitychange` y `pagehide`).
- **Fase 3 · retención** (`migrations/20261112_disk_io_retencion_copias.sql`), aprobada por el hogar el 12/11 («ok a la regla de retención»):
  - Se conservan las 30 copias más recientes, una por día de los últimos 90 días, la vigente, las de cierres, reaperturas y verificaciones (además protegidas por claves ajenas) y las de operaciones especiales.
  - Va en pasos: lectura previa, borrado en una transacción, `VACUUM FULL` y, opcionalmente, una función semanal con pg_cron. La ejecuta el hogar en el SQL Editor, después de ver la lectura previa.
  - No toca el libro ni la auditoría.
  - **Hecho por el hogar el 12/11, con las cifras reales:**
    - Lectura previa: salían 170 copias (134 MB) y se quedaban 94 (80 MB).
    - Tras el borrado quedan 94 copias.
    - Tras `VACUUM FULL`: la base pasa de unos 381 MB a **248 MB**, y las copias de 229 MB a **83 MB**.
  - **Limpieza semanal activada** (pg_cron, trabajo 1 `finance-prune-state-snapshots`, `17 4 * * 1`, activo). Usa `public.finance_prune_state_snapshots()`, la misma regla, sin permiso para `anon` ni `authenticated`. La primera ejecución es el lunes 16/11; se mira en `cron.job_run_details`. Se desactiva con `select cron.unschedule('finance-prune-state-snapshots');`.
- **Pendiente:**
  - Fase 4, si vuelve el aviso de disco con esto desplegado: reescribir solo las filas que cambian, con una función en la base.
  - Cuánto historial guardar en la auditoría (113 MB). Ahora es la tabla más grande, y recortarla borra datos, así que lo decide el hogar.
- **Pruebas:**
  - `tests/disk-io-supabase.test.cjs` (7).
  - `canonical-supabase-store` (la copia ya no es el estado entero) y el falso de `npv3-cierre-con-saldo` (con `cloudState`), ajustados.
  - Sellos de `canonical-supabase-store.js` y `canonical-e5-operations.js` a `20261112diskio`.
- **Validación:**
  - `npm run verify` en verde (6.532/6.532).
  - En local, 76 de 77 e2e de importar, deshacer, cierre, buzón y copias. La que falla, «Ensayo del cierre» a 390 px, falla igual en `main` sin este cambio (ya anotada en la 453).

## Cierre de sesión — 5 de noviembre de 2026 (409): WP-21, la hoja de impresión del informe sin `:has()` (el paso de Safari del CI se colgaba)

- **Síntoma:** en el CI de #588 (commit `0f78996`) el paso «Instalar WebKit y probar las pantallas v2 en Safari» llevaba más de 35 minutos sin terminar, cuando en `main` tarda unos 4. Las e2e de WP-21 a 390 px llevan `@safari`, así que corren también en WebKit, y la del PR-2 emula la impresión.
- **Causa probable, no confirmada:** la hoja de impresión usaba `*:not(:has(#informeRenta))` y `*:has(#informeRenta)`. Con la impresión emulada, eso obliga a recorrer el árbol entero por cada elemento, y el DOM de `index.html` es muy grande. En Chromium no se notaba. No se pudo reproducir en WebKit porque la red de la sesión no deja descargarlo (`cdn.playwright.dev` bloqueado). Si el CI vuelve a colgarse, la causa es otra y hay que seguir buscando.
- **Arreglo:** `informe-renta-ui.js` marca los antepasados del informe con `data-informe-renta-ancestro` al imprimir y quita las marcas en `afterprint`. `styles.css` oculta los hermanos de esos antepasados con selectores de hijo, sin `:has()` y sin `!important`. Captura en modo impresión en Chromium: idéntica a la anterior, informe arriba y a todo el ancho, y ningún elemento visible fuera del informe.
- **Prueba:** `tests/wp21-informe-renta.test.cjs` comprueba la regla nueva, que la hoja de impresión del informe no usa `:has()` y que las marcas se quitan. No se ha rebajado ni saltado ninguna prueba.
- **Validación:** `npm run verify` en verde (npm test 6398/6398). Las e2e de WP-21 en Chromium pasan 6/6.
- **Rama y PR:** `claude/inspiring-feynman-rtoajq`, PR #588.

## Cierre de sesión — 5 de noviembre de 2026 (408): WP-21 · PR-1 y PR-2, el motor y la pantalla del informe para la Renta

- **Petición del hogar:** «seguimos con tareas que no dependan de mí». Siguiente pieza de WP-21 tras el PR-0b.
- **Reglas reconfirmadas antes de escribir el motor** (`docs/WP21_DISENO.md` §9): el 30 % rige desde el 1/1/2025 (AEAT, novedades de la Ley 7/2024) y el cupo del 25 % es compartido (manual de la Renta 2025, 8.1.4). Se leyeron por los extractos del buscador: la red de la sesión no deja abrir la sede de la AEAT.
- **Motor** (`canonical-tax-report.js`, nuevo, puro): transmisiones y rendimientos por declarante (la conjunta al 50 %), compensación del art. 49 con el cupo compartido y el arrastre por bloque (incluida la caducidad), cuota con la escala del hogar o la de la ley, doble imposición con su tope, aviso del 720 y «lo que falta» (bloqueante o no).
- **Pantalla** (`informe-renta-ui.js`, nuevo): «Informe de inversión para la Renta», plegado dentro de «Borrador de apoyo para la Renta» (GOB8). Sin titular nuevo ni pantalla retirada. Ejercicio y declarante, lo que falta con dónde se arregla, tablas, compensación paso a paso, cuota, 720, CSV e **Imprimir** (solo el informe, a todo el ancho: comprobado con una captura en modo impresión).
- **El texto del borrador GOB8** suma un punto 4 con la línea de cada declarante (`app.js`, tres líneas).
- **Registro:** los dos módulos en `index.html` (antes de `app.js`), `service-worker.js` y `tools/build-public-site.mjs`; `app.js` lo llama en el case «herramientas-fiscal» (una línea). ARQ-3: de 116 a 117 motores, con consumidor real. Novedades, una línea.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6398/6398, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - `tests/wp21-informe-renta.test.cjs` (20).
  - e2e «PR-2» a 390 (`@safari`) y 1280 px, XGO-01 (la superficie no cambia) y axe en claro y oscuro con el informe abierto: todo en verde en local con Chromium.

## Cierre de sesión — 5 de noviembre de 2026 (407): WP-21 · PR-0b, dividendos e intereses y pérdidas arrastradas por bloque

- **Petición del hogar:** «seguimos con tareas que no dependan de mí». Es el resto del PR-0 de WP-21.
- **Dividendos e intereses** (`renta-datos-ui.js`): un registro nuevo dentro de «Datos para la Renta», plegado, en Inversión › Cartera.
  - Cada cobro: fecha, tipo, posición (o de dónde viene y su titular), íntegro, retención en España, retención en origen y país.
  - Una retención en blanco queda «sin declarar» (`null`), nunca 0.
  - El titular de un cobro es el de su posición.
  - Por año: el total y lo que falta.
  - «Quitar» con «Deshacer».
  - Guardado en `scenarioSettings.wp21Rendimientos`: sin almacén nuevo, va en la copia y en la nube.
- **Pérdidas arrastradas** (Inversión › Fiscal): bloque (transmisiones o rendimientos) y titular.
  - Las antiguas, sin bloque, cuentan como transmisiones.
  - FC3, FC5 y el aviso del coste de la deuda dejan fuera las de rendimientos (`canonical-portfolio.js`, `yearEndCompensation`). El cruce del 25 % es del PR-1.
  - `app.js`: una línea nueva y tres cambiadas.
- **Arreglo de paso:** el «País» del PR-0a se veía siempre (`display: grid` ganaba a `hidden`). Corregido y cubierto por la e2e.
- **Versiones:** `app.js`, `styles.css`, `novedades.js` y `renta-datos-ui.js` a `?v=20261105wp21b`, con sus pruebas; `canonical-portfolio.js` también. Novedades, una línea. `docs/WP21_DISENO.md` §9.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6378/6378, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - `tests/wp21-renta-datos.test.cjs`, de 4 a 11.
  - e2e «WP-21 · Datos para la Renta», 4 de 4 en local con Chromium (390 `@safari` y 1280 px).

## Cierre de sesión — 5 de noviembre de 2026 (406): WP-21 · PR-0a, titular y depositario de cada posición

- **Petición del hogar:** «sigue con el PR-0 de WP-21». El PR-0 se parte en dos: **PR-0a** (titular y depositario, aquí) y **PR-0b** (dividendos y pérdidas pendientes, siguiente).
- **Motor** (`canonical-portfolio.js`): `titular` (`p1`, `p2` o `household`), `depositario` (`espana` o `extranjero`) y `depositarioPais`, normalizados. Lo desconocido se queda vacío y nada se asume por defecto.
- **Pantalla** (`renta-datos-ui.js`, nuevo):
  - «Datos para la Renta» en Inversión › Cartera, plegado (XGO-01 no cambia).
  - Una fila por posición, que se guarda al elegir con la lista de posiciones de siempre.
  - Un resumen de lo que falta.
  - Sin líneas en `app.js` y sin almacén nuevo: los campos viajan en la posición, así que van en la copia y en la nube.
- **Por qué una lista y no el formulario de alta:** las posiciones del hogar ya existen.
- **Registro del módulo:** `index.html` (con `defer` antes de `app.js`), `service-worker.js` y `tools/build-public-site.mjs`. Estilos en `styles.css`.
- **Versiones:** `styles.css` y `novedades.js` a `?v=20261105wp21a`, con sus pruebas. Novedades, una línea. `docs/WP21_DISENO.md` §8.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6371/6371, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - `tests/wp21-renta-datos.test.cjs` (4).
  - e2e nueva «WP-21 · Datos para la Renta» a 390 (`@safari`) y 1280 px. Con XGO-01, WP-18 y WP-15, 10 de 10 en local con Chromium.

## Cierre de sesión — 12 de noviembre de 2026 (457): FX-10 PR-3, el rango probable en Previsión (FX-10 completa)

- **Petición del hogar:** «sigue con lo siguiente del backlog».
- **Por qué esta fila:**
  - La P1 de la Oleada 2 está agotada en lo que se puede empezar:
    - FX-21 resto espera a que el hogar elija las pruebas.
    - FX-60 y RD-D1/D2 esperan a las revisiones del 12 al 18/11.
    - WP-34 es de enero y WP-54, de diciembre.
  - En la P0 quedaba una pieza de FX-10 («Faltan el rango (tras FX-03)»), y FX-03 ya está en #607. WP-23 sigue esperando H-03.
- **Qué hace** (`views/prevision-v2.js`; sin motor nuevo):
  - Solo con el horizonte de 3 m, que es lo que pide la propuesta octava §6 («3 m: diario con rango»), el gráfico único pinta el área azul del rango probable (8 de cada 10 casos).
  - Lo dicen también:
    - el panel del día («Rango probable 6.900 € – 9.100 €»);
    - la lectura del recorrido;
    - la tabla, con una columna nueva.
  - Con 12 m, 24 m y hasta 2036 no hay rango: cada punto resume varios días, y el rango es de fechas a 90 días.
- **De dónde sale:**
  - De la banda de caja (WP-16, `canonical-cash-band.js`), con las mismas entradas que su tarjeta, hasta 91 días desde hoy.
  - **Anclado a la línea del plan:** cada día, plan + (p10 − central) y plan + (p90 − central). Así no depende de que la banda y el motor diario partan del mismo saldo, y mide lo único que la banda sabe: qué día caen los pagos sin día confirmado.
  - **No recoge importes** (FX-32, con 3 cierres), y la nota lo dice.
  - **Coste:** una simulación por trayectoria del plan, ≈ 240 ms la primera vez en el contenedor. Recorrer el gráfico no la repite.
- **Lo que destapa con la demo** (reloj 12/11):
  - El titular, «unos 6.600 € el 14 dic», queda **por debajo** del rango probable de ese día (6.900 – 9.100 €).
  - **La causa:** el plan pone el día 8 todos los pagos sin día confirmado (el 78 % de lo que se mueve), y la simulación los reparte del 1 al 28. Es el lado prudente, no un error.
  - La nota y el panel del día lo dicen. **Qué cifra debe ser el titular se consulta al hogar:** no se ha tocado, y lo mueve también Hoy.
- **Pruebas:**
  - `tests/fx10-pr3-rango.test.cjs` (5): cifras a mano (seguro de 3.000 € sin día y nómina cierta); el rango no se mueve si la banda parte de otro saldo; una sola simulación; el plan fuera del rango; la nota y la conexión.
  - e2e nueva «FX-10 PR-3» a 390 (`@safari`) y 1440 px: el área, la lectura, el panel, la nota, la tabla, 12 m sin rango y el camino a Días de cargo.
  - **Ajustadas:**
    - La e2e del panel del día de C2: su lectura del 14 dic ahora lleva el rango.
    - La nota tiene su propia clase, para no confundirse con la leyenda «Por cuenta» de FX-13.
  - En local: 76 e2e de C2, Previsión y FX, y 40 de axe y perf-screens de Plan, en verde.
- **Sellos:** `views/prevision-v2.js`, `tema-v2.css` y `novedades.js` a `20261116fx10c`. Novedades, una línea con fecha del 16/11.
- **Validación:** `npm run verify` en verde (6.583/6.583). El CI de cf5b608 (XDA-04 PR-2, run 1379) acabó en verde antes de subir esto.

## Cierre de sesión — 12 de noviembre de 2026 (456): XDA-04 · PR-2, la tira de cobertura de 90 días por cuenta

- **CI de #607 en f57b4dc, en verde** (run 43235935967, de 14:19 a 15:02Z): `verify`, Lighthouse, desbordamiento móvil, e2e, axe, perf-screens, presupuesto de carga y Safari. Nada que arreglar. XDA-04 PR-2 se subió después, para no cancelar ese run.
- **Condición de XDA-04 PR-2, preguntada al hogar:** «hay uno inicial para el coding y el actualizado de octubre para cerrar». Con eso hay dos importaciones reales, la condición del 26/10.
  - **Matiz:** si el extracto inicial entró antes del 26/10, cuenta como «estimado». La tira lo pinta en verde claro y lo dice en una nota.
- **Motor** (`canonical-ledger-coverage.js`, sin motor nuevo):
  - `strip`: la tira de N días de una cuenta en tres clases.
    - **Cubierto:** algún extracto ve ese día.
    - **Hueco:** sin ver, con días vistos antes y después. Falta un extracto en medio.
    - **Sin dato:** antes del primer extracto o desde el último. Lo de después del último es lo normal entre dos extractos.
    - Se clasifica con la historia entera de la cuenta.
    - Lo estimado se separa día a día, porque `merged` (PR-1) pierde la marca en cuanto un rango estimado toca uno declarado.
  - **Qué importar:** un solo extracto, del primer hueco hasta hoy. En el banco se exporta un periodo, no varios.
  - `afterImport`: qué hueco cierra un extracto, cuál abre y hasta cuándo queda cubierta la cuenta.
  - `unseen`: lo que no se ha visto en una ventana, por cuenta.
- **Pantallas** (`cobertura-ui.js`, `tema-v2.css`; `app.js` sin cambios):
  - **Movimientos:** «Cobertura · últimos 90 días» entre la bandeja y la lista, como `Movimientos.png`.
    - Tocar una cuenta con algo por traer: «Importa un extracto de CaixaBank que cubra del 4 oct al 12 nov: cierra el hueco y trae lo que va desde el último», con «Importar extracto», que abre ya el selector (XDA-02).
    - La línea «Aún no llegan solos» deja de prometer la cobertura.
  - **Repaso, paso «Extracto»:** la misma tira, sin botón propio, porque el pie del paso ya importa.
  - **Importar:** «Cobertura tras importar» bajo el cuadre, como `ImportarDesktop.png`. Dice qué hueco cierra o deja el extracto y hasta cuándo queda cubierta la cuenta, con el periodo que el hogar tiene delante; cambia al cambiar las fechas.
  - **Anomalías (WP-36) y deuda en la sombra (WP-41):** «No he podido mirar del 4 al 9 oct en CaixaBank: no hay extracto de esos días», en su ventana de 45 días, en vez de callar. En los dos temas.
  - **Sin ningún extracto, no se pinta** (decisión 4 de `ESTADO.md`), así que el inventario XGO-01 no cambia.
- **Desviación del diseño, anotada en `docs/XDA04_DISENO.md` §3:**
  - El diseño ponía la tira en Importar y en el repaso.
  - La referencia la pone en Movimientos, y manda la referencia (CLAUDE.md).
  - Importar lleva su tarjeta de la referencia.
- **Errores encontrados al probarlo, corregidos antes de subir:**
  - En el repaso, la tira añadía otros dos «Importar extracto» además del del pie. Lo destapó la e2e del repaso por la ambigüedad. Ahora, una acción, un botón.
  - En oscuro, el gris de «sin dato» casi no se distinguía de la tarjeta. Pasa al tono del borde.
- **Pruebas:**
  - `tests/xda04-pr2-tira.test.cjs` (7), con las fechas a mano.
  - e2e nueva «XDA-04 · PR-2» a 390 (`@safari`) y 1440 px: dos extractos con un hueco; «Cobertura tras importar» antes y después de mover la fecha; la tira con su pista y su botón al selector; la tira del repaso; y la línea de anomalías.
  - axe en claro y oscuro de las dos tarjetas.
  - **Ajustadas:**
    - `redis-a4-movimientos`: la línea plegada ya no menciona la cobertura.
    - `redis-b5-repaso` y `wp41-recurrentes`: aceptan el sello nuevo.
- **Sellos:** `tema-v2.css`, `canonical-ledger-coverage.js`, `cobertura-ui.js`, `views/movimientos-v2.js`, `views/importar-v2.js`, `views/repaso-v2.js`, `anomalias-ui.js`, `sombra-ui.js` y `novedades.js` a `20261116xda04b`. Novedades, una línea con fecha del 16/11.
- **Validación:** `npm run verify` en verde (6.578/6.578). En local con Chromium: las e2e y el axe de XDA-04 en verde (16/16 con cuatro repeticiones) y las 56 de Movimientos, Importar, Repaso, anomalías, cierre y XGO-01 en verde. Un fallo suelto de «XDA-04 · periodo que cubre el extracto» con carga en paralelo no se repitió en 5 ejecuciones. Playwright completo en local (e2e, a11y y perf-screens): 414/414 en verde (25,4 min).
- **Entorno:** el contenedor llegó sin `node_modules` (`npm ci`), y la versión de Playwright del proyecto necesita `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`.

## Cierre de sesión — 12 de noviembre de 2026 (455): WP-21 · PR-3, el local alquilado para la Renta (FIS-03)

- **Petición del hogar:** «sigue con lo siguiente del backlog». Por orden era WP-21 PR-3 (#13 de la Oleada 2, antes del 31/3/2027). Lo que va antes no se podía empezar:
  - WP-34 es de enero.
  - FX-21 resto espera al hogar.
  - FX-60 y RD-D1/D2 esperan a las revisiones del 12-18/11.
- **Diseño** (`docs/WP21_DISENO.md` §11):
  - Las reglas se contrastaron con los extractos del manual de Renta 2025 y de la resolución del TEAC que devuelve el buscador. La sede de la AEAT no resuelve desde la sesión, así que se reconfirman antes del informe definitivo.
  - **Intereses y reparación:** juntos, como mucho los ingresos; el exceso se deduce en 4 años.
  - **Amortización:** 3 % sobre el mayor entre el coste de la construcción y su valor catastral, con el tope de lo ya amortizado (TEAC 653/2025).
  - **Sin la reducción del 60 %:** es solo para vivienda.
  - **Retención:** el 19 % si el inquilino es empresa o profesional.
  - **Imputación** de los meses vacíos.
- **Motor** `canonical-rental-tax.js` (puro):
  - `propertyYear` hace el inmueble entero y `rentalReport` la parte de cada declarante; `nextRentUpdate` da la actualización de la renta.
  - Lo pendiente se aplica del más antiguo al más nuevo. Lo de hace más de 4 años caduca, y lo de hace 4 que no cabe se dice «caduca».
  - Vacío es «sin declarar»: lo que falta sale con su código, y bloquea si es la renta, los meses o el titular.
- **Pantalla** (`local-renta-ui.js`): «El local alquilado para la Renta», plegado dentro de «Borrador de apoyo para la Renta», con su ejercicio.
  - La actualización de la renta: con un porcentaje fijo da la renta nueva; con el IPC, cuándo y dónde teclear el dato. Si queda poco, en rojo.
  - La cuenta de cada declarante en una tabla de dos columnas que cabe a 390 px. Lo que se arrastra o caduca, y lo que falta.
  - El formulario: el contrato y la compra una vez, y el ejercicio. Lo pendiente de cada uno de los 4 años anteriores sale ya relleno con lo que arrastró el año anterior guardado.
  - Los datos, en `scenarioSettings.wp21Local`: misma copia y misma nube que los cobros del PR-0b. No hay almacén nuevo.
  - El borrador GOB8 suma un punto 5 (`app.js`, +3 líneas: 32.393 de 32.426). `app.js` le pasa el motor al entrar en Fiscal. ARQ-3: de 126 a 127 motores.
- **Errores encontrados al probarlo en pantalla, corregidos antes de subir:**
  - **Importes:** `parseAmount` leía «1.500» como 1,5 y la cuenta salía con 4.742,90 € en vez de −2.000 €. Ahora usa el campo de importe es-ES de WP-11.
  - **Titular:** sin titular decía «el local no es suyo», cuando lo que falta es decir de quién es.
  - **Nombres accesibles:** cada campo, metido en su `<label>`, llevaba en el nombre lo tecleado o la opción elegida. Ahora cada uno tiene `aria-label`.
  - **Tabla:** heredaba el ancho mínimo genérico de las tablas y escondía la columna de importes a 390 px.
  - **Signo:** el menos era «-»; ahora es «−», como en el resto de la app.
- **Pruebas:**
  - `tests/wp21-local-alquilado.test.cjs` (5), con las cifras a mano.
  - e2e nueva a 390 (`@safari`) y 1280 px: vacío, un error de meses, guardar, las cifras de cada uno, lo que se arrastra, la actualización en 19 días, que sigue al recargar y el punto 5 del borrador.
  - axe en claro y oscuro, vacío y con datos.
  - Sellos: `styles.css` y `novedades.js` a `20261116wp21d`, con las tres pruebas del sello de `styles.css`. Novedades, una línea con fecha del 16/11.
- **Validación:** `npm run verify` en verde (6.571/6.571). En local: las 12 e2e de WP-21 (también con el iPhone emulado), axe y perf-screens de Fiscal y XGO-01, en verde.
- **Tarea del hogar nueva, H-36:** teclear los datos del contrato y de la compra del local, en la app y nunca por el chat (≈ 15 min). Sin ellos, la tarjeta solo dice lo que falta.

## Cierre de sesión — 12 de noviembre de 2026 (454): FX-27, la revisión de la hipoteca en tres caminos; y los saldos sin fecha, una vez en Previsión

- **Peticiones del hogar:** «una vez en Previsión, y sigue con lo siguiente del backlog».
- **XDA-10 PR-2, ajuste** (`antes-de-decidir-ui.js`). Con los saldos sin fecha («Auto por fecha», como en la demo), las pruebas de «Comparar con» ya no repiten «conviene actualizar los saldos (sin fecha)». Sale una línea fija, junto a «Comparar con»: «Antes de decidir con estas pruebas: los saldos se calculan por calendario y no tienen fecha…», con «Actualizar saldos». El Euribor, que sí tiene fecha, sigue en su prueba. Con saldos con fecha, cada prueba dice lo suyo, como antes.
- **Por qué FX-27 es lo siguiente:**
  - Lo que va antes de FX-27 en la Oleada 2 no se puede empezar aún:
    - FX-21 resto espera a que el hogar elija las pruebas.
    - FX-60 (navegación) y RD-D1/D2 (Patrimonio e Inversión) esperan a las revisiones del 12 al 18/11 (ESTADO §8). FX-60 además retira pantallas, y eso se consulta.
  - FX-27 depende de FX-21 y WP-20, los dos hechos.
- **FX-27 (XDO-02 en parte):**
  - **Motor** (`canonical-stress-scenarios.js`, sin motor nuevo): `rateShocks` (la cuota con cualquier tipo desde la revisión; `euriborShocks` pasa a usarlo), `nearestReview`, `reviewSoon` (≤ 120 días) y `reviewPaths`.
    - Los caminos: sin cambio, +1 y +2 y, con una oferta a tipo fijo, el fijo.
    - La oferta fija es la que ya se teclea en Ajustes (DEB-4), no un campo nuevo. Con dos hipotecas no se sabe a cuál va y no sale.
  - **En «Comparar con»** (`views/prevision-v2.js`):
    - A 120 días o menos de una revisión, «Euribor» pasa a ser la primera prueba y dice «revisión en N días».
    - Elegida (sola), debajo de la tabla de impacto sale «La revisión del …, en tres caminos» (o cuatro con la oferta). Cuatro columnas, para que quepa a 390 px: camino con su tipo, cuota, cambio al mes y colchón en meses en el punto más bajo hasta un año después de la revisión.
    - Cada camino se recalcula con el mismo motor que la prueba. El de la prueba elegida va marcado.
  - **Honestidad:**
    - Si la cuota baja (el fijo, o el Euribor sin cambio por debajo del tipo de hoy), la previsión no suma la bajada: se queda en el lado prudente, como la prueba de siempre, y la nota lo dice.
    - El tipo mixto no se puede teclear: se dice.
    - Sin tipos de mercado en vivo.
- **Pruebas:**
  - `tests/fx27-revision-caminos.test.cjs` (3).
  - e2e nueva «FX-27» a 390 (`@safari`) y 1440 px: lejos no cambia el orden; a 64 días, delante. Comprueba los tres caminos con sus cuotas, el marcado que sigue a +1/+2, el cuarto con un fijo del 2 % (608 €, −32 €), que cabe en la tarjeta y que, con otra prueba sumada, no hay caminos.
  - La e2e de XDA-10 PR-2 mira la línea fija en la demo.
- **Sellos:** `tema-v2.css`, `canonical-stress-scenarios.js`, `views/prevision-v2.js` y `novedades.js` a `20261116fx27a`. Novedades, una línea con fecha del 16/11.
- **Validación:** `npm test` en verde (6.566/6.566), con lint y tipos. `npm run verify` en verde. En local, sobre la versión construida: las e2e de FX-27 y de XDA-10 PR-2, 7 de 7 (también con el iPhone emulado), y las 35 de Previsión, «Comparar con» y Escenarios, en verde.

## Cierre de sesión — 12 de noviembre de 2026 (453): XDA-10 · PR-2, «Antes de decidir» al cancelar deuda, en «Comparar con» y en Escenarios

- **Petición del hogar:** «sigue con XDA-10 PR-2: que «Antes de decidir» también tenga en cuenta el Euribor, cancelar deuda y los escenarios guardados». La función ya estaba encendida desde el 29/10; el PR-2 la extiende bajo el mismo interruptor.
- **Motor** (`canonical-decision-freshness.js`): acepta datos que no se miden en euros con su lectura ya hecha (`flips`, `because`, `plural`). Cuando hay más de un dato que importa, la frase nombra los demás detrás («También conviene actualizar…»). Las frases del PR-1 no cambian.
- **Cancelar una deuda entera (DEB-15 y DEB-17)**, en Deuda › Comparar:
  - Antes salían dos líneas iguales o ninguna. Ahora sale **una sola**, debajo de los tres guardarraíles (hoy, a N meses y en tensión), y nombra el más justo: el primero al que le da la vuelta y, si no, el de menos margen.
  - El de hoy cede su línea solo en una cancelación entera. En una amortización parcial sigue igual que en el PR-1.
- **«Comparar con» de Plan › Previsión** (las pruebas, «¿Y si…?» y un escenario guardado):
  - Bajo la frase de la prueba, si los saldos son antiguos, dice si lo que han podido moverse cambiaría el «bajáis o no del suelo».
  - **En la prueba del Euribor**, también el Euribor tecleado si ha caducado (más de 35 días, el criterio de WP-13).
    - Cuántos puntos le darían la vuelta sale exacto de la trayectoria. La subida es casi lineal y se redondea hacia el lado prudente.
    - **Cota nueva, decisión de criterio:** el Euribor ha podido moverse como mucho 1 punto por mes desde que se tecleó. Es su mayor salto mensual, de 1,25 % en agosto de 2022 a 2,23 % en septiembre, y la nota lo dice.
    - **Por qué la cota:** sin ella, la primera versión decía «conviene actualizar el Euribor: si hoy está 13,1 puntos más alto, bajaríais del suelo». Es ruido. Se vio en la prueba de pantalla con la demo y se corrigió antes de subir.
  - Con dos pruebas juntas, no separa lo que pone el Euribor y lo dice.
- **Escenarios:** bajo el veredicto, si los saldos podrían darle la vuelta a «la reserva se mantiene» o «la rompe». Sin saldo mínimo indicado no sale nada, porque la capacidad libre son flujos y no depende de los saldos.
- **Lo que no hace, frente a la ficha:**
  - **Los simuladores de inversión** (AP1 amortizar o invertir, apalancamiento): su dato que caduca es la valoración de la cartera, no los saldos ni el Euribor. Pasan a un PR-3.
  - **El radar de refinanciación (DEB-4)** guarda su propio Euribor, aparte del de la tarjeta de índices, y ya avisa a los 3 meses. Unificarlos es otra tarea.
  - **El Euribor de los escenarios del laboratorio:** allí la prueba del Euribor ya son cuotas fijas.
- **Conexión:**
  - `app.js`, +1 línea: 32.390 de 32.426.
  - `views/prevision-v2.js`: helper `previsionV2AntesDeDecidir`, para no pasar el límite de complejidad.
  - `views/escenarios.js`: la línea se añade al veredicto.
  - Sellos a `20261116xda10`: `antes-de-decidir-ui.js`, `canonical-decision-freshness.js`, `views/prevision-v2.js`, `views/escenarios.js` y `novedades.js`.
  - Novedades, una línea con fecha del 16/11. El texto de Funciones en prueba se actualiza.
- **Pruebas:**
  - `tests/xda10-pr2-antes-de-decidir.test.cjs` (5): el motor con lecturas hechas, los puntos del Euribor y su cota, la línea única de la cancelación, «Comparar con» y Escenarios, y la conexión.
  - `tests/ap1-app-integracion.test.cjs`: el orden de la composición incluye la línea nueva tras DEB17. Comprueba lo mismo que antes, con una ventana de 4.600 a 5.000 caracteres.
  - e2e nueva «XDA-10 · PR-2» a 390 (`@safari`) y 1280 px en «Comparar con» (saldos de hace 12 días, Euribor de hace 70 días que no le da la vuelta, todo al día sin línea), y a 1280 px al cancelar una deuda entera (una sola línea, justo detrás de DEB17).
  - **Arreglado en la prueba nueva antes de subir:** elegir la deuda antes de que el desplegable tuviera la opción la dejaba vacía, y el importe se leía como amortización parcial. Ahora se elige entre las opciones pintadas. Pasa 9 de 9 con tres repeticiones.
- **Validación:** `npm run verify` en verde (6.563/6.563). Playwright en local (e2e, a11y y perf-screens): 403 en verde. Una sola falla: «Ensayo del cierre» a 390 px, que ya fallaba en local antes de este cambio y es ajena a él (el aviso de firma del cierre). El proyecto Safari no corre en local porque no hay WebKit; sus pruebas de Previsión pasan con el iPhone emulado en Chromium.

## Cierre de sesión — 12 de noviembre de 2026 (452): FX-50 PR-2 · una sola previsión a largo plazo

- **Decisión del hogar:** «sí a la primera, sigue con la segunda parte de FX-50». Es la consulta del PR-1: que «Hasta 2036» de Plan › Previsión sustituya a la proyección de `#forecast`. Queda en `docs/rediseno/ESTADO.md` §3, decisión 11.
- **El año a año se completa** (`views/prevision-v2.js`, con el gráfico único de FX-11, `forecastPlotHtml`, en lugar del dibujo de banda del PR-1):
  - **Escala y suelo**, como el gráfico de arriba.
  - **Los hitos, marcados en el gráfico** y en la lista.
  - **Hasta dos escenarios, en línea discontinua y con su columna en «Ver como tabla»:**
    - «Sin proyectos»: el mismo plan sin los proyectos del simulador de decisiones, `lastBaseSimulation`, la línea que pintaba `#forecast`. Solo sale si difiere.
    - La prueba de «Comparar con» (FX-20/FX-21/FX-22), si hay una elegida.
  - **Los objetivos de ahorro activos con fecha, como hitos** en su mes, con su importe: «Objetivo «Coche» (12.000 €)». Si caen después del final del plan, en «Después de 2036». Si se llega o no es de FX-53 (con su probabilidad).
  - **Error propio corregido antes de subir:** la caché del año a año iba con las filas de la previsión, y un objetivo nuevo no las cambia. Ahora la clave lleva los objetivos y los meses de colchón.
- **«Proyección» (`#forecast`) en el diseño nuevo:**
  - El panel de la proyección se oculta.
  - En su lugar, un aviso: «La proyección hasta 2036 está ahora en Plan › Previsión», con «Ver «Hasta 2036» en Plan › Previsión». Recuerda ese horizonte, abre Plan › Previsión y deja el foco en el año a año.
  - «Gastos recurrentes» sigue ahí: no es previsión y no está en otro sitio.
  - Con el tema clásico, igual que siempre: las dos versiones conservan las mismas funciones.
  - No se borra la pantalla ni su código.
- **Pruebas:**
  - `tests/fx50-hasta-2036.test.cjs` (5): los objetivos dentro y fuera del horizonte; pausados o sin fecha, fuera.
  - e2e de FX-50 a 390 (`@safari`) y 1440 px, ampliada: el objetivo como hito y la prueba «Imprevisto 3.000 €» como columna.
  - e2e nueva de «Proyección»: el aviso, «Gastos recurrentes» a la vista, el botón que lleva a «Hasta 2036» con el foco, y el clásico con la proyección de siempre.
  - Sellos: `styles.css`, `tema-v2.css`, `views/prevision-v2.js` y `novedades.js` a `20261116fx50b`. Novedades, una línea con fecha del 16/11.
- **Validación:**
  - `npm run verify` en verde (6.558/6.558).
  - En local, las e2e de FX-50 (también con la emulación del iPhone) y el recorrido por todas las pantallas en verde.
- **FX-50, hecho.** Lo que no entra: la serie de patrimonio de WP-46 en el año a año. Tendrá contenido con 3 cierres (≈ febrero 2027).

## Cierre de sesión — 12 de noviembre de 2026 (451): FX-50 · «Hasta 2036», año a año (PR-1)

- **Petición del hogar:** «continúa con lo siguiente del backlog». Lo que no está hecho ni bloqueado:
  - FX-21 (resto) espera a que el hogar elija las pruebas;
  - FX-60, la navegación de cinco destinos, retira pantallas y se consulta;
  - D1-D2 esperan a las revisiones del 12 al 18/11 (`ESTADO.md` §8);
  - lo siguiente libre era FX-50, M-L (3). Esta es su primera parte. No toca Hoy y viaja en #607.
- **Motor nuevo, `canonical-long-horizon.js`** (`FinanceCanonicalLongHorizon`, `finance-long-horizon/v1`, puro). ARQ-3 sube de 125 a 126, con su consumidor real en `views/prevision-v2.js`.
  - **Puntos:** el saldo a fin de cada mes y de cada año, desde hoy.
  - **Abanico de cada 31/12, sin inventarlo:** son los cuatro supuestos de FX-51 un punto peor (inflación, subida de los ingresos, gasto e ingresos previstos), recalculados con el mismo motor (`assumptionImpacts`, con un objetivo por diciembre).
    - Se combinan como errores independientes (raíz de la suma de cuadrados) y se aplican a los dos lados.
    - Se abre solo, porque cada año arrastra el efecto compuesto de los anteriores.
  - **Hitos:**
    - deuda cero y fin de la hipoteca, con la deuda mes a mes de `canonical-debt-horizon.js` (la misma que la tabla de impacto de FX-20, con lo que el plan ya amortiza);
    - colchón completo, con la liquidez frente a los meses del colchón × el gasto medio.
    - Lo que ya se cumple hoy no es un hito; lo que no llega antes del final, se dice.
- **Previsión nueva, solo con «Hasta 2036»:** «Año a año, hasta 2036», debajo de la tarjeta principal.
  - Lleva la frase de la propuesta: «A 10 años, esto es una dirección, no una cifra».
  - El abanico va dibujado con el kit de gráficos: recorrido con dedo, ratón y teclado, lectura de cada año y «Ver como tabla».
  - Debajo, los hitos.
  - Cifras redondeadas como la previsión (FX-04: a la centena el primer diciembre y al millar más allá de un año).
- **Con la demo (cifras INVENTADAS):**
  - 2026: 13.000 € (entre 12.300 y 13.800); 2036: 69.000 € (entre 11.000 y 128.000).
  - Colchón completo en diciembre de 2027.
  - «Deuda cero: no llega con el plan de ahora», porque dos de sus deudas están suspendidas, sin cuota.
  - Se calcula en unos 150 ms.
- **Pruebas:**
  - `tests/fx50-hasta-2036.test.cjs` (4): un punto por año y por mes; el abanico (√ de la suma de cuadrados, un supuesto sin cifra no cuenta, se abre con los años); los hitos en orden, lo cumplido y lo que no llega, sin hipoteca ni objetivo; motor puro.
  - e2e «FX-50» a 390 (`@safari`) y 1440 px: solo con «Hasta 2036», el título, la frase, los hitos, la tabla de 11 años y el abanico que se abre.
  - axe en claro y oscuro, sin violaciones.
  - Sellos: `canonical-long-horizon.js` nuevo; `views/prevision-v2.js`, `tema-v2.css` y `novedades.js` a `20261116fx50a`. Novedades, una línea con fecha del 16/11.
- **Validación:**
  - `npm run verify` en verde (6.557/6.557).
  - En local, las e2e de FX-50 y de los horizontes de la Previsión en verde, también con la emulación del iPhone.
- **Lo que queda de FX-50 (PR-2):**
  - los objetivos de ahorro como hitos;
  - los escenarios superpuestos (FX-20) también en el año a año;
  - absorber la proyección de `#forecast` («con proyectos · sin proyectos» como un escenario más). Retira una pantalla en uso: **se consulta**.

## Cierre de sesión — 12 de noviembre de 2026 (450): XPR-11 · mover los días de cargo a donde menos duelen (y el día indicado deja de verse «estimado»)

- **Petición del hogar:** «deja la banda y continúa con XPR-11». La banda de barras por mes de Previsión se queda como está. Es la decisión del hogar sobre lo que FX-15 dejó fuera.
- **Motor nuevo, `canonical-charge-day-moves.js`** (`FinanceCanonicalChargeDayMoves`, `finance-charge-day-moves/v1`, puro). ARQ-3 sube de 124 a 125, con su consumidor real en `views/prevision-v2.js`.
  - **Qué prueba:** cada recibo fijo con día conocido (indicado por el hogar o visto en el extracto), en cada día del 1 al 28, sobre la trayectoria diaria de 90 días. En todos los meses del horizonte, nunca a un día ya pasado.
  - **Qué elige:** el cambio que más sube, sumado, el mínimo de cada mes, y nunca uno que baje el mínimo de algún mes. Luego repite, hasta tres. Con empate, el día más cercano al de siempre.
  - **Puerta (la de XPR-11):** días conocidos en el 70 % del gasto fijo. Un cambio solo se propone si sube el mínimo de un mes típico al menos 50 €.
  - **Corrección de enfoque sobre la marcha:** primero medía el punto más bajo de los 90 días. Así, un cambio bueno valía 0 si ese punto caía en el mes en curso, que ya no se puede mover. La métrica de XPR-11 es el mínimo de cada mes, y es la que usa.
- **Previsión nueva, debajo de la tarjeta principal** (no mueve la cifra, el gráfico ni el panel del día).
  - Cabecera: «Mover 3 recibos de día sube el mínimo del mes unos 2.500 €».
  - Cada recibo: «Pide que «X» se cargue el día 15 (ahora, el 8) · +1.350 € en el mínimo de diciembre».
  - «Lo he pedido» lo recuerda en este dispositivo (`prevision-v2-cargos`, fuera de la copia, con su motivo en ARQ-6).
  - «Ya se carga el día N» guarda el día en Plan › Partidas › Días de cargo (`saveChargeDays`, WP-08). La previsión lo usa y la propuesta de esa partida desaparece: queda dormida hasta que cambie algo.
  - Cada cambio va a la decena, para que sumen; la cabecera, como toda diferencia (FX-04).
- **Con la demo (cifras INVENTADAS)** y todos los recibos fijos el día 8, solo mejora diciembre, y es correcto. En enero y febrero el cobro también llega el 8, así que el mínimo cae el 7 y moverlos no lo cambia. En diciembre, el punto más bajo es el 14. No se promete «cada mes».
- **Fallo de antes, encontrado por el camino:** el motor diario (`canonical-daily-engine.js`) solo admitía las certezas observed, rule y estimated, y convertía en «estimated» el «declared» de un día de cargo indicado. Consecuencias:
  - la Previsión decía «día estimado · ¿sabes el día?» de un día ya dado;
  - nada de lo que mira la certeza en el motor diario contaba los días indicados.
  - Ahora `declared` se conserva, con su contador.
- **Pruebas:**
  - `tests/xpr11-dias-de-cargo.test.cjs` (4): el seguro antes de cobrar pasa al día del cobro y sube su importe, en 3 meses; sin días conocidos, nada; nada que mover y `canMove`; nunca a un día pasado (desde el 22/12, solo enero y febrero) y motor puro.
  - e2e «XPR-11» a 390 (`@safari`) y 1440 px: sin días, nada; con ellos, la cabecera, los tres recibos, la certeza «declared», «Lo he pedido» y «Ya se carga» (guarda el 15 y la partida sale de la propuesta).
  - ARQ-3 a 125 y ARQ-6 con la clave nueva.
  - El manejador de clics de la Previsión superó el límite de complejidad (93 de 90): XPR-11 va en su propia función y el límite no se toca.
  - Sellos: `canonical-charge-day-moves.js` nuevo; `views/prevision-v2.js`, `tema-v2.css` y `novedades.js` a `20261116xpr11`. Novedades, una línea con fecha del 16/11.
- **Validación:**
  - `npm run verify` en verde (6.553/6.553).
  - En local, 91 e2e de Previsión, días de cargo, Hoy y FX en verde, y la de XPR-11 también con la emulación del iPhone.
- **Para que se vea con vuestros datos** hacen falta los días de cargo del 70 % del gasto fijo: es la tarea del hogar H-35.

## Cierre de sesión — 12 de noviembre de 2026 (449): la e2e de FX-40 en Safari, con el clic de la pestaña que no se pierde

- **Por qué:** el CI de #607 en fd36ec0 salió verde, pero con una prueba que falló a la primera en Safari y pasó al reintentar: FX-40 («qué ha cambiado desde tu última visita») a 390 px.
- **Qué falló:** tras `reload()`, el clic en la pestaña «Previsión» llegó antes de que la app escuchara y `#planPrevisionV2` no se abrió en 15 s. Es la misma familia que WP-18 (sesión 445): un clic sobre una página que aún se está montando. No es un fallo de la app.
- **Arreglo, solo en la prueba.** Un ayudante nuevo, `abrirPlanPrevision(page)`, repite el clic en la pestaña hasta que la Previsión se ve (`toPass`, 20 s). Pulsar la pestaña ya abierta no cambia nada, así que repetirlo es inocuo. Lo usan las dos aperturas de esa prueba.
- **Validación:** en local, FX-40 4 de 4 en escritorio y 3 de 3 con la emulación del iPhone. WebKit, en el CI.
- **Pendiente:** hay más pruebas que abren Plan › Previsión justo tras cargar. Se pasarán al ayudante si alguna vuelve a fallar así; ninguna lo ha hecho hasta hoy.

## Cierre de sesión — 12 de noviembre de 2026 (448): FX-15 · el resumen por periodo, legible

- **Petición del hogar:** «… y continúa». FX-15 era lo siguiente del backlog que no pide una decisión del hogar. No toca Hoy. Viaja en #607.
- **El resumen por periodo es ahora una cascada de la liquidez** (Herramientas › Previsión, y «Ver todo el detalle» en Plan › Previsión). Antes eran cinco cifras sueltas que no decían adónde llevaban.
  - **Qué enseña:**
    - una frase: «La liquidez sube unos 2.900 €: de 10.100 € a 13.000 €»;
    - la liquidez al empezar el primer mes del periodo;
    - las barras de A-4 (`analisisCascadaHtml`, las mismas de Análisis y del puente de WP-43): ingresos, gastos y deuda, con su resultado;
    - la liquidez al acabar;
    - lo más bajo del periodo, la misma cifra que el titular.
  - **Cuadra siempre:** al acabar = al empezar + ingresos − gastos − deuda. Con la demo lo hace sin resto. Si un día no cuadrara, la diferencia saldría como «Otros movimientos» en vez de esconderse.
  - **El ahorro no es un paso.** Pasa de la cuenta corriente al ahorro y no sale de vuestro dinero; se dice aparte, con lo que queda en el ahorro al acabar. **Se aparta de la propuesta**, que lo ponía como un paso más: así, la cascada no cuadraría con la liquidez.
  - **Redondeo (FX-04):** según lo lejos que acabe el periodo (10, 100 o 1.000 €). Los pasos redondeados suman exactamente el cambio redondeado: el resto va al paso más grande.
  - Lo pinta un script nuevo, `periodo-ui.js`. `app.js` solo le pasa el resumen y queda 2 líneas más corto (ARQ-4).
- **La tabla mensual cabe en el móvil.**
  - Dos columnas nuevas, «Neto» y «Saldo final». Neto va sin verde ni rojo, porque el de esta tabla no pasa el contraste; basta el signo.
  - A ≤ 640 px solo se ven mes, neto y saldo final, sin desplazar en horizontal. Antes eran 572 px con desplazamiento.
  - El resto (ingresos, gastos, deuda, ahorro y mínimo) va en la fila desplegada del mes elegido, el mismo toque que ya elegía el mes del panel día a día. En escritorio no cambia.
- **De paso:** la fila «Resultado» de la cascada compartida estaba descolocada en todas partes (Análisis, el puente y aquí). Envuelve otra fila y, como rejilla, la cifra caía en medio. Ahora está en bloque.
- **Contraste:** el resumen y la tabla tienen menos fallos que antes, medidos con axe:
  - claro a 390 px, de 1 a 0;
  - oscuro, de 45 a 42 en escritorio y de 45 a 6 en el móvil.
  - Lo que queda son los verdes y rojos de la tabla de siempre.
- **Pruebas:**
  - `tests/fx15-resumen-periodo.test.cjs` (4): cuadra también redondeada a 10, 100 y 1.000; «Otros movimientos» y el ahorro aparte; la frase y los saldos; el enganche y el registro.
  - La de WP-43 lee la regla del verde con su tercer selector.
  - e2e «FX-15» a 390 (`@safari`) y 1280 px: cuadra con el saldo final de la tabla, cabeceras, la fila desplegada solo en el móvil y sin desbordar.
  - Sellos: `styles.css`, `design-tokens.css` y `novedades.js` a `20261116fx15a`; `periodo-ui.js` nuevo. Novedades, una línea con fecha del 16/11.
- **Validación:**
  - `npm run verify` en verde (6.549/6.549).
  - En local, 46 e2e de Previsión y 40 de accesibilidad en verde, y la de FX-15 también con la emulación del iPhone.
- **Fuera, a propósito:** la banda de barras flotantes por mes (PV6) sigue como estaba. La propuesta la cambiaba por la cascada, pero elige el mes del panel día a día y retirarla es retirar algo en uso: se consulta.

## Cierre de sesión — 12 de noviembre de 2026 (447): los botones ya no se mueven al pasar el ratón

- **Decisión del hogar:** «ok, quita la subida de los botones y continúa». Es la opción (a) que se propuso en la sesión 446.
- **Qué cambia.** Se quita `transform: translateY(-1px)` de los cinco `:hover` que movían un botón o una tarjeta-botón:
  - en `styles.css`: `button`, las tarjetas de Hoy clásico y `.update-route-card`;
  - en `design-tokens.css`: `.e19-route-card` y las pestañas de `.e19-faqs`.
- **Qué se mantiene.** Siguen el borde, el fondo y la sombra de cada uno: la señal de hover no mueve la caja.
- **Qué no se toca.** La ayuda emergente `[data-help]`, que no es un objetivo de clic.
- **Por qué.** Con el ratón quieto en el último píxel de un botón, este subía, el ratón quedaba fuera, bajaba y volvía a estar encima: temblaba sin parar. Era también la causa del fallo intermitente de la e2e de WP-40.
- **Pruebas:**
  - `tests/botones-sin-subida.test.cjs` (2): ningún `:hover` de los tres CSS mueve un botón con `transform`, y la novedad lo cuenta.
  - La e2e de WP-40 con el ratón en el borde sigue en verde.
  - `pulsar()` sigue centrando el ratón por si otra regla vuelve a mover un botón.
  - Sellos: `styles.css`, `design-tokens.css` y `novedades.js` a `20261116boton`, con sus 12 pruebas de sello. Novedades, una línea con fecha del 16/11.
- **Validación:** `npm run verify` en verde (6.545/6.545).

## Cierre de sesión — 11 de noviembre de 2026 (446): la causa del fallo intermitente de WP-40 (la CIRBE), encontrada y reproducida

- **Por qué:** el CI de #607 en e95a35a falló en Chromium (sin reintento) en la e2e de WP-40, ajena al PR. Esta prueba falla de vez en cuando desde octubre: #511, #553, `main` tras #558 y ahora #607.
- **La pista:** la dio el diagnóstico de `pulsar-o-explicar.cjs` (sesión 365):
  - «Añadir fila» alternaba entre dos cajas, 15,513 y 15,512;
  - sin mutaciones del DOM y sin desplazamiento;
  - Playwright esperó 20 s a que el botón estuviera quieto.
- **La causa, reproducida en local:** `button:hover { transform: translateY(-1px) }` (`styles.css`).
  - Con el ratón quieto en el último píxel del botón, este sube al pasar el ratón, el ratón queda fuera, el botón baja y el ratón vuelve a estar encima. El bucle no para.
  - Playwright comprueba que el botón esté quieto **antes** de mover el ratón, así que espera para siempre.
  - Que el ratón acabe justo ahí depende de dónde terminó el clic anterior: por eso fallaba de vez en cuando.
  - Puesto el ratón en ese píxel a propósito, el botón oscila (403/402) y el clic no llega, igual que en el CI.
- **Arreglo, solo en las pruebas.** `pulsar` lleva antes el ratón al centro del botón, donde la subida de 1 px no lo saca.
  - El centro se mide tras un desplazamiento instantáneo. La página usa `scroll-behavior: smooth`, y medido a mitad del desplazamiento el «centro» caía en otro sitio: el primer intento del arreglo falló así en local.
  - No reintenta ni espera más.
- **Pruebas:**
  - e2e nueva en WP-40: con el ratón en el borde de abajo de «Añadir fila», el clic llega. Sin el arreglo falla con la misma firma que el CI («cajasDistintas: 2»); con él pasa.
  - `ci-informe-playwright` comprueba que `pulsar` centra el ratón sin animación.
  - WP-40, 15 de 15 en local.
- **Sin tocar la app (se consulta).** La misma oscilación de 1 px la puede ver una persona con ratón que lo deje en el borde de cualquier botón. Arreglarlo en la app cambia un efecto visible en toda la app. Las opciones:
  - quitar la subida al pasar el ratón;
  - cambiarla por una sombra.
- **Visto de paso, sin tocar:** «Ensayo del cierre» a 390 px falla en local 1 de 3 también sin este cambio, al pulsar «Firmar cierre» con `force: true`. En el CI pasa. Queda anotado.
- **Validación:** `npm run verify` en verde (6.543/6.543).

## Cierre de sesión — 11 de noviembre de 2026 (445): la e2e de WP-18 en Safari, sin carrera al pulsar un interruptor de Ajustes

- **Petición del hogar:** «haz esta tarea aquí», la tarea sugerida tras el CI de #607 en a3fa5ce.
- **Qué pasaba.** En Safari a 390 px, la e2e de WP-18 falló a la primera y pasó al reintentar. Justo tras ir a `#ajustes`, pulsaba el interruptor «Aportado frente a valor» y este seguía en `aria-checked="false"`.
- **Por qué.** El interruptor está a ~13.700 px y, recién llegados a Ajustes, se sigue moviendo unos 400 ms mientras la vista termina de pintarse. Lo medí en Chromium, con la emulación del iPhone. En WebKit, un clic calculado antes de que la vista acabe cae en otro sitio. Es una carrera de la prueba, no un fallo de la app: el clic de una persona llega con la pantalla ya quieta.
- **Arreglo, solo en `tests/qa1-flujos-completos.spec.cjs`.** Un ayudante nuevo, `cambiarFuncionEnPrueba(page, id, encender)`:
  - espera a que se vean la vista y el interruptor;
  - repite el clic (`toPass`) hasta que el interruptor cambia;
  - antes de cada intento mira cómo está, así que nunca lo devuelve a su sitio.
- **Dónde se aplica.** Sustituye los 8 clics del mismo tipo: banda-dia, lo-que-pide, ver-ejemplo, descubierto (encender y apagar), antes-de-decidir, aportado y siguiente-paso. «tema-v2» queda fuera porque recarga la página. El de apagar «descubierto» antes no comprobaba que se apagara: ahora sí, así que la prueba es más estricta, no más laxa.
- **Validación:**
  - `npm run verify` en verde (6.543/6.543).
  - En local, 21 e2e afectadas en Chromium de escritorio y 24 de 24 con la emulación del iPhone (8 pruebas × 3 repeticiones).
  - WebKit, en el CI. Se mantiene el reintento de Safari (decisión del hogar del 28/10/2026).

## Cierre de sesión — 11 de noviembre de 2026 (444): FX-14 · el mes en curso al ritmo real, y el CI de Safari de #607

- **Petición del hogar:** «activa estas [la fusión del 16/11 y la comprobación del 23/11] y luego continúa».
  - Programadas las dos tareas: la fusión de #607 el lunes 16/11 y la comprobación de FX-41 el lunes 23/11 a las 9:41, ya creada (antes la iba a crear la del 16/11).
  - FX-14 era lo que quedaba de la lista «si da tiempo» de la oleada con su dependencia (FX-03) hecha. No toca Hoy. Viaja en #607.
- **El CI de Safari de #607 (b2d2d76), en rojo y arreglado sin tocar la app.**
  - A 390 px, tras «Volver al punto más bajo» y la prueba «Imprevisto 3.000 €», el panel enseñaba otro día: 10.400 € en vez de 3.600 €. Falló también en el reintento.
  - Causa: en WebKit el ratón «se mueve» cuando la página se desplaza debajo de él, y un día sin fijar sigue al ratón (es lo que se quiere). El paso nuevo de FX-03 (ir al 8 dic con el teclado y volver) dejaba el puntero quieto donde, tras desplazarse, quedaba el gráfico.
  - La e2e suelta ahora con Intro, deja el puntero en el margen y comprueba el día antes de la prueba de estrés. En 19c7dc3, Safari 58/58 a la primera, sin reintento.
  - En un iPhone de verdad no hay puntero que pase por encima: no le pasa al hogar.
- **Motor nuevo, `canonical-variable-pace.js`** (`FinanceCanonicalVariablePace`, `finance-variable-pace/v1`, puro). ARQ-3 sube de 123 a 124, con su consumidor real en `views/plan-v2.js`.
  - **Perfil:** de cada mes completo con extracto, qué parte del gasto variable se lleva gastada al llegar a cada día; la media de los 6 últimos. Un mes es completo si el extracto sigue después de él.
  - **Puerta (XPR-04):** 3 meses completos con gasto variable. Sin ella no hay cifra.
  - **Estimación:** lo gastado hasta el último día con extracto (no hoy: el extracto puede ir atrás), entre la parte del perfil a ese día. Nunca por debajo de lo gastado. Antes del día 5, o con menos del 15 % del perfil, no se estima.
  - **Banda y acierto, sin trampa:** cada mes pasado se estima con el perfil de los demás. La banda son el menor y el mayor cociente real/estimado; el acierto, el error medio al día 15. Es la métrica de XPR-04 (≤ 10 %).
  - **Frente al plan:** «en línea» si la diferencia no pasa del mayor de 25 € y el 5 % del previsto.
- **Dónde se ve.** La previsión no cambia: sigue con lo prudente (lo mayor entre lo previsto y lo gastado, `actualAwareInfo`). Esto se enseña al lado, y Hoy no se toca.
  - **Plan › Mes, en «Ritmo del mes»:** «A vuestro ritmo, el gasto variable de noviembre cerraría en unos X (entre A y B): Y por debajo/por encima del plan, que prevé Z», con cómo se sabe.
    - Sin los 3 meses, si ya hay alguno, dice cuántos faltan.
    - Antes del día 5, dice que sale a partir de ese día.
  - **Previsión nueva, debajo de la tarjeta principal (fuera de la medida de 900 px):** «Si noviembre sigue a este ritmo · Acabaríais noviembre con unos X; la previsión, que cuenta lo prudente, dice Y», con «Ver el ritmo en Plan › Mes».
  - A menos de 30 días, a la decena (FX-04).
  - Sin extracto (la demo), no sale nada.
- **Pruebas:**
  - `tests/fx14-ritmo-variable.test.cjs` (5): la puerta y el mes completo; el mismo ritmo, más rápido, frente al plan y nunca bajo lo gastado; el extracto atrasado y «pronto»; devoluciones, lo que no es variable y la banda; motor puro y app.js sin tocar.
  - ARQ-3 a 124.
  - e2e «FX-14» a 390 (`@safari`) y 1440 px con un extracto INVENTADO: julio-octubre y noviembre hasta el 11. Comprueba la tarjeta, la frase, la cifra de arriba sin cambiar y el camino a Plan › Mes.
  - Sellos: `views/plan-v2.js`, `views/prevision-v2.js`, `tema-v2.css` y `novedades.js` a `20261116fx14a`. Novedades, una línea con fecha del 16/11.
- **Validación:**
  - `npm run verify` en verde (6.543/6.543).
  - En local con Chromium, 73 e2e de Previsión, Plan › Mes y FX en verde, y la de FX-14 también con la emulación del iPhone.
  - Safari, en el CI.
- **Lo que no hace todavía:** los fines de semana no entran en el perfil (solo el día del mes). Medir el error del día 15 mes a mes, para retirarlo si pasa del 20 % tres meses (XPR-04), queda para cuando haya cierres con extracto.

## Cierre de sesión — 11 de noviembre de 2026 (443): FX-43 · la carta del mes cuenta la previsión

- **Petición del hogar:** «continuamos». FX-43 era lo siguiente con fecha: la primera carta que lo usa es la del cierre de noviembre (1-3/12). No toca Hoy. Viaja en #607, que se fusiona el 16/11: la rama está ocupada por ese PR, y subirlo es más seguro que guardarlo en local.
- **Dos huecos más en la carta** (`canonical-month-letter.js`), recortables antes que el resultado y la calidad del dato, y con su versión corta.
  - **«Frente a la previsión de caja»**, tras el resultado: «En caja hubo X al cierre. La previsión del día 1 esperaba A y la del día 15, B (C de menos/de más/acertó)».
    - Sale de las fotos de WP-12 y de los saldos del banco del cierre (`canonical-liquidity-backtest.js` `compare`), solo cuando la comparación vale.
    - Antes de firmar, con los saldos que se guardarían.
  - **«El mes que viene»**, antes de la calidad: «Para diciembre, la previsión espera lo más bajo el día D (X, Y sobre el suelo) y cerrar con Z».
    - Solo con días de hoy en adelante (una carta reconstruida de hace meses no habla de días pasados).
    - Redondeado como la previsión (FX-04): la carta no redondea, dice lo que recibe.
  - **Orden de recorte:** el hito, la acción, acortar la desviación, la caja y el mes siguiente, acortar la calidad, y después quitar el mes siguiente y la caja.
  - **Sin datos, el hueco no sale:** no se inventa.
- **Pruebas:**
  - `tests/fx43-carta-prevision.test.cjs` (3): los dos huecos y su orden; los veredictos (de menos, de más, acertó) y el suelo; sin datos, nada; el recorte a 60 y 30 palabras.
  - Las 26 de WP-29 siguen igual.
  - e2e «FX-43»: sin fotos, sin caja y con el mes siguiente; con dos fotos y un cierre INVENTADOS, la frase exacta y ≤ 120 palabras.
  - Sellos: `canonical-month-letter.js` y `carta-mes-ui.js` a `20261116fx43a`. Novedades, una línea con fecha del 16/11.
- **Error propio corregido antes de subir:** la lectura del mes siguiente usaba `isoLocalDate` sin comprobar que existiera. En el entorno aislado de las pruebas de pantalla de WP-29 tumbaba la carta entera (5 rojas). Ahora los dos huecos son opcionales: si algo falla al leerlos, la carta sale sin ellos, como antes.
- **Validación:** `npm run verify` en verde (6.538/6.538; «forecast y escenarios en 208,8 ms»). En local, e2e y axe de WP-29 y FX-43.

## Cierre de sesión — 11 de noviembre de 2026 (442): FX-41 · avisos de previsión con umbral en Hoy y en el calendario (activos el 23/11)

- **Petición del hogar:** «continua con FX-41».
  - Es el cambio de Hoy de la semana del 23/11. Va con puerta de fecha (`HOY_V2_AVISOS_DESDE = "2026-11-23"`), como los cambios 1 y 2 de Hoy.
  - Viaja en #607 junto a FX-03, que se fusiona el 16/11. Antes del 23/11 no se ve nada, así que se respeta un cambio de Hoy por semana.
  - Se sube ya y no se guarda en local hasta el lunes: un contenedor reciclado lo habría perdido.
- **Motor nuevo, `canonical-forecast-alerts.js`** (`FinanceCanonicalForecastAlerts`, `finance-forecast-alerts/v1`, puro; ARQ-3 de 122 a 123 con su consumidor real, `views/hoy-v2.js`).
  - **Cuándo avisa:** cuando la previsión **cruza** un umbral en los próximos 90 días, es decir, hoy por encima y luego por debajo. No avisa cuando cambia (eso es FX-40) ni cuando hoy ya se está por debajo (lo dice Hoy). Un umbral que nunca se alcanza no avisa cada semana.
  - **Los cuatro umbrales:**
    - el suelo;
    - el mínimo de la cuenta corriente con el total sano (no repite el del suelo si baja a la vez);
    - el objetivo de colchón (no sale si ya hay aviso de suelo);
    - el 31 de diciembre que cae más de un 10 % frente a la última visita a la Previsión (`yearEndFromSnapshot` lee la foto de FX-40).
  - Cada aviso lleva sus euros en juego, y salen de más a menos.
- **En Hoy** (`views/hoy-v2.js`): «Decidir esta semana» los pone delante de las demás decisiones, y siguen siendo 3 como mucho.
  - Cada uno con su frase. Por ejemplo: «El 8 dic bajáis del suelo · La previsión llega a … el 14 dic: faltan unos … sobre el suelo de …».
  - Su nivel (alto en el suelo y en la cuenta sin ahorro que alcance) y «Ver la previsión», que lleva a Plan › Previsión.
  - Con la demo tal cual no sale ninguno: no cruza nada. Con un suelo INVENTADO de 7.000 €, el del suelo.
- **En el calendario del móvil** (WP-32, `canonical-reminders.js`): un tipo nuevo, «avisos de la previsión», que se puede apagar en Ajustes.
  - Llega una semana antes de cruzar el umbral, o hoy si falta menos.
  - El título va sin importes, como todos («Previsión: bajáis del suelo el 8 dic»), porque la pantalla de bloqueo lo enseñaría. Las cifras van en la descripción.
  - El del fin de año solo sale en Hoy: cuenta un cambio ya ocurrido, sin día en que actuar.
- **Novedades con fecha futura** (`ux-shell.js` `novedadesVigentes`): no se enseñan hasta su día. Si no, la línea del 23/11 anunciaría desde el 16/11 algo que aún no se ve.
- **Pruebas:**
  - `tests/fx41-avisos-prevision.test.cjs` (5):
    - cada umbral y cada caso en que no avisa;
    - el orden por euros;
    - el fin de año desde una foto.
  - `tests/wp32-recordatorios.test.cjs`: el tipo nuevo en «cada tipo se puede apagar», más 1 prueba propia.
  - `tests/nxp2-sello-version.test.cjs`: +1, las novedades de fecha futura.
  - `tests/redis-hoy2-repaso.test.cjs`: el orden de Hoy, con la llamada nueva.
  - e2e «FX-41» (antes del 23/11 nada; a 390 `@safari` y 1440 px, el aviso, el calendario sin importes en el título y el camino a la Previsión) y axe claro/oscuro.
  - Sellos: `canonical-forecast-alerts.js`, `views/hoy-v2.js`, `canonical-reminders.js`, `recordatorios-ui.js`, `ux-shell.js` y `novedades.js` a `20261123fx41a`. Novedades, una línea con fecha del 23/11.
- **Validación:** `npm run verify` en verde (6.535/6.535; «forecast y escenarios en 279,7 ms»). En local, la tanda completa de e2e y axe en Chromium dio 385/387; las dos que fallaron se arreglaron:
  - **La e2e de WP-32 contaba 6 tipos de aviso**; con «avisos de la previsión» son 7. Se actualiza la cuenta.
  - **La axe de la carta del mes (WP-29) tenía una carrera desde siempre:** esperaba al título (ya en el HTML) y a `recordCartaMes` (se carga al arrancar), pero no a `renderCierre`, que llega con la vista descargada.
    - Con FX-03 solo fallaba bajo carga. Con FX-41, un script más al arrancar, fallaba siempre.
    - Ahora espera también a `renderCierre`: 22/22 con dos repeticiones.

## Cierre de sesión — 11 de noviembre de 2026 (441): FX-03 · la trayectoria cosida, preparada para el lunes 16/11 (el cambio de Hoy de esa semana)

- **Petición del hogar:** «ok a las tres cosas». La tercera era que Claude propusiera el cambio de Hoy del 16/11: **FX-03**, y no FX-41 (motivo en la 440). Se prepara ahora y se fusiona el lunes 16/11, uno por semana.
- **El cambio** (`canonical-daily-input.js` `spreadDailyAuditEvents`):
  - El motor diario reparte el gasto variable del mes por todos sus días, como ya hacía la banda de caja (WP-16), en vez de cargarlo entero el día estimado (el 8).
  - Cada día lleva un trozo en euros enteros: los primeros días llevan un euro de más hasta cuadrar, y los céntimos del total, si los hay, van al último día. Un primer intento al céntimo llenaba los saldos de céntimos («llega a 6.805,50 €»).
  - El total de cada mes no cambia (la invariante `monthly-parity` del motor diario); cambia la forma dentro del mes.
  - Con `spreadVariable: false`, la forma de antes.
- **Con la demo (cifras INVENTADAS):**
  - **El punto más bajo de 3 y 12 meses** pasa de unos 5.600 € el 8 dic a unos 6.600 € el 14 dic, la víspera del cobro. El margen sobre el suelo, de 4.100 € a 5.100 €.
  - **El «Disponible hasta cobrar» de Hoy** no cambia (8.580 €); cambia la forma de su gráfico.
  - **El cierre de cada mes**, igual.
- **Lo que se ha tenido que ajustar al cambiar la forma:**
  - **«El arreglo más barato» (XPR-07) dentro de la Previsión.** Sale si se baja del suelo en 30 días, pero ahora mira hasta el final de ese bajón (hasta que el saldo vuelve a subir). Con el mínimo en la víspera del cobro, a menudo pasados los 30 días, la tarjeta decía «faltan 200 €» y el titular, 400 €. Ahora dice 428 € (el titular redondea a la centena a más de 30 días, FX-04).
  - **El día más bajo ya no tiene pagos**, solo el gasto variable de ese día. «Aplazar un pago» se usa desde un día con cargos (el 8 dic en la demo).
  - **Las pruebas de estrés** caen en otros días: el imprevisto, el 14 dic; con un sueldo menos, el 5 feb 2027.
  - **«¿Y si…?» con 4.000 € y 900 € al mes** ya no baja del suelo: la e2e usa 1.500 € para seguir cubriendo «No sin tocar nada».
- **Pruebas:**
  - `tests/fx03-trayectoria-cosida.test.cjs` (3), nueva:
    - un trozo por día en euros enteros con el mismo total;
    - la invariante y el mismo cierre de mes que antes;
    - el mínimo en la víspera de la nómina y no el día 8;
    - la forma de antes con `spreadVariable: false`.
  - 28 expectativas de las e2e (C2, panel del día, XPR-07, XPR-08, FX-12, FX-20, FX-22, FX-42) y la de axe de FX-22 PR-2, con las cifras nuevas sacadas de la app y no a ojo. El panel y «aplazar» van al 8 dic con ← desde el gráfico.
  - Sellos: `canonical-daily-input.js`, `views/prevision-v2.js` y `novedades.js` a `20261116fx03a`. Novedades, una línea con fecha del 16/11.
- **Validación:**
  - `npm run verify` en verde en el cierre de sesión (6.528/6.528; «forecast y escenarios en 221,6 ms»).
  - **#607 queda abierto a propósito** hasta el lunes 16/11, porque es el cambio de Hoy de esa semana (uno por semana). La comprobación programada lo fusiona ese día con el CI en verde.
  - La revisión mensual de Nielsen no está vencida: la última fue el 4/11.
  - La tanda completa de e2e y axe en Chromium: 380 de 382.
  - **El primer CI de #607 falló, y era de este PR:** «el panel, debajo del gráfico», a 390 px. El rodeo al 8 dic con el teclado iba antes de medir la posición del panel, y el foco en el gráfico desplaza la página. Ahora se mide antes de mover el día, también en la e2e de FX-22 PR-2. En local, 12/12 con dos repeticiones.
  - Las 2 que fallaron son la axe de la carta del mes en Cierre (WP-29), en claro y en oscuro: `renderCierre is not defined` bajo carga, porque la prueba espera a `recordCartaMes` y llama a una función de una vista que se descarga aparte. Pasan solas con FX-03, y en el CI de #606 pasaron. No es de este cambio.

## Cierre de sesión — 11 de noviembre de 2026 (440): el panel del día más compacto y la deuda y el patrimonio a 24 m, a la centena

- **Petición del hogar:** «ok a las tres cosas», sobre las tres propuestas de la 439:
  - redondear a la centena las filas de 24 meses;
  - compactar «Qué lo mueve» del panel del día;
  - que Claude proponga el cambio de Hoy de la semana del 16/11.
  Esta entrada cubre las dos primeras; la tercera se propone abajo.
- **A la centena** (`views/prevision-v2.js` `previsionV2Patrimonio`, `PREVISION_V2_PATRIMONIO_PASO`):
  - **Qué filas:** «Liquidez», «Deuda viva», «Os deben» y «Patrimonio» a 24 meses, con sus niveles y sus diferencias, van a la centena y no al millar de FX-04. Niveles y diferencias usan el mismo paso, así que la resta sigue cuadrando a la vista. La nota lo dice: «el nivel no es más seguro por eso».
  - **Lo que destapa en la demo (cifras INVENTADAS):**
    - amortizar 2.000 € baja la deuda 2.100 €, por el interés que se deja de pagar, y el patrimonio sube 100 €;
    - la frase tiene una lectura nueva para ese caso: «lo que sale de la caja va a deber menos y además os ahorra intereses»;
    - con el Euribor +2 de las pruebas, la deuda de más se lee +1.300 €, no +1.000 ni +2.000.
- **El panel del día, una línea por movimiento**, como la referencia (`PrevisionDesktop.png`):
  - Solo el pago de día estimado lleva debajo «día estimado · ¿sabes el día?», con el enlace a 24 px (el mínimo AA de WCAG 2.5.8) y no a 32.
  - El día cierto, por regla o indicado ya no se dice en cada fila: lo resume la insignia de confianza.
  - El gasto variable va sin línea pequeña.
  - **Medido a 1440 px con DejaVu Sans (la fuente del CI):** el panel y el gráfico bajan 70 px (de 961,8 a 891,8 en esa emulación, más ancha que el CI). Ya hay margen bajo los 900 px que tanto costaron en #605.
- **Pruebas:**
  - `tests/prevision-dia-compacto.test.cjs` (2), nuevo.
  - `tests/fx20-patrimonio-en-prevision.test.cjs` (+1 y cifras a la centena).
  - Las e2e de C2, FX-20 completa y el panel del día, actualizadas con las cifras a la centena y sin la línea del gasto variable.
  - Sellos: `tema-v2.css`, `views/prevision-v2.js` y `novedades.js` a `20261111a`. Novedades, una línea.
- **El cambio de Hoy de la semana del 16/11, propuesto: FX-03** (la trayectoria cosida), y no FX-41.
  - **El motivo:** el motor diario carga el gasto variable del mes entero el día 8, así que el punto más bajo de cada mes cae ese día y es artificialmente bajo. En la demo, los 5.600 € del 8 dic llevan dentro los 1.750 € de todo diciembre.
  - FX-41 (avisos con umbral en Hoy) montado sobre esa trayectoria avisaría cada día 8 por un artefacto. Primero la forma, luego los avisos: FX-41, la semana del 23/11.
  - FX-03 cambia la cifra de Hoy, así que se prepara antes y se fusiona el lunes 16/11.
- **Validación:** `npm run verify` en verde (6.525/6.525; «forecast y escenarios en 213,4 ms»). En local, 62/62 e2e y axe en Chromium de C2, FX-1x, FX-2x, FX-3x, FX-5x, XGO-01 y XPR.

## Cierre de sesión — 10 de noviembre de 2026 (439): FX-22 PR-2 · aplazar un pago, y los atajos del panel del día

- **Petición del hogar:** «continuamos?». Sin respuesta todavía al redondeo de las diferencias a 24 m (438), que no se toca. FX-22 PR-2 era lo siguiente que no dependía de una decisión pendiente ni del turno semanal de Hoy.
- **La cuarta palanca de «¿Y si…?», «Aplazar un pago»** (`canonical-stress-scenarios.js` `pagosAplazables`, `applyAplazar`, `APLAZAR_MESES`):
  - **Qué se puede aplazar:** un cargo fechado del plan (gasto fijo, coche, financiación) o lo que paga de golpe un proyecto el día de la nómina. No el gasto variable estimado, que no es un pago.
  - **Cómo se mueve:** 1, 2 o 3 meses, al mismo día del mes. Sale de su mes por su partida y entra en el de destino como gasto fijo de ese día, igual que el imprevisto.
  - **Guardado:** dos «Cambio de gasto» de un mes (−importe y +importe), con paridad de meses con Escenarios.
  - **La lista de la palanca:** los pagos de los próximos 90 días desde el umbral de «Lo que viene», del mayor al menor.
- **Los atajos del día, en lugar del clic largo de la propuesta:** una línea «¿Y si…? El 8 dic: un gasto ese día · aplazar un pago», fuera de la columna del panel del día. En escritorio va bajo el gráfico; en el móvil, bajo el panel.
  - El primero abre la palanca del gasto único con el día puesto. El segundo abre la de aplazar con el pago mayor de ese día ya elegido.
  - **Por qué no el clic largo:** no se descubre, choca con recorrer el gráfico con el dedo y no tiene equivalente de teclado.
  - **Por qué fuera de esa columna:** a 1440 px, el panel y el gráfico tienen que caber en 900 px. El CI de #605 lo midió tres veces:
    - un primer intento puso un «aplazar» junto a cada pago, y en local alargaba el panel a 962 px;
    - con la línea dentro del panel, el CI lo midió en 948,8 px;
    - justo debajo, fuera de su caja pero en su columna, la línea estiraba la rejilla y el gráfico llegó a 918,8 px.
  - Medido en local con DejaVu Sans (la fuente del CI) frente a `main`: el panel y el gráfico quedan exactamente igual.
  - **Deuda de diseño a vigilar:** esa columna no admite ni una línea más.
- **La frase:**
  - Con solo un pago aplazado no lleva el «Sí, os lo podéis permitir»: aplazar no es un gasto que permitirse.
  - **Error previo corregido:** cuando la prueba mejora el punto más bajo, la frase decía «X € por debajo del plan». Ahora dice «por encima». Con el plan ya bajo el suelo, si la prueba lo saca de ahí, dice «ya no bajaríais del suelo» en vez de «faltarían 0 €».
- **Con la demo (cifras INVENTADAS):** aplazar «Gastos del hogar» (1.350 €) del 8 dic al 8 ene sube el punto más bajo de 5.600 € a 7.000 €, y el 31/12, +1.400 €. El 5 feb queda igual.
- **Pruebas:**
  - `tests/fx22-aplazar-pago.test.cjs` (4):
    - qué pagos se pueden aplazar;
    - el movimiento por partida y el día capado (31 dic → 28 feb);
    - la paridad con Escenarios por meses y el esquema;
    - la financiación y el proyecto;
    - junto a otra palanca;
    - fuera del plan, nada;
    - la vista en un `vm`: la frase, el veredicto y los atajos.
  - **Actualizadas:** `tests/fx22-y-si.test.cjs` (el texto de lo que falta) y la e2e de FX-22 (cuatro palancas).
  - e2e «FX-22 PR-2» a 390 (`@safari`) y 1440 px, y axe claro/oscuro.
  - Sellos: `canonical-stress-scenarios.js`, `views/prevision-v2.js` y `novedades.js` a `20261110fx22b`. Novedades, una línea.
- **Validación:**
  - `npm run verify` en verde: 6.522/6.522, «forecast y escenarios en 202,1 ms».
  - Los dos primeros CI de #605 fallaron en esas medidas de 900 px, 1 de 251 cada vez: el panel a 948,8 px y luego el gráfico a 918,8 px. Se corrigió sacando los atajos de la columna.
  - En local, tras la corrección, 47/47 e2e y axe en Chromium de C2, FX-1x, FX-2x, FX-5x y XGO-01.
  - La primera pasada falló en `typecheck` porque las opciones de `pagosAplazables` y `applyAplazar` tenían `= {}` por defecto. Pasaron a ser obligatorias y las fases siguientes del verify salieron en verde.
  - En local, 46/46 en Chromium: e2e y axe de C2, FX-1x, FX-2x, FX-5x y XGO-01.
  - La de axe de FX-12 se pasó del tiempo de espera una vez bajo carga en paralelo y pasa sola.
  - Las 13 `@safari` no corren aquí (falta WebKit); las corre el CI.

## Cierre de sesión — 10 de noviembre de 2026 (438): FX-20 completa · la deuda y el patrimonio a 24 meses en la tabla de impacto

- **Petición del hogar:** a la consulta de la 436 («¿lo cierro sin la deuda ni el patrimonio a 24 meses?»), «haz la mejor versión y más completa».
- **Corrección de la 436:** decía que el Euribor «sube la cuota sin mover casi el capital». Es falso. Con la cuota más alta, el capital baja a un tipo más alto: se debe más.
  - Con una hipoteca INVENTADA de 118.000 € en la revisión, +2 puntos y 24 meses, son unos 1.300 € más de deuda frente a unos 2.600 € menos de caja.
  - La prueba cuesta así cerca de un 50 % más de lo que enseña la caja.
- **Motor nuevo, `canonical-debt-horizon.js`** (`FinanceCanonicalDebtHorizon`, `finance-debt-horizon/v1`, puro; ARQ-3 de 121 a 122 con su consumidor real). Calcula la deuda viva a una fecha mes a mes, con el calendario francés de siempre.
  - **TAE de cada contrato:** la declarada o, si falta, la que explican su cuota y sus plazos. Sin ninguna de las dos no se inventa: se lista aparte. Una deuda suspendida no baja.
  - **Lo que el plan ya amortiza:** las decisiones de deuda aprobadas de `projectPlan.placements`, de golpe o repartidas, en el plan y en la prueba.
  - **Un escenario guardado:** el estado final de `resolveEscenario`, con amortización, fraccionada, refinanciación, retomar, quita y reunificación. Cuenta también lo que el escenario crea: un préstamo nuevo, una compra financiada y un préstamo familiar («nos prestan» como deuda, «prestamos» como lo que os deben).
  - **El Euribor:** desde la revisión, el capital con la cuota nueva al tipo nuevo, frente a la cuota de siempre (`euriborShocks` da ahora `principal`).
- **La tabla** (`views/prevision-v2.js` `previsionV2Patrimonio`) añade al final, a hoy + 730 días:
  - «Liquidez a …», que no se repite con el horizonte de 24 m;
  - «Deuda viva a …»;
  - «Os deben a …», solo si hay algo;
  - «Patrimonio sin vivienda ni cartera a …».
  - **Redondeo:** cada cifra se redondea como su horizonte (FX-04, al millar). El patrimonio sale de las cifras ya redondeadas, así que cuadra a la vista.
  - **Sin ninguna deuda**, las filas no salen.
- **La frase** (solo si la prueba mueve la deuda o lo que os deben) cuadra caja, deuda y patrimonio. Hay dos lecturas: que lo que sale de la caja «va a deber menos, no se pierde», o que «la prueba cuesta más de lo que se ve en la caja».
- **La nota** dice cómo se calcula, lo que no entra («sin TAE ni plazo») y que el nivel no incluye la vivienda ni la cartera: con hipoteca puede salir negativo, pero la diferencia es la misma.
- **Con la demo, cifras INVENTADAS:**
  - un escenario guardado que amortiza 2.000 € de la deuda reunificada en enero de 2027 da 2.000 € menos de caja y 2.000 € menos de deuda: el patrimonio queda igual;
  - un sueldo menos deja la deuda igual (8.000 €).
- **Lo que queda fuera, y se dice:** la cartera y la vivienda (el motor no las proyecta) y la renta del local.
- **Pruebas:**
  - `tests/fx20-deuda-patrimonio.test.cjs` (6), el motor, con fórmula cerrada: el francés, la suspendida, la excluida, amortizar con el motor real de Escenarios, lo que crea un escenario, el Euribor con su anualidad, lo que el plan ya amortiza y el patrimonio.
  - `tests/fx20-patrimonio-en-prevision.test.cjs` (4), la vista real en un `vm`: las filas exactas, la frase, la nota, la fila de liquidez que no se repite, lo que os deben y que sin deudas no hay filas.
  - e2e «FX-20 completa» a 390 (`@safari`) y 1440 px. La e2e de C2 cuenta 9 filas y la del Euribor comprueba la deuda que sube y su frase. axe claro/oscuro.
  - Sellos: `canonical-debt-horizon.js`, `canonical-stress-scenarios.js`, `tema-v2.css`, `views/prevision-v2.js` y `novedades.js` a `20261110fx20h`. Novedades, una línea.
- **Validación:**
  - `npm run verify` en verde (6.518/6.518).
  - En local, 34/34 e2e y axe en Chromium de C2, FX-13, FX-20, FX-21, FX-22, FX-23 y FX-51. Las 9 variantes `@safari` no corren aquí porque falta WebKit; el CI sí las corre.
- **Además:** FX-13 (#603) fusionado con el CI en verde.

## Cierre de sesión — 10 de noviembre de 2026 (437): FX-13 · la previsión por cuenta y el traspaso sugerido

- **Petición del hogar:** «continuar». FX-20 (deuda y patrimonio a 24 m) sigue esperando su respuesta. Lo siguiente con más valor: FX-13 (XPR-05), por el riesgo de descubierto de la cuenta corriente con el total sano, que salió en las pruebas de estrés.
- **«Total · Por cuenta»** (`views/prevision-v2.js`). El conmutador va bajo el gráfico, al principio del bloque de «Comparar con», y se recuerda en el dispositivo (`prevision-v2-vista`, en EXCLUDED de ARQ-6).
  - Por cuenta: la cuenta corriente con su mínimo (la reserva operativa, o 0 €: «descubierto») y el ahorro en discontinua, con leyenda dentro de la figura, lectura y tabla por cuenta.
  - Salen de las mismas filas del motor diario, sin cálculo nuevo, y sin la prueba de estrés, que se ve en «Total».
  - Con la demo se ve lo que la cifra total no dice: la cuenta corriente toca 0 € cada día 8, con el ahorro sobrado.
- **Traspaso sugerido** (el PR-2 de XPR-07, traspasos): la tarjeta «Para que la cuenta corriente no se quede corta el …».
  - Sale solo si la cuenta corriente baja de su mínimo, el total no baja del suelo y el ahorro de ese día alcanza.
  - Propone primero «Traspasar unos X € menos al ahorro el …», si basta, y luego «Pasar unos X € del ahorro a la cuenta corriente antes del …». Las dos, a 0 €.
  - «La app no mueve dinero: el traspaso lo hacéis en el banco» (A11-4), y un enlace a «Ver por cuenta».
  - En la demo no sale: el plan deja justo la reserva (D-N8). Saldrá con cargos grandes a destiempo.
- **Errores propios corregidos antes de subir:** el conmutador, primero dentro de la tarjeta (descolocaba la rejilla: el gráfico dejaba de caber en 900 px) y luego encima (bajaba el gráfico en el móvil), va al final debajo del gráfico. La leyenda va dentro de la figura (`noteHtml`) por la misma razón.
- **Pruebas:**
  - `tests/fx13-por-cuenta.test.cjs` (4): la vista real en un `vm`; cuándo sale el traspaso y cuándo no; el orden de las opciones; la reserva como mínimo; el conmutador, sin titulares nuevos.
  - e2e «FX-13 · la previsión por cuenta» a 390 (`@safari`) y 1440 px: el conmutador recordado, el mínimo y el ahorro etiquetados, la tabla por cuenta y que el gráfico por cuenta cabe en 900 px. axe claro/oscuro.
  - Sellos: `tema-v2.css`, `views/prevision-v2.js` y `novedades.js` a `20261110fx13a`. Novedades, una línea.
- **Validación:** `npm run verify` en verde (6.508/6.508; «forecast y escenarios en 135,8 ms»). En local, 75/75 e2e y axe de C2, FX, WP-37, XPR y XGO-01.

## Cierre de sesión — 9 de noviembre de 2026 (436): FX-22 · «¿Y si…?» desde la Previsión; FX-20 (deuda y patrimonio a 24 m) se consulta

- **Petición del hogar:** «continua».
- **FX-20, deuda y patrimonio a 24 meses: analizado y NO hecho; se consulta.**
  - Ninguna de las tres pruebas cambia la deuda: un sueldo menos o un imprevisto no crean préstamos en el plan, y el Euribor sube la cuota sin mover casi el capital. La fila diría «igual» siempre.
  - El motor no proyecta la cartera ni otros activos. La diferencia de patrimonio sería la de liquidez, que la tabla ya da al final del horizonte (24 m), y el nivel exigiría inventar la evolución de la cartera.
  - Se propone cerrar FX-20 con cinco indicadores.
- **FX-22 PR-1** (`canonical-stress-scenarios.js` `applyYSi` + `YSI`; `views/prevision-v2.js`): «¿Y si…?» en la fila «Comparar con», con tres palancas que se suman.
  - **Las palancas:** un gasto único (importe y día), un cambio de ingreso al mes y otro de gasto al mes (con signo, desde un mes, durante 1, 3, 6 o 12 meses o hasta el final).
  - **El cálculo:** al salir de cada campo, sin perder el foco. Misma línea, tabla, colchón y «Guardar como escenario».
  - **La respuesta, lo primero:**
    - «Sí, os lo podéis permitir.»;
    - «Sí, pero pasando dinero del ahorro a tiempo.» (el total aguanta, la cuenta corriente no);
    - «No sin tocar nada.» (se baja del suelo).
  - **Paridad:** las palancas cambian los mismos campos que «Imprevisto», «Cambio de ingreso» y «Cambio de gasto» de Escenarios. Guardada, da los mismos meses (prueba de motor). No se suma a otra prueba.
  - **Queda para un PR-2:** «aplazar un pago» y el clic largo en un día del gráfico.
- **Con la demo, cifras INVENTADAS:**
  - un gasto de 4.000 € el 9 dic da «Sí, pero pasando dinero del ahorro a tiempo» (el punto más bajo, 1.600 €; la cuenta corriente, −4.000 €);
  - con 900 € más de gasto al mes de dic a feb, «No sin tocar nada»: bajáis del suelo el 9 dic.
- **Pruebas:**
  - `tests/fx22-y-si.test.cjs` (2): las tres palancas, la paridad con Escenarios y el esquema, sin importe nada, el día en la trayectoria y que no se combina.
  - e2e «FX-22 · ¿Y si…? desde la Previsión» a 390 (`@safari`) y 1440 px; axe claro/oscuro.
  - La e2e de C2 cuenta ahora cinco botones en «Comparar con».
  - Lint: la complejidad de `previsionV2CompararHtml` se mantiene bajo 90 sacando el motivo del fallo y el veredicto a funciones propias.
  - Sellos: `canonical-stress-scenarios.js`, `tema-v2.css`, `views/prevision-v2.js` y `novedades.js` a `20261109fx22a`. Novedades, una línea.
- **Validación:** `npm run verify` en verde (6.504/6.504; «forecast y escenarios en 158,2 ms»). En local, 64/64 e2e y axe de C2, FX, WP-37 y XPR.

## Cierre de sesión — 9 de noviembre de 2026 (435): FX-23 PR-2 · Comparar con las pruebas de estrés sin guardar y el minigráfico por columna

- **Decisión del hogar (D-N10):** «no cierres sin hacer la parte de FX-23».
- **Pruebas sin guardar** (`views/escenarios.js` `escenarioMotorComparePresets`). En Escenarios › Comparar, un grupo «Pruebas de estrés, sin guardar» con las de D-N3:
  - el titular de mayor sueldo 3 meses;
  - el Euribor +1 punto en la revisión;
  - un imprevisto de 3.000 € el peor día de 90.
  - Se evalúan con `canonical-stress-scenarios.js` y pasan a decisiones de Escenarios con `toDecisions`, como «Guardar como escenario»: recalculadas aquí dan los mismos meses que la prueba (paridad probada en `fx21-guardar-como-escenario`).
  - La que no se puede aplicar (el Euribor sin hipoteca en la demo) sale desactivada con su motivo.
  - Sin escenarios guardados, Comparar ya no queda vacío si hay pruebas. Se calcula una vez por trayectoria y suelo.
- **Minigráfico por columna:** la fila «Liquidez a fin de mes», con una línea por columna en la MISMA escala, con su lectura («de 10.350 € a 66.420 €; el cierre más bajo, …»). Se dice «a fin de mes» porque son cierres; el día más bajo de dentro del mes está en Previsión. Una regla genérica `svg { min-height: 350px }` lo estiraba: se anula para él.
- **Con la demo:** reserva final del plan 69.420 €; sin el sueldo de A 3 meses, 58.620 €; con el imprevisto, 66.420 € (3.000 € menos).
- **Fallo que ya existía, destapado por el axe nuevo de Comparar:** las cabeceras de la tabla usaban `--e19-faint` (2,89:1 en claro, 4,19:1 en oscuro). Pasan a `--e19-muted` (unos 6:1), en los dos temas.
- **Pruebas:**
  - `tests/fx23-comparar-pruebas.test.cjs` (3): la escala del minigráfico, la fila con escala común, el grupo de pruebas, la desactivada y que no entra aunque esté marcada.
  - Las de Comparar que ya había, sin tocar (24/24 con las nuevas).
  - e2e «FX-23 · Comparar con las pruebas de estrés sin guardar» a 390 (`@safari`) y 1440 px; axe claro/oscuro.
  - Sellos: `app.js`, `views/escenarios.js` (mapa de carga diferida), `design-tokens.css` y `novedades.js` a `20261109fx23b`, y las pruebas que los fijan. Novedades, una línea.
- **Validación:** `npm run verify` en verde (6.502/6.502; «forecast y escenarios en 159,0 ms»). En local, 41/41 e2e de Escenarios, FX, C2, Repaso, E-11b y XGO-01, y 12/12 de Escenarios y FX-23 con axe.
- **FX-23 queda completo.**

## Cierre de sesión — 9 de noviembre de 2026 (434): D-N10 decidida y FX-42 · la previsión en el «Listo» del Repaso

- **Decisiones del hogar (9/11, D-N10):**
  - «no movemos aquí la franja anual»;
  - «mantenemos el Repaso semanal»;
  - «no cierres sin hacer la parte de FX-23»;
  - «fijar vuestro suelo real en Ajustes» (tarea del hogar);
  - y «continua así».
- **FX-42** (`views/prevision-v2.js` `previsionV2ResumenRepaso`, `views/repaso-v2.js`). En «Listo», sin paso nuevo, la tarjeta «La previsión», con tres líneas como mucho:
  - lo más bajo en 30 días con su margen («Lo más bajo en 30 días: 5.620 € el 8 dic, 4.120 € por encima del suelo inicial»);
  - qué ha cambiado en esos 30 días desde la visita anterior a la Previsión, sin dejar foto (`previsionV2Cambios` admite `guardar: false`: una visita es entrar en la Previsión, no terminar el Repaso);
  - si lo hay, el aviso: el día en que se baja del suelo o, si no, el descubierto de la cuenta corriente.
  - Con aviso, el borde en rojo. «Ver la previsión» cierra el repaso (ya guardado al llegar a «Listo») y abre Plan › Previsión.
  - Mismo motor, suelo y redondeo que la Previsión: a 29 días, la decena (5.620 €), igual que el titular ese día.
- **Pruebas:**
  - e2e «FX-42 · la previsión en el Listo del Repaso» a 390 (`@safari`) y 1440 px: las líneas, la misma cifra que el contrato, sin foto nueva, el aviso con un suelo INVENTADO de 8.000 € y el camino a la Previsión. Las e2e del Repaso siguen en verde (8/8 con las nuevas).
  - axe claro/oscuro de la tarjeta con aviso.
  - Sellos: `tema-v2.css`, `views/prevision-v2.js` y `novedades.js` a `20261109fx42a`; `views/repaso-v2.js` a `20261109redisB5` (la prueba de B5 exige el sufijo). Novedades, una línea.
- **Validación:** `npm run verify` en verde (6.499/6.499; «forecast y escenarios en 167,5 ms»).
- **Siguiente:** FX-23, lo que falta (presets sin guardar en Escenarios › Comparar y mini-gráfico por columna).

## Cierre de sesión — 9 de noviembre de 2026 (433): FX-51 PR-2 · los supuestos del plan, vistos desde la Previsión

- **Petición del hogar:** «continua», tras publicar FX-12 (#601). Lo siguiente sin decisiones pendientes: la segunda parte de FX-51, ver los supuestos desde la Previsión.
- **Qué hay ahora** (`views/prevision-v2.js`): bajo «Lo que viene», plegado, **«Con estos supuestos · el que más pesa: …»**.
  - Están los cuatro supuestos generales (ingresos previstos, subida anual de los ingresos, inflación del gasto y gasto previsto), con su valor, ordenados del que más pesa al que menos.
  - Cada uno dice cuánta liquidez quitaría si sale peor, a fin del año que viene y al final del plan. Es el mismo cálculo que Ajustes › Supuestos (`assumptionImpacts`) sobre la entrada de la línea del plan, con las mismas frases: una e2e lo compara texto a texto.
  - «Comparar con el Euribor» elige su prueba en «Comparar con» y le pasa el foco. «Cambiarlos en Ajustes» lleva a la lista de Supuestos con el foco.
  - Se calcula una vez por trayectoria (caché por filas).
- **Con la demo:** el que más pesa es «ingresos previstos» (un 5 % menos: 3.700 € menos a fin de 2027 y 32.000 € a fin de 2036). Un punto más de inflación: 320 € y 27.000 €.
- **No hecho, a propósito:**
  - la rentabilidad de la cartera y la renta del local: el motor no las modela, y meterlas cambia el plan, no solo lo enseña;
  - «editar enseña el antes y el después»: es de Ajustes.
- **Fallo propio corregido antes de subir:** el botón del Euribor usaba el mismo atributo que los botones de «Comparar con», y la e2e de C2, que los cuenta, encontraba cinco. Tiene ahora su propio atributo (`data-prevision-v2-ir-prueba`) y su propio manejador; la e2e de C2 no se toca.
- **Pruebas:**
  - `tests/fx51-supuestos-en-prevision.test.cjs` (2): la vista real en un `vm` con el motor real; el mismo orden y cifras que `assumptionImpacts`; la caché; sin motor o con error, no sale.
  - e2e «FX-51 · los supuestos desde la Previsión» a 390 (`@safari`) y 1440 px; axe claro/oscuro con la sección abierta.
  - La guarda del 8/11 cuenta ahora 5 usos de `previsionV2Entrada()`.
  - Sellos a `20261109fx51b`: `tema-v2.css`, `views/prevision-v2.js` y `novedades.js`. Novedades, una línea.
- **Validación:** `npm run verify` en verde (6.499/6.499; «forecast y escenarios en 163,3 ms»). En local, 65/65 e2e y axe de C2, FX, WP-37, WP-43, XGO-01 y XPR.

## Cierre de sesión — 9 de noviembre de 2026 (432): FX-12 · «Lo que viene en 90 días» por semanas, con umbral y sus marcas en el gráfico

- **Petición del hogar:** «sigue con FX-12».
- **Qué había:** en Plan › Previsión (C2), «Lo que viene en 90 días», plegado. Era una lista plana de hasta 12 movimientos desde 300 €. Tenía tres fallos:
  - incluía el «Gasto variable estimado» (1.750 € en la demo) como si fuera un pago con día;
  - ofrecía un solo «Decir el día de cargo» al final;
  - el gráfico solo marcaba los cobros, y además los de los puntos pintados (en 12 y 24 meses, al azar de la muestra).
- **Qué hay ahora** (`views/prevision-v2.js`):
  - **Por semanas**, de lunes a domingo («Esta semana», «La semana que viene», «Semana del 14 dic»), cada una con su neto. En cada fila, la fecha solo la primera vez y sin año (va en la semana).
  - **Umbral** «Desde 150 € · 300 € · 1.000 €», 150 € de serie como decía la propuesta. Se recuerda en el dispositivo (`prevision-v2-umbral`, en EXCLUDED de ARQ-6 con su motivo) y la lista sigue abierta con el foco en el botón.
  - **«¿sabes el día?»** en cada pago de día estimado, que lleva a Planificación › Partidas. Los cobros de día estimado lo dicen, sin enlace.
  - **Sin traspasos ni gasto variable.** El gasto variable se dice aparte («No incluye el gasto variable (unos 3.500 € en estos 90 días), que no tiene día fijo»).
  - **Las mismas marcas en el gráfico:** una por punto (en 12 y 24 meses, el primer punto desde su día), roja si ese día sale más de lo que entra (`ChartKit` admite `kind` en las marcas → `.ck-hito-sale`). El título dice qué hay ese día.
- **Con la demo el 9/11:** 4 cobros y 10 pagos desde 150 € (12 con día estimado); semanas del 7 dic (−2.980 €), 14 dic (+7.400 €) y 4 ene 2027 (+2.020 €); tres marcas, la del 8 dic en rojo. Desde 1.000 €: 4 cobros y 2 pagos.
- **No hecho, a propósito:** trasladar aquí la franja anual del mapa de pagos grandes (WP-49) en 12 m, como decía la propuesta. Sería retirar una tarjeta en uso: se consulta antes.
- **Pruebas:**
  - `tests/fx12-lo-que-viene.test.cjs` (4): la vista real cargada en un `vm`, con hitos, umbral, semanas, neto, «¿sabes el día?», marcas diarias y semanales, y la clase de ChartKit, que admite solo letras.
  - e2e «FX-12 · lo que viene en 90 días» a 390 (`@safari`) y 1440 px. La e2e de C2 lleva el resumen nuevo.
  - axe claro/oscuro con la lista abierta.
  - Sellos a `20261109fx12a`: `chart-kit.js`, `chart-kit.css`, `tema-v2.css`, `views/prevision-v2.js` y `novedades.js`. Novedades, una línea.
- **Validación:** `npm run verify` en verde (6.497/6.497; «forecast y escenarios en 254,5 ms», presupuesto 1.000 ms). En local, 52/52 e2e de C2, FX, WP-37, WP-43, XGO-01, XPR y Hoy; FX-12 y C2 con axe, 8/8.

## Cierre de sesión — 8 de noviembre de 2026 (431): WP-37 en C2 · sin suelo fijado, la Previsión lo dice y lleva a fijarlo

- **Contexto:** #599 (recálculo fallido) fusionado y publicado. Siguen los estados de C2 que pedía WP-37: vacío, sin saldos y sin suelo.
- **Revisión de los tres:**
  - **Vacío:** ya existía («Sin previsión desde hoy: pon los saldos…»; sin filas, la vista vuelve a la de siempre).
  - **Sin saldos:** no se da tal cual. `accountBalancesFromState()` cae en los saldos del arranque si no hay tecleados. Que estén viejos ya lo dicen la insignia de confianza (señal «saldos», FX-31) y el «saldo de hoy (calculado)» de FX-40.
  - **Sin suelo:** sí faltaba. Sin `liquidityFloor` en Ajustes, `normalizeFloor` usa 1.500 € y C2 decía «por encima del suelo de 1.500 €» como si fuera del hogar.
- **Arreglo** (`views/prevision-v2.js`):
  - sin suelo fijado, la frase dice «suelo inicial» y debajo va «No habéis fijado vuestro suelo: la app usa 1.500 € de inicio. Fijar el suelo»;
  - el botón lleva a Ajustes con el foco en el campo `#ajustesLiquidityFloor`;
  - con suelo fijado, nada cambia.
- **De paso:** la nota de Ajustes decía que el suelo «solo lo usa el Disponible de Hoy». Ya lo usan también el punto más bajo de Previsión y sus pruebas de estrés; ahora lo dice, y el comentario HTML también.
- **Pruebas:**
  - `tests/wp37-recalculo-fallido.test.cjs` (3).
  - e2e nueva «WP-37 · sin suelo fijado…» a 390 px: frase y nota con la demo, el botón lleva a Ajustes con el foco, se fija 2.000 € (INVENTADO) y Previsión lo usa sin nota.
  - La e2e de C2 espera ahora «suelo inicial»: la demo no fija suelo.
  - axe de C2 y FX-40 en claro y oscuro, con la nota a la vista.
  - Sellos: `views/prevision-v2.js` y `novedades.js` a `20261109wp37b`. Novedades, una línea.
- **Validación:** `npm run verify` en verde (6.493/6.493; «forecast y escenarios en 208,6 ms», presupuesto 1.000 ms; medida a 198 y 233 ms en dos repeticiones: varía con la carga de la máquina). e2e de C2 y suelo 5/5; axe 4/4.
- **WP-37 en C2 queda completo.** Sigue en curso como paquete: el «Deshacer» en el resto de pantallas del rediseño.

## Cierre de sesión — 8 de noviembre de 2026 (430): un recálculo que falla ya no deja la app a medias (WP-37 aplicado al recálculo del plan)

- **Contexto:** «Fusiónalo ya todo sin esperar»: #598 se fusionó el domingo 8/11 a petición del hogar (no el lunes 9/11) y se publicó a las 18:12. Después, «continua»: lo siguiente de la oleada que no depende del hogar es WP-37 en C2, empezando por el estado de error, el más grave (la inflación ≠ 0 cortaba el recálculo).
- **Reproducido en el navegador** con un fallo inventado del motor diario al cambiar la inflación:
  1. `render()` se cortaba sin ningún aviso y las cifras seguían las de antes del cambio.
  2. La firma del cálculo ya se había guardado, así que el siguiente pintado **no lo reintentaba**: cifras viejas en silencio hasta tocar otra cosa.
  3. Peor: el plan mensual se guarda antes de la auditoría diaria, así que la app quedaba **mezclada** (mensual nuevo, diario viejo).
- **Arreglo** (`app.js`, `recomputeModelSafely`, 28 líneas; techo de ARQ-4 respetado: 32.391 de 32.426):
  - render() recalcula dentro de un `try`. Si falla, devuelve todo lo que el recálculo pudo cambiar (corridas mensual, diaria y de escenarios; `lastSimulation` y compañía; `projectPlan`; supuestos del forecast; alerta PVC8) y reabre la firma para reintentar en el siguiente pintado.
  - Aviso `#recalculoError` en `index.html` (dentro de `<main>`, en todas las pantallas, `role="alert"`): «No se ha podido recalcular el plan con el último cambio. Las cifras que ves son las de antes. Deshaz el último cambio o prueba con otro valor: la app lo vuelve a intentar sola», con el detalle técnico plegado. Estilos en `styles.css` con los tokens de peligro (claro y oscuro).
  - Sin cifras buenas previas (el primer cálculo al abrir), falla como antes, pero con el aviso a la vista.
- **Pruebas:**
  - `tests/wp37-recalculo-fallido.test.cjs` (2).
  - e2e «WP-37 · un recálculo que falla avisa, deja las cifras de antes y se reintenta en el siguiente pintado»: aviso visible también en Hoy, el plan activo igual que antes, la cifra de Previsión igual, sin error de página; sin el fallo, el siguiente pintado recalcula con la inflación nueva y el aviso se va.
  - axe claro/oscuro del aviso con el detalle abierto.
  - Sellos: `app.js`, `styles.css` y `novedades.js` a `20261109wp37` (y las pruebas que los fijan).
- **De paso:**
  - las líneas de Novedades de #598 pasan a fecha 2026-11-08 (el día real de publicación; los id no cambian, así que no vuelven a salir como nuevas);
  - el backlog deja de decir «sale el lunes 9/11».
- **Validación:**
  - `npm run verify` en verde (6.492/6.492; «forecast y escenarios en 204,7 ms», dentro de su presupuesto: la medida varía entre corridas).
  - En local, 44/44 e2e de C2, FX, Hoy, XGO-01, inflación y WP-37, y el axe nuevo 2/2.
- **Queda de WP-37 en C2:** los estados vacío, sin saldos y sin suelo de la Previsión nueva.

## Cierre de sesión — 8 de noviembre de 2026 (429): los escenarios guardados en «Comparar con» de la Previsión (FX-20, con FX-23)

- **Petición del hogar:** «sigue». Lo siguiente de S3 que no depende del hogar: lo que le faltaba a FX-20, los escenarios guardados en la fila (FX-42 espera a la revisión del Repaso del 7/11, que es del hogar).
- **Qué es:** bajo los botones de «Comparar con», «O un escenario guardado», un selector con los de Escenarios › Guardados que **no están en el plan**. Los aplicados o vigentes no salen: sus pagos de deuda ya van en la línea del plan (`projectPlan`) y se contarían dos veces. Al elegir uno se pinta su línea discontinua con su nombre (recortado a 22 letras), la frase, la misma tabla de impacto y el colchón. Sin «Sumar otra prueba» (se combina en Escenarios) y sin «Guardar» (ya está guardado): «Para cambiarlo o aplicarlo, en Escenarios» y el enlace. Un botón de la fila lo sustituye, y si se archiva o se aplica deja de compararse.
- **Cómo se calcula:** el escenario se resuelve con el motor de Escenarios (`runEscenarioMotor`, con sus guardarraíles y sus deudas) sobre la misma entrada que la línea del plan, y sus meses entran en el recálculo diario de las pruebas (`canonical-stress-scenarios.js` `evaluateResolved`). **El cierre de cada mes es el de Escenarios** (prueba en Node con los motores reales y e2e en la app).
- **El día, y una trampa evitada:** Escenarios cuenta por meses y el motor diario cargaba lo que se paga de golpe el día de la nómina, tras el sueldo. Así, la prueba del imprevisto guardada y vuelta a ver salía «igual» en el punto más bajo (la prueba original, −3.000 € el 8 dic). Ahora lo que el escenario paga de golpe en un mes cae **el día más bajo del plan en ese mes**: es lo prudente y coincide con la prueba. Para ello, `canonical-daily-input.js` admite `projectOutflowSplit` (opcional; sin él, nada cambia, con prueba). Los cambios de ingreso y gasto siguen cayendo en los días de cobros y pagos de su tipo en su mes; la nota lo dice.
- **Con la demo:** guardar «Imprevisto 3.000 €» y elegirlo da la misma primera fila que la prueba (5.600 € → 2.600 € el 8 dic, −3.000 €). Un sueldo menos de 6 meses guardado da 2.500 € el 8 ene 2027 y −7.800 € a 31/12, como la prueba.
- **Pruebas:**
  - `tests/fx20-escenario-guardado.test.cjs` (5): cierres de mes iguales a Escenarios, sin cambios es el plan, rechazadas y sin resolver, el pago de golpe el día más bajo y `projectOutflowSplit` sin efecto si no se pasa.
  - e2e «FX-20 · un escenario guardado en «Comparar con»» a 390 (`@safari`) y 1440 px: selector etiquetado y con foco, la misma fila que la prueba, la línea y la cabecera, paridad de cierre de mes con Escenarios, cabe con DejaVu Sans, un botón de la fila lo sustituye y aplicado sale de la lista.
  - axe claro/oscuro de C2 con el escenario elegido.
  - Lint: la complejidad de `previsionV2CompararHtml` se mantiene bajo 90 sacando el selector y el aviso a funciones propias (el umbral no se toca).
  - Sellos a `20261109fx20g`: `tema-v2.css`, `canonical-daily-input.js`, `canonical-stress-scenarios.js`, `views/prevision-v2.js` y `novedades.js`. Novedades, una línea.
- **Validación:** `npm run verify` en verde (6.490/6.490; «forecast y escenarios en 135,9 ms»). En local, e2e y axe de C2, FX-20, FX-21, FX-31, FX-40, FX-51, WP-38, WP-43, XGO-01, XPR, inflación y E-11b: 52/52 y, tras el ajuste de lint, 29/29.
- **Queda de FX-20:** deuda y patrimonio a 24 meses en la tabla. **De FX-23:** los presets sin guardar en Escenarios › Comparar (redundante ahora que Previsión los compara con el plan; se propone cerrarlo así) y el mini-gráfico por columna.
- **Rama y PR:** `claude/practical-gauss-yb62ii`, PR #598 (sale el lunes 9/11).

## Cierre de sesión — 8 de noviembre de 2026 (428): las pruebas de estrés y «qué ha cambiado» parten del plan que se pinta, con sus proyectos

- **Hallazgo (no lo pidió nadie; salió al preparar los escenarios guardados en «Comparar con»):** las pruebas de estrés de Previsión (FX-20/FX-21), las dos a la vez, la foto de FX-40 y la sensibilidad de supuestos de Ajustes (FX-51) calculaban con `canonicalEngineInput([], {})`, es decir, sin `projectPlan.outflows`: sin los proyectos aprobados ni las liquidaciones de deuda aplicadas desde Deuda. La línea del plan (`canonicalDailyEngineRuns.active`) sí los lleva, igual que Escenarios (`escenarioMotorBaseInput`).
- **Efecto, reproducido en el navegador con una obra INVENTADA de 4.000 € en diciembre:** «Imprevisto 3.000 €» decía «A 31 de diciembre: plan 9.000 €, prueba 10.000 €, +1.000 €» (la prueba quitaba la obra). En FX-40, el coste de un proyecto nuevo con la política cambiada habría ido a «supuestos», y un proyecto nuevo no contaba como cambio del plan. La demo no tiene proyectos, por eso ninguna prueba lo veía.
- **Arreglo:** `previsionV2Entrada()` en `views/prevision-v2.js` (la entrada con `projectPlan.outflows`) en los tres sitios de la vista, y la misma entrada en FX-51 (`app.js`, una línea cambiada). Ahora sale −3.000 €. Las fotos de FX-40 guardadas antes en el dispositivo tenían el proyecto a 0: en la primera visita con un proyecto, el plan puede salir como cambiado sin que cambie la cifra (la fila sale a 0).
- **Pruebas:**
  - e2e nueva «FX-20 · con un proyecto programado, la prueba se compara con el mismo plan que se ve»: con la obra, el 31/12 baja 3.000 € y, sin cambios, la entrada de las pruebas reproduce la línea del plan día a día.
  - `tests/fx21-pruebas-estres.test.cjs`: la vista no usa la entrada sin proyectos (12 pruebas). `tests/fx01-contrato-prevision.test.cjs`: FX-51 con la entrada nueva.
  - Sellos: `app.js`, `views/prevision-v2.js` y `novedades.js` a `20261109proy1` (y las pruebas que fijan el de `app.js`).
- **Validación:** `npm run verify` en verde (6.485/6.485; «forecast y escenarios en 133,9 ms»). En local, las e2e de C2, FX-20, FX-21, FX-40, FX-51, WP-43 e inflación: 20/20.
- **Rama y PR:** `claude/practical-gauss-yb62ii`, PR #598 (sale el lunes 9/11 con lo demás).

## Cierre de sesión — 8 de noviembre de 2026 (427): el puente del 31/12 (WP-43), dentro de «Por qué» (FX-40, PR-2)

- **Decisión del hogar (8/11):** «sí, mueve el puente del 31/12 a «Por qué»».
- **Qué cambia en el tema nuevo:**
  - La tarjeta «Puente de previsión: por qué cambió el fin de año» deja Plan › Previsión (un titular menos). Su contenido entero va como segunda parte de la hoja «Por qué», bajo la cifra: «El fin de año, de cierre a cierre», con la frase, el aviso de relevancia, la cascada, la tabla, las notas y el selector «Comparar con el cierre de».
  - En la primera visita, o si no ha cambiado nada, la línea ofrece «Por qué cambia el fin de año ▸» para llegar al puente.
  - «Ver el puente completo» del aviso de Cierre abre la hoja con el foco en el puente.
- **Qué no cambia:**
  - Es el mismo código (`puenteBodyHtml`) y el mismo motor (`canonical-forecast-bridge.js`), que siguen congelando en cada cierre.
  - En el tema clásico y con «Ver todo el detalle» la tarjeta sigue como siempre (redirigir sin borrar código).
  - Un solo selector de cierre en la página: la tarjeta oculta se vacía.
- **Arreglos de paso:** el arreglo de contraste de la cascada (cifras en tinta, porque el verde daba 3,49:1) estaba limitado a `.pte-card`; se extiende a la hoja. Además, «Ver todo el detalle» repinta la tarjeta (antes volvía vacía).
- **Pruebas:**
  - e2e nueva «WP-43 dentro de «Por qué»» a 390 (`@safari`) y 1440 px: sin tarjeta, el puente en la hoja, un solo selector que funciona, cabe, y la tarjeta con «Ver todo el detalle».
  - La e2e y el axe de la tarjeta pasan al tema clásico.
  - El aviso de Cierre abre la hoja con el foco en el puente.
  - El axe de FX-40 incluye el puente con la cascada y la tabla abierta.
  - XGO-01: Plan › Previsión de 4 a 3 titulares y la base de 225 a 224 (trinquete).
- **Versiones:** `puente.css`, `puente-ui.js`, `views/prevision-v2.js`, `tema-v2.css` y `novedades.js` a `20261109fx40b`. Novedades, una línea.
- **Validación:**
  - `npm run verify` en verde: 6.484 pruebas unitarias (la de WP-43 sobre el botón del aviso, ampliada con la apertura de la hoja), lint, typecheck, accesibilidad, rendimiento (previsión y escenarios en 144,8 ms), build, privacidad y humo.
  - En Chromium local: e2e y axe de WP-43, WP-38, FX-40, XGO-01, C2, FX-20/21, XPR, FX-31 e inflación, 48 de 48.

## Cierre de sesión — 8 de noviembre de 2026 (426): qué ha cambiado desde tu última visita (FX-40, PR-1)

- **Qué:** bajo la cifra principal de Plan › Previsión, «−90 € frente a tu visita del 6 nov. Por qué ▸». Si no ha cambiado: «Igual que en tu visita del 6 nov.». En la primera visita no sale nada. La hoja «Por qué» es un puente con cuatro causas que siempre cuadra con la línea, una frase con la causa principal, notas que dicen qué mide cada barra y un aviso si lo que no se sabe separar pesa el 40 % o más.
- **Motor:** `canonical-forecast-changes.js`, nuevo y puro.
  - **Foto ligera por visita:** la trayectoria en euros enteros, día a día hasta 800 días y después el mínimo y el cierre de cada mes; los supuestos; y del plan, las cifras de los meses que vienen. Unos 13 KB, una por día y como mucho 8. La de hoy se rehace en cada pintado, así la de un día es lo último que se vio ese día.
  - **El puente** (para el punto más bajo de la ventana elegida):
    - **El paso del tiempo:** la trayectoria de entonces con la ventana de hoy.
    - **Datos nuevos:** el saldo de hoy frente al que la foto esperaba para hoy, medido con los supuestos de entonces.
    - **Supuestos:** recálculo con los supuestos de la foto, con el mismo `run` de las pruebas de estrés.
    - **Cambios del plan:** el resto, solo si el plan de los meses que vienen ha cambiado. Si no, va a «Otros», a la vista.
  - **Saldos calculados por calendario** (`balanceMode` «auto», como la demo): la barra se llama «Saldo de hoy (calculado)», porque ese saldo cambia con el plan y los supuestos y no es un dato nuevo.
- **Redondeo:** se redondea la diferencia real (dos cifras significativas), no la resta de dos cifras redondeadas. Si no, un mínimo que se acerca y pasa de la centena a la decena (5.600 → 5.620) parecía un cambio de +20 €; lo vio la primera prueba en navegador. Lo que deja el redondeo va a la última barra, cuya nota ya lo dice.
- **Dónde se guarda:** `prevision-v2-fotos`, en este dispositivo («tu última visita»), fuera de la copia y con su motivo en `tests/arq6-copia-completa.test.cjs`. Subirlas haría que cada visita escribiera en la nube.
- **Hallazgos de la prueba en navegador, corregidos:**
  - el +20 € falso por redondeo;
  - los supuestos que se colaban en «datos nuevos»;
  - la hoja de 1.120 px dentro de una tarjeta de 320, por la regla general `table { min-width: 1120px }`; la página no se desbordaba porque la tarjeta la recortaba, y ahora una e2e lo comprueba también con DejaVu;
  - y, aparte (PROJECT_STATE 425), el fallo de la inflación.
- **Desviaciones de la propuesta (§9):**
  - **las fotos se toman en cada visita**, no «cada semana, al importar y al firmar un cierre»: es lo que pide «desde tu última visita»;
  - **la causa «Cambios del plan» se mide como resto**, no por separado: medirla exigiría guardar la entrada entera del plan en cada foto;
  - **el puente del 31/12 de WP-43 no se ha movido** todavía (PR-2). Mover o retirar una tarjeta en uso se consulta antes.
- **Pruebas:**
  - `tests/fx40-que-ha-cambiado.test.cjs` (9): la foto; una por día; sin cambios todo es 0; datos nuevos; el paso del tiempo; supuestos y plan; supuestos que mueven el saldo de hoy y saldos calculados; lo que no se puede comparar; motor puro y cableado.
  - e2e «FX-40 · qué ha cambiado desde tu última visita» a 390 (`@safari`) y 1440 px: primera visita sin línea, otra igual, otra con la inflación cambiada y su hoja; cuadra; cabe con DejaVu; una foto por día.
  - axe claro y oscuro con la hoja abierta.
- **Versiones:** `canonical-forecast-changes.js` (nuevo; ARQ-3, 121), `views/prevision-v2.js`, `tema-v2.css` y `novedades.js` a `20261109fx40a`; service worker y sitio publicado. Novedades, una línea.
- **Validación:**
  - `npm run verify` en verde: 6.484 pruebas unitarias, lint, typecheck, accesibilidad, rendimiento (previsión y escenarios en 143,2 ms), build, privacidad y humo.
  - En Chromium local: e2e y axe de FX-40, C2, FX-20/21, XPR, FX-31 e inflación, 34 de 34.

## Cierre de sesión — 8 de noviembre de 2026 (425): la inflación anual distinta de 0 ya no corta el recálculo

- **El fallo (ya estaba en `main`):** con cualquier inflación anual distinta de 0 en Ajustes (o subida anual de ingresos), `render()` lanzaba `La auditoría diaria no supera sus invariantes en active: monthly-parity…` y la app dejaba de recalcular. Lo destapó FX-40 al probar un cambio de supuestos.
- **Causa:** el motor mensual da importes con fracciones de céntimo. `canonical-daily-input.js` redondeaba cada concepto al céntimo por su lado, y el desfase de los cierres se acumulaba mes a mes. A los dos o tres años pasaba de la tolerancia de 0,02 € de la paridad diaria-mensual: −0,03 € en 2028-11 con la demo y un 1 %, y 98 meses con incidencia.
- **Arreglo (`build`):** el resto del redondeo se lleva mes a mes.
  - El gasto de los conceptos suma justo el `outflowsBeforeSaving` redondeado (la diferencia va al concepto mayor).
  - El traspaso al ahorro deja el ahorro en su cierre redondeado.
  - Lo que aún separe la cuenta corriente de su cierre va al ingreso (hasta 1 céntimo) y el resto al gasto mayor.
  - **Solo absorbe céntimos** (como mucho 0,05 €): una fila que no cuadra de verdad no se toca y la auditoría la sigue marcando.
  - **La tolerancia no se toca:** la regla es no relajar pruebas ni umbrales.
- **Pruebas:**
  - `tests/inflacion-paridad-diaria.test.cjs` (6): un plan inventado a 10 años con inflación 0, 1 y 3,5 %, con subida de ingresos y con reserva operativa, más la fila que no cuadra de verdad. Antes de arreglarlo fallaban 4.
  - e2e «la inflación anual de Ajustes recalcula la Previsión sin cortar la app»: escribe 1 y 3,5 en el campo y comprueba que la auditoría cuadra y que el plan acaba con menos liquidez.
- **Pendiente, aparte:** que una incidencia de la auditoría no deje la app sin pintar (hoy `assertCanonicalDailySnapshot` lanza dentro de `render`). Con el arreglo no salta, pero el mecanismo sigue siendo frágil.
- **Versiones:** `canonical-daily-input.js` a `20261109infl1`. Novedades, una línea.
- **Validación:** `npm run verify` en verde con solo este arreglo (sin FX-40, que sigue en curso): 6.475 pruebas unitarias, lint, typecheck, accesibilidad, rendimiento (previsión y escenarios en 142,7 ms), build, privacidad y humo. En Chromium local, la e2e nueva y las de C2, dos pruebas, FX-31 y Hoy con su axe, 16 de 16.

## Cierre de sesión — 8 de noviembre de 2026 (424): dos pruebas de estrés a la vez (FX-20)

- **Qué:** bajo las opciones de la prueba elegida, «Sumar otra prueba» (Ninguna y las otras dos) junta dos pruebas sobre la misma trayectoria: una línea, una frase, una tabla y un «Guardar como escenario» con las decisiones de las dos.
  - **Motor:** `evaluateCombined(parts, …)` en `canonical-stress-scenarios.js`, puro. Aplica las dos sobre la misma entrada, una detrás de otra, y recalcula una sola vez. El imprevisto va siempre el último y cae el peor día de la trayectoria que ya lleva la otra prueba (el peor día de la combinación, no el del plan). Si una no se puede aplicar, no hay combinación y se dice cuál (`failed`, `missing`). `evaluate` y la combinación comparten `applyPart`. `toDecisions` de una combinación concatena las de cada parte.
  - **Vista:** `previsionV2Segunda`, `previsionV2PruebaDoble` (con su caché) y `previsionV2Partes`. Frase, cabecera, línea, nota y nombre del escenario se componen de las partes («Un sueldo menos + Imprevisto 3.000 €»; «Sin «X» durante 3 meses y con un imprevisto…»). Elegir como primera la que era segunda la quita; «Solo el plan» quita las dos.
  - **Por separado y juntas:** una nota dice cuánto baja el punto más bajo cada una sola y las dos juntas, con las cifras de la tabla, y si juntas quitan más que la suma.
- **Desviación de la propuesta (§7, FX-20):** decía «hasta 2 a la vez + el plan», dos líneas en el gráfico. Se ha hecho la combinación (las dos a la vez sobre la misma trayectoria). Responde a lo que preocupa —que coincidan—, y dos líneas sueltas ya se comparan eligiendo una y otra.
- **De paso:** el colchón negativo se escribía con guion («-0,1») en vez de «−».
- **Pruebas:**
  - `tests/fx20-dos-pruebas.test.cjs` (5): sueldo y Euribor juntos son aplicar uno y luego el otro con un solo recálculo; el imprevisto el último y en el peor día de la combinación; el orden de elección no cambia nada; una que falla o dos iguales; las decisiones de las dos; el cableado.
  - e2e «FX-20 · dos pruebas a la vez» a 390 (`@safari`) y 1440 px, con la tabla en DejaVu Sans, y la combinación que no se puede aplicar.
  - axe claro y oscuro de C2 con la segunda prueba.
- **Versiones:** `canonical-stress-scenarios.js`, `views/prevision-v2.js` y `novedades.js` a `20261109fx20d`. Novedades, una línea.
- **Validación:**
  - `npm run verify` en verde: 6.469 pruebas unitarias, lint, typecheck, accesibilidad, rendimiento (previsión y escenarios en 174,7 ms), build, privacidad y humo.
  - En Chromium local: e2e y axe de C2, FX-20/21, XPR-06/07/08 y E-11b, 26 de 26; las 3 de «dos pruebas» con DejaVu, en verde.

## Cierre de sesión — 7 de noviembre de 2026 (423): el colchón en meses en la tabla de impacto (FX-20)

- **Qué:** cada prueba de estrés de Plan › Previsión trae la fila «Colchón en el punto más bajo (meses)»: plan, prueba y diferencia, con una décima. La nota de la tabla dice con qué gasto se mide.
- **Fórmula, una sola:** liquidez ÷ gasto corriente medio de los 12 primeros meses del plan (`escenarioMotorAverageCoreSpend`), la de «Colchón más justo» (Análisis y la tira de cabecera) y la de Escenarios. Va al contrato de cifras: `cushionMonths(liquidity, monthlySpend)` en `canonical-forecast-contract.js`. La definición de `colchon-meses` se corrige: decía «las salidas de un mes» y la app siempre ha usado el gasto corriente medio.
- **El mismo gasto en los dos lados:** así la diferencia son meses de gasto normal que se pierden, y un imprevisto no infla el gasto de un mes.
- **El objetivo de Ajustes** («Colchón objetivo (meses)»): la frase lo dice solo si la prueba lo rompe y el plan no.
- **Desviación de la propuesta (§7, FX-20):** el colchón se mide en el punto más bajo, no a fin de año. Es el momento que decide si se aguanta; a fin de año sería la fila «A 31 de diciembre» dividida por una constante. «Colchón más justo» de la cabecera mide fines de mes, así que puede dar más.
- **Unidad en la etiqueta:** «−0,7 meses» no cabía en la columna a 390 px.
- **Pruebas:** `tests/fx20-colchon-meses.test.cjs` (3); la e2e «Comparar con» comprueba la fila (1,3 · 0,6 · −0,7 con la demo), la nota y la frase con un objetivo de 1 mes, y sus índices de fila suben uno.
- **Versiones:** `canonical-forecast-contract.js`, `views/prevision-v2.js` y `novedades.js` a `20261109fx20c`. Novedades, una línea.
- **Validación:**
  - `npm run verify` en verde: 6.464 pruebas unitarias, lint, typecheck, accesibilidad, rendimiento (previsión y escenarios en 186,0 ms), build, privacidad y humo.
  - En Chromium local: e2e y axe de C2, FX-21, XPR-06/07/08, FX-31 y E-11b, 27 de 27.

## Cierre de sesión — 7 de noviembre de 2026 (422): el límite de diez escenarios vivos, también en Deuda › Comparar y en el aviso del simulador

- **Qué:** «Guardar como escenario» de Deuda › Comparar guardaba un undécimo escenario vivo, saltándose E-11b. Ahora abre el mismo diálogo que Escenarios («Ir a archivar» lleva a Guardados), lo anuncia y no guarda nada. La comprobación va antes de sobrescribir el borrador del simulador.
- **Lo mismo en «guardar con aviso»** del simulador (`handleEscenarioMotorSaveAviso`), que tampoco lo comprobaba. Es la misma regla y dos líneas; no cambia nada más.
- **Pruebas:** `tests/e11b-limite-diez-escenarios.test.cjs` (3), una de ellas recorre cada `saved.unshift(` de las pantallas y exige su comprobación; e2e «E-11b · Deuda › Comparar no guarda un undécimo escenario y lleva a archivar».
- **Versiones:** `views/deuda.js` y `views/escenarios.js` a `20261109lim10` (en el mapa de carga diferida de `app.js`). Novedades, una línea.
- **Se publica el 9/11** con el resto de la rama.

## Cierre de sesión — 7 de noviembre de 2026 (421): «Guardar como escenario» desde la prueba de estrés (FX-21)

- **Qué:** bajo la tabla de impacto de cada prueba de Plan › Previsión, «Guardar como escenario» la deja en Escenarios › Guardados como «guardado», sin aplicar nada. Desde allí, «Cargar en simulador».
  - **Motor:** `toDecisions(result, baseInput)` en `canonical-stress-scenarios.js`, puro. Traduce la prueba a los tipos de fábrica con el mes fijado (planificación «manual»):
    - un sueldo menos → `cambio_ingreso`, un tramo por importe (la paga extra va aparte);
    - el Euribor → `cambio_gasto` del bloque «Cuota de la hipoteca»;
    - el imprevisto → `imprevisto`.
  - **Vista:** `previsionV2GuardarHtml` y `previsionV2GuardarEscenario` en `views/prevision-v2.js`. Mismo almacén que Deuda › Comparar (`escenario-motor-saved`), con `origen: "prevision-prueba"` y una `firma` para no guardar dos veces la misma prueba. Valida con `FinanceCanonicalScenarioSchema` y respeta los diez vivos de E-11b.
  - **Lo que no pasa:** el día; Escenarios es mensual y la nota lo dice. Con inflación anual distinta de 0, el imprevisto de la prueba se infla un poco con el gasto (va en `coreSpend`) y en Escenarios no (va en `projectOutflow`); con los datos de la demo, el escenario quita exactamente los 3.000 €.
- **Pruebas:**
  - `tests/fx21-guardar-como-escenario.test.cjs` (4): las tres traducciones, el esquema y la paridad mes a mes con `canonical-engine.js` y `canonical-scenario-engine.js` reales; el cableado.
  - e2e «FX-21 · guardar la prueba de estrés como escenario» a 390 (`@safari`) y 1440 px (guardar, no repetir, otro importe sí, la tarjeta en Guardados y el simulador) y el límite de diez con un sueldo menos.
  - axe claro y oscuro de C2 con el botón, el aviso y el estado «guardada».
- **Se publica el 9/11 con el punto de Hoy:** misma rama, mismo PR.
- **Versiones:** `views/prevision-v2.js`, `tema-v2.css`, `canonical-stress-scenarios.js` y `novedades.js` a `20261109fx21c`. Novedades, una línea.
- **Hallazgo:** «Guardar como escenario» de Deuda › Comparar no respetaba el límite de diez escenarios vivos; corregido en la 422.
- **Validación:**
  - `npm run verify` en verde: 6.458 pruebas unitarias, lint, typecheck, accesibilidad, rendimiento, build, privacidad y humo.
  - En Chromium local: las 3 e2e nuevas y los 2 axe de C2, en verde.

## Cierre de sesión — 7 de noviembre de 2026 (420): el importe del imprevisto se elige (FX-21)

- **Qué:** en «Comparar con» › Imprevisto, el importe se elige con el mismo patrón de opciones que «Durante» y «Cuánto sube»: 1.000, 3.000 o 6.000 €. Por defecto, los 3.000 € de D-N3.
  - **Motor:** `IMPREVISTO_IMPORTES` y `params.amount` en `evaluate()` de `canonical-stress-scenarios.js`.
  - **Etiquetas:** la píldora, la línea del gráfico y la cabecera de la tabla dicen el importe elegido. Con 3.000 € es la etiqueta de siempre.
- **Pruebas:**
  - `fx21-pruebas-estres` con 6.000 €: la diferencia en el punto más bajo es −6.000 €;
  - la e2e «Comparar con» elige 6.000 €, comprueba la frase, la tabla y la píldora, y vuelve a 3.000 €.
- **Se publica el 9/11, con el punto de Hoy:** van en la misma rama y no se puede publicar uno sin el otro.
- **Versiones:** `canonical-stress-scenarios.js` a `20261109fx21b`; las de `views/prevision-v2.js` y `novedades.js` van con las del punto de Hoy (`20261109fx31h`).
- **Validación:**
  - `npm run verify` en verde: 6.454 pruebas unitarias; lint; typecheck; accesibilidad estructural; rendimiento, con previsión y escenarios en 171,7 ms; build, privacidad y humo.
  - En Chromium local: e2e y axe de C2, XPR-07/08 y el punto de Hoy, 21 de 21.

## Cierre de sesión — 7 de noviembre de 2026 (419): el punto de confianza en Hoy (FX-31), para publicar el lunes 9/11

- **Decisión del hogar:** «primero el punto de confianza en Hoy y sigue». Es el cambio de Hoy de la semana del 9/11; el de la semana del 2/11 fue D-N4. **Se fusiona el lunes 9/11, no antes.**
- **Hoy** (`views/hoy-v2.js`, `hoyV2ConfianzaHtml`):
  - **Qué:** junto a «Fin de mes», un botón con la confianza de la previsión, sin texto extra.
  - **Cómo se lee:** forma y color (○ baja, ◐ media, ● alta), `aria-label` «Confianza de la previsión: baja. Ver por qué» y el mismo texto al pasar el ratón; zona de toque de 28 px.
  - **El cálculo** es `previsionV2Confianza()` de la Previsión: la misma insignia, sin otro cálculo.
- **Ir a Previsión:** `previsionV2AbrirConfianza()` (`views/prevision-v2.js`) abre Plan › Previsión con la hoja abierta y el foco en la insignia.
- **Sin cambios en lo de D-N4:** la etiqueta, la cifra y el margen siguen igual. La etiqueta y el punto van en una cabecera flexible, para que el punto no flote entre las dos cifras en móvil.
- **Pruebas:**
  - nueva e2e «FX-31 · el punto de confianza en Hoy», a 390 (`@safari`) y 1440 px;
  - las de Hoy de siempre (D-N4, FX-01) y su axe siguen en verde.
- **Novedades:** una línea con fecha del 9/11. **Versiones** a `20261109fx31h`: `views/hoy-v2.js`, `views/prevision-v2.js`, `tema-v2.css` y `novedades.js`.
- **Validación:**
  - `npm run verify` en verde: 6.454 pruebas unitarias; lint; typecheck; accesibilidad estructural; rendimiento, con previsión y escenarios en 192,3 ms; build, privacidad y humo.
  - En Chromium local: e2e y axe de Hoy, D-N4, FX-01 y el punto, 22 de 22.

## Cierre de sesión — 7 de noviembre de 2026 (418): XPR-08 «De verdad libre» con D-N9 (b)

- **Decisión del hogar:** «D-N9 opción b y sigue».
- **Motor:** `provisions({ items, today, horizonEnd })` en `canonical-large-payments.js` (puro), sobre los pagos del mapa de WP-49.
  - **Dentro del horizonte:** solo lo que no está en el plan. Un seguro sin `alsoInPlan` cuenta entero; de un cargo periódico, su `planShort`. Lo del plan ya lo descuenta la trayectoria.
  - **Después del horizonte:** la parte devengada, importe × (ciclo − meses que faltan) ÷ ciclo; el ciclo es `everyMonths` en los periódicos y 12 en los demás. Devuelve también el apartado mensual, importe ÷ ciclo.
  - **Fuera del cálculo:** los objetivos (tienen su ahorro declarado), Hacienda sin importe y lo ya pasado.
- **Vista** (`previsionV2LibreHtml`):
  - lo que no está en el plan se aplica a la trayectoria desde su día y se busca de nuevo el mínimo;
  - lo devengado se resta entero;
  - lo que se quita se redondea hacia arriba (`previsionV2HaciaArriba`), y lo libre es el margen dicho menos eso;
  - solo sale si hay algo que restar;
  - «Ver el mapa de pagos grandes» lleva a `#mapaPagosCard` con el foco en su título.
- **Sin botón «Apartar»:** la app no aparta dinero (A11-4). Una prueba exige que no lo haya.
- **Pruebas:**
  - nueva `tests/xpr08-de-verdad-libre.test.cjs` (5);
  - nueva e2e «XPR-08 · de verdad libre en la Previsión nueva» a 390 (`@safari`) y 1440 px, con dos seguros FICTICIOS: «De verdad libre: 3.400 €», 700 € ya son de lo que viene, unos 50 € al mes;
  - el axe de C2 también con la línea.
- **Novedades:** una línea. **Versiones** a `20261107xpr08a`: `canonical-large-payments.js`, `views/prevision-v2.js`, `tema-v2.css` y `novedades.js`.
- **Validación:**
  - `npm run verify` en verde: 6.454 pruebas unitarias; lint; typecheck; accesibilidad estructural; rendimiento, con previsión y escenarios en 251,0 ms (dentro del presupuesto; en la ejecución anterior, 187 ms, sin cambios en esos motores); build, privacidad y humo.
  - En Chromium local: e2e de XPR-08 y C2 y axe de C2, 10 de 10.

## Cierre de sesión — 7 de noviembre de 2026 (417): XPR-07 dentro de la Previsión nueva; XPR-08 pasa a decisión (D-N9)

- **Petición del hogar:** «… y sigue», tras unificar la insignia. Lo siguiente de C2 era integrar XPR-07 y XPR-08.
- **XPR-07 en Plan › Previsión** (`views/prevision-v2.js`, `previsionV2ArregloHtml`): la tarjeta «Para no bajar del suelo el …» de `descubierto-ui.js`, debajo de la tarjeta de la previsión.
  - **Datos:** usa la trayectoria del motor diario, la que pinta el gráfico, y el mismo suelo.
  - **Cuándo sale:** solo con un descubierto previsto en 30 días y con su interruptor de Funciones en prueba encendido. Sigue en prueba hasta su revisión del 12/11, porque graduarla es decisión del hogar.
  - **Texto según la pantalla:** `descubiertoHtml` acepta `capasDonde` y `origen`, para decir «Herramientas › Previsión» y «la trayectoria del gráfico de arriba». Por defecto, el texto de siempre.
  - **Cifras:** a menos de 30 días el contrato redondea a la decena, así que la tarjeta y el titular dicen lo mismo («faltan 1.380 €» y «1.380 € por debajo del suelo»).
- **XPR-08 no se construye:** pasa a la decisión **D-N9**, con la opción (b) recomendada. La Previsión nueva ya descuenta, en su punto más bajo, lo que el plan pone dentro del horizonte; otra cifra de «libre» contaría dos veces el IBI o confundiría.
- **Pruebas:**
  - nueva e2e «XPR-07 · el arreglo más barato dentro de la Previsión nueva», a 390 (`@safari`) y 1440 px y con el interruptor apagado;
  - nuevo axe de la tarjeta en claro y oscuro;
  - las de XPR-07 en Herramientas › Previsión, sin cambios.
- **Novedades:** una línea. **Versiones** a `20261107xpr07c2`: `views/prevision-v2.js`, `descubierto-ui.js`, `tema-v2.css` y `novedades.js`.
- **Validación:**
  - `npm run verify` en verde: 6.449 pruebas unitarias; lint; typecheck; accesibilidad estructural; rendimiento, con previsión y escenarios en 187,0 ms; build, privacidad y humo.
  - En Chromium local: e2e y axe de XPR-07, 7 de 7.

## Cierre de sesión — 7 de noviembre de 2026 (416): una sola insignia de confianza (P3 unificada con FX-31)

- **Petición del hogar:** «unifica la etiqueta de fiabilidad con la insignia y sigue».
- **Antes:** Herramientas › Previsión enseñaba «Fiabilidad de la previsión: media/baja» (P3). Medía solo el error del neto mensual en los meses conciliados (`pvc17PredictiveHealthIndex`) y podía decir «media» con la insignia de Plan › Previsión en «baja».
- **Ahora:**
  - `renderPrevisionReliabilityBadge()` (`app.js`) pinta la misma insignia con su hoja, mediante `previsionV2InsigniaHerramientas()` de `views/prevision-v2.js`, con los dos temas. Su contenedor pasa de `<p>` a `<div>`, porque la hoja lleva un h3 y una lista.
  - **La insignia y la hoja reciben el id de la hoja,** así que caben las dos en la misma página sin repetir ids. El botón abre y cierra la que controla (`aria-controls`).
  - **Lo que medía P3 entra en la señal «Acierto»** (`canonical-forecast-confidence.js`, `monthly`):
    - con 6 meses conciliados o más, mientras la caja a fin de mes no tenga 3 cierres comparables, la señal queda «a medias» y dice su error medio;
    - con menos, se cuenta y no sube;
    - con 3 cierres o más manda la caja a fin de mes.
- **Pruebas:**
  - `fx31-insignia-confianza` de 6 a 7;
  - nueva e2e «FX-31 · una sola insignia de confianza», con los dos temas, que comprueba el mismo nivel en las dos pantallas.
- **Versiones** a `20261107fx31b`: `app.js` (con las pruebas que la fijan), `views/prevision-v2.js` y `canonical-forecast-confidence.js`.
- **Validación:**
  - `npm run verify` en verde: 6.449 pruebas unitarias; lint; typecheck; accesibilidad estructural; rendimiento, con previsión y escenarios en 180,4 ms; build, privacidad y humo.
  - En Chromium local: e2e de Previsión, panel, insignia y calidad, 24 de 24; axe de revisión y Previsión, 20 de 20.

## Cierre de sesión — 7 de noviembre de 2026 (415): panel del día (FX-10 PR-2) e insignia de confianza (FX-31) en Plan › Previsión

- **Petición del hogar:** «sigue con el panel del día y la insignia de confianza».
- **Panel del día** (`views/prevision-v2.js`, de `PrevisionDesktop.png`):
  - **Dónde:** dentro de la tarjeta de Previsión. Desde 1180 px va a la derecha del titular y el gráfico; en móvil, debajo del gráfico y antes de «Comparar con».
  - **Qué dice:** de entrada, el punto más bajo, con:
    - el saldo y el margen sobre el suelo;
    - la cuenta corriente y el ahorro, marcando si la cuenta queda bajo su reserva o en descubierto;
    - lo que mueve el día, con su certeza y «¿sabes el día?» en lo estimado;
    - con una prueba de estrés, el saldo de ese día con la prueba.

    En 12 m y más, lo que entra y sale desde el punto anterior.
  - **Interacción:** sigue el evento `ck-select` del kit de gráficos. El ratón solo lo mueve si el día no está fijado; un clic, un toque o ← → lo fijan, y «Volver al punto más bajo» lo suelta.
  - **El gasto variable** («Gasto variable estimado») dice «sin día fijo» y no pide día de cargo.
  - **Sin titulares nuevos (XGO-01):** la fecha del panel no es un encabezado. Plan › Previsión sigue en 4.
- **Lectura bajo el gráfico:** solo día, saldo y margen, redondeados como el resto. Antes decía 5.620 € al lado de los 5.600 € del titular, y repetía lo que ahora dice el panel.
- **Insignia de confianza** (nuevo `canonical-forecast-confidence.js`, puro):
  - **Tres señales que ya existían:**
    - % del gasto de 90 días con día confirmado (WP-10; 70 % bien, 30 % a medias);
    - saldos (WP-26: por calendario o sin fecha, flojo; por edad, el resto);
    - acierto (WP-12: 0 cierres comparables flojo, menos de 3 a medias, 3 o más bien salvo un error de más del 10 %).
  - **Nivel:** «alta» solo con las tres bien; «baja» con dos o más flojas.
  - **La hoja** dice por qué y propone la tarea que más la sube: la primera de la cola de WP-45 (euros por minuto) que mejora una señal floja. Se añaden dos tareas de Previsión: decir el día de cargo de las 5 partidas grandes sin día, y firmar los cierres.
  - **Con la demo:** confianza baja (las tres señales flojas). La tarea es decir el día de cargo de 5 partidas, unos 2,5 min (supuesto, sin medir) para 2.980 €.
- **Registro del motor:** `index.html` (antes de la vista), `service-worker.js`, `tools/build-public-site.mjs`; ARQ-3 de 119 a 120.
- **Pruebas:**
  - nueva `tests/fx31-insignia-confianza.test.cjs` (6);
  - nueva e2e «Rediseño C2 · panel del día e insignia de confianza» a 390 (`@safari`) y 1440 px;
  - el axe de C2, en claro y oscuro, revisa también el panel y la hoja abierta.
- **Novedades:** una línea. **Versiones:** `views/prevision-v2.js`, `tema-v2.css` y `novedades.js` a `20261107fx31a`.
- **Lo que queda:** el punto de confianza en Hoy (su hueco semanal); el rango probable en el panel (tras FX-03); XPR-07/08 dentro de C2.
  - **Por unificar:** la etiqueta P3 «Fiabilidad de la previsión» de Herramientas › Previsión mide otra cosa (error mensual histórico) y puede decir «media» con la insignia en «baja».
- **Validación:**
  - `npm run verify` en verde: 6.448 pruebas unitarias; lint; typecheck; accesibilidad estructural; rendimiento, con previsión y escenarios en 182,2 ms; build, privacidad y humo.
  - En Chromium local:
    - e2e de Previsión, FX-01, FX-23, C2, banda y XPR-06: 26 de 26;
    - XGO-01: 1 de 1;
    - axe de C2: 2 de 2.
  - Sin desbordes a 390 px, también con DejaVu Sans, la tipografía del CI. Safari, en el CI.

## Cierre de sesión — 6 de noviembre de 2026 (414): D-N8 decidida y hecha, el traspaso al ahorro deja la reserva en la cuenta corriente

- **Decisión del hogar:** «D-N8 sí, y sigue».
- **Motor (`canonical-engine.js`):** `policy.operatingReserve` (0 si no hay dato o es negativa). Con el ajuste automático encendido, el traspaso de fin de mes deja en la cuenta corriente `outflowsBeforeSaving + operatingReserve`. Con el ajuste apagado, el traspaso lo fija el hogar y la reserva no lo toca.
- **Los otros cálculos del mismo traspaso, a la vez:**
  - en `app.js`: `simulateHistoricalReference()` (la referencia de paridad), `projectedAccountBalancesForStartIndex()` (saldos proyectados hasta hoy), `canonicalEngineInput()` (pasa la reserva al motor) y `assumptionRegistryInput()`;
  - `canonical-e13-scenarios.js` (`simulate` y `weightedForecastWithUncertainEvents`), que lee la reserva del registro de supuestos.
- **Registro central de supuestos:** nuevo «Reserva operativa en la cuenta corriente» (EUR). Pasa de 13 a 14; `a15-1` y `canonical-forecast` se actualizan a 14, sin relajar nada.
- **Lo que no cambia:** la liquidez total, mes a mes, y el plan de quien no tiene reserva puesta. Las 6.436 pruebas anteriores pasan sin tocarse, salvo los dos recuentos del registro y los sellos de versión.
- **Con la demo:**
  - reserva de 1.000 €: lo más bajo de la cuenta es justo 1.000 € (antes 0 € el 8 dic) y el traspaso de noviembre baja de 620 a 270 €;
  - reserva de 4.000 €: no cabe ni sin traspasar, y Previsión avisa: «habría que pasar unos 180 € del ahorro».
- **Ajustes:** la nota de la reserva dice que el plan la deja en la cuenta corriente al traspasar al ahorro.
- **Pruebas:**
  - nueva `tests/dn8-reserva-en-cuenta.test.cjs` (6): sin reserva igual que antes; con reserva; reserva que no cabe; ajuste apagado; registro; E13; cableado de `app.js` y firma de la caché;
  - la e2e de C2 comprueba, con 1.000 €, que no hay aviso, que lo más bajo es ≥ 1.000 € y que hay paridad entre el motor y la referencia histórica (`compareRows`); con 4.000 €, el aviso.
- **Novedades:** una línea. **Versiones** a `20261106dn8a`: `app.js`, `canonical-engine.js`, `canonical-forecast.js`, `canonical-e13-scenarios.js` y `novedades.js`, con las pruebas que fijan la de `app.js`.
- **Validación:**
  - `npm run verify` en verde: 6.442 pruebas unitarias; lint; typecheck; accesibilidad estructural; rendimiento, con previsión y escenarios en 179,6 ms; build, privacidad y humo.
  - En Chromium local: e2e de C2 y FX-23, 8 de 8. Safari, en el CI.
- **CI en rojo y corregido:** la e2e de C2 a 390 px falló en el CI («la tabla cabe en la tarjeta»: 328 px en 320).
  - **Causa:** no era D-N8. Los encabezados de la tabla de impacto iban en mayúsculas, y en Linux el sistema usa DejaVu Sans, más ancha que Inter (la de esta máquina): «DIFERENCIA» no cabía. Reproducido en local forzando DejaVu.
  - **Arreglo:** encabezados sin mayúsculas y, como red, una palabra que no quepa parte antes que sacar la tabla de la tarjeta (`tema-v2.css` a `20261106dn8a`).
  - **La e2e** comprueba ahora también con DejaVu Sans forzada, así que el fallo se ve también en local.
  - `npm run verify` otra vez en verde (6.442); e2e C2 y FX-23 más axe de C2, 7 de 7 en Chromium.

## Cierre de sesión — 6 de noviembre de 2026 (413): el suelo, también en la cuenta corriente; D-N8 propuesta

- **Decisión del hogar:** «sí, suelo también en la cuenta corriente, y sigue».
- **Definición:** el suelo de la cuenta corriente es la reserva operativa de Ajustes (`state.operatingReserve`), o 0 € si no está puesta (no quedar en descubierto).
  - Descartado el colchón heredado `agentCaixaFloor()` (2.500 € por defecto): el motor no lo usa, y en la demo pondría 77 días en rojo con un plan sano.
- **Motor:** `checkingShortfall()` en `canonical-stress-scenarios.js` da, sobre la trayectoria diaria (que ya separa cuenta y ahorro):
  - el primer día bajo el suelo y el punto más bajo;
  - lo que falta y si el ahorro de ese día alcanza;
  - si lo hay y basta, el traspaso al ahorro de antes que habría que hacer más pequeño.
  - `compare()` lo devuelve para el plan y para la prueba.
- **C2:**
  - aviso en el titular si el propio plan deja la cuenta bajo su suelo;
  - en cada prueba, la fila «Cuenta corriente, lo más bajo» y una frase cuando la prueba la deja por debajo y el plan no (o la hunde más);
  - importes a pasar redondeados hacia arriba; negativos con «−».
  - Con la demo, sin el sueldo de A: «Pero la cuenta corriente se queda en descubierto el 8 dic (hasta −2.500 € el 8 ene 2027): habría que pasar unos 2.600 € del ahorro antes de ese día».
- **Hallazgo y D-N8:** `canonical-engine.js` traspasa al ahorro todo lo que pasa de un mes de gastos (`oneMonthFloor`) y no usa la reserva operativa. Con una reserva de 1.000 € y el plan recalculado, la cuenta sigue tocando 0 € el 8 dic. No se cambia el motor sin el hogar: cambia las cifras de traspaso.
- **Hoy, sin cambios esta semana** (ya hubo D-N4).
- **Pruebas:** `fx21-pruebas-estres` de 10 a 11. La e2e «Comparar con» añade la fila y la frase de la cuenta y el aviso del titular con una reserva de 1.000 €.
- **Novedades:** una línea. **Versiones** a `20261106cc1a`: motor, vista, `tema-v2.css` y `novedades.js`.
- **Validación:**
  - `npm run verify` en verde: 6.436 pruebas unitarias; lint; typecheck; accesibilidad estructural; rendimiento, con previsión y escenarios en 162,3 ms; build, privacidad y humo.
  - En Chromium local: e2e C2, FX-23, FX-01 y XGO-01, 9 de 9; axe de C2, 2 de 2. Safari, en el CI.

## Cierre de sesión — 6 de noviembre de 2026 (412): D-N3 decidida y construida; Euribor y sueldo por titular

- **Decisión del hogar:** «D-N3 sí, sueldo por titular y sigue».
- **La fila «Comparar con» queda en Solo el plan · Un sueldo menos · Euribor · Imprevisto 3.000 €.** «Gasto +10 %» sale de la fila y queda en la biblioteca del motor (`applyGastoMas`). Se pidieron tres pruebas, y yo mismo había dicho que esta era floja.
- **Un sueldo menos, por titular:**
  - `titulares()` toma los ingresos que llegan 3 de cada 4 de los próximos 12 meses, del mayor al menor. La app no guarda de quién es cada ingreso, así que cada partida hace de titular.
  - Opciones «De quién» y «Durante» 3 o 6 meses; empieza en el primer mes sin cobrar de ese titular.
  - Con la demo, sin A 3 meses se pierden 3.000 + 4.800 (diciembre) + 3.000 = 10.800 €, lo mismo que baja la caja a 5 feb.
- **Euribor +1 o +2 puntos en la próxima revisión:** WP-20 ya estaba construido (`canonical-rate-review.js`), así que no hacía falta esperar.
  - `euriborShocks()` calcula la cuota nueva con el Euribor tecleado + diferencial + los puntos, sobre el capital y el plazo proyectados a la revisión.
  - `applyEuribor()` suma la diferencia frente a la cuota que lleva el plan desde la revisión hasta el último plazo.
  - Sin hipoteca o sin datos dice qué falta y lleva a Deuda › Contratos. Si la revisión cae fuera del horizonte, lo dice en vez de enseñar «igual».
- **Tabla de impacto:**
  - nueva fila con el último día del horizonte (`compare().end`);
  - las diferencias son la resta de las cifras que se ven: antes 15.700 frente a 14.200 decía −1.600;
  - «igual» en vez de «+0 €»;
  - una nota con lo que se ha cambiado exactamente.
- **Hallazgo, no corregido:** sin el sueldo de A, la cuenta corriente prevista queda en −2.510 € en enero aunque la liquidez total siga sobre el suelo. Queda anotado en el backlog §0.
- **Pruebas:**
  - `tests/fx21-pruebas-estres.test.cjs`: de 8 a 10 pruebas, con el motor de revisión real para el Euribor.
  - e2e «Comparar con» rehecha a 390 (`@safari`) y 1440 px: titular B y 6 meses, el Euribor sin datos y con datos (almacenes reales de WP-20 y WP-13 y una hipoteca INVENTADA), y fuera de horizonte. Comprueba que en la fila del 31/12 la diferencia es la resta de lo que se ve.
- **Versiones** a `20261106dn3a`: `canonical-stress-scenarios.js`, `views/prevision-v2.js`, `tema-v2.css` y `novedades.js`.
- **Validación:**
  - `npm run verify` en verde: 6.435 pruebas unitarias; lint; typecheck; accesibilidad estructural con 1.675 IDs; rendimiento, con previsión y escenarios en 181,5 ms; build, privacidad y humo.
  - En Chromium local: e2e C2, FX-23, FX-01 y XGO-01, 8 de 8; axe de C2, 2 de 2. Safari, en el CI.

## Cierre de sesión — 6 de noviembre de 2026 (411): pruebas de estrés sobre la Previsión nueva (FX-20, FX-21 y FX-23, PR-1)

- **Petición del hogar:** «sigue con los escenarios y las pruebas de estrés».
- **Motor nuevo `canonical-stress-scenarios.js`:** puro, sin DOM ni estado. Cambia la entrada del plan, recalcula con el motor mensual, la entrada diaria y el diario de siempre, y compara. Pruebas:
  - **un sueldo menos:** quita el cobro más grande del primer mes sin cobrar durante 3 meses;
  - **imprevisto de 3.000 €:** cae el peor día del plan;
  - **gasto variable +10 %.**
  - La comparación da el punto más bajo de los dos, si el plan y la prueba bajan del suelo y cuándo, cuánto falta, el recorte mensual que lo evitaría y los dos saldos a 31/12.
  - El Euribor +1/+2 espera a los datos de Deuda › Contratos (WP-20). D-N3 sigue abierta para el hogar.
- **FX-20 en C2:** fila «Comparar con» bajo el gráfico, la línea discontinua de la prueba con su nombre, una frase determinista y una tabla de 3 indicadores. Es solo lectura: «no cambia el plan ni mueve dinero».
  - Con la demo, «un sueldo menos» no baja del suelo: 2.500 € el 8 ene 2027, 3.100 € por debajo del plan, y −7.800 € a 31/12.
  - Las tres pruebas tardan unos 200 ms. Sin cambios, la línea de la prueba es la del plan día a día (comprobado en la e2e).
- **Errores encontrados y corregidos antes de publicar:**
  - A 390 px la tabla medía 1.120 px por la regla genérica `table { min-width: 1120px }`, anulada en su ámbito como en las demás tablas de tarjeta.
  - La columna «Plan» de «¿Bajáis del suelo?» estaba fijada a «No»: ahora se calcula.
  - La frase redondeaba el nivel distinto que la tabla.
  - La cabecera vacía de la primera columna fallaba axe.
- **FX-23:** Escenarios › Comparar acepta un solo escenario guardado («Comparar con el plan»). El vacío remite a «Comparar con» de Previsión, y la entrada de Simular se explica sin jerga.
- **Pruebas nuevas:**
  - `tests/fx21-pruebas-estres.test.cjs` (8) y una más en `o3-o4` (FX-23, con un candidato), que sustituye a la que exigía dos;
  - e2e «Comparar con» a 390 (`@safari`) y 1440 px, y e2e FX-23;
  - axe claro/oscuro de C2 con una prueba elegida.
- **Novedades:** dos líneas.
- **Versiones:** `app.js` (solo el sello de `views/escenarios.js`) a `?v=20261106fx23a`; `tema-v2.css` y `novedades.js` a `fx20a`; `views/prevision-v2.js` a `fx20a`; motor nuevo a `fx21a`. Superficie canónica sin consumidor: 119.
- **Validación:** `npm run verify` en verde (6.433 pruebas unitarias; lint; typecheck; accesibilidad estructural con 1.675 IDs únicos; rendimiento, con previsión y escenarios en 175,4 ms; build, privacidad y humo). Además, en Chromium local: e2e C2, FX-23, FX-01 y XGO-01, 9 de 9, y axe de C2, 2 de 2. Safari solo en el CI.

## Cierre de sesión — 6 de noviembre de 2026 (410): R-N5 levantada; Plan › Previsión nueva (C2, FX-10 PR-1)

- **Petición del hogar:** «puedes saltarte esta restricción […] y sigue además con el resto de funcionalidades que puedas». R-N5 queda levantada; «un cambio de Hoy por semana» sigue en pie.
- **#593 (FX-11) fusionado.**
- **C2:** `views/prevision-v2.js` (nuevo) pinta Plan › Previsión con el tema nuevo, solo con datos ya calculados:
  - el punto más bajo del horizonte, del motor diario, con fecha, margen sobre el suelo de Hoy y saldo a 31/12, redondeado por el contrato;
  - el gráfico de FX-11 con el suelo, «hoy» y los cobros, recorrido por día (3 m), semana (12 m), quincena (24 m) o fin de mes (hasta 2036); el día más bajo siempre entra;
  - horizontes 3 · 12 · 24 m · Hasta 2036, la recomendación de D-N2, recordados en `localStorage`;
  - «Lo que viene en 90 días», con los cobros y pagos desde 300 € y su certeza, y el camino a Días de cargo;
  - la tabla de meses y su horizonte, plegados tras «Ver todo el detalle». El plan B, el puente y el mapa de pagos siguen a la vista: un primer intento los escondía y se corrigió, porque sería casi retirar funciones en uso.
- **XGO-01:** Plan › Previsión pasa de 5 a 4 titulares; base de 226 a 225.
- **Medidor y Funciones en prueba:** «prevision-v2». **Novedades,** una línea.
- **Versiones** a `?v=20261106c2a`: `app.js`, `tema-v2.css`, `novedades.js`, medidor y Funciones en prueba.
- **Validación:** ver abajo.

## Cierre de sesión — 6 de noviembre de 2026 (409): FX-11, el gráfico de previsión único (sin cambio visible)

- **Petición del hogar:** «¿seguimos?». Recomendación de Claude: hasta las revisiones del 12 al 18/11, solo piezas sin cambio visible. FX-03 cambia la cifra de Hoy y espera a la revisión de Hoy del 16/11.
- **FX-61:** al mirar el código, el kit de gráficos de WP-28 ya existía (`chart-kit.js`). Queda absorbida.
- **FX-11:** `ChartKit.forecastPlotHtml`:
  - Pinta lo real hasta hoy, el plan desde hoy, el rango, el suelo, la marca de hoy, la costura diario/mensual, los hitos y hasta dos escenarios discontinuos con su nombre.
  - El eje Y va con cifras limpias. Todas las etiquetas van en HTML superpuesto, nunca dentro del SVG.
  - Estilos en `chart-kit.css`, también con colores forzados.
  - Token nuevo `--e19-forecast` (`design-tokens.css`: el acento; `tema-v2.css`: `var(--blue)`).
  - Revisado en una página de prueba con los estilos reales, a 390 y 1440 px, en claro y oscuro. Se corrigió que la etiqueta «hoy» se montaba sobre el eje.
  - Ninguna pantalla lo usa todavía: lo estrena C2.
- **Versiones:** `chart-kit.js` y `chart-kit.css` a `?v=20261106fx11a`; `design-tokens.css` y `tema-v2.css`, también (con las pruebas que los fijan).
- **Validación:** `npm run verify` en verde (6.419 de 6.419; 6 pruebas nuevas en `tests/fx11-grafico-prevision.test.cjs`). e2e y Safari, en el CI.

## Cierre de sesión — 6 de noviembre de 2026 (408): D-N4, Hoy con el saldo arriba y el margen debajo; FX-01 cerrada

- **Decisión del hogar:** «D-N4 sí, saldo arriba y margen debajo». Se trata como corrección, según la recomendación de D-N4, así que no gasta el cambio de Hoy de la semana.
- **Hoy** (`views/hoy-v2.js`): «Fin de noviembre» enseña `endOfMonth.projected`, el saldo previsto (demo: 10.350 €), y debajo «8.850 € sobre el suelo» o «… por debajo del suelo», en rojo (`is-danger`). Antes enseñaba solo `endOfMonth.margin` con esa etiqueta.
- **FX-01 cerrada:** e2e «FX-01 · una sola cifra de previsión», a 390 px (`@safari`) y 1440 px. Comprueba:
  - el mismo saldo a fin de mes en Hoy, en la banda «según el plan» y en el motor diario;
  - el titular de Previsión sin una fecha pasada;
  - el mismo punto más bajo en el titular y en el resumen del periodo.
- **Novedades,** una línea. **Versiones:** `views/hoy-v2.js` y `novedades.js` a `?v=20261106dn4a`.
- **Validación:** `npm run verify` en verde (6.413 de 6.413). e2e de FX-01: 2 de 2. e2e de Hoy en Chromium: 15 de 15. Safari, en el CI.

## Cierre de sesión — 6 de noviembre de 2026 (407): panel con la oleada de noviembre, FX-03 y FX-51 revisadas, y el impacto de cada supuesto

- **Petición del hogar:** «Continúa».
- **Panel de seguimiento:**
  - Pestaña nueva «Noviembre · Oleada 1»: las 41 filas de §5.1 y §5.2, en la pista `noviembre` de `docs/plan/plan-definitivo.json`. Va fuera de la línea base y tiene una KPI propia.
  - Plantilla `docs/plan/panel-seguimiento.html`; prueba de sincronía en `tests/plan-seguimiento-sincronizado.test.cjs`.
  - Republicado en la misma URL. En su base: FX-02, FX-04, FX-16, FX-30 y FX-62 hechas; FX-01 en curso; H-35 y WP-23 esperando al hogar; una línea en el registro.
- **Al mirar el código se revisan dos filas:**
  - **FX-03:** el cierre de cada mes ya cuadra entre el motor diario y el mensual (invariante `monthly-parity`, que hace fallar la app si no se cumple). Lo que difiere es la forma dentro del mes: con la demo, el 8/11 el diario da 10.350 € y la banda 11.830 €, porque el diario carga el gasto variable estimado entero en su día. Pasa de 3 a 2 sesiones y, como cambia Hoy, va tras la revisión de Hoy del 16/11.
  - **FX-51:** el registro de supuestos ya existía (A7-2, PVC15). Pasa de 2 a 1,5 sesiones.
- **FX-51, primera entrega:**
  - `canonical-forecast-contract.js` gana `ASSUMPTION_SHOCKS`, `assumptionImpacts` (recalcula con el motor puro, ~1 ms por vez) y `roundDifference` (dos cifras significativas).
  - Ajustes › Supuestos dice, para la inflación, la subida de ingresos y los dos factores, cuánta liquidez quitan en su sentido desfavorable a fin del año que viene y al final del plan. Con la demo, un punto más de inflación: 320 € menos a fin de 2027 y 27.000 € menos a fin de 2036.
  - Corregido el «×0» de los factores en el registro (`assumptionRegistryInput`, `?? 1` como `canonicalEngineInput`).
- **Novedades,** una línea. **Versiones:** `app.js`, `novedades.js` y el contrato a `?v=20261106fx51a`.
- **`app.js`:** 32.340 → 32.366 líneas (techo 32.426).
- **Validación:** `npm run verify` en verde (6.413 de 6.413). e2e de Ajustes en Chromium: 10 de 10. Safari, en el CI.
- **Pendiente:** D-N4 y H-35 (hogar).

## Cierre de sesión — 6 de noviembre de 2026 (406): semana S0 del backlog de noviembre · Previsión con una sola cifra

- **Petición del hogar:** «D-N1 sí, empieza con la semana S0» (`BACKLOG_NOVIEMBRE_OLEADA_1.md` §4).
- **FX-02:** con la demo (reloj 5/11), Previsión decía «El punto delicado es nov 26 · Cae a 5.350 € el 01 nov». Era una fecha ya pasada: `previsionMetric` fija el mínimo en el día 1 (`minDateLabel: dateWithMonthLabel(monthDate, 1)`). Ahora el titular y el «Mínimo del periodo» toman el punto más bajo del motor diario, el mismo de Hoy, solo desde hoy: «El punto delicado es dic 26 · Lo más bajo llega el 8 dic: unos 5.600 €». Hasta 90 días lleva el día; después, el mes. Sin motor diario, el mensual dice «el peor orden del mes», sin día. «Hay otros 1 mes ajustado» pasa a «Hay otro mes ajustado».
- **FX-04:**
  - Redondeo según el horizonte (decena, centena, millar) en el titular y el mínimo del periodo.
  - Sensibilidad a la centena.
  - Banda de caja sin céntimos: la tabla, las lecturas, la leyenda y la hoja del día. La hoja sigue cuadrando con la tabla.
- **FX-30:**
  - P10/P50/P90 pasan a «peor caso razonable», «lo más probable» y «mejor caso razonable»; la banda, a «rango probable (8 de cada 10 casos)».
  - Las «trayectorias» pasan a «casos», y cómo se calcula va en la nota.
  - La sensibilidad no dice «207 %» ni «−5.350 €»: «aguanta aunque no llegue el ingreso previo a la nómina» y «aguanta aunque el gasto previo al cobro se duplique».
- **FX-16:** Previsión a 390 px (`styles.css`, los dos temas):
  - Las cifras de arriba y las del resumen, en dos columnas.
  - La tabla mensual, de 1.180 a 572 px, con primera columna de 84 px; antes solo se veía «Mes».
  - Las etiquetas del gráfico, una de cada tres, sin pisarse.
- **FX-62:** «Previsión» (vista al pintar; acción al elegir horizonte, mes o periodo) y «Escenarios» (vista; acción al añadir una decisión o guardar), en el medidor de utilidad.
- **FX-01, primera parte:** `canonical-forecast-contract.js` (nuevo; motor puro): las cifras de previsión declaradas una vez, el vocabulario, el redondeo y el punto más bajo. Registrado en `index.html`, el service worker y el sitio público; ARQ-3 de 117 a 118. Falta la prueba de coherencia entre todas las pantallas y la etiqueta de Hoy, que espera D-N4.
- **Novedades,** una línea. **Versiones:** `app.js` y `novedades.js` a `?v=20261106fx02a`, `styles.css` a `fx16a`, banda de caja a `fx30a`, medidor y `views/escenarios.js` a `fx62a`.
- **`app.js`:** 32.304 → 32.340 líneas (techo 32.426).
- **Validación:**
  - `npm run verify` en verde: 6.409 de 6.409 pruebas unitarias, lint, typecheck, a11y, rendimiento, sitio, privacidad y humo. Pruebas nuevas en `tests/fx01-contrato-prevision.test.cjs` (8), `p8-prevision` (+2) y `pv6-sensibilidad-prevision` (+1).
  - e2e de Previsión, banda, capas, XPR-06/07, medidor, WP-34/35/43/49 y «Ver como tabla» en Chromium: 41 de 41.
  - Safari, en el CI.
- **Pendiente:** D-N4 (hogar), H-35 (hogar, antes del 11/11), las filas `FX` en el panel de seguimiento.

## Cierre de sesión — 5 de noviembre de 2026 (405): WP-21 (paquete Renta), diseño

- **Petición del hogar:** «sigue con cosas que no dependan de mí». WP-21 era el único paquete del plan sin empezar, tiene fecha externa (31/3/2027) y se puede construir con datos de ejemplo.
- **`docs/WP21_DISENO.md`:**
  - qué es y qué no es (no es el modelo 100 ni una recomendación);
  - qué reutiliza: FC1 (FIFO), FC3 (compensación y arrastre), FC4 (doble imposición), XIN-02 (recompra) y la escala versionada;
  - qué falta: la compensación cruzada del 25 %, que FC3 dejó fuera a propósito, y el bloque de rendimientos;
  - los huecos de datos (titular por posición, dividendos, depositario y pérdidas pendientes por bloque);
  - cuatro PR (datos, motor, pantalla y exportación, y el local en un diseño aparte), las pruebas con cifras a mano y los riesgos.
- **Reglas contrastadas con fuentes el 5/11:**
  - escala del ahorro de 19 a 30 %;
  - compensación del art. 49 con el 25 % y el cupo compartido;
  - arrastre de 4 años;
  - umbral de 50.000 € por bloque del 720.

  Dos quedan marcadas para reconfirmar en la AEAT o el BOE en el PR-1: si el tramo del 30 % rige desde 2025 o desde 2026, y el cupo compartido del 25 %.
- **Hallazgo:** las posiciones de la cartera no guardan titular. Con tributación individual, el informe no puede repartir nada sin ese dato. Es el primer campo del PR-0.
- **Panel:** WP-21 pasa a «en curso».
- **Validación:** solo documentación. `npm run verify` en verde (`npm test` 6367/6367, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).

## Cierre de sesión — 5 de noviembre de 2026 (405b): octava auditoría y backlog de noviembre · Oleada 1

- **Petición del hogar:** análisis crítico de la app y propuesta de mejoras y nuevas funciones, con las mejores prácticas de UX y UI, para la **visibilidad de las previsiones, su estado y su impacto según escenarios**; conservar el backlog actual con su prioridad dentro del plan nuevo, que será «el backlog de noviembre oleada 1».
- **Método:** app construida en local y recorrida con la demo (reloj 5/11/2026) a 1440 × 900 y 390 × 844 (Hoy, Plan › Previsión con todo desplegado, Proyección, Escenarios › Simular, Guardados y Comparar), más lectura de los motores de previsión y escenarios y de `docs/rediseno/`.
- **Hallazgos principales (demo):**
  - Para «¿cuánto tendremos?» hay cuatro cifras de tres motores: Hoy 8.850 € (margen sobre el suelo, rotulado «Fin de noviembre»), Previsión 5.350 € «el 01 nov» (el motor mensual fija el mínimo siempre en el día 1, `minDateLabel: dateWithMonthLabel(monthDate, 1)` en `app.js`, así que el 5/11 anuncia una fecha pasada), la banda de caja 10.350 € el 30/11 y la cabecera 2,4 meses.
  - Lo mejor de la previsión (banda, tres capas, calidad, acierto) está plegado; el puente, el plan B y el mapa de pagos viven en otra pantalla. Lo primero que se ve son barras sin eje y la sensibilidad «aguanta caer un 207 %».
  - Siete motores o pantallas de escenarios y ninguno superpuesto a la previsión; comparar exige dos escenarios guardados.
  - En el móvil, cifras cortadas, columnas de la tabla ocultas y etiquetas del eje que se pisan en Previsión.
- **Hecho:**
  - `docs/PROPUESTA_OCTAVA_AUDITORIA_2026-11-05.md`: análisis crítico con evidencia (H1-H8), 10 principios de diseño y 38 propuestas `FX-nn` en 7 bloques (una sola verdad, Previsión C2 ampliada, escenarios superpuestos y pruebas de estrés, incertidumbre y confianza, qué ha cambiado y avisos, horizonte largo, navegación y medición), con esquema de escritorio y móvil, criterios de aceptación, riesgos y métricas.
  - `BACKLOG_NOVIEMBRE_OLEADA_1.md`, **nuevo backlog vivo**: calendario por semanas (S0 6-11/11 coherencia; S1 12-18/11 revisiones y cimientos sin cambio visible, respetando la recomendación del 4/11; S2 19-25/11 Previsión C2; S3 26/11-2/12 escenarios superpuestos; S4 1-4/12 cierre de noviembre y revisión de salida), núcleo P0 de 25 filas (≈ 33 sesiones), Oleada 2, P2 con disparador, P3/P4/archivo heredados, la tarea del hogar **H-35** (día de cargo de las 10 partidas más grandes, ≈ 15 min) y la tabla de dónde queda cada cosa abierta de `BACKLOG_DEFINITIVO.md`. **Nada del backlog anterior se pierde.** Adopta XPR-01…05 y 08…11, XUX-01/05/07, XNF-03, XIN-04/07 y XDO-02 (en parte) de la séptima auditoría; sube NIN-09 a P0 y NPV-06 y NDB-03 a P1; desaparca WP-28.
  - `BACKLOG_INDICE.md` (fila vigente nueva; `BACKLOG_DEFINITIVO.md` pasa a absorbido y referencia de reglas, recetas y panel), la skill `finanzas-casa-workflow` (Modo Inicio, paso 2), la cabecera y el §0 de `BACKLOG_DEFINITIVO.md` y `docs/rediseno/ESTADO.md` §8.
- **Pendiente del hogar:** D-N1…D-N7 (`BACKLOG_NOVIEMBRE_OLEADA_1.md` §7), H-35 antes del 11/11.
- **Pendiente de Claude:** añadir las filas `FX-nn` al panel de seguimiento como pestaña fuera de la línea base (§9 del backlog nuevo); no se hizo en esta sesión.
- **Sin cambios en la app.** Validación: `npm run verify` en verde (6.367 de 6.367 pruebas unitarias, lint, typecheck, a11y, rendimiento, sitio, privacidad y humo). Solo documentación: sin e2e de Playwright.

## Cierre de sesión — 5 de noviembre de 2026 (404): pulido de la revisión de Nielsen (T26, T28, T29 y T30)

- **Petición del hogar:** «sigue con más funcionalidades que puedas hacer o desbloquear sin mi intervención».
  - **Recomendación de Claude, que sigue en pie:** ninguna pantalla ni función grande antes de las revisiones del 12 al 18/11. Dentro de eso, lo primero es el pulido pendiente de la revisión del 4/11, que no necesita ninguna decisión.
- **T26** (`app.js`, tira de cifras): «Peor mes · nov 26 · 2,4m» pasa a «Colchón más justo · nov 26 · 2,4 meses». Ni la «m» sin explicar ni el mismo nombre que el «Peor mes del horizonte» en euros.
- **T28** (`views/hoy-v2.js`): la tarjeta se titula por lo que enseña. Con activos declarados, «Patrimonio» con el patrimonio neto primero; sin ellos, «Deuda». Antes, «Patrimonio» con la deuda viva como única cifra.
- **T29** (`tema-v2.css`): a 640 px o menos, las seis pestañas de Plan pasan a dos líneas. Antes se desplazaban en horizontal sin señal y escondían Presupuesto, Esta semana y Partidas.
- **T30:**
  - «+ Apuntar gasto» pasa a «+ Registrar gasto», el nombre de la ventana que abre (`views/hoy-v2.js`).
  - «Ir a Conciliar y cerrar» pasa a «Ir a Cierre» (`datos-ui.js`).
  - El «0» de Plan › Presupuesto lleva la etiqueta visible «Ajuste ± %» (`views/presupuesto-mes.js`, `styles.css`).
- **Con esto, T25-T30 quedan cerradas.** De la revisión del 15/10 siguen T22 («Dato real», consultada) y parte de T24, que se resuelve con Registrar en el diseño nuevo.
- **Versiones** a `?v=20261105pulido1`: `app.js`, `styles.css`, `tema-v2.css`, `views/hoy-v2.js`, `views/presupuesto-mes.js`, `datos-ui.js` y `novedades.js`, con las pruebas que las fijan. Novedades, una línea.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6367/6367, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke). Hizo falta una segunda pasada: una prueba fijaba el sello de `styles.css` escrito de otra forma.
  - `tests/nielsen-2026-11.test.cjs`: 9, cuatro nuevas.
  - e2e en local con Chromium: Hoy, Plan, Presupuesto, XGO-01, RD-WK e Intro, 41 de 42 a la primera. La que faltó acabó en «browserContext.close: Test ended», el cierre solo de Chromium de la trampa 16. Sola pasa, y «Hoy, cambio 1 y 2» repetidas tres veces pasan 15 de 15, con un «Navegador relanzado» del ayudante.

## Cierre de sesión — 5 de noviembre de 2026 (403): el fallo intermitente de WP-18 en Safari, cronometrado

- **Petición del hogar:** «sigue con el fallo intermitente de WP-18 en Safari».
- **Lo que dice el registro completo del CI de #586** (paso de Safari):
  - el primer intento acabó en **«Test timeout of 60000ms exceeded»** mientras esperaba `#valoracionDialog`;
  - la captura del momento del fallo enseña **la ventana ya abierta**, con su fila y el foco dentro;
  - el reintento pasó, así que quedó como «1 flaky».

  No falló la app: la prueba se quedó sin tiempo.
- **Lo que se descartó:**
  - **Cuatro recargas:** no hay cuatro. Ir de `#inversion-cartera` a `#ajustes` solo cambia el ancla, sin recargar. Hay dos cargas.
  - **Algo de #586:** no. En la primera ejecución del CI de #586, con el mismo código salvo el arreglo de Esc, WP-18 pasó a la primera en Safari.
  - **Una animación de la ventana:** no hay ninguna (`.action-review-dialog` no la tiene).
  - **La traza:** no existe. El CI solo la sube si el paso falla del todo; la ejecución no tiene artefactos.
- **Lo que se hizo** (mismo criterio que `pulsar-o-explicar.cjs` del 28/10: sin traza, cualquier arreglo sería a ciegas):
  - `tests/helpers/cronometro-pasos.cjs` apunta los tramos de la prueba (carga y siembra, recarga, encenderla y volver, tarjeta y detalle, repintar, pulsar «valorar»).
  - Un `afterEach` los escribe en el registro y como adjunto «tramos» si la prueba falla, también por tiempo.
  - Comprobado forzando un fallo en local (y deshecho): en Chromium la prueba tarda unos 8 s en total.
  - **No se sube ningún límite ni se añade ningún reintento.**
  - Trampa 17 nueva en `BACKLOG_DEFINITIVO.md` §10.
- **Siguiente paso:** cuando vuelva a fallar en Safari, el registro dirá qué tramo se comió los 60 s y se arregla ese.
- **Validación:** `npm run verify` en verde (`npm test` 6363/6363, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke). Prueba nueva `tests/cronometro-pasos.test.cjs` (2). La e2e de WP-18 en local, 2 de 2, sin escribir tramos al pasar.

## Cierre de sesión — 5 de noviembre de 2026 (402): reserva con toda la liquidez (T25) y ahorro como partida (T27)

- **Decisiones del hogar sobre la revisión de Nielsen:** «T25 toda la liquidez; T27 el ahorro como partida».
- **T25 · reserva protegida** (`views/hoy-v2.js`, `app.js`):
  - Hoy mide la reserva con toda la liquidez (`balances.total`), igual que la tira de cifras de Registrar y Plan. Antes usaba solo CaixaBank: con la demo, «CaixaBank, 2.150 € por debajo» frente a «2.850 € de margen». Ahora dice «cubierta: 2.850 € de margen».
  - La cabecera de siempre (`reserveMargin`, que alimenta su estado y la tarjeta KPI) también pasa a toda la liquidez. Su nota dice «La liquidez total queda … por encima de la reserva».
  - **Se mantiene aparte** el aviso del mínimo operativo de CaixaBank («CaixaBank está … por debajo de su mínimo operativo: mueve … desde Mediolanum»), que es otra cosa: lo que hace falta para los recibos.
- **T27 · el ahorro como partida** (`views/plan-v2.js`, `tema-v2.css`):
  - En Plan › Mes, la meta del plan de ahorro (`savingsPlanCalculations().currentSavingTarget`, la misma que aplica la previsión) entra en el reparto.
  - Lo asignado la suma, «Sin asignar» la descuenta, la barra y la leyenda tienen un tramo «Ahorro» (rayado, para no depender solo del color) y la tabla tiene una fila «Ahorro» que lleva a Ahorro y objetivos. No es editable en Plan.
  - Solo en el mes en curso y los siguientes.
  - **No es un gasto:** el ritmo del mes sigue midiendo solo el gasto, y en la previsión no cambia nada.
  - Si lo único que no cabe es el ahorro, lo dice: «El gasto cabe; lo que no cabe entero es el ahorro».
  - Se quita la tarjeta suelta «Irá a ahorro este mes». Hoy dice «4.730 € de gasto» en vez de «asignado», para no contradecir a Plan.
  - Con la demo, «Sin asignar» pasa de 270 € a **−530 €**.
- **Versiones:** `app.js`, `tema-v2.css`, `views/hoy-v2.js`, `views/plan-v2.js` y `novedades.js` a `?v=20261105t25t27`, con las 26 pruebas que fijan la de `app.js`. Novedades, dos líneas.
- **Documentación:** `BACKLOG_DEFINITIVO.md` §0 y §6, `docs/OPT21_CHECKLIST_NIELSEN.md` (T25 y T27 hechos) y `docs/rediseno/ESTADO.md` §8.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6361/6361, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - `tests/redis-c1-plan-v2.test.cjs`: 11, una nueva para el ahorro; las del reparto, con el ahorro dentro.
  - `tests/nielsen-2026-11.test.cjs`: 5, una nueva para T25.
  - e2e de Hoy, Plan y XGO-01 en local con Chromium: 32 de 32.
- **Pendiente de la sesión anterior:** la e2e de WP-18 que falló una vez en Safari (en el CI de #586) sigue sin causa encontrada.

## Cierre de sesión — 4 de noviembre de 2026 (401): revisión de Nielsen; Intro cancelaba la firma del cierre

- **Revisión mensual de Nielsen (`OPT-21`/`PROC-2`), adelantada** (vencía el 14/11; el hogar: «sigue con la revisión de Nielsen mientras tanto»).
  - Qué se revisó: Hoy, Registrar y Plan sobre el sitio construido, a 1280 y 390 px, con la demo.
  - Esta vez se probaron el teclado y las entradas inválidas.
  - Registro completo en `docs/OPT21_CHECKLIST_NIELSEN.md`; hallazgos abiertos T25-T30 en `BACKLOG_DEFINITIVO.md` §6.
- **Corregido en la sesión (1): Intro cancelaba en los diálogos.**
  - En `<form method="dialog">` el navegador usa para Intro el primer botón de enviar, y en `index.html` es «Cancelar».
  - «Cerrar mes» sale con el motivo escrito y seleccionado: **Intro cancelaba la firma del cierre sin avisar**. En «Registrar gasto», Intro en el concepto cerraba la ventana y perdía lo escrito.
  - Arreglo, `ux-shell.js` (`mountDialogEnter`, delegado en el documento): Intro en un campo de texto de un diálogo cuyo primer botón es «Cancelar» pulsa el que confirma con `requestSubmit`, así que se mantienen la validación y el `submit` de cada diálogo. Esc y «Cancelar» siguen cancelando. Sin tocar `app.js` ni el orden de los botones.
  - Comprobado en el navegador: sin importe, «Registrar gasto» sigue abierto y conserva el concepto; con importe, registra; «Cerrar mes» confirma con el motivo; Esc cancela.
  - **Destapado por la e2e en Safari (CI de #586):** WebKit no limpia `returnValue` al cerrar con Esc y conserva el del cierre anterior. Tras confirmar una operación protegida, cancelar la siguiente con Esc contaba como confirmada. Era un fallo previo solo de Safari. `ux-shell.js` deja `returnValue = "cancel"` en el evento `cancel` de esos diálogos.
- **Corregido en la sesión (2):** Registrar › «Frescura de tus datos» ya no dice «Todo al día» sin datos (`datos-ui.js`).
- **Abiertos.** Se consultan al hogar:
  - **T25:** «Reserva protegida» dice «2.150 € por debajo» en Hoy (solo CaixaBank) y «2.850 € de margen» en la tira de cifras (toda la liquidez).
  - **T27:** «Irá a ahorro 800 €» junto a «Sin asignar 270 €».

  De pulido: T26 («Peor mes» en meses y en euros), T28 (la tarjeta «Patrimonio» de Hoy enseña la deuda), T29 (pestañas de Plan escondidas en el móvil) y T30 (nombres y un campo sin etiqueta).
- **De la revisión del 15/10:**
  - T22 («Dato real») sigue, consultada.
  - T23, resuelto por Hoy v2.
  - T24, a medias.
  - Hoy pasa de 7,4 a 1,7 pantallas en escritorio.
- **Versiones:** `ux-shell.js` a `?v=20261104intro2`, `datos-ui.js` a `?v=20261104nielsen1`, `novedades.js` a `?v=20261104nielsen1`. Novedades al día.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6359/6359, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - Prueba nueva `tests/nielsen-2026-11.test.cjs` (4).
  - e2e nueva «Intro en los diálogos confirma, nunca cancela» (390 `@safari` y 1280).
  - En local, con el Chromium instalado: las de Cierre, Registrar gasto e Intro, 35 de 35; las de la frescura de datos (WP-45) e Intro, 3 de 3.

## Cierre de sesión — 4 de noviembre de 2026 (400): el cierre de mes se mide solo

- **Por qué.** Punto 3 del plan de la sesión 399, aprobado por el hogar («adelante con el plan»; después, «sigue con cosas que no dependan de los datos fiscales»). El cierre de octubre llevó unos 45 minutos, dato dicho por el hogar: equivale a los 10 min/semana de GOV-01 enteros. Sin medirlo no se sabe si las reglas sin mes (#577) y el historial ya clasificado lo bajan en noviembre.
- **Qué mide** (`medidor-utilidad.js`, en el mismo almacén `medidor-utilidad`; sin almacén nuevo ni cambios en `app.js`):
  - **Cuándo:** solo mientras el mes que enseña Cierre (`closeTargetMonthKey`) ya terminó y no está firmado. Un mes en curso no cuenta, porque usar Movimientos a mitad de mes no es cerrar.
  - **Dónde:** Cierre, Movimientos (con Clasificar) y Registrar (saldos e Importar).
  - **Cómo:** el tiempo entre dos toques, teclas o desplazamientos seguidos; una pausa de más de 3 min no cuenta. Se vuelca cada 15 s de trabajo y al ocultar la pestaña, salir o cambiar de pantalla.
  - **Además:**
    - los días con trabajo;
    - los grupos sin partida de ese mes al empezar a medir (`clasV2PendingGroups`);
    - al firmar, cuántos quedaron en «Por clasificar» (`cierrePorClasificarContados`). La firma se detecta tras un toque en Cierre y al arrancar.
  - **Firmado, deja de contar.** Se guardan 12 cierres como mucho. Sin importes ni conceptos (la prueba lo comprueba).
- **Dónde se ve:**
  - en el cierre nuevo, en «Lo que guarda la firma», la fila «Tiempo de este cierre» («18 min activos (octubre: unos 45, dicho por vosotros) · 12 grupos sin partida al empezar»);
  - en Ajustes › Uso de la app, junto a «Cierre nuevo».

  Sin titulares nuevos, así que XGO-01 no se mueve. Novedades, al día.
- **Límites, dichos al hogar:**
  - Solo en el navegador donde se cierra, que es el ordenador.
  - Un rato leyendo sin tocar nada más de 3 min no cuenta.
  - En diciembre, con noviembre sin firmar, usar Movimientos o Registrar cuenta como cierre.
  - Octubre no se midió: es la línea base dicha, fijada en el código (`CIERRE_LINEA_BASE`).
- **Documentación:** `BACKLOG_DEFINITIVO.md` §0 y §9 (métrica «Coste del cierre de mes»); `docs/REVISION_POST_CIERRE_2026-11.md`.
- **Versiones:** `medidor-utilidad.js`, `views/cierre-v2.js` y `novedades.js` a `?v=20261104coste1`.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6355/6355, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - Prueba nueva `tests/cierre-coste.test.cjs` (9): la parte pura; el medidor entero en un vm, con toques, pausas, mes en curso, otra pantalla y firma; y el cierre nuevo pintado con y sin tiempo medido.
  - e2e de Cierre, Clasificar y medidor en local: 30 de 30, con el Chromium instalado (trampa 14).

## Cierre de sesión — 4 de noviembre de 2026 (399): estado del plan, hoja de decisiones del hogar y panel al día

- **Sesión de inicio y revisión de estado (sin código de la app).**
  - Panel de seguimiento al día (base del artefacto, 33 escrituras): registro de #577 a #584, octubre firmado (H-06 hecha; WP-09 «cumple», con un día de retraso), siete funciones en prueba que seguían como «apagadas» pasan a «encendida» (lo están desde el 29/10), RD-C3 dado de alta y WP-29, WP-43, WP-46 y WP-12 con «1 de 3 cierres».
  - **La página del panel llevaba sin publicarse desde el 27/10**: RD-C3 entró en `plan-definitivo.json` con #583 pero no salía en el panel. Se regenera y se publica en la misma URL. La skill `finanzas-casa-workflow` (Modo Cierre, paso 2) recuerda ahora volver a publicarla cuando cambia el JSON.
  - Cifras del panel a hoy: **construido 65,3 %** (90 de 137,75 sesiones) frente al **23,6 %** de la línea base; **comprobado 0 %**. 24 paquetes hechos, 23 esperando al hogar, 4 aparcados, 1 continuo y 1 sin empezar (WP-21).
- **Hoja de decisiones (respuestas del hogar: «1A 2B 3A 4A 5B 6C 7A 8A 9A 10B 11C 12C»).**
  - Funciones en prueba: se **gradúan** el diseño nuevo, Movimientos e Importar; **dos semanas más** para Hoy nuevo (sin línea base fiable; revisión el 16/11) y Clasificar (se juzga con el cierre de noviembre; 18/11). Los botones los pulsa el hogar en Ajustes › Funciones en prueba.
  - **H9 cerrada:** julio se queda firmado aunque no fuera un cierre del hogar.
  - **H-05 hecha.** **H-26** (tiempos de carga en el iPhone) la hará el hogar.
  - **Ningún cambio de Hoy la semana del 8/11**; candidato para el 15/11, los avisos de WP-36 (por confirmar).
  - **WP-23 reactivado:** H-03 vuelve con fecha 12/11 (datos fiscales tecleados en la app) y la lista con euros reales se comprueba antes del 15/11.
  - **Se deciden en su fecha:** la puerta de «aceptar en bloque» de Clasificar el 18/11 (nueva H12 en §6) y A5-1/A5-4 el 30/11 (H8).
- **Documentación.**
  - `BACKLOG_DEFINITIVO.md`: §0 con las decisiones; el párrafo del arranque (3-7/10, unas 2.600 palabras) se mueve tal cual a `docs/historial/BACKLOG_DEFINITIVO_estado_2026-10-03_a_2026-10-07.md`; §1 con la recomendación del 4/11 (ninguna pantalla ni función nueva hasta las revisiones del 12 al 18/11); §5.0 con las graduaciones; §6 con H9 cerrada, H8 y H12; §7 con el 12, 15, 16 y 18/11; §12 con 22 hitos y 34 tareas del hogar. `BACKLOG_INDICE.md`: fila del archivo nuevo.
  - `docs/plan/plan-definitivo.json`: H-03 al 12/11, revisiones nuevas de Hoy (16/11) y Clasificar (18/11), dos hitos y versión 2026-11-04.
  - `docs/rediseno/ESTADO.md`: cabecera al día y §8 con las revisiones decididas; las siguientes pantallas esperan a las revisiones del 12 al 18/11.
  - `docs/REVISION_POST_CIERRE_2026-11.md`: tabla con las decisiones y su porqué.
- La revisión mensual de Nielsen no está vencida (la última, el 15/10; vence el 14/11).
- **Validación:** solo documentación. `npm run verify` en verde (`npm test` 6346/6346, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - El primer intento falló en 10 pruebas porque el contenedor nuevo no tenía las dependencias (`esbuild`): se instalaron con `npm ci`.
  - El segundo falló en 2, con razón: el archivo nuevo de `docs/historial/` es un `BACKLOG*.md` y tiene que estar en `BACKLOG_INDICE.md` y enlazar de vuelta a él (trampa 8 del §10). Se da de alta en el índice en vez de renombrarlo.

## Cierre de sesión — 4 de noviembre de 2026 (398): línea base del cierre (45 min), y agosto se queda sin firmar

- **Datos del hogar.**
  - El cierre de octubre llevó unos 45 minutos: es la línea base del cierre (`docs/REVISION_POST_CIERRE_2026-11.md`, sección nueva).
  - La excepción XGO-01 de Cierre (+2 titulares) se mantiene hasta la revisión del 18/11 (anotado en `docs/gobierno/superficie.json`).
- **Pregunta del hogar: «¿cómo cierro agosto, que está abierto?»**
  - Cierre solo ofrece el mes en curso y el anterior (`closeTarget`).
  - Además, firmar guarda como saldos de fin de mes los saldos declarados hoy (`pendingMonthCloseBalances`).
  - La comprobación de cuentas compara el saldo declarado con el último movimiento importado, no con el de fin de mes (`cierreAccountReconciliation`).
  - Firmar agosto ahora guardaría saldos de noviembre con fecha de agosto. También rompería el cuadre «saldo anterior + movimientos» de los cierres siguientes y sumaría al acierto de la previsión un mes que no se previó antes de vivirlo.
  - Recomendación al hogar: dejarlo sin firmar.
    - No bloquea nada.
    - Para editar reales ya cuenta como cerrado por fecha (`isClosedMonthKey`).
    - Importar lo pone al día con el banco.
  - Si se quiere congelar, haría falta un «cierre retroactivo» con los saldos del extracto a fin de mes, marcado y fuera del acierto. Queda propuesto, sin construir.
  - **Decisión del hogar (4/11): «deja agosto sin firmar».** El cierre retroactivo no se construye. La disciplina de cierre empieza en octubre.
- **Backlog (cierre de sesión).** `BACKLOG_DEFINITIVO.md` §6 suma tres filas y §7 un hito:
  - **H9**: ¿el cierre de julio es del hogar? Sale firmado y el primer cierre real fue octubre. Abierta; se mira en Cierre › Historial de versiones.
  - **H10**: la excepción XGO-01 de Cierre, que se decide el 18/11.
  - **H11**: agosto sin firmar, cerrada.
  - §7: el hito del 18/11. §0, al día.
- La revisión mensual de Nielsen no está vencida (la última fue el 15/10; vence el 14/11).
- **Validación:** solo documentación. `npm run verify` en verde (`npm test` 6346/6346, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).

## Cierre de sesión — 4 de noviembre de 2026 (397): Cierre con el diseño nuevo (RD-C3), y la guía en una línea

- **Contexto.** Octubre, primer cierre real, firmado el 4/11. El hogar desbloqueó lo que esperaba a ese cierre: «empieza por el repaso y Cierre». Su repaso:
  - entre 30 y 60 minutos;
  - lo difícil fue clasificar movimientos;
  - lo pendiente se fue a «Por clasificar» desde Cierre;
  - cierra en el ordenador.
- **Qué cambia (`views/cierre-v2.js`, nuevo; de `Cierre.png` y `CierreDesktop.png`).**
  - **Las tres comprobaciones a la vez**, en vez de un asistente que se desbloquea paso a paso. Cada una dice qué falta, con su acción al lado:
    - **saldos a fin de mes**: declarado frente a extracto, con la diferencia; «Corregir el saldo»;
    - **movimientos completos**: huecos del extracto por cuenta, sin partida y otras diferencias; «Importar extracto», «Clasificar», «Dejar N en Por clasificar» o «Ver la diferencia»;
    - **lo previsto frente a lo real**: las tres partidas de gasto que más se desviaron; solo informa.
  - **A la derecha** (debajo en el móvil):
    - la **confianza del cierre** (baja, media o alta) y por qué;
    - **lo que guarda la firma**;
    - **«Firmar el cierre de octubre»**, que dice qué falta (#582).
  - **Mismas reglas y manejadores que el de siempre** (`cierreFirmChecks`, `handleCierreSign`, «Por clasificar»): solo cambia cómo se enseña.
    - «Ver el cierre paso a paso» devuelve el asistente de siempre, y una línea devuelve al nuevo.
    - Con sobres, con un plan propuesto o con el mes firmado, se ve el de siempre entero.
    - El de siempre se oculta con `:has()` solo cuando el nuevo se ha pintado.
- **La guía del cierre, en una línea** (decisión del hogar del 4/11).
  - Su barra «N de 9 pasos» competía con la confianza del cierre. Encima del cierre nuevo queda «Guía completa del cierre · 9 pasos, dónde se hace cada uno y qué hacer si algo no cuadra» (en el móvil, solo el título y «Abrir la guía»).
  - No se abre sola del 1 al 3.
  - Nombra los pasos de Cierre como el cierre nuevo.
  - Abierta, es la de siempre, con las mismas casillas. `cierre-guia-ui.js` lleva un modo `compacta`.
- **En prueba** como «Cierre nuevo» (`cierre-v2`, parte del diseño nuevo, revisión el 18/11), con su medidor y su línea en Novedades.
  - `app.js` solo cambia la versión del fragmento de Cierre (32.299 líneas).
  - Versiones a `?v=20261104cierreC3`.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6346/6346, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - `tests/redis-c3-cierre-v2.test.cjs` (8) y `tests/cierre-guia.test.cjs` (5, una nueva).
  - e2e nuevas a 390 (`@safari`) y 1440 px: el cierre nuevo, la guía en una línea y el tema clásico.
  - Las e2e del asistente de siempre entran con `cierre-v2-modo = clasico`.
  - axe del cierre nuevo en claro y oscuro.
  - E2E y axe enteras en local: 296 de 297 a la primera.
    - La que faltaba era XGO-01 («uno entra, uno sale»): Cierre pasa de 6 a 8 titulares visibles por defecto, porque el cierre nuevo enseña a la vez las tres comprobaciones que el asistente escondía tras el paso 1.
    - Se escribe como excepción con fecha en `docs/gobierno/superficie.json` (+2; total 229 = base 226 + 3).
    - Plegar el historial, el aprendizaje o el ritual anual habría cambiado también el tema clásico.
    - Tras la excepción, XGO-01 en verde.
    - El navegador se cerró solo una vez entre pruebas; `tests/helpers/navegador-resiliente.cjs` lo relanzó, como está previsto.
- **Para el hogar.**
  - Si algo del cierre de siempre se echa de menos en el nuevo, «Ver el cierre paso a paso» lo devuelve y el medidor lo cuenta como descarte.
  - Siguen pendientes de su decisión:
    - las revisiones de Funciones en prueba;
    - el cambio de Hoy de la semana del 8/11.

## Cierre de sesión — 4 de noviembre de 2026 (396): Cierre sigue en el mes sin firmar, y «Firmar» dice qué falta

- **Lo que vio el hogar** (día 4, octubre sin firmar): «Firmar · 1 sin cumplir» no hacía nada. Fallaba «Extracto incorporado · 0 movimientos» y las dos cuentas decían «ningún extracto de este mes».
  - Del 1 al 3, Cierre enseña el mes que acaba; desde el 4, el mes en curso, aunque el anterior siguiera sin firmar. Cierre estaba en **noviembre**.
  - El botón desactivado parecía activo.
- **Cambio 1 (`canonical-month-close-balances.js`, `closeTarget`).**
  - Desde el día 4, el mes anterior **sin firmar y con movimientos** (`hasActivity`, que `app.js` deriva de los movimientos) sigue siendo el que se cierra, con el motivo «sigue sin firmar: se cierra antes que el mes en curso». El mes en curso se puede elegir, como antes.
  - Un mes anterior firmado o sin movimientos no se queda esperando.
  - **Solo cambia qué mes enseña Cierre.** Qué meses están «cerrados» para editar reales (`isClosedMonthKey`, días de gracia) no se toca: cambiaría muchas pantallas, y firmar un mes pasado ya funcionaba.
- **Cambio 2 (`views/cierre.js`, `styles.css`).** «Firmar» con algo sin cumplir ya no está `disabled`: lleva `aria-disabled` y se ve apagado. Al tocarlo:
  - dice qué falta («Para firmar falta: …», con la sesión si es eso), en `role="alert"`;
  - lleva el foco a la primera comprobación sin cumplir;
  - no firma.
- **Versiones:** `app.js`, `styles.css`, el motor y la vista de Cierre a `?v=20261104firma1`.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6337/6337, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - `tests/npv3-cierre-con-saldo.test.cjs`: 17, una nueva para el mes pendiente.
  - e2e de Cierre: 24 de 24. Incluye la nueva a 390 (`@safari`) y 1440 px: el 4/11 enseña octubre, se cambia a noviembre y vuelve; en noviembre, «Firmar» dice «Extracto incorporado · 0 movimientos» y lleva el foco, sin abrir la firma.
  - axe de Cierre: 7 de 7.

## Cierre de sesión — 3 de noviembre de 2026 (395): Cierre tomaba un saldo intermedio como el último de CaixaBank

- **Lo que vio el hogar** al ir a firmar octubre: «Conciliar cuentas» marcaba CaixaBank como «Descuadra». Declarado 6.021,36 €, calculado 7.377,30 €, diferencia −1.355,94 €. «No se me actualiza el saldo de la cuenta para firmar.»
- **Causa:**
  - El 30/10 hay dos cargos FINANCIE-OCTUBRE. El extracto de CaixaBank va del más nuevo al más antiguo: el cargo de 348,69 € está en la posición 4 (saldo 7.377,30) y el de 1.355,94 €, en la 3 (saldo final 6.021,36).
  - `cierreAccountReconciliation` ordenaba por fecha y, a igual fecha, por posición en el fichero de menor a mayor, como si el extracto fuera del más antiguo al más nuevo. Tomaba como «último» el saldo intermedio.
  - El declarado del hogar era el correcto.
- **Arreglo:** el último movimiento del último día es el que cierra la cadena de saldos (su saldo no es el «saldo anterior» de otro de ese día), como ya hacía `statementFinalBalance` del pulso de saldos. Si la cadena no se puede seguir, se usa la posición como antes. `app.js` +3 líneas.
- **Validación:**
  - Con el extracto real del hogar, solo en local y sin subir nada: CaixaBank calculado 6.021,36 €, «cuadra».
  - Prueba nueva `tests/cierre-saldo-ultimo.test.cjs` (3), con los dos órdenes del fichero y la cadena ambigua.
  - Las de Cierre de siempre, en verde.
  - `npm run verify` en verde (`npm test` 6336/6336, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).

## Cierre de sesión — 3 de noviembre de 2026 (394): «cada N meses» llega a la previsión

- **Petición del hogar:** conectar la periodicidad que se marca en la ficha de un movimiento con la previsión.
- **Dónde va y por qué.** La previsión de caja (Previsión, la banda de 30 días) sale del **plan**: lo previsto de cada partida en cada mes. No sale de los movimientos. Así que lo útil es comparar:
  - Si algo es «cada 6 meses», ¿cuándo toca el próximo cargo?
  - ¿Lo tiene el plan ese mes?

  Eso ya era el trabajo del **Mapa anual de pagos grandes** (WP-49, Plan › Previsión), que junta lo que cuesta «de golpe» en 12 meses sin contarlo dos veces. Le entra una quinta fuente; no se crea una tarjeta paralela.
- **Motor (`canonical-large-payments.js`), `periodicItems`:**
  - **Qué entra:** los conceptos marcados cada N meses (N ≥ 2), proyectados desde su último cargo real (último + N, + 2N…). El día se recorta a fin de mes. Van «estimados».
  - **Umbral:** salen aunque no lleguen al mínimo de «pago grande», porque los ha marcado el hogar.
  - **Lo que falta (`planShort`):** cada cargo dice cuánto falta en el plan de su mes. Para eso usa lo previsto en su partida ese mes, de modo que una partida repartida a 30 €/mes no cubre un cargo de 90 € de golpe.
  - **Sin contar dos veces:** si el plan tiene ese pago en su partida, se cuenta una vez («también en el plan») aunque el nombre del banco no se parezca.
  - **Resumen y frase:** dicen cuántos cargos faltan en el plan y cuánto.
- **Pantalla (`mapa-pagos-ui.js`):**
  - Lee lo marcado en la ficha: un cargo por concepto, de cualquier mes, con su partida y su previsto mes a mes.
  - El cargo que falta en el plan dice «Falta en el plan», la partida, lo que tiene ese mes y lo que falta, y que la previsión de caja no lo cuenta.
  - El botón **«Ajustar en Plan › Mes»** lleva a ese mes. **No escribe en el plan**: el previsto se cambia allí, con su «Impacto del cambio» (decisión 6 del rediseño).
- **Lo que no hace:** no inyecta cargos en la previsión por su cuenta, porque contaría dos veces lo que el plan ya tenga.
- **Versiones:** `canonical-large-payments.js` y `mapa-pagos-ui.js` a `?v=20261103periodo1`. Novedades.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6333/6333, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - `tests/wp49-mapa-pagos.test.cjs`: 14, tres nuevas con cifras a mano.
  - e2e nueva a 390 px (`@safari`) y 1440 px, por el camino real: se marca en Movimientos y se va a Plan; los dos cargos semestrales, lo que falta, el botón al mes y nada escrito en el plan.
  - axe del mapa con el cargo abierto, en claro y en oscuro.
  - Las e2e y axe de WP-49 de siempre, en verde.

## Cierre de sesión — 3 de noviembre de 2026 (393): «¿Cada cuánto?» en el tipo de acción

- **Petición del hogar** (con captura de la ficha nueva): un gasto puede ser mensual, puntual o de cada X meses, y «¿Es recurrente?» solo admitía «cada mes» o «puntual».
- **Ahora:**
  - El campo se llama «¿Cada cuánto?» y ofrece: sin marcar, cada mes, cada 2, 3 (trimestral), 4 o 6 meses (semestral), cada año o puntual.
  - Un periodo guardado que no está en la lista (p. ej., 5) se enseña y no se pierde.
  - «Ahora:», la confirmación y la etiqueta de cada movimiento en la lista dicen el periodo: «cada mes», «cada 3 meses», «cada año» o «puntual».
- **Datos.**
  - Se guarda como siempre (`recurring`: true, false o null) más `everyMonths`. Lo guardado antes como «se repite», sin periodo, vale como «cada mes»; no hace falta migrar nada.
  - El lote de Movimientos sigue dejándolo sin marcar.
  - Análisis solo agrupa por tipo y no cambia.
- **Código.**
  - `ficha-movimiento-ui.js`.
  - `app.js`: `actionTypeForMovement` pasa `everyMonths`, en la misma línea.
  - `datos-ui.js`: etiqueta y lote.
  - Versiones de `app.js`, `datos-ui.js`, la ficha y `novedades.js` a `?v=20261103periodo1`.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6330/6330, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - `tests/ficha-movimiento.test.cjs`: 20, dos nuevas.
  - e2e y axe de la ficha: 4 de 4.

## Cierre de sesión — 3 de noviembre de 2026 (392): firmar dejando lo pendiente en «Por clasificar», y las casillas de toda la app

- **Petición del hogar.** Quería firmar octubre ya, sin asignar todos los movimientos. Hoy no se puede: cada movimiento del mes sin partida es una diferencia abierta y apaga «Firmar»; los de otros meses no bloquean desde el 29/10.
- **Por qué no se salta la regla.** Firmar con movimientos sin partida dejaría el mes sin ese dinero para siempre: sin partida no cuentan en ningún real, y la firma los congela.
- **Lo que se acordó:**
  - **A, para hoy:** con lo ya publicado, el hogar crea una partida «Por clasificar» desde Clasificar. Su inconveniente: Clasificar crea una regla del concepto.
  - **B, construido aquí:**
    - **Cuándo se ofrece:** en Cierre (paso 2 y junto a la firma), solo cuando lo único abierto del mes son movimientos sin partida. Un descuadre de saldos o una diferencia entre banco y real no se tapan así.
    - **Qué dice antes de pulsar:** cuántos son, cuánto suman, y que sin partida el mes se quedaría sin ese dinero.
    - **Cómo se asignan:** **uno a uno, sin reglas**, así que los conceptos siguen esperando en la bandeja los meses siguientes. Van a «Por clasificar»: una partida de gasto (en Gastos variables) y otra de ingreso, con previsto 0 €; reutiliza la que el hogar ya haya creado. Cada asignación lleva `porClasificar: true`.
    - **Deshacer:** en el propio Cierre; también quita la partida si la creó. Un mes firmado no se toca.
    - **Recordatorio:** el mes firmado y el cierre siguiente dicen con cuántos se firmó, contado a partir de las asignaciones.
- **Casillas de toda la app.**
  - Antes: la regla global de `input` (100 % de ancho, 40 px de alto) también se aplicaba a casillas y opciones. Barrido de las 50 vistas a 390 y 1440 px: 30 de las 33 visibles medían hasta 360 × 40 px y salían encima de su texto.
  - Ahora: 18 px, en la primera columna de su etiqueta y con el texto al lado, aunque el HTML las ponga detrás. Las reglas van con `:where()` para que mande cualquier componente que ya diera su tamaño. Mismo barrido: ninguna pasa de 22 px.
- **Código.** `views/cierre.js` (`?v=20261103porclas1`), `app.js` (+3, los dos botones) y `styles.css`. Versiones de `app.js` y `styles.css` a `?v=20261103porclas1`, con sus fijaciones en las pruebas. Novedades y `docs/rediseno/ESTADO.md` §2 al día.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6325/6325, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - Pruebas nuevas: `tests/cierre-por-clasificar.test.cjs` (7) y `tests/casillas-tamano.test.cjs` (3).
  - e2e nueva de Cierre a 390 (`@safari`) y 1440 px, 2 de 2: lo pendiente cuenta en el real de octubre de «Por clasificar», no se crea ninguna regla, el mismo concepto de noviembre sigue sin partida, «Ninguna diferencia abierta» se cumple y «Deshacer» lo devuelve todo.

## Cierre de sesión — 3 de noviembre de 2026 (391): la ficha de un movimiento, rehecha

- **Petición del hogar** (con captura, a mitad del cierre de octubre):
  - las casillas «Recordar para los que empiecen igual» salían enormes y fuera de sitio;
  - no se entendía qué acción había que hacer ni si la partida y el tipo de acción dependían una de otra;
  - faltaba confirmación y control de errores al guardar.
- **Por qué las casillas.** `styles.css` da a todo `input` `width: 100%` y `min-height: 40px`. Además, cada casilla iba en una etiqueta en columna, así que salía como un cuadrado de 40 px, centrado y encima de su texto. Hay 60 casillas en la app y solo cuatro componentes lo corrigen por su cuenta; el resto queda para otra tarea.
- **Lo que se ve ahora** (en los dos temas):
  - **Dos bloques, cada uno con su botón:** «Partida» y «Tipo de acción». El segundo va marcado como opcional y dice que no cambia importes.
  - **Cómo está ahora cada uno:** sin partida, solo este movimiento, por la regla del concepto o propuesto sin confirmar.
  - **«¿A cuáles?» son dos opciones**, no una casilla. «Todos» dice cuántos movimientos y meses son, y qué no cambia: los que tienen excepción propia y los reales de los meses firmados.
  - **El botón está apagado mientras no cambie nada**, con una pista de qué cambiar, y dice «· N movimientos».
  - **Errores y confirmación en el propio bloque:** el error sale junto al campo y le da el foco; lo guardado se confirma con «Deshacer», que deja el diccionario exactamente como estaba (sin `confirm()`).
  - Los datos del banco van en dos columnas en el móvil, y los botones ya no llevan «(T11)».
- **Lo que se guarda distinto** (probable causa del «no se está guardando» del 2/11):
  - Si el movimiento ya va por la regla, «todos» viene marcado. Antes la casilla venía desmarcada y guardar creaba en silencio una excepción para ese movimiento, con la regla intacta para los demás.
  - «Todos» reescribe también las reglas del mismo concepto de otros meses (FINANCIE-SEPTIEMB…), que si no seguirían mandando en su mes, y quita la excepción del propio movimiento.
  - La regla de tipo de acción vale para el concepto de cualquier mes, como la de partida (`fichaMovTipoDeOtroMes`, desde `actionTypeEntryForMovement`).
- **Código.**
  - La ficha (pintado y los dos guardados) sale de `app.js` a `ficha-movimiento-ui.js`, con `defer` antes de `app.js` y en `FICHEROS_APP`, la web pública y el service worker. `app.js` pasa de 32.414 a 32.293 líneas.
  - Versiones: `app.js`, `styles.css` y `novedades.js` a `?v=20261103ficha1`, con sus 31 fijaciones en las pruebas.
  - axe encontró dos contrastes por debajo del mínimo, y se arreglan dentro de la ficha. El importe en rojo daba 4,45:1 en oscuro y ya estaba así antes: ahora es el rojo con un 12 % del color del texto. «Deshacer» daba 3,72:1: ahora va en el color del texto, subrayado.
- **Pruebas.**
  - Nueva `tests/ficha-movimiento.test.cjs` (18): carga el fichero entero con las funciones «sin mes» reales.
  - Las de M-6, M-7, M-8b y P-1 que fijaban la casilla vieja pasan a esa prueba o se adaptan.
  - e2e nueva en `qa1` (390 `@safari` y 1440) y axe de la ficha en claro y en oscuro.
- **Validación:**
  - `npm run verify` en verde (`npm test` 6318/6318, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).
  - e2e de la ficha y de Movimientos v2: 4 de 4. axe de la ficha: 2 de 2.
  - Capturas a 390 y 1440 px, en claro y en oscuro, sin desbordar.
  - Novedades y `docs/rediseno/ESTADO.md` §2 al día.

## Cierre de sesión — 3 de noviembre de 2026 (390): una prueba de deuda en la sombra fallaba según el día del mes

- **Qué pasó.** El despliegue de #577 a `main` se paró en el e2e (Chromium): «WP-41 · deuda en la sombra y TAE real» no encontraba `#sombraRecurrentes`. El cambio de #577 no tenía nada que ver; en el CI del PR, un día antes, había pasado.
- **Causa.** La prueba sembraba los tres cargos de Netflix «hace 63, 33 y 3 días». El detector (`canonical-shadow-debt.js`, `unflaggedMonthly`) pide tres meses distintos. Del 1 al 3 de un mes que sigue a uno de 31 días, dos cargos caen en el mismo mes: el 3/11/2026 eran 1/9, 1/10 y 31/10.
- **Arreglo, solo en las pruebas:** los tres cargos van el mismo día (tope 28) del mes actual y de los dos anteriores. Así quedan siempre en tres meses distintos y a 28–31 días entre sí. La regla del detector no cambia.
- La misma siembra estaba copiada en `tests/opt4-axe-accessibility.spec.cjs` (contraste de WP-41). La CI del PR la tumbó en el paso de axe, ya con el e2e en verde; arreglada igual. No hay más copias (las demás pruebas con Netflix usan fechas fijas).
- **Validación:**
  - Barrido con el motor real, todos los días de 2026 y 2027: la siembra vieja fallaba 28 días, la nueva ninguno.
  - Las dos e2e de WP-41: 2 de 2, y el e2e entero en local con la fecha de hoy: 179 de 179.
  - Las dos de axe de WP-41 (claro y oscuro): 2 de 2. El mismo barrido sobre la siembra de axe: 28 días fallaban antes, ninguno ahora.
  - `npm run verify` en verde (`npm test` 6310/6310, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke).

## Cierre de sesión — 2 de noviembre de 2026 (389): Clasificar, «Octubre primero» y reglas que no dependen del mes

- **Petición del hogar** a mitad de su primer cierre. Con su extracto real había 112 grupos sin partida de 13 meses, y los de octubre salían mezclados con el resto, ordenados por lo que suman en todo el periodo.
- **Primero el mes que se cierra:**
  - Los grupos con movimientos del mes de Cierre (`closeTargetMonthKey`, si no está firmado) van delante.
  - La tarjeta dice «cierre de octubre» y su cifra es la de ese mes.
  - El contador cuenta esos: «faltan 29 de octubre (101 en total) · unos 5 min». Cuando se acaban, dice «Octubre ya está · faltan N de otros meses».
  - Sin mes por cerrar, todo sigue como antes.
- **Reglas sin mes.** CaixaBank pone el mes en el concepto (FINANCIE-AGOSTO, FINANCIE-SEPTIEMB, FINANCIE-OCTUBRE…), y una regla de septiembre no servía para octubre.
  - `movementMappingMonthlessKey` cambia el mes por «mes»: el mes entero o como lo corta el banco, y su año.
  - No toca abreviaturas de tres letras («mar», «may») ni números de contrato, que distinguen préstamos.
  - Clasificar agrupa con esa clave y guarda la regla sin el mes.
  - `mappingForMovement` busca, después de la exacta, la regla del mismo concepto de otro mes (la más reciente). Así también sirven las reglas que el hogar ya ha creado hoy.
  - La bandeja de Movimientos cuenta los conceptos igual que Clasificar.
- **Con el fichero real** (solo en local, sin subir nada): 101 grupos en vez de 112; 29 de octubre, que salen primero; los FINANCIE-* forman un grupo de 29 movimientos. Sin coste de rendimiento apreciable al pintar.
- Las tres funciones nuevas viven en `datos-ui.js` (cargado antes de `app.js`, mismo ámbito), no en `app.js`: este superaba su techo de líneas (ARQ-4).
- `views/movimientos-v2.js` pasa a `?v=20261102mes1`. Novedades. `docs/rediseno/ESTADO.md` §2.
- **Validación:** `npm run verify` en verde (`npm test` 6310/6310, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke); tras el último ajuste (sin «Octubre ya está» si el mes no tiene movimientos), `npm test` 6310/6310, lint y typecheck otra vez. E2E de Movimientos, Importar, Clasificar y Cierre 42 de 42. Prueba nueva `tests/clasificar-mes-cierre.test.cjs` (7); la e2e de XDA-05 acepta el contador nuevo.

## Cierre de sesión — 2 de noviembre de 2026 (388): las partidas de un solo mes ya no dejan reales sueltos

- **El hallazgo de la sesión 387,** que el hogar pidió resolver aquí. Una partida personalizada solo existe en los meses que tienen su fila (`customRowsForSection`). Las reglas de Movimientos valen «para siempre».
  - «Crear partida» de Cierre, «Solo un mes» en Planificación de partidas y «+ Añadir partida» de Registrar la creaban para un solo mes.
  - Si una regla la apuntaba, el real de los demás meses se escribía en una clave que ningún mes suma: no contaba en ninguna parte, sin avisar.
- **Arreglo central** (`app.js`, `ensureCustomRowsForBankActuals`):
  - Al aplicar las reglas (`applyMovementMappingsToActuals`, que pasa por ahí al clasificar, importar o asignar), la fila que falta se crea con **previsto 0 €** en cada mes sin firmar con movimientos para esa partida.
  - Se respeta la supresión expresa de la partida en ese mes. Las partidas del plan base no se tocan.
  - Los reales que ya estaban sueltos se reparan solos la próxima vez que se clasifique o importe. Abrir la app sigue sin escribir nada.
- **Cierre · «Crear partida»** (`views/cierre.js`): crea la partida del mes del movimiento al final del plan, sin los firmados. El mes del movimiento arranca con lo que ya costó, como antes; los demás con 0 €.
  - El rango es `customSeriesMonthsFrom` (`app.js`), el mismo que usa Clasificar · «+ Nueva partida».
- **Planificación de partidas** sigue con «Solo un mes» por defecto, porque sirve para prever un gasto puntual. Ya no hace falta cambiarlo: si una regla apunta a esa partida, la reparación central crea las filas de los meses con movimientos.
- `app.js` pasa a `?v=20261102serie1` y `views/cierre.js` a `?v=20261102serie1`; se actualizan las 29 pruebas que fijan esas versiones. Novedades.
- **Validación:** `npm run verify` en verde: `npm test` 6303/6303, lint, typecheck, accesibilidad (1663 IDs únicos), rendimiento, build, privacidad y smoke. E2E de Cierre y Clasificar 25 de 25, incluido el ensayo del cierre de octubre y la prueba nueva «una partida de un solo mes con regla». Prueba nueva `tests/partidas-serie-completa.test.cjs` (6).

## Cierre de sesión — 2 de noviembre de 2026 (387): crear una partida desde Clasificar (sale tras firmar octubre)

- **Petición del hogar,** reclasificando su extracto real: «no hay manera de crear uno nuevo desde aquí si no es ninguno de los ya creados». Clasificar solo dejaba elegir partidas que ya existían («Otra…») o saltar.
- **Hecho:** bajo «Elige una partida…» aparece «¿No está? + Nueva partida». Abre un formulario corto: nombre y bloque del mismo tipo; ↵ crea; Esc vuelve al selector sin cerrar el panel. La partida queda elegida y «Aceptar» crea la regla como siempre.
  - **Previsto 0 €:** no cambia el plan; el importe se pone luego en Plan.
  - **En todos los meses del plan** desde el primer movimiento del grupo (o el primer mes sin cerrar), sin los firmados.
  - **Por qué todos los meses:** una partida personalizada solo existe en los meses que tienen fila (`customRowsForSection`). Con una sola fila, una regla «para siempre» mandaría los reales de los demás meses a una clave que nadie suma. La e2e lo comprueba: el real del mes cuenta en la partida nueva.
  - **Nombre repetido** en ese tipo: elige la partida que ya existe en vez de duplicarla.
  - **Freno a la proliferación:** el formulario dice cuántas partidas tiene ya el bloque («mira antes si alguna sirve»).
- **Hallazgo, fuera de alcance** (queda como tarea sugerida): «Crear partida» de Cierre crea la fila solo en el mes del movimiento, con previsto igual al real, y además una regla permanente. El formulario de Planificación de partidas trae «Solo un mes» por defecto. En los dos casos, los reales de otros meses que la regla mande ahí no cuentan. Se le ha avisado al hogar de que, si crea la partida a mano, elija «Rango de meses».
- **Publicación:** a petición del hogar, se fusiona **después de firmar octubre**, aunque el CI esté en verde antes.
- `views/clasificar-v2.js` pasa a `?v=20261102nuevaP1` y `tema-v2.css` a `?v=20261102nuevaP1`. Novedades. `docs/rediseno/ESTADO.md` §2 (fila «A5 · + Nueva partida»).
- **Validación:** `npm run verify` en verde: `npm test` 6297/6297, lint, typecheck, accesibilidad (1663 IDs únicos), rendimiento, build, privacidad y smoke. E2E de Clasificar 4 de 4 (A5 y la nueva, a 390 y 1440). Prueba nueva `tests/clasificar-nueva-partida.test.cjs` (6).

## Cierre de sesión — 2 de noviembre de 2026 (386): Importar deja de preguntar por duplicados que no lo son, y recupera lo que perdió el lector viejo

- **Capturas del hogar al importar su extracto real** (ya con #574):
  - 1.080 líneas, cuadra al céntimo y «Importar 410 movimientos nuevos».
  - Pero había «77 posibles duplicados por decidir», que bloqueaban la importación, y en «Mes a mes» salían descartados (10 en febrero y 1 en otros siete meses).
- **Causa** (`datosImportarDuplicateCandidates`, `importar-extracto-ui.js`): cada fila del extracto se comparaba con todo lo guardado, solo por importe y a menos de N días, y preguntaba en dos casos en que no debía:
  1. Por filas idénticas a otras ya guardadas, que se funden solas.
  2. Por un «parecido» que también venía en el mismo extracto; si el banco lista los dos, son dos movimientos.
  - Además, los iguales del mismo día que la importación anterior había perdido (el lector de Excel viejo, arreglado en #574) se daban por «duplicado seguro» de su gemela ya guardada y se volvían a perder.
- **Arreglo:** no se pregunta por una fila que ya está, ni por un parecido que también viene en el extracto. Se sigue preguntando por lo que está en la app y no en el extracto, como un gasto anotado a mano (P17).
- **Comprobado con el fichero real,** simulando el estado del hogar (lo de hasta el 20/04 importado con el lector viejo):
  - Antes: 62 dudas y 17 descartados, igual que en las capturas (17 = 10 + 7 × 1).
  - Después: 0 dudas, 0 descartados, «Importar 427 movimientos nuevos» (los 410 más los 17 recuperados) y cuadra al céntimo.
- Otro hallazgo de las capturas, que queda para decidir con el hogar: **julio de 2026 figura como firmado** (de una prueba). Sus movimientos entran, pero sus reales no cambian.
- `importar-extracto-ui.js` pasa a `?v=20261102dup1`. Novedades.
- **El borrador guardado** con la regla vieja (17 gemelas marcadas como «duplicado») se restaura al recargar con 0 duplicadas y 0 dudas. `datosImportarRestoreSession` usa la misma regla y libera el «duplicado» que ya no tiene candidato.
- **Validación:** `npm test` 6291/6291, `lint` limpio; E2E de importar, duplicados y capturas 39 de 39; prueba nueva `tests/importar-duplicados-extracto.test.cjs` (4).

## Cierre de sesión — 1 de noviembre de 2026 (385): Hoy enseña la fecha de hoy y dice de qué saldos parte

- **Captura del hogar del 1/11:** Hoy decía «Lunes, 26 de octubre» encima de «Hoy» y «Cobráis en 4 días, el 30 de octubre».
  - Hoy v2 usaba la fecha de los últimos saldos (`asOf`) para la cabecera, los días al cobro y la tarjeta del mes.
  - Con saldos de hace 6 días, presentaba una cuenta vieja como si fuera de hoy, y el cobro que daba como próximo ya había pasado.
- **Arreglo** (`views/hoy-v2.js`):
  - La cabecera y la tarjeta del mes son las de hoy. La cuenta sigue partiendo de los saldos.
  - Si los saldos no son de hoy, la frase empieza por «Con los saldos del …».
  - Los días al cobro se cuentan desde hoy.
  - Un cobro posterior a los saldos que ya ha pasado no se pinta como próximo: «El cobro del … ya ha pasado desde esos saldos y esta cifra no lo cuenta», con «Poner los saldos de hoy». La etiqueta pasa a «Disponible con los saldos del …».
- `views/hoy-v2.js` y `tema-v2.css` pasan a `?v=20261101hoy1`. Novedades.
- **CI de #575 en Safari:** falló la E2E «Importar v2 · mes a mes» (383), ajena a Hoy.
  - Tras recargar, pulsaba la pestaña «Importar extracto» antes de que WebKit tuviera enlazados los botones, y la pantalla se quedaba en «Saldo de cuentas».
  - Ahora entra en `#datos-importar` con una carga completa, como las demás pruebas de Importar que pasan en Safari.
- **Validación:** `npm test` 6287/6287, `lint` limpio; E2E y axe de Hoy, Repaso, cobros y XGO-01: 28 de 28; `tests/redis-a3-hoy-v2.test.cjs` (+1). Comprobado en el navegador con saldos del 26/10 y hoy 1/11, con el cobro futuro y con uno ya pasado.

## Cierre de sesión — 1 de noviembre de 2026 (384): un Excel ya no junta los movimientos iguales del mismo día (bloqueaba el cierre)

- **El hogar pasó un extracto real en Excel** para preparar el cierre (unos 15 meses, con saldo y lo nuevo arriba). Se probó en local, sin guardarlo en el repositorio.
- **Hallazgo, que habría bloqueado el cierre:**
  - La app no reconocía una parte de los movimientos (18 filas), el cuadre no salía y la importación quedaba bloqueada.
  - **Causa:** `loadTransactionsFromWorkbook` (`app.js`) quitaba repetidos por fecha, concepto, detalle e importe, sin el saldo. Esa limpieza era para un libro con varias hojas que se solapan, pero dentro de una sola hoja juntaba cargos legítimos: dos Bizum, dos retiradas o dos recibos del mismo importe el mismo día.
  - **Arreglo:** la clave lleva el saldo y el número de repetición dentro de la hoja. Entre hojas, la misma fila sigue contando una vez. La vía de CSV no tenía el problema.
  - **Con el fichero real:** todas las filas reconocidas, cuadre al céntimo y el saldo a fin de octubre igual al del extracto.
- **La lista copiada de la web de Mediolanum** que pasó el hogar se lee entera y cuadra (8 de 8; ya probado el 31/10).
- **Cierre:** el hogar preguntó si Claude podía cerrar octubre. No puede: los datos viven en el navegador y la cuenta del hogar, y la firma es suya. Lo que sí hizo Claude fue probar sus dos ficheros reales en el importador y quitar el bloqueo antes de que lo encontrara.
- `app.js` pasa a `?v=20261101xls1`, con sus pines.
- **Validación:** `npm test` 6286/6286 (+3), `lint` limpio; E2E de importar 34 de 34; prueba nueva `tests/importar-excel-repetidos.test.cjs` (3).

## Cierre de sesión — 1 de noviembre de 2026 (383): importar mes a mes, y los meses pasados sin firmar se ponen al día

- **Petición del hogar, antes del primer cierre:** «quiero poder subir un extracto y que actualice también o valide meses pasados». Subirá un Excel con los movimientos desde octubre de 2025.
- **Hallazgo al prepararlo:**
  - Para la app, todo mes anterior al actual contaba como cerrado por fecha (`isClosedMonthKey`), salvo el que acaba entre los días 1 y 3.
  - Así, importar 13 meses metía los movimientos, pero no ponía al día los reales de noviembre de 2025 a septiembre de 2026.
  - Contradecía lo propuesto al hogar y aprobado por él (los meses sin firmar se ponen al día; los firmados no cambian solos).
  - **Arreglo:** `bankActualTotals` y `bankActualsKeyIsOpen` (`app.js`, 2 líneas) y la vista previa y el aviso del asistente (`importar-extracto-ui.js`) usan ya `isSignedClosedMonthKey`. Solo la firma protege los reales del banco. El resto de la app no cambia: Plan sigue bloqueando el previsto de los meses pasados.
- **«Mes a mes» en la revisión de Importar v2** (`views/importar-v2.js`, `tema-v2.css`), por cada mes del fichero:
  - Cifras: líneas del extracto, las que ya estaban, las nuevas y el saldo a fin de mes (el último del mes en orden cronológico, también si el banco pone lo nuevo arriba).
  - Veredicto: confirmado, nuevo, se completa, el extracto no cubre el mes entero (con la pista de ajustar el periodo), firmado y confirmado, o firmado con diferencias con «Ir a Cierre».
  - Con la cuenta elegida y el periodo cubriendo el mes entero, cuenta además lo que la app tiene de esa cuenta y ese mes y el extracto no trae (anotados a mano u otra cuenta).
  - Los meses anteriores al plan salen como «Historial»: sus movimientos entran (días de cargo, presupuesto por categorías), pero no hay partidas con reales.
  - Sin titulares nuevos.
- Novedades, `docs/rediseno/ESTADO.md` §2 y `BACKLOG_DEFINITIVO.md` (§0 y XDA-04 en §5.0).
- **Validación:**
  - `npm test` 6283/6283 (+2: veredictos por mes y mes pasado sin firmar frente a firmado), con `lint` y `typecheck` limpios.
  - E2E nueva de 13 meses inventados a 390 (`@safari`) y 1440 px: 2 de 2.
  - Batería completa de E2E y axe en local: 274 de 275.
    - La que falló, WP-43 (puente de previsión), **falla igual en `main`**. No fijaba el reloj y desde el 1/11 la previsión empieza en noviembre, no en octubre.
    - Se le fija la fecha (26/10/2026), como al resto, y pasa.

## Cierre de sesión — 31 de octubre de 2026 (382): #571 publicado antes del cierre; estado de backlog, plan y panel al día

- **Publicado #571** con el CI en verde (`verify` 13:31-14:08 UTC), fusionado en `main` (61dc980). Por decisión del hogar del 31/10 (opción A), sale antes de firmar octubre para poder importar Mediolanum en el cierre. Lleva tres cosas:
  - Importar lo copiado de la web del banco (381).
  - Plan › Mes con el diseño nuevo (380).
  - El dinero parado (379), que se enciende el 4/11 por fecha.
- **Despliegue:** el workflow de Pages de `main` arrancó a las 14:09 UTC (run 41208790644). Su resultado va en la entrada siguiente o en el registro del panel.
- **Avisos programados retirados:** el de fusionar #571 y el del 4/11 («publicar NIN-08 tras el cierre»); ya no hacen falta. Desuscrito de #571.
- **Estado al día:**
  - `BACKLOG_DEFINITIVO.md`:
    - §0, con la línea del 31/10.
    - §5.0: RD-C1 publicado, revisión el 14/11; XDA-03, «también lo copiado de la web».
    - §7: el cierre recomendado el lunes 2/11, con Mediolanum pegando la lista de su web.
  - `docs/rediseno/ESTADO.md` §2 y §8, `docs/ESTADO_TAREAS_Y_FASES.md` (WP-42), `docs/WP42_DISENO.md` §7 y el comentario de `funciones-en-prueba.js`.
  - `BACKLOG_STATUS.md` sin cambios: ninguna entrega E1-E26 cambia de estado.
- **Panel de seguimiento** (versión 13, regenerado porque el plan suma la fila RD-C1):
  - `wp/WP-42`: NIN-08 publicado; sigue aparcado, sin fondos traspasables ni aviso en Cierre/Hoy.
  - `plataforma/XDA-03`: hecho.
  - `plataforma/RD-C1`: alta, hecho.
  - Una entrada en `registro`.
- **Revisión mensual de Nielsen:** la última, el 15/10. Vence el 14/11.
- **Pendiente del hogar:**
  - Cerrar octubre, recomendado el lunes 2/11, con Mediolanum pegando su lista en «Texto de un PDF o de la web del banco».
  - Antes del cierre, el colchón en Ajustes y los tres intentos de Hoy (WP-02).
- **Validación de este cierre** (solo documentación y el comentario de `funciones-en-prueba.js`): `npm test` 6281/6281, con `lint` limpio.

## Cierre de sesión — 31 de octubre de 2026 (381): importar lo copiado de la web del banco (Mediolanum no da CSV, Excel ni PDF)

- **Hallazgo del hogar, la víspera del cierre:** Banco Mediolanum no exporta CSV ni genera PDF. El único camino es copiar la lista de movimientos de su web.
- **El campo «Texto de un PDF» pasa a «Texto de un PDF o de la web del banco».** El lector (`canonical-statement-lines.js`) entiende ahora tres formatos de web:
  - el «€» o «EUR» suelto, que cortaba los importes;
  - la fecha con el mes en letra, con año o sin él. Sin año se toma el de hoy (`options.today`, que pasa `extracto-pdf-ui.js`), y lo que caería en el futuro es del año anterior;
  - cada dato en su línea, con el saldo debajo del importe.
- **Con la forma real de la web de Mediolanum**, que pasó el hogar:
  - Cabecera con tabuladores y cada movimiento en cinco líneas: fecha, concepto, «-» de columna vacía, importe con «€» y saldo con «€». Lo más nuevo, arriba.
  - Se leen sus 8 filas, con el saldo cuadrando fila a fila. Solo hizo falta que el guion suelto de la columna «Estado» no se pegara al concepto.
  - Un guion delante de un importe sin signo se sigue tomando como signo menos.
  - Las pruebas usan cifras inventadas con esa forma: las del hogar no entran en el repositorio.
- `docs/XDA03_DISENO.md` §2b. Versiones `?v=20261031web1`.
- **Validación:** `npm test` 6281/6281 (+4); E2E de XDA-03 4 de 4, con la nueva de la web de Mediolanum (`@safari`).
- **Publicación (decisión del hogar del 31/10, opción A):** #571 se fusiona antes del cierre para que Mediolanum pueda importarse en él. Con él salen Plan › Mes nuevo (no se usa para cerrar) y «Dinero parado» (dormido hasta el 4/11).

## Cierre de sesión — 30 de octubre de 2026 (380): Plan › Mes con el diseño nuevo (RD-C1), listo para salir tras firmar octubre

- **Petición del hogar:** «mejorar las pantallas en su aspecto visual y UX; las diferencias entre Hoy y el resto son evidentes». Diagnóstico con capturas a 1440 y 390 px:
  - Solo cinco pantallas están rehechas (Hoy, Movimientos, Importar, Clasificar y Repaso); el resto solo cambió de tokens.
  - Conservan la tira de cinco cifras, el recuadro «Estado» y titulares de folleto.
  - En el móvil, Inversión mide 9.072 px de alto y Ajustes 31.705.
  - En Plan, la tabla medía 720 px dentro de 322 y escondía las cifras.
- **RD-C1 · Plan › Mes** (`views/plan-v2.js`, `docs/rediseno/ESTADO.md` §2), de `PlanMes.png`/`PlanMesDesktop.png`:
  - Cabecera «Plan», las seis pestañas de siempre segmentadas y el mes con flechas; sin la tira de cifras ni «Estado».
  - Sin asignar con la barra de destino, el ritmo del mes con la marca azul y lo que irá a ahorro.
  - Partidas con previsto · real · queda · ritmo, que en el móvil pasan a lista; las financiaciones, plegadas a una fila que lleva a Deuda.
  - Misma edición, mismo borrador y mismo pie de impacto. El importe se lee en español (`parseAmountField` en `handlePlanMesPlannedChange`), así que «3.000» son tres mil.
  - Sin un «Asignar» inventado: lo que sobra lleva a la escalera del próximo euro.
  - Con sobres, o con «Ver la tabla de siempre», vuelve la tabla de siempre.
  - En prueba como «Plan nuevo» (parte del diseño nuevo), con medidor y Novedades.
- **Arreglos de paso:**
  - La regla genérica `table { min-width: 1120px }` desbordaba la tarjeta.
  - El pie «Impacto del cambio» quedaba por debajo de las filas en el móvil (`z-index`).
  - Repintar con un campo enfocado lanzaba un segundo «change» a mitad del repintado (guardia de reentrada); el foco vuelve al mismo campo.
- **Versiones:** `app.js`, `tema-v2.css`, `funciones-en-prueba.js`, `medidor-utilidad.js` y `novedades.js` pasan a `?v=20261030planC1`, con los pines de las pruebas actualizados.
- **Validación:**
  - `npm test` 6277/6277 (+10 de `tests/redis-c1-plan-v2.test.cjs`, más los dos *stubs* de `p1-p7-plan-mes` al lector español).
  - E2E de C1 a 390 (`@safari`) y 1440 px: 2 de 2.
  - Batería completa en local, E2E y axe: 272/272 en 26 min. Incluye XGO-01, así que la superficie por defecto no cambia: el titular de folleto pasa a «Plan» y la tarjeta de presupuesto a «Partidas de …».
- **Publicación:** va en #571, que no se fusiona hasta que octubre esté firmado.

## Cierre de sesión — 30 de octubre de 2026 (379): ensayo final del cierre, y NIN-08 (dinero parado) listo para el 4/11

- **Ensayo final del cierre** (exploratorio, fuera del repositorio), con `main` tras #568, #569 y #570:
  - Reimportar el mes da «4 nuevos · 22 ya estaban».
  - 40 € de efectivo tecleados en Registrar se conservan al reimportar (real = banco 420,52 € + 40 €), y el real sin banco (50 €) también.
  - Octubre queda con 0 tareas, 0 descuadres y 0 huecos. «Firmar cierre» solo espera la sesión.
- **Panel de seguimiento** regenerado (versión 12) y registro con las entradas del 29 y el 30/10.
- **NIN-08 · dinero parado (WP-42)**, pedido por el hogar como «siguiente paquete del plan». **Construido y sin fusionar hasta el 4/11**, tras firmar octubre (condición aceptada por el hogar).
  - Motor `idleCash` en `canonical-next-euro.js`: el mínimo mensual de la previsión menos el suelo del colchón, a 3, 6 y 12 meses, y un comparador bruto, neto y neto al año sin elegir «el mejor».
  - Interfaz en `escalera-ui.js` (`#proxEuroParado`) con el botón «Repartir X € en la escalera».
  - En prueba, «dinero-parado», con interruptor propio y `encendidaDesde` el 4/11. WP-42 queda marcado `enPrueba: propio` en el plan.
  - Medidor de uso, Novedades (fechada el 4/11) y `docs/WP42_DISENO.md` §7.
  - Arreglado durante la revisión:
    - Los campos pasan a texto con coma, porque «2,5» no se podía escribir en un campo numérico.
    - La tabla pasa a lista: a 390 px solo enseñaba el producto, y en escritorio escondía el neto al año.
    - El foco vuelve a «Comparar» tras calcular.
    - Una variable llamada `window` hacía saltar la prueba de pureza del motor.
- **Hoja de la revisión posterior al cierre** (`docs/REVISION_POST_CIERRE_2026-11.md`): qué funciones en prueba se revisan el 2, 4, 7 y 12/11, su métrica y con qué criterio se decide, escrito antes de ver los datos. Con un hogar y un cierre, se apaga lo que molesta, se gradúa lo usado en el cierre y el resto se aplaza. Hoy nuevo no tiene línea base (WP-02), así que su cifra no se puede juzgar.
- **Validación:**
  - `npm test` 6267/6267 (+6), con `lint` y `typecheck` limpios.
  - En local, las E2E de NIN-08, WP-42, WP-47, XGO-01 y XGO-03: 8 de 8.
  - Accesibilidad (axe) de Deuda: 16 de 16.
  - Capturas a 1280 px (claro) y 390 px (oscuro).

## Cierre de sesión — 29 de octubre de 2026 (378): reales, banco + lo anotado aparte

- **Hallazgo (Claude, revisando el cierre):**
  - `applyMovementMappingsToActuals` (tras clasificar o importar) escribía el real de cada partida y mes abierto con la suma del banco, sin más.
  - Un real tecleado a mano que incluía algo fuera del banco (el súper: 80 € con tarjeta y 40 € en efectivo) quedaba en 80 €.
  - Y una partida que se quedaba sin movimientos al reclasificar conservaba el real viejo.
- **Decisión del hogar (29/10):** «Sumar banco + lo anotado aparte».
- **Cambio (`app.js`):**
  - `bankActualTotals` (la suma de siempre) y `mergeBankActuals` (pura).
  - Almacén `bank-actuals-applied` en `BACKUP_LOCAL_STORES` (copia y nube): la suma del banco aplicada por última vez a cada partida y mes.
  - Al aplicar el banco, lo anotado aparte = real actual − suma aplicada la última vez, y el real nuevo = banco nuevo + lo anotado aparte. Sea cual sea la pantalla en que el hogar cambió el real, se respeta.
  - La primera vez que el banco llega a un real tecleado antes, lo que pase de la suma del banco queda aparte (el tecleado era el total); si es menor, manda el banco.
  - Una partida que se queda sin movimientos conserva solo lo anotado aparte, o se queda sin real.
  - Los meses cerrados no se tocan.
  - Al abrir sin almacén, el punto de partida es el banco de hoy, en memoria: abrir o mirar la app no escribe nada (la E2E de WP-45 lo vigila y lo detectó en la primera versión).
  - `canonicalLedgerActuals` compara el extracto con la parte del banco del real.
- **A la vista:**
  - Registrar › Reales enseña «Banco X € + Y € anotado aparte» cuando hay algo aparte (`registrar-ui.js`, estilo en `calma.css`).
  - La guía del cierre (paso 5) lo explica.
  - Novedades y BACKLOG §0.
- **Pruebas:**
  - `tests/reales-banco-aparte.test.cjs`, 8 casos: real tecleado antes del banco, real menor que el banco, lo aparte se conserva al llegar más banco, reclasificar, partida sin movimientos, mes cerrado y real sin banco, punto de partida sin escribir, y el libro.
  - `tests/wp30-ciclos-tarjeta.test.cjs` corta el bloque nuevo.
  - E2E «Reales: banco + lo anotado aparte» (120 → 120; corregido a 95 y +30 de banco → 125; Registrar lo dice).
- **Validación:**
  - `npm test` 6261/6261, con `lint` y `typecheck` limpios.
  - En local, E2E de reales, clasificar, importar, cierre, movimientos, Registrar, duplicados, tarjetas y WP-45: 74 de 74, más la nueva.

## Cierre de sesión — 29 de octubre de 2026 (377): importar otra vez un extracto que se solapa cuenta solo lo nuevo

- **Hallazgo del ensayo (375):**
  - Al volver a importar el mes entero, la revisión decía «Importar 26 movimientos · 26 sin partida irán a la bandeja» cuando entraban 4.
  - `datosImportarDuplicateCandidates` excluye a propósito las filas idénticas a otras guardadas (misma identidad), y `mergeTransactions` las funde sin repetirlas. El resultado era correcto, pero los números no.
- **Cambio:**
  - `views/importar-v2.js` › `impV2Counts` cuenta `yaEstaban` (incluidas cuya `transactionIdentity` ya está guardada) y `nuevos`.
  - El botón dice «Importar N movimientos nuevos»; si no hay nuevos, «Importar (no hay movimientos nuevos)», que sigue sirviendo para tomar el saldo final.
  - La nota añade «N ya estaban en la app y no se repiten», y «sin partida irán a la bandeja» deja de contarlos.
  - `importar-extracto-ui.js` devuelve también `nuevos` y `yaEstaban`. El resultado dice «N movimientos nuevos importados · M ya estaban en la app y no se han repetido».
  - Sin filas repetidas, todo se lee como antes.
  - Versiones de los dos *scripts*. Novedades y BACKLOG §0.
- **Pruebas:**
  - E2E nueva «Importar otra vez un extracto que se solapa»: 3 movimientos y luego 5, con 2 nuevos, y la app queda con 5.
  - `tests/redis-a4-importar.test.cjs` gana los dos *stubs* que ahora usa la revisión.
- **Validación:**
  - `npm test` 6253/6253 y `lint` limpio.
  - En local, E2E de importar, extracto, A4, duplicados y captura: 34 de 34.

## Cierre de sesión — 29 de octubre de 2026 (376): el cierre solo de Chromium ya no tumba el CI

- **Problema:** Chromium se cae solo entre pruebas («SEGV_MAPERR 0x1b0» tras «InitializeSandbox() called with multiple threads in process gpu-process»), en el CI y en local; `--disable-gpu` no lo evita (entrada 373). La prueba siguiente fallaba al crear su contexto, antes de ejecutar nada. El 29/10 tumbó el primer intento de #567 y el de #568 (una prueba de Hoy, ajena al cambio).
- **Arreglo:**
  - Nuevo `tests/helpers/navegador-resiliente.cjs`, que cargan las cuatro *specs* de Playwright (`qa1`, `opt4`, `p4` y `e18`). Sobrescribe el `browser` del *worker* con un intermediario.
  - Al crear el contexto de una prueba, si el navegador ya está desconectado y el error es el de navegador cerrado, lo relanza **una vez** con las mismas opciones y deja un `::warning` con el título de la prueba.
  - **No reintenta pruebas:** un fallo dentro de una prueba sigue fallando, y un segundo fallo al relanzar sale tal cual.
  - Safari conserva su reintento (trampa 15). Los guiones que lanzan Chromium por su cuenta (`test:mobile-overflow`, Lighthouse) no cambian.
- **Prueba:**
  - E2E «Navegador que se cae entre pruebas», en serie: la primera cierra el navegador a propósito y la segunda abre la app.
  - Comprobado que sin el arreglo la segunda falla con el mismo error que en el CI («browser.newContext: Target page, context or browser has been closed»), y con él pasa.
- **Validación:**
  - `npm test`: 6253/6253, con `lint` y `typecheck` limpios.
  - En local: la E2E nueva y la de «solo bloquea el mes», 3 de 3.
  - El resto, en el CI.
- BACKLOG §0 y trampa 16 en §10.

## Cierre de sesión — 29 de octubre de 2026 (375): ensayo del cierre con historial, dos bloqueos más arreglados, y la guía se ve

- **Ensayo (pedido por el hogar):** recorrido exploratorio del 2/11 con Playwright y datos INVENTADOS como los reales. Está en el scratchpad de la sesión, no en el repositorio.
  - Historial de CaixaBank de marzo al 24/10 sin clasificar, y un real de octubre tecleado a mano en una partida sin banco.
  - El 2/11: importar el extracto de octubre entero (se solapa con lo ya importado), clasificar en la bandeja e ir a Cierre.
- **Lo que funcionó:**
  - Los duplicados se descartan: de 26 líneas entran 4.
  - El saldo final del extracto pasa a ser el declarado en «Real manual», y CaixaBank cuadra.
  - La bandeja clasifica por concepto todo el historial de una vez.
- **Bloqueo 1, huecos de saldo falsos (`canonical-ledger.js`):**
  - La continuidad ordenaba por `sourceRow`, que es la fila dentro de cada fichero. Con varios extractos de una cuenta (uno por mes, o el mes entero importado otra vez) mezclaba meses y se inventaba huecos. Dentro de un día, el CSV entra con la misma fila y en orden alfabético, y también los daba.
  - Ahora `chainByDate` ordena por fecha y, dentro de un día, por el orden que encadena los saldos; la orientación del fichero queda solo como desempate y como etiqueta en Conciliación.
  - En el ensayo pasó de 2 huecos (uno en octubre, que bloqueaba) a 0.
  - Tres unitarias nuevas en `tests/canonical-ledger.test.cjs`: varios ficheros, orden del día y un salto de verdad que se sigue viendo.
- **Bloqueo 2, un real a mano sin banco detrás (`views/cierre.js`):**
  - Daba «Diferencias banco/real» y bloqueaba la firma; solo se quitaba borrando el real, en contra de lo que dice la guía («avisa, no bloquea»).
  - Decisión del hogar: «Solo comparar si hay banco». `cierreBankActualDifferences` solo compara las partidas con movimientos clasificados del extracto ese mes.
  - `#conciliar` (el inventario) no cambia. Una unitaria nueva.
- **Pendiente visto en el ensayo (no bloquea, sin tocar):** «Importar 26 movimientos · 26 sin partida irán a la bandeja» cuando 22 ya estaban en la app. El resultado es correcto (entran 4), pero la revisión no dice cuántos son nuevos.
- **La guía se ve (pedido del hogar: «apenas se ve»):**
  - Plegada es una tarjeta con fondo y borde del color principal, icono, «Paso a paso», el título, una barra con lo marcado (`#cierreGuiaBarra`) y el botón «Abrir la guía» / «Plegar».
  - En el móvil, el botón ocupa todo el ancho. Revisada en capturas a 1440 px (claro y oscuro) y a 390 px.
  - Estilos en `calma.css`. La E2E de la guía comprueba que la barra avanza y el botón.
- **Validación:**
  - `npm test` en verde, 6253/6253 (+4), y `lint` limpio.
  - En local, las E2E de Cierre (guía, solo el mes, ensayo del 23/10, carta, sombra y plan B): 12 de 12, y la guía otra vez tras la prueba de la barra.
  - Accesibilidad (axe): 99 de 99.

## Cierre de sesión — 29 de octubre de 2026 (374): firmar un mes solo depende de ese mes

- **Hallazgo (Claude, en una captura del hogar):** con los datos reales, Cierre contaba como pendiente **todo el historial**. `renderCierre` pasaba a `reconciliationTasks` todos los movimientos sin clasificar, todas las diferencias entre banco y real, y todos los huecos de continuidad del libro. «Ninguna diferencia abierta» exige cero tareas, así que firmar octubre pedía clasificar antes cientos de movimientos de meses anteriores. Era inviable para el primer cierre real (1-3/11). El ensayo del 23/10 partía de cero movimientos y no lo podía ver.
- **Decisión del hogar (29/10):** «Solo el mes que cierras».
- **Cambio (`views/cierre.js`):**
  - `cierreTaskSourcesByMonth` reparte las fuentes entre el mes que se cierra y el resto: los movimientos por su mes, las diferencias por el de su línea y los huecos de saldo por el del movimiento donde aparecen.
  - Contadores, paso «Resolver diferencias», comprobaciones de la firma y evidencia (PDF/CSV) usan solo las del mes.
  - El descuadre del capital de deuda (D-2b) no tiene mes: va siempre con las del mes y sigue bloqueando.
  - `#cierreOtrosMeses`, bajo los contadores, dice cuántas tareas hay de otros meses y cuántos movimientos sin clasificar, que no impiden firmar, y enlaza a Movimientos.
  - Anteriores y posteriores cuentan igual: del 1 al 3 se cierra octubre y los movimientos de noviembre no bloquean.
  - El inventario completo de `#conciliar` no cambia.
- **Textos:** la guía del cierre (paso «Clasificad lo que falte») dice que solo bloquean los del mes. Novedades.
- **Pruebas:**
  - Dos unitarias en `tests/c1-c9-cierre-wizard.test.cjs`: el reparto por mes, con la deuda siempre en el mes, y el texto con miles agrupados.
  - La de forma de D-2b sigue el reparto nuevo.
  - E2E «Cierre · solo bloquea el mes que se cierra» con el reloj el 2/11: movimientos viejos sin partida no bloquean y se dicen aparte; uno de octubre sin partida sí bloquea.
- **Validación:**
  - `npm test` en verde, 6249/6249 (+2), con `lint` y `typecheck` limpios.
  - En local, Playwright de Cierre (la nueva E2E, el ensayo del cierre a 390 y 1440 px, la carta del mes y el aviso de deuda en la sombra): 9 de 9.
  - El resto, en el CI.

## Cierre de sesión — 29 de octubre de 2026 (373): lo nuevo nace encendido, y las siete funciones apagadas se encienden

- **Decisión del hogar (29/10):** «vamos a cambiar esta regla de "todo lo nuevo nace apagado", y reactiva lo que esté pendiente». Deja sin efecto el «nace apagada» de XGO-03 (`BACKLOG_DEFINITIVO.md` §4).
- **Cambio:**
  - `funciones-en-prueba.js`: cada función con interruptor propio lleva `encendidaDesde`. Sin elección guardada, está encendida, y su revisión cuenta desde ese día. Apagarla en Ajustes › Funciones en prueba queda guardado y manda.
  - Las siete que estaban apagadas (XPR-06, XDA-01, XUX-02, XPR-07, XDA-10, WP-18 y WP-17) llevan `encendidaDesde: "2026-10-29"`: **sus revisiones caen el 12/11**.
  - Panel de seguimiento: las de interruptor propio cuentan como encendidas salvo que su estado diga «apagada».
- **Superficie (GOV-02):** solo «Lo que la app te pide» añade un titular a lo que se ve sin datos (Ajustes, de 57 a 58). Entra con una excepción escrita en `docs/gobierno/superficie.json`, con fecha, qué y por qué; el techo base no se toca.
- **Pruebas:**
  - Las unitarias de las siete funciones dicen ahora «encendida de serie».
  - `tests/xgo03-funciones-en-prueba.test.cjs` gana una: toda función con interruptor propio tiene `encendidaDesde`, está encendida de serie y apagarla queda guardado.
  - `tests/xpr06-que-mueve-cada-dia.test.cjs` comprueba que la revisión cuenta desde `encendidaDesde`, que apagarla manda y que apagada no pide revisión.
  - Las siete E2E que recorren «apagada» y «encendida» empiezan con la función apagada (`empezarApagada`), como lo haría el hogar.
  - `tests/plan-seguimiento-sincronizado.test.cjs` cuenta los interruptores desde el catálogo.
- **Validación:** `npm test` en verde, 6247/6247 (+1). El Playwright completo en local (e2e y accesibilidad): 260 de 264; las 4 que fallan lo hacen al abrir el navegador («Target page, context or browser has been closed»), con el mismo cierre de Chromium que tumbó el primer intento del CI de #567 («SEGV_MAPERR 0x1b0» tras «InitializeSandbox() called with multiple threads in process gpu-process»), ajeno al cambio. El reintento del CI salió en verde. Con `--disable-gpu` el cierre se repite (probado en local el mismo día), así que no es esa la salida.

## Cierre de sesión — 29 de octubre de 2026 (372): la guía del cierre de mes, dentro de Cierre

- **Por qué:** el hogar eligió «preparar el cierre». Claude publicó una página con los pasos del cierre de octubre, y el hogar pidió tenerla en la app «como tutorial, para seguir así estos pasos en el cierre de cada mes».
- **Qué hace** (`cierre-guia-ui.js`; tarjeta plegable `#cierreGuia` arriba de Cierre):
  - «Guía del cierre de {mes}», con el mes que toca cerrar: del 1 al 3, el que acaba.
  - Nueve pasos, cada uno con su pantalla, un enlace y si bloquea la firma o solo avisa: sesión, extracto, clasificar, saldos en «Real manual», reales, valorar, conciliar, diferencias y firmar.
  - Plegado, «Si algo no cuadra»: seis atascos con lo que suele ser y qué hacer.
  - Las casillas se guardan por mes en ese dispositivo, así que cada mes empieza en blanco; se guardan seis meses como mucho.
  - **Del 1 al 3, con el mes sin firmar, sale abierta**; el resto del mes, plegada.
  - No comprueba nada por su cuenta: lo que bloquea ya lo comprueba «Antes de firmar», y la guía lo dice.
- **Gobierno:**
  - **No nace apagada.** La pidió el hogar para usarla, así que está en Funciones en prueba sin interruptor, con revisión a las dos semanas. Es una desviación consciente de la regla de XGO-03.
  - Medidor: abrirla cuenta como vista y marcar un paso, como acción.
  - **Superficie por defecto sin cambios:** plegada y sin h2/h3 dentro; la prueba XGO-01 sigue en verde.
  - Una línea en Novedades. Su almacén (`cierre-guia`) se excluye de la copia con motivo: es una ayuda de ese dispositivo.
- **Pruebas:**
  - `tests/cierre-guia.test.cjs` (4): los nueve pasos y cuáles bloquean, el mes por su nombre, las casillas por mes, el tope de seis meses, un almacén roto y que no tiene titulares.
  - E2E «Guía del cierre de mes» a 390 px (también en Safari) y 1280 px: plegada a mitad de mes; del 1 al 3, abierta con «octubre»; lo marcado sobrevive a recargar; el enlace lleva a Movimientos.
  - Accesibilidad de Cierre (axe), claro y oscuro: 7 de 7.
- **Validación:** `npm run verify` en verde, 6246/6246 (+4). E2E de Cierre, XGO-01 y el ensayo del cierre en Chromium: 20 de 20.
- La página suelta del cierre de octubre (artefacto privado) queda como copia; la guía de la app es la que vale cada mes.

## Cierre de sesión — 28 de octubre de 2026 (371): WP-17 · PR-1, siguiente paso de la cartera (en prueba, apagada)

- **Por qué:** el hogar eligió «siguiente paquete del plan» frente a la recomendación de Claude («preparar el cierre de octubre»). Solo quedaban dos paquetes del plan sin empezar, y los dos esperan algo del hogar: WP-21 (paquete Renta, que espera a WP-31) y WP-17 (que espera la política firmada). WP-17 es el más corto, y sus reglas se pueden construir sin datos del hogar.
- **Qué hace** (arriba de Inversión › Cartera, tarjeta «Siguiente paso de la cartera»): la cartera en una línea (valor, aportado, plusvalía y XIRR) y **una sola acción**, con su motivo y la regla que la origina; el resto, plegado. Orden fijo:
  1. valorar lo que lleva más de 35 días sin valor;
  2. lo que choca con la política firmada (cripto, apalancamiento);
  3. el reparto fuera de la banda: el de la política firmada o, sin ella, el de Rebalanceo con el umbral de 10;
  4. compensar plusvalías antes del 31/12, del 1/10 al 31/12, con plusvalías del año sin compensar y una posición en pérdidas;
  5. la política: sin firmar, cambiada o por revisar;
  6. la convicción sin confirmar en 12 meses.
- **Honestidad:**
  - **Nunca opera ni escribe** (una prueba lo comprueba).
  - Con «rebalancear primero con aportaciones», nunca propone vender. Una venta por reparto pide mirar antes el coste fiscal.
  - La acción fiscal cita la norma de recompra y dice que no es una recomendación de vender.
  - «Nada pendiente» dice qué ha mirado, no que la cartera esté bien.
- **Motor y pantalla:** `canonical-next-best-action.js` (puro) y `siguiente-paso-ui.js`. Reúne los hechos con los motores de siempre: frescura de WP-15, política de WP-39, reparto de IV6, compensación de FC3, candidatas de INV6 y convicción de I12.
- **Gobierno:**
  - Apagada en Funciones en prueba: la séptima. El plan la marca `"enPrueba": "propio"` y el panel la cuenta.
  - Medidor de vista y de acción seguida, y una línea en Novedades. Superficie por defecto sin cambios.
- **Fuera de este PR-1** (`docs/WP17_DISENO.md` §4):
  - «aportación pendiente», que necesita NIN-04;
  - la barra objetivo frente a actual y las tarjetas en el móvil;
  - que la banda de la política gobierne IV6.

  **Sin la política firmada (H-12), sus reglas no mandan.**
- **Pruebas:**
  - `tests/wp17-siguiente-paso.test.cjs` (8).
  - E2E «WP-17 · Siguiente paso de la cartera» a 390 px (también en Safari) y 1280 px: apagada no sale; encendida, «Vended unos 2.000 € de fondos» con su motivo; sin valorar, manda valorar y abre la hoja.
  - `tests/arq3-canonical-sin-consumidor-ui.test.cjs`: 115 → 116 motores, con su consumidor en `views/inversion.js`.
  - Captura a 390 px revisada.
- **Validación:** `npm run verify` en verde, 6242/6242 (+8). E2E de WP-17, WP-18, XGO-01 y XGO-03 en Chromium: 7 de 7.

## Cierre de sesión — 28 de octubre de 2026 (370): decisiones del hogar sobre sus tareas (sin cambios en la app)

- **H-03 no se hace** («dejamos los datos de ejemplo»): **WP-23 pasa a aparcado.**
  - Está todo construido y contrastado, pero sin datos reales no habrá lista con euros antes del 15/11, que era su «hecho cuando».
  - Se reactiva si el hogar teclea sus datos fiscales (unos 20 min); tiene sentido hasta mediados de diciembre.
- **H-22, hecha** por declaración del hogar. Su parte de anotar qué formatos da cada app del banco (paso 0 de XDA-02) no ha llegado por el chat.
- **H-05**, sigue para el 1/11.
- **WP-18 se enciende ya.** El interruptor está en Ajustes › Funciones en prueba del navegador del hogar; desde aquí no se puede. Su revisión de dos semanas cuenta desde ese día.
- **Simular el cierre de octubre con datos estimados y reabrirlo**:
  - **Es posible, pero solo desde la app y con la sesión del hogar.** Fuera de los días 1-3, «Cerrar mes» propone el mes en curso, y «Reabrir» existe. Las dos cosas exigen sesión iniciada y sincronizada, y quedan firmadas en el historial de la nube.
  - **No desbloquea métricas:** WP-09, WP-12, WP-46 y WP-18 esperan datos reales a propósito. Lo que sí da es un ensayo del recorrido con los datos del hogar antes del 1/11.
- Panel de seguimiento al día (H-03, H-22, WP-23 y el registro). `docs/ESTADO_TAREAS_Y_FASES.md` y `BACKLOG_DEFINITIVO.md` §0, al día.
- **Validación:** `npm run verify` en verde, 6234/6234 (solo cambia documentación).

## Cierre de sesión — 28 de octubre de 2026 (369): las rentabilidades de Cartera, con el formato de la app

- **Por qué:** con WP-18, Inversión › Cartera enseñaba dos formatos a la vez: la tarjeta nueva decía «+43,1 % al año» y la lista de al lado, «XIRR +43.13% anual». Es la deuda de `docs/rediseno/ESTADO.md` §5 («se arreglan en origen»), aquí solo para Cartera.
- **Cambio:**
  - `app.js`: `iv2Num` y `iv2Pct` (coma decimal, un decimal, espacio antes de «%», sin «-0»).
  - `iv2XirrLabel` dice «XIRR +43,1 % al año». La plusvalía de cada posición, la de la cartera y la de «Vende esta primero» pasan a «(13,8 %)».
  - El índice de referencia, a «(7 % al año)».
  - **De paso, una frase mal construida:** «queda por debajo del índice declarado por -2.3 puntos» pasa a «por 2,3 puntos».
  - `aportado-ui.js` usa el mismo `iv2Pct`.
  - Versiones de `app.js` y `aportado-ui.js` en `index.html`, y una línea en Novedades.
- **Siguen con el formato viejo, fuera de Cartera:** la XIRR citada en el simulador de liquidez ociosa (`app.js`) y en el coste de oportunidad de Partidas (`partidas-ui.js`). Anotado en `docs/WP18_DISENO.md` §5.
- **Pruebas:** `tests/iv2-app-integracion.test.cjs` gana una: el formato con cifras, el motivo cuando no es calculable, sin «-0», y que los patrones viejos de Cartera ya no están. Las E2E de Cartera (WP-15, WP-18, WP-46 y el kit de gráficos) salen en verde: 12 de 12.
- **Validación:** `npm run verify` en verde, 6234/6234 (+1). **Tropiezo, corregido antes del push:** la primera validación completa dio 34 fallos.
  - **Causa 1, la versión de `app.js`:** se fija literal en 27 ficheros de pruebas, que se actualizan juntos como en cada cambio de versión.
  - **Causa 2, el gráfico de Cartera:** `tests/i9-grafico-cartera.test.cjs` carga `iv1PositionChartRowsHtml` suelta y ahora también necesita `iv2Num`/`iv2Pct`.
  - **La lección:** antes de dar por bueno un cambio en `app.js` se pasa la batería entera, no solo las pruebas de la pantalla.

## Cierre de sesión — 28 de octubre de 2026 (368): Safari reintenta una vez en el CI, y lo que falló queda escrito

- **Por qué:** en un día fallaron de vez en cuando tres pruebas distintas que solo corren en WebKit, el motor del Safari del iPhone:
  - el ensayo del cierre de octubre, en #559;
  - el interruptor del diseño nuevo, en `main` tras #560 (run 1215);
  - el foco al terminar el Repaso semanal, en el primer relanzamiento de #562.

  Las tres pasaron en otras ejecuciones del mismo código. Aquí no se pueden reproducir, porque no se instala WebKit, y cada fallo costaba unos 45 min de CI. #562, que solo tocaba el panel, necesitó tres intentos; el segundo cayó además por un cierre de Chromium (SIGSEGV).
- **Decisión del hogar (28/10):** «1 reintento solo en Safari», sobre la opción recomendada. Deja sin efecto, solo en eso, el «bloquea a la primera» de P14 (19/10).
- **Cambio (sin cambios en la app):**
  - `playwright.config.cjs`: el proyecto `safari` lleva `retries: process.env.CI ? 1 : 0`. En local no reintenta, y el resto de proyectos tampoco.
  - `.github/workflows/pages.yml`: si Safari pasa tras reintentar, lo que vio Playwright en el intento fallido (`error-context.md`) se escribe en el registro, con un aviso «Safari intermitente» en el PR.
  - Dos fallos seguidos siguen bloqueando.
  - Trampa 15 en `BACKLOG_DEFINITIVO.md` §10 y nota en `docs/rediseno/ESTADO.md`. **Ese aviso es trabajo:** se busca su causa, no se ignora.
- **Prueba:** `tests/ci-informe-playwright.test.cjs` gana una. Exige que solo `safari` reintente y solo en el CI, y que el paso escriba el intento fallido.
- **Validación:** `npm run verify` en verde, 6233/6233 (+1).
- **Pista sin resolver:** el fallo del Repaso puede ser real en el iPhone. Al terminar el repaso desde Hoy, el foco del teclado debería volver al primer botón de Hoy, y en WebKit a veces se queda en ningún sitio. No afecta al uso con el dedo. Queda para cuando el registro del reintento diga más.

## Cierre de sesión — 28 de octubre de 2026 (367): el panel cuenta también las funciones en prueba de los paquetes

- **Por qué:** al anotar WP-18 en el panel de seguimiento salió un hueco. El indicador «Funciones en prueba apagadas» solo miraba las filas del §5.0, así que seguía diciendo 5 cuando, con «Aportado frente a valor», ya son 6.
- **Cambio (sin cambios en la app):**
  - `docs/plan/plan-definitivo.json`: WP-18 lleva `"enPrueba": "propio"`.
  - `docs/plan/panel-seguimiento.html`: suma los paquetes marcados así. Están apagados mientras su estado no diga `prueba: "encendida"`.
  - `BACKLOG_DEFINITIVO.md` §12 explica la regla.
- **Prueba:** `tests/plan-seguimiento-sincronizado.test.cjs` gana una. Cada interruptor propio del catálogo de `funciones-en-prueba.js` (hoy 6) tiene que estar marcado en una fila del §5.0 o en un paquete, o el panel diría de menos. Comprobado en el panel generado: «6 · XPR-06 · XDA-01 · XUX-02 · XPR-07 · XDA-10 · WP-18», sin errores.
- **Validación:** `npm run verify` en verde, 6232/6232 (+1).

## Cierre de sesión — 28 de octubre de 2026 (366): WP-18 · PR-1, aportado frente a valor y TWR (en prueba, apagada)

- **Por qué:** el hogar pidió seguir con todo lo que no dependa de él. WP-18 (NIN-03, Ola 3) tenía cumplida su dependencia (WP-15, la hoja de valoración) y se puede construir sin datos del hogar. Nace apagada, así que no carga la semana del cierre de octubre ni arranca ninguna revisión.
- **Qué responde** (Inversión › Cartera, tarjeta «Aportado frente a valor», debajo de «Valoración de la cartera»):
  - «De cada 100 € de vuestra cartera, X los pusisteis vosotros e Y los ganó el mercado». En pérdidas, cuánto se ha llevado el mercado y qué % de lo puesto.
  - **La rentabilidad ponderada por tiempo (TWR)**, lo que hizo el mercado, junto a la XIRR de siempre, lo que ganó vuestro dinero. Cada una con su explicación.
  - Plegado, el detalle por posición: lo que costó, el valor, la TWR y la XIRR.
- **El cálculo** (`canonical-portfolio-valuation.js`, puro; `docs/WP18_DISENO.md`):
  - Encadena los tramos entre dos fechas con valor: el alta de cada posición, su valor declarado y las valoraciones de la hoja (a igual fecha manda la hoja).
  - Dentro de un tramo, cada aportación o venta cuenta por los días que estuvo invertida (Modified Dietz), porque la app no tiene el valor el día de cada flujo. La pantalla lo dice.
  - **Con menos de dos fechas con valor, «datos insuficientes»:** ninguna cifra, y un botón a «Actualizar valoración».
  - **Solo se anualiza con un año o más.** Antes, la TWR es la del periodo, y la tarjeta avisa de que entonces no se compara directamente con la XIRR.
  - En la cartera, una posición no valorada un día cuenta con su último valor, y la tarjeta dice cuántas veces pasa.
- **De paso:** la nota de la XIRR de Cartera (`app.js`) decía que la TWR «exige valoraciones intermedias que esta app no registra». Desde WP-15 sí las registra; ahora dice dónde está la TWR.
- **Gobierno:** apagada en Funciones en prueba (XGO-03, «Aportado frente a valor»), con medidor (XGO-02: vista y la acción de ir a valorar) y una línea en Novedades. No cambia la superficie por defecto (GOV-02): la tarjeta está oculta mientras la función esté apagada.
- **Lo que no hace este PR-1:** el gráfico de aportaciones acumuladas frente al valor (PR-2, con el kit de gráficos, solo si la tarjeta se usa); una TWR exacta (pediría el valor de cada posición el día de cada aportación); cambiar el formato viejo de la XIRR («+43.13%») en el resto de Cartera, deuda conocida de `docs/rediseno/ESTADO.md` §5.
- **Pruebas:**
  - `tests/wp18-aportado-twr.test.cjs` (6, con cifras calculadas a mano): un flujo al final del tramo no cuenta como mercado; la TWR no depende de cuándo se aportó; no se anualiza antes de un año; sin dos puntos no hay cifra; la cartera arrastra y lo cuenta; el reparto en ganancias y en pérdidas.
  - `tests/iv2-app-integracion.test.cjs`: la frase antigua ya no está.
  - E2E «WP-18 · Aportado frente a valor» a 390 px (también en Safari) y 1280 px: apagada no sale; encendida, 82 y 18 de cada 100, «+29,6 % del 1 ene al 1 oct», la XIRR «al año», el aviso de que no se comparan directamente, el detalle por posición con su TWR y su XIRR, sin desbordar; sin dos fechas con valor lleva a la hoja de valoración.
- **Validación:** `npm run verify` en verde, 6231/6231 (+6), más lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright completo en local (Chromium): 262 de 263; el que falló era el arranque del navegador en la prueba de contraste de WP-32 y pasa relanzado solo (2 de 2).
- **Falta del hogar:** encenderla en Funciones en prueba cuando quiera, y valorar la cartera en el cierre del 1-3/11. **Si la posición tiene fecha de alta, con esa valoración ya sale la primera TWR.** El «≥ 3 valoraciones» del plan era para que la cifra signifique algo, no para que exista.
- **Tensión con la recomendación del 27/10** («ninguna función nueva hasta el cierre de octubre»): esta nace apagada y no pide nada al hogar hasta que la encienda, así que no compite con el cierre. Encenderla puede esperar a después del 3/11.

## Cierre de sesión — 28 de octubre de 2026 (365): las dos pruebas intermitentes del CI dicen por qué fallan

- **Por qué:** el hogar pidió seguir con todo lo que no dependa de él. Lo primero era el CI: dos pruebas en navegador fallan de vez en cuando, cada vez cuestan un relanzamiento de casi una hora y, en `main`, bloquean el despliegue.
  - **WP-40 (la CIRBE), en Chromium:** «element is not stable» durante 120 s al pulsar «Añadir fila». Ha fallado en #511 el 16/10, en #553 el 27/10 y en `main` tras #558 (run 1211).
  - **El ensayo del cierre de octubre, en WebKit:** tras «Importar 5 movimientos», el diálogo de confirmar no se abre. Falló en #559 y pasó al relanzar.
- **Lo que se probó, sin reproducirlo:**
  - WP-40 en local, 16 de 16 en verde. Un primer «12 de 12 en rojo» era el navegador: el Playwright del proyecto esperaba otra versión de Chromium (trampa 14, §10 del backlog).
  - Con la CPU ×6, con y sin desplazamiento suave (`scroll-behavior: smooth` en `styles.css`): el clic llega en 1-2 s.
  - Midiendo durante 5 s tras rellenar el formulario: ninguna mutación del DOM y ningún movimiento del botón. Tampoco hay bucle de repintado con la tarjeta de revisión del tipo, que observa la tabla de contratos.
  - WebKit no se puede instalar aquí.
- **Decisión:** sin la causa, no se toca la app ni la configuración global (emular `reduced-motion` habría sido una conjetura). En su lugar, **diagnóstico**:
  - `tests/helpers/pulsar-o-explicar.cjs`: `pulsar(page, selector)` hace el mismo clic. Si no puede en 20 s, mide durante 1,5 s y escribe en el error si el botón se movía (cuántas cajas distintas), qué zonas de la página se repintaban, si la página se desplazaba, dónde estaba el foco, qué diálogos había abiertos y los últimos clics y cambios del documento (`registrarEventos`, en fase de captura).
  - No reintenta ni alarga ningún tiempo: un fallo de verdad sigue fallando.
  - Lo usan los tres clics de «Añadir fila» de WP-40 y la confirmación del ensayo, que registra los eventos antes de pulsar «Importar».
  - Comprobado forzando el fallo: con un botón que se mueve en cada fotograma, «cajasDistintas: 50» y la zona que se repinta; con uno que no existe, «no existe».
- **Pruebas:** `tests/ci-informe-playwright.test.cjs` gana una (los cuatro clics pasan por el ayudante y este no reintenta). WP-40 y el ensayo del cierre, a 1280 y 390 px en Chromium: 12 de 12.
- **Validación:** `npm run verify` en verde, 6225/6225.
- **Siguiente:** con el próximo fallo de cualquiera de las dos, el registro del CI dirá la causa y se arregla de verdad.

## Cierre de sesión — 27 de octubre de 2026 (364): WP-23, el tramo autonómico de vivienda contrastado

- **Por qué:** era el punto 2 del plan aprobado («ok al plan»). El parámetro de vivienda de la campaña fiscal era el único de los cinco sin contrastar: faltaba el tramo autonómico de la comunidad del hogar. El hogar la dio por el chat; como el 23/10, **no se escribe en el repositorio**, que es público.
- **Contraste (27/10/2026)**, con el mismo método y el mismo límite que el 23/10: a través del buscador, porque el entorno no abre la sede de la AEAT ni el BOE.
  - **La regla**, en el manual de ayuda de Renta 2025 (anexo de la deducción por inversión en vivienda habitual): tramo estatal del 7,5 % y, en el autonómico, el porcentaje aprobado por la comunidad (art. 46 de la Ley 22/2009) o, si no aprobó ninguno, el 7,5 % (art. 78 LIRPF en su redacción a 31/12/2012).
  - **La comunidad del hogar no tiene porcentaje propio** para el régimen transitorio entre sus deducciones autonómicas del Manual práctico de Renta 2025 (parte 2). Una guía secundaria da el mismo 7,5 % + 7,5 %.
  - **Resultado:** 15 %, el valor que ya usaba el motor. **Ninguna cifra cambia.**
  - **Lo que no se pudo hacer:** leer entero el texto refundido autonómico.
- **Cambio:**
  - `canonical-year-end-tax.js`: vivienda pasa a `verified: true`, contrastado el 27/10, con la regla como fuente y sin `pending`. Los cinco parámetros de la campaña quedan contrastados.
  - La pantalla deja de decir «Pendiente de contrastar» en vivienda.
  - `docs/WP23_DISENO.md` §10 al día.
  - Una línea en Novedades.
- **Pruebas:** `tests/fis1-campana-fiscal.test.cjs` ahora exige:
  - los cinco parámetros contrastados, con su fecha;
  - que la fuente de vivienda explique el 15 % (7,5 % + Ley 22/2009);
  - **que no nombre ninguna comunidad autónoma**;
  - que la tarjeta de ejemplo no diga «Pendiente de contrastar» y sí «Contrastado el 27 de octubre de 2026».
- **Validación:** `npm run verify` en verde, 6224/6224 (las pruebas fiscales cambian sus aserciones, no su número), más lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
- **WP-23 sigue en curso:** falta H-03, los datos fiscales del hogar en la app, vencida desde el 20/10. Sin ellos la campaña solo enseña el ejemplo. Lista con euros antes del 15/11 (fecha del hito, 14/11).
- **Hallazgo para la Renta, confirmado en la fuente:** la deducción autonómica del 25 % sobre el exceso de intereses de la hipoteca variable respecto al Euribor de diciembre de 2022 existe en la comunidad del hogar (ficha de la AEAT, manual 2025, parte 2). Sigue fuera de esta campaña porque se pide en la Renta. Es candidata a WP-21, a decidir por el hogar.

## Cierre de sesión — 27 de octubre de 2026 (363): el panel de seguimiento ve el §5.0 y lo que la curva no veía

- **Por qué:** en la revisión de estado de esta sesión (modo Inicio), el panel solo contaba los 53 paquetes WP de la línea base del 3/10. Las 24 filas del §5.0 (rediseño y séptima auditoría, 33 PR desde el 18/10) no aparecían en ninguna parte, y el avance construido llevaba quieto desde el 21/10. Para decidir con él, el panel se quedaba corto en lo construido y no decía nada de lo que frena: funciones apagadas y tareas del hogar vencidas. El hogar aprobó el plan («ok al plan, empieza por el punto 1»).
- **Cambio, sin tocar la app:**
  - `docs/plan/plan-definitivo.json` gana `plataforma`: las 24 filas del §5.0 con su número, qué, origen, decisión del hogar y, si están en Funciones en prueba, si son pantalla del diseño nuevo (con fecha de revisión) o interruptor propio.
  - El panel (`docs/plan/panel-seguimiento.html`) las enseña en una pestaña nueva, «Rediseño y plataforma», con estado, PR, fin, estado en prueba (apagada, encendida, graduada, retirada), nota e historial, editables como los paquetes. Su estado vive en la base del panel (colección `plataforma`).
  - **Fuera de la línea base:** no suman a la curva ni al avance construido. Meterlas movería la línea base, y eso lo decide el hogar.
  - **Segunda fila de indicadores:** entregas del §5.0 hechas y PR fusionados, funciones en prueba apagadas (su revisión no empieza hasta encenderlas) y tareas del hogar vencidas (también en la pestaña «Tareas del hogar»).
  - El bloque «En marcha» deja de contar contra el límite de 3, que el hogar levantó el 26/10.
- **Estado inicial del §5.0**, tomado del backlog y de `git log`: 15 de 24 hechas, 8 esperando al hogar (XDA-02, XDA-04, XDA-03 y XDA-05 por su segundo PR; XDA-01, XUX-02, XPR-07 y XDA-10 por encenderlas) y 1 propuesta (RD-COB2). 5 funciones apagadas: XPR-06, XDA-01, XUX-02, XPR-07 y XDA-10.
- **Revisión de estado, con números del panel:** construido 64 % (87 de 136,75 sesiones) frente al 17 % de la línea base a hoy; comprobado 0 %; ninguna lectura de métricas. H-04 (revisión de salida de la Ola 1) marcada como hecha el 23/10, con las decisiones de ese día como prueba. H-03 (datos fiscales) vencida desde el 20/10: es la que más euros mueve antes del 31/12 (WP-23, lista el 14/11).
- **Recomendación de Claude, anotada en el backlog §1:** ninguna función nueva hasta el cierre de octubre (H-22 el 31/10, H-06 del 1 al 3/11) y las revisiones de Funciones en prueba del 2/11, el 4/11 y el 7/11.
- **Backlog:** §0 con esta entrada; §1.3 ya no dice que siga la regla de parada ni el límite de 3; §12 explica la pista fuera de la línea base y el id de documento de las filas del §5.0 (`RD-A1…A3` → `RD-A1-A3`).
- **Pruebas:** `tests/plan-seguimiento-sincronizado.test.cjs` gana una: el §5.0 del backlog y `plataforma` tienen las mismas filas con el mismo número. El panel se comprobó en Chromium con una base simulada a partir del estado real: 1280 px en claro y 390 px en oscuro, sin errores y sin desplazamiento horizontal.
- **Validación:** `npm run verify` en verde, 6223/6223. La primera pasada falló en 8 pruebas de build y de Playwright porque el contenedor no tenía instaladas las dependencias (`esbuild`); tras `npm ci`, todo en verde. Tras integrar `main` (#557, XGO-01 · PR-3, de otra sesión, que también numeró su entrada como 362: esta pasa a 363), otra vez en verde: 6224/6224.
- La revisión mensual de Nielsen no vence hasta el 14/11.

## Cierre de sesión — 27 de octubre de 2026 (362): XGO-01 · PR-3, el asistente «Importar extracto» sale de `app.js`

- **Por qué ahora:** `app.js` estaba en 33.154 líneas con el techo en 33.259 (ARQ-4). Quedaban 105 líneas de margen, y cada entrega de hoy gastó una o dos. La siguiente función que necesitara tocar `app.js` habría chocado con el techo, como pasó antes del desalojo del 20/10. El hogar volvió a pedir lo siguiente que no dependa de él, y esto no depende de nadie ni cambia nada que se vea.
- **Qué se mueve, tal cual y sin cambiar una coma:** el asistente de importar extracto en cuatro pasos (V4-4, R-8), con 845 líneas contiguas: 46 funciones, sus 6 constantes y las dos variables de la sesión (`datosImportarSession`, `datosImportarLastResult`). Va al nuevo `importar-extracto-ui.js`, que se carga con `defer` antes que `app.js` y comparte su ámbito global, como `partidas-ui.js`. Solo declara cosas: nada se ejecuta al cargarse. Lo usan Registrar › Importar extracto, la vista v2, el buzón y el texto de un PDF, y ninguno cambia.
- **El riesgo propio de este PR, y su freno:** el bloque declara `let` y `const` de nivel superior. Un `app.js` viejo en la caché HTTP (10 minutos en GitHub Pages) junto al script nuevo declararía dos veces lo mismo, y el navegador rechazaría `app.js` entero: la app no arrancaría. El service worker no corre ese riesgo, porque precarga todo el shell junto y con `cache: "reload"`. Para el resto, `app.js` cambia de `?v=` (estaba fijo desde el 2/10): 26 pruebas anclaban la versión vieja y se actualizan a la nueva sin ningún otro cambio.
- **Techo:** `app.js` 33.154 → 32.296 líneas; el techo baja por el trinquete del hogar (P7: lo que quede + ~130), de 33.259 a **32.426**.
- **Pruebas:**
  - `tests/xgo01-sin-funciones-duplicadas.test.cjs` gana una: las funciones y variables están en el fichero nuevo y no en `app.js` (ni declaradas dos veces), el fichero solo declara, se carga antes que `app.js` y `app.js` lleva la versión nueva.
  - `tests/helpers/codigo-app.cjs` suma el fichero a `FICHEROS_APP`.
  - `tests/xda04-cobertura.test.cjs` leía `app.js` sin el ayudante y pasa a usarlo, sin cambiar ninguna comprobación.
- **Validación:** `npm run verify` en verde, 6223/6223 sobre `main` con #556 ya fusionado. Playwright (e2e + a11y + perf-screens): 261/261 en verde (17,6 min) antes de #556; tras juntarlo, las 15 e2e de importar (XDA-02, Importar v2, XDA-03, XDA-04, ensayo del cierre) en verde. Proyecto `safari` con Chromium emulando el iPhone: 20/20.

## Cierre de sesión — 27 de octubre de 2026 (361): lo que vio Playwright al fallar, en el registro del CI, y el primer fallo que deja ver

- **Por qué:** hoy han fallado en el CI dos pruebas ajenas al PR en curso: WP-40 (la CIRBE, «element is not stable» durante 120 s) en #553 y XDA-02 (Importar en un toque, en WebKit) en #555. Las dos pasaron al relanzar el job y en local no se reproducen (WP-40: 8 de 8 con 4 en paralelo). Sin ver qué había en pantalla, la causa no se puede saber. Y el artefacto con trazas y capturas (P5) no siempre se puede descargar: desde la sesión de desarrollo, el proxy bloquea el almacenamiento donde GitHub lo guarda.
- **Cambio:** un paso nuevo en `.github/workflows/pages.yml`. Solo corre si algo ha fallado y va después de subir el artefacto. Escribe en el registro del CI el `error-context.md` de cada prueba que falla: la página como árbol accesible, con los datos inventados de las pruebas. Va plegado por prueba (`::group::`), con un tope de 60.000 caracteres por fichero, y sin `test-results/` no hace nada.
- **Lo que no hace:** no reintenta pruebas, no cambia umbrales ni toca pruebas. La próxima vez que falle una de estas dos, la causa quedará en el registro y se podrá arreglar en lugar de relanzar.
- **Primer uso, en el propio CI de este cambio:** XDA-02 volvió a fallar en WebKit (segunda vez, ahora en #556), y esta vez el registro trajo la página. La prueba agotó sus 60 s sin error propio y con la página aún en Importar: se quedó parada en `page.goto("/index.html#movements")`, un cambio de solo ancla sobre una entrada de historial creada con `pushState`. El fallo de #555 (la revisión oculta tras volver a Movimientos) pasa por el mismo paso. Se probó la otra explicación, que la app atendiera tarde el cambio de ancla: retrasando el `hashchange` 400 ms en Chromium la prueba pasa igual, así que esa queda descartada. **Arreglo en la prueba, no en la app:** se vuelve a Movimientos cambiando el ancla desde la página (`location.hash`), como hace un enlace de la app, y se espera a que la vista esté activa (`activeViewId`) y visible antes de pulsar. El WebKit real solo lo confirmará este CI: en esta máquina no se puede descargar.
- **WP-40 (la CIRBE)** no se ha vuelto a ver. Si vuelve, el registro dirá qué se movía.
- **Pruebas:** `tests/ci-informe-playwright.test.cjs` gana una (el paso existe, solo en fallo, entre la subida y la medición informativa, con tope y plegado). El paso se probó en local con y sin resultados.
- **Validación:** `npm run verify` en verde, 6222/6222. XDA-02 en local: 6/6 en e2e, 10/10 repetida, y el proyecto `safari` con Chromium imitando el iPhone, 20/20.

## Cierre de sesión — 27 de octubre de 2026 (360): XDA-10 · PR-1, antes de decidir (en prueba, apagada)

- **Por qué esta:** el hogar volvió a pedir lo siguiente que no dependa de él. De las cinco propuestas sin puerta del grupo «Siguiente», XPR-07 ya estaba hecha y XDN-03 no vale nada hasta que el hogar rellene y firme su política. XDA-10 es de esfuerzo S, sin puerta, y se apoya en motores que ya existen (WP-45).
- **Motor** `canonical-decision-freshness.js` (puro): `check({margin, inputs})` mira la edad de cada dato que entra en un veredicto y, con lo que puede haberse movido, dice si le da la vuelta (`yes`), si no (`no`) o si no se sabe (`unknown`). Como mucho tres datos, primero los que le dan la vuelta.
- **Reglas de honestidad:**
  - Un dato sin fecha (saldos calculados por calendario) no se da por fresco: «no sé cuánto han podido moverse».
  - «Hasta» es la estimación de WP-45 (gasto diario × días, con tope), no un dato propio, y la línea lo dice.
  - Esa estimación mide lo que ha podido **salir**. Sirve para un veredicto a salvo, que se volvería alerta si sale dinero. Una **alerta** solo cambia si ha **entrado** dinero, y eso no se estima: su margen queda «sin saber» y la línea dice «conviene actualizar… y eso no lo estimo». La primera versión trataba la alerta igual que el veredicto a salvo; se vio al probarla en pantalla con un importe que dejaba el colchón por debajo del suelo y se corrigió.
  - El veredicto se enseña igual: la línea va debajo y no lo cambia.
- **En pantalla:** una línea «Antes de decidir…» bajo el veredicto del guardarraíl de colchón (DLX1), en los dos simuladores que lo usan: amortizar una deuda (AP1) y la llamada de garantía del Lombard (APX3). El guardarraíl de cancelar una deuda (DEB-15) es otro y queda para el PR-2. Con enlace «Actualizar saldos» cuando el dato puede darle la vuelta o no se sabe. Con los saldos al día (menos de 4 días, el umbral de WP-45) no sale nada. **Nace apagada** en Funciones en prueba («Antes de decidir»). Una línea en Novedades.
- **Lo que no hace este PR-1, frente a la ficha:**
  - **El Euribor** de los simuladores de deuda, el guardarraíl de cancelar una deuda (DEB-15) y los simuladores de inversión y escenarios: PR-2.
  - **Por cuenta** («el saldo de CaixaBank»): la app guarda una sola fecha para todos los saldos, así que dice «los saldos».
  - **La sensibilidad de PV6:** aquí no hace falta; el margen del guardarraíl (lo que queda por encima del suelo) ya es la sensibilidad exacta de ese veredicto a los saldos.
  - **Medir la métrica** (decisiones tomadas con datos frescos): el medidor solo cuenta las vistas.
- **Conexión:** `dlx1GuardrailHtml`, en `app.js`, pide la línea al pintar el veredicto (+1 línea: 33.154 de 33.259). El recuento de motores de `arq3` pasa de 114 a 115.
- **Pruebas:** `tests/xda10-antes-de-decidir.test.cjs` (5) y la e2e «XDA-10 · Antes de decidir» a 390 y 1280 px en el simulador de amortizar: le da la vuelta, alerta sin saber, no la cambia y saldos de ayer. La de 390 px también corre en Safari.
- **Validación:** `npm run verify` en verde, 6221/6221. Playwright (e2e + a11y + perf-screens): 261/261 en verde (17,2 min). Proyecto `safari` con Chromium emulando el iPhone: 20/20.

## Cierre de sesión — 27 de octubre de 2026 (359): XPR-07 · PR-1, el arreglo más barato para un descubierto (en prueba, apagada)

- **Por qué esta:** el hogar volvió a pedir lo siguiente que no dependa de él. En el grupo «Ahora» no queda nada sin puerta. En «Siguiente» (ene-mar 2027 en la auditoría) hay cinco propuestas sin puerta: XDN-03, XPR-07, XDA-10, XUX-04 y XUX-05. Las dos de valor alto son XDN-03 y XPR-07. XDN-03 (política de deuda) no vale nada hasta que el hogar la rellene y la firme; XPR-07 da valor sola con los datos que ya hay.
- **Motor** `canonical-overdraft-fix.js` (puro):
  - `findDeficit`: con la trayectoria «según el plan» de la banda de caja y el suelo, el primer día por debajo, el punto más bajo desde ahí y cuánto falta.
  - `levers`: solo las palancas con dato, y dice cuáles faltan.
  - `solve`: hasta tres arreglos, del más barato al más caro. A igual coste, el que menos colchón gasta.
- **Palancas de esta entrega:**
  - **Gasto que el hogar marcó como discrecional** en «Previsión en capas» (WP-35), con coste 0 €. Solo cuenta la parte que caería entre hoy y el punto más bajo, mes a mes y en proporción a los días.
    - La primera versión cogía todo el discrecional del mes del cruce. A 27 de octubre eso proponía aplazar un gasto de octubre que ya había pasado. Se vio al revisar la tarjeta en pantalla y se corrigió.
  - **Aceptar bajar del suelo:** 0 € de coste, pero dice en cuánto queda el colchón.
  - **Línea de crédito de emergencia (Ajustes):** con sus intereses a 3 meses, el mismo cálculo de siempre.
- **Lo que no hace, dicho en la tarjeta:**
  - **Mover dinero entre cuentas:** la previsión es de la liquidez total; hará falta la previsión por cuenta (XPR-05).
  - **Aplazar un cargo de tarjeta:** hará falta su TAE real (WP-41).
  - **Hacer nada:** solo enseña.
  - **Medir la métrica de la ficha** (descubiertos resueltos antes de su fecha): el medidor solo cuenta las vistas.
- **En pantalla:** tarjeta «Para no bajar del suelo el …» en Plan › Previsión, junto a la banda de caja. Lee la trayectoria y el suelo de la banda ya pintada, sin volver a simular. **Nace apagada** en Funciones en prueba («El arreglo más barato») y, encendida, solo se ve si hay descubierto en 30 días. Una línea en Novedades.
- **Conexión:** `app.js` llama a la tarjeta después de pintar la banda (+1 línea: 33.153 de 33.259). El recuento de motores de `arq3` pasa de 113 a 114.
- **Lectura con el hogar de demostración:** con el suelo de 1.500 € no hay descubierto (la tarjeta no sale). Subiendo el suelo a 10.500 €, faltan unos 830 € a primeros de noviembre.
- **Pruebas:** `tests/xpr07-arreglo-descubierto.test.cjs` (4) y la e2e «XPR-07 · El arreglo más barato» a 390 y 1280 px. La de 390 px también corre en Safari.
- **Validación:**
  - `npm run verify` en verde: 6216 de 6216 pruebas unitarias (+4), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. La primera pasada paró en typecheck por un tipo JSDoc de `solve` (campos con valor por defecto marcados como obligatorios); se corrigió y se repitió.
  - Playwright (e2e + a11y + perf-screens): 259 de 259 en verde (17,3 min; +2, la e2e de XPR-07).
  - Proyecto `safari` con Chromium emulando el iPhone: 19 de 19.

## Cierre de sesión — 27 de octubre de 2026 (358): XUX-02 · PR-1, ver cómo quedaría (en prueba, apagada)

- **Por qué esta:** el hogar pidió seguir con lo que no dependa de él, después de que yo propusiera parar hasta las revisiones del 2/11 y el 4/11. Era la última propuesta «Ahora» sin puerta y se apoya en el registro de XDA-01. Lo que queda del grupo «Ahora» tiene puerta del hogar: XDA-07, XDA-08, XDO-01, XDO-03 y XUX-06.
- **Qué hace:** una tarjeta vacía que pide un alta ofrece «Ver cómo quedaría», además de su acción de siempre. En esta entrega, el **plan B** (Plan › Previsión) y la **política de inversión** (Inversión › Rebalanceo).
  - La hoja pinta la tarjeta **con su propio código** y un hogar **inventado** de principio a fin. Lleva una banda «EJEMPLO» fija arriba y, al pie, qué hace falta para verlo con lo vuestro y cuánto se tarda.
  - «Empezar con lo vuestro» cierra el ejemplo y abre el alta de verdad.
- **Nunca se mezcla con cifras reales:**
  - Las dos vistas leían datos del hogar por dentro: liquidez y salidas medias en «¿Cuánto aguanta el colchón?» del plan B; cartera y operaciones registradas en la política.
  - Ahora aceptan esos datos desde fuera, con los del hogar por defecto: `planBLeverHtml(ctx)` y `politicaViewHtml(policy, { portfolio, today, reasonsHtml })`. El ejemplo los pasa todos.
  - La e2e lo comprueba buscando en la hoja la liquidez y las salidas del hogar de demostración.
- **Nada que pulsar dentro del ejemplo:** las escuchas de las tarjetas viven en el documento, y un botón del ejemplo editaría o borraría el plan de verdad. Por eso se quitan botones, enlaces y campos, y los clics no salen de la hoja.
- **Registro de altas:** `ALTAS` y `alta(id)` en `canonical-data-contracts.js` (XDA-01) dicen qué datos pide cada alta y cuántos minutos lleva, supuestos y dichos: plan B 10 min, política 15 min.
- **Enganche genérico:** `estadoHtml` (WP-37) acepta `ejemplo: "<id>"`. Una tarjeta nueva entra con su ejemplo en `ejemplos-ui.js` y su alta en el registro.
- **Nace apagada** en Funciones en prueba (interruptor propio «Ver con datos de ejemplo»). El medidor cuenta la vista y, como acción, «Empezar»: la métrica de la ficha son las altas empezadas tras ver el ejemplo. Se retira si no suben. Una línea en Novedades.
- **Lo que no hace:** ejemplos para el resto de tarjetas vacías. Las de la CIRBE, el patrimonio, el puente o las nóminas dependen de datos que llegan solos (cierres, nóminas importadas), no de un alta. Si el medidor dice que se usa, se añaden.
- **Pruebas:** `tests/xux02-ver-ejemplo.test.cjs` (5) y la e2e «XUX-02 · Ver cómo quedaría» a 390 y 1280 px. La de 390 px también corre en Safari.
- **Validación:** `npm run verify` en verde: 6212 de 6212 pruebas unitarias (+5), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright (e2e + a11y + perf-screens): 256 de 257 (17,1 min; +2, la e2e de XUX-02). El que falló es la prueba de contraste de «Tus datos fiscales» en oscuro: no vio el aviso de error tras «Guardar» en 5 s. XUX-02 no toca ese formulario, que no usa el estado vacío común, y la pasada coincidió con pruebas unitarias y lint en paralelo. Sola, 6 de 6. Proyecto `safari` con Chromium emulando el iPhone: 18 de 18.

## Cierre de sesión — 26 de octubre de 2026 (357): XDA-01 · PR-1, lo que la app te pide (en prueba, apagada)

- **Por qué esta:** después de XPR-06, era la otra propuesta «Ahora» sin puerta. Va al cuello de botella que señaló la revisión de la Ola 1: la app no recibe datos, y nadie sumaba lo que cuesta dárselos. XUX-02 (ver cada pantalla con datos de ejemplo) necesita este registro.
- **Qué hace** (diseño en `docs/XDA01_DISENO.md`):
  - **Motor** `canonical-data-contracts.js` (puro): cada función declara qué fuentes de WP-45 necesita y cada cuánto.
  - **Coste semanal:** por función, y en total. El total cuenta **cada fuente una vez**, con la cadencia más exigente, y se compara con los 10 min de GOV-01.
  - **Hambre:** una función tiene hambre si algún dato suyo está antiguo o no llegó nunca.
  - **Lo que no aplica no cuenta:** sin cartera, nada de valoración; sin índices, nada de revisión de la hipoteca.
  - **Tarjeta** en Ajustes › Uso de la app: frase, barra, minutos medidos por el Repaso semanal si hay alguno terminado, y cada función con su coste, su hambre y el enlace a dar el dato.
  - **Sin duplicar WP-45:** frescura y minutos (medidos o supuestos, y dichos) salen de `datos-ui.js` tal cual.
- **Nace apagada** en Funciones en prueba, con interruptor propio. Mover un interruptor propio ahora repinta la pantalla en curso, así que la tarjeta aparece al momento. Medidor: vista, y como acción ir a dar un dato desde la tarjeta. Una línea en Novedades.
- **Lo que no hace (PR-2, si se usa):**
  - **«Pausar»:** silenciar avisos toca muchas pantallas, y pausar sin silenciar engañaría.
  - **Plegar las funciones con hambre en su pantalla.**
  - **Ordenar por valor por minuto:** aún no hay medida de valor; el medidor de XGO-02 empieza a darla.
- **Lectura con el sitio público, sin datos:** unos 4 min a la semana, y 6 de 6 funciones con hambre. Es lo esperable sin extracto, sin saldos declarados y sin cierres. Con los datos del hogar, la tarjeta dirá cuáles sobran.
- **Pruebas:** `tests/xda01-lo-que-pide.test.cjs` (6), recuento de motores 112 → 113 (`arq3`), y la e2e «XDA-01 · Lo que la app te pide» a 390 y 1280 px. La de 390 px también corre en Safari.
- **Un fallo de la validación, corregido:** la comprobación de privacidad del sitio publicado paró `verify`: el minificador convierte los «20 / 60» minutos supuestos en `.3333333333333333`, que tiene forma de número de tarjeta. Los supuestos van ahora en segundos (20, 120, 30…), con el mismo valor.
- **Validación:** `npm run verify` en verde: 6207 de 6207 pruebas unitarias (+6), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright (e2e + a11y + perf-screens): 255 de 255 en verde (16,9 min; +2, la e2e de XDA-01), con la máquina sin nada más en marcha. Esa pasada fue antes del cambio a segundos; después, la e2e de XDA-01 otra vez: 2 de 2. Proyecto `safari` con Chromium emulando el iPhone: 17 de 17.

## Cierre de sesión — 26 de octubre de 2026 (356): XPR-06, qué mueve cada día de la banda de caja (en prueba, apagada)

- **Por qué esta:** el hogar pidió seguir con lo que no dependa de él. Del grupo «Ahora» de la séptima auditoría, tres propuestas no tienen puerta: XDA-01, XPR-06 y XUX-02.
  - XDA-01 añade una sección a Ajustes, que ya es la pantalla más cargada (57 titulares, XGO-01).
  - XUX-02 necesita el registro de XDA-01.
  - XPR-06 no añade pantalla: amplía la banda de caja de Plan › Previsión. WP-28 (el kit de gráficos) se aparcó el 21/10 solo por el límite de 3 paquetes, que el hogar levantó el 26/10.
- **Cómo entra:** por la regla de XGO-03, toda función nueva nace en Funciones en prueba y apagada.
  - Es la primera con **interruptor propio**. Sin encenderla, la banda se ve como siempre, y XGO-01 no cuenta nada nuevo.
  - Encenderla no recarga la página. La revisión de las dos semanas cuenta **desde el día en que se enciende**, no desde que se publicó.
  - Lo dice una línea de Novedades.
- **Motor** (`canonical-cash-band.js`, puro):
  - `dayBreakdown(entradas, día)` desglosa la columna «Según el plan» de un día: saldo al empezar, cada entrada y salida con su certeza, lo que toca ese día del gasto repartido por el mes y saldo al acabar.
  - En los de fecha estimada, también el tramo en que la banda los mueve y el día que suponía el plan.
  - La simulación y el desglose comparten la preparación (`prepare`), así que no pueden contar distinto. Una prueba lo comprueba día a día: cada desglose cuadra al céntimo con el «Según el plan» de la tabla.
- **En pantalla** (`cash-band-ui.js`, con el kit de WP-28):
  - Bajo el gráfico, «Qué mueve el …» sigue al día elegido en el recorrido (el kit avisa ahora del punto elegido con un evento `ck-select`).
  - Abre una hoja (el `<dialog>` de siempre). Cada cosa sale con su certeza: fecha cierta, por regla, día indicado por ti o estimada.
  - Las estimadas de cargo llevan «¿Sabes el día?», que lleva a Plan › Partidas › Días de cargo (WP-08), abierta y con el foco en el selector de esa partida.
- **Medidor (XGO-02):** vista al abrir la hoja; acción al usar «¿Sabes el día?», que es la métrica de la ficha (fechas corregidas desde aquí). Se retira si nadie lo usa en dos meses.
- **Lo que no hace:** corregir la fecha o el importe dentro de la propia hoja, como pedía la ficha. La fecha se corrige donde ya se corregía (Días de cargo) y el importe, en su partida. Si el medidor dice que se usa, eso va en otro PR.
- **Lo que destapó el CI en Safari (primer PR con WebKit de verdad):** la e2e a 390 px abrió la hoja de otro día. WebKit manda un movimiento de ratón «fantasma» al desplazarse la página, y el kit de gráficos lee con solo pasar el ratón (WP-28), así que un ratón quieto encima del dibujo cambia el día elegido con el teclado. La prueba aparca el ratón fuera y abre la hoja con el teclado. En el iPhone no hay ratón; en un Mac con Safari, pasar el ratón por el gráfico camino del botón puede cambiar el día, y el botón siempre dice qué día abre.
- **Segundo hallazgo del CI en Safari, este en la app:** tras «¿Sabes el día?» el foco no quedaba en el selector de Días de cargo. Al cambiar de pantalla, la app lleva el foco al título de la vista en el fotograma siguiente a pintarla; en WebKit eso llegaba después del foco de XPR-06 (puesto a los 150 ms) y se lo quitaba. Ahora espera a que la ruta termine (`pendingViewFocusId`) y da el foco por bueno cuando sigue en el selector dos comprobaciones seguidas. No se reprodujo en Chromium ni con la CPU frenada ×6: la lectura en WebKit es la del CI.
- **Lectura con el plan de ejemplo:** el día de hoy acumula todos los cargos de octubre con fecha estimada (el plan los suponía el día 8 y los sigue dando por pendientes). Es el comportamiento de la banda desde WP-16, no algo nuevo; la hoja ahora lo deja a la vista.
- **Pruebas:**
  - `tests/xpr06-que-mueve-cada-dia.test.cjs` (5).
  - E2E «XPR-06 · Qué mueve cada día» a 390 y 1280 px. La de 390 también en Safari (`@safari`, RD-WK).
- **Validación:** `npm run verify` en verde: 6201 de 6201 pruebas unitarias (+5), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright (e2e + a11y + perf-screens): 253 de 253 en verde (16,8 min; +2, la e2e de XPR-06 a 390 y 1280 px). **Antes de esa pasada hubo tres con un fallo cada una**, siempre en pruebas que XPR-06 no toca y nunca el mismo: dos veces el navegador se cerró entre pruebas y una vez la prueba de tiempos de WP-37 no vio el esqueleto de «cargando». Por separado pasan (WP-37, 12 de 12 repetida). La misma batería sobre `main` sin XPR-06 dio 251 de 251, y la cuarta con XPR-06, con la máquina sin nada más en marcha, 253 de 253. Las tres con fallo coincidieron con trabajo en paralelo en el contenedor (fusiones, descargas, capturas, registro de depuración del navegador): se atribuye a carga, no al cambio, pero queda anotado por si reaparece. Proyecto `safari` con Chromium emulando el iPhone: 16 de 16 (+1, la e2e de XPR-06 a 390 px).

## Cierre de sesión — 26 de octubre de 2026 (355): RD-WK, las pantallas v2 también en Safari

- **Por qué ahora:** el hogar pidió seguir con lo que no dependa de él. RD-WK (§5.0, fila 10) estaba decidido desde el 19/10 (P14: «Sí: proyecto WebKit 390×844 para las pantallas v2») y no pide pantalla nueva. El hogar usa la app en el iPhone, y hasta hoy ninguna prueba bloqueante corría en el motor de Safari: solo la medición informativa de carga de WP-52.
- **Qué hace:**
  - Proyecto `safari` en `playwright.config.cjs`: WebKit con el iPhone 13 (táctil, móvil) a 390×844, sobre las pruebas de `qa1` con la etiqueta `@safari`. Script `npm run test:safari`.
  - Las pruebas de las pantallas v2 a 390 px llevan la etiqueta, sin duplicar ninguna: Hoy (cambios 1 y 2), Movimientos, Importar, Importar en un toque, texto de un PDF, Clasificar (con su medición y su calibración), la tarjeta de la regla, Repaso semanal (sus dos pruebas), Funciones en prueba y el ensayo del cierre de octubre. Las que recorren dos anchos la llevan solo en el de 390.
  - Una prueba nueva, «RD-WK · el menú principal en el móvil»: cada destino del menú abre con su título, sin errores y sin que nada se salga por la derecha. Corre también en `e2e` (Chromium).
  - CI: paso bloqueante «Instalar WebKit y probar las pantallas v2 en Safari», antes de guardar las trazas para que un fallo en Safari también las deje. La medición informativa de WP-52 reutiliza ese WebKit.
- **Límite de la validación local:** este contenedor no puede descargar WebKit (el proxy bloquea el CDN de Playwright). Aquí se validó el proyecto con Chromium y la misma emulación de iPhone (configuración temporal fuera del repositorio): 15 de 15 en verde (1,1 min). En WebKit lo valida el CI del PR.
- **Validación:** `npm run verify` en verde: 6196 de 6196 pruebas unitarias (+3, `tests/rdwk-safari.test.cjs`), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright (e2e + a11y + perf-screens): 251 de 251 en verde (15,7 min; +1, el barrido del menú en `e2e`). Proyecto `safari` con Chromium emulando el iPhone: 15 de 15.

## Cierre de sesión — 26 de octubre de 2026 (354): XIN-02, vigía de la recompra

- **Por qué ahora:** función «Ahora» sin puerta, con euros en juego antes del 31/12 (campaña fiscal) y sin pantalla nueva: el inventario de XGO-01 no cambia.
- **Qué faltaba:**
  - El libro de operaciones (WP-48) solo miraba las compras de los dos meses **posteriores** a una venta con pérdida.
  - Aplicaba dos meses a todo y daba la pérdida entera por dudosa.
  - Ni las candidatas a aflorar pérdidas ni la campaña fiscal decían hasta cuándo no recomprar.
- **La norma, contrastada:**
  - **Fuentes:** art. 33.5 f y g de la Ley del IRPF y el Manual práctico de Renta 2025 de la AEAT, «Pérdidas patrimoniales que no se computan fiscalmente como tales». La sede de la AEAT y el BOE están bloqueados por el proxy de este entorno, así que se contrastó a través del buscador, que devuelve las páginas oficiales.
  - **Plazos:** dos meses antes o después en valores admitidos en mercados regulados de la UE; un año en los no admitidos (fondos que no cotizan) y en los de fuera de esos mercados.
  - **Homogéneos:** misma entidad y clase. Se aplica el FIFO (art. 37.2).
  - **Compras anteriores:** cuentan las que siguen en cartera. No hay limitación si en la ventana anterior hubo una sola compra y al empezarla no se tenía nada.
  - **Cuándo aflora:** la pérdida diferida se integra al transmitir lo recomprado.
  - **Sin confirmar en fuente oficial:** el reparto en proporción a las unidades recompradas. Lo aplican asesores y la app lo dice como estimación.
- **Motor** (`canonical-portfolio-ledger.js`, puro):
  - `repurchaseWindow(tipo)`: acciones y ETF, dos meses (con la salvedad de fuera de la UE); fondos, un año; cripto, planes y «otro» no se evalúan.
  - `repurchaseFreeFrom(tipo, fecha)`.
  - `repurchaseAnalysis`: compras anteriores que siguen y posteriores, unidades recompradas, parte diferida estimada, desde cuándo se podía recomprar y si ya no queda nada.
  - El FIFO no se reimplementa: lo que sigue en cartera sale de `fifoLedger` de `canonical-portfolio.js`, porque el FIFO siempre deja las unidades más recientes.
  - El aviso `repurchase-risk` pasa a decir todo eso. La compensación sigue sin descontarlo, y el aviso lo dice.
- **En pantalla:**
  - La fila de la venta en el libro de operaciones: «unos N € diferidos por recompra», con la explicación debajo. También sale en el «antes / después» al añadir o cambiar operaciones.
  - Las candidatas a aflorar pérdidas (Inversión › Fiscalidad): «si vendes hoy, no recompres antes del …», por tipo.
  - La acción «Compensar plusvalías con minusvalías» de la campaña fiscal: las dos fechas, contadas desde hoy.
  - Una línea en Novedades.
- **Pruebas:**
  - `tests/xin02-vigia-recompra.test.cjs` (7).
  - `tests/wp48-libro-operaciones.test.cjs`: la compra anterior que sigue en cartera ahora sí avisa, porque es lo que dice la norma (antes se excluía por diseño, y la prueba lo explica). El texto «La app no lo aplica» pasa a «La compensación de la app no lo descuenta».
  - E2E «XIN-02 · Vigía de la recompra» a 1280 y 390 px.
- **Validación:** `npm run verify` en verde: 6193 de 6193 pruebas unitarias (+7), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright (e2e + a11y + perf-screens): 250 de 250 en verde (16,6 min; +1, la e2e de XIN-02).

## Cierre de sesión — 26 de octubre de 2026 (353): XGO-01, «uno entra, uno sale» comprobado por el CI

- **Por qué ahora:** el hogar pidió seguir con lo que no dependa de él. De las funciones «Ahora» sin puerta, esta era la única sin pantalla nueva: las pantallas nuevas del rediseño esperan a las revisiones del 2/11 y el 4/11. Era además la mitad pendiente de XGO-01 (§5.0, fila 5). GOV-02 es una regla de trabajo de Claude, con veto posible del hogar.
- **Qué se cuenta:** los titulares (h2 y h3) que se ven por defecto en cada destino del menú principal y en sus pestañas.
  - Condiciones: tema v2, 1280 px, sin datos del hogar y el reloj fijo el 26/10/2026 a las 10:00.
  - No cuenta lo plegado, los diálogos, el menú «Más» ni lo que solo sale con datos.
  - Un titular es la medida más estable de «cosas que leer» en las dos generaciones de pantallas, que no comparten clases.
  - Hoy: **226 titulares en 31 rutas**. Dos pasadas seguidas dan el mismo inventario.
- **Cómo se hace cumplir:**
  - `docs/gobierno/superficie.json` guarda el inventario ruta a ruta, la `base` (226) y las `excepciones`.
  - La e2e «XGO-01 · Uno entra, uno sale» (`tests/qa1-flujos-completos.spec.cjs`, con `tests/helpers/superficie.cjs`) exige que el inventario real coincida con el manifiesto. Si no, dice qué rutas han cambiado y cuánto.
  - `tests/xgo01-uno-entra-uno-sale.test.cjs` exige que el total no pase de base + excepciones (cada excepción con fecha, cuánto, qué y por qué) y que la base baje cuando algo sale (trinquete).
  - El inventario se regenera con `ACTUALIZAR_SUPERFICIE=1` (BACKLOG §10, trampa 12).
- **Lectura para el hogar:** Ajustes enseña 57 titulares y Inversión › Apalancamiento 29, un tercio de todo lo visible. Son las primeras candidatas a plegar. No se toca nada sin su visto bueno: retirar o plegar pantallas en uso se consulta.
- **Pruebas:**
  - `tests/xgo01-uno-entra-uno-sale.test.cjs` (5).
  - La e2e nueva, comprobada en los dos sentidos: pasa con el manifiesto al día y falla con el diff exacto si no cuadra.
- **Validación:** `npm run verify` en verde: 6186 de 6186 pruebas unitarias (+5), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright (e2e + a11y + perf-screens): 249 de 249 en verde (15,6 min; +1, la e2e de XGO-01).

## Cierre de sesión — 26 de octubre de 2026 (352): XDA-05 · PR-1, medir la calibración de Clasificar

- **Qué decidió el hogar** («1. sí 2. sí 3. sí» a la propuesta de XDA-05):
  - **PR-1, medir, ahora.**
  - **PR-2, aceptar en bloque los grupos de confianza alta, solo con la puerta cumplida:** 20 grupos de alta o más, con el 95 % o más aceptados tal cual (y sin deshacer).
  - **Se descartan las tarjetas que se deslizan** de la ficha: la hoja inferior de A5 ya cumple.
- **Qué se mide** (en el medidor de XGO-02, `medidor-utilidad.js`, solo en este navegador):
  - por cada grupo aceptado en Clasificar: su confianza (alta, media, baja o sin propuesta), si se aceptó la propuesta **tal cual** o se eligió otra partida, y los segundos desde que se enseñó el grupo (tope de 10 min);
  - deshacer la regla marca ese registro como corregido;
  - sin conceptos, importes ni partidas; como mucho los 300 últimos.
- **Dónde se ve:**
  - **Ajustes › Uso de la app** y **«Funciones en prueba»**: % tal cual en total y por confianza (por lo bajo: un 94,6 % no se enseña como 95), segundos por grupo (objetivo 4 s), grupos sin propuesta y el estado de la puerta del PR-2 («faltan N grupos de alta para decidir», «aún no» o «se cumple»). La métrica de Clasificar en «Funciones en prueba» pasa a ser esta.
  - El **gasto importado con partida en los últimos 90 días** (objetivo 95 %; sin capturas a mano ni compras provisionales con tarjeta) lo calcula Clasificar con los movimientos y lo enseñan los dos sitios y el final de cada tanda.
  - La cabecera de Clasificar: «1 de 5 · faltan 12 grupos · unos 2 min», a la mediana medida con 3 grupos o más y, mientras no, a 10 s por grupo con «(aún sin medir)».
- **Arreglo de paso:** el commit de XDA-03 (#546) había versionado un enlace `node_modules` que apuntaba a una ruta de este contenedor (de la validación en un worktree): `.gitignore` decía `node_modules/`, que no ignora enlaces. Se quita del repositorio y `.gitignore` pasa a `node_modules`. Al clonar, ya no aparece un `node_modules` roto.
- **Pruebas:**
  - `tests/xda05-calibracion-clasificar.test.cjs` (7): registro, datos mal formados, tal cual por confianza, deshacer, redondeo por lo bajo, mediana, la puerta (19 de 20 sí, 18 de 20 no, siempre con todo lo guardado) y la frase.
  - `tests/redis-a5-clasificar.test.cjs` (+3): lo que anota Clasificar al aceptar y deshacer, el contador con y sin medida, y el gasto con partida en 90 días. La línea «3 más en otra tanda» pasa a «faltan 8 grupos · un minuto (aún sin medir)».
  - `tests/xgo02-medidor-utilidad.test.cjs`: la línea «Medido» de «Funciones en prueba» lleva el dato de Clasificar.
  - E2E «XDA-05 · Calibración de Clasificar» a 390 px: una tanda con propuesta tal cual, sin propuesta y saltada, deshacer, y lo que dicen el informe y «Funciones en prueba»; nada de conceptos ni importes guardado.
- **Validación:** `npm run verify` en verde: 6181 de 6181 pruebas unitarias (+10), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright (e2e + a11y + perf-screens): 248 de 248 en verde (15,1 min; +1, la e2e de XDA-05).

## Cierre de sesión — 26 de octubre de 2026 (351): XDA-03 · nivel 1, texto de un extracto en PDF

- **Qué decidió el hogar:**
  - Hace hoy el paso 0 adelantado: qué formatos da cada app del banco.
  - **Acepta pdf.js alojado en el propio sitio** (≈ 1,7 MB, con revisión de seguridad; es la decisión que quedó aplazada en WP-31) si alguna cuenta solo da PDF.
  - **No se descarta el nivel 1** (pegar el texto), aunque Claude proponía descartarlo porque en el iPhone copiar el texto de un PDF de varias páginas puede ser torpe.
- **Nivel 1:** «Texto de un PDF» en las fuentes de Importar v2. Diseño: `docs/XDA03_DISENO.md`.
  - **Motor genérico** `canonical-statement-lines.js`, sin formato por banco:
    - reconoce la fecha (y la fecha valor) al principio, los importes con formato español al final (el último, el saldo) y el concepto en medio;
    - también las columnas que llegan partidas al pegar y el concepto en dos líneas;
    - fija con el saldo el signo que el PDF no marca;
    - sin saldo con que comprobarlo, no adivina: esa línea no entra y se dice.
  - **Cuadre:** si no cuadra, se dice desde qué línea se rompe.
  - **Diagnóstico:** sin conceptos, importes ni fechas.
  - **Entrada:** lo leído entra como un CSV en memoria por el asistente de siempre (huella, bandeja, lote, «Deshacer» y el periodo de XDA-04). `app.js` no cambia.
  - **Privacidad:** el texto se borra del campo al leerlo y no se guarda.
  - El mismo motor servirá al nivel 2 (`linesFromItems` ya rehace filas a partir de las posiciones de pdf.js).
- **Nivel 2, pendiente del paso 0:** pdf.js fijado y corregido (CVE-2024-4367), sin eval y sin nada de fuera, cargado solo al elegir un PDF. Importar acepta `.pdf` y el buzón deja de decir «todavía no se puede leer».
- **Pruebas:**
  - `tests/xda03-lineas-extracto.test.cjs` (10).
  - E2E a 390 y 1440 px: signo por saldo, línea partida, cuadre, importación y nada guardado del texto.
  - E2E de «no se adivina», con un diagnóstico sin datos.
  - Axe en claro y en oscuro.
  - Dos pruebas que decían «Aún no: … pegar el texto del PDF» pasan a lo nuevo.
  - ARQ-3: recuento de motores de 111 a 112, con consumidor en `views/importar-v2.js`.
- **Validación:** `npm run verify` en verde: 6171 de 6171 pruebas unitarias, lint, comprobaciones y smoke. Playwright (e2e + a11y + perf-screens): 246 de 247 en verde (14,3 min); la otra no llegó a empezar (el navegador se cerró al crear su contexto) y pasa al repetirla (su grupo, 5 de 5).

## Cierre de sesión — 26 de octubre de 2026 (350): XDA-04 · PR-1, cobertura del libro

- **Qué decidió el hogar:**
  - Orden: PR-1 ahora (registro, motor, WP-27 y aviso en el cierre) y PR-2, la tira, cuando haya dos importaciones reales.
  - «Al importar, deduces y preguntas antes de confirmar».
  - **«Límite de paquetes: no hay límites»**: queda sin efecto el límite de 3 en curso del 19/10. Recogido en `BACKLOG_DEFINITIVO.md` §0 y §4, `ESTADO.md` y `CLAUDE.md`.
- **Qué fallaba antes:** la «cobertura» era una sola fecha global, la del último movimiento de cualquier cuenta.
  - Un hueco entre dos extractos contaba como visto, y Mediolanum parecía al día si CaixaBank lo estaba.
  - El cierre firmaba sin saber si el mes estaba entero.
  - Ningún extracto real había entrado aún, así que no había causado nada.
- **PR-1** (`docs/XDA04_DISENO.md`):
  - **Motor** `canonical-ledger-coverage.js` (puro): rangos por cuenta unidos, días cubiertos, huecos, el mes por cuenta, lo deducido y lo estimado.
  - **Importar v2:** pregunta «¿Qué periodo exportaste?» con las dos fechas deducidas de los movimientos, antes de confirmar.
    - No puede empezar después del primer movimiento, ni acabar antes del último, ni pasar de hoy; si lo intentas, avisa y deja la fecha anterior.
    - Se guarda por cuenta (almacén `ledger-coverage`, en la copia y la nube, sin importes) dentro del lote, así que «Deshacer» lo quita.
    - El almacén se crea vacío al cargar el fichero, antes del lote. Si no, «Deshacer» no lo borraría, porque la restauración nunca elimina un almacén que la foto no traía.
    - **Error encontrado en la validación y corregido:** la primera versión creaba ese almacén al leer la cobertura (al pintar Movimientos o Hoy). La prueba de WP-45, «sin hacer nada ni guardar», lo cazó: mirar una pantalla no puede escribir. Ahora solo se crea al cargar un fichero para importar.
  - **«¿Ha llegado…?» (WP-27):** un cargo solo se da por no llegado si se ha visto entero su periodo en la cuenta de los recibos (CaixaBank). Un hueco lo calla; sin rangos, funciona como antes.
  - **Cierre:** en el paso de firma, «Los extractos (no) cubren el mes entero» por cuenta. Avisa y no bloquea; se ve en los dos temas.
  - **Lo importado antes:** cuenta como «estimado» (por cuenta, del primer al último movimiento de extracto), calculado al leer y sin guardar. Las anotaciones a mano no cuentan.
  - `app.js` +2 líneas (33.150 de 33.259).
- **Pruebas:**
  - `tests/xda04-cobertura.test.cjs` (7).
  - E2E: el periodo (deducción, validación, guardado en el lote y Deshacer); un hueco que calla la pregunta de un cargo y otra cuenta al día que no cuenta; el ensayo del cierre de octubre, que ahora declara el mes entero y ve el aviso «Mediolanum: ningún extracto de este mes».
  - Axe del periodo en claro y en oscuro.
  - Las 5 pruebas que fijaban la cobertura con una fecha la fijan también como periodo (misma cobertura).
  - ARQ-3: recuento de motores de 110 a 111, con su consumidor en `views/cierre.js`.
- **Validación:** `npm run verify` en verde: 6161 de 6161 pruebas unitarias, lint, comprobaciones y smoke. Playwright (e2e + a11y + perf-screens) 242 de 242 en verde (14,2 min), tras el arreglo de arriba. En la primera pasada fallaron 2: la de WP-45 (por el error de arriba) y una de contraste de WP-23 en oscuro que no toca este PR y pasa al repetirla.

## Cierre de sesión — 25 de octubre de 2026 (349): XDA-02 · PR-2, buzón de extractos (construido, sin desplegar)

- **Qué es:** un Atajo de iOS en la hoja Compartir de la app del banco («Enviar a Finanzas Casa») manda el extracto a una Edge Function de Supabase con una clave personal. El fichero espera en un bucket privado hasta que la app lo importa o, como tarde, 7 días.
  - **Por qué hace falta Atajo y nube:** en el iPhone no se puede compartir un fichero a una web instalada, y un Atajo abre Safari, no la app.
  - Diseño, seguridad y despliegue: `docs/XDA02_DISENO.md`.
- **En la app** (tema v2, como el Repaso):
  - **Movimientos e Importar** enseñan arriba «En el buzón · N extractos».
  - **Importar** lo pasa al asistente de siempre (revisión, cuadre, duplicados, cuenta y confirmación). Una vez importado, sale del buzón.
  - **Borrar** lo descarta. Un PDF solo se puede borrar hasta XDA-03.
  - **Importación a medias:** no se pisa; avisa y el extracto sigue esperando.
  - **En Importar:** «Preparar el Atajo» enseña una vez la dirección, la clave y los pasos para crearlo; también hay «Desactivar» y «Nuevo».
  - **Sin sesión, o sin el esquema desplegado**, no se ve nada: la app lo detecta por el error de tabla inexistente y vuelve a mirar cada hora. Importar sigue con su «Aún no».
- **Servidor** (`statement-inbox.js`, lógica en CommonJS probada con `npm test`; `supabase/functions/statement-inbox/index.ts`, solo cableado):
  - **Clave:** solo como hash SHA-256; caduca a los 89 días como máximo. Un 401 igual para clave inexistente, revocada o caducada.
  - **Petición:** solo POST, como mucho 2 MB (también por `content-length`). El tipo se decide por los primeros bytes: CSV o texto, Excel o PDF.
  - **Límites:** 20 envíos al día por clave y 20 extractos esperando por usuario.
  - **Registro:** sin token, sin nombre de fichero y sin contenido.
  - **Interruptor:** `FINANCE_STATEMENT_INBOX_ENABLED`.
  - **Limpieza:** cada envío borra lo caducado de ese usuario.
- **Esquema** (final de `supabase_schema.sql`):
  - Tablas `finance_statement_inbox_tokens` y `finance_statement_inbox` con RLS.
  - El dueño no puede dar de alta en el buzón; solo marcar, borrar y revocar su clave (permisos por columna).
  - Bucket privado `finance-statement-inbox` de 2 MB; al bucket solo sube la función.
- **NTC-06:** RQ-01 a RQ-11 repasados uno a uno en `docs/XDA02_DISENO.md` §4. La fila del servidor de Supabase en §2 se amplía (no hay servidor nuevo) y el procedimiento de móvil perdido (§5) incluye desactivar el Atajo.
  - **Quedan del hogar:** RQ-03, la prueba con dos cuentas, y RQ-11, las altas cerradas.
- **Lo que falta, y es del hogar:** desplegar el esquema y la función y crear el Atajo (≈ 20 min). Es la nueva tarea H-34 del plan, del 8/11. Hasta entonces el buzón no se ve en la app.
- **Avisos honestos:**
  - La función no se ha podido ejecutar en un Deno real aquí, igual que `assistant-query`. Por eso el despliegue incluye pruebas con curl (201, 401, 413 y 415).
  - El fichero llega en claro a la nube del hogar, porque el Atajo no puede cifrar. Puede llevar IBAN y titular, y por eso se borra al importarlo.
  - Si se deshace el lote importado, el fichero ya no está en el buzón: hay que volver a compartirlo.
- **Pruebas:**
  - `tests/xda02-buzon-servidor.test.cjs` (8) y `tests/xda02-buzon-app.test.cjs` (8).
  - E2E con un Supabase falso en memoria: importar y salir del buzón a 390 y 1440 px, la importación a medias y preparar el Atajo (a la nube solo va el hash; la clave se ve una vez).
  - Axe del buzón y de la tarjeta del Atajo en claro y en oscuro.
- **Validación:** `npm run verify` en verde: 6154 de 6154 pruebas unitarias, lint, comprobaciones y smoke. Playwright (e2e + a11y + perf-screens) 238 de 238 en verde (14,1 min).

## Cierre de sesión — 25 de octubre de 2026 (348): XDA-02 · PR-1, importar en un toque

- **Qué decidió el hogar sobre XDA-02** (buzón de extractos desde la hoja Compartir): «adelante con el paso 0 y el PR-1, pero no aparcamos el buzón».
  - **Propuesta de Claude, en la que se basa:** la mitad cara de importar (≈ 6 toques en la app del banco) no la toca ninguna opción. El buzón ahorra ≈ 3 de ≈ 13 toques, depende de un servidor que tiene que desplegar el hogar y de que la app lea el formato real del banco, y la app aún no ha leído ningún extracto real por el camino nuevo. En el iPhone no se puede compartir un fichero a una web instalada sin un Atajo.
  - **Orden:** paso 0 (del hogar, dentro de H-22) → PR-1 (este) → PR-2, el buzón en Supabase.
  - **Límite de paquetes:** con XDA-02 hay 4 en curso sobre un límite de 3. Claude lo avisó y el hogar decide seguir (`BACKLOG_DEFINITIVO.md` §0).
- **Paso 0** (tarea H-22 ampliada en el plan): exportar octubre desde la app de cada banco en el iPhone, importarlo, anotar qué formatos ofrece cada app (Excel, CSV o PDF) y, si falla, copiar el diagnóstico. Decide si lo siguiente es adaptar el lector o XDA-03 (PDF).
- **PR-1 · Importar en un toque** (`importarV2Elegir` en `views/importar-v2.js`):
  - **Desde dónde:** «Importar» de Movimientos (cabecera y bloque sin movimientos) y el paso «Extracto» del repaso.
  - **Qué hace:** lleva a Registrar › Importar y **abre ya el selector de archivos**, donde en el iPhone lo recién descargado sale arriba. Al elegir el fichero se pasa a la revisión.
  - **Revisión a medias:** no se pisa; se enseña tal cual.
  - **Medición:** el medidor guarda los segundos del toque al extracto importado («N s del toque en «Importar» al extracto importado», en Ajustes › Uso de la app). Es la línea base contra la que se juzgará el buzón.
  - **Sin servidor y sin cambios en `app.js`.**
- **Pruebas:**
  - `tests/xda02-importar-un-toque.test.cjs` (3).
  - E2E a 390 y 1440 px: el selector se abre a la primera (evento `filechooser`), se importa y se mide; con una revisión a medias no se abre encima.
- **Validación:** `npm run verify` en verde: 6138 de 6138 pruebas unitarias, lint, comprobaciones y smoke. Playwright (e2e + a11y + perf-screens) 232 de 232 en verde (14,1 min), sobre el commit del PR en una copia aparte.

## Cierre de sesión — 24 de octubre de 2026 (347): Hoy, cambio 2 · la entrada al Repaso semanal (activo desde el 1/11)

- **Qué cambia:** con el tema v2, Hoy enseña una línea «Repaso de esta semana · unos 5 min» debajo de «Decidir esta semana».
  - Dice lo que costó el último repaso («El último, hace 7 días, en 5 min») o, si no hay ninguno, qué pasos tiene.
  - **Solo sale mientras el repaso de esa semana (lunes a domingo) está por hacer.** Hecho, desaparece; el repaso sigue a mano en Movimientos.
  - Se abre desde la propia línea. Al cerrar el repaso, Hoy se repinta y el foco vuelve a la línea o, si ya no está, al primer botón de Hoy.
- **Cuándo:** publicado el 24/10 con puerta de fecha (`HOY_V2_REPASO_DESDE = "2026-11-01"`), una semana después del cambio 1, para respetar «un cambio de Hoy por semana». El tema clásico no cambia.
- **Desviación de la referencia** (anotada en `docs/rediseno/ESTADO.md` §4): `HoyDesktop.png` pone un botón «Repaso semanal» fijo en la cabecera, y `Hoy.png` una franja ámbar «Saldos estimados» que lleva al repaso.
  - Un botón fijo no dice si toca; la línea sí, y cuando no toca no ocupa pantalla (decisión 4).
  - La píldora «Saldos estimados» sigue llevando al pulso de saldos de Registrar: si llevara al repaso, quien solo quiere confirmar saldos lo cerraría tras el paso 1, y cada cierre a medias cuenta como descarte en el criterio de retirada del repaso.
- **Ficheros:** `views/hoy-v2.js`, `views/repaso-v2.js` (`FinanceRepaso.mismaSemana` y el repintado de Hoy al cerrar), `tema-v2.css`, `novedades.js`; `app.js` sin cambios.
- **Error encontrado en la e2e y corregido antes de publicar:** al cerrar a medias, el foco iba al primer botón de Hoy y no a la línea, porque `querySelector` con una lista de selectores devuelve el primero en el orden del documento.
- **Pruebas:**
  - `tests/redis-hoy2-repaso.test.cjs` (7): puerta de fecha, semana ISO, textos, sin script no hay entrada, sitio en Hoy, estilos y Novedades.
  - E2E: la puerta (28/10) y el cambio (3/11) a 390 y 1440 px, con cierre a medias y repaso completo.
  - Axe de la línea en claro y en oscuro.
- **Validación:** `npm run verify` en verde: 6135 de 6135 pruebas unitarias, lint, comprobaciones y smoke. Playwright (e2e + a11y + perf-screens) 230 de 230 en verde (14,6 min).

## Cierre de sesión — 24 de octubre de 2026 (346): regla de parada levantada · Repaso semanal y primer cambio de Hoy

- **Qué decidió el hogar:** «levanto la regla de parada para funciones nuevas».
  - Recogido en `BACKLOG_DEFINITIVO.md` §0 y §4.
  - Sigue el límite de 3 en curso, un cambio de Hoy por semana y la revisión a los 14 días en «Funciones en prueba».
  - Recomendación de Claude: priorizar las funciones que reducen el trabajo de meter datos, porque el 0 % comprobado no viene de que falten funciones.
- **Repaso semanal** (B5 · XUX-03, `views/repaso-v2.js`, de `Ritual.png` y `RitualDesktop.png`).
  - **Formato:** pantalla completa en móvil; diálogo de 880 × 600 en escritorio, con los pasos a la izquierda y atajos C, E y ↵.
  - **Pasos:** cinco, en el orden del handoff, con cronómetro que se mide solo.
    - **Saldos.** «Coincide» o «Corregir» por cuenta, con el modelo y la escritura del pulso de WP-26 y su «Deshacer» de 8 s. El tiempo del paso también cuenta para WP-26.
    - **Extracto.** Qué cuenta tiene su último movimiento de hace más de 7 días. Lleva a Importar y una píldora devuelve al repaso.
    - **Lo que vino.** Las preguntas de WP-14/27, contestadas ahí mismo.
    - **Bandeja.** Clasificar se abre encima y se vuelve al repaso al cerrarlo.
    - **Listo.** Duración, lo que queda, racha de semanas y los minutos de la semana.
  - **Medición:** la duración alimenta M-COSTE, que deja de ser autodeclarado. En el medidor, terminar cuenta como acción y abandonar como descarte (criterio de retirada de XUX-03).
  - **Dónde está:** se abre desde Movimientos y entra en «Funciones en prueba» con revisión el 7/11.
  - **Copia de seguridad:** el registro (`repaso-semanal`: fecha, segundos y qué se hizo, sin importes) viaja en la copia y la sincronización. Así la racha y M-COSTE sobreviven a una restauración y suman los repasos hechos en cualquier móvil. Lo detectó `arq6-copia-completa` en la validación.
  - **Error encontrado en el ensayo y corregido antes de publicar:** guardar los saldos desde fuera de Registrar no los fijaba, porque `readStateFromControls` volvía a leer el selector de modo, aún en «auto». El repaso pasa los selectores a «manual» antes de guardar, y su «Deshacer» los devuelve.
- **Hoy, cambio 1** (acordado el 23/10), publicado con puerta de fecha y activo desde el 25/10.
  - **Qué cambia:** con el tema v2, las preguntas de cobros y cargos esperados salen de la bandeja de Hoy y se contestan en la bandeja de Movimientos, también con 0 movimientos. Hoy deja una línea que lleva a ellas.
  - **Qué no cambia:** los demás avisos siguen en Hoy, porque en la referencia la bandeja de Movimientos es solo para lo que tiene que ver con movimientos. El tema clásico no cambia.
  - **Arreglo de paso:** `esperados-ui.js` lee el campo «otro importe» del mismo bloque que el botón, porque la pregunta puede estar pintada en dos sitios.
- **Plan** (`docs/plan/plan-definitivo.json`): M-COSTE se mide con el repaso; nuevo hito el 7/11 (revisión del Repaso); 20 hitos.
- **Pruebas:**
  - `tests/redis-b5-repaso.test.cjs` (9).
  - E2E: el recorrido completo a 390 y 1440 px, la ida y vuelta a Importar con descarte al cerrar a medias, y la puerta del cambio de Hoy (24/10 frente a 26/10).
  - Axe del repaso en claro y en oscuro × 390 y 1440, y de la bandeja de Movimientos.
  - Las pruebas de WP-14/27 en Hoy pasan al tema clásico.
- **Validación:** `npm run verify` en verde: 6128 de 6128 pruebas unitarias, lint, comprobaciones y smoke. Playwright (e2e + a11y + perf-screens) 225 de 225 en verde (14,2 min).

## Cierre de sesión — 24 de octubre de 2026 (345): plurales y decimales unificados en toda la app

- **Qué pidió el hogar:** «Haz esta tarea aquí: Unificar decimales y plurales en el resto de pantallas», la tarea propuesta al cerrar la 344.
- **Plurales:** 264 textos con paréntesis («movimiento(s)», «mes(es)», «decisión(es)», «día(s)»…) en 24 ficheros pasan a la forma según el número: «1 movimiento», «3 movimientos».
  - **Cómo:** con un transformador que repite la misma expresión en un ternario. Pierde la tilde al pluralizar cuando toca («decisión» → «decisiones»).
  - **Concordancia, revisada aparte:** 45 adjetivos y verbos que siguen al número concuerdan («1 movimiento seleccionado», «1 mes ya cerrado»), y también los verbos antes y lejos del número: «Queda 1 partida», «Falta 1 dato», «1 cifra de este informe tiene confianza baja: revísala…», «1 captura anotada a mano se sustituye», «1 concepto (2 movimientos) reclasificado».
  - Con un solo concepto, la nota del lote dice «El concepto seleccionado ya tenía otra partida asignada» en vez de «1 de los 1 concepto».
- **Decimales:** 48 cifras visibles con punto inglés pasan a coma con `toLocaleString("es-ES")`, con los mismos decimales: ratios de deuda, TAE media, tasa de ahorro, meses de colchón, desviaciones, eficiencia, umbrales de alertas, tiempos del presupuesto de datos…
  - **No se tocan:** los valores de `<input>` (necesitan punto), las coordenadas SVG ni la exportación CSV (no se cambia el formato de un fichero que ya se usa fuera).
- **Pruebas:**
  - 37 ficheros actualizados al texto nuevo, sin relajar ninguna aserción.
  - Siete pruebas de cableado recortaban un trozo fijo de caracteres del código y se quedaron cortas al alargarse las líneas: se amplía la ventana (o se lee la función entera) sin cambiar lo que comprueban.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6119/6119, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright completo: **214/214** en local (+2) y CI del PR en verde (#540, fusionado el 24/10).

## Cierre de sesión — 24 de octubre de 2026 (344): fechas y plurales que se leen a la primera

- **Mismo encargo que la 343** (experiencia de usuario sin abrir paquetes). Sale de las capturas del barrido a 390 px.
- **Fechas ambiguas.**
  - «Vence el 23 nov 26», «Se esperaba el 19 oct 26»: el año de dos cifras se leía como un día. Nace `displayShortDate`: «19 oct» si es de este año y «8 ene 2027» si no.
  - Se usa en lo que el usuario lee: cobertura de Hoy, vencimientos de las decisiones de Hoy y preguntas de cobros y cargos esperados.
  - `shortDate` no cambia, porque sus etiquetas están fijadas en el oro del motor de fechas (WP-07, 493 casos).
  - «Libre de deuda: sept 29» se leía como «29 de septiembre»: ahora «sept 2029». La etiqueta de mes «oct 26» se queda, porque es la convención de toda la app (156 líneas de pruebas).
- **Plurales con paréntesis en el recorrido del cierre** («movimiento(s)», «día(s)», «cuenta(s) descuadran», «cosa(s)», «salto(s)», «hace N minuto(s)»):
  - corregidos en Cierre, en la tarjeta de recálculo de Registrar y en la cobertura de Hoy;
  - «Cobertura actual 0.9 meses» pasa a «0,9 meses».
- **Queda para una tarea aparte:** ~60 decimales más con punto inglés y ~250 plurales con paréntesis en pantallas menos usadas.
- **Pruebas:**
  - Nueva: `tests/fechas-y-plurales-legibles.test.cjs` (4).
  - Dos pruebas adaptadas a los textos nuevos (`r1-r4-registrar` y la e2e del ensayo del cierre).
  - Cinco contextos de prueba reciben el doble de `displayShortDate` junto al de `shortDate`, sin tocar ninguna aserción.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6119/6119 (+4), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright, en el CI del PR.

## Cierre de sesión — 24 de octubre de 2026 (343): barrido móvil de todas las pantallas; los gráficos ya no se cortan al ver su tabla

- **Qué pidió el hogar:** «adelanta con todo lo que puedas que no dependa de mí o del hogar, priorizando impacto en experiencia de usuario y funcionalidades». Las funcionalidades nuevas chocan con la regla de parada (confirmada el 23/10): esta sesión hace experiencia de usuario sin abrir paquetes nuevos (errores, pulido y el cambio de Hoy ya acordado) y propone al hogar qué abriría si levanta la regla.
- **Barrido a 390 px**, con el tema v2, en claro y en oscuro, de 41 pantallas: celdas cuyo contenido no cabe, elementos fuera de la pantalla y textos recortados, con los detalles plegables abiertos. Se repitió con 70 movimientos de conceptos largos en las 18 pantallas que los enseñan.
- **Error encontrado y corregido** en el kit de gráficos (WP-28), usado en Plan › Previsión (banda de caja) e Inversión › Cartera (proyección del patrimonio).
  - **Qué pasaba:** al abrir «Ver como tabla», la tabla ensanchaba la figura a ~1.120 px en un móvil de 390, por la regla genérica `table { min-width: 1120px }` de `styles.css`. El dibujo, su lectura y la tabla se cortaban por la derecha, y solo se veía la columna del día.
  - **Arreglo:** la rejilla de la figura es `minmax(0, 1fr)` y la tabla anula el mínimo, como las demás tablas e19. En el móvil, la tabla se desplaza dentro de su caja, con la columna del día fija (también la esquina, por encima de la cabecera fija) y menos relleno.
- **Sin cambios:** lo demás que marcó el barrido son cabeceras ocultas a propósito en tablas apiladas y textos solo para lectores de pantalla. El «Saltar al contenido» de las capturas largas no es un error: sin foco está fuera de la pantalla.
- **Pendiente:** queda anotado para una tarea aparte el plural antiguo «día(s)», «movimiento(s)»… (≈ 300 textos).
- **Pruebas:**
  - Dos e2e nuevas («Kit de gráficos · Ver como tabla en el móvil»), en Previsión y Patrimonio.
  - Mutación comprobada: con el CSS anterior, las dos fallan.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6115/6115, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Playwright completo, en el CI del PR.

## Cierre de sesión — 23 de octubre de 2026 (342): revisión de salida de la Ola 1, contraste fiscal de WP-23 y ensayo del cierre de octubre

- **Qué pidió el hogar:** arrancar la sesión analizando el backlog y el panel de seguimiento, y proponer un plan. Plan aprobado («adelante con mis respuestas»), con tres respuestas:
  1. acepta medir M-HOY de forma pasiva;
  2. comunidad autónoma dada por el chat;
  3. no se poda ningún paquete: el hogar alimentará WP-40, WP-48, WP-50 y WP-52.
- **Diagnóstico de partida:** construido 63,2 %, comprobado 0 %; 21 paquetes esperando al hogar; 1 de 21 tareas del hogar marcada (H-02 y H-03 vencidas); 0 movimientos en octubre. El cuello de botella ya no es construir, sino que la app reciba datos.
- **1 · Revisión de salida de la Ola 1 (H-04): parar y revisar.** Detalle en `docs/REVISION_SALIDA_OLA1_2026-10-23.md`.
  - **M-HOY:** la mide sola el medidor de utilidad (XGO-02); H-02 queda sustituida.
  - **Congelación de Hoy:** se levanta el 25/10 con **un cambio por semana**. El primero, mover la bandeja de decisiones a Movimientos. La línea base es la mediana anterior al primer cambio.
  - **Rediseño:** ninguna pantalla nueva hasta las revisiones del 2/11 y el 4/11.
  - **Paquetes con aportación periódica:** si su tarea pasa 30 días vencida, se proponen para archivo.
  - **Plan:** 12 tareas nuevas del hogar (H-22 a H-33), de modo que los 21 paquetes «esperando al hogar» tienen tarea con fecha (antes, 16 no la tenían). La de más palanca es H-22, importar el extracto de octubre antes del 31/10. También 3 hitos nuevos y M-HOY redefinida.
  - **Documentos:** `BACKLOG_DEFINITIVO.md` §0, §4, §6, §7, §9 y §12; `docs/plan/plan-definitivo.json` (33 tareas, 19 hitos); `docs/rediseno/ESTADO.md` §8.
- **2 · WP-23, contraste de los parámetros legales** (`docs/WP23_DISENO.md` §10).
  - **Contrastados con su fuente:** pensiones, donativos, compensación y retención voluntaria, con el Manual práctico de Renta 2025 de la AEAT, el RDL 6/2023 y el art. 88.5 del RIRPF.
  - **Vivienda sigue pendiente:** falta confirmar el tramo autonómico de la comunidad del hogar.
  - **Ninguna cifra cambia.** Los textos ganan matices: tope del 30 % en pensiones, límite del 10 % y regla de recurrencia en donativos, compensación del 25 % y vigencia de la retención voluntaria en los años siguientes, que confirma la desviación de FIS-02.
  - **En el código:** el motor lleva `source`, `checked` y `pending`, y la pantalla dice con qué fuente se contrastó cada parámetro o qué le falta. Una prueba impide «verificado» sin fuente ni fecha.
  - **La comunidad autónoma no se escribe en el repositorio.**
  - **Límite de método:** el contenedor no puede abrir `sede.agenciatributaria.gob.es`, `www.boe.es` ni la web de la comunidad (la red los deniega). El contraste usa el texto del manual tal como lo devuelve el buscador.
  - **Hallazgo fuera de alcance:** la deducción autonómica por el encarecimiento de la hipoteca variable (25 % del exceso de intereses sobre el Euribor de diciembre de 2022). Se pide en la Renta, no en diciembre. Candidata para WP-21 o A15-2, a decidir por el hogar.
- **3 · Ensayo del cierre de octubre**, con el reloj en el 2/11 y a 390 y 1440 px, partiendo de 0 movimientos: importar extracto → clasificar la bandeja → Cierre → paso de firma. **Funciona de principio a fin.**
  - **Para firmar hacen falta tres cosas:**
    - movimientos de octubre importados (si no, «Extracto incorporado» no se cumple);
    - ningún concepto sin partida;
    - **sesión iniciada y sincronizada** (el cierre es un RPC transaccional).
  - **Error corregido:** en el móvil, la tabla «Conciliar cuentas» montaba las cifras unas sobre otras y cortaba la insignia. Ahora cada cuenta es un bloque, con roles ARIA para que siga siendo tabla en lectores de pantalla.
  - **Prueba nueva:** una e2e permanente, «Ensayo del cierre de octubre». Su mutación está comprobada: sin el arreglo, falla a 390 px.
- **Novedades:** dos líneas (fuentes de la campaña fiscal y cierre en el móvil).
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6115/6115, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Playwright (e2e, axe y rendimiento por pantalla): **212/212** (+2, las del ensayo del cierre a 390 y 1440 px).
- **Revisión mensual de Nielsen:** no vencida (última el 15/10; vence el 14/11).

## Cierre de sesión — 22 de octubre de 2026 (341): XGO-02 — Medidor de utilidad

- **Qué pidió el hogar:** «adelante con el medidor de utilidad» (P10: PR aparte, justo detrás de Funciones en prueba).
- **Qué mide:** por función y mes, en este navegador y solo en agregado (ningún importe ni concepto), cuatro cosas, más los segundos hasta la primera acción en Hoy (mediana):
  - **vista:** días distintos en que se vio; un repintado no cuenta;
  - **acción:** aceptar una regla, importar un extracto, abrir o filtrar un movimiento, pulsar en Hoy;
  - **descarte:** saltar un grupo, «Ver todo el detalle», ir al asistente de siempre o volver al diseño de siempre;
  - **deshecho:** deshacer una regla o un lote.
  - **Tasa de acción:** la parte de los días vistos en que además se actuó.
- **Qué funciones:** las cinco en prueba (diseño nuevo, Hoy, Movimientos, Importar y Clasificar), porque son las que tienen revisión el 2/11 y el 4/11. El resto de recomendaciones de la app se instrumenta con la misma pieza cuando toque revisarlas.
- **Dónde se ve:**
  - En **Ajustes › Uso de la app**, la tarjeta «Medidor de utilidad», junto al panel de uso de WP-03: informe mensual con selector de mes, una ficha por función con su tasa a la derecha.
  - En **Funciones en prueba**, una línea «Medido: …» junto a la métrica de cada función. Así la pregunta «¿se queda?» llega con datos.
- **Cómo:**
  - `medidor-utilidad.js` (nuevo, UMD): lógica pura probada aparte y el pintado del informe.
  - Las pantallas anotan con `globalThis.FinanceMedidor?.anotar(…)`, una línea por evento, y nada se rompe si el medidor no carga.
  - Se guardan 6 meses. Un lote importado cuenta una vez aunque se repinte.
  - `app.js` y `usage-panel.js` sin cambios. Hoy no cambia lo que enseña (sigue congelado hasta el 25/10): solo anota.
- **Desviaciones** (`ESTADO.md` §4):
  - Solo las cinco funciones en prueba, no «cada recomendación o aviso».
  - Módulo propio en vez de ampliar `usage-panel.js`, que mide días y saldos, no funciones.
  - Dos métricas del catálogo se leen por aproximación: «conceptos sin partida tras importar» (Clasificar) por reglas aceptadas, saltadas y deshechas; «extractos importados por semana» (Movimientos) por sus días de uso y acciones.
- **Pruebas:**
  - Nueva: `tests/xgo02-medidor-utilidad.test.cjs` (9).
  - Una e2e en `qa1`: una tanda de Clasificar (aceptar y saltar) queda medida en el informe y en «Funciones en prueba», y el almacén no guarda conceptos ni importes.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6115/6115 (+9), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Playwright (e2e, axe y rendimiento por pantalla): **210/210** (+1).
  - Capturas de las dos tarjetas a 390 y 1440 px, en claro y en oscuro, con datos, revisadas.
- **Lo que esto no arregla:** el medidor cuenta desde hoy y solo en este navegador. Si el 2/11 os encuentra con 0 movimientos importados, medirá que Movimientos, Importar y Clasificar no se han usado, que es la respuesta honesta.

## Cierre de sesión — 22 de octubre de 2026 (340): XGO-03 — Funciones en prueba

- **Qué pidió el hogar:** «adelante con Funciones en prueba» (paso 4 de `docs/rediseno/ESTADO.md` §8; P8 y P9).
- **Qué cambia, en los dos temas:**
  - **Dónde:** Ajustes › Simuladores y Laboratorio estrena la tarjeta **«Funciones en prueba»**, encima del Laboratorio de pantallas heredadas (que no cambia). Va en los dos temas porque, desde el clásico, es la forma de volver al diseño nuevo sin tocar la URL.
  - **Primer interruptor, «Diseño nuevo»** (`role="switch"`): encendido, porque es el de por defecto desde el 19/10. Al moverlo recarga con `?tema=clasico` o `?tema=v2` y vuelve a Ajustes, a la tarjeta. Los enlaces con `?tema=` siguen funcionando y mueven el interruptor.
  - **Pantallas del rediseño:** debajo, agrupadas («Pantallas que van con «Diseño nuevo»»), Hoy, Movimientos, Importar y Clasificar. Cada una con qué hace, desde cuándo está en prueba, su fecha de revisión y su métrica.
  - **Revisión (P9):** a los 14 días la fila pregunta «Dos semanas en prueba: ¿se queda?» con «Graduar» o «Dos semanas más». El aviso «N por revisar» sale en la entrada Ajustes del menú y en su ancla, visible desde cualquier pantalla. Hoy no se toca porque está congelado hasta el 25/10. Las primeras revisiones saltan el **2/11** (Diseño nuevo y Hoy) y el **4/11** (Movimientos, Importar y Clasificar).
  - **Graduar solo anota la decisión con su fecha.** La versión de siempre no se borra: retirarla se hace después y con vuestro visto bueno (CLAUDE.md).
- **Cómo:**
  - `funciones-en-prueba.js` (nuevo): módulo UMD como los demás, con la lógica pura (catálogo, estado, revisión, graduar, aplazar) probada aparte y el pintado.
  - Estilos en `design-tokens.css`, para los dos temas. El interruptor apagado lleva borde para el 3:1 de WCAG 1.4.11.
  - `app.js` sin cambios. `tema-v2.js` sigue siendo el único que guarda la elección de tema y el script de `<head>` el único que la lee.
- **Desviaciones de la ficha y del prompt 3** (`ESTADO.md` §4):
  - El diseño nuevo nace encendido, no apagado (decisión 9).
  - La ficha decía «banderas en `ux-settings.js`», pero ese fichero no tiene banderas: es el reparto por titular.
  - Las pantallas no tienen interruptor propio, porque van con el tema; si alguna hay que apagar sola, se le añade su bandera.
  - Solo «Graduar» o «Dos semanas más», sin «Retirar», porque retirar código se consulta.
  - Las decisiones se guardan en este navegador, como la elección de tema.
  - Las métricas están escritas pero no se miden: es el medidor XGO-02, el siguiente PR (P10).
- **Pruebas:**
  - Nueva: `tests/xgo03-funciones-en-prueba.test.cjs` (7).
  - Dos e2e en `qa1`:
    - el interruptor va al clásico y vuelve, con la preferencia guardada y borrada por `tema-v2.js`;
    - con el reloj del navegador en el 3/11, dos revisiones, el aviso «2 por revisar» en el menú, graduar Hoy, aplazar el diseño nuevo y que persista tras recargar.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6106/6106 (+7), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Playwright (e2e, axe y rendimiento por pantalla): **209/209** (+2).
  - Capturas a 390 y 1440 px en claro y en oscuro, con el diseño nuevo y con el clásico, y con revisiones pendientes, revisadas.
- **Siguiente:** el medidor de utilidad XGO-02 (P10), en PR aparte. Sin él, la pregunta del 2/11 se contestará por impresión, no por datos.

## Cierre de sesión — 21 de octubre de 2026 (339): confianza de la propuesta en Clasificar y tarjeta de Registrar en el móvil

- **Qué pidió el hogar:** hacer aquí las dos tareas aparte que dejó la sesión 338.

**1 · Confianza de la propuesta en Clasificar (rediseño A5, prompt 5).**
- **Qué cambia (solo con el tema v2):** la caja «Propuesta» dice «confianza alta», «media» o «baja», como la referencia, y debajo el porqué en una frase. Desaparece la línea plegada «Aún sin confianza…». Lo elegido a mano («Elegida») no lleva confianza.
- **Definición** (`clasV2Proposal`, función pura en `views/clasificar-v2.js`). Solo usa datos que ya existían; no hay ninguna cifra ni porcentaje inventado. Dos señales:
  - **Reglas del hogar para el mismo comercio.** El comercio es la primera palabra del concepto con 3 letras o más que no dice cómo se pagó (fuera «compra», «tarjeta», «recibo», «bizum», «tpv»…). Así, «MERCADONA 5678» aprovecha la regla de «MERCADONA 1234». Las reglas de «solo este movimiento» no cuentan.
  - **Coincidencia de nombre**, la de siempre (al menos 4 caracteres), pero contando cuántas partidas encajan y quedándose con la más concreta.
  - **Alta:** 2 o más reglas del comercio a la misma partida (sin que el nombre apunte a otra), o una regla y además el nombre de esa partida en el concepto.
  - **Media:** una regla del comercio, o una sola partida por nombre (o varias si la más concreta contiene a las demás, «Seguro coche» frente a «Seguro»). Una regla que contradice el nombre también baja a media y lo dice.
  - **Baja:** el comercio ya tiene reglas a varias partidas, o encajan por nombre partidas distintas.
- **Por qué importa:** mitiga el riesgo que dejó abierto la 338. Si el banco mete referencias en el concepto, el mismo comercio sale en varios grupos, pero en cuanto uno tiene regla, los demás la llevan propuesta.
- **Lo que no cambia:** el asistente de importación sigue con su sugerencia de siempre (`datosImportarSuggestionFor`). Tocarla se hablaría aparte.

**2 · Tarjeta «Previsto, real y usado» de Registrar en el móvil (los dos temas).**
- **Causa:** la tarjeta es una fila flexible con el título y una rejilla de tres columnas `minmax(0, 1fr)`. La rejilla podía encogerse casi a cero en vez de bajar bajo el título, y a 390 px quedaban tres columnas de ~100 px con una palabra por línea (en la e2e, 12 px).
- **Arreglo** (`design-tokens.css`): la rejilla tiene base propia de 420 px, así que baja cuando no cabe al lado, y por debajo de 640 px va en una columna. El escritorio no cambia (109 px de alto antes y después); comprobado también a 600, 700, 768, 900, 1024 y 1280 px.

- **Pruebas:**
  - `tests/redis-a5-clasificar.test.cjs`: 14 (+5), un caso por nivel de confianza y los bordes.
  - `tests/registrar-regla-movil.test.cjs`: 2, nueva.
  - E2E: la de A5 comprueba la confianza «media» con una regla previa del mismo comercio. Una nueva a 390 px en los dos temas mide el ancho real de cada concepto de la tarjeta; sin el arreglo falla (12 px).
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6099/6099 (+7), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Playwright (e2e, axe y rendimiento por pantalla): **207/207** (+2).
  - Capturas de Clasificar a 390 y 1440 px en claro y en oscuro, y de la tarjeta de Registrar antes y después, revisadas.

## Cierre de sesión — 21 de octubre de 2026 (338): rediseño A5 — Clasificar por lotes

- **Qué pidió el hogar:** «adelante con Clasificar por lotes», por delante de «Funciones en prueba» (XGO-03). Es lo que hace útil la tarjeta «N conceptos sin partida» de la bandeja de Movimientos (A4).
- **Qué cambia (solo con el tema v2):**
  - La tarjeta «N conceptos sin partida» de la bandeja abre **Clasificar**: hoja inferior en el móvil y panel derecho de 400 px en escritorio, sin salir de la lista (`Clasificar.png`, HANDOFF §5b). El filtro «Sin partida» sigue en la lista.
  - **Grupos del mismo concepto** (la clave de las reglas, `movementMappingKey`), del que más suma al que menos, **5 por tanda** con su barra de progreso («1 de 5 · 3 más en otra tanda»).
  - Cada grupo: nº de movimientos, lo que suma en el mes del último y el importe típico (de menor a mayor).
  - **Propuesta:** la de siempre al importar (`datosImportarSuggestionFor`). **Sin confianza inventada**: el motor no la da, así que va plegada en una línea que dice de dónde sale la propuesta. Tarea aparte para calcularla (prompt 5).
  - **Alternativas:** hasta 3, las partidas con más reglas del mismo tipo que ya tiene el hogar; «Otra…» abre todas. Sin propuesta ni reglas, el selector sale directamente y «Aceptar» espera a que se elija.
  - **«Aceptar y siguiente»** crea la regla para siempre, con el aviso «Deshacer» de 10 s de siempre (`showUndoToast`). **«Saltar»** la deja en la bandeja.
  - **Al acabar la tanda:** las reglas creadas, cada una con su «Deshacer», los saltados y «Otros N» si quedan grupos.
  - **Escritorio:** atajos ↵ aceptar, 1-3 alternativas, S saltar, ⌘Z/Ctrl+Z deshacer.
- **Cómo:**
  - `views/clasificar-v2.js` (defer, antes de `app.js`) y un `<dialog id="clasificarV2">` en `index.html`: el fondo, el foco y Escape los pone el navegador.
  - Escribe en el mismo diccionario de reglas (`movementMappings`) y con la misma secuencia de refresco que el lote de Movimientos (`handleMovementsBulkApply`): guardar, recalcular reales, bandeja, filas del asistente de importación, guardar reales y repintar. No hay una cuarta forma de escribir una clasificación.
  - **Deshacer** devuelve la regla de antes y el valor de antes de cada real que la regla tocó (partida × mes, salvo meses cerrados y compras provisionales con tarjeta), y vuelve a recalcular. `applyMovementMappingsToActuals` solo escribe, nunca borra: sin guardar esos valores, deshacer dejaba el real inflado.
  - `app.js` **sin cambios**. Ningún motor se toca.
- **Desviaciones de la referencia** (`docs/rediseno/ESTADO.md` §4): confianza plegada; grupo por concepto y no por «comercio normalizado» (una regla solo se aplica a su clave; si el banco mete referencias en el detalle, el mismo comercio sale en varios grupos); «Ajustes › Reglas» no existe, así que el texto dice dónde se deshace de verdad.
- **Pruebas:**
  - Nueva: `tests/redis-a5-clasificar.test.cjs` (9).
  - Una e2e por ancho en `qa1` (390 y 1440 px): abrir desde la bandeja, hoja inferior o panel de 400 px, elegir con «Otra…», aceptar con su aviso, saltar con botón y con S, deshacer desde el resumen (el diccionario vuelve a ser idéntico) y cerrar.
  - **Ajustada:** la e2e de Movimientos v2 pulsa «Sin partida» en la lista en vez de en la bandeja, porque la tarjeta de la bandeja ahora abre Clasificar. Misma comprobación.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6092/6092 (+9), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Playwright (e2e, axe y rendimiento por pantalla): **205/205** (+2).
  - Capturas a 390 y 1440 px en claro y en oscuro, con y sin propuesta, revisadas. Encontrado y arreglado en ellas: con un concepto largo la hoja desbordaba y, al enfocar «Aceptar», tapaba la cabecera; ahora los botones van fijos abajo y el foco no desplaza la hoja.
- **Lo que no comprueba nada de esto:** que clasificar sea rápido con un extracto real. Octubre sigue con 0 movimientos importados; la primera tanda real es la prueba de verdad.
- **Siguiente del rediseño:** «Funciones en prueba» (XGO-03).

## Cierre de sesión — 21 de octubre de 2026 (337): rediseño A4, PR-2 — Importar v2

- **Qué pidió el hogar:** la segunda mitad de «Movimientos e Importar». Antes de construirla se le preguntaron dos cosas en las que el diseño choca con el asistente actual, y contestó con la recomendación en las dos (`docs/rediseno/ESTADO.md` §3b):
  - **P17, duplicados:** solo se descartan solos los **seguros**, los que coinciden en fecha, importe y concepto con algo ya registrado. Salen tachados y con «No es duplicado». Los parecidos (otro día u otro texto) y las capturas a mano siguen preguntando.
  - **P18, sin partida:** se importa igual y espera en la bandeja de Movimientos. Hasta tener partida no cuenta en los reales de ninguna.
- **Qué cambia (solo con el tema v2), en Registrar › Importar extracto:**
  - Arriba, «‹ Movimientos» e «Importar extracto».
  - **Sin fichero:** una tarjeta «CSV o Excel» que abre el input de siempre. Debajo, una línea plegada con lo que aún no existe: Compartir (XDA-02) y pegar el texto del PDF (XDA-03).
  - **Con fichero:**
    - Las líneas reconocidas, primero las que piden decisión, cada una con su estado: su partida, «sin partida: a la bandeja», duplicado tachado, o «¿Duplicado de …?» con dos botones. Se ven 8 y se puede pedir «Ver las N».
    - La cuenta del extracto.
    - El **cuadre**: saldo inicial + movimientos = saldo final, en cualquier orden del fichero. Si trae saldos y no cuadran, no se importa y dice entre qué fechas faltan movimientos (P11). Sin saldos, se importa con aviso.
    - El saldo final del extracto como saldo de la cuenta (WP-26).
    - «Importar N movimientos». Se desactiva y dice por qué mientras haya duplicados por decidir o el extracto no cuadre.
  - **Al importar:** la confirmación y el lote de siempre. Después, «N movimientos importados» con «Ver en Movimientos», «Deshacer» (el «Deshacer último lote» de siempre) e «Importar otro».
  - **Sigue a la vista:** la lectura del fichero (WP-51, «Cómo he leído…») y sus avisos.
  - **El asistente de cuatro pasos** sigue entero tras «Ver el asistente de siempre». Con él abierto, los duplicados se deciden allí uno a uno, como antes.
- **Cómo:**
  - `views/importar-v2.js` (defer, antes de `app.js`) es otra cara del mismo asistente: `datosImportarSession`, `datosImportarApply` y `handleDatosImportarConfirmar`.
  - El cuadre usa `statementContinuity` del motor de saldos (`canonical-balance-pulse.js`). Ningún motor se toca.
  - `app.js` +1 línea: `renderDatosImportar` avisa a la v2.
- **Desviaciones de la referencia:** en `docs/rediseno/ESTADO.md` §4.
  - Importar sigue en Registrar, no es una pantalla propia; moverlo es parte de la navegación de 5 destinos.
  - La «fecha dudosa» por línea la cubre la lectura del fichero (WP-51).
  - La cobertura tras importar es XDA-04.
- **Pruebas:**
  - Nueva: `tests/redis-a4-importar.test.cjs` (8).
  - Una e2e por ancho en `qa1` (390 y 1440 px). Recorre: duplicado seguro tachado, parecido que bloquea hasta decidir, cuadre, cuenta, importar con confirmación, deshacer y asistente de siempre.
  - **Ajustadas:** las 6 pruebas que recorren el asistente de cuatro pasos (WP-26, WP-51, WP-53, WP-54 y dos de axe) lo abren antes con «Ver el asistente de siempre». No se relaja ninguna comprobación.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6083/6083 (+8), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Playwright (e2e, axe y rendimiento por pantalla): **203/203**.
  - Capturas a 390 y 1440 px en claro y en oscuro, revisadas.
- **Encontrado de paso, sin tocar** (anterior a esta sesión): en el móvil, la tarjeta «Una regla en las cuatro pestañas» de Registrar pinta sus tres columnas (Previsto, Real, Usado) a 390 px y el texto queda roto en una palabra por línea. Pide una tarea aparte: plegarla o pasarla a una columna.
- **Siguiente del rediseño:** «Funciones en prueba» (XGO-03) y, después, Clasificar por lotes (A5), que es lo que hará útil la bandeja «N conceptos sin partida».

## Cierre de sesión — 21 de octubre de 2026 (336): rediseño A4, PR-1 — Movimientos v2

- **Qué pidió el hogar:** «adelante con Movimientos e Importar» (21/10). Pasa delante de «Funciones en prueba» (XGO-03) en el orden de `docs/rediseno/ESTADO.md` §8, porque sin movimientos las demás pantallas enseñan datos vacíos. Va en dos PR (P12): este es Movimientos; Importar es el siguiente.
- **Qué cambia (solo con el tema v2, que es el de por defecto):** Movimientos según `Movimientos.png` y `MovimientosDesktop.png`.
  - **Cabecera:** «Movimientos», buscar e Importar. En escritorio, también «Cierre de <mes>».
  - **Bandeja:**
    - «N conceptos sin partida»: filtra la lista. Dar partida a un movimiento se la da a los del mismo concepto.
    - La tarjeta de anomalías (WP-36) sigue a la vista, como parte de la bandeja.
  - **Una línea plegada** con lo que la referencia enseña y aún no existe: extracto por Compartir (XDA-02), cobros confirmados por el extracto (XDA-08) y cobertura de 90 días por cuenta (XDA-04).
  - **Filtros:** «Todas», uno por cuenta y «Sin partida». El buscador busca por concepto, importe o partida.
  - **Lista por día:**
    - Cada movimiento lleva su partida como etiqueta, o «¿partida?» con borde discontinuo si no tiene.
    - Los ingresos van en verde con «+».
    - Enseña 40 y se pide «Ver más».
    - En escritorio es una tabla con Fecha, Concepto, Cuenta, Partida e Importe.
  - **Al final**, el acceso a Cierre.
  - **Con 0 movimientos**, un solo bloque que lleva a Importar. La tarjeta de anomalías, que solo repetiría «importa el extracto», queda tras el detalle.
  - **Tocar un movimiento** abre el panel de detalle de siempre, donde se cambia su partida.
  - **«Ver todo el detalle»** devuelve la vista de siempre entera: rango, tipo de acción, selección en lote, comercios y totales.
- **Cómo:**
  - `views/movimientos-v2.js` (defer, antes de `app.js`), con el patrón de A3.
  - Dos contenedores en `#movements`: cabecera y bandeja arriba, lista debajo de la tarjeta de anomalías (orden con CSS).
  - `app.js` +5 líneas: la llamada al pintar Movimientos y `openMovementDetailRow`, que separa abrir el panel de buscar la fila por índice.
  - Estilos en `tema-v2.css`, bajo `:root[data-tema="v2"]`. Ningún motor tocado.
- **Desviaciones de la referencia:** recogidas en `docs/rediseno/ESTADO.md` §4.
  - Clasificar como panel derecho de 400 px es A5.
  - La bandeja de decisiones de Hoy no se mueve aquí mientras Hoy esté congelado (hasta el 25/10).
  - Cifras de la referencia como «cuota esperada ✓» o «+18 % vs. media» no se pintan: no hay motor que las dé por movimiento.
- **Pruebas:**
  - Nueva: `tests/redis-a4-movimientos.test.cjs` (9).
  - Una e2e por ancho en `qa1` (390 y 1440 px). Recorre vacío → Importar, lista por día, filtros, panel de detalle, vista de siempre y que no haya desborde.
  - **Ajustadas:**
    - Las dos de WP-36 abren el detalle cuando no hay movimientos, que es donde queda ahora la tarjeta. El helper que siembra anomalías repinta la vista, como haría una importación.
    - `m1-m11` extrae también `openMovementDetailRow`.
    - No se relaja ninguna comprobación.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6075/6075 (+9), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Playwright (e2e, axe y rendimiento por pantalla): 199/201 en la primera pasada. Las 2 que fallaron eran las nuevas de A4: esperaban «+3000» y la app pinta, bien, «+3.000 €». Corregida la expectativa, pasan 2/2.
  - Capturas a 390×844 y 1440×900, en claro y en oscuro, revisadas frente a la referencia.
- **Siguiente:** A4 PR-2, Importar. Antes de construirlo hacen falta dos decisiones del hogar. La referencia descarta los duplicados sola (con deshacer) y deja lo dudoso para la bandeja, y el asistente actual pide una decisión explícita en cada caso.

## Cierre de sesión — 21 de octubre de 2026 (335): desalojo de `app.js`, PR-2: Partidas y el motor de escenarios salen a sus scripts

- **Qué pidió el hogar:** el bloque C del plan de hoy, el PR-2 del desalojo (XGO-01, P6: Partidas + Escenarios). Lo pidió en esta misma sesión, sin esperar a confirmar en el móvil que el PR-1 va bien.
- **Qué cambia: nada visible.**
  - **113 funciones** pasan tal cual, sin cambiar una coma, a scripts clásicos que se cargan con `defer` antes de `app.js`:
    - **72 de Plan › Partidas a `partidas-ui.js`:** la tabla de gestión, el alta y la edición por lotes, el editor de series, el simulador «¿y si…?», los hitos, los escenarios fantasma y el gráfico.
    - **41 del motor de escenarios al nuevo `escenarios-ui.js`:** catálogo de tipos, también los propios del hogar, campos, cálculo, escenarios guardados y la retirada de lo aplicado.
  - El motor **no** va a `views/escenarios.js`. Esa vista se descarga al visitarla, y el motor lo usan Plan › Partidas, la segunda opinión y el comparador de estrategias de deuda, que no la cargan. Si estuviera ahí, esas pantallas tendrían que esperar a la red.
  - **`app.js` baja de 34.977 a 33.129 líneas (−1.848)** y el techo de ARQ-4, de 35.107 a **33.259**, por el mismo trinquete (P7). Con las cinco pruebas que lo repiten.
  - `escenarios-ui.js` se añade a `index.html`, a `tools/build-public-site.mjs`, a `service-worker.js` y a `FICHEROS_APP`. Sube la versión `?v=` de `partidas-ui.js`.
- **Cómo se eligió qué mover.**
  - En Partidas, las funciones de su pantalla por su nombre (`*Partidas*`, `partidas*`, más el editor de series). Se deja fuera `ajustesPartidasOverThreshold`, que es de Ajustes.
  - En Escenarios, las del motor (`*escenarioMotor*`, más las tres `retract*FromEscenario`).
  - Se dejan en `app.js` las del modelo de planificación que usa toda la app (`planningSectionsForMonth`, `planningBreakdownForForecastMonth`…), porque no son de la pantalla.
- **Cómo se comprobó que no cambia nada.**
  - **Equivalencia:** antes y después hay las mismas 1.811 funciones de primer nivel entre `app.js`, `partidas-ui.js` y `escenarios-ui.js`, idénticas byte a byte. Las 1.817 líneas que no son funciones (ni comentarios ni líneas en blanco) son idénticas y van en el mismo orden.
  - **Antes de mover:** ninguna de las 113 se declara en otro script ni se reasigna.
- **Pruebas.**
  - Solo cambió una por la mudanza: `ola2-p1-series-rows-memo` recortaba `availableSeriesRows` hasta la función que la seguía en `app.js` (`selectedSeriesRow`, que se ha ido). Ahora la recorta hasta su cierre. No se relaja nada.
  - Prueba nueva en `tests/xgo01-sin-funciones-duplicadas.test.cjs`: Partidas y el motor viven fuera de `app.js`, se cargan antes que él y el motor no está en la vista bajo demanda.
- **Validación (sobre `main` sin #531):**
  - `npm run verify` en verde, salida 0: `npm test` 6052/6052 (+1), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Playwright: e2e, axe y rendimiento por pantalla, 199/199.
  - Repetido sobre `main` con #531: `npm test` 6066/6066, lint y typecheck en verde.
- **Lo que queda de XGO-01:** el desalojo está hecho: entre los dos PR han salido 4.319 líneas. Falta la otra mitad de la propuesta, la prueba de CI de «uno entra, uno sale» (GOV-02). Siguiente en el orden del rediseño: «Funciones en prueba» (XGO-03), luego el medidor de utilidad (XGO-02), luego Movimientos e Importar (A4).

## Cierre de sesión — 21 de octubre de 2026 (334): WP-41 publicado, límite de 3 en curso aplicado y panel con «construido» y «comprobado»

- **Qué pidió el hogar:** arrancar sesión, analizar el backlog y el panel de seguimiento y proponer un plan. Aprobado tal cual: A (publicar lo hecho), B (que el panel diga la verdad) y C (PR-2 del desalojo), con las cuatro decisiones recomendadas.
- **Decisiones del hogar (21/10):**
  - «Esperando al hogar» cuenta como construido (50 %) y nunca como comprobado.
  - Hoy congelado hasta el 25/10: si para entonces no está H-02, la congelación se levanta (`BACKLOG_DEFINITIVO.md` §4).
  - La regla de parada de la Ola 1 se aplica: sin lecturas de M-HOY ni M-ADOP, no se abre ningún paquete nuevo.
  - PR-2 del desalojo en esta misma sesión.
- **A · WP-41, cuarta entrega publicada.** Llevaba desde el 16/10 en la rama `claude/gracious-brahmagupta-mjdhhj` (f8db014), 38 commits por detrás de `main`. Entró sin conflictos. Es la lista plegada y de solo lectura «N cargos que se repiten cada mes y que no he marcado» en Deuda › Contratos (detalle en `docs/WP41_DISENO.md` §8). La línea de «Novedades» lleva la fecha de hoy, que es cuando llega al hogar.
- **B · El panel y el backlog dicen lo mismo, y lo dicen bien.**
  - **Hallazgos al cruzar el panel con los documentos:**
    - 25 paquetes «en curso» con un límite de 3 aprobado el 19/10.
    - WP-23, WP-28 y WP-33 tenían el estado mal escrito («curso») y pesaban 0: el panel enseñaba 58,7 % y los documentos, 61,9 %.
    - La pestaña del hogar estaba vacía, ni siquiera H-01. Tampoco había ninguna lectura de métricas.
    - WP-06 no tenía registro.
  - **Plantilla del panel** (`docs/plan/panel-seguimiento.html`):
    - Dos estados nuevos, «esperando al hogar» y «aparcado», con su peso en `docs/plan/plan-definitivo.json`.
    - Un estado mal escrito se lee como el bueno.
    - Las cifras se reparten en cinco: avance construido, **avance comprobado** (solo métricas leídas con datos reales y en objetivo), previsto, desvío y paquetes hechos, con los esperando y los aparcados.
    - «En marcha · N de 3» cuenta el rediseño y avisa si se supera el límite.
    - Filtro nuevo «Esperando al hogar». El PR se muestra como número y no como enlace.
    - Comprobado con un navegador y una base simulada, a 1280 y a 390 px.
  - **Criba de los 25 paquetes:**
    - **En curso:** WP-23, por la fecha del 14/11 y porque contrastar los parámetros legales no depende del hogar. Con el rediseño, 2 de 3.
    - **Esperando al hogar (21),** cada uno con su tarea en la nota: WP-06, WP-29, WP-31, WP-34 a WP-36, WP-38 a WP-41 y WP-43 a WP-53.
    - **Aparcados:** WP-28, WP-37 y WP-42.
    - **Hecho:** WP-33, porque lo usan WP-08, WP-16 y WP-51.
  - **Resultado:**
    - **Construido: 63,2 %** (87 de 137,75 sesiones; el panel da 63,6 % porque no cuenta WP-54).
    - **Comprobado: 0 %.**
    - El índice plan/real de 4,8 que da el panel mide lo construido, no lo que sirve.
  - Documentos al día: `BACKLOG_DEFINITIVO.md` (§0, §1, §4 y §12) y `docs/ESTADO_TAREAS_Y_FASES.md` (§1 y la columna de estado de los 25).
- **Revisión mensual de Nielsen:** al día. La última fue el 15/10 y la siguiente vence el 14/11.
- **Validación (A y B, en la rama):**
  - `npm run verify` en verde, salida 0: `npm test` 6065/6065 (+14 de WP-41), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Repetido `npm test` con los cambios de B: 6065/6065.
  - Playwright: e2e 111/111 y axe 85/85.
- **Pendiente de esta sesión:** C, el PR-2 del desalojo, en un PR aparte. Al fusionar este, se escribe la criba en la base del panel y se vuelve a publicar en la misma URL.
- **Hogar, esta semana:**
  - H-02, antes del 25/10: 5 min.
  - H-03, ya vencida: 20 min.
  - Importar el extracto de octubre de cada cuenta: 15 min.
  - Antes del 1/11: tarjetas, asignación personal y saldos en «Real manual».

## Cierre de sesión — 20 de octubre de 2026 (333): cierre del día y panel de seguimiento al día

- **Publicado hoy en `main`,** todo con el CI en verde y desplegado:
  - #522: «meses desde la última revisión» con el día local (325).
  - #524: el log del CI se lee entero cuando falla una prueba de navegador (327).
  - #525 y #526: desalojo de `app.js`, PR-0 y PR-1 (328 y 329). `app.js` pasa de 37.448 a 34.977 líneas y su techo, a 35.107.
  - #527: el fallo intermitente de la CIRBE (330).
  - #529: O-6 cerrado y marcado para recuperar (331).
  - De otra sesión, en paralelo: #523 (326) y #528, el silencio de las notificaciones de E9 con el día del hogar (332).
- **Panel de seguimiento** (`BACKLOG_DEFINITIVO.md` §12, protocolo):
  - WP-05 pasa a «hecho» y WP-13 a «hecho» con alcance reducido, con su historial.
  - Hay registro del día: `2026-10-20-cierre`.
  - La página se volvió a generar con `tools/build-plan-panel.mjs` y se publicó en la misma URL, porque cambió el plan (WP-13 a 0,75 sesiones). Antes se comprobó que la versión publicada era exactamente la plantilla del repositorio con el plan anterior, así que no se pisó nada.
- **Corregida una incoherencia** que el registro del panel señalaba desde el 17/10. La pestaña «Tareas del hogar» y la tarea H-03 decían que los datos fiscales van «por el chat»; la regla vigente desde el 16/10 (`docs/WP23_DISENO.md` §8) es teclearlos en la app, en Herramientas avanzadas › Fiscal › «Tus datos fiscales». Se corrigió en `docs/plan/panel-seguimiento.html`, en `docs/plan/plan-definitivo.json` (WP-23, H-03 y el hito del 20/10), en `docs/ESTADO_TAREAS_Y_FASES.md` y en `BACKLOG_DEFINITIVO.md` (§7, §8 y §12). Las cifras de la hipoteca van en Deuda › Contratos.
- **Revisión mensual de Nielsen:** al día. La última fue el 15/10 y la siguiente vence el 14/11.
- **Para la próxima sesión:**
  - **PR-2 del desalojo** (Partidas + Escenarios), después de un día del PR-1 en el móvil. El PR-0 ya deja preparada la herramienta (`tests/helpers/codigo-app.cjs`, `FICHEROS_APP`). El inventario y la prueba de equivalencia se rehacen con los scripts descritos en la entrada 329.
  - **WP-12:** su fallo intermitente sigue sin causa (70/70 en local con la CPU saturada). El próximo fallo se lee en el log, que ahora está entero.
  - **Hogar:**
    - usar Registrar y Movimientos en el móvil (prueba real del PR-1 en Safari de iOS);
    - teclear los datos fiscales en la app (H-03, vencía hoy; lista con euros antes del 15/11);
    - antes del 1/11: tarjetas, asignación personal y saldos en «Real manual».
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6049/6049 (incluida `plan-seguimiento-sincronizado`), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Repetido tras traer `main` con #528: 6051/6051.

## Cierre de sesión — 20 de octubre de 2026 (332): el silencio de las notificaciones se mide con el día del hogar

- **Qué pidió el hogar:** arreglar también `mutedUntil` en `canonical-e9-notifications.js`, lo único que la 326 dejó pendiente de los «hoy» en UTC.
- **El fallo.** `deliveryDecision` comparaba `mutedUntil` con el día UTC de `now`. Entre las 0 h y la 1-2 h en Madrid, un silencio «hasta ayer» seguía callando las alertas de hoy.
- **Qué cambia (solo el motor):**
  - `deliveryDecision` acepta `localDate` (`AAAA-MM-DD`, el día del hogar). Es el mismo patrón que `localTime`, que ya recibía para las horas de silencio. Así un servidor en UTC puede decidir con el día del hogar.
  - Sin `localDate`, usa el día local del proceso que decide, no el de UTC. En el navegador es el día del hogar.
  - El último día del silencio sigue callado: la comparación sigue siendo `mutedUntil >= hoy`.
  - `a5-remote-services.js` ya reenvía todo el `input`, así que no cambia. La app sigue sin llamar a `deliveryDecision`: quien conecte el envío real deberá pasar `localDate` junto a `localTime`.
- **Pruebas nuevas (2), las dos fallan con el motor anterior:**
  - `tests/canonical-e9-notifications.test.cjs`: con `localDate` explícito, un silencio hasta el 31/10 ya no calla nada el 1/11, aunque `now` en UTC siga siendo el 31/10.
  - `tests/dia-local-hoy-hogar.test.cjs`: lo mismo sin `localDate`, en el proceso hijo con `TZ=Europe/Madrid` y el reloj a las 00:30 del 1/11.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6051/6051 (+2), lint, typecheck, accesibilidad (1623 IDs únicos), rendimiento, build, privacidad y smoke.
  - `npm test` con `TZ=Europe/Madrid`: 6051/6051.

## Cierre de sesión — 20 de octubre de 2026 (331): `O-6` cerrado y marcado para recuperar

- **Qué dijo el hogar (20/10/2026):** «No hice la verificación, cierra O-6» y, a continuación, «marca el backlog para recuperar O-6 en el futuro».
- **Qué se decide.** La conexión bancaria PSD2 (CaixaBank y Banco Mediolanum, vía Enable Banking) se cierra por falta de dato, como decía la regla de `docs/ND13_SPIKE_CONEXION.md`. No se conecta ningún banco; los saldos siguen con el «Pulso de saldos» (WP-26) y el saldo final del extracto (ND-02).
- **Marcado para recuperar** (`BACKLOG_DEFINITIVO.md` §6). O-6 no es una de las 104 propuestas, así que no va en §5, que cuenta la prueba de sincronización.
  - **Disparador:** que el hogar lo pida, o que la frescura de saldos del panel de uso (días con saldos de ≤ 3 días) baje del 90 % dos semanas seguidas con ≥ 7 días de uso. Ese umbral ya lo mide `usage-panel.js`.
  - **Cuándo se mira:** en la revisión de enero de 2027 (§7) y en cada revisión mensual.
  - **Primer paso al recuperarlo:** la verificación práctica de ≈ 20 min y su tabla de decisión. No se construye nada antes.
- **Consecuencias, ya escritas antes:**
  - **WP-05 hecho.**
  - **WP-13 cierra con alcance reducido:** el PR-1 (índices tecleados con fecha) está en uso y el **PR-2 (fuente oficial) se archiva** (`docs/WP13_DISENO.md`). No cumple su «hecho cuando», así que sus 0,75 sesiones **salen del plan en vez de contarse como hechas**: en `docs/plan/plan-definitivo.json`, WP-13 pasa a 0,75 sesiones y la Ola 2, a 30,75.
  - **WP-50:** la descarga del índice de vivienda sigue siendo tecleada.
- **Avance del plan:** **61,9 %** (85,25 de 137,75 sesiones; antes 61,4 %, 85,1 de 138,5). 23 paquetes hechos. Es un cambio de contabilidad por la decisión, no trabajo nuevo.
- **Matiz anotado para el hogar** (`docs/ND13_SPIKE_CONEXION.md`). Leer el Euribor del BCE o un índice del INE es leer un dato público, no dar acceso al banco: es otro riesgo, con su propia revisión NTC-06. Se ató a O-6 porque WP-05 frenaba cualquier conexión externa. Si se quiere el Euribor automático para la revisión de la hipoteca de marzo (WP-20, preaviso a primeros de enero), se propone aparte.
- **Ficheros:** `BACKLOG_DEFINITIVO.md` (§0, §6 y §7), `docs/ND13_SPIKE_CONEXION.md`, `docs/ESTADO_TAREAS_Y_FASES.md`, `docs/WP13_DISENO.md`, `docs/plan/plan-definitivo.json`, `MANUAL_USUARIO.md`, y los comentarios de `canonical-rate-indices.js` e `index.html`. Ningún cambio de comportamiento.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6049/6049 (incluida la prueba que sincroniza el plan con el backlog), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.

## Cierre de sesión — 20 de octubre de 2026 (330): la prueba del aviso de la CIRBE tenía menos tiempo del que necesita

- **Qué pidió el hogar:** publicar el arreglo del fallo intermitente de WP-40 (20/10/2026), tras la investigación de los dos fallos que se repetían en el CI (WP-12 y WP-40).
- **Causa, reproducida.**
  - Con la CPU de la máquina saturada y 6 navegadores a la vez, la prueba e2e «el aviso de la CIRBE solo existe si hay un informe tecleado…» (`qa1-flujos-completos.spec.cjs`, WP-32/WP-40) falló **3 de 10** veces por «Test timeout of 30000ms exceeded».
  - Las trazas de las tres dicen lo mismo: **todas las comprobaciones pasan** y el tiempo se acaba en el último paso, entre los 30 y los 31 s.
  - La prueba carga la app entera cuatro veces (la del principio, dos para partir de cero y una con el informe) y descarga el `.ics`. En esas condiciones tarda una mediana de **29,3 s**, justo en el límite de 30 s que Playwright pone por defecto.
  - **No es un fallo de la app:** su tiempo de carga lo vigila su propia prueba de presupuesto (5.000 ms).
- **Arreglo:** `test.setTimeout(90000)` en esa prueba, con un comentario que lo explica. Es la convención que ya usan otras cinco pruebas del repositorio. No cambia nada de lo que se comprueba. Con él: **12/12** en las mismas condiciones (máximo 30,9 s).
- **WP-12, sin resolver.** Las cinco pruebas del backtest de liquidez pasaron **70 de 70** veces, también con la CPU saturada. Tardan como mucho 20,8 s, lejos del límite, así que su fallo en el CI (dos en tres días) no se explica por tiempo. No se toca nada sin causa. Desde el #524 el log del CI se lee entero: el próximo fallo dirá qué pasa, y el `afterEach` de esas pruebas vuelca el estado de la página.
- **Validación:** `npm test` 6049/6049 y lint en verde; la prueba de la CIRBE, 12/12 con la CPU saturada.

## Cierre de sesión — 20 de octubre de 2026 (329): desalojo de `app.js`, PR-1 — Registrar y Datos salen a sus scripts

- **Qué pidió el hogar:** el plan de hoy, aprobado: tras el PR-0 (#525), la primera mitad del desalojo (XGO-01, P6: Registrar + Datos). Partidas + Escenarios, mañana, tras un día de este PR en el móvil.
- **Qué cambia: nada visible.**
  - **112 funciones** pasan tal cual, sin cambiar una coma, a los scripts clásicos que ya se cargaban con `defer` antes de `app.js`:
    - **76 de Registrar a `registrar-ui.js`:** saldos, reales del mes, «Registrar mes», datos manuales, carga por lotes y por Excel, recibos.
    - **36 de Datos a `datos-ui.js`:** Movimientos, importación de extractos, auditoría de datos, enlaces y resúmenes de Herramientas › Datos.
  - Siguen siendo funciones globales del mismo ámbito y ya existen cuando `app.js` arranca. Solo se movieron declaraciones de función: nada se ejecuta al cargar.
  - **`app.js` baja de 37.448 a 34.977 líneas (−2.471)** y el techo de ARQ-4 baja de 37.495 a **35.107** por el trinquete que eligió el hogar (P7: lo que queda + ~130). Las cuatro pruebas que repiten el techo (FIS-1, WP-14/27, WP-15 y WP-30) se ajustan con él.
- **Cómo se eligió qué mover.** Un inventario por los identificadores del DOM: funciones que solo tocan elementos de las secciones de Registrar (`registrar`, `registrar-mes`, `data-entry`, `update-hub`, `update-data`) o de Datos (`datos-importar`, `herramientas-datos`, `data-audit`, `movements`), más los ayudantes a los que solo llaman ellas.
  - Se dejaron fuera 6 que tocan esos elementos pero son de Hoy o de Cierre (`homeMarginTile`, `homePendingActualsReminder`, `homeImportSessionCandidate`, `e17SearchUsageWeight`, `renderCierreReportArchive`, `handleAlertRuleAction`).
  - **El cargador del motor OCR de tickets (`loadReceiptOcrEngine`) se queda en `app.js`**, junto a su URL y su huella SRI. Moverlo obligaba a tocar la prueba de seguridad RQ-13 (`ntc6-conexiones-externas`), y `ESTADO.md` §4 dice que no se relaja.
- **Cómo se comprobó que no cambia nada.**
  - **Equivalencia:** antes y después hay las mismas 1.931 funciones de primer nivel entre `app.js`, `registrar-ui.js`, `datos-ui.js` y `partidas-ui.js`, idénticas byte a byte. El código que no es función (1.820 líneas) es idéntico y en el mismo orden.
  - **Antes de mover:** ninguna de las 112 se declara en otro script ni se reasigna en ninguno. Si lo estuviera, el orden de carga, que antes ponía siempre `app.js` al final, cambiaría cuál gana.
  - **Caché:** el service worker guarda en caché todos los ficheros de cada versión del sitio a la vez, así que no puede servir un `app.js` nuevo con un `registrar-ui.js` viejo. Sin service worker, se sube la versión (`?v=`) de los dos ficheros de destino. La de `app.js` no se toca: la fijan 26 pruebas, y un `app.js` viejo en caché aún lleva las funciones (duplicadas, sin efecto).
- **Pruebas.**
  - **Ninguna prueba se tocó por las funciones movidas:** el PR-0 ya leía el código de la app entero.
  - **Prueba nueva:** `tests/xgo01-sin-funciones-duplicadas.test.cjs` (2). Hace que cada función de primer nivel se declare en un solo script del sitio (170 de `index.html` más las vistas de `VIEW_CHUNKS`), porque partir `app.js` abre la puerta a que una anule a otra en silencio. También fija que Registrar y Datos viven fuera de `app.js` y que el cargador del OCR sigue en él.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6049/6049 (+2), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - E2e, a11y y rendimiento por pantalla de Playwright: **199/199** (17,9 min, 0 líneas `[WebServer]`).
  - Presupuesto de carga (mediana de «Hoy con contenido» en visita repetida, misma máquina): PR-1 2.924, 2.849 y 2.777 ms frente a `main` 2.813 y 2.846 ms. Es la misma cifra dentro del ruido, porque se cargan los mismos bytes repartidos en los mismos ficheros. Presupuesto: 5.000 ms.
  - En la primera pasada local, una prueba de WP-30 falló al abrir el navegador («Target page, context or browser has been closed»), sin llegar a comprobar nada. Repetida sola, pasó 3/3. La pasada completa de arriba es la que cuenta.
- **Siguiente paso:** PR-2 (Partidas + Escenarios) mañana, después de un día de uso real de este PR en el móvil (Safari en iOS aún no tiene pruebas en el CI, P14).

## Cierre de sesión — 20 de octubre de 2026 (328): desalojo de `app.js`, PR-0 — las pruebas leen el código de la app, no solo `app.js`

- **Qué pidió el hogar:** el plan de la sesión de hoy y, aprobado, empezar por el PR-0 (20/10/2026). Es el paso previo al desalojo de `app.js` en dos PR (XGO-01, P6 del cuestionario): Registrar y Datos primero, Partidas y Escenarios después.
- **Por qué hacía falta.** 389 ficheros de prueba leían `app.js` a pelo y 220 de ellos sacan funciones por su nombre con su propio `extractFunction` (1.270 llamadas). Una función que se muda a un script clásico cargado antes que `app.js` sigue siendo la misma función global para la app, pero las pruebas dejaban de encontrarla. **Ensayo:** mover 8 funciones de Registrar (87 líneas) a `registrar-ui.js` rompía **22 pruebas sin tocar la app**. El desalojo mueve más de 100 funciones, así que la mayor parte del trabajo habría sido reparar pruebas a mano.
- **Qué cambia (solo pruebas; la app no cambia):**
  - **`tests/helpers/codigo-app.cjs`**, nuevo: `codigoApp(...extra)` devuelve `app.js` seguido de los ficheros que reciben lo desalojado (`registrar-ui.js`, `datos-ui.js` y `partidas-ui.js`; el PR que desaloje a otro fichero lo añade a `FICHEROS_APP`) y de los que pida cada prueba (p. ej. `views/escenarios.js`). `app.js` va primero, así que las pruebas que comparan posiciones dentro de él siguen igual.
  - **389 pruebas** pasan a `codigoApp()`, con un cambio automático. Las 43 que ya concatenaban vistas a mano quedan como `codigoApp("views/x.js")`, sin duplicar `partidas-ui.js`. Se quitan 157 declaraciones que quedaban sin uso (`fs`, `path`, `root`, `read`).
  - **Las que tratan `app.js` como fichero lo siguen leyendo directamente:** el techo de líneas (ARQ-4, y cuatro pruebas más que lo repiten: FIS-1, WP-14/27, WP-15 y WP-30), la versión minificada (OPT-3) y la que comprueba que el código de WP-24 vive en `partidas-ui.js` y no en `app.js`.
  - **Prueba nueva:** `tests/xgo01-codigo-app-pruebas.test.cjs` (3). Impide volver a leer `app.js` con `fs.readFileSync` fuera de esas excepciones, comprueba que los ficheros de `FICHEROS_APP` son scripts clásicos cargados con `defer` antes de `app.js` y fija qué devuelve `codigoApp()`.
- **Comprobado:** con el ayudante, el mismo ensayo de 8 funciones deja **6.044/6.044 en verde sin tocar ninguna prueba** (el ensayo se deshizo; `app.js` no cambia en este PR).
- **Siguiente paso:** PR-1 (Registrar y Datos a `registrar-ui.js` y `datos-ui.js`, solo declaraciones de función, con prueba de equivalencia y bajada del techo por trinquete, P7). Partidas y Escenarios al día siguiente, después de un día del PR-1 en el móvil.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6047/6047 (+3), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. `app.js` sin cambios (37.448 de 37.495).

## Cierre de sesión — 20 de octubre de 2026 (327): el servidor de las pruebas en navegador solo registra lo que falla

- **Qué pidió el hogar:** silenciar el log del servidor web de Playwright (20/10/2026).
- **Por qué hacía falta.** La ejecución de `main` tras el PR 522 falló en dos e2e que no tocaba: el backtest de liquidez (WP-12 «con saldos manuales…», su segundo fallo en tres días) y la conciliación con la CIRBE (WP-40). En local pasan 8 de 8. No se pudo saber por qué fallaban en el CI:
  - `python3 -m http.server` dejaba una línea `[WebServer] GET … 200` por fichero servido, unas 120.000 por ejecución.
  - La herramienta que lee el log solo entrega el final, y el error y el volcado de estado del `afterEach` de WP-12 quedaban fuera.
  - Las trazas del #520 no se pueden descargar desde este entorno (el proxy lo bloquea).

  Se relanzó una vez el trabajo fallido de `main`.
- **Qué cambia.**
  - **`tools/serve-dist.py`** sirve `dist/` igual que antes. Solo registra las peticiones con respuesta 4xx/5xx y no anota las conexiones que el navegador corta al cambiar de página (`BrokenPipeError`/`ConnectionResetError`). Los errores de arranque y los demás errores del servidor se siguen viendo.
  - **`playwright.config.cjs`** lo arranca en lugar de `python3 -m http.server`.
  - **Prueba nueva:** `tests/ci-servidor-pruebas-silencioso.test.cjs` arranca el servidor y comprueba que una petición correcta no deja línea y una 404 sí.
- **Siguiente paso:** el próximo fallo de WP-12 o WP-40 se podrá leer entero en el log. Ahí se busca la causa, en lugar de relanzar.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6037/6037, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Repetido tras traer `main` con la 326 (#523): 6044/6044.
  - E2e y a11y completas con el servidor nuevo: 196/196, con 0 líneas `[WebServer]` y 43 KB de log en total. Antes, solo esas líneas sumaban varios MB.

## Cierre de sesión — 20 de octubre de 2026 (326): el resto de «hoy» en UTC pasa al día local del hogar

- **Qué pidió el hogar:** revisar los ~20 usos de `new Date().toISOString().slice(0, 10)` (y variantes) que dejó anotados la 325, pasar al día local los que son «el día del hogar» y dejar en UTC solo lo técnico.
- **Pasan al día local (23 usos):**
  - **`app.js` (19, con `isoLocalDate`):** fecha por defecto de la captura rápida E17 (`e17ParseQuickCaptureQuery`, `e17QuickCaptureHtml`, `handleE17QuickCapture`); contador de visitas por pantalla (`recordViewVisit`); fecha de saldo por defecto (`defaultBalanceDate`); nombres de los ficheros exportados (copia, inventario, conciliación, borrador de la renta, paquete de decisión, informe certificado, CSV de movimientos); «Generado:» del resumen del mes; estado del plan DCA; frescura de la bandeja previa (`asOf`); fecha por defecto del ticket por OCR (dos usos); plazos de las alertas UX (`uxDateAfterDays`); foto diaria de la salud financiera.
  - **`views/analisis.js`:** «repetir suscripción» apunta el movimiento con el día local.
  - **`canonical-e11b-inbox.js`:** `freshness()` ya recibía `asOf` (la app lo pasa); sin él, ahora cae al día local en vez de al de UTC. El motor sigue sin depender de `app.js`.
  - **`p2-ui.js` (2, con un `localDay` propio del módulo):** la fecha por defecto del formulario y «recuperable hasta» de un documento borrado, que además se calcula con 30 días de calendario y no con 30 × 24 h (con el cambio de hora de octubre salía un día antes).
- **Se quedan como estaban, a propósito:**
  - `app.js` · `e17ExtractNaturalDate` (2): ya parte de los componentes locales y hace la aritmética en UTC, que es lo correcto.
  - `app.js` · `isoFromWorkbookValue` (2): leen valores de una hoja de cálculo, no «hoy». La rama `Date` no se usa porque `XLSX.read` va sin `cellDates`.
  - `p2-ui.js` · `deletedAt` y `canonical-e9-bank-import.js` · `idempotencyKey`: marcas de tiempo técnicas.
  - `canonical-card-purchases.js` · `conceptSuggestions`: compara horas UTC con horas UTC (`capturedAt`), es coherente. El margen de un día en una ventana de 120 no cambia nada.
  - **Pendiente, no corregido:** `canonical-e9-notifications.js` compara `mutedUntil` con el día UTC de `now`. Lo correcto es que reciba la fecha local como ya recibe la hora (`localTime`), pero hoy no tiene llamador en la app (solo `a5-remote-services.js`, que corre en servidor), así que no se añade un parámetro que nadie pasaría. → Corregido en la 332.
  - Los demás `toISOString().slice(0, 10)` de los motores convierten fechas creadas a mediodía UTC (`Date.UTC(...)`), no «hoy»: son correctos.
- **Pruebas.**
  - **Regresión nueva:** `tests/dia-local-hoy-hogar.test.cjs` (7). Corre en un proceso hijo con `TZ=Europe/Madrid` y el reloj parado a las 00:30 del 1/11/2026, que en UTC aún es el 31/10. Cubre la captura rápida, el contador de visitas, «repetir suscripción», la fecha de saldo, los plazos y la frescura de E11b, más una guarda que impide volver a escribir `new Date().toISOString().slice(0, 10)` en los ficheros de la app. Con el código anterior fallan 6 de 7. Ejemplo del fallo: a las 00:30, «gasto 20 mercadona» y «ayer gasto 20 mercadona» se apuntaban el mismo día.
  - **Pruebas ajustadas (8 ficheros):** dos regex que fijaban el texto UTC (A16-2 y GOB8). Seis sandboxes cargan ahora el `isoLocalDate` real de `app.js` (DEX3, GOB18, M-10, T-4, UX6/E17 y V6-4). T-4 y UX6 esperan el día local.
  - **`app.js`:** 37.448 líneas, sin cambio neto (techo 37.495).
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6042/6042 (+7), lint, typecheck, accesibilidad (1623 IDs únicos), rendimiento, build, privacidad y smoke.
  - `npm test` con `TZ=Europe/Madrid`: 6042/6042.
  - E2e de captura rápida y WP-53: 8/8.

## Cierre de sesión — 20 de octubre de 2026 (325): «meses desde la última revisión» cuenta con el día local, no con el de UTC

- **Qué pidió el hogar:** arreglar el desfase en UTC de `monthsSinceDate`, el riesgo que anotó la entrada 316.
- **El fallo.** `monthsSinceDate` (`canonical-portfolio.js`) tomaba el «hoy» en UTC. Ese contador lo usan cuatro avisos:
  - la revisión de rebalanceo (INV-17);
  - la convicción por posición (I-12);
  - el ritual anual (GOB-13);
  - la revisión del tipo de la deuda (GOB-16).

  Entre las 0 h y la 1-2 h en Madrid, el contador iba un día por detrás. Además, las tres marcas «hecho hoy» guardaban también la fecha UTC, así que a esas horas se registraba la víspera.
- **Qué cambia.**
  - **El motor:** el «hoy» es el día del calendario local. Una referencia `AAAA-MM-DD` se toma tal cual, sin pasar por ninguna zona horaria.
  - **Las marcas:** `markIv1PositionConvictionReviewed`, `markInv17RebalanceReviewed` (en `app.js`) y `markGob13AnnualReviewDone` (en `views/cierre.js`) guardan `isoLocalDate(new Date())`.
  - **Formato:** sigue siendo `AAAA-MM-DD`, así que no hace falta migrar nada. Las fechas ya guardadas siguen valiendo; como mucho alguna tiene un día menos, si se marcó de madrugada.
  - **`app.js`:** sin cambio neto de líneas.
- **Pruebas.**
  - **Regresión:** se ejecuta en un proceso con `TZ=Europe/Madrid`, porque el CI corre en UTC y allí el fallo no se ve. A las 00:30 del 1/11 ya ha pasado un mes desde el 1/10. Falla con el motor anterior y pasa con el nuevo.
  - **Referencias `AAAA-MM-DD`:** se toman tal cual, y una referencia inválida devuelve `null`.
  - **Pruebas existentes:** las de INV-17 pasaban la referencia como medianoche UTC; ahora usan fechas sin zona. Las de guardado (INV-17, I-12, GOB-13) esperan el día local. La de GOB-13 «un año exacto» vuelve al día local.
- **Fuera de este cambio:** quedan 20 usos más de «hoy» en UTC (`new Date().toISOString().slice(0, 10)`) en `app.js`, `canonical-e11b-inbox.js`, `p2-ui.js` y `views/analisis.js`. Entre otros, la fecha por defecto de la captura rápida, el contador de visitas por pantalla y los nombres de los ficheros exportados. Quedan anotados como trabajo aparte.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6035/6035, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Suite unitaria con `TZ=Europe/Madrid`, en verde.
  - Suite unitaria en Madrid con el reloj simulado a las 00:30 del 1/11/2026, el 1/01/2027 y el 1/03/2027: 0 fallos.
  - Pruebas afectadas en UTC, Madrid, Nueva York y UTC+14: 62/62.
  - E2e y a11y de Cierre e Inversión: 42/42.

## Cierre de sesión — 19 de octubre de 2026 (324): cobro manual caducado y gasto diario de 0 €, sin silencio

- **Origen:** la captura de Hoy con datos reales decía «0 días hasta 31 ago · necesidad 0 € · Dato observado». En el motor (`coverageUntilNextIncome`) una fecha pasada solo puede salir de un ajuste manual guardado. Causa probable, en `app.js`: el editor de cobertura (Ajustes › Configuración) se abre con lo aprendido y dejaba «Guardar ajuste» activo, así que un toque congelaba la fecha aprendida como manual; y un gasto diario vacío se guardaba como `null`, que `e6CoverageSettings` convertía en `Number(null) = 0`.
- **Qué cambia (respuestas P3 y P4 del hogar), sin tocar ningún `canonical-*`:** `views/cobertura-ajuste.js` (nuevo) lee el ajuste manual con estas reglas. Una fecha de cobro manual anterior a la fecha de saldos deja de aplicarse y la tarjeta de Hoy (clásica y v2) avisa «Tu fecha de cobro manual caducó el dd/mm: ponla al día», con un botón al editor, que dice «Caducado». Un gasto diario manual de 0 € se trata como dato sin rellenar y se avisa; vacío ya no es 0 €. «Guardar ajuste» empieza apagado y solo guarda como manual lo que el hogar cambia o lo que ya era manual.
- **`app.js`:** 37.447 líneas (−7). Cableado en `index.html` (defer, antes de `views/hoy-v2.js`), `service-worker.js` y `tools/build-public-site.mjs`.
- **Pruebas nuevas:** `tests/datos-cobro-caducado.test.cjs` (5, con fechas inventadas) y una e2e en `qa1` («Cobro caducado · fecha manual pasada»), pasada a mano con el tema clásico y con el v2. `tests/f1-hoy-dato-ausente.test.cjs` gana los dos stubs que la tarjeta necesita ahora.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6028/6028 (+5 sobre main). Lint y typecheck en verde. Tras unir main con #519 y #520 y añadir los documentos de cierre: `npm run verify` en verde, `npm test` 6033/6033; e2e de Hoy con el v2 por defecto (cobro caducado, apuntar gasto, bandeja, Registrar gasto) 21/21.
- **Pendiente (nota de P1):** estimar el siguiente cobro con el histórico del mismo mes del año anterior cambia el motor de cobertura; se propone aparte (RD-COB2).
- **Cierre de la sesión (mismo PR):** `BACKLOG_DEFINITIVO.md` gana el §5.0 «Rediseño y plataforma», la regla de 3 paquetes en curso y una nota sobre Hoy y la congelación (P13). `docs/rediseno/ESTADO.md` §2 y §8 marcan #519, #520 y #521. Revisión mensual de Nielsen al día (última, 15/10). El despliegue de `main` tras #519 falló por dos e2e intermitentes (WP-12 backtest y WP-40 CIRBE); en local pasan las 7 pruebas de esos bloques sobre el mismo commit y en el CI del PR también pasaron: se relanzó una vez.

## Cierre de sesión — 19 de octubre de 2026 (323): el CI guarda las trazas de Playwright cuando algo falla

- **Qué cambia:** `.github/workflows/pages.yml` gana un paso con `if: failure()` que sube `test-results/` (trazas y capturas que Playwright ya conserva con `retain-on-failure`) como artefacto durante 14 días. Va detrás de todas las pruebas en navegador y antes de la medición informativa de WebKit, que no bloquea. No cambia ningún umbral. Es la P5 del cuestionario del rediseño y el primer paso del §8 de `docs/rediseno/ESTADO.md`, antes del desalojo de `app.js`.
- **Prueba nueva:** `tests/ci-informe-playwright.test.cjs` (3): el paso existe, solo corre en fallo, sube `test-results/` y está en su sitio.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6026/6026 (+3 sobre main). Tras unir main con el v2 por defecto (322): `npm test` 6028/6028.

## Cierre de sesión — 19 de octubre de 2026 (322): rediseño · el tema v2 pasa a ser el de por defecto

- **Decisión del hogar (19/10):** se trabaja en `https://javierbarriusom-a11y.github.io/contabilidadcasa/` con el diseño más actual y las mismas funciones en las dos versiones. El script de `<head>` aplica el v2 salvo con `?tema=clasico` o si ya se eligió el clásico (lo recuerda `tema-v2.js`; `?tema=v2` lo olvida). El clásico queda como salida hasta que se gradúe (P9: aviso a las dos semanas y confirmación manual).
- **Igualdad de funciones, comprobada recorriendo la app con el v2:** la primera pasada de e2e + a11y dio 182/195. Los 13 fallos eran funciones que la Hoy v2 dejaba tras «Ver todo el detalle»: «+ Registrar gasto» (hoja de compras con tarjeta, WP-30/WP-53) y la bandeja de decisiones (cobros esperados y cargos que no llegaron, WP-14/27). Arreglo: la bandeja sigue saliendo sola cuando hay preguntas (la regla `:has` ya no oculta `#homeDecisionInboxCard`), «+ Apuntar gasto» de la v2 hereda si se puede usar, y las e2e abren el gasto desde el botón visible de cada tema (`abrirApuntarGasto`). Tras el arreglo, esos 13 pasan.
- **Otros dos hallazgos de la pasada completa:** a 360 px el buscador de las FAQ se salía del borde con la tipografía v2 (`test:mobile-overflow`); arreglado en `tema-v2.css` solo para pantallas estrechas. Y una carrera previa en la e2e de la carta del mes (`renderCierre is not defined`, views/cierre.js aún sin cargar): el ayudante `openCierre` ahora la espera.
- **Cobro caducado (§6 de ESTADO.md):** la respuesta P1 («Aprendido») descarta que haya hoy una fecha manual guardada; la causa probable es que el editor de cobertura deja «Guardar ajuste» activo con los valores aprendidos y guarda el gasto diario vacío como 0 €. Se arregla en el siguiente paso, sin tocar motores.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6025/6025 (+2). e2e + a11y con el v2 por defecto: segunda pasada completa 194/195 (el fallo, la carrera de la carta, se arregló y sus 5 pruebas pasan). `test:perf-screens` 3/3; `test:mobile-overflow` 201 visitas sin nada cortado tras el arreglo; `test:load-budget` mediana 2.840 ms de 5.000. No se repitió la pasada completa de e2e después de los dos últimos arreglos (CSS solo para móvil y una espera en una prueba): la hace el CI del PR.

## Cierre de sesión — 19 de octubre de 2026 (321): rediseño · estado y prompts v2 (solo documentación)

- **Qué cambia:** `docs/rediseno/ESTADO.md` (nuevo) pasa a ser el documento principal del rediseño y manda sobre `HANDOFF.md` y los prompts donde discrepen: fases publicadas (A1, A2, A1b, A3, PR #514 a #517), decisiones vigentes, desviaciones del handoff, trampas técnicas, lo aprendido con los datos reales del 19/10 (cobro caducado «0 días hasta 31 ago», 0 movimientos en octubre) y orden de los siguientes pasos. `docs/rediseno/PROMPTS_CLAUDE_CODE.md` pasa a la versión 2 (prompts 0 a 5, empezando donde se quedó A3). `CLAUDE.md` gana la sección «Rediseño en curso» para que toda sesión lea `ESTADO.md` antes de tocar pantallas.
- **Sin código:** ningún fichero de la app, prueba ni motor cambia.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6023/6023 (sin cambios: no se añade ni toca ninguna prueba), lint, typecheck, accesibilidad estructural (1623 IDs únicos), rendimiento, build del sitio, privacidad y humo.

## Cierre de sesión — 19 de octubre de 2026 (320): rediseño · fase A3, Hoy v2 detrás del tema v2

- **Qué cambia (solo con `?tema=v2`):** Hoy pasa de ~20 bloques a cinco, según `docs/rediseno/referencias/png/Hoy.png` y `HoyDesktop.png`: cifra protagonista «Disponible hasta cobrar» con la frase del suelo y el día de cobro, gráfico del saldo previsto hasta pasado el cobro con la línea del suelo, «Fin de mes» y «Reserva protegida» (con cuánto está CaixaBank por encima o por debajo); «Decidir esta semana» con como mucho 3 decisiones (la lectura urgente primero, luego las abiertas, cada una con su nivel y su botón); el mes en una barra (asignado, día del mes, ahorro, o «Importa el extracto» si no hay gasto real); deuda viva en una línea; y una sola línea plegada con lo que espera datos en vez de tarjetas «Sin datos».
- **Qué desaparece de la vista (no del código):** puntuación de salud, selector de horizonte, Guía, Modo reunión, Acciones rápidas, tarjetas «Sin datos», tabla de meses y alertas. Siguen en el DOM: «Ver todo el detalle» enseña la Hoy de siempre entera, así que no se retira ninguna pantalla en uso. La Hoy de siempre solo se oculta cuando la v2 ya está pintada (`:has`), así que si `views/hoy-v2.js` fallara se seguiría viendo la de siempre.
- **Sin motor nuevo ni cambios en `canonical-*`:** `renderHomeDashboard()` le pasa a `hoyV2Render()` los valores que ya calcula (una línea en `app.js`, 37.454 de 37.495). El gráfico usa el calendario del motor diario anclado al saldo real de hoy, para empezar exactamente en la cifra de arriba.
- **Carga:** `views/hoy-v2.js` (18 KB) va con `defer` antes de `app.js`; sin la bandera solo define funciones. Se descartó inyectarlo solo en v2 porque añadía un cargador dinámico de scripts nuevo, que `ntc6-conexiones-externas` (RQ-13) no admite. Presupuesto de carga: mediana 4.091 ms de 5.000.
- **Prueba nueva:** `tests/redis-a3-hoy-v2.test.cjs` (8). Con datos reales el motor de cobertura puede devolver un cobro ya pasado («0 días hasta 31 ago»): la v2 solo dice «Cobráis en…» con un cobro futuro; si no, titula «Disponible para gastar».
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6023/6023 (+8). Capturas a 390×844 y 1440×900, claro y oscuro, revisadas a mano; clics comprobados («Apuntar gasto» abre el formulario rápido, cada decisión navega, «Ver todo el detalle» alterna) y con `?tema=clasico` todo sigue igual.
- **Pendiente visto:** el texto «Cobertura actual 0.9 meses» viene de `app.js` con punto decimal; se corregirá con la unificación de formatos por motor.

## Cierre de sesión — 18 de octubre de 2026 (319): rediseño · A1b, conclusiones frente a acciones

- **Qué pidió el hogar (18/10/2026, viendo el tema v2 publicado):** «cambiaría los colores de los CTA frente a los datos importantes / conclusiones». En v2 el botón primario y las tarjetas de datos clave («Qué se recalcula al guardar» en Registrar, «Hasta el siguiente ingreso» en Hoy) compartían el mismo verde oscuro.
- **Regla nueva del tema v2:** el verde sólido es solo para acciones. Las tarjetas de conclusión (`.e19-registrar-recalc`, `.e6-coverage-card`, `.e19-card-strong`, `.e19-impact-bar`, resumen de Planificación de partidas) pasan a una tarjeta clara teñida de marca (`--e19-accent-soft`) con la cifra en tinta y los rótulos en gris. Solo CSS en `tema-v2.css`, detrás de la bandera; sin la bandera no cambia nada.
- **También pidió:** terminar el plan (A3 y siguientes) y ajustar después. La impresión de «demasiado parecido al anterior» es esperable: A1 cambia color y tipografía, no la estructura; el cambio grande es A3 (Hoy).
- **Prueba nueva:** `tests/redis-a1b-conclusiones.test.cjs` (2): las conclusiones ya no usan el fondo de los botones; tinta y gris ≥ 4,5:1 sobre la tarjeta en claro y en oscuro.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6015/6015 (+2). Capturas de Hoy y Registrar en v2 revisadas a mano. Va encima de la rama de A2 (PR #515) para no chocar en este fichero.

## Cierre de sesión — 18 de octubre de 2026 (318): rediseño · fase A2, un solo formato de cifras

- **Qué pidió el hogar:** seguir el rediseño por fases (A1 ya publicado, PR #514). A2: que una misma pantalla no enseñe a la vez «8310,00 €» y «12.000,00 €».
- **Causa:** `es-ES` no agrupa los miles con 4 cifras (CLDR, `minimumGroupingDigits: 2`) y `money(x, true)` pintaba siempre `,00`.
- **Cambio (2 líneas de `app.js`, sin crecer: 37.453; techo 37.495):** los dos formateadores de `money()` llevan `useGrouping: "always"` y el preciso, además, `trailingZeroDisplay: "stripIfInteger"`. Resultado: «8.310 €», «1.218 €», «3.617,16 €», «412,30 €». `p2-ui.js` usa el mismo formato. No se toca ningún motor `canonical-*`.
- **Fuera de A2, a propósito:** los motores que formatean por su cuenta (`canonical-balance-pulse` en la oferta del extracto, `canonical-statement-anomalies`, `canonical-card-*`, `canonical-payroll`…) siguen con su formato; en algún panel aún convive «970,00 €» con «970 €». Se unifican en una entrega aparte, motor a motor, con sus pruebas.
- **Pruebas:** nueva `tests/redis-a2-cifras.test.cjs` (3). En `qa1-flujos-completos.spec.cjs` se actualizan 52 expectativas al formato nuevo, una a una contra lo que pinta la app (sin relajar ninguna: donde «50,00» habría quedado en «50» se exige «50 €»); las que vienen de motores sin cambiar conservan su formato.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6013/6013 (+3). e2e (`qa1`) 110/110 en local (dos pruebas, WP-37 y WP-54, fallaron una vez en la tanda completa y pasaron solas: intermitentes conocidas, no relacionadas). `test:mobile-overflow` falla igual con y sin el cambio en este entorno (buscador de FAQs a 360 px); en el CI pasa.

## Cierre de sesión — 18 de octubre de 2026 (317): rediseño · fase A1, tema visual v2 detrás de bandera

- **Qué pidió el hogar:** aplicar la propuesta de rediseño de `docs/rediseno/` por fases (A → B → C), empezando por lo de menos riesgo y sin tocar el menú. Decisión del 17-18/10/2026 en la conversación: **fases A→B→C**; la navegación de 5 destinos (fase C) queda pendiente y solo se abrirá si tras A y B sigue haciendo falta, porque contradice la recomendación de `docs/OLA1_ARQUITECTURA_NAVEGACION.md` (camino B, cero pantallas nuevas).
- **Qué entra (A1):** `tema-v2.css` redefine los valores de las dos familias de tokens que ya existen (`styles.css`: `--bg`, `--ink`, `--teal`…; `design-tokens.css`: `--e19-*`) en claro, oscuro del sistema y oscuro forzado. No crea un tercer sistema ni toca reglas de componente. Verde de marca `#0E3B32`, azul solo para lo previsto, tipografía del sistema (San Francisco en iPhone y Mac, sin peticiones a terceros) y cifras tabulares.
- **Detrás de bandera:** sin `<html data-tema="v2">` no cambia nada. `?tema=v2` lo activa y lo recuerda en ese navegador; `?tema=clasico` lo apaga. El script en línea de `<head>` solo lee (criterio de T7); quien guarda es `tema-v2.js`, con `defer` (OPT-1). `app.js` no cambia (37.453; techo 37.495).
- **Prueba nueva:** `tests/redis-a1-tema-v2.test.cjs` (8): todo cuelga de la bandera, cableado en `index.html`, service worker y sitio público, solo tokens existentes, y contraste WCAG calculado (claro: texto y los seis semánticos ≥ 4,5:1 en los dos sentidos; oscuro: texto y semánticos como texto ≥ 4,5:1, y el mismo compromiso de T7 con texto blanco).
- **Incidencia anotada:** el 17/10 la carpeta `docs/rediseno/` (solo documentos) entró en `main` con un push directo, contra la regla de `CLAUDE.md`. Sin efecto en la app; desde aquí, rama + PR.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6010/6010 (+8), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Capturas de Hoy, Deuda y Plan en clásico y v2 (escritorio y móvil) revisadas a mano.
- **Siguiente (A2):** unificar el formato de cifras en `money()` (hoy conviven «8310,00 €» y «12.000,00 €»: 32 `toFixed(2)` en `app.js`); después, A3: Hoy según `docs/rediseno/referencias/png/Hoy.png`.

## Cierre de sesión — 17 de octubre de 2026 (316): pruebas que dependían de la fecha y «Registrar gasto» del 1 al 3 al mes de su fecha

- **Qué pidió el hogar:** revisar las pruebas que dependen de la fecha, tras la bomba del e2e de WP-36 (entrada 314).
- **Método:** cada suite con el reloj desplazado, sin congelarlo, en Node, en las páginas de Playwright y en los contextos `vm` donde las pruebas cargan `app.js`. Los `Date` que una prueba ya simula se respetan. El arnés vive fuera del repositorio. Control con la fecha real: 0 fallos de 5999.
  - **Unitarias:** 20 combinaciones de fecha y zona: fin y principio de mes, 20-21/12, Nochevieja a las 23:30 y Año Nuevo a las 00:30, febrero, 29/02/2028, campaña de la Renta, +1 y +2 años, y medianoche y cambios de hora en Madrid.
  - **De navegador (e2e y a11y):** 25/10/2026, 1/01/2027 a las 00:30, 10/02/2027 y 31/03/2027.
- **Seis pruebas frágiles, arregladas solo en la prueba (los motores calculaban bien):**
  - **Accesibilidad de la tarjeta de anomalías (`opt4`, WP-36).** Gemela de la de `qa1`: suscripción el día 5 fijo; fallaría desde el ~21 de cada mes. El cobro cae ahora el mismo día del mes que hoy.
  - **Sincronización de almacenes (`qa1`, ARQ-6).** Fallo intermitente del CI de hoy, 2 envíos en vez de 1. La app escribe `liquidity-backtest` al arrancar y su envío sale 900 ms después. La prueba espera ahora a más de 1,2 s sin escrituras. Antes fallaban 2 de 8 repeticiones; con el cambio, 16 de 16 bajo carga.
  - **Semestre en curso (PER-4).** Esperaba «2026» fijo: fallaría siempre desde el 1/01/2027.
  - **Revisión del tipo de la hipoteca (GOB-16).** «2026-08» fijo con intervalo de 12 meses: vencida desde agosto de 2027.
  - **Ritual anual (GOB-13).** `setFullYear` desde el 29/02/2028 daba el 1/03/2027. Se recorta al último día del mes, en UTC como `monthsSinceDate`.
  - **Atajos de rango (M-3).** El stub de `isoLocalDate` usaba UTC: `npm test` fallaba en cualquier equipo con hora de Madrid. El CI corre en UTC y no lo veía.
- **Un fallo real de la app, con decisión del hogar (17/10/2026, en esta conversación).**
  - **El fallo.** Del 1 al 3, «Registrar gasto» imputaba el gasto al mes que se cierra, aún abierto por WP-09, y el emparejamiento de WP-53 solo une una partida con una fila de SU mes. Un gasto anotado el día 2 no se emparejaba con su fila del extracto, que cae en el mes en curso, y **contaba dos veces**. Lo destaparon WP-53 y WP-54 en la fecha simulada del 1/01/2027 y del 2/02/2027; el 5/02 pasaban.
  - **La regla decidida.** El gasto va al **mes de su fecha** si está abierto, y si no, al de siempre. Solo del 1 al 3, un enlace «¿Era de oct 26? Anotarlo en ese mes» lo lleva al mes que se cierra, y «Volver a…» lo devuelve. Desde un enlace de registro (WP-25) no cambia nada: ya mandaba su fecha. La hoja de tarjetas (WP-30) no imputa a meses del plan y no estaba afectada.
  - **El código.** `homeQuickExpenseTargetMonth()` y `openHomeQuickExpenseDialog()` en `app.js`, que sube 12 líneas (37.441 → 37.453; techo 37.495), y un botón `link-button` en el diálogo de `index.html`, sin clases nuevas.
- **Fallo intermitente sin arreglar:** el e2e del backtest de liquidez (WP-12, «con saldos manuales…») falló una vez en el CI del PR 513 y pasó al relanzarlo. En local pasó 10 de 10 bajo carga y en las cuatro fechas simuladas. No se pudo leer su error: el log que entrega la herramienta se corta antes. Si vuelve a salir, se trata como real.
- **Riesgo menor anotado, no corregido:** `monthsSinceDate` (`canonical-portfolio.js`) cuenta en UTC. Entre medianoche y la 1-2 h en Madrid, «meses desde la última revisión» va un día por detrás.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6002/6002 (+3), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke.
  - Suite unitaria con `TZ=Europe/Madrid`, en verde.
  - Barrido e2e+a11y: 193/193 el 25/10/2026, el 10/02/2027 y el 31/03/2027; el 1/01/2027, 191/193 antes del cambio (WP-53 y WP-54).
  - Tras el cambio, 6/6 (los dos e2e nuevos, WP-53 y WP-54) con la fecha real, el 2/02/2027 y el 1/11/2026.

## Cierre de sesión — 17 de octubre de 2026 (314): séptima auditoría de producto (propuesta, sin código)

- **Qué se hizo:** a petición del hogar, lectura crítica del artefacto «Backlog cierre octubre» y de la sesión que lo generó, y propuesta de mejoras: `docs/PROPUESTA_SEPTIMA_AUDITORIA_2026-10-17.md` (también como artefacto privado «Séptima auditoría de producto»). Siete hallazgos, once cambios al backlog de octubre, diez principios de diseño, rediseño de Inversión, Deuda actual y Deuda nueva, **57 funciones nuevas** (16 «Ahora», 26 «Siguiente», 10 «Después», 5 condicionadas; ≈ 99 sesiones estimadas) y doce mejoras sobre propuestas ya catalogadas.
- **Cifras medidas para el diagnóstico (no del hogar):** 60 vistas en `index.html`, 110 motores `canonical-*.js`, 52 scripts de pantalla, 540 ficheros de prueba; 46 commits entre el 7 y el 17/10 con el avance ponderado sin moverse de 61,4 %; 26 paquetes «en curso» a la vez; 0 de 10 métricas leídas con datos reales; margen de `app.js`, 54 líneas.
- **Cruce con el código:** cada función nueva se comprobó contra los motores existentes antes de darla por nueva. Ejemplos: la banda de caja no modela importes (`amountSd`, XPR-01); el camino a deuda cero no incluye comisiones de amortización ni redirige cuotas liberadas (XDO-01, XDO-03); no hay lector de extractos en PDF (XDA-03), ni previsión por cuenta (XPR-05), ni regla de los dos meses (XIN-02), ni FEIN (XDN-01). Se descartaron como nuevas ideas que ya existían (recolección de pérdidas, coste total de fondos, comparación con índice, senda, Monte Carlo, pensión pública declarada).
- **Incoherencia nueva detectada:** además de la de los datos fiscales que ya recogía el artefacto, la fila de WP-40 en `docs/ESTADO_TAREAS_Y_FASES.md` dice que el informe de la CIRBE se teclea «por el chat». No se corrige en esta entrega (es parte de la decisión sobre el documento de estado); queda anotada en la propuesta.
- **Lo que NO hace:** no cambia el plan (`docs/plan/plan-definitivo.json`), ni `BACKLOG_DEFINITIVO.md`, ni código de la app (solo una prueba, ver abajo). **No toca la rama `claude/gracious-brahmagupta-mjdhhj` (WP-41 PR-4, sin publicar):** su entrada de estado pasa a ser la 315.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5999/5999 (sin cambios), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. No se ejecutaron las pruebas de navegador (e2e, axe, rendimiento por pantalla) en local: el cambio es solo documentación y no toca ninguna pantalla; las repite el CI.
- **Bomba de fecha en el e2e de WP-36, corregida aquí:** el CI del PR falló en `WP-36 · anomalías del extracto` (4 avisos en vez de 5) sin relación con el diff. Causa: la siembra ponía el alquiler ficticio el día 1 de cada mes y el detector mira 45 días hacia atrás desde hoy; a partir del día ~16 el cobro del mes pasado se sale de la ventana y el aviso «Sin partida» del alquiler desaparece. Fallaba igual en `main` cualquier segunda quincena. Arreglo solo en la prueba (`tests/qa1-flujos-completos.spec.cjs`, `seedAnomalies`): los cobros mensuales caen el mismo día del mes que hoy (máximo el 28), siempre a 28-34 días. El motor no cambia: su comportamiento era el correcto. Reproducido en local antes (falla) y después (pasa), y `npm run verify` de nuevo en verde, salida 0.

## Cierre de sesión — 16 de octubre de 2026 (313): WP-23 · tercera entrega («Hecho» por tarea y aviso del 20/12 que sabe lo que falta)

- **Qué se hizo:** lo que quedaba de WP-23 salvo los datos del hogar. En la lista de la campaña fiscal, cada tarea (por declarante) tiene **«Marcar como hecho»** —guarda la fecha de hoy— y **«Quitar marca»** (con «Deshacer»); encima de la lista, un resumen: «Hecho: X de N tareas. Quedan M antes del 31 de diciembre, con <cifra> de ahorro estimado por hacer». Las marcas viven en un almacén nuevo, `fiscal-done` (en `BACKUP_LOCAL_STORES`: copia en fichero y nube). El recordatorio del calendario (WP-32) ya sabe lo que falta: el evento del 1/12 añade en la descripción cuántas tareas hay sin marcar, el del 20/12 dice cuántas quedaban y, **si no queda ninguna, ese evento no se genera** (la pantalla lo avisa). Los títulos no llevan cifras.
- **Reglas con prueba:** **«hecho» lo declara el hogar** (la app no ve el plan de pensiones ni los donativos, y lo dice); solo cuentan las filas **accionables** de acciones **con fecha límite** (lo «sin calcular» no se puede marcar y **ajustar la retención**, que es caja y no tiene fecha, no cuenta para el 31/12); **«sin tareas» no es «todo hecho»** (con 0 tareas no hay progreso); las marcas son **de un año** (otro año no se aplica; acciones desconocidas y fechas fuera del año se descartan al leer); **el ejemplo no se puede marcar**; un almacén dañado no rompe la pantalla.
- **Lo que NO hace:** no verifica nada con nadie; no deduce cuánto se «ahorró», solo cuánto queda por hacer; **si lo hecho cambia las cifras, hay que actualizar «Tus datos fiscales»** a mano (el resumen lo dice); **un `.ics` no puede borrar un evento del 20/12 ya importado**: la pantalla y el manual lo dicen. **Nadie ha tecleado todavía datos reales** (H-03, 20/10): todo lo medido es con cifras ficticias. Los parámetros legales siguen **sin verificar**. Hoy no se toca.
- **Hallazgo en el camino:** la prueba axe de PR-2 reutilizaba el estado entre los dos anchos y, con la marca ya guardada, el botón pasaba a ser «Quitar marca». Era un fallo de aislamiento de la prueba (ahora limpia también `fiscal-done`), no de la app. También se subieron los sellos de versión de los seis scripts/hojas tocados (`wp23c1`) para que el móvil no sirva JS viejo desde la caché.
- **Comprobado que las pruebas detectan el fallo:** siete mutaciones sobre las reglas de arriba (motor, calendario y pantalla), cada una hace caer al menos una prueba; restauradas desde copia antes de validar.
- **No cambia el estado del paquete (WP-23 sigue «en curso», 50 %) ni el avance del plan (61,4 %).** `canonical-*.js`: 110. `app.js`: +1 línea (37.441 de 37.495).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5999/5999 (+23), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 108/108 (+2: marcar/recargar/quitar/deshacer y el `.ics`), accesibilidad (axe) 85/85 (la prueba del formulario de PR-2 ganó una cuarta etapa con una tarea marcada, en claro y oscuro × 1280/390) y rendimiento 3/3, por trozos y con el reloj real; tras editar PROJECT_STATE se repitió `node --test`.

## Cierre de sesión — 16 de octubre de 2026 (312): WP-23 · segunda entrega (el formulario «Tus datos fiscales»)

- **Qué se hizo:** lo que el ensayo del 15/10 dijo que faltaba: **dónde teclear los datos fiscales**. Debajo de la lista de la campaña fiscal (Herramientas avanzadas › Fiscal) hay un formulario por declarante (hasta dos) con los once datos que usa el motor —bruto, tipo marginal, resultado estimado de la Renta, retención actual, aportado a pensiones, plan de empresa, vivienda aplica/pagado, resultado de ventas, minusvalías latentes, tipo del ahorro y donativos— y cada campo dice **dónde se encuentra**. Al guardar, la lista se calcula con esas cifras y **desaparecen las cinco marcas del ejemplo**. Almacén nuevo `fiscal-data` en la copia y la nube; **nada en el repositorio ni por el chat** (es público). Piezas: motor puro (`holderFromInput`, `holderHasData`, `normalizeStore`, `resolveHousehold`), `fiscal-datos-ui.js`, enganche en `fiscal-campana-ui.js`, estilos en `fiscal-campana.css`. `app.js`: **+1 línea** (la clave del almacén; 37.440 de 37.495).
- **Reglas con prueba:** **vacío no es cero** (campo vacío = «sin calcular» y dice qué falta; un 0 escrito sí es un dato; «No lo sé» no es un «No»); **una cifra mala no se guarda ni se corrige en silencio** (no se guarda nada, se marcan los campos con texto y barra, no solo con color); al leer, un valor dañado vuelve a «sin dato»; **los datos son de un año** (los de otro año no se usan y la tarjeta lo dice); quitar los datos **se puede deshacer** (sin `confirm()`); pintar la pantalla **solo lee** y no hay red.
- **Lo que NO hace:** **no toma nada de las nóminas (WP-31) ni del estimador de Renta**: todo se teclea, aunque el bruto y la retención ya estén en las nóminas; unirlos es una decisión aparte. No contrasta las cifras con ninguna fuente y los parámetros legales siguen **sin verificar**. **Nadie ha tecleado todavía datos reales**: lo medido es con cifras ficticias. «Hecho» por acción y el calendario del 1/12 y el 20/12 (PR-3) siguen pendientes.
- **Hallazgos corregidos en el camino:** el aviso «No es un importe» de la app daba **3,89:1** en oscuro dentro de esta tarjeta (ahora, tinta y barra); mi mensaje de error repetía el `id` del lector de importes (ids duplicados); y al guardar el formulario se plegaba y escondía su propio «guardado». La revisión visual (capturas en claro, oscuro y móvil) también cambió la jerarquía: la etiqueta mandaba menos que la ayuda.
- **Comprobado que las pruebas detectan el fallo:** seis mutaciones (vacío→0, sin rango, año ajeno, «no lo sé»→«no», la lista sin los datos reales, formato de importe en un %), cada una hace caer al menos una prueba; restauradas.
- **No cambia el estado del paquete (WP-23 sigue «en curso», 50 %) ni el avance del plan (61,4 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5976/5976 (+23), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 106/106 (+2: el formulario completo y «Rellenar mis datos»), accesibilidad (axe) 85/85 (+2: vacío, con errores y guardado, en claro y oscuro × 1280 y 390) y rendimiento 3/3, por trozos y con el reloj real; tras editar PROJECT_STATE se repitió `node --test`.

## Cierre de sesión — 16 de octubre de 2026 (311): WP-41 · tercera entrega (más vocabulario del detector, sin extracto real)

- **Qué se hizo:** lo único de WP-41 que se podía avanzar sin un extracto real del hogar: **medir qué se le escapa al detector**. Con un banco de **19 conceptos escritos por mí** (14 deudas inventadas y 5 no-deudas; no son del hogar), **7 de las 14 deudas no salían** y 0 de las 5 no-deudas se marcaban. Dos patrones nuevos en `canonical-shadow-debt.js`: **«en N plazos/cuotas/pagos/mensualidades»** (con cifra) y **Cofidis, Cetelem, Younited y Santander Consumer** (financieras de consumo). Sobre el mismo banco: **6 de 7 pasan a salir, 0 falsos positivos**; la calibración sintética de 40 hogares limpios sigue sin avisos.
- **Lo que NO se hizo, a propósito:** `TERM IPHONE` sigue sin detectarse (sigla demasiado ambigua para adivinarla) y **no se añaden bancos con tarjeta** (su cargo mensual puede ser un extracto, no una cuota).
- **Lo que no prueba:** el banco de conceptos lo escribí yo con lo que conozco; **no demuestra que el hogar vea esos textos** ni que el aviso mensual de Cierre no gane ruido. El detector **sigue sin haberse ejecutado sobre un extracto real** y nadie ha contestado ≥ 10 avisos: la métrica «avisos que sobran» no se puede leer. El manual (`MANUAL_USUARIO.md`) lo dice: lista corta y sin calibrar; que no salga nada no significa que no haya deuda.
- **Comprobado que las pruebas detectan el fallo:** quitando cada patrón nuevo del motor, la prueba nueva cae; restaurados.
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %).** `canonical-*.js`: 110. Sin cambios en `app.js`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5953/5953 (+1), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Navegador: **solo las 4 pruebas de WP-41** (e2e 2/2 y axe 2/2), porque el cambio es de vocabulario del motor y no toca ninguna pantalla; no se repitió la cadena completa de 104 + 83 + 3.

## Cierre de sesión — 15 de octubre de 2026 (310, segundo PR): revisión de Nielsen y ensayo de los momentos del hogar con la demo

- **Qué se hizo:** (1) **Revisión mensual de Nielsen** (`OPT-21`, tocaba el 16/10) sobre el sitio construido, con evidencia `file:line`, en `docs/OPT21_CHECKLIST_NIELSEN.md`: un hallazgo corregido (**un identificador interno «(H-07)» llegaba a la pantalla de Registrar**, `datos-ui.js`, `T21`) y cuatro anotados sin tocar porque dependen de Hoy (congelado hasta leer H-02) o de una decisión: la insignia «DATO REAL» depende solo de la pantalla y no del dato (`T22`), dos «salud financiera» distintas en Hoy con punto decimal (`T23`), controles y textos repetidos (`T24`). El hallazgo de densidad de Hoy queda **no concluyente** (medido en instalación limpia; hay que repetirlo con el estado real). (2) **Ensayo de los momentos del hogar** (`tools/ensayo-hogar.cjs`, a mano y fuera del CI; informe en `docs/ENSAYO_HOGAR_15OCT.md`): abrir la app el 15-17/10, dar los datos fiscales, cerrar octubre con saldo, valorar la cartera y el «ruido» de Cierre con sus cuatro avisos a la vez. (3) **Una corrección** que sale del ensayo: la comprobación «Las cuentas cuadran» de «Antes de firmar» **se daba por cumplida con cuentas «sin conciliar»**; ahora dice «Ninguna cuenta descuadra · N sin conciliar» (`views/cierre.js`, `tests/c1-c9-cierre-wizard.test.cjs`). **No cambia qué bloquea la firma.**
- **Lo que el ensayo encontró y NO se arregla hoy (se consulta):** **no hay dónde teclear los datos fiscales** (`WP-23 PR-2` sin construir; el repositorio es público, así que no pueden llegar por el chat; el formulario se puede construir ya porque no depende de los datos); **firmar octubre exige un movimiento del mes importado** además de los saldos y la sesión (decisión del 4/10), y el plan del hogar no lo dice; **los avisos de Cierre quedan debajo del asistente de firma** y se puede firmar sin verlos (`T26`); el paso 1 «✓ Conciliar» sale hecho con cuentas sin conciliar (`T25`).
- **Bloque D — contraste de Cierre con datos:** axe sobre Cierre con asistente, listas y los cuatro avisos (plan B, sombra, puente, calma), claro/oscuro × 1280/390. Los **avisos salen limpios**; lo que fallaba (defecto previo, invisible a la suite) eran los pasos bloqueados con `opacity` (2,49:1), las listas «cuadra/no cuadra» (3,02:1), la nota ámbar de la revisión anual (2,94:1) y la insignia de peligro en oscuro (4,1:1). Corregido en `cierre-a11y.css` nuevo (sin tocar `design-tokens.css` ni sus tokens): solo color de texto dentro de `.e19-cierre`. Prueba nueva en `opt4-axe-accessibility.spec.cjs` (2 casos); contra la compilación sin el arreglo falla con las nueve violaciones, con él pasa. **El defecto de fondo (tokens de éxito/peligro/aviso sobre fondo teñido) sigue en el resto de la app.**
- **Lo que sale bien:** abrir la app basta para la foto de liquidez, entrando por cualquier pantalla (el 18/10 ya no hay foto: la ventana es de tres días); declarar saldos son 3 clics; valorar tres posiciones, 2 clics y 3 campos.
- **Límites declarados:** el ensayo cuenta pasos, **no segundos humanos**; es instalación limpia con la demo; no se probaron mensajes de error con entradas inválidas en la revisión de Nielsen.
- **No cambia el estado de ningún paquete ni el avance del plan (61,4 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5952/5952, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 104/104, accesibilidad (axe) 83/83 (81 + los 2 casos nuevos del bloque D) y rendimiento 3/3, por trozos y con el reloj real; tras editar PROJECT_STATE se repitió `node --test`.

## Cierre de sesión — 15 de octubre de 2026 (310, primer PR): una venta sin importe cobrado ya no inventa una pérdida (hallazgo vecino de WP-15)

- **Qué se hizo:** el fallo que `docs/ESTADO_TAREAS_Y_FASES.md` §6 dejaba anotado como «hallazgo vecino, sin tocar» (7/10), comprobado en el código y corregido. El formulario de venta de **Inversión › Cartera** guarda un importe cobrado vacío como 0, y `fifoLedger` calculaba `realizedGain = cobrado − coste consumido`: una venta sin importe salía con «menos el coste entero» (500 € de coste → −500 €), una minusvalía que no existe, que además entraba en `yearEndCompensation` y se netaba contra plusvalías reales del mismo año. Ahora esa venta tiene `realizedGain: null` («no calculable») y `proceedsMissing: true`; el total de la posición y de la cartera pasan a `null` (una cifra a medias no se enseña) y la compensación fiscal del año devuelve `incomplete-disposal`. Es el mismo criterio con el que la XIRR ya devolvía `disposal-proceeds-unknown`. Textos: «sin importe recibido: plusvalía no calculable» en el libro de operaciones (`operaciones-ui.js`, fila y «antes / después») y la frase de `app.js` (`fc1RealizedGainLabel` y la nota de la cartera) dice ahora «sin lotes suficientes **o sin importe cobrado**». Dos líneas de texto cambiadas en `app.js` **sin añadir ninguna** (37.439 líneas, techo 37.495).
- **Reglas con prueba (`tests/fc1-venta-sin-importe.test.cjs`, 8):** con importe sigue siendo cobrado − coste; importe ausente, vacío, 0 o no numérico → `null`; una venta con importe y otra sin → la primera se calcula y el total es `null`; la compensación del año no se calcula con una venta sin importe de ese año, y **no se contamina** con una de otro año. Comprobado que las pruebas caen con el motor antiguo (7 de 8).
- **Límite declarado:** el motor no distingue «vacío» de «0 escrito a propósito» (el formulario guarda ambos como 0), así que una venta realmente a 0 € (activo sin valor) también sale «no calculable»; el manual dice que se anote 0,01 €. Es el mismo criterio que ya tenía la XIRR. Distinguirlos pediría guardar «vacío» como dato aparte (cambia lo que se guarda): se consulta, no se hace.
- **Comprobado que las pruebas detectan el fallo:** en `dist/canonical-portfolio.js` (minificado) se cambió `realizedGain:g>0||!(d.saleProceeds>0)?null:` por `realizedGain:g>0?null:` y el test de navegador falló en `toContainText` («sin importe recibido»); restaurado después.
- **Hallazgo que bloqueaba publicar (y que habría puesto el CI en rojo seis días al mes):** la prueba de navegador de WP-45 («seis fichas con edad…») comprueba que la ficha **no guarda nada** comparando el almacenamiento antes y después, y **depende del día del mes**: los días **1-3 y 15-17** la foto de liquidez (WP-12) y los motores escriben solos al abrir la app, así que la prueba fallaba esos días (se vio el 15/10; pasaba el 14/10). Reproducido (falla sola con la fecha real, pasa con el reloj fijado el 12/10) y corregido **en la prueba**, fijando un día fuera de las ventanas, con su explicación en el código. No toca la aplicación. Primero lo tomé por un fallo de carga de la máquina; **no lo era**: se repitió en limpio.
- **Documentación de paso:** la nota de WP-18 «candidato a corregir antes el XIRR de las ventas parciales» estaba obsoleta (corregido el 7/10) y se cambia; `MANUAL_USUARIO.md` y una línea en Novedades.
- **No cambia el estado de ningún paquete ni el avance del plan (61,4 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5951/5951, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 104/104, accesibilidad (axe) 81/81 y rendimiento 3/3, ejecutados por trozos con el reloj real; tras el último cambio de PROJECT_STATE se repitió `node --test` (5951/5951).

## Cierre de sesión — 14 de octubre de 2026 (309, tercer PR): WP-47 · segunda entrega (el reparto de la nómina frente a la política firmada y el plan B)

- **Qué se hizo:** lo que `docs/WP47_DISENO.md` §5 dejaba pendiente y no guarda datos nuevos. `crossLadder` en el motor puro (`canonical-payroll-split.js`: traduce las filas EDITADAS del reparto a lo que entiende `crossChecks`, de WP-42) y `nominaCrossHtml` en `nomina-ui.js`, que reutiliza los bloques de la escalera. Se cruza lo que se va dejando con los botones, no lo sugerido. `app.js` no se toca.
- **Reglas con prueba:** **solo avisa**: no cambia el reparto, no desactiva «Aplicar» y no pide motivo; sin política ni plan B guardados **no sale nada**; solo se cruzan inversión (por tipo) y pensión; si el reparto no distingue tipos, dice que no puede comprobarlo, **no que cumple**; sin firmar se marca como borrador; el aviso cambia al mover los importes; solo lee y no muta las filas.
- **Lo que NO cierra (y por qué sigue «en curso» al 50 %):** **nadie ha firmado una política ni un plan B** (H-12, 18/12), así que solo puede salir con borradores; **ninguna nómina real se ha repartido**; pedir motivo al aplicar un reparto que contradice la política guardaría datos nuevos (se consulta); siguen pendientes el aviso al confirmar la nómina (Hoy, congelado hasta H-02), el destino de cada transferencia, el reparto por titular y el aviso en el cierre de nóminas sin repartir; los umbrales de la escalera siguen sin calibrar.
- **Comprobado que las pruebas detectan el fallo:** en el sitio construido y minificado (`dist/nomina-ui.js`), quitar la llamada `${nominaCrossHtml(t)}` hace que la prueba de navegador del cruce falle en `toBeVisible`; restaurado después.
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5943/5943 (+4 respecto a 5939), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 103/103 (+1), axe 81/81, rendimiento por pantallas 3/3 (ejecutados por bloques tras los reinicios de la máquina). La prueba de navegador de esta entrega no se había ejecutado nunca antes de hoy: al correrla se ajustaron dos supuestos suyos (la escalera ya manda parte a cripto con el objetivo 50/50, y los importes llevan espacio duro), no el aviso.

## Cierre de sesión — 14 de octubre de 2026 (309, segundo PR): WP-46 · segunda entrega (antigüedad por componente del patrimonio)

- **Qué se hizo:** el riesgo que `docs/WP46_DISENO.md` §4 dejaba apuntado: el patrimonio de un cierre **heredaba sin avisar** una valoración de cartera de hace más de 35 días. `componentAges` y `ageNotice` en el motor puro (`canonical-net-worth.js`); la foto de cada cierre guarda ahora la fecha de cada componente (`asOf`); `patrimonio-ui.js` (`patrimonioAgeHtml`) avisa en «hoy» y bajo la serie. `app.js` no se toca.
- **Reglas con prueba:** fecha ausente o futura no es reciente («sin fecha»); 35 días justos no es viejo, 36 sí; un componente sin importe no tiene nada que fechar; si todo está al día **no sale nada**; la deuda, que no guarda fecha, no dispara el aviso por sí sola y se dice; **no corrige la cifra**; solo lee; las fotos antiguas sin `asOf` no avisan (no se inventa la fecha).
- **Lo que NO cierra (y por qué sigue «en curso» al 50 %):** **no hay ningún cierre real** (el primero, 1-3/11); **los 35 días son un margen mío, sin calibrar** (un hogar que valore cada trimestre lo vería casi siempre en aviso); «el más antiguo» avisa de toda una cartera por una sola posición vieja; la antigüedad de la deuda y de cada inmueble con índice sigue sin estar; la barra de «mercado» del puente (cambia lo que se guarda; se consulta), los hitos de jubilación y de objetivos de ahorro, las aportaciones futuras de la política y los impuestos latentes siguen pendientes.
- **Comprobado que las pruebas detectan el fallo:** en el sitio construido y minificado (`dist/canonical-net-worth.js`), cambiar `show:u.length>0` por `show:false` hace que la prueba de navegador del aviso falle en `toBeVisible`; restaurado después.
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5939/5939 (+4 respecto a 5935), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 102/102 (+1), axe 81/81, rendimiento por pantallas 3/3 (ejecutados por bloques tras los reinicios de la máquina).

## Cierre de sesión — 14 de octubre de 2026 (309, primer PR): WP-44 · segunda entrega (el aviso de calma en caídas en Cierre)

- **Qué se hizo:** lo que `docs/WP44_DISENO.md` §5 dejaba pendiente y no tocaba datos del hogar. `closeNotice` en el motor puro (`canonical-calm-coverage.js`), `renderCalmaAviso` en `calma-ui.js` (comparte con la tarjeta el cálculo `calmaDrawdownState`, para que no puedan discrepar), una línea en `views/cierre.js` y una tarjeta oculta `#calmaAviso` en `index.html`. El botón lleva a Inversión › Cartera. `app.js` no se toca.
- **Reglas con prueba:** solo sale con serie (≥ 3 valoraciones) y una caída que llegue al primer nivel (20 %); sin serie o con menos caída **no sale nada** (ni «todo bien» ni «faltan datos»); **nunca recomienda vender ni comprar**; con política firmada cita lo acordado para ese nivel y **sin firmar no se lo inventa** (una política sin firmar no cuenta); avisa si la última valoración tiene más de 35 días; solo lee.
- **Lo que NO cierra (y por qué sigue «en curso» al 50 %):** **hoy no puede salir**: hay 0 valoraciones y la primera es la del 1-3/11; el campo «entidad» en las posiciones (fondos y seguros por entidad) **cambia datos del hogar y se consulta antes**; la evolución de la cobertura guarda datos nuevos (se consulta); las caídas históricas con fuente no se inventan; **el 20 % como umbral de aviso es el de la política, sin calibrar con un caso real**; el aviso sale en cada apertura de Cierre mientras la caída siga ≥ 20 % (posible ruido).
- **Comprobado que las pruebas detectan el fallo:** en el sitio construido y minificado, quitando la llamada del aviso en `views/cierre.js`, la prueba de navegador cae justo en él («Expected: visible / Received: hidden»); restaurado el fichero después.
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5935/5935 (+6), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 101/101 (+1: aviso de calma en Cierre), accesibilidad (axe) 81/81, rendimiento por pantallas 3/3.

## Cierre de sesión — 13 de octubre de 2026 (308, cuarto PR): WP-43 · segunda entrega (el aviso del puente de previsión en Cierre)

- **Qué se hizo:** lo que `docs/WP43_DISENO.md` §5 dejaba pendiente. `closeNotice` en el motor puro (`canonical-forecast-bridge.js`), `renderPuenteAviso` en `puente-ui.js`, una línea en `views/cierre.js` y una tarjeta oculta `#puenteAviso` en `index.html` junto a los avisos del plan B y de la sombra de deuda. El botón «Ver el puente» lleva a Plan › Previsión. `app.js` no se toca.
- **Reglas con prueba:** solo sale con puente calculable **y** cambio relevante (≥ 5 %); sin puente, no calculable o cambio pequeño **no sale nada** (nunca un «todo igual»); si «otros y supuestos» explica ≥ 40 % del cambio, lo dice; solo lee (una prueba comprueba que el almacén no cambia); la dirección no depende solo del color (icono, título y borde).
- **Cambio fuera de lo pedido, declarado:** el texto verde de `is-positivo` (A-4, Análisis) daba 3,49 : 1 en claro; ahora se mezcla con la tinta (5,7 : 1). Una prueba lo calcula con los tokens reales de claro y oscuro.
- **Lo que NO cierra (y por qué sigue «en curso» al 50 %):** **no existe ningún puente real**: hace falta el segundo cierre del año desde la app (noviembre/diciembre), así que este aviso no ha salido nunca con datos del hogar; la barra de **mercado** necesita WP-46; el **toque en una barra → partidas** cambiaría lo que se guarda en las fotos (se consulta antes); **el 5 % y el 40 % son míos y sin calibrar**; el aviso sale en cada apertura de Cierre mientras el último puente sea relevante (posible ruido).
- **Comprobado que las pruebas detectan el fallo:** en el sitio construido y minificado, quitando la llamada del aviso en `views/cierre.js` del sitio construido y minificado, la prueba de navegador cae justo en él («Expected: visible / Received: hidden»); restaurado el fichero después. (Un primer intento de validación falló por un error mío: había subido el sello de versión de `design-tokens.css` en `index.html` y 9 pruebas antiguas lo fijan; revertido, el cambio de color se mantiene y el build cambia el nombre de la caché del service worker en cada versión.)
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5929/5929 (+4), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 100/100 (+1: aviso del puente en Cierre), accesibilidad (axe) 81/81, rendimiento por pantallas 3/3.

## Cierre de sesión — 13 de octubre de 2026 (308, tercer PR): WP-42 · segunda entrega (el reparto del próximo euro frente a la política firmada y el plan B)

- **Qué se hizo:** lo que `docs/WP42_DISENO.md` §5 dejaba como «siguiente paso natural». `crossChecks` en el motor puro (`canonical-next-euro.js`) y un bloque «Frente a vuestra política y vuestro plan B» bajo la escalera de **Deuda › Comparar** (`escalera-ui.js`, `escalera.css`). **Política:** cada tipo de activo al que iría lo que se invierte se comprueba como una compra con `checkOperation` (el motor de WP-39). **Plan B:** si salta o está en vigilancia y el reparto manda dinero a pensión o inversión, lo dice con el importe. `app.js` no se toca.
- **Reglas con prueba:** **solo avisa**: no reordena la escalera, no redirige el euro al colchón (el diseño original lo sugería; reordenar en silencio contradice la regla de la escalera y la app no sabe si lo acordado sigue valiendo), no bloquea nada y no pide motivo; sin política ni plan B guardados **no sale nada**; sin dinero a invertir no se comprueba la política; sin firmar o cambiado tras firmar se marca como borrador; **«no se puede comprobar» no se presenta como «cumple»** y un plan B incompleto o sin previsión no se presenta como «va bien»; el cruce **solo lee** (una prueba comprueba que no escribe).
- **Lo que NO cierra (y por qué sigue «en curso» al 50 %):** **los tres umbrales de la escalera (2 puntos, 6 %, 30 %) siguen siendo míos y sin calibrar**; **fondos traspasables y liquidez ociosa siguen sin estar**; **nada se ha visto con una política ni un plan B reales** (nadie ha firmado ninguno, H-12 18/12); sin aviso en Cierre ni en Hoy.
- **Comprobado que las pruebas detectan el fallo:** quitando el bloque de la tarjeta en el sitio construido, la prueba de navegador cae justo en él; quitando la guarda de «sin dinero a invertir» o cambiando el texto del plan B ilegible por «todo bien», caen las unitarias. (Mi primera comprobación en el sitio construido no valió: el sitio está minificado y el nombre de la variable cambia, así que mi sustitución no aplicó; repetida con el nombre minificado.)
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %; Ola 3 al 49 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5925/5925 (+6), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. E2E 99/99 (+1: cruce de la escalera con política y plan B), accesibilidad (axe) 81/81, rendimiento por pantallas 3/3.

## Cierre de sesión — 13 de octubre de 2026 (308, segundo PR): WP-41 · segunda entrega (el aviso de deuda en la sombra también en Cierre)

- **Qué se hizo:** el aviso que `docs/WP41_DISENO.md` dejaba para «Hoy/Cierre», limitado a Cierre (Hoy sigue congelado hasta H-02). `closeNotice` en el motor puro (`canonical-shadow-debt.js`) compone el texto desde el resultado del detector, **sin umbrales ni evaluación nuevos**; `sombra-ui.js › renderSombraAviso` lo pinta y **un solo enganche** en `views/cierre.js` lo llama; tarjeta oculta por defecto en `index.html`. Con compromisos: cuántos, cuota total, los tres mayores y que no cuentan hoy en la fecha libre de deuda ni en el ratio de esfuerzo, con botón a Deuda › Contratos (por la dirección, para que «atrás» cuadre). Con extracto viejo: «no puedo mirar». Además, «fracc.» se reconoce como fraccionado.
- **Reglas con prueba:** **sin ningún extracto importado, o sin hallazgos, no sale nada** (no se presenta «no hay deuda oculta»: el detector solo ve lo que el extracto delata); lo respondido «No es deuda» y lo ya dado de alta no vuelven a avisar; el aviso **solo lee** (una prueba comprueba que la función no escribe); la variante «fracc.» no abre la puerta a recurrentes normales («FRACCIONES SL» no cuenta). `app.js` no se toca.
- **Lo que NO cierra (y por qué sigue «en curso» al 50 %):** el detector **sigue sin haberse ejecutado sobre un extracto real** y nadie ha contestado ≥ 10 avisos, así que la métrica del plan (avisos que sobran) no se puede leer. **Un aviso mensual sobre un detector sin calibrar puede ser ruido mensual**, y lo multiplica. «Fracc.» es una suposición mía. Solo avisa al abrir Cierre. Hoy sigue sin aviso.
- **Comprobado que las pruebas detectan el fallo:** quitando el enganche de Cierre en el sitio construido, la prueba de navegador cae justo en el aviso; y quitando «fracc.» o la guarda de «sin hallazgos» del motor, caen las pruebas unitarias. (Mi primera versión de la prueba de navegador llamaba a la función del aviso directamente y **no habría detectado** el enganche roto; se rehízo para repintar Cierre de verdad. También cambié el botón de `setActiveView`, que dejaba la dirección en `#cierre`, a la navegación normal por dirección.)
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %; Ola 3 al 49 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5919/5919 (+6), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Navegador sobre el sitio construido (en trozos por pruebas concretas, porque la máquina se reinicia cada pocos minutos): e2e 98/98 (+1: aviso de deuda en la sombra en Cierre), axe 81/81, perf-screens 3/3.

## Cierre de sesión — 13 de octubre de 2026 (308, primer PR): WP-40 · segunda entrega (el aviso anual de la CIRBE en el calendario del móvil)

- **Qué se hizo:** lo único que `docs/WP40_DISENO.md` §3 marcaba como «lo que impide contarlo como hecho»: el **recordatorio anual**. Tipo nuevo `cirbe` en el motor de recordatorios (WP-32, `canonical-reminders.js`): un evento «Toca pedir el informe de la CIRBE» **a los 335 días del informe tecleado** (un año menos 30 días), **la misma fecha** en que la tarjeta de Deuda › Contratos pasa a «toca pedirlo» (la calcula `reportStatus` del motor de la CIRBE, una sola fuente de verdad: `cirbeCalendarItems()` en `cirbe-ui.js`). Casilla propia en Ajustes › Recordatorios (marcada por defecto, 6 tipos ya). No se tocó `app.js`.
- **Reglas con prueba:** **sin informe tecleado no hay aviso** (no se inventa una fecha); si el día ya pasó (informe de hace más de 335 días), **uno para hoy**, no uno en el pasado; fuera del horizonte del fichero (6 meses) todavía no sale; identificador estable (`rec-cirbe-<fecha>`): reimportar el fichero actualiza, no duplica; **el título no lleva datos** (ni fecha del informe, ni importes, ni de quién es) y el detalle dice qué hacer y «verificad el procedimiento actual», sin prometer nada del trámite; apagable.
- **Lo que NO cierra (y por qué sigue «en curso» al 50 %):** el `.ics` **se genera a mano y solo cubre 6 meses**: el aviso llega al calendario si alguien regenera el fichero dentro de esa ventana (la tarjeta ya avisa de regenerar cada mes, pero no lo fuerza). **Un .ics no puede borrar**: si el informe se actualiza, el aviso viejo ya importado sigue en el calendario del móvil. **Sigue sin haber ningún informe real tecleado**, así que lo supuesto sobre el formato (importe total para cada cotitular, campo «dispuesto») sigue sin comprobar y la métrica («errores de registro encontrados») no se puede leer. «Leer el informe pegado» y el aviso en Hoy (tras H-02) siguen pendientes.
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %; Ola 3 al 49 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5913/5913 (+7), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Navegador sobre el sitio construido: e2e 97/97 (+1: aviso de la CIRBE en el .ics), axe 81/81, perf-screens 3/3.

## Cierre de sesión — 13 de octubre de 2026 (307, tercer PR): WP-39 · segunda entrega (la política al registrar una compra o venta, con nota de motivo)

- **Qué se hizo:** lo que `docs/WP39_DISENO.md` §3 dejaba pendiente («cero operaciones contrarias sin nota de motivo»). **En el libro de operaciones (WP-48, Inversión › Cartera), al AÑADIR una aportación o una venta**, el paso «Qué cambia si guardas» enseña un bloque **«Frente a vuestra política de inversión»** que compara la operación con la política con el mismo motor de la consulta voluntaria (`checkOperation`). Motor puro nuevo: `registrationNotice`, `canRegister`, `normalizeReasons`, `addReason`, `reasonsSummary`; almacén nuevo `policy-reasons` (en la copia; tope 200, motivo ≤ 400 caracteres), **aparte del libro de operaciones** (no se toca el contrato de las posiciones). Tarjeta de la política: «Operaciones registradas con aviso» con **cuántas, cuántas contradecían y cuántas de ésas sin motivo** (la medida del criterio del plan). Campo opcional de **caída de la cartera** en las ventas (no se guarda en la operación).
- **Reglas con prueba:** **no bloquea nunca el registro**; lo único que **no se registra sin motivo** es una operación que **contradice una política FIRMADA** (sin él, se dice por qué y no se guarda esa operación); «ojo» pide motivo opcional; una política **sin firmar o cambiada tras firmar** avisa como borrador y **no** pide motivo; **«no se puede comprobar» no se presenta como «cumple»**; solo dejan constancia las que contradicen o piden cuidado; **deshacer la operación devuelve también el motivo a como estaba**. +1 línea en `app.js` (la copia: 37.439 de 37.495, margen 56).
- **Lo que NO cubre:** **solo al añadir**: editar o quitar una operación y las otras vías de alta (alta de posiciones, importador) **no** pasan por la política. **Un motivo deja constancia, no prueba nada**: la app no sabe si es cierto ni si lo acordaron las dos personas. **No se ha visto con una política real del hogar**: nadie ha firmado la suya (H-12, 18/12). La banda de la política sigue sin gobernar IV6 y «no vender por caídas» sigue pidiendo teclear la caída (WP-44).
- **Hallazgo al probarlo:** mi primera prueba de navegador esperaba que comprar fondo «no chocara», y el motor avisó con razón: con mis datos de siembra la cartera ya estaba fuera de banda (fondo 89 % frente a 80 %). Arreglé los datos de prueba, no el motor. **Comprobado que la prueba detecta el fallo**: con el control del motivo desactivado en el sitio construido, cae al intentar guardar sin motivo.
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %; Ola 3 al 49 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 5906/5906, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Navegador sobre el sitio construido: e2e 96/96 (+1: política al registrar), axe 81/81 (+2), perf-screens 3/3.

## Cierre de sesión — 13 de octubre de 2026 (307, segundo PR): WP-38 · segunda entrega (el aviso del plan B también en Cierre)

- **Qué se hizo:** la vía que el propio diseño marcaba como primera (`docs/WP38_DISENO.md` §4, vía 3): **el plan B se vigila también en Cierre**, que se abre cada mes, y no solo al abrir Plan › Previsión. Aviso arriba de Cierre (`planBAviso`, antes de la carta del mes), pintado por `contingencia-ui.js › renderPlanBAviso`, con el texto compuesto por el motor (`canonical-contingency-plan.js › closeNotice`, puro) y **un solo enganche** en `views/cierre.js`. Misma previsión viva y mismo motor: **ni umbrales ni evaluación nuevos**.
- **Reglas con prueba:** sin plan guardado **no sale nada** (ni se calcula la previsión); cinco casos —**salta** (cuándo, los tres primeros pasos, si bastan o cuánto falta), **en vigilancia**, **sin disparar** (con el mínimo previsto), y dos que **no pueden vigilar** (sin previsión; plan incompleto)—, cada uno con icono, título y borde propios; **lo que no se puede vigilar se dice, no se presenta como «todo va bien»**; un plan **sin firmar o cambiado tras firmar** se marca como borrador; el aviso **solo lee**. «Ver el plan completo» abre Plan › Previsión (un primer intento con un enlace `#prevision` llevaba a la otra pantalla «Previsión», no a la pestaña del Plan; lo detectó la prueba de navegador y lo cambié por un botón que usa `setActiveView` y `setPlanTab`). Novedad `2026-10-13-wp38b` y párrafo nuevo en el manual.
- **Lo que NO cierra (y por qué sigue «en curso» al 50 %):** el aviso **depende de que alguien abra Cierre**, una vez al mes (el 1-3). Un mes malo que se vea venir a mitad de mes **puede tardar semanas en avisar**. Estrecha el agujero, no lo cierra: la bandeja de Hoy (tras H-02) y el recordatorio en el calendario (WP-32) siguen sin hacerse. **Tampoco he visto el aviso con un plan real del hogar**: nadie ha firmado un plan B (H-12, 18/12).
- **Comprobado que las pruebas detectan el fallo:** quitando el enganche de Cierre en el sitio construido, la prueba de navegador cae justo en el aviso. (Un primer intento de esa comprobación no valió: Playwright arrancó su propio servidor y **reconstruyó `dist`**, borrando mi cambio; repetido con el servidor levantado antes.)
- **Estado del plan:** avance **61,4 %** (85,1 de 138,5; Ola 3 al 49 %), **sin cambio**. `canonical-*.js`: 110. `app.js` sin tocar (37.438). `views/cierre.js` +1 línea.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5899/5899** (+5: texto del aviso en cada caso, sin plan, borrador, no se puede vigilar y cableado), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. e2e **95/95** (+1: los cuatro niveles del aviso en Cierre, a 390 y 1280 px, y el botón al plan), axe **79/79** (+2: el aviso en claro y oscuro en cada nivel), perf-screens **3/3**.

## Cierre de sesión — 13 de octubre de 2026 (307, primer PR): WP-37 · segunda entrega (seis registros de Ajustes que se quitaban sin aviso)

- **Qué se hizo:** una búsqueda de manejadores de borrado encontró **seis listas de Ajustes que se vaciaban al instante, sin confirmación ni vuelta atrás**: objetivos de compra grande, cuentas remuneradas, cuentas con comisión de mantenimiento, pólizas, tablas fiscales y escalas de IRPF (datos que el hogar teclea a mano). Ahora se quitan al momento y avisan con **«Deshacer» 10 s**; el registro vuelve **a su sitio** (no al final), **sin pisar** lo tocado mientras tanto y **sin duplicarse**. Ayudante común `quitarConDeshacer` en `estados-ui.js`; las funciones `removeX` de datos **no se tocan** (sus pruebas unitarias siguen igual). `app.js` **baja 11 líneas** (37.449 → 37.438). Novedad `2026-10-13-wp37b` y línea nueva en el manual.
- **Fuera, con motivo:** proyectos y decisiones de deuda (ya tienen vía de recuperación, `restoreWorkflowDecision`) y el último `confirm()` (consolidar con la reserva bajo el mínimo: UX1 lo mantuvo a propósito).
- **Lo que NO he visto funcionar:** en navegador solo se prueba con el botón real **cuentas remuneradas y pólizas**; tablas fiscales, escalas de IRPF, cuentas con comisión y objetivos de compra grande pasan por el mismo ayudante y están cubiertas por la prueba unitaria y por una que fija su cableado, **pero no las he clicado una a una**.
- **Defecto de la prueba que detecté al escribirla:** la prueba de navegador pasó a la primera, así que comprobé que de verdad detecta el fallo: estropeé a propósito el manejador en el sitio construido y cayó justo en el aviso. Cuatro pruebas existentes fijaban el texto exacto de los manejadores (A15-2, LPX3, LPX4, T13); las actualicé para comprobar lo mismo con la forma nueva, sin relajar lo que exigen.
- **No cambia el estado del paquete (sigue «en curso», 50 %) ni el avance del plan (61,4 %; Ola 3 al 49 %).** `canonical-*.js`: 110.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5894/5894** (+3), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. e2e **94/94** (+1). axe **77/77**, perf-screens **3/3**.

## Cierre de sesión — 12 de octubre de 2026 (306, decimonoveno PR): prueba e2e de WP-12 endurecida (solo test; causa del fallo NO demostrada)

- **Qué pasó:** el CI de `main` tras fusionar WP-36 PR-2 falló una vez en `QA-1 · backtest de liquidez (WP-12) › con saldos manuales la foto sí cuenta…` (92/93) y pasó al repetir. Esa prueba pasó 10/10 en local y en el CI del PR con el mismo árbol.
- **Lo que NO sé:** **por qué falló.** El registro del CI solo trae el nombre de la prueba (el bloque de error no está en las últimas 5.000 líneas que devuelve la herramienta y el host del registro completo lo bloquea el proxy del entorno). Intenté reproducirlo con CPU limitada ×6 (12/12), ×10 (10/10) y, con ×20 y 4 trabajadores, todo agota el tiempo por pura lentitud sin señalar una carrera concreta. **El endurecimiento ataca las dos causas plausibles que vi en el código, no una confirmada.**
- **Qué cambia (solo `tests/qa1-flujos-completos.spec.cjs`, ningún código de la app):** (1) el paso a saldos manuales, el borrado de la foto y la foto nueva ocurren **en una sola tarea de la página**, y la foto se lee **del almacén**, no del valor que devolvía `freezeLiquidityForecast()`: si la app repite la foto al volver a ser visible (`visibilitychange`, `liquidity-backtest-ui.js`) entre medias, esa función devolvía `null` y la prueba caía con un `TypeError` poco claro. (2) las esperas por tiempo (foto inicial, texto del resumen) pasan de 5 a 20 y 15 s. (3) **si una prueba de WP-12 falla, el registro del CI ahora imprime el estado de la página** (foto, cierres, modo de saldos, visibilidad, hora) y lo adjunta; comprobado forzando un fallo en una copia.
- **Validación:** `npm run verify` en verde (5891/5891), e2e **93/93**, la prueba endurecida 20/20 en normal y 8/8 con CPU ×8. **No hay forma de demostrar que el fallo no vuelva**: si vuelve, el registro dirá ya por qué.
- **No cambia el avance del plan** (61,4 %).

## Cierre de sesión — 12 de octubre de 2026 (306, decimoctavo PR): WP-36 · segunda entrega (arrepentirse de un silencio y no confundir comercios)

- **Qué se hizo:** dos ajustes a las anomalías del extracto que no dependen del hogar ni tocan Hoy (`docs/WP36_DISENO.md` §5-§6). (1) **Lista «Patrones que has silenciado (N)»** bajo los avisos, con su nombre y fecha y **«Volver a vigilar»** (con Deshacer): hasta ahora un «Es normal siempre» solo se deshacía justo después de darlo. Reactivar deshace el «Es normal siempre» que lo puso (los avisos silenciados vuelven a verse y esa respuesta deja de contar en la tasa de falsos positivos); no toca las respuestas a otros avisos. El almacén gana `labels` (con tope de 200) y `silenceKey` en esa respuesta, retrocompatible. (2) **La forma de pago deja de gastar el concepto** (`compra`, `tarj`, `tarjeta`, `pago`, `con`, `comercio`, `adeudo`, `domiciliacion`, `movil`, `tpv`): «COMPRA CON TARJETA EN COMERCIO PANADERIA» y «…FERRETERIA» eran el mismo concepto de cuatro palabras y podían salir como duplicado. Ningún umbral ni aviso cambia salvo por qué se reconoce como «el mismo comercio».
- **Lo que hay que cuestionar:** (a) **la lista de palabras de forma de pago la escribí yo de memoria de cómo suelen escribir los bancos, no de un extracto real**; un banco con otros prefijos seguirá confundiendo comercios. (b) **Cambiar el concepto cambia los identificadores**: un aviso ya contestado puede volver a aparecer una vez (no consta ninguna respuesta del hogar). (c) Un «Es normal siempre» dado antes de esta entrega no guardaba su clave: al reactivar su patrón vuelve el patrón, no ese aviso concreto. (d) Sigue sin caducidad de los silencios.
- **Defecto propio corregido durante la prueba:** primero «Volver a vigilar» no devolvía el aviso que se había silenciado (su respuesta seguía guardada); lo detectó el e2e y se cambió el motor, no la prueba.
- **No cambia el estado de WP-36 ni el avance del plan:** sigue «en curso» (50 %); el avance se queda en **61,4 %** (85,1 de 138,5; Ola 3 al 49 %). Lo que falta es lo mismo: adaptador a la bandeja (tras H-02) y medir los falsos positivos con ≥ 10 respuestas del hogar. `canonical-*.js`: 110. `app.js` sin cambios (37.449).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5891/5891** (+3 de WP-36: concepto sin forma de pago, silenciados y «volver a vigilar», etiquetas antiguas y tope), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. e2e **93/93** (la prueba de WP-36 ampliada: la lista, el nombre, «Volver a vigilar», Deshacer y que nada se sale de la tarjeta a 390 y 1280 px), axe **77/77** (la tarjeta con la lista abierta, claro y oscuro), perf-screens **3/3**.

## Cierre de sesión — 12 de octubre de 2026 (306, decimoséptimo PR): WP-35 · previsión en tres capas e ingresos con certeza (SOLO LA LECTURA; Hoy y la nómina no cuentan solo lo confirmado todavía)

- **Qué se hizo:** en **Plan › Previsión**, tarjeta plegable «Previsión en tres capas e ingresos con certeza» (`capas-ui.js`, `capas.css`; motor puro `canonical-forecast-layers.js`; almacén `forecast-layers-data` **en la copia y la nube**; diseño en `docs/WP35_DISENO.md`; sección nueva en el manual). Un **mes a elegir** (por defecto, el de hoy) leído en **comprometido · probable · discrecional** con su frase («En octubre: comprometido 2.980 €; probable 1.750 €; discrecional 0 €. Con los ingresos confirmados (5.000 €) queda un margen de 270 €.»), una **barra apilada con patrón** (liso, rayas, puntos, además de texto y leyenda) y los **ingresos con certeza** (Confirmado · Probable N % · Incierto N %, con chip y selector) con **tres márgenes**: con lo confirmado, contando su probabilidad y si llegara todo. La capa de cada partida es editable.
- **Es lectura, y eso es lo que hay que mirar primero:** **no cambia ninguna cifra de la previsión, ni el titular de Previsión, ni Hoy** (un e2e lo comprueba declarando un ingreso de 2.000 € como incierto). **NO está hecho lo que daba valor a la propuesta**: que **la cifra de Hoy y el reparto de nómina solo cuenten lo confirmado** (PR-2: toca el motor de la previsión de caja y Hoy sigue congelado hasta H-02). Tampoco hay «ventana de fecha» por ingreso, meses de vacío del local, barra «hasta cobrar» (por mes, no por tramo hasta cobrar), ni kit de WP-28 (no tiene barras apiladas y WP-28 sigue «en curso»).
- **Hallazgos al leerlo:** (1) **`movementActionTypes` clasifica movimientos del banco, no partidas**: para las partidas no había eje; la capa se **sugiere por el bloque** (fijos y financiaciones: comprometido; el resto: probable) y la tarjeta cuenta cuántas son solo sugeridas. (2) **«Discrecional» empieza a 0**: ninguna partida lo es por sí misma. (3) La **banda de «probable» solo existe con ≥ 3 meses cerrados con real** (± la desviación absoluta media); sin ellos se dice que no hay banda, no se inventa. (4) La **probabilidad la teclea el hogar**; sin declarar, un ingreso es «confirmado»: activarlo no cambia nada. (5) Sin reales en el mes, el margen es el del plan y la tarjeta lo dice.
- **Defecto propio encontrado al probar (corregido):** al cambiar un selector, el repintado **cerraba las listas desplegadas** (ingresos y gastos); ahora recuerda cuáles estaban abiertas. **El mismo defecto estaba en WP-34** («Ya revisadas» se cerraba al repintar): corregido en este PR.
- **Por qué «en curso» (50 %) y por qué sobrepuntúa mucho:** el éxito del plan («ningún mes con margen negativo por un ingreso contado que no llegó») no se puede medir, porque nada está declarado como no seguro y la previsión sigue contando todo. **Lo hecho son ≈ 2 de las 5 sesiones del paquete** y el 50 % le da 2,5. Paquete con novedad (`2026-10-12-wp35`).
- **Estado del plan:** avance ponderado **61,4 %** (85,1 de 138,5 sesiones; Ola 3 al **49 %**). 21 paquetes hechos. `canonical-*.js`: **110** (ARQ-3, con consumidor real: `renderPrevisionQuality` de `app.js` pasa el motor a `renderCapasPrevision`). `app.js` **37.449** de 37.495 (+2: la llamada al pintar Previsión y el almacén en la copia; margen 46).
- **Despliegue de WP-34:** run 38246050138 en verde (12:23 UTC); no comprobado en el sitio publicado (red bloqueada desde este entorno).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5888/5888** (+17: 10 del motor —capa sugerida, lectura del mes en tres capas, ingresos con certeza y los tres márgenes, frases, banda de lo probable, normalización de lo declarado, chip, entradas vacías y orden, pureza—, 6 de la pantalla en aislado y 1 de cableado), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. e2e **93/93** (+6: la demo en octubre cuadra con el plan —comprometido 2.980 €, probable 1.750 €, margen 270 €—; un ingreso incierto cambia la lectura pero no la previsión y sobrevive a recargar; la capa de una partida mueve el tramo y conserva el foco; la banda sale de tres meses cerrados con real; 390 y 1280 px sin que nada se salga de la tarjeta). axe **77/77** (+2, claro y oscuro). perf-screens 3/3. Puerta de carga: mediana **3210 ms** (presupuesto 5000).
- **Pendiente del hogar:** **declarar la certeza de los ingresos que no son seguros** (paga extra, variable, devolución de la Renta, alquiler del local) y decir si el margen «esperado» sirve; anotar los reales de cada mes. Siguen: cerrar octubre y leer su carta (1-3/11), la revisión base cero en enero, subir un extracto real (WP-51), anotar unos días e importar su extracto (WP-53), valorar la cartera, declarar la TAE de cada contrato, la muestra del CSV del bróker, revisar el mapa de pagos, **proponer 5 personas antes del 15/12 para WP-54 (H-13)** y el cronómetro del iPhone (H1).

## Cierre de sesión — 12 de octubre de 2026 (306, decimosexto PR): WP-34 · revisión base cero del plan (motor, pantalla y pruebas; ninguna revisión hecha con datos reales)

- **Qué se hizo:** en **Plan › Partidas**, tarjeta plegable «Revisión base cero del plan: N de M partidas revisadas» (`base-cero-ui.js`, `base-cero.css`; motor puro `canonical-zero-base.js`; almacén `zero-base-data` **en la copia y la nube**; diseño en `docs/WP34_DISENO.md`; sección nueva en el manual). **Una partida por pantalla**, de la que más pesa (suma de lo previsto en 12 meses) a la que menos, con una frase de evidencia, la tabla de reales por mes y **Mantener · Ajustar a X € al mes · Quitar · Saltar**. Cada decisión se guarda al momento (guardado parcial), con su fecha, y **la marca vale un año**; «Ya revisadas» con «Revisar de nuevo».
- **Decisión que hay que mirar primero: esta pantalla NO escribe en el plan.** «Ajustar» y «Quitar» **preparan** el cambio en el borrador que ya usa Plan › Partidas (`cuadroMandosStageCell`, `handlePartidasDeleteRow`) y lo aplica el **«Guardar» de siempre** (con «Descartar»); la tarjeta enseña los cambios preparados con sus dos botones. Los meses pasados no se tocan. **Tras guardar un borrado no hay «deshacer»** (el flujo de Partidas no lo tiene).
- **Reglas del motor (con prueba):** «ajustar a lo real» solo con **≥ 3 meses con real**, cifra única = **mediana** (un mes raro de 2.500 € no manda; la media sí lo arrastraría), redondeada al euro, hueco **≥ 10 % y ≥ 10 €**, y solo si la partida vale **lo mismo todos los meses por venir** (un pago anual no se aplana); «¿sigue existiendo?» solo si no tiene ningún real en ≥ 3 meses en los que sí se anotaron otras partidas; las partidas que **manda otra cosa** (fórmula del gasto variable, asignación personal, escenario, fila de tarjeta, refinanciación con calendario) **solo se pueden mantener** y se dice quién las manda; sin importe previsto y sin ningún real no entra en la cola (en la demo, 21 de 29 son filas de financiación a 0). Un real de 0 cuenta como real. Empates por nombre, no por orden de entrada.
- **Desviaciones del plan:** (1) la marca va en un **almacén propio, no en `customPlanningRows`** ni en una migración del contrato de estado: casi ninguna partida es `customPlanningRows` (vienen de los datos base) y WP-08/09/24 ya eligieron almacenes aparte por riesgo; (2) **«12 meses de real» son los meses del plan ya pasados, hasta 12** (la demo, desde julio de 2026, tiene 6 en enero) **y solo hay real si se anotó: en enero habrá, como mucho, octubre-diciembre**, así que la revisión de enero saldrá sobre todo «mantener» salvo que se anoten los reales antes (la tarjeta lo dice); (3) umbrales míos; (4) el bloqueo por deuda usa `adjustedDebtPlannedValue`, que solo conoce una refinanciación: **otras filas de deuda no se bloquean**; (5) un **ingreso** que nadie anota también sale con «¿sigue existiendo?».
- **Defectos encontrados al probar (corregidos):** la tabla genérica pide 1.120 px de ancho mínimo y empujaba el contenido fuera de la pantalla del móvil (el mismo de WP-53; el e2e de desborde de página no lo veía porque el contenedor lo recortaba: **ahora el e2e mira que ningún elemento de dentro se salga de la tarjeta**); **axe** pilló un salto de encabezados (h4 tras h2): ahora h3; y mi prueba usaba un hueco del 7,7 % que, con razón, no proponía ajuste. `tsc` pilló un tipo de JSDoc (`today` obligatorio con valor por defecto `{}`).
- **Por qué «en curso» (50 %):** el criterio del plan es **cada partida revisada con fecha, y se usa en enero** (H-17, 29/1/2027, ≈ 15 min): nadie la ha hecho con datos reales. El 50 % sobrepuntúa: ≈ 0,75 de 1,5 sesiones. Paquete con novedad (`2026-10-12-wp34`).
- **Estado del plan:** avance ponderado **59,6 %** (82,6 de 138,5 sesiones; Ola 3 al **46 %**). 21 paquetes hechos. `canonical-*.js`: **109** (ARQ-3, con consumidor real: `renderActiveSection` de `app.js` pasa el motor a `renderBaseCero`). `app.js` **37.447** de 37.495 (+2: la llamada al pintar Partidas y el almacén en la copia; margen 48).
- **WP-29 (decimoquinto PR):** PR #492 fusionado (eff5a8c) con el CI en verde; despliegue de Pages en curso al escribir esto.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5871/5871** (+19: 10 del motor —propuesta por mediana y umbrales, partida que cambia de mes, partidas bloqueadas, «¿sigue existiendo?», cola y orden, marca de un año, almacén, evidencia y resumen, determinismo y pureza—, 8 de la pantalla en aislado y 1 de cableado), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. e2e **87/87** (+6: sin reales y «Mantener» que sobrevive a recargar; «Ajustar» prepara y solo «Guardar» aplica —36 meses a 868 €, los pasados intactos—; «Quitar» prepara, «Descartar» deja la partida y «Guardar» la quita; partidas bloqueadas; 390 y 1280 px sin que nada se salga de la tarjeta). axe **75/75** (+2, claro y oscuro: con propuesta y con cambios preparados y revisadas desplegadas). perf-screens 3/3. Puerta de carga: mediana **3347 ms** (presupuesto 5000).
- **Pendiente del hogar:** **anotar los reales de cada mes** (Registrar › Reales del mes o importar el extracto) para que la revisión de enero pueda proponer algo; hacer la revisión en enero (≈ 15 min) y decir qué umbrales sobran o faltan. Siguen: cerrar octubre y leer su carta (1-3/11), subir un extracto real (WP-51), anotar unos días e importar su extracto (WP-53), valorar la cartera, declarar la TAE de cada contrato, la muestra del CSV del bróker, revisar el mapa de pagos, **proponer 5 personas antes del 15/12 para WP-54 (H-13)** y el cronómetro del iPhone (H1).

## Cierre de sesión — 12 de octubre de 2026 (306, decimoquinto PR): WP-29 · carta del mes (motor, pantalla y pruebas; ninguna carta leída con datos reales)

- **Qué se hizo:** la **carta del mes** del plan (NHG-05): un párrafo de **≤ 120 palabras** en **Cierre** con cinco huecos —resultado frente a lo previsto, mayor desviación, un hito, una acción y cuánto del mes es real—. Motor puro `canonical-month-letter.js` (plantillas y selectores, **sin IA**: la misma entrada da el mismo texto; sin DOM, red, almacenamiento ni reloj) y pantalla `carta-mes-ui.js` + `carta-mes.css` (tarjeta «Carta de <mes>» en Cierre). **Mes abierto: borrador** con los datos de hoy; **al firmar, la carta se guarda** con los datos de aquel momento (almacén `month-letters`, ≤ 36, **en la copia y la nube**) y **no se reescribe** si los datos cambian; un cierre firmado **antes** de la carta enseña una **reconstruida y lo dice** (pintar no escribe nada); «Cartas anteriores» y «Copiar la carta». Reabrir un mes invalida su carta vieja hasta volver a firmarlo. Diseño en `docs/WP29_DISENO.md`; sección nueva en el manual y paso nuevo en «Cierre mensual».
- **Reglas del motor (con prueba):** resultado = ingresos − gastos con lo que cuenta cada partida (el real si lo hay; una cancelada cuenta 0), dicho en euros enteros a la española y **con palabras, no con signos**; **mayor desviación** solo si se aparta **≥ 25 € y ≥ 5 %** de la partida y tiene real (empates por nombre, no por orden), con **«% de la diferencia» solo si va en el mismo sentido y no la supera**; **hito** en este orden: racha de ≥ 3 cierres seguidos igual o mejor que lo previsto (mes a mes, sin huecos), máximo del patrimonio (≥ 3 fotos), deuda que baja ≥ 50 €, patrimonio que sube (que baje **no** es un hito); **acción**: la misma partida en contra dos cierres seguidos, partidas sin real o déficit; **calidad del dato: nunca se omite** y con < 70 % del importe en real añade «Tómala con cautela». Si no cabe en 120 palabras se recorta primero el hito, luego la acción, luego el detalle: el resultado y la calidad se quedan (300 casos con semilla fija, ninguno pasa de 120).
- **Hallazgos al leerlo (lo que cambia el diseño del plan):** (1) **nadie ha dicho qué quiere que diga la carta**: la decisión D3 sigue sin contestar y lo único firme es que las dos personas la piden (P11); el contenido es **mi lectura**. (2) La **«causa» de PVX5 no existe como dato**: PVX5 explica la composición de la previsión, no por qué se gastó más; la carta **atribuye** (dónde y cuánto de la diferencia) y no inventa un motivo. (3) **El «calidad del dato (WP-10)» del plan no encaja**: WP-10 mide el horizonte de previsión; la carta habla de un mes cerrado y usa **cuánto del mes es real** (partidas con real y su peso en importe). (4) **Sin ningún real, «resultado frente a previsión» era una tautología**: lo vi en la demo («Octubre cierra con 270 €, tal como se preveía» con 0 de 8 partidas con real). Ahora dice «no tiene ningún real anotado: el margen que sale, 270 €, es solo el previsto».
- **Desviaciones (la que hay que mirar primero: ninguna carta leída con datos reales):** los umbrales (25 €, 5 %, 1 €, 3 cierres, 50 €, 70 %) son **míos**; **sin hitos de objetivos (E15) ni de «deuda a cero»** (no hay historia de la que sacarlos); **no va a Hoy** (congelado hasta H-02), **ni al PDF del cierre, ni a un enlace o correo** (solo se ve y se copia); el hogar con muy pocos reales anotados obtendrá cartas que dicen sobre todo «anota los reales».
- **Por qué «en curso» (50 %):** el criterio del plan es **la carta del cierre de diciembre** (3/1/2027) y nadie del hogar ha leído una. El 50 % sobrepuntúa: ≈ 1,25 de 2,5 sesiones. Paquete con novedad (`2026-10-12-wp29`).
- **Estado del plan:** avance ponderado **59,1 %** (81,85 de 138,5 sesiones; Ola 3 al **45 %**). 21 paquetes hechos. `canonical-*.js`: **108** (ARQ-3, con consumidor real: `renderCierre`, de `views/cierre.js`, pasa el motor a `renderCartaMes`). `app.js` **37.445** de 37.495 (+2: la llamada al firmar y el almacén en la copia; margen 50).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5852/5852** (+26: 17 del motor —cinco huecos y su orden, determinismo y empates, sin ningún real, umbrales, hito y racha, acción, calidad, 120 palabras con 300 casos, **cada cifra del texto sale de la entrada**, euros a la española, cartas guardadas, motor puro—, 8 de la pantalla en aislado y 1 de cableado con `app.js`, `index.html`, el service worker, el build y las novedades), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. e2e **81/81** (+5: borrador honesto sin reales y con reales, firmar y que no se reescriba, reconstruida y copiar, 390 y 1280 px sin desborde). axe **73/73** (+2, claro y oscuro: borrador y firmada con «Cartas anteriores»; la primera pasada falló **por mi prueba**, que no firmaba septiembre y la carta de un mes no firmado ya no se lista: corregida). perf-screens 3/3. Puerta de carga: mediana **2627 ms** (presupuesto 5000).
- **Pendiente del hogar:** al **cerrar octubre (1-3/11)**, leer la carta (se guarda al firmar; saldrá con muchas partidas sin real si no se anotan antes) y decir **qué sobra, qué falta y si el tono sirve**; **anotar los reales del mes antes de firmar**. Siguen: subir un extracto real (WP-51), anotar unos días e importar su extracto (WP-53), valorar la cartera, declarar la TAE de cada contrato, la muestra del CSV del bróker, revisar el mapa de pagos, **proponer 5 personas antes del 15/12 para WP-54 (H-13)** y el cronómetro del iPhone (H1).

## Cierre de sesión — 12 de octubre de 2026 (306, decimocuarto PR): WP-54 · kit de la prueba con 5 personas ajenas (protocolo; ninguna ronda hecha)

- **Qué se hizo y qué no:** WP-54 es un **proceso** (una prueba por trimestre desde diciembre con 5 personas ajenas y la demo sintética). **No se ha hecho ninguna ronda y no puedo hacerla**: lo entregado es el kit. `docs/WP54_PRUEBA_USABILIDAD.md`: para qué sirve y para qué no, reglas no negociables (solo la demo sintética, ventana privada, consentimiento de viva voz, no se graba sin aceptación expresa, quien dirige no ayuda ni defiende el diseño, notas sin datos personales), perfiles de las 5 personas, preparación (ensayo, ronda 0), **guion de 30 minutos con 5 tareas** (Hoy; anotar un gasto; cargar el extracto; deuda; fin de mes) con enunciado literal sin nombrar pantallas, criterio de fin, respuesta esperada y qué se observa, pistas por niveles, hoja de observación (A/B/C, segundos, errores, camino, cita, SEQ 1-7), regla de ≥ 3 de 5, gravedad y paso al backlog con evidencia (§13 de `BACKLOG_DEFINITIVO.md`, vacía a propósito), limitaciones y calendario. `tools/build-usability-extract.mjs`: genera el **extracto ficticio** de la tarea 3 con fechas relativas a hoy (12 movimientos, todo «FICTICIO», sin IBAN), con **una fila que empareja con el gasto de la tarea 2** (Mercadona, 23,40) y **una trampa** (otra fila de 23,40 de una farmacia).
- **Lo que hice con la demo (ensayo de quien diseña, no es un resultado de usabilidad):** comprobé en el navegador que las cinco tareas **se pueden hacer** y qué responde la demo hoy (capacidad libre real 447,50 €, reserva 7.230,00 €; deuda pendiente 12.000,00 €, fin en septiembre de 2029 y «cada 100 € más: 13 meses menos y 177,71 € menos de intereses»; punto delicado el 1/10). Las respuestas esperadas **caducan** (la demo es relativa a la fecha): el protocolo manda reescribirlas en cada ensayo.
- **Hallazgos al ensayar (ninguno corregido; no es lo pedido):** (1) **la demo no tiene tarjetas**: la tarea 2 prueba la ventana de siempre, no la hoja de WP-30 (la que mide M-CAPT ≤ 8 s); (2) **riesgo previsible R-1:** la demo muestra «Libre de deuda sept 29» en Hoy y «Libre de deuda: sin fecha estimable · sin cuota activa» en la cabecera de la ruta junto a «Libre de las deudas con cuota septiembre de 2029»; es coherente (una deuda no tiene cuota activa) pero **una persona nueva puede leerlo como contradicción**; no lo toco (Hoy sigue congelado hasta H-02) y la prueba servirá para ver si importa.
- **Desviación del plan:** el plan decía «datos de demostración» sin más. Se ha concretado que **la demo pública tiene solo datos sintéticos** (ya lo dice el manual), así que la prueba no necesita nunca datos del hogar; y que **la persona que diseña no debería dirigir la sesión** (tiende a ayudar sin querer): se propone que dirija otra persona del hogar y quien diseña observe sin hablar.
- **Por qué NO se marca «en curso» al 50 %** (a diferencia de WP-36 a WP-53): un protocolo no es un resultado; el paquete es la ronda. Sigue como «Continuo» al **0 %**: **el avance del plan no cambia (58,2 %, 80,6/138,5)**. Marcarlo al 50 % habría subido el avance unas décimas sin haber visto a una sola persona.
- **Pruebas:** `tests/wp54-prueba-usuarios.test.cjs` (10): el extracto es determinista y relativo a hoy; se lee entero con el importador (12 movimientos, saldo que cuadra, miles con punto); la pareja de la tarea 3 sale como el guion promete (Mercadona «alta», la farmacia no; con otro concepto «media»; con un día de diferencia sigue); no lleva nada que parezca real; el guion tiene 5 tareas completas y **sus enunciados no nombran pantallas**; los 30 minutos suman; las reglas de privacidad y ayuda están; **el documento no inventa resultados**; las tareas apuntan a sitios que existen; ESTADO y backlog enlazan el kit. e2e (1): el guion se puede hacer en la demo a 390 px (T1 a T5; la tarea 3 propone solo la pareja de Mercadona).
- **Estado del plan:** avance ponderado **58,2 %** (sin cambios). `canonical-*.js`: 107 (sin cambios). `app.js` 37.443 (sin cambios). Paquete exento: sin pantalla ni novedad.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5826/5826** (+10 de WP-54), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. e2e **76/76** (+1). **No se repitieron axe, perf-screens ni la puerta de carga: el paquete no toca ninguna pantalla ni código de la app** (solo `docs/`, `tools/`, `BACKLOG_DEFINITIVO.md` y pruebas); el CI los ejecuta igualmente.
- **Pendiente del hogar (H-13):** **proponer 5 personas antes del 15/12/2026** (y una más para la ronda 0), con los perfiles del §3 del protocolo; **decidir quién dirige la sesión**; opcional, **cronometrar la carga de «Hoy» en un iPhone (3 veces)** aprovechando la sesión (H1). Siguen: subir un extracto real, anotar unos días e importar su extracto (WP-53), cerrar octubre (1-3/11), valorar la cartera, declarar la TAE de cada contrato, la muestra del CSV del bróker y decidir si teclea el índice de la vivienda cada trimestre.

## Cierre de sesión — 11 de octubre de 2026 (305, decimotercer PR): WP-53 · sin duplicados entre lo anotado a mano y el extracto (datos inventados; ningún extracto real)

- **Qué se hizo:** motor puro `canonical-capture-dedupe.js` (importe **exacto al céntimo y con el mismo signo**, **±2 días**, comercio por similitud —sin acentos, sin el ruido de banco («compra», «tarj.», cifras, «SA»), con prefijos de 4+ letras y «un nombre dentro de otro»—, y **una captura con una fila**: asignación determinista, dos cafés iguales no se funden) y su pantalla `captura-duplicados-ui.js` + `captura-duplicados.css`. En el **paso 3 de Importar extracto**, la fila con pareja se enseña lado a lado con **por qué se propone** y **qué se conserva**, y se decide con «Es la misma compra» / «Son distintas». **Manda el extracto**: captura rápida o ticket → se quita lo anotado y se queda la fila del banco; partida de «Registrar gasto» → la fila del banco se asigna a esa partida (regla «solo este movimiento») y su real pasa a ser lo que dice el banco, sin sumarse aparte. Todo dentro del lote reversible. «Registrar gasto» y el enlace sin tarjetas dejan un registro nuevo (`capture-log`: fecha, importe, concepto, cuándo se anotó; va en la copia).
- **Hallazgos al leer el código (lo que cambia el diseño del plan):** (1) el paso 3 ya existía y **«Es duplicado» descartaba la fila del banco y conservaba la captura**: lo contrario de «el extracto manda»; (2) el doble conteo real era el de **«Registrar gasto»/enlace sin tarjetas**, que crea una partida **sin fecha** (el «riesgo de fondo» que dejó WP-25) y no podía emparejarse con nada; (3) **la hoja de WP-30 no deja movimientos**: la tarjeta liquida en un cargo único, así que **no se empareja fila a fila** (lo cubre la conciliación); (4) **defecto anterior a este paquete, corregido:** «Deshacer último lote» **no quitaba las reglas aprendidas en ese lote**, porque el «antes» guardaba la referencia de `movementMappings` y las reglas se añadían en el mismo objeto. Ahora se copia justo después de la foto (`datosImportarApply`); comprobado en el navegador (1 asignación tras deshacer antes, 0 después).
- **Defecto propio encontrado por el e2e a 390 px:** la tabla genérica pide 1.120 px y el botón «Es la misma compra» quedaba **fuera de la pantalla** del móvil. La fila de captura es ahora una tarjeta (`colspan`, rejilla con `min-width: 0`) y la tabla del paso 3 pierde el ancho mínimo solo cuando hay una pareja. Medido: tabla 358 px en un contenedor de 358 px.
- **Desviaciones (la que hay que mirar primero: ningún extracto real):** la similitud se calibró con nombres inventados y el umbral 0,5 es mío; **no se empareja por importe aproximado** (una propina o un redondeo dejan la captura sin pareja); **las capturas anteriores a este paquete no tienen registro** y no se emparejan; **una partida solo se empareja con una fila de su mes**; la **vista previa del paso 4 no refleja la asignación de la partida** (el resultado final sí); el **paso 2 pide clasificar antes** de que el 3 asigne; una fila sin pareja con una captura del mismo importe a 3-7 días sigue saliendo como el candidato de siempre (descarta la fila del banco: comportamiento anterior, no peor); **no avisa al capturar** («esto ya está en el extracto»); el «<48 h» del panel de uso **sigue sin medir** (los cargos de tarjeta llegan agregados y no invento un porcentaje).
- **Por qué «en curso» (50 %):** falta un extracto real con capturas reales; el éxito («cero duplicados que el hogar tenga que adivinar») no se puede afirmar. El 50 % sobrepuntúa: ≈ 1,25 de 2,5 sesiones. Paquete con novedad (`2026-10-11-wp53`) y sección nueva en el manual.
- **Estado del plan:** avance ponderado **58,2 %** (80,6 de 138,5 sesiones; Ola 3 al 43 %). 21 paquetes hechos. `canonical-*.js`: **107** (ARQ-3, con consumidor real: `datosImportarBuildRows` y la restauración del borrador, en `app.js`, pasan el motor a `capturaDuplicadosAnotar`). `app.js` **37.443** de 37.495 (margen 52).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5816/5816** (+20: 13 del motor y 7 de la pantalla en aislado y del cableado con `app.js`, `index.html`, el service worker y el build; adaptadas `flu2-atajo-registrar-gasto` y `v4-4-importar-extracto`, que ahora ven el registro y el emparejamiento), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. e2e **75/75** (+3: captura rápida con «misma» y deshacer a 390 px sin desbordar; partida de «Registrar gasto» con «misma», real igual al extracto y deshacer quita la asignación a 1280 px; «Son distintas» conserva las dos), axe **71/71** (+2, claro y oscuro, con el candidato sin decidir), perf-screens **3/3**. Carga mediana **4294–4795 ms** con los cambios y **3992–5324 ms** sin ellos, en la misma máquina y en tandas seguidas: el ruido de la máquina es mayor que cualquier efecto de 2 scripts nuevos (presupuesto 5000; en esta máquina la puerta ronda el límite sin los cambios).
- **WP-52, resultado de su primera ejecución real (CI del PR #489):** el paso informativo corrió y **WebKit arrancó, registró el service worker y pintó «Hoy» en las 3 visitas con 0 errores de página**; «Hoy con contenido» en visita repetida, sin estrangular y en la misma máquina: **Chromium 608 ms, WebKit 958 ms (×1,58)**. Una sola ejecución en una máquina compartida: no es un iPhone. PR #489 fusionado (eac25af); despliegue de Pages en verde (run 38142498979, 13:41 UTC).
- **Pendiente del hogar:** además de lo de WP-51 (subir un extracto real), **anotar unos días con «Registrar gasto» o la captura rápida y luego importar el extracto de ese periodo**, y decir qué parejas propone el paso 3 y cuáles le parecen raras. Siguen: cerrar octubre desde la app (1-3/11), valorar la cartera, declarar la TAE de cada contrato, la muestra del CSV del bróker, revisar el mapa de pagos y decidir si teclea el índice de la vivienda cada trimestre.

## Cierre de sesión — 11 de octubre de 2026 (305, duodécimo PR): WP-52 · medición de carga también con WebKit (informativa; WebKit sin ejecutar en el entorno)

- **Qué se hizo:** `tools/measure-load.mjs` acepta `--engine=chromium` (por defecto: la medición y la **puerta de 5000 ms de siempre, sin cambios**), `--engine=webkit` y `--engine=compare` (Chromium y WebKit **sin estrangular**, tres visitas repetidas cada uno, y la **razón WebKit/Chromium** en la misma máquina; atajo `npm run measure:load-webkit`). La lógica pura (opciones y su validación, plan de estrangulamiento por motor, mediana, razón, veredicto) está en `tools/measure-load-core.mjs`, con 9 pruebas (`tests/wp52-medicion-webkit.test.cjs`). **WebKit falla solo por excepciones de página sin capturar o por «Hoy» sin pintar, nunca por lentitud**; lo que WebKit no mide (`layout-shift`, `longtask`) sale `null`, no 0. Cada fila lleva ahora `serviceWorker` y `erroresPagina`. Un paso nuevo de `pages.yml`, tras la puerta de carga y antes de preparar el despliegue, instala WebKit y ejecuta `measure:load-webkit` con **`continue-on-error: true`**: no puede bloquear la publicación. Diseño en `docs/WP52_DISENO.md`.
- **Desviación (la que hay que mirar primero):** el plan decía que WebKit es «mucho más cercano» a un iPhone. **No en tiempo**: el WebKit de Playwright **no tiene CDP**, no se puede frenar CPU ni red, así que sus tiempos son los de la máquina del CI y **no son los de un iPhone** (ni el WebKit de Playwright en Linux es el Safari de iOS). Da **compatibilidad** (¿arranca y pinta sin excepciones en un motor que no es Chromium?) y una razón frente a Chromium, **no la cifra de la hipótesis H1** (4,5 s repetida). Para H1 solo vale un cronómetro en el teléfono.
- **Lo que no he podido hacer:** **ejecutar WebKit ni una vez** (el contenedor solo trae Chromium y no se instalan navegadores). Lo no probado: el arranque con el perfil `iPhone 13`, el `PerformanceObserver` sin `layout-shift`/`longtask` (protegido con `supportedEntryTypes`) y si el service worker funciona en ese WebKit. Probado aquí: el camino de Chromium sin estrangular (`compare` corre y da ~1 s frente a ~4 s estrangulado), el mensaje de error cuando WebKit no está instalado y la puerta de siempre (mediana 4292 ms). **Su primera ejecución real es la del CI de este PR; leeré su registro antes de dar el paquete por bueno.**
- **Pruebas antiguas adaptadas:** `ola-rend-2-carga-honesta.test.cjs` miraba el texto fuente de `measure-load.mjs`; al mover la lógica al núcleo se apuntó al sitio nuevo (mismo contrato: CPU 4 por defecto, mediana, mensajes de la puerta, fallo sin medida válida). No se relajó ninguna aserción.
- **Por qué «en curso» (50 %):** falta una ejecución real de WebKit, decidir si el paso pasa a puerta (solo excepciones de página, no tiempo) y la medida real en el teléfono. El 50 % sobrepuntúa: ≈ 0,75 de 1,5 sesiones. Paquete exento: no hay pantalla ni novedad.
- **Estado del plan:** avance ponderado **57,3 %** (79,35 de 138,5 sesiones; Ola 3 al 42 %). 21 paquetes hechos. `canonical-*.js`: 106 (sin cambios). `app.js` 37.438 de 37.495 (sin cambios).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5796/5796** (+9 de WP-52), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Puerta de carga de Chromium: mediana **4542 ms** (presupuesto 5000; 4292 en la ejecución anterior, ruido de la máquina). **No se han repetido e2e ni axe: este paquete no toca código de la app, solo `tools/`, `package.json` y `pages.yml`** (el CI los ejecuta igualmente). WebKit: **sin ejecutar** (ver arriba).
- **Despliegue de WP-51:** PR #488 fusionado (ba28ef7) con el CI en verde; despliegue de Pages en curso al escribir esto.

## Cierre de sesión — 11 de octubre de 2026 (305, undécimo PR): WP-51 · perfiles de extracto con autodetección (CSV; ningún extracto real probado)

- **Qué se hizo:** el importador de **Registrar › Importar extracto** ya no exige cabeceras «Fecha / Movimiento / Importe / Saldo» en la primera fila para un CSV/TXT. Motor puro `canonical-statement-profiles.js` (codificación UTF-8/UTF-16/Windows-1252; separador **por consistencia entre filas**, con comillas; decimal coma/punto con miles; orden de fechas; **fila de cabecera** saltando títulos; **papel de cada columna**, incluidas debe/haber y columna D/H; filas con error con **número de línea y motivo**; **saldo como auditor del signo**; perfiles con nombre por firma de cabecera; diagnóstico sin datos) y panel «Cómo he leído este fichero» (`extracto-perfiles-ui.js`, `extracto-perfiles.css`; almacén `statement-profiles-data` **en la copia**; diseño en `docs/WP51_DISENO.md`). `parseMovementsFromCsvText` y `movementCsvHeaderKey` salen de `app.js` (−25 líneas netas); queda `movementsFromStatementRows`.
- **Defectos del parser anterior que se corrigen:** el separador se elegía **fila a fila** (un concepto con comas en un fichero de punto y coma partía la fila); una fila ilegible se **descartaba en silencio**; un importe como «abc12» se leía como 12 (quitaba las letras).
- **Desviación (la que hay que mirar primero):** **no hay ningún extracto real probado**. El corpus es el **hogar sintético de WP-33** escrito en seis formatos, y el criterio de éxito («cero extractos rechazados sin explicación») solo se mide con el fichero del banco del hogar. Además: **sin perfiles «de banco» preinstalados** (el plan los pedía por banco; no conozco el formato real de ninguno y no lo invento), **sin Cuaderno 43** y **el Excel no cambia**.
- **Decisiones mías, a cuestionar:** las filas ilegibles **no bloquean el paso 2** (se listan y se avisa; el hogar con prisa puede importar un extracto al que le faltan filas); orden día/mes por defecto cuando nada decide (con aviso); la lista de cabeceras reconocidas es mía y no está contrastada con ningún banco; una «C» suelta en la columna de signo es un error de fila (unos bancos la usan para cargo y otros para crédito); un perfil se reconoce por la firma **exacta** de la cabecera; el panel va cerrado cuando no hay nada que avisar y se queda abierto tras corregir algo; corregir la lectura rehace la sesión del paso 1 (descarta la entrada de la bandeja anterior y conserva la cuenta elegida).
- **Reglas del motor, con prueba (21):** formato de siempre intacto; título antes de la cabecera; separador por consistencia; formato inglés; fechas día/mes frente a mes/día (lo decide un valor imposible; si no, aviso); «1.234» ambiguo avisado y corregible; importes estrictos; debe/haber y D/H; codificaciones; comillas con saltos de línea y numeración de la línea física; saldo auditor del signo (ascendente, descendente, invertido sin corregir, no cuadra); sin cabecera falla con motivo y se rescata a mano; cabeceras de otros nombres; perfiles (firma, precedencia, límite 12); diagnóstico sin contenido; **seis formatos del hogar sintético de WP-33 idénticos al libro original**; pureza (sin DOM, red, almacenamiento, reloj ni azar; sin banco inventado); cableado.
- **Por qué «en curso» (50 %):** falta probarlo con un extracto real, Cuaderno 43 y, si se prefiere, bloquear el paso 2 con filas ilegibles. El 50 % infrapuntúa lo hecho en CSV pero sobrepuntúa lo comprobado: ≈ 1,25 de 2,5 sesiones. **WP-33 gana su segundo consumidor** (WP-08 y WP-51); le falta solo la banda de WP-16.
- **Estado del plan:** avance ponderado **56,8 %** (78,6 de 138,5 sesiones; Ola 3 al 41 %). 21 paquetes hechos. `canonical-*.js`: 106 (ARQ-3, con consumidor real en `handleDatosImportarFile`, que pasa el motor a `extractoPerfilesLeer`). `app.js` **37.438** de 37.495 (margen 57).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5787/5787** (+21 de WP-51), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **72/72** (+2: fichero con título y fechas ambiguas que se corrige, se guarda como perfil y se reconoce al volver, con diagnóstico sin contenido y deshacer; y sin cabecera que falla con motivo y se rescata indicando las columnas, con la fila rota listada, sin desbordar a 390 y 1280 px), axe + perf-screens **72/72** (+2, claro y oscuro; **axe encontró dos defectos propios que se corrigieron antes de publicar**: los selectores de papel de columna sin nombre accesible y un salto de h3 a h5), carga mediana **4013 ms** (presupuesto 5000), desbordamiento móvil: solo los 4 avisos de siempre de `label.faqs-search`. Revisado con capturas a 1280 y 390 px. Las pruebas antiguas de `v4-4` y `r8` se adaptaron al motor nuevo (no se relajó ninguna aserción de comportamiento).
- **Despliegue de WP-50:** run 38135470527 en verde (11:48 UTC); no comprobado en el sitio publicado (red bloqueada desde este entorno).
- **Pendiente del hogar:** **subir un extracto real** (su CSV) a Registrar › Importar extracto y decir qué dice el panel; si hay avisos o filas sin leer, **copiar el diagnóstico** (no lleva datos). Siguen: cerrar octubre desde la app (1-3/11), valorar la cartera, declarar la TAE de cada contrato, la muestra del CSV del bróker, revisar el mapa de pagos con su plan real y decidir si teclea el índice de la vivienda cada trimestre.

## Cierre de sesión — 11 de octubre de 2026 (305, décimo PR): WP-50 · vivienda y local por índice (con el índice tecleado por el hogar: sin descarga automática)

- **Qué se hizo:** tarjeta «Vivienda y local por índice» en **Inversión › Cartera**, sobre el patrimonio neto (`indice-vivienda-ui.js`, `indice-vivienda.css`; motor puro `canonical-index-valuation.js`; almacén `housing-index-data` **en la copia**; diseño en `docs/WP50_DISENO.md`). El hogar **teclea series de índice** (hasta 6, por trimestre); por cada activo «inmueble», **valor declarado × índice del último trimestre ÷ el del trimestre de la declaración**, con el chip «estimado por índice · T2 2026», la diferencia y una frase; **avisa de que envejece** a más de dos trimestres. **Interruptor por inmueble, apagado por defecto**: solo activado, la estimación sustituye al valor declarado **al leer** (`assetsEffectiveList`) en el patrimonio de A14 (`a14NetWorthToday`), en la tarjeta de patrimonio de WP-46 (que lo dice) y en la exposición a vivienda (IVX8). **El valor declarado no se modifica ni se guarda otro.** El **LTV** (contratos de Deuda con «hipoteca» ÷ suma de inmuebles) sale con el valor declarado y con el estimado. `app.js` gana una línea (+1: el almacén en `BACKUP_LOCAL_STORES`); el resto son dos sustituciones de `assetsList()` por `assetsEffectiveList()`.
- **Desviación grande (la que hay que mirar primero):** **no hay descarga automática del índice**, que era el sentido de la propuesta («nadie actualiza el valor a mano»). Desde el entorno **no hay salida hacia el INE**: **no he podido verificar la fuente ni el CORS** que el plan pedía verificar. Y el plan prohíbe cualquier conexión externa sin la revisión de WP-05 (`NTC06_AMENAZAS.md`), que se decide el 16/10. Meter datos del INE fijados en el código tampoco: no podría verificarlos y un índice inventado es peor que ninguno. **El resultado sigue siendo trabajo manual** (un número por serie y trimestre): si el hogar no va a teclearlo, el paquete no sirve y toca esperar a WP-05.
- **Otras decisiones mías, a cuestionar:** el interruptor apagado por defecto (la propuesta pedía que «alimente» el patrimonio sin más); **la foto de patrimonio que WP-46 congela al firmar un cierre guarda el valor activo y no marca si era estimado** (una serie con la estimación a veces activada tiene saltos que no son del mercado); la hipoteca se detecta por la palabra «hipoteca» y se compara con **todos** los inmuebles juntos (no se sabe qué hipoteca es de cuál); **el índice de vivienda no vale tal cual para un local**; el texto de la fuente («IPV del INE por comunidad autónoma») es de memoria y va marcado «a verificar».
- **Reglas del motor, con prueba (12):** oro con cifras a mano (300.000 € en T2 2025 con índice 165 → 327.272,73 € con 180; 200.000 € con 150 → 240.000 €; índice a la baja); **sin el índice del trimestre de la declaración no se inventa nada** (ni se interpola ni se usa el trimestre más cercano) y sin trimestre posterior se queda lo declarado; sin valor, sin fecha o sin serie, igual; **un valor ausente no es cero**; almacén normalizado sin romper, alta/edición/baja con validación (quitar una serie desvincula); `effectiveAssets` solo toca inmuebles con la estimación activada y calculable, sin modificar la entrada; LTV (una hipoteca pagada es 0 % real; deuda desconocida, no calculable); propiedad con 300 casos; motor puro.
- **Por qué «en curso» (50 %):** falta justo lo que daba valor (la descarga), y el resto de lo pendiente: marcar en la foto del patrimonio si lleva estimaciones, LTV por inmueble, índice propio para locales, recordatorio trimestral. El 50 % **sobrepuntúa**: ≈ 0,75 de 1,5 sesiones.
- **Estado del plan:** avance ponderado **55,8 %** (77,35 de 138,5 sesiones; Ola 3 al 39 %). 21 paquetes hechos. `canonical-*.js`: 105 (ARQ-3, con consumidor real en `renderInversionCartera`, vía `views/inversion.js`). `app.js` 37.463 de 37.495 (+1; margen 32).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5766/5766** (+12 de WP-50), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **70/70** (+1: vacío, validación de series y puntos, estimación con su chip y el LTV con los dos valores, sin índice del trimestre no se inventa nada, el interruptor mueve el patrimonio sin tocar lo declarado, deshacer, persistencia, sin confirm() ni desbordar a 1280 y 390 px), axe + perf-screens **70/70** (+2, claro y oscuro). **Un test antiguo (IVX8) ejecuta `ivx8HousingExposure` en un entorno simulado**: se le añadió `assetsEffectiveList` al simulacro (cambio de dependencia legítimo). Carga: mediana **3.851–4.531 ms** (tope 5.000), **más alta que en WP-49 (2.224 ms) pero igual sin mis cambios en la misma máquina (4.192 ms)**: ruido de la máquina, no regresión; queda más cerca del tope. `test:mobile-overflow` local: solo `label.faqs-search`, ya marcado en `main`. Revisada además con capturas a 1280 y 390 px. **Una primera pasada de axe falló 36 pruebas por ejecutarse a la vez que el e2e (mismo servidor y carpeta de resultados); en solitario, 70/70.**

## Cierre de sesión — 11 de octubre de 2026 (305, noveno PR): WP-49 · mapa anual de pagos grandes (sin financiación «por sobre»: los sobres no son fondos de pagos)

- **Qué se hizo:** tarjeta «Mapa anual de pagos grandes» en **Plan › Previsión**, bajo el puente de previsión (`mapa-pagos-ui.js`, `mapa-pagos.css`; motor puro `canonical-large-payments.js`; **sin almacén**: solo lee y pinta; diseño en `docs/WP49_DISENO.md`). **12 meses en rejilla de múltiplos pequeños** con los pagos que caen de golpe: **partidas del plan** (llegan al mínimo y pesan ≥ 2,5 × la mediana de su propia partida; se excluyen financiaciones y gasto variable), **seguros** en cada aniversario (proyectados al año siguiente y marcados «estimado» si la renovación declarada ya pasó), **objetivos con fecha** (el fondo de emergencia queda fuera) y la **Renta** (sin importe). Cada pago lleva una barra (ancho = coste frente al más caro; lleno = reservado) y su estado en **texto + icono + patrón**; tocar un pago abre el detalle. Resumen: suman, reservado, falta, **apartar al mes**, vence ya; frase y «Ver como tabla». El mínimo («300 / 500 / 1.000 / 2.000 €») vale solo en la sesión. `app.js` gana una línea (+1), en `renderPlanPrevision`.
- **Hallazgo que cambia el paquete:** el plan decía «financiación por **sobre**» y **los sobres de la app no son fondos de pagos grandes**: son el sobrante mensual de cada partida de gasto variable (Fase 6, P-14/P-15). No existe en ningún sitio «dinero guardado para el IBI». **Solo los objetivos tienen dinero reservado declarado**; el resto sale «sin reserva asignada», no «0 % financiado» (sería inventarlo). Financiar cada pago de verdad exige un concepto nuevo (fondo por pago) que es **decisión del hogar** y tocaría el cierre: no lo he construido.
- **Otra desviación:** `financialCalendar` se reutiliza **solo para la Renta**. Coloca un seguro únicamente si su renovación cae exactamente en ese mes (pasada la fecha, no vuelve a salir hasta editarla); un mapa a 12 meses necesita el aniversario, y los objetivos necesitan lo ahorrado, que el calendario no trae.
- **Reglas del motor, con prueba (11):** mediana (cuota fija ≠ pago grande; tres plazos, un pico de 320 € sobre 100 € y una partida de un solo mes, sí; cambiar de nivel, no); seguros (futuro declarado / proyectado estimado / sin proyectar hacia atrás / 29 de febrero / sin prima ≠ cero); objetivos (reservado ≤ coste, vencido se coloca en el primer mes, pausa y completo fuera); un pago en el plan y en un seguro se cuenta una vez; **caso de oro a mano** (8 pagos, 16.130 €, 9.700 € reservados = 60 %, los tres meses más cargados 88 %, 1.102,50 €/mes por apartar, 2.700 € que vencen ya); porcentaje hacia abajo; propiedad con 200 hogares al azar; entrada congelada; motor puro.
- **Por qué «en curso» (50 %) y lo que hay que cuestionar:** los umbrales (300 € y 2,5 × la mediana) **son míos y no están calibrados con datos reales**; **lo que no está en el plan, en un seguro o en un objetivo no existe en el mapa**; «apartar al mes» es lineal y no se compara con la capacidad de ahorro (con seis pagos próximos sale ≈ 1.875 €/mes); no cuenta lo ahorrado en posiciones de cartera vinculadas a un objetivo; no se puede ocultar un falso positivo (no hay almacén); la Renta sale siempre sin importe. El 50 % **sobrepuntúa**: ≈ 1,25 de 2,5 sesiones.
- **Estado del plan:** avance ponderado **55,3 %** (76,6 de 138,5 sesiones; Ola 3 al 38 %). 21 paquetes hechos. `canonical-*.js`: 104 (ARQ-3, con consumidor real en `renderPlanPrevision`). `app.js` 37.462 de 37.495 (+1; margen 33).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5754/5754** (+11 de WP-49), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **69/69** (+1: solo la Renta sin importe, datos sembrados relativos a hoy, seguro y plan contados una vez, objetivo «Reservado 40 %», fondo de emergencia fuera, seguro pequeño y seguro sin fecha, detalle con «apartar al mes», mínimo que filtra y conserva el detalle abierto y el foco, tabla, nada guardado, sin confirm() ni desbordar a 1280 y 390 px), axe + perf-screens **68/68** (+2: claro y oscuro con todos los estados). Carga: mediana 2.224 ms (tope 5.000). `test:mobile-overflow` local: solo `label.faqs-search`, ya marcado en `main`. Revisada además a ojo con capturas a 1280 y 390 px.

## Cierre de sesión — 10 de octubre de 2026 (305, octavo PR): WP-48 · libro de operaciones editable con «antes / después» (sin importador: falta la muestra del bróker)

- **Qué se hizo:** tarjeta «Libro de operaciones» en **Inversión › Cartera**, junto al formulario de ventas (`operaciones-ui.js`, `operaciones.css`; motor puro `canonical-portfolio-ledger.js`; **sin almacén nuevo**: las posiciones se guardan donde ya vivían; diseño en `docs/WP48_DISENO.md`). Antes solo se podía **añadir** una aportación o una venta; corregir una mal escrita obligaba a borrar la posición. Ahora se **edita, quita o añade** cada operación (la compra inicial se edita, no se quita) y, **antes de guardar, se enseña qué cambia**: unidades y coste que quedan, plusvalía de cada venta afectada y **la compensación de cada ejercicio tocado** (con las demás posiciones y las pérdidas arrastradas, la misma `yearEndCompensation` de FC3). Nada se guarda sin pulsar «Guardar»; se deshace. Una venta que se queda sin lotes **se marca y no se bloquea**. El FIFO **no se reimplementa**: lo calcula `canonical-portfolio.js`. `app.js` gana una línea (+1), en `renderIv1PositionList`.
- **Fallo hallado y corregido (también en WP-47, ya fusionado):** la prueba de navegador destapó que un importe escrito como «14.000» se leía como **14** (`parseAmount`). En el libro habría dado una plusvalía de −12.386 € en lugar de 1.600 €. Ahora los importes escritos usan el lector es-ES de la app (`parseAmountField`: «14.000» son catorce mil). **La hoja de reparto de la nómina (WP-47) tenía el mismo fallo** con importes sin decimales («2.000» → 2): corregido aquí, con una prueba de navegador de regresión.
- **Reglas del motor, con prueba (17):** oro con cifras a mano (lote 1: 100 u a 10.000 €; lote 2: 50 u a 6.000 €; venta de 120 u por 15.000 € → plusvalía 2.600 €, quedan 30 u a 3.600 €): cambiar el importe de la venta, mover una compra a después de la venta (20 u sin lote, plusvalía y ejercicio «no calculables»), quitarla, añadir otra venta, **mover una venta de ejercicio (cambia el orden FIFO y toca los dos ejercicios; el total realizado no cambia)**, compensación con otra posición y pérdidas arrastradas; propiedad con 150 posiciones al azar (el coste se conserva; **editar y devolver el valor deja la posición idéntica**); validación; avisos (compra inicial sin fecha, aportación sin unidades, venta sin importe, **recompra en los dos meses siguientes: solo avisa**); motor puro.
- **Dónde se aparta del plan (lo más importante):** **no hay importador del CSV del bróker** —es la mitad del paquete— porque el formato sale de una muestra que el hogar no ha mandado y un importador que adivina columnas puede corromper en silencio las cifras fiscales. Las «pruebas de oro con FIN-2» son pruebas propias del libro; FIN-2 no se ha tocado.
- **Por qué «en curso» (50 %) y lo que hay que cuestionar:** **toca las cifras fiscales del hogar** (ventas, plusvalías, compensación y Renta); **el FIFO es por posición, no por valor** (el mismo valor repartido en dos posiciones se trata por separado, a diferencia del FIFO fiscal real); **no hay campo de comisiones** (el formulario pide el importe recibido neto y el de compra con comisiones); **la norma de no recompra solo avisa y solo de compras posteriores**; no bloquear una venta sin lotes facilita corregir en dos pasos pero permite guardar una plusvalía no calculable. El 50 % **sobrepuntúa**: ≈ 1,5 de 5 sesiones.
- **Estado del plan:** avance ponderado **54,4 %** (75,35 de 138,5 sesiones; Ola 3 al 37 %). 21 paquetes hechos. `canonical-*.js`: 103 (ARQ-3, con consumidor real en `renderIv1PositionList`). `app.js` 37.461 de 37.495 (+1; margen 34).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5743/5743** (+17 de WP-48 y la comprobación de lector en WP-47), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **68/68** (+1: vacío, libro en orden, edición con antes/después sin guardar y con plusvalía en la lista de posiciones, venta sin lotes marcada y no bloqueada, validación, quitar, añadir, deshacer, persistencia, compra inicial sin fecha, otra posición en la compensación, sin confirm() ni desbordar), axe + perf-screens **66/66** (+2). Carga: mediana 2.484 ms (tope 5.000). `test:mobile-overflow` local: solo `label.faqs-search`, ya marcado en `main`; la tarjeta con contenido, medida aparte a 360 y 768 px sin desbordar. **Un test antiguo (i12) miraba una ventana fija de 2.200 caracteres de `renderIv1PositionList`**: se acortó la línea de enganche, no el test.

## Cierre de sesión — 10 de octubre de 2026 (305, séptimo PR): WP-47 · reparto de la nómina (la demo no tiene ninguna nómina: sale vacía; y no hay aviso al confirmar)

- **Qué se hizo:** tarjeta «Repartir la nómina» en **Deuda › Comparar**, bajo la escalera del próximo euro (`nomina-ui.js`, `nomina.css`; motor puro `canonical-payroll-split.js`; almacén `payroll-split-drafts` en la copia; diseño en `docs/WP47_DISENO.md`). Parte de las **nóminas con real registrado** (nombre con «nómina», «salario» o «sueldo»), calcula **lo que cabe sin que la liquidez baje del suelo** (el menor entre la nómina y la holgura en el P10 de la banda de caja de WP-16; «sin comprobar» si no se puede calcular) y reparte según la escalera de WP-42 con **steppers −50/+50 e importe editable** que mueven dinero entre una fila y «sin repartir»: el total no cambia, no hay negativos y cada fila respeta su tope (saldo de la deuda, límite de la pensión). **«Aplicar» guarda un borrador con la lista de transferencias** y una casilla «hecha»; **no mueve dinero, no anota movimientos ni toca el real de la nómina** (una prueba de navegador lo comprueba). Aplicar, descartar y apartar se deshacen. `app.js` gana la clave del almacén y una llamada (+2); `canonical-cash-band.js` gana `minimum.valueP10` (aditivo).
- **Fallo propio encontrado y corregido antes de publicar:** con dos nóminas (Persona 1 y Persona 2) el segundo reparto habría ofrecido otra vez la misma holgura que el primero ya apuntó. **Lo apuntado en borradores abiertos y aún no reflejado en los saldos declarados se descuenta de la holgura** (prueba unitaria y de navegador).
- **Reglas del motor, con prueba (21):** disponible = menor entre nómina y holgura; sin holgura calculable, «sin comprobar»; propiedad (300 movimientos aleatorios × 4 importes: total al céntimo, sin negativos, sin pasar del tope); la suma de las filas no pasa del disponible; sin rentabilidad esperada, lo que sobra queda sin repartir; reconocimiento de la nómina por nombre; motor puro.
- **Dónde se aparta del plan (lo más importante):** **no hay aviso al confirmar la nómina** (la confirmación vive en Hoy, congelado hasta H-02, y no guarda cuándo se confirmó): hay que abrir la pantalla. «Borrador» lo he interpretado como el reparto guardado, sin movimientos contables; sin destino por transferencia ni reparto por titular; todas las nóminas del mes cuentan como un solo bote.
- **Por qué «en curso» (50 %) y lo que hay que cuestionar:** **una hoja prerrellenada convierte en acción lo que en WP-42 era una explicación**: con el tipo marginal sacado de la retención de la nómina, la escalera manda dinero a la pensión antes de invertir y la hoja lo deja a un toque; los umbrales de WP-42 siguen sin calibrar. La holgura vale lo que valga la banda (solo fechas, 30 días, saldos a menudo calculados). **La demo no tiene ninguna partida de nómina: nada se ha visto con datos reales.**
- **Estado del plan:** avance ponderado **52,6 %** (72,85 de 138,5 sesiones; Ola 3 al 34 %). 21 paquetes hechos. `canonical-*.js`: 102 (ARQ-3, con consumidor real en el case «deuda-comparar»). `app.js` 37.460 de 37.495 (+2; margen 35).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5726/5726** (+21), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **67/67** (+1: vacío, disponible limitado por el suelo, steppers, topes, restablecer, aplicar sin tocar cuentas, «hecha» tras recargar, descartar y apartar con deshacer, segunda nómina, sin comprobar, sin confirm() ni desbordar), axe + perf-screens **64/64** (+2). Carga: mediana 2.720 ms (tope 5.000). `test:mobile-overflow` local: solo `label.faqs-search`, ya marcado en `main`; la tarjeta, con contenido, medida aparte a 360 y 768 px sin desbordar.

## Cierre de sesión — 10 de octubre de 2026 (305, sexto PR): WP-46 · patrimonio neto, serie y proyección (la serie no existe todavía: nace en el cierre de octubre)

- **Qué se hizo:** tarjeta «Patrimonio neto: serie y proyección» en **Inversión › Cartera**, sobre la de calma y cobertura (`patrimonio-ui.js`, `patrimonio.css`; motor puro `canonical-net-worth.js`; almacén `net-worth-data` con las fotos y los supuestos, en la copia; diseño en `docs/WP46_DISENO.md`). **(1) Hoy:** efectivo en cuentas + cartera + vivienda, local y otros activos − deuda pendiente, con cada componente y, aparte, lo que **no** se suma (activos tipo cuenta, inversión o pensión: ya están en saldos y cartera, sumarlos sería contarlos dos veces). **(2) Serie:** en cada cierre firmado se guarda una foto con el efectivo real del cierre; con ≥ 3 fotos completas aparece el gráfico (kit de WP-28, tabla equivalente) y «de dónde viene el último cambio». **(3) Proyección a 10 años** en tres escenarios (prudente, central, optimista) con abanico y hitos (deuda cero, patrimonio no negativo, objetivo tecleado); los rendimientos y revalorizaciones **los teclea el hogar**. No cambia ningún dato (A11-4). `app.js` gana la clave del almacén y una llamada en el cierre (+2); el otro enganche va en `views/inversion.js`.
- **Reglas del motor, con prueba (12):** dato ausente no es cero (sin los cuatro componentes no hay neto y se nombra lo que falta); < 3 fotos completas no es serie; **sin rendimiento declarado no se inventa uno** (0 % y se dice); la proyección cuadra con la aritmética mes a mes; la deuda sin calendario no amortiza y por eso no se puede anunciar «deuda cero» mientras exista; el abanico se abre con el tiempo; el movimiento entre fotos suma exactamente el cambio.
- **Dónde se aparta del plan:** el plan pedía una serie mensual reconstruida; **no hay historia que reconstruir** (la deuda solo se guardaba en el último cierre, vivienda y local solo tienen valor actual), así que la serie **nace en el primer cierre firmado y tarda 3 cierres** (enero). Faltan además los hitos de GOB11 y ahorro, y la edad del dato de cada componente.
- **Por qué «en curso» (50 %) y la salvedad que importa:** hoy **no hay ninguna foto**; la proyección solo es tan buena como los tres rendimientos que teclee el hogar (sin ellos coinciden los tres escenarios). Con 5 sesiones estimadas, el 50 % **sobrepuntúa** el paquete (≈ 1/5 de verdad hecho): se declara.
- **Estado del plan:** avance ponderado **51,7 %** (71,6 de 138,5 sesiones; Ola 3 al 33 %). 21 paquetes hechos. `canonical-*.js`: 101 (ARQ-3, con consumidor real en `renderInversionCartera`). `app.js` 37.458 de 37.495 (+2; margen 37).
- **Validación:** `npm run verify` en verde, salida 0, sobre la rama ya rebasada en `main`: `npm test` **5705/5705** (+12), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **66/66** (+1), axe + perf-screens **62/62** (+2). Carga: mediana 3.317 ms (tope 5.000). `test:mobile-overflow` local: solo `label.faqs-search`, ya marcado en `main` con el Chromium local.

## Cierre de sesión — 10 de octubre de 2026 (305, quinto PR): WP-45 · frescura por fuente y cola de tareas de datos (con un modelo mío y tiempos casi todos supuestos)

- **Qué se hizo:** tarjeta «Frescura de tus datos y qué hacer primero» al final de **Registrar › Saldos**, bajo el pulso (`datos-ui.js`, `datos.css`; motor puro `canonical-data-queue.js`; **no guarda nada**; diseño en `docs/WP45_DISENO.md`). **Seis fichas de frescura** con edad, icono y texto (saldos, último movimiento importado, valoración de la cartera, índices, último cierre, cobros y cargos esperados sin responder) y una **cola ordenada por incertidumbre que quita por minuto que cuesta**, con el plan «con 3 minutos hoy». Lo no estimable (cartera, índices) va aparte con su motivo; las tareas con plazo (cerrar el mes, días 1-3) no se ordenan por euros. Nunca hace una tarea (A11-4): son enlaces. `app.js` solo gana una llamada dentro de `renderRegistrar()` (+1).
- **Hallazgo de diseño: el plan daba por hecha una pieza que no existe.** Decía que la sensibilidad «ya se calcula» en `canonical-forecast-sensitivity.js`; ese motor dice qué caída de ingresos o subida de gasto rompería un veredicto de caja, **no cuánto se mueve una cifra por un dato viejo**. El modelo es **gasto diario medio de la previsión × días sin actualizar, con tope de 30**: mío, rotulado «puede moverse hasta».
- **Hallazgo de colocación:** `#update-hub` («Actualizar mis datos») **ya no es una pantalla**: su hash redirige a Registrar › Saldos. La primera versión dejó la tarjeta ahí y era **invisible**; lo detectó la prueba de navegador. Va en Registrar › Saldos, bajo el pulso.
- **Reglas del motor, con prueba (12):** lo no estimable nunca lleva un euro inventado; el tiempo es la mediana medida con ≥ 3 usos o un supuesto marcado «sin medir»; dos tareas que resuelven lo mismo no suman dos veces (por familia, la mayor; importar el extracto absorbe el pulso solo si quita más); «hoy mismo» es 0 € posibles, no un hueco.
- **Por qué «en curso» (50 %):** **el orden lo decide el tiempo supuesto** (solo el pulso de saldos y la hoja de valoración tienen tiempo medido; importar el extracto, 2 min, y responder cobros, 10 s, son supuestos míos); solo **tres tareas tienen euro estimable** (la «cola» es casi una lista); faltan el presupuesto semanal, los saldos por cuenta y estimar cartera e índices; el éxito del plan («80 % del error atribuible a datos viejos con ≤ 5 min/semana») **no se puede medir**.
- **Estado del plan:** avance ponderado **49,9 %** (69,1 de 138,5 sesiones; Ola 3 al 30 %). 21 paquetes hechos. `canonical-*.js`: 100 (ARQ-3, con consumidor real en `renderRegistrar`). `app.js` 37.456 de 37.495 (+1; margen 39).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5693/5693** (+12), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **65/65** (+1: seis fichas, cola por euros por minuto, tiempo medido o supuesto, lo no estimable aparte, plazo de cierre, sin guardar nada, sin confirm() ni desbordar), axe + perf-screens **60/60** (+2). Carga: mediana 3.775 ms (tope 5.000). `test:mobile-overflow` local: solo `label.faqs-search`, ya marcado en `main` con el Chromium local. Una prueba (R-2) fija la forma exacta de `case "registrar"` y obligó a mover la llamada dentro de `renderRegistrar()`.

## Cierre de sesión — 10 de octubre de 2026 (305, cuarto PR): WP-44 · calma, cobertura y exposición (tres lecturas; hoy casi no enseña nada)

- **Qué se hizo:** tarjeta «Calma, cobertura y exposición» en **Inversión › Cartera**, bajo la valoración (`calma-ui.js`, `calma.css`; motor puro `canonical-calm-coverage.js`; almacén `calm-coverage-inputs` con la tasa de retirada y los titulares, en la copia; diseño en `docs/WP44_DISENO.md`). **(1) Caída desde el máximo medida en mercado** (sin contar aportaciones ni ventas; ≥ 3 valoraciones de toda la cartera; en € y en meses de aportación; lo que dice la política firmada para el nivel 20 %/35 %; aportado frente a valor). **(2) Qué parte del gasto pagan los activos:** alquiler neto declarado + retirada sostenible de la cartera líquida (fondos, acciones, ETF), sobre el gasto medio de los próximos 12 meses; los dividendos **no** se suman aparte (doble cuenta). **(3) Depósitos por entidad** frente a 100.000 € por titular, con los titulares que teclea el hogar. No hay botones de vender ni comprar. `app.js` solo gana la clave del almacén (+1); el enganche va en `views/inversion.js`.
- **Reglas del motor, con prueba (12):** una aportación no es una subida y una venta no es una caída (se acumula la variación de valor menos las aportaciones netas fechadas); solo se usan fechas con la cartera completa; dato ausente no suma y se nombra (sin tasa, sin alquiler, sin titulares); una tasa > 15 % no se suma; motor puro.
- **Dónde se aparta del plan:** **no hay «cuánto tardaron en recuperarse caídas parecidas»** (no tengo una serie histórica verificada; inventarla sería falsear justo el dato que tranquiliza), ni fondos y seguros por entidad (las posiciones no guardan la entidad), ni evolución de la cobertura ni fecha de los hitos, ni cambio de la primera pantalla de Inversión.
- **Por qué «en curso» (50 %) y la salvedad que importa:** hoy hay **0 valoraciones** (sin 3 no hay caída), ninguna tasa de retirada declarada y unos 10.000 € de liquidez frente a un límite de 100.000 €: **casi no enseña nada**. Su valor depende de que haya cartera valorada y patrimonio que proteger; construirlo ahora es una apuesta sobre el futuro.
- **Estado del plan:** avance ponderado **48,6 %** (67,4 de 138,5 sesiones; Ola 3 al 28 %). 21 paquetes hechos. `canonical-*.js`: 99 (ARQ-3, con consumidor real en `renderInversionCartera`). `app.js` 37.455 de 37.495 (+1; margen 40).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5681/5681** (+12), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **64/64** (+1: sin serie, caída en mercado y no una aportación, cobertura con lo declarado, depósitos con titulares, validación, persistencia, sin tocar la cartera, sin confirm() ni desbordar), axe + perf-screens **58/58** (+2). Carga: mediana 3.539 ms (tope 5.000). `test:mobile-overflow` local: solo `label.faqs-search`, ya marcado en `main` con el Chromium local; la tarjeta nueva no aparece.

## Cierre de sesión — 10 de octubre de 2026 (305, tercer PR): WP-43 · puente de previsión (congelado y cascada hechos; sin mercado ni partidas por barra)

- **Qué se hizo:** tarjeta «Puente de previsión: por qué cambió el fin de año» en **Plan › Previsión**, bajo el plan B (`puente-ui.js`, `puente.css`; motor puro `canonical-forecast-bridge.js`; almacén `forecast-bridge-snapshots` en la copia; diseño en `docs/WP43_DISENO.md`). **En cada cierre firmado se congela la previsión de liquidez a 31/12** (por mes: ingresos, gasto recurrente, extraordinarios y deuda) junto con el **real del mes cerrado**. Con dos cierres del mismo año, una **cascada de cinco barras** (ingresos, gasto recurrente, extraordinarios, deuda y financiaciones, otros y supuestos), una frase («Desde septiembre, el fin de 2026 empeora en X €: 77 % por extraordinarios…»), tabla equivalente y «comparar con otro cierre». Reutiliza las barras de A-4 (`analisisCascadaHtml`). No modifica la previsión (una prueba comprueba su huella). `app.js` gana la clave del almacén y dos llamadas (+3).
- **Reglas del motor, con prueba (14):** la cascada **cuadra siempre** con la diferencia total y lo no atribuible va a «Otros y supuestos», visible; sin el real del mes cerrado esa parte entera va a «Otros» con aviso; dos fines de año distintos no se comparan; entre cierres no consecutivos se avisa; la frase nombra las causas ≥ 15 % y agrupa el resto; el color de la barra sigue su efecto, no el tipo de partida; **no hay barra de «mercado»** (la previsión de liquidez no proyecta la cartera).
- **Defectos hallados al verla en pantalla, corregidos:** «empeora en -1300 €» (doble negativo); barras en verde para un ingreso que baja; **el verde `is-positivo` de A-4 da 3,49 : 1 en claro** (axe): en esta tarjeta las cifras van en tinta. **Ese fallo previo de Análisis sigue ahí** (ninguna prueba axe recorre valores positivos de A-4).
- **Por qué «en curso» (50 %):** faltan la barra de mercado (WP-46), el toque en una barra → partidas y el aviso en Cierre/Hoy; y **no se ha visto con un cierre real**: el primer puente es el de diciembre (cierres de octubre y noviembre), y solo si se firman desde la app con sesión (sin cierre no hay foto y no avisa).
- **Estado del plan:** avance ponderado **47,4 %** (65,6 de 138,5 sesiones; Ola 3 al 26 %). 21 paquetes hechos. `canonical-*.js`: 98 (ARQ-3, con consumidor real en `renderPlanPrevision`). `app.js` 37.454 de 37.495 (+3; margen 41).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5669/5669** (+14), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **63/63** (+1: vacío, congela la previsión real y coincide con diciembre, falta un segundo cierre, cascada, comparar con otro cierre, tabla, huella de la previsión intacta, en escritorio y móvil sin `confirm()` ni desbordar), axe + perf-screens **56/56** (+2: la tarjeta en todos sus estados, claro y oscuro). Carga: mediana 3.245 ms (tope 5.000). `test:mobile-overflow` local: solo `label.faqs-search` de `#faqs-ayuda`, que ya marcaba en `main` con el Chromium local; la tarjeta nueva no aparece.

## Cierre de sesión — 10 de octubre de 2026 (305, segundo PR): WP-42 · escalera del próximo euro (cuatro peldaños, sin fondos traspasables ni liquidez ociosa)

- **Qué se hizo:** tarjeta «¿Dónde va el próximo euro?» al principio de **Deuda › Comparar** (`escalera-ui.js`, `escalera.css`; motor puro `canonical-next-euro.js`; almacén `next-euro-inputs` en la copia; diseño en `docs/WP42_DISENO.md`). Reparte un importe en el orden del plan: **colchón** hasta su suelo → **deuda con coste alto** (la más cara primero, tras la deducción fiscal) → **plan de pensiones** (solo si el tipo marginal lo justifica y hasta el límite) → **lo que sobra**, por **aportaciones sin vender** hacia lo que está por debajo del objetivo. Cada peldaño con su porqué y su liquidez; **tres beneficios por separado y sin sumar** (intereses que dejas de pagar, ahorro fiscal de una vez, rentabilidad esperada). Nunca mueve dinero (A11-4). `app.js` gana la clave del almacén y una llamada (+2).
- **Reglas del motor, con prueba (18):** dato ausente no es cero (sin liquidez o suelo, el colchón dice «sin datos» y el reparto es parcial; **una deuda sin TAE se aparta y se nombra, no se da por gratis**; un 0 % declarado sí es un coste conocido); sin rentabilidad esperada, lo que sobra queda «sin reparto», nunca un 50/50; invertir solo gana a amortizar con 2 puntos más netos; el orden del plan no se reordena en silencio (se avisa si la pensión ahorra más que lo que cuesta la deuda); el reparto suma el importe sin perder céntimos; motor puro, sin reloj.
- **Hallazgo al probar con los datos reales de la app (no con los de la prueba):** los contratos (también los de la demo) **no traen TAE** y la mayoría de la deuda está suspendida o reunificada. La primera versión decía «no hay deudas con interés» con unos 12.000 € de deuda en Contratos. Ahora se pasan todas las deudas con saldo: TAE declarada tras deducción, o la **implícita en la cuota y los plazos** (marcada como estimación) si el contrato está al corriente, o «sin interés declarado». También salió que `Number(null)` es 0: un saldo ausente se leía como saldo cero; corregido y cubierto por e2e.
- **Por qué «en curso» (50 %) y no «hecho», y la salvedad:** faltan los **fondos traspasables** y el comparador de **liquidez ociosa** (NIN-08), cruzar con la política firmada (WP-39) y el plan B (WP-38), y el aviso en Cierre/Hoy; nada se ha probado con datos reales del hogar. **El 50 % es la regla del plan, pero sobrevalora lo hecho:** para un paquete de 7 sesiones he invertido una; contado a prorrata el avance sería algo menor que el publicado.
- **Decisiones mías, sin calibrar con el hogar:** 2 puntos de prima por riesgo, 6 % como «coste alto» sin rentabilidad con la que comparar, 30 % de tipo marginal mínimo para la pensión. El tipo marginal sale de la **retención** declarada (no es el tipo marginal real); el límite de aportación (1.500 €) sale de una tabla de una sola fila (2022) y no cuenta el margen de empresa; no se descuenta la comisión de amortización anticipada.
- **Estado del plan:** avance ponderado **46,5 %** (64,4 de 138,5 sesiones; Ola 3 al 24 %). 21 paquetes hechos. `canonical-*.js`: 97 (ARQ-3, con consumidor real en el case «deuda-comparar»). `app.js` 37.451 de 37.495 (+2; margen 44).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5655/5655** (+18), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **62/62** (+1: vacío, validación, orden de peldaños con su porqué, los tres beneficios, persistencia, sin veredicto sin rentabilidad, reparto parcial sin datos, en escritorio y móvil sin `confirm()` ni desbordar), axe + perf-screens **54/54** (+2: la tarjeta en todos sus estados, claro y oscuro). Carga: mediana 3.369 ms (tope 5.000). `test:mobile-overflow` local: la tarjeta tenía una casilla que heredaba el ancho completo de los campos y se salía a 360 px (detectada y corregida con una prueba); lo único que marca ahora es `label.faqs-search` de `#faqs-ayuda`, que ya marcaba en `main` con el Chromium local y que el CI no marca. Chromium lanzado con `PLAYWRIGHT_CHROMIUM_PATH` por el cambio de versión del entorno.

## Cierre de sesión — 10 de octubre de 2026 (305): WP-41 · deuda en la sombra y TAE real (sin probar con un extracto real)

- **Qué se hizo:** tarjeta «Deuda en la sombra y TAE real» en **Deuda › Contratos**, bajo la conciliación con la CIRBE (`sombra-ui.js`, `sombra.css`; motor puro `canonical-shadow-debt.js`; almacén `shadow-debt-answers` en la copia; diseño en `docs/WP41_DISENO.md`). (1) **Detector** sobre los movimientos importados: cuotas que se comportan como deuda («cuota 3 de 24», «financiación», «a plazos», Klarna/Sequra…), con la evidencia literal, fin solo si el propio extracto lo dice, «Añadir a Contratos» (solo rellena el alta) y «No es deuda» con «Deshacer». (2) **Calculadora de TAE efectiva** (TIR mensual con comisión, seguro y pago final) y «¿contado o financiado?» con la liquidez y el suelo del colchón de la app. Nunca da de alta ni paga (A11-4). `app.js` gana la clave del almacén y una llamada (+2).
- **Reglas del motor, con prueba:** un recurrente sin contador ni palabra de financiación no se marca (sería una suscripción); «cuota» a secas no basta; plazo fijo, depósito, plan de pensiones, hipoteca y préstamo nunca se proponen; tiene que ser mensual (24-38 días); no se repite lo que ya está en Contratos; el capital propuesto es lo que queda por pagar **sin intereses**; extracto de más de 45 días → «no puedo mirar lo reciente», no «no hay nada»; sin precio al contado no hay TAE (dato ausente no es cero).
- **Por qué «en curso» (50 %) y no «hecho»:** el detector solo se ha probado con extractos sintéticos escritos por mí. Los conceptos reales de los bancos del hogar pueden no llevar ninguna de las palabras o contadores que busca (un «FRACC. 3/12» o un «TERM IPHONE» no salen). **No se ha ejecutado sobre un extracto real y la métrica («avisos que sobran») no se puede leer** hasta contestar ≥ 10 avisos. Aviso en Hoy/Cierre: tras H-02.
- **Hallazgo corregido en el camino:** el error de la calculadora usaba el rojo de `is-danger` y daba **3,88 : 1** en oscuro (axe). Ahora lleva tinta + barra lateral roja, como el resto de notas de la tarjeta.
- **Estado del plan:** avance ponderado **43,9 %** (60,9 de 138,5 sesiones; Ola 3 al 20 %). 21 paquetes hechos. `canonical-*.js`: 96 (ARQ-3, con consumidor real en el case «deuda-contratos»). `app.js` 37.449 de 37.495 (+2; margen 46).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5637/5637** (+15), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **61/61** (+1: propuesta con evidencia, añadir a Contratos sin crear nada, descartar y deshacer, calculadora con precio ausente y con oferta «0 %» con comisión, en escritorio y móvil sin `confirm()` ni desbordar), axe + perf-screens **52/52** (+2: la tarjeta en todos sus estados, claro y oscuro). Carga: 3.585, 3.351 y 2.919 ms (tope 5.000; mediana 3.351). El navegador de este entorno cambió de versión de Chromium: las pruebas se lanzaron con `PLAYWRIGHT_CHROMIUM_PATH` apuntando al instalado.
- **`test:mobile-overflow` en local:** sin cambios respecto a `main`: marca `label.faqs-search` de `#faqs-ayuda` a 360 px, con y sin este PR (con el Chromium local, que no es el del CI, que no lo marca); la tarjeta nueva no aparece en el informe. Si el CI lo marcara, es un fallo previo de esa pantalla, no de WP-41.

## Cierre de sesión — 9 de octubre de 2026 (304, sexto PR): WP-40 · conciliación con la CIRBE (sin recordatorio en el calendario)

- **Qué se hizo:** tarjeta «Conciliación con la CIRBE» en **Deuda › Contratos**, bajo la tabla de contratos (`cirbe-ui.js`, `cirbe.css`; motor puro `canonical-cirbe.js`; almacén `cirbe-report` en la copia; diseño en `docs/WP40_DISENO.md`). El hogar **teclea una fila por operación** del informe (fecha del informe, de quién es, entidad, tipo, titularidad, importe dispuesto y vencido) y la app dice, fila a fila, **cuadra / difiere (de cuánto y en qué sentido) / falta en la app**, qué contratos **no salen en el informe**, avales aparte, «vencido» destacado, la edad del informe (al día, «toca pedirlo» a 30 días del año, «más de un año») y «Añadir a Contratos», que **solo rellena el formulario de alta**. No se conecta a la CIRBE y **no escribe en los contratos** (una prueba lo impide). `app.js` gana la clave del almacén y una llamada (+2).
- **Reglas del motor, con prueba:** sin informe o sin fecha no hay conciliación (no dice «todo cuadra»); la misma operación en el informe de las dos personas (cotitulares) cuenta una vez, pero dos titulares individuales no se fusionan; nombres de entidad normalizados («Caixabank, S.A.» = «CaixaBank», «Santander» ⊂ «Santander Consumer Finance»); dos contratos de una entidad se reparten por cercanía de importe; el tipo igual manda y el distinto casa por entidad pero avisa; un contrato liquidado o **reunificado** no se espera en el informe; los avales no se casan con contratos (la app solo guarda una cuota mensual de avales). Se usa `canonicalDebtContractRows()` (incluye el plan reunificado).
- **Por qué «en curso» (50 %) y no «hecho»:** **falta el recordatorio anual en el calendario del móvil** que pide el plan; hoy es un aviso dentro de la tarjeta. Meter un tipo de evento nuevo toca `canonical-reminders.js` (lista de tipos, ajustes, pruebas que fijan las cuentas) y la pantalla de WP-32; es un paquete pequeño y separable, y no lo he mezclado con éste.
- **Supuestos sin verificar, a mirar con el primer informe real:** que cada cotitular ve el **importe total** de la operación (si ve su parte, las conjuntas saldrán «difiere» a la mitad) y que el campo comparable es el «dispuesto»; el umbral de 1.000 € por debajo del cual no se informa es lo que recuerdo; la tolerancia (el mayor de 50 € o el 3 %) es decisión mía; el casado por entidad es laxo a propósito (los dos nombres están en pantalla). No se lee el PDF ni texto pegado: sin muestra real sería inventar un lector. **Ningún informe real está cargado**: la métrica («errores de registro encontrados») no se puede leer.
- **Estado del plan:** avance ponderado **42,7 %** (59,1 de 138,5 sesiones; Ola 3 al 18 %). 21 paquetes hechos. `canonical-*.js`: 95 (ARQ-3, con consumidor real en el case «deuda-contratos» de `renderActiveSection`). `app.js` 37.447 de 37.495 (+2; margen 48).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5622/5622**, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **60/60** (+2: vacío, validación, cuadra/difiere/falta/aval/vencido, «Añadir a Contratos» sin crear nada, persistencia, quitar y borrar con deshacer en escritorio y móvil sin `confirm()` ni desbordar; y la edad del informe), axe + perf-screens **50/50** (+2: la tarjeta en todos sus estados, claro y oscuro). Carga: 2.495, 2.481 y 2.542 ms (tope 5.000). Un primer pase de e2e falló solo porque la lista de filas anotadas estaba dentro del formulario plegado; se sacó fuera.
- **El CI cazó un fallo que `npm run verify` no cubre:** el paso `test:mobile-overflow` (que corre en el CI y no en `verify`) marcó a 768 px un `<select>` de «Titularidad» que ensanchaba su columna de la rejilla del formulario hasta 771 px. Arreglado con `min-width: 0` en las etiquetas y selectores y `minmax(min(170px, 100%), 1fr)`, con una prueba que lo fija. **A partir de ahora, antes de subir una tarjeta nueva, se pasa también `npm run build:site && npm run test:mobile-overflow`.** (En local, ese paso también marca `label.faqs-search` de `#faqs-ayuda` a 360 px; no es de este PR, el CI no lo marca y no se ha tocado.)

## Cierre de sesión — 9 de octubre de 2026 (304, quinto PR): contraste del hover de los botones primarios en oscuro

- **Qué se hizo:** corrección del hallazgo anotado en WP-38. `.e19-btn-primary:hover` usaba `--e19-accent-hover` (#748296 en oscuro) como fondo, **más claro** que el de reposo (#65748b), y con texto blanco daba **3,91 : 1** (mínimo AA 4,5 : 1). Afectaba a **todos** los botones primarios de la app en modo oscuro con el puntero encima. Ahora hay un token propio, `--e19-accent-hover-bg` (claro: #1b2c48, el mismo de siempre; oscuro: #54657e, **5,93 : 1**), y en oscuro el hover **oscurece**, como en claro. `--e19-accent-hover` no se toca (lo fija `t2-acento-navy` en claro y lo usan dos reglas de texto).
- **Prueba, y que falla sin el arreglo:** `tests/a11y-hover-boton-primario.test.cjs` (contraste calculado de los tres bloques de tokens, que en oscuro el hover oscurece y se distingue del reposo, y que la regla usa el token) y una prueba axe con el puntero **encima**, en claro y oscuro (`opt4-axe-accessibility`). Reproducido primero: con la regla antigua axe da `color-contrast 3.9`; con la nueva, pasa.
- **Versión del CSS:** `design-tokens.css?v=20261009hover1` (antes `20261004wp11a1`); se actualizaron las nueve pruebas que fijaban la cadena de versión.
- **Pendiente que no se toca aquí:** `--e19-accent-hover` como color de **texto** en oscuro (#748296 sobre la superficie #1a2226) da 4,13 : 1 en `.e19-forecast .chart-chip` y en el enlace de hover de Registrar/Plan/Cuadro de mandos; ninguna prueba axe lo recorre hoy. Es del mismo origen y conviene medirlo con el puntero encima antes de cambiarlo.
- **Estado del plan:** sin cambios (42,1 %; no es un paquete del plan). `app.js` no se toca.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5607/5607** (+6), lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. axe + perf-screens **48/48** (+2: el hover del botón primario, en claro y oscuro). Carga: 2.350, 2.287 y 2.424 ms (tope 5.000).

## Cierre de sesión — 9 de octubre de 2026 (304, cuarto PR): WP-39 · política de inversión del hogar (documento, firma y comparación; sin aviso al operar)

- **Qué se hizo:** tarjeta «Política de inversión del hogar» al principio de **Inversión › Rebalanceo** (`politica-ui.js`, `politica.css`; motor puro `canonical-investment-policy.js`; almacén `investment-policy` en la copia; diseño en `docs/WP39_DISENO.md`). Seis preguntas en una pantalla (para qué y para cuándo · reparto y banda · aportación · qué no se compra · qué hacer si cae un 20 % y un 35 % · revisión y firma), con el reparto objetivo y el horizonte ya prerrellenados desde lo declarado; reglas numeradas; firma de dos personas distintas con huella; aviso de revisión a 30 días; **la cartera de hoy frente a la política** (tipos fuera de banda, cripto, préstamo declarado) y **«¿esta operación cumple la política?»**. Nunca opera ni escribe en la cartera o el reparto objetivo (una prueba lo impide). `views/inversion.js` solo gana la llamada; `app.js` solo la clave del almacén (+1).
- **Lo que no se cumple del plan, a la vista:** el plan pide que la app **avise al contradecirla una operación** y que haya **«cero operaciones contrarias sin nota de motivo»**. Hoy la comprobación es **voluntaria** (un botón): al registrar una compra o venta no sale ningún aviso ni se guarda un motivo. Engancharlo a los formularios cambia un flujo que funciona; es el segundo PR natural. **El criterio de éxito no se mide hoy.**
- **Por qué «en curso» (50 %) y no «hecho»:** falta justo lo que convierte el documento en regla vigilada: el aviso al operar y la nota de motivo; «no vender por caídas» pide teclear la caída (la calculará WP-44 con las valoraciones); no se prerrellenan convicción (I12) ni desapalancamiento (LEV11), solo el reparto, el horizonte y la banda.
- **Incoherencia declarada:** la banda de la política **no gobierna** el umbral de 10 puntos de la herramienta de rebalanceo (IV6). Si el hogar pone 5, la tarjeta de la política dirá «fuera de banda» y la de abajo no; la pantalla lo dice. Unificarlo cambia una herramienta existente y queda para un PR con decisión del hogar.
- **Riesgos declarados:** «sin apalancamiento» solo ve el préstamo con la cartera como garantía (una hipoteca o un préstamo personal usados para invertir son invisibles); el horizonte sale del objetivo declarado más lejano, que puede no ser de inversión; la firma son dos nombres tecleados; una política firmada no es una política seguida (no comprueba la aportación real ni avisa sola); el defecto «hablarlo antes de tocar nada» en las caídas es una opinión mía, la menos dañina si se salta la pregunta.
- **Estado del plan:** avance ponderado **42,1 %** (58,4 de 138,5 sesiones; Ola 3 al 17 %). 21 paquetes hechos. `canonical-*.js`: 94 (ARQ-3, con consumidor real en `renderInversionRebalanceo`). `app.js` 37.445 de 37.495 (+1; margen 50).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5601/5601**, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **58/58** (+2: seis preguntas prerrellenas, validaciones, firma, comprobación de operaciones, borrador, borrar y deshacer en escritorio y móvil sin `confirm()` ni desbordar; y cartera fuera de la política con revisión vencida sin tocar la cartera), axe + perf-screens **46/46** (+2: la tarjeta en todos sus estados, claro y oscuro). Carga: 2.670, 2.895 y 2.630 ms (tope 5.000). El hover de los botones primarios en oscuro (3,9:1, ya anotado en WP-38) se sigue midiendo sin el puntero encima.

## Cierre de sesión — 9 de octubre de 2026 (304, tercer PR): WP-38 · plan B acordado en frío (plan completo, sin aviso proactivo)

- **Qué se hizo:** tarjeta «Plan B del hogar» en **Plan › Previsión** (`contingencia-ui.js`, `contingencia.css`; motor puro `canonical-contingency-plan.js`; almacén `contingency-plan` en la copia; diseño en `docs/WP38_DISENO.md`). Asistente de tres pasos (disparador por colchón o cifra con N meses seguidos y horizonte · hasta seis acciones en orden con subir/bajar/quitar y «Deshacer» · firma de dos personas distintas con fecha y huella), vigilancia del disparador («salta», «en vigilancia», «no salta», «incompleto», «sin datos»), efecto de cada paso sumado mes a mes con el paso que ya lo resuelve, y la palanca NPV-09 «¿cuánto aguanta el colchón?» (0-50 % de recorte del gasto variable, sin ingresos). Nunca ejecuta (A11-4). `app.js` solo gana la clave del almacén y una llamada (+2).
- **Hallazgo que cambió el diseño: pausar el ahorro no sube la liquidez total.** El motor suma el ahorro dentro de `totalLiquidity` (la misma cifra que la fila «Colchón»), así que pausarlo solo pasa dinero de la cuenta de ahorro a la corriente. La primera versión lo contaba como dinero liberado y daba por resuelto un plan que no lo estaba; ahora aporta 0 salvo que el hogar marque que ese ahorro sale de la liquidez (fondo o inversión). Hay una prueba que lo fija.
- **Decisiones que se apartan del plan:** (1) **no está en la bandeja de Hoy** (congelado hasta leer H-02); (2) **efecto lineal, no con E13** (E13 solo resta o suma importes enteros; es una estimación y no capta efectos de segundo orden como el tope automático del ahorro); (3) **se evalúa al pintar Plan › Previsión**, no en cada recálculo ni en segundo plano.
- **Por qué «en curso» (50 %) y no «hecho»:** un plan B vale por el aviso a tiempo, y hoy el aviso solo existe si alguien abre esa pestaña. Las vías (aviso en Cierre, bandeja de Hoy tras H-02, recordatorio) están sin hacer. El criterio de éxito («si se dispara, se aplica en < 48 h») no se puede medir sin un plan firmado y un mes malo real.
- **Riesgos declarados:** la firma son dos nombres tecleados en un mismo dispositivo (constancia, no prueba); el umbral «colchón de la app» puede ser solo un mes de gasto si no hay reserva operativa; la palanca usa las salidas medias del plan y supone cero ingresos; con 2 meses seguidos y 6 de horizonte no se ve un bache que empiece dentro de 7.
- **Hallazgo aparte, sin tocar:** el hover de `.e19-btn-primary` en modo oscuro mide 3,9 : 1 (`--e19-accent-hover: #748296`); es del sistema de diseño y `design-tokens.css` lleva versiones fijadas por pruebas. La prueba de este paquete mide sin el puntero encima.
- **Estado del plan:** avance ponderado **41,2 %** (57,1 de 138,5 sesiones; Ola 3 al 15 %). 21 paquetes hechos. `canonical-*.js`: 93 (ARQ-3, con consumidor real en `renderPlanPrevision`). `app.js` 37.444 de 37.495 (+2; margen 51).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5591/5591**, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **56/56** (+2: asistente completo con firma, disparo, persistencia, borrar y deshacer en escritorio y móvil sin `confirm()` ni desbordar; y plan que no salta), axe + perf-screens **44/44** (+2: la tarjeta en todos sus estados, claro y oscuro). Carga: 3.441, 2.870 y 2.911 ms (tope 5.000). Un primer pase de e2e falló una vez por «elemento no estable» mientras se editaba; se corrigió que la pantalla no se repinte sola mientras se edita el asistente y no se ha repetido.

## Cierre de sesión — 9 de octubre de 2026 (304, segundo PR): WP-37 · estados completos y «deshacer» (catálogo y primeras aplicaciones)

- **Qué se hizo:** catálogo vivo en `design-system.html#estados` (seis estados —vacío accionable, cargando con esqueleto, error con causa y salida, sin conexión, dato obsoleto, éxito con «Deshacer»— y la regla «¿deshacer o confirmar?»), `estados.css` y `estados-ui.js` (`estadoHtml` y `renderEstadoVista`). Ningún estado se distingue solo por el color (título en texto, borde de estilo propio, `role` y `aria-busy` según el caso; sin animación con `prefers-reduced-motion`). `docs/WP37_DISENO.md`.
- **Aplicado donde se tocó (no «toda la app»):** (1) **vistas que se descargan bajo demanda** (`renderActiveSection`, +1 línea neta en `app.js`): esqueleto mientras bajan; si fallan, causa + «el resto de la app sigue funcionando» + «Reintentar»; «Sin conexión» aparte; el estado se antepone sin borrar el contenido (antes, una frase sin botón que lo sustituía). (2) **Quitar un contrato de deuda, una hucha o una aportación**: sin `confirm()`; al momento con «Deshacer» (devuelve la hucha en su sitio sin pisar lo tocado entre tanto). (3) **Quitar una nómina (WP-31) o un dato de índice (WP-13)**, que borraban sin aviso, ahora con «Deshacer». (4) Vacío accionable en nóminas («Apuntar la primera») y dato obsoleto en anomalías («Importar el extracto»).
- **Una prueba impide volver a colar un `confirm()` nativo**: solo queda el de consolidar con la reserva bajo el mínimo (decisión de UX1, que el catálogo marca como pendiente de pasar a diálogo propio con la consecuencia en el botón).
- **Riesgo declarado:** «Deshacer» a 10 s no es una confirmación; quien quita un contrato de deuda y no mira el aviso lo pierde a los 10 s. Si el hogar prefiere confirmar en contratos, es volver a un diálogo en ese caso.
- **Por qué «en curso» (50 %) y no «hecho»:** el plan lo define como catálogo + aplicación pantalla a pantalla cuando cada paquete la toque; lo segundo no termina de golpe. Contarlo al 50 % es generoso: hecho el catálogo y cinco aplicaciones, quedan las demás pantallas.
- **Estado del plan:** avance ponderado **39,8 %** (55,1 de 138,5 sesiones; Ola 3 al 13 %). 21 paquetes hechos. `canonical-*.js`: 92 (sin cambios; WP-37 no añade motor). `app.js` 37.442 de 37.495 (+1).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5577/5577**, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke. Además: e2e **54/54** (+4: vista que tarda/falla/sin conexión/reintento, contrato, hucha y aportación, vacío de nóminas), axe **39/39** (+2: el catálogo en claro y oscuro), perf-screens **3/3**. Carga: 2.829, 2.403 y 2.475 ms (tope 5.000).
- **Se actualizaron tres pruebas antiguas** (`d1-d2-deuda-tabs-contratos`): comprobaban el `confirm()` al quitar un contrato; ahora comprueban que no lo hay, que avisa con «Deshacer» y que deshacer devuelve las tres colecciones.

## Cierre de sesión — 9 de octubre de 2026 (304): WP-36 · anomalías del extracto (primera entrega, fuera de la bandeja de Hoy)

- **Qué se hizo:** detector puro `canonical-statement-anomalies.js` y tarjeta «Cosas raras en tus movimientos» al principio de **Movimientos** (`anomalias-ui.js`, `anomalias.css`; diseño en `docs/WP36_DISENO.md`). Cinco avisos con evidencia, de más a menos graves (máximo seis, y dice cuántos quedan): **recibo devuelto** (con el cargo que devuelve), **posible duplicado**, **comisión** nueva o que sube un 25 %, **cobro mensual sin partida en el plan** e **importe alto** (por encima del P95 de su partida con holgura). Tres respuestas por aviso («es algo real», «es normal», «es normal siempre») con **Deshacer**; de ellas sale la tasa de falsos positivos (con < 10 respuestas dice «todavía no se puede medir»). **Nunca actúa**: comprobado en navegador que el extracto queda igual. Sin extracto de los últimos 45 días dice «No puedo mirar lo reciente» en vez de callar. `app.js` +2 líneas (hook en `case "movements"` y el almacén `statement-anomaly-answers` en la copia).
- **Decisión que se aparta del plan:** el plan decía «a la bandeja»; **no se mete en la bandeja de Hoy** porque Hoy está congelado hasta leer H-02 (hoy, 9/10, el hogar mide la línea base) y avisos nuevos cambiarían lo que Hoy muestra. Llevarlo allí es un adaptador de ≈ 15 líneas cuando se levante la regla. Por eso WP-36 queda **«en curso» (50 %)**, no «hecho».
- **Falsos positivos < 20 %: sin medir, y la cifra sintética flatea.** Con el hogar ficticio de WP-33: se encuentra ≥ 90 % de las anomalías inyectadas y en un hogar limpio salen 4 avisos en 200 hogares (0,02 por hogar y ventana, todos «importe alto»; un primer umbral daba 9 y se apretó). Pero la proporción de falsos depende de cuántas anomalías reales haya: con una cada diez ventanas, esos 0,02 serían ≈ 17 %; con una cada veinte, ≈ 29 %. El número que cuenta sale de las respuestas del hogar.
- **Pendiente:** adaptador a la bandeja (tras H-02), medir con ≥ 10 respuestas, afinar con un extracto real editado. Solo vale si el hogar importa extractos con regularidad.
- **Estado del plan:** avance ponderado **38,9 %** (53,9 de 138,5 sesiones; Ola 3 al 12 %). 21 paquetes hechos. `canonical-*.js`: 92 (ARQ-3). `app.js` 37.441 de 37.495 (+2).
- **Validación:** `npm run verify` en verde, salida 0: `npm test` **5567/5567**, lint, typecheck, accesibilidad, rendimiento, build, privacidad y smoke (una primera pasada falló solo por un `addDays` sin usar en la prueba nueva, ya quitado). Además: e2e **50/50** (+1), axe **37/37** (+2), perf-screens **3/3**. **Carga:** tres medidas dieron 5.112, 4.664 y 4.388 ms (tope 5.000) frente a 2.204 y 2.714 de las dos entregas anteriores; comparadas en el mismo momento y alternando, la rama y `main` dieron **3.712-3.885 frente a 3.754-4.073 ms**: el contenedor es ruidoso (3,7-5,1 s), no hay regresión de WP-36, pero el margen del tope es estrecho y conviene vigilarlo.
