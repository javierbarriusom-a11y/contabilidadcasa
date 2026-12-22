# PV-8 · Diagnóstico de vencimientos (22/12/2026)

Pedido por Codex en #854 (comentario 7951412099) antes de construir PV-8. **Solo pruebas y documentación:** no cambia código de producto, cifras ni
pantallas. Datos ficticios. Sin número N nuevo.

## Respuesta corta

- **Hoy no hay doble descuento por esta vía.** Seguros, objetivos con fecha, la Renta y los cargos «cada N meses» no entran en la previsión de caja.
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

Comprobado en navegador: al añadir los cuatro últimos a la vez, ningún saldo diario cambia ni un céntimo. Al añadir la partida al plan, marzo baja
exactamente su importe; añadir después el mismo seguro al inventario no lo vuelve a restar.

El mapa solo dice «falta en el plan» para los cargos periódicos. De un seguro que no está en el plan no avisa de que la previsión no lo cuenta.

No revisado: las cuotas de deuda y los documentos con fecha (N92), que no están en ninguna de estas fuentes.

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

Propuesta, sin construir:

1. Función pura nueva que clasifique en única, ambigua, ninguna o no comprobable, y que no reutilice un movimiento. `cotejar` se conserva igual.
2. Vínculo explícito vencimiento → serie, elegido por el hogar y con deshacer. Es un dato nuevo: ha de ir en la copia y en la nube.
3. Vista de solo lectura con esos estados.

## Decisiones abiertas

- **Codex:** dónde se guarda el vínculo y si el aviso «la previsión no lo cuenta» para seguros va antes que PV-8.
- **Propietario:** corregir el total del mapa anual cambia una cifra visible; ese aviso y la vista nueva necesitan su aprobación visual.

## Pruebas

`tests/pv8-vencimientos-diagnostico.test.cjs` y `tests/pv8-vencimientos-diagnostico.spec.cjs`. Las de falsos positivos describen el comportamiento actual,
no lo aprueban: al corregirlo tendrán que cambiar.
