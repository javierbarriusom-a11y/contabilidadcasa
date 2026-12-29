# Apartar los datos al cambiar de cuenta: diseño

27/12/2026 · Claude Code. Parte del [diagnóstico](CUENTAS_AISLADAS_DIAGNOSTICO_2026-12-27.md). El propietario ha aprobado preparar la corrección que aparta sin borrar y que una cuenta nueva empiece vacía.
Revisado por Codex (#854, 8130520894). El núcleo está hecho (`cuenta-apartada.js`) y **la app no lo carga**. La conexión está por hacer.

## Idea

El dispositivo tiene un único sitio de trabajo, y su dueño consta. Si entra otra cuenta, lo del dueño anterior se aparta entero, se comprueba, se pone lo de quien entra y **la página se recarga**.

Recargar es lo que hace fiable el cambio. La app tiene decenas de variables en memoria, temporizadores y subidas en marcha; vaciarlos uno a uno dejaría siempre alguno. Una página nueva no hereda nada.

## Qué se aparta

**Todo lo de Finanzas Casa, menos una lista corta de preferencias del dispositivo.** El origen (`…github.io`) se comparte con otros sitios: lo que no se reconoce como nuestro no se lee, ni se copia, ni se quita. Para que un almacén nuevo no se escape por olvido, una prueba recorre el código y falla si una clave no está clasificada.

- **Se quedan:** tema y variante, ocultar cifras, atajos, el candado de «Solo mirar», si el almacén es persistente y las marcas de este mecanismo. La sesión de Supabase es una credencial: no se toca.
- **Se apartan** también el historial de cambios, las copias `:antes-de-sincronizar`, los borradores, las decisiones entre pestañas y los cálculos guardados.
- **La bandeja de pendientes** ya va por cuenta en IndexedDB. Su marca en `localStorage` se aparta con lo demás.
- **Los justificantes** (`finanzas-casa-private-v1`) no se mueven. Al conectar, abrirlos, descargarlos y exportarlos comprobará la cuenta y el libro, no solo el identificador.

## Quién es el dueño

Una marca nueva, `dueno-del-dispositivo`, con la cuenta. Si falta (versiones anteriores), vale la de `pestana-copia` (#971).

| Dueño que consta | Entra | Qué pasa |
|---|---|---|
| A | A | Nada: como hoy |
| A | B, sin nada apartado | Se aparta lo de A. B empieza como en un dispositivo nuevo y carga su nube |
| A | B, con lo suyo apartado | Se aparta lo de A y se repone lo de B. Su nube y sus pendientes se resuelven como al reabrir la app |
| A | Nadie (sesión cerrada) | Bloquear sin borrar. Volver a entrar para ver los datos |
| Consta que se hizo sin cuenta | Cualquiera | Como hoy: pasa a la primera que entra |
| No se sabe | Cualquiera | Se aparta sin asignarlo a nadie. Ni se enseña ni se sube. Recuperarlo será una acción explícita |

Al volver A no hace falta una pantalla nueva para sus cambios sin subir: vuelve a tener su copia y su bandeja, y la recuperación que ya existe pregunta.

## Pasos y qué pasa si se corta

Bajo el mismo turno exclusivo entre pestañas que usa la restauración de copias (`FinanceImportarAparte.exclusiva`).

| Paso | Si se corta aquí |
|---|---|
| 0. Tapar la app y anotar `cambio-de-cuenta: A→B` | Al abrir sigue tapada y se empieza de nuevo |
| 1. Escribir lo de A en IndexedDB, en una transacción | No se ha tocado nada de A. Se repite |
| 2. Releerlo y comparar clave a clave, también con `localStorage` por si otra pestaña escribió | Igual |
| 3. Anotar `apartado`: desde aquí lo de A está a salvo | Se completa hacia delante |
| 4. Quitar lo de A, poner lo de B si lo tenía, y su dueño | Se repite entero: es la misma operación, da igual cuántas veces |
| 5. Quitar la anotación y recargar | Se quita al abrir |

- **No cabe o falla IndexedDB:** no se pasa del paso 2. Lo de A sigue intacto y **tapado**: B no lo ve, no se carga ni se sube nada. Puede reintentar o salir.
- **El dueño es el que consta en el dispositivo.** Quien llama no puede cambiarlo: si dice otro, no se hace nada. Si aún no consta, solo vale lo que confirme `pestana-copia`.
- **Antes de quitar o poner nada** tienen que cuadrar la marca, el diario, el dueño, lo apartado y lo que se va a reponer, con el inventario de libros y claves de cada copia. Si algo no cuadra, se para sin enseñar ni tocar nada.
- **Lo apartado no caduca.** Al volver A se pone en su sitio, se comprueba, y solo entonces deja de estar apartado: se mueve, no se borra.
- **Una pestaña atrasada que escriba después del paso 3** no pierde lo suyo: se guarda aparte, con lo de A, y B no lo ve. No se repone solo.
- **Si entretanto entra C**, el cambio a B se termina y se avisa de que no se puede destapar: después se hace el de B a C.
- La anotación se escribe antes de pedir la sesión, y al abrir se mira **antes de leer ningún dato**. Así una página cerrada a mitad no enseña lo de A a B. Lo mismo si se llega con el enlace del correo.

## Otras pestañas

Una pestaña abierta con A se tapa y se recarga. No basta el evento de `localStorage`: también comprueba el dueño antes de cada escritura y de cada envío. Si tiene cambios que solo están en su memoria, los entrega a lo de A antes de recargar o el cambio de cuenta se detiene.

## Qué no hace

- No limpia mezclas anteriores: no se puede saber de quién era cada dato.
- No cifra lo apartado. Quien tenga acceso al navegador y conocimientos técnicos podría leerlo.
- No protege el sitio congelado `finanzas-casa-def`: está en el mismo origen y usa las mismas claves. Si se abre, enseña lo que haya puesto en ese momento.
- No añade una pantalla para gestionar lo apartado. Quitarlo a mano sería una entrega aparte.

## Pantallas (textos de Codex, pendientes de aprobación visual)

| Cuándo | Texto | Acciones |
|---|---|---|
| Mientras cambia | «Preparando tu espacio…» | — |
| No se ha podido cambiar | «No se ha podido abrir esta cuenta en el dispositivo.» | Reintentar · Salir |
| Sin red y sin nada suyo aquí | «Conéctate para abrir esta cuenta por primera vez» | Reintentar · Salir |

El cuarto estado propuesto («Hay cambios guardados en este dispositivo») solo sobra si la recuperación actual detecta también lo que difiere de la nube sin constar en la bandeja. Hay que probarlo antes de quitarlo.

## Decidido por el propietario (27/12/2026)

1. **Lo hecho sin cuenta se conserva:** pasa a la primera cuenta que entra, como hoy. «Empieza vacía» se aplica cuando los datos son de otra cuenta.
2. **«Vacía» es como un dispositivo nuevo:** con el libro de ejemplo de la app, no en blanco.

## Dueño desconocido

Un dispositivo anterior a #971, sin marca y con la sesión cerrada, no dice de quién son sus datos. Que la bandeja esté vacía no prueba que se hicieran sin cuenta. Se tratan como desconocidos, no como hechos sin cuenta.

**Procedencia (28/12/2026).** `procedencia-nube:<libro>` anota la cuenta y la última revisión confirmada por la nube. Acredita solo esa base, nunca los cambios locales ni los almacenes aparte. Si no se puede anotar, se quita la de otra cuenta y la app sigue igual.

**Decidido por el propietario (28/12/2026):** lo que no se pueda acreditar se conserva apartado y se avisa. Nadie puede abrirlo, exportarlo, restaurarlo, subirlo ni declararlo suyo.

**Decidido por el propietario (28/12/2026), sobre el acceso:**

- **Sin cobertura, la app se abre** con la última cuenta usada en el dispositivo, aunque el acceso haya caducado (caduca en torno a una hora). Se bloquea si la sesión se cerró o si el servidor la rechaza. Un fallo de red no es un rechazo ni una confirmación.
- **Con datos sin dueño acreditado** se puede trabajar en un espacio nuevo y vacío. Lo antiguo sigue apartado: no se mezcla, no se asigna y no se sube.

**Pantallas aprobadas por el propietario (28/12/2026):** las seis de `docs/rediseno/cambio-cuenta-prototipo.html`, con «Hay datos antiguos y no sabemos de qué cuenta son» en la sexta. Con ellas, la recuperación de contraseña, que tiene que funcionar **antes** de activar el bloqueo. La publicación no está autorizada todavía.

**Encontrado al revisar lo que se abre por su cuenta (28/12/2026):**

- `debt-roadmap.html` guarda sus datos en `planDeudaV5SinEntidad C`, que el inventario no recogía. Ya se aparta, y la prueba recorre también los `.html`. La página, abierta sola, necesita además la puerta.
- **Guardado a medias: hoy no afecta.** `guardado-atomico.js` dejaría un diario en IndexedDB para terminar al abrir una operación cortada, pero es una prueba de concepto y la app no lo carga. **Condición si algún día se conecta:** terminar o retirar ese diario antes de apartar; si no, al abrir con B se completaría lo de A.
- `share.html` solo lee del servidor con el enlace compartido: no usa datos del dispositivo.

**Arranque condicionado (28/12/2026).** Una redirección no basta: si la puerta falta o falla, el navegador ejecutaría lo demás. `tools/arranque-condicionado.mjs` deja los guiones de la app como texto y solo los pone si `puerta-cuenta.js` ha dicho que sí. Sin conectar.

**Queda por diseñar:** en qué se nota que algo se hizo sin cuenta y el recorrido para recuperar lo que sí se acredite.

## Condiciones de apertura del borrador #991

Solo se permite la sesión validada que coincide con la cuenta local. Sin red se exige la sesión local de la última cuenta titular. Una sesión ausente, cerrada, rechazada, dudosa o en validación bloquea la lectura. El futuro controlador debe distinguir el fallo de transporte del rechazo explícito, invalidar la sesión rechazada de forma persistente y repetir la comprobación al volver de segundo plano. El arranque del simulador se prueba por separado. Estas herramientas aún no se conectan al sitio.

## Entregas

1. **Núcleo** (`cuenta-apartada.js`): apartar, comprobar, reponer y reanudar, con pruebas de corte en cada escritura, falta de sitio y pestañas atrasadas. La app no lo carga: sin efecto. **Hecho.**
2. **Entregas tardías**: guardar aparte, con titular, libro, generación e identificador, un cambio que aún no consta en el dispositivo. Desconectada. Se entrega al hacer el cambio, no al despertar la pestaña. No se aplica sola al volver su dueño. **En revisión.**
3. **Recuperar lo desconocido**: recorrido con titular acreditado, cancelación y conservación íntegra. Diseño y textos antes de conectar.
4. **Conexión**, con el cambio en una página aparte que no carga la app (#854, 8137399513 y 8138298543): arranque, entrada, otras pestañas y pantallas. Invierte las aserciones de `cuentas-aisladas` en el mismo cambio. Necesita aprobación visual.

Pruebas de la conexión: toda la matriz del diagnóstico invertida, A→B→A con y sin pendientes, cuenta nueva, sin red, IndexedDB sin sitio, cierre en cada paso, dos pestañas, enlace del correo, descarga real, subida automática y controles de la misma cuenta. En Chromium y WebKit.

## Comprobaciones aisladas de #991

La vigilancia de pestañas exige un titular fijo por documento y un turno de validación vigente. Al ocultarse se tapa la vista. Al volver, se valida antes de mostrar. Un cambio de cuenta, una credencial sustituida o un cambio en curso retiran la vista antigua. El futuro controlador debe solicitar una apertura limpia cuando se renueve la sesión y conservar los cambios pendientes. También debe retirar las URL de objetos que ya se hayan abierto.

El adaptador local de justificantes usa una clave de IndexedDB compuesta por versión, titular, libro e identificador. Se comprueba el turno y el libro antes y después de cada espera. Un archivo antiguo sin identificación de titular y libro sigue almacenado. No se asigna automáticamente a quien entra ni se borra. Antes de conectar este cambio hace falta resolver su recuperación por el titular. Quedan por conectar los consumidores de documentos, exportación, descarga, retirada y nube. La ruta remota actual no distingue el libro.

Reproducir con datos ficticios desde la raíz del proyecto:

- `node --test tests/puerta-cuenta.test.cjs tests/arranque-condicionado.test.cjs tests/cuenta-apartada.test.cjs`
- `npx playwright test --project=e2e arranque-condicionado`
- `node tools/probar-cuenta-bfcache.cjs` en Chromium compatible. Si se recarga la página en vez de restaurarse, la prueba falla por falta de evidencia.

La página de prueba utiliza almacenamiento real del navegador en un perfil temporal y una sesión simulada. Estos resultados no acreditan el aislamiento de la versión publicada ni de Safari.

### Reserva para revocar el acceso sin red · 29/12/2026 · prueba aislada

Antes de la primera consulta de sesión, bajo el turno exclusivo del dispositivo, el coordinador comprueba que caben dos marcas sin datos personales. Primero escribe `cuenta-continuidad-local` y después `cuenta-requiere-validacion`. Antes de consultar al servidor sustituye el permiso local por `?` y comprueba la escritura. Si no puede dejar constancia del bloqueo preventivo no consulta. La otra pestaña suspende los permisos mientras se resuelve la consulta, sin perder el turno de la vista. Comprueba el resultado al liberarse el bloqueo exclusivo.

Una sesión válida permite restituir el permiso. Si la sesión se rechaza o se cierra, se intenta borrar la primera marca. Aunque el navegador lo impida, el signo de interrogación mantiene el acceso bloqueado. Tanto la consulta interrumpida con esa marca como la ausencia de la primera marca tras instalar la segunda requieren volver a validar en línea. La otra pestaña retira su vista.

Sin conexión acreditada localmente por el adaptador se puede continuar sin escritura. Se exige la sesión guardada de la última titular y que no haya rechazo, consulta pendiente ni cambio a medias. Si la conexión se pierde durante la consulta solo puede restituirse el permiso previo. Un error indeterminado no permite el acceso.

Todas las validaciones deberán pasar por el coordinador. Esta prueba sigue aislada. No acredita la integración con la aplicación publicada. Seguir con una sola cuenta por perfil.

### Conexión completa en un sitio de prueba · 29/12/2026

El contrato vigente de la puerta y lo que falta para conectarla están en el [traspaso](P0_TRASPASO_2026-12-29.md). Cambios respecto a lo escrito arriba:

- Un 5xx, un 429 o un acceso caducado no son un rechazo: dejan el permiso sin red como estaba.
- `?` es provisional. Otra pestaña espera a que se resuelva; solo se retira si la cuenta cambia o el servidor rechaza la sesión.
- Renovar la credencial de la misma titular no cierra las demás pestañas.
