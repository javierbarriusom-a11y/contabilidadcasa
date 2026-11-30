# Propuesta · nuevas funciones N35-N44 y el backlog que se conserva (30/11/2026, tarde)

> **Estado:** propuesta, a la espera de **D-N68**. No toca código. Sigue a N25-N34 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30.md`), de la que **hechas** están N26, N27, N28, N32 y N34;
> **pendientes** N25, N29, N30, N31 y N33 (no cuentan entre las diez nuevas; siguen en §3). Reglas vigentes: diez por sesión (D-N61 b); de cada diez, **al menos tres cierran, pliegan o
> retiran algo** (D-N62 c): aquí son **cinco** (N38, N40, N41, N42, N43). D-N53 (sin superficie nueva hasta el 14/1): **ninguna de las diez añade un titular a `superficie.json`**.
> Antes de escribir cada ficha se buscó **el comportamiento** en el código (no el nombre del módulo) y, donde se podía, **en pantalla** con Playwright; cada ficha lleva su «Comprobado antes».

## 0. Análisis crítico: lo que mido antes de proponer nada

**Estado.** `main` en `d3a279b` (N32, #730), desplegado y con «Published availability» en verde sobre ese commit. **Nadie ha contestado nada desde el 29/11:** no hay informe de N26 pegado,
no hay respuesta a la pregunta (b) de D-N67, #724 y #702 siguen sin un solo comentario. No hay nada que actuar del lado del hogar, así que esta sesión es análisis.

**La crítica que va primero: el cuello de botella ya no es el desarrollo, es la atención del hogar.** En tres días: tres documentos de propuestas (28, 29 y 30/11), 16 ficheros `PROPUESTA_*`
en `docs/`, 34 ideas numeradas N1-N34, y la **única pieza que lo desbloquea todo es una acción de dos minutos** (abrir Hoy en cada iPhone y pegar el informe de N26). Si a esa acción
le siguen diez fichas más, la lista crece y la medida no llega. **Mi recomendación honesta: del lote de hoy, construir solo N37, N35, N36 y N44 (las cuatro que mejoran lo que ya existe sin
esperar nada) y dejar el resto en cola hasta que llegue el informe.** El resto está escrito para que no se pierda, no para que se haga a la vez.

**Lo que mido hoy (30/11/2026), con su límite:**

| Qué | Medida | Lectura y límite |
|---|---|---|
| El informe de N26 **ya incluye** `instalada`, `nube` y `copiaDias` | `informe-uso-motor.js` (claves `instalada`, `nube`, `copiaDias`) | **Pegar el informe de cada iPhone responde ya la pregunta (b) de D-N67** (¿instalada? ¿remoto activo?). No hacen falta dos respuestas: **una acción, no dos** |
| …pero **no incluye** los fallos de la app ni el tema | El medidor guarda `fallos` por fichero y mes (UND-26, `medidor-utilidad.js` l. 202-250); `CLAVES` del informe no los lleva. `tema` tampoco | La medida real de los iPhones se podrá leer **sin saber si algo falla** (N37) ni si alguien usa el tema clásico (N40) |
| Icono de instalación | `index.html`: **cero** `apple-touch-icon` y cero `apple-mobile-web-app-*`; `manifest.webmanifest`: **un solo icono, `icon.svg`**, sin PNG ni maskable | Hasta donde sé, iOS no usa SVG para el icono de la pantalla de inicio. **No lo he visto en un iPhone** (no hay uno aquí): es lo primero que hay que comprobar (N35) |
| Altura de pantallas a 390 px (Playwright, demo pública, **sin movimientos**) | Hoy **2.657 px** · Plan 2.606 · Cierre 2.793 · Deuda › Préstamo 2.620 · Análisis 3.367 · Ajustes 4.754 · **Plan › Partidas 5.312** · **Inversión › Cartera 8.747** | Partidas mide **el doble de Hoy** y Cartera **el triple**, con datos de demo; con los del hogar serán más. **La demo no es el hogar**: es el suelo, no la cifra |
| Texto visible en esas pantallas | Hoy 1.511 caracteres · Plan 1.737 · Cierre 2.717 · Préstamo 2.343 · Ajustes 4.810 · Cartera 9.353 · **Partidas 14.798** | Partidas tiene **5,4 veces** el texto de Cierre. Es la pantalla que CAT-10 señaló como «la más leída» |
| Letra pequeña | Hojas CSS: 82 declaraciones por debajo de 12 px (14 a 10 px, 58 a 11 px). **En pantalla** (v2, 390 px): Hoy **7 %** del texto a 11 px y nada por debajo; Cierre 2 %; Plan 3,5 %; Cartera 2,4 %; Ajustes 4,8 %; Préstamo 10,7 % (con 10 px); **Partidas 15,6 %** (2.202 caracteres a 11 px) | **El recuento de hojas exagera** (82 declaraciones no son el 82 % de la app) y lo corrijo con la medida en pantalla: el problema real está **concentrado en Partidas y Préstamo**. Movimientos en demo está vacío (35 % de 603 caracteres) y **no cuenta** |
| «Único backlog vivo» | `BACKLOG_INDICE.md` lo declara **cuatro veces** (5/11, 3/10, 2/10 y su tabla), cada una de un fichero distinto; `PROJECT_STATE.md` (cabecera) dice `BACKLOG_NOVIEMBRE_OLEADA_1.md`; `docs/rediseno/ESTADO.md` dice `BACKLOG_DEFINITIVO.md`; `ESTADO_VIVO.md` dice la propuesta del 30/11. **21** `BACKLOG*.md` en la raíz y 16 `PROPUESTA*` en `docs/` | `BACKLOG.md`, `BACKLOG_DEFINITIVO.md` y `BACKLOG_STATUS.md` no se tocan desde el 24/11 y **no mencionan ni una de N19-N34**. El backlog de verdad está copiado dentro de cada propuesta (§3) |
| #702 | Abierto desde el 28/11, borrador, 20 archivos, **base `81c6da55`, a 29 commits de `main`**, 0 comentarios, mergeable «unknown» | Lleva 2,5 días reservando el número 560 de `PROJECT_STATE` y bloqueando el pliegue de «+ Nueva partida» con DS-1 (backlog) |
| El lanzador «Buscar o abrir» | Existe (`e17LauncherDialog`; botón visible en `navegacion-v2.js`): tareas por palabra, «¿me lo puedo permitir?» con un importe, 6 métricas, captura rápida. Pero `findTasks` solo filtra **la lista fija `TASKS`** por etiqueta y palabras | El rótulo dice «Busca una tarea, **concepto** o sección»; un concepto («Mercadona») cae en **«No encuentro esa tarea»**. Es lo que arreglaría N44 |
| CI | 20 últimos PR con éxito: **18 a 23 min** (mediana 22). De los **30 últimos fusionados, 5 (17 %) solo tocan documentación** y corrieron las 8 comprobaciones | Plano. Ahorro posible pequeño (N42, la última) |
| Pruebas | `npm test` **7.226/7.226** tras `npm ci` (cifra de N32; se revalida al cerrar esta sesión) | Sin cambio |

**Lo que descarté tras medirlo (para que nadie lo vuelva a proponer):**
- *Una paleta de comandos / buscador global:* existe (el lanzador). Mi `grep` de «globalSearch» salió vacío y **era falso**: la misma trampa de «una sola muestra» de la sesión anterior. Lo que falta es lo de N44.
- *Ocultar cifras* (UND-17), *exportar a calendario* (`.ics` de recordatorios), *atajo del widget* (manifest), *aviso de nueva versión* (`ux-shell.js`), *safe-area* y *prefers-reduced-motion*: ya están.
- *Rendimiento:* serie del CI plana (1,8-3,2 s en visita repetida el 25-29/11). Sin propuesta.
- *Sucesión y continuidad:* `BACKLOG_SUCESION_Y_CONTINUIDAD.md` está **cerrado al 100 % (3/3)** desde septiembre.
- *Código sin uso:* solo **4 módulos** (331 líneas) sin referencias en la app, **todos con pruebas** (`a5-remote-services`, `a5-model-evaluation`, `supabase-session-verifier`, `canonical-scenario-invariants`). Es menos de lo que creía: lo meto como cola de N43, no como propuesta.

**Dos correcciones a mi propio método.** (1) Un recuento de CSS no es una pantalla: la primera lectura de «letra pequeña» (82 declaraciones) era 7 % del texto real en Hoy. (2) La demo no tiene movimientos:
**toda altura de arriba es un suelo**.

## 1. Las diez

Convención de siempre: **P1/P2/P3**, **S/M/L** (un PR cada una salvo que se diga), «titulares» = cambio en `superficie.json`.

### N35 · Instalar bien en el iPhone: icono y ficha de aplicación (P1 · S)

**Problema.** N25 y D-N67 (b) descansan en que la app esté **añadida a la pantalla de inicio**, y el repositorio no le da el material para que lo esté bien: un icono SVG y nada de `apple-*`.

**Qué es.** (1) Un `apple-touch-icon` de 180 px y los PNG de 192 y 512 px (uno `maskable`) generados **de `icon.svg` por un script del repositorio** (determinista, sin binarios a mano), declarados en el
manifest y en `index.html`. (2) `apple-mobile-web-app-title` = «Finanzas» y la meta de barra de estado acorde con los dos `theme-color` ya existentes. (3) Una prueba que **falla si el manifest no tiene un PNG ≥ 192 y
si `index.html` no enlaza el `apple-touch-icon`**, para que no se pierda.

**Comprobado antes.** `grep` de `apple-touch-icon`, `apple-mobile-web-app` y `mask-icon` en `index.html`: nada. `manifest.webmanifest`: un icono, `image/svg+xml`. Existe un `display: standalone` y un `shortcuts` (widget).
**No comprobado:** cómo se ve hoy en vuestro iPhone 17 / 15 Pro; es lo que el informe de N26 no puede decir (solo dice si está instalada).

**Pliega.** Nada. **Titulares:** 0.

**Crítica — y aquí está el riesgo real.** **Un icono nuevo solo se ve al añadir la app otra vez, y en iOS una app de la pantalla de inicio tiene, hasta donde sé, su propio almacenamiento, separado del de Safari.** Quitarla y volver a añadirla
**puede dejarla vacía** si no hay copia o sincronización. Por eso: (a) **no se le pide a nadie que reinstale** sin una copia descargada y comprobada (N36); (b) el beneficio es sobre todo para la **próxima** instalación (un móvil nuevo, el
iPhone de otra persona). Si el informe dice que las dos están instaladas y el icono ya sale bien, **N35 se archiva sin más**. Es barata; no es urgente.

**Pruebas y medida.** Prueba de manifest e `index.html`; el script de iconos con salida estable (hash). Se mide: nada que se pueda medir sin un iPhone; **se verifica a mano una vez** (captura del hogar).

**Ventana.** Cualquiera; mejor **antes** de que alguien reinstale por otro motivo.

### N36 · «Probar la copia»: un ensayo de restauración que no toca nada (P1 · S-M)

**Problema.** Una copia que nunca se ha restaurado no es una copia. Hoy `copiaAvisoEstado` dice **cuántos días** hace de la última (DEC-41) y `verifyCloudBackups` verifica las de la **nube**; para el fichero que
descargáis vosotros no hay forma de saber **qué recuperaría** sin restaurarlo de verdad.

**Qué es.** En Ajustes › Datos (dentro de lo que ya está plegado), **«Probar una copia»**: elegís el fichero y la app dice, **sin cambiar nada**: de qué fecha es, cuántos movimientos, meses, partidas y contratos lleva, hasta qué día llega el
último movimiento, y **qué diferencia hay con lo que tenéis ahora** («esta copia no tiene los 38 movimientos de las últimas 3 semanas»). Cierra con «Se puede restaurar» o con el motivo exacto («el fichero está cortado», «es de una versión
posterior»). Reutiliza el análisis que ya hace `snapshot-restore.js` **sin el último paso, que es escribir**.

**Comprobado antes.** `grep` de «probar la copia», «simulacro», «dry-run», «vista previa de la copia»: **solo** `verifyCloudBackups` (nube). Existen `snapshot-restore.js` (restauración transaccional) y `recovery-guide.js`. Mi `grep` no prueba que no haya
una vista previa dentro de la restauración: **el primer paso del PR es leerla y, si ya enseña esto, esta ficha se reduce a exponerlo sin el botón de restaurar.**

**Pliega.** Nada. **Titulares:** 0 (dentro del plegado de copia). Un plegado nuevo solo si hace falta, registrado en `superficie.json`.

**Crítica.** Si el hogar tiene la sincronización remota y las dos personas usan la app instalada, el valor baja (queda como seguro). **Es la mitad que falta de N25:** N25 hace que haya copia; N36 hace que se pueda confiar en ella. Y
solo vale si el hogar **descarga** copias: el informe dirá `copiaDias`.

**Pruebas y medida.** Unitaria con tres copias (buena, cortada, de versión posterior) y comprobación de que **no cambia ni una clave de `localStorage`**; e2e a 390 px `@safari`. Se mide cuántas veces se usa y si baja `copiaDias`.

**Ventana.** Antes del cierre de diciembre. Se hace **después** de que llegue el informe si `copiaDias` ya es bajo.

### N37 · El informe de N26 se completa: fallos, tema, techo de pantallas y «Compartir» (P1 · S)

**Problema.** El informe es **la única medida real** y hoy le faltan tres datos que ya existen en el dispositivo, y no se puede mandar sin copiar y pegar a mano.

**Qué es.** Añadir al informe, **solo como números y listas blancas** (la regla de N26): (1) **fallos de la app por fichero y mes** (lo que UND-26 ya guarda: nombre de fichero y cuenta, **ni la traza ni el mensaje**); (2) **`tema`**
(v2 o clásico; entrada de N40); (3) **altura y texto visible a 390 px de Partidas, Cartera y Ajustes**, como ya hace con Hoy y sus áreas (entrada de N38); (4) un botón **«Compartir»** con `navigator.share` (hoja del sistema) **solo si el
navegador lo ofrece**, junto al «Copiar»; sigue sin red de la app: lo envía el hogar por donde elija.

**Comprobado antes.** `CLAVES` de `informe-uso-motor.js`: `instalada`, `nube`, `copiaDias`, `ancho`, `alto`, `area`, `px`, `calidad`… pero ni `fallos` ni `tema`. `grep navigator.share` en el repositorio: **cero**. El medidor guarda `fallos` desde UND-26.

**Pliega.** Nada. **Titulares:** 0.

**Crítica.** Cuantos más campos, más superficie para filtrar algo: **la prueba de privacidad de N26 se amplía** (ningún texto del informe contiene un concepto, importe ni mensaje de error). Y un informe más largo es más fácil de pegar mal:
se mantiene la validación de «cortado o con caracteres de más». Si el hogar **ya pegó** el informe antiguo, N37 no lo invalida: los campos nuevos son opcionales.

**Pruebas y medida.** Unitarias (campos nuevos, privacidad, suma de dos informes con y sin ellos); e2e del botón con `navigator.share` simulado. Se mide el primer informe completo recibido.

**Ventana.** **La primera**: cada día que pasa sin ella, el primer informe llega sin esos campos.

### N38 · Techo de altura por pantalla y Partidas más corta (CAT-10 + N29 ampliada · P1 · M · PLIEGA)

**Problema.** Partidas mide 5.312 px y 14.798 caracteres con datos de demo: el doble de altura que Hoy y 5,4 veces el texto de Cierre, en la pantalla que CAT-10 llama «la más leída». Inversión › Cartera mide 8.747 px. **Hoy tiene
guardián de altura en el backlog (N29), las demás no**, y es donde crece sin que nadie lo vea.

**Qué es.** (1) **Trinquete de altura por pantalla** (como XGO-01 y ARQ-4): una e2e a 390 px sobre las ocho rutas medidas arriba **falla si una crece más de un margen** sobre su base, y la base solo puede bajar. **Esto no necesita el informe.**
(2) **Plan › Partidas:** tras el resumen y los avisos, **una línea por bloque** (nombre, real/plan, barra) y las partidas **tras «Ver partidas del bloque»**; el bloque con diferencias abre solo, diciendo por qué (el patrón de N6). Nada se borra.
(3) **Cartera:** solo **se mide qué ocupa** esos 8.747 px (no lo he abierto a fondo); el pliegue lo decide el informe.

**Comprobado antes.** Playwright a 390 px, demo, v2: alturas y caracteres de la tabla de §0. `docs/rediseno/ESTADO.md` ya recoge «Hoy por áreas» (21/11) como la forma de partir una pantalla larga. CAT-10 está en el backlog desde el 27/11 sin fecha.
**Falta:** la altura **con los datos del hogar** (la pide N37).

**Pliega.** Los desplegables cerrados **suben** (`plegados`, que se registra sin techo, DEC-40): se dice y se cuenta. **Titulares:** negativo (los de partida individual dejan de verse por defecto): el trinquete XGO-01 lo recoge.

**Crítica.** **Un techo de píxeles es un proxy** (N29 ya lo decía): puede empujar a meter lo mismo en menos espacio. Se complementa con «tiempo hasta la primera acción» (XGO-02). **Plegar la pantalla más leída es el cambio con más riesgo de la lista:**
quien abre Partidas para ver una partida concreta pasa de 0 a 1 toque. **Se hace tras ver cuántas veces se abre y qué se toca** (informe de N37) y con aviso en Novedades; si el hogar la usa para recorrer todo, el pliegue se **cancela** y solo queda el trinquete.

**Pruebas y medida.** e2e de altura por ruta con base en un fichero; XGO-01 (titulares); e2e de «Ver partidas del bloque» a 390 px `@safari` y axe. Se mide altura, toques para llegar a una partida y su tiempo.

**Ventana.** El trinquete (1): ya. El pliegue (2): **tras el informe** y la respuesta de D-N68 (g).

### N39 · Un suelo de letra donde se leen cifras (P2 · S)

**Problema.** 2.202 caracteres de Partidas y 165+85 de Préstamo se pintan a 11 y 10 px; son tablas de cifras, que es donde más duele. **No pretendo arreglar «la letra de la app»:** el problema medido en pantalla es **local**, no general (§0).

**Qué es.** (1) Subir a **12 px** lo que lleve una **cifra** en Partidas y Préstamo, y a **11 px** el mínimo del resto (los 10 px desaparecen). (2) Una e2e a 390 px que **falla si un texto visible baja de 11 px** en las ocho rutas, y una **base** del
% a 11 px por ruta que solo puede bajar.

**Comprobado antes.** Medida en pantalla (§0): letra mínima visible 10 px en Préstamo, Cartera y Ajustes (70-105 caracteres cada una); ninguna por debajo en Hoy. **No he medido Movimientos con datos reales** (la demo no tiene).
No resuelvo «Tamaño de texto» del iPhone: hasta donde sé, una app de la pantalla de inicio con tamaños en `px` **no** lo sigue (544 declaraciones en `px` frente a 101 en `rem`); convertirlo es un frente grande y **no lo propongo**.

**Pliega.** Nada. **Titulares:** 0. **Cuidado:** subir la letra **alarga** las tablas (empuja N38): se mide a la vez.

**Crítica.** Sin quien lo lea en un iPhone real, el umbral es una opinión: **12 px** es el criterio habitual para cifras, no una verdad. Si quien consulta (N15) no lo pide, es de las que pueden esperar.

**Pruebas y medida.** La e2e de letra mínima; axe. Se mide el % de texto por debajo de 12 px, por ruta.

**Ventana.** Con N38 (misma e2e, mismas ocho rutas).

### N40 · Medir y, si nadie lo usa, retirar el tema clásico (P2 · S para medir · M para retirar · PLIEGA)

**Problema.** Desde el 19/10 el tema v2 es el de por defecto y el clásico (`?tema=clasico`) es «la salida». **«Las dos versiones tienen que conservar las mismas funciones»** (CLAUDE.md): **cada pantalla, cada prueba y cada cambio de estilo se
hacen y se verifican dos veces** y, mientras tanto, nadie ha dicho si el clásico se usa.

**Qué es.** (1) **Ahora:** el informe de N37 lleva `tema`; en dos informes se sabe si algún iPhone está en el clásico. (2) **El 14/1** (junto a N17), si ninguno lo está: proponer retirar el clásico como **un PR aparte y consultado**
(ESTADO §8 ya lo dice), no antes.

**Comprobado antes.** 18 referencias a `esTemaV2` / `dataset.tema` / `tema-preferencia` en los `.js`; `tema-v2.css` tiene 7.800 líneas con **1.319** apariciones de `:root[data-tema="v2"]`; `styles.css`, 14.199. **No he medido cuánto del coste de las pruebas es el
clásico** (no sé cuántas e2e corren en los dos temas): es **lo primero que mide el PR**, y si es poco, no compensa retirarlo.

**Pliega.** Una versión entera de la app y su duplicado de pruebas (si la medida lo justifica). **Titulares:** 0.

**Crítica.** **El clásico es hoy el único plan B si una pantalla v2 falla**: retirarlo es quitar la red. No se hace con **un** informe ni con «nadie lo toca» en el primer cierre. Y tocar la salida sin que quien consulta lo sepa es un riesgo: se pregunta (D-N68 d).

**Pruebas y medida.** Unitaria de `tema` en el informe; el coste de las pruebas en los dos temas (tiempo de CI y nº de e2e duplicadas). Se mide: informes con `tema` clásico (esperado: 0).

**Ventana.** Medir ya (entra con N37); decidir el 14/1.

### N41 · Un solo backlog: `docs/BACKLOG_VIVO.md` (P2 · S · PLIEGA)

**Problema.** §0: **cuatro** «único backlog vivo» en `BACKLOG_INDICE.md`, más `PROJECT_STATE.md`, `ESTADO.md` y `ESTADO_VIVO.md` apuntando a cuatro sitios distintos; los tres declarados vigentes por el propio repositorio llevan 6 días sin tocarse y no
conocen N19-N34. **Cada propuesta copia el §3 de la anterior a mano**, que es como se pierde algo (esta sesión recorrí 320 líneas para reconstruirlo).

**Qué es.** Un fichero de **una tabla**: `id · qué es · estado (hecha / en cola / espera al hogar / descartada) · qué lo bloquea · fuente`. Cada propuesta **añade filas** y su §3 pasa a ser un enlace. Los demás `BACKLOG*.md` **no se mueven ni se tocan** (son
histórico): reciben una línea al principio, «histórico; el vivo es `docs/BACKLOG_VIVO.md`». Una **prueba** comprueba que **todo identificador `N\d+` citado en `ESTADO_VIVO.md` y en la propuesta vigente existe en la tabla** y que la tabla no pasa de 120 filas.

**Comprobado antes.** Recuentos de §0 (`grep` de «único backlog vivo»; `git log -1` de cada fichero; menciones de N19-N34). **Falta** decidir qué filas antiguas (E1-E20, WP, X..-nn) entran: **entran solo las abiertas**; el resto queda en su sitio.

**Pliega.** Cuatro «únicos» a uno; el §3 repetido de cada propuesta. **Titulares:** 0 (no es de la app).

**Crítica.** **Es la propuesta más aburrida y la que más tiempo de sesión ahorra, y también es otra pieza interna** (como N32): si el CEO prefiere ver pantallas, que se quede de última. **Toca `CLAUDE.md`, `PROJECT_STATE.md` (cabecera) y la skill `finanzas-casa-workflow`**,
así que **pide vuestro visto bueno** (D-N68 e). Y solo vale si se mantiene: la prueba de arriba es lo que la mantiene.

**Pruebas y medida.** La prueba de identificadores; tamaño de lectura de arranque. Se mide: tiempo de arranque de la sesión (la medida que N32 dejó sin hacer).

**Ventana.** Cuando se quiera; independiente.

### N42 · El CI según lo que cambia (P3 · S · PLIEGA) — **la última de la lista y candidata a descartarse**

**Problema.** Un PR de solo documentación (#730) corrió las ocho comprobaciones: 22 minutos, más 15-20 del despliegue sobre `main`. Con 10+ PR en un día, esa espera es lo que más se nota al publicar.

**Qué es.** Que un PR cuyos archivos son **solo** `docs/**`, `*.md` raíz o `.claude/**` salte las e2e, axe, Safari y Lighthouse y corra **`verify`** (las pruebas de documentos, como `n32-estado-vivo`, siguen).

**Comprobado antes.** Últimos 30 fusionados: **5 (17 %) solo documentación**; CI de 18 a 23 min. **El ahorro es de ~17 min en 1 de cada 6 PR.** Eso es poco.

**Pliega.** Cuatro trabajos del CI en los PR de documentación. **Titulares:** 0.

**Crítica.** Es una **regla de seguridad de la publicación** y la regla de la casa dice «nunca cambiar umbrales de CI ni relajar una prueba para dar verde»: esto **no relaja ninguna prueba de código**, pero **un filtro de rutas mal escrito deja pasar un cambio de la app sin e2e**. El
riesgo es de cola y el ahorro, pequeño: **mi voto es descartarla** salvo que el hogar cuente la espera como un problema. Una prueba protege la lista blanca (la lista de rutas que se saltan) y un PR mixto corre todo.

**Pruebas y medida.** Una prueba que lee el workflow y exige que **cualquier ruta fuera de la lista blanca dispare todo**. Se mide el tiempo del CI en PR de documentación.

**Ventana.** Ninguna; solo si D-N68 la pide.

### N43 · Cerrar lo abierto: #702 «aterriza o se cierra» y cuatro módulos sin uso (P1 · S · CIERRA)

**Problema.** #702 (DS-0 y DS-1, D-N56) lleva abierto desde el 28/11 con la base a 29 commits de `main`, sin un comentario y reservando el número 560 de `PROJECT_STATE`. Mientras tanto, «unificar `+ Nueva partida` con DS-1» (backlog) **no se puede hacer** y la
cola de `navegacion-v2.js` **choca** con lo que se publique. Un PR abierto que nadie mira **no es trabajo en curso**, es deuda.

**Qué es.** **Una decisión vuestra, con dos caminos:** (a) **rehacerlo sobre `main`** como un PR nuevo y más pequeño (solo los tokens de escala de DS-0 y la guardia de diseño de DS-1 que aún no existen) y **cerrar #702 con un comentario que lo enlace**;
(b) **cerrarlo sin rehacer** y mover DS-0/DS-1 al backlog como «sin fecha». **Yo no lo hago sin la respuesta:** es un PR de otra sesión, con su 560, y es lo que **pediste** en D-N56. Y, si se confirma: **retirar los cuatro módulos** que solo ven las pruebas
(331 líneas; `a5-*`, `supabase-session-verifier`, `canonical-scenario-invariants`) **si la lectura de cada uno lo confirma** (algunos pueden ser contrato para una E10 futura).

**Comprobado antes.** `gh api` de #702 (20 archivos, 2 commits, base `81c6da55`, a 29 commits de `main`, 0 comentarios); `grep` de referencias de los cuatro módulos (cada uno con 1-3 pruebas, 0 usos en la app y en `tools/`).

**Pliega.** Un PR abierto y ~331 líneas. **Titulares:** 0.

**Crítica.** **Reservar el 560 por un PR parado es un coste real para cada sesión** (todas las entradas de `PROJECT_STATE` van «sin número» desde el 28/11). Y retirar un módulo «porque nadie lo usa» es lo que `PROJECT_STATE` llama, con razón, **redirigir sin borrar** si hay informe de uso: aquí
el criterio es otro (código muerto, no pantalla), pero se **pregunta** antes.

**Pruebas y medida.** Las que ya tienen los módulos (se retiran con ellos); ARQ-3 (contador de motores) **baja**. Se mide: `main` sin PR con base de más de 14 días.

**Ventana.** **Ahora**, en cuanto contestéis (D-N68 f).

### N44 · El lanzador responde también a un concepto («Mercadona», «luz», «dentista») (P1 · S-M)

**Problema.** El rótulo del lanzador dice **«Busca una tarea, concepto o sección»** y un concepto no se encuentra: si no coincide con la lista fija de tareas, el resultado es **«No encuentro esa tarea»**, que es un callejón sin salida en la
pantalla que más se abre desde cualquier sitio. Y un **importe** suelto solo se interpreta como «¿me lo puedo permitir?».

**Qué es.** Si la búsqueda no encaja con ninguna tarea, el lanzador ofrece **«Buscar “mercadona” en Movimientos»**: **el total de los últimos 12 meses, cuántos movimientos y la media al mes** (las cifras de N11, que ya existen) **en la propia hoja**, con un botón que abre Movimientos con
esa búsqueda ya puesta. También **partidas** y **reglas del hogar** cuyo nombre coincida, como atajos. **Un importe sigue respondiendo «¿me lo puedo permitir?»** y añade, debajo, «buscar movimientos de 120 €». Nada nuevo en pantalla por defecto: es la hoja que ya existe.

**Comprobado antes.** `renderE17Launcher` (`app.js` ~1020-1040) y `E17Experience.findTasks` (`e17-experience.js` l. 139-145): filtra solo `TASKS`. El botón «Buscar o abrir» está en la navegación v2. **No sé cuántas veces se abre el lanzador:** el medidor lo cuenta (`e17SearchUsageWeight`) y
el informe lo dirá; si casi nadie lo abre, **lo arregla N23/«Añadir», no esto.** `canonical-recibos.js` y el nombre limpio (N20) permiten buscar «mercadona» y no «COMPRA TARJ. MERCADONA 1234».

**Pliega.** Un callejón sin salida. **Titulares:** 0.

**Crítica.** **Lo busco por lo que ya sé, no por lo que el hogar hace.** Si el medidor dice que el lanzador casi no se toca, esta ficha se retira: la mejor búsqueda del mundo detrás de un botón que nadie pulsa no mueve nada. Y no se duplica N11: se **reutiliza** su cálculo, no se escribe otro.

**Pruebas y medida.** Unitaria de la ayuda de búsqueda (con y sin movimientos, con tildes y mayúsculas) **reutilizando el cálculo de N11**; e2e a 390 px `@safari`. Se mide cuántas búsquedas de concepto acaban en «abrir Movimientos».

**Ventana.** Tras N37 si el uso del lanzador lo justifica; si no, se archiva.

## 2. Orden recomendado y por qué

| Orden | Propuesta | Por qué ahí | Depende de |
|---|---|---|---|
| 1 | **N37** | Cada día sin ella, el primer informe llega sin fallos, sin tema y sin alturas | Nada |
| 2 | **N43** | Libera el 560 y el pliegue de «+ Nueva partida» | Vuestra decisión (f) |
| 3 | **N35** | Barata; protege la próxima instalación | Nada (**no** pedir reinstalar) |
| 4 | **N36** | La otra mitad de N25: poder fiarse de la copia | `copiaDias` del informe |
| 5 | **N38 (trinquete)** | Frena el crecimiento ya; el pliegue espera | Nada / informe para el pliegue |
| 6 | **N44** | Arregla un callejón sin salida si el lanzador se usa | Uso del lanzador (N37) |
| 7 | **N41** | Ahorra tiempo de sesión | Vuestro visto bueno (e) |
| 8 | **N39** | Va con N38 | N38 |
| 9 | **N40** | Medir ya (entra con N37), decidir el 14/1 | Informes, 14/1 |
| 10 | **N42** | Ahorro pequeño; mi voto es descartarla | D-N68 |

**Las pendientes de antes siguen igual y esperando** (§3): N15, N17, N18, N22, N25, N29, N30, N31, N33.

## 3. Backlog que se conserva (no se pierde nada)

**Esperando al hogar:** **D-N67 (b)** (¿instalada y con remoto?: **lo responde el informe de N26 pegado desde cada iPhone**, ya incluye `instalada` y `nube`), **N15** (entrevista a quien consulta; D4/D5 vigentes), **N17** (revisión de adopción del 14/1),
**N18** (Ajustes de 59 a ~25; 14/12) y **N22** (Decidir, el crédito de punta a punta; respuestas del banco, captura de impagos y «Lo hemos firmado» = PROJECT_STATE 561, sin construir hasta la firma). D-N41, D-N43, D-N45 a D-N47; DUO-02 y UND-21.

**De N25-N34, sin hacer:** **N25** (datos a salvo en el iPhone; solo con la respuesta (b) y **tras N35 y N36**) · **N29** (Hoy con techo de altura; necesita el informe y la entrevista de N15; **su trinquete general pasa a N38**) · **N30** (recibos de varios meses, ficha del comercio, comparar a la renovación; absorbe lo no mensual de A16-3; **no antes de medir N19 con datos reales**) ·
**N31** («¿Qué es esto?», definiciones con vuestro número; diciembre si el hogar confirma D-N67 e) · **N33** (elegir «lo de aquí» o «lo de allí» y comprobar el despliegue; solo con remoto).

**Del 29/11 y anteriores, sin hacer y vigente:** P4 (b) juntar las partidas sueltas (contador a 5 o más); «¿Era de ago 26?» limitado al mes anterior; unificar «+ Nueva partida» con DS-1 (**bloqueado por #702: N43**); **R1 fase C** (Movimientos con su vista nueva, el título a 196/215 px del borde); **TRE-22** (Inversión: «¿Llegáis a vuestros objetivos?») y **TRE-23**;
**R4 · Decidir**; **CAT-10** (Partidas; **entra en N38**), **CAT-12** (la hoja de reglas, que ya existe como `reglas-lista`), **CAT-14** (auditoría del «enganchar al pintar»), **CAT-15** (medir toques y altura de título; **su medida de altura entra en N38**).
**De N28:** unificar el aviso de gasto fantasma de **Hoy** (`ghostExpenseCandidatesResult` en `app.js`, bandeja de decisiones) con las «Ha subido» de N19: un tercer detector igual de ciego al ruido del banco; toca `app.js` (techo ARQ-4) y la bandeja de Hoy; se hace con permiso y con su medida, no antes del informe.
**Siguen sin fecha:** «la Navidad pasada fueron…» (falta un año de datos), la medida de N5 (retirar si <30 % «tal cual» en dos cierres: **la mide N26**), la rama sobrante `claude/barra-r2-safari`, que borra el hogar, y **un tercer detector de recibos en Hoy**.
**Otros:** **E10** (la única entrega abierta del historial: falta la aceptación externa real de IA, hogar, push y PSD2; **push** no existe hoy como canal). El crédito: pedir por escrito al banco el seguro opcional de la B, la finalidad que cambia el TIN de la A y la comisión por cancelar.

**Nuevo de esta tanda, en cola:** **N35-N44** (arriba). **Descartado tras medir:** paleta de comandos (existe), ocultar cifras, `.ics`, rendimiento, sucesión y continuidad (cerrada), «letra pequeña de toda la app» (7 % en Hoy; el problema es local, N39).

## 4. D-N68: lo que se pide

(a) ¿Se aprueban N35-N44 y su orden, **sabiendo que recomiendo construir solo N37, N35, N36 y N44 antes de que llegue el informe**? (b) **La acción de dos minutos:** abrir Hoy en cada iPhone con la versión nueva y **pegar aquí el informe de N26**
(Ajustes › Uso de la app › «Informe para pegar»). **Responde D-N67 (b) sin preguntaros nada más** y desbloquea N25, N33, N29, N30 y N38. (c) **N35:** ¿qué icono ve cada iPhone ahora (una captura de la pantalla de inicio basta)? **Y confirmad que no vais a quitar y volver a añadir la app
sin una copia descargada.** (d) **N40:** ¿alguna de las dos personas usa `?tema=clasico`? (e) **N41:** ¿se autoriza tocar `CLAUDE.md`, la cabecera de `PROJECT_STATE.md` y la skill para que apunten a `BACKLOG_VIVO.md`? (f) **N43:** #702, ¿lo rehago sobre `main` más pequeño o lo cerramos
y DS-0/DS-1 pasan a «sin fecha»? (g) **N38:** ¿aceptáis que, **tras el informe**, Partidas pase a una línea por bloque con las partidas tras un toque, sabiendo que a quien recorre todo le cuesta un toque más?

## 5. Lo que cuestionaría de la propia lista

- **Cinco de las diez son higiene o medida** (N37, N40, N41, N42, N43) y N35 y N36 **protegen** datos pero **no se ven**. Lo que se ve (N38, N39, N44) **no es lo que más mueve el uso**. Es la segunda vez seguida; el CEO tiene razón en preguntarlo. Mi defensa: sin el informe, todo
  lo visible es una apuesta.
- **N35 y N36 pueden ser ruido.** Si las dos personas ya usan la app instalada y hay remoto, N36 es un seguro y N35, un detalle. **No cuestan casi nada y no se construyen sin vuestro dato.**
- **N38 es la más arriesgada y la que más puede doler:** plegar la pantalla que más se lee. Por eso va en dos tiempos (trinquete ya, pliegue tras el informe) y con una salida (se cancela si el informe dice que se recorre entera).
- **N42 la incluyo para tener diez y la desaconsejo.** Es el aviso de que **no todas las ideas son buenas**: una de cada diez puede serlo.
- **Una duda de método:** midí alturas con la demo (sin movimientos) y letra con la demo. **Ninguna cifra de §0 es del hogar**, y las dos veces que la medida cambió una conclusión (la letra, el lanzador) fue **mirando una segunda fuente**, no leyendo más código.
