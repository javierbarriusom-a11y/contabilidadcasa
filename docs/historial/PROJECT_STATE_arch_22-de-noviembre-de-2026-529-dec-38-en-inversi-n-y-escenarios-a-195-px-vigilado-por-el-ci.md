# Archivo verbatim (movido el 18/12/2026 desde PROJECT_STATE.md por el tope de 120 entradas)

## Cierre de sesión — 22 de noviembre de 2026 (529): DEC-38 en Inversión y Escenarios (a 195 px, vigilado por el CI)

- **Publicado de antes:** #670 (UND-08) con su CI en verde a la primera, Safari incluido: marcado listo y fusionado comprobada la cabeza 0ff6c949, **main d1e72051**. Su despliegue, en curso al escribir esto: lo anota la entrada siguiente.
- **DEC-38 en Inversión y Escenarios** (undécima §6, semana del 7/12): medidas a 195 px (el zoom al 200 % en 390 px), con sus pestañas internas, las nueve pantallas (Inversión: cartera, rebalanceo, fiscal, jubilación y apalancamiento; Escenarios: simular, aplicar, guardados y comparar) **no cortan nada**: no hacía falta CSS. Pasan a la lista que `test:mobile-overflow` mira a 195 px (`REVISADAS_A_195`, de 10 a 19), así que el CI avisará si algo se sale en adelante. Lección de #660: el CI usa una fuente algo más ancha; si alguna corta allí, se arregla en ese PR.
- **Pruebas:** `tests/dec38-paso3-195.test.cjs` comprueba las nueve en la lista.
- **Validación:** `npm test` **6.900/6.900** y `npm run test:mobile-overflow` **380 visitas** (+9) sin nada cortado. Sin cambio de pantalla: no hace falta la batería en navegador.
- **Detrás:** UND-04 (Ajustes por áreas en el móvil, D-N29), hecho en local; se publica cuando se fusione este.
