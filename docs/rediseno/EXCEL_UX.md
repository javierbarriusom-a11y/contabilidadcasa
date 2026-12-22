# Control · Como en Excel

## Bloque 7 · auditoría financiera y de uso

La [auditoría reproducible](AUDITORIA_EXCEL_SERIE.md) comprueba las reglas de la aplicación con datos sintéticos. La equivalencia con el libro privado sigue pendiente.

## Bloque 6 · año natural

Como en Excel ofrece una vista de año natural con selector de año y los 12 meses. Resultados y origen de ingresos quedan visibles en la vista anual. Al abrir el detalle de un mes, volver devuelve al mismo año y restaura el foco en el mes de origen.

El tratamiento de huecos conserva las cifras anteriores al primer mes sin datos. El mes ausente se identifica como «Sin datos» y no se rellena con cero. Los meses posteriores no arrastran cifras a través del hueco. Un cero registrado se distingue de la ausencia de datos.

Si la lectura de un año falla, el aviso ofrece volver al mes para intentarlo de nuevo. Al entrar otra vez se repite la lectura, también cuando el plan tiene un solo año. Un año ya leído no se recalcula al entrar y salir.

Este bloque mantiene «Comparar meses» y «Por partidas» intactos. Su aprobación de diseño no afirma publicación ni equivalencia con el libro.

## Compromiso de producto

Según el [reparto vigente](../REPARTO_EQUIPOS.md), Codex dirige producto, arquitectura, UX/UI y validación técnica. Claude Code programa, prueba, corrige, publica y comprueba la versión publicada. El diseño es prioritario. La persona debe reconocer el mes, entender qué dinero entra en la cuenta y poder explicar cada diferencia sin memorizar fórmulas. Se conserva la simulación diaria, con el piloto visual voluntario.

Cada bloque debe tener recorrido completo, reproducible con datos sintéticos. Comprobar una mano en móvil, lectura a 390 y 1440 px, ampliación, teclado, contraste, tema oscuro, importes largos, cero, ausencia, negativos y privacidad al abrir y al alternar el ojo. Evitar el desplazamiento horizontal de página. Reservar el coral para dirigir la atención, con texto que explique el significado. Alinear las cifras por la derecha y usar dígitos tabulares.

## Primer bloque

Control financiero → Seguimiento mensual → elegir mes → Como en Excel → Cómo se calcula el arrastre. La cabecera indica la fuente. La primera columna visual concilia los flujos y la segunda separa la variación acumulada. En móvil se leen en ese orden. El acordeón es opcional, se calcula al abrir y se cierra al reconstruir la vista. Permanecen los cuatro bloques originales, Comparar meses, Por partidas y la edición de Plan. Sin cambios de almacenamiento o sincronización.

Revisión estructural de las 104 columnas de la primera pestaña. Se omiten el libro, nombres e importes. La serie de la app arranca en el primer mes de su plan y muestra diferencias respecto al inicio. No presupone un saldo bancario de cero. Sumar E3 a cada extremo daría la escala absoluta de la hoja si coincidieran período y partidas.

| Filas | Regla y cobertura |
|---|---|
| 13 | La primera columna suma 6–12 de su mes. Las siguientes usan el mes anterior, de modo que las dos primeras toman los mismos ingresos. |
| 39, 58, 90, 98 | Las sumas negativas de 15–38, 41–57 y 61–89 forman el gasto. La 96 queda fuera. La aplicación usa las partidas del plan guardado. Falta validar la correspondencia por grupo. |
| 102–104 | Resultado = ingresos aplicados menos gastos actuales. Máx. acumula resultados. Mín. inicia con los gastos en negativo y después añade al mínimo anterior los ingresos aplicados en la columna anterior y descuenta los gastos actuales. Un salto de meses interrumpe la lectura. |
| 106–107 | Máx. se mantiene y Mín. añade 8 y 9 del mes. Pendiente identificar las dos partidas sin inferir por nombre. |
| 109–115 | Tres referencias fijas. Diferencias contra 102–104 sin ajuste. Falta una referencia de hoja compatible. No se mezcla con la captura de la simulación diaria. |
| 117–119 | Pendiente contrastar las series ajustada y sin ajustar. |

## Mejoras priorizadas a partir de la matriz F2 y el backlog

| Prioridad y problema | Recorrido y dependencia | Aceptación accesible |
|---|---|---|
| P0 · Mes de ingreso ambiguo | Abrir resultado del plan | Mes de origen escrito aun al cambiar de año |
| P0 · Extremos distintos | Desplegar arrastre junto a referencia | Teclado revela la base y deja intacta la simulación |
| P0 · Exposición accidental | Abrir con el ojo apagado y alternarlo | Sin cifras legibles en el panel o sus etiquetas |
| P0 · Huecos de la serie | Elegir mes fuera del plan | Explicación textual sin resultado inventado |
| P1 · Base absoluta | Elegir inicio y saldo con fecha confirmada | Distinguir vacío y cero al leer y borrar |
| P1 · Partidas excluidas | Desde gastos ir al desglose de la matriz | Identificar incluidas y excluidas por texto y conciliar al céntimo |
| P1 · Ajustes confusos | Comparar ambos mínimos tras identificar 8 y 9 | Mostrar componentes y marcar ausencia de correspondencia |
| P1 · Referencia histórica | Cotejar con una captura de igual método | Avisar si falta fuente sin sustituir el original |
| P2 · Tendencias | Comparar períodos desde el selector de meses | Tabla equivalente al gráfico y foco estable |
| P2 · Diferencias difíciles de rastrear | Abrir partida desde diferencia y volver | Mantener mes, posición y foco tras guardar o cancelar |

## Continuidad

El crédito disponible puede ser desconocido. Limitar trabajo simultáneo, guardar SHA y pruebas en la PR, dejar siguiente paso en #854 y evitar cambios parciales en main. Si la ejecución se interrumpe, comprobar antes de reintentar el último SHA, CI y Pages. Publicar solo con CI verde. Comprobar versión antes y después del recorrido sintético. Si falla, detener entregas y revertir la PR por el flujo de CI. Este bloque se retira sin migración.

## Bloque 2 · saldo de apertura

En Como en Excel, debajo de la variación, introducir la apertura del primer día del primer mes del plan. La fecha queda fijada por el mismo origen del arrastre. Elegir otra fecha exigiría recalcular también el origen de la serie. Es una consulta manual temporal. No copia el saldo bancario actual, no modifica la simulación ni se guarda al cambiar de mes o recargar.

Cada extremo suma en céntimos la apertura y su variación. Con apertura de 100,25 y variaciones de +20 y −130 se leen +120,25 y −29,75. Cero muestra las variaciones como saldos. Vacío o inválido retira ambos resultados. Se admite coma decimal y punto de millares. El ojo oculta el campo y los resultados. El desglose y la referencia se mantienen.

### Revisión del recorrido frente a la matriz F2 y al backlog de Control

| Prioridad y problema | Recorrido y dependencia | Criterio de aceptación |
|---|---|---|
| P0 · Fecha ambigua | Abrir la consulta con meses del plan | Etiqueta con fecha completa |
| P0 · Cero ambiguo | Escribir cero y borrar | El lector distingue los dos estados |
| P0 · Precisión | Introducir decimales en ambos extremos | Suma al céntimo con signo visible |
| P0 · Dato inválido | Corregir el separador | Mensaje asociado al campo y sin cifras anteriores |
| P0 · Privacidad | Usar el ojo durante la consulta | Campo y saldos fuera del recorrido de teclado |
| P0 · Cambio de contexto | Cambiar de mes con el selector | La base anterior desaparece |
| P1 · Edición móvil | Escribir en el teclado decimal | Campo legible y botón de borrado con foco de retorno |
| P1 · Trazabilidad | Cotejar extremos con variaciones | Seguir leyendo ambas bajo el mismo mes |
| P1 · Horizonte parcial | Proponer otra fecha tras conciliar grupos | Explicar el cambio de origen antes de recalcular |
| P2 · Contraste con banco | Vincular un cierre solo si fecha y cobertura coinciden | Indicar origen, vigencia y cuentas ausentes por texto |

## Bloque 3 · explicar los gastos

Desde el gasto de Como en Excel se puede consultar el desglose del mes guardado. El recorrido distingue el efecto firmado del plan, el subtotal de partidas identificadas y la diferencia entre ambos. Abrir un grupo permite seguir cada importe hasta su fila de origen. Las partidas excluidas, repetidas o sin asignar se explican aparte. La fila 40 de la demo, por ejemplo, no pertenece a los rangos de la matriz.

Se trata de una consulta. La edición sigue en Plan y se conservan Comparar meses, Por partidas, la referencia original, la apertura manual y la simulación diaria. El ojo protege el detalle al abrirlo y al cambiar la visibilidad. El cambio de mes reconstruye la consulta con su propio plan. Véanse la [matriz y los casos sintéticos](F2_MATRIZ_CONTROL_EXCEL.md#bloque-3--correspondencia-provisional-de-gastos) y las [propuestas pendientes](../PROPUESTAS_CONCILIACION.md).

## Bloque 4 · mínimo ajustado

En Como en Excel, el ajuste conserva el máximo de 106. El mínimo de 107 añade al mínimo sin ajustar los ingresos 8 y 9 del mes consultado. El desfase de la fila 13 sigue limitado al arrastre. Se comprueba la fila técnica del plan y se muestra su procedencia. Una ausencia o coincidencia ambigua permite una consulta manual temporal. Dejar una fila vacía mantiene pendiente el ajuste. Cero es un importe válido. La apertura solo interviene en los saldos absolutos.

Los importes introducidos se descartan al cambiar de mes o recargar. El ojo protege entradas y resultados. El plan, su edición, la simulación diaria, la referencia original y el desglose de gastos conservan sus recorridos. Queda pendiente el contraste con el libro privado.

## Bloque 5 · comparar con el histórico

En Como en Excel → Comparar con el histórico, introduce las tres referencias de la hoja del mismo mes. Se mantienen fijas mientras cambias la apertura. La diferencia es el plan actual menos la referencia. Un resultado negativo indica que el plan está por debajo. Un cero explícito es válido. Un campo vacío o inválido deja pendiente solo esa comparación.

| Magnitud | Plan utilizado |
|---|---|
| Resultado mensual | Resultado de 102, sin apertura |
| Máximo | Apertura más variación de 103 |
| Mínimo | Apertura más variación de 104, sin aplicar 8 y 9 |

Los saldos requieren apertura explícita, incluso si es cero. Las referencias de 109–115 son manuales y temporales. Borrar referencias conserva apertura y ajustes. Borrar apertura conserva las referencias y retira ambas diferencias de saldo. Cambiar de mes o recargar descarta los valores. La captura original de la simulación diaria sigue separada. No se importa el libro ni se acredita paridad histórica sin cotejarlo.
