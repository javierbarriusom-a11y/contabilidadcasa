# Importar extractos · regla para cargos repetidos (22/12/2026)

La regla vive en `canonical-importar-repetidos.js`; la pantalla, en `importar-repetidos-ui.js`. Las usan la revisión de Importar y el asistente de siempre
(paso 3). Lo ya guardado no cambia ni se migra. Problema de partida: `docs/IMPORTACION_IDENTIDAD_DIAGNOSTICO.md`.

## Decisiones

1. Dos filas idénticas en un mismo extracto: se guardan las dos y se avisa. Se puede elegir «Guardar solo uno».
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

**Dos datos opcionales.** `mismaOperacion`: quien llama afirma que esa guardada es la misma operación. `unicos`: identidades de las que solo se guarda una.

**Qué devuelve.** Estado y motivo por fila, grupos, cargos que entran y su total, repetidas para el aviso y efecto de cada respuesta. `listo` es falso
mientras quede una duda, una fila no válida o una suma inexacta.

## Cómo está conectada

1. **Copias.** Las idénticas que entran llevan número de copia (`docs/CARGOS_IDENTICOS.md`). Se numera contando lo guardado, sea de la cuenta que sea: importar
   un banco no borra el cargo igual del otro.
2. **Cuándo no se pregunta.** Si la fila guardada y la del extracto traen saldo y es el mismo, son la misma operación, salvo que sus cuentas se contradigan.
   Es un criterio de dirección de producto: sin él, volver a importar un mes preguntaría por todas sus filas.
3. **Cuándo se pregunta.** Fila idéntica sin saldo, o con el mismo saldo en otra cuenta. La app no acredita cuentas ni extractos completos: esas dos vías de la
   tabla no se usan todavía. La pregunta es solo por las filas que el saldo no explica.
4. **Cuentas.** Si la del extracto ya tiene alguno guardado, los iguales de otro banco no cuentan. Si no, «Es el mismo» lo pasa a la cuenta del extracto, y la línea
   lo dice; así se corrige también una importación hecha en la cuenta equivocada. Sin elegir cuenta, conserva la que tenía. Cambiar la cuenta vuelve a preguntar.
   Las filas que resultan nuevas se comparan además con los parecidos, como cualquier otra.
5. **«Posible duplicado»** no avisa de una copia que se decidió conservar.
6. **Cada guardada descarta sola una fila como mucho.** Si queda otra parecida, se pregunta.
7. **La respuesta** se guarda con el extracto a medias y sobrevive a recargar.

La pantalla da los importes ya redondeados a céntimos, así que los casos «no válida», «contradictoria» y «sin comparar» de la regla no se dan desde ella.

## Pendiente

- **Cargos guardados con la fecha mal leída** (Excel con la fecha en texto y hora o puntos, antes del 23/12/2026): no se corrigen solos. Al reimportar se pregunta
  «¿Duplicado de…?» si coinciden concepto, importe y saldo; sin saldo no se detecta y se duplicarían. «Es duplicado» evita contarlo dos veces, pero deja la fecha
  equivocada; «Son distintos» guarda los dos. La app no permite borrar ni cambiar la fecha de un movimiento guardado. Falta: sustituir el cargo mal fechado por el bueno.
- **El libro completo** (Registrar clásico) aparta las filas sin fecha válida, pero no dice cuántas.
- **Una clasificación de «(sin concepto)» vale para todos los que no traen concepto**, porque la regla usa el concepto. Ya pasaba con el CSV.
- **Parecidos no idénticos** (otra fecha, otro saldo): siguen con la pregunta de siempre.
- **Una versión antigua de la app en otro dispositivo** no conoce el número y, si importa allí, volvería a unir las copias. Se actualiza al recargar.
- **Los otros importadores** (Datos y Registrar clásico, por libro completo) no preguntan. Tampoco borran copias.

## Pruebas

`tests/canonical-importar-repetidos.test.cjs`, y `tests/importar-repetidos.spec.cjs` (por la pantalla), con movimientos inventados.
