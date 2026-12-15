# Propuesta · Previsión útil y «una sola verdad» en toda la app, y diez funcionalidades nuevas (N161-N170) · 15/12/2026

> **Estado:** propuesta, **solo documentación**. Nada de esto se construye sin el «sí» del hogar (regla E1); lo nuevo, solo con `?v3=1` (D-N87).
> **Por qué N161 y no N159:** N159 se citó como «la siguiente» pero nunca se usó y N160 ya es la Cartera plegada; se deja libre para no reescribir historia.
> **Tanda de «cada conversación nueva»** (el usuario lo reiteró el 15/12 y quedó en `CLAUDE.md`). Lee antes `docs/PROPUESTA_PREVISION_PANEL_2026-12-09.md` (D-N90) y `docs/DIAGNOSTICO_PREVISION_2026-12-08.md`.

## 0. Lo que se pidió, y mi respuesta con franqueza

Se pidió «un refactor de la parte de previsiones, mejorándola y haciéndola realmente útil, que aplique a toda la app». **Hoy no he construido ese refactor, y es una decisión, no un olvido:**

1. **Ya está diseñado y aprobado** (D-N90: «todas las mejoras», con orden de precedencia). Repetirlo desde cero repetiría el error de N130 y N132, que «nacieron» ya existiendo.
2. **El calendario ya decidido** pone la Agenda fase B-E y N66 **a partir del 23/12** (D-N75 d) y **después de N75 y N77** (D-N79). Adelantarlo es saltarse el orden que el hogar eligió.
3. **N75 salió «confuso»** en la prueba del hogar y aún no sabemos qué vio. Construir encima (ajustes, lote, ocurrencias) antes de entenderlo apila trabajo sobre una pieza dudosa.
4. **La falta de utilidad de la previsión no es de código, es de modelo** (diagnóstico del 8/12): plan sin el gasto con tarjeta, cobros inflados, día 8 «por convención». Reordenar 4.252 líneas de `views/prevision-v2.js` no arregla eso; lo arreglan los datos del plan, «Usar lo medido» y el anclaje al último saldo (N166).
5. **Lo que sí es refactor real y barato** es la **verdad duplicada** (§1). Eso es lo que propongo hacer primero, sin cambio visible.

**Lo que discuto de la petición:** «que aplique a toda la app» es exactamente el riesgo que ya nos mordió con el colchón (tres medidas, tres nombres). Aplicarlo a toda la app *antes* de tener una sola fuente multiplica el problema. Primero la fuente única, luego las pantallas.

## 1. Análisis crítico con datos (leído del código hoy, 15/12)

| Hallazgo | Dato | Consecuencia |
|---|---|---|
| `canonical-ocurrencias.js` (la Agenda, la «verdad» de qué pasa y cuándo) **solo la lee `views/prevision-v2.js`** | 262 líneas de motor; ninguna otra pantalla la usa (Hoy, Cierre, Deuda, Mapa, Esperados, Recordatorios, Carta del mes) | La fase C de N65 («toda la app lee la Agenda») **no existe**: «aplicar a toda la app» hoy es falso |
| **El mapa de pagos y los cobros esperados** calculan fechas e importes **sin pasar por el motor diario** | `canonical-large-payments.js` y `canonical-expected-movements.js` parten de partidas, seguros, metas y calendario fiscal | **Riesgo real de dos verdades** para la misma partida (fecha o importe distintos en Hoy y en el mapa) |
| El **«punto más bajo»** se calcula en ~6 sitios | `canonical-daily-engine.js` (`extremePoint`), `canonical-forecast-alerts.js` (`lowest`), `canonical-cushion.js`, `canonical-stress-scenarios.js`, `app.js` (`lowestReserveRow`, `minLiquidity`) | No hay segundo motor de saldo (bien), pero seis reducciones; cualquier cambio de criterio divergirá. Es el patrón del colchón |
| **El ajuste no se puede deshacer tras recargar** y **tiene una ventana fija de 12 meses** | `previsionV2AjusteHecho` es una variable de módulo (`prevision-v2.js:2267`); `PREVISION_V2_AJUSTE_MESES = 12` (`:2250`) | N76 y N77 **no existen** (el backlog las daba por pendientes: correcto); y la ventana fija es lo que hizo «confuso» a N75 con probabilidad alta: promete «a 12 meses» sin decir hasta qué mes |
| `views/prevision-v2.js` | 4.252 líneas | Es el mayor archivo de vista; tocarlo sin una prueba de contrato es la causa probable de los desvíos de cifras |
| **N84, N52, N68, N93, N96 ya existen en parte** (ver §2) | Hoy›Mes lleva el ritmo del mes; «Lo que viene en 90 días»; cobros esperados; el mapa lleva Renta y metas | Dos de las «pendientes» son **recortes** de lo que hay, no obras nuevas |

**Lo que sobra:** la tarjeta «La previsión no cuenta X €» (`prevision-v2.js:459`) y parte de «Esperados» dicen, cada una, *una* parte de lo que la previsión no sabe. **Lo que no se usa (a medir el 22/12):** la Agenda tras `?agenda=1` no tiene dato de uso en el informe; hasta tenerlo, no se amplía.

## 2. Revisión del backlog de Previsión contra el código (15/12) — corrige `docs/BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md` §2.1

| # | Veredicto con evidencia | Qué falta de verdad |
|---|---|---|
| N76 libro de ajustes | **No existe** (`prevision-v2.js:2267, 1777, 3569`: «Deshacer hasta recargar» por módulo) | Almacén en la copia + lista con «Deshacer» |
| N77 alcance del ajuste | **No existe** (ventana fija de 12 meses) | Selector «solo este mes / hasta X / en adelante» y mes final visible |
| N78 naturaleza de la partida | **No existe como campo** (piezas sueltas: estacionalidad, «puntual» solo al dar de alta) | Atributo por partida y su uso |
| N80 tarjetas por titular | **No existe** (`canonical-card-cycles.js` no tiene titular) | Campo de titular en la tarjeta |
| N84 ritmo del mes en Hoy | **Existe en gran parte** (`views/hoy-v2.js:716`, `canonical-variable-pace.js`) | Revisar el texto de N84: probablemente cubierta → **propongo cerrarla** |
| N52 calendario de caja a 90 días | **Parcial** (lista a 90 días, Agenda 30/60/90, banda de caja) | Solo la rejilla por día. **Mi voto: descartar** (lista agrupada basta; N83 ya se descartó por lo mismo) |
| N73 lo que se repite y el plan no cuenta | **No existe**; cerca: gasto fantasma y recurrentes sin partida | Cruzar series recurrentes con el plan → base de N164 |
| N69 precisión por ocurrencia | **No existe** (hay acierto mensual agregado, WP-12) | Contador por serie → N167 |
| N93 la Renta como movimiento previsto | **Parcial** (mapa de pagos con importe nulo; N100 trata la devolución como extraordinario) | Importe estimado y evento del motor diario |
| N96 metas con fecha en la Agenda | **Parcial** (están en el mapa y en hitos anuales, no en la Agenda) | Emitirlas como ocurrencias → entra en N163 |
| N90 resto | **Parcial, como decía** (`anclaje()` solo avisa) | Que el motor parta del último saldo real → N166 |
| N68 conciliación al importar | **Parcial por otra vía** (`autoConfirm()` de esperados, WP-14/27) | Emparejar por ocurrencia al importar |
| N74 repaso del día 1 | **No existe** (hay Repaso semanal y guía de cierre) | Repaso mensual con previsión |

**Reglas que saco de aquí:** N84 se propone cerrar; N52 descartar; N68/N93/N96 se **recortan** a lo que falta; el resto sigue pendiente con su evidencia.

## 3. El refactor, en cuatro movimientos (en este orden, y por qué ese)

1. **Una sola verdad (N161 + N163), sin cambio visible.** Una función para «punto más bajo» y que Mapa de pagos y Esperados lean las ocurrencias. Va primero porque es lo que hace que «toda la app» sea cierto y lo único que se puede probar con una prueba de gemelas (N121).
2. **Ajustar con alcance y memoria (N162, luego N66).** Cierra lo que dejó «confuso» a N75.
3. **Que la previsión diga lo que no sabe (N164, N167, N168).** Una bandeja y una frase con confianza.
4. **Que parta de la realidad (N166).** Cambia cifras: se consulta con la tabla de diferencias delante.

**Calendario:** hoy documentación → **22/12** medir usos y preguntar qué vio el hogar en N75 → **23/12** N161 y N162 (D-N79: N77 antes de N66) → N163 → N164. Nada se gradúa antes de tener usos (criterio de `docs/gobierno/graduacion.md`).

**Cómo sabremos que sirve:** (a) cero diferencias entre Hoy, Previsión y Mapa para la misma partida (prueba de gemelas); (b) el hogar contesta «¿llego?» sin abrir «¿Me fío?»; (c) tras recargar, todos los ajustes siguen listados; (d) el informe N26 cuenta usos de «Por revisar» a la semana (si salen 0 en 14 días, se retira).

## 4. Las diez, con su voto

Cada una: **sección · problema · diseño (390 px, vacío/error/carga, teclado) · qué retira · dependencias · riesgo · voto.**

### N161 · Un solo «punto más bajo» (motor, sin pantalla)
- **Sección:** transversal (Hoy, Previsión, Análisis, Escenarios, estrés). **Problema:** seis reducciones del mínimo sobre las mismas filas; basta que una cambie de criterio para repetir el caso colchón.
- **Diseño:** una función `puntoMasBajo(filas, ventana, {suelo})` en el motor diario que devuelva día, saldo, margen sobre el suelo y qué lo causa; las demás llaman a ella. Sin UI. Extensión de `docs/gobierno/cifras-gemelas.json` con «punto más bajo» y una prueba de navegador que compare Hoy, Previsión y Escenarios. Estado de carga: ninguno (es síncrona).
- **Retira:** 5 de las 6 reducciones. **Depende de:** N121 (ya hecha). **Riesgo:** pueden aparecer diferencias sutiles (ventana, inclusión del día de hoy): **antes de fusionar, tabla de diferencias** y consulta. **Voto: P1**, tamaño M.

### N162 · Ajustar con alcance y con memoria (N76 + N77 fusionadas)
- **Sección:** Plan › Previsión (Usar lo medido, Ajustar 12 meses, Usar el día N, + Movimiento previsto). **Problema:** el ajuste dice «a 12 meses» sin decir hasta qué mes y su «Deshacer» muere al recargar. Sospecho que eso es parte de lo «confuso» de N75.
- **Diseño:** en la vista previa, una línea «Cambia de **ene a dic 2027**» con selector (solo este mes · hasta un mes · en adelante). Debajo, **«Ajustes hechos»** plegado: lista con fecha, qué cambió, desde-hasta y «Deshacer» (con segundo toque si el suelo baja). Vacío: «Aún no habéis ajustado nada». Se guarda en la copia (un almacén en `BACKUP_LOCAL_STORES`). Teclado: lista con foco y Enter para deshacer.
- **Retira:** las tres variables «deshacer hasta recargar» (`:1777`, `:2267`, `:3569`). **Depende de:** N75 entendida (preguntar qué vio el hogar). **Riesgo:** ajustes antiguos sobre un plan que ha cambiado; por eso cada entrada guarda su «antes». **Voto: P1**, tamaño M; es el N77→N66 que ya decidió D-N79.

### N163 · Mapa de pagos y Esperados leen la Agenda (N65-C recortada, solo lectura) · incluye N96
- **Sección:** Plan › mapa de pagos, Hoy › cobros esperados, Agenda. **Problema:** dos pantallas calculan fecha e importe de la misma partida por su cuenta.
- **Diseño:** `canonical-ocurrencias` pasa a alimentar fechas e importes de esas dos pantallas; las **metas con fecha** entran como ocurrencias (N96). La vista no cambia salvo una frase cuando antes diferían. Prueba de gemelas: misma partida, misma fecha e importe en las tres.
- **Retira:** dos cálculos de fecha propios. **Depende de:** N161. **Riesgo:** medio (toca `canonical-large-payments.js` y `canonical-expected-movements.js`, con muchas pruebas): se hace con la bandera y se mide la diferencia en la demo. **Voto: P1**, tamaño L.

### N164 · «Por revisar»: lo que la previsión no sabe (une N73 y la tarjeta «no cuenta X €»)
- **Sección:** Plan › Previsión (arriba de la Agenda). **Problema:** hoy lo que la previsión ignora está repartido en tres sitios.
- **Diseño:** una bandeja corta, máximo 5 filas ordenadas por impacto en el suelo: **retrasada** («debía llegar el 3 y no llegó»), **día estimado**, **cobro incierto**, **se repite y el plan no lo cuenta** (cruzando recurrentes de movimientos con partidas), **sin fecha**. Cada fila, un verbo («Ya llegó», «Este mes no llega», «Añadir al plan») con vista previa del suelo. Vacío: «La previsión no tiene dudas pendientes». 390 px: filas de dos líneas, botón de 44 px.
- **Retira:** la tarjeta «La previsión no cuenta X €» y el primer pliegue de Esperados. **Depende de:** N163. **Riesgo:** fatiga de avisos; por eso tope de 5 y contador de uso (si 0 usos en 14 días, se retira). **Voto: P1**, tamaño L.

### N165 · Naturaleza de la partida, sugerida (N78)
- **Sección:** Plan › Partidas. **Problema:** sin saber si es fija, de temporada, puntual o incierta, la previsión trata igual un recibo y una devolución de la Renta.
- **Diseño:** una etiqueta por partida que **la app propone** mirando 24 meses (varianza, meses con importe) y el hogar confirma con un toque; solo cambia lo que la previsión hace con las inciertas (cuentan al P50, enseñan banda en N79). Sin 24 meses: «Aún no se puede decir».
- **Retira:** el selector «extra en junio y noviembre» a mano. **Riesgo:** clasificar mal; no se aplica sin confirmar. **Voto: P2**, tamaño M, tras N164.

### N166 · La previsión parte del último saldo real (N90 resto)
- **Sección:** Plan › Previsión y Hoy. **Problema:** `anclaje()` solo avisa; el motor parte del saldo de hoy y puede descontar dos veces un pago ya cobrado.
- **Diseño:** el motor parte del saldo del último extracto y descuenta solo lo posterior; una línea fija «Parte del saldo del 9/12 y del extracto del 8/12». Antes de activarlo, **tabla de diferencias** (punto más bajo y saldo a 12 meses, ahora/después) en la hoja del hogar.
- **Retira:** el aviso condicional de doble descuento. **Riesgo:** **cambia cifras visibles**: consultar. **Voto: P1 en importancia, pero solo con el «sí» tras ver los números.**

### N167 · Fiabilidad por partida: «llegó en fecha 3 de 3» (N69 hecho visible)
- **Sección:** Agenda y Por revisar. **Problema:** la certeza de una fecha se enseña, la que acierta o falla en la práctica no.
- **Diseño:** tres puntos junto al nombre; al tocar, los tres últimos reales. Sin historia: «Aún no hay con qué comparar». Alimenta el orden de N164.
- **Retira:** nada (suma poco ruido: un glifo y una palabra). **Riesgo:** falsa precisión con 3 datos; se dice «3 de 3», no un porcentaje. **Voto: P2**, tamaño S.

### N168 · Una frase de veredicto con confianza, igual en Hoy y en Previsión
- **Sección:** Hoy, Plan › Previsión. **Problema:** Hoy y Previsión dicen cosas parecidas de forma distinta (D-N89 (1) ya aceptó «veredicto con condición»).
- **Diseño:** una sola frase («En 30 días entran X y salen Y; el momento más justo es el 18, con Z sobre el suelo») y al lado la confianza de «¿Me fío?» (alta/media/baja); si es baja empieza por «Aún no lo sabemos con seguridad:». Misma función en ambas pantallas.
- **Retira:** las dos frases propias de Hoy sobre el próximo mes. **Depende de:** N161. **Riesgo:** una frase se lee como un hecho: la confianza lo compensa. **Voto: P1**, tamaño S-M.

### N169 · Tarjetas por titular (N80)
- **Sección:** Plan › Partidas y Deuda. **Problema:** asignación cruzada entre tarjetas de dos titulares (H6).
- **Diseño:** campo de titular en `canonical-card-cycles.js`; la liquidación se asigna a su titular. **Riesgo:** modelo de datos y migración. **Voto: descartar por ahora**: sin evidencia de cuánto distorsiona hoy; medir primero con una cifra en el informe N26 (como N143).

### N170 · Hoja de una ocurrencia (N65-B recortada)
- **Sección:** Agenda. **Problema:** tocar una línea no responde «por qué ese día, cuánto fue las últimas veces, qué puedo hacer».
- **Diseño:** hoja inferior: qué y cuándo, por qué esa fecha (`porQueFecha`), tres últimos reales, y **dos acciones** (la vista previa de N162 ya existe). Foco atrapado y Escape (N148 pendiente).
- **Retira:** el panel del día duplicado en el gráfico (se reutiliza). **Depende de:** N162. **Riesgo:** convertirse en otro formulario; máximo dos acciones. **Voto: P2.**

## 5. Resumen para decidir

- **Pendientes antes de hoy:** 79 filas del backlog sin ✅ ni ✔ (contadas con `grep`; alguna es «ya existía» y cuenta). **Esta tanda añade 10** y **propone cerrar o recortar 5** (N84 cerrar, N52 descartar, N68/N93/N96 recortar) → neto +5 si todo se acepta.
- **Mi orden:** N161 → N162 → N163 → N168 → N164 → (N166 con números) → N167 → N165 → N170; **N169 descartar**.
- **Preguntas al hogar (D-N92):** (a) ¿qué vio «confuso» en N75?; (b) ¿sí al orden N161→N162→N163 a partir del 23/12?; (c) ¿cerrar N84 y descartar N52?; (d) ¿ver la tabla de diferencias de N166 antes de decidir? (e) ¿la fecha de renovación declarada de un seguro debe mandar sobre el día 8 de la previsión? (N163)

## 6. Lo construido el mismo día (N161 y N162, con «sí» del usuario) y lo que corrigieron de esta propuesta

- **N161 — premisa corregida:** el contrato de la previsión ya tenía `lowPoint` (FX-02) y Previsión lo usaba en 8 sitios; lo que sobraba eran **dos** reducciones de fin de día (avisos de Hoy, suelo de la cuenta corriente), no cinco. El «mínimo dentro del día» (`extremePoint`, Cierre) y el mínimo mensual del plan (`minLiquidity`) **miden otra cosa**: ahora constan como diferencias declaradas en `docs/gobierno/cifras-gemelas.json`. Sin cambio visible.
- **N162 — premisa corregida:** el «Qué ocurrirá» **ya decía** «de ene 2027 a dic 2027: 12 meses»; lo que faltaba era poder elegirlo y que el deshacer sobreviviera a recargar. Hecho solo para «Ajustar». **Fuera de esta entrega** (a decir): «Usar lo medido», «Usar el día N» y «+ Movimiento previsto» siguen sin libro; deshacer no enseña vista previa del suelo (podría empeorarlo); la lista vacía no se muestra (en vez del texto «Aún no habéis ajustado nada» propuesto) para no sumar ruido.
- **N163 — premisa corregida (con «sí» del usuario):** «Esperados» no puede leer la Agenda: mira lo que ya debió llegar (`daysLate`, hacia atrás) y la Agenda solo mira hacia delante; su fecha viene de otro cálculo. Con un hogar sembrado (seguro, IBI, colegio) **los importes del mapa y de la previsión de caja coinciden; la fecha no**: el seguro sale el día 5 en el mapa (la renovación declarada) y el 8 en la previsión (`estimación alisada`, el día 8 por convención). Es el caso H7 del diagnóstico en pequeño. Se hizo lo que no cambia cifras: `cotejar` (solo lectura) y una línea por pago en el mapa tras `?v3=1`. **No se hizo:** hacer que la fecha declarada mande en la previsión (cambia el punto más bajo: decisión del hogar, **D-N92 e**) ni las metas como ocurrencias (N96).
