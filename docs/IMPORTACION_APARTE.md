# Preparar una importación sobre copias (22/12/2026)

`importar-aparte.js`. **La app no lo carga.** Es el paso 1 de `docs/GUARDADO_ATOMICO_PRUEBA.md` (#916): saber qué escribiría una importación antes de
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

## Qué cambia en la app publicada

Nada visible. `storageGet`, `storageSet`, la petición a la nube y el final de `datosImportarApply` miran si hay una preparación abierta. Nadie la abre todavía.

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

1. **Orden:** preparar, guardar con `guardado-atomico.js`, y solo con «confirmado» llamar a `aplicar()`.
2. **`aplicar()` se niega si cambian los datos en memoria.** No ve lo que solo está en el almacén: ignorados, cobertura, confirmaciones automáticas y
   huellas. Quien espere entre preparar y guardar tiene que comprobar también esas claves justo antes de escribir. Si no hay espera, no puede ocurrir.
3. **Sin esperas.** Una importación con `await` se rechaza, pero lo que tuviera detrás seguiría corriendo sobre los datos reales: no se le debe pasar una.
4. **Datos nuevos.** Una variable de datos que se añada a la app debe entrar en `DATOS`. Si la importación la cambia, las pruebas lo detectan.
5. **La sesión de importación** no se copia y puede compartir movimientos con lo preparado: ni la importación ni la pantalla deben modificarla hasta aplicar.
6. **No cubre** la importación de Excel, la de facturas ni otras acciones. Tampoco se ha ensayado en Safari ni con una nube real.
7. **Guardados pendientes.** Si se espera entre guardar y aplicar, un guardado que la app ya tuviera programado podría escribir lo antiguo encima. Hay que
   detenerlos o no esperar.
