# Marea · relevo y revisión de Hoy

Acuerdo del propietario del 30/12/2026. Prevalece sobre el enfoque incremental de M1 y M2. El propietario ha dado el visto bueno para avanzar desde las cuatro maquetas de Marea 2 con la condición de conservar todas las funciones. La aplicación integrada aún requiere validación.

## Si entra Claude

1. Esperar una orden expresa del propietario. El agotamiento de uso de Codex por sí solo no activa el relevo. Leer [tablero vivo](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8153243101), #975, PR, Actions y actividad reciente. Confirmar en #854 responsable, alcance, rama y último SHA. Si hay trabajo activo, coordinar antes de editar. La autorización especial de integración de Codex no se transfiere.
2. Trabajar en rama propia desde la última base comprobada. Mantener el piloto publicado mientras se prepara la nueva interfaz. Respetar cambios ajenos, cálculo canónico y almacenamiento. Solo demo sintética, perfiles limpios y nube simulada. P0 sigue aislado.
3. Al concluir cada bloque, dejar en #854 SHA, pruebas, diferencias, pendientes, decisiones del propietario y siguiente acción. Al devolver el relevo indicar qué queda activo y evitar dos responsables simultáneos.

## Método acordado

Primero navegación global y Hoy juntos, después Control, Movimientos e importaciones, Plan con Agenda y Previsión, Patrimonio con deuda y contratos, Decidir y simuladores, Ajustes y cuentas. Se pueden inventariar otras áreas en paralelo.

- Usar las dos [maquetas](../propuesta-marea-2026-12-28/) como referencia vinculante de composición, menús, contenido, tipografía, movimiento, ilustraciones y controles. Conservar mar Canvas, casa, faro, arrastre, fechas, pausa, efecto adicional ante urgencias y movimiento reducido. Distinguir saldo fechado, suelo y disponible hasta cobrar. Sin inventar ingresos ni previsiones.
- El responsable técnico inventaría cada función, incluidos atajos, excepciones, permisos, formularios, deshacer y estados vacíos. Si existe en ambas, reproducir. Si solo existe en la app, proponer su ubicación Marea. Si solo existe en la maqueta, contrastar utilidad y datos. Si parece duplicada, consultar antes de simplificar. Ninguna eliminación, fusión o alteración de comportamiento sin permiso.
- Entregar al propietario una propuesta navegable por pantalla para escritorio y móvil con comparativa visual, diferencias, acciones reubicadas y dudas estratégicas. Probar teclado, ampliación, foco, historial, cifras ocultas, red ausente, Chromium y WebKit. Comparar importes al céntimo y resultados de cada acción. Revisar movimiento y capturas con la misma fecha, datos y tamaño.
- Exigir aprobación visual de la pantalla antes de sustituirla, segunda revisión documentada del SHA, CI verde, protecciones intactas y verificación individual en Pages antes de otra integración. Marea por defecto solo en pantallas terminadas, probadas y aprobadas. En las demás mantener Tabler marino y coral.

## Marea 2 · referencia revisada

Abrir [escritorio.html](escritorio.html) o [movil.html](movil.html) en el navegador correspondiente. Estas dos copias reproducen las vistas presentadas al propietario. No introducir datos reales ni llevar a producción los valores de ejemplo, los nombres de entidades o los cálculos de estas simulaciones.

- **Hoy** conserva el mar animado. Incluye acciones directas, indicadores y acceso al detalle.
- **Ver todo el detalle** abre una pantalla con Resumen, Mes, Caja, Patrimonio y deuda, Seguimiento y Mi hogar.
- **Control de cuentas** muestra dos tarjetas con la distribución del saldo y mantiene los controles de la referencia.
- **Agenda** ofrece Calendario, Cronología y Marea. El intervalo de 45 días pertenece a esta simulación.

### Reproducción local

Ejecutar `python3 preparar.py` desde esta carpeta. El generador aplica a las referencias de diciembre las adaptaciones de navegación iniciales y los tres fragmentos de texto JavaScript destinados al interior del documento. Los HTML resultantes son independientes. No editar a mano los HTML generados.

Con Playwright y sus navegadores instalados, ejecutar `node probar.cjs`. Las pruebas interceptan las peticiones, usan exclusivamente los documentos locales y comprueban fecha y foco entre Hoy y Agenda, los tres modos, las tarjetas bancarias, los seis apartados de detalle y el paso de Seguimiento a Bandeja.

### Condiciones de integración

[Rutas](RUTAS.md) cruza identificadores y [Navegación](NAVEGACION.md) documenta la primera propuesta y las acciones pendientes. Mantener los [19 grupos de Hoy](../MAREA_HOY_PARIDAD.md) como requisitos de resultado. No dar por cubiertas las cinco áreas actuales por el mero hecho de tener seis apartados en la demo. Verificar los resultados al céntimo, los flujos de edición, los accesos de vuelta, la privacidad y los estados con margen, justo, riesgo, sin saldo y cobro pasado. Conectar el motor solo en rama aislada. El desfase de Agenda documentado en M0-c impide asumir que las cuatro vistas ya coinciden.

## Probar Hoy con el motor diario

Desde esta carpeta, con Node y Playwright disponibles, ejecutar:

```sh
node conectar.cjs /tmp/marea-hoy
node paridad.cjs
node probar.cjs --motor
```

Los HTML generados son autónomos. Mantienen los datos sintéticos de las maquetas y usan el motor diario y el contrato de previsión del repositorio para la curva y el disponible. No leen cuentas ni sincronizan. Los cuatro indicadores leen el escenario de demostración. Salud combina cinco factores sintéticos con el motor canónico. Gasto y capacidad usan el plan, y el margen de reserva usa el saldo del escenario. La reserva objetivo sigue siendo de ejemplo. Las acciones siguen simuladas. Ejecutar `node --test indicadores.test.cjs` para probar cambios de ingresos, saldo cero y cifras ocultas.

La prueba de paridad compara en Chromium el primer fotograma estable con movimiento reducido y dos proyecciones al céntimo, incluida una compra de 10,01 €. La prueba de navegación usa Chromium y WebKit. Sin `--motor` comprueba los originales. Estas pruebas no acreditan todavía la equivalencia funcional de los 19 grupos de la aplicación.

## Los seis accesos de Hoy

Ejecutar `npm run build:site` en la raíz. Desde esta carpeta ejecutar `node probar-destinos.cjs` y `node probar-destinos.cjs --webkit`. Cada recorrido abre una maqueta con datos de ejemplo y extrae los seis accesos de la barra. El ensayo los monta en el contenedor de atajos de la aplicación compilada, en un perfil limpio y con las peticiones externas bloqueadas.

Control de cuentas, Agenda, Registrar gasto, Simular y Ver todo el detalle delegan en los botones de la aplicación. Se comprueba su disponibilidad al montar y al pulsar. Importar utiliza la ruta delegada `data-home-nav="datos-importar"` y debe abrir la pestaña de importación. La prueba comprueba el destino visible, el cierre de los dos diálogos sin guardar, la expansión y el cierre del detalle y la vuelta a Hoy desde las tres rutas. Es un ensayo de integración en memoria. No sustituye la vista publicada ni comprueba permisos de servidor, edición de saldos o persistencia.

## Lectura de Caja

Tras compilar la demo, ejecutar `node probar-caja.cjs` y `node probar-caja.cjs --webkit`. El ensayo lee el modelo de Hoy en la aplicación compilada con datos sintéticos. Calcula el mínimo con el mismo contrato que Hoy y pasa exclusivamente fechas e importes a la pestaña Caja de cada maqueta en memoria. Se omiten los indicadores de ejemplo en esa pestaña para evitar mezclar orígenes.

La prueba compara saldo, mínimo, suelo, disponible, reserva y margen al céntimo. Repite con una variación de 37 céntimos en una copia del saldo y sin filas de previsión. Solo admite el escenario de demostración con saldo conocido del día. No cambia datos guardados ni conecta la portada publicada.

El ensayo también adelanta el reloj un día sin actualizar el saldo. Tanto en ese estado como sin previsión, Caja debe retirar importes y barra y ofrecer Control de cuentas. Al volver a un saldo vigente, ejecuta la acción de privacidad de la maqueta, comprueba los seis importes y la barra en ambos modos y exige el acceso a Agenda. Se prueba la representación de Caja tras cambiar el estado, no la disponibilidad del botón de privacidad en cada menú.

## Cifras ocultas

Ejecutar `node probar-privacidad.cjs`, también con `--webkit` y `--motor`. Oculta desde el menú de cada formato, recorre las pantallas, ventanas y apartados, recarga y vuelve a mostrar. Busca importes en textos, nombres accesibles, campos y el árbol accesible. La capa está en `fragmentos/privacidad.js.txt` y revisa todo lo que se pinta. El estado se recuerda en este navegador. Con las cifras ocultas, los campos de importe pasan a ser de contraseña: se puede escribir en ellos, sin las flechas del campo numérico, y los puntos siguen indicando cuántas cifras tienen. Curvas, vasos, nivel del agua y meses de colchón siguen a la vista.
