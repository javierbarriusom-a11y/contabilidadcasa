# Traspaso · contabilidadcasa (9/12/2026, versión final de esta conversación)

## 1. Objetivo y contexto
Se trabaja en el repositorio vivo `javierbarriusom-a11y/contabilidadcasa`, la app de finanzas del hogar publicada en GitHub Pages. El hogar enseña la app el **sábado 12/12/2026**, bajo la congelación D-N74 (regla E1: no se construye nada nuevo sin su «sí»). El usuario es consultor de estrategia y CEO. **Otra conversación trabaja a la vez en el mismo repositorio** y ha fusionado #778, #781 y #783.

## 2. Decisiones tomadas (por el usuario)
- «Sí, rescata el #770 así»: traer la rama ajena a la nuestra, sin empujar a la suya. Las diez propuestas de hoy se posponen («cerramos todo lo demás»).
- Rediseño: «evolucionar el actual», en formato documento + maqueta HTML.
- **D-N89 (1): «sí al veredicto con condición»**: solo dice «vais bien» con confianza alta en «¿Me fío?»; si no, «aún no lo sabemos».
- «Ok» a enlazar cada respuesta de «¿Te sirve?» con su capacidad de `capacidades.json` e incluirlo en el backlog (N117).
- «Arregla también "Ver saldos" del traspaso» (hecho en #780).
- Fusionar cada PR cuando el CI esté verde, y lanzar «Published availability» tras el despliegue.

## 3. Datos y cifras clave
- **`main` = `e700510`** (#783). Detrás: `262aeaa` (#782), `a9b1b64` (#781), `f3b606c` (#780), `d1d8459` (#778), `1b33db8` (#779), `f5c6fee` (#777), `07c3805` (#776), `f5a0405` (#775), `0a83b50` (#774), `89092fd` (#773).
- `npm test` en `e700510`: **7.366/7.366** (comprobado al cerrar). El `verify` completo de #780 fue 7.357/7.357; el CI de cada PR de esta conversación, 11 de 11 en verde.
- **Despliegues en verde:** `0a83b50`, `f5a0405` (al 2.º intento), `07c3805`, `f5c6fee`, `d1d8459`, `f3b606c`, `a9b1b64` (el intento 1 cayó en `axe 2/2` por infraestructura, «Installation process exited with code: 100»; el 2 salió verde), `262aeaa` y `e700510` (a la primera).
- **«Published availability» lanzada a mano en verde** sobre `0a83b50` (run `48281663769`), `f3b606c` (`48318122593`) y `262aeaa` (`48341541099`). **Sin lanzar sobre `e700510`.**
- N97, N99, N105 y N106 están en `main`. N99, N105 y N106 van tras `?v3=1`; N97 va sin bandera.

## 4. Supuestos y restricciones
- D-N88 (b): diez funcionalidades **una vez por semana**; la siguiente tanda, desde el **lunes 14/12**.
- Nunca push directo a `main`; nunca fusionar en rojo; nunca hacia `finanzas-casa-def`.
- `app.js` está en su techo de líneas (ARQ-4, 32.155); tocarlo exige regenerar la huella CAT-17.
- Desde este contenedor no se pudo arrancar un servidor local (lo denegó el clasificador, no se rodeó) ni leer `version.json` del sitio publicado.

## 5. Entregables producidos
- `docs/PROPUESTA_REDISENO_2026-12-09.md` (R6-R12) y `docs/rediseno/propuesta/hoy-veredicto.html` (cifras de EJEMPLO, **no vista pintada**).
- #776: «Actualizar saldos» → Registrar › Saldos, con foco en el primer campo editable, y `tests/saldos-destino-registrar.test.cjs`.
- #780: «Ver saldos» de «Revisar saldo antes de traspasar» → Registrar › Saldos (**no visto en navegador**: exige forzar un traspaso con revisión).
- N117 en «Después de enseñarla» de `docs/APP_CERRADA_D-N74.md`; #770 cerrado como sustituido por #773.
- Este traspaso (`docs/traspasos/2026-12-09_traspaso_rediseno_y_saldos.md`) es el vigente.
- **De la otra conversación** (conocido solo por sus commits y sus entradas en `ESTADO_VIVO.md`, sin revisar): #778 (campos de formulario del tema v2: 16 px en móvil, borde 3:1), #781 (vocabulario de F2/F3 y Hoy en el móvil, un solo botón verde) y #783 (colchón de emergencia y margen de liquidez: dos medidas, dos nombres, sin cambiar cálculos). Esta última deja abierto que Previsión compara el margen con el objetivo de meses de colchón de Ajustes.

## 6. Propuestas de Claude pendientes de validar
- **R6-R12** del rediseño: Hoy con veredicto en una frase y una sola acción primaria, tras `?v3=1`, no antes del 22/12. Hay que releerla contra #781 y #783, que ya tocan Hoy y el vocabulario de las medidas.
- N117: aprobada en principio, sin construir. Sus límites: respuesta por dispositivo, copia ARQ-6 sin comprobar y que un «no» nunca retire nada solo.
- Una regla para que solo una conversación escriba `PROJECT_STATE.md` y `ESTADO_VIVO.md` (sin respuesta).

## 7. Pendientes y próximos pasos
1. Lanzar «Published availability» sobre `e700510` si se quiere confirmar la versión servida.
2. **D-N89 (2)** mayúsculas en antetítulos y **(3)** cuándo construir: sin respuesta. Siguiente decisión libre: **D-N90**; siguiente propuesta: **N118**.
3. Fase 0 del rediseño: capturas reales de Hoy y Previsión a 390 y 1440 px y `PRODUCT.md` (entrevista con el hogar).
4. Calendario: 10-11/12 corrección de datos; **12/12 se enseña**; 13/12 estreno de `?v3=1`; 14/12 decisión N18 (Ajustes de 59 a ~25) y tanda semanal; 22/12 declarar cerrada; 23/12 N65-N74; 10/1 y 14/1 reserva y revisión de adopción.
5. Tras enseñarla: N107 (copia cifrada) y N109 («Preparar diagnóstico»), aprobadas en D-N88.

## 8. Preguntas abiertas y riesgos
- **Dos conversaciones sobre el mismo repo:** ambas editan `PROJECT_STATE.md` y `ESTADO_VIVO.md`; hubo conflictos y las entradas del 9/12 llevan números (7) a (10) de orígenes distintos. `main` avanzó tres veces mientras esta conversación cerraba sus PR; mirar siempre `git log origin/main` antes de empezar y de fusionar.
- Un veredicto tranquilizador sobre una previsión «optimista por construcción» (diagnóstico del 8/12) sería peor que una cifra suelta.
- La respuesta de «¿Te sirve?» vive en `localStorage` de cada dispositivo; si entra en la copia (ARQ-6), no está comprobado.
- `/impeccable doctor` señala tres problemas de configuración (sidecar desactualizado, ruta muerta en `DESIGN.md`, sin hook); no se ejecutó nada.
- Unas 90 propuestas en una semana frente a un único informe de uso de un día.

## 9. Preferencias de trabajo observadas
Español. Respuestas razonadas, detalladas y críticas, sin darle la razón por defecto. Prefiere el ciclo completo (validar, PR, CI, fusión) con avisos honestos de lo no verificado, y suele pedir «fusiona X cuando esté verde» y «verifica el despliegue de X y lanza Published availability».

## 10. Prompt de arranque
> Continúas el trabajo en `javierbarriusom-a11y/contabilidadcasa` (único repo vivo). Antes de nada, `git fetch` y `git log origin/main`: hay otra conversación fusionando en paralelo. Lee `docs/ESTADO_VIVO.md` y las entradas del 9/12 de `PROJECT_STATE.md`. `main` estaba en `e700510` (#783), con despliegue en verde y `npm test` 7.366/7.366. Hoy se rescató #770, se propuso un rediseño («De la cifra al veredicto», R6-R12) y se arreglaron «Actualizar saldos» y «Ver saldos». El hogar enseña la app el **12/12** y rige la congelación D-N74: no se construye nada nuevo sin su «sí». Pendiente de respuesta: D-N89 (2) y (3). No generes las diez propuestas hasta el **lunes 14/12** (D-N88 b). Sé crítico y razonado. Siguiente paso concreto: lanzar «Published availability» sobre el último `main` y preguntar al hogar cómo quiere cerrar los datos del 10-11/12, recordando D-N89 (2) y (3).
