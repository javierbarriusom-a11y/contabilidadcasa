# Traspaso: contabilidadcasa, sesión del 29-30/11/2026

> Escrito al cerrar la sesión que aprobó D-N66 y publicó N19, N20, N21 y N23. Se separa lo **decidido por el usuario** de lo **propuesto**
> y de lo **medido**. Continúa a `2026-11-29_traspaso_tanda_N1-N14_cerrada.md`.

## 1. Objetivo y contexto

Continuar el análisis crítico y el desarrollo de la app financiera del hogar. Repo vivo: `javierbarriusom-a11y/contabilidadcasa`. Rama de
trabajo: `claude/great-edison-1bujky`. El usuario es consultor y CEO: quiere respuestas razonadas, detalladas y críticas, sin complacencia.
Instrucción permanente: en cada conversación nueva, proponer 10 funcionalidades, con al menos 3 que cierren, pliegen o retiren algo
(D-N62 c), y conservar el backlog no hecho.

## 2. Decisiones tomadas (por el usuario)

- **D-N66: «aprobado todo, sigue con N20 y N23».** Cubre N15-N24 y su orden, la entrevista previa de N15 (D4/D5 vigentes: solo nivel 1,
  detalle plegado), N21 antes del 20/12, N22 sin construir «Lo hemos firmado» hasta que haya firma, y **D-N52** (sacar del menú
  `#data-entry`, `#update-data` y `#herramientas-datos`).
- Vigentes de antes: publicar sin pedir permiso con CI en verde (`CLAUDE.md`); D-N62 (c); diez propuestas por sesión (D-N61 b); D-N63: no
  se elige oferta de crédito aún.

## 3. Datos y cifras clave

- `main` en `25f1ae7`. Tres PR fusionados con squash: #721 (`68b5490`), #722 (`1cb5da6`) y #723 (`25f1ae7`).
- «Published availability»: 457, 458 y 460, todas en verde. Despliegues: 1680 (tras un relanzamiento), 1682 y 1685.
- `npm test` **7.184/7.184**. ARQ-3: **148** (`canonical-recibos.js`).
- Superficie: **190** titulares en **29** rutas; Ajustes **59** (31 %); base del trinquete 180.
- **N23 medido:** desde Hoy, a 390 px, **4 toques** hasta apuntar un gasto; desde otra pantalla, 5.
- Siguiente decisión libre: **D-N67**. PROJECT_STATE **560** queda para #702 y **561** para «Lo hemos firmado».

## 4. Supuestos y restricciones

- D-N53 (sin superficie nueva hasta el 14/1) con excepciones aprobadas.
- Nada se borra: se pliega o se oculta.
- **GitHub cambió al final de la sesión:** el MCP de GitHub está retirado. Hay que usar `gh api` REST (checks:
  `gh api repos/{owner}/{repo}/commits/{sha}/check-runs`). Si `gh` no existe, avisar al usuario y no buscar otra vía.
- El clasificador denegó un `git push --force-with-lease`. No se rodea: se fusiona la rama remota y se hace push normal.
- No se puede instalar WebKit en el entorno (el proxy bloquea la descarga). Para Playwright local:
  `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium`, proyecto `e2e`.

## 5. Entregables producidos (todos en `main`)

- `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-29.md`: análisis, N15-N24, orden y backlog (§3).
- **N21** «El ritual de enero» (20/12-14/1, tres pasos en Cierre).
- **N19** «Recibos que se repiten» (`canonical-recibos.js`; plegado en Movimientos; un recibo que ya variaba no se marca como subida).
- **N23** «Añadir» (`views/anadir-v2.js`): móvil, píldora flotante que se aparta con la barra y los avisos; escritorio, cuadrado «+» junto al
  buscador.
- **N20** nombre limpio del comercio en la lista de Movimientos.
- N24 y N16 cerradas sin construir.
- Estado documentado en `PROJECT_STATE.md` y `docs/rediseno/ESTADO.md`.

## 6. Correcciones a mis propias propuestas (importante)

- **N24:** sí existe control de conflictos entre móviles (RPC `p_expected_head_snapshot_id`, `REMOTE_WRITE_CONFLICT`, bandeja durable,
  restauración transaccional). Falso positivo mío.
- **N16:** Hoy ya tiene «Decidir esta semana» (top 3 por euros) y `decisionInboxItems()`.
- **N19:** A16-3 solo ve cuotas de importe exacto. Hizo falta un motor nuevo.
- **N23:** `Hoy.png` trae cinco destinos sin «+»; por eso no va en la barra.
- Quitar el tema clásico se descartó: v2 solo cambia estilos y Hoy.

## 7. Pendientes y próximos pasos

Ninguno depende solo de la IA:

1. **N15** modo consulta (O2-4, sin código): primero una entrevista de 10 minutos a quien consulta.
2. **N18** Ajustes de 59 a ~25 titulares: decisión del 14/12.
3. **N22** Decidir con el crédito: respuestas del banco (seguro opcional en B, finalidad que cambia el TIN de A, comisión por cancelar) y
   captura de impagos.
4. **N17** revisión de adopción: tras el cierre de diciembre y el 14/1.
5. **Backlog conservado:** ficha del comercio (CON-05), «comparar a la renovación» (A16-4), recibos no mensuales; R1 fase C, TRE-22/23,
   CAT-10/12/14/15; acciones de «Buscar y sumar», eventos en bloque; E10; #702 (chocará en `views/navegacion-v2.js`); D-N41, D-N43,
   D-N45 a D-N47; DUO-02 y UND-21; rama `claude/barra-r2-safari` (la borra el hogar).

## 8. Preguntas abiertas y riesgos

- **N19 y N20 solo probadas con datos inventados:** el demo no trae movimientos. Primera medida con los movimientos reales: cuántos recibos y
  comercios reconoce, si alguno se parte en dos, y si «ha subido» da falsos avisos (umbrales 5 % y 1 €, dispersión 10 %).
- **Elementos fijos no ejercitados** con «Añadir» a 390 px: píldora del repaso (z-index 60) y barras de impacto de Plan y del cuadro de mandos.
- **CI inestable por el entorno** (`configure-pages` en #719, `SIGSEGV` de Chromium en #721). Propuesta: comprobación posterior al despliegue
  (en backlog).
- **Disciplina:** dos premisas mías estuvieron mal medidas. Medir antes de proponer, y leer el log completo (el error está antes del bloque
  de contexto).

## 9. Preferencias observadas

Respuestas largas y críticas, con porqué, coste y orden. Valora que se corrijan los propios errores a la vista. Publicación autónoma con
frenos (nunca en rojo, nunca push a `main`, consultar si hay borrado o retirada de pantalla).

## 10. Prompt de arranque

```
Continúas el trabajo en javierbarriusom-a11y/contabilidadcasa, único repo vivo; rama claude/great-edison-1bujky. Publica sin pedir permiso
según CLAUDE.md: validar, actualizar PROJECT_STATE.md y ESTADO.md, push, PR en borrador, squash con CI en verde, «Published availability».
Nunca push a main ni fusiones en rojo; no fuerces push (fusiona la rama remota). El MCP de GitHub está retirado: usa gh api REST. El
usuario es consultor y CEO: respuestas razonadas, detalladas y críticas.

Estado: main en 25f1ae7, todo publicado (availability 460). N16-N24 hechas o cerradas, salvo N15, N17, N18 y N22, que esperan respuesta del
hogar. D-N66 aprobada. Tests 7.184/7.184. Siguiente decisión libre D-N67; PROJECT_STATE 560 es de #702 y 561 de «Lo hemos firmado».

Siguiente paso: lee PROJECT_STATE.md, docs/rediseno/ESTADO.md y docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-29.md. Si el hogar ha respondido
(entrevista N15, 14/12, banco, cierre de diciembre), actúa. Si no, haz el análisis crítico, mide con datos reales antes de proponer y
presenta 10 propuestas nuevas, al menos 3 que cierren o plieguen algo, conservando el backlog. Pide la decisión D-N67.
```
