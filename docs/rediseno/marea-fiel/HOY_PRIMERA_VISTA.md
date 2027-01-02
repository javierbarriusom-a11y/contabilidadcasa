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

1. **Salud financiera: 52, no 72.** La maqueta llevaba un número de ejemplo. La app da 52,2 con los datos ficticios, pero es parcial y ya no se enseña en Hoy (faltan 2 de 5
   factores). Lleva barra, sin el anillo que la repetía.
2. Móvil: la cabecera compacta lleva Buscar, el ojo y el menú; la maqueta solo llevaba Buscar. Por debajo de 430 px el nombre del plan se ve al
   abrir el menú.
3. Móvil: la confirmación de saldos y el control de fecha están en la escena; la maqueta no los mostraba ahí. Aun así, a 390 × 844 caben los seis
   accesos. El agua ocupa unos 90 px menos de alto que en la maqueta.
4. Escritorio: franja superior con el estado de sincronización, que la maqueta no tenía.
5. «Ver este día» y «Más» son añadidos, para no perder el desglose ni los accesos.
6. El aviso numérico de Movimientos no está en la barra, y se conservan los iconos y nombres actuales.
7. Con las cifras ocultas el agua es plana (aceptado por Codex, #854).
8. Móvil con poco saldo: el agua está baja y la casa quedaría sobre la cifra, así que la cifra sube al cielo. La maqueta no cubría ese caso.

## Cambios tras la revisión de Codex (1/1/2027)

- **Buscar** directo en la cabecera del móvil. **Añadir** pasa del botón flotante al centro de la barra, como en la maqueta: ya no tapa controles.
  «Movimientos» y «Patrimonio» se abrevian a la vista; su nombre completo es el que se lee. Vale para todas las pantallas con Marea.
- «Ver este día» está en la fila del deslizador; «Parar el agua» queda como icono en el móvil, con su nombre para el lector de pantalla.
- Textos de la escena en `rem`. Con la letra al doble, o a 320 px, la escena crece: el recorrido comprueba que título, confirmación, día, cifra,
  suelo, casa y faro no se pisan (320, 390, 600 y 820 px).
- Recorrido nuevo con un hogar vacío: abrir Salud, volver y repetir con las cifras ocultas.

## Saldo que no consta (2/1/2027, pedido por Codex)

La escena separa el saldo de la previsión. Si no consta el saldo de alguna cuenta dice cuál falta y ofrece **Introducir saldos**: sin importe, sin
curva, sin día más justo y sin «¿Coinciden?». El gasto previsto y la capacidad del mes siguen, porque son del plan.

| Caso | Qué se ve |
|---|---|
| Automático, ninguna cuenta con saldo en el libro | Faltan los saldos |
| Automático, una sola cuenta con saldo en el libro | Falta el saldo de la otra |
| Automático, solo con supuestos o con el total | Faltan los saldos: los importes de respaldo no acreditan nada |
| Automático con saldo de las dos cuentas (también 0 o negativo) | Como antes: «≈» y «¿Coinciden con el banco?» |
| Declarado, con una cuenta sin escribir | Falta el saldo de esa cuenta; sigue faltando al recargar |
| Declarado con 0, negativo o decimales | La cifra escrita, también al recargar |

Al leer el Excel del plan se anota qué celdas de saldo traen dato (`sourceBalances.acreditadas`), porque una vacía se leía como 0. En un libro leído
antes de este cambio, un 0 no se da por bueno: se pide el saldo.

**Decisiones del propietario (2/1/2027):**

- Un hogar nuevo sin plan no recibe el gasto de 1.750 € (#1010), tampoco al añadir un ingreso. Mientras no haya nada previsto, «Gasto previsto» y
  «Capacidad del mes» dicen «Aún no hay un plan». Los 1.750 € guardados antes se conservan y cuentan.
- La barra inferior del móvil lleva «Añadir» en el centro, «Movim.» y «Patrim.».
- Con factores sin datos, el primer indicador dice «Salud parcial · 3 de 5 factores», sin nota sobre 100. La nota sigue en el detalle.

Límite: «Ver todo el detalle» y el Hoy por defecto son las tarjetas de siempre y todavía enseñan un saldo estimado
(−1.500 €, que es 0 € menos el suelo) con el hogar vacío. Cambiarlas afecta al diseño publicado, así que queda para decidir aparte. `capturas/sin-saldo.jpg` muestra los casos.

## Decisión del propietario

La regla del rediseño de octubre (`HANDOFF.md`, 16 y 96) retiró la puntuación de salud de Hoy; la maqueta aprobada la pone como primer indicador. Se
implementa solo en Marea y la Hoy normal sigue sin ella, con su prueba intacta. Falta que el propietario confirme cuál prevalece.

Imágenes en `capturas/`: maqueta junto a app en escritorio y móvil; los estados mínimo, oculto, confirmado, urgente, sin datos y hogar vacío; y los
anchos de 320, 600 y 820 px y la letra al doble.
