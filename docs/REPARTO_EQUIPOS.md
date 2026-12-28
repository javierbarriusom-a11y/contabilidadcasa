# Finanzas Casa · dos equipos multidisciplinares

> **Orden vigente y relevo temporal** · Prevalece el [acuerdo del 28/12/2026](rediseno/MAREA_M0_M2.md#orden-y-relevo) sobre la planificación y el reparto anteriores.

Acuerdo del propietario registrado en [#854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-7935137072). Sustituye el reparto temporal durante la indisponibilidad de Claude Code.

| Responsabilidad | Responsable |
|---|---|
| Dirección de producto | Codex |
| Arquitectura de la solución | Codex |
| Roadmap y prioridades | Codex |
| Diseño UX/UI | Codex |
| Programación completa, incluida la interfaz | Claude Code |
| Pruebas y correcciones | Claude Code |
| Revisión y validación técnica | Codex |
| Publicación en producción y verificación posterior | Claude Code |
| Decisiones estratégicas | Propietario |

Ambos equipos aportan criterio financiero, técnico, de diseño, accesibilidad y privacidad. Cada responsable coordina sus especialistas y responde de su entrega. El propietario decide solapamientos, discrepancias y recortes antes de cambiar la función afectada. Mantener todos los recorridos y trabajar solo con datos sintéticos.

La autorización de publicación de Excel termina en el bloque 7. Las entregas visuales posteriores requieren aprobación del propietario. [Acuerdo en #854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-7935389475).

## Coordinación entre sesiones

- Codex documenta en #854 el problema, prioridades, alcance, estados, recorrido móvil y de teclado, contratos de datos, riesgos y criterios de aceptación. Claude Code confirma recepción, reserva funciones y enlaces de PR y aporta alternativas si detecta un problema.
- Claude Code implementa en `claude/*`, prueba y aporta evidencias reproducibles en la PR. Codex revisa el diff completo, las pruebas y el SHA final. Si algo falla, Claude Code corrige y Codex renueva el dictamen. No dar por recibida una solicitud sin confirmación.
- Con autorización aplicable, dictamen favorable y CI verde, Claude Code integra, verifica el SHA de Pages antes y después de repetir los recorridos publicados y registra el resultado. Ante un fallo, detener la entrega siguiente y evaluar corrección o reversión. No activar el piloto por defecto.
- Para reanudar, leer el último intercambio de #854 y comprobar main, Pages, PR y reservas. Si un equipo no está disponible, avanzar en lo independiente y registrar el bloqueo. Mantener el reparto hasta que el propietario lo cambie.

## Uso de modelos de OpenAI en Codex

Elegir según riesgo y complejidad, comprobando la disponibilidad real. Evitar duplicar la implementación y la batería de pruebas de Claude Code. Priorizar una revisión dirigida y pedir evidencia adicional cuando falte.

| Modelo y esfuerzo | Trabajo de Codex |
|---|---|
| GPT-6 Luna bajo | Inventario, diferencias de documentación, estado de PR y traspasos. |
| GPT-6.2 Sol bajo | Contrastar evidencias, cobertura de casos de aceptación y recorridos de accesibilidad. |
| GPT-6.3 Astra bajo (Light) | Producto, prioridades, especificación UX/UI y revisión ordinaria. |
| GPT-6.3 Astra medio o alto | Arquitectura, precisión financiera, seguridad, privacidad y revisiones con riesgo transversal. |

Usar un solo modelo cuando sea suficiente. Delegar análisis independientes con un alcance explícito y reservar el esfuerzo alto para riesgos concretos. Ante una ausencia, elegir el modelo disponible adecuado y registrar la limitación si afecta a la confianza. Estas pautas no fijan porcentajes ni modifican la suscripción.
