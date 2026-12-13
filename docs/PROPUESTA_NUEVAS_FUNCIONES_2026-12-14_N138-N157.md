# Veinte mejoras y funcionalidades nuevas, N138-N157 (14/12/2026)

> **Solo documentación.** Pedida el 14/12 por el hogar (veinte, no diez, y con la skill Impeccable). Cuenta como la tanda semanal del **24/12** hecha por adelantado
> (D-N88 b); la siguiente, el **31/12** (N158-). Rigen la congelación D-N74 (regla E1: **nada de esto se construye sin el «sí» del hogar**) y D-N87 (lo nuevo
> va **solo con `?v3=1`**). Tampoco se ejecuta la tanda B del distill sin su respuesta (decisión del 14/12): ninguna de estas veinte la toca ni la sustituye.
> Antes de proponer se han repasado N1-N137, las 120 capacidades de `docs/gobierno/capacidades.json` y el código. Donde una idea toca algo que ya existe,
> **se dice y se propone como mejora de eso**. Método: Impeccable (modo *Operate*: la app es una herramienta, manda la precisión; `DESIGN.md` es la
> autoridad visual; no hay `PRODUCT.md`, ver §5).

## 0. Análisis crítico (con lo que he comprobado hoy, y lo que no)

1. **El cuello de botella no son las ideas.** Hay unas **55 propuestas pendientes** (`docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md`), la app está congelada
   y lo único medido de verdad es un informe de N26 de un solo iPhone. Veinte más empeoran el problema si se leen como «lista de tareas». Por eso cada una
   lleva **qué retira o pliega**, **qué dato la justifica** y un voto honesto: de las veinte, **solo seis merecen P1** y cuatro tienen voto «medir primero»
   o «descartar si el dato sale bajo». Dicho claro: si solo hubiera tiempo para tres, serían **N144, N149 y N151**.
2. **Comprobado en el código hoy** (no supuesto): `views/movimientos-v2.js` **no tiene selección múltiple** (0 coincidencias de selección/casilla); `tema-v2.css` y
   `rediseno-v3.css` **no tienen ninguna regla `prefers-contrast` ni `forced-colors`** (0 y 0); `app.js` mide **32.152 líneas** y `tema-v2.css` **8.206**;
   hay 43 reglas `min-height: 44px` y 197 `font-size` en píxeles (P2 de la auditoría, sigue sin hacer); la regresión visual existe
   (`tests/e18-visual-regression.spec.cjs`) pero solo cubre lo que ya estaba. `8eb0928` (#807) está **desplegado en verde**: «Verify and deploy Pages» y
   «Published availability» con éxito sobre ese commit.
3. **Lo que NO he comprobado** (y lo digo para que no se tome por hallazgo): no he abierto la app en un navegador en esta sesión (no hay capturas nuevas), así que
   los números de «a 390 px» de abajo son **diseño, no medida**; no sé cuántas reglas chocan o duermen en los datos reales del hogar (N140); no he leído el
   importador entero para saber si ya recuerda el formato de un banco (N141); no sé si «Retiradas de cajero» ya tiene tratamiento en `app.js` (N143). Las tres
   llevan «auditar antes de diseñar» como primer paso.
4. **La mayor deuda de producto sigue siendo la previsión optimista** (`docs/DIAGNOSTICO_PREVISION_2026-12-08.md`). Dos de las veinte (N144, N145) atacan
   su causa de raíz —que un mes raro contamine lo medido, y que el hogar no pueda preguntar «¿qué mueve este día?»— en lugar de añadir otra pantalla.
5. **Superficie.** 159 titulares y Ajustes en 41 con la tanda B pendiente (de 41 a 26 si se elige B). Esta tanda está pensada para **no sumar titulares**:
   quince de las veinte viven dentro de pantallas existentes y seis **retiran** algo (✂). Las que podrían sumar superficie (N139, N142) están pensadas
   como plegado de lo que hoy son controles sueltos, y el XGO-01 las frenaría si no es así.
6. **Crítica a mis propias propuestas.** N146 (bolsa de gastos anuales) **amenaza con ser la quinta palabra para «dinero apartado»** (suelo, reserva
   operativa, reserva protegida, colchón, margen de liquidez): solo entra si se define como un trozo de la reserva protegida, no como una medida nueva. N145
   y N138 son las más útiles para quien opera y las menos vistosas para enseñar; N153 (carga por demanda) es un refactor grande que **no se justifica sin el
   dato de N97**. Y N155 (un solo «Hecho · Deshacer») cambia gestos que el hogar ya aprendió: solo gana si se hace de una vez, no de cinco en cinco.

## 1. Resumen

| # | Sección | Idea | Tipo | Retira / pliega | Voto |
|---|---|---|---|---|---|
| N138 | Movimientos | Selección múltiple y barra de acciones | Novedad | La ficha una a una para lo repetitivo ✂ | **P1** |
| N139 | Movimientos | Vistas guardadas («Sin clasificar», «Tarjeta > 50 €») | Novedad | Filtros sueltos en un menú ✂ | P2 |
| N140 | Ajustes › Reglas | Higiene de reglas: las que chocan, duermen o se pisan | Mejora de `reglas-lista` | Reglas muertas ✂ | P2, auditar antes |
| N141 | Registrar › Importar | Perfil de extracto: el banco reconocido y aviso si cambia el formato | Mejora de N134 | — | P2, auditar antes |
| N142 | Plan › Partidas | Archivar partidas sin uso sin perder el histórico | Novedad | Filas muertas de Partidas ✂ (ayuda a N38) | P2 |
| N143 | Movimientos / Previsión | Efectivo: «retiradas de cajero» como sobre estimado | Novedad | Un cajón de «Otros» ✂ | P2, auditar antes |
| N144 | Previsión | «Mes raro»: marcar un periodo como excepcional para que no contamine lo medido | Novedad | Ajustes a mano tras un viaje o una obra ✂ | **P1** |
| N145 | Previsión | Del gráfico a la Agenda: tocar un día y ver qué lo mueve | Mejora de N65 | — | **P1** |
| N146 | Plan / Hoy | Bolsa de gastos anuales: lo que debería estar apartado hoy | Novedad | Una cuenta mental ✂ | P2, con condición |
| N147 | Toda la app (iPhone) | Retomar donde estabas tras reiniciarse la PWA | UX móvil | — | P2, tras el contador de N136 |
| N148 | Hojas inferiores | Acción al alcance del pulgar, cierre por arrastre, foco | Mejora de UX | Botón de cerrar arriba ✂ | P2 |
| N149 | Accesibilidad | Contraste alto y colores forzados | Calidad | — | **P1** |
| N150 | Accesibilidad | Estados que no dependen del color | Calidad | — | P2 |
| N151 | Calidad (CI) | Presupuesto de peso y de arranque con puerta | Gobierno | — | **P1** |
| N152 | Calidad (CSS) | CSS sin uso medido por cobertura | Higiene | CSS muerto ✂ | P2 |
| N153 | Arquitectura | Carga por demanda de las vistas | Rendimiento | — | P3, solo si N97 lo pide |
| N154 | Toda la app | Catálogo de estados vacíos: una frase, un botón, un motivo | Calidad UX | Vacíos mudos ✂ | P2 |
| N155 | Toda la app | Un solo «Hecho · Deshacer» con el efecto en una línea | Unifica y retira | Cinco patrones de deshacer ✂ | P2 |
| N156 | Gobierno | La ficha de adopción del 14/1, generada con los datos de uso | Gobierno | La revisión «a ojo» ✂ | **P1** |
| N157 | Calidad visual | Capturas de referencia a 390 px de las 14 pantallas, con tolerancia | Calidad | — | P2 |

## 2. Las veinte

### A. Movimientos y datos de entrada

#### N138 · Movimientos: selección múltiple y barra de acciones · P1 · M · `?v3=1`

- **Problema (verificado).** `movimientos-v2.js` no permite elegir varios movimientos. Clasificar, poner un nombre limpio o marcar como «a revisar» se hace **uno a
  uno por la ficha**. B1 del hogar («clasificar») es justo eso, y la hoja del hogar lo pedía en lote.
- **Diseño.** Pulsación larga (o el botón «Elegir» en la cabecera de la lista) activa el modo selección: aparece una casilla de 44 px en cada fila y una **barra
  inferior fija** con el contador («3 elegidos») y como máximo **tres acciones**: «Partida…», «Nombre…», «Más» (marcar a revisar, dividir no: dividir es
  de uno en uno). «Todos los de esta búsqueda» aparece solo si hay un filtro activo y dice cuántos son. **Antes de aplicar**, una línea con el efecto («12
  movimientos pasan a *Supermercado*; la previsión no cambia»). Deshacer con N155.
- **Estados.** Vacío: sin selección la barra no existe. Error: si un movimiento ya no existe o está en un mes **firmado**, se queda fuera y se dice cuántos («2 de
  14 están en un mes cerrado y no se tocan»). Carga: >200 movimientos, la barra avisa «Aplicando…» con cancelar.
- **390 px / teclado.** La barra va sobre la barra de pestañas, respeta el área segura; las casillas no mueven el texto. Escritorio: Shift+clic para rango,
  `x` marca la fila enfocada, `Esc` sale (encaja con N106).
- **Retira.** El «una a una» para lo repetitivo. **No retira** la ficha.
- **Riesgo.** Tocar mil movimientos por error: límite de 500 por acción y vista previa. Dependencia: el mismo motor de clasificar (`clasificar-v2.js`); sin cambios
  de cálculo.

#### N139 · Movimientos: vistas guardadas · P2 · S · `?v3=1`

- **Problema.** Las búsquedas que el hogar repite («sin clasificar de este mes», «tarjeta de más de 50 €», «lo de Mercadona») se reescriben cada vez.
  `grep` de «vistas guardadas» en todas las propuestas: **0**. Existe «Buscar y sumar» (`buscar-y-sumar`) y el lanzador ⌘K, pero ninguno recuerda.
- **Diseño.** Debajo del buscador, una fila de **chips** con hasta cinco vistas («Sin clasificar», «Este mes · Supermercado»…) y un chip «+ Guardar esta
  búsqueda» que aparece solo cuando hay filtros activos. Mantener pulsado → renombrar / quitar. Las dos primeras vienen hechas («Sin clasificar», «A
  revisar») para que el primer uso no exija configurar nada. Cada chip lleva el **contador vivo** («Sin clasificar · 14»).
- **Estados.** Vacío: sin vistas propias, solo las dos hechas. Error: si una vista usa una partida que ya no existe, el chip sale tachado con «Esta partida
  ya no existe · Quitar».
- **390 px.** Fila con desplazamiento horizontal y foco visible (la regla ya aplicada a las pestañas); sin recorte del primero.
- **Retira.** Plega los filtros sueltos de la cabecera en un solo menú «Filtros». Condición: **no sube la superficie** (XGO-01).
- **Riesgo.** Es de este dispositivo (como N98); no va en la copia, salvo que el hogar lo pida.

#### N140 · Higiene de reglas: las que chocan, duermen o se pisan · P2 · S · auditar antes

- **Problema.** `reglas-lista` enseña las reglas, no su salud. N101 ya cuenta cuántos movimientos pasarían a una regla nueva; falta lo inverso: **qué reglas
  no han acertado en 90 días**, qué dos reglas dan partidas distintas a un mismo concepto (gana la primera, la segunda **no se entera**) y cuáles ya no
  aciertan porque el comercio cambió de nombre.
- **Diseño.** En la lista, una línea de estado por regla: «Acierta 14 veces en 90 días», «Dormida desde junio», «Pisada por *Mercadona*». Arriba, un contador
  «3 reglas para revisar» que abre solo esas. Acciones: «Quitar», «Subirla», «Fusionar». Todo con vista previa de cuántos movimientos cambiarían.
- **Estados.** Vacío: «Todas aciertan». Carga: el cálculo es local y sobre los últimos 90 días; si pasa de 300 ms, el estado «Calculando…» de N133.
- **Retira.** Reglas muertas. **Primer paso:** medir con los datos del hogar sintético qué detecta ya `importar-extracto-ui.js` (hay detección de reglas que
  chocan al importar; puede que la mitad exista).
- **Riesgo.** Una regla «dormida» puede ser estacional (la del IBI): nunca se quita sola, solo se sugiere.

#### N141 · Perfil de extracto: el banco reconocido, y aviso si cambia el formato · P2 · M · auditar antes

- **Problema.** Cuando el banco cambia una columna o el separador, el importador falla (o peor, importa mal) y el hogar no sabe por qué. N134 enseña lo que
  cambia **al importar**; falta recordar de **qué formato** viene.
- **Diseño.** Tras importar, la app guarda una huella del formato (cabeceras, separador, formato de fecha) y dice al principio del siguiente: «Reconocido:
  extracto de la cuenta corriente, como el de noviembre». Si cambia: banda ámbar «Este fichero no se parece al anterior: faltan *Fecha valor* y *Saldo*.
  Mira la vista previa antes de seguir». Nunca bloquea; solo exige un toque.
- **Estados.** Primer uso: sin comparación («Primer extracto de este tipo»). Error: columnas ilegibles → se muestran las tres primeras filas crudas.
- **Retira.** Nada, pero **cierra un hueco de confianza** que hoy depende de que el hogar mire.
- **Primer paso.** Leer `importar-v2.js` y `huella-extracto.js` (ya hay una huella de extracto; puede que esto sea una extensión pequeña).

#### N142 · Archivar partidas sin uso, sin perder el histórico · P2 · S · ✂

- **Problema.** Partidas en Plan › Partidas sin movimientos en 12 meses siguen ocupando filas y entrando en listas y en «Clasificar». Es el mismo ruido que
  N38 (pliegue de Partidas) intenta resolver **plegando**; aquí se resuelve **retirando lo que ya no se usa**.
- **Diseño.** Plan › Partidas, una línea plegada «4 partidas sin movimientos en 12 meses · Revisar». Al abrir, cada una con su último movimiento, su previsto y
  «Archivar» / «Seguir». Una partida archivada **sale de las listas y del clasificar pero conserva** sus movimientos y su histórico (se ve en «Archivadas»
  y se puede reactivar). Nunca archiva una partida con previsto futuro o que sea de una serie.
- **Estados.** Vacío: no se pinta. Error: partida con préstamo o contrato enlazado → «Primero cierra el préstamo».
- **Retira.** Filas muertas. **Cuidado (E1):** cambiar el conjunto de partidas visibles toca lo que el hogar ve; se enseña la lista y nada se archiva sin
  toque.

#### N143 · Efectivo: «retiradas de cajero» como sobre estimado · P2 · M · auditar antes

- **Problema.** Una retirada de cajero es un movimiento grande que no dice en qué se gasta: cae en «Otros» o en una partida arbitraria y distorsiona lo
  medido del variable. En un hogar con gasto en efectivo (el mercado, la propina, el pequeño comercio) es un agujero negro recurrente.
- **Diseño.** Al detectar una retirada (concepto «CAJERO»/«RETIRADA»), Clasificar propone **«Sobre de efectivo»**: una partida propia con **un gasto
  estimado repartido** hasta la siguiente retirada (50 € retirados el 3, siguiente el 17 → ~3,6 €/día que se gastan) para que el variable no salte de golpe. Una
  línea de honestidad: «Estimado: no sabemos en qué se gasta».
- **Estados.** Vacío: sin retiradas no aparece. Error: dos retiradas el mismo día → se suman.
- **Primer paso.** Buscar en `app.js` cómo trata hoy el efectivo (hay referencias) y medir en el hogar sintético cuánto del variable son retiradas. **Si es
  menos del 5 %, se descarta.**
- **Riesgo.** Es una **estimación** metida en cifras que el hogar lee como reales: solo con `?v3=1` y rotulada, nunca en el real firmado.

### B. Previsión y decisiones

#### N144 · «Mes raro»: marcar un periodo como excepcional · P1 · M · `?v3=1`, consultar (toca lo medido)

- **Problema.** La previsión es **optimista de forma estructural** y el variable medido (N58, «Usar lo medido») usa los últimos meses tal cual. Un viaje, una
  obra, una paga extra o un mes con el coche en el taller **entra en la media** y distorsiona lo que se proyecta; el hogar lo corrige hoy a mano con la hoja
  (B3, las filas de Hacienda). N116 («el día que vais justos») pide un año de datos; esto pide **un toque**.
- **Diseño.** En la ficha de un movimiento y en Plan › Previsión › «Lo medido»: «**Marcar este mes como raro**» (o un rango de fechas). El mes sale con una marca
  discreta (un punto, no un color) en el histórico, y **se excluye de la media y de la mediana** que usa «Usar lo medido» y «¿Me fío?». El movimiento sigue en
  el real; solo deja de pesar en lo que se aprende. Una línea explica el efecto: «Sin agosto, el variable típico pasa de 2.140 € a 1.870 €».
- **Estados.** Vacío: sin meses raros, nada. Error: si se marcan más de 3 de los últimos 12, aviso («Con tantos meses excluidos la media no es fiable»). Siempre
  reversible (N98).
- **390 px.** Un toque en la ficha y un interruptor; la lista de meses raros vive en «Qué hemos cambiado».
- **Retira.** Los ajustes a mano tras un viaje o una obra.
- **Dependencias y riesgo.** **Cambia cifras visibles** (el variable medido): se consulta y se avisa en «Qué ha cambiado». Necesita la precedencia fijado >
  aprendido > regla > estimado de D-N90 (b). Riesgo de abuso: excluir los meses incómodos para que la cuenta salga. Por eso el tope de 3 y la línea del efecto.

#### N145 · Del gráfico a la Agenda: tocar un día y ver qué lo mueve · P1 · S-M · `?v3=1` y `?agenda=1`

- **Problema.** El gráfico de Previsión enseña el saldo y el punto más bajo; para saber **qué** lo mueve hay que irse a otra sección. Es la pregunta que
  N131 contesta en el sentido «qué partida pesa» y la Agenda (N65, fase A) en el de «qué pasa cada día»; falta el puente.
- **Diseño.** Al tocar (o enfocar con flechas) un día del gráfico, una **etiqueta fija** dice «14 ene · 1.240 € · −620 € ese día» y un enlace «Qué pasa ese
  día» que abre la Agenda ya posicionada y con el día resaltado. En el punto más bajo, el enlace se llama «Qué lo causa». Teclado: ←/→ de día en día, Av Pág de
  mes en mes, `Enter` abre la Agenda.
- **Estados.** Vacío: sin Agenda (sin la bandera), la etiqueta se queda y el enlace no se pinta. Error: día sin movimientos previstos → «Nada previsto este día».
- **390 px.** Etiqueta encima del dedo, no debajo (se tapa con el dedo), con el borde del gráfico como límite.
- **Retira.** Nada; **hace útil** una pantalla que hoy es un callejón.
- **Dependencia.** Mantiene el nombre de la causa en el vocabulario de N121.

#### N146 · Bolsa de gastos anuales: lo que debería estar apartado hoy · P2 · M · con condición

- **Problema.** El seguro del coche, el IBI, la ITV, las vacaciones o la matrícula caen de golpe y rompen el mes. `coste-mensual-repartido` reparte su coste
  **como gasto mensual**, pero no dice **cuánto debería haber ya apartado** ni lo compara con lo que hay en la cuenta de ahorro.
- **Diseño.** En Plan, una tarjeta «Gastos anuales» con una barra: «Deberías tener 1.480 € apartados a hoy · tenéis 1.120 € · faltan 360 €». Cada partida
  anual, con su fecha y su cuota mensual. Una acción («Apartar 360 €») que **solo propone** el traspaso y lo envía a Traspasos propios, sin mover nada. En Hoy,
  nada nuevo: se refleja como una fila más dentro de «Reserva protegida».
- **Estados.** Vacío: sin partidas anuales no existe. Error: partida con fecha incierta → «Sin fecha, no se puede repartir».
- **Condición (crítica 6).** **No es una medida nueva**: es **un trozo de la reserva protegida** definido ya por N118. Si el vocabulario no lo admite, se
  descarta. **Cambia cifras de la reserva**: se consulta.
- **Retira.** La cuenta mental «¿cuánto tendría que haber guardado para el seguro?».

#### N147 · Retomar donde estabas tras reiniciarse la PWA · P2 · S · medir primero

- **Problema.** iOS descarta la PWA al segundo plano; al volver, la app arranca desde cero en Hoy. N136 puso un **contador de arranques en frío** (menos de 10 min
  fuera) precisamente para saber si importa. Si sale alto, el hogar pierde la pantalla en la que estaba y el scroll cada vez.
- **Diseño.** Guardar en `sessionStorage`/`localStorage` la ruta y la posición (cada pantalla con su ancla, no píxeles) y, al arrancar en frío en menos de 10 minutos,
  volver a ella con un **toast de una línea**: «Volvemos a *Plan › Previsión*» + «Ir a Hoy». Nunca reabre una hoja con datos a medias (eso es N136).
- **Estados.** Si la ruta guardada ya no existe (una pantalla plegada por el distill), cae en Hoy sin avisar.
- **Retira.** Nada. **Condición:** solo si el contador de N136 sale por encima de ~15 % de las sesiones; si no, se descarta (como el borrador).
- **Riesgo.** Contradice el «primer toque, Hoy» que enseña el tema v2: el toast lo compensa, pero hay que probarlo con quien consulta.

### C. Móvil, accesibilidad y diseño

#### N148 · Hojas inferiores: acción al alcance del pulgar, cierre por arrastre y foco · P2 · M

- **Problema.** `DESIGN.md` documenta una «hoja inferior» (sombra, radio 24). En un iPhone grande, el **botón de cerrar arriba** queda fuera del pulgar y la
  acción primaria suele estar al final del contenido, bajo el pliegue del teclado. `views/navegacion-v2.js` solo usa `touchmove` para detectar el scroll, no para
  cerrar. Comprobar antes: el comportamiento real de cada hoja en el móvil (no lo he abierto hoy).
- **Diseño.** Una sola forma de hoja: **asa** de 36×4 px arriba con zona de arrastre de 44 px; arrastrar hacia abajo más de 30 % la cierra (con confirmación solo si
  hay datos sin guardar); **pie fijo** con la acción primaria a la derecha y «Cancelar» a la izquierda, sobre el teclado (`visualViewport`); el foco entra
  en el primer campo y `inert` en lo de detrás (no se tabula detrás); `Esc` cierra en escritorio.
- **Estados.** Con el teclado abierto el pie sube con él; con «Reducir movimiento» el arrastre sigue, sin animación (ya es la regla).
- **Retira.** El botón de cerrar de arriba como único camino; las tres variantes de hoja que hayan salido por separado (a auditar).
- **Riesgo.** Un cierre por arrastre accidental pierde datos: por eso la confirmación si hay cambios, y N136 (borrador) como red.

#### N149 · Contraste alto y colores forzados · P1 · S · solo CSS

- **Problema (verificado).** **0** reglas `prefers-contrast` y **0** `forced-colors` en `tema-v2.css` y `rediseno-v3.css`. El tema usa un verde sobre papel y un azul
  de «previsto» que en modo de contraste alto del sistema o en Windows (alto contraste, que usará la segunda persona si consulta desde el escritorio) **desaparecen**:
  los bordes dependen de sombras y de fondos que el modo forzado quita.
- **Diseño.** `@media (prefers-contrast: more)` sube los bordes de las tarjetas a 1 px sólido de tinta, el texto secundario al token de texto de 7:1 y quita las
  sombras como único separador. `@media (forced-colors: active)` da a botones, pestañas, campos y el foco un contorno real (`CanvasText`) y deja los gráficos
  con trazos distintos (continuo = real, discontinuo = previsto), porque el color ya no los distingue.
- **Estados.** Ninguno nuevo; es una capa. Se prueba en Chromium con `forcedColors: 'active'` y `contrast: 'more'` de Playwright en las 14 pantallas, con
  axe (ya hay una prueba así para el contraste normal).
- **Retira.** Nada. **Aporta** la parte de WCAG que el 8/12 no cubrió (se midió contraste normal, no el modo del sistema).
- **Riesgo.** Casi nulo: solo actúa si el sistema lo pide. Ideal para hacer **ya**, porque no cambia lo que se enseña el 12/12.

#### N150 · Estados que no dependen del color · P2 · S

- **Problema.** `DESIGN.md`: rojo = rompe una regla, azul = previsto, verde = acción. Si se confunden el verde y el rojo (≈8 % de los hombres), una fila «sobre
  el suelo» y una «bajo el suelo» **se parecen**, y el azul/tinta de real/previsto igual. Hoy el texto ayuda en casi todas, pero no hay regla ni prueba.
- **Diseño.** Regla: **todo estado lleva texto o glifo además del color** (✓, ▲, ▼, «bajo el suelo», «previsto»). Prueba automática: una captura de cada
  pantalla con un filtro de deuteranopia (CSS `filter` con la matriz estándar, en la propia prueba) y comparación de que los pares críticos (suelo/ok,
  real/previsto) siguen distinguiéndose por texto o forma. Lista de las que fallen → arreglo caso a caso.
- **Retira.** Nada.
- **Riesgo.** Falsos positivos de la prueba; se acota a una lista de componentes críticos (suelo, previsto, actualizado/viejo), no a toda la app.

### D. Calidad, rendimiento y gobierno

#### N151 · Presupuesto de peso y de arranque, con puerta en el CI · P1 · S

- **Problema.** `app.js` está en 32.152 líneas con un techo (ARQ-4) y `tema-v2.css` en 8.206, pero **el peso real que baja el iPhone no tiene techo**.
  N97 mide el arranque de Hoy solo desde el informe de N26; nada impide que un cambio lo empeore en silencio. El hogar sentirá «va lenta» mucho antes de
  que nadie lo mire.
- **Diseño.** Sin pantalla. Una prueba que mide, sobre el `dist` ya construido: bytes de JS y CSS (comprimidos) cargados al abrir Hoy, número de peticiones y
  tiempo hasta la primera cifra con CPU 4× (el método ya usado: 1,2 s a 1× y 4,6 s a 4×). **Falla** si cualquiera sube más de un 5 % sobre una línea base
  guardada (`docs/gobierno/peso.json`), con el mensaje de «qué hacer», como el resto de guardianes (§6 de `ESTADO_VIVO.md`).
- **Retira.** Nada. **Previene** la discusión de N153.
- **Riesgo.** Ruido del ejecutor de CI: se mide el peso (determinista) como puerta, y el tiempo solo como aviso.

#### N152 · CSS sin uso, medido por cobertura · P2 · S · ✂

- **Problema.** `tema-v2.css` (8.206 líneas) convive con `styles.css`, `rediseno-v3.css` y hojas de feature. N40 (retirar el tema clásico) espera al 14/1; mientras
  tanto nadie sabe **cuánto CSS no se ejecuta nunca** en las 14 pantallas.
- **Diseño.** Un script de Playwright con la **cobertura de CSS** de Chromium recorre las 14 pantallas, claro y oscuro, a 390 y 1440 px, y escribe un informe
  de reglas no usadas (solo informe, en `docs/gobierno/`). Con él, N40 y el pliegue del distill ya tienen **datos**, no impresión.
- **Retira.** CSS muerto — **solo después** del informe y de que el hogar confirme que algo no se usa (una regla de un estado raro, p. ej. error, no sale en
  una pasada normal: por eso nunca se borra sin una captura de ese estado).
- **Riesgo.** Falsos «no usado» (estados de error, vacíos, hover). Por eso solo es un **informe**.

#### N153 · Carga por demanda de las vistas · P3 · L · solo si N97 lo pide

- **Problema.** Todo el JS de las secciones se carga al abrir. Hay 269 `.js` en la raíz y 40 vistas.
- **Diseño.** `import()` por sección (Inversión, Deuda, Análisis…), con la pestaña activa cargada primero y el resto en `requestIdleCallback`. Estado de
  carga: el esqueleto de la propia pantalla (ya diseñado para N97).
- **Retira.** Nada. **Condición dura:** N97 mide Hoy en el iPhone y **solo si pasa de 1,5 s se construye**; si no, se descarta. Y la huella CAT-17 y los
  contadores ARQ se rehacen a la vez.
- **Riesgo.** Alto: es un refactor de arquitectura con `app.js` como cuello. Va **después** de N151 (para tener la línea base).

#### N154 · Catálogo de estados vacíos: una frase, un botón, un motivo · P2 · S

- **Problema.** Un vacío mudo («Sin datos») es una oportunidad perdida y una duda para quien consulta. No hay hoy un catálogo ni una prueba de cuántos vacíos
  hay ni cómo se dicen.
- **Diseño.** Una plantilla única (`vacio-v2`): **una frase** que dice qué falta, **por qué importa** en una línea y **un solo botón** que lo resuelve. Un
  script recorre las 14 pantallas con datos vacíos y falla si un vacío no tiene botón o supera 140 caracteres (el límite ya existente en `novedades.js`).
- **Estados.** El mismo caso en «no hay nada» vs «no hay nada con este filtro» (distintos botones: «Añadir» vs «Quitar filtro»).
- **Retira.** Los vacíos mudos. **Primer paso:** inventario (cuántos hay) antes de diseñar.

#### N155 · Un solo «Hecho · Deshacer», con el efecto en una línea · P2 · M · unifica y retira

- **Problema.** Cinco patrones de «Deshacer» distintos (`data-prevision-v2-variable-deshacer`, `…-ajuste-…`, `data-imp-v2-…`, `data-clas-v2-…`,
  `data-cierre-por-clasificar-…`), con duraciones distintas y algunos «hasta recargar». N135 unificó el *confirmar*; **queda el *deshacer***. El hogar
  aprende cinco gestos.
- **Diseño.** Un componente de toast: «**Hecho** · 12 movimientos ahora en *Supermercado* · Punto más bajo 1.240 → 1.190 € · **Deshacer**». Dura 8 s (10 s con
  lector de pantalla, `role="status"`), no tapa la barra de pestañas y se apila en uno solo. Deshacer vuelve **idéntico** (la prueba de promesa de N129,
  aplicada aquí). N98 («Qué hemos cambiado») recoge lo que caduque.
- **Retira.** Los cinco patrones. **Se hace de una vez** (crítica 6): migrar de cinco en cinco deja ocho gestos.
- **Riesgo.** Alto en cobertura: hay que probar los cinco caminos. Por eso P2.

#### N156 · La ficha de adopción del 14/1, generada con los datos de uso · P1 · S · antes del 14/1

- **Problema.** N17 («revisión de adopción del 14/1») decide qué se retira, pero hoy se haría **a ojo** con un informe de un solo iPhone. El medidor (XGO-02,
  `medidor-utilidad.js`) ya cuenta aperturas por función; falta el documento que el hogar necesita para decidir.
- **Diseño.** Un script `tools/ficha-adopcion.mjs` que lee el informe de N26 pegado por el hogar y produce **una tabla**: por función (119 capacidades), usos en
  30 días, última vez, si está tras `?v3=1`, y un **veredicto de partida** (Mantener / Plegar / Preguntar / Retirar) con la regla escrita (p. ej. «0 usos en 60 días y
  sin consulta de la segunda persona → Preguntar, no Retirar»). Salida en Markdown para la hoja del hogar; **nunca decide**, solo ordena.
- **Estados.** Con menos de 14 días de datos: «Aún no se puede interpretar» (el `MIN_VISTAS` de 5 ya existente).
- **Retira.** La revisión «a ojo». **Mi crítica:** un solo iPhone no decide qué retirar; el veredicto «Retirar» solo sale con dos dispositivos o dos informes.

#### N157 · Capturas de referencia a 390 px de las 14 pantallas, con tolerancia · P2 · M

- **Problema.** Hay una prueba de regresión visual (`e18-visual-regression.spec.cjs`) pero **no cubre lo que el distill va a mover**: las tarjetas plegadas de
  Ajustes, Registrar y Deuda (tanda B) cambian el alto y el orden de decenas de pantallas. Hoy se detectan por las pruebas de alturas, no por cómo se ven.
- **Diseño.** Una captura de referencia por pantalla, a 390 y 1440 px, claro y oscuro, con enmascarado de lo que cambia (fechas, cifras) y tolerancia del 0,2 %.
  Sirve de **red de seguridad para N148, N149 y la tanda B**. Cada diferencia se revisa con la herramienta de Impeccable (`shot`) antes de aceptarla.
- **Retira.** Nada. **Condición:** las capturas se hacen con datos de **ejemplo**, nunca con los del hogar (privacidad); y el CI suma tiempo, así que solo las 14
  pantallas principales.
- **Riesgo.** Falsos rojos por fuentes del sistema; se acota con el tema v2 (solo fuente del sistema, sin descargas).

## 3. Lo que he descartado antes de proponerlo

- **Captura por voz y widget nativo:** ya descartados por el hogar (`DEX2`, `P7`).
- **Compartir a la app desde la hoja de compartir de iOS (`share_target`):** Safari no lo admite; `grep` de `share_target` en el repositorio: 0.
- **Calendario visual de la Agenda:** N83, descartada.
- **Transiciones entre pantallas (View Transitions):** el movimiento reducido es instantáneo por decisión (9/12); añadirlas sería ir contra el diseño.
- **Bloqueo con passkey (Face ID):** ya decidida como «más tarde» (A3, quinta auditoría); **no es nueva.** Añado un matiz crítico: el candado de N103 («Solo
  mirar») **no cifra los datos** del dispositivo, solo impide guardar; **protege contra errores, no contra el robo del móvil.** Eso es N107 (copia cifrada) y
  una vez hecha se puede pedir un cifrado en reposo. Se deja en el backlog como nota, no como propuesta nueva.
- **«Quién debe a quién» (CLA-02):** sigue pendiente, **sin datos de pareja compartida no hay con qué probarlo**; no se repite.
- **IVA/IRPF trimestral para autónomos:** no tengo evidencia de que el hogar lo necesite (0 menciones); se pregunta en vez de proponer.

## 4. Orden y preguntas (D-N91)

**Orden si el hogar da el «sí»:** (1) **N149, N151, N156** (ninguna cambia lo que se enseña; son red de seguridad y datos para el 14/1); (2) **N145, N144**
(previsión: el puente y la causa del optimismo); (3) **N138, N155** (el gesto de operar); (4) el resto por medida. **Nada de esto va antes de la tanda B**
del distill: B decide dónde viven las cosas y esta tanda no debe pelear con ella.

**Preguntas para la hoja del hogar (D-N91):**

1. ¿N149, N151 y N156 (sin pantalla visible, sin cambio de cifras) **sí, ya**?
2. N144 («mes raro») **cambia cifras visibles** del variable medido. ¿Sí, solo con `?v3=1` y con el tope de 3 meses?
3. N146 (bolsa de gastos anuales) solo entra si es un trozo de la reserva protegida. ¿De acuerdo con esa condición, o se descarta para no sumar otra palabra?
4. N143, N141 y N140 empiezan por una **auditoría de lo que ya hay** (no construyen). ¿Autorizada?
5. N153 solo si N97 pasa de 1,5 s en el iPhone. ¿Se queda en «medir primero»?

## 5. Impeccable: qué he aplicado y qué falta

- **Modo:** *Operate* (la app es una herramienta); la ambición se muestra como precisión: una barra, un toast, un chip. `DESIGN.md` es la autoridad visual
  (verde solo para lo que se pulsa, azul solo para lo previsto, rojo solo para una regla rota, sin tarjetas dentro de tarjetas, un solo primario por pantalla,
  suelo de 11 px): ninguna de las veinte rompe esas reglas.
- **Falta `PRODUCT.md`** (`impeccable context` lo avisa): sin él, el análisis de «para quién» sale de `CLAUDE.md` y `ESTADO_VIVO.md`. La fase 0 de R6 (D-N89 (3):
  capturas reales y `PRODUCT.md`) ya estaba concedida; **no la he hecho aquí** (esta tanda es solo documentación). Cuando se haga, conviene revisar N138-N157 contra él.
- **Nada se ha visto en pantalla.** Las dianas de 44 px, el área segura y los estados a 390 px son criterios de diseño; antes de construir cualquiera se mira con
  `impeccable shot` a 390 y 1440 px, y se pasa el detector (`impeccable detect --json --changed`) sobre lo tocado.
