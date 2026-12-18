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
