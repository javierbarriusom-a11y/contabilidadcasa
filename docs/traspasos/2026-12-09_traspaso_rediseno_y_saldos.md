# Traspaso · contabilidadcasa (9/12/2026, actualizado a las 14:55 UTC)

## 1. Objetivo y contexto
Se trabaja en el repositorio vivo `javierbarriusom-a11y/contabilidadcasa`, la app de finanzas del hogar publicada en GitHub Pages. La sesión empezó por retomar el estado tras una interrupción y siguió con arreglos y propuestas. El hogar enseña la app el **sábado 12/12/2026**, bajo la congelación D-N74 (regla E1: no se construye nada nuevo sin su «sí»). El usuario es consultor de estrategia y CEO.
**Hay otra conversación trabajando a la vez en el mismo repositorio** (ver §8): fusionó #778 y #781 mientras esta cerraba #776-#780.

## 2. Decisiones tomadas (por el usuario)
- «Sí, rescata el #770 así»: traer la rama ajena a la nuestra, sin empujar a la suya. Las diez propuestas de hoy se posponen («cerramos todo lo demás»).
- Rediseño: alcance «evolucionar el actual» y formato «documento + maqueta HTML».
- **D-N89 (1): «sí al veredicto con condición»**. Solo dice «vais bien» con confianza alta en «¿Me fío?»; si no, «aún no lo sabemos».
- «Ok» a enlazar cada respuesta de «¿Te sirve?» con su capacidad de `capacidades.json` e incluirlo en el backlog (N117).
- «Arregla también "Ver saldos" del traspaso»: hecho en #780.
- Fusionar cada PR cuando el CI esté verde (el ciclo de `CLAUDE.md`).

## 3. Datos y cifras clave
- **`main` = `a9b1b64`** (#781). Detrás, en orden: `f3b606c` (#780, «Ver saldos»), `d1d8459` (#778), `1b33db8` (#779, el traspaso anterior), `f5c6fee` (#777, N117), `07c3805` (#776, «Actualizar saldos»), `f5a0405` (#775), `0a83b50` (#774) y `89092fd` (#773, rescate de #770).
- `npm test` en `main` (`a9b1b64`): **7.366/7.366**, comprobado esta tarde. El `verify` completo de #780 fue 7.357/7.357 y el CI de cada PR de esta sesión, 11 de 11 en verde.
- **Despliegues:** `0a83b50`, `f5a0405` (al segundo intento), `07c3805`, `f5c6fee`, `d1d8459` y `f3b606c` verdes. «Published availability» lanzada a mano en verde sobre `0a83b50` (run `48281663769`) y sobre `f3b606c` (run `48318122593`, `head_sha` `f3b606c`).
- **`a9b1b64` (#781) sin verificar todavía:** el intento 1 falló en `axe en Chromium (2/2)` por **infraestructura** («Installation process exited with code: 100», antes de correr pruebas); el intento 2, ya relanzado, estaba en curso a las 14:55 con todos los demás trabajos en verde. «Published availability» **sin lanzar** sobre `a9b1b64`.
- N97, N99, N105 y N106 están en `main`. N99, N105 y N106 van tras `?v3=1`; N97 va sin bandera.

## 4. Supuestos y restricciones
- Regla E1 (D-N74) y D-N88 (b): diez funcionalidades **una vez por semana**; la siguiente tanda, desde el **lunes 14/12**.
- Nunca push directo a `main`; nunca fusionar en rojo; nunca hacia `finanzas-casa-def`.
- `app.js` en su techo de líneas (ARQ-4); tocarlo exige regenerar la huella CAT-17.
- Desde este contenedor no se pudo arrancar un servidor local (lo denegó el clasificador, no se rodeó) ni leer `version.json` del sitio publicado.

## 5. Entregables producidos (por esta conversación)
- `docs/PROPUESTA_REDISENO_2026-12-09.md` (R6-R12) y `docs/rediseno/propuesta/hoy-veredicto.html` (maqueta con cifras de EJEMPLO, **no vista pintada**).
- #776: «Actualizar saldos» → Registrar › Saldos (`datos-ui.js`, `antes-de-decidir-ui.js`) con foco en el primer campo editable, prueba e2e que falla con el código antiguo y `tests/saldos-destino-registrar.test.cjs`.
- #780: «Ver saldos» de «Revisar saldo antes de traspasar» → Registrar › Saldos (una línea de `app.js`, `app.js?v=20261209saldosb`, huella CAT-17). **No visto en navegador** (exige forzar un traspaso con revisión).
- N117 en «Después de enseñarla» de `docs/APP_CERRADA_D-N74.md`. #770 cerrado como sustituido por #773.
- **De la otra conversación** (solo conocido por sus mensajes de commit y su entrada en `ESTADO_VIVO.md`, no revisado a fondo): #778 (campos de formulario del tema v2: 16 px en móvil y borde 3:1) y #781 (vocabulario de F2/F3 y Hoy en el móvil, un solo botón verde; auditoría Impeccable).

## 6. Propuestas de Claude pendientes de validar
- **R6-R12** del rediseño. Idea central: Hoy con veredicto en una frase y una sola acción primaria; R6 solo si el veredicto es honesto con la fiabilidad. Todo tras `?v3=1`, no antes del 22/12. **Ojo:** #781 ya toca Hoy en el móvil; hay que releer la propuesta contra ese cambio antes de construir.
- N117 (aprobada en principio, sin construir): sus tres límites son la respuesta por dispositivo, la copia ARQ-6 sin comprobar y que un «no» nunca retire nada solo.

## 7. Pendientes y próximos pasos
1. Comprobar el despliegue de `a9b1b64` (intento 2) y, si está en verde, lanzar «Published availability» sobre él.
2. D-N89 (2) mayúsculas en antetítulos y (3) cuándo construir: **sin respuesta**. Siguiente decisión libre: **D-N90**; siguiente propuesta: **N118**.
3. Fase 0 del rediseño: capturas reales de Hoy y Previsión a 390 y 1440 px y `PRODUCT.md` (entrevista con el hogar).
4. Calendario: 10-11/12 corrección de datos; **12/12 se enseña**; 13/12 estreno de `?v3=1`; 14/12 decisión N18 (Ajustes de 59 a ~25) y tanda semanal; 22/12 declarar cerrada; 23/12 N65-N74; 10/1 y 14/1 reserva y revisión de adopción.
5. Tras enseñarla: N107 (copia cifrada) y N109 («Preparar diagnóstico»), aprobadas en D-N88.

## 8. Preguntas abiertas y riesgos
- **Dos conversaciones sobre el mismo repo.** Ambas editan `PROJECT_STATE.md` y `docs/ESTADO_VIVO.md`: hoy hubo conflictos y las entradas del 9/12 llevan números (7), (8) y (9) de orígenes distintos. Conviene decidir cuál manda y mirar siempre `git log origin/main` antes de empezar. Quien arranque debe comprobar también si la otra sigue abierta.
- Un veredicto tranquilizador sobre una previsión que el diagnóstico del 8/12 llama optimista por construcción sería peor que una cifra suelta.
- La respuesta de «¿Te sirve?» vive en `localStorage` de cada dispositivo; si entra en la copia (ARQ-6), no está comprobado.
- `/impeccable doctor` señala tres problemas de configuración (sidecar desactualizado, ruta muerta en `DESIGN.md`, sin hook). No se ejecutó nada.
- Riesgo estructural: unas 90 propuestas en una semana frente a un único informe de uso de un día.

## 9. Preferencias de trabajo observadas
Español. Respuestas razonadas y detalladas, que cuestionen en vez de dar la razón. Prefiere el ciclo completo sin preguntar (validar, PR, CI, fusión) y que se avise honestamente de lo no verificado. Suele decir «fusiona X cuando esté verde» y «verifica el despliegue de X y lanza Published availability».

## 10. Prompt de arranque
> Continúas el trabajo en `javierbarriusom-a11y/contabilidadcasa` (único repo vivo). Antes de nada, `git fetch` y mira `git log origin/main`: hay otra conversación fusionando en paralelo. Lee `docs/ESTADO_VIVO.md` y las entradas del 9/12 de `PROJECT_STATE.md`. A las 14:55 UTC `main` estaba en `a9b1b64` (#781); `npm test` 7.366/7.366. Hoy se rescató #770, se propuso un rediseño («De la cifra al veredicto», R6-R12) y se arreglaron «Actualizar saldos» y «Ver saldos». El hogar enseña la app el **12/12** y rige la congelación D-N74: no se construye nada nuevo sin su «sí». Pendiente de respuesta D-N89 (2) y (3). Primero comprueba el despliegue de `a9b1b64` (el intento 1 falló por infraestructura; el 2 estaba en curso) y lanza «Published availability» si está en verde. No generes las diez propuestas hasta el **lunes 14/12** (D-N88 b). Sé crítico y razonado; no des la razón sin más.
