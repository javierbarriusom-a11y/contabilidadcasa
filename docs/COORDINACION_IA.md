# Finanzas Casa · Coordinación de Codex y Claude Code

## Dirección permanente del proyecto

Codex dirige la arquitectura de la solución, el roadmap de desarrollo y funcionalidades y la UX/UI. Leer [el roadmap compartido](ROADMAP_CONTROL.md) al arrancar junto al estado vivo y la coordinación. Claude Code programa toda la aplicación, incluida la interfaz, y publica tras la revisión de Codex. Al empezar, consultar el hilo #854 y las PR pendientes. Acordar por GitHub las dependencias, sin exigir al propietario que retransmita las tareas.

En cada conversación nueva revisar críticamente lo existente y proponer diez funcionalidades o mejoras sustanciales contrastadas con el código y el backlog. Documentar problema, recorrido, estados, accesibilidad, dependencia, prioridad y criterio de aceptación. Mantener todos los pendientes con su procedencia. Consultar discrepancias y recortes. Las propuestas se registran sin numeración N nueva hasta resolver A1–A4 y B1–B10. La prioridad es el control accionable de cuentas y previsión compartido por toda la app.
## Entrega y revisión en GitHub

1. Codex mantiene en #854 la prioridad, el problema, el alcance, el diseño, los criterios de aceptación y las decisiones pendientes. Claude confirma allí la tarea y enlaza su PR.
2. Claude programa, prueba y documenta el cambio, con evidencias de móvil y escritorio cuando corresponda. Solicita revisión a Codex en la PR indicando el commit y los riesgos.
3. Codex revisa el cambio, los cálculos, las regresiones, la privacidad, la accesibilidad y las pruebas. Registra el SHA y un dictamen explícito en la PR. Claude corrige los bloqueos y pide nueva revisión si cambia el contenido.
4. Con revisión favorable, autorizaciones vigentes y CI verde, Claude fusiona y supervisa Pages. Comprueba el recorrido en producción, publica la URL y el commit en la PR y actualiza #854. Si falla, informa y prepara la corrección o reversión.
5. En cada sesión consultar #854 y las PR abiertas. Un comentario pendiente de lectura no acredita recepción ni ejecución. El propietario decide discrepancias, redundancias y recortes. Avanzar con lo independiente mientras se resuelven.


## Regla de UX del propietario

Ninguna decisión de diseño puede eliminar funcionalidades. Se pueden agrupar o unir funciones compatibles si se conservan todas las acciones, opciones, datos y vías de acceso. Antes de cambiar la organización, inventariar las funciones afectadas. En la PR registrar el acceso anterior, el nuevo y la prueba en móvil y escritorio.

**Ante cualquier redundancia o discrepancia, preguntar siempre al propietario.** Identificar las pantallas, exponer las diferencias y las opciones con sus efectos. Mantener el comportamiento vigente hasta recibir su decisión explícita, incluso si una alternativa parece obvia. Registrar la decisión en la PR sin datos privados y avanzar mientras tanto en las tareas independientes. Esta regla prevalece sobre cualquier propuesta de recorte.

## Desarrollo en paralelo

Leer [el acuerdo de trabajo #854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854) y [el recorrido de Previsión](rediseno/PREVISION_AGENDA.md). Codex define alcance, diseño, contratos y criterios de aceptación. Claude Code desarrolla las entregas autorizadas y mantiene en paralelo el avance del panel y el cierre de pendientes. Si falta una decisión o un dato del motor, documentar la dependencia concreta y continuar las tareas independientes. Indicar en #854 qué se está haciendo y enlazar las PR.

En cada conversación nueva, revisar críticamente la app y contrastar diez propuestas con el código, las capacidades y el [backlog compartido](BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md). Registrar por sección el problema, interacción móvil y teclado, estados, dependencias, riesgo y prioridad. Conservar lo pendiente y enlazar coincidencias para evitar duplicados. Consultar antes de agrupar, cerrar o descartar. Hasta completar A1–A4 y B1–B10, mantener las propuestas sin numerar desde N186. El cambio de saldo inicial N166 requiere aprobación específica.

## 1. Antes de editar

1. Leer `docs/ESTADO_VIVO.md`, este documento y la parte reciente de `PROJECT_STATE.md`. Para pantallas, consultar también `docs/rediseno/ESTADO.md` y `DESIGN.md`.
2. Consultar el último `main`, las PR abiertas y las reservas de ambos agentes. GitHub solo muestra trabajo compartido. Si hay una reserva solapada, acordar el orden antes de editar el mismo bloque.
3. Trabajar en una rama propia desde una base actualizada. Al preparar la PR, indicar área, funciones o selectores afectados, cambios visibles, pruebas y vuelta atrás. Usar la etiqueta de área si existe o el mismo texto en el título.

| Área | Responsable | Alcance |
|---|---|---|
| `area:funcional` | Claude Code · `claude/*` | Motores `canonical-*.js`, datos, persistencia, acciones, reglas y evidencias del avance funcional. Reutiliza componentes existentes para el marcado imprescindible. |
| `area:arquitectura` | Codex · `codex/*` | Roadmap, prioridades, contratos entre módulos, auditoría de pendientes y pruebas integradas. |
| `area:visual` | Claude Code · `claude/*` | Implementación del diseño de Codex, estilos, componentes, adaptación móvil y accesibilidad. Conserva cálculos, almacenamiento y comportamiento. |

Cada agente trabaja en sus ramas. Si una tarea necesita lógica nueva y rediseño, separarla en dos PR enlazadas. Acordar primero los datos y acciones que consumirá la vista. Si una PR cambia la presentación global o activa un rediseño, tratarla como visual aunque incluya cambios funcionales.

## 2. Reservas y cierre

Registrar en la descripción de una PR en borrador la reserva de cada bloque compartido antes de editarlo. Incluir la ruta, función o selector, responsable, base y alcance. Consultar las demás reservas al empezar y antes de integrar. La tabla resume las reservas que atraviesan sesiones. Si difiere de GitHub, comprobar la PR antes de actuar.

| Responsable | Rama o PR | Archivo y bloque | Estado y siguiente paso |
|---|---|---|---|
| Claude Code | [#831](https://github.com/javierbarriusom-a11y/contabilidadcasa/pull/831) | Interruptores en `index.html`, Agenda en `views/prevision-v2.js`, separación de V3 funcional y visual | Espera al protocolo. Verificar el estado en GitHub. |
| Codex | Sin reserva | Piloto de Hoy y navegación | Primero inventariar las acciones y capturar la situación de partida. |

Documentar las dependencias técnicas en la PR correspondiente y enlazar las relacionadas. Consultarlas en cada sesión sin pedir al propietario que retransmita mensajes técnicos. Cada agente mantiene su fila y libera la reserva al cerrar o pausar el trabajo. Claude mantiene las entradas generales de `docs/ESTADO_VIVO.md` y `PROJECT_STATE.md`. Codex registra el cierre visual en `docs/rediseno/ESTADO.md` con enlace a la PR, pruebas, capturas y decisiones pendientes. Claude incorpora el enlace al próximo resumen general. Las referencias previas siguen vigentes para las vistas actuales hasta que el propietario apruebe su sustitución por pantalla.

## 3. Archivos y contratos compartidos

- En `app.js`, `views/*.js` y `*-ui.js`, reservar por función, especialmente en `views/prevision-v2.js`. Claude implementa marcado y CSS según el diseño revisado por Codex. Si una función mezcla vista y cálculo, especificar las líneas de presentación y conservar la lógica.
- Preservar identificadores, atributos `data-*`, nombres accesibles, orden de foco y clases usadas por código o pruebas. Si cambia un contrato, acordar la migración y actualizar consumidores y pruebas en la misma PR.
- Coordinar la carga y caché en `index.html`, `service-worker.js` y `tools/build-public-site.mjs`. Mantener el orden de scripts y usar versiones distintas de recursos modificados, con sufijo `-cx` para Codex si el formato lo admite. Comprobar la actualización y el arranque sin conexión.
- Avisar antes de compartir cambios en CSS global, navegación, Ajustes, registro de funciones en prueba, `docs/gobierno/`, configuración de Playwright, pruebas comunes, CI e instrucciones. Revisar los cambios de la otra rama antes de resolver conflictos.

## 4. Piloto Tabler

### Acceso del hogar

Codex y Claude Code usan [un único enlace de producción para las pruebas del hogar](https://javierbarriusom-a11y.github.io/contabilidadcasa/?tema=tabler&v3=1&agenda=1#home) en las entregas, las guías y sus versiones interactivas. Indicar la ruta dentro de la app desde Hoy. Conservar los tres parámetros al navegar y recargar. Reservar las direcciones con opciones aisladas para diagnóstico y comparación. La entrada habitual sigue respetando las preferencias del dispositivo.

Antes de publicar cambios que afecten a este acceso, comprobar en móvil y escritorio el recorrido de `tests/tema-tabler.spec.cjs` desde el favorito. En Plan → Previsión se mantienen Agenda y el resumen desplegable de 90 días. En Movimientos se conservan las cinco cifras. Comprobar también la entrada habitual y la salida del piloto.

Usar Tabler como referencia de componentes. Empezar por Hoy y navegación con estilos aislados. Evitar la carga global de Bootstrap o Tabler. El parámetro previsto `?tema=tabler` activa una capa sobre V2 solo en esa pestaña. Conservar `data-tema="v2"` para las vistas que lo requieren y usar `data-tabler="1"` para los estilos del piloto. Mantener intacta la preferencia persistente al entrar. Salir al cerrar la pestaña o elegir explícitamente V2 o clásico. Si falla el almacenamiento, limitar la activación a la URL actual.

El piloto no altera las opciones de V3 funcional, V3 visual ni Agenda. Validar URL base en sesión limpia, clásico, V2, piloto, salida y recarga. Comprobar los estados de V3 y Agenda que admita la versión integrada. Comparar cifras y acciones con los mismos datos sintéticos, fecha y opciones. Para Hoy, probar saldos estimados y confirmados, previsión incierta, teclado, claro y oscuro, 390, 1280 y 1440 px. Mantener los límites actuales de calidad y medir el piloto aparte.

## 5. Integración

Ejecutar `npm run verify` y las pruebas específicas. Documentar resultados y limitaciones. Actualizar con `main` y repetir las comprobaciones afectadas si cambia la base. Exigir CI en verde, sin push directo a `main`.

Claude Code fusiona y publica las entregas funcionales y visuales tras revisión favorable de Codex sobre la versión final y CI verde. Para cada entrega visual se conserva la aprobación del propietario. Activar un rediseño por defecto requiere autorización escrita específica. El propietario ha autorizado la publicación de #866 con Tabler opcional. Esta regla sustituye el reparto anterior.
