# Marea · primera vista navegable de Hoy (1/1/2027)

Implementación de prueba **dentro de la app**, tras el interruptor opcional `?variante=marea`. Sin él no cambia nada. No está fusionada ni
publicada en Pages. Si `marea/escena.css` o `marea/escena.js` no cargan, queda el piloto anterior.

## Cómo abrirla desde un perfil limpio (datos ficticios públicos)

1. `npm ci && npm run build:site && python3 tools/serve-dist.py 4330 dist`
2. Abrir `http://127.0.0.1:4330/index.html?variante=marea#home`.
3. Mover la fecha (ratón, dedo, deslizador o flechas) · «Ver este día» · volver · «Parar el agua» · ojo de ocultar cifras · «Sí, coinciden» y «Deshacer» · los seis accesos · «Más» (escritorio).

Recorrido automático: `node tools/probar-marea-escena.cjs` y `node tools/probar-marea-escena.cjs --webkit` (390 y 1440 px).
Las cifras de las capturas son del 28/12/2026, la fecha de las maquetas.

## Correspondencia

| Maqueta | En la app |
| --- | --- |
| Casa, faro, mar, bruma, suelo y fechas | `marea/escena.js`. Los días salen de `canonicalDailyEngineRuns`; no se calcula nada nuevo |
| Disponible, día más justo y su saldo | `marginUntilIncome`, la misma cifra que la tarjeta de Hoy |
| Título según el riesgo | Negativo: día e importe que falta. Menos de 700 €: «Llegáis justos». Resto: «con margen» |
| ¿Coinciden con el banco? | «Sí» guarda los saldos con fecha de hoy y se puede deshacer, también el modo. «No» abre Actualizar datos |
| Mover la fecha, parar el agua | Igual; la pausa se recuerda en el dispositivo. Respeta el movimiento reducido |
| Cuatro indicadores | Salud compuesta, gasto previsto, reserva y capacidad (ingreso menos gasto del plan). Abren Patrimonio y deuda, Mes, Caja y Plan de ahorro. La curva de capacidad son los próximos doce meses reales; en la maqueta era un adorno |
| Seis accesos | Pulsan los botones que ya existían |
| Barra estrecha | Los mismos destinos; «Más» abre el menú completo de siempre |
| Ocultar cifras | Sin importes, también para el lector de pantalla, y con el agua plana |

## Inventario: nada se retira

La escena sustituye a la vista cuatro cosas de Hoy: la cabecera, el botón de Control, la cifra principal y el dibujo del piloto. Su información y sus
acciones están en la escena o en «Más». Pestañas, gráfico, decisiones, mes, deuda, alertas y detalle siguen debajo.

## Diferencias con la maqueta

1. **Salud financiera: 52, no 72.** La maqueta llevaba un número de ejemplo. La app da 52,2 con los datos ficticios y avisa de que es parcial (faltan 2 de 5
   factores). Lleva barra, sin el anillo que la repetía.
2. Móvil: se conserva la cabecera con el ojo y el menú; la maqueta solo llevaba Buscar.
3. Móvil: la confirmación de saldos y el control de fecha están en la escena; la maqueta no los mostraba ahí.
4. Escritorio: franja superior con el estado de sincronización, que la maqueta no tenía.
5. «Ver este día» y «Más» son añadidos, para no perder el desglose ni los accesos.
6. El aviso numérico de Movimientos no está en la barra, y se conservan los iconos y nombres actuales.
7. Con las cifras ocultas el agua es plana. **Pendiente de la opinión de Codex.**

## Decisión del propietario

La regla del rediseño de octubre (`HANDOFF.md`, 16 y 96) retiró la puntuación de salud de Hoy; la maqueta aprobada la pone como primer indicador. Se
implementa solo en Marea y la Hoy normal sigue sin ella, con su prueba intacta. Falta que el propietario confirme cuál prevalece.

Imágenes en `capturas/`: maqueta junto a app en escritorio y móvil, y los estados mínimo, oculto, confirmado, urgente y sin datos.
