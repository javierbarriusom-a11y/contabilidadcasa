# Encargos para los agentes · propuesta de rediseño del 19/12/2026

Adaptados al protocolo de `docs/COORDINACION_IA.md`. Orden obligatorio: **primero Codex analiza; el propietario decide; después Claude Code implementa lo aprobado, fase a fase**.

---

## A · Codex: análisis de la propuesta (lo primero)

```
Lee AGENTS.md, docs/COORDINACION_IA.md, docs/rediseno/ESTADO.md y DESIGN.md.
Después lee docs/rediseno/propuesta-claude-design-2026-12-19/LEEME_CODEX.md y PROPUESTA_DISENO.md, y abre reference/screens/index.html.
No modifiques código. En una rama codex/*:
1. Contrasta la propuesta con el código y con los pilotos Tabler ya publicados (#833, #836, #839, #840, #841, #851, #853 y Control de cuentas): qué ya existe, qué mejora, qué choca.
2. Verifica contra el código las 5 incoherencias de datos de PROPUESTA_DISENO.md §8. Para cada una: causa, si es fallo de cálculo o de presentación, y corrección propuesta.
3. Inventaria las funciones de cada pantalla afectada por route-map.csv y marca cada agrupación como "conserva todo", "pierde X" o "requiere decisión".
4. Decide el encaje técnico (evolucionar la capa Tabler opcional o capa nueva; relación entre tokens --fc-* y E19).
5. Prepara para el propietario las decisiones de LEEME_CODEX.md con alternativas y efectos.
Entrega: docs/rediseno/propuesta-claude-design-2026-12-19/ANALISIS_CODEX.md en una PR en borrador, y un comentario en #854 con el resumen, las decisiones pendientes y el orden de fases que recomiendas.
```

## B · Propietario: decidir

Responde en #854 (o en la PR de Codex) a cada decisión. Hasta entonces no se implementa nada.

---

## C · Claude Code: fases aprobadas

Usa estos encargos **solo para las fases que Codex haya especificado en #854 y el propietario haya aprobado**. Si Codex reescribe el alcance, manda su versión.

### F1 · Integridad de datos (recomendada antes que cualquier cambio visual)

```
Lee CLAUDE.md, docs/COORDINACION_IA.md, la especificación de Codex en #854 y docs/rediseno/propuesta-claude-design-2026-12-19/PROPUESTA_DISENO.md §8 y ANALISIS_CODEX.md.
En una rama claude/*, PR en borrador con reserva de los bloques afectados (motores canonical-*.js y vistas que muestran las cifras):
- Corrige las incoherencias que Codex haya confirmado, con una sola fuente por métrica (libre para gastar, en cuentas, colchón, mínimo previsto, fin de mes, patrimonio neto).
- Unifica la entidad de contrato de deuda entre Contratos y Plan de deuda si Codex lo confirma.
- Tests que garanticen que Hoy, Previsión, Análisis y Decidir dan el mismo valor para la misma fecha, y uno por cada incoherencia.
- Sin cambios visuales. Si cambia el formato guardado, migración versionada con test.
npm run verify en verde. Pide revisión a Codex indicando el SHA y los riesgos.
```

### F0 · Carcasa (solo dentro del piloto opcional, salvo autorización escrita)

```
Lee la especificación de Codex en #854, PROPUESTA_DISENO.md §3-§5 y reference/screens/TabBar.html y Sidebar.html.
En una rama claude/*, dentro del piloto opcional que Codex haya fijado:
- Tokens que Codex haya decidido y tipografía Inter.
- TabBar móvil y Sidebar de escritorio según la propuesta, conservando todas las entradas actuales (lo que salga de la navegación principal debe seguir accesible y localizable; documéntalo en la PR).
- Retirar la franja de KPI repetida solo si el propietario lo aprobó.
Inventario de accesos antes/después, capturas a 390, 1280 y 1440 px en claro y oscuro, tests/tema-tabler.spec.cjs en verde. Revisión de Codex.
```

### F2-F6 · Pantallas

Para cada bloque aprobado (F2 Hoy · F3 Movimientos, Añadir, Importar, Cierre · F4 Plan · F5 Patrimonio y deuda · F6 Decidir, Análisis, Alertas, Ajustes, Ayuda):

```
Lee la especificación de Codex en #854 para <BLOQUE>, PROPUESTA_DISENO.md §6 y §6B (fichas de <PANTALLAS>) y sus referencias en reference/screens/.
En una rama claude/* con reserva de las funciones y selectores afectados:
- Implementa el diseño dentro del piloto opcional, con las cifras de la fuente única de F1. Nada inventado: estados vacíos si falta dato.
- Inventario de funciones antes/después: ninguna se pierde; las agrupaciones solo si el propietario las aprobó.
- Preserva identificadores, data-*, nombres accesibles, foco y clases usadas por pruebas.
- Capturas a 390, 1280 y 1440 px en claro y oscuro comparadas con la referencia; teclado; sin errores de consola.
npm run verify en verde. Pide revisión a Codex. Publica solo con su dictamen favorable, CI verde y la aprobación del propietario.
```

### F7 · Accesos y verificación

```
Con las fases anteriores fusionadas: comprueba con un test que cada ruta de route-map.csv aprobada abre su destino y que ninguna función del inventario se ha perdido. Auditoría de accesibilidad en Hoy, Movimientos, Plan y Decidir. No elimines código de pantallas sin decisión explícita del propietario.
```

---

## Cómo revisar (propietario)

1. Lee el resumen de Codex en #854 y decide.
2. En cada PR de Claude Code, abre la vista previa en móvil y ordenador y compárala con `reference/screenshots/`.
3. Comprueba que las cifras de Hoy, Previsión y Análisis coinciden (tras F1).
