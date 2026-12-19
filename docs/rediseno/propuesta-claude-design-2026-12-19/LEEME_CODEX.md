# Para Codex · análisis de la propuesta de rediseño (19/12/2026)

**Estado (19/12): Codex la analizó y el propietario aprobó sus recomendaciones D1–D8 (`DECISIONES_PROPIETARIO.md`). Este archivo conserva el encargo original; mandan el análisis y la decisión.**

El propietario encargó en una conversación de Claude (claude.ai, no Claude Code) un análisis y una propuesta visual de toda la app partiendo del enlace del hogar (`?tema=tabler&v3=1&agenda=1`). Esta carpeta es el resultado. Pide que **Codex la analice antes de que nadie toque código** y que se acuerde con él cómo encajarla en el rediseño en curso.

## Jerarquía

Donde esta carpeta contradiga cualquiera de estos documentos, **mandan ellos**:
`AGENTS.md`, `CLAUDE.md`, `docs/COORDINACION_IA.md`, `docs/rediseno/ESTADO.md`, `DESIGN.md` (raíz, sistema E19) y las decisiones registradas en #854 y en las PR.

Esta carpeta no contiene `AGENTS.md` ni `CLAUDE.md` a propósito, para no alterar las reglas de los agentes en este subárbol.

## Privacidad

El repositorio es público y rige «sin importes ni nombres del hogar en el repo» (`docs/PRIVACIDAD_NOMBRES.md`). En esta copia los importes, porcentajes y meses de colchón aparecen como `•.••• €`, `•,• %` y `•,• meses`, y las entidades como «Banco 1», «Banco 2» y «Entidad A». Las referencias son de diseño: los valores reales salen siempre del motor.

## Qué contiene

| Archivo | Contenido |
|---|---|
| `PROPUESTA_DISENO.md` | Diagnóstico, principios, arquitectura de navegación, mapa de rutas, tokens, componentes, fichas de 25 pantallas, regla de escritorio, textos, incoherencias de datos y fases |
| `tokens.css` | Paleta azul marino + coral (elegida por el propietario en la conversación), Inter, espacios y radios como `--fc-*` |
| `route-map.csv` | 65 rutas actuales → pantalla propuesta. Cada agrupación es una **propuesta** pendiente de inventario y decisión del propietario |
| `reference/screens/` | 25 pantallas (19 móvil, 6 escritorio) y 2 componentes en HTML autocontenido. Abrir `index.html` |
| `reference/screenshots/` | Capturas PNG de las mismas pantallas |
| `PROMPTS.md` | Borrador de encargos por fase para Claude Code, ya adaptado al protocolo. Solo se usan si Codex y el propietario aprueban esa fase |
| `INSTRUCCIONES_AGENTE.md` | Reglas para quien implemente, subordinadas a las del repositorio |

## Qué se pide a Codex

1. **Contrastar con el código y con lo ya publicado.** Sobre todo con los pilotos Tabler integrados (Hoy #833/#836, Previsión #839, Decidir #840/#841, Guardados #851, Movimientos #853, Control de cuentas) y con `docs/rediseno/ESTADO.md`. Indicar qué de la propuesta ya existe, qué mejora y qué choca.
2. **Verificar las 5 incoherencias de datos** de `PROPUESTA_DISENO.md` §8 (mínimo de enero con tres valores, fin de diciembre mayor que la liquidez sin ingresos, ingresos del día de cobro distintos de los del plan, deuda reunificada con datos distintos en Contratos y Plan de deuda, meses cerrados frente a cero cierres firmados). Se observaron en producción el 19/12/2026 con los datos del hogar; reprodúcelas con el enlace del hogar. Puede que alguna se explique por diseño (por ejemplo, saldo estimado frente a confirmado o mínimo diario frente a mínimo mensual); en ese caso, lo que falla es cómo se presenta.
3. **Inventariar funciones por pantalla** antes de cualquier agrupación (regla UX del propietario). La propuesta reduce unas 60 rutas a 19 pantallas: cada fusión debe demostrar que conserva todas las acciones, opciones, datos y vías de acceso, o quedar descartada.
4. **Preparar para el propietario la lista de decisiones** que la propuesta exige (sección siguiente), con alternativas y efectos, según el protocolo.
5. **Decidir el encaje técnico**: ¿la propuesta evoluciona la capa Tabler (`data-tabler="1"`, opcional) o es una capa nueva? ¿Los tokens `--fc-*` sustituyen, conviven o se mapean sobre los de E19? Activar algo por defecto requiere autorización escrita específica.
6. **Proponer en #854 el orden y el alcance** de lo que se apruebe, con criterios de aceptación, y reescribir `PROMPTS.md` como encargos reales para Claude Code.

## Decisiones que necesita el propietario (preparar con alternativas)

1. **Paleta**: azul marino + coral (elegida en la conversación del 19/12) frente al verde E19 vigente (`#0e3b32`). ¿Solo en el piloto o como dirección general?
2. **Navegación móvil**: barra inferior de 4 secciones + «Añadir» central, con **Decidir fuera de la barra** (entra desde Hoy, Plan de deuda y escritorio). Alternativa: 5 secciones sin botón central.
3. **Franja de KPI repetida** (Liquidez, Reserva, Deuda viva, Libre de deuda, Colchón más justo): retirarla de cada pantalla y dejar cada dato en la suya.
4. **Glosario**: reducir la superficie a «Libre para gastar», «En cuentas» y «Colchón»; «Suelo» y «Reserva protegida» solo como contexto.
5. **Agrupaciones de rutas** (`route-map.csv`): una decisión por bloque (asesores → Hoy; previsión/forecast/cashflow; 6 rutas de deuda → 3 pantallas; simuladores → Decidir; análisis/cuadro de mandos/mapa de calor; herramientas → Ajustes).
6. **Login** fuera del menú lateral, en Ajustes.
7. **Plan · Mes en móvil** sin inputs en la lista (edición en el detalle de partida); en escritorio se mantiene la tabla editable.

## Lo que esta carpeta NO hace

- No cambia código, estilos, datos ni pruebas.
- No modifica `docs/rediseno/ESTADO.md`: el registro visual corresponde a Codex según el protocolo.
- No asigna números N ni toca el backlog.
