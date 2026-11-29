# Propuesta · nuevas funciones N15-N24 y el backlog que se conserva (29/11/2026)

> **Estado:** propuesta, a la espera de **D-N66**. No toca código. Sigue a la tanda N1-N14, cerrada y publicada el 29/11
> (#718 `c69fa8a` y #719 `732da10` fueron lo último). Regla vigente: diez propuestas por sesión (D-N61 b) y, de cada diez, **al menos
> tres cierran, pliegan o retiran algo** (D-N62 c). Aquí son **cuatro** (N16, N17, N18 y N23).
> Antes de escribir cada una se buscó en el código y en `docs/gobierno/capacidades.json`; lo que ya existe no se propone.

## 0. Análisis crítico: lo que veo antes de proponer nada

1. **Se ha construido mucho más deprisa de lo que se ha podido usar.** N1-N14 salieron en dos días. De esas catorce, N12 («Vuestra inflación»)
   no tiene meses que comparar hasta 2027, N13 solo sale en diciembre y enero, N2 necesita un cierre más para tener tendencia, N5 y N6 tienen
   reglas de retirada que se miden «en dos cierres». **Casi ninguna tiene aún una sola medida de uso.** El riesgo no es técnico: es
   acumular superficie que nadie ha mirado. Por eso la tanda lleva una propuesta (N17) cuya única función es mirarlo y retirar.
2. **El hogar son dos personas y una sola opera.** `docs/OLA2_HOY_Y_CONSULTA.md` lo dice desde septiembre: «una opera (intensa) y la otra
   solo consulta, y la que consulta usa Hoy como producto entero». Desde entonces Hoy ha ganado líneas de N8, N14, el repaso, FX-41 y la
   bandeja, y el **modo consulta (O2-4) sigue sin una sola línea de código** (se comprobó: nada en el repositorio fuera de su backlog). Cada
   mejora pensada para quien opera engorda la única pantalla que lee quien no opera. Es la brecha de producto más grande y no sale en ninguna
   auditoría de diseño, porque todas miden pantallas y no personas.
3. **Ajustes es el 31 % de lo que la app enseña.** `superficie.json`: 190 titulares visibles por defecto en 29 rutas, **59 en Ajustes** (la
   siguiente, Contratos, tiene 13). N6 quitó 44 de Inversión, pero Ajustes sigue ahí y cada función nueva con interruptor le añade filas.
4. **Se están acumulando fuentes de avisos que no se hablan.** Hoy tiene avisos de previsión (FX-41), cobros esperados, lo que os deben,
   eventos y el repaso; Cierre tiene los suyos; Movimientos tiene la bandeja; el calendario tiene recordatorios. No hay **un orden común ni un
   tope**: lo que decide qué ve el hogar primero es el orden en que se programó cada cosa.
5. **~~Sincronización entre dos móviles sin control de conflictos~~ (verificado el 29/11: era un falso positivo).** Lo leído al principio
   (`remote-save-queue.js`, `canonical-supabase-store.js`) no lo mostraba; el control está en otro sitio: la RPC de Supabase compara la
   revisión esperada (`p_expected_head_snapshot_id`, `supabase_schema.sql`), `app.js` lanza `REMOTE_WRITE_CONFLICT` y avisa «Otra sesión publicó
   cambios más recientes… tu versión local está a salvo», hay una bandeja durable de arranque que exige decidir, y restaurar una versión es una
   transacción con vista previa. Y `remote-save-queue.test.cjs` lo cubre. Lo único que queda es que el aviso dice «recarga» y no deja elegir
   por almacén; es una mejora pequeña, no un riesgo de datos.
6. **Frente a esto, el backlog de diseño pendiente es real y mayor de lo que parece:** R1 fase C, R4, TRE-22, TRE-21/23, CAT-07, CAT-03,
   CAT-10, CAT-12, CAT-13, CAT-15. La tanda anterior fue casi toda de «funciones» nuevas; los destinos Decidir e Inversión siguen sin portada.
7. **Una corrección a lo que podría proponerse por inercia:** quitar el tema clásico parece la forma de abaratar cada PR, pero **no lo es**:
   `ESTADO.md` §2 dice que v2 «solo cambia estilos y la Hoy», y solo 6 ficheros de prueba y 19 líneas de la e2e grande lo mencionan. El ahorro
   sería pequeño y el riesgo (retirar una pantalla en uso) grande. **No se propone.**
8. **Dos cosas que no haría:** una bóveda de documentos (pólizas, garantías: guardar papeles en una app local sin cifrado de extremo a
   extremo, con el código en un repositorio público, es la clase de idea que parece útil y no pasa NTC-06) y más funciones de Patrimonio
   antes de que el Resumen (N3, ya publicado) tenga un cierre más que enseñar.

## 1. Las diez

Convención: **P1/P2** por prioridad, **S/M/L** por tamaño (un PR cada una salvo que se diga), «titulares» = cambio en `superficie.json`.

### N15 · Hoy para quien solo consulta: el modo consulta, nivel 1 (P1 · M)

**Problema.** Quien no opera usa Hoy como producto entero y Hoy mide ~11.400 px en móvil (medido en septiembre; hoy es más). O2-4 está
diseñado y decidido en lo esencial (D4: solo nivel 1; D5: plegar el detalle) y **no existe**.

**Qué es.** Un interruptor **por dispositivo** («Verlo como consulta») que:
- Deja en Hoy **tres cosas**: la cifra de lo que se puede gastar, cómo va el mes y lo que *le toca a esta persona* (los avisos asignados a su
  titular, con la «Vista por titular» que ya existe).
- Oculta toda escritura (registrar, importar, clasificar, firmar), reutilizando «Modo reunión».
- Dice sin rodeos **«comodidad, no protección»**: no es un rol (el nivel 2 contradice OPT-22 y sigue sin recomendarse).
- Una **tarjeta de bienvenida** de una línea la primera vez, con el atajo para volver al modo completo.

**Referencia.** `Hoy.png` y la «Vista por titular»; la cascada de tres líneas de `OLA2_SUELO_Y_DISPONIBLE.md`.

**Pliega.** En ese dispositivo, todo salvo lo anterior. **Titulares:** 0 para el modo de siempre; el modo consulta enseña menos que él.

**Crítica y riesgos.** Hace falta preguntarle a la persona que consulta qué quiere ver: **no se puede diseñar por ella**. Es la propuesta más
importante de la lista y la única que depende de una conversación, no de código: antes del PR, una entrevista de diez minutos (su pregunta
número uno de cada visita). Si contesta algo que no está en Hoy, se cambia el plan.

**Pruebas y medida.** e2e a 390 px `@safari` (modo activado: ninguna acción de escritura alcanzable por foco ni por enlace); axe; guardián de
que no oculta avisos de caja rojos. Se mide: veces que abre Hoy esa persona y cuánto pasa antes de salir (medidor XGO-02, por dispositivo).

### N16 · ~~Una sola cola de avisos, con tope~~ · CERRADA SIN CONSTRUIR (29/11): ya existe

**Resultado de medir antes (P-C).** Hoy ya tiene el ordenador que se proponía: «Decidir esta semana» (`hoyV2Decisions`) junta el estado de la previsión y los avisos FX-41, los ordena de más a menos euros y corta en 3, y `decisionInboxItems()` es la bandeja común de seis fuentes. Lo que queda fuera (os deben, eventos) son líneas informativas y silenciosas cuando están vacías, no avisos que compitan. Un motor nuevo duplicaría lo que hay. El problema de fondo (Hoy es largo para quien solo consulta) lo resuelve **N15**, no una cola. Se conserva para N15: qué sale en la vista de consulta. *(Texto original, que sigue como historia:)*

#### N16 original

**Problema.** Ver crítica 4. Hoy, Cierre, Movimientos y el calendario tienen avisos distintos con orden propio.

**Qué es.** Un motor puro, `canonical-avisos.js`, que **recibe** los avisos que ya calculan los motores existentes (previsión, esperados,
adelantos vencidos, eventos que acaban, repaso, cierre pendiente) y los **ordena por dinero en juego y por plazo**, con un tope: Hoy enseña
**tres** y una línea «y 2 más» que abre la cola completa. Sin avisos, no ocupa nada. Cada aviso conserva su enlace de siempre.
**No crea avisos nuevos.**

**Pliega.** Las líneas sueltas de Hoy › Mes (Os deben, Eventos, esperados…) pasan a ser filas de la cola cuando hay más de tres; con menos,
se ven como hoy.

**Titulares:** 0 o negativo. **Crítica:** un tope esconde cosas; por eso la cola completa está a un toque y **un aviso de caja en rojo nunca
se queda fuera del tope**. Y exige que los motores acepten devolver su aviso en forma de dato (hoy algunos solo devuelven HTML): el primer
PR es medir cuáles.

**Pruebas y medida.** Unitaria del orden y del tope (el rojo siempre entra); e2e con seis avisos a la vez. Se mide cuántos avisos se
abren desde la cola frente a desde su línea suelta.

### N17 · Revisión de adopción del 14/1: qué se usó y qué se retira (P1 · S · retira)

**Problema.** Crítica 1: catorce funciones, nueve reglas de retirada repartidas por `PROJECT_STATE.md` («si en dos cierres… menos del
30 %», «si nadie lo pulsa en dos cierres, se retira»), ninguna leída por nadie salvo que alguien se acuerde.

**Qué es.** Una hoja en Ajustes › Uso de la app (donde ya vive el medidor, XGO-02) con **una fila por función de N1-N14**: su regla de
retirada tal como se escribió, lo medido y un veredicto sugerido («se usa», «sin uso: proponer plegar», «sin datos aún»). El 14/1 el hogar lo
decide de una vez y cada «retirar» es un PR aparte (plegar tras «Ver todo el detalle», nunca borrar: decisión 5 de `ESTADO.md` §3).

**Crítica.** **El medidor vive en el navegador de cada dispositivo** (decisión de septiembre), así que con dos móviles hay dos mitades de la
verdad. La hoja tiene que permitir **juntar las dos** (copiar el informe de un móvil y pegarlo en el otro) o el veredicto será de uno solo.
Y con un único cierre más (diciembre) habrá pocas medidas: la hoja debe decir «sin datos aún» sin forzar un veredicto, para no retirar por
falta de tiempo lo que no se ha podido usar.

**Pruebas y medida.** Unitaria por regla (con y sin datos); e2e de la hoja. Se mide cuántas funciones se plegan o retiran el 14/1.

### N18 · Ajustes: de 59 titulares a unos 25 (TRE-21 + TRE-23 · P1 · M · pliega)

**Problema.** Crítica 3. Ajustes es el 31 % de la superficie y tiene el índice largo que `AUDITORIA_DISENO` ya señalaba.

**Qué es.** Índice fijo a la izquierda (escritorio) y lista de grupos con resumen (móvil); **cada grupo muestra su estado en una línea**
(«Escenario: Base», «3 contratos», «Copia: hace 2 días») y se despliega con la ficha de edición común (TRE-23). Los interruptores de
«Funciones en prueba» y «Uso de la app» van al final. **Nada se borra**: cada fila actual sigue, un nivel más abajo.

**Referencia.** `AjustesDesktop.png` / `Ajustes.png` y la ficha de TRE-23 (que también abarata TRE-22).

**Pliega:** ~30 titulares (el límite exacto lo da el inventario). **Crítica:** es la pantalla que menos se mira hasta que hace falta, y
cambiarla de sitio sin aviso rompe la memoria muscular; por eso el buscador (⌘K) y los enlaces de otras pantallas a `#ajustes › …` no
cambian. Decisión del 14/12 prevista para TRE-21: esta propuesta la adelanta si el hogar quiere.

**Pruebas y medida.** XGO-01 (la base baja 30); e2e de que cada enlace profundo a Ajustes sigue abriendo su grupo; axe; `@safari`.

### N19 · Recibos y suscripciones en Movimientos, con la ficha del comercio (CAT-03 + CON-05 · P1 · M) · HECHA el 29/11 sin la ficha del comercio (ver PROJECT_STATE)

**Problema.** Está en el backlog desde el 26/11 y los motores ya existen enterrados (suscripciones que suben —P8—, renovaciones —A16-4—, y
desde N12 la frecuencia separada del importe por cargo), pero solo se ven en Plan › Análisis, tres niveles por debajo.

**Qué es.** En Movimientos, una pestaña/filtro «Recibos»: lo que se repite, con **su importe de cada mes**, y dos señales con umbral
(«subió más de un 5 % frente al anterior», «cargo nuevo que se repite tres meses»). Tocar un recibo abre **la ficha del comercio** (CON-05):
historial mes a mes (la barra de N11, reutilizada), qué partida lo recoge y sus movimientos. «Marcar para comparar a la renovación»
(A16-4), que N12 dejó para cuando hubiera partidas que suban, entra aquí.

**Referencia.** `Movimientos.png` (panel de detalle) y la tarjeta de «Buscar y sumar».

**Titulares:** +1 en Movimientos, bajo D-N62 como excepción. **Crítica:** con 13 meses de historia hay **pocos** recibos que ya hayan subido;
la primera versión será más útil como inventario («esto pagáis cada mes: 14 recibos, 612 €») que como alarma. Hay que decirlo así, no
vender una detección que aún no tiene de qué alimentarse.

**Pruebas y medida.** Unitarias de las dos señales (subida, cargo nuevo, un mes saltado); e2e `@safari`. Se mide cuántos recibos se abren y
si alguno acaba en «comparar a la renovación».

### N20 · «Lo que la app ha aprendido»: reglas y nombre limpio del comercio (CAT-12 + CAT-13 · P2 · M) · HECHA el 29/11 (solo el nombre limpio; ver PROJECT_STATE)

**Problema.** Tras N5 y N1 la app aprende más reglas (533 comercios de serie, reglas del hogar), pero **el banco sigue escribiendo
«COMPRA TARJ. MERCADONA 1234 08/11»** en cada fila y las reglas viven en una lista sin forma de entender su efecto. Sin ver lo aprendido,
el hogar no puede corregirlo, y un clasificador que no se puede auditar pierde confianza.

**Qué es.** (1) Una hoja de **reglas**: por regla, cuántos movimientos recoge, el último, y «Quitar» con su «Qué ocurrirá». (2) El **nombre
limpio** del comercio («Mercadona») en las listas, con el del banco a un toque, apoyado en el mismo diccionario de N5. Se **muestra**, no se
**reescribe**: el dato del banco no se toca (la huella de importación y los emparejados dependen de él).

**Comprobado el 29/11:** la lista de reglas por palabras ya está a la vista (`reglas-lista`, Movimientos). Queda solo el nombre limpio (S).

**Crítica.** El nombre limpio mejora lo que se lee y empeora lo que se busca si no se tiene cuidado: **la búsqueda debe encontrar por los dos
nombres**.

**Pruebas y medida.** Unitarias del nombre (con y sin diccionario); e2e de la búsqueda por ambos; `@safari`. Se mide cuántas reglas se
quitan o editan desde la hoja.

### N21 · El ritual de enero: poner el año al día (P1 · S-M · con fecha) · HECHA el 29/11 (tres pasos; ver PROJECT_STATE)

**Problema.** Todo lo anual cae a la vez entre el 1 y el 14/1 y hoy está en cuatro sitios distintos: subir el IPC apuntado (N12 lo compara),
revisar la subida de nómina, aplicar el plan de 2027 (CAT-11), revisar las cuotas que revisan su tipo (`revision-tipo`) y firmar diciembre.
Nada lo ordena.

**Qué es.** Una **lista guiada de cinco pasos**, solo visible del 1 al 14/1 (y desde el 20/12 si diciembre ya está cerrado), reutilizando la
guía del cierre (`guia-cierre`): 1. Firmar diciembre · 2. Apuntar el IPC de 2026 · 3. Subida de nómina y retenciones · 4. Aplicar el plan de
2027 (abre CAT-11) · 5. Ver «2026 en una página» (N13). Cada paso **ya existe**; la propuesta es su orden y su estado hecho/pendiente.

**Titulares:** +1 (en Cierre, con fecha de caducidad) bajo D-N62. **Crítica:** es poco más que un índice; su valor es que **el 14/1 el hogar
sabe si ha terminado el año o no**. Si en 2027 se sigue olvidando algún paso, se añade ese paso; no se inventan más. **Hay que decidirla
antes del 20/12** para que llegue a tiempo.

**Pruebas y medida.** e2e con la fecha fijada (fuera de ventana no sale); unitaria del estado de cada paso. Se mide pasos hechos el 14/1.

### N22 · Decidir › «El crédito, de punta a punta» (R4 · P2 · M-L)

**Problema.** El destino **Decidir** es el único que entra por Escenarios sin portada propia, y el hogar tiene una decisión de dinero
abierta (D-N63: «quiero poder comparar en la app»). Las piezas existen separadas: ofertas con veredicto provisional (N4), ratio de
endeudamiento (N10), plan óptimo de saldo y la proyección «Dentro de 10 años» (N3, WP-46).

**Qué es.** Un caso guiado, sin motor nuevo, que junta tres líneas **para cada alternativa** (no pedir nada · oferta A · oferta B):
**cuota total al mes**, **ratio de endeudamiento** y **patrimonio neto a 10 años** (la proyección de N3, con el calendario de cada
alternativa). Cada una con su estado «Firme / Provisional» (N4). La conclusión es la que ya calcula el veredicto: **no se elige por el
hogar** (D-N63) y el texto lo dice.

**Después, y solo si el hogar firma:** «Lo hemos firmado» (PROJECT_STATE 561): convierte la oferta elegida en contrato de deuda y plan,
**sin escribir nada hasta confirmar** (`A11-4`: ninguna acción financiera real se ejecuta sola).

**Crítica.** El hogar **no quiere decidir aún** y la comparación depende de tres respuestas del banco que todavía no están en la app
(seguro opcional, finalidad que cambia el TIN, comisión de cancelación). Construir la pantalla entera antes de tenerlas es construir sobre
supuestos; por eso va **después** de ellas, y «Lo hemos firmado» **no se construye hasta que haya firma**. La comparación con «no pedir
nada» necesita la captura de Deuda › Contratos (impagos): sin ella, esa columna sale incompleta y debe decirlo.

**Pruebas y medida.** Unitaria de las tres líneas por alternativa; e2e `@safari`. Se mide si el hogar la abre antes de decidir.

### N23 · El «+» central de la barra, con toques medidos (CAT-07 · P2 · M · retira) · HECHA el 29/11 como hoja «Añadir» fuera de la barra: medido, desde Hoy ya eran 4 toques; el diseño no trae «+» en la barra (ver PROJECT_STATE)

**Problema.** Apuntar un gasto es la acción más frecuente y la barra inferior del móvil (R2) no la lleva: el diseño la trae y se apartó por
D-N52 (pendiente). Hoy hay tres entradas de datos en el menú (`#data-entry`, `#update-data`, `#herramientas-datos`).

**Qué es.** Un «+» central con tres acciones: **Apuntar gasto**, **Importar extracto**, **Actualizar saldos**. Sale del menú lo que repite
(D-N52). **Medir antes y después los toques hasta apuntar un gasto desde Hoy** (CAT-15), que es la única métrica que justifica el cambio.

**Retira:** tres entradas del menú (D-N52), no las pantallas. **Crítica:** si apuntar un gasto ya cuesta pocos toques (el atajo de iPhone,
`atajo-iphone`, existe), el «+» es solo estética. Se mide **primero** (S) y se construye si el dato dice que sobra un toque.

**Pruebas y medida.** e2e de las tres acciones a 390 px `@safari`; XGO-01; toques antes/después.

### N24 · ~~Dos móviles, una verdad~~ · VERIFICADA Y CERRADA (29/11)

**Resultado.** La propuesta partía de que no había control de conflictos entre dispositivos. **Sí lo hay** (ver crítica 5): comparación de la
revisión en el servidor, aviso, bandeja durable y restauración transaccional, con pruebas. No se construye el «cambiado en otro dispositivo».
**Queda, como mejora menor y sin prioridad:** que el aviso de conflicto deje elegir «lo de aquí / lo de allí» en lugar de solo «recarga», y una
comprobación posterior al despliegue que abra la URL publicada y compruebe que la versión es la del commit (hoy se mira «Published
availability» a mano y #719 falló en `configure-pages` por la API de Pages). Esa comprobación es la única parte que se conserva (S).

**Lo que enseña, y lo digo porque era mi error:** una auditoría que mira tres ficheros y concluye «no hay control» se equivoca. La lección es
buscar el comportamiento (la prueba, el mensaje de error, la RPC) y no el nombre del módulo.

## 2. Orden recomendado y por qué

| Orden | Propuesta | Por qué ahí | Depende de |
|---|---|---|---|
| 1 | ~~N24~~ | Verificada: no hay pérdida; queda solo la comprobación posterior al despliegue (S) | Nada |
| 2 | ~~N21~~ | Hecha el 29/11 | — |
| 3 | **N15** | La brecha de producto mayor; empezar por la entrevista | Hablar con quien consulta |
| 4 | ~~N16~~ | Cerrada sin construir: «Decidir esta semana» ya hace eso | — |
| 5 | ~~N19~~ | Hecha el 29/11 (sin la ficha del comercio, CON-05) | — |
| 6 | ~~N20~~ | Hecha el 29/11 (solo el nombre limpio) | — |
| 7 | **N18** | Mayor reducción de superficie; la decisión del 14/12 | Opcional: TRE-23 |
| 8 | **N17** | Se hace el 14/1 con datos; antes no hay qué medir | Un cierre más |
| 9 | ~~N23~~ | Hecha el 29/11 (D-N52 aprobada) | — |
| 10 | **N22** | Espera a las respuestas del banco y a la firma | D-N63, N4 resuelto |

**Una nota sobre el ritmo.** Con D-N53 (sin superficie nueva hasta el 14/1) y la fecha de N17, esta tanda debería **cerrarse con menos
titulares de los que empieza**. De las diez, N15, N16, N18 y N23 reducen; N19, N21 y N22 añaden una línea cada una bajo D-N62.

## 3. Backlog que se conserva (no se pierde nada)

**De las tandas anteriores y no hecho:**
1. **P4 (b)** juntar las partidas sueltas (solo si el contador marca 5 o más; quita partidas: visto bueno del hogar).
2. **«¿Era de ago 26?»** en Registrar gasto: limitarlo al mes inmediatamente anterior.
3. **Unificar «+ Nueva partida»** (dos implementaciones), con DS-1 (#702).
4. **R1 fase C · Movimientos con su vista nueva** (el título sigue a 196/215 px del borde).
5. **CAT-07** (= N23) y **D-N52**.
6. **TRE-22 · Inversión** («¿Llegáis a vuestros objetivos?») y **TRE-23** (tres componentes comunes).
7. **R4 · Decidir** (= N22; el Taller; choque con D-N44 anotado).
8. **TRE-21 · Ajustes** (= N18), **CAT-10 · Partidas, la pantalla más leída**, **CAT-15 · medir la experiencia** (toques hasta apuntar un
   gasto, altura del título en las 52 pantallas), **CAT-14 · auditoría del «enganchar al pintar»** (confirmar su estado).
9. **CAT-03 + CON-05** (= N19), **CAT-12 + CAT-13** (= N20).
10. **O2-4 · modo consulta** (= N15; su backlog está en `BACKLOG_UX_OLAS.md` §2).
11. **De la tanda N1-N14, dicho en su día y sin hacer:** las dos acciones de «Buscar y sumar» (asignar todos a una partida; crear regla de
    palabras con la búsqueda); etiquetar eventos en bloque; «la Navidad pasada fueron…» (falta un año de datos); la medida de N5 (retirar si
    < 30 % tal cual en dos cierres).
12. **Crédito:** pedir por escrito al banco (seguro opcional en B, finalidad que cambia el TIN de A, comisión por cancelar), «Lo hemos firmado»
    (PROJECT_STATE 561) y la captura de Deuda › Contratos (impagos).
13. **Pendientes del hogar:** D-N41, D-N43, D-N45 a D-N47, D-N52; DUO-02 y UND-21; D-N66 (esta propuesta).
14. **Otros:** E10 (única entrega abierta del historial: falta la aceptación externa real de IA, hogar, push y PSD2); **#702** (otra sesión;
    chocará en `views/navegacion-v2.js` con N3 y deberá renumerarse a PROJECT_STATE 560); rama sobrante `claude/barra-r2-safari`, que borra
    el hogar.

## 4. D-N66: lo que se pide

(a) ¿Se aprueban N15-N24 y su orden? (b) **N24**: ¿se autoriza empezar por verificar, sin esperar a lo demás? (recomendado) (c) **N15**:
¿se acepta la entrevista previa a quien consulta, y que D4/D5 (solo nivel 1; plegar el detalle) siguen vigentes? (d) **N21**: ¿se decide antes
del 20/12? (e) **N23**: D-N52 (sacar del menú tres entradas), condicionada a la medida de toques. (f) **N22**: ¿se confirma que no se construye
«Lo hemos firmado» hasta que haya firma?

## 5. Lo que cuestionaría de la propia lista

- **N21 y N17 son las menos vistosas y las que más probabilidad tienen de ser las más útiles**: una es un índice con fecha y la otra una hoja
  que dice «esto no se usa». Si el hogar prefiere ver pantallas nuevas, N22 y N19 son las que se ven; **no son las que más mueven el uso**.
- **N24 puede resultar un falso positivo** (no vi el control de conflictos; puede estar en otro fichero). Es barato comprobarlo y caro no
  hacerlo, y por eso va primera.
- **Sin una entrevista a quien consulta, N15 es una hipótesis mía.** Un consultor diría que el requisito de la solución es hablar con el usuario
  que no opera: aquí es la propia persona del hogar.
- **El ritmo de publicación (catorce funciones en dos días) ha sido posible gracias a un CI de ~20 minutos (N7) y a un `app.js` fijado en su
  techo (ARQ-4).** Ninguno de los dos protege contra construir lo que nadie usa; solo N17 lo hace.
