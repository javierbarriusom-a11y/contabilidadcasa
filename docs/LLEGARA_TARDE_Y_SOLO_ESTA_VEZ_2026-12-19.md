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
