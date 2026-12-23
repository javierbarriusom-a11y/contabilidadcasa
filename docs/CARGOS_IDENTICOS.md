# Que dos cargos idénticos puedan convivir (22/12/2026)

Decisión del propietario (22/12/2026): si un extracto trae dos filas iguales, por defecto se guardan las dos. Antes no podían: la app identifica un movimiento
por fecha, concepto, detalle, importe y saldo, y el segundo sustituye al primero.

## Qué cambia

Un movimiento puede llevar `ocurrencia` (2, 3…). Solo la llevan **las copias extra**: el primero sigue sin nada. Entra en su identidad en los dos sitios que la
calculan, `transactionIdentity` (`app.js`) y la huella del libro (`canonical-ledger.js`).

- **Lo guardado no cambia ni se migra:** sin el campo, la identidad es la de siempre, letra por letra.
- **El número se guarda con el movimiento.** No depende del orden de las filas, así que recibos, partidas y reparto siguen al suyo.
- **Importar dos veces el mismo fichero** no lo duplica si las mismas filas reciben los mismos números. La importación numera contando lo guardado.
- Solo vale un número entero mayor que 1. Cualquier otro valor se trata como si no estuviera.
- **El libro** deja de apartar la copia como duplicada, porque su huella es otra. Dos filas sin número siguen apartándose.

## Quién lo asigna

La importación de extractos, con `importar-repetidos-ui.js`. Cómo cumple las condiciones de la revisión: `docs/IMPORTACION_REPETIDOS_REGLA.md`.

## Límites

- Una versión anterior de la app, abierta en otro dispositivo, no conoce el campo y volvería a unir las dos si importa allí. Se corrige al recargar ese
  dispositivo; volver a importar el extracto recupera la copia.
- Si se deshace o se borra el primero y queda el n.º 2, conserva su número. Al volver a importar el fichero, si no hay saldo, se pregunta por los dos; con «Son los mismos» entra el que falta.
- El número distingue filas; no dice cuál de los dos cargos reales es cada una, porque el extracto tampoco lo dice.
