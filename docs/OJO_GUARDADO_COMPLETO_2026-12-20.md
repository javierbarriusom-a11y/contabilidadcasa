# El ojo guardaba todo al apagarse (20/12/2026)

Rama `claude/ojo-sin-guardado`. Opción 1 aprobada por Codex: arreglo mínimo en `ocultar-cifras.js`. La opción 2 (la causa general) queda
**aplazada** y se documenta aquí. Medido con los datos ficticios de la demo pública y partidas sintéticas; sin datos del hogar.

## Qué pasaba

Encender el ojo (`ocultar-cifras.js`, `alternar()` → `encender()`) solo escribe la preferencia `ocultar-cifras` y una nota del medidor
(`medidor-utilidad`). Apagarlo restauraba los textos tapados y, además, llamaba a `root.render()` para repintar lo que se pintó distinto
mientras estaba activo (el aviso de ventana corta de Hoy sin su importe, `views/hoy-v2.js`; la comparación «sin inciertos» de Plan,
`views/prevision-sin-inciertos.js`). `render()` no es un repintado: es el ciclo completo de «los controles han cambiado».

Cadena (líneas de `app.js` en `main` 2c8c5053):

1. `render()` (app.js:30688) → `readStateFromControls()` (app.js:6361): vuelve a leer todos los controles del formulario y llama a
   `saveBalanceSettings()` y `saveScenarioSettings()` (app.js:6379-6380).
2. `saveScenarioSettings()` (app.js:3644) serializa los ajustes y, si la serialización difiere de la guardada (app.js:3756), escribe
   `scenarioSettings` y llama a `queueRemoteSave()`. Difiere aunque el hogar no haya cambiado nada: la investigación previa señaló
   `scenarioSettings.forecastAssumptions` (reasignado en cada recálculo, app.js:7225, con su marca de tiempo) y valores por defecto que aún no
   estaban guardados. No se ha vuelto a aislar el campo exacto en esta rama.
3. `queueRemoteSave()` (app.js:2607) → `saveLocalSnapshot()` (app.js:2144): reescribe la copia local entera (proyectos, reales, cierres,
   partidas, deudas, presupuestos…) y las cachés del motor (`canonical*`, decisiones); `scheduleCanonicalRefresh("state-change")`
   (app.js:2482) reescribe además el libro canónico; y, **con sesión iniciada**, `ensureRemoteSaveQueue().request()` +
   `stageDurableRemoteSave()` y, a los 4 s, la subida.

Ningún dato de entrada contable cambiaba: las escrituras repetían contenido o solo cambiaban cachés derivadas, marcas de tiempo y
valores por defecto.

### Medido con `main` (spec nueva contra el `ocultar-cifras.js` de `main`)

Ciclo encender → apagar → encender → apagar desde el arranque, a 390 px salvo donde se indica:

| Pantalla | Tema | Escrituras no permitidas | De ellas `canonical*` | Cola remota simulada |
|---|---|---|---|---|
| Plan | por defecto (390 y 1440) y clásico | 36 | 7 | 1 petición y 1 `stageDurableRemoteSave` |
| Agenda (`?v3=1&agenda=1#plan`) | por defecto | 46 | 7 | 1 y 1 |
| Agenda | clásico | 36 | 7 | 1 y 1 |
| Control | clásico | 36 | 7 | 1 y 1 |
| Control | por defecto | 0 | 0 | 0 (pero `saveScenarioSettings` 2 veces) |
| Hoy | por defecto (390 y 1440) y clásico | 0 | 0 | 0 (pero `saveScenarioSettings` 2 veces) |

Todo el guardado ocurre en el primer apagado tras arrancar; el segundo ya no encuentra diferencia. En Hoy y en Control por defecto la
serialización coincide y se queda en la lectura de controles. Con el arreglo, las doce pruebas pasan: cero escrituras fuera de la lista,
cero llamadas a la cola y cero a `saveLocalSnapshot`/`saveScenarioSettings`.

**La subida a la nube sigue siendo una hipótesis por lectura de código.** La prueba finge la sesión y sustituye la cola por espías: demuestra
que `main` llega a pedir un guardado remoto y a prepararlo, no que llegue a Supabase. No se ha probado con una sesión real.

## Qué cambia (opción 1)

- `ocultar-cifras.js`: `apagar()` ya no llama a `render()`. Llama a `repintarSinGuardar()`, que usa
  `scheduleActiveSectionRender(undefined, { force: true })` (app.js:4194). Esa función repinta solo la pantalla activa y no lee controles ni
  guarda. La cabecera no necesita repintado porque `apagar()` restaura antes cada texto y atributo tapado.
- Ruta alternativa: si no existe `scheduleActiveSectionRender`, no se repinta nada globalmente. Se despacha `ocultar-cifras:cambio` con
  `{ activo, repintado }`. `views/hoy-v2.js` lo escucha y, si nadie repintó, vuelve a pintar Hoy con su último modelo, sin recalcular ni
  guardar. Así recupera el importe del aviso de ventana corta. La comparación «sin inciertos» de Plan no escucha el evento: en esa ruta, que hoy
  no se da, recupera sus importes al cambiar de pantalla.
- Prueba: `tests/ocultar-cifras-sin-guardado.spec.cjs`. Cubre Agenda, Hoy, Control y Plan en los dos temas a 390 px, más Hoy y Plan a 1440,
  así como el aviso pintado con las cifras ocultas y la ruta alternativa. Solo se permiten `ocultar-cifras`, `medidor-utilidad` y
  `usage-days` cuando se reescribe idéntica (el panel de uso de WP-03 anota el día en cada pintado de Hoy).

## Por qué se aplaza la opción 2

La causa general no es del ojo. Cualquier llamada a `render()` sin cambios reales escribe de nuevo la copia y la caché y, con sesión, encola una
subida: ocurre en la primera pasada tras arrancar y por la diferencia de serialización de `scenarioSettings`. Arreglarlo exige tocar
`saveScenarioSettings()` (separar lo derivado como `forecastAssumptions` de lo que el hogar decide, o compararlo sin marcas de tiempo) y los
valores por defecto del arranque. Eso afecta al guardado y a la sincronización de toda la app y tiene más riesgo que este arreglo. Pide su
propia PR con pruebas de sincronización. Codex pidió aplazarla. Cuando se retome, esta spec sirve de red: debe seguir en verde.
