# Propuesta · nuevas funciones N1-N14 y el backlog que se conserva (28/11/2026)

> **Estado:** **aprobada el 28/11**: D-N61 (a) sí a N1-N4 en el orden N4, N1, N2, N3; D-N61 (b) la regla 8 se levanta (diez por sesión); D-N62 sí a N5-N14, a su orden y a la regla de reposición. **N4 hecha** (28/11); **N7 y N9 hechas y publicadas** (28/11; el CI pasa de 73-111 min a unos 20); **N1 hecha y publicada** (28/11); **N2 y N10 hechas y publicadas** (29/11); **N11 hecha** (29/11, sin sus dos acciones); **N14 hecha** (29/11, como «Eventos», sin etiquetar en bloque); **N11 y N14 publicadas**; **N13 hecha y publicada** (29/11); **N8 hecha y publicada** (29/11, D-N64: también en reales y Cierre); **N6 hecha** (29/11: −44 titulares); **N12 hecha** (29/11; sin historia que comparar hasta 2027) y el seguimiento de N8 (la previsión dice lo que os deben); **D-N65** (29/11, «haz las 3»): **N5 hecha** sin esperar al 4/12, **la previsión cuenta lo que os deben** con fecha y **N3 hecha** (Patrimonio › Resumen, entrada del destino). El §6 añade N5-N14. No toca código. Nace de la petición del hogar del 28/11
> («propón nuevas funcionalidades… mejora el diseño con las referencias del PDF») y de la captura de Cierre › Resolver diferencias.
> Referencias visuales: `docs/rediseno/referencias/png/` (el PDF «Finanzas Casa · Rediseño») y `docs/mockups/screens/4f-cierre-tareas.png`.

## 0. Cómo leerla

- **Son cuatro, no 6-10** (así se escribió por la mañana; por la tarde el hogar levantó la regla 8 y el §6 añade diez). El prompt de arranque pide entre 6 y 10, pero la **regla 8** (D-N56 g, vigente) limita a cuatro por
  conversación. Se cumple. Si el hogar prefiere más, es una decisión suya (D-N61 puede levantarla); aquí no se hace por inercia.
- Cada propuesta dice **qué retira o pliega** (principio P-A, propuesto en la décima auditoría), **qué referencia copia** (el diseño,
  nunca las cifras de ejemplo) y **cómo se mide** (P-C: probar con la forma del dato real antes de dar nada por hecho).
- Nada de lo que está en uso se borra (decisión 5 de `ESTADO.md` §3): lo que se «retira» se pliega tras «Ver todo el detalle».
- El **§3** conserva el backlog pendiente para que no se pierda. No cuenta para el límite de cuatro.

## 1. Lo que muestra la captura (hallazgos críticos)

1. **Cierre › Resolver diferencias enseña 25 filas iguales** («SERV.FINANCIER · Recibo entidad de financiación»), cada una con
   «Clasificar» y «Crear partida» y el mismo «Abrir no modifica nada». Es la forma en que el motor
   (`E11bInbox.reconciliationTasks`) entrega el dato —una tarea por movimiento—, no la forma en que se decide. El modal dice que
   «se recuerda para todos los movimientos con este concepto, futuros incluidos»: **una decisión resuelve las 25**, pero la pantalla
   no lo dice y obliga a leer 25 filas para descubrirlo.
2. **El mockup 4f no se parece a lo construido.** En 4f cada tarea tiene el **importe como titular** («62,30 € en el banco sin
   partida real»), el concepto y la fecha en la línea de apoyo, y el aviso «Abrir una no corrige nada» **una sola vez**, a la derecha
   de la cabecera de la tarjeta. Hoy se repite en cada fila. (#707 pone la fecha y el importe en la línea de apoyo, como pidió el
   hogar; el titular con el importe queda para N1.)
3. **La referencia `CierreDesktop.png` cierra con «¿Ajusto noviembre con lo aprendido? · Revisar ajuste».** `views/cierre-v2.js` tiene
   las tres comprobaciones y la firma, pero **no ese cierre del círculo**: la comprobación 3 «informa, no bloquea» y no lleva a ningún
   sitio. Es lo que convierte «la previsión aprende de sus errores» (la promesa del subtítulo) en algo que el hogar puede ver.
4. **Patrimonio es el único destino de los cinco sin portada.** Entra por Deuda (R2) mientras no exista su Resumen (R3). La
   referencia `PatrimonioDesktop.png` trae justo lo que hoy falta: la cifra neta, la barra deuda/activos y «La serie empieza con el
   primer cierre». Y octubre ya está firmado (4/11): esa tarjeta ya tendría datos.
5. **El crédito se decide con papeles que no están en la app.** El traspaso §3 bis deja tres comprobaciones a mano (¿el seguro es
   opcional?, ¿la finalidad cambia el TIN?, ¿hay comisión por cancelar?) y la recomendación depende de ellas. Hoy viven en un
   documento, no en la oferta.

## 2. Las cuatro propuestas

### N1 · Cierre › «Resolver por concepto» (P1 · M)

**Problema (captura).** 25 filas, una decisión.

**Qué es.** En el bloque «Clasificación» de Resolver diferencias, **una fila por concepto**, no por movimiento:
- Agrupa por `movementMappingKey` (la clave de las reglas; la misma que ya usa Clasificar v2, `ESTADO.md` §4). Cada fila:
  **titular con el total** («25 movimientos · −6.875 €» como ejemplo de forma, no de cifra), línea de apoyo con el concepto y el
  rango de fechas, y «Clasificar» / «Crear partida».
- **Vista previa antes de aplicar** («Qué ocurrirá», decisión 6): «Se clasificarán N movimientos, de [fecha] a [fecha], por [total]
  en [partida]; los futuros con este concepto irán solos», con deshacer tras aplicar (el de Clasificar v2).
- **Ver los N** plegado: la lista individual de hoy, intacta, para el que quiera ir uno a uno (también el cambio de #707).
- El aviso «Abrir una no corrige nada» **una vez**, en la cabecera de la tarjeta, como en 4f.
- Tareas que no son de clasificación (saldo, banco/real, capital de deuda): sin cambio (C-4 intacto).

**Referencia.** `docs/mockups/screens/4f-cierre-tareas.png` (estructura de la tarea: importe como titular, aviso una vez) y
`CierreDesktop.png` (la tarjeta de comprobaciones).

**Retira / pliega.** Las 25 filas repetidas pasan a «Ver los 25»; el «Abrir no modifica nada» por fila desaparece (queda en la cabecera).

**Riesgos y cautelas.**
- Una clave de regla agrupa *concepto y detalle normalizados*, no importes: dos recibos del mismo concepto con importes distintos
  caen en el mismo grupo. La vista previa debe enseñar el rango, no solo el total.
- Si el banco mete referencias en el detalle, el mismo comercio sale en varios grupos (§4 de `ESTADO.md`). Hay que medirlo con los
  datos reales antes de prometer «1 clic» (P-C): ¿cuántas tareas de noviembre comparten clave? Si son 25 → 1, el valor es enorme; si
  son 25 → 14, es mejora modesta.
- Aplicar escribe reglas y movimientos: conserva «Qué ocurrirá» y deshacer (decisión 6).

**Pruebas.** Unitaria del agrupado (misma clave → un grupo; claves distintas → grupos distintos; signo mezclado separado);
e2e a 1440 y 390 px con `@safari`; axe del grupo plegado/desplegado; inventario `superficie.json` (no debe subir: pliega más de lo que enseña).

**Se mide.** Tareas visibles al abrir Resolver diferencias (hoy 25) y segundos hasta dejar el bloque a cero.

### N2 · Cierre › «Ajustar el mes siguiente con lo aprendido» (P1 · M)

**Problema.** La comprobación 3 de Cierre lista las tres partidas que más se desvían y se queda ahí. La referencia remata con
«¿Ajusto noviembre con lo aprendido? Puedes revisarlo antes» y un botón «Revisar ajuste».

**Qué es.** Un botón «Revisar ajuste» en la comprobación 3 que abre **la hoja que ya existe para el plan de 2027** (CAT-11/TRE-12:
`plan-2027.css`, hoja inferior en móvil y lateral en escritorio) a **escala de mes**:
- Para cada una de las tres partidas: «lo real de este mes», «la media de los últimos 3 meses» o «dejarlo» (las tres opciones de
  la hoja anual, con el umbral del 20 % para proponer el último trimestre).
- **«Qué ocurrirá»** antes del botón primario; **deshacer** entero desde la misma línea.
- Solo toca el plan del mes siguiente. No cambia reales, no cambia Cierre, no cambia el cierre ya firmado.
- Con un único mes de historia (el primer cierre), lo dice: «Con un mes no hay tendencia; lo propuesto es lo de este mes».

**Referencia.** `CierreDesktop.png` (el pie de la comprobación 3: frase + «Revisar ajuste») y `Cierre.png` (la misma frase en móvil).

**Retira / pliega.** El texto «No bloquea la firma» pasa a la nota bajo el botón; nada se quita.

**Riesgos.** Es el único punto en que Cierre **escribe** en el plan: hay que separar con claridad «firmar» de «ajustar» (la firma
no debe depender de ajustar, ni al revés). Primer cierre real → solo octubre: la propuesta debe ser prudente con un dato.

**Pruebas.** Reutiliza el motor de CAT-11; nueva unitaria de la escala mensual; e2e «firmar sin ajustar» y «ajustar sin firmar»;
e2e de deshacer; `@safari` a 390 px.

**Se mide.** Cierres en los que se pulsa «Revisar ajuste» y cuántos se aplican (si nadie lo pulsa en dos cierres, se retira).

### N3 · Patrimonio › Resumen, la portada del destino (R3 · P1 · L)

**Problema.** Cuatro destinos tienen portada; Patrimonio entra por Deuda. La referencia pide una respuesta a «¿Cuánto tenemos y debemos?».

**Qué es** (de `PatrimonioDesktop.png` y `Patrimonio.png`, TRE-22 + TRE-23):
- **Respuesta:** patrimonio neto como cifra protagonista, una frase que dice qué pesa más y la barra deuda frente a activos.
- **Desglose en filas:** efectivo en cuentas, cartera de inversión, vivienda y local, deuda pendiente. Lo que no tiene dato se
  pliega a una línea con enlace («Añadir posiciones», «Añadir inmueble»), nunca una tarjeta «Sin datos» (decisión 4).
- **«Dentro de 10 años»:** la proyección de Plan › Previsión › «Hasta 2036» (decisión 11: **una sola previsión**, no se duplica el
  motor; esta tarjeta lo lee) y el aviso «Sin rendimiento ni revalorización declarados».
- **«La serie empieza con el primer cierre»**: hoy ya hay un cierre firmado, así que esa tarjeta enseña la serie real de patrimonio
  neto cierre a cierre (cuando haya dos o más) y la línea plegada solo mientras haya uno.
- **Dos tarjetas de acceso**: Inversión y Deuda, hacia sus pestañas.
- Pestañas **Resumen · Inversión · Deuda** en la cabecera, como el diseño.

**Retira / pliega.** La entrada del destino por Deuda (`href: "deuda-ruta"` en `views/navegacion-v2.js`) pasa a Resumen; Deuda e Inversión
siguen donde están, como pestañas.

**Riesgos.** Es la más grande: toca la navegación (`destinoDe`, R2), usa datos de cuentas, deuda, inversión y cierres; y **no cuadra
con el motor de Deuda hasta NTC-05** (un solo motor de deuda). Depende de TRE-23 (ficha, lista de tarjetas, plegado con señal) si
se quiere que Inversión salga igual; el Resumen solo necesita el plegado y las filas. #702 (DS-0/DS-1) toca `design-tokens.css`,
`index.html` y `navegacion-v2.js`: **esperar a su fusión** o coordinar antes de abrir el PR.

**Pruebas.** `tests/redis-r3-*.test.cjs`, e2e `@safari` a 390 px, axe, paridad con `?tema=clasico`, inventario `superficie.json`,
capturas 1440×900 y 390×844 en claro y oscuro (decisión 8).

**Se mide.** Pulsaciones para saber el patrimonio neto (hoy: entrar por Deuda y sumar a mano) y uso de «Dentro de 10 años».

### N4 · Ofertas de crédito › «Faltan datos que mueven el veredicto» (P1 · S-M)

**Problema.** La recomendación sobre las ofertas A y B depende de tres comprobaciones que hoy se apuntan en un documento: si el
seguro de B es opcional, si la finalidad cambia el TIN de A y la comisión por cancelar. Nada impide leer el veredicto como si
fuera firme.

**Qué es.** Reutiliza el patrón que Contratos ya trae (TRE-D4: **«Faltan N datos que mueven las cifras»**):
- Cada oferta lleva sus datos pendientes como casillas con respuesta: «¿El seguro es opcional? sí / no / pendiente», «¿Cambia el
  TIN según la finalidad?», «Comisión por cancelar: [%]». Con su pregunta lista para copiar al banco («Pedid por escrito…»).
- El **veredicto lleva su estado**: «Provisional: faltan 2 datos» o «Firme». Si «el seguro es obligatorio», B se recalcula con
  seguro (`prestamoSeguroLineaHtml` ya existe: la línea del coste real al mes y al año) y el veredicto pasa a A; si es opcional, a B
  sin seguro. Lo que dice hoy el traspaso a mano pasa a ser el comportamiento de la pantalla.
- «Probar en toda la app» (#706) usa la oferta con sus datos ya resueltos.
- Lo que alimenta N4 es lo que la app **ya** calcula (cuota, intereses, coste total, efectivo con seguro); no añade un motor.

**Referencia.** `DeudaTREOfertas.png` / `DeudaTREOfertasDesktop.png` (la bandeja con su veredicto) y `DeudaTREContratos.png` (la línea
«Faltan N datos»).

**Retira / pliega.** Las notas sueltas sobre qué preguntar al banco (documentos del traspaso §3 bis y §6.5) pasan a la oferta.

**Riesgos.** No inventar respuestas: «pendiente» es el estado por defecto y el veredicto nunca es «firme» sin ellas. Si el
hogar tiene su contrato real a la vista, que el dato sea el del contrato, no una suposición. **Y no esperar a la pantalla**: la
pregunta por escrito al banco puede salir hoy, es lo que mueve la decisión.

**Pruebas.** Unitaria del veredicto por estado de los datos (3 datos × 3 respuestas); e2e de «Probar en toda la app» con la
oferta resuelta; `@safari`; inventario `superficie.json`.

**Se mide.** Ofertas con veredicto «Firme» frente a «Provisional» y tiempo hasta cerrar la decisión del crédito.

## 3. Backlog que se conserva (no se pierde nada)

**De la propuesta anterior (traspaso del 28/11 §5):**
1. **P4 (b) · juntar las partidas sueltas** (solo si el contador marca 5 o más; quita partidas: necesita visto bueno del hogar).
2. **«¿Era de ago 26?»** en Registrar gasto: limitarlo al mes inmediatamente anterior.
3. **Unificar «+ Nueva partida»** (hoy hay dos implementaciones), con DS-1 (#702).

**Diseño del PDF aún sin hacer** (`ESTADO.md` §8, auditoría de diseño §4):
4. **R1 fase C · Movimientos con su vista nueva** (el título sigue a 196/215 px del borde; se repinta entera).
5. **CAT-07 · el «+» central de la barra**, con **D-N52** pendiente.
6. **R3 · Patrimonio › Resumen** (N3 la desarrolla) e **Inversión (TRE-22)**: «¿Llegáis a vuestros objetivos?».
7. **R4 · Decidir** (próximo euro, Deuda nueva —el Taller—, Escenarios). Choque con D-N44 anotado en la auditoría.
8. **TRE-23 · tres componentes comunes** (ficha de edición, lista de tarjetas, plegado con señal): abarata TRE-22 y Ajustes en torno a un tercio.
9. **TRE-21 · Ajustes** con índice fijo (decisión del 14/12 si no basta).

**De la decimocuarta auditoría** (`PROPUESTA_DECIMOCUARTA_AUDITORIA_2026-11-26.md`), sin rastro de haberse hecho en `PROJECT_STATE.md`:
10. **CAT-03 · Recibos y suscripciones en Movimientos** («una subida de más del 5 %»; «cargo nuevo que se repite tres meses»).
11. **CAT-10 · Partidas, la pantalla más leída**; **CAT-12 · reglas de clasificación en una hoja**; **CAT-13 · el nombre limpio del comercio**;
    **CAT-15 · medir la experiencia, no solo la función**. (CAT-04, 05, 08 y 09 tampoco aparecen: confirmar su estado antes de
    darlas por hechas o pendientes.)

**Decisiones pendientes del hogar:** D-N41, D-N43, D-N45 a D-N47, D-N52; DUO-05 rehecha, DUO-02 y UND-21; y **D-N61** (esta propuesta).

**Crédito (D-N60):**
12. «Lo hemos firmado» (PROJECT_STATE **561**), midiendo antes si la previsión lee contratos o partidas.
13. Pedir por escrito si el seguro de B es opcional, confirmar la finalidad de A y preguntar la comisión por cancelar (N4 las
    vuelve datos de la oferta; la pregunta al banco no espera a N4).
14. La captura de Deuda › Contratos (impagos): sin ella no se compara con «no pedir nada».

**Otros:** E10 (única entrega abierta del historial: falta la aceptación externa real de IA, hogar, push y PSD2); #702 (DS-0/DS-1,
otra sesión, debe renumerarse a PROJECT_STATE 560); rama sobrante `claude/barra-r2-safari` que borra el hogar.

## 4. Orden recomendado y la decisión que se pide

| Orden | Propuesta | Por qué ahí | Depende de |
|---|---|---|---|
| 1 | **N4** (y enviar hoy la pregunta al banco) | Es lo único con una decisión de dinero en curso; lo demás es comodidad | Nada |
| 2 | **N1** | Lo que ha enseñado la captura; barato si se mide primero | Medir claves compartidas con datos reales |
| 3 | **N2** | Cierra el círculo del cierre; reutiliza la hoja de 2027 | Un cierre más para tener tendencia |
| 4 | **N3** | La mayor brecha frente al PDF, pero la más cara y la que choca con #702 | #702 fusionado; idealmente TRE-23 y NTC-05 |

**D-N61 (se pide):** (a) ¿Se aprueban N1 a N4, y en ese orden? (b) ¿Se levanta la regla 8 para otra tanda, o se mantiene?
(c) Si el hogar quiere ver diseño ya, el siguiente PR de diseño más seguro es **N1** (un fichero, sin tocar los tokens de #702);
N3 espera.

## 5. Lo que cuestionaría

- **Construir más pantallas no es lo que atasca la app.** Con los datos de noviembre, el atasco de Clasificar está en las
  *propuestas* (0 grupos de confianza alta, 5 de 7 sin propuesta; `ESTADO.md` §8 paso 6), no en la interfaz. N1 ataca justo eso en
  Cierre: menos filas, la misma decisión. N3 es la más vistosa y la que menos mueve el uso.
- **El coste de cada PR es alto y subiendo:** un CI de 73 a 98 minutos, y `main` ya cayó dos veces en Safari con R2. Cuatro
  propuestas son cuatro PR de hora y media cada uno; conviene agrupar N1 y N2 (misma pantalla) solo si la prueba es una.
- **El crédito se decide fuera de la app.** La mejor mejora disponible hoy son dos correos al banco. N4 es útil porque deja
  constancia, pero no sustituye a pedir las respuestas.
- **Un error mío, a la vista:** cancelé un CI de #706 a los 52 minutos creyéndolo colgado; los runs normales duran hora y media.
  Costó unos 55 minutos y nada más, pero fue mala lectura: ya está anotado el rango real (73-98 min).

## 6. Segunda tanda del 28/11 (tarde): diez propuestas más, N5 a N14

> **Estado:** propuesta, a la espera de **D-N62**. No toca código. **La regla 8 queda levantada** por el hogar el 28/11 por la tarde
> («a partir de ahora serán siempre 10 propuestas por sesión»): es **D-N61 (b)**. D-N61 (a), aprobar N1-N4 y su orden, sigue
> pendiente. Antes de escribir cada propuesta se buscó en el código y en el inventario de capacidades (`docs/gobierno/capacidades.json`,
> 100 capacidades), y se descartaron las que ya existen: el buscador ⌘K (E17), «¿Me lo puedo permitir?» (UND-08), el gasto hormiga,
> el PDF pegado, el buzón por Compartir (XDA-02), los avisos al calendario (WP-32), la carta del mes (WP-29), el detector de
> suscripciones que suben (P8), el de renovaciones (A16-4) y la estacionalidad por categoría (ML-1, BUD-3; N9 la reutiliza). **D-N53** (no añadir superficie hasta el 14/1 sin una excepción del hogar)
> sigue abierta: cada propuesta dice qué pliega o retira y cuántos titulares añade, y las que añaden piden esa excepción de forma
> explícita.
>
> **Hallazgo transversal.** La app tiene 246 ficheros de código, 100 capacidades y 234 titulares visibles por defecto. Ya no le falta
> casi nada. Lo que tiene son **motores buenos enterrados**: el de suscripciones que suben (P8) y el de renovaciones (A16-4) solo
> se usan en Plan › Análisis, tres niveles por debajo. Por eso cuatro de las diez propuestas consisten en **sacar a la luz lo que ya
> está calculado**, y otras dos **quitan**.

### N5 · Clasificar › diccionario local de comercios para lo que nunca habéis clasificado (P1 · M, condicionada al 4/12)

**Problema (medido).** El atasco de Clasificar está en las **propuestas**, no en aceptarlas: en noviembre, 5 de 7 grupos sin propuesta y
0 de confianza alta (`ESTADO.md` §8, paso 6). Las cinco señales que existen (reglas del comercio, nombre de la partida, «como lo que
ya clasificasteis», recibo de cada mes y palabras) **necesitan historia del hogar**. Un comercio que aparece por primera vez, que es lo
normal al importar un mes nuevo o una cuenta nueva, no tiene ninguna. En el código no hay diccionario de comercios: «MERCADONA» solo
aparece en comentarios de ejemplo.

**Qué es.**
- Un motor puro, `canonical-comercios.js`, con un diccionario **local** (sin red, NTC-06) de unos 300 comercios y emisores habituales en
  España. Los agrupa por **tipo de gasto**, no por partida: supermercado, combustible, luz y gas, telefonía, seguros, farmacia,
  transporte, restauración, suscripciones digitales, impuestos municipales, financieras… Recoge también cómo los escribe el banco
  («MERCADONA S.A.», «COMPRA TARJ. MERCADONA 1234», «REPSOL E.S. 22.311»).
- Clasificar usa el tipo para **buscar la partida del hogar que encaja**, por nombre o por bloque («supermercado» lleva a la partida de
  alimentación que tengáis). La propone con **confianza baja o media, nunca alta**, y explica el porqué: «Mercadona es un
  supermercado; vuestra partida de supermercado es «Alimentación»». Si el hogar no tiene una partida de ese tipo, no propone ninguna:
  dice el tipo y ofrece «+ Nueva partida» con ese nombre.
- Es la **última** señal: va detrás de las cinco que existen y nunca pisa una regla ni lo aprendido del hogar. Al aceptarla se crea la
  regla de siempre, y desde ese momento el comercio ya tiene historia propia.

**Condición (P-C, medir antes).** Desde el 14/11 el medidor anota de qué tipo es cada grupo sin propuesta (`clasV2Tipo`: bizum,
transferencia, recibo, comercio o sin nombre). El 4/12 se decide con ese dato qué señal mejorar. **N5 solo compensa si «comercio» es el
tipo dominante.** Si lo son Bizum y transferencias (pagos a personas), un diccionario no ayuda.

**Referencia.** `Clasificar.png`: el mismo hueco para la propuesta, la confianza y el porqué. **Titulares:** 0.

**Riesgos.** Un diccionario envejece y tiene sesgo: recoge las grandes cadenas y no el comercio de barrio. Por eso va con confianza
baja o media y como última señal. Hay que evitar falsos positivos con palabras corrientes («SOL», «DIA», que además es un
supermercado). El diccionario va al repositorio público, pero solo lleva nombres de comercios.

**Pruebas y medida.** Unitarias del emparejado y del orden de las señales; e2e a 390 px `@safari` y a 1440 px. Se mide cuántos grupos
quedan sin propuesta por tanda (hoy 5 de 7) y cuántas propuestas se aceptan tal cual. Si en dos cierres se aceptan tal cual menos del
30 %, se retira.

### N6 · Inversión › plegar Apalancamiento, Fiscal y Rebalanceo: −44 titulares de 234 (P2 · S)

**Problema (medido en `docs/gobierno/superficie.json`).** De los 234 titulares visibles por defecto en 32 rutas, **44 (el 19 %)** son de
tres pestañas de Inversión: **Apalancamiento con 29** (la segunda ruta más cargada de la app, tras Ajustes con 59), **Fiscal con 9** y
**Rebalanceo con 6**. Son herramientas para un inversor con cartera y margen. El hogar, en cambio, está **decidiendo un préstamo para
reunificar deudas** (traspaso §3 bis), y la propia app le recomienda «colchón primero» (D-N42).

**Qué es.** Inversión enseña por defecto Cartera y Jubilación. Las otras tres pasan a una línea plegada, «Herramientas avanzadas ·
apalancamiento, fiscalidad y rebalanceo», **con señal**: la línea avisa y se despliega sola si la cartera se ha desviado de su política
más de lo que marca el rebalanceo («la cartera se ha desviado 7 puntos»), o si es campaña de la renta (las fechas ya están en
`canonical-reminders.js`, tipo `fiscal`). **No se borra nada:** las tres vistas, su código y sus rutas siguen ahí (un marcador a
`#inversion-apalancamiento` sigue abriendo la vista).

**Referencia.** `PatrimonioDesktop.png` e `Inversion*.png`: el diseño no tiene pestaña de apalancamiento. Encaja con N3: el Resumen de
Patrimonio nacería ya sin ella. **Titulares:** −44 (de 234 a 190).

**Riesgos.** **Pliega pantallas en uso**, y CLAUDE.md pide consultarlo aunque el CI esté en verde: por eso es D-N62 (b). Su uso no está
instrumentado. Si el hogar prefiere decidir con datos, primero se instrumenta un mes y luego se pliega.

**Pruebas y medida.** La prueba XGO-01 comprueba que el inventario baja; e2e de que las tres rutas siguen abriendo; la señal de
rebalanceo, con desviación y sin ella; paridad con `?tema=clasico`, que no cambia. Se mide cuántas veces al mes se abre la línea
plegada.

### N7 · El CI en paralelo: de 73-98 minutos a unos 35 (P1 · S-M; no es una pantalla, pero es lo que más frena todo lo demás)

**Problema (medido en el run 1644 de #707).** Todo va en **un único trabajo `verify`, en serie**:

| Paso | Minutos |
|---|---|
| `npm run verify` | 1 |
| Lighthouse | 1 |
| Desbordamiento móvil | 4 |
| **e2e** | **55** |
| **axe** | **29** |
| Pantallas y presupuesto de carga | 1 |
| **Safari**, al final de todo | **19** |
| **Total, de 15:56 a 17:47** | **111** |

Playwright está con `fullyParallel: false`, y **304 de las 399 pruebas viven en un solo fichero** (`qa1-flujos-completos.spec.cjs`). Por
eso corren en un solo proceso, aunque el ejecutor tenga varios núcleos. Cada PR espera casi dos horas, y un fallo de Safari no se ve
hasta el final. El flujo tiene `cancel-in-progress: true`, así que un push durante el CI lo reinicia de cero (eso es lo que obligó a
abrir la rama aparte del traspaso).

**Qué es.** Sin tocar una sola prueba ni bajar ninguna exigencia:
1. **Trabajos paralelos con `needs:`.** (a) `verify`, Lighthouse, desbordamiento y carga, unos 7 minutos; (b) e2e en Chromium;
   (c) axe; (d) Safari. El despliegue sigue esperando a **los cuatro** en verde: nada llega a `main` sin pasarlo todo.
2. **`--shard` en dos o tres trozos** dentro de (b) y (c). Para que repartir sirva con un fichero de 304 pruebas, ese fichero tiene que
   admitir paralelo (`test.describe.configure({ mode: "parallel" })`). **Antes, medir (P-C):** correrlo en local con `--workers=2` y
   `--repeat-each=2` para ver si alguna prueba depende del orden o del estado de otra. Las que dependan, se arreglan o se agrupan en un
   `describe` en serie.
3. Las trazas de los fallos (#520) se suben por trabajo, con el nombre del trozo.

**Retira.** Tiempo: de unos 100 minutos a unos 30-35, lo que tarde el trozo más largo. Y Safari deja de ir el último: si falla, se sabe
hacia el minuto 20.

**Riesgos.** En total se gastan más minutos de ejecutor (en un repositorio público no cuestan; en uno privado consumen cuota). Habrá
pruebas que hoy pasan solo por el orden en que corren: el paso 2 sirve para encontrarlas. Hay que adaptar
`tests/ci-informe-playwright.test.cjs`, que lee el flujo. Si el primer CI en paralelo falla por el propio reparto, se vuelve al flujo
en serie dentro del mismo PR. **Titulares:** 0.

**Pruebas y medida.** Se comparan los recuentos (las mismas 399 pruebas con el mismo resultado). Se mide la duración del CI en los
cinco PR siguientes.

### N8 · «Lo que os deben»: gastos adelantados y reembolsos (P1 · M)

**Problema.** No existe: el código no tiene nada de reembolsos ni de «nos deben». Un hogar adelanta dinero a menudo: la consulta médica
que reembolsa el seguro, el viaje de empresa que paga la nómina siguiente, la parte de una cena que alguien devolverá por Bizum o el
préstamo a un familiar. Hoy ese cargo cuenta como **gasto real** en su partida, y la devolución entra después como un ingreso suelto que
hay que clasificar. Las dos cifras salen mal: el gasto del mes queda inflado y el ingreso aparece de la nada. Cierre se ve peor de lo que
es, y la previsión no sabe que ese dinero va a volver.

**Qué es.**
- En la **ficha de un movimiento**, junto a «Dividir»: «Lo adelantamos: nos lo devuelven». Se indica quién lo devuelve (texto libre:
  «Sanitas», «la empresa», «Marta») y cuándo, aproximadamente. Se puede marcar todo el importe o solo una parte (la parte de la cena).
- Lo marcado **sale del gasto real de su partida** y pasa a «Por cobrar». **La previsión cuenta con ese dinero en su fecha**, como un
  cobro esperado de los que ya pregunta la bandeja (WP-14).
- **Cuando llega la devolución**, la bandeja de Movimientos propone emparejarla, igual que hoy propone las parejas de traspasos
  (DAT-05): mismo importe o parecido, ± 60 días. Se confirma con un toque.
- Una línea en Hoy › Mes, plegada si no hay nada: «Os deben 214 € (3)». Si algo pasa 30 días de su fecha, se dice.

**Referencia.** La ficha (`Movimientos.png`, panel de detalle) y la tarjeta de traspasos de la bandeja, de la que copia el aspecto.
**Titulares:** +1, plegado si está vacío (pide excepción a D-N53).

**Riesgos.** Cambia cómo cuenta el real, y Cierre tiene que tratar «por cobrar» como un traspaso, no como un gasto. Es el mismo problema
que se resolvió con D-N59 al repartir pagos. Hay que decidir si se hace en el análisis o también en Cierre: la recomendación es
**también en Cierre**, porque aquí el dinero sí vuelve. Lo que no se cobra nunca se pasa a gasto con un toque, «Ya no lo esperamos».

**Pruebas y medida.** Unitaria del emparejado; e2e de marcar, recibir y emparejar a 390 px `@safari`; Cierre con un adelanto sin cobrar.
Se mide el importe pendiente y los días hasta cobrar.

### N9 · «El año pasado, este mes»: lo que llega cada año y no está en el plan (P1 · S-M)

**Problema.** El Mapa de pagos solo conoce los pagos que el hogar ha marcado «cada N meses» en la ficha. Lo que nadie ha marcado (el
IBI, la revisión del coche, los regalos de Navidad, la matrícula, la cuota anual de un colegio profesional) vuelve a sorprender cada año.
**Lo que ya existe, y por qué no basta:** la estacionalidad está modelada **por categoría**. Lo hacen
`canonical-budget-forecast-category.js` y la tarjeta «Patrones estacionales» (ML-1) de Plan › Presupuesto del mes («vuestros julios
gastan un 15 % más»), y BUD-3 añade presupuestos anuales para seguros e impuestos. Pero nada baja al **cargo concreto**: qué recibo, de
quién y por cuánto, en el **Plan › Mes nuevo** del mes siguiente y con una acción. Un porcentaje por categoría no dice «el IBI
vuelve en diciembre». La app tiene ya **13 meses de movimientos** (101 grupos en el primer cierre). La nota del hogar a P1 (19/10) lo
pedía: «estimar con el histórico del mismo mes del año anterior». **N9 reutiliza esos motores**: no crea un cálculo de estacionalidad
nuevo, solo lo baja a cargos y lo pone donde se planifica.

**Qué es.** En **Plan › Mes del mes siguiente** (y en «Preparar el plan», CAT-11): «En diciembre de 2025 pagasteis esto y no está
en el plan». Es una lista de los cargos de ese mes del año anterior que no tienen partida con previsto en el mes que viene, o que la
superan, ordenados por importe. Cada uno lleva dos opciones: «Ponerlo en el plan» (previsto, con «Qué ocurrirá») o «Fue una vez»
(no vuelve a preguntar).

**Referencia.** El patrón de la comprobación 3 de `CierreDesktop.png` (filas con su acción). Encaja con N2: es la otra mitad de
«ajustar el mes siguiente con lo aprendido». **Titulares:** +1 en Plan › Mes, plegado si está vacío.

**Riesgos.** Con un solo año de historia no se distingue «cada año» de «una vez»: por eso existe «Fue una vez» y no se añade nada solo.
Diciembre es el peor mes para equivocarse y también el más útil: **hay que hacerla antes del 1/12 para que llegue a tiempo**.

**Pruebas y medida.** Unitaria (mes del año anterior, con y sin partida, y lo que ya está previsto); e2e a 390 px `@safari`. Se mide
cuántos cargos se meten en el plan y cuánto se desvía diciembre frente a noviembre.

### N10 · Deuda › Préstamo › «Lo que el banco os va a mirar»: vuestra solvencia antes de pedirlo (P1 · S-M)

**Problema.** El hogar va a pedir 18.000 € (traspaso §3 bis). El banco aprobará o no, y fijará el tipo, mirando tres cosas: **ratio de
endeudamiento** (cuotas entre ingresos netos; la referencia habitual es no pasar del 35-40 %), **ingresos estables** y **CIRBE**. La
app calcula las tres, pero repartidas: la capacidad de endeudamiento es una línea de la cabecera de Contratos (TRE-D5b), la CIRBE es
otra pestaña y las nóminas están en Fiscal. **Nadie le ha puesto al hogar las tres juntas antes de entrar en el banco**, ni el antes y
el después con cada oferta.

**Qué es.** En Deuda › Ofertas › Préstamo, un bloque plegado:
- **Ratio de endeudamiento hoy → con A → con B**, en una barra con la referencia del 35 %. Cancelar deudas con el préstamo puede
  **bajar** el ratio aunque se pida más.
- **Ingresos que cuentan:** las nóminas de los últimos tres meses (ya están en «Nóminas y retenciones»).
- **CIRBE:** si está conciliada y qué contratos verá el banco, incluidos los que estén en impago.
- **«Imprimir para el banco»:** una página limpia con esas tres cifras, lista para guardar en PDF desde el navegador, sin cuentas ni
  conceptos. Ocultar cifras (UND-17) no afecta al impreso.

**Referencia.** `DeudaTREOfertas.png` (la bandeja con su veredicto); la barra es la de deuda frente a activos de `PatrimonioDesktop.png`.
**Titulares:** +1, plegado (pide excepción a D-N53, ligada a una decisión de dinero en curso).

**Riesgos.** El 35 % es una referencia, no una norma: cada banco tiene la suya, y la pantalla tiene que decirlo. Si hay impagos en la
CIRBE, esta pantalla lo enseña antes que el banco, que es justo para lo que sirve, pero hay que contarlo con tacto.

**Pruebas y medida.** Unitaria del ratio con y sin las deudas que se cancelan; e2e a 390 px `@safari`; prueba de que lo impreso no lleva
conceptos. Se mide si se usa antes de firmar.

### N11 · Movimientos › «Buscar y sumar»: cada búsqueda responde cuánto (P1 · S)

**Problema (medido en `views/movimientos-v2.js`).** El buscador de Movimientos filtra, pero **no suma**. «¿Cuánto gastamos en
restaurantes este año?» o «¿cuánto nos ha costado el coche?» obligan a sumar a mano una lista de 40 en 40. Es la pregunta que más se
hace sobre los movimientos, y la respuesta está en los datos que la pantalla ya tiene filtrados.

**Qué es.** Cuando hay una búsqueda, una franja encima de la lista:
- **Total, número de movimientos y media al mes**, con el signo y el color de siempre (gasto en tinta, ingreso en verde).
- **Una barra pequeña por mes** (los últimos 12) para ver la tendencia, con el kit de gráficos de siempre (FX-11).
- **Acciones sobre el resultado:** «Asignar todos a una partida» (la asignación en bloque que ya existe, con «Elegir partida» de P2) y
  «Crear regla de palabras con esta búsqueda» (CLA-01).
- Filtro de fechas rápido: este mes · este año · 12 meses · todo.

**Referencia.** `Movimientos.png` / `MovimientosDesktop.png`: la cabecera con buscar; la franja copia el aspecto de la cifra de la
bandeja. **Titulares:** 0 (solo aparece mientras hay una búsqueda).

**Riesgos.** Buscar «luz» también encuentra «Luz Marina» por Bizum: el total enseña cuántos movimientos suma, y la lista sigue
debajo para comprobarlo. Rendimiento: con miles de movimientos, sumar al teclear necesita un pequeño retardo (*debounce*).

**Pruebas y medida.** Unitaria de la suma (signos, traspasos excluidos); e2e a 390 px `@safari` y 1440 px; axe de la franja. Se miden
las búsquedas con resultado por semana.

### N12 · «Vuestra inflación»: cuánto os ha subido la vida frente al IPC (P2 · S-M)

**Problema.** La app tiene el IPC con su fecha (`indices-referencia`), los reales de 13 meses por partida y el detector de suscripciones
que suben (P8), pero **no junta las tres cosas**. La pregunta «¿nos está subiendo la vida más que al resto?» tiene respuesta en los datos
y en ninguna pantalla. Además, saber qué partida se ha encarecido (supermercado, luz, seguros) es lo que lleva a actuar: cambiar de
tarifa o de seguro.

**Qué es.** En Plan › Análisis, y en el resumen del Cierre anual (N13):
- **La inflación del hogar:** cuánto cuestan las partidas de gasto recurrente este año frente al mismo periodo del anterior, partida a
  partida, comparado con el IPC general.
- **Las tres partidas que más han subido**, cada una con su porqué cuando se sabe: «El seguro pasó de X a Y €» (sale de P8; ejemplo de forma, no de cifra) o
  «Supermercado: más compras, mismo importe por compra» (frecuencia frente a importe).
- **Acción:** si es un recibo, «Marcar para comparar a la renovación», que lleva el aviso a A16-4 y al calendario (WP-32).

**Referencia.** Las filas de partidas de `PlanMes.png`, con la diferencia en azul o en rojo según la decisión 2. **Titulares:** +1, en
Análisis (pide excepción).

**Riesgos.** Comparar gasto no es comparar precios: si el gasto sube porque compráis más, eso no es inflación. Por eso se separa
frecuencia de importe medio, y la pantalla lo dice. Con menos de 12 meses de historia en una partida, no se compara.

**Pruebas y medida.** Unitaria (con y sin un año entero; frecuencia frente a precio). Se mide cuántas veces se marca algo para comparar.

### N13 · Cierre de diciembre › «2026 en una página» (P1 · M, con fecha: antes del 31/12)

**Problema.** El primer año con la app acaba en un mes. Existen la carta del mes (WP-29), el plan de 2027 hecho con lo real (CAT-11),
el patrimonio, la deuda reducida y el acierto de la previsión, pero **no hay ningún sitio donde se lea el año**. Es el momento en que
un hogar decide más (propósitos, presupuesto, deuda) y el que más motiva a seguir usando la app.

**Qué es.** Al firmar diciembre, o desde Cierre a partir del 1/1, **una sola página**:
- **Las cuatro cifras del año:** lo que entró, lo que salió, lo que ahorrasteis y cuánta deuda quitasteis, cada una frente al plan.
- **El año mes a mes** en una barra (ahorro o déficit de cada mes).
- **Lo que más pesó:** las tres partidas que más se desviaron (sale de las cartas de cada mes) y la inflación del hogar (N12).
- **Cómo de buena fue la previsión:** el acierto de caja medido (`acierto-caja`).
- **Lo que viene:** un enlace a «Preparar el plan de 2027» (CAT-11), que ya existe.
- Se guarda como la carta del mes, en la copia, y se puede imprimir.

**Referencia.** La carta del mes (WP-29) y la tarjeta de `CierreDesktop.png`. Reutiliza `canonical-month-letter.js` y no lleva motor
nuevo. **Titulares:** +1, solo en diciembre y enero.

**Riesgos.** Agosto y septiembre se cerraron con extracto (CIE-01) y octubre fue el primer cierre real: antes de esos meses, los datos
son más pobres. La página tiene que decir desde cuándo las cifras son firmes y no aparentar un año completo si no lo hay.

**Pruebas y medida.** Unitaria de la agregación (meses firmados frente a no firmados); e2e a 390 px `@safari`; impresión. Se mide si se
abre y si lleva a preparar 2027.

### N14 · «Sobres de evento»: Navidad, vacaciones, la boda de un primo (P2 · M)

**Problema.** Un evento cruza partidas: Navidad son regalos, comidas, viaje y ropa. El plan reparte por partidas, así que «¿cuánto nos
está costando la Navidad?» no tiene respuesta. Los «proyectos» que ya existen en la previsión (`Sin proyectos`, FX-50) son gastos
planificados grandes; **hay que comprobar antes si llevan su gasto real**. Si lo llevan, N14 se queda en poner la etiqueta desde la ficha.
Diciembre está a dos días.

**Qué es.**
- **Crear un sobre:** nombre, presupuesto y fechas («Navidad 2026, 1.200 €, del 1/12 al 7/1»).
- **Etiquetar movimientos** con el sobre desde la ficha, o en bloque desde «Buscar y sumar» (N11). La etiqueta **no cambia la
  partida**: el gasto sigue en «Regalos» o «Restaurantes». El sobre solo lo cuenta.
- **El sobre en Hoy › Mes** mientras dura: «Navidad: 640 € de 1.200 €, quedan 12 días». Al terminar, el resumen se guarda y el año que
  viene sirve de referencia: «La Navidad pasada fueron 1.430 €».

**Referencia.** La barra del mes de `Hoy.png` (gastado frente a previsto), a escala de sobre. **Titulares:** +1 mientras dura un sobre.

**Riesgos.** Es otra forma de mirar el gasto y puede confundir con las partidas. La regla tiene que ser muy clara: el sobre **cuenta**,
no **asigna**. Si se solapa con los proyectos de la previsión, se unifica en lugar de duplicar.

**Pruebas y medida.** Unitaria (el sobre no cambia ningún real de ninguna partida; la prueba compara la huella); e2e a 390 px `@safari`.
Se mide si se crea alguno y si se termina dentro del presupuesto.

### Orden recomendado y la decisión que se pide (D-N62)

| Orden | Propuesta | Por qué ahí | Fecha límite |
|---|---|---|---|
| 1 | **N7** · CI en paralelo | Abarata cada una de las demás (N1-N4 incluidas) y no toca la app | — |
| 2 | **N9** · el año pasado, este mes | Diciembre es el mes con más cargos anuales | **Antes del 1/12** |
| 3 | **N10** · lo que el banco os va a mirar | Va con la decisión del préstamo, en curso (junto a N4) | Antes de firmar |
| 4 | **N11** · buscar y sumar | Pequeña, sin titulares nuevos y la pregunta más frecuente | — |
| 5 | **N14** · sobres de evento | Navidad empieza ya, pero hay que medir antes los «proyectos» | Mejor antes del 15/12 |
| 6 | **N13** · 2026 en una página | Al firmar diciembre | Antes del 31/12 |
| 7 | **N8** · lo que os deben | Cambia cómo cuenta Cierre: se diseña con calma | — |
| 8 | **N6** · plegar Inversión avanzada | Necesita el sí del hogar (pliega lo que está en uso) | — |
| 9 | **N12** · vuestra inflación | Mejor con N13 y con un año entero de datos | Enero |
| 10 | **N5** · diccionario de comercios | Solo si el dato del 4/12 lo pide | 4/12 |

**Encaje con N1-N4 (D-N61 a):** N4 sigue primero, porque es la única con una decisión de dinero en curso, y N10 va con ella. N1 y N2
van detrás de N9, porque N9 es parte de «ajustar el mes siguiente».

**D-N62 (se pide):** (a) ¿se aprueban N5 a N14, y en este orden? (b) ¿se pliegan Apalancamiento, Fiscal y Rebalanceo (N6), o primero
se mide su uso un mes? (c) N8, N9, N10, N12, N13 y N14 añaden un titular cada una: ¿se aceptan como excepciones a D-N53?

### Lo que cuestionaría de la propia petición

- **Diez por sesión no casa con lo que se publica.** Cada PR cuesta casi dos horas de CI y hoy se publica una o dos cosas por sesión.
  Si cada sesión añade diez propuestas y cierra dos, el backlog crece en ocho por sesión. Ya hay 14 propuestas pendientes (N1 a N14)
  más el §3. Por eso **N7 va primero** y por eso propongo una regla de reposición: **cada sesión trae diez, pero al menos tres de ellas
  tienen que cerrar, plegar o retirar algo** (esta trae N6, N7 y N11, que no añade titulares).
- **El atasco de verdad son los datos, no las pantallas.** El 19/10, octubre tenía 0 movimientos. Las mejores funciones de esta lista
  (N9, N11, N12, N13) solo valen si los extractos llegan cada semana. Importar y el repaso semanal siguen siendo lo que más importa.
