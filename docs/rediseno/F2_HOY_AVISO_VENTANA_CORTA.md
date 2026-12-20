# F2 · Hoy: aviso de ventana corta en «Disponible hasta cobrar»

- **Estado:** pendiente de revisión de Codex. Rama `claude/hasta-cobrar-aviso` (desde `main` 0423f33f).
- **Fecha:** 20/12/2026.
- **Origen:** [`docs/DISCREPANCIA_HASTA_COBRAR_2026-12-20.md`](../DISCREPANCIA_HASTA_COBRAR_2026-12-20.md) (PR #885). Decisión de Codex, literal: «opción B con aviso
  visible junto al importe cuando la ventana corta deje fuera un mínimo posterior bajo el suelo al gastar lo indicado. Muestra hasta qué día cubre y cuándo
  aparece el riesgo, también con importes ocultos sin revelar cifras. Mantén el cálculo y las cuatro pruebas de esta PR documental. No infieras la nómina por
  importe. Documenta la alternativa A aparte con criterios y contraejemplos de ingresos irregulares.»
- **Alternativa A, aparte:** [`docs/ALTERNATIVA_A_SIGUIENTE_COBRO_2026-12-20.md`](../ALTERNATIVA_A_SIGUIENTE_COBRO_2026-12-20.md).
- **Datos:** demo pública (ficticia) y casos sintéticos. Nada del hogar.

## Problema

«Disponible hasta cobrar» (titular de Hoy en Tabler, `marginUntilIncome`) mide desde hoy hasta justo antes del **primer** ingreso posterior
(`coverageUntilNextIncome`), sea del importe que sea. Un cobro pequeño antes de la nómina acorta la ventana y la cifra **sube**: con la demo y el cobro
sintético de 500 € movido al 23/12, de 7.779 € a 8.682 € (+903 €, los gastos del 23/12 al 7/01 que salen de la ventana). Gastar esos 8.682 € hoy dejaría el
saldo por debajo del suelo desde el 31/12 y 403 € por debajo el 7/01.

## Regla

**No cambia el cálculo** del titular, ni `coverageUntilNextIncome`, ni `marginUntilIncome`; las cuatro pruebas de `tests/hasta-cobrar-discrepancia.test.cjs`
(#885) siguen fijándolo. Se añade una comprobación pura aparte, `hoyV2VentanaCorta` (`views/hoy-v2.js`):

1. Toma la serie diaria que ya usa Hoy (`canonicalDailyEngineRuns.active.rows`) y la desplaza a vuestro saldo igual que `marginUntilIncome`
   (`saldo de Hoy − apertura del plan el día de los saldos`).
2. Resta la cifra del titular **desde hoy en adelante** («si la gastáis hoy»).
3. Mira los **cierres diarios** desde el día del cobro que cierra la ventana (incluido) hasta el **horizonte**. Si alguno queda por debajo del suelo, hay
   aviso, con el **primer** día bajo el suelo y el **peor** (y cuánto le faltaría sobre el suelo).

Sin cifra que gastar (titular ≤ 0), sin calendario o sin la fila del día de los saldos, no hay aviso: no se inventa nada. La ventana en sí no se mira: el
titular ya garantiza que no baja del suelo dentro de ella.

**No se infiere la nómina** por importe, etiqueta ni recurrencia: el criterio es «algún día posterior bajo el suelo», no «hasta la nómina». Un ingreso
irregular grande antes de la nómina que sí repone no avisa porque nada baja del suelo, no porque se le reconozca como nómina.

### Horizonte: hoy + 31 días (un ciclo mensual), o hasta donde llegue el calendario

- **Por qué 31 días.** La cifra promete «hasta cobrar»; el riesgo de la ventana corta es que el cobro que la cierra no reponga el ciclo. Un mes desde hoy
  contiene, para un hogar con cobro mensual, el resto del ciclo en curso aunque un cobro pequeño lo corte. Lo que pase en el ciclo siguiente es de la cifra
  de ese ciclo.
- **Por qué no 45 días** (lo primero que se probó): con la demo y el reloj del 26/10 (el de N38 y XGO-01), la ventana ya llega a la nómina del 8/11 y, aun así,
  avisaba de que gastando 7.561 € el saldo bajaría del suelo **el 8/12** (lo peor, el 10/12, −2.867 €). Es cierto, pero es un déficit del ciclo siguiente, no un
  efecto de la ventana corta; además rompía N38 (texto de Hoy de 1.410 a 1.599 caracteres). La prueba unitaria «Déficit del ciclo siguiente» lo fija.
- **Por qué no «hasta el siguiente cobro tras el que cierra la ventana».** Con dos cobros pequeños seguidos (23/12 y 28/12) el horizonte se volvería a cortar
  en el segundo y el aviso no vería el 7/01: el mismo fallo que se quiere señalar. La prueba «Varios cobros pequeños seguidos» lo fija.
- **Límite conocido:** si la nómina cae a más de 31 días de hoy (p. ej., hoy 1/12, nómina 8/01) y un cobro pequeño corta la ventana, el mínimo del 7/01 queda
  fuera del horizonte y no se avisa. Queda para decisión de Codex (ver abajo).

## Qué ve el usuario

Justo debajo del importe, antes de la frase («Mínimo previsto el…»), y solo cuando se cumple la regla. Con la demo, el cobro sintético de 500 € movido al
23/12 y el reloj del 20/12/2026, en Tabler:

> **Disponible hasta cobrar** · **8.682 €**
> (!) Cubre hasta el 22 dic. Si gastáis esta cifra, desde el 31 dic quedaríais por debajo del suelo; lo peor, el 7 ene (−403 €).
> Mínimo previsto el 22 de diciembre. Sin bajar del suelo de 1.500 €. Cobráis en 3 días, el 23 de diciembre.

### Textos

- Primer día y peor día distintos: «Cubre hasta el ‹víspera del cobro›. Si gastáis esta cifra, desde el ‹primer día› quedaríais por debajo del suelo; lo peor, el ‹peor día› (−‹importe›).»
- El mismo día: «Cubre hasta el ‹víspera›. Si gastáis esta cifra, el ‹día› quedaríais por debajo del suelo (−‹importe›).»
- **Cifras ocultas:** el mismo texto **sin** el paréntesis del importe (ni siquiera «••• €»): «…; lo peor, el 7 ene.» Las fechas se ven, como en el resto de
  la app con las cifras ocultas. Si se ocultan con el aviso ya pintado, el paréntesis se esconde con CSS (`.cifras-ocultas`, `display: none`, que también lo
  quita del árbol de accesibilidad); si Hoy se pinta con ellas ya ocultas, el importe ni se escribe en el DOM.
- Fechas cortas («22 dic»), como el resto de Hoy en los rótulos breves.

### Estados

| Caso | Aviso |
|---|---|
| Ventana corta y algún cierre posterior bajo el suelo (hasta hoy + 31 días) | Sí |
| Ventana hasta la nómina, nada bajo el suelo después | No |
| Cobro movido después de la nómina | No (la ventana no cambia) |
| Cobro irregular grande antes de la nómina que repone | No |
| Titular ≤ 0, sin calendario, sin fila del día de los saldos, sin cobro con fecha | No (no hay cifra hasta cobrar o no hay con qué mirarlo) |
| v2 (`?tema=v2`) | No: allí el titular es «Disponible para gastar» (la menor entre hoy y el cierre de mes), no la cifra hasta cobrar |
| Clásico (`?tema=clasico`) | No: no tiene la cifra hasta cobrar |

## Temas

- **Tabler (por defecto):** sí. Es el único tema con la cifra «hasta cobrar».
- **v2:** no aplica. Su titular es otra cifra (`spendable`, hoy frente a cierre de mes), que no depende de la ventana hasta el cobro; la e2e lo comprueba con el
  mismo caso sembrado.
- **Clásico:** no se toca: no existe la misma cifra.

## Accesibilidad

- **Texto además de color:** la frase dice el riesgo; el «!» en círculo es decorativo (`aria-hidden`).
- **`role="note"`**, no `alert` ni región viva: el titular se repinta a menudo y no debe interrumpir ni repetirse en el lector. Se lee en orden, justo después
  del importe.
- **Letra de 14 px**, color de peligro del tema (`--e19-danger`, el de los demás avisos de Hoy); axe sin infracciones en `#hoyV2` a 390 y 1440 px.
- **Sin dianas nuevas:** no hay enlace. El día del mínimo de la ventana ya se abre desde «Origen de la cifra › Ver el ‹día› en la previsión»; abrir el peor día
  posterior desde el aviso queda como propuesta (ver abajo).
- **390 px:** sin desborde horizontal (`overflow-wrap: anywhere`, `max-width: 34em`).

## N38 y N151

- Con la demo **sin** el caso el aviso no sale: comprobado a 390 px en diez fechas (26/10, 1/11, 16/11, 28/11, 1/12, 5/12, 10/12, 16/12, 20/12 y 28/12).
  N38 (1.410 caracteres de base en Hoy, tope 1.481) y XGO-01 no cambian.
- N151: ni fichero nuevo ni petición nueva; `views/hoy-v2.js` crece 52 líneas y `tema-v2.css` 28.

## Ficheros

- `views/hoy-v2.js`: `HOY_V2_VENTANA_HORIZONTE_DIAS`, `hoyV2VentanaCorta` (pura), `hoyV2VentanaCortaDeHoy`, `hoyV2VentanaCortaHtml`; una línea en `hoyV2Hero`
  para calcularlo y otra para pintarlo. `?v=20261216n168-cx2-f2hoy-ventana`.
- `tema-v2.css`: `.hoy-v2-ventana`, `.hoy-v2-ventana-icono` y el ocultado del importe. `?v=20261214n145c869-f2hoy-f4-pv6b-ventana`.
- `tests/hoy-ventana-corta.test.cjs` (10, sintéticas) y `tests/hoy-ventana-corta.spec.cjs` (3, e2e, registrada en el proyecto `e2e`).

## Para decidir (Codex)

1. **Primer día y peor día.** El encargo pedía «cuándo aparece el riesgo» y el ejemplo citaba el 7 ene (−403 €), que es el **peor** día; el primero bajo el
   suelo es el 31 dic (−4 €). El aviso dice los dos. Si sobra uno, se quita sin tocar la regla.
2. **Horizonte de 31 días** frente a 45 (ver arriba): con 45 la demo del 26/10 avisa de un déficit del ciclo siguiente y N38 no pasa.
3. **¿Enlace «Ver el 7 ene en la previsión»?** Reutilizaría `hoyV2AbrirDesglose("prevision", peor.date)` con 44 px, pero añade una diana y altura a 390 px.
   No se ha puesto.
4. **¿Avisar también del déficit del ciclo siguiente?** Es otra señal (la de los avisos de la previsión), no la de la ventana corta.

## Resultados (20/12/2026, local, Node 22, Chromium de `/opt/pw-browsers`)

| Batería | Resultado |
|---|---|
| `npm test` (con #885 integrado) | 7.661 de 7.661 |
| `tests/hoy-ventana-corta.test.cjs` · `tests/hasta-cobrar-discrepancia.test.cjs` | 10 de 10 · 4 de 4 (sin cambios) |
| `npm run lint` · `npm run typecheck` · `build:site` + `test:privacy` | sin errores |
| e2e `hoy-ventana-corta`, `f2-hoy-disponible`, `f4-llegara-tarde`, `n151-peso-arranque`, `tema-tabler` | 48 pasan, 1 omitida (capturas de F2 sin `F2_CAPTURAS=1`) |
| `qa1 -g "N38\|XGO-01\|Hoy\|FX-31\|qué es"` | 64 de 65 con 2 workers (XGO-01: `#cierre: 8 → 4`, ajeno a Hoy); XGO-01 y N38 solas, 4 de 4 |
| `npm run test:mobile-overflow` | sin contenido cortado, 425 visitas |

No verificado: WebKit e iPhone real; datos del hogar; lector de pantalla real (solo axe).
