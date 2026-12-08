# Diagnóstico de la previsión con las capturas del 8/12/2026 (H1-H7)

> Hecho con las seis capturas del hogar del 8/12 (tarde) y el código. **Sin cifras ni nombres del hogar**: aquí van solo las conclusiones
> y los órdenes de magnitud en relativo; las cifras están en la conversación. Sigue a `docs/TAREAS_N65-N74_DESDE_2026-12-23.md` §1.

## 0. En una frase

**La previsión a 12 meses es optimista de forma estructural, no por un fallo de cálculo:** el plan no recoge el gasto diario que se paga
con tarjeta y cuenta un cobro mensual muy por encima de lo que llega. Con lo medido, **el ahorro que enseña para los próximos 12 meses se
queda cerca de cero**: los dos errores juntos son del mismo orden que todo el ahorro previsto. Además, el «momento más justo» de hoy es
un artefacto de una convención de fechas (H7). Lo primero es de datos del plan (lo arregla el hogar); lo segundo era de la app y lo
arregla N90 (D-N81).

## 1. Hipótesis, una a una

| | Hipótesis (8/12, mañana) | Veredicto | Evidencia |
|---|---|---|---|
| H1 | Hoy ya lleva cifras de la previsión | **Se mantiene** | Código (`views/hoy-v2.js`); no cambia con las capturas |
| H2 | «Ajustar 12 meses» deja el mes trece como estaba | **Se mantiene, sin urgencia** | Con el freno nadie lo pulsa; se arregla con N75 + N77 el 23/12 (D-N82) |
| H3 | Un ingreso con extras en varios meses | **Confirmada y medida** | El cobro del local llega cada mes por el mismo importe, día 1-2, y **dos veces al año con un extra (junio y noviembre)**; no hay extra en diciembre. El plan reparte unos extras mayores que los reales; «Ajustar» los borraría. B3 ya se puede hacer **a mano**: el importe de siempre cada mes y el extra en junio y noviembre |
| H4 | El variable es sobre todo tarjeta, con error mensual grande | **Confirmada** | La liquidación de una tarjeta es casi todo el variable medido; el plan no tiene nada en esa partida y el previsto casi no reserva gasto diario (desvío medio de casi el 100 %; error de la propia medición, cerca de la mitad). Pide banda (N79) |
| H5 | La fila de Hacienda es solo pasado | **Descartada para esa fila: es lo contrario** | Tiene futuro, y es **el mayor ingreso inflado**: el plan cuenta de aquí en adelante algo más del doble de lo que llega cada mes. Falta saber qué es ese cobro (pregunta al hogar) |
| H6 | Las salidas a 12 meses no cuadran con lo medido | **Confirmada y explicada** | Las salidas del plan a 12 meses son menos de la mitad de lo medido (variable + cuotas). La diferencia es sobre todo el gasto con tarjeta sin partida en el plan; también hay asignación cruzada entre tarjetas de dos titulares (una fila con plan y sin real, otra con real y sin plan: N80) |
| H7 | Aviso de suelo hoy | **Explicada: artefacto + posible doble descuento** | Veinte pagos sin día conocido se ponen **el día 8 por convención** (`canonical-timing.js`, «estimación alisada»); hoy es 8, así que el punto más justo cae hoy. Y el saldo es de hoy mientras el último extracto es de hace seis días: si alguno de esos pagos ya se cobró, se resta dos veces. Ya no está bajo el suelo. **N90 lo dice en pantalla** |

## 2. Lo que no se pudo cerrar

- **«Qué hay dentro»:** la tabla mensual llegó otra vez cortada (hasta abril de 2025). Ya no hace falta: la cifra base y el error bastan.
- **Las cuotas de deuda medidas frente a las del plan:** la media medida es alta y parte puede ser de financiaciones de tarjeta; no se
  cierra con estas capturas.
- **Las 44 partidas que no salen en la tabla de «¿Me fío?»:** solo se ven las ocho que más se apartan; el resultado puede cambiar algo.
- **El cobro de la fila de Hacienda:** respondido el 8/12: devoluciones de la Renta y lo que no cabe en otra partida (gastos de viaje,
  ingresos inesperados). Tres naturalezas en una fila: ninguna cifra mensual única la prevé bien. Se separa (§3, paso 1).

## 3. Qué hace falta para enseñar una previsión creíble (en orden)

1. **El hogar:** separar la fila de Hacienda con lo que la app ya tiene (sin construir nada): una partida nueva «Devolución de la
   Renta» (ficha del movimiento › «+ Nueva partida»), prevista **una vez al año, en el mes en que suele llegar** y por lo prudente (la
   menor de los últimos años); lo inesperado se queda en la fila de siempre con **previsto 0** (no se presupuesta lo que no se espera);
   los reembolsos de gastos de viaje, como **adelantos** («¿Os lo devuelven?» en la ficha del gasto), porque no son ingreso del hogar.
   El previsto, con Plan › Partidas › «Modificar una serie completa» («Cambiar importes», «Nuevo real» vacío), nunca con «Ajustar».
2. **El hogar:** B3 a mano: el local, el importe de siempre cada mes y los extras en junio y noviembre.
3. **D-N86 respondida el 8/12: sí.** levantar el freno solo para «Usar lo medido en la previsión desde enero», que es la corrección del gasto diario.
   Sin N75 (vista previa del suelo) se aplica a ciegas: por eso, con una captura de «¿Llego?» antes y otra después, **sin recargar entre
   medias** (se deshace hasta recargar). Ojo: **no** añadir además la tarjeta como partida, porque el variable medido ya la incluye
   (contaría dos veces).
4. **Claude:** N90, hecho como arreglo E1 (D-N81).
5. Después del 23/12: N80 (tarjetas por titular), N78 (naturaleza de la partida) y N79 (banda).

## 4. Consecuencia para D-N78 y para el crédito

El hogar respondió D-N78 (a) «tal cual» **antes de este diagnóstico**. Con él, enseñar la previsión tal cual es enseñar un ahorro a 12
meses que lo medido no sostiene. **Más grave que la demostración:** la decisión del crédito (D-N69) se apoya en esta previsión; con ella,
cualquier cuota parece asumible. Se pidió reconsiderar (D-N85) y el hogar respondió el 8/12 **(e)**: corregir los datos antes del
viernes 11/12 y enseñarla el sábado; si el viernes no está, (c), el 22/12.
