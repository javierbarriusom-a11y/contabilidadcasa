# Plan de pruebas del hogar · 18/12/2026 (N184)

> **Para qué sirve.** Desde el 16/12 he construido nueve funciones (N170, N171, N173, N174, N175, N176, N181, N182, N183) **que solo he visto con datos inventados**. Con los datos de la demo todo sale limpio, así que no sé si sirven ni cuántos falsos avisos dan con los vuestros. Sin vuestra prueba, seguir construyendo más es adivinar. Este documento dice **qué probar, cómo, cuánto tarda, qué contestarme y qué desbloquea**.
>
> **Reglas de privacidad (para todo el documento):** no me peguéis nombres de comercios, importes, cuentas ni capturas con cifras. Basta con **recuentos y veredictos** («salió 1 aviso de contratos repetidos: era un falso positivo»). Si hacéis una captura, antes pulsad el botón de **ocultar cifras** de la app (UND-17).

## 0. Antes de empezar (5 minutos, una sola vez)

1. **Una pestaña, un dispositivo.** Probad en el iPhone en **una pestaña de Safari** (como acordasteis en D-N67 b) o en el ordenador. No hace falta probar en los dos.
2. **Copia de seguridad antes de tocar nada que escriba.** Solo la prueba A2 (y A3 si pulsáis «Aplicar») escribe en el plan. En Ajustes, en «Recuperar, exportar y resolver conflictos», exportad una copia. Si no encontráis el botón, decídmelo y no probéis A2.
3. **[Abrir Finanzas Casa con las novedades](https://javierbarriusom-a11y.github.io/contabilidadcasa/?tema=tabler&v3=1&agenda=1#home).** Guardad este enlace completo en favoritos. Abre Hoy con el diseño Tabler, las funciones V3 y Agenda. Usad la misma pestaña para todas las pruebas.
4. **Cómo volver.** Para retomar las pruebas, abrid el favorito. Agenda necesita que la dirección conserve `agenda=1`. Al cerrar la pestaña y entrar por la dirección habitual se recupera el tema del dispositivo.
5. **Marcad lo que veis, no lo que esperáis.** «No entiendo lo que dice» es una respuesta tan válida como «útil».

## A. Pruebas de funciones nuevas

### A1 · «Revisar mis datos» — 10 minutos · **no escribe nada, sin riesgo** · prioridad 1

**Dónde:** Ajustes → grupo **Datos** → tarjeta «Revisar mis datos» → botón de revisar.

**Qué hace:** recorre **13 comprobaciones** (algunas dan varios avisos distintos, hasta 15 títulos posibles) y dice, por gravedad («Cambia cifras», «Ordena», «Solo aviso»), qué no cuadra y a qué pantalla ir. Solo lee.

**Qué tenéis que hacer:** pulsarlo y, **por cada aviso que salga**, decidirme una de cuatro cosas: **Útil** (era real y no lo sabíais) · **Real pero ya lo sabía** · **Falso positivo** (la app se equivoca) · **No lo entiendo**. Si sale «Todo cuadra», decídmelo: también es un dato (puede ser que todo esté bien, o que una comprobación no mire lo que debería).

| # | Aviso (título que veréis) | Qué comprueba | Falso positivo que **ya sospecho** | Qué mirar para contestarme |
|---|---|---|---|---|
| 1 | «Movimientos con una fecha que no es una fecha» | Fechas ilegibles | Casi imposible | ¿Es real? |
| 2 | «Movimientos con fecha posterior a hoy» | Fecha de mañana (año mal leído) | Cargos programados que el banco adelanta | ¿El movimiento existe? |
| 3 | «Movimientos sin importe numérico» | Importe vacío | Casi imposible | ¿Es real? |
| 4 | «El último extracto cargado está atrasado» | Último movimiento de hace > 45 días | Si lleváis semanas sin cargar, es verdad | ¿Teníais claro que no habéis cargado? |
| 5 | «Cuotas de contratos que el plan no paga como el contrato» | Contrato frente a la partida del plan | La partida existe pero con otro nombre | ¿La cuota está de verdad en el plan? |
| 6 | «Partidas de financiación del plan sin contrato» | Partida de deuda sin contrato | Es una deuda que no habéis dado de alta | ¿Falta el contrato o es otra cosa? |
| 7 | (N174) «Traspasos entre vuestras cuentas a los que les falta la otra mitad» | Un traspaso entre cuentas propias al que le falta la pareja (±2 días) | Traspaso que tarda más de 2 días en llegar | ¿Hay otra mitad, y a cuántos días? |
| 8 | (N173) «Reglas por palabras que mandan el mismo movimiento a partidas distintas» | Dos reglas igual de concretas que mandan a partidas distintas | Dos reglas distintas a propósito | ¿Era un error vuestro? |
| 9 | (N175) «Saldo declarado que no cuadra con el último saldo del extracto» | El saldo que declarasteis frente al del extracto (el cálculo de Cierre) | Saldo declarado antiguo | ¿Cuánto hace del saldo declarado? |
| 10 | (N175) «Saltos en la cadena de saldos» | El saldo no encaja entre dos movimientos seguidos | Extracto con movimientos que faltan: es real | ¿Faltaba un movimiento? |
| 11 | (N181) «Una cuenta lleva semanas sin movimientos mientras las demás siguen al día» | Una cuenta que se «apagó» | **Cuenta cerrada o que ya no usáis, pero con mucha actividad antes** | ¿Se os había olvidado cargar esa cuenta, o está cerrada? |
| 12 | (N182) «Contratos repetidos…» / «Contratos activos con deuda pendiente y sin cuota» / «Contratos suspendidos que aún llevan cuota» | Contratos de Deuda incoherentes | **Dos préstamos distintos de la misma entidad sin número de contrato salen como repetidos** | ¿Son el mismo o son dos? |
| 13 | (N183) «Partidas del plan puestas dos veces en el mismo mes» | Mismo bloque, nombre e importe dos veces en el mismo mes | **Dos pagos distintos con el mismo nombre e importe** | ¿Es una repetición o son dos pagos? |

**Atajo desde N185:** bajo el resultado hay un botón **«Copiar el resumen»** que copia solo recuentos (id de cada aviso, gravedad y cuántos), con `veredicto: ?` en cada línea para que lo completéis. Nunca incluye nombres, cuentas ni importes. Además, la hoja interactiva «Pruebas de Finanzas Casa» (artefacto) recoge todas las respuestas de este documento y genera el resumen completo.

**Cómo me lo contestáis (una línea por aviso):** `Nº del aviso · Útil / Ya lo sabía / Falso positivo / No lo entiendo · (opcional) por qué`. Ejemplo: `11 · Falso positivo · la cuenta se cerró en octubre`.

**Qué decido yo con ello:** cada «Falso positivo» → afino o retiro esa comprobación; «Útil» → propongo graduarla (quitar `?v3=1`, hace falta ≥ 3 usos en 14 días); «No lo entiendo» → reescribo el texto. **Si salen 0 avisos reales en las 13, la mejor decisión es dejar de construir comprobaciones nuevas** y lo diré así.

### A2 · «Añadir al plan» una cuota que el plan no paga (N176) — 15 minutos · **escribe en el plan** · prioridad 2

**Solo si tenéis hecha la copia del paso 0.2.**

**Dónde:** Deuda → Contratos → «Ver todo el detalle» (si está plegado) → «¿Están las cuotas en el plan?» (desplegable). Cada cuota marcada **«No está en el plan»** tiene un enlace «Añadir al plan…». Si ninguna lo está, esta prueba no se puede hacer con vuestros datos: decídmelo y pasamos a la siguiente.

**Pasos:**
1. Pulsad «Añadir al plan…» en **una** cuota que sepáis con seguridad que **sí se paga** y que falta en el plan.
2. Leed el bloque «Qué ocurrirá». Comprobad: **el nombre** de la partida, **el importe al mes**, **el bloque** donde se pondría y **de qué mes a qué mes** (debe acabar en la última cuota del contrato o al final de la previsión).
3. Leed «Qué pasará con el suelo» (antes, después, diferencia).
4. **Primero pulsad «Cancelar»** y comprobad en Plan › Partidas que **no ha cambiado nada**.
5. Repetid y ahora «Aplicar». Si sale en rojo (baja del suelo) os pedirá un segundo toque: **es el comportamiento esperado**.
6. Comprobad en Plan › Partidas que la partida está en los meses que decía, y en Deuda › Contratos que la cuota ya pone «En el plan».
7. Pulsad «Deshacer» y comprobad que **desaparece entera**.

**Qué contestarme:** ¿el rango de meses era el correcto? ¿el importe? ¿la vista previa del suelo coincidió con lo que esperabais? ¿Falló algo, se quedó una partida a medias o la pantalla se comportó raro? **Y la pregunta que más me importa: ¿la cuota que añadió era la cuota real, o el contrato estaba desfasado?** (Si el contrato está mal, N176 propaga el error a la previsión; es mi mayor riesgo.)

**Si el botón dice que no hay bloque de financiación:** es esperado si vuestro plan no tiene un bloque con «financi» en el nombre. Decídmelo: tendría que decidir si el arreglo crea ese bloque (hoy no lo hace a propósito).

### A3 · Agenda: «Fijar este día» (N170) — 10 minutos · escribe solo si pulsáis «Aplicar» · prioridad 3

**Dónde:** Plan → Previsión → «Agenda de movimientos futuros» → 90 días → abrid una línea con **día estimado** y serie de reales.

**Pasos:** mirad el día propuesto (la mediana de los últimos reales), pulsad «Fijar este día», leed «Qué pasará con el suelo», y **Cancelar**. Solo «Aplicar» si el día propuesto es el correcto en la vida real.

**Qué contestarme:** ¿el día propuesto era el real? ¿se entiende la vista previa? (N75 la marcasteis «confuso» el 12/12 **sin decirme qué**: **cualquier detalle de qué os confundió es el dato más valioso de toda esta hoja**).

### A4 · Informe de uso (N26) — 5 minutos · **repetirlo entre hoy y el 20/12** · prioridad 1

**Dónde:** Ajustes → «Medidor de utilidad» → «Copiar el informe» → pegarlo en la conversación. Solo contiene recuentos (ni conceptos, ni importes, ni cuentas).

**Por qué:** es la **única medida real** que existe de uso. El del 4/12 fue de un móvil y un día (la app no lo interpreta con menos de 5 vistas). Con dos semanas de uso normal puedo decir qué funciones se usan, qué se puede retirar y qué se puede graduar. **Sin este informe, la revisión del 22/12 no se puede hacer con datos.**

## B. Decisiones que solo podéis tomar vosotros

Una fila, una respuesta corta. Mi voto va por delante para que contestéis «sí» o «no» sin tener que releer.

| # | Pregunta | Mi voto y por qué | Qué desbloquea / urgencia |
|---|---|---|---|
| B1 | **N172, N177, N178, N179, N180:** ¿no se construyen? | **No construir ninguna.** Ya existen casi enteras (libro, validación de copias, resolver conflictos, sensibilidad PV6, backtest WP-12). No quito nada sin vuestra palabra | Limpia el backlog |
| B2 | **Recortes de la auditoría del 17/12:** ¿cerrar N76, N110 y N84? | **Sí, las tres**: ya existen (N162, N171, y «ritmo del mes» en Hoy/Plan) | Backlog 62 → 59 |
| B3 | **N83 (calendario de la Agenda), N42 (CI por cambios), N169 (tarjetas por titular):** ¿descartar? | **Sí**: N83 duplica la Agenda, N42 ahorra poco y arriesga, N169 sin datos que la justifiquen | Backlog |
| B4 | **N166 (D-N92 d): «la previsión parte del último saldo real».** ¿Qué hacemos? | Es la que **más cifras cambia**: hoy el motor parte del saldo de hoy y solo avisa. Mi voto: **hacerla, pero primero ver la tabla de diferencias** (puedo prepararla en cuanto me digáis que sí) | Precisión de toda la previsión |
| B5 | **N75 «confuso» (12/12):** ¿qué visteis? | Sin esto no puedo graduar N75, N128, N170 ni N176 (todas usan «Qué pasará con el suelo») | Graduación 22/12 |
| B6 | **N155 «Hecho · Deshacer» común:** ¿unificar los deshacer? | Es presentación: **lo ve Codex**; decidid si se le pide | Coherencia |
| B7 | **N138 (selección múltiple en Movimientos), P1 sin votar:** ¿sí o no? | **Sí**, es la carencia de uso diario más clara que me queda comprobada (hoy no existe) | Movimientos |
| B8 | **23/12: ¿arranca N161→N162→N163 y las acciones de la Agenda N65-N74** (D-N75 d)? | Sí, **pero solo si A3 sale razonable**: las acciones de la Agenda cambian cifras | La Agenda |
| B9 | **#831 (funciones de serie y aspecto apagado):** ¿lo fusiono cuando Codex confirme el protocolo? | **Sí**, con el rediseño visual **apagado por defecto** (ya está así). Sigue sin fusionarse hasta entonces | Banderas |
| B10 | **Crédito (N22/N45/D-N69):** ¿Bankinter, saldo, meses, TIN, oferta de 18.500 € a 72 m? | Sin estos datos no puedo cerrar N64 | El crédito |

## C. Calendario (lo que corre prisa)

| Fecha | Qué | Quién |
|---|---|---|
| **Hoy 18/12 → 20/12** | A4 (informe de uso) y A1 (revisar mis datos) | Vosotros |
| **21/12** | B2 y B4 de la hoja anterior (extracto y suelo) | Vosotros |
| **22/12** | Revisión de graduación: ¿qué funciones `?v3=1` se gradúan (≥ 3 usos en 14 días)? | Yo preparo la tabla con el informe de A4; vosotros decidís |
| **23/12** | Arranque de la Agenda con acciones (si B8 = sí) | Yo |
| **31/12** | Siguiente tanda semanal de funcionalidades | Yo, **solo tras vuestras respuestas** (no repito el error del 16/12) |
| **14/1** | Revisión de adopción (N17) y decidir qué se retira | Vosotros |

## D. Lo que **yo no puedo comprobar** (decídmelo si lo veis)

1. **Datos reales.** Nunca los veo; la demo siempre sale limpia. Los falsos positivos de A1 solo aparecen con los vuestros.
2. **La URL publicada y Safari en iPhone.** Mis pruebas corren en Chromium con datos inventados.
3. **El uso de la segunda persona del hogar.** Una función que solo entiende una persona no está lista.
4. **Si algo «sirve».** Puedo medir que funciona; solo vosotros decís si ayuda.
5. **El lado de Codex.** Sus PR (#839, #840, #841) las fusiona el propietario; yo no decido nada visual.

## E. Cómo me contestáis (formato mínimo)

Pegad esto en la conversación, rellenando solo lo que hayáis hecho:

```
A1 · avisos que salieron (nº): …   veredicto de cada uno: …
A2 · probado: sí/no · resultado: …
A3 · probado: sí/no · resultado: …
A4 · informe pegado: sí/no
B1…B10 · sí / no / (lo que sea)
Cosas raras que vi: …
```

Con eso, el orden en que trabajo es: (1) arreglo lo que A1-A3 hayan roto, (2) tabla de graduación del 22/12, (3) lo que decidáis en B. **No numero N185 hasta tener vuestras respuestas.**
