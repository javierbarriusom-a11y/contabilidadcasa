# Comprobación de «Peor mes» en Decidir

Corrección funcional solicitada por el propietario para el comparador de Simular, independiente del piloto visual #840.

1. Abrir la demo con fecha de referencia del 16 de diciembre de 2026.
2. En Decidir → Simular, elegir Imprevisto, introducir 1.200 € en el mes inicial y añadirlo a la simulación.
3. Comparar «Peor mes» con los mínimos de liquidez de ambas series mensuales. Evitar cualquier aplicación de la simulación al plan.

| Lectura | Plan | Simulado | Diferencia |
|---|---:|---:|---:|
| Antes de corregir | — | — | +0 € |
| Mínimo real de la serie | dic 26 · 13.020 € | dic 26 · 11.820 € | −1.200 € |

El contrato del motor identifica el mes mediante `monthKey`. La función canónica `worstMonthOf` devuelve `{ key, value, row }`. La prueba debe usar este contrato real, cubrir pérdidas y empates, y mantener sin datos los resultados inválidos.
