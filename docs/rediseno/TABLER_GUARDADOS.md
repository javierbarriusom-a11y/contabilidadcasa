# Decidir · Guardados y Comparar

Inventario anterior a la edición sobre 589d24f6, con cinco escenarios ficticios y Tabler opcional. En móvil a 390 px las acciones de la primera tarjeta excedían su ancho en 15 px y la tabla perdía el indicador al recorrer las columnas.

| Antes | Acceso en el piloto | Resultado que se debe comprobar en móvil y escritorio |
|---|---|---|
| Cabecera de Guardados, introducción y lista vacía | Decidir → Escenarios guardados → Cómo funciona | Explicación íntegra y mensaje de ausencia de guardados aunque no se haya aplicado ninguno |
| Simular, Guardados, Asesor y Segunda opinión | Las mismas cuatro pestañas | Mismos destinos y pantalla activa |
| Nuevo escenario y Comparar con el plan | Cabecera de Guardados | Simulador vacío, sin límite previo, o selección de Comparar |
| Estado, nombre, motivo, fecha, deuda, caja y liquidez | Cada tarjeta | Mismos importes, fechas, propuestas, avisos y vencimientos |
| Cargar en simulador | Cada tarjeta, incluidas las archivadas | Copia de decisiones y del mínimo indicado |
| Archivar y restaurar | Tarjeta y desplegable Archivados con recuento | Mismo escenario disponible al restaurar |
| Eliminar | Tarjeta → confirmación con nombre y efectos | Cancelar conserva todo. Eliminar ejecuta la acción original, incluidas las partidas vinculadas en vigentes |
| Volver a guardados | Cabecera de Comparar | Regreso a la lista |
| Selección múltiple | Casillas con marca Archivado si corresponde | Misma selección inicial, sin avisos, con archivados. Estados sin candidatos y sin selección |
| Pruebas sin guardar | Casillas de sueldo, Euribor e imprevisto | Mismos supuestos y explicación de las opciones desactivadas |
| Plan y todas las columnas elegidas | Tabla desplazable con indicador fijo | Curvas en la misma escala, liquidez final, meses de colchón, fecha libre de deuda, ahorro anual, peor mes y capacidad libre real |
| Franja común | Tras el contenido, como en Simular | Misma franja y accesos al cambiar de vista |

El propietario aprobó los textos de Guardados, identificar los archivados sin desmarcarlos y confirmar el borrado en el piloto. Se conservan el motor, la persistencia, la selección y la acción de borrado existentes. Salir con `?tema=v2` o cerrar la pestaña.

## Comprobaciones de la PR #851

- El propietario aprobó «Fin de cuotas activas» cuando el motor advierte de deuda sin cuota activa. En la tabla se aplica si alguna columna tiene el aviso. Se conservan las fechas y las advertencias de cada columna. Los demás casos muestran «Libre de deuda».
- Chromium a 390 y 1280 px con fecha fija del 18/12/2026. La prueba contrasta los importes de las tarjetas, los seis indicadores y los puntos de las curvas frente a V2. Un imprevisto de 1.200 € cambia el peor cierre de diciembre de 13.020 € a 11.820 €. Se prueban las casillas con teclado, los archivados, los avisos, las tres pruebas de estrés y la vuelta a la lista.
- Se ha probado archivar, restaurar, cargar el importe y el mínimo indicado, comenzar de nuevo, cancelar, borrar y pulsar Escape tras otra eliminación. La confirmación de un vigente avisa de las liquidaciones de deuda, proyectos y partidas vinculadas. La demo de la conversación usa almacenamiento en memoria y datos ficticios.
- A 390 px la primera tarjeta pasa de 500 a 283 px desde arriba y sus acciones caben dentro. La tabla móvil muestra el indicador y dos columnas completas por tramo. Se han comprobado anchos de 320, 375, 390, 768, 1024, 1280 y 1440 px. Capturas comparativas y revisión con axe de las dos secciones en claro y oscuro a 390 y 1280 px.
- Tras precargar el sitio se probó recargar Guardados sin conexión y comparar un archivado. Una segunda pestaña conservó el tema clásico y la salida explícita a V2 quitó la capa. No se ha probado en un iPhone físico.

El propietario autorizó publicar #851 con las comprobaciones en verde. Tabler sigue siendo opcional.
