# Propuestas del 20/12/2026 · sin número N (pendientes de A1–A4 y B1–B10)

> Tanda de «cada conversación nueva» (`CLAUDE.md`). **Sin numeración N:** hasta resolver A1–A4 y B1–B10 se registran por fecha y título (no se
> asigna N186 ni posteriores). **Proponer no es construir:** ninguna se construye sin el «sí» del propietario, y la arquitectura, el orden y la UX los
> decide Codex (`docs/ROADMAP_CONTROL.md`). Ninguna propuesta elimina funcionalidades: lo que «pliega» es una fila del backlog o una entrada
> duplicada, siempre conservando todas las acciones, y **cada recorte lo decide el propietario**.
> Todo lo que sigue se ha comprobado contra `main` en `4bd7d90b` (20/12/2026). Sin datos del hogar: los ejemplos son sintéticos.

## 0. Estado del backlog y por qué esta tanda empieza recortando

**Cuenta real en `docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md` (leída fila a fila de sus tablas, columna «Estado»):**

| Qué | Filas |
|---|---|
| Filas N abiertas (⏳ sin decidir o ⏸ aprobadas para después) | **76** |
| Filas N parciales (🟡: N97, N114) | **2** |
| Piezas PV abiertas (PV-4, PV-5, PV-7, PV-8, PV-9, PV-10) | **6** |
| Piezas PV parciales (PV-1, PV-3, PV-6) | **3** |
| Propuestas sin numerar de `ROADMAP_CONTROL.md` | **10** |
| Filas N hechas (✅ o ⏹ «ya existía») en las tablas | 47 |
| Filas N descartadas (❌: N83, N42, N169) | 3 |

Total abierto sin contar solapes: **78 filas N + 9 piezas PV + 10 sin numerar = 97.** Hay solapes declarados (varias filas N se pliegan en PV-n y
siguen contadas), así que el número de trabajos distintos es menor; no lo he deduplicado a mano porque esa deduplicación es justo la decisión que se
pide al propietario en §1.

**Ritmo de las últimas semanas (desde el 14/12):**

- **Añadido:** N138-N157 (20), N158, N161-N170 (10), N171-N180 (10), N181-N185 (5), PV-1…PV-10 (10, aunque pliegan filas antiguas) y las diez sin
  numerar del roadmap: **66 entradas nuevas** en siete días.
- **Construido:** 31 filas pasan a ✅ con fecha entre el 14 y el 18/12 en el propio backlog, más PV-2 y los parciales de PV-1, PV-3 y PV-6. En `main`
  entraron **52 fusiones** (primer padre) desde el 14/12, 15 de ellas desde el 18/12 (#868-#885, entre funcionales, documentales y visuales).
- **Conclusión:** el backlog crece más de lo que se construye (66 frente a ~31). Por la regla de la tanda, **esta empieza por recortar** (§1) y las diez
  nuevas (§3) se acompañan de lo que pliegan. Si el propietario acepta los plegados de §1, el abierto baja de 78 a 66 filas N antes de sumar las diez.

## 1. Recortes y plegados propuestos (decide el propietario)

Ninguno retira una pantalla ni una acción de la app: son filas del backlog que ya están cubiertas, repetidas o condicionadas a lo mismo.

| Fila | Propuesta | Por qué (comprobado) |
|---|---|---|
| **N74** «Repaso de cinco minutos del día 1» | Plegar en el **Repaso semanal** existente (B5) y en la propuesta 1 | `views/repaso-v2.js` ya recorre saldos → extracto → lo que vino → bandeja → listo, con cronómetro y su almacén `repaso-semanal` (líneas 1-20). Un segundo ritual mensual repetiría cuatro de sus cinco pasos |
| **N88** «Bandeja única de lo que necesita atención» | Plegar en la propuesta 1 | Hoy hay **seis superficies** que preguntan «qué falta»: Hoy «Qué necesita tu atención», Repaso semanal, Esperados (`esperados-ui.js`), «Por revisar» (N164), PV-6 «Fechas por confirmar» (`views/cola-fechas.js`) y «Revisar mis datos» (`revisar-datos.js`). Una séptima pantalla agravaría el problema; ordenar las existentes en un recorrido, no |
| **N80** «Tarjetas por titular» | Marcar como descartada por referencia | Es la misma idea que **N169**, que el hogar descartó el 18/12 (B3); la fila N80 sigue figurando como ⏳ en §2.1 |
| **N76** «Libro de ajustes» | Cerrar (ya propuesto el 17/12; sigue sin respuesta) | «Ajustes hechos» de N162 (`views/prevision-v2.js:2279`, almacén `prevision-ajustes`) |
| **N114** «Funciones en prueba con caducidad» | Cerrar | 🟡 «cubierta en lo esencial» por N137 desde el 12/12; lo que falta («Quitarla») es una decisión del hogar, no una función |
| **N153** «Carga por demanda» | Plegar en **N97** | Las dos dicen «solo si Hoy pasa de 1,5 s en el iPhone»: es la misma condición y la misma medida |
| **N150** «Estados que no dependen del color» | Plegar en la propuesta 5 | El vocabulario único del estado del dato lleva texto además de color por construcción |
| **N127** «Renovaciones del año» | Descartar (voto propio desde el 10/12) | Solapa con PV-8 (vencimientos como ocurrencias), que ya pliega N48 y N92 |
| **N172, N177, N178, N179** | Pedir el «sí/no» pendiente | Las cuatro tienen voto «no construir» o «solo enlazar» porque ya existen en parte; llevan desde el 16/12 sin decisión y engordan la cuenta |

Sigue pendiente, además, la propuesta de recortes del 16/12 (§2.14 del backlog: reasignar trece filas de UX a Codex, descartar cinco, plegar N53 en
N64), que no se repite aquí.

## 2. Análisis crítico con datos del código

Medido en `main` `4bd7d90b`; son tamaños y recuentos del repositorio, no del uso.

1. **El tamaño sigue concentrado.** `app.js` tiene **32.155 líneas (1,72 MB)**; `index.html`, **8.920 líneas y 295 etiquetas `<script>`**. En la raíz
   hay **271 ficheros `.js`**, de ellos **151 `canonical-*.js`**, y **41 hojas CSS**. `views/prevision-v2.js` mide **4.928 líneas (352 KB)** y aloja
   tres cosas distintas: Previsión, la Agenda y, desde #869, **Control financiero** (líneas 4186-4657, unas 470), que según su propio comentario
   «no depende de V3, Agenda ni Tabler» (línea 4240) pero se carga con todo Previsión.
2. **Rutas.** `viewTitles` declara **62 vistas** (`app.js:398`). La navegación principal agrupa varias por destino (`views/navegacion-v2.js`), pero el
   número de pantallas alcanzables no ha bajado con el rediseño.
3. **Cinco presentaciones vivas** con la regla de «mismas funciones»: clásico (`styles.css`, 297 KB, 42 reglas `display: none`), v2 (`tema-v2.css`,
   221 KB, **60** `display: none`), Tabler por defecto (`tema-tabler.css`, 37 KB, 3), piloto marino (`tema-marino.css`, 4 KB, 0) y la capa `?v3=1`
   (`rediseno-v3.css`, 14 KB, 4). Ninguna prueba recorre las acciones visibles de cada presentación y las compara; las de Tabler (`tests/tema-tabler.*`)
   comprueban la elección del tema, no la paridad de acciones.
4. **Seis superficies de «lo que falta»** (ver N88 en §1). Cada una tiene su motor de lectura y su texto; un mismo pago estimado puede aparecer a la
   vez en «Por revisar», en PV-6 y en Esperados con tres redacciones.
5. **El estado del dato se escribe a mano en cada vista.** Hay **178 apariciones de «—»** como contenido de celda o texto (`"—"` o `>—<`) repartidas en
   **38 ficheros** JS, y variantes libres: «sin fecha» (24), «Día estimado»/«día estimado» (16), «sin dato»/«Sin dato» (12), «Sin saldo»/«sin saldo» (9).
   La matriz de F2 (`docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md` §4) ya encontró que «—» significa cosas distintas: cancelado (H3), comprometido con
   tarjeta (H5) o ausente; H9 muestra que el motor del pulso podía leer un ausente como cero.
6. **Control es aún de lectura en lo que más pesa.** Muestra saldos por cuenta con origen y fecha, la matriz del mes y **hasta cinco** próximos
   movimientos (`views/prevision-v2.js:4259`) con su certeza («Día estimado»), pero desde ahí no se confirma ninguna fecha: el único botón lleva a la
   Agenda (línea 4276). El estado del mes dice «Cierre sin firmar» (línea 4192) sin ofrecer el cierre.
7. **Lo que cubre bien.** Las copias incluyen los almacenes nuevos (`BACKUP_LOCAL_STORES`, `app.js:1336`, con `prevision-ajustes`,
   `ocurrencia-fechas` y `expected-answers`; vigilado por `tests/arq6-copia-completa.test.cjs`). Control ya anuncia una línea breve y no el panel
   entero (H12 resuelto, `index.html:458`). Las compras con tarjeta sin cargo ya se devengan (`app.js:5311-5315`, WP-30). Por eso no propongo nada
   sobre eso.
8. **Lo que no he podido medir:** el uso real de cada superficie (no hay datos del hogar en el repositorio), el ancho real de Control a 390 px (no he
   abierto un navegador en esta sesión) y si en la práctica hay recibos devueltos (propuesta 7: se pide medir antes).

## 3. Las diez propuestas

Ninguna repite las diez sin numerar de `ROADMAP_CONTROL.md` (último día comparable, conciliación entre cortes, importaciones solapadas, pagado y
pendiente por partida, fechas por impacto, primer descubierto por cuenta, apuntes posteriores al cierre, cuota modificada, simulación desactualizada,
cambios por origen) ni lo entregado o en curso hoy (#878-#885, referencia congelada #884, aviso de ventana corta, N75 a 390 px, cobros en PV-6,
alternativa A del siguiente cobro, H1/H3/H4/H5/H9/H11). Busqué en `docs/PROPUESTA_*`, el backlog y el roadmap cada idea por sus palabras clave; donde
hay parentesco se dice en «Comprobación».

---

### P1 · Repaso semanal como recorrido único de control (20/12/2026)

- **Sección:** Hoy › Repaso semanal (B5), con entrada también desde Control.
- **Problema:** seis superficies preguntan «qué falta» (§2.4) y ninguna dice «ya está todo». El Repaso semanal es la única que recorre en orden y
  termina, pero no conoce las colas nuevas: ni PV-6 (fechas estimadas que mueven el mínimo) ni «Revisar mis datos».
- **Recorrido:** 1) Saldos (igual que hoy). 2) Extracto (igual). 3) Lo que vino (igual, Esperados). 4) **Nuevo:** «Fechas por confirmar», las tres
  primeras de la cola PV-6 con sus mismas acciones (confirmar, otra fecha, saltar, deshacer). 5) Bandeja sin partida (igual). 6) **Nuevo:** «Revisar
  mis datos», solo el recuento por comprobación y «Ver». 7) Listo, con lo que queda pendiente dicho en una línea.
- **Estados:** vacío por paso («Nada por confirmar», y se salta con un toque, como hoy); carga («Calculando…» del motor de PV-6); error recuperable
  («No se ha podido calcular la cola; sigue con el resto»), sin bloquear el repaso.
- **Accesibilidad:** a 390 px un paso por pantalla, como hoy; foco al título de cada paso; «Siguiente» con Intro; el progreso como texto («Paso 4 de 7»)
  además de la barra; anuncio breve por `announceStatus` (`app.js:4019`).
- **Dependencia:** PV-6 en `main` (#883, ya fusionado); `revisar-datos.js` solo con `?v3=1` (línea 274): los pasos nuevos, también tras `?v3=1`.
- **Prioridad:** **P1** (voto propio).
- **Criterio de aceptación:** con un hogar sintético con 2 fechas estimadas y 1 traspaso sin pareja, el repaso muestra los pasos 4 y 6 con esos
  recuentos; confirmar una fecha en el paso 4 deja la Agenda, «Por revisar» y PV-6 con el mismo estado tras recargar; sin `?v3=1` el repaso es idéntico
  al actual (prueba de paridad).
- **Retira o pliega:** pliega **N74** y **N88** (filas del backlog). No retira ninguna superficie: «Por revisar», PV-6 y «Revisar mis datos» siguen donde
  están.
- **Comprobación:** **ya existe** el Repaso (`views/repaso-v2.js:1-20`, `REPASO_V2_PASOS` en la línea 20); se propone como mejora de lo existente.
- **Crítica propia:** alarga un ritual que se pidió de ≤ 10 minutos (M-COSTE). Si el cronómetro del repaso pasa de 10 minutos de media, los pasos 4 y 6
  se quedan solo con el recuento y el enlace.

### P2 · Control: tareas por cuenta junto a su saldo (20/12/2026)

- **Sección:** Control financiero › Saldos.
- **Problema:** Control dice el saldo, su origen y su fecha, pero no si esa cuenta tiene algo pendiente que haga dudar del saldo: dejó de traer
  movimientos (N181), saldo declarado que no cuadra con los movimientos (N175) o un traspaso sin su otra mitad (N174). Todo eso ya lo calcula «Revisar
  mis datos», en Ajustes, lejos de la cifra.
- **Recorrido:** bajo cada cuenta, una línea «2 cosas por revisar» que despliega las comprobaciones de esa cuenta, cada una con su acción de siempre
  (importar extracto, actualizar saldo, abrir el movimiento). Sin cuenta afectada, no sale nada.
- **Estados:** vacío (no se pinta la línea); carga (el resto de Control no espera: la línea aparece después); error («No se ha podido comprobar esta
  cuenta») sin ocultar el saldo.
- **Accesibilidad:** `<details>` nativo; texto «Por revisar» además del color; a 390 px la línea va debajo del saldo, no al lado; el resumen dice la
  cuenta por su nombre visible para el lector.
- **Dependencia:** `revisar-datos.js` expone `comprobar` (línea 168), pero sus resultados no llevan siempre la cuenta: hay que añadirla sin cambiar los
  recuentos. Solo con `?v3=1`.
- **Prioridad:** **P2** (voto propio): solapa con P1; construir P1 primero y medir si esta sigue haciendo falta.
- **Criterio de aceptación:** con un hogar sintético cuya cuenta B no tiene movimientos en 40 días, Control muestra «1 cosa por revisar» solo en B, y el
  recuento total coincide con el de «Revisar mis datos».
- **Retira o pliega:** nada.
- **Comprobación:** no existe en Control (`views/prevision-v2.js:4245-4277` no llama a `revisar-datos.js`); las comprobaciones sí existen (N174, N175,
  N181).

### P3 · Control: confirmar una fecha estimada sin salir del panel (20/12/2026)

- **Sección:** Control financiero › Próximos movimientos.
- **Problema:** Control rotula «Día estimado» en los próximos movimientos (`views/prevision-v2.js:4261`), pero para confirmarlo hay que ir a la Agenda o
  a Previsión › PV-6 y volver a mano.
- **Recorrido:** en cada fila con «Día estimado», «Confirmar fecha» abre la misma ficha de PV-6 para esa ocurrencia (propuesta del extracto, simulación
  N75 sin escribir, confirmar/otra fecha/saltar/deshacer). Al aplicar, Control se repinta y el foco vuelve a la fila.
- **Estados:** vacío (sin estimados, no hay botón); carga («Calculando…» de la simulación); error («La fecha ha cambiado mientras tanto; vuelve a
  abrirla», el mismo texto que PV-6).
- **Accesibilidad:** el botón nombra el pago («Confirmar fecha de [pago]»); retorno de foco como H7; Esc cierra; a 390 px la ficha es hoja inferior y no
  tabla (evita el desborde de N75 documentado por Codex).
- **Dependencia:** PV-6 (`views/cola-fechas.js`) y su revisión de Codex; solo con `?v3=1`; diseño de la ficha por Codex.
- **Prioridad:** **P1**.
- **Criterio de aceptación:** confirmar desde Control escribe lo mismo que desde PV-6 (mismo almacén, misma clave `serie|mes`); tras recargar, Agenda,
  Control y PV-6 muestran la fecha confirmada; «Deshacer» desde Control no pisa otra edición posterior (regla de #883).
- **Retira o pliega:** nada; es otra entrada a PV-6. Si el propietario prefiere un solo sitio, la alternativa es solo enlazar a PV-6 con el elemento
  enfocado.
- **Comprobación:** no existe (único botón: `data-control-agenda`, línea 4276). No repite la fila «Agenda · P1» del roadmap (que ordena por impacto); aquí
  se actúa desde Control.

### P4 · Control: lo gastado este mes que aún no tiene partida (20/12/2026)

- **Sección:** Control financiero › Seguimiento mensual.
- **Problema:** la matriz suma lo registrado por partida (`planMesCollect`); un movimiento real sin partida no cuenta en ningún grupo, así que el mes
  parece ir mejor de lo que va. Es distinto de H1 (partidas sin real): aquí hay real sin partida.
- **Recorrido:** bajo la matriz, «Este mes: 4 movimientos sin partida · 230 € (ejemplo sintético)» → «Asignar» abre Clasificar (`views/clasificar-v2.js`)
  filtrado a ese mes; al volver, la matriz se recalcula y el foco vuelve a la línea.
- **Estados:** vacío («Todo lo de este mes tiene partida»); sin extracto del mes («Aún no hay movimientos de este mes»), distinto de cero; error de carga
  sin ocultar la matriz.
- **Accesibilidad:** cifra con su texto, no solo color; botón con nombre completo; retorno como H7 (`#control-cuentas?mes=AAAA-MM`).
- **Dependencia:** que Clasificar acepte un filtro de mes desde la URL (comprobar; hoy la bandeja de Movimientos agrupa los últimos 90 días,
  `views/prevision-v2.js:2101`); usar la misma cifra que la bandeja para no dar dos números.
- **Prioridad:** **P1**.
- **Criterio de aceptación:** con un mes sintético de 10 movimientos, 3 sin partida, la línea dice 3 y su importe; tras asignarlos, 0, y el registrado del
  grupo sube lo mismo.
- **Retira o pliega:** nada.
- **Comprobación:** «sin partida» existe en Movimientos (`views/movimientos-v2.js:495-528`) y en Previsión (gasto variable); no en Control.

### P5 · Un solo vocabulario del estado del dato, en toda la app (20/12/2026)

- **Sección:** transversal (Hoy, Control, Plan · Mes, Agenda, Previsión).
- **Problema:** «—» y «sin dato» significan cosas distintas según la pantalla (§2.5). La regla del roadmap «datos ausentes siempre diferenciados del cero»
  existe, pero se cumple vista a vista.
- **Recorrido:** un componente único (función de presentación) con estados cerrados: *real con fecha*, *declarado sin fecha*, *estimado por el plan*,
  *previsto*, *borrador*, *en curso*, *ausente*; y, si el propietario decide H3/H5, *cancelado* y *comprometido*. Cada estado: texto corto, icono y
  descripción para el lector. Se adopta por pantallas, empezando por Control.
- **Estados:** es el catálogo de estados; su propio vacío es «ausente», nunca «0,00 €».
- **Accesibilidad:** texto siempre visible además del color (cubre N150 para estos casos); contraste en los cinco temas; a 390 px el texto no se trunca.
- **Dependencia:** decisiones H3 y H5 del propietario para los dos estados con criterio; Codex fija el aspecto.
- **Prioridad:** **P1** (solo presentación; no cambia cifras).
- **Criterio de aceptación:** una prueba estática falla si una celda de importe de Control, Plan · Mes o Agenda pinta «—» sin pasar por el componente;
  con un saldo `null` la cifra dice «Sin saldo», nunca «0,00 €» (guardián de H9 en la presentación).
- **Retira o pliega:** pliega **N150** para estos estados y la parte de presentación de H2, H4 y H8. No decide H3/H5.
- **Comprobación:** no existe un componente común: hay 178 «—» en 38 ficheros. Las propuestas previas de «vocabulario» (N121, cifras gemelas) son sobre
  nombres de medidas, no sobre el estado del dato.

### P6 · Control: del estado del mes al cierre, con vuelta (20/12/2026)

- **Sección:** Control financiero › Mes de control → Cierre.
- **Problema:** Control informa «Cierre sin firmar» de un mes pasado (`views/prevision-v2.js:4192`) pero no lleva al cierre; hay que buscar Cierre en el
  menú y volver a elegir el mes.
- **Recorrido:** si el mes elegido ya acabó y no está firmado, «Cerrar [mes]» abre Cierre en ese mes; al terminar o al pulsar «‹ Volver a Control», vuelve
  al mismo mes con el foco en el botón (mismo patrón que H7).
- **Estados:** mes en curso (no hay botón; «Se cierra a partir del día 1»); firmado (sin botón; «Cierre firmado»); error si el mes no existe en el plan.
- **Accesibilidad:** el botón nombra el mes; retorno de foco; funciona con la URL (`#control-cuentas?mes=AAAA-MM`) tras recargar.
- **Dependencia:** que Cierre acepte el mes por URL; diseño de Codex. No toca la lógica del cierre.
- **Prioridad:** **P2**.
- **Criterio de aceptación:** con noviembre sintético sin firmar, el botón abre Cierre en noviembre; volver deja Control en noviembre y el foco en el
  botón; con diciembre en curso no aparece.
- **Retira o pliega:** nada.
- **Comprobación:** no existe (el bloque de Control no tiene ningún enlace a Cierre). No repite «Cierre · P2» del roadmap (apuntes posteriores al cierre).

### P7 · Recibo devuelto: la obligación sigue viva (20/12/2026)

- **Sección:** Movimientos → Esperados → Previsión.
- **Problema:** si el banco devuelve un recibo (cargo y abono del mismo importe y concepto pocos días después), el pago sigue debiéndose, pero la app lo
  puede dar por pagado al ver el cargo, y la previsión deja de contarlo.
- **Recorrido:** al importar, si un cargo que respondió a una ocurrencia tiene un abono gemelo en ≤ 10 días, «Por revisar» pregunta «¿Os devolvieron este
  recibo?»: «Sí, sigue pendiente» (la ocurrencia vuelve a pendiente y se pide la fecha del nuevo cargo, reutilizando PV-1) · «No, era otra cosa».
  Nunca se decide solo.
- **Estados:** vacío (no sale nada); varias parejas posibles (se pide elegir, no se adivina); error de importación ajeno a esto.
- **Accesibilidad:** pregunta en texto completo con importe y fecha; botones con nombre; a 390 px una pregunta por tarjeta.
- **Dependencia:** PV-3 (estado de la ocurrencia) y PV-1 (fecha solo esta vez). **Medir primero:** contar en «Revisar mis datos» cuántas parejas
  cargo/abono gemelas hay en 12 meses, sin nombres.
- **Prioridad:** **P2, medir primero** (voto propio: si la medida da 0 en un año, descartar).
- **Criterio de aceptación:** con un extracto sintético con un cargo de 50 € el día 5 y un abono de 50 € con el mismo concepto el día 7, se pregunta una
  vez; «Sí» devuelve la ocurrencia a pendiente y la previsión vuelve a restar 50 €; «Deshacer» lo deja como estaba.
- **Retira o pliega:** nada.
- **Comprobación:** no existe detección (búsqueda de «devuelt», «devolución de recibo» y «retroce» sin resultados en motores; la hoja de origen sí tenía
  una columna de devoluciones de recibos, `app.js:4578`). La séptima auditoría citaba el recibo devuelto como causa de descubierto por cuenta (eso es la
  fila «Hoy · P2» del roadmap), no la obligación que sigue viva.

### P8 · Paridad de acciones entre diseños, vigilada por una prueba (20/12/2026)

- **Sección:** gobierno y pruebas (sin pantalla).
- **Problema:** la regla es que las presentaciones conservan las mismas funciones (`CLAUDE.md`), pero hay cinco y 109 reglas `display: none` entre los
  temas (§2.3). Nadie comprueba que un tema no oculte una acción.
- **Recorrido:** una prueba de navegador abre las vistas principales (Hoy, Control, Plan · Mes, Previsión, Movimientos, Ajustes) con un hogar sintético en
  Tabler, v2 y clásico, inventaría los controles accionables visibles o alcanzables con un toque (por su `data-*` o su nombre accesible) y compara. Las
  diferencias permitidas viven en un JSON declarado (como `cifras-gemelas.json`).
- **Estados:** no aplica (no es UI); el informe dice qué acción falta en qué tema.
- **Accesibilidad:** inventaría por nombre accesible, así que también detecta botones sin nombre.
- **Dependencia:** Codex (UX) define qué cuenta como «alcanzable con un toque»; complementa N157 (capturas a 390 px), no la sustituye.
- **Prioridad:** **P2**.
- **Criterio de aceptación:** romper a propósito una acción en un tema (ocultar «Importar extracto» en Tabler) hace fallar la prueba; con `main` pasa o
  lista las diferencias ya declaradas.
- **Retira o pliega:** nada.
- **Comprobación:** las propuestas anteriores citan «paridad con `?tema=clasico`» como paso de prueba de entregas sueltas (28/11); no hay una prueba
  general (`tests/tema-tabler.test.cjs` comprueba la elección del tema).

### P9 · Control en su propio fichero, sin cambio visible (20/12/2026)

- **Sección:** arquitectura (Control financiero).
- **Problema:** Control vive dentro de `views/prevision-v2.js` (líneas 4186-4657 de 4.928) aunque no depende de Previsión; cada cambio de Control toca el
  fichero más grande de las vistas y comparte revisión con Previsión y Agenda.
- **Recorrido:** mover las funciones `previsionControl*` a `views/control.js` con el mismo comportamiento; mantener los nombres globales que usen otras
  vistas o envolverlos; la prueba XGO-01 (`tests/xgo01-sin-funciones-duplicadas.test.cjs`) vigila que no haya duplicados.
- **Estados:** sin cambios.
- **Accesibilidad:** sin cambios (las pruebas de Control existentes deben pasar intactas).
- **Dependencia:** decisión de arquitectura de Codex; hacerlo entre entregas de Control, no en medio de #884.
- **Prioridad:** **P3** (voto propio: solo si Codex lo pide; no aporta nada al hogar por sí sola).
- **Criterio de aceptación:** `npm run verify` y las pruebas `c869-control-financiero.*` y `f2-*` pasan sin tocar su contenido; `prevision-v2.js` baja unas
  470 líneas.
- **Retira o pliega:** nada.
- **Comprobación:** no hay ninguna propuesta previa que mencione extraer Control.

### P10 · Anuncios para lectores de pantalla: el patrón de Control en toda la app (20/12/2026)

- **Sección:** accesibilidad transversal.
- **Problema:** `index.html` declara **41** `aria-live` y las vistas JS otras **24**; varias están sobre contenedores que se repintan enteros, así que un
  lector puede leer un panel completo en cada cambio. Control ya lo resolvió (H12: una línea `role="status"` breve, `index.html:458`).
- **Recorrido:** inventario de las 65 regiones; las que envuelven un panel pasan al patrón de Control (una línea de estado o `announceStatus`); una prueba
  estática impide `aria-live` en elementos que contienen tablas o listas largas.
- **Estados:** no aplica.
- **Accesibilidad:** es su objeto; verificar con VoiceOver (enlaza con N124, que necesita a una persona con iPhone).
- **Dependencia:** ninguna técnica; Codex para el texto de los anuncios.
- **Prioridad:** **P3**.
- **Criterio de aceptación:** ningún `aria-live` envuelve un elemento con `table`, `ul` de más de 5 elementos o un `article` completo; los anuncios de las
  vistas principales caben en una frase.
- **Retira o pliega:** nada.
- **Comprobación:** la octava auditoría mencionó `aria-live` solo para el gráfico de Previsión; H12 lo arregló solo en Control.

## 4. Orden que propondría (Codex decide)

1. Recortes de §1 (decisión del propietario, sin código).
2. P5 (vocabulario del dato) en Control, P3 (fecha desde Control) y P4 (sin partida del mes): son lo más cercano a «control accionable».
3. P1 (Repaso como recorrido), y solo después P2 si P1 no basta.
4. P7 tras medir; P6 y P8 cuando Codex tenga el diseño; P9 y P10 si sobran manos.

**Balance de esta tanda:** suma 10 propuestas y propone plegar o cerrar 8 filas (N74, N88, N80, N76, N114, N153, N150, N127) y resolver otras 4 (N172,
N177, N178, N179). Si se aceptan los doce, las filas abiertas pasan de 78 a 66 y, con las diez de hoy, a 76: menos que antes de esta tanda. Si no
se acepta ninguno, el backlog crece en diez y la próxima tanda debe ser solo de recortes.
