# PV-9 · Lo que se repite y el plan no cuenta: qué hay ya y qué falta (23/12/2026)

Diagnóstico leído en el código. No construye nada ni cambia cifras. **La mayor parte de PV-9 ya existe**, así que otro detector sería redundante.

## Lo que ya hay

| Dónde | Qué detecta | Qué deja hacer |
|---|---|---|
| Movimientos › avisos del extracto (`canonical-statement-anomalies.js`, «Sin partida en el plan») | Un cargo al mes durante 3 meses seguidos, importe con ±10 %, sin clasificar y visto en los últimos 45 días | «Es algo real», «Es normal», «Es normal siempre». **No lleva a ninguna solución** |
| Movimientos y Análisis › Recibos que se repiten (N19, A16-3) | Recibos mensuales, subidas de precio y cargos no mensuales | Ver, y repetir un cargo como movimiento. No mira el plan |
| Gasto variable (`canonical-variable-recalibration.js`) | Lo repetido y sin clasificar, para no contarlo como gasto del día a día | Informativo |
| Deuda › Contratos (N176, `?v3=1`) | Cuotas de contrato fuera del plan | «Añadir al plan…», con el efecto antes de guardar y «Deshacer» |

## Los huecos reales

1. **Cargo clasificado en una partida que no tiene importe en los próximos meses.** El aviso solo mira lo no clasificado: una vez clasificado, calla, y la
   previsión sigue sin contarlo. Es el hueco más grave, porque parece resuelto.
2. **El aviso no ofrece solución.** Hay que ir a Plan › Partidas y crearla a mano.
3. **Cobros que se repiten** y no están en el plan: no se avisan. Aquí el error va al lado seguro.
4. **Cargos trimestrales o anuales:** Análisis los ve, pero no los compara con el plan. Los seguros los cubre PV-8.

## Propuesta: ampliar el aviso que existe, sin detector nuevo

- El mismo aviso cubre también el hueco 1, con otra explicación: está clasificado, pero su partida no tiene importe en los próximos meses.
- «Añadir al plan…» en ese aviso, con el recorrido de N176: qué partida y qué meses, qué pasa con el mínimo, Aplicar y «Deshacer».
- Las tres respuestas actuales se conservan. Nada se guarda sin pulsar «Aplicar».
- **Fuera por ahora:** los huecos 3 y 4, hasta ver si el aviso acierta con datos del hogar.

**Riesgos.** Un cargo puede estar ya en el plan con otra partida y se contaría dos veces: si hay otro pago previsto de importe parecido ese mes, se dice y se
pide elegir; no se añade solo. Un cargo que ha terminado, como una cuota ya pagada, no debe proponerse sin preguntar hasta cuándo dura.

**Decide el propietario:** ampliar el aviso (recomendado), crear una pantalla propia o dejarlo como está. Después aprueba el diseño con capturas.
