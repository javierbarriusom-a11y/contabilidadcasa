# Pulso de saldos: un saldo declarado ausente no es 0 (H9 en la interfaz) · 20/12/2026

> Diagnóstico original de #897. El apartado 6 recoge la solución posterior.

Rama `claude/pulso-saldo-ausente`, autorizada por Codex en #854/#896. **Depende de #896** (`claude/h9-declarado-nulo`, `knownBalance`): la
rama integra esa rama con un merge; si #896 se fusiona antes, ese merge desaparece solo. Nada de esto está fusionado.

Decisión de Codex (literal): «Examina primero la carga y normalización del estado. Limita el cambio a la lectura para el Pulso, conserva los
cálculos compartidos, opciones y datos guardados. Prueba desde un estado sintético incompleto, con y sin extracto, cero explícito, fechas
iguales, una sola cuenta ausente, modo manual y automático, recarga y cero escrituras por consulta. Documenta si algún paso anterior pierde la
distinción. No infieras un saldo declarado de un reparto calculado.»

## 1. Dónde se pierde la distinción ausente / cero (hallazgo principal)

La premisa del encargo era que `accountBalancesFromState` convierte un `caixaBalance` nulo en 0 justo antes del Pulso. Es cierto en su
código (`Number.isFinite(Number(null))` es `true`), pero **en la app el estado ya no llega nulo a ese punto**: la ausencia se pierde antes, al
arrancar, y **se guarda**. Recorrido (líneas de `app.js` en esta rama):

| Paso | Dónde | Qué hace con un saldo ausente |
|---|---|---|
| 1. Carga | `loadLocalState` (≈2645) → `applyPersistedPayload` (2079) | Lee `balanceSettings` tal cual: `manualCaixaBalance: null` sigue siendo `null`. **Aquí aún se distingue.** |
| 2. Normalización al pintar | `writeControls` (6383; llamado desde `refreshFromPersistedState` 4603 y el arranque 30765), rama «Real manual» (≈6389-6394) | `setStateAccountBalances({ caixa: manualCaixaBalance ?? (manualInitialCash ?? initialCash ?? base.total) − (manualMediolanumBalance ?? base.mediolanum), … })`: un `null`/ausente se rellena con el **reparto «total − la otra cuenta»** (o con los saldos de la base de datos si falta todo). Un `""` no lo coge `??` y `round2("")` da **0**. **Aquí se pierde.** |
| 3. Lectura de controles | `render` (30689) → `readStateFromControls` (6361) | En «Auto» recalcula el reparto del plan (`applyAutomaticAccountBalances`, 6308); en «Manual» rellena lo no finito con `initialCash − ahorro`. |
| 4. Guardado | `readStateFromControls` → `saveBalanceSettings` (3761) | En «Manual» guarda `state.caixaBalance` (ya el reparto o el 0) como `manualCaixaBalance`; en «Auto», `balanceSettings.manualCaixaBalance ?? state.caixaBalance` guarda **el reparto del plan como saldo manual**. Se escribe en `localStorage` (y se encola a la nube). **La pérdida queda persistida en la primera carga.** |
| 5. Lectura compartida | `accountBalancesFromState` (6286) | `Number(null)` → 0 (cierto, pero solo alcanzable si el estado llega incompleto en memoria). |
| 6. Pulso | `balancePulseAccounts` (6431) → `knownBalance` (canonical-balance-pulse.js, #896) | Desde #896, el motor ya distingue; faltaba que le llegara la ausencia. |

Comprobado en el navegador (sonda e2e desechable, demo ficticia, `localStorage` sembrado antes de cargar, Control financiero a 1280 px):

| `balanceSettings` sembrado | Guardado tras la primera carga | Control enseña |
|---|---|---|
| manual, `manualCaixaBalance: null`, Mediolanum 500, total 3.000 | `manualCaixaBalance: 2500` | CaixaBank «2.500,00 € · Saldo declarado · 10 dic» (reparto presentado como declarado) |
| manual, `manualCaixaBalance: ""`, Mediolanum 500, total 3.000 | `manualCaixaBalance: 0`, **`manualInitialCash: 500`** | «0,00 € · Saldo declarado» |
| manual, todo `null` o sin claves | 7.200 / 1.800 (saldos de la base de la demo) | ambos como «Saldo declarado · 10 dic» |
| manual, `manualCaixaBalance: 0` (cero escrito) | 0 | «0,00 € · Saldo declarado · 10 dic» (correcto) |
| auto, `manualCaixaBalance: null` | `manualCaixaBalance: 4730` (el reparto del plan pasa a ser el saldo «manual») | «4.730,00 € · sin fecha» (H8) |

Consecuencia: **una lectura solo para el Pulso no puede recuperar una ausencia guardada**; tras la primera carga ya no existe ni en memoria ni
en el almacenamiento. Arreglarlo exige tocar `writeControls` y `saveBalanceSettings` (ruta compartida que alimenta la previsión, el cierre y
la nube, y que hoy *reescribe* lo guardado al arrancar). Codex lo dejó fuera de esta PR; queda **abierto** y es su decisión. Propuesta, sin
construir: que la carga no rellene ni guarde un `manual*` ausente (el estado de cálculo puede seguir llevando el reparto para la previsión,
pero `balanceSettings` conservaría `null` y el Pulso lo leería como ausente), con su prueba de recarga.

## 2. Qué cambia en esta PR (solo la lectura del Pulso)

- **`accountBalancesForPulse()`** (registrar-ui.js, el fichero del Pulso; cargado antes de `app.js`, fuera de su techo). Solo lee:
  - «Real manual»: cada cuenta es su número (un 0 escrito, también `"0"`, sigue siendo 0) o **`null`** si está ausente (`null`,
    `undefined`, `""`, espacios, `NaN`, `Infinity`, texto). Nunca el reparto «total − la otra cuenta» (no se infiere un declarado de un
    reparto).
  - «Auto por fecha»: los importes de `accountBalancesFromState()` con `estimado: true`.
- **`balancePulseAccounts`** (app.js, +1 línea) usa esa lectura (con `accountBalancesFromState` de reserva si registrar-ui.js no cargara)
  y, si la lectura es `estimado` y `knownBalance` devolvió «declarado», lo rotula **`source: "estimado"`**.
- **No cambian** `accountBalancesFromState`, `writeControls`, `readStateFromControls`, `saveBalanceSettings`, ninguna opción ni dato
  guardado. Cero escrituras al consultar.
- Versiones: `app.js?v=20261220f4f2synch9p` (huella en `docs/gobierno/huella-app.json`) y `registrar-ui.js?v=20261212n135ch9p`.

## 3. Decisión para «Auto por fecha»

En «Auto por fecha» el saldo por cuenta **es un reparto calculado** (`projectedAccountBalancesForStartIndex`, guardado en el estado por
`applyAutomaticAccountBalances`): no es un declarado. Decisión: **se sigue enseñando como estimación, pero ya no se etiqueta como
declarado** (`source: "estimado"`, sin fecha); si hay extracto, manda el extracto (como antes, por no tener fecha).

Por qué no «Sin saldo» en «Auto»: el Repaso semanal (views/repaso-v2.js) ofrece «Coincide» sobre esa estimación («estimado hoy») y Control la
enseña rotulada «sin fecha» (H8). Convertirla en `null` quitaría esa acción del Repaso: eliminar una función necesita al propietario. Con
`estimado` no cambia nada visible (Control: sin rótulo de origen, «sin fecha»; Repaso: «estimado hoy»; Registrar: en «Auto» el Pulso ya dice
que no hay nada que confirmar), pero el modelo deja de llamar «declarado» a un reparto. Si Codex prefiere «Sin saldo» también en «Auto», es un
cambio de una línea en `accountBalancesForPulse` más su prueba.

## 4. Dónde se ve el Pulso

- **Control financiero** (`#control-cuentas`, `previsionControlCuentas` en views/prevision-v2.js): «Sin saldo · Actualiza el saldo o importa un
  extracto» / importe · «Saldo declarado · fecha» / «Extracto · fecha» / «sin fecha». Es donde se prueba (390 y 1440 px).
- **Registrar › Saldo de cuentas** (registrar-ui.js, `renderHtml` del motor): con `value: null`, «Aún no hay ningún saldo de esta cuenta:
  escríbelo» y sin «Coincide» (ya lo cubría `nd1-pulso-saldos`).
- **Repaso semanal**, paso de saldos (views/repaso-v2.js): con `null`, «sin dato», «—» y «Coincide» desactivado.
- Hoy no lo usa (Hoy lee `accountBalancesFromState` para su cifra; fuera de alcance).

## 5. Pruebas

- `tests/pulso-saldo-ausente.test.cjs` (13): una sola cuenta ausente; `undefined`/`""`/espacios/`NaN`/texto/`Infinity` ausentes; ausente +
  extracto anterior, igual y posterior; 0 y `"0"` y negativo; fechas iguales (gana el declarado, regla vigente de `knownBalance`) y extracto
  posterior; las dos ausentes (no los saldos de la base); «Auto» estimado y con extracto; el estado no cambia al consultar (sin
  `localStorage` en el contexto); `accountBalancesFromState` sigue igual.
- `tests/pulso-saldo-ausente.spec.cjs` (e2e, 3): estado sembrado en `localStorage` antes de cargar; a 390 y 1440 px en «Real manual»: cero
  explícito, una cuenta ausente, ausente + extracto, fechas iguales, cero escrituras al consultar (helper `escrituras-almacenamiento.cjs`),
  letra ≥ 11 px, sin desborde y recarga; «Auto por fecha» con y sin extracto, cero escrituras y recarga. **La ausencia se pone en el estado en
  memoria** y Control se repinta por su propia vía (cambiar `hidden` de la vista, sin `render()`), porque una ausencia guardada no sobrevive a
  la carga (§1). Sin el cambio (main + #896) fallan las tres e2e («0,00 € · Saldo declarado» en vez de «Sin saldo»; `declarado` en vez de
  `estimado` en «Auto») y el fichero unitario.

## 6. Cierre del 21 de diciembre

La previsión conserva su reparto numérico. Para saber si se declaró una cifra, el Pulso y Registrar comprueban también la presencia del dato en los ajustes. En manual se mantiene el campo vacío y se da prioridad al extracto cuando falta el declarado. En Auto, Control identifica la estimación sin fecha y Repaso conserva «Coincide».

La lectura de controles omite el guardado de ajustes incompletos. Una edición explícita conserva la ausencia en la otra cuenta. Las pruebas de navegador cubren arranque desde almacenamiento, recarga, edición independiente y cero. Las unitarias cubren también la ausencia del lector de Registrar. No hay migración ni reconstrucción de saldos ya guardados como números.
