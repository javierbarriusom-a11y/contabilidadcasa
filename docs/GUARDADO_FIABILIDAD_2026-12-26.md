# Fiabilidad del guardado · matriz de cobertura (26/12/2026)

P1 de Codex ([#854, 8091641477](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8091641477)). Base: `main` `bdaa7e756cf3569f63efa88daea65e40d90dc98f`.
**Solo pruebas y documentación.** La app no cambia. Datos ficticios y nube simulada.

## Respuesta corta

- **Lo que añadió #960 funciona.** Un cambio que no cabe se avisa, se copia y se reintenta, y tras recargar no se pierde ni se duplica lo guardado.
- **El riesgo grave es otro: dos pestañas abiertas a la vez.** La que se quedó atrás guarda el estado entero al abrir Hoy, sin que nadie toque nada, y pisa lo
  que hizo la otra. Sin sesión, o con sesión y sin red, el cambio se pierde y nadie avisa.
- **Dos mensajes afirman lo contrario de lo que ha pasado:** «Restauración completada» y «guardados en este equipo» o «a salvo», sin haber guardado.

`guardado-atomico.js` sigue siendo un prototipo que la app no carga. Sus pruebas no protegen nada en producción.

## Defectos

Todos en `tests/guardado-fiabilidad.spec.cjs`, grupo «DEFECTO». Esas pruebas describen lo que pasa hoy; al corregirlo tendrán que cambiar.

| | Situación | Esperado | Observado | Gravedad |
|---|---|---|---|---|
| G1 | Sin sesión, dos pestañas. En A se añade una partida y se borra otra. En B solo se abre Hoy | Queda lo de A | Se pierde la añadida y vuelve la borrada. Sin aviso | **Alta** |
| G2 | Sin sesión, A y B cambian cosas distintas | Quedan las dos, o se pregunta | Solo queda la última. Sin aviso | **Alta** |
| G3 | Con sesión y sin red, A tiene un cambio por subir. En B solo se abre Hoy | Lo pendiente de A sigue | B lo sustituye en la cola de envío y en el dispositivo. Al reabrir no está en ningún sitio | **Alta** |
| G4 | Restaurar una copia y que un dato no quepa | Todo o nada, y decirlo | «Restauración completada». Al recargar, unos datos son de la copia y otros de antes | **Alta** |
| G5 | Un cambio no cabe | Todos los mensajes coinciden | El aviso dice que no se ha guardado; el estado, «Cambios guardados en este equipo» o «La versión local está a salvo» | Media |
| G6 | Con sesión y red, A publica. En B solo se abre Hoy | B se pone al día | B pide elegir entre «dos versiones» sin haber cambiado nada. Elegir la de B retiraría lo de A de la versión vigente | Media |

**Causa de G1, G3 y G6.** Al abrir Hoy, `recordHomeHealthScoreSnapshot` anota la nota de salud del día. Eso llama a `saveScenarioSettings` y a
`queueRemoteSave`, y `saveLocalSnapshot` reescribe todas las claves del estado (hasta 32) con lo que esa pestaña tenía en memoria. En una comprobación aparte, abrir Movimientos hizo lo mismo.
Ninguna pestaña escucha los cambios de las demás. La cola de envío guarda un solo registro por usuario, así que la última pestaña gana.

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
| Reintento sin pisar otra pestaña | `guardado-fallido.spec` | Se cumple en los almacenes propios; en el estado principal, **G1 y G2** |
| Con sesión, sin sitio y sin red, y reabrir | `guardado-fiabilidad.spec` | La cola lo conserva y lo publica una vez. **Nueva** |
| Falla la cola de envío (IndexedDB) | `guardado-fiabilidad.spec` | Se recupera del dispositivo, se publica una vez y no se vuelve a ofrecer. **Nueva** |
| Fallan los dos a la vez | `guardado-fiabilidad.spec` | Se pierde, como es inevitable, pero el estado dice «a salvo»: **G5** |
| Copia con el aviso puesto, restaurada sin red en un perfil limpio, al céntimo | `guardado-fiabilidad.spec` | Se cumple. **Nueva** |
| Nube: dos equipos, sesión caducada, copias dañadas | `nube-dos-versiones.spec` | Se cumple. Ya existía |
| Nube lenta mientras otra pestaña borra | `guardado-fiabilidad.spec` | Lo borrado no vuelve a la nube y el conflicto se dice. **Nueva**. Hasta el siguiente guardado, esa pestaña enseña el dato viejo como «Sincronizado» |
| Dos pestañas abiertas a la vez | `guardado-fiabilidad.spec` | **G1, G2, G3 y G6**. Solo estaba cubierto volver a entrar en una pestaña sin cambios |

`docs/ALMACENAMIENTO_LLENO_DIAGNOSTICO.md` es anterior a #960: su propuesta 1 está hecha en parte (hay aviso, pero el mensaje de estado no cambió: G5) y la 3 está hecha
para los datos del hogar.

## Corrección, en el orden que ha fijado Codex

[Respuesta de Codex, 8092281088](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8092281088). En PR separadas; cada una convierte sus pruebas «DEFECTO» en regresiones
positivas.

1. **G1, G3 y G6.** Cada pestaña compara con la base que leyó, escribe solo lo suyo y, si no tiene cambios, se pone al día antes de leer, guardar o enviar. No se da
   por limpia una pestaña cuyo guardado ha fallado, ni se pisa lo que está a medio escribir. Hay un precedente en `nubeSinSesionOtraPestana`.
2. **G2.** Escribir solo las claves cambiadas **no basta**: dos altas distintas comparten la clave `customPlanningRows`. Hay que juntar por identidad, con borrados.
   Si las dos pestañas cambian **la misma** partida de forma incompatible, se conservan las dos versiones y **decide el propietario** cómo se resuelve.
3. **G4.** Restaurar todo o nada, como ya hace `importar-aparte.js` al importar, sin llevar una mezcla a la nube. El texto **requiere aprobación del propietario**.
4. **G5.** Un solo mensaje de estado, acorde con lo guardado de verdad. El texto **requiere aprobación del propietario**.

**No recomiendo** activar `guardado-atomico.js` para esto: solo protege a quien lo usa, exige esperar antes de leer al arrancar y no resuelve una pestaña atrasada.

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

- Solo Chromium: esta prueba no está en el trabajo de Safari. iPhone real, sin comprobar.
- La nube es simulada: no reproduce permisos, latencia ni límites reales.
- G4 simula el fallo de un almacén concreto. Cuál falla de verdad depende del navegador y del tamaño de los datos.
- No se ha medido con qué frecuencia el hogar tiene dos pestañas abiertas. La app instalada y una pestaña del mismo navegador podrían compartir almacén, según el sistema.
- Sin ensayar: apagón o cierre forzado a mitad de una escritura, y restaurar una copia con la sesión iniciada.

## Cómo repetirlo

`npx playwright test --project=e2e guardado-fiabilidad --trace off`
