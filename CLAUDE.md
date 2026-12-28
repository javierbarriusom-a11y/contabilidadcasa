# Instrucciones del proyecto

> **Prevalece desde el 28/12/2026** sobre el reparto y la planificación anteriores el [tablero de #854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8153243101). Codex asume en exclusiva también programación, pruebas, correcciones y publicación, sin autoaprobación ni ampliar permisos. Estrategia del propietario. #986 → #980 → #984, verificando cada despliegue. #987 espera a las tres. Cerrar privacidad P0, importación, G2-c y WebKit sin red antes de M0 → M1 → M2 → M3 → M4 → M5. Solo interrumpen críticos. QA1, N164 y N165 siguen en V1 sin frenar M0. Registrar ideas ahora, construir después de M5. El propietario autoriza activar y publicar el bloqueo solo con todas las pruebas verdes y recuperación real por correo verificada. Marea por defecto en cada pantalla implementada y probada. Las demás conservan su vista con Tabler marino y coral.

## Dirección permanente del proyecto

Aplicar el [reparto de los dos equipos](docs/REPARTO_EQUIPOS.md). Codex dirige producto, arquitectura, roadmap, prioridades y UX/UI, y revisa y valida técnicamente cada entrega. Claude Code asume toda la programación, las pruebas, las correcciones y la publicación. El propietario toma las decisiones estratégicas. Leer el [roadmap](docs/ROADMAP_CONTROL.md), comprobar #854 y las PR abiertas y coordinar las dependencias en GitHub. La autorización de publicación de Excel termina en el bloque 7. Las entregas visuales posteriores requieren aprobación del propietario. Priorizar la experiencia móvil.

En cada conversación nueva revisar críticamente lo existente y proponer diez funcionalidades o mejoras sustanciales contrastadas con el código y el backlog. Documentar problema, recorrido, estados, accesibilidad, dependencia, prioridad y criterio de aceptación. Mantener todos los pendientes con su procedencia. Consultar discrepancias y recortes. Las propuestas se registran sin numeración N nueva hasta resolver A1–A4 y B1–B10. El control de cuentas y previsión sigue siendo transversal.

## Lectura de arranque

Desde el 28 de diciembre de 2026, [Estado App 2027](docs/ESTADO_APP_2027.md) es la referencia de producto de Codex y Claude Code. Tras el estado operativo, consulta su resumen de V1 y la ficha afectada de V1.5. Contrasta los cambios posteriores en #854, #975 y las PR. Las recomendaciones de descarte no autorizan retirar funciones.

Desde el **30 de noviembre de 2026** (N32; el hogar dio el visto bueno: «ok»), cada sesión empieza por **`docs/ESTADO_VIVO.md`**: una página con
dónde está `main`, qué espera al hogar, el siguiente número y los comandos que fallan sin `npm ci`. `PROJECT_STATE.md` se abre después y solo en lo
reciente (lo anterior al 15/11/2026 está archivado, sin resumir, en `docs/historial/`). Al cerrar una sesión se actualiza `ESTADO_VIVO.md` además de
`PROJECT_STATE.md`. Esto no cambia ninguna decisión de las secciones siguientes.

## Coordinación con Codex

Después de `docs/ESTADO_VIVO.md`, lee [el protocolo compartido](docs/COORDINACION_IA.md) y comprueba las reservas de las PR abiertas. Trabaja en `claude/*` sobre funcionalidad, datos e interfaz. Reutiliza los componentes actuales. Coordina los cambios de presentación con Codex y respeta sus ramas.

Ninguna decisión de UX puede eliminar funcionalidades. Se permite agrupar o unir funciones compatibles conservando todas las acciones y opciones. Ante cualquier redundancia o discrepancia, consulta siempre al propietario y espera su decisión explícita antes de intervenir en esa parte. Esta regla también rige las propuestas de recorte del backlog.

Claude Code fusiona y publica las entregas funcionales y visuales tras revisión favorable de Codex sobre la versión final y CI verde. Los bloques de Excel 6 y 7 ya tienen la autorización del propietario. Las demás entregas visuales la requieren por separado. Activar un rediseño por defecto requiere autorización escrita específica. El propietario ha autorizado la publicación de #866 con Tabler opcional. Esta regla sustituye el reparto anterior.

## Publicación: este es el repositorio vivo

Decisión del usuario del **10 de agosto de 2026**, que **invierte** la que estaba
vigente hasta ese día:

> «El proyecto vivo es contabilidadcasa. Finanzas-casa-def se queda congelado a
> partir de ahora.»

Todo el desarrollo y despliegue de este dashboard vive **únicamente** en este
repositorio (`javierbarriusom-a11y/contabilidadcasa`), publicado en
**`https://javierbarriusom-a11y.github.io/contabilidadcasa/`** vía
`.github/workflows/pages.yml` (despliegue automático en cada push a `main`).

El repositorio anterior, `javierbarriusom-a11y/finanzas-casa-def`
(`https://javierbarriusom-a11y.github.io/finanzas-casa-def/`), **queda congelado**:
conserva todo el historial hasta E20-5 incluido, pero no recibe más cambios. Su
sitio sigue en pie como estaba el 10 de agosto de 2026.

Historia breve, para que nadie la reconstruya al revés: este repositorio nació el
9 de agosto de 2026 como foto fija de un momento dado (E19 completo + E20-0 días
1-4) y estuvo sin mantenimiento un día. El 10 de agosto se le volcó todo lo que le
faltaba (E20-1 a E20-5) y pasó a ser el repositorio vivo.

**Por defecto, y salvo instrucción explícita en contra en la conversación:**
- Todo cambio de código, commit y push va a este repositorio y a la rama de
  trabajo en curso — nunca a `finanzas-casa-def`.
- No sincronizar, replicar ni desplegar nada hacia `finanzas-casa-def`.
- No crear más copias/espejos en otras URLs de GitHub Pages sin que el
  usuario lo pida de nuevo explícitamente.
- Esta decisión no necesita repetirse en cada sesión: ya quedó tomada aquí.

## Publicar sin pedir permiso cada vez

Decisión del usuario del **10 de agosto de 2026**, que **anula el paso 4 del Modo
Cierre** de la skill `finanzas-casa-workflow` (el que exigía un «sí» explícito en
cada turno antes de `git add`/`commit`/`push`):

> «En adelante hazlos directamente en cada tarea si están listos para publicar.»

Confirmado después, ya explícitamente sobre la fusión: la autorización llega hasta
el final del recorrido, no solo hasta el push.

Ciclo de entrega conforme al protocolo de revisión y a las autorizaciones vigentes

1. **Validar** (`npm run verify`, o como mínimo `npm test` diciéndolo).
2. **Actualizar `PROJECT_STATE.md`** —y `BACKLOG_STATUS.md` si cambia el estado de
   una entrega— con las cifras reales de esa validación, nunca inventadas.
3. **Commit y push** a la rama de trabajo en curso.
4. **Abrir el PR** (en borrador) y esperar a su CI.
5. **Fusionar a `main` tras revisión favorable de Codex sobre el último SHA, CI verde y autorización aplicable**, con lo que el sitio se
   despliega solo vía `.github/workflows/pages.yml`.

Los frenos que siguen puestos, y que no dependen de la prisa:

- **Si la validación local o el CI fallan, no se publica.** Se informa del fallo y
  se corrige antes; nunca se fusiona en rojo ni se fuerza una fusión.
- **Nunca push directo a `main`**: siempre rama + PR, aunque se fusione acto seguido.
- **Nunca hacia `finanzas-casa-def`** (ver la sección anterior).
- Un cambio que vaya más allá de lo pedido, borre datos del usuario o retire una
  pantalla en uso se consulta igualmente, por mucho que el CI esté verde.

Esta autorización tampoco necesita repetirse en cada sesión: ya quedó tomada aquí.

## Cada conversación nueva: análisis crítico; cada semana, diez grandes funcionalidades

**Vigente desde el 15/12/2026 (el usuario lo repitió con estas palabras y pidió que quede «para siempre»):** el ritmo de las diez vuelve a ser **cada
conversación nueva**, no una vez por semana. Cada una: (1) revisar el backlog (`docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md`) y **comprobar contra el código**
lo que figure como pendiente antes de reproponerlo (varias «nuevas» ya existían: N130, N132, N140); (2) análisis crítico de la app con datos; (3) diez
funcionalidades nuevas numeradas a continuación de la última `N`, guardadas en `docs/PROPUESTA_NUEVAS_FUNCIONES_<fecha>_Nxx-Nyy.md` y añadidas al backlog el
mismo día. **Con una condición que añado yo, por crítica:** cada tanda dice cuántas pendientes hay y **qué retira o pliega**; si el backlog crece más de lo
que se construye, la siguiente tanda empieza por recortar, no por añadir. Proponer no es construir: rige la regla E1 durante cualquier congelación. Lo de
abajo es el texto histórico (ritmo semanal D-N88 b, vigente hasta el 15/12) y sigue valiendo en todo lo demás.


**Ritmo cambiado el 8/12/2026 (D-N88 b, «semanales»):** el análisis crítico sigue en **cada** conversación; las diez funcionalidades nuevas,
**una vez por semana** (de lunes a domingo): la primera conversación de la semana mira si ya hay un `docs/PROPUESTA_NUEVAS_FUNCIONES_<fecha>_*`
con fecha de esa semana y, si no lo hay, las propone. **Aclarado el 10/12 (hoja del hogar: «semanal, empezando hoy»):** la semana se cuenta desde
el 10/12; N118-N127 es la tanda de esa fecha y la del **17/12 (N128-N137) se hizo por adelantado el 10/12** a petición del hogar; la siguiente toca el **24/12** (después, cada siete días). Lo de abajo sigue valiendo en todo lo demás.

Decisión del usuario del **8 de diciembre de 2026** (D-N80), para que no tenga que repetirla:

> «En cada nueva conversación, sigue analizando la app de manera crítica, eres el mejor desarrollador de apps financieras. Propón nuevas mejoras y
> features para la app, con el máximo detalle y con las mejores prácticas de UX y UI […]. Quiero que en cada conversación nueva propongas 10 grandes
> nuevas funcionalidades adicionales en secciones de la app, enfocadas en novedades y mejoras, uso y experiencia de usuario, optimizando lo ya desarrollado.»

- **En cada conversación nueva**, además de la tarea que se pida: un análisis crítico de la app (qué falla, qué sobra, qué no se usa, con datos
  cuando los haya) y **diez grandes funcionalidades nuevas**, numeradas a continuación de la última `N` usada, cada una con: sección de la app,
  problema que resuelve, diseño UX/UI concreto (qué se ve, estados vacío/error/carga, 390 px, teclado), qué retira o pliega, dependencias, riesgo y
  voto propio (prioridad o «descartar»). Se guardan en `docs/PROPUESTA_NUEVAS_FUNCIONES_<fecha>_Nxx-Nyy.md` para que no se pierdan.
- **No repetir**: antes de proponer, mirar las propuestas anteriores (`docs/PROPUESTA_*`) y `docs/gobierno/capacidades.json`; una idea que ya existe
  se propone como mejora de lo existente, diciéndolo.
- **Son funcionalidades nuevas, también durante una congelación** (el 8/12 el usuario retiró la regla E2 de `docs/APP_CERRADA_D-N74.md`, que las
  limitaba a puntos de la lista o recortes). Proponer no es construir: mientras rija una congelación, van a su lista de «después» y **no se construye
  ninguna sin el «sí» del hogar** (la regla E1 sigue).
- Ser crítico también con las propias propuestas y con lo que pida el usuario: no darle la razón sin más.
- **Actualización del propietario, 18/12/2026.** La frecuencia vuelve a ser cada conversación nueva. Seguir «Desarrollo en paralelo» de docs/COORDINACION_IA.md y consultar #854. Registrar las propuestas y diferir su desarrollo según el orden vigente. Hasta recibir A1–A4 y B1–B10 guardar las propuestas por fecha y título, sin asignar N186 ni números posteriores.
- **El backlog de lo no construido es `docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md`** (N25-N117 con su estado; desde el 9/12). Se revisa al empezar y se
  actualiza al cerrar: una propuesta no se pierde por haberse archivado el documento donde nació. Las diez nuevas se añaden a él el mismo día.

## Rediseño en curso

Desde el 17 de octubre de 2026 se está rediseñando la app por fases. Desde el 19 de
octubre el diseño nuevo (tema v2) es el de por defecto en la URL base, que es donde se
trabaja y se revisa; `?tema=clasico` devuelve la de siempre mientras no se gradúe, y
las dos versiones tienen que conservar las mismas funciones. **Antes de tocar
cualquier pantalla, estilo o vista, lee `docs/rediseno/ESTADO.md` entero**: recoge lo
ya publicado, las decisiones vigentes, en qué se apartó la implementación de
`docs/rediseno/HANDOFF.md` y el orden de los siguientes pasos. Donde discrepe de
`HANDOFF.md` o de `docs/rediseno/PROMPTS_CLAUDE_CODE.md`, manda `ESTADO.md`.

- Cada fase cerrada actualiza `ESTADO.md` §2 (y §8 si cambia el orden), además de
  `PROJECT_STATE.md`.
- Para las vistas actuales, las referencias visuales están en `docs/rediseno/referencias/` (`png/` y `html/`), las
  mismas del PDF «Finanzas Casa · Rediseño» de Claude Design. Se mantienen para las vistas vigentes. El piloto Tabler sigue el protocolo de coordinación. Nunca se copian cifras de ejemplo.
- El rediseño es un paquete más de la séptima auditoría
  (`docs/PROPUESTA_SEPTIMA_AUDITORIA_2026-10-17.md`), no un frente paralelo. El límite de 3 paquetes
  en curso lo levantó el hogar el 26/10/2026 («no hay límites», `BACKLOG_DEFINITIVO.md` §0).
