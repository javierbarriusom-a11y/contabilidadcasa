# Importar extractos · regla para cargos repetidos (22/12/2026)

Traduce dos decisiones del propietario (22/12/2026) a una función aislada, `canonical-importar-repetidos.js`. **Ninguna pantalla la carga.** No cambia cómo se
importa hoy ni toca lo guardado. Problema de partida: `docs/IMPORTACION_IDENTIDAD_DIAGNOSTICO.md`.

## Decisiones

1. Dos filas idénticas en un mismo extracto: se guardan las dos y se avisa.
2. Extractos que se solapan y no se sabe si un cargo es el mismo: se pregunta antes de guardar, con el efecto en cargos y total.

## Regla

| Situación | Resultado |
|---|---|
| No hay nada idéntico guardado | Entra |
| Idénticas dentro del extracto | Entran todas, con aviso |
| Guardada en otra cuenta, las dos seguras | Entra: es otro cargo |
| Guardada en la misma cuenta segura, y ese día cae dentro de un periodo ya importado y del nuevo | Ya guardada. Si el extracto trae más, entra solo la diferencia |
| Guardada en esa cuenta, pero sin periodo demostrado o en un día de los extremos | **Se pregunta** |
| Guardada sin cuenta, o con cuenta supuesta en cualquier lado | **Se pregunta** |

**Por qué los días de los extremos no valen.** El banco pudo cortar el extracto a media jornada: puede faltar un cargo de ese día.

**Una sola pregunta.** El 2/11/2026 un extracto real provocó 77 preguntas casi todas inútiles. Aquí todos los dudosos se resuelven con una respuesta,
«son los mismos» o «son otros», con excepciones por cargo. Con dos extractos que se solapan una semana solo se dudan dos días.

**Qué devuelve.** Estado y motivo por fila, cuántos cargos entran y su total, los grupos repetidos para el aviso y el efecto de cada respuesta. `listo` es
falso mientras quede una duda o una fila sin fecha o importe válidos.

## Antes de activarla

1. **`mergeTransactions` seguiría uniendo las idénticas.** Hace falta un identificador propio por movimiento. Sin él, esta regla no tiene efecto.
2. **Qué cuenta es «segura».** Hoy `account` suele ser el nombre del banco, a veces supuesto. **Mientras no haya criterio de cuentas, casi todo solape con
   lo guardado sería dudoso.** Es la decisión que más condiciona el resultado.
3. **Periodos.** Usar solo los registrados en `ledger-coverage`, no los estimados. Los deducidos del primer al último movimiento son cortos, nunca largos.
4. **El libro** aparta hoy el segundo cargo idéntico de la misma cuenta. Debe aceptarlo si aquí se aceptó.
5. **Recibos y partidas:** entre filas idénticas, cuál es «la nueva» no significa nada. Ninguna referencia puede apoyarse en ese orden.
6. **Parecidos no idénticos** (otra fecha o saldo): siguen con la pregunta actual. Esta regla no los cubre.
7. **Pantalla:** el aviso y la pregunta necesitan la aprobación visual del propietario.

## Pruebas

`tests/canonical-importar-repetidos.test.cjs`, con movimientos inventados.
