# Diez funcionalidades nuevas, N118-N127 (10/12/2026)

> **Solo documentación.** Pedida a mano por el hogar el 10/12 («Propón las diez funcionalidades de la semana»). Sigue a N107-N116
> (`docs/PROPUESTA_NUEVAS_FUNCIONES_2026-12-08_N107-N116.md`) y a N117 (aprobada, a «Después de enseñarla»). Siguen vigentes la congelación
> D-N74 (regla E1: nada nuevo se construye sin el «sí» del hogar) y D-N87 (lo nuevo va **solo con `?v3=1`**: sin la bandera, la app que se enseña
> el sábado 12/12 no cambia). Antes de proponer se han repasado N1-N117, las 120 capacidades de `docs/gobierno/capacidades.json` y lo medido hoy
> en la auditoría Impeccable. Donde una idea toca algo que ya existe, se dice y se propone como mejora de eso.

## 0. Análisis crítico (con lo que se ha medido hoy)

1. **El ritmo ya estaba cubierto y esta tanda es adelantada.** D-N88 (b) fijó diez funcionalidades **por semana**; la de esta semana (lunes 7 a
   domingo 13) es N107-N116, del 8/12. Esta tanda es por petición expresa, así que la cuento como la del 14/12 adelantada: **la siguiente no
   toca hasta el 21/12**. Y en «Después de enseñarla» hay ya unas 40 propuestas esperando. Cada tanda nueva compite con las anteriores por una
   atención que el hogar no tiene el 12/12. **Mi voto es que esta tanda pese menos de lo que parece: solo N121 y N123 merecen empezarse ya.**
2. **Los tres fallos de producto de la auditoría de hoy (F2, F3, F4) no eran funciones que faltaran: eran la misma cifra con dos nombres o con
   dos fórmulas.** Hoy había tres «colchones» (ahorro separado en Hoy, toda la liquidez en Previsión, euros contra la reserva en la Ruta) y
   cuatro nombres de umbral. Ninguna prueba cruza pantallas: cada una comprueba su vista por separado, así que el desacuerdo entre vistas solo lo
   encuentra una persona. Es la clase de error que más daño hace en una app de dinero, porque erosiona la confianza sin romper nada. **N121.**
3. **Todo lo visual de hoy se ha medido en Chromium emulado, no en un iPhone.** El arreglo P1 de los campos a 16 px (para que Safari no haga
   zoom al enfocar) **no se ha visto funcionar en un iPhone**; tampoco se ha pasado un lector de pantalla (solo axe, que según su propia
   documentación detecta una parte de los fallos). Lo declaré en el cierre; no es un detalle. **N123 y N124.**
4. **La letra está en píxeles.** `tema-v2.css` tiene **197** declaraciones `font-size` en px y **5** en rem/em, y no declara `text-size-adjust`.
   Quien tiene el texto grande en el iPhone (Ajustes › Pantalla) no ve la app mayor. Para un hogar de dos personas de edades distintas, es una
   exclusión real y barata de evitar. **N119.**
5. **El mayor riesgo del sábado sigue siendo A3 (la segunda persona), y está «decidido» pero nunca probado** (`docs/APP_CERRADA_D-N74.md`, A3).
   Hay un candado de escritura (N103, `solo-mirar.js`), pero nadie ha visto la app **como la verá ella**. **N122.**
6. **Crítica a mis propias propuestas.** N118 ya me la rechazó el hogar hoy («dos medidas con nombres distintos»): la reabro **solo con datos**
   y la dejo en «después». N125, N126 y N127 son las más débiles: parten de capacidades que ya existen (recibos, repaso, Agenda) y añaden una
   capa encima; las voto a la baja, y están para que se descarten con conocimiento, no porque falte una idea mejor.

## 1. Resumen

| # | Sección | Idea | Tipo | Voto |
|---|---|---|---|---|
| N118 | Hoy / Previsión / Deuda | Una sola vara para el colchón | Mejora de lo existente | Después del 14/1, con datos |
| N119 | Toda la app | Letra que sigue el tamaño del sistema | Accesibilidad | P2 |
| N120 | Móvil | Dianas de 44 px, medidas y vigiladas | Mejora de lo existente | P2 |
| N121 | Calidad (sin pantalla) | Cifras gemelas: una prueba que cruza pantallas | Calidad | **P1, ya** |
| N122 | Ajustes › Datos | Ensayo de la segunda persona | Riesgo del 12/12 | P1, tras `?v3=1` |
| N123 | Informe de N26 | El iPhone como laboratorio | Medida | **P1, ya** |
| N124 | Accesibilidad | Pase de VoiceOver guiado, 15 minutos | Medida | P2 |
| N125 | Movimientos / Hoy | «Os han subido el recibo» | Mejora de N30 | P3 |
| N126 | Agenda | La reunión del hogar, 20 minutos | Integración | P3 |
| N127 | Agenda | Renovaciones del año | Mejora de N9 y N92 | Descartar |

## 2. Las diez

### N118 · Una sola vara para el colchón (mejora de «Construir colchón» y «Colchón en el punto más bajo») · P1 · S-M · sin superficie nueva

> **Estado (10/12, más tarde): HECHA con otro diseño.** El hogar la reabrió con los números a la vista y eligió una sola medida, **(liquidez − reserva protegida) ÷ (gasto + cuotas)**, en toda la app; Hoy 0,7 meses y 1,2 a final de mes (antes 1,2 y 3,1). El diseño de abajo (comparar con el ahorro separado) se descartó. Ver `PROJECT_STATE.md` (10/12 (3)).

- **Problema.** Hoy se han nombrado distinto las dos medidas (colchón de emergencia, margen de liquidez), pero **siguen siendo dos números** y
  Previsión compara el margen (que incluye la cuenta corriente) con el objetivo de meses de Ajustes, que es de emergencia. Con las mismas
  cifras, «por debajo de vuestro objetivo» puede salir en una pantalla y no en la otra.
- **Diseño.** (1) Previsión deja de comparar el margen con el objetivo y compara **el ahorro separado** (la misma medida que Hoy), que se
  muestra como segunda fila de la tabla de impacto («Colchón de emergencia, lo más bajo»). (2) El margen de liquidez se queda como información,
  sin objetivo. (3) Estados: sin ahorro separado configurado, la fila dice «sin ahorro separado» y no compara. 390 px: una fila más en una
  tabla ya de cuatro columnas, así que va en la línea de «lo más bajo» y no como columna nueva.
- **Retira o pliega.** Retira la frase «por debajo de vuestro objetivo» sobre el margen.
- **Dependencias.** Decisión del hogar (cambia una cifra visible); N121 como red de seguridad.
- **Riesgo.** Medio: cambia un número que hoy ve el hogar. Se verifica con el hogar sintético y se explica en «Qué ha cambiado».
- **Voto propio.** **Después del 14/1.** Es lo que habría recomendado hoy, pero lo decidió el hogar y no hay datos nuevos; se vuelve a mirar con
  la adopción real.

### N119 · Letra que sigue el tamaño del sistema · P2 · M · retira 197 declaraciones en px, poco a poco

- **Problema.** 197 `font-size` en px y 5 en rem/em: el tamaño de letra del iPhone (y el zoom de texto del navegador) no cambia la app. Es una
  barrera de accesibilidad real (WCAG 1.4.4 pide hasta 200 % de texto) y para dos personas de edades distintas, de uso diario.
- **Diseño.** Sin cambiar el aspecto por defecto: 1 rem = 16 px, y cada px pasa a rem por una escala de tokens (`--e19-text-xs … --e19-text-xl`).
  `-webkit-text-size-adjust: 100%` explícito. Se migra por zonas y con una prueba de «cuenta atrás»: el número de px en `font-size` solo puede
  bajar (como el techo de ARQ-4). Estados: a 390 px con el texto al 200 % nada se sale (`check-mobile-overflow` ya barre 195 px). Sin pantallas
  nuevas.
- **Retira o pliega.** Los `font-size` en px y los tamaños sueltos entre 11,5 y 13,5 px.
- **Dependencias.** DEC-38 (zoom 200 %), N39 (suelo de letra).
- **Riesgo.** Medio: el texto más grande rompe alturas fijas (Hoy tiene techo de altura, N29/N38). Por eso por zonas y con el barrido de
  desbordamiento antes de cada paso.
- **Voto propio.** **P2, después de enseñarla.** No cambia nada visible hasta que alguien toque el tamaño del texto.

### N120 · Dianas de 44 px, medidas y vigiladas (mejora del trabajo del 9/12) · P2 · S

- **Problema.** El 9/12 se llevaron a 44 px unas pocas dianas, pero quedan botones de 38 px (`tema-v2.css` tiene 2 reglas con 38 px y muchas
  otras con alturas propias). La norma de Apple es 44 pt; la 2.5.8 de WCAG pide 24 px de mínimo y la app ya la cumple (0 fallos de axe).
- **Diseño.** Un barrido con Playwright, a 390 px, que lista por pantalla todo control visible con menos de 44 px de alto o ancho y lo guarda en
  `docs/gobierno/dianas.json`. Una prueba impide que la lista crezca. Sin pantallas nuevas.
- **Retira o pliega.** Las alturas mínimas sueltas; deja las que son filas (que no se pulsan por separado).
- **Dependencias.** Ninguna.
- **Riesgo.** Bajo, pero agrandar filas empuja la cifra de Hoy hacia abajo: se hace solo donde no sube el techo de altura.
- **Voto propio.** **P2.** Útil, pequeño, no urgente.

### N121 · Cifras gemelas: una prueba que cruza pantallas · P1 · S-M · sin UI

- **Problema.** Lo de hoy (F2/F3) es de una clase que ninguna prueba ve: **el mismo concepto con dos valores o dos nombres en pantallas
  distintas**. Cada vista tiene sus pruebas; ninguna pregunta «¿Hoy, Previsión, Cierre y Deuda dicen lo mismo del suelo, la reserva, el
  disponible y el colchón?».
- **Diseño.** Una prueba (sin pantalla) que carga el hogar sintético de N27 y, para cada **concepto** de `views/que-es.js` (suelo, disponible,
  reserva, colchón, margen), recoge el valor que calcula cada pantalla y comprueba dos cosas: (1) **mismo concepto, mismo valor** salvo
  diferencia declarada en una tabla (`docs/gobierno/cifras-gemelas.json`: «colchón: Hoy mide ahorro separado, Previsión toda la liquidez»);
  (2) **ningún texto visible usa un término de la lista con otro significado** (p. ej. «colchón» para euros). Cuando una diferencia está declarada,
  la prueba exige que el texto de «¿Qué es esto?» la nombre. Salida de error legible: «Hoy dice 3,1 meses, Previsión 5,4: no está declarada».
- **Retira o pliega.** Pliega las comprobaciones de vocabulario que hoy están dispersas en pruebas de cada pantalla.
- **Dependencias.** N27 (hogar sintético), N31 (definiciones).
- **Riesgo.** Bajo para el usuario (no cambia nada visible). El riesgo es de mantenimiento: la tabla de diferencias debe ser corta y revisada.
- **Voto propio.** **P1, ya.** Es lo único de la tanda que habría evitado un hallazgo de hoy y no toca la app que se enseña: es calidad, no una
  función nueva.

### N122 · Ensayo de la segunda persona · P1 · S · tras `?v3=1`

- **Problema.** A3 es «el mayor riesgo de la lista» y nunca se ha probado. El hogar abrirá la app a la segunda persona **sin saber qué verá
  ella**, con las tres condiciones de A3 apuntadas en un documento.
- **Diseño.** Ajustes › Datos › «Ensayar la entrada de la segunda persona». Un paso a paso de tres pantallas: (1) lista de las tres condiciones
  de A3 con casillas que la app **comprueba sola cuando puede** (¿hay cambios a medio hacer? ¿está la nube sincronizada?); (2) activa «Solo mirar»
  (N103) y abre Hoy **tal como se verá**, con una franja «Estáis ensayando: no se guarda nada»; (3) cinco preguntas de la prueba de los cinco
  minutos (C1), con «¿te has perdido?» por pantalla y un botón «Salir del ensayo» que quita el candado. El resultado se guarda para el
  informe de N26. Estados: nube sin sincronizar → aviso y no deja ensayar; sin hogar compartido → lo explica. 390 px: una pregunta por pantalla.
- **Retira o pliega.** El texto de A3 repartido por varias páginas pasa a esta guía.
- **Dependencias.** N103 (hecha), N26, N113.
- **Riesgo.** Medio: un candado mal quitado deja el dispositivo en solo lectura. Se prueba el camino de salida primero.
- **Voto propio.** **P1, pero no antes del 12/12:** construirla en dos días, para el riesgo mayor, sin probarla en un móvil, es peor que
  hacer el ensayo a mano con las tres condiciones. Después de enseñarla.

### N123 · El iPhone como laboratorio · P1 · S

- **Problema.** Lo visual se mide en Chromium emulado y se asume Safari. Las cosas que importan en iPhone (zoom al enfocar un campo,
  barra de direcciones, área segura, tamaño de texto del sistema) no se ven emulando.
- **Diseño.** Al informe de N26 («Informe para pegar») se le añade un bloque «Este dispositivo» con datos que solo el navegador sabe:
  `visualViewport.scale` tras enfocar cada tipo de campo (si > 1, Safari ha hecho zoom), `env(safe-area-inset-*)`, `devicePixelRatio`,
  `-webkit-text-size-adjust` calculado, ancho visible, modo de visualización (instalada o no). Un botón «Medir mis campos» enfoca de uno en uno
  los campos de Ajustes y anota el zoom. Todo agregado, sin datos del hogar.
- **Retira o pliega.** Sustituye a «lo comprobé en emulación» como única evidencia.
- **Dependencias.** N26/N37.
- **Riesgo.** Bajo: es lectura. Enfocar campos desde un botón puede abrir el teclado: se hace en un contenedor fuera de pantalla.
- **Voto propio.** **P1, ya.** Es la única forma de saber si lo de los 16 px funcionó, y un día de trabajo.

### N124 · Pase de VoiceOver guiado, 15 minutos · P2 · S

- **Problema.** Toda la accesibilidad está verificada con axe y a ojo. Nadie ha pasado un lector de pantalla por las pantallas con cifras.
- **Diseño.** Una hoja de 15 minutos (`docs/PASE_VOICEOVER.md`) con **seis tareas** («Averiguar cuánto se puede gastar hoy», «Añadir un gasto»,
  «Leer la previsión», «Firmar el mes»…), el resultado esperado de cada una y una casilla de «se entiende / se pierde». Los resultados se pegan
  en el informe de N26. Sin código salvo, si sale, lo que falle.
- **Retira o pliega.** Nada.
- **Dependencias.** Una persona con un iPhone y VoiceOver.
- **Riesgo.** Ninguno; el coste es de tiempo del hogar.
- **Voto propio.** **P2.** Barato, pero necesita a alguien que lo haga.

### N125 · «Os han subido el recibo» (mejora de N30) · P3 · M

- **Problema.** Los recibos que se repiten se detectan, pero un aumento de importe pasa desapercibido hasta el cierre.
- **Diseño.** En Movimientos, la ficha del comercio dice «subió de 62 € a 71 €» cuando el último recibo supera en más de un 8 % la mediana de
  los tres anteriores, con el coste anual de la diferencia. Hoy lo avisa una vez, sin cola nueva.
- **Retira o pliega.** Nada: usa N19/N30.
- **Dependencias.** N19, N30.
- **Riesgo.** Falsos positivos (facturas de luz con consumo variable): se excluyen las partidas marcadas como variables.
- **Voto propio.** **P3.** Aporta poco frente a lo que ya hay.

### N126 · La reunión del hogar, 20 minutos · P3 · M

- **Problema.** Repaso semanal, Guía de cierre y «Decidir esta semana» son tres rituales sueltos para una pareja que se sienta una vez.
- **Diseño.** Un modo «Reunión» (Hoy › Áreas) que encadena los tres en 20 minutos con temporizador, un orden fijo (1 cifra, 1 decisión, 1 tarea)
  y un resumen de una frase al final, guardado en el historial de N98.
- **Retira o pliega.** Une tres entradas en una.
- **Dependencias.** Las tres existentes.
- **Riesgo.** Medio: crea un cuarto flujo si no sustituye a los tres. Solo vale si **retira** algo.
- **Voto propio.** **P3, y solo si N17 (revisión del 14/1) muestra que los tres se usan.**

### N127 · Renovaciones del año (mejora de N9 y N92) · P3 · S-M

- **Problema.** Seguros, ITV, IBI y matrículas vencen una vez al año y la Agenda no los junta.
- **Diseño.** Una lista de «Lo que vence este año» en la Agenda, con lo aprendido de «El año pasado, este mes» (N9).
- **Retira o pliega.** Nada.
- **Dependencias.** N9, N92.
- **Riesgo.** Duplica lo que ya existe.
- **Voto propio.** **Descartar.** Es N9 + Agenda; no hace falta una función.

## 3. Verificado en el código antes de proponer

- 197 `font-size` en px y 5 en rem/em en `tema-v2.css`; sin `text-size-adjust` (grep).
- `solo-mirar.js` existe y está en el service worker (N103); **no hay** un ensayo guiado de su uso (N122).
- `canonical-household-split.js` existe: el reparto entre los dos ya está cubierto y **no se propone de nuevo**.
- «Después de enseñarla» de `APP_CERRADA_D-N74.md` cita unas 40 propuestas distintas.
- Ninguna prueba compara cifras entre pantallas: las de vocabulario están dentro de cada vista (`tests/n31-que-es.test.cjs`, `tests/f2-f3-vocabulario-y-hoy-movil.test.cjs`).

## 4. Qué pido al hogar

1. **¿Sí a empezar N121 y N123 ya?** No cambian lo que se enseña el 12/12: una es una prueba, la otra va al informe de N26.
2. **¿El resto, a «Después de enseñarla»?** Con N118 reabierta solo tras el 14/1.
3. **¿Se acepta que esta tanda adelante la del 14/12** y la siguiente sea el 21/12?
