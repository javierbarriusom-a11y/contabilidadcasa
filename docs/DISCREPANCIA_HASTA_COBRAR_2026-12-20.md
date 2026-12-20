# Discrepancia de «Disponible hasta cobrar» al mover un cobro desde la Agenda (20/12/2026)

Registro aparte pedido por Codex en la revisión de #882. Datos **solo de la demo** (ficticios) más una partida sintética. Nada de datos del hogar.

## Hallazgo

En #882 (`docs/LLEGARA_TARDE_Y_SOLO_ESTA_VEZ_2026-12-19.md`, «No verificado / límites») se anotó: en la demo, mover desde la Agenda (PV-1, «Solo esta vez») un
cobro de diciembre ya vencido a otro día de diciembre cambia «Disponible hasta cobrar» (titular de Hoy en Tabler) en 903 € con un cobro de 500 €.

## Reproducción

Idéntica en `main` (4a5ba01f) y en la rama de #882 (`claude/f4-llegara-tarde`, 9ec5c4c9), con Playwright (Chromium) contra `dist/` de cada una:

- Reloj fijado el **20/12/2026 09:00** (`page.clock.install`), `localStorage` vacío, datos de demo, Tabler por defecto, 390 px.
- Partida sintética «Cobro tarde F4» (ingreso, 500 €, diciembre y enero), sin día declarado: el plan la pone el **8/12** (vencida) y el **8/01**.
- Movimiento: `saveOcurrenciaFecha({ serie: "income|f4-cobro", mes: "2026-12", kind: "income", from: "2026-12-08", date })` + `refreshAllSectionsAfterDataChange()`,
  lo mismo que hace `answerOcurrencia` con «Mover» (la Agenda no lista el cobro vencido sin `?agenda=1`; el almacén y el recálculo son los mismos).
- Lectura: `executiveCoverageSnapshot()` (siguiente cobro), `FinanceCanonicalHomeMargin.build` (ancla), `canonicalDailyEngineRuns.active.rows` (ventana) y el texto del titular.

### Antes y después (idéntico en main y en la rama)

| | Antes (cobro el 8/12) | Movido al **23/12** (hoy + 3, lo que propone el selector) | Movido al 28/12 |
|---|---|---|---|
| Ancla (saldo de Hoy) | 10.350 €, saldo estimado del 20/12 (sin saldo real declarado) | 10.350 € (igual) | 10.350 € (igual) |
| Suelo | 1.500 € | 1.500 € | 1.500 € |
| Siguiente cobro (`coverageUntilNextIncome`) | 8/01 (nóminas), 19 días | **23/12** (el cobro movido), 3 días | **28/12**, 8 días |
| Ventana | 20/12 → justo antes del cobro del 8/01 | 20/12 → justo antes del cobro del 23/12 | 20/12 → justo antes del 28/12 |
| Apertura de la serie del plan el 20/12 | 14.192 € | 13.692 € (−500: el cobro sale de antes de hoy) | 13.692 € |
| Mínimo de la serie y su día | 13.121 € el 7/01 (antes del primer ingreso del 8/01) | 13.524 € el 22/12 | 13.244 € el 27/12 |
| Caída desde la apertura | −1.071 € | −168 € | −448 € |
| **Titular** (ancla + caída − suelo) | **7.779 €**, «Mínimo previsto el 7 de enero» | **8.682 €** (+903), «Mínimo previsto el 22 de diciembre. Cobráis en 3 días, el 23 de diciembre» | **8.402 €** (+623) |
| Movimientos en la ventana (aparte del gasto variable diario de 56 €, 57 € en enero) | 31/12 traspaso a Mediolanum 800 € (neutro: entre cuentas propias) | ninguno; el cobro de 500 € llega el 23/12, el día que cierra la ventana, y no entra | ninguno; el cobro llega el 28/12 y no entra |

Mover el cobro al mes siguiente, después de las nóminas (fase 4, hasta el 10/01), no cambia nada: el siguiente cobro sigue siendo el 8/01.

## Causa

**Cambio de ventana, no doble cómputo, no regresión de #882.**

1. `coverageUntilNextIncome` (`canonical-daily-engine.js`) toma como siguiente cobro **el primer ingreso cualquiera** posterior a la fecha de los saldos, sin
   mirar su importe. Con el cobro en el 8/12 (antes de hoy), el primero es el de las nóminas del 8/01; al moverlo al 23/12, pasa a serlo él.
2. `marginUntilIncome` (`canonical-forecast-contract.js`) mide el mínimo desde hoy hasta justo antes de ese cobro. La ventana pasa de 19 días a 3, y los gastos
   del 23/12 al 7/01 salen de ella: 9 × 56 + 7 × 57 = **903 €**. Esa es toda la diferencia. Los 500 € no se suman en ningún sitio (llegan el día que cierra la ventana).
3. El ancla es el saldo de Hoy (10.350 €), que no depende del plan. La serie del plan baja 500 € el 20/12 (el cobro deja de estar antes de hoy), pero
   `marginUntilIncome` solo usa diferencias respecto de la apertura (`shift = balance − openingTotal`), así que eso no se hereda. Sin doble cómputo: medido hasta
   las mismas nóminas del 8/01, el cobro movido suma **exactamente 500 €** (7.779 → 8.279 €, mínimo el 7/01).
4. Rama de #882: mismos números en todos los pasos. En este recorrido solo añade `mes` a cada evento (`normalizeEvent`) y la paridad mensual de lo desplazado (`aggregateMonths`), que no interviene en el titular; `coverageUntilNextIncome`, `marginUntilIncome` y `views/hoy-v2.js` son idénticos a `main`. Es
   **preexistente** (viene de F2, #881) e **independiente** de #882: #882 puede seguir en paralelo.

## ¿Es correcto?

Es coherente con la definición publicada en F2 («De hoy hasta justo antes del cobro del X», y la ficha lo dice con la fecha nueva). Pero la frase «Sin bajar
del suelo» solo vale hasta ese cobro menor: si el hogar gastara los 8.682 € hasta el 22/12, el 23/12 entrarían 500 € y del 23/12 al 7/01 saldrían 903 €,
con lo que el 7/01 quedaría **403 € por debajo del suelo**. Un cobro pequeño intermedio corta la ventana y hace subir la cifra. Pasa con cualquier ingreso
pequeño del plan antes de la nómina, no solo al mover uno: el movimiento solo lo hace visible.

Cambiar la definición es una decisión de producto (CLAUDE.md: ante una discrepancia, consultar), así que **no se toca el cálculo**. Opciones para decidir
(Codex / hogar):

- **A (recomendada).** El siguiente cobro es el que restablece el margen: el primer ingreso tras el cual el saldo previsto ya no baja de su mínimo antes del
  ingreso siguiente; en la práctica, la nómina principal. Aquí daría 8.279 € el 7/01 (+500 exactos al moverlo). Toca `coverageUntilNextIncome` o la llamada de
  `hoyV2Hero`, y la ficha («Período») tendría que decir qué cobro se tomó.
- **B.** Mantener la ventana corta y avisar en la frase cuando el mínimo tras ese cobro hasta el siguiente sea menor («Después del cobro del 23, el 7 de enero
  baja a 8.279 €»).
- **C.** Dejarlo como está y documentarlo en el «¿Qué es?» de «Disponible».

## Prueba de regresión

`tests/hasta-cobrar-discrepancia.test.cjs` (unitaria, datos sintéticos con la forma de la demo) fija el comportamiento actual: 7.779 € el 7/01 sin mover;
8.682 € el 22/12 con el cobro en el 23/12 (+903, no +500); 8.279 € (+500 exactos) si se mide hasta las mismas nóminas; sin cambio si se mueve después
de las nóminas. Si se decide A o B, la segunda prueba es la que cambia, a propósito.
