# PV-7 · La foto del mes que viene (23/12/2026)

**Para qué.** PV-7 responderá «de N cobros y pagos previstos, cuántos llegaron en fecha y por su importe». Hay que comparar lo ocurrido con lo que la app preveía *entonces*, y eso no se guardaba:

| Ya existía | Por qué no sirve |
|---|---|
| Referencia original de Control (F2) | Guarda resultado, saldo máximo y mínimo; no cada partida |
| «N de M últimos cerca de ese día» (N167) | Compara con la fecha de hoy, que puede haberse corregido después |
| Foto de liquidez de los días 1 y 15 (WP-12) | Mide la caja a fin de mes, no cada partida |

**Qué hace esta entrega.** Guarda la foto. No pinta nada, no cambia cifras y no mide todavía. Se adelanta porque un mes que empieza sin foto no se puede reconstruir: con ella publicada antes del 1/1/2027, enero será medible.

## Reglas

- Durante un mes se fotografía el siguiente y se renueva si la previsión cambia. Al empezar, se congela: vale la última previsión guardada antes del día 1.
- Es la que enseña la app (trayectoria activa del motor diario), con los días movidos. Con «Prudente» o «Ahorro alto» puestos no se toma: son una capa temporal. F2 congela lo antes posible: son dos preguntas distintas y no se mezclan.
- Quedan fuera el gasto variable repartido, los traspasos y los proyectos: no tienen clave de partida.
- Se toma al abrir, tras la nube, y al salir de la app o volver a ella. **Límite:** si la app se cierra de golpe tras un cambio y no se vuelve a abrir antes del día 1, vale la foto anterior. Al elegir la versión de la nube se rehace con lo elegido.
- **Nunca pide una subida.** Se guarda en el dispositivo y viaja con el siguiente guardado, también si al llegar la nube se conserva la de este dispositivo por ser más tardía. La primera versión sí la pedía, y con el diálogo de «dos versiones» abierto pisaba en la nube lo del otro equipo (lo encontró la revisión).
- Almacén `foto-mes`, en la copia y la nube: clave de partida, fecha, importe y confianza. La clave de una asignación personal incluye el nombre de la persona, como en `personal-allowances`, que ya va en esa copia. 24 meses, unos 3 KB por mes.
- Dos dispositivos: unión por mes y, en el mismo mes, la foto más tardía. Nunca se fusionan dos hogares. Si se elige la nube y no trae la foto de un mes ya empezado, se conserva la de este dispositivo; y si llega con «Prudente» puesto, la del mes que viene no se rehace hasta volver a «Base».

## La medida (`canonical-acierto-mes.js`, `acierto-mes-ui.js`)

- Compara la foto con los movimientos de los extractos ya casados con su partida, con las mismas exclusiones que los reales (compras provisionales, adelantos, lo que está por revisar). Solo lee.
- **En fecha:** ±2 días. **En importe:** ±5 %. **Acierto:** las dos cosas.
- **Cambio de mes:** un cargo del 31 que entra el 1 cuenta donde se esperaba, y solo una vez. Manda la cercanía al día previsto, salvo que el hogar haya elegido mes.
- **Más cerca de otro mes:** lo esperado en los meses de al lado sale de su foto; sin ella, se supone el mismo día. Un movimiento más cercano a lo de otro mes no se da por suyo: queda sin comprobar, «puede ser este». Si el día era estimado, vale cualquiera del mes.
- **Adelantos:** se compara lo que cargó el banco, sin restar lo que otros devolverán. Una compra provisional con tarjeta cuenta como anotada a mano.
- **«No aparece»** solo si los extractos importados cubren el mes entero en todas las cuentas donde se ha visto la partida (la cobertura «estimada» no vale), no hay un movimiento suyo a menos de 15 días en otro mes y ninguno sin partida se le parece en importe. Si no, **«sin comprobar»** con su motivo, fuera del total medido.
- También sin comprobar: lo anotado a mano, lo pagado en varias veces en días separados (se enseña la suma), lo que se quitó del plan y una partida prevista dos veces en el mes.
- Si el día previsto era estimado, se dice: indicarlo en la partida es lo que más mejora el acierto.
- Pantalla: tarjeta en Plan › Previsión › «¿Me fío?» y una línea en Cierre › «El cierre alimenta el aprendizaje». Antes del primer mes medible, una frase que dice cuál será.

**Límites:** se miden los tres últimos meses y las cuentas se buscan desde tres meses antes. Un cargo sin partida y por otro importe no se detecta: por eso se dice «no aparece», no «no se cargó». Lo que llega sin estar previsto no se cuenta todavía.
