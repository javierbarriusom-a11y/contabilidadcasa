# Hoy · funciones que debe conservar M2

Base d6375a57. Inventario de [views/hoy-v2.js](https://github.com/javierbarriusom-a11y/contabilidadcasa/blob/d6375a57/views/hoy-v2.js) y sus accesos delegados. Revisar de nuevo contra main antes del desarrollo. Las capturas son propuestas del primer tramo de Hoy. Todas las filas quedan pendientes de prueba sobre la aplicación en móvil y escritorio. Ninguna ausencia visual en una maqueta autoriza una baja.

**Acuerdo con el propietario.** Conservar cada acceso, opción, dato y resultado. Ante una duda, agrupación, redundancia, pérdida o cambio de comportamiento, presentar alternativas y consecuencias con capturas al propietario antes de implementar ese cambio. Mantener el acceso vigente mientras se resuelve.

|Función actual|Lugar propuesto y contrato|Comprobación antes y después|
|---|---|---|
|Hoy, Mes, Caja, Patrimonio y deuda, Seguimiento|Cinco pestañas visibles, data-hoy-v2-area|Flechas, foco, indicadores, panel asociado y selección durante la pestaña. Nueva sesión vuelve a Hoy|
|Fecha, origen, antigüedad y puesta al día|Cabecera y saldo de la casa, update-hub|Con saldo antiguo, ausente, manual y estimado, confirmar y corregir ambas cuentas. No perder alerta de cobro pasado|
|Registrar gasto|Cabecera, data-hoy-v2-expense|Abrir homeQuickExpenseOpen, cancelar y registrar una sola vez. Probar deshacer|
|Ver todo el detalle|Cabecera, data-hoy-v2-detail|Mostrar homeBudgetGlance y todos los bloques heredados, cerrar, restaurar foco y aria-expanded|
|Disponible y cierre|Escena y ficha, data-hoy-v2-ficha y desglose|Distinguir saldo de fecha, mínimo hasta cobrar, saldo al cierre y suelo. Mantener período, fuente, base, Frente a Plan y origen en Control|
|Desglose por fecha|Enlace de mínimo, data-fecha|Abrir Previsión en ese día, volver sin conservar filtro accidental. El deslizador no modifica saldos|
|Gráfico, ventana corta y confianza|Bajo la escena, data-hoy-v2-ventana, confianza y recalcular|Riesgo después del cobro, mínimo por cuenta, datos parciales y sin gráfico. Abrir explicación, reintentar y consultar tabla|
|¿Me lo puedo permitir? y Ver la agenda|Atajos tras la escena, data-permitir-abrir y data-plan-agenda-ver|Respetar habilitación actual. Simular, regresar y comprobar que el plan no se altera|
|Decisiones, propuestas y avisos|Para esta semana, data-home-nav, data-unified-confirm-id y accesos a Previsión|Mantener prioridad, texto, id de deuda o proyecto, continuación de simulación y destino individual|
|Repaso semanal|Para esta semana, data-hoy-v2-repaso y hecho|Abrir, interrumpir, terminar, comprobar estado y foco de vuelta|
|Extractos atrasados e importación|Para esta semana, data-hoy-v2-extractos y datos-importar|Abrir importador desde aviso y desde mes sin reales. Cancelar sin modificar movimientos|
|Copia y recuperación|Aviso copiaAvisoHoyHtml con prioridad original|Inducir aviso, descargar y comprobar que el fichero se restaura. No ocultar por una ilustración|
|Movimientos esperados y pendientes|Lista de seguimiento de Hoy, movements y hoyV2Waiting|Vacío y con elementos. Verificar cantidad, etiquetas y destinos. Presupuesto, patrimonio y objetivos pendientes abren el detalle|
|Hitos de deuda|Para esta semana, hitoDeudaHoyHtml|Reproducir condiciones de aparición y salto a detalle|
|Mes y desviaciones|Resumen y pestaña Mes, data-hoy-v2-plan-mes|Comparar ahorro, previstos, reales, desvíos y acceso a Plan › Mes, con y sin clasificación|
|Caja|Pestaña Caja y bloques actuales|Horizonte hasta el suelo, meses a vigilar y alertas. Mantener enlaces y detalle|
|Patrimonio y deuda|Resumen y pestaña, patrimonio-resumen y deuda-ruta|Neto negativo, deuda, capacidad y ruta. No sumar dos veces el plan reunificado|
|Seguimiento|Pestaña con indicadores y bloques originales|Cambios, decisiones abiertas, hitos y señales, incluidos estados vacíos|
|Navegación común|D2, Añadir, Buscar, Ajustes, ocultar cifras, pausa y salida|375/390/429/430 px, texto ampliado y teclado. Probar rutas mixtas, privacidad visual y accesible, fallo y regreso sin conexión|

## Cinco situaciones para revisar

|Datos ficticios|Resultado esperado|
|---|---|
|Saldo estimado 10.350 €|Condicional y ≈ 8.227 € de margen|
|Saldo confirmado 10.350 €|8.227 € de margen, mínimo de 9.727 € el 7 de enero|
|Saldo confirmado 2.750 €|627 € de margen. Mover solo pagos elegibles|
|Saldo confirmado 1.350 €|Hoy faltan 150 € para el suelo. El 7 de enero faltarán 773 €. Mantener ambos momentos diferenciados y destacar el riesgo|
|Sin saldos|Poner saldos o importar, sin inventar ceros ni veredicto|

En la muestra el suelo es 1.500 € y el cobro llega el 8 de enero. El umbral visual de 700 € queda provisional. Probar adicionalmente un saldo estimado bajo el suelo, sin cobro conocido y con importes ocultos. Cada fila necesita evidencia del acceso inicial, acción y resultado, con y sin Marea. Si falta equivalencia se conserva la vista anterior.
