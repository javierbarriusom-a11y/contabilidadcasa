# Previsión fiable · diagnóstico y plan (3/12/2026)

> **Encargo del hogar (3/12):** «No se están actualizando correctamente las previsiones: siempre salen los mismos importes aunque vaya subiendo
> ficheros de movimientos (los ingresos son los mismos, los gastos…). Me pone que cobro el día 25 de diciembre, pero hay ingresos planificados
> para el día 1 (extra…). Revisa esto, haz un plan para que las previsiones sean más fidedignas y una pantalla o sección para hacer foco.»
>
> **Evidencia:** el código de `main` (`e643540`) y una prueba con un hogar inventado (`tests/n55-contraste-prevision.test.cjs`). **Ninguna cifra
> del hogar**: sus datos viven en su navegador. Lo que el hogar ve se comprueba con la sección nueva (N55), que lo enseña partida a partida.

## 1. Diagnóstico: el hogar tiene razón, y no es un fallo puntual sino de diseño

La previsión es **«plan primero»**. Los extractos **confirman el pasado**, pero **no reescriben el futuro**. Son cinco causas, por orden de peso:

| # | Causa | Dónde | Efecto que ve el hogar |
|---|---|---|---|
| **C1** | **Los importes de los meses futuros salen de la hoja del plan** (`row.planned[i]`, importada en junio) o de lo editado a mano en Partidas. Un extracto escribe el **real** del mes en el que cae (`actualAwareInfo`), y nada más. | `app.js:5262` (`plannedValueForRowRaw`), `app.js:5316` (`actualAwareInfo`) | «Los ingresos son los mismos, los gastos también»: sube 3 meses de extractos y enero sigue igual. |
| **C2** | **Las fechas de los ingresos son reglas fijas que mandan sobre lo observado.** Local, día 1. La nómina de la persona 2, **día 25** («a propósito más tarde de lo real»). La principal, **último día natural**. En diciembre, lo que lleve «extra», «bonus», «Hacienda» o pase de 2.500 €, **día 15**. El movimiento real solo cuenta si ninguna regla aplica, **y solo en su mismo mes** (`transaction.month === month.key`): un mes futuro nunca tiene movimientos. | `canonical-timing.js:120-142` | «Me pone que cobro el día 25». Lo pondrá siempre, importe lo que importe. |
| **C3** | **La paga extra no es una línea propia**: va sumada a la fila de la nómina (en la demo, 3.000 → 4.800 € en diciembre). Hereda la fecha de la nómina, no la del día en que llega. | `data.js` (forma del plan) | La extra aparece el día de la nómina, o el 15 si la fila se llama «extra». |
| **C4** | **Lo que no tiene partida no existe para la previsión.** Un movimiento sin partida no escribe ningún real. Con la clasificación al ~71 % (medida de noviembre), casi un tercio de lo importado no la mueve. | `actualAwareInfo` (solo lee reales de partida) | Importar «no sirve»: lo que cambió está en lo sin clasificar. |
| **C5** | **El aprendizaje existe, pero no alcanza al futuro.** `applyLearnedBias` exige **12 meses conciliados** (confianza alta) y solo corrige el neto. «Ajustar el mes siguiente» (N2, Cierre) cambia **un mes** y solo al firmar el cierre. PRV-01 mide el gasto variable (1.750 € fijos desde junio, `app.js:383`), **pero no lo aplica**: espera a D-N12. | `canonical-forecast.js:566`, `canonical-ajuste-mes.js`, `canonical-variable-recalibration.js` | Hay cuatro sitios que «saben» que la previsión se equivoca, y ninguno la corrige. |

**Descartado como causa:** la caché de la ejecución diaria (`datesSignature` + huella) se invalida al cambiar fechas e importes. El saldo de partida sí se mueve
si al importar se acepta «usar el saldo del extracto» (WP-26, `registrar-ui.js:142`). En modo «automático», en cambio, el saldo de partida es la
**proyección del propio plan** (`app.js:6240`), no el banco. Es una sexta causa menor: se dirá en la sección, no se cambia sin decisión.

**Dónde no le doy la razón al hogar (o solo a medias):**
- **Que los ingresos «salgan iguales» es en parte correcto.** Una nómina fija debe salir igual. El problema no es el importe de la nómina, es **cuándo** llega y la **extra**.
- **Las reglas del día 25 y del último día natural las decidió el hogar** (1/10/2026), por prudencia: es mejor que la previsión cuente el dinero tarde que pronto.
  Está escrito en `tests/nomina-principal-ultimo-dia-natural.test.cjs`: «persona 2: la app la fecha el 25 **aunque cobra el 22, a propósito**». **El 25 que veis es vuestra propia regla**, no un fallo.
  Cambiarlas por «el día observado» gana precisión y **pierde prudencia**. Mi recomendación es un punto medio: el día **más tardío** de los últimos tres meses
  observados, nunca uno más temprano. **Se decide en D-N70 (b), no lo cambio solo.**
- **Más extractos no arreglan nada si no tienen partida (C4).** La primera palanca es clasificar, no importar más.

## 2. La sección de foco: «¿Me fío de la previsión?» (N55, construida hoy, fase 1)

Va en **Plan › Previsión**, bajo el gasto variable. Se construye con los motores que ya existen. **No cambia ninguna cifra.** Partida a partida enseña:

- **Lo previsto frente a lo de los extractos en los últimos 3 meses completos**: cuánto se ha desviado el plan de media al mes, en euros.
- **Para el mes en curso** (diciembre, el que pregunta el hogar): lo que la previsión cuenta y **en qué día**, con su origen (regla de la casa, día indicado, estimación del día 8, movimiento real).
  Al lado, el día en que de verdad llegó en los extractos.
- **La dirección del error**, en palabras: «**optimista**» (cuenta un cobro antes de que llegue, o un cargo después) o «**prudente**» (al revés).
- **Lo que el plan cuenta y no aparece** en los extractos (o le falta la partida), y **lo que aparece y el plan no cuenta**.
- **Cuánto del gasto no tiene partida** (C4), con la misma cifra que la bandeja de Movimientos y el enlace para clasificarlo.
- En un **cargo que la previsión cuenta más tarde** de lo que se cobra, «Usar el día N» guarda su día de cargo (WP-08, ya aprobado): es la única escritura, y solo con un toque.

Es la respuesta directa a «me pone que cobro el 25». Si en los extractos la nómina llega el 28, lo dice. Si la regla es más prudente que la realidad,
también lo dice, y entonces no es un error.

## 3. El plan, por fases

| Fase | Qué | Cambia cifras | Decisión | Estado |
|---|---|---|---|---|
| **F0** | Diagnóstico (este documento) | No | — | **Hecho** |
| **F1 · N55** | Sección «¿Me fío de la previsión?»: contraste por partida, importe y día, sin partida | No | — | **Hecho hoy** |
| **F2 · N56** | **«Usar lo de los extractos»** por partida: el importe típico (mediana de 3 meses) en los meses futuros (override de serie) y el día observado como día de cargo (gastos). Vista previa, «qué ocurrirá» y deshacer. Generaliza N2, que solo toca un mes. | **Sí, a petición** | D-N70 (d) = 12 meses | **Hecho 3/12** (suma la desviación media, no la mediana plana: conserva la estacionalidad) |
| **F3 · N57** | **Fechas de ingresos aprendidas**: el día más tardío de los últimos 3 meses en vez de la regla fija; paga extra como línea propia con su mes y su día. Toca `canonical-timing.js` y su prueba de orden. | Sí | **D-N70 (b)** = sí | **Hecho 3/12** el día aprendido; **la extra como línea propia, pendiente** (D-N70 f) |
| **F4 · N58** | **Recalcular el gasto variable** con PRV-01 (lo real, con estacionalidad) desde enero | Sí, a petición | **D-N12** = sí (3/12) | **Hecho 3/12**: botón «Usar lo medido desde enero», con deshacer |
| **F5 · N59** | **Al importar, decir qué movió la previsión** y qué no (y por qué: sin partida, mes pasado, regla fija) | No | — | **Hecho 4/12** (D-N71) |
| **F6** | **Medir el acierto**: backtest de caja a fin de mes (WP-12) tras 3 cierres. Objetivos: error de caja a fin de mes **< 5 %**, **≥ 70 %** del gasto con día conocido, **≥ 90 %** de los euros con partida | No | — | El medidor existe; falta historia |

**Orden recomendado:** F1 (hecha), después **C4 (clasificar)**, que es gratis. Luego F2, que es lo que más mueve la cifra y no exige cambiar reglas. F3 y F4 cuando el hogar
decida. **F2 antes que F3:** con F2 el hogar ve partida a partida qué cambiaría antes de aceptar nada. F3 cambia una regla para todos los meses a la vez.

**Riesgos:** (1) **sobreajuste a un mes raro**: se usa la mediana de 3 meses, y un mes marcado «no recurrente» (PVC16) no cuenta. (2) **Estacionalidad**: la extra
y los recibos anuales no están en los últimos 3 meses. El contraste compara **plan contra extracto en los mismos meses** (el error del plan), no el
extracto contra el mes que viene, así que la extra de diciembre no se marca como error. (3) **Prudencia**: el día de un cobro nunca se adelanta sin decisión.
