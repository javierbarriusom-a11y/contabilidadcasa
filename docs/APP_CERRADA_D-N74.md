# D-N74 · «App cerrada»: la lista contra la que se trabaja hasta enseñarla

> **Aprobada por el hogar el 4/12/2026**, entera y tal como se propuso: «Ok a lo que propones» a las cinco preguntas (a)-(e).
> **Desde ese día solo se construye lo que está en esta lista, más los arreglos de fallos** (regla E). Toda idea nueva va a la sección
> «Después de enseñarla», al final. Este documento se actualiza (columna «Hoy») cada vez que un punto cambie de estado.

**Qué significa «cerrada»:** no que tenga todo, sino que **deja de cambiar** y que lo que se enseña es estable y cierto.
**Para quién:** el hogar la enseña a la segunda persona, que **solo consultará** (respuesta c).

## Las respuestas del 4/12

| Pregunta | Respuesta |
|---|---|
| (a) La lista y la regla de congelación (E1 y E2) | **Sí**, las dos |
| (b) El crédito | **Fuera** de la lista: va a «Después de enseñarla» (depende de cifras de terceros, D-N69 a) |
| (c) La segunda persona | **Solo consulta**. N33 (dos móviles escribiendo) queda fuera. *Corrección del 4/12: lo que se le dijo al hogar («el enlace de solo lectura que ya existe») no enseña la app; la vía es la invitación «Solo lectura» al hogar compartido (ver A3)* |
| (d) Fecha | **Objetivo 22/12/2026**; **reserva 10/1/2027** si B1 o C1 no llegan. No se enseña con cifras dudosas. **D-N77 (6/12): se enseña el sábado 12/12/2026** y el 22/12 pasa a ser el día de declararla «cerrada» (cuando D1 cumpla su ventana) |
| (e) Umbrales | **90 %** del gasto de los 3 últimos meses con partida; **10 %** de desviación como máximo en las partidas que más pesan |

## A. Los datos están a salvo (bloqueante)

| # | Criterio | Cómo se comprueba | Quién | Hoy (4/12) |
|---|---|---|---|---|
| A1 | La app instalada en el iPhone, la nube activa y una copia de 30 días o menos | Informe de N26: `instalada: true`, `nube: true`, `copiaDias` ≤ 30 | El hogar, 5 minutos (N25 publicada: Ajustes › Datos trae los pasos). **Orden: copia → pantalla de inicio → entrar en la nube** | ✅ **Hecho según el hogar (6/12):** copia, pantalla de inicio y nube. Se confirma en el informe de N26 del 18-20/12 (`instalada`, `nube`, `copiaDias`) |
| A2 | La restauración probada una vez | Elegir la copia en Ajustes › Datos; «Probar la copia» (N36) dice cuántos movimientos tiene y hasta qué día llega, sin restaurar nada | El hogar, 2 minutos | ✅ **Hecho según el hogar (6/12)** |
| A3 | La forma de entrar de la segunda persona, probada | **Corregido el 4/12:** el «enlace de solo lectura» (A19-1) no enseña la app, solo una vista redactada para un asesor. La vía es **invitarla al hogar compartido con el rol «Solo lectura»** (Ajustes) y que entre con su cuenta en su iPhone. **Nunca se ha probado de verdad (E10)**. **Revisado en el código el 4/12:** la invitación tampoco comparte los datos (la RLS de cada tabla financiera es `auth.uid() = user_id`; el rol «Solo lectura» solo deja ver el hogar y sus miembros). Con su propia cuenta vería una app vacía. **Decisión del 4/12 (delegada en Claude): opción 1**, que entre en un dispositivo con la sesión del hogar, con tres condiciones: (1) el hogar abre antes Ajustes una vez, para que nada se suba al entrar ella; (2) la primera vez, con el móvil del hogar al lado y sin cambios a medio hacer; (3) regla «mirar, no tocar». Compartir de verdad con su cuenta va a «Después de enseñarla» | El hogar, con las tres condiciones | ⏳ Decidida la vía; **sigue siendo el mayor riesgo de la lista** |

## B. Las cifras son de fiar (bloqueante: enseñar una cifra mala quema la app)

| # | Criterio | Cómo se comprueba | Quién | Hoy (4/12) |
|---|---|---|---|---|
| B1 | **≥ 90 %** del gasto de los 3 últimos meses con partida | El dato «con partida» del informe de N26 | El hogar clasifica. **No hace falta código** (comprobado el 4/12): Movimientos ya dice «faltan X €; bastan los N conceptos que más suman» y Clasificar los ordena por importe; al clasificar, «Recordar también por palabras» crea la regla. Las «reglas en bloque» que propuso Claude **no se construyen**: el hogar retiró «aceptar en bloque» el 13/11 | ✅ **Hecho según el hogar (6/12)** (el 4/12 estaba en 76 %). Se confirma con el dato «con partida» del informe de N26 del 18-20/12 |
| B2 | La previsión contrastada: en «¿Me fío?», las 10 partidas que más pesan, ajustadas o con desviación ≤ 10 % | El contraste de N55 y «Ajustar 12 meses» (N56) | El hogar, unos 15 minutos con la pantalla | ⏳ **Pospuesto (6/12, el hogar: «si lo podemos posponer, genial»):** el paso de las 10 partidas («Ajustar 12 meses») pasa a «Después de enseñarla»; **sacar el cobro incierto y mirar el suelo se hacen el día antes (21/12), tras B4** (5 minutos). **6/12 (D-N76):** se puede hacer ya, con la hoja; el cobro incierto es el de febrero (B3). **Y, por prudencia (5/12), fuera del plan base todo cobro de fecha y cuantía inciertas** (el hogar pone la línea a 0 en Plan › Partidas y mira que ningún punto posterior baje del suelo). Vuelve al plan cuando sea seguro o llegue en un extracto. Sin ponderarlo (es todo o nada) ni moverlo de mes (la fecha es lo más incierto) |
| B3 | El ingreso del día 1 resuelto | Respuesta a **D-N70 (f)** y, si es la paga extra, su línea propia (resto de N57) | El hogar responde, Claude construye | ✅ **Resuelto con el hogar (6/12):** el cobro de principios de enero es el **alquiler del local**, en el día aprendido de los extractos (N57): la fecha está bien. **Pero su importe estaba inflado:** la extra de impuestos (dos veces al año, en la misma partida) se había repartido en todos los meses con «Ajustar 12 meses» (N56 con la media). Arreglado el cálculo (**D-N76: mediana**, y frente a lo previsto de aquí en adelante) y el hogar corrige sus datos con la hoja: el local a su mes típico y la extra solo en junio y noviembre. El cobro grande de febrero es el **cobro de fecha y cuantía inciertas** (B2). Sin línea propia nueva |
| B4 | El saldo cuadra con el banco el día que se enseña | Extracto importado hace 7 días o menos; la línea de N59 dice «el saldo pasa a ser el del extracto» | El hogar | ⏳ Se comprueba ese día |
| B5 | Noviembre cerrado y firmado | Cierre del mes firmado; la carta del mes sin «por clasificar» | El hogar | ✅ «Noviembre ya está firmado» (el hogar, 4/12) |

## C. Se entiende sin explicaciones (bloqueante: es para la segunda persona)

| # | Criterio | Cómo se comprueba | Quién | Hoy (4/12) |
|---|---|---|---|---|
| C1 | **Prueba de los cinco minutos:** abre la app sin explicación y responde «¿cómo vamos este mes?», «¿llegamos?» y «¿qué hay que hacer?» | Se mira y se apunta dónde duda (la entrevista de N15, en directo) | El hogar, o un ensayo con ojos nuevos | ✅ **Hecho según el hogar (6/12)**, sin dudas apuntadas en la hoja |
| C2 | Sin jerga sin explicar: «partida», «suelo», «colchón», «devengado», «de verdad libre», «firmado»… | Cada término de Hoy y Previsión con su «¿qué es esto?» de una línea (**N31**) | Claude; **el hogar revisa los cinco textos** | ✅ **Hecho el 4/12** (N31: disponible, suelo, reserva protegida y colchón en Hoy; suelo, de verdad libre y partida en la Previsión: los que se ven sin abrir el detalle; «devengado» y «firmado» no salen ahí). Pasa a ✅ cuando el hogar dé por buenos los textos o C1 no tropiece con ninguno **6/12: ✅ por su criterio: C1 pasó sin tropezar con ningún término.** |
| C3 | Ajustes reducido de 59 a unos 25 titulares | La decisión del **14/12** (N18) | El hogar decide, Claude ejecuta | ➡️ **Fuera de esta vuelta (D-N77, 6/12):** la segunda persona solo consulta y no entra en Ajustes; tocar muchas pantallas justo antes de enseñarla es el mayor riesgo. Pasa a «Después de enseñarla»; la decisión de N18 sigue pendiente, sin fecha |
| C4 | Ninguna pantalla con cifras que no sean del hogar | Retirar «Plan deuda óptimo» (**N46**, cifras fijas en el código) y revisar que no quede otra | Claude, **con el «sí» expreso a retirar N46** (retira una pantalla: se confirma antes) | ✅ **N46 retirada el 4/12** (decisión delegada en Claude), reversible: la pantalla solo dice que se ha retirado y lleva a Deuda › Plan. **Revisado que no quede otra (5/12):** el «Presupuesto mensual recomendado» de Versiones anteriores › Cuadro de mandos (`#visual-detail`) lee esas constantes, pero no casa ninguna (busca CaixaBank y Bankinter; en el código solo quedan «Entidad A» y «Entidad B») y no llega a pantalla ninguna cifra de ejemplo (comprobado en el navegador con la demo: 0 deudas objetivo). *Corrección: el 4/12 Claude dijo que sí las enseñaba.* Lo demás sale del plan del hogar, salvo «Colchón deuda» y «Hucha Coche», un reparto del excedente con una regla fija del código: no es una cifra ajena, sino un «recomendado» que nadie decidió. **El hogar, 5/12: «no lo toques»** |

## D. Estable (no bloquea el primer vistazo, sí darla por cerrada)

| # | Criterio | Cómo se comprueba | Hoy (4/12) |
|---|---|---|---|
| D1 | Cero fallos en el informe de N26 durante 2 semanas de uso normal | `fallos: {}` en el informe del 18-20/12 | ✅ Un solo día; falta la ventana |
| D2 | El tema clásico queda como red, escondido | Nadie lo usa (N40); se queda como salida de emergencia | ✅ `clasico: false` |

## E. La regla de congelación

1. **Solo se construye lo que está en esta lista, más los arreglos de fallos.** Lo demás va a «Después de enseñarla».
2. ~~Las 10 propuestas de cada conversación (D-N62 c) son puntos de esta lista o recortes, no funciones nuevas, hasta que se declare cerrada.~~ **Retirada por el usuario el 8/12 (D-N80):** las 10 propuestas de cada conversación son **funcionalidades nuevas** (regla permanente en `CLAUDE.md`); van a «Después de enseñarla» y no se construye ninguna sin el «sí» del hogar (la regla 1 sigue).
3. **Se declara «cerrada»** cuando A, B y C estén en ✅ y D1 haya pasado su ventana de dos semanas. ~~Ese día se enseña.~~ **D-N77 (6/12, el hogar: «1 sí, 2 fuera, 3 el sábado 12»):** enseñarla y darla por cerrada se separan, como ya decía el bloque D («no bloquea el primer vistazo»). **Se enseña el sábado 12/12** con A, B y C en ✅ (C3 fuera) y un informe de N26 del 10-11/12 sin fallos; **se declara cerrada hacia el 22/12**, con D1 cumplido. Si el informe del 10-11/12 trae un fallo, se vuelve al 22/12 sin discutirlo.

**Arreglo de fallo del 8/12 (regla E1, D-N81): N90.** La previsión decía «el momento más justo, hoy» porque hoy era día 8 y los pagos sin día conocido se ponen el 8 por convención, y restaba dos veces lo ya cobrado si el saldo era más reciente que el extracto. Ahora una línea lo dice; ninguna cifra cambia (`docs/DIAGNOSTICO_PREVISION_2026-12-08.md`).

**Segundo arreglo de fallo del 8/12 (regla E1):** «Usar lo medido» (levantado por D-N86) podía contar dos veces una tarjeta: el gasto medido ya incluye sus compras y la fila del plan que la representa, sin movimientos, seguía con su previsto. Ahora «Qué ocurrirá» lo avisa, con la fila y su previsto al mes, antes de «Aplicar»; ninguna cifra cambia sola.

**Arreglo de fallo del 4/12 (regla E1):** en el gráfico de la Previsión, la etiqueta más baja del eje («0 €» o la que tocara) se pisaba con «hoy» en la esquina; ya no se pinta cuando choca.

## Reparto y orden

- **Lo que hace Claude:** ~~C2 (N31)~~ y ~~N46~~ hechos el 4/12; B3 (cuando llegue D-N70 f) y revisar en el código qué ve un «Solo lectura» antes de A3. B1 no necesita código.
- **Calendario de D-N77:** hoy, B3 de la hoja (corregir el local y el cobro de febrero, que es B2 a medias) y A3 (10 minutos); del 7 al 10/12, uso normal con las cifras corregidas; el 10-11/12, el informe de N26 («Copiar el informe» en Ajustes › Uso de la app), el extracto (B4) y mirar el suelo (B2); **el 12/12, se enseña**.
- **Lo que hace el hogar (unas 2-3 horas en total):** A1, A2 y A3 (10 minutos), B1 (clasificar: lo más largo), B2, B4, ~~B5~~, C1 y la decisión de C3 (14/12).
- **El cuello de botella es el tiempo del hogar, no el código:** si B1 y C1 no tienen su rato reservado, la fecha pasa al 10/1 aunque el código esté.

## Después de enseñarla (aparcado por la regla E)

**9/12 (11): índice único de lo no construido y el «Panel de previsión» (propuestas, sin construir).** Todas las N pendientes están en `docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md`; el refactor de la Previsión pedido el 9/12 es la continuación de N65-N84 en `docs/PROPUESTA_PREVISION_PANEL_2026-12-09.md` (**D-N90 pedida**). Nada se construye antes de la respuesta; la Agenda sigue tras `?agenda=1`.

**10/12: tanda N118-N127 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-10_N118-N127.md`).** El hogar aprobó **N121** (cifras gemelas) y **N123** (el iPhone como laboratorio), que se construyen ya porque no cambian lo que se enseña (una es una prueba y la otra va al informe de N26), y mandó **el resto (N118-N120, N122, N124-N127) a esta sección**. Índice en `docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md` §2.9.

**9/12: «¿Te sirve?» enlazado a la capacidad (aprobado por el hogar, a «Después de enseñarla»; N117).** Hoy la respuesta a una novedad (`medidor-utilidad`, DEC-45) solo cuenta como «acción»/«descarte» de la función genérica «Novedades»: no dice qué capacidad sirve o no. Se enlaza cada respuesta a la capacidad de `docs/gobierno/capacidades.json` a la que pertenece la novedad (el guardián ya exige que toda novedad esté en una), para que el informe de N26 y la revisión del 14/1 digan «a esta capacidad le dijisteis no». **Sin construir** (congelación, regla E1). Pendiente de decidir al construir: la respuesta vive por dispositivo y no se funde entre móviles; comprobar si `medidor-utilidad` entra en la copia (ARQ-6); y que una respuesta «no» solo informe, nunca retire nada sola.

**El refactor de la Previsión, la «Agenda de movimientos futuros» y N65-N74** (encargo del 5/12, `docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md`). **D-N75 (a) respondida el 5/12: «opción 2»:** la fase A (solo lectura) se construye ya, **solo con `?agenda=1`**, sin tocar lo que se enseña; las fases B-E, después de enseñarla, el crédito y N64 (D-N69), N33 (dos móviles), ver un cobro incierto «con y sin» en la Previsión (hoy los escenarios no tienen ingreso extraordinario), la regla fija de «Colchón deuda» y «Hucha Coche» del Cuadro de mandos antiguo (quitarla o que la decida el hogar), compartir los datos con la cuenta de la segunda persona (A3 opción 2; hoy la RLS no lo permite), el fallo de que abrir Ajustes pide una subida (`ensureOwnership`), N60, N62, N63, N29, N30 y el resto del backlog de las propuestas N25-N64. No se borra nada: se retoma
cuando la app esté cerrada.

**8/12 (4): D-N88 respondida («N107 y N109 sí, semanales, y arregla N115 (a)»).** De N107-N116 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-08_N107-N116.md`) pasan aquí **N107** (copia cifrada) y **N109** («Preparar diagnóstico»), las primeras en construirse al descongelar; las otras ocho quedan como propuesta. **N115 (a)** se hizo el 8/12 como arreglo de accesibilidad (tema v2: contraste y letra mínima).

**8/12 (3): N103 hecha, «Solo mirar».** Para A3: antes de que entre la segunda persona, Ajustes › Cuentas y reserva › «Poner "Solo mirar"» (con `?v3=1` en la dirección) y un PIN. Con él, nada de lo que toque se guarda ni se sube. Sustituye la condición (3) («mirar, no tocar») por un mecanismo; las condiciones (1) y (2) siguen.

**8/12 (2):** se suman las **diez propuestas N97-N106** (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-08_N97-N106.md`: Hoy instantáneo, historial de cambios con deshacer, lista de espera de compras, del cobro a la decisión, vista previa de una regla, ⌘K para Ajustes, candado «Solo mirar», la valoración del 1 de enero, la cuota que se libera y mapa de teclado). Y, con D-N87, **el rediseño se termina tras `?v3=1`** (no cambia lo que se enseña el 12/12).

**8/12:** se suman las **diez propuestas N87-N96** (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-08_N87-N96.md`: bancos conectados, bandeja única, de dónde sale cada cifra, previsión anclada al último saldo, diario de decisiones, documentos, la Renta en la Agenda, resumen semanal para compartir, modo esencial y metas con fecha).

**7/12:** se suman las **diez propuestas N75-N84** (`docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md` §10: vista previa del suelo, libro de ajustes, alcance del ajuste, naturaleza de la partida, banda de incertidumbre, tarjetas por titular, borrador, ficha de consulta, calendario, ritmo del mes). **Posible fallo E1 sin confirmar:** «Ajustar 12 meses» escribe solo 12 meses y deja lo posterior como estaba; se confirma el 8/12 con la Agenda en «12 meses» y, si es real, se arregla como fallo.

**10/12 (después): N118 reabierta por el hogar y hecha antes del 12/12** (definición «liquidez sobre la reserva protegida», cifra de Hoy la de hoy). Cambia cifras visibles del colchón (Hoy 1,2 → 0,7; Previsión/Análisis/Escenarios 3,1 → 1,2 a final de mes) pero no añade superficie. Ver `PROJECT_STATE.md` (10/12 (3)).
