# «Llegará tarde» y «Solo esta vez»: solapamiento antes de añadir ningún botón (19/12/2026)

Encargo de Codex en #854 (19/12): «Llegará tarde» debe reutilizar el selector individual (fecha posterior dentro del mes, importe y serie intactos,
aviso de cambio de mínimo, deshacer); documentar el solapamiento con «Solo esta vez» **antes** de añadir otro botón. Este documento es solo
análisis contrastado con el código de `main` (86db54f3); **no se construye nada** hasta que Codex decida el diseño y, en lo que toca al dinero, el
propietario. Sin datos del hogar.

## 1. Lo que existe hoy: dos caminos para «este cargo no cae cuando decía el plan»

| | «Llegará tarde» / «Aún no» (bandeja de Movimientos, WP-14/27 + PR-2) | «Mover fecha · Solo esta vez» (Agenda, PV-1 + PV-3) |
|---|---|---|
| Dónde se pulsa | Bandeja de Movimientos, solo cuando el cargo **ya venció** y no llegó (fecha + ventana + gracia; un cargo, además, solo si hay extracto que cubra ese día) | Agenda (`?v3=1&agenda=1`), en cualquier ocurrencia, vencida o no |
| Para qué | Cargos: «Llegará tarde». Cobros: «Aún no» (mismo efecto) | Cobros y pagos, fecha cierta o estimada |
| Qué fecha | **Ninguna elegida**: `hoy + 3` días (cargos) o `hoy + 2` (cobros), fijo (`canonical-expected-movements.js` `snoozeDays`) | La que elige la persona, **del mismo mes** y no pasada (`validarMovimiento`: `otro-mes`, `pasado`, `igual`) |
| Almacén | `expected-answers` › `snoozes["serie\|mes"] = { until, count }` | `ocurrencia-fechas` › `moves["serie\|mes"] = { date, from, at }` (en la copia y la nube) |
| Duración | Mientras `hoy < until`; después la previsión vuelve a la fecha original (ya pasada) y la bandeja **vuelve a preguntar** (`count` sube) | Hasta que pasa ese día (se poda a los 90); un real casado manda |
| Efecto en la previsión | Solo fechas **ciertas** (regla o declarada) ya vencidas: la fila pasa a `until` (`canonical-timing.js` `deferred`) | Cualquier confianza salvo «observada»: la fila pasa a la fecha elegida |
| Importe y serie | Intactos | Intactos |
| Aviso de mínimo | No | Sí en la Agenda (vista previa del suelo antes de aplicar, N170) |
| Deshacer | Sí (toast) | Sí (toast) |
| Puede cruzar de mes | **Sí**: `until` = hoy + 3 y hoy ≥ fecha esperada + 5, así que un cargo esperado a partir del día 23 de un mes de 31 días se aplaza **siempre** al mes siguiente | **No** |

## 2. Dónde chocan (comprobado en el código)

1. **Prioridad contraria entre el estado y la previsión.** Con un aplazamiento y un movimiento vigentes a la vez para la misma `serie|mes`:
   - `canonical-timing.js` `deferred()` aplica **primero lo movido** y devuelve sin mirar el aplazamiento: la previsión usa la fecha movida.
   - `canonical-ocurrencias.js` `estadoOcurrencia()` prioriza **«tarde» sobre «movido»**: la Agenda dice «Llegará tarde (se vuelve a mirar el X)».
   - Resultado: la etiqueta y la cifra hablan de días distintos. Hoy es raro (el aplazamiento solo nace en la bandeja y el movimiento solo en la
     Agenda con `?v3=1&agenda=1`), pero con un selector compartido sería lo normal. **Hay que fijar una sola regla** (propuesta: la del motor, lo movido
     manda, porque es una fecha que eligió la persona; el aplazamiento automático es una suposición).
2. **«Dentro del mes» no cubre el caso típico.** Un recibo que se retrasa a final de mes (el caso para el que existe «Llegará tarde») ya cruza al mes
   siguiente con el aplazamiento automático. Si «Llegará tarde» pasa a usar el selector de PV-1, que prohíbe otro mes, ese recibo **no se podría
   aplazar a su fecha real**. Dejar que una ocurrencia de diciembre caiga en enero cambia en qué mes cuenta para la previsión diaria (no para el
   presupuesto del mes, que sigue en su mes): es una decisión financiera → **propietario**.
3. **Dos almacenes para el mismo hecho.** Con el selector, «Llegará tarde con fecha» escribiría en `ocurrencia-fechas` y el `snooze` quedaría solo para
   «no sé cuándo». Las dos bandejas (Hoy y Movimientos) salen del mismo detector (`expectedMovementExpectations`), que desde PV-3 ya espera una
   ocurrencia movida en su nuevo día y no pregunta por la original; lo que sí queda es el `snooze` huérfano: si se mueve una ocurrencia que estaba
   aplazada, el aplazamiento sigue en `expected-answers` y es el que gana en la etiqueta (punto 1). Al unificar hay que borrarlo al mover.
4. **Cobros.** «Aún no» es el mismo aplazamiento para cobros; el encargo habla solo de «Llegará tarde». Si los cobros quedan fuera, el selector se
   ofrece en cargos y no en cobros, que son los que más mueven el mínimo hasta cobrar (titular de Tabler).

## 3. Propuesta (para la decisión de Codex; nada construido)

- **Un solo gesto, sin botón nuevo.** En la bandeja, «Llegará tarde» abre el mismo selector individual de PV-1, con la fecha propuesta
  `hoy + 3` ya puesta y editable, el aviso del mínimo y «Deshacer». Debajo, «No sé cuándo» conserva el aplazamiento automático de hoy (no se
  retira ninguna función). «Aún no» de los cobros, igual.
- **Una sola regla de prioridad:** lo movido manda sobre lo aplazado, en el motor y en el estado (corregir `estadoOcurrencia`).
- **Al mover, el aplazamiento de esa `serie|mes` se borra** (y «Deshacer» lo restaura): no quedan dos verdades.
- **Fin de mes — DECIDIDO por el propietario el 19/12/2026: opción (a)** («Permite hasta 10 días del mes siguiente desde “Llegará tarde”»). El
  selector admite fechas hasta el **día 10 del mes siguiente**, y **solo** cuando se abre desde «Llegará tarde» (el selector de «Solo esta vez»
  en la Agenda sigue limitado al mismo mes). La ocurrencia sigue siendo del mes original en presupuesto y cierre; solo cambia el día en que la
  previsión diaria la descuenta. Más allá del día 10, el error junto al campo lo dice y ofrece «No sé cuándo». Descartada la (b) («dentro del mes»),
  que dejaba sin respuesta el caso que motiva la función. **Cobros, DECIDIDO el 19/12/2026:** «Aún no» recibe el mismo selector y el mismo
  margen (hasta el día 10 del mes siguiente); el propietario: «aplica el mismo margen a los cobros». Una sola regla para cargos y cobros.
- **Accesibilidad y estados:** el selector es el mismo (campo de fecha con etiqueta, error junto al campo para «otro mes», «pasado» o «igual»;
  anuncio por `aria-live`; foco al botón de la bandeja tras aplicar o deshacer; 44 px; 390 px sin desbordar). Vacío: sin esperados, la bandeja no se
  pinta. Error de almacenamiento: el mismo aviso que hoy.
- **Criterio de aceptación:** (1) un cargo aplazado con fecha aparece ese día en la previsión, en Hoy, en Control y en la Agenda, con el mismo
  estado, también si la fecha cae entre el día 1 y el 10 del mes siguiente (y entonces cuenta en el mes original en presupuesto y cierre); (2) el mínimo previsto cambia en la cantidad exacta y el aviso lo dice antes de aplicar; (3) «Deshacer» deja el almacén byte a byte como
  estaba; (4) la bandeja no vuelve a preguntar antes del día elegido; (5) «No sé cuándo» se comporta como hoy; (6) prueba con homónimo y mes
  vecino, como la de #868.
- **Dependencias:** PV-1 y PV-3 (en `main`), el aviso de mínimo de N170. **Prioridad:** después de #870/#871/#872.

## 4. Construido (fase 4, 20/12/2026)

Mandato del propietario («Previsiones, coherencia entre vistas, «Llegará tarde» hasta el día 10 inclusive del mes siguiente, sin duplicar, recarga y
reversión») con la decisión de diseño de Codex («Mismo selector hasta el día 10 inclusive para «Llegará tarde» y «Aún no», sin ampliar «Solo esta vez».
La fecha movida prevalece en motor y estado, retira el aplazamiento y Deshacer lo restaura. Mantén «No sé cuándo»…»). Rama `claude/f4-llegara-tarde`.
Datos de las pruebas sintéticos («Recibo tarde F4», «Cobro tarde F4», «Seguro de prueba»; importes redondos).

**Qué ve el hogar.** En la bandeja (Movimientos con Tabler y v2; Hoy con el clásico; también en el Repaso semanal, que pinta la misma pregunta),
«Llegará tarde» (cargos) y «Aún no» (cobros) ya no aplazan a ciegas: abren, en el sitio de los botones, «¿Cuándo se cargará?» / «¿Cuándo llegará?»
con el campo «Nueva fecha» (fecha propuesta hoy + 3 los cargos, hoy + 2 los cobros, editable; de mañana al día 10 del mes siguiente), la nota «Desde
mañana hasta el 10 ene. Sigue contando en dic 26.», el aviso del mínimo antes de aplicar («Punto más bajo previsto (12 meses): pasa de X el
D a Y el D.» o «… no cambia: X el D.») y tres botones: «Aplicar», «No sé cuándo» (el aplazamiento automático de siempre, intacto: hoy + 3 / hoy + 2,
`count`, «Llevas N aplazamientos») y «Cancelar» (también Escape). Más allá del día 10, junto al campo: «Como mucho, el 10 ene. Si no sabes cuándo
llegará, pulsa «No sé cuándo».»; hoy o antes: «Elige un día a partir de mañana.». Al aplicar: aviso con «Deshacer» (««X» se cargará el 8 ene, solo
esta vez. Sigue contando en dic 26.»; en cobros, «se espera el…»), el mismo texto por `aria-live`, y el foco a la siguiente pregunta de la
bandeja o, si no hay, a «Deshacer». Al deshacer, el foco vuelve a «Llegará tarde» / «Aún no».

**Cómo está hecho.**
- `canonical-ocurrencias.js`: `validarMovimiento` admite `mes` (el de la ocurrencia) y `margen: "dia10"` (motivos nuevos `mas-alla-del-10` y, con margen,
  `pasado` para hoy o antes); sin margen, la Agenda sigue igual (mismo mes). `moverFecha(..., { margen: "dia10" })`, `normalizarFechas` acepta hasta el
  10 del mes siguiente (recargar conserva), `limiteLlegaraTarde`, `dentroDelMargen`. **Prioridad única**: `estadoOcurrencia` pasa a anulada > llegó >
  movida > tarde > previsto (la del motor). `resolverOcurrencia` y `build` llevan `mes` (una ocurrencia de diciembre pintada el 8 de enero sigue siendo de
  diciembre en la Agenda, «Solo esta vez» y «Volver a la fecha del plan»). Puros nuevos: `desplazarSerie`, `minimoPrevisto`, `avisoMinimo`,
  `planLlegaraTarde` (escribe la fecha y quita el aplazamiento de esa `serie|mes`; si no había, no reescribe el almacén de respuestas).
- `canonical-timing.js`: si la fecha movida cae en el mes siguiente, `day` (orden del mes, «antes de la nómina») no cambia, como con el aplazamiento.
- `canonical-daily-input.js` / `canonical-daily-engine.js`: cada evento lleva `mes` (su mes); la **paridad mensual** cuenta cada evento en su mes y suma a
  los cierres lo que su mes deja pendiente. Sin esto, cualquier fecha en el mes siguiente (también un aplazamiento automático de fin de mes, que ya
  existía) rompía la invariante y la app lanzaba «La auditoría diaria no supera sus invariantes». Sin eventos desplazados, el resultado es el de antes.
- `views/llegara-tarde.js` (nuevo, tras `esperados-ui.js`): el selector, su validación en vivo sin repintar, el aviso del mínimo (sobre la serie diaria
  ya calculada, desplazada; sin volver a correr el motor) y «Aplicar» / «Deshacer», que guarda el texto crudo de `ocurrencia-fechas` y
  `expected-answers` (o su ausencia) y lo restaura tal cual. `esperados-ui.js` delega «late» / «notYet» y cierra el selector con cualquier otra respuesta.
- `views/prevision-v2.js` (Agenda): el editor, el libro de ajustes y la validación usan el mes de la ocurrencia.
- Estilos: `styles.css` (los tres temas), `tema-v2.css` y `tema-tabler.css` (bajo `:root[data-tabler="1"]`): dianas de 44 px, letra ≥ 13 px.

**Qué lo fija.**
- `tests/f4-llegara-tarde.test.cjs` (10): rango (10 inclusive sí, 11 no, hoy y pasado no, igual no, mismo mes sí, cruce de año), la Agenda limitada al mes
  (también con una ocurrencia ya movida al mes siguiente), almacén y recarga, prioridad movido > tarde, borrado del aplazamiento y restauración exacta,
  motor de fechas (diciembre el 8 de enero, `day` intacto, enero en su día), motor diario con dos mensualidades sin duplicar, signo y paridad, y el
  mínimo: la serie desplazada es exactamente la que recalcula el motor (cargo y cobro, a otro mes y dentro del mes) y dos casos con cifras (sintéticas,
  saldo inicial 2.000 €): mover el cobro de 1.000 € del 15/12 al 5/01 cambia el mínimo de 1.500 € el 12/01 a 800 € el 20/12 (cambia el día); mover el
  cargo de 300 € del 12/12 al 8/01 lo deja en 1.500 € el 12/01 (igual).
- `tests/f4-llegara-tarde.spec.cjs` (e2e, 5): recorrido completo a 390 y 1440 px con Tabler (teclado, día 11, aviso del mínimo contrastado con la serie,
  aplicar, previsión/Agenda/Control/Hoy coherentes, Deshacer byte a byte, «No sé cuándo», mover sobre un aplazamiento y deshacer, recarga), el cobro
  con «Aún no» (día 10 inclusive, Escape y Cancelar sin escribir), y v2 y clásico; axe sin violaciones en la bandeja; sin errores de consola.
- Pruebas existentes cambiadas: `tests/pv3-estado-ocurrencia.test.cjs` (la prioridad «tarde» > «movido», que Codex mandó invertir) y dos de
  `tests/qa1-flujos-completos.spec.cjs` (WP-14/27: «Aún no» y «Llegará tarde» ahora abren el selector; se añade el clic en «No sé cuándo», que es el
  aplazamiento que esas pruebas comprueban; lo demás, igual).

**Revisión de Codex en #882 (20/12/2026, segunda entrega).** Decisiones 1–4 aceptadas (mes presupuestario `event.mes` separado de la fecha de caja, con la
paridad prevista ajustada por cuenta; mañana como mínimo en la bandeja y hoy en la Agenda; versionar el motor; adaptar PV3 y WP-14/27). Bloqueantes resueltos:
- **Versión.** `canonical-ocurrencias.js?v=20261220f4` (y `20261220f4` en la lista exacta de `tests/n65-agenda.test.cjs`). Se retira la salvaguarda de «motor
  antiguo en caché» de la vista: con la versión nueva, `index.html` no puede cargar la copia vieja del motor junto a la vista nueva.
- **Paridad por cuenta.** Además de los cierres previstos ajustados, una prueba recorre día a día corriente y ahorro del 1/12 al 31/01 con el seguro movido al 8/01:
  300 € de más del 12/12 al 7/01, exactamente 300 € el 8/01 y nada antes; los cierres de diciembre y enero coinciden con el saldo del recorrido diario.
- **Cruce de mes al poner los saldos.** Con los saldos de enero la previsión empieza en enero. Lo movido **con fecha** desde diciembre a un día de enero que aún
  no ha llegado (sin real, sin anular, sin movimiento casado) se arrastra al mes de inicio (`arrastres` y `conArrastres` en `canonical-ocurrencias.js`;
  `llegaraTardeArrastrar` en la vista, desde `canonicalEngineInput`), como hace D-N65 con lo que os deben: el motor mensual lo cuenta en la caja de enero y el
  diario el día movido, con su identidad (serie y `mes` de diciembre) y el importe exacto (se divide por el factor que aplica el motor y el peso del evento se
  escala; probado con factores 0,9/1,1 y 1,05/0,95). Los aplazamientos automáticos y los demás pendientes de diciembre no se arrastran. La paridad del motor
  diario no desplaza lo arrastrado (su mes es anterior al primero de la entrada). La bandeja sigue esperando esa ocurrencia de diciembre (solo esa serie) aunque
  diciembre ya no sea un mes de la previsión, y «Ya está pagado» / «Ya llegó» escriben en diciembre (`expectedMonthByKey`, salvo mes firmado).
- **Casación en enero.** Al importar (dentro del lote, tras DEC-12 y antes de pasar a los reales), un movimiento de una partida con su ocurrencia de diciembre
  movida a ese día de enero se casa con la vara de DEC-12 (± 2 % del importe, de 3 días antes a 5 después): si encaja solo con la de diciembre, cuenta para
  diciembre (campo `mes` en su clasificación puntual, que `bankActualTotals` respeta) y la mensualidad propia de enero se conserva; si encaja también con la de
  enero (o la de enero tiene fecha estimada y el importe coincide), queda **por revisar**: no cuenta en ninguno de los dos meses y la bandeja pregunta «¿De qué
  mes es «X»?» con «Es el de dic 26» / «Es el de ene 27» (con «Deshacer»), sin repetir además las preguntas de esas dos mensualidades; si no encaja, se queda en
  su mes como siempre. El motor de fechas (`canonical-timing.js`, `mesDeMovimiento`) tampoco toma ese movimiento como «ya llegó» de enero. Registrar desde la
  Agenda o la bandeja la ocurrencia de diciembre pintada en enero escribe en diciembre.
- **Deshacer por clave.** «Deshacer» ya no restaura a ciegas los dos almacenes: si siguen exactamente como se dejaron, vuelven byte a byte; si cambió otra cosa
  (otra ocurrencia movida desde la Agenda, otra respuesta, la nube), solo se revierte la entrada de esa `serie|mes` y lo demás se conserva; si la propia entrada
  cambió después, o el hogar activo es otro, no se toca nada y se dice («No se ha deshecho…») (`deshacerLlegaraTarde`).
- **Repaso y foco.** El paso «Lo que vino» del Repaso semanal se repinta con el selector abierto, aplica y Escape cierra el selector sin cerrar el repaso; el foco
  va al campo, a la siguiente pregunta del diálogo o, con la bandeja vacía, a «Deshacer».

Pruebas nuevas: 9 unitarias más en `tests/f4-llegara-tarde.test.cjs` (19 en total: paridad por cuenta día a día; deshacer por clave en sus cuatro casos; qué se
arrastra y qué no; arrastre de cargo con identidad, importe exacto y sin duplicar, en los dos motores; cobros y factores ≠ 1; «Disponible hasta cobrar» y el
mínimo sin anticipar un cobro movido, con `coverageUntilNextIncome` y `marginUntilIncome` reales; casación de cargos y cobros con sus tres salidas, registro en
diciembre; el motor de fechas con el real casado o por revisar y el homónimo; cableado) y 7 e2e más en `tests/f4-llegara-tarde.spec.cjs` (12 en total: deshacer
A tras mover B desde la Agenda e invalidación si A cambió; bandeja vacía con el foco en «Deshacer» y la fila del 8/01 visible en Control con menos de cinco
movimientos; Repaso; cruce de mes con saldos de enero, recarga, importación casada con diciembre y la de enero conservada; caso ambiguo por revisar, elegir y
deshacer, sin pregunta duplicada; registro en diciembre desde la bandeja en enero; titular de Hoy en Tabler sin anticipar el cobro movido).

**No verificado / límites.**
- La casación del cruce de mes corre, como DEC-12, solo en la importación guiada (`importar-extracto-ui.js`); la importación antigua de `datos-ui.js` y lo que
  llega de otro dispositivo no la pasan. Las e2e ejecutan la misma secuencia del lote con `page.evaluate`, no el asistente de cuatro pasos entero.
- Con diciembre firmado no se arrastra ni se casa nada de diciembre (sus reales están congelados).
- Cuando lo arrastrado llega (real o «Ya llegó»), deja de arrastrarse: se da por incluido en el próximo saldo, igual que lo ya realizado del mes de inicio con
  saldos manuales.
- El motor mensual de enero lleva lo arrastrado en su caja (como los adelantos de D-N65); el presupuesto de enero por partidas no cambia.
- Un cobro movido al mes siguiente sigue contando como «antes de la nómina» de su mes en el motor mensual (`day` intacto); la previsión diaria lo pone en su día.
- Observado y no investigado: en la demo, mover un cobro de diciembre ya vencido a otro día de **diciembre** desde la Agenda (PV-1, no esta fase) cambia
  «Disponible hasta cobrar» en más que su importe (903 € con un cobro de 500 €). Moverlo al mes siguiente, después del próximo cobro, no lo cambia (probado).
