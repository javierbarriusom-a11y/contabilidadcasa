---
name: finanzas-casa-workflow
description: Flujo de trabajo de sesión para el repositorio vivo contabilidadcasa. Al empezar a trabajar lee PROJECT_STATE.md y BACKLOG_STATUS.md, revisa brevemente el estado de Git y propone un plan antes de tocar código. Al cerrar la sesión valida con las pruebas del proyecto, actualiza PROJECT_STATE.md y el backlog vigente y publica sin pedir permiso (commit, push, PR en borrador y fusión a main con el CI en verde), tal como autoriza CLAUDE.md. Usar cuando el usuario pida empezar sesión, retomar el trabajo, ver en qué se quedó, cerrar sesión, hacer commit, o similar, en el repositorio contabilidadcasa.
argument-hint: [inicio|cierre]
disable-model-invocation: false
---

# Flujo de trabajo — contabilidadcasa (repositorio vivo)

Esta skill es específica del repositorio vivo `javierbarriusom-a11y/contabilidadcasa`. Antes
de aplicar nada de lo de abajo, confirma que el directorio de trabajo actual pertenece a
ese repositorio (por ejemplo comprobando que existen `PROJECT_STATE.md`, `BACKLOG_STATUS.md`
y `CLAUDE.md` en la raíz). Si no es así, avisa al usuario en vez de improvisar un flujo
distinto.

Respeta siempre lo indicado en `CLAUDE.md` del repositorio: todo el desarrollo, commits y
push van a este repositorio y a la rama de trabajo en curso — nunca al repositorio congelado
`finanzas-casa-def`, y no se crean nuevas copias/espejos sin petición explícita del usuario
en la conversación.

Decide el modo así:
- Si `$ARGUMENTS` contiene "inicio" o "cierre", usa ese modo directamente.
- Si no hay argumento, infiere el modo por el contexto de la conversación: si el usuario
  acaba de empezar a hablar de la app/proyecto o pide "por dónde íbamos", usa el modo
  **Inicio**. Si pide cerrar, terminar, guardar el progreso, o ya se han hecho cambios de
  código en esta conversación y parece que se quiere concluir, usa el modo **Cierre**.
- Si sigue sin estar claro, pregunta al usuario cuál de los dos modos quiere.

## Modo Inicio

Objetivo: arrancar la sesión con contexto real del proyecto, sin tocar ningún archivo.

0. **Primero `docs/ESTADO_VIVO.md`** (una página, menos de 150 líneas): dónde está `main`, qué espera al hogar, el siguiente número y los comandos que
   fallan sin `npm ci`. Con eso se puede empezar; lo demás se abre solo si la tarea lo pide. **Al cerrar, actualízala** (sus líneas «ACTUALIZAR»).
1. **Estado del proyecto**: lee `PROJECT_STATE.md`, sobre todo la(s) sección(es) más
   recientes bajo "Cierre de sesión — ..." (están en orden cronológico descendente, las
   últimas entradas arriba). Extrae: qué se hizo en la última sesión, qué pruebas pasaron,
   y si quedó algo publicado o pendiente de publicar (rama, PR).
2. **Backlog**: el repositorio acumula varios documentos `BACKLOG*.md` de distintas
   generaciones — `BACKLOG_INDICE.md` (OPT-20) es el mapa que dice cuál es la fuente viva de
   cada uno. El backlog vigente es el que `BACKLOG_INDICE.md` marca como «🟢 Vigente» — hoy
   `BACKLOG_NOVIEMBRE_OLEADA_1.md` (desde el 5/11/2026 es el **único** backlog vivo): lee su §0
   («Estado en una línea») y su §1 («Cómo empezar»); el calendario por semanas está en su §4, la
   prioridad de cada fila en su §5, dónde quedó cada cosa del backlog anterior en su §6 y las
   decisiones abiertas en su §7. El porqué de cada propuesta `FX-nn`, en
   `docs/PROPUESTA_OCTAVA_AUDITORIA_2026-11-05.md`. `BACKLOG_DEFINITIVO.md` (vigente del 3/10 al
   5/11/2026) sigue siendo la referencia de las reglas de ritmo (§4), las recetas y trampas (§10) y
   el protocolo del panel (§12); el cómo de cada paquete WP, en `docs/PLAN_DESARROLLO_DEFINITIVO.md`.
   El siguiente paso es la primera fila de su §5.1 sin hacer de la semana en curso. Los demás `BACKLOG*.md`
   (`BACKLOG_CONTABILIDADCASA_3_0.md`, `BACKLOG_CONTABILIDADCASA_2_0.md`, `BACKLOG_UX_OLAS.md`…)
   quedan como detalle histórico de por qué se hizo cada cosa; su §12 lista lo que en ellos está
   desfasado. Si el índice ya marca como vigente otro documento, manda el índice y esta línea está
   desfasada: dilo y corrígela. `BACKLOG_STATUS.md`, sección 0 («Estado maestro de entregas»),
   sigue siendo la tabla de estado de las entregas E1-E26. Si algo no cuadra entre documentos,
   `BACKLOG_INDICE.md` tiene la tabla completa de qué sustituye a qué.
   Si el trabajo es de UX (olas 0-4 del plan de mejora, Hoy, navegación, rendimiento de carga), el
   plan, sus bloqueos y la deuda técnica ya están en el backlog vigente; `BACKLOG_UX_OLAS.md` y
   `docs/OLA2_RECALIBRACION.md` guardan el detalle (decisiones del hogar, medición, diseño).
3. **Git, brevemente** (no exhaustivo, no ejecutivo — solo lectura):
   - `git status` (¿hay cambios sin commitear?)
   - `git branch --show-current` (¿en qué rama estamos?)
   - `git log --oneline -8` (¿qué se commiteó últimamente?)
   - Si hay una rama distinta de `main` con trabajo pendiente de publicar según
     `PROJECT_STATE.md`, señálalo explícitamente.
4. **Revisión mensual de Nielsen (`OPT-21`/`PROC-2`)**: mira la fecha de la entrada más reciente
   de «Registro de revisiones» en `docs/OPT21_CHECKLIST_NIELSEN.md`. Si han pasado 30 días o más
   (o no hay ninguna revisión real), la revisión está **vencida**: dilo en el resumen e inclúyela
   en la propuesta de plan como una tarea más, para que el usuario decida si se hace en esta
   sesión. Si no está vencida, no hace falta mencionarla.
5. **Resumen para el usuario** (4-8 líneas, en español, sin relleno):
   - En qué quedó la última sesión.
   - Qué es lo siguiente según el backlog.
   - Estado de Git (limpio / cambios pendientes / rama y si hay algo sin publicar).
5 bis. **Diez grandes funcionalidades nuevas** (`CLAUDE.md`, D-N80, 8/12/2026): en cada conversación nueva, análisis crítico de la app y
   diez propuestas nuevas, numeradas tras la última `N`, con sección, problema, diseño UX/UI, qué retira, dependencias, riesgo y voto propio, guardadas
   en `docs/PROPUESTA_NUEVAS_FUNCIONES_<fecha>_Nxx-Nyy.md`. Durante una congelación se proponen igual, pero no se construyen sin el «sí» del hogar.
6. **Propuesta de plan**: antes de escribir o modificar ningún archivo de código o
   documentación, propone un plan breve (qué se va a abordar en esta sesión y en qué
   orden) y espera confirmación o ajuste del usuario. No empieces a implementar hasta que
   el usuario apruebe el plan o pida explícitamente saltarse este paso.

No ejecutes comandos que modifiquen el repositorio (nada de `git add`, `commit`, `push`,
ni edición de archivos) durante el modo Inicio.

## Modo Cierre

Objetivo: dejar el repositorio validado, documentado y publicado. Desde el 10 de agosto de 2026 la
publicación no pide permiso en cada turno: `CLAUDE.md` («Publicar sin pedir permiso cada vez») la
autoriza de principio a fin, hasta la fusión a `main`. Si esta skill y `CLAUDE.md` discrepan, manda
`CLAUDE.md`.

1. **Validar**: ejecuta `npm run verify` (incluye pruebas unitarias, accesibilidad,
   rendimiento, build del sitio, privacidad y smoke test). Si por el alcance de los
   cambios basta con una validación más rápida, como mínimo ejecuta `npm test`, y dilo
   explícitamente. Informa el resultado real (pass/fail y cifras, p. ej. "403/403
   pruebas") — nunca lo des por bueno sin haberlo ejecutado.
   - Si algo falla, no continúes con el resto de los pasos: informa del fallo al usuario
     y corrígelo primero.
2. **Actualizar el estado del proyecto** (solo si la validación pasó):
   - Añade una nueva entrada al principio de `PROJECT_STATE.md`, con el mismo formato que
     las entradas existentes: encabezado `## Cierre de sesión — <fecha en español>:
     <resumen corto>`, seguido de una lista con lo que se hizo, decisiones tomadas a
     petición del usuario, resultado de las pruebas (cifras exactas) y la rama/PR.
   - Si la revisión mensual de Nielsen está vencida (mismo criterio que el paso 4 del Modo
     Inicio: 30 días o más desde la última entrada de `docs/OPT21_CHECKLIST_NIELSEN.md`) y no se
     ha hecho en esta sesión, dilo en una línea de la entrada de `PROJECT_STATE.md` («Revisión
     mensual de Nielsen vencida desde <fecha>») para que la siguiente sesión la vea. Si se hizo,
     su registro va en `docs/OPT21_CHECKLIST_NIELSEN.md` y sus hallazgos al backlog vigente.
   - Marca la tarea en el backlog vigente (su fila y el plan priorizado) y, si el estado de alguna
     entrega E1-E26 cambió, actualiza también `BACKLOG_STATUS.md`.
   - Si la sesión avanzó un paquete del plan (WP-xx), actualiza también el **panel de seguimiento**
     con `ArtifactData` (estado, PR, fechas, sesiones reales, resultado de la métrica y una línea de
     registro), siguiendo el protocolo de `BACKLOG_DEFINITIVO.md` §12.
   - Si la sesión cambió `docs/plan/plan-definitivo.json` (una fila nueva del §5.0, un hito, una tarea
     del hogar), **vuelve a publicar la página del panel en la misma URL** con
     `node tools/build-plan-panel.mjs <scratchpad>/plan-contabilidadcasa.html` y `Artifact` con su `url`
     (§12, paso 4). La base del panel no lo ve sola: el 4/11/2026 RD-C3 llevaba fusionado horas sin
     salir en el panel por saltarse este paso.
   - No inventes cifras ni resultados: usa exactamente los que arrojó la validación del
     paso 1.
3. **Commit y push**: mensaje coherente con el estilo del historial (prefijos como `feat:`,
   `fix:`, `docs:` vistos en `git log`), a la rama de trabajo en curso con
   `git push -u origin <rama>`. Nunca push directo a `main` y nunca hacia `finanzas-casa-def`.
4. **PR y fusión, sin pedir permiso** (este paso sustituye al antiguo «pedir autorización
   explícita», anulado por `CLAUDE.md` el 10 de agosto de 2026):
   - Abre el PR en borrador contra `main` y espera a su CI.
   - Con el CI en verde, márcalo como listo y fusiónalo; el sitio se despliega solo vía
     `.github/workflows/pages.yml`. Después reinicia la rama de trabajo desde `origin/main`.
   - Frenos que siguen puestos: si la validación local o el CI fallan, no se publica —se
     informa y se corrige—; nunca se fusiona en rojo ni se fuerza una fusión. Un cambio que vaya
     más allá de lo pedido, borre datos del usuario o retire una pantalla en uso se consulta
     antes, por mucho que el CI esté verde.
