# PV-6 · Cola de fechas por confirmar (20/12/2026)

> **Desde el 25/12/2026, a la vista en el diseño nuevo y sin dirección especial** (sí del propietario). Va **plegada**: una línea, «Fechas por confirmar ·
> N pagos con el día estimado». Se abre tocándola o con «confirmar el día de los pagos grandes», en la nota del gráfico, que lleva el foco a la primera.
> Dentro, «Ver todos los días en Plan › Partidas» conserva el paso directo de antes. Plegada no simula nada. Sin pagos por confirmar no ocupa sitio y ese enlace lleva a Plan › Partidas, como antes. La vista previa y el freno
> en rojo salen también sin `?v3=1`. El tema clásico no la pinta. Donde abajo se lea «solo con `?v3=1`», vale esta nota. «Por revisar», «Lo que más pesa»
> y los detalles extra de la Agenda siguen en prueba.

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
7. **Alcance, a la vista antes de confirmar** (junto a las acciones y ligado a «Confirmar» con `aria-describedby`): «**Se aplicará a todos los meses de
   esta partida.** Para mover solo una fecha, usa la Agenda («Mover fecha · Solo esta vez»)». Si la Agenda y su editor de PV-1 están en la página
   (`?agenda=1` con el piloto que lo habilita), sigue «Ir a la Agenda» (lleva el foco a su buscador); si no, «(en prueba: aquí no está a la vista)».
8. Acciones:
   - **Confirmar el día X** → guarda el día de cargo de la partida (el de Plan › Partidas, WP-08) con fuente «sugerido» (propuesta aceptada). Si el
     cambio deja la previsión bajo el suelo, el botón es «Confirmar el día X…» y pide un segundo toque («Sí, confirmar aunque baje del suelo», el freno de
     N135, 10 s). Tras guardar: «Hecho: «…» se carga el día X todos los meses…» con **Deshacer** y el foco en el aviso; la partida sale de la cola sola
     (ya no es estimada).
   - **Otra fecha** → campo del 1 al 31 y «Fin de mes», «Ver qué pasaría» (misma simulación) y «Confirmar el día Y» (fuente «declarado»). «Cancelar»
     devuelve el foco a «Otra fecha».
   - **Saltar** → no escribe nada; la partida sale de la cola **en esta visita** (vuelve al recargar). Cuando se han saltado todas: «Volver a verlas».
9. **Deshacer** (revisión de Codex en #883): al confirmar se guarda **lo que de verdad quedó en el almacén para esa serie** (día, fuente y hora). Al
   deshacer se relee el almacén:
   - si la entrada de esa serie **sigue igual**, se restaura la previa **exactamente** (día, fuente y hora; sin día previo, se quita y vuelve la fecha
     estimada) y la partida vuelve a la cola;
   - si **cambió después** (Plan › Partidas, la Agenda, otra confirmación; también si se volvió a guardar el mismo día o se quitó), **no se escribe nada**:
     se conserva la edición posterior y el aviso (`role="status"`, con el foco) dice «No se ha deshecho: el día de «X» se cambió después (ahora, el día N).
     Se conserva ese cambio; si queréis otro, cambiadlo en Plan › Partidas.». No se ofrece un segundo «Deshacer».
   - Nunca se lee ni se escribe otra serie: `saveChargeDays` recibe un único cambio, el de esa clave. Para dejar la hora previa idéntica,
     `saveChargeDays` acepta como cuarto elemento opcional la hora que se guarda (sin él, la de ahora, como siempre).
   Tras recargar, el día confirmado (o la edición posterior) sigue: es el almacén de siempre, y se cambia en Plan › Partidas, como N128/N170.

Acceso: la tarjeta propia en Previsión, tras «Por revisar». **N164 y Hoy sin plegados ni accesos nuevos** (revisión de Codex en #883: el enlace «Confirmar
las fechas estimadas de una en una» que había dentro de «Por revisar» se ha quitado; la cola sigue siendo alcanzable en su tarjeta, que está justo debajo).
**Los cinco enlaces de N164 y el bloque de N170 no se tocan.**

## 3. Estados

| Estado | Qué se ve |
|---|---|
| Sin `?v3=1` | Nada. |
| Vacío | «No hay fechas por confirmar: todos los pagos de los próximos 12 meses tienen un día conocido.» |
| Todas saltadas | «Habéis saltado las N que quedaban; no se ha guardado nada.» + «Volver a verlas». |
| Sin historial | «Sin movimientos de esta partida en los extractos: no hay un día que proponer…»; no hay «Confirmar» hasta escribir un día en «Otra fecha». |
| Un solo mes | «Solo hay un mes en los extractos (se cargó el día D): con uno no se propone nada…» |
| Repartida (súper, gasolina…) | No se propone el día de un ticket suelto; «el día 1 es lo prudente» (mismo criterio que Plan › Partidas). |
| Calculando (dispositivo lento) | La vista de N75 dice «Calculando…» y calcula después (N133); «Confirmar» calcula en el acto antes de escribir. |
| Sin simulación | La vista de N75 dice «No he podido simular el efecto sobre el suelo…»; confirmar sigue disponible y se deshace. |
| Error al preparar la cola | «No se ha podido preparar la cola de fechas. La previsión no ha cambiado.» + «Reintentar». |
| Error al guardar | «No se ha podido guardar el día. No ha cambiado nada: volved a intentarlo.» |
| Deshacer tras un cambio posterior | «No se ha deshecho: el día de «X» se cambió después (ahora, …). Se conserva ese cambio…»; sin escribir y sin segundo «Deshacer». |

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
- Dispersos → **sugerencia prudente explícita** (pago: el más temprano visto) y se dice así: «…en días dispersos (3, 20 y 11): no hay un día fijo.
  Sugerencia prudente: el día 3, el más temprano visto. Si sabéis el día exacto, ponedlo con «Otra fecha».» Codex (#883) pide mantenerla así.
- **Fuente al guardar:** «sugerido» si se confirma la propuesta (también la prudente); «declarado» si el día se escribe en «Otra fecha» (o «Fin de mes»).
  Comprobado en la e2e (`source` en el almacén).

## 6. Accesibilidad

- Todo con botones nativos; dianas ≥ 44 px (`tema-v2.css`, bloque PV-6); letra ≥ 11 px; a 390 px las acciones ocupan una fila cada una y nada se sale
  de la tarjeta (la tabla de N75 heredaba el `table { min-width: 1120px }` genérico: se anula **solo dentro de la cola**).
- Foco: «Otra fecha» → al campo; «Ir a la Agenda» → a su buscador; «Ver qué pasaría» y «Fin de mes» → a «Confirmar»; «Cancelar» → a «Otra fecha»; «Saltar» → a la siguiente partida;
  «Confirmar» y «Deshacer» → al aviso. Un día fuera de 1–31 deja el foco en el campo con «Escribe un día del 1 al 31.».
- Anuncios: un `role="status"` fijo en la tarjeta (los avisos) además de `announceStatus`; la vista de N75 trae el suyo.
- Texto además de color: ◐ «día estimado», ✓ ▲ ✖ de N75 con su frase.
- Cifras: todas con `money()`; el ojo de la app (UND-17) las tapa (comprobado en la e2e).
- Sin titulares (XGO-01): el título es un `<p>` como el resto de tarjetas de Previsión; y solo existe con `?v3=1`.

## 7. Qué se ha construido y dónde

| Fichero | Qué |
|---|---|
| `views/cola-fechas.js` (nuevo) | Parte pura (`proponerDia`, `propuestaTexto`, `peorDia`, `efectoEnMinimo`, `construir`, `mismaEntrada`, `planDeshacer`) y pintado/acciones (`html`, delegación de clics propia). |
| `views/prevision-v2.js` | Una línea: la tarjeta tras «Por revisar». (El acceso dentro de «Por revisar» se quitó en la revisión de #883.) La rama `claude/f4-llegara-tarde` toca este fichero. |
| `partidas-ui.js` | `saveChargeDays` acepta un cuarto elemento opcional por cambio, la hora que se guarda (solo «Deshacer» de PV-6); sin él, igual que siempre. |
| `tema-v2.css` | Bloque PV-6 al final (dianas, desborde, tabla de N75 dentro de la cola). |
| `index.html`, `service-worker.js`, `tools/build-public-site.mjs` | El script nuevo (después de `views/prevision-v2.js`, antes de `app.js`), en la caché sin conexión y en la web publicada. `?v=` subidos. |
| `tests/pv6-cola-fechas.test.cjs` | 12 unitarias con datos sintéticos (3 nuevas en la revisión: `planDeshacer`, deshacer sobre el almacén con A editada y con B cambiada, cobros fuera + alcance + N164 sin accesos). |
| `tests/pv6-cola-fechas.spec.cjs` | 6 e2e (5 pasadas seguidas con `--repeat-each=5`: 30/30) (390 y 1440 px), registradas en el proyecto `e2e` de `playwright.config.cjs`; 2 nuevas en la revisión: confirmar A → cambiar A en Plan › Partidas → deshacer (se conserva y se avisa) y confirmar A → cambiar B → deshacer A (A sin día, B idéntica), las dos con recarga. |

Reutilizado, sin duplicar: ocurrencias y `porQue` (`canonical-ocurrencias.js`), historial por partida (`previsionV2AgendaRealesMapa`), vista previa y
freno (`previsionV2VistaPrevia`, `previsionV2VistaPideConfirmar`, `previsionV2Peligro`), almacén y guardado (`saveChargeDays`, `canonical-charge-days.js`),
partidas repartidas (`chargeDayRows().spread`).

## 8. Decisiones para Codex (y, donde se indica, el propietario)

a. **Propuesta con días dispersos:** **resuelta por Codex (#883):** se mantiene el más temprano como «sugerencia prudente» explícita.
b. **Fuente al confirmar:** «sugerido» para la propuesta aceptada y «declarado» para «Otra fecha», que Plan › Partidas ya distingue («propuesta aceptada»).
c. **Alcance «todos los meses»:** confirmar fija el día de la **partida** (WP-08), no de una ocurrencia. Es lo que pide «muchas fechas siguen en el 8». La
   ocurrencia suelta tiene «Mover fecha · Solo esta vez» (PV-1) en la Agenda. **Desde la revisión de #883, el alcance se dice antes de confirmar** (§2.7).
d. **Cobros estimados: aplazados hasta definir su almacenamiento** (Codex, #883). La cola solo admite pagos (`construir` descarta `kind !== "outflow"`;
   unitaria y e2e lo comprueban). Motivo: el motor no tiene día declarado para cobros (solo el aprendido de N57 y las reglas) y solo caen en
   estimación los cobros sin regla. La parte pura ya admite `kind: "income"` (peor día: el más tardío). Falta decidir con qué se guarda (PV-1 por
   ocurrencia o un día de cobro nuevo).
e. **Presentación:** la tarjeta usa componentes existentes (`e19-card`, `e19-btn`, `hoy-v2-link`, la vista de N75) y un bloque CSS mínimo. Si Codex quiere
   otra jerarquía (p. ej. la cola dentro de «Por revisar» o en la Agenda nueva), el contrato es `FinanceColaFechas.html({ rows, today, floor })`.
f. **Hallazgo fuera de alcance, documentado aparte:** `docs/N75_TABLA_DESBORDE_2026-12-20.md`. La tabla de N75 (`.prev-v2-vista-tabla`) hereda el
   `min-width: 1120px` genérico de `styles.css`; medido a 390 px en la Agenda (N170) y en «Ajustar»: las columnas de cifras quedan fuera de la pantalla
   (recorta la página, así que `scrollWidth` no lo detecta). Dentro de la cola está anulado; fuera, **pendiente de Codex**.

## 9. Propuestas que NO se han hecho (requieren decisión del propietario)

- **Plegar las filas «estimado» de «Por revisar» (N164)** en una sola línea «N pagos con día estimado → Confirmarlas de una en una», dejando en N164 solo
  retrasos y adelantos. La propuesta PV-6 decía «retira el medidor de calidad de fechas como tarjeta aparte (lo absorbe)»: **no se retira nada** sin la
  decisión explícita del propietario.
- **Acceso desde Hoy** («N fechas por confirmar» en «Por revisar» de Hoy): no se ha hecho para no tocar el peso de Hoy (N151) ni su altura (N38); se
  propone tras medir uso.

## 10. Pendientes

- Cobros estimados (§8 d): aplazados hasta definir su almacenamiento.
- Hoy (§9): sin accesos nuevos.
- N75 fuera de la cola: `docs/N75_TABLA_DESBORDE_2026-12-20.md` (Codex).
- Tras integrar #882: repetir PV-6, teclado, privacidad y móvil (petición de Codex), sin duplicar el archivo histórico de la entrada 543 (ya se llama
  como en #882: `docs/historial/PROJECT_STATE_arch_25-de-noviembre-de-2026-543-una-sola-fecha-de-libre-de-deuda.md`, mismo contenido).
- Contar cuántas se confirman y cuántas se saltan en el medidor (hoy cuenta como «acción» de `prevision-v2`).
- «Saltar» solo dura la visita; si el hogar quiere «no volver a preguntar por esta», hace falta un almacén (decisión).
- WebKit (solo en CI).
- Nota de pruebas (CI de 38a876be): la e2e «solo cambian los días de cargo» fallaba en CI porque la partida sintética vivía solo en memoria y el guardado
  completo diferido (900 ms tras cualquier escritura) la guardaba después de confirmar. Ahora la siembra la guarda y las fotos esperan a que el
  almacenamiento esté estable; se excluyen solo cachés derivadas, salud local, historial, medidor y fotos, y se exige `customPlanningRows` idéntico.
