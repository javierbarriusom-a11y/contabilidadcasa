# PV-8 · Diagnóstico de vencimientos (22/12/2026)

Pedido por Codex en #854 (comentario 7951412099) antes de construir PV-8. **Solo pruebas y documentación:** no cambia código de producto, cifras ni
pantallas. Datos ficticios. Sin número N nuevo.

## Respuesta corta

- **No hay doble descuento en las fuentes ensayadas.** Seguros, objetivos con fecha y cargos «cada N meses» no entran en la previsión de caja. La Renta
  figura sin importe y tampoco tiene movimiento. Deuda y documentos no se han ensayado.
- **El riesgo actual es el contrario.** Un vencimiento que no está en el plan de gastos no se resta: la previsión puede ser optimista.
- **El doble descuento aparecería al construir PV-8** si se añadieran como salidas sin un vínculo que acredite que ya están en el plan.

## Qué entra y por dónde

| Fuente | Dónde se guarda | Mapa anual | Previsión de caja |
|---|---|---|---|
| Partida del plan de gastos | series, partidas añadidas y ajustes | Sí, si pesa de golpe | **Sí, una vez** |
| Seguro | `scenarioSettings.insurancePolicies` | Sí, cada aniversario | No |
| Objetivo con fecha | `p2.goals` | Sí, salvo el fondo de emergencia | No |
| Renta | calendario E15, cada junio | Sí, sin importe | No |
| Cargo «cada N meses» | `movementActionTypes` y su último cargo | Sí, y avisa si falta en el plan | No |

Comprobado en navegador, forzando un cálculo nuevo del motor en cada paso:

- **Seguro, objetivo y cargo periódico, añadidos uno a uno.** Tras cada uno, todos los días siguen idénticos al céntimo: cierre y mínimo entre movimientos
  del total, de la corriente y del ahorro. Al comparar por separado, una compensación entre fuentes no puede ocultar una diferencia.
- **Partida del plan.** Marzo baja exactamente su importe. Añadir después el mismo seguro al inventario no lo vuelve a restar.
- **Renta, observación estática.** La pone el calendario cada junio, sin importe, ya antes de comparar. No se puede añadir ni quitar, así que no hay un
  antes y un después: solo se comprueba que figura y que ningún movimiento de la previsión la representa.

El mapa solo dice «falta en el plan» para los cargos periódicos. De un seguro que no está en el plan no avisa de que la previsión no lo cuenta.

**Límites.** No se han ensayado las cuotas de deuda ni los documentos con fecha (N92). El escenario es el de la demo con datos ficticios.

## Por qué los emparejadores actuales no acreditan identidad

| Función | Límite comprobado |
|---|---|
| `cotejar` (N163) | Dos vencimientos homónimos se atribuyen el mismo movimiento. |
| `cotejar` | Suma series distintas con el mismo nombre y no devuelve la serie ni los candidatos. |
| `cotejar` | Usa el mes de la fecha, no el de origen: un pago movido al mes siguiente deja de casar con el suyo. |
| `cotejar` | Tolera 0,50 € y no reconoce el mismo pago con otro nombre. |
| `dedupe` del mapa anual | Une por nombre **o** por importe a menos del 2 %. Un colegio de 405 € y un seguro de 400 € del mismo mes se cuentan como uno: 400 € en vez de 805 €. |
| `dedupe` | Un solo seguro puede absorber varias partidas: 400 € en vez de 1.200 €. **Corregido el 24/12.** |

Los dos últimos son un **defecto ya visible** en el total del mapa anual, que se queda corto. No afecta a la previsión. No se corrige aquí porque cambia
una cifra en pantalla.

## Qué falta para el contrato de PV-8

Un vencimiento no guarda ningún vínculo con su partida. «Ya incluido» exige `serie` y mes de origen, y hoy solo se pueden deducir por parecido. Por eso,
con los datos actuales casi todo sería «Revisar coincidencias» o «Sin coincidencia» hasta que el hogar vincule cada vencimiento.

## Arquitectura acordada (Codex, #910, 22/12)

1. **Primero, un clasificador puro de solo lectura** que devuelva candidatos y no reutilice un movimiento. `cotejar` se conserva para quienes ya lo usan.
2. **Después, el vínculo explícito**, en una colección versionada del estado canónico del hogar. Origen: tipo, id y mes de origen. Destino: serie y mes
   original. Nunca por texto, importe o fecha efectiva.
3. Antes de escribir nada: unicidad en ambos sentidos, referencias huérfanas, compatibilidad de cuenta, divisa y céntimos, migración vacía, deshacer,
   copia, restauración y conflictos de sincronización. Sin identificador fiable queda «No se puede comprobar». **Todavía no se crea almacenamiento.**
4. **Seguros:** sin aviso categórico, porque pueden estar incluidos en otra partida. Texto propuesto dentro de PV-8: «No se ha podido confirmar si este
   seguro está incluido en la previsión».

## Clasificador (`canonical-vencimientos.js`)

Función pura `clasificar({ vencimientos, ocurrencias, vinculos })`. **No la carga ninguna pantalla:** no cambia cifras, textos ni peso de la app.

| Estado | Cuándo |
|---|---|
| `incluido` | Vínculo explícito a un único movimiento, con mes de origen, sentido, importe al céntimo, cuenta concreta y divisa conocidos e iguales. |
| `revisar` | Hay candidatos sin vínculo, aunque sea uno y perfecto; o el vínculo se contradice, se repite, se disputa o apunta a varios movimientos. No preselecciona. |
| `sin-coincidencia` | Ningún candidato libre. No implica que falte dinero. |
| `no-comprobable` | Falta un dato o un identificador fiable, o el vínculo está malformado o apunta a un movimiento que no está. |

- Un movimiento acreditado para un vencimiento deja de ser candidato de los demás. Si varios lo comparten sin vínculo, se muestra a todos con `compartido`.
- Usa siempre el mes de origen. Nombre e importe solo proponen candidatos.
- Identificadores, cuenta y divisa solo valen como textos exactos: no se convierten ni se recortan. Importes sin tolerancia: una fracción de céntimo no vale.
- `checking` y `savings` son categorías, no cuentas. La divisa ha de ser explícita y válida en los dos lados, sin euro por defecto.

**Consecuencia para la siguiente pieza.** Un seguro no guarda cuenta ni divisa, y los movimientos del motor no llevan divisa y su cuenta es genérica. Con
los datos de hoy, ni siquiera un vínculo daría `incluido`: saldría `no-comprobable`. El hogar podrá declarar los datos que falten **del vencimiento**, pero
los del movimiento necesitan una fuente propia: no se deducen del vínculo (Codex, #911). Hay que resolver esa fuente antes de crear el almacén.

## Trazado de datos: qué existe de verdad en cada extremo

Pedido por Codex en #854 (comentario 7959448025). Solo pruebas y documentación. ✔ comprobado con prueba; ◦ leído en el código.

**Vencimientos (origen)**

| Fuente | Identificador | Mes | Importe | Cuenta | Divisa |
|---|---|---|---|---|---|
| Seguro | `id` propio, estable ante cambios de nombre y orden ✔. Un dato antiguo sin `id` toma su posición y cambia al añadir otro delante ✔ | Aniversario de `renewalDate` ✔ | `premium` ✔ | No ✔ | No ✔ |
| Objetivo con fecha | `id` propio ◦ | `targetDate` ◦ | Es una meta de ahorro, no un cargo ◦ | No ◦ | No ◦ |
| Cargo «cada N meses» | El texto del concepto bancario: si el banco lo cambia, es otro ◦ | Último cargo + N ◦ | El del último cargo, estimado ◦ | La del último cargo, si se eligió; el mapa no la traslada ◦ | No ◦ |
| Renta | `tax:renta:<mes>` ◦ | Junio ✔ | No ✔ | No ◦ | No ◦ |
| Deuda | El calendario suma todas las cuotas en una línea, sin `id` ◦ | Cada mes ◦ | Total ◦ | No ◦ | No ◦ |
| Documento con fecha | `id` ✔ | `deadline` ✔ | No ✔ | No ✔ | No ✔ |

**Movimientos (destino)**

| Dato | Previsión diaria | Extractos importados |
|---|---|---|
| Identidad | `serie` + `mes`: aguantan recarga y cambio de nombre ✔. El `id` del movimiento es su posición y cambia al añadir otra partida ✔ | Fecha, texto, importe y saldo. **La cuenta no forma parte** ✔ |
| Sin identidad | Gasto variable repartido y traspaso a ahorro: sin `serie` ✔ | — |
| Cuenta | Siempre `checking`, también si el último cargo de esa partida salió de otro banco ✔ | La elegida al importar, si se eligió ✔. El libro pone `caixabank` si falta, sin distinguirlo ✔ |
| Divisa | No existe ✔ | Los importadores de extracto no la leen ◦ y el libro la descarta ✔ |

**Conclusión.** Tras recargar, un seguro con vínculo sigue `no-comprobable`: faltan cuenta y divisa ✔. Declararlas en el seguro no lo cambia ✔, tampoco
`checking` ✔ ni un cambio de nombre ✔. La identidad está resuelta para seguros con `id` y partidas con serie; la cuenta y la divisa, no.

**Dos defectos encontrados, sin corregir aquí**

1. **Se puede perder un cargo al importar.** Dos cargos con la misma fecha, texto e importe en dos bancos se quedan en uno si el extracto no trae saldo ✔.
   Con saldos distintos se conservan los dos ✔. `transactionIdentity` también es la clave de reglas, recibos y adelantos: cambiarla exige migración.
2. **Cuenta supuesta.** El libro presenta como CaixaBank lo que nadie ha identificado ✔. No sirve como evidencia para PV-8.

**Opciones para la cuenta y la divisa**

- **A. Exigir ambas en los dos extremos** (contrato actual). La más segura. Hoy nada sería `incluido` y el hogar tendría que declarar la cuenta de cada partida.
- **B. Bloquear solo la contradicción.** Con vínculo, mes, sentido y céntimos iguales y cuenta desconocida, un estado aparte: «Vinculado, cuenta sin comprobar».
  Si la cuenta se conoce y difiere, `revisar`. Menos trabajo; a cambio, una garantía menor que hay que mostrar.
- **C. Proponer la cuenta** a partir de cargos anteriores de la misma partida con cuenta elegida, y que el hogar la confirme una vez por partida.

Recomendación de Claude Code: B ahora y C después. La divisa, declarada una vez para todo el plan, no por seguro. Decide Codex y, en lo visible, el
propietario. Nada de esto se ha construido.

## El vínculo (23/12/2026)

**Divisa.** El propietario ha confirmado que todas las cuentas, seguros y pagos periódicos están en euros («sí, todo está en euros»). Quien prepare los
datos pasa `EUR` por esa decisión; el clasificador sigue sin suponer ninguna. **Contrato A, sin cambios.** La cuenta se resuelve con C: se propone y el
hogar la confirma por seguro y por partida **en ese mes**: una partida puede llevar dos seguros, cada uno de su cuenta.

Funciones puras en `canonical-vencimientos.js`: no guardan nada. Las usa y guarda el resultado la pantalla (abajo).

| Función | Qué hace |
|---|---|
| `leerEstado` | Lee la colección con versión. Nada guardado es vacío; ilegible o de otra versión se rechaza, para no escribir encima. |
| `proponerCuentas` | Cuenta del último cargo con cuenta elegida al importar. Dos cuentas ese día: ninguna. Proponer no confirma. |
| `confirmarCuenta` | Pone, cambia o retira la cuenta de una partida o de un seguro, con la propuesta que se vio al confirmar (`visto`: fecha y cuenta). |
| `vencimientosDeSeguros` | Un vencimiento por aniversario desde el declarado. Prima vacía o cero: importe desconocido. Sin fecha válida sale sin mes, «no comprobable». Si la prima es la de otro año, lleva `estimado`. |
| `preparar` | Pone divisa y cuentas confirmadas y explica en `dudas` lo que deja de acreditar: que el último cargo sea de otra cuenta o de dos y no sea lo que se vio al confirmar, o un dato propio que contradice al confirmado. Confirmar otra vez resuelve la duda. |
| `vincular` | Solo si el resultado es `incluido`. No sustituye un vínculo ni reutiliza un movimiento. |
| `desvincular`, `retirarInvalidos` | Quitan un vínculo, o los que no tienen un extremo válido, y devuelven lo quitado. |

**Para quien las llame**

- `movimientos` es obligatorio: `serie` = `mapping.rowKey`, `fecha` = `date`, `cuenta` = `account` **tal cual**. Nunca `accountId` del libro: ya trae `caixabank`. Sin cargos con fecha posterior a hoy.
- Para deshacer se repone el estado anterior completo. Volver a vincular exige que siga acreditado y puede no salir.
- **Dos dispositivos:** va dentro del estado del hogar, como los propios seguros. Si hay dos versiones se elige una entera; los vínculos no se mezclan.
- `retirarInvalidos` solo a petición del hogar, nunca como limpieza automática. Cambiar la forma de lo guardado exige subir la versión.
- `vinculosSinOrigen` depende de la ventana: un vínculo de otro año sale ahí y es válido. No se borra.
- Un «incluido» con `estimado` hay que enseñarlo como tal: la prima es la del último año declarado.

**Límites.** Solo seguros: un objetivo es una meta de ahorro y un cargo «cada N meses» no tiene identificador estable. El vínculo es de un mes, así que el
año siguiente hay que confirmarlo otra vez. Un seguro en varios pagos no puede quedar `incluido`: el vínculo es con un solo movimiento.

## La pantalla (23/12/2026; diseño aprobado por el propietario)

`views/seguro-incluido.js`: «¿Está ya en la previsión?», dentro de cada seguro del mapa anual de pagos grandes (Plan › Previsión). Se descarga con su motor
al pintar un mapa que tenga seguros, así que no pesa al abrir Hoy. Guarda en `scenarioSettings.vencimientoVinculos`, que va en la copia y en la nube.
No cambia la previsión. Desde el 24/12 sí decide el total del mapa (más abajo).

**Importe.** Se compara la prima con el importe del **plan**. La previsión le suma la inflación y el escenario activo: comparada con ella, una prima igual al
plan nunca coincidiría. Sigue sin haber tolerancia.

**Límites.** El mapa solo enseña seguros desde el importe mínimo elegido (300 € o más).

## El total del mapa anual (24/12/2026; el propietario dijo que sí a corregirlo)

- Lo confirmado en «¿Está ya en la previsión?» decide qué partida es cada seguro. El parecido de nombre o importe solo se usa en lo que no está confirmado.
- Cada seguro, objetivo o cargo periódico se une con **una sola** partida, la que más se le parece (salvo las partes de un mismo pago: reglas más abajo). Antes un seguro absorbía varias y el total se quedaba corto.
- La frase distingue lo confirmado («Es «X», como confirmasteis») de lo supuesto («Parece el mismo pago que «X»… Si fueran dos pagos, el total se quedaría corto»).
- También cambia «De verdad libre», que usa el mismo mapa: un seguro confirmado ya no se resta como si faltara en el plan.

**«Son dos pagos distintos»** (pendiente de aprobación visual). Si el mapa une dos pagos por parecido y no son el mismo, se dice ahí mismo y se cuentan los dos, este año y los siguientes. Se guarda
en `scenarioSettings.pagosDistintos`, va en la copia y en la nube, y se vuelve atrás en el mismo sitio. Lo confirmado en «¿Está ya en la previsión?» manda. No cambia el plan ni la previsión; sí el total
del mapa y «De verdad libre». **Límite:** no se ofrece para un cargo «cada N meses» ni para un seguro antiguo sin identificador propio.

## Al año siguiente (24/12/2026; pendiente de aprobación visual)

El vínculo es de un mes, así que cada año hay que confirmarlo. Ahora la tarjeta recuerda qué pago fue la última vez y lo propone: «Sí, es el mismo» o «Elegir otro». **Contrato A sin cambios:** proponer
no confirma, y el toque pasa por las mismas comprobaciones. La cuenta propuesta es la del último cargo; sin cargos, la que se confirmó entonces. No se ofrece si el importe no coincide al céntimo (y dice
las dos cifras), si el último día hubo cargos de dos cuentas, si la partida tiene varios pagos ese mes o si después se dijo que son dos pagos.

**Propuesta: dar por cerradas las otras dos piezas de PV-8.** Un objetivo es una meta de ahorro, no un cargo: no hay pago previsto que confirmar. Un cargo «cada N meses» ya dice cuánto falta en el plan de
su mes, y no tiene un identificador estable con el que guardar una confirmación. Lo decide el propietario.

## Decisiones abiertas (propietario)

- ~~Diseño del total corregido del mapa anual~~: aprobado por el propietario el 24/12/2026, con capturas (#936).
- Aprobación visual de cualquier cambio de producto de PV-8.

## Pruebas

`tests/pv8-vinculo.test.cjs`, `tests/pv8-vencimientos-diagnostico.{test,spec}.cjs` y `tests/pv8-trazado-datos.{test,spec}.cjs`. Las de falsos positivos describen el comportamiento actual,
no lo aprueban: al corregirlo tendrán que cambiar.

**Reglas del mapa tras la revisión independiente (24/12/2026).** (1) Una confirmación solo une si el importe del seguro y el de la partida coinciden al céntimo: si uno
cambia después, se cuentan los dos y la tarjeta avisa. (2) Por nombre, varias partidas pueden ser partes de un pago mientras no sumen más que él. (3) Por importe, una
sola. (4) A igual parecido, la partida es del seguro antes que de un objetivo. (5) También vale una partida confirmada de un bloque que el mapa no enseña (variables,
financiaciones). (6) Un seguro sin prima, o por debajo del mínimo del mapa, no esconde la partida de su
mismo nombre. **Límite:** si un cargo periódico u objetivo casa por nombre y el seguro solo por importe, la partida es del primero y «De verdad libre» resta el seguro
hasta que se confirme. El asesor de renovación se descarga con Análisis para compensar el peso.
