# PROJECT_STATE · archivo del 18 de noviembre de 2026 (sesiones 489 a 498)

> Movidas **sin resumir ni recortar** desde `PROJECT_STATE.md` el 10 de diciembre de 2026 (el documento había llegado a 121 entradas; regla de `tests/n32-estado-vivo.test.cjs`). El contenido es idéntico al que había.

## Cierre de sesión — 18 de noviembre de 2026 (498): DEC-20, verbos concretos en «Decidir esta semana»

- **El hogar:** «Continúa con lo que puedas hacer sin mí». DEC-20 es una de las correcciones que la décima auditoría (§6) deja hacer en paralelo porque no cambian cifras.
- **Qué cambia** (`app.js`, `UX_ALERT_DESTINOS`; `views/hoy-v2.js`): los avisos de Ajustes › Alertas en «Decidir esta semana» ya no dicen «Revisar alerta» ni llevan al Centro de alertas (de «Versiones anteriores»). Según su indicador:
  - saldo de la cuenta, caja mínima, colchón en meses y capacidad libre: «Ver la previsión» → Plan › Previsión (en el tema nuevo, el mismo camino que los avisos de FX-41, con su propio atributo para no confundirse con ellos);
  - ratio de deuda: «Ver la ruta de la deuda»; desviación de la cartera: «Rebalancear en Inversión»; concentración: «Ver la cartera»; decisiones vencidas: «Revisar las decisiones» (Ajustes);
  - un indicador que no esté en la tabla: «Ver la regla del aviso», a su regla.
- **Sin «Vence el»:** la fecha de esas reglas es cuándo revisar la regla (por defecto, 30 días tras crearla), no un plazo para decidir; se presentaba como fecha límite. Ahora van entre las que no tienen fecha, detrás de las que sí la tienen de verdad.
- **Visto al probar:** la demo dispara un aviso de caja. Con el primer intento llevaba el mismo atributo que los avisos de previsión de FX-41 y sus tres pruebas, que cuentan esos avisos, fallaron. No se tocaron: el aviso de la regla lleva su propio atributo y comparte el destino.
- **Pruebas:** nueva `tests/dec20-verbos-avisos.test.cjs` (3); versión de `app.js` (20261118dec20) en las seis que la fijan; e2e «DEC-20 · Verbos en «Decidir esta semana»» (`@safari`, 390 px).
- **Dos carreras en pruebas, encontradas por la batería y arregladas:**
  - e2e de DEC-40 (#640, ya publicado): el evento `toggle` llega un instante después del clic y la prueba leía antes lo anotado (1 de 4). Ahora espera a que esté.
  - e2e «XDA-03 · texto de un PDF» (anterior a hoy): esperaba el texto «3 movimientos», que puede verse antes de que el lote quede guardado, y leía los movimientos en ese instante. Ahora espera a los movimientos. Las dos, 40 de 40 en 8 repeticiones.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.769/6.769 (+3). **Batería completa de navegador en local: 461 de 463**; los 2 fallos, las carreras de arriba, arregladas y repetidas 8 veces en verde. Safari, solo en el CI.

## Cierre de sesión — 18 de noviembre de 2026 (497): DEC-40, lo plegado también es superficie (solo medir)

- **El hogar:** «Continúa con lo que puedas hacer sin mí». DEC-40 es P0 en la décima auditoría (§4.8, encaje XGO-01 y XGO-02) y no cambia pantallas: la auditoría vio que «uno entra, uno sale» se cumplía plegando.
- **Inventario** (`tests/helpers/superficie.cjs`, e2e «XGO-01 · Uno entra, uno sale»): además de los titulares, cuenta ruta a ruta los desplegables cerrados cuyo resumen se ve por defecto (fuera del menú, la cabecera y los diálogos, y no dentro de otro cerrado). `docs/gobierno/superficie.json` gana «plegados»: **151 en 32 rutas** (frente a 231 titulares; el que más, Ayuda con 14). Sin techo, solo registro; la misma e2e exige que coincida y los titulares no cambian.
- **Aperturas** (`views/plegados-medidor.js`, antes de `app.js`): marca los desplegables que vienen en `index.html` (id o pantalla + resumen sin cifras) y anota, en este navegador, cuántas veces se abre cada uno y el último día. Lo que se pinta con datos del hogar no lleva clave y no se anota.
- **Uso de la app:** «Desplegables: N de M abiertos en los últimos 60 días en este navegador», con el día desde el que se anota; hasta tener 60 días no propone retirar ninguno, y después dice cuántos son candidatos (se decide con el hogar).
- **Pruebas:** nueva `tests/dec40-plegados.test.cjs` (4); `xgo01-uno-entra-uno-sale` comprueba «plegados» (1 más) y la llamada nueva; e2e «DEC-40 · Desplegables abiertos».
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.766/6.766 (+5). **Batería completa de navegador en local (e2e + axe): 462 de 462** (22,4 min). Safari, solo en el CI.

## Cierre de sesión — 18 de noviembre de 2026 (496): despliegue de #639

- **Despliegue de #639 (DEC-44, cuánto se usan las «Versiones anteriores»):** «Verify and deploy Pages» 1470 en verde (Safari incluido) y «Published availability» 370 en verde.
- **Publicado hoy, sin cambiar ninguna cifra:** SVD-6 fase 1 y «Desde vuestra última visita» (#636), DEC-13 y DEC-18 (#637), DEC-41 (#638) y DEC-44 (#639).
- **Esperando al hogar:** la huella del extracto pegada en la conversación (validar Clasificar y decidir DEC-14); D-N17 (de ella depende DEC-16); el visto bueno a DAT-07 (dividir un movimiento) y DEC-12 (confirmar solos los esperados), que tocan datos; D-N16, D-N23 y «ponerlos realistas» en Deuda; y quitar los nombres del hogar del repositorio público (pide migrar claves guardadas).

## Cierre de sesión — 18 de noviembre de 2026 (495): despliegue de #638

- **Despliegue de #638 (DEC-41, la copia de seguridad que avisa):** «Verify and deploy Pages» 1468 en verde (Safari incluido) y «Published availability» 369 en verde.
- **#639 (DEC-44) fusionado** con su CI en verde; su despliegue, en la entrada siguiente.

## Cierre de sesión — 18 de noviembre de 2026 (494): DEC-44, cuánto se usan las «Versiones anteriores» (solo medir)

- **El hogar:** «Sigue con más cosas que puedas avanzar sin el hogar». DEC-44 es P0 «solo medir» en la décima auditoría y alimenta D-N15 (retiradas), que sigue siendo del hogar.
- **Qué hace** (`laboratorio-ui.js`, Ajustes › Uso de la app, bajo el resumen): «Versiones anteriores: N de M abiertas en los últimos 30 días en este navegador. Sin abrir en 30 días: …». Con el contador de siempre (`viewVisitSummary`: veces y última apertura por pantalla); las pantallas, las del grupo del menú, con su nombre del menú.
  - **«Registrar reales del mes» no se cuenta:** lleva a Registrar (`REGISTRAR_LEGACY_HASH_TABS`) y nunca tuvo contador propio; la línea lo dice aparte.
  - **Límite a la vista:** es por navegador. Si el hogar abre una heredada solo en el iPhone, en el ordenador saldrá «sin abrir». Para decidir, mirar los dos.
  - No retira nada.
- **Error mío cazado por la e2e:** salía la frase descriptiva de cada pantalla (`viewTitles`), no su nombre del menú.
- **Pruebas:** nueva `tests/dec44-versiones-anteriores.test.cjs` (4); e2e «DEC-44 · Versiones anteriores en Uso de la app».
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.761/6.761 (+4).
  - **Batería completa de navegador en local (e2e + axe): 461 de 461** (24,2 min).
- **Despliegue de #638 (DEC-41):** en curso al abrir este PR; sus cifras van en la entrada siguiente.

## Cierre de sesión — 18 de noviembre de 2026 (493): DEC-41, la copia de seguridad que avisa

- **El hogar:** «Sigue con más cosas que puedas avanzar sin el hogar». DEC-41 es P0 en la décima auditoría, no toca datos ni cifras y protege lo que más se puede perder: los datos viven en el navegador y Safari puede borrarlos (sitios que no se abren en un tiempo, limpiar el historial).
- **Qué hace** (`views/copia-aviso.js`; la parte pura, `FinanceCopiaAviso.estado`, se prueba en Node):
  - lee la fecha que la app ya apuntaba al descargar la copia completa (`scenarioSettings.lastEmergencyBackupAt`, desde RGX1), que hasta ahora solo salía en el simulacro de «Herramientas avanzadas · Datos»;
  - con la nube conectada o sin movimientos que perder, no dice nada; con una copia de 30 días o menos, tampoco;
  - de 31 a 60 días, una línea ámbar con «Descargar copia»; de más de 60 o sin ninguna copia, la misma con el borde más marcado. Nunca rojo (DEC-41: «sin rojo hasta 60 días»);
  - **dónde:** en Ajustes, encima de «Descargar copia completa», y en el «Listo» del repaso semanal, bajo la previsión;
  - el botón es la copia completa de siempre (`downloadStateBackup`); al descargar, la línea se va y dice que se guarde fuera del móvil;
  - en el medidor: vista al enseñarse, acción al descargar desde ella. Sin titulares (XGO-01).
- **Lo que no hace, a propósito:** no salta en Hoy (DEC-41 pedía Ajustes y el repaso; Hoy tiene su cambio por semana) y no cuenta la nube como «copia» por fecha: con sesión en la nube, no avisa.
- **Pruebas:**
  - nueva: `tests/dec41-copia-aviso.test.cjs` (3);
  - actualizadas a propósito: versiones de `styles.css` (audit-svg-tablas-oscuro, e17-interface, t8), del medidor (cierre-coste) y del repaso (redis-b5-repaso, xda04-pr2-tira);
  - e2e: «DEC-41 · Copia de seguridad que avisa» (`@safari`, 390 px: línea a 45 días, descarga real y la línea se va; sin copia, en el «Listo» del repaso);
  - axe: «DEC-41 · contraste del aviso de la copia» en claro y oscuro (la demo no trae movimientos y el aviso no salía en las de siempre).
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.757/6.757 (+3). En la primera pasada fallaron 2, las dos versiones del repaso fijadas en pruebas; arregladas.
  - **Batería completa de navegador en local (e2e + axe): 460 de 460** (22,6 min).
  - Safari, solo en el CI.
- **Visto de paso, sin tocar:** los nombres de pila del hogar aparecen en unos 29 ficheros (textos y claves del modelo Hogar/persona/persona, OPT-22), y el repositorio es público. Quitarlos pide migrar claves guardadas: queda propuesto como tarea aparte, para el hogar.

## Cierre de sesión — 18 de noviembre de 2026 (492): despliegue de #637

- **Despliegue de #637 (DEC-13 y DEC-18):** «Verify and deploy Pages» 1466 en verde (Safari incluido) y «Published availability» 368 en verde. La huella anónima del extracto y el % con partida en la bandeja ya están en el sitio.
- **Esperando al hogar:** la huella pegada en la conversación (para validar Clasificar y decidir DEC-14), D-N17 (de ella depende DEC-16), D-N16, D-N23 y «ponerlos realistas».

## Cierre de sesión — 18 de noviembre de 2026 (491): DEC-13 (huella anónima del extracto) y DEC-18 (el % con partida en la bandeja); despliegue de #636

- **Despliegue de #636 («Desde vuestra última visita» y SVD-6 fase 1):** «Verify and deploy Pages» 1464 en verde (Safari incluido, 29 min) y «Published availability» 367 en verde.
- **El hogar:** «Sigue con más cosas que puedas avanzar sin el hogar». Elegidas dos de las seis que la décima auditoría propone hasta el 4/12 (§6), porque caben en D-N11 (ya decidida: que lo que entra quede con partida) y no cambian ninguna cifra. D-N17 (adoptar la lista entera) sigue abierta.
- **DEC-13 · Huella anónima del extracto** (Ajustes › Uso de la app, plegada y sin titular; `canonical-extract-fingerprint.js` + `views/huella-extracto.js`):
  - de cada concepto que pide partida queda solo su **forma**: las palabras de cómo se pagó, de una lista cerrada (BIZUM, RECIBO, COMPRA TARJ…), y lo demás como «palabras», «mes», «número de N cifras» o «código»; los enlaces («DE», «DEL») desaparecen y las palabras seguidas se dicen una vez, para que la forma no cuente las letras de un nombre;
  - por forma: movimientos, cuentas, conceptos distintos y emisores; de ellos, cuántos se repiten en varios meses con importe (± 10 %) y día (± 3) fijos, que es la pregunta de DEC-14;
  - sin importes, fechas, nombres, comercios, referencias ni cuentas, y lo dice en su segunda línea; lo que se ve es exactamente lo que se copia («Copiar la huella», y si el navegador no deja, queda seleccionada);
  - en el medidor: vista al abrirla, acción al copiar.
- **DEC-18 · El % con partida en la bandeja de Movimientos**, bajo la fila de Clasificar: «Gasto con partida (últimos 90 días): N % · objetivo 95 % · faltan X €; bastan los K conceptos que más suman», con una barra fina (acento hasta la meta, verde al llegar, nunca rojo).
  - **Me aparto de la propuesta:** decía «este mes»; uso la misma cifra que Funciones en prueba y el medidor (90 días), que es con la que se hará la revisión del 4/12. Dos porcentajes distintos para una sola meta confundirían. `clasV2Meta` sale de la misma cuenta que `clasV2Coverage`, que ahora la usa.
- **No hecho, a propósito:** DEC-16 (un contador único para el repaso) sustituye cuatro tarjetas y cambia lo que se ve en Movimientos y en el repaso: espera a D-N17.
- **Errores míos cazados al probar:**
  - la huella salía vacía en la app: leía `globalThis.baseData`, que no existe (`baseData` es un `let` de `app.js`). Lo cazó la e2e;
  - el motor quedaba fuera de ARQ-3 (su pantalla estaba en la raíz, no en `views/`); movida a `views/huella-extracto.js`;
  - comentarios dentro de un tipo JSDoc, que `tsc` rechaza.
- **Pruebas:**
  - nuevas: `tests/dec13-huella-extracto.test.cjs` (6, entre ellas una que busca en la huella los nombres, importes, fechas y referencias de los movimientos inventados) y `tests/dec18-meta-partida.test.cjs` (3);
  - actualizadas a propósito: versiones de `styles.css` (audit-svg-tablas-oscuro, e17-interface, t8), del medidor (cierre-coste), de Clasificar (cla-reglas-por-palabras) y de Movimientos (xda04-pr2-tira); recuento de ARQ-3, de 132 a 133;
  - e2e: «DEC-13 · Huella anónima del extracto» y «DEC-18 · El % con partida en la bandeja» (las dos `@safari`, a 390 px).
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.754/6.754 (+9).
  - **Batería completa de navegador en local (e2e + axe): 457 de 457** en verde (25 min), con la pantalla ya en `views/`. El arreglo del JSDoc vino después y solo cambia un comentario.
  - Safari, solo en el CI.

## Cierre de sesión — 18 de noviembre de 2026 (490): «Desde vuestra última visita» y SVD-6 fase 1 (el simulador como pantalla de la app); despliegue de #635

- **Despliegue de #635 (paridad de SVD-4):** «Verify and deploy Pages» 1462 en verde y «Published availability» 365 en verde.
- **El hogar:** «Ok, haz la 3 y la 4».
- **3 · «Desde vuestra última visita»** (`docs/SVD_DISENO.md` §13.1):
  - al abrir el simulador, una caja cuenta lo que ha cambiado fuera desde la última vez: contratos nuevos o que ya no están, capital o cuota y acuerdos (aplicado, su pago fuera del plan, pagado, cumplido, sin pago), con «Entendido»;
  - la primera vez no dice nada;
  - `visitSnapshot` y `sinceLastVisit` en el adaptador (puros); la foto va en el estado del simulador (`svdUltimaVisita`, operativo), sin clave nueva, y solo se renueva con «Entendido».
- **Un fallo real, cazado por esa prueba:** al volver de Contratos, el simulador seguía con los datos de la visita anterior. La app no repinta una vista si su revisión no cambia, y editar un contrato no la sube. Afectaba también al aviso de deriva de SVD-2. Ahora el puente reenvía los datos en cada visita a `#deuda-simulador`.
- **4 · SVD-6 fase 1** (`docs/SVD_DISENO.md` §15, `docs/rediseno/ESTADO.md` §2). Con el tema v2 y contratos reales, Deuda › Simulador visual es una pantalla de la app (de `Deuda.png` y `Taller.png`):
  - **cuatro cifras arriba:** deuda a simular, libre de deuda frente a Ruta, total pagado con la quita, y el mes más caro frente a la capacidad;
  - **una fila por contrato:** estrategia en cuatro opciones, sus campos, una barra, lo que da, y el acuerdo o la propuesta, con «La entidad lo ha aceptado» (secundario, y nada con «Esperar»);
  - **además:** «Desde vuestra última visita», «Mes a mes» plegado y «Guardar como escenario».
- **Paridad con el de siempre:** usa el mismo motor y el mismo estado que el simulador de siempre. La e2e de paridad pone una quita y una refinanciación en la nueva y comprueba en la de siempre el mismo total pagado, duración, pico y 30 primeros meses.
- **El de siempre sigue entero**, tras «Ver el simulador anterior» y con los contratos de ejemplo. Sin titulares nuevos (XGO-01). Está en Funciones en prueba y en el medidor como «Simulador de deuda nuevo».
- **Errores míos cazados al probar:**
  - una deuda sin cuota en «Esperar» salía como acabada el mes 0;
  - la pantalla nueva reenviaba el estado al de siempre en cada tecla, con riesgo de que su eco pisara la tecla siguiente. Ahora solo se reenvía al pasar a él y en cada visita.
- **Lo que falta de SVD-6:**
  - graduar;
  - pasar al motor de Ruta (tras D-N23);
  - retirar el `iframe` (se consulta).
- **Pruebas:**
  - nuevas: `tests/svd5-desde-visita.test.cjs` (5) y `tests/redis-svd6-simulador-v2.test.cjs` (7);
  - actualizada a propósito: `cierre-coste.test.cjs` (versión del medidor);
  - e2e: «SVD-5 · Desde vuestra última visita» (1) y «SVD-6» (3: paridad, 390 `@safari` y contratos de ejemplo);
  - las ocho e2e del simulador de siempre (SVD-1 a SVD-5) entran ahora con «Ver el simulador anterior» elegido: siguen probando el `iframe`, que conserva todas sus funciones.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.745/6.745 (+12).
  - **Batería completa de navegador en local: 446 de 455.** Ocho fallos eran esas e2e del simulador de siempre, que se encontraban con la pantalla nueva (arregladas: 14/14 del bloque SVD en verde).
  - El noveno fue XUX-02 (Inversión › «Ver cómo quedaría»: la hoja enseñó el título del ejemplo anterior). No toca nada de esto, pasó 8 de 8 al repetirlo y no he encontrado la causa (puede ser el foco que devuelve la hoja al cerrarse); queda anotado, sin causa inventada.
  - Safari, solo en el CI.

## Cierre de sesión — 18 de noviembre de 2026 (489): SVD-4, paridad con Previsión medida (una cuota de hoy; D-N23); despliegue de #634; e2e WP-25 sin carrera

- **Despliegue de #634 (SVD-5 y SVD-4):** «Verify and deploy Pages» 1460 en verde y «Published availability» 364 en verde.
- **Paridad medida entre el simulador y la misma estrategia en Escenarios / Previsión** (`docs/SVD_DISENO.md` §14.1, `tests/svd4-paridad-escenario.test.cjs`). No es la misma liquidez; la diferencia es exacta y acotada.
  - **Escenarios y las decisiones del plan** (también la de SVD-3) siguen el criterio prudente de siempre: el mes del cambio todavía se paga la cuota de hoy y lo nuevo empieza el mes siguiente.
  - **El simulador y Ruta con acuerdos** dejan de pagarla desde ese mes.
  - **Ejemplo** (contrato inventado, cuota de 150 €, estrategia el tercer mes):
    - quita de 2.000 €: el simulador paga 150 · 150 · 2.000; Escenarios, 150 · 150 · 2.150;
    - refinanciación: las mismas 18 cuotas nuevas, un mes más tarde en Escenarios;
    - al acabar, Escenarios ha pagado exactamente una cuota de hoy más.
  - **Una suposición mía, corregida por la prueba:** creí que Previsión iría siempre por debajo. En una refinanciación, el mes del cambio va unos euros por encima, porque paga la cuota de hoy en vez de la nueva.
- **Qué se ha hecho, sin cambiar ningún motor** (los números de varias pantallas dependen de los dos criterios):
  - la prueba fija la diferencia exacta;
  - al guardar, el simulador dice «al acabar, la liquidez sale X € más baja que aquí» (`svdDiferenciaEscenario`), y la nota del escenario guardado también.
- **D-N23 (nueva, para el hogar):** ¿un solo criterio en toda la app, y cuál? La misma diferencia existe entre el plan y Ruta con un acuerdo aplicado. Recomendación: el realista solo para lo que sale de un acuerdo o del simulador; lo demás de Escenarios, igual.
- **e2e WP-25 («enlace de registro prellenado»), fallo de la batería explicado:** la partida se crea en el evento `close` del diálogo, que el navegador lanza en una tarea posterior a ocultarlo, y la prueba la contaba en cuanto la ventana se ocultaba. Ahora espera a la partida (`expect.poll`). Repetida 6 veces, en verde. La app no cambia.
- `deuda-simulador-puente.js` con `?v=20261117svd4b`.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.733/6.733 (+3).
  - **Batería completa de navegador en local: 450 de 451.** El fallo fue WP-25, por la causa de arriba; arreglado, pasa 6/6.
  - Safari, solo en el CI.
