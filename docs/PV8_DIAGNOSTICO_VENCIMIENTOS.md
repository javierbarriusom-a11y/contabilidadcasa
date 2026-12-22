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
| `dedupe` | Un solo seguro puede absorber varias partidas: 400 € en vez de 1.200 €. |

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

## Decisiones abiertas (propietario)

- Corregir el total del mapa anual, que cambia una cifra visible.
- Aprobación visual de cualquier cambio de producto de PV-8.

## Pruebas

`tests/pv8-vencimientos-diagnostico.test.cjs` y `tests/pv8-vencimientos-diagnostico.spec.cjs`. Las de falsos positivos describen el comportamiento actual,
no lo aprueban: al corregirlo tendrán que cambiar.
