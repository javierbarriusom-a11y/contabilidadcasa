# PROJECT_STATE · archivo del 19 de noviembre de 2026 (sesiones 499 a 505)

> Movidas **sin resumir ni recortar** desde `PROJECT_STATE.md` el 14 de diciembre de 2026 (el documento había llegado a 121 entradas; regla de `tests/n32-estado-vivo.test.cjs`). El contenido es idéntico al que había.

## Cierre de sesión — 19 de noviembre de 2026 (505): la cuota de la refinanciación sale del código (paso 1 de 2); #644 y #645 fusionados

- **Publicado de antes:** #644 (DAT-07 y DEC-12) y #645 (privacidad, fases 4 y 5) fusionados con su CI en verde. El despliegue de #644 (1480) salió en **rojo por una caída de Chromium** (SEGV) en el runner, en mitad de XDA-04: 312 pasadas, 1 fallida; el mismo árbol pasó entero en el CI del PR y en local. No se relanzó: el despliegue de #645 (1482) lo incluye y estaba en marcha al cerrar esta entrada (su resultado, en la siguiente).
- **El hogar:** «Saca el importe de la refinanciación a nuestros datos»; decisiones del mismo día: «dos pasos, sin tocar cifras» y «otro importe de ejemplo» en la demo; «avísame cuando esté publicado para abrir la app».
- **Paso 1 de 2** (este PR):
  - la cuota, el número de cuotas, el mes desde el que manda y la partida que la paga son datos del hogar (`scenarioSettings.reunifiedDebt`, en la copia y la nube); la demo trae los suyos (`baseData.assumptions.reunifiedDebt`);
  - los usan la previsión (la cuota en su partida desde su mes, por la clave de la partida y no por el nombre de la entidad), el plan unificado de Contratos (cuota, coste e «Incluida en …»), la cuota total y el «Desde …» de Deuda (antes fijo en mayo de 2026);
  - `migrateReunifiedDebtSetting` copia una vez lo que había en el código (`LEGACY_REUNIFIED_DEBT`) a los datos del hogar al arrancar o al llegar una copia o la nube, solo si su plan tiene la partida de esa refinanciación, nunca en la demo y sin pisar lo ya guardado: ninguna cifra cambia;
  - Deuda › Contratos: «La cuota de la refinanciación reunificada», plegado y sin titular, para cambiarla, con «Deshacer»;
  - **demo:** préstamo reunificado de ejemplo de 185 € y 36 cuotas (inventado, con interés) y el acuerdo de ejemplo a 295 €, para que las financiaciones sigan sumando 480 €: la previsión de la demo no cambia. Un primer intento con 200 € y 30 cuotas dejaba el préstamo al 0 % y rompía lo que enseña «amortizar no se pierde»; se cambió el ejemplo, no la prueba.
- **Paso 2** (cuando el hogar confirme que ha abierto la app): borrar `LEGACY_REUNIFIED_DEBT` (el importe y la regla por el nombre de la entidad).
- **Pruebas:** `tests/refinanciacion-datos.test.cjs` (4: lectura, regla por partida y mes, migración única y solo con la partida, sin importe fuera del paso 1); la línea base de la demo; el inventario de superficie (#deuda-contratos, 9 → 10 plegados); versiones de `app.js`, `views/deuda.js` (cinco rutas) y `views/debt-control.js`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.801/6.801 (+4). Batería completa en local: primera pasada 428/467 (39 por las cifras de la demo con 200 €); tras el ajuste de la demo, **467 de 467** (24,7 min).

## Cierre de sesión — 19 de noviembre de 2026 (504): privacidad, fases 4 y 5 (claves neutras con migración; el candado en todo el repositorio)

- **El hogar:** «Sigue con la fase 4 de privacidad» y «Sigue con la fase 5 de privacidad» (D-N26: claves neutras con migración probada). Detalle en `docs/PRIVACIDAD_NOMBRES.md`.
- **Fase 4: las claves de las dos personas son «p1»/«p2»** en todo lo que se guarda, en cuatro bloques: 4a, el reparto de gastos compartidos y la separación patrimonial; 4b, el crédito del simulador «nueva vida» (`p2Credit…`); 4c, el titular de Escenarios; 4d, la cartera, el informe y los datos de la Renta, el local, los objetivos, P2 y la vista familiar.
  - **Migración por lectura doble:** todo lector acepta «p1»/«p2» y la clave de siempre (por su huella, sin escribirla); todo lo que se escribe va con «p1»/«p2». Una copia antigua, el navegador o la nube dan las mismas cifras sin un paso de conversión que pudiera quedarse a medias. Un escenario guardado antes sigue validando.
  - **Dos fugas cerradas:** el título y el detalle de «Refinanciar» y «Reunificar» enseñaban la clave en bruto; el CSV del informe de la Renta llevaba la clave en el nombre.
  - **Prueba de ida y vuelta:** `tests/privacidad-fase4.test.cjs` (7) y una más en O-1: mismos datos con la clave de siempre y con «p1»/«p2», mismas cifras.
- **Fase 5: sin los nombres en el repositorio.**
  - Pruebas: las que comprueban el reconocimiento de la nómina por el nombre de siempre lo toman de `tests/helpers/miembros.cjs` (`NOMBRE`, base64); el oro del motor de fechas guarda `{p1}`, `{p1Largo}` y `{p2}`; las demás usan nombres inventados.
  - Documentación: «Persona 1»/«Persona 2» y `p1`/`p2` en 38 ficheros (backlogs, manual, historial de PROJECT_STATE, maquetas, referencias de diseño en HTML).
  - **El candado:** `tests/privacidad-repositorio.test.cjs` recorre todo el repositorio palabra a palabra (sin acentos ni mayúsculas) y falla con un nombre de pila en cualquier forma; `tools/check-public-privacy.mjs` vigila además el sitio publicado con la huella de los nombres sueltos (probado con uno en mayúsculas y con acento: lo para y solo enseña la huella).
  - **Lo que no cubre:** las referencias de diseño en PNG y el PDF (imágenes) y el historial de git (D-N24, del hogar).
- **Propuesta, se consulta:** `app.js` lleva un importe del hogar (`CURRENT_REUNIFIED_DEBT_PAYMENT`) y una regla por el nombre de su entidad (`adjustedDebtPlannedValue`); sacarlos cambia cómo se calcula la previsión.
- **Validación:**
  - `npm run verify` en verde, salida 0: `npm test` 6.797/6.797 (+9).
  - Batería completa en local con la fase 4: 456/467. Las 11 que fallaron: diez e2e de la Renta que elegían las opciones por su valor antiguo (pasadas a «p1»/«p2») y WP-37, que falló porque lancé `npm test` a la vez y la máquina se quedó sin CPU (el esqueleto de Deuda no llegó en 10 s). Repetidas tras el arreglo: 11 de 11. Desde entonces solo cambian pruebas, documentación y la herramienta de privacidad (dentro de `verify`), ningún fichero de la app.

## Cierre de sesión — 19 de noviembre de 2026 (503): DAT-07 (dividir un movimiento) y DEC-12 (los esperados se confirman solos al importar)

- **Publicado de antes:** #643 (privacidad, fase 3) fusionado con su CI en verde. El despliegue de #642 (1476) quedó **cancelado, no fallido**: el de #643 (1478) lo sustituyó al llegar y salió en verde (Safari incluido), así que el sitio tiene las fases 1, 2 y 3. «Published availability» 375, en verde.
- **El hogar:** «Haz DAT-07 y DEC-12» (el visto bueno que esperaban, porque tocan datos) y, sobre DEC-12, «confirma solo al importar».
- **DAT-07 · dividir un movimiento** (`canonical-movement-split.js`, puro; `ficha-movimiento-ui.js`):
  - en la ficha, «Dividir en varias partidas», plegado dentro del bloque «Partida» y sin titular: de 2 a 8 trozos, partidas distintas, cada uno mayor que cero; la barra (`<progress>` nativo) y una frase dicen lo que falta o sobra, y «Guardar la división» solo se enciende cuando cuadra al céntimo;
  - se guarda en la regla «solo este movimiento» (`movementMappings[identidad]`) con `split`, la partida mayor como `rowKey` y la que hubiera antes (`previo`): copia, nube y «Deshacer» sin almacén nuevo, y lo que pregunta «¿tiene partida?» no cambia;
  - `mappingForMovement` lo devuelve con `source: "split"` y `bankActualTotals` reparte el importe: cada partida recibe su parte del real por el camino de siempre (banco + lo anotado aparte); si deja de cuadrar (una partida borrada), va entero a la partida mayor;
  - «Quitar la división» devuelve lo de antes; la lista de Movimientos dice «Dividido en N partidas» en los dos temas;
  - **lo que no reparte todavía:** el ritmo del gasto variable (Plan) y los análisis que leen el libro movimiento a movimiento ven el movimiento entero en su partida mayor.
- **DEC-12 · confirmar solos los esperados** (`canonical-expected-movements.js` `autoConfirm`; `esperados-ui.js`):
  - solo al importar (decisión del hogar), dentro del lote de la importación guiada y antes de pasar los movimientos a los reales: «Deshacer último lote» lo devuelve; abrir la app no escribe nada;
  - se confirma un esperado con fecha segura, sin real y sin anular si el extracto trae **un único** movimiento sin partida (ni traspaso), del mismo signo, por su importe ± 2 % y entre 3 días antes y 5 después, que no encaja con otro esperado; con duda, la pregunta de siempre;
  - confirmar es clasificar ese movimiento en la partida esperada (`auto: "DEC-12"`); el real sale del banco;
  - el resultado de la importación lo dice; la bandeja (Movimientos con el v2, Hoy con el clásico, Repaso), «N confirmados solos» con la lista plegada, «No era esto» por fila (sin partida, la pareja no se repite, la pregunta vuelve si toca; con «Deshacer») y «Entendido»;
  - almacén `expected-auto` en la copia y la nube (BACKUP_LOCAL_STORES);
  - **falta medirlo** frente a su objetivo (−70 % de preguntas contestadas a mano), con extractos reales.
- **Novedades:** dos entradas.
- **Pruebas:**
  - nuevas: `tests/dat07-dividir-movimiento.test.cjs` (6: motor, importes tecleados, división que deja de cuadrar, `mappingForMovement` y `bankActualTotals` aislados, ficha y registro) y `tests/dec12-esperados-confirmados-solos.test.cjs` (5: ventana, ± 2 %, duda en los dos sentidos, solo fecha segura y sin real, «No era esto» y cableado dentro del lote);
  - e2e: «DAT-07 · dividir un movimiento» y «DEC-12 · los esperados…», a 390 px (también Safari en el CI) y 1440 px;
  - actualizadas a propósito: ARQ-3 (134 módulos `canonical-*`), el retorno de la importación (nd2), versiones de la ficha, de Movimientos y de `app.js`.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.788/6.788 (+11). **Batería completa en local: 467 de 467** (25,1 min). Safari, solo en el CI.

## Cierre de sesión — 19 de noviembre de 2026 (502): privacidad, fase 3 (las reglas por nombre y la plantilla de financiaciones); #642 fusionado

- **#642 (fases 1 y 2) fusionado** con su CI en verde; su despliegue («Verify and deploy Pages» 1476) estaba en curso al cerrar esta entrada: sus números, en la siguiente.
- **Fase 3** (`docs/PRIVACIDAD_NOMBRES.md`, «Fase 3, cómo quedó»):
  - `household-members.js`: `huella()` (cyrb53), `personasEnTexto()`, `nominaDe()` y `contieneHuella()`; las claves de siempre y las formas del nombre de cada persona van por su huella, y `clave()` ya no adivina por longitud y primera letra;
  - las reglas sin el nombre: nómina principal y día 25 del motor de fechas, nómina previa a la principal, salario de la persona 2 en Planificación y Partidas, titular del simulador de proyectos e `inferOwner` de P2 y de la vista familiar; la prueba de oro de 493 casos no cambia;
  - palabra a palabra: antes «intereses» contaba como el nombre de la persona 2 en el simulador de proyectos;
  - el titular del crédito guarda «p1»/«p2» y lee los proyectos de siempre; tres sitios enseñaban la clave en bruto;
  - **la plantilla de financiaciones sale del código**: las filas son las de los datos del hogar; quedan las huellas de los subgrupos del Excel, de las dos filas quitadas y de las ocho fuera de la fórmula del gasto variable;
  - ningún nombre con mayúscula queda en lo que se publica (también comentarios de `canonical-household-split.js` y `canonical-scenario-schema.js`); quedan las claves de datos en minúscula (fase 4).
- **Una fuga en el sitio público, cerrada:** la plantilla metía en la demo 22 filas a cero con nombres de las personas y de sus tarjetas. Al quitarla, la demo perdía los 180 € que una de esas filas recibía por una regla del código, y 50 pruebas de navegador cambiaban de cifra; la demo trae ahora su propia fila de ejemplo con ese importe (`tools/build-public-demo-data.mjs`) y sus cifras son las de antes.
- **Hallazgo, para la fase 5:** `app.js` lleva un importe del hogar (`CURRENT_REUNIFIED_DEBT_PAYMENT`) y una regla por el nombre de su entidad (`adjustedDebtPlannedValue`).
- **El hogar:** «Haz DAT-07 y DEC-12» (el visto bueno que faltaba) y, sobre DEC-12, «confirma solo al importar». Van en sus propios PR.
- **Pruebas:**
  - `tests/privacidad-nombres.test.cjs`: 8 (+2); recorre todo lo que se publica buscando un nombre o una regla que lo busque, y comprueba las huellas de la plantilla;
  - cinco pruebas que aíslan el motor de fechas o funciones de `app.js` reciben el módulo de miembros, como en el navegador;
  - e2e: la revisión base cero crea su propia partida dormida (la demo solo las tenía por la plantilla) y «FX-22 PR-2» mide las tres cajas a la vez y espera a que la previsión termine de pintarse (carrera con la máquina cargada; 8/8 aislada);
  - versión de `app.js` en 28 pruebas;
  - la línea base de los datos de la demo (`tests/fixtures/finance-data-baseline.json`, con `tools/capture-baseline.mjs`): una fila más y 22.680 € más de gasto previsto (180 € × 126 meses), lo esperado.
- **Validación:**
  - `npm run verify` en verde, salida 0, sobre el árbol final: `npm test` 6.777/6.777 (+2). Antes, `tsc` paró porque los motores puros arrastraban la parte de la app de `household-members.js` (arreglado) y la línea base de la demo saltó al cambiar la demo (regenerada).
  - Batería completa en local: primera pasada 413/463 (las 50 de la demo, arriba); tras el arreglo, 48/50 de las fallidas y las 2 restantes arregladas; **pasada completa final 463 de 463** (24,3 min). Safari, solo en el CI.

## Cierre de sesión — 19 de noviembre de 2026 (501): privacidad, fases 1 y 2 (los nombres del hogar fuera del código público)

- **El hogar:** «Haz esta tarea aquí: Quitar nombres del hogar del código público». Inventario y plan en `docs/PRIVACIDAD_NOMBRES.md`, que no escribe ningún nombre. Decisiones del hogar del mismo día: **D-N24**, poner el repositorio en privado (lo hace el hogar en GitHub); **D-N25**, los nombres en Ajustes y, mientras tanto, «Persona 1» y «Persona 2»; **D-N26**, claves neutras con migración probada.
- **Inventario:** 846 líneas en unos 90 ficheros: claves de datos guardados, texto visible, reglas que reconocen partidas por el nombre, la plantilla de financiaciones del Excel del hogar, pruebas y documentación.
- **Lo más grave estaba en la propia protección de privacidad:** `tools/check-public-privacy.mjs` escribía en claro cuatro nombres completos (dos de ellos de terceros) y el nombre de una empresa.
- **Fase 1:** ahora guarda la huella SHA-256 de cada frase normalizada (minúsculas, sin acentos, palabras separadas por un espacio) y la de su primera palabra. Detecta igual un nombre escrito con acentos, guiones o espacios dobles (comprobado con un sitio de prueba) y, al fallar, enseña la huella, no la frase. Límite, dicho en el fichero: una huella sin sal no protege frente a quien ya sospecha el nombre y lo prueba.
- **Fase 2** (`household-members.js`, antes de `app.js`):
  - los nombres que se ven salen de `scenarioSettings.householdNames` (copia y nube) y se escriben en Ajustes › Hogar y cuentas › «Cómo os llamáis», plegado y sin titular; mientras no se escriban, «Persona 1» y «Persona 2»;
  - en el código, las dos personas son `{p1}` y `{p2}`;
  - cambiados unos 95 textos: el selector de vista familiar, el titular de escenarios, la renta y el local, el reparto y el saldo de gastos compartidos, la separación patrimonial, la familia de Datos, el crédito y la hucha del simulador de proyectos y las pantallas de «Versiones anteriores»;
  - los motores puros dicen «la nómina principal», «el salario del día 25» y «bonus».
- **Lo que queda, a propósito:** los valores que guarda el simulador de proyectos, cómo se infiere el titular por el nombre de una partida, la plantilla de financiaciones y las claves internas (fases 3 y 4), y las pruebas y la documentación (fase 5).
- **El historial de git sigue público:** limpiar el árbol no lo borra. Por eso D-N24 (privado) es lo que de verdad lo quita de la vista; lo hace el hogar.
- **Pruebas:**
  - nueva: `tests/privacidad-nombres.test.cjs` (6), que falla si vuelve a verse un nombre y no los escribe (los lee de base64);
  - nuevo ayudante: `tests/helpers/miembros.cjs`;
  - actualizadas a propósito: cinco pruebas que ejecutan funciones de `app.js` aisladas, tres de las reglas de fechas (y su fichero de referencia `ntc1-timing-golden.json`), dos de la renta y tres e2e de la renta, que esperan ahora «Persona 1/2» o la etiqueta neutra;
  - inventario de superficie: Ajustes pasa de 5 a 6 desplegables; los titulares no cambian.
- **Validación:** `npm run verify` en verde, salida 0: `npm test` 6.775/6.775 (+6). En la primera pasada, `eslint` paró por una función de prueba que había quedado sin uso; quitada. **Batería completa de navegador en local (e2e + axe): 463 de 463** (24,9 min). Safari, solo en el CI.

## Cierre de sesión — 19 de noviembre de 2026 (500): despliegue de #641

- **Despliegue de #641 (DEC-20, verbos en «Decidir esta semana»):** «Verify and deploy Pages» 1474 en verde (Safari incluido) y «Published availability» 373 en verde.
- **Publicado el 18 y el 19/11, sin cambiar ninguna cifra:** #636 (SVD-6 fase 1 y «Desde vuestra última visita»), #637 (DEC-13 y DEC-18), #638 (DEC-41), #639 (DEC-44), #640 (DEC-40) y #641 (DEC-20).
- **De la décima auditoría no queda nada que pueda hacerse sin el hogar sin tocar sus datos o su vocabulario.** Esperan: la huella del extracto (DEC-14, DEC-46), D-N17 (DEC-16), el visto bueno a DAT-07 y DEC-12, el nombre de cada colchón (DEC-21), DEC-03 (cambia la insignia de procedencia de todas las pantallas; se consulta), D-N16, D-N23, «ponerlos realistas» y quitar los nombres del hogar del repositorio público.

## Cierre de sesión — 19 de noviembre de 2026 (499): despliegue de #640; #641 fusionado

- **Despliegue de #640 (DEC-40, lo plegado también es superficie):** «Verify and deploy Pages» 1472 en verde (Safari incluido) y «Published availability» 372 en verde.
- **#641 (DEC-20, verbos en «Decidir esta semana») fusionado** con su CI en verde; su despliegue, en la entrada siguiente.
- **Lo que queda espera al hogar:** la huella del extracto, D-N17 (DEC-16), el visto bueno a DAT-07 y DEC-12, el nombre único de cada colchón (DEC-21), D-N16, D-N23, «ponerlos realistas» y quitar los nombres del hogar del repositorio público.

