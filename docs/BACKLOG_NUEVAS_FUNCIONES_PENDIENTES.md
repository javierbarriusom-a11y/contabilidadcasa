# Backlog de funcionalidades nuevas pendientes (N25-N185) · 16/12/2026

> Mapa de todos los backlogs del repositorio: [`../BACKLOG_INDICE.md`](../BACKLOG_INDICE.md)

> **Para qué sirve.** Las propuestas de funcionalidades están repartidas en nueve documentos (`docs/PROPUESTA_*`). Este es **el único índice de lo que NO está construido**, para que
> nada se pierda al archivar o al cambiar de conversación. **No es una decisión nueva ni una orden de construir:** rige la congelación D-N74 (`docs/APP_CERRADA_D-N74.md`, regla E1):
> **nada de esto se construye sin el «sí» del hogar**. Se actualiza al cerrar cada sesión en la que cambie el estado de una (el detalle de cada una sigue en su documento de origen).
> Estado leído de `PROJECT_STATE.md`, `docs/ESTADO_VIVO.md` y `docs/APP_CERRADA_D-N74.md` el 9/12/2026; **no se ha verificado cada una contra el código**.
> Las «N» son propuestas; las «D-N» son decisiones del hogar (no confundir: D-N81 no es la propuesta N81).

Leyenda: ✅ hecha · 🟡 hecha en parte · ⏸ aprobada, a «Después de enseñarla» · ⏳ propuesta sin decidir o esperando un dato del hogar · ✂ pliega o retira algo.

## 1. Lo que ya está hecho (no se repite; para no volver a proponerlo)

N25, N26, N27, N28, N31, N32, N34, N35, N36, N37, N44, N46 (retirada de «Plan deuda óptimo»), N55, N56, N57 (falta la extra como línea propia), N58, N59, N61, N65 fase A
(Agenda, solo con `?agenda=1`), N85, N86, N98-N106 (con `?v3=1`; N105 y N100 sin escribir en el plan), N115 (a), N121, N123, N128, N129, N133. **Parciales:** N38 (el trinquete; **falta el pliegue de Partidas**), N90 (la línea
que dice de qué saldo y extracto parte la previsión; **falta anclarla de verdad al último saldo**), N97 (se mide en el informe de N26; no se construye si Hoy abre en menos de 1,5 s).

## 2. Pendientes, por tema

### 2.1 Previsión y Agenda (el refactor pedido el 9/12; ver `docs/PROPUESTA_PREVISION_PANEL_2026-12-09.md`)

> **Comprobado contra el código el 15/12** (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-15_N161-N170.md` §2): **no existen** N76, N77, N78, N80, N73, N69, N74; **existen en parte** N84 (propongo cerrarla), N52 (propongo descartarla), N90, N68, N93, N96. La tanda N161-N170 absorbe N76+N77 (N162), N96 (N163), N73 (N164), N78 (N165), N90 resto (N166), N69 (N167), N80 (N169, descartar) y N65-B (N170).

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| N65 fases B-E | Acciones de la hoja de una ocurrencia, conciliación, toda la app lee la Agenda, carril de inciertos | ⏸ desde el 23/12 (D-N75 d) | La fase A ya existe tras bandera |
| N66 | Ajustar una ocurrencia (fecha e importe «solo esta vez / en adelante») | ⏸ | **Después de N75 y N77** (D-N79) **→ PV-1** (propuesta 18/12) |
| N67 | Carril de inciertos «con y sin» | ⏸ | Necesita evento de ingreso en los escenarios; base: N78 **→ PV-5** (propuesta 18/12) |
| N68 | Conciliación previsto ↔ real al importar | ⏸ | Umbrales con el hogar sintético **→ PV-3** (propuesta 18/12) |
| N69 | Precisión por ocurrencia («19 de 24 en fecha») | ⏸ | Objetivo ≥ 80 % en fecha a tres meses **→ PV-7** (propuesta 18/12) |
| N70 | Hoy › «Próximos 7 días» | ⏸ ✂ | Solo si sale otra cosa de Hoy (N29) **→ PV-10** (propuesta 18/12) |
| N71 | Avisos del día anterior | ⏸ | Límite: PWA instalada (A1); alternativa `.ics` |
| N72 | «+ Movimiento previsto» puntual | ✅ **hecha el 12/12** (`?v3=1`, en Plan › Previsión) | Partida de un solo mes con vista previa del suelo y segundo toque; sin repetición ni botón en la Agenda |
| N73 | Lo que se repite y el plan no cuenta | ⏸ | Une N51 **→ PV-9** (propuesta 18/12) |
| N74 | Repaso de cinco minutos del día 1 | ⏸ | Engancha con el Cierre |
| N75 | Vista previa «qué pasará con el suelo» antes de «Aplicar» | ✅ **construida el 10/12 solo con `?v3=1`** (D-N90 d); falta verla en uso y en iPhone | Simula en seco, sin tocar `app.js`; mide total de liquidez vs suelo; ver `PROJECT_STATE.md` 10/12 (4) |
| N76 | Libro de ajustes (deshacer también tras recargar) | ⏳ **17/12: ya existe como «Ajustes hechos» (N162, solo «Ajustar»)** | **Propuesta: cerrar. Consulta al propietario** **→ PV-1** (propuesta 18/12) |
| N77 | Alcance visible del ajuste (hasta qué mes) | ✅ Cerrada por decisión del propietario con el alcance actual de N162 | Solo este mes, 3, 6, 12 o hasta fin de año. No amplía el ajuste a 13 meses. |
| N78 | Naturaleza de la partida (fija, estacional, puntual, incierta) | ✅ **hecha 16/12 como N165 (lectura orientativa)** | Falta confirmar y usarla (N67/N79); cambia cifras |
| N79 | Banda de incertidumbre en el gráfico | ⏳ | Grande: decidir tras ver N75 en uso **→ PV-5** (propuesta 18/12) |
| N80 | Tarjetas por titular | ⏳ | Arregla la asignación cruzada |
| N81 | Borrador de previsión («Probar cambios») | ⏳ | Mi voto: recortar a N75 + N76 **→ PV-1** (propuesta 18/12) |
| N82 | Ficha de consulta de una página | ⏳ | Depende de A3 opción 2 |
| N83 | Vista calendario de la Agenda | ❌ descartada | Hogar 18/12: «Sí» (B3) |
| N84 | Ritmo del mes en Hoy | ⏳ | — **→ PV-10** (propuesta 18/12) |
| N93 | La Renta como movimiento previsto | ⏳ | Caso de N72 **→ PV-8** (propuesta 18/12) |
| N96 | Metas con fecha, dentro de la Agenda | ✅ **hecha 15/12 (`?v3=1`+`?agenda=1`), recortada** | Hitos informativos aparte, no salidas de caja (premisa corregida: no están en el motor diario). Sin editar ni filtros. |
| N116 | «El día que vais justos», aprendido del pasado | ⏳ | Necesita un año de datos **→ PV-7** (propuesta 18/12) |
| N48 | Aviso de renovación | ⏳ | Tras medir N19 con datos reales **→ PV-8** (propuesta 18/12) |
| N52 | Calendario de caja a 90 días | ⏳ | Encaja en «¿Llego?» **→ PV-10** (propuesta 18/12) |
| N90 (resto) | Anclar la previsión al último saldo real | ⏳ | Cambia cifras: consultar **→ PV-4** (propuesta 18/12) |

### 2.2 Datos a salvo, confianza y revisión

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| **N107** | Copia de seguridad cifrada con una frase (hoy se descarga en claro) | ⏸ **la primera en construirse al descongelar** (D-N88 a) | Alta |
| **N109** | «Preparar diagnóstico»: los datos de la previsión listos para pedir ayuda | ⏸ (D-N88 a) | Alta |
| **N117** | Respuestas de «¿Te sirve?» ligadas a su capacidad | ⏸ (aprobada el 9/12) | Una respuesta «no» solo informa, no retira |
| N110 | «Revisar mis datos»: coherencia de todo en un toque | ✅ 17/12: es N171 (`?v3=1`) | **Propuesta: cerrar. Consulta al propietario** |
| N89 | «¿De dónde sale esta cifra?» en toda la app | ⏳ | Es la defensa contra las dos medidas de «colchón» |
| N33 | Dos móviles: «lo de aquí» o «lo de allí» | ⏳ | Solo con un segundo móvil |
| N114 | Funciones en prueba con caducidad y voto | 🟡 **cubierta en lo esencial el 12/12 con N137**: las funciones de `?v3=1` tienen ficha con fecha de revisión y «Graduar» / «Dos semanas más»; no hay «Quitarla» ni se retiran las banderas de URL | Quitar una función es decisión del hogar |

### 2.3 Hoy, entrada y experiencia

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| N29 | Hoy con techo de altura | ⏳ | Necesita informe de N26 y entrevista N15 |
| N60 ✂ | «¿Qué quieres saber?» en Hoy | ⏳ | Medir antes con N26 |
| N62 ✂ | Una sola respuesta a «¿cuánto puedo gastar si…?» | ⏳ | Reorganiza: coste de mover |
| N88 | Bandeja única «Lo que necesita atención» | ⏳ | — |
| N94 | Resumen semanal para compartir | ⏳ | Sin cuenta ni servidor |
| N95 | Modo esencial | ⏳ | Choca con C3 (Ajustes 59 → ~25) |
| N113 | Preguntas de quien consulta, pegadas a la cifra | ⏳ | Depende de A3 |
| N39 | Suelo de letra donde se leen cifras | ⏳ | Con N38, tras el informe |
| N38 (resto) | Pliegue de Partidas (una línea por bloque) | ⏳ | Tras el informe; cuesta un toque más |

### 2.4 Deuda, crédito y patrimonio

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| N64 ✂ | «Cancelar un crédito», de principio a fin (absorbe N45, N47, N22) | ⏳ | **Bloqueada por los datos del crédito (D-N69)** |
| N45 / N47 | Decidir el crédito; suelo propio del ejercicio | ⏳ | Absorbidas por N64 |
| N49 ✂ | Una sola respuesta a «¿qué se paga cada mes?» | ⏳ | **Hipótesis a auditar**, no hallazgo |
| N50 | Pago extra («con X € de más, ¿a qué deuda?») | ⏳ | Escalera del próximo euro |
| N53 ✂ | Dossier del banco sin pantalla propia | ⏳ | Si N45 lo absorbe |
| N54 | Cierre trimestral | ⏳ | Tras el 14/1 (N17) |
| N63 | Comparar dos cosas cualesquiera | ⏳ | Única de pura novedad de N55-N64 |
| N111 | «Lo que os ha costado el dinero en 2026» | ⏳ | — |
| N112 | Ficha de un bien (lo que cuesta de verdad el coche) | ⏳ | — |
| N92 | Documentos con fecha | ⏳ | — **→ PV-8** (propuesta 18/12) |
| N87 | Bancos conectados | ⏳ | Alto riesgo (PSD2, E10) |
| N91 | Diario de decisiones (revisión a 3, 6 y 12 meses) | ⏳ | — |

### 2.5 Higiene, medida y cierre de lo abierto

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| N30 | Recibos de varios meses y ficha del comercio | ⏳ | Medir N19 con datos reales |
| N40 ✂ | Medir y retirar el tema clásico | ⏳ | Decisión del 14/1 |
| N41 ✂ | Un solo backlog (`BACKLOG_VIVO.md`) | ⏳ | **Este documento hace de puente** sin tocar `CLAUDE.md`; N41 sigue esperando D-N68 (e) |
| N42 ✂ | CI según lo que cambia | ❌ descartada | Hogar 18/12: «Sí» (B3) |
| N43 ✂ | #702 «aterriza o se cierra» y cuatro módulos sin uso | ⏳ | D-N68 (f) |
| N51 ✂ | Un solo detector de gasto fantasma | ⏳ | Toca `app.js` (techo ARQ-4) **→ PV-9** (propuesta 18/12) |
| N108 | «Pegar del banco» | ⏳ | — |
| N97 | Hoy instantáneo | 🟡 se mide | Solo si el iPhone pasa de 1,5 s |

### 2.9 Tanda del 10/12 (N118-N127, `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-10_N118-N127.md`)

El hogar respondió el 10/12: **sí a N121 y N123** (se construyen ya: no cambian lo que se enseña) y **el resto a «Después de enseñarla»**.

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| ~~N121~~ | Cifras gemelas: la misma cifra, igual en todas las pantallas | ✅ **hecha el 10/12** (techo, prueba de navegador y tabla de diferencias) | **Destapó:** «meses de colchón» = toda la liquidez fuera de Hoy; decisión N118 |
| ~~N123~~ | El iPhone como laboratorio: el informe de N26 mide lo que Chromium no ve | ✅ **hecha el 10/12**; falta abrirlo en el iPhone | Solo agregados, sin datos del hogar |
| ~~N118~~ | Una sola vara para el colchón (liquidez sobre la reserva protegida) | ✅ **hecha el 10/12** (el hogar la reabrió con los números: Hoy 0,7 y Previsión 1,2 a final de mes, antes 1,2 y 3,1) | Cambió cifras visibles; avisar en «Qué ha cambiado» |
| N119 | Letra que sigue el tamaño del sistema (197 `font-size` en px) | ⏸ | P2 |
| N120 | Dianas de 44 px medidas y vigiladas | ⏸ | P2 |
| N122 | Ensayo de la segunda persona (A3) | ⏸ | P1, pero no antes del 12/12 |
| N124 | Pase de VoiceOver guiado | ⏸ | P2; necesita a una persona con iPhone |
| N125 | «Os han subido el recibo» (mejora de N30) | ⏸ | P3 |
| N126 | La reunión del hogar, 20 minutos | ⏸ | P3; solo si N17 muestra que se usan los tres rituales |
| N127 | Renovaciones del año (N9 + N92) | ⏸ | **Mi voto: descartar** |

### 2.10 Tanda del 17/12, adelantada al 10/12 (N128-N137, `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-17_N128-N137.md`)

Pedida por el hogar el 10/12 por la noche («haciéndolas ya»). Ninguna se construye sin su «sí» (regla E1); las nuevas, solo con `?v3=1` (D-N87).

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| N128 | La vista previa del suelo en todos los cambios y también sobre la cuenta corriente (mejora de N75) | ✅ **completa el 12/12** (`?v3=1`): cuenta corriente, «Usar el día N» y «+ Movimiento previsto»; «Apartar» no la necesita | Ver `PROJECT_STATE.md` 12/12 |
| N129 | Prueba de promesa: lo prometido por la vista previa = lo que pasa al aplicar | ✅ **hecha el 10/12** (barrido e2e de 18 cambios; probada rompiendo la simulación a propósito) | Sin UI; ver `PROJECT_STATE.md` 10/12 (7) |
| N130 | Desde la última vez: qué ha movido el punto más bajo | ⏹ **ya existía** | «Por qué cambia» (`previsionV2CambioHtml`, compara con la visita anterior, causas tiempo/datos/supuestos/plan/otros): la propuesta repetía lo hecho (11/12). Solo faltaría decir «punto más bajo» en esa línea |
| N131 | Qué mueve el punto más bajo: las cinco partidas que más pesan | ✅ **hecha el 11/12** (`?v3=1`) | Bajo demanda, 15 partidas con un 10 % menos, orden de peso; con los datos de demo 565 ms en total; **falta medirla en un iPhone** (si >~2 s por partida: limitar o descartar) |
| N132 | El día que más ayuda mover un cargo | ✅ **ya existía (XPR-11) + confirmación con el motor el 11/12** (`?v3=1`) | La propuesta repetía XPR-11 (recibos con día conocido, puerta del 70 %); se añade la simulación de N75 a 12 meses por propuesta |
| N133 | Lo que tarda el motor, medido en el dispositivo (y estado «calculando» de N75) | ✅ **hecha el 10/12** (medidas en el informe de N26 y estado «Calculando…» en N75); falta leerlas en un iPhone | Mide solo la simulación de N75, no el motor entero; ver `PROJECT_STATE.md` 10/12 (7) |
| N134 | «Qué cambia» antes de importar, con el saldo y la cobertura | ✅ **hecha el 11/12** | Paso 1 del importador: saldo que quedará, cobertura/hueco, «N de M ya estaban», ámbar si el extracto tiene >7 días, rojo si es anterior a lo último guardado. Sin simular el motor (`importPreview`, `canonical-balance-pulse.js`); no usa `?v3=1`: es un aviso de solo lectura del asistente |
| N135 | Una sola manera de confirmar un cambio peligroso (retira el último `window.confirm`) | ✅ **hecha el 12/12**: `FinanceUxShell.peligro` en Registrar y en la vista previa del suelo | Sin bandera: arreglo de lo existente |
| N136 | Retomar donde lo dejasteis: el gasto a medias | ✅ **construida el 12/12** (`borrador-gasto.js`) junto al contador de vueltas | Se pidió antes de tener el dato; si el contador sale bajo, se retira |
| N137 | Graduar lo que está tras `?v3=1`: criterio y una sola puerta | ✅ **hecha el 12/12**: criterio, lista, guardián y fichas en Funciones en prueba (revisión el 22/12) | Gobierno; N114 cubierta en lo esencial |


### 2.11 Tanda del 14/12, veinte (N138-N157, `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-14_N138-N157.md`)

Pedida el 14/12 (veinte, con Impeccable); cuenta como la del 24/12 hecha por adelantado. **Ninguna se construye sin el «sí» del hogar (E1); lo nuevo, solo con `?v3=1` (D-N87); no toca la tanda B del distill.** **D-N91 respondida el 14/12** (hoja del hogar, sección 10): **«sí» a N149, N151 y N156 «ya»; N144 «sí» con `?v3=1` y tope de 3 meses; N146 «sí» solo como trozo de la reserva protegida; las auditorías N140, N141 y N143 autorizadas; N153 «medir primero»; ritmo semanal.** Los «sí» no son «construir sin más»: cada una sigue su condición (E1 la levanta el «sí», no la prisa). Verificado en el código: Movimientos no tiene selección múltiple; `tema-v2.css` y `rediseno-v3.css` no tienen `prefers-contrast` ni `forced-colors`.

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| N138 | Movimientos: selección múltiple y barra de acciones | ⏳ | **P1**; no votada en D-N91 (sigue esperando) |
| N139 | Movimientos: vistas guardadas | ⏳ ✂ | P2; no debe sumar titulares |
| N140 | Higiene de reglas, recortada a «aciertos en 90 días» | ✅ **hecha 15/12** (`?v3=1`) | **Premisa corregida otra vez:** la lista de reglas por palabras vive en **Movimientos** (`#movV2Reglas`), no en Ajustes (`#a18RuleList` es el reparto entre titulares). Ya contaba «ahora clasifica N» (todo el histórico); se añade «ha acertado N veces en 90 días» (los 90 días acaban en el último movimiento cargado; con menos de 90 días: «aún no se puede decir») y «N para revisar» en el resumen. No quita nada solo. `tests/n140-reglas-aciertos.spec.cjs` |
| N141 | Perfil de extracto: banco reconocido y aviso de formato | ✅ recortada, hecha 15/12 (`?v3=1`) | Medio hecho (WP-51); **un cambio de formato no avisa (comprobado)**: banda en el paso 1 comparando papeles de columna con el último extracto de la cuenta. «Sí» del hogar el 15/12 |
| N142 | Archivar partidas sin uso sin perder el histórico | ⏳ ✂ | P2; ayuda a N38 |
| N143 | Efectivo: «retiradas de cajero» como sobre estimado | ✅ cifra hecha 15/12 (`calidad.efectivo` en el informe N26); decidir con el informe: < 5 % descartar | Aparcada: el 5 % no se puede medir hoy; pide una cifra nueva en el informe N26 (espera el «sí») |
| N144 | «Mes raro»: marcar un periodo como excepcional | ✅ 14/12 (`?v3=1`) | Reutiliza el «mes excepcional» de PVC16 (no hay segunda lista); excluye de base, estacionalidad y «Usar lo medido»; tope de 3 de los últimos 12. «¿Me fío?» no se toca a propósito |
| N145 | Del gráfico de Previsión a la Agenda (tocar un día) | ✅ 14/12 (`?v3=1` + `?agenda=1`, recortada) · sin `?v3=1` desde el 26/12 (#963, aprobado por el propietario) | El panel del día y «Qué lo mueve» ya existían (FX-10); se añadió solo el puente inverso al ya existente «Ver ese día en el gráfico». Sin etiqueta flotante nueva ni atajos de teclado nuevos |
| N146 | Bolsa de gastos anuales (trozo de la reserva protegida) | ✅ 14/12 (`?v3=1`, recortada) | **No es una tarjeta nueva**: ~80 % ya existía (mapa WP-49, «De verdad libre» XPR-08, huchas). Se añadió una línea «Debería llevarse apartado» al mapa; no cambia cifras ni compara con la cuenta de ahorro |
| N158 | Contratos: entrar en el plan con una liquidación directa, sin cuota ni TAE | ✅ 14/12 (`?v3=1`; petición del hogar) | Solo vista; el motor ya lo admitía. Lo suspendido o con salida no pide TAE ni cuota; «Liquidación directa» abre Plan › Decisiones |
| N147 | Retomar donde estabas tras reiniciarse la PWA | ⏳ | P2; solo si el contador de N136 sale alto |
| N148 | Hojas inferiores: pulgar, arrastre y foco | ⏳ | P2 |
| N149 | Contraste alto y colores forzados (solo CSS) | ✅ 14/12 | Los tokens ya traían `prefers-contrast`; se añadió el tema v2 y `forced-colors`. Falta N150 (estados sin color) |
| N150 | Estados que no dependen del color | ⏳ | P2 |
| N151 | Presupuesto de peso y de arranque con puerta en el CI | ✅ 14/12 | Base: 1,32 MB JS gzip al abrir Hoy; es el dato de N153 |
| N152 | CSS sin uso medido por cobertura (informe) | ⏳ ✂ | P2; alimenta N40 |
| N153 | Carga por demanda de las vistas | ⏳ **«medir primero» (14/12)** | Solo si N97 pasa de 1,5 s |
| N154 | Catálogo de estados vacíos | ⏳ ✂ | P2 |
| N155 | Un solo «Hecho · Deshacer» | ⏳ ✂ | P2; de una vez, no de cinco en cinco |
| N156 | Ficha de adopción del 14/1, generada con los datos de uso | ✅ 14/12 | `tools/ficha-adopcion.mjs`; falta pegarle el informe real del hogar antes del 14/1 |
| N157 | Capturas de referencia a 390 px de las 14 pantallas | ⏳ | P2; red de seguridad de la tanda B |


### 2.12 Distill tanda B (decidida el 14/12)

**Hecha:** opción A en Ajustes (diez grupos plegados) y los seis análisis de Deuda › Contratos en «Análisis de la deuda»; superficie 159 → 125. **Hecha también (N160, 14/12):** Inversión › Cartera, reordenada y plegada (11 → 7 titulares). **Decidido:** «Capacidad de endeudamiento» se queda en sus dos pantallas.

### 2.13 Tanda del 15/12, «cada conversación» (N161-N170, `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-15_N161-N170.md`)

Ninguna se construye sin el «sí» del hogar (E1); lo nuevo, solo con `?v3=1`. Orden propuesto: N161 → N162 → N163 → N168 → N164 → N166 (con números) → N167 → N165 → N170. N159 queda libre (nunca se usó).

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| N161 | Un solo «punto más bajo» (lowRow en el contrato; avisos de Hoy y suelo de la cuenta corriente la usan) | ✅ **hecha 15/12, sin cambio visible** | **Premisa corregida:** `lowPoint` ya existía (FX-02) y Previsión ya lo usaba; se unieron tres reducciones de fin de día. Mínimo dentro del día (Cierre) y plan mensual **se quedan aparte por diseño** y se declaran en `cifras-gemelas.json`. `tests/n161-un-solo-punto-mas-bajo.test.cjs` |
| N162 | Ajustar con alcance y con memoria (N76 + N77) | ✅ **hecha 15/12 (`?v3=1`)**, recortada | Selector de alcance (solo este mes · 3 · 6 · 12 · hasta fin de año) y «Ajustes hechos» (almacén `prevision-ajustes`, en la copia) que se deshace tras recargar sin pisar cambios posteriores. **Solo cubre «Ajustar»**: «Usar lo medido», «Usar el día N» y «+ Movimiento previsto» siguen con «Deshacer hasta recargar». Sin vista previa al deshacer. `tests/n162-ajustes-hechos.spec.cjs` |
| N163 | Mapa de pagos y Esperados leen la Agenda (N65-C recortada, con N96) | ✅ **hecha 15/12 (`?v3=1`), muy recortada** | **Premisa corregida:** Esperados mira lo que YA debió llegar y la Agenda solo mira hacia delante: no se unen. Midiendo con un hogar sembrado, **los importes coinciden y la fecha no**: el seguro figura el día 5 en el mapa (fecha declarada) y el 8 en la previsión de caja (día estimado por convención). Hecho: cada pago del mapa dice qué fecha e importe le da la previsión de caja y avisa si no coinciden (`cotejar`, solo lectura, no cambia cifras). **Abierto (D-N92 e):** ¿la fecha declarada de un seguro debe mandar sobre el día 8? Cambiaría la previsión. N96 (metas en la Agenda) **no** se ha hecho |
| N164 | «Por revisar»: lo que la previsión no sabe (une N73 y la tarjeta «no cuenta X €») | ✅ **hecha 16/12 (`?v3=1`), muy recortada** | **P1**, L; tope de 5 filas, contador de uso |
| N165 | Naturaleza de la partida sugerida (N78) | ✅ **hecha 16/12 (`?v3=1`), muy recortada** | P2, tras N164 |
| N166 | La previsión parte del último saldo real (N90 resto) | ⏳ | **Cambia cifras: consultar con la tabla de diferencias** **→ PV-4** (propuesta 18/12) |
| N167 | Fiabilidad por partida «llegó en fecha 3 de 3» (N69) | ✅ **hecha 16/12 (`?v3=1`), recortada** · sin `?v3=1` desde el 26/12 (#963, aprobado por el propietario) | P2, S |
| N168 | Una frase de veredicto con confianza, igual en Hoy y Previsión | ✅ **hecha 16/12 (`?v3=1`), recortada** | **P1**, S-M; depende de N161 |
| N169 | Tarjetas por titular (N80) | ❌ descartada | Hogar 18/12: «Sí» (B3) |
| N170 | Hoja de una ocurrencia (N65-B recortada) | ✅ 16/12, recortada: «Fijar este día» desde la línea de la Agenda (`?v3=1`), sin hoja ni CSS nuevo · sin `?v3=1` desde el 26/12 (#963, aprobado por el propietario) | |

### 2.14 Tanda del 16/12 (N171-N180, `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-16_N171-N180.md`) — **recorta primero**

**Solo propuesta, pendiente de la decisión explícita del propietario (hasta entonces, todas siguen vigentes). Reasignar a Codex (UX/UI):** N29, N38 (pliegue), N39, N60, N95, N147, N148, N150, N152, N154, N155, N157, N40. **Descartar:** N83, N169, N42, N81, N45/N47. **Plegar:** N53 en N64. Pendientes: 57 → 40, más las nuevas (N172-N180) = 49.

| # | Qué | Estado | Voto / dependencia |
|---|---|---|---|
| N171 | «Revisar mis datos» (N110 recortada) | ✅ **hecha 16/12 (`?v3=1`)** | 6 comprobaciones, solo lee |
| N181 | «Revisar mis datos»: una cuenta que dejó de traer movimientos (comprobación 11) | ✅ 17/12 (`?v3=1`) | Auditoría del backlog contra el código: `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-17_N181.md` |
| N182 | «Revisar mis datos»: incoherencias de los contratos de deuda (comprobación 12) | ✅ 17/12 (`?v3=1`) | Hueco comprobado: `validateContracts` no se mostraba en ninguna pantalla |
| N183 | «Revisar mis datos»: partidas del plan repetidas en el mismo mes (comprobación 13) | ✅ 18/12 (`?v3=1`) | Hueco comprobado: ninguna pantalla detectaba partidas repetidas |
| N184 | Plan de pruebas del hogar (no es una función de la app) | ✅ 18/12 | `docs/PLAN_DE_PRUEBAS_HOGAR_2026-12-18.md`; sin código |
| N185 | «Revisar mis datos»: copiar el resumen (solo recuentos) | ✅ 18/12 (`?v3=1`) | Para contestar al plan de pruebas sin filtrar datos |
| N172 | Duplicados probables entre extractos | ⏳ **ya existe en parte: el libro marca duplicados por identidad. Consulta al propietario** | Mi voto: no crear la heurística difusa; solo enlazar el recuento del libro |
| N173 | Reglas que se contradicen (en «Revisar mis datos») | ✅ **hecha 16/12 (`?v3=1`)**: solo reglas que empatan en concreción; la más concreta manda por diseño | |
| N174 | Transferencia interna sin pareja | ✅ **hecha 16/12 (`?v3=1`)**: séptima comprobación de «Revisar mis datos»; ±2 días como Movimientos; excluye la devolución de un adelanto | |
| N175 | Cuadre de saldo declarado frente a movimientos | ✅ **hecha 16/12 como enlace (`?v3=1`)**: ya existía en Cierre y en el libro; «Revisar mis datos» los muestra sin recalcular | |
| N176 | Cuotas fuera del plan: «Añadir al plan» con vista previa | ✅ 17/12 (`?v3=1`) | Con tu «sí» del 17/12; solo cuotas «fuera del plan», `views/deuda.js` |
| N177 | Copia verificada sin restaurar | ⏳ **ya existe: la copia se valida (esquema + checksum) en reserva antes de aplicarse. Consulta al propietario** | Mi voto: no construir |
| N178 | Qué se sobrescribió al sincronizar (Supabase) | ⏳ **ya existe en gran parte («resolver conflictos» con versión y huella de la nube). Consulta al propietario** | Lo único nuevo: listar qué almacenes difieren |
| N179 | Sensibilidad de la previsión («¿y si los ingresos bajan un 10 %?») | ⏳ **ya existe (`canonical-forecast-sensitivity.js`, PV6, y pruebas de estrés). Consulta al propietario** | Mi voto: no construir |
| N180 | Memoria de la previsión (back-test mensual) | ⏳ **ya existe (WP-12, `canonical-liquidity-backtest.js`); mi premisa era falsa para la liquidez.** Posible ampliación: guardar también las fechas de las partidas grandes | Esperar a sus tres primeros cierres comparables antes de tocar el esquema |

## 3. Otros pendientes que no son una «N» (se conservan, no se pierden)

- **Rama sobrante `claude/colchon-nombres`** (mismo commit que la asignada): la borra el hogar en GitHub (desde aquí no hay permiso). También `claude/barra-r2-safari`.
- ~~**Objetivo de meses (colchón)**~~ **Resuelto el 10/12 (D-N90 c, opción 1; Previsión ya no lo compara con el margen de liquidez).** Antes: Previsión compara el margen de liquidez con el objetivo de Ajustes (`emergencyBufferMonths`, que es de colchón de emergencia). Con las mismas cifras, «por debajo de vuestro objetivo» puede salir en una pantalla y no en la otra. Recomendación mía (rechazada el 9/12 en favor de «dos nombres»): unificar en el ahorro separado. **Abierto**; detalle en `PROJECT_STATE.md` (9/12 (10)).
- **P2 del audit Impeccable sin hacer:** arranque lento (se mide con N97) y tipografía en píxeles (197 `font-size` en px en `tema-v2.css`). **Hecho el 10/12:** botones de 38 px a 44 px en el móvil.
- **De la auditoría:** ~920 colores fijos (refactor grande), peso de carga, reconciliar F2/F3 de verdad (una sola medida de colchón), «Ver cuadro» (`visual-detail`).
- **«Después de enseñarla»:** compartir datos con la cuenta de la segunda persona (A3 opción 2, hoy la RLS no lo permite), el fallo de que abrir Ajustes pide una subida (`ensureOwnership`), P4 (b), «¿Era de ago 26?», unificar «+ Nueva partida», R1 fase C, TRE-22/23, R4 (Decidir, hasta tener los datos del crédito), CAT-10/12/14/15, E10, la regla fija de «Colchón deuda» y «Hucha Coche» del Cuadro de mandos antiguo.
- **Rediseño «De la cifra al veredicto» (R6-R12)**, `docs/PROPUESTA_REDISENO_2026-12-09.md`: D-N89 (2) mayúsculas y (3) cuándo, **sin respuesta**.
- **Desde el 15/12 las diez vuelven a ser «cada conversación»** (reiterado por el usuario; `CLAUDE.md`). Hecha hoy: N161-N170. Lo siguiente en este párrafo es histórico. **Las diez funcionalidades semanales** (D-N88 b): contadas desde el 10/12 (N118-N127 es la de esa fecha); la del **17/12 (N128-N137) se hizo ya el 10/12** a petición del hogar; la del **24/12 se hizo ya el 14/12 con veinte (N138-N157)**; la siguiente, el **31/12** (N159-; **N158** = Contratos con liquidación directa, petición del hogar del 14/12, ✅ `?v3=1`).
- **Nota (14/12):** el candado de N103 («Solo mirar») no cifra los datos del dispositivo: protege de errores, no del robo del móvil. El cifrado en reposo depende de N107; el bloqueo con passkey sigue en «más tarde» (quinta auditoría).
- **Abierto (14/12):** N75 probada con `?v3=1` y marcada «confuso» por el hogar: preguntar qué vio. B2 sin casilla, D-N85, captura de «¿Llego?», B4 (extracto) y N26 sin cerrar: el hito sigue siendo el 22/12.
- **Esperando al hogar:** N15 (entrevista), N17/N18 (14/1 y 14/12), D-N68 (c-g), D-N69, informe de N26 hacia el 18-20/12.

## 4. Cómo se mantiene

1. Al cerrar una sesión, si una «N» cambia de estado, se corrige **aquí** y en su documento de origen.
2. Las diez propuestas semanales nuevas se añaden a la tabla que toque (con su número) el mismo día que se guardan.
3. Una «N» solo sale de este documento si pasa a ✅ (con la entrada de `PROJECT_STATE.md` que lo prueba) o si el hogar la descarta con su «no» (se deja la línea, tachada, con la fecha).

## Refactor de Previsiones (propuesta del 18/12/2026) — identificadores provisionales, sin numerar

`docs/PROPUESTA_REFACTOR_PREVISIONES_2026-12-18.md`: libro único de ocurrencias (ajustar fecha e importe «solo esta vez / en adelante», estado llegó/tarde/no llegará, cola de fechas por confirmar,
anclaje, vencimientos, Hoy que lee el libro). **No se numeran N186+ hasta recibir A1-A4 y B1-B10.** Las filas marcadas «→ PV-n» arriba se pliegan en estas piezas; **ninguna se retira sin la decisión del propietario** (D-PV c).

| Id | Pieza | Pliega | Estado |
|---|---|---|---|
| PV-1 | **Mover una ocurrencia «solo esta vez»**: generalizar el aplazamiento `serie\|mes` (hoy solo «Llegará tarde», solo hacia después) a cualquier día; el importe ya es N162 «Solo este mes» | N66, N77, N76, N81 | Parcial · #860 y #862 permiten mover la fecha dentro del mes y restaurarla. Mantener pendientes el alcance de N77 y la validación del importe individual. |
| PV-2 | Identidad estable de ocurrencia (clave de la partida en el evento) | — (prerrequisito) | ✅ Identidad en #857 y almacén en #860 |
| PV-3 | Estado de la ocurrencia (llegó / tarde / no llegará): una sola verdad | N68, WP-14/27 | Parcial · #861 y #863 conectan motor, Hoy y Por revisar. Pendientes las respuestas adicionales en Agenda y la decisión sobre «Llegará tarde» (solapamiento con «Solo esta vez» analizado el 19/12 en `docs/LLEGARA_TARDE_Y_SOLO_ESTA_VEZ_2026-12-19.md`: prioridad contraria entre estado y previsión, y el caso de fin de mes). Fin de mes decidido por el propietario el 19/12: hasta el día 10 del mes siguiente, solo desde «Llegará tarde». El mismo margen para «Aún no» de los cobros (decidido el 19/12). Pendiente el diseño de Codex. **22/12:** «Registrar» en la línea de la Agenda (importe previsto, otro importe, no llegará este mes) construido dentro del piloto, a falta de la revisión de Codex y la aprobación visual del propietario. |
| PV-4 | Anclar a lo último real | N166, N90 resto | ⏳ **espera el «sí» del hogar** (cambia cifras; tabla del 18/12) |
| PV-5 | Carril de inciertos «con y sin» | N67, N79 | ✅ Hecha en #888 (20/12), voluntaria (solo con `?v3=1`): «Ver sin ingresos probables e inciertos» en «Comparar con» de Previsión, sin escrituras (`docs/rediseno/PV5_SIN_INCIERTOS.md`). Pendiente su uso con datos del hogar antes de salir de la bandera |
| PV-6 | Cola de fechas por confirmar | amplía N164 y N170 | ✅ Hecha en #883 (20/12); a la vista y plegada, sin `?v3=1`, desde el 25/12: cola por impacto en el mínimo con revisión de Codex aplicada (`docs/PV6_COLA_FECHAS.md`). Siguen abiertos los cobros estimados, el acceso desde Hoy, «saltar» persistente y el plegado de N164 |
| PV-7 | Precisión por ocurrencia y en el Cierre | N69, N116 | ✅ Hecha el 23/12 (#931); primer mes medible, enero de 2027 |
| PV-8 | Vencimientos con fecha como ocurrencias | N93, N48, N92 | ◐ Seguros hechos el 23/12 (#932, #933); quedan objetivos y pagos periódicos · Diagnóstico del 22/12 ([detalle](PV8_DIAGNOSTICO_VENCIMIENTOS.md)): seguros, objetivos con fecha y cargos periódicos no entran en la previsión de caja, y la Renta figura sin importe: sin doble descuento en esas fuentes. Deuda y documentos, sin ensayar. Los emparejadores actuales no sirven como identidad. Clasificador puro de solo lectura construido (`canonical-vencimientos.js`), sin pantalla ni almacén. El vínculo y la vista de los seguros se hicieron el 23/12. Trazado de datos hecho: falta una fuente de cuenta (en los seguros la confirma el hogar; todo está en euros, 23/12), y quedan dos defectos por decidir (cargos iguales de dos bancos sin saldo que se unen al importar; cuenta supuesta en el libro). |
| PV-9 | Lo que se repite y el plan no cuenta | N73, N51 | ✅ #935 (24/12) · [Diagnóstico](PV9_DIAGNOSTICO_RECURRENTES.md): la mayor parte ya existía; se completó «¿Me fío de la previsión?» |
| PV-10 | Hoy lee el libro: «Próximos 7 días» | N70, N84, N52 | ⏳ P3; solo si PV-1 sale bien en uso |

**Pendiente aparte, sin número (26/12, de la revisión de #963):** «Fijar el día» de la Agenda pierde el día escrito y se pliega si la pantalla se repinta antes de «Ver qué pasaría»; con el efecto a la vista, pierde el foco. No guarda nada por error. «Mover fecha» sí conserva lo escrito: usar el mismo mecanismo. **Hecho el 27/12, en revisión:** conserva día, foco y acción abierta en la misma línea; con el efecto a la vista, recalcula y no guarda nada que no se haya enseñado; sin cálculo, no deja aplicar.

**Fiabilidad del guardado, sin número (26/12):** G1 a G6 en [`GUARDADO_FIABILIDAD_2026-12-26.md`](GUARDADO_FIABILIDAD_2026-12-26.md), antes que el borrador de la Agenda por orden de Codex. Publicados G1, G3, G4, G5, G6, G2-a y G2-b (#966 a #971, 27/12).

**Pendientes del guardado, sin número (27/12):**
- **G2-c** (#854, 8107856414): dos pestañas que cambian a la vez saldos, deuda, cierres, presupuestos u otros conjuntos que no se pueden partir. Sin sesión vale lo último que se escribió; con sesión, la nube pregunta por todo a la vez.
- **Lote sin movimientos** (#970, 8116216336; `almacenamiento-lleno-diagnostico.spec.cjs`): si solo falla la escritura de los movimientos, la app avisa, pero al recargar no están y el extracto consta como importado.
- **WebKit sin conexión** (#969): «la copia descargada con el aviso puesto se restaura sin red en un perfil limpio» falla también en `main` en ese motor. (La de la Agenda que fallaba en WebKit era de la prueba: corregida el 27/12.)
- **P0 · Dos cuentas en el mismo dispositivo** (#854, 8123003825; [diagnóstico](CUENTAS_AISLADAS_DIAGNOSTICO_2026-12-27.md)): al salir una cuenta y entrar otra, lo que la segunda no tiene en su nube sigue siendo de la primera y se sube a la suya; los almacenes que se fusionan se mezclan siempre, y una cuenta nueva recibe el libro entero. El propietario aprobó el 27/12 apartar por cuenta sin borrar, que una cuenta nueva empiece con el libro de ejemplo y que lo hecho sin cuenta se conserve. Respuestas tardías, en #974. Núcleo sin conectar, en #976; después, la conexión con sus pantallas.
- **QA1 «guarda el escenario, abre la Previsión comparando…» a 390 px** (#971): cayó una vez en 495 recorridos porque el contrato recién añadido no aparecía. No reproducido en 27 repeticiones. **29/12: causa probable, reproducida** (8 de 8): enviar el formulario antes de que cargue `views/deuda.js` pierde el contrato sin avisar. [Arreglado en #994, sin publicar](P0_TRASPASO_2026-12-29.md#7-qa1--explicado-y-reproducido).

[Dirección del roadmap, auditoría y propuestas sin numerar](ROADMAP_CONTROL.md) · [Diez propuestas de Codex del 26/12](ROADMAP_CONTROL.md#diez-propuestas-de-codex-del-2612-sin-numerar)

## Propuestas sin numerar del 20/12/2026

Detalle, análisis crítico y recortes: [`PROPUESTA_NUEVAS_FUNCIONES_2026-12-20_sin_numero.md`](PROPUESTA_NUEVAS_FUNCIONES_2026-12-20_sin_numero.md).
Procedencia: tanda de «cada conversación nueva» del 20/12/2026 (Claude Code), comprobada contra `main` `4bd7d90b`. **Sin número N** hasta resolver
A1–A4 y B1–B10; ninguna se construye sin el «sí» del propietario y la arquitectura, el orden y la UX los decide Codex. Recuento al abrir la tanda:
78 filas N abiertas (76 ⏳/⏸ y 2 🟡), 9 piezas PV abiertas o parciales y 10 sin numerar del roadmap. **Recortes propuestos (decide el propietario):**
plegar N74 y N88 en el Repaso semanal, N153 en N97 y N150 en el vocabulario del estado del dato; cerrar N76 y N114; N80 descartada por referencia a
N169; descartar N127; pedir el «sí/no» de N172, N177, N178 y N179.

| Fecha · título | Sección | Estado | Voto propio |
|---|---|---|---|
| 20/12 · Repaso semanal como recorrido único de control | Hoy › Repaso semanal | ⏳ (mejora de B5) | P1 |
| 20/12 · Control: tareas por cuenta junto a su saldo | Control | ⏳ | P2 (tras la anterior) |
| 20/12 · Control: confirmar una fecha estimada sin salir del panel | Control | ⏳ (otra entrada a PV-6) | P1 |
| 20/12 · Control: lo gastado este mes que aún no tiene partida | Control | ⏳ | P1 |
| 20/12 · Un solo vocabulario del estado del dato, en toda la app | Transversal | ⏳ (pliega N150) | P1 |
| 20/12 · Control: del estado del mes al cierre, con vuelta | Control → Cierre | ⏳ | P2 |
| 20/12 · Recibo devuelto: la obligación sigue viva | Movimientos → Previsión | ⏳ medir primero | P2 |
| 20/12 · Paridad de acciones entre diseños, vigilada por una prueba | Gobierno y pruebas | ⏳ | P2 |
| 20/12 · Control en su propio fichero, sin cambio visible | Arquitectura | ⏳ | P3 (solo si Codex lo pide) |
| 20/12 · Anuncios para lectores de pantalla: el patrón de Control en toda la app | Accesibilidad | ⏳ | P3 |

## Propuestas sin numerar del 22/12/2026

Detalle y análisis: [`PROPUESTA_NUEVAS_FUNCIONES_2026-12-22_sin_numero.md`](PROPUESTA_NUEVAS_FUNCIONES_2026-12-22_sin_numero.md). Procedencia: Claude Code,
contra `main` `899e544f`. Sin número N hasta resolver A1–A4 y B1–B10. Los recortes del 20/12 siguen esperando la decisión del propietario.

| Fecha · título | Sección | Estado | Voto propio |
|---|---|---|---|
| 22/12 · Contrastar el año completo con la hoja | Control › Como en Excel | ⏳ | P1 |
| 22/12 · Por qué difieren los dos resultados | Control | ⏳ | P1 |
| 22/12 · Causa del «Sin arrastre» | Control › Año natural | ⏳ | P2 |
| 22/12 · Errores de lectura con salida | Transversal | ⏳ | P2 |
| 22/12 · Mes siguiente y anterior sin volver al año | Control › Año natural | ⏳ | P2 |
| 22/12 · Resumen del año | Control › Año natural | ⏳ | P2 |
| 22/12 · Copiar el año como tabla | Control › Año natural | ⏳ | P3 |
| 22/12 · Validación proporcionada para documentos | CI | ⏳ (decide el propietario) | P2 |
| 22/12 · Arranque breve de verdad | Gobierno | ⏳ | P2 |
| 22/12 · Prueba de la carrera al abrir desplegables | Pruebas | ⏳ | P3 |

## Propuestas sin numerar del 29/12/2026

Detalle, análisis crítico y recortes: [`PROPUESTA_NUEVAS_FUNCIONES_2026-12-29_sin_numero.md`](PROPUESTA_NUEVAS_FUNCIONES_2026-12-29_sin_numero.md). Procedencia: Claude Code. Sin número N hasta resolver A1–A4 y B1–B10.

| Fecha · título | Sección | Estado | Voto propio |
|---|---|---|---|
| 29/12 · Formularios que nunca pierden lo escrito | Deuda, Escenarios | Hecha en #994, sin publicar | P0 |
| 29/12 · Salir solo de este dispositivo | Ajustes › Nube | 🟡 aprobada; falta «Cerrar en todos los dispositivos» | P0 |
| 29/12 · ¿Está listo este dispositivo? | Ajustes › Uso de la app | ⏳ | P0 |
| 29/12 · Copia obligatoria antes de separar | Entrada | ⏳ | P1 |
| 29/12 · Lo que se queda sin subir, antes de salir | Ajustes › Nube | ⏳ | P1 |
| 29/12 · Cuentas en este dispositivo | Ajustes | ⏳ | P2 |
| 29/12 · Recuperar justificantes antiguos | Registrar › Bandeja | Aprobado el criterio; sin construir | P1 |
| 29/12 · Abrir sin esperar al servidor | Arranque | ⏳ (decide el propietario) | P2 |
| 29/12 · Modo de prueba de mala cobertura | CI | ⏳ · absorbe «Prueba de la carrera al abrir desplegables» | P1 |
| 29/12 · Prueba guiada en el iPhone | Ajustes › Uso de la app | ⏳ | P2 |
