# Propuesta · nuevas funciones N45-N54 y el backlog que se conserva (1/12/2026)

> **Estado:** propuesta; el hogar dio el visto bueno el 1/12 («el resto, ok») con **una corrección**: **el suelo de 5.000 € es solo para el ejercicio del crédito; el suelo de la app se mantiene como hasta ahora**
> (esto cambia N47, que en el borrador lo convertía en regla global). No toca código. Sigue a N35-N44 (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30_N35-N44.md`), cuyo **§3 sigue vigente** (backlog completo).
> Reglas: diez por sesión; **al menos tres cierran, pliegan o retiran algo** (D-N62 c): aquí son **cuatro** (N46, N49, N51, N53). D-N53 (sin superficie nueva hasta el 14/1): **ninguna añade un titular** salvo que se diga.

## 0. Análisis crítico

**Estado.** `main` en `cb85844`. Sin informe de N26 ni respuesta a D-N68: **toda medida de esta sesión es con la demo o con el código, no con el hogar**. Lo digo en cada ficha.

**Lo prioritario fue el crédito, y está a medias por falta de datos.** Llegó una oferta nueva (captura): **18.500 € a 72 m, TIN 8,50 %, TAE 8,84 %, cuota 328,90 €, intereses 5.180,80 €, sin comisión, finalidad «Coche nuevo»**
(comprobada con el sistema francés: cuadra). Es la oferta A con 500 € más. Con ella ya se sabe:

| Plazo | Cuota | Intereses |
|---|---|---|
| 36 m | 584,00 € | 2.524 € |
| 48 m | 455,99 € | 3.388 € |
| 60 m | 379,56 € | 4.273 € |
| **72 m** | **328,90 €** | **5.181 €** |
| 96 m | 266,25 € | 7.060 € |

- La cuota nueva (328,90) **supera** la del Bankinter vivo (218): solo se justifica si el préstamo cancela además otras deudas. Para cancelar **solo** el Bankinter sin subir la cuota, a 72 m el máximo es ~12.300 € (a 48 m, ~8.800 €).
- Cada año más de plazo cuesta ~900 € de intereses con el mismo TIN. Y la finalidad «Coche nuevo» hay que cambiarla a deudas y **confirmar por escrito que el TIN no varía**; falta la comisión por cancelar (ley: 1 % si quedan más de 12 meses, 0,5 % si menos).
- **Falta para el plan optimizado** (solo viven en el navegador del hogar): saldo, meses y TIN del Bankinter; saldo, TIN y cuota de los pendientes; caja hoy, sobrante mensual y extras con fecha. **Suelo del ejercicio: 5.000 €** (no es el suelo de la app).

**Crítica a mi propio borrador:** N47 lo escribí como «suelo de 5.000 € como regla de primera clase». **Era un error**: el hogar usa 5.000 € solo para decidir el crédito. Queda como «suelo propio del ejercicio» (abajo).

## 1. Las diez propuestas

**N45 · Decidir el crédito en un recorrido** (absorbe N22). Ofertas, deudas, suelo del ejercicio y plan en una sola pantalla de Deuda › Préstamo, con el motor que ya existe (`canonical-loan-payoff-plan.js`, `canonical-debt-optimal-plan.js`).
*Comprobado antes:* los motores existen y reproducen las ofertas A y B (PROJECT_STATE 28/11). *Crítica:* no se construye sin los contratos reales; hoy solo habría cifras de demo.

**N46 ✂ · Retirar «Plan deuda óptimo» (`#debt-liquidation-plan`).** Pantalla legada en Ajustes (`index.html:253`), **ya declarada «sustituida» por Deuda · comparador** (`app.js:30026`), 636 líneas en `views/debt-liquidation-plan.js` con **cifras fijas escritas en el código** (2167, 5963, 9963, 3181, 2963: 5 apariciones) que no son del hogar.
*Comprobado antes:* el código y el veredicto, no el uso. *Antes de retirar:* pedirlo al hogar (retira una pantalla), medir si se abre (medidor) y redirigir el enlace a Deuda › Plan. Es un titular menos en Ajustes (59 → 58).

**N47 · Suelo propio del ejercicio.** Un campo «suelo para este ejercicio» (por defecto, **el de la app**) dentro de N45 y de Escenarios; **no cambia el suelo global**. El plan nunca baja de ese suelo en ningún mes y avisa del mes más ajustado.
*Crítica:* si no hay límite visible para dos suelos, confunde; por eso va rotulado «solo para este cálculo» y no se guarda como ajuste.

**N48 · Aviso de renovación.** Qué contrato o recibo cambia de precio antes de que se pague (parte de N30, que sigue esperando medir N19 con datos reales). *Riesgo:* ruido; solo se activa con histórico suficiente.

**N49 ✂ · Una sola respuesta a «¿qué se paga cada mes?».** *Hipótesis a comprobar antes de nada:* varias pantallas cuentan los compromisos mensuales a medias (Plan › Mes, Deuda › Contratos, Hoy). **No lo he verificado**: la ficha se abre con esa auditoría y se retira si no hay duplicación real.

**N50 · Pago extra.** «Con X € de más este mes, ¿a qué deuda va y cuánto ahorra?» (reutiliza la escalera del próximo euro, TRE-D5b). Sin pantalla nueva: un panel de la escalera.

**N51 ✂ · Un solo detector de gasto fantasma.** Unir el de Hoy (`ghostExpenseCandidatesResult`, `app.js:26234`) con las «Ha subido» de N19 (backlog N28). Toca `app.js` (techo ARQ-4): se hace con permiso y tras el informe.

**N52 · Calendario de caja a 90 días** con el suelo marcado cuando se cruza (el de la app; el del ejercicio, solo dentro de N45).

**N53 ✂ · Dossier del banco sin pantalla propia.** «Imprimir para el banco» (N10) pasa a incluir la solicitud del crédito en uso, **y se retira el bloque duplicado** si N45 lo absorbe. Sin superficie nueva.

**N54 · Cierre trimestral:** qué se prometió el trimestre anterior y qué se cumplió. Depende de N17 (14/1).

## 2. Orden recomendado

| Orden | Propuesta | Por qué | Depende de |
|---|---|---|---|
| 1 | **N45 + N47** | Es la decisión urgente del hogar | Cifras del Bankinter, pendientes y caja |
| 2 | **N46** | Retira deuda técnica y cifras falsas | Visto bueno del hogar (retira pantalla) |
| 3 | **N50** | Reutiliza lo hecho | Nada |
| 4 | **N49** | Auditar antes de decidir | Nada |
| 5-10 | N53, N52, N51, N48, N54 | Mejoras o poda sin urgencia | Informe de N26, 14/1 |

## 3. Backlog que se conserva

**Sigue vigente íntegro el §3 de `docs/PROPUESTA_NUEVAS_FUNCIONES_2026-11-30_N35-N44.md`**: N15, N17, N18, N22 (absorbida por N45), N25, N29, N30, N31, N33; N35-N44 en cola (N43/#702, N41, pliegue de Partidas, N39, N40 y N42); P4 (b), «¿Era de ago 26?», unificar «+ Nueva partida», R1 fase C, TRE-22/23, R4, CAT-10/12/14/15, E10, el tercer detector de recibos en Hoy, la rama `claude/barra-r2-safari`. **Nuevo de esta tanda:** N45-N54.

## 4. D-N69: lo que se pide

(a) **Cifras para N45** (cuando las tengas): Bankinter (saldo, meses, TIN), pendientes (saldo, TIN, cuota), caja hoy, sobrante mensual y extras con fecha; confirmar con el banco la finalidad, el TIN y la comisión por cancelar. (b) **N46:** ¿se retira «Plan deuda óptimo» de Ajustes, redirigiendo a Deuda › Plan? (c) **N47:** ¿el suelo del ejercicio por defecto es el de la app y se edita solo dentro del cálculo? (d) Siguen sin respuesta D-N68 (b), (e), (f) y (g).

## 5. Lo que cuestionaría de la propia lista

- **Cuatro de las diez podan** y es deliberado: la app ya tiene 190 titulares y 113 capacidades.
- **N49 y N48 son hipótesis**, no hallazgos: se retiran si la auditoría no encuentra duplicación o ruido.
- **Ninguna cifra de esta propuesta es del hogar**, salvo la oferta de la captura; el plan del crédito sigue bloqueado por los datos.
