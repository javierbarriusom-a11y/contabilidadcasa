# Fiabilidad del guardado · matriz de cobertura (26/12/2026)

P1 de Codex ([#854, 8091641477](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8091641477)). Base: `main` `bdaa7e756cf3569f63efa88daea65e40d90dc98f`.
Datos ficticios y nube simulada. **G1, G3 y G6, corregidos** en `pestana-atrasada.js`; G2, corregido en parte; G4 y G5, corregidas y pendientes de revisión.

## Respuesta corta

- **Lo que añadió #960 funciona.** Un cambio que no cabe se avisa, se copia y se reintenta, y tras recargar no se pierde ni se duplica lo guardado.
- **El riesgo más grave era otro: dos pestañas abiertas a la vez.** La que se quedaba atrás guardaba el estado entero al abrir Hoy, sin que nadie tocara nada, y
  pisaba lo que había hecho la otra. Ya no: se pone al día sola. Si las dos cambian el mismo elemento antes de leerse, quedan las dos versiones y se pregunta (G2-b). Queda G2-c: saldos, deuda, cierres y presupuestos.
- **Dos mensajes afirmaban lo contrario de lo que había pasado:** «Restauración completada» y «guardados en este equipo» o «a salvo», sin haber guardado.

`guardado-atomico.js` sigue siendo un prototipo que la app no carga. Sus pruebas no protegen nada en producción.

## Defectos

Todos en `tests/guardado-fiabilidad.spec.cjs`. Los corregidos, en «Dos pestañas: la que se quedó atrás», exigen lo esperado. Los abiertos, en «DEFECTO», describen
lo que pasa hoy; al corregirlos tendrán que cambiar.

| | Situación | Esperado | Observado | Gravedad |
|---|---|---|---|---|
| G1 · corregido | Sin sesión, dos pestañas. En A se añade una partida y se borra otra. En B solo se abre Hoy | Queda lo de A | Se pierde la añadida y vuelve la borrada. Sin aviso | **Alta** |
| G2 | A y B cambian la misma lista sin haberse leído: el aviso del navegador no llega a tiempo, o la pestaña está congelada | Quedan las dos, o se pregunta | Sin sesión, solo queda la última, sin aviso. Con sesión, la nube no se pisa y se pregunta | **Alta**, ahora solo en ese caso |
| G3 · corregido | Con sesión y sin red, A tiene un cambio por subir. En B solo se abre Hoy | Lo pendiente de A sigue | B lo sustituye en la cola de envío y en el dispositivo. Al reabrir no está en ningún sitio | **Alta** |
| G4 | Restaurar una copia y que un dato no quepa | Todo o nada, y decirlo | «Restauración completada». Al recargar, unos datos son de la copia y otros de antes | **Alta** |
| G5 | Un cambio no cabe | Todos los mensajes coinciden | El aviso dice que no se ha guardado; el estado, «Cambios guardados en este equipo» o «La versión local está a salvo» | Media |
| G6 · corregido | Con sesión y red, A publica. En B solo se abre Hoy | B se pone al día | B pide elegir entre «dos versiones» sin haber cambiado nada. Elegir la de B retiraría lo de A de la versión vigente | Media |

**Causa de G1, G3 y G6, antes de corregirlos.** Al abrir Hoy, `recordHomeHealthScoreSnapshot` anota la nota de salud del día. Eso llama a `saveScenarioSettings` y a
`queueRemoteSave`, y `saveLocalSnapshot` reescribe todas las claves del estado (hasta 32) con lo que esa pestaña tenía en memoria. En una comprobación aparte, abrir Movimientos hizo lo mismo.
Ninguna pestaña escuchaba los cambios de las demás. La cola de envío guarda un solo registro por usuario, así que ganaba la última pestaña.

**Causa de G4.** `confirmStateRestore` no mira si `saveLocalSnapshot` y `saveWorkbookOverride` han podido escribir.

## Matriz

| Caso | Prueba | Resultado |
|---|---|---|
| Cuota llena simulada: aviso, copia, menú y reintento | `guardado-fallido.spec` | Se cumple. Ya existía |
| Cuota llena **de verdad**, con recarga antes y después | `guardado-fiabilidad.spec` | Se cumple. **Nueva** |
| Falla la escritura de un solo almacén, o del libro importado | `guardado-fallido.spec` | Se cumple. Ya existía |
| Falla una escritura al importar | `importar-todo-o-nada.spec`, `importar-aparte.spec` | Todo o nada. Ya existía |
| Falla una escritura al **restaurar** | `guardado-fiabilidad.spec` | **G4**. No había prueba |
| Mensajes de estado cuando no se ha guardado | `guardado-fiabilidad.spec` | **G5**. No había prueba |
| Reintento sin pisar otra pestaña | `guardado-fallido.spec` | Se cumple en los almacenes propios; en el estado principal queda **G2-c** |
| Con sesión, sin sitio y sin red, y reabrir | `guardado-fiabilidad.spec` | La cola lo conserva y lo publica una vez. **Nueva** |
| Falla la cola de envío (IndexedDB) | `guardado-fiabilidad.spec` | Se recupera del dispositivo, se publica una vez y no se vuelve a ofrecer. **Nueva** |
| Fallan los dos a la vez | `guardado-fiabilidad.spec` | Se pierde, como es inevitable, pero el estado dice «a salvo»: **G5** |
| Copia con el aviso puesto, restaurada sin red en un perfil limpio, al céntimo | `guardado-fiabilidad.spec` | Se cumple. **Nueva** |
| Nube: dos equipos, sesión caducada, copias dañadas | `nube-dos-versiones.spec` | Se cumple. Ya existía |
| Nube lenta mientras otra pestaña borra | `guardado-fiabilidad.spec` | Se cumple: la respuesta vieja se descarta y se vuelve a pedir. **Nueva** |
| Dos pestañas abiertas a la vez | `guardado-fiabilidad.spec` | Se cumple, con y sin sesión, sin red y al volver la red. Queda **G2-c**. **Nuevas** |
| Algo a medio escribir cuando otra pestaña guarda | `guardado-fiabilidad.spec` | Se conservan el texto, el foco y la partida que se está cambiando. **Nueva** |

`docs/ALMACENAMIENTO_LLENO_DIAGNOSTICO.md` es anterior a #960: su propuesta 1 está hecha en parte (hay aviso, pero el mensaje de estado no cambió: G5) y la 3 está hecha
para los datos del hogar.

## Corrección, en el orden que ha fijado Codex

[Respuesta de Codex, 8092281088](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8092281088). En PR separadas; cada una convierte sus pruebas «DEFECTO» en regresiones
positivas.

1. **G1, G3 y G6. Corregidos en #966**; se dan por cerrados cuando Codex lo compruebe. Ver abajo.
2. **G2, parte a. Corregida en #968.** Si dos pestañas cambian elementos **distintos** de la misma lista, quedan todos. Ver abajo.
   **G2, parte b. Corregida en su propia entrega** (ver «G2-b» más abajo). **G2-c, abierta:** saldos, deuda, cierres, presupuestos y conjuntos que no se pueden partir siguen con «vale lo último que se escribió»
   sin sesión; con sesión, la nube pregunta por todo a la vez.
   Hasta entonces, como antes: sin sesión queda la última; con sesión, la nube no se pisa y se pregunta.
3. **G4. Corregida**, pendiente de Codex. Textos aprobados por el propietario el 26/12/2026. Ver abajo.
4. **G5. Corregida**, pendiente de Codex. Textos y colores aprobados por el propietario el 26/12/2026. Ver abajo.

### G5: el aviso dice dónde está el cambio

Cuando algo no se puede guardar en el dispositivo, el aviso, el estado, la hora, el pie del menú y la línea de «Sin conexión» salen de la misma comprobación (`guardadoDonde`):

| Dónde está | Aviso | Color |
|---|---|---|
| En ningún sitio: sin sesión, o tampoco ha cabido en la bandeja de envío | «Tu último cambio no está guardado… se pierde» | Rojo |
| Esperando a la nube, confirmado o no por la bandeja | El texto que ya había: «…puede perderse» | Rojo |
| La nube ha confirmado justo ese cambio | «Tu último cambio está en la nube, pero no en este dispositivo» | Ámbar |

- **«No cabe» solo se dice si el navegador ha dado un error de espacio.** Con otro fallo, esa frase no sale.
- **Cada cambio nuevo que no cabe vuelve a empezar:** el acuse de uno anterior no vale para él. Lo que la app recalcula sola no cuenta como cambio.
- **Lo que no viaja a la nube nunca se da por subido:** lo apartado al llegar otra versión, o el libro si no es importado.
- **Cerrar antes de que la bandeja confirme:** hasta ese momento dice «puede perderse»; si la bandeja falla, «se pierde».
- **Los errores de la nube se siguen diciendo**, sin añadir «la versión local está a salvo».

### G2-b: dos versiones de lo mismo

Dos pestañas cambian el mismo elemento sin haberse leído. Reglas fijadas por Codex (#854, 27/12/2026) y pantalla aprobada por el propietario el 26/12/2026.

- **Registro** (`pestana-decidir.js`). Antes de que la segunda escriba encima, las dos versiones quedan en una clave propia de esa operación: usuario, origen, pestaña y número. Lleva el almacén, la identidad y los
  valores; quitar es una versión más. Si el registro no cabe, lo de aquí tampoco se escribe: queda sin guardar y se dice.
- **Provisional.** La app sigue con la última versión y lo que se junta sin conflicto queda guardado.
- **Nube.** Mientras quede algo sin decidir no sube nada, desde ninguna pestaña. La cola conserva lo pendiente. Al decidir lo último se sube comparando con la revisión de la nube, como siempre.
- **Decidir.** Con el turno del dispositivo, se vuelven a leer registro y datos. Si algo ha cambiado, no se aplica y se pregunta otra vez. Un cambio posterior se enseña como una versión más. El registro se retira después de comprobar
  leyendo que lo elegido está escrito.
- **«Decidir más tarde»** (o Escape) no borra nada: se vuelve a preguntar al abrir la app o al pulsar «Sincronizar».
- **Cuentas.** El registro se cierra con su cuenta, su origen y sus dos versiones en el momento del conflicto, y así se guarda aunque el sitio llegue con otra cuenta abierta. Otra cuenta en el mismo dispositivo no ve ni
  el contenido ni los botones, pero tampoco sube nada mientras el valor provisional siga en los datos compartidos. Deja de estar retenida al cargar su propia copia entera. Al salir o cambiar de cuenta, la pregunta se
  quita de la pantalla; una elección empezada antes no se escribe, aunque se vuelva a entrar con la misma.
- **De quién es la copia puesta** (`pestana-copia`). Cada vez que se pone otra copia entera (la de la nube, la recuperada o una restaurada) se anota su cuenta; editarla no la cambia. Un registro solo se pregunta si la copia es
  la misma en la que se hizo u otra de su cuenta. Si no, queda en suspenso: no se pregunta, no se compara con lo que hay puesto y su cuenta no sube nada hasta recuperar su copia. Volver a entrar no basta. Mientras una
  copia está a medio escribir, todo queda en suspenso.
- **Nunca se sustituye sin marca.** Si no cabe, se hace sitio con los cálculos guardados, que la app rehace; si ni así, no se toca nada: siguen los datos anteriores, se dice («No cabe en este dispositivo…», texto ya
  aprobado en #969) y «Sincronizar» vuelve a intentar la carga. Por eso no tener marca solo puede querer decir que nadie ha sustituido lo que hay. Solo se da por entera la copia que esta pestaña empezó.
- **Una pestaña con datos de una cuenta no toca la copia de otra.** Cuenta de quién es la memoria **y** de quién es la sesión: entrar con la otra cuenta no levanta la protección, solo la levanta poner su copia o
  recargar. Mientras, sigue con lo suyo: no lo mezcla, no escribe encima y sube solo a su nube, también los almacenes que cada pantalla guarda aparte (se recuerdan los últimos leídos de su copia). Lo que esperaba
  sitio se descarta al poner la copia de otra cuenta; en la bandeja de su dueña sigue. Sus registros se guardan, para cuando la recupere.
- **El aviso no culpa al espacio si el bloqueo es de cuenta.** Dice que no está guardado, que puede perderse y ofrece la descarga; «No cabe» queda para cuando de verdad falta sitio.
- **Al cambiar de cuenta se olvida el punto de partida de la anterior.** Si había abierto sin red, sus cambios se ofrecían a la que entraba como propios.
- **La bandeja de quien acaba de entrar.** Al cambiar de cuenta, un repintado podía guardar en la bandeja de la segunda los datos de la primera antes de cargar su nube, y luego se le ofrecían como «la versión de este
  dispositivo». Pasaba también en `main` y con espacio. Ahora, hasta poner la nube de una cuenta, solo entra en su bandeja un cambio hecho después de entrar.
- **Límites.** Si no cabe la marca ni quitando los cálculos, la nube no se enseña hasta liberar espacio. Si con la nube sin poner alguien cambia algo, al entrar de nuevo se le pregunta
  entre lo de este dispositivo y su nube, como cuando se entra sin red.
- **Límites.** Un conflicto hecho sin sesión se enseña a quien use el dispositivo. La hora solo se conoce para la pestaña que detecta el conflicto; la de la otra no se inventa.

### G4: restaurar es todo o nada

`confirmStateRestore` prepara la restauración sobre copias y la guarda como una importación (`importar-aparte.js`): o entra entera o no cambia nada, ni en pantalla, ni en el dispositivo, ni en la nube.

- **Una copia de un fichero:** si no cabe, se dice «No se completó la restauración» y la copia sigue lista para repetir.
- **Una versión de la nube:** antes de pedirla se comprueba si cabe aquí. Se reserva el sitio que falta en una clave aparte (`prueba-de-sitio`) y se quita: ningún dato pasa por un
  valor provisional que otra pestaña pueda leer. Si no cabe, a la nube no se le pide nada.
- **Se restaura lo que se confirmó.** Si antes de pedirlo se cancela, se elige otra copia o cambia la sesión, no se pide. Pedido ya, cancelar y elegir otra quedan desactivados hasta que
  termine. Si cambia el usuario, aquí no se toca nada.
- **Lo pendiente** se retira cuando la nube ha aceptado y el dispositivo ha guardado, y solo si es de esta pestaña. Si queda algo (de otra pestaña, o porque no se ha podido retirar),
  no se dice «Restauración completada»: se avisa de que hay un cambio pendiente y se pregunta al volver a abrir.
- **Si se cambia algo mientras la nube contesta,** no se pisa: la nube queda en la versión elegida, aquí siguen los datos con el cambio y se pregunta. Se compara también lo que hay en el
  dispositivo, incluidos los almacenes aparte, aunque el aviso del navegador no haya llegado.
- **Si la respuesta de la nube se pierde,** no se da por rechazada. El identificador de la revisión nueva se anota antes de pedirla (`nube-restauracion:…`) y se mira si es la vigente: si lo es,
  se completa; si no se puede saber, se dice. Repetir la restauración no la pide dos veces, y nada se sube sin comprobarlo antes.
- **Restaurar e importar piden turno.** Entre operaciones completas, el turno lo da el navegador (`navigator.locks`): nunca hay dos a la vez, ni en la misma pestaña ni en dos. A las escrituras
  sueltas de las demás se les avisa con un anuncio (`guardado-en-curso`) y 120 ms de espera; dejan sus datos para después y los juntan al acabar, sin avisar de un fallo que no lo es. El
  anuncio caduca a los 3 segundos. Los 120 ms reducen el riesgo, pero no son una garantía.
- **Sin turno acreditado no se hace nada:** si el anuncio no cabe, ha caducado o hay otra operación en marcha, la copia sigue elegida y se puede reintentar. Con el navegador lleno, el sitio del
  anuncio sale de apartar un cálculo del motor, nunca un dato del hogar; se devuelve al acabar.
- **Lo confirmado es lo que se hace.** Tras la espera se vuelve a mirar la cuenta, el origen y la copia elegida, también con un fichero. Si se ha editado algo, no se restaura. Al importar, lo
  editado se conserva y la importación se suma; si cambian la cuenta o la revisión de las filas, no se importa.
- **Antes de escribir cada clave se mira que siga igual.** Si otra pestaña la ha cambiado, no se pisa y se vuelve atrás. Al volver atrás solo se deshace lo escrito aquí.
- **Cada restauración pedida a la nube tiene su propia marca:** el rechazo de una no borra la de otra pestaña.
- **Lo que no ha cambiado no se vuelve a escribir.** Reescribir lo mismo podía tapar lo que otra pestaña acabara de guardar, también fuera de una restauración.
- **Si no se restaura,** los formularios a medio escribir se quedan como están.
- **Corregido de paso:** con un cambio anterior sin sitio, guardar aparte ponía encima el valor viejo durante un instante. También afectaba a importar.

**«Está en la nube» solo vale para quien lo confirmó.** El acuse de la nube y el de la bandeja llevan la cuenta, el origen, la sesión y la versión exacta del cambio. Al salir o cambiar de cuenta dejan
de contar, aunque se vuelva a entrar con la misma: la app dice menos de lo que sabe, nunca más.

**Peso (N151).** Para que quepa, `views/deuda-contratos-v2.js` se pide al entrar en Deuda, antes que `views/deuda.js`, su único consumidor. Abrir Hoy baja unos 7,5 KB. Sigue disponible sin red.

Sin resolver:

- **Un cierre forzado** mientras se escriben las claves dejaría la restauración a medias en el dispositivo: el navegador no las escribe todas de una vez.
- **Una pestaña ocupada más de 120 ms** (o un navegador anterior a 2022, sin `navigator.locks`) cuando se anuncia el turno puede no verlo a tiempo. Si escribe en una clave antes que la restauración, se detecta y se vuelve atrás; si lo hace en los
  milisegundos que tarda en verse, queda lo último.
- **Cerrar la otra pestaña** en el medio segundo que aplaza su cambio lo pierde si no hay sesión.

**Aprobado por el propietario el 26/12/2026, en la conversación de trabajo:** los cinco mensajes nuevos de G4 y las cuatro pantallas de la maqueta de G2-b y G5, con tres ajustes: al no poder
restaurar no se afirma nada de la nube; «no cabe» solo si el fallo es de espacio; y el aviso de que algo solo está en la nube va en ámbar, no en rojo.

**No recomiendo** activar `guardado-atomico.js` para esto: solo protege a quien lo usa, exige esperar antes de leer al arrancar y no resuelve una pestaña atrasada.

## Cómo funciona ahora con varias pestañas

`pestana-atrasada.js`, sin textos ni pantallas nuevas:

- **Cada pestaña recuerda qué leyó de cada clave.** Si otra la ha cambiado y esta no, coge lo del dispositivo. Si solo ha cambiado esta, escribe. Lo que no cupo cuenta
  como cambio propio sin guardar.
- **Cuándo se pone al día:** al avisar el navegador, al volver a la pestaña, al cambiar de pantalla y antes de cada guardado y de cada envío.
- **Lo que está a medio escribir no se toca.** Los datos se actualizan al momento; el repintado espera a que no haya nada a medias.
- **Los ajustes se comparan uno a uno**, porque la nota de salud del día se guarda dentro de ellos.
- **Las pestañas comparten la revisión de la nube** de la que parte lo guardado y publican por turnos. Así no hay conflictos inventados ni copias repetidas.
- **Si dos cambian lo mismo sin haberse leído**, la segunda no se apunta la revisión de la primera: la nube la rechaza y se pregunta, como antes.
- **Lo que se publica se vuelve a componer al tener el turno** si algo ha cambiado desde que se preparó (usuario, revisión, datos). La revisión de partida se fija a la
  vez que los datos y no se mueve durante la escritura. La primera versión de esta corrección no lo hacía: podía borrar **en la nube** lo que acababa de subir otra.
- **Si otra pestaña no suelta el turno, no se compite.** El cambio sigue pendiente y se reintenta. En un navegador sin turnos, la nube solo acepta a quien parte de la
  última revisión; la rechazada vuelve a componer si ya tiene lo de la otra, y si no, pregunta.
- **La bandeja de envío sabe qué pestaña dejó cada cambio y dice qué ha hecho de verdad.** Lo que otra solo tiene ahí no se sustituye: lo de esta se guarda aparte y,
  resuelto lo primero, se ofrece lo segundo. Ninguna de las dos versiones se impone sola.
- **Cada escritura en la bandeja tiene su propia identidad.** Un acuse solo retira o actualiza la que leyó: un cambio que entre mientras tanto sigue ahí. La fecha no
  bastaba, porque dos escrituras pueden caer en el mismo milisegundo. Si no se puede retirar, no se da por retirada: siguen el contenido y su marca.
- **Leer lo pendiente no es retomarlo.** El servicio de sesión avisa cada vez que se vuelve a una pestaña y la app releía la bandeja: después podía sustituir o retirar
  lo de otra. Ahora solo se retoma lo que se elige en la pregunta o lo que continúa la carga.
- **Una pregunta que se ha quedado vieja no se aplica.** Si otra pestaña cambia o publica algo con ella a la vista, al contestar se vuelve a leer todo y, si aún hay
  algo que decidir, se pregunta de nuevo.
- **Si lo último no cupo en la bandeja pero sí en el dispositivo, vale lo del dispositivo**, no lo anterior de la bandeja.
- **Lo pendiente que la nube ya tiene no es otra versión**: se retira sin preguntar.
- **La revisión compartida no retrocede** cuando un acuse llega después de que otra pestaña haya apuntado una posterior.

- **Si las dos han cambiado la misma lista, se juntan por identidad** a partir de lo que cada una leyó: altas, bajas y cambios de elementos distintos.
  - *Se junta:* partidas propias (`id` y mes, la misma identidad con la que el estado canónico quita repetidos; el tipo no las distingue), proyectos, registro de decisiones, reales, cambios de partidas, nombres,
    clasificación de movimientos y presupuesto por partida.
  - *No se junta:* saldos (el importe y su fecha van a la par), deuda, cierres, presupuestos y flujo de decisiones. Tampoco una lista reordenada, con elementos repetidos o sin
    identidad. Dos altas de la misma liquidación o del mismo cierre tendrían `id` distintos y contarían doble.
  - *Cada elemento es indivisible:* el importe de una y el mes de la otra darían una partida que nadie ha escrito.
  - *Mover una partida* es quitarla de un mes y ponerla en otro. Si la otra pestaña también ha tocado esa serie, la serie entera es un choque: si no, saldría dos veces. Lo mismo si
    una la quita entera, o le quita un mes, y la otra le pone otro.
  - *Una lista con orden* (proyectos, decisiones) no se junta si cualquiera de las dos la ha reordenado. En las partidas el orden lo pone el estado canónico.
  - *Cruces entre listas:* quitar una partida en una y ponerle en la otra un real, un ajuste, un nombre o una clasificación es un choque. Con sesión se pregunta. Sin sesión se conservan
    las dos cosas y el real queda sin partida, como hasta ahora. No cubre una serie del libro ocultada por su nombre.
  - *Una importación entra entera.* Si la otra pestaña ha importado, lo de aquí se pone encima; solo un mismo dato cambiado en las dos es un choque. Antes, anotar un real en la pestaña
    atrasada borraba todos los importados y dejaba el lote como hecho. Con una importación a medias aquí no se junta nada. Antes de importar, la pestaña se pone al día.
- **Los almacenes que cada pantalla guarda aparte** (saldos de cierre, días de cargo) ya no vuelven al valor de la nube si otra pestaña los cambia durante la carga. Si la nube
  también lo ha cambiado, se pregunta.
- **Una marca sin contenido no pregunta si los datos ya son los de la nube.** Pasaba al recargar justo cuando empezaba un guardado automático.

**Al publicarlo:** una pestaña que siga abierta con la versión anterior conserva el defecto hasta que se recargue, y una nueva puede coger lo que ella pise.
**Sin cubrir:** los almacenes que cada pantalla guarda aparte (fiscal, nombres de movimientos) ya se leían del dispositivo al usarlos; otra pestaña abierta los
enseña al repintar, no al momento.

## Aclarado: «pendiente» unos segundos después de publicar

Codex vio `pending=true`, revisión 3, cinco segundos después de que la nube tuviera el cambio. **No es un defecto: la prueba esperaba la señal equivocada.** Ocho
ejecuciones con la CPU saturada, tres a la vez:

| Paso | Cuándo |
|---|---|
| La cabecera de la nube apunta al cambio | 0,4–1,0 s |
| Acaban las tablas auxiliares, llega el acuse y se retira lo pendiente | 2,5–4,5 s |
| Segunda pasada de la cola: no hay nada nuevo y no crea otra copia | 0,05 s después |

En las ocho, una sola copia nueva y la cola en 3 de 3. La prueba espera ahora el acuse, cuenta las copias y comprueba que al reabrir no se vuelve a ofrecer.

## Límites

- El CI la ejecuta solo en Chromium. El grupo de dos pestañas también se ha pasado a mano en WebKit. iPhone real, sin comprobar.
- La nube es simulada: no reproduce permisos, latencia ni límites reales.
- G4 simula el fallo de un almacén concreto. Cuál falla de verdad depende del navegador y del tamaño de los datos.
- No se ha medido con qué frecuencia el hogar tiene dos pestañas abiertas. La app instalada y una pestaña del mismo navegador podrían compartir almacén, según el sistema.
- Si el sistema congela una pestaña con el turno cogido, las demás esperan con lo suyo pendiente hasta que se cierre. No se ha comprobado si pasa en iPhone.
- Cerrar un mes y restaurar una versión de la nube publican por su cuenta, sin turno: los protege la comprobación de revisión de la nube.
- Con el dispositivo lleno, un cambio tarda un instante en llegar a la bandeja. Si la pestaña se cierra justo en ese momento, se pierde. En ese caso ya está a la vista el
  aviso de que no cabe.
- Lo que escribe una pestaña tarda unos milisegundos en verse en otra (medido: hasta 3). Si las dos guardan dentro de ese hueco, queda la última.
- Sin ensayar: apagón o cierre forzado a mitad de una escritura, y restaurar una copia con la sesión iniciada.

## Cómo repetirlo

`npx playwright test --project=e2e guardado-fiabilidad --trace off`

## Sincronización entre pestañas en pestana-atrasada.js

Varias pestañas abiertas a la vez (26/12/2026; G1, G3 y G6 de docs/GUARDADO_FIABILIDAD_2026-12-26.md). Cada guardado reescribe el estado entero con lo que la pestaña tiene en memoria: una que se quedó atrás, solo con abrir Hoy, borraba lo hecho en otra, aquí y en lo pendiente de subir, o pedía elegir entre «dos versiones». Ahora cada pestaña recuerda qué leyó de cada clave. Si otra la ha cambiado y esta no, coge lo del dispositivo; si solo ha cambiado esta, escribe. Si las dos han cambiado la misma, se juntan los elementos distintos (G2, `pestanaJuntar`). Si han cambiado el mismo, quedan las dos versiones y se pregunta (pestana-decidir.js). En lo que no se junta queda el último, y con sesión la nube pregunta: esa pestaña no se apunta la revisión de la otra. Sin aviso ni recarga: los datos se ponen al día al momento y la pantalla se repinta cuando no hay nada a medio escribir.

G2: lo que se puede juntar elemento a elemento si las dos pestañas lo han cambiado, y cómo se reconoce cada uno. Cada elemento es indivisible: el importe de una y el mes de la otra darían una partida que nadie ha escrito. Lo que no está aquí no se junta: saldos (importe y fecha van a la par), deuda, cierres, presupuestos e importaciones. La misma identidad con la que el estado canónico quita repetidos (canonical-state.js): si aquí fueran dos y allí una, al recargar se perdería la otra.
