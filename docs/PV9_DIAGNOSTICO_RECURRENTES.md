# PV-9 · Lo que se repite y el plan no cuenta: qué hay ya y qué falta (23/12/2026)

Diagnóstico leído en el código, corregido tras una revisión independiente que encontró cuatro funciones que la primera versión no recogía. No construye nada
ni cambia cifras. **PV-9 ya está repartida por la app**: otro detector sería redundante.

## Lo que ya hay

| Dónde | Qué detecta | Qué deja hacer |
|---|---|---|
| Movimientos › avisos del extracto, «Sin partida en el plan» (`canonical-statement-anomalies.js`) | Un cargo al mes durante 3 meses seguidos, importe parecido, visto en los últimos 45 días y con al menos dos **sin clasificar** | Tres respuestas («Es algo real», «Es normal», «Es normal siempre»). No lleva al plan |
| **Plan › Previsión, «¿Me fío de la previsión?»** (N55, `canonical-forecast-contrast.js`) | Cobros y cargos **clasificados** que el plan de esos meses no tenía: «Salen X al mes y el plan no lo cuenta» | Nada en ese caso: «Ajustar» solo toca meses que ya tienen importe |
| **Plan › Partidas, «Revisión base cero del plan»** (WP-34, plegada) | Partida con 3 meses reales y un importe futuro distinto, también 0 | «Ajustar a X € al mes», en el borrador. Solo si la partida existe en los meses futuros, su importe es igual todos los meses y no lo manda otra cosa |
| Mapa anual, cargos «cada N meses» (`mapa-pagos-ui.js`) | Los que faltan en algún mes del plan. No los mensuales | Ir a ese mes |
| Plan, «El año pasado, este mes» (N9) | Cargos del mismo mes del año anterior sin previsto | «Ponerlo en el plan» |
| Plan del mes, «Preparar el plan de 2027» (`canonical-plan-2027.js`) | Las partidas a 0 € todo el año siguiente | No propone nada: indica añadirlas en Partidas |
| Movimientos y Análisis › Recibos que se repiten (N19, A16-3) | Recibos, subidas y cargos no mensuales. No miran el plan | Ver, y repetir un cargo |
| Deuda › Contratos (N176, `?v3=1`) | Cuotas de contrato fuera del plan | «Añadir al plan…», con el efecto antes de guardar y «Deshacer» |

## Los huecos reales

1. **La partida tenía importe y deja de tenerlo en los próximos meses.** «¿Me fío de la previsión?» compara con el plan de los meses pasados y dice **«Cuadra»**,
   aunque la previsión ya no cuente ese cargo. La revisión base cero solo lo vería si el importe ya es 0 en todos los meses
   siguientes; si desaparece más adelante, lo toma por un pago estacional y calla. Es el más peligroso: una tranquilidad falsa.
2. **«El plan no lo cuenta» no ofrece solución** en la misma fila.
   Y si la partida ya se ha añadido, lo sigue diciendo hasta que cambia el mes típico de los tres comparados.
3. **El aviso de Movimientos no enlaza ni con clasificar ni con el plan.**

## Propuesta: completar «¿Me fío de la previsión?», sin otro aviso

- **Hueco 1:** decir «Sale X al mes y el plan deja de contarlo desde [mes]», en lugar de «Cuadra».
- **Hueco 2:** «Añadir al plan…», con el efecto en el mínimo antes de guardar y «Deshacer», **solo si esa partida no tiene importe en los próximos meses**. Si ya lo
  tiene, la frase dice que está añadida.
- **Dónde escribe:** en la misma partida y en el mismo sitio que «Ajustar» (`seriesOverrides`). N176 crea una partida nueva: copiarlo tal cual la duplicaría.
- **Hueco 3:** un enlace desde el aviso de Movimientos. Se conservan sus tres respuestas.

**Riesgos.** Que un cargo deje de estar en el plan puede ser correcto: un préstamo que termina o una baja. Por eso se pregunta «¿Ha terminado?» y se recuerda la
respuesta; nunca se añade solo. Las partidas de deuda, ya vigiladas en Contratos, quedan fuera. Si hay otro pago previsto parecido, se dice, para no contarlo dos veces.

**Visto de paso, sin corregir:** con un cargo clasificado y dos sin clasificar, el aviso de Movimientos dice «no está en ninguna partida», y uno sí lo está.

**El propietario dijo que sí el 24/12/2026** («Seguimos ?», a la pregunta de si empezar por este aviso). Aprobó el diseño ese mismo día, con capturas (#935).

## Construido (24/12/2026)

- `canonical-forecast-contrast.js`, `deja`: el cargo llegó el último mes completo y al menos dos de los tres, y el plan se queda a cero desde un mes **hasta el
  final** de los próximos doce, tres meses o más. Un pago de temporada, que vuelve, no se pregunta. Tampoco si el hogar quitó la partida de ese mes.
- **Ajuste sobre la propuesta:** «Añadir al plan…» también sale cuando el plan deja de contarlo más adelante. Solo rellena los meses que están a cero; los que
  ya tienen importe no se tocan. Dejarlo sin salida habría repetido el hueco 2.
- `views/plan-falta.js` (se descarga al pulsar): el efecto antes de guardar, el pago parecido y «Ha terminado» (`scenarioSettings.planTerminados`, en la copia y
  la nube). Un cargo de un mes posterior a la respuesta vuelve a preguntar.
- **Arreglado de paso:** una partida creada por el hogar es una fila por mes, y el contraste leía su primera fila para todos los meses. «Ajustar 12 meses» contaba
  y escribía meses en los que la partida no estaba. Y una partida con cargos sin fila en los meses comparados no aparecía.
- Movimientos: «Ponerle partida» abre Clasificar con ese cargo delante. Las tres respuestas siguen igual.
- **Corregido tras la revisión independiente (24/12; 11 puntos en la primera pasada, dos alteraban cifras):** no se ofrece añadir lo de los bloques variables (ya lo cubre «Gasto variable estimado») ni deuda en otro
  bloque; «Deshacer» conserva las filas con un gasto real y los meses cerrados; un 0 escrito a mano se avisa y un mes cancelado no se toca; al añadirla, la frase
  dice que ya se cuenta.
