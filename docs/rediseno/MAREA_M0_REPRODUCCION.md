# Marea · comprobaciones de partida

El 29/12 el propietario pidió iniciar Marea en paralelo con privacidad, edición simultánea y las validaciones de GitHub. Este borrador adelanta las pruebas de M0. La publicación y el cambio de aspecto siguen pendientes. No cambia cálculos ni datos de la aplicación.

## Reproducción local

Partir de la demo pública en 898eb99a, instalar los navegadores de Playwright y ejecutar desde la raíz. Se admite PLAYWRIGHT_CHROMIUM_PATH para indicar el ejecutable de Chromium.

```sh
npm run build:site
node tools/probar-marea-cuatro-vistas.cjs
node tools/probar-marea-cuatro-vistas.cjs --webkit
node tools/probar-marea-identidad.cjs
```

La primera prueba fija el 28 de diciembre de 2026 a mediodía en Madrid. Desde Hoy abre el origen del importe y sigue los enlaces a Previsión y Control. Lee el mínimo de Agenda y el cierre de Previsión del 7 de enero, justo antes del cobro del día 8. Usa dos cuentas, sin efectivo, y un suelo de 1.500 €. Los escenarios manuales solo sustituyen la declaración en memoria y mantienen fijo el calendario para aislar la causa. No prueban el guardado del formulario.

|Origen|Control, suma bancaria|Apertura del motor|Cierre del 7 de enero|Agenda sobre el suelo|Disponible de Hoy|Diferencia|
|---|---:|---:|---:|---:|---:|---:|
|Estimado|10.350 €|13.244 €|12.621 €|11.121 €|8.227 €|2.894 €|
|Declarado|10.350 €|13.244 €|12.621 €|11.121 €|8.227 €|2.894 €|
|Declarado igual a la apertura|13.244 €|13.244 €|12.621 €|11.121 €|11.121 €|0 €|

Control señala «sin fecha» para el estimado. En el caso manual consta el 28 de diciembre. Previsión redondea el cierre a 12.620 € por el horizonte de diez días. La comparación usa los 12.621 € de la serie. Este redondeo se comprueba por separado.

La prueba de paridad futura se reproduce con `node tools/probar-marea-cuatro-vistas.cjs --exigir-paridad`. Debe fallar en la base actual. El saldo inicial del motor menos el saldo conocido explica íntegramente el desfase de esta demo. En M0-c, al partir de 10.350 €, se esperan 9.727 € de cierre y 8.227 € sobre el suelo. Si queda un residuo, detener la corrección. No inferir esta igualdad para un mínimo intradía distinto del cierre.

## Identidad de la deuda

La segunda herramienta caracteriza el modelo antes de corregir las etiquetas. Comprueba uno y varios componentes, igualdad de capital sin vínculo y ausencia de plan. La demo conserva 12.000 € en total. El agregado de 6.000 € procede de Entidad A y recibe el nombre Cetelem por código. No permite identificar deudas reales del hogar.

Queda por aclarar el alcance de la cuota en la cabecera de Contratos. En la demo aparece 0 € al mes, mientras el plan reúne 36 cuotas de 185 €. Preservar el acceso al original y evitar contar dos veces capital y cuotas. No se modifica esa cabecera en este borrador.

## Ensayo de desglose por cuenta · 30/12

Con la demo compilada mediante `npm run build:site`, ejecutar `node tools/probar-marea-cuatro-vistas.cjs --ensayar-cuentas` y repetir añadiendo `--webkit`. El ensayo toma los dos saldos de Control y la fecha común de la simulación, proyecta hasta el 31 de enero y genera la vista de Previsión en un contenedor separado. Comprueba que la suma de ambos bancos coincide al céntimo con el cierre del 7 de enero y que Agenda usa ese cierre para su mínimo. El redondeo de la etiqueta a diez euros sigue vigente.

El ensayo vuelve a pintar la vista original y mantiene intacta la comprobación de la aplicación publicada. `--exigir-paridad` continúa comprobando la interfaz real. Antes de conectar en producción hay que conciliar los escenarios que leen directamente el calendario original, las fechas de los saldos de extracto y el cálculo de Fin de mes. Si falta una cuenta o el desglose no cuadra, la proyección por cuenta devuelve `null`.

### Dos cierres de extracto en el ensayo de M0-c

Ejecutar `node --test tests/marea-proyeccion.test.cjs`. El contraste usa el cierre de ambos bancos del día anterior como apertura del día siguiente. Solo acepta cuentas identificadas, cadenas continuas al céntimo en cualquiera de los dos sentidos y un saldo final inequívoco que coincide con Control. Conserva el recorrido completo de Agenda y compara por separado el mínimo hasta justo antes del ingreso.

`cierreConfirmado` es evidencia sintética en la prueba. El último movimiento de un extracto por sí solo no confirma el cierre del día. No deducir ese campo de la fecha del último apunte. Faltan la validación de cobertura en la fuente real y la conexión a la interfaz. Si falta una cuenta, las fechas difieren o hay un ingreso pendiente desde el último saldo, conservar el aviso y la vista original. Un resultado nulo nunca equivale a cero euros.

### Cobertura de importación y cierre diario

En `cobertura-ui.js`, `coberturaRegistrar` usa `coberturaVista` para distinguir el periodo declarado del deducido. El primero acredita que la revisión mostró el intervalo al hogar al confirmar la importación. El registro admite periodos sin movimientos en los extremos. `canonical-ledger-coverage.js` agrupa por cuenta, fechas y fuente y elimina duplicados. Dos importaciones pueden compartir el mismo registro. El rango no identifica un lote ni certifica un saldo de cierre.

En el ensayo, cada cuenta debe conservar un rango declarado que cubra sus filas y termine el día anterior a la apertura. Se consulta el registro normalizado en cada comparación. Si al deshacer desaparece el rango, se descarta la proyección. La prueba exige además evidencia independiente de cierre. Excel y CSV aportan fechas, importes y saldos de apuntes, sin garantía de cierre del día. Mantener desactivada esta ruta en la aplicación. No pedir confirmación adicional durante la importación ni alterar datos antiguos. Proseguir con la ruta de saldos manuales de hoy y estimados identificados.

### Agenda completa en el navegador de ensayo

Tras compilar la demo, ejecutar `node tools/probar-marea-cuatro-vistas.cjs --agenda-completa` y repetir con `--webkit`. Para el control repetir sin `--agenda-completa`. El ensayo de Playwright inyecta el adaptador exclusivamente en el perfil local. Previsión y Agenda reciben la misma serie al pintar. Se mantienen las filas anteriores al corte, todos los días futuros y el calendario original del motor. La prueba lee la apertura del conjunto realmente utilizado por Agenda y contrasta el origen por separado.

En los tres escenarios de demo se conservan 3.684 días. El ajuste del saldo estimado y del manual de hoy conduce al mismo margen anterior al cobro. Cuando el saldo ya coincide con la apertura, el ajuste es cero. La cifra de cierre sigue redondeada a decenas en el gráfico, aunque el contraste de saldos opera en céntimos. Sin adaptador permanece la lectura anterior. Los extractos, orígenes mixtos y fechas antiguas quedan fuera de esta ruta.

Antes de llevarlo a la aplicación comprobar el coste de proyectar todo el horizonte en cada repintado, validar cambios de escenario, filtros y movimientos de fecha, y exigir igualdad entre el saldo de Hoy y la suma por cuenta. No activar desde URL, preferencias ni datos sincronizados.

### Contraste previo y coste de la proyección

El ensayo de Agenda completa usa los saldos del último modelo de Hoy y calcula el total con FinanceCanonicalHomeMargin. Contrasta cada cuenta y la suma en céntimos antes de proyectar. Sin modelo, con importes incompletos o incluso con un céntimo trasladado entre cuentas se conserva la serie de origen. El recorrido comprueba también la identidad de la serie devuelta al alterar el total en un céntimo. La prueba unitaria alterna planes con las mismas fechas y adelanta un día el corte.

El campo ms mide la transformación de las filas, excluido el pintado del DOM. Con 3.684 días se observaron 69–315 ms en seis lecturas locales. Evitar el recálculo ante cambios puramente visuales. No reutilizar resultados solo por identidad del array o por las fechas extremas, porque pueden cambiar movimientos intermedios.

### Reutilización en el ensayo de Agenda

Con `--agenda-completa`, Playwright mantiene una única proyección en memoria en el perfil de prueba. Se exige el mismo motor y la misma serie, junto con igualdad de fechas, saldos y contenido de las filas frente a una copia independiente. Esto incluye eventos y puntos internos. La comparación está pensada para los registros y arrays de datos del motor diario. Se descarta la lectura anterior al detectar cambios. No se guarda en el navegador al cerrar la página.

La prueba entra por «Ver la agenda de cobros y pagos», cambia de 30 a 7 días y vuelve a 30. Comprueba que se conserva la identidad de la serie y se recupera el mínimo con su fecha. En la demo de 3.684 días la lectura de los dos cambios tardó 29 y 57 ms en Chromium, 49 y 52 ms en WebKit. Son muestras locales sin el coste del DOM. Sigue siendo necesario recorrer la serie al comparar y mantener una copia mientras la vista está activa. Antes de activar en producción medir coste de memoria, primera carga y latencia completa de la interacción, y descartar la copia al cambiar de sesión o de hogar.

### Sesión, hogar y cambios de ventana

El perfil de ensayo proporciona referencias opacas de sesión y hogar. La relectura olvida la copia al cambiar cualquiera de las dos o al salir de la página. Sin ambas referencias se devuelve la serie original y se omite la caché. Se prueba el regreso al mismo hogar con idénticos saldos y filas. Esto comprueba exclusivamente la vida útil de la copia en memoria. No valida P0 ni sustituye las pruebas de limpieza del DOM, almacenamiento y pestañas al salir de la cuenta.

Solo con el adaptador de ensayo, el cambio de ventana sustituye la sección de Agenda si se conservan la proyección, el día y el suelo. En otro caso se usa el repintado completo. Se comprueba que el gráfico sigue conectado, que el botón elegido tiene foco y estado pulsado, y que al volver se recuperan fecha y mínimo.

Para medir, ejecutar las dos variantes de navegador en serie con perfiles nuevos. El reloj financiero está fijado, las duraciones usan performance.now(). Carga hasta Hoy parte del inicio de navegación y espera a la ficha visible. Apertura de Previsión incluye el clic automatizado y espera al título del día. Ventana se mide desde la captura del clic. En los tres casos se espera a dos fotogramas como aproximación al pintado. Son mediciones locales sobre una demo interceptada, sin latencia del servidor ni interacción con cuentas reales.

| Motor a 390 px | Carga de Hoy | Apertura inicial de Previsión | 7 días | 30 días |
| --- | ---: | ---: | ---: | ---: |
| Chromium | 4304 ms | 1292 ms | 130 ms | 254 ms |
| WebKit | 4468 ms | 3066 ms | 72 ms | 253 ms |

Una muestra por celda. La carga inicial requiere revisión independiente. En la primera ejecución paralela WebKit agotó la espera de Control. Se centró el acceso antes de pulsar como en Previsión y se completó el recorrido en ambos motores. No se ha establecido la causa del fallo inicial.
