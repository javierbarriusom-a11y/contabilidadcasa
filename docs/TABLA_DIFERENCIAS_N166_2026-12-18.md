# N166 · Tabla de diferencias: ¿la previsión debe partir del último saldo real? (18/12/2026)

> **Qué es esto.** D-N92 (d) pedía ver los números antes de decidir N166. **No puedo darte la tabla con cifras tuyas**: nunca veo tus datos, y con los de la demo no hay nada que medir (comprobado hoy, ver §1). Lo que sí puedo hacer, y hago aquí, es **demostrar qué fija el tamaño de la diferencia** y darte una **regla de decisión que se aplica leyendo dos números que la app ya enseña**, sin construir nada. Si esos números salen pequeños, N166 no merece construirse.

## 1. Qué hace la previsión hoy (leído del código)

| Pieza | Qué hace | Dónde |
|---|---|---|
| Modo del saldo | `auto`: el saldo es **calculado** desde el calendario de cobros y pagos hasta hoy (la fecha del saldo es siempre hoy). `manual`: el saldo es el **real que declaraste**, con su fecha | `app.js` (`state.balanceMode`, `state.balanceDate`) |
| Punto de partida del motor | El saldo inicial del primer mes y los flujos del mes en curso se reparten por días (`openingBalances` en `canonical-daily-input.js`) | `canonical-daily-input.js` |
| Qué es el «anclaje» hoy | `anclaje()` **solo avisa**: desde qué saldo y qué extracto parte la previsión, y si un pago previsto **para hoy** podría estar restado dos veces | `canonical-ocurrencias.js`, `views/prevision-v2.js` (`previsionV2AnclajeHtml`) |
| Con los datos de la demo (hoy) | modo `auto`, **0 movimientos importados** → no hay extracto, no hay doble descuento posible, `anclaje` devuelve todo a cero | medido hoy con la app en el navegador |

**Consecuencia:** con datos de demo, la diferencia entre «partir de hoy» y «partir del último saldo real» es **cero por construcción**. La tabla solo tiene sentido con tu extracto real.

## 2. Qué fija el tamaño de la diferencia (demostrable, no estimado)

Hay dos errores posibles de «partir del saldo de hoy» cuando el saldo real es anterior a hoy. Los dos son **un desplazamiento constante de todo el trazado**, así que cambian por igual el punto más bajo y el saldo a 12 meses (siempre que el punto más bajo caiga después de hoy):

| Error | Cuándo ocurre | Tamaño exacto | Efecto en el punto más bajo y en el saldo a 12 meses |
|---|---|---|---|
| **A · Doble descuento** | El saldo declarado es **más reciente** que el extracto y un pago previsto para hoy **ya se cobró** | La suma de esos pagos (`hoy.importe`) | **Más bajos** exactamente en `hoy.importe` |
| **B · Omisión** | El saldo es **más antiguo** que hoy y entre su fecha y hoy hay pagos o cobros que ni el saldo ni la previsión cuentan | La suma neta de lo ocurrido entre la fecha del saldo y hoy | Más altos (si faltan pagos) o más bajos (si faltan cobros) exactamente en esa suma |

Ejemplos **hipotéticos** (para fijar ideas; no son tus datos): un recibo de 450 € previsto hoy que ya se cobró → punto más bajo 450 € por debajo de lo real. Tres pagos por 900 € entre un saldo de hace 7 días y hoy que no se cuentan → previsión 900 € por encima de lo real.

**Por qué importa esto para decidir:** la diferencia nunca es misteriosa ni acumulativa: es **como máximo el neto de lo ocurrido entre el último saldo real y hoy**. Si el saldo es de hoy o de ayer, la diferencia es prácticamente nula.

## 3. Regla de decisión (sin código, con lo que la app ya enseña)

En **Plan › Previsión** aparece una nota gris («Parte del saldo del … y de lo importado hasta el …») **solo cuando hay algo que avisar** (`views/prevision-v2.js`, `previsionV2AnclajeHtml`): extracto de **7 días o más**, un pago de hoy posiblemente restado dos veces, o pagos puestos el día 8 por convención. Ojo: la nota también sale por el día 8, que **no** tiene que ver con N166; ignora esa frase. Léela una vez con tus datos reales:

| Qué ves | Qué significa | Decisión sobre N166 |
|---|---|---|
| **No aparece ninguna nota** (o solo la del día 8) | Extracto de menos de 7 días y ningún pago de hoy en duda | **No construir N166.** La diferencia está por debajo de lo que la propia app considera avisable |
| Aviso «**ya se cobró**, está restado dos veces» con importe | Error A real; el importe es el tamaño exacto | **Construir solo si ese importe es mayor que ~1 % de tu margen sobre el suelo** (o si ocurre más de una vez al mes) |
| «hace **15 días o más**» | Error B grande | **Construir N166, o cargar el extracto**: ¿qué es más barato para vosotros? |

**Lo que necesito de ti** (tres datos, sin nombres ni importes si prefieres no darlos): (1) **¿trabajáis en modo «saldo real» (manual) o «calculado» (auto)?** Si es auto, N166 no se puede aplicar: no hay saldo real al que anclarse; (2) **¿cuántos días suele tener el último extracto cargado cuando miráis la previsión?**; (3) **¿alguna vez ha salido el aviso de «ya se cobró»?**

## 4. Mi voto, ahora con motivos

- **Antes decía «hacerla»; lo matizo.** Sin tus números, el voto honesto es **no construirla todavía**: es la función que más cifras cambia y, como muestra §2, su efecto está acotado y se puede medir sin construir nada.
- **Qué construiría en su lugar si la regla de §3 sale «no»:** nada. Retiro N166 y N90 (resto) del backlog como «medido y despreciable».
- **Qué construiría si sale «sí»:** el motor parte del saldo de la fecha del último extracto y descuenta solo lo posterior, con una línea fija «Parte del saldo del … y del extracto del …», tras bandera y con tu «sí» expreso. El riesgo es cambiar cifras visibles en Hoy, Previsión y Mapa a la vez, y por eso iría con la prueba de «cifras gemelas» ya existente.
- **Crítica a mí mismo:** una vez más propuse una función («la previsión parte de la realidad») antes de medir qué distancia hay entre la realidad y lo que hace hoy. La respuesta correcta a «¿merece la pena?» estaba a una nota gris de distancia.
