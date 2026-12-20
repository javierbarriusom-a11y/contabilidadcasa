# PV-6 · Cola de fechas por confirmar (20/12/2026)

> Pieza PV-6 de `docs/PROPUESTA_REFACTOR_PREVISIONES_2026-12-18.md` (§5, §7 fila 6) y del roadmap (`docs/ROADMAP_CONTROL.md`, «Siguiente · PV-6 y PV-5» y
> Agenda P1). Funcional y con su primera presentación, **solo con `?v3=1`**: sin la bandera no se pinta nada y el diseño por defecto no cambia.
> Numeración provisional (PV-n): no se asigna N nueva hasta resolver A1–A4 y B1–B10.

## 1. Problema

- Muchos pagos siguen «el 8»: sin día conocido, `canonical-timing.js` los pone el día 8 («estimación alisada 1-15», `confidence: "estimated"`).
  Es la palanca de calidad nº 1 de la previsión (el rango probable de 3 meses ya lo dice: «Es ancho porque el X % de lo que se mueve no tiene día confirmado»).
- Hoy se arreglan desde **cinco enlaces** de «Por revisar» (N164: «Decir el día» → Plan › Partidas, cinco filas como máximo y mezcladas con retrasos y
  adelantos) o desde **dentro de cada línea** de la Agenda (N170: «Fijar el día de cargo», con `?agenda=1`). Ninguno dice **cuál pesa más** ni deja
  confirmar a un toque lo que los extractos ya muestran.
- El roadmap pide además: «Una fecha incierta puede cambiar el mínimo… Simular sin guardar y explicar el día de riesgo» y «Poder explicar el cambio de
  margen y volver a la previsión previa sin escritura».

## 2. Recorrido

Plan › Previsión (con `?v3=1`), bajo «¿Llego?», inmediatamente después de «Por revisar» (N164). Tarjeta «Fechas por confirmar», **una partida cada vez**:

1. «Fecha k de N · ordenadas por lo que pueden mover vuestro punto más bajo».
2. La partida, su importe y cuántas veces sale en los próximos 12 meses.
3. **Ahora:** el día que usa la previsión y su fuente en palabras (`porQue` de la Agenda: «día estimado: sin día conocido, la app lo pone el 8»), marcado ◐.
4. **Propuesta:** el día que proponen los extractos y su procedencia (§5). Sin historial lo dice y no propone nada.
5. **Por qué va aquí:** «si se cargara el día P (lo más pronto visto en los extractos | lo más pronto posible), el punto más bajo de los próximos 12 meses
   bajaría unos X €», o «no cambiaría: confirmarla mejora la calidad de la fecha, no el margen».
6. **Si confirmáis el día X (todos los meses):** la vista previa de N75 «Qué pasará con el suelo» (punto más bajo ahora/después/diferencia, cuenta
   corriente si tiene mínimo, saldo a 12 meses), calculada con el **mismo motor** de la previsión **en seco**: no escribe nada.
7. Acciones:
   - **Confirmar el día X** → guarda el día de cargo de la partida (el de Plan › Partidas, WP-08) con fuente «sugerido» (propuesta aceptada). Si el
     cambio deja la previsión bajo el suelo, el botón es «Confirmar el día X…» y pide un segundo toque («Sí, confirmar aunque baje del suelo», el freno de
     N135, 10 s). Tras guardar: «Hecho: «…» se carga el día X todos los meses…» con **Deshacer** y el foco en el aviso; la partida sale de la cola sola
     (ya no es estimada).
   - **Otra fecha** → campo del 1 al 31 y «Fin de mes», «Ver qué pasaría» (misma simulación) y «Confirmar el día Y» (fuente «declarado»). «Cancelar»
     devuelve el foco a «Otra fecha».
   - **Saltar** → no escribe nada; la partida sale de la cola **en esta visita** (vuelve al recargar). Cuando se han saltado todas: «Volver a verlas».
8. **Deshacer** deja el día como estaba (sin día → vuelve a la fecha estimada; con un día anterior → ese día con su fuente). La partida vuelve a la cola.
   Tras recargar, el día confirmado sigue (es el almacén de siempre) y se cambia en Plan › Partidas, como N128/N170.

Acceso: en «Por revisar» (N164), cuando hay pagos estimados con partida, una línea «Confirmar las fechas estimadas de una en una» lleva el foco a la cola.
**Los cinco enlaces de N164 y el bloque de N170 no se tocan.**

## 3. Estados

| Estado | Qué se ve |
|---|---|
| Sin `?v3=1` | Nada (ni la tarjeta ni el acceso). |
| Vacío | «No hay fechas por confirmar: todos los pagos de los próximos 12 meses tienen un día conocido.» |
| Todas saltadas | «Habéis saltado las N que quedaban; no se ha guardado nada.» + «Volver a verlas». |
| Sin historial | «Sin movimientos de esta partida en los extractos: no hay un día que proponer…»; no hay «Confirmar» hasta escribir un día en «Otra fecha». |
| Un solo mes | «Solo hay un mes en los extractos (se cargó el día D): con uno no se propone nada…» |
| Repartida (súper, gasolina…) | No se propone el día de un ticket suelto; «el día 1 es lo prudente» (mismo criterio que Plan › Partidas). |
| Calculando (dispositivo lento) | La vista de N75 dice «Calculando…» y calcula después (N133); «Confirmar» calcula en el acto antes de escribir. |
| Sin simulación | La vista de N75 dice «No he podido simular el efecto sobre el suelo…»; confirmar sigue disponible y se deshace. |
| Error al preparar la cola | «No se ha podido preparar la cola de fechas. La previsión no ha cambiado.» + «Reintentar». |
| Error al guardar | «No se ha podido guardar el día. No ha cambiado nada: volved a intentarlo.» |

## 4. La métrica del orden y por qué

**Riesgo de fecha** de una partida = cuánto bajaría el **punto más bajo de los próximos 12 meses** si el cargo llegara el **día más desfavorable que los
extractos hacen plausible**, en todas sus ocurrencias de la ventana y nunca antes de hoy:

- pago con historial (≥ 2 meses): el día **más temprano** visto en los últimos 6 meses;
- pago sin historial (o un solo mes): el **día 1** (lo más pronto posible);
- (cobro, para cuando se amplíe: el más tardío visto; sin historial, fin de mes).

Desempate: importe de la próxima ocurrencia, después el nombre.

Por qué esta y no otras:

- **«Cuánto cambia con el día propuesto»** deja a cero (al final) todas las partidas sin historial, que son justo las más inciertas, y premia que la
  propuesta coincida con el 8. Lo que se quiere priorizar es **lo que nos jugamos si la fecha estimada está mal**, que es lo que confirmar elimina.
- **El importe solo** (lo que hace N164) pone delante un pago grande que cae tras una nómina, aunque moverlo unos días no toque el mínimo, y detrás uno
  mediano que, adelantado, cae antes de un cobro y rompe el suelo. El roadmap pide explícitamente «ordenar por impacto» y «explicar el día de riesgo».
- Es **monótona**: adelantar un pago nunca sube ningún saldo, así que el peor plausible acota también el efecto de la propuesta (si la propuesta es un día
  posterior al más temprano visto, su efecto es menor o igual).
- **Cálculo:** desplazar el importe sobre los saldos diarios que ya tiene la previsión (`points` del motor diario) en vez de correr el motor por cada
  partida. Para ordenar decenas de partidas en cada pintado el motor completo (cientos de ms) sería inasumible; el desplazamiento es lineal y exacto
  mientras el motor sea aditivo por día (lo es para pagos sin reglas que dependan del saldo). **La cifra que se enseña antes de confirmar es la del motor
  de verdad** (N75), no esta estimación; la del orden se rotula «bajaría unos X €».
- Límite conocido: el cargo movido cuenta desde el principio de su nuevo día (prudente) y, si el día propuesto de este mes ya pasó, se lleva a hoy.

## 5. La propuesta del histórico

`FinanceColaFechas.proponerDia(movs, { today, kind })` sobre los movimientos clasificados en la partida (el mismo mapa que la Agenda,
`previsionV2AgendaRealesMapa`): un movimiento por mes (el de más importe: el recibo, no un cargo suelto del mismo mes), los últimos 6 meses antes de hoy.

- Menos de 2 meses → no propone (y lo dice).
- Todos el último día de su mes → «fin de mes».
- Concentrados (≤ 3 días entre el primero y el último) → el día habitual (mediana, como N170). Texto: «Los últimos 3 meses se cargó los días 15, 16 y 15:
  se propone el día 15.»
- Dispersos → **el más prudente** (pago: el más temprano) y se dice: «…en días dispersos (3, 20 y 11): se propone el día 3, el más temprano, por prudencia.»
  *Decisión para Codex/propietario (§8 a).*

## 6. Accesibilidad

- Todo con botones nativos; dianas ≥ 44 px (`tema-v2.css`, bloque PV-6); letra ≥ 11 px; a 390 px las acciones ocupan una fila cada una y nada se sale
  de la tarjeta (la tabla de N75 heredaba el `table { min-width: 1120px }` genérico: se anula **solo dentro de la cola**).
- Foco: «Otra fecha» → al campo; «Ver qué pasaría» y «Fin de mes» → a «Confirmar»; «Cancelar» → a «Otra fecha»; «Saltar» → a la siguiente partida;
  «Confirmar» y «Deshacer» → al aviso. Un día fuera de 1–31 deja el foco en el campo con «Escribe un día del 1 al 31.».
- Anuncios: un `role="status"` fijo en la tarjeta (los avisos) además de `announceStatus`; la vista de N75 trae el suyo.
- Texto además de color: ◐ «día estimado», ✓ ▲ ✖ de N75 con su frase.
- Cifras: todas con `money()`; el ojo de la app (UND-17) las tapa (comprobado en la e2e).
- Sin titulares (XGO-01): el título es un `<p>` como el resto de tarjetas de Previsión; y solo existe con `?v3=1`.

## 7. Qué se ha construido y dónde

| Fichero | Qué |
|---|---|
| `views/cola-fechas.js` (nuevo) | Parte pura (`proponerDia`, `propuestaTexto`, `peorDia`, `efectoEnMinimo`, `construir`) y pintado/acciones (`html`, `accesoHtml`, delegación de clics propia). |
| `views/prevision-v2.js` | Dos líneas: la tarjeta tras «Por revisar» y el acceso dentro de «Por revisar». Nada más (la rama `claude/f4-llegara-tarde` toca este fichero). |
| `tema-v2.css` | Bloque PV-6 al final (dianas, desborde, tabla de N75 dentro de la cola). |
| `index.html`, `service-worker.js`, `tools/build-public-site.mjs` | El script nuevo (después de `views/prevision-v2.js`, antes de `app.js`), en la caché sin conexión y en la web publicada. `?v=` subidos. |
| `tests/pv6-cola-fechas.test.cjs` | 9 unitarias con datos sintéticos. |
| `tests/pv6-cola-fechas.spec.cjs` | 4 e2e (390 y 1440 px), registradas en el proyecto `e2e` de `playwright.config.cjs`. |

Reutilizado, sin duplicar: ocurrencias y `porQue` (`canonical-ocurrencias.js`), historial por partida (`previsionV2AgendaRealesMapa`), vista previa y
freno (`previsionV2VistaPrevia`, `previsionV2VistaPideConfirmar`, `previsionV2Peligro`), almacén y guardado (`saveChargeDays`, `canonical-charge-days.js`),
partidas repartidas (`chargeDayRows().spread`).

## 8. Decisiones para Codex (y, donde se indica, el propietario)

a. **Propuesta con días dispersos:** propongo el más temprano (prudente) y lo digo; la alternativa es no proponer y pedir «Otra fecha». Toca un criterio
   financiero menor (prudencia): **consulta al propietario** si se prefiere la mediana.
b. **Fuente al confirmar:** «sugerido» para la propuesta aceptada y «declarado» para «Otra fecha», que Plan › Partidas ya distingue («propuesta aceptada»).
c. **Alcance «todos los meses»:** confirmar fija el día de la **partida** (WP-08), no de una ocurrencia. Es lo que pide «muchas fechas siguen en el 8». La
   ocurrencia suelta ya tiene «Mover fecha · Solo esta vez» (PV-1) en la Agenda.
d. **Cobros estimados** fuera de esta primera entrega: el motor no tiene día declarado para cobros (solo el aprendido de N57 y las reglas) y solo caen en
   estimación los cobros sin regla. La parte pura ya admite `kind: "income"` (peor día: el más tardío). Falta decidir con qué se guarda (PV-1 por
   ocurrencia o un día de cobro nuevo).
e. **Presentación:** la tarjeta usa componentes existentes (`e19-card`, `e19-btn`, `hoy-v2-link`, la vista de N75) y un bloque CSS mínimo. Si Codex quiere
   otra jerarquía (p. ej. la cola dentro de «Por revisar» o en la Agenda nueva), el contrato es `FinanceColaFechas.html({ rows, today, floor })`.
f. **Hallazgo fuera de alcance:** la tabla de N75 (`.prev-v2-vista-tabla`) hereda el `min-width: 1120px` genérico de `styles.css`. Dentro de la cola lo
   anulo; dónde más aparece (Agenda N170, «Ajustar») no lo he tocado.

## 9. Propuestas que NO se han hecho (requieren decisión del propietario)

- **Plegar las filas «estimado» de «Por revisar» (N164)** en una sola línea «N pagos con día estimado → Confirmarlas de una en una», dejando en N164 solo
  retrasos y adelantos. La propuesta PV-6 decía «retira el medidor de calidad de fechas como tarjeta aparte (lo absorbe)»: **no se retira nada** sin la
  decisión explícita del propietario.
- **Acceso desde Hoy** («N fechas por confirmar» en «Por revisar» de Hoy): no se ha hecho para no tocar el peso de Hoy (N151) ni su altura (N38); se
  propone tras medir uso.

## 10. Pendientes

- Cobros estimados (§8 d).
- Hoy (§9).
- Contar cuántas se confirman y cuántas se saltan en el medidor (hoy cuenta como «acción» de `prevision-v2`).
- «Saltar» solo dura la visita; si el hogar quiere «no volver a preguntar por esta», hace falta un almacén (decisión).
- WebKit (solo en CI).
