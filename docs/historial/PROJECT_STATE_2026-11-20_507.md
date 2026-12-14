# Historial de PROJECT_STATE.md — 20 de noviembre de 2026 (507)

Archivo, no resumen: contenido idéntico al que vivía en `PROJECT_STATE.md` hasta el 14 de diciembre de 2026 (límite de 120 entradas).

---

## Cierre de sesión — 20 de noviembre de 2026 (507): la cuota de la refinanciación, paso 2 de 2

- **El hogar:** «Ya la he abierto y cuadra, haz el paso 2». La migración del paso 1 ya llevó la cuota a sus datos (`scenarioSettings.reunifiedDebt`, en la nube).
- **Publicado de antes:** «Published availability» 379 (workflow_dispatch, 5ff282fb) en verde.
- **Publicado:** #647 fusionado (main a9c845ce) con su CI en verde; «Verify and deploy Pages» **1486** en verde y «Published availability» **380** (workflow_dispatch, a9c845ce) en verde.
- **Paso 2** (este PR): fuera de `app.js` `LEGACY_REUNIFIED_DEBT` (el importe de siempre y la regla por el nombre de la entidad), `migrateReunifiedDebtSetting` y sus dos llamadas (al arrancar y en `refreshFromPersistedState`). Sin el dato del hogar ni el de la demo, no hay cuota ni plan unificado: no se inventa nada.
- **Lo que queda y conviene saber:**
  - restaurar una copia anterior al 19/11 deja la refinanciación sin cuota (la previsión vuelve a lo que diga la partida del plan): se vuelve a poner en Deuda › Contratos › «La cuota de la refinanciación reunificada»;
  - el nombre de esa entidad sigue en el código, sin importe, en las reglas que reconocen conceptos del banco y en el identificador del plan reunificado; no es una cifra del hogar y no se ha tocado.
- **Pruebas:** `tests/refinanciacion-datos.test.cjs` (4: la prueba de la migración se cambia por la de que no vuelvan ni el importe, ni la regla por etiqueta, ni la migración, y de que sin dato no hay cuota); versión de `app.js` (`20261120refi2`) en 28 pruebas.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.801/6.801. Batería completa en local: 465 de 467 a la primera; los 2 que cayeron (WP-37, el esqueleto de una vista que tarda, y SVD-2, el aviso del simulador al cambiar la TAE en Contratos) son de tiempos y pasaron al repetirlos (2/2, y SVD-2 tres veces seguidas 3/3).

