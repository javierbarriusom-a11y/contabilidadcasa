# Movimientos · piloto opcional

## Acceso compartido con V3 y Agenda

El [favorito del hogar](../COORDINACION_IA.md#acceso-del-hogar) parte de Hoy. Antes de este ajuste, V3 ocultaba las cinco cifras en Movimientos y Agenda sustituía «Lo que viene en 90 días» en Previsión. Con Tabler y V3, Movimientos mantiene las cinco cifras y su desplazamiento horizontal en móvil. El detalle remite al mismo asistente de importación con el título «Importar un extracto CSV o Excel». En Previsión, el resumen conserva sus umbrales, semanas e hitos bajo Agenda. Fuera del piloto, Agenda conserva su presentación habitual.

## Inventario previo sobre 10b86c4a

Prueba con 53 operaciones ficticias de dos cuentas el 18/12/2026. A 390 px los filtros de cuenta exceden en 139 px el espacio disponible. Con cuatro asuntos en la bandeja, la primera operación comienza a 2.815 px del inicio en móvil y a 1.946 px a 1280 px. La bandeja cuenta la clasificación por conceptos como un asunto, cada traspaso propuesto y cada cobro o cargo esperado como uno. No equivale al número de movimientos.

| Acceso original | Funciones y datos que se deben conservar |
|---|---|
| Cabecera | Buscar en móvil, importar extracto con el selector de archivos y abrir Cierre en escritorio |
| Sin movimientos | Importar desde el mensaje de bienvenida, consultar el repaso, responder a cobros esperados y abrir el detalle |
| Buzón y repaso | Avisos, extractos pendientes y acciones de importación, fecha y duración del último repaso, abrir el repaso semanal |
| Bandeja | Recuento de asuntos, clasificación de grupos de cinco en cinco, propuestas, deshacer y objetivo de gasto asignado en 90 días |
| Traspasos y adelantos | Cuentas, importes, fechas, ambigüedades, confirmar o descartar parejas, revisar devoluciones y adelantos |
| Cobros y cargos | Fecha, retraso, importe, confirmar por el previsto u otro importe, dejar pendiente y demás respuestas según el aviso |
| Recibos y reglas | Desplegar tendencias, subidas, interrupciones, destinos y aciertos de reglas, quitar reglas con deshacer |
| Anomalías y cobertura | Revisar anomalías del extracto, cobertura por cuenta, leyenda, huecos, estimaciones e información sobre lo que aún requiere acción manual |
| Lista | Todas las cuentas, cada cuenta y sin partida. Grupos por día, concepto y nombre del banco, partida o división, importes con signo, cuenta, ficha y más resultados de 40 en 40 |
| Buscar y sumar | Texto, importe o partida, cuatro periodos, suma, recuento, media, transferencias excluidas, gráfico mensual y asignación a eventos |
| Cierre | Botón con mes en escritorio y tarjeta con fecha o estado en móvil |
| Ver todo el detalle | Abrir y ocultar la vista completa, guía, buscador propio, desde y hasta, atajos de fechas y tipos de acción |
| Extracto detallado | Comercios, filtros de tipo, reconciliación, pendientes, exportar, recuento y totales, seleccionar uno o todos, cambiar partida o tipo en lote, cancelar y abrir la ficha |

El alcance es la pantalla de entrada de Movimientos y las puertas a sus recorridos. Se preservan las pantallas de destino, motores, reglas de clasificación, importación, exportación y persistencia. El piloto sigue sobre V2 con `?tema=tabler#movements`. Salir con `?tema=v2#movements` o al cerrar la pestaña.

## Piloto de la PR #853

El propietario delegó el orden de los bloques. Se conserva la bandeja abierta y se añaden tres accesos junto al título. La navegación interna lleva el foco a la sección correspondiente sin cambiar la ruta ni duplicar los datos. Solo se ofrecen los destinos disponibles.

| Acceso nuevo | Resultado y recorrido anterior conservado |
|---|---|
| Bandeja | El título recibe el foco. El desglose de asuntos identifica el bloque de conceptos, las propuestas de traspaso y los cobros o cargos. Las tarjetas conservan todas sus respuestas y el orden anterior. |
| Movimientos | Lleva a los filtros y la primera operación. Siguen disponibles la cobertura y las anomalías justo antes. La cuenta se lee junto al importe en móvil y se anuncia al abrir la ficha con lector de pantalla. |
| Lupa | Si hay texto, se vuelve al campo sin borrarlo. Con el campo vacío puede abrirse o cerrarse. Los filtros de cuenta y de fechas se distribuyen en las filas necesarias. Al cargar más se enfoca la primera operación añadida. |
| Detalle completo | Abre la sección existente o vuelve a ella si ya está abierta. El botón original permite abrirla y cerrarla. Se explican las búsquedas independientes y se etiquetan las fechas de inicio y fin. |
| Importar | Se conserva el selector de archivos de la cabecera con texto visible en móvil y el botón del estado vacío. |

El propietario eligió aclarar el recuento en un desplegable, conservar la búsqueda al pulsar la lupa, distinguir los filtros del detalle y mostrar la cuenta, todos los filtros y ambos accesos de importación.

## Validación

- A 390 y 1280 px se compararon las mismas filas, importes, suma y descripción del gráfico entre V2 y Tabler. La prueba cubre el estado vacío, clasificación, filtros, ficha, eventos, los cuatro rangos, carga de más resultados, selección en lote, cancelación, CSV filtrado y apertura del selector de archivos.
- Con los 53 movimientos de la demo, el salto a la lista deja la primera operación a 299 px del borde superior a 390 px. Buscar «Mercado» da 13 resultados y −609,40 €. Buscar «Farmacia» en el detalle devuelve una fila sin cambiar los 13 resultados de la lista.
- Se probaron Repaso, recibos, descartar y marcar un traspaso ficticio de 250 € entre cuentas, deshacer y entrar en Cierre. La suma excluye ambas anotaciones del traspaso tanto en V2 como en Tabler.
- Node 22 y `npm run verify` con 7.528 pruebas superadas. Se probó la recarga sin conexión, el aislamiento entre pestañas, la salida a V2 y la demo local sin peticiones de red. Las capturas son de datos ficticios. Falta la comprobación en un iPhone físico.
