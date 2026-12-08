# Refactor de las previsiones · la «Agenda de movimientos futuros», N65-N74 y el backlog que se conserva (5/12/2026)

> **Encargo (5/12):** «Quiero que hagas un refactor de la parte de previsiones, mejorando y haciéndola realmente útil. Y que aplique a toda la app.
> Empezaría por un dashboard donde poder revisar los movimientos futuros, ver la fecha prevista, ajustarla… y todo lo que se te ocurra.» Y, como en cada
> conversación, diez funciones grandes nuevas y el backlog anterior sin perder nada.
>
> **Evidencia:** el código de `main` (`c1503e9`). **Ninguna cifra del hogar** (el repositorio es público). **Estado:** propuesta; **no se ha construido nada**.
> Se pide **D-N75** (§7).

## 0. Lo primero: este encargo choca con la congelación que el hogar aprobó ayer

El 4/12 el hogar aprobó D-N74: **solo se construye lo que está en la lista, más los arreglos de fallos**, hasta enseñar la app el **22/12** (reserva 10/1).
Un refactor de la previsión **no está en la lista**, y es justo la pantalla que se va a enseñar. No lo construyo sin decisión, por tres razones que no son
de forma:

1. **Riesgo para B («las cifras son de fiar»).** Un refactor de la previsión toca cómo salen fechas e importes. Enseñar una cifra mala «quema la app»
   (la propia lista). Diecisiete días no dan para construir, que el hogar lo use y que se compruebe con extractos reales.
2. **Riesgo para C1 (prueba de los cinco minutos) y D1 (dos semanas sin fallos).** Cambiar «¿Llego?» a dos semanas de enseñarla reinicia la ventana de
   estabilidad y obliga a repetir el ensayo.
3. **El cuello de botella no es el código.** B1 (clasificar: 76 % frente al 90 %), A1, A2 y C1 son tiempo del hogar. Una pantalla nueva no lo acorta;
   le da al hogar algo más que revisar.

**Mi recomendación (D-N75 a, opción 1):** el diseño, hoy (este documento); la construcción, **desde el 23/12** (o el 11/1 si se usa la reserva).
**Alternativa razonable (opción 2):** construir la fase A (§4, solo lectura, no cambia ninguna cifra) **detrás de una bandera** (`?agenda=1`), invisible por
defecto, para que el hogar la pruebe sin tocar lo que se enseña. **Desaconsejada (opción 3):** levantar la congelación.

Hay una parte del encargo que **sí sirve ya a la lista, sin código**: B3 necesita el nombre del cobro del 2 de enero. **Se lee hoy** en Plan › Previsión ›
¿Llego? › «Lo que viene en 90 días» (lista desde 150 €, agrupada por semanas, con nombre e importe), sin recorrer el gráfico.

## 1. Diagnóstico: la previsión sabe mucho del futuro, pero no tiene «movimientos futuros»

La pregunta del hogar («¿qué va a pasar, cuándo, y puedo corregirlo?») hoy se contesta **en siete sitios**, cada uno con su ventana, su umbral y su forma de corregir:

| Dónde | Qué enseña | Ventana | Se puede corregir | Problema |
|---|---|---|---|---|
| Previsión › «Lo que viene en 90 días» (FX-12) | Cobros y pagos desde 150/300/1.000 € | 90 días | **No** («¿sabes el día?» lleva a Partidas) | Es la lista más útil y es de solo lectura |
| Previsión › panel del día | Lo que mueve un día | 1 día | No; «aplazar un pago» **solo simula** | Hay que acertar con el día en el gráfico (B3 se atascó aquí) |
| Hoy › cobros esperados y cargos que no llegaron (WP-14/27) | Lo que debería haber llegado | Mes anterior y actual | Sí: real, anular serie, aplazar unos días | Solo mira hacia atrás |
| Previsión › ¿Me fío? (N55/N56) | Plan frente a extractos por partida | 3 meses + mes actual | Sí: «Usar el día N», «Ajustar 12 meses» | Partida a partida, no por fecha |
| Más herramientas › Mapa anual de pagos (WP-49) | Pagos grandes por mes | 12 meses | No | Plegado; no dice la fecha |
| Previsión › «Cambiar de día unos recibos» (XPR-11) | Sugerencias de día | — | Sí, el día de la serie | Solo sugerencias |
| Plan › Partidas | La hoja del plan | Todos los meses | **Sí, todo** | Es una hoja por partida y mes: ni fechas ni saldo |

**La causa de fondo es de modelo, no de pantalla.** Los «eventos» del gráfico se derivan al vuelo de *partida × mes* (`canonical-timing.js` pone la fecha,
`actualAwareInfo` el importe). No tienen identidad propia. Por eso no se puede decir «este cobro, solo este mes, llega el 3 y no el 1»: no hay un
«este cobro» al que agarrarse.

**Lo que ya existe y abarata el refactor (comprobado en el código):**

- **El importe por ocurrencia ya se guarda:** `seriesOverrides` usa la clave `overrideKeyForRow(row, month)`: partida × mes. Es lo que escriben Partidas y N56.
- **El día por partida ya se guarda:** `charge-days` (WP-08) mueve todos los meses de una partida. N57 aprende el día de los cobros.
- **Una fecha por ocurrencia ya existe, de forma temporal:** el aplazamiento de PR-2 (`expectedDeferralForRow`, clave `serie|mes`) mueve un cobro concreto
  al día en que se vuelve a preguntar. **Es el patrón exacto que falta generalizar.**
- **La confianza de cada fecha ya viaja en el evento:** `confidence` = `observed`, `declared`, `rule` o `estimated`, con su `source` en palabras.

**Lo único que falta de verdad:** (1) una identidad estable por ocurrencia (`serie|AAAA-MM`), (2) un almacén para **la fecha de una ocurrencia** y su
**estado** (incierta, no llegará, ya llegó) y (3) una pantalla que lo enseñe todo junto, con el saldo después de cada movimiento.

## 2. El modelo: la «ocurrencia prevista»

Una capa fina **encima** del motor actual, no un motor nuevo. Para cada evento del tramo diario:

| Campo | De dónde sale | Ejemplo de lo que dice |
|---|---|---|
| `id` | `seriesKeyForRow(row)` + `|` + mes | estable entre repintados y entre dispositivos (va en la copia) |
| `fecha` y `origenFecha` | `canonical-timing.js` (sin tocar) o el ajuste de la ocurrencia | «regla de la casa: día 25», «aprendido de 3 extractos», «día estimado», «movido por vosotros» |
| `importe` y `origenImporte` | `actualAwareInfo` / `seriesOverrides` | «del plan», «ajustado con los extractos», «cambiado solo este mes» |
| `certeza` | de `confidence` + el estado | **Cierto** (día y cuantía conocidos) · **Probable** (día estimado) · **Incierto** (lo marca el hogar) |
| `estado` | almacén nuevo + conciliación | Previsto · Llegado (con su movimiento real) · Retrasado · Fuera del plan · No llegará |
| `saldoDespues` | el tramo diario | el saldo total tras ese movimiento, y si cruza el suelo |

**Un solo almacén nuevo**, `ocurrencias-previstas` (en `BACKUP_LOCAL_STORES` y en la nube, como `charge-days`):
`{ "<serie>|<AAAA-MM>": { fecha?, estado?, nota?, creado } }`. El importe **no** se duplica: sigue en `seriesOverrides`.

**Dos reglas para no tener dos verdades:**
1. **Partidas manda sobre la serie; la Agenda, sobre la ocurrencia.** «Solo esta vez» escribe en la ocurrencia; «desde este mes en adelante» escribe
   en la serie (el mismo mecanismo que N56). Partidas enseña con una marca los meses que tienen un ajuste de ocurrencia.
2. **Prudencia (heredada de D-N70 b):** un cobro **nunca se adelanta** sin una confirmación que lo diga («lo contaréis 6 días antes; si no llega, el punto
   más bajo sería X»). Retrasar un cobro o adelantar un cargo, sin fricción.

**Invariante que lo protege todo (prueba de oro):** con el almacén vacío, el tramo diario sale **idéntico, byte a byte**, al de hoy. El refactor no
puede mover ninguna cifra que el hogar no haya tocado.

## 3. La pantalla: «Agenda de movimientos futuros» (N65)

**Patrón:** lista con detalle en hoja (no tabla: a 390 px una tabla de 6 columnas no se lee). **Sitio:** Plan › Previsión › ¿Llego?, **sustituyendo**
a «Lo que viene en 90 días» (no se suma: la superficie no crece, XGO-01). Enlace «Ver la agenda» desde Hoy y desde el panel del día del gráfico.

### 3.1 Cabecera (lo que se ve sin desplazar)

- **Una frase:** «En los próximos 30 días entran X € y salen Y €. El momento más justo es el *día*, con Z € sobre el suelo.» Con su «¿qué es esto?» (N31).
- **Selector de ventana:** 7 días · 30 días · 90 días · 12 meses (se recuerda en el dispositivo, como el umbral de hoy).
- **Filtros en chips** (combinables, con contador): Todo · Cobros · Pagos · **Por revisar** (día estimado o incierto) · Grandes (desde el umbral actual) · Movidos por vosotros.
- **Buscar** por nombre (en 12 meses hay cientos de líneas).

### 3.2 La lista

Agrupada por **semana** (7 y 30 días) o por **mes** (90 días y 12 meses), con el neto de cada grupo a la derecha. Cada línea:

```
 mar 2 ene   Alquiler del local                       +X €    saldo Y €
             regla de la casa · día 1 → movido al 2      ●cierto
 ───────────────────────────────────────────────────────────────────
 jue 8 ene   Seguro del coche                         −X €    saldo Y €
             día estimado · ¿sabes el día?               ◐probable
```

- **Saldo después** en cada línea: es lo que convierte una lista de movimientos en una previsión. Si una línea deja el saldo **bajo el suelo**, la línea
  lleva un borde y el texto «queda por debajo del suelo» (nunca solo color: WCAG 1.4.1).
- **Certeza con icono + palabra** (●cierto, ◐probable, ○incierto) y el origen de la fecha en gris debajo, en lenguaje del hogar.
- **Lo ya llegado** de la ventana (si mira el mes en curso) sale tachado suave con «llegó el 27, 12 € más», enlazando al movimiento real.
- **El gasto variable no se lista** línea a línea (no tiene día): una fila fija por semana, «gasto del día a día, unos X €», como hoy.
- **Transferencias entre cuentas**, plegadas en una línea por grupo («no cambian el total»).

### 3.3 La hoja de una ocurrencia (al tocar una línea)

Hoja inferior en el móvil, panel lateral en escritorio (patrón «slide-over»: no se pierde el sitio en la lista). Contenido, por este orden:

1. **Qué y cuándo:** nombre, fecha, importe, certeza y **por qué esa fecha** («La regla de la casa pone el alquiler del local el día 1; los tres últimos
   extractos dicen que llega el 2, y la app usa el más tardío»).
2. **Los tres últimos reales** de esa partida (fecha e importe), en una línea cada uno: es la evidencia para decidir.
3. **Acciones**, con verbo y sin «Aceptar»:
   - **Cambiar la fecha** → selector de día · «solo esta vez» / «desde este mes» (este último escribe el día de la partida, WP-08).
   - **Cambiar el importe** → «solo esta vez» / «desde este mes» (N56, con su ventana de 12 meses).
   - **Marcar como incierto** → sale del plan base (B2 hecho de un toque: hoy el hogar tiene que poner la línea a 0 en Partidas, mes a mes) y pasa al carril de inciertos (N67).
   - **Ya ha llegado** → elige el movimiento real (R13, confirmar previsto como real).
   - **Este mes no llega** → importe 0 solo en esta ocurrencia.
   - **Abrir la partida** (Plan › Partidas, en su fila).
4. **Vista previa antes de guardar**, siempre: «El punto más bajo pasa de X € el *día* a Y € el *día*.» Con la regla de prudencia si adelanta un cobro.
5. **Deshacer** en el aviso de 10 s tras guardar, y una lista «Movidos por vosotros» (filtro) para volver atrás cualquier cosa después.

### 3.4 Estados (todos diseñados, no solo el lleno)

- **Sin plan importado:** «La agenda sale del plan. Importad la hoja o cread una partida» + botón.
- **Ventana vacía:** «Nada desde X € en los próximos 7 días. El gasto del día a día, unos Y €.»
- **Filtro sin resultados:** «Ningún movimiento por revisar en 30 días» + «Quitar filtros».
- **Extracto viejo** (> 7 días): banda arriba «Los movimientos llegan hasta el *día*: lo previsto después puede haber llegado ya» + «Importar extracto».
- **Error del motor:** «No se ha podido calcular la agenda. Lo demás de la Previsión sigue bien» (nunca una pantalla en blanco).

### 3.5 Accesibilidad y teclado

Lista semántica (`<ul>` por grupo con `aria-label` de la semana), cada línea un botón; la hoja atrapa y devuelve el foco; ← → en el selector de día;
objetivos táctiles de 44 px; cifras con `font-variant-numeric: tabular-nums`; `prefers-reduced-motion` sin deslizar la hoja. Ocultar cifras (`ocultar-cifras.js`) se respeta.

## 4. Fases (y qué toca cada una)

| Fase | Qué | Cambia cifras | Superficie | Esfuerzo | Encaje con D-N74 |
|---|---|---|---|---|---|
| **A** | Capa de ocurrencias (solo lectura) + Agenda con filtros, saldo después, hoja con «por qué esa fecha» y los tres reales; sustituye «Lo que viene» | **No** | 0 (sustituye) | ~1 sesión + pruebas | Opción 2: tras bandera |
| **B** | Acciones de la hoja: fecha e importe «solo esta vez / en adelante», incierto, no llega, ya llegó; vista previa y deshacer; almacén en la copia y la nube | **Sí, a petición** | 0 | ~1-2 sesiones | Después de enseñarla |
| **C** | Conciliación automática al importar (N68) y precisión medida por ocurrencia (N69) | No | 0 | ~1 sesión | Después |
| **D** | Toda la app lee la Agenda (§5): Hoy, cobros esperados, mapa de pagos, Cierre, calendario | No | **−2 a −3 titulares** | ~2 sesiones | Después |
| **E** | Carril de inciertos «con y sin» en el gráfico (N67) y movimientos puntuales (N72) | Sí, a petición | 0 | ~1 sesión | Después |

**Pruebas que se exigen desde la fase A:** la prueba de oro (§2), una prueba por cada origen de fecha (regla, aprendido, indicado, estimado, real),
la regla de prudencia, el deshacer, 390 px sin desbordar, y las guardias de siempre (XGO-01, capacidades, medidor XGO-02, CAT-17, ARQ-3 con el
motor nuevo `canonical-ocurrencias.js` registrado: el contador pasaría a 150).

## 5. «Que aplique a toda la app»: quién pasa a leer la Agenda

| Pantalla | Hoy | Con la Agenda |
|---|---|---|
| **Hoy** | Cobros esperados (hacia atrás) | Tira «Próximos 7 días» (N70): los tres movimientos que más mueven el saldo y el día más justo; los esperados son las ocurrencias retrasadas |
| **Hoy › cobros esperados** (WP-14/27) | Detector propio | Se queda el detector; sus respuestas escriben el `estado` de la ocurrencia (una sola verdad) |
| **Mapa anual de pagos** (WP-49) | Tarjeta plegada | Es la Agenda en «12 meses · Grandes» → **se retira la tarjeta** (−1 titular) |
| **Panel del día del gráfico** | Lista del día | Igual, con cada línea abriendo la hoja de la ocurrencia |
| **«Aplazar un pago» de ¿Y si…?** | Simula | «Simular» y, desde la hoja, «Aplazarlo de verdad» |
| **Cierre del mes** | Plan frente a real por partida | Añade «lo previsto que llegó, en fecha y cuantía»: la precisión del mes (N69) |
| **Calendario .ics** (A17-2) | Lo exporta otra ruta | «Añadir al calendario» desde la Agenda (lo grande, o lo filtrado) |
| **Deuda** | Cuotas en su calendario | Las cuotas son ocurrencias más (sin acciones de fecha: las pone el contrato) |
| **Plan › Partidas** | Hoja por mes | Marca los meses con ajuste de ocurrencia y enlaza a la Agenda |

## 6. Las diez propuestas (N65-N74)

Todas van a **«Después de enseñarla»** salvo lo que D-N75 decida. Cada una dice qué retira, porque la app no puede seguir creciendo solo hacia arriba (188 titulares).

1. **N65 · Agenda de movimientos futuros** (§3). Retira «Lo que viene en 90 días» y, en la fase D, el mapa anual de pagos.
2. **N66 · Ajustar una ocurrencia** (§3.3): fecha e importe «solo esta vez / en adelante», con vista previa del punto más bajo, prudencia y deshacer.
   Sustituye el viaje a Partidas para corregir un mes.
3. **N67 · Carril de inciertos.** Un cobro de fecha y cuantía inciertas **fuera del plan base por defecto** (lo decidido el 5/12) y, en el gráfico, una
   línea discontinua «si llega» desde la fecha que diga el hogar. **Nunca ponderado** (todo o nada) y sin probabilidad numérica inventada. Es el punto
   aparcado «ver un cobro incierto con y sin»; necesita un evento de ingreso en los escenarios (`canonical-scenario-engine.js`).
4. **N68 · Conciliación previsto ↔ real al importar.** Cada movimiento del extracto busca su ocurrencia (misma partida, ±5 días, ±10 % de importe; los
   umbrales se fijan con el hogar sintético). Marca «llegado» y dice «llegó 3 días tarde y 12 € más». Lo que no casa, a «¿Me fío?». Generaliza WP-14/27
   y R13, y alimenta N57 (el día aprendido) con más señal.
5. **N69 · La precisión, por ocurrencia.** «De los 24 movimientos previstos en noviembre, 19 llegaron en fecha (±2 días) y por su importe (±5 %).» Es la
   fase F6 de `PREVISION_FIABLE` hecha tangible; «¿Me fío?» la enseña arriba y el Cierre la guarda cada mes. Objetivo: ≥ 80 % en fecha a tres meses.
6. **N70 · Hoy, «Próximos 7 días».** Una tira de tres líneas: lo que más mueve el saldo esta semana y el día más justo, con «Ver la agenda». **Condición:**
   entra solo si sale otra cosa de Hoy (N29, techo de altura) y con el informe de N26 delante.
7. **N71 · Avisos del día anterior.** Para cargos grandes con el saldo justo («mañana pasa el seguro y quedaríais a X € del suelo»). Notificación local
   donde el sistema la permita y, siempre, en la bandeja de Hoy. **Límite honesto:** en iPhone, una PWA solo recibe avisos instalada en la pantalla de inicio
   (A1 sigue en ❌) y sin servidor de envío no hay aviso con la app cerrada; la alternativa sin servidor es exportar al calendario con alarma (.ics, ya existe).
8. **N72 · «+ Movimiento previsto» puntual.** Un pago o cobro de una sola vez (ITV, matrícula, un regalo, una devolución) creado **desde la Agenda**, con
   fecha, importe y certeza, sin inventar una partida en el plan. Con «se repite cada N meses» si lo es. Hoy obliga a tocar la hoja del plan.
9. **N73 · Lo que se repite y el plan no cuenta.** Del extracto: «Este cargo aparece los tres últimos meses y no está en el plan» → «Añadir a la agenda»
   (crea la serie con su día y su importe medianos). Hace accionable la lista «aparece y el plan no cuenta» de N55. Une el detector de gasto fantasma (N51).
10. **N74 · El repaso de los cinco minutos del día 1.** Un recorrido guiado de la Agenda del mes que empieza: confirmar el día de los cinco más grandes,
    marcar lo incierto, revisar los «día estimado» y cerrar con «Previsión revisada el *día*». Se engancha al Cierre (que ya lo abre el hogar cada mes)
    y da a la confianza un dato que hoy no tiene: cuándo se revisó la previsión por última vez.

**Recortes que acompañan** (regla E2: también son propuesta): «Lo que viene en 90 días» (N65), el mapa anual de pagos (fase D), «aplazar» como solo
simulación (pasa a acción real con «Simular» al lado) y la doble entrada de cobros esperados (una sola verdad, §5).

## 7. D-N75: lo que se pide

| | Pregunta | Recomendación |
|---|---|---|
| **(a)** | ¿Cuándo se construye? **1** desde el 23/12 · **2** fase A ya, tras bandera `?agenda=1`, sin tocar lo que se enseña · **3** levantar la congelación | **1** (2 es aceptable; 3 no) |
| **(b)** | ¿Vale el modelo de §2: una ocurrencia por partida y mes, «solo esta vez» en la Agenda y «en adelante» en la serie, y nunca adelantar un cobro sin confirmación? | Sí |
| **(c)** | ¿Lo incierto, fuera del plan base **por defecto** y visto como «si llega» (N67), en lugar de ponerlo a 0 a mano en Partidas? | Sí |
| **(d)** | De N65-N74, ¿cuáles sí? | N65, N66, N68, N69 y N72 primero; N67 y N74 después; N70 y N73 con el informe de N26; N71 solo con A1 resuelto |
| **(e)** | (Pendiente de ayer, B3) ¿El cobro de fecha y cuantía inciertas es la subida de **febrero** o la de **principios de enero**? Si es enero, B3 se cierra sin línea propia de la extra; si es febrero, falta el nombre del cobro del 2/1, que se lee en «Lo que viene en 90 días» | — |

**Respuestas del hogar (5-6/12):** (a) **opción 2** (fase A tras `?agenda=1`, hecha en #750; la preparación de la fase B, en #751); (b) **sí**; (c) **sí**; (d) **las diez**, N65-N74; (e) «no lo sé, míralo conmigo» (se mira con la hoja del hogar). Las fases B (acciones), C, D y E, **desde el 23/12**: cambian cifras de la pantalla que se enseña.

## 8. Lo que cuestiono de mi propia propuesta

- **«Refactor» suena a reescribir el motor, y no lo propongo.** El motor diario y `canonical-timing.js` están cubiertos por cientos de pruebas y por
  invariantes (E19). Reescribirlos para tener una pantalla sería el error caro. La capa de ocurrencias los envuelve; la prueba de oro lo garantiza.
- **Una Agenda editable puede volverse una segunda hoja del plan.** Si el hogar corrige mes a mes en la Agenda en lugar de arreglar la serie, el plan
  se degrada en silencio. Por eso «en adelante» va primero en la hoja cuando la misma corrección se repite dos meses seguidos («¿lo cambiáis desde ahora?»).
- **Más precisión no es más prudencia.** La regla del día más tardío (N57) y el suelo existen para que la previsión se equivoque hacia el lado bueno.
  La Agenda no debe empujar a «afinar» un cobro hacia antes.
- **El problema de fiabilidad mayor sigue siendo la clasificación (C4 de `PREVISION_FIABLE`).** Con el 76 % de gasto con partida, ninguna pantalla de
  previsión será fiable: N68 concilia lo que tiene partida. B1 primero.
- **No medí el uso.** Si «Lo que viene en 90 días» no se abre (lo dirá el informe de N26 del 18-20/12), la Agenda no debe ocupar su sitio en ¿Llego?,
  sino entrar por el panel del día.

## 9. Backlog que se conserva (nada se pierde)

**Sin construir y vigentes**, además de N65-N74:
- **De N55-N64** (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-03_N55-N64.md`): **N60** entrar por la pregunta, **N62** una sola respuesta a «¿cuánto puedo gastar si…?»,
  **N63** comparar dos cosas cualesquiera, **N64** cancelar un crédito de principio a fin (bloqueada por D-N69 a); el resto de **N57** (la extra como línea propia, B3)
  y la fase F6 de `PREVISION_FIABLE` (pasa a N69). N55, N56, N58, N59 y N61 están hechas.
- **Su §3 entero:** N45-N54 (N48 aviso de renovación, N49 «¿qué se paga cada mes?», N50 pago extra, N51 detector de gasto fantasma → con N73, **N52 calendario de caja a 90 días → absorbida por N65**,
  N53 dossier del banco, N54 cierre trimestral), y el §3 de `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30_N35-N44.md`: N15, N17, N18, N25, N29, N30, N33; N35-N44 en cola
  (N43/#702, N41, pliegue de Partidas/N38, N39, N40, N42); P4 (b), «¿Era de ago 26?», unificar «+ Nueva partida», R1 fase C, TRE-22/23, R4, CAT-10/12/14/15, E10,
  el crédito, el tercer detector de recibos en Hoy y la rama `claude/barra-r2-safari`. PRV-02, PRV-05 y SUS-01, dentro de N56-N58.
- **«Después de enseñarla» de D-N74:** el crédito y N64, N33, el «con y sin» de un cobro incierto (→ N67), la regla fija de «Colchón deuda» y «Hucha Coche»,
  compartir los datos con la cuenta de la segunda persona (A3 opción 2), el fallo de `ensureOwnership` al abrir Ajustes, N60, N62, N63, N29, N30.

## 10. Lo que enseñó B3 (6/12) y las diez propuestas siguientes (N75-N84) — 7/12/2026

> Solo documentación. **Nada de esto se construye antes de declarar la app cerrada (D-N74, regla E2):** son propuestas de «Después de enseñarla», salvo el fallo E1 de 10.1 si se confirma.
> Sin cifras del hogar: lo que hay de ellas está en la hoja privada del hogar. El §9 sigue vigente; N75-N84 se **suman** a él.

### 10.1 Lo que se vio al corregir B3 (diseño, no datos)

Hipótesis leídas en el código, **pendientes de confirmar** con las capturas del 8/12 (hoja del hogar, bloque «Martes 8/12»; hasta entonces, freno a «Ajustar 12 meses» en otras filas, «Usar lo medido…desde enero», «Usar el día N» y «Apartar»):

1. **La cifra de cabecera de «¿Me fío?» es retrospectiva:** compara el plan de los meses pasados con lo real. Ajustar el futuro **no la mueve**, y eso invita a pulsar más botones para «arreglarla».
2. **«Ajustar» da por hecho que el futuro será como los últimos tres meses** y no dice qué pasa con el suelo. Una sola fila de ingresos puede proponer un ajuste mayor que el total de la cabecera. Si el plan lleva un cambio deliberado, o ese dinero entra con otra partida, el botón lo destruye.
3. **Posible fallo E1 (ventana):** `previsionV2AjusteCambios` escribe `PREVISION_V2_AJUSTE_MESES` = 12 meses desde el mes en curso. Si el plan sigue después, **lo posterior queda como estaba** (el Local volvería a su importe antiguo a partir de diciembre de 2027). Se confirma con la Agenda en «12 meses» › Cobros. **No bloquea el 12/12** si lo que se enseña no pasa de noviembre de 2027.
4. **El orden de los botones importa:** N58 resta la tarjeta prevista **en el momento de aplicar**; si luego se ajustan las filas de tarjeta, el variable no se recalcula.
5. **Variable «previsto frente a real» no compara un mes típico:** lo real es la media recortada de 12 meses (con las compras de tarjeta y lo sin partida); lo previsto es la fila de variable **más** las filas de tarjeta. La frase «La previsión ya usa el gasto variable medido…» dice si 2027 ya lleva lo medido (comparación solo del pasado) o no (agujero vivo).
6. **Dos tarjetas de la misma entidad pueden verse cruzadas** (la liquidación cae en la fila de otra persona: una baja a 0 y la otra sube): neto pequeño, pero la tabla lo enseña como dos errores grandes. Salen además en la comparación del variable: **no se suman las dos cifras**.

### 10.2 Las diez propuestas (N75-N84)

Evitan lo ya decidido en D-N75 (d): N65-N74 siguen su orden desde el 23/12. Las tres primeras son de **seguridad**: habrían evitado el riesgo de arriba.

| # | Propuesta | UX/UI | Por qué |
|---|---|---|---|
| **N75** | **Vista previa «qué pasará con el suelo»** antes de todo «Aplicar» | En «Qué ocurrirá», dos mini-gráficos antes/después (punto más bajo, saldo a 12 meses) y un semáforo con texto («baja el suelo en X»); «Aplicar» pasa a verde/ámbar/rojo y, en rojo, pide un segundo toque | Hoy se aplica a ciegas. Es la prioridad 1: el mismo cálculo que ya hace N59 al importar |
| **N76** | **Libro de ajustes** | Lista cronológica en Plan › Previsión (plegada): qué botón, cuándo, antes/después; «Deshacer» por fila, **también tras recargar** | «Ajustar» solo se deshace hasta recargar; después, mes a mes a mano |
| **N77** | **Alcance visible del ajuste** | En «Qué ocurrirá», selector «hasta: noviembre 2027 / el final del plan» y chips con los meses que **no** se tocan (extras, puntuales) | Cierra el fallo de ventana y hace explícito lo que hoy es implícito |
| **N78** | **Naturaleza de la partida** (fija, estacional, puntual, incierta) | Etiqueta en cada fila de Plan › Partidas y en la Agenda; «Ajustar» solo toca lo fijo y lo estacional | Resuelve de raíz la extra bianual, el cobro incierto y los ajustes que destruyen un cobro anual; base de N67 |
| **N79** | **Banda de incertidumbre en el gráfico** | Línea probable + banda prudente/optimista, con la certeza de cada partida; leyenda de tres chips; sin banda, sin dato (no se inventa) | Una línea única da una falsa precisión; es lo que se enseña a quien solo consulta |
| **N80** | **Tarjetas por titular** | Ajustes › Tarjetas: cada liquidación se asigna a su titular con una regla, y una línea «compras / liquidado» por tarjeta | Arregla la asignación cruzada y deja un solo sitio donde se mira cada tarjeta |
| **N81** | **Borrador de previsión** | Modo «Probar cambios»: banda ámbar fija arriba, los ajustes se acumulan, se comparan con la oficial y solo se aplican con «Aplicar los N cambios» (todo o nada, con «Descartar») | Varios ajustes juntos sin riesgo de dejar la previsión a medias; de N81 se podría dejar solo N75 + N76 |
| **N82** | **Ficha de consulta de una página** | Una pantalla estática «Próximos 90 días»: cuánto entra, cuánto sale, el momento más justo y la certeza; sin botones que escriban; en `?consulta=1` | Es lo que mira la segunda persona (D-N74 c). Depende de que A3 opción 2 (compartir datos) llegue |
| **N83** | **Vista calendario de la Agenda** | Cuadrícula mensual con el saldo por día en mapa de calor; al tocar un día, su lista | Complemento visual de N65. **Mi voto: descartar o dejar la última**: aporta poco sobre la Agenda y el gráfico |
| **N84** | **Ritmo del mes** | En Hoy: «Llevas X sobre/bajo lo previsto en variable» a mitad de mes, con el ritmo por semana frente a lo previsto; sin alarma roja salvo cruzar el suelo | El hogar ve el error del variable cuando ya pasó; aquí se ve mientras pasa |

### 10.3 Orden, límites y lo que cuestiono

- **Orden propuesto cuando toque:** N75 → N76 → N77 (juntas: un solo cambio en «Ajustar») → N78 → N80 → N79 → N81 → N84 → N82 → N83.
- N75 y N76 reutilizan motores que ya existen (N59 y `seriesOverrides`): son las baratas. N79 y N81 son grandes; pido decidir **después de ver N75 en uso**.
- **Cuestiono N81 y N83:** N81 duplica en parte N75 + N76; N83 duplica la Agenda. No las defendería en una conversación de recortes.
- Ninguna toca `app.js` si se hace como N61/N65: en `views/prevision-v2.js`.

### 10.3 bis · D-N79 respondida el 8/12: «sí, N75 y N77 antes de N66» (orden en `docs/TAREAS_N65-N74_DESDE_2026-12-23.md` §4)

### 10.4 D-N78 (se pide el 8/12, tras el diagnóstico, no antes)

Qué se enseña el 12/12: **(a)** tal cual, **(b)** solo Hoy (antes hay que **comprobar** que Hoy no enseña ninguna cifra que salga de la previsión: sin comprobar), **(c)** esperar al 22/12 (regla E3: «no se enseña con cifras dudosas»). **(a)** solo si: el variable queda explicado, la fila de Hacienda se entiende como lo que es, el Local sale a su importe en la Agenda y no se enseña nada posterior a noviembre de 2027 (o el fallo de ventana está arreglado). Provisional: **(c)** salvo que las capturas desmonten el riesgo.

### 10.5 N85 · «Published availability» comprueba qué versión sirve (propuesta y hecha el 7/12)

- **Hueco visto el 7/12 al fusionar #756:** el workflow `Published availability` solo descargaba `/`, `app.js`, `data.js` y `version.json` y comprobaba que existían; no decía **qué commit** servía el sitio. Un `head_sha` correcto del propio workflow quiere decir que corrió sobre `main`, no que el sitio sirva `main`. Se presentó como prueba más de lo que es.
- **Qué hace ahora** (`.github/workflows/availability.yml`, un paso nuevo; lo anterior no cambia): compara el `version` de `version.json` (el `GITHUB_SHA` del despliegue, ver `tools/build-public-site.mjs`) con el commit esperado: el último de `main` en las ejecuciones programadas, o el que se pase en `expected_sha` al lanzarlo a mano. Reintenta 10 veces, cada 30 s, por el retraso de la caché de Pages.
- **Cuándo se pone en rojo:** solo si el despliegue de ese commit (`Verify and deploy Pages`) terminó en `success`, `failure` o `timed_out` y el sitio sigue sirviendo otro. **Aviso, sin rojo:** despliegue en curso (unos 25 minutos tras cada fusión), despliegue no encontrado o cancelado. Así no hay falsos rojos justo tras fusionar.
- **Límites que quedan:** si la API de Actions no devuelve el despliegue, solo avisa; no comprueba el contenido de la app, solo la versión; la ejecución programada cada 6 horas sigue siendo el único aviso si nadie la lanza a mano. Fuera de la app: no cambia ninguna pantalla ni cifra (regla E de D-N74 no aplica).

### 10.6 N86 · la comprobación de versión corre sola tras cada despliegue (propuesta y hecha el 7/12)

- **Hueco que dejó N85:** `Published availability` solo corría cada 6 horas o a mano. Tras una fusión, el sitio podía servir la versión vieja durante horas sin que nada lo dijera.
- **Qué hace ahora:** `pages.yml` tiene un trabajo nuevo, `availability`, que corre **después de `deploy`** (mismas condiciones: no en PR) y llama a `availability.yml` (que gana el disparador `workflow_call`) con `expected_sha` = el commit desplegado y `after_deploy: true`.
- **Por qué `after_deploy`:** llamado desde Pages, el despliegue acaba de terminar bien y el propio run de Pages sigue «en curso»; sin esa marca, el chequeo vería «despliegue en curso» y avisaría siempre en lugar de fallar. Con ella, **que el sitio sirva otra versión tras desplegar es un fallo** (rojo) tras 10 reintentos de 30 s. Las ejecuciones programadas y manuales siguen como en N85 (avisan si el despliegue está en curso). `workflow_dispatch` acepta también `after_deploy`.
- **Alcance:** no deshace nada y no bloquea el despliegue (ya hecho): solo pone en rojo el run de Pages si el sitio no sirve el commit. Dos fusiones seguidas: la segunda cancela el run de la primera (concurrencia de `pages.yml`), así que no hay falso rojo por el desfase.
- **Límites:** solo se comprueba la versión (no el contenido); un rojo aquí exige mirar el sitio a mano; el primer caso real es la propia fusión del PR (los permisos y el enlace entre workflows los valida GitHub al abrir el PR, pero el trabajo corre solo en `main`).

