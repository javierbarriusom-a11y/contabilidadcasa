# Integridad de la importación · diagnóstico (22/12/2026)

Pedido por Codex en #912 (comentario 7961478132). **Solo pruebas y documentación:** no cambia claves, histórico ni pantallas. Movimientos ficticios.
✔ comprobado con prueba; ◦ leído en el código.

## Respuesta corta

- La app identifica un movimiento por fecha, fecha valor, texto, detalle, importe y saldo (`transactionIdentity`). **Ni la cuenta ni la repetición cuentan.**
- Dos cargos reales con esos datos iguales se quedan en uno. Pasa entre bancos y también **dentro de un mismo extracto sin saldo**, que será lo más común.
- No avisa ✔: dice «ya estaba» o cuenta dos nuevos y guarda uno.
- El que queda hereda el recibo y la partida del otro ✔.
- Las pruebas demuestran que puede ocurrir, no que haya ocurrido en un hogar.

## Cuándo se pierde un cargo

Mismo resultado en los dos órdenes y en uno o dos lotes ✔. Sobrevive el último que llega, con su cuenta ✔.

| Dos cargos distintos con el resto igual | Quedan |
|---|---|
| Bancos distintos, sin saldo | **1** |
| Bancos distintos, mismo saldo conocido (también 0) | **1** |
| Bancos distintos, saldos distintos | 2 |
| Bancos distintos, uno sin saldo y otro a cero | 2 |
| Dos cuentas del mismo banco, sin saldo | **1** |
| Una cuenta conocida y otra ausente, sin saldo | **1** |
| Misma cuenta, dos cargos idénticos, sin saldo | **1** |
| Misma cuenta, dos cargos idénticos, con saldo | 2 |

Reimportar el mismo extracto no duplica nada ✔. Cualquier corrección tiene que conservarlo.

## Recorrido

| Paso | Qué ocurre |
|---|---|
| Lectura | El fichero se lee completo: las dos filas idénticas llegan a la vista previa ✔ |
| Vista previa | Cero avisos ✔. La pantalla de duplicados descarta antes lo que cree ya guardado, así que no pregunta ✔ |
| Fusión | `mergeTransactions` deja una fila ✔ |
| Resumen | Entre lotes: «ya estaba». En el mismo fichero: 2 nuevos, y se guarda 1 ✔ |
| Guardado y recarga | Se mantiene lo que quedó ✔. Requiere #913: antes, sin sesión en la nube, no se guardaba ningún movimiento |
| Libro | Separa cuentas, pero ya recibe una sola fila ✔. Además aparta como duplicado el segundo cargo idéntico de la misma cuenta y no lo suma ✔ |
| Copia y restauración | Llevan lo que quedó ✔ |
| Deshacer el lote | Devuelve el cargo anterior, mientras el lote conserve su estado previo ✔ |
| Sincronización | Envía el estado completo, ya fusionado ◦. No se ha ensayado contra la nube |

## Qué depende de la clave

| Dato | Clave |
|---|---|
| Partida de un solo movimiento, divisiones y mes imputado (`movementMappings`) | Identidad ✔ |
| Tipo de acción de un solo movimiento (`movementActionTypes`) | Identidad ◦ |
| Recibos y ubicación (`receiptAttachments`) | Identidad ✔ |
| Adelantos, eventos y nombre propio de un movimiento | Identidad ◦ |
| Esperados confirmados o rechazados, aportaciones a objetivos, capturas | Identidad ◦ |
| Reglas por concepto | Texto, sin fecha ni cuenta: no les afecta ◦ |
| Filas del libro en la nube | `tx-<huella>-<repetición>`, que incluye la cuenta: cambia si cambia la cuenta ◦ |

## Por qué no basta con añadir la cuenta

Separa bancos ✔, pero vuelve a meter lo guardado antes sin cuenta ✔, sigue uniendo dos cargos idénticos de la misma cuenta ✔ y deja huérfanos los recibos,
partidas y adelantos existentes ◦.

## Migración propuesta (sin construir)

1. **Cuenta estable por movimiento**, con procedencia: `elegida`, `supuesta` o `ausente`. Lo supuesto nunca pasa a elegido sin confirmación.
2. **Fusión por recuento.** Para cada cuenta y grupo de datos iguales, quedan tantos como el mayor de los dos lados: si el fichero trae dos, se guardan dos;
   al reimportarlo siguen siendo dos. Dos ficheros parciales con un cargo idéntico cada uno son **ambiguos**: se pregunta.
3. **Identificador propio** para cada movimiento. La clave antigua se conserva como alias, sin borrar nada.
4. **Correspondencias:** 1:1, se enlaza; ambigua (varios movimientos para una clave), la referencia se queda donde está y se pide decidir; huérfana, se
   conserva y se muestra. Nunca se reasigna en silencio.
5. **Reversible:** copia previa, alias intactos y vuelta a la clave antigua sin pérdida mientras no haya dos movimientos con el mismo alias. Si los hay, volver
   atrás perdería uno: se avisa y no se hace solo.
6. **Libro:** debe aceptar como reales dos cargos idénticos que la fusión haya aceptado, o la conciliación seguirá sin sumar el segundo.

**Lo ya perdido no se reconstruye.** La única vía es volver a importar el extracto original, después de la corrección.

## Decisiones abiertas (propietario)

- Al encontrar dos cargos idénticos en un mismo extracto: guardarlos los dos y avisar (recomendado) o preguntar siempre. El banco lista cada cargo una vez.
- Con extractos parciales ambiguos: preguntar (recomendado). Cualquier aviso nuevo requiere su aprobación visual.

## Pruebas

`tests/importacion-identidad-diagnostico.{test,spec}.cjs`. Describen el comportamiento actual, no lo aprueban: al corregirlo tendrán que cambiar.
