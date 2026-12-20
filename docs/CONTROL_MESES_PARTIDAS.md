# «Comparar meses › Por partidas» (Control financiero)

20/12/2026. Contrato propuesto por Claude en #854 y aprobado por Codex: «aprobado programar «Por partidas» dentro de «Comparar meses», con Totales por
defecto, grupos plegados con subtotales y sin media ni acumulado. Mantén el contrato de ventanas, años y retorno. Usa identificadores estables para
renombradas y homónimas, sin duplicar una partida al cambiar de grupo ni mover su histórico. Distingue ausencia de cero, cobertura parcial y borradores
excluidos. No recortes filas silenciosamente por rendimiento. Incluye las pruebas propuestas y paridad al céntimo de subtotales con el plan guardado.»
Donde la propuesta y la aprobación discrepan, manda la aprobación.

Código: `views/control-meses-partidas.js` (datos y tabla), `views/control-meses.js` (conmutador y herramientas compartidas), `views/prevision-v2.js`
(URL, historial y plegado sin repintar), `control-cuentas.css`. `app.js` no cambia. Pruebas: `tests/control-meses-partidas.test.cjs` (Node) y
`tests/control-meses-partidas.spec.cjs` (e2e a 390 y 1440 px).

## Contrato implementado

- **Conmutador** «Ver: Totales · Por partidas» (`role="group"`, botones con `aria-pressed`) en las herramientas de «Comparar meses». Totales por defecto.
  El modo va en la URL como `&vista=partidas` (omitido en Totales) y en `history.state.controlVista`; se lee como la ventana: URL (un valor que no sea
  `partidas` vale Totales), después la entrada del historial y después la memoria. Se conserva al recargar, con los años, al cambiar de ventana y al ir a
  Plan · Mes y volver (`#plan?desde=control-cuentas&mes=…&ventana=…&vista=partidas`). Cambiar de modo reemplaza la entrada del historial, igual que la
  ventana. Nada en almacenamiento.
- **Columnas**: las de Totales (3, 6 o 12 meses, el elegido a la derecha, cabeceras-botón que cambian el mes, «Sin datos» para un mes fuera del plan) y
  los mismos «‹ Año anterior» / «Año siguiente ›». «Ver detalle» es solo de Totales.
- **Filas**: un `<tbody>` por grupo (tipo y sección, como el seguimiento mensual: «Ingresos › sección», «Gastos › sección»), con una fila de subtotal
  cuyo encabezado es un botón (`aria-expanded`, `aria-controls` al `tbody`). Plegados por defecto. Plegar y desplegar no repinta: el foco se queda en el
  botón y se anuncia en la línea de estado. «Desplegar/Plegar todos los grupos» hace lo mismo con todos. Los grupos abiertos viven solo en memoria (al
  recargar vuelven plegados). Al final, «Ingresos · total» y «Gastos · total» (la suma de los subtotales del mes, no un acumulado entre meses).
- **Celdas**: en cada mes, la previsión vigente y el real. Vigente = plan guardado (`plannedValueForVisualRow`, la base de
  `previsionControlPlanGuardado`). Real = solo partidas con dato real (`hasActual`/`usado` de `planMesCollect`); el subtotal dice la cobertura
  («N de M partidas con dato real», «registrado parcial · N de M partidas», «sin dato real · 0 de M») y sin ningún dato el real es «—».
- **Signo**: el de Totales (`previsionControlCifra`): el gasto con «-» una sola vez, el ingreso con «+», el 0 sin signo («0 €»).
- **Sin** media, acumulado, original ni desviación por partida (la leyenda lo dice).
- **Sin recorte**: todas las partidas están en la tabla; las de un grupo plegado, con `hidden`. Con 12 meses y 150 partidas se pintan las 150 (prueba).
- **Cifras ocultas**: cada importe va en su propio nodo de texto con su «€»; el ojo los tapa todos.
- **Sin escrituras**: el módulo solo lee; las pruebas e2e registran cada escritura desde la primera interacción.

## Decisiones (lo ambiguo, resuelto por el lado conservador)

1. **Identidad**: la `key` de `planMesCollect` (`tipo:serie`), nunca el nombre. Una **renombrada** es una sola fila, con el nombre del mes más reciente
   de la ventana en que está y la nota «antes: …». Dos **homónimas** (mismo nombre sin tildes ni mayúsculas, distinta `key`, mismo grupo) son dos filas,
   rotuladas «homónima · 1 de 2» y «· 2 de 2» para que se distingan también con lector de pantalla.
2. **Cambio de grupo**: la partida sale **una vez**, en el grupo del mes más reciente de la ventana en que está (nota «antes en …»). Su histórico **no se
   mueve**: en los meses en que estaba en otro grupo, su celda enseña la cifra con «en el subtotal de …», y esa cifra cuenta en el subtotal del grupo de
   ESE mes (el del plan guardado de ese mes). Así cada subtotal mensual sigue siendo exactamente el de su sección en el plan guardado.
   **Trazabilidad desde el subtotal antiguo** (cambio pedido por Codex en la revisión de #894):
   - En cada mes afectado, la celda del subtotal del grupo antiguo lleva la nota «incluye 1 partida que ahora está en Gastos › B» (si son varias,
     cuántas y en qué grupo: «incluye 2 partidas que ahora están en …; incluye 1 partida que ahora está en …»). Se ve con el grupo plegado y no lleva
     importes (cifras ocultas no tiene nada que tapar en ella).
   - El botón del grupo resume «N partidas · M ahora en otro grupo»; si ya no le queda ninguna propia en la ventana, «sin partidas propias en la ventana
     · M ahora en otro grupo». El grupo sigue apareciendo con su subtotal histórico.
   - Al desplegarlo, por cada partida trasladada hay una **fila-referencia** (`data-control-partidas-referencia`) **sin importe propio** (no se duplica
     la cifra): «<partida> · ahora en <grupo>», «Su cifra de <meses> cuenta en este subtotal; se ve en su fila de <grupo>» y el botón «Ir a la partida en
     <grupo>» (≥ 44 px), que despliega el grupo de destino sin repintar, lleva el foco al encabezado de la fila de la partida (`tabindex="-1"`) y lo
     anuncia. Se eligió fila-referencia (y no solo la nota) porque deja localizar el origen al desplegar y es navegable con teclado y lector.
   - Así, en cada grupo y mes: partidas propias + trasladadas = subtotal, y cada cifra cuenta en un solo subtotal (probado).
3. **Ausencia ≠ cero**: partida o grupo que no está en el plan de un mes: «—» con «no está en el plan» (`data-estado="ausente"`); un 0 guardado: «0 €»;
   un mes fuera del plan: «—» con «sin datos». Las filas de total por tipo siguen a Totales: sin partidas de un tipo ese mes, «0 €» (como Totales).
4. **Borradores**: no cuentan ni en importes ni en nombres (se usa el nombre guardado). Si hay cambios sin guardar en los meses de la ventana, la leyenda
   lo dice («Hay N cambios sin guardar en estos meses: no cuentan aquí»). El seguimiento mensual de un mes sí los incluye y los rotula; por eso la paridad
   con él se comprueba sin borradores.
5. **Una misma `key` dos veces en un mes** (no debería ocurrir): una sola celda con la suma; cada importe sigue contando en el subtotal de su sección.
6. **Orden**: Ingresos y después Gastos; dentro, el orden del mes más reciente en que aparece cada grupo o partida (para el mes elegido, el del
   seguimiento mensual).
7. **Carga**: el módulo se carga con `defer` junto a `control-meses.js` (≈ 1 petición y pocos kB más al abrir Hoy; N151 medido dentro de su tolerancia).
   La propuesta decía que no movería N151 porque Control no carga al abrir Hoy; no es así para los `views/*.js` con `defer`, pero el aumento es menor.

## Paridad probada

- Para cada mes y tipo, la suma de subtotales = `previsionControlPlanGuardado(mes).ingresos/gastos` al céntimo (con céntimos que no suman redondo).
- Cada subtotal = la suma de las partidas de esa sección en `planMesCollect` de ese mes (sin borradores).
- «Ingresos/Gastos · total» pinta lo mismo que «Ingresos/Gastos · previsión vigente» y «· real» de Totales; real y cobertura = `previsionControlReal`.
- e2e: además, el subtotal de una sección en el mes elegido = el del seguimiento mensual.
- Sin doble cómputo con partidas trasladadas (Node): escenario A (la única partida del grupo se trasladó) y B (una se traslada y otras se quedan), y
  varias trasladadas a destinos distintos: propias + trasladadas = subtotal por grupo y mes; suma de partidas = suma de subtotales = plan guardado.
  e2e a 390 y 1440 px con los dos escenarios: notas con el grupo plegado, fila-referencia, «Ir a la partida» con teclado y foco, sin importes en notas.
