# Dos cuentas en el mismo dispositivo: qué se mezcla

27/12/2026 · Claude Code, por encargo de Codex ([#854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8123003825)). Medido en `main` `b472d1ca`, en Chromium, con datos
ficticios y nube simulada. **Es un diagnóstico: no cambia la app ni toca datos.** Pruebas: `tests/cuentas-aisladas.spec.cjs`.

## Resumen

Si en una misma pestaña sale una cuenta (A) y entra otra (B), **parte de lo de A acaba en la nube de B, y al volver A, parte de lo de B acaba en la suya**. No hacen falta dos pestañas ni ningún fallo de red.

El caso peor es una **cuenta nueva**: con su nube vacía, la app la crea con todo lo que hay en el dispositivo. B recibe el libro entero de A sin haber tocado nada.

Corrige lo dicho en #971: no ocurre solo con los almacenes que B no tiene. Los que se fusionan se mezclan aunque B tenga los suyos.

## Matriz

«Aparte» son los almacenes que cada pantalla guarda por su cuenta: cartas de cierre, datos fiscales, nóminas… (`BACKUP_LOCAL_STORES`).

| Qué hay en la nube de B | B lee y exporta | Bandeja de B | Nube de B |
|---|---|---|---|
| No tiene esos almacenes, o los dejó como texto vacío | Los de A | Los de A | **Los de A** |
| Igual, tras recargar entre medias | Los de A | Los de A | **Los de A** |
| Igual, con la nube lenta | Todo lo de A mientras espera; después, los almacenes de A | Los de A | **Los de A** |
| Los tiene vacíos (`{}`, `[]`) | Vacíos, correcto | Vacíos | Correcto |
| Tiene los suyos | Los suyos, correcto | Los suyos | Correcto |
| Tiene los suyos en un almacén que se fusiona | Sus meses y los de A | Mezclados | **Mezclados** |
| Nube vacía (cuenta nueva) | Todo lo de A | — | **Todo lo de A, partidas incluidas** |
| Sin red | Todo lo de A | Si edita, todo lo de A más su cambio | No llega: al volver la red salta el aviso de otra revisión |

Al volver A, sus partidas y sus almacenes se recuperan de su nube. Lo que B anotó en un almacén que A no tenía **sí llega a la nube de A**, y los meses fusionados también.

La fila de los que se fusionan se suma a todas las demás: la referencia de Control la crea la app sola, así que B casi siempre la tiene.

- **Se fusionan** la referencia original de Control y la foto del mes de la previsión. Se ha medido la primera; la segunda usa el mismo mecanismo. La fusión programa ella sola una subida.
- **Las copias `:antes-de-sincronizar`** guardan lo de la cuenta anterior sin decir de quién es. No se suben, pero siguen en el dispositivo.
- La nube separa bien las cuentas: cada fila es de un usuario. La mezcla se produce en el dispositivo.

## Respuesta tardía: corregida aparte

Si la nube de A respondía tarde, cuando B ya había entrado, **la copia de A sustituía a la de B en pantalla y quedaba marcada como suya**; al reabrir, la app se la ofrecía como un cambio pendiente. Con solo la
cabecera tardía, los datos eran los de B, pero sus cambios no subían y el aviso culpaba a otra sesión. Lo que A dejó sin subir también podía ofrecerse a B.

Ahora, lo que pidió una sesión que ya no es la de ahora se descarta después de cada espera: carga de la nube, lectura y escritura de la bandeja, cola de guardado y acuse de lo publicado. Lo de A sigue en su bandeja y se le ofrece a A. Vale también si es la misma cuenta que sale y vuelve a entrar. No cambia textos ni datos
guardados. **No cierra el P0:** el resto de la matriz sigue igual.

Otras tres barreras medidas, que siguen abiertas: la app sube sola lo que ha fusionado sin que B toque nada; la copia que B descarga lleva lo de A; y mientras llega su nube, B ve lo de A en la Agenda.

## Por qué

1. `restoreBackupLocalStores` solo escribe lo que trae la nube que llega. Lo que no trae, se queda.
2. Las claves del dispositivo llevan el libro, no la cuenta.
3. La fusión da por hecho que lo de aquí es de quien entra.
4. Con la nube vacía, `loadRemoteStateOnce` sube lo que haya en el dispositivo. Es correcto la primera vez que se usa la app; no lo es si esos datos son de otra cuenta.

Desde #971 la app ya sabe de quién es la copia puesta (`pestana-copia`). Hoy solo lo usa para separar pestañas.

## Propuesta: apartar, no borrar

Al entrar una cuenta distinta de la dueña de los datos del dispositivo:

1. **Apartar** todo lo de la anterior (partidas, almacenes aparte y sus copias) en un registro de IndexedDB con su cuenta y su libro.
2. **Releerlo y comparar.** Si no coincide o no cabe, no se cambia nada: siguen puestos los datos de antes, no se carga la nube de B y se avisa.
3. **Solo entonces**, poner la copia de B partiendo de vacío, sin fusionar con nada ajeno.
4. **Con la nube de B vacía**, no subir lo de A. B empieza con el libro de partida.
5. **Al volver A**, su nube manda. Lo apartado que no esté en ella se le ofrece; no se sube solo.
6. **Sin red**, B no ve lo de A: se le dice que hace falta conexión la primera vez.

Se puede deshacer: lo apartado se conserva entero y basta con devolverlo a su sitio. Mejora la idea anterior de retirarlo del dispositivo, que dependía de que la nube lo tuviera todo.

**No resuelve lo que ya se haya mezclado.** La app no puede saber de quién era un dato que ya está en las dos nubes. No conviene limpiarlo automáticamente.

**Tampoco es un cierre con llave:** lo apartado sigue en el dispositivo, y quien tenga acceso a él podría leerlo.

## Qué falta decidir

| Decisión | Quién | Recomendación |
|---|---|---|
| Apartar lo de la cuenta anterior al entrar otra | Propietario | Sí |
| Cuenta nueva: empezar vacía u ofrecer una copia | Propietario | Vacía. Traer datos, solo a propósito, con una copia descargada |
| Cuánto se conserva lo apartado | Propietario | Sin caducidad, con una acción para quitarlo |
| Textos y pantalla | Codex; aprueba el propietario | — |

## Sin comprobar

iPhone, nube real y el caso de WebKit. Tampoco se sabe si en el hogar se ha usado más de una cuenta en el mismo dispositivo: de eso depende que haya datos ya mezclados.

## Aparte: la prueba de la Agenda que fallaba en WebKit

«Si no se puede descargar, mover y registrar siguen; al repintar se reintenta» (`pv1-hoja-agenda`) fallaba igual en `main` y en #972. **Fallaba la prueba, no la app.** En WebKit, el service worker entregaba
el fichero desde su copia y el corte que simula la prueba no se producía.

| Motor WebKit | `main` | #972 |
|---|---|---|
| Corte simulado, con service worker | El fichero llega: no hay nada que reintentar | Igual |
| Corte simulado, sin service worker | Pasa | Pasa |
| Corte real del servidor | Tres intentos fallan, mover y registrar siguen, y al repintar se recupera | Igual |

La prueba se ejecuta ahora sin service worker, y también en el Safari del CI. Queda aparte la restauración de una copia sin conexión en WebKit (#969), que sigue abierta.
