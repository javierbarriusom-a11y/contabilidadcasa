# F2 · Matriz de correspondencias de «Control financiero» con la hoja de referencia

- **Estado:** fase F2, primera parte (decisión **D5a** del propietario): análisis y pruebas de regresión. Segunda parte: prototipo interactivo con el alcance de Codex del 20/12 (§7). Pendiente de revisión de Codex.
- **Fecha:** 20/12/2026.
- **Alcance:** **no cambia ningún motor, ninguna base de saldo ni ninguna vista.** Fija con pruebas lo que Control hace hoy y eleva los huecos sin corregirlos. El prototipo interactivo de Hoy + Control es una entrega aparte.
- **Datos:** **solo sintéticos.** Ninguna partida, comercio, cuenta ni importe del hogar. Las partidas se llaman «Partida A sintética», «Cuenta sintética 1», etc.
- **Hoja de referencia:** **no está en el repositorio y no se sube** (ni datos ni fórmulas). Por eso la columna «Equivalente en la hoja» dice **pendiente** en todas las filas: la equivalencia la contrasta el propietario con su hoja, fuera del repositorio. Esta matriz le da la lista de lo que tiene que comprobar.
- **Pruebas:** `tests/f2-matriz-control.test.cjs` (21 pruebas desde la referencia original; 20 desde el prototipo; 19 en la primera parte, `node --test tests/f2-matriz-control.test.cjs`). Cargan las funciones reales de Control (`views/prevision-v2.js`), de Plan · Mes (`planMesCollect`, `actualAwareInfo`, `cuadroMandosCellValue` y el formato de importes de `app.js`; `planV2InputValue` y `planV2MonthName` de `views/plan-v2.js`) y los módulos `canonical-balance-pulse.js`, `canonical-ocurrencias.js`, `canonical-forecast-contract.js` y `ux-shell.js`. Solo se simulan las secciones del plan y el previsto de cada partida.
- **Relación con F1:** las cifras A–E de `docs/rediseno/F1_CONCILIACION_A-E.md` (mínimos, cierre, cobros del día frente al mes) **no aparecen en Control**: Control no pinta mínimo, cierre ni margen. Donde Control toca una base de F1 se dice en la fila (perímetro de saldos = el de B; próximos movimientos = el motor diario de A y C).

## 1. Qué es Control hoy (main ade10ecc)

Destino propio `#control-cuentas` (#869), segundo tras Hoy, sin depender de V3, Agenda ni Tabler. Lo pinta `previsionControlInit` → `previsionControlCuentas(datos, today)` en `views/prevision-v2.js`, en tres bloques:

1. **Saldos por cuenta** (`balancePulseAccounts` de `app.js` → `FinanceCanonicalBalancePulse.knownBalance`): lo último que se sabe de cada cuenta, declarado o extracto, con su fecha. Tres acciones: Actualizar saldos (Registrar › Saldo de cuentas), Importar extracto, Ver movimientos reales.
2. **Seguimiento mensual** (`previsionControlMes(clave)` sobre `planMesCollect(mes)`): selector «Mes de control», tabla de tres columnas *Partida · Plan vigente · Registrado* agrupada por tipo y sección (plegable por grupo) y el botón «Revisar partidas en Plan · Mes».
3. **Próximos movimientos del plan** (`FinanceCanonicalOcurrencias.build` sobre las filas del motor diario): hasta cinco cobros y pagos con fecha, y el botón «Ver la previsión» (o «Revisar fechas en Agenda» con `?agenda=1`).

## 2. Matriz

Leyenda de columnas: **Período** = a qué fecha o mes se refiere el dato. **Signo** = cómo se pinta. **Borradores** = qué pasa con un importe del plan editado y no guardado (`visualDraftCells`, modo `planned`). **Ausente / cero** = cómo se distingue la falta de dato del 0. **Cobertura** = si el dato cubre todo el perímetro. **Acción** = qué se puede hacer desde ahí.

| # | Indicador o columna | Qué muestra | Función y origen | Período | Signo | Borradores | Ausente frente a cero | Cobertura | Acción | Equivalente en la hoja |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Saldo por cuenta (valor) | Importe con céntimos (`formatAmountField`, «1.234,50 €») | `balancePulseAccounts` → `knownBalance({ declared, statement })`. Declarado = `accountBalancesFromState()`; extracto = `statementFinalBalance` (último día con saldo del extracto de esa cuenta) | La fecha del propio dato (fila 3), distinta por cuenta | Tal cual (negativo con «-») | No aplica | `value` finito → importe; `null` → «Sin saldo». **0 sale «0,00 €»** (bien). **Hueco H9:** `knownBalance` toma un declarado `null` como 0 | Dos cuentas del motor (`ACCOUNTS`). **El efectivo no sale** (el perímetro de B en F1 tampoco lo incluye). **No hay total** | «Actualizar saldos» → Registrar › Saldo de cuentas; «Importar extracto» → asistente | pendiente |
| 2 | Origen del saldo | «Extracto» o «Saldo declarado» | `known.source` (`extracto` / `declarado`); el extracto gana si es más reciente; a igual fecha, el declarado | — | — | — | Sin dato: «Actualiza el saldo o importa un extracto» | Por cuenta | Las mismas | pendiente |
| 3 | Fecha del saldo | «30 nov» (con año si no es el actual) | `displayShortDate(known.date)` | Día del dato | — | — | **Hueco H8:** en «Auto por fecha» el declarado no tiene fecha y se rotula «Saldo declarado · » con la fecha vacía, aunque sea una estimación del plan | Por cuenta | — | pendiente |
| 4 | Aviso de fechas distintas | «Las cuentas tienen fechas distintas. Actualiza los saldos para compararlos.» | `new Set(fechas no vacías).size > 1` | Compara días | — | — | Una cuenta sin fecha no cuenta | — | Leer y actualizar | pendiente |
| 5 | Mes de control (selector) | Todos los meses del plan; elegido el último consultado, si no el de hoy, si no el de Plan · Mes | `cuadroMandosAllMonths()`, `previsionControlClave` | Mes natural | — | — | Sin meses: «Aún no hay meses en el plan.» | — | Cambiar de mes (repinta solo la tabla y devuelve el foco al selector). **Hueco H6:** no marca «· cerrado» como sí hace Plan · Mes | pendiente |
| 6 | Plan vigente por grupo | Suma del previsto de todas las partidas del grupo | `planMesCollect(mes)[kind][].planned` = `cuadroMandosCellValue` (borrador si lo hay, si no `plannedValueForVisualRow`) | Mes elegido | Ingresos +, gastos − (`signo · suma`) | **Incluye el borrador** (lo dice la nota), sin marcarlo | Siempre hay importe (0 si el previsto es 0) | Todas las partidas del grupo | Plegar o desplegar el grupo | pendiente |
| 7 | Registrado por grupo | Suma de lo registrado **solo de las partidas con dato real** | `planMesCollect(...).usado` filtrado por `hasActual` (`actualAwareInfo`: real guardado o real de un override) | Mes elegido | Ingresos +, gastos −. Un reembolso neto en un gasto sale positivo, sin aviso | **Nunca** cuenta un borrador como registrado | Ningún real en el grupo → «—». Con alguno, la suma (un 0 real da «0 €») | **Parcial:** compara el plan de *todas* las partidas con el registrado de *algunas* (**hueco H1**) | — | pendiente |
| 8 | Cobertura por grupo | «1 de 2 con dato real» | `reales.length de filas.length` | Mes elegido | — | — | Cuenta partidas con `hasActual`; un 0 real cuenta como cubierto | **En número de partidas, no en importe** (H1) | — | pendiente |
| 9 | Plan vigente por partida | Previsto de la partida | Igual que la fila 6, por partida | Mes elegido | Ingresos +, gastos − | Usa el borrador **sin marcarlo** y sin enseñar el guardado (**hueco H2**); `plannedDraft` existe en los datos pero no se pinta | Siempre hay importe | — | — | pendiente |
| 10 | Registrado por partida | Real de la partida o «—» | `usado` si `hasActual`, si no «—» | Mes elegido | Igual que la fila 7 | No aplica | **Distingue 0 de «—»** (caso pedido, abajo). **Huecos:** cancelado sin importe sale «—» (H3); mes en curso del gasto variable sale lo gastado hasta hoy sin rótulo «en curso» (H4); compras con tarjeta sin cargo (WP-30) salen «—» aunque el motor ya las cuente (H5) | — | — | pendiente |
| 11 | Diferencia plan − registrado / pendiente | **No existe** | — | — | — | — | — | — | — | pendiente (si la hoja la tiene, es una columna nueva y requiere decisión) |
| 12 | Total del mes (ingresos, gastos, neto) | **No existe** en Control; sí en Plan · Mes | — | — | — | — | — | — | — | pendiente |
| 13 | Revisar partidas en Plan · Mes (editar) | Botón con el mes elegido (`data-control-editar`) | Click → `setActiveView("plan")`, `setPlanTab("mes")`, `planV2GoToMonth(mes)` (espera a que Plan deje `aria-busy`) | Mes elegido | — | El editor nativo guarda o descarta los borradores | — | — | **Editar** en el editor nativo; el **candado** (P-8b, meses cerrados) lo aplica Plan · Mes, Control no edita importes. **Volver:** Atrás del navegador o la navegación; al volver, Control repinta (observa `hidden`) con lo editado y el mismo mes. **Hueco H7:** no hay «Volver a Control» y el mes se pierde al recargar | pendiente |
| 14 | Próximos movimientos: fecha | «2 dic» | `previsionV2Fecha` → `shortDateLabel` | Ventana `[hoy, hoy + días]`; días = la ventana de la Agenda (`previsionV2Agenda.dias`, 30 por defecto) | — | Los del motor activo | Sin movimientos: «Sin cobros ni pagos con fecha en este periodo.» | Hasta 5; sin traspasos, sin gasto variable (no tiene día), sin importes < 0,50 | — | pendiente |
| 15 | Próximos movimientos: partida y certeza | Nombre y «Día conocido» o «Día estimado» | `Ocurrencias.build().items[].certeza` | — | — | — | — | — | — | pendiente |
| 16 | Próximos movimientos: importe | «+500 €» / «−40 €» (signo tipográfico) | `money(item.amount)` con signo por `kind` | — | Cobro +, pago − | Importe del motor (el plan con sus factores, base C de F1) | — | — | «Ver la previsión» o «Revisar fechas en Agenda» | pendiente |
| 17 | Nota de la ventana | «Hasta cinco cobros y pagos con fecha en los próximos N días…» | `datos.dias` | — | — | — | — | — | — | pendiente |
| 18 | Acciones generales | Actualizar saldos · Importar extracto · Ver movimientos reales · Ver la previsión | `data-prevision-v2-nav` y `data-control-agenda` | — | — | — | — | — | Abren el flujo que gobierna cada dato | pendiente |
| 19 | Original (referencia congelada) · resultado, saldo máximo, saldo mínimo | Las tres cifras congeladas del mes y «Congelado el <fecha>»; sin ella, «Sin referencia» y «—» | Almacén `control-referencia-original` (copia y nube). Resultado = ingresos − gastos del plan guardado; extremos = `previsionMetric` sobre `lastPlannedSimulation`. Se captura una vez, solo para meses posteriores al de hoy, al arrancar y al pintar Control | Mes elegido, cifras de antes de empezar | Con signo («+250 €») | Excluidos (plan guardado) | «—» con «Sin referencia», nunca reconstruido del plan de hoy | Plan completo del mes | — (no se edita) | pendiente |
| 20 | Previsión vigente · resultado, máximo, mínimo | Las mismas tres cifras con el plan guardado de hoy | `previsionControlPlanGuardado` y `previsionControlExtremosPlan` | Mes elegido | Con signo | Excluidos: entran al guardarlos (lo dice el rótulo) | Extremos «—» «fuera de la simulación» si el mes es anterior al saldo | Plan completo | «Revisar partidas en Plan · Mes» | pendiente |
| 21 | Real · resultado y cobertura | Σ real ingresos − Σ real gastos de las partidas con dato real; «N de M partidas con dato real · real cerrado / mes cerrado con registro incompleto / mes sin cerrar» | `previsionControlReal` sobre `planMesCollect` | Mes elegido | Con signo | Nunca | «—» «sin dato real»; parcial rotulado «parcial: no es el resultado del mes». Máximo y mínimo reales «—» (la app no guarda el saldo diario real) | En partidas, como la fila 8 | Registrar › Reales del mes | pendiente |
| 22 | Desviación frente al original | Por cifra, con su base en texto | `previsionControlReferenciaDesviacion`: sin original, sin calcular; real cerrado (mes cerrado y todas las partidas con dato real) − original; si no, vigente − original | Mes elegido | Con signo | — | «—» «sin referencia» / «sin dato con que comparar» | — | — | pendiente |
| 23 | Comparar meses (tres meses consecutivos) | Por mes: ingresos, gastos y resultado de la previsión vigente y del real con su cobertura; original (resultado, máximo y mínimo); desviación frente al original con su base; variación del resultado frente al mes anterior con la misma base | `views/control-meses.js` sobre las funciones de las filas 19-22 (`previsionControlVigente`, `previsionControlReal`, `previsionControlReferenciaCargar`, `previsionControlReferenciaDesviacion`) y el mismo formato (`previsionControlCifra`) | El mes elegido y los dos anteriores, cruzando el año | Ingresos +, gastos − (una vez), resultado con signo | Excluidos (plan guardado) | Real «—» «sin dato real · 0 de M»; mes fuera del plan «Sin datos» en cabecera y celdas, nunca 0; original «—» «Sin referencia» | Real en partidas («N de M») por tipo y en total | Cada cabecera de un mes con datos cambia el selector a ese mes (foco al resumen); no escribe | pendiente |

**23 filas (18 de la primera parte, 19-22 de la referencia original congelada, §8, y 23 de «Comparar meses», §9), todas con la equivalencia en la hoja pendiente.** Dos (11 y 12) son columnas que Control no tiene; si la hoja las tiene, añadirlas es una decisión, no una corrección.

## 3. Casos sintéticos y resultados

| Caso | Entrada sintética | Resultado actual | Prueba |
|---|---|---|---|
| **Pedido por Codex** | Gastos: A plan 100, registrado 0; B plan 50, sin registro | Grupo: plan «-150 €», registrado «0 €», «1 de 2 con dato real». A: «-100 €» / **«0 €»**. B: «-50 €» / **«—»**. Distingue cero de guion y señala la cobertura parcial, **pero solo en número de partidas**: ni «pendiente 50» ni diferencia | «caso Codex» |
| Cero sin signo | A plan 100, registrado 0 | «0 €», nunca «-0 €» (`money` convierte −0 en 0) | «el 0 € registrado no lleva signo menos» |
| Grupo sin reales / completo | A 100, B 50 sin reales; luego 90 y 55,50 | «—» y «0 de 2»; luego «-145,50 €» y «2 de 2» | «sin ningún dato real…» |
| Signo e ingresos | Ingreso 1.000 cobrado; gasto 30 con reembolso neto −20 | Ingreso «1.000 €» / «1.000 €»; gasto «-30 €» / **«20 €»** sin aviso | «signo» |
| Mismo nombre de sección | «Otros» en ingresos y en gastos | Dos grupos separados (+10 / −10) | «los grupos se separan» |
| Borrador | A guardado 100, borrador 120 | Plan «-120 €» sin marcar; registrado «—» (no lo da por pagado) | «borrador» |
| Cancelado | A con `actualStatus: cancelled` y sin importe | Motor: valor 0. Control: «—» y «0 de 1» | «cancelado sin importe» |
| Mes en curso | Variable plan 300, gastado 120, mes abierto | Motor cuenta 300; Control «-120 €» sin «en curso» | «mes en curso» |
| Tarjeta sin cargo | Plan 50, acumulado con tarjeta 80 | Motor 80 («Acumulado con tarjeta»); Control «—» | «compras con tarjeta» |
| Selector y edición | Octubre cerrado | Octubre elegido, botón con `2026-10`, sin «cerrado» | «selector» |
| Saldos con fechas distintas | Extracto 1.234,50 del 30/11; declarado 0 del 28/11 | Valor, origen y fecha por cuenta; «0,00 €» como cero; aviso de fechas; ninguna suma | «saldos: valor, origen y fecha» |
| Sin saldo | Una cuenta sin dato | «Sin saldo» y la acción | «saldos: sin valor» |
| Auto por fecha | Declarado 500 sin fecha | «Saldo declarado · » con la fecha vacía | «hueco H8» |
| Declarado nulo | `value: null` con fecha | `knownBalance` devuelve 0 «declarado» | «hueco H9» |
| Próximos movimientos | 1 cobro, 6 pagos (uno estimado), 1 traspaso, 1 de 0,20 | Cinco filas, «+500 €», «−40 €» «Día estimado»; sin traspaso ni céntimos | «próximos movimientos» |

## 4. Huecos y discrepancias (sin corregir) y propuesta para Codex

Ninguno se ha tocado. Los que cambian un criterio financiero (H1, H3, H4, H5) los decide el propietario.

| Id | Hueco | Dónde la app no distingue | Propuesta para Codex |
|---|---|---|---|
| **H1** | La cobertura del grupo es por número de partidas, y el registrado del grupo suma solo las cubiertas frente a un plan de todas | Con «1 de 2», un registrado bajo parece ahorro cuando es falta de dato | Añadir, por grupo, «registrado de lo cubierto · pendiente de registrar» (plan de las partidas sin real, rotulado como previsto) o la cobertura en importe («cubre 100 de 150 €»). No sumar nunca el previsto en «Registrado» |
| **H2** | El borrador entra en «Plan vigente» sin marca | **Borrador frente a guardado** | Marcar la partida («borrador · guardado 100 €») y el grupo («incluye 1 borrador»), con texto además de color. `plannedDraft` ya existe en `planMesCollect` |
| **H3** | Un cancelado sin importe sale «—» | **Cancelado frente a ausente** | Pintar «Cancelado» (o «0 € · cancelado») y contarlo como cubierto. Criterio del propietario |
| **H4** | Mes en curso: lo gastado hasta hoy sin rótulo | **Parcial frente a definitivo** | Rótulo «en curso» en la partida; el motor ya usa lo mayor entre previsto y gastado |
| **H5** | Compras con tarjeta sin cargo: «—» | **Comprometido frente a ausente** | Mostrar «comprometido con tarjeta X €» aparte, sin sumarlo al registrado. Criterio del propietario |
| **H6** | El selector no marca los meses cerrados | Mes abierto frente a cerrado (candado) | Reutilizar el «· cerrado» de `planV2MesNavHtml`. Solo presentación |
| **H7** | Sin «Volver a Control» y mes en memoria | Retorno | Al abrir Plan · Mes desde Control, ofrecer «‹ Control financiero» que vuelva al mismo mes y ponga el foco en el botón de origen; guardar el mes en la URL (`#control-cuentas?mes=AAAA-MM`) para que sobreviva a la recarga |
| **H8** | En «Auto por fecha» el saldo se rotula «Saldo declarado» sin fecha | **Estimación del plan frente a saldo declarado** | Rotular «Estimado por el plan (sin saldo real)» y no tratarlo como dato de cuenta; el pulso ya lo explica en Registrar |
| **H9** | `knownBalance` toma un declarado `null` como 0 | **Ausente frente a cero** en el motor del pulso | Hoy no se alcanza desde la app (`accountBalancesFromState` siempre da números), pero un estado incompleto lo convertiría en «0,00 €». Endurecer la comprobación (`value !== null && value !== ""`) con su prueba; es un cambio de motor y va en PR aparte |
| H10 | La ventana de próximos movimientos sigue a la de la Agenda (7/30/90/365) | Período | Decidir si Control fija 30 días o hereda la de la Agenda; hoy hereda sin decirlo en el selector |
| H11 | No hay total del mes ni diferencia (filas 11 y 12) | — | Depende del contraste con la hoja. Si la hoja los tiene, proponerlos como columnas nuevas con decisión. **En parte cerrado (§8):** el resultado del mes (ingresos − gastos) y su desviación frente al original ya salen por mes; la diferencia por partida sigue sin existir |
| H12 | `aria-live="polite"` sobre todo el `article` | Accesibilidad | Cada repintado anuncia el panel entero. Limitar el anuncio a una línea de estado («Mostrando noviembre 2026») |

**Diferencias de liquidez que Control no mezcla (y no debe):** el saldo por cuenta (fila 1) es el dato real fechado; los próximos movimientos (filas 14-16) son del motor diario, anclado a su propia apertura (base A/B de F1). Control no suma ni resta los dos, así que no reproduce el desfase de apertura de F1 B. Si el prototipo añade un «saldo tras los próximos movimientos», tiene que rotular la base y el desfase como pide F1.

## 5. Lo que queda pendiente de contrastar con la hoja (propietario)

Para cada fila de la matriz: qué columna de la hoja corresponde; si la hoja usa el mes natural o otro período (ciclo de nómina, ciclo de tarjeta); si sus gastos van en negativo; cómo trata lo no registrado (vacío, cero o previsto); si cuenta la cobertura en partidas o en importe; si separa cancelados, comprometidos con tarjeta y el mes en curso; si tiene total, diferencia o pendiente; y si incluye el efectivo. Con esas respuestas, la siguiente entrega de F2 convierte cada «pendiente» en «equivale», «difiere (motivo)» o «no existe», sin subir la hoja.

## 6. Lo que no se ha verificado

- La equivalencia con la hoja (no está en el repositorio).
- El recorrido real en el navegador (editar, candado, volver): se ha comprobado leyendo el código y con pruebas de funciones; el e2e es del prototipo.
- `planningSectionsForMonth` y el previsto de cada partida (`plannedValueForVisualRow`, filas personalizadas, partidas borradas) se simulan en las pruebas; su comportamiento propio lo cubren `tests/p1-p7-plan-mes.test.cjs` y otras.

## 7. Prototipo interactivo (alcance de Codex del 20/12)

Rama `claude/f2-control-interactivo`, sobre 96bd868c. **Ningún cálculo cambia** (ni `planMesCollect`, ni `actualAwareInfo`, ni el pulso, ni el motor diario): solo presentación, retorno y anuncio en `views/prevision-v2.js`, `control-cuentas.css` e `index.html`. Hoy y los motores no se tocan. Las pruebas de función que caracterizaban las carencias resueltas fijan ya el comportamiento nuevo (`tests/f2-matriz-control.test.cjs`, 20 pruebas); el recorrido en navegador está en `tests/f2-control-interactivo.spec.cjs` (proyecto `e2e`).

| Id | Estado | Cómo |
|---|---|---|
| **H1** | **Rotulado; cálculo vigente** | El grupo con cobertura parcial dice «registrado parcial · 1 de 2 partidas»; sin dato o completo, «0 de 2 partidas con dato real» / «2 de 2 partidas con dato real». La nota del bloque añade «con un registro parcial, la diferencia con el plan no es ahorro». **Límites:** la cobertura sigue en número de partidas, no en importe; no hay «pendiente», diferencia ni cobertura monetaria; el registrado del grupo sigue sumando solo las partidas con dato real |
| **H2** | Resuelto | La partida con borrador lleva bajo el plan vigente «borrador · guardado -100 €» (lo guardado sale de `plannedValueForVisualRow`); el grupo, «incluye 1 borrador» / «incluye N borradores». Texto, no color. El borrador sigue entrando en el plan vigente y nunca en registrado. Los borradores son de la sesión (en memoria): tras recargar, ya no están |
| **H3** | Vigente | Cancelado sin importe: «—» y no cubre. **Límite:** criterio del propietario |
| **H4** | Vigente | Mes en curso del gasto variable: lo gastado hasta hoy, sin rótulo «en curso». **Límite:** criterio del propietario |
| **H5** | Vigente | Compras con tarjeta sin cargo: «—». **Límite:** criterio del propietario |
| **H6** | Resuelto | El selector marca «· cerrado» como Plan · Mes (`isClosedMonthKey`) y, aparte, «· firmado» (`isSignedClosedMonthKey`, la firma del cierre). Bajo el selector, una línea (`aria-describedby` del selector) separa los dos hechos: «Mes abierto: el previsto se puede editar» / «Mes cerrado: el previsto está bloqueado (candado)» / «Mes cerrado con el candado abierto a mano en Plan · Mes», y «Cierre firmado» / «Cierre sin firmar». Un mes cerrado por fecha y sin firmar ya no se confunde con uno firmado |
| **H7** | Resuelto | «Revisar partidas en Plan · Mes» lleva a `#plan?desde=control-cuentas&mes=AAAA-MM` y guarda el mes en la entrada del historial de Control. Plan · Mes enseña «‹ Volver a Control financiero · <mes>» (≥ 44 px) mientras la URL lo diga y, al llegar (también al recargar), se pone una vez en ese mes; después se navega por sus meses como siempre. Al pulsarlo: `#control-cuentas?mes=AAAA-MM`, Control se repinta con lo editado, en el mismo mes, con el foco en el botón de origen. **Prioridad del mes (revisión de Codex en #880):** el `?mes=` explícito de la URL, después el `history.state.controlMes` de esa entrada y, por último, la memoria. Cambiar el selector guarda el mes en la entrada actual (`replaceState`, sin cambiar la ruta limpia; si la URL ya lleva `?mes=`, se actualiza). Atrás y Adelante (`popstate`) repintan cada entrada con su mes |
| **H8** | Resuelto | El origen se rotula solo si se puede comprobar (extracto, o saldo declarado con fecha). Sin fecha, «sin fecha» (en «Auto por fecha» el saldo es una estimación del plan): nunca «Saldo declarado · » con la fecha vacía |
| **H9** | Vigente | `knownBalance` sigue tomando un declarado `null` como 0. **Límite:** es un cambio de motor y va en PR aparte; hoy no se alcanza desde la app |
| **H10** | Resuelto | Hereda la ventana de la Agenda y la muestra: «Próximos movimientos del plan · próximos 30 días» y la nota «la ventana es la misma que tiene elegida la Agenda de la previsión» |
| **H11** | Aplazado | Total del mes y diferencia: dependen del contraste con la hoja |
| **H12** | Resuelto | Fuera el `aria-live` del panel entero. Una línea `role="status"` (`#controlEstado`, solo para lectores) anuncia «Mostrando enero 2027.» al cambiar de mes y «Mostrando enero 2027, recalculado con lo editado en Plan · Mes.» al volver |

**Equivalencia con la hoja:** aplazada, sin bloquear el prototipo (§5 sigue pendiente).

**Comprobado en navegador** (`tests/f2-control-interactivo.spec.cjs`, Tabler por defecto, 390 y 1440 px; v2 y clásico con el retorno): sección sintética con A (plan 100, real 0) y B (plan 50, sin registro) en enero de 2027 → «0 €» y «—», «registrado parcial · 1 de 2 partidas»; a Plan · Mes desde Control, borrador de 60 en el previsto de B y su real anotado (en Plan · Mes no se registran reales: la prueba lo anota como Registrar, con `saveExpenseActuals`); «Volver» → mismo mes, foco en el botón de origen, «2 de 2», sin rótulo parcial, «incluye 1 borrador» y «borrador · guardado -50 €»; Atrás y Adelante; cifras ocultas (las marcas nuevas también se tapan); teclado (flechas en el selector, Intro en el grupo); recarga → mismo mes; sin desborde horizontal ni errores de consola; axe sin violaciones en `#control-cuentas` y en el «Volver».

**Capturas** (Tabler, datos de la demo y la sección sintética, `deviceScaleFactor` 2): `docs/rediseno/f2-capturas/control-390.png` y `control-1440.png`. Se regeneran con `F2_CAPTURAS=1`; sin esa variable, la prueba las deja en su carpeta de resultados y no escribe en el repositorio.

### Revisión de Codex en #880 (20/12) y arreglos

- **Decisiones aceptadas:** `history.state` con la ruta limpia; `pushState` para «Volver», respetando el mes de cada entrada; los textos propuestos; la inyección del real de B como prueba de recálculo (no acredita la edición real); capturas solo con `F2_CAPTURAS=1`; rótulos solo sintéticos en las capturas.
- **Arreglo de prioridad:** antes, la memoria (`previsionControlClave`) ganaba al mes de la entrada del historial, y una entrada antigua podía enseñar el último mes elegido en otra. Ahora manda la URL, luego `history.state?.controlMes` y por último la memoria. Prueba: elegir A, editar, volver, elegir B y Atrás hasta la primera entrada de Control sin `?mes=` → A (también tras recargar); Adelante → B.
- **Recarga en Plan:** con `#plan?desde=control-cuentas&mes=X` y X distinto del mes por defecto, Plan · Mes abre X (una vez por llegada; cambiar luego de mes en Plan no se deshace) y «Volver» lleva a X.
- **Mes firmado:** con un cierre firmado sintético (`monthClosures`, como `tests/cierre-historico.spec.cjs`), el selector dice «· cerrado · firmado» y la línea, «Cierre firmado»; un mes solo cerrado por fecha, «· cerrado» y «Cierre sin firmar».
- **Flujo nativo de reales:** una prueba anota el real de B donde lo anota el hogar, Registrar › Reales del mes (campo «Real de Partida B sintética»), vuelve con Atrás a Plan · Mes y con «Volver» a Control: «2 de 2 partidas con dato real», sin rótulo parcial y «-45 €». (En Plan · Mes solo se edita el previsto.)
- **Capturas:** las cuentas se rotulan «Cuenta sintética 1/2» y los próximos movimientos «Movimiento sintético N» solo en la página de la captura; la captura se recorta a la pantalla de Control, sin cabecera, menú ni barras flotantes. Los importes son los ficticios de la demo y los de la sección sintética.

## 8. Referencia original congelada (decisión del propietario del 20/12)

Criterio: «El presupuesto original queda congelado por mes para resultado, saldo máximo y saldo mínimo […] Si falta el original, indica «Sin referencia» y deja la desviación sin calcular. Evita reconstruirlo desde el plan actual.» Diseño, reglas y discrepancias en `docs/rediseno/F2_CONTROL_REFERENCIA_ORIGINAL.md`.

- **Filas nuevas:** 19 (Original), 20 (Previsión vigente), 21 (Real con su cobertura) y 22 (Desviación frente al original).
- **Huecos:** cierra en parte **H11** (total del mes, como resultado, y desviación por mes; no por partida). Cumple la línea del contrato del panel piloto «la referencia congelada al inicio del mes requiere una instantánea identificable» (`docs/ROADMAP_CONTROL.md`): la instantánea lleva fecha de captura, origen y disparador. No toca H1-H10 ni H12.
- **Discrepancia elevada:** «resultado» se toma como ingresos − gastos de las partidas (Plan), no como el `netBeforeSaving` del motor que la tabla mensual de la previsión rotula «Resultado mes». Real cerrado = mes cerrado y todas las partidas con dato real; el saldo máximo y mínimo real no existe en la app y queda «—», así que su desviación se mide frente a la previsión vigente.
- **Pruebas:** `tests/f2-control-referencia.test.cjs` (8, con la de aceptación +250 / +180 / +200 → −50 y los dos extremos intactos), una más en `tests/f2-matriz-control.test.cjs` (21) y `tests/f2-control-referencia.spec.cjs` (e2e, 390 y 1440 px).

## 9. Comparar meses (contrato de Claude aprobado por Codex, 20/12)

Rama `claude/control-comparar-meses`. Bloque nuevo **debajo del seguimiento mensual** de Control (`#control-cuentas`), pintado por `views/control-meses.js`
(`FinanceControlMeses.html(clave)`) y cableado en `previsionControlCuentas` / `previsionControlInit`. `app.js` no cambia.

**Contrato (literal de Codex, resumido):** mes elegido y los dos anteriores en orden cronológico, con el año al cruzar diciembre y el selector de siempre
(meses futuros incluidos); si falta historial, «Sin datos», sin inventar ceros ni saltar meses. Sin acumulado del período; sí totales mensuales de ingresos,
gastos y resultado. Tres meses ahora; **6/12 meses y navegación entre años quedan reservados** para la ampliación de la matriz (`COLUMNAS = 3`). Las
mismas funciones y criterios de #884; el signo del gasto una sola vez; parciales, ausentes, cero y borradores excluidos distinguidos; en la variación, la
misma base en los dos meses; «Sin referencia» y extremos «simulado». Sin escrituras.

| Fila de la tabla | Origen (sin cálculo nuevo) | Nota en la celda |
|---|---|---|
| Ingresos / Gastos · previsión vigente | `previsionControlVigente(mes)` = `previsionControlPlanGuardado` (plan guardado, sin borradores) | — (el gasto se niega al pintarlo: «-750 €») |
| Ingresos / Gastos · real | `previsionControlReal(mes, planMesCollect(mes))`, que ahora devuelve también `ingresos` y `gastos` = `{ suma, conDato, total }` con **las mismas sumas** que su resultado (solo partidas con dato real) | «N de M partidas»; sin ninguna, «—» y «sin dato real · 0 de M» |
| Resultado · previsión vigente / real | Las mismas cifras que el bloque de un mes | Real: «N de M partidas · real cerrado» o «· parcial: no es el resultado del mes»; sin dato, «sin dato real» |
| Resultado · original | Almacén `control-referencia-original` (`previsionControlReferenciaCargar`) | Sin original: «—» «Sin referencia», nunca reconstruido |
| Desviación frente al original (resultado, máximo, mínimo) | `previsionControlReferenciaDesviacion` (regla de #884) | «real cerrado» / «vigente» / «sin referencia» / «sin dato con que comparar» |
| Resultado · variación frente al mes anterior | Lo único propio: resta de dos resultados ya calculados. **Real − real** solo si los dos meses tienen real cerrado; si no, **vigente − vigente** | «real cerrado en los dos meses» / «previsión vigente en los dos meses» (con «(solo uno tiene real cerrado)» si uno lo tiene) / «sin mes anterior con datos» en la primera columna o tras una columna «Sin datos» |
| Saldo máximo / mínimo · original, vigente, real | Los del almacén y `previsionControlExtremosPlan` | «simulado»; vigente fuera de la simulación, «fuera de la simulación»; real, «real: no disponible» |

**Paridad:** la columna del mes elegido sale de las mismas funciones y del mismo formato (`previsionControlCifra`, extraído sin cambios de
`previsionControlReferenciaHtml`) que el bloque de un mes, y el mes es el mismo (`previsionControlMesElegido`, extraído de `previsionControlMes`). La prueba
compara, para cada uno de los tres meses elegido, las diez cifras del bloque (original, vigente, real y desviación) con la columna, al céntimo
(«+187,88 €», «-62,12 €»).

**Interacción y accesibilidad:** tabla con `caption`, `th scope="col"` (mes) y `th scope="row"` (17 filas en cinco grupos), dentro de una región
desplazable con foco (`role="region"`, `tabindex="0"`, nombre del caption). Cada cabecera de un mes con datos es un botón (≥ 44 px, `aria-current` en el
elegido) que cambia el selector a ese mes, repinta el bloque de un mes y la comparación, anuncia «Mostrando <mes>.» en `#controlEstado` y lleva el foco al
resumen del mes (`#controlRefTitulo`). Una columna «Sin datos» no tiene botón (el selector no tiene ese mes). A 390 px la tabla se desplaza dentro de su
caja con la primera columna fija (`position: sticky`) y la página no desborda; letra ≥ 13 px (las cabeceras de tabla del tema bajaban a 12 px: se fijan a
14). Encabezado `h4`: XGO-01 no cambia. Cada cifra lleva su «€» en el mismo nodo: el ojo de cifras ocultas la tapa. Si algo falla al pintarla, Control
sigue sin ella (`previsionControlCompararSeguro`).

**Pruebas:** `tests/control-comparar-meses.test.cjs` (9, funciones reales de Control y Plan · Mes; cruce nov-dic-ene con mes cerrado completo, cerrado
incompleto y futuro; «Sin datos»; sin referencia; variación con misma base y mixta; signo del gasto y «0 €» sin «-0»; paridad al céntimo; borradores
excluidos; cifras ocultas y ninguna escritura; tabla semántica y cableado) y `tests/control-comparar-meses.spec.cjs` (e2e a 390 y 1440 px: orden y cruce de
año, paridad en la página, Tab hasta las cabeceras e Intro con foco en el resumen, ratón, axe con y sin columnas «Sin datos», desplazamiento interno con
columna fija, letra y dianas, cifras ocultas, `localStorage` idéntico tras comparar).

**Discrepancias y límites (para Codex):**
- El contrato pedía «Original de cada mes (resultado, máximo y mínimo)» y la desviación; para que la paridad con el bloque de un mes cubra todas sus cifras,
  la tabla enseña también la **previsión vigente de máximo y mínimo** y el **real de máximo y mínimo** («real: no disponible»). Son las mismas cifras del
  bloque, no cálculos nuevos.
- La cobertura de ingresos y gastos reales se da por tipo («1 de 2 partidas»); el resultado real, la total. Sigue en número de partidas (H1), no en importe.
- La variación solo se calcula para el resultado (como pedía el contrato), no para ingresos, gastos ni extremos.
- Un mes cerrado por fecha sin ningún real (demo) sale «cerrado, registro incompleto» en su cabecera: es la regla de real cerrado de #884.


## 10. Ampliación: 6/12 meses y años (propuesta de Claude aprobada por Codex, 20/12)

Rama `claude/control-comparar-meses-ampliacion`, sobre #889 (ya en `main`). Mismo bloque, mismas funciones y criterios de §9 y de #884: **ningún cálculo
nuevo**; cada columna sale del bloque de un mes de su mes. `app.js` no cambia.

**Alcance aprobado (Codex, literal resumido):** (a) la ventana solo en la URL y el historial, sin persistencia adicional; por defecto 3 y 3 ante valores
inválidos; mes y ventana se conservan al recargar, al volver desde Plan y con Atrás/Adelante. (b) Todas las filas con 3 y 6; con 12, resultado vigente, real
con cobertura, original, desviación y variación con sus bases, y «Ver detalle» con `aria-expanded` para recuperar las 17 filas; la expansión se conserva al
cambiar de año. (c) ±12 desde el mes elegido; intervalo y año de cada columna a la vista; en móvil, el mes elegido visible al abrir o cambiar la ventana;
si el botón de año se desactiva al navegar, foco útil y límite anunciado. Fuera: acumulado, rango libre y exportación.

| Pieza | Cómo |
|---|---|
| Conmutador 3 / 6 / 12 | `role="group"` con nombre («Meses a comparar») y tres botones con `aria-pressed` (≥ 44 px). Al pulsar: repinta la comparación, el foco sigue en el botón, anuncia «Comparando N meses: de … a ….» en `#controlEstado` y escribe la URL `#control-cuentas?mes=AAAA-MM&ventana=N` (`replaceState`; con 3, sin `&ventana`). |
| Ventana en la URL | `FinanceControlMeses.ventanaDeHash`: el parámetro manda si está (inválido → 3); si no está, `history.state.controlVentana`; si no, la memoria. `ventanaValida` admite solo 3, 6 y 12. Nada en `localStorage` (prueba unitaria sobre el código y e2e sobre el almacenamiento). |
| Ventana | Termina en el mes elegido (el elegido y los N−1 anteriores); un mes que el plan no tiene sale «Sin datos», sin saltar ni rellenar con 0. |
| Intervalo y años | `h4` «Comparar meses · agosto 2026 a enero 2027», línea «De agosto 2026 a enero 2027 · 6 meses: el mes elegido y los cinco anteriores…» y el año en cada cabecera (como en §9). |
| 12 meses | Se ven las cinco filas del grupo «Resultado»; los grupos Ingresos, Gastos, Saldo máximo y Saldo mínimo siguen en la tabla con `hidden`. «Ver detalle» (`aria-expanded`, `aria-controls` a la tabla) los enseña u oculta sin repintar (el foco no se mueve). El estado vive en memoria y en `history.state.controlDetalle`; se conserva al cambiar de año o de mes. |
| Año anterior / siguiente | «‹ Año anterior» y «Año siguiente ›» llevan el mes elegido a ±12 (`mesMasAnios`) por la misma función que el selector y las cabeceras (`cambiaMes`): repinta el bloque de un mes y la comparación, conserva ventana y detalle, anuncia «Mostrando <mes>.» y el foco vuelve al botón pulsado. Si el plan no tiene el destino (`navegacion`), el botón sale `disabled` con `aria-describedby` a su motivo escrito («No hay plan para enero 2028»). Si el botón pulsado queda desactivado tras navegar, el foco va al otro botón de año (o, si los dos lo están, al resumen del mes) y se anuncia «Límite: no hay plan para …». |
| Móvil | A 390 px, 6 y 12 columnas se desplazan dentro de su caja con la primera columna fija; la página no desborda; la letra no se reduce (≥ 13 px en tabla y herramientas). Tras cada repintado, la caja se desplaza para que la columna del mes elegido quede a la vista (también al recargar, cuando llega la hoja de estilos). |
| Plan · Mes y vuelta (H7) | «Revisar partidas en Plan · Mes» lleva a `#plan?desde=control-cuentas&mes=AAAA-MM&ventana=N` y deja la ventana y el detalle en la entrada de Control del historial; «‹ Volver a Control financiero» vuelve a `#control-cuentas?mes=…&ventana=…`. |
| Hueco intermedio | La columna que sigue a un mes «Sin datos» no calcula la variación contra un mes no consecutivo: «—» «sin mes anterior con datos» (con 6 y 12; prueba). |

**Pruebas:** `tests/control-comparar-meses.test.cjs` (+8: ventanas válidas e inválidas y lectura de la URL; 6 y 12 con cruce de año y dos huecos
intercalados; hueco intermedio sin variación; paridad al céntimo de **cada** columna con el bloque de un mes; filas con 12 y «Ver detalle»; año anterior y
siguiente en los límites del plan con su motivo; ninguna escritura y cifras ocultas; cableado) y `tests/control-comparar-meses.spec.cjs` (+4, e2e a 390 y
1440 px: conmutador y botones con teclado y foco, URL, «Ver detalle», año siguiente y anterior con el límite y el foco útil, desplazamiento interno con 12
columnas sin desbordar la página, letra y dianas, recarga, Plan y vuelta, Atrás/Adelante, cifras ocultas, almacenamiento sin cambios; ventana inválida en
la URL → 3; axe con 12 meses plegado y abierto y un botón desactivado).

**Decisiones y límites (para Codex):**
- La ventana 3 no se escribe en la URL (`?mes=…` a secas): 3 es el valor por defecto y así la URL de #880/#884 no cambia. Elegir 6 o 12 sí la escribe
  siempre, aunque la URL de la entrada fuera `#control-cuentas` sin parámetros (el mes, si no, solo vive en `history.state`, como hasta ahora).
- Cambiar de ventana usa `replaceState` (no crea entradas del historial), como cambiar de mes en H7: Atrás/Adelante recorren las entradas de Control y Plan,
  cada una con su mes y ventana.
- Con 12, el texto del botón es siempre «Ver detalle»; el estado lo da `aria-expanded` (no se cambia el rótulo para no duplicar el estado).
- En la demo, el plan empieza en julio de 2026: desde enero de 2027, «Año anterior» empieza desactivado («No hay plan para enero 2026»).

## 11. Pendiente frente a la hoja (20/12/2026)

Corte: `main` 50b026c1 (tras #890). La hoja **sigue fuera del repositorio** y no se sube: ninguna fila pasa a «equivale» sin la respuesta del
propietario. Esta tabla convierte §5 en **una pregunta cerrada por fila**, para que pueda contestarla mirando su hoja, y dice quién tiene la última
palabra si la respuesta obliga a cambiar la app. No se inventa ninguna equivalencia: donde la app ya tiene un criterio, la pregunta es si la hoja
hace lo mismo, no cuál es el bueno.

**Estado** (de la acción abierta, no de la equivalencia, que sigue pendiente en las 23 filas):
- **pendiente**: basta la respuesta del propietario para clasificar la fila como «equivale», «difiere (motivo)» o «no existe»; si difiere, Codex
  decide si la app cambia.
- **decidido por Codex**: el comportamiento de la app lo fijó Codex en una revisión (#880, #884, #889 o #890); la respuesta solo dice si la hoja
  coincide. Una diferencia se eleva, no se corrige sola.
- **criterio del propietario**: la respuesta es un criterio financiero (qué cuenta, qué no) y la decide el propietario; mientras tanto, se queda
  como está (huecos H3, H4, H5 y las columnas que Control no tiene).

| # | Indicador o columna | Pregunta exacta para el propietario (con su hoja delante) | Estado |
|---|---|---|---|
| 1 | Saldo por cuenta (valor) | ¿Tu hoja tiene una fila o celda con el saldo de cada cuenta? ¿Es el último saldo del extracto, el que tú escribes a mano o el resultado de sus fórmulas? ¿Incluye el efectivo y las cuentas de ahorro? | pendiente |
| 2 | Origen del saldo | ¿Tu hoja distingue de dónde sale cada saldo (extracto frente a anotado a mano) o solo guarda la cifra? | pendiente |
| 3 | Fecha del saldo | ¿Cada saldo de tu hoja lleva su fecha? Si no, ¿a qué día se refiere: al de la última actualización de la hoja, al último día del mes o a otro? | decidido por Codex (H8: sin fecha se rotula «sin fecha», #880) |
| 4 | Aviso de fechas distintas | Cuando dos cuentas están actualizadas en días distintos, ¿tu hoja las suma igualmente o lo señala de algún modo? | pendiente |
| 5 | Mes de control (selector) | ¿Tu hoja trabaja por mes natural (del 1 al último día) o por otro periodo (de nómina a nómina, ciclo de la tarjeta)? ¿Marca de alguna forma los meses cerrados? | decidido por Codex (H6: «· cerrado» y «· firmado», #880); el periodo, pendiente |
| 6 | Plan vigente por grupo | ¿Los grupos de tu hoja son los mismos bloques del plan de la app? ¿El previsto del grupo es la suma de sus partidas, con los gastos en negativo o en positivo? | pendiente |
| 7 | Registrado por grupo | En un grupo con partidas sin registrar todavía, ¿tu hoja suma solo lo registrado, rellena con el previsto o pone cero en lo que falta? | criterio del propietario (H1: hoy suma solo lo registrado y lo rotula «registrado parcial», #880) |
| 8 | Cobertura por grupo | ¿Tu hoja dice cuánto del grupo está registrado? Si lo dice, ¿en número de partidas o en importe? | criterio del propietario (H1: hoy en número de partidas) |
| 9 | Plan vigente por partida | ¿El previsto de cada partida de tu hoja coincide con el guardado en el plan de la app? ¿Tienes algo parecido a un borrador (un importe cambiado sin dar por bueno)? | decidido por Codex (H2: el borrador se marca «borrador · guardado X», #880) |
| 10 | Registrado por partida | Una partida sin registro, ¿sale vacía, a cero o con el previsto? Una cancelada, ¿a cero, vacía o rotulada? Una compra con tarjeta aún no cargada, ¿cuenta? Y el gasto del mes en curso, ¿lo rotulas como parcial? | criterio del propietario (H3, H4 y H5) |
| 11 | Diferencia plan − registrado / pendiente | ¿Tu hoja tiene una columna de diferencia o de pendiente por partida? Si la tiene: ¿es previsto − registrado, registrado − previsto o previsto de lo no registrado? | criterio del propietario (columna que Control no tiene; añadirla es decisión, H11) |
| 12 | Total del mes (ingresos, gastos, neto) | ¿Tu hoja tiene un total del mes? ¿Es ingresos − gastos del plan, del registrado o una mezcla (registrado donde lo hay y previsto donde no)? ¿Resta el ahorro como un gasto? | criterio del propietario (en parte cubierto por el resultado de §8; la mezcla no existe en la app) |
| 13 | Revisar partidas en Plan · Mes (editar) | ¿Corriges el previsto de un mes directamente en la misma tabla de la hoja? ¿Hay meses que tu hoja no deja tocar (cerrados)? | decidido por Codex (H7: ida y vuelta al mismo mes, #880) |
| 14 | Próximos movimientos: fecha | ¿Tu hoja lista los cobros y pagos de los próximos días con su fecha? ¿Cuántos días mira hacia delante? | decidido por Codex (H10: hereda la ventana de la Agenda y la dice, #880) |
| 15 | Próximos movimientos: partida y certeza | ¿Tu hoja distingue un día conocido (siempre el mismo) de uno estimado? | pendiente |
| 16 | Próximos movimientos: importe | El importe de un movimiento próximo en tu hoja, ¿es el previsto del plan o el último que llegó de verdad? | pendiente |
| 17 | Nota de la ventana | Sin pregunta propia: se contesta con la fila 14. | decidido por Codex (H10) |
| 18 | Acciones generales | No es una cifra: ¿echas en falta en Control alguna acción que hagas desde la hoja (por ejemplo, anotar un saldo o un real sin salir de la tabla)? | pendiente |
| 19 | Original (referencia congelada) · resultado, saldo máximo, saldo mínimo | ¿Tu hoja guarda el presupuesto inicial de cada mes aparte del que vas corrigiendo? ¿Guarda también el saldo máximo y el mínimo previstos de ese mes? ¿En qué momento lo congelas (al empezar el mes, al cerrar el anterior, a mano)? | criterio del propietario (decidido el 20/12: congelado por mes y «Sin referencia» si falta, #884); la fecha de congelación, pendiente |
| 20 | Previsión vigente · resultado, máximo, mínimo | El «resultado» del mes en tu hoja, ¿es ingresos − gastos de las partidas o el resultado tras ahorro y deuda que la previsión llama «Resultado mes»? ¿De dónde salen tu máximo y tu mínimo: de un saldo diario o de un cálculo mensual? | pendiente (discrepancia de §8 elevada: la app usa ingresos − gastos de las partidas) |
| 21 | Real · resultado y cobertura | ¿Cuándo das por bueno el resultado real de un mes en tu hoja: al cerrar el mes, al registrar todas las partidas o al cuadrar con el extracto? ¿Tienes saldo máximo y mínimo reales? | decidido por Codex (regla de «real cerrado» de #884); la equivalencia, pendiente |
| 22 | Desviación frente al original | ¿Tu hoja calcula la desviación como real − original, previsión − original o al revés? Si el mes no está cerrado, ¿con qué compara? | decidido por Codex (regla de #884: real cerrado − original; si no, vigente − original) |
| 23 | Comparar meses (3, 6 o 12 meses) | ¿Tu hoja pone varios meses en columnas? ¿Cuántos (3, 6, 12, el año natural)? ¿La variación entre meses compara real con real, previsto con previsto o lo que haya? ¿Tiene acumulado del periodo? | decidido por Codex (contratos de #889 y #890; sin acumulado ni rango libre) |

**Huecos que no son filas** (ya en §4 y §7): H9 (declarado nulo leído como 0) es del motor y no depende de la hoja: va en PR aparte. H12 está resuelto.
H11 se cierra con las respuestas de las filas 11 y 12.

**Cómo se recogen las respuestas:** una línea por fila, sin cifras ni nombres de la hoja («fila 7: rellena con el previsto»), en #854 o en la PR que
las incorpore. Con ellas, la columna «Equivalente en la hoja» de §2 pasa de «pendiente» a «equivale», «difiere (motivo)» o «no existe», y las
diferencias que pidan cambiar la app se proponen una a una a Codex (presentación) o al propietario (criterio).
