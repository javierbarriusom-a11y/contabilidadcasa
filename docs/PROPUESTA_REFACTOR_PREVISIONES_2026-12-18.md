# Refactor de «Previsiones»: del gráfico a un libro de movimientos futuros que se pueda ajustar (18/12/2026)

> **Qué es esto.** Respuesta a: «refactor de la parte de previsiones, que sea realmente útil y aplique a toda la app; empezar por un dashboard donde revisar los movimientos futuros,
> ver la fecha prevista, ajustarla… y todo lo que se te ocurra». Está **contrastado con el código de hoy** (18/12, `main` 8adb27d8), no escrito de memoria.
> **Es una propuesta y un plan, no una construcción**: lo que toca cifras espera tu «sí» (E1, y D-N75 d fijaba las acciones de la Agenda «desde el 23/12»). Los identificadores
> `PV-1…PV-10` son **provisionales**: no se numeran N186+ hasta que contestes A1-A4 y B1-B10 (tu orden de hoy).
> **Privacidad:** sin cifras, comercios ni cuentas del hogar; los ejemplos son hipotéticos.

## 0. Lo primero: cuatro cosas que cuestiono de la petición

1. **«Empezar por un dashboard» ya está empezado.** La «Agenda de movimientos futuros» (N65 fase A) existe desde el 5/12 tras `?agenda=1` (`views/prevision-v2.js:3447`,
   `canonical-ocurrencias.js`): ventanas 7 días / 30 / 90 / 12 meses, cobros/pagos, «solo lo estimado / lo que baja del suelo», buscador, «por qué ese día», fiabilidad de la fecha (N167),
   «Por revisar» (N164), metas con fecha (N96), «Fijar este día» (N170). **Lo que no puede hacer es lo que pides: ajustar.** Su propia nota lo dice: *«En prueba: la fecha y el importe se cambian,
   de momento, en su partida (Plan › Partidas)»* (`:3318`). Es un dashboard **de solo lectura**. El trabajo útil no es otro dashboard: es **hacerlo escribible, con seguridad**.
2. **«Que aplique a toda la app» es la parte cara y la menos urgente.** Hoy **solo la Previsión lee la Agenda**: Hoy, Cierre, Análisis y `app.js` leen el motor diario directamente
   (`canonical-daily-engine.js`); solo `mapa-pagos-ui.js` y `views/prevision-v2.js` usan `canonical-ocurrencias.js`. Unificar es la fase D de N65 (−2 a −3 titulares), prevista **después**
   de las acciones, porque si el libro aún no sabe escribirse, hacer que toda la app lo lea solo multiplica los sitios donde una cifra puede discrepar.
3. **El orden que tú mismo fijaste ya existe:** D-N79 (8/12) «sí, N75 y N77 antes de N66». **N75 está hecha** (vista previa «Qué pasará con el suelo»); **N77 (alcance visible) no**. Hay además un
   fallo conocido que N77 cierra: la Agenda «12 meses» enseña 13 meses naturales y «Ajustar 12 meses» escribe 12 desde el mes en curso (H2 de `docs/TAREAS_N65-N74_DESDE_2026-12-23.md`).
   Construir N66 sin N77 repite ese fallo.
4. **Mi petición de decisión, no de permiso para empezar:** tu orden de hoy **adelanta** el 23/12 de D-N75 (d). La leo como un sí a empezar por **N77 y N66**, siempre tras `?v3=1&agenda=1` (tu enlace
   ya los lleva), sin cambiar lo que ve quien no los active. **Lo que cambia cifras sin bandera (N166, N90 resto) sigue sin hacerse sin tu «sí»** (§6, D-PV a).

## 1. Lo que ya existe (para no volver a construirlo)

| Capacidad | Dónde | Estado | Límite real |
|---|---|---|---|
| Lista de movimientos futuros con saldo después y «por qué ese día» | `canonical-ocurrencias.js` (`build`, `porQueFecha`) · Agenda | ✅ tras `?agenda=1` | Solo lectura |
| Certeza de la fecha (cierto / estimado) y su origen (regla, aprendido, indicado, estimado, visto) | `porQueFecha`, `certeza` | ✅ | Muchas partidas siguen en «día estimado: el 8» |
| Fiabilidad por partida («3 de 3 cerca de ese día») | `fiabilidad` (N167) | ✅ `?v3=1` | Necesita ≥ 2 reales |
| Naturaleza orientativa (fija, estacional, puntual, incierta) | `naturaleza` (N165) | ✅ `?v3=1` | **Informativa**: no cambia cifras |
| Cola «Por revisar» (retrasadas, vencidas, estimadas) | `porRevisar` (N164) | ✅ `?v3=1` | Máx. 5; solo enlaza, no resuelve |
| Fijar el día de cargo de una partida (todos los meses) | `canonical-charge-days.js` · `previsionV2AgendaFijarDiaHtml` (N170) | ✅ `?v3=1` | Solo pagos «probables»; **no** «solo esta vez» ni cobros |
| Vista previa «qué pasará con el suelo» antes de aplicar | `previsionV2VistaPrevia` (N75) | ✅ `?v3=1` | Solo cubre «Ajustar» y «Fijar día» |
| Libro «Ajustes hechos» con deshacer tras recargar | `previsionV2LibroHtml` (N162) | ✅ `?v3=1` | Solo ajustes del gasto variable |
| «+ Movimiento previsto» puntual (una vez) | `previsionV2PuntualHtml` (N72) | ✅ `?v3=1` | Crea partida de un mes; no repite |
| Aplazar un pago *en simulación* | `previsionV2AplazarHtml` | ✅ | Simula; no se puede «hacerlo de verdad» |
| Mover días de cargo donde menos duelen (óptimo) | `canonical-charge-day-moves.js` (XPR-11) | ✅ | Solo días **conocidos** (≥ 70 % del gasto fijo) |
| «Debía llegar y no consta» (cobros) / «no se cargó» (recibos) | `canonical-expected-movements.js` (WP-14/27) | ✅ en Hoy | **Segundo detector**, con sus propias respuestas |
| Mapa anual de pagos grandes | `mapa-pagos-ui.js` (WP-49) | ✅ | Otra lista de lo mismo |
| Confianza, cambios desde la última visita, sensibilidad, back-test | `canonical-forecast-{confidence,changes,sensitivity}.js`, WP-12 | ✅ | Ninguna dice nada **por movimiento** |

## 2. Diagnóstico crítico (qué falla, con datos del código)

1. **La previsión tiene cuatro mecanismos para «mover una fecha» y ninguno es «mover este cargo solo esta vez».** (a) día de cargo para todos los meses (N170 / «Usar el día N»); (b) «Aplazar»
   en ¿Y si…? (simulación); (c) «+ Movimiento previsto» (crea otra partida); (d) «Ajustar» (solo el variable). Si un recibo se retrasa este mes, el hogar **no tiene dónde decirlo** sin
   deformar los otros once meses. Es la carencia central.
2. **Un movimiento previsto no tiene identidad estable.** El evento del motor diario no lleva la clave de su partida (ya anotado el 5/12: *«el evento del motor no lleva la clave de su partida»*).
   Por eso la Agenda reconstruye la serie por *etiqueta* (`resolverSerie`, `previsionV2AgendaCandidatos`): frágil ante renombrados y duplicados. **Sin identidad estable no hay ajuste fiable,
   ni conciliación, ni precisión por movimiento.** Es el prerrequisito técnico de todo lo demás.
3. **Dos detectores de «esto no ha ocurrido»** (`canonical-expected-movements.js` en Hoy y `porRevisar` en la Agenda) con respuestas distintas: la verdad sobre «¿llegó?» vive en dos sitios.
4. **Los números del dashboard valen lo que valga el punto de partida.** N166 (anclar al último saldo real) está sin decidir; el aviso de anclaje solo *avisa*. Con la demo la diferencia es cero
   por construcción (`docs/TABLA_DIFERENCIAS_N166_2026-12-18.md`), así que **no se puede medir sin tu extracto**.
5. **Peso.** `views/prevision-v2.js` tiene 4.521 líneas y 218 funciones de nivel superior que mezclan nueve herramientas (Agenda, Contraste, Variable, ¿Y si…?, Cargos, Puntual, Anual, Libro,
   Cambios). `app.js` tiene 32.153 y está contra el techo ARQ-4. **Cualquier función nueva va a un módulo nuevo y puro** (como `canonical-ocurrencias.js`), no a esos ficheros.
6. **Mucho «día estimado».** Sin día conocido la app pone el 8; eso no es una previsión de fecha, es un relleno. El ratio de fechas conocidas (por importe) es la métrica que de verdad mide si la
   herramienta es útil (`canonical-forecast-quality.js`, objetivo `DATE_TARGET_PCT`). **El dashboard debe empujar a confirmar fechas, no solo a mostrarlas.**

## 3. Arquitectura propuesta: un «libro de ocurrencias» con tres capas

```
 Plan (Partidas, contratos, reglas)  ──►  OCURRENCIAS BASE  (puro, lo que ya calcula el motor)
                                              │   id estable = serie | mes
 Ajustes del hogar (almacén versionado) ──►  CAPA DE AJUSTES  (esta vez / en adelante; estado; nota)
                                              │
 Movimientos reales (extractos)          ──►  CONCILIACIÓN  (llegó / tarde / no llegará)
                                              ▼
                                   LIBRO ÚNICO  → Agenda · Hoy · Cierre · Mapa · calendario · gráfico
```

**Contrato de una ocurrencia** (extiende el de `canonical-ocurrencias.js`, sin romperlo):
`id` (serie|mes) · `serie` · `tipo` (cobro/pago/cuota/meta) · `fechaPlan` · `fechaPrevista` · `importePlan` · `importePrevisto` · `origenFecha` · `certeza` · `estado`
(`previsto` · `confirmado` · `movido` · `llegó` · `tarde` · `no llegará`) · `ajuste` {alcance: `esta-vez` | `en-adelante`, creado, nota} · `saldoDespues` · `fiabilidad`.

**Invariantes (cada uno, una prueba):**
- **Prueba de oro:** la suma de las ocurrencias de un tramo iguala las cifras del gráfico. Con y sin ajustes. *(Existe para la fase A; se extiende.)*
- **Sin ajustes, la previsión es idéntica a la de hoy** (cero cambios sin acción del hogar).
- **«Solo esta vez» no toca la partida; «en adelante» sí** (y lo dice antes de aplicar, con N75).
- **Nunca se adelanta un cobro sin avisar** del riesgo (decisión D-N75 b).
- **Un ajuste caduca solo:** si el movimiento real llega, el ajuste se consume y la ocurrencia pasa a `llegó` (no se queda un ajuste fantasma).
- **Todo ajuste se deshace**, también tras recargar, y viaja en la copia de seguridad y en la nube (ver D-PV d).
- Ninguna acción financiera real se ejecuta sola (A11-4): ajustar una fecha **no mueve dinero**, solo la previsión.

**Dónde vive el código:** motor puro nuevo `canonical-ocurrencias-ajustes.js` (almacén + aplicación), con prueba de oro y una prueba por origen de fecha; **sin tocar `app.js`**; marcado mínimo reutilizando
los componentes existentes de la hoja de la Agenda. El **diseño visual lo lleva Codex** (coordinación, §7).

## 4. El dashboard: contrato funcional (para que Codex lo diseñe sin cambiar la lógica)

**Entrada única:** Plan › Previsión › Agenda (misma URL de pruebas del hogar). **Qué se ve sin desplazar (390 px):** la frase de veredicto con confianza (N168), el anclaje en una línea
(N166 cuando se decida), «Por revisar: N» (N164) y el filtro de ventana.

| Elemento | Contenido y acción | Estados que hay que diseñar |
|---|---|---|
| **Cabecera** | Veredicto («el momento más justo es el X, a Y € del suelo») · confianza · «datos hasta el día D» | cargando; sin plan; sin extracto (nota, no bloqueo) |
| **Tira «Por revisar»** | Fechas estimadas que más pesan, retrasadas, vencidas; **cada una se resuelve ahí** (confirmar, mover, ya llegó) | vacía = «Todo al día»; más de 5 → «ver todas» |
| **Lista por semana** | Fecha · concepto · importe · certeza (● conocido / ◐ estimado) · saldo después · marca de suelo | vacía por filtro; error del motor; 0 movimientos |
| **Hoja de una ocurrencia** | Por qué ese día · últimos reales · fiabilidad · **acciones** (abajo) · «Después: saldo X, Y sobre el suelo» | con/sin histórico; ocurrencia pasada; ocurrencia ya ajustada |
| **Acciones por línea** | **Confirmar el día** (1 toque) · **Mover** (esta vez / en adelante) · **Cambiar importe** · **Ya llegó** · **No llegará** · **Llegará tarde (N días)** · **Marcar como incierto** | cada una: *vista previa del suelo → aplicar → «Hecho · Deshacer»* |
| **Libro de ajustes** | Lista de lo ajustado, con «Deshacer» y «Ver efecto» | vacío; ajuste huérfano (la partida ya no existe) |
| **Teclado y foco** | Orden lógico, «Mover» operable sin ratón, el foco vuelve a la línea tras aplicar | — |

**Qué sale de pantalla al graduar:** «Lo que viene en 90 días» (sustituido), la tarjeta «Mapa anual» (pasa a ser el filtro «12 meses · Grandes»), el detector duplicado de Hoy (sus respuestas escriben el
estado de la ocurrencia). **Todas las acciones y datos de lo retirado se conservan**; la retirada concreta se consulta antes (regla del propietario, §6).

## 5. Diez piezas (PV-1…PV-10), contrastadas con el backlog

Regla de tanda: **esta tanda no abre ningún N nuevo**; pliega 19 filas del backlog (12 ⏳ y 7 ⏸) en 10 piezas. De las diez, **solo dos son realmente nuevas** (PV-2, la identidad estable, que es técnica,
y PV-6, la cola de fechas por confirmar); PV-3 une dos detectores que ya existen; las otras siete son filas del backlog reencuadradas, y lo digo para que no se cuenten como novedad.

| # | Pieza | Sección | Qué resuelve | Pliega / retira | Cambia cifras | Voto |
|---|---|---|---|---|---|---|
| **PV-1** | **Ajustar una ocurrencia** (fecha e importe, «solo esta vez / en adelante», con vista previa y deshacer) | Agenda | El hogar no puede decir «este recibo se retrasa este mes» | **N66 + N77 + N76 (cerrar) + N81 (recortada)**; retira el viaje a Plan › Partidas para corregir un mes | **Sí, a petición** | **P1 · primero** |
| **PV-2** | **Identidad estable de ocurrencia** (`serie\|mes` en el evento del motor) y almacén versionado | Motor | Sin ella, nada de lo demás es fiable; hoy se casa por etiqueta | Resuelve la anotación del 5/12; sustituye `resolverSerie` por etiqueta | No | ✅ **hecha el 18/12** (clave `tipo\|id` de la partida en el evento; 5 pruebas; cero líneas en `app.js`) |
| **PV-3** | **Estado de la ocurrencia** (llegó / tarde / no llegará) como una sola verdad | Agenda + Hoy | Dos detectores con respuestas distintas | **N68 (parte) + WP-14/27**: un solo detector; Hoy lee la Agenda | A petición | P1 |
| **PV-4** | **Anclar a lo último real** (partir del saldo y extracto reales) | Previsión | Doble descuento u omisión de un tamaño medible | **N166 + N90 resto**; solo tras la tabla | **Sí, sin petición** | **Esperar tu «sí»** (D-PV a) |
| **PV-5** | **Carril de inciertos «con y sin»** (dos trazados, no una banda) | Gráfico | Un cobro dudoso a 0 a mano deforma el plan | **N67 + N79 (recortada: dos líneas, no una banda)** | A petición | P2 |
| **PV-6** | **Cola de fechas por confirmar**: las estimadas que más pesan, de una en una, con «el día X» propuesto del histórico y confirmar a un toque | Previsión/Hoy | Muchas fechas siguen en «el 8»: es la palanca de calidad nº 1 y hoy son 5 enlaces | **Amplía N164 y N170** (hoy solo pagos probables, 5 a la vez); retira el medidor de «calidad de fechas» como tarjeta aparte (lo absorbe) | No (confirma lo ya previsto) | **P1** (nueva) |
| **PV-7** | **Precisión por ocurrencia y en el Cierre** («de N previstos, M llegaron en fecha ±2 d y por importe ±5 %») | Cierre / ¿Me fío? | Sin medir no se sabe si la herramienta mejora | **N69 + N116 (parte)**; reutiliza la medición del variable | No | P2 (depende de PV-2/3) |
| **PV-8** | **Vencimientos con fecha como ocurrencias** (seguros, ITV, Renta, documentos) con aviso | Agenda | Hoy son listas aparte; la Renta no es un movimiento previsto | **N93 + N48 + N92 + parte del Mapa anual** (el Mapa pasa a filtro) | A petición | P2 |
| **PV-9** | **Lo que se repite y el plan no cuenta** (propone «Añadir al plan», como N176 con las cuotas) | Revisar mis datos → Agenda | Gasto o cobro recurrente en los extractos que el plan ignora | **N73 + N51** (un solo detector de gasto fantasma) | A petición | P2; **toca `app.js` (ARQ-4): consultar** |
| **PV-10** | **Hoy lee el libro: «Próximos 7 días»** y las cuotas de deuda como ocurrencias | Hoy / Deuda | Hoy no enseña el futuro inmediato | **N70 + N84 + N52**; retira «Fin de mes» duplicado si coincide | No | P3 (fase D; **solo si N66 sale bien en uso**) |

**Plegadas sin construir:** N76 (ya existe como «Ajustes hechos», cerrar), N81 (recortada a PV-1), N79 (recortada a PV-5). **Descartada ya (B3):** N83 calendario de la Agenda.
**Conteo:** el backlog tiene **58 filas ⏳** tras B3 (más las fases B-E de N65 en ⏸). Plegar 19 filas (12 ⏳ + 7 ⏸) en 10 piezas deja **46 ⏳ y 10 piezas nuevas**: −9 filas netas, sin abrir ningún N. Si no aceptas los plegados, el backlog no crece, pero no mengua.

## 6. Decisiones que pido (D-PV) y mi voto

| | Pregunta | Mi voto |
|---|---|---|
| **a** | **N166/PV-4** cambia cifras sin que hagas nada. ¿Se decide tras ver la tabla con tu extracto real (21/12 en el calendario) o se descarta? | **Tras la tabla**, con la regla de la tabla: no construir si la nota de anclaje no sale |
| **b** | ¿Adelantas el 23/12 de D-N75 (d) y empiezo ya por **PV-2 → N77 → PV-1** tras `?v3=1&agenda=1`? | **Sí**: son aditivas y solo cambian cifras a petición |
| **c** | ¿Se retiran «Lo que viene en 90 días» y la tarjeta «Mapa anual» al graduar (conservando todas sus acciones)? | Sí, **pero al graduar, no antes**; la retirada la consulto pantalla a pantalla |
| **d** | ¿Los ajustes van en la copia de seguridad y en la nube (Supabase) o solo en este dispositivo? | **Copia sí; nube sí si ya sincroniza el plan**: un ajuste que no viaja deja dos móviles con previsiones distintas (N33) |
| **e** | **Ajustar un cobro hacia antes**: ¿se permite con aviso o se prohíbe? | Con aviso y segundo toque (N135); jamás sin aviso |
| **f** | ¿Quién diseña la hoja de acciones? | Codex el aspecto; yo el contrato (§4). Una PR funcional y otra visual, enlazadas |

## 7. Orden de trabajo, PR por PR (cada una: borrador, CI 8/8, fusión; las visuales las fusionas tú)

| Orden | PR | Contenido | Tipo | Bandera |
|---|---|---|---|---|
| 1 | **PV-2** identidad estable | `serie\|mes` en el evento; `resolverSerie` deja de casar por etiqueta; prueba de oro intacta | funcional | ninguna (sin cambio visible) |
| 2 | **N77** alcance visible | Corrige el mes 13 y dice «hasta qué mes» antes de aplicar | funcional | `?v3=1` |
| 3 | **PV-1 motor** | Almacén + aplicación de ajustes + vista previa N75 + deshacer | funcional | `?v3=1&agenda=1` |
| 4 | **PV-1 hoja** | Acciones en la hoja (reutilizando componentes) | visual (Codex) | `?v3=1&agenda=1` |
| 5 | **PV-3** estado de la ocurrencia | «Llegó / tarde / no llegará»; Hoy deja de tener detector propio | funcional | `?v3=1` |
| 6 | **PV-6** cola de fechas por confirmar | Amplía N164/N170 | funcional + visual | `?v3=1` |

**Calendario del hogar (de `docs/PLAN_DE_PRUEBAS_HOGAR_2026-12-18.md`):** 18-20/12 pruebas; 21/12 extracto y suelo (**la tabla de N166 se cierra aquí**); 22/12 graduación; **23/12 Agenda con acciones**
(coincide con PV-1); 31/12 siguiente tanda; 14/1 adopción. Las filas 1 y 2 caben antes del 23/12 si dices que sí a D-PV b.

## 8. Riesgos y lo que cuestiono de mi propio plan

- **Riesgo de cifras fantasma:** un ajuste olvidado falsea la previsión meses. Mitigación: caducan al llegar el real (invariante), el libro los lista y **un ajuste con más de 90 días se marca «¿sigue valiendo?»**.
- **Riesgo de dos verdades** durante la transición (Agenda nueva y detectores viejos). Mitigación: PV-3 antes que PV-10; ningún consumidor cambia a la vez que su fuente.
- **Lo que cuestiono:** PV-8 y PV-9 son atractivas pero **sin respuesta tuya a A1-A4 no sé si los avisos actuales de «Revisar mis datos» son útiles o ruido**; añadir otra fuente de avisos antes de saberlo
  repetiría el error de N171-N180 (cinco de diez ya existían). Por eso van en P2 y **PV-9 espera A1**.
- **Techo de peso:** la hoja de acciones **no** se añade a `views/prevision-v2.js` salvo el marcado imprescindible: motor en módulo propio.
- **Qué mediría el éxito** (si lo aceptas): % de importe con fecha conocida (hoy en `canonical-forecast-quality.js`), precisión de fecha a 3 meses (objetivo ≥ 80 %, N69), ajustes activos con más de 90 días.

## 9. Backlog: revisión de lo no implementado (18/12/2026)

- Se contrastaron todas las `N` de `docs/PROPUESTA_*` y `docs/TAREAS_*` con `docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md`: **ninguna idea sin construir se ha perdido**. Las únicas ausentes del backlog por número
  (N99, N101, N102, N104) están **hechas** el 8/12.
- Pendientes de construir hoy (⏳ y ⏸): 58 ⏳ + las fases B-E de N65 (⏸, 23/12). Las de previsión quedan **absorbidas por PV-1…PV-10** (tabla de §5) y se marcan en el backlog con «→ PV-n».
- Siguen sin tocarse (no son de previsión): N29, N60, N62, N88, N94, N95, N113, N39, N38, N64 y compañía, N138-N157, N172, N177-N180 (consulta al propietario ya abierta).

## 10. Corrección del 18/12 (tarde), tras leer el código antes de construir PV-1

Al ir a construir PV-1 comprobé tres cosas que **reducen su alcance** y que mi §0.3 y §5 afirmaban mal:

1. **N77 (alcance visible) ya existe, desde N162 (15/12):** «Ajustar» ofrece solo este mes / 3 / 6 / 12 meses / hasta fin de año y dice «de X a Y» antes de aplicar (`PREVISION_V2_ALCANCES`, `previsionV2AjusteHtml`). Lo único que queda es el desajuste «Agenda 12 meses = 13 meses naturales frente a 12 ajustables», que es un arreglo de una línea, no una pieza. **N77 se cierra (consulta al propietario).**
2. **El importe «solo esta vez» ya existe:** es «Ajustar» con alcance «Solo este mes» (N162), con vista previa (N75) y libro con deshacer tras recargar.
3. **La fecha «solo esta vez» tiene ya su mecanismo, a medias:** el motor de fechas consulta un aplazamiento por ocurrencia con clave `serie|mes` (`deps.deferral` → `expectedDeferralForRow`, `esperados-ui.js:39`; viaja en la copia). Hoy solo lo escriben «Aún no» / «Llegará tarde», **solo mueve hacia después**, solo fechas ciertas ya vencidas, y caduca solo. Lo que falta de verdad es **generalizarlo**: mover una ocurrencia futura a cualquier día (también antes, con aviso), también si su fecha es estimada, con la misma clave `serie|mes`.

**Efecto:** PV-1 deja de ser «un motor nuevo de ajustes» y pasa a ser «**generalizar el aplazamiento por ocurrencia + ponerle una acción en la Agenda**». Menos código, menos riesgo, y la unificación con PV-3 (llegó / tarde / no llegará) es natural: las dos escriben en el mismo almacén. Coste de `app.js` (techo 32.153/32.155): un `moved` en la línea de `timingEngine()` y una línea de registro del almacén en la copia, es decir, **justo el margen**; si hiciera falta más, se extrae antes algo de `app.js`.
**La acción visual en la Agenda queda reservada a Codex** (#858 reserva `previsionV2AgendaItemHtml`); yo entrego el almacén y el contrato, no el botón.
