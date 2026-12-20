# PV-5 · «Ver sin ingresos probables e inciertos» (20/12/2026)

Rama `claude/pv5-sin-inciertos`. Solo con `?v3=1` (tema v2). Código: `views/prevision-sin-inciertos.js` (puro + pintado) y unas líneas de
`views/prevision-v2.js`. Pruebas: `tests/pv5-sin-inciertos.test.cjs` (unitarias, motores de verdad, datos ficticios) y
`tests/pv5-sin-inciertos.spec.cjs` (proyecto `e2e`, 390 y 1440 px).

## 1. Contrato (aprobado por Codex)

- **Dónde:** en Plan › Previsión, fila «Comparar con», un chip más junto a «¿Y si…?»: **«Ver sin ingresos probables e inciertos»**. Solo con `?v3=1` y
  solo si hay candidatos; sin candidatos no hay chip ni pista.
- **Fuente:** solo los ingresos con certeza **declarada** en WP-35 (Plan › Previsión › «Previsión en capas», `forecast-layers-data`): «probable» o
  «incierto». Sin declarar = confirmado = se queda. Nada inferido.
- **Qué se quita:** las ocurrencias **pendientes del período visible** (de hoy al último día del horizonte elegido). Se conservan los cobros reales,
  los confirmados y los sin declarar.
- **Cálculo:** el mismo motor de las pruebas de «Comparar con» (`canonical-stress-scenarios.js` `run` + `compare`), sin esas ocurrencias. **Sin
  ponderación** por la probabilidad (eso ya es PVC10, en Escenarios).
- **Qué se ve:** dos trazos en el gráfico (el plan y «Sin probables ni inciertos»), no una banda. **Antes del gráfico** (también a 390 px), la frase:
  «Sin los N ingresos probables e inciertos de este horizonte (X €), el punto más bajo baja de A el D1 a B el D2.» y la del suelo. Bajo «Comparar con»,
  la lista de lo que se quita (nombre, certeza y %, día, importe), lo que se conserva porque ya llegó y «Cerrar la comparación».
- **No escribe:** ni plan, ni certeza, ni escenarios (sin «Guardar como escenario» ni «Sumar otra prueba»). Cerrar devuelve la vista anterior.

## 2. Decisiones

### 2.1 Casado ocurrencia ↔ partida: por identidad

Cada movimiento del motor diario lleva la clave de su partida (`serie` = `income|<id>`, PV-2) y el mes al que pertenece (`mes`, fase 4). WP-35 guarda la
certeza por la `key` de `planMesCollect`, que es `income:` + esa misma serie (`income:income|<id>`). Se casa así, nunca por nombre: dos partidas con el
mismo nombre no se confunden. El reparto genérico «Ingresos del mes» (sin serie) nunca casa. La certeza es por partida (vale para todos sus meses), como
la declara WP-35.

Los candidatos salen de la **trayectoria que se ve** (`rows[].events` del motor diario, `kind: "income"`), no de la entrada mensual: así el importe que se
dice es el que de verdad aporta a la caja (si el mes lleva un ajuste de ingresos GOB-20, el cobro pesa su parte proporcional) y la ventana es exactamente
la del gráfico.

### 2.2 Quitar sin mover lo demás

`canonical-daily-input.js` reparte el ingreso del mes entre sus cobros en proporción a sus importes. Al quitar un cobro se baja el ingreso del mes en la
**misma proporción** que pesaba (`income × resto / suma`), de modo que los demás cobros de ese mes quedan exactamente igual (probado con un mes con ajuste).
Se quita de cualquier mes de la entrada donde esté ese cobro (misma serie y mismo día): lo movido del mes anterior (arrastres de la fase 4) se quita del
mes de inicio aunque pertenezca al anterior.

### 2.3 ¿Ya llegó? Ingreso parcial

Se usa el mismo criterio que «Llegará tarde» (`llegaraTardeLlego`, `views/llegara-tarde.js`): real anotado, mes anulado o movimiento casado ese mes. Se
pregunta por el **mes al que pertenece** la ocurrencia (no por el de su fecha).

**Ingreso parcial:** si una ocurrencia tiene real, aunque sea menor que lo previsto, el motor ya cuenta **ese real** como el cobro del mes
(`actualAwareInfo`: `value = actual`) y no arrastra la diferencia como pendiente. Por tanto no hay nada pendiente que quitar: se conserva entera y la nota
lo dice («Se quedan porque ya llegaron (aunque fuera por otro importe: se cuenta lo cobrado y no queda nada pendiente)»). Es lo prudente que pedía el
encargo (quitar solo lo pendiente), y lo pendiente es 0. Si algún día el motor arrastra el resto de un cobro parcial, habrá que quitar ese resto.

### 2.4 Horizonte

«Período visible» = de hoy (incluido) al último día del horizonte elegido (`tramo.at(-1).date`). Lo de antes de hoy (aunque no haya llegado: es de
«Llegará tarde») y lo de después del horizonte no cuenta. Cambiar el horizonte cambia los candidatos; si deja de haberlos, la comparación se cierra sola y
vuelve la vista anterior.

### 2.5 Textos

- Cada mínimo con su fecha: «baja de A el D1 a B el D2».
- **Mínimo sin cambio** (mismo importe redondeado y mismo día): «el punto más bajo no cambia: A el D1» (pasa cuando lo quitado cae después del mínimo).
  Mismo importe, otro día: «sigue en A, pero el D2 en vez del D1».
- **Suelo:** si el plan no baja y sin ellos sí, «Bajaríais del suelo por primera vez el Dc» (en rojo); si el plan ya bajaba, «El plan ya baja del suelo
  el Db: ese déficit ya existía» y, si se adelanta, «; sin estos ingresos llegaría antes, el Dc»; si ninguno, «No bajáis del suelo ni sin ellos».
- **Cifras ocultas** (`FinanceOcultarCifras`): la frase va sin importes («el punto más bajo baja y pasa del D1 al D2»), la lista sin importes. El resto de
  la pantalla lo tapa la máscara de siempre.

### 2.6 Accesibilidad

El chip sigue el patrón de «Comparar con» (`button`, `aria-pressed`). Abrir con Intro/Espacio deja el foco en el chip; cerrar (botón «Cerrar la
comparación» o volver a pulsar el chip) devuelve la vista anterior (la prueba que hubiera elegida y su segunda) y el foco al chip. La frase es
`role="status"`. Dianas de 44 px; letra ≥ 13 px en la lista.

## 3. Casos límite cubiertos por las pruebas

| Caso | Dónde |
|---|---|
| Candidatos solo declarados, pendientes y dentro del horizonte | unitaria «candidatos» |
| Sin nada declarado / declarado fuera del horizonte → sin prueba ni entrada | unitaria y e2e «sin candidatos» |
| Ingreso parcial o ya cobrado → se conserva y se dice | unitaria y e2e |
| Cruce de mes (ocurrencia de diciembre que cae en enero) | unitaria |
| El resto del mes no se mueve (ajuste proporcional) | unitaria |
| Mínimo sin cambio | unitaria |
| Primer cruce de suelo frente a déficit previo (y adelantado) | unitaria |
| Cifras ocultas | unitaria y e2e |
| Plan intacto (entrada y trayectoria sin mutar; ningún almacén escrito) | unitaria y e2e (almacenamiento idéntico tras abrir y cerrar) |
| Teclado, foco al cerrar, vuelta a la vista anterior | e2e |
| 390 y 1440 px, frase antes del gráfico, sin desborde, axe | e2e |
| Sin `?v3=1` no hay entrada | e2e |

## 4. Fuera de alcance

- La ponderación por probabilidad (PVC10, Escenarios) y la banda de N79.
- Declarar la certeza desde aquí (se declara en «Previsión en capas»).
- Hoy y la Agenda no cambian.

## 5. Arreglo de paso

`tema-v2.css` traía en `main` un `@media (max-width: 480px)` de PV-6 sin cerrar: la regla de la fase 4 (`.expected-fecha`, 44 px) quedaba solo para
≤ 480 px. Se cierra la llave (la regla vuelve a aplicarse a todos los anchos, como decía su comentario).
