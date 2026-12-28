# Preparar una importación sobre copias (22/12/2026)

`importar-aparte.js`. Desde la entrega «todo o nada», **la app lo usa al confirmar un extracto**. Es el paso 1 de `docs/GUARDADO_ATOMICO_PRUEBA.md` (#916): saber qué escribiría una importación antes de
escribirlo, sin que cambie nada si luego no se guarda.

## Qué hace

`FinanceImportarAparte.preparar(tarea, { storage })` ejecuta **el mismo código que importa de verdad**:

1. Copia los datos en memoria y pone las copias en su sitio.
2. Ejecuta la importación. Lee y escribe en el almacén recibido, no en el del navegador.
3. Devuelve los datos originales, también si algo falla, antes de ceder el turno.

La importación es síncrona. Mientras corre no puede ejecutarse nada más, así que ni la pantalla ni otra tarea ven las copias. Lo que tocaría la pantalla o la
nube se apunta y se hace en `aplicar()`.

## Por qué así y no función por función

Calcular los reales de una importación hipotética obligaba a pasar el estado por asignación, reglas, adelantos, partidas y meses firmados. Serían dos caminos
del mismo cálculo, con riesgo de separarse. Aquí solo hay uno. **Sustituye al resto de piezas previstas tras #917**, cuya función sigue siendo válida.

El precio es que la memoria activa cambia y vuelve en el mismo turno. Por eso las pruebas comparan **todas** las variables de la app, no una lista.

## Guardar todo o nada

`FinanceImportarAparte.importar(tarea)` prepara, guarda y solo entonces aplica. Para guardar:

1. Reúne los cambios, escribe primero lo que ocupa menos que antes y comprueba leyendo.
2. Si algo no se guarda, devuelve los valores anteriores y lo comprueba también.
3. Todo ocurre en un solo turno: ninguna otra acción de la misma pestaña puede meterse a mitad.

Qué ve el usuario:

| Situación | Aviso | Botones |
|---|---|---|
| No se guardó y nada cambió | «No se pudo guardar el extracto en este dispositivo…» (aprobado el 22/12) | Reintentar, Cancelar |
| El navegador no deja usar su almacén, o lo deniega al escribir | «Solo revisión» (aprobado el 22/12) | Importar, desactivado |
| La importación falla por un error de la app, antes de guardar | «Sin importar» (**pendiente de aprobación**) | Cancelar |
| Falló también la vuelta atrás | «Sin comprobar» (**pendiente de aprobación**) | Recargar |

**Por qué no usa todavía `guardado-atomico.js` (#916).** Ese prototipo protege además de un corte a mitad y de otra pestaña, pero exige que todos los
que escriben en la app pasen por él. Esto resuelve ya el caso habitual, quedarse sin sitio, sin tocar los demás guardados.

Si se cambia alguna fila con el aviso abierto, vuelve el botón «Importar» con sus bloqueos de siempre. El historial de cambios (`?v3=1`) se anota después de
guardar: así no ocupa el sitio que hace falta para volver atrás.

**Pendiente, igual que antes de esta entrega:** si falla el repintado cuando ya está guardado, los datos quedan bien, pero no se dice y la revisión sigue abierta.

**Lo que no cubre:** que el navegador se cierre justo durante la escritura, y que otra pestaña escriba en ese mismo instante. Ya ocurría antes.

## Comprobado

Con la app real, extractos inventados y hora fija (`tests/importar-aparte.spec.cjs`):

- **Preparar no se nota:** mismas variables, disco, pantalla y campos. Ninguna escritura, temporizador ni petición de red.
- **Aplicar da lo mismo que importar,** en cuatro casos: saldo con regla e ignorado, libro ya leído, segunda importación con filas repetidas y cargo anotado
  a mano que se sustituye.
- **Un fallo en cada una de las escrituras:** no queda rastro, y el reintento entra una vez e igual que en una app limpia.
- **Descartar una e importar otra** da lo mismo que importar solo la segunda.
- **Recarga y «Deshacer»** funcionan después de aplicar.
- **Con sesión iniciada simulada,** no se pide nada a la nube hasta aplicar.
- **Datos cambiados entre medias:** `aplicar()` se niega.

## Condiciones para usarlo

1. **Orden:** preparar, guardar y solo después `aplicar()`. `importar()` lo hace en un solo turno, así que 2 y 7 no pueden ocurrirle.
2. **`aplicar()` se niega si cambian los datos en memoria.** No ve lo que solo está en el almacén: ignorados, cobertura, confirmaciones automáticas y
   huellas. Quien espere entre preparar y guardar tiene que comprobar también esas claves justo antes de escribir. Si no hay espera, no puede ocurrir.
3. **Sin esperas.** Una importación con `await` se rechaza, pero lo que tuviera detrás seguiría corriendo sobre los datos reales: no se le debe pasar una.
4. **Datos nuevos.** Una variable de datos que se añada a la app debe entrar en `DATOS`. Si la importación la cambia, las pruebas lo detectan.
5. **La sesión de importación** no se copia y puede compartir movimientos con lo preparado: ni la importación ni la pantalla deben modificarla hasta aplicar.
6. **No cubre** la importación de Excel, la de facturas ni otras acciones. Tampoco se ha ensayado en Safari ni con una nube real.
7. **Guardados pendientes.** Si se espera entre guardar y aplicar, un guardado que la app ya tuviera programado podría escribir lo antiguo encima. Hay que
   detenerlos o no esperar.

## Las demás entradas (28/12/2026, #975)

Foto de un ticket, captura rápida, «Repetir hoy», tabla pegada o CSV, libro Excel y alta a mano pasan por `FinanceImportarAparte.todoONada`. Antes guardaban por pasos: si una escritura fallaba, al recargar podía
quedar el lote sin sus movimientos, o al revés, y la pantalla decía a la vez «confirmada» y «no está guardado».

- O se guarda todo o no cambia nada, ni en el disco ni en la memoria. El aviso sale junto al botón pulsado, que sigue ahí para repetir con lo que ya estaba escrito.
- Cancelar mientras espera su turno no guarda. Pulsar dos veces guarda una.
- Lo que toca la pantalla se aplaza con `alAplicar`.
- La foto del ticket se cifra después de guardar el movimiento, como antes: si falla, se avisa y el movimiento queda sin foto.
- El importador antiguo de extractos de Movimientos sigue en solo lectura y no se ha tocado.
