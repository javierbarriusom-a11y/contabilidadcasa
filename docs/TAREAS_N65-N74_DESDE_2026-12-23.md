# Las diez tareas N65-N74, listas para el 23/12 (preparadas el 8/12/2026)

> **Solo documentación.** Nada de esto se construye antes de declarar la app cerrada (≈ 22/12). Es la lista de trabajo ya pensada, con criterios de
> aceptación comprobables, para empezar el 23/12 sin volver a decidir nada. Sin cifras ni nombres del hogar: lo que hay de ellos está en la hoja privada.

## 0. Por qué no se construyen ahora (y qué decide)

El hogar marcó las diez (D-N75 d, 6/12) y pidió «generarlas». **No se construyen hoy**, por tres razones que se suman:

1. **Ya lo decidió el hogar:** D-N75 (a) = **opción 2** (la fase A de N65 ya, tras `?agenda=1`; las fases B, C, D y E **desde el 23/12**, porque cambian cifras de la pantalla que se enseña). Construirlas ahora **revierte esa decisión**, no la cumple.
2. **Congelación D-N74, regla E:** solo entran puntos de la lista y arreglos de fallos. N65-N74 son de la lista, pero con fecha ya fijada; el único arreglo que corre es el E1 de §1 (H2), y solo si se confirma.
3. **Lo que enseñó el 8/12** (§1): faltan datos para diagnosticar la previsión y cuatro de las diez tareas escriben en ella.

## 1. Lo que enseñaron las capturas del 8/12 (condiciona el orden)

Visto en las capturas del hogar y en el código; **no probado** en la app.

- **H1. Hoy ya lleva cifras de la previsión:** «Fin de mes» con su margen sobre el suelo, el gráfico de «Saldo previsto», la insignia de confianza y los avisos de suelo (`views/hoy-v2.js`). Consecuencias: «enseñar solo Hoy» (D-N78 b) **no evita la previsión**, y N70 y N71 añaden exposición sobre algo no validado.
- **H2. Ventana del ajuste (candidato a E1, confirmado por captura):** la Agenda en «12 meses» enseña trece meses naturales (365 días) y «Ajustar 12 meses» escribe doce **desde el mes en curso** (`PREVISION_V2_AJUSTE_MESES`): el mes trece queda como estaba. N77 (alcance visible) lo cierra de raíz; un arreglo mínimo antes sería E1.
- **H3. Un ingreso con extras en varios meses:** la media del plan los reparte; la corrección planeada en la hoja (B3) **no recogía uno de los meses con extra** y, con él, el efecto anual del ajuste cambia de signo. **B3 queda en pausa.** La herramienta correcta es N72 (puntual) o N78 (naturaleza de la partida), no sobrescribir doce meses.
- **H4. Gasto variable:** casi todo lo medido son liquidaciones de tarjeta, es decir, **gasto diario real**; lo anual o puntual pesa poco. La medición no parece contaminada, pero el error mes a mes de la propia medición sigue siendo grande (cerca de la mitad): pide **banda (N79)**, no una cifra fija. El previsto apenas reserva gasto diario: de ahí el desvío.
- **H5. Una fila sin futuro:** buscar su nombre en la Agenda devuelve «nada» y «Ajustar» responde «nada que ajustar». La fila de «¿Me fío?» que proponía el mayor recorte puede ser **solo pasado**. Pendiente de la tabla «Partidas a revisar».
- **H6. Incoherencia sin explicar:** las salidas totales de la Agenda a 12 meses no cuadran con lo medido en variable más cuotas de deuda. Hasta aclararlo (¿deudas que terminan antes de un año?, ¿salidas que el plan no recoge?), **no se trata como fiable el saldo final del plan**.
- **H7. Aviso de suelo el día de hoy:** la Agenda dice que el momento más justo es el propio 8/12, por debajo del suelo. Se valida con el saldo real y la fecha del último extracto importado.

**Pendiente del hogar para cerrar el diagnóstico** (hoja, bloque «Martes 8/12»): tabla «Partidas a revisar»; resto de la tabla mensual de «Qué hay dentro»; el real de los últimos doce meses del ingreso con extras y cuándo llega cada extra; Agenda › Pagos › 30 días; fecha del último extracto y saldo real de hoy.

**8/12 (tarde): llegaron las capturas.** Veredictos en `docs/DIAGNOSTICO_PREVISION_2026-12-08.md` §1: H3, H4 y H6 confirmadas; H5 descartada (es el mayor ingreso inflado); H7 explicada y con N90 hecha como arreglo E1. B3 ya se puede hacer a mano (extras en junio y noviembre).

## 2. Reglas comunes a las diez

- **Un PR por tarea**, con `npm run verify` completo y las guardias de siempre (XGO-01, capacidades, medidor XGO-02, CAT-17, ARQ-3 con `canonical-ocurrencias.js` en el contador de motores).
- **Tras `?agenda=1`** hasta que el hogar gradúe la Agenda (D-N75 a); sin la bandera, la Previsión no cambia.
- **En `views/prevision-v2.js` o motor nuevo**; ninguna toca `app.js` (como N61 y N65).
- **Las que escriben datos (N66, N72, N68, N67)** exigen, antes de «Aplicar», la **vista previa del suelo (N75)** y, después, **deshacer que sobreviva a recargar (N76)**: sin ellas repiten el riesgo de «Ajustar» (H2, H3, H5).
- **Cada tarea dice qué retira** (la app tiene 188 titulares): no se añade una pantalla sin quitar otra.
- **Lenguaje:** «cobro de fecha y cuantía inciertas»; sin probabilidades inventadas; un cobro **nunca se adelanta** sin avisar del riesgo.

## 3. Las diez tareas, en el orden de D-N75 (d)

### 1 · N65 · Agenda de movimientos futuros (fases A y B-prep hechas: #750, #751)
- **Falta:** retirar «Lo que viene en 90 días» (al graduar la bandera), estados vacío/error/carga, 390 px sin desbordar y teclado completo.
- **Aceptación:** la suma de las ocurrencias de un tramo **iguala** las cifras del gráfico (prueba de oro); sin bandera nada cambia; una prueba por cada origen de fecha (regla, aprendido, indicado, estimado, real).
- **Retira:** «Lo que viene en 90 días».
- **Condición del 8/12:** corregir H2 (mes trece) antes de que otras acciones se apoyen en la ventana.

### 2 · N66 · Ajustar una ocurrencia (fase B)
- **Entregable:** hoja de la ocurrencia con fecha e importe «solo esta vez / en adelante», vista previa del punto más bajo, prudencia y deshacer; almacén en la copia y la nube.
- **Aceptación:** «solo esta vez» no toca la partida; «en adelante» sí; un cobro adelantado avisa; deshacer funciona tras recargar; la copia completa lo recupera.
- **Depende de:** N75 y N76 (§4).
- **Retira:** el viaje a Plan › Partidas para corregir un mes.

### 3 · N68 · Conciliación previsto ↔ real al importar
- **Entregable:** cada movimiento del extracto busca su ocurrencia (misma partida; umbrales de fecha e importe **fijados con el hogar sintético antes de construir**); marca «llegado» y dice «llegó N días tarde y X € más»; lo que no casa va a «¿Me fío?».
- **Aceptación:** sobre el hogar sintético, ningún cobro se marca llegado sin casar, y los casados alimentan el día aprendido (N57).
- **Riesgo:** toca el importador; no se estrena el mismo día que un extracto real.

### 4 · N69 · La precisión, por ocurrencia
- **Entregable:** «de los N movimientos previstos el mes pasado, M llegaron en fecha (±2 días) y por su importe (±5 %)»; arriba en «¿Me fío?» y guardada cada mes en el Cierre.
- **Aceptación:** solo lectura; objetivo ≥ 80 % en fecha a tres meses; reutiliza la medición que ya enseña la tarjeta del variable (no hay otro cálculo).
- **Depende de:** N68 (necesita el casado).

### 5 · N72 · «+ Movimiento previsto» puntual
- **Entregable:** un pago o cobro de una sola vez creado desde la Agenda, con fecha, importe y certeza, sin inventar una partida; «se repite cada N meses» si lo es.
- **Aceptación:** entra en el gráfico y en la Agenda; deshacer tras recargar; la copia lo recupera.
- **Condición del 8/12:** es la vía correcta para los extras de un ingreso en meses concretos (H3).
- **Depende de:** N66 (hoja y almacén).

### 6 · N67 · Carril de inciertos «con y sin»
- **Entregable:** un cobro de fecha y cuantía inciertas queda **fuera del plan base por defecto**; en el gráfico, línea discontinua «si llega» desde la fecha que diga el hogar. **Nunca ponderado**.
- **Aceptación:** evento de ingreso en `canonical-scenario-engine.js`; «con» y «sin» coinciden hasta la fecha; al pasar de incierto a cierto se integra sin duplicar.
- **Condición del 8/12:** el cobro incierto ya existente se saca hoy poniéndolo a 0 a mano; N67 lo sustituye.

### 7 · N74 · El repaso de los cinco minutos del día 1
- **Entregable:** recorrido guiado de la Agenda del mes: confirmar el día de los cinco mayores, marcar lo incierto, revisar los «día estimado» y cerrar con «Previsión revisada el *día*»; se engancha al Cierre.
- **Aceptación:** guarda la fecha de la última revisión y la confianza la usa.
- **Condición del 8/12:** solo sobre una previsión validada (H6, H7).

### 8 · N70 · Hoy: «Próximos 7 días»
- **Entregable:** tira de tres líneas con lo que más mueve el saldo esta semana y el día más justo; «Ver la agenda».
- **Aceptación:** **entra solo si sale otra cosa de Hoy** (techo de altura, N29) y con el informe de N26 delante.
- **Condición del 8/12:** el horizonte de siete días es el más fiable (días conocidos), pero Hoy ya lleva previsión (H1): se mira cuánto añade.

### 9 · N73 · Lo que se repite y el plan no cuenta
- **Entregable:** «este cargo aparece los tres últimos meses y no está en el plan» → «Añadir a la agenda» (serie con su día e importe medianos).
- **Aceptación:** hace accionable la lista de N55 y une el detector de gasto fantasma (N51); con el informe de N26.
- **Condición del 8/12:** hay cargos repetidos sin partida en el variable (H4): es su salida natural.

### 10 · N71 · Avisos del día anterior
- **Entregable:** aviso de un cargo grande con el saldo justo, como notificación local donde el sistema la permita y siempre en la bandeja de Hoy.
- **Aceptación:** en iPhone una PWA solo recibe avisos instalada en la pantalla de inicio (A1) y sin servidor no hay aviso con la app cerrada; la alternativa sin servidor es el .ics con alarma.
- **Condición del 8/12:** más avisos sobre una previsión no validada son más ruido; **va la última**.

## 4. El orden cambia: D-N79 respondida el 8/12 («sí, N75 y N77 antes de N66»)

Las tareas de seguridad de §10.2 de la propuesta (N75, N76, N77) **no estaban** en el orden de D-N75 (d), y N66 escribe datos. **Decidido: N75 + N77 en el mismo cambio de «Ajustar», antes de N66**, y N76 justo con N66. Costaría una sesión corta (reutilizan N59 y `seriesOverrides`) y evita que N66 herede el riesgo de H2, H3 y H5. **Orden resultante desde el 23/12:** N65 → **N75 + N77** → N66 (con N76) → N68 → N69 → N72 → N67 → N74 → N70 → N73 → N71. Sigue sin construirse nada antes del 23/12.

## 5. Qué se enseña el 12/12

**D-N78 respondida el 8/12: (a) «tal cual», antes del diagnóstico.** Con él (la previsión a 12 meses no se sostiene con lo medido) se pide reconsiderar: **D-N85**. Mi recomendación sigue siendo **(c), esperar al 22/12**: «solo Hoy» (b) no evita la previsión (H1) y «tal cual» (a) enseña un saldo final no explicado (H6) y un aviso de suelo sin validar (H7).
