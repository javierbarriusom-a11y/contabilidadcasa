# Bloque 7 · Auditoría sintética del arrastre

Ejecutar desde la raíz con `node --test tests/control-excel-serie.test.cjs`. Las cuatro pruebas cargan de los archivos fuente las funciones reales `controlExcelSerie`, `previousBudgetMonthKey` y `round2`. No se necesita un libro de cálculo ni acceso al hogar.

## Qué se comprueba

El calendario sintético abarca diciembre de 2026 a julio de 2035, con 104 meses y nueve cambios de año. El cálculo independiente suma entradas y salidas por separado en céntimos enteros. Cada mes descuenta su gasto, lee el mínimo antes del ingreso y obtiene el máximo después del ingreso. El primer mes usa su propio ingreso y el resto usa el del mes anterior. Se comprueban mes, fuente, ingresos aplicados, gastos, resultado y extremos de cada columna según las reglas de las filas 13 y 102–104.

Se cubren también cero, devoluciones, un céntimo, importes grandes, cancelaciones, un único mes, cambio de origen, los 102 posibles huecos interiores de un mes, duplicación, orden inverso e importes ausentes o no finitos. El plan sintético está congelado para detectar mutaciones. Los cuatro casos pasaron en la revisión local.

## Límites y riesgos

- La coincidencia prueba estas reglas para entradas sintéticas. Queda pendiente contrastar fechas, partidas, exclusiones y cifras de cada columna con el libro privado. No se afirma paridad financiera.
- La serie solo conoce el intervalo recibido. Si se recorta por la izquierda, cambia el origen del arrastre. Para presentar una ventana se debe calcular desde el primer mes del plan y recortar el resultado. El llamador debe verificar que exista el mes final solicitado.
- La prueba parte de totales mensuales ya agregados. Una ausencia convertida a cero antes de llamar a la función queda fuera de su alcance. Se presuponen claves de mes válidas e importes con dos decimales dentro del rango ensayado.
- Los extremos son variaciones desde el inicio. La apertura manual, los ajustes, el histórico, la privacidad de la interfaz y la simulación diaria requieren comprobaciones específicas. En Comparar meses, el resultado vigente usa los ingresos del propio mes.

## Cobertura financiera y de uso

| Área | Comprobación sintética | Límite |
|---|---|---|
| Apertura | Vacío, cero, negativo y decimales. Los saldos absolutos requieren una base explícita. | La base manual caduca al cambiar de mes o recargar. |
| Gastos | Los grupos 39, 58 y 90 usan respectivamente 15–38, 41–57 y 61–89. La 96 queda fuera de 98. Se conservan las partidas sin correspondencia. | Una diferencia cero con partidas pendientes no acredita cobertura. |
| Ajuste | 106 mantiene el máximo y 107 añade al mínimo los ingresos 8 y 9 del mes consultado. | La procedencia exige una fila técnica inequívoca. |
| Histórico | Plan menos referencia del mismo mes, con extremos sin ajustar. | La captura de la simulación diaria se mantiene separada. |
| Año natural | Enero conserva diciembre como origen salvo en el inicio del plan. El mes ausente queda sin datos y los posteriores sin arrastre. | Comparar meses usa ingresos del propio mes. Las dos cifras pueden diferir. |

Para repetir la parte financiera, ejecutar `node --test tests/control-excel-*.test.cjs tests/f2-matriz-control.test.cjs`. Para la interfaz, ejecutar `npx playwright test --project=e2e tests/f2-control-referencia.spec.cjs tests/control-comparar-meses.spec.cjs tests/control-meses-partidas.spec.cjs`.

Los casos de navegador a 390 y 1440 px cubren el acceso por teclado, el foco de vuelta, el contraste automatizado con axe, la ventana y el modo de comparación, el ojo antes y después de abrir el año y la ausencia de escrituras del plan. La preferencia del ojo sí se guarda. Una fuente sintética fuerza un importe largo y después una excepción de lectura. El año fallido debe retirar las cifras anteriores y permitir regresar a un año válido. Cambiar de mes y volver debe dejar vacía la apertura. Estas pruebas no sustituyen una revisión con lectores de pantalla reales.
