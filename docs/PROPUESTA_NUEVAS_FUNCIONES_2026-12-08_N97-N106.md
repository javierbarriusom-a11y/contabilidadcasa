# Diez funcionalidades nuevas, N97-N106 (8/12/2026, segunda conversación del día)

> **Solo documentación.** Regla permanente de `CLAUDE.md` (D-N80): análisis crítico y diez funcionalidades **nuevas** en cada conversación. Sigue a
> N87-N96 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-08_N87-N96.md`). La congelación D-N74 sigue en su regla 1: **todas van a «Después de
> enseñarla»** y ninguna se construye sin el «sí» del hogar. Antes de proponer se han mirado las propuestas N1-N96 y las 119 capacidades de
> `docs/gobierno/capacidades.json`; donde una idea toca algo que existe, se dice y se propone como mejora de eso. Sin cifras del hogar.

## 0. Análisis crítico (lo que he visto hoy al rehacer pantallas)

1. **El encargo de hoy («todo el backlog») no es ejecutable tal cual, y conviene decirlo.** Entre N25 y N96 hay más de 70 ideas abiertas, la
   mitad esperando una respuesta o un dato del hogar. Construirlas todas sería la forma más rápida de volver a la app de 34.000 px de Ajustes que
   se recortó en noviembre. Lo que sí tenía sentido: **terminar el rediseño**, que es lo único del backlog que reduce superficie en vez de añadirla.
2. **El canvas enlazado no trae un estilo nuevo:** es el mismo «Finanzas Casa · Rediseño» de `docs/rediseno/referencias/`, colores comprobados uno
   a uno. El hueco real son cinco pantallas sin él (Inversión, Decidir, Ajustes en el escritorio, Movimientos fase C y el «+»). Dos quedan hechas
   hoy tras `?v3=1` (R5 y D2).
3. **Las banderas se acumulan.** Hay `?agenda=1` (5/12) y desde hoy `?v3=1`. Cada bandera duplica lo que hay que probar y lo que hay que explicar.
   **Propuesta de gobierno, no de función:** toda bandera nace con fecha de graduación o retirada escrita en `ESTADO_VIVO.md`. `?v3=1`: 13/12.
4. **La app pide más datos de los que el hogar da.** Inversión en el diseño enseña «Este año», costes y divisa; la app no guarda la valoración del
   1 de enero ni los costes aparte, así que D2 los ha tenido que quitar. El diseño se hizo con cifras de ejemplo; **cada pantalla del diseño trae
   una promesa de dato que no existe**. N104 ataca la más barata.
5. **El riesgo número uno sigue siendo A3** (la segunda persona entra con la sesión del hogar y «mirar, no tocar» es una norma, no un mecanismo).
   N103 lo convierte en mecanismo.
6. **Coste de mantener la documentación.** Cada sesión actualiza `PROJECT_STATE.md`, `ESTADO_VIVO.md`, `docs/rediseno/ESTADO.md` y, a menudo, la
   lista D-N74. `ESTADO_VIVO.md` ya no se lee en cinco minutos (sus entradas del 8/12 son párrafos de 150 palabras). No es una función, pero lo digo.

## 1. Las diez

### N97 · Hoy instantáneo: la última Hoy, pintada al abrir · **8/12: NO construida; primero se mide en el iPhone (el informe de N26 lleva ya el arranque). En el contenedor: 1,2 s a CPU 1x y 4,6 s a 4x en visita repetida, sin datos del hogar**
- **Sección:** Hoy (arranque de la app).
- **Problema:** `app.js` tiene ~32.000 líneas y Hoy se pinta cuando todo ha cargado; en un iPhone desde la pantalla de inicio hay un hueco en blanco
  o de esqueleto cada vez que se abre, que es justo cuando se quiere la respuesta («¿vamos bien?»).
- **UX/UI:** al cerrar Hoy se guarda su HTML ya pintado (sin datos sensibles fuera del dispositivo: `localStorage`, como todo). Al abrir, se pinta
  esa copia **atenuada y con un sello**: «De las 9:14 · actualizando…»; al terminar la carga se sustituye sin saltos (misma altura). Error de carga:
  la copia se queda con «No se ha podido actualizar · Reintentar». Sin copia (primera vez): el esqueleto de siempre. Con «Ocultar cifras» activo, la
  copia se guarda ya oculta. 390 px: idéntico. Teclado: la copia es inerte (`inert`) hasta que llega la real.
- **Retira:** el esqueleto de Hoy en todos los arranques salvo el primero.
- **Dependencias:** medir antes el tiempo a primera pintura en el iPhone (el informe de N26 puede llevarlo).
- **Riesgo:** enseñar una cifra vieja como si fuera de hoy; por eso el sello y la atenuación son obligatorios.
- **Voto:** **alta** si el informe mide más de 1,5 s; si mide menos, descartar.

### N98 · «Qué he cambiado»: historial de cambios con deshacer, en toda la app · **HECHA el 8/12 (tras `?v3=1`) sin punto único de escritura: envolviendo `setItem` y deshaciendo con el `save…()` de la app; de este dispositivo, sin ficha por elemento ni atajo**
- **Sección:** Ajustes › Datos (y un acceso en la ficha de cada partida, contrato y cuenta).
- **Problema:** hoy solo se deshace al quitar (8 segundos, `deshacer-al-quitar`) y en la Previsión («Qué ha cambiado», que habla de cifras, no de
  ediciones). Si alguien cambia un previsto, un tipo de interés o un saldo por error, no hay forma de saber qué valor tenía.
- **UX/UI:** una lista por día: «10:42 · Plan › Luz: previsto 85 € → 110 €», con «Volver a 85 €» en cada línea. Filtros: hoy, esta semana, por
  pantalla. Vacía: «Aún no habéis cambiado nada desde el 8/12». En la ficha de un elemento, sus últimos 5 cambios. 390 px: lista a pantalla
  completa; teclado: flechas para moverse, `Z` para deshacer la línea con foco, con confirmación.
- **Retira:** nada; absorbe el registro suelto de «libro de operaciones» para las ediciones (mejora de `libro-operaciones`, no pantalla nueva).
- **Dependencias:** un punto único de escritura (`saveScenarioSettings`, `saveState`…) donde anotar antes/después; con N76 (libro de ajustes de la
  previsión) se unifican.
- **Riesgo:** crecer sin límite: 90 días o 2.000 líneas, lo que llegue antes; viaja en la copia.
- **Voto:** **alta**: es la red de seguridad que permite que la segunda persona toque algo algún día.

### N99 · Lista de espera de compras (la regla de los 30 días) · **HECHA el 8/12 (tras `?v3=1`): sin crear el gasto en el plan al comprar; de este dispositivo**
- **Sección:** Decidir (y «+» de la barra, cuando exista CAT-07).
- **Problema:** «¿Me lo puedo permitir?» (`me-lo-puedo-permitir`) responde en el momento del impulso; no ayuda a esperar ni vuelve a preguntar.
- **UX/UI:** «Apuntar algo que queremos comprar»: qué, cuánto, para cuándo. Entra en la lista con su fecha de decisión (30 días por defecto). Ese
  día aparece en Hoy una tarjeta: «Hace 30 días queríais el sofá (900 €). Hoy os lo podéis permitir sin bajar del suelo · Comprar · Seguir
  esperando · Ya no lo quiero». Al marcar «Comprar», se crea el gasto previsto en Plan. Vacía: una frase y el botón. 390 px: hoja inferior.
- **Retira / pliega:** «¿Me lo puedo permitir?» pasa a ser el veredicto dentro de cada elemento de la lista, no una pantalla aparte.
- **Dependencias:** el motor de suelo y de-verdad-libre (existen).
- **Riesgo:** bajo; es opcional y no toca cifras hasta «Comprar».
- **Voto:** **media**.

### N100 · Del cobro a la decisión: «¿Qué hacemos con él?» en cada ingreso extraordinario · **HECHA el 8/12 (tras `?v3=1`) en «Lo que viene» (la Agenda sigue tras su bandera); detecta también lo de más de un cobro de siempre (la paga extra con la nómina); sin anotar la decisión**
- **Sección:** Plan › Previsión (Agenda y «Lo que viene») y Movimientos (cuando el cobro llega).
- **Problema:** la paga extra, la devolución de la Renta o un ingreso inesperado se ven en la Agenda, pero decidir qué hacer con ellos está en otra
  pantalla (Decidir › Próximo euro, `proximo-euro`) y empieza de cero.
- **UX/UI:** en cada ingreso no mensual, un enlace «¿Qué hacemos con él?» que abre el Próximo euro **ya con ese importe y esa fecha**, y vuelve con
  la decisión anotada en la línea («→ 60 % a deuda, 40 % a colchón»). Al llegar el cobro en un extracto, Movimientos lo recuerda una vez. Sin
  decisión: la línea no cambia.
- **Retira:** nada; conecta dos piezas que existen.
- **Dependencias:** N65 (Agenda) graduada; N93 (la Renta prevista) ayuda.
- **Riesgo:** bajo.
- **Voto:** **alta**, barata y une la previsión con una acción.

### N101 · Vista previa de una regla antes de guardarla · **HECHA el 8/12 (tras `?v3=1`): lo sin partida ya lo contaba CLA-01/02; se añade lo que ya tiene partida (pasarían / se quedan). Sin «Cambiar también estos»**
- **Sección:** Clasificar y Ajustes › Partidas y reglas (`reglas-lista`).
- **Problema:** «Recordar también por palabras» crea una regla sin decir a cuántos movimientos afecta ni si choca con otra (el atasco de Clasificar
  está en las propuestas, XDA-05).
- **UX/UI:** al marcarla, una línea en vivo: «Afecta a 14 movimientos de los últimos 12 meses · 3 tenían otra partida (ver)». «Ver» despliega los
  tres con su partida actual y un interruptor «Cambiar también estos». Choque con otra regla: «La regla "AMAZON" ya los manda a Compras; esta
  gana por ser más larga». Carga: la cuenta tarda < 200 ms; si no, «Contando…». 390 px: la línea bajo el campo.
- **Retira:** las reglas que se crean «a ciegas» y se corrigen luego a mano.
- **Riesgo:** bajo; solo lee hasta guardar.
- **Voto:** **alta** para cuando se retome Clasificar.

### N102 · El buscador ⌘K encuentra cualquier ajuste · **HECHA el 8/12 (tras `?v3=1`): el índice se lee del DOM; Intro no elige el primero (el lanzador no lo hace con nada), se llega con Tab**
- **Sección:** el buscador «Buscar o hacer…» (mejora de `buscar-concepto-lanzador`, que ya encuentra pantallas y conceptos).
- **Problema:** Ajustes tiene 59 titulares en siete áreas; con R5 se ve una sola área a la vez, así que encontrar «TAE» o «colchón» exige saber en
  qué área vive.
- **UX/UI:** escribir «tae», «reserva», «nombre», «exportar» lista las tarjetas de Ajustes con su área («Cuentas y reserva › Cuentas
  remuneradas»); Intro abre Ajustes en esa área y enfoca el primer campo de la tarjeta. Sin resultados: «Nada en Ajustes con "x" · Ver todo
  Ajustes». Teclado entero.
- **Retira:** el índice de anclas de Ajustes (ya escondido con R5).
- **Dependencias:** R5 graduada (13/12).
- **Voto:** **alta**, pequeña.

### N103 · «Solo mirar»: un candado de escritura para este dispositivo · **HECHA el 8/12: sin punto único de escritura, envolviendo localStorage, IndexedDB y fetch solo con el candado puesto**
- **Sección:** Ajustes › Hogar y cuentas, y la marca FC (un candado visible).
- **Problema:** A3 opción 1 deja entrar a la segunda persona con la sesión del hogar bajo la norma «mirar, no tocar». Una norma no evita un toque
  en un campo; una edición suya se sincroniza como si fuera del hogar.
- **UX/UI:** «Activar "Solo mirar" en este dispositivo» (con PIN de 4 cifras para quitarlo). Con él: todos los campos `readonly`, botones de
  guardar escondidos, la barra sin «+», un candado junto a la marca y una franja «Solo mirar · Quitar». Ninguna escritura llega al almacén ni a la
  nube (se bloquea en el punto único de escritura de N98, no pantalla a pantalla). Error si algo intenta escribir: nada visible, se anota para
  el informe de N26. 390 px y teclado: igual que siempre, con los campos de solo lectura anunciados.
- **Retira:** la condición (3) de A3 como norma.
- **Dependencias:** el punto único de escritura (compartido con N98).
- **Riesgo:** que un guardado se escape por una ruta no cubierta; mitigado con una prueba que recorre todas las vistas con el candado puesto.
- **Voto:** **la primera** de esta lista: ataca el mayor riesgo de la lista D-N74 sin servidor ni cambios de RLS.

### N104 · Inversión: la valoración del 1 de enero, guardada sola · **HECHA el 8/12 (tras `?v3=1`), sin guardar nada nuevo: la serie de WP-15 ya tenía las fechas**
- **Sección:** Inversión › Cartera (y D2 tras `?v3=1`).
- **Problema:** el diseño de Inversión pide «Este año» (aportado y mercado del año); la app no lo puede dar porque no guarda la valoración de cada
  posición al empezar el año. Hoy D2 tiene que decir «Desde que empezasteis».
- **UX/UI:** la primera valoración que el hogar haga a partir del 1 de enero se guarda también como «inicio de año» (con su fecha real, que se
  dice: «desde la valoración del 4/1»). Con ella, D2 pasa a «Este año» con la cascada del diseño (inicio → aportado → mercado → hoy). Sin ella:
  «Desde que empezasteis», como ahora. Nada que rellenar.
- **Retira:** nada; desbloquea la parte del diseño que falta.
- **Dependencias:** la serie de valoraciones (`valorar-cartera`, `canonical-portfolio-valuation.js`) ya guarda fechas: basta con marcar una.
- **Riesgo:** casi nulo.
- **Voto:** **alta**, y con fecha: tiene que estar antes del 1/1/2027 o se pierde un año.

### N105 · La cuota que se libera: cuando acaba un préstamo, la app propone a dónde va · **HECHA el 8/12 (tras `?v3=1`): aviso en Hoy y línea en el camino a deuda cero; sin escribir en el plan ni línea en la Agenda (tras su bandera)**
- **Sección:** Deuda › Plan y la Agenda (mejora de `camino-deuda-cero`, que dice cuándo acaba cada contrato pero no qué pasa después).
- **Problema:** el mes en que termina un préstamo, su cuota desaparece del plan y el dinero se diluye en el gasto variable sin que nadie decida.
- **UX/UI:** en la Agenda, el mes de la última cuota lleva una línea «Se liberan 240 €/mes desde marzo». Un mes antes, en Hoy: «El mes que viene
  se libera la cuota del coche · Pasarla a la siguiente deuda · A ahorro · Dejarla libre». Cada opción escribe en el plan desde ese mes y dice qué
  cambia (fecha de fin de la siguiente deuda o el colchón a 12 meses). Sin préstamos que acaben en 12 meses: nada.
- **Retira:** nada; cierra el bucle de la bola de nieve, que hoy se calcula pero no se ejecuta.
- **Dependencias:** contratos con fecha de fin (existen); la Agenda (N65).
- **Riesgo:** escribe en el plan: se enseña «Qué ocurrirá» antes y se deshace.
- **Voto:** **media-alta**.

### N106 · Mapa de teclado en el escritorio (y «?» para verlo) · **HECHA el 8/12 (tras `?v3=1`): globales y «?»; sin J/K ni «E»**
- **Sección:** toda la app en el escritorio.
- **Problema:** el escritorio se usa para las sesiones largas (cierre, clasificar, importar) y todo va a golpe de ratón; los atajos que existen
  (⌘K, flechas en pestañas) no se descubren.
- **UX/UI:** `?` abre una hoja con los atajos de la pantalla en que se está y los globales: `G H` Hoy, `G M` Movimientos, `N` nuevo gasto, `/`
  buscar, `J/K` en listas, `E` clasificar el elegido. Nunca con el foco en un campo. En el móvil no existe. Sin atajos propios en una pantalla: solo
  los globales.
- **Retira:** nada.
- **Riesgo:** choques con el lector de pantalla; los atajos de una letra se pueden apagar en la misma hoja.
- **Voto:** **baja**: útil, pero no mueve ni el dato ni la confianza.

## 2. Orden que propongo (cuando se descongele) y lo que cuestiono

1. **N103** (candado) y **N98** (historial): comparten el punto único de escritura y protegen a la segunda persona. Antes que ninguna función nueva.
2. **N104**, con fecha: antes del 1/1/2027.
3. **N100**, **N101** y **N102**: pequeñas y conectan lo que ya existe.
4. **N105** y **N99**.
5. **N97** solo si el informe de N26 mide un arranque lento; **N106**, la última.

**Lo que cuestiono de mi propia lista:** N99 y N106 añaden más de lo que retiran; si el hogar quiere menos superficie, son las primeras en caer.
Y ninguna de las diez arregla la causa de fondo de la previsión optimista (el plan no recoge el gasto con tarjeta): eso es N58/N77 y el diagnóstico
del 8/12, no una función nueva.
