# Marea · relevo y revisión de Hoy

Acuerdo del propietario del 30/12/2026. Prevalece sobre el enfoque incremental de M1 y M2. Aprobado el método. Pendiente el visto bueno de cada pantalla.

## Si entra Claude

1. Esperar una orden expresa del propietario. El agotamiento de uso de Codex por sí solo no activa el relevo. Leer [tablero vivo](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8153243101), #975, PR, Actions y actividad reciente. Confirmar en #854 responsable, alcance, rama y último SHA. Si hay trabajo activo, coordinar antes de editar. La autorización especial de integración de Codex no se transfiere.
2. Trabajar en rama propia desde la última base comprobada. Mantener el piloto publicado mientras se prepara la nueva interfaz. Respetar cambios ajenos, cálculo canónico y almacenamiento. Solo demo sintética, perfiles limpios y nube simulada. P0 sigue aislado.
3. Al concluir cada bloque, dejar en #854 SHA, pruebas, diferencias, pendientes, decisiones del propietario y siguiente acción. Al devolver el relevo indicar qué queda activo y evitar dos responsables simultáneos.

## Método acordado

Primero navegación global y Hoy juntos, después Control, Movimientos e importaciones, Plan con Agenda y Previsión, Patrimonio con deuda y contratos, Decidir y simuladores, Ajustes y cuentas. Se pueden inventariar otras áreas en paralelo.

- Usar las dos [maquetas](../propuesta-marea-2026-12-28/) como referencia vinculante de composición, menús, contenido, tipografía, movimiento, ilustraciones y controles. Conservar mar Canvas, casa, faro, arrastre, fechas, pausa, efecto adicional ante urgencias y movimiento reducido. Distinguir saldo fechado, suelo y disponible hasta cobrar. Sin inventar ingresos ni previsiones.
- El responsable técnico inventaría cada función, incluidos atajos, excepciones, permisos, formularios, deshacer y estados vacíos. Si existe en ambas, reproducir. Si solo existe en la app, proponer su ubicación Marea. Si solo existe en la maqueta, contrastar utilidad y datos. Si parece duplicada, consultar antes de simplificar. Ninguna eliminación, fusión o alteración de comportamiento sin permiso.
- Entregar al propietario una propuesta navegable por pantalla para escritorio y móvil con comparativa visual, diferencias, acciones reubicadas y dudas estratégicas. Probar teclado, ampliación, foco, historial, cifras ocultas, red ausente, Chromium y WebKit. Comparar importes al céntimo y resultados de cada acción. Revisar movimiento y capturas con la misma fecha, datos y tamaño.
- Exigir aprobación visual de la pantalla antes de sustituirla, segunda revisión documentada del SHA, CI verde, protecciones intactas y verificación individual en Pages antes de otra integración. Marea por defecto solo en pantallas terminadas, probadas y aprobadas. En las demás mantener Tabler marino y coral.

## Primera propuesta · solo demo

Abrir escritorio.html o movil.html en el navegador correspondiente. No introducir datos reales. Se parte de las maquetas originales con sus simulaciones y cifras de ejemplo. Se oculta la barra de presentación y el móvil arranca de forma autónoma. El nuevo desplegable «Ver todo el detalle» bajo «Cómo está la casa» muestra el cálculo y accesos contextuales. Las cinco áreas se despliegan por separado. Seguimiento resume decisiones y pendientes antes de abrir la Bandeja. Falta conectar los resultados de la aplicación. Ver [cobertura](NAVEGACION.md).

Ejecutar `python3 preparar.py` para regenerar desde las referencias. [Rutas](RUTAS.md) cruza identificadores, [Navegación](NAVEGACION.md) propone ubicaciones. Ninguna fila implica paridad funcional. Mantener los [19 grupos de Hoy](../MAREA_HOY_PARIDAD.md) como requisitos de resultado. La posición de las cinco pestañas es una propuesta por revisar.

Siguiente trabajo: contrastar acciones de las cinco áreas actuales, verificar el regreso desde los destinos identificados y probar estados con margen, justo, riesgo, sin saldo y cobro pasado. Conectar la demo al motor solo en rama aislada. El desfase de Agenda documentado en M0-c impide asumir que las cuatro vistas ya coinciden.
