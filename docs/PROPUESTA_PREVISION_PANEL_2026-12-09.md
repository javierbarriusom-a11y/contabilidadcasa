# Propuesta · el «Panel de previsión»: revisar los movimientos futuros, ver su fecha y ajustarla, en toda la app (9/12/2026)

> **Estado:** propuesta, **solo documentación**. Rige la congelación D-N74 (regla E1): no se construye nada nuevo sin el «sí» del hogar, y la app se enseña el **12/12**.
> **No sustituye** a `docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md` (la Agenda, N65-N74, y su §10, N75-N84): **la continúa**. Léase con `docs/DIAGNOSTICO_PREVISION_2026-12-08.md`.
> **D-N90 respondida el 10/12 (hoja del hogar): (a) sí; (b) todas las mejoras, con mi condición de precedencia para b y f; (c) opción 1, hecha; (d) N75 adelantada pero no antes del 12/12.** Lo que sigue es histórico.
> Decisión que se pidió: **D-N90** (§8). Siguiente propuesta numerada: N118 (las diez semanales, desde el lunes 14/12).

## 0. Lo que se pide, dicho con exactitud, y lo que ya existe

Se pide un refactor de la Previsión que sea realmente útil, que **aplique a toda la app**, y que arranque con un panel para **revisar los movimientos futuros, ver la fecha prevista y ajustarla**.

**Eso ya está diseñado, y en parte construido.** Conviene decirlo antes de nada, porque la tentación es empezar de cero:

| Lo pedido | Dónde está ya |
|---|---|
| Revisar los movimientos futuros | **N65 fase A**, construida: la Agenda (`?agenda=1`), motor `canonical-ocurrencias.js`, día, por qué ese día, certeza, saldo después, filtros y búsqueda |
| Ver la fecha prevista y por qué | Construido: «por qué esa fecha» (`porQueFecha`), día aprendido de los extractos (N57), línea de N90 («parte de este saldo y extracto; el día 8 es convención») |
| Ajustarla | **N66** (fecha e importe «solo esta vez / en adelante»), aprobada para después del 23/12 y **tras N75 y N77** (D-N79) |
| Que aplique a toda la app | **N65 fase D** y la tabla de §5 de la propuesta de la Agenda: Hoy, cobros esperados, mapa de pagos, Cierre, calendario, Deuda |

Así que la propuesta honesta no es «un refactor nuevo» sino **tres cosas**: (1) un marco, el *Panel*, que ordene lo ya decidido en una sola pantalla; (2) las piezas que **faltan** y que, sin ellas, el panel engaña (§3); (3) una condición de «toda la app» que evite repetir el caso del colchón (§5).

## 1. Análisis crítico: por qué un panel bonito puede empeorar la previsión

1. **El problema de la previsión no es de pantalla, es de verdad.** El diagnóstico del 8/12 la encontró **optimista de forma estructural**: el plan no recoge el gasto con tarjeta, cuenta un cobro mensual muy por encima de lo que llega, y los pagos sin día se ponen el 8 «por convención». Un panel que enseña fechas con iconos de certeza **sobre ese modelo** da una sensación de precisión que el modelo no tiene. Es el riesgo más serio: una lista ordenada y con saldo línea a línea se *lee* como un hecho.
2. **Ajustar una fecha es el botón más peligroso de la app.** Mover un cobro dos días antes «arregla» el punto más bajo. Si el panel lo permite sin evidencia, el hogar acabará retocando fechas hasta que salga verde. Por eso N75 (vista previa del suelo) y la regla de prudencia (adelantar un cobro pide confirmación con los tres últimos reales delante) van **antes** que cualquier acción, no después.
3. **Un día exacto es casi siempre una mentira piadosa.** La mayoría de las fechas son estimadas o aprendidas; enseñar «jue 8 ene» con la misma tipografía que un cargo ya visto en el extracto las iguala. Una fecha prevista debe verse **como lo que es**: dato, regla o estimación, y, si es estimación, con su ventana.
4. **«Toda la app» es donde se rompe la confianza.** El 9/12 nos pasó con el colchón: tres medidas con nombres que se pisaban. Si Hoy, Plan, Cierre y Deuda calculan «el próximo pago grande» o «el día más justo» cada uno a su manera, el panel añade una cuarta versión. La regla debe ser **una sola fuente (las ocurrencias) y una prueba que la haga cumplir** (§5).
5. **Un panel nuevo, sin retirar nada, empeora la app.** 188 titulares ya son demasiados (XGO-01). El panel **sustituye** «Lo que viene en 90 días», el mapa anual de pagos y el panel del día del gráfico; si no retira al menos tres, no entra.
6. **La congelación y el 12/12 pesan más que el entusiasmo.** Tres días antes de enseñar la app a quien solo consulta, tocar la pantalla más sensible es mal negocio. Lo defendible hoy es diseñar, medir y dejar la Agenda tras su bandera.

## 2. El Panel: qué se ve, de arriba abajo (390 px primero)

Sitio: **Plan › Previsión › ¿Llego?** (sustituye lo anterior, no se suma). Una sola pantalla con cuatro zonas; la última es la novedad.

1. **Veredicto y confianza (sin desplazar).** Una frase («En 30 días entran X y salen Y; el momento más justo es el *día*, con Z sobre el suelo») y, **al lado, la confianza de ¿Me fío?** (alta/media/baja). Si la confianza es baja, la frase empieza por «Aún no lo sabemos con seguridad:» (mismo principio que D-N89 (1), «sí al veredicto con condición»).
2. **Línea de tiempo con ventana.** El gráfico de siempre, con las ocurrencias como marcas; al tocar un día se abre su lista. Selector 7 d · 30 d · 90 d · 12 m (ya existe).
3. **Lista de movimientos futuros** (la Agenda): agrupada por semana o mes, con **saldo después**, certeza con icono *y* palabra, filtros en chips y búsqueda. Cada línea abre la hoja de la ocurrencia.
4. **«Por revisar» (nuevo como marco):** la bandeja corta de lo que **la previsión no sabe**: día estimado, cobro incierto, lo que debía llegar y no ha llegado, lo que el plan no cuenta y el extracto sí. Es lo que se mira cada semana en cinco minutos (N74 la convierte en un recorrido el día 1).

**La hoja de una ocurrencia** (N65 §3.3, sin cambios de fondo): qué y cuándo, por qué esa fecha, los tres últimos reales, acciones con verbo, **vista previa del suelo antes de guardar** y deshacer.

### 2.1 El ciclo de vida de una ocurrencia (lo que hoy no existe)

`prevista → confirmada (la fijasteis vosotros) → llegada (casada con un movimiento real) | retrasada (pasó el día y no llegó) | omitida («este mes no llega») | movida (vuestro ajuste)`.
Hoy solo existe «prevista» y «llegada» (esta última, por el detector de cobros esperados de WP-14/27 y R13). **Un solo estado por ocurrencia, escrito por quien lo cambia**, es lo que deja que Hoy, Cierre y la Agenda hablen de lo mismo.

## 3. Lo que añado a N65-N84 (mejoras de lo existente, no funcionalidades nuevas)

Ninguna cuenta entre las diez semanales: son refinamientos de N65/N66 y se construyen con ellas.

| # | Mejora | Por qué | Contra qué lo contrasto |
|---|---|---|---|
| a | **Estado «retrasada»**: lo que debía llegar y no llegó sale en «Por revisar» con «¿ha llegado? / ¿este mes no llega?» | Un cobro que se retrasa es el mayor riesgo de caja real y hoy solo lo detecta Hoy, y solo para cobros | Une el detector de WP-14/27 a la ocurrencia (una sola verdad) |
| b | **Fecha con ventana** («entre el 2 y el 5») y **«fijar esta fecha»**: la que fija el hogar no la pisa el día aprendido | El día aprendido (el más tardío de 3 meses) puede cambiar solo y deshacer un ajuste manual | Choca con N57 si no se decide la precedencia: **fijado > aprendido > regla > estimado** |
| c | **Ajuste en lote** («mover todos los cargos de tarjeta al día 5», «esta serie, desde marzo») con **una sola vista previa del suelo** | Corregir 12 meses uno a uno es lo que hoy hace el hogar con la hoja; N77 trata el alcance, no el lote | N81 (borrador) duplica en parte: recortar N81 a esto |
| d | **Fiabilidad por partida**: tres puntos (llegó en fecha 3 de 3 meses…) junto al nombre | Dice dónde dudar sin abrir nada; es N69 hecho visible por línea | N69 (precisión global) lo agrega |
| e | **Escenario superpuesto**: «¿Y si…?» dibuja sus ocurrencias como líneas fantasma en el mismo gráfico | Hoy los escenarios no tienen ingreso extraordinario y viven aparte (es la laguna de N67) | Depende de N67; no antes |
| f | **Una sola cabecera de «saldo de partida»** en toda la app («parte del saldo del *día*, extracto hasta el *día*») | La causa de H7 fue un saldo más reciente que el extracto | Es N90 completa: cambia cifras, se consulta |

Lo que **no** añado: calendario de calor (N83, mi voto sigue siendo descartar), avisos push (N71, no hay canal en iPhone sin instalar), probabilidades numéricas (se inventarían).

## 4. Fases y qué toca cada una (con el calendario que ya decidió el hogar)

| Fase | Qué | Cambia cifras | Cuándo | Condición |
|---|---|---|---|---|
| **0** | Este documento, el backlog consolidado y la pregunta D-N90 | No | **Hoy** | — |
| **1** | **Seguridad antes que funciones:** N75 (vista previa del suelo en todo «Aplicar»), N77 (alcance del ajuste) y la regla de prudencia | Solo a petición | **Desde el 23/12** (D-N75 d, D-N79) | Informe de N26 del 18-20/12 en verde |
| **2** | Hoja de ocurrencia con N66 (fecha e importe «solo esta vez / en adelante»), estados de §2.1 y «Por revisar» | A petición | Tras la fase 1 | Fase 1 usada dos semanas sin incidentes |
| **3** | Conciliación al importar (N68), precisión (N69), «retrasada» y fiabilidad por partida | No | Tras 2 | Hogar sintético para los umbrales |
| **4** | «Toda la app lee la Agenda»: Hoy (N70), cobros esperados, Cierre, `.ics`, retirada de tres tarjetas | No | Tras 3 | Prueba de oro (§5) en verde |
| **5** | Carril de inciertos (N67), escenario superpuesto, puntuales (N72) | A petición | Último | Necesita evento de ingreso en los escenarios |

La Agenda se mantiene **tras `?agenda=1`** hasta que el hogar la declare de por defecto; hasta entonces, la Previsión que se enseña el 12/12 no cambia.

## 5. «Que aplique a toda la app»: el contrato que evita otro caso colchón

**Regla:** toda fecha, importe y estado de un movimiento futuro que se muestre en cualquier pantalla **sale de `canonical-ocurrencias.js`**; ninguna pantalla recalcula «el próximo pago» ni «el día más justo».

- **Prueba de oro** (ya exigida en la propuesta de la Agenda, §2): con un mismo hogar sintético, el *día más justo*, el *próximo cobro* y el *neto de 30 días* **coinciden** en Hoy, Previsión, Agenda, Cierre y `.ics`. Si una pantalla discrepa, falla el CI.
- **Un solo texto de origen** por fecha («día aprendido», «regla de la casa», «visto en un extracto»), compartido; hoy hay un texto en la Agenda y otro en Hoy.
- **Retira** (la condición de entrada): «Lo que viene en 90 días», el mapa anual de pagos (WP-49) y el panel del día del gráfico como lista propia. **−2 a −3 titulares**.
- Quién pasa a leerla: la tabla de §5 de `docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md` (Hoy, cobros esperados, Cierre, calendario, Deuda: las cuotas son ocurrencias sin acción de fecha, las pone el contrato).

**La misma lección, aplicada al objetivo de colchón (abierto el 9/12).** Previsión compara el *margen de liquidez* (toda la liquidez ÷ gasto corriente) con el objetivo de meses de Ajustes, que es de *colchón de emergencia* (ahorro separado). Con las mismas cifras, «por debajo de vuestro objetivo» puede salir en una pantalla y no en la otra. El hogar eligió «dos medidas con nombres distintos», y es defendible; pero **comparar una con el objetivo de la otra sigue siendo el mismo fallo con otro nombre**. Dos salidas pequeñas, ambas arreglo E1 y sin cambiar un cálculo:
1. **(Mi recomendación)** Que Previsión **no compare el margen con el objetivo de Ajustes**: la frase pasa a «el margen de liquidez baja de X a Y meses de gasto» y, si se quiere un umbral, un **segundo campo propio** («margen mínimo de liquidez»).
2. Dejarlo, y que la frase diga siempre contra qué compara («…frente a vuestro objetivo de colchón de emergencia, que mide solo el ahorro separado»).

## 6. Cómo se medirá que sirve (si no se mide, no se defiende)

- **Precisión (N69):** ≥ 80 % de las ocurrencias de un mes llegan en fecha (±2 días) y por su importe (±5 %), a tres meses. Hoy no hay medida real; la del hogar sintético no decide.
- **Tiempo de revisión semanal:** ≤ 5 minutos en «Por revisar» (medirlo en el informe de N26, que solo lleva agregados).
- **Ajustes que «arreglan el verde»:** ajustes de fecha que adelantan un cobro y, en la semana siguiente, el cobro llega después. Si pasa más de 1 de cada 5, la regla de prudencia se endurece.
- **Si Previsión › Agenda se abre menos de 3 veces por semana en dos semanas, no se sigue con las fases 3-5** (mismo criterio que N29/N60: medir antes de reorganizar).

## 7. Lo que cuestiono de esta propia propuesta

- **Es mucha estructura para un solo hogar.** Dos personas y una persona que solo consulta. Las fases 3-5 son casi una aplicación dentro de la aplicación; por eso están condicionadas a la medida de la fase 2, y por eso mi voto honesto es **construir hasta la fase 2 y parar**.
- **El estado «retrasada» (mejora a) puede ser ruido:** con datos de extracto con retraso, todo parecerá retrasado. Solo se activa con extracto fresco (≤ 7 días) y con la banda de «los movimientos llegan hasta el *día*».
- **«Fijar fecha» (mejora b) crea una segunda fuente de verdad** si no se decide la precedencia; sin esa regla escrita y probada, no se hace.
- **No sé cómo se comporta la Agenda con los datos reales del hogar.** Todo lo medido con el hogar sintético es con datos inventados; el diagnóstico del 8/12 viene de las capturas del hogar, no de una medida sistemática.
- **El 12/12 es el verdadero examen:** si quien consulta no entiende «¿Llego?» tal como está, un panel mayor no lo arregla. Mi propuesta es esperar la reacción antes de la fase 2.

## 8. D-N90: lo que se pide

(a) **¿Se aprueba el Panel como marco de N65-N84** (sin construir nada antes del 23/12, y la Agenda sigue tras `?agenda=1`)? Alternativa: seguir con N65-N74 tal cual, sin «Panel» como nombre.
(b) **¿Se aprueban las mejoras a-f de §3** como parte de N65/N66 (sin contar entre las diez semanales)? Recomiendo **a, c y d**; **b y f solo con la precedencia escrita**; e, al final.
(c) **El objetivo de colchón:** ¿salida 1 (Previsión no lo compara con el margen; segundo campo propio si se quiere) o salida 2 (se queda, diciendo contra qué)? Recomiendo la 1.
(d) **¿Se adelanta algo del 23/12?** Mi recomendación es **no**: ni N75, que es la más barata, hasta que el 12/12 haya pasado. Si el hogar quiere N75 antes, se hace como arreglo E1 de «Aplicar» tras `?agenda=1` y con captura de «¿Llego?» antes y después.
