# Finanzas Casa · Codex

## Dirección permanente del proyecto

Codex dirige la arquitectura de la solución, el roadmap de desarrollo y funcionalidades y la UX/UI. Leer [el roadmap compartido](docs/ROADMAP_CONTROL.md) al arrancar junto al estado vivo y la coordinación. Claude Code continúa con motores y datos en paralelo. Acordar por GitHub las dependencias, sin exigir al propietario que retransmita las tareas.

En cada conversación nueva revisar críticamente lo existente y proponer diez funcionalidades o mejoras sustanciales contrastadas con el código y el backlog. Documentar problema, recorrido, estados, accesibilidad, dependencia, prioridad y criterio de aceptación. Mantener todos los pendientes con su procedencia. Consultar discrepancias y recortes. Las propuestas se registran sin numeración N nueva hasta resolver A1–A4 y B1–B10. La prioridad es el control accionable de cuentas y previsión compartido por toda la app.

Al iniciar una tarea, lee `docs/ESTADO_VIVO.md` y [el protocolo de coordinación](docs/COORDINACION_IA.md). Comprueba las reservas de las PR abiertas y las instrucciones de la vista afectada.

## Regla de UX del propietario

- Ninguna decisión de UX puede eliminar funcionalidades. Se pueden agrupar o unir funciones compatibles si todas las acciones, opciones, datos y recorridos siguen disponibles y localizables.
- **Ante cualquier redundancia o discrepancia, pregunta siempre al propietario antes de decidir o implementar el cambio afectado**, incluso si parece obvio. Explica las alternativas y sus efectos. Conserva el comportamiento vigente hasta recibir su respuesta explícita y continúa con el trabajo independiente.
- En cada PR visual documenta dónde queda cada función afectada y comprueba su acceso y resultado antes y después, tanto en móvil como en escritorio.

## Trabajo e integración

Trabaja en `codex/*` y limita el rediseño a presentación y accesibilidad. Preserva los contratos de la interfaz y los cálculos financieros. Coordina los archivos compartidos por función antes de editarlos. Registra el cierre visual en `docs/rediseno/ESTADO.md`.

Deja las PR visuales para que las fusione el propietario. Mantén Tabler desactivado por defecto. Respeta las ramas `claude/*`.

Al iniciar cada conversación aplica «Desarrollo en paralelo» de docs/COORDINACION_IA.md, incluido el análisis crítico y las diez propuestas. Mantén el avance funcional independiente de las entregas visuales.
