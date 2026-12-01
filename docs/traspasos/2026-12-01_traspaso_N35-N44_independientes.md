# Traspaso · N35-N44, lo independiente del hogar (1/12/2026)

## 1. Objetivo y contexto
Continuación del trabajo en `javierbarriusom-a11y/contabilidadcasa` (único repo vivo; rama `claude/peaceful-mendel-nd4wgj`). El usuario es consultor de estrategia y CEO: respuestas razonadas, detalladas y críticas, sin darle la razón sin más. En cada conversación nueva: análisis crítico, medir antes de proponer, 10 propuestas nuevas (al menos 3 que cierren o plieguen algo, D-N62 c), conservar el backlog y pedir la decisión siguiente. Se publica sin pedir permiso (validar, actualizar `PROJECT_STATE.md` y `ESTADO_VIVO.md`, PR en borrador, squash con CI en verde, «Published availability»). Nunca push a `main`, nunca fusionar en rojo, nunca forzar push. Solo `gh api` REST.

## 2. Decisiones tomadas
- **D-N67** aprobada («aprobado N25-N34»); «ok» a N32 y a tocar `CLAUDE.md` por esa vía.
- Último mensaje del usuario antes de este traspaso: «empieza con lo que tenga más sentido y prioriza todo lo que no dependa de mí». Se interpretó como luz verde para construir lo independiente de N35-N44.
- **D-N68 (a-g)**: ninguna respondida.

## 3. Datos y cifras clave
- `main` en `046ec8fc7cb5a6372565f99390e4c85a95d6792f` (#733, este traspaso). Antes: `f757135` (#732), `25c02cc` (#731) y `d3a279b` (#730). Deploy y «Published availability» en verde con ese `head_sha`.
- `npm run verify` completo en verde, **7.253/7.253** (eran 7.226). Superficie sin cambio: 190 titulares, Ajustes 59. Capacidades 114 → 115.
- Alturas a 390 px con la demo, sin movimientos (un suelo, no cifras del hogar): Hoy 2.657 px · Plan 2.606 · Cierre 2.793 · Deuda › Préstamo 2.620 · Análisis 3.367 · Ajustes 4.754 · **Plan › Partidas 5.312 (14.798 caracteres, 5,4 veces Cierre)** · **Inversión › Cartera 8.747**.
- Letra por debajo de 12 px: 7 % en Hoy, 15,6 % en Partidas (el recuento de hojas CSS, 82 declaraciones, exageraba).
- #702 abierto desde el 28/11, a 29 commits de `main`, sin comentarios; reserva el 560 de `PROJECT_STATE`. El 561 es de «Lo hemos firmado».
- CI de PR: 18-23 min (mediana 22). 5 de los 30 últimos PR eran solo documentación.

## 4. Supuestos y restricciones
- D-N53: sin superficie nueva hasta el 14/1.
- Siguiente decisión libre: **D-N69**. Entradas de `PROJECT_STATE` sin número, por día.
- `npm ci` primero; `npm run verify` completo; tras un squash, `git fetch origin main && git merge -s ours origin/main`.
- Cambios que borren datos, retiren una pantalla o cambien una cifra visible se consultan. Tocar `CLAUDE.md` o la skill pide visto bueno (N41). Hay plantilla de PR (`Resumen`, `Test plan`, `Checklist`).

## 5. Entregables producidos
- `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30_N35-N44.md`: la vigente, con el backlog en §3.
- **Hechas y publicadas (#732):**
  - **N37**: el informe de N26 lleva fallos (solo fichero), `clasico`, alturas de Partidas/Cartera/Ajustes y «Compartir…»; corrige `copiaDias`.
  - **N35**: iconos PNG (`tools/build-icons.mjs`; apple-touch opaco, 192, 512, maskable).
  - **N44**: «Buscar o abrir» responde a un concepto (solo movimientos).
  - **N36**: al elegir una copia dice cuántos movimientos lleva, hasta qué día y cuántos se perderían.
  - **N38, solo el trinquete**: `docs/gobierno/alturas.json` y e2e.
- Pruebas nuevas: `n35`, `n36`, `n37`, `n38`, `n44` y los e2e de N44 y N38.
- `docs/traspasos/2026-12-01_traspaso_N35-N44_independientes.md` (#733): este documento.
- Corrección de CI: 6 e2e con reloj fijo (DUO-D1 en qa1 y axe, WP-14/27, D-N57), sin tocar aserciones.

## 6. Propuestas de Claude pendientes de validar
- **En cola, esperando al hogar:** N43 (#702: rehacer o cerrar, y 4 módulos sin uso, 331 líneas), N41 (`BACKLOG_VIVO.md`, toca `CLAUDE.md`), el pliegue de Partidas (N38 paso 2), N39 (suelo de letra), N40 (medir y retirar el tema clásico el 14/1) y N42 (CI por tipo de cambio; mi voto es descartarla).
- **Recomendación:** no construir más hasta que llegue el informe de N26.
- **Pendientes de N25-N34:** N25, N29, N30, N31, N33. Más el backlog de §3 de la propuesta (N15, N17, N18, N22, P4 b, R1 fase C, TRE-22/23, R4, CAT-10/12/14/15, E10, el crédito…).

## 7. Pendientes y próximos pasos
1. Si el usuario pega el informe de N26 (ahora trae fallos, tema y alturas) o responde D-N68, actuar sobre eso.
2. Si no, nuevo análisis crítico, 10 propuestas (N45-N54), conservar el backlog y pedir D-N69.
3. Solo con respuesta: N43, N41 y el pliegue de Partidas.

## 8. Preguntas abiertas y riesgos
- **D-N68 sin responder.** La clave es **(b)**: pegar el informe de cada iPhone (responde también si la app está instalada y si hay nube). **(c)** qué icono ve cada iPhone, y no reinstalar sin copia (en iOS la app instalada tiene, hasta donde sé, almacenamiento propio). **(d)** ¿alguien usa `?tema=clasico`? **(e)** tocar `CLAUDE.md` por N41. **(f)** #702. **(g)** plegar Partidas tras el informe.
- **Riesgo de CI:** los datos de ejemplo solo llegan a diciembre de 2026; otras pruebas con fecha real pueden fallar según el día.
- El icono no está visto en un iPhone. Las alturas son un suelo.
- El sistema indicaba la rama `vibrant-curie-59fr7z`; se trabajó en `peaceful-mendel-nd4wgj` por indicación del usuario.

## 9. Preferencias de trabajo observadas
Respuestas detalladas y críticas, con la medida y su límite. Corregir los errores propios abiertamente (el `grep` falló dos veces: lanzador y vista previa de la copia). Priorizar lo que no depende de él. Preguntó «¿cómo vamos?» durante una espera: conviene dar el estado en pocas líneas.

## 10. Prompt de arranque
> Continúas el trabajo en `javierbarriusom-a11y/contabilidadcasa`, único repo vivo, rama `claude/peaceful-mendel-nd4wgj`. Lee primero `docs/ESTADO_VIVO.md`. Soy consultor y CEO: respuestas razonadas, detalladas y críticas, sin darme la razón sin más. Publicas sin pedir permiso (validar con `npm run verify`, actualizar `PROJECT_STATE.md` y `ESTADO_VIVO.md`, PR en borrador, squash con CI en verde, «Published availability» con el `head_sha` nuevo). Nunca push a `main`, nunca fusionar en rojo, nunca forzar push. Usa `gh api` REST. Tras un squash: `git fetch origin main && git merge -s ours origin/main`.
>
> Estado: `main` en `046ec8f` (#733). Hechas de N35-N44: N37, N35, N44, N36 y el trinquete de N38. En cola esperándome: N43 (#702), N41, el pliegue de Partidas, N39, N40 y N42. Siguiente decisión libre: D-N69. `PROJECT_STATE` 560 es de #702 y 561 de «Lo hemos firmado».
>
> Primer paso: si he pegado el informe de N26 o contestado D-N68 (en especial (b), (e), (f) y (g)), actúa. Si no, haz el análisis crítico, mide antes de proponer (con datos reales si existen), presenta 10 propuestas nuevas (N45-N54, al menos 3 que cierren o plieguen algo), conserva el backlog (§3 de `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30_N35-N44.md`) y pídeme D-N69. Ojo: algunas pruebas e2e usan la fecha real; si fallan en `main` limpio, es la fecha, no tu cambio.
