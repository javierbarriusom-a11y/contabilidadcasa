# Que dos cargos idénticos puedan convivir (22/12/2026)

Decisión del propietario (22/12/2026): si un extracto trae dos filas iguales, por defecto se guardan las dos. Hoy no pueden: la app identifica un movimiento
por fecha, concepto, detalle, importe y saldo, y el segundo sustituye al primero.

## Qué cambia

Un movimiento puede llevar `ocurrencia` (2, 3…). Solo la llevan **las copias extra**: el primero sigue sin nada. Entra en su identidad en los dos sitios que la
calculan, `transactionIdentity` (`app.js`) y la huella del libro (`canonical-ledger.js`).

- **Lo guardado no cambia ni se migra:** sin el campo, la identidad es la de siempre, letra por letra.
- **El número se guarda con el movimiento.** No depende del orden de las filas, así que recibos, partidas y reparto siguen al suyo.
- **Importar dos veces el mismo fichero** no lo duplica si las mismas filas reciben los mismos números. Eso depende de quien los asigne: ver condición 1.
- Solo vale un número entero mayor que 1. Cualquier otro valor se trata como si no estuviera.
- **El libro** deja de apartar la copia como duplicada, porque su huella es otra. Dos filas sin número siguen apartándose.

**Nadie lo asigna todavía.** Lo hará la importación, con la regla de cargos repetidos (#918) y las pantallas aprobadas.

## Condiciones antes de asignarlo

Halladas en la revisión independiente:

1. **Numerar contando lo ya guardado y su cuenta.** La identidad no incluye la cuenta. Si el n.º 2 es de otro banco y se vuelve a importar numerando desde 1,
   el cargo del primer banco desaparece.
2. **El descarte automático de duplicados debe emparejar uno a uno.** `impV2SafeDuplicate` deja que una sola fila guardada descarte dos.
3. **«Posible duplicado»** (`canonical-statement-anomalies.js`) no debe avisar de lo que se decidió conservar.
4. **Numerar después de calcular la huella del fichero,** o dejaría de avisar de que ya se importó. Un borrador recuperado también hay que numerarlo.
5. **Versiones antiguas de la app:** ver el primer límite.

## Límites

- Una versión anterior de la app, abierta en otro dispositivo, no conoce el campo y volvería a unir las dos al importar. Antes de activarlo hay que decidir
  qué se hace con ella.
- Si se deshace o se borra el primero y queda el n.º 2, conserva su número. Volver a importar el fichero añade el que falta.
- El número distingue filas; no dice cuál de los dos cargos reales es cada una, porque el extracto tampoco lo dice.
