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
| Guardada en otra cuenta, las dos acreditadas | Entra: es otro cargo |
| Guardada en la misma cuenta acreditada, y los dos extractos traen con certeza todas las operaciones de ese día | Ya guardada. Si el extracto trae más, entra solo la diferencia |
| Guardada en esa cuenta, sin esa certeza o en un día de los extremos | **Se pregunta** |
| Guardada sin cuenta, o con cuenta supuesta en cualquier lado | **Se pregunta** |

**Dos periodos que se solapan no demuestran nada por sí solos.** Uno puede estar filtrado. Quien llama tiene que afirmar `completo: true` en los dos,
y decir de qué cuenta es cada periodo previo: uno completo de otra cuenta no vale.
**Los días de los extremos no valen nunca:** el banco pudo cortar el extracto a media jornada.

**Cuenta acreditada.** Un id de la lista de cuentas concretas, con procedencia `elegida` (el usuario la seleccionó) o `fuente-inequivoca`. No valen vacíos,
espacios exteriores ni un nombre de la lista cerrada de genéricos. Fuera de esa
lista, responde quien prepara las cuentas.

**Una sola pregunta.** Todos los dudosos se resuelven con una respuesta, «son los mismos» o «son otros». Un cargo concreto puede llevar otra, también parcial:
«de estos dos, uno ya estaba».

**Cuántas, no cuáles.** Entre filas idénticas no se reparte por orden cuál es la nueva. El resultado se da por grupo: en el fichero, ya guardadas y nuevas.

**Importes e identidad.** Solo céntimos exactos por debajo de 2^45 €, el límite de #908. Una fila sin identidad, o con una que reúne fechas o importes
distintos, no es válida. Los totales se calculan con enteros sin límite. El que no cabe exacto se devuelve
vacío y no se da por listo.

**Guardadas que no se pueden comparar.** Una guardada sin identidad que podría ser alguna fila impide darlo por listo. Una con la misma identidad pero otra
fecha u otro importe invalida las filas de ese grupo: es prudente y hoy no tiene salida desde la pantalla.

**Respuestas.** La general es «mismos» o «distintos»; un número solo vale para un cargo concreto. Una respuesta dirigida a algo que no se pregunta impide
confirmar, para no perder un cargo por una clave mal escrita.

**Qué devuelve.** Estado y motivo por fila, grupos, cargos que entran y su total, repetidas para el aviso y efecto de cada respuesta. `listo` es falso
mientras quede una duda, una fila no válida o una suma inexacta.

## Antes de activarla

1. **`mergeTransactions` seguiría uniendo las idénticas.** Hace falta un identificador propio por movimiento. Sin él, esta regla no tiene efecto.
   También descarta sin avisar las filas sin concepto: hay que resolverlo antes.
2. **Cuentas.** Hoy `account` suele ser el nombre del banco, a veces supuesto. No acredita nada. Falta una lista de cuentas concretas y guardar la procedencia.
3. **Extractos completos.** Hoy la app no puede acreditarlo. **Hasta entonces, todo cargo idéntico a otro ya guardado en la misma cuenta se preguntará,** en
   una sola pregunta por importación.
4. **El libro** aparta hoy el segundo cargo idéntico de la misma cuenta. Debe aceptarlo si aquí se aceptó.
5. **Recibos y partidas:** ninguna referencia puede apoyarse en el orden de las filas idénticas.
6. **Parecidos no idénticos** (otra fecha o saldo): siguen con la pregunta actual. Esta regla no los cubre.
7. **Pantalla:** el aviso y la pregunta necesitan la aprobación visual del propietario.

## Pruebas

`tests/canonical-importar-repetidos.test.cjs`, con movimientos inventados.
