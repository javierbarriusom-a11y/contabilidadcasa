# Archivo verbatim (movido el 16/12/2026 desde PROJECT_STATE.md por el tope de 120 entradas)

## Cierre de sesión — 22 de noviembre de 2026 (523): UND-01, pruebas de arranque en caliente

- **Qué:** `tests/helpers/arranque-en-caliente.cjs` (`arrancarEnCaliente(page)`) deja un estado sintético con la forma del dato real y vuelve a abrir la app con lo guardado y nada en memoria. El estado:
  - dos contratos dados de alta por «varios a la vez», con los de ejemplo ocultos;
  - seis meses de movimientos (nómina, súper y luz) y un apunte a mano.
  La e2e «UND-01 · Arranque en caliente» recorre, a 1280 y a 390 px `@safari`, **9 pantallas v2**: Hoy (cifra, gráfico y la previsión diaria con filas), Movimientos (los 19 movimientos guardados y la bandeja), Plan › Mes, Plan › Previsión, Cierre, Deuda › Plan (plan óptimo y camino, titular sin «sin fecha estimable»), el simulador visual, Registrar › Importar y Deuda › Contratos. En cada una, sin «No he podido recalcular» y sin errores de página.
- **Por qué:** todas las pruebas en navegador arrancaban sin nada guardado, y el gráfico de Hoy estuvo once días perdido. Solo fallaba al volver a abrir la app con datos.
- **Métrica de la ficha:** pantallas v2 con prueba en caliente / total = **9 / 11**. Quedan Clasificar (diálogo sobre Movimientos) y el Repaso semanal (diálogo con puerta de semana), que piden su propio estado.
- **Lo que enseñó al escribirla:** con movimientos sin clasificar, Movimientos v2 abre por la bandeja y no por la lista de días. No es un fallo: la e2e comprueba lo que de verdad sale.
- **Publicado de antes:** #664 (DEC-29, UND-02, UND-23, UND-26) con su CI en verde, Safari incluido. Fusionado comprobada la cabeza 948fce31: main 9856a114. Su despliegue estaba en curso al escribir esto: **lo comprueba la siguiente conversación** (el hogar continúa desde otra cuenta).
- **Validación:** `npm test` **6.874/6.874** y lint en verde (solo cambian pruebas y documentación; ninguna pantalla). La e2e «UND-01 · Arranque en caliente», en local en Chromium: **2/2** (1280 y 390 px). Safari, en el CI.

