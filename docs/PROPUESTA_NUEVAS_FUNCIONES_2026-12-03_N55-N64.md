# Propuesta · nuevas funciones N55-N64, análisis por casos de uso y el backlog que se conserva (3/12/2026)

> **Estado:** **D-N70 respondida el 3/12** («a sí, b sí, c sí, d 12 meses, e sí»; (f) sin respuesta). Hechas: N55 (fases 1 y 2), N56, N57 (salvo la extra como línea propia), N58 y, con D-N71 (4/12), **N59** y, con D-N72 (4/12), **N61**. Siguen N60 y N62-N64.
> Antes: propuesta, pendiente de **D-N70**. Sigue a N45-N54 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-01_N45-N54.md`) y a N35-N44, cuyo **§3 sigue vigente**.
> Reglas: diez por sesión. **Al menos tres cierran, pliegan o retiran algo** (D-N62 c): aquí son **cuatro**, marcadas con ✂ (N60, N61, N62 y N64).
> D-N53 (sin superficie nueva hasta el 14/1): ninguna añade un titular neto. La sección de N55 usa el formato de tarjeta con antetítulo, que no cuenta como titular.
> **Esta conversación no trae D-N69 ni las cifras del crédito:** N45/N47 siguen bloqueadas por los mismos datos.

## 0. Análisis crítico: la app está ordenada por motores, no por preguntas

**Lo medido (código y gobierno, no uso real):** **119 capacidades** (118 + la de N55) (`docs/gobierno/capacidades.json`) y **190 titulares** visibles (`superficie.json`).
**Solo Plan › Previsión reúne unas 20 capacidades**: punto más bajo, rango probable, banda de caja, acierto de la caja, puente de por qué cambió, qué ha cambiado,
panel del día, lo que viene, de verdad libre, arreglo del descubierto, días de cargo, mapa de pagos, capas, hasta 2036, pruebas de estrés, plan B,
cobertura, supuestos, gasto variable y ritmo. Cada auditoría añadió un motor y su tarjeta. **Nadie ha vuelto a preguntar qué quiere saber el hogar al abrir la pantalla.**

**Tres juicios, y por qué no basta con plegar:**
1. **Plegar esconde, no ordena.** Desde DEC-40, el «uno entra, uno sale» se cumplía plegando (la décima auditoría lo vio). Una pantalla con 12 desplegables
   cerrados sigue siendo una pantalla con 12 cosas. **El criterio tiene que ser la pregunta, no el espacio.**
2. **La app responde muy bien a preguntas que el hogar no hace todos los días** (el cono de confianza, la CIRBE, el TWR de la cartera). **Responde mal a las de
   todos los días:** ¿llego a fin de mes?, ¿puedo gastar esto?, ¿por qué ha cambiado la cifra? La previsión, que sostiene las tres, **no aprende de los extractos**
   (`docs/PREVISION_FIABLE_2026-12-03.md`).
3. **Cuatro herramientas saben que la previsión se equivoca y ninguna la corrige:** la calidad del dato (WP-10), la confianza (FX-31), el gasto variable (PRV-01)
   y el ajuste del mes siguiente (N2). Es la peor combinación: **el hogar ve el aviso y no tiene el botón.**

### Los seis casos de uso que deberían ordenar la app

| Caso de uso (la pregunta del hogar) | Lo que ya existe y está repartido | Dónde vive hoy |
|---|---|---|
| **A. ¿Llego a fin de mes / al próximo cobro?** | ver-disponible, punto-mas-bajo, lo-que-viene, banda-caja, rango-probable, panel-dia | Hoy y Plan › Previsión (dos sitios) |
| **B. ¿Cuánto me puedo gastar si…?** | me-lo-puedo-permitir, ¿Y si…?, de-verdad-libre, arreglo-descubierto, pruebas-estres | Hoy, Previsión y Escenarios (tres sitios) |
| **C. ¿Cancelo o cambio un crédito?** | prestamo-saldar, pagar-con-caja, ofertas, solvencia-banco, plan-deuda, comparar-formas-deuda, simulador-deuda, proximo-euro, camino-deuda-cero, kit-entidad, «Plan deuda óptimo» (legado) | **Seis pantallas de Deuda y una de Ajustes** |
| **D. ¿Compensa esto frente a aquello?** (una oferta, un recibo, un escenario, este año frente al pasado) | ofertas, escenarios-guardados, anyo-pasado-este-mes, recibos-que-se-repiten, vuestra-inflacion | Cuatro destinos, **ningún comparador común** |
| **E. ¿Por qué ha cambiado la cifra? ¿Me fío?** | puente-prevision, que-ha-cambiado, acierto-caja, cobertura-prevision, ritmo-variable, la insignia de confianza | Previsión, en cinco tarjetas |
| **F. Mantener los datos al día** (importar, clasificar, cerrar) | importar-extracto, clasificar, contestar-esperados, firmar-mes, repaso-semanal, frescura-datos | Registrar, Movimientos y Cierre (bien resuelto; no se toca) |

**La propuesta:** las diez de abajo **reordenan por estos seis casos**. Primero E (la fiabilidad, que pide el hogar), después B y C (las decisiones que más cuestan) y D (lo que falta).
F funciona y no se toca.

## 1. Las diez propuestas

### E · ¿Me fío de la previsión? (lo que pide el hogar, en el orden del plan)

**N55 · «¿Me fío de la previsión?» (construida hoy, fase 1).** Sección en Plan › Previsión con el contraste partida a partida en los últimos 3 meses completos:
cuánto se ha desviado el plan, qué día cuenta cada cobro y cargo del mes que viene frente al día en que llegó, si el error es **optimista o prudente**, qué
cuenta el plan que no aparece y qué aparece sin plan, y **cuánto de lo importado no tiene partida**. **No cambia cifras.** *Fase 2 (✂, con D-N70 c):* absorbe las barras
de calidad del dato (WP-10) y la tarjeta de gasto variable (PRV-01), que dejan de estar sueltas.

**N56 · «Usar lo de los extractos» por partida.** Desde N55, con un toque por partida: el importe típico (mediana de 3 meses) pasa a los meses futuros que elija el hogar
(los próximos 3, 12 o hasta 2036), y el día observado pasa a ser el día de cargo. Vista previa con «qué ocurrirá», y se deshace. **Generaliza N2** (Cierre),
que hoy solo toca un mes y solo al firmar. *Riesgo:* sobreajustar un mes raro; la mediana y la marca «no recurrente» (PVC16) lo contienen.

**N57 · Fechas de ingresos aprendidas y paga extra con su línea.** El día de cada cobro sale de los extractos (el **más tardío** de los últimos 3 meses, por prudencia),
no de las reglas fijas del día 25, del último día natural y del día 15 de diciembre. La extra se separa de la nómina, con su mes y su día. **Cambia una regla que decidió
el hogar (1/10/2026):** espera a D-N70 (b).

**N58 · Recalcular el gasto variable con lo real (PRV-01 → D-N12).** La cifra fija de 1.750 € desde junio pasa a ser lo medido, con estacionalidad, desde enero. Está
medido y preparado desde el 14/11; **solo falta la decisión**.

**N59 · «Qué ha movido este extracto».** Al terminar de importar, una línea: cuánto ha cambiado la previsión y, si no ha cambiado, **por qué** (sin partida, mes ya pasado,
regla fija), con el enlace a N55. Ataca la confusión de raíz: hoy importar parece no servir y nadie lo explica.

### B · ¿Cuánto me puedo gastar si…?

**N62 ✂ · Una sola respuesta a «¿cuánto puedo gastar si…?».** Une «¿Me lo puedo permitir?», «De verdad libre», «¿Y si…?» y el arreglo del descubierto en una pregunta
con condición: «…si quiero no bajar de X €», «…si cobro la extra», «…si cancelo el Bankinter», «…hasta el próximo cobro». Una cifra, su día más justo y la condición
que la limita. **Retira las tres entradas que repiten la misma cuenta con nombres distintos.** Hoy y Previsión enlazan a la misma.

### C · ¿Cancelo o cambio un crédito?

**N64 ✂ · «Cancelar un crédito», de principio a fin** (absorbe N45, N47 y N46). Un recorrido en orden: qué debo (contratos) → con qué lo pago (caja, «Pagar con mi caja»,
o préstamo) → qué oferta compensa (comparador y solvencia) → no bajar del suelo **del ejercicio** → qué le digo al banco (kit de entidad). Usa los motores que existen.
**Retira «Plan deuda óptimo»** de Ajustes (N46, cifras fijas en el código) y deja las seis pantallas de Deuda como pasos de un mismo recorrido, no como seis puertas.
*Bloqueado por los datos del crédito (D-N69 a).*

### D · ¿Compensa esto frente a aquello?

**N63 · Comparar dos cosas cualesquiera.** Un comparador común, con dos columnas y las mismas cuatro cifras (cuánto cuesta al mes, en total, cuándo se acaba y el día más justo
de caja). Sirve para dos ofertas, dos recibos (el de ahora y el de la competencia), dos escenarios guardados, o este mes frente al mismo del año pasado. Reutiliza el motor
de escenarios y el comparador de ofertas. Es la respuesta a «ver si puedo comparar algo», que hoy obliga a saber en qué pantalla vive cada comparación.

### Ordenar por preguntas (los pliegues de verdad)

**N60 ✂ · Entrar por la pregunta: «¿Qué quieres saber?».** En Hoy, cinco preguntas (A-E de arriba) que abren el recorrido correspondiente, en lugar de «Hoy por áreas»
y de la lista de Herramientas. **Hipótesis que se mide antes de construir** con el informe de N26: qué entradas se usan de verdad. Si «Hoy por áreas» se usa, se queda.

**N61 ✂ · Previsión en tres preguntas.** Las ~20 tarjetas de Plan › Previsión se reparten en tres bloques: **¿Llego?** (cifra, gráfico, lo que viene),
**¿Por qué ha cambiado?** (puente, qué ha cambiado, panel del día) y **¿Me fío?** (N55, que absorbe calidad, confianza, acierto y gasto variable). Lo demás
(hasta 2036, mapa de pagos, plan B, pruebas de estrés) pasa a «Más herramientas de previsión». **Menos titulares, no solo más plegados:** se mide con XGO-01 y DEC-40 antes y después.
**Hecho 4/12 (D-N72).** Las «~20 tarjetas» eran en realidad ~6 bloques v2 y 2 tarjetas de siempre (las ~20 son capacidades). Plan B y mapa de pagos, en
«Más herramientas» (se abre solo si salta el plan B y desde sus enlaces); «Comparar con» **se queda** junto al gráfico porque dibuja sobre él, y «Hasta 2036» es un
horizonte del selector, no una tarjeta. Medido con el hogar sintético: 390 px de 4.806 a 3.016 px de alto; 1440 px de 3.081 a 2.356. XGO-01: Plan › Previsión de 3 a 1 titulares y de 8 a 6 plegados (188 titulares en total).

## 2. Orden recomendado

| Orden | Propuesta | Por qué | Depende de |
|---|---|---|---|
| 1 | **N55** (hecha, fase 1) | Es lo que pide el hogar y no cambia cifras | — |
| 2 | **N59** | Explica en una línea por qué importar parece no servir | Nada |
| 3 | **N56** | Lo que más mejora la previsión sin cambiar reglas | D-N70 (d) |
| 4 | **N58** y **N57** | Corrigen la previsión de raíz | D-N12 y D-N70 (b) |
| 5 | **N61** y **N62** | Ordenan por preguntas lo que ya hay | D-N70 (c), y el informe de N26 para medir |
| 6 | **N64** | La decisión del crédito | Cifras del crédito (D-N69 a) |
| 7 | **N63**, **N60** | Lo que falta (comparar) y la entrada por preguntas | Informe de N26 |

## 3. Backlog que se conserva (nada se pierde)

**Sin construir y vigentes**, además de N55-N64:
- **N45-N54** (1/12, visto bueno «el resto, ok» salvo N47 corregida): **N45** y **N47** (absorbidas por N64, siguen bloqueadas por las cifras), **N46** (absorbida por N64,
  espera D-N69 b), **N48** aviso de renovación, **N49** una respuesta a «¿qué se paga cada mes?» (hipótesis a auditar), **N50** pago extra, **N51** un solo detector de
  gasto fantasma, **N52** calendario de caja a 90 días (encaja en N61 «¿Llego?»), **N53** dossier del banco sin pantalla propia, **N54** cierre trimestral (tras el 14/1).
- **§3 de `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30_N35-N44.md`, íntegro**: N15, N17, N18, N22 (absorbida por N45 → N64), N25, N29, N30, N31, N33; N35-N44 en cola
  (N43/#702, N41, pliegue de Partidas/N38, N39, N40 y N42); P4 (b), «¿Era de ago 26?», unificar «+ Nueva partida», R1 fase C, TRE-22/23, R4, CAT-10/12/14/15, E10,
  el crédito, el tercer detector de recibos en Hoy y la rama `claude/barra-r2-safari`.
- **De la novena auditoría, ligado a esta tanda:** PRV-02, PRV-05 y SUS-01 (previsión, esperaban a la revisión del 4/12): **se reconsideran dentro de N56-N58**, no por separado.

## 4. D-N70: lo que se pide

- **(a)** ¿Aprobáis N55-N64 y este orden?
- **(b) Fechas de los cobros (N57):** ¿la previsión pone cada cobro el día **más tardío** de los últimos 3 meses en los extractos, en vez de las reglas fijas (25, último día
  natural, 15 de diciembre)? ¿Y la paga extra como línea propia? *Mi recomendación: sí a las dos; se pierde algo de prudencia, pero se gana que la cifra diga lo que pasa.*
- **(c) N55 fase 2 y N61:** ¿la sección «¿Me fío?» puede absorber las barras de calidad y la tarjeta de gasto variable (se mueven, no se borran)?
- **(d) N56:** ¿la app puede escribir el importe típico en los meses futuros, partida a partida y con vuestro toque? ¿Hasta cuándo por defecto: 3 meses, 12 o hasta 2036?
  *Mi recomendación: 12 meses; más allá, el plan anual (CAT-11).*
- **(e) D-N12, abierta desde el 14/11:** ¿se aplica el recálculo del gasto variable (N58) desde enero?
- **(f)** ¿Qué es el ingreso del **día 1** que mencionáis? La única regla del día 1 es el **alquiler del local**. Si es otra cosa (la «extra»), decidme su nombre en el plan.
  La sección nueva enseña su día y su origen.
- **Siguen abiertas:** D-N69 (a) cifras del crédito, (b) N46, (c) N47; D-N68 (b), (e), (f), (g); el informe de N26.

## 5. Lo que cuestionaría de la propia lista

- **N60, N61 y N62 son reorganizaciones**, y en una app que se usa a diario mover cosas tiene un coste. Por eso N60 se mide antes con el informe de N26, y N61/N62 mueven
  sin borrar en una primera fase.
- **N57 discute una decisión del propio hogar** (la prudencia de las fechas). Lo propongo porque el hogar se queja justo de su efecto. Pero la prudencia tenía sentido:
  si los cobros se adelantan en la previsión, el punto más bajo sale más alto de lo real.
- **N63 es la única propuesta de pura novedad.** Las otras nueve ordenan, corrigen o retiran. Es deliberado: el problema de la app no es que le falten funciones.
