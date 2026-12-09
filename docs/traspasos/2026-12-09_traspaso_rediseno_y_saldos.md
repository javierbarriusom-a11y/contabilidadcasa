# Traspaso · contabilidadcasa (9/12/2026)

## 1. Objetivo y contexto
Se trabaja en el repositorio vivo `javierbarriusom-a11y/contabilidadcasa`, la app de finanzas del hogar publicada en GitHub Pages. La sesión empezó por retomar el estado tras una interrupción y siguió con arreglos y propuestas. El hogar enseña la app el **sábado 12/12/2026**, bajo la congelación D-N74 (regla E1: no se construye nada nuevo sin su «sí»). El usuario es consultor de estrategia y CEO.

## 2. Decisiones tomadas (por el usuario)
- «Sí, rescata el #770 así»: traer la rama ajena a la nuestra, sin empujar a la suya. Las diez propuestas de hoy se posponen («cerramos todo lo demás»).
- Rediseño: alcance «evolucionar el actual» y formato «documento + maqueta HTML».
- **D-N89 (1): «sí al veredicto con condición»**. Solo dice «vais bien» con confianza alta en «¿Me fío?»; si no, «aún no lo sabemos».
- «Ok» a enlazar cada respuesta de «¿Te sirve?» con su capacidad de `capacidades.json` e incluirlo en el backlog (N117).
- Fusionar #774, #775, #776 y #777 cuando el CI esté verde (el ciclo de `CLAUDE.md`).

## 3. Datos y cifras clave
- `main` = **`f5c6fee`** (#777). Antes: `07c3805` (#776), `f5a0405` (#775), `0a83b50` (#774) y `89092fd` (#773, rescate de #770).
- `npm run verify`: **7.356/7.356** (7.354 antes de #776). CI de cada PR: 11 de 11 en verde.
- Despliegues: `0a83b50` verde y «Published availability» lanzada a mano en verde. `f5a0405` falló al primer intento (e2e 3/3, «DUO-D … saldar una deuda a 390 px», tiempo agotado) y salió verde al segundo. `07c3805` salió verde. **El de `f5c6fee` no estaba comprobado al escribir esto.**
- N97, N99, N105 y N106 están ya en `main`. N99, N105 y N106 van tras `?v3=1`; N97 va sin bandera.

## 4. Supuestos y restricciones
- Regla E1 (D-N74) y D-N88 (b): diez funcionalidades **una vez por semana**; la siguiente tanda, desde el **lunes 14/12**.
- Nunca push directo a `main`; nunca fusionar en rojo; nunca hacia `finanzas-casa-def`.
- `app.js` está en su techo de líneas (ARQ-4); tocarlo exige regenerar la huella CAT-17.
- En la sesión no se pudo arrancar un servidor local (el clasificador lo denegó) y no se rodeó; `version.json` del sitio tampoco se pudo leer.

## 5. Entregables producidos
- `docs/PROPUESTA_REDISENO_2026-12-09.md` (R6-R12) y `docs/rediseno/propuesta/hoy-veredicto.html` (maqueta con cifras de EJEMPLO, **no vista pintada**).
- Arreglo #776: «Actualizar saldos» → `#update-hub` (Registrar › Saldos) en `datos-ui.js` y `antes-de-decidir-ui.js`, con foco en el primer campo editable, prueba e2e que falla con el código antiguo y `tests/saldos-destino-registrar.test.cjs`.
- N117 en «Después de enseñarla» de `docs/APP_CERRADA_D-N74.md`. `ESTADO_VIVO.md` y `PROJECT_STATE.md` al día (entradas 9/12 (1) a (6)).
- #770 cerrado como sustituido por #773.

## 6. Propuestas de Claude pendientes de validar
- **R6-R12** del rediseño. Idea central: Hoy con veredicto en una frase y una sola acción primaria. R6 solo se construye si el veredicto es honesto con la fiabilidad. Todo tras `?v3=1`, y no antes del 22/12.
- «Ver saldos» de la acción de traspaso (`app.js`, `target: "visual-detail"`) lleva al mismo Cuadro de mandos obsoleto. Se ofreció; **no está aprobado**.
- Enlazar la respuesta de «¿Te sirve?» a su capacidad: aprobado en principio (N117); sin construir.

## 7. Pendientes y próximos pasos
1. Comprobar el despliegue de `f5c6fee` y lanzar «Published availability» si se quiere confirmar la versión servida.
2. D-N89 (2) mayúsculas en antetítulos y (3) cuándo construir: **sin respuesta**. El siguiente número de decisión libre es **D-N90** y el de propuesta, **N118**.
3. Fase 0 del rediseño: capturas reales de Hoy y Previsión a 390 y 1440 px, y `PRODUCT.md` (entrevista con el hogar).
4. Calendario: 10-11/12 corrección de datos; **12/12 se enseña**; 13/12 estreno de `?v3=1`; 14/12 decisión N18 (Ajustes de 59 a ~25) y tanda semanal; 22/12 declarar cerrada; 23/12 N65-N74; 10/1 y 14/1 reserva y revisión de adopción.
5. Tras enseñarla: N107 (copia cifrada) y N109 («Preparar diagnóstico»), aprobadas en D-N88.

## 8. Preguntas abiertas y riesgos
- Un veredicto tranquilizador sobre una previsión que el diagnóstico del 8/12 llama optimista por construcción sería peor que una cifra suelta.
- La respuesta de «¿Te sirve?» vive en `localStorage` de cada dispositivo y no se funde entre móviles. Si ese almacén entra en la copia (ARQ-6), **no está comprobado**.
- `/impeccable doctor` señala tres problemas de configuración (sidecar desactualizado, una ruta muerta en `DESIGN.md`, sin hook). No se ejecutó nada.
- Riesgo estructural: unas 90 propuestas en una semana frente a un único informe de uso de un día.

## 9. Preferencias de trabajo observadas
Español. Respuestas razonadas y detalladas, que cuestionen en vez de dar la razón. Prefiere el ciclo completo sin preguntar (validar, PR, CI, fusión) y que se avise honestamente de lo no verificado. Suele decir «fusiona X cuando esté verde».

## 10. Prompt de arranque
> Continúas el trabajo en `javierbarriusom-a11y/contabilidadcasa` (único repo vivo). Lee primero `docs/ESTADO_VIVO.md` y las entradas del 9/12 de `PROJECT_STATE.md`. `main` está en `f5c6fee`; `npm run verify` 7.356/7.356. Hoy se rescató #770, se propuso un rediseño («De la cifra al veredicto», R6-R12) y se arregló «Actualizar saldos». El hogar enseña la app el **12/12** y rige la congelación D-N74: no se construye nada nuevo sin su «sí». Pendiente de respuesta D-N89 (2) y (3). Primero comprueba que el despliegue de `f5c6fee` está en verde. Después no generes las diez propuestas hasta el **lunes 14/12** (D-N88 b). Sé crítico y razonado; no des la razón sin más. Siguiente paso concreto: comprobar el despliegue y preguntar al hogar cómo quiere cerrar los datos del 10-11/12.
