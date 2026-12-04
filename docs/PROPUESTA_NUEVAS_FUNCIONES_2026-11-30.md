# Propuesta · nuevas funciones N25-N34 y el backlog que se conserva (30/11/2026)

> **Estado:** propuesta, a la espera de **D-N67**. No toca código. Sigue a N15-N24 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-29.md`), con
> D-N66 aprobada y N19, N20, N21 y N23 publicadas. Reglas vigentes: diez propuestas por sesión (D-N61 b); de cada diez, **al menos tres
> cierran, pliegan o retiran algo** (D-N62 c): aquí son **tres** (N28, N29 y N32). D-N53 (sin superficie nueva hasta el 14/1): ninguna
> de las diez añade un titular a `superficie.json`; la ventana de cada una está dicha.
> Antes de escribir cada una se buscó **el comportamiento** en el código y en `docs/gobierno/capacidades.json` (113 capacidades), no el
> nombre del módulo; cada ficha lleva una línea «Comprobado antes».

## 0. Análisis crítico: lo que mido antes de proponer nada

**Qué ha cambiado desde el 29/11.** Nada que dependa del hogar: `main` sigue en `25f1ae7`, #724 (el traspaso) y #702 no tienen un solo
comentario ni revisión, y las fechas que esperaba (14/12, 20/12, cierre de diciembre) no han llegado. **No hay respuesta que actuar**:
la entrevista de N15, la decisión de N18, las respuestas del banco para N22 y el cierre de diciembre para N17 siguen abiertos. Lo que sí
llega **en la primera semana de diciembre** es el **cierre de noviembre**, el primero con N1-N14, N19 y N20 en vivo. Eso ordena todo lo
que sigue: lo que dependa de medir uso debe estar listo **antes** de ese cierre, no del 14/1.

**Lo medido hoy (30/11/2026), con su límite:**

| Qué | Medida | Lectura y límite |
|---|---|---|
| Pruebas | `npm test` **7.184/7.184** tras `npm ci`. Sin `npm ci`: 7.175 y **11 fallos** | Los 11 son `esbuild` y `@playwright/test` sin instalar, **no del producto**. Quien arranque una sesión debe hacer `npm ci` antes de fiarse de un rojo local |
| Carga (CI, `test:load-budget`) | Mediana «Hoy con contenido» en visita repetida, **13 ejecuciones del 25 al 29/11: 1,8 a 3,2 s** frente a un presupuesto de 5 s | **Plana, sin tendencia.** Descarta una propuesta de rendimiento |
| Carga (mi contenedor) | Visita repetida **4,2 s**, primera visita **14,5 s** (CPU 4×, 1,6 Mbps; 837 KB transferidos) | **Una sola muestra en un contenedor lento, no es hallazgo**: cayó dentro del rango que la herramienta ya documenta y por encima de lo que da el CI. Lo cuento porque era mi primera lectura y habría sido un error proponer sobre ella |
| Peso | 272 scripts en `index.html`: **6,4 MB sin comprimir, 1,96 MB con gzip** (`app.js` 1,7 MB / 455 KB); 35 hojas CSS, 824 KB | Se paga una vez por instalación; el service worker lo reparte. Sin proponer nada |
| Superficie | **190** titulares en **29** rutas; **Ajustes 59 (31 %)**; base del trinquete 180 | Sin cambio desde el 29/11: N18 sigue esperando al 14/12 |
| Hoy, con la demo pública | A 390 px: **2.657 px** de documento, 5 titulares; a 1280 px, 1.467 px | **La demo no tiene movimientos**, así que enseña casi nada. **No dice cuánto mide Hoy con los datos del hogar** (ver crítica 2) |
| `PROJECT_STATE.md` | **959 KB, 5.652 líneas, 289 entradas de cierre** | La regla de archivo dice «~100 entradas»; hoy no se puede leer entero. Y las cinco entradas del 29/11 (N19-N23) cuelgan **dentro** de la cabecera «27 de noviembre (559)» |
| Ritmo | **10, 10 y 11 PR creados** el 27, 28 y 29/11; CI de 19 a 47 minutos | Nadie puede revisar, y menos usar, a ese paso (crítica 1) |
| Novedades | 253 entradas | **Descartado como problema:** la lista solo enseña los últimos 14 días (`NOVEDADES_SIRVE_DIAS`) |

**Las críticas, actualizadas (y dos correcciones a mi propio texto del 29/11):**

1. **Se mide mucho menos de lo que se construye, y lo construido en noviembre solo se ha probado con datos inventados.** N19 y N20 lo dicen
   ellas mismas («la primera medida es con los movimientos reales»). N1-N14 más N19-N23 son 19 funciones; ninguna tiene una cifra de uso
   y **el medidor (XGO-02) no se puede exportar ni juntar** (busqué copiar, exportar e informe en `medidor-utilidad.js` y
   `usage-panel.js`: nada). Con dos móviles, cada uno guarda su mitad. Es la causa de que N17 sea hoy una promesa y no una hoja.
2. **Corrección: «Hoy es más largo que los 11.400 px» (mi crítica 2 del 29/11) no estaba medido y probablemente era falso.** Los 11.400 px son
   de septiembre. El **21/11 Hoy se partió en cinco áreas** («Hoy por áreas», petición del hogar), ocho días antes de que yo lo diera por
   engordado. Con la demo no se puede medir; con los datos del hogar, nadie lo ha hecho. **N15 sigue siendo la brecha de producto, pero su
   cifra de partida está obsoleta.** Hay que medirla (N26) antes de decidir cuánto se pliega (N29).
3. **Hay dos detectores de recibos que dan cifras distintas.** El de siempre (A16-3, `detectRecurringSubscriptions` en
   `canonical-forecast.js`) agrupa por concepto **e importe exacto**; lo usan Plan › Análisis (`views/analisis.js`) y la bandeja de
   decisiones (`app.js`, gasto hormiga). El de N19 (`canonical-recibos.js`) agrupa por concepto solo. **El hogar puede ver «Total
   detectado X €/mes» en Análisis y otra cifra en Movimientos › Recibos.** Dos respuestas a «¿cuánto pagamos en recibos?» es peor
   que una aunque ambas sean defendibles.
4. **Un riesgo que nadie ha mirado: dónde vive el dato en el iPhone.** No hay ni una llamada a `navigator.storage.persist()` en el
   repositorio y la comprobación de «instalada en la pantalla de inicio» (`display-mode: standalone`) solo existe en
   `finding-test-ui.js`. La política de WebKit borra el almacenamiento de un sitio que se usa desde una pestaña de Safari tras siete días
   sin uso; las apps añadidas a la pantalla de inicio no entran en esa regla. **Puede no ser un riesgo** (si la sincronización remota está
   activa, hay copia en el servidor; si las dos personas usan la app instalada, tampoco) y es lo que primero hay que preguntar. La copia
   de seguridad es **manual** (Ajustes › Datos, DEC-41 solo avisa). Para una app de dinero, «puede que se borre» no es un detalle.
5. **El hogar sigue siendo dos personas, una opera.** Sin cambios: el modo consulta (N15) sigue sin código y sin entrevista. Con lo anterior,
   hay una pregunta más que hacerle a quien consulta (ver D-N67 e).
6. **Dos cosas que no propongo, y por qué.** Rendimiento (la serie del CI está plana). Una cola común de avisos (N16, cerrada el 29/11).
   Y un «no sé si el hogar usa la sincronización remota» que **no se puede resolver leyendo código**: es una pregunta, no una función.

## 1. Las diez

Convención de siempre: **P1/P2**, **S/M/L** (un PR cada una salvo que se diga), «titulares» = cambio en `superficie.json`.

### N25 · Datos a salvo en el iPhone: persistencia pedida y aviso si se usa desde Safari (P1 · S)

> **Hecha el 4/12/2026** (D-N73, tras el informe de N26: un iPhone en una pestaña de Safari, con nube y sin copia). **Se aparta en dos cosas:** en Hoy solo
> sale si falta una copia de 30 días o menos (si no, sería una línea fija cada día para quien elige seguir en Safari); en Ajustes sale siempre que la app esté
> en una pestaña, en lugar de la línea de DEC-41 (una sola). Y dice el paso que faltaba: la app instalada guarda sus datos **aparte** de Safari (con nube, se
> vuelve a entrar; sin nube, se restaura la copia).

**Problema.** Crítica 4. La app vive en el navegador de dos iPhones y hoy no pide almacenamiento persistente ni sabe si está instalada.

**Qué es.** (1) Al arrancar, pedir `navigator.storage.persist()` una vez y guardar el resultado. (2) Un aviso **solo si aplica**, una línea en
Hoy y en Ajustes › Datos: «Estáis usando la app desde una pestaña de Safari: si pasa una semana sin abrirla, el iPhone puede borrar
los datos. Añadidla a la pantalla de inicio» con los tres pasos; y **«Descargar copia ahora»** a un toque. (3) Si la última copia tiene más de
30 días, la misma línea lo dice. Nada si la app está instalada y la copia es reciente.

**Comprobado antes.** `grep` de `storage.persist` / `navigator.storage`: cero. `display-mode: standalone`: solo `finding-test-ui.js`. `copia-seguridad`
(DEC-41): avisa, no actúa. `canonical-supabase-store.js` existe: **no sé si el hogar lo tiene activo** y cambia el peso del aviso.

**Pliega.** Nada. **Titulares:** 0 (línea condicional; invisible para quien tiene todo en orden).

**Crítica.** Si el hogar ya tiene la sincronización remota y la app instalada, esto es ruido y se retira. **No se construye sin la respuesta**
a la pregunta 1 de D-N67 b. Y `persist()` en WebKit no garantiza nada: el aviso y la copia son lo que protege, no la llamada.

**Pruebas y medida.** Unitaria del aviso (instalada o no, con y sin copia, con remoto activo); e2e a 390 px `@safari` simulando `navigator.standalone`.
Se mide si el aviso sale alguna vez en los dos móviles reales (informe de N26).

**Ventana.** Antes del cierre de noviembre. Es lo único de la lista que protege datos, no pantallas.

### N26 · Informe de uso y calidad para pegar: la medida que falta (P1 · S-M) · **HECHA el 30/11 (ver PROJECT_STATE)**

**Problema.** Crítica 1 y 2. El medidor no sale del navegador, nadie sabe cuánto mide Hoy con datos reales, y N19/N20/N5 no se han contrastado.

**Qué es.** Un botón en Ajustes › Uso de la app: **«Copiar informe para pegar»**. Un texto corto, **solo agregados, sin conceptos ni importes** (como
el medidor y la huella del extracto):
- uso por función (lo que el medidor ya cuenta) del mes y del anterior;
- **altura real de Hoy y de cada área** en este dispositivo, a su ancho;
- calidad con los datos reales: recibos detectados por N19 (y cuántos «subió», «nuevo», «cambia cada mes»); **conceptos reconocidos por el
  diccionario / total** (N5/N20); reglas del hogar; meses con datos (N12); % del gasto con partida;
- si la app está instalada, si hay copia reciente, si hay remoto (para N25).
Y **«Pegar el de otro dispositivo»**, que los suma. Es lo que N17 necesitaba («juntar las dos mitades») y lo que hace que el 14/1 sea una
decisión y no una opinión.

**Comprobado antes.** `medidor-utilidad.js` (726 líneas) y `usage-panel.js` (310): ni exportar ni importar. `docs/OLA2_HOY_Y_CONSULTA.md` y
`PROJECT_STATE` citan 11.400 px de septiembre. `huella-extracto` ya comparte algo anónimo: el patrón y el visto bueno de privacidad existen.

**Pliega.** Nada. **Titulares:** 0 (un botón dentro de la sección que existe).

**Crítica.** **El repositorio es público: el informe no entra en él ni en ninguna petición de red.** Se copia al portapapeles y es el hogar quien
decide dónde pegarlo (aquí, en la conversación). Con un cierre más habrá pocas medidas; el informe debe decir «sin datos aún» sin
forzar un veredicto (la regla de N17). Y un informe que pega un hogar que no ha abierto la app dos semanas no mide nada: se dice.

**Pruebas y medida.** Unitaria: **ningún texto del informe contiene un concepto ni un importe** (prueba de privacidad con un hogar con nombres
reconocibles); suma de dos informes; e2e del botón. Se mide: informes pegados antes del 14/1.

**Ventana.** **Antes del cierre de noviembre**, para que ese cierre sea la primera medida real.

### N27 · Hogar sintético con verdad conocida para los recibos y el nombre del comercio(P1 · S) · **HECHA el 30/11: hallazgos A-D en PROJECT_STATE**

**Problema.** Crítica 1. Mientras el informe no llegue, N19 y N20 solo tienen pruebas con datos inventados a mano; no sabemos su precisión.

**Qué es.** Ampliar el generador de WP-33 (`tools/build-synthetic-household.mjs`, determinista, con verdad conocida) con **conceptos escritos como
los escribe un banco** («COMPRA TARJ. MERCADONA 1234 08/11»), recibos con subida real, recibos que cambian cada mes, un cargo nuevo y uno
que dejó de llegar, y comparar con lo que dicen `canonical-recibos.js` y el nombre limpio: **precisión y cobertura como prueba**, con umbral.
Si N19 marca «subió» en un recibo que ya variaba, o parte un recibo en dos por una referencia, falla aquí y no en el cierre.

**Comprobado antes.** El generador existe y define `fijo`, `casi-fijo`, `erratico`, `a-medias` y `regla`; sus partidas tienen nombres genéricos
(«Alquiler ficticio») y **ningún concepto con ruido de banco**. `tests/n19-recibos.test.cjs` (10) usa casos escritos a mano.

**Pliega.** Nada. **Titulares:** 0.

**Crítica.** Un hogar sintético prueba lo que yo imagino que escribe un banco; **no sustituye al informe de N26**. Es lo más barato antes de tenerlo,
no lo definitivo. Que los números salgan buenos aquí no dice nada de los extractos reales del hogar.

**Pruebas y medida.** Es la prueba. Se mide la precisión de «subió» y de «nuevo», y el % de conceptos reconocidos, comparado después con N26.

**Ventana.** Antes del cierre de noviembre.

### N28 · Un solo detector de recibos: Análisis y Movimientos dicen lo mismo (P1 · S-M · PLIEGA) · **HECHA el 30/11 (ver PROJECT_STATE; con dos correcciones a esta ficha)**

**Problema.** Crítica 3. Dos detectores, dos totales.

**Qué es.** Plan › Análisis deja de calcular su propio «Total detectado» y **lee el de N19** (con un enlace a Movimientos › Recibos). La tarjeta
de renovaciones (A16-4) sigue, alimentada por el motor nuevo. `detectRecurringSubscriptions` **no se borra**: queda como motor del gasto
hormiga (`canonical-ghost-expense-detector.js`, que lo usa) y **la diferencia queda documentada** (cuotas fijas frente a consumos). Nada de lo
que el hogar vea desaparece, solo deja de haber dos cifras.

**Comprobado antes.** `views/analisis.js` (líneas 257-336) usa A16-3; `app.js` (`decisionInboxItems`) también; `canonical-recibos.js` es de N19 y
no lo usan ni Análisis ni la bandeja. **Falta medir** cuánto difieren los dos totales: primer paso del PR (con el hogar sintético de N27).

**Corrección tras medir (30/11).** (1) El motivo no es que A16-3 «solo vea cuotas fijas»: se pierde también las fijas (gimnasio, Netflix, Spotify), porque su clave conserva las cifras del concepto. Midió **2 de 9 recibos (938 €/mes)** frente a **8 de 9 y ~1.650 €** de N19, que además contaba el supermercado y la gasolinera: por eso se arregló antes el motor (N27-A y N27-B) y después se unificó. (2) «A16-4 sigue, alimentada por el motor nuevo» **no se sostenía**: N19 solo ve recibos mensuales y el aviso de renovación solo dice algo útil con cadencias de más de un mes. A16-3 se queda con lo **no mensual** (y N30 lo absorberá). El aviso de gasto fantasma de **Hoy** sigue sobre A16-3: un tercer detector que queda en el backlog.

**Pliega.** Una fuente de cifra y una tarjeta de Análisis. **Titulares:** el límite exacto lo da el inventario (0 o negativo).

**Crítica.** No unificar antes de medir: si A16-3 ve cuotas que N19 no (p. ej. un recibo de dos meses) hay que decir cuál manda y por qué. Decisión
**D-N67 d**. Y cambiar la cifra de una pantalla en uso se consulta (CLAUDE.md).

**Pruebas y medida.** Unitaria de que ambas pantallas dan el mismo total; e2e `@safari`; XGO-01. Se mide cuántas veces se abre Análisis para esa cifra
(si nadie, se pliega del todo).

**Ventana.** Tras N27 y antes del 14/1.

### N29 · Hoy con techo de altura, medido en el dispositivo (P1 · M · PLIEGA)

**Problema.** Crítica 2. Hoy es la pantalla que más importa y no tiene un guardián de altura como los que tienen la superficie (XGO-01) y `app.js` (ARQ-4).

**Qué es.** Con el informe de N26 se fija **una altura máxima por área de Hoy a 390 px** y un trinquete: la prueba e2e con el hogar sintético
denso de N27 falla si un área la supera, y cada función nueva que añade una línea a Hoy debe decir qué sale (el criterio P-A de la décima
auditoría aplicado a una pantalla concreta). Si el informe dice que hoy se pasa, **se pliega lo que menos se abre** tras «Ver todo el detalle»
(nada se borra: decisión 5 de ESTADO §3).

**Comprobado antes.** «Hoy por áreas» (21/11) ya reparte Hoy en cinco; el tope de 3 de «Decidir esta semana» existe; la altura de Hoy no tiene
prueba. **Sin dato real, esta propuesta es solo un guardián**: la decisión de plegar espera a N26.

**Pliega.** Lo que el informe diga. **Titulares:** 0 o negativo.

**Crítica.** Un tope de píxeles es un proxy: puede empujar a meter lo mismo en menos espacio y ser peor. Por eso mide **tiempo hasta la primera
acción** (ya lo da XGO-02) y no solo altura. Y nada se hace sobre un 11.400 que ya no es cierto.

**Pruebas y medida.** e2e de altura por área con el hogar denso; XGO-02 antes y después. **Ventana.** Tras N26 y la entrevista de N15.

### N30 · Recibos de varios meses, ficha del comercio y comparar a la renovación (CON-05 + A16-4 · P2 · M)

**Problema.** N19 dejó fuera tres cosas **dichas**: los recibos trimestrales y anuales (IBI, seguro, comunidad), la ficha del comercio (CON-05) y «comparar a la renovación» (A16-4).

**Qué es.** (1) Trimestrales: con 13 meses hay cuatro cargos, se detectan con el mismo criterio de N19. (2) **Anuales: solo hay una pareja** de cargos en 13 meses,
y es una pista, no una detección: se dice «parece anual, confirmadlo» y se pregunta una vez. (3) La ficha de un recibo: barra mes a mes (la de N11),
qué partida lo recoge, sus movimientos. (4) «Comparar a la renovación» solo para los que **suben**.

**Comprobado antes.** `canonical-recibos.js` solo mensual; CON-05 está en el backlog desde el 27/11; A16-4 (`canonical-renewal-advisor.js`) existe y N12 lo dejó
«para cuando haya partidas que suban».

**Pliega.** Nada. **Titulares:** 0 (se extiende el plegado de N19).

**Crítica.** **No se construye hasta medir N19 con datos reales** (N26). Ampliar un detector cuyo acierto no conocemos es apilar. Con 13 meses, lo
anual es la mitad pista; no se vende como detección.

**Pruebas y medida.** Unitaria de la periodicidad y del «parece anual»; e2e. Se mide cuántos recibos se confirman y cuántos acaban en «comparar».

**Ventana.** Después del 14/1 (con N26 medido y D-N53 levantada).

### N31 · «¿Qué es esto?»: definiciones con vuestro número (P2 · M)

**Problema.** La app habla en jerga que solo domina quien la construyó: **TAE aparece 95 veces**, TIN 46, Euribor 37, LTV 23, CIRBE 16, XIRR 13, P10-P90, TWR y
«devengado». Para quien solo consulta (N15) es una barrera, y para quien opera, una duda cada vez.

**Qué es.** Un componente común: el término técnico lleva un subrayado de puntos; al tocarlo, una **hoja de dos líneas** en castellano llano y **«En vuestro caso:»** con
su propio número («TAE: lo que cuesta de verdad al año. La de vuestra hipoteca: 3,4 %»). Unos quince términos al empezar, de los que más se repiten.

**Comprobado antes.** **Cero `<abbr>`** en `index.html` y en las vistas; ningún `glosario`; los tooltips existentes (`chart-kit.js`, `partidas-ui.js`) son de gráficos. La «Guía» de la
cabecera (R1) explica un flujo, no un término.

**Pliega.** Nada visible. **Titulares:** 0 (una hoja cerrada).

**Crítica.** Una definición mal puesta en una app de dinero es peor que ninguna: cada término lleva su fuente y la revisa quien conozca el producto. Y si en dos cierres
**no se toca**, se retira (se mide como una función más en N26). Hay que confirmar que no cuenta como «superficie nueva» bajo D-N53.

**Pruebas y medida.** Unitaria del «en vuestro caso» (con y sin dato); e2e `@safari`; axe. Se mide cuántas veces se abre y de qué términos.

**Ventana.** Diciembre, si el hogar confirma D-N67 e; si no, después del 14/1.

### N32 · Archivar `PROJECT_STATE.md` y arrancar cada sesión con una página (P2 · S · PLIEGA) · **HECHA el 30/11 (ver PROJECT_STATE; sin medir el «tiempo de arranque»)**

**Problema.** Crítica 0, fila `PROJECT_STATE.md`. 959 KB y 289 entradas: no se puede leer entero, la regla de archivo (~100 entradas) está superada, y las entradas del 29/11
están dentro de la cabecera del 27/11. Quien abre el documento por sus títulos no ve N19-N23.

**Qué es.** (1) Mover **sin resumir** a `docs/historial/` las entradas anteriores al 15/11 (como se hizo el 28/9 y el 30/10; el contenido queda idéntico). (2) Corregir la
cabecera de las entradas del 28 y 29/11 (cada día, la suya). (3) Una página `docs/ESTADO_VIVO.md` de **menos de 150 líneas**: dónde está `main`, qué espera al hogar,
siguiente decisión y siguiente número, y los comandos que fallan sin `npm ci`. `CLAUDE.md` y la skill apuntan a ella como lectura de arranque.

**Comprobado antes.** `grep -c '^## Cierre de sesión'` = 289; cabecera de la línea 116 frente a las entradas fechadas el 29/11 en las líneas 181-190; la regla de archivo en la cabecera
del propio documento.

**Pliega.** ~800 KB del documento vivo. **Titulares:** 0 (no es de la app).

**Crítica.** Es trabajo de hogar interno, sin usuario final: **no mueve ninguna función**. Lo defiendo porque cada sesión nueva paga ese coste y el riesgo de leer mal el estado
es mayor que el de archivar. Tocar `CLAUDE.md` pide el visto bueno del hogar.

**Pruebas y medida.** Un test que cuenta las entradas y falla por encima de 120; enlaces del índice intactos. Se mide el tamaño y el tiempo de arranque de la sesión.

**Ventana.** Cuando se quiera; es independiente de todo lo demás.

### N33 · Dos móviles: elegir «lo de aquí» o «lo de allí» y comprobar el despliegue (resto de N24 · P2 · S)

**Problema.** Lo único que dejó N24 al verificarse: el aviso de conflicto («Otra sesión publicó cambios más recientes… tu versión local está a salvo») solo dice «recarga» y no deja
elegir por almacén; y «Published availability» se mira a mano (#719 falló en `configure-pages`).

**Qué es.** (1) El aviso ofrece **«Quedarme con lo de aquí»** y **«Traer lo de allí»**, con «Qué ocurrirá» y deshacer, reutilizando la bandeja durable y la restauración transaccional que ya existen.
(2) Una comprobación posterior al despliegue que abra la URL publicada y compare la versión con la del commit.

**Comprobado antes.** `remote-save-queue.js`, `REMOTE_WRITE_CONFLICT`, `recovery-guide.js` (`assessRecovery`: «conflict» / «pending» con sus opciones) y `snapshot-restore.js` ya hacen lo difícil.

**Pliega.** Reemplaza el texto «recarga». **Titulares:** 0.

**Crítica.** **Solo tiene sentido si el hogar usa la sincronización remota** (D-N67 b). Si no, solo queda la comprobación del despliegue. Elegir «lo de aquí» descarta lo de allí: **nunca sin confirmar** (A11-4).

**Pruebas y medida.** Unitaria de las dos salidas; e2e con dos contextos; la comprobación como paso del workflow. Se mide cuántas veces sale el aviso.

**Ventana.** Después de la respuesta sobre el remoto.

### N34 · Navidad en bloque: etiquetar un evento con un periodo o una búsqueda (backlog «Buscar y sumar» + «eventos en bloque» · P1 · S-M) · **HECHA el 30/11 (ver PROJECT_STATE; solo desde una búsqueda)**

**Problema.** Estaba en el backlog sin fecha y ahora la tiene: **diciembre es el mes que más cuesta**, y «Eventos» (`eventos-ui.js`) hoy pide poner los movimientos **uno a uno**. Es el uso para
el que existe y el que más cuesta hacer.

**Qué es.** Las dos acciones que «Buscar y sumar» dejó sin hacer, aplicadas a eventos: **«Poner todos estos en el evento»** desde una búsqueda, y **«Todo del 20/12 al 6/1»** por fechas, con
«Qué ocurrirá» (cuántos movimientos y cuánto suman) y deshacer. Nada cambia de partida: **el evento cruza partidas**, no las mueve.

**Comprobado antes.** Capacidades `eventos` y `buscar-y-sumar`; el backlog (documento del 29/11, §3.11) las lista como «sin hacer»; «la Navidad pasada fueron…» **no se hace**: falta un año de datos.

**Pliega.** Nada. **Titulares:** 0.

**Crítica.** El hogar puede **no usar Eventos** y si el medidor lo dice la propuesta cae: se mira en N26 antes. Etiquetar por fechas arrastra gastos que no son de Navidad (el alquiler del 1/1): la hoja debe permitir
**quitar filas antes de aplicar**, y eso es la mitad del trabajo.

**Pruebas y medida.** Unitaria de la selección y del deshacer; e2e `@safari`. Se mide el nº de eventos con más de diez movimientos y el tiempo en etiquetarlos.

**Ventana.** **Antes del 15/12.**

## 2. Orden recomendado y por qué

| Orden | Propuesta | Por qué ahí | Depende de |
|---|---|---|---|
| 1 | **N27** | Barata, y da una precisión de N19/N20 antes del cierre | Nada |
| 2 | **N26** | Convierte el cierre de noviembre en la primera medida real | Nada |
| 3 | **N25** | Protege datos; solo se construye con la respuesta | D-N67 b |
| 4 | **N34** | Diciembre es el mes | Medida de uso de Eventos (N26) |
| 5 | **N28** | Una cifra, no dos | N27 |
| 6 | **N32** | Independiente y barata | D-N67 f |
| 7 | **N33** | Solo si hay remoto | D-N67 b |
| 8 | **N29** | Sin dato real no hay qué plegar | N26 y entrevista de N15 |
| 9 | **N31** | Mejor tras saber qué lee quien consulta | D-N67 e |
| 10 | **N30** | No se amplía lo no medido | N26, 14/1 |

**Lo que cambia en las pendientes del 29/11.** N15 (entrevista), N17 (14/1; ahora con la hoja que N26 le da), N18 (14/12) y N22 (respuestas del banco) **siguen igual y esperando**. N17 deja de depender de que
alguien acuerde juntar dos mitades a mano.

## 3. Backlog que se conserva (no se pierde nada)

**Esperando al hogar:** **N15** (entrevista a quien consulta; D4/D5 vigentes), **N17** (revisión de adopción del 14/1), **N18** (Ajustes de 59 a ~25; 14/12) y **N22** (Decidir, el crédito de punta a punta;
respuestas del banco, captura de impagos y «Lo hemos firmado» = PROJECT_STATE 561, sin construir hasta la firma). D-N41, D-N43, D-N45 a D-N47; DUO-02 y UND-21.

**Del 29/11, sin hacer y vigente:** P4 (b) juntar las partidas sueltas (contador a 5 o más); «¿Era de ago 26?» limitado al mes anterior; unificar «+ Nueva partida» con DS-1 (#702, otra sesión: chocará en
`views/navegacion-v2.js` y deberá numerarse 560); **R1 fase C** (Movimientos con su vista nueva, el título a 196/215 px del borde); **TRE-22** (Inversión: «¿Llegáis a vuestros objetivos?») y **TRE-23**;
**R4 · Decidir**; **CAT-10** (Partidas, la pantalla más leída), **CAT-12** (la hoja de reglas, que ya existe como `reglas-lista`), **CAT-14** (auditoría del «enganchar al pintar»), **CAT-15** (medir toques y altura de título).
**Pasan a esta tanda:** el resto de N24 → **N33**; las dos acciones de «Buscar y sumar» y «etiquetar eventos en bloque» → **N34**; CON-05 y A16-4 y los recibos no mensuales → **N30**.
**Nuevo, de N28 (30/11):** unificar el aviso de gasto fantasma de **Hoy** (`ghostExpenseCandidatesResult` en `app.js`, bandeja de decisiones) con las «Ha subido» de N19: sigue sobre A16-3, un tercer detector igual de ciego al ruido del banco. Toca `app.js` (techo ARQ-4) y la bandeja de Hoy: se hace con permiso y con su medida; no antes de que el informe de N26 diga si el ruido es real en vuestro banco.
**Siguen sin fecha:** «la Navidad pasada fueron…» (falta un año de datos), la medida de N5 (retirar si <30 % «tal cual» en dos cierres: **la mide ahora N26**), y la rama sobrante `claude/barra-r2-safari`, que borra el hogar.

**Otros:** **E10** (la única entrega abierta del historial: falta la aceptación externa real de IA, hogar, push y PSD2; **push** no existe hoy como canal, y N25-N26 no lo pretenden). El crédito: pedir por escrito al banco el seguro opcional de la B, la finalidad
que cambia el TIN de la A y la comisión por cancelar.

## 4. D-N67: lo que se pide

(a) ¿Se aprueban N25-N34 y su orden? (b) **N25 y N33:** ¿tenéis la app **añadida a la pantalla de inicio** en los dos iPhones y **la sincronización remota activa**? Es la respuesta que decide si N25 se construye y si N33 es algo
más que una comprobación. (c) **N26:** ¿se autoriza un informe **sin conceptos ni importes** que copiáis vosotros y pegáis aquí, y que no entra en el repositorio ni en ninguna petición de red? (d) **N28:** si Análisis y Movimientos
dan cifras distintas, ¿manda la de Movimientos (N19)? (e) **N15 y N31:** en la entrevista a quien consulta, además de «¿qué es lo primero que miráis?», ¿qué término de la app **no entendéis**? (f) **N32:** ¿se autoriza mover (sin resumir)
las entradas anteriores al 15/11 a `docs/historial/` y tocar `CLAUDE.md` para que apunte a `ESTADO_VIVO.md`?

## 5. Lo que cuestionaría de la propia lista

- **La mitad de la lista es medir, no construir** (N26, N27, N29, N28 y N32 son medida o higiene). Es deliberado, y es la parte con la que el hogar puede no estar de acuerdo: pide **menos pantallas nuevas** del lado de quien opera. Si el hogar quiere ver
  cosas, N34 y N31 son las que se ven; **no son las que más mueven el uso**.
- **N25 puede ser un falso positivo**, como N24. Es barato preguntar y caro asumir; por eso está tercera y condicionada.
- **N28 y N29 dependen de medir**, y mi medida de hoy (la de Hoy en demo, 2.657 px) **no vale para nada** sobre el hogar. La lista entera descansa en que el informe de N26 llegue.
- **Me equivoqué dos veces esta sesión con una sola muestra** (el 4,2 s de carga y el «Hoy más largo»); las dos las cazó contrastar con otra fuente (la serie del CI y el calendario del 21/11). Es la razón de que cada ficha lleve su «Comprobado antes».
