## Navegación · primera comparación

Base de producto `ababedd9`. Comparación estática entre `views/navegacion-v2.js` (destinos y pie), `views/anadir-v2.js`, `index.html` y la tabla `RUT` de `propuesta-marea-2026-12-28/maqueta-escritorio.html`. La maqueta menciona los 59 identificadores agrupados y los dos del pie. Que figure una ruta no demuestra que funcionen sus acciones. Quedan por contrastar sus resultados y la maqueta móvil.

|Acceso Marea|Ruta o control actual|Propuesta y comprobación pendiente|
|---|---|---|
|Hoy|`#home`|Conservar acceso a las cinco áreas, detalle y avisos. Probar vuelta desde `#alerts-center` y actualización de saldos en `#update-hub`.|
|Control|`#control-cuentas`|Conservar mes, ventana y vista por partidas al ir a Plan y volver.|
|Movimientos|`#movements`|Conservar pendientes, registro, importación y cierre. Abrir `#datos-importar` y cancelar sin alterar el lote.|
|Plan|`#plan`|Accesos a `#presupuesto-mes`, `#planificacion-partidas`, `#estado-semana` y `#prevision`. Mantener el acceso semanal también desde Hoy.|
|Patrimonio|`#patrimonio-resumen`|Mantener `#deuda-ruta`, `#deuda-contratos` e `#inversion-cartera`. Probar enlaces directos y retorno.|
|Decidir|`#escenario-simular`|La maqueta lo vincula a «¿Me lo puedo permitir?». Mantener también escenarios guardados, comparación, asesor y segunda opinión. Probar simulación sin aplicar cambios.|
|Añadir|`data-anadir-opcion`|Conservar gasto, extracto, saldo y reales del mes. Mantener las siete exclusiones de pantallas de captura y el foco al cancelar.|
|Buscar, ocultar, ajustes y ayuda|`data-e17-open="launcher"`, `#ocultarCifrasToggle`, `#ajustes`, `#faqs-ayuda`|Comprobar Ctrl/⌘ K, ocultación en escena y detalle, guardado visible, ayuda accesible y cierre con Escape.|


**Prueba transversal.** Comparar la barra lateral y la navegación móvil con sus respectivas maquetas, los seis nombres con texto ampliado, indicadores, foco, historial, enlaces profundos y regreso desde pantallas todavía en Tabler marino y coral.

### Entradas adicionales de ambas maquetas

Las 62 secciones estáticas tienen correspondencia nominal en ambas referencias. Los tres identificadores restantes de RUT no son pantallas independientes. Contraste con index.html en ababedd9 y views/navegacion-v2.js.

|Entrada|Destino que debe conservarse|Prueba de integración pendiente|
|---|---|---|
|income-detail|Artículo de ingresos dentro de update-data|Abrir el mes seleccionado, enfocar ingresos y volver sin perderlo|
|expense-detail|Artículo de gastos dentro de update-data|Mismo flujo para gastos, sin abrir ingresos|
|inversion|Etiqueta de grupo. Entrada por inversion-cartera|Mantener también rebalanceo, fiscal, apalancamiento y jubilación|
|operations-manual|Sección propia entre las 62, fuera de las listas principales|Abrir Ayuda desde Ajustes y conservar acceso directo|

### Cobertura de los 19 grupos de Hoy

El desplegable es una propuesta visual. Las cinco áreas actuales siguen disponibles en la aplicación. Para decidir si el nuevo acceso es suficiente, comparar también el número de pasos y la navegación por teclado con la referencia funcional.

|Grupo|Propuesta en la demo o destino previsto|Resultado pendiente de contrastar|
|---|---|---|
|1. Áreas|Cinco secciones independientes en el detalle|Indicadores, flechas, selección y foco de las pestañas actuales|
|2. Fecha y origen|Casa y confirmación de saldos|Antigüedad, falta de datos, editar y deshacer|
|3. Registrar gasto|Añadir|Acceso directo, cancelación y registro único|
|4. Todo el detalle|Desplegable bajo Cómo está la casa|Incluir todos los bloques heredados y devolver el foco|
|5. Disponible y cierre|Hoy y Caja|Mínimo, suelo y cierre mensual al céntimo|
|6. Fecha concreta|Agenda|Abrir la fecha elegida en el mar y volver|
|7. Gráfico y confianza|Mar y selector temporal|Ventana corta, fiabilidad y avisos accesibles|
|8. Compra y agenda|Simulación y Agenda|Simular sin alterar el libro|
|9. Decisiones y alertas|Para esta semana y Seguimiento|Prioridad y acciones urgentes|
|10. Repaso semanal|Pendiente en Seguimiento|Progreso, continuar y terminar|
|11. Extractos|Mes e Importar|Lote anterior, cancelación y totales|
|12. Copias|Pendiente en Ajustes|Restauración aislada y confirmación|
|13. Movimientos pendientes|Seguimiento y Bandeja|Distinguir esperados, ya cobrados y pendientes|
|14. Hitos de deuda|Pendiente en Seguimiento|Fecha y salto a Contratos|
|15. Mes|Previsto, estado del extracto y Plan|Desviaciones, reales y ahorro|
|16. Caja|Reserva, margen y Previsión|Horizonte y alertas por cuenta|
|17. Patrimonio y deuda|Accesos separados a patrimonio, deuda y contratos|Neto y cuota única del plan|
|18. Seguimiento|Decisión de ahorro, cobros y clasificación|Cambios desde la última visita, hitos y señales|
|19. Navegación común|Barra lateral y menú móvil|Texto ampliado, historial, ojo, búsqueda y pausa|

Ejecutar `node probar.cjs` con Playwright instalado. La prueba abre las cinco áreas, comprueba el ancho y pasa de Seguimiento a Bandeja con datos ficticios. No certifica los resultados financieros de la tabla.

### Ida y vuelta entre Hoy y Agenda

La propuesta abre Agenda en la fecha seleccionada en Hoy y sitúa el foco en el selector. Al volver directamente a Hoy restaura su fecha inicial, incluso si se exploró un día fuera de su intervalo. El ensayo recorre con teclado el último día de Hoy (posición 17) y el último de Agenda (44). Comprueba el foco al entrar y volver, el destino activo y el indicador de dos pendientes. Pendiente de aprobación y de contrastar las fechas del motor real.
