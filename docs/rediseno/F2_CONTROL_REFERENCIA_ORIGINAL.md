# F2 · Referencia original congelada en Control financiero

- **Fecha:** 20/12/2026. Rama `claude/control-referencia-congelada`. Pendiente de revisión de Codex.
- **Decisión del propietario (transmitida por Codex, literal):** «El presupuesto original queda congelado por mes para resultado, saldo máximo y saldo mínimo. Claude, incorpora este criterio a la matriz y a las pruebas. Separa original, previsión vigente y real con su cobertura. Editar el plan, registrar movimientos o recalcular meses posteriores debe conservar la referencia incluso tras recargar. Si falta el original, indica «Sin referencia» y deja la desviación sin calcular. Evita reconstruirlo desde el plan actual. Prueba sintética de aceptación con resultado original +250, revisado +180 y real cerrado +200. La desviación frente al original debe seguir siendo −50. Comprueba también que los dos extremos originales permanecen intactos.»
- **Datos:** solo sintéticos en pruebas y capturas. Ningún dato del hogar se ha leído ni copiado.
- **Matriz:** `docs/rediseno/F2_MATRIZ_CONTROL_EXCEL.md`, filas 19-22 y §8.

## 1. Qué había y por qué no sirve

| Almacén existente | Qué guarda | Por qué no es el original |
|---|---|---|
| `prevision-v2-fotos` (FX-40) | Una foto ligera de la trayectoria diaria por visita, en este dispositivo | Se rehace cada día y no viaja en la copia; no guarda resultado, máximo ni mínimo por mes |
| `forecast-bridge-snapshots` (WP-43) | La previsión a 31/12 congelada **en cada cierre firmado** | Se captura al cerrar un mes, no antes de empezarlo; sin máximo ni mínimo por mes |
| `pvc6-forecast-snapshots` (PVC6) | El registro de supuestos en cada cierre firmado | Supuestos, no cifras del mes; también al cerrar |
| `cierre-aprendizaje`, `cierre-report-archive`, `month-close-balances` | Previsto frente a real, informe y saldos **al firmar el cierre** | Llegan después del mes |
| `liquidity-backtest` (WP-12) | Liquidez prevista a fin de mes, los días 1 y 15 | Solo el cierre del mes, no el resultado ni los extremos |

Ninguno es «el presupuesto del mes antes de empezarlo» con las tres cifras. Se crea un almacén mínimo nuevo.

## 2. Almacén `control-referencia-original`

- **Clave:** `storageKey("control-referencia-original")` (`control-referencia-original:<libro>`, como todos los almacenes por hogar).
- **Copia y nube:** una línea en `BACKUP_LOCAL_STORES` (`app.js`), así que viaja en la copia completa y en la sincronización, y `tests/arq6-copia-completa.test.cjs` lo clasifica. Para no superar el techo de líneas de `app.js` (ARQ-4, estaba justo en 32.155), `previsionMetric` (20 líneas) pasa **sin cambios** de `app.js` a `partidas-ui.js` (cargado antes que `app.js`, mismo ámbito global y en `FICHEROS_APP` de las pruebas). Es el único cambio de `app.js`.
- **Forma:**

```json
{ "esquema": "control-referencia-original/v1",
  "meses": { "2027-01": { "resultado": 250, "ingresos": 1000, "gastos": 750, "maximo": 2250, "minimo": 1400,
                          "capturadoEl": "2026-12-10T08:00:00.000Z", "origen": "plan guardado (sin borradores ni reales)",
                          "disparador": "arranque" } } }
```

- **Cifras capturadas:**
  - **Resultado** = ingresos − gastos previstos de las partidas del **plan guardado** del mes (`planningSectionsForMonth` + `plannedValueForVisualRow`): la misma definición que «Resultado del mes · ingresos − gastos» de Plan (cuadro de mandos). Sin borradores (son de la sesión) y sin reales.
  - **Saldo máximo y saldo mínimo** = `previsionMetric` sobre la fila del mes de la simulación mensual **solo con el plan** (`lastPlannedSimulation`, `useActuals: false`): las mismas «Saldo máximo» y «Mínimo» de la tabla mensual de la previsión.
- **Cuándo se captura (una vez por mes):**
  1. **Al arrancar** (`previsionV2Init` → `previsionControlReferenciaAlArrancar`): cada 500 ms, hasta 40 s, espera a que exista la simulación y, si hay sesión, a que haya llegado la nube (`remoteLoadPromise` vacío y `remoteLoadedUserId === remoteUser.id`). Así los meses futuros quedan congelados antes de que nadie abra Plan · Mes.
  2. **Cada vez que se pinta Control** (`previsionControlInit` → `pintar`), por si un mes nuevo ha entrado en el horizonte.
- **Qué meses:** solo los **posteriores al mes de hoy** que estén en el plan y en la simulación. El mes en curso y los pasados **no se capturan nunca**: su plan ya pudo editarse, y congelarlo hoy sería reconstruir el original desde el plan actual. Por eso, al estrenarse esto, diciembre de 2026 queda «Sin referencia» y enero de 2027 es el primer mes con original.
- **Nunca se sobrescribe:** `previsionControlReferenciaAnade` (pura) solo añade meses ausentes. Editar el plan, registrar reales o recalcular cambian la previsión vigente y el real, no el almacén.
- **Escritura** (`previsionControlReferenciaEscribe`; ajustada el 20/12 tras el CI de 08596f93, ver §2 ter):
  - **Con sesión** (`remoteUser` y `supabaseClient`), con `storageSet()`, el camino normal de los almacenes de la copia: reconoce la clave (`isBackupLocalStoreKey`) y programa la subida (`scheduleLocalStoreSync` → `queueRemoteSave` a los 900 ms, agrupada). Así la captura llega a la nube.
  - **Sin sesión** se escribe solo la clave, sin programar nada: no hay nube a la que subir y `queueRemoteSave` solo haría un guardado completo del estado (`saveLocalSnapshot`: motores, escenario, salud) mientras el hogar solo mira. La referencia queda en el navegador y viaja en el siguiente guardado (`backupLocalStoresPayload`) o, al iniciar sesión, por la fusión: si la nube trae este almacén con menos meses, conserva los locales y programa la subida; si no lo trae, el local no se toca.
  - Con la sesión a medio cargar no se escribe nada.
  - **Un almacén que existe pero no es de este esquema** (ilegible, o de otra forma, por ejemplo restaurado así de una copia) **no se sobrescribe**: la captura no hace nada y Control dice «Sin referencia». No se pisan datos que no se entienden.

## 2 bis. Sincronización y copias: qué copia prevalece (revisión de Codex del 20/12 sobre 77422ed7)

**Cómo funcionaba.** Todos los almacenes de `BACKUP_LOCAL_STORES` viajan en `appStatePayload().localStores`. Al llegar la nube (`loadRemoteStateOnce` → `applyPersistedPayload`) o al restaurar una copia (fichero, nube, recuperación al arrancar, deshacer importación: todos pasan por `applyPersistedPayload`, la única llamada a `restoreBackupLocalStores`), cada almacén que trae el entrante **sustituye entero** al local; el local anterior se guarda una sola vez con `:antes-de-sincronizar`. Un almacén que el entrante no trae no se toca. La subida nunca pisa una nube más nueva: la cola exige la cabecera remota conocida (`REMOTE_WRITE_CONFLICT`) y, con cambios pendientes y otra revisión en la nube, la recuperación al arrancar no ofrece «reanudar».

**El problema, demostrado** (`tests/f2-control-referencia-sincronizacion.test.cjs`, primera prueba, con la política general sola): un dispositivo que congeló enero y febrero sin sesión y luego recibe una nube que solo tiene otro enero se queda **sin febrero** y con el enero de la nube, sin aviso (solo el rastro único `:antes-de-sincronizar`). Es pérdida y sustitución silenciosas de referencias válidas del mismo hogar.

**Regla elegida, solo para este almacén** (la política general de los demás no cambia; lo comprueba la prueba (b)):

1. **Unión por mes.** Nunca se quita un mes congelado: ni la nube ni una copia anterior (con menos meses o sin el almacén) lo borran.
2. **Mismo mes en los dos lados: prevalece la captura más antigua** (`capturadoEl`): la primera congelada es la que se hizo antes de empezar el mes con el plan de entonces. A igual fecha, la de firma menor (determinista).
3. **Si difieren en alguna cifra, se registra el conflicto** en el mismo almacén (`conflictos: [{ mes, conservado, descartado, detectadoEl }]`, con la captura descartada entera). Un conflicto detectado por los dos dispositivos se guarda una vez (la detección más antigua). Control lo dice en el bloque Original: «Al sincronizar llegó otra captura de este mes (del <fecha>); se conserva la primera congelada y la otra queda guardada en el registro.»
4. Si la fusión conserva algo que el entrante no traía, **se programa una subida** (una, al terminar de aplicar), y la nube queda con la unión. Si el entrante ya lo contiene todo, se guarda tal cual y no sube nada.
5. **Solo se fusiona un entrante de este esquema** (objeto con `esquema: "control-referencia-original/v1"`). Si lo que llega es JSON válido de otra forma (el marcador de QA-1) u otro esquema, rige la política general: se guarda tal cual y lo local queda una vez en `:antes-de-sincronizar`. Si lo que llega es **ilegible** y aquí hay una referencia válida de este esquema, se conserva la local sin escribir nada y la próxima subida la lleva; ilegible sin referencia local válida, política general (regla final del 20/12, ver §2 ter). Sin nada local válido, se guarda lo que llega; si la fusión fallara, la política de siempre.
6. **Hogares:** la clave lleva el libro (`storageKey` → `control-referencia-original:<libro>`) y la restauración se hace después de sustituir `baseData`, así que solo se fusiona con la referencia del mismo hogar.

La fusión es conmutativa: dos dispositivos que fusionan en cualquier orden acaban con el mismo almacén (probado).

**Dónde.** La regla vive en `views/prevision-v2.js` (`previsionControlReferenciaFusiona`, pura, y `previsionControlReferenciaFusionaTexto`), que la registra en `globalThis.backupLocalStoreMerges["control-referencia-original"]`; la vista se carga antes que `app.js`. En `app.js`, `restoreBackupLocalStores` consulta ese registro por almacén y, si la fusión conservó algo local, llama a `scheduleLocalStoreSync()` al terminar (+6 líneas: 32.141 de 32.155, dentro del techo de ARQ-4). Ningún otro almacén declara fusión.

**Casos probados** (datos sintéticos; unitarias con las funciones reales de guardado y restauración de `app.js` y la vista entera, y una e2e en la página real):

| Caso | Resultado |
|---|---|
| Política general sola (sin la fusión) | Febrero se pierde y enero se sustituye: el problema existía |
| (a) Nube con enero del 1/12; dispositivo desactualizado con enero del 10/12 y febrero | Enero = el del 1/12; febrero conservado; un conflicto con el del 10/12 entero; una subida; la nube queda con enero (1/12) y febrero |
| (a, al revés) La captura más antigua es la del dispositivo | Se queda la suya; el otro dispositivo, al recibir la nube, converge al mismo almacén y registra la suya como descartada |
| Misma captura en los dos lados; fusionar otra vez | Sin conflicto ni subida; el registro no se duplica |
| (b) Copia anterior sin el almacén, sin `localStores` o con menos meses | Referencias intactas (sin el almacén, ni un carácter); con menos meses, la unión. `fiscal-data` sigue sustituyéndose entero |
| Sin nada local / entrante de otra forma u otro esquema / ilegible sin referencia local válida | Se guarda lo que llega sin subir / se guarda tal cual (política general), con el local en `:antes-de-sincronizar` |
| Entrante ilegible con referencia local válida (nube o copia, recarga, hogares) | Ver §2 ter, regla final: se conserva la local, nada se escribe, la subida lleva lo local |
| Captura sobre un almacén que no es de este esquema | No lo toca; vacío o de este esquema, captura |
| (c) Recarga tras sincronizar | Mismos meses y conflictos; la nube otra vez no cambia nada ni sube; una captura nueva conserva el registro |
| (d) Dos hogares en el mismo navegador | El otro hogar, intacto; nada suyo entra en este |
| (e) La captura con sesión | Escribe con `storageSet`, programa una subida y la nube recibe los meses; sin cambios, sin subida |
| (e) La captura sin sesión | Escribe la clave sin programar nada (ningún guardado completo); al iniciar sesión con una nube con menos meses, la fusión los conserva y sube una vez; con una nube sin el almacén, el local intacto y en el siguiente guardado |
| e2e, página real a 390 px | La nube sintética con un enero anterior: prevalece, febrero sigue, una subida tras aplicar (ninguna durante), aviso de conflicto en Control, todo igual tras recargar, sin desborde ni errores |


## 2 ter. Ajuste tras el CI de 08596f93 (20/12): copia completa y «mirar no guarda»

El CI de 08596f93 falló en dos pruebas existentes de `tests/qa1-flujos-completos.spec.cjs` (no se tocan). Las dos se reprodujeron en local antes de cambiar nada.

1. **«QA-1 · copia de seguridad completa»** siembra cada almacén de `BACKUP_LOCAL_STORES` con un marcador (una lista, no nuestro esquema), descarga la copia, borra el navegador y restaura. Al recargar, la captura de arranque ya había escrito un almacén de este esquema; al restaurar, la fusión trataba el marcador como un almacén sin meses y se quedaba lo local, así que la copia no devolvía el almacén. **Contrato:** restaurar una copia completa devuelve el almacén tal cual venía. **Arreglo:** la fusión solo se aplica a un entrante de este esquema; lo demás sigue la política general (sustituir tal cual). Además, la captura ya no escribe sobre un almacén que existe y no es de este esquema; si no, el siguiente pintado de Control habría vuelto a pisar lo restaurado.
2. **«WP-45 · frescura y cola de tareas de datos … sin hacer nada ni guardar»** compara una foto de `localStorage` antes y después de usar Registrar › Saldos. Con la CPU ralentizada ×4 (como un CI lento) aparecían escritas `canonicalDailyEngineV1`, `canonicalEngineV1`, `canonicalDecisionsV1`, `canonicalLedgerV1`, `scenarioSettings` y `finance-e18-local-health`: la captura de arranque, ya con `storageSet`, programaba `scheduleLocalStoreSync` y, 900 ms después, `queueRemoteSave` → `saveLocalSnapshot` guardaba todo el estado dentro de la ventana de la prueba. Sin sesión ese guardado no sube nada. **Arreglo:** sin sesión, la captura escribe solo su clave; con sesión, sigue por `storageSet` y sube. Con el arreglo, la misma sonda no cambia ninguna clave.

**Lo que se mantiene de la revisión de Codex:** unión por mes con la captura más antigua y registro de conflictos para cualquier entrante de este esquema (nube o copia); con sesión, la captura sube; hogares separados por la clave; los demás almacenes con su política general. **Lo que cambia:** (a) un entrante ilegible o de otra forma ya no conserva lo local: lo sustituye (con el rastro `:antes-de-sincronizar`), como en todos los almacenes; (b) sin sesión, la captura no programa la subida; (c) la captura no sobrescribe un almacén que no entiende.

**Regla final (revisión de Codex del 20/12 sobre 5d39f5c7, alternativa prudente).** Literal: «En previsionControlReferenciaFusionaTexto distingue JSON ilegible de JSON válido de otra forma antes del retorno de entrante. Si el entrante es ilegible y existe referencia local válida del mismo hogar, consérvala sin sobrescribirla ni propagar el dato corrupto. Mantén la política general para el marcador válido de QA-1 y la fusión por mes para datos reconocidos.» Sustituye el punto (a) de arriba solo para lo ilegible:

| Entrante | Local | Resultado |
|---|---|---|
| Ilegible (no es JSON: roto, truncado, vacío) | Referencia válida de este esquema (la clave lleva el libro: del mismo hogar) | **Se conserva la local**: no se escribe nada (ni el corrupto ni el rastro `:antes-de-sincronizar`); como el valor devuelto difiere del que llegó, `restoreBackupLocalStores` programa una subida al terminar y **la nube recibe lo local válido**, nunca lo ilegible |
| Ilegible | Nada, ilegible, otra forma u otro esquema | Política general: se guarda tal cual (no hay referencia válida que proteger) |
| JSON válido de otra forma (marcador de QA-1) u otro esquema | Cualquiera | Política general: se guarda tal cual, lo local una vez en `:antes-de-sincronizar`, sin subida |
| Este esquema | Con meses | Fusión por mes (§2 bis) |
| Sin el almacén (copia antigua) | Cualquiera | No se toca |

Implementación: `previsionControlReferenciaIlegible(texto)` (¿falla `JSON.parse`?) y una línea al principio de `previsionControlReferenciaFusionaTexto`; `app.js` sin cambios. Pruebas: `tests/f2-control-referencia-sincronizacion.test.cjs` (+4: nube corrupta con recarga, con cuatro formas de ilegible; copia corrupta con recarga, copia antigua sin el almacén y fusión posterior; sin referencia local válida y marcador de QA-1; aislamiento de hogares) y `tests/f2-control-referencia.spec.cjs` (+2 e2e en la página real: nube ilegible con subida de lo local y recarga; restauración de una copia con el almacén ilegible por el camino de Ajustes —`migrateBackupEnvelope` + `confirmStateRestore`, sin el selector de ficheros— y recarga).

## 3. Control: cuatro bloques del mes elegido

Bajo el selector y la línea de estado del mes, «Original, previsión vigente y real · <mes>», en bloques que se apilan a 390 px:

| Bloque | Resultado | Saldo máximo / mínimo | Rótulo |
|---|---|---|---|
| **Original** | El congelado | Los congelados, rotulados «simulado» | «Congelado el <fecha> · plan guardado, sin borradores ni reales», o «Sin referencia: este mes no se congeló antes de empezar» y «—» con «Sin referencia» en cada cifra; si hubo conflicto al sincronizar, lo dice (§2 bis) |
| **Previsión vigente** | Ingresos − gastos del plan guardado hoy | `previsionMetric` sobre `lastPlannedSimulation` hoy, rotulados «simulado»; «— · fuera de la simulación» si el mes ya no está en ella (anterior al saldo) | «Plan guardado hoy; los borradores entran al guardarlos» |
| **Real** | Σ real de ingresos − Σ real de gastos, **solo partidas con dato real**; «— · sin dato real» si no hay ninguna; con registro incompleto, «parcial: no es el resultado del mes» | «—» · «real: no disponible · la app no guarda el saldo diario real» | «N de M partidas con dato real · real cerrado / mes cerrado con registro incompleto / mes sin cerrar» (la cobertura de siempre). Con el mes cerrado e incompleto, además: «No es real cerrado: falta el dato real de <partidas, hasta seis por su nombre> y N más», con «(cancelada sin importe)» en las canceladas y la nota de H3 |
| **Desviación frente al original** | Ver §4 | Ver §4 | Cada cifra dice su base: «real − original», «previsión vigente − original», «sin referencia» o «sin dato con que comparar» |

Accesibilidad y presentación: reutiliza las tarjetas de Control (`control-cuentas.css`, borde y fondo de `agenda-saldos`); encabezados `h4` (XGO-01 solo cuenta h2 y h3: la superficie no cambia); cada bloque es una `section` con `aria-labelledby` y un `dl`; la base de cada desviación va en texto; letra ≥ 12 px; cifras con «€» en el mismo nodo, así que el ojo las tapa; el cambio de mes sigue anunciándose en `#controlEstado`. Si algo fallara al pintar el bloque, Control sigue con su tabla (`previsionControlReferenciaSeguro`).

## 4. Reglas de la desviación

`previsionControlReferenciaDesviacion(original, vigente, real)`, pura, por indicador:

1. Sin original → **sin calcular** («—», «sin referencia»). Nunca se usa el plan de hoy en su lugar.
2. Con **real cerrado** y cifra real → **real − original**.
3. Si no → **previsión vigente − original**.
4. Sin ninguna de las dos → «—», «sin dato con que comparar».

**Real cerrado** = mes cerrado (`isClosedMonthKey`: candado por fecha o cierre firmado) **y** todas sus partidas con dato real (se conservan el candado y la cobertura completa, revisión de Codex del 20/12). Cuando un mes cerrado no llega, el bloque Real nombra las partidas sin dato real que lo impiden (`previsionControlReal(...).faltan`), señalando las canceladas sin importe (H3). Es la interpretación más conservadora: un registro parcial no es el resultado del mes (la matriz ya lo dice: «con un registro parcial, la diferencia con el plan no es ahorro»). Como la app no guarda el saldo diario real, el máximo y el mínimo se comparan siempre con la previsión vigente; para un mes que ya ha salido de la simulación quedan sin calcular.

## 5. Discrepancias con lo vigente (para Codex y el propietario)

- **Dos «resultados» en la app.** Plan (cuadro de mandos, Registrar) llama resultado a ingresos − gastos de las partidas; la tabla mensual de la previsión llama «Resultado mes» a `netBeforeSaving` del motor (con los factores de ingreso y gasto, los proyectos y las liquidaciones de deuda, sin el ahorro), y su «Saldo máximo» es inicio + ese resultado. Se ha elegido el de Plan para el resultado porque es el único que se puede medir igual en original, vigente y real, mes a mes y también en meses ya fuera de la simulación. Consecuencia: el máximo original no tiene por qué ser inicio + resultado original. Si el propietario prefiere el del motor, basta con cambiar `previsionControlPlanGuardado` por `previsionMetric(fila).result` en la captura y en la vigente; el real seguiría sin poder calcularse fuera de la simulación.
- **Real cerrado sin firma.** Se exige el candado (cerrado), no la firma. Con firma obligatoria casi ningún mes tendría real cerrado.
- **Cancelados (H3).** Un cancelado sin importe cuenta como «sin dato real», así que un mes con un cancelado nunca llega a «real cerrado» y la desviación usa la vigente. Lo resolvería la decisión de H3.
- **Extremos reales.** No se inventan desde la simulación «activa» (que mezcla real y plan y depende de un saldo inicial estimado): quedan «—» con «real: no disponible»; los del original y la vigente se rotulan «simulado».
- **Arranque en un dispositivo desactualizado.** Si un dispositivo arranca sin sesión con un plan anterior al de la nube, congela con ese plan. Al llegar la nube se fusiona por mes (§2 bis): si la nube ya tenía ese mes congelado antes, prevalece el de la nube y el del dispositivo queda en el registro de conflictos; si el del dispositivo es anterior, prevalece el suyo. **Límite aceptado:** «la más antigua» puede ser la de un plan desactualizado si ese dispositivo capturó primero; la alternativa (prevalece la nube) perdería capturas legítimas de un dispositivo sin conexión. Lo decide el propietario si lo prefiere de otro modo; la descartada nunca se pierde.

## 6. Pruebas

- `tests/f2-control-referencia.test.cjs` (8, funciones reales de Control, Plan · Mes y `previsionMetric`): captura única y solo de meses futuros; no sobrescritura al editar, registrar y recalcular, y tras «recargar»; la función pura no toca meses con referencia, en curso, pasados ni incompletos; «Sin referencia» sin reconstrucción; **aceptación** (original +250, máximo 2.250, mínimo 1.400; revisado +180; real cerrado +200 → desviación **−50**, extremos originales intactos; máximo y mínimo frente a la vigente −170 y −220); sin real cerrado usa la vigente; la desviación pura; almacén en la copia y sin escritura con la sesión a medio cargar.
- `tests/f2-control-referencia.test.cjs`, tres más (11 en total): el mes cerrado e incompleto nombra la partida que falta y la cancelada sin importe (H3), y el aviso desaparece con todo registrado o con el mes abierto; con ocho partidas sin dato se nombran seis «y 2 más»; extremos «simulado» frente a «real: no disponible».
- `tests/f2-control-referencia-sincronizacion.test.cjs` (10): los casos de §2 bis.
- `tests/f2-control-referencia.spec.cjs`: una e2e más (5 en total), la sincronización en la página real a 390 px.
- `tests/f2-matriz-control.test.cjs`: una prueba más (21): los cuatro bloques y «Sin referencia» sin tocar la tabla de partidas.
- `tests/f2-control-referencia.spec.cjs` (e2e, 390 y 1440 px, 4 pruebas): captura al arrancar (enero sí, diciembre no); los cuatro bloques y la fecha de captura; la sección sintética que entra después baja la vigente 150 € y el original no se mueve; editar el plan desde Control (B a 60 € con «Guardar cambios» de Plan · Mes), anotar un real (como Registrar, con `saveExpenseActuals`), recalcular (`recomputeModelIfNeeded(true)`) y volver: original igual, vigente −160; recargar: original igual y la misma fecha; cifras ocultas; diciembre «Sin referencia» y «—»; dianas ≥ 44 px, letra ≥ 11 px, sin desborde ni errores de consola; axe sin violaciones con y sin referencia.

## 7. Lo no verificado

- La captura y la fusión con sesión de Supabase real (la espera a la nube y la «nube» se prueban con funciones y con `restoreBackupLocalStores` en la página, no con una cuenta).
- Safari/WebKit (las e2e corren en Chromium).
- La equivalencia con la hoja de referencia del hogar (no está en el repositorio).
