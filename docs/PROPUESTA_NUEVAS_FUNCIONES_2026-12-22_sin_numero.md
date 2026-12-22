# Propuestas del 22/12/2026 · sin número N (pendientes de A1–A4 y B1–B10)

> Tanda de «cada conversación nueva» (`CLAUDE.md`), comprobada contra `main` `899e544f`. Proponer no es construir. Codex decide prioridad y UX, y el
> propietario los recortes y las decisiones de estrategia. Ninguna propuesta elimina funciones. Ejemplos sintéticos, sin datos del hogar.

## 0. Primero, el atasco

La tanda del 20/12 advertía que, sin decisión sobre sus recortes, la siguiente debía limitarse a recortar. **Esos recortes siguen sin respuesta** y hay
ya tres listas sin numerar abiertas (roadmap, 20/12 y [conciliación](PROPUESTAS_CONCILIACION.md)): 30 propuestas, además de las 78 filas N y las 9 piezas
PV abiertas o parciales que contó aquella tanda. Esta suma diez porque la norma vigente las pide en cada conversación. Voto propio: construir de aquí
solo la 1 y la 2, y decidir los recortes antes de aceptar otra tanda.

**Decisión pendiente del propietario (no se repite el análisis, está en [§1 del 20/12](PROPUESTA_NUEVAS_FUNCIONES_2026-12-20_sin_numero.md)):** plegar N74,
N88, N150 y N153; cerrar N76 y N114; descartar N80 y N127; responder «sí» o «no» a N172, N177, N178 y N179. Son doce filas y ninguna retira una pantalla.

## 1. Análisis crítico, con lo medido hoy

1. **Siete bloques de «Como en Excel» y la paridad sigue sin acreditar.** Los 104 meses de la auditoría son sintéticos. La única vía para contrastar con el
   libro es teclear tres cifras de un solo mes, que se borran al cambiar de mes (`views/control-excel-historico.js`). Para un año son 36 cifras a mano.
   Es el mayor riesgo del frente: puede estar bien programado y no coincidir con la hoja.
2. **Dos resultados para el mismo mes en la misma pantalla.** Como en Excel aplica los ingresos del mes anterior y Comparar meses los del propio mes. Es
   correcto y está documentado, pero la explicación vive dentro de un desplegable y ninguna de las dos vistas enlaza la diferencia.
3. **Un hueco invalida el arrastre sin decir la causa.** La fila dice «Sin arrastre» (`controlExcelAnual`), sin indicar qué mes o importe lo provoca.
4. **Errores sin salida.** Hay 62 mensajes «No se pudo…» o «No se ha podido…» en vistas y módulos `*-ui.js`, y solo tres archivos ofrecen «Reintentar».
   No todos son fallos de lectura. El de un solo año, corregido en esta rama, es un ejemplo real. `estados-ui.js` ya tiene el componente adecuado.
5. **Publicar cuesta unos 35 minutos, también cuando solo cambian documentos.** Diez de las 50 últimas fusiones examinadas desde el 14/12 no tocaban código.
   Las entregas van en serie, así que cada una retrasa las siguientes.
6. **El arranque «en cinco minutos» no lo es.** `docs/ESTADO_VIVO.md` cumple el límite con 148 líneas, pero son unas 7.000 palabras.

## 2. Las diez propuestas

En todas: 390 px sin desborde, teclado completo, foco de retorno, texto además de color, ojo respetado y ausencia distinta de cero.

| # | Propuesta y sección | Problema y recorrido | Estados y accesibilidad | Dependencia, riesgo y aceptación | Voto |
|---|---|---|---|---|---|
| 1 | **Contrastar el año completo con la hoja** · Control › Como en Excel › Año natural | Copiar en Excel las filas 102, 103 y 104 de un año y pegarlas. Cada mes muestra Coincide o la diferencia al céntimo, con acceso a su detalle. Todo queda en memoria, sin guardar ni enviar | Vacío con ejemplo de pegado; filas o columnas de más explicadas sin adivinar; mes ausente «Sin datos». Área con etiqueta y resumen anunciado («10 coinciden, 2 difieren») | Reutiliza `parsear` y `comparar` del bloque 5. Riesgo: desplazar un mes, así que se pide confirmar el primero. Aceptación: 12 meses sintéticos con dos diferencias conocidas, cero escrituras | **P1** |
| 2 | **Por qué difieren los dos resultados** · Control | Junto al resultado de Como en Excel, una línea lleva de una cifra a otra: resultado del propio mes, menos sus ingresos, más los del mes anterior | Primer mes: «coinciden, usa sus propios ingresos». Texto, no gráfico | Solo lectura. Codex fija la ubicación. Aceptación: la suma cuadra al céntimo en los 104 meses de la auditoría | **P1** |
| 3 | **Causa del «Sin arrastre»** · Año natural | La fila indica el primer mes que lo rompe y enlaza a Plan en ese mes, con vuelta | «Falta marzo» o «importe no válido en marzo»; el enlace nombra el mes | `controlExcelSerie` devuelve solo la serie; la causa se calcula aparte para no tocar la regla. Aceptación: huecos y no finitos identificados | P2 |
| 4 | **Errores de lectura con salida** · Transversal | Los fallos recuperables usan `estados-ui.js` con «Reintentar», empezando por Control | `role="alert"`, foco al contenido al recuperarse | Inventariar antes los 62 mensajes. Riesgo: ofrecer reintento donde no sirve. Aceptación: por cada uno migrado, fallo y recuperación probados | P2 |
| 5 | **Mes siguiente y anterior sin volver al año** · Detalle abierto desde Año natural | Hoy hay que volver al año para abrir otro mes. Dos botones recorren los meses disponibles y «Volver al año» deja el foco en el último visto | Límites desactivados con motivo; saltar los meses sin arrastre diciéndolo | Conserva la caducidad de los importes manuales. Aceptación: recorrer 12 meses con teclado | P2 |
| 6 | **Resumen del año** · Año natural | Doce tarjetas obligan a comparar de memoria a 390 px. Arriba: meses en negativo, peor mes y variación mínima, con enlace a cada uno | Año incompleto: «según 7 de 12 meses» | Solo lectura. No llamarlo saldo. Aceptación: coincide con las filas visibles | P2 |
| 7 | **Copiar el año como tabla** · Año natural | No hay salida desde Control hacia la hoja. Un botón copia mes, origen, resultado y extremos para pegarlos en Excel | Con el ojo activo no copia y lo explica; confirmación anunciada; alternativa si el portapapeles falla | Riesgo de privacidad: solo por acción expresa. Aceptación: el pegado conserva signo, decimales y ausencias | P3; menos útil si existe la 1 |
| 8 | **Validación proporcionada para documentos** · CI | Si solo cambian documentos, comprobar pruebas de instrucciones, enlaces y privacidad, sin repetir la batería de navegador | Sin pantalla; el resumen del CI dice qué se omitió y por qué | **Decide el propietario:** relaja un freno. Debe ejecutar todo ante la duda. Aceptación: tocar un `.js` lanza la batería completa | P2 |
| 9 | **Arranque breve de verdad** · Gobierno | `ESTADO_VIVO.md` con lo vigente y lo pendiente, y las entradas cerradas trasladadas íntegras al historial | Sin pantalla | Codex mantiene el documento. Aceptación: límite por palabras (1.200) además de por líneas, sin perder texto | P2 |
| 10 | **Prueba de la carrera al abrir desplegables** · Pruebas | `toggle` llega después de pulsar. Una prueba que altera datos sin esperar falla a veces, como ha pasado hoy. Un ayudante común abre y espera el contenido | Sin pantalla | Revisar los `press("Enter")` sobre `summary`. Aceptación: 25 repeticiones sin fallo | P3 |

## 3. Orden y balance

1 y 2 antes que cualquier otro bloque de Excel: la primera puede confirmar o desmentir los siete ya hechos. Después 3 y 5 en una sola entrega. La 8 requiere
decisión previa. La 7 se descarta si la 1 resuelve el contraste.

No pliegan pantallas. La 4 absorbe los reintentos sueltos y la 9 no elimina contenido. Balance: 10 añadidas y 12 filas a la espera de decisión.
