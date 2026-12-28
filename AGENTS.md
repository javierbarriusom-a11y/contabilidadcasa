# Finanzas Casa · Codex

> **Prevalece desde el 28/12/2026** sobre el reparto y la planificación anteriores el [tablero de #854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8153243101). Codex asume en exclusiva también programación, pruebas, correcciones y publicación, sin autoaprobación ni ampliar permisos. Estrategia del propietario. #986 → #980 → #984, verificando cada despliegue. #987 espera a las tres. Cerrar privacidad P0, importación, G2-c y WebKit sin red antes de M0 → M1 → M2 → M3 → M4 → M5. Solo interrumpen críticos. QA1, N164 y N165 siguen en V1 sin frenar M0. Registrar ideas ahora, construir después de M5. El propietario autoriza activar y publicar el bloqueo solo con todas las pruebas verdes y recuperación real por correo verificada. Marea por defecto en cada pantalla implementada y probada. Las demás conservan su vista con Tabler marino y coral.

## Dirección permanente del proyecto

Aplicar el [reparto de los dos equipos](docs/REPARTO_EQUIPOS.md). Codex dirige producto, arquitectura, roadmap, prioridades y UX/UI, y revisa y valida técnicamente cada entrega. Claude Code asume toda la programación, las pruebas, las correcciones y la publicación. El propietario toma las decisiones estratégicas. Leer el [roadmap](docs/ROADMAP_CONTROL.md), comprobar #854 y las PR abiertas y coordinar las dependencias en GitHub. La autorización de publicación de Excel termina en el bloque 7. Las entregas visuales posteriores requieren aprobación del propietario. Priorizar la experiencia móvil.

En cada conversación nueva revisar críticamente lo existente y proponer diez funcionalidades o mejoras sustanciales contrastadas con el código y el backlog. Documentar problema, recorrido, estados, accesibilidad, dependencia, prioridad y criterio de aceptación. Mantener todos los pendientes con su procedencia. Consultar discrepancias y recortes. Las propuestas se registran sin numeración N nueva hasta resolver A1–A4 y B1–B10. El control de cuentas y previsión sigue siendo transversal.

Desde el 28 de diciembre de 2026, [Estado App 2027](docs/ESTADO_APP_2027.md) es la referencia de producto de Codex y Claude Code. Tras el estado operativo, consulta su resumen de V1 y la ficha afectada de V1.5. Contrasta los cambios posteriores en #854, #975 y las PR. Las recomendaciones de descarte no autorizan retirar funciones.

Al iniciar una tarea, lee `docs/ESTADO_VIVO.md` y [el protocolo de coordinación](docs/COORDINACION_IA.md). Comprueba las reservas de las PR abiertas y las instrucciones de la vista afectada.

## Regla de UX del propietario

- Ninguna decisión de UX puede eliminar funcionalidades. Se pueden agrupar o unir funciones compatibles si todas las acciones, opciones, datos y recorridos siguen disponibles y localizables.
- **Ante cualquier redundancia o discrepancia, pregunta siempre al propietario antes de decidir o implementar el cambio afectado**, incluso si parece obvio. Explica las alternativas y sus efectos. Conserva el comportamiento vigente hasta recibir su respuesta explícita y continúa con el trabajo independiente.
- En cada PR visual documenta dónde queda cada función afectada y comprueba su acceso y resultado antes y después, tanto en móvil como en escritorio.

## Trabajo e integración

Usa `codex/*` para diseño, arquitectura, revisión y documentación. Trabaja en bloques independientes y reversibles. Antes de agotar el margen disponible deja un punto de reanudación con SHA, pruebas y pendientes. Conserva la última versión estable hasta validar la siguiente. Preserva los contratos de la interfaz y los cálculos financieros. Coordina los archivos compartidos por función antes de editarlos. Registra el cierre visual en `docs/rediseno/ESTADO.md`.

Revisa cada entrega y registra en la PR el SHA, las pruebas y el dictamen. Claude Code fusiona y verifica producción. Mantén Tabler desactivado por defecto. Respeta las ramas `claude/*`.

Al iniciar cada conversación aplica «Desarrollo en paralelo» de docs/COORDINACION_IA.md, incluido el análisis crítico y las diez propuestas. Mantén las pruebas de datos independientes de las entregas visuales.
