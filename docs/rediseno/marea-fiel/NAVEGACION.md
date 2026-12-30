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

**Pendiente de reconciliar.** Otros cuatro identificadores de la maqueta quedan fuera de esas listas de navegación. Revisar `income-detail` y `expense-detail` en Partidas, `inversion` en Cartera y `operations-manual` en Ayuda. La ficha histórica de este último en `app.js` lo marca descartado. Confirmar su vigencia antes de cambiar el acceso. Mantener los enlaces existentes mientras se resuelve.

**Prueba transversal.** Comparar la barra lateral y la navegación móvil con sus respectivas maquetas, los seis nombres con texto ampliado, indicadores, foco, historial, enlaces profundos y regreso desde pantallas todavía en Tabler marino y coral.
