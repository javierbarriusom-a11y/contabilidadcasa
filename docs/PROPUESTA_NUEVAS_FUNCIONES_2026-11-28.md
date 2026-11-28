# Propuesta · cuatro funciones nuevas y el backlog que se conserva (28/11/2026)

> **Estado:** propuesta, a la espera de **D-N61**. No toca código. Nace de la petición del hogar del 28/11
> («propón nuevas funcionalidades… mejora el diseño con las referencias del PDF») y de la captura de Cierre › Resolver diferencias.
> Referencias visuales: `docs/rediseno/referencias/png/` (el PDF «Finanzas Casa · Rediseño») y `docs/mockups/screens/4f-cierre-tareas.png`.

## 0. Cómo leerla

- **Son cuatro, no 6-10.** El prompt de arranque pide entre 6 y 10, pero la **regla 8** (D-N56 g, vigente) limita a cuatro por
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
