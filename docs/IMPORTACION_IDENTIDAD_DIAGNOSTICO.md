# Integridad de la importación · diagnóstico (22/12/2026)

Pedido por Codex en #912 (comentario 7961478132). **Solo pruebas y documentación:** no cambia claves, histórico ni pantallas. Movimientos ficticios.
✔ comprobado con prueba; ◦ leído en el código.

## Respuesta corta

- La app identifica un movimiento por fecha, fecha valor, texto, detalle, importe y saldo (`transactionIdentity`). **Ni la cuenta ni la repetición cuentan.**
- Dos cargos reales con esos datos iguales se quedan en uno. Pasa entre bancos y también **dentro de un mismo extracto**. No se ha medido con qué frecuencia.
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
| Misma cuenta, dos cargos idénticos, mismo saldo conocido | **1** |
| Misma cuenta, dos cargos idénticos, saldos distintos | 2 |

Reimportar el mismo extracto no duplica nada ✔. Cualquier corrección tiene que conservarlo.

Las pruebas parten de dos cargos que se saben distintos. **En un extracto real, dos filas idénticas pueden ser dos cargos o una repetición del fichero:** los
datos no lo distinguen.

## Recorrido

| Paso | Qué ocurre |
|---|---|
| Lectura | El fichero se lee completo: las dos filas idénticas llegan a la vista previa ✔ |
| Vista previa | Cero avisos ✔. La pantalla de duplicados descarta antes lo que cree ya guardado, así que no pregunta ✔ |
| Fusión | `mergeTransactions` deja una fila ✔ |
| Resumen | Entre lotes: «ya estaba». En el mismo fichero: 2 nuevos, y se guarda 1 ✔ |
| Guardado y recarga | Se mantiene lo que quedó ✔. Requiere #913: antes, sin sesión en la nube, no se guardaba ningún movimiento |
| Libro | Separa cuentas, pero ya recibe una sola fila ✔. Además aparta como duplicado el segundo cargo idéntico de la misma cuenta y no lo suma ✔ |
| Copia y restauración | Llevan lo que quedó ✔, aplicando en memoria el estado serializado. **No** se ha recorrido exportar y restaurar un fichero |
| Deshacer el lote | Devuelve el cargo anterior, mientras el lote conserve su estado previo ✔ |
| Sincronización | Envía el estado completo, ya fusionado ◦. No se ha ensayado contra la nube |

**Por botones o por funciones.** En las pruebas del repositorio, el fichero y la cuenta se eligen en la pantalla. Confirmar, restaurar y deshacer se ejecutan
con las funciones que usan esos botones, no pulsándolos.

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
2. **Fusión por recuento, solo con garantías** (criterio de Codex, #914). Quedan tantos cargos como el mayor de los dos lados únicamente si la cuenta es
   fiable y está demostrado que ambos extractos cubren lo mismo. Así se respeta la repetición y reimportar no duplica.
   Con solapamientos parciales sin identificador de operación concluyente, ni máximo ni suma: se conservan los originales y se pide decidir antes de
   confirmar, mostrando el efecto en número de cargos y en total.
3. **Identificador propio** para cada movimiento. La clave antigua se conserva como alias, sin borrar nada.
4. **Correspondencias:** 1:1, se enlaza; ambigua (varios movimientos para una clave), la referencia se queda donde está y se pide decidir; huérfana, se
   conserva y se muestra. Nunca se reasigna en silencio ni se resuelve por el orden de las filas.
5. **Reversible.** Antes de migrar hay que demostrar que la instantánea previa se restaura íntegra y que los movimientos posteriores se conservan aparte. No se
   vuelve al formato antiguo si eso perdería registros.
6. **Libro:** debe aceptar como reales dos cargos idénticos que la fusión haya aceptado, o la conciliación seguirá sin sumar el segundo.

**Recuperar algo ya perdido.** Primero, el estado previo que guarda el lote y las copias anteriores. El extracto original es el último recurso, para
movimientos concretos y después de la corrección. La app no debe proponer reimportar por sistema.

## Decisiones abiertas (propietario)

- Filas idénticas dentro de un mismo extracto: conservarlas todas y avisar, o preguntar siempre. Conservar evita perder un cargo; a cambio, una repetición del
  fichero contaría dos veces.
- Solapamientos parciales entre extractos: preguntar antes de confirmar, con el efecto en cargos y total.
- Criterio de cuentas (pendiente). Cualquier aviso nuevo requiere aprobación visual.

## Pruebas

`tests/importacion-identidad-diagnostico.{test,spec}.cjs`. Describen el comportamiento actual, no lo aprueban: al corregirlo tendrán que cambiar.
