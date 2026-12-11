# Diez funcionalidades nuevas, N128-N137 (tanda del 17/12/2026, adelantada al 10/12)

> **Solo documentación.** Es la tanda semanal que tocaba el **17/12** (D-N88 b; la semana se cuenta desde el 10/12), **hecha ya por petición del hogar** el
> 10/12 por la noche. Sigue a N118-N127 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-10_N118-N127.md`). Siguen vigentes la congelación D-N74 (regla E1: nada
> nuevo se construye sin el «sí» del hogar) y D-N87 (lo nuevo va **solo con `?v3=1`**: el 12/12 se enseña la app de siempre). Antes de proponer se han
> repasado N1-N127, las 120 capacidades de `docs/gobierno/capacidades.json` y el código de lo construido hoy (N75). Donde una idea toca algo que ya
> existe, se dice y se propone como mejora de eso. **La siguiente tanda (N138-N147) toca el 24/12.**

## 0. Análisis crítico (con lo que se ha medido hoy)

1. **No hay datos nuevos desde la tanda de la mañana, y lo digo antes de proponer.** Entre N118-N127 y esta tanda el hogar no ha usado nada nuevo: lo único
   que ha cambiado en la app es lo que he construido yo (N75). Adelantar una tanda semanal no la hace mejor informada, solo más temprana; y en «Después de
   enseñarla» hay ya **unas 50 propuestas** esperando. Por eso esta tanda está **anclada en lo que acabo de construir y en lo que me falta de ello**, y
   aun así **mi voto es que solo N129 y N133 merezcan empezarse ya** (ninguna cambia lo que se enseña).
2. **N75 salió con tres huecos que debo decir antes de que los encuentre el hogar.** (a) **No tiene estado «calculando»**: la simulación corre en el
   mismo pintado y cuesta lo que cuesta el motor; en el ordenador es imperceptible, **en un iPhone no está medido**. (b) **Mide el total de liquidez, no la
   cuenta corriente**, que es donde de verdad se «rompe el suelo». (c) **Está probada con un caso** (un cambio sobre datos de demostración): la promesa
   «lo que veis es lo que pasa al aplicar» no está probada como propiedad. N128, N129 y N133 son estos tres huecos.
3. **Ya hay dos maneras de pedir confirmación cuando algo rompe un suelo, y la segunda la he añadido yo.** El único `window.confirm` nativo que queda en
   `app.js` (línea ~28968: «La reserva queda por debajo del mínimo… ¿Seguro?», al consolidar) y el «segundo toque» de N75. Y hay **cinco** patrones de
   «Deshacer» distintos (`data-prevision-v2-variable-deshacer`, `…-ajuste-…`, `data-imp-v2-…`, `data-clas-v2-…`, `data-cierre-por-clasificar-…`), los de
   Previsión «hasta recargar». Cada uno tiene sentido por separado; juntos, el hogar aprende cinco gestos. **N135.**
4. **`?v3=1` está dejando de ser una bandera y empieza a ser una segunda app.** Tras la bandera hay ya N98-N106 y N75, y se siguen añadiendo (D-N87: «todo lo
   nuevo, solo con `?v3=1`»). Nadie ha dicho **cuándo ni cómo algo sale de ahí**. Sin criterio, lo que se enseña a la segunda persona y lo que se prueba en CI
   divergen en silencio, y el día que se «gradúe» habrá que probar diez cosas a la vez. N17 (14/1) mira qué se usa, no qué se gradúa. **N137.**
5. **La previsión sigue siendo una foto que el hogar no puede interrogar.** Con N75 ya se puede preguntar «¿y si aplico esto?»; todavía **no** se puede
   preguntar «¿qué ha cambiado desde ayer?», «¿qué partida pesa más en el punto más bajo?» ni «¿qué cargo me conviene mover?». Son tres preguntas que un
   hogar hace con el mismo motor que ya existe. **N130, N131, N132.**
6. **Lo que descarto antes de proponerlo:** «cada gráfico con su cuadro de datos». Hay solo 3 `<svg>` en `app.js` y todos llevan `role="img"` con `aria-label`;
   el hueco real es de VoiceOver, que mide N124, no de código. «Calendario visual de la Agenda» ya está descartado (N83).
7. **Crítica a mis propias propuestas.** N132 y N131 son las más ambiciosas y las que más pueden **equivocarse con aplomo**: un optimizador que dice «mueve
   este cargo al día 8» sobre una previsión con el cobro de febrero incierto es un consejo con la apariencia de un cálculo. Las dejo con un voto bajo y
   con una condición (N133 y la precedencia de fechas de D-N90 b). N137 es la más aburrida y la que más evita que todo se estropee en enero.

## 1. Resumen

| # | Sección | Idea | Tipo | Voto |
|---|---|---|---|---|
| N128 | Previsión | La vista previa del suelo, en todos los cambios y también sobre la cuenta corriente | Mejora de N75 | P1, tras ver N75 en uso |
| N129 | Calidad (sin pantalla) | Prueba de promesa: lo que se promete es lo que pasa | Calidad | **P1, ya** |
| N130 | Hoy / Previsión | Desde la última vez: qué ha movido el punto más bajo | Novedad | P2 |
| N131 | Previsión | Qué mueve el punto más bajo: las cinco partidas que más pesan | Novedad | P2, tras N133 |
| N132 | Previsión / Agenda | El día que más ayuda mover un cargo | Mejora de «Cambiar día del recibo» | P3, con condición |
| N133 | Informe de N26 | Lo que tarda el motor, medido en el dispositivo | Medida | **P1, ya** |
| N134 | Registrar › Importar | «Qué cambia» antes de importar, con el saldo y la cobertura | Mejora de lo existente | P2 |
| N135 | Toda la app | Una sola manera de confirmar un cambio peligroso | Unifica y retira | P2 |
| N136 | Registrar / Móvil | Retomar donde lo dejasteis (borrador del gasto a medias) | UX móvil | P2, tras medir |
| N137 | Ajustes › Funciones en prueba | Graduar lo que está tras `?v3=1`: criterio y una sola puerta | Gobierno | P2, antes del 14/1 |

## 2. Las diez

### N128 · La vista previa del suelo, en todos los cambios, y sobre la cuenta corriente (mejora de N75) · P1 · M · solo con `?v3=1`

> **HECHA el 11/12** («Construye N128 ya»): cuenta corriente aparte y «Usar el día N». «Apartar» no cambia la previsión (solo la medición): sin vista previa. Ver `PROJECT_STATE.md` 11/12.

- **Problema.** N75 existe en dos de los botones que cambian la previsión («Usar lo medido» y «Ajustar 12 meses»). Quedan **«Ajustar»**, **«Usar el día N»**,
  **«Apartar»** y la futura **«+ Movimiento previsto»** (N72), que cambian el mismo plan sin avisar del efecto; y mide el **total de liquidez**, no la cuenta
  corriente, donde el hogar siente el suelo.
- **Diseño.** Un único componente («Qué pasará con el suelo») que recibe una lista de cambios y devuelve la tabla Ahora / Después / Diferencia que ya
  existe, **con una segunda fila** «Cuenta corriente, lo más bajo» cuando hay suelo de cuenta corriente. Estados: vacío (sin cambios, no se pinta), **calculando**
  (N133; hoy falta), sin datos (lo dice y no bloquea), verde/ámbar/rojo con icono. 390 px: dos filas × tres columnas, la misma tabla; teclado: el botón de
  «Aplicar» sigue siendo el primero en el orden de foco y el segundo toque conserva el foco (ya probado en N75).
- **Retira o pliega.** Retira los cuatro «Aplicar» sin vista previa; pliega la lógica en `previsionV2VistaPrevia` en un solo lugar.
- **Dependencias.** N75 en uso una semana; N133 (estado «calculando»); el «sí» del hogar a cada freno que puso sobre esos botones (hoja del 10/12).
- **Riesgo.** Medio. Cada flujo nuevo es otro `try/finally` sobre `seriesOverrides`: **se prueba cada uno con N129** antes de enchufarlo. La cuenta corriente
  exige un segundo recorrido del motor por cambio.
- **Voto propio.** **P1, pero no antes de ver N75 en uso.** Si el hogar no abre «Usar lo medido» en dos semanas, no tiene sentido extenderla.

### N129 · Prueba de promesa: lo que se promete es lo que pasa · P1 · S · sin UI

> **HECHA el 10/12** («Construye N129 y N133 ya»): barrido e2e de 18 cambios en `qa1-flujos-completos.spec.cjs`. Ver `PROJECT_STATE.md` 10/12 (7).

- **Problema.** N75 promete un «después» antes de aplicar. Hoy lo prueba **un** caso en un navegador. Si mañana alguien cambia el motor, un redondeo o el orden
  de dos ajustes, la promesa se rompe y **la pantalla seguirá enseñando una cifra verde que ya no es verdad**: es el peor error posible de una vista
  previa, porque da confianza.
- **Diseño.** Una prueba (`tests/…spec.cjs`, en el proyecto que corre el CI) con el hogar sintético de N27: para cada flujo con vista previa y **N cambios
  semilla** (importe arriba, importe abajo, 12 meses, meses sueltos, suelo enorme, suelo cero) comprueba (1) «después» prometido = punto más bajo real tras
  aplicar, tolerancia 1 €, y misma fecha; (2) tras «Deshacer», `seriesOverrides` y las filas diarias vuelven **idénticos** (por JSON); (3) una simulación que
  falla (se fuerza con un motor roto) **no cambia nada**. Salida legible: «Usar lo medido, caso suelo-enorme: prometió 6.272 €, dio 6.301 €».
- **Retira o pliega.** Sustituye la comprobación puntual del e2e de N75 por el barrido; es la contrapartida de N121 (cifras gemelas entre pantallas) para
  **entre simulación y realidad**.
- **Dependencias.** N75, N27. Tiene que añadirse al `testMatch` o dentro de `qa1-flujos-completos.spec.cjs` (un fichero nuevo no corre en el CI).
- **Riesgo.** Bajo: no toca la app. Coste: unos minutos más de CI (cada caso arranca el motor varias veces).
- **Voto propio.** **P1, ya.** Es lo único de la tanda que **protege lo que ya está construido** sin cambiar nada de lo que se enseña.

### N130 · Desde la última vez: qué ha movido el punto más bajo · P2 · M · solo con `?v3=1`

- **Problema.** Hoy el hogar ve el punto más bajo de **ahora**. Lo que más pregunta una persona al volver, no es «cuánto», sino «¿ha cambiado?». Hoy esa
  pregunta se contesta a ojo, y un cambio de 600 € en el punto más bajo por un extracto nuevo **no deja huella**.
- **Diseño.** Al cerrar la app (o al abrirla, sin esperar a cerrar) se guarda una **instantánea mínima** (punto más bajo, su fecha, saldo a 12 meses, huella
  de datos `monthlyFingerprint`) en el dispositivo. En Previsión y en Hoy, **una línea** bajo la cifra: «Desde el martes: el punto más bajo ha subido 420 €
  (entró un extracto, 2 ajustes aplicados)». Toca → una hoja con los **sucesos entre las dos fotos** (importaciones y ajustes, de N98 «Qué he cambiado») y las dos
  cifras. Estados: primera vez («aún no hay con qué comparar»), sin cambios (la línea no sale), instantánea muy vieja (> 30 días: «hace mucho»).
  **No reparte la diferencia entre causas** (reconstruirlo exigiría reproducir el motor por cada suceso): enseña la diferencia y **lista** lo que ocurrió.
- **Retira o pliega.** Sustituye las comparaciones sueltas de «lo que cambió» dispersas por pantallas; no añade una pestaña.
- **Dependencias.** N98 (hecha), N76 (libro de ajustes, para los ajustes persistentes), la huella de datos del motor.
- **Riesgo.** Medio: una línea que dice «ha subido» sobre una causa equivocada es peor que no decirlo; por eso no atribuye. Privacidad: la instantánea son
  cuatro números y una huella, local.
- **Voto propio.** **P2.** Responde a una pregunta real; no es urgente y necesita N76.

### N131 · Qué mueve el punto más bajo: las cinco partidas que más pesan · P2 · M · solo con `?v3=1`

- **Problema.** El hogar ajusta partidas a ojo. Nadie sabe **cuáles de las 40 o 60 partidas** deciden el punto más bajo; un ajuste del 20 % en una partida
  de 30 €/mes no cambia nada y consume la atención que merece la hipoteca o la extra de impuestos.
- **Diseño.** Plan › Previsión › debajo de «¿Llego?»: «Lo que más pesa en vuestro punto más bajo» con **cinco filas** (partida, cuánto sube el punto más bajo
  si esa partida fuera un 10 % menor, y un botón «Ajustar» que abre el flujo ya existente con **su** vista previa de N75). Se calcula con el motor (una
  simulación por partida, la misma de N75) y **solo bajo demanda** («Calcular», con barra de progreso y cancelar). Estados: sin ejecución diaria → no sale;
  cálculo largo → progreso; partidas sin efecto → «ninguna pesa más de 50 €». 390 px: lista de cinco con el importe a la derecha; teclado: orden natural.
- **Retira o pliega.** Sustituye parte de «pruebas de estrés» para el caso «¿qué ajusto?»; no retira nada hoy.
- **Dependencias.** **N133 primero**: con 60 partidas son 60 simulaciones y no sabemos lo que cuesta cada una en un iPhone. N75.
- **Riesgo.** Medio-alto en coste de cálculo; bajo en datos (no escribe). Riesgo de producto: «el 10 %» es arbitrario; se enseña **como orden de peso, no como
  consejo**.
- **Voto propio.** **P2, tras N133.** Si N133 dice que cuesta más de ~2 s por partida en el iPhone, se descarta o se limita a las 15 mayores.

### N132 · El día que más ayuda mover un cargo (mejora de «Cambiar día del recibo») · P3 · M-L · solo con `?v3=1`

- **Problema.** Muchos cargos domiciliados se pueden mover (`cambiar-dia-recibo` ya existe), pero el hogar solo lo hace cuando algo duele. Un cargo de 480 € el
  día 3, justo antes de que entre la nómina el 5, es el punto más bajo **por una fecha, no por un importe**.
- **Diseño.** En la hoja del punto más bajo de Previsión: «Si este cargo (Seguro, 480 €) fuera el día 8 en vez del 3, vuestro punto más bajo subiría 480 €».
  Se elige el cargo más cercano a la fecha del punto más bajo cuyo día **se puede cambiar** (marcado en la partida); la elección del día se hace sobre las
  filas diarias (rápido, sin motor) y **el finalista se confirma con la simulación de N75** (precisa). Botón «Preparar el cambio»: abre «Cambiar día del
  recibo» con el día ya puesto; **no cambia nada por sí solo**. Estados: ningún cargo movible → no sale; ninguno mejora → «mover un cargo no ayuda aquí».
- **Retira o pliega.** Nada; añade una línea a una hoja que ya existe.
- **Dependencias.** N75, N133, la precedencia de fechas de D-N90 b (**fijado > aprendido > regla > estimado**) para no mover un cargo cuya fecha es una estimación.
- **Riesgo.** **Alto de credibilidad:** si el día del cargo en el banco no es el de la app, el consejo es inútil. Solo se ofrece para cargos con fecha
  **fijada** o aprendida con ≥ 3 meses de acierto (N69).
- **Voto propio.** **P3, con condición.** Es la que más impresiona y la que más puede equivocarse con aplomo; no antes de N69 y de la precedencia.

### N133 · Lo que tarda el motor, medido en el dispositivo · P1 · S

> **HECHA el 10/12**, solo con `?v3=1`: medidas de la simulación de N75 en el informe de N26 y estado «Calculando…». Ver `PROJECT_STATE.md` 10/12 (7).

- **Problema.** N75 simula con el motor **al pintar**. En el ordenador son decenas de milisegundos; en un iPhone antiguo con 14 meses de movimientos **no lo he
  medido**. Y N97 (arranque) y N131 (peso por partida) dependen del mismo dato.
- **Diseño.** Al informe de N26 («Informe para pegar»), un bloque «Motor» con **agregados**: tiempo de `computeCanonicalScenario`, de la simulación de N75
  (primera y en caché), p50/p95 de la sesión (`performance.now()`), número de partidas y de días simulados. Sin datos del hogar. Un **presupuesto** en
  `docs/gobierno/` (p. ej. 300 ms) y, si el dispositivo lo supera, la vista previa pinta «Calculando…» y **no bloquea** el resto (o se ofrece «Calcular»).
  Añade a N75 el estado «calculando» que hoy no tiene.
- **Retira o pliega.** Sustituye «en el ordenador va bien» como única evidencia.
- **Dependencias.** N26/N123 (el informe y su bloque de dispositivo).
- **Riesgo.** Bajo: lectura y un estado de carga. Medir con el reloj del dispositivo puede variar por energía/segundo plano: se anota.
- **Voto propio.** **P1, ya.** Es la pieza que me falta para decir si N75 es usable en el móvil.

### N134 · «Qué cambia» antes de importar, con el saldo y la cobertura (mejora de «Importar extracto») · P2 · M

- **Problema.** La vista previa de la importación dice «todavía no se ha importado nada» y lista movimientos, pero **no dice lo que más importa**: qué saldo
  pasa a ser el último real, cuántos días de hueco se cubren y si el extracto **repite** días ya importados (B4: un extracto viejo hace restar dos veces).
- **Diseño.** Encima de la lista de la vista previa, tres líneas: «El saldo pasará a ser **X** (a fecha Y)», «Cubre del 3 al 9 de dic: **sin hueco**» / «deja un
  hueco del 1 al 2», «**14 de 40** movimientos ya estaban». Sin simular el motor (importar cambia el saldo real, no un ajuste: la simulación en seco es mucho
  más cara que la de N75 y se deja para después de N90). Estados: extracto de más de 7 días → ámbar con el texto de B4; fecha anterior al último dato → rojo.
- **Retira o pliega.** La línea «qué ha movido este extracto» que hoy sale **después** de importar pasa a salir **antes** (y se queda también después).
- **Dependencias.** `cobertura-extractos`, `huella-extracto`, N90 (resto).
- **Riesgo.** Bajo-medio: no cambia datos, pero una cifra de saldo equivocada en la previsión es lo que ya falló el 9/12; se prueba con extractos sintéticos.
- **Voto propio.** **P2.** Es la entrada de datos más frecuente y la que más alimenta el motor; barata si no simula.

### N135 · Una sola manera de confirmar un cambio peligroso · P2 · S · unifica y retira

- **Problema.** Hoy conviven **un `window.confirm` nativo** (consolidar con la reserva bajo mínimo, `app.js` ~28968) y el segundo toque de N75; los diálogos nativos
  no pueden llevar la cifra, no se estilan, y en algunos contextos (PWA, navegadores integrados) se silencian. Y **cinco** «Deshacer» distintos, tres de
  ellos «hasta recargar».
- **Diseño.** Un componente `cv2-peligro` (en `views/componentes-v2.js`): una franja con icono y texto («Con esto la reserva queda 320 € por debajo del mínimo»),
  botón principal en doble toque («Aplicar…» → «Sí, aplicar aunque…») y un «Deshacer» de 10 s con la misma pila de N98. **Sustituye** el `window.confirm` y se
  usa en N75/N128. Estados: foco que no se pierde en el segundo toque (N75 ya lo prueba), `role="status"` (no `alertdialog`: no bloquea), reducción de movimiento.
- **Retira o pliega.** Retira el último `window.confirm` nativo y el estilo propio de «Aplicar» en rojo de N75 (pasa al componente).
- **Dependencias.** N75, N98. Toca `app.js` (la línea de consolidar): **CAT-17**, subir `?v=` y la huella.
- **Riesgo.** Bajo-medio: es el flujo de consolidar con la reserva, que mueve dinero. Se prueba el camino de «cancelar» primero.
- **Voto propio.** **P2.** Pequeña y barata, pero toca una pantalla con dinero; después de enseñarla.

### N136 · Retomar donde lo dejasteis: el gasto a medias · P2 · M · tras medir

- **Problema.** En el iPhone, una PWA en segundo plano **puede cerrarse** al cambiar de app. Si alguien apunta un gasto («Registrar»), cambia a la app del banco a mirar
  el importe y vuelve, **es posible** que el formulario esté vacío. En `app.js` solo hay un guardado al ocultarse la página (`visibilitychange`/`pagehide`
  → `flushQueuedRemoteSave`, líneas ~2618-2619) y **no he encontrado** un borrador de formulario guardado; la navegación sí es por `#` y se recupera.
  *Hipótesis leída en el código, no verificada en un iPhone.*
- **Diseño.** Al escribir en «Registrar» (y en «+ Movimiento previsto»), el borrador (importe, concepto, fecha, partida) se guarda en el dispositivo; al volver a
  abrir, una línea: «Teníais un gasto a medias (42 €, Farmacia): ¿seguir?» con «Seguir» y «Descartar». **Caduca a las 24 h**. Estados: borrador vacío → nada; dos
  borradores → el último; guardado correcto → se borra el borrador. 390 px: la línea ocupa una fila sobre el formulario. **No guarda nada en el plan**.
- **Retira o pliega.** Nada.
- **Dependencias.** **N123/N26: medir primero** cuántos arranques en frío hay tras menos de 10 minutos fuera (un contador en el informe). Sin ese dato, no se construye.
- **Riesgo.** Bajo en datos; medio en confianza: un borrador viejo que reaparece es una molestia. La caducidad y el «Descartar» lo acotan.
- **Voto propio.** **P2, solo si el contador lo justifica.** Si Safari mantiene viva la app, no hace falta.

### N137 · Graduar lo que está tras `?v3=1`: criterio y una sola puerta · P2 · S-M · gobierno

- **Problema.** Hoy «tras `?v3=1`» es la respuesta a todo (D-N87), pero **no dice cuándo algo deja de estarlo**. Hay ya N98-N106 y N75 ahí, y cada tanda
  suma. Sin criterio, la app que se enseña, la que se prueba en CI y la que usa la segunda persona se separan sin que nadie lo decida.
- **Diseño.** En Ajustes › Funciones en prueba, **cada función tras la bandera lleva su ficha**: cuándo se creó, cuántas veces se ha usado (N26/N114), si tiene
  prueba que la cubre **sin** bandera y con ella, y un veredicto del hogar («Me sirve / No lo uso / No lo entiendo»). Un **criterio escrito** en
  `docs/gobierno/graduacion.md`: se gradúa si (a) ≥ 3 usos en 14 días, (b) 0 incidencias abiertas, (c) la prueba corre sin bandera, (d) la ve la segunda persona sin
  explicación. Y **una sola puerta**: una lista (`docs/gobierno/v3-funciones.json`) con las funciones tras la bandera, que un guardián compara con el código
  (una función nueva tras `?v3=1` sin entrada falla). Estados: sin usos → «sin datos»; todas graduadas → la lista vacía y el guardián se retira.
- **Retira o pliega.** Pliega la dispersión de «va tras `?v3=1`» en la prosa de cada entrada de `PROJECT_STATE.md`; ayuda a **retirar** lo que nadie usa (N17).
- **Dependencias.** N114 (funciones en prueba con caducidad y voto), N26, N17 (14/1).
- **Riesgo.** Bajo: no cambia lo que se ve. El peligro es burocrático: que la lista se desactualice; por eso la comprueba un guardián, como `capacidades.json`.
- **Voto propio.** **P2, antes del 14/1.** Es la que evita que enero sea «probar diez cosas a la vez».

## 3. Lo que recomiendo, con orden

1. **Ya (no cambian lo que se enseña):** **N129** (prueba de promesa) y **N133** (medida del motor). Juntas cierran los tres huecos de N75 que dependen de mí.
2. **Tras ver N75 en uso una semana:** N128, N131; con N133 resuelto, N130 y N132 (N132 con condición).
3. **Después de enseñarla, por orden de coste:** N135, N134, N137, N136 (esta, solo si lo justifica el contador).
4. **Descartar sin construir:** ninguna de esta tanda; **mi voto a la baja** es N132.
5. **Para el hogar:** de las 10, ¿cuáles os suenan a algo que habéis echado en falta? Si la respuesta es «ninguna», la tanda de la semana que viene debería pesar
   menos, no más.
