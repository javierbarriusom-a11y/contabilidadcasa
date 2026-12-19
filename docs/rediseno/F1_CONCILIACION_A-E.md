# F1 · Conciliación de las cinco cifras A–E

- **Estado:** fase F1 (decisión D8 del propietario). Entrega de análisis y pruebas de regresión. Pendiente de revisión de Codex.
- **Fecha:** 19/12/2026.
- **Alcance:** **no cambia ningún motor ni ninguna vista.** Fija el comportamiento actual con pruebas y eleva las discrepancias antes de tocar nada.
- **Datos:** **solo sintéticos.** No aparece ningún importe, cuenta, comercio ni contrato del hogar. Los nombres de partida («Ingreso A sintético», «Entidad X»…) son inventados.
- **Origen:** «Cinco comprobaciones financieras» de `docs/rediseno/propuesta-claude-design-2026-12-19/ANALISIS_CODEX.md` y el criterio de aceptación de F1 en `PROMPTS.md` (rama `claude/propuesta-rediseno-2026-12-19`).
- **Pruebas:** `tests/f1-conciliacion-a-e.test.cjs` (18 pruebas: regresión y contraejemplo para cada caso). Se ejecutan con `node --test tests/f1-conciliacion-a-e.test.cjs`.

Criterio de F1: A concilia mínimo, suelo y saldo. B explica el cierre al céntimo. C cuadra serie y fecha. D enlaza contrato e hipótesis por id y versión. E separa bloqueo, firma y comparabilidad. Cada caso incluye un contraejemplo y una prueba de regresión.

## Resumen de dictámenes

| Caso | Dictamen | Diferencia sintética | Qué se eleva |
|---|---|---|---|
| A | **Fallo de presentación** (el cálculo es coherente) | 70 / 60 / 80 el mismo día; 70 − 60 = 10 = desfase de apertura | Hoy muestra dos márgenes con bases distintas en la misma tarjeta. Previsión no ve el mínimo dentro del día. |
| B | **Coherente en el puente; pendiente de dato del hogar** en el anclaje del motor mensual | 100 → 130 = 100 + 20 + 40 − 30 | «Fin de mes» no aplica el desfase que sí aplica la curva. Falta mostrar el puente. |
| C | **Coherente** (son agregados distintos) | El día 8 explica 100 de los 150 del mes | Plan usa `planned` sin reales ni factores; motor y Agenda los usan. Hay que rotularlo. |
| D | **Pendiente de dato del hogar.** Además, el criterio «por id y versión» **no se puede cumplir hoy** | Sin TAE y cuota 0, el rótulo y la tasa cambian y no aparece cuota | No existe versión de contrato. El enlace es solo por id. |
| E | **Coherente en los motores; fallo de presentación** si se rotula como un único «cerrado» | Mes antiguo sin operación: bloqueado `true`, firmado `false` | Tres estados distintos. Un mes reabierto con saldos de cierre sigue siendo comparable. |

---

## A · Tres mínimos el mismo día

### Qué cifras muestra la app y dónde

| Cifra | Pantalla | Función |
|---|---|---|
| «Disponible hasta cobrar» (titular) | Hoy, solo con el piloto Tabler (`data-tabler="1"`) y un cobro futuro | `views/hoy-v2.js → hoyV2Hero` → `canonical-forecast-contract.js → marginUntilIncome` |
| «El momento más justo: X € sobre el suelo» | Hoy (veredicto, con `?v3=1`) y Previsión › Agenda | `hoyV2VeredictoHtml` → `views/prevision-v2.js → previsionV2VeredictoHoy` → `canonical-ocurrencias.js → build().masJusto` |
| «Punto más bajo» y «X € por encima del suelo» | Previsión (cabecera) | `previsionV2HeroHtml` → `lowPoint(tramo)`, margen = `low.value − floor`, redondeado con `roundForHorizon` |

### Definición, perímetro, anclaje, período y precisión

| | `marginUntilIncome` | `Ocurrencias.build().masJusto` | `lowPoint` (Previsión) |
|---|---|---|---|
| Fórmula | `min(apertura de hoy, cierres de hoy hasta la víspera del cobro, saldo justo antes del primer ingreso del día de cobro) + (saldo conocido − apertura del motor en asOf) − suelo` | `min(todos los puntos intradía: apertura y saldo tras cada evento) − suelo` | `min(cierres diarios)`. El margen es `mínimo − suelo` |
| Perímetro | Liquidez total del motor diario. Los traspasos internos se compensan | Igual | Igual |
| Anclaje | **Saldo conocido** (`margin.today.total`, suma de los dos saldos), desplazando la serie | **Apertura del motor** (sin desplazar) | **Apertura del motor** (sin desplazar) |
| Período | De `today` al instante previo al primer ingreso de `nextIncomeDate` | `[today, today + 30]` (ventanas 7/30/90/365) | Tramo del horizonte elegido |
| Instante | Intradía en el día de cobro; cierres en los demás días | Intradía todos los días | Solo cierre de día |
| Precisión | `Math.round(x·100)/100` (céntimos). Se muestra con `money` | `round2`. La frase redondea a euros (`Math.round`) | `roundForHorizon`: decena hasta 30 días, centena hasta un año, millar después |

### Caso sintético (prueba «A · regresión»)

Apertura del motor 100. Una salida de 20 hoy, así que el cierre es 80. Cobro de 50 mañana. Saldo conocido 110. Suelo 20.

| Función | Resultado |
|---|---|
| `marginUntilIncome` | `{ value: 70, date: hoy }`, es decir, 80 + (110 − 100) − 20 |
| `Ocurrencias.build().masJusto` | `{ total: 80, margen: 60 }` |
| `lowPoint` | `{ value: 80 }`. Previsión dice «60 € por encima del suelo» |

**Conciliación al céntimo:** 70 − 60 = 10 = desfase de apertura (110 − 100). No queda residuo.

### Contraejemplos

1. **Sin desfase** (saldo conocido = apertura = 100): las tres lecturas dan 60 de margen. La diferencia desaparece, como debe ser.
2. **Mínimo dentro del día:** apertura 100, sale 70 (queda 30) y luego entra 60 (cierre 90). `marginUntilIncome` da 10 (30 − 20) y la Agenda también da 10, pero `lowPoint` da **90**. Previsión no ve el hueco de 30 porque solo lee cierres.

### Dictamen: **fallo de presentación** (los cálculos son coherentes)

- En **la misma tarjeta de Hoy** (piloto Tabler más `?v3=1`), el titular dice 70 y el veredicto dice «60 sobre el suelo» para el mismo día. Las dos cifras son correctas con su definición, pero no rotulan la base. La prueba «A · regresión: Hoy alimenta el veredicto…» fija que una función recibe `balance` y la otra no.
- `METRICS["punto-mas-bajo"]` lo define como «el menor saldo previsto». No dice que sea **de cierre**. Con la salida antes del cobro el mismo día, Previsión anuncia un mínimo mayor que el que dice Hoy.

**Se eleva a Codex/propietario (sin implementar):**

- (a) Rotular en Hoy la base del veredicto, por ejemplo «según el plan» frente a «con vuestros saldos del día X». Otra opción es pasar el mismo desfase a `previsionV2VeredictoHoy`. Esta opción **cambia el motor de presentación** y requiere decisión.
- (b) Decidir si «Punto más bajo» de Previsión es de cierre o intradía. Si sigue siendo de cierre, hay que decirlo en «¿Cómo se calcula?».
- (c) Mantener PV-4 pendiente, como indica el análisis de Codex.

---

## B · Cierre de mes superior al saldo actual

### Qué cifras muestra la app y dónde

| Cifra | Pantalla | Función |
|---|---|---|
| Saldo de hoy y «Disponible hoy» | Hoy | `canonical-home-margin.js → build`: `today.total` = suma de los dos saldos bancarios y `today.margin = total − suelo` |
| «Fin de ‹mes›» (saldo previsto) y su margen | Hoy, estadística de la tarjeta | `build().endOfMonth.projected = totalLiquidity` de la fila del motor **mensual** con `detailMonthKey` igual al mes de hoy |
| Curva de saldo | Hoy (gráfico) | `hoyV2Trajectory`: cierres del motor **diario** + `shift`, con `shift = saldo de hoy − openingTotal` del primer día |
| Titular «Disponible para gastar» (sin piloto) | Hoy | `spendable = min(today.margin, endOfMonth.margin)` |

### Definición, perímetro, anclaje, período y precisión

- **Perímetro:** la suma de los dos saldos bancarios. El efectivo queda fuera. Los traspasos internos se compensan en el total.
- **Anclaje:** «hoy» se ancla a los saldos declarados. «Fin de mes» se ancla al punto de partida del motor mensual (`computeCanonicalScenario`, que arranca en `accountBalancesFromState` al inicio del modelo). La curva se ancla a los saldos de hoy por desplazamiento.
- **Período e instante:** saldo en `balanceDate`, frente al cierre del último día del mes.
- **Precisión:** `round2` en el motor. Hoy lo muestra con `money`, sin redondeo por horizonte.

### Caso sintético (pruebas «B · regresión»)

- Cuentas 50 + 50 = **100**. La fila mensual tiene `totalLiquidity` = **130**. Suelo 20.
- `build` devuelve `today.total` 100, `endOfMonth.projected` 130 y `margin` 110. El titular es 80, con base `today`. **No consulta ningún cobro**: copia el número del motor mensual.
- Puente sintético con el motor diario, que abre el día 10 en 120, recibe un cobro de 40 el día 20 y tiene un pago de 30 el día 25:

| Paso | Importe |
|---|---|
| Saldo fechado (cuentas) | 100,00 |
| + desfase de apertura (el motor parte de 120) | +20,00 |
| + cobros restantes | +40,00 |
| − pagos restantes | −30,00 |
| ± otros ajustes identificados | 0,00 |
| **= cierre del motor** | **130,00** |

- La curva de Hoy aplica el desplazamiento de −20 y termina en **110**. Por tanto, en la misma tarjeta la curva llega a 110 y la estadística «Fin de mes» dice 130.

### Contraejemplo (prueba «B · contraejemplo»)

Base y perímetro iguales (desfase 0), sin cobros ni ajustes positivos, y pagos de 30: el cierre es 70 y no puede superar a 100. El titular pasa a la base `endOfMonth` (50). Si en este escenario el cierre fuera mayor que el saldo, sería **fallo de cálculo**.

### Dictamen: **coherente en el puente; pendiente de dato del hogar** en el anclaje mensual

- Con datos sintéticos, la diferencia se explica al céntimo y no se crea dinero.
- Queda por verificar con el hogar si el desfase de apertura del motor mensual es solo «saldo de otra fecha» o si cuenta otra vez movimientos del mes que ya están en el saldo. Esto ya se apunta en `anclaje()` de `canonical-ocurrencias.js` como posible doble descuento. No se ha verificado aquí porque `computeCanonicalScenario` no se puede ejecutar fuera de la app.

**Se eleva:**

- (a) La estadística «Fin de mes» y la curva tienen anclajes distintos. O se rotula la base, o se muestra el puente (saldo fechado → desfase → cobros → pagos → otros → cierre).
- (b) Si con el puente queda un residuo sin explicar, la cifra se marca y no se ofrece como «disponible».
- No se toca `canonical-home-margin.js`.

---

## C · Cobros de un día frente al mes

### Qué cifras muestra la app y dónde

| Cifra | Pantalla | Función |
|---|---|---|
| «De X € de ingreso previsto ya tienen destino…» y la barra de destinos | Plan › Mes | `planV2Destinos(entries, totals.incomePlanned, …)`. `incomePlanned = Σ entries.income.planned` (`registrarMesTotals`) |
| Ingresos del mes con fecha | Motor diario y mensual | `app.js → incomeEventsForMonth`: `forwardPlanningInfo(row).value` (con reales) × `incomeFactor` × `(1 + crecimiento)^(índice/12)` |
| «Entran X» en la Agenda y en el veredicto | Previsión › Agenda y Hoy | `Ocurrencias.build`: suma los eventos `income` de la ventana. Excluye `transfer` e importes < 0,50. El gasto variable va aparte |

### Definición, perímetro, anclaje, período y precisión

- **Plan:** importe **previsto** (`planned`) del mes entero. Sin reales, sin factor y sin crecimiento.
- **Motor:** importe **usado** (real si lo hay, si no el previsto) × factores, repartido por fecha. La identidad es `serie` (`seriesKeyForRow`).
- **Agenda:** eventos del motor dentro de `[today, today + días]`. No respeta el mes natural.
- **Precisión:** `round2` en todos. La Agenda muestra euros redondos.

### Caso sintético (prueba «C · regresión»)

Dos partidas: 100 con fecha día 8 y 50 con fecha día 22. Factor 1, crecimiento 0 y sin reales.

| Función | Resultado |
|---|---|
| `incomeEventsForMonth` | `[2027-04-08: 100 (income\|ing-a)], [2027-04-22: 50 (income\|ing-b)]`. Suma **150** = `incomePlanned` |
| `Ocurrencias.build` con ventana de 7 días desde el 8 | `entra = 100` |
| `Ocurrencias.build` con el mes entero | `entra = 150`, con las series `income|ing-a` e `income|ing-b` |
| `planV2Destinos` (gasto 60, sin asignar 90, ingreso 150) | Otros 60 (40 %) y Sin asignar 90 (60 %) |

### Contraejemplos

- **Real anotado:** 90 en lugar de 100 el día 8. El motor da 140 y el Plan sigue diciendo 150. Con `useActuals: false`, el motor vuelve a dar 150. La diferencia es exactamente el desvío del real.
- **Crecimiento del 12 % anual a 12 meses:** el motor da 168 (150 × 1,12) y el Plan, 150.
- **Traspaso de 300 e importe de 0,40 el mismo día:** la Agenda solo cuenta 100 y anota un traspaso.

### Dictamen: **coherente**. Son tres agregados distintos y no hay residuo con las mismas hipótesis

**Se eleva:**

- (a) Rotular que el ingreso del Plan es «previsto, sin reales ni factores», mientras que el del motor y la Agenda es «usado y ajustado».
- (b) Conciliar siempre por `serie` y mes original. Las partidas cuya fecha cae fuera del mes se dicen aparte.
- (c) Si con el mes entero y las mismas hipótesis persiste un residuo, hay que investigar la generación de eventos o un duplicado. Nunca se corrigen importes en la vista.
- Las reglas de cruce de mes de «Llegará tarde» no se amplían (F4).

---

## D · Reunificación: contrato, sustituto e hipótesis

### Qué cifras muestra la app y dónde

| Cifra | Pantalla | Función |
|---|---|---|
| Entidad, TAE y cuota de cada contrato | Deuda › Contratos | `views/deuda-contratos-v2.js → tarjetas`: `entity`, `apr` y `currentPayment` del contrato |
| Orden del plan: rótulo, tasa y cuota | Deuda › Plan | `views/deuda-plan-v2.js → modelo`: `row.label` y `row.aprPct` del **resultado** del plan. `currentPayment` del **contrato vivo** buscado por `id` |
| Contratos que entran en Decidir y Escenarios | Decidir | `escenarios-ui.js → escenarioMotorDebtOptions`: excluye `settled` y `reunified` |
| Procedencia del tipo | Camino a deuda cero | `canonical-debt-payoff-path.js`: `rateSource` = `declared` / `implied` / `acuerdo` / `quita` |

### Definición, perímetro, anclaje y período

- **Identidad:** solo `id` (texto). `normalizeContract` añade `schemaVersion`, que es la versión del **esquema**, igual para todos. **No existe versión ni revisión por contrato.**
- **Reunificación simulada** (`canonical-scenario-engine.js → applyReunificacion`): marca los originales `paymentStatus: "reunified"` con `reunifiedInto: "reunificada-<idDecisión>"`. Crea un sustituto con `componentIds` y `__synthetic: true`. Es una hipótesis, no un contrato.
- **Normalización:** sin `paymentStatus` explícito y con `currentPayment` ≤ 0, el contrato pasa a **suspendido** y su cuota a 0.
- **Precisión:** en euros redondos (FX-04) en Deuda › Plan. La tasa se muestra con coma decimal.

### Caso sintético (pruebas «D · regresión»)

1. Contrato sin TAE y con cuota 0 → `paymentStatus: "suspended"`, `apr: null`, `currentPayment: 0`. El camino a deuda cero lo **excluye** por `sin-cuota-activa` (`suspended: true`).
2. Ese mismo contrato, con un resultado inyectado que trae `label: "Alias del resultado"`, `aprPct: 7.5` y `payment: 120`:
   - Deuda › Plan muestra el **alias** y «7,5 %».
   - **No** muestra cuota, porque el contrato vivo tiene 0 y el `payment` del resultado no se usa.
   - Las cuotas de este mes suman 0, porque solo cuentan los activos.
3. En Deuda › Contratos, la misma deuda sale como «Contrato», sin TAE y con cuota 0. **No** toma el alias.
4. Reunificación simulada de `a` y `b` → `a.reunifiedInto = "reunificada-dsint"`. El sustituto lleva `componentIds ["a","b"]` y `__synthetic`, y no tiene campo de versión. `escenarioMotorDebtOptions` solo deja los vivos no reunificados.

### Contraejemplo (prueba «D · contraejemplo»)

- Con el mismo `id` y el contrato activo con cuota 80, aunque el resultado diga 999, Deuda › Plan muestra «80 €/mes».
- Con un `id` distinto y el mismo rótulo, la fila no hereda nada del contrato. **No se enlaza por nombre**, que es lo correcto.

### Dictamen: **pendiente de dato del hogar** y **criterio no cumplible hoy**

- Con datos sintéticos no aparece una cuota positiva por el mero cambio de rótulo. La diferencia que describía Codex (rótulo y tasa distintos entre pantallas) se reproduce, y es de **presentación**: Plan rotula con el resultado y Contratos, con el contrato.
- La cuota positiva que vio el hogar **sigue sin explicación**. Hay que contrastar localmente, con su copia, el id anterior y el sustituto, el estado, la fecha, la fuente del tipo y la cuota frente al pago extra.
- **El criterio «enlaza contrato e hipótesis por id y versión» no se puede cumplir:** los contratos no tienen versión. Cumplirlo exige un **cambio de modelo de datos**, que F1 no hace.

**Se eleva:**

- (a) Decidir si se añade una revisión por contrato, por ejemplo `revision` incrementada al editar como ya hace `month-close-balances`, y que el resultado del plan la guarde para detectar resultados obsoletos.
- (b) En Deuda › Plan, distinguir «TAE declarada» de «tipo estimado» (`rateSource`) y rotular cuando el nombre viene del resultado.
- (c) Nunca completar un contrato desde una simulación (`__synthetic`).

---

## E · Mes bloqueado, firmado y comparable

### Qué estados usa la app y dónde

| Estado | Función | Definición |
|---|---|---|
| Bloqueado (no editable, fuera de la previsión abierta) | `app.js → isClosedMonthKey` | Si hay operación en `monthClosures`, manda la última (`closed` → `true`, `reopened` → `false`). Si no la hay, durante la gracia (días 1–3, mes anterior) devuelve `false`; en otro caso, `mes < mes de hoy` |
| Firmado | `app.js → isSignedClosedMonthKey` | Solo si la última operación es `closed` |
| Comparable para precisión | `canonical-liquidity-backtest.js → compare` | Foto congelada en modo `manual` + saldos de cierre (`month-close-balances`) en modo `manual` con las dos cuentas + fecha de los saldos dentro de la serie congelada. No consulta la firma |

- **Perímetro:** el mes natural (`AAAA-MM`). La comparabilidad usa la suma de las dos cuentas bancarias.
- **Instante:** la fecha de hoy (`isoLocalDate`) para el bloqueo, y la fecha de los saldos del cierre para la comparación.
- **Precisión:** error = previsto − real, con `round2`.

### Caso sintético (pruebas «E · regresión»)

| Situación (hoy = 19/03/2027 salvo que se indique otra fecha) | Bloqueado | Firmado | Backtest |
|---|---|---|---|
| Enero sin operación | `true` (por fecha) | `false` | — |
| Febrero sin operación, hoy 02/03 (gracia) | `false` | `false` | — |
| Febrero sin operación, hoy 04/03 | `true` | `false` | — |
| Febrero firmado en gracia | `true` | `true` | — |
| Enero firmado y luego reabierto | `false` | `false` | — |
| Enero firmado, saldos de cierre en modo `auto` | `true` | `true` | `calculado` (excluido) |
| Febrero **sin firmar**, saldos de cierre `manual` | — | `false` | `comparable`, error 100 (1.000 previstos frente a 900 reales) |

### Contraejemplo (prueba «E · contraejemplo»)

Enero firmado, pero **sin saldos de cierre**: el backtest lo deja en `pending`, ni comparable ni excluido. La firma no crea por sí sola una medición, y una medición excluida no invalida una firma.

### Dictamen: **coherente en los motores; fallo de presentación** si se rotula todo como «cerrado»

Son tres estados independientes. Ninguna pantalla debe llamar «cerrado» a un mes solo bloqueado por fecha.

**Se eleva:**

- (a) Mostrar tres rótulos distintos: «Bloqueado por fecha», «Firmado» y «Comparable para precisión».
- (b) **Discrepancia:** un mes **reabierto** conserva sus saldos de `month-close-balances` (`reopenMonth` no los toca). Por eso el backtest lo sigue contando como comparable. Hay que decidir si una reapertura invalida la medición hasta la nueva firma. No se ha cambiado nada.
- (c) No crear firmas retroactivas.
- (d) Queda por verificar con el hogar el motivo de exclusión de cada mes real. Se hace en local, con su copia y sin publicarlo.

---

## Lo que no se ha podido verificar

- El anclaje real del motor mensual (`computeCanonicalScenario`) frente a los saldos fechados (B). No se puede ejecutar fuera de la app.
- La cuota positiva que vio el hogar tras la reunificación (D). Necesita su copia local.
- Los motivos de exclusión por mes del backtest con datos reales (E).
- Las funciones de vista se han probado extraídas con `vm` (`hoyV2Trajectory`, `planV2Destinos`, `incomeEventsForMonth`, `isClosedMonthKey`, `isSignedClosedMonthKey`, `escenarioMotorDebtOptions`) y con dependencias sustituidas. `hoyV2Hero`, `hoyV2VeredictoHtml` y `previsionV2HeroHtml` se han contrastado leyendo el código: la prueba A fija las llamadas, no el HTML.
