# Apartar los datos al cambiar de cuenta: diseño

27/12/2026 · Claude Code. Parte del [diagnóstico](CUENTAS_AISLADAS_DIAGNOSTICO_2026-12-27.md). El propietario ha aprobado preparar la corrección que aparta sin borrar y que una cuenta nueva empiece vacía.
**Es un diseño para revisar: todavía no hay código.**

## Idea

El dispositivo tiene un único sitio de trabajo, y su dueño consta. Si entra otra cuenta, lo del dueño anterior se aparta entero, se comprueba, se pone lo de quien entra y **la página se recarga**.

Recargar es lo que hace fiable el cambio. La app tiene decenas de variables en memoria, temporizadores y subidas en marcha; vaciarlos uno a uno dejaría siempre alguno. Una página nueva no hereda nada.

## Qué se aparta

**Todo lo que haya en `localStorage`, menos una lista corta de preferencias del dispositivo.** Al revés (enumerar lo que hay que apartar) cada almacén nuevo sería una fuga hasta que alguien se acordara de añadirlo.

- **Se quedan:** tema y variante, ocultar cifras, atajos, la sesión de Supabase y las marcas de este mecanismo. Una prueba fija la lista: ampliarla obliga a justificarlo.
- **Se apartan** también el historial de cambios, las copias `:antes-de-sincronizar`, los borradores, las decisiones entre pestañas y los cálculos guardados.
- **La bandeja de pendientes** ya va por cuenta en IndexedDB. Su marca en `localStorage` se aparta con lo demás.
- **Los justificantes** (`finanzas-casa-private-v1`) no se mueven. Solo se llega a ellos desde los datos de su dueño, que ya no están. Se comprobará que ninguna pantalla los enumera.

## Quién es el dueño

Una marca nueva, `dueno-del-dispositivo`, con la cuenta. Si falta (versiones anteriores), vale la de `pestana-copia` (#971).

| Dueño que consta | Entra | Qué pasa |
|---|---|---|
| A | A | Nada: como hoy |
| A | B, sin nada apartado | Se aparta lo de A. B empieza como en un dispositivo nuevo y carga su nube |
| A | B, con lo suyo apartado | Se aparta lo de A y se repone lo de B. Su nube y sus pendientes se resuelven como al reabrir la app |
| A | Nadie (sesión cerrada) | Sigue lo de A, como hoy: se puede trabajar sin sesión |
| Ninguno | Cualquiera | Como hoy: lo hecho sin cuenta pasa a la primera que entra. **Por confirmar, ver abajo** |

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
- **Lo apartado no se borra** al volver A hasta comprobar que está repuesto. Sin caducidad.
- La anotación se escribe antes de pedir la sesión, y al abrir se mira **antes de leer ningún dato**. Así una página cerrada a mitad no enseña lo de A a B. Lo mismo si se llega con el enlace del correo.

## Otras pestañas

Una pestaña abierta con A ve el cambio de dueño por el evento de `localStorage`, se tapa y se recarga. Lo que tuviera sin guardar en el dispositivo no se puede escribir encima de lo de B: las barreras de #971 ya lo impiden. Se suma una comprobación del dueño en cada escritura.

## Qué no hace

- No limpia mezclas anteriores: no se puede saber de quién era cada dato.
- No cifra lo apartado. Quien tenga acceso al navegador y conocimientos técnicos podría leerlo.
- No añade una pantalla para gestionar lo apartado. Quitarlo a mano sería una entrega aparte.

## Pantallas (textos de Codex, pendientes de aprobación visual)

| Cuándo | Texto | Acciones |
|---|---|---|
| Mientras cambia | «Preparando tu espacio…» | — |
| No se ha podido apartar | «No se ha podido cambiar de cuenta. Tus datos anteriores se conservan» | Reintentar · Salir |
| Sin red y sin nada suyo aquí | «Conéctate para abrir esta cuenta por primera vez» | Reintentar · Salir |

El segundo texto confunde: quien lo lee es B, y los datos que se conservan son de A. Propongo «No se ha podido abrir tu cuenta en este dispositivo. No se ha perdido ni cambiado nada.»
El cuarto estado propuesto («Hay cambios guardados en este dispositivo») sobra: lo cubre la recuperación actual.

## Por decidir

1. **Datos hechos sin cuenta** (propietario). Hoy se puede usar la app sin sesión y, al crear la cuenta, todo sube. Propongo conservarlo: «empieza vacía» se aplicaría cuando los datos son de otra cuenta. Si no, quien empieza sin cuenta perdería su trabajo de vista.
2. **Qué es «vacía»** (propietario). Un dispositivo nuevo no está en blanco: enseña el libro de ejemplo de la app. Propongo lo mismo que en un dispositivo nuevo.
3. **Dueño desconocido** (Codex). Dispositivo anterior a #971, sin marca y con la sesión cerrada: no se sabe de quién son los datos. Propongo tratarlo como «ninguno» y buscar antes otra cuenta en la bandeja; si la hay y no coincide, apartar como procedencia desconocida.

## Entregas

1. **Núcleo** (`cuenta-apartada.js`): apartar, comprobar, reponer y reanudar, con pruebas de corte en cada paso y de falta de sitio. La app no lo carga: sin efecto.
2. **Conexión**: arranque, entrada, otras pestañas y pantallas. Invierte las aserciones de `cuentas-aisladas` en el mismo cambio. Necesita aprobación visual.

Pruebas de la segunda: toda la matriz del diagnóstico invertida, A→B→A con y sin pendientes, cuenta nueva, sin red, IndexedDB sin sitio, cierre en cada paso, dos pestañas, enlace del correo, descarga real, subida automática y controles de la misma cuenta. En Chromium y WebKit.
