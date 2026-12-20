# F2 · Hoy: disponible hasta cobrar, mínimo y cierre distinguidos, fecha y fuente

- **Estado:** primera entrega de F2 (D5a), pendiente de revisión de Codex. Rama `claude/f2-hoy-disponible`.
- **Fecha:** 20/12/2026.
- **Mandato del propietario (20/12):** «F2 Hoy, disponibilidad hasta cobrar, mínimo y cierre distinguidos, fecha y fuente.»
- **Encargo de Codex (20/12):** en Hoy, «Disponible hasta cobrar» con fecha del mínimo, fuente y base. Separar el cierre mensual y el margen intradía. Validar recarga, cifras ocultas y teclado. Capturas a 390 y 1440 px.
- **Alcance:** **solo presentación.** No cambia ningún motor, ningún cálculo ni la base de saldo. Las cifras son las de siempre: `marginUntilIncome` (titular de Tabler), `canonical-home-margin.build` (fin de mes y cálculo anterior) y la curva de `hoyV2Trajectory`. Lo nuevo las **rotula** según [F1](F1_CONCILIACION_A-E.md) (casos A y B).
- **Datos:** demo pública (ficticia) y casos sintéticos. No aparece nada del hogar.

## Qué ve el usuario en Hoy

Debajo de la frase de la cifra protagonista hay ahora una ficha «de dónde sale» y dos accesos al desglose. Ejemplo con la demo y el reloj en el 16/12/2026, Tabler:

> **Disponible hasta cobrar** · **7.555 €**
> Mínimo previsto el 7 de enero. Sin bajar del suelo de 1.500 €. Cobráis en 23 días, el 8 de enero.
>
> **Período** De hoy hasta justo antes del cobro del 8 de enero (fecha del calendario del plan).
> **Fuente** Saldo estimado del 16 de diciembre (aún sin saldo real declarado). El mínimo sale del calendario de cobros y pagos del plan.
> **Base** Las dos cuentas bancarias sumadas, menos el suelo de 1.500 €. Sin efectivo; los traspasos entre ellas no cuentan.
> **Frente a Plan** La previsión de Plan parte de 13.916 €, 3.566 € más que vuestro saldo: allí cada día sale 3.566 € más alto.
>
> [Ver el 7 de enero en la previsión ›] [Saldos y origen en Control ›]
>
> **Fin de diciembre** 13.020 € · 11.520 € sobre el suelo · *Al cierre del 31 de diciembre, según el plan.*

| Capturas (Tabler, escala 2) | |
|---|---|
| 390 px | [`f2-capturas/hoy-390.png`](f2-capturas/hoy-390.png) |
| 1440 px | [`f2-capturas/hoy-1440.png`](f2-capturas/hoy-1440.png) |

Se generan solo con `F2_CAPTURAS=1` (`tests/f2-hoy-disponible.spec.cjs`, prueba «F2 · capturas de Hoy»). Son de la tarjeta, no de la pantalla entera: a 390 px la tarjeta es más alta que la pantalla y, solo para la foto, se esconden la cabecera fija, la barra de destinos y «Añadir», que la tapaban.

## Qué es cada cifra (según F1)

| Cifra | Definición | Base (perímetro) | Período e instante | Fuente y anclaje | Cobertura |
|---|---|---|---|---|---|
| **Disponible hasta cobrar** (titular, solo Tabler) | Menor margen sobre el suelo desde hoy hasta justo antes del primer ingreso del día de cobro (`marginUntilIncome`) | Las dos cuentas bancarias sumadas; sin efectivo; traspasos internos compensados | De hoy al instante previo al cobro. Cierres diarios; intradía el día de cobro (F1 A) | Saldo conocido (declarado o estimado, con su fecha); la serie del plan se desplaza a ese saldo | Exige un tramo íntegro del motor diario hasta el cobro; si falta, no hay cifra y se dice |
| **Disponible para gastar** (titular de v2, o Tabler sin calendario) | La menor entre el margen de hoy y el de fin de mes (`spendable`) | Igual | Hoy y el cierre del último día del mes | Hoy: saldos. Fin de mes: motor mensual (F1 B) | La ficha dice cuál de las dos manda |
| **Fin de ‹mes›** (estadística) | Saldo previsto al cierre del mes y su margen | Igual | Cierre del último día del mes | **Motor mensual, sin ajustar a vuestro saldo** (F1 B): por eso puede no coincidir con el final de la curva | Sin fila mensual, no sale |
| **Frente a Plan** (nueva línea) | Desfase de apertura: apertura del plan en la fecha de los saldos − saldo conocido | Igual | Fecha de los saldos | Es la diferencia que F1 A concilia al céntimo (70 − 60 = 10) | Solo si es de 0,50 € o más |
| **Veredicto** (solo `?v3=1`) | «El momento más justo», 30 días, intradía | Igual | 30 días | **Apertura del plan**, sin desplazar. Debajo se dice ahora: «Esa frase mira 30 días desde el saldo del plan, no desde vuestro saldo…» | El texto de la frase no cambia (n168 exige que sea idéntico al de la Agenda) |

**Los tres mínimos de F1 A, rotulados:** el titular es el mínimo **hasta cobrar con vuestro saldo**; el veredicto (v3) es el **intradía de 30 días con el saldo del plan**; el «Punto más bajo» de Previsión es **de cierre** con el saldo del plan. La línea «Frente a Plan» da la diferencia de partida que separa los dos primeros.

### Textos según el caso

- **Período**
  - Con cifra hasta cobrar: «De hoy hasta justo antes del cobro del ‹fecha› (‹origen›).» El origen de la fecha sale de la cobertura: «fecha del calendario del plan», «fecha fijada por vosotros», «día habitual de vuestros cobros» o «fecha estimada».
  - Sin ella (v2, o faltan datos): «Hoy y el cierre del ‹último día›: cuenta la menor de las dos (ahora manda hoy | ahora manda el cierre).» Si hay cobro, se añade «Cobro el ‹fecha› (‹origen›).»
  - **Sin cobro con fecha:** «Sin cobro con fecha en los próximos N días del calendario.» (N = días del motor diario desde hoy) o «Sin cobro con fecha: no hay calendario de cobros.» No se inventa fecha.
  - Cobro ya pasado desde los saldos: «Con los saldos del ‹fecha›; el cobro del ‹fecha› ya pasó y no se cuenta.»
- **Fuente:** «Saldo declarado del ‹fecha›.» / «Saldo estimado del ‹fecha› (aún sin saldo real declarado).» / «Saldos sin fecha: es una estimación, no un saldo real.» Con cifra hasta cobrar se añade «El mínimo sale del calendario de cobros y pagos del plan.»
- **Base:** «Las dos cuentas bancarias sumadas, menos el suelo de ‹suelo›. Sin efectivo; los traspasos entre ellas no cuentan.»

## Desglose y retorno

- **«Ver el ‹fecha del mínimo› en la previsión ›»:** abre Plan › Previsión con ese día fijado en el panel del día (el mismo estado que usa la Agenda al elegir un día) y le pone el foco. Sin cifra hasta cobrar dice «Ver la previsión ›» y abre el día por defecto (el punto más bajo).
- **«Saldos y origen en Control ›»:** abre Control financiero (`#control-cuentas`), con el saldo de cada cuenta, su origen (extracto o declarado) y su fecha, y la matriz mensual.
- **Retorno:** las dos navegan con `pushState`; «Atrás» vuelve a Hoy, en la misma área. Probado con teclado (Intro) en las dos.

## Temas

- **Tabler (por defecto) y v2:** misma ficha, mismos botones y el mismo rótulo de fin de mes. La prueba de inventario de `tema-tabler.spec.cjs` (mismos controles en v2 y Tabler) sigue pasando. Lo único que cambia entre temas es el titular, como ya decidió el propietario el 16/12: en v2 el titular es el cálculo anterior y la ficha lo dice.
- **Clásico (`?tema=clasico`):** no lleva la ficha. La Hoy clásica no tiene la cifra hasta cobrar (es del piloto Tabler por decisión del 16/12) y su «Disponible para gastar» y sus cuadros no se han tocado. Los dos destinos del desglose (Previsión y Control) siguen alcanzables desde su navegación. **Queda para decisión de Codex** si la clásica debe llevar también los rótulos.
- **Piloto marino (`?variante=marino`):** no existe en `main` (no hay `tests/f0-piloto-marino.spec.cjs`). No se ha podido comprobar.

## Ficheros

- `views/hoy-v2.js`: `hoyV2FichaModelo` (pura), `hoyV2FichaHtml`, `hoyV2AbrirDesglose`, `hoyV2FinDeMes`, `hoyV2DiasDeCalendario`; el rótulo de fin de mes y la base del veredicto. `?v=20261216n168-cx2-f2hoy`.
- `tema-v2.css`: estilos de la ficha (13 px; 12 px los rótulos; botones de 44 px; en ≤ 480 px rótulo y texto en línea). `?v=20261214n145c869-f2hoy`.
- `tests/f2-hoy-disponible.test.cjs` (7 pruebas, `vm` sobre las funciones reales con el motor diario y `marginUntilIncome` reales) y `tests/f2-hoy-disponible.spec.cjs` (registrada en el proyecto `e2e`).

## Resultados

Ejecución local del 20/12/2026 (Node 22, Chromium de `/opt/pw-browsers`, servidor en el puerto 4191):

| Batería | Resultado |
|---|---|
| `npm test` completo | 7.592 pruebas, 7.592 pasan, 0 fallan |
| `tests/f2-hoy-disponible.test.cjs` | 7 de 7 |
| `npm run lint` · `npm run typecheck` | sin errores |
| `tests/f2-hoy-disponible.spec.cjs` (e2e) | 4 de 4 (la de capturas, con `F2_CAPTURAS=1`; sin la variable, se salta) |
| `tema-tabler.spec.cjs`, `n151-peso-arranque.spec.cjs`, `c869-control-financiero.spec.cjs`, `n168-veredicto.spec.cjs` (e2e) | 36 de 36 |
| `qa1-flujos-completos.spec.cjs -g "Hoy\|FX-31\|qué es"` (e2e) | 61 de 61 |
| `opt4-axe-accessibility.spec.cjs -g "Hoy"` (a11y) | 28 de 28 |
| `npm run test:mobile-overflow` | sin contenido cortado, 425 visitas |

La e2e de F2 comprueba a 390 y 1440 px: textos de la ficha, rótulo del cierre, botones de 44 px o más, letra de 11 px o más, sin desborde, seis destinos, axe sin infracciones en `#hoyV2`, teclado hasta la previsión (día del mínimo con el foco) y hasta Control con «Atrás», recarga, cifras ocultas, saldo declarado sembrado y calendario vacío sembrado, sin errores de página ni de consola.

## Lo no verificado

- iPhone real y WebKit (solo Chromium).
- Piloto marino: no existe en esta base.
- Con datos del hogar: la diferencia «Frente a Plan» depende del anclaje del motor mensual, que F1 B dejó pendiente de dato del hogar.

## Para decidir (Codex)

1. **Etiqueta del titular en v2.** En v2, con cobro futuro, el titular se llama «Disponible hasta cobrar» pero la cifra es el cálculo anterior (la menor entre hoy y fin de mes). Es así desde antes de F2 (`kicker` de `hoyV2Hero`); la ficha ahora lo aclara, pero la etiqueta sigue siendo engañosa. No se ha cambiado porque cambiaría un texto probado de v2.
2. **«Fin de ‹mes›» se mantiene** como etiqueta (la fijan `qa1` y la decisión D-N4); el período y la base van en una línea aparte («Al cierre del ‹día›, según el plan.») en lugar de renombrarla «Cierre previsto de ‹mes›».
3. **Altura a 390 px.** La ficha añade unos 390 px de alto a la tarjeta y baja el gráfico. Alternativa: plegarla en un `<details>` con un resumen de una línea. No se ha hecho porque el encargo pide la fecha, la fuente y la base a la vista.
4. **«Frente a Plan»** muestra la diferencia de partida (F1 A). Si Codex prefiere no enseñarla en Hoy, se quita sin tocar nada más.
